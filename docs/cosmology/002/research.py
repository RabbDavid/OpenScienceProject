"""PROMETHEUS 002: exact low-z distance null mode and nonphantom cessation fits.
Data: DESI DR2 Gaussian compressed likelihood, CobayaSampler/bao_data.
All computations use dimensionless BAO distances. No external H0 or rd prior.
"""
import numpy as np
from scipy.integrate import quad
from scipy.optimize import least_squares, brentq
from scipy.linalg import cholesky, solve_triangular

z = np.array([.295,.510,.706,.934,1.321,1.484,2.33])
x = np.log1p(z)
y = np.array([7.94167639,13.58758434,21.86294686,17.35069094,19.45534918,21.57563956,17.64149464,27.60085612,14.17602155,30.51190063,12.81699964,38.988973961958784,8.631545674846294])
blocks = np.array([[.0283473742,-.0326062007,.18392804],[.0323752442,-.0237445646,.111469198],[.0261732816,-.0112938006,.0404183878],[.105336516,-.0290308418,.0504233092],[.583020277,-.195215562,.268336193],[.282685779,-.0231395216,.0102136194]])
C = np.zeros((13,13)); C[0,0]=.00578998687
for i,(a,b,c) in enumerate(blocks): C[1+2*i:3+2*i,1+2*i:3+2*i]=[[a,b],[b,c]]
L=cholesky(C,lower=True)

def observables(f,cut=0):
    """Flat geometry; f=(1+z)DH/rd, integrate in x=ln(1+z)."""
    dm=np.array([quad(f,0,t,points=[cut] if 0<cut<t else None,epsabs=1e-10,epsrel=1e-11)[0] for t in x])
    dh=f(x)*np.exp(-x)
    return np.r_[(z[0]*dh[0]*dm[0]**2)**(1/3),np.column_stack([dm[1:],dh[1:]]).ravel()]

def bg(t,A,m):
    return A*np.exp(t)/np.sqrt(m*np.exp(3*t)+1-m)

def qbg(t,m):
    return 1.5*m*np.exp(3*t)/(m*np.exp(3*t)+1-m)-1

def phi(u):
    return u*(1-u)**3*(1-3*u)

def dphi(u):
    return (1-u)**3*(1-6*u)-3*u*(1-u)**2*(1-3*u)

def null_mode(A,m,zc,q0):
    xc=np.log1p(zc); amp=-(q0-qbg(0,m))*A*xc
    def f(t):
        u=np.asarray(t)/xc; return bg(t,A,m)+amp*np.where((u>=0)&(u<=1),phi(u),0)
    def q(t):
        u=np.asarray(t)/xc
        return (qbg(t,m)*bg(t,A,m)-amp/xc*np.where((u>=0)&(u<=1),dphi(u),0))/f(t)
    return f,q,xc

def nonphantom(A,m,zc,d):
    """w=-1+d*(1-x/xc)^2 inside window. A,m refer to extrapolated LCDM."""
    xc=np.log1p(zc)
    def factor(t): return np.exp(-d*xc*np.maximum(1-np.asarray(t)/xc,0)**3) if xc>0 else np.ones_like(t,dtype=float)
    def f(t): return A*np.exp(t)/np.sqrt(m*np.exp(3*t)+(1-m)*factor(t))
    def q(t):
        w=-1+d*np.maximum(1-np.asarray(t)/xc,0)**2 if xc>0 else -1
        de=(1-m)*factor(t); return .5+1.5*w*de/(m*np.exp(3*t)+de)
    return f,q,xc

def fit(zc=0,d=0):
    def resid(p):
        f,q,xc=nonphantom(*p,zc,d)
        return solve_triangular(L,observables(f,xc)-y,lower=True)
    sols=[least_squares(resid,[30,m],bounds=([1,.0001],[100,.9999]),xtol=1e-11,ftol=1e-11,gtol=1e-11) for m in [.15,.3,.6]]
    r=min(sols,key=lambda r:r.fun@r.fun)
    assert r.success and max(s.fun@s.fun for s in sols)-r.fun@r.fun<1e-6
    return r.x,r.fun@r.fun

