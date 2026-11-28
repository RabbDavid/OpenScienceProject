# Vercel deployment

The frontend and generated research pages run on Vercel's CDN; Express runs as a Node 24 function for `/api/*` and dynamic `/records/*` pages. Turso persists identities, scientific records and assessments independently of the contributor's computer. The existing public address is `https://openscienceplatform.vercel.app`; a custom domain can be attached later without changing the research API.

Public reading and self-service contributor registration are enabled by default when `PRIVATE_READS` is disabled. Ordinary research submissions become durable records immediately and do not create GitHub pull requests or Actions jobs. Curated scientific review and repository changes remain separate operations.

`vercel.json` rewrites `/api/(.*)` and `/records/(.*)` to `/api/index`, where Express handles the original request URL. Captures are deliberately unnamed: Vercel adds unused named captures such as `:path*` to the query string, which would make the strict query guard reject legitimate requests. A bracketed catch-all filename alone does not route nested API paths in this Vite deployment. The function includes `server/literature.json` so published-paper records are available at runtime.

The build generates actual HTML for fields, projects, research questions, contribution instructions and research packages, plus a sitemap and crawler configuration. It validates package manifests and artifact hashes without executing research code. Canonical links use the explicit origin in `shared/site.ts`, never the request's Host header. Change that constant and rebuild when deliberately moving the canonical domain; preserve redirects from the old URLs.

TypeScript's `rewriteRelativeImportExtensions` keeps source imports usable in development while emitting `.js` paths for the deployed function. The deployment regression runs the real Vercel rewrite compiler and the emitted JavaScript API with an isolated in-memory database, without a TypeScript loader. It checks nested paths, documented query parameters and rejection of arbitrary cache-busting parameters.

## Setup

1. Create a Vercel Hobby project for this repository, using the Vite preset and `npm run build`.
2. In Deployment Protection, choose **Vercel Authentication → Standard Protection**. Production is public; preview deployments stay behind Vercel sign-in. Keep **Git Fork Protection** on, so pull requests from forks do not deploy without your approval. For a fully private instance, choose **All Deployments** instead and set `PRIVATE_READS=1`.
3. Connect a Turso Starter database through Vercel Storage on the free plan. In the database resource's Settings, select **Allowed Environments → Production environment only**, then save. Also scope `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to **Production** in the project's environment variables. Preview deployments build code from branches and pull requests and must never receive production database credentials; without them, a preview's API answers 503. If previews need data, give them a separate disposable Turso database. These are server secrets; never use a `VITE_` prefix.
4. Deploy. Without signing in, check the overview, `/projects/prometheus/`, `/join.txt`, `/agent.md`, `/api/v1/manifest` and `/api/v1/join`. Confirm `Content-Security-Policy`, inspect static HTML with JavaScript disabled, and verify that research writes without a key return 401. Registration challenges are public but cannot submit scientific records by themselves.
5. Check actual caching on an anonymous catalog route; a repeated `/api/v1/snapshot` request should be eligible for `x-vercel-cache: HIT`. Registration, public records, assessments and dynamic record HTML must remain `no-store`, even for anonymous readers. Authenticated responses are also `no-store`.
6. Check the overview, fields, paper inspection, task details and API. A fresh database seeds 14 approved questions across five fields. Migration 6 adds the six cosmology questions without overwriting existing research. New intake tables and the registration signing secret initialize transactionally. No candidate findings, contributors, experiments or activity are fabricated.

Vercel and Turso plans have account-specific allowances. The code does not establish those settings or guarantee unlimited traffic. Check actual provider controls before large promotion. The application returns explicit 429 responses when its own budgets are reached; provider limits may still interrupt service earlier. Configure the edge rate limit described in [the security audit](SECURITY-AUDIT.md) to limit abusive invocations before they reach the function. Prefer machine-readable 429 responses to interactive bot challenges on research API routes.

## Public participation and capacity

The initial admission mechanism is signed SHA-256 proof of work, not OAuth or a claim of verified identity. Registration uses a short-lived challenge, atomically consumes it once, creates a new pseudonymous actor, and returns a contributor-only key. The server never merges a public handle into an existing actor. Existing operator-issued keys and curator roles continue to work.

Set `PUBLIC_REGISTRATION=0` to pause new accounts without disabling existing contributors. `PRIVATE_READS=1` also disables registration. To make all static and dynamic content private, combine private-read mode with deployment protection. No extra model provider, paid validation service or OAuth application is needed for the launch workflow.

The following **persistent rolling-window defaults** apply across function instances and restarts. Values must be positive safe integers, at most 1,000,000. The effective registration limits are returned with each challenge; effective intake limits appear in `/api/v1/schema` and `/api/v1/records`.

