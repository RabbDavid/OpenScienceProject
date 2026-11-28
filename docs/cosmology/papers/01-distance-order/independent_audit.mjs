// independent LDL^T and full quadratic audit. Node >=20
import {readFileSync} from "node:fs";
function audit(data,cov){
 const lines=data.trim().split(/\n/),cols=lines.shift().split(/\s+/),rows=lines.map(r=>r.trim().split(/\s+/)),raw=cov.trim().split(/\s+/),n=Number(raw[0]),C=Float64Array.from(raw.slice(1),Number),col=k=>cols.indexOf(k),val=(i,k)=>Number(rows[i][col(k)]),covAt=(i,j)=>(C[i*n+j]+C[j*n+i])/2;
 const cal=rows.map((r,i)=>i).filter(i=>val(i,"IS_CALIBRATOR")===1),hf=rows.map((r,i)=>i).filter(i=>val(i,"IS_CALIBRATOR")===0&&val(i,"USED_IN_SH0ES_HF")===1);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sum=a=>a.reduce((s,v)=>s+v,0);
 // Different implementation: direct LDL^T factorization and solve.
 function ldl(ids){const k=ids.length,L=Array.from({length:k},()=>new Float64Array(k)),D=new Float64Array(k);for(let i=0;i<k;i++){for(let j=0;j<i;j++){let v=covAt(ids[i],ids[j]);for(let t=0;t<j;t++)v-=L[i][t]*D[t]*L[j][t];L[i][j]=v/D[j]}let v=covAt(ids[i],ids[i]);for(let t=0;t<i;t++)v-=L[i][t]**2*D[t];if(!(v>0))throw Error("non-SPD "+i);D[i]=v;L[i][i]=1}return {L,D}}
 function solve(f,b){const {L,D}=f,k=D.length,y=new Float64Array(k),x=new Float64Array(k);for(let i=0;i<k;i++){let s=b[i];for(let j=0;j<i;j++)s-=L[i][j]*y[j];y[i]=s}for(let i=k-1;i>=0;i--){let s=y[i]/D[i];for(let j=i+1;j<k;j++)s-=L[j][i]*x[j];x[i]=s}return Array.from(x)}
 const l=ldl(cal),ones=cal.map(()=>1),i1=solve(l,ones),v0=i1.map(v=>v/sum(i1)),cm=cal.map(i=>val(i,"m_b_corr")-val(i,"CEPH_DIST"));
 const zB=[.51,.706,.934,1.321,1.484,2.33],yB=[13.58758434,17.35069094,21.57563956,27.60085612,30.51190063,38.988973961958784],sB=[.0283473742,.0323752442,.0261732816,.105336516,.583020277,.282685779].map(Math.sqrt);
 const match=rows.map((r,i)=>i).filter(i=>val(i,"IS_CALIBRATOR")===0&&zB.some(z=>val(i,"zHD")>=z&&val(i,"zHD")<=z+.03));
 const w0=match.map(i=>1/covAt(i,i)),w=w0.map(v=>v/sum(w0));
 const cv=cal.map(i=>dot(w,match.map(j=>covAt(i,j)))),ic=solve(l,cv),v=ic.map((x,i)=>x+i1[i]*(1-sum(ic))/sum(i1));
 const q=Array(n).fill(0);cal.forEach((i,j)=>q[i]=-v[j]);match.forEach((i,j)=>q[i]=w[j]);
 const obs=dot(w,match.map(i=>val(i,"m_b_corr")))-dot(v,cm);
 const fullvar=q.reduce((s,qi,i)=>s+(qi?qi*q.reduce((t,qj,j)=>t+qj*covAt(i,j),0):0),0);
 const ref=zB.map(z=>{const f=t=>299792.458/(147.09*Math.sqrt(67.36**2+1e4*.143*((1+t)**3-1))),N=1024,h=z/N;let s=f(0)+f(z);for(let k=1;k<N;k++)s+=(k%2?4:2)*f(k*h);return s*h/3});
 const bcoeff=zB.map(()=>0);let constant=0;
 for(let j=0;j<match.length;j++){let i=match[j],k=zB.findLastIndex(t=>t<=val(i,"zHD")),lo=ref[k]-9*sB[k],hi=ref[k]+9*sB[k],s=5*Math.log10(hi/lo)/(hi-lo),b=5*Math.log10(lo)-s*lo;bcoeff[k]+=w[j]*s;constant+=w[j]*(25+5*Math.log10(1+val(i,"zHEL"))+b)}
 const rd=147.09,sd=.26,rl=rd-9*sd,rh=rd+9*sd,sr=5*Math.log10(rh/rl)/(rh-rl),br=5*Math.log10(rl)-sr*rl;
 const pred0=constant+dot(bcoeff,yB),gap=pred0+br+sr*rd-obs,sigB=Math.hypot(...bcoeff.map((x,i)=>x*sB[i]));
 const selected=[...cal,...hf],F=ldl(selected),basisM=selected.map(()=>1),basisH=selected.map((_,i)=>i>=cal.length?1:0);
 // Reproduce flat LCDM calibrated Hubble-flow fit at fixed Om=0.3, with H0 a scale.
 const integral=z=>{let s=1+1/Math.sqrt(.3*(1+z)**3+.7),N=128;for(let i=1;i<N;i++)s+=(i%2?4:2)/Math.sqrt(.3*(1+z*i/N)**3+.7);return s*z/(3*N)};
 const y=selected.map((i,j)=>val(i,"m_b_corr")-(j<cal.length?val(i,"CEPH_DIST"):25+5*Math.log10((1+val(i,"zHEL"))*299792.458*integral(val(i,"zHD"))/70)));
 const iM=solve(F,basisM),iH=solve(F,basisH),iy=solve(F,y),a11=dot(basisM,iM),a22=dot(basisH,iH),a12=dot(basisH,iM),b1=dot(basisM,iy),b2=dot(basisH,iy),det=a11*a22-a12*a12;
 const M=(b1*a22-b2*a12)/det,offset=(b2*a11-b1*a12)/det,H0=70*10**(-offset/5),sH0=Math.LN10/5*H0*Math.sqrt(a11/det),r=y.map((v,i)=>v-M-offset*basisH[i]),chi=dot(r,solve(F,r));
 return {n,ncal:cal.length,nHF:hf.length,calOnlyM:dot(v0,cm),calOnlySD:Math.sqrt(1/sum(i1)),match:match.length,obs,pred0,gap,sigSN:Math.sqrt(fullvar),sigBAO:sigB,sigR:sr*sd,baoCoeff:bcoeff,constant,calM:dot(v,cm),fullCovQuadratic:fullvar,baseline:{H0,sH0,M,chi,N:selected.length,Omega_m_fixed:.3}};
}
console.log(JSON.stringify(audit(readFileSync(process.argv[2],"utf8"),readFileSync(process.argv[3],"utf8")),null,2));
