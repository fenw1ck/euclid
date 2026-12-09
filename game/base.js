/* game/base.js: setup, the building plan (world.js), the save, the relationship map, treasure.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* the build stamp (27 Nov 2026): every script above is loaded as name.js?v=BUILD, so after a deploy the browser never mixes
   cached old files with new ones (GitHub Pages lets browsers keep files for 10 minutes). Change it whenever any .js file changes. */
if(window.ENGINE&&!ENGINE.keys.MAP.heal){ENGINE.keys.MAP.heal=["q"];ENGINE.keys.LABEL.heal="Heal (the weakest healing thing first)"}if(window.ENGINE&&!ENGINE.keys.MAP.dodge){ENGINE.keys.MAP.dodge=["x"];ENGINE.keys.LABEL.dodge="Dodge a creature's blow"}
const BUILD="20261209k";if(document.fonts&&document.fonts.load)document.fonts.load("600 20px 'Josefin Sans'").catch(()=>{}); /* titles drawn on canvas need the font loaded first */
/* ============================================================
   Elemental Geometry: the game. Phase 1.
   Title, opening scene, front doors, the Proposition 1 lock,
   the first hall, ten songs with a volume control.
   Everything is drawn in code: no image or sound files.
   ============================================================ */
const cv=document.getElementById("c");let ctx=cv.getContext("2d");
let W=0,H=0,DPR=1,RESCAP=2;
/* the canvas is sized to the visible window in CSS pixels as well. On an iPhone, 100vh is taller than what shows, which
   stretched the picture (the plate looked squashed) and set the proof over it off its place. */
/* RESCAP (1 Dec 2026): the most canvas pixels per CSS pixel, 2 by default. A slow phone steps it down to 1.5, then 1
   (automatic quality, second step, in slowWatch), or the player picks it under Settings → Speed → Sharpness. */
function resize(){DPR=Math.min(RESCAP,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);cv.style.width=W+"px";cv.style.height=H+"px"}
addEventListener("resize",resize);if(window.visualViewport)visualViewport.addEventListener("resize",()=>{if(innerWidth!==W||innerHeight!==H)resize()});addEventListener("orientationchange",()=>setTimeout(resize,250));resize();
const now=()=>performance.now();
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,seg=(t,a,b)=>clamp((t-a)/(b-a));
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---------- the building: one fixed plan for every player (world.js, made by tools/make-world.py) ----------
   WORLD.rooms: the 48 lock rooms (ids 1-48) and the connecting rooms that hold no lock (ids 100 and up: corridors,
   and junctions that are greenhouses with a garden of fixed size). WORLD.ways: the doorways between rooms.
   Everything else about a room (its size, plants, items, traps, creature) is grown from its number, so it is the
   same on every visit and for every player. */
const WR=n=>WORLD.rooms[n],isConn=n=>n>=100,isGreen=n=>!!WR(n)&&WR(n).kind==="greenhouse";
/* world.js v2 (27 Nov 2026): the house comes first and the locks are put in its rooms. Every way (doorway) is listed with
   the cell it leaves from and the way it faces (WORLD.doors["a>b"]); 0 is outside, beyond the front doors of rooms 1 and 4. */
const WNB={};for(const[a,b]of WORLD.ways){(WNB[a]=WNB[a]||[]).push(b);(WNB[b]=WNB[b]||[]).push(a)}
/* the doors in a room, in a steady order: lock rooms first, then the ways on, then the way out (0) */
const worldDoors=n=>(WNB[n]||[]).slice().sort((a,b)=>((a===0)-(b===0))||(isConn(a)-isConn(b))||a-b);
/* the locks in a room's walls (a connecting room can hold several), and the room whose wall holds lock n */
const hostsOf=n=>(WR(n)&&WR(n).hosts)||[],hostOf=n=>(WR(n)&&WR(n).host!=null)?WR(n).host:null;
/* how deep in the book a room is: a lock room is its own number; a connecting room takes the earliest lock in its walls,
   or, with none, the book's place where the house was growing when it was built */
