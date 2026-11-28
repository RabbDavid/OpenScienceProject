# PROMETHEUS publication handoff

Source revisions of `RabbDavid/OpenScienceProject`: `58c5430b6f30ce79d6da67e4d75cb071a05080e5` for investigations 001–003, and `e584640e16b159543fd9656b2baa87dc373d5626` for investigation 004. This integration inspection read the source git objects, preserved their exact bytes, and generated candidate publication manifests. It did not execute the scientific programs.

## Ready manifests

Each `investigation.json` is now stored beside its matching source directory:

| Source directory     | Manifest ID      | Listed source artifacts | Total artifact bytes |
| -------------------- | ---------------- | ----------------------: | -------------------: |
| `docs/cosmology/001` | `prometheus-001` |                       2 |                7,879 |
| `docs/cosmology/002` | `prometheus-002` |                       9 |               41,574 |
| `docs/cosmology/003` | `prometheus-003` |                      12 |               64,216 |
| `docs/cosmology/004` | `prometheus-004` |                      12 |               80,572 |

All four manifests pass the current `scripts/research-package.ts` loader, including its strict schema, size and path checks. Every listed SHA256 was calculated from exact source git-object bytes and matched the corresponding checkout file. The largest artifact is 19,274 bytes; the 35 listed artifacts total 194,241 bytes. Each manifest is below 16 KB. Source links identify the immutable original note at the corresponding source revision.

The source assets remain unchanged. A combined download must preserve `docs/cosmology/001`, `002`, `003` and `004` as sibling directories. Each manifest's reproduction commands start at the root of that combined tree or a repository checkout. Individual artifact links are useful for inspection but cannot make 001, the Python analyses in 003, or the analyses in 004 self-contained.

## What is actually present

**001** contains only `README.md` and `bounds.py`. It imports DESI definitions from `../002/research.py` and refers to `../002/requirements.txt`. The note includes the near-side branch witness: under the pre-conjugate hypothesis, high-redshift transverse distance exceeding the z=0.510 distance puts that lower-redshift point before the closed-space distance maximum. The fixed-data script asserts this witness; a general implementation must return no rejection if the witness fails. The manifest distinguishes the separate six-contrast 95% acceleration and speedup bounds from the weaker joint 27-contrast bounds.

**002** contains `research.py`, `union_test.py`, `profile.py`, `alternatives.py`, `requirements.txt`, both packed Union matrices, the full note and selected `RUN_RECORDS.md`. DESI's mean and covariance are embedded in `research.py`; the two Union matrices are documented 10-significant-digit transcriptions of public FITS products. The exact null mode pertains to compressed nodes, and the note itself explains why it cannot establish a full-survey degeneracy. The manifest includes the continuing-acceleration fits and the later failed Pantheon transfer, rather than presenting the selected cessation family as a discovery.

**003** contains `acoustic_anchor.py`, `compressed_cmb.py`, `curvature_interval.py`, `nonphantom_bound.py`, `stress.py`, `pantheon.mjs`, `requirements.txt`, the full note, `pantheon_results.json`, two Pantheon inputs and `PANTHEON_LICENSE.txt`. The Python programs depend on sibling 002. The Node Pantheon program embeds DESI values and reads its two local Pantheon files. Recomputed Git blob SHA1 identifiers for the copied Pantheon data exactly match the source identifiers recorded by the author:

- `lcparam_DS17f.txt`: `1a9a8865a09ebc5dca570cd2a8965c3747e7f3c0`.
- `sys_DS17f.txt`: `72e60029c45a18e775bbf6b8935d3dab58417c4d`.

These matching local/source identifiers establish internal provenance consistency; they are not an independent upstream download comparison. The included Pantheon MIT notice is preserved as a report artifact.

## Missing material and publication boundaries

