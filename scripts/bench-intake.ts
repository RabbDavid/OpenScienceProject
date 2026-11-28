/** Isolated HTTP benchmark. Never connects to the deployed site or a persistent database. */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { cpus, platform, arch } from 'node:os';
import { performance } from 'node:perf_hooks';
import { createApp } from '../server/app.ts';
import { Store } from '../server/store.ts';
import type { RecordInput } from '../shared/records.ts';

const concurrency = 16;
const count = 256;
const store = new Store(':memory:');
const server = createApp(store, { requestLimit: 1000 }).listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

try {
  const keys: string[] = [];
  for (let i = 0; i < 64; i++)
    keys.push((await store.createKey(`Isolated benchmark account ${i}`, 'contributor')).key);

  function body(index: number): RecordInput {
    return {
      idempotencyKey: `isolated-benchmark-record-${index}`,
      taskId: 'battery-metadata-map',
      taskRevision: 1,
      title: `Isolated benchmark fixture record ${index}`,
      summary:
        'Disposable benchmark content exercises intake. It is not research and is never published to the live service.',
      claim: `Fixture ${index} makes no scientific claim; its exact bytes test durable receipt and replay behavior.`,
      method:
        'The benchmark submits bounded metadata over loopback HTTP into a fresh in-memory database.',
      limitations:
        'This measures a local fixture, not deployed Vercel capacity, remote database latency, or scientific verification.',
      citations: [
        {
          url: 'https://example.org/fixture-only',
          locator: 'Synthetic fixture metadata',
          supports:
            'This is an intentionally synthetic reference for an isolated engineering benchmark.',
        },
      ],
      risk: index % 11 === 0 ? 'uncertain' : 'low',
      origin: 'unspecified',
    };
  }

  type Job = { type: 'write' | 'retry' | 'read'; index: number };
  const jobs: Job[] = [];
  for (let group = 0; group < 16; group++) {
    for (let item = 0; item < 12; item++) jobs.push({ type: 'write', index: group * 12 + item });
    for (let item = 0; item < 3; item++) jobs.push({ type: 'read', index: item });
    jobs.push({ type: 'retry', index: group * 12 });
  }
  assert.equal(jobs.length, count);
  const measurements: { type: Job['type']; ms: number; status: number }[] = [];
  const receipts = new Map<number, { id: string; hash: string }>();
  const errors: string[] = [];
  let next = 0;
  const started = performance.now();
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++]!;
        const before = performance.now();
        try {
          const response =
            job.type === 'read'
              ? await fetch(`${base}/api/v1/tasks?field=batteries&status=open&limit=5`)
              : await fetch(`${base}/api/v1/records`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${keys[job.index % keys.length]}`,
                  },
                  body: JSON.stringify(body(job.index)),
                });
          const data = await response.json();
          measurements.push({
            type: job.type,
            ms: performance.now() - before,
            status: response.status,
          });
          if (job.type === 'read') {
            if (response.status !== 200) errors.push(`Catalogue read returned ${response.status}.`);
          } else {
            if (![200, 201].includes(response.status))
              errors.push(`Intake returned ${response.status}.`);
            else {
              const receipt = {
                id: data.receipt.id as string,
                hash: data.receipt.contentHash as string,
              };
              const previous = receipts.get(job.index);
              if (previous && (previous.id !== receipt.id || previous.hash !== receipt.hash))
                errors.push('An identical retry returned a different immutable receipt.');
              receipts.set(job.index, receipt);
            }
          }
        } catch (error) {
          errors.push(error instanceof Error ? error.message : 'Request failed.');
        }
      }
    }),
  );
  const elapsedMs = performance.now() - started;
  const stored = Number(
    (await store.db.prepare('SELECT count(*) AS n FROM research_records').get())?.n,
  );
  const expected = 192;
  assert.equal(stored, expected, 'Exactly one record per unique request must persist.');
  assert.equal(receipts.size, expected);
  assert.deepEqual(errors, []);

  let visible = 0;
  let cursor: string | null = null;
  do {
    const response: Response = await fetch(
      `${base}/api/v1/records?limit=50${cursor ? `&cursor=${cursor}` : ''}`,
    );
    assert.equal(response.status, 200);
    const page = await response.json();
    assert.ok(page.items.every((item: { status: string }) => item.status === 'submitted'));
    visible += page.items.length;
    cursor = page.nextCursor;
  } while (cursor);
  assert.equal(visible, expected - Math.ceil(expected / 11));

  function latencies(type?: Job['type']) {
    const values = measurements
      .filter((item) => !type || item.type === type)
      .map((item) => item.ms)
      .sort((a, b) => a - b);
    const percentile = (p: number) =>
      Number(values[Math.min(values.length - 1, Math.ceil(p * values.length) - 1)]!.toFixed(2));
    return {
      requests: values.length,
      p50Ms: percentile(0.5),
      p95Ms: percentile(0.95),
      maxMs: percentile(1),
    };
  }
  console.log(
    JSON.stringify(
      {
        scope: 'Local loopback HTTP, fresh in-memory SQLite. Not a production capacity claim.',
        measuredAt: new Date().toISOString(),
        environment: {
          node: process.version,
          platform: platform(),
          architecture: arch(),
          cpu: cpus()[0]?.model,
          visibleLogicalCpus: cpus().length,
        },
        concurrency,
        requests: count,
        elapsedMs: Number(elapsedMs.toFixed(2)),
        requestsPerSecond: Number(((count * 1000) / elapsedMs).toFixed(2)),
        all: latencies(),
        writes: latencies('write'),
        retries: latencies('retry'),
        catalogueReads: latencies('read'),
        checks: {
          storedRecords: stored,
          expectedRecords: expected,
          publicRecords: visible,
          expectedPublicRecords: 174,
          identicalRetryReceipts: true,
          errors: errors.length,
        },
        limits:
          'Process admission raised to 1000 requests/minute for this isolated run; persistent production write budgets remain enabled. Registration setup and final readback excluded from timing.',
      },
      null,
      2,
    ),
  );
} finally {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await store.close();
}
