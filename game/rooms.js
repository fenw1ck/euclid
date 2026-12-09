/* game/rooms.js: vines and the ax, greenhouses, room types and sizes, floors, bedrooms, items, chests and the bag.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- the ax and the vines ----------
   Vines grow over every door (art: vines.js, from Art-Assets). Only the ax cuts them, and only on a door whose lock
   you may open (amber: everything it relies on is solved). On a covered door the ax bounces off. A solved door's
   vines are cut back. The ax is a tool kept for good: the Bronze Ax waits by the front doors, and it is upgraded
   to the Iron Ax after 12 solved locks and the Starmetal Ax after 30 (until the statue shop sells them).
   The vines get tougher deeper in the book (26 Nov 2026): proofs 1-12 wear wisteria, 13-24 Virginia creeper,
   25-36 English ivy and 37-48 muscadine, which take 6, 10, 15 and 20 blows of the Bronze Ax. The Iron and Starmetal
   Axes cut them in 0.6 and 0.3 as many blows (their TOOLS.AXES strikes over the Bronze Ax's), never fewer than one.
   Every tap is a blow: the swing starts on the press and lasts only as long as the press, so a door comes clear as
   fast as you can tap. Damage per door is saved in S.vd. */
const AXUP=[0,12,30];
const axT=()=>S.ax?TOOLS.AXES[S.ax-1]:null;
const VINEBAND=[[12,"wisteria",6],[24,"virginia-creeper",10],[36,"english-ivy",15],[48,"muscadine",20]];
const vineBand=id=>VINEBAND.find(b=>id<=b[0])||VINEBAND[3];
const vineSeed=id=>id*101+7,vineOf=id=>{const k=vineBand(id)[1],bl=VINES.KINDS[k].blooms;return{kind:k,bloom:bl[(id*7+3)%bl.length]}};
/* blows to cut a door's vines back with the ax you carry (tier t: 0 Bronze, 1 Iron, 2 Starmetal) */
const axStrikes=(id,t=S.ax-1)=>Math.max(1,Math.round(vineBand(id)[2]*TOOLS.AXES[t].strikes/TOOLS.AXES[0].strikes));
const vineDmg=id=>solved(id)?1:clamp(S.vd[id]||0);
const vined=id=>!scholar()&&id>0&&id<100&&!!window.VINES&&!solved(id)&&vineDmg(id)<.999;
function checkAx(){if(!window.TOOLS)return;if(!S.ax&&S.solved.length)S.ax=1;if(!S.ax)return;let t=1;AXUP.forEach((n,i)=>{if(S.solved.length>=n)t=i+1});
  if(t>S.ax){S.ax=t;save();const a=axT();setTimeout(()=>{sfxChime(true);toast(`${a.name}: vines come down in fewer blows`)},900)}axIcon()}
/* the vines on one door (1 Dec 2026). Growing a vine picture is slow (one to several seconds on a phone, whatever its
   size), and it used to be grown again at every strike and at every size as you walked up. Now:
   - each door's vine is grown once, uncut, at one size (VFULL), on a background thread (a Worker with an OffscreenCanvas)
     where the phone has one, so the game never waits for it; until it is ready the door shows a green wash;
   - each strike rubs out, on a copy (VDMG), exactly the leaves that strike takes off (VINES.removed), which is quick;
   - when the last strike lands, the vine is gone: a cut or solved door shows no vine at all. */
const VINE_W=200,VFULL={},VDMG={},VPEND={};let VWK=null;
const vkey=(id,aspect,lock)=>`${id}|${aspect}|${lock[1].toFixed(3)}`;
function vineWorker(){if(VWK!==null)return VWK;try{if(!window.Worker||!window.OffscreenCanvas||!new OffscreenCanvas(1,1).getContext("2d"))throw 0;
 const u=f=>JSON.stringify(new URL(f+"?v="+BUILD,location.href).href),src=`self.window=self;importScripts(${u("core.js")},${u("vines.js")});
onmessage=e=>{const q=e.data;try{const c=new OffscreenCanvas(q.w,q.h);VINES.render(c.getContext("2d"),q.kind,q.w,q.h,{seed:q.seed,damage:0,bloom:q.bloom,lock:q.lock});const b=c.transferToImageBitmap();postMessage({k:q.k,b},[b])}catch(err){postMessage({k:q.k,err:String(err)})}}`;
 VWK=new Worker(URL.createObjectURL(new Blob([src],{type:"text/javascript"})));
 VWK.onmessage=e=>{const{k,b,err}=e.data,q=VPEND[k];if(!q)return;if(err||!b){vineHere(q);return}delete VPEND[k];VFULL[k]={img:b,q};wake()};
 VWK.onerror=()=>{VWK=false;for(const k in VPEND)vineHere(VPEND[k])}}catch(e){VWK=false}return VWK}
/* no worker: grow it on this thread when the phone is idle */
function vineHere(q){idleDo(()=>{if(VFULL[q.k])return;const c=document.createElement("canvas");c.width=q.w;c.height=q.h;try{VINES.render(c.getContext("2d"),q.kind,q.w,q.h,{seed:q.seed,damage:0,bloom:q.bloom,lock:q.lock})}catch(e){console.warn(e)}delete VPEND[q.k];VFULL[q.k]={img:c,q};wake()})}
function vineImg(id,aspect,lock){const k=vkey(id,aspect,lock);rTouch("VFULL",k);rTouch("VDMG",k);const F=VFULL[k];
 if(!F){if(!VPEND[k]){const v=vineOf(id),q=VPEND[k]={k,id,kind:v.kind,bloom:v.bloom,seed:vineSeed(id),lock,aspect,w:VINE_W,h:Math.ceil(VINE_W*aspect)};const w=vineWorker();if(w)w.postMessage(q);else vineHere(q)}return null}
 const d=vineDmg(id);if(d<=0)return F.img;let D=VDMG[k];
 if(!D||D.d>d){const c=document.createElement("canvas");c.width=F.q.w;c.height=F.q.h;c.getContext("2d").drawImage(F.img,0,0);D=VDMG[k]={c,d:0}}
 if(D.d<d){const g=D.c.getContext("2d"),W0=F.q.w;g.globalCompositeOperation="destination-out";g.beginPath();for(const l of VINES.removed(F.q.kind,aspect,F.q.seed,D.d,d,lock)){g.moveTo(l.x*W0+Math.max(1.5,l.s*W0*.6),l.y*W0);g.arc(l.x*W0,l.y*W0,Math.max(1.5,l.s*W0*.6),0,7)}g.fill();g.globalCompositeOperation="source-over";D.d=d}
 return D.c}
/* while a vine is still growing on its thread, the door gets a green wash so it reads as overgrown */
function vineWash(w,h){ctx.fillStyle="rgba(46,78,34,.5)";ctx.fillRect(0,0,w,h)}
const VMETA={};  /* the aspect and lock of each door's vines, for the falling leaves */
const vShake={};
function shakeOf(id,k){const s=vShake[id];if(!s)return[0,0];const u=(now()-s)/350;if(u>1)return[0,0];const a=(1-u)*k;return[Math.sin(u*40)*a,Math.cos(u*33)*a*.5]}
/* front doors: the vines lie flat on the leaf, w x h, origin top-left (inside drawLeaf's transform) */
function vineOnLeaf(id,w,h){if(!window.VINES||scholar()||vineDmg(id)>=.999)return;const aspect=Math.round(h/w*20)/20,lock=[.5,.5];VMETA[id]={aspect,lock};const c=vineImg(id,aspect,lock),[jx,jy]=shakeOf(id,w*.02);if(!c)return vineWash(w,h);ctx.drawImage(c,jx,jy,w,w*aspect)}
/* a hall door on a side wall: the vine image mapped in narrow strips so it follows the perspective, clipped to the arch */
function vineOnWall(id,at,clip,aspect,lock){if(!window.VINES||scholar()||vineDmg(id)>=.999)return;VMETA[id]={aspect,lock};const a=at(.5,0),b=at(.5,1),hp=dist(a,b);if(hp<8)return;
  const img=vineImg(id,aspect,lock);if(!img){ctx.save();poly(clip);ctx.fillStyle="rgba(46,78,34,.45)";ctx.fill();ctx.restore();return}const iw=img.width,ih=img.height,N=8,[jx,jy]=shakeOf(id,hp*.01);ctx.save();poly(clip);ctx.clip();ctx.translate(jx,jy);
  for(let i=0;i<N;i++){const u0=i/N,u1=(i+1)/N,TL=at(u0,0),TR=at(u1,0),BL=at(u0,1),ux=[(TR[0]-TL[0])/(iw/N),(TR[1]-TL[1])/(iw/N)],vy=[(BL[0]-TL[0])/ih,(BL[1]-TL[1])/ih];
    ctx.save();poly([TL,at(Math.min(1,u1+.01),0),at(Math.min(1,u1+.01),1),BL]);ctx.clip();ctx.transform(ux[0],ux[1],vy[0],vy[1],TL[0]-ux[0]*u0*iw,TL[1]-ux[1]*u0*iw);const sx=Math.max(0,Math.floor(u0*iw)-1),sw=Math.min(iw-sx,Math.ceil(iw/N)+4);ctx.drawImage(img,sx,0,sw,ih,sx,0,sw,ih);ctx.restore()}
  ctx.restore()}

/* the ax lying by the front doors, until it is picked up */
function axSpot(){const D=doorLayout(),fw=D.lw*.14,size=Math.min(D.dh*.36,W*.42);return{x:Math.min(D.x0+D.tw+fw*1.7,W-size*.2),y:D.y0+D.dh+size*.02,size}} /* on a narrow screen it leans on the door itself */
function drawAxSpot(t){if(S.ax||scholar()||!window.TOOLS)return;const p=axSpot(),b=TOOLS.bitPoint(0,p.size,-.32,false);glow(p.x+b[0]*.6,p.y+b[1]*.6,p.size*.55,.22+.12*Math.sin(t*3),[255,200,120]);
  ctx.save();ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(p.x-p.size*.05,p.y,p.size*.12,p.size*.025,0,0,7);ctx.fill();ctx.restore();
  TOOLS.drawAx(ctx,0,p.x,p.y,p.size,-.32,{glint:Math.max(0,Math.sin(t*2.2))**12});if(AXNEED&&now()-AXNEED<2600)pulse(p.x+b[0]*.55,p.y+b[1]*.55,p.size*.12,t)}
function axSpotHit(x,y){if(S.ax||scholar()||!window.TOOLS)return false;const p=axSpot();return x>p.x-p.size*.3&&x<p.x+p.size*.3&&y>p.y-p.size*1.05&&y<p.y+p.size*.08}
/* the Bronze Sword leaning by the left front door, until it is picked up (taking it wields it) */
const SWORD0="weapon-sword-bronze";
function swordSpot(){const D=doorLayout(),fw=D.lw*.14,size=Math.min(D.dh*.3,W*.36);return{x:Math.max(D.x0-fw*1.9,size*.25),y:D.y0+D.dh+size*.02,size}}
function drawSwordSpot(t){if(S.sword||scholar()||!window.ITEMART)return;const p=swordSpot();glow(p.x,p.y-p.size*.55,p.size*.5,.2+.1*Math.sin(t*3+1),[255,210,140]);
  ctx.save();ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(p.x+p.size*.05,p.y,p.size*.1,p.size*.022,0,0,7);ctx.fill();ctx.translate(p.x,p.y);ctx.rotate(.18);ITEMART.draw(ctx,SWORD0,0,0,p.size,{});ctx.restore()}
function swordSpotHit(x,y){if(S.sword||scholar()||!window.ITEMART)return false;const p=swordSpot();return x>p.x-p.size*.3&&x<p.x+p.size*.4&&y>p.y-p.size*1.05&&y<p.y+p.size*.08}
function takeSword(){S.sword=1;const w=EN.combat.weapon(SWORD0);if(!S.wield)S.wield={id:SWORD0,left:w.dur};else addInv(SWORD0);save();hudUpdate();bagIcon();sfxChime(true);toast(S.wield.id===SWORD0?`${w.name}: wielded. Press F or tap a creature to strike.`:`${w.name}: in your bag.`)}
let AXNEED=0;
function takeAx(){S.ax=1;save();checkAx();sfxChime(true);const a=axT();toast(a.name);document.getElementById("toolb").animate([{transform:"scale(1.6)"},{transform:"scale(1)"}],{duration:500,easing:"ease-out"})}

/* the swing, the strike and the falling leaves */
let SW=null;const VP=[];
/* a strike sends at most LEAF_MAX leaves flying (it was every leaf the strike took off, often about a hundred), each a
   small leaf picture made once per kind and colour, turned and moved, instead of a leaf drawn afresh every frame */
const LEAF_MAX=14,LEAF_S=32,LEAFSPR={};
function leafSprite(kind,col){const k=kind+"|"+col;if(LEAFSPR[k])return LEAFSPR[k];const c=document.createElement("canvas");c.width=c.height=LEAF_S*3;try{VINES.drawLeaf(c.getContext("2d"),kind,LEAF_S*1.5,LEAF_S*1.5,0,LEAF_S,col)}catch(e){}return LEAFSPR[k]=c}
function chopTap(id,x,y,map,blocked){if(!S.ax){AXNEED=now();vShake[id]=now();sfxRustle();toast(scene==="doors"?"Vines cover the lock. Find an ax.":"Vines cover the lock. The ax is by the front doors.");return}
  SW={id,x,y,map,blocked,t0:now(),hit:true,up:0,side:x>W*.5?1:-1,scene0:scene};strike()} /* every tap is a blow at once; a tap during a swing starts a new one */
let SWQ=null;
/* the Laurel Wreath (2 Dec 2026): worn, it withers the vines of a door you may open as you walk up to it, without the ax;
   after five doors it crumbles */
let LAUREL_T=0;
function laurelTick(){if(!(S.worn&&S.worn.hat==="crown-laurel")||scene!=="hall"||!window.VINES)return;const T=now();if(T-LAUREL_T<350)return;
 /* the vined locks of this room that you may open: wither one step at a time, with falling leaves when the door is in view */
 for(const id of hostsOf(hallId)){if(!vined(id)||doorState(id)!=="amber")continue;LAUREL_T=T;const h=hallHits.find(q=>q.kind==="door"&&q.id===id&&q.map),ax0=S.ax;
  if(h){const c=h.map(.5,.5);if(!S.ax)S.ax=1;SW={id,x:c[0],y:c[1],map:h.map,blocked:false,t0:T,hit:true,up:0,side:1,scene0:scene};strike();SW=null;S.ax=ax0}else{S.vd[id]=Math.min(1,vineDmg(id)+1/6);sfxRustle();save()}
  if(vineDmg(id)>=.999){S.laurelN=(S.laurelN||0)+1;if(S.laurelN>=5){delete S.worn.hat;S.laurelN=0;toast("The Laurel Wreath has given all its green: it crumbles.")}else toast(`The wreath's leaves stir, and the vines on lock ${id} fall away (${5-S.laurelN} door${5-S.laurelN===1?"":"s"} left).`);save()}return}}
function strike(){const s=SW,id=s.id;vShake[id]=now();
  if(s.blocked){sfxClang();for(let i=0;i<9;i++)VP.push({spark:1,x:s.x,y:s.y,vx:(Math.random()-.5)*420,vy:-Math.random()*320,t0:now(),life:.45});setTimeout(()=>{sfxRattle();toast("Not yet: its lock is covered.")},160);return}
  const n=axStrikes(id),d0=vineDmg(id),d1=d0+1/n>.995?1:d0+1/n;S.vd[id]=d1;S.kindling=(S.kindling||0)+EN.fuel.KINDLING_PER_STRIKE;save();sfxChop(d1>=1);
  const m=VMETA[id],v=vineOf(id);if(m){const top=s.map(.5,0),bot=s.map(.5,1),hp=dist(top,bot),wp=hp/m.aspect;
    const gone=VINES.removed(v.kind,m.aspect,vineSeed(id),d0,d1,m.lock),step=Math.max(1,Math.ceil(gone.length/LEAF_MAX));
    for(let gi=0;gi<gone.length;gi+=step){const l=gone[gi];const p=s.map(l.x,l.y/m.aspect);VP.push({leaf:v.kind,x:p[0],y:p[1],a:l.a,s:Math.max(4,l.s*wp),col:l.col,vx:(Math.random()-.5)*90+(p[0]-s.x)*.6,vy:-40-Math.random()*90,vr:(Math.random()-.5)*5,t0:now()+Math.random()*120,life:1.4+Math.random()*.8,ph:Math.random()*6})}}
  for(let i=0;i<7;i++)VP.push({chip:1,x:s.x,y:s.y,vx:(Math.random()-.5)*260,vy:-60-Math.random()*220,a:Math.random()*6,vr:(Math.random()-.5)*14,t0:now(),life:.9,s:3+Math.random()*4});
  if(d1>=1)setTimeout(()=>{sfxChime(true)},350)}
