"""Union3 compressed SN cross-check (source FITS transcribed to 10 significant digits)."""
import numpy as np
from scipy.integrate import quad
from scipy.linalg import cholesky, solve_triangular
from scipy.optimize import least_squares, brentq
from pathlib import Path
from research import nonphantom, observables, null_mode, bg, y, L

import os
version=os.environ.get('UNION_VERSION','3')
if version not in ('3','31'): raise ValueError('UNION_VERSION must be 3 or 31')
mat=np.loadtxt(Path(__file__).with_name('union'+version+'_matrix.txt'))
zs=mat[0,1:]; mu=mat[1:,0].copy(); P=mat[1:,1:]
if version=='31':
    # Released residuals relative to flat LCDM Om=.3; overall scale is profiled out.
    mu+=5*np.log10((1+zs)*np.array([quad(lambda zz:1/np.sqrt(.3*(1+zz)**3+.7),0,z)[0] for z in zs]))
np.testing.assert_allclose(P,P.T,atol=1e-8)
R=cholesky(P,lower=False); one=np.ones(len(mu)); rone=R@one
xs=np.log1p(zs)

def sn_residual(f,xc):
    dm=np.array([quad(f,0,t,points=[xc] if 0<xc<t else None,epsabs=1e-10,epsrel=1e-10)[0] for t in xs])
    r=R@(5*np.log10((1+zs)*dm)-mu)
    return r-rone*(r@rone)/(rone@rone)

def bao_residual(f,xc): return solve_triangular(L,observables(f,xc)-y,lower=True)

def fit(zc=0,d=0,mode='joint'):
    def resid(p):
        a,mm=p;f,q,xc=nonphantom(a,mm,zc,d)
        rs=sn_residual(f,xc)
        if mode=='sn':return rs
        return np.r_[bao_residual(f,xc),rs]
    sols=[least_squares(resid,[30,m],bounds=([1,.0001],[100,.9999]),xtol=1e-10,ftol=1e-10,gtol=1e-10) for m in [.15,.3,.6]]
    sol=min(sols,key=lambda r:r.fun@r.fun);assert sol.success
    a,mm=sol.x;f,q,xc=nonphantom(a,mm,zc,d)
    sb=bao_residual(f,xc);ss=sn_residual(f,xc)
    return a,mm,q(0),a/f(0),sb@sb,ss@ss

def main():
    print('Union3 precision eigenvalue range',np.linalg.eigvalsh(P)[[0,-1]])
    sn=fit(mode='sn')
    print('Union3-only LCDM m, chi2 (scale unidentifiable)',sn[1],sn[-1])
    base=fit(); chi0=sum(base[-2:]); print('Joint LCDM A,m,q0,H0/H*,BAOchi2,SNchi2',base,'total',chi0)
    print('Joint nonphantom z_cut d A m q0 H0/H* BAOchi2 SNchi2 delta_chi2 z_end')
    for d in [2/3,1.]:
        for zc in [.01,.03,.05,.1,.2,.295,.5,.8,1.2]:
            v=fit(zc,d); a,mm=v[:2];f,q,xc=nonphantom(a,mm,zc,d)
            ts=np.linspace(0,xc,1001); ids=np.flatnonzero(q(ts)<0)
            zend=np.expm1(brentq(q,ts[ids[0]-1],ts[ids[0]])) if len(ids) and ids[0]>0 else np.nan
            print(f'{zc:.3f} {d:.6f}',*(f'{n:.6f}' for n in v),f'{sum(v[-2:])-chi0:+.6f} {zend:.6f}')
    A,m=base[:2];f0=lambda t:bg(t,A,m); r0=np.r_[bao_residual(f0,0),sn_residual(f0,0)]
    for zc in [.01,.03,.049]:
        f,q,xc=null_mode(A,m,zc,.1);r=np.r_[bao_residual(f,xc),sn_residual(f,xc)]
        assert max(abs(r-r0))<1e-9
        print(f'Joint exact null zcut={zc}, q0={q(0):.6f}, delta chi2={(r@r-r0@r0):.3g}, max residual difference={max(abs(r-r0)):.3g}')
if __name__=='__main__':main()
