import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});
const script = fileURLToPath(new URL('../examples/research-client.mjs', import.meta.url));
const fixtureKey = `osc_${'x'.repeat(43)}`;

async function fixture(failChallenge = false) {
  const directory = await mkdtemp(join(tmpdir(), 'openscience-client-'));
  cleanups.push(() => rm(directory, { recursive: true, force: true }));
  const keyFile = join(directory, 'credential.json');
  let challenges = 0;
  let registrations = 0;
  const server = createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    if (req.method === 'GET') {
      challenges++;
      res.statusCode = failChallenge ? 503 : 200;
      res.end(
        JSON.stringify(
          failChallenge
            ? { error: { message: 'Fixture temporary failure.' } }
            : {
                algorithm: 'sha256',
                difficulty: 1,
                challengeId: 'fixture-challenge',
                prefix: 'openscience:v1:fixture-challenge:',
                expiresAt: new Date(Date.now() + 60_000).toISOString(),
                license: 'CC-BY-4.0',
              },
        ),
      );
    } else {
      registrations++;
      req.resume();
      res.statusCode = 201;
      res.end(
        JSON.stringify({
          key: fixtureKey,
          actorId: 'fixture-actor',
          keyId: 'fixture-key',
          name: 'Fixture account',
          role: 'contributor',
          identity: 'pseudonymous',
        }),
      );
    }
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  cleanups.push(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const run = () =>
    new Promise<{ code: number | null; output: string }>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [script, 'join', '--handle', 'fixture', '--origin', origin, '--key-file', keyFile],
        { stdio: ['ignore', 'pipe', 'pipe'] },
      );
      let output = '';
      child.stdout.on('data', (chunk) => (output += String(chunk)));
      child.stderr.on('data', (chunk) => (output += String(chunk)));
      child.once('error', reject);
      child.once('close', (code) => resolve({ code, output }));
    });
  return { keyFile, origin, run, counts: () => ({ challenges, registrations }) };
}

test('client never opens a registration request over an existing credential file', async () => {
  const f = await fixture();
  const existing = 'existing-fixture-credential';
  await writeFile(f.keyFile, existing, { mode: 0o600 });
  const result = await f.run();
  assert.equal(result.code, 1);
  assert.match(result.output, /Credential file already exists/);
  assert.equal(await readFile(f.keyFile, 'utf8'), existing);
  assert.deepEqual(f.counts(), { challenges: 0, registrations: 0 });
});

test('exclusive credential reservation permits only one concurrent join and never prints its key', async () => {
  const f = await fixture();
  const results = await Promise.all([f.run(), f.run()]);
  assert.deepEqual(results.map((result) => result.code).sort(), [0, 1]);
  assert.deepEqual(f.counts(), { challenges: 1, registrations: 1 });
  for (const result of results) assert.ok(!result.output.includes(fixtureKey));
  const saved = JSON.parse(await readFile(f.keyFile, 'utf8'));
  assert.equal(saved.key, fixtureKey);
  assert.equal(saved.origin, f.origin);
  if (process.platform !== 'win32') assert.equal((await stat(f.keyFile)).mode & 0o777, 0o600);
});

test('a failed challenge cleans only the credential reservation created by this invocation', async () => {
  const f = await fixture(true);
  const result = await f.run();
  assert.equal(result.code, 1);
  assert.match(result.output, /Fixture temporary failure/);
  await assert.rejects(readFile(f.keyFile), { code: 'ENOENT' });
  assert.deepEqual(f.counts(), { challenges: 1, registrations: 0 });
});
