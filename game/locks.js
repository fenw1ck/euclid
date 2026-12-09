/* game/locks.js: the front doors, the lock plates, locks 1 and 4, the Home proofs on a plate.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- the front doors ---------- */
let wallC=null;
function wallCanvas(){if(wallC&&wallC.w===W&&wallC.h===H&&wallC.d===DPR)return wallC.c;const c=document.createElement("canvas");c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);const g=c.getContext("2d");g.scale(DPR,DPR);const r=rng(5);
g.fillStyle="#1d1915";g.fillRect(0,0,W,H);const bh=Math.max(32,H/18),bw=bh*2.2;
for(let y=0,row=0;y<H;y+=bh,row++)for(let x=-(row%2)*bw/2;x<W;x+=bw){const v=r()*18;g.fillStyle=`rgb(${60+v},${53+v},${45+v})`;g.fillRect(x+2,y+2,bw-4,bh-4);g.fillStyle="rgba(255,240,210,.05)";g.fillRect(x+2,y+2,bw-4,3);g.fillStyle="rgba(0,0,0,.2)";g.fillRect(x+2,y+bh-6,bw-4,4)}
for(let k=0;k<6;k++){let x=k<3?r()*W*.12:W-r()*W*.12,y=-10;g.strokeStyle="#2f4a26";g.lineWidth=2;g.beginPath();g.moveTo(x,y);for(let i=0;i<40&&y<H*.75;i++){x+=(r()-.5)*14;y+=10+r()*8;g.lineTo(x,y)}g.stroke();
x=k<3?x:x;}
for(let i=0;i<500;i++){const side=i%2,x=side?W-r()*W*.14:r()*W*.14,y=r()*H*.8*Math.sqrt(r());g.fillStyle=`rgb(${45+r()*30},${85+r()*45},${38+r()*20})`;g.beginPath();g.ellipse(x,y,3+r()*4,2+r()*2.5,r()*3,0,7);g.fill()}
const vg=g.createRadialGradient(W/2,H*.45,Math.min(W,H)*.2,W/2,H*.45,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.72)");g.fillStyle=vg;g.fillRect(0,0,W,H);
wallC={c,w:W,h:H,d:DPR};return c}
function doorLayout(){const dh=H*.78,tw=Math.min(W*.9,dh*.92),lw=tw/2,x0=(W-tw)/2,y0=H*.15;return{dh,tw,lw,x0,y0,r:lw*.3}}
let doorOpenT={1:null,4:null};
function doorOpenAmt(id=1){if(!solved(id))return 0;if(doorOpenT[id]===null)return 1;return clamp((now()-doorOpenT[id])/2500)}
function drawDoors(t){ctx.drawImage(wallCanvas(),0,0,W,H);const D=doorLayout(),{x0,y0,lw,dh,tw}=D,fw=lw*.14;
/* stone frame and lintel */
ctx.fillStyle="#6e6151";ctx.fillRect(x0-fw,y0-fw*1.6,tw+2*fw,dh+fw*1.6);ctx.fillStyle="#857563";ctx.fillRect(x0-fw,y0-fw*1.6,tw+2*fw,fw*1.2);
groove(()=>{ctx.beginPath();const n=14,yy=y0-fw*1.0,h=fw*.6;for(let i=0;i<=n;i++){const x=x0-fw*.6+(tw+fw*1.2)*i/n;ctx.lineTo(x,yy+(i%2?h:0))}},Math.max(2,fw*.1));
ctx.fillStyle="#0b0908";ctx.fillRect(x0,y0,tw,dh);
const op=doorOpenAmt(1),opR=op; /* house v3: one lock at the front, 1.1; both leaves open with it */if(op>0)drawInterior(x0,y0,lw,dh,t);if(opR>0)drawInterior(x0+lw,y0,lw,dh,t);
drawLeaf(x0,y0,lw,dh,"L",op,t);drawLeaf(x0+lw,y0,lw,dh,"R",opR,t);
ctx.fillStyle="#4a4036";ctx.fillRect(x0-fw*2,y0+dh,tw+fw*4,H-y0-dh);ctx.fillStyle="rgba(255,230,190,.12)";ctx.fillRect(x0-fw*2,y0+dh,tw+fw*4,2);
for(const[o,xs]of[[op,x0],[opR,x0+lw]]){if(o>0&&o<1){/* dust as the door swings */for(let i=0;i<14;i++){const a=(t*.7+i*.37)%1;ctx.fillStyle=`rgba(230,210,170,${.25*(1-a)})`;ctx.fillRect(xs+lw*(.1+.8*((i*.618)%1)),y0+dh*(1-a*.5),2,2)}}
if(o>=1)pulse(xs+lw*.5,y0+dh*.55,lw*.12,t)}
drawAxSpot(t);drawSwordSpot(t)}
function drawInterior(x,y,w,h,t){const g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,"#120d0a");g.addColorStop(1,"#2a1e14");ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
const vx=x+w*.5,vy=y+h*.48;ctx.strokeStyle="rgba(150,120,80,.25)";ctx.lineWidth=1;for(const[a,b]of[[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(vx+(a-vx)*.15,vy+(b-vy)*.15);ctx.stroke()}
ctx.strokeRect(vx-w*.075,vy-h*.075,w*.15,h*.15);glow(vx,vy,w*.5,.45+.08*Math.sin(t*3),[255,170,70]);for(const s of[-1,1])glow(vx+s*w*.28,vy-h*.05,w*.09,.6+.2*Math.sin(t*9+s),[255,160,60])}
function drawLeaf(x,y,w,h,side,open,t){ctx.save();ctx.translate(x,y);const th=ease(open)*1.35;if(open>0){if(side==="R"){ctx.translate(w,0);ctx.scale(Math.cos(th),1);ctx.translate(-w,0)}else ctx.scale(Math.cos(th),1)}
const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,"#4a2f1b");g.addColorStop(.5,"#6a4428");g.addColorStop(1,"#40281a");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
ctx.strokeStyle="rgba(0,0,0,.35)";ctx.lineWidth=2;for(let k=1;k<5;k++){ctx.beginPath();ctx.moveTo(w*k/5,0);ctx.lineTo(w*k/5,h);ctx.stroke()}
ctx.strokeStyle="rgba(30,15,5,.18)";ctx.lineWidth=1;for(let k=0;k<26;k++){const xx=w*((k*.383)%1);ctx.beginPath();ctx.moveTo(xx,0);ctx.bezierCurveTo(xx+6,h*.3,xx-6,h*.6,xx+3,h);ctx.stroke()}
ctx.strokeStyle="#a77a3a";ctx.lineWidth=Math.max(3,w*.03);ctx.strokeRect(w*.05,h*.03,w*.9,h*.94);
for(const yy of[.12,.84]){ctx.fillStyle="#2d2a27";ctx.fillRect(0,h*yy,w,h*.035);ctx.fillStyle="#8a8278";for(let k=0;k<6;k++){circ(w*(k+.5)/6,h*(yy+.0175),Math.max(2,w*.013));ctx.fill()}}
const cx=w/2,cy=h/2,r=w*.3;
/* (27 Nov 2026) the vines grow round the lock, never over it: the plate is drawn on top, so the proposition always shows */
vineOnLeaf(1,w,h);
if(side==="L"){if(!solved(1))glow(cx,cy,r*1.7,.3+.15*Math.sin(t*3),[255,165,50]);drawPlate(cx,cy,r);drawL1(cx,cy,r*FK,solved(1)?FULL:BLANK,false);plateLabel(1,cx,cy,r)}
else{ctx.strokeStyle="#a77a3a";ctx.lineWidth=Math.max(2,w*.02);ctx.beginPath();ctx.arc(cx,cy,r*.9,0,7);ctx.stroke();ctx.beginPath();ctx.arc(cx,cy,r*.45,0,7);ctx.stroke()}ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(side==="L"?w-3:0,0,3,h);
if(open>0){ctx.fillStyle=`rgba(0,0,0,${.55*Math.sin(th)})`;ctx.fillRect(0,0,w,h)}ctx.restore()}

/* ---------- lock plates ---------- */
function drawPlate(cx,cy,R){let g=ctx.createRadialGradient(cx-R*.3,cy-R*.35,R*.1,cx,cy,R*1.1);g.addColorStop(0,"#e8c47c");g.addColorStop(.55,"#a8742f");g.addColorStop(1,"#4a2e12");ctx.fillStyle=g;circ(cx,cy,R*1.1);ctx.fill();
g=ctx.createRadialGradient(cx-R*.25,cy-R*.3,R*.05,cx,cy,R);g.addColorStop(0,"#d9aa60");g.addColorStop(1,"#8a5a24");ctx.fillStyle=g;circ(cx,cy,R*.97);ctx.fill();
for(let k=0;k<16;k++){const a=k*Math.PI/8,x=cx+Math.cos(a)*R*1.035,y=cy+Math.sin(a)*R*1.035;ctx.fillStyle="#5b3a16";circ(x+.8,y+.8,R*.028);ctx.fill();ctx.fillStyle="#f0cf8a";circ(x,y,R*.024);ctx.fill()}
const w=Math.max(1.4,R*.012);groove(()=>{circ(cx,cy,R*.9)},w);
if(R*.1>=5){groove(()=>{circ(cx,cy,R*.665)},w*.8);return}
groove(()=>{ctx.beginPath();for(let k=0;k<48;k++){const a=k*Math.PI/24;ctx.moveTo(cx+Math.cos(a)*R*.9,cy+Math.sin(a)*R*.9);ctx.lineTo(cx+Math.cos(a)*R*(k%2?.86:.84),cy+Math.sin(a)*R*(k%2?.86:.84))}},w*.8)}

/* Proposition 1 lock. Units are plate radii, centre at 0,0. */
const L1={A:[-.225,.12],B:[.225,.12],r:.45};L1.C=[0,.12-.45*Math.sqrt(3)/2];
const NEED={A:300,B:240}; /* where circle A and circle B pass through C, in degrees */
const mkLock=()=>({cA:new Float64Array(360),cB:new Float64Array(360),dA:false,dB:false,AB:0,AC:0,BC:0,C:0,won:0,trail:[],drag:null,auto:null,tip:null});
const BLANK=mkLock(),FULL=Object.assign(mkLock(),{dA:true,dB:true,AC:1,BC:1,C:1,won:1});FULL.cA.fill(1);FULL.cB.fill(1);
let LK=mkLock();
function covRuns(cov){if(cov.every(v=>v>0))return[[0,360]];const st=cov.findIndex(v=>v===0),runs=[];let i0=-1;for(let k=1;k<=360;k++){const i=(st+k)%360,on=cov[i]>0;if(on&&i0<0)i0=k;if(!on&&i0>=0){runs.push([(st+i0)%360,k-i0]);i0=-1}}return runs}
const covered=(cov,d)=>cov[d]>0||cov[(d+359)%360]>0||cov[(d+1)%360]>0;
/* the gold shine on a freshly cut circle and the finger's trail, drawn in a few strokes: pieces are grouped by
   brightness into six steps instead of one stroke per degree or per finger move (a phone draws each stroke separately) */
const SHINE_STEPS=6;
function shineArc(cx,cy,r,cov,T,LIFE,gw,col="255,200,95"){if(S.lite)return;const D2R=Math.PI/180,bk=Array.from({length:SHINE_STEPS},()=>[]);
 for(let i=0;i<360;i++){const age=T-cov[i];if(cov[i]>1&&age<LIFE){const j=Math.min(SHINE_STEPS-1,Math.floor((1-age/LIFE)*SHINE_STEPS));const L=bk[j];if(L.length&&L[L.length-1][1]===i)L[L.length-1][1]=i+1;else L.push([i,i+1])}}
 bk.forEach((L,j)=>{if(!L.length)return;const a=(j+.5)/SHINE_STEPS;ctx.strokeStyle=`rgba(${col},${a*.9})`;ctx.lineWidth=gw*(1+a*2.2);ctx.beginPath();for(const[s0,e0]of L){ctx.moveTo(cx+r*Math.cos(s0*D2R),cy+r*Math.sin(s0*D2R));ctx.arc(cx,cy,r,s0*D2R,(e0+.2)*D2R)}ctx.stroke()})}
function drawTrail(tr,P,T,gw){if(S.lite)return;const bk=Array.from({length:SHINE_STEPS},()=>[]);for(let i=1;i<tr.length;i++){if(tr[i].brk)continue;const a=1-(T-tr[i].t)/750;bk[Math.max(0,Math.min(SHINE_STEPS-1,Math.floor(a*SHINE_STEPS)))].push([P(tr[i-1].p),P(tr[i].p)])}
 bk.forEach((L,j)=>{if(!L.length)return;const a=(j+.5)/SHINE_STEPS;ctx.strokeStyle=`rgba(255,205,110,${a*.95})`;ctx.lineWidth=1+a*gw*2.4;ctx.beginPath();for(const[p0,p1]of L){ctx.moveTo(...p0);ctx.lineTo(...p1)}ctx.stroke()})}