const lvl=n=>n<100?n:(WR(n)&&WR(n).lvl)||1;
/* the rooms you can walk to now: in through a solved front door (1 or 4), then through connecting rooms and solved lock rooms */
function reachable(){const seen=new Set([1].filter(n=>solved(n))),q=[...seen];while(q.length){const n=q.pop();for(const m of WNB[n]||[])if(m&&!seen.has(m)&&(isConn(m)||solved(m))){seen.add(m);q.push(m)}}return seen}
/* house v3 (2 Dec 2026): a prime lock opens no room, only an alcove for its statue; rooms are shown by the order you
   reach them (WR(n).no), not by the lock that opens them */
const statueDoor=n=>!!(WR(n)&&WR(n).statue),roomNo=n=>(WR(n)&&WR(n).no)||n;

/* ---------- save ---------- */
/* saved games (2 Dec 2026): five slots, each its own playthrough. Slot 1 is the old save; the slot in use is kept in
   elemGeoSlots. Switching saves this one and reloads the page into the other. */
const SLOTS_KEY="elemGeoSlots",NSLOTS=5,slotKey=k=>k===1?"elemGeoGame1":"elemGeoGame1-s"+k;
let SLOT=1;try{SLOT=Math.min(NSLOTS,Math.max(1,+(JSON.parse(localStorage.getItem(SLOTS_KEY)||"{}").cur||1)))}catch(e){}
const SAVE_KEY=slotKey(SLOT);
function slotInfo(k){try{const o=JSON.parse(localStorage.getItem(slotKey(k))||"null");if(!o||!(o.solved||[]).length&&!o.seenIntro)return null;return{mode:o.mode,n:(o.solved||[]).filter(x=>x>=1&&x<=48).length,at:o.savedAt||0}}catch(e){return null}}
function useSlot(k){try{save()}catch(e){}try{localStorage.setItem(SLOTS_KEY,JSON.stringify({cur:k}))}catch(e){}location.reload()}
const S={solved:[],vol:.6,muted:false,track:0,seenIntro:false,coins:0,inv:[],ax:0,vd:{}};
try{Object.assign(S,JSON.parse(localStorage.getItem(SAVE_KEY)||"{}"))}catch(e){}
if(S.res>=1&&S.res<2){RESCAP=S.res;resize()}
let SAVEFAIL=0;function save(){try{whereAmI()}catch(e){}S.savedAt=Date.now();try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));SAVEFAIL=0}catch(e){if(!SAVEFAIL++&&typeof toast==="function")toast("Your game could not be saved: this device's storage for the game is full.")}}
/* (2 Dec 2026) also save every 15 s while in a room or a lock, so Continue brings you back to where you stopped even if the phone closes the app without warning */
setInterval(()=>{if(typeof scene!=="undefined"&&(scene==="hall"||scene==="lock"))save()},15000);
/* where you are, for Continue (27 Nov 2026): the room, the wall you face and where you stand. Inventory and health
   are in S already. In a lock, the greenhouse or the shop you are still "in" the room they open from. */
function whereAmI(){if(typeof scene==="undefined")return;if(scene==="doors"){S.at=null;return}if(!["hall","lock"].includes(scene)||!hallId||!RV[hallId])return;
 const cam=scene==="hall"?CAM:(S.at&&S.at.id===hallId?S.at:{x:0,z:Math.min(1.2,Math.max(0,roomGeo(hallId).RL-1.6))});
 S.at={id:hallId,F:RV[hallId].F,x:+cam.x.toFixed(2),z:+cam.z.toFixed(2),stack:hallStack.slice(-12)}}
const solved=i=>S.solved.includes(i);
/* two ways to play (27 Nov 2026), chosen with New game and changed any time in Settings:
   Scholar: only the locks and the rooms between them. No vines, traps, health, cooking, harvest, items or creatures,
   no Euler walk, no lock timers; tap a lock you can open (or have solved) on the map to go straight there.
   Dungeon Crawler: everything (the game as it was). Saves from before the choice play as Dungeon Crawler. */
