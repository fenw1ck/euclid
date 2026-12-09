/* game/systems.js: time, health, HUD, keys, ledges, the Euler puzzle, traps, combat, cooking, the minimap, lock timers.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- game systems (25 Nov 2026): time, health, HUD and minimap, keys, lock timers, ledges, traps, combat,
   cooking, kitchens and fuel. The rules and numbers live in engine.js (Art Assets, "Game engine" tab); this block
   only applies them to this game's rooms. Saved: S.time, S.hp, S.cool, S.wood, S.kindling, S.wield, S.mob, S.path,
   S.fruit, S.chop. ---------- */
const EN=window.ENGINE;
S.cool=S.cool||{};S.mob=S.mob||{};S.path=S.path||{};S.fruit=S.fruit||{};S.chop=S.chop||{};if(S.hp==null)S.hp=EN.health.MAX;S.inv=(S.inv||[]).filter(id=>id!=="cauldron"&&!/^produce-(zinnia|marigold)/.test(id)).map(id=>id==="sword-bronze"?"weapon-gnomon-bronze":id==="sword-star"?"weapon-sky-starmetal":id); /* 2 Dec 2026: the ornamental swords became real blades; flowers are decor only */ /* the cauldron is part of the campfire now */if(S.time==null)S.time=EN.clock.START;
if(S.gv!==2){S.grow={};S.gv=2}
if(S.wv!==3&&WORLD.v===3){ /* house v3: room numbers mean new rooms, so what was kept room by room starts afresh */
 for(const k of["rooms","taken","opened","drops","dead","grow","hill","picked","mob","path","fruit","chop","arm","shieldHits","vd"])S[k]={};for(const k of["trapsOff","knWon","shopSeed","pegWon","hanoi","hanWon","shelvesRead","marker","at"])delete S[k];
 const mv={1:2,2:3,3:5,5:7,7:11,11:13,13:17,17:19,19:23,23:29,29:31,31:37,37:41,41:43,43:47,48:1},st={},sm={};
 for(const k in S.statues||{}){const t=mv[k];if(t!=null)st[t]=S.statues[k];else S.frags=(S.frags||0)+S.statues[k]} /* Ramanujan's pieces come back */
 for(const k in S.statueM||{}){const t=mv[k];if(t!=null)sm[t]=S.statueM[k]}S.statues=st;S.statueM=sm;S.wv=3} /* growing plants used to wait for the next lock; now they wait for the clock */
/* the spine (3 Dec 2026): the house was rebuilt (WORLD.seed changed) so that one lock room leads to the next. Rooms keep
   their numbers and everything kept room by room stays; only places on a floor move: you stand at your room's door
   (the path back follows the new house), and things lying on floors and creatures are moved inside the new walls. */
if(S.ws!==WORLD.seed){if(S.ws!=null||S.at){const fit=n=>{if(!WR(n))return null;const A=roomGeo(n,[1,0]),B=roomGeo(n,[0,1]);return{w:Math.min(A.RW,B.RW)*.8,l:Math.min(A.RL,B.RL)}},
  pin=(o,f)=>{if(o&&typeof o.x==="number")o.x=clamp(o.x,-f.w,f.w);if(o&&typeof o.z==="number")o.z=clamp(o.z,.6,f.l-.6)};
  if(S.at&&WR(S.at.id)){const ch=[];let r=S.at.id;while(r!=null&&r!==0){ch.unshift(r);r=WR(r)?WR(r).host:null}S.at={id:S.at.id,F:canonF(S.at.id),x:0,z:1,stack:ch}}else delete S.at;
  for(const k of["drops","mob"])for(const n in S[k]||{}){const f=fit(+n);if(!f){delete S[k][n];continue}const v=S[k][n];(Array.isArray(v)?v:[v]).forEach(o=>pin(o,f))}}
 S.ws=WORLD.seed}
const PZ=()=>CAM.z+1.25; /* where you stand: a little ahead of the camera */
/* --- time and health --- */
let saveT=0,HURT=0;
/* the clock (and a lock's timer) stop while you read the map or look in your bag or the shop */
const paused=()=>scene==="map"||MENU!=null||document.getElementById("bag").style.display==="block"||(typeof BOOK!=="undefined"&&!!BOOK);
function sysTick(dt){if(scene==="title"||scene==="intro"||fade||paused())return;const m=dt*EN.clock.MIN_PER_SEC;EN.clock.tick(S,dt);EN.health.regen(S,m);{const nk=neck();if(nk&&nk.regen)EN.health.heal(S,nk.regen*dt/NECK_REGEN_SEC)}saveT+=dt;if(saveT>5){saveT=0;save()}hudUpdate()}
/* a worn necklace (26 Nov 2026): fire or poison immunity takes its share of that harm; a caduceus heals over time.
   NECK_REGEN_SEC: the healing is per this many real seconds of play (60: a real minute, which is a game hour). */
const NECK_REGEN_SEC=60,neck=()=>S.worn&&S.worn.necklace?itemById(S.worn.necklace):null;
const neckLine=it=>!it?"":(it.fire?` · fire immunity ${Math.round(it.fire*100)}%`:"")+(it.poison?` · poison immunity ${Math.round(it.poison*100)}%`:"")+(it.regen?` · heals ${it.regen} health a minute`:"")+(it.maxhp?` · +${it.maxhp} maximum health`:"");
/* everything worn (2 Dec 2026): fire and poison resistance from any piece (a necklace, wool trousers, a linen chiton)
   add up as shares of what is left; extra maximum health (maxhp) from gloves and greaves raises EN.health.MAX */
addEventListener("load",()=>{try{wornMaxSync()}catch(e){}});
const wornItems=()=>Object.values(S.worn||{}).map(itemById).filter(Boolean);
function wornMaxSync(){const m=100+wornItems().reduce((a,it)=>a+(+it.maxhp||0),0);EN.health.MAX=m;if(EN.health.hp(S)>m){S.hp=m}hudUpdate&&hudUpdate()}
function hurt(n,why,type){if(scholar()||paused())return; /* (8 Dec 2026) nothing hurts while the Bag or a menu is open */const W0=type?wornItems().filter(it=>it[type]):[],imm=1-W0.reduce((a,it)=>a*(1-it[type]),1);if(imm>0){const n0=n;n=Math.round(n*(1-imm));if(n<n0)setTimeout(()=>toast(`Your ${W0.map(it=>it.name).join(" and ")} turn${W0.length>1?"":"s"} aside ${n0-n} of the ${type==="fire"?"fire":"poison"}.`),900)}
 if(n<=0)return;HURT=now();sfxRattle();const out=EN.health.damage(S,n);hudUpdate();toast(`−${n} health: ${why}`);if(out)faint();save()}
/* fainting (2 Dec 2026): you wake in the room you fainted in, by the door you came in by, with half your health; the
   room's creatures have drawn back to its far end and leave you be for a few seconds. Outside a room (the front
   doors), you wake where you are. */
let FAINTT=-1e9;
function faint(){const r=EN.health.faint(S);HOLD=null;BDRAG=null;bagClose();cookClose();PLY.y=0;PLY.jt=-1;FAINTT=now();
 if(scene==="hall"){const G=roomGeo(hallId);CAM={x:0,z:0,target:null};for(const m of mobsOf(hallId))if(m.hp>0){m.z=Math.max(.8,G.RL-1.2-Math.random()*.8);m.t=0}}
 save();setTimeout(()=>toast(`You faint… and come round where you fell, by the door.${r.lost?` ${r.lost} coins are gone.`:""}`),900);fadeTo(scene==="lock"?lockFrom:scene,1200)}
/* --- the HUD: clock, health bar, fuel, wielded weapon --- */
/* hudUpdate runs every frame: it only writes to the page when a value really changed (each write makes the browser re-check its layout) */
const HUDV={};function hudSet(id,k,v){const c=id+"."+k;if(HUDV[c]===v)return;HUDV[c]=v;const e=document.getElementById(id);if(k==="text")e.textContent=v;else e.style[k]=v}
function hudUpdate(){if(!document.getElementById("shud"))return;const on=!scholar()&&(scene==="doors"||scene==="hall"||scene==="lock");hudSet("shud","display",on?"":"none");if(HUDV.shudon!==on){HUDV.shudon=on;document.body.classList.toggle("shudon",on)}if(!on)return;
 const hp=EN.health.hp(S),w=S.wield&&itemById(S.wield.id);hudSet("hclock","text",(EN.clock.isNight(S.time)?"☾ ":"☀ ")+EN.clock.fmt(S.time));
 const pc=hp/EN.health.MAX*100;hudSet("hhp","width",pc+"%");hudSet("hhp","background",pc<25?"#e0402a":pc<50?"#e0a030":"#5ab04a");hudSet("hhpt","text",String(Math.ceil(hp))+(EN.health.MAX>100?" / "+EN.health.MAX:""));
 hudSet("hfuel","text",`🪵 ${S.wood||0} · kindling ${S.kindling||0}`);hudSet("hwep","text",w?`${w.name} (${S.wield.left}/${w.dur})`:"Fists")}
