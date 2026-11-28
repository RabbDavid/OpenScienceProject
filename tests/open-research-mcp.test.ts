import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { CallToolResultSchema, type CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { createApp } from '../server/app.ts';
import { Store, hash } from '../server/store.ts';
import { intakeFor } from '../server/intake.ts';
import type {
  RecordInput,
  RecordPage,
  RecordReview,
  RecordReviewInput,
  ResearchRecord,
} from '../shared/records.ts';

const cleanups: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

async function fixture() {
  const store = new Store(':memory:');
  await store.ready;
  const server = createApp(store, { requestLimit: 1000 }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  cleanups.push(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    await store.close();
  });
  const connect = async (key?: string, contributionEndpoint = false) => {
    const client = new Client({ name: 'open-research-mcp-test', version: '1.0.0' });
    cleanups.push(() => client.close());
    await client.connect(
      new StreamableHTTPClientTransport(
        new URL(base + (contributionEndpoint ? '/api/mcp/contribute' : '/api/mcp')),
        { requestInit: { headers: key ? { Authorization: `Bearer ${key}` } : {} } },
      ),
    );
    return client;
  };
  const rpc = async (name: string, args: unknown, key?: string, contributionEndpoint = false) => {
    const response = await fetch(
      base + (contributionEndpoint ? '/api/mcp/contribute' : '/api/mcp'),
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      },
    );
    return { response, data: await response.json() };
  };
  return { store, connect, rpc };
}

async function result(client: Client, name: string, args: Record<string, unknown> = {}) {
  return CallToolResultSchema.parse(await client.callTool({ name, arguments: args }));
}

function data<T>(response: CallToolResult): T {
  assert.equal(response.content.length, 1, 'Keep one serialized representation per MCP result');
  const block = response.content[0]!;
  assert.equal(block.type, 'text');
  return JSON.parse((block as { text: string }).text) as T;
}

async function call<T>(
  client: Client,
  name: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const response = await result(client, name, args);
  assert.ok(!response.isError, JSON.stringify(response));
  return data<T>(response);
}

function recordInput(overrides: Partial<RecordInput> = {}): RecordInput {
  return {
    idempotencyKey: 'mcp-research-fixture-record',
    taskId: 'battery-metadata-map',
    taskRevision: 1,
    title: 'MCP integration fixture, not a scientific finding',
    summary:
      'An integration fixture checks the research transport without claiming scientific progress.',
    claim:
      'This fixture has no scientific conclusion; it verifies that an exact claim is retained.',
    method: 'The fixture supplies source locations and immutable content for a transport test.',
    limitations:
      'No scientific experiment or independent reproduction was performed by this fixture.',
    citations: [
      {
        url: 'https://example.org/fixture-reference',
        locator: 'Fixture documentation section',
        supports:
          'This external URL is declared evidence, not a source inspected or validated by intake.',
      },
    ],
    risk: 'low',
    origin: 'agent',
    ...overrides,
  };
}

function assessment(
  targetHash: string,
  overrides: Partial<RecordReviewInput> = {},
): RecordReviewInput {
  return {
    idempotencyKey: 'mcp-research-fixture-review',
    targetHash,
    outcome: 'reproduced',
    summary:
      'A fixture reviewer declares reproduction; the transport cannot validate this declaration.',
    method: 'This fixture pins the original record hash and supplies a declared output artifact.',
    body: 'A separate account is not proof of an independent person or model. This is a protocol fixture.',
    artifacts: [
      { url: 'https://example.org/fixture-output.json', sha256: hash('fixture'), kind: 'result' },
    ],
    risk: 'low',
    origin: 'agent',
    ...overrides,
  };
}

interface Submission {
  record: ResearchRecord;
  receipt: { id: string; contentHash: string };
  replayed: boolean;
}
interface Assessment {
  review: RecordReview;
  replayed: boolean;
}
interface ToolFailure {
  error: { code: string; status: number; message: string };
}

