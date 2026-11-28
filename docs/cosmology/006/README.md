# PROMETHEUS 006 — A necessary scalar-force bound for present deceleration

Exploratory follow-up, separate from paper candidate 001. Not a detection of a field or recent cessation.

Paper 001 shows that unrestricted smooth positive canonical potentials cannot be excluded from a thin, recent transition by finite-precision distance observations. The physical restriction that could restore inference is a bound on the scalar force. Here we derive a necessary lower bound on that force at fixed H0, matter/radiation density and BAO ruler.

Use x=ln(1+z), p=phi/Mpl, u=dp/d(H0 t), v=V/(3 Mpl² H0²), and assume |dv/dp|<=F over 0<=z<=2.33. Flat GR, ordinary conserved components, canonical scalar, expanding H>0. From energy conservation E=H/H0>=1 on the past interval. The Klein–Gordon equation gives, wherever u!=0,

    d|u|/dx = 3|u| + 3 sign(u) v_,p / E >= 3|u|-3F.

For q0>=q_target, |u0|>=sqrt(2(q_target-q_LCDM,0)) = U (assuming target above reference). Comparison gives |u(x)|>=max(0,F+(U-F)exp(3x)), valid until the lower bound hits zero, after which it is trivial. The normalized scalar density increment obeys

    rho_phi(x)-rho_phi(0)=int_0^x u(t)^2 dt
        >= int_0^x max(0,F+(U-F)exp(3t))^2 dt.

Add this lower bound to the reference E²; the resulting H lower bound induces a componentwise upper envelope on all 13 DESI distance observables. Apply the fixed positive Gaussian score from investigation 003 (weights designed from a reference derivative, not observed residuals). For fixed calibration, null mean score <=0 and variance 1. Invert for F. This is a conservative necessary condition, not a reconstruction or a proof that a field saturating the bound exists.

Executed results:

| Fixed reference | q0 target | 95% conditional necessary F |
|---|---:|---:|
| Planck-like H0=67.36, omega_m=.1430, rd=147.09 | >=0 | >2.59045 |
| Same | >=+.1 | >3.23250 |
| Earlier late-distance fit H0=69.0412, Omega_m=.2972983, rd=147.09 | >=0 | >8.89881 |
| Same | >=+.1 | >11.29234 |

F units are |V_,phi|/(3 Mpl H0²). The late-distance reference was selected using overlapping data; its nominal fixed-calibration confidence calculation is illustrative, not unconditional 95% coverage. Planck H0 is itself conditional on its usual cosmological analysis; neither row is a fully marginalized constraint on arbitrary cosmology. No calibration-uncertainty propagation or independent statistical validation of this exploratory result has yet been performed. The strong timing/steepness of paper 001's explicit cliff is more than sufficient to escape these necessary bounds.

Reproduce: python -m pip install -r ../005/requirements.txt; python force_bound.py.

Next: include early-parameter uncertainties, externally calibrated finite-redshift distances (rather than a point H0 prior), physically motivated force/curvature bounds, and full scalar perturbations. Do not mix this follow-up with the first paper's existence proof.
