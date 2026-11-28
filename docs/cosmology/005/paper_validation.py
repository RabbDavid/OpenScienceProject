"""Independent cosmic-time replay and approximate smooth-DE growth diagnostic."""
import numpy as np
from scipy.integrate import solve_ivp
from scipy.special import expit
from paper_reproduce import MODELS,S,D,B,model

def cosmic_time(params,zinit=1090,shift=0.,future=False,method='DOP853'):
    h,om,orr,center,vt=params
    def potential(p):
        u=expit((p-center)/D);return vt-S*np.tanh(p)-B*u,-S*(1-np.tanh(p)**2)-B/D*u*(1-u)
    def eq(a,p,u):
        v,_=potential(p);e2=om/a**3+orr/a**4+v+u*u/6
        return np.sqrt(e2),-1+(1.5*om/a**3+2*orr/a**4+u*u/2)/e2
    def rhs(t,state):
        a,p,u=state;e,q=eq(a,p,u);return [a*e,u,-3*e*u-3*potential(p)[1]]
    def today(t,state):return state[0]-1
    today.terminal=not future;today.direction=1
    def crossing(t,state):return eq(*state)[1]
    r=solve_ivp(rhs,[0,3],[1/(1+zinit),shift,0.],events=(today,crossing),method=method,rtol=3e-11,atol=[1e-13,1e-14,1e-13],max_step=.008)
    assert r.success and len(r.t_events[0])==1
    t0=r.t_events[0][0];e,q=eq(*r.y_events[0][0]);past=[t for t in r.t_events[1] if t<t0];fut=[t for t in r.t_events[1] if t>t0]
    return dict(q0=q,H0=h*e,past_crossing_Myr=(t0-past[-1])*977792.22168/h if past else None,future_crossing_Gyr=(fut[0]-t0)*977.79222168/h if fut else None)

def growth(v,om):
    def rhs(x,p):
        e,q=v(x);return [-p[1],(1-q)*p[1]-1.5*om*np.exp(3*x)/e**2*p[0]]
    r=solve_ivp(rhs,[np.log(51),0],[1/51,1/51],method='DOP853',rtol=1e-10,atol=1e-12,dense_output=True);assert r.success
    return r.sol(np.log1p([0,.1,.3,.5,1.]))

if __name__=='__main__':
    for key,p in MODELS.items():
        h,om,orr,*_=p;v,e0,_,_=model(p);base=lambda x:(e0(x),-1+(1.5*om*np.exp(3*x)+2*orr*np.exp(4*x))/e0(x)**2)
        print(key,'max sampled smooth-DE growth fractional change',np.max(abs(growth(v,om)/growth(base,om)-1)))
        print(key,'cosmic time',cosmic_time(p,future=True))
        print(key,'cosmic time Radau',cosmic_time(p,method='Radau'))
        print(key,'earlier start',cosmic_time(p,zinit=100000))
        for shift in [-3e-6,3e-6]:print(key,'initial shift',shift,cosmic_time(p,shift=shift))
