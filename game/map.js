/* game/map.js: the map, room views, the marker.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- the map: every proposition as a star; tap one you can reach ---------- */
let mapPrev="doors",mapHits=[];
/* ---------- the map: a house plan of the fixed building (25 Nov 2026, on the fixed plan 26 Nov 2026) ----------
   The building (world.js) drawn as a floor plan: every cell of every room has ink walls except where it opens into the
   next cell of the same room or through a doorway; floors by room type (stone corridors, wooden libraries and
   bedrooms, tiled kitchens, glass greenhouses); lock rooms you have not opened are pencil outlines. drawPlan() draws it
   for any view, so the full map (M) and the corner minimap share it. The still parts are drawn once and kept (MAPC,
   MINIC); only the glows, the shop path and "you are here" are drawn each frame. The Papyrus Map's Use button turns on
   REVEAL: creatures, unopened chests and the way to the nearest shop. Today's walked doorways show as gold dots and
   rooms whose doorway trap is set as red dashes (the Euler puzzle, section 3e). */
const PLANLOOK={corridor:{floor:"stone"},library:{floor:"wood"},bedroom:{floor:"wood2"},kitchen:{floor:"tile"},greenhouse:{floor:"grass"},unknown:{floor:"paper"}};
const PLANPAT={};
function planPattern(kind){if(PLANPAT[kind])return PLANPAT[kind];const c=document.createElement("canvas"),z=c.width=c.height=24,g=c.getContext("2d");
 if(kind==="stone"){g.fillStyle="#cfc6b4";g.fillRect(0,0,z,z);g.strokeStyle="rgba(90,75,55,.45)";g.lineWidth=1;g.strokeRect(.5,.5,12,12);g.strokeRect(12.5,.5,11,12);g.strokeRect(.5,12.5,7,11);g.strokeRect(7.5,12.5,16,11)}
 else if(kind==="wood"||kind==="wood2"){g.fillStyle=kind==="wood"?"#b98a5a":"#c9a06e";g.fillRect(0,0,z,z);g.strokeStyle="rgba(80,50,25,.45)";for(let y=0;y<z;y+=6){g.beginPath();g.moveTo(0,y+.5);g.lineTo(z,y+.5);g.stroke();g.beginPath();const x=(y*7)%z;g.moveTo(x+.5,y);g.lineTo(x+.5,y+6);g.stroke()}}
 else if(kind==="tile"){for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=(x+y)%2?"#e8e2d2":"#7a8a8a";g.fillRect(x*6,y*6,6,6)}}
 else if(kind==="grass"){g.fillStyle="#9cb87a";g.fillRect(0,0,z,z);g.strokeStyle="rgba(60,90,40,.5)";for(let i=0;i<7;i++){const x=(i*9)%z,y=(i*13)%z;g.beginPath();g.moveTo(x,y+4);g.lineTo(x+1,y);g.stroke()}g.strokeStyle="rgba(230,250,240,.55)";g.beginPath();g.moveTo(12.5,0);g.lineTo(12.5,z);g.stroke()}
 else{g.fillStyle="#efe5cf";g.fillRect(0,0,z,z);g.strokeStyle="rgba(120,100,70,.18)";for(let i=-z;i<z;i+=5){g.beginPath();g.moveTo(i,z);g.lineTo(i+z,0);g.stroke()}}
 return PLANPAT[kind]=ctx.createPattern(c,"repeat")}
let REVEAL=false,MAPC=null,MINIC=null;
/* the plan's geometry, in cells: which room each cell belongs to, each room's box, and one door per doorway */
const CELLR=new Map(),WBOX={},DOORP=new Set();
for(const[n,r]of Object.entries(WORLD.rooms)){const id=+n;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const[x,y]of r.cells){CELLR.set(x+","+y,id);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}WBOX[id]=[x0,y0,x1,y1]}
/* one door per doorway, where the plan puts it: the cell it leaves from and the way it faces */
const WAYC={};for(const k in WORLD.doors){const w=WORLD.doors[k],b=+k.split(">")[1];WAYC[k]={c:w.c,d:w.d};if(b)DOORP.add(w.c[0]+","+w.c[1]+"|"+(w.c[0]+w.d[0])+","+(w.c[1]+w.d[1]))}
/* ---------- a room's view follows the plan (26 Nov 2026), and the screen is its fourth wall (27 Nov 2026) ----------
   You come into a room facing straight away from the door you came in by. That door is behind you, in the fourth wall
   (the screen), so it is not drawn; turn round (T) to see it and go back through it, or use Back. Every other doorway is where the plan has it: on your left
   or right at its distance down the room, or on the far wall at its place across it. A door in the wall behind you
   shows when you turn round (T, or the Turn round button). A room's width and depth come from its cells, seen the way
   you face (roomGeo), so the rooms are as wide and as deep as the map draws them. */
function wayAt(n,m){return WAYC[n+">"+m]||null}
const vdot=(a,b)=>a[0]*b[0]+a[1]*b[1],vext=(c,v)=>{const t=c.map(p=>vdot(p,v));return[Math.min(...t),Math.max(...t)]};
function faceFor(n,from){const E=from!=null?wayAt(n,from):null;if(E)return[-E.d[0],-E.d[1]];
 /* no door to come in by (a jump from the map): look down the room's length, towards most of its doors */
 const c=WR(n).cells,D=worldDoors(n).map(id=>wayAt(n,id)).filter(Boolean),xs=vext(c,[1,0]),ys=vext(c,[0,1]),cands=(xs[1]-xs[0])>=(ys[1]-ys[0])?[[1,0],[-1,0]]:[[0,1],[0,-1]];
 const score=F=>D.reduce((s,w)=>s+Math.sign(vdot(w.d,F)),0);return cands.reduce((b,x)=>score(x)>score(b)?x:b)}
