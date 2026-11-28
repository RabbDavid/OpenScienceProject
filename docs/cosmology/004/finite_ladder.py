"""Finite-redshift extension of PROMETHEUS 003. Uses original Pantheon 40-bin data.
For reproduction place Pantheon lcparam_DS17f.txt and sys_DS17f.txt in ../003.
Alternatively use included JSON of sufficient statistics for this specific score.
"""
from pathlib import Path
import sys,json
import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq
from scipy.stats import norm
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'003'))
from nonphantom_bound import upper, WM,RD,SWM,SRD,c,z,y,C,w,envelope
P=Path(__file__).resolve().parent
CUTS=[(.023,.15),(.05,.15),(.023,.1),(.023,.295)]

def sufficient():
    p=P.parent/'003'; rows=np.loadtxt(p/'lcparam_DS17f.txt'); raw=np.loadtxt(p/'sys_DS17f.txt'); n=len(rows)
    assert raw[0]==n and len(raw)==1+n*n
    C=raw[1:].reshape(n,n)+np.diag(rows[:,5]**2)
    np.linalg.cholesky(C)
    out=[]
    for lo,hi in CUTS:
        i=np.flatnonzero((rows[:,1]>=lo)&(rows[:,1]<=hi));cc=C[np.ix_(i,i)];a=1/np.diag(cc);a/=a.sum()
        assert np.allclose(rows[i,1],rows[i,2])
        out.append(dict(lo=lo,hi=hi,z=rows[i,1].tolist(),w=a.tolist(),obs=float(a@rows[i,4]),sig=float(np.sqrt(a@cc@a))))
    return out

def mag(h,wm,zs):
    return np.array([25+5*np.log10((1+zz)*c*quad(lambda t:1/np.sqrt(h*h+1e4*wm*((1+t)**3-1)),0,zz,epsabs=1e-12)[0]) for zz in zs])

def test(row,alpha=.05,mb=-19.2478,smb=.0294,uncertain=True,scale=1.):
    zs=np.array(row['z']);a=np.array(row['w']);obs=row['obs'];ss=row['sig']
    beta=alpha/4 if uncertain else 0; ab=alpha/2-beta
    m=WM-(norm.isf(beta/2)*SWM*scale if uncertain else 0)
    r=RD-(norm.isf(beta/2)*SRD*scale if uncertain else 0)
    h=upper(ab,m,r)
    mu=a@mag(h,m,zs); gap=mb+mu-obs; sw=ss+smb; si=np.hypot(ss,smb)
    hl=brentq(lambda h:a@mag(h,WM,zs)+mb-obs,40,110)
    return dict(alpha=alpha,mb=mb,smb=smb,wmlo=m,rdlo=r,H_BAO_upper=h,H_local_equiv=hl,mu=mu,gap=gap,sigSN=ss,tail_worst=norm.sf(gap/sw),tail_ind=norm.sf(gap/si),MB_upper=obs-mu+norm.isf(alpha/2)*ss)

def pbound(row,mb,smb,uncertain=True,scale=1.,ind=False):
    def f(a):return test(row,a,mb,smb,uncertain,scale)['tail_ind' if ind else 'tail_worst']-a/2
    if f(.999)>0:return None
    if f(1e-8)<0:return 1e-8
    return brentq(f,1e-8,.999,xtol=1e-12)

def main():
    ss=json.loads((P/'pantheon_local_scores.json').read_text())
    if (P.parent/'003'/'lcparam_DS17f.txt').exists():
        fresh=sufficient()
        for a,b in zip(ss,fresh):
            for k in a:np.testing.assert_allclose(a[k],b[k],rtol=1e-10,atol=1e-10)
    for row in ss:
        for unc in [False,True]:
            v=test(row,uncertain=unc);v.update(p_worst=pbound(row,v['mb'],v['smb'],unc),p_ind=pbound(row,v['mb'],v['smb'],unc,ind=True))
            print('cut',row['lo'],row['hi'],'N',len(row['z']),'early uncertain',unc,v)
    for mb,smb,scale in [(-19.2334,.0404,1),(-19.2478,.0294,2),(-19.2478,.0294,3)]:
        row=ss[0];print('calibration sensitivity',mb,smb,scale,test(row,mb=mb,smb=smb,scale=scale),pbound(row,mb,smb,scale=scale))
    rng=np.random.default_rng(20261128);worst=-1e9
    for _ in range(500):
        h=rng.uniform(55,85);m=rng.uniform(.12,.16);a=rng.uniform(0,2000,4);zs=rng.uniform(.0001,.295)
        k=rng.uniform(0,.3);steep=rng.uniform(20,300)
        def H(t):return np.sqrt(h*h+1e4*m*((1+t)**3-1)+sum(v*t**(j+1) for j,v in enumerate(a))+rng_shift*(np.tanh(steep*(t-k))-np.tanh(-steep*k)))
        rng_shift=rng.uniform(0,3000)
        def D(t):return c/RD*quad(lambda zz:1/H(zz),0,t,epsabs=1e-9,points=[k] if k<t else None)[0]
        d=D(zs)
        heq=brentq(lambda hh:quad(lambda t:c/RD/np.sqrt(hh*hh+1e4*m*((1+t)**3-1)),0,zs)[0]-d,40,130)
        dm=np.array([D(zz) for zz in z]);dh=c/RD/H(z)
        pred=np.r_[np.cbrt(z[0]*dh[0]*dm[0]**2),np.column_stack([dm[1:],dh[1:]]).ravel()]
        worst=max(worst,max(pred-envelope(heq,m,RD)))
        assert np.all(pred<=envelope(heq,m,RD)+1e-8)
    print('500 monotonic-offset synthetic histories passed; max prediction-envelope',worst)
if __name__=='__main__':main()
