/* sw.js: the offline copy (1 Dec 2026). Installed as an app (Add to Home Screen), the game opens from this copy, so it
   starts at once and works with no connection. The copy is named after the build stamp: a new build (README rule 7
   changes the stamp here too) makes a fresh copy in the background, and the next launch uses it. */
const V="eg-20261201l";
const FILES=[
  "./","index.html","game.html","figure.js","figure.css","app.webmanifest",
  "icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/apple-touch-icon.png",
  "proofs.js",
  "thumbs.js",
  "plants.js",
  "world.js",
  "core.js",
  "tools.js",
  "vines.js",
  "garden.js",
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
  "game/systems.js",
  "game/ui.js",
];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(u=>new Request(u,{cache:"reload"})))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* the network first, so a new build shows at once while you are testing on the phone; the copy when the network fails or
   takes over 3 s (offline, a weak signal). Every file fetched refreshes the copy. The ?v= stamps are ignored in the copy. */
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(V);
  try{const res=await Promise.race([fetch(r),new Promise((_,no)=>setTimeout(()=>no(new Error("slow")),3000))]);if(res.ok&&res.type==="basic")c.put(r,res.clone()).catch(()=>{});return res}
  catch(err){const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;if(r.mode==="navigate"){const g=await c.match("game.html");if(g)return g}return Response.error()}})())});
