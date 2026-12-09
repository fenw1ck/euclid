/* game/draw.js: drawing helpers, the room cache, the scene loop and redraw scheduling.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- drawing helpers ---------- */
/* a glow is one soft dot per colour, drawn once and kept; each glow is that dot, stretched and faded */
const GLOWS={};
function glowDot(c){const k=c.map(v=>Math.round(v)).join(",");let g=GLOWS[k];if(!g){g=document.createElement("canvas");g.width=g.height=128;const x=g.getContext("2d"),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,`rgba(${k},1)`);gr.addColorStop(1,`rgba(${k},0)`);x.fillStyle=gr;x.fillRect(0,0,128,128);GLOWS[k]=g}return g}
function glow(x,y,r,a,c=[255,205,110]){if(a<=0||r<=0||S.lite)return; /* Simple mode: no glow at all */const ga=ctx.globalAlpha;ctx.globalAlpha=ga*Math.min(1,a);ctx.drawImage(glowDot(c),x-r,y-r,2*r,2*r);ctx.globalAlpha=ga}
function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}
function poly(pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}
/* a groove cut into bronze: a dark cut, a lit lower wall, a darker floor */
function groove(path,w){ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
ctx.translate(w*.28,w*.28);path();ctx.strokeStyle="rgba(255,228,175,.38)";ctx.lineWidth=w;ctx.stroke();
ctx.translate(-w*.56,-w*.56);path();ctx.strokeStyle="rgba(38,18,4,.78)";ctx.lineWidth=w;ctx.stroke();
ctx.translate(w*.28,w*.28);path();ctx.strokeStyle="rgba(78,42,12,.95)";ctx.lineWidth=w*.55;ctx.stroke();ctx.restore()}
function pulse(x,y,base,t,c="255,176,60"){const f=(t*1.1)%1;ctx.strokeStyle=`rgba(${c},${1-f})`;ctx.lineWidth=3;circ(x,y,base+base*1.6*f);ctx.stroke()}

/* ---------- memory: what is kept, and what is made ready (rules, 1 Dec 2026) ----------
   1. Only what is on screen is built. Pictures the game makes as it goes (paintings, blueprints, floors, shelves, plant
      and item sprites, vines, a room's fixtures, lock plates) are caches, each tagged with the place it was used in.
   2. On entering a place, everything not used in it or in a place next to it is let go, and the places next to it are
      made ready while the phone is idle.
   3. A lock counts as a place: the way into a room behind an amber door goes through its lock.
   4. Next to a room are: rooms you can walk into now (a corridor, or a room whose lock is solved); and the lock of
      each amber door (its plate is drawn ahead, and the proof engine loaded, in case you tap it). A covered door (its
      lock not yet available) uses no memory at all, and nor does the room behind it.
   5. Next to an open lock is only the room beyond it (made ready): finishing a lock takes you through into it.
      Nothing else is kept while a lock is open.
   6. Full-screen backdrops (the lock's wood and plate, the front doors' wall) are let go when you leave them. */
const RUSE=new Map();let RPLACE=null,RLAST=null;
const isRoom=()=>scene==="hall";
const placeTag=()=>RPLACE!=null?RPLACE:isRoom()?hallId:scene==="lock"?"lock:"+lockId:scene;
function rTouch(name,key){const k=name+"\u0000"+key;let t=RUSE.get(k);if(!t)RUSE.set(k,t=new Set());t.add(placeTag())}
/* the places next to room n, as rule 4 says: rooms to walk into, and the locks of amber doors */
function nextTo(n){const out=[];for(const m of WNB[n]||[]){if(!m||!WR(m))continue;const st=doorState(m);if(st==="open")out.push(m);else if(st==="amber"&&hasLock(m))out.push("lock:"+m)}return out}
function rKeep(){const keep=new Set();
 if(isRoom()){keep.add(hallId);nextTo(hallId).forEach(x=>keep.add(x))}
 else if(scene==="lock"){keep.add("lock:"+lockId);keep.add(lockId)}
 else{keep.add(scene);if(scene==="doors")for(const d of[1,4])keep.add(solved(d)?d:"lock:"+d)}
 return keep}