const SWING_BACK=140; /* ms: the recoil after you let go */
function drawSwing(){if(!SW||!window.TOOLS)return;const s=SW;let u=TOOLS.HIT;if(s.up){u=TOOLS.HIT+(1-TOOLS.HIT)*(now()-s.up)/SWING_BACK;if(u>=1){SW=null;return}}else if(now()-s.t0>1500){s.up=now()} /* held: the bit stays in the vines; let go: it bounces off */
  /* first person: the hands are just below the screen, and the ax is aimed so its bit lands on the tapped spot */
  if(!s.hp){const dx=(H-s.y)*.3,hp=[s.x-s.side*dx,H+12],k=Math.hypot(...TOOLS.bitPoint(S.ax-1,1,TOOLS.STRIKE));s.size=Math.min(H*.8,dist(hp,[s.x,s.y])/k);
    const a0=s.side<0?TOOLS.STRIKE:-TOOLS.STRIKE,b=TOOLS.bitPoint(S.ax-1,s.size,a0,s.side<0);s.hp=hp;s.off=Math.atan2(s.y-hp[1],s.x-hp[0])-Math.atan2(b[1],b[0])}
  const P=TOOLS.swing(u),a=TOOLS.STRIKE+(P.angle-TOOLS.STRIKE)*.55,ang=(s.side<0?a:-a)+s.off; /* a narrower arc than the side view: the ax comes over from behind */
  ctx.save();ctx.globalAlpha=clamp(Math.min(u*6,(1-u)*5));TOOLS.drawAx(ctx,S.ax-1,s.hp[0],s.hp[1]-P.lift*s.size,s.size,ang,{mirror:s.side<0,glint:Math.max(0,1-Math.abs(u-TOOLS.HIT)*9)});ctx.restore()}
function drawVP(){const T=now(),dt=Math.min(.05,(T-lastT)/1000);for(let i=VP.length-1;i>=0;i--){const p=VP[i],age=(T-p.t0)/1000;if(age<0)continue;if(age>p.life){VP.splice(i,1);continue}
  const al=clamp((p.life-age)/.35);if(p.leaf){p.vy+=260*dt;p.vy*=.985;p.vx*=.98;p.x+=(p.vx+Math.sin(age*5+p.ph)*40)*dt;p.y+=p.vy*dt;p.a+=p.vr*dt;const sp=leafSprite(p.leaf,p.col),k=p.s/LEAF_S;ctx.save();ctx.globalAlpha=al;ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.drawImage(sp,-sp.width/2*k,-sp.height/2*k,sp.width*k,sp.height*k);ctx.restore()}
  else if(p.chip){p.vy+=900*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.vr*dt;ctx.save();ctx.globalAlpha=al;ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle="#e6d2a0";ctx.fillRect(-p.s/2,-p.s/5,p.s,p.s/2.5);ctx.restore()}
  else{p.vy+=700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.fillStyle=`rgba(255,230,150,${al})`;ctx.fillRect(p.x-1.5,p.y-1.5,3,3)}}}
/* sounds */
function sfxChop(last){if(!ac)return;const t=ac.currentTime+.005;noiseHit(t,.11,.55,"lowpass",900,sfxBus,1.5);tone(120,t,.02,"sine",.3,sfxBus,{a:.002,r:.12,slide:55});noiseHit(t+.03,.3,.12,"highpass",3500,sfxBus,.7);if(last)[.12,.22,.36].forEach(d=>noiseHit(t+d,.35,.1,"highpass",2500,sfxBus,.6))}
function sfxClang(){if(!ac)return;const t=ac.currentTime+.005;[1180,1730,2470,3310].forEach((f,i)=>tone(f,t,.01,"sine",.09/(i+1),sfxBus,{a:.001,r:.5-i*.08}));noiseHit(t,.06,.3,"bandpass",4800,sfxBus,3)}
/* (8 Dec 2026) creature growls: eight variations a kind, never the same one twice running; and the loot jingle */
const GRUNTS=[[1,.7,.32,"sawtooth"],[1.12,.78,.26,"sawtooth"],[.9,.62,.42,"square"],[1.25,.9,.2,"sawtooth"],[.82,.7,.5,"triangle"],[1.05,.6,.36,"square"],[.95,1.15,.28,"sawtooth"],[1.18,.66,.34,"triangle"]];let GRUNTLAST=-1;
function creatureGrunt(kind){if(!ac)return;let k;do k=Math.floor(Math.random()*GRUNTS.length);while(k===GRUNTLAST);GRUNTLAST=k;const[g0,g1,dur,type]=GRUNTS[k],base={harpy:430,basilisk:170,minotaur:82,manticore:120,hydra:105}[kind]||130,t=ac.currentTime+.01;
 const o=ac.createOscillator(),fl=ac.createBiquadFilter(),g=ac.createGain(),lfo=ac.createOscillator(),lg=ac.createGain();o.type=type;o.frequency.setValueAtTime(base*g0,t);o.frequency.exponentialRampToValueAtTime(base*g1,t+dur);
 lfo.frequency.value=18+k*3;lg.gain.value=base*.06;lfo.connect(lg);lg.connect(o.frequency);fl.type="lowpass";fl.frequency.value=base*5;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(fl);fl.connect(g);g.connect(sfxBus);o.start(t);lfo.start(t);o.stop(t+dur+.05);lfo.stop(t+dur+.05);noiseHit(t,dur*.8,kind==="basilisk"?.18:.07,"bandpass",kind==="basilisk"?3000:base*6,sfxBus,2)}
function sfxLoot(){if(!ac)return;const t=ac.currentTime+.01;[0,.06,.12,.2,.3].forEach((d,i)=>tone(mtof(84+[0,4,7,12,16][i]),t+d,.04,"triangle",.09,sfxBus,{a:.002,r:.35}));noiseHit(t,.15,.08,"highpass",6000,sfxBus,.7)}
function sfxRustle(){if(!ac)return;const t=ac.currentTime+.005;[0,.08,.17].forEach(d=>noiseHit(t+d,.22,.1,"highpass",3200,sfxBus,.6))}
/* the tool slot: the ax you carry; tap it to see what it is */
function axIcon(){bagIcon();const b=document.getElementById("toolb");if(!b)return;b.style.display=S.ax&&!scholar()&&(scene==="doors"||scene==="hall"||scene==="map")?"":"none";const c=b.querySelector("canvas");if(!c||!S.ax||!window.TOOLS)return;
  const g=c.getContext("2d"),k=c.width;g.clearRect(0,0,k,k);const keep=ctx;ctx=g;try{TOOLS.drawAx(g,S.ax-1,k*.2,k*.97,k*1.08,.72)}finally{ctx=keep}b.title=axT().name}
function axCard(){const a=axT();if(!a)return;const nx=TOOLS.AXES[S.ax],need=nx?AXUP[S.ax]:0;
  plq.innerHTML=`<canvas id="axc" width="200" height="160" style="width:200px;height:160px"></canvas><h2>${esc(a.name)}</h2><div class="d">${esc(a.metal)} head, ${esc(a.wood)} haft</div><div class="a">${esc(a.desc)}</div><div class="src">Blows: ${VINEBAND.map(b=>`${esc(VINES.KINDS[b[1]].title)} ${axStrikes(b[0])}`).join(" · ")}</div>${nx?`<div class="src">${esc(nx.name)} after ${need} locks · ${S.solved.length}/${need}</div>`:""}<div class="x">Tap to close</div>`;
  plq.style.display="block";PLQ=true;const g=document.getElementById("axc").getContext("2d");TOOLS.drawAx(g,S.ax-1,62,152,180,.95);sfxChime(false)}

/* on a computer, the pointer becomes the ax over vines it can cut */
let AXCUR={};function axCursor(x,y){let on=false;if(S.ax&&!SW){if(scene==="doors"){const D=doorLayout();if(y>D.y0&&y<D.y0+D.dh&&x>D.x0&&x<D.x0+D.tw)on=vined(x<D.x0+D.lw?1:4)}else if(scene==="hall")on=hallHits.some(h=>h.kind==="door"&&h.st!=="open"&&vined(h.id)&&inPoly([x,y],h.poly))}
  if(on&&!AXCUR[S.ax]){const c=document.createElement("canvas");c.width=c.height=40;TOOLS.drawAx(c.getContext("2d"),S.ax-1,24,38,38,-.7,{mirror:true});AXCUR[S.ax]=`url(${c.toDataURL()}) 6 10, pointer`}
  cv.style.cursor=on?AXCUR[S.ax]:(scene==="doors"&&(axSpotHit(x,y)||swordSpotHit(x,y))?"pointer":"")}

