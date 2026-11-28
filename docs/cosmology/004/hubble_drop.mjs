// Run from 004 with adjacent 003 data: node hubble_drop.mjs
import {readFileSync} from "node:fs";
function analyse(data,sys){
 const rows=data.trim().split(/\n/).filter(s=>!s.trim().startsWith("#")).map(s=>s.trim().split(/\s+/).map(Number));const n=rows.length;
 const raw=sys.trim().split(/\s+/).map(Number);if(raw[0]!==n||raw.length!==1+n*n)throw Error("bad covariance");
 const C=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>raw[1+i*n+j]+(i===j?rows[i][5]**2:0)));
 const bz=[.295,.51,.706,.934,1.321,1.484,2.33], by=[7.94167639,13.58758434,17.35069094,21.57563956,27.60085612,30.51190063,38.988973961958784], sd=[.00578998687,.0283473742,.0323752442,.0261732816,.105336516,.583020277,.282685779].map(Math.sqrt);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), wsum=(w,M)=>w.reduce((s,v,i)=>s+v*dot(M[i],w),0);
 function sf(z){const t=1/(1+.2316419*Math.abs(z));const p=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>=0?p:1-p}
 function isf(p){let a=-9,b=9;for(let i=0;i<60;i++){let c=(a+b)/2;if(sf(c)>p)a=c;else b=c}return(a+b)/2}
 function integral(f,z,n=128){let s=f(0)+f(z);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(z*i/n);return s*z/(3*n)}
 const c=299792.458,rd=147.09,srd=.26,wm=.1430,mb=-19.2478,smb=.0294;
 const baseH=z=>Math.sqrt(67.36**2+1e4*wm*((1+z)**3-1));
 const baseDM=z=>c*integral(z=>1/baseH(z),z)/rd;
 const ref=bz.map(baseDM);ref[0]=Math.cbrt(bz[0]*c/(rd*baseH(bz[0]))*ref[0]**2);
 const beta=.005,alpha=.05,t=isf(beta/16),width=6.5;
 const lo=ref.map((v,i)=>v-width*sd[i]),hi=ref.map((v,i)=>v+width*sd[i]);const rdlo=rd-width*srd,rdhi=rd+width*srd;
 const witness=by.every((v,i)=>v-t*sd[i]>=lo[i]&&v+t*sd[i]<=hi[i])&&rd-t*srd>=rdlo&&rd+t*srd<=rdhi;
 if(!witness) throw Error('Nuisance-band witness failed: no rejection or finite bound is justified.');
 function chord(lo,hi){const k=5/Math.LN10;const m=k*Math.log(hi/lo)/(hi-lo);return {slope:m,intercept:k*Math.log(lo)-m*lo};}
 const cr=chord(rdlo,rdhi);
 const ids=rows.map((r,i)=>i).filter(i=>rows[i][1]>=.51&&rows[i][1]<=2.33),a=ids.map(i=>1/C[i][i]);const w=a.map(v=>v/a.reduce((s,x)=>s+x,0));
 const obs=dot(w,ids.map(i=>rows[i][4])),sigmaSN=Math.sqrt(wsum(w,ids.map(i=>ids.map(j=>C[i][j])))),sigmaR=cr.slope*srd;
 function coeff(z,k){const j=bz.findIndex(t=>t>=z);if(j<1)throw Error("only z>=.51 allowed");const l=(z-bz[j-1])/(bz[j]-bz[j-1]),v=l/(l+k*(1-l));const a=Array(bz.length).fill(0);a[j]=v;a[j-1]=1-v;return a}
 function test(k){
  if(k<1)throw Error("k>=1");
  const pp=ids.map(i=>{const r=rows[i],l=coeff(r[1],k),a=chord(dot(l,lo),dot(l,hi));return {l:l.map(v=>v*a.slope),int:a.intercept+25+5*Math.log10(1+r[2]),central:25+5*Math.log10((1+r[2])*dot(l,by))}});
  const bcoef=bz.map((_,j)=>dot(w,pp.map(p=>p.l[j]))),sigmaB=Math.sqrt(dot(bcoef.map((v,i)=>v*v),sd.map(s=>s*s)));
  const predA=dot(w,pp.map(p=>p.int))+dot(bcoef,by),pred=predA+cr.intercept+cr.slope*rd;
  const gap=mb+pred-obs,centralGap=mb+5*Math.log10(rd)+dot(w,pp.map(p=>p.central))-obs;
  const sWorst=sigmaB+sigmaSN+sigmaR+smb,sInd=Math.hypot(sigmaB,sigmaSN,sigmaR,smb);
  return {k,allowedDrop:1-1/k,gap,centralGap,sigmaB,sigmaSN,sigmaR,pWorst:Math.min(1,beta+sf(gap/sWorst)),pInd:Math.min(1,beta+sf(gap/sInd)),AupperWorst:obs-predA+isf(alpha-beta)*(sigmaB+sigmaSN)};
 }
 const tests=[1,1.01,1.025,1.05,1.075,1.1,1.15,1.2,1.3,1.5,2,3,10,1e8].map(test);
 // Synthetic exact inequality, arbitrary bounded ratio of f values, no smoothness.
 let state=20261128>>>0;function rand(){state=(1664525*state+1013904223)>>>0;return state/4294967296}
 let worst=0;
 for(let i=0;i<2000;i++){
   const k=1+3*rand(),N=100,j=1+Math.floor((N-1)*rand());
   const f=Array.from({length:N},()=>1+(k-1)*rand());
   const left=f.slice(0,j).reduce((s,v)=>s+v,0),all=f.reduce((s,v)=>s+v,0);
   const v=j/(j+k*(N-j));worst=Math.max(worst,v*all-left);if(left+1e-10<v*all)throw Error("violated generalized chord");
 }
 return {witness,N:ids.length,redshifts:ids.map(i=>rows[i][1]),tests,synthetic:{n:2000,worst}};
}
const load=f=>readFileSync(new URL("../003/"+f,import.meta.url),"utf8");
console.log(JSON.stringify(analyse(load("lcparam_DS17f.txt"),load("sys_DS17f.txt")),null,2));