function viewOf(n,F){const c=WR(n).cells,R=[-F[1],F[0]],[lo,hi]=vext(c,F),[rl,rh]=vext(c,R);
 return{F,doors:worldDoors(n).map(id=>{const w=wayAt(n,id);if(!w)return{id,wall:"side",s:1,u:.5,v:.5};const a=vdot(w.d,F),b=vdot(w.d,R);
  return{id,wall:a>0?"far":a<0?"near":"side",s:b>0?1:-1,u:(vdot(w.c,F)-lo+.5)/(hi-lo+1),v:(vdot(w.c,R)-rl+.5)/(rh-rl+1)}})}}
const RV={};
function setView(n,from){RV[n]=viewOf(n,faceFor(n,from));delete LEDGES[n]}
function curView(){if(!RV[hallId])setView(hallId,null);return RV[hallId]}
/* where you stand across a room when you come in by door m: in front of it */
function entryX(n,m){const v=RV[n]&&RV[n].doors.find(d=>d.id===m),G=roomGeo(n);return v?clamp((2*v.v-1)*G.RW,-(G.RW-.75),G.RW-.75):0}
/* turn round where you stand: the room is seen from its other end */
function turnRound(){if(scene!=="hall")return;const v=curView(),pz=PZ();RV[hallId]=viewOf(hallId,[-v.F[0],-v.F[1]]);delete LEDGES[hallId];
 if(CURG){CAM.z=clamp(CURG.RL-CAM.z,0,Math.max(0,CURG.RL-.3));CAM.x=-CAM.x}CAM.target=null;HBG=null;STRIP.in=false;sfxChime(false);
 const n=RV[hallId].doors.filter(d=>d.wall==="near").length;toast("You turn round."+(n?` ${n===1?"A door is":n+" doors are"} behind you now.`:""))}
/* where the doors go in this view: side doors at their distance down the room (pushed apart if two would touch), [±1, z];
   far-wall doors at their place across the room, [0, x]; doors in the wall behind you, [9, x] (not drawn). x is in the
   hall layout's units (half-width 1.5), XS stretches it to the room. */
function doorSlots(doors,ZS,XS){const dw=.95/ZS,lo=.25,hi=13-dw-.25,xw=1.5-.6/XS,out=doors.map(d=>d.wall==="side"?[d.s,clamp(d.u*13-dw/2,lo,hi)]:[d.wall==="far"?0:9,clamp((2*d.v-1)*1.5,-xw,xw)]);
 for(const sd of[-1,1]){const ix=out.map((o,i)=>i).filter(i=>out[i][0]===sd).sort((a,b)=>out[a][1]-out[b][1]);
  for(let k=1;k<ix.length;k++)out[ix[k]][1]=Math.max(out[ix[k]][1],out[ix[k-1]][1]+dw+.15);for(let k=ix.length-1;k>=0;k--){out[ix[k]][1]=Math.min(out[ix[k]][1],k===ix.length-1?hi:out[ix[k+1]][1]-dw-.15);out[ix[k]][1]=Math.max(out[ix[k]][1],lo)}}
 return out}
const joined=(x,y,u,v)=>{const a=CELLR.get(x+","+y),b=CELLR.get(u+","+v);return b!=null&&(a===b||DOORP.has(x+","+y+"|"+u+","+v))};
const wcen=id=>{const b=WBOX[id];return[(b[0]+b[2])/2,(b[1]+b[3])/2]};
/* ---------- the marker (27 Nov 2026) ----------
   Tap a room on the map to set a marker there (tap it again to clear it). The way to it is worked out through the rooms
   you can walk now, and the door you must go through next is lit amber in the room and pulses amber on the minimap
   (GUIDE.next). A lock room not yet opened is reached through its locked door. Reaching the room clears the marker. */
const GUIDE={next:null,path:null,key:""};
function guidePath(from,to){if(from==null||to==null||from===to)return null;const R=reachable();R.add(from);const goal=n=>n===to,ok=m=>m&&(R.has(m)||m===to);
 const prev=new Map([[from,null]]),q=[from];while(q.length){const n=q.shift();if(goal(n)){const p=[n];let k=n;while(prev.get(k)!=null){k=prev.get(k);p.unshift(k)}return p}for(const m of WNB[n]||[])if(ok(m)&&!prev.has(m)){prev.set(m,n);q.push(m)}}return null}
/* (27 Nov 2026) with no marker set, the guide leads to the nearest lock you can open now: its door, or the next door on the
   way to it, glows amber with a beacon, and pulses on the minimap (which says to turn round when it is behind you) */
function nearestReady(here){const ready=new Set(IDS.filter(i=>doorState(i)==="amber"&&hasLock(i)&&hostOf(i)>0));if(!ready.size)return null;const R=reachable();R.add(here);
 const seen=new Set([here]),q=[here];while(q.length){const n=q.shift();for(const m of WNB[n]||[]){if(ready.has(m))return m;if(m&&R.has(m)&&!seen.has(m)){seen.add(m);q.push(m)}}}return null}
function guideStep(){const here=scene==="hall"?hallId:null,mk=S.marker;if(mk!=null&&here===mk){S.marker=null;save();sfxChime(true);toast("You have reached the marker.")}
 const key=[here,S.marker,S.solved.length].join("|");if(key===GUIDE.key)return;GUIDE.key=key;const to=S.marker!=null?S.marker:here!=null?nearestReady(here):null;GUIDE.path=here!=null&&to!=null?guidePath(here,to):null;GUIDE.next=GUIDE.path&&GUIDE.path.length>1?GUIDE.path[1]:null}