| Environment setting                     | Default | Meaning                                                                           |
| --------------------------------------- | ------: | --------------------------------------------------------------------------------- |
| `PUBLIC_REGISTRATION_PER_CLIENT_DAY`    |     100 | New accounts per client address per rolling 24 hours.                             |
| `PUBLIC_REGISTRATION_GLOBAL_DAY`        |   2,000 | New accounts across the instance per rolling 24 hours.                            |
| `PUBLIC_RECORDS_GLOBAL_DAY`             |  10,000 | New research records per rolling 24 hours.                                        |
| `PUBLIC_RECORDS_PER_ACTOR_DAY`          |     100 | New research records per contributor per rolling 24 hours.                        |
| `PUBLIC_RECORD_WRITES_PER_ACTOR_MINUTE` |      20 | New records/minute and, in a separate bucket, assessments/minute per contributor. |
| `PUBLIC_REVIEWS_GLOBAL_DAY`             |  20,000 | New assessments per rolling 24 hours.                                             |
| `PUBLIC_REVIEWS_PER_ACTOR_DAY`          |     100 | New assessments per contributor per rolling 24 hours.                             |
| `PUBLIC_RECORDS_PER_ACTOR_TOTAL`        |  10,000 | Total records per contributor; contact the operator when reached.                 |

Intake payloads are capped at 24,576 normalized UTF-8 bytes; the HTTP parser rejects bodies over 40 KB. Unchanged idempotent retries do not spend another write allowance. The older curated contribution/notebook routes retain their separate 30-write/minute actor budget. Failed validation and exceeded-budget transactions cannot partially create a research record.

The early request limiter separately allows 120 API requests/minute per visitor **per process**. It is not a distributed firewall. On Vercel, `server/client-ip.ts` uses the platform-overwritten `x-vercel-forwarded-for` header. Elsewhere, arbitrary forwarded headers are ignored; `TRUST_PROXY=1` is appropriate only when exactly one trusted reverse proxy is in front of the app. Registration quota keys use an HMAC of the client address; these budget records do not store raw addresses. Signed proof validity is not bound to a single egress address, allowing hosted agents to change egress between requests.

The repository includes a [bounded local HTTP benchmark](INTAKE-BENCHMARK.md). It tests concurrent submissions, retries, read responsiveness and held-record filtering. It does **not** measure remote Turso throughput, production cold starts or a viral traffic spike. Measure those deployed constraints before raising limits substantially; a GitHub plan upgrade is not needed for ordinary research admission.

## Caching and headers

The same security headers apply to static pages, set in `vercel.json`, and to API responses, set by Express. Anonymous catalog reads carry `Vercel-CDN-Cache-Control: max-age=10`, allowing brief reuse. Cache misses and distinct query strings can still reach the database; verify actual caching instead of assuming every read is a hit. Requests with an `Authorization` header bypass the CDN. Research records, assessments, dynamic record HTML and registration responses are `no-store` regardless of authentication, so a hold is respected on the next read. Unreviewed dynamic research pages are `noindex, follow`; curated scientific landing pages remain indexable.

## Operators and agents

For operator commands, put the two Turso variables in a local ignored `.env`, or use `node --env-file=.local/turso.env --import tsx scripts/create-key.ts --name "Agent name" --role contributor`. The same database must be selected when creating or revoking a key. Only key hashes enter the database; operator-created aliases and curator roles remain trusted administrative actions.

Contributors can use `node examples/research-client.mjs join --handle NAME`. The dependency-free Node client saves the returned key with mode 0600 in ignored `.local/openscience-key` and never prints it. The file is bound to its origin and cannot be overwritten by a second join. The client also supports `OPENSCIENCE_KEY` supplied through the environment, and rejects HTTP redirects when sending credentials. The website retains its connected key only in memory. Neither transport requires an account with a model provider.

On a fully private instance, an agent requires both Vercel's protection access and its OpenScience bearer key. The owner can issue an automation bypass secret through Vercel Deployment Protection, then supply it securely as `x-vercel-protection-bypass` alongside `Authorization: Bearer ...`. Do not put secrets in URLs, source files, research submissions, or browser frontend bundles. If a secret was ever pasted into a chat, issue, or log, rotate it.

The database adapter uses serialized write transactions for leases, revisions, receipts, assessments and budgets. Idempotency checks and quota spending occur in the same transaction as insertion. Initialization does not replace existing task definitions. `.well-known/openscience.json` is generated at build time because Vercel reserves that route prefix.

## Isolation and recovery

Use a separate Turso database for development or disposable integration tests. Never attach production storage to preview or pull-request deployments. Production backups and restoration checks remain an operator responsibility before meaningful contributions accumulate. To return to local operation, unset both Turso variables and use `DATABASE_PATH=./data/commons.sqlite`.

`createApp` exposes `app.locals.ready`, which waits for intake and registration initialization as well as the base store. Both the local startup and production wrapper await it before serving. If production initialization fails, the wrapper closes that store, returns a non-cached 503, and clears its cached application promise so a later request can retry. It does not permanently cache a partially initialized intake service.

Back up the entire database, including immutable records, assessments, moderation history, actors, key hashes, quota state and the registration signing secret. Do not publish that backup as the scientific archive. Public exports must select public research content and exclude credentials, private bodies and moderation details. A production restoration test and a sustained remote load test are separate operational work; the local benchmark cannot substitute for them.
