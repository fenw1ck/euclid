/* game/draw.js: drawing helpers, the room cache, the scene loop and redraw scheduling.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- drawing helpers ---------- */
/* a glow is one soft dot per colour, drawn once and kept; each glow is that dot, stretched and faded */
const GLOWS={};
function glowDot(c){const k=c.map(v=>Math.round(v)).join(",");let g=GLOWS[k];if(!g){g=document.createElement("canvas");g.width=g.height=128;const x=g.getContext("2d"),gr=x.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,`rgba(${k},1)`);gr.addColorStop(1,`rgba(${k},0)`);x.fillStyle=gr;x.fillRect(0,0,128,128);GLOWS[k]=g}return g}
function glow(x,y,r,a,c=[255,205,110]){if(a<=0||r<=0)return;const ga=ctx.globalAlpha;ctx.globalAlpha=ga*Math.min(1,a);ctx.drawImage(glowDot(c),x-r,y-r,2*r,2*r);ctx.globalAlpha=ga}
function circ(x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}
function poly(pts){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath()}
/* a groove cut into bronze: a dark cut, a lit lower wall, a darker floor */
function groove(path,w){ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
ctx.translate(w*.28,w*.28);path();ctx.strokeStyle="rgba(255,228,175,.38)";ctx.lineWidth=w;ctx.stroke();
ctx.translate(-w*.56,-w*.56);path();ctx.strokeStyle="rgba(38,18,4,.78)";ctx.lineWidth=w;ctx.stroke();
ctx.translate(w*.28,w*.28);path();ctx.strokeStyle="rgba(78,42,12,.95)";ctx.lineWidth=w*.55;ctx.stroke();ctx.restore()}
function pulse(x,y,base,t,c="255,176,60"){const f=(t*1.1)%1;ctx.strokeStyle=`rgba(${c},${1-f})`;ctx.lineWidth=3;circ(x,y,base+base*1.6*f);ctx.stroke()}

/* ---------- only the room you are in, and the rooms next to it, are kept in memory ----------
   The pictures the game makes as it goes (paintings, blueprints, floors, shelves, plant and item sprites, vines, a room's
   fixtures) are caches: each can be made again from the room's number. Every time one is used it is tagged with the place
   it was used in. On entering a new place, anything not used in that room or a room next to it is let go, and the rooms
   next door are made ready while the phone is idle. Game state (items taken, traps, views) is never dropped. */
const RUSE=new Map();let RPLACE=null,RLAST=null;
const placeTag=()=>RPLACE!=null?RPLACE:(scene==="hall"||scene==="green"||scene==="lock")?hallId:scene;
function rTouch(name,key){const k=name+"\u0000"+key;let t=RUSE.get(k);if(!t)RUSE.set(k,t=new Set());t.add(placeTag())}
function rKeep(){const n=hallId,keep=new Set([n,...(WNB[n]||[])]);if(!(scene==="hall"||scene==="green"||scene==="lock"))keep.add(scene);if(scene==="doors")[1,4].forEach(x=>keep.add(x));return keep}
function rEvict(){const keep=rKeep(),C={ART,BPC,TIMG,FIXT,FLOORTEX,SHELF,PSPR};let n=0;
 for(const[k,tags]of RUSE){for(const t of[...tags])if(!keep.has(t))tags.delete(t);if(tags.size)continue;RUSE.delete(k);const i=k.indexOf("\u0000"),name=k.slice(0,i),key=k.slice(i+1);
  if(name==="VC")VC.delete(key);else if(C[name]&&key in C[name]){delete C[name][key];if(name==="ART")delete PAINTS[key];n++}}return n}
function rPrefetch(){const n=hallId,nb=(WNB[n]||[]).filter(m=>m&&WR(m)),idle=window.requestIdleCallback||(f=>setTimeout(f,200));
 nb.forEach(m=>idle(()=>{if(hallId!==n)return;RPLACE=m;try{fixturesOf(m);if(hasLock(m))artCanvas(m)}catch(e){}finally{RPLACE=null}}))}
function roomWatch(){const p=placeTag()+"|"+hallId;if(p===RLAST)return;RLAST=p;rEvict();if(scene==="hall")rPrefetch()}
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
function moving(T){if(fade||T<WAKE||PADS)return true;if(!IDLE_MS[scene])return true;if(scene==="lock")return!EMB&&!!(HELP||LK.drag||LK.auto||LK4.drag||LK4.anim||(LKF&&(LKF.drag||LKF.auto||LKF.anim||LKF.mv)));if(typeof KEYS!=="undefined"&&KEYS.size)return true;
 if(scene==="hall"||scene==="green"){if((typeof CAM!=="undefined"&&CAM&&CAM.target)||FX.length||T-HURT<600||PLY.y>0||PLY.climb||(SWING&&T-SWING.t0<700)||SW||SWQ||VP.length||COOK)return true;
  const m=scene==="hall"&&!scholar()&&mobOf(hallId);if(m&&m.hp>0&&!m.friendly)return true}
 return false}
const hasProgress=()=>S.solved.length>0;
function go(s){scene=s;sceneT0=now();wake();if(s!=="lock"&&typeof EMB!=="undefined"&&EMB)hideEmbed();if(typeof BP!=="undefined"){BP=null;hidePlaque()}const show=(id,on)=>document.getElementById(id).style.display=on?"":"none";
show("back",s==="lock"||s==="hall"||s==="green");show("mapb",s==="doors"||s==="hall"||s==="map");show("relock",s==="hall");show("turnb",s==="hall");show("help",s==="lock");document.getElementById("menu").style.display=s==="title"?"flex":"none";if(typeof syncTitle==="function")syncTitle();
document.getElementById("mapb").textContent="☰ Menu";if(s!=="map"&&s!=="hall"&&s!=="doors"&&typeof MENU!=="undefined"&&MENU){MENU=null;syncTabs();hideDlgs()}HELP=null;SW=null;SWQ=null;VP.length=0;if(s==="doors"||s==="hall")checkAx();axIcon();if(typeof hudUpdate==="function")hudUpdate();if(s!=="hall"&&typeof cookClose==="function"&&COOK)cookClose()}
function fadeTo(s,ms=700,cb){if(fade)return;fade={t0:now(),ms,s,cb,sw:false}}
/* ---------- the speed meter (Settings → Phone, or game.html?perf=1) ----------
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
function frame(){const T=now(),t=(T-sceneT0)/1000,tick=Math.min(.1,(T-lastTick)/1000);lastTick=T;perfTick(T);
if(!moving(T)&&T-lastT<IDLE_MS[scene]){sysTick(tick);if(!fade)roomWatch();requestAnimationFrame(frame);return}
ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.shadowBlur=0;
if(scene==="title")drawTitle(t);else if(scene==="intro")drawIntro(t);else if(scene==="doors")drawDoors(t);else if(scene==="lock")drawLock(t);else if(scene==="hall")drawHall(t);else if(scene==="map")drawMap(t);else if(scene==="green")drawGreen(t);
if(scene==="doors"||scene==="hall"){drawVP();drawSwing();drawHold(now()/1000)}if(scene==="hall")drawSwingFP();drawLockTimer();cookDraw();sysTick(tick);
if(fade){const u=(T-fade.t0)/fade.ms;if(u>=.5&&!fade.sw){fade.sw=true;go(fade.s);fade.cb&&fade.cb()}const a=u<.5?u*2:Math.max(0,2-u*2);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle=`rgba(0,0,0,${a})`;ctx.fillRect(0,0,W,H);if(u>=1)fade=null}
if(!fade)roomWatch();lastT=T;requestAnimationFrame(frame)}

