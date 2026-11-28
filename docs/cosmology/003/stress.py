"""Check score weights, leave-bin-out robustness, uncertainty, density-ruler frontier."""
from nonphantom_bound import *

def project(g,C):
    U=cholesky(C,lower=False)
    w=nnls(U,solve_triangular(U.T,g,lower=True))[0]
    return w/np.sqrt(w@C@w)

def upper_with(idx,alpha=.05,wm=WM,rd=RD,mode='optimal',Ceff=C):
    cc=Ceff[np.ix_(idx,idx)]; gg=g[idx]
    ww=project(gg,cc) if mode=='optimal' else 1/np.sqrt(np.diag(cc))
    ww/=np.sqrt(ww@cc@ww)
    return brentq(lambda h:ww@(y[idx]-envelope(h,wm,rd)[idx])-norm.isf(alpha),40,110)

def reject_margin(alpha,hfixed=73.04,sh_sigma=0,inflate=1):
    b=alpha/4 if sh_sigma else alpha/2
    t=norm.isf(b/2); wm=WM-t*SWM*inflate;rd=RD-t*SRD*inflate
    h=hfixed-norm.isf(alpha/2)*sh_sigma if sh_sigma else hfixed
    return score(h,wm,rd)-norm.isf(alpha/4 if sh_sigma else alpha/2)

def p_upper(sh_sigma=0,inflate=1):
    if reject_margin(.5,sh_sigma=sh_sigma,inflate=inflate)<0:return np.nan
    return 10**brentq(lambda loga:reject_margin(10**loga,sh_sigma=sh_sigma,inflate=inflate),-50,np.log10(.5))

def main():
    idx=np.arange(len(y))
    print('alternative weights 95 H0',upper_with(idx,mode='equal standardized'))
    for i,zz in enumerate(z):
        omit=[0] if i==0 else [2*i-1,2*i]
        use=np.array([j for j in idx if j not in omit]);print('leave z out',zz,upper_with(use))
    for last in [2,3,4,6]:
        i=idx[:1+2*last];hh=upper_with(i);ratio=(hh*hh/1e4-WM)/(73.04**2/1e4-WM)
        print('subset zmax',z[last],'H0 upper',hh,'rho_min ratio',ratio,'w average upper',-1+np.log(ratio)/(3*np.log1p(z[last])))
    for s in [.003,.005,.01,.02]:
        for mode,extra in [('independent',np.diag((s*y)**2)),('common scale',s*s*np.outer(y,y))]:
            print('hypothetical error',mode,s,'H0 95 upper',upper_with(idx,Ceff=C+extra))
    for mult in [1,2,3,5]:
        print('calibration error multiplier',mult,'p upper at fixed H0',p_upper(inflate=mult),'p upper including ladder',p_upper(sh_sigma=1.04,inflate=mult))
    for om in [.12,.13,.14,.143,.15,.16]:
        print('matter/ruler frontier',om,r_upper(73.04,wm=om),upper(.05,wm=om))
    rng=np.random.default_rng(20261128);worst=-1e9
    for _ in range(500):
        h=rng.uniform(60,80);wm=rng.uniform(.12,.16);a=rng.uniform(0,1.5,4)
        def H(zz):
            t=np.log1p(zz);I=sum(v*t**(j+1)/(j+1) for j,v in enumerate(a));return np.sqrt(1e4*wm*(1+zz)**3+(h*h-1e4*wm)*np.exp(3*I))
        dh=c/(RD*H(z));dm=np.array([quad(lambda zz:c/(RD*H(zz)),0,zz)[0] for zz in z]);p=np.r_[np.cbrt(z[0]*dh[0]*dm[0]**2),np.column_stack([dm[1:],dh[1:]]).ravel()]
        worst=max(worst,np.max(p-envelope(h,wm)))
        assert np.all(p<=envelope(h,wm)+1e-8)
    print('500 synthetic nonphantom histories, worst p-envelope',worst)
if __name__=='__main__':main()
