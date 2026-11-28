// Run from 004 with adjacent 003 data: node chord.mjs
import {readFileSync} from "node:fs";
function analyse(data,sys){
 const rows=data.trim().split(/\n/).filter(s=>!s.trim().startsWith("#")).map(s=>s.trim().split(/\s+/).map(Number));const n=rows.length;
 const raw=sys.trim().split(/\s+/).map(Number);if(raw[0]!==n||raw.length!==1+n*n)throw Error("bad covariance");
 const C=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>raw[1+i*n+j]+(i===j?rows[i][5]**2:0)));
 const bz=[.295,.51,.706,.934,1.321,1.484,2.33], by=[7.94167639,13.58758434,17.35069094,21.57563956,27.60085612,30.51190063,38.988973961958784], sd=[.00578998687,.0283473742,.0323752442,.0261732816,.105336516,.583020277,.282685779].map(Math.sqrt);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), wsum=(w,M)=>w.reduce((s,v,i)=>s+v*dot(M[i],w),0);
 // Approximate normal survival function (absolute error below 8e-8).
 function sf(z){const t=1/(1+.2316419*Math.abs(z));const p=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>=0?p:1-p}
 function isf(p){let a=-9,b=9;for(let i=0;i<60;i++){let c=(a+b)/2;if(sf(c)>p)a=c;else b=c}return(a+b)/2}
 function integral(f,z,n=128){let s=f(0)+f(z);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(z*i/n);return s*z/(3*n)}
 const c=299792.458,rd=147.09,srd=.26,wm=.1430,mb=-19.2478,smb=.0294;
 const baseH=z=>Math.sqrt(67.36**2+1e4*wm*((1+z)**3-1));
 const baseDM=z=>c*integral(z=>1/baseH(z),z)/rd;
 const ref=bz.map(baseDM);ref[0]=Math.cbrt(bz[0]*c/(rd*baseH(bz[0]))*ref[0]**2);
 const coeff=z=>{let xs=[0,...bz],j=xs.findIndex(t=>t>=z);if(j<=0)throw Error("z out of range");const v=Array(bz.length).fill(0),t=(z-xs[j-1])/(xs[j]-xs[j-1]);v[j-1]=t;if(j>=2)v[j-2]=1-t;return v};
 // Use a fixed 6-sigma band centered on the pre-existing Planck LCDM design.
 // Witness observed +/- t sigma lies within this band. Include rd with analogous check.
 const beta=.005,alpha=.05, t=isf(beta/16), width=6.5;
 const lo=ref.map((v,i)=>v-width*sd[i]),hi=ref.map((v,i)=>v+width*sd[i]);const rdlo=rd-width*srd,rdhi=rd+width*srd;
 const witness=by.every((v,i)=>v-t*sd[i]>=lo[i]&&v+t*sd[i]<=hi[i])&&rd-t*srd>=rdlo&&rd+t*srd<=rdhi;
 if(!witness) throw Error('Nuisance-band witness failed: no rejection or finite bound is justified.');
 function chord(lo,hi){const k=5/Math.LN10;const m=k*Math.log(hi/lo)/(hi-lo);return {slope:m,intercept:k*Math.log(lo)-m*lo};}
 const cr=chord(rdlo,rdhi);
 function per(i){const r=rows[i],l=coeff(r[1]),a=chord(dot(l,lo),dot(l,hi));return {l:l.map(v=>v*a.slope),intercept:a.intercept+cr.intercept+25+5*Math.log10(1+r[2]),rd:cr.slope,central:25+5*Math.log10((1+r[2])*rd*dot(l,by)),chord:a.intercept+cr.intercept+25+5*Math.log10(1+r[2])+dot(l,by)*a.slope+cr.slope*rd}};
 function test(minz,maxz,mode="invvar"){
  const ids=rows.map((r,i)=>i).filter(i=>rows[i][1]>=minz&&rows[i][1]<=maxz), pp=ids.map(per), N=ids.length;
  const V=ids.map((i,j)=>ids.map((k,l)=>C[i][k]+dot(pp[j].l.map((v,m)=>v*sd[m]**2),pp[l].l)+cr.slope**2*srd**2));
  function proj(v){const sorted=[...v].sort((a,b)=>b-a);let s=0,theta=0;for(let j=0;j<v.length;j++){s+=sorted[j];if(sorted[j]>(s-1)/(j+1))theta=(s-1)/(j+1)}return v.map(x=>Math.max(0,x-theta))}
  let w=ids.map(i=>1/C[i][i]);w=w.map(v=>v/w.reduce((s,x)=>s+x,0));
  if(mode==="minvar"){
    const L=2*Math.max(...V.map(row=>row.reduce((s,v)=>s+Math.abs(v),0)));
    for(let i=0;i<10000;i++){let next=proj(w.map((v,j)=>v-2*dot(V[j],w)/L));if(Math.max(...next.map((x,j)=>Math.abs(x-w[j])))<1e-12){w=next;break}w=next}
  }
  const bcoef=bz.map((_,j)=>dot(w,pp.map(p=>p.l[j]))),sigmaB=Math.sqrt(dot(bcoef.map((v,i)=>v*v),sd.map(s=>s*s))),sigmaSN=Math.sqrt(wsum(w,ids.map(i=>ids.map(j=>C[i][j])))),sigmaR=cr.slope*srd;
  const pred=dot(w,pp.map(p=>p.chord)),cen=dot(w,pp.map(p=>p.central)),obs=dot(w,ids.map(i=>rows[i][4])),gap=mb+pred-obs;
  const sIndependent=Math.hypot(sigmaB,sigmaSN,sigmaR,smb);
  const sConservative=Math.sqrt(sigmaB**2+sigmaR**2+(sigmaSN+smb)**2); // BAO and rd assumed independent of SN/cal, and each other.
  const sWorst=sigmaB+sigmaSN+sigmaR+smb;
  const sigGeom=Math.hypot(sigmaB,sigmaSN,sigmaR);
  return {minz,maxz,mode,N,w,redshifts:ids.map(i=>rows[i][1]),sigmaB,sigmaSN,sigmaR,gap,centralGap:mb+cen-obs,chordLoss:cen-pred,pInd:Math.min(1,beta+sf(gap/sIndependent)),pCon:Math.min(1,beta+sf(gap/sConservative)),pWorst:Math.min(1,beta+sf(gap/sWorst)),mbUpperIndependent:obs-pred+isf(alpha-beta)*sigGeom,mbUpperWorst:obs-pred+isf(alpha-beta)*(sigmaB+sigmaSN+sigmaR)};
 }
 const tests=[];for(const mz of [.023,.15,.295,.51,.7])for(const mode of ["invvar","minvar"])tests.push(test(mz,2.33,mode));
 return {witness,ref,lo,hi,t,width,beta,rdlo,rdhi,tests};
}
const load=f=>readFileSync(new URL("../003/"+f,import.meta.url),"utf8");
console.log(JSON.stringify(analyse(load("lcparam_DS17f.txt"),load("sys_DS17f.txt")),null,2));