if(S.mode!=="scholar"&&S.mode!=="crawler")S.mode="crawler";
const scholar=()=>S.mode==="scholar";

/* ---------- the relationship map (Joyce's lists, as on the site) ---------- */
const USES={1:[],2:[1],3:[2],4:[],5:[3,4],6:[3,4],7:[5],8:[7],9:[1,3,8],10:[1,4,9],11:[1,3,8],12:[8,10],13:[11],14:[13],15:[13],16:[3,4,10,15],17:[13,16],18:[3,5,16],19:[5,18],20:[3,5,19],21:[16,20],22:[3,20],23:[8,22],24:[3,4,5,19,23],25:[4,24],26:[3,4,16],27:[16],28:[13,15,27],29:[13,15],30:[27,29],31:[23,27],32:[13,29,31],33:[4,27,29],34:[4,26,29],35:[4,29,34],36:[33,34,35],37:[31,34,35],38:[31,34,36],39:[31,37],40:[31,38],41:[34,37],42:[10,23,31,38,41],43:[34],44:[15,29,31,42,43],45:[14,29,30,33,34,42,44],46:[3,11,29,31,34],47:[4,14,31,41,46],48:[3,8,11,47]};
const IDS=Object.keys(USES).map(Number);
const KIDS={};IDS.forEach(i=>KIDS[i]=IDS.filter(j=>USES[j].includes(i)));
const DEP={};const depth=i=>DEP[i]||(DEP[i]=1+Math.max(0,...USES[i].map(depth)));
/* a door is open (its proposition is solved), amber (every proposition it needs is solved), or covered */
/* 48, the last room, opens only once every other proof is solved */
const doorState=i=>i===0||i>=100?"open":solved(i)?"open":(i===48?IDS.every(j=>j===48||solved(j)):USES[i].every(solved))?"amber":"covered";
const MAP=(()=>{const cols={};IDS.forEach(i=>(cols[depth(i)]=cols[depth(i)]||[]).push(i));const mx=Math.max(...Object.keys(cols).map(Number)),rows=Math.max(...Object.values(cols).map(c=>c.length)),Wd=Math.max(640,mx*60+70),Hd=Math.max(420,rows*36+70),pos={};
for(const d in cols)cols[d].forEach((id,k)=>pos[id]=[38+(d-1)*60-Wd/2,30+(k+.5)*(Hd-60)/cols[d].length-Hd/2]);
const edges=[];IDS.forEach(p=>USES[p].forEach(u=>edges.push([u,p,depth(p)])));edges.sort((a,b)=>a[2]-b[2]);return{pos,edges,Wd,Hd}})();
/* greenhouses join rooms that sit next to each other in one column of the map, so you can cross between branches */
const GH={};IDS.forEach(i=>GH[i]=[]);{const cols={};IDS.forEach(i=>{const x=MAP.pos[i][0];(cols[x]=cols[x]||[]).push(i)});for(const x in cols){const c=cols[x].sort((a,b)=>MAP.pos[a][1]-MAP.pos[b][1]);for(let j=0;j+1<c.length;j++){GH[c[j]].push(c[j+1]);GH[c[j+1]].push(c[j])}}}
/* bridge greenhouses: when a proof that this hall opens still needs one from another branch,
   a greenhouse leads straight to the nearest lock you can open on the way to it */
