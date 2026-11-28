"""Reproduce core PROMETHEUS 001 curvature and speedup bounds."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'002'))
import numpy as np
from scipy.special import exprel
from scipy.stats import norm
from scipy.optimize import brentq
from research import z as zall,y,C
z0=zall[0];z=zall[1:];x=np.log1p(z);x0=np.log1p(z0);sd=np.sqrt(np.diag(C));beta=.001
f=y[2::2]*(1+z);sf=sd[2::2]*(1+z);v=y[0];sv=sd[0]
t=norm.isf(beta/8);Rlo=y[-2]-t*sd[-2];M1hi=y[1]+t*sd[1];U=f+t*sf
assert Rlo>M1hi>0 and np.all(f>0) and v>0
def k_for(A,curved=True,speed=False):
    if speed: b=x0;e=np.exp(-A)
    else: b=x0*exprel(-A*x0);e=np.exp(-A*(x-x0))
    k=(z0/(1+z0)*b*b)**(1/3)*e
    if curved:k=k*np.sinc(np.minimum(U*b*e/Rlo,np.pi/2)/np.pi)**(2/3)
    return k
def Z(A,curved=True,speed=False):
    k=k_for(A,curved,speed);return (k*f-v)/np.hypot(k*sf,sv)
def high(Q,i,j):
    r=np.exp(Q*(x[j]-x[i]));return (f[i]-r*f[j])/np.hypot(sf[i],r*sf[j])
def main():
    print('Rlo,M1hi',Rlo,M1hi)
    print('z, flat Z, curved Z',np.c_[z,Z(0,False),Z(0)])
    print('p flat, curved',6*norm.sf(max(Z(0,False))),beta+6*norm.sf(max(Z(0))))
    crit=norm.isf((.05-beta)/6);j=2;l=5
    A=brentq(lambda A:Z(A)[j]-crit,-1,1);B=brentq(lambda B:Z(B,speed=True)[j]-crit,-1,1)
    print('Separate 95% q floor exclusion, speedup',A,np.expm1(B))
    crit=norm.isf((.05-beta)/27)
    A=brentq(lambda A:Z(A)[j]-crit,-1,1);B=brentq(lambda B:Z(B,speed=True)[j]-crit,-1,1);Q=brentq(lambda Q:high(Q,j,l)-crit,-1,1)
    print('Joint 27-contrast 95% A, speedup, mean q, q span, high/low speed ratio',A,np.expm1(B),Q,A+Q,np.exp(Q*(x[l]-x[j])))
    kflat=k_for(0,False);Rreq=brentq(lambda R:kflat[j]*f[j]*np.sinc(x0*f[j]/R/np.pi)**(2/3)-v,2*x0*f[j]/np.pi,1e5)
    print('Central required R, high-z DM, flat lower DV, curved conservative lower DV, measured DV',Rreq,y[-2],kflat[j]*f[j],k_for(0)[j]*f[j],v)
    print('High-z mean q',np.log(f[j]/f[l])/(x[l]-x[j]))
if __name__=='__main__':main()
