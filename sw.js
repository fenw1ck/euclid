/* sw.js: the offline copy (1 Dec 2026). Installed as an app (Add to Home Screen), the game opens from this copy, so it
   starts at once and works with no connection. The copy is named after the build stamp: a new build (README rule 7
   changes the stamp here too) makes a fresh copy in the background, and the next launch uses it. */
const V="eg-20261209q";
const FILES=[
  "./","index.html","game.html","figure.js","figure.css","app.webmanifest",
  "icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png",
  "proofs.js",
  "items.csv",
  "thumbvb.js",
  "fonts/josefin-sans-600.woff2",
  "statues.js",
  "thumbs.js",
  "plants.js",
  "world.js",
  "core.js",
  "tools.js",
  "vines.js",
  "furniture.js",
  "floors.js",
  "bedroom.js",
  "containers.js",
  "items.js",
  "creatures.js",
  "kitchen.js",
  "traps.js",
  "engine.js",
  "game/base.js",
  "game/audio.js",
  "game/draw.js",
  "game/intro.js",
  "game/locks.js",
  "game/halls.js",
  "game/map.js",
  "game/rooms.js",
  "game/systems.js","game/pegs.js","game/knight.js","game/hanoi.js","game/maths.js","game/observatory.js","euclid-deps.js","game/achieve.js",
  "game/ui.js","game/bugreport.js",
];
/* fill the copy one file at a time, so one file that fails (a weak signal) does not throw the whole copy away; tell(done,
   total,bytes) reports progress to Settings → Offline */
async function fill(tell){const c=await caches.open(V);let done=0,bytes=0,bad=0;
 for(const u of FILES){try{const r=await fetch(new Request(u,{cache:"reload"}));if(!r.ok)throw 0;bytes+=(await r.clone().arrayBuffer()).byteLength;await c.put(u,r)}catch(e){bad++}done++;if(tell)tell(done,FILES.length,bytes,bad)}return{done,bad,bytes}}
async function status(){const c=await caches.open(V);let have=0,bytes=0;for(const u of FILES){const r=await c.match(u,{ignoreSearch:true});if(r){have++;bytes+=(await r.clone().arrayBuffer()).byteLength}}return{have,total:FILES.length,bytes}}
self.addEventListener("install",e=>{e.waitUntil(fill().then(()=>self.skipWaiting()))});
/* Settings → Offline asks: {cmd:"status"} → how much of this build is on the device; {cmd:"fill"} → download it all now,
   with {cmd:"progress"} messages as it goes and {cmd:"filled"} at the end */
self.addEventListener("message",e=>{const port=e.ports[0],m=e.data||{};if(!port)return;
 if(m.cmd==="status")status().then(r=>port.postMessage({cmd:"status",...r}));
 else if(m.cmd==="fill")e.waitUntil(fill((done,total,bytes,bad)=>port.postMessage({cmd:"progress",done,total,bytes,bad})).then(r=>port.postMessage({cmd:"filled",...r})))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* the network first, so a new build shows at once while you are testing on the phone; the copy when the network fails or
   takes over 3 s (offline, a weak signal). Every file fetched refreshes the copy. The ?v= stamps are ignored in the copy. */
/* (2 Dec 2026) the page and unstamped files are fetched with cache "no-cache": the browser asks the server whether its
   own stored copy is still current, so a new build is never hidden behind the browser's ten-minute cache */
/* a file asked for with the build stamp (game.js?v=<build>) is the same bytes for that build, so it comes straight from
   the copy when it is there: the game starts at once, with no wait on the network (1 Dec 2026). The page itself and
   anything without a stamp still go to the network first, so a new build is seen at once. */
const STAMP=V.slice(3);
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(V);const u=new URL(r.url);
  if(u.searchParams.get("v")===STAMP){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit}
  try{const res=await Promise.race([fetch(r,{cache:"no-cache"}),new Promise((_,no)=>setTimeout(()=>no(new Error("slow")),3000))]);if(res.ok&&res.type==="basic")c.put(r,res.clone()).catch(()=>{});return res}
  catch(err){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;if(r.mode==="navigate"){const g=await c.match("game.html");if(g)return g}return Response.error()}})())});
