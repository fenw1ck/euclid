/* ---------- trap panels: triangular peg solitaire (2 Dec 2026) ----------
   Every room that can hold traps has a panel (the "Trap panel" button while you are in it). Its puzzle is triangular peg
   solitaire (George I. Bell, "Solving Triangular Peg Solitaire", Journal of Integer Sequences 11, 2008): gems sit in
   holes of a triangle; a gem jumps over a neighbouring gem, in any of the six directions along the lines, into an empty
   hole just beyond, and the gem jumped over is removed. Leave one gem and the room's traps switch off for good
   (S.trapsOff[room]).
   Every puzzle is made solvable by working backwards from a single gem (each "unjump" puts back the gem a jump removed),
   from the room's number, so a room always shows the same puzzle. Deeper rooms get bigger boards and more gems:
   rooms up to 9: 4 gems on a 4-row board; 10-19: 6-7 on 5 rows; 20-29: 9-10 on 5 rows; 30-39: 12-14 on 6 rows;
   40 and on: 16-18 on 6 rows. The Golden Ratio Torc switches a room's traps off without the puzzle. */
const PEG_DIRS=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]];
S.trapsOff=S.trapsOff||{};
const trapsOff=n=>!!(S.trapsOff&&S.trapsOff[n]);
function pegSpec(lv){return lv<10?{n:4,k:3}:lv<20?{n:5,k:5+lv%2}:lv<30?{n:5,k:8+lv%2}:lv<40?{n:6,k:11+lv%3}:{n:6,k:15+lv%3}}
function pegPuzzle(room){const sp=pegSpec(lvl(room)),R=rng(room*733+19),n=sp.n,inB=(r,c)=>r>=0&&r<n&&c>=0&&c<=r,key=(r,c)=>r*16+c;
 for(let tries=0;tries<200;tries++){const pegs=new Set();const r0=Math.floor(R()*n),c0=Math.floor(R()*(r0+1));pegs.add(key(r0,c0));let ok=true;
  for(let s=0;s<sp.k;s++){const opts=[];for(const p of pegs){const r=p>>4,c=p&15;for(const[dr,dc]of PEG_DIRS){const br=r-dr,bc=c-dc,ar=r-2*dr,ac=c-2*dc;if(inB(br,bc)&&inB(ar,ac)&&!pegs.has(key(br,bc))&&!pegs.has(key(ar,ac)))opts.push([p,key(br,bc),key(ar,ac)])}}
   if(!opts.length){ok=false;break}const o=opts[Math.floor(R()*opts.length)];pegs.delete(o[0]);pegs.add(o[1]);pegs.add(o[2])}
  if(ok&&pegs.size===sp.k+1)return{n,pegs:[...pegs]}}
 return{n,pegs:[key(1,0),key(2,0)]}}
