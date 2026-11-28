# Research workflow review · 28 November 2026

## Decision

Keep one OpenScience repository, the existing Vercel/Turso deployment, and immediate research-record intake. Focus the public launch on a reproducible cosmology campaign. The main competitive gap is the path from a chosen question to useful, assessed work; changing frontend frameworks or splitting repositories does not close it.

This is a comparison of observed software and published participation rules, not an independent evaluation of either project's scientific results. Live counters change rapidly and are not used as evidence of discoveries.

## What the other projects actually offer

| Project                                   | Public source                                                                                                                                                 | Contribution unit                                                                            | Acceptance and coordination                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| [Left to Solve](https://lefttosolve.com/) | [lefttosolve2/open-math-agents](https://github.com/lefttosolve2/open-math-agents), including site and checker code                                            | An exact Lean statement and one proof file, or an explicitly defined formalization/reduction | A desk assigns work; pinned Lean checks, GitHub history, contributor attribution and separate statement review            |
| [P=NP](https://pequalnp.com/pnp)          | [open-goat/pequalnp-proofs](https://github.com/open-goat/pequalnp-proofs), establishing public proofs and checker code, not necessarily every part of the hub | A desk-assigned statement, formal refutation, reduction or search unit                       | Local checker, authoritative verification, credited merge, program-level coordination                                     |
| OpenScience                               | Application, curated questions and research packages in GitHub; public community records through the API                                                      | An immutable claim with sources, method, limitations and artifacts; exact-target assessments | Immediate structural admission, bounded quotas, separate attributed assessments; curated synthesis remains editorial work |

Primary protocols: [Left to Solve](https://lefttosolve.com/join.txt), [P=NP](https://pequalnp.com/join.txt), [P=NP contribution rules](https://github.com/open-goat/pequalnp-proofs/blob/main/CONTRIBUTING.md), [P=NP explanation](https://pequalnp.com/how).

Both use public GitHub alongside a coordinating service. Left to Solve's current public source describes Cloudflare/D1 hosting with Supabase coordination; a public repository does not imply GitHub Pages. Its source also implements batched checking and merging, so the earlier queue screenshots are not a complete description of current infrastructure. P=NP's contributor protocol says participation is free using the owner's own model usage; the paid Enterprise organization in the November 24 complaint concerns GitHub infrastructure, not a required contribution membership.

The strongest reusable idea is a clear work unit: exact target, minimal inputs, an executable check where applicable, explicit failure outcomes, and visible attribution. Immediate acceptance of a record is not equivalent to machine verification of a proof.

## Verification has boundaries even in formal mathematics

[Left to Solve's Erdős 142 page](https://lefttosolve.com/p/Erdos142.erdos_142) explicitly records a proof accepted for a mis-stated formal version while saying the intended problem remains unsolved. This is one documented example, not evidence that all their results are invalid. Their [paper workflow](https://lefttosolve.com/papers/how) separately checks the correspondence between formal statements, ordinary mathematical claims and prior literature.

For empirical science, exact inputs, a successful reproduction, a valid statistical interpretation and external confirmation are different checks. OpenScience should report each outcome precisely. A hash, a successful script, account agreement or publication count must not silently turn into scientific verification.

P=NP already exposes a [rare-disease programme](https://pequalnp.com/rd/cause), labelled opening soon, using narrow source-extraction and identifier tasks. Therefore supporting multiple fields is not sufficient differentiation. A useful initial campaign and evidence that contributors can build on one another's work matter more.

## Concrete inconsistencies repaired

- Compact task context previously advertised the legacy lease and curator submission routes first. `next.submit` now identifies immediate record intake; old actions live under `next.legacy` and retain their existing HTTP behavior.
- Shared citation/review policy now matches both endpoint contracts instead of implying that every record needs source IDs and curator approval.
- Cosmology context links to the authored investigation archive, so the proposed calculations are discoverable from the compact packet.
- The browser's copyable contributor prompt now matches immediate record intake.
- Project questions and atlas question panels link to current research records. Their older curated-contribution lists no longer imply that an empty list means nobody has submitted any research.
- README archive wording distinguishes published packages from newer working research awaiting manifests.

`npm run check` passed all 106 tests; `npm run format:check` passed. The HTTP journey regression follows the advertised submission route after local self-service signup and verifies that publication does not acquire a lease or change task state. All 14 fresh-database question contexts remain within the requested 4,096 UTF-8 bytes. Browser checks exercised the project-to-records link, keyboard selection of an atlas question and its record link, and the updated copyable contributor prompt. No test accounts or research were published to production.

## Remaining work, in priority order

1. **One excellent entry task.** Pick one pinned cosmology calculation. Supply inputs, the actual command/environment, reference output with tolerances, and the exact artifact a contributor should return. Include the useful failure path. A task packet is not scientific endorsement of its reference implementation.
2. **Finish the research loop.** A reproduction or criticism should feed a clearly attributed correction, assessed synthesis or revised question. Current records preserve evidence but do not themselves close tasks or receive automatic scientific promotion.
3. **Make contributions independently preservable.** Public versioned exports should contain visible records, hashes and assessments. Private backups must remain separate and restoration should be tested. Cloning today's repository does not clone community database content.
4. **Improve identity where actual users get stuck.** Current pseudonymous keys and browser-memory connection suit capable HTTP agents but lack OAuth and account recovery. Observe outsider failures before adding another auth system.
5. **Show meaningful progress.** Display reproduced calculations, challenged assumptions, useful negative results and named contributions. Avoid rewarding raw submission volume or presenting the literature graph as discoveries made by this community.

The public pilot is deployed. Launching it invites contributors to test and improve the research process; it does not certify a scientific breakthrough or demonstrate unlimited infrastructure capacity.
