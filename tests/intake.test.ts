import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { Store, hash } from '../server/store.ts';
import { Intake, intakeFor } from '../server/intake.ts';
import type { IntakeLimits, RecordInput, RecordReviewInput } from '../shared/records.ts';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function fixture(limits: Partial<IntakeLimits> = {}) {
  const store = new Store(':memory:');
  const intake = new Intake(store, limits);
  await intake.ready;
  const authorKey = await store.createKey('Intake fixture author', 'contributor');
  const reviewerKey = await store.createKey('Intake fixture reviewer', 'contributor');
  const curatorKey = await store.createKey('Intake fixture curator', 'curator');
  const author = await store.authenticate(authorKey.key);
  const reviewer = await store.authenticate(reviewerKey.key);
  const curator = await store.authenticate(curatorKey.key);
  cleanups.push(() => store.close());
  return { store, intake, author, reviewer, curator };
}

function input(overrides: Partial<RecordInput> = {}): RecordInput {
  return {
    idempotencyKey: 'fixture-record-001',
    taskId: 'battery-metadata-map',
    taskRevision: 1,
    title: 'Fixture-only metadata investigation record',
    summary: 'A fixture demonstrating persistent submission. This is not a scientific finding.',
    claim:
      'This fixture asserts no new scientific result; it exercises the research intake contract.',
    method: 'The test supplies an explicit citation location without running an experiment.',
    limitations: 'Fixture-only content has not been scientifically reviewed or reproduced.',
    citations: [
      {
        url: 'https://data.matr.io/1/',
        locator: 'Public metadata documentation',
        supports:
          'An external reference is declared, without asserting that its contents were verified.',
      },
    ],
    artifacts: [],
    risk: 'low',
    origin: 'agent',
    ...overrides,
  };
}

function review(targetHash: string, overrides: Partial<RecordReviewInput> = {}): RecordReviewInput {
  return {
    idempotencyKey: 'fixture-review-001',
    targetHash,
    outcome: 'critique',
    summary: 'This fixture review provides no confirmation of a scientific result.',
    method: 'The fixture reviewer inspected the exact target content hash and declared method.',
    body: 'A second account submitted this report. It does not establish independence of the human or model behind that account.',
    risk: 'low',
    origin: 'agent',
    ...overrides,
  };
}

test('intake preserves active leases and accepts parallel evidence without approval', async () => {
  const f = await fixture();
  const claim = await f.store.claim('battery-metadata-map', f.reviewer, 1);
  const before = await f.store.task('battery-metadata-map');
  const result = await f.intake.submit(f.author, input());
  assert.equal(result.record.status, 'submitted');
  assert.equal(result.record.verification, 'unreviewed');
  assert.equal(result.record.taskRevision, 1);
  assert.equal(result.record.reviewCount, 0);
  assert.equal(result.receipt.id, result.record.id);
  assert.equal(result.receipt.contentHash.length, 64);
  assert.deepEqual(await f.store.task('battery-metadata-map'), before);
  assert.equal(before.revision, claim.task.revision);
  const page = await f.intake.list();
  assert.equal(page.items.length, 1);
  assert.match(page.trust, /do not validate/);
  assert.equal(page.limits.recordsGlobalDay, 10_000);
});

test('concurrent identical retries create one immutable record and spend one quota unit', async () => {
  const f = await fixture();
  const results = await Promise.all(
    Array.from({ length: 5 }, () => f.intake.submit(f.author, input())),
  );
  assert.equal(new Set(results.map((r) => r.record.id)).size, 1);
  assert.equal(results.filter((r) => !r.replayed).length, 1);
  assert.equal(
    (
      await f.store.db
        .prepare("SELECT count FROM open_research_budgets WHERE scope='records:global:day'")
        .get()
    )?.count,
    1,
  );
  assert.equal(
    (await f.store.db.prepare('SELECT count(*) AS n FROM research_records').get())?.n,
    1,
  );
  const record = results[0]!.record;
  assert.equal('idempotencyKey' in record, false);
  assert.equal(JSON.stringify(record).includes('request_hash'), false);
  await assert.rejects(
    () =>
      f.intake.submit(
        f.author,
        input({
          summary: 'This changed body deliberately reuses the same retry key and must be rejected.',
        }),
      ),
    { code: 'idempotency_conflict' },
  );
  await assert.rejects(
    () => f.intake.submit(f.author, input({ idempotencyKey: 'fixture-new-key-same-content' })),
    { code: 'duplicate_record' },
  );
});

