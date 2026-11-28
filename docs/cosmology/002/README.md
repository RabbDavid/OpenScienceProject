# PROMETHEUS 002 — Has cosmic acceleration already ended?

**Exploratory AI-assisted research, 2026-11-28. Not peer-reviewed.**

## Central results

1. A compact, compensated perturbation to inverse expansion speed changes the sign of q(0) while preserving H0 and **every compressed distance and radial measurement above its cutoff** exactly. For DESI DR2 + Union3/Union3.1, a cutoff below z=0.05 is invisible to these node-level likelihoods. This is a kinematic existence proof, not a physical detection or a claim about the uncompressed surveys.
2. A separately conserved positive-density, nonphantom effective dark-energy fluid with w(0)=-1/3 gives a cessation history that fits DESI DR2 + Union3 better than flat LCDM by 8.932 in chi-square. The improvement persists, reduced to 6.097, with Union3.1/UNITY1.8. The recalibrated sample is overlapping, not an independent experiment.
3. Freeing the transition amplitude instead gives slightly better fits with q(0)<0. Standard CPL also fits slightly better. **These likelihoods do not discriminate the sign of present acceleration.** Do not confuse a preference for a particular time-dependent family over LCDM with a detection of cessation.

## Results

All fits use 13 DESI distance observables, 22 SN spline nodes, the full supplied Gaussian covariance/precision matrices, and a profiled SN magnitude offset. No external H0, sound-horizon, CMB, growth or lensing prior. Dust plus DE, spatially flat GR for dynamical comparisons; radiation negligible over fitted redshifts. BAO and SN likelihoods assumed independent. SN-only LCDM reproduces Omega_m=0.355924 for Union3 and 0.334752 for Union3.1, consistent with published estimates.

| Model | fitted shape + BAO scale parameters | Union3 chi2 | Union3.1 chi2 | Union3.1 q0 | Union3.1 AIC |
|---|---:|---:|---:|---:|---:|
| Flat LCDM | 2 | 38.81391 | 40.62542 | -0.54699 | 44.62542 |
| Flat wCDM | 3 | 32.14182 | 36.29176 | -0.44323 | 42.29176 |
| Flat CPL | 4 | 28.78325 | 34.34161 | -0.29198 | 42.34161 |
| Fixed d=2/3 transition | 3 | 29.88178 | 34.52808 | +0.16085 | 40.52808 |
| Free d transition | 4 | 29.31427 | 34.40373 | -0.01542 | 42.40373 |

The common SN offset parameter adds the same 2 to every AIC if counted explicitly, so it is omitted. AIC is descriptive, not a correction for post-hoc model selection.

Union3 fixed-d best: m=0.289311606, z_cut=0.311335838, A=29.215018723, q0=+0.163913, first recent q crossing z=0.037888, chi2_BAO=8.91587, chi2_SN=20.96590.
Union3.1 fixed-d best: m=0.291808745, z_cut=0.234855647, A=29.320224330, q0=+0.160849, first recent q crossing z=0.028107, chi2_BAO=9.40428, chi2_SN=25.12380.
Union3.1 free-d best: m=0.291243625, z_cut=0.294571623, d=0.495901695, A=29.299125156, q0=-0.015421.
Union3.1 CPL: Omega_m=0.32153944, w0=-0.77821434, wa=-0.74803201.

If rd=147 Mpc is imposed *after* fitting, the fixed-d model gives H0=66.246 km/s/Mpc versus LCDM 68.832, and cessation occurred about 0.403 Gyr ago. This is a conditional prediction, not a measured age; H0*rd rather than H0 is determined by the uncalibrated data. The model worsens the high local-H0 discrepancy, so distance-ladder and CMB tests are essential.

## Mathematical construction: a distance null mode

Set x=ln(1+z), f(x)=(1+z)DH/rd=c/(rd da/dt), chi=int_0^x f(u)du, q=-d ln f/dx. Let f_b be a positive smooth background, x_c=ln(1+z_c), and

    phi(u) = u(1-u)^3(1-3u),  0<=u<=1, zero for u>1
    f_new(x) = f_b(x) - [q_target-q_b(0)] f_b(0) x_c phi(x/x_c).

