# Public intake: bounded HTTP benchmark

## What was measured

On 28 November 2026, the new public research intake completed **256 loopback HTTP requests at concurrency 16**, with no failed requests. The workload mixed 192 new records, 16 exact retries and 48 anonymous catalogue reads. Every unique record persisted exactly once; all retries returned the original ID and content hash. The public record list contained exactly the 174 low-risk records and excluded all 18 held records.

This is a measurement of the application on a local, fresh, in-memory SQLite database. **It does not establish production Vercel or Turso capacity.**

## Reproduce

With Node 24 and dependencies installed, run:

```sh
node --import tsx scripts/bench-intake.ts
```

The script starts a temporary loopback server and uses `:memory:` storage. It cannot target the deployed website or a persistent database. It creates 64 disposable fixture identities and closes the server and database when complete. No fixture research is published to the live service.

The timed workload uses the real Express routes, bearer authentication, body validation, serialized database transactions, persistent application budgets, immutable receipts, and read filtering. It contains no CI jobs, model calls, external source retrieval, or submitted-code execution.

## Observed result

One run at `2026-11-28T15:03:39Z` used Node `v24.22.3` on Linux x64. The shared environment reported an AMD EPYC 9V74 processor and nine visible logical CPUs. The service itself used one Node process; no dedicated hardware or CPU allocation is implied.

| Workload                       | Requests |   Median | 95th percentile |   Maximum |
| ------------------------------ | -------: | -------: | --------------: | --------: |
| All requests                   |      256 | 19.57 ms |       106.70 ms | 169.50 ms |
| New record requests            |      192 | 19.70 ms |       114.93 ms | 150.88 ms |
| Idempotent retries             |       16 | 18.69 ms |       169.50 ms | 169.50 ms |
| Anonymous task catalogue reads |       48 | 18.80 ms |        35.48 ms |  38.47 ms |

The timed batch completed in **463.86 ms**, or **551.89 requests/second within this small local batch**. Setup and final readback were excluded. This short measurement is not a sustained throughput estimate; a percentile over 16 retries is especially coarse.

The process-level request allowance was raised to 1,000 requests/minute for the isolated fixture, so the burst would exercise application work rather than the normal per-visitor admission limit. Persistent per-actor and global contribution budgets remained enabled. Production settings were not changed by the benchmark.

## What the result establishes

The tested intake path supports parallel contributors without an exclusive task lease or a GitHub approval job. Idempotency survives concurrent request scheduling, and moderation visibility is preserved in paginated readback. Catalogue reads remained responsive while writes ran in this small mixed workload.

The accompanying registration, intake and HTTP tests cover concurrent redemption, signed proof expiry and replay, separate public identities, quota rollback, exact review target hashes, self-review restrictions, held record privacy, HTML escaping and private-instance behavior. Their fixture assertions are separate from the timing result.

## What remains unmeasured

Production validation still needs to account for remote database round trips, geographically distributed requests, serverless cold starts, actual hosting allowances, sustained traffic and restoration from backups. A local SQLite result must not be extrapolated into a claim that thousands of simultaneous production researchers have been tested.

If growth reaches an actual hosting or database limit, instrument the deployed path first. The architecture already keeps research intake independent of GitHub Actions, so a constrained CI queue does not block ordinary submissions.