def distance_shift(f,f0,t,xc):
    return 5*np.log10(quad(f,0,t,points=[xc] if 0<xc<t else None,epsabs=1e-11)[0]/quad(f0,0,t,epsabs=1e-11)[0])

def main():
    (A,m),base=fit(); f0=lambda t:bg(t,A,m); obs0=observables(f0)
    print(f'Baseline A={A:.9f} m={m:.9f} q0={qbg(0,m):.9f} chi2={base:.9f}')
    print('Exact null mode: z_cut q0 min_q max_q min_DE/rho_* min_w max_w max_BAO_absdiff max_SN_mag_shift')
    for zc in [.005,.01,.03,.05,.1,.2,.29]:
        f,q,xc=null_mode(A,m,zc,.1); t=np.linspace(0,xc,10001); qq=q(t)
        E2=(A*np.exp(t)/f(t))**2; de=E2-m*np.exp(3*t); w=(2*qq-1)*E2/(3*de)
        err=max(abs(observables(f,xc)-obs0)); mags=np.array([distance_shift(f,f0,tt,xc) for tt in np.linspace(xc/100,xc,200)])
        assert abs(q(0)-.1)<1e-12 and abs(f(0)-A)<1e-12 and np.min(f(t))>0 and min(qq)>-1 and min(de)>0 and err<1e-9
        tmid=t[1:-1]; h=xc/1e6
        np.testing.assert_allclose(-(np.log(f(tmid+h))-np.log(f(tmid-h)))/(2*h),q(tmid),atol=2e-6,rtol=0)
        assert abs(quad(lambda tt:f(tt)-f0(tt),0,xc,epsabs=1e-11)[0])<1e-10
        print(f'{zc:.3f} {q(0):.6f} {min(qq):.6f} {max(qq):.6f} {min(de):.6f} {min(w):.6f} {max(w):.6f} {err:.3g} {max(abs(mags)):.6f}')
    print('Nonphantom profile: z_cut d A m q0 H0/H_* chi2 delta_chi2 z_end_deceleration')
    for d in [2/3,1.0]:
        for zc in [.01,.03,.05,.1,.2,.295,.5,.8,1.2]:
            (a,mm),chi=fit(zc,d); f,q,xc=nonphantom(a,mm,zc,d)
            t=np.linspace(0,xc,1001); qs=q(t); ids=np.flatnonzero(qs<0)
            zend=np.expm1(brentq(q,t[ids[0]-1],t[ids[0]])) if len(ids) and ids[0]>0 else np.nan
            assert np.min(qs)>-1
            print(f'{zc:.3f} {d:.6f} {a:.6f} {mm:.6f} {q(0):.6f} {a/f(0):.6f} {chi:.6f} {chi-base:+.6f} {zend:.6f}')
    rng=np.random.default_rng(20261128); n=0
    for _ in range(500):
        a=rng.uniform(20,40); mm=rng.uniform(.15,.5); zc=rng.uniform(.001,.294); target=rng.uniform(-.3,.5)
        f,q,xc=null_mode(a,mm,zc,target); ts=np.linspace(0,xc,1001)
        assert min(f(ts))>0 and abs(q(0)-target)<1e-12
        assert np.max(abs(observables(f,xc)-observables(lambda t:bg(t,a,mm))))<1e-9
        n+=1
    print(f'Random exact-observable stress checks: {n} passed')
    for zc in [.05,.1,.2,.295]:
        (a,mm),chi=fit(zc,2/3); f,q,xc=nonphantom(a,mm,zc,2/3)
        print('Nonphantom delta mu vs own extrapolated LCDM',zc, [round(distance_shift(f,lambda t:bg(t,a,mm),np.log1p(zz),xc),6) for zz in [.01,.03,.05,.1,.2,.3,.5]])

if __name__=='__main__': main()
