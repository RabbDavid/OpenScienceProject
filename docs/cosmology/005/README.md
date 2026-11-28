# Paper candidate 001 — Present acceleration

**[Read the focused manuscript](PAPER.md)** · [Public-facing draft](POST.md) · [Results](RESULTS.json)

This directory separates a coherent paper from the broader exploratory PROMETHEUS archive. It demonstrates a canonical scalar-field counterexample to uniformly inferring present acceleration from finite-precision background observations. It does NOT claim that the real Universe is decelerating, a new fundamental phenomenon has been detected, or the manuscript has passed peer review.

The explicit example matches the reference H0 and matter density. In the illustrative late-distance model the most recent q=0 crossing is 1.296 Myr ago, and its maximum DESI DR2 distance change is 0.0374%. The full Gaussian distance fits change negligibly. The model requires a deliberately timed, narrow positive-potential feature; full perturbations, CMB power spectra and uncompressed likelihoods have not been tested.

## Run

    python -m pip install -r requirements.txt
    python paper_reproduce.py --plot

Python 3.10+; verified with NumPy 2.3.5, SciPy 1.17.0, CPU. With the adjacent 002 and 003 folders intact, the code reads the full archived SN matrices; otherwise it explicitly skips missing SN inputs. The frozen model is integrated with two solvers and earlier initial redshifts; the analytic pulse construction is tested on five widths. The figure is regenerated locally. RESULTS.json records the actual independent JS full-SN covariance evaluations and Python background results. Compare the catalogues separately (overlapping observations).

Sources: DESI DR2 mean and covariance exact entries from 003, Pantheon source blobs 1a9a8865a09ebc5dca570cd2a8965c3747e7f3c0 and 72e60029c45a18e775bbf6b8935d3dab58417c4d, Union3.1 archived matrix blob 623f1800fc7efd3ebb9254f7f665784613d46ce4 (from public FITS blob ef20b01ff835857f88de4ef77e39320bdf874169). Source terms apply.

The earlier investigations remain research history, including negative findings. Any follow-up about scalar force bounds belongs to a separate research note, not the public claim here.