function rEvict(){const keep=rKeep(),C={ART,BPC,TIMG,FIXT,FLOORTEX,SHELF,PSPR,PLATEC,VFULL,VDMG};let n=0;
 for(const[k,tags]of RUSE){for(const t of[...tags])if(!keep.has(t))tags.delete(t);if(tags.size)continue;RUSE.delete(k);const i=k.indexOf("\u0000"),name=k.slice(0,i),key=k.slice(i+1);
  if(C[name]&&key in C[name]){const v=C[name][key];if(v&&v.img&&v.img.close)v.img.close();delete C[name][key];if(name==="ART")delete PAINTS[key];n++}}
 if(scene!=="lock"){LOCKBG=null;woodC=null}if(scene!=="doors")wallC=null;return n}
/* make one place ready when the phone is idle: a room's fixtures and far-wall figure, or a lock's plate and engine */
const idleDo=f=>(window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(f,200));
function readyPlace(x,stillHere){idleDo(()=>{if(!stillHere())return;RPLACE=x;try{if(typeof x==="number"){fixturesOf(x);if(hasLock(x))artCanvas(x)}else{const id=+x.slice(5);plateImg(id);if(homeLock(id))needFig().catch(()=>{})}}catch(e){}finally{RPLACE=null}})}
function rPrefetch(){const here=placeTag(),still=()=>placeTag()===here;
 if(isRoom())nextTo(hallId).forEach(x=>readyPlace(x,still));
 else if(scene==="lock")readyPlace(lockId,still);
 else if(scene==="doors")for(const d of[1,4])readyPlace(solved(d)?d:"lock:"+d,still)}
function roomWatch(){const p=placeTag()+"|"+hallId;if(p===RLAST)return;RLAST=p;rEvict();rPrefetch()}
/* ---------- scenes ---------- */
let scene="title",sceneT0=now(),fade=null,lastT=now(),lastTick=now();
/* ---------- redraw only when it matters ----------
   Drawing a full screen is the costly part of a frame (it heats a phone, which then slows itself down). While something
   moves (a touch or key in the last 1.5 s, a fade, a walk, a jump, a fight, a trap) every frame is drawn. When the
   picture is still, a scene is redrawn only a few times a second, which is enough for its flickering torches and
   pulses. The clock, health and saving still tick every frame. */
let WAKE=0,PADS=false;const IDLE_MS={title:33,doors:50,hall:50,green:50,map:66,lock:33};
const wake=(ms=1500)=>{WAKE=Math.max(WAKE,now()+ms)};
for(const ev of["pointerdown","pointermove","pointerup","wheel","keydown","keyup","resize","focus"])addEventListener(ev,()=>wake(),{passive:true,capture:true});
addEventListener("gamepadconnected",()=>{PADS=true;wake()});addEventListener("gamepaddisconnected",()=>{PADS=navigator.getGamepads&&[...navigator.getGamepads()].some(Boolean)});
function moving(T){if(fade||T<WAKE||PADS)return true;if(!IDLE_MS[scene])return true;if(scene==="lock")return!EMB&&!!(HELP||LK.drag||LK.auto||LK4.drag||LK4.anim||(LKF&&(LKF.drag||LKF.auto||LKF.anim||LKF.mv)));if(typeof KEYS!=="undefined"&&KEYS.size)return true;if(typeof TL!=="undefined"&&TL&&TL.walk)return true;
 if(scene==="hall"){if((typeof CAM!=="undefined"&&CAM&&CAM.target)||FX.length||T-HURT<600||PLY.y>0||PLY.climb||(SWING&&T-SWING.t0<700)||SW||SWQ||VP.length||COOK)return true;
  if(scene==="hall"&&!scholar()&&mobsOf(hallId).some(m=>m.hp>0&&!m.friendly))return true}
 return false}
const hasProgress=()=>S.solved.length>0;
/* phone helpers (1 Dec 2026). The screen stays awake while a lock is open (Screen Wake Lock: Safari 16.4+, Chrome);
   it is let go when you leave the lock or the page is hidden, and asked for again when you come back. buzz() is a short
   vibration when a step of a lock clicks into place (Android; iPhones have no vibration for web pages). */
let WAKEL=null;
async function wakeSync(){const want=scene==="lock"&&document.visibilityState==="visible";
 if(want&&!WAKEL&&navigator.wakeLock){try{const w=await navigator.wakeLock.request("screen");if(scene!=="lock"||WAKEL){w.release().catch(()=>{});return}WAKEL=w;w.addEventListener("release",()=>{if(WAKEL===w)WAKEL=null})}catch(e){}}
 else if(!want&&WAKEL){const w=WAKEL;WAKEL=null;w.release().catch(()=>{})}}
