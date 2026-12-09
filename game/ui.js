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
   Bag (or I) opens it on the Inventory, M on the Map, ⚙ → Settings on Settings (in Scholar mode the Bag button reads Map and there is no Inventory tab); Esc or ✕ closes it. The game clock stops while it is open. */
let MENU=null;
function syncTabs(){if(typeof colTabsSync==="function")colTabsSync();const tb=document.getElementById("tabs"),tabs=!!MENU&&MENU!=="settings";tb.querySelector('[data-t="inv"]').style.display=scholar()?"none":"";tb.querySelector('[data-t="clothes"]').style.display=scholar()?"none":"";tb.querySelector('[data-t="items"]').style.display=scholar()?"none":"";tb.querySelector('[data-t="maths"]').style.display=scholar()?"none":"";tb.querySelector('[data-t="ach"]').style.display=scholar()?"none":"";tb.querySelector('[data-t="stars"]').style.display=!scholar()&&hasCloak()?"":"none";tb.style.display=tabs?"flex":"none";document.getElementById("hud").style.visibility=MENU?"hidden":"";tb.querySelectorAll("[data-t]").forEach(b=>b.classList.toggle("on",b.dataset.t===MENU))}
/* (2 Dec 2026) the tabs sit on the open panel as its top edge, with no gap: same width, square corners where they meet */
let DOCKK="";function tabsDock(){const tb=document.getElementById("tabs");if(!tb)return;const on=tb.style.display!=="none",pn=on&&["bag","solved"].map(i=>document.getElementById(i)).find(e=>e&&e.style.display==="block");
 const key=on&&pn?pn.id+"|"+pn.offsetWidth+"|"+tb.offsetHeight+"|"+innerWidth+"|"+innerHeight:"";if(key===DOCKK)return;DOCKK=key;document.body.classList.toggle("tabdock",!!key);if(!key)return;
 const w=pn.offsetWidth;tb.style.width=w+"px";const r=tb.getBoundingClientRect();document.documentElement.style.setProperty("--tabsb",(r.bottom-2)+"px")}
function hideDlgs(){if(SVFIG){SVFIG.destroy();SVFIG=null}const sv=document.getElementById("solved"),st=document.getElementById("settings");sv.style.display="none";sv.innerHTML="";st.style.display="none";musicHome();
 const b=document.getElementById("bag");if(b.style.display==="block"){const tp=document.getElementById("stip");if(tp)tp.style.display="none";b.style.display="none";BAGSEL=-1;SHOP=false}}
function menuOpen(t){audioInit();if(scene==="intro"||(t!=="settings"&&(scene==="title"||scene==="lock")))return;if(COOK)cookClose();hideDlgs();MENU=t;syncTabs();
 if(t==="map"){if(scene!=="map"){REVEAL=false;mapPrev=scene;fadeTo("map",400)}return}
 const open=()=>{if(MENU!==t)return;if(t==="stars")return renderStars();if(t==="maths")return renderCollector();if(t==="items")return renderItems();if(t==="ach")return renderAch();if(t==="inv"||t==="clothes")bagOpen();else if(t==="solved")renderSolved();else if(t==="settings")renderSettings()};
 if(scene==="map"){fadeTo(mapPrev,300,open)}else open()}
function menuClose(){if(typeof BAGNEW!=="undefined")BAGNEW=null;if(typeof TRAVEL!=="undefined")TRAVEL=null;if(!MENU)return;MENU=null;syncTabs();hideDlgs();if(scene==="map"){REVEAL=false;fadeTo(mapPrev,400)}}
document.getElementById("tabs").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="tabx")return menuClose();if(b.dataset.t&&b.dataset.t!==MENU)menuOpen(b.dataset.t)});

/* ---------- Solved Puzzles: every proof you have solved, as its finished figure; tap one to watch it solved for you ----------
   The figure is run by the Home site's engine (figure.js) and told to solve itself: the same "Solve it for me" as on
   the site. A proof you have not solved yet is a dim plate with its number. */
let SOLVEDSEL=null,SVFIG=null;
/* the Constellation Cloak (2 Dec 2026): while you carry or wear it, the bag has a Constellation tab: the relationship
   map as a night sky. Each proposition is a star, joined to the ones it relies on; solved ones shine white, the rest
   are grey. */