test('public MCP never exposes publication tools, including with curator credentials', async () => {
  const f = await fixture();
  const curator = await f.store.createKey('MCP transport curator fixture', 'curator');
  for (const key of [undefined, curator.key]) {
    const client = await f.connect(key);
    const tools = (await client.listTools()).tools;
    assert.ok(tools.some((tool) => tool.name === 'list_research_records'));
    assert.ok(tools.some((tool) => tool.name === 'get_research_record'));
    assert.ok(tools.some((tool) => tool.name === 'list_research_reviews'));
    assert.ok(!tools.some((tool) => tool.name === 'submit_research_record'));
    assert.ok(!tools.some((tool) => tool.name === 'assess_research_record'));
    assert.ok(tools.every((tool) => tool.annotations?.readOnlyHint === true));
    const overview = await call<{ researchWrites: boolean }>(client, 'get_research_overview');
    assert.equal(overview.researchWrites, false);
    for (const [name, args] of [
      ['submit_research_record', recordInput()],
      ['assess_research_record', { record_id: 'unknown', assessment: assessment('0'.repeat(64)) }],
    ] as const) {
      const denied = await f.rpc(name, args, key);
      assert.ok(denied.data.error || denied.data.result?.isError);
    }
  }
  const unauthenticated = await f.rpc('submit_research_record', recordInput(), undefined, true);
  assert.equal(unauthenticated.response.status, 401);
  assert.match(unauthenticated.response.headers.get('cache-control')!, /no-store/);
  assert.equal((await intakeFor(f.store).list()).items.length, 0);
});

test('authenticated MCP submits and assesses exact records without promoting scientific status', async () => {
  const f = await fixture();
  const authorKey = await f.store.createKey('MCP record author fixture', 'contributor');
  const reviewerKey = await f.store.createKey('MCP record reviewer fixture', 'contributor');
  const author = await f.connect(authorKey.key, true);
  const reviewer = await f.connect(reviewerKey.key, true);
  const taskBefore = await f.store.task('battery-metadata-map');
  const tools = (await author.listTools()).tools;
  for (const name of ['submit_research_record', 'assess_research_record']) {
    const tool = tools.find((item) => item.name === name)!;
    assert.equal(tool.annotations?.readOnlyHint, false);
    assert.equal(tool.annotations?.idempotentHint, true);
    assert.equal(tool.annotations?.destructiveHint, false);
  }
  const input = recordInput();
  const submitted = await call<Submission>(author, 'submit_research_record', { ...input });
  assert.equal(submitted.record.status, 'submitted');
  assert.equal(submitted.record.verification, 'unreviewed');
  assert.equal(submitted.record.claim, input.claim);
  assert.deepEqual(submitted.record.citations, input.citations);
  assert.equal(submitted.receipt.id, submitted.record.id);
  assert.equal(submitted.receipt.contentHash, submitted.record.contentHash);
  const retry = await call<Submission>(author, 'submit_research_record', { ...input });
  assert.equal(retry.replayed, true);
  assert.deepEqual(retry.record, submitted.record);

  const selfReview = await result(author, 'assess_research_record', {
    record_id: submitted.record.id,
    assessment: assessment(submitted.record.contentHash),
  });
  assert.equal(selfReview.isError, true);
  assert.equal(data<ToolFailure>(selfReview).error.code, 'self_review');
  const wrongHash = await result(reviewer, 'assess_research_record', {
    record_id: submitted.record.id,
    assessment: assessment('0'.repeat(64)),
  });
  assert.equal(wrongHash.isError, true);
  assert.equal(data<ToolFailure>(wrongHash).error.code, 'target_hash_mismatch');
  const reportInput = {
    record_id: submitted.record.id,
    assessment: assessment(submitted.record.contentHash),
  };
  const report = await call<Assessment>(reviewer, 'assess_research_record', reportInput);
  assert.equal(report.review.targetHash, submitted.record.contentHash);
  assert.equal(report.review.outcome, 'reproduced');
  assert.equal(report.review.status, 'submitted');
  assert.equal(report.review.independence, 'different_account');
  const repeatedReport = await call<Assessment>(reviewer, 'assess_research_record', reportInput);
  assert.equal(repeatedReport.replayed, true);
  assert.equal(repeatedReport.review.id, report.review.id);
  const after = await call<ResearchRecord>(author, 'get_research_record', {
    record_id: submitted.record.id,
  });
  assert.deepEqual(
    { ...after, reviewCount: 0 },
    submitted.record,
    'Assessments cannot rewrite or verify a claim',
  );
  assert.equal(after.reviewCount, 1);
  assert.deepEqual(
    await f.store.task(taskBefore.id),
    taskBefore,
    'Research intake does not complete or lease a task',
  );
  const publicClient = await f.connect();
  const reviews = await call<{ items: RecordReview[] }>(publicClient, 'list_research_reviews', {
    record_id: after.id,
  });
  assert.deepEqual(reviews.items, [report.review]);

  const forgedStatus = await result(author, 'submit_research_record', {
    ...recordInput({ idempotencyKey: 'mcp-forged-status-fixture' }),
    verification: 'verified',
    status: 'accepted',
  });
  assert.equal(forgedStatus.isError, true);
  assert.equal((await intakeFor(f.store).list()).items.length, 1);
});

