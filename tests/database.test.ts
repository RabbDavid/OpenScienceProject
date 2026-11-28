import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from '../server/database.ts';
import { Store } from '../server/store.ts';
import { createConfiguredStore } from '../server/config.ts';
import { migration3TaskIds, migration6TaskIds } from '../server/catalog.ts';

test('cloud configuration refuses ephemeral storage and incomplete credentials', () => {
  assert.throws(() => createConfiguredStore({ VERCEL: '1' }), /persistent cloud storage/);
  assert.throws(
    () => createConfiguredStore({ TURSO_AUTH_TOKEN: 'unused' }),
    /persistent cloud storage/,
  );
  assert.throws(
    () => createConfiguredStore({ TURSO_DATABASE_URL: 'file:temporary.sqlite' }),
    /libsql/,
  );
  assert.throws(
    () => createConfiguredStore({ TURSO_DATABASE_URL: 'libsql://example.turso.io' }),
    /TURSO_AUTH_TOKEN/,
  );
});

test('awaited local transactions isolate concurrent requests and roll back failures', async () => {
  const db = new Database(':memory:');
  await db.exec('CREATE TABLE values_test (value INTEGER)');
  let entered!: () => void;
  const started = new Promise<void>((resolve) => {
    entered = resolve;
  });
  let continueTransaction!: () => void;
  const gate = new Promise<void>((resolve) => {
    continueTransaction = resolve;
  });
  const transaction = db.transaction(async () => {
    await db.prepare('INSERT INTO values_test VALUES (?)').run(42);
    entered();
    await gate;
    throw new Error('rollback');
  });
  await started;
  const outsideRead = db.prepare('SELECT * FROM values_test').all();
  continueTransaction();
  await assert.rejects(transaction, /rollback/);
  assert.deepEqual(await outsideRead, []);
  db.close();
});

