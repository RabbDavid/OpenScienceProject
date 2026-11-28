"""One-sided DESI DR2 distance-envelope inference in flat GR.
Conditional on physical matter density and fixed BAO ruler, not a CMB likelihood.
Omitting radiation and neutrino kinetic growth makes the envelope conservative.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'002'))
import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq, nnls
from scipy.linalg import cholesky, solve_triangular
from scipy.stats import norm
from research import z,y,C
c=299792.458
RD=147.09; WM=.1430; SRD=.26; SWM=.0011

def envelope(h0,wm=WM,rd=RD):
    def dh(zz):return c/(rd*np.sqrt(h0*h0+1e4*wm*((1+zz)**3-1)))
    dm=np.array([quad(dh,0,zz,epsabs=1e-10,epsrel=1e-11)[0] for zz in z]); hr=dh(z)
    return np.r_[np.cbrt(z[0]*hr[0]*dm[0]**2),np.column_stack([dm[1:],hr[1:]]).ravel()]

# Fixed reference and covariance, never observed distance residuals.
g=(envelope(69.99)-envelope(70.01))/.02
raw=np.linalg.solve(C,g)
if np.min(raw)<0:
    U=cholesky(C,lower=False);raw=nnls(U,solve_triangular(U.T,g,lower=True))[0]
w=raw/np.sqrt(raw@C@raw)
assert np.min(w)>=0 and abs(w@C@w-1)<1e-12

def score(h0,wm=WM,rd=RD):return w@(y-envelope(h0,wm,rd))
def upper(alpha,wm=WM,rd=RD):return brentq(lambda h:score(h,wm,rd)-norm.isf(alpha),40,110)
def r_upper(h0,alpha=.05,wm=WM):return brentq(lambda rd:score(h0,wm,rd)-norm.isf(alpha),100,170)
def conservative(h0,beta):
    t=norm.isf(beta/2); wm=WM-t*SWM; rd=RD-t*SRD
    return wm,rd,min(1,beta+norm.sf(score(h0,wm,rd)))

def main():
    print('normalized nonnegative weights',w)
    print('envelope 73.04',envelope(73.04))
    print('conditional 95%, 99%, 99.7% H0 upper',*[upper(a) for a in [.05,.01,.003]])
    for h in [67.36,69,70,71,72,73.04,74]:
        print('fixed early',h,'Z',score(h),'p',norm.sf(score(h)))
    for beta in [.001,.005,.01,.02]:
        wm,rd,p=conservative(73.04,beta)
        print('nuisance beta',beta,'wm_lo',wm,'rd_lo',rd,'H0_95_upper',upper(.05-beta,wm,rd),'p_upper_at_73.04',p)
    print('r_d upper at H0=73.04, wm fixed, 95%',r_upper(73.04))
    print('r_d upper at H0=73.04, wm at 2sigma low, 95%',r_upper(73.04,wm=WM-2*SWM))
    print('weighted residuals at H0=73.04',w*(y-envelope(73.04)))
    h=73.04; hbar=upper(.05); ratio=(hbar*hbar/1e4-WM)/(h*h/1e4-WM)
    print('conditional 95% upper on min rhoDE(z)/rhoDE(0) for H0=73.04',ratio)
    wm,rd,_=conservative(h,.01); hb=upper(.04,wm,rd)
    print('conservative 95% upper on min rhoDE(z)/rhoDE(0)',(hb*hb/1e4-wm)/(h*h/1e4-wm))
    for beta in [.01,.001]:
        wm,rd,_=conservative(h,beta)
        u=upper(.025-beta,wm,rd);low=73.04-norm.isf(.025)*1.04
        print('95% simultaneous interval comparison beta',beta,'DESI upper',u,'SH0ES lower',low)
    rng=np.random.default_rng(20261128); noise=rng.multivariate_normal(np.zeros(13),C,size=100000)
    for shift in [0,.02,.1]:
        draws=(noise-shift*np.ones(13))@w
        print('null shift',shift,'rejection rate at 5%',np.mean(draws>norm.isf(.05)))

if __name__=='__main__':main()
