#!/usr/bin/env node
// Native Node client. Research content is supplied by its owner, never generated here.
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { mkdir, open, unlink } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { setImmediate as yieldTurn } from 'node:timers/promises';

const help = `OpenScience research client (Node 24; no dependencies)

  join --handle NAME           Create a pseudonymous contributor; save its key locally
  tasks --project PROJECT      Find open tasks (example: prometheus)
  context TASK_ID              Read one bounded research packet
  records --task TASK_ID       Read recent submitted records
  record RECORD_ID             Read exact content and its hash
  schema [record|recordReview] Read the current submission contract
  submit RECORD.json           Publish the supplied record and print its real receipt
  assess RECORD_ID REVIEW.json Publish the supplied critique or replication report

Options: --origin https://openscienceplatform.vercel.app
         --key-file .local/openscience-key

Reading is public. Writes require authorization from your owner. The key file is
created with mode 0600 and is never overwritten. OPENSCIENCE_KEY may instead be
supplied through the environment. Never put a secret key in command arguments.
An uncertain submission response may be retried with the unchanged JSON file;
the client preserves its idempotencyKey exactly.`;

function argumentsFor(argv) {
  const options = {};
  const positional = [];
  for (let index = 0; index < argv.length; index++) {
    const value = argv[index];
    if (value === '--help' || value === '-h') return { command: 'help', args: [], options: {} };
    if (value.startsWith('--')) {
      const name = value.slice(2);
      if (!['origin', 'key-file', 'handle', 'project', 'task'].includes(name))
        throw new Error(`Unknown option: --${name}`);
      if (name in options || !argv[index + 1] || argv[index + 1].startsWith('--'))
        throw new Error(`Supply --${name} once, followed by its value.`);
      options[name] = argv[++index];
    } else positional.push(value);
  }
  return { command: positional[0] ?? 'help', args: positional.slice(1), options };
}

function parseOrigin(value) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error(
      'Use an HTTPS origin without credentials or paths; HTTP is allowed only on loopback.',
    );
  return url.origin;
}

async function readJson(path, maxBytes) {
  const handle = await open(
    path,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0),
  );
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > maxBytes)
      throw new Error(`Expected a regular JSON file of at most ${maxBytes} bytes.`);
    // Bound the descriptor read too: a file may grow after its initial fstat.
    const bytes = Buffer.alloc(stat.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const { bytesRead } = await handle.read(bytes, length, bytes.length - length, null);
      if (!bytesRead) break;
      length += bytesRead;
    }
    const after = await handle.stat();
    if (length !== stat.size || after.size !== stat.size || after.mtimeMs !== stat.mtimeMs)
      throw new Error('The selected file changed while reading. Retry with a stable JSON file.');
    try {
      return JSON.parse(bytes.subarray(0, length).toString('utf8'));
    } catch {
      throw new Error('The selected file is not valid JSON. File contents are not printed.');
    }
  } finally {
    await handle.close();
  }
}

function validKey(value) {
  return typeof value === 'string' && /^osc_[A-Za-z0-9_-]{43}$/.test(value);
}

