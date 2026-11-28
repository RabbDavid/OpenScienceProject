# PROMETHEUS 001 — A self-calibrated curvature bound on cosmic acceleration

**Exploratory research, 2026-11-28. Independent review outstanding.**

Under expanding FLRW geometry with a constant comoving BAO ruler, standard single-geodesic distances (no conjugate point before z=2.33), and the published Gaussian DESI DR2 likelihood, a conservative family-wise 95% test excludes q(z)>=-0.041705 throughout 0<=z<=0.934 even when curvature is not externally constrained. A separate simultaneous 95% bound implies that da/dt at some z<=0.295 exceeded its value at z=0.934 by more than 2.0501%. Across all 27 candidate contrasts simultaneously, bounds are 0.025851 on peak acceleration, 1.2659% on late speedup, and 0.228075 on log-redshift averaged q from 0.934 to 2.33. The geometric test does not assume general relativity, dark energy, spatial flatness, H0, CMB or SN data.

The central low-z observations would require closed curvature radius R/rd<=11.849 for a nonaccelerating history; high-z transverse BAO measures DM(2.33)/rd=38.989 +/- 0.532, which geometrically requires R/rd>=DM(2.33)/rd. The conservative curvature-aware global p bound for no acceleration is 0.00156582; flat bound 0.000084317. These are not posterior probabilities.

## Derivation

Let x=ln(1+z), f(x)=(1+z)DH/rd=c/(rd da/dt), chi(x)=int_0^x f(u)du, and v=DV(z0)/rd, z0=0.295. All lengths are in rd units. FLRW gives q=-d ln f/dx. Under q>=-A on [0,xj], integration gives f(x)>=f_j exp[-A(xj-x)]. Define F=f_j exp[-A(xj-x0)] and b=(1-exp[-Ax0])/A, with b=x0 at A=0. Then f(x0)>=F and chi(x0)>=Fb. In flat space, DM/rd=chi and DV/rd=[z0/(1+z0) * f(x0) * (DM/rd)^2]^(1/3). Open space only increases DM relative to chi.

In closed space DM/rd=R sin(chi/R), R>=DM(2.33)/rd. If DM(2.33)>DM(0.510), then on the first, pre-conjugate branch chi(0.510)<pi R/2: otherwise DM decreases from 0.510 to 2.33. Thus the BGS point is before the equator. For chi0>=Fb and R>=Rlo, near-side monotonicity and monotonicity of sinc on [0,pi/2] yield

    v >= (z0/(1+z0))^(1/3) F b^(2/3) sinc(min(F*b/Rlo,pi/2))^(2/3).

Clipping is conservative even if Rlo is too small to put Fb before the equator: an admissible R then must be at least 2Fb/pi. If f_j<=U_j, the linear necessary inequality is v>=k_j f_j with

    k_j = (z0/(1+z0)*b^2)^(1/3) exp[-A(xj-x0)]
          * sinc(min(U_j*b*exp[-A(xj-x0)]/Rlo,pi/2))^(2/3).

For the finite speedup bound, let B_j=max_{0<=x<=x0} ln[f_j/f(x)]. If B_j<=B, replace the envelope by F=f_j exp(-B), b=x0. The conclusion means the physical scale-factor speed da/dt, not H, increased.

## Finite-sample statistics

Use a nuisance event with 8 Gaussian one-sided bounds, each tail beta/8, beta=0.001. Simultaneously bound true DM(2.33)/rd below by observed minus t*sigma, DM(0.510)/rd above by observed plus t*sigma, and six true f_j above by observed plus t*sigma, t=3.66225993. Its complement has probability <=beta without independence. The observed Rlo=37.041816 and DM(0.510) upper=14.204187 witness the near-side condition. Return no rejection if the witness fails.

For each radial contrast Z(k)=(k*f_obs-v_obs)/sqrt(k^2 sigma_f^2+sigma_v^2). The BGS/radial covariance is zero in supplied covariance. For positive observed f,v, Z(k) increases in k. The computed coefficient is no larger than the fixed coefficient obtained using the true f and true high-z distance; under null that fixed coefficient obeys the required mean inequality. Thus apart from the beta event, observed threshold exceedance is bounded by the ordinary one-sided Gaussian probability. Six contrasts give min(1,beta+6*sf(max Z)). Flat needs no beta. Inversion applies at any hypothesized A or B. For high-z mean q, qbar_ij=ln(f_i/f_j)/(xj-xi); qbar<=Q implies f_i<=exp(Q*(xj-xi))*f_j. Test the latter linear contrast with radial variances (zero between-bin covariance). Joint claims allocate (0.05-beta)/27 over 6+6+15 contrasts.

## Validation and limitations

Previous investigation integrated 2500 random smooth q histories; 2471 qualified for the branch witness and all satisfied the inequality. In 750000 Gaussian simulations across 15 null configurations, observed rejection rates stayed below 5%. An older SDSS BAO check did not independently establish a significant signal (conservative p bound 0.772). Additional hypothetical independent fractional errors 0.5%, 1%, 2% give p bounds 0.00326, 0.0221, 0.264. These validation runs belong to the initial 001 archive; this compact repository script reproduces the principal analytic bounds, not every earlier validation run. At central values a redshift-dependent flat coasting BAO ruler would need rd(0.295)/rd(0.934)>=1.06475. An evolving ruler invalidates the fixed-ruler inference.

Sutherland (2012), https://doi.org/10.1111/j.1365-2966.2011.20176.x, derived the q=0 BAO speed trap, the geometry bound DM<=R, and proposed future high-z angular BAO to bound R. Herold, Addison & Riess (2026), https://arxiv.org/abs/2610.40785, applied reconstruction-free tests to DESI DR2. The candidate extension implements the angular BAO bound internally and generalizes it to arbitrary acceleration floors and finite speedup with simultaneous confidence limits. This is a modest methodological extension, not a discovery of a new constituent. The compressed likelihood might not remain valid for extreme nonstandard geometries; original clustering data were not reprocessed.

Reproduce principal numerical results from this directory:

    python -m pip install -r ../002/requirements.txt
    python bounds.py

Data vector and covariance are shared with investigation 002. DESI Collaboration, https://arxiv.org/abs/2503.14738 ; https://github.com/CobayaSampler/bao_data/tree/master/desi_bao_dr2 . Exact data filenames and provenance in [002](../002/README.md).

The sign of acceleration today is not determined by this test; see [investigation 002](../002/README.md).
