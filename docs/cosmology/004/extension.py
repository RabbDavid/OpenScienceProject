"""Finite-redshift required drop and DES Y6 holdout/combined sensitivity."""
from finite_ladder import *
from scipy.optimize import brentq

# DES Y6 nonoverlap measurement, Mena-Fernandez et al. 2026.
ZDES=.851; YDES=19.74; SDES=.60

def extra(h,m,r):
    return c/r*quad(lambda t:1/np.sqrt(h*h+1e4*m*((1+t)**3-1)),0,ZDES)[0]

gdes=(extra(69.99,WM,RD)-extra(70.01,WM,RD))/.02
from nonphantom_bound import g
raw=np.linalg.solve(C,g); wd=gdes/SDES**2
normal=np.sqrt(raw@C@raw+wd**2*SDES**2)
assert np.min(raw)>0 and wd>0

def combined_upper(alpha,m,r):
    def score(h):return (raw@(y-envelope(h,m,r))+wd*(YDES-extra(h,m,r)))/normal
    return brentq(lambda h:score(h)-norm.isf(alpha),40,110)

def local_lower(row,alpha,wm,mb,smb,worst=True):
    a=np.array(row['w']);zs=np.array(row['z']); s=row['sig']+smb if worst else np.hypot(row['sig'],smb)
    return brentq(lambda h:a@mag(h,wm,zs)+mb-row['obs']-norm.isf(alpha)*s,40,110)

def main():
    rows=json.loads((P/'pantheon_local_scores.json').read_text()); row=rows[0]; mb=-19.2478;smb=.0294
    for uncertain in [False,True]:
        a=.05;b=a/4 if uncertain else 0; ab=a/2-b
        m=WM-(norm.isf(b/2)*SWM if uncertain else 0);r=RD-(norm.isf(b/2)*SRD if uncertain else 0)
        hl=local_lower(row,a/2,m,mb,smb); hb=upper(ab,m,r);hc=combined_upper(ab,m,r)
        print('early uncertain',uncertain,'local lower',hl,'DESI upper',hb,'DESI+DES upper',hc,'min drop omega_DE',max(0,(hl**2-hb**2)/1e4),'with DES',max(0,(hl**2-hc**2)/1e4))
    print('DES Y6 conditional 95% independent alone',brentq(lambda h:(YDES-extra(h,WM,RD))/SDES-norm.isf(.05),40,110))
    print('DESI+DES fixed 95%',combined_upper(.05,WM,RD))
    print('DESI+DES conservative 95%',combined_upper(.04,WM-norm.isf(.005)*SWM,RD-norm.isf(.005)*SRD))
    # Primary joint chord result (8 bins z>=.51). Remove ruler contribution exactly.
    data=json.loads((P/'chord_results.json').read_text())
    t=next(t for t in data['tests'] if t['minz']==.51 and t['mode']=='invvar')
    gap=t['gap'];sigB=t['sigmaB'];sigSN=t['sigmaSN'];sigR=t['sigmaR']
    rlo=RD-6.5*SRD;rhi=RD+6.5*SRD
    slope=5/np.log(10)*np.log(rhi/rlo)/(rhi-rlo); inter=5*np.log10(rlo)-slope*rlo
    lossR=5*np.log10(RD)-(inter+slope*RD)
    a0=mb+5*np.log10(RD); gapA=gap+lossR
    au=a0-gapA+norm.isf(.045)*(sigB+sigSN)
    aui=a0-gapA+norm.isf(.045)*np.hypot(sigB,sigSN)
    print('calibration-free A0, gapA, upper worst corr, upper independent',a0,gapA,au,aui)
    print('conditional central calibration eta upper',10**((au-a0)/5),'r_d upper',10**((au-mb)/5),'MB upper',au-5*np.log10(RD))
    # Saturated Gaussian score simulation (not a simulation of SN/BAO pipeline).
    rng=np.random.default_rng(20261128); n=200000;sig=np.array([sigB,sigSN,sigR,smb]); crit=norm.isf(.045)
    for rho in [0,.5,1.]:
        common=rng.normal(size=n); noise=np.sqrt(rho)*common[:,None]+np.sqrt(1-rho)*rng.normal(size=(n,len(sig)))
        draws=noise@sig
        print('Gaussian score saturation rho',rho,'worst sigma rejection',np.mean(draws>crit*sig.sum()),'true sigma rejection',np.mean(draws>crit*np.sqrt((1-rho)*(sig@sig)+rho*sig.sum()**2)))
if __name__=='__main__':main()
