// Run from 004 with adjacent 003 data: node geometry.mjs
import {readFileSync} from "node:fs";
function analyse(data,sys){
 const rows=data.trim().split(/\n/).filter(s=>!s.trim().startsWith("#")).map(s=>s.trim().split(/\s+/).map(Number));const n=rows.length;
 const raw=sys.trim().split(/\s+/).map(Number);if(raw[0]!==n||raw.length!==1+n*n)throw Error("bad covariance");
 const C=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>raw[1+i*n+j]+(i===j?rows[i][5]**2:0)));
 const bz=[.51,.706,.934,1.321,1.484,2.33], dm=[13.58758434,17.35069094,21.57563956,27.60085612,30.51190063,38.988973961958784], sd=[.0283473742,.0323752442,.0261732816,.105336516,.583020277,.282685779].map(Math.sqrt);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), wsum=(w,M)=>w.reduce((s,v,i)=>s+v*dot(M[i],w),0);
 // inverse standard normal CDF via bisection and erf approximation, accurate to ~1e-6
 function sf(z){const t=1/(1+.2316419*Math.abs(z));const p=Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return z>=0?p:1-p}
 function isf(p){let a=-9,b=9;for(let i=0;i<60;i++){let c=(a+b)/2;if(sf(c)>p)a=c;else b=c}return(a+b)/2}
 function interp(z,vec,mode){
  if(mode==="monotone"){let i=bz.findLastIndex(t=>t<=z);return i<0?0:vec[i]}
  let xs=[0,...bz],ys=[0,...vec],j=xs.findIndex(t=>t>=z);if(j<=0)return 0;let t=(z-xs[j-1])/(xs[j]-xs[j-1]);return (1-t)*ys[j-1]+t*ys[j];
 }
 // a fixed selection per mode, chosen using redshift only: z>=0.51 for monotonic;
 // for concavity use z>=0.023; all included bins have positive weights 1/sigma^2.
 function run(mode,alpha=.05,mb=-19.2478,smb=.0294,rd=147.09,srd=.26, minz=mode==="monotone"?.51:.023, maxz=2.33, alloc=[.4,.4,.2]){
  const ids=rows.map((r,i)=>i).filter(i=>rows[i][1]>=minz&&rows[i][1]<=maxz);
  const a=ids.map(i=>1/C[i][i]);const aw=a.reduce((s,v)=>s+v,0);const w=a.map(v=>v/aw);
  const CC=ids.map(i=>ids.map(j=>C[i][j]));const sig=Math.sqrt(wsum(w,CC));
  const b=alpha*alloc[0], s=alpha*alloc[1], r=alpha*alloc[2];
  const dlow=dm.map((v,i)=>v-isf(b/6)*sd[i]), rdlo=rd-isf(r)*srd;
  const obs=dot(w,ids.map(i=>rows[i][4]));
  const mu=dot(w,ids.map(i=>25+5*Math.log10((1+rows[i][2])*rdlo*interp(rows[i][1],dlow,mode))));
  const muc=dot(w,ids.map(i=>25+5*Math.log10((1+rows[i][2])*rd*interp(rows[i][1],dm,mode))));
  // combined SN/calibration error unknown corr => sigma <= sigma_SN + sigma_MB
  const gap=mb+mu-obs, gap0=mb+muc-obs, sg=sig+smb, mbUpper=obs-mu+isf(s)*sig;
  return {mode,minz,maxz,N:ids.length,alpha,alloc,sig,obs,mu,muc,mbUpper,gap,gap0,sg,robustReject:gap>isf(s)*sg,independentReject:gap>isf(s)*Math.hypot(sig,smb),Z:gap/sg,Zind:gap/Math.hypot(sig,smb),rdlo,dlow,redshifts:ids.map(i=>rows[i][1]),w};
 }
 const tests=[];
 for(const mode of ["monotone","concave"]){for(const minz of mode==="monotone"?[.51]:[.023,.15,.295,.51])tests.push(run(mode,.05,-19.2478,.0294,147.09,.26,minz))}
 // 95% independent-of-M calibration MB upper bounds (SN and BAO+rd only)
 // positive weights inverse variance; also compare the pre-specified nearest above BAO rows
 // stress: direct observational alternative using fixed redshift selections.
 return {tests};
}
const load=f=>readFileSync(new URL("../003/"+f,import.meta.url),"utf8");
console.log(JSON.stringify(analyse(load("lcparam_DS17f.txt"),load("sys_DS17f.txt")),null,2));
