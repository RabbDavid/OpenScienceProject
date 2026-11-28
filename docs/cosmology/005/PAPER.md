# Can cosmic acceleration have already ended?
## A constructive limitation on inference from cosmological distances

Project PROMETHEUS — AI-assisted research draft, 28 November 2026. **Not peer reviewed. Not a detection of cessation.**

## Abstract

Astronomical observations strongly support accelerated cosmic expansion in the past. They do not directly measure the acceleration of the Universe at this instant. We show that this distinction persists even in flat general relativity with ordinary matter, radiation, and a single canonical scalar field with a smooth, positive, bounded potential. We construct a family whose present Hubble constant and matter density agree exactly with an accelerating ΛCDM reference, whose expansion rate and distances converge uniformly to the reference on any fixed finite past redshift interval, but whose present deceleration parameter has the opposite sign. We also integrate an explicit scalar potential in which acceleration ends 1.30 million years before today. Relative to a low-redshift ΛCDM reference, its 13 DESI DR2 distance predictions change by at most 0.0374%, and its supernova magnitude predictions by less than 0.001 mag on the sampled redshift range. The DESI fit changes by Δχ²=0.0153; the profiled Pantheon and Union3.1 fits change by 0.0008 and 0.0245, respectively. The counterexample requires a deliberately timed, sharp potential feature. It is not evidence that acceleration has ended. It establishes that finite-precision background observations alone cannot determine the sign of present acceleration uniformly over this unrestricted physical model class.

## 1. Distinguish the historical and present questions

Set a(t0)=1, H=da/dt/a, q=-a(d²a/dt²)/(da/dt)². Negative q means acceleration. Historical acceleration is well supported by BAO speed-trap tests (Sutherland 2012; Herold, Addison & Riess 2026). Distance-based inference of q0 is known to be difficult (Neben & Turner 2013); Ferrario (2026) tests present coasting in an effective fluid model and Andrei, Ijjas & Steinhardt (2022) consider rapid future cessation with quintessence. The distinct contribution here is a uniform-approximation construction within canonical scalar-field GR and a numerical, globally positive potential example at modern distance-likelihood precision. No modified supernova luminosity calibration is required. We do not infer a posterior probability of cessation.

## 2. Constructive theorem

Use x=ln(1+z)=-ln a, E=H/H0, reduced Planck mass M, and normalize energy densities by 3 M² H0². The flat reference is

    E_L²(x)=Omega_m exp(3x)+Omega_r exp(4x)+Omega_L,
    Omega_L=1-Omega_m-Omega_r>0,
    q_L=-1+1.5 Omega_m+2 Omega_r.

Choose q_*>0 such that 0<kappa=(q_*-q_L)/3<Omega_L. For any epsilon>0 set normalized canonical kinetic energy K(x)=kappa exp(-x/epsilon). Separate scalar energy conservation yields d rho_phi/dx=6K, so

    rho_phi(x)=Omega_L+6 kappa epsilon (1-exp(-x/epsilon)),
    v(x)=rho_phi(x)-K(x)>0,
    E_e²(x)=E_L²(x)+6 kappa epsilon (1-exp(-x/epsilon)),
    q_e(x)=-1+[1.5 Omega_m exp(3x)+2 Omega_r exp(4x)+3K(x)]/E_e²(x).

Then E_e(0)=1, q_e(0)=q_* exactly. Because E_L>=1 for x>=0,

    1 <= H_e/H_L <= sqrt(1+6 kappa epsilon).

The Hubble, comoving, luminosity, and isotropic BAO distance ratios obey

    1/sqrt(1+6 kappa epsilon) <= D_e/D_Lambda <= 1

for z>0 (flat geometry, distance duality and a common ruler). Thus the predictions converge uniformly as epsilon tends to zero although the sign of q0 stays reversed. Present H0, matter density and radiation density are identical.

### Real canonical potential, not merely a fitted w(z)

Integrate p=phi/M from dp/dx=-sqrt(6K)/E_e. On any finite past interval the derivative is smooth and nonzero, so x(p) exists smoothly and v(p)=v(x(p)) is a genuine potential. Scalar energy conservation implies the Klein–Gordon equation. Positivity on the compact trajectory allows a small smooth extension at both ends, followed by smooth blending to positive constants. This yields a globally smooth, positive, bounded potential agreeing exactly on the required trajectory. The proof does not claim a regular analytic extension at infinite redshift or a natural origin for the initial condition.

