// Node >=20. Reproduce with: node geometry_test.mjs /path/Pantheon+SH0ES.dat /path/Pantheon+SH0ES_STAT+SYS.cov > results.json
import {readFileSync} from "node:fs";
function research(data,cov){
 const lines=data.trim().split(/\n/),cols=lines.shift().split(/\s+/),rows=lines.map(r=>r.trim().split(/\s+/)),raw=cov.trim().split(/\s+/),n=Number(raw[0]),C=Float64Array.from(raw.slice(1),Number);if(n!==rows.length||C.length!==n*n||cols[8]!=="m_b_corr"||cols[12]!=="CEPH_DIST")throw Error("bad data");
 const cal=rows.map((r,i)=>i).filter(i=>Number(rows[i][13])===1),z=rows.map(r=>Number(r[2])),m=rows.map(r=>Number(r[8])),hel=rows.map(r=>Number(r[6])),cm=cal.map(i=>m[i]-Number(rows[i][12]));
 const bz=[.51,.706,.934,1.321,1.484,2.33], by=[13.58758434,17.35069094,21.57563956,27.60085612,30.51190063,38.988973961958784], sd=[.0283473742,.0323752442,.0261732816,.105336516,.583020277,.282685779].map(Math.sqrt);
 const rd=147.09,srd=.26,beta=1e-7,width=9,ct=5.8;
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sum=a=>a.reduce((s,x)=>s+x,0),sub=(i,j)=>(C[i*n+j]+C[j*n+i])/2;
 function chol(c){const l=c.map(()=>Array(c.length).fill(0));for(let i=0;i<c.length;i++)for(let j=0;j<=i;j++){let s=c[i][j];for(let k=0;k<j;k++)s-=l[i][k]*l[j][k];if(i===j){if(s<=0)throw Error("not SPD");l[i][j]=Math.sqrt(s)}else l[i][j]=s/l[j][j]}return l}
 function solve(l,v){const w=[],x=Array(v.length).fill(0);for(let i=0;i<v.length;i++){let s=v[i];for(let j=0;j<i;j++)s-=l[i][j]*w[j];w.push(s/l[i][i])}for(let i=v.length-1;i>=0;i--){let s=w[i];for(let j=i+1;j<v.length;j++)s-=l[j][i]*x[j];x[i]=s/l[i][i]}return x}
 const cc=cal.map(i=>cal.map(j=>sub(i,j))),lc=chol(cc),one=cal.map(()=>1),inv1=solve(lc,one),invsum=sum(inv1),v0=inv1.map(v=>v/invsum);
 function phi(x){return Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)}
 // For x>=1 the normal density is convex, hence trapezoid + Mills residual is an upper tail bound.
 function sf(x){if(x<1)return Math.min(1,.5+(1-x)*.4);if(x>=12)return phi(x)/x;let k=4096,h=(12-x)/k,s=(phi(x)+phi(12))/2;for(let i=1;i<k;i++)s+=phi(x+i*h);return s*h+phi(12)/12}
 function isf(p){let a=1,b=10;for(let i=0;i<50;i++){let c=(a+b)/2;if(sf(c)>p)a=c;else b=c}return (a+b)/2}
 function simpson(z){let f=t=>299792.458/(rd*Math.sqrt(67.36**2+1e4*.143*((1+t)**3-1))),s=f(0)+f(z);for(let i=1;i<128;i++)s+=(i%2?4:2)*f(z*i/128);return s*z/384}
 const ref=bz.map(simpson),lo=ref.map((v,i)=>v-width*sd[i]),hi=ref.map((v,i)=>v+width*sd[i]),rl=rd-width*srd,rh=rd+width*srd;
 const witness=by.every((v,i)=>v-ct*sd[i]>=lo[i]&&v+ct*sd[i]<=hi[i])&&rd-ct*srd>=rl&&rd+ct*srd<=rh;
 const orderWitness=by.slice(0,-1).every((v,i)=>v+ct*sd[i]<by[5]-ct*sd[5]);
 if(!witness||!orderWitness||14*phi(ct)/ct>beta)throw Error("witness/calibration");
 function chord(l,u){if(!(l>0&&u>l))throw Error("bad chord");const s=5*Math.log10(u/l)/(u-l);return {s,b:5*Math.log10(l)-s*l}}
 const rch=chord(rl,rh);
 function get(i,mode){
  const k=bz.findLastIndex(t=>t<=z[i]),q=Array(bz.length).fill(0);
  if(mode==="monotone"||k===bz.length-1)q[k]=1;
  else{const t=(z[i]-bz[k])/(bz[k+1]-bz[k]);q[k]=1-t;q[k+1]=t;}
  const ch=chord(dot(q,lo),dot(q,hi)),bcoef=q.map(v=>v*ch.s),const0=25+5*Math.log10(1+hel[i])+ch.b,central=25+5*Math.log10((1+hel[i])*rd*dot(q,by));
  const pred0=const0+dot(bcoef,by),predicted=pred0+rch.b+rch.s*rd;
  const designLoss=5*Math.log10(simpson(z[i]))-(ch.b+dot(bcoef,ref))+5*Math.log10(rd)-(rch.b+rch.s*rd);
  return {i,k,bcoef,const0,central,pred0,predicted,designLoss};
 }
 const all=rows.map((r,i)=>i).filter(i=>Number(rows[i][13])===0&&z[i]>=.51&&z[i]<=2.33);
 const A=all.map(i=>cal.map(j=>sub(i,j))),Ai=A.map(row=>solve(lc,row)),bvec=Ai.map(row=>1-sum(row));
 const Veff=all.map((i,k)=>all.map((j,l)=>sub(i,j)-dot(A[k],Ai[l])+bvec[k]*bvec[l]/invsum));
 // Cholesky validates the full selected SN+calibrator covariance via its Schur complement.
 const schur=all.map((i,k)=>all.map((j,l)=>sub(i,j)-dot(A[k],Ai[l])));chol(schur);
 const allIndex=new Map(all.map((v,i)=>[v,i]));
 function test(name,ids,mode="monotone",opt=false,altGap=.16,optcal=true,correction=0){
  if(!ids.length)return {name,N:0};
  const pp=ids.map(i=>get(i,mode)),w0=ids.map(i=>1/sub(i,i));let w=w0.map(v=>v/sum(w0));let kkt=null;
  if(opt){
   const V=ids.map((i,k)=>ids.map((j,l)=>Veff[allIndex.get(i)][allIndex.get(j)]+dot(pp[k].bcoef.map((v,t)=>v*sd[t]**2),pp[l].bcoef)+rch.s**2*srd**2));
   const g=pp.map(p=>altGap-p.designLoss),x=ids.map(()=>0),vx=ids.map(()=>0);
   for(let it=0;it<3000;it++){let max=0;for(let i=0;i<x.length;i++){const newx=Math.max(0,x[i]+(g[i]-vx[i])/V[i][i]),d=newx-x[i];if(d){x[i]=newx;for(let j=0;j<x.length;j++)vx[j]+=d*V[j][i]}max=Math.max(max,Math.abs(d))}if(max<1e-11)break}
   kkt=Math.max(...x.map((v,i)=>v>1e-10?Math.abs(vx[i]-g[i]):Math.max(0,g[i]-vx[i])));
   if(kkt>1e-7||sum(x)<=0)throw Error("QP convergence "+kkt);w=x.map(v=>v/sum(x));
  }
  const cv=cal.map(i=>dot(w,ids.map(j=>sub(i,j)))),ic=solve(lc,cv),v=optcal?ic.map((x,i)=>x+inv1[i]*(1-sum(ic))/invsum):v0;
  let varS=0,varCal=0;for(let i=0;i<ids.length;i++)for(let j=0;j<ids.length;j++)varS+=w[i]*w[j]*sub(ids[i],ids[j]);for(let i=0;i<cal.length;i++)for(let j=0;j<cal.length;j++)varCal+=v[i]*v[j]*cc[i][j];
  const varSN=varS+varCal-2*dot(v,cv),sigSN=Math.sqrt(varSN),bcoef=bz.map((_,j)=>dot(w,pp.map(p=>p.bcoef[j]))),sigB=Math.hypot(...bcoef.map((v,i)=>v*sd[i])),sigR=rch.s*srd;
  const obs=dot(w,ids.map(i=>m[i]))-dot(v,cm),pred=dot(w,pp.map(p=>p.predicted)),pred0=dot(w,pp.map(p=>p.pred0)),gap=pred-obs-correction,central=dot(w,pp.map(p=>p.central))-obs-correction,sWorst=sigSN+sigB+sigR,sInd=Math.hypot(sigSN,sigB,sigR);
  // Upper bound on rd*eta, using only BAO + calibrated supernovae (no ruler likelihood).
  const crit=isf(.05-beta),sigmaA=sigSN+sigB,sigmaAi=Math.hypot(sigSN,sigB);
  const upper=10**((obs+correction-pred0+crit*sigmaA)/5),upperInd=10**((obs+correction-pred0+crit*sigmaAi)/5);
  const adjCrit=isf(.05/40-beta);const upperFamily=10**((obs+correction-pred0+adjCrit*sigmaA)/5);
  return {name,mode,N:ids.length,active:w.filter(x=>x>1e-10).length,unique:new Set(ids.map(i=>rows[i][0])).size,optcal,opt,altGap,correction,kkt,calM:dot(v,cm),calSD:Math.sqrt(varCal),sigSN,sigB,sigR,sWorst,sInd,gap,central,expectedDesignLoss:dot(w,pp.map(p=>p.designLoss)),pWorst:Math.min(1,beta+sf(gap/sWorst)),pIndependent:Math.min(1,beta+sf(gap/sInd)),zWorst:gap/sWorst,zInd:gap/sInd,upper,upperInd,upperFamily,obs,pred0,weights:ids.map((i,k)=>[i,z[i],hel[i],rows[i][0],Number(rows[i][1]),w[k]]).filter(r=>r[5]>0),calWeights:cal.map((i,j)=>[i,v[j]])};
 }
 const near=(win,margin=0)=>all.filter(i=>{let k=bz.findLastIndex(t=>t<=z[i]);return z[i]-bz[k]>=margin&&z[i]-bz[k]<=win});
 const tests=[...([.01,.02,.03,.04,.05,.06,.08,.1,.15,.25,1.82].map(win=>test("window "+win,near(win)))),test("all concave",all,"concave"),...([.12,.16,.20].map(g=>test("design optimized "+g,all,"monotone",true,g)))];
 const primary=tests.find(t=>t.name==="window 0.03"),des=tests.find(t=>t.name==="design optimized 0.16");
 // Stress tests are not used to select the headline. Fixed margin rejects near-threshold matches.
 for(const margin of [.001,.003,.005])tests.push(test("window .03, margin "+margin,near(.03,margin)));
 for(const sig of [2,3])tests.push(test("window .03, zHDERR guard "+sig,near(.03).filter(i=>z[i]-bz[bz.findLastIndex(t=>t<=z[i])]>=sig*Number(rows[i][3]))));
 for(const k of [0,1,2,3])tests.push(test("window .03 omit BAO "+bz[k],near(.03).filter(i=>bz.findLastIndex(t=>t<=z[i])!==k)));
 const surveys=[...new Set(near(.03).map(i=>Number(rows[i][1])))];for(const s of surveys)tests.push(test("window .03 omit SN survey "+s,near(.03).filter(i=>Number(rows[i][1])!==s)));
 tests.push(test("window .03 independent cal weight",near(.03),"monotone",false,.16,false));
 for(const shift of [.01,.02,.03])tests.push(test("window .03 adverse mag offset "+shift,near(.03),"monotone",false,.16,true,shift));
 const results={n,ncal:cal.length,calM:dot(v0,cm),calSD:1/Math.sqrt(invsum),witness,orderWitness,beta,width,ct,ref,lo,hi,rd,rdlo:rl,rdhi:rh,bonferroniFamily:40,primary:primary.name,optimized:des.name,tests};
 return results;
}
if(process.argv.length!==4)throw Error("Pass official Pantheon+ data and STAT+SYS covariance paths");
console.log(JSON.stringify(research(readFileSync(process.argv[2],"utf8"),readFileSync(process.argv[3],"utf8")),null,2));