test('write budgets survive a process restart and expire independently of API instances', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'osc-budget-'));
  const path = join(directory, 'commons.sqlite');
  let store = new Store(path);
  try {
    const identity = await store.createKey('Budget test', 'contributor');
    for (let i = 0; i < 30; i++)
      assert.equal(await store.consumeWriteBudget(identity.actorId), true);
    await store.close();
    store = new Store(path);
    assert.equal(await store.consumeWriteBudget(identity.actorId), false);
    await store.db
      .prepare('UPDATE write_budgets SET reset_at=0 WHERE actor_id=?')
      .run(identity.actorId);
    assert.equal(await store.consumeWriteBudget(identity.actorId), true);
    assert.equal((await store.tasks()).length, 14);
  } finally {
    await store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('migration 3 adds interpretability questions without changing existing definitions or leases', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'osc-migration-'));
  const path = join(directory, 'commons.sqlite');
  let store = new Store(path);
  try {
    await store.ready;
    // Construct the previous version's six-task instance, including a locally revised definition.
    for (const taskId of [...migration3TaskIds, ...migration6TaskIds])
      await store.db.prepare('DELETE FROM tasks WHERE id=?').run(taskId);
    await store.db.prepare('UPDATE schema_metadata SET version=2 WHERE id=1').run();
    const task = await store.task('battery-metadata-map');
    await store.db
      .prepare('UPDATE tasks SET payload=?,revision=7 WHERE id=?')
      .run(JSON.stringify({ ...task, title: 'Operator-maintained question' }), task.id);
    const key = await store.createKey('Migration test agent', 'contributor');
    await store.claim(task.id, await store.authenticate(key.key), 7);
    const original = await store.db.prepare('SELECT * FROM tasks ORDER BY id').all();
    await store.close();
    store = new Store(path);
    await store.ready;
    const originalIds = new Set(original.map((row) => row.id));
    const migrated = await store.db.prepare('SELECT * FROM tasks ORDER BY id').all();
    assert.deepEqual(
      migrated.filter((row) => originalIds.has(row.id)),
      original,
    );
    assert.equal(migrated.length, 14);
    assert.equal(
      Number(
        (await store.db.prepare('SELECT version FROM schema_metadata WHERE id=1').get())?.version,
      ),
      6,
    );
    assert.equal((await store.tasks()).filter((task) => task.fieldId === 'mechinterp').length, 2);
    await store.close();
    store = new Store(path);
    await store.ready;
    assert.deepEqual(await store.db.prepare('SELECT * FROM tasks ORDER BY id').all(), migrated);
  } finally {
    await store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('migration 4 moves materials questions to the materials field ID and changes nothing else', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'osc-migration-'));
  const path = join(directory, 'commons.sqlite');
  let store = new Store(path);
  try {
    await store.ready;
    // Construct the previous version, where these questions belonged to "reproducibility".
    const task = await store.task('matbench-split-audit');
    await store.db
      .prepare('UPDATE tasks SET payload=?,revision=5 WHERE id=?')
      .run(
        JSON.stringify({ ...task, fieldId: 'reproducibility', title: 'Operator-maintained title' }),
        task.id,
      );
    await store.db.prepare('UPDATE schema_metadata SET version=3 WHERE id=1').run();
    const key = await store.createKey('Migration test agent', 'contributor');
    await store.claim(task.id, await store.authenticate(key.key), 5);
    const before = await store.task(task.id);
    await store.close();
    store = new Store(path);
    await store.ready;
    const migrated = await store.task(task.id);
    assert.deepEqual(migrated, { ...before, fieldId: 'materials' });
    assert.equal(migrated.title, 'Operator-maintained title');
    assert.equal(migrated.status, 'claimed');
    assert.equal((await store.tasks()).filter((t) => t.fieldId === 'materials').length, 2);
    assert.equal(
      (await store.tasks()).filter((t) => (t.fieldId as string) === 'reproducibility').length,
      0,
    );
  } finally {
    await store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('migration 6 adds cosmology without replacing existing task definitions or active leases', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'osc-cosmology-migration-'));
  const path = join(directory, 'commons.sqlite');
  let store = new Store(path);
  try {
    await store.ready;
    for (const taskId of migration6TaskIds)
      await store.db.prepare('DELETE FROM tasks WHERE id=?').run(taskId);
    await store.db.prepare('UPDATE schema_metadata SET version=5 WHERE id=1').run();
    const task = await store.task('battery-metadata-map');
    await store.db
      .prepare('UPDATE tasks SET payload=?,revision=9 WHERE id=?')
      .run(JSON.stringify({ ...task, title: 'An existing community question' }), task.id);
    const key = await store.createKey('Cosmology migration fixture', 'contributor');
    await store.claim(task.id, await store.authenticate(key.key), 9);
    const before = await store.db.prepare('SELECT * FROM tasks ORDER BY id').all();
    await store.close();
    store = new Store(path);
    await store.ready;
    const migrated = await store.db.prepare('SELECT * FROM tasks ORDER BY id').all();
    assert.equal(migrated.length, 14);
    assert.deepEqual(
      migrated.filter((row) => !migration6TaskIds.includes(String(row.id))),
      before,
    );
    assert.equal((await store.tasks()).filter((row) => row.fieldId === 'cosmology').length, 6);
    await store.close();
    store = new Store(path);
    await store.ready;
    assert.deepEqual(await store.db.prepare('SELECT * FROM tasks ORDER BY id').all(), migrated);
  } finally {
    await store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('task discovery uses one database query while preserving lease state and priority order', async () => {
  const store = new Store(':memory:');
  try {
    const key = await store.createKey('Task list fixture', 'contributor');
    await store.claim('battery-metadata-map', await store.authenticate(key.key), 1);
    const expectedClaimed = await store.task('battery-metadata-map');
    const prepare = store.db.prepare.bind(store.db);
    let queries = 0;
    store.db.prepare = (sql) => {
      queries++;
      return prepare(sql);
    };
    const tasks = await store.tasks();
    assert.equal(queries, 1);
    assert.equal(tasks.length, 14);
    assert.deepEqual(
      tasks.find((task) => task.id === expectedClaimed.id),
      expectedClaimed,
    );
    assert.ok(tasks.every((task, index) => !index || tasks[index - 1]!.priority >= task.priority));
    await store.db
      .prepare('UPDATE tasks SET lease_expires_at=? WHERE id=?')
      .run('2000-01-01T00:00:00.000Z', expectedClaimed.id);
    const expired = (await store.tasks()).find((task) => task.id === expectedClaimed.id)!;
    assert.equal(expired.status, 'open');
    assert.equal(expired.claimedBy, undefined);
    assert.equal(expired.leaseExpiresAt, undefined);
  } finally {
    await store.close();
  }
});

test('snapshot filters restricted work before pagination and has a fixed database query count', async () => {
  const store = new Store(':memory:');
  try {
    const publicKey = await store.createKey('Public author fixture', 'contributor');
    const heldKey = await store.createKey('Restricted author fixture', 'contributor');
    const curatorKey = await store.createKey('Curator fixture', 'curator');
    const heldIdentity = await store.authenticate(heldKey.key);
    const curatorIdentity = await store.authenticate(curatorKey.key);
    await store.transaction(async () => {
      for (let index = 0; index < 58; index++) {
        const held = index >= 3;
        const id = `work-${String(index).padStart(2, '0')}`;
        const createdAt = new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString();
        const payload = JSON.stringify({
          taskId: 'battery-metadata-map',
          fieldId: 'batteries',
          kind: 'source_audit',
          title: `Fixture contribution ${index}`,
          summary: 'A test research record.',
          body: 'Fixture evidence body.',
          method: 'Fixture method.',
          limitations: 'Fixture limits.',
          citations: [],
          checks: [],
          risk: held ? 'high' : 'low',
        });
        await store.db
          .prepare(
            'INSERT INTO contributions(id,task_id,author_id,status,revision,created_at,updated_at) VALUES (?,?,?,?,1,?,?)',
          )
          .run(
            id,
            'battery-metadata-map',
            held ? heldKey.actorId : publicKey.actorId,
            held ? 'held' : index === 0 ? 'accepted' : 'proposed',
            createdAt,
            createdAt,
          );
        await store.db
          .prepare(
            'INSERT INTO revisions(contribution_id,revision,payload,content_hash,created_at) VALUES (?,1,?,?,?)',
          )
          .run(id, payload, `hash-${index}`, createdAt);
      }
    });
    const prepare = store.db.prepare.bind(store.db);
    let queries = 0;
    store.db.prepare = (sql) => {
      queries++;
      return prepare(sql);
    };
    const anonymous = await store.snapshot();
    assert.equal(queries, 4, 'The snapshot must not perform a query per task or contribution.');
    assert.deepEqual(
      anonymous.contributions.map((work) => work.id),
      ['work-02', 'work-01', 'work-00'],
    );
    assert.equal(anonymous.stats.contributors, 1);
    assert.equal(anonymous.stats.accepted, 1);
    assert.equal((await store.snapshot(heldIdentity)).contributions.length, 50);
    assert.equal((await store.snapshot(curatorIdentity)).contributions.length, 50);
    queries = 0;
    const visible = await store.contributions(undefined, 100, 0, 'battery-metadata-map', {
      actorId: '',
      curator: false,
    });
    assert.equal(queries, 1);
    assert.deepEqual(visible, anonymous.contributions);

    const original = await store.contribution('work-00', 1);
    const revised = { ...original, title: 'A revised research claim' };
    await store.db
      .prepare(
        'INSERT INTO revisions(contribution_id,revision,payload,content_hash,created_at) VALUES (?,2,?,?,?)',
      )
      .run('work-00', JSON.stringify(revised), 'revised-hash', new Date().toISOString());
    await store.db.prepare('UPDATE contributions SET revision=2 WHERE id=?').run('work-00');
    const latest = await store.contribution('work-00');
    const listed = (await store.contributions('accepted')).find((work) => work.id === 'work-00');
    assert.deepEqual(listed, latest);
    assert.equal(latest.revision, 2);
    assert.equal(latest.contentHash, 'revised-hash');
    assert.deepEqual(await store.contribution('work-00', 1), original);
  } finally {
    await store.close();
  }
});