const KEYS=new Set();
addEventListener("keydown",e=>{if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"))return;const k=e.key.toLowerCase();if(scene==="hall"&&!MENU&&!SHOP&&!(typeof PEG!=="undefined"&&PEG)&&!(typeof KN!=="undefined"&&KN)&&!(typeof HAN!=="undefined"&&HAN)&&!(typeof OBS!=="undefined"&&OBS)&&["up","down","left","right"].includes(EN.keys.action(k))){KEYS.add(k);e.preventDefault()}});
addEventListener("keyup",e=>KEYS.delete(e.key.toLowerCase()));addEventListener("blur",()=>KEYS.clear());


/* ---------- room types ----------
   Every hall is a room of one type, chosen at random the first time you walk into it after solving its lock, and kept:
   corridor (stone, paintings), greenhouse (glass walls and roof, grass, a flagstone path, beds of plants along the walls)
   or library (panelled walls of bookshelves, wall-to-wall carpet, armchairs and side tables with lamps).
   All rooms share the corridor's view and its doors, and you can walk them. Art: plants.js, furniture.js (Art-Assets). */
const ROOMTYPES=["corridor","greenhouse","library","bedroom","kitchen"];
/* (27 Nov 2026) the words: a proposition is a door lock, not a room; a room is one of five types, and "hall" is one of them
   (the long stone room with statues, paintings and lights, called "corridor" in the code and in world.js). roomName gives
   the word the player sees. */
const ROOMNAMES={corridor:"hall",greenhouse:"greenhouse",library:"library",bedroom:"bedroom",kitchen:"kitchen"},roomName=n=>ROOMNAMES[roomType(n)]||roomType(n);
const ROOMLOOK={greenhouse:{wl:[150,190,170],wr:[140,182,162],ce:[178,208,212],fa:[86,130,60],fb:[78,120,54],far:[150,186,168],rug:null,win:false},
  bedroom:{wl:[184,166,146],wr:[176,158,138],ce:[160,146,130],fa:[120,100,80],fb:[112,94,76],far:[184,166,146],rug:null,win:false},
  kitchen:{wl:[206,186,150],wr:[198,178,142],ce:[150,120,90],fa:[150,90,60],fb:[140,84,56],far:[206,186,150],rug:null,win:false},
  library:{wl:[92,60,38],wr:[86,56,36],ce:[66,44,30],fa:[118,38,40],fb:[110,34,38],far:[92,60,38],rug:[46,52,96],win:false}};
function roomType(n){const r=WR(n);return r&&ROOMTYPES.includes(r.kind)?r.kind:"corridor"} /* fixed by the building plan (world.js) */
/* a junction greenhouse's garden: its seed and its size, fixed in the plan */
let CAM={x:0,z:0,target:null};
/* looking around (25 Nov 2026, ENGINE.look): L toggles look mode (pointer lock: move the mouse to turn, forward to look up,
   a click acts on what is under the crosshair, Esc stops); holding the right mouse button looks too; so does a pad's right
   stick. The room renderer moves its vanishing point (shearing), clamped by the engine to angles that still look right. */
const VIEW={yaw:0,pitch:0,ty:0,tp:0};let VIEWT=0,LOOKHINT=false;
/* pinch to zoom in rooms (2 Dec 2026): two fingers together widen the view (HZOOM below 1), so a door close by takes less of the screen; apart, back towards normal. The mouse wheel does the same. */
let HZOOM=1,PINCH=null,PINCHT=0;
function hallCentre(){const f=Math.min(W,H)*.62*HZOOM,sh=EN.look.shear({yaw:0,pitch:VIEW.pitch},f);return[W/2,H*.47+sh[1],f]}
function lookStep(){const t=now(),dt=Math.min(.05,(t-(VIEWT||t))/1000);VIEWT=t;const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[];if(typeof LOOKSTICK!=="undefined"&&LOOKSTICK.on&&typeof lookFeed==="function")lookFeed(LOOKSTICK.x*EN.look.STICK*dt/EN.look.SENS,LOOKSTICK.y*EN.look.STICK*dt/EN.look.SENS);for(const g of pads){const rx=g.axes[2]||0,ry=g.axes[3]||0;if(Math.hypot(rx,ry)>.2&&typeof lookFeed==="function")lookFeed(rx*EN.look.STICK*dt/EN.look.SENS,ry*EN.look.STICK*dt/EN.look.SENS)}EN.look.step(VIEW,dt)}
const looking=()=>document.pointerLockElement===cv;
/* (27 Nov 2026) look all the way round: hold the right mouse button (or L) and keep moving the mouse. The view pans up to 45°
   either way; past that it turns a quarter, to face the next wall, and pans on from the other side, so you can turn a full
   circle in any room. You stay where you stand (the camera is placed again in the room for the new facing). */
const LOOK_YAW=Math.PI/4;window.ENGINE.look.MAX_YAW=LOOK_YAW;
function lookFeed(dx,dy){EN.look.feed(VIEW,0,dy);VIEW.ty+=dx*EN.look.SENS;
 while(VIEW.ty>LOOK_YAW){lookTurn(1);VIEW.ty-=Math.PI/2;VIEW.yaw-=Math.PI/2}while(VIEW.ty<-LOOK_YAW){lookTurn(-1);VIEW.ty+=Math.PI/2;VIEW.yaw+=Math.PI/2}}
function lookTurn(d){if(scene!=="hall")return;const F=curView().F,R=[-F[1],F[0]],nF=d>0?R:[-R[0],-R[1]],p=toP(vframe(hallId,F),CAM.x,CAM.z);
 RV[hallId]=viewOf(hallId,nF);delete LEDGES[hallId];const q=toV(vframe(hallId,nF),p),G=roomGeo(hallId);CURG=G;
 CAM.x=clamp(q.x,-(G.RW-.3),G.RW-.3);CAM.z=clamp(q.z,0,Math.max(0,G.RL-.3));CAM.target=null;STRIP.in=false}
function lookToggle(){if(scene!=="hall")return;if(looking())document.exitPointerLock();else{try{cv.requestPointerLock()}catch(e){}}}
function hallMove(){const dt=Math.min(.05,(now()-lastT)/1000);let ix=0,iz=0;if(held("left"))ix--;if(held("right"))ix++;if(held("up"))iz++;if(held("down"))iz--;
  if(typeof TL!=="undefined"&&TL&&TL.walk){iz++;if(TL.steer)lookFeed(TL.steer*1.3*dt/EN.look.SENS,0)} /* hold to walk, steering by the finger (game/ui.js) */
  const pads=navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[];if(typeof STICK!=="undefined"&&STICK.on){ix+=STICK.x;iz-=STICK.y}for(const g of pads){const ax=g.axes[0]||0,ay=g.axes[1]||0;if(Math.hypot(ax,ay)>.22){ix+=ax;iz-=ay}const b=i=>g.buttons[i]&&g.buttons[i].pressed;if(b(14))ix--;if(b(15))ix++;if(b(12))iz++;if(b(13))iz--}
  if(ix||iz){CAM.target=null;const C=Math.cos(VIEW.yaw),Sn=Math.sin(VIEW.yaw),a=ix,b=iz;ix=a*C+b*Sn;iz=-a*Sn+b*C}else if(CAM.target){const dx=CAM.target[0]-CAM.x,dz=CAM.target[1]-CAM.z,d=Math.hypot(dx,dz);if(d<.05)CAM.target=null;else{ix=dx/d;iz=dz/d}}
  const m=Math.hypot(ix,iz)||1,sp=2.6*bootSpeed()*(typeof SPRINT!=="undefined"&&SPRINT?1.7:1)*dt/Math.max(1,m);stepWithLedges(CAM.x+ix*sp,CAM.z+iz*sp,dt)}
/* a tap on the floor walks you there */
function hallFloorTap(x,y){const[vx,vy,f]=hallCentre();if(y<=vy+8)return;const d=(1.1+PLY.y)*f/(y-vy),rt=(x-vx)*d/f,C=Math.cos(VIEW.yaw),Sn=Math.sin(VIEW.yaw),g=Math.max(0,d-1)/d,dx=(rt*C+d*Sn)*g,dz=(-rt*Sn+d*C)*g;CAM.target=[clamp(CAM.x+dx,-(CURG.RW-.45),CURG.RW-.45),clamp(CAM.z+dz,0,Math.max(0,CURG.RL-.6))]}
/* floors and walls that differ by room */
function roomSurfaces(RT,pr,col,quad,f,Zr,t){const FY=1.1,CY=-1.75,ZN=.4,RW=CURG.RW,RL=CURG.RL,CZ=CAM.z,a=-CZ,b=RL-CZ,XS=RW/1.5;
  if(RT==="greenhouse"){ /* glazing bars on the walls and the roof (through the camera), then the beds, path and grass */
    ctx.strokeStyle="rgba(232,248,240,.75)";ctx.lineWidth=1.5;ctx.beginPath();
    for(let z=0;z<=RL;z+=.5){const r=z-CZ;for(const sd of[-1,1])line3([sd*RW,FY,r],[sd*RW,CY,r]);line3([-RW,CY,r],[RW,CY,r])}
    for(const y of[-.3,-1.1])for(const sd of[-1,1])line3([sd*RW,y,a],[sd*RW,y,b]);for(const x of[-.75,0,.75])line3([x*XS,CY,a],[x*XS,CY,b]);
    for(let x=-RW;x<=RW+1e-6;x+=.5)for(const z of[a,b])line3([x,FY,z],[x,CY,z]);ctx.stroke();
    drawGround(pr,col,quad,f,CZ,ZN,XS,FY); /* beds, path and grass: fixed in the room (27 Nov 2026) */
    const lg=ctx.createLinearGradient(0,0,0,H*.5);lg.addColorStop(0,"rgba(220,245,255,.18)");lg.addColorStop(1,"rgba(220,245,255,0)");ctx.fillStyle=lg;ctx.fillRect(0,0,W,H*.5)}
  else if(RT==="library"){ /* a dado rail all round */
    ctx.strokeStyle="rgba(200,160,90,.45)";ctx.lineWidth=1.5;ctx.beginPath();for(const sd of[-1,1])line3([sd*RW,.2,a],[sd*RW,.2,b]);for(const z of[a,b])line3([-RW,.2,z],[RW,.2,z]);ctx.stroke()}}
/* furniture and plants that differ by room */
/* (8 Dec 2026, 60-30-10) a library's bookshelves take the colours of its rug, a little brighter, so shelves and rug read
   as one family (owner: brighten the shelves rather than darken the rug) */
const SHELF={},shelfImg=seed=>{const un=!scholar()&&!(S.shelvesRead||{})[seed],lib=roomType(hallId)==="library"&&FLOORS.carpetPal,k=seed+(un?"u":"")+(lib?"L"+hallId:"");rTouch("SHELF",k);return SHELF[k]||(SHELF[k]=FURNITURE.bookshelf(220,380,seed,un,lib?{pal:FLOORS.carpetPal(hallId*29+5),bright:.22}:null))};
function shelfOnWall(pr,col,s,za,zb,seed){const HW=1.49,ya=-1.0,yb=1.1,img=shelfImg(seed),iw=img.width,ih=img.height,at=(u,v)=>pr(s*HW,ya+v*(yb-ya),s<0?za+u*(zb-za):zb-u*(zb-za)),N=8;
  for(let i=0;i<N;i++){const u0=i/N,u1=(i+1)/N,TL=at(u0,0),TR=at(u1,0),BL=at(u0,1),ux=[(TR[0]-TL[0])/(iw/N),(TR[1]-TL[1])/(iw/N)],vy=[(BL[0]-TL[0])/ih,(BL[1]-TL[1])/ih];
    ctx.save();poly([TL,at(Math.min(1,u1+.01),0),at(Math.min(1,u1+.01),1),BL]);ctx.clip();ctx.transform(ux[0],ux[1],vy[0],vy[1],TL[0]-ux[0]*u0*iw,TL[1]-ux[1]*u0*iw);const sx=Math.max(0,Math.floor(u0*iw)-1),sw=Math.min(iw-sx,Math.ceil(iw/N)+4);ctx.drawImage(img,sx,0,sw,ih,sx,0,sw,ih);ctx.restore()}
  const zc=(za+zb)/2;ctx.fillStyle=`rgba(0,0,0,${clamp(1-Math.exp(-(zc-1)*.15)*1.15,0,.8)})`;poly([at(0,0),at(1,0),at(1,1),at(0,1)]);ctx.fill();if(!scholar())hallHits.push({kind:"shelf",seed,poly:[at(0,0),at(1,0),at(1,1),at(0,1)]})}


/* ---------- room sizes, indoor floors and bedrooms ----------
   Rooms differ in width (and bedrooms are square): roomGeo(n) gives the half-width RW and the length RL, in metres.
   The hall's layout (doors, lights, paintings, statues) is designed on a 3 m × 13 m corridor; drawHall stretches it
   across (XS) and along (ZS) to fit each room. Every room that is not a greenhouse has an indoor floor from
   floors.js (stone or wood), drawn one screen row at a time so it stays true in perspective, with a carpet on it. */
let CURG={RW:1.5,RL:13};
/* (27 Nov 2026, fixed rooms) a room is as wide and as deep as its cells on the plan: every cell is CELLM metres square, so
   a room keeps its size whichever way you face; roomGeo gives the half-width RW and the depth RL for a view (F, or the
   way you face now). axis is "x" or "y", the plan's axis you look along.
   Everything in a room has one place in it (in metres from the room's north-west corner, "plan" coordinates), worked
   out once from the room's number in its canonical view (looking down its length, east or south: canonF) and kept.
   vframe/toV/toP turn plan metres into the view's x (across, 0 in the middle, + to your right) and z (down the room
   from the wall behind you) and back. fitView(n,o) moves an object kept in view coordinates (o.x, o.z, o.vf = the view
   it is in) to where the same spot is in the current view. */
const CELLM=3.3;
const roomM=n=>{const b=WBOX[n];return[(b[2]-b[0])*CELLM,(b[3]-b[1])*CELLM]};
const canonF=n=>{const[a,b]=roomM(n);return a>=b?[1,0]:[0,1]};
const viewF=n=>RV[n]?RV[n].F:canonF(n),fkey=F=>F.join(",");
function vframe(n,F){const[Wx,Wy]=roomM(n),R=[-F[1],F[0]],cs=[[0,0],[Wx,0],[0,Wy],[Wx,Wy]],fs=cs.map(c=>vdot(c,F)),rs=cs.map(c=>vdot(c,R));return{F,R,loF:Math.min(...fs),cR:(Math.min(...rs)+Math.max(...rs))/2}}
const toV=(fr,p)=>({x:vdot(p,fr.R)-fr.cR,z:vdot(p,fr.F)-fr.loF});
const toP=(fr,x,z)=>[fr.F[0]*(z+fr.loF)+fr.R[0]*(x+fr.cR),fr.F[1]*(z+fr.loF)+fr.R[1]*(x+fr.cR)];
function fitView(n,o,F){F=F||viewF(n);const k=fkey(F);if(!o||o.vf===k)return o;if(o.vf){const p=toP(vframe(n,o.vf.split(",").map(Number)),o.x,o.z),v=toV(vframe(n,F),p);o.x=v.x;o.z=v.z}o.vf=k;return o}
function roomGeo(n,F){const r=WR(n);if(!r)return{RW:1.5,RL:13,axis:"x"};F=Array.isArray(F)?F:viewF(n);const[Wx,Wy]=roomM(n),ax=F[0]?"x":"y";
  return{RW:(ax==="x"?Wy:Wx)/2,RL:ax==="x"?Wx:Wy,axis:ax}}
const FLOORTEX={};
/* (27 Nov 2026) floors by the book's depth: the rooms of proofs 1-12 are sandstone, 13-24 aventurine, 25-36 marble and
   37-48 Salamanca golden sandstone. A room's proofs are its own lock (a lock room) or the locks in its walls (a connecting
   room; one with none takes the part of the book the house was growing at). Kitchens are always black and white linoleum.
   Greenhouses keep their grass and beds; their flagstone path is cut from the band's stone. */
const roomBand=n=>Math.min(3,Math.floor((clamp(hostsOf(n).length?Math.min(...hostsOf(n)):lvl(n),1,48)-1)/12));
const BANDSTONE=[{name:"sandstone",pal:[[214,185,140],[201,168,119],[221,195,154],[191,156,108]],ashlar:1},
 {name:"aventurine",pal:[[74,128,92],[62,112,80],[88,142,104],[54,98,70]],sparkle:1},
 {name:"marble",pal:[[236,234,228],[226,224,218],[244,242,238],[214,212,206]],veins:[120,120,124]},
 {name:"Salamanca golden sandstone",pal:[[214,160,72],[200,146,62],[226,174,88],[186,132,54]],ashlar:1,veins:[168,92,40]}];
function bandFloor(b,wU,lU,ppu,seed){const c=document.createElement("canvas");c.width=Math.max(4,Math.round(wU*ppu));c.height=Math.max(4,Math.round(lU*ppu));const g=c.getContext("2d"),R=rng(seed),W0=c.width,H0=c.height,P=BANDSTONE[b],rc=a=>`rgb(${a.map(v=>Math.round(v)).join(",")})`,pk=()=>P.pal[Math.floor(R()*P.pal.length)];
 g.fillStyle=rc(P.pal[3].map(v=>v*.55));g.fillRect(0,0,W0,H0);const gr=Math.max(1,ppu*.03);
 const slab=(x,y,w,h)=>{const a=pk(),d=(R()-.5)*14;g.fillStyle=rc(a.map(v=>v+d));g.fillRect(x+gr/2,y+gr/2,w-gr,h-gr);const sh=g.createLinearGradient(x,y,x+w,y+h);sh.addColorStop(0,"rgba(255,250,235,.12)");sh.addColorStop(1,"rgba(0,0,0,.1)");g.fillStyle=sh;g.fillRect(x+gr/2,y+gr/2,w-gr,h-gr);
  if(P.ashlar)for(let i=0;i<w*h/60;i++){g.fillStyle=R()<.5?"rgba(90,60,20,.12)":"rgba(255,240,210,.12)";g.fillRect(x+R()*w,y+R()*h,1+R()*2,1)}
  if(P.sparkle)for(let i=0;i<w*h/45;i++){g.fillStyle=R()<.6?"rgba(220,255,230,.55)":"rgba(30,60,40,.25)";g.fillRect(x+R()*w,y+R()*h,1,1)}
  if(P.veins){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.strokeStyle=`rgba(${P.veins.join(",")},${P.ashlar?.35:.45})`;for(let k=0;k<1+R()*2;k++){g.lineWidth=.6+R()*1.2;g.beginPath();let px=x+R()*w,py=y;g.moveTo(px,py);while(py<y+h){px+=(R()-.5)*ppu*.35;py+=ppu*.12;g.lineTo(px,py)}g.stroke()}g.restore()}};
 if(P.ashlar){for(let v=0;v<lU;){const rh=.45+R()*.35;let u=-R()*.6;while(u<wU){const L=.5+R()*.8;slab(u*ppu,v*ppu,L*ppu,rh*ppu);u+=L}v+=rh}}
 else{const q=b===1?.6:1.0;for(let v=0;v<lU;v+=q)for(let u=-(wU%q)/2;u<wU;u+=q)slab(u*ppu,v*ppu,q*ppu,q*ppu)}
 return c}
function linoFloor(wU,lU,ppu){const c=document.createElement("canvas");c.width=Math.max(4,Math.round(wU*ppu));c.height=Math.max(4,Math.round(lU*ppu));const g=c.getContext("2d"),q=.3*ppu;
 for(let y=0,j=0;y<c.height;y+=q,j++)for(let x=c.width/2-Math.ceil(c.width/2/q)*q,i=0;x<c.width;x+=q,i++){g.fillStyle=(i+j)%2?"#d9d3c5":"#4a4a52"; /* (8 Dec 2026) the classic checkers, softened so the stove leads */g.fillRect(x,y,q+.5,q+.5)}
 const sh=g.createLinearGradient(0,0,c.width,0);sh.addColorStop(0,"rgba(255,255,255,0)");sh.addColorStop(.5,"rgba(255,255,255,.08)");sh.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=sh;g.fillRect(0,0,c.width,c.height);return c}
/* (27 Nov 2026) the floor is fixed in the room too: it is made once in the room's canonical view, with its rug woven in,
   and turned to the way you face (a quarter, half or three-quarter turn of the same picture), so the stones and the rug
   stay where they are when you turn round */
function indoorFloor(n,RT,G,hasRug){const F=viewF(n),key=n+RT+fkey(F);rTouch("FLOORTEX",key);rTouch("FLOORTEX","base"+n+RT);if(FLOORTEX[key])return FLOORTEX[key];const ppu=40,kind=RT==="kitchen"?"lino":BANDSTONE[roomBand(n)].name;
  const bk="base"+n+RT;let base=FLOORTEX[bk];
  if(!base){const Fc=canonF(n),Gc=roomGeo(n,Fc),c=RT==="kitchen"?linoFloor(2*Gc.RW,Gc.RL,ppu):bandFloor(roomBand(n),2*Gc.RW,Gc.RL,ppu,n*17+3);let rug=null;
   if(RT==="bedroom")rug={x0:-Gc.RW*.45,x1:Gc.RW*.45,z0:Gc.RL*.28,z1:Gc.RL*.72};else if(RT==="library")rug={x0:-(Gc.RW-1.0),x1:Gc.RW-1.0,z0:1.2,z1:Gc.RL-1.6};else if(hasRug&&RT!=="kitchen")rug={x0:-.42,x1:.42,z0:1.3,z1:Math.max(1.6,Gc.RL-1.3)};
   if(rug&&rug.x1>rug.x0&&rug.z1>rug.z0){const rc=FLOORS.carpet(rug.x1-rug.x0,rug.z1-rug.z0,ppu,n*29+5);c.getContext("2d").drawImage(rc,(rug.x0+Gc.RW)*ppu,rug.z0*ppu)}
   base=FLOORTEX[bk]={c,Fc,Gc}}
  /* turn the canonical picture into this view: canonical pixel (u, v) is plan point toP(frc, u/ppu - RWc, v/ppu); here it is at ((x + RW)·ppu, z·ppu) */
  const frc=vframe(n,base.Fc),fr=vframe(n,F),at=(u,v)=>{const q=toV(fr,toP(frc,u/ppu-base.Gc.RW,v/ppu));return[(q.x+G.RW)*ppu,q.z*ppu]},o=at(0,0),ax=at(1,0),ay=at(0,1);
  const c=document.createElement("canvas");c.width=Math.max(4,Math.round(2*G.RW*ppu));c.height=Math.max(4,Math.round(G.RL*ppu));const g=c.getContext("2d");g.setTransform(ax[0]-o[0],ax[1]-o[1],ay[0]-o[0],ay[1]-o[1],o[0],o[1]);g.drawImage(base.c,0,0);
  return FLOORTEX[key]={c,ppu,rug:null,kind}}
/* a bedroom's furnishings, chosen once per room: 1 or 2 beds (a bunk bed is one), a nightstand by each,
   maybe a mobile, a bookcase, an armchair, the statues */
const BEDL={};
function bedLayout(n){if(BEDL[n])return BEDL[n];const R=rng(n*577+9),p=a=>a[Math.floor(R()*a.length)];
  return BEDL[n]={beds:R()<.5?2:1,t1:p(BEDROOM.BEDS),t2:p(BEDROOM.BEDS),light1:p(BEDROOM.LIGHTS),light2:p(BEDROOM.LIGHTS),mobile:R()<.65?p(BEDROOM.MOBILES):null,shelf:R()<.5,chair:R()<.5,statue:R()<.5,side:R()<.5?-1:1}}

/* ---------- items in rooms, chests, and the bag (25 Nov 2026) ----------
   Every room holds 1–3 items, chosen once per room by weights for its room type (KINDROOMS, or an item's own
   `rooms`; 0 keeps it out of a room type). About one room in three has a chest: open it for coins (coinRoll) and one
   random item; once empty it can be picked up and placed in another room like any item. The bag holds bagSize() items
   (coins are a count; worn clothes don't take space). Items can be used (scrolls inside their locks), dropped where
   you stand and picked up again. Art: items.js (Art-Assets). Saved: S.taken, S.opened, S.drops. */
/* the bag's size comes from the backpack you carry (S.pack): the satchel you start with (16), then the Rucksack (24)
   and the Expedition Pack (32), each bought once at the statue shop (after Stardew Valley's Large and Deluxe Packs).
   A backpack is not a bag item: buying one swaps it in. Art: items.js backpack. */
const PACKS=[["backpack-satchel",16],["backpack-rucksack",24],["backpack-expedition",32]];
const bagSize=()=>(PACKS.find(p=>p[0]===S.pack)||PACKS[0])[1],nextPack=()=>PACKS[PACKS.findIndex(p=>p[0]===(S.pack||PACKS[0][0]))+1];
const KINDROOMS={scroll:{library:3,corridor:1,bedroom:1,greenhouse:0},necklace:{bedroom:3,library:1,corridor:1,greenhouse:0},ring:{bedroom:3,library:1,corridor:1,greenhouse:0},crown:{bedroom:2,library:1,corridor:1,greenhouse:0},
 sword:{corridor:2,bedroom:1,library:0,greenhouse:0},cape:{bedroom:3,corridor:1,library:0,greenhouse:0},gloves:{bedroom:2,corridor:1,library:1,greenhouse:1},boots:{bedroom:3,corridor:1,library:0,greenhouse:0},shirt:{bedroom:2,corridor:1,library:0,greenhouse:0},pants:{bedroom:2,corridor:1,library:0,greenhouse:0},
 treasure:{corridor:2,library:2,bedroom:1,greenhouse:1},soil:{greenhouse:3,corridor:0,library:0,bedroom:0,kitchen:0},cooking:{corridor:0,library:0,bedroom:0,greenhouse:0,kitchen:0},food:{corridor:0,library:0,bedroom:0,greenhouse:0},potion:{greenhouse:3,corridor:1,library:1,bedroom:1},tool:{corridor:0,library:0,bedroom:0,greenhouse:0}};
const ITEMROOMS={"necklace-fire-powerful":{corridor:.15,library:.15,bedroom:.3,greenhouse:.1,kitchen:.1},"necklace-poison-powerful":{corridor:.15,library:.15,bedroom:.3,greenhouse:.1,kitchen:.1},"necklace-heal-reckless":{corridor:.1,library:.1,bedroom:.2,greenhouse:.1,kitchen:.05},"potion-strongest":{greenhouse:1,corridor:.3,library:.3,bedroom:.3,kitchen:0},"potion-weak":{kitchen:0},"potion-strong":{kitchen:0},"health-minor":{corridor:1.5,library:1,bedroom:1.5,greenhouse:1,kitchen:1.5},"health-greater":{corridor:.7,library:.6,bedroom:.8,greenhouse:.5,kitchen:.8},"health-supreme":{corridor:.2,library:.2,bedroom:.25,greenhouse:.15,kitchen:.25},"backpack-rucksack":{corridor:0,library:0,bedroom:0,greenhouse:0,kitchen:0},"backpack-expedition":{corridor:0,library:0,bedroom:0,greenhouse:0,kitchen:0},map:{library:3,corridor:1,bedroom:0,greenhouse:0},astrolabe:{library:3},compass:{library:3},straightedge:{library:3},hourglass:{library:2,bedroom:2},lamp:{library:2,bedroom:2},amphora:{greenhouse:2,corridor:2},tile:{greenhouse:2},"crown-elements":{corridor:0,library:0,bedroom:0,greenhouse:0}};
/* the ax upgrades can also be found (tiered: iron 20–40, starmetal 30–48); picking one up swaps it for your ax */
Object.assign(ITEMROOMS,{"iron-ax":{corridor:.5,library:.3,bedroom:.3,greenhouse:.5,kitchen:.2},"starmetal-ax":{corridor:.35,library:.2,bedroom:.2,greenhouse:.35,kitchen:.1}});
const itemById0=id=>id==="amphora-burnt"?Object.assign({},ITEMS.find(x=>x.id==="amphora"),{id,name:"Scorched Amphora",price:0,desc:"Blackened where the fire caught it. It stays here and takes the flames; a weapon or the ax would break it."}):/^bust-\d+$/.test(id)?Object.assign({},ITEMS.find(x=>x.id==="bust"),{id,count:+id.slice(5),name:`Statue Fragments (${id.slice(5)})`}):id==="chest"?{id:"chest",kind:"container",name:"Chest",price:12,desc:"Empty now. Carry it and set it down in any room."}:ITEMS.find(x=>x.id===id)||foodItem(id);
const itemById=id=>{const it=itemById0(id),k=String(id||"").replace(/@\d+$/,""),o=ITEMCSV[k];return it&&o?Object.assign({},it,o):it};
/* food from the greenhouse (25 Nov 2026): harvested, not found. A raw potato must be cooked (in the Bag, in any room:
   over its lamps or torches) before it can be eaten; other produce is eaten as it is. Art: items.js potato / produce. */
function foodItem(id){id=String(id||"");const sk=id.match(/^potato-(red|purple|brown)$/),H0=EN&&EN.cook;
 if(sk)return{id,kind:"food",ingredient:1,name:`Raw Potato (${sk[1]})`,price:3,desc:"Fresh from the soil, eyes and all. An ingredient: cook it in a kitchen oven or a cauldron over a greenhouse campfire."};
 if(id==="potato-baked")return{id,kind:"food",name:"Baked Potato",price:6,hp:14,desc:"Split open and steaming, with a pat of butter."};
 if(id==="burnt")return{id,kind:"food",name:"Burnt Lump",price:0,hp:2,desc:"It was food once. Edible, just."};
 const dr=id.match(/^dish-(.+)$/);if(dr){const r=EN.cook.RECIPES.find(x=>x.id===dr[1]);if(r)return{id,kind:"food",name:r.name,price:4+r.needs.length*4,hp:r.hp,desc:`Cooked from ${r.needs.map(n=>n.replace(/_/g," ")).join(", ")}.`}}
 const ck=id.match(/^cooked-(.+)$/),PC=ck&&window.PLANTS&&PLANTS.byId[ck[1]];if(PC)return{id,kind:"food",name:"Cooked "+PC.common_name.toLowerCase(),price:5,hp:EN.cook.COOKED_HP,desc:"Roasted until tender."};
 const m=id.match(/^produce-(.+)$/),P=m&&window.PLANTS&&PLANTS.byId[m[1]];if(P){const H=PLANTS.harvest(P);return{id,kind:H.food?"food":"flower",ingredient:H.ingredient?1:0,name:P.common_name+({fruit:"",root:"",flower:" (flowers)",leaf:" (leaves)"}[H.part]||""),price:2,hp:H.food&&!H.ingredient?EN.cook.RAW_HP:0,
  desc:H.ingredient?`The ${H.part} of a ${P.common_name.toLowerCase()} plant. An ingredient: it must be cooked before it can be eaten.`:H.food?`The ${H.part} of a ${P.common_name.toLowerCase()} plant, good to eat as it is.`:`Flowers from a ${P.common_name.toLowerCase()} plant: pretty, not food.`}}
 const wm=id.match(/^(weapon-[a-z]+-[a-z]+)(?:@(\d+))?$/),w=wm&&EN.combat.weapon(wm[1]);if(w){const left=wm[2]!=null?+wm[2]:w.dur,st=EN.combat.wear(left,w.dur);return{id,kind:"weapon",name:w.name+(st==="perfect"?"":` (${st})`),price:Math.max(1,Math.round(w.price*(.3+.7*left/w.dur))),dur:w.dur,left,desc:`${w.dmg} damage, reach ${w.reach} m. ${left} of ${w.dur} uses left.`}}
 if(id==="firewood")return{id,kind:"fuel",name:"Firewood",price:EN.fuel.FIREWOOD_PRICE,desc:"A split log. A cauldron dish takes 2."};
 return null}
function itemW(it,RT,n){if(it.find||it.id==="bust"||!tierOK(it,n))return 0; /* the speed boots are one-time finds (BOOTFIND), never random */const w=(ITEMROOMS[it.id]||{})[RT];if(it.id==="crown-elements"&&RT!=="greenhouse")return .3;return w!=null?w:((KINDROOMS[it.kind]||{})[RT]??1)}
/* the pool (2 Dec 2026): every item, plus the rows of items.csv with room weights that are not in ITEMS (cooked food,
   weapons): cooked food is found in kitchens. Raw produce only grows on greenhouse plants. */
function itemPool(){const ids=new Set(ITEMS.map(i=>i.id)),out=[...ITEMS];for(const id in ITEMCSV)if(!ids.has(id)&&(ITEMROOMS[id]||ITEMCSV[id].only)&&!/^(produce|potato-(red|purple|brown))/.test(id)){const it=itemById(id);if(it)out.push(it)}return out}
function pickItem(R,RT,n){const pool=itemPool().map(it=>[it,itemW(it,RT,n)]).filter(x=>x[1]>0),tot=pool.reduce((a,x)=>a+x[1],0);let u=R()*tot;for(const[it,w]of pool){u-=w;if(u<=0)return it.id}return pool[0][0].id}
/* items with fixed rooms ("only 48"): one in each of those rooms */
const fixedIn=n=>itemPool().filter(it=>it.only&&it.only.includes(n)).map(it=>it.id);
const RITEMS={};
/* a kitchen is stocked with 3–5 Ingredients on its table or island (once per room, seeded): usually everything one
   recipe needs, topped up with other things that must be cooked, so there is always a dish to make at the oven. */
const KSTOCK=["potato","onion","garlic","eggplant","tomato_determinate","pepper_bell","squash_summer","squash_winter","bean_bush","bean_pole","rhubarb","strawberry","asparagus","carrot"];
function kitchenStock(n,G){const R=rng(n*4721+13),k=3+Math.floor(R()*3),rec=EN.cook.RECIPES[Math.floor(R()*EN.cook.RECIPES.length)],out=[];
 const pid=need=>need==="potato"?"potato-"+["red","purple","brown"][Math.floor(R()*3)]:"produce-"+(KSTOCK.find(x=>x===need||x.startsWith(need+"_"))||need);
 for(const nd of rec.needs)if(out.length<k)out.push(pid(nd));
 const must=KSTOCK.filter(x=>window.PLANTS&&PLANTS.byId[x]&&PLANTS.harvest(PLANTS.byId[x]).ingredient);while(out.length<k)out.push(pid(must[Math.floor(R()*must.length)]));
 const C=fixturesOf(n).find(o=>o.kind==="island"||o.kind==="ktable")||{cx:0,cz:G.RL*.5,top:.86};return out.filter(id=>itemById(id)).map((id,i)=>({uid:`${n}:k${i}`,id,x:C.cx+((i%2)-.5)*.14,z:C.cz+(i-(out.length-1)/2)*.22,lift:C.top,small:1}))} /* along the counter, which runs along its side wall */
const fragHeap=n=>n<1||n>47?0:n<=2?9:n<=4?5:n<=6?4:n<=12?4:n<=30?2:1;
function lockFrag(id){if(id!=null){(S.solvedAt=S.solvedAt||{})[id]={day:EN.clock.day(EN.clock.now(S)),from:typeof hallId!=="undefined"&&hallId!=null?hallId:null}} /* (8 Dec 2026) the journal: when and from where */if(scholar())return;S.frags=(S.frags||0)+1;const e=document.getElementById("acq");if(e){e.textContent="Acquired a statue fragment!";e.style.opacity=1;clearTimeout(acquired.t);acquired.t=setTimeout(()=>e.style.opacity=0,2600)}}
/* older saves: a fragment for each lock already solved, once */
if(!S.fragSolve){if(S.mode==="crawler")S.frags=(S.frags||0)+(S.solved||[]).length;S.fragSolve=1}
function chestChoice(pair,ch){let o=document.getElementById("choose");if(!o){o=document.createElement("div");o.id="choose";document.body.appendChild(o)}
 o.innerHTML=`<div class="chb"><div class="cht">The chest holds two things. Take one.</div><div class="chr">${pair.map((id,i)=>{const it=itemById(id);return`<button class="chi" data-i="${i}"><canvas width="96" height="96"></canvas><b>${esc(it.name)}</b><span>${esc(itemUses(it))} · sells for ${esc(coinsTxt(sellOf(it)))}</span><i>${esc(it.desc||"")}</i></button>`}).join("")}</div></div>`;o.style.display="flex";
 itemCanvas("#choose canvas",pair);o.querySelectorAll(".chi").forEach(b=>b.onclick=()=>{const id=pair[+b.dataset.i];o.style.display="none";setTimeout(()=>typeof unzoom==="function"&&unzoom(),50);if(addInv(id)){}else(S.drops[hallId]=S.drops[hallId]||[]).push({uid:"d"+Date.now(),id,x:ch.x+(ch.x>0?-.3:.3),z:ch.z-.2});save();bagIcon()})}
function roomItems(n){if(scholar()||n===48)return[]; /* 48 is the observatory: its one find is the crown (observatory.js) */if(RITEMS[n]){for(const it of RITEMS[n])fitView(n,it);return RITEMS[n]}const RT=roomType(n),Fc=canonF(n),G=roomGeo(n,Fc),ik=n;const R=rng(n*7919+11),k=1+Math.floor(R()*2),L=[], /* (8 Dec 2026) 1-2 random finds a room (was 1-3): fewer, so each matters */ci=R()<.35?Math.floor(R()*k):-1; /* about one room in three has a chest */
 /* (27 Nov 2026) nothing lies on the floor: each find sits on a table (library side tables, bedside tables, the kitchen
    table), and what has no table to go on goes into a chest; the room's ledge may take one out to sit up there (ledgeOf). */
 const FX=fixturesOf(n),spots=FX.filter(o=>o.top&&o.kind!=="island"&&o.kind!=="ktable"),picks=[];let chest=null;
 for(let i=0;i<k;i++){if(i===ci){chest={uid:`${n}:${i}`,id:"chest",holds:[pickItem(R,RT,lvl(n))]};continue}picks.push([i,pickItem(R,RT,lvl(n))])}
 /* statue fragments (8 Dec 2026): front-loaded heaps, plus one fragment for every lock solved the first time
    (lockFrag). Heaps: rooms 1-2 nine each, 3-4 five, 5-12 four, 13-30 two, 31-47 one (113 in all; 161 with
    the 48 locks, against 160 needed for the fifteen statues and Euclid's). Solving in book order, the fragments for each statue are
    always in hand before its alcove opens (checked by tools/check-frags.py). */
 {const nf=fragHeap(n);if(nf)picks.push([k,"bust-"+nf])}
 fixedIn(n).forEach((id,j)=>picks.push([k+1+j,id]));
 for(const[i,id]of picks){const sp=spots.shift();if(sp){L.push({uid:`${n}:${i}`,id,x:sp.cx+(R()-.5)*.08,z:sp.cz-.03,lift:sp.top,on:sp.kind});continue}
  if(!chest)chest={uid:`${n}:${i}`,id:"chest",holds:[]};chest.holds.push(id)}
 if(chest){const at=FX.wallSpot(n,.7,R);chest.x=at[0];chest.z=at[1];L.push(chest)}
 if(RT==="kitchen")L.push(...kitchenStock(n,G));
 for(const it of L)it.vf=fkey(Fc);RITEMS[ik]=L;return roomItems(n)}
S.taken=S.taken||{};S.opened=S.opened||{};S.drops=S.drops||{};
/* (3 Dec 2026) stacks: food stacks up to 40 in one slot, anything else up to 5; the bag's size counts slots (stacks).
   Things with their own state (a weapon's uses, "@n") are told apart by their ids, so they never stack. */
const stackMax=id=>{const it=itemById(id);return it&&it.kind==="food"?10:5}; /* (8 Dec 2026) food 10 a stack (was 40), so hoarding stops and selling means something */
function bagStacks(ids){const out=[],open={};ids.forEach((id,i)=>{if(S.worn&&Object.values(S.worn).includes(id))return;let st=open[id];if(!st||st.idx.length>=stackMax(id)){st={id,idx:[]};out.push(st);open[id]=st}st.idx.push(i)});return out}
const bagCount=()=>bagStacks(S.inv).length,bagFits=id=>bagStacks(S.inv.concat([id])).length<=bagSize();
function addInv(id){const fm=/^bust(?:-(\d+))?$/.exec(id);if(fm){const k=+(fm[1]||1);S.frags=(S.frags||0)+k;save();toast(`${k} statue fragment${k===1?"":"s"} · you carry ${S.frags}`);return true}if(/^(iron|starmetal)-ax$/.test(id)&&window.TOOLS){const t=TOOLS.AXES.findIndex(a=>a.id===id)+1;
  if(t>(S.ax||0)){S.ax=t;save();axIcon();toast(`${TOOLS.AXES[t-1].name}: vines come down in fewer blows`);return true}
  const c=Math.floor((itemById(id).price||0)/2);S.coins=(S.coins||0)+c;save();toast(`Your ax is as good already: the ${itemById(id).name} is worth ${c} coins.`);return true}
 if(!bagFits(id)){toast("Your bag is full. Drop or sell something first.");return false}S.inv.push(id);(S.found=S.found||{})[String(id).replace(/@\d+$/,"")]=1;{const fa=S.foundAt=S.foundAt||{},k0=String(id).replace(/@\d+$/,"");if(!fa[k0])fa[k0]=scene==="hall"?"room "+roomNo(hallId):scene==="doors"?"the front doors":scene==="lock"?"a lock":"the house"}if((itemById(id)||{}).speed)S.got[id]=1;save();bagIcon();acquired(id);return true}
/* items lying in this room: the room's own (not yet taken) and anything dropped here */
function roomFloorItems(n){if(scholar())return[];for(const d of S.drops[n]||[])fitView(n,d);return roomItems(n).filter(it=>!S.taken[it.uid]).concat(bootFind(n),S.drops[n]||[])}
/* boots: three speed upgrades, each found once, hidden at the far end of a set hall, in order (the next only appears
   once you have the one before, found or bought). Worn boots multiply walking speed. */
const BOOTFIND=[[3,"boots-sandals"],[15,"boots-wayfarer"],[30,"boots-winged"]];
S.got=S.got||{};S.worn=S.worn||{};S.sold=S.sold||[];
function bootFind(n){const k=BOOTFIND.findIndex(b=>b[0]===n);if(k<0)return[];const id=BOOTFIND[k][1];if(S.got[id]||(k>0&&!S.got[BOOTFIND[k-1][1]]))return[];
 const Fc=canonF(n),G=roomGeo(n,Fc);return[fitView(n,{uid:`${n}:boots`,id,x:(n%2?1:-1)*(G.RW-.3),z:G.RL-.55,hidden:1,vf:fkey(Fc)})]} /* tucked behind the far statue */
const bootSpeed=()=>{const b=S.worn.boots&&itemById(S.worn.boots);return(b&&b.speed)||1};
function drawRoomItems(addR,P,f,CZ,t){if(!window.ITEMART)return;const FY=1.1;
 for(const it of roomFloorItems(hallId)){const z=it.z;addR(z,()=>{const r=z-CZ,fw=fwd3(it.x,r);if(fw<.6)return;const p=P(it.x,FY-(it.ledge||0)-(it.lift||0),r),chest=it.id==="chest",h=(chest?.5:it.small?.2:.3)*f/fw,open=chest&&(S.opened[it.uid]||it.opened);if(!open)glow(p[0],p[1]-h*.45,h*1.3,.3,[255,205,120]); /* (8 Dec 2026) 60-30-10: things to take carry a warm halo */
   drawItemS(ctx,it.id,p[0],p[1],h,{seed:(it.uid+'').length*7+3,state:open?"open":undefined,fill:open?0:.7});
   const tw=(.5+.5*Math.sin(t*3+it.x*5))*(it.hidden?(r<3?.6:0):1);if(!open){ctx.save();ctx.globalCompositeOperation="lighter";ctx.fillStyle=`rgba(255,240,190,${.35*tw})`;ctx.beginPath();ctx.arc(p[0]+h*.25,p[1]-h*.9,Math.max(2,h*.08),0,7);ctx.fill();ctx.restore()}
   const w=Math.max(28,h*1.1);hallHits.push({kind:"item",it,poly:[[p[0]-w/2,p[1]-h*1.1],[p[0]+w/2,p[1]-h*1.1],[p[0]+w/2,p[1]+6],[p[0]-w/2,p[1]+6]]})})}}
function itemTap(it){if(it.id==="amphora-burnt"){if(S.wield||S.ax){S.drops[hallId]=(S.drops[hallId]||[]).filter(x=>x!==it);save();sfxClang();toast("You break the scorched amphora.")}else toast("It is fixed where the fire caught it. A weapon or the ax would break it.");return}if(it.ledge&&PLY.base<it.ledge-.05){toast(it.ledge>EN.moves.JUMP_H?"Out of reach, up on the ledge. Climb up (C).":"Out of reach, up on the ledge. Jump up (Space).");return}const chest=it.id==="chest",dropped=!!(S.drops[hallId]||[]).includes(it),open=chest&&(S.opened[it.uid]||it.opened);
 if(chest&&!open&&!dropped){const c=coinRoll(Math.min(48,Math.max(1,lvl(hallId)))),picks=it.holds&&it.holds.length?it.holds:[pickItem(Math.random,roomType(hallId),lvl(hallId))],got=[];S.coins=(S.coins||0)+c;S.opened[it.uid]=1;
  sfxChime(true);
  /* (8 Dec 2026) a chest offers a choice: its own find and one more, take one. Statue fragments and the house's fixed finds
     always come out as well. */
  const must=picks.filter(id=>/^bust/.test(id)||fixedIn(hallId).includes(id)),opt=picks.filter(id=>!must.includes(id)),give=(ids)=>ids.forEach((pick,j)=>{if(addInv(pick))got.push(itemById(pick).name);else(S.drops[hallId]=S.drops[hallId]||[]).push({uid:"d"+Date.now()+j,id:pick,x:it.x+(it.x>0?-.3:.3),z:it.z-.2*(j+1)})});
  give(must);save();bagIcon();
  if(opt.length){let alt=null;for(let t=0;t<8&&(!alt||alt===opt[0]||!itemById(alt));t++)alt=pickItem(Math.random,roomType(hallId),lvl(hallId));const pair=alt&&itemById(alt)&&alt!==opt[0]?[opt[0],alt]:[opt[0]];give(opt.slice(1));
   toast(`+${c} coin${c>1?"s":""}${got.length?" · "+got.join(", "):""}`);if(pair.length>1)return chestChoice(pair,it);give(pair);save();bagIcon();return}
  toast(`+${c} coin${c>1?"s":""}${got.length?" · "+got.join(", "):""}`);return} /* a chest you carried and set down is empty */
 if(!addInv(it.id))return;if(dropped)S.drops[hallId]=S.drops[hallId].filter(x=>x!==it);else if(!it.hidden)S.taken[it.uid]=1;save();sfxChime(!!it.hidden);toast(itemById(it.id).name+(it.hidden?": hidden here all along! Wear them (Bag) to walk faster.":""))}
/* the bag */
function bagIcon(){const b=document.getElementById("bagb");if(!b)return;const sc=scholar();b.style.display=(scene==="doors"||scene==="hall"||scene==="map"||(!sc&&scene==="lock"))?"":"none";b.firstChild.nodeValue=sc?"Map":"Bag";b.setAttribute("aria-label",sc?"Map, solved puzzles and settings":"Bag: inventory, map, solved puzzles and settings");document.getElementById("bagn").textContent=sc?"":(bagCount()||"")}
let BAGSEL=-1;
function bagOpen(){const box=document.getElementById("bag");box.style.display="block";renderBag()}
function bagClose(){BAGNEW=null;if(MENU==="inv"||MENU==="clothes"){MENU=null;syncTabs()}const tp=document.getElementById("stip");if(tp)tp.style.display="none";document.getElementById("bag").style.display="none";BAGSEL=-1;SHOP=false;shopCover(false)}
/* the wardrobe: eight carved hollows, one per slot (the necklace hollow, under the hat, added 26 Nov 2026) (the gem-and-hollow idea from the locks). Drag clothes from the bag
   into the hollow they fit, and back out to take them off; Wear / Take off buttons do the same. Worn clothes leave the bag. */
/* (27 Nov 2026) two more hollows either side of the necklace: the sword (the weapon in your hand, S.wield) and the shield */
const SLOTS=[["sword","Sword"],["hat","Hat"],["shield","Shield"],["necklace","Necklace"],["cape","Cape"],["shirt","Shirt"],["gloves","Gloves"],["rings","Rings"],["pants","Trousers"],["boots","Boots"]];
const slotOf=it=>!it?null:it.kind==="weapon"?"sword":it.kind==="shield"?"shield":it.kind==="crown"?"hat":it.kind==="necklace"?"necklace":["boots","cape","gloves","shirt","pants"].includes(it.kind)?it.kind:null;
const wornId=k=>k==="sword"?(S.wield?weaponId(S.wield):null):S.worn[k];
function wear(i){const id=S.inv[i],sl=slotOf(itemById(id));if(!sl)return;if(sl==="sword")return wieldItem(i);S.inv.splice(i,1);if(S.worn[sl])S.inv.push(S.worn[sl]);S.worn[sl]=id;wornMaxSync();save();sfxChime(false);BAGSEL=-1;bagIcon();renderBag();
 const sp=itemById(id).speed;if(sp)toast(`Walking speed ×${sp}`)}
function unwear(sl){if(sl==="sword")return unwield();if(!S.worn[sl])return;if(!bagFits(S.worn[sl])){toast("Your bag is full.");return}S.inv.push(S.worn[sl]);delete S.worn[sl];wornMaxSync();save();BAGSEL=-1;bagIcon();renderBag()}
let BDRAG=null;
/* on a touch screen (1 Dec 2026) a quick swipe over the bag scrolls it, and holding an item for a moment picks it up
   (it lifts, and the bag stops scrolling while it is carried); with a mouse, dragging picks it up at once */
const HOLD_MS=230;
/* the statue shop: a blue statue in every greenhouse room. It sells the boots and the scrolls, buys at half price,
   and sells back (at full price) anything you sold it. */
let SHOP=false,SHOPSEL=null;
/* while the shop is open nothing behind it can be touched (2 Dec 2026): a dark cover over the whole screen, under the
   shop, takes every tap (a tap on it closes the shop), so Back, Turn round and the doors cannot move you to another room */
function shopCover(on){let c=document.getElementById("shopcov");if(!c){c=document.createElement("div");c.id="shopcov";c.style.cssText="position:fixed;inset:0;z-index:7;background:rgba(8,6,4,.6);display:none;touch-action:none";c.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation()});c.addEventListener("click",e=>{e.stopPropagation();bagClose()});document.body.appendChild(c)}c.style.display=on?"block":"none"}
function shopOpen(){SHOP=true;SHOPSEL=null;const box=document.getElementById("bag");box.style.display="block";shopCover(true);sfxChime(false);renderBag()}
const owns=id=>S.inv.includes(id)||Object.values(S.worn).includes(id);
/* the shop keeps to the room's tier too: a statue in a room of proposition 12 sells the weak potions, one in 44 the strong */
/* the shop's choice (2 Dec 2026): ten things, fitted to the room. The health potion and the necklaces of the room's band,
   weapons of its metal (bronze in rooms 1-30, iron 20-40, starmetal 30-48), two foods whose health grows with the room,
   the scrolls for the locks around it, the next pack and the next boots; the rest is picked once per room from what is
   left. Anything you sold here can still be bought back, after the ten. */
