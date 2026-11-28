"""Conservative interval cover for bounded physical curvature omega_k."""
from nonphantom_bound import *
from scipy.special import roots_legendre
node,wt=roots_legendre(64);node=(node+1)/2;wt=wt/2

def upper_vector(h,wm,rd,klo,khi):
    zz=z[:,None]*node;floor=h*h+1e4*wm*((1+zz)**3-1)+1e4*klo*((1+zz)**2-1)
    fz=h*h+1e4*wm*((1+z)**3-1)+1e4*klo*((1+z)**2-1)
    assert 3*wm+2*klo>0 and np.min(floor)>0
    chi=c*z*((1/np.sqrt(floor))@wt);dh=c/np.sqrt(fz)/rd
    if khi>0:
        rad=c/(100*np.sqrt(khi));dm=rad*np.sinh(chi/rad)/rd
    elif khi<0:
        rad=c/(100*np.sqrt(-khi));dm=rad*np.sin(np.minimum(chi/rad,np.pi/2))/rd
    else:dm=chi/rd
    return np.r_[np.cbrt(z[0]*dh[0]*dm[0]**2),np.column_stack([dm[1:],dh[1:]]).ravel()]

def max_score_envelope(h,wm,rd,delta,n=200):
    edges=np.linspace(-delta,delta,n+1)
    return max(w@upper_vector(h,wm,rd,a,b) for a,b in zip(edges[:-1],edges[1:]))

def main():
    for delta in [.0005,.0025,.005,.01,.025,.05]:
        vals=[]
        for n in [100,400]:
            v=brentq(lambda h:w@y-max_score_envelope(h,WM,RD,delta,n)-norm.isf(.05),55,90)
            vals.append(v)
        print('omega_k interval +/-',delta,'Omega_k approx at 70',delta/.49,'95 H0 upper 100,400 cells',vals)
    print('flat vector crosscheck',np.max(abs(upper_vector(70,WM,RD,0,0)-envelope(70))))
if __name__=='__main__':main()