/* the rooms that will spring a trap: those whose trap is set, and the rooms next door through a doorway you have
   already walked today (stepping back through it sets the trap there) */
function trapRooms(here){walkDay();if(scholar())return new Set();const s=new Set(Object.keys(S.arm).filter(k=>S.arm[k]).map(Number));if(here!=null)for(const m of WNB[here]||[]){if(m&&S.walk.ways[Math.min(here,m)+"-"+Math.max(here,m)])s.add(m)}for(const n of[...s])if(noTraps(n))s.delete(n);return s}
/* on the corner map, a ready lock outside the window gets a pulsing gold arrow on the edge, pointing the way */
/* the nearest shop (every greenhouse has the blue statue): breadth-first through the rooms you can walk now */
function nearestShop(from){const R=reachable();if(!R.has(from))return null;const seen=new Map([[from,null]]),q=[from];while(q.length){const n=q.shift();if(n!==from&&roomType(n)==="greenhouse"){const path=[n];let k=n;while(seen.get(k)!=null){k=seen.get(k);path.unshift(k)}return path}
  for(const m of WNB[n]||[])if(R.has(m)&&!seen.has(m)){seen.set(m,n);q.push(m)}}return null}
/* draw the plan. Pm maps cells to the screen, k is pixels per cell. o.anim draws only what moves (glows, shop path, you are here);
   without it, only what stays (floors, walls, rooms, plaques, walked doorways, set traps). o.box limits drawing to a cell window. */
