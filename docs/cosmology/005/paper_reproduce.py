"""PROMETHEUS paper 001. Python 3.10+, numpy/scipy; matplotlib for --plot.
Run from research/005 (or docs/cosmology/005), adjacent 002/003 contain SN inputs.
"""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.integrate import solve_ivp,quad
from scipy.optimize import brentq
from scipy.special import expit
from scipy.linalg import cholesky,solve_triangular
from scipy.stats import norm
C_LIGHT=299792.458; RD=147.09; XI=np.log1p(1090.)
Z=np.array([.295,.510,.706,.934,1.321,1.484,2.33])
Y=np.array([7.94167639,13.58758434,21.86294686,17.35069094,19.45534918,21.57563956,17.64149464,27.60085612,14.17602155,30.51190063,12.81699964,38.988973961958784,8.631545674846294])
C=np.zeros((13,13));C[0,0]=.00578998687
for i,(a,b,c) in enumerate([[.0283473742,-.0326062007,.18392804],[.0323752442,-.0237445646,.111469198],[.0261732816,-.0112938006,.0404183878],[.105336516,-.0290308418,.0504233092],[.583020277,-.195215562,.268336193],[.282685779,-.0231395216,.0102136194]]):C[1+2*i:3+2*i,1+2*i:3+2*i]=[[a,b],[b,c]]
MODELS={'late':(69.0411866169607,.29729826927185066,9e-5,.010852415102741698,.703608841181678),'planck_like':(67.36,.1430/.6736**2,9.2e-5,.010622532525089209,.6857099777193593)}
S=.02; D=.0003; B=.4

def integ(f,x):return quad(f,0,x,epsabs=1e-11,epsrel=1e-11,limit=250)[0]
def white(C,v):return solve_triangular(cholesky(C,lower=True),v,lower=True)
def model(params,zinit=1090,phiinit=0.,dc=0.,rtol=3e-11,method='DOP853'):
    h,om,orr,center,vt=params;center+=dc
    def potential(p):
        u=expit((p-center)/D);return vt-S*np.tanh(p)-B*u,-S*(1-np.tanh(p)**2)-B/D*u*(1-u)
    def baseline(x):return np.sqrt(om*np.exp(3*x)+orr*np.exp(4*x)+1-om-orr)
    def vals(x,p,u):
        v,_=potential(p);e2=om*np.exp(3*x)+orr*np.exp(4*x)+v+u*u/6
        return np.sqrt(e2),-1+(1.5*om*np.exp(3*x)+2*orr*np.exp(4*x)+u*u/2)/e2
    def rhs(x,ys):
        p,u=ys;e,_=vals(x,p,u);return [-u/e,3*u+3*potential(p)[1]/e]
    r=solve_ivp(rhs,[np.log1p(zinit),0],[phiinit,0.],method=method,rtol=rtol,atol=[1e-14,1e-13],max_step=.03,dense_output=True);assert r.success
    def v(x):return vals(x,*r.sol(x))
    return v,baseline,potential,r

def bao(E,h):
    dm=np.array([C_LIGHT/(h*RD)*integ(lambda x:np.exp(x)/E(x),np.log1p(z)) for z in Z]);dh=C_LIGHT/(h*RD*E(np.log1p(Z)))
    return np.r_[np.cbrt(Z[0]*dh[0]*dm[0]**2),np.column_stack([dm[1:],dh[1:]]).ravel()]
def mags(E,h,z):return np.array([25+5*np.log10((1+t)*C_LIGHT/h*integ(lambda x:np.exp(x)/E(x),np.log1p(t))) for t in z])
def compare(mu0,mu1,obs,W):
    r=W(mu0-obs);d=W(mu1-mu0);one=W(np.ones_like(obs));project=lambda v:v-one*(v@one)/(one@one)
    rp=project(r);dp=project(d)
    return dict(base_chi2=float(rp@rp),alternative_chi2=float((rp+dp)@(rp+dp)),delta_chi2=float(2*rp@dp+dp@dp),fixed_magnitude_d2=float(d@d),profiled_d2=float(dp@dp))
def sn(E0,E1,h,root):
    out={};pp=root/'003';uu=root/'002'/'union31_matrix.txt'
    if (pp/'lcparam_DS17f.txt').exists() and (pp/'sys_DS17f.txt').exists():
        a=np.loadtxt(pp/'lcparam_DS17f.txt');r=np.loadtxt(pp/'sys_DS17f.txt');n=len(a);assert r[0]==n and len(r)==1+n*n;Csn=r[1:].reshape(n,n)+np.diag(a[:,5]**2);assert np.allclose(a[:,1],a[:,2]);z=a[:,1]
        out['pantheon']=compare(mags(E0,h,z),mags(E1,h,z),a[:,4],lambda v:white(Csn,v))
    if uu.exists():
        a=np.loadtxt(uu);z=a[0,1:];m=a[1:,0]+mags(lambda x:np.sqrt(.3*np.exp(3*x)+.7),70,z);R=cholesky(a[1:,1:],lower=False)
        out['union31']=compare(mags(E0,h,z),mags(E1,h,z),m,lambda v:R@v)
    return out

