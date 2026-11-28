import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs, {
  access,
  appendFile,
  mkdir,
  mkdtemp,
  rename,
  rm,
  symlink,
  truncate,
  writeFile,
} from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readResearchPackage } from '../scripts/research-package.ts';

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});
const digest = (content: string) => createHash('sha256').update(content).digest('hex');

async function fixture() {
  const directory = await mkdtemp(join(tmpdir(), 'openscience-package-test-'));
  directories.push(directory);
  const root = join(directory, 'package');
  await mkdir(root);
  const manifest = {
    id: 'fixture-investigation',
    title: 'Publication integrity fixture, not a scientific finding',
    summary: 'A fixture checks publication integrity without verifying a scientific result.',
    status: 'candidate',
    authors: ['Fixture author'],
    assumptions: ['The data and claims are fixture-only inputs.'],
    claims: [{ id: 'fixture-claim', statement: 'This is test data, not a scientific claim.' }],
    limitations: ['No scientific experiment or independent reproduction has been performed.'],
    sources: [{ label: 'Declared fixture reference', url: 'https://example.org/reference' }],
    artifacts: [] as { path: string; kind: string; sha256: string }[],
    reproduce: [] as string[],
  };
  const save = async () => writeFile(join(root, 'investigation.json'), JSON.stringify(manifest));
  await save();
  return { directory, root, manifest, save };
}

test('research manifests preserve candidate claims and verified file bytes without running code', async () => {
  const f = await fixture();
  const canary = join(f.directory, 'research-code-was-executed');
  const code = `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(canary)}, 'unexpected execution');\n`;
  await writeFile(join(f.root, 'analysis.mjs'), code);
  f.manifest.artifacts = [{ path: 'analysis.mjs', kind: 'code', sha256: digest(code) }];
  f.manifest.reproduce = ['node analysis.mjs'];
  await f.save();
  const result = await readResearchPackage(f.root);
  assert.deepEqual(result.investigation, f.manifest);
  assert.equal(result.investigation.status, 'candidate');
  assert.equal(result.artifacts[0]!.data.toString(), code);
  assert.equal(result.artifacts[0]!.sha256, digest(code));
  await assert.rejects(access(canary), { code: 'ENOENT' });

  f.manifest.status = 'verified';
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root));
  f.manifest.status = 'candidate';
  await writeFile(
    join(f.root, 'investigation.json'),
    JSON.stringify({ ...f.manifest, verified: true }),
  );
  await assert.rejects(() => readResearchPackage(f.root));
});

test('package ingestion rejects traversal, private paths, duplicates and mismatched digests', async () => {
  const f = await fixture();
  const content = 'Fixture public data only.\n';
  await writeFile(join(f.root, 'data.txt'), content);
  for (const path of [
    '../outside.txt',
    'safe/../../outside.txt',
    '/absolute.txt',
    'safe//file.txt',
    'code/.env',
    'node_modules/file.txt',
    'data-private/file.txt',
  ]) {
    f.manifest.artifacts = [{ path, kind: 'data', sha256: digest(content) }];
    await f.save();
    await assert.rejects(() => readResearchPackage(f.root), path);
  }
  f.manifest.artifacts = [{ path: 'data.txt', kind: 'data', sha256: '0'.repeat(64) }];
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root), /digest mismatch/);
  const artifact = { path: 'data.txt', kind: 'data', sha256: digest(content) };
  f.manifest.artifacts = [artifact, artifact];
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root), /Duplicate artifact path/);
});