function drawPlan(Pm,k,o){const t=o.t||0,ink="#3a2a1a",wall=Math.max(1,k*.12),fs=o.fs,here=o.here,hits=o.hits,inBox=id=>{if(!o.box)return true;const b=WBOX[id];return b[2]>=o.box[0]&&b[0]<=o.box[2]&&b[3]>=o.box[1]&&b[1]<=o.box[3]};
 const rectS=id=>{const b=WBOX[id],a=Pm([b[0],b[1]]),c=Pm([b[2],b[3]]);return[a[0],a[1],c[0]-a[0],c[1]-a[1]]};
 if(!o.anim){const reach=reachable();
  /* corridors and junctions */
  for(const[n,r]of Object.entries(WORLD.rooms)){if(r.lock)continue;const id=+n;if(!inBox(id))continue;ctx.fillStyle=planPattern(reach.has(id)?PLANLOOK[r.kind].floor:"paper");for(const[x,y]of r.cells){const a=Pm([x,y]);ctx.fillRect(a[0],a[1],k+.5,k+.5)}{const[x,y,w,h]=rectS(id);hits&&hits.push({id,q:[x+w/2,y+h/2],r:Math.min(w,h)/2})}}
  /* lock rooms: a floor by type once opened, a pencil outline while still locked */
  for(const id of IDS){if(!inBox(id))continue;const st=doorState(id),[x,y,w,h]=rectS(id),RT=st==="covered"?"unknown":roomType(id),known=solved(id),cx=x+w/2,cy=y+h/2;
   if(st==="covered"){ctx.fillStyle=planPattern("paper");ctx.fillRect(x,y,w,h)}
   else{ctx.fillStyle=planPattern(known?PLANLOOK[RT].floor:"paper");ctx.fillRect(x,y,w,h);
    if(known&&w>26){ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.lineWidth=1;
     if(RT==="library"){ctx.fillStyle="#6a4a2a";ctx.fillRect(x+w*.08,y+1,w*.84,h*.12);ctx.fillRect(x+w*.08,y+h*.88-1,w*.84,h*.12)}
     else if(RT==="bedroom"){ctx.fillStyle="#efe6d8";ctx.fillRect(x+w*.62,y+h*.3,w*.32,h*.4);ctx.fillStyle="#8a5a4a";ctx.fillRect(x+w*.62,y+h*.3,w*.32*.25,h*.4)}
     else if(RT==="kitchen"){ctx.fillStyle="#3a3a3a";ctx.fillRect(x+w*.78,y+h*.32,w*.16,h*.36);ctx.fillStyle="#a8784a";ctx.fillRect(x+w*.25,y+h*.35,w*.3,h*.3)}
     else if(RT==="greenhouse"){ctx.fillStyle="#4a7a3a";for(let j=0;j<6;j++){ctx.beginPath();ctx.arc(x+w*(.15+.14*j),y+h*(j%2?.2:.8),Math.max(1.5,h*.08),0,7);ctx.fill()}}
     else if(RT==="corridor"){ctx.fillStyle="rgba(140,40,40,.55)";ctx.fillRect(x+w*.1,y+h*.4,w*.8,h*.2)}ctx.restore()}}
   if(REVEAL&&known){const m=mobOf(id);if(m&&m.hp>0){ctx.fillStyle=m.friendly?"#3a8a3a":"#b8281e";ctx.strokeStyle="#fff";ctx.lineWidth=1;const r=Math.max(4,Math.min(w,h)*.3);ctx.beginPath();ctx.arc(x+w-r-2,y+r+2,r,0,7);ctx.fill();ctx.stroke()}
    const ch=roomItems(id).filter(it=>it.id==="chest"&&!S.opened[it.uid]).length;if(ch){const r=Math.max(4,Math.min(w,h)*.28),bx=x+r+2,by=y+r+2;ctx.fillStyle="#8a5a2a";ctx.fillRect(bx-r,by-r*.6,2*r,r*1.3);ctx.fillStyle="#d4a73a";ctx.fillRect(bx-r,by-r*.15,2*r,r*.25)}}
   hits&&hits.push({id,q:[cx,cy],r:Math.max(w,h)/2})}
  /* walls: every cell side that does not open into the same room or through a doorway */
  ctx.strokeStyle=ink;ctx.lineWidth=wall;ctx.lineCap="square";ctx.beginPath();
  for(const[key,id]of CELLR){if(!inBox(id))continue;const[x,y]=key.split(",").map(Number);
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){if(joined(x,y,x+dx,y+dy))continue;const a=Pm([x+(dx>0?1:0)+(dy?0:0),y+(dy>0?1:0)]),b=Pm([x+(dx>0?1:dx<0?0:1),y+(dy>0?1:dy<0?0:1)]);
    if(dx){const xx=Pm([x+(dx>0?1:0),y])[0],ya=Pm([x,y])[1];ctx.moveTo(xx,ya);ctx.lineTo(xx,ya+k)}else{const yy=Pm([x,y+(dy>0?1:0)])[1],xa=Pm([x,y])[0];ctx.moveTo(xa,yy);ctx.lineTo(xa+k,yy)}}}
  ctx.stroke();
  /* plaques with the numbers, and the leaf on a ready door still under vines */
  for(const id of IDS){if(!inBox(id))continue;const st=doorState(id),[x,y,w,h]=rectS(id),cx=x+w/2,cy=y+h/2;
   const lab=statueDoor(id)?"★":String(roomNo(id)),tw=fs*(lab.length*.62+.8); /* house v3: rooms by the order you reach them; prime alcoves are statues */ctx.fillStyle=st==="covered"?"rgba(250,244,228,.55)":"rgba(250,244,228,.92)";ctx.fillRect(cx-tw/2,cy-fs*.62,tw,fs*1.24);ctx.strokeStyle=st==="covered"?"rgba(90,70,50,.45)":ink;ctx.lineWidth=.8;ctx.strokeRect(cx-tw/2,cy-fs*.62,tw,fs*1.24);
   ctx.fillStyle=st==="covered"?"rgba(90,70,50,.6)":ink;ctx.font=`700 ${fs}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(lab,cx,cy+.5);ctx.textBaseline="alphabetic";
   if(st==="amber"&&vined(id)&&window.VINES&&w>14){const v=vineOf(id);VINES.drawLeaf(ctx,v.kind,x+w-2,y+2,2.4,Math.min(w,h)*.6,VINES.KINDS[v.kind].leafCol)}
   if(lootLeft().has(id)){const sx=cx+tw/2+fs*.15,sy=cy-fs*.6,r=Math.max(9,fs*.95),tw2=o.t||0,p=.75+.25*Math.sin(tw2*4+id);ctx.save();ctx.fillStyle=`rgba(255,${200+Math.round(30*p)},90,1)`;ctx.strokeStyle="#7a4a10";ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?r*.42:r*p;ctx.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
  /* the Euler puzzle: doorways walked today (gold dots), rooms whose doorway trap is set (red dashes) */
  walkDay();for(const kk of Object.keys(S.walk.ways)){const[a,b]=kk.split("-").map(Number),q=wayPos(a,b);if(!q)continue;const p=Pm(q);ctx.fillStyle="#d99a1a";ctx.strokeStyle="#5a3a10";ctx.lineWidth=.8;ctx.beginPath();ctx.arc(p[0],p[1],Math.max(2.5,k*.3),0,7);ctx.fill();ctx.stroke()}
  for(const kk in S.arm)if(S.arm[kk]&&WR(+kk)&&inBox(+kk)){const[x,y,w,h]=rectS(+kk);ctx.strokeStyle="#c8281e";ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.strokeRect(x-2,y-2,w+4,h+4);ctx.setLineDash([])}
  /* the way out, to the front doors */
  for(const n of[1]){const w=wayAt(n,0);if(!w||(o.box&&!inBox(n)))continue;const p=Pm([w.c[0],w.c[1]+.5]);ctx.fillStyle="#c9a55a";ctx.fillRect(p[0]-wall*1.5,p[1]-k*.35,wall*3,k*.7);if(!o.box){ctx.save();ctx.translate(p[0]-6,p[1]);ctx.rotate(-Math.PI/2);ctx.fillStyle=ink;ctx.font=`italic ${fs*.9}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;ctx.textAlign="center";ctx.fillText("front door",0,0);ctx.restore()}}
  ctx.textAlign="left";return}
 /* what moves: the next locks you can open pulse gold; rooms that will spring a trap pulse red; shops shimmer;
    the way to the nearest shop; you are here */
 for(const id of IDS){if(!inBox(id)||doorState(id)!=="amber"||!hasLock(id))continue;const[x,y,w,h]=rectS(id),p=.5+.5*Math.sin(t*4+id),g=wall+3*p;glow(x+w/2,y+h/2,Math.max(w,h)*.85+4*p,.35+.25*p,[255,200,60]);ctx.strokeStyle=`rgba(255,190,40,${.65+.35*p})`;ctx.lineWidth=Math.max(2,wall*1.4);ctx.strokeRect(x-g,y-g,w+2*g,h+2*g)}
 for(const id of trapRooms(here)){if(!WR(id)||!inBox(id))continue;const[x,y,w,h]=rectS(id),p=.5+.5*Math.sin(t*5+id),g=wall+3*p;glow(x+w/2,y+h/2,Math.max(w,h)*.75+4*p,.25+.25*p,[230,40,30]);ctx.strokeStyle=`rgba(220,40,30,${.55+.45*p})`;ctx.lineWidth=Math.max(2,wall*1.4);ctx.strokeRect(x-g,y-g,w+2*g,h+2*g)}
 for(const[n,r]of Object.entries(WORLD.rooms)){const id=+n;if(scholar()||!inBox(id)||roomType(id)!=="greenhouse"||(r.lock&&!solved(id)))continue;const[x,y,w,h]=rectS(id),m=Math.min(w,h);shopMark(x+w/2,y+h/2,Math.max(3,m*.4),t)}
 if(REVEAL&&here!=null){const path=nearestShop(here);if(path&&path.length>1){ctx.save();ctx.setLineDash([6,5]);ctx.lineDashOffset=-t*20;ctx.strokeStyle="rgba(40,110,220,.95)";ctx.lineWidth=Math.max(2,k*.4);ctx.lineCap="round";ctx.beginPath();path.forEach((id,j)=>{const q=Pm(wcen(id));j?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.stroke();ctx.restore();
   const e=Pm(wcen(path[path.length-1]));ctx.fillStyle="#1d4fa0";ctx.font=`700 ${fs}px system-ui`;ctx.textAlign="center";ctx.fillText("Nearest shop",e[0],e[1]-k-4)}}
 if(S.marker!=null&&WR(S.marker)&&inBox(S.marker)){const gp=here!=null?guidePath(here,S.marker):null;if(gp&&gp.length>1){ctx.save();ctx.setLineDash([5,5]);ctx.lineDashOffset=-t*18;ctx.strokeStyle="rgba(230,140,20,.9)";ctx.lineWidth=Math.max(2,k*.3);ctx.lineCap="round";ctx.beginPath();gp.forEach((id,j)=>{const q=j===0?Pm(wcen(id)):null,wq=j>0?wayPos(gp[j-1],id):null;if(j===0)ctx.moveTo(...q);else{ctx.lineTo(...Pm(wq));ctx.lineTo(...Pm(wcen(id)))}});ctx.stroke();ctx.restore()}
  const m=Pm(wcen(S.marker)),r=Math.max(6,fs*.8),b=Math.sin(t*4)*2;ctx.fillStyle="#e8901a";ctx.strokeStyle="#5a3010";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(m[0],m[1]+b);ctx.lineTo(m[0]-r*.7,m[1]-r*1.3+b);ctx.arc(m[0],m[1]-r*1.6+b,r*.75,Math.PI*.8,Math.PI*.2);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle="#fff6dc";ctx.beginPath();ctx.arc(m[0],m[1]-r*1.6+b,r*.3,0,7);ctx.fill()}
 if(here!=null&&WR(here)){const[x,y,w,h]=rectS(here),cx=x+w/2,cy=y+h/2,R=Math.max(w,h)*.72+3*Math.sin(t*3);ctx.strokeStyle="rgba(30,110,220,.95)";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();ctx.strokeStyle="rgba(30,110,220,.35)";ctx.lineWidth=6;ctx.beginPath();ctx.arc(cx,cy,R+4,0,7);ctx.stroke();
  if(o.player&&CURG){const u=clamp(PZ()/CURG.RL,0,1),v=clamp((CAM.x+CURG.RW)/(2*CURG.RW),0,1),F=curView().F,R=[-F[1],F[0]],at=(a,b,q)=>a>0?q:a<0?1-q:null,fx=at(F[0],0,u),fy=at(F[1],0,u),px=x+w*(fx!=null?fx:at(R[0],0,v)),py=y+h*(fy!=null?fy:at(R[1],0,v)),r=Math.max(3,fs*.32);
   ctx.fillStyle="#1e6edc";ctx.strokeStyle="#fff";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(px+F[0]*r*2.4,py+F[1]*r*2.4);ctx.lineTo(px+R[0]*r*1.1,py+R[1]*r*1.1);ctx.lineTo(px-R[0]*r*1.1,py-R[1]*r*1.1);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill();ctx.stroke()} /* the arrow points the way you face */
  if(o.label){ctx.fillStyle="#1e5ab8";ctx.font=`700 ${fs}px system-ui`;ctx.textAlign="center";ctx.fillText(EN.l10n.t("you_are_here"),cx,y-R*.35-6)}}
 ctx.textAlign="left"}
function parchment(x,y,w,h,seed){ctx.fillStyle="#e9dcc0";ctx.fillRect(x,y,w,h);const R=rng(seed||3);for(let i=0;i<10;i++){const cx=x+R()*w,cy=y+R()*h,r=30+R()*120,g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,"rgba(150,110,60,.08)");g.addColorStop(1,"rgba(150,110,60,0)");ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,2*r,2*r)}
 const v=ctx.createRadialGradient(x+w/2,y+h/2,Math.min(w,h)*.35,x+w/2,y+h/2,Math.max(w,h)*.75);v.addColorStop(0,"rgba(90,60,30,0)");v.addColorStop(1,"rgba(90,60,30,.35)");ctx.fillStyle=v;ctx.fillRect(x,y,w,h)}