function needFront(q,seen=new Set()){if(seen.has(q)||solved(q))return[];seen.add(q);if(USES[q].every(solved))return[q];return USES[q].flatMap(u=>needFront(u,seen))}
/* only from the farthest solved room of a branch: one whose own next rooms are all still unsolved */
function bridges(n){if(!solved(n)||KIDS[n].some(solved))return[];const out=new Set();for(const k of KIDS[n]){if(solved(k)||USES[k].every(u=>u===n||solved(u)))continue;for(const u of USES[k])if(u!==n&&!solved(u))needFront(u).forEach(x=>out.add(x))}return[...out].filter(x=>x!==n&&!KIDS[n].includes(x)&&hasLock(x))}
/* greenhouse plants: each greenhouse gets its own few plants from the Planting Guide's list, picked from its number, so they never change */
const GPICK=(()=>{const L=(window.PLANTS&&PLANTS.list)||[],m={};return id=>{if(!L.length)return[];if(!m[id]){const R=rng(id*389+11),n=3+Math.floor(R()*2),a=[];while(a.length<n){const p=L[Math.floor(R()*L.length)];if(!a.includes(p))a.push(p)}m[id]=a}return m[id]}})();
const SKY=(()=>{const r=rng(7),a=[];for(let k=0;k<900;k++)a.push([(r()-.5)*MAP.Wd*2.4,(r()-.5)*MAP.Hd*2.4,r()*1.3+.4,r()*6.28,.25+r()*.75]);return a})();