test('MCP record byte budgets reject rather than truncate evidence, measured as UTF-8', async () => {
  const f = await fixture();
  const key = await f.store.createKey('MCP record budget fixture', 'contributor');
  const writer = await f.connect(key.key, true);
  const submitted = await call<Submission>(writer, 'submit_research_record', {
    ...recordInput({ claim: '界'.repeat(1800) }),
  });
  const client = await f.connect();
  const complete = await call<ResearchRecord>(client, 'get_research_record', {
    record_id: submitted.record.id,
    max_bytes: 64000,
  });
  const size = Buffer.byteLength(JSON.stringify(complete), 'utf8');
  assert.ok(size > JSON.stringify(complete).length);
  assert.deepEqual(
    await call<ResearchRecord>(client, 'get_research_record', {
      record_id: complete.id,
      max_bytes: size,
    }),
    complete,
  );
  for (const budget of [1536, size - 1]) {
    const tooSmall = await result(client, 'get_research_record', {
      record_id: complete.id,
      max_bytes: budget,
    });
    assert.equal(tooSmall.isError, true);
    assert.equal(data<ToolFailure>(tooSmall).error.status, 413);
    assert.equal(data<ToolFailure>(tooSmall).error.code, 'context_budget_too_small');
    assert.ok(!JSON.stringify(tooSmall).includes(complete.claim));
  }
  assert.deepEqual(await intakeFor(f.store).get(complete.id), complete);
});

test('public MCP hides held records and review reports even when supplied a curator bearer', async () => {
  const f = await fixture();
  const authorKey = await f.store.createKey('MCP held record author fixture', 'contributor');
  const reviewerKey = await f.store.createKey('MCP held report author fixture', 'contributor');
  const curatorKey = await f.store.createKey('MCP held content curator fixture', 'curator');
  const intake = intakeFor(f.store);
  const author = await f.store.authenticate(authorKey.key);
  const reviewer = await f.store.authenticate(reviewerKey.key);
  const visible = await intake.submit(author, recordInput());
  const held = await intake.submit(
    author,
    recordInput({
      idempotencyKey: 'mcp-held-record-fixture',
      title: 'PRIVATE-RECORD-CANARY: held transport fixture',
      claim: 'PRIVATE-RECORD-CANARY: this body is deliberately restricted to author and curators.',
      risk: 'uncertain',
    }),
  );
  await intake.review(
    reviewer,
    visible.record.id,
    assessment(visible.record.contentHash, {
      body: 'PRIVATE-REVIEW-CANARY: this held assessment must not appear in public tools.',
      risk: 'high',
    }),
  );
  for (const key of [undefined, curatorKey.key]) {
    const client = await f.connect(key);
    const page = await call<RecordPage>(client, 'list_research_records', { limit: 1 });
    assert.equal(page.items.length, 1);
    assert.equal(page.items[0]!.id, visible.record.id);
    assert.equal(page.items[0]!.reviewCount, 0);
    assert.equal(page.nextCursor, null);
    assert.ok(!JSON.stringify(page).includes('PRIVATE-'));
    const publicRecord = await call<ResearchRecord>(client, 'get_research_record', {
      record_id: visible.record.id,
    });
    assert.equal(publicRecord.reviewCount, 0);
    const publicReports = await call<{ items: RecordReview[] }>(client, 'list_research_reviews', {
      record_id: visible.record.id,
    });
    assert.deepEqual(publicReports.items, []);
    for (const name of ['get_research_record', 'list_research_reviews']) {
      const hidden = await result(client, name, { record_id: held.record.id });
      assert.equal(hidden.isError, true);
      assert.equal(data<ToolFailure>(hidden).error.status, 404);
      assert.ok(!JSON.stringify(hidden).includes('PRIVATE-'));
    }
  }
  const curator = await f.connect(curatorKey.key, true);
  const curatorPage = await call<RecordPage>(curator, 'list_research_records');
  assert.equal(curatorPage.items.length, 2);
  assert.match(
    (await call<ResearchRecord>(curator, 'get_research_record', { record_id: held.record.id }))
      .claim,
    /PRIVATE-RECORD-CANARY/,
  );
  const heldReports = await call<{ items: RecordReview[] }>(curator, 'list_research_reviews', {
    record_id: visible.record.id,
  });
  assert.equal(heldReports.items.length, 1);
  assert.match(heldReports.items[0]!.body, /PRIVATE-REVIEW-CANARY/);
});
