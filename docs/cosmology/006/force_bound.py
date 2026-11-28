"""PROMETHEUS 006: necessary force bound, fixed calibration and Gaussian BAO.
Exploratory follow-up separate from paper candidate 001."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'005'))
import numpy as np
from scipy.integrate import quad
from scipy.optimize import brentq
from scipy.stats import norm
from paper_reproduce import MODELS,Z,Y,C,C_LIGHT,RD

def bound(h,om,orr,qtarget,F):
    qref=-1+1.5*om+2*orr;u0=np.sqrt(max(0,2*(qtarget-qref)))
    def kinetic_lb(x):
        return max(0,F+(u0-F)*np.exp(3*x))**2
    def density_lb(x):
        t=min(x,np.log(F/(F-u0))/3) if F>u0 else x
        return quad(kinetic_lb,0,t,epsabs=1e-12)[0]
    def inv(z):
        x=np.log1p(z);e2=om*np.exp(3*x)+orr*np.exp(4*x)+1-om-orr+density_lb(x)
        return C_LIGHT/(h*RD*np.sqrt(e2))
    d=np.array([quad(inv,0,z,epsabs=1e-9,epsrel=1e-9)[0] for z in Z]);f=np.array([inv(z) for z in Z]);return np.r_[(Z[0]*f[0]*d[0]**2)**(1/3),np.column_stack([d[1:],f[1:]]).ravel()]

w=np.array([5.46538152,2.74097406,.83030902,2.58714321,.95319929,3.38528169,1.68815452,.98193437,.87500898,.20188474,.19174720,.40980956,1.28569637]);w/=np.sqrt(w@C@w)
for name,(h,m,r,*_) in MODELS.items():
    for q in [0,.1]:
        def score(F):return w@(Y-bound(h,m,r,q,F))
        print(name,'q>=',q,'fixed calibration score(s)',[(F,round(score(F),5)) for F in [.5,1,1.5,2,3,5,10,20,100,1000]])
        if score(100000)>norm.isf(.05):print('even Lambda limit fails positive score');continue
        root=brentq(lambda F:score(F)-norm.isf(.05),.001,100000,xtol=1e-9)
        print('95% conditional required F >',root,'where F=max|d(V/(3 Mpl^2 H0^2))/d(phi/Mpl)|')