/* ---------- treasure (used from phase 3 on; see the design doc) ---------- */
const ITEMS=[
{id:"scroll-circles",kind:"scroll",name:"Scroll of Circles",price:15,desc:"Light runs ahead of your hand through any lock built from circles (Props 1–3, 22)."},
{id:"scroll-lines",kind:"scroll",name:"Scroll of the Straightedge",price:15,desc:"Shows each cut and join before you make it, for the line locks (Props 9–12)."},
{id:"scroll-angles",kind:"scroll",name:"Scroll of Angles",price:20,desc:"Guides the hand through the angle locks (Props 13–26)."},
{id:"scroll-parallels",kind:"scroll",name:"Scroll of Parallels",price:25,desc:"Traces the lines that never meet (Props 27–34)."},
{id:"scroll-areas",kind:"scroll",name:"Scroll of Equal Areas",price:30,desc:"Shows which shape slides onto which (Props 35–45)."},
{id:"scroll-squares",kind:"scroll",name:"Scroll of Squares",price:40,desc:"The last three locks, step by glowing step (Props 46–48)."},
{id:"necklace-lapis",kind:"necklace",fire:1,name:"Lapis Pendant",price:12,desc:"A blue stone cut as a perfect hexagon on a braided cord."},
{id:"necklace-fire-weak",kind:"necklace",name:"Ember Charm",price:15,fire:.3,desc:"One lick of flame on a bronze chain. Worn, it takes 30% of the harm from fire."},
{id:"necklace-fire-strong",kind:"necklace",name:"Twin Flame Pendant",price:35,fire:.6,desc:"Two licks of flame on a silver chain. Worn, it takes 60% of the harm from fire."},
{id:"necklace-fire-powerful",kind:"necklace",name:"Triple Flame Amulet",price:80,fire:.98,desc:"Three licks of flame on a gold chain. Worn, fire barely touches you: 98% of its harm is turned aside."},
{id:"necklace-poison-weak",kind:"necklace",name:"Antidote Drop",price:15,poison:.3,desc:"A green drop marked with a skull and crossbones. Worn, it takes 30% of the harm from poison."},
{id:"necklace-poison-strong",kind:"necklace",name:"Heart of Antidote",price:35,poison:.6,desc:"Two green drops that make a heart. Worn, it takes 60% of the harm from poison."},
{id:"necklace-poison-powerful",kind:"necklace",name:"Tulip of Antidote",price:80,poison:.98,desc:"Three green drops that make a tulip. Worn, poison barely touches you: 98% of its harm is turned aside."},
{id:"necklace-heal-gentle",kind:"necklace",name:"Gentle Caduceus",price:20,regen:1,desc:"A bronze caduceus. Worn, it heals you 1 health a minute."},
{id:"necklace-heal-effective",kind:"necklace",name:"Effective Caduceus",price:45,regen:3,desc:"A silver caduceus. Worn, it heals you 3 health a minute."},
{id:"necklace-heal-reckless",kind:"necklace",name:"Reckless Caduceus",price:90,regen:10,desc:"A gold caduceus with full wings. Worn, it heals you 10 health a minute."},
{id:"necklace-gold",kind:"necklace",name:"Golden Ratio Torc",price:30,desc:"A neck ring whose spirals grow by the same proportion every turn."},
{id:"boots-sandals",kind:"boots",name:"Scholar's Sandals",price:8,speed:1.25,find:1,desc:"Strapped sandals, worn smooth by a thousand walks between the columns. Walk a quarter faster."},
{id:"boots-wayfarer",kind:"boots",name:"Wayfarer's Boots",price:30,speed:1.5,find:2,desc:"Laced hunting boots with a long tongue. Walk half again as fast."},
{id:"boots-winged",kind:"boots",name:"Winged Sandals",price:70,speed:1.8,find:3,desc:"Gold straps with small wings at the ankle, like Hermes'. Walk nearly twice as fast."},
{id:"boots-greaves",kind:"boots",name:"Greaves of the Long Stair",price:22,desc:"Bronze shin guards etched with a staircase of squares."},
{id:"cape-indigo",kind:"cape",name:"Indigo Night Cape",price:14,desc:"Dyed the colour of the sky before the stars were joined."},
{id:"cape-constellation",kind:"cape",name:"Constellation Cloak",price:35,desc:"Its stitching maps the 48 stars and every line between them."},
{id:"gloves-linen",kind:"gloves",name:"Linen Drafting Gloves",price:6,desc:"Keep the chalk off your fingers and the fingers off the chalk."},
{id:"gloves-gilded",kind:"gloves",name:"Gilded Gauntlets",price:28,desc:"The fingertips glow faintly gold, as if they remember every figure."},
{id:"shirt-chiton",kind:"shirt",name:"Linen Chiton",price:8,desc:"A plain linen tunic with a blue border."},
{id:"pants-wool",kind:"pants",name:"Wool Trousers",price:8,desc:"Warm, scratchy and good for long corridors."},
{id:"soil",kind:"soil",name:"Sack of Soil",price:3,desc:"Garden loam. Pour it on a growing potato to earth it up: each time (up to three) gives two more potatoes at harvest. One use."},
{id:"potion-weak",kind:"potion",name:"Weed Killer (weak)",price:6,cut:.4,desc:"Pale green. Pour it on a door's vines to wither four tenths of them. Kills any plant it touches. One use."},
{id:"potion-strong",kind:"potion",name:"Weed Killer (strong)",price:14,cut:.7,desc:"Green. Pour it on a door's vines to wither seven tenths of them. Kills any plant it touches. One use."},
{id:"potion-ghost",kind:"potion",name:"Ghost Draught",price:20,ghost:60,desc:"Pale blue and cold. Drink it, and for an hour of game time every trap passes through you as if you weren't there. One use."},
{id:"shield-bronze",kind:"shield",name:"Bronze Shield",price:25,hits:3,desc:"A round hoplite shield. Kept in your bag, it takes a trap's blow for you: three blows, then it splits."},
{id:"potion-strongest",kind:"potion",name:"Weed Killer (strongest)",price:28,cut:1,desc:"Deep green, and it glows. Withers every vine on a door. Kills any plant it touches. One use."},
{id:"health-minor",kind:"potion",name:"Health Potion",price:10,heal:25,desc:"Rose-pink, stoppered with a bronze caduceus. Drink it for +25 health. One use."},
{id:"health-greater",kind:"potion",name:"Greater Health Potion",price:22,heal:50,desc:"Red, stoppered with a silver caduceus. Drink it for +50 health. One use."},
{id:"health-supreme",kind:"potion",name:"Supreme Health Potion",price:45,heal:100,desc:"Deep crimson and glowing, stoppered with a gold caduceus. Drink it to be fully healed. One use."},
{id:"backpack-rucksack",kind:"pack",name:"Rucksack",price:40,slots:24,desc:"Red canvas with a front pocket and side pockets. Your bag holds 24 things. Your old bag's contents move in."},
{id:"backpack-expedition",kind:"pack",name:"Expedition Pack",price:90,slots:32,desc:"Blue canvas on a frame, a bedroll on top. Your bag holds 32 things."},
{id:"crown-laurel",kind:"crown",name:"Laurel Wreath",price:10,desc:"Given to those who prove what others only suspect."},
{id:"crown-elements",kind:"crown",name:"Crown of the Elements",price:60,desc:"Five points for five postulates. Found only in the deepest halls."},
{id:"chalice",kind:"treasure",name:"Silver Chalice",price:16,desc:"Its rim is a perfect circle; its stem, a perfect line."},
{id:"astrolabe",kind:"treasure",name:"Brass Astrolabe",price:34,desc:"Turn the rings and the stars line up, much as they did at the gate."},
{id:"compass",kind:"treasure",name:"Iron Compass",price:20,desc:"A drawing compass that collapses when lifted, just as Euclid's did."},
{id:"straightedge",kind:"treasure",name:"Ebony Straightedge",price:20,desc:"No markings at all. It can join, but it cannot measure."},
{id:"lyre",kind:"treasure",name:"Tortoiseshell Lyre",price:26,desc:"Its strings are tuned in whole-number ratios."},
{id:"tile",kind:"treasure",name:"Mosaic Tile",price:5,desc:"A single blue triangle from a floor long since buried."},
{id:"amphora",kind:"treasure",name:"Painted Amphora",price:14,desc:"Black figures walk around it, forever drawing circles."},
{id:"lamp",kind:"treasure",name:"Bronze Oil Lamp",price:9,desc:"Still holds a little oil. It smells of old libraries."},
{id:"ring",kind:"treasure",name:"Signet Ring",price:24,desc:"The seal is a triangle inside a circle inside a square."},
{id:"map",kind:"treasure",name:"Papyrus Map",price:18,use:1,desc:"A plan of the halls, though some corridors are drawn where none exist yet. Use it to see the creatures, the unopened chests and the way to the nearest shop."},
{id:"bust",kind:"treasure",name:"Marble Bust Fragment",price:30,desc:"A bearded face, chipped at the nose. Possibly a geometer."},
{id:"hourglass",kind:"treasure",name:"Glass Hourglass",price:22,desc:"The sand falls in a perfect cone, every time."},
{id:"bronze-ax",kind:"tool",name:"Bronze Ax",price:0,desc:"Cuts back the vines on a door you may open, in ten strikes. Found by the front doors; never sold."},
{id:"iron-ax",kind:"tool",name:"Iron Ax",price:30,desc:"A forged iron head on hickory: six strikes."},
{id:"starmetal-ax",kind:"tool",name:"Starmetal Ax",price:60,desc:"Forged from a fallen star: three strikes."}];
/* item tiers (27 Nov 2026): the weak, middling and strong versions of the same thing are found (and sold) only in
   rooms of a band of propositions. Low 1–30, medium 20–40, strong 30–48 (the bands overlap so a step up comes
   gradually). Rooms use lvl(n), the proposition number of the room. Untiered items (clothes, treasure, scrolls) go anywhere. */