function shopStock(){const n=lvl(hallId),R=rng(hallId*131+7+((S.shopSeed||{})[hallId]||0)*1013),ok=id=>{const it=itemById(id);return it&&tierOK(it,n)},T=n<=24?"bronze":n<=38?"iron":"starmetal";
 const potion=["health-supreme","health-greater","health-minor"].find(ok)||"health-minor",
  foods=["burnt","potato-baked","dish-squash-roast","dish-rhubarb-crumble","dish-potato-soup","dish-bean-stew","dish-ratatouille"].filter(id=>itemById(id)),fi=Math.min(foods.length-2,Math.max(1,Math.round((n-1)/47*(foods.length-2)))),
  must=[potion,...ITEMS.filter(it=>it.speed&&!owns(it.id)).sort((a,b)=>(a.find||0)-(b.find||0)).slice(0,1).map(it=>it.id)],
  pool=[...ITEMS.filter(it=>it.kind==="necklace"&&it.tier&&ok(it.id)).map(it=>it.id),...EN.combat.allWeapons().filter(w=>w.endsWith("-"+T)),foods[fi],foods[fi+1],
   ...ITEMS.filter(it=>it.kind==="scroll"&&Object.keys(SCROLLFOR).includes(it.id)&&[0,3,6,9].some(d=>scrollFits(it.id,Math.min(48,n+d)))).map(it=>it.id),
   ...["potion-weak","potion-strong","potion-strongest","potion-ghost","shield-bronze","soil","firewood"].filter(ok)];
 for(let k=pool.length-1;k>0;k--){const j=Math.floor(R()*(k+1));[pool[k],pool[j]]=[pool[j],pool[k]]}
 const out=[];for(const id of[...must,...pool])if(!out.includes(id)&&out.length<10)out.push(id);
 for(const id of S.sold)if(!out.includes(id)&&!itemById(id).speed&&itemById(id).kind!=="scroll")out.push(id);
 /* (3 Dec 2026) every bigger bag is for sale at every shop, beyond the ten (a refresh does not change them) */
 for(const[pid,n0]of PACKS)if(n0>bagSize()&&itemById(pid)&&!out.includes(pid))out.push(pid);return out}