/* what the kept pictures of the plan depend on */
const planKey=()=>[S.mode,S.solved.join(","),walkDay().day,Object.keys(S.walk.ways).length,Object.keys(S.arm).filter(k=>S.arm[k]).join("."),IDS.filter(id=>vined(id)).length,REVEAL?Math.floor(now()/2000):0].join("|");
function keptCanvas(w,h,draw){const c=document.createElement("canvas");c.width=Math.round(w*DPR);c.height=Math.round(h*DPR);const g=c.getContext("2d");g.setTransform(DPR,0,0,DPR,0,0);const keep=ctx;ctx=g;try{draw()}finally{ctx=keep}return c}
/* (8 Dec 2026) rooms you have been in that still hold something (an item not taken, an unopened chest, a fragment heap,
   a body to loot) carry a gold star on the map; rooms never entered do not, so nothing is given away (S.been) */
var LOOTC={t:-1e9,s:new Set()};
function lootLeft(){const T=now();if(T-LOOTC.t<1500)return LOOTC.s;const s=new Set();if(!scholar())for(const n of Object.keys(S.been||{}).map(Number)){try{const it=roomFloorItems(n).some(x=>x.id!=="chest"||!(S.opened[x.uid]||x.opened)),body=mobsOf(n).some(m=>m.hp<=0&&m.loot);if(it||body)s.add(n)}catch(e){}}LOOTC={t:T,s};return s}
function drawMap(t){const top=128,bot=70,pad=24,k=Math.min((W-2*pad)/WORLD.w,(H-top-bot)/WORLD.h),ox=(W-k*WORLD.w)/2,oy=top+(H-top-bot-k*WORLD.h)/2,Pm=q=>[ox+q[0]*k,oy+q[1]*k],here=mapPrev==="hall"?hallId:null,fs=clamp(k*1.1,8,13),key=[W,H,DPR,here,planKey()].join("|");
 if(!MAPC||MAPC.key!==key){const hits=[];const c=keptCanvas(W,H,()=>{parchment(0,0,W,H,7);
   ctx.fillStyle="#3a2a1a";ctx.font="italic 700 20px 'Josefin Sans',system-ui,sans-serif";ctx.textAlign="center";ctx.fillText(REVEAL?"The Papyrus Map":"Plan of the Halls",W/2,top-24);ctx.font="italic 12px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";ctx.fillText((REVEAL?"creatures, unopened chests and the way to the nearest shop":scholar()?"tap a lock you can open (or have solved) to go straight there":"tap a room to set a marker: the door to take is lit amber")+" · the clock stops while the map is open",W/2,top-9);ctx.textAlign="left";
   drawPlan(Pm,k,{here,fs,hits});
   const cx=W-pad-26,cy=H-bot-16;ctx.strokeStyle="#3a2a1a";ctx.fillStyle="#3a2a1a";ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,16,0,7);ctx.stroke();ctx.beginPath();ctx.moveTo(cx,cy-22);ctx.lineTo(cx+5,cy);ctx.lineTo(cx,cy+22);ctx.lineTo(cx-5,cy);ctx.closePath();ctx.fill();ctx.font="10px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";ctx.textAlign="center";ctx.fillText("N",cx,cy-25);ctx.textAlign="left";
   const ly=76,items=[["stone","corridor"],["wood","library"],["wood2","bedroom"],["tile","kitchen"],["grass","greenhouse"],["amber","ready"],["paper","locked"]].concat(scholar()?[]:[["walked","walked today"],["trap","trap set"],["loot","loot left"]]);ctx.font="13px system-ui,sans-serif";let lx=14;
   for(const[c,w]of items){if(c==="walked"){ctx.fillStyle="#d99a1a";ctx.beginPath();ctx.arc(lx+6,ly-4,4,0,7);ctx.fill()}else if(c==="loot"){ctx.fillStyle="#ffd25a";ctx.strokeStyle="#7a4a10";ctx.lineWidth=.8;ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,rr=i%2?2.6:6.5;ctx.lineTo(lx+6+Math.cos(a)*rr,ly-4+Math.sin(a)*rr)}ctx.closePath();ctx.fill();ctx.stroke()}else if(c==="trap"){ctx.strokeStyle="#c8281e";ctx.lineWidth=2;ctx.setLineDash([4,3]);ctx.strokeRect(lx,ly-10,12,12);ctx.setLineDash([])}else{ctx.fillStyle=c==="amber"?"#ffd76a":planPattern(c);ctx.fillRect(lx,ly-10,12,12);ctx.strokeStyle=c==="amber"?"#e0a01e":"#3a2a1a";ctx.lineWidth=1;ctx.strokeRect(lx,ly-10,12,12)}ctx.fillStyle="#3a2a1a";ctx.fillText(w,lx+17,ly);lx+=ctx.measureText(w).width+30}});
  MAPC={c,key,hits}}
 mapHits=MAPC.hits;ctx.drawImage(MAPC.c,0,0,W,H);drawPlan(Pm,k,{anim:true,t,here,fs,label:true,player:here!=null})}