/* --- keys: the usual PC layout (ENGINE.keys) --- */
function keyHelp(){const box=document.getElementById("keys");if(box.style.display==="block"){box.style.display="none";return}
 box.innerHTML=`<div class="bh"><b>Keys</b><span></span><button class="btn" id="keysx">✕</button></div><table>${EN.keys.list().map(([a,l,k])=>`<tr><td>${k.map(x=>`<kbd>${esc(x)}</kbd>`).join(" ")}</td><td>${esc(l)}</td></tr>`).join("")}</table>`;box.style.display="block";document.getElementById("keysx").onclick=()=>box.style.display="none"}
addEventListener("keydown",e=>{if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"||e.target.tagName==="TEXTAREA"))return;if(scene==="title"||scene==="intro")return;
 const a=EN.keys.action(e.key);if(!a&&!MENU&&scene==="hall"&&!e.repeat){const k=e.key.toLowerCase();if(k==="t"){turnRound();return}if(k==="n"){S.mini=S.mini==="room"?"house":"room";save();return}}if(a==="heal"&&scene==="hall"&&!MENU){quickHeal();return}if(a==="dodge"&&scene==="hall"&&!MENU){dodge();return}if(!a)return;const bagOpenNow=document.getElementById("bag").style.display==="block";
 if(COOK&&COOK.run&&!COOK.run.res&&(a==="jump"||a==="interact")){e.preventDefault();cookStop();return}
 if(REBIND)return;if(a==="close"&&MENU){menuClose();return}if(a==="map"&&(scene==="doors"||scene==="hall"||scene==="map")){if(MENU==="map")menuClose();else menuOpen("map");return}if(a==="bag"&&!scholar()&&(scene==="doors"||scene==="hall"||scene==="map")){e.preventDefault();if(MENU==="inv")menuClose();else menuOpen("inv");return}if(MENU)return;
 if(a==="close"){if(COOK){cookClose();return}if(bagOpenNow){bagClose();return}if(document.getElementById("keys").style.display==="block"){document.getElementById("keys").style.display="none";return}if(HOLD){HOLD=null;toast("You put it away.");return}if(scene==="map"){if(MENU)menuClose();else{REVEAL=false;fadeTo(mapPrev,400)}return}if((scene==="hall"||scene==="doors")&&!scholar()){menuOpen("inv");return} /* (8 Dec 2026) Esc opens the Bag; Esc again closes it */if(scene!=="doors")document.getElementById("back").click();return}
 if(a==="bag"){e.preventDefault();if(bagOpenNow)bagClose();else if(document.getElementById("bagb").style.display!=="none")bagOpen();return}
if(a==="look"){lookToggle();return}
 if(e.key.toLowerCase()==="n"&&scene==="hall"){S.mini=S.mini==="room"?"house":"room";save();return}
 if(e.key.toLowerCase()==="t"&&scene==="hall"){turnRound();return}
 if(a==="map"){if(scene==="doors"||scene==="hall"||scene==="map"){if(MENU)menuClose();else menuOpen("map")}return}
 if(a==="help"){keyHelp();return}
 if(scene!=="hall"||bagOpenNow||COOK)return;
 if(a==="jump"){e.preventDefault();jump()}else if(a==="climb")climb();else if(a==="attack")attack();else if(a==="interact")interact()});
/* --- ledges, jumping, climbing, falling --- */
const PLY={y:0,jt:-1,base:0,climb:null};const LEDGES={};
function ledgeOf(n,busyR){if(n in LEDGES)return LEDGES[n];if(scholar())return LEDGES[n]=null;const RT=roomType(n),G=roomGeo(n,RT),R=rng(n*733+29);R(); /* every room has a ledge (26 Nov 2026): it is the safe way past the room's doorway trap */
 let s=R()<.5?-1:1;const len=1.4+R()*.6;R();const h=EN.moves.LEDGE_HEIGHTS[0];let z0=null;for(let k=0;k<16;k++){if(k===8)s=-s;const z=1.0+(k%8)*.1;if(!busyR||!busyR(s,z,z+len)){z0=z;break}}if(z0==null)z0=1.0;
 const L={s,z0,z1:z0+len,h,d:.8,item:R()<EN.moves.LEDGE_ITEM_CHANCE};if(L.item){let it=roomItems(n).find(x=>x.id!=="chest");const ch=!it&&roomItems(n).find(x=>x.id==="chest"&&x.holds&&x.holds.length>1&&!S.opened[x.uid]);
   if(ch){it={uid:`${n}:L`,id:ch.holds.pop()};RITEMS[n].push(it)} /* no table find: the ledge takes one out of the chest */
   if(it){it.lift=0;L.uid=it.uid;it.x=s*(G.RW-.4);it.z=(L.z0+L.z1)/2;it.ledge=L.h;it.vf=fkey(viewF(n))}}return LEDGES[n]=L}
function onLedgeArea(L,x,z){return L&&z>=L.z0&&z<=L.z1&&L.s*x>=CURG.RW-L.d-.05}
function jump(){if(PLY.jt>=0||PLY.climb)return;PLY.jt=0;sfxChime(false)}
function climb(){const L=LEDGES[hallId];if(!L||PLY.base>=L.h){toast("Nothing to climb here.");return}const z=PZ();if(z<L.z0-.2||z>L.z1+.2||L.s*CAM.x<CURG.RW-L.d-1.1){toast("Walk up to the ledge to climb it.");return}
 PLY.climb={t0:now(),x0:CAM.x,L};toast(L.h>EN.moves.JUMP_H?"You climb up.":"You pull yourself up.")}
/* called from hallMove with the wished-for step; handles the ledge as a solid block and the fall off its edge */
function stepWithLedges(nx,nz,dt){const L=LEDGES[hallId],R=CURG.RW-.45;
 if(PLY.climb){const u=(now()-PLY.climb.t0)/1000/EN.moves.CLIMB_T;if(u>=1){PLY.base=PLY.climb.L.h;PLY.y=PLY.base;PLY.landT=now();nx=CAM.x=PLY.climb.L.s*(CURG.RW-.75);nz=CAM.z;PLY.climb=null}else{PLY.y=PLY.base+(PLY.climb.L.h-PLY.base)*u;return}}
 if(PLY.jt>=0){PLY.jt+=dt;if(PLY.jt>EN.moves.JUMP_T)PLY.jt=-1}
 const jy=PLY.jt>=0?EN.moves.jumpY(PLY.jt):0,x=clamp(nx,-R,R),z=clamp(nz,0,Math.max(0,CURG.RL-.6));
 if(L){const inNew=onLedgeArea(L,x,z+1.25);if(inNew&&PLY.base<L.h){if(PLY.base+jy>=L.h-.05){PLY.base=L.h;PLY.jt=-1;PLY.landT=now();sfxRustle&&sfxRustle()}else{CAM.z=z;return}} /* bumped into the ledge: stay beside it */
  else if(!inNew&&PLY.base>=L.h){const dmg=EN.moves.fallDamage(L.h);PLY.base=0;FX.push({kind:"thud",t0:now()});PLY.landT=now();if(dmg)hurt(dmg,`a fall of ${L.h} m`)}}
 CAM.x=x;CAM.z=z;PLY.y=PLY.base+jy;
 /* (8 Dec 2026) crossing a set trap along the ledge: the screen edges glow green, with a chime */
 if(L&&L.h>0&&PLY.base>=L.h&&S.arm&&S.arm[hallId]&&!noTraps(hallId)){const tz1=L.z0+1.1,pz=PZ();if(PLY.passZ!=null&&((PLY.passZ<tz1)!==(pz<tz1))&&PLY.passRoom===hallId){safeGlow()}PLY.passZ=pz;PLY.passRoom=hallId}else PLY.passZ=null}
