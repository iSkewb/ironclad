/* Ironclad bot simulator: plays whole games with the real rules cut out of index.html and reports how
   often each Jarl wins. No browser and no installs needed.
     node sim/sim.js [games=100] [players=4] [seed=1]
   Numbers are "share of a fair win": 100% means the Jarl wins exactly as often as an average seat.
   Bots cannot talk or make deals, so anything that depends on bargaining is worth more in a real game. */
const fs=require('fs'),path=require('path');
const [GAMES=100,N=4,SEED=1]=process.argv.slice(2).map(Number);
const src=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('Rules moved in index.html: '+a);return src.slice(i,j)};
const rules=cut('const COLORS=','let basicPick=')+cut('const esc=','const pname=')+cut('const lmOf=','const jg=')+cut('const objDone=','/* --- sound')+cut('function newGame(','/* the map: a static');
let a0=SEED*7919>>>0;const rnd=()=>{a0=a0+0x6D2B79F5>>>0;let t=a0;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
Math.random=rnd; // the rules shuffle with Math.random, so a seed repeats the same games
const G=new Function('lobby',`let S=null;const commit=()=>{},pname=i=>i,rn=r=>r,objText=()=>'';${rules}
 return{get S(){return S},set S(v){S=v},get R(){return R},get ADJ(){return ADJ},get CR(){return CR},JARLS,ROUNDS,OBJ_V,CROWN_V,newGame,jarlStart,startRound,posts,place,autoPlace,legalMoves,resolve,capOf,lmOf,held,pts,siegeBy,objDone,sum,J}`)
 ({});
const pick=a=>a[Math.floor(rnd()*a.length)],J=(i,k)=>G.J(i,k);
const copy=S=>({...S,bag:S.bag,disc:[],own:[...S.own],players:S.players.map(p=>({...p})),history:[],stacks:S.stacks.map(s=>({...s,chips:s.chips.map(c=>({...c})),ord:{...s.ord}}))});
let DIST=[];
const dists=()=>{DIST=G.R.map((_,s)=>{const d=G.R.map(()=>99);d[s]=0;const q=[s];while(q.length){const x=q.shift();if(x!==s&&G.capOf(x)>=0)continue;for(const y of G.ADJ[x])if(d[y]>d[x]+1){d[y]=d[x]+1;q.push(y)}}return d})};

/* how good the position is for player i, in points */
function worth(i){const S=G.S,left=G.ROUNDS-S.round,keep=left?[...Array(left)].reduce((a,_,t)=>a+Math.pow(.78,t+1)*(t===left-1?2:1),0):0;
 const V=S.players.map((p,j)=>{let v=p.score+(G.pts(j)+(G.lmOf('stone',j)?1:0))*keep+Math.min(1,left/3)*(.5*G.held(j)+(G.lmOf('forge',j)?.5:0)-(G.siegeBy(j)>=0?1:0));
  let str=0;for(const s of S.stacks)if(s.o===j){const x=G.sum(s);str+=x+.25*s.chips.length;if(j===i&&left){let b=0;G.R.forEach((r,k)=>{if(r.s&&S.own[k]!==j)b=Math.max(b,(k===G.CR?1.4:1)/(DIST[s.r][k]+1))});v+=b*Math.min(1,x/4)*.9}}
  v+=str*.3*Math.min(1,left/4);
  if(j===i&&p.obj){const o=p.obj;v+=o.k==='wins'?G.OBJ_V*Math.pow(Math.min(o.n,p.wins||0)/o.n,1.2)*(left?.8:1):G.objDone(p,i)?(left?G.OBJ_V*Math.pow(.8,left):0):0}
  return v});
 const o=V.filter((_,j)=>j!==i);return V[i]-.45*Math.max(...o)-.35*o.reduce((a,b)=>a+b,0)/o.length}

/* a plan is a list of armies with orders; each region's chips are re-split from scratch */
function regions(S,i){const m=new Map();S.stacks.forEach(s=>{if(s.o===i)m.set(s.r,(m.get(s.r)||[]).concat(s.chips))});return[...m]}
function planRegion(S,i,r,chips,plan){
 const mk=(c,ord)=>({id:0,o:i,r,chips:c,ord}),used2=plan.some(s=>s.ord.t==='move'&&!G.ADJ[s.r].includes(s.ord.to)),mvs=c=>G.legalMoves(mk(c,{t:'hold'})).filter(t=>!used2||G.ADJ[r].includes(t)),sorted=[...chips].sort((a,b)=>b.v-a.v),home=r===S.players[i].cap;
 const aim=c=>{const mv=mvs(c),w=mv.map(t=>{const own=S.own[t],near=Math.min(...G.R.map((q,k)=>q.s&&S.own[k]!==i?DIST[t][k]:99));return(G.R[t].s&&own!==i?5:0)+(G.R[t].lm&&own!==i?2:0)+(own!==i?1:0)+2/(near+1)+.2});let x=rnd()*w.reduce((a,b)=>a+b,0);return mv[w.findIndex(q=>(x-=q)<=0)]??mv[0]};
 const canMus=!home&&!G.R[r].s&&!plan.some(s=>s.ord.t==='mus');
 const stay=c=>{if(!c.length)return[];if(canMus&&rnd()<.6)return[mk(c,{t:'mus'})];
  if(rnd()<.35){const t=pick(G.ADJ[r]),mine=plan.some(s=>s.ord.t==='move'&&s.ord.to===t)||S.own[t]===i;if(mine)return[mk(c,{t:'sup',to:t,for:i})]}return[mk(c,{t:'hold'})]};
 let out=[],rest=sorted;
 if(rnd()<(J(i,'gold')?.35:.02)){const to=pick(S.players.map((_,j)=>j).filter(j=>j!==i));out.push(mk([rest[rest.length-1]],{t:'trib',for:to}));rest=rest.slice(0,-1)}
 const x=rnd();if(!rest.length)return out;
 if(x<.3)return out.concat(stay(rest));
 if(x<.55||rest.length<2)return out.concat(mk(rest,{t:'move',to:aim(rest)}));
 const k=1+Math.floor(rnd()*(rest.length-1)),flip=rnd()<.5,a=flip?rest.slice(-k):rest.slice(0,k),b=flip?rest.slice(0,-k):rest.slice(k);
 out.push(mk(a,{t:'move',to:aim(a)}));
 if(rnd()<.35)out.push(mk(b,{t:'move',to:aim(b)}));else out.push(...stay(b));return out}
function randomPlan(S,i,regs){const p=[];regs.forEach(([r,c])=>p.push(...planRegion(S,i,r,c,p)));return p}
/* play out one guess of the round and score it for player i */
function tryPlan(base,i,plan,others){const T=copy(base);T.stacks=[];let id=1;const add=s=>T.stacks.push({...s,id:id++,chips:s.chips.map(c=>({...c})),ord:{...s.ord}});
 plan.forEach(add);others.forEach(p=>p.forEach(add));T.bag=[...Array(12)].map(()=>pick([0,0,1,1,2,2,3,4]));const keep=G.S;G.S=T;G.resolve();const v=worth(i);G.S=keep;return v}
/* what player i can see: other players' face-down chips are guessed unless a Watchtower or the Seer shows them */
function seen(S,i){const T=copy(S),tower=G.R.map((r,k)=>r.lm==='tower'&&S.own[k]===i?k:-1).filter(k=>k>=0);
 T.stacks.forEach(s=>{if(s.o===i)return;const near=l=>l.some(k=>k===s.r||G.ADJ[k].includes(s.r));if(near(tower)||J(i,'seer'))return;s.chips.forEach(c=>{if(!c.u)c.v=pick([0,1,1,2,2,2,3,3,4])})});return T}
const holdAll=(S,i)=>regions(S,i).map(([r,c])=>({id:0,o:i,r,chips:c,ord:{t:'hold'}}));
function choose(S,i,{first,climb,guesses}){const V=seen(S,i),ids=S.players.map((_,j)=>j).filter(j=>j!==i);
 const sc=[...Array(guesses)].map(()=>{const W=seen(S,i);return ids.map(j=>{const rg=regions(W,j),rest=S.players.map((_,k)=>k).filter(k=>k!==j).map(k=>holdAll(W,k));let b=null,bv=-1e9;for(let t=0;t<4;t++){const p=randomPlan(W,j,rg),v=tryPlan(W,j,p,rest);if(v>bv){bv=v;b=p}}return b})});
 const regs=regions(S,i),val=p=>sc.reduce((a,o)=>a+tryPlan(V,i,p,o),0);
 let best=holdAll(S,i),bv=val(best);for(let t=0;t<first;t++){const p=randomPlan(V,i,regs),v=val(p);if(v>bv){bv=v;best=p}}
 for(let t=0;t<climb&&regs.length;t++){const[r,c]=pick(regs),rest=best.filter(s=>s.r!==r),p=rest.concat(planRegion(V,i,r,c,rest)),v=val(p);if(v>bv){bv=v;best=p}}
 return best}
const SKILL={first:14,climb:26,guesses:4};

function game(){const keys=Object.keys(G.JARLS);G.newGame([...Array(N)].map((_,i)=>({name:'P'+i})),false);dists();const S=G.S;
 const pool=[...keys].sort(()=>rnd()-.5);S.players.forEach((p,i)=>{p.jarl=pool[i];delete p.offer});G.jarlStart();S.phase='orders';
 const use={};
 for(;;){const S=G.S;
  S.players.forEach((p,i)=>{if(!p.pend?.length)return;const q=G.posts(i);if(!q.length)return G.autoPlace(i);const thr=k=>S.stacks.filter(s=>s.o!==i&&G.ADJ[k].includes(s.r)).length+(k===G.CR?1:0)+rnd();G.place(i,q.sort((a,b)=>thr(b)-thr(a))[0])});
  const plans=S.players.map((_,i)=>choose(S,i,SKILL));S.stacks=[];plans.forEach(p=>p.forEach(s=>{use[s.ord.t]=(use[s.ord.t]||0)+1;S.stacks.push({...s,id:S.nid++})}));
  G.resolve();if(G.S.phase==='end')break;G.startRound()}
 return{S:G.S,use}}
const st={},seat=Array(N).fill(0),obj={},use={};let tot=0,win=0,fights=0;const t0=Date.now();
for(let g=0;g<GAMES;g++){const{S,use:u}=game();const top=Math.max(...S.players.map(p=>p.score)),ws=S.players.filter(p=>p.score===top).length,avg=S.players.reduce((a,p)=>a+p.score,0)/N;
 for(const k in u)use[k]=(use[k]||0)+u[k];tot+=avg;win+=top;
 S.players.forEach((p,i)=>{const w=p.score===top?1/ws:0,s=st[p.jarl]??={n:0,w:0,d:0,wins:0},o=obj[p.obj.k]??={n:0,w:0,done:0};s.n++;s.w+=w;s.d+=p.score-avg;s.wins+=p.wins||0;o.n++;o.w+=w;o.done+=G.objDone(p,i)?1:0;seat[i]+=w})}
if(process.env.JSON)console.log(JSON.stringify({N,GAMES,st,seat,obj}));else{
console.log(`${GAMES} games, ${N} players, ${((Date.now()-t0)/1000).toFixed(0)} s. Average score ${(tot/GAMES).toFixed(1)}, winner ${(win/GAMES).toFixed(1)}`);
Object.entries(st).sort((a,b)=>b[1].d/b[1].n-a[1].d/a[1].n).forEach(([k,s])=>console.log(G.JARLS[k][0].padEnd(14),String(Math.round(100*N*s.w/s.n)).padStart(4)+'% of a fair win',(s.d/s.n>=0?'+':'')+(s.d/s.n).toFixed(1)+' points vs the table',(s.wins/s.n).toFixed(1)+' attacks won',`(${s.n} games)`));
console.log('Seats',seat.map(w=>Math.round(100*N*w/GAMES)+'%').join(' '));
console.log('Objectives',Object.entries(obj).map(([k,o])=>`${k} done ${Math.round(100*o.done/o.n)}% wins ${Math.round(100*N*o.w/o.n)}%`).join(', '));
console.log('Orders per game',Object.entries(use).map(([k,v])=>k+' '+(v/GAMES).toFixed(1)).join(', '))}