document.addEventListener("visibilitychange",wakeSync);
function buzz(win){if(scene!=="lock"||!navigator.vibrate)return;try{navigator.vibrate(win?[25,70,25]:12)}catch(e){}}
function go(s){scene=s;sceneT0=now();wake();wakeSync();if(s!=="lock"&&typeof EMB!=="undefined"&&EMB)hideEmbed();if(typeof BP!=="undefined"){BP=null;hidePlaque()}const show=(id,on)=>document.getElementById(id).style.display=on?"":"none";
show("back",s==="lock"||s==="hall");show("turnb",s==="hall");show("help",s==="lock");document.getElementById("menu").style.display=s==="title"?"flex":"none";if(typeof syncTitle==="function")syncTitle();
if(s!=="map"&&s!=="hall"&&s!=="doors"&&typeof MENU!=="undefined"&&MENU){MENU=null;syncTabs();hideDlgs()}HELP=null;SW=null;SWQ=null;VP.length=0;if(s==="doors"||s==="hall")checkAx();axIcon();if(typeof hudUpdate==="function")hudUpdate();if(s!=="hall"&&typeof cookClose==="function"&&COOK)cookClose()}
/* (8 Dec 2026) transitions never hold up play: the new screen is switched in at once (it works straight away) and the
   fade is only a short fade-in from black over it; a new transition during one replaces it */
function fadeTo(s,ms=700,cb){fade={t0:now(),ms:Math.min(320,ms*.45),s,cb:null,sw:true,inOnly:true};go(s);cb&&cb()}
/* ---------- the speed meter (Settings → Speed, or game.html?perf=1) ----------
   Frames a second, the slowest frame and the longest touch delay over the last two seconds, measured on the phone
   itself, so a slow phone can be reported in numbers. Touch delay: from the moment the screen was touched to the next
   frame the browser shows. */
const PERF={on:false,ft:[],tf:[],pend:[],lastF:0,shown:0,el:null};
function perfShow(on){PERF.on=!!on;if(!PERF.el){PERF.el=document.createElement("div");PERF.el.id="perf";document.body.appendChild(PERF.el)}PERF.el.style.display=on?"block":"none";PERF.ft=[];PERF.tf=[];PERF.pend=[]}
for(const ev of["pointerdown","pointermove"])addEventListener(ev,e=>{if(PERF.on&&PERF.pend.length<64)PERF.pend.push(e.timeStamp)},{passive:true,capture:true});
function perfTick(T){if(!PERF.on)return;if(PERF.lastF)PERF.ft.push([T,T-PERF.lastF]);PERF.lastF=T;for(const ts of PERF.pend)PERF.tf.push([T,T-ts]);PERF.pend.length=0;
 const cut=T-2000;while(PERF.ft.length&&PERF.ft[0][0]<cut)PERF.ft.shift();while(PERF.tf.length&&PERF.tf[0][0]<cut)PERF.tf.shift();
 if(T-PERF.shown<500)return;PERF.shown=T;const n=PERF.ft.length,worst=Math.max(0,...PERF.ft.map(x=>x[1])),tch=PERF.tf.length?Math.max(...PERF.tf.map(x=>x[1])):null;
 PERF.el.textContent=`${Math.round(n/2)} fps · slowest ${Math.round(worst)} ms · touch ${tch==null?"–":Math.round(tch)+" ms"}`;PERF.el.style.color=worst>100||tch>150?"#ff8a7a":worst>40||tch>60?"#ffd27a":"#a8f0b0"}
/* ---------- Simple mode (Settings → Speed): no glow ----------
   No glow anywhere, no gold shine or finger trail on the front-door locks, still (not pulsing) hints and no fireworks on
   a proof plate. Everything still works: the hints are still there, they just do not move. If the phone is clearly
   struggling (most frames slower than 1/20 s for three seconds, however few while something moves), it is switched on once by
   itself, with a note saying where to switch it back. */
