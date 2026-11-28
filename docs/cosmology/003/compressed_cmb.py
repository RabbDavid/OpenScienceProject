"""Approximate Planck distance-prior likelihood (Chen, Huang, Wang 2019 Table I).
Shared wCDM compression; fixed and differentially varied recombination redshifts.
Not a Boltzmann likelihood or validated compression for extremely rapid DE changes.
"""
from acoustic_anchor import *
from scipy.linalg import cholesky
from scipy.optimize import least_squares

mean=np.array([1.7493,301.462,.02239])
sd=np.array([.00465,.0895,.00015]);corr=np.array([[1,.47,-.66],[.47,1,-.34],[-.66,-.34,1]])
Lc=cholesky(corr*np.outer(sd,sd),lower=True)

def hs(wb,wm):
    g1=.0783*wb**(-.238)/(1+39.5*wb**.763);g2=.560/(1+21.1*wb**1.81)
    return 1048*(1+.00124*wb**(-.738))*(1+g1*wm**g2)

def eh(wb,wm):
    b1=.313*wm**(-.419)*(1+.607*wm**.674);b2=.238*wm**.223
    return 1291*wm**.251/(1+.659*wm**.828)*(1+b1*wb**b2)

def compute(p,kind,variant):
    wb,wc,la=p[:3];t=np.pi/la
    if kind=='LCDM':zc=d=0;ty='transition'
    elif kind=='fixed':zc=p[3];d=2/3;ty='transition'
    elif kind=='free':zc,d=p[3:];ty='transition'
    elif kind=='wCDM':zc=p[3];d=0;ty='CPL'
    elif kind=='CPL':zc=p[3];d=p[4]-p[3];ty='CPL'
    else:raise ValueError(kind)
    wm=wb+wc+.00064;wm0=wb0+wc0+.00064
    s=zstar+hs(wb,wm)-hs(wb0,wm0) if variant=='differential' else zstar
    dr=zdrag+eh(wb,wm)-eh(wb0,wm0) if variant=='differential' else zdrag
    r,DM,wm_exact=evaluate(wb,wc,zc,d,ty,t,s,dr,True)
    pred=np.array([np.sqrt(wm_exact)*100*DM/c,la,wb]);rc=solve_triangular(Lc,pred-mean,lower=True)
    return np.r_[r,rc],(wb,wc,zc,d,ty,t,s,dr),pred

def fit(kind,variant):
    bounds0=([.020,.105,300.5],[.025,.135,302.4]);start=[.02237,.12,301.462]
    if kind=='LCDM':extra=[[]];lo=[];hi=[]
    elif kind=='fixed':extra=[[.1],[.3],[.7]];lo=[1e-5];hi=[1.2]
    elif kind=='free':extra=[[.1,.7],[.3,.5],[.7,.3],[.5,1.3]];lo=[1e-5,0];hi=[1.2,2]
    elif kind=='wCDM':extra=[[-1],[-.8]];lo=[-2];hi=[-.35]
    else:extra=[[-.8,-1.5],[-1,-1],[-.5,-2]];lo=[-2,-3];hi=[-.1,-.35]
    def resid(p):
        try:return compute(p,kind,variant)[0]
        except ValueError:return np.full(38,1e5)
    fits=[least_squares(resid,start+e,bounds=(bounds0[0]+lo,bounds0[1]+hi),ftol=1e-9,xtol=1e-9,gtol=1e-9,max_nfev=300) for e in extra]
    best=min(fits,key=lambda r:r.fun@r.fun);assert best.success
    r,args,pred=compute(best.x,kind,variant);v=evaluate(*args);v['chiCMB']=float(r[-3:]@r[-3:]);v['total']=float(r@r);v['AIC']=float(r@r+2*len(best.x));v['params']=best.x.tolist();v['cmb_pred']=pred.tolist();v['starts']=[float(q.fun@q.fun) for q in fits]
    return v
if __name__=='__main__':
    for variant in ['fixed','differential']:
        for kind in ['LCDM','fixed','free','wCDM','CPL']:
            print(variant,kind,fit(kind,variant),flush=True)
