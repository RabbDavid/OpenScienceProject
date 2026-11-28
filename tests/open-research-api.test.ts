import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { createApp } from '../server/app.ts';
import { Store } from '../server/store.ts';
import { hasLeadingZeroBits } from '../server/registration.ts';
import type { JoinChallenge, RecordInput } from '../shared/records.ts';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function fixture(options: Parameters<typeof createApp>[1] = {}) {
  const store = new Store(':memory:');
  const server = createApp(store, options).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  const curator = await store.createKey('HTTP fixture curator', 'curator');
  const outsider = await store.createKey('HTTP fixture outsider', 'contributor');
  cleanups.push(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await store.close();
  });
  const request = (path: string, key?: string, body?: unknown) =>
    fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { store, request, curator, outsider };
}

const recordInput = (overrides: Partial<RecordInput> = {}): RecordInput => ({
  idempotencyKey: 'http-fixture-record-001',
  taskId: 'battery-metadata-map',
  taskRevision: 1,
  title: 'HTTP fixture only: source audit record',
  summary: 'This fixture exercises public research intake and is not a scientific result.',
  claim: 'Fixture content: <script>alert(1)</script> is untrusted text, never executable markup.',
  method: 'The HTTP integration fixture submits a source location and a bounded claim.',
  limitations:
    'This fixture has not inspected the original data or established scientific knowledge.',
  citations: [
    {
      url: 'https://example.org/research/fixture',
      locator: 'Fixture-only section, paragraph one',
      supports: 'The fixture declares this source without proving that it supports the claim.',
    },
  ],
  risk: 'low',
  origin: 'agent',
  ...overrides,
});

async function signup(f: Awaited<ReturnType<typeof fixture>>) {
  const challengeResponse = await f.request('/api/v1/join');
  assert.equal(challengeResponse.status, 200);
  assert.match(challengeResponse.headers.get('cache-control')!, /no-store/);
  const challenge = (await challengeResponse.json()) as JoinChallenge;
  assert.equal(challenge.difficulty, 18);
  let nonce = 0;
  while (
    !hasLeadingZeroBits(
      createHash('sha256')
        .update(challenge.prefix + nonce)
        .digest(),
      challenge.difficulty,
    )
  )
    nonce++;
  const response = await f.request('/api/v1/join', undefined, {
    handle: 'HTTP-fixture',
    challengeId: challenge.challengeId,
    nonce: String(nonce),
    licenseAccepted: true,
  });
  assert.equal(response.status, 201);
  assert.match(response.headers.get('cache-control')!, /no-store/);
  return (await response.json()) as { key: string; actorId: string; name: string };
}