### Statistical meaning

For finitely many noisy distance or H observations with fixed nonsingular Gaussian covariance C, the mean-prediction difference Delta tends to zero. KL divergence between the models is Delta^T C^-1 Delta/2. Total variation tends to zero by Pinsker's inequality. Any finite-precision test with controlled size against the reference has power approaching at most that size along this decelerating sequence. Thus no test is uniformly powerful over the unrestricted class. This does not preclude measuring acceleration directly, or inference with physically justified regularity priors.

Physical mechanism: kinetic energy and pressure can change much more rapidly than the total scalar energy density, which loses energy only through Hubble friction. An order-one change in q can be confined to a narrow time interval, while the Hubble rate changes only by the integral of the kinetic contribution.

## 3. Explicit positive potential

Use dimensionless p=phi/M, u=dp/d(H_ref t), with

    v(p)=v_t-s*tanh(p)-B*sigmoid((p-p_c)/delta)
    E²=Omega_m exp(3x)+Omega_r exp(4x)+v(p)+u²/6
    dp/dx=-u/E
    du/dx=3u+3v_,p/E.

Set s=.02, B=.4, delta=.0003 and p=u=0 at z=1090. Unlike a tachyonic hilltop construction, the field rolls down a gentle slope before encountering the sharp feature. The timing remains tuned.

The low-redshift reference from investigation 003 (with a small radiation term added) is H_ref=69.0411866169607 km/s/Mpc, Omega_m=.29729826927185066, Omega_r=.00009, rd=147.09 Mpc. Shooting for E(0)=1 and q(0)=+.1 yields p_c=.010852415102741698 and v_t=.703608841181678. The frozen parameters are then replayed independently. The potential is globally bounded below by v_t-s-B=.28360884118>0. The kinetic term is canonical, w_phi>=-1, and standard GR is used. Neither phantom matter nor modified gravity is necessary.

The most recent zero of q is at z=9.1531534e-5, 1.296188 Myr before the present. q0_reference=-.5538725961, q0_alternative=+.1, and H0 matches to numerical precision. This is a fixed counterexample, not a model inferred from observations.

## 4. Numerical comparison

DESI DR2 13 distance observables and full published covariance. Original 40-bin Pantheon: statistical diagonal plus full systematic covariance. Union3.1/UNITY1.8: full 22-bin precision matrix, with released residual magnitudes converted by adding the fiducial distance modulus. Profile one common additive offset separately for each SN catalogue. The two SN catalogues overlap and are **not combined**.

| Likelihood | Reference chi2 | Scalar chi2 | Difference | Squared prediction distance d² |
|---|---:|---:|---:|---:|
| DESI DR2 | 10.28728 | 10.30258 | +.01530 | .00904704 |
| Pantheon | 39.30005 | 39.30088 | +.00082 | .00008218 |
| Union3.1 | 30.66660 | 30.69109 | +.02449 | .00009022 |

d²=Delta^T C^-1 Delta, with SN offsets projected out where applicable. These are fixed-reference likelihood differences, not optimized model evidence or estimates of the probability of cessation.

For two fixed Gaussian hypotheses with equal prior probability and identical covariance, the optimal classification success rate is Phi(d/2). DESI alone: 51.90%. DESI plus Pantheon relative distances, assuming cross-probe independence: 51.91%. Fixing the SN absolute magnitude to its reference value instead gives 54.37%. These are repeated-experiment distinguishability metrics, not probabilities for the real Universe.

Maximum DESI prediction difference: .0373834%. Maximum sampled SN modulus difference (10^-8 <= z <= 2.33): .0009006 mag. Acoustic-angle fractional shift at fixed r_star and last-scattering redshift: 9.1557e-5. Approximate smooth-DE subhorizon matter-growth quantities differ by <.066% at z=0,.1,.3,.5,1. These last two are differential diagnostics, not a full Boltzmann likelihood.

