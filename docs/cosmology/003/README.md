# PROMETHEUS 003 — A distance-envelope obstruction to non-phantom solutions of the Hubble tension

**Exploratory AI-assisted research, 2026-11-28. Awaiting independent scientific review.** This investigation both falsifies a frozen model from [002](../002/README.md) on an alternative SN compilation and develops a shape-independent bound. It does not claim that acceleration has ended or that new fundamental physics has been discovered.

## Central result

In flat general relativity, with a conserved matter component of physical density omega_m=Omega_m h^2, nonnegative separately conserved dark energy satisfying w(z)>=-1, and a fixed comoving BAO ruler, all three BAO distance observables have an upper envelope at any stipulated H0. The envelope is the radiation-free LCDM distance vector with the same H0, omega_m and ruler. A nonnegative covariance-weighted projection gives a valid one-sided Gaussian test for **every** such history, not just for fitted w0-wa models.

Using the 13 DESI DR2 distance measurements and Planck central early-calibration values omega_m=0.1430, rd=147.09 Mpc:

- H0 < 69.38976 km/s/Mpc (one-sided 95% confidence, calibration held fixed).
- H0 < 70.39621 km/s/Mpc (95% confidence, conservative Gaussian marginal calibration uncertainty with nuisance allocation beta=0.01; correlation unspecified).
- If H0 is exactly 73.04, omega_m fixed to 0.1430, a nonphantom solution requires rd < 142.53323 Mpc (95%), or effective DE density at some 0<z<=2.33 below 86.686% of its present value if rd is fixed at 147.09. With conservative calibration uncertainty the latter ratio is below 90.359%.
- With a fixed confidence-error allocation, comparing the local SH0ES estimate 73.04 +/- 1.04 to the BAO bound gives a conservative p-value upper bound 0.02504 **conditional on the Gaussian early-calibration and local-H0 assumptions**. Doubling both early-calibration marginal errors raises this to 0.08602. The 12.13 Gaussian-standard-deviation BAO score at exactly H0=73.04 and fixed early calibration is **not** a measured significance of the Hubble tension.

The early calibration is derived from Planck's standard analysis and is not theory-free. This is a conditional, nonparametric late-expansion result, not a full CMB analysis or a proof that all late-time solutions fail. An abrupt transition can invalidate the interpretation of a distance-ladder fit as the mathematical point derivative H0; this must be investigated using calibrated individual SN distances.

## 1. Frozen Pantheon transfer test (negative result)

Use Scolnic et al. (2018) original 40-bin Pantheon distances, statistical diagonal dmb^2 plus the full supplied systematic covariance. Both redshift columns coincide in these binned files. Profile one magnitude offset. Do not combine Pantheon and Union as independent SN data: the releases overlap. This is a cross-compilation prediction test, not a statistically independent confirmation.

| Frozen Union3.1+DESI model from 002 | Pantheon-only chi2 | DESI+Pantheon chi2 |
|---|---:|---:|
| LCDM | 39.36745 | 49.91226 |
| Fixed d=2/3 cessation | 54.08479 | 63.48907 |
| Flexible transition | 51.54379 | 60.86311 |
| CPL | 48.66644 | 56.64127 |

Reoptimizing against DESI+Pantheon gives:

| Model | chi2 | q0 |
|---|---:|---:|
| LCDM | 49.57163 | -0.55405 |
| Constant w | 49.27373 | -0.52789 |
| CPL | 49.19090 | -0.55483 |
| Fixed d=2/3 transition | 49.57163 | +0.14865 (zc hits 1e-7 lower search bound) |
| Free transition | 49.41302 | -0.52318 (zc hits 1.2 upper bound, d=0.02809) |