function drawL1(cx,cy,R,lk,live){const T=now(),P=q=>[cx+q[0]*R,cy+q[1]*R],A=P(L1.A),B=P(L1.B),C=P(L1.C),r=L1.r*R,gw=Math.max(1.6,R*.02),D2R=Math.PI/180;
groove(()=>{ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...B)},gw);
for(const[k,c]of[["cA",A],["cB",B]])for(const[s,n]of covRuns(lk[k]))groove(()=>{ctx.beginPath();ctx.arc(c[0],c[1],r,s*D2R,(s+n)*D2R)},gw);
if(lk.AC)groove(()=>{ctx.beginPath();ctx.moveTo(...A);ctx.lineTo(...C)},gw);if(lk.BC)groove(()=>{ctx.beginPath();ctx.moveTo(...B);ctx.lineTo(...C)},gw);
const dot=p=>{ctx.fillStyle="rgba(40,20,4,.85)";circ(p[0]-gw*.2,p[1]-gw*.2,gw*1.5);ctx.fill();ctx.strokeStyle="rgba(255,226,170,.5)";ctx.lineWidth=gw*.4;ctx.beginPath();ctx.arc(p[0],p[1],gw*1.5,0,Math.PI);ctx.stroke()};
dot(A);dot(B);if(lk.C)dot(C);
/* the magic: newly cut grooves shine, then fade */
ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";const LIFE=1500;
for(const[k,c]of[["cA",A],["cB",B]])shineArc(c[0],c[1],r,lk[k],T,LIFE,gw);
for(const[k,p,q]of[["AB",A,B],["AC",A,C],["BC",B,C]]){const age=T-lk[k];if(lk[k]>1&&age<LIFE){const a=1-age/LIFE;ctx.strokeStyle=`rgba(255,200,95,${a*.9})`;ctx.lineWidth=gw*(1+a*2.6);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke()}}
if(lk.C>1&&T-lk.C<1200){const a=1-(T-lk.C)/1200;glow(C[0],C[1],R*.2*(1.4-a),a,[255,230,150]);for(let i=0;i<10;i++){const an=i*.628+T*.002,d=R*.15*(1-a);ctx.fillStyle=`rgba(255,240,190,${a})`;ctx.fillRect(C[0]+Math.cos(an)*d,C[1]+Math.sin(an)*d,2,2)}}
if(lk.won>1){const age=(T-lk.won)/1000;if(age<2.4){const a=Math.sin(Math.PI*clamp(age/2.4))*.5;ctx.fillStyle=`rgba(255,200,90,${a})`;poly([A,B,C]);ctx.fill()}}
if(live){lk.trail=lk.trail.filter(q=>T-q.t<750);drawTrail(lk.trail,P,T,gw);
if((lk.drag||lk.auto)&&lk.tip){const h=P(lk.tip);glow(h[0],h[1],R*.17,.85);glow(h[0],h[1],R*.05,1,[255,250,225]);for(let i=0;i<6;i++){const an=Math.random()*6.28,d=Math.random()*R*.09;ctx.fillStyle="rgba(255,236,180,.9)";ctx.fillRect(h[0]+Math.cos(an)*d,h[1]+Math.sin(an)*d,1.6,1.6)}}}
ctx.restore();
if(live&&!lk.won&&!lk.drag&&!lk.auto){const t=T/1000,pb=R*.035;if(!lk.dA)pulse(...B,pb,t);if(!lk.dB)pulse(...A,pb,t+.5);if(lk.dA&&lk.dB){if(!lk.AC){pulse(...A,pb,t);pulse(...C,pb,t)}else if(!lk.BC){pulse(...B,pb,t);pulse(...C,pb,t)}}}}

/* ---- the lock, close up ---- */
let woodC=null;
function woodCanvas(){if(woodC&&woodC.w===W&&woodC.h===H&&woodC.d===DPR)return woodC.c;const c=document.createElement("canvas");c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);const g=c.getContext("2d");g.scale(DPR,DPR);const r=rng(9),pw=Math.max(70,W/6);
for(let x=0;x<W;x+=pw){const v=r()*16,gr=g.createLinearGradient(x,0,x+pw,0);gr.addColorStop(0,`rgb(${70+v},${45+v},${26+v})`);gr.addColorStop(.5,`rgb(${96+v},${64+v},${38+v})`);gr.addColorStop(1,`rgb(${64+v},${40+v},${24+v})`);g.fillStyle=gr;g.fillRect(x,0,pw,H);
g.strokeStyle="rgba(30,15,5,.25)";g.lineWidth=1;for(let k=0;k<9;k++){const xx=x+pw*r();g.beginPath();g.moveTo(xx,0);g.bezierCurveTo(xx+12*r(),H*.3,xx-12*r(),H*.7,xx,H);g.stroke()}g.fillStyle="rgba(0,0,0,.45)";g.fillRect(x,0,3,H)}
for(const yy of[.1,.9]){g.fillStyle="#2d2a27";g.fillRect(0,H*yy-14,W,28);g.fillStyle="#8a8278";for(let x=pw/2;x<W;x+=pw){g.beginPath();g.arc(x,H*yy,5,0,7);g.fill()}}
const vg=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.75)");g.fillStyle=vg;g.fillRect(0,0,W,H);woodC={c,w:W,h:H,d:DPR};return c}
/* the figure sits inside the lettering: FK is its size as a share of the plate */
/* on a phone (1 Dec 2026), upright or on its side, the plate already fills the short side; the proof on it is drawn wider
   (EMB_W) so the figure's letters are big enough to read, and upright its lettering is larger */
