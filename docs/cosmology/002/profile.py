"""Independent Gauss-Legendre quadrature and exploratory parametric bootstrap."""
import argparse
import numpy as np
from scipy.special import roots_legendre
from scipy.optimize import least_squares
from scipy.linalg import solve_triangular
from research import z,x,y,L,nonphantom,observables
from union_test import zs,xs,mu,R,rone
nodes,weights=roots_legendre(32); nodes=(nodes+1)/2; weights=weights/2
xx=np.r_[x,xs]; zz=np.expm1(xx); W=solve_triangular(L,np.eye(len(y)),lower=True)
def prediction(m,zc,d):
    xc=np.log1p(zc)
    def f(t):
        de=np.exp(-d*xc*np.maximum(1-t/xc,0)**3) if xc>0 else 1.
        return np.exp(t)/np.sqrt(m*np.exp(3*t)+(1-m)*de)
    b=np.minimum(xx,xc)
    dm=b*(f(b[:,None]*nodes)@weights)+(xx-b)*(f(b[:,None]+(xx-b)[:,None]*nodes)@weights)
    dh=f(x)*np.exp(-x); dmB=dm[:len(x)]
    bp=np.r_[(z[0]*dh[0]*dmB[0]**2)**(1/3),np.column_stack([dmB[1:],dh[1:]]).ravel()]
    return W@bp,R@(5*np.log10((1+zz[len(x):])*dm[len(x):]))
def profile(p,by,sy,full=True):
    if len(p)==1: m=p[0];zc=d=0
    elif len(p)==2: m,zc=p;d=2/3
    else: m,zc,d=p
    b,s=prediction(m,zc,d); a=(b@by)/(b@b); rb=a*b-by; rs=s-sy;rs-=rone*(rs@rone)/(rone@rone)
    return (np.r_[rb,rs],a) if full else np.r_[rb,rs]
def fit(by,sy,npar,initial_m=.3):
    starts={1:[[initial_m]],2:[[initial_m,c] for c in [.1,.3,.7]],3:[[initial_m,c,d] for c,d in [(.15,.5),(.3,.67),(.6,.3),(.2,1.5),(.9,1.5)]]}[npar]
    lo=[.02,0,0][:npar];hi=[.98,1.2,2][:npar]
    fits=[least_squares(lambda p:profile(p,by,sy,False),start,bounds=(lo,hi),ftol=1e-8,xtol=1e-8,gtol=1e-8,max_nfev=150) for start in starts]
    best=min(fits,key=lambda r:r.fun@r.fun);assert best.success
    rr,a=profile(best.x,by,sy);return best.x,a,rr@rr,rr[:13]@rr[:13],rr[13:]@rr[13:]
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--bootstrap',type=int,default=0);args=ap.parse_args()
    by=W@y;sy=R@mu; fits=[fit(by,sy,k) for k in [1,2,3]]
    for k,(p,a,chi,b,s) in enumerate(fits,1):
        m=p[0];zc=p[1] if k>1 else 0;d=p[2] if k==3 else (2/3 if k==2 else 0)
        f,q,xc=nonphantom(a,m,zc,d);ts=np.linspace(0,xc,10001);ix=np.flatnonzero(q(ts)<0)
        zend=np.expm1(ts[ix[0]]) if q(0)>0 and len(ix) else float('nan')
        np.testing.assert_allclose(prediction(m,zc,d)[0]*a,W@observables(f,xc),atol=1e-9,rtol=0)
        print('fit',k,'m,zc,d',m,zc,d,'A',a,'q0',q(0),'zend',zend,'H0/H*',a/f(0),'chi2,BAO,SN',chi,b,s,'AIC',chi+2*(k+1),flush=True)
    if args.bootstrap:
        rng=np.random.default_rng(20261128);p,a,chi,*_=fits[0];b,s=prediction(p[0],0,0);b*=a
        target=chi-fits[2][2];hits=0;vals=[]
        for i in range(args.bootstrap):
            yy=b+rng.normal(size=len(b));ss=s+rng.normal(size=len(s))
            n=fit(yy,ss,1,initial_m=p[0]);alt=fit(yy,ss,3,initial_m=n[0][0])
            delta=max(0,n[2]-alt[2]);vals.append(delta);hits+=delta>=target
            if (i+1)%100==0:print('bootstrap',i+1,'hits',hits,flush=True)
        print('bootstrap N,hits,target,p_plus1,quantiles',args.bootstrap,hits,target,(hits+1)/(args.bootstrap+1),np.quantile(vals,[.5,.9,.95,.99]),flush=True)
if __name__=='__main__':main()