const TIERS={low:[1,30],mid:[20,40],high:[30,48]};
const ITEMTIER={"potion-weak":"low","health-minor":"low","necklace-fire-weak":"low","necklace-poison-weak":"low","necklace-heal-gentle":"low","shield-bronze":"low",
 "potion-strong":"mid","potion-ghost":"mid","health-greater":"mid","necklace-fire-strong":"mid","necklace-poison-strong":"mid","necklace-heal-effective":"mid","iron-ax":"mid",
 "potion-strongest":"high","health-supreme":"high","necklace-fire-powerful":"high","necklace-poison-powerful":"high","necklace-heal-reckless":"high","starmetal-ax":"high","crown-elements":"high"};
for(const it of ITEMS)if(ITEMTIER[it.id])it.tier=ITEMTIER[it.id];
/* items.csv (2 Dec 2026) is the source for every item: name, kind, description, attributes, where it is found, prices.
   The list above is only the fallback (opened from a file, or offline before the first download). The table is read
   after the page loads: rows of the kinds in ITEMS replace or add to ITEMS; other rows (food, flowers, weapons, fuel,
   the chest) are kept in ITEMCSV and laid over what the code makes for them (itemById). See tools/make-items.py. */
const ITEMCSV={};
function csvRows(t){const out=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;row.push(f);f="";if(row.length>1||row[0])out.push(row);row=[]}else f+=c}if(f||row.length){row.push(f);out.push(row)}return out}
function applyItemsCSV(t){const R=csvRows(t);if(R.length<2)return;const H=R[0].map(h=>h.trim().toLowerCase()),col=k=>H.indexOf(k),num=v=>v===""||v==null?undefined:isNaN(+v)?v:+v;
 const KEEP=new Set(ITEMS.map(i=>i.kind));
 for(const r of R.slice(1)){const g=k=>{const j=col(k);return j<0?"":(r[j]||"").trim()};const id=g("id");if(!id)continue;
  const o={id,name:g("name"),kind:g("kind"),desc:g("description"),price:num(g("buy price"))||0};const sp=num(g("sale price"));if(sp!=null)o.sell=sp;
  for(const kv of g("attributes").split(";")){const m=kv.split("=");if(m.length===2&&m[0].trim())o[m[0].trim()]=num(m[1].trim())}
  if(g("ingredient")==="yes")o.ingredient=1;const lv=g("levels").toLowerCase(),tr=/^(low|mid|high)\b/.exec(lv);const on=/^only\s+([\d,\s]+)/.exec(lv),rg=/(\d+)\s*[-–]\s*(\d+)/.exec(lv);if(on)o.only=on[1].split(",").map(x=>+x).filter(Boolean);else if(rg&&!tr)o.lv=[+rg[1],+rg[2]];
  const rm=g("rooms");if(typeof ITEMROOMS!=="undefined"){if(rm){ITEMROOMS[id]={};for(const kv of rm.split(";")){const m=kv.split("=");if(m.length===2)ITEMROOMS[id][m[0].trim()]=+m[1]}}else delete ITEMROOMS[id]}
  if(KEEP.has(o.kind)){if(tr)o.tier=tr[1];const k=ITEMS.findIndex(x=>x.id===id);if(k>=0)ITEMS[k]=o;else ITEMS.push(o)}
  else{delete o.id;if(!o.name)delete o.name;if(!o.desc)delete o.desc;if(o.kind==="weapon"){delete o.price;delete o.sell;delete o.dmg;delete o.reach;delete o.dur}ITEMCSV[id]=o}}}