The previous finite-duration cessation model incurs delta chi2=14.71734 in Pantheon alone. There is no meaningful improvement for a finite transition after refitting. A discontinuous limiting inference of q0 at zc->0 is exactly the nonidentifiability identified in 002; it is not evidence for cessation. Pantheon-only LCDM reproduces Omega_m=0.296255. Increasing Simpson integration resolution from 64 to 256 subintervals changes optimized joint chi2 by <3e-8. Multi-start bounded Nelder-Mead. Complete outputs: [pantheon_results.json](pantheon_results.json).

The original Pantheon release is older, not Pantheon+, and has overlapping objects and calibration ancestry with Union. The newer DES-Dovekie full systematic covariance (6.24 MB NPZ) was identified but could not be retrieved through the available data connection. Its full-likelihood comparison remains outstanding; no stat-only substitute has been used.

## 2. Derivation of the universal upper envelope

Use h0=H0/(100 km/s/Mpc). Densities expressed as physical omega_i=Omega_i h0^2. Under separate DE conservation,

    d rho_DE / d ln(1+z) = 3(1+w) rho_DE.

If rho_DE>=0 and w>=-1, then rho_DE(z)>=rho_DE(0). For conserved cold matter, rho_m(z)=rho_m(0)*(1+z)^3. Standard photons and neutrinos add nonnegative density growth to the past (treating the present nonrelativistic matter density as dust is conservative). In flat GR,

    H(z)^2 >= H0^2 + 100^2 omega_m [(1+z)^3-1] = H_min(z)^2.

Hence D_H/rd <= c/(rd H_min), D_M/rd <= integral_0^z c/(rd H_min) dz, and D_V/rd <= [z (D_H/rd)_max (D_M/rd)_max^2]^(1/3). The last follows because the function is increasing in both positive factors. The exact constant-density limit saturates the envelope if radiation is omitted. No reconstruction, smoothness prior or dark-energy equation-of-state parameterization enters this inequality.

Let y be the 13-dimensional Gaussian DESI observation, C its full covariance, B(H0,omega_m,rd) the componentwise cap. Choose a fixed vector a>=0 with a^T C a=1. Since E[y]<=B under the null,

    Z = a^T(y-B) has variance 1 and mean <=0.

Reject at level alpha when Z>Phi^-1(1-alpha). This one-sided composite-null statement remains valid for arbitrary correlations within the supplied covariance because the mean inequality is preserved by nonnegative a.

Design weights from g=-dB/dH0 at fixed design H0=70, omega_m=0.1430, rd=147.09, not from observed residuals. The unconstrained locally optimal Gaussian direction a proportional to C^-1 g is already nonnegative. (The script has a nonnegative least-squares fallback.) Normalized weights in the 002 data order:

    [5.46538152,2.74097406,0.83030902,2.58714321,0.95319929,
     3.38528169,1.68815452,0.98193437,0.87500898,0.20188474,
     0.19174720,0.40980956,1.28569637]

These are fixed for the primary tests. Since the flat cap decreases monotonically with H0, invert a single test for an upper confidence limit. At exactly 73.04, Z=12.13479765 and p_conditional=3.4540e-34; this holds the calibration and H0 fixed. It is not a joint-data significance.

### Nuisance calibration uncertainty

Planck baseline TTTEEE+lowE+low-l temperature+lensing, no BAO, reports omega_m=0.1430 +/- 0.0011 and rd=147.09 +/- 0.26 Mpc. Treat these marginal estimators as Gaussian for this conditional analysis. For beta total nuisance error, simultaneous lower bounds

    wm_lo = wm_obs - Phi^-1(1-beta/2) sigma_wm
    rd_lo = rd_obs - Phi^-1(1-beta/2) sigma_rd

hold with probability >=1-beta by the union bound, without assuming the two errors independent. Both lower values give a larger, conservative BAO cap. On the good event, Z at these lower values is no larger than Z at the true nuisance values, so total type-I error is bounded by beta+alpha_BAO. With beta=0.01, alpha_BAO=0.04, wm_lo=0.14016659, rd_lo=146.42028438, H0_upper=70.39621385.