const FK=.74,portrait=()=>H>W*1.25,lockGeo=()=>{const P=Math.min(W,H)*.45,R=P*FK;return{R,P,cx:W/2,cy:H/2}},EMB_W=()=>Math.min(W,H)<600?2:1.5;
/* names and win words come from proofs.js, the same file the site reads */
const PROOF=id=>(typeof ALL!=="undefined"&&ALL.find(p=>p.id===id))||null,NAMES={};for(let i=1;i<=48;i++)NAMES[i]=(PROOF(i)||{}).t||"";
const winToast=id=>{const p=PROOF(id);if(p&&p.winTxt)setTimeout(()=>toast(p.winTxt),400)};
/* letters cut round the rim, like a coin: the number across the top, the name along the bottom, upright */
function arcText(txt,cx,cy,r,size,bottom){ctx.font=`600 ${size}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="alphabetic";const ws=[...txt].map(c=>ctx.measureText(c).width),tot=ws.reduce((a,b)=>a+b,0)/r;let acc=0;
[...txt].forEach((ch,i)=>{const a=bottom?Math.PI/2+tot/2-(acc+ws[i]/2)/r:-Math.PI/2-tot/2+(acc+ws[i]/2)/r;acc+=ws[i];ctx.save();ctx.translate(cx+r*Math.cos(a),cy+r*Math.sin(a));ctx.rotate(bottom?a-Math.PI/2:a+Math.PI/2);
ctx.fillStyle="rgba(255,232,180,.45)";ctx.fillText(ch,size*.05,size*.07);ctx.fillStyle="rgba(58,30,8,.9)";ctx.fillText(ch,0,0);ctx.restore()})}
function plateLabel(id,cx,cy,P){const big=P*(portrait()?.115:.1);if(big<5)return;arcText("1."+id,cx,cy,P*.74,big,false);
const nm=NAMES[id]||"";ctx.font=`600 ${big}px 'Josefin Sans',system-ui,sans-serif`;const w=ctx.measureText(nm).width,maxArc=P*.86*Math.PI*.92,size=Math.max(big*.4,Math.min(big*.85,big*.85*maxArc/w));if(size<4.5)return;arcText(nm,cx,cy,P*.86,size,true)}
/* the lock's backdrop (wood, glow, bronze plate, lettering) never changes while the lock is open, so it is drawn once into
   LOCKBG and copied each frame. When the plate holds a Home proof (EMB), even the copy is skipped: the canvas keeps its
   last picture and only the timer strip is repainted, which leaves the phone free to answer touches on the plate. */
let LOCKBG=null;
/* a lock's bronze plate with its lettering, as one picture (PLATEC): made ahead, while you stand in front of an amber
   door, so opening the lock is quick. Kept by the memory rules (game/draw.js) like the other pictures. */
const PLATEC={};
function plateImg(id){const{P}=lockGeo(),k=id+"|"+Math.round(P)+"|"+DPR;rTouch("PLATEC",k);if(PLATEC[k])return PLATEC[k];const e=Math.ceil(P*1.15),c=document.createElement("canvas");c.width=c.height=Math.ceil(2*e*DPR);
 const keep=ctx;ctx=c.getContext("2d");ctx.setTransform(DPR,0,0,DPR,0,0);try{drawPlate(e,e,P);plateLabel(id,e,e,P)}finally{ctx=keep}c._e=e;return PLATEC[k]=c}
function lockBg(){const k=W+"|"+H+"|"+DPR+"|"+lockId+"|"+(S.lite?1:0);if(LOCKBG&&LOCKBG.k===k)return LOCKBG;const c=document.createElement("canvas");c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);const keep=ctx;ctx=c.getContext("2d");ctx.setTransform(DPR,0,0,DPR,0,0);
try{const{P,cx,cy}=lockGeo(),pl=plateImg(lockId);ctx.drawImage(woodCanvas(),0,0,W,H);glow(cx,cy,P*1.6,.18,[255,170,60]);ctx.drawImage(pl,cx-pl._e,cy-pl._e,2*pl._e,2*pl._e)}finally{ctx=keep}return LOCKBG={k,c,shown:false}}
/* blit part of the backdrop back onto the screen (x,y,w,h in screen pixels) */
function lockBlit(b,x,y,w,h){const k=DPR,X=Math.max(0,Math.floor(x*k)),Y=Math.max(0,Math.floor(y*k)),X2=Math.min(b.c.width,Math.ceil((x+w)*k)),Y2=Math.min(b.c.height,Math.ceil((y+h)*k));if(X2<=X||Y2<=Y)return;
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(b.c,X,Y,X2-X,Y2-Y,X,Y,X2-X,Y2-Y);ctx.restore()}
/* Once the whole backdrop is on screen, a frame only repaints what can change: the plate (front-door locks). A Home
   proof on the plate (EMB) is drawn by figure.js above the canvas, so then the canvas is not touched at all. */
function lockStill(){const b=lockBg();if(fade||!b.shown){ctx.drawImage(b.c,0,0,W,H);b.shown=!fade;return!!EMB&&b.shown}
 if(EMB)return true;const{P,cx,cy}=lockGeo(),e=P*1.25;lockBlit(b,cx-e,cy-e,2*e,2*e);return false}
function drawLock(t){if(lockStill()){placeEmbed();return}const{R,P,cx,cy}=lockGeo(),T=now(),dt=Math.min(.05,(T-lastT)/1000);
if(LKF&&LKF.drag&&LKF.drag.k==="copy"&&LKF.tip){const s_=LKF.def.steps[LKF.step];if(s_&&s_.t==="copy")gcopy(LKF,LKF.drag,LKF.tip,s_,dt)}if(EMB)placeEmbed();else if(lockId===4)drawL4(cx,cy,R,LK4,true);else if(FIGS[lockId])drawFig(cx,cy,R,LKF,true);else{stepAuto(dt);drawL1(cx,cy,R,LK,true)}drawHelp(cx,cy,R)}
/* finger size (1 Dec 2026): on a touch screen a grab or snap reaches at least 30 screen pixels (Apple asks for 44-point
   targets; this is a bit more than their radius, as a fingertip covers what it aims at) */
const FINGER=matchMedia("(pointer:coarse)").matches;function FPX(px){return FINGER?Math.max(px,30):px}
function toLocal(x,y){const{R,cx,cy}=lockGeo();return[(x-cx)/R,(y-cy)/R]}
const angDeg=(c,p)=>Math.atan2(p[1]-c[1],p[0]-c[0])*180/Math.PI;
function markArc(cov,from,d){const T=now(),n=Math.ceil(Math.abs(d));for(let j=0;j<=n;j++){const g=from+d*j/Math.max(1,n),i=((Math.floor(g)%360)+360)%360;if(!cov[i])cov[i]=T}}
function lkDown(x,y){HELP=null;if(LK.won||LK.auto)return;const p=toLocal(x,y),{R}=lockGeo(),hit=Math.max(.1,FPX(28)/R);let d=null;
if(!LK.dA&&dist(p,L1.B)<hit)d={k:"A",ctr:L1.A,cov:LK.cA};else if(!LK.dB&&dist(p,L1.A)<hit)d={k:"B",ctr:L1.B,cov:LK.cB};
else if(LK.C){for(const n of["A","B","C"])if(dist(p,L1[n])<hit){d={k:"line",from:n};break}}
if(!d)return;if(d.ctr){d.prev=angDeg(d.ctr,p);d.dir=0;const a=d.prev*Math.PI/180;LK.tip=[d.ctr[0]+Math.cos(a)*L1.r,d.ctr[1]+Math.sin(a)*L1.r]}else LK.tip=L1[d.from].slice();
LK.drag=d;LK.trail.push({p:LK.tip.slice(),t:now(),brk:true})}
function lkMove(x,y){const d=LK.drag;if(!d)return;const p=toLocal(x,y);
if(d.ctr){const a=angDeg(d.ctr,p);let dl=a-d.prev;while(dl>180)dl-=360;while(dl<-180)dl+=360;if(Math.abs(dl)>60)return;markArc(d.cov,d.prev,dl);d.prev=a;if(dl)d.dir=Math.sign(dl);
const r=a*Math.PI/180;LK.tip=[d.ctr[0]+Math.cos(r)*L1.r,d.ctr[1]+Math.sin(r)*L1.r];if(Math.random()<.25)sfxTick()}else LK.tip=p;LK.trail.push({p:LK.tip.slice(),t:now()})}
function lkUp(x,y){const d=LK.drag;if(!d)return;LK.drag=null;const p=toLocal(x,y),{R}=lockGeo(),hit=Math.max(.1,FPX(28)/R);
if(d.ctr){if(covered(d.cov,NEED[d.k]))LK.auto={k:d.k,ctr:d.ctr,cov:d.cov,ang:d.prev,dir:d.dir||-1};return}
let to=null;for(const n of["A","B","C"])if(n!==d.from&&dist(p,L1[n])<hit)to=n;if(!to)return;const key=[d.from,to].sort().join("");
if((key==="AC"||key==="BC")&&!LK[key]){LK[key]=now();sfxChime(false);if(LK.AC&&LK.BC)win1()}}
function stepAuto(dt){const a=LK.auto;if(!a)return;const step=560*dt*a.dir;markArc(a.cov,a.ang,step);a.ang+=step;const r=a.ang*Math.PI/180;LK.tip=[a.ctr[0]+Math.cos(r)*L1.r,a.ctr[1]+Math.sin(r)*L1.r];LK.trail.push({p:LK.tip.slice(),t:now()});
if(a.cov.every(v=>v>0)){LK.auto=null;LK[a.k==="A"?"dA":"dB"]=true;sfxChime(false);if(LK.dA&&LK.dB&&!LK.C){LK.C=now();setTimeout(()=>sfxChime(true),150)}}}
function win1(){const T=now();LK.won=T;winToast(1);LK.AB=T;LK.AC=T;LK.BC=T;setTimeout(()=>sfxChime(true),250);
const first=!solved(1);if(first){S.solved.push(1);lockFrag(1);save()}setTimeout(()=>{sfxUnlock();if(!first)return fadeTo(lockFrom,900);if(lockFrom!=="doors")return throughLock(1);doorOpenT[1]=null;fadeTo("doors",900,()=>{doorOpenT[1]=now()+700;setTimeout(()=>{if(scene==="doors"&&!fade){hallStack=[];enterHall(1)}},3500)})},1900)}

/* Proposition 4 lock. Two triangles: two sides and the angle between them are equal.
   Lay each equal side on its partner, then the angle, then slide one triangle onto the other.
   Equal sides are marked the old way, with cut ticks (one tick, two ticks); equal angles with a cut arc. */
const L4=(()=>{const A=[-.7,.22],B=[-.25,.22],C=[-.448,-.228],D=[.2,.3],th=-.663,rt=q=>{const x=q[0]-A[0],y=q[1]-A[1];return[D[0]+x*Math.cos(th)-y*Math.sin(th),D[1]+x*Math.sin(th)+y*Math.cos(th)]};return{A,B,C,D,E:rt(B),F:rt(C)}})();
const PART={A:"D",B:"E",C:"F",D:"A",E:"B",F:"C"},ARMS={A:["B","C"],D:["E","F"]},L4SIDE={AC:[["A","C"],["D","F"]],AB:[["A","B"],["D","E"]]};
const mkLock4=()=>({AC:0,AB:0,ang:0,BC:0,won:0,drag:null,ghost:null,anim:null,trail:[],tip:null});
const BLANK4=mkLock4(),FULL4=Object.assign(mkLock4(),{AC:1,AB:1,ang:1,BC:1,won:1});
let LK4=mkLock4(),lockId=1;
const l4Next=lk=>!lk.AC?"AC":!lk.AB?"AB":!lk.ang?"A":lk.won?null:lk.BC?"slide":null;
const ang2=(c,p)=>Math.atan2(p[1]-c[1],p[0]-c[0]),wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const rot2=(p,c,a)=>{const x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*Math.cos(a)-y*Math.sin(a),c[1]+x*Math.sin(a)+y*Math.cos(a)]};
const segD=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],t=clamp(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1]));return dist(p,[a[0]+t*d[0],a[1]+t*d[1]])};
const wedgeOf=v=>({t:"a",V:L4[v].slice(),a1:ang2(L4[v],L4[ARMS[v][0]]),a2:ang2(L4[v],L4[ARMS[v][1]])});
function drawL4(cx,cy,R,lk,live){const T=now(),P=q=>[cx+q[0]*R,cy+q[1]*R],Q=n=>P(L4[n]),gw=Math.max(1.6,R*.02),LIFE=1500;
if(live&&lk.anim){const a=lk.anim,u=ease(clamp((T-a.t0)/a.dur)),g=lk.ghost;if(g.t==="s"){g.p=[lerp(a.f.p[0],a.to.p[0],u),lerp(a.f.p[1],a.to.p[1],u)];g.q=[lerp(a.f.q[0],a.to.q[0],u),lerp(a.f.q[1],a.to.q[1],u)]}
else{g.V=[lerp(a.f.V[0],a.to.V[0],u),lerp(a.f.V[1],a.to.V[1],u)];g.a1=a.f.a1+wrapA(a.to.a1-a.f.a1)*u;g.a2=a.f.a2+wrapA(a.to.a2-a.f.a2)*u}if(u>=1){lk.anim=null;a.done()}}
const lines=[["AB","A","B"],["AC","A","C"],["DE","D","E"],["DF","D","F"]];if(lk.BC)lines.push(["BC","B","C"],["EF","E","F"]);
for(const[,a,b]of lines)groove(()=>{ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b))},gw);
const ticks=(a,b,n)=>()=>{const p=Q(a),q=Q(b),m=[(p[0]+q[0])/2,(p[1]+q[1])/2],L=dist(p,q),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],h=R*.04,sp=R*.032;ctx.beginPath();for(let i=0;i<n;i++){const o=(i-(n-1)/2)*sp,c=[m[0]+u[0]*o,m[1]+u[1]*o];ctx.moveTo(c[0]+u[1]*h,c[1]-u[0]*h);ctx.lineTo(c[0]-u[1]*h,c[1]+u[0]*h)}};
const arcAt=v=>()=>{const V=Q(v),a1=ang2(L4[v],L4[ARMS[v][0]]),d=wrapA(ang2(L4[v],L4[ARMS[v][1]])-a1);ctx.beginPath();ctx.arc(V[0],V[1],R*.11,a1,a1+d,d<0)};
const marks=[];if(lk.AC)marks.push(["AC",ticks("A","C",1)],["AC",ticks("D","F",1)]);if(lk.AB)marks.push(["AB",ticks("A","B",2)],["AB",ticks("D","E",2)]);if(lk.ang)marks.push(["ang",arcAt("A")],["ang",arcAt("D")]);
for(const[,f]of marks)groove(f,gw*.8);
for(const n of["A","B","C","D","E","F"]){const p=Q(n);ctx.fillStyle="rgba(40,20,4,.85)";circ(p[0]-gw*.2,p[1]-gw*.2,gw*1.3);ctx.fill()}
/* the magic: what was just cut shines, then fades */
ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
const shine=(k,f,w)=>{const age=T-lk[k];if(lk[k]>1&&age<LIFE){const a=1-age/LIFE,c=k==="AC"?EQC[0]:k==="AB"?EQC[1]:k==="ang"?EQC[2]:"255,200,95";ctx.strokeStyle=`rgba(${c},${a*.9})`;ctx.lineWidth=w*(1+a*2.4);f();ctx.stroke()}};
for(const[k,f]of marks)shine(k,f,gw*.8);if(lk.BC)for(const[a,b]of[["B","C"],["E","F"]])shine("BC",()=>{ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b))},gw);
if(lk.won>1){const age=(T-lk.won)/1000;if(age<2.4){const a=Math.sin(Math.PI*clamp(age/2.4))*.5;ctx.fillStyle=`rgba(255,200,90,${a})`;for(const t of["ABC","DEF"]){poly(t.split("").map(Q));ctx.fill()}}}
if(live){const g=lk.ghost;if(g&&g.t==="s"){ctx.strokeStyle="rgba(255,205,110,.5)";ctx.lineWidth=gw*1.8;ctx.beginPath();ctx.moveTo(...P(g.p));ctx.lineTo(...P(g.q));ctx.stroke()}
else if(g&&g.t==="a"){const V=P(g.V),d=wrapA(g.a2-g.a1);ctx.fillStyle="rgba(255,200,90,.32)";ctx.beginPath();ctx.moveTo(...V);ctx.arc(V[0],V[1],R*.16,g.a1,g.a1+d,d<0);ctx.closePath();ctx.fill()}
else if(g&&g.t==="t"){const q=Object.values(g.pts).map(P);ctx.fillStyle="rgba(255,200,90,.16)";poly(q);ctx.fill();ctx.strokeStyle="rgba(255,210,120,.55)";ctx.lineWidth=gw*1.2;poly(q);ctx.stroke()}
lk.trail=lk.trail.filter(q=>T-q.t<750);drawTrail(lk.trail,P,T,gw);
if(lk.drag&&lk.tip){const h=P(lk.tip);glow(h[0],h[1],R*.17,.85);glow(h[0],h[1],R*.05,1,[255,250,225])}}
ctx.restore();
/* what to touch next pulses */
if(live&&!lk.drag&&!lk.anim){const t=T/1000,pb=R*.035,st=l4Next(lk),mid=(a,b)=>{const p=Q(a),q=Q(b);return[(p[0]+q[0])/2,(p[1]+q[1])/2]};
if(st==="AC"||st==="AB")L4SIDE[st].forEach(([a,b],i)=>pulse(...mid(a,b),pb,t+i*.5));
else if(st==="A"){pulse(...Q("A"),pb,t);pulse(...Q("D"),pb,t+.5)}
else if(st==="slide"){const g=lk.ghost,ps=g?Object.values(g.pts):["A","B","C"].map(n=>L4[n]),c=[(ps[0][0]+ps[1][0]+ps[2][0])/3,(ps[0][1]+ps[1][1]+ps[2][1])/3];pulse(...P(c),pb,t);if(g&&g.pivot)pulse(...P(g.pts[g.pivot]),pb,t+.5)}}}
function l4Down(x,y){HELP=null;const lk=LK4;if(lk.won||lk.anim)return;const p=toLocal(x,y),{R}=lockGeo(),hit=Math.max(.08,FPX(24)/R),st=l4Next(lk);let d=null;
if(st==="AC"||st==="AB"){for(const[i,j]of[[0,1],[1,0]]){const[a,b]=L4SIDE[st][i];if(segD(p,L4[a],L4[b])<hit){d={k:st,tgt:L4SIDE[st][j],start:p,base:[L4[a].slice(),L4[b].slice()]};lk.ghost={t:"s",p:L4[a].slice(),q:L4[b].slice()};break}}}
else if(st==="A"){for(const[v,w]of[["A","D"],["D","A"]])if(dist(p,L4[v])<hit*1.6){lk.ghost=wedgeOf(v);d={k:"A",tgt:w,start:p,V0:L4[v].slice()};break}}
else if(st==="slide"){const g=lk.ghost;if(g&&inPoly(p,Object.values(g.pts)))d={k:"slide",last:p};
else for(const tri of["ABC","DEF"]){const ks=tri.split("");if(inPoly(p,ks.map(k=>L4[k]))){lk.ghost={t:"t",pts:Object.fromEntries(ks.map(k=>[k,L4[k].slice()])),pivot:null};d={k:"slide",last:p};break}}}
if(!d)return;lk.drag=d;lk.tip=p.slice();lk.trail.push({p:p.slice(),t:now(),brk:true})}
function l4Move(x,y){const lk=LK4,d=lk.drag;if(!d)return;const p=toLocal(x,y),g=lk.ghost;lk.tip=p.slice();lk.trail.push({p:p.slice(),t:now()});
if(d.k==="AC"||d.k==="AB"){const o=[p[0]-d.start[0],p[1]-d.start[1]];g.p=[d.base[0][0]+o[0],d.base[0][1]+o[1]];g.q=[d.base[1][0]+o[0],d.base[1][1]+o[1]];return}
if(d.k==="A"){g.V=[d.V0[0]+p[0]-d.start[0],d.V0[1]+p[1]-d.start[1]];return}
const ks=Object.keys(g.pts);
if(!g.pivot){const dl=[p[0]-d.last[0],p[1]-d.last[1]];for(const k of ks){g.pts[k][0]+=dl[0];g.pts[k][1]+=dl[1]}let best=null,bd=1e9;for(const k of ks){const dd=dist(g.pts[k],L4[PART[k]]);if(dd<bd){bd=dd;best=k}}
if(bd<.07){const t=L4[PART[best]],sh=[t[0]-g.pts[best][0],t[1]-g.pts[best][1]];for(const k of ks){g.pts[k][0]+=sh[0];g.pts[k][1]+=sh[1]}g.pivot=best;sfxTick()}}
else{const c=g.pts[g.pivot],da=wrapA(ang2(c,p)-ang2(c,d.last));if(dist(p,c)>.06)for(const k of ks)if(k!==g.pivot)g.pts[k]=rot2(g.pts[k],c,da);if(Math.random()<.15)sfxTick();
for(const k of ks){if(k===g.pivot||dist(g.pts[k],L4[PART[k]])>.05)continue;const th=wrapA(ang2(c,L4[PART[k]])-ang2(c,g.pts[k]));for(const j of ks)if(j!==g.pivot)g.pts[j]=rot2(g.pts[j],c,th);lk.drag=null;win4();break}}
d.last=p}
function l4Up(x,y){const lk=LK4,d=lk.drag;if(!d)return;lk.drag=null;const g=lk.ghost;if(d.k==="slide")return;
const snap=(to,dur,done)=>{lk.anim={f:JSON.parse(JSON.stringify(g)),to,t0:now(),dur,done}};
if(d.k==="AC"||d.k==="AB"){const T=d.tgt.map(n=>L4[n]),m=[(g.p[0]+g.q[0])/2,(g.p[1]+g.q[1])/2],mt=[(T[0][0]+T[1][0])/2,(T[0][1]+T[1][1])/2];
if(dist(m,mt)<.16)snap({p:T[0],q:T[1]},280,()=>{lk[d.k]=now();lk.ghost=null;sfxChime(false)});else lk.ghost=null;return}
const T=wedgeOf(d.tgt);if(dist(g.V,T.V)<.16)snap(T,320,()=>{lk.ang=now();lk.ghost=null;sfxChime(false);setTimeout(()=>{lk.BC=now();sfxChime(true)},450)});else lk.ghost=null}
function win4(){const T=now();LK4.won=T;winToast(4);LK4.ghost=null;setTimeout(()=>sfxChime(true),200);
const first=!solved(4);if(first){S.solved.push(4);lockFrag(4);save()}setTimeout(()=>{sfxUnlock();if(!first)return fadeTo(lockFrom,900);if(lockFrom!=="doors")return throughLock(4);doorOpenT[4]=null;fadeTo("doors",900,()=>{doorOpenT[4]=now()+700;setTimeout(()=>{if(scene==="doors"&&!fade){hallStack=[];enterHall(4)}},3500)})},1900)}
/* the help hand: a pale blue ghost finger plays the next move twice (figure units) */
let HELP=null;
const arcPts=(c,p,deg,n=24)=>{const r=dist(c,p),a0=ang2(c,p);return Array.from({length:n+1},(_,i)=>{const a=a0+deg*Math.PI/180*i/n;return[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]})};
const midP=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],cenP=ps=>[ps.reduce((s,p)=>s+p[0],0)/ps.length,ps.reduce((s,p)=>s+p[1],0)/ps.length];
function helpPath(){if(lockId===1){const L=LK;if(!L.dA)return arcPts(L1.A,L1.B,-70);if(!L.dB)return arcPts(L1.B,L1.A,70);return[L1[L.AC?"B":"A"],L1.C]}
if(lockId===4){const st=l4Next(LK4);if(st==="AC"||st==="AB"){const[[a,b],[c,d]]=L4SIDE[st];return[midP(L4[a],L4[b]),midP(L4[c],L4[d])]}if(st==="A")return[L4.A,L4.D];
const g=cenP(["A","B","C"].map(n=>L4[n])),o=[L4.D[0]-L4.A[0],L4.D[1]-L4.A[1]],g2=[g[0]+o[0],g[1]+o[1]];return[g,g2,...arcPts(L4.D,g2,wrapA(ang2(L4.D,L4.E)-ang2(L4.A,L4.B))*180/Math.PI)]}
const lk=LKF;if(!lk)return[];const st=lk.def.steps[lk.step],pt=lk.pts;if(!st)return[];
switch(st.t){case"line":return[pt[st.a],pt[st.b]];case"tri":return[cenP(st.p.map(n=>pt[n]))];case"short":return[st.show.length?pt[st.show[0]]:midP(pt[st.lines[0][0]],pt[st.lines[0][1]])];
case"tap":return[st.at?pt[st.n]:midP(pt[st.on[0]],pt[st.on[1]])];case"ext":return[pt[st.e],pt[st.to]];
case"circ":{const c=pt[st.c],ds=st.show.map(n=>wrapA(ang2(c,pt[n])-ang2(c,pt[st.p]))*180/Math.PI),lo=Math.min(0,...ds),hi=Math.max(0,...ds);if(lo<0&&hi>0){const a=arcPts(c,pt[st.p],lo-6);return a.concat(arcPts(c,a[a.length-1],hi-lo+12).slice(1))}return arcPts(c,pt[st.p],(hi||lo)+(hi?8:-8))}
case"copy":{const m=midP(pt[st.src[0]],pt[st.src[1]]),o=[pt[st.to[0]][0]-pt[st.src[0]][0],pt[st.to[0]][1]-pt[st.src[0]][1]];return[m,[m[0]+o[0],m[1]+o[1]]]}
case"swing":{const sw=lk.sw||{stage:0,piv:st.piv,to:st.to,base:st.seg.map(n=>pt[n])},pv=pt[sw.piv],g=midP(sw.base[0],sw.base[1]),th=wrapA(ang2(pv,pt[sw.to[1]])-ang2(pv,sw.base[1]))*180/Math.PI;let path=arcPts(pv,g,th);
if(st.then&&sw.stage===0){const pv2=pt[st.then.piv],th2=wrapA(ang2(pv2,pt[st.then.to[1]])-ang2(pv2,pt[st.to[1]]))*180/Math.PI;path=path.concat(arcPts(pv2,path[path.length-1],th2).slice(1))}return path}
case"spin":{const V=pt[st.v[0]],w=wedgeAt(lk,st.v),m=w.a1+wrapA(w.a2-w.a1)/2,s0=[V[0]+.25*Math.cos(m),V[1]+.25*Math.sin(m)];return arcPts(V,s0,wrapA(ang2(V,pt[st.to[1]])-ang2(V,pt[st.v[1]]))*180/Math.PI)}
case"turn":{const c=pt[st.piv],g=cenP(st.tri.map(n=>pt[n]));return arcPts(c,g,wrapA(ang2(c,pt[st.to[0]])-ang2(c,pt[st.tri[0]]))*180/Math.PI)}
case"pretend":return[pt[st.n],pt[st.to]];case"flip":return[pt[st.from],pt[st.to]];case"amatch":return[pt[st.v[0]],pt[st.to[0]]];
case"slide":{const a=st.tri.map(n=>pt[n]),b=st.to.map(n=>pt[n]),g=cenP(a),o=[b[0][0]-a[0][0],b[0][1]-a[0][1]],g2=[g[0]+o[0],g[1]+o[1]];return[g,g2,...arcPts(b[0],g2,wrapA(ang2(b[0],b[1])-ang2(a[0],a[1]))*180/Math.PI)]}}return[]}
function drawHelp(cx,cy,R){const h=HELP;if(!h||!h.path.length)return;const T=now(),dur=1900,k=(T-h.t0)/dur;if(k>=2.3){HELP=null;return}const P=q=>[cx+q[0]*R,cy+q[1]*R],pts=h.path.map(P),u=clamp((k%1)*1.25);
ctx.save();ctx.globalCompositeOperation="lighter";
if(pts.length===1){const a=1-u;ctx.strokeStyle=`rgba(150,205,255,${a})`;ctx.lineWidth=3;circ(pts[0][0],pts[0][1],R*.05+R*.15*u);ctx.stroke();glow(pts[0][0],pts[0][1],R*.12,.8*(1-u*.5),[150,205,255]);ctx.restore();return}
const L=[0];for(let i=1;i<pts.length;i++)L.push(L[i-1]+dist(pts[i-1],pts[i]));const tot=L[L.length-1],at=ease(u)*tot;let i=1;while(i<pts.length-1&&L[i]<at)i++;const f=clamp((at-L[i-1])/((L[i]-L[i-1])||1)),q=[lerp(pts[i-1][0],pts[i][0],f),lerp(pts[i-1][1],pts[i][1],f)];
ctx.setLineDash([5,7]);ctx.strokeStyle="rgba(150,205,255,.45)";ctx.lineWidth=2;ctx.beginPath();pts.forEach((p,j)=>j?ctx.lineTo(...p):ctx.moveTo(...p));ctx.stroke();ctx.setLineDash([]);
glow(q[0],q[1],R*.16,.85,[150,205,255]);glow(q[0],q[1],R*.045,1,[235,245,255]);ctx.restore()}
/* ---------- the Home site's proofs on a lock plate ----------
   Locks other than 1 and 4 show the same proof as the Home site, run by the shared engine (figure.js, figure.css).
   It is loaded the first time such a lock opens and draws straight onto the plate: no second copy of the site. */
let EMB=null,FIGP=null;const capE=document.getElementById("cap");
const homeLock=id=>id!==1&&id!==4&&!!PROOF(id)&&PROOF(id).kind!=="read";
function needFig(){if(window.EuclidFigure)return Promise.resolve();if(FIGP)return FIGP;const add=(tag,at)=>new Promise((res,rej)=>{const e=document.createElement(tag);Object.assign(e,at);e.onload=res;e.onerror=rej;document.head.appendChild(e)});
 FIGP=Promise.all([add("link",{rel:"stylesheet",href:`figure.css?v=${BUILD}`}),add("script",{src:`figure.js?v=${BUILD}`})]).catch(e=>{FIGP=null;throw e});return FIGP}
/* (8 Dec 2026) the steps stay beside the figure: a bronze side card inside the plate (the plate's own colours) with the
   current instruction, the last correction and the step checklist, ticking as steps are done. An arrow on its left folds
   it away (S.sideOff); folded, the old caption line shows instead. It is redrawn on every move, so it can be reread
   at any time without leaving the figure. */
function placeEmbed(){if(!EMB)return;const{P,cx,cy}=lockGeo(),open=!S.sideOff;let w=P*EMB_W(),h=w*420/640,pw=open?Math.max(150,w*.42):26;const tot=w+pw;if(tot>W-16){const s=(W-16)/tot;w*=s;h*=s;pw=open?pw*s:26}
 const L=cx-(w+pw)/2,k=`${L},${cy-h/2},${w},${h},${pw}`;if(EMB.k===k)return;EMB.k=k;Object.assign(EMB.box.style,{left:L+"px",top:cy-h/2+"px",width:w+pw+"px",height:h+"px"});
 const st=EMB.box.querySelector("#stage");if(st)Object.assign(st.style,{width:w+"px",height:h+"px",flex:"none"});if(EMB.side)EMB.side.style.width=pw+"px"}
function sideMake(){if(!EMB||!EMB.box)return;const a=document.createElement("aside");a.className="lockside";a.innerHTML=`<button class="lsx" aria-label="Hide or show the steps"></button><div class="lsb"><div class="lsn"></div><div class="lss"></div><button class="btn hold lsh">Hold: show me the next step</button><ol class="lsl"></ol></div>`;EMB.box.appendChild(a);EMB.side=a;holdBtn(a.querySelector(".lsh"),()=>{if(EMB&&EMB.fig)EMB.fig.step()});
 a.querySelector(".lsx").onclick=e=>{e.stopPropagation();S.sideOff=!S.sideOff;save();EMB.k=null;placeEmbed();sideDraw()};EMB.box.style.display="flex";EMB.k=null;placeEmbed();sideDraw()}
function sideDraw(){if(!EMB||!EMB.side)return;const a=EMB.side,open=!S.sideOff,f=EMB.fig;{const hb=a.querySelector(".lsh");if(hb)hb.style.display=f&&f.P&&f.P.kind==="play"?"":"none"}a.classList.toggle("off",!open);a.querySelector(".lsx").textContent=open?"▶":"◀";
 const say=EMB.say||"",prg=EMB.prg||"";a.querySelector(".lsn").textContent=prg;a.querySelector(".lss").textContent=say&&say!==prg?say:"";
 let st=[];try{st=(f&&f.P&&f.P.steps||[]).map(s=>[s[0],!!s[1](f.W)])}catch(e){}a.querySelector(".lsl").innerHTML=st.map(([t,d])=>`<li class="${d?"on":""}"><span>${d?"✔":"☐"}</span>${t}</li>`).join("");
 const t=say||prg;capE.textContent=open?"":t;capE.style.display=!open&&t?"block":"none"}
function showEmbed(id){hideEmbed();const box=document.createElement("div");box.className="plate fixed";document.body.appendChild(box);EMB={id,box,fig:null};placeEmbed();capE.textContent="";capE.style.display="none";
 needFig().then(()=>{if(EMB&&EMB.box===box){EMB.fig=EuclidFigure.mount(box,{lock:id,onEvent:m=>plateEvent(id,m),ghost:!!(S.worn&&S.worn.hat==="crown-elements")});box.classList.toggle("lite",!!S.lite);sideMake();
  /* a readied Signet Ring (2 Dec 2026) solves the next lock opened */if(S.ready&&S.ready.ring){S.ready.ring=0;save();setTimeout(()=>{toast("The Signet Ring turns: the lock works itself.");if(EMB&&EMB.fig)EMB.fig.solve()},900)}}},()=>toast("The lock could not load. Check your connection and try again."))}
function hideEmbed(){if(EMB){if(EMB.fig)EMB.fig.destroy();EMB.box.remove()}EMB=null;capE.style.display="none"}
function plateEvent(id,m){if(!EMB||EMB.id!==id)return;if(m.step){if(!EMB.won)buzz(false);setTimeout(sideDraw,0);return}
if(m.won){if(EMB.won)return;EMB.won=1;const first=!solved(id);if(first){S.solved.push(id);lockFrag(id);save()}sfxChime(true);setTimeout(()=>{sfxUnlock();if(first)throughLock(id);else fadeTo(lockFrom,900)},1400);return}
EMB.say=(m.say||"").trim();EMB.prg=(m.prg||"").trim();if(EMB.side)return sideDraw();const t=EMB.say||EMB.prg;if(capE.textContent!==t)capE.textContent=t;const dp=t?"block":"none";if(capE.style.display!==dp)capE.style.display=dp}
function openLock(id){if(!lockGate(id))return;if(S.ready&&S.ready.ring&&(id===1||id===4)&&!solved(id)){S.ready.ring=0;save();setTimeout(()=>{toast("The Signet Ring turns: the lock works itself.");try{id===1?(LK.AC=LK.BC=now(),win1()):win4()}catch(e){}},1600)}if(homeLock(id)){lockId=id;lockFrom=scene;LKF=null;fadeTo("lock",700,()=>showEmbed(id));return}lockId=id;lockFrom=scene;if(id===4)LK4=mkLock4();else if(FIGS[id])LKF=mkFig(id);else LK=mkLock();fadeTo("lock",700)}
/* ---------- a general lock: a figure cut step by step ----------
   A lock is points (plate units, centre 0,0, radius 1), the given figure, and steps:
   line    drag one point to another                              {t:"line",a,b}
   tri     tap the faint triangle: Prop 1's short version          {t:"tri",p:[a,b,new]}
   short   tap faint lines or a glowing spot: an earlier lock done in one tap (Props 9, 10) {t:"short",lines,show}
   ext     pull a line on past its end                             {t:"ext",o,e,to,show}
   tap     tap a line to put a point on it (at:1 taps a glowing spot)  {t:"tap",on:[a,b],n}
   circ    sweep a point round a centre; the light finishes the circle once the arc passes what it needs
           (arc:true keeps just the arc swept, for circles too big for the plate) {t:"circ",c,p,show,arc}
   copy    carry a line onto a point: Prop 2's short version       {t:"copy",src:[a,b],to:[a,b]}
   swing   swing a line round a pivot onto another line            {t:"swing",seg,piv,to,then}
   pretend drag a point to a wrong spot, to test an idea           {t:"pretend",n,to,lines}  (about:X swings it round X)
   flip    drag one corner onto another: the triangle turns over   {t:"flip",tri,from,to}
   amatch  drag an angle onto another angle                        {t:"amatch",v:[vertex,arm,arm],to:[...]}
   slide   slide one triangle onto another until it fits           {t:"slide",tri,to}
           (oneway:1 only the first moves; lines and show draw what it leaves behind where it lands)
   spin    turn a shaded angle about its own corner onto another   {t:"spin",v:[vertex,arm,arm],to:[...]}
   turn    turn a triangle about a point until it lands on another {t:"turn",tri,piv,to}
   (amatch with rot:x drops the angle in turned by x, or mirror:true turned over, inside a bigger one, to show it is smaller;
    swing with keep:1 leaves the moved line showing, to show it falls short)
   Steps can cut ticks (mark:[[a,b,n]], same number of ticks = equal lines) and arcs
   (arcs:[[v,a,b,n]], same number of arcs = equal angles). collapse:{n,to,merge} ends a proof by
   contradiction: the pretend point slides home and the made-up point merges into it (keep: tick marks that stay). fail:true
   on an amatch means the angles cannot really match: the lock rattles, then collapses. */
const FIGS={};
/* equal marks shine in their own colours, not gold: one tick, two ticks, three... */
const EQC=["120,215,255","255,140,195","150,240,160","205,170,255"];
const U_=(p,q)=>{const L=dist(p,q);return[(q[0]-p[0])/L,(q[1]-p[1])/L]},X_=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k];
/* The game no longer keeps its own copies of Props 2–48: their locks show the Home page's proof (proofs.js) on the plate. */
const lkey=(a,b)=>[a,b].sort().join("|");
function mkFig(id){const def=FIGS[id],g=def.given,lk={id,def,pts:JSON.parse(JSON.stringify(def.pts)),step:0,lines:{},circs:[],vis:new Set(g.pts),marks:[],won:0,drag:null,ghost:null,anim:null,auto:null,trail:[],tip:null,sw:null,ext:null,mv:null};
for(const[a,b]of g.lines)lk.lines[lkey(a,b)]=1;for(const[a,b,n]of g.ticks||[])lk.marks.push({a,b,n,t:1});for(const[v,a,b,n]of g.arcs||[])lk.marks.push({v,a,b,n,t:1});return lk}
function figCirc(lk,c,p){let o=lk.circs.find(x=>x.c===c&&x.p===p);if(!o){o={c,p,r:dist(lk.pts[c],lk.pts[p]),cov:new Float64Array(360)};lk.circs.push(o)}return o}
const needDeg=(c,q)=>((Math.floor(angDeg(c,q))%360)+360)%360;
function applyStep(lk,st,T){const L=(a,b)=>lk.lines[lkey(a,b)]=T,pt=lk.pts;
if(st.t==="line")L(st.a,st.b);else if(st.t==="tri"){L(st.p[0],st.p[2]);L(st.p[1],st.p[2]);lk.vis.add(st.p[2])}else if(st.t==="ext"){L(st.e,st.to);if(st.show)lk.vis.add(st.to)}
else if(st.t==="tap")lk.vis.add(st.n);
else if(st.t==="short"){for(const[a,b]of st.lines)L(a,b);st.show.forEach(n=>lk.vis.add(n))}
else if(st.t==="circ"){const o=figCirc(lk,st.c,st.p);if(st.arc){if(T===1){const a=needDeg(pt[st.c],pt[st.p]),b=needDeg(pt[st.c],pt[st.show[0]]);let d=b-a;while(d>180)d-=360;while(d<-180)d+=360;markArc(o.cov,a,d);for(let i=0;i<360;i++)if(o.cov[i])o.cov[i]=1}}else for(let i=0;i<360;i++)if(!o.cov[i])o.cov[i]=T;st.show.forEach(n=>lk.vis.add(n))}
else if(st.t==="copy"){L(...st.to);lk.vis.add(st.to[1])}
else if(st.t==="pretend"){pt[st.n]=pt[st.to].slice();lk.vis.add(st.n);for(const[a,b]of st.lines||[])L(a,b)}
else if(st.t==="slide"){for(const[a,b]of st.lines||[])L(a,b);(st.show||[]).forEach(n=>lk.vis.add(n))}
for(const[a,b,n]of st.mark||[])lk.marks.push({a,b,n,t:T});for(const[v,a,b,n]of st.arcs||[])lk.marks.push({v,a,b,n,t:T});
if(st.collapse){const c=st.collapse;pt[c.n]=pt[c.to].slice();for(const k of c.drop||[])delete lk.lines[k];for(const n of c.hide||[]){lk.vis.delete(n);lk.marks=lk.marks.filter(m=>![m.v,m.a,m.b].includes(n))}if(c.unmark)lk.marks=lk.marks.filter(m=>m.v||!c.unmark.includes(lkey(m.a,m.b)));if(c.merge){pt[c.merge]=pt[c.to].slice();lk.marks=lk.marks.filter(m=>m.v?![m.v,m.a,m.b].includes(c.merge):(m.a!==c.merge&&m.b!==c.merge)||(c.keep||[]).includes(lkey(m.a,m.b)));if(T===1)lk.vis.delete(c.merge);else lk.hide=c.merge}}}
const FIGB={},FIGF={};for(const id in FIGS){FIGB[id]=mkFig(id);const f=mkFig(id);FIGS[id].steps.forEach(st=>applyStep(f,st,1));f.step=FIGS[id].steps.length;f.won=1;FIGF[id]=f}
let LKF=null;
/* matching two equal lines: touch an end to an end, the line swivels on, and the longer it lies close the harder it pulls */
function gcopy(lk,d,p,st,dt){const pt=lk.pts,T=[pt[st.to[0]],pt[st.to[1]]],o=[p[0]-d.start[0],p[1]-d.start[1]],E=[[d.base[0][0]+o[0],d.base[0][1]+o[1]],[d.base[1][0]+o[0],d.base[1][1]+o[1]]],Ln=dist(d.base[0],d.base[1]);
if(d.piv){const rr=dist(T[d.piv[1]],p);if(rr<Math.min(.3*d.r0,.06)||rr>d.r0+.3){d.piv=null;d.mg=0;d.a=undefined;d.near=false}}
if(!d.piv)for(const gi of[0,1])for(const ti of[0,1])if(!d.piv&&dist(E[gi],T[ti])<.1){d.piv=[gi,ti];d.r0=dist(E[gi],p);d.aoff=wrapA(ang2(E[gi],E[1-gi])-ang2(E[gi],p))}
if(!d.piv){lk.ghost={p:E[0],q:E[1]};d.mg=0;return}
const[gi,ti]=d.piv,V=T[ti],tg=ang2(V,T[1-ti]);let a=dist(V,p)>.03?ang2(V,p)+d.aoff:(d.a!==undefined?d.a:ang2(E[gi],E[1-gi]));const df=wrapA(tg-a);
d.mg=Math.abs(df)<.55?Math.min(1,(d.mg||0)+dt/.65):Math.max(0,(d.mg||0)-dt/.25);const e=d.mg*d.mg*(3-2*d.mg);a+=df*e;d.a=a;d.near=Math.abs(wrapA(tg-a))<.3;
const O=[V[0]+Ln*Math.cos(a),V[1]+Ln*Math.sin(a)];lk.ghost=gi===0?{p:V.slice(),q:O}:{p:O,q:V.slice()};if(d.mg>=1&&!d.fired){d.fired=1;lk.drag=null;gcopyDone(lk,st,d)}}
function gcopyDone(lk,st,d){const pt=lk.pts,sw=d.piv&&d.piv[0]!==d.piv[1];snapTo(lk,sw?{p:pt[st.to[1]],q:pt[st.to[0]]}:{p:pt[st.to[0]],q:pt[st.to[1]]},250,()=>{lk.ghost=null;lk.spark=lk.spark||{};lk.spark[st.to[1]]=now();figDone(lk)})}
function figDone(lk){const st=lk.def.steps[lk.step],before=JSON.parse(JSON.stringify(lk.pts));applyStep(lk,st,now());if(st.collapse){lk.mv={from:before,t0:now()+(st.fail?700:450),dur:1100};if(!st.fail)setTimeout(sfxRattle,250)}lk.step++;sfxChime(false);if(lk.step>=lk.def.steps.length)setTimeout(()=>figWin(lk),st.collapse?1500:0)}
function figWin(lk){const id=lk.id;lk.won=now();winToast(id);setTimeout(()=>sfxChime(true),250);const first=!solved(id);if(first){S.solved.push(id);lockFrag(id);save()}setTimeout(()=>{sfxUnlock();if(first)throughLock(id);else fadeTo(lockFrom,900)},1900)}
/* where a point is drawn: points slide home after a contradiction */
function figPos(lk,n){const m=lk.mv,p=lk.pts[n];if(!m)return p;const u=ease(clamp((now()-m.t0)/m.dur)),f=m.from[n];return f?[lerp(f[0],p[0],u),lerp(f[1],p[1],u)]:p}
function drawFig(cx,cy,R,lk,live){const T=now(),def=lk.def,P=q=>[cx+q[0]*R,cy+q[1]*R],pos=n=>figPos(lk,n),Q=n=>P(pos(n)),gw=Math.max(1.4,R*.02),LIFE=1500,D2R=Math.PI/180,st=def.steps[lk.step];
if(live)figAnim(lk);
for(const k in lk.lines){const[a,b]=k.split("|");groove(()=>{ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b))},gw)}
for(const o of lk.circs){const c=Q(o.c);for(const[s0,n]of covRuns(o.cov))groove(()=>{ctx.beginPath();ctx.arc(c[0],c[1],o.r*R,s0*D2R,(s0+n)*D2R)},gw)}
const mk=m=>()=>{ctx.beginPath();if(m.v){const V=pos(m.v),pa=pos(m.a),pb=pos(m.b);if(dist(V,pa)<1e-6||dist(V,pb)<1e-6)return;const a1=ang2(V,pa),d=wrapA(ang2(V,pb)-a1),c=P(V);for(let i=0;i<m.n;i++){const r=R*(.1+.03*i);ctx.moveTo(c[0]+r*Math.cos(a1),c[1]+r*Math.sin(a1));ctx.arc(c[0],c[1],r,a1,a1+d,d<0)}return}
const p=Q(m.a),q=Q(m.b),L=dist(p,q);if(L<1)return;const c=[(p[0]+q[0])/2,(p[1]+q[1])/2],u=[(q[0]-p[0])/L,(q[1]-p[1])/L],h=R*.04,sp=R*.032;for(let i=0;i<m.n;i++){const o=(i-(m.n-1)/2)*sp,z=[c[0]+u[0]*o,c[1]+u[1]*o];ctx.moveTo(z[0]+u[1]*h,z[1]-u[0]*h);ctx.lineTo(z[0]-u[1]*h,z[1]+u[0]*h)}};
for(const m of lk.marks)groove(mk(m),gw*.8);
if(lk.hide&&lk.mv&&now()>lk.mv.t0+lk.mv.dur){lk.vis.delete(lk.hide);lk.hide=null}
for(const n of lk.vis){const p=Q(n);ctx.fillStyle="rgba(40,20,4,.85)";circ(p[0]-gw*.2,p[1]-gw*.2,gw*1.3);ctx.fill()}
ctx.save();ctx.globalCompositeOperation="lighter";ctx.lineCap="round";
const sh=(t0,f,w)=>{const age=T-t0;if(t0>1&&age<LIFE){const a=1-age/LIFE;ctx.strokeStyle=`rgba(255,200,95,${a*.9})`;ctx.lineWidth=w*(1+a*2.4);f();ctx.stroke()}};
for(const k in lk.lines){const[a,b]=k.split("|");sh(lk.lines[k],()=>{ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b))},gw)}
for(const o of lk.circs){const c=Q(o.c);shineArc(c[0],c[1],o.r*R,o.cov,T,LIFE,gw)}
for(const m of lk.marks){const c=EQC[(m.n-1)%EQC.length],age=T-m.t;if(m.t>1&&age<LIFE){const a=1-age/LIFE;ctx.strokeStyle=`rgba(${c},${a*.95})`;ctx.lineWidth=gw*.8*(1+a*2.6);mk(m)();ctx.stroke()}}
for(const n of lk.vis){const sp=lk.spark&&lk.spark[n];if(sp&&T-sp<1200){const a=1-(T-sp)/1200,p=Q(n);glow(p[0],p[1],R*.2*(1.4-a),a,[255,230,150])}}
if(lk.won>1){const age=(T-lk.won)/1000;if(age<2.4){const a=Math.sin(Math.PI*clamp(age/2.4));for(const gl of def.glow){if(gl[0]==="w"){const V=Q(gl[1]),a1=ang2(pos(gl[1]),pos(gl[2])),dd=wrapA(ang2(pos(gl[1]),pos(gl[3]))-a1);ctx.fillStyle=`rgba(255,200,90,${a*.35})`;ctx.beginPath();ctx.moveTo(...V);ctx.arc(V[0],V[1],R*.3,a1,a1+dd,dd<0);ctx.closePath();ctx.fill()}else if(gl.length===3){ctx.fillStyle=`rgba(255,200,90,${a*.45})`;poly(gl.map(Q));ctx.fill()}else{ctx.strokeStyle=`rgba(255,205,100,${a*.8})`;ctx.lineWidth=gw*4;ctx.beginPath();ctx.moveTo(...Q(gl[0]));ctx.lineTo(...Q(gl[1]));ctx.stroke()}}}}
if(live){const g=lk.ghost;
if(g&&g.t==="a"){}
else if(g&&g.t==="poly"){const q=g.pts.map(P);ctx.fillStyle="rgba(255,200,90,.18)";poly(q);ctx.fill();ctx.strokeStyle="rgba(255,210,120,.6)";ctx.lineWidth=gw*1.2;poly(q);ctx.stroke()}
else if(g){ctx.strokeStyle="rgba(255,205,110,.55)";ctx.lineWidth=gw*1.8;ctx.beginPath();ctx.moveTo(...P(g.p));ctx.lineTo(...P(g.q));ctx.stroke()}
if(lk.ext){const e=Q(lk.ext.e);ctx.strokeStyle="rgba(255,205,110,.6)";ctx.lineWidth=gw*1.6;ctx.beginPath();ctx.moveTo(...e);ctx.lineTo(...P(lk.ext.q));ctx.stroke()}
if(lk.drag&&lk.drag.k==="pretend")for(const[a,b]of st.lines||[]){ctx.strokeStyle="rgba(255,205,110,.5)";ctx.lineWidth=gw*1.6;ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b));ctx.stroke()}
lk.trail=lk.trail.filter(q=>T-q.t<750);drawTrail(lk.trail,P,T,gw);
if((lk.drag||lk.auto)&&lk.tip){const h=P(lk.tip);glow(h[0],h[1],R*.17,.85);glow(h[0],h[1],R*.05,1,[255,250,225])}}
ctx.restore();
if(live&&lk.ghost&&lk.ghost.t==="a"){const g=lk.ghost,V=P(g.V),d=wrapA(g.a2-g.a1);ctx.beginPath();ctx.moveTo(...V);ctx.arc(V[0],V[1],R*.17,g.a1,g.a1+d,d<0);ctx.closePath();ctx.fillStyle="rgba(255,214,120,.62)";ctx.fill();ctx.strokeStyle="rgba(120,70,10,.8)";ctx.lineWidth=gw;ctx.stroke()}
/* what to touch next */
if(live&&st&&!lk.won&&!lk.drag&&!lk.anim&&!lk.auto&&!lk.mv){const t=T/1000,pb=R*.035,pt=lk.pts,mid=(a,b)=>{const p=P(a),q=P(b);return[(p[0]+q[0])/2,(p[1]+q[1])/2]},cen=ns=>{const c=ns.map(n=>pt[n]);return P([(c[0][0]+c[1][0]+c[2][0])/3,(c[0][1]+c[1][1]+c[2][1])/3])},arrow=(a,b)=>{const p=P(a),q=P(b),L=dist(p,q),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],e=[p[0]+u[0]*L*.8,p[1]+u[1]*L*.8];ctx.save();ctx.strokeStyle=`rgba(255,190,90,${.5+.3*Math.sin(t*4)})`;ctx.lineWidth=gw*1.2;ctx.setLineDash([gw*2,gw*2.5]);ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...e);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(e[0]-u[0]*R*.05+u[1]*R*.03,e[1]-u[1]*R*.05-u[0]*R*.03);ctx.lineTo(...e);ctx.lineTo(e[0]-u[0]*R*.05-u[1]*R*.03,e[1]-u[1]*R*.05+u[0]*R*.03);ctx.stroke();ctx.restore()};
if(st.t==="line"){pulse(...Q(st.a),pb,t);pulse(...Q(st.b),pb,t+.5)}
else if(st.t==="tri"){ctx.save();ctx.setLineDash([gw*2,gw*3]);ctx.strokeStyle=`rgba(255,215,140,${.45+.25*Math.sin(t*3)})`;ctx.lineWidth=gw;poly(st.p.map(Q));ctx.stroke();ctx.restore();pulse(...cen(st.p),pb,t)}
else if(st.t==="ext")pulse(...Q(st.e),pb,t);
else if(st.t==="tap")pulse(...(st.at?Q(st.n):mid(pt[st.on[0]],pt[st.on[1]])),pb,t);
else if(st.t==="short"){ctx.save();ctx.setLineDash([gw*2,gw*3]);ctx.strokeStyle=`rgba(255,215,140,${.45+.25*Math.sin(t*3)})`;ctx.lineWidth=gw;for(const[a,b]of st.lines){ctx.beginPath();ctx.moveTo(...Q(a));ctx.lineTo(...Q(b));ctx.stroke()}ctx.restore();st.show.forEach((n,i)=>pulse(...Q(n),pb,t+i*.4))}
else if(st.t==="circ")pulse(...Q(st.p),pb,t);
else if(st.t==="copy"){const s0=pt[st.src[0]],s1=pt[st.src[1]],t0=pt[st.to[0]],t1=pt[st.to[1]];ctx.save();ctx.setLineDash([gw*2,gw*3]);ctx.strokeStyle=`rgba(255,215,140,${.4+.25*Math.sin(t*3)})`;ctx.lineWidth=gw*1.2;ctx.beginPath();ctx.moveTo(...P(t0));ctx.lineTo(...P(t1));ctx.stroke();ctx.restore();
arrow([(s0[0]+s1[0])/2,(s0[1]+s1[1])/2],[(t0[0]+t1[0])/2,(t0[1]+t1[1])/2]);pulse(...mid(s0,s1),pb,t)}
else if(st.t==="swing"){const b=lk.sw?lk.sw.base:st.seg.map(n=>pt[n]),pv=lk.sw?pt[lk.sw.piv]:pt[st.piv];if(lk.sw){ctx.strokeStyle="rgba(255,205,110,.5)";ctx.lineWidth=gw*1.8;ctx.beginPath();ctx.moveTo(...P(b[0]));ctx.lineTo(...P(b[1]));ctx.stroke()}const tg=lk.sw?lk.sw.to:st.to,tq=pt[tg[1]],L=Math.max(dist(pv,b[1]),dist(pv,b[0])),u=U_(pv,tq);ctx.save();ctx.setLineDash([gw*2,gw*3]);ctx.strokeStyle=`rgba(255,215,140,${.4+.25*Math.sin(t*3)})`;ctx.lineWidth=gw*1.2;ctx.beginPath();ctx.moveTo(...P(pv));ctx.lineTo(...P(X_(pv,u,L)));ctx.stroke();
const a0=ang2(pv,b[1]),dT=wrapA(ang2(pv,tq)-a0),rr=dist(pv,b[1])*R;ctx.setLineDash([]);ctx.beginPath();ctx.arc(...P(pv),rr,a0,a0+dT*.85,dT<0);ctx.stroke();ctx.restore();pulse(...mid(b[0],b[1]),pb,t);pulse(...P(pv),pb*.8,t+.5)}
else if(st.t==="pretend"){pulse(...Q(st.n),pb,t);arrow(pt[st.n],pt[st.to])}
else if(st.t==="flip"){ctx.fillStyle=`rgba(255,200,90,${.1+.06*Math.sin(t*3)})`;poly(st.tri.map(Q));ctx.fill();pulse(...Q(st.from),pb,t);arrow(pt[st.from],pt[st.to])}
else if(st.t==="amatch"){pulse(...Q(st.v[0]),pb,t);pulse(...Q(st.to[0]),pb,t+.5)}
else if(st.t==="spin"){const w=wedgeAt(lk,st.v),V=P(w.V),d=wrapA(w.a2-w.a1);ctx.fillStyle=`rgba(255,200,90,${.14+.08*Math.sin(t*3)})`;ctx.beginPath();ctx.moveTo(...V);ctx.arc(V[0],V[1],R*.15,w.a1,w.a1+d,d<0);ctx.closePath();ctx.fill();pulse(...V,pb,t)}
else if(st.t==="turn"){ctx.fillStyle=`rgba(255,200,90,${.1+.06*Math.sin(t*3)})`;poly(st.tri.map(Q));ctx.fill();pulse(...cen(st.tri),pb,t);pulse(...Q(st.piv),pb*.8,t+.5)}
else if(st.t==="slide"){const g=lk.ghost;pulse(...(g&&g.t==="poly"?P([(g.pts[0][0]+g.pts[1][0]+g.pts[2][0])/3,(g.pts[0][1]+g.pts[1][1]+g.pts[2][1])/3]):cen(st.tri)),pb,t);if(g&&g.pivot!=null)pulse(...P(g.pts[g.pivot]),pb,t+.5)}}}
const wedgeAt=(lk,v)=>({t:"a",V:lk.pts[v[0]].slice(),a1:ang2(lk.pts[v[0]],lk.pts[v[1]]),a2:ang2(lk.pts[v[0]],lk.pts[v[2]])});
const reflAcross=(q,a,b)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],u=U_(b,a),k=2*((q[0]-m[0])*u[0]+(q[1]-m[1])*u[1]);return[q[0]-k*u[0],q[1]-k*u[1]]};
function figAnim(lk){const T=now(),dt=Math.min(.05,(T-lastT)/1000);
if(lk.mv&&T>lk.mv.t0+lk.mv.dur)lk.mv=null;
if(lk.anim){const a=lk.anim,u=ease(clamp((T-a.t0)/a.dur)),g=lk.ghost;if(a.to.V){g.V=[lerp(a.f.V[0],a.to.V[0],u),lerp(a.f.V[1],a.to.V[1],u)];g.a1=a.f.a1+wrapA(a.to.a1-a.f.a1)*u;g.a2=a.f.a2+wrapA(a.to.a2-a.f.a2)*u}
else if(a.to.pts){g.pts=a.f.pts.map((p,i)=>[lerp(p[0],a.to.pts[i][0],u),lerp(p[1],a.to.pts[i][1],u)])}
else{g.p=[lerp(a.f.p[0],a.to.p[0],u),lerp(a.f.p[1],a.to.p[1],u)];g.q=[lerp(a.f.q[0],a.to.q[0],u),lerp(a.f.q[1],a.to.q[1],u)]}if(u>=1){lk.anim=null;a.done()}}
const a=lk.auto;if(a){const step=560*dt*a.dir,o=a.o,c=lk.pts[o.c];markArc(o.cov,a.ang,step);a.ang+=step;const r=a.ang*Math.PI/180;lk.tip=[c[0]+Math.cos(r)*o.r,c[1]+Math.sin(r)*o.r];lk.trail.push({p:lk.tip.slice(),t:T});
if(o.cov.every(v=>v>0)){lk.auto=null;const st=lk.def.steps[lk.step];lk.spark=lk.spark||{};st.show.forEach(n=>lk.spark[n]=T);figDone(lk)}}}
const linger=(lk,ms)=>{const g=lk.ghost;setTimeout(()=>{if(lk.ghost===g)lk.ghost=null},ms)};
const snapTo=(lk,to,dur,done)=>{lk.anim={f:JSON.parse(JSON.stringify(lk.ghost)),to,t0:now(),dur,done}};
function figDown(x,y){HELP=null;const lk=LKF;if(!lk||lk.won||lk.anim||lk.auto)return;const st=lk.def.steps[lk.step];if(!st)return;const pt=lk.pts,p=toLocal(x,y),{R}=lockGeo(),hit=Math.max(.08,FPX(24)/R);let d=null;
if(st.t==="line"){for(const n of[st.a,st.b])if(dist(p,pt[n])<hit*1.3){d={k:"line",from:n,to:n===st.a?st.b:st.a};lk.tip=pt[n].slice();break}}
else if(st.t==="tri"){if(inPoly(p,st.p.map(n=>pt[n]))){lk.spark=lk.spark||{};lk.spark[st.p[2]]=now();figDone(lk);return}}
else if(st.t==="short"){if(st.lines.some(([a,b])=>segD(p,pt[a],pt[b])<hit*1.4)||st.show.some(n=>dist(p,pt[n])<hit*1.8)){lk.spark=lk.spark||{};st.show.forEach(n=>lk.spark[n]=now());figDone(lk);return}}
else if(st.t==="tap"){if(st.at?dist(p,pt[st.n])<hit*2.2:segD(p,pt[st.on[0]],pt[st.on[1]])<hit){lk.spark=lk.spark||{};lk.spark[st.n]=now();figDone(lk);return}}
else if(st.t==="ext"){if(dist(p,pt[st.e])<hit*1.4||(segD(p,pt[st.o],pt[st.e])<hit&&dist(p,pt[st.e])<.2)){d={k:"ext"};lk.tip=pt[st.e].slice();lk.ext={e:st.e,q:pt[st.e].slice(),f:0}}}
else if(st.t==="circ"){if(dist(p,pt[st.p])<hit*1.4){const o=figCirc(lk,st.c,st.p);d={k:"circ",o,prev:angDeg(pt[st.c],p),dir:0};const r=d.prev*Math.PI/180;lk.tip=[pt[st.c][0]+Math.cos(r)*o.r,pt[st.c][1]+Math.sin(r)*o.r]}}
else if(st.t==="copy"){const[a,b]=st.src;if(segD(p,pt[a],pt[b])<hit){d={k:"copy",start:p,base:[pt[a].slice(),pt[b].slice()]};lk.ghost={p:pt[a].slice(),q:pt[b].slice()};lk.tip=p.slice()}}
else if(st.t==="swing"){if(!lk.sw)lk.sw={stage:0,piv:st.piv,to:st.to,base:st.seg.map(n=>pt[n].slice())};const sw=lk.sw,pv=pt[sw.piv];if(segD(p,sw.base[0],sw.base[1])<hit*1.2&&dist(p,pv)>.05){d={k:"swing",a0:ang2(pv,p)};lk.ghost={p:sw.base[0].slice(),q:sw.base[1].slice()};lk.tip=p.slice()}}
else if(st.t==="pretend"){if(dist(p,pt[st.n])<hit*1.5){d={k:"pretend",from:pt[st.n].slice(),f:0};lk.tip=pt[st.n].slice()}}
else if(st.t==="flip"){if(dist(p,pt[st.from])<hit*1.5){d={k:"flip",start:p,f:0};lk.ghost={t:"poly",pts:st.tri.map(n=>pt[n].slice())};lk.tip=p.slice()}}
else if(st.t==="amatch"){for(const[v,w]of[[st.v,st.to],[st.to,st.v]])if(dist(p,pt[v[0]])<hit*1.6){lk.ghost=wedgeAt(lk,v);d={k:"amatch",tgt:w,start:p,V0:pt[v[0]].slice()};lk.tip=p.slice();break}}
else if(st.t==="spin"){const V=pt[st.v[0]];if(dist(p,V)<.38&&dist(p,V)>.02){lk.ghost=wedgeAt(lk,st.v);d={k:"spin",a0:ang2(V,p),b1:lk.ghost.a1,b2:lk.ghost.a2};lk.tip=p.slice()}}
else if(st.t==="turn"){if(inPoly(p,st.tri.map(n=>pt[n]))){lk.ghost={t:"poly",pts:st.tri.map(n=>pt[n].slice())};d={k:"turn",a0:ang2(pt[st.piv],p),base:st.tri.map(n=>pt[n].slice())};lk.tip=p.slice()}}
else if(st.t==="slide"){const g=lk.ghost&&lk.ghost.t==="poly"?lk.ghost:null;if(g&&inPoly(p,g.pts))d={k:"slide",last:p};else for(const[a,b]of(st.oneway?[[st.tri,st.to]]:[[st.tri,st.to],[st.to,st.tri]]))if(inPoly(p,a.map(n=>pt[n]))){lk.ghost={t:"poly",pts:a.map(n=>pt[n].slice()),tgt:b.map(n=>pt[n]),pivot:null};d={k:"slide",last:p};break}if(d)lk.tip=p.slice()}
if(!d)return;lk.drag=d;lk.trail.push({p:lk.tip.slice(),t:now(),brk:true})}
function figMove(x,y){const lk=LKF;if(!lk)return;const d=lk.drag;if(!d)return;const st=lk.def.steps[lk.step],pt=lk.pts,p=toLocal(x,y);lk.tip=p;
if(d.k==="ext"){const e=pt[st.e],to=pt[st.to],L=dist(e,to),u=U_(e,to),k=clamp((p[0]-e[0])*u[0]+(p[1]-e[1])*u[1],0,L);lk.ext.q=X_(e,u,k);lk.ext.f=k/L;lk.tip=lk.ext.q.slice()}
else if(d.k==="circ"){const c=pt[st.c],a=angDeg(c,p);let dl=a-d.prev;while(dl>180)dl-=360;while(dl<-180)dl+=360;if(Math.abs(dl)>60)return;markArc(d.o.cov,d.prev,dl);d.prev=a;if(dl)d.dir=Math.sign(dl);const r=a*Math.PI/180;lk.tip=[c[0]+Math.cos(r)*d.o.r,c[1]+Math.sin(r)*d.o.r];if(Math.random()<.25)sfxTick();
if(st.arc&&st.show.every(n=>covered(d.o.cov,needDeg(c,pt[n])))){lk.drag=null;lk.spark=lk.spark||{};st.show.forEach(n=>lk.spark[n]=now());figDone(lk);return}}
else if(d.k==="copy")gcopy(lk,d,p,st,0);
else if(d.k==="swing"){const sw=lk.sw,pv=pt[sw.piv],th=wrapA(ang2(pv,p)-d.a0),tT=wrapA(ang2(pv,pt[sw.to[1]])-ang2(pv,sw.base[1]));lk.ghost={p:rot2(sw.base[0],pv,th),q:rot2(sw.base[1],pv,th)};if(Math.random()<.12)sfxTick();
d.th=th;d.tT=tT;if(Math.abs(wrapA(th-tT))<.12){if(st.then&&sw.stage===0){sw.base=sw.to.map(n=>pt[n].slice());sw.stage=1;sw.piv=st.then.piv;sw.to=st.then.to;d.a0=ang2(pt[sw.piv],p);lk.ghost={p:sw.base[0].slice(),q:sw.base[1].slice()};sfxChime(false)}else{lk.drag=null;if(st.keep){const pv2=pt[sw.piv];lk.ghost={p:rot2(sw.base[0],pv2,tT),q:rot2(sw.base[1],pv2,tT)};linger(lk,3200)}else lk.ghost=null;lk.sw=null;figDone(lk);return}}}
else if(d.k==="pretend"){const a=d.from,b=pt[st.to];if(st.about){const c=pt[st.about],T=wrapA(ang2(c,b)-ang2(c,a));d.f=clamp(wrapA(ang2(c,p)-ang2(c,a))/T);pt[st.n]=rot2(a,c,T*d.f)}else{const L=dist(a,b),u=U_(a,b),k=clamp((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1],0,L);d.f=k/L;pt[st.n]=X_(a,u,k)}lk.tip=pt[st.n].slice()}
else if(d.k==="flip"){const a=pt[st.from],b=pt[st.to],L=dist(a,b),u=U_(a,b);d.f=clamp(((p[0]-d.start[0])*u[0]+(p[1]-d.start[1])*u[1])/L);lk.ghost.pts=st.tri.map(n=>{const q=pt[n],r=reflAcross(q,a,b);return[lerp(q[0],r[0],d.f),lerp(q[1],r[1],d.f)]})}
else if(d.k==="amatch"){lk.ghost.V=[d.V0[0]+p[0]-d.start[0],d.V0[1]+p[1]-d.start[1]]}
else if(d.k==="spin"){const V=pt[st.v[0]],th=wrapA(ang2(V,p)-d.a0),tT=wrapA(ang2(V,pt[st.to[1]])-ang2(V,pt[st.v[1]]));d.th=th;d.tT=tT;lk.ghost.a1=d.b1+th;lk.ghost.a2=d.b2+th;if(Math.random()<.12)sfxTick();
if(Math.abs(wrapA(th-tT))<.12){lk.drag=null;snapTo(lk,wedgeAt(lk,st.to),220,()=>{lk.ghost=null;figDone(lk)});return}}
else if(d.k==="turn"){const c=pt[st.piv],th=wrapA(ang2(c,p)-d.a0),tT=wrapA(ang2(c,pt[st.to[0]])-ang2(c,pt[st.tri[0]]));d.th=th;d.tT=tT;lk.ghost.pts=d.base.map(q=>rot2(q,c,th));if(Math.random()<.12)sfxTick();
if(Math.abs(wrapA(th-tT))<.1){lk.drag=null;snapTo(lk,{pts:st.to.map(n=>pt[n])},220,()=>{linger(lk,400);figDone(lk)});return}}
else if(d.k==="slide"){const g=lk.ghost,n=g.pts.length;if(g.pivot==null){const dl=[p[0]-d.last[0],p[1]-d.last[1]];g.pts.forEach(q=>{q[0]+=dl[0];q[1]+=dl[1]});let bi=0,bd=1e9;for(let i=0;i<n;i++){const dd=dist(g.pts[i],g.tgt[i]);if(dd<bd){bd=dd;bi=i}}
if(bd<.07){const sh=[g.tgt[bi][0]-g.pts[bi][0],g.tgt[bi][1]-g.pts[bi][1]];g.pts.forEach(q=>{q[0]+=sh[0];q[1]+=sh[1]});g.pivot=bi;sfxTick()}}
else{const c=g.pts[g.pivot],da=wrapA(ang2(c,p)-ang2(c,d.last));if(dist(p,c)>.06)for(let i=0;i<n;i++)if(i!==g.pivot)g.pts[i]=rot2(g.pts[i],c,da);if(Math.random()<.15)sfxTick();
for(let i=0;i<n;i++){if(i===g.pivot||dist(g.pts[i],g.tgt[i])>.05)continue;lk.drag=null;g.pts=g.tgt.map(q=>q.slice());lk.ghost=null;figDone(lk);return}}d.last=p}
lk.trail.push({p:lk.tip.slice(),t:now()})}
function figUp(x,y){const lk=LKF;if(!lk)return;const d=lk.drag;if(!d)return;lk.drag=null;const st=lk.def.steps[lk.step],pt=lk.pts,p=toLocal(x,y),{R}=lockGeo(),hit=Math.max(.08,FPX(24)/R);
if(d.k==="line"){if(dist(p,pt[d.to])<hit*1.3)figDone(lk)}
else if(d.k==="ext"){const f=lk.ext.f;lk.ext=null;if(f>.3)figDone(lk)}
else if(d.k==="circ"){if(st.show.every(n=>covered(d.o.cov,needDeg(pt[st.c],pt[n]))))lk.auto={o:d.o,ang:d.prev,dir:d.dir||1}}
else if(d.k==="copy"&&d.piv&&d.near)gcopyDone(lk,st,d);else if(d.k==="copy"){const g=lk.ghost,t0=pt[st.to[0]],t1=pt[st.to[1]],gm=[(g.p[0]+g.q[0])/2,(g.p[1]+g.q[1])/2],tm=[(t0[0]+t1[0])/2,(t0[1]+t1[1])/2];if(dist(g.p,t0)<.2||dist(g.q,t0)<.2||dist(gm,tm)<.22)snapTo(lk,{p:pt[st.to[0]],q:pt[st.to[1]]},300,()=>{lk.ghost=null;lk.spark=lk.spark||{};lk.spark[st.to[1]]=now();figDone(lk)});else lk.ghost=null}
else if(d.k==="swing"){lk.ghost=null;if(d.th!==undefined&&Math.abs(wrapA(d.th-d.tT))<.35){const sw=lk.sw;if(st.then&&sw.stage===0){sw.base=sw.to.map(n=>pt[n].slice());sw.stage=1;sw.piv=st.then.piv;sw.to=st.then.to;sfxChime(false)}else{if(st.keep){const pv2=pt[sw.piv];lk.ghost={p:rot2(sw.base[0],pv2,d.tT),q:rot2(sw.base[1],pv2,d.tT)};linger(lk,3200)}lk.sw=null;figDone(lk)}}}
else if(d.k==="pretend"){if(d.f>.6){pt[st.n]=pt[st.to].slice();figDone(lk)}else pt[st.n]=d.from}
else if(d.k==="flip"){if(d.f>.55){const a=pt[st.from],b=pt[st.to];snapTo(lk,{pts:st.tri.map(n=>reflAcross(pt[n],a,b))},250,()=>{linger(lk,500);figDone(lk)})}else lk.ghost=null}
else if(d.k==="spin"){if(d.th!==undefined&&Math.abs(wrapA(d.th-d.tT))<.35)snapTo(lk,wedgeAt(lk,st.to),250,()=>{lk.ghost=null;figDone(lk)});else lk.ghost=null}
else if(d.k==="turn"){if(d.th!==undefined&&Math.abs(wrapA(d.th-d.tT))<.35)snapTo(lk,{pts:st.to.map(n=>pt[n])},250,()=>{linger(lk,400);figDone(lk)});else lk.ghost=null}
else if(d.k==="amatch"){const g=lk.ghost;if(dist(g.V,pt[d.tgt[0]])<.16){const T=wedgeAt(lk,d.tgt);if(st.mirror){const m1=Math.PI-g.a1,m2=Math.PI-g.a2;snapTo(lk,{V:T.V,a1:m1,a2:m2},300,()=>{if(st.fail){sfxRattle();setTimeout(()=>{lk.ghost=null;figDone(lk)},600)}else{figDone(lk);linger(lk,2600)}})}else if(st.rot!==undefined){const rr=d.tgt===st.to?st.rot:-st.rot;snapTo(lk,{V:T.V,a1:g.a1+rr,a2:g.a2+rr},300,()=>{figDone(lk);linger(lk,2600)})}else if(st.fail){snapTo(lk,{V:T.V,a1:g.a1,a2:g.a2},250,()=>{sfxRattle();setTimeout(()=>{lk.ghost=null;figDone(lk)},500)})}else snapTo(lk,T,320,()=>{lk.ghost=null;figDone(lk)})}else lk.ghost=null}}
/* the figure on any lock plate, solved or not */
/* Home's finished figure for a proposition, cut in bronze: an image made from thumbs.js */
const TIMG={};
function thumbImg(id){rTouch("TIMG",id);if(TIMG[id])return TIMG[id];const t=(window.THUMBS||{})[id];if(!t)return null;const css=".seg{stroke:#3b1f08;stroke-width:2.6px;stroke-linecap:round}.seg.dot,.ray{stroke-dasharray:3 6}.arc{fill:none;stroke:#5a3a18;stroke-width:1.3px;opacity:.8}.angarc{fill:none;stroke:#5a3a18;stroke-width:2px}.pt{fill:#2a1404}text{display:none}*{vector-effect:non-scaling-stroke}",
img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${t.vb}" width="640" height="420"><style>${css}</style>${t.h}</svg>`);const vb=t.vb.split(" ").map(Number);img._ar=vb[2]/vb[3];return TIMG[id]=img}
function drawThumb(id,cx,cy,r){const im=thumbImg(id);if(!im||!im.complete||!im.naturalWidth)return false;const w=r*1.7,h=w/im._ar;ctx.drawImage(im,cx-w/2,cy-h/2,w,h);return true}
function lockFace(id,cx,cy,r){const ok=solved(id);if(id===1)drawL1(cx,cy,r,ok?FULL:BLANK,false);else if(id===4)drawL4(cx,cy,r,ok?FULL4:BLANK4,false);else if(ok)drawThumb(id,cx,cy,r);
 /* (27 Nov 2026) an unsolved lock shows which proposition it is: its number, over a faint ghost of the figure to build */
 else startFigure(id,cx,cy,r)}