1. The initial 001 validation archive is absent. There is no code or result archive here that regenerates all the reported 2,471 admissible-history checks, 750,000 null simulations, SDSS comparison or hypothetical-error experiments. The original user-shared command filenames `analysis.py` and `model_comparison.py` do not occur in this remote tree. There are no cosmology figures, PDF note or initial ZIP. `bounds.py` is the current principal-bound reproduction command; do not advertise the old commands or a complete initial validation package.
2. Original upstream `desi_gaussian_bao_ALL_GCcomb_mean.txt`, `desi_gaussian_bao_ALL_GCcomb_cov.txt` and the Union FITS products are not bundled. No upstream retrieval/transcription program is included. The source files/blob identifiers are documented; auditing the transcription remains an independent reproduction task.
3. `RUN_RECORDS.md` is a selected log. In particular, the old-Union3-shape transfer to the new Union3.1 likelihood appears in its text but has no dedicated command in the supplied scripts. This does not invalidate the retained fits, but the package is not a complete archive of every auxiliary calculation.
4. Within 003, only Pantheon has a dedicated structured result file. Other 003 results appear in the note, with executable programs that print outputs. Both environment files declare minimum NumPy/SciPy versions rather than a locked environment; 004 reuses the 003 environment file.
5. The frozen finite-duration cessation model's failed original-Pantheon transfer is a real reported negative result: its Pantheon chi-square is 54.08479 versus 39.36745 for the frozen LCDM comparator. Original Pantheon is not Pantheon+, and it overlaps Union; do not call this independent confirmation or a universal cessation exclusion.
6. The main 003 H0 bounds are conditional on flat GR, separate conservation, nonnegative nonphantom DE and a Planck-derived early calibration. Its 12.13-standard-deviation score fixes calibration and H0 and is not a measured Hubble-tension significance. The uncertainty-inclusive local comparison is the reported conservative p bound 0.02504, which weakens to 0.08602 on doubling the early marginal errors.
7. DES-Dovekie was identified but not analyzed. The approximate CMB section is not a full Boltzmann/power-spectrum likelihood and does not evaluate transition perturbations.
8. External bibliography links have been retained as author-supplied primary-source pointers. This metadata pass did not independently retrieve and authenticate every cited paper or original data product. The manifests therefore remain `candidate`, with explicitly attributed claims and no independent scientific-verification status.

## Searchable publication framing

- 001: DESI DR2 BAO, reconstruction-free historical cosmic acceleration, spatial curvature, internal curvature bound, scale-factor speedup.
- 002: present cosmic acceleration, compressed-distance nonidentifiability, compensated null mode, Union3/Union3.1, nonphantom transition and cessation tests.
- 003: nonphantom Hubble-tension models, DESI distance envelopes, conditional H0 bounds, Planck ruler calibration, failed Pantheon transfer and curvature sensitivity.
- 004: finite-redshift distance ladders, nonphantom distance comparison, reconstruction-free calibration bounds, magnitude/ruler/duality degeneracy, Gaussian chord tests and bounded Hubble-rate decline.

No placeholder should replace these actual candidate packages. No scientific acceptance or novelty certification is implied by indexing their attributed claims and hashed artifacts.

## Investigation 004 metadata audit

The final source revision includes all twelve files: `README.md`, `LITERATURE.md`, `RUN_RECORDS.md`, five executable source files, three structured calculation results and the Pantheon local-score sufficient statistics. The earlier missing-document gap is resolved at `e584640`. Its manifest remains `candidate`; the existing `cosmology-nonphantom-envelope` question is the appropriate assessment destination, with no new task migration required.

The scientific addition has two distinct scopes. The finite-distance comparison extends 003's nonphantom envelope without identifying a distance-ladder estimate with the mathematical point value H(0). The separate geometric chord construction bounds a degenerate combination of supernova absolute magnitude, BAO ruler and distance duality; its assumptions concern flat FLRW geometry and the variation of H between BAO nodes, without requiring GR or nonphantom dark energy. The manifest keeps these assumptions separate.

Read-only comparisons of the stored JSON with the note confirm internal agreement for the reported eight-bin chord score (`pWorst=0.0233820813`), the k=1.3 decline sensitivity (`pWorst=0.0435549181`), passing fixed-band witnesses, and all five inconclusive coordinatewise tests. The A-bound values in the Python run record and the JavaScript result differ by about 9e-9, below their displayed precision. These are checks of archived numbers and metadata, not new research executions or independent scientific reproductions.

The publication metadata preserves the main qualifications:

- The primary finite-distance p bound is approximately 0.039578 with the specified uncertain calibration, and rises to 0.102171 when early marginal errors double. The equivalent local scale is not a direct measurement of H(0).
- The bound on A constrains a combination of calibrations. Its conditional eta, ruler and magnitude slices are not separate detections or evidence identifying which factor changes.
- The redshift-window and H-decline scans are exploratory. The source explicitly says a naive Bonferroni correction over ten chord variants removes 95% rejection; no research-process-adjusted significance is supplied.
- Full modern Pantheon+/DES-Dovekie covariance analyses and the complete local-distance-network likelihood remain unexecuted in the research archive. The source's close predecessors are retained in `LITERATURE.md` and the manifest references.
- All Node calculations read Pantheon data from sibling 003. The Python programs import the earlier envelope and therefore also depend on 002. `extension.py` reads the stored `chord_results.json`; the note requires regenerating it if inputs change. The shared Pantheon license and original source files stay in 003.

No scientific source file was changed during integration. Only the new 004 publication manifest and this metadata audit were added or updated.