For fixed-alpha inversion use beta=alpha/2, alpha_BAO=alpha/2. For a Gaussian local-H0 measurement use alpha/2 for its lower bound, alpha/4 for the two early-calibration lower bounds, alpha/4 for the BAO rejection. These nested tests give an upper p bound by inversion, even under unspecified correlations of the measurements if the marginals are valid and design weights fixed. The resulting bounds at exactly H0=73.04 and including the Gaussian SH0ES uncertainty respectively are 7.43592e-9 and 0.0250374. No correction for the full exploratory research process is asserted. Using twice the quoted early errors yields 0.0002053 and 0.08602; three times yields 0.00747 and 0.18529. Model dependence of the early calibration matters more than these formal Gaussian error estimates.

### Required density change and ruler frontier

Suppose rho_DE(z)>=F rho_DE(0) for all z<=zmax, 0<F<=1. Since the present DE density cannot exceed h0^2-omega_m (positive radiation), the same envelope applies at effective H^2=100^2[omega_m+F(h0^2-omega_m)] rather than H0^2. Thus inverting the bound for F yields a constraint on the minimum past DE density without fitting w(z). With H0=73.04 exactly and Planck central calibration, min rho_DE(z)/rho_DE(0) <0.8668567 at 95% somewhere by z=2.33. Restricting to z<=0.934 gives <0.8719000; for positive DE throughout this implies a log-redshift-averaged effective w<-1.06928 from today to some redshift in that range. The conservative calibration-uncertain all-bin ratio bound is <0.9035856. These are conditional statements about an effective separately conserved component, not evidence for microscopic phantom particles or total NEC violation. They need not hold in modified gravity, interacting matter/DE, or a changing ruler.

At stipulated H0=73.04, the 95% rd ceiling as a function of omega_m is:

| omega_m | rd upper (Mpc) |
|---:|---:|
| 0.12 | 147.173 |
| 0.13 | 145.078 |
| 0.14 | 143.104 |
| 0.143 | 142.533 |
| 0.15 | 141.238 |
| 0.16 | 139.469 |

These are slices of the same conditional confidence test, not independent measurements. This exposes how a reduction of the early ruler or matter density could evade the obstruction.

### Curvature generalization

For physical curvature omega_k=Omega_k h0^2, the H_min^2 expression gains 100^2 omega_k[(1+z)^2-1]. Given an externally specified bounded physical-curvature interval, partition it into cells [klo,khi]. Use klo for the lower H^2 envelope and the resulting upper comoving radial distance. For transverse distance, use khi in S_k(chi): sinh for open, chi for flat, and sin capped at its maximum at pi/2 for closed. The capped geometric function is increasing in both the chi upper bound and curvature density, so this is a conservative cell-wise upper bound, not a grid-point search. Maximize a^T B_cell over the finite cover. For the tested physical intervals H_min^2 stays positive and caps decrease monotonically in H0. Numerical Gauss-Legendre integral accuracy checked against adaptive quadrature in the flat limit (2.1e-14).

| max abs(omega_k) | approx max abs(Omega_k) at H0=70 | H0 95% upper, fixed calibration |
|---:|---:|---:|
| 0 | 0 | 69.38976 |
| 0.0005 | 0.00102 | 69.41978 |
| 0.0025 | 0.00510 | 69.53996 |
| 0.005 | 0.01020 | 69.69038 |
| 0.01 | 0.02041 | 69.99189 |
| 0.025 | 0.05102 | 70.90189 |
| 0.05 | 0.10204 | 72.43726 |

400-cell cover; 100-cell values are slightly looser. These are conditional curvature sensitivities, **not** an observational determination of curvature or an unrestricted-curvature bound. No claim made beyond this domain.

### Hostile checks

