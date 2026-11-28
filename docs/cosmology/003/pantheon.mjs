// Run with Node.js >=18: node pantheon.mjs
import {readFileSync} from "node:fs";
function analyse(data,sys){
 const rows=data.trim().split(/\n/).filter(s=>!s.trim().startsWith("#")).map(s=>s.trim().split(/\s+/).map(Number));
 const n=rows.length;const raw=sys.trim().split(/\s+/).map(Number);if(raw[0]!==n||raw.length!==1+n*n)throw Error("bad covariance");
 const cov=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>raw[1+i*n+j]+(i===j?rows[i][5]**2:0)));
 const bz=[.295,.510,.706,.934,1.321,1.484,2.33],by=[7.94167639,13.58758434,21.86294686,17.35069094,19.45534918,21.57563956,17.64149464,27.60085612,14.17602155,30.51190063,12.81699964,38.988973961958784,8.631545674846294],blocks=[[.0283473742,-.0326062007,.18392804],[.0323752442,-.0237445646,.111469198],[.0261732816,-.0112938006,.0404183878],[.105336516,-.0290308418,.0504233092],[.583020277,-.195215562,.268336193],[.282685779,-.0231395216,.0102136194]];
 const bc=Array.from({length:13},()=>Array(13).fill(0));bc[0][0]=.00578998687;blocks.forEach(([a,b,c],i)=>{let j=1+2*i;bc[j][j]=a;bc[j+1][j]=bc[j][j+1]=b;bc[j+1][j+1]=c});
 function chol(c){return c.map((_,i)=>Array(c.length).fill(0)).map((r,i,ls)=>r)} // unused
 function factor(c){const l=c.map(()=>Array(c.length).fill(0));for(let i=0;i<c.length;i++)for(let j=0;j<=i;j++){if(Math.abs(c[i][j]-c[j][i])>1e-10)throw Error("asymmetry");let s=c[i][j];for(let k=0;k<j;k++)s-=l[i][k]*l[j][k];if(i===j){if(s<=0)throw Error("not SPD");l[i][j]=Math.sqrt(s)}else l[i][j]=s/l[j][j]}return l}
 function white(l,v){const w=[];for(let i=0;i<v.length;i++){let s=v[i];for(let j=0;j<i;j++)s-=l[i][j]*w[j];w.push(s/l[i][i])}return w}
 const l=factor(cov),bl=factor(bc),ones=white(l,rows.map(()=>1)),sy=white(l,rows.map(r=>r[4])),byw=white(bl,by);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),ss=a=>dot(a,a);
 let intervals=64;
 function calc(kind,p,Afix=null){
  const [m,u,v]=p;let xc=0,d=0,w0=-1,wa=0;
  if(kind==="fixed"){xc=Math.log1p(u);d=2/3}else if(kind==="free"){xc=Math.log1p(u);d=v}else if(kind==="wCDM"){w0=u}else if(kind==="CPL"){w0=u;wa=v}
  const E=x=>Math.sqrt(m*Math.exp(3*x)+(1-m)*(kind==="CPL"||kind==="wCDM"?Math.exp(3*(1+w0+wa)*x+3*wa*Math.expm1(-x)):Math.exp(xc>0?-d*xc*Math.max(1-x/xc,0)**3:0)));
  const f=x=>Math.exp(x)/E(x);
  function integral(a,b){if(b<=a)return 0;const h=(b-a)/intervals;let s=f(a)+f(b);for(let i=1;i<intervals;i++)s+=(i%2?4:2)*f(a+i*h);return s*h/3}
  const dm=x=>integral(0,Math.min(x,xc))+integral(Math.min(x,xc),x);
  const x=bz.map(Math.log1p),D=x.map(dm),h=x.map(t=>1/E(t));
  let b=[Math.cbrt(bz[0]*h[0]*D[0]**2)];for(let i=1;i<x.length;i++)b.push(D[i],h[i]);b=white(bl,b);
  const A=Afix??dot(b,byw)/ss(b);const chiB=ss(b.map((v,i)=>A*v-byw[i]));
  const pred=white(l,rows.map(r=>5*Math.log10((1+r[2])*dm(Math.log1p(r[1])))));
  const r=pred.map((v,i)=>v-sy[i]),off=dot(r,ones)/ss(ones),chiSN=ss(r.map((v,i)=>v-off*ones[i]));
  const om0=m/E(0)**2;const q0=.5+1.5*(kind==="fixed"||kind==="free"?(xc>0?-1+d:-1):w0)*(1-om0);
  return {p,A,q0,chiB,chiSN,chi:chiB+chiSN,offset:off,HpOverHstar:E(0)};
 }
 const bounds={LCDM:[[.02,.98]],fixed:[[.02,.98],[1e-7,1.2]],free:[[.02,.98],[1e-7,1.2],[0,2]],wCDM:[[.02,.98],[-4,2]],CPL:[[.02,.98],[-4,2],[-10,10]]};
 const starts={LCDM:[[.3]],fixed:[[.3,.01],[.3,.25],[.3,.8]],free:[[.3,.1,.7],[.3,.3,.5],[.3,.8,.3],[.3,.3,1.5]],wCDM:[[.3,-1],[.3,-.6]],CPL:[[.3,-.9,-1],[.3,-1,0],[.3,-.5,-2],[.3,-1.5,2]]};
 // bounded Nelder-Mead: clip trial vectors, multiple starts
 function opt(kind,mode="chi"){
  const lim=bounds[kind],dim=lim.length,clamp=p=>p.map((v,i)=>Math.min(lim[i][1],Math.max(lim[i][0],v))),score=p=>calc(kind,p)[mode];
  const result=[];
  for(const start of starts[kind]){
   let simp=[start,...start.map((_,i)=>clamp(start.map((v,j)=>v+(i===j?[.035,.10,.25][i]:0))))].map(p=>({p,y:score(p)}));
   for(let it=0;it<800;it++){simp.sort((a,b)=>a.y-b.y);if(simp[dim].y-simp[0].y<1e-10&&Math.max(...simp.slice(1).map(a=>Math.max(...a.p.map((v,i)=>Math.abs(v-simp[0].p[i])))))<1e-5)break;
    const c=Array.from({length:dim},(_,j)=>simp.slice(0,dim).reduce((s,a)=>s+a.p[j]/dim,0)),worst=simp[dim];const trial=t=>{const p=clamp(c.map((v,j)=>v+t*(v-worst.p[j])));return {p,y:score(p)}};const r=trial(1);
    if(r.y<simp[0].y){const e=trial(2);simp[dim]=e.y<r.y?e:r}
    else if(r.y<simp[dim-1].y)simp[dim]=r;
    else {const con=trial(r.y<worst.y?.5:-.5);if(con.y<Math.min(worst.y,r.y))simp[dim]=con;else simp=simp.map((a,i)=>{if(!i)return a;const p=clamp(a.p.map((v,j)=>(v+simp[0].p[j])/2));return {p,y:score(p)}})}
   }
   simp.sort((a,b)=>a.y-b.y);result.push(simp[0]);
  }
  result.sort((a,b)=>a.y-b.y);return {...calc(kind,result[0].p),startObjectives:result.map(r=>r.y)};
 }
 const frozen={LCDM:calc("LCDM",[.30200856817951305],29.628516799449084),fixed:calc("fixed",[.2918087452671006,.23485564713755844],29.320224330275654),free:calc("free",[.29124362513785196,.2945716232642694,.49590169532767725],29.299125155791497),CPL:calc("CPL",[.32153944,-.77821434,-.74803201],30.430104143383765)};
 const snOnly=opt("LCDM","chiSN"),joint={};for(const k of Object.keys(bounds))joint[k]=opt(k);
 intervals=256;
 const convergence={};for(const k of Object.keys(joint))convergence[k]=calc(k,joint[k].p).chi-joint[k].chi;
 return {n,source:"Pantheon 40-bin data; full systematics plus diagonal stat covariance",frozen,snOnly,joint,convergence};
}
const load=f=>readFileSync(new URL(f,import.meta.url),"utf8");
console.log(JSON.stringify(analyse(load("lcparam_DS17f.txt"),load("sys_DS17f.txt")),null,2));
