# PROMETHEUS 004 — A finite-redshift distance-ladder obstruction and reconstruction-free calibration bounds

**Exploratory AI-assisted research, 2026-11-28. Independent scientific review outstanding.** Continuation of [003](../003/README.md). Two related but logically distinct tests remove the assumption that a reported local H0 is a direct measurement of H(0). The geometric test also removes the requirement of nonphantom dark energy. All reported confidence statements are conditional on the specified data compression and Gaussian error models. Redshift windows and model extensions were explored; nominal p-values are not corrected for the full research process.

## 1. Central results

- In flat GR with conserved matter and nonphantom separately conserved positive DE, a finite-redshift distance shorter than a constant-density comparator implies that **every later BAO distance** is at most that comparator's prediction. The result holds for arbitrarily rapid transitions, without identifying local H0 with H(0).
- The calibrated original Pantheon 0.023<=z<=0.15 window yields a weighted equivalent expansion scale 73.36115 km/s/Mpc. With DESI DR2, Planck conventional early calibration and the matching effective M_B calibration, the conservative joint incompatibility bound is p<=0.03958 (arbitrary cross-correlation, joint Gaussian errors). Fixed early calibration gives p<=0.00732; doubled early uncertainties give p<=0.10217. This is not a detection of a particular physical mechanism.
- A separate, weaker-assumption geometric inequality bounds the combined SN/BAO calibration A=M_B+5 log10(r_d/Mpc)+5 log10(eta), where eta=D_L/[(1+z)D_M]. For the eight Pantheon bins z>=0.510, assuming flat expanding FLRW and nondecreasing H(z), A<=-8.49110 at one-sided nominal 95%, conservatively allowing arbitrary Gaussian BAO/SN cross-correlation. The two central calibrations imply A=-8.40988 if eta=1. At those central values the bound corresponds to eta<=0.96329, rd<=141.690 Mpc, or M_B<=-19.32902 if the other two factors are fixed. These slices are not separate detections, and the constraint does not identify which calibration is wrong.
- The generalized geometric test allows H to decline by up to 23.08% toward higher redshift within adjacent BAO redshift intervals. At that allowed decline the fixed-calibration-hypothesis test with calibration uncertainties gives p<=0.04355 (nominal exploratory, unknown Gaussian correlations). Without an upper bound on the decrease of H, the simple monotonic-distance test is inconclusive.

The absolute-calibration tension, the inappropriate use of an H0 prior for very late transitions, and the A degeneracy are already known; see [literature](LITERATURE.md). The candidate contribution is the specific finite-distance comparison theorem and the conservative chord/ratio confidence bounds without expansion reconstruction. No claim of first discovery of the Hubble tension, phantom behavior or distance-duality violation.

## 2. Finite-redshift comparison theorem

Let z_l be any redshift 0<z_l<=z_min=0.295 (the lowest DESI BAO point). Let m be a lower bound on the physical matter density omega_m, and define

    K(z) = H(z)^2 - 100^2 m [(1+z)^3-1],
    H_h(z)^2 = h^2 + 100^2 m [(1+z)^3-1],
    D_h(z) = c integral_0^z dz'/H_h(z').

Here h has units km/s/Mpc; it labels a comparator, not necessarily H(0) of the real universe. Conserved matter with omega_m>=m, standard radiation and positive nonphantom separately conserved DE ensure K(z) is nondecreasing. All models in the theorem must have positive H over the domain.

Suppose the real flat comoving distance D(z_l)<=D_h(z_l). If K(z)<h^2 for all z<=z_l, then 1/H(z)>1/H_h(z) throughout and the integrated distance must instead be greater. Therefore K reaches h^2 at or before z_l (or has supremum at least h^2, which suffices by continuity). Monotonicity then ensures H(z)>=H_h(z) for every z>=z_l. Consequently

    D(z)<=D_h(z), D_H(z)<=c/H_h(z), for z>=z_l,

and the isotropic BAO distance D_V also cannot exceed the comparator. This is the distance-envelope result of 003 with a finite-distance condition rather than a point derivative condition.

If the DESI positive Gaussian score of 003 rejects the comparator envelope at level alpha_B, the existence of **any** z_l in (0,0.295] with D(z_l)<=D_h(z_l) is rejected simultaneously at that level. This is one composite null and does not require independent pointwise tests or a redshift-grid correction.

Define the finite-redshift equivalent scale h_eq(z) through D(z)=D_{h_eq(z)}(z), where the positive root exists. The test provides a simultaneous upper confidence bound for h_eq throughout that low-z window, not a reconstruction of H(z). A local weighted equivalent scale is the comparator fitting the nonnegative weighted calibrated SN magnitudes, with the same physical matter density. It is not necessarily the actual Hubble constant.

