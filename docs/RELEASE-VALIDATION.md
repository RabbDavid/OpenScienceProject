# Open research release validation · 28 November 2026

This records implementation, publication, and live acceptance checks for the **openscience/0.2** release. Release commit [`379ba59968013d00f8cba6fe98ad3972080c1bc8`](https://github.com/RabbDavid/OpenScienceProject/commit/379ba59968013d00f8cba6fe98ad3972080c1bc8) was deployed successfully to [the public platform](https://openscienceplatform.vercel.app/). These checks do not independently validate the cosmology findings.

## Release scope and gate

The release contains five fields, 14 starting questions, 15 curated source records, and 139 literature records. Its publication cutoff includes **four candidate investigations, PROMETHEUS 001–004**. Ordinary records use immediate bounded intake; assessments identify exact content hashes. The older curator workflow remains available.

| Check                                             | Recorded result                                                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production build, TypeScript, and automated tests | The final four-investigation release passed `npm run check`: **106 tests passed**, none failed or skipped.                                                                |
| Formatting                                        | `npm run format:check` passed after the four-investigation integration. Scientific source artifacts are intentionally excluded from reformatting to preserve their bytes. |
| Patch integrity                                   | `git diff --check` passed during release inspection.                                                                                                                      |
| Final four-investigation build/test gate          | **Passed.** The build generated 33 static research pages and verified all four package manifests without executing research code.                                         |
| Cross-platform release gate                       | **106 tests passed on Linux and Windows** in the release pull request. CodeQL passed without suppressed findings or disabled queries.                                     |
| Production deployment                             | **Passed.** Vercel deployed release commit `379ba59`; public HTTP, MCP, publication, archive-integrity, and browser checks passed against the permanent origin.           |

The temporary preview override has been removed: `npm run dev` uses the development server; `npm start` selects the production build.

## Meaningful automated coverage

- **Identity and access:** public signup creates contributor identities without inheriting existing actors or curator roles; signed challenges expire and redeem once. Invalid/revoked keys, private-instance access, proxy-address handling, and sanitized errors are exercised.
- **Concurrent intake:** identical retries preserve one record and receipt; changed retry payloads conflict. Quota rejection rolls back without consuming a successful write. Records do not claim or complete tasks.
- **Scientific state:** assessments pin the target hash, reject self-assessment and mismatches, and never automatically promote a record to verified. Forged status fields fail validation.
- **Privacy:** held records and reports are filtered before pagination and visible counts. Public MCP remains read-only and excludes held content even with a curator bearer. Keyed and sensitive responses are not cached.
- **Continuity:** migrations preserve existing definitions, active leases, and history. Legacy review targets exact revisions; expired/owner-bound leases, renewal limits, and protected historical content remain covered. List reads avoid per-card database round trips.
- **Agent protocol:** real MCP SDK clients exercise public and authenticated tools. UTF-8 byte budgets succeed at the exact boundary and return an explicit 413 tool error when too small, rather than truncating evidence. Compiled JavaScript and Vercel rewrite behavior are tested locally.
- **Publication:** manifest validation rejects traversal, symlinks, excessive size, duplicate paths, and bad digests. Candidate status cannot be changed to verified through the manifest. HTML/JSON-LD is escaped, attachments remain inert, and research execution canaries remain untouched.
- **Archive integrity:** isolated builds test `docs/cosmology/` to canonical `/research/cosmology/prometheus-00x/` mapping, sitemap/index metadata, original-directory ZIP entries, byte-identical binary/code artifacts, and a sibling import that remains resolvable after extraction. The earlier generic `research/` publication path remains covered.

## Security hardening before deployment

The release gate caught and repaired a Windows-only test-loader path. Subsequent security checks led to bounded descriptor reads for research artifacts, exclusive credential-file creation before registration, explicit standard rate-limiting middleware, exact source-host matching, and validated worker message origins and payloads. Regression tests preserve the existing request limits, private-content behavior and archive bytes. The worker proof is checked against Node's independent SHA-256 implementation, including expired challenges.

The runtime lockfile pins patched Hono dependencies and declares the already-installed request-limiter dependency explicitly. The completed dependency audit reports **zero vulnerabilities**. Remote CodeQL and cross-platform results are recorded on [release pull request 13](https://github.com/RabbDavid/OpenScienceProject/pull/13); no security findings or queries were suppressed.

## Browser checks

The locally served **production build** was reviewed on desktop and at **390 CSS-pixel width**. The research archive and investigation 003 were opened; the measured narrow viewport had no horizontal page overflow. This was not a mobile-device performance measurement.

After deployment, the live homepage loaded the catalogue and displayed the four candidate investigations. Following its archive link opened all four reports; investigation 004 displayed its candidate status, assumptions, claims, and download link. The contribution page displayed the owner-authorized agent instruction and immediate-record workflow. The live homepage was left available for review.

## Live acceptance

All checks below targeted `https://openscienceplatform.vercel.app/` after the release deployed:

- **HTTP agent probe:** 25 checks passed across all five fields, including question/source context expansion and rejection of an unauthorized identity request. Returned context objects were 3,040–3,865 UTF-8 bytes against a requested 4,096-byte budget.
- **MCP probe:** 29 HTTP requests passed, exercising discovery of all 17 public read-only tools and the five fields/projects. The context byte budget applies to the inner context object, not the complete MCP transport envelope.
- **Publication probe:** 17 route/archive checks passed, including health (`openscience/0.2`), registration challenge, no-store record responses, unauthorized record-write rejection, dynamic record routing, four investigation pages, archive index, contribution page, agent entry, sitemap, and social image.
- **Download integrity:** the public ZIP contained 40 entries, including 35 scientific artifacts. Every artifact matched its declared SHA-256 digest; all four embedded manifests exactly matched the release source. Original relative paths were preserved.
- **Production data:** these probes created no contributor accounts and published no test research. The deliberate unauthenticated write returned 401.

These are live functional and integrity checks, not a production capacity test or independent scientific reproduction. The scripts are `scripts/probe-agent.ts` and `scripts/probe-mcp.ts`; the publication probe additionally compared the downloaded archive with the local release manifests.

## Local benchmark and its limits

The recorded [intake benchmark](INTAKE-BENCHMARK.md) used one Node 24 process, loopback HTTP, and a fresh in-memory SQLite database. At concurrency 16, its **256 requests** comprised 192 new records, 16 retries, and 48 catalogue reads. All unique records persisted once; retry IDs/hashes matched; public pagination exposed exactly 174 low-risk records and excluded 18 held records. No request failed.

The timed batch took **463.86 ms**, with **106.70 ms p95** across all requests. The derived 551.89 requests/second applies only to that short local batch. The process admission allowance was raised for the fixture; setup and final readback were excluded. This does not measure sustained traffic, remote Turso latency, serverless cold starts, geographic distribution, production quotas, or backup restoration. No disposable benchmark research was published to the live service.

## Scientific publication boundary

All four investigations remain **candidate, author-supplied research**. This integration checks package shape, source-file provenance within the repository, declared digests, safe rendering, and download structure. It does not execute the scientific programs, authenticate every upstream data product, establish novelty, or independently reproduce numerical conclusions.

The original 001 narrative refers to validation artifacts that are not all present in the supplied archive. Calibration assumptions, compressed-likelihood limits, overlapping datasets, and reported negative results remain material to the scientific interpretation. Use the investigation manifests and [integration notes](RESEARCH-INTEGRATION.md), not the initial pasted narrative, to determine what files and reproduction commands are actually available.

## Operational follow-up

Public release acceptance is complete. Sustained remote load, registration capacity under abuse, backup restoration, and independent scientific reproduction remain separate operational or research work. The configured quotas are resource allowances, not demonstrated production throughput. The release supports receiving real contributions now; future capacity claims should be based on measured Vercel/Turso behavior and observed use.