phi(0)=0, phi'(0)=1, phi and its first two derivatives vanish at 1, and integral_0^1 phi du = 1/20-3/60=0. Hence f_new(0)=f_b(0), q_new(0)=q_target, f_new=f_b and chi_new=chi_b for every x>=x_c. The equality extends to any fixed FLRW curvature through DM=S_k(chi) and DL=(1+z)DM if distance duality holds. For sufficiently small x_c the perturbed f stays positive for any fixed finite q_target. This proves nonidentifiability of q0 from finitely many distance/radial nodes without a regularity/physical prior, even with exact H0. It does NOT prove that full uncompressed low-z SN/BAO, growth, ages, or redshift-drift data are identical. In particular Union spline fits contain information from individual low-z SN and assume within-bin interpolation; rapid sub-node modes require redoing that inference.

For the DESI-only LCDM baseline q0=-0.553807, q_target=+0.1, z_cut=0.05, max absolute BAO observable change 3.55e-15, q_min=-0.751609, positive effective DE density and total NEC satisfied, inferred effective w_min=-1.201555. The maximum predicted unbinned SN magnitude shift is 0.002831 mag (sampled grid). For z_cut=0.049, joint compressed Union3.1 whitened residual change <=1.71e-13. Numerical derivative and independent quadrature checked; 500 randomized examples passed exact BAO equality to 1e-9.

In flat GR at fixed matter density and fixed H0, a separately conserved nonphantom DE fluid has rho_DE(z)>=rho_DE(0); starting from LCDM, H(z)>=H_LCDM(z) and chi<=chi_LCDM, strictly if a nontrivial departure occurs over the measured interval. Thus exact compensated matching to that baseline cannot generally be obtained with an everywhere nonphantom DE component under these fixed-density assumptions. The null mode needs an effective phantom excursion; this does not imply total NEC violation or establish a stable microscopic theory.

## Physical alternative: nonphantom effective transition

Use a positive separately conserved effective fluid, not a microscopic particle theory:

    w(x) = -1 + d max(1-x/x_c,0)^2,  d>=0
    rho_DE(x)/rho_plateau = exp[-d x_c max(1-x/x_c,0)^3]
    H(x)^2/H_*^2 = m exp(3x)+(1-m) rho_DE(x)/rho_plateau
    f(x) = A exp(x)/(H/H_*), A=c/(H_* rd)
    q(x)=1/2+(3/2)w(x) Omega_DE(x).

The conservation equation d ln rho_DE/dx=3(1+w) yields the density factor. H_* and m are parameters of the high-z extrapolated LCDM background, not actual H0 or present matter fraction. For d=2/3, w0=-1/3 and q0=Omega_m(today)/2>0. The DE component never crosses w=-1. A literal scalar field sitting at rest on a smooth potential cannot spontaneously leave an exactly static plateau without a trigger; no microscopic implementation is claimed.

The frozen old Union3 fixed-d shape evaluated on updated Union3.1 gives chi2=35.60526 (scale profiled, offset profiled), still better than new LCDM chi2=40.62542; calibration robustness, not independent confirmation. The new free-d fit improves on the positive-q example by only 0.12435. No inference of positive q0 from this difference is justified.

## Adversarial statistics

- Independent adaptive quadrature and 32-point Gauss-Legendre split quadrature agree to 1e-9 in the whitened BAO vector at optimized points.
- Multiple optimizer starts and analytic BAO scale profiling; SN offset analytically projected out using full precision matrix.
- 100 Gaussian parametric bootstrap realizations from each fitted LCDM null, refitting LCDM and scanning the free-d family over 0<=d<=2, 0<=zc<=1.2, 0.02<=m<=0.98. Union3: 0/100 exceed observed improvement 9.499635; Union3.1: 1/100 exceed 6.221688. Plus-one estimates 0.00990 and 0.01980 are coarse pilot numbers, conditional on the fitted null and search family, not calibrated evidence for cessation. The original 1000-replicate attempt timed out; no result from it is reported. The design was exploratory, and these simulations do not correct for selection of the model family, dataset or research question. Union3 and Union3.1 overlap and cannot be combined as independent evidence.
- The latest calibration lowers the cessation improvement from 8.93 to 6.10. CPL and flexible nonphantom models remain viable. This is a meaningful negative result for the stronger cessation claim.