### Calibration and confidence construction

Use the original Scolnic et al. (2018) Pantheon 40-bin data and full covariance (systematic matrix plus dmb^2 diagonal). Source data are stored verbatim and licensed in 003. Select bin effective redshifts 0.023<=z<=0.15 (14 bins, standard local Hubble-flow window), weight by inverse diagonal variance normalized to sum to one, and propagate the complete selected covariance. Weighted apparent magnitude 18.2182972173, sigma=0.0101360056 mag.

The effective local absolute-magnitude calibration appropriate to this exact compilation is M_B=-19.2478 +/- 0.0294 mag, from the authors' CalPriorSNIa update for Riess et al. (2022). This is an effective derived prior, not a new independent measurement or a full local-network likelihood. The earlier original-Pantheon calibration from 2019 is -19.2334 +/- 0.0404. No Pantheon+ or Union magnitude prior is substituted.

For total alpha, split alpha/2 to SN+calibration contrast, alpha/4 to DESI score, alpha/4 to early nuisance lower bounds (half of the latter each for omega_m, rd). With fixed calibration, allocate alpha/2 to DESI. Lower omega_m and rd are conservative. K(z) remains nondecreasing relative to the lower matter density on the good nuisance event. Invert the DESI test for h_upper. Every true local distance is at least D_{h_upper}(z) except on an event of probability <=alpha/2. Compare the weighted apparent magnitudes with the implied distance moduli plus the observed M_B. On the good event the observed gap cannot exceed the calibration-minus-magnitude Gaussian noise. Its variance is bounded by (sigma_M+sigma_SN)^2 under arbitrary correlations, assuming joint Gaussianity; under independence use the quadrature sum. A union bound gives the total rejection level. Fixed allocations as alpha varies give the p-value upper bound by inversion.

| SN window | N bins | central equivalent h | p upper fixed early, worst corr | p upper uncertain early, worst corr | p upper uncertain, SN/cal independent |
|---|---:|---:|---:|---:|---:|
| .023-.15 (primary) | 14 | 73.36115 | .007315 | .039578 | .016042 |
| .05-.15 | 10 | 72.87417 | .021609 | .079980 | .036569 |
| .023-.10 | 9 | 74.26151 | .003467 | .021004 | .004813 |
| .023-.295 | 23 | 73.72114 | .002802 | .020598 | .008727 |

Sensitivity tests, not independent evidence. For primary at alpha=.05, fixed early h_upper=69.496389; with uncertain early m=0.140252524, rd_lo=146.440597, h_upper=70.533263. The conservative magnitude gaps are 0.113404 and 0.083161 mag. Older calibration with uncertainty gives p<=.052586, and inflating the Planck marginal errors by 2x/3x gives .102171/.192184. The conventional Planck early calibration is model-dependent; no use of full CMB likelihood here. Binned SN and BAO likelihoods may not faithfully represent extremely rapid intra-bin changes.

### Finite required density depletion

The argument generalizes even when K is not monotone. If K can decline by at most Delta between any u<v in [0,2.33], then D(z_l)<=D_h(z_l) implies K(z)>=h^2-Delta for z>=z_l. The integrated distance at z_l is already <=D_h(z_l)<=D_sqrt(h^2-Delta)(z_l). Hence every BAO observable is capped by the latter comparator (for positive h^2-Delta; if not, the required drop is already larger). Obtain a lower confidence bound h_local on the maximum finite-z equivalent scale from the SN+calibration contrast, and an upper bound h_BAO from DESI. Joint coverage with the same allocation implies Delta >= max(0,h_local^2-h_BAO^2). In flat GR this requires at least that much decrease in DE physical density toward the past, in units of 100^2, because other conserved standard components are nondecreasing relative to m. It is a decrease between two epochs, not necessarily a change relative to today's density.

| 95% simultaneous bounds | h_local lower | h_BAO upper | minimum drop in effective omega_DE |
|---|---:|---:|---:|
| Fixed early calibration | 70.69933 | 69.49639 | 0.0168647 |
| Conservative early-calibration uncertainty | 70.72445 | 70.53326 | 0.00270064 |

The latter is small and fragile to calibration inflation. Neither is evidence for a microscopic phantom particle.

### Additional independent BAO sensitivity

Use the DESI-footprint-excised DES Y6 angular measurement D_M(.851)/rd=19.74 +/- .60 (Mena-Fernandez et al. 2026). Treat its Gaussian approximation as independent of DESI (as designed in that paper). Fix the additional score weight from the envelope derivative at h=70, not the observed residual. DES Y6 alone conditional 95% upper is 76.5861; combining with DESI gives 69.41510 fixed calibration and 70.41908 with the 003 conservative allocation, versus 69.38976 and 70.39621 with DESI alone. Under the finite-ladder joint split, the minimum required omega_DE drop becomes .0165210 fixed and .00239057 uncertain. The new point does not drive the result or improve it materially.