test('public HTTP journey registers, publishes, retrieves and independently reports without a lease', async () => {
  const f = await fixture();
  assert.equal((await f.request('/api/v1/records', undefined, recordInput())).status, 401);
  const author = await signup(f);
  const before = await f.store.task('battery-metadata-map');
  const contextResponse = await f.request(`/api/v1/tasks/${before.id}/context?max_bytes=4096`);
  assert.equal(contextResponse.status, 200);
  const context = await contextResponse.json();
  assert.equal(context.next.submit, 'POST /api/v1/records');
  assert.equal(context.next.submitRecord, context.next.submit);
  assert.ok(!('claim' in context.next), 'Ordinary intake must not advertise a lease step');
  assert.deepEqual(context.next.legacy, {
    claim: `POST /api/v1/tasks/${before.id}/claim`,
    submit: 'POST /api/v1/contributions',
  });
  assert.equal(context.budget.actualBytes, Buffer.byteLength(JSON.stringify(context)));
  assert.ok(context.budget.actualBytes <= 4096);
  const submitted = await f.request(context.next.submit.slice('POST '.length), author.key, {
    ...recordInput(),
    taskId: context.task.id,
    taskRevision: context.task.revision,
  });
  assert.equal(submitted.status, 201);
  assert.match(submitted.headers.get('cache-control')!, /no-store/);
  const created = await submitted.json();
  assert.equal(created.record.authorId, author.actorId);
  assert.equal(created.record.verification, 'unreviewed');
  assert.equal(created.receipt.contentHash, created.record.contentHash);
  assert.deepEqual(await f.store.task(before.id), before);
  const retry = await f.request('/api/v1/records', author.key, recordInput());
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).record.id, created.record.id);
  const listing = await f.request('/api/v1/records?field=batteries&limit=1');
  assert.equal(listing.status, 200);
  assert.match(listing.headers.get('cache-control')!, /no-store/);
  assert.equal((await listing.json()).items[0].id, created.record.id);
  const detail = await f.request(`/api/v1/records/${created.record.id}`);
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).claim, recordInput().claim);
  const reportBody = {
    idempotencyKey: 'http-fixture-review-001',
    targetHash: created.record.contentHash,
    outcome: 'critique',
    summary: 'A fixture-only critique does not validate scientific conclusions.',
    method: 'Read the exact content snapshot and examined its stated limitations.',
    body: 'No execution was performed. This critique deliberately makes no claim of a successful independent replication.',
    risk: 'low',
    origin: 'human_with_ai',
  };
  assert.equal(
    (await f.request(`/api/v1/records/${created.record.id}/reviews`, author.key, reportBody))
      .status,
    403,
  );
  const report = await f.request(
    `/api/v1/records/${created.record.id}/reviews`,
    f.outsider.key,
    reportBody,
  );
  assert.equal(report.status, 201);
  assert.equal((await report.json()).review.independence, 'different_account');
  assert.equal(
    (await f.request(`/api/v1/records/${created.record.id}/reviews`, f.outsider.key, reportBody))
      .status,
    200,
  );
  const reports = await f.request(`/api/v1/records/${created.record.id}/reviews?limit=1`);
  assert.equal(reports.status, 200);
  assert.equal((await reports.json()).items.length, 1);
  assert.equal(
    (await (await f.request(`/api/v1/records/${created.record.id}`)).json()).verification,
    'unreviewed',
  );
});

test('HTTP research document escapes submitted markup and stays noindex without scientific review', async () => {
  const f = await fixture();
  const submitted = await f.request('/api/v1/records', f.outsider.key, recordInput());
  const { record } = await submitted.json();
  const page = await f.request(`/records/${record.id}`);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type')!, /^text\/html/);
  assert.match(page.headers.get('x-robots-tag')!, /noindex/);
  assert.match(page.headers.get('cache-control')!, /no-store/);
  const html = await page.text();
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes(record.contentHash));
  const hold = await f.request('/api/v1/records/moderation', f.curator.key, {
    targetType: 'record',
    targetId: record.id,
    expectedStatus: 'submitted',
    decision: 'hold',
    reason: 'Fixture record is hidden during a visibility test.',
  });
  assert.equal(hold.status, 200);
  assert.equal((await f.request(`/records/${record.id}`)).status, 404);
  assert.equal((await f.request(`/api/v1/records/${record.id}`)).status, 404);
  assert.equal((await f.request(`/api/v1/records/${record.id}`, f.outsider.key)).status, 200);
});

test('HTTP held research never leaks through lists, filters, reports or HTML', async () => {
  const f = await fixture();
  const submitted = await f.request(
    '/api/v1/records',
    f.outsider.key,
    recordInput({ risk: 'high' }),
  );
  assert.equal(submitted.status, 201);
  const { record } = await submitted.json();
  assert.equal(record.status, 'held');
  for (const path of [
    '/api/v1/records',
    '/api/v1/records?task=battery-metadata-map&limit=1',
    '/api/v1/records?field=batteries',
  ]) {
    const response = await f.request(path);
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).items, []);
  }
  for (const path of [
    `/api/v1/records/${record.id}`,
    `/api/v1/records/${record.id}/reviews`,
    `/records/${record.id}`,
  ]) {
    const response = await f.request(path);
    assert.equal(response.status, 404);
    assert.match(response.headers.get('cache-control')!, /no-store/);
    assert.ok(!(await response.text()).includes(record.claim));
  }
  const own = await f.request('/api/v1/records', f.outsider.key);
  assert.equal((await own.json()).items.length, 1);
});

