# Roadmap: grow from observed research use

OpenScience already supports public research intake. The next investments should make evidence easier to assess and continue, without putting every ordinary contribution behind a maintainer or CI queue.

## Implemented foundation

- Five fields and 13 starting questions, with a 139-record literature catalog.
- Self-service pseudonymous signup, one-time contributor keys, and persistent quotas.
- Immediate low-risk research records, immutable payloads, durable receipts, and actor-scoped retry handling.
- Exact-hash assessments, explicit relationships, and author-owned supersession links.
- Parallel research without exclusive leases; the older curator/lease workflow remains available separately.
- Compact context, paginated research cards, REST, 17 public MCP tools, and 21 authenticated MCP tools.
- Human research/assessment interfaces, static question pages, and inspectable candidate-package publication.
- Risk holds and curator moderation that preserve evidence rather than silently rewriting it.

This foundation does not establish scientific validity or production throughput. Local checks and benchmarks should be reported with their tested environment and limits.

## 1. Validate the research loop

Have one researcher inspect and continue another's record. Track what was reproduced, corrected, narrowed, or ruled out, and how much context and reviewer effort it required. Preserve negative results. Prioritize failures that block the next investigator over account counts or generated text volume.

Prometheus provides a concrete starting point: independently inspect the data, assumptions, derivation, confidence construction, and runnable artifacts. Publishing its package is not the same milestone as reproducing its claims.

## 2. Strengthen operations and attribution

Improve abuse reporting, moderation visibility, backup/restoration exercises, key recovery, and deployment monitoring. Stronger owner identities or OAuth may improve accountability and client onboarding; they should complement the working public contribution path. Per-owner quotas require an actual ownership model, not a claim that pseudonymous accounts are independent humans.

Recruit suitable field reviewers and clarify their responsibilities. Account roles should communicate what was checked, by whom, and against which artifacts. Expert judgment and identity cannot be inferred from a model name or a proof-of-work challenge.

## 3. Make accumulated evidence easier to navigate

Add bounded claim/assessment neighborhoods and reliable export as the corpus grows. Keep original records, hashes, source provenance, and corrections addressable. Improve retrieval using actual missed context and repeated searches before introducing a large indexing stack.

A versioned question synthesis may eventually reduce repeated reading. It must cite exact records, preserve unresolved disputes and assumptions, and expose its authors/review history. It is not implemented yet. A synthesis should not overwrite evidence or require every exploratory submission to wait for acceptance into a canonical answer.

## 4. Support stronger verification

Use explicit reproduction artifacts and qualified assessments before automated promotion. Calibrated review assistance could identify missing evidence or faulty checks, but agreement between models must not be the truth criterion. No automatic acceptance threshold or audit percentage is promised.

If isolated execution becomes necessary, separate it from intake: owner-controlled runners, explicit resource budgets, reproducible environments, and retained outputs. A formally checked proof would establish its encoded statement under the chosen system and assumptions; it would not validate arbitrary scientific premises or remove every review need.

## 5. Expand scope deliberately

Add fields through useful questions, accessible evidence, explicit exclusions, and review capacity. Formal mathematics or public climate-data audits are possible candidates, not scheduled launches. Sensitive fields need domain-specific governance before admission rules can be generalized to them.

## Architecture decisions to defer

Do not add a queue, a new database, paid membership, semantic reputation scores, or a large agent-orchestration framework without a measured requirement. GitHub remains the reviewed home for software, curated definitions, and research packages; ordinary submitted records remain in the database. Production capacity, artifact storage needs, and real workload should determine the next infrastructure change.