test('new source URLs remain declared evidence without changing the approved catalog', async () => {
  const f = await fixture();
  const before = await f.store.task('battery-metadata-map');
  const submitted = await f.intake.submit(f.author, input());
  assert.equal(submitted.record.citations[0]!.url, 'https://data.matr.io/1/');
  assert.deepEqual((await f.store.task(before.id)).sourceIds, before.sourceIds);
  await assert.rejects(() => f.intake.submit(f.author, { ...input(), verification: 'verified' }));
  await assert.rejects(() =>
    f.intake.submit(
      f.author,
      input({
        citations: [
          {
            url: 'https://secret:password@example.org/paper',
            locator: 'A credential-bearing URL',
            supports:
              'This request must be rejected before storing a credential in a public record.',
          },
        ],
      }),
    ),
  );
  await assert.rejects(
    () =>
      f.intake.submit(
        f.author,
        input({ taskRevision: 9, idempotencyKey: 'fixture-future-revision' }),
      ),
    { code: 'future_task_revision' },
  );
});

test('risk-held records stay absent from public and unrelated authenticated views', async () => {
  const f = await fixture();
  const result = await f.intake.submit(f.author, input({ risk: 'uncertain' }));
  assert.equal(result.record.status, 'held');
  assert.equal((await f.intake.list()).items.length, 0);
  assert.equal((await f.intake.list({}, f.reviewer)).items.length, 0);
  assert.equal((await f.intake.list({}, f.author)).items.length, 1);
  assert.equal((await f.intake.list({}, f.curator)).items.length, 1);
  await assert.rejects(() => f.intake.get(result.record.id), { code: 'record_not_found' });
  await assert.rejects(() => f.intake.get(result.record.id, f.reviewer), {
    code: 'record_not_found',
  });
  assert.equal((await f.intake.get(result.record.id, f.author)).claim, result.record.claim);
  await assert.rejects(
    () =>
      f.intake.moderate(f.curator, {
        targetType: 'record',
        targetId: result.record.id,
        expectedStatus: 'held',
        decision: 'release',
        reason: 'A curator cannot clear an intrinsic risk hold with a generic release.',
      }),
    { code: 'risk_hold' },
  );
});

test('reviews pin exact content, reject self-review and never upgrade scientific status', async () => {
  const f = await fixture();
  const { record } = await f.intake.submit(f.author, input());
  await assert.rejects(() => f.intake.review(f.author, record.id, review(record.contentHash)), {
    code: 'self_review',
  });
  await assert.rejects(() => f.intake.review(f.reviewer, record.id, review('0'.repeat(64))), {
    code: 'target_hash_mismatch',
  });
  await assert.rejects(() =>
    f.intake.review(f.reviewer, record.id, review(record.contentHash, { outcome: 'reproduced' })),
  );
  const report = await f.intake.review(
    f.reviewer,
    record.id,
    review(record.contentHash, {
      outcome: 'reproduced',
      artifacts: [
        {
          url: 'https://example.org/fixture-output.json',
          sha256: hash('fixture-output'),
          kind: 'result',
        },
      ],
    }),
  );
  assert.equal(report.review.independence, 'different_account');
  assert.equal(report.review.status, 'submitted');
  const later = await f.intake.get(record.id);
  assert.equal(later.verification, 'unreviewed');
  assert.equal(later.reviewCount, 1);
  assert.equal((await f.intake.reviews(record.id)).items[0]!.targetHash, record.contentHash);
});

test('review retries are atomic and risk-held report bodies are filtered before pagination', async () => {
  const f = await fixture();
  const { record } = await f.intake.submit(f.author, input());
  const body = review(record.contentHash, { risk: 'high' });
  const reports = await Promise.all([
    f.intake.review(f.reviewer, record.id, body),
    f.intake.review(f.reviewer, record.id, body),
  ]);
  assert.equal(reports[0]!.review.id, reports[1]!.review.id);
  assert.equal(reports.filter((r) => !r.replayed).length, 1);
  assert.equal((await f.intake.reviews(record.id)).items.length, 0);
  assert.equal((await f.intake.reviews(record.id, {}, f.author)).items.length, 0);
  assert.equal((await f.intake.reviews(record.id, {}, f.reviewer)).items.length, 1);
  assert.equal((await f.intake.get(record.id)).reviewCount, 0);
  assert.equal((await f.intake.list()).items[0]!.reviewCount, 0);
  assert.equal((await f.intake.list({}, f.reviewer)).items[0]!.reviewCount, 1);
});