let PEG=null;
function panelOpen(){const room=hallId;if(trapsOff(room)){toast("This room's traps are already switched off.");return}
 const pz=pegPuzzle(room);PEG={room,n:pz.n,pegs:new Set(pz.pegs),start:pz.pegs.slice(),hist:[],drag:null};
 let o=document.getElementById("pegov");if(!o){o=document.createElement("div");o.id="pegov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;color:#f0e2c0;font:15px/1.4 Georgia,serif;text-align:center";document.body.appendChild(o)}
 o.innerHTML=`<div style="font:600 19px Georgia,serif;margin:4px">The trap panel · room ${room}</div><div style="max-width:min(520px,92vw);margin:2px 10px 8px;color:#d8c8a0">Drag a gem over a neighbouring gem, along any line, into the empty hole just beyond: the gem you jump over is taken away. Leave one gem and this room's traps switch off for good.</div><canvas id="pegc" style="touch-action:none;max-width:94vw;max-height:58vh"></canvas><div id="pegm" style="margin:6px;min-height:1.4em">${PEG.start.length} gems. Leave one.</div><div><button class="btn" id="pegu">Undo</button> <button class="btn" id="pegr">Start again</button> <button class="btn" id="pegx">Close</button></div>`;o.style.display="flex";
 const cv=document.getElementById("pegc"),S0=440,dpr=Math.min(2,devicePixelRatio||1);cv.width=S0*dpr;cv.height=S0*.92*dpr;cv.style.width=S0+"px";cv.style.aspectRatio="1/.92";const g=cv.getContext("2d");g.scale(dpr,dpr);
 const n=PEG.n,step=S0*.72/(n-1||1),pos=(r,c)=>[S0/2+(c-r/2)*step,S0*.17+r*step*.866],key=(r,c)=>r*16+c,holes=[];for(let r=0;r<n;r++)for(let c=0;c<=r;c++)holes.push([r,c]);
 const msg=t=>document.getElementById("pegm").textContent=t;
 const draw=()=>{g.clearRect(0,0,S0,S0);g.fillStyle="#3a2a18";g.beginPath();const A=pos(0,0),B=pos(n-1,0),C=pos(n-1,n-1),pd=step*.6;g.moveTo(A[0],A[1]-pd);g.lineTo(B[0]-pd*.9,B[1]+pd*.5);g.lineTo(C[0]+pd*.9,C[1]+pd*.5);g.closePath();g.fill();g.strokeStyle="#c9a55a";g.lineWidth=2;g.stroke();
  for(const[r,c]of holes){const[x,y]=pos(r,c);g.fillStyle="#1a120a";g.beginPath();g.arc(x,y,step*.2,0,7);g.fill()}
  for(const[r,c]of holes){const k=key(r,c);if(!PEG.pegs.has(k)||(PEG.drag&&PEG.drag.k===k))continue;gem(...pos(r,c),false)}
  if(PEG.drag)gem(PEG.drag.x,PEG.drag.y,true)};
 const gem=(x,y,lift)=>{const rr=step*.27;const G=g.createRadialGradient(x-rr*.35,y-rr*.4,rr*.1,x,y,rr);G.addColorStop(0,"#bff3ff");G.addColorStop(.5,"#2f9fd0");G.addColorStop(1,"#0b3c66");g.fillStyle=G;g.beginPath();g.arc(x,y,rr*(lift?1.15:1),0,7);g.fill();g.strokeStyle="rgba(255,255,255,.5)";g.lineWidth=1;g.stroke()};
 const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*S0/r.width,(e.clientY-r.top)*S0*.92/r.height]};
 const hole=p=>{let best=null,bd=1e9;for(const[r,c]of holes){const q=pos(r,c),d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd){bd=d;best=[r,c]}}return bd<step*.5?best:null};
 const movesLeft=()=>{for(const k of PEG.pegs){const r=k>>4,c=k&15;for(const[dr,dc]of PEG_DIRS){const b=[r+dr,c+dc],t=[r+2*dr,c+2*dc];if(t[0]<n&&t[0]>=0&&t[1]>=0&&t[1]<=t[0]&&PEG.pegs.has(key(...b))&&!PEG.pegs.has(key(...t)))return true}}return false};
 cv.onpointerdown=e=>{const h=hole(at(e));if(!h||!PEG.pegs.has(key(...h)))return;const p=at(e);PEG.drag={k:key(...h),r:h[0],c:h[1],x:p[0],y:p[1]};cv.setPointerCapture(e.pointerId);draw()};
 cv.onpointermove=e=>{if(!PEG||!PEG.drag)return;const p=at(e);PEG.drag.x=p[0];PEG.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!PEG||!PEG.drag)return;const d=PEG.drag;PEG.drag=null;const h=hole(at(e));
  if(h){const dr=h[0]-d.r,dc=h[1]-d.c,ok=PEG_DIRS.some(([a,b])=>a*2===dr&&b*2===dc),mid=key(d.r+dr/2,d.c+dc/2);
   if(ok&&!PEG.pegs.has(key(...h))&&PEG.pegs.has(mid)){PEG.hist.push([...PEG.pegs]);PEG.pegs.delete(d.k);PEG.pegs.delete(mid);PEG.pegs.add(key(...h));sfxChime(false);
    if(PEG.pegs.size===1){draw();msg("One gem left: the traps in this room switch off.");S.trapsOff[PEG.room]=1;save();sfxChime(true);setTimeout(()=>{o.style.display="none";PEG=null;toast("The panel clicks: this room's traps are off for good.")},1300);return}
    msg(movesLeft()?`${PEG.pegs.size} gems left.`:`No jumps left with ${PEG.pegs.size} gems. Undo, or start again.`)}
   else if(!(h[0]===d.r&&h[1]===d.c))msg("A gem can only jump over a neighbouring gem, in a straight line, into an empty hole just beyond.")}
  draw()};
 document.getElementById("pegu").onclick=()=>{if(PEG&&PEG.hist.length){PEG.pegs=new Set(PEG.hist.pop());msg(`${PEG.pegs.size} gems left.`);draw()}};
 document.getElementById("pegr").onclick=()=>{if(PEG){PEG.pegs=new Set(PEG.start);PEG.hist=[];msg(`${PEG.start.length} gems. Leave one.`);draw()}};
 document.getElementById("pegx").onclick=()=>{o.style.display="none";PEG=null};
 draw()}
/* the panel button shows in a room that can hold traps and still has them */
function panelSync(){const b=document.getElementById("panelb");if(!b)return;const on=scene==="hall"&&!scholar()&&typeof noTrapsBase==="function"&&!noTrapsBase(hallId)&&!trapsOff(hallId);const v=on?"":"none";if(b.style.display!==v)b.style.display=v}