/* the Silver Chalice (2 Dec 2026): each one drunk takes 10% off every shop price, for good */
const buyP=it=>it.price>0?Math.max(1,Math.round(it.price*(1-(S.discount||0)))):it.price;
function shopBuy(id){const it=itemById(id),p=buyP(it);if((S.coins||0)<p){toast(`You need ${p-(S.coins||0)} more coin${p-(S.coins||0)===1?"":"s"}.`);return}if(it.kind==="pack"){S.coins-=p;S.pack=id;save();sfxChime(true);toast(`${it.name}: your bag now holds ${it.slots}.`);SHOPSEL=null;bagIcon();renderBag();return}if(id==="firewood"){S.coins-=p;S.wood=(S.wood||0)+1;save();sfxChime(false);toast(`Bought a log: firewood ${S.wood}.`);hudUpdate();renderBag();return}if(!addInv(id))return;S.coins-=p;const k=S.sold.indexOf(id);if(k>=0)S.sold.splice(k,1);save();sfxChime(true);toast(`Bought: ${it.name}`);SHOPSEL=null;renderBag()}
function shopSell(i){const id=S.inv[i],it=itemById(id),p=sellOf(it);S.inv.splice(i,1);S.coins=(S.coins||0)+p;S.sold.push(id);save();bagIcon();sfxChime(false);toast(`Sold: ${it.name} · +${p} coin${p===1?"":"s"}`);SHOPSEL=null;renderBag()}
/* (8 Dec 2026) the shop is a dried-up ornamental fountain, so it no longer looks like the statues: a wide stone basin
   with a cracked, dry floor and moss on the rim, a pedestal, a small upper bowl with dark water stains below its lip, and
   a stone finial. The blue glow and sparkles still mark it as the shop. */