/* an unsolved lock's plate shows the figure its proposition starts from (the proof's "Let…" figure: its given points and
   lines, pts and segs0 in proofs.js), cut into the bronze as on the front doors */
function startFigure(id,cx,cy,r){const p=PROOF(id);if(!p||!p.pts)return;const P=p.pts,ks=Object.keys(P),xs=ks.map(k=>P[k][0]),ys=ks.map(k=>P[k][1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),sc=r*1.25/Math.max(60,x1-x0,y1-y0),
 Q=k=>[cx+(P[k][0]-(x0+x1)/2)*sc,cy+(P[k][1]-(y0+y1)/2)*sc],segs=(p.segs0||[]).map(k=>k.includes("|")?k.split("|"):[k[0],k.slice(1)]).filter(([a,b])=>P[a]&&P[b]);
 ctx.lineCap="round";for(const[w,c]of[[Math.max(1.5,r*.05),"rgba(255,235,190,.35)"],[Math.max(1,r*.032),"#3b1f08"]]){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(const[a,b]of segs){const A=Q(a),B=Q(b);ctx.moveTo(A[0]+(c[0]==="r"?.6:0),A[1]+(c[0]==="r"?.6:0));ctx.lineTo(B[0]+(c[0]==="r"?.6:0),B[1]+(c[0]==="r"?.6:0))}ctx.stroke()}
 ctx.fillStyle="#2a1404";for(const k of ks){if(/^[sq]\d/.test(k))continue;const q=Q(k);circ(q[0],q[1],Math.max(1.2,r*.045));ctx.fill()}}
const hasLock=id=>id===1||id===4||homeLock(id);
let lockFrom="doors",hallStack=[];
/* finishing a lock for the first time takes you through it, into the room beyond (1 Dec 2026); a replay of a solved
   lock still returns you to where you were */
/* after a first solve you stay where you were (2 Dec 2026): back in the room you opened the lock from, turned to face
   its doorway, now open; a room can hold several locks, so you choose when to go through. From the front doors, the
   doors scene shows the door swinging open as before. */
function throughLock(id){if(lockFrom!=="hall")return fadeTo(lockFrom,900);fadeTo("hall",900,()=>faceDoor(id))}
function faceDoor(id){const w=wayAt(hallId,id);if(!w)return;const F=curView().F;const p=toP(vframe(hallId,F),CAM.x,CAM.z);
 RV[hallId]=viewOf(hallId,w.d);delete LEDGES[hallId];const G=roomGeo(hallId),d=RV[hallId].doors.find(o=>o.id===id);CURG=G; /* in line with the doorway, as far back from it as the room allows */
 CAM.x=d?clamp((2*d.v-1)*G.RW,-(G.RW-.3),G.RW-.3):toV(vframe(hallId,w.d),p).x;CAM.z=0;CAM.target=null;VIEW.ty=VIEW.yaw=0;STRIP.in=false}
function enterHall(id,via,asked){if(statueDoor(id)){const m=mindOf(id);if(m&&!scholar())statueTap(m);else toast(`1.${id} ${NAMES[id]||""}: solved.`);return}const from=via!==undefined?via:scene==="hall"?hallId:scene==="doors"?0:null;if(!asked&&from!=null&&typeof trapDoorAsk==="function")return trapDoorAsk(id,from,()=>enterHall(id,from,true));crossWay(from,id);const k=hallStack.length;if(k>=2&&hallStack[k-2]===id)hallStack.pop();else hallStack.push(id);setView(id,from);hallId=id;CAM={x:entryX(id,from),z:Math.min(1.2,Math.max(0,roomGeo(id).RL-1.6)),target:null};VIEW.ty=VIEW.yaw=0; /* a step inside the door */fadeTo("hall",800);setTimeout(()=>{lockHint(id);save()},900)}
/* (27 Nov 2026) coming into a room whose walls hold a lock you can open now: say which, and where it is from where you stand */
function lockHint(n){if(scene!=="hall"||hallId!==n)return;const v=curView(),L=v.doors.filter(d=>d.id>0&&d.id<100&&doorState(d.id)==="amber"&&hasLock(d.id));if(!L.length)return;
 const where=d=>d.wall==="far"?"ahead":d.wall==="near"?"behind you (turn round)":d.s<0?"on your left":"on your right";toast(L.map(d=>`Lock 1.${d.id} ${NAMES[d.id]||""}: ${where(d)}`).join(" · "))}


