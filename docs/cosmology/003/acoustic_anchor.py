"""Conditional Planck acoustic-angle test, not the full CMB power-spectrum likelihood.
Flat GR, Planck central early parameters, standard photons and Fermi-Dirac neutrinos.
Use sound-horizon integral ratios for nearby density variations, normalized to
reported central horizons. Solve the late DE density for the acoustic angle.
"""
import os,sys
from pathlib import Path
os.environ['UNION_VERSION']='31'
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'002'))
import numpy as np
from scipy.special import roots_legendre,roots_laguerre
from scipy.optimize import brentq,minimize_scalar,least_squares
from scipy.linalg import solve_triangular
from research import z,y,L
from union_test import zs,mu,R,rone
c=299792.458
wb0,wc0=.02237,.1200
zstar,zdrag=1089.92,1059.94
rs0,rd0=144.43,147.09
theta=.0104110
wg=2.47282e-5; Neff=3.046; Nmass=1.0153333333333334
Tnu=(4/11)**(1/3)*2.7255*8.617333262e-5
mass=.06
q,ww=roots_laguerre(48); fd=ww*q*q/(1+np.exp(-q)); norm=fd@q

def rad_coeff(a):
    a=np.asarray(a); nu=np.sqrt(q*q+(mass*a[...,None]/Tnu)**2)@fd/norm
    return wg*(1+.22710731766*(Neff-Nmass+Nmass*nu))

nodes,weights=roots_legendre(64); nodes=(nodes+1)/2; weights=weights/2
nodes_hi,weights_hi=roots_legendre(128);nodes_hi=(nodes_hi+1)/2;weights_hi=weights_hi/2

def sound(wb,wc,zz):
    a=nodes_hi/(1+zz)
    Hscaled=np.sqrt((wb+wc)*a+rad_coeff(a))
    return c/100/(1+zz)*np.dot(weights_hi,1/(Hscaled*np.sqrt(3*(1+3*wb*a/(4*wg)))))

rs_ref,rd_ref=sound(wb0,wc0,zstar),sound(wb0,wc0,zdrag)
xx=np.log1p(np.r_[z,zs])

def evaluate(wb,wc,zc,d,kind='transition',theta_target=theta,zsstar=zstar,zd=zdrag,return_residual=False):
    if kind=='transition':
        xc=np.log1p(zc)
        def fac(x):return np.exp(-d*xc*np.maximum(1-x/xc,0)**3) if xc>0 else np.ones_like(x)
        w0=-1+d if xc>0 else -1.
    else:
        xc=0.; w0=zc;wa=d
        def fac(x):return np.exp(3*(1+w0+wa)*x+3*wa*np.expm1(-x))
    def H2(x,lam):
        a=np.exp(-x);return 1e4*((wb+wc)/a**3+rad_coeff(a)/a**4+lam*fac(x))
    def segments(xs,n,w):
        xs=np.asarray(xs);b=np.minimum(xs,xc)
        t1=b[...,None]*n;t2=b[...,None]+(xs-b)[...,None]*n
        def terms(t):
            a=np.exp(-t);return (wb+wc)/a**3+rad_coeff(a)/a**4,fac(t),np.exp(t)
        return b,xs-b,terms(t1),terms(t2),w
    def integrate(seg,lam):
        b,delta,(p1,f1,e1),(p2,f2,e2),w=seg
        return c/100*(b*((e1/np.sqrt(p1+lam*f1))@w)+delta*((e2/np.sqrt(p2+lam*f2))@w))
    early=segments(np.log1p(zsstar),nodes_hi,weights_hi)
    rs=rs0*sound(wb,wc,zsstar)/rs_ref;rd=rd0*sound(wb,wc,zd)/rd_ref
    goal=rs/theta_target
    if not integrate(early,0)>goal>integrate(early,2): raise ValueError('no positive DE solution within bracket')
    lam=brentq(lambda lam:integrate(early,lam)-goal,0,2,xtol=1e-13)
    H0=np.sqrt(H2(0.,lam)); om0=1e4*((wb+wc)+rad_coeff(1.)-wg*(1+.22710731766*(Neff-Nmass)))/H0**2
    step=1e-5;q0=(np.log(H2(step,lam))-np.log(H2(-step,lam)))/(4*step)-1 if kind=='CPL' or zc>1e-4 else (.5+1.5*w0*1e4*lam*fac(0.)/H0**2)
    dist=integrate(segments(xx,nodes,weights),lam)
    dm=dist[:len(z)]/rd;dh=c/(rd*np.sqrt(H2(np.log1p(z),lam)))
    pred=np.r_[np.cbrt(z[0]*dh[0]*dm[0]**2),np.column_stack([dm[1:],dh[1:]]).ravel()]
    rb=solve_triangular(L,pred-y,lower=True)
    raw=R@(5*np.log10((1+zs)*dist[len(z):])-mu);rr=raw-rone*(raw@rone)/(rone@rone)
    assert abs(integrate(early,lam)-goal)<1e-6
    if return_residual:return np.r_[rb,rr],float(goal),float((wb+wc)+rad_coeff(1.)-wg*(1+.22710731766*(Neff-Nmass)))
    return {'H0':float(H0),'q0':float(q0),'omega_DE_plateau':float(lam),'rd':float(rd),'rstar':float(rs),'chiBAO':float(rb@rb),'chiSN':float(rr@rr),'chi2':float(rb@rb+rr@rr),'Omega_m0':float(om0),'DMstar':float(goal)}

def run(wb,wc):
    lcdm=evaluate(wb,wc,0,0)
    frozen=evaluate(wb,wc,.23485564713755844,2/3)
    r=minimize_scalar(lambda zc:evaluate(wb,wc,zc,2/3)['chi2'],bounds=(1e-5,1.2),method='bounded',options={'xatol':1e-6})
    fixed=evaluate(wb,wc,r.x,2/3)
    freefit=min([least_squares(lambda p:np.array([np.sqrt(evaluate(wb,wc,*p)['chi2'])]),start,bounds=([1e-5,0],[1.2,2]),ftol=1e-9,xtol=1e-9,gtol=1e-9) for start in [[.15,.66],[.3,.5],[.6,.4],[.9,1.5]]],key=lambda r:r.fun@r.fun)
    free=evaluate(wb,wc,*freefit.x)
    print('early parameters',wb,wc,'LCDM',lcdm,'frozen cutoff',frozen,'fixed refit zc',r.x,fixed,'free refit zc,d',freefit.x,free,flush=True)
    return lcdm,frozen,fixed,free
if __name__=='__main__':
    print('Unnormalized early integrals rstar,rd',rs_ref,rd_ref)
    run(wb0,wc0)
    for delta in [-2,2]:run(wb0,wc0+delta*.0012)
    for delta in [-2,2]:run(wb0+delta*.00015,wc0)