## 3. Geometric calibration bound without requiring nonphantom DE or a physical matter-density calibration

For flat expanding FLRW, D_M(z)/rd is the integral of positive f(z)=c/[rd H(z)]. If H(z) is nondecreasing, f is nonincreasing and D_M is concave. This is weaker than nonphantom DE: even an effective phantom component may satisfy it if total H increases toward the past. No gravitational field equation is used. On an interval bracketed by transverse BAO measurements at a,b, the comoving distance at z is no smaller than the chord:

    D_M(z)/rd >= (1-t) B_a + t B_b,   t=(z-a)/(b-a).

For low-z sensitivity tests, the BGS D_V(.295)/rd can be used as a lower bound on D_M(.295)/rd: under nondecreasing H, z D_H(z)<=D_M(z), so D_V^3=z D_H D_M^2<=D_M^3. The primary selection z>=.510 uses no D_V in the score.

With distance duality eta(z)=D_L(z)/[(1+z)D_M(z)], and standardized magnitude

    m(z) = M_B + 25 + 5 log10[(1+z_hel) (rd/Mpc) (D_M(z)/rd) eta(z)],

define A(z)=M_B+5log10(rd/Mpc)+5log10 eta(z). If all included bins have A(z)>=A_min, their mean magnitudes are bounded below by the corresponding chord distances with A_min. The data thus give an upper confidence bound on constant A, or on its minimum across the selected bins, without measuring either absolute calibration. Here Pantheon binned z_hel=z_cmb. Treat compressed redshifts as effective node values; this cannot establish bounds for arbitrary sub-bin behavior in the original galaxy or light-curve data.

### Gaussian chord test

A coordinatewise Bonferroni distance lower bound was first tested; it was inconclusive for all redshift windows examined (geometry.mjs). Rather than spend the entire error budget on individual BAO distances, use a fixed finite interval containing each true BAO distance with high probability. Design interval centers from a fixed reference h=67.36, physical matter .143, rd=147.09, widths +/-6.5 published marginal sigma. These design choices do not fit residuals or constrain the true model to the reference. Require an observable witness that all measured values +/-Phi^-1(1-beta/16) sigma lie inside the design intervals (beta=.005, 7 BAO coordinates and one ruler variable, 16 tails). The true parameters are then inside except on an event of probability <=beta. If witness fails no bound/rejection is reported. The witness passes.

For positive x in fixed [l,u], the concavity of log implies

    5 log10 x >= s*x + b,
    s=5 log10(u/l)/(u-l), b=5log10(l)-s*l.

Apply this to each affine BAO interpolation and optionally the ruler. The resulting lower distance-modulus envelope is affine in the BAO data and rd, so a nonnegative weighted mean SN magnitude gives a linear Gaussian contrast. Choose fixed inverse-diagonal-variance SN weights and propagate full SN covariance. For the primary eight high-redshift bins (.5174,.5742,.6299,.724,.821,.9511,1.2336,1.6123), the BAO score sigma is .01307264 mag, SN sigma .01659636, rd sigma .00383852. The chord loss relative to central interpolated log distances is only .005325 mag. At M_B=-19.2478 and rd=147.09 the gap is .1313743 mag. Under common calibration and duality, the true mean gap is <=0. For arbitrary joint Gaussian cross-correlations use the sum of the four marginal score standard deviations, .06290752, as a conservative upper standard deviation. For independent BAO, SN, rd and MB, use their quadrature sum. A valid conditional one-sided p upper bound is beta+normal_sf(gap/sigma_bound), provided witness passes. Worst corr .0233821, independent .0051540. Normal CDF JS approximation absolute error <8e-8; not material at these p-values.

For the calibration-invariant A bound, omit the ruler measurement and its uncertainty; the fixed reference is only a design choice for dimensionless BAO bands. At beta=.005, worst corr one-sided 95% A_upper=-8.49110114; independent BAO/SN A_upper=-8.50558391. This is an upper bound, not an estimate of A. With central rd and eta=1, M_B_upper=-19.32901688, or with central MB and eta=1, rd_upper=141.69019 Mpc. With both central calibrations fixed, some bin must have eta<=.96328905. The conditional limits do not establish nonconservation of photons, calibration errors or early new physics. Ordinary photon loss/opacity would increase inferred luminosity distance (eta>1), the wrong sign for this particular normalization deficit.