test('package ingestion rejects symlinked artifacts, ancestor directories and manifests', async () => {
  const f = await fixture();
  const outside = join(f.directory, 'outside');
  await mkdir(outside);
  const content = 'PRIVATE-OUTSIDE-FIXTURE';
  await writeFile(join(outside, 'private.txt'), content);
  await symlink(join(outside, 'private.txt'), join(f.root, 'linked.txt'));
  await symlink(outside, join(f.root, 'linked-directory'));
  for (const path of ['linked.txt', 'linked-directory/private.txt']) {
    f.manifest.artifacts = [{ path, kind: 'data', sha256: digest(content) }];
    await f.save();
    await assert.rejects(() => readResearchPackage(f.root), /symbolic links/);
  }
  f.manifest.artifacts = [];
  await f.save();
  await rename(join(f.root, 'investigation.json'), join(f.directory, 'outside-manifest.json'));
  await symlink(join(f.directory, 'outside-manifest.json'), join(f.root, 'investigation.json'));
  await assert.rejects(() => readResearchPackage(f.root), /regular file/);
});

test('package size and credential bounds are enforced before publication', async () => {
  const f = await fixture();
  await writeFile(join(f.root, 'investigation.json'), 'x'.repeat(65_537));
  await assert.rejects(() => readResearchPackage(f.root), /64 KiB/);
  await f.save();
  await writeFile(join(f.root, 'large.bin'), '');
  await truncate(join(f.root, 'large.bin'), 25_000_001);
  f.manifest.artifacts = [{ path: 'large.bin', kind: 'data', sha256: '0'.repeat(64) }];
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root), /25 MB/);
  f.manifest.artifacts = [];
  f.manifest.sources[0]!.url = 'https://secret:credential@example.org/reference';
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root));
  f.manifest.sources[0]!.url = 'javascript:alert(1)';
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root));
});

test('descriptor reads accept the exact manifest byte limit and reject nonregular files', async () => {
  const f = await fixture();
  const source = JSON.stringify(f.manifest);
  await writeFile(
    join(f.root, 'investigation.json'),
    source + ' '.repeat(65_536 - Buffer.byteLength(source)),
  );
  assert.deepEqual((await readResearchPackage(f.root)).investigation, f.manifest);
  await appendFile(join(f.root, 'investigation.json'), ' ');
  await assert.rejects(() => readResearchPackage(f.root), /64 KiB/);
  await f.save();

  await mkdir(join(f.root, 'not-a-file'));
  f.manifest.artifacts = [{ path: 'not-a-file', kind: 'data', sha256: digest('') }];
  await f.save();
  await assert.rejects(() => readResearchPackage(f.root));
  await rm(join(f.root, 'investigation.json'));
  await mkdir(join(f.root, 'investigation.json'));
  await assert.rejects(() => readResearchPackage(f.root));
});

test('mid-read growth stays bounded, fails closed, and closes the opened descriptor', async (t) => {
  const f = await fixture();
  const path = join(f.root, 'changing.txt');
  const original = 'Original bounded fixture contents.\n';
  const extra = 'Unexpected growth.\n'.repeat(1000);
  await writeFile(path, original);
  // A digest matching the changed bytes must not permit a file that changes during inspection.
  f.manifest.artifacts = [{ path: 'changing.txt', kind: 'data', sha256: digest(original + extra) }];
  await f.save();
  const nativeOpen = fs.open;
  let observed: Awaited<ReturnType<typeof nativeOpen>> | undefined;
  let bytesRead = 0;
  let changed = false;
  t.mock.method(fs, 'open', async (...args: Parameters<typeof nativeOpen>) => {
    const handle = await nativeOpen(...args);
    if (String(args[0]) === path) {
      observed = handle;
      const nativeRead = handle.read;
      t.mock.method(handle, 'read', async (...readArgs: Parameters<typeof nativeRead>) => {
        const result = await Reflect.apply(nativeRead, handle, readArgs);
        bytesRead += result.bytesRead;
        if (!changed) {
          changed = true;
          await appendFile(path, extra);
        }
        return result;
      });
    }
    return handle;
  });
  syncBuiltinESMExports();
  try {
    await assert.rejects(() => readResearchPackage(f.root), /changed while reading/);
    assert.equal(changed, true, 'Mutation occurs at the descriptor read, without timing races');
    assert.ok(bytesRead <= Buffer.byteLength(original) + 1, 'Never read unbounded appended data');
    assert.equal(observed?.fd, -1, 'Failure closes the same descriptor that was inspected');
  } finally {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  }
});