/* the corner map while you walk: the same plan around you, with a circle where you are. Tap it (or N) for this room only. */
let MMBOX=null;
/* (27 Nov 2026) the corner minimap shows this room and the rooms next to it, turned so the way you face is up, as part
   of the HUD with the compass and the health bar. Doors are gaps in the walls: gold when open, amber when a lock is
   ready, grey when covered; the door to take towards your marker pulses amber. Tap it (or N) for this room from above. */
const MMCOL={corridor:[200,192,174],library:[185,138,90],bedroom:[214,186,150],kitchen:[150,170,170],greenhouse:[156,184,122]};
function playerCell(){const b=WBOX[hallId],F=curView().F,R=[-F[1],F[0]],G=CURG||roomGeo(hallId),u=clamp(CAM.z/G.RL,0,1),v=clamp((CAM.x+G.RW)/(2*G.RW),0,1),ext=d=>{const a=[b[0]*d[0]+b[1]*d[1],b[2]*d[0]+b[1]*d[1],b[0]*d[0]+b[3]*d[1],b[2]*d[0]+b[3]*d[1]];return[Math.min(...a),Math.max(...a)]},[f0,f1]=ext(F),[r0,r1]=ext(R),a=f0+u*(f1-f0),c=r0+v*(r1-r0);return[F[0]*a+R[0]*c,F[1]*a+R[1]*c]}
function drawCornerMap(t){const PU=typeof PHONEUI!=="undefined"&&PHONEUI,bw=Math.min(PU?170:220,W*(PU&&H>W?.46:.3)),bh=Math.round(bw*.78),x0=PU?14:W-bw-12,y0=PU?12:104;
 drawCompass(PU?x0+30:x0-34,PU?y0+bh+34:y0+28,24); /* phone: under the map, left */ /* (8 Dec 2026) phone layout: the map sits top-left, mirroring health top-right */if(S.mini==="room")return drawMinimap();MMBOX=[x0,y0,bw,bh];
 const F=curView().F,rot=-Math.PI/2-Math.atan2(F[1],F[0])-VIEW.yaw,pc=playerCell(),sc=bw/10,here=hallId,nbs=[here,...(WNB[here]||[]).filter(m=>m&&WR(m))],R=reachable();
 ctx.save();ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x0,y0,bw,bh,10);else ctx.rect(x0,y0,bw,bh);ctx.fillStyle="rgba(20,14,8,.78)";ctx.fill();ctx.clip();
 ctx.translate(x0+bw/2,y0+bh*.64);ctx.rotate(rot);ctx.scale(sc,sc);ctx.translate(-pc[0],-pc[1]);
 for(const id of nbs){const r=WR(id),open=id===here||R.has(id)||isConn(id),c=open?MMCOL[r.kind]||MMCOL.corridor:[120,110,96],a=id===here?1:.62;ctx.fillStyle=`rgba(${c.join(",")},${a})`;for(const[x,y]of r.cells)ctx.fillRect(x-.01,y-.01,1.02,1.02);
  if(id<100&&doorState(id)==="amber"){const b=WBOX[id],p=.5+.5*Math.sin(t*4+id);ctx.strokeStyle=`rgba(255,196,40,${.5+.5*p})`;ctx.lineWidth=.12;ctx.strokeRect(b[0]+.06,b[1]+.06,b[2]-b[0]-.12,b[3]-b[1]-.12)}}
 ctx.strokeStyle="#2a1c10";ctx.lineWidth=.1;ctx.lineCap="square";ctx.beginPath();
 for(const id of nbs)for(const[x,y]of WR(id).cells)for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){if(joined(x,y,x+dx,y+dy))continue;if(id!==here&&CELLR.get((x+dx)+","+(y+dy))===here)continue;
  if(dx){const X=x+(dx>0?1:0);ctx.moveTo(X,y);ctx.lineTo(X,y+1)}else{const Y=y+(dy>0?1:0);ctx.moveTo(x,Y);ctx.lineTo(x+1,Y)}}
 ctx.stroke();
 for(const m of worldDoors(here)){const w=wayAt(here,m);if(!w)continue;const cx=w.c[0]+.5+w.d[0]*.5,cy=w.c[1]+.5+w.d[1]*.5,st=doorState(m),g=GUIDE.next===m,p=.5+.5*Math.sin(t*6);
  if(g){ctx.save();ctx.globalAlpha=.35+.45*p;ctx.fillStyle="#ffb020";ctx.beginPath();ctx.arc(cx,cy,.55+.15*p,0,7);ctx.fill();ctx.restore()}
  ctx.fillStyle=g?`rgb(255,${150+Math.round(60*p)},20)`:st==="open"?"#ffd27a":st==="amber"?"#ff9a2a":"#8a8478";ctx.fillRect(cx-(w.d[0]?.12:.38),cy-(w.d[1]?.12:.38),w.d[0]?.24:.76,w.d[1]?.24:.76);
  /* (8 Dec 2026) the door toward the next proposition: a pulsing white arrow through it, unlike any other door */
  if(g){const hc=wcen(here),vx=cx-hc[0],vy=cy-hc[1],vl=Math.hypot(vx,vy)||1,ax=Math.abs(w.d[0])?Math.sign(vx)||w.d[0]:0,ay=Math.abs(w.d[1])?Math.sign(vy)||w.d[1]:0,px=-ay,py=ax,s=.42+.08*p,tx=cx+ax*(.15+.15*p),ty=cy+ay*(.15+.15*p);ctx.save();ctx.fillStyle="#ffffff";ctx.strokeStyle="#2a1c10";ctx.lineWidth=.08;ctx.lineJoin="round";ctx.beginPath();ctx.moveTo(tx+ax*s,ty+ay*s);ctx.lineTo(tx-ax*s*.6+px*s*.8,ty-ay*s*.6+py*s*.8);ctx.lineTo(tx-ax*s*.2,ty-ay*s*.2);ctx.lineTo(tx-ax*s*.6-px*s*.8,ty-ay*s*.6-py*s*.8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
 /* the adjoining rooms' lock doors are drawn and labelled too (8 Dec 2026), so the propositions next door show */
 const NB=[];for(const id of nbs){if(id===here)continue;for(const m of worldDoors(id)){if(m===here||!(statueDoor(m)||hasLock(m)))continue;const w=wayAt(id,m);if(w)NB.push([m,w])}}
 for(const[m,w]of NB){const cx=w.c[0]+.5+w.d[0]*.5,cy=w.c[1]+.5+w.d[1]*.5,st=doorState(m);ctx.fillStyle=st==="open"?"rgba(255,210,122,.8)":st==="amber"?"rgba(255,154,42,.8)":"rgba(138,132,120,.8)";ctx.fillRect(cx-(w.d[0]?.12:.38),cy-(w.d[1]?.12:.38),w.d[0]?.24:.76,w.d[1]?.24:.76)}
 ctx.font="900 0.66px system-ui,sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
 /* (8 Dec 2026) no room numbers: each lock door is labelled on its wall with its proposition number (the lock's own
    number), a statue alcove's door with a star; rooms with the shop keep the blue fountain mark */
 for(const id of nbs){if(roomType(id)!=="greenhouse"||scholar())continue;const c=wcen(id);ctx.save();ctx.translate(c[0],c[1]);ctx.rotate(-rot);ctx.fillStyle="#2f7fe0";ctx.strokeStyle="#fff";ctx.lineWidth=.05;ctx.beginPath();ctx.ellipse(0,.14,.28,.11,0,0,7);ctx.fill();ctx.stroke();ctx.fillRect(-.04,-.18,.08,.3);ctx.beginPath();ctx.ellipse(0,-.2,.14,.06,0,0,7);ctx.fill();ctx.stroke();ctx.restore()}
 ctx.font="900 0.62px system-ui,sans-serif";
 for(const[m,w,dim]of worldDoors(here).map(m=>[m,wayAt(here,m),0]).concat(NB.map(([m,w])=>[m,w,1]))){if(!w||!(statueDoor(m)||hasLock(m)))continue;const lx=w.c[0]+.5+w.d[0]*.05,ly=w.c[1]+.5+w.d[1]*.05,lab=statueDoor(m)?"★":String(m);if(dim)ctx.globalAlpha=.8;ctx.save();ctx.translate(lx,ly);ctx.rotate(-rot);ctx.strokeStyle="rgba(255,246,222,.95)";ctx.lineWidth=.18;ctx.strokeText(lab,0,0);ctx.fillStyle=doorState(m)==="amber"?"#a14a00":"#120c06";ctx.fillText(lab,0,0);ctx.restore();ctx.globalAlpha=1}
 if(S.marker!=null&&WR(S.marker)&&nbs.includes(S.marker)){const c=wcen(S.marker);ctx.fillStyle="#e8901a";ctx.beginPath();ctx.arc(c[0],c[1]-.6,.28,0,7);ctx.fill()}
 ctx.translate(pc[0],pc[1]);ctx.rotate(Math.atan2(F[1],F[0])+Math.PI/2+VIEW.yaw);ctx.fillStyle="#1e6edc";ctx.strokeStyle="#fff";ctx.lineWidth=.06;ctx.beginPath();ctx.moveTo(0,-.42);ctx.lineTo(.25,.22);ctx.lineTo(0,.1);ctx.lineTo(-.25,.22);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.restore();ctx.textBaseline="alphabetic";ctx.textAlign="left";
 if(GUIDE.next!=null){const d=curView().doors.find(x=>x.id===GUIDE.next);if(d&&d.wall==="near"){const p=.5+.5*Math.sin(t*5);ctx.fillStyle=`rgba(255,${170+Math.round(60*p)},40,1)`;ctx.font="700 11px system-ui";ctx.textAlign="center";ctx.fillText("↓ lit door behind you: turn round (T)",x0+bw/2,y0+bh-8);ctx.textAlign="left"}}
 ctx.strokeStyle="#c9a55a";ctx.lineWidth=2;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x0,y0,bw,bh,10);else ctx.rect(x0,y0,bw,bh);ctx.stroke();
 }
/* the statue shop on maps: a small blue statue on a plinth in a glow (every greenhouse room has one) */
function shopMark(x,y,r,t){ctx.save();ctx.globalCompositeOperation="lighter";const g=ctx.createRadialGradient(x,y,0,x,y,r*1.8);g.addColorStop(0,`rgba(90,160,255,${.55+.15*Math.sin(t*2)})`);g.addColorStop(1,"rgba(90,160,255,0)");ctx.fillStyle=g;ctx.fillRect(x-r*1.8,y-r*1.8,r*3.6,r*3.6);ctx.restore();
 ctx.fillStyle="#cfe4ff";ctx.strokeStyle="#2a4a80";ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();ctx.arc(x,y-r*.55,r*.28,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x-r*.32,y-r*.25);ctx.lineTo(x+r*.32,y-r*.25);ctx.lineTo(x+r*.24,y+r*.45);ctx.lineTo(x-r*.24,y+r*.45);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillRect(x-r*.5,y+r*.45,r,r*.3);ctx.strokeRect(x-r*.5,y+r*.45,r,r*.3)}
/* tap a room on the map: it tells you about the room. There is no jumping: you walk every doorway, which is the puzzle */
function mapTap(x,y){let best=null,bd=1e9;for(const h of mapHits){const d=dist([x,y],h.q);if(d<h.r*1.4&&d<bd){bd=d;best=h.id}}if(best==null)return;const id=best;sfxChime(false);if(TRAVEL&&travelTap(id))return;
 const lockTxt=n=>{const st=doorState(n);return`1.${n} ${NAMES[n]||""}: `+(st==="open"?"solved.":st==="amber"?(vined(n)?"ready, under vines.":"ready to open."):n===48?"the last lock. It opens once every other proof is solved.":"a plate covers it until what it relies on is solved.")};
 if(scholar()){if(id<100&&doorState(id)!=="covered")return scholarJump(id);const hs=hostsOf(id).filter(n=>doorState(n)!=="covered");if(hs.length)return scholarJump(hs[0]);toast(id<100?lockTxt(id):`A ${roomName(id)}`+(hostsOf(id).length?` holding lock${hostsOf(id).length>1?"s":""} ${hostsOf(id).join(", ")}: not open to you yet.`:"."));return}
 /* after 48 the map is open (2 Dec 2026): tap any room you have opened to go straight there; a statue, to stand before it */
 if(solved(48)){if(statueDoor(id)&&solved(id)){const h=hostOf(id);scholarJump(h);setTimeout(()=>{if(scene==="hall"&&hallId===h)faceDoor(id)},700);return}if(solved(id)&&!statueDoor(id))return scholarJump(id)}
 if(S.marker===id){S.marker=null;save();GUIDE.key="";toast("Marker taken away.");return}
 S.marker=id;save();GUIDE.key="";const nm=id<100?lockTxt(id):`the ${roomName(id)}${hostsOf(id).length?` holding lock${hostsOf(id).length>1?"s":""} ${hostsOf(id).join(", ")}`:""}`;
 toast(`Marker set on ${nm}${id<100?"":"."} In the rooms, the door to take is lit amber.`+(S.arm[id]?" A trap is set there.":""))}
