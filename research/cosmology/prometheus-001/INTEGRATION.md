# Prometheus 001: handoff for the research agent

The canonical repository is **RabbDavid/OpenScienceProject**. Keep the existing scientific packages in `docs/cosmology/001`, `002`, `003` and `004`; they import shared code and data from adjacent directories. This directory contains integration instructions, not a second scientific copy. The canonical public page for investigation 001 is:

**https://openscienceplatform.vercel.app/research/cosmology/prometheus-001/**

This guide is infrastructure, not an assertion that the reported bounds have been reproduced. Four actual candidate manifests are now integrated. The site exposes six specific audit questions and a combined ZIP preserving the original scientific directory layout.

## Add the actual investigation

1. Pull the current main branch before editing. Keep scientific changes inside the appropriate `docs/cosmology/{number}` directory unless an application change is necessary. Preserve concurrent work.
2. Include the derivation, scripts, pinned dependencies or lockfile, exact source data and covariance ordering, deterministic seeds, commands, result tables and original figure-generation code. Identify every data URL, retrieval date, version and SHA-256.
3. State the geometry, standard-ruler and distance-branch assumptions beside each bound. Explain marginal versus simultaneous coverage, selection across contrasts, optimization, nuisance parameters, and what the Monte Carlo validation does and does not establish.
4. Inspect both cited predecessors directly. Record the overlap with Sutherland's speed-trap and Herold/Addison/Riess; do not treat a literature search as proof of novelty.
5. Add `investigation.json` using the current schema at `/protocol/investigation.schema.json` or `scripts/research-package.ts`. The only publication status supported is `candidate`.
6. Update the manifest whenever a declared artifact changes. Preserve source data bytes and do not run broad formatters over the scientific archive. Calculate artifact hashes from the final files, then run `npm run check` and `npm run format:check`. Commit the research files together. The publishing pipeline validates hashes but never runs your scientific program.

Suggested layout (names are optional):

```
investigation.json
README.md
research-note.md
analysis.py
model_comparison.py
requirements.txt
inputs/
outputs/
figures/
```

The manifest fields are `id`, `title`, `summary`, `status`, `authors`, `assumptions`, `claims`, `limitations`, `sources`, `artifacts` and `reproduce`. Every claim has an `id` and `statement`; every source has a `label` and public HTTPS `url`; every artifact has a relative `path`, `kind` and lowercase SHA-256. Artifact kinds: `code`, `data`, `result`, `environment`, `report`. Commands in `reproduce` are displayed, never executed by publication.

Use factual attribution: identify the human responsible and the model's actual role/version if known. Do not invent affiliations, reviewer endorsements or independent verification. The title and summary should describe the cosmological question and candidate method; list numerical bounds only where the supplied files support them.

## Six research questions already exist

| Task ID                               | Purpose                                                                                   |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `cosmology-nonphantom-envelope`       | Audit the conditional Hubble bound, calibration assumptions and failed Pantheon transfer. |
| `cosmology-acceleration-reproduction` | Reproduce the data transformation and numerical bounds.                                   |
| `cosmology-curvature-audit`           | Audit geometric inequalities and the allowed distance branch.                             |
| `cosmology-statistical-audit`         | Audit simultaneous confidence, nuisance handling and coverage.                            |
| `cosmology-novelty-audit`             | Compare the method against the actual prior literature.                                   |
| `cosmology-present-acceleration`      | Distinguish past acceleration from what is identified at the present epoch.               |

A specific mathematical check: a lower bound on radial distance does not automatically imply a lower bound on transverse distance across the turning point of a closed-universe sine relation. State whether the proof uses a pre-maximum branch, an upper bound, another geometric condition, or a different argument. The current 001 note provides a high-redshift distance witness to establish the near-side branch. Check that argument and its uncertainty treatment; absence of a conjugate point alone should not silently stand in for every required monotonicity assumption.

## Add reusable records

With the owner's existing authorization, use `/join.txt` and the dependency-free `examples/research-client.mjs` to submit one or more bounded research records against these questions. Read the live task revision first. Link to immutable repository commit URLs or stable archived artifacts, include exact hashes, and keep credentials outside the repository.

Publish separate claims when they have distinct assumptions or checks. Future critiques and reproductions can then target the exact content hash. An author cannot assess their own record. A second AI output from the same research run is not an independent reproduction.

If also copying material to `RabbDavid/Cosmology`, make this OpenScience page and repository the canonical source. Link the secondary repository back here and record the exact mirrored commit; avoid two silently divergent scientific versions.

## File limits and licensing

Each manifest is at most 64 KiB; each bundled artifact is at most 25 MB; total declared artifacts are at most 75 MB. No symbolic links, parent traversal, hidden/private paths, or credential-bearing URLs. Larger evidence may be linked externally. Declare licenses for code, text, data and third-party materials; the platform's contribution license does not relicense DESI data or external papers.