function drawFountain(pr,col,x,z,k){const FY=1.1,ring=(y,rx,rz,a0=0,a1=2*Math.PI,n=28)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return pr(x+rx*Math.cos(a),y,z+rz*Math.sin(a))}),
  fillP=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill()},stone=[176,166,146],dark=[120,110,94],lw=Math.max(1,k*.012);
 const top=.78,RX=.46,RZ=.3;
 /* basin: dry floor, the far rim, the front wall */
 fillP(ring(top,RX*.9,RZ*.9),col([92,74,56],z));ctx.strokeStyle=col([60,46,34],z);ctx.lineWidth=lw;for(let i=0;i<5;i++){const a=i*1.3+.4,p0=pr(x+Math.cos(a)*.05,top,z+Math.sin(a)*.04),p1=pr(x+Math.cos(a)*.36,top,z+Math.sin(a)*.24);ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo((p0[0]+p1[0])/2+lw*3,(p0[1]+p1[1])/2);ctx.lineTo(p1[0],p1[1]);ctx.stroke()}
 fillP(ring(top,RX,RZ,Math.PI,2*Math.PI).concat(ring(top,RX*.9,RZ*.9,2*Math.PI,Math.PI)),col(stone,z));
 /* pedestal (flared foot), a wide middle bowl, a small top bowl and a finial */
 const col0=(y0,y1,w0,w1,c)=>fillP([pr(x-w0,y0,z),pr(x+w0,y0,z),pr(x+w1,y1,z),pr(x-w1,y1,z)],c);
 col0(top,top-.12,.17,.09,col(dark,z));col0(top-.12,.16,.09,.08,col(dark,z));col0(top-.12,.16,.04,.03,col(stone,z));
 const bowl=(by,rx,rz,dep)=>{fillP(ring(by,rx,rz,0,Math.PI).concat([pr(x+rx*.3,by+dep,z),pr(x-rx*.3,by+dep,z)]),col(dark,z));fillP(ring(by,rx,rz),col(stone,z));fillP(ring(by-.005,rx*.84,rz*.84),col([98,84,66],z))};
 bowl(.14,.36,.19,.14);col0(.1,-.16,.05,.04,col(dark,z));col0(.1,-.16,.02,.015,col(stone,z));bowl(-.16,.15,.08,.07);
 const fp=pr(x,-.21,z),fr=Math.max(2,k*.035);ctx.fillStyle=col(stone,z);ctx.beginPath();ctx.ellipse(fp[0],fp[1],fr*.7,fr,0,0,7);ctx.fill();
 /* front wall of the basin, with a carved band and moss */
 const fw=ring(top,RX,RZ,0,Math.PI).concat(ring(FY,RX,RZ,Math.PI,0));fillP(fw,col([150,140,122],z));
 ctx.strokeStyle=col([196,188,168],z);ctx.lineWidth=lw*2;ctx.beginPath();ring(top,RX,RZ,0,Math.PI).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
 ctx.strokeStyle=col(dark,z);ctx.lineWidth=lw;ctx.beginPath();ring(top+.12,RX,RZ,0,Math.PI).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
 ctx.strokeStyle="rgba(70,60,48,.45)";ctx.lineWidth=lw*3;ctx.beginPath();ring(top+.05,RX*1.002,RZ,0,Math.PI).forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke(); /* the old waterline, dried */
 ctx.fillStyle=col([86,118,62],z);for(let i=0;i<9;i++){const a=.2+i*.32,p=pr(x+RX*Math.cos(a),top+.02+.05*((i*7)%3),z+RZ*Math.sin(a));ctx.beginPath();ctx.arc(p[0],p[1],Math.max(1.2,k*.012*(1+(i%3)*.4)),0,7);ctx.fill()}}
function drawShopStatue(pr,f,col,s,z,t,xl){const x=xl!=null?xl:s*1.08,k=f/Math.max(.3,fwd3(x*CURG.RW/1.5,z));drawFountain(pr,col,x,z,k);
 ctx.save();ctx.globalCompositeOperation="lighter";const c=pr(x,-.2,z),R=1.1*k,g=ctx.createRadialGradient(c[0],c[1],0,c[0],c[1],R);g.addColorStop(0,`rgba(90,160,255,${.5+.1*Math.sin(t*2)})`);g.addColorStop(1,"rgba(90,160,255,0)");ctx.fillStyle=g;ctx.fillRect(c[0]-R,c[1]-R,2*R,2*R);
 for(let i=0;i<6;i++){const a=t*.8+i*1.05,p=pr(x+.3*Math.cos(a),-.3+.6*Math.sin(a*1.3+i),z),tw=.5+.5*Math.sin(t*4+i*2);ctx.fillStyle=`rgba(190,225,255,${.7*tw})`;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(1.5,.025*k),0,7);ctx.fill()}ctx.restore();
 hallHits.push({kind:"shop",poly:[pr(x-.35,1.1,z),pr(x+.35,1.1,z),pr(x+.35,-1.05,z),pr(x-.35,-1.05,z)]})}

const SCROLLFOR={"scroll-circles":[1,2,3,22],"scroll-lines":[9,10,11,12],"scroll-angles":[13,26],"scroll-parallels":[27,34],"scroll-areas":[35,45],"scroll-squares":[46,48]};
const scrollFits=(id,n)=>{const r=SCROLLFOR[id];if(!r)return false;return r.length>2?r.includes(n):n>=r[0]&&n<=r[1]};
let TRAVEL=null;
function roomsWithin(from,k){const d=new Map([[from,0]]),q=[from];while(q.length){const n=q.shift();if(d.get(n)>=k)continue;for(const m of WNB[n]||[])if(m&&!d.has(m)&&!statueDoor(m)){d.set(m,d.get(n)+1);q.push(m)}}return d} /* never into a statue alcove (house v3) */
function travelTo(id){respawnIn(id);hallStack=[id];hallId=id;setView(id,null);CAM={x:0,z:0,target:null};MENU=null;syncTabs();hideDlgs();fadeTo("hall",600)}
function travelTap(id){const T=TRAVEL;if(!T)return false;const R=reachable();if(!R.has(id)){toast("You can't reach that room yet.");return true}if(id===T.from){toast("You are there already.");return true}
 if(T.id==="straightedge"){const d=roomsWithin(T.from,3);if(!d.has(id)){toast("The straightedge reaches only three rooms away.");return true}}
 const i=S.inv.indexOf(T.id);if(i<0){TRAVEL=null;return true}TRAVEL=null;
 if(T.id==="straightedge"){S.inv.splice(i,1);toast("You lay the straightedge down, and step along it.")}
 else{const k=T.id+"Left";S[k]=(S[k]||3)-1;if(S[k]<=0){if(T.id!=="astrolabe")S.inv.splice(i,1);S[k]=0}if(T.id==="astrolabe"){S.astro={back:T.from};toast(`The astrolabe carries you. Use it again to come back.${S[k]?` ${S[k]} trip${S[k]===1?"":"s"} left.`:" It is spent after the way back."}`)}else toast(`The compass needle swings, and you are there.${S[k]?` ${S[k]} use${S[k]===1?"":"s"} left.`:" The compass is spent."}`)}
 save();bagIcon();sfxChime(true);travelTo(id);return true}
function useItem(i){const id=S.inv[i],it=itemById(id);
 if(it.id==="map"){if(scene!=="hall"&&scene!=="doors"){toast("Unroll it in a room.");return}REVEAL=true;bagClose();mapPrev=scene;sfxRustle();fadeTo("map",500);return}
 if(it.kind==="scroll"||id==="hourglass"){toast(`The ${it.name.toLowerCase()} is used inside a lock: it waits beside the plate, bright when it can help.`);return}
 if(it.ghost){S.inv.splice(i,1);S.ghost=EN.clock.now(S)+it.ghost;save();bagClose();bagIcon();sfxChime(true);toast("You drink the Ghost Draught. For an hour, no trap can touch you.");return}
 if(it.heal){const mx=EN.health.MAX,before=EN.health.hp(S);if(before>=mx){toast("You're already at full health. Keep it for later.");return}S.inv.splice(i,1);EN.health.heal(S,it.heal>=100?EN.health.MAX:it.heal);const got=Math.round(EN.health.hp(S)-before);save();bagIcon();BAGSEL=-1;renderBag();hudUpdate();sfxChime(true);toast(`You drink the ${it.name.toLowerCase()}. +${got} health.`);return}
 if(it.kind==="potion"){if(scene!=="hall"&&scene!=="doors"){toast("Take it to a door with vines, or a plant.");return}HOLD={id};bagClose();toast("Tap vines or a plant to pour it. Tap anywhere else to put it away.");return}
 if(it.kind==="soil"){if(scene!=="hall"){toast("Take it to a greenhouse with potatoes.");return}HOLD={id};bagClose();toast("Tap a growing potato to earth it up. Tap anywhere else to put the sack away.");return}
 if(it.kind==="food"){if(it.ingredient){toast("An ingredient: cook it first, in a kitchen oven or a cauldron over a greenhouse campfire.");return}S.inv.splice(i,1);EN.health.heal(S,it.hp||EN.cook.RAW_HP);save();bagIcon();BAGSEL=-1;renderBag();hudUpdate();sfxChime(false);toast(`You eat the ${it.name.toLowerCase()}. +${it.hp||EN.cook.RAW_HP} health.`);return}
 /* Mosaic Tile: laid over the room's spikes (the doorway strip, the pressure plates, a spiked path) so you cross them
    safely; Bronze Oil Lamp: burns away a poisoned path; Painted Amphora: set down to take the room's flames */
 if(id==="tile"||id==="lamp"){if(scene!=="hall"){toast("Use it in a room.");return}const n=hallId,t=armTrap(n),g=pathOf(n),st=g&&(S.path[n]||{});
  if(id==="tile"){const strip=t&&t.kind==="floor",pl=platesOf(n).length&&!platesOff(n),pa=g&&g.kind==="spikes"&&!st.done;if(!strip&&!pl&&!pa){toast("There are no spikes here to cover.");return}
   if(strip)S.arm[n]=0;if(pl){S.platesOff=S.platesOff||{};S.platesOff[n]=today()}if(pa){S.path[n]=Object.assign(S.path[n]||{walked:[],at:null},{done:true,safe:1})}S.inv.splice(i,1);save();bagIcon();bagClose();sfxClang();toast("You lay the tiles over the spikes. You can cross them safely today.");return}
  if(!(g&&g.kind==="fog"&&!st.done)){toast("There is no poison here to burn away.");return}S.path[n]=Object.assign(S.path[n]||{walked:[],at:null},{done:true,safe:1});S.inv.splice(i,1);save();bagIcon();bagClose();sfxChime(true);toast("The lamp flares green and burns the poison out of the room. The lamp is spent.");return}
 /* Signet Ring: readied from the bag, it works on the next lock you open. (The scrolls and the Glass Hourglass are used
    inside the lock itself, from the buttons beside the plate: lockItemsSync.) */
 /* travel (2 Dec 2026): pick a room on the map and you are there, without walking the doorways between, so no doorway
    traps are set. Ebony Straightedge: up to three rooms away, used up. Iron Compass: any room you can reach, 3 uses.
    Brass Astrolabe: any room and back again to where you were (Use it again to return); 3 trips. */
 if(id==="straightedge"||id==="compass"||id==="astrolabe"){if(scene!=="hall"){toast("Use it in a room.");return}
  if(id==="astrolabe"&&S.astro&&S.astro.back!=null){const b=S.astro.back;S.astro.back=null;if((S.astrolabeLeft||0)<=0)S.inv.splice(i,1);save();bagIcon();bagClose();travelTo(b);toast("The astrolabe turns back: you are where you started.");return}
  TRAVEL={id,from:hallId};bagClose();menuOpen("map");toast(id==="straightedge"?"Tap a room up to three rooms away.":"Tap any room you can reach.");return}
 if(id==="necklace-gold"){if(scene!=="hall"){toast("Use it in a room.");return}if(noTraps(hallId)){toast("This room has no traps to switch off.");return}S.trapsOff[hallId]=1;S.inv.splice(i,1);save();bagIcon();bagClose();sfxChime(true);toast("The torc's spirals turn, and every trap in this room goes still, for good. The torc is spent.");return}
 if(id==="chalice"){S.discount=Math.min(.3,Math.round(((S.discount||0)+.1)*10)/10);S.inv.splice(i,1);save();bagIcon();bagClose();sfxChime(true);toast(`You drink from the Silver Chalice. Every statue shop now asks ${Math.round(S.discount*100)}% less, for good.`);return}
 if(id==="lyre"){if(scene!=="hall"){toast("Play it near a creature.");return}const m=mobOf(hallId);if(!m||m.hp<=0||(m.friendly&&!m.struck)){toast("There is no angry creature here to soothe.");return}
  const C=EN.combat.CREATURES[m.kind];m.friendly=true;m.struck=0;S.lyre=(S.lyre||3)-1;if(S.lyre<=0){S.inv.splice(i,1);S.lyre=0;toast(`You play, and the ${C.name.toLowerCase()} grows calm. The lyre's last string snaps.`)}else toast(`You play, and the ${C.name.toLowerCase()} grows calm. The lyre has ${S.lyre} song${S.lyre===1?"":"s"} left.`);save();bagIcon();bagClose();sfxChime(true);return}
 if(id==="ring"){S.ready=S.ready||{};if(S.ready[id]){toast(id==="ring"?"A ring is already turned: it will work the next lock you open.":"An hourglass is already turned for the next lock.");return}S.ready[id]=1;S.inv.splice(i,1);save();bagIcon();bagClose();sfxChime(true);toast(id==="ring"?"You turn the Signet Ring on your finger. The next lock you open will work itself.":"You turn the Glass Hourglass. The next lock you open gives you double the time.");return}
 if(id==="amphora"){dropItem(i);toast("You set the amphora down. It will take this room's flames.");return}
 toast("Nothing to use it on here.")}
/* weed killer: Pour from the bag, then tap. On a door's vines it withers a share of them at once (weak 0.4, strong 0.7,
   strongest all: the same cuts in work as the Iron and Starmetal Axes make), on a garden plant it kills it (S.dead).
   Either way the flask is used up. */
let HOLD=null;S.dead=S.dead||{};
function pourDone(){const i=S.inv.indexOf(HOLD.id);if(i>=0)S.inv.splice(i,1);HOLD=null;save();bagIcon()}
function pour(id,x,y,map,blocked){const it=itemById(HOLD.id);if(blocked){sfxRattle();toast("Not yet: its lock is covered.");HOLD=null;return}
 const d0=vineDmg(id),d1=d0+it.cut>.995?1:d0+it.cut;S.vd[id]=d1;vShake[id]=now();pourDone();sfxRustle();
 const m=VMETA[id],v=vineOf(id);if(m){const top=map(.5,0),bot=map(.5,1),wp=dist(top,bot)/m.aspect;
  for(const l of VINES.removed(v.kind,m.aspect,vineSeed(id),d0,d1,m.lock)){const p=map(l.x,l.y/m.aspect);VP.push({leaf:v.kind,x:p[0],y:p[1],a:l.a,s:Math.max(4,l.s*wp),col:"#7a6a3a",vx:(Math.random()-.5)*40,vy:20+Math.random()*40,vr:(Math.random()-.5)*3,t0:now()+Math.random()*500,life:1.6+Math.random()*.8,ph:Math.random()*6})}}
 toast(d1>=1?"The vines wither away.":`${it.name}: the vines wither back.`);if(d1>=1)setTimeout(()=>sfxChime(true),500)}
/* the greenhouse plants (25 Nov 2026): about one in four is still growing when you first see it, and is ready (mature)
   once you have solved another lock. Tap a ready plant to harvest it: what it gives (PLANTS.harvest: fruit, root,
   flower or leaf) goes in the bag and the plant is gone (S.picked). Pour a Sack of Soil on a growing potato to earth
   it up (S.hill, up to 3): 3 potatoes, plus 2 for each time. Saved: S.grow, S.hill, S.picked. */
S.grow=S.grow||{};S.hill=S.hill||{};S.picked=S.picked||{};
/* a ripe plant shows its crop: the item it gives (items.js produce / potato) floats over it in a soft gold ring, bobbing,
   so you can see from across the room what is ready to pick. Trees show it only while they have fruit. */
function readyCue(pl,key,seed,x,y,h,t){if(!window.ITEMART||h<40||scholar())return; /* only plants near enough to read */const H=PLANTS.harvest(pl,{seed});if(!H||!H.food&&H.part!=="flower")return;if(EN.fuel.TREES.test(pl.id)&&S.fruit[key]&&EN.clock.now(S)-S.fruit[key]<=EN.clock.DAY)return;
 const id=pl.id==="potato"?"potato-"+PLANTS.potatoSkin(seed):H.item,r=clamp(h*.16,7,26),yy=y-r*.6+Math.sin(t*2.2+seed)*r*.15;ctx.save();ctx.globalCompositeOperation="lighter";const g=ctx.createRadialGradient(x,yy,0,x,yy,r*1.5);g.addColorStop(0,"rgba(255,226,140,.45)");g.addColorStop(1,"rgba(255,226,140,0)");ctx.fillStyle=g;ctx.fillRect(x-r*1.5,yy-r*1.5,r*3,r*3);ctx.restore();
 ctx.strokeStyle=`rgba(255,226,140,${.55+.25*Math.sin(t*3+seed)})`;ctx.lineWidth=Math.max(1,r*.08);ctx.beginPath();ctx.arc(x,yy,r,0,7);ctx.stroke();ITEMART.draw(ctx,id,x,yy+r*.62,r*1.3,{seed})}