- Re-fetched DESI mean and covariance from the original Cobaya data repository; exact entries in 002 match after reordering the two Ly-alpha observables.
- All 500 arbitrary synthetic nonphantom polynomial-w histories satisfy componentwise distance cap. 100,000 Gaussian boundary simulations yield false rejection 0.05096 at 5%; nonzero negative mean shifts reduce this (0.02005, 0.00007).
- Alternative positive inverse-sigma weights give H0 upper=69.34346. Removing any one DESI redshift bin gives bounds 69.15969–69.60308, not driven by one bin.
- Hypothetical extra independent fractional distance errors 0.3/0.5/1/2% give 69.4164/69.4608/69.6382/70.1314. Fully correlated common-scale Gaussian errors give 69.6578/69.9099/70.2587/71.3043. Covariance inflation uses observed distances to set approximate scale, so these are sensitivity checks, not exact coverage proofs of the augmented error model.
- The Gaussian likelihood itself is compressed; very fast or unusual expansion can invalidate its use. A fiducial-cosmology audit of the raw DESI clustering measurement remains necessary.

## 3. Independent early-universe geometric check of cessation

We computed a physical flat background with standard photon density, Fermi-Dirac massive-neutrino integral (one 0.06 eV massive species, effective N_eff=3.046), baryons, CDM and DE. At Planck central physical densities and recombination/drag redshifts, direct sound horizon integrals give rstar=144.43379 and rd=147.09372 Mpc, close to published 144.43 and 147.09. Ratios normalized to published central values for nearby density changes. Solve plateau DE density so that theta_star=rstar/DM(zstar) equals the observed acoustic angle, with no H0 prior.

With fixed Planck central early densities, DESI+Union3.1 comparison:

| Model | H0 | q0 | late chi2 |
|---|---:|---:|---:|
| LCDM | 67.3561 | -0.52703 | 59.01549 |
| Frozen cutoff from 002 | 64.5128 | +0.17190 | 57.67960 |
| Refit fixed d=2/3 | 65.2565 | +0.16801 | 56.40155 |
| Refit free transition | 65.4675 | +0.03043 | 56.37109 |

The conditional LCDM solution reproduces Planck H0 central value without fitting H0 directly. Fixed early densities are a conditional slice, not a likelihood marginalized over Planck parameters. Shifting cold-matter density by +/-2 reported marginal sigma changes chi2 substantially; all fitted cessation cases lower H0 relative to conditional LCDM.

Next we used Chen, Huang & Wang (2019), Table I, flat wCDM distance-prior mean (R,l_A,omega_b)=(1.7493,301.462,0.02239), standard deviations (0.00465,0.0895,0.00015), and correlation matrix [[1,.47,-.66],[.47,1,-.34],[-.66,-.34,1]]. Same compression for all models, no double counting of Planck marginal priors. Approximate recombination and drag redshift variations via Hu-Sugiyama/Eisenstein-Hu differential formulae anchored at Planck central values. This is not a full power-spectrum likelihood; lensing, ISW and perturbations of the proposed transition are not calculated. Independent of the simple bound in section 2.

| DESI + Union3.1 + approximate CMB distance priors | total chi2 | H0 | q0 | AIC (common SN offset omitted) |
|---|---:|---:|---:|---:|
| LCDM | 43.75743 | 68.50313 | -0.54758 | 49.75743 |
| Fixed cessation | 38.35436 | 65.87539 | +0.16281 | 46.35436 |
| Flexible transition | 38.27552 | 66.15097 | +0.00734 | 48.27552 |
| Constant w | 43.32203 | 68.08690 | -0.52335 | 51.32203 |
| CPL | 34.90744 | 66.90342 | -0.28282 | 44.90744 |

Cessation is not eliminated by the approximate CMB geometric summary combined with Union3.1, but CPL fits better and all cessation solutions worsen the absolute-H0 discrepancy. Fixed recombination redshifts instead of differential changes give very similar rankings: 43.5115, 38.1480, 38.0694, 43.0543, 34.8602 respectively. Pantheon's failed frozen prediction stands. Do not interpret these fits as detection of positive q0.