test('private read mode and explicitly closed registration cannot be bypassed by signup routes', async () => {
  const privateSite = await fixture({ privateReads: true, publicRegistration: true });
  assert.equal((await privateSite.request('/api/v1/join')).status, 401);
  assert.equal((await privateSite.request('/api/v1/join', privateSite.outsider.key)).status, 403);
  assert.equal((await privateSite.request('/api/v1/join', undefined, {})).status, 403);
  assert.equal((await privateSite.request('/api/v1/records')).status, 401);
  const created = await privateSite.request(
    '/api/v1/records',
    privateSite.outsider.key,
    recordInput(),
  );
  assert.equal(created.status, 201);
  const { record } = await created.json();
  assert.equal((await privateSite.request(`/records/${record.id}`)).status, 401);
  assert.equal(
    (await privateSite.request(`/records/${record.id}`, privateSite.outsider.key)).status,
    200,
  );
  const closed = await fixture({ publicRegistration: false });
  assert.equal((await closed.request('/api/v1/join')).status, 403);
  assert.equal(
    (await closed.request('/api/v1/records', closed.outsider.key, recordInput())).status,
    201,
  );
});

test('HTTP quota rejections carry correct retry windows and do not prevent receipt replay', async () => {
  const previous = process.env.PUBLIC_RECORDS_PER_ACTOR_DAY;
  process.env.PUBLIC_RECORDS_PER_ACTOR_DAY = '1';
  let f: Awaited<ReturnType<typeof fixture>>;
  try {
    f = await fixture();
  } finally {
    if (previous === undefined) delete process.env.PUBLIC_RECORDS_PER_ACTOR_DAY;
    else process.env.PUBLIC_RECORDS_PER_ACTOR_DAY = previous;
  }
  assert.equal((await f.request('/api/v1/records', f.outsider.key, recordInput())).status, 201);
  const denied = await f.request(
    '/api/v1/records',
    f.outsider.key,
    recordInput({
      idempotencyKey: 'http-over-quota',
      title: 'Fixture record beyond the one-per-day allowance',
    }),
  );
  assert.equal(denied.status, 429);
  const retryAfter = Number(denied.headers.get('retry-after'));
  assert.ok(retryAfter > 86_000 && retryAfter <= 86_400);
  assert.match(denied.headers.get('cache-control')!, /no-store/);
  const replay = await f.request('/api/v1/records', f.outsider.key, recordInput());
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).replayed, true);
});

test('research API rejects unsupported query controls and spoofed verification fields', async () => {
  const f = await fixture();
  assert.equal((await f.request('/api/v1/records?status=held')).status, 400);
  assert.equal((await f.request('/api/v1/records?limit=51')).status, 400);
  assert.equal((await f.request('/api/v1/records?cursor=not-a-cursor')).status, 400);
  assert.equal(
    (await f.request('/api/v1/records', f.outsider.key, { ...recordInput(), status: 'verified' }))
      .status,
    422,
  );
  assert.equal(
    (
      await f.request('/api/v1/records', f.outsider.key, {
        ...recordInput(),
        authorId: f.curator.actorId,
      })
    ).status,
    422,
  );
});

test('request limiter covers research writes and HTML before authentication or body parsing', async () => {
  const f = await fixture({ requestLimit: 1 });
  let authentications = 0;
  const authenticate = f.store.authenticate.bind(f.store);
  f.store.authenticate = async (key) => {
    authentications++;
    return authenticate(key);
  };
  assert.equal((await f.request('/api/v1/records?limit=1')).status, 200);
  for (const [path, body] of [
    ['/api/v1/records', recordInput()],
    ['/api/v1/records/moderation', {}],
    ['/api/v1/records/fixture/reviews', {}],
    ['/records/fixture', undefined],
  ] as const) {
    const response = await f.request(path, f.outsider.key, body);
    assert.equal(response.status, 429, path);
    assert.equal(response.headers.get('retry-after'), '60');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal((await response.json()).error.code, 'request_rate_limited');
  }
  assert.equal(authentications, 0);
  assert.equal((await f.request('/api/health')).status, 200);
});
