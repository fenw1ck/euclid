/* game/ui.js: settings, the menu, Solved Puzzles, Scholar mode, the compass, input, and the start.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- keys you can change (Settings) ----------
   The game asks for actions (EN.keys.MAP: up, map, bag, …), never for keys. Settings can bind an action to another key;
   the changes are saved (S.keymap) and put back on load. held(a): is a key for action a held down now? */
const KEYDEF=JSON.parse(JSON.stringify(EN.keys.MAP));
if(S.keymap)for(const a in S.keymap)if(EN.keys.MAP[a])EN.keys.MAP[a]=S.keymap[a].slice();
const held=a=>(EN.keys.MAP[a]||[]).some(k=>KEYS.has(k));
const keyName=k=>({' ':'Space',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→',escape:'Esc'})[k]||(k.length===1?k.toUpperCase():k[0].toUpperCase()+k.slice(1));
let REBIND=null;

/* ---------- the menu (27 Nov 2026): one window with four tabs, Inventory, Map, Solved Puzzles and Settings ----------
   Menu (or M) opens it on the Map, Bag (or I) on the Inventory; Esc or ✕ closes it. The game clock stops while it is open. */
let MENU=null;
function syncTabs(){const tb=document.getElementById("tabs");tb.style.display=MENU?"flex":"none";document.getElementById("hud").style.visibility=MENU?"hidden":"";tb.querySelectorAll("[data-t]").forEach(b=>b.classList.toggle("on",b.dataset.t===MENU))}
function hideDlgs(){if(SVFIG){SVFIG.destroy();SVFIG=null}const sv=document.getElementById("solved"),st=document.getElementById("settings");sv.style.display="none";sv.innerHTML="";st.style.display="none";musicHome();
 const b=document.getElementById("bag");if(b.style.display==="block"){const tp=document.getElementById("stip");if(tp)tp.style.display="none";b.style.display="none";BAGSEL=-1;SHOP=false}}
function menuOpen(t){audioInit();if(scene==="title"||scene==="intro"||scene==="lock"||scene==="green")return;if(COOK)cookClose();hideDlgs();MENU=t;syncTabs();
 if(t==="map"){if(scene!=="map"){REVEAL=false;mapPrev=scene;fadeTo("map",400)}return}
 const open=()=>{if(MENU!==t)return;if(t==="inv")bagOpen();else if(t==="solved")renderSolved();else if(t==="settings")renderSettings()};
 if(scene==="map"&&!fade){fadeTo(mapPrev,300,open)}else open()}
function menuClose(){if(!MENU)return;MENU=null;syncTabs();hideDlgs();if(scene==="map"&&!fade){REVEAL=false;fadeTo(mapPrev,400)}}
document.getElementById("tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="tabx")return menuClose();if(b.dataset.t&&b.dataset.t!==MENU)menuOpen(b.dataset.t)});

/* ---------- Solved Puzzles: every proof you have solved, as its finished figure; tap one to watch it solved for you ----------
   The figure is run by the Home site's engine (figure.js) and told to solve itself: the same "Solve it for me" as on
   the site. A proof you have not solved yet is a dim plate with its number. */
let SOLVEDSEL=null,SVFIG=null;
function renderSolved(){if(SVFIG){SVFIG.destroy();SVFIG=null}const box=document.getElementById("solved");box.style.display="block";const n=S.solved.length;
 if(SOLVEDSEL){const id=SOLVEDSEL;box.innerHTML=`<div class="bh"><b>1.${id} ${esc(NAMES[id]||"")}</b><span>Solve it for me</span><button class="btn" id="svback">‹ All</button><button class="btn" id="svx">✕</button></div>
  <div class="play"><div id="svf" class="plate" role="img" aria-label="Proposition ${id}, solved for you"></div><div class="bbtn"><button class="btn" id="svagain">▶ Solve it for me again</button><button class="btn" id="svstep">Step</button></div><p class="bn" id="svwin">${esc(winLine(id))}</p></div>`;
  const f=document.getElementById("svf");let F=null;needFig().then(()=>{if(!f.isConnected)return;F=SVFIG=EuclidFigure.mount(f,{lock:id});f.classList.toggle("lite",!!S.lite);setTimeout(()=>F.solve(),500)});
  document.getElementById("svagain").onclick=()=>{if(!F)return;F.reset();setTimeout(()=>F.solve(),400)};document.getElementById("svstep").onclick=()=>F&&F.step();
  document.getElementById("svback").onclick=()=>{SOLVEDSEL=null;renderSolved()};document.getElementById("svx").onclick=menuClose;return}
 box.innerHTML=`<div class="bh"><b>Solved Puzzles</b><span>${n} of 48 solved · tap one to watch it solved for you</span><button class="btn" id="svx">✕</button></div><div class="sgrid">${IDS.map(id=>`<button class="sp${solved(id)?"":" no"}" data-id="${id}" ${solved(id)?"":"disabled"}><canvas width="168" height="168"></canvas><b>1.${id}</b><small>${solved(id)?esc(NAMES[id]||""):"not yet"}</small></button>`).join("")}</div>`;
 document.getElementById("svx").onclick=menuClose;let missing=0;
 box.querySelectorAll(".sp").forEach(b=>{const id=+b.dataset.id,c=b.querySelector("canvas"),g=c.getContext("2d");
  if(solved(id)){const a=artCanvas(id);if(ART[id])g.drawImage(a,0,0,168,168);else missing++;b.onclick=()=>{SOLVEDSEL=id;renderSolved()}}
  else{g.fillStyle="#2a1f14";g.fillRect(0,0,168,168);g.save();g.translate(84,84);const keep=ctx;ctx=g;try{drawPlate(0,0,58);coverPlate(58)}finally{ctx=keep}g.restore()}});
 if(missing)setTimeout(()=>{if(MENU==="solved"&&!SOLVEDSEL)renderSolved()},700)}
const winLine=id=>{const p=PROOF(id);return(p&&(p.winTxt||p.win))||""};

/* ---------- Settings: the way to play, the keys and the mouse, the music ---------- */
function setMode(m){if(S.mode===m)return;S.mode=m;if(m==="crawler")startKit();for(const k in LEDGES)delete LEDGES[k];HBG=null;MINIC=null;MAPC=null;LT=null;save();hudUpdate();bagIcon();axIcon();toast(m==="scholar"?"Scholar mode: only the locks and the rooms between them.":"Dungeon Crawler: vines, traps, creatures and all.")}
/* Dungeon Crawler starts with the Bronze Ax, the Iron Cauldron and the Bronze Sword in the inventory (given once) */
function startKit(){if(S.kit)return;S.kit=1;if(!S.ax)S.ax=1;S.sword=1;for(const id of[SWORD0])if(!S.inv.includes(id)&&!(S.wield&&S.wield.id===id))S.inv.push(id);save()}
let MUSICPARENT=null;
function musicHome(){const m=document.getElementById("music");if(MUSICPARENT&&m.parentNode!==MUSICPARENT){MUSICPARENT.appendChild(m)}}
function renderSettings(){const box=document.getElementById("settings");box.style.display="block";const sens=S.lookSens||1;
 /* on a touch screen the Phone section comes first and the keyboard and mouse sections are left out */
 const touch=matchMedia("(pointer:coarse)").matches,phone=`<h3>Phone</h3>
 <div class="row"><label><input type="checkbox" id="stlite" ${S.lite?"checked":""}> Simple mode: no glow</label></div><p class="bn">Smoother on older or slower phones. Everything still works: the hints are still there, they just stand still.${S.liteAuto&&S.lite?" (It was switched on by itself because the game was running slowly.)":""}</p>
 <div class="row"><label><input type="checkbox" id="stperf" ${PERF.on?"checked":""}> Show the speed meter</label></div><p class="bn">Frames a second, the slowest frame and the longest touch delay, at the top of the screen. If the game feels slow, these numbers say where.</p>
 ${touch?`<p class="bn">In a room: swipe to look around, tap to walk or to open.</p>`:""}`;
 box.innerHTML=`<div class="bh"><b>Settings</b><span></span><button class="btn" id="stx">✕</button></div>
 <h3>The way to play</h3><div class="row"><button class="btn${scholar()?" on":""}" id="stsch">Scholar</button><button class="btn${scholar()?"":" on"}" id="stdc">Dungeon Crawler</button></div>
 <p class="bn">Scholar: just the locks and the rooms between them, no vines, traps, health, cooking, harvest, items or creatures; tap a lock you can open on the map to go straight there. Dungeon Crawler: everything.</p>
 ${touch?phone:""}${touch?"":`<h3>Keyboard</h3><table>${Object.keys(EN.keys.MAP).map(a=>`<tr><td>${esc(EN.keys.LABEL[a]||a)}</td><td>${EN.keys.MAP[a].map(k=>`<kbd>${esc(keyName(k))}</kbd>`).join(" ")}</td><td><button class="btn${REBIND===a?" on":""}" data-rb="${a}">${REBIND===a?"Press a key…":"Change"}</button></td></tr>`).join("")}</table>
 <div class="row" style="margin-top:6px"><button class="btn" id="stkr">Reset the keys</button><span class="bn">T turns round, N switches the corner map.</span></div>
 <h3>Mouse</h3><div class="row"><label>Look speed <input type="range" id="stsens" min="0.3" max="2.5" step="0.1" value="${sens}"></label><label><input type="checkbox" id="stinv" ${S.invertY?"checked":""}> Invert looking up and down</label></div>
 <p class="bn">L, or hold the right mouse button, to look around; click to act on what is under the pointer.</p>`}${touch?"":phone}
 <h3>Music</h3><div class="row musicslot" id="stmus"></div>`;
 document.getElementById("stx").onclick=menuClose;document.getElementById("stsch").onclick=()=>{setMode("scholar");renderSettings()};document.getElementById("stdc").onclick=()=>{setMode("crawler");renderSettings()};
 box.querySelectorAll("[data-rb]").forEach(b=>b.onclick=()=>{REBIND=REBIND===b.dataset.rb?null:b.dataset.rb;renderSettings()});
 const $s=id=>document.getElementById(id)||{};document.getElementById("stlite").onchange=e=>setLite(e.target.checked);
 $s("stkr").onclick=()=>{for(const a in KEYDEF)EN.keys.MAP[a]=KEYDEF[a].slice();delete S.keymap;save();REBIND=null;renderSettings()};
 document.getElementById("stperf").onchange=e=>{S.perf=e.target.checked;save();perfShow(S.perf)};$s("stsens").oninput=e=>{S.lookSens=+e.target.value;save()};$s("stinv").onchange=e=>{S.invertY=e.target.checked;save()};
 const m=document.getElementById("music");if(!MUSICPARENT)MUSICPARENT=m.parentNode;document.getElementById("stmus").appendChild(m)}
/* a key pressed while Settings waits for one: bind it (and take it off any other action) */
addEventListener("keydown",e=>{if(!REBIND||MENU!=="settings")return;e.preventDefault();e.stopImmediatePropagation();const k=e.key.toLowerCase();if(k==="escape"){REBIND=null;renderSettings();return}
 for(const a in EN.keys.MAP)EN.keys.MAP[a]=EN.keys.MAP[a].filter(x=>x!==k);EN.keys.MAP[REBIND]=[k].concat(EN.keys.MAP[REBIND].filter(x=>x.startsWith("arrow")));S.keymap=JSON.parse(JSON.stringify(EN.keys.MAP));save();REBIND=null;renderSettings()},true);

/* ---------- Scholar mode: tap a lock on the map to go straight to it ----------
   A solved lock takes you into its room; a lock you can open takes you to the room whose wall holds it, and opens it. */
function scholarJump(id){MENU=null;syncTabs();hideDlgs();
 if(solved(id)){hallStack=[id];hallId=id;setView(id,null);CAM={x:0,z:0,target:null};fadeTo("hall",600);return}
 const h=hostOf(id);if(h===0||h==null){fadeTo("doors",600);return}
 hallStack=[h];hallId=h;setView(h,null);CAM={x:0,z:0,target:null};fadeTo("hall",600);setTimeout(()=>{if(scene==="hall"&&hallId===h)openLock(id)},800)}

/* ---------- the compass (HUD): which way you face, as a needle and a letter ---------- */
const HEADING=F=>F[0]>0?"E":F[0]<0?"W":F[1]>0?"S":"N";
function drawCompass(x,y,r){const F=curView().F,ang=Math.atan2(F[1],F[0])+Math.PI/2+VIEW.yaw;ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(20,14,8,.72)";ctx.strokeStyle="#c9a55a";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.stroke();
 ctx.rotate(-ang);ctx.font=`700 ${Math.round(r*.42)}px Georgia`;ctx.textAlign="center";ctx.textBaseline="middle";for(const[l,a]of[["N",0],["E",Math.PI/2],["S",Math.PI],["W",-Math.PI/2]]){ctx.save();ctx.rotate(a);ctx.fillStyle=l==="N"?"#ff7a5a":"#f3e6c4";ctx.fillText(l,0,-r*.68);ctx.restore()}
 ctx.restore();ctx.save();ctx.translate(x,y);ctx.fillStyle="#ffd27a";ctx.beginPath();ctx.moveTo(0,-r*.42);ctx.lineTo(r*.16,r*.2);ctx.lineTo(0,r*.08);ctx.lineTo(-r*.16,r*.2);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle="#f3e6c4";ctx.font="11px Georgia";ctx.textAlign="center";ctx.fillText("facing "+({N:"north",E:"east",S:"south",W:"west"})[HEADING(F)],x,y+r+12);ctx.textAlign="left";ctx.textBaseline="alphabetic"}

/* ---------- input ---------- */
function begin(){audioInit();document.getElementById("menu").style.display="none";go("intro")}
cv.addEventListener("contextmenu",e=>{if(scene==="hall")e.preventDefault()});
document.addEventListener("pointerlockchange",()=>{if(looking()&&!RLOOK)toast(EN.l10n.t("look_on"));if(!looking())RLOOK=false});
addEventListener("mouseup",e=>{if(e.button===2&&RLOOK){RLOOK=false;if(looking())document.exitPointerLock()}});
let RLOOK=false; /* holding the right button captures the mouse (pointer lock), so a turn never stops at the screen edge */
/* touch in a room (1 Dec 2026): a finger that moves is looking around, a finger that lifts where it landed is a tap.
   So the tap is held until the finger lifts: a swipe sideways turns the view (all the way round, a wall at a time, as
   the mouse does) and up and down tilts it; a tap walks to the spot or opens what is there, as before. */
let TL=null;
function canvasDown(e){if(e.button===2&&scene==="hall"){if(!looking()){RLOOK=true;try{cv.requestPointerLock()}catch(err){}}return}const x=looking()?W/2:e.clientX,y=looking()?H/2:e.clientY;audioInit();if(fade)return;
if(scene==="title")return;if(MENU&&scene!=="map")return;if(scene==="green")return greenTap(x,y);if(scene==="intro")return endIntro();if(scene==="map")return mapTap(x,y);
if(scene==="doors"){if(axSpotHit(x,y))return takeAx();if(swordSpotHit(x,y))return takeSword();const D=doorLayout();if(y<D.y0||y>D.y0+D.dh||x<D.x0||x>D.x0+D.tw){if(HOLD){HOLD=null;toast("You put the flask away.")}return}const id=x<D.x0+D.lw?1:4;
if(vined(id)){const ox=D.x0+(id===1?0:D.lw);if(HOLD)return pour(id,x,y,(u,v)=>[ox+u*D.lw,D.y0+v*D.dh],false);return chopTap(id,x,y,(u,v)=>[ox+u*D.lw,D.y0+v*D.dh],false)}
if(!solved(id))return openLock(id);if(doorOpenAmt(id)>=1){hallStack=[];enterHall(id)}return}
if(scene==="lock"){cv.setPointerCapture(e.pointerId);return lockId===4?l4Down(x,y):FIGS[lockId]?figDown(x,y):lkDown(x,y)}
if(scene==="hall"&&e.pointerType==="touch"&&!e.replay){TL={x0:x,y0:y,lx:x,ly:y,moved:false};try{cv.setPointerCapture(e.pointerId)}catch(_){}if(!S.touchHint){S.touchHint=1;save();toast("Swipe to look around. Tap to walk or to open.")}return}
if(scene==="hall"&&MMBOX&&!looking()&&x>=MMBOX[0]&&x<=MMBOX[0]+MMBOX[2]&&y>=MMBOX[1]&&y<=MMBOX[1]+MMBOX[3]+16){S.mini=S.mini==="room"?"house":"room";save();return}
if(scene==="hall"){if(BP){BP=null;return}if(PLQ){hidePlaque();return}{const hb=hallHits.find(h=>h.kind==="item"&&h.it.hidden&&inPoly([x,y],h.poly));if(hb){itemTap(hb.it);return}}
if(HOLD){for(let i=hallHits.length-1;i>=0;i--){const h=hallHits[i];if(!inPoly([x,y],h.poly))continue;if(h.kind==="door"&&h.st!=="open"&&vined(h.id)&&HOLD.id!=="soil")return pour(h.id,x,y,h.map,false);if(h.kind==="plant")return HOLD.id==="soil"?pourSoil(h):S.dead[h.key]?toast("It's already dead."):pourPlant(h.key)}HOLD=null;toast("You put the flask away.");return}for(let i=hallHits.length-1;i>=0;i--){const h=hallHits[i];if(!inPoly([x,y],h.poly))continue;if(h.kind==="item"){itemTap(h.it);return}if(h.kind==="shop"){shopOpen();return}if(h.kind==="chair"){searchChair(h);return}if(h.kind==="plant"){plantTap(h);return}if(h.kind==="mob"){attack(true);return}if(h.kind==="cook"){cookOpen(h.src);return}if(h.kind==="mind"){showPlaque(h.who);return}if(h.kind==="art"){const T=now();if(artTap.id===h.id&&T-artTap.t<450){BP={id:h.id,t0:T};document.getElementById("toast").style.opacity=0;artTap={id:null,t:0};sfxChime(false)}else{artTap={id:h.id,t:T};if(!S.bpHint){S.bpHint=1;save();toast("Double-tap a painting to see its blueprint.")}}return}if(h.kind==="door"&&h.st!=="open"&&vined(h.id)){chopTap(h.id,x,y,h.map,false);return}if(h.kind==="door"&&(h.st==="open"||(h.st==="amber"&&!vined(h.id)))&&stripBetween(PZ(),DOORZ[h.id]||0)){const hh=h;CAM.target=[CAM.x,clamp((DOORZ[h.id]||0)-1.25,0,Math.max(0,CURG.RL-3.4))];PEND=()=>doorGo(hh);toast("You walk over to the door.");return}
if(h.st==="amber"){if(hasLock(h.id))openLock(h.id);else{sfxChime(false);toast("This lock is still being made.")}}else if(h.st==="open"){if(h.id===0){crossWay(hallId,0);hallStack=[];fadeTo("doors",700)}else enterHall(h.id)}else if(h.kind==="garden")enterGarden(hallId);else if(h.st==="covered"){sfxRattle();toast("Its lock is covered.")}return}hallFloorTap(x,y)}}
cv.addEventListener("pointerdown",canvasDown);
cv.addEventListener("pointermove",e=>{if(TL){if(scene!=="hall"){TL=null;return}const dx=e.clientX-TL.lx,dy=e.clientY-TL.ly;TL.lx=e.clientX;TL.ly=e.clientY;if(!TL.moved&&Math.hypot(e.clientX-TL.x0,e.clientY-TL.y0)>10){TL.moved=true;const k=S.lookSens||1;lookFeed(-(e.clientX-TL.x0)*k,-(e.clientY-TL.y0)*k*.6*(S.invertY?-1:1))}else if(TL.moved){const k=S.lookSens||1;lookFeed(-dx*k,-dy*k*.6*(S.invertY?-1:1))}return}if(scene==="hall"&&(looking()||(e.buttons&2))){const k=S.lookSens||1;lookFeed((e.movementX||0)*k,(e.movementY||0)*k*(S.invertY?-1:1));return}if(scene==="lock")(lockId===4?l4Move:FIGS[lockId]?figMove:lkMove)(e.clientX,e.clientY);else if(e.pointerType==="mouse")axCursor(e.clientX,e.clientY)});
cv.addEventListener("pointerup",e=>{if(TL){const t=TL;TL=null;if(!t.moved&&scene==="hall")canvasDown({button:0,clientX:t.x0,clientY:t.y0,pointerType:"touch",pointerId:e.pointerId,replay:true})}if(e.button===2&&RLOOK){RLOOK=false;if(looking())document.exitPointerLock()}if(SW&&!SW.up)SW.up=now();if(scene==="lock")(lockId===4?l4Up:FIGS[lockId]?figUp:lkUp)(e.clientX,e.clientY)});
cv.addEventListener("pointercancel",()=>{TL=null;if(SW&&!SW.up)SW.up=now();if(scene==="lock"){LK.drag=null;LK4.drag=null;if(LKF){LKF.drag=null;LKF.ghost=null;LKF.ext=null}if(LK4.ghost&&LK4.ghost.t!=="t")LK4.ghost=null}});
addEventListener("keydown",e=>{if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"))return;audioInit();if(scene==="title"){if(hasProgress()&&e.key==="Enter")contGame()}else if(scene==="intro")endIntro()});
document.getElementById("back").addEventListener("click",()=>{if(scene==="green"){if(GHS)hallId=GHS.from;fadeTo("hall",600);return}if(scene==="lock")fadeTo(lockFrom,600);else if(scene==="hall"){if(stripBetween(PZ(),1.25)){CAM.target=[CAM.x,0];PEND=()=>document.getElementById("back").click();toast("You walk back to the door you came in by.");return}const was=hallId;hallStack.pop();if(hallStack.length){hallId=hallStack[hallStack.length-1];crossWay(was,hallId);setView(hallId,WNB[hallId]&&WNB[hallId].includes(was)?was:null);CAM={x:entryX(hallId,was),z:Math.min(1.2,Math.max(0,roomGeo(hallId).RL-1.6)),target:null};VIEW.ty=VIEW.yaw=0;fadeTo("hall",600)}else{crossWay(was,0);fadeTo("doors",600)}}});
document.getElementById("replay").addEventListener("click",()=>{audioInit();fade=null;go("intro")});
function contGame(){audioInit();const a=S.at;if(a&&WR(a.id)&&Array.isArray(a.F)){try{hallStack=(a.stack&&a.stack.length?a.stack:[a.id]).slice();if(hallStack[hallStack.length-1]!==a.id)hallStack.push(a.id);
  hallId=a.id;RV[a.id]=viewOf(a.id,a.F);delete LEDGES[a.id];const G=roomGeo(a.id);CAM={x:clamp(a.x,-(G.RW-.3),G.RW-.3),z:clamp(a.z,0,Math.max(0,G.RL-.3)),target:null};VIEW.ty=VIEW.yaw=0;fadeTo("hall",800);return}catch(e){}}
 hallStack=[];fadeTo("doors",800)}
addEventListener("pagehide",save);document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
document.getElementById("cont").addEventListener("click",contGame);document.getElementById("hkeys").addEventListener("click",keyHelp);
/* New game (27 Nov 2026): Scholar or Dungeon Crawler. Over a saved game it asks once more before erasing progress. */
let newArm={};
function syncTitle(){document.getElementById("cont").style.display=hasProgress()?"":"none";for(const id of["newsch","newdc"])document.getElementById(id).firstChild.textContent=id==="newsch"?"New game: Scholar":"New game: Dungeon Crawler"}
function newGame(mode,btn){audioInit();if(hasProgress()&&now()-(newArm[mode]||-1e9)>3500){newArm[mode]=now();btn.firstChild.textContent="Erase progress? Tap again";setTimeout(syncTitle,3500);return}
S.solved=[];S.coins=0;S.inv=[];S.ax=0;S.vd={};S.rooms={};S.taken={};S.opened={};S.drops={};S.got={};S.worn={};S.sold=[];S.dead={};S.grow={};S.hill={};S.picked={};HOLD=null;S.time=EN.clock.START;S.hp=EN.health.MAX;S.cool={};S.wood=0;S.kindling=0;S.wield=null;S.mob={};S.path={};S.fruit={};S.chop={};S.sword=0;S.pack=null;S.walk=null;S.arm={};S.ghost=0;S.shieldHits={};S.capeDay=0;S.marker=null;S.kit=0;
S.mode=mode;if(mode==="crawler")startKit();save();VC.clear();doorOpenT={1:null,4:null};hallStack=[];newArm={};syncTitle();begin()}
document.getElementById("newsch").addEventListener("click",e=>newGame("scholar",e.currentTarget));document.getElementById("newdc").addEventListener("click",e=>newGame("crawler",e.currentTarget));
document.getElementById("turnb").addEventListener("click",turnRound);
document.getElementById("relock").addEventListener("click",()=>{if(scene==="hall"&&hasLock(hallId))openLock(hallId)});
document.getElementById("help").addEventListener("click",()=>{if(scene==="lock"&&EMB){if(EMB.fig)EMB.fig.step();return}if(scene==="lock")HELP={t0:now(),path:helpPath()}});
document.getElementById("bagb").addEventListener("click",()=>{audioInit();if(MENU==="inv")menuClose();else if(SHOP)bagClose();else menuOpen("inv")});
document.getElementById("toolb").addEventListener("click",()=>{audioInit();if(PLQ)hidePlaque();else axCard()});
document.getElementById("mapb").addEventListener("click",()=>{audioInit();if(MENU)menuClose();else menuOpen("map")});
perfShow(S.perf||/[?&]perf=1/.test(location.search));go("title");requestAnimationFrame(frame);