A useful separate analytic argument: fixing the early physical densities, sound horizon at last scattering and acoustic angle to a constant-density reference, any positive separately conserved nonphantom model with larger H0 has H(z)>H_ref(z) and smaller comoving distance to last scattering. It therefore cannot match the same acoustic angle. This familiar geometric obstruction explains the lower H0 from the conditional fits. The BAO envelope does not require the acoustic-distance constraint itself.

## 4. Reproduction

From this directory, with adjacent 002 present:

    node pantheon.mjs
    python -m pip install -r requirements.txt
    OPENBLAS_NUM_THREADS=1 python nonphantom_bound.py
    OPENBLAS_NUM_THREADS=1 python stress.py
    OPENBLAS_NUM_THREADS=1 python curvature_interval.py
    OPENBLAS_NUM_THREADS=1 python acoustic_anchor.py
    OPENBLAS_NUM_THREADS=1 python compressed_cmb.py

Node 18+, Python 3, NumPy/SciPy. No paid services, GPU or network required once cloned. The BAO and Union inputs are shared with investigation 002. Pantheon data files are copied verbatim from the source release; see license and source below. No claims of independent review or publication-level validation.

## Sources and novelty

- DESI Collaboration, DR2 Results II, Phys Rev D 112 083515 (2025), https://doi.org/10.1103/tr6y-kpc6 and https://arxiv.org/abs/2503.14738. Data https://github.com/CobayaSampler/bao_data/tree/master/desi_bao_dr2 ; mean file blob 8aff444fdb42c0946342aa0011ab287eda097c4c; covariance blob fd8e5697ab61379b07b52efb781ea6713417a4d9.
- Scolnic et al. (2018), ApJ 859 101, https://arxiv.org/abs/1710.00845 , source https://github.com/dscolnic/Pantheon/tree/master/Binned_data ; lcparam_DS17f.txt blob 1a9a8865a09ebc5dca570cd2a8965c3747e7f3c0, sys_DS17f.txt blob 72e60029c45a18e775bbf6b8935d3dab58417c4d. See PANTHEON_LICENSE.txt.
- Planck 2018 VI, https://doi.org/10.1051/0004-6361/201833910 ; Planck parameter tables https://wiki.cosmos.esa.int/planck-legacy-archive/images/4/43/Baseline_params_table_2018_68pc_v2.pdf , table 2.17, page 26 (Planck only).
- Chen, Huang & Wang (2019), Distance Priors from Planck Final Release, https://arxiv.org/abs/1808.05724 , Table I p.3, wCDM. Covariance used in compressed_cmb.py.
- Riess et al. (2022), SH0ES H0, https://doi.org/10.3847/2041-8213/ac5c5b .
- DES-Dovekie (2026), https://doi.org/10.1093/mnras/stag632 ; release https://github.com/des-science/DES-SN5YR/tree/main/4_DISTANCES_COVMAT . Not analyzed here.
- Union3.1 data and provenance in [002](../002/README.md).
- Related work: late-time phenomenology https://doi.org/10.1103/PhysRevD.109.023525 ; BAO miscalibration no-go https://doi.org/10.1103/pn9j-8whx ; geometric obstruction and BAO-SN shape tension https://doi.org/10.1103/hv6b-kccr ; recent shape-wall study https://arxiv.org/abs/2607.21244 ; model-independent low-redshift DE reconstruction https://doi.org/10.3847/1538-4357/ae56f5 .

The broad no-go for late-time nonphantom solutions is known. The candidate incremental methodological contribution is the simple positive-score finite-sample confidence construction using all correlated DESI distances and the direct finite density-depletion/ruler/curvature bounds. Novelty of that exact combination has not been exhaustively established. A serious next falsification is a full Boltzmann likelihood and raw DESI robustness to rapid late transitions, original calibrated local SN distances rather than a Gaussian H0 point estimate, disjoint or overlapping-SN-aware catalogue comparison, and independent early-physics calibration. Neither new fundamental physics nor a resolution of the Hubble tension is claimed.