## Reproduce

Python 3, NumPy, SciPy. In this directory:

    python -m pip install -r requirements.txt
    OPENBLAS_NUM_THREADS=1 python research.py
    OPENBLAS_NUM_THREADS=1 python union_test.py
    OPENBLAS_NUM_THREADS=1 python profile.py --bootstrap 100
    OPENBLAS_NUM_THREADS=1 python alternatives.py
    UNION_VERSION=31 OPENBLAS_NUM_THREADS=1 python union_test.py
    UNION_VERSION=31 OPENBLAS_NUM_THREADS=1 python profile.py --bootstrap 100
    UNION_VERSION=31 OPENBLAS_NUM_THREADS=1 python alternatives.py

The two packed matrices are 10-significant-digit transcriptions of public FITS products, with redshift in row zero, distance or residual modulus in column zero and precision in the interior. For Union3.1 only, add the fiducial LCDM distance modulus before fitting; any common constant cancels against the free magnitude offset. Source terms remain applicable; these data are not original measurements by PROMETHEUS.

## Primary sources and provenance

- DESI Collaboration, DESI DR2 Results II (2025), https://arxiv.org/abs/2503.14738 , https://doi.org/10.1103/tr6y-kpc6 . Exact Gaussian compressed data from https://github.com/CobayaSampler/bao_data/tree/master/desi_bao_dr2 ; files desi_gaussian_bao_ALL_GCcomb_mean.txt and desi_gaussian_bao_ALL_GCcomb_cov.txt, with Ly-alpha reordered DM,DH.
- Rubin et al., Union through UNITY, ApJ 986 231 (2025), https://doi.org/10.3847/1538-4357/adc0a5 , https://arxiv.org/abs/2311.12098 . FITS https://github.com/rubind/union3_release/blob/main/mu_mat_union3_cosmo%3D2_mu.fits ; source blob 844074869f512b7edbb4038c7296927698f6cd69.
- Rubin, Hoyt, Aldering & Perlmutter, Banana Split (2026), https://doi.org/10.3847/1538-4357/aeb095 ; https://arxiv.org/abs/2601.19854 . Updated data: https://github.com/rubind/union3/tree/main/data_release/union31_unity18_binned_mu ; source blob ef20b01ff835857f88de4ef77e39320bdf874169. Header run commit 45227f563091366c38d382105aa062b1f786443f, seed 1130102316, 2085 SNe, 22 bins. See release README on residual convention.
- Hoyt et al., Union3.1 host-galaxy property reanalysis, https://arxiv.org/abs/2601.19424.
- Related: Zhang et al. (2026), Lagrange reconstruction of q(z), https://doi.org/10.1103/gmkk-s5p5 ; Bansal & Huterer (2026), late-time Hubble-tension difficulties, https://arxiv.org/abs/2602.06293 ; Bassett et al. (2002), late dark-energy transitions, https://doi.org/10.1046/j.1365-8711.2002.05887.x ; https://doi.org/10.1140/epjc/s10052-025-14593-0 on slowing acceleration.

## Novelty and next falsification

Late-time evolution, reconstructions of q and rapid transitions have extensive prior literature. The explicit compensated polynomial and its numerical application, the particular positive-density nonphantom transition family and cross-calibration fit are candidate modest original contributions, not established first discoveries. A comprehensive equivalence search and independent human review are outstanding.

Freeze the fixed-d model and test against Pantheon+ and DES-Dovekie with full covariance, then CMB acoustic scale, physical matter density, absolute H0, peculiar velocities, growth and weak lensing. Account for overlap between supernova catalogues. Raw DESI correlations and SN light curves have not been reprocessed. A direct discriminant is a low-z redshift-drift measurement, dz/dt0=(1+z)H0-H(z)=-q0 H0 z+O(z^2), or sufficiently precise measurements of the second-order low-z Hubble diagram. The cessation model predicts a negative very-low-z drift whereas LCDM predicts a positive one. The sign of today's acceleration remains open within this limited analysis.