def run(key,root):
    params=MODELS[key];h,om,orr,center,vt=params;v,E0,p,r=model(params);E1=lambda x:v(x)[0];q=lambda x:v(x)[1];q0=q(0);qref=-1+1.5*om+2*orr
    assert abs(E1(0)-1)<1e-8 and abs(q0-.1)<1e-7 and vt-S-B>0
    xc=brentq(q,0,.01,xtol=1e-14);myr=integ(lambda x:1/E1(x),xc)*977792.22168/h
    b0,b1=bao(E0,h),bao(E1,h);r0,r1=white(C,b0-Y),white(C,b1-Y);delta=white(C,b1-b0);d2=delta@delta
    grid=np.geomspace(1e-8,2.33,300);mm=mags(E1,h,grid)-mags(E0,h,grid)
    out={'H0':float(h*E1(0)),'q0':float(q0),'q0_reference':qref,'z_cessation':float(np.expm1(xc)),'lookback_Myr':float(myr),'minimum_potential':vt-S-B,'max_bao_fraction':float(max(abs(b1/b0-1))),'bao_chi2_reference':float(r0@r0),'bao_chi2_alternative':float(r1@r1),'bao_delta_chi2':float(r1@r1-r0@r0),'bao_d2':float(d2),'bao_equal_prior_optimal_accuracy':float(norm.cdf(np.sqrt(d2)/2)),'max_sn_magnitude_difference_sampled':float(max(abs(mm))),'acoustic_angle_fraction_change_fixed_rstar':float(integ(lambda x:np.exp(x)/E0(x),XI)/integ(lambda x:np.exp(x)/E1(x),XI)-1),'phi_today':float(r.y[0,-1])}
    out['sn']=sn(E0,E1,h,root)
    for tag,a in out['sn'].items():
        a['bao_plus_sn_d2_profiled_assuming_independent']=float(d2+a['profiled_d2']);a['bao_plus_sn_optimal_accuracy_profiled']=float(norm.cdf(np.sqrt(a['bao_plus_sn_d2_profiled_assuming_independent'])/2))
    return out,v,E0,r

def pulse_test():
    h,om,orr,*_=MODELS['late'];qref=-1+1.5*om+2*orr;kap=(.1-qref)/3;de=1-om-orr
    for eps in [.03,.01,.001,.0001,.00001]:
        x=np.r_[0,np.geomspace(eps*1e-5,7,5000)];E0sq=om*np.exp(3*x)+orr*np.exp(4*x)+de;Esq=E0sq+6*kap*eps*(-np.expm1(-x/eps));pot=de+6*kap*eps*(-np.expm1(-x/eps))-kap*np.exp(-x/eps)
        q=-1+(1.5*om*np.exp(3*x)+2*orr*np.exp(4*x)+3*kap*np.exp(-x/eps))/Esq
        assert abs(q[0]-.1)<1e-12 and min(pot)>0 and max(np.sqrt(Esq/E0sq)-1)<=np.sqrt(1+6*kap*eps)-1+1e-12

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--data-root',type=Path,default=Path(__file__).resolve().parent.parent);ap.add_argument('--plot',action='store_true');args=ap.parse_args();out={}
    for key in MODELS:
        out[key],v,e0,r=run(key,args.data_root);p=MODELS[key];v2,_,_,_=model(p,method='Radau');assert abs(v2(0)[1]-v(0)[1])<1e-6
        for zi in [1e4,1e5]:
            v3,_,_,_=model(p,zinit=zi);assert abs(v3(0)[1]-v(0)[1])<1e-5
        out[key]['initial_phi_sensitivity']={str(d):[float(model(p,phiinit=d)[0](0)[1]),float(p[0]*model(p,phiinit=d)[0](0)[0])] for d in [-1e-5,-3e-6,0,3e-6,1e-5]}
    pulse_test();print(json.dumps(out,indent=2))
    if args.plot:
        import matplotlib.pyplot as plt
        p=MODELS['late'];v,e0,_,r=model(p);h,om,orr,*_=p;z=np.linspace(0,.0013,500);x=np.log1p(z);q0=-1+(1.5*om*np.exp(3*x)+2*orr*np.exp(4*x))/e0(x)**2;time=np.array([integ(lambda t:1/v(t)[0],xx)*977792.22168/h for xx in x]);q1=v(x)[1]
        fig,ax=plt.subplots(1,2,figsize=(10,3.8),layout='constrained');ax[0].plot(time,q0,label='Reference LCDM',lw=2);ax[0].plot(time,q1,label='Canonical scalar field',lw=2);ax[0].axhline(0,color='gray',ls='--',lw=1);ax[0].axvline(out['late']['lookback_Myr'],color='gray',ls=':',lw=1);ax[0].set(xlabel='Lookback time (million years)',ylabel='Deceleration parameter q',title='Opposite signs of acceleration today');ax[0].legend(frameon=False,fontsize=9);ax[0].annotate('Deceleration begins',xy=(out['late']['lookback_Myr'],0),xytext=(4,.25),arrowprops={'arrowstyle':'->'},fontsize=9)
        b0,b1=bao(e0,h),bao(lambda x:v(x)[0],h);labs=['DV .295']+[f'{k} {zz:g}' for zz in Z[1:] for k in ['DM','DH']];ax[1].bar(np.arange(13),100*(b1/b0-1));ax[1].set_xticks(np.arange(13),labs,rotation=70,fontsize=8);ax[1].set(ylabel='Change in predicted distance (%)',title='All DESI distances change by <0.04%');ax[1].axhline(0,color='gray',lw=.8);fig.savefig(Path(__file__).parent/'counterexample.png',dpi=180);plt.close(fig)
if __name__=='__main__':main()