function plantStage(key,seed){if(S.dead[key])return"dead";if(rng(seed*13+1)()>=.27)return"mature";
 if(S.grow[key]==null){S.grow[key]=EN.clock.now(S);save()}return EN.clock.grown(S,S.grow[key])?"mature":"young"} /* ready ENGINE.clock.GROW_HOURS game hours after first seen */
function plantTap(h){if(scholar()){sfxChime(false);toast(h.pl.name||"A plant.");return}const P=h.pl,st=plantStage(h.key,h.seed),pot=P.id==="potato",hill=S.hill[h.key]||0;if(st!=="dead"&&EN.fuel.TREES.test(P.id)){treeTap(h);return}
 if(st==="dead"){toast(`The ${P.common_name.toLowerCase()} is dead.`);return}
 if(st==="young"){toast(pot?`A growing potato${hill?` (earthed up ${hill}×)`:""}. Pour soil on it for a bigger harvest; it's ready in a few game hours.`:`The ${P.common_name.toLowerCase()} is still growing. It's ready after your next lock.`);return}
 const H=PLANTS.harvest(P,{hill,seed:h.seed});if(!H){toast(`The ${P.common_name.toLowerCase()} has nothing to harvest.`);return}
 const skin=pot?PLANTS.potatoSkin(h.seed):"",id=pot?"potato-"+skin:H.item;let got=0;
 for(let k=0;k<H.count;k++){if(!bagFits(id)){(S.drops[hallId]=S.drops[hallId]||[]).push({uid:"d"+Date.now()+k,id,x:h.x*(CURG.RW/1.5)*.85,z:h.z*(CURG.RL/13)});continue}S.inv.push(id);got++}
 S.picked[h.key]=1;save();bagIcon();sfxChime(true);const nm=itemById(id).name;
 toast(`Harvested: ${H.count} × ${nm}${got<H.count?` (${H.count-got} left on the floor: bag full)`:""}`)}
function pourSoil(h){if(h.pl.id!=="potato"){toast("Only potatoes want earthing up.");HOLD=null;return}const st=plantStage(h.key,h.seed),n=S.hill[h.key]||0;
 if(st!=="young"){toast(st==="dead"?"It's dead.":"It's ready: harvest it instead.");HOLD=null;return}if(n>=3){toast("It's earthed up as high as it goes.");HOLD=null;return}
 S.hill[h.key]=n+1;pourDone();sfxRustle();toast(`Earthed up (${n+1} of 3): ${3+2*(n+1)} potatoes at harvest.`)}
function pourPlant(key){S.dead[key]=1;pourDone();sfxRustle();toast("The plant withers and dies.")}
function drawHold(t){if(!HOLD||!window.ITEMART||(scene!=="hall"&&scene!=="doors"))return;const sz=Math.min(W,H)*.2;ctx.save();ctx.translate(W-sz*.9,H-sz*.8+Math.sin(t*2)*4);ctx.rotate(-.35);ITEMART.draw(ctx,HOLD.id,0,0,sz,{});ctx.restore()}
function dropItem(i){if(scene!=="hall"){toast("Go into a room to set it down.");return}const id=S.inv[i];S.inv.splice(i,1);(S.drops[hallId]=S.drops[hallId]||[]).push({uid:"d"+Date.now(),id,x:clamp(CAM.x,-(CURG.RW-.6),CURG.RW-.6),z:Math.min(CURG.RL-.8,CAM.z+1.7),vf:fkey(viewF(hallId)),opened:id==="chest"?1:undefined});save();bagIcon();renderBag();toast(`Set down: ${itemById(id).name}`);stripDrop(hallId)}
const itemCanvas=(sel,ids)=>document.querySelectorAll(sel).forEach((cv,i)=>{const g=cv.getContext("2d"),it=itemById(ids[i])||{};try{ITEMART.draw(g,ids[i],48,86,72,{seed:i*7+3,state:ids[i]==="chest"?"open":it.kind==="weapon"?EN.combat.wear(it.left,it.dur):undefined,fill:0})}catch(e){}});
const coinsTxt=n=>`${n} coin${n===1?"":"s"}`;
const itemHp=it=>it.heal||(it.kind==="food"&&!it.ingredient?(it.hp||EN.cook.RAW_HP):0);
/* (8 Dec 2026) inventory polish. Border colour by type: healing white, weapons black, scrolls blue, potions purple,
   food green, clothing tan, other grey (currencies, gold, have their own row). Items you have not seen yet carry a "new"
   badge the next time the bag opens; opening it marks them seen. Autosort orders the bag by those same types. */
const bagTone=it=>!it?"other":itemHp(it)>0?"heal":it.kind==="weapon"?"weap":it.kind==="scroll"?"scroll":it.kind==="potion"?"potion":it.kind==="food"?"food":["boots","cape","gloves","shirt","pants","necklace","crown","shield","pack"].includes(it.kind)?"cloth":"other";
const TONES=["heal","weap","scroll","potion","food","cloth","other"];let BAGNEW=null;
function bagNew(){if(BAGNEW)return BAGNEW;if(!S.seen){S.seen={};S.inv.forEach(id=>S.seen[id]=1)}BAGNEW=new Set(S.inv.filter(id=>!S.seen[id]));S.inv.forEach(id=>S.seen[id]=1);save();return BAGNEW}
function bagSort(){const nm=id=>(itemById(id)||{}).name||String(id);S.inv.sort((a,b)=>TONES.indexOf(bagTone(itemById(a)))-TONES.indexOf(bagTone(itemById(b)))||nm(a).localeCompare(nm(b)));BAGSEL=-1;save();bagIcon();renderBag();toast("Sorted.")}
function acquired(id){const it=itemById(id);if(!it)return;const e=document.getElementById("acq");if(!e)return;e.textContent=`Acquired ${it.name}!`;e.style.opacity=1;clearTimeout(acquired.t);acquired.t=setTimeout(()=>e.style.opacity=0,2600)}
/* (8 Dec 2026) the Items tab: a catalogue of every item in the game, in six subtabs. Found items are in colour with
   their sale price, what they do and how many uses they have; items not found yet are greyed out, with the room they
   start turning up in, so the player can see what exists. S.found remembers what has ever been in the bag. */
const ITEMCATS=[["scroll","Scrolls"],["potion","Potions"],["food","Food"],["weapon","Weapons"],["cloth","Clothing"],["other","Other"]];let ITEMTAB="scroll";
const itemCat=it=>it.kind==="scroll"||it.kind==="potion"||it.kind==="food"||it.kind==="weapon"?it.kind:["boots","cape","gloves","shirt","pants","necklace","crown","shield","pack"].includes(it.kind)?"cloth":"other";
const itemUses=it=>it.dur?`${it.dur} uses`:it.kind==="weapon"?"Wielded":itemCat(it)==="cloth"?"Worn":it.ingredient?"An ingredient: cook it":["scroll","potion","food"].includes(it.kind)?"Used once":it.kind==="treasure"?"Sell it":"Kept";
function foundIds(){const f=S.found=S.found||{},k=x=>String(x).replace(/@\d+$/,"");S.inv.forEach(x=>f[k(x)]=1);Object.values(S.worn||{}).forEach(x=>f[k(x)]=1);(S.sold||[]).forEach(x=>f[k(x)]=1);Object.keys(S.seen||{}).forEach(x=>f[k(x)]=1);Object.keys(S.got||{}).forEach(x=>f[k(x)]=1);if(S.wield)f[k(S.wield.id)]=1;return f}
function allItemIds(){const ids=new Set(ITEMS.map(i=>i.id).concat(Object.keys(ITEMCSV)));try{EN.combat.allWeapons().forEach(w=>ids.add(w))}catch(e){}return[...ids].filter(id=>{const it=itemById(id);return it&&it.name&&!/^bust/.test(id)})}
function renderItems(){const box=document.getElementById("solved");box.style.display="block";const f=foundIds(),all=allItemIds().map(id=>({id,it:itemById(id)})),cat=all.filter(o=>itemCat(o.it)===ITEMTAB).sort((a,b)=>(f[b.id]?1:0)-(f[a.id]?1:0)||a.it.name.localeCompare(b.it.name)),nf=all.filter(o=>f[o.id]).length;
 box.innerHTML=`<div class="bh"><b>Items</b><span>${nf} of ${all.length} found</span><button class="btn" id="svx">✕</button></div><div class="isub" role="tablist">${ITEMCATS.map(([k,nm])=>`<button class="btn${k===ITEMTAB?" on":""}" data-c="${k}" role="tab">${nm}</button>`).join("")}</div>
 <div class="ilist">${cat.map(o=>{const ok=f[o.id],lv=o.it.lv?o.it.lv[0]:o.it.only?o.it.only[0]:null;return `<div class="irow${ok?"":" dim"}"><canvas width="96" height="96"></canvas><div><b>${esc(o.it.name)}</b><span class="ip">${ok?`sells for ${esc(coinsTxt(sellOf(o.it)))} · ${esc(itemUses(o.it))}${(S.foundAt||{})[o.id]?` · first found in ${esc(S.foundAt[o.id])}`:""}`:`not found yet${lv?` · turns up from room ${lv}`:""}`}</span><p>${ok?esc(o.it.desc||""):""}</p></div></div>`}).join("")||`<p class="bn">Nothing of this kind.</p>`}</div>`;
 itemCanvas("#solved .irow canvas",cat.map(o=>o.id));box.querySelectorAll(".isub button").forEach(b=>b.onclick=()=>{ITEMTAB=b.dataset.c;renderItems()});document.getElementById("svx").onclick=menuClose}
let BAGEAT=null;
function bagDrag(b,i){let P=null;const trash=()=>document.getElementById("btrash");
 b.addEventListener("pointerdown",e=>{if(e.button>0)return;P={x0:e.clientX,y0:e.clientY,on:false,id:e.pointerId,over:0};try{b.setPointerCapture(e.pointerId)}catch(_){}});
 b.addEventListener("pointermove",e=>{if(!P||e.pointerId!==P.id)return;if(!P.on&&Math.hypot(e.clientX-P.x0,e.clientY-P.y0)>10){P.on=true;const g=P.g=document.createElement("div");g.className="bghost";const c=b.querySelector("canvas");if(c){const cc=document.createElement("canvas");cc.width=c.width;cc.height=c.height;cc.getContext("2d").drawImage(c,0,0);g.appendChild(cc)}document.body.appendChild(g)}
  if(!P.on)return;e.preventDefault();P.g.style.left=e.clientX+"px";P.g.style.top=e.clientY+"px";const t=trash();if(!t)return;const r=t.getBoundingClientRect(),inT=e.clientX>r.left-10&&e.clientX<r.right+10&&e.clientY>r.top-10&&e.clientY<r.bottom+10;t.classList.toggle("over",inT);
  if(inT&&!P.over){P.over=now();clearTimeout(P.tm);P.tm=setTimeout(()=>{if(P&&P.over){t.classList.add("ready");P.ready=1;sfxRustle&&sfxRustle()}},600)}else if(!inT&&P.over){P.over=0;P.ready=0;clearTimeout(P.tm);t.classList.remove("ready")}});
 const end=()=>{if(!P)return;const p=P;P=null;clearTimeout(p.tm);if(p.g)p.g.remove();const t=trash();if(t)t.classList.remove("over","ready");if(p.on){b._dragged=1;setTimeout(()=>b._dragged=0,50)}if(p.ready)bagDiscardAsk(i)};
 b.addEventListener("pointerup",end);b.addEventListener("pointercancel",end)}
function bagDiscardAsk(i){const id=S.inv[i];if(id==null)return;const it=itemById(id),n=S.inv.filter(x=>x===id).length,d=document.getElementById("bdet");BAGSEL=-1;BAGEAT=null;
 d.innerHTML=`<h3>Discard ${esc(it.name)}?</h3><p class="bn">It is left on the floor here.</p><div class="bbtn"><button class="btn" id="bd1">Discard 1</button>${n>1?`<button class="btn" id="bdall">Discard stack (${n})</button>`:""}<button class="btn" id="bdno">Keep</button></div>`;
 const go=k=>{for(let j=0;j<k;j++){const at=S.inv.indexOf(id);if(at<0)break;dropItem(at)}renderBag()};document.getElementById("bd1").onclick=()=>go(1);const all=document.getElementById("bdall");if(all)all.onclick=()=>go(n);document.getElementById("bdno").onclick=()=>renderBag();d.scrollIntoView({block:"nearest"})}