test('moderation hides existing public records and related reports without rewriting evidence', async () => {
  const f = await fixture();
  const { record } = await f.intake.submit(f.author, input());
  await f.intake.review(f.reviewer, record.id, review(record.contentHash));
  const action = {
    targetType: 'record',
    targetId: record.id,
    expectedStatus: 'submitted',
    decision: 'hold',
    reason: 'Fixture moderation restricts this record for investigation.',
  };
  await assert.rejects(() => f.intake.moderate(f.author, action), { code: 'curator_required' });
  await f.intake.moderate(f.curator, action);
  assert.equal((await f.intake.list()).items.length, 0);
  await assert.rejects(() => f.intake.reviews(record.id), { code: 'record_not_found' });
  const held = await f.intake.get(record.id, f.author);
  assert.equal(held.claim, record.claim);
  assert.equal(held.contentHash, record.contentHash);
  await assert.rejects(() => f.intake.moderate(f.curator, action), { code: 'stale_moderation' });
  await f.intake.moderate(f.curator, { ...action, expectedStatus: 'held', decision: 'release' });
  assert.equal((await f.intake.get(record.id)).contentHash, record.contentHash);
  assert.equal((await f.intake.reviews(record.id)).items.length, 1);
});

test('corrections append evidence and explicit relation hashes cannot be forged', async () => {
  const f = await fixture();
  const { record } = await f.intake.submit(f.author, input());
  const corrected = input({
    idempotencyKey: 'fixture-correction-001',
    supersedesId: record.id,
    claim:
      'A corrected fixture claim is preserved as a new immutable record; the previous body remains available.',
  });
  await assert.rejects(() => f.intake.submit(f.reviewer, corrected), {
    code: 'invalid_supersession',
  });
  const correction = await f.intake.submit(f.author, corrected);
  assert.notEqual(correction.record.id, record.id);
  assert.equal((await f.intake.get(record.id)).claim, record.claim);
  await assert.rejects(
    () =>
      f.intake.submit(
        f.reviewer,
        input({
          idempotencyKey: 'fixture-relation-001',
          related: [{ recordId: record.id, contentHash: 'a'.repeat(64), relation: 'challenges' }],
        }),
      ),
    { code: 'related_hash_mismatch' },
  );
});

test('keyset pagination is stable across insertions and filters hidden rows before limits', async () => {
  const f = await fixture();
  for (let n = 0; n < 5; n++)
    await f.intake.submit(
      f.author,
      input({
        idempotencyKey: `fixture-pagination-${n}`,
        title: `Fixture-only pagination record ${n}`,
        risk: n === 2 ? 'high' : 'low',
      }),
    );
  const first = await f.intake.list({ limit: 2 });
  assert.equal(first.items.length, 2);
  assert.ok(first.nextCursor);
  await f.intake.submit(
    f.author,
    input({
      idempotencyKey: 'fixture-pagination-new',
      title: 'Fixture-only pagination newest insertion',
    }),
  );
  const second = await f.intake.list({ limit: 2, cursor: first.nextCursor! });
  assert.equal(second.items.length, 2);
  assert.equal(new Set([...first.items, ...second.items].map((r) => r.id)).size, 4);
  assert.equal(second.nextCursor, null);
  assert.equal((await f.intake.list({ field: 'solar' })).items.length, 0);
});

test('budgets reject new work without losing retry receipts or spending global allowance', async () => {
  const f = await fixture({ recordsPerActorDay: 1 });
  const first = await f.intake.submit(f.author, input());
  await assert.rejects(
    () =>
      f.intake.submit(
        f.author,
        input({
          idempotencyKey: 'fixture-over-budget',
          title: 'Fixture record beyond the one-per-day allowance',
        }),
      ),
    { code: 'public_budget_exhausted' },
  );
  const replay = await f.intake.submit(f.author, input());
  assert.equal(replay.record.id, first.record.id);
  assert.equal(replay.replayed, true);
  assert.equal(
    (
      await f.store.db
        .prepare("SELECT count FROM open_research_budgets WHERE scope='records:global:day'")
        .get()
    )?.count,
    1,
  );
  const other = await f.intake.submit(f.reviewer, input());
  assert.notEqual(other.record.id, first.record.id);
  assert.equal(intakeFor(f.store), intakeFor(f.store));
  await intakeFor(f.store).ready;
});

test('normalized payload bytes are bounded even when Unicode characters expand', async () => {
  const f = await fixture();
  await assert.rejects(
    () => f.intake.submit(f.author, input({ claim: '界'.repeat(6000), method: '界'.repeat(3000) })),
    { code: 'record_too_large' },
  );
  assert.equal((await f.intake.list()).items.length, 0);
});