const hasCloak=()=>!!S.inv&&(S.inv.includes("cape-constellation")||(S.worn&&S.worn.cape==="cape-constellation"));
function renderStars(){const box=document.getElementById("solved");box.style.display="block";const{L,pos,Wd,Hd}=starMap();
 let e="",n="";for(const p of L)for(const q of p.uses)if(pos[q]){const a=pos[q],b=pos[p.id],lit=solved(p.id)&&solved(q);e+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${lit?"rgba(220,232,255,.55)":"rgba(140,150,170,.18)"}" stroke-width="${lit?1.2:.8}"/>`}
 for(const p of L){const q=pos[p.id],s=solved(p.id);n+=`<g>${s?`<circle cx="${q[0]}" cy="${q[1]}" r="11" fill="rgba(255,255,255,.12)"/>`:""}<circle cx="${q[0]}" cy="${q[1]}" r="${s?5:3.5}" fill="${s?"#ffffff":"#7d8494"}"/><text x="${q[0]}" y="${q[1]+16}" text-anchor="middle" font-size="9" fill="${s?"#e8eeff":"#6a7080"}">${p.id}</text></g>`}
 box.innerHTML=`<div class="bh"><b>Constellation</b><span>${S.solved.length} of 48 shine</span><button class="btn" id="stx">✕</button></div><p class="bn">Each star is a proposition, joined to the ones it relies on. Solved ones shine white; the rest are still grey.</p><div style="overflow-x:auto;background:radial-gradient(#141a38,#05060f);border-radius:10px"><svg viewBox="0 0 ${Wd} ${Hd}" style="width:${Wd}px;max-width:none;height:auto;display:block">${e}${n}</svg></div>`;document.getElementById("stx").onclick=menuClose}
const PROOFS_ALL=()=>ALL.filter(p=>p.id>=1&&p.id<=48);
function renderSolved(){if(SVFIG){SVFIG.destroy();SVFIG=null}const box=document.getElementById("solved");box.style.display="block";const n=S.solved.length;
 if(SOLVEDSEL){const id=SOLVEDSEL;box.innerHTML=`<div class="bh"><b>1.${id} ${esc(NAMES[id]||"")}</b><span>Solve it for me</span><button class="btn" id="svback">‹ All</button><button class="btn" id="svx">✕</button></div>
  ${(()=>{const h=hostOf(id),J=(S.solvedAt||{})[id],rn=r=>r==null?"":r===0||r===WORLD.start&&!roomNo(r)?"the front doors":`room ${roomNo(r)} (${roomName(r).toLowerCase()})`;return`<p class="bn svwhere">${h!=null?(h?`Its lock is in the wall of ${esc(rn(h))}.`:"Its lock is the front doors."):""}${J?` Solved on day ${J.day}${J.from!=null?`, coming from ${esc(rn(J.from))}`:""}.`:""} <button class="btn" id="svmap">Show on map</button></p>`})()}<div class="play"><div id="svf" class="plate" role="img" aria-label="Proposition ${id}, solved for you"></div><div class="bbtn"><button class="btn" id="svagain">▶ Solve it for me again</button><button class="btn" id="svstep">Step</button><button class="btn" id="svdo">Do it again myself</button></div><p class="bn" id="svwin">${esc(winLine(id))}</p></div>`;
  const f=document.getElementById("svf");let F=null;needFig().then(()=>{if(!f.isConnected)return;F=SVFIG=EuclidFigure.mount(f,{lock:id});f.classList.toggle("lite",!!S.lite);setTimeout(()=>F.solve(),500)});
  document.getElementById("svagain").onclick=()=>{if(!F)return;F.reset();setTimeout(()=>F.solve(),400)};document.getElementById("svstep").onclick=()=>F&&F.step();
  /* (2 Dec 2026) replaces the HUD's ↺ Lock button, which replayed the room's own number rather than the lock you meant */document.getElementById("svdo").onclick=()=>{const sc=scene;if(sc!=="hall"&&sc!=="doors"){toast("Go into a room first.");return}SOLVEDSEL=null;menuClose();setTimeout(()=>openLock(id),150)};
  document.getElementById("svback").onclick=()=>{SOLVEDSEL=null;renderSolved()};document.getElementById("svmap").onclick=()=>{S.marker=id;save();if(typeof GUIDE!=="undefined")GUIDE.key=null;SOLVEDSEL=null;menuOpen("map");toast(`Marked: the lock of 1.${id}. Follow the amber doors.`)}; /* (8 Dec 2026) from the proof to its room */document.getElementById("svx").onclick=menuClose;return}
 box.innerHTML=`<div class="bh"><b>Solved Puzzles</b><span>${n} of 48 solved · tap one to watch it solved, or to do it again</span><button class="btn" id="svx">✕</button></div><div class="sgrid">${IDS.map(id=>`<button class="sp${solved(id)?"":" no"}" data-id="${id}" ${solved(id)?"":"disabled"}><canvas width="168" height="168"></canvas><b>1.${id}</b><small>${solved(id)?esc(NAMES[id]||""):"not yet"}</small>${solved(id)&&hostOf(id)!=null?`<small class="svr">${hostOf(id)?"room "+roomNo(hostOf(id)):"front doors"}</small>`:""}</button>`).join("")}</div>`;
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
let MUSICPARENT=document.getElementById("gmus");document.getElementById("gmus").appendChild(document.getElementById("music"));
function musicHome(){const m=document.getElementById("music");if(MUSICPARENT&&m.parentNode!==MUSICPARENT){MUSICPARENT.appendChild(m)}}
/* one Settings for the whole game (1 Dec 2026), opened by ⚙ in every scene (the Bag no longer has a Settings tab):
   Sound, Controls, Speed, Site, in that order, the same on a phone and a computer except the controls shown. */
/* battery saver (1 Dec 2026): still scenes redrawn a third as often (IDLE_MS in game/draw.js), no live echo (the songs'
   echo is baked into their rendering, game/audio.js), and songs play only from their rendering. Music stays on. */
function setSaver(on){S.saver=!!on;const was=S.saverMuted;if(was){S.muted=false;S.saverMuted=0}save();audioInit();setVol();verbSync();if(was&&!musicOff())playTrack(S.track)}
/* install as an app (1 Dec 2026): sw.js keeps an offline copy; Android Chrome offers an install prompt, which Settings →
   Site turns into a button; on an iPhone, Settings → Site says how (Share → Add to Home Screen) */
let INSTALLP=null;addEventListener("beforeinstallprompt",e=>{e.preventDefault();INSTALLP=e;if(MENU==="settings")renderSettings()});
const installed=()=>matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||navigator.standalone===true;
if("serviceWorker"in navigator&&isSecureContext)addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
/* Offline (1 Dec 2026): Settings → Offline says how much of this build is on the device (sw.js keeps the copy) and its
   button downloads all of it now, with progress, and asks the browser to keep it (navigator.storage.persist). An
   installed app on an iPhone keeps its own copy, apart from Safari's, so press it once inside the app. */
function swAsk(msg,onMsg){return new Promise((res,rej)=>{if(!("serviceWorker"in navigator)||!isSecureContext)return rej("none");
 navigator.serviceWorker.getRegistration().then(r=>r||navigator.serviceWorker.register("sw.js")).then(r=>r.update().catch(()=>{}).then(()=>r)).then(r=>{const w=r.installing||r.waiting||r.active;/* the newest copy first: an older worker still in charge would fill its own old list (2 Dec: it asked for the deleted garden.js) */if(!w)return rej("none");
  const ch=new MessageChannel();ch.port1.onmessage=e=>{if(onMsg)onMsg(e.data);if(e.data.cmd!=="progress")res(e.data)};w.postMessage(msg,[ch.port2])}).catch(rej)})}
const mb=b=>(b/1048576).toFixed(1)+" MB";
function offlineSay(t,btn){const p=document.getElementById("stoff"),b=document.getElementById("stoffb");if(p)p.textContent=t;if(b&&btn!==undefined){b.textContent=btn||b.textContent;b.disabled=!btn}}
function offlineShow(){swAsk({cmd:"status"}).then(r=>{if(r.have>=r.total)offlineSay(`Ready to play offline: the whole game (${mb(r.bytes)}) is on this device. Airplane Mode is fine.`,"Download again");
 else offlineSay(`${r.have} of ${r.total} files are on this device. Download the rest to play with no connection.`,"Download for offline play")}).catch(()=>offlineSay("This browser can't keep an offline copy.",""))}
function offlineFill(){offlineSay("Starting the download…",null);try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
 swAsk({cmd:"fill"},m=>{if(m.cmd==="progress")offlineSay(`Downloading: ${m.done} of ${m.total} files (${mb(m.bytes)})…`,null)}).then(r=>{if(r.bad)offlineSay(`${r.bad} file${r.bad>1?"s":""} could not be downloaded. Check the connection and try again.`,"Try again");else offlineShow()}).catch(()=>offlineSay("No connection to download from. Try again online.","Try again"))}
function renderSettings(){musicHome();const box=document.getElementById("settings");box.style.display="block";const sens=S.lookSens||1;
 const touch=matchMedia("(pointer:coarse)").matches;
 box.innerHTML=`<div class="bh"><b>Settings</b><span></span><button class="btn" id="stx" aria-label="Close the settings">✕</button></div>
 <h3>Sound</h3><div class="row musicslot" id="stmus"></div><p class="bn">Music on or off, the song, and the volume.</p>
 <h3>Controls</h3><div class="row"><button class="btn${scholar()?" on":""}" id="stsch">Scholar</button><button class="btn${scholar()?"":" on"}" id="stdc">Dungeon Crawler</button></div>
 <p class="bn">Scholar: just the locks and the rooms between them, no vines, traps, health, cooking, harvest, items or creatures; tap a lock you can open on the map to go straight there. Dungeon Crawler: everything.</p>
 ${touch?`<div class="row"><label><input type="checkbox" id="sttilt" ${S.tilt?"checked":""}> Look by moving the phone</label></div><p class="bn">Turn round with the phone to turn the view; tilt its top away or towards you to look up or down. Off at first: it can make some people feel unwell. Swiping still works.</p>
 <p class="bn">In a room: tap to walk there or to open; hold to walk, steering with your finger (right of the middle turns right); swipe to look around. On a proof plate: pinch to zoom in or out.</p>`
 :`<table>${Object.keys(EN.keys.MAP).map(a=>`<tr><td>${esc(EN.keys.LABEL[a]||a)}</td><td>${EN.keys.MAP[a].map(k=>`<kbd>${esc(keyName(k))}</kbd>`).join(" ")}</td><td><button class="btn${REBIND===a?" on":""}" data-rb="${a}">${REBIND===a?"Press a key…":"Change"}</button></td></tr>`).join("")}</table>
 <div class="row" style="margin-top:6px"><button class="btn" id="stkr">Reset the keys</button><span class="bn">T turns round, N switches the corner map.</span></div>
 <div class="row"><label>Look speed <input type="range" id="stsens" min="0.3" max="2.5" step="0.1" value="${sens}"></label><label><input type="checkbox" id="stinv" ${S.invertY?"checked":""}> Invert looking up and down</label></div>
 <p class="bn">L, or hold the right mouse button, to look around; click to act on what is under the pointer.</p>`}
 <h3>Report a problem</h3><div class="row"><label><input type="checkbox" id="stbug" ${(()=>{try{return localStorage.getItem("eg-bugbtn")!=="off"}catch(e){return true}})()?"checked":""}> Show the report-a-problem button (🐞) on every screen</label></div><p class="bn">Tap it when something goes wrong: it takes a picture of the screen and makes a ticket for the fix.</p><h3>Speed</h3><div class="row"><label><input type="checkbox" id="stlite" ${S.lite?"checked":""}> Simple mode: no glow</label></div><p class="bn">Smoother on older or slower devices. Everything still works: the hints are still there, they just stand still.${S.liteAuto&&S.lite?" (It was switched on by itself because the game was running slowly.)":""}</p>
 <div class="row"><label>Sharpness <select id="stres"><option value="2"${RESCAP>=2?" selected":""}>Sharpest</option><option value="1.5"${RESCAP===1.5?" selected":""}>Medium</option><option value="1"${RESCAP<=1?" selected":""}>Low</option></select></label></div><p class="bn">Fewer pixels to paint on a slow device; the proof's lines stay sharp.${S.resAuto&&RESCAP<2?" (Lowered by itself because the game was running slowly.)":""}</p>
 <div class="row"><label><input type="checkbox" id="stsaver" ${S.saver?"checked":""}> Battery saver</label></div><p class="bn">Scenes that are standing still are redrawn a third as often, and sounds skip the live echo (the music keeps its echo, built into each song). Music stays on; turn it off under Sound to save more.</p>
 <div class="row"><label><input type="checkbox" id="stperf" ${PERF.on?"checked":""}> Show the speed meter</label></div><p class="bn">Frames a second, the slowest frame and the longest touch delay, at the top of the screen. If the game feels slow, these numbers say where.</p>
 
 <h3>Testing</h3><div class="row"><button class="btn" id="stend">Watch the ending</button></div><p class="bn">Opens the observatory from room 48 with its telescope, so you can watch the sky without finishing the game. Nothing in your game changes.</p>
 <h3>Offline</h3><div class="row"><button class="btn" id="stoffb">Download for offline play</button></div><p class="bn" id="stoff">Checking what is on this device…</p>
 <h3>Site</h3><div class="row"><a class="btn" href="index.html">‹ Home: the list of proofs</a></div><p class="bn">Elemental Geometry, the site: every proof on its own, with the relationship map. Your game is saved.</p>
 ${installed()?`<p class="bn">Installed as an app: it opens full screen and works with no connection.</p>`:`<div class="row">${INSTALLP?`<button class="btn" id="stinst">Install as an app</button>`:""}</div><p class="bn">${INSTALLP?"Adds the game to your home screen: full screen, quick to start, and it works with no connection.":/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1)?"Install as an app: in Safari tap the Share button (the square with an arrow), then <b>Add to Home Screen</b>. It opens full screen, starts at once, works with no connection, and the edge swipe no longer leaves the game.":"Install as an app: in your browser's menu choose <b>Install app</b> or <b>Add to Home screen</b>. It opens full screen, starts at once and works with no connection."}</p>`}`;
 const $s=id=>document.getElementById(id)||{};
 $s("stx").onclick=menuClose;$s("stsch").onclick=()=>{setMode("scholar");renderSettings()};$s("stdc").onclick=()=>{setMode("crawler");renderSettings()};
 box.querySelectorAll("[data-rb]").forEach(b=>b.onclick=()=>{REBIND=REBIND===b.dataset.rb?null:b.dataset.rb;renderSettings()});
 $s("stlite").onchange=e=>{setLite(e.target.checked)};$s("stres").onchange=e=>{setRes(+e.target.value,false);renderSettings()};$s("sttilt").onchange=e=>{S.tilt=e.target.checked;save();if(S.tilt)tiltAsk();else tiltStop()};
 $s("stkr").onclick=()=>{for(const a in KEYDEF)EN.keys.MAP[a]=KEYDEF[a].slice();delete S.keymap;save();REBIND=null;renderSettings()};
 $s("stsaver").onchange=e=>{setSaver(e.target.checked);renderSettings()};$s("stinst").onclick=()=>{const p=INSTALLP;if(!p)return;INSTALLP=null;p.prompt();p.userChoice.finally(()=>{if(MENU==="settings")renderSettings()})};offlineShow();$s("stoffb").onclick=offlineFill;$s("stend").onclick=()=>{audioInit();obsPreview()}; /* (2 Dec 2026) from the title too: the installed app opens there */$s("stperf").onchange=e=>{S.perf=e.target.checked;save();perfShow(S.perf)};$s("stsens").oninput=e=>{S.lookSens=+e.target.value;save()};$s("stinv").onchange=e=>{S.invertY=e.target.checked;save()};
 const m=document.getElementById("music");m.style.display="flex";document.getElementById("stmus").appendChild(m)}
/* a key pressed while Settings waits for one: bind it (and take it off any other action) */
addEventListener("keydown",e=>{if(!REBIND||MENU!=="settings")return;e.preventDefault();e.stopImmediatePropagation();const k=e.key.toLowerCase();if(k==="escape"){REBIND=null;renderSettings();return}
 for(const a in EN.keys.MAP)EN.keys.MAP[a]=EN.keys.MAP[a].filter(x=>x!==k);EN.keys.MAP[REBIND]=[k].concat(EN.keys.MAP[REBIND].filter(x=>x.startsWith("arrow")));S.keymap=JSON.parse(JSON.stringify(EN.keys.MAP));save();REBIND=null;renderSettings()},true);

/* ---------- Scholar mode: tap a lock on the map to go straight to it ----------
   A solved lock takes you into its room; a lock you can open takes you to the room whose wall holds it, and opens it. */
function scholarJump(id){MENU=null;syncTabs();hideDlgs();
 if(statueDoor(id)&&solved(id)){const h=hostOf(id);hallStack=[h];hallId=h;setView(h,null);CAM={x:0,z:0,target:null};fadeTo("hall",600,()=>faceDoor(id));return} /* house v3: a solved prime lock is an alcove, not a room */
 if(solved(id)){hallStack=[id];hallId=id;setView(id,null);CAM={x:0,z:0,target:null};fadeTo("hall",600);return}
 const h=hostOf(id);if(h===0||h==null){fadeTo("doors",600);return}
 hallStack=[h];hallId=h;setView(h,null);CAM={x:0,z:0,target:null};fadeTo("hall",600);setTimeout(()=>{if(scene==="hall"&&hallId===h)openLock(id)},800)}

/* ---------- the compass (HUD): which way you face, as a needle and a letter ---------- */
const HEADING=F=>F[0]>0?"E":F[0]<0?"W":F[1]>0?"S":"N";
function drawCompass(x,y,r){const F=curView().F,ang=Math.atan2(F[1],F[0])+Math.PI/2+VIEW.yaw;ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(20,14,8,.72)";ctx.strokeStyle="#c9a55a";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.stroke();
 ctx.rotate(-ang);ctx.font=`700 ${Math.round(r*.42)}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";for(const[l,a]of[["N",0],["E",Math.PI/2],["S",Math.PI],["W",-Math.PI/2]]){ctx.save();ctx.rotate(a);ctx.fillStyle=l==="N"?"#ff7a5a":"#f3e6c4";ctx.fillText(l,0,-r*.68);ctx.restore()}
 ctx.restore();ctx.save();ctx.translate(x,y);ctx.fillStyle="#ffd27a";ctx.beginPath();ctx.moveTo(0,-r*.42);ctx.lineTo(r*.16,r*.2);ctx.lineTo(0,r*.08);ctx.lineTo(-r*.16,r*.2);ctx.closePath();ctx.fill();ctx.restore();
 ctx.fillStyle="#f3e6c4";ctx.font="11px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";ctx.textAlign="center";ctx.fillText("facing "+({N:"north",E:"east",S:"south",W:"west"})[HEADING(F)],x,y+r+12);ctx.textAlign="left";ctx.textBaseline="alphabetic"}

/* ---------- input ---------- */
function begin(){audioInit();document.getElementById("menu").style.display="none";go("intro")}
/* no long-press menu or right-click menu anywhere in the game (1 Dec 2026), except on the settings' fields and links */
addEventListener("contextmenu",e=>{if(!(e.target.closest&&e.target.closest("input,select,textarea,a")))e.preventDefault()});
/* a touch that starts at the very left or right edge of the screen (where Android and some browsers start "back") is
   kept by the game when it lands on the playing area; iPhone Safari's own edge swipe cannot be stopped by a page */
addEventListener("touchstart",e=>{const t=e.touches[0];if(!t||e.touches.length>1)return;if((t.clientX<24||t.clientX>innerWidth-24)&&(e.target===cv||(e.target.closest&&e.target.closest(".plate"))))e.preventDefault()},{passive:false});
document.addEventListener("pointerlockchange",()=>{if(looking()&&!RLOOK)toast(EN.l10n.t("look_on"));if(!looking())RLOOK=false});
addEventListener("mouseup",e=>{if(e.button===2&&RLOOK){RLOOK=false;if(looking())document.exitPointerLock()}});
let RLOOK=false; /* holding the right button captures the mouse (pointer lock), so a turn never stops at the screen edge */
/* touch in a room (1 Dec 2026): a finger that moves is looking around, a finger that lifts where it landed is a tap.
   So the tap is held until the finger lifts: a swipe sideways turns the view (all the way round, a wall at a time, as
   the mouse does) and up and down tilts it; a tap walks to the spot or opens what is there, as before. */
let TL=null;
/* hold to walk (1 Dec 2026): a finger held still for a moment walks you forward, and where it rests steers: right of the
   middle turns you right as you walk, left turns left, the middle goes straight. Sliding the held finger steers. */
const HOLD_WALK_MS=220;
/* look by moving the phone (Settings → Controls; off until switched on, as in most mobile games, because moving the screen
   you look at can make some players feel sick). Turning round with the phone turns the view; tilting its top away or
   towards you looks up or down. On an iPhone, Safari asks once for permission to read the motion sensor, which it only
   allows after a tap, so the question comes with the first tap after switching it on. */
const TILT={on:false,asking:false,last:null};
function tiltAsk(){if(!S.tilt||TILT.on||TILT.asking)return;const D=window.DeviceOrientationEvent;if(!D){S.tilt=false;save();toast("This device cannot tell how it is held.");return}
 if(typeof D.requestPermission==="function"){TILT.asking=true;D.requestPermission().then(r=>{TILT.asking=false;if(r==="granted")tiltStart();else{S.tilt=false;save();toast("Motion was not allowed, so looking by moving the phone is off.")}}).catch(()=>{TILT.asking=false})}else tiltStart()}
function tiltStart(){if(TILT.on)return;TILT.on=true;TILT.last=null;addEventListener("deviceorientation",onTilt)}
function tiltStop(){TILT.on=false;TILT.last=null;removeEventListener("deviceorientation",onTilt)}
function onTilt(e){if(!S.tilt||e.alpha==null)return;const ang=(screen.orientation&&screen.orientation.angle)||window.orientation||0,yaw=e.alpha,pitch=Math.abs(ang)===90?(ang>0?-e.gamma:e.gamma):e.beta,L=TILT.last;TILT.last={yaw,pitch};
 if(!L||scene!=="hall"||MENU)return;let dy=yaw-L.yaw;while(dy>180)dy-=360;while(dy<-180)dy+=360;const dp=pitch-L.pitch;if(Math.abs(dy)>30||Math.abs(dp)>30)return;const r=Math.PI/180;lookFeed(-dy*r/EN.look.SENS,-dp*r/EN.look.SENS);wake()}
function touchSteer(x){const u=(x-W/2)/(W/2);return Math.abs(u)<.12?0:clamp(u,-1,1)}
function canvasDown(e){if(PINCH||(e.isPrimary===false&&e.pointerType==="touch")||(!e.replay&&now()-PINCHT<300&&e.pointerType==="touch"))return;if(e.button===2&&scene==="hall"){if(!looking()){RLOOK=true;try{cv.requestPointerLock()}catch(err){}}return}const x=looking()?W/2:e.clientX,y=looking()?H/2:e.clientY;audioInit();if(fade&&!fade.sw)return;
if(scene==="title")return;if(MENU&&scene!=="map")return;if(scene==="intro")return endIntro();if(scene==="map")return mapTap(x,y);
if(scene==="doors"){if(axSpotHit(x,y))return takeAx();if(swordSpotHit(x,y))return takeSword();const D=doorLayout();if(y<D.y0||y>D.y0+D.dh||x<D.x0||x>D.x0+D.tw){if(HOLD){HOLD=null;toast("You put the flask away.")}return}const id=1,ox0=x<D.x0+D.lw?0:D.lw; /* house v3: both leaves are lock 1 */
if(vined(id)){const ox=D.x0+ox0;if(HOLD)return pour(id,x,y,(u,v)=>[ox+u*D.lw,D.y0+v*D.dh],false);return chopTap(id,x,y,(u,v)=>[ox+u*D.lw,D.y0+v*D.dh],false)}
if(!solved(id))return openLock(id);if(doorOpenAmt(id)>=1){hallStack=[];enterHall(id)}return}
if(scene==="lock"){cv.setPointerCapture(e.pointerId);return lockId===4?l4Down(x,y):FIGS[lockId]?figDown(x,y):lkDown(x,y)}
if(scene==="hall"&&e.pointerType==="touch"&&!e.replay){const t=TL={x0:x,y0:y,lx:x,ly:y,moved:false,walk:false,steer:0};t.timer=setTimeout(()=>{if(TL===t&&!t.moved){t.walk=true;t.steer=touchSteer(t.lx);CAM.target=null}},HOLD_WALK_MS);try{cv.setPointerCapture(e.pointerId)}catch(_){}if(!S.touchHint2){S.touchHint2=1;save();toast("Tap to walk there or open. Hold to walk, steering with your finger. Swipe to look.")}return}
if(scene==="hall"&&MMBOX&&!looking()&&x>=MMBOX[0]&&x<=MMBOX[0]+MMBOX[2]&&y>=MMBOX[1]&&y<=MMBOX[1]+MMBOX[3]+16){menuOpen("map");return} /* (8 Dec 2026) tapping the minimap opens the main map (N still switches room / house view) */
if(scene==="hall"){if(BP){BP=null;return}if(PLQ){hidePlaque();return}{const hb=hallHits.find(h=>h.kind==="item"&&h.it.hidden&&inPoly([x,y],h.poly));if(hb){itemTap(hb.it);return}}
if(HOLD){for(let i=hallHits.length-1;i>=0;i--){const h=hallHits[i];if(!inPoly([x,y],h.poly))continue;if(h.kind==="door"&&h.st!=="open"&&vined(h.id)&&HOLD.id!=="soil")return pour(h.id,x,y,h.map,false);if(h.kind==="plant")return HOLD.id==="soil"?pourSoil(h):S.dead[h.key]?toast("It's already dead."):pourPlant(h.key)}HOLD=null;toast("You put the flask away.");return}for(let i=hallHits.length-1;i>=0;i--){const h=hallHits[i];if(!inPoly([x,y],h.poly))continue;if(h.kind==="item"){itemTap(h.it);return}if(h.kind==="shop"){shopOpen();return}if(h.kind==="chair"){searchChair(h);return}if(h.kind==="plant"){plantTap(h);return}if(h.kind==="mob"){attack(true);return}if(h.kind==="loot"){lootMob(h.m);return}if(h.kind==="cook"){cookOpen(h.src);return}if(h.kind==="mind"){statueTap(h.who);return}if(h.kind==="shelf"){shelfTap(h.seed);return}if(h.kind==="dishes"){hanoiOpen();return}if(h.kind==="art"){if(solved(h.id)){SOLVEDSEL=h.id;menuOpen("solved");return} /* (8 Dec 2026) a solved proof's picture opens it in Solved Puzzles */const T=now();if(artTap.id===h.id&&T-artTap.t<450){BP={id:h.id,t0:T};document.getElementById("toast").style.opacity=0;artTap={id:null,t:0};sfxChime(false)}else{artTap={id:h.id,t:T};if(!S.bpHint){S.bpHint=1;save();toast("Double-tap a painting to see its blueprint.")}}return}if(h.kind==="door"&&h.st!=="open"&&vined(h.id)){chopTap(h.id,x,y,h.map,false);return}if(h.kind==="door"&&(h.st==="open"||(h.st==="amber"&&!vined(h.id)))&&stripBetween(PZ(),DOORZ[h.id]||0)){const hh=h;CAM.target=[CAM.x,clamp((DOORZ[h.id]||0)-1.25,0,Math.max(0,CURG.RL-3.4))];PEND=()=>doorGo(hh);toast("You walk over to the door.");return}
if(h.st==="amber"){if(hasLock(h.id))openLock(h.id);else{sfxChime(false);toast("This lock is still being made.")}}else if(h.st==="open"){if(h.id===0){crossWay(hallId,0);hallStack=[];fadeTo("doors",700)}else enterHall(h.id)}else if(h.st==="covered"){sfxRattle();toast("Its lock is covered.")}return}hallFloorTap(x,y)}}
cv.addEventListener("pointerdown",canvasDown);
for(const ev of["contextmenu","selectstart","dragstart","gesturestart"])cv.addEventListener(ev,e=>e.preventDefault()); /* iOS Safari: touch-and-hold then slide must not start a system drag, lookup or zoom */
const pinchD=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
cv.addEventListener("touchstart",e=>{if(scene!=="hall"||e.touches.length!==2)return;if(TL){clearTimeout(TL.timer);TL=null}PINCH={d0:pinchD(e),z0:HZOOM}},{passive:true});
cv.addEventListener("touchmove",e=>{if(!PINCH||e.touches.length<2)return;HZOOM=clamp(PINCH.z0*pinchD(e)/PINCH.d0,.45,1.15)},{passive:true});
cv.addEventListener("touchend",e=>{if(PINCH&&e.touches.length<2){PINCH=null;PINCHT=now();TL=null}},{passive:true});
cv.addEventListener("wheel",e=>{if(scene!=="hall")return;e.preventDefault();HZOOM=clamp(HZOOM*Math.exp(-e.deltaY*.0015),.45,1.15)},{passive:false});
cv.addEventListener("pointermove",e=>{if(TL){if(scene!=="hall"){TL=null;return}if(TL.walk){TL.lx=e.clientX;TL.ly=e.clientY;TL.steer=touchSteer(e.clientX);return}
const dx=e.clientX-TL.lx,dy=e.clientY-TL.ly;TL.lx=e.clientX;TL.ly=e.clientY;if(!TL.moved&&Math.hypot(e.clientX-TL.x0,e.clientY-TL.y0)>10){TL.moved=true;const k=S.lookSens||1;lookFeed(-(e.clientX-TL.x0)*k,-(e.clientY-TL.y0)*k*.6*(S.invertY?-1:1))}else if(TL.moved){const k=S.lookSens||1;lookFeed(-dx*k,-dy*k*.6*(S.invertY?-1:1))}return}if(scene==="hall"&&(looking()||(e.buttons&2))){const k=S.lookSens||1;lookFeed((e.movementX||0)*k,(e.movementY||0)*k*(S.invertY?-1:1));return}if(scene==="lock")(lockId===4?l4Move:FIGS[lockId]?figMove:lkMove)(e.clientX,e.clientY);else if(e.pointerType==="mouse")axCursor(e.clientX,e.clientY)});
cv.addEventListener("pointerup",e=>{tiltAsk();if(TL){const t=TL;TL=null;clearTimeout(t.timer);if(!t.moved&&!t.walk&&scene==="hall"&&!PINCH&&now()-PINCHT>300)canvasDown({button:0,clientX:t.x0,clientY:t.y0,pointerType:"touch",pointerId:e.pointerId,replay:true})}if(e.button===2&&RLOOK){RLOOK=false;if(looking())document.exitPointerLock()}if(SW&&!SW.up)SW.up=now();if(scene==="lock")(lockId===4?l4Up:FIGS[lockId]?figUp:lkUp)(e.clientX,e.clientY)});
cv.addEventListener("pointercancel",()=>{TL=null;if(SW&&!SW.up)SW.up=now();if(scene==="lock"){LK.drag=null;LK4.drag=null;if(LKF){LKF.drag=null;LKF.ghost=null;LKF.ext=null}if(LK4.ghost&&LK4.ghost.t!=="t")LK4.ghost=null}});
addEventListener("keydown",e=>{if(e.target&&(e.target.tagName==="INPUT"||e.target.tagName==="SELECT"))return;audioInit();if(scene==="title"){if(hasProgress()&&e.key==="Enter")contGame()}else if(scene==="intro")endIntro()});
let BACKOK=0;document.getElementById("back").addEventListener("click",()=>{if(SHOP){bagClose();return}if(scene==="lock")fadeTo(lockFrom,600);else if(scene==="hall"){if(stripBetween(PZ(),1.25)){CAM.target=[CAM.x,0];PEND=()=>document.getElementById("back").click();toast("You walk back to the door you came in by.");return}const was=hallId,dest=hallStack[hallStack.length-2];if(dest!=null&&!BACKOK&&trapDoorNeeds(dest,was)){trapDoorAsk(dest,was,()=>{BACKOK=1;try{document.getElementById("back").click()}finally{BACKOK=0}});return}hallStack.pop();if(hallStack.length){hallId=hallStack[hallStack.length-1];crossWay(was,hallId);setView(hallId,WNB[hallId]&&WNB[hallId].includes(was)?was:null);CAM={x:entryX(hallId,was),z:Math.min(1.2,Math.max(0,roomGeo(hallId).RL-1.6)),target:null};VIEW.ty=VIEW.yaw=0;fadeTo("hall",600)}else{crossWay(was,0);fadeTo("doors",600)}}});
function contGame(){audioInit();const a=S.at;if(a&&WR(a.id)&&Array.isArray(a.F)){try{hallStack=(a.stack&&a.stack.length?a.stack:[a.id]).slice();if(hallStack[hallStack.length-1]!==a.id)hallStack.push(a.id);
  hallId=a.id;RV[a.id]=viewOf(a.id,a.F);delete LEDGES[a.id];const G=roomGeo(a.id);CAM={x:clamp(a.x,-(G.RW-.3),G.RW-.3),z:clamp(a.z,0,Math.max(0,G.RL-.3)),target:null};VIEW.ty=VIEW.yaw=0;fadeTo("hall",800);return}catch(e){}}
 hallStack=[];fadeTo("doors",800)}
addEventListener("pagehide",save);document.addEventListener("visibilitychange",()=>{if(document.hidden)save()});
/* updates (2 Dec 2026): an app left open, or opened on a slow signal, can be running an older build. On Continue or a
   New game, when online, ask the server for the build stamp in sw.js; if it differs, save, fetch the new copy and reload,
   then carry on with what was tapped (a New game you already confirmed is not asked again). Offline: carry on at once. */
async function newerBuild(){if(!navigator.onLine||location.protocol==="file:")return null;try{const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),2500);
 const t=await(await fetch("sw.js?check="+Date.now(),{cache:"no-store",signal:ctl.signal})).text();clearTimeout(tm);const m=t.match(/const V="eg-([^"]+)"/);return m&&m[1]!==BUILD?m[1]:null}catch(e){return null}}
async function withUpdate(what,go){if(UPDCHK)return go();UPDCHK=true;const nb=await newerBuild();if(!nb)return go();
 toast("Updating to the newest version…");try{save()}catch(e){}try{sessionStorage.setItem("afterUpdate",what)}catch(e){}
 try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(e){}setTimeout(()=>location.reload(),600)}
let UPDCHK=false;
/* Refresh (2 Dec 2026): an installed app has no browser reload, so the HUD has its own. It saves, asks for the newest
   offline copy, reloads, and if you were playing it carries straight on (afterUpdate "cont"). */
document.getElementById("refb").addEventListener("click",async()=>{toast("Refreshing…");let playing=false;try{playing=document.getElementById("menu").style.display==="none"&&hasProgress()}catch(e){}
 try{save()}catch(e){}try{if(playing)sessionStorage.setItem("afterUpdate","cont")}catch(e){}
 try{const r=await navigator.serviceWorker.getRegistration();if(r)await Promise.race([r.update(),new Promise(ok=>setTimeout(ok,2500))])}catch(e){}location.reload()});
document.getElementById("cont").addEventListener("click",()=>withUpdate("cont",contGame));document.getElementById("hkeys").addEventListener("click",keyHelp);
/* New game (27 Nov 2026): Scholar or Dungeon Crawler. Over a saved game it asks once more before erasing progress. */
let newArm={};
/* saved games on the title (2 Dec 2026): five slots under Continue and New game. The lit one is the game Continue and
   New game work on; tap another to switch to it (this one is saved first). */
function slotRow(){const r=document.getElementById("slotrow");if(!r)return;r.innerHTML=`<div class="lab">Saved games</div><div class="row">${[...Array(NSLOTS)].map((_,i)=>{const k=i+1,f=slotInfo(k);return`<button class="btn${k===SLOT?" on":""}" data-slot="${k}" title="${f?(f.mode==="scholar"?"Scholar":"Dungeon Crawler")+", "+f.n+" of 48 solved":"empty"}">Game ${k}<small>${f?`${f.mode==="scholar"?"Scholar":"Crawl"} ${f.n}/48`:"empty"}</small></button>`}).join("")}</div>`;
 r.querySelectorAll("[data-slot]").forEach(b=>b.onclick=()=>{const k=+b.dataset.slot;if(k!==SLOT)useSlot(k)})}
function syncTitle(){slotRow();document.getElementById("cont").style.display=hasProgress()?"":"none";for(const id of["newsch","newdc"])document.getElementById(id).firstChild.textContent=id==="newsch"?"New game: Scholar":"New game: Dungeon Crawler"}
function newGame(mode,btn){audioInit();if(hasProgress()&&now()-(newArm[mode]||-1e9)>3500){newArm[mode]=now();btn.firstChild.textContent="Erase progress? Tap again";setTimeout(syncTitle,3500);return}
EN.health.MAX=100;S.solved=[];S.coins=0;S.frags=0;S.statues={};S.statueM={};S.inv=[];S.ax=0;S.vd={};S.rooms={};S.taken={};S.opened={};S.drops={};S.got={};S.worn={};S.sold=[];S.dead={};S.grow={};S.hill={};S.picked={};HOLD=null;S.time=EN.clock.START;S.hp=EN.health.MAX;S.cool={};S.wood=0;S.kindling=0;S.wield=null;S.mob={};S.path={};S.fruit={};S.chop={};S.sword=0;S.pack=null;S.walk=null;S.arm={};S.ghost=0;S.shieldHits={};S.capeDay=0;S.marker=null;S.kit=0;
for(const k of["ach","wins","knWon","pegWon","hanWon","cookN","recipes","dodged","hanBest5","stargazer","slain","trapsOff","shopSeed","hanoi","maths","shelvesRead","crown48","ready","discount","lyre","compassLeft","astrolabeLeft","astro","laurelN"])delete S[k]; /* added since the list above was written */
S.mode=mode;S.seen={};S.fragSolve=1;if(mode==="crawler")startKit();save();for(const k in VDMG)delete VDMG[k];doorOpenT={1:null,4:null};hallStack=[];newArm={};syncTitle();begin()}
const newTap=(mode,btn)=>{if(hasProgress()&&now()-(newArm[mode]||-1e9)>3500)return newGame(mode,btn);withUpdate(mode,()=>newGame(mode,btn))};
document.getElementById("newsch").addEventListener("click",e=>newTap("scholar",e.currentTarget));document.getElementById("newdc").addEventListener("click",e=>newTap("crawler",e.currentTarget));
/* after an update's reload, carry on with what was tapped */
{let a=null;try{a=sessionStorage.getItem("afterUpdate");sessionStorage.removeItem("afterUpdate")}catch(e){}if(a){UPDCHK=true;setTimeout(()=>{if(a==="cont"&&hasProgress())contGame();else if(a==="scholar"||a==="crawler"){newArm[a]=now();newGame(a,{firstChild:{textContent:""}})}},400)}}
document.getElementById("turnb").addEventListener("click",turnRound);
document.getElementById("help").addEventListener("click",()=>{if(scene==="lock"&&EMB){if(EMB.fig)EMB.fig.step();return}if(scene==="lock")HELP={t0:now(),path:helpPath()}});
document.getElementById("bagb").addEventListener("click",()=>{audioInit();if(SHOP)bagClose();else if(MENU)menuClose();else menuOpen(scholar()?"map":"inv")});
document.getElementById("toolb").addEventListener("click",()=>{audioInit();if(PLQ)hidePlaque();else axCard()});
/* Speed and Simple in the top row of buttons (1 Dec 2026), so a phone reaches them without the menu. The row may wrap
   to a second line on a phone; the lock timer and the speed meter sit just under it (--hudb). */
/* ⚙ opens and closes Settings, in every scene but the opening */
const GEARB=document.getElementById("gearb");
GEARB.addEventListener("click",()=>{audioInit();if(MENU==="settings")menuClose();else menuOpen("settings")});
function syncToggles(){}
{const hud=document.getElementById("hud"),put=()=>document.documentElement.style.setProperty("--hudb",Math.round(hud.getBoundingClientRect().bottom)+"px");if(window.ResizeObserver)new ResizeObserver(put).observe(hud);addEventListener("resize",put);put()}
/* loading in stages (1 Dec 2026): thumbs.js (230 KB, the finished figures cut on solved plates and in Solved Puzzles) is
   fetched after the title is on screen; until it arrives a solved plate shows its lettering only */
addEventListener("load",()=>setTimeout(()=>{const t=document.createElement("script");t.src="thumbs.js?v="+BUILD;t.onload=()=>{for(const k in TIMG)delete TIMG[k];LOCKBG=null;if(typeof HBG!=="undefined")HBG=null;wake();if(MENU==="solved")renderSolved()};document.head.appendChild(t)},50));
perfShow(S.perf||/[?&]perf=1/.test(location.search));syncToggles();go("title");requestAnimationFrame(frame);
/* ---------- controllers (8 Dec 2026): buttons, not a pointer ----------
   Play: A jump, B use, X attack, Y climb, Back map, Start bag (the engine's key map, sent as its keys).
   Menus: LB / RB move between the header tabs, LT / RT between subtabs (Items, Collector), the d-pad or left stick moves
   a gold highlight between the buttons of the open panel, A presses it, B closes. Proofs: the left stick moves a ring
   over the plate; hold A to drag with it, as a finger would. No mouse pointer is emulated. */
let PADB=[],PADF=null,PADC=null,PADT=0;
const padKey=k=>dispatchEvent(new KeyboardEvent("keydown",{key:k,bubbles:true}));
function padPanel(){for(const id of["bag","solved","settings"]){const e=document.getElementById(id);if(e&&e.style.display==="block")return e}return null}
function padFocus(el){if(PADF)PADF.classList.remove("padf");PADF=el;if(el){el.classList.add("padf");el.scrollIntoView({block:"nearest"})}}
function padMove(dx,dy){const P=padPanel();if(!P)return;const L=[...P.querySelectorAll("button:not([disabled])")].filter(b=>b.offsetParent);if(!L.length)return;
 if(!PADF||!L.includes(PADF))return padFocus(L.find(b=>b.classList.contains("on"))||L.find(b=>!["svx","bagx","tabx"].includes(b.id))||L[0]);const r=PADF.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;let best=null,bd=1e9;
 for(const b of L){if(b===PADF)continue;const q=b.getBoundingClientRect(),vx=q.x+q.width/2-cx,vy=q.y+q.height/2-cy,along=vx*dx+vy*dy;if(along<=4)continue;const d=along+2.5*Math.abs(vx*dy-vy*dx);if(d<bd){bd=d;best=b}}if(best)padFocus(best)}
function padTabs(step){const tabs=[...document.querySelectorAll('#tabs [data-t]')].filter(b=>b.style.display!=="none"&&b.dataset.t!=="map"),i=tabs.findIndex(b=>b.dataset.t===MENU);const n=tabs[(i+step+tabs.length)%tabs.length];if(n)menuOpen(n.dataset.t);padFocus(null)}
function padSub(step){const P=padPanel();const L=P?[...P.querySelectorAll(".isub button")]:[];if(!L.length)return;const i=L.findIndex(b=>b.classList.contains("on"));L[(i+step+L.length)%L.length].click();padFocus(null)}
function padPoll(){requestAnimationFrame(padPoll);if(typeof PADS==="undefined"||!PADS||!navigator.getGamepads)return;const g=[...navigator.getGamepads()].find(Boolean);if(!g)return;
 const on=i=>!!(g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.5)),hit=i=>on(i)&&!PADB[i],T=now();
 const ax=g.axes[0]||0,ay=g.axes[1]||0;
 if(scene==="lock"){if(!PADC)PADC={x:W/2,y:H/2,down:false};const sp=9;if(Math.hypot(ax,ay)>.2){PADC.x=clamp(PADC.x+ax*sp,0,W);PADC.y=clamp(PADC.y+ay*sp,0,H);if(PADC.down)(lockId===4?l4Move:FIGS[lockId]?figMove:lkMove)(PADC.x,PADC.y)}
  if(hit(0)){PADC.down=true;(lockId===4?l4Down:FIGS[lockId]?figDown:lkDown)(PADC.x,PADC.y)}else if(!on(0)&&PADC.down){PADC.down=false;(lockId===4?l4Up:FIGS[lockId]?figUp:lkUp)(PADC.x,PADC.y)}
  if(hit(1))document.getElementById("back").click();padRing()}
 else{PADC=null;padRing();const P=MENU||padPanel();
  if(P){if(hit(4))padTabs(-1);if(hit(5))padTabs(1);if(hit(6))padSub(-1);if(hit(7))padSub(1);
   let dx=(on(15)?1:0)-(on(14)?1:0),dy=(on(13)?1:0)-(on(12)?1:0);if(!dx&&!dy&&Math.hypot(ax,ay)>.5){dx=Math.abs(ax)>Math.abs(ay)?Math.sign(ax):0;dy=dx?0:Math.sign(ay)}
   if((dx||dy)&&T-PADT>180){PADT=T;padMove(dx,dy)}if(hit(0)&&PADF)PADF.click();if(hit(1)){padFocus(null);if(MENU)menuClose();else padKey("Escape")}if(hit(9)&&MENU==="inv")menuClose()}
  else if(scene==="hall"||scene==="doors"||scene==="map"){if(hit(0))padKey(" ");if(hit(1))padKey("e");if(hit(2))padKey("f");if(hit(3))padKey("c");if(hit(8))padKey("m");if(hit(9))padKey("i")}}
 PADB=g.buttons.map((b,i)=>on(i))}
function padRing(){let r=document.getElementById("padring");if(!PADC){if(r)r.style.display="none";return}if(!r){r=document.createElement("div");r.id="padring";r.style.cssText="position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border:3px solid #ffd27a;border-radius:50%;pointer-events:none;z-index:9;box-shadow:0 0 10px rgba(255,200,90,.8)";document.body.appendChild(r)}r.style.display="block";r.style.left=PADC.x+"px";r.style.top=PADC.y+"px";r.style.background=PADC.down?"rgba(255,210,120,.35)":"transparent"}
requestAnimationFrame(padPoll);

/* (8 Dec 2026) hold to confirm, for low-stakes actions (drop, destroy, show the next step): a gold fill sweeps across the
   button while it is held (0.7 s); letting go early cancels. A press from a controller or the keyboard (no pointer) acts
   at once, since it is already deliberate. Big decisions keep their own confirmations. */
function holdBtn(el,done,ms=700,instant=true){let t0=0,raf=0;const set=p=>el.style.setProperty("--hp",(p*100).toFixed(1)+"%"),stop=()=>{t0=0;cancelAnimationFrame(raf);set(0)};
 const tick=()=>{if(!t0)return;const p=Math.min(1,(performance.now()-t0)/ms);set(p);if(p>=1){stop();done()}else raf=requestAnimationFrame(tick)};
 el.addEventListener("pointerdown",e=>{e.preventDefault();t0=performance.now();raf=requestAnimationFrame(tick);try{el.setPointerCapture(e.pointerId)}catch(_){}});
 for(const ev of["pointerup","pointercancel","pointerleave"])el.addEventListener(ev,stop);
 el.addEventListener("click",e=>{if(instant&&e.detail===0)done()});el.addEventListener("contextmenu",e=>e.preventDefault())}

/* ---------- the phone layout (8 Dec 2026; owner approved the mockup) ----------
   On touch screens: the minimap top-left (map.js), health top-right with poison / burn chips under it, the system buttons
   (⚙, refresh, Back, Turn) in a row at the top centre, a thumbstick bottom-left (STICK, read by hallMove), and bottom-right
   Attack, Jump, Sprint (held: 1.7× speed) and Use, beside the inventory tray: Bag (opens it and pauses), a quick heal,
   what is in hand, and the ax. The bug-report button is reached from Settings. Swiping the open view still looks around
   and tapping still walks. Slashing (swipe to attack) is archived in archive/slash-2026-12-08.js. */
var PHONEUI=!!(window.matchMedia&&matchMedia("(pointer:coarse)").matches),STICK={on:false,x:0,y:0},LOOKSTICK={on:false,x:0,y:0},SPRINT=false,CRITNEXT=false,ATK=null,SLASHES=[];
/* the shrinking golden circle: from 3 to 0.4 times the target circle over 1.2 s, then again; a match is within 20% (about 0.18 s) */
function atkScale(A){const u=((now()-A.t0)%1200)/1200;return 3-2.6*u}
/* (8 Dec 2026) bare-handed with weapons in the bag: holding Attack offers them; tap one to take it up */
function weaponPick(){let o=document.getElementById("wpick");if(!o){o=document.createElement("div");o.id="wpick";document.body.appendChild(o);o.addEventListener("pointerdown",e=>{if(e.target===o)o.style.display="none"})}
 const L=S.inv.map((id,i)=>[id,i]).filter(([id])=>/^weapon-/.test(String(id)));if(!L.length)return;
 o.innerHTML=`<div class="wpb"><div class="wpt">Take up a weapon</div><div class="wpr">${L.map(([id,i])=>{const m=String(id).match(/^(weapon-[a-z]+-[a-z]+)(?:@(\d+))?$/),w=m&&EN.combat.weapon(m[1]);return w?`<button class="btn wpi" data-i="${i}"><canvas width="96" height="96"></canvas><b>${esc(w.name)}</b><small>${m[2]!=null?m[2]:w.dur} uses · ${w.dmg} damage</small></button>`:""}).join("")}</div></div>`;o.style.display="flex";
 itemCanvas("#wpick canvas",L.map(([id])=>id));o.querySelectorAll(".wpi").forEach(b=>b.onclick=()=>{o.style.display="none";wieldItem(+b.dataset.i);if(MENU)menuClose()})}
function atkMatch(A){return Math.abs(atkScale(A)-1)<.2}
if(PHONEUI){document.body.classList.add("phoneui");
 const mk=(id,html,cls)=>{const e=document.createElement("div");e.id=id;if(cls)e.className=cls;e.innerHTML=html;document.body.appendChild(e);return e};
 /* two sticks: walk (left) and view (right, 8 Dec 2026) */
 const stick=(id,set)=>{const st=mk(id,"<i></i>"),knob=st.firstChild;let sid=null,c0=null;
  const move=e=>{if(e.pointerId!==sid||!c0)return;let dx=(e.clientX-c0[0])/c0[2],dy=(e.clientY-c0[1])/c0[2];const d=Math.hypot(dx,dy);if(d>1){dx/=d;dy/=d}set({on:d>.15,x:dx,y:dy});knob.style.transform=`translate(${dx*c0[2]*.6}px,${dy*c0[2]*.6}px)`;if(typeof wake==="function")wake()};
  st.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();sid=e.pointerId;try{st.setPointerCapture(sid)}catch(_){}const r=st.getBoundingClientRect();c0=[r.left+r.width/2,r.top+r.height/2,r.width/2];move(e)});
  st.addEventListener("pointermove",move);for(const ev of["pointerup","pointercancel"])st.addEventListener(ev,e=>{if(e.pointerId!==sid)return;sid=null;set({on:false,x:0,y:0});knob.style.transform=""});st.reset=()=>{sid=null;set({on:false,x:0,y:0});knob.style.transform=""};return st};
 const st=stick("pstick",v=>{STICK=v;if(v.on&&typeof CAM!=="undefined")CAM.target=null}),lk=stick("plook",v=>{LOOKSTICK=v}),knob={style:{}};
 const bt=mk("pbtns",'<button class="btn pb" id="pAtk">Attack</button><button class="btn pb" id="pJmp">Jump</button><button class="btn pb" id="pUse">Use</button><button class="btn pb" id="pSpr">Sprint</button><button class="btn pb" id="pHp" title="Health: tap to heal"><b>100</b><small>heal</small></button><div id="pcond"><span class="cp">poison</span><span class="cb">burn</span></div>');
 const tap=(id,f)=>{const b=document.getElementById(id);b.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();f()})};
 {const ab=document.getElementById("pAtk"),HOLD=180,MOVE=14;let P=null;
  /* (8 Dec 2026) three ways to attack from the one button:
     tap: a strike. hold still: the nearest creature is targeted; a fixed circle sits on it and a golden circle shrinks
     toward it (and starts again); let go when the two match for a critical hit, otherwise a strike. move the thumb:
     the targeting goes away and the button is a stick: every swipe of 40 px is a blow, drawn as a golden slash across
     the creature in the swipe's direction (ATK, SLASHES; drawn in drawMob1). */
  ab.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();try{ab.setPointerCapture(e.pointerId)}catch(_){}P={id:e.pointerId,t0:now(),x0:e.clientX,y0:e.clientY,lx:e.clientX,ly:e.clientY,sl:0,mode:"tap"};
   P.timer=setTimeout(()=>{if(P&&P.mode==="tap"){if(!S.wield&&hasWeapons()){P.mode="pick";weaponPick();return}const m=mobOf(hallId);if(m&&m.hp>0){P.mode="hold";ATK={mode:"hold",t0:now(),m}}}},HOLD)});
  ab.addEventListener("pointermove",e=>{if(!P||e.pointerId!==P.id)return;const dx=e.clientX-P.lx,dy=e.clientY-P.ly;P.lx=e.clientX;P.ly=e.clientY;
   if(P.mode!=="swipe"&&Math.hypot(e.clientX-P.x0,e.clientY-P.y0)>MOVE){P.mode="swipe";ATK=null;clearTimeout(P.timer);P.sx=P.x0;P.sy=P.y0}
   if(P.mode==="swipe"){P.sl+=Math.hypot(dx,dy);if(P.sl>=40){const ang=Math.atan2(e.clientY-P.sy,e.clientX-P.sx);P.sl=0;P.sx=e.clientX;P.sy=e.clientY;const m=mobOf(hallId);if(m&&m.hp>0)SLASHES.push({t0:now(),ang,m});attack(true)}}});
  const end=fire=>{if(!P)return;const p=P;P=null;clearTimeout(p.timer);if(!fire){ATK=null;return}
   if(p.mode==="pick")return;if(p.mode==="tap")attack(true);
   else if(p.mode==="hold"){const ok=ATK&&atkMatch(ATK);ATK=null;if(ok){CRITNEXT=true;if(typeof SWING!=="undefined")SWING=null}attack(true);CRITNEXT=false}};
  ab.addEventListener("pointerup",e=>end(true));ab.addEventListener("pointercancel",()=>end(false))}tap("pJmp",()=>jump());tap("pUse",()=>padKey("e"));tap("pHp",()=>quickHeal()); /* (8 Dec 2026) health is the fourth button round Attack: its ring empties as health falls; tap to heal */
 const sp=document.getElementById("pSpr");sp.addEventListener("pointerdown",e=>{e.preventDefault();SPRINT=true;sp.classList.add("on")});for(const ev of["pointerup","pointercancel","pointerleave"])sp.addEventListener(ev,()=>{SPRINT=false;sp.classList.remove("on")});
 const tr=mk("ptray",'<button class="btn" id="pHand" title="In hand"></button>');
 tap("pHand",()=>menuOpen("clothes"));const cd=document.getElementById("pcond"),hpb=document.getElementById("pHp");
 setInterval(()=>{const play=scene==="hall"&&!MENU&&!(typeof BOOK!=="undefined"&&BOOK)&&!(typeof HAN!=="undefined"&&HAN)&&document.getElementById("bag").style.display!=="block";document.body.classList.toggle("pplay",play);
  if(!play&&(STICK.on||LOOKSTICK.on)){st.reset();lk.reset()}
  const T=now(),E=typeof ELEM!=="undefined"?ELEM:{};cd.querySelector(".cp").style.display=E.poison>T?"":"none";cd.querySelector(".cb").style.display=E.fire>T?"":"none";
  {const hp=Math.round(EN.health.hp(S)),mx=EN.health.MAX,f=Math.max(0,Math.min(1,hp/mx)),c=f>.5?"#5fb35f":f>.25?"#e3b04b":"#e0402a";hpb.firstChild.textContent=hp;hpb.style.background=`radial-gradient(circle,rgba(20,14,8,.85) 58%,transparent 60%),conic-gradient(${c} ${f*360}deg,rgba(255,255,255,.12) 0)`}
  const h=document.getElementById("pHand");if(h){const w=S.wield&&itemById(S.wield.id);h.textContent=w?w.name.split(" ").slice(-1)[0]:"fists"}},200)}

/* (8 Dec 2026) if the phone's browser has zoomed the page anyway (a double tap, a turn of the phone), put it back to 1:
   briefly tightening the viewport tag resets Safari's zoom. Done on turning, and after a chest choice closes. */
function unzoom(){const vv=window.visualViewport;if(!vv||Math.abs(vv.scale-1)<.01)return;const m=document.querySelector('meta[name="viewport"]');if(!m)return;const c=m.content;m.content=c.replace(/,?\s*maximum-scale=[^,]*/,"")+", maximum-scale=1.0001, user-scalable=no";setTimeout(()=>{m.content=c;if(typeof resize==="function")resize()},120)}
addEventListener("orientationchange",()=>setTimeout(unzoom,250));if(window.visualViewport)visualViewport.addEventListener("resize",()=>{if(Math.abs(visualViewport.scale-1)>.01&&!document.querySelector(".lockside"))setTimeout(unzoom,600)});
