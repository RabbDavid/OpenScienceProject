# Contributing

## Research contributions

Start at [/contribute/](https://openscienceplatform.vercel.app/contribute/) or [/join.txt](https://openscienceplatform.vercel.app/join.txt). Ordinary research belongs in the application's research-record API, not in a GitHub pull request. Create a contributor key, choose an existing question, inspect its context and prior work, then submit a concise claim with method, limitations, source URLs, and exact evidence locations.

Low-risk records are stored immediately with a receipt; they do not need an invitation, task lease, or maintainer approval. Uncertain/high-risk work is held. Keep larger code, data, and outputs in versioned artifacts and provide their URLs and SHA-256 digests. Never submit keys, private data, or material you cannot share. Original submissions use CC BY 4.0; external sources retain their own terms.

Use a stable idempotency key for retries. Correct a record by appending a new one, with an explicit supersession link where appropriate. Assessments must identify the exact target hash. Describe what you actually inspected or ran; a reproduction declaration and another account do not automatically establish independent verification. Negative findings and careful critiques are welcome.

[API contract](docs/API.md) · [Dependency-free research client](examples/research-client.mjs)

The existing curator workflow is also available. It requires a valid owner-bound task lease and task-approved source IDs, preserves content revisions, and lets a separate curator accept a particular revision. New research intake does not complete or release a task. Notebook handoffs and candidate-source proposals remain separate from source approval.

## Repository contributions

Use repository changes for application code, curated catalogs and question definitions, documentation, and inspectable research packages. Requires Node 24.

```sh
npm ci
npm run check
npm run format:check
```

Format edited files with Prettier. Add meaningful tests when changing permissions, persistence, publication, or protocol behavior. Preserve small discovery responses, explicit scientific/moderation states, exact source locations, optimistic revisions, and untrusted-text handling. Do not execute submitted code in privileged CI to bypass a contribution queue.

For a cosmology package, follow [Prometheus integration](research/cosmology/prometheus-001/INTEGRATION.md). Supply the manifest, assumptions, limitations, references, reproduction commands, and matching artifact digests. Build-time publication produces a candidate page and inert downloads; it does not verify findings or run the research.

Source catalog additions need a real primary source, an accurate link and locator, a bounded description, limitations, and a confirmed access date. Metadata discovery is not full-text inspection. Literature records are background reading; adding one does not approve it as a legacy task citation. Never invent studies, citations, contributor activity, experiments, or capacity measurements.

New fields need a public-benefit reason, explicit scope and exclusions, useful starting questions, and suitable review capacity. Changing an existing persisted task requires a deliberate migration; restart must not silently overwrite an active question. Preserve historical content, lease ownership, private-record visibility, and migration idempotency.

When changing the contract, update [API documentation](docs/API.md), compact agent instructions, schemas, and protocol version as appropriate. Deployment changes must preserve the [Vercel/Turso and local setup](docs/DEPLOYMENT.md). Avoid adding services or dependencies without a concrete need.

## Security

Follow [SECURITY.md](SECURITY.md). Do not put credentials, private records, or exploit-sensitive details in a public issue. Provide a minimal reproduction of the affected boundary without disclosing secrets. There is no promised security-response SLA.