A Planck-like reference H_ref=67.36, Omega_m=.1430/.6736², Omega_r=.000092 with the same s,B,delta and re-shot p_c=.010622532525089209,v_t=.6857099777193593 also yields q0=+.1 with the same H0, a crossing 1.36079 Myr ago, maximum DESI distance difference .0357444% and acoustic-angle shift 8.729e-5. This reference is not an optimized joint cosmological fit. See RESULTS.json.

## 5. Hostile review and limitations

- Independent cosmic-time integration and Radau replay recover q0 and the crossing time. Initializing at z=10^5 instead of 1090 shifts q0 by approximately 1.8e-6. Analytic pulse tests down to epsilon=1e-5 satisfy the uniform bound. An earlier hilltop example required exponentially tiny initial displacement, which motivated the rolling-slope construction.
- The scalar has positive kinetic energy and canonical sound speed. **The full cosmological perturbations, tachyonic evolution, lensing, ISW, uncompressed likelihoods, and CMB spectra remain untested.** The background example is not a complete observationally viable cosmology.
- Timing is a substantive weakness: keeping the frozen potential fixed and shifting the initial field by -3e-6 M changes q0 to -.09671165; +3e-6 M changes q0 to +.31389372. Plausible fluctuations could matter, and a physical explanation of the feature's position and steepness is lacking. The result is not a naturalness argument or a Bayesian preference. The illustrative future solution reaccelerates roughly 3.64 Gyr later; this is not permanent cessation.
- The older original Pantheon release is not Pantheon+; Union3.1 is compressed. Arbitrarily fast intra-bin evolution can invalidate compressed likelihood use. No claim is made about raw SN light curves, raw DESI clustering or a full distance-ladder fit. No solution to the Hubble tension is asserted.
- Novelty: the general difficulty of q0 inference, quintessence transitions, and distance-based coasting models are established. The exact uniform-bound construction and fixed-H0, positive-potential, explicit numerical counterexample are candidate incremental contributions. Independent review and a comprehensive priority check are outstanding.

**Conclusion:** canonical dark energy can change its pressure far faster than its total density, so finite-precision background geometry alone cannot uniformly establish the present acceleration sign unless physical regularity is imposed. The data do not establish that cessation occurred.

## References and provenance

1. Sutherland, MNRAS 420, 3026 (2012), https://doi.org/10.1111/j.1365-2966.2011.20176.x .
2. Herold, Addison & Riess, 29 Oct 2026, https://arxiv.org/abs/2610.40785 .
3. Neben & Turner, ApJ 769, 133 (2013), https://doi.org/10.1088/0004-637X/769/2/133 .
4. Ferrario, MNRAS 553, stag1858 (27 Oct 2026), https://doi.org/10.1093/mnras/stag1858 . Competitive coasting in the Son25-corrected SN analysis; the uncorrected sample strongly disfavors coasting in that particular family. This paper is an important precedent, not contradicted by our narrower boundary-layer construction.
5. Andrei, Ijjas & Steinhardt, PNAS 119, e2200539119 (2022), https://doi.org/10.1073/pnas.2200539119 .
6. DESI DR2, https://arxiv.org/abs/2503.14738 ; https://github.com/CobayaSampler/bao_data/tree/master/desi_bao_dr2 ; mean/covariance provenance in 003.
7. Scolnic et al., https://arxiv.org/abs/1710.00845 ; https://github.com/dscolnic/Pantheon/tree/master/Binned_data .
8. Rubin et al., https://arxiv.org/abs/2311.12098 ; Rubin, Hoyt, Aldering & Perlmutter, https://arxiv.org/abs/2601.19854 ; https://github.com/rubind/union3/tree/main/data_release/union31_unity18_binned_mu .
9. Recent related Hubble-tension no-go work: Tiwari, Upadhyay, Wang & Poulin, PRD accepted 6 Nov 2026, https://doi.org/10.1103/2nwh-4rmv . The broad absolute-calibration obstruction explored in 003/004 is not our central paper claim.

Reproduction: python -m pip install -r requirements.txt; python paper_reproduce.py --plot. The script uses adjacent 002/003 SN inputs. The DESI mean and covariance were verified against original release in 003; all SN covariance scores independently evaluated in JavaScript from exact archived matrices. Source terms remain applicable. See README and RESULTS.json.