const sellOf=it=>it&&it.sell!=null?it.sell:Math.floor(((it&&it.price)||0)/2);
if(location.protocol!=="file:")fetch("items.csv?v="+BUILD).then(r=>r.ok?r.text():"").then(t=>{if(!t)return;const go=()=>{try{applyItemsCSV(t);if(typeof wornMaxSync==="function")wornMaxSync()}catch(e){console.warn("items.csv",e)}};document.readyState==="complete"?go():addEventListener("load",go)}).catch(()=>{});

/* where an item can turn up (2 Dec 2026): items.csv "levels" gives a band (low/mid/high), a range of rooms ("5-48"),
   or fixed rooms ("only 9, 26, 40": one each, never at random) */
const tierOK=(it,n)=>{if(!it)return true;if(it.only)return false;if(it.lv)return n>=it.lv[0]&&n<=it.lv[1];if(!it.tier)return true;const[a,b]=TIERS[it.tier];return n>=a&&n<=b};
/* coins in a chest: 1–20, weighted by the proposition number n (1–48). n=1 gives mostly 1–2; n=47 mostly 18–20. */
function coinRoll(n,r=Math.random){const m=1+19*(clamp(n,1,48)-1)/47,sd=1.6,w=[];let tot=0;for(let k=1;k<=20;k++){const x=Math.exp(-((k-m)**2)/(2*sd*sd));w.push(x);tot+=x}let u=r()*tot;for(let k=1;k<=20;k++){u-=w[k-1];if(u<=0)return k}return 20}