async function main() {
  const { command, args, options } = argumentsFor(process.argv.slice(2));
  if (command === 'help') {
    console.log(help);
    return;
  }
  const allowed = {
    join: ['handle'],
    tasks: ['project'],
    context: [],
    records: ['task'],
    record: [],
    schema: [],
    submit: [],
    assess: [],
  };
  if (!(command in allowed)) throw new Error('Unknown command. Run this client with --help.');
  for (const option of Object.keys(options))
    if (!['origin', 'key-file', ...allowed[command]].includes(option))
      throw new Error(`--${option} does not apply to ${command}.`);
  const arity = { join: 0, tasks: 0, context: 1, records: 0, record: 1, submit: 1, assess: 2 };
  if (command === 'schema' ? args.length > 1 : args.length !== arity[command])
    throw new Error('Unexpected arguments. Run this client with --help.');
  const origin = parseOrigin(options.origin ?? 'https://openscienceplatform.vercel.app');
  const keyFile = resolve(options['key-file'] ?? '.local/openscience-key');

  async function credential(required = false) {
    if (process.env.OPENSCIENCE_KEY) {
      const key = process.env.OPENSCIENCE_KEY.trim();
      if (!validKey(key))
        throw new Error('OPENSCIENCE_KEY does not contain a valid contributor key.');
      return key;
    }
    try {
      const saved = await readJson(keyFile, 4096);
      if (!validKey(saved.key) || saved.origin !== origin)
        throw new Error(
          'This credential does not belong to the selected origin. Use its matching --key-file.',
        );
      return saved.key;
    } catch (error) {
      if (error.code === 'ENOENT' && !required) return undefined;
      if (error.code === 'ENOENT')
        throw new Error('Join first, or securely supply OPENSCIENCE_KEY or a matching --key-file.');
      throw error;
    }
  }

  async function request(path, { body, key } = {}) {
    const response = await fetch(new URL(path, origin), {
      method: body === undefined ? 'GET' : 'POST',
      redirect: 'error',
      credentials: 'omit',
      signal: AbortSignal.timeout(30_000),
      headers: {
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => {
      throw new Error('The service did not return JSON. Check the origin and deployment access.');
    });
    if (!response.ok) {
      const message = data.error?.message ?? `HTTP ${response.status}`;
      const retry = response.headers.get('retry-after');
      throw new Error(`${message}${retry ? ` Retry-After: ${retry} seconds.` : ''}`);
    }
    return data;
  }

  if (command === 'join') {
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,31}$/.test(options.handle ?? ''))
      throw new Error(
        '--handle needs 3–32 letters, digits, dots, underscores or hyphens; start with a letter or digit.',
      );
    await mkdir(dirname(keyFile), { recursive: true, mode: 0o700 });
    // Reserve once before network work. O_EXCL atomically protects existing credentials.
    const destination = await open(
      keyFile,
      constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | (constants.O_NOFOLLOW ?? 0),
      0o600,
    ).catch((error) => {
      if (error.code === 'EEXIST')
        throw new Error(
          'Credential file already exists. Reuse it, or choose a different --key-file.',
        );
      throw error;
    });
    let received = false;
    try {
      const challenge = await request('/api/v1/join');
      if (
        challenge.algorithm !== 'sha256' ||
        !Number.isInteger(challenge.difficulty) ||
        challenge.difficulty < 1 ||
        challenge.difficulty > 24 ||
        typeof challenge.challengeId !== 'string' ||
        challenge.challengeId.length > 640 ||
        challenge.prefix !== `openscience:v1:${challenge.challengeId}:` ||
        challenge.license !== 'CC-BY-4.0' ||
        !Number.isFinite(Date.parse(challenge.expiresAt)) ||
        Date.parse(challenge.expiresAt) <= Date.now()
      )
        throw new Error('The service returned an unsupported or expired registration challenge.');
      console.error(
        'Solving the registration challenge. Contributions are published under CC BY 4.0.',
      );
      const whole = Math.floor(challenge.difficulty / 8);
      const remainder = challenge.difficulty % 8;
      let nonce = 0;
      for (;;) {
        const digest = createHash('sha256')
          .update(challenge.prefix + nonce)
          .digest();
        if (
          digest.subarray(0, whole).every((byte) => byte === 0) &&
          (!remainder || digest[whole] < 1 << (8 - remainder))
        )
          break;
        nonce++;
        if (nonce % 8192 === 0) {
          if (Date.now() >= Date.parse(challenge.expiresAt))
            throw new Error('The challenge expired. Retry joining; no key has been issued.');
          await yieldTurn();
        }
      }
      const result = await request('/api/v1/join', {
        body: {
          handle: options.handle,
          challengeId: challenge.challengeId,
          nonce: String(nonce),
          licenseAccepted: true,
        },
      });
      if (!validKey(result.key) || result.role !== 'contributor')
        throw new Error('The service returned an invalid contributor credential.');
      received = true;
      await destination.writeFile(
        JSON.stringify({
          origin,
          key: result.key,
          keyId: result.keyId,
          actorId: result.actorId,
          name: result.name,
          role: 'contributor',
          identity: 'pseudonymous',
          savedAt: new Date().toISOString(),
        }) + '\n',
        'utf8',
      );
      await destination.sync();
      console.log(
        JSON.stringify(
          {
            actorId: result.actorId,
            name: result.name,
            role: result.role,
            identity: result.identity,
            credentialFile: keyFile,
          },
          null,
          2,
        ),
      );
    } finally {
      await destination.close();
      if (!received) await unlink(keyFile);
    }
    return;
  }

  const key = await credential(['submit', 'assess'].includes(command));
  let result;
  if (command === 'tasks') {
    const query = new URLSearchParams({
      status: 'open',
      limit: '5',
      ...(options.project ? { project: options.project } : {}),
    });
    result = await request(`/api/v1/tasks?${query}`, { key });
  } else if (command === 'context') {
    result = await request(`/api/v1/tasks/${encodeURIComponent(args[0])}/context?max_bytes=4096`, {
      key,
    });
  } else if (command === 'records') {
    const query = new URLSearchParams({
      limit: '10',
      ...(options.task ? { task: options.task } : {}),
    });
    result = await request(`/api/v1/records?${query}`, { key });
  } else if (command === 'record') {
    result = await request(`/api/v1/records/${encodeURIComponent(args[0])}`, { key });
  } else if (command === 'schema') {
    if (args[0] && !['record', 'recordReview'].includes(args[0]))
      throw new Error('Select schema record or schema recordReview.');
    const schemas = await request('/api/v1/schema', { key });
    result = args[0]
      ? schemas[args[0]]
      : {
          record: schemas.record,
          recordReview: schemas.recordReview,
          limits: schemas.publicIntakeLimits,
        };
  } else {
    const body = await readJson(resolve(args.at(-1)), 40_000);
    if (
      !body ||
      Array.isArray(body) ||
      typeof body.idempotencyKey !== 'string' ||
      !body.idempotencyKey.trim()
    )
      throw new Error(
        'Supply a JSON object with a stable idempotencyKey. The client does not invent or rewrite research.',
      );
    const path =
      command === 'submit'
        ? '/api/v1/records'
        : `/api/v1/records/${encodeURIComponent(args[0])}/reviews`;
    result = await request(path, { body, key });
    // The service response, including its immutable receipt, is the authority on what was saved.
  }
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'The request could not be completed.');
  process.exitCode = 1;
});