function safeGlow(){let e=document.getElementById("safeglow");if(!e){e=document.createElement("div");e.id="safeglow";e.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:6;box-shadow:inset 0 0 90px 24px rgba(110,220,140,.55);opacity:0;transition:opacity .25s";document.body.appendChild(e)}e.style.opacity=1;clearTimeout(safeGlow.t);safeGlow.t=setTimeout(()=>e.style.opacity=0,650);sfxChime&&sfxChime(false)}
/* the view settles after landing: a short dip of the eye (0.3 s) */
function landDip(){const u=(now()-(PLY.landT||-1e9))/300;return u>=0&&u<1?.09*Math.sin(Math.PI*u):0}
function drawLedge(addR,P,f,CZ){const L=LEDGES[hallId];if(!L)return;const RW=CURG.RW,FY=1.1,xa=L.s*RW,xb=L.s*(RW-L.d),y=FY-L.h;
 addR(L.z1+.01,()=>{const r0=Math.max(.45,L.z0-CZ),r1=L.z1-CZ;if(r1<.45)return;const q=(pts,c)=>{ctx.fillStyle=c;poly(pts);ctx.fill();ctx.strokeStyle="rgba(40,30,20,.5)";ctx.lineWidth=1;ctx.stroke()};
  const fg=(c,r)=>{const k=Math.exp(-(r-1)*.15);return`rgb(${c.map(v=>Math.round(v*k)).join(",")})`},rm=(r0+r1)/2;
  q([P(xb,y,r0),P(xb,y,r1),P(xb,FY,r1),P(xb,FY,r0)],fg([110,98,84],rm));q([P(xa,y,r0),P(xb,y,r0),P(xb,y,r1),P(xa,y,r1)],fg([138,126,108],rm));if(L.z0-CZ>.45)q([P(xa,y,r0),P(xb,y,r0),P(xb,FY,r0),P(xa,FY,r0)],fg([124,112,96],r0));
  ctx.strokeStyle="rgba(50,40,30,.35)";for(let k=1;k<4;k++){const yy=y+(FY-y)*k/4;ctx.beginPath();ctx.moveTo(...P(xb,yy,r0));ctx.lineTo(...P(xb,yy,r1));ctx.stroke()}
  ctx.strokeStyle="rgba(236,222,190,.85)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...P(xb,y,r0));ctx.lineTo(...P(xb,y,r1));if(L.z0-CZ>.45)ctx.lineTo(...P(xa,y,r1)),ctx.moveTo(...P(xb,y,r0)),ctx.lineTo(...P(xa,y,r0));ctx.stroke();ctx.lineWidth=1})}
/* --- the building's Euler puzzle (26 Nov 2026): walk each doorway once a day ---
   Every doorway you walk through is marked for the day (S.walk). Walk back through one already marked, and the room
   you step into sets its doorway trap (S.arm): a strip of pressure plates across the floor just inside the entrance,
   beside the room's ledge, so it lies between you and the room's doors.
   It fires spikes from the floor or flames from the walls when you step on it. To pass it safely, walk along the
   ledge above it, jump it (spikes only), drop an item on it (the trap spends itself on the item), carry a Bronze
   Shield (three blows) or wear a cape (one blow a day), or drink a Ghost Draught (an hour). At dawn every doorway
   counts as unwalked again and every trap disarms. Using a door on the far side of a set strip walks you across it. */
S.arm=S.arm||{};
/* no traps at all in Scholar mode, nor in the rooms of the first four proofs (27 Nov 2026): rooms 1-4, the entrance hall,
   and any room whose walls hold one of those locks */
const noTrapsBase=n=>scholar()||n<=4||n===WORLD.start||hostsOf(n).some(h=>h<=4);
const noTraps=n=>noTrapsBase(n)||trapsOff(n)||solved(48); /* once the last proof is solved the house is at peace: no traps anywhere */ /* a solved trap panel (game/knight.js) or the Golden Ratio Torc switches a room's traps off */
const today=()=>EN.clock.day(EN.clock.now(S));
function walkDay(){if(!S.walk||S.walk.day!==today()){S.walk={day:today(),ways:{}};S.arm={}}return S.walk}
function crossWay(a,b){if(b!=null&&b>0&&a!==b)respawnIn(b);if(a==null||b==null||a===b||scholar())return;const w=walkDay(),k=Math.min(a,b)+"-"+Math.max(a,b);
 if(w.ways[k]){if(b>0&&!noTraps(b)&&!S.arm[b]){S.arm[b]=1;setTimeout(()=>toast("You came back through a doorway you have already walked today. A trap is set in this room."),900)}}else w.ways[k]=1;save()}
function armTrap(n){walkDay();if(!S.arm[n]||noTraps(n))return null;const L=LEDGES[n];if(!L)return null;return{z0:L.z0+.55,z1:L.z0+1.1,kind:rng(n*61+7)()<.5?"floor":"wall"}}
const ghostOn=()=>!!S.ghost&&EN.clock.now(S)<S.ghost;
const stripBetween=(a,b)=>{const t=armTrap(hallId);return!!t&&Math.min(a,b)<t.z0&&Math.max(a,b)>t.z1};
let STRIP={in:false},PEND=null,DOORZ={};
/* trap items (2 Dec 2026). A Painted Amphora set down in a room takes the room's flames: the first fire scorches it and
   it stays where it stands for good (a weapon or the ax breaks it); it goes on taking the flames. */
function amphoraBlocks(n){const L=S.drops[n]||[],a=L.find(d=>d.id==="amphora"||d.id==="amphora-burnt");if(!a)return false;if(a.id==="amphora"){a.id="amphora-burnt";save();toast("The flames break on the amphora. Scorched, it stays where it stands.")}else toast("The scorched amphora takes the flames.");sfxClang();return true}
const platesOff=n=>(S.platesOff||{})[n]===today();
function stripTick(){if(PEND&&!CAM.target){const f=PEND;PEND=null;f();return}const t=armTrap(hallId);if(!t)return;const pz=PZ();if(pz<t.z0||pz>t.z1){STRIP.in=false;return}if(STRIP.in)return;STRIP.in=true;
 const dodge=()=>{S.dodged=(S.dodged||0)+1;save();achCheck(true)};   /* achievements: passing an armed trap unhurt */
 if(ghostOn()||PLY.base>.05)return dodge();       /* a ghost, or up on the ledge beside it */
 if(t.kind==="floor"&&PLY.y>.05)return dodge();   /* jumped the spikes */
 if(t.kind!=="floor"&&amphoraBlocks(hallId))return dodge();
 FX.push({kind:t.kind==="floor"?"spikes":"flame",x:CAM.x,z:pz,t0:now()});
 if(shieldBlock())dodge();else hurt(EN.traps.BACKTRACK_DMG,t.kind==="floor"?"spikes from the floor":"flames from the walls",t.kind==="floor"?null:"fire")}
function shieldBlock(){S.shieldHits=S.shieldHits||{};const worn=S.worn&&S.worn.shield==="shield-bronze",i=worn?-2:S.inv.indexOf("shield-bronze");
 if(i!==-1){const h=(S.shieldHits["shield-bronze"]||0)+1;if(h>=3){if(worn)delete S.worn.shield;else S.inv.splice(i,1);S.shieldHits["shield-bronze"]=0;toast("Your Bronze Shield takes the blow, and splits.")}else{S.shieldHits["shield-bronze"]=h;toast(`Your Bronze Shield takes the blow (${3-h} left).`)}sfxClang();save();bagIcon();return true}
 if(S.worn&&S.worn.cape&&S.capeDay!==today()){S.capeDay=today();save();sfxRustle();toast("Your cape takes the blow. It can do that once a day.");return true}return false}
/* an item set down on a set strip: the trap springs on it, the item is lost, and the trap is spent until it is set again */
function stripDrop(n){const t=armTrap(n),L=S.drops[n];if(!t||!L)return;const k=L.findIndex(d=>d.z>=t.z0-.15&&d.z<=t.z1+.15);if(k<0)return;const d=L.splice(k,1)[0];S.arm[n]=0;save();
 FX.push({kind:t.kind==="floor"?"spikes":"flame",x:d.x,z:d.z,t0:now()});sfxClang();toast(`The trap springs on the ${itemById(d.id).name.toLowerCase()} and is spent.`)}
/* where a doorway sits on the plan, for the map */
function wayPos(a,b){const w=wayAt(a,b)||wayAt(b,a);if(!w)return null;return[w.c[0]+.5+w.d[0]*.5,w.c[1]+.5+w.d[1]*.5]}
/* --- traps: pressure plates and the path trap (an Euler trail on the floor) --- */
const PLATES={},PATHS={};
function platesOf(n){if(noTraps(n))return[];if(n in PLATES){for(const q of PLATES[n])fitView(n,q);return PLATES[n]}const RT=roomType(n),Fc=canonF(n),G=roomGeo(n,Fc),pk=n;const R=rng(n*389+17);if(RT==="greenhouse"||RT==="kitchen"||R()>EN.traps.PLATE_CHANCE||pathOf(n))return PLATES[pk]=[];
 const k=1+Math.floor(R()*3),L=[];for(let i=0;i<k;i++)L.push({x:(R()*2-1)*(G.RW-.9),z:2+R()*Math.max(.5,G.RL-5),t:-1e9,vf:fkey(Fc)});PLATES[pk]=L;return platesOf(n)}
function pathOf(n){if(noTraps(n))return null;if(n in PATHS){const g=PATHS[n];if(g&&g.vf!==fkey(viewF(n))){g.pos=g.pos.map(q=>{const o=fitView(n,{x:q[0],z:q[1],vf:g.vf});return[o.x,o.z]});g.vf=fkey(viewF(n))}return g}const RT=roomType(n),Fc=canonF(n),G=roomGeo(n,Fc),pk=n;const R=rng(n*577+41);if(RT==="greenhouse"||RT==="kitchen"||lvl(n)<5||G.RL<7||R()>EN.traps.PATH_CHANCE)return PATHS[pk]=null;
 const g=EN.traps.pathGraph(n*13+7,3,4,7+Math.floor(R()*3)),zs=[1.6,1.6+(G.RL-4.4)/3,1.6+2*(G.RL-4.4)/3,G.RL-2.8];
 g.pos=g.nodes.map(nd=>[(nd.c-1)*(G.RW-.9),zs[nd.r]]);g.kind=EN.traps.kindFor(n);g.vf=fkey(Fc);PATHS[pk]=g;return pathOf(n)}
function trapTick(){stripTick();const pz=PZ(),px=CAM.x,air=PLY.y>.05;
 if(!platesOff(hallId))for(const p of platesOf(hallId))if(!air&&Math.hypot(p.x-px,p.z-pz)<.4&&now()-p.t>EN.traps.PLATE_RESET_SEC*1000){p.t=now();FX.push({kind:"spikes",x:p.x,z:p.z,t0:now()});hurt(EN.traps.PLATE_DMG,"a pressure plate: spikes!")}
 const g=pathOf(hallId);if(!g||air)return;const st=S.path[hallId]=S.path[hallId]||{walked:[],at:null,done:false};if(st.done)return;
 const j=g.pos.findIndex((q,i)=>g.used.has(i)&&Math.hypot(q[0]-px,q[1]-pz)<.38);if(j<0||j===st.at)return;
 if(st.at==null){st.at=j;save();if(!st.hint){st.hint=1;toast("The floor is a puzzle: walk every line once. Never go back over one.")}return}
 const r=EN.traps.step(g,st.walked,st.at,j);if(!r.edge){st.at=j;return}
 if(r.backtrack){const k=g.kind;if(k==="flame"&&amphoraBlocks(hallId)){st.at=j;save();return}FX.push({kind:k,x:px,z:pz,t0:now(),bad:[st.at,j]});hurt(EN.traps.BACKTRACK_DMG,`you went back over a line: ${EN.traps.KIND_LABEL[k]}`,k==="flame"?"fire":k==="fog"?"poison":null)}
 else if(r.done){st.done=true;const c=8+Math.floor(hallId/3);S.coins=(S.coins||0)+c;sfxChime(true);toast(`Every line once: the trap disarms. A hidden drawer gives ${c} coins.`)}else sfxChime(false);
 st.at=j;save()}
function drawTraps(addR,P,f,CZ,t){const FY=1.1;
 {const tp=armTrap(hallId);if(tp&&tp.z1-CZ>.5)addR(tp.z1,()=>{const RW=CURG.RW,a=Math.max(.45,tp.z0-CZ),b=tp.z1-CZ,n=Math.max(3,Math.round(RW*2/.6));
  for(let i=0;i<n;i++){const xa=-RW+i*2*RW/n,xb=xa+2*RW/n-.05;TRAPS.plate(ctx,[P(xa,FY,a),P(xb,FY,a),P(xb,FY,b),P(xa,FY,b)],{down:false})}
  ctx.save();ctx.globalAlpha=.22+.12*Math.sin(t*4);ctx.fillStyle="#e0201b";poly([P(-RW,FY,a),P(RW,FY,a),P(RW,FY,b),P(-RW,FY,b)]);ctx.fill();ctx.restore();
  if(tp.kind==="wall")for(const sd of[-1,1]){const q=P(sd*RW,.25,(a+b)/2);TRAPS.nozzle(ctx,q[0],q[1],.08*f/((a+b)/2))}})}
 for(const p of platesOf(hallId)){const r=p.z-CZ;if(r<.5)continue;addR(p.z+.4,()=>{const c=[[-.3,-.3],[.3,-.3],[.3,.3],[-.3,.3]].map(([dx,dz])=>P(p.x+dx,FY,r+dz));const u=clamp(1-(now()-p.t)/900,0,1);TRAPS.plate(ctx,[c[0],c[1],c[2],c[3]],{down:u>0});if(u>0){const b=P(p.x,FY,r);TRAPS.spikes(ctx,b[0],b[1],.7*f/r,.6*f/r*u,1)}})}
 const g=pathOf(hallId);if(g){const st=S.path[hallId]||{walked:[]},key=(a,b)=>a<b?a+"-"+b:b+"-"+a,bad=FX.find(x=>x.bad&&now()-x.t0<1500);
  addR(CURG.RL-.5,()=>{for(const[a,b]of g.edges){const ra=g.pos[a][1]-CZ,rb=g.pos[b][1]-CZ;if(ra<.5||rb<.5)continue;TRAPS.edge(ctx,P(g.pos[a][0],FY,ra),P(g.pos[b][0],FY,rb),Math.max(1.5,.05*f/Math.min(ra,rb)),{walked:st.walked.includes(key(a,b)),bad:bad&&key(...bad.bad)===key(a,b)})}
   for(const i of g.used){const q=g.pos[i],r=q[1]-CZ;if(r<.5)continue;const s=P(q[0],FY,r);TRAPS.stud(ctx,s[0],s[1],Math.max(2,.09*f/r),{lit:st.walked.some(k=>k.split("-").map(Number).includes(i)),here:st.at===i})}})}}
/* --- effects: flame jets from the walls, spikes, poison fog, a red flash when hurt --- */
const FX=[];
function drawFX(P,f,CZ,t){const T=now();for(let i=FX.length-1;i>=0;i--){const e=FX[i],u=(T-e.t0)/1000;if(u>1.6){FX.splice(i,1);continue}const r=Math.max(e.kind==="flame"?2.4:.8,(e.z||CZ+2)-CZ);
 if(e.kind==="flame")for(const s of[-1,1]){const a=P(s*CURG.RW,.2,r),b=P(s*-.2,.6,r);TRAPS.nozzle(ctx,a[0],a[1],.08*f/r);TRAPS.flame(ctx,a[0],a[1],b[0],b[1],.35*f/r,t,clamp(Math.sin(u/1.6*Math.PI)*1.6,0,1))}
 else if(e.kind==="spikes"){const b=P(e.x||CAM.x,1.1,r);TRAPS.spikes(ctx,b[0],b[1],1.1*f/r,.8*f/r,clamp(Math.sin(u/1.6*Math.PI)*2,0,1))}
 else if(e.kind==="fog")TRAPS.fog(ctx,W/2,H*.7,Math.max(W,H)*.45,t,clamp(Math.sin(u/1.6*Math.PI)*1.3,0,1))}
 const hu=(T-HURT)/1000;if(hu<.5){ctx.fillStyle=`rgba(200,20,10,${.3*(1-hu/.5)})`;ctx.fillRect(0,0,W,H)}}
/* --- combat --- */
/* creatures (2 Dec 2026): a room's creature comes back, whole, every time you walk into the room again (respawnIn, from
   crossWay). The Indigo Night Cape hides you: every creature stays calm until you strike it. The Tortoiseshell Lyre
   soothes the creature in the room to calm; it has three songs, then it is used up. */
const capeHidden=()=>!!(S.worn&&S.worn.cape==="cape-indigo");
function respawnIn(n){if(S.mob&&S.mob[n])delete S.mob[n]}
/* a room's creatures (house v3): a list, laid out down the room; mobOf(n) is the living one nearest you */
function mobsOf(n){if(scholar()||n===48)return[];let L=S.mob[n];if(L&&!Array.isArray(L))L=S.mob[n]=[L];const G=roomGeo(n);
 if(!L){const RT=roomType(n),Fc=canonF(n),Gc=roomGeo(n,Fc),R=rng(n*41+3),grp=EN.combat.group(lvl(n),RT,7+n,EN.health.MAX);
  L=S.mob[n]=grp.map((c,i)=>Object.assign(c,{friendly:c.friendly||capeHidden(),x:(R()-.5)*Gc.RW,z:Math.min(Gc.RL-1.8,3.2+(i+R()*.8)*Math.max(.8,(Gc.RL-5)/Math.max(1,grp.length))),t:0,face:-1,vf:fkey(Fc)}))}
 return L.map(c=>{const m=fitView(n,c);m.x=clamp(m.x,-(G.RW-.5),G.RW-.5);m.z=clamp(m.z,.8,Math.max(.8,G.RL-1));return m})}
function mobOf(n){const L=mobsOf(n).filter(m=>m.hp>0);if(!L.length)return mobsOf(n)[0]||null;const pz=n===hallId?PZ():0,px=n===hallId?CAM.x:0;return L.reduce((a,m)=>Math.hypot(m.x-px,m.z-pz)<Math.hypot(a.x-px,a.z-pz)?m:a)}
let SWING=null;
const COMBO={n:0,t:0,show:0};
function attack(target){const m=mobOf(hallId);const w=S.wield&&EN.combat.weapon(S.wield.id),broken=S.wield&&S.wield.left<=0,W0=w&&!broken?w:EN.combat.FIST;
 if(SWING&&now()-SWING.t0<W0.rate*1000)return;SWING={t0:now(),id:w&&!broken?S.wield.id:null};if(broken)toast("Your weapon is broken: fists only. Sell it or buy another at the statue.");
 if(!m||m.hp<=0){return}const d=Math.hypot(m.x-CAM.x,m.z-PZ());if(d>W0.reach+.35){if(target)toast("Too far: walk closer.");return}
 /* (3 Dec 2026) from room 20 a creature sometimes steps aside (one blow in five); the swing still costs its time */
 if(lvl(hallId)>=20&&!m.friendly&&Math.random()<.2){m.friendly=false;m.struck=1;m.dodgeT=now();COMBO.n=0;sfxRustle&&sfxRustle();toast(`The ${EN.combat.CREATURES[m.kind].name.toLowerCase()} dodges!`);return}
 /* combos: a blow that lands soon after the last one hits harder, ×1, ×1.5, ×2 */
 let crit=false;if(typeof CRITNEXT!=="undefined"&&CRITNEXT){CRITNEXT=false;crit=true}const tq=now();COMBO.n=tq-COMBO.t<W0.rate*1000+800?Math.min(3,COMBO.n+1):1;COMBO.t=tq;const mul=[1,1.5,2][COMBO.n-1]*(crit?2:1); /* (8 Dec 2026) a held-and-released Attack is a critical hit: double damage */if(crit){COMBO.show=tq;setTimeout(()=>toast("Critical hit!"),0)}if(COMBO.n>1)COMBO.show=tq;
 m.hp-=Math.round(W0.dmg*mul);m.friendly=false;m.struck=1;m.hitT=now();if(w&&!broken&&FREEZER.test(S.wield.id)){m.frozenT=now()+3000;m.arcC="ice"}else m.arcC=crit?"crit":null;if(w&&!broken){S.wield.left--;if(S.wield.left<=0){ /* (8 Dec 2026) a weapon used up leaves your hand at once (it is not kept broken) */
   S.wield=null;save();hudUpdate();toast(`Your ${w.name.toLowerCase()} breaks!${hasWeapons()?(typeof PHONEUI!=="undefined"&&PHONEUI?" Hold Attack to take up another.":" Wield another from the bag."):""}`)}}sfxClang();
 if(m.hp<=0){S.slain=S.slain||{};S.slain[m.kind]=(S.slain[m.kind]||0)+1;const C=EN.combat.CREATURES[m.kind],c=EN.combat.LOOT.coinsMin+Math.round((m.hpMax||C.hp)*EN.combat.LOOT.coinsPerHp);S.coins=(S.coins||0)+c;sfxChime(true);toast(`The ${C.name.toLowerCase()} falls. +${c} coins.`);
  /* (8 Dec 2026) bodies fade 5 s after death; only the toughest creature of the room's group keeps its loot, and
     its body stays, sparkling, until tapped (lootMob) */
  m.deadT=Date.now();const hpOf=x=>x.hpMax||EN.combat.CREATURES[x.kind].hp,grp=mobsOf(hallId),top=grp.reduce((a,b)=>hpOf(b)>hpOf(a)?b:a,grp[0]);if(top===m)m.loot=1}
 save();hudUpdate()}
/* what a creature drops (2 Dec 2026): mostly healing (a potion or food of the room's strength) or a weapon of the room's
   metal; now and then anything a room could hold */
function mobDrop(m){const n=lvl(hallId),R=Math.random(),pick=a=>a[Math.floor(Math.random()*a.length)],ok=id=>{const it=itemById(id);return it&&tierOK(it,n)};
 let id=null;if(R<.45)id=pick(["health-minor","health-greater","health-supreme","potato-baked","dish-potato-soup","dish-bean-stew","dish-ratatouille"].filter(ok))||"health-minor";
 else if(R<.8)id=pick(EN.combat.allWeapons().filter(ok))||null;else if(R<.9)id=pickItem(Math.random,roomType(hallId),n);
 if(id&&addInv(id))setTimeout(()=>toast(`It dropped: ${itemById(id).name}.`),1200)}
function hasWeapons(){return S.inv.some(id=>/^weapon-/.test(String(id)))}
function lootMob(m){if(!m||!m.loot)return;m.loot=0;m.deadT=Date.now()-6000; /* (8 Dec 2026) a looted body goes at once */sfxLoot();mobDrop(m);save()}
/* (8 Dec 2026) elements: the basilisk's bite poisons (2 a second for 4 s), the manticore's sting burns (2 a second for
   3 s); fire and poison necklaces resist as before (hurt's type). The Starmetal Staff freezes what it hits: the creature
   moves and strikes at 40% speed for 3 s. */
const MOBEL={basilisk:"poison",manticore:"fire"},FREEZER=/^weapon-staff-starmetal/,ELEM={};
function elemTick(){const T=now();let tint=null;for(const el of["poison","fire"]){if(!(ELEM[el]>T))continue;tint=el;if(T>=ELEM[el+"N"]){ELEM[el+"N"]=T+1000;hurt(2,el==="poison"?"poison":"the burn",el)}}
 let e=document.getElementById("elemfx");if(!e){e=document.createElement("div");e.id="elemfx";e.style.cssText="position:fixed;inset:0;pointer-events:none;z-index:6;transition:opacity .3s;opacity:0";document.body.appendChild(e)}
 if(tint){const fl=.75+.25*Math.sin(T/90);e.style.boxShadow=tint==="poison"?"inset 0 0 80px 18px rgba(90,200,70,.5)":`inset 0 0 90px 22px rgba(255,${120+Math.round(40*fl)},30,${.45*fl})`;e.style.opacity=1}else e.style.opacity=0}
function mobTick(dt){elemTick();if(typeof SLASHES!=="undefined"&&SLASHES.length&&now()-SLASHES[0].t0>400)SLASHES=SLASHES.filter(x=>now()-x.t0<400);for(const m of mobsOf(hallId))mobTick1(m,dt)}
function mobTick1(m,dt){if(!m||m.hp<=0||now()-FAINTT<6000)return; /* just after you come round they keep their distance */const C=EN.combat.CREATURES[m.kind],px=CAM.x,pz=PZ(),dx=px-m.x,dz=pz-m.z,d=Math.hypot(dx,dz);m.face=dx<0?-1:1;
 if(m.friendly||(capeHidden()&&!m.struck))return;if(d<EN.combat.AGGRO_M&&d>EN.combat.BITE_M*.9){const sp=C.speed*dt/d*(m.frozenT>now()?.4:1);m.x+=dx*sp*.8;m.z=clamp(m.z+dz*sp*.8,.8,CURG.RL-1)}
 /* (3 Dec 2026) from room 40 a badly hurt creature heals itself, once */
 if(lvl(hallId)>=40&&!m.healed&&m.hp<(m.hpMax||C.hp)*.35){m.healed=1;m.hp=Math.min(m.hpMax||C.hp,m.hp+(m.hpMax||C.hp)*.35);m.healT=now();toast(`The ${C.name.toLowerCase()} heals itself!`)}
 if(d<=EN.combat.BITE_M){m.t+=dt*(m.frozenT>now()?.4:1);if(m.t>=C.rate){m.t=0;m.atkT=now();m.pose=Math.floor(Math.random()*3);creatureGrunt(m.kind);if(PLY.y>EN.moves.JUMP_H*.7&&!C.flies){toast(`The ${C.name.toLowerCase()} misses you.`);return}if(now()-DODGE.t<500){toast(`You dodge the ${C.name.toLowerCase()}'s blow.`);return}{const el=MOBEL[m.kind];hurt(m.dmg||C.dmg,`the ${C.name.toLowerCase()}`,el);if(el){ELEM[el]=now()+(el==="poison"?4000:3000);ELEM[el+"N"]=now()+1000}}}}else m.t=Math.min(m.t,C.rate*.5)}
function drawMob(addR,P,f,CZ,t){for(const m of mobsOf(hallId))drawMob1(m,addR,P,f,CZ,t)}
function drawMob1(m,addR,P,f,CZ,t){if(!m)return;const age=m.hp<=0?Date.now()-(m.deadT||0):0;if(m.hp<=0&&!m.loot&&age>5000)return;const r=m.z-CZ,fw=fwd3(m.x,r);if(fw<.6)return;addR(m.z,()=>{const st=EN.combat.state(m),C=EN.combat.CREATURES[m.kind],b=P(m.x,1.1,r),h=(m.kind==="hydra"?1.7:m.kind==="minotaur"?2.1:1.5)*f/fw;
 const hov=C.flies&&st!=="dead"?.25*f/fw*(1+.2*Math.sin(t*4)):0;ctx.save();if(m.hitT&&now()-m.hitT<200)ctx.filter="brightness(1.8)";else if(m.frozenT>now()&&m.hp>0)ctx.filter="saturate(.4) hue-rotate(170deg) brightness(1.15)";if(m.hp<=0&&!m.loot)ctx.globalAlpha=Math.max(0,Math.min(1,(5000-age)/1500));
 /* (8 Dec 2026) poses: breathing, a recoil when struck, and one of three strikes (lunge, rear up, side swipe) */
 {const T=now(),to=m.face>0?1:-1;let dx=0,dy=0,rot=0,sx=1,sy=st!=="dead"?1+.02*Math.sin(t*2.2+m.x*3):1;
  const uh=m.hitT?(T-m.hitT)/260:9;if(uh<1){const k=1-uh;dx-=to*.1*h*k;rot-=to*.12*k}
  const ua=m.atkT?(T-m.atkT)/380:9;if(ua<1&&st!=="dead"){const k=Math.sin(Math.PI*ua);if(m.pose===0){dx+=to*.14*h*k;sx*=1+.08*k;sy*=1-.05*k}else if(m.pose===1){sy*=1+.14*k;dy-=.06*h*k;rot-=to*.06*k}else{rot+=to*.22*k;dx+=to*.05*h*k}}
  ctx.translate(b[0]+dx,b[1]-hov+dy);ctx.rotate(rot);ctx.scale(sx,sy);ctx.translate(-b[0],-(b[1]-hov))}
 CREATURES.draw(ctx,m.kind,b[0],b[1]-hov,h,st,{seed:hallId,mirror:m.face>0,par:Math.max(-1,Math.min(1,(m.x-CAM.x)/Math.max(.5,r)*.8))}); /* (8 Dec 2026) parallax layers: the far limbs slide against the body as you pass */ctx.restore();
 /* (8 Dec 2026) a golden arc of light crosses the creature on each blow */
 if(m.hitT&&now()-m.hitT<340){const u=(now()-m.hitT)/340,cx=b[0],cy=b[1]-hov-h*.5,R=h*.55,a0=-2.4+u*1.6;ctx.save();ctx.lineCap="round";if(!S.lite){ctx.shadowColor="rgba(255,210,110,.9)";ctx.shadowBlur=14}
  const ice=m.arcC==="ice",crit=m.arcC==="crit";if(ice&&!S.lite)ctx.shadowColor="rgba(150,220,255,.9)";for(let k=0;k<3;k++){ctx.strokeStyle=ice?`rgba(${170-k*30},${225-k*10},255,${(1-u)*(1-k*.28)})`:`rgba(255,${215-k*25},${120-k*30},${(1-u)*(1-k*.28)})`;ctx.lineWidth=Math.max(2,h*(crit?.09:.05)*(1-k*.3));ctx.beginPath();ctx.arc(cx,cy,R*(crit?1.15:1)*(1-k*.06),a0-k*.12,a0+(crit?2.2:1.5)-k*.12);ctx.stroke()}ctx.restore()}
 if(m.frozenT>now()&&m.hp>0){ctx.save();ctx.strokeStyle="rgba(200,240,255,.85)";ctx.lineWidth=Math.max(1,h*.012);for(let k=0;k<5;k++){const sx=b[0]+(((k*37)%10)/10-.5)*h*.7,sy=b[1]-hov-h*(.2+((k*53)%10)/14),s=h*.04;ctx.beginPath();for(let j=0;j<3;j++){const a=j*Math.PI/3;ctx.moveTo(sx-Math.cos(a)*s,sy-Math.sin(a)*s);ctx.lineTo(sx+Math.cos(a)*s,sy+Math.sin(a)*s)}ctx.stroke()}ctx.restore()}
 {const el=MOBEL[m.kind],ua=m.atkT?(now()-m.atkT)/450:9;if(el&&ua<1&&m.hp>0){ctx.save();const to=m.face>0?1:-1;for(let k=0;k<8;k++){const q=(ua+k*.11)%1,px=b[0]+to*h*(.15+.5*q),py=b[1]-hov-h*(.55-.3*q)+Math.sin(k*2.1)*h*.06,r=h*(el==="fire"?.05:.025)*(1-q*.5);
   if(el==="fire"){ctx.fillStyle=`rgba(255,${150+((k*40)%90)},40,${.85*(1-q)})`;ctx.beginPath();ctx.moveTo(px,py-r*2);ctx.quadraticCurveTo(px+r,py,px,py+r);ctx.quadraticCurveTo(px-r,py,px,py-r*2);ctx.fill()}else{ctx.fillStyle=`rgba(110,210,80,${.85*(1-q)})`;ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill()}}ctx.restore()}}
 /* (8 Dec 2026) the Attack button's targeting (hold) and swipe slashes, drawn on the creature */
 if(typeof ATK!=="undefined"&&ATK&&ATK.m===m&&m.hp>0){ /* (8 Dec 2026) styled after the proofs' hollows: a carved ring-groove (dark recess, soft inner shadow, a pale lip) with its gold seam; the shrinking band is a thick gold seam; when they meet it lights like a filled hollow */
  const cx=b[0],cy=b[1]-hov-h*.5,R0=h*.22,k=atkScale(ATK),hit=atkMatch(ATK),w=Math.max(9,h*.075),arc=(r,a0,a1)=>{ctx.beginPath();ctx.arc(cx,cy,r,a0,a1);ctx.stroke()};
  ctx.save();ctx.lineCap="round";
  ctx.strokeStyle="rgba(55,40,25,.45)";ctx.lineWidth=w;arc(R0,0,7);ctx.strokeStyle="rgba(0,0,0,.28)";ctx.lineWidth=w*.55;arc(R0-w*.12,0,7);
  ctx.strokeStyle="rgba(0,0,0,.6)";ctx.lineWidth=Math.max(1,w*.1);arc(R0-w/2,0,7);arc(R0+w/2,0,7);ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=Math.max(1,w*.12);arc(R0+w*.42,Math.PI*.15,Math.PI*.85);
  ctx.strokeStyle="#a8821f";ctx.lineWidth=Math.max(2,w*.22);arc(R0,0,7);
  if(hit){ctx.strokeStyle="rgba(255,213,74,.6)";ctx.lineWidth=w*1.4;arc(R0,0,7);ctx.strokeStyle="#fff4b8";ctx.lineWidth=Math.max(2,w*.3);arc(R0,0,7)}
  else{if(!S.lite){ctx.shadowColor="rgba(255,213,74,.9)";ctx.shadowBlur=12}ctx.strokeStyle="rgba(255,213,74,.45)";ctx.lineWidth=w*.95;arc(R0*k,0,7);ctx.shadowBlur=0;ctx.strokeStyle="#a8821f";ctx.lineWidth=Math.max(3,w*.4);arc(R0*k,0,7);ctx.strokeStyle="#ffd54a";ctx.lineWidth=Math.max(1.5,w*.16);arc(R0*k,0,7)}
  ctx.restore()}
 if(typeof SLASHES!=="undefined"&&SLASHES.length){const T=now();for(const s0 of SLASHES){if(s0.m!==m)continue;const u=(T-s0.t0)/300;if(u>=1)continue;const cx=b[0],cy=b[1]-hov-h*.5,L=h*.55,dx=Math.cos(s0.ang)*L,dy=Math.sin(s0.ang)*L,g=ctx.createLinearGradient(cx-dx,cy-dy,cx+dx,cy+dy);g.addColorStop(0,"rgba(255,220,120,0)");g.addColorStop(Math.min(.99,.2+u*.8),"rgba(255,230,150,.95)");g.addColorStop(1,"rgba(255,220,120,0)");ctx.save();ctx.lineCap="round";if(!S.lite){ctx.shadowColor="rgba(255,200,90,.9)";ctx.shadowBlur=12}ctx.strokeStyle=g;ctx.lineWidth=Math.max(3,h*.04*(1-u*.6));ctx.beginPath();ctx.moveTo(cx-dx,cy-dy);ctx.lineTo(cx+dx,cy+dy);ctx.stroke();ctx.restore()}}
 /* the toughest body sparkles until looted */
 if(m.hp<=0&&m.loot){ctx.save();for(let k=0;k<7;k++){const a=t*1.3+k*.9,rr=h*(.25+.18*Math.sin(t*2+k)),sx=b[0]+Math.cos(a)*rr,sy=b[1]-h*.35+Math.sin(a*1.3)*rr*.6,s=Math.max(2,h*.03)*(.6+.4*Math.sin(t*6+k*2));ctx.fillStyle=`rgba(255,226,140,${.6+.4*Math.sin(t*5+k)})`;ctx.beginPath();ctx.moveTo(sx,sy-s*2);ctx.lineTo(sx+s*.5,sy);ctx.lineTo(sx,sy+s*2);ctx.lineTo(sx-s*.5,sy);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(sx-s*2,sy);ctx.lineTo(sx,sy+s*.5);ctx.lineTo(sx+s*2,sy);ctx.lineTo(sx,sy-s*.5);ctx.closePath();ctx.fill()}ctx.restore();
  hallHits.push({kind:"loot",m,poly:[[b[0]-h*.5,b[1]-h*.8],[b[0]+h*.5,b[1]-h*.8],[b[0]+h*.5,b[1]+4],[b[0]-h*.5,b[1]+4]]})}
 if(st!=="dead"&&!m.friendly){const w=.6*f/fw,hp=m.hp/(m.hpMax||C.hp),ty=b[1]-hov-h*1.12;ctx.fillStyle="rgba(0,0,0,.5)";ctx.fillRect(b[0]-w/2,ty,w,5);ctx.fillStyle=m.healT&&now()-m.healT<900?"#5fd46a":"#e0402a";ctx.fillRect(b[0]-w/2,ty,w*hp,5);
  /* about to strike: a red "!" (dodge now) */if(m.t>C.rate-.5&&Math.hypot(m.x-CAM.x,m.z-PZ())<=EN.combat.BITE_M){ctx.fillStyle="#ff5040";ctx.font=`700 ${Math.max(14,w*.35)}px system-ui`;ctx.textAlign="center";ctx.fillText("!",b[0],ty-6)}
  if(m.dodgeT&&now()-m.dodgeT<700){ctx.fillStyle="#f3e6c4";ctx.font=`600 ${Math.max(12,w*.22)}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.fillText("dodged",b[0],ty-6)}}
 /* (3 Dec 2026) a dead creature lying on the floor no longer catches taps meant for what stands behind it (the dish shelf) */if(st!=="dead")hallHits.push({kind:"mob",m,poly:[[b[0]-h*.4,b[1]-h],[b[0]+h*.4,b[1]-h],[b[0]+h*.4,b[1]],[b[0]-h*.4,b[1]]]})})}
function drawSwingFP(){if(!SWING)return;const u=(now()-SWING.t0)/350;if(u>1){SWING=null;return}const s=Math.min(W,H)*.45,a=-1.2+u*1.6;ctx.save();ctx.translate(W*.72,H+s*.1);ctx.rotate(a);
 if(SWING.id)ITEMART.draw(ctx,SWING.id,0,0,s,{state:EN.combat.wear(S.wield?S.wield.left:1,(itemById(S.wield&&S.wield.id)||{dur:1}).dur)});else{ctx.fillStyle="#d8b090";ctx.beginPath();ctx.ellipse(0,-s*.4,s*.12,s*.16,0,0,7);ctx.fill()}ctx.restore()}
function wieldItem(i){const id=S.inv[i],m=String(id).match(/^(weapon-[a-z]+-[a-z]+)(?:@(\d+))?$/);if(!m)return;const w=EN.combat.weapon(m[1]);S.inv.splice(i,1);if(S.wield)S.inv.push(weaponId(S.wield));S.wield={id:m[1],left:m[2]!=null?+m[2]:w.dur};save();BAGSEL=-1;renderBag();bagIcon();hudUpdate();toast(`${w.name} in hand: F (or tap a creature) to strike.`)}
const weaponId=wd=>{const w=EN.combat.weapon(wd.id);return wd.left>=w.dur?wd.id:`${wd.id}@${wd.left}`};
function unwield(){if(!S.wield)return;if(bagCount()>=bagSize()){toast("Your bag is full.");return}S.inv.push(weaponId(S.wield));S.wield=null;save();renderBag();bagIcon();hudUpdate()}
/* --- cooking: an oven in a kitchen, or a cauldron over a greenhouse campfire. Only ingredients go in. --- */
const isIngredient=id=>{const it=itemById(id);return!!(it&&it.ingredient)};
let COOK=null;
function cookOpen(src){ /* the greenhouse campfire always has its cauldron over it (27 Nov 2026): cooking is open from the start */
 COOK={src,sel:0,run:null};bagClose();renderCook()}
function cookClose(){COOK=null;const b=document.getElementById("cook");if(b)b.style.display="none"}
function renderCook(){const box=document.getElementById("cook");if(!COOK){box.style.display="none";return}box.style.display="block";const L=EN.cook.available(S.inv,isIngredient).filter((r,i,a)=>r.use.some(k=>isIngredient(S.inv[k]))&&a.findIndex(x=>x.id===r.id)===i); /* only ingredients go in; one entry per dish */COOK.list=L;const fire=COOK.src==="fire";
 if(COOK.run){box.innerHTML=`<div class="bh"><b>${esc(COOK.run.r.name)}</b><span>${COOK.run.res?"":"Space, E or tap to stop the marker in the lit range"}</span><button class="btn" id="cookx">✕</button></div><canvas id="cookc" width="640" height="${40+COOK.run.checks.length*44}"></canvas><p id="cookmsg">${esc(COOK.run.res||"")}</p>${COOK.run.res?`<div class="bbtn"><button class="btn" id="cookagain">Cook something else</button></div>`:""}`;
  document.getElementById("cookc").onclick=cookStop;const a=document.getElementById("cookagain");if(a)a.onclick=()=>{COOK.run=null;renderCook()}}
 else box.innerHTML=`<div class="bh"><b>${fire?"Cauldron over the campfire":"The oven"}</b><span>${fire?`Firewood: ${EN.fuel.wood(S)} (each dish takes ${EN.cook.WOOD_PER_UNIT})`:"The kitchen fire is always lit"}</span><button class="btn" id="cookx">✕</button></div>
  ${L.length?`<div class="clist">${L.map((r,i)=>`<button class="crec${i===COOK.sel?" sel":""}" data-i="${i}"><canvas width="96" height="96"></canvas><b>${esc(r.name)}</b><small>${r.needs.length} check${r.needs.length>1?"s":""} · +${r.hp} health</small></button>`).join("")}</div><div class="bbtn"><button class="btn" id="cookgo">Cook</button></div>`
  :`<p class="bn">Only ingredients go in: food that must be cooked (a raw potato, eggplant, beans, winter squash, rhubarb, asparagus, sunflower seeds, lavender). Harvest some in a greenhouse.</p><p class="bn">Recipes: ${EN.cook.RECIPES.map(r=>`${esc(r.name)} (${r.needs.map(n=>n.replace(/_/g," ")).join(" + ")})`).join("; ")}.</p>`}`;
 document.getElementById("cookx").onclick=cookClose;box.querySelectorAll(".crec").forEach(b=>{b.onclick=()=>{COOK.sel=+b.dataset.i;renderCook()};const r=L[+b.dataset.i],cv=b.querySelector("canvas");ITEMART.draw(cv.getContext("2d"),cookOut(r),48,86,72,{})});
 const go=document.getElementById("cookgo");if(go)go.onclick=cookStart}
const cookOut=r=>r.id==="potato-baked"||/^cooked-/.test(r.id)?r.id:"dish-"+r.id;
function cookStart(){const r=COOK.list[COOK.sel];if(!r)return;if(COOK.src==="fire"&&!EN.fuel.pay(S,EN.cook.WOOD_PER_UNIT)){toast(`Not enough firewood: a dish takes ${EN.cook.WOOD_PER_UNIT}. Chop vines for kindling, fell a fruit tree, or buy firewood.`);return}
 COOK.run={r,checks:EN.cook.checks(r,Math.floor(Math.random()*1e4)),i:0,t0:now(),res:null};renderCook();hudUpdate()}
function cookStop(){const R=COOK&&COOK.run;if(!R||R.res)return;const c=R.checks[R.i],x=EN.cook.marker((now()-R.t0)/1000,c.speed);c.ok=EN.cook.hit(c,x);c.at=x;
 const done=ok=>{const use=[...R.r.use].sort((a,b)=>b-a);use.forEach(i=>S.inv.splice(i,1));const out=ok?cookOut(R.r):"burnt";if(ok){S.cookN=(S.cookN||0)+1;S.recipes=S.recipes||{};S.recipes[R.r.id]=1;setTimeout(()=>achCheck(true),50)}S.inv.push(out);save();bagIcon();R.res=ok?`Done: ${itemById(out).name}, in your bag.`:`Burnt: the ${c.label.replace(/_/g," ")} check missed. A burnt lump is in your bag.`;sfxChime(ok);renderCook()};
 if(!c.ok)return done(false);R.i++;R.t0=now();sfxChime(false);if(R.i>=R.checks.length)done(true)}
function cookDraw(){const R=COOK&&COOK.run,cv=document.getElementById("cookc");if(!R||!cv)return;const g=cv.getContext("2d"),Wd=480;g.clearRect(0,0,cv.width,cv.height);
 R.checks.forEach((c,i)=>{const y=20+i*44;g.fillStyle="#3a2a18";g.fillRect(140,y,Wd,26);g.fillStyle=c.ok===false?"#d85a4a":c.ok?"#6ab04a":i===R.i?"#e0b040":"#8a7a4a";g.fillRect(140+c.lo*Wd,y,(c.hi-c.lo)*Wd,26);g.fillStyle="#f3e6c4";g.font="16px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";g.fillText(c.label.replace(/_/g," "),10,y+19);
  const x=i===R.i&&!R.res?EN.cook.marker((now()-R.t0)/1000,c.speed):c.at;if(x!=null){g.fillStyle="#fff";g.fillRect(137+x*Wd,y-5,6,36)}})}
/* --- the kitchen room and the greenhouse campfire --- */
function kitchenOf(n){const R=rng(n*271+5);return{island:R()<.5,rack:R()<.6,shelf:R()<.7}}
/* --- E: use whatever is nearest and in reach --- */
function interact(){const pz=PZ(),near=(x,z,r)=>Math.hypot(x-CAM.x,z-pz)<r;const m=mobOf(hallId);
 if(m&&m.hp>0&&near(m.x,m.z,2.2)){const C=EN.combat.CREATURES[m.kind];toast(m.friendly?`The ${C.name.toLowerCase()} watches you, calm. ${C.lore} (F to fight it.)`:`The ${C.name.toLowerCase()} won't talk. F to strike.`);return}
 const RT=roomType(hallId),stv=fixFind("stove"),cf=fixFind("campfire");if(!scholar()&&stv&&near(stv.x,stv.z,2.6)){cookOpen("oven");return}if(!scholar()&&cf&&near(cf.x,cf.z,2.6)){cookOpen("fire");return}{const ch=fixView(hallId).filter(o=>o.kind==="chair").find(o=>near(o.x,o.z,1.8));if(ch){searchChair(ch);return}}
 const it=roomFloorItems(hallId).filter(x=>!x.hidden||Math.abs(x.z-pz)<2).sort((a,b)=>Math.hypot(a.x-CAM.x,a.z-pz)-Math.hypot(b.x-CAM.x,b.z-pz))[0];if(it&&near(it.x,it.z,2)){itemTap(it);return}
 toast("Nothing in reach. Walk up to something and press E.")}
/* --- the minimap: this room from above, in the corner --- */
const MMD={doors:[]};
function drawMinimap(){const PU=typeof PHONEUI!=="undefined"&&PHONEUI,RT=roomType(hallId),RW=CURG.RW,RL=CURG.RL,s=Math.min(120/(RL),80/(2*RW)),w=2*RW*s,h=RL*s,x0=PU?20:W-w-14,y0=PU?30:112,X=x=>x0+(x+RW)*s,Y=z=>y0+h-z*s;MMBOX=[x0-6,y0-18,w+12,h+24];
 ctx.save();ctx.fillStyle="rgba(20,14,8,.62)";ctx.fillRect(x0-6,y0-18,w+12,h+24);ctx.strokeStyle="#c9a55a";ctx.lineWidth=1;ctx.strokeRect(x0,y0,w,h);ctx.fillStyle="#f3e6c4";ctx.font="11px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";ctx.fillText(`${hallId} · ${RT}`,x0,y0-6);
 for(const d of MMD.doors){ctx.fillStyle=GUIDE.next===d.id?`rgb(255,${150+Math.round(60*Math.sin(now()/160))},20)`:d.open?"#ffd27a":"#8a6a44";if(d.s===0)ctx.fillRect(X((d.x-.475)*RW/1.5),y0-2,.95*RW/1.5*s,4);else if(d.s===9)ctx.fillRect(X(-.475),y0+h-2,.95*s,4);else ctx.fillRect(d.s<0?x0-2:x0+w-2,Y(d.z+.95),4,.95*s)}
 const L=LEDGES[hallId];if(L){ctx.fillStyle="rgba(168,154,132,.8)";ctx.fillRect(L.s<0?x0:x0+w-L.d*s,Y(L.z1),L.d*s,(L.z1-L.z0)*s)}
 const g=pathOf(hallId);if(g){ctx.strokeStyle="rgba(200,160,90,.8)";ctx.beginPath();for(const[a,b]of g.edges){ctx.moveTo(X(g.pos[a][0]),Y(g.pos[a][1]));ctx.lineTo(X(g.pos[b][0]),Y(g.pos[b][1]))}ctx.stroke()}
 for(const p of platesOf(hallId)){ctx.fillStyle="rgba(150,140,120,.7)";ctx.fillRect(X(p.x)-2,Y(p.z)-2,4,4)}{const tp=armTrap(hallId);if(tp){ctx.fillStyle="rgba(224,32,27,.75)";ctx.fillRect(x0,Y(tp.z1),w,Math.max(2,(tp.z1-tp.z0)*s))}}
 for(const it of roomFloorItems(hallId))if(!it.hidden){ctx.fillStyle="#ffd27a";ctx.fillRect(X(it.x)-1.5,Y(it.z)-1.5,3,3)}
 if(RT==="greenhouse"){ctx.fillStyle="#ff9040";ctx.beginPath();ctx.arc(X(0),Y(3.4),3,0,7);ctx.fill()}if(RT==="kitchen"){ctx.fillStyle="#ff9040";ctx.fillRect(X(0)-6,Y(RL-.3),12,4)}
 for(const m of mobsOf(hallId))if(m.hp>0){ctx.fillStyle=m.friendly?"#7ad07a":"#e0402a";ctx.beginPath();ctx.arc(X(m.x),Y(m.z),3.5,0,7);ctx.fill()}
 const px=X(CAM.x),pzz=Y(PZ());ctx.fillStyle="rgba(120,200,255,.25)";ctx.beginPath();ctx.moveTo(px,pzz);ctx.lineTo(px-14,pzz-26);ctx.lineTo(px+14,pzz-26);ctx.fill();ctx.fillStyle="#7ac8ff";ctx.beginPath();ctx.arc(px,pzz,3.5,0,7);ctx.fill();ctx.restore()}
/* --- lock timers --- */
let LT=null;
function lockGate(id){if(solved(id))return true;if(scholar()){LT=null;return true}if(EN.locks.cooling(S,id)){toast(`This lock has sealed itself. It opens again in ${Math.ceil(EN.locks.left(S,id))} game minutes.`);sfxRattle();return false}
 const pf=PROOF(id),steps=(pf&&pf.steps&&pf.steps.length)||(FIGS[id]&&FIGS[id].steps&&FIGS[id].steps.length)||6;let lim=EN.locks.limit(steps);
 /* an hourglass readied the old way (before 2 Dec 2026, second round) goes back in the bag, to turn inside the lock */if(S.ready&&S.ready.hourglass){S.ready.hourglass=0;addInv("hourglass");save()}LT={n:id,t0:now(),limit:lim};return true}
/* the lock timer is a page element (#ltimer) under the buttons, not canvas pixels, so the canvas can stay still while a
   proof is on the plate. Its bar shrinks by transform (the graphics chip does it) and its words change once a second. */
const LTE=document.getElementById("ltimer");let LTW="";
function lockTimerOff(){if(LTE.style.display!=="none")LTE.style.display="none";LTW=""}
function drawLockTimer(){if(!LT||scene!=="lock")return lockTimerOff();if(solved(LT.n)||lockId!==LT.n){LT=null;return lockTimerOff()}const T=now();if(paused())LT.t0+=T-(LT.seen||T);LT.seen=T;const el=(now()-LT.t0)/1000,left=LT.limit-el,u=clamp(left/LT.limit,0,1);
 if(LTE.style.display!=="block")LTE.style.display="block";const bar=LTE.firstChild;bar.style.transform=`scaleX(${u.toFixed(3)})`;const low=u<.2?"1":"";if(bar.dataset.low!==low)bar.dataset.low=low;
 const w=`${Math.floor(Math.max(0,left)/60)}:${String(Math.floor(Math.max(0,left)%60)).padStart(2,"0")} before the lock seals`;if(w!==LTW){LTW=w;LTE.lastChild.textContent=w}
 if(left<=0&&!fade){const n=LT.n;LT=null;EN.locks.seal(S,n);hurt(EN.locks.DAMAGE,"the lock snapped shut on your fingers");setTimeout(()=>toast(`Out of time: lock ${n} seals for ${EN.locks.COOLDOWN_MIN} game minutes.`),1400);fadeTo(lockFrom,700)}}
/* --- greenhouse trees: fruit to pick, then wood to cut --- */
function treeTap(h){if(scholar())return;const P=h.pl,ready=!S.fruit[h.key]||EN.clock.now(S)-S.fruit[h.key]>EN.clock.DAY;
 if(ready&&plantStage(h.key,h.seed)==="mature"){const H=PLANTS.harvest(P,{seed:h.seed});let got=0;for(let k=0;k<H.count;k++)if(addInv(H.item))got++;S.fruit[h.key]=EN.clock.now(S);save();sfxChime(true);toast(`Picked: ${got} × ${itemById(H.item).name}. It fruits again tomorrow; tap again to cut the tree down for firewood.`);return}
 if(!S.ax){toast("Fruit comes again tomorrow. With an ax you could cut the tree down for firewood.");return}const need=EN.fuel.TREE_STRIKES[S.ax-1]||8;S.chop[h.key]=(S.chop[h.key]||0)+1;sfxChop(S.chop[h.key]>=need);
 if(S.chop[h.key]>=need){S.picked[h.key]=1;S.wood=(S.wood||0)+EN.fuel.WOOD_PER_TREE;toast(`Timber! +${EN.fuel.WOOD_PER_TREE} firewood.`);hudUpdate()}else toast(`Chop ${S.chop[h.key]} of ${need}`);save()}


/* ---------- dodge (3 Dec 2026): X, or the ⤳ button ----------
   A quick side-step: a creature's blow that lands within half a second of it misses. A creature about to strike shows
   a red "!" over its health bar, so the dodge can be timed. Half a second's rest between dodges. */
const DODGE={t:0,side:1};
function dodge(){if(scene!=="hall"||now()-DODGE.t<1000)return;DODGE.t=now();DODGE.side=-DODGE.side;const nx=clamp(CAM.x+DODGE.side*.45,-CURG.RW+.5,CURG.RW-.5);CAM.x=nx;if(CAM.target)CAM.target=null;sfxRustle&&sfxRustle()}
function dodgeBtnSync(){let b=document.getElementById("dodgeb");if(!b){b=document.createElement("button");b.id="dodgeb";b.className="btn";b.title="Dodge (X): a blow landing in the next half second misses";b.setAttribute("aria-label","Dodge");b.textContent="⤳";b.onclick=dodge;document.body.appendChild(b)}
 const on=scene==="hall"&&!scholar()&&!MENU&&mobsOf(hallId).some(m=>m&&m.hp>0&&!m.friendly&&Math.hypot(m.x-CAM.x,m.z-PZ())<EN.combat.AGGRO_M);const v=on?"":"none";if(b.style.display!==v)b.style.display=v}