function renderBag(){const box=document.getElementById("bag"),inv=S.inv;if(SHOP)return renderShop(box);
 if(scholar()){box.innerHTML=`<div class="bh"><b>Inventory</b><span></span><button class="btn" id="bagx">✕</button></div><p class="bn">Scholar mode has no items: only the locks and the rooms between them. Switch to Dungeon Crawler in Settings for the bag, tools, food and creatures.</p>`;document.getElementById("bagx").onclick=bagClose;return}
 /* (2 Dec 2026) the wardrobe has its own tab, Clothes; Inventory holds only what you carry. Wearing asks first, then the
    item moves out of the bag into its hollow in Clothes. */
 const CL=MENU==="clothes";if(CL){box.innerHTML=`<div class="bh"><b>Clothes</b><span>tap a hollow to see what is in it, and what fits it</span><button class="btn" id="bagx">✕</button></div><p class="bn">In hand: ${S.wield?`${esc(itemById(S.wield.id).name)}, ${S.wield.left} of ${itemById(S.wield.id).dur} uses left <button class="btn" id="bunw">Put away</button>`:"nothing (fists). Wield a knife, sword or staff from Inventory."}</p>
 <div class="ward">${SLOTS.map(([k,nm])=>`<button class="whol w-${k}${wornId(k)?" on":""}" data-s="${k}" aria-label="${nm}">${wornId(k)?`<canvas width="96" height="96"></canvas>`:""}<i>${nm}</i></button>`).join("")}</div><div class="bdet" id="bdet"></div>`;
  itemCanvas("#bag .whol canvas",SLOTS.map(x=>wornId(x[0])).filter(Boolean));box.querySelectorAll(".whol").forEach(b=>b.onclick=()=>{BAGSEL=b.dataset.s;renderBag()});document.getElementById("bagx").onclick=bagClose;const bun0=document.getElementById("bunw");if(bun0)bun0.onclick=unwield;
  const d=document.getElementById("bdet");if(typeof BAGSEL!=="string"){d.innerHTML=`<p class="bn">To wear something, tap it in Inventory and choose Wear: it moves into its hollow here.</p>`;return}
  /* (2 Dec 2026) tapping a hollow also lists everything in the bag that fits it; the most valuable has a gold border, as
     a suggestion. Tap one to wear (or hold) it: whatever was in the hollow comes back into the bag. */
  const fit=S.inv.map((x,i)=>({i,it:itemById(x)})).filter(o=>o.it&&slotOf(o.it)===BAGSEL),best=fit.length?fit.reduce((a,b)=>sellOf(b.it)>sellOf(a.it)?b:a):null,
   fitHtml=()=>fit.length?`<p class="bn" style="margin-top:10px">${fit.length===1?"One thing":fit.length+" things"} in your bag ${fit.length===1?"fits":"fit"} this hollow${fit.length>1?" (the gold one is worth the most)":""}. Tap one to ${BAGSEL==="sword"?"hold":"wear"} it.</p><div class="bgrid fitg">${fit.map(o=>`<button class="bslot${o===best&&fit.length>1?" best":""}" data-i="${o.i}" title="${esc(o.it.name)} · worth ${esc(coinsTxt(sellOf(o.it)))}"><canvas width="96" height="96"></canvas></button>`).join("")}</div>`:`<p class="bn" style="margin-top:10px">Nothing in your bag fits this hollow.</p>`,
   fitWire=()=>{itemCanvas("#bag .fitg canvas",fit.map(o=>S.inv[o.i]));d.querySelectorAll(".fitg .bslot").forEach(b=>b.onclick=()=>{const i=+b.dataset.i,nm=itemById(S.inv[i]).name,sl=BAGSEL;wear(i);BAGSEL=sl;toast(`${sl==="sword"?"In hand":"Wearing"}: ${nm}.`);renderBag()})};
  const id=wornId(BAGSEL);if(!id){d.innerHTML=`<p class="bn">The ${SLOTS.find(x=>x[0]===BAGSEL)[1].toLowerCase()} hollow is empty.</p>`+fitHtml();fitWire();return}
  const it=itemById(id);d.innerHTML=`<h3>${esc(it.name)}</h3><p class="bn">${BAGSEL==="sword"?`in hand, ${S.wield.left} of ${it.dur} uses left`:BAGSEL==="shield"?`worn, ${3-((S.shieldHits||{})[id]||0)} blows left`:"worn"}${it.speed?` · walking speed ×${it.speed}`:""}${neckLine(it)}</p><p>${esc(it.desc)}</p><div class="bbtn"><button class="btn" id="boff">Take off</button></div>`+fitHtml();fitWire();document.getElementById("boff").onclick=()=>{unwear(BAGSEL);BAGSEL=-1;renderBag()};return}
 if(typeof BAGSEL==="string")BAGSEL=-1;
 box.innerHTML=`<div class="bh"><b>Inventory</b><span>${bagCount()} / ${bagSize()} · ${EN.clock.isNight(S.time)?"☾":"☀"} ${EN.clock.fmt(S.time)}</span><button class="btn" id="bsort" title="Sort: healing, weapons, scrolls, potions, food, clothing, other">Autosort</button><button class="btn" id="bagx">✕</button></div><p class="bcur">${coinsTxt(S.coins||0)} · statue fragments ${S.frags||0} · firewood ${S.wood||0} · kindling ${S.kindling||0}</p><p class="bn">Tools: ${S.ax?esc(axT().name)+(typeof PHONEUI!=="undefined"&&PHONEUI?"":" (tap the ax at the bottom left for its card)"):"none"}</p><p class="bn">In hand: ${S.wield?`${esc(itemById(S.wield.id).name)}, ${S.wield.left} of ${itemById(S.wield.id).dur} uses left <button class="btn" id="bunw">Put away</button>`:"nothing (fists). Wield a knife, sword or staff from the bag."}</p>
 <div class="bgrid">${(()=>{const st=bagStacks(inv);return Array.from({length:bagSize()},(_,k)=>{const s=st[k];return s?`<button class="bslot t-${bagTone(itemById(s.id))}${s.idx.includes(BAGSEL)?" sel":""}" data-i="${s.idx[0]}"><canvas width="96" height="96"></canvas>${s.idx.length>1?`<b class="bct">${s.idx.length}</b>`:""}${bagNew().has(s.id)?`<i class="bnew">new</i>`:""}</button>`:`<button class="bslot" disabled></button>`}).join("")})()}</div><div class="btrashrow"><div id="btrash" title="Drag an item here and hold to discard it">🗑</div></div><div class="bdet" id="bdet"></div>`;
 itemCanvas("#bag .bslot canvas",bagStacks(inv).map(s=>s.id));
 /* (8 Dec 2026, owner) a food: one tap raises a green "Eat?" over its slot, a second tap eats one. Anything else: a tap
    selects it. Dragging an item onto the trash can (bottom right of the bag) and holding it there asks "Discard 1" or
    "Discard stack"; discarded things are left on the floor of the room, so a mistake can be picked up again. */
 box.querySelectorAll(".bslot[data-i]").forEach(b=>{const i=+b.dataset.i,it=itemById(S.inv[i]),food=it&&it.kind==="food"&&!it.ingredient;if(food&&BAGEAT===i)b.classList.add("eatask");
  b.onclick=()=>{if(b._dragged){b._dragged=0;return}if(food){if(BAGEAT===i){BAGEAT=null;BAGSEL=-1;useItem(i);renderBag();return}BAGEAT=i}else BAGEAT=null;BAGSEL=i;renderBag()};bagDrag(b,i)});
 document.getElementById("bagx").onclick=bagClose;document.getElementById("bsort").onclick=bagSort;
 const d=document.getElementById("bdet");
 if(BAGSEL<0||BAGSEL>=inv.length){d.innerHTML=`<p class="bn">Tap an item to see it. Clothes, a shield or a weapon can be worn or held: they move into their hollows in the Clothes tab.${inv.length?"":" Items lie in every room: tap one to pick it up."}</p>`;return}
 const it=itemById(inv[BAGSEL]),sl=slotOf(it);d.innerHTML=`<h3>${esc(it.name)}</h3><p class="bn">${esc(it.heal?"health potion":it.kind)}${it.speed?` · walking speed ×${it.speed}`:""}${neckLine(it)}${itemHp(it)?` · +${itemHp(it)} health`:""} · sells for ${coinsTxt(sellOf(it))}</p><p>${esc(it.desc)}</p><div class="bbtn">${sl?`<button class="btn" id="bwear">Wear</button>`:""}${(it.use&&it.id!=="hourglass")||it.kind==="potion"||it.kind==="soil"||(it.kind==="food"&&!it.ingredient)?`<button class="btn" id="buse">${it.heal?"Drink":it.kind==="potion"||it.kind==="soil"?"Pour":it.kind==="food"?"Eat":"Use"}</button>`:""}${it.kind==="weapon"?`<button class="btn" id="bwield">Wield</button>`:""}${it.id==="chest"?`<button class="btn" id="bdrop">Place it here</button>`:""}</div>${it.kind!=="tool"?`<p class="bn" style="margin-top:6px">To get rid of it, drag it onto the 🗑 and hold.</p>`:""}`;
 const bun=document.getElementById("bunw");if(bun)bun.onclick=unwield;const bw=document.getElementById("bwear");if(bw)bw.onclick=()=>{const i0=BAGSEL,it0=itemById(inv[i0]),s0=slotOf(it0),nm=SLOTS.find(x=>x[0]===s0)[1].toLowerCase(),was=wornId(s0);d.innerHTML=`<h3>Wear the ${esc(it0.name)}?</h3><p class="bn">It moves out of your bag into the ${nm} hollow in Clothes${was?`, and the ${esc(itemById(was).name)} comes back into your bag`:""}.</p><div class="bbtn"><button class="btn" id="bwy">Wear it</button><button class="btn" id="bwn">Not now</button></div>`;document.getElementById("bwy").onclick=()=>{wear(i0);BAGSEL=-1;toast(`Wearing the ${it0.name}: see Clothes.`);renderBag()};document.getElementById("bwn").onclick=()=>renderBag()};const bwi=document.getElementById("bwield");if(bwi)bwi.onclick=()=>wieldItem(BAGSEL);
 const u=document.getElementById("buse");if(u)u.onclick=()=>useItem(BAGSEL);const dr=document.getElementById("bdrop");if(dr)dr.onclick=()=>{dropItem(BAGSEL);BAGSEL=-1;renderBag()}}
/* hover (or tap) an item in the shop: its name, price and what it does, in a tip by the pointer (25 Nov 2026) */
function useLine(it){if(!it)return"";const bits=[];if(it.heal)bits.push(`Drink: +${it.heal>=100?"all":it.heal} health`);else if(it.kind==="food"&&!it.ingredient)bits.push(`Eat: +${it.hp||EN.cook.RAW_HP} health`);else if(it.ingredient)bits.push("Ingredient: cook it first");
 if(it.slots)bits.push(`Bag holds ${it.slots}`);if(it.speed)bits.push(`Walk ×${it.speed}`);if(it.cut)bits.push(`Withers ${it.cut>=1?"all":Math.round(it.cut*10)+"/10"} of a door's vines`);if(it.kind==="weapon")bits.push(it.desc);if(it.kind==="scroll")bits.push("Use inside a lock it fits: the next step glows");
 if(it.id==="map")bits.push("Use: shows creatures, chests, the nearest shop");if(it.kind==="treasure"&&!it.use)bits.push("Treasure: sell it");if(slotOf(it))bits.push(`Wear it (${slotOf(it)})`);return bits.join(" · ")||it.desc}
function shopTip(box,list){let tip=document.getElementById("stip");if(!tip){tip=document.createElement("div");tip.id="stip";tip.style.cssText="position:fixed;z-index:60;pointer-events:none;max-width:260px;background:rgba(24,18,12,.94);color:#f3e6c4;border:1px solid #c9a55a;border-radius:8px;padding:7px 10px;font:13px/1.35 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;display:none";document.body.appendChild(tip)}
 box.querySelectorAll("[data-b],[data-s]").forEach(b=>{const id=b.dataset.b!=null?list.buy[+b.dataset.b]:list.sell[+b.dataset.s],it=itemById(id),price=b.dataset.b!=null?buyP(it):sellOf(it);b.title=`${it.name}: ${useLine(it)}`;
  b.onpointerenter=e=>{tip.innerHTML=`<b>${esc(it.name)}</b> · ${coinsTxt(price)}${b.dataset.s!=null?" (sells for)":""}<br>${esc(useLine(it))}`;tip.style.display="block";b.onpointermove(e)};
  b.onpointermove=e=>{const r=tip.getBoundingClientRect();tip.style.left=Math.min(innerWidth-r.width-8,e.clientX+14)+"px";tip.style.top=Math.max(8,e.clientY-r.height-12)+"px"};b.onpointerleave=()=>tip.style.display="none"})}
function renderShop(box){const stock=shopStock(),inv=S.inv,sell=inv.map((id,i)=>[id,i]).filter(([id])=>itemById(id).kind!=="tool");
 box.innerHTML=`<div class="bh"><b>The blue statue</b><span>${coinsTxt(S.coins||0)}</span><button class="btn" id="bagx">✕</button></div>
 <p class="bn">Buy</p><div class="bgrid">${stock.map((id,i)=>`<button class="bslot${SHOPSEL&&SHOPSEL.b===i?" sel":""}" data-b="${i}"><canvas width="96" height="96"></canvas><em>${buyP(itemById(id))}</em></button>`).join("")}</div>
 <p class="bn" style="margin:8px 0 0"><button class="btn" id="shopgame">Refresh the inventory</button> <span style="opacity:.8">Solve the statue's gem puzzle and it brings out ten new things.</span></p><p class="bn" style="margin-top:10px">Sell (half price)</p><div class="bgrid">${sell.length?sell.map(([id],j)=>`<button class="bslot${SHOPSEL&&SHOPSEL.s===j?" sel":""}" data-s="${j}"><canvas width="96" height="96"></canvas><em>${sellOf(itemById(id))}</em></button>`).join(""):`<span class="bn">Your bag is empty.</span>`}</div><div class="bdet" id="bdet"></div>`;
 {const gb=document.getElementById("shopgame");if(gb)gb.onclick=()=>{const room=hallId,k=(S.shopSeed||{})[room]||0;pegOpen({room,seed:room*97+k+1,lv:lvl(room),title:"The statue's gem puzzle",goal:"Leave one gem and the statue brings out ten new things.",onWin:()=>{achAdd("peg",room);S.shopSeed=S.shopSeed||{};S.shopSeed[room]=k+1;save();SHOPSEL=null;toast("The statue glows: ten new things for sale.");if(SHOP)renderBag()}})}}itemCanvas("#bag [data-b] canvas",stock);itemCanvas("#bag [data-s] canvas",sell.map(x=>x[0]));shopTip(box,{buy:stock,sell:sell.map(x=>x[0])});document.getElementById("bagx").onclick=bagClose;
 box.onpointerdown=box.onpointermove=box.onpointerup=box.onpointercancel=null;
 box.querySelectorAll("[data-b]").forEach(b=>b.onclick=()=>{SHOPSEL={b:+b.dataset.b};renderBag()});box.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{SHOPSEL={s:+b.dataset.s};renderBag()});
 const d=document.getElementById("bdet");if(!SHOPSEL){d.innerHTML=`<p class="bn">The statue glows blue. It offers ten things suited to this part of the house: a health potion, the next backpack and boots, and weapons, food and charms of the room's strength. It buys anything at half price, and will sell back what you sold it.</p>`;return}
 if(SHOPSEL.b!=null){const id=stock[SHOPSEL.b],it=itemById(id);d.innerHTML=`<h3>${esc(it.name)}</h3><p class="bn">${coinsTxt(buyP(it))}${it.speed?` · walking speed ×${it.speed}`:""}${neckLine(it)}${S.sold.includes(id)?" · you sold this":""}</p><p><b>${esc(useLine(it))}</b></p><p>${esc(it.desc)}</p><div class="bbtn"><button class="btn" id="bbuy">Buy</button></div>`;document.getElementById("bbuy").onclick=()=>shopBuy(id)}
 else{const[id,i]=sell[SHOPSEL.s],it=itemById(id);d.innerHTML=`<h3>${esc(it.name)}</h3><p class="bn">sells for ${coinsTxt(sellOf(it))}</p><p>${esc(it.desc)}</p><div class="bbtn"><button class="btn" id="bsell">Sell</button></div>`;document.getElementById("bsell").onclick=()=>shopSell(i)}}


/* ---------- beside the plate (2 Dec 2026): the scrolls and the Glass Hourglass ----------
   They are only any use inside a lock, so they are not used from the bag: inside a lock and plate puzzle each scroll you
   carry (one button per kind, with how many) and the hourglass stand in a column on the right of the view. A scroll is
   bright when it fits this proposition (tap: the next step glows, and the scroll is used up) and faint when it does not.
   The hourglass is bright while this lock's time is running and not yet doubled (tap: double the time). */
let LIKEY="";
function lockItemsSync(){let el=document.getElementById("lockitems");const on=scene==="lock"&&!scholar()&&(!fade||fade.inOnly);
 const ids=on?[...new Set(S.inv.filter(id=>{const it=itemById(id);return it&&(it.kind==="scroll"||id==="hourglass")}))]:[];
 const fits=id=>id==="hourglass"?!!(LT&&LT.n===lockId&&!LT.turned&&!solved(lockId)):scrollFits(id,lockId)&&!solved(lockId);
 const key=on&&ids.length?ids.map(id=>id+":"+S.inv.filter(x=>x===id).length+":"+fits(id)).join("|")+"|"+lockId:"";if(key===LIKEY)return;LIKEY=key;
 if(!el){el=document.createElement("div");el.id="lockitems";document.body.appendChild(el)}
 if(!key){el.style.display="none";el.innerHTML="";return}
 el.style.display="flex";el.innerHTML=ids.map(id=>{const it=itemById(id),n=S.inv.filter(x=>x===id).length,ok=fits(id);return`<button class="li${ok?" ok":""}" data-id="${id}" title="${esc(it.name)}${ok?"":id==="hourglass"?": only while a lock's time is running":": not for this proposition"}" aria-label="${esc(it.name)}"><canvas width="96" height="96"></canvas>${n>1?`<b>${n}</b>`:""}</button>`}).join("");
 itemCanvas("#lockitems canvas",ids);
 el.querySelectorAll(".li").forEach(b=>b.onclick=()=>lockItemUse(b.dataset.id))}
function lockItemUse(id){const it=itemById(id),i=S.inv.indexOf(id);if(i<0)return;
 if(id==="hourglass"){if(!(LT&&LT.n===lockId)||LT.turned||solved(lockId)){toast(scholar()?"No clock runs in Scholar.":LT&&LT.turned?"The hourglass is already turned for this lock.":"The hourglass helps only while a lock's time is running.");return}
  S.inv.splice(i,1);LT.limit*=2;LT.turned=1;save();bagIcon();sfxChime(true);toast("You turn the hourglass: this lock's time is doubled.");LIKEY="";return}
 if(!scrollFits(id,lockId)){toast(`${it.name}: not for this proposition.`);return}if(solved(lockId)){toast("This lock is already open.");return}
 S.inv.splice(i,1);save();bagIcon();document.getElementById("help").click();sfxChime(false);toast(`${it.name}: the next step glows.`);LIKEY=""}

/* ---------- heal with one key (3 Dec 2026): Q, or the ♥ button ----------
   Uses the weakest healing thing in the bag first (food before a small potion before a big one), so a scratch does not
   spend the best potion. Nothing happens at full health. */
function quickHeal(){const mx=EN.health.MAX,hp=EN.health.hp(S);if(hp>=mx){toast("You're at full health.");return}
 const c=S.inv.map((id,i)=>({i,it:itemById(id)})).filter(o=>o.it&&itemHp(o.it)>0);if(!c.length){toast("Nothing in your bag heals: food or a health potion does.");return}
 c.sort((a,b)=>itemHp(a.it)-itemHp(b.it));useItem(c[0].i);healBtnSync()}
function healBtnSync(){let b=document.getElementById("healb");if(!b){b=document.createElement("button");b.id="healb";b.className="btn";b.title="Heal (Q): the weakest healing thing in your bag";b.setAttribute("aria-label","Heal");b.textContent="♥";b.onclick=quickHeal;document.body.appendChild(b)}
 const on=scene==="hall"&&!scholar()&&!MENU&&EN.health.hp(S)<EN.health.MAX&&S.inv.some(id=>{const it=itemById(id);return it&&itemHp(it)>0});const v=on?"":"none";if(b.style.display!==v)b.style.display=v}