Alternative redshift windows and positive minimum-variance weights are archived in chord_results.json. The 8-bin primary uses the physically defined first anisotropic DESI redshift cutoff, but the analysis is exploratory, not preregistered. The worst-correlation p bound for the .295+ window is .02628; .15+ is .08056 with inverse-variance weights. No omnibus search-adjusted significance is claimed; a naive Bonferroni over ten reported variants would eliminate 95% rejection. This is a conservative conditional methodological result requiring independent replication.

## 4. Relax the nondecreasing-H hypothesis

Within each adjacent BAO interval [a,b] above z=.51, suppose H(v)>=H(u)/k for every a<=u<=v<=b, k>=1. Equivalently f(v)<=k f(u); k permits a maximum fractional decline 1-1/k. Integrating across the two sides of an intermediate z gives mean(f_right)<=k mean(f_left), so

    D_M(z)/rd >= (1-s) B_a+s B_b,
    s=t/[t+k(1-t)].

This reduces to the usual concavity bound at k=1 and approaches monotonicity alone at k->infinity. Replace the interpolation weights in the same fixed-band Gaussian chord construction. No DE density parameterization, no equation of state and no gravitational dynamics assumed; flat geometry and constant comoving ruler remain necessary.

| k | allowed decline | p upper, worst Gaussian correlations | A upper (worst correlation) |
|---|---:|---:|---:|
| 1 | 0% | .02338 | -8.49110 |
| 1.05 | 4.76% | .02631 | -8.48728 |
| 1.10 | 9.09% | .02943 | -8.48367 |
| 1.20 | 16.67% | .03619 | -8.47699 |
| 1.30 | 23.08% | .04355 | -8.47095 |
| 1.50 | 33.33% | .05968 | -8.46041 |
| 2 | 50% | .10401 | -8.44043 |
| 10 | 90% | .44638 | -8.36598 |
| infinity (limit) | 100% | .62752 | -8.33491 |

At the tested k=1.3 the constraint remains below nominal .05. Thus if both calibration measurements are taken at face value and distance duality and flatness hold, reconciling these compressed observations by expansion alone would require a substantial decline of H toward the past within an adjacent BAO interval. The result is a conditional requirement, not evidence such a decline exists. This sensitivity scan is exploratory, not a family-wise detection. In flat GR with standard matter, decreasing H toward larger z requires violation of the total null energy condition; effective phantom DE alone does not necessarily suffice. Removing all restrictions on H makes this test inconclusive.

## 5. Validation, reproducibility, blockers

- 500 arbitrary synthetic monotone-K histories, including rapid smooth steps, obey finite-redshift envelope; worst prediction-minus-cap = -0.0208062. Numerical integrals via adaptive SciPy quadrature. 2000 discrete bounded-ratio inverse-H histories obey the generalized chord. Neither simulation is an observation of nature.
- 200,000 simulated saturated Gaussian score draws at correlations 0,.5,1 yield rejection rates with worst-case standard deviation .00163,.018505,.045205 at .045 nominal; true SD rates .04467,.04431,.045205. Witness failure only reduces rejection under the fixed-design argument. These are score-level checks, not end-to-end survey simulation.
- Original coarse coordinatewise approach failed; retained with code and outputs. A first nested JS implementation of the finite-redshift test timed out; Python version runs to completion. The finite Python test used the exact summary of the original Pantheon file computed in JS; it also contains raw-file recomputation and comparison for repository reproduction. The exact current results are recorded below and in JSON.
- Full Pantheon+ covariance (33.28 MB) and DES-Dovekie full precision matrix (6.24 MB NPZ) could not be obtained via the available data connection. Original Pantheon is older than current compilations, and data/corrections overlap. A full modern local-distance-network likelihood with calibrated host distances, peculiar velocities, original SNe and common covariance was identified but not run. Do not equate the effective M_B prior with independent raw calibrator data. No full CMB Boltzmann likelihood or raw DESI clustering reprocessing.
- The latest independent DES Y6 BAO point is used only in the finite-envelope sensitivity, not the high-redshift chord tests. It was retrieved from the published compilation (see source). All claims retain Gaussian compressed-likelihood and FLRW assumptions. No proof of novelty beyond targeted literature review.

Reproduce from this directory (with adjacent 002 and 003 intact):

    python -m pip install -r ../003/requirements.txt
    node geometry.mjs
    node chord.mjs
    node hubble_drop.mjs
    OPENBLAS_NUM_THREADS=1 python finite_ladder.py
    OPENBLAS_NUM_THREADS=1 python extension.py

Node 18+, Python 3, NumPy/SciPy. The JSON files preserve executed JS results and sufficient statistics. For extension.py regenerate chord_results.json by redirecting node chord.mjs if inputs change. See [LITERATURE.md](LITERATURE.md) for links and dates, and [RUN_RECORDS.md](RUN_RECORDS.md) for selected numerical outputs. This is a research record awaiting independent review, not an accepted scientific contribution.