const SLOW={n:0,bad:0,t0:0,last:0};
function setLite(on){S.lite=!!on;save();LOCKBG=null;HBG=null;if(EMB&&EMB.box)EMB.box.classList.toggle("lite",S.lite);const sv=document.getElementById("svf");if(sv)sv.classList.toggle("lite",S.lite)}
/* automatic quality: first glow off (Simple mode), then, if frames are still slow, fewer canvas pixels (2 → 1.5 → 1 per
   CSS pixel). Each step waits for another 3 s of moving frames. A sharpness the player chose (S.resAuto 0) is left alone. */
function setRes(r,auto){r=r>=2?2:r>=1.5?1.5:1;S.res=r;S.resAuto=auto?1:0;save();if(r===RESCAP)return;RESCAP=r;resize();LOCKBG=null;HBG=null;if(typeof wake==="function")wake()}
function slowWatch(T,active){const dt=T-SLOW.last;SLOW.last=T;const lite=S.lite,canStep=lite&&S.liteAuto&&S.resAuto!==0&&DPR>1;
 if((lite&&!canStep)||(!lite&&S.liteAuto)||!active||dt>500||!(scene==="lock"||scene==="hall"||scene==="doors"))return;if(!SLOW.t0)SLOW.t0=T;SLOW.n++;if(dt>50)SLOW.bad++;
 if(T-SLOW.t0>3000){if(SLOW.n>=6&&SLOW.bad/SLOW.n>.5){if(!lite){S.liteAuto=1;setLite(true);if(typeof syncToggles==="function")syncToggles();toast("Glow is off so the game runs smoothly on this phone. Settings → Speed turns it back on.")}
  else{setRes(DPR>1.5?1.5:1,true);toast("The picture is a little less sharp so the game keeps up. Settings → Speed → Sharpness sets it back.")}}SLOW.n=SLOW.bad=0;SLOW.t0=T}}
function frame(){const T=now(),t=(T-sceneT0)/1000,tick=Math.min(.1,(T-lastTick)/1000);lastTick=T;perfTick(T);slowWatch(T,moving(T));
if(!moving(T)&&T-lastT<IDLE_MS[scene]*(S.saver?3:1)){sysTick(tick);if(!fade)roomWatch();requestAnimationFrame(frame);return}
ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.shadowBlur=0;
if(scene==="title")drawTitle(t);else if(scene==="intro")drawIntro(t);else if(scene==="doors")drawDoors(t);else if(scene==="lock")drawLock(t);else if(scene==="hall")drawHall(t);else if(scene==="map")drawMap(t);
if(scene==="doors"||scene==="hall"){drawVP();drawSwing();drawHold(now()/1000)}if(scene==="hall"){drawSwingFP();laurelTick()}panelSync();hanoiSync();healBtnSync();redSync();dodgeBtnSync();comboDraw();if(typeof tabsDock==="function")tabsDock();obsSync();lockItemsSync();achCheck();drawLockTimer();cookDraw();sysTick(tick);
if(fade){const u=(T-fade.t0)/fade.ms;if(u>=.5&&!fade.sw){fade.sw=true;go(fade.s);fade.cb&&fade.cb()}const a=fade.inOnly?Math.max(0,1-u):u<.5?u*2:Math.max(0,2-u*2);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.fillRect(0,0,W,H);if(u>=1)fade=null}
if(!fade)roomWatch();lastT=T;requestAnimationFrame(frame)}


/* (3 Dec 2026) vision goes red below a third of your health: a red edge that deepens (and beats faintly) as health falls */
function redSync(){let r=document.getElementById("redv");if(!r){r=document.createElement("div");r.id="redv";document.body.appendChild(r)}
 const on=!scholar()&&(scene==="hall"||scene==="lock"),f=on?EN.health.hp(S)/EN.health.MAX:1,a=f<1/3?Math.min(.85,(1/3-f)*3*.75+.18)*(0.88+.12*Math.sin(now()/260)):0;
 const v=a.toFixed(2);if(r.dataset.a!==v){r.dataset.a=v;r.style.opacity=v}}

/* a combo flashes its multiplier for a moment (3 Dec 2026) */
function comboDraw(){if(scene!=="hall"||!COMBO.show||now()-COMBO.show>700)return;const u=(now()-COMBO.show)/700;ctx.save();ctx.globalAlpha=1-u;ctx.fillStyle="#ffd27a";ctx.font=`700 ${Math.round(Math.min(W,H)*.07)}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.fillText(`Combo ×${[1,1.5,2][COMBO.n-1]}`,W/2,H*.38-u*30);ctx.restore()}
