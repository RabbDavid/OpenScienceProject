"""Compare joint DESI+Union3 likelihood for standard flat wCDM/CPL."""
import numpy as np
from scipy.optimize import least_squares
from scipy.special import roots_legendre
from research import z,x,y,L
from union_test import xs,mu,R,rone
from profile import fit, W
xx=np.r_[x,xs]; zz=np.expm1(xx); nodes,weights=roots_legendre(64); nodes=(nodes+1)/2; weights=weights/2
by=W@y; sy=R@mu

def residual(p):
    m,w=p[:2]; wa=p[2] if len(p)==3 else 0.
    def f(t):
        de=np.exp(3*(1+w+wa)*t-3*wa*(-np.expm1(-t)))
        return np.exp(t)/np.sqrt(m*np.exp(3*t)+(1-m)*de)
    dm=xx*(f(xx[:,None]*nodes)@weights);dh=f(x)*np.exp(-x);dmB=dm[:len(x)]
    b=W@np.r_[(z[0]*dh[0]*dmB[0]**2)**(1/3),np.column_stack([dmB[1:],dh[1:]]).ravel()];s=R@(5*np.log10((1+zz[len(x):])*dm[len(x):])); a=b@by/(b@b); rb=a*b-by;rs=s-sy;rs-=rone*(rs@rone)/(rone@rone)
    return np.r_[rb,rs],a

def main():
    for name,k,lo,hi in [('wCDM',2,[.02,-4],[.98,2]),('nonphantom wCDM',2,[.02,-1],[.98,1]),('CPL',3,[.02,-4,-10],[.98,2,10])]:
        starts=[np.array([.3,w,wa][:k]) for w in [-.9,-.4] for wa in [-3,0,3]]
        best=min([least_squares(lambda p:residual(p)[0],p,bounds=(lo,hi),ftol=1e-10,xtol=1e-10,gtol=1e-10) for p in starts],key=lambda r:r.fun@r.fun)
        rr,A=residual(best.x);chi=rr@rr;q0=.5+1.5*best.x[1]*(1-best.x[0]);print(name,'params',best.x,'A',A,'q0',q0,'chi2',chi,'AIC',chi+2*(k+1),'BAO',rr[:13]@rr[:13],'SN',rr[13:]@rr[13:])
    from scipy.integrate import quad
    from scipy.optimize import brentq
    from research import nonphantom
    for n in [1,2,3]:
        p,A,*_=fit(by,sy,n);m=p[0];zc=p[1] if n>1 else 0;d=p[2] if n==3 else (2/3 if n==2 else 0)
        f,q,xc=nonphantom(A,m,zc,d); H0=299792.458/(147*f(0)); print('Illustrative H0 for rd=147 Mpc',n,H0)
        if n==2:
            xe=brentq(q,0,xc); elapsed=quad(lambda t:f(t)*np.exp(-t)/f(0),0,xe)[0];print('H0 times time since end',elapsed,'Gyr (rd=147 Mpc)',elapsed*977.79222168/H0)
if __name__=='__main__':main()
