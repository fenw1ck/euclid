/* game/halls.js: plant pictures, room fixtures, the 3D camera, drawing a hall.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- plant pictures ----------
   Each plant is drawn once per life stage and kept as a picture: one for seedling, young, past, dormant and dead, and
   three for mature, so a bed of one plant still varies (a potato's three are its red, purple and brown skins, so what
   you see is what you dig up). Each is drawn once, large, the first time it is needed; smaller sizes are scaled down from that drawing (large to small). */
const PSPR={},PBIG=384;
/* a picture kept for anything drawn standing on a point (plants, items): drawn once, large (big px tall), then each
   smaller size is halved down from the one above, so the thing is never drawn twice */
function spriteOf(key,big,draw,px){rTouch("PSPR",key);let L=PSPR[key];
 if(!L){const c=document.createElement("canvas");c.width=Math.ceil(big*2.1);c.height=Math.ceil(big*1.87);const ox=c.width/2,oy=Math.ceil(big*1.45);draw(c.getContext("2d"),ox,oy,big);L=PSPR[key]=[{c,S0:big,ox,oy}]}
 while(L[L.length-1].S0/2>=Math.max(24,px)){const p=L[L.length-1],c=document.createElement("canvas");c.width=Math.ceil(p.c.width/2);c.height=Math.ceil(p.c.height/2);const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(p.c,0,0,c.width,c.height);L.push({c,S0:p.S0/2,ox:p.ox/2,oy:p.oy/2})}
 let sp=L[0];for(const q of L)if(q.S0>=px)sp=q;return sp}
const blitSprite=(g,sp,x,y,s)=>{const k=s/sp.S0;g.drawImage(sp.c,x-sp.ox*k,y-sp.oy*k,sp.c.width*k,sp.c.height*k)};
const plantSprite=(pl,stage,v,o,px)=>spriteOf(["p",pl.id,stage,v,o.hill||0,o.skin||""].join("|"),PBIG,(g,x,y,S0)=>PLANTS.drawFit(g,pl,x,y,S0,stage,1+v*7919,o),px);
/* an item on the floor: one picture per item, look and state */
function drawItemS(g,id,x,y,s,o){if(!(s>1))return;blitSprite(g,spriteOf(["i",id,o.seed||0,o.state||"",o.fill||0].join("|"),256,(h,x0,y0,S0)=>ITEMART.draw(h,id,x0,y0,S0,o),s*DPR),x,y,s)}
function drawPlantS(g,pl,x,y,s,stage,seed,o){if(!(s>1))return;stage=stage||"mature";const pot=pl.id==="potato",mat=stage==="mature",skin=pot&&mat?PLANTS.potatoSkin(seed):"",
 v=!mat?0:pot?Math.max(0,["red","purple","brown"].indexOf(skin)):(seed>>>0)%3,sp=plantSprite(pl,stage,v,pot?{hill:(o&&o.hill)||0,skin:skin||undefined}:{},s*DPR);
 blitSprite(g,sp,x,y,s)}
/* ---------- a room's fixtures (27 Nov 2026): fixed in the room, laid out once ----------
   Lights and pillars, pictures, shelves and windows, statues and the shop, planters, greenhouse beds and plants, armchairs
   and side tables, beds, nightstands and mobiles, the stove, the kitchen island and the campfire each have one place in the
   room (plan metres, p), worked out once from the room's number in its canonical view and kept (FIXT). Wall things also
   keep which wall they hang on (nrm, the wall's outward direction). Seen from any side the room is the same: a picture on
   the wall ahead is drawn flat on the far wall, one behind you is out of sight. fixView(n) gives each its x, z for the way
   you face now (worked out once per view, not every frame). Ground: the greenhouse beds, path and grass, also fixed. */
const FIXT={};
function fixturesOf(n){rTouch("FIXT",n);if(FIXT[n])return FIXT[n];const RT=roomType(n),HS=Object.assign({},hallStyle(n),ROOMLOOK[RT]||{}),Fc=canonF(n),fr=vframe(n,Fc),G=roomGeo(n,Fc),XS=G.RW/1.5,ZS=G.RL/13,HW=1.5,
 vc=viewOf(n,Fc),slots=doorSlots(vc.doors,ZS,XS),busy=(s,a,b)=>slots.some(([ss,z0])=>ss===s&&z0<b&&z0+.95>a),busyR=(s0,a,b)=>slots.some(([ss,z0])=>ss===s0&&z0*ZS<b&&z0*ZS+.95>a),
 /* (2 Dec 2026) rule: nothing stands in front of a doorway. Each doorway keeps a clear patch 1.2 m into the room and
    a little wider than the door (zones, plan metres in this frame); inFront(x,z,hx,hz) asks if a footprint touches one */
 zones=slots.map(([s0,u])=>s0===1||s0===-1?[s0>0?G.RW-1.2:-G.RW,s0>0?G.RW:-G.RW+1.2,u*ZS-.1,u*ZS+1.05]:[u*XS-.6,u*XS+.6,s0===0?G.RL-1.2:0,s0===0?G.RL:1.2]),
 inFront=(x,z,hx,hz)=>zones.some(([x0,x1,z0,z1])=>x+hx>x0&&x-hx<x1&&z+hz>z0&&z-hz<z1),
 L=[],R0=fr.R,wall=(s,zm,o)=>L.push(Object.assign({wall:1,nrm:[s*R0[0],s*R0[1]],p:toP(fr,s*G.RW,zm)},o)),floor=(xm,zm,o)=>L.push(Object.assign({p:toP(fr,xm,zm),cx:xm,cz:zm},o)),inward=s=>[-s*R0[0],-s*R0[1]];
 L.ground=[];
 /* lights, each on a pillar (no pillars in the glass greenhouse) */
 for(const zw of[2,6,9,12])for(const s of[-1,1])if(!busy(s,zw-.05,zw+.25))wall(s,zw*ZS,{kind:"pillar",len:.2});
 /* pictures, bookshelves and windows */
 {const free=[[-1,2.5,3.7],[1,2.9,4.1],[-1,4.4,5.6],[1,4.7,5.9],[-1,6.6,7.8],[1,6.9,8.1]].filter(([s0,a,b])=>!busy(s0,a,b)),art=hallArt(lvl(n),free.length),put=(s0,a,b,o)=>wall(s0,(a+b)/2*ZS,Object.assign({len:(b-a)*ZS},o));
  if(RT==="library")free.forEach(([s0,a,b],i)=>put(s0,a,b,i%3===2&&art[i]?{kind:"painting",id:art[i]}:{kind:"shelf",seed:n*10+i}));
  else if(RT==="bedroom")free.slice(0,2).forEach(([s0,a,b],i)=>{const o=bedLayout(n).shelf&&i===0?{kind:"shelf",seed:n*10+i}:art[i]?{kind:"painting",id:art[i]}:null;if(o)put(s0,a,b,o)});
  else if(RT==="corridor")free.slice(0,art.length).forEach(([s0,a,b],i)=>put(s0,a,b,HS.win&&i%2===1?{kind:"window"}:{kind:"painting",id:art[i]}))}
 /* two great minds, or in a greenhouse the blue statue shop in one of their places */
 {const m=mindOf(n),sh=RT!=="greenhouse"?null:!busy(1,9.6,10.8)?1:!busy(-1,9.0,10.2)?-1:2;
  if(sh===2)floor(1.08*XS,11.7*ZS,{kind:"shop",s:1});
  if(sh===-1)floor(-1.08*XS,9.6*ZS,{kind:"shop",s:-1});else if(sh===1)floor(1.08*XS,10.2*ZS,{kind:"shop",s:1});
  /* one statue, only in a statue room: on the left, or the right if the left is taken */
  if(m){if(sh!==-1&&!busy(-1,9.0,10.2))floor(-1.08*XS,9.6*ZS,{kind:"statue",s:-1,who:m});else if(sh!==1&&!busy(1,9.6,10.8))floor(1.08*XS,10.2*ZS,{kind:"statue",s:1,who:m});else floor(-1.08*XS,11.4*ZS,{kind:"statue",s:-1,who:m})}}
 /* planters either side of each glass door */
 vc.doors.forEach((d,i)=>{const[s,z0]=slots[i];if(!isGreen(d.id)||!window.PLANTS||(s!==1&&s!==-1))return;[[z0-.18,0],[z0+1.13,1]].forEach(([zw,j])=>floor(s*(HW-.28)*XS,zw*ZS,{kind:"planter",id:d.id,j}))});
 if(RT==="greenhouse"&&window.PLANTS){const PL=PLANTS.list,R=rng(n*53+1),ps=[0,1,2,3,4].map(()=>PL[Math.floor(R()*PL.length)]);if(PLANTS.byId.potato&&rng(n*97+5)()<.5)ps[0]=PLANTS.byId.potato;
  for(let z=.8;z<12.6;z+=.55)for(const s of[-1,1]){if(busy(s,z-.3,z+.3))continue;const pl=ps[Math.floor(R()*ps.length)],x=s*(HW-.28+(R()-.5)*.1),seed=Math.floor(R()*1e5),sz=.55+R()*.35;floor(x*XS,z*ZS,{kind:"plant",pl,seed,sz,key:n+":"+seed})}
  /* the ground: a dirt bed along each wall, a flagstone path down the middle, grass tufts */
  const Rg=rng(n*31+5),pts=(x0,x1,z0,z1)=>[toP(fr,x0,z0),toP(fr,x1,z0),toP(fr,x1,z1),toP(fr,x0,z1)];
  for(const s of[-1,1])L.ground.push({kind:"bed",pts:pts(s*G.RW,s*(G.RW-.55*XS),0,G.RL),col:[92,66,44]});
  for(let z=.2;z<G.RL;z+=.42)for(let k=0;k<2;k++){const x0=(-.5+k*.5+(Rg()-.5)*.06)*XS,x1=x0+(.44+(Rg()-.5)*.05)*XS,z0=z+(Rg()-.5)*.04,z1=z+.36+(Rg()-.5)*.04,c=BANDSTONE[roomBand(n)].pal[Math.floor(Rg()*4)].map(v=>v*(.9+Rg()*.15));L.ground.push({kind:"tile",pts:pts(x0,x1,z0,z1),col:c})}
  for(let i=0;i<160;i++){const z=Rg()*G.RL,x=(Rg()<.5?-1:1)*(.55+Rg()*.38)*XS;L.ground.push({kind:"tuft",pts:[toP(fr,x,z)],col:Rg()<.5?[110,160,70]:[70,120,50]})}
  floor(0,Math.min(3.4,G.RL*.4),{kind:"campfire"})}
 if(RT==="library"&&window.FURNITURE)[[-1,5.0],[1,8.4],[-1,11.4],[1,3.2]].forEach(([s,z],i)=>{if(busy(s,z-.5,z+1.2))return;floor(s*(G.RW-.26),(z+.75)*ZS,{kind:"table",seed:n+i,top:.63});floor(s*(G.RW-.4),z*ZS,{kind:"chair",seed:n*7+i,face:inward(s),key:n+":c"+i})});
 if(RT==="kitchen"){const K=kitchenOf(n),lo=-1.62,hi=K.shelf?1.6:.66; /* lo: the dish shelf on the left */let sx=null;
  for(let t=0;t<=60&&sx==null;t++){const x=(t%2?-1:1)*Math.ceil(t/2)*.1;if(x+lo>=-G.RW+.05&&x+hi<=G.RW-.05&&!inFront(x+(lo+hi)/2,G.RL-.34,(hi-lo)/2,.4))sx=x}
  if(sx!=null)floor(sx,G.RL-.34,{kind:"stove",shelf:K.shelf});
  else{let put=false;for(const s of[1,-1])for(const z of[G.RL*.75,G.RL*.6,G.RL*.85,G.RL*.45,G.RL*.3])if(!put&&!busyR(s,z-.9,z+.9)&&!inFront(s*(G.RW-.4),z,.4,.9)){floor(s*(G.RW-.4),z,{kind:"stove",shelf:K.shelf});put=true}
   if(!put)floor(0,G.RL-.34,{kind:"stove",shelf:K.shelf})}
  {let s=n%2?-1:1,zc=null;for(let t=0;t<2&&zc==null;t++,s=-s)for(const z of[G.RL*.5,G.RL*.4,G.RL*.6,G.RL*.3,G.RL*.7])if(!busyR(s,z-.85,z+.85)){zc=z;break}if(zc==null){zc=G.RL*.5;s=n%2?-1:1}
   floor(s*(G.RW-.38),zc,{kind:K.island?"island":"ktable",rack:K.rack,top:K.island?.9:.76,along:fr.F})}}
 if(RT==="bedroom"&&window.BEDROOM){const B=bedLayout(n),types=[B.t1,B.t2];
  /* (27 Nov 2026) the beds stand with their headboards against an end wall, facing out into the room, clear of its
     doorways: the far wall if they fit there, else the near one, else one bed fewer. Each bed has a bedside table at
     its side against the same wall. zb is the middle of a 2.05 m bed. */
  const lim=G.RW-.66,doorX=w=>slots.filter(([s0])=>s0===w).map(([,u])=>u*XS),clear=(w,a,b)=>doorX(w).every(u=>u+.5<=a||u-.5>=b)&&a>=-G.RW-.01&&b<=G.RW+.01,
   fit=(w,k)=>{const want=k>1?[-G.RW*.42,G.RW*.42]:[0],beds=[],ns=[];
    for(const x0 of want){let best=null;for(let x=-lim;x<=lim+1e-6;x+=.1){if(!clear(w,x-.66,x+.66)||(Math.abs(x)+.66>G.RW-.3&&busyR(Math.sign(x),w?0:G.RL-2.15,w?2.15:G.RL))||beds.some(b=>Math.abs(b-x)<1.32+.62))continue;if(best==null||Math.abs(x-x0)<Math.abs(best-x0))best=x}if(best==null)return null;beds.push(best)}
    for(const x of beds){const sd=beds.length>1?Math.sign(x)||B.side:B.side;for(const s0 of[sd,-sd]){const nx=x+s0*.9;if(clear(w,nx-.26,nx+.26)&&!beds.some(b=>Math.abs(b-nx)<.66+.25)&&!ns.some(q=>Math.abs(q-nx)<.52)){ns.push(nx);break}}}
    return{w,beds,ns}},
   P=fit(0,B.beds)||fit(9,B.beds)||fit(0,1)||fit(9,1)||{w:0,beds:[0],ns:[B.side*.9]},near=P.w===9,
   zz=z=>near?G.RL-z:z,zb=zz(G.RL-1.05),zn=zz(G.RL-.21),head=near?[-Fc[0],-Fc[1]]:Fc,xs=P.beds;
  xs.forEach((x,i)=>floor(x,zb+i*.001,{kind:"bed",type:types[i],seed:n+i,head}));
  P.ns.forEach((x,i)=>floor(x,zn,{kind:"nightstand",seed:n+(i?2:0),light:i?B.light2:B.light1,top:.6}));
  const mi=types.slice(0,xs.length).findIndex(tp=>tp!=="bunk"&&tp!=="canopy");if(B.mobile&&mi>=0)floor(xs[mi],zz(G.RL-1.0-.01),{kind:"mobile",theme:B.mobile,seed:n});
  if(B.chair){const s=-B.side;for(let z=near?2.6:1.0;z<(near?G.RL-.6:G.RL-2);z+=.3)if(!busyR(s,z-.5,z+.6)){floor(s*(G.RW-.4),z,{kind:"chair",seed:n*7,face:inward(s),key:n+":cb"});break}}}
 /* a place against a side wall, clear of doorways and of other furniture, for a chest (its x, z in this frame) */
 L.wallSpot=(n0,w,R)=>{const ok=(s,z)=>!busyR(s,z-w/2-.1,z+w/2+.1)&&!inFront(s*(G.RW-.32),z,.4,w/2)&&!L.some(o=>!o.wall&&o.cx!=null&&Math.abs(o.cx-s*G.RW)<1.1&&Math.abs(o.cz-z)<w/2+.55);
  const s0=R()<.5?-1:1,z0=1.3+R()*Math.max(.5,G.RL-2.6);for(let t=0;t<40;t++){const s=t%2?-s0:s0,z=clamp(z0+(t>>1)*.3*((t>>1)%2?1:-1)*Math.ceil((t>>1)/2),.6,G.RL-.6);if(ok(s,z))return[s*(G.RW-.32),z]}
  return[s0*(G.RW-.32),z0]};
 {const FOOT={statue:[.45,.45],shop:[.6,.6],table:[.45,.45],chair:[.3,.3],campfire:[.5,.5],island:[.45,.85],ktable:[.45,.85],stove:[.4,.4],plant:[.15,.15]};
  for(let i=L.length-1;i>=0;i--){const o=L[i];if(o.wall||o.cx==null||!FOOT[o.kind]||o.kind==="stove")continue;const[hx,hz]=FOOT[o.kind];if(!inFront(o.cx,o.cz,hx,hz))continue;
   const side=Math.abs(o.cx)>G.RW*.5;let done=false;
   for(let t=1;t<=40&&!done;t++){const d=(t%2?1:-1)*Math.ceil(t/2)*.25,x=side?o.cx:clamp(o.cx+d,-G.RW+hx,G.RW-hx),z=side?clamp(o.cz+d,hz,G.RL-hz):o.cz;
    if(!inFront(x,z,hx,hz)&&!L.some(q=>q!==o&&!q.wall&&q.cx!=null&&Math.abs(q.cx-x)<hx+.3&&Math.abs(q.cz-z)<hz+.3)){o.cx=x;o.cz=z;o.p=toP(fr,x,z);done=true}}
   if(!done&&o.kind!=="statue"&&o.kind!=="shop")L.splice(i,1)}}
 L.inFront=inFront;
 return FIXT[n]=L}
function fixView(n){const F=viewF(n),k=fkey(F),X=fixturesOf(n);if(X._vk===k)return X;const fr=vframe(n,F);
 for(const o of X){const v=toV(fr,o.p);o.x=v.x;o.z=v.z;if(o.wall){const a=vdot(o.nrm,F),b=vdot(o.nrm,fr.R);o.side=b>.5?1:b<-.5?-1:0;o.far=a>.5;o.near=a<-.5}
  if(o.face){o.fs=vdot(o.face,fr.R);o.ff=vdot(o.face,F)}if(o.head){o.hs=vdot(o.head,fr.R);o.hf=vdot(o.head,F)}
  if(o.kind==="bed"){if(Math.abs(o.hs)>.5)o.z-=.5;else{o.x+=.1*o.hs;o.z+=.1*o.hf}} /* the front-view art is flat: stand it nearer its head, so the headboard meets the wall it is against */
  if(o.along)o.end=Math.abs(vdot(o.along,fr.R))<.5}
 for(const g of X.ground)g.v=g.pts.map(p=>toV(fr,p));X._vk=k;return X}
const fixFind=kind=>fixView(hallId).find(o=>o.kind===kind);
/* a picture, shelf or light on the far wall: flat, facing you */
function farFixture(o,pr,col,f,D,XS,t,HS,RT,near){const xl=o.x/XS,w=(o.len||.3)/XS,fw=fwd3(o.x,D);if(fw<.3)return;
 if(o.kind==="pillar"){const p=pr(xl,-.6,D);glow(p[0],p[1],f/fw*.5,.4,[255,190,110]);ctx.fillStyle="#ffd27a";circ(p[0],p[1],Math.max(1.5,f/fw*.04));ctx.fill();return}
 if(o.kind==="window")return;
 /* on the wall behind the view's start the picture reads the right way round from inside the room */
 const sq=o.kind==="shelf"?0:Math.min(w*XS*.92,1.13),ya=o.kind==="shelf"?-1.0:-.72-sq/2,yb=o.kind==="shelf"?1.1:-.72+sq/2,ww=o.kind==="shelf"?w:sq/XS,x0=near?xl+ww/2:xl-ww/2,x1=near?xl-ww/2:xl+ww/2; /* (8 Dec 2026) pictures square, at a set size */if(Math.min(fwd3(x0*XS,D),fwd3(x1*XS,D))<.3)return;
 const at=(u,v)=>pr(x0+(x1-x0)*u,ya+(yb-ya)*v,D),q=[at(0,0),at(1,0),at(1,1),at(0,1)];
 if(o.kind==="shelf"){const img=shelfImg(o.seed);mapOnDoor(img,at,q);if(!scholar())hallHits.push({kind:"shelf",seed:o.seed,poly:q})}
 else{const img=paintPic(o.id,Math.abs(q[3][1]-q[0][1])*DPR);mapOnDoor(img,at,q);ctx.strokeStyle=col([232,184,72],fw);ctx.lineWidth=Math.max(2.5,16/fw);poly(q);ctx.stroke();hallHits.push({poly:q,kind:"art",id:o.id})}
 ctx.fillStyle=`rgba(0,0,0,${clamp(1-Math.exp(-(fw-1)*.15)*1.15,0,.8)})`;poly(q);ctx.fill()}
/* armchairs (27 Nov 2026): every armchair has 1 to 5 coins down the side of its cushion, found once by searching it
   (tap it; Dungeon Crawler). Not yet searched, a book lies open on its arm; once searched, the book is on the cushion. */
S.chairs=S.chairs||{};
const hashStr=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const chairCoins=key=>1+Math.floor(rng(hashStr(key))()*5);
function searchChair(h){if(scholar()){toast("A comfortable armchair, with a book on its arm.");return}if(S.chairs[h.key]){toast("You have already searched this armchair: the book is on the cushion.");return}
 const c=chairCoins(h.key);S.chairs[h.key]=1;S.coins=(S.coins||0)+c;save();sfxChime(true);bagIcon();toast(`You search the armchair and move the book to the cushion: ${c} coin${c>1?"s":""} down the side.`)}
function chairBook(x,y,s,view,mirror,searched){ctx.save();ctx.translate(x,y);if(mirror)ctx.scale(-1,1);const cover="#7a2a24",page="#f1e6c8",line="rgba(60,40,20,.5)";
 const tent=(cx,cy,w,h)=>{ctx.fillStyle=cover;ctx.beginPath();ctx.moveTo(cx-w/2,cy);ctx.lineTo(cx,cy-h);ctx.lineTo(cx+w/2,cy);ctx.closePath();ctx.fill();ctx.fillStyle=page;ctx.beginPath();ctx.moveTo(cx-w/2+w*.08,cy);ctx.lineTo(cx,cy-h*.78);ctx.lineTo(cx+w/2-w*.08,cy);ctx.closePath();ctx.fill();ctx.strokeStyle=line;ctx.lineWidth=Math.max(.6,w*.02);ctx.beginPath();ctx.moveTo(cx,cy-h);ctx.lineTo(cx,cy);ctx.stroke()};
 const closed=(cx,cy,w,h,rot)=>{ctx.save();ctx.translate(cx,cy);ctx.rotate(rot);ctx.fillStyle=page;ctx.fillRect(-w/2,-h,w,h);ctx.fillStyle=cover;ctx.fillRect(-w/2,-h,w*.18,h);ctx.fillRect(-w/2,-h,w,h*.16);ctx.fillRect(-w/2,-h*.16,w,h*.16);ctx.restore()};
 if(view==="side"){if(!searched)tent(s*.2,-s*.72,s*.42,s*.15);else closed(-s*.2,-s*.6,s*.11,s*.36,-.25)}
 else{if(!searched)tent(s*.38,-s*.72,s*.38,s*.14);else closed(0,-s*.58,s*.4,s*.09,0)}
 ctx.restore()}
function drawChair(o,p,k){const view=Math.abs(o.fs)>.5?"side":"front",mirror=view==="side"&&o.fs<0,s=.85*k,done=!!S.chairs[o.key];
 FURNITURE.armchair(ctx,p[0],p[1],s,o.seed,{view,mirror});chairBook(p[0],p[1],s,view,mirror,done);
 hallHits.push({kind:"chair",key:o.key,poly:[[p[0]-s*.55,p[1]-s*1.1],[p[0]+s*.55,p[1]-s*1.1],[p[0]+s*.55,p[1]],[p[0]-s*.55,p[1]]]})}
/* a kitchen counter along a side wall is seen from its end: squeeze it to its depth (0.7 m of its 1.5 m) */
function endOn(o,p,fn){if(!o.end)return fn();ctx.save();ctx.translate(p[0],p[1]);ctx.scale(.46,1);ctx.translate(-p[0],-p[1]);fn();ctx.restore()}
function drawFixtures(addR,pr,P,col,quad,f,CZ,ZN,XS,ZF,t,HS,RT){const X=fixView(hallId),HW=1.5,FY=1.1,CY=-1.75,ZFr=ZF-CZ;
 for(const o of X){
  if(o.wall){
   if(o.far||o.near){const D=o.far?ZFr-.02:-CZ+.02;addR(o.far?ZF-.02:.02,()=>farFixture(o,pr,col,f,D,XS,t,HS,RT,o.near),o.x);continue}
   const s=o.side;
   if(o.kind==="pillar"){addR(o.z,()=>{const z=o.z-CZ;if(fwd3(s*CURG.RW,z)<.25||fwd3(s*CURG.RW,z+.2)<.25)return;if(RT!=="greenhouse"){quad([pr(s*HW,FY,z),pr(s*(HW-.14),FY,z),pr(s*(HW-.14),CY,z),pr(s*HW,CY,z)],col(RT==="library"?[96,62,38]:[140,126,108],z));quad([pr(s*(HW-.14),FY,z),pr(s*(HW-.14),FY,z+.2),pr(s*(HW-.14),CY,z+.2),pr(s*(HW-.14),CY,z)],col(RT==="library"?[80,50,30]:[118,106,90],z))}hallLight(HS.light,pr,f,s,z,t)},s*CURG.RW);continue}
   addR(o.z,()=>{const a=o.z-o.len/2-CZ,b=o.z+o.len/2-CZ;if(Math.min(fwd3(s*CURG.RW,a),fwd3(s*CURG.RW,b))<.25)return;o.kind==="painting"?painting(pr,col,s,a,b,o.id):o.kind==="shelf"?shelfOnWall(pr,col,s,a,b,o.seed):hallWindow(pr,col,s,a,b,t)},s*CURG.RW);continue}
  addR(o.z,()=>{const r=o.z-CZ,fw=fwd3(o.x,r);if(fw<.9)return;const p=P(o.x,FY,r),k=f/fw,xl=o.x/XS;
   switch(o.kind){
    case"statue":statue(pr,f,col,o.s,r,o.who,xl);break;
    case"shop":if(scholar()){const x=xl!=null?xl:o.s*1.08;drawFountain(pr,col,x,r,f/Math.max(.3,fwd3(x*CURG.RW/1.5,r)))}else drawShopStatue(pr,f,col,o.s,r,t,xl);break;
    case"planter":{const a=pr(xl-.17,FY,r),b=pr(xl+.17,FY-.2,r);ctx.fillStyle=col([150,104,70],r);ctx.fillRect(a[0],b[1],b[0]-a[0],a[1]-b[1]);ctx.fillStyle=col([110,74,48],r);ctx.fillRect(a[0],b[1],b[0]-a[0],(a[1]-b[1])*.18);const ps=GPICK(o.id);drawPlantS(ctx,ps[o.j%ps.length],(a[0]+b[0])/2,b[1]+1,k*.75,"mature",o.id*3+o.j);break}
    case"plant":{if(S.picked[o.key])break;const h=o.sz*k,stg=plantStage(o.key,o.seed);drawPlantS(ctx,o.pl,p[0],p[1],h,stg,o.seed,{hill:S.hill[o.key]||0});if(stg==="mature")readyCue(o.pl,o.key,o.seed,p[0],p[1]-h*1.02,h,t);hallHits.push({kind:"plant",key:o.key,pl:o.pl,seed:o.seed,x:o.x,z:o.z,poly:[[p[0]-h*.35,p[1]-h],[p[0]+h*.35,p[1]-h],[p[0]+h*.35,p[1]],[p[0]-h*.35,p[1]]]});break}
    case"table":FURNITURE.sideTable(ctx,p[0],p[1],.5*k,o.seed,{lamp:true,t});break;
    case"chair":drawChair(o,p,k);break;
    case"campfire":KITCHEN.campfire(ctx,p[0],p[1],.55*k,t,{});KITCHEN.cauldron(ctx,p[0],p[1],.55*k,t,{fill:"#6a5030",bubbling:!!(COOK&&COOK.run)});if(!scholar()){hallHits.push({kind:"cook",src:"fire",poly:[[p[0]-.4*k,p[1]-.9*k],[p[0]+.4*k,p[1]-.9*k],[p[0]+.4*k,p[1]+4],[p[0]-.4*k,p[1]+4]]})}break;
    case"stove":if(o.shelf)KITCHEN.shelf(ctx,p[0]+1.1*k,p[1]-1.7*k,.8*k,hallId);{const tidy=scholar()||hanoiDone(hallId),dx=p[0]-1.15*k,dy=p[1]-1.55*k;dishShelf(ctx,dx,dy,k,tidy,hallId,t,!tidy);if(!scholar())hallHits.push({kind:"dishes",poly:[[dx-.7*k,dy-.75*k],[dx+.7*k,dy-.75*k],[dx+.7*k,dy+.25*k],[dx-.7*k,dy+.25*k]]})}glow(p[0],p[1]-.45*k,1.15*k,.42+.05*Math.sin(t*2.3),[255,150,60]);KITCHEN.stove(ctx,p[0],p[1],k*1.3,hallId,{t,open:!!(COOK&&COOK.src==="oven")}); /* (8 Dec 2026) the stove leads the kitchen: larger, with a warm glow */if(!scholar())hallHits.push({kind:"cook",src:"oven",poly:[[p[0]-.6*k,p[1]-.9*k],[p[0]+.6*k,p[1]-.9*k],[p[0]+.6*k,p[1]],[p[0]-.6*k,p[1]]]});break;
    case"island":endOn(o,p,()=>KITCHEN.island(ctx,p[0],p[1],k*.9,hallId,{rack:o.rack}));break;
    case"ktable":endOn(o,p,()=>KITCHEN.table(ctx,p[0],p[1],k*.9,hallId));break;
    case"bed":{const side=Math.abs(o.hs)>.5;BEDROOM.bed(ctx,p[0],p[1],k,o.type,o.seed,side?{view:"side",mirror:o.hs>0}:{view:"front"});break}
    case"nightstand":BEDROOM.nightstand(ctx,p[0],p[1],k,o.seed,{light:o.light,t});break;
    case"mobile":{const q=P(o.x,CY,r);BEDROOM.mobile(ctx,q[0],q[1],1.3*k,o.theme,o.seed,t);break}}},o.x)}}
/* the greenhouse ground, fixed in the room (drawn with the room's walls and floor) */
function drawGround(pr,col,quad,f,CZ,ZN,XS,FY){const X=fixView(hallId);for(const g of X.ground){if(g.kind==="tuft"){const v=g.v[0],r=v.z-CZ,fw=fwd3(v.x,r);if(fw<.5)continue;const p=proj3(v.x,FY,r),h=.06*f/fw;ctx.strokeStyle=col(g.col,fw);ctx.lineWidth=1;ctx.beginPath();for(const kk of[-1,0,1]){ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0]+kk*h*.4,p[1]-h)}ctx.stroke();continue}
 const fws=g.v.map(v=>fwd3(v.x,v.z-CZ));if(Math.max(...fws)<.05)continue;poly3(g.v.map(v=>[v.x,FY-.002,v.z-CZ]),col(g.col,Math.max(.3,Math.min(...fws.filter(x=>x>0).concat([9])))+(g.kind==="bed"?2:0)))}}

/* ---------- the 3D camera (27 Nov 2026) ----------
   Rooms are drawn through a real camera: it stands at (CAM.x, CAM.z) in the view's coordinates (x across, z down the room),
   at eye height, and looks along a heading that can be any angle: the view's facing F turned by VIEW.yaw. Every point is
   turned into the camera's own frame (forward, right) and projected, so turning is a true rotation. Look past 45° and the
   view's facing F moves to the next wall (lookTurn) with yaw taken back by 90°: the camera does not move and the picture
   does not change, because the room (walls, doors, furniture, floor) has the same place in the room whichever F it is
   laid out for. Walls, floor, ceiling and the wall behind you are polygons cut where they pass behind the camera (poly3),
   so the whole room shows from any angle; the floor is drawn as small texture-mapped tiles. CAM3 holds this frame's
   camera; proj3/fwd3 use it. */
const CAM3={C:1,S:0,vx:0,vy:0,f:1,XS:1,EY:0,NEAR:.05};
function setCam3(vx,vy,f,XS,EY){const a=VIEW.yaw;Object.assign(CAM3,{C:Math.cos(a),S:Math.sin(a),vx,vy,f,XS,EY})}
/* x in metres across, z in metres from the camera along the view (z_rel), y down (floor 1.1, ceiling -1.75) */
const cam3=(xm,y,z)=>{const dx=xm-CAM.x;return[z*CAM3.C+dx*CAM3.S,dx*CAM3.C-z*CAM3.S,y]};
const fwd3=(xm,z)=>z*CAM3.C+(xm-CAM.x)*CAM3.S;
const scr3=([fw,rt,y])=>{const d=Math.max(fw,.02);return[CAM3.vx+rt*CAM3.f/d,CAM3.vy+(y+CAM3.EY)*CAM3.f/d]};
const proj3=(xm,y,z)=>scr3(cam3(xm,y,z));
/* a polygon in the room (points [x metres, y, z_rel]), cut at the near plane, filled */
function clip3(P){const N=CAM3.NEAR,out=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ia=a[0]>=N,ib=b[0]>=N;if(ia)out.push(a);if(ia!==ib){const t=(N-a[0])/(b[0]-a[0]);out.push([N,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t])}}return out}
function poly3(pts,fill){const c=clip3(pts.map(p=>cam3(p[0],p[1],p[2])));if(c.length<3)return false;ctx.fillStyle=fill;ctx.beginPath();c.forEach((q,i)=>{const s=scr3(q);i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])});ctx.closePath();ctx.fill();return true}
function line3(a,b){let A=cam3(...a),B=cam3(...b);const N=CAM3.NEAR;if(A[0]<N&&B[0]<N)return;if(A[0]<N||B[0]<N){const t=(N-A[0])/(B[0]-A[0]),M=[N,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t];if(A[0]<N)A=M;else B=M}const p=scr3(A),q=scr3(B);ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1])}
/* the floor as tiles, each a pair of texture-mapped triangles; tiles reaching behind the camera are left out (the floor that
   close is below the bottom of the screen) */
function texTri(img,u,s){const[[u0,v0],[u1,v1],[u2,v2]]=u,[[x0,y0],[x1,y1],[x2,y2]]=s,d=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0);if(Math.abs(d)<1e-9)return;
 const a=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/d,b=((y1-y0)*(v2-v0)-(y2-y0)*(v1-v0))/d,c=((x2-x0)*(u1-u0)-(x1-x0)*(u2-u0))/d,e=((y2-y0)*(u1-u0)-(y1-y0)*(u2-u0))/d;
 const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3,g=p=>[p[0]+(p[0]-cx)*.04+(p[0]>cx?.4:-.4),p[1]+(p[1]-cy)*.04+(p[1]>cy?.4:-.4)];
 ctx.save();ctx.beginPath();ctx.moveTo(...g([x0,y0]));ctx.lineTo(...g([x1,y1]));ctx.lineTo(...g([x2,y2]));ctx.closePath();ctx.clip();ctx.transform(a,b,c,e,x0-a*u0-c*v0,y0-b*u0-e*v0);ctx.drawImage(img,0,0);ctx.restore()}
function drawFloorTiles(F,G,CZ,FY){const img=F.c,ppu=F.ppu,T=.6,nx=Math.ceil(2*G.RW/T),nz=Math.ceil(G.RL/T);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x0=-G.RW+i*T,x1=Math.min(G.RW,x0+T),z0=j*T,z1=Math.min(G.RL,z0+T),c=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],fw=c.map(([x,z])=>fwd3(x,z-CZ));if(Math.min(...fw)<.15)continue;
  const s=c.map(([x,z])=>proj3(x,FY,z-CZ));if(s.every(p=>p[0]<-2)||s.every(p=>p[0]>W+2)||s.every(p=>p[1]>H+2)||s.every(p=>p[1]<-2))continue;
  const u=c.map(([x,z])=>[(x+G.RW)*ppu,z*ppu]);texTri(img,[u[0],u[1],u[2]],[s[0],s[1],s[2]]);texTri(img,[u[0],u[2],u[3]],[s[0],s[2],s[3]]);
}
 /* the floor fades with distance; on a floor, distance depends only on the height on screen, so one gradient does it */
 const c=clip3([[-G.RW,FY,-CZ],[G.RW,FY,-CZ],[G.RW,FY,G.RL-CZ],[-G.RW,FY,G.RL-CZ]].map(p=>cam3(...p)));if(c.length<3)return;const q=c.map(scr3),y0=Math.max(CAM3.vy+1,Math.min(...q.map(p=>p[1]))),y1=H+3;if(y0>=y1)return;
 const gr=ctx.createLinearGradient(0,y0,0,y1);for(let i=0;i<=24;i++){const u=(i/24)**2,y=y0+(y1-y0)*u,d=(FY+CAM3.EY)*CAM3.f/Math.max(.01,y-CAM3.vy);gr.addColorStop(u,`rgba(7,6,10,${(1-Math.min(1,Math.exp(-(d-1)*.15))).toFixed(3)})`)}
 ctx.save();ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.clip();ctx.fillStyle=gr;ctx.fillRect(0,y0,W,y1-y0);ctx.restore()}
/* the room's box: four walls (in one-metre slices, shaded by distance), the ceiling, the floor (tiles, or the greenhouse's
   grass), corridor stonework and ceiling beams */
function drawRoom3(G,CZ,HS,RT,indoor,col,FY,CY,t){const RW=G.RW,RL=G.RL,fog=z=>Math.exp(-(Math.max(.3,z)-1)*.15),shade=(c,z)=>col(c,Math.max(.3,z)),z0=-CZ,z1=RL-CZ,
  walls=[[[-RW,z0],[-RW,z1],HS.wl],[[RW,z1],[RW,z0],HS.wr],[[-RW,z1],[RW,z1],HS.far],[[RW,z0],[-RW,z0],HS.far.map(v=>v*.96)]];
 for(const[a,b,c]of walls){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L));for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n,p0=[a[0]+(b[0]-a[0])*u0,a[1]+(b[1]-a[1])*u0],p1=[a[0]+(b[0]-a[0])*u1,a[1]+(b[1]-a[1])*u1];
  poly3([[p0[0],CY,p0[1]],[p1[0],CY,p1[1]],[p1[0],FY,p1[1]],[p0[0],FY,p0[1]]],shade(c,fwd3((p0[0]+p1[0])/2,(p0[1]+p1[1])/2)))}}
 for(let z=0;z<RL;z+=1)for(let x=-RW;x<RW;x+=1.5){const xb=Math.min(RW,x+1.5),zb=Math.min(RL,z+1);poly3([[x,CY,z-CZ],[xb,CY,z-CZ],[xb,CY,zb-CZ],[x,CY,zb-CZ]],shade(HS.ce,fwd3((x+xb)/2,(z+zb)/2-CZ)))}
 if(!indoor){const q=RW/2;for(let z=0;z<RL;z+=1)for(let i=0;i<4;i++){const xa=-RW+i*q,zb=Math.min(RL,z+1);poly3([[xa,FY,z-CZ],[xa+q,FY,z-CZ],[xa+q,FY,zb-CZ],[xa,FY,zb-CZ]],shade((i+z)%2?HS.fa:HS.fb,fwd3(xa+q/2,z+.5-CZ)))}}
 if(RT==="corridor"){ctx.strokeStyle="rgba(0,0,0,.24)";ctx.lineWidth=1;ctx.beginPath();for(let y=FY-.4;y>CY;y-=.4){for(const s of[-1,1])line3([s*RW,y,z0],[s*RW,y,z1]);line3([-RW,y,z1],[RW,y,z1]);line3([-RW,y,z0],[RW,y,z0])}ctx.stroke();
  ctx.strokeStyle="rgba(40,28,20,.8)";ctx.lineWidth=2;ctx.beginPath();for(let z=2;z<RL;z++)line3([-RW,CY,z-CZ],[RW,CY,z-CZ]);ctx.stroke()}}

/* ---------- halls ---------- */
let hallHits=[],hallId=1;
/* one door for each proposition that relies on this one, nearest first, alternating walls and kept clear of the torch pillars */
function drawHall(t){lookStep();guideStep();const[vx,vy,f]=hallCentre(),HW=1.5,FY=1.1,CY=-1.75,ZN=.4,RT0=roomType(hallId),G=CURG=roomGeo(hallId,RT0),ZF=G.RL,XS=G.RW/1.5,ZS=G.RL/13;
/* the camera walks (WASD, arrows, a controller, or tap the floor); everything below works in depth from the camera */
hallMove();if(!(S.been||(S.been={}))[hallId]){S.been[hallId]=1;LOOTC.t=-1e9}const EY=PLY.y-landDip(),CZ=CAM.z,Zr=z=>z-CZ,Zp=z=>z*ZS-CZ;setCam3(vx,vy,f,XS,EY);const pr=(x,y,z)=>proj3(x*XS,y,z),RT=RT0,P=(xr,y,z)=>proj3(xr,y,z),indoor=RT!=="greenhouse";
const fog=z=>Math.exp(-(z-1)*.15),col=(c,z,k=1)=>`rgb(${c.map(v=>Math.round(clamp(v*fog(z)*k,0,255))).join(",")})`,quad=(q,c)=>{ctx.fillStyle=c;poly(q);ctx.fill()};
hallHits=[];const HS=Object.assign({},hallStyle(hallId),ROOMLOOK[RT]||{}),ZFr=Zr(ZF),RVc=curView(),farD=RVc.doors.some(d=>d.wall==="far"),mid=hasLock(hallId)||RT0==="kitchen",FSL=doorSlots(RVc.doors,ZS,XS),farXs=FSL.filter(q=>q[0]===0).map(q=>q[1]).concat(fixView(hallId).filter(o=>o.wall&&o.far).map(o=>o.x/XS)),mx=!mid||!farXs.length?0:[0,.85,-.85,.45,-.45].reduce((b,c)=>Math.min(...farXs.map(x=>Math.abs(x-c)))>Math.min(...farXs.map(x=>Math.abs(x-b)))+.01?c:b),mk=farD&&mid?.8:1;
/* the room itself (walls, floor, ceiling, the room's figure) only changes when you move or turn, so it is drawn once per view and kept */
hallBG([hallId,RT,W,H,DPR,CAM.x.toFixed(3),CZ.toFixed(3),EY,RVc.F,Math.round(VIEW.yaw*600),Math.round(vy)].join("|"),()=>{ctx.fillStyle="#07060a";ctx.fillRect(0,0,W,H);
drawRoom3(G,CZ,HS,RT,indoor,col,FY,CY,t);
if(indoor)drawFloorTiles(indoorFloor(hallId,RT,G,!!HS.rug),G,CZ,FY+0);
roomSurfaces(RT,pr,col,quad,f,Zr,t);
/* the room's own finished figure hangs on the wall at the end of its length */
if(hasLock(hallId)&&RT0!=="kitchen"){const xa=mx-.65*mk/XS,xb=mx+.65*mk/XS, /* (8 Dec 2026) square, not stretched by the room's width */ya=.05-1.3*mk,yb=.05,c4=[[xa,ya],[xb,ya],[xb,yb],[xa,yb]];if(Math.min(fwd3(xa*XS,ZFr),fwd3(xb*XS,ZFr))>.3){const at=(u,v)=>pr(xa+(xb-xa)*u,ya+(yb-ya)*v,ZFr-.01),q=c4.map(([x,y])=>pr(x,y,ZFr-.01)),fr=[pr(xa-.07,ya-.08,ZFr-.005),pr(xb+.07,ya-.08,ZFr-.005),pr(xb+.07,yb+.08,ZFr-.005),pr(xa-.07,yb+.08,ZFr-.005)];
 quad(fr,col([228,182,76],ZFr));ctx.save();ctx.globalAlpha=Math.min(1,fog(ZFr)*1.3);mapOnDoor(artCanvas(hallId),at,q);ctx.restore();hallHits.push({poly:q,kind:"art",id:hallId})}}});
/* things along the walls, drawn far to near; anything behind the camera is left out */
/* drawn far to near by distance along the way you look (the camera's forward); each part leaves out what is behind you */
const obj=[],add=(z,d,len=.2,xm)=>obj.push({z:fwd3(xm!=null?xm:CAM.x,Zp(z)),d}),addR=(z,d,xm)=>obj.push({z:fwd3(xm!=null?xm:CAM.x,z-CZ),d});const kids=RVc.doors.map(d=>d.id),slots=FSL,busy=(s,a,b)=>slots.some(([ss,z0])=>ss===s&&z0<b&&z0+.95>a);
kids.forEach((id,i)=>{const[s,z0]=slots[i],gh=isGreen(id);if(s===0||s===9){const zz=s===0?ZFr-.01:-CZ+.01;obj.push({z:fwd3(z0*XS,zz),d:()=>hallDoor(pr,f,col,s,zz,id,t,gh,z0)});return}obj.push({z:fwd3(s*G.RW,Zp(z0)+.475),d:()=>hallDoor(pr,f,col,s,Zp(z0),id,t,gh)})});
{const busyR=(s0,a,b)=>slots.some(([ss,z0])=>ss===s0&&z0*ZS<b&&z0*ZS+.95>a),dtH=Math.min(.05,(now()-lastT)/1000);ledgeOf(hallId,busyR);DOORZ={};kids.forEach((id,i)=>DOORZ[id]=slots[i][0]===0?ZF-.3:slots[i][0]===9?0:slots[i][1]*ZS+.475);MMD.doors=kids.map((id,i)=>({id,s:slots[i][0],z:slots[i][1]*ZS,x:slots[i][1],open:doorState(id)==="open"}));
 drawLedge(addR,P,f,CZ);drawTraps(addR,P,f,CZ,t);drawMob(addR,P,f,CZ,t);if(!fade&&!paused()){trapTick();mobTick(dtH)}}
/* everything in the room has its place in it (fixturesOf): the same whichever way you face */
drawFixtures(addR,pr,P,col,quad,f,CZ,ZN,XS,ZF,t,HS,RT);drawRoomItems(addR,P,f,CZ,t);
obj.sort((a,b)=>b.z-a.z).forEach(o=>o.d());
ctx.drawImage(vignette(),0,0,W,H);if(ghostOn()){ctx.fillStyle="rgba(170,210,255,.13)";ctx.fillRect(0,0,W,H)}drawFX(P,f,CZ,t);if(!BP)drawCornerMap(t);if(looking()){ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(W/2-9,H/2);ctx.lineTo(W/2-3,H/2);ctx.moveTo(W/2+3,H/2);ctx.lineTo(W/2+9,H/2);ctx.moveTo(W/2,H/2-9);ctx.lineTo(W/2,H/2-3);ctx.moveTo(W/2,H/2+3);ctx.lineTo(W/2,H/2+9);ctx.stroke()}if(!LOOKHINT&&t>1.2){LOOKHINT=true;if(!S.lookHint){S.lookHint=1;save();if(!matchMedia("(pointer:coarse)").matches)toast(EN.l10n.t("look_hint"))}}if(BP)drawBlueprint(t)}
let HBG=null,VIG=null;
function hallBG(key,draw){if(HBG&&HBG.key===key&&!HBG.low){ctx.drawImage(HBG.c,0,0,W,H);for(const h of HBG.hits)hallHits.push(h);return}
 /* while you walk the room is redrawn at a lower resolution; the moment you stop it is drawn sharp again */
 const low=!!HBG&&HBG.key!==key&&HBG.id===hallId&&DPR>1,r=low?1:DPR,c=document.createElement("canvas");c.width=Math.round(W*r);c.height=Math.round(H*r);const g=c.getContext("2d");g.setTransform(r,0,0,r,0,0);const keep=ctx,n0=hallHits.length;ctx=g;try{draw()}finally{ctx=keep}
 HBG={c,id:hallId,low,key:!hasLock(hallId)||roomType(hallId)==="kitchen"||ART[hallId]?key:null,hits:hallHits.slice(n0)};ctx.drawImage(c,0,0,W,H)} /* kept only once the far wall's figure has loaded */
function vignette(){const k=W+"|"+H+"|"+DPR;if(VIG&&VIG.k===k)return VIG.c;const c=document.createElement("canvas");c.width=Math.round(W*DPR);c.height=Math.round(H*DPR);const g=c.getContext("2d");g.setTransform(DPR,0,0,DPR,0,0);
 const vg=g.createRadialGradient(W/2,H*.47,Math.min(W,H)*.25,W/2,H*.47,Math.max(W,H)*.8);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.65)");g.fillStyle=vg;g.fillRect(0,0,W,H);VIG={k,c};return c}
function doorGo(h){if(h.st==="amber"){if(hasLock(h.id))openLock(h.id);else{sfxChime(false);toast("This lock is still being made.")}}else if(h.st==="open"){if(h.id===0){crossWay(hallId,0);hallStack=[];fadeTo("doors",700)}else enterHall(h.id)}}
/* (27 Nov 2026) a lock door that is not yet open is drawn like the temple's front doors: a carved wooden leaf with a brass
   frame and two iron bands with studs (drawn once, leafCanvas), mapped onto the doorway in perspective, with the big bronze
   lock plate in the middle showing the proposition's starting figure. An open doorway is dark: that room is unlocked. */
let LEAFC=null;
function leafCanvas(){if(LEAFC)return LEAFC;const w=200,h=420,c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
 const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,"#4a2f1b");gr.addColorStop(.5,"#6a4428");gr.addColorStop(1,"#40281a");g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle="rgba(0,0,0,.35)";g.lineWidth=2;for(let k=1;k<5;k++){g.beginPath();g.moveTo(w*k/5,0);g.lineTo(w*k/5,h);g.stroke()}
 g.strokeStyle="rgba(30,15,5,.18)";g.lineWidth=1;for(let k=0;k<26;k++){const xx=w*((k*.383)%1);g.beginPath();g.moveTo(xx,0);g.bezierCurveTo(xx+6,h*.3,xx-6,h*.6,xx+3,h);g.stroke()}
 g.strokeStyle="#a77a3a";g.lineWidth=Math.max(3,w*.03);g.strokeRect(w*.05,h*.03,w*.9,h*.94);
 for(const yy of[.3,.86]){g.fillStyle="#2d2a27";g.fillRect(0,h*yy,w,h*.03);g.fillStyle="#8a8278";for(let k=0;k<6;k++){g.beginPath();g.arc(w*(k+.5)/6,h*(yy+.015),Math.max(2,w*.013),0,7);g.fill()}}
 return LEAFC=c}
function mapOnDoor(img,at,clip){const a=at(.5,0),b=at(.5,1);if(dist(a,b)<6)return;const iw=img.width,ih=img.height,N=8;ctx.save();poly(clip);ctx.clip();
 for(let i=0;i<N;i++){const u0=i/N,u1=(i+1)/N,TL=at(u0,0),TR=at(u1,0),BL=at(u0,1),ux=[(TR[0]-TL[0])/(iw/N),(TR[1]-TL[1])/(iw/N)],vy=[(BL[0]-TL[0])/ih,(BL[1]-TL[1])/ih];
  ctx.save();poly([TL,at(Math.min(1,u1+.01),0),at(Math.min(1,u1+.01),1),BL]);ctx.clip();ctx.transform(ux[0],ux[1],vy[0],vy[1],TL[0]-ux[0]*u0*iw,TL[1]-ux[1]*u0*iw);const sx=Math.max(0,Math.floor(u0*iw)-1),sw=Math.min(iw-sx,Math.ceil(iw/N)+4);ctx.drawImage(img,sx,0,sw,ih,sx,0,sw,ih);ctx.restore()}
 ctx.restore()}
/* (27 Nov 2026) every doorway looks like the room it leads to, so doors are easy to tell apart: its outline (square
   corridor door, round library arch, low bedroom door, broad kitchen arch, pointed glass greenhouse arch), its frame
   colour, a sign over it (the room's mark, and the lock's number for a lock room), and, when it is open, a glimpse of
   that room's colour through it. The way out to the front doors is a tall double arch with daylight. A door on the way to
   the marker you set on the map is lit amber, with a beacon over it (GUIDE). */
const DSTYLE={corridor:{shape:"square",frame:[150,136,116],glow:[150,140,120],mark:"corridor"},library:{shape:"round",frame:[96,58,32],glow:[120,70,40],mark:"library"},
 bedroom:{shape:"low",frame:[206,190,160],glow:[190,150,120],mark:"bedroom"},kitchen:{shape:"broad",frame:[170,96,52],glow:[200,200,200],mark:"kitchen"},
 greenhouse:{shape:"pointed",frame:[96,140,90],glow:[110,170,100],mark:"greenhouse"},out:{shape:"round",frame:[190,170,130],glow:[255,220,160],mark:"out"}};
function doorShape(shape,M,z0,ar,FY,top){const pts=[M(FY,z0)],N=12,u=k=>z0+k/N*2*ar;
 if(shape==="square"||shape==="low"){const yT=shape==="low"?top+.12:top-ar*.6;pts.push(M(yT,z0),M(yT,z0+2*ar))}
 else if(shape==="broad"){for(let k=0;k<=N;k++){const a=Math.PI*k/N;pts.push(M(top-.1-Math.sin(a)*ar*.38,u(k)-0))}}
 else if(shape==="pointed"){for(let k=0;k<=N;k++){const x=k/N,h=1-Math.pow(Math.abs(2*x-1),1.6);pts.push(M(top-.05-h*ar*1.25,u(k)))}}
 else for(let k=0;k<=N;k++){const a=Math.PI*k/N;pts.push(M(top-Math.sin(a)*ar*.9,z0+(1-Math.cos(a))*ar))}
 pts.push(M(FY,z0+2*ar));return pts}
function doorSign(kind,x,y,r,num){ctx.save();ctx.translate(x,y);ctx.fillStyle="rgba(245,232,200,.92)";ctx.strokeStyle="#4a3420";ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-r*1.5,-r,r*3,r*2,r*.35);else ctx.rect(-r*1.5,-r,r*3,r*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle="#3a2a18";ctx.fillStyle="#3a2a18";ctx.lineWidth=Math.max(1,r*.14);const q=r*.62,ox=num&&kind!=="none"?-r*.62:0;ctx.translate(ox,0);ctx.beginPath();
 if(kind==="library"){ctx.rect(-q*.9,-q*.6,q*.8,q*1.3);ctx.rect(q*.1,-q*.6,q*.8,q*1.3);ctx.stroke()}
 else if(kind==="bedroom"){ctx.rect(-q,0,q*2,q*.45);ctx.moveTo(-q,-q*.6);ctx.lineTo(-q,q*.7);ctx.moveTo(q,q*.45);ctx.lineTo(q,q*.7);ctx.stroke();ctx.fillRect(-q*.85,-q*.35,q*.6,q*.35)}
 else if(kind==="kitchen"){ctx.arc(0,q*.1,q*.7,0,Math.PI);ctx.closePath();ctx.fill();ctx.fillRect(-q*.9,-q*.2,q*1.8,q*.18);ctx.beginPath();ctx.moveTo(-q*.3,-q*.5);ctx.quadraticCurveTo(-q*.1,-q*.8,-q*.3,-q*1.05);ctx.moveTo(q*.2,-q*.5);ctx.quadraticCurveTo(q*.4,-q*.8,q*.2,-q*1.05);ctx.stroke()}
 else if(kind==="greenhouse"){ctx.fillStyle="#3a7a2a";ctx.ellipse(0,0,q*.45,q*.9,.6,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(-q*.5,q*.7);ctx.lineTo(q*.4,-q*.6);ctx.stroke()}
 else if(kind==="out"){ctx.fillStyle="#d99a1a";ctx.arc(0,0,q*.45,0,7);ctx.fill();for(let k=0;k<8;k++){const a=k*Math.PI/4;ctx.moveTo(Math.cos(a)*q*.6,Math.sin(a)*q*.6);ctx.lineTo(Math.cos(a)*q*.95,Math.sin(a)*q*.95)}ctx.stroke()}
 else if(kind==="none"){}
 else{ctx.moveTo(-q,q*.7);ctx.lineTo(q,q*.7);ctx.moveTo(-q*.55,q*.7);ctx.lineTo(-q*.55,-q*.6);ctx.moveTo(q*.55,q*.7);ctx.lineTo(q*.55,-q*.6);ctx.moveTo(-q,-q*.6);ctx.lineTo(q,-q*.6);ctx.stroke()}
 ctx.translate(-ox,0);if(num&&kind==="none"){ctx.fillStyle="#3a2a18";ctx.font=`700 ${r*1.05}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(num,0,r*.08);ctx.textBaseline="alphabetic";ctx.textAlign="left"}else if(num){ctx.fillStyle="#3a2a18";ctx.font=`700 ${r*1.1}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(num,r*.62,r*.08);ctx.textBaseline="alphabetic";ctx.textAlign="left"}ctx.restore()}
function hallDoor(pr,f,col,s,z0,id,t,gh,xc){if(statueDoor(id)&&solved(id)&&!scholar())return hallAlcove(pr,f,col,s,z0,id,xc);const HW=1.5,FY=1.1,top=-.5,ar=.475,near=s===9,far=s===0||near,XSd=CURG.RW/1.5,zc=z0+ar,st=doorState(id),kind=id===0?"out":roomType(id),DS=DSTYLE[kind]||DSTYLE.corridor,
 M=(y,z)=>far?pr((xc||0)+(-ar+(z-z0))/XSd,y,z0):pr(s*HW,y,z),pts=doorShape(DS.shape,M,z0,ar,FY,top),guide=GUIDE.next===id;gh=gh&&st==="open";
 const cx3=far?[(xc||0)-ar/XSd,(xc||0)+ar/XSd].map(x=>[x*XSd,z0]):[[s*HW*XSd,z0],[s*HW*XSd,z0+2*ar]],fws=cx3.map(([x,z])=>fwd3(x,z));if(Math.min(...fws)<.45)return; /* part of it is behind you, or right beside you */
 const zd=Math.max(.3,(fws[0]+fws[1])/2);
if(st==="amber"||guide){ctx.save();ctx.globalCompositeOperation="lighter";const c=M(.1,zc),pu=Math.sin(t*(guide?5:3));glow(c[0],c[1],(guide?1.9:1.7)*f/zd,(guide?.5:.4)+.12*pu,[255,170,60]); /* (8 Dec 2026) 60-30-10: the accent wider */const fl=far?pr(xc||0,FY,z0+(near?.5:-.5)):pr(s*1.05,FY,zc);ctx.fillStyle=`rgba(255,170,70,${(guide?.28:.2)+.05*pu})`;ctx.beginPath();ctx.ellipse(fl[0],fl[1],.8*f/zd,.16*f/zd,0,0,7);ctx.fill();ctx.restore()}
if(st==="open"){const a=M(top,zc),b=M(FY,zc),g=ctx.createLinearGradient(a[0],a[1],b[0],b[1]),c=DS.glow;g.addColorStop(0,"#0d0908");g.addColorStop(1,`rgba(${c.map(v=>Math.round(v*.45*fog0(zd))).join(",")},1)`);ctx.fillStyle=g}else ctx.fillStyle=col(kind==="library"?[86,52,30]:kind==="bedroom"?[150,120,90]:kind==="kitchen"?[120,70,40]:[104,68,40],zd);poly(pts);ctx.fill();
if(gh){ctx.fillStyle="rgba(120,200,140,.35)";poly(pts);ctx.fill();ctx.strokeStyle="rgba(230,255,235,.55)";ctx.lineWidth=Math.max(1,.02*f/zd);for(const zz of[.33,.66]){ctx.beginPath();ctx.moveTo(...M(FY,z0+zz*2*ar));ctx.lineTo(...M(top-.35,z0+zz*2*ar));ctx.stroke()}for(const yy of[.5,-.1]){ctx.beginPath();ctx.moveTo(...M(yy,z0));ctx.lineTo(...M(yy,z0+2*ar));ctx.stroke()}{const ps=GPICK(id);ctx.save();poly(pts);ctx.clip();ps.forEach((pl,i)=>{const zz=z0+(i+.6)/(ps.length+.2)*2*ar,b=M(FY,zz),k=f/(far?zd:Math.max(.3,fwd3(s*HW*XSd,zz)));drawPlantS(ctx,pl,b[0],b[1],k*(.85+.3*((i*37)%3)/2),"mature",id*10+i)});ctx.restore();ctx.fillStyle="rgba(190,235,210,.16)";poly(pts);ctx.fill()}}
if(kind==="kitchen"&&st==="open"){const q=[M(FY,z0),M(FY,z0+2*ar),M(FY+.0,z0+2*ar)];ctx.fillStyle="rgba(240,240,240,.18)";for(let k=0;k<6;k+=2){const a=M(FY-.02,z0+k/6*2*ar),b=M(FY-.02,z0+(k+1)/6*2*ar),c=M(FY-.22,z0+(k+1)/6*2*ar),d=M(FY-.22,z0+k/6*2*ar);poly([a,b,c,d]);ctx.fill()}}
if(st!=="open"){const yT=top-ar*.9;ctx.save();ctx.globalAlpha=Math.min(1,fog0(zd)*1.25);mapOnDoor(leafCanvas(id),(u,v)=>M(yT+v*(FY-yT),s<=0?z0+u*2*ar:z0+2*ar-u*2*ar),pts);ctx.restore()}
{const yT=top-ar*.9,at=(u,v)=>M(yT+v*(FY-yT),s<=0?z0+u*2*ar:z0+2*ar-u*2*ar),aspect=Math.round((FY-yT)/(2*ar)*20)/20;if(id>0&&id<100)vineOnWall(id,at,pts,aspect,[.5,(.18-yT)/(FY-yT)]);
/* the lock plate goes on after the vines (27 Nov 2026): they grow round it, so every lock's proposition shows in Dungeon Crawler too */
if(st!=="open"){const c=M(.1,z0+ar),dz=zd,r=.27*f/dz;ctx.save();ctx.translate(c[0],c[1]);ctx.scale(far?1:.55,1);if(st==="amber"){ctx.save();ctx.globalCompositeOperation="lighter";glow(0,0,r*2.4,.6+.25*Math.sin(t*3),[255,190,70]);ctx.restore()}drawPlate(0,0,r);if(st==="amber"){ctx.strokeStyle=`rgba(255,210,90,${.7+.3*Math.sin(t*3)})`;ctx.lineWidth=Math.max(2,r*.1);ctx.beginPath();ctx.arc(0,0,r*1.18,0,7);ctx.stroke()}if(r>9){lockFace(id,0,0,r*FK);plateLabel(id,0,0,r)}else{ctx.fillStyle="#3a2410";ctx.font=`700 ${Math.max(6,r*.8)}px 'Josefin Sans',system-ui,sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(id,0,0);ctx.textAlign="left";ctx.textBaseline="alphabetic"}if(st==="covered")coverPlate(r);ctx.restore()}if(id===0){ctx.fillStyle="rgba(255,210,150,.18)";poly(pts);ctx.fill()}
ctx.strokeStyle=guide?`rgba(255,${170+Math.round(50*Math.sin(t*5))},40,1)`:col(DS.frame,zd);ctx.lineWidth=Math.max(2,(guide?.11:.07)*f/zd);poly(pts);ctx.stroke();
{const sp=M(top-ar*1.25-.12,zc),r=Math.max(4,.12*f/zd);if(r>4.5){ctx.save();if(!far)ctx.translate(sp[0],sp[1]),ctx.scale(.6,1),ctx.translate(-sp[0],-sp[1]);doorSign(id>0&&id<100&&st!=="open"?"none":DS.mark,sp[0],sp[1],r,id>0&&id<100?(st!=="open"?"1.":"")+id:"");ctx.restore()}}
if(guide){const b=M(top-ar*1.25-.5,zc),k=f/zd;ctx.save();ctx.globalCompositeOperation="lighter";glow(b[0],b[1],.5*k,.5+.3*Math.sin(t*5),[255,190,60]);ctx.restore();ctx.fillStyle="#ffc23a";ctx.beginPath();ctx.moveTo(b[0],b[1]+.16*k);ctx.lineTo(b[0]-.1*k,b[1]);ctx.lineTo(b[0]+.1*k,b[1]);ctx.closePath();ctx.fill()}
hallHits.push({poly:pts,kind:"door",id,st,map:at,gh})}}
/* a solved prime lock (house v3): no door, an alcove in the wall with its great mind's statue, broken until rebuilt */
function hallAlcove(pr,f,col,s,z0,id,xc){const HW=1.5,FY=1.1,top=-.5,ar=.475,far=s===0||s===9,XSd=CURG.RW/1.5,zc=z0+ar,
 M=(y,z)=>far?pr((xc||0)+(-ar+(z-z0))/XSd,y,z0):pr(s*HW,y,z),pts=doorShape("round",M,z0,ar,FY,top);
 const cx3=far?[(xc||0)-ar/XSd,(xc||0)+ar/XSd].map(x=>[x*XSd,z0]):[[s*HW*XSd,z0],[s*HW*XSd,z0+2*ar]],fws=cx3.map(([x,z])=>fwd3(x,z));if(Math.min(...fws)<.45)return;
 const zd=Math.max(.3,(fws[0]+fws[1])/2),m=mindOf(id),b=M(FY,zc),tp=M(top-ar*.9,zc),hgt=b[1]-tp[1];
 const g=ctx.createLinearGradient(0,tp[1],0,b[1]);g.addColorStop(0,"#120d0a");g.addColorStop(1,"#2a2018");ctx.fillStyle=g;poly(pts);ctx.fill();
 ctx.save();poly(pts);ctx.clip();ctx.fillStyle=col([150,140,126],zd);const pw=hgt*.34;ctx.fillRect(b[0]-pw/2,b[1]-hgt*.3,pw,hgt*.3);
 if(m&&statueDone(id)&&window.STATUES){if(!far){ctx.translate(b[0],0);ctx.scale(.7,1);ctx.translate(-b[0],0)}STATUES.draw(ctx,m,b[0],b[1]-hgt*.3-hgt*.62,hgt*.36)}
 else{ctx.fillStyle=col([200,194,182],zd);ctx.beginPath();ctx.moveTo(b[0]-pw*.35,b[1]-hgt*.3);ctx.lineTo(b[0]-pw*.2,b[1]-hgt*.5);ctx.lineTo(b[0]+pw*.1,b[1]-hgt*.42);ctx.lineTo(b[0]+pw*.35,b[1]-hgt*.3);ctx.closePath();ctx.fill()}
 ctx.restore();ctx.strokeStyle=col([150,130,100],zd);ctx.lineWidth=Math.max(2,.07*f/zd);poly(pts);ctx.stroke();
 if(m)hallHits.push({poly:pts,kind:"mind",who:m})}
const fog0=z=>Math.exp(-(z-1)*.15);
/* a covered lock: the lock is still visible behind an iron cover */
function coverPlate(r){ctx.fillStyle="rgba(40,40,44,.92)";ctx.save();ctx.rotate(.6);ctx.fillRect(-r*1.15,-r*.22,r*2.3,r*.44);ctx.rotate(-1.2);ctx.fillRect(-r*1.15,-r*.22,r*2.3,r*.44);ctx.restore();ctx.fillStyle="#55555c";circ(0,0,r*.32);ctx.fill();ctx.fillStyle="#9a9aa2";circ(-r*.06,-r*.06,r*.1);ctx.fill()}
/* a painting on a side wall: a finished figure, drawn in narrow strips so it follows the perspective */
/* a wall painting's picture, kept: drawn once at full size (artCanvas), then halved down, large to small; each frame
   uses the kept size nearest the painting's size on screen, so a far painting costs almost nothing */
const PAINTS={};
function paintPic(id,px){const full=artCanvas(id);if(!ART[id])return full;let L=PAINTS[id];if(!L)L=PAINTS[id]=[full];
 while(L[L.length-1].height/2>=Math.max(24,px)){const p=L[L.length-1],c=document.createElement("canvas");c.width=Math.ceil(p.width/2);c.height=Math.ceil(p.height/2);const g=c.getContext("2d");g.imageSmoothingQuality="high";g.drawImage(p,0,0,c.width,c.height);L.push(c)}
 let im=L[0];for(const c of L)if(c.height>=px)im=c;return im}
/* (8 Dec 2026) pictures keep their proportions: a fixed size, named by its diagonal like a screen (1.6, 1.3, 1.0 or
   0.8 m), the largest that fits the stretch of wall it was given, centred there at eye level; never stretched to fill */
const PICDIAG=[1.6,1.3,1.0,.8];
function picFit(id,za,zb){const full=artCanvas(id),r=full&&full.height?full.width/full.height:1.4,len=Math.abs(zb-za)*.92;let w=0,h=0;
 for(const d of PICDIAG){h=d/Math.hypot(1,r);w=h*r;if(w<=len&&h<=1.2)break}if(w>len){w=len;h=w/r}if(h>1.2){h=1.2;w=h*r}const zm=(za+zb)/2;return{za:zm-w/2,zb:zm+w/2,ya:-.72-h/2,yb:-.72+h/2}}
function painting(pr,col,s,za0,zb0,id){const PF=picFit(id,za0,zb0),za=PF.za,zb=PF.zb,HW=1.49,ya=PF.ya,yb=PF.yb,zc=Math.max(.3,fwd3(s*CURG.RW,(za+zb)/2)),q=[pr(s*HW,ya,za),pr(s*HW,ya,zb),pr(s*HW,yb,zb),pr(s*HW,yb,za)],img=paintPic(id,Math.max(Math.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1]),Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]))*DPR),iw=img.width,ih=img.height,
at=(u,v)=>pr(s*HW,ya+v*(yb-ya),s<0?za+u*(zb-za):zb-u*(zb-za)),N=10;
for(let i=0;i<N;i++){const u0=i/N,u1=(i+1)/N,TL=at(u0,0),TR=at(u1,0),BL=at(u0,1),BR=at(u1,1),ux=[(TR[0]-TL[0])/(iw/N),(TR[1]-TL[1])/(iw/N)],vy=[(BL[0]-TL[0])/ih,(BL[1]-TL[1])/ih];
ctx.save();poly([TL,at(Math.min(1,u1+.01),0),at(Math.min(1,u1+.01),1),BL]);ctx.clip();ctx.transform(ux[0],ux[1],vy[0],vy[1],TL[0]-ux[0]*u0*iw,TL[1]-ux[1]*u0*iw);const sx=Math.max(0,Math.floor(u0*iw)-1),sw=Math.min(iw-sx,Math.ceil(iw/N)+4);ctx.drawImage(img,sx,0,sw,ih,sx,0,sw,ih);ctx.restore()}
ctx.fillStyle=`rgba(0,0,0,${clamp(1-Math.exp(-(zc-1)*.15)*1.15,0,.8)})`;poly(q);ctx.fill();ctx.strokeStyle=col([232,184,72],zc);ctx.lineWidth=Math.max(2.5,5/zc*3);poly(q);ctx.stroke();hallHits.push({poly:q,kind:"art",id})}
/* the finished figure of a proposition on parchment, made once and kept */
const ART={};
function faceFull(id,cx,cy,r){if(id===1)drawL1(cx,cy,r,FULL,false);else if(id===4)drawL4(cx,cy,r,FULL4,false);else return drawThumb(id,cx,cy,r);return true}
function artCanvas(id){rTouch("ART",id);if(ART[id])return ART[id];const c=document.createElement("canvas");c.width=c.height=320;const g=c.getContext("2d"),keep=ctx;
const pg=g.createRadialGradient(160,150,20,160,160,240);pg.addColorStop(0,"#efe0bb");pg.addColorStop(1,"#b89a64");g.fillStyle=pg;g.fillRect(0,0,320,320);
let ok;ctx=g;try{ok=faceFull(id,160,150,150)}finally{ctx=keep}if(!ok){thumbImg(id);return c}g.font="600 24px 'Josefin Sans',system-ui,sans-serif";g.textAlign="center";g.fillStyle="rgba(70,40,12,.85)";g.fillText("1."+id,160,306);return ART[id]=c}
/* which finished figures hang in hall n: the next ones ahead first, then earlier ones near the end of the book */
function hallArt(n,k){const out=[];for(let i=n+1;i<=48&&out.length<k;i++)if(hasLock(i))out.push(i);for(let i=n-1;i>=1&&out.length<k;i--)if(hasLock(i))out.push(i);return out}
/* hall n has a door to c only once everything else c needs is solved: this proof is what opens that room */
function statue(pr,f,col,s,z,who,xl){const x=xl!=null?xl:s*1.08,FY=1.1,k=f/Math.max(.3,fwd3(x*CURG.RW/1.5,z)),br=who&&who.bronze,m=c=>col(br?[c[0]*.75,c[1]*.55,c[2]*.3]:c,z),bust=who&&who.bust,top=bust?-.12:.55;const broken=who&&!statueDone(who.room);
ctx.fillStyle=col([150,140,126],z);poly([pr(x-.24,FY,z),pr(x+.24,FY,z),pr(x+.24,top,z),pr(x-.24,top,z)]);ctx.fill();ctx.fillStyle=col([175,165,150],z);poly([pr(x-.28,top,z),pr(x+.28,top,z),pr(x+.28,top-.05,z),pr(x-.28,top-.05,z)]);ctx.fill();
if(who&&!broken&&window.STATUES){/* whole: the person's own bust (statues.js) on its pedestal */const fp=pr(x,FY,z),w=1.17*k;STATUES.draw(ctx,who,fp[0],fp[1]-1.975*w,w);hallHits.push({poly:[pr(x-.3,FY,z),pr(x+.3,FY,z),pr(x+.3,-1,z),pr(x-.3,-1,z)],kind:"mind",who});return}
if(bust){ctx.fillStyle=m([214,208,196]);poly([pr(x-.22,top-.05,z),pr(x+.22,top-.05,z),pr(x+.14,top-.3,z),pr(x-.14,top-.3,z)]);ctx.fill();poly([pr(x-.05,top-.3,z),pr(x+.05,top-.3,z),pr(x+.05,top-.4,z),pr(x-.05,top-.4,z)]);ctx.fill();const h=pr(x,top-.55,z);ctx.fillStyle=m([222,216,204]);circ(h[0],h[1],.15*k);ctx.fill()}
else{ctx.fillStyle=m([214,208,196]);poly([pr(x-.2,.5,z),pr(x+.2,.5,z),pr(x+.13,-.62,z),pr(x-.13,-.62,z)]);ctx.fill();
ctx.strokeStyle=m([150,142,130]);ctx.lineWidth=1;for(const d of[-.06,.02,.09]){ctx.beginPath();ctx.moveTo(...pr(x+d,.5,z));ctx.lineTo(...pr(x+d*.7,-.5,z));ctx.stroke()}
if(broken){/* broken: the head and an arm are gone, the stump is jagged, and cracks run down the robe; set pieces fill it back in */
 const got=(S.statues||{})[who.room]||0;ctx.fillStyle=m([200,194,182]);poly([pr(x-.13,-.62,z),pr(x-.06,-.7,z),pr(x,-.64,z),pr(x+.06,-.72,z),pr(x+.13,-.62,z)]);ctx.fill();
 if(got>=6){const h=pr(x,-.8,z);ctx.fillStyle=m([222,216,204]);circ(h[0],h[1],.16*k*Math.min(1,(got-5)/4));ctx.fill()}
 ctx.strokeStyle="rgba(60,50,40,.7)";ctx.lineWidth=Math.max(1,.012*k);ctx.beginPath();ctx.moveTo(...pr(x-.05,-.6,z));ctx.lineTo(...pr(x+.02,-.2,z));ctx.lineTo(...pr(x-.06,.15,z));ctx.lineTo(...pr(x+.03,.48,z));ctx.moveTo(...pr(x+.1,-.4,z));ctx.lineTo(...pr(x+.05,-.1,z));ctx.stroke();
 const r=rng(who.room*31);ctx.fillStyle=m([190,184,172]);for(let i=0;i<5;i++){const p=pr(x+(r()-.5)*.7,FY-.02,z+(r()-.5)*.3);ctx.beginPath();ctx.ellipse(p[0],p[1],.04*k,.02*k,r()*3,0,7);ctx.fill()}}
else{const h=pr(x,-.8,z);ctx.fillStyle=m([222,216,204]);circ(h[0],h[1],.16*k);ctx.fill();
ctx.strokeStyle=m([90,80,70]);ctx.lineWidth=Math.max(1,.03*k);ctx.beginPath();ctx.moveTo(...pr(x+s*-.14,-.35,z));ctx.lineTo(...pr(x+s*-.32,.1,z));ctx.moveTo(...pr(x+s*-.14,-.35,z));ctx.lineTo(...pr(x+s*-.2,.12,z));ctx.stroke()}}
/* the plaque */
const py=bust?.25:.72;ctx.fillStyle=col([206,166,78],z);poly([pr(x-.14,py,z),pr(x+.14,py,z),pr(x+.14,py+.13,z),pr(x-.14,py+.13,z)]);ctx.fill();ctx.strokeStyle=col([90,60,20],z);ctx.lineWidth=1;for(const yy of[.04,.08])if(k>40){ctx.beginPath();ctx.moveTo(...pr(x-.1,py+yy,z));ctx.lineTo(...pr(x+.1,py+yy,z));ctx.stroke()}
const r=rng(z*10);ctx.fillStyle="#3c6a32";for(let i=0;i<14;i++){const p=pr(x+(r()-.5)*.6,FY-r()*.6,z);ctx.beginPath();ctx.ellipse(p[0],p[1],.03*k,.02*k,r()*3,0,7);ctx.fill()}
if(who)hallHits.push({poly:[pr(x-.3,FY,z),pr(x+.3,FY,z),pr(x+.3,-1,z),pr(x-.3,-1,z)],kind:"mind",who})}
/* each hall gets its own look, the same every visit */
const HSC={};
function hallStyle(n){if(HSC[n])return HSC[n];const r=rng(n*977+13),pick=a=>a[Math.floor(r()*a.length)];
let w=pick([[112,100,86],[126,106,84],[96,104,114],[120,94,86],[100,112,96],[130,122,106],[92,88,104]]),fl=pick([[[96,82,64],[120,104,82]],[[70,66,62],[150,144,134]],[[112,70,52],[142,98,72]],[[60,72,80],[96,110,118]],[[88,96,70],[122,126,98]],[[40,38,36],[200,194,182]]]);
/* (8 Dec 2026, 60-30-10; owner chose grey-green) a hall's walls lean toward its own floor stone, a little greyed, so walls
   and floor are one colour family and the gold accents stand out against them */
if(typeof roomType==="function"&&roomType(n)==="corridor"&&typeof BANDSTONE!=="undefined"){const fc=BANDSTONE[roomBand(n)].pal[0],m=w.map((v,i)=>v*.55+fc[i]*.45*.82),g=(m[0]+m[1]+m[2])/3;w=m.map(v=>Math.round(v*.8+g*.2))}
return HSC[n]={far:w.map(v=>v*.98),wl:w,wr:w.map(v=>v*.93),ce:w.map(v=>v*.55),fa:fl[0],fb:fl[1],flip0:r()<.5,rug:r()<.6?pick([[120,30,34],[30,60,110],[40,90,60],[110,80,20],[80,40,90]]):null,light:n===1?"torch":pick(["torch","sconce","candelabra","lamp","tiffany"]),win:r()<.5}}
function hallLight(type,pr,f,s,z,t){const HW=1.5,FY=1.1,fz=f/Math.max(.3,fwd3(s*CURG.RW,z)),fl=(a,b)=>.92+.08*Math.sin(t*a+z+s*b);
if(type==="torch"){const p=pr(s*(HW-.2),-.55,z-.02);ctx.fillStyle="#2b2622";ctx.fillRect(p[0]-fz*.03,p[1],fz*.06,fz*.18);glow(p[0],p[1],fz*.55*fl(11,1),.5,[255,165,70]);ctx.fillStyle="#ffd27a";ctx.beginPath();ctx.ellipse(p[0],p[1]-fz*.04,fz*.025,fz*.06,0,0,7);ctx.fill();return}
if(type==="sconce"){const p=pr(s*(HW-.17),-.7,z-.02);ctx.fillStyle="#d4a443";ctx.fillRect(p[0]-fz*.05,p[1]+fz*.05,fz*.1,fz*.13);glow(p[0],p[1],fz*.68*fl(3,1),.52,[255,205,120]);ctx.fillStyle="rgba(255,240,210,.95)";circ(p[0],p[1],fz*.06);ctx.fill();return}
const x=s*(HW-.38),zz=z-.25,k=f/Math.max(.3,fwd3(x*CURG.RW/1.5,zz));
if(type==="candelabra"){const b=pr(x,FY,zz),tp=pr(x,-.15,zz);ctx.strokeStyle="#b08a3a";ctx.lineWidth=Math.max(1,k*.025);ctx.beginPath();ctx.moveTo(...b);ctx.lineTo(...tp);ctx.moveTo(...pr(x-.14,-.15,zz));ctx.quadraticCurveTo(...pr(x,.06,zz),...pr(x+.14,-.15,zz));ctx.stroke();ctx.fillStyle="#8a6a2a";ctx.beginPath();ctx.ellipse(b[0],b[1],k*.09,k*.025,0,0,7);ctx.fill();
for(const dx of[-.14,0,.14]){const c=pr(x+dx,-.15,zz);ctx.fillStyle="#f2ead8";ctx.fillRect(c[0]-k*.012,c[1]-k*.1,k*.024,k*.1);glow(c[0],c[1]-k*.13,k*.22*fl(13,dx*20),.45,[255,180,90]);ctx.fillStyle="#ffd27a";ctx.beginPath();ctx.ellipse(c[0],c[1]-k*.13,k*.012,k*.03,0,0,7);ctx.fill()}return}
if(type==="lamp"){const b=pr(x,FY,zz),tp=pr(x,-.42,zz);ctx.strokeStyle="#2b2622";ctx.lineWidth=Math.max(1,k*.02);ctx.beginPath();ctx.moveTo(...b);ctx.lineTo(...tp);ctx.stroke();glow(tp[0],tp[1]+k*.06,k*.6,.4,[255,215,150]);ctx.fillStyle="#e9d3a0";poly([pr(x-.09,-.6,zz),pr(x+.09,-.6,zz),pr(x+.15,-.38,zz),pr(x-.15,-.38,zz)]);ctx.fill();return}
/* a Tiffany lamp on a small table */
ctx.fillStyle="#4a2e18";poly([pr(x-.18,.36,zz),pr(x+.18,.36,zz),pr(x+.18,.3,zz),pr(x-.18,.3,zz)]);ctx.fill();ctx.strokeStyle="#3a2412";ctx.lineWidth=Math.max(1,k*.02);ctx.beginPath();ctx.moveTo(...pr(x,.36,zz));ctx.lineTo(...pr(x,FY,zz));ctx.stroke();
ctx.strokeStyle="#5a4a2a";ctx.beginPath();ctx.moveTo(...pr(x,.3,zz));ctx.lineTo(...pr(x,0,zz));ctx.stroke();const c=pr(x,0,zz);glow(c[0],c[1]+k*.05,k*.5,.42*fl(2,1),[255,200,120]);
const cl=["#c23b22","#2e8b57","#e0a526","#2f5fa8","#c23b22","#2e8b57"];for(let i=0;i<6;i++){ctx.fillStyle=cl[i];ctx.beginPath();ctx.moveTo(c[0],c[1]-k*.13);ctx.lineTo(c[0]+k*(-.16+i*.0533),c[1]+k*.02);ctx.lineTo(c[0]+k*(-.16+(i+1)*.0533),c[1]+k*.02);ctx.closePath();ctx.fill()}}
/* a window onto the night */
function hallWindow(pr,col,s,za,zb,t){const HW=1.49,ya=-1.35,yb=-.15,zc=(za+zb)/2,zd=Math.max(.3,fwd3(s*CURG.RW,(za+zb)/2)),at=(u,v)=>pr(s*HW,ya+v*(yb-ya),za+u*(zb-za)),q=[at(0,0),at(1,0),at(1,1),at(0,1)];
const g=ctx.createLinearGradient(0,q[0][1],0,q[3][1]);g.addColorStop(0,"#0b1430");g.addColorStop(1,"#3a2a55");ctx.fillStyle=g;poly(q);ctx.fill();const r=rng(Math.round(za*100));for(let i=0;i<14;i++){const p=at(r(),r()*.8);ctx.fillStyle=`rgba(255,250,230,${.4+.4*Math.sin(t*2+i)})`;ctx.fillRect(p[0],p[1],1.5,1.5)}
const m=at(.3,.25);glow(m[0],m[1],Math.abs(q[1][0]-q[0][0])*.3,.5,[230,235,255]);ctx.fillStyle="#eef0ff";circ(m[0],m[1],Math.max(2,Math.abs(q[1][0]-q[0][0])*.07));ctx.fill();
ctx.strokeStyle=col([160,146,126],zd);ctx.lineWidth=Math.max(2,9/zd);poly(q);ctx.stroke();ctx.lineWidth=Math.max(1,5/zd);ctx.beginPath();ctx.moveTo(...at(.5,0));ctx.lineTo(...at(.5,1));ctx.moveTo(...at(0,.45));ctx.lineTo(...at(1,.45));ctx.stroke();
const fl=pr(s*1.0,1.1,zc);ctx.fillStyle="rgba(190,205,255,.08)";ctx.beginPath();ctx.ellipse(fl[0],fl[1],Math.abs(q[1][0]-q[0][0])*1.2,Math.abs(q[1][0]-q[0][0])*.25,0,0,7);ctx.fill()}
/* the statues (2 Dec 2026; house v3): fifteen great minds, one behind each prime lock (2, 3, 5, ... 47), in order of
   birth; solved, the prime lock's door gives way to the statue's alcove. Euclid is statue 1, found last (observatory.js) (minds.csv is the table they come from). Each starts broken: bring statue fragments
   (S.frags, a count, not a bag item) and set ten of them in place (S.statues[room]) to rebuild it and read its plaque. */
const MINDS=[
{"room":2,"n":"Galileo Galilei","d":"1564 – 1642","q":"The book of nature is written in the language of mathematics.","src":"a shortened form of a line in The Assayer (1623)","a":"Galileo taught mathematics at Pisa and Padua. In 1609 he built his own telescope and found mountains on the Moon, the phases of Venus and four moons of Jupiter. He showed by experiment that falling bodies speed up at a steady rate, whatever their weight. His defence of a Sun-centred world brought him to trial in Rome, and he spent his last years under house arrest, still writing.","look":"Older man; broad forehead, receding grey hair, full rounded grey beard and moustache; dark scholar's gown with a plain white collar.","sex":"male"},
{"room":3,"n":"Johannes Kepler","d":"1571 – 1630","q":"Geometry is one and eternal, shining in the mind of God.","src":"Conversation with the Sidereal Messenger, an open letter to Galileo (1610)","a":"Kepler was imperial mathematician to the Holy Roman Emperor in Prague. Working from Tycho Brahe's careful observations, he found that the planets move in ellipses, not circles, and gave three laws for their motion. He also explained how lenses and the eye form images. Newton later built his law of gravity on Kepler's laws.","look":"Middle-aged man; dark hair cut short, narrow face, pointed dark beard and moustache; dark doublet with a small white ruff.","sex":"male"},
{"room":5,"n":"René Descartes","d":"1596 – 1650","q":"I think, therefore I am.","src":"Discourse on the Method (1637)","a":"Descartes was a French philosopher who spent most of his working life in the Netherlands. In La Géométrie (1637) he joined algebra to geometry: a point became a pair of numbers, and a curve became an equation. He also tried to rebuild all knowledge from certainties he could not doubt. He died in Stockholm, where he had gone to teach Queen Christina.","look":"Lean man; shoulder-length dark hair, heavy-lidded eyes, thin moustache and a small tuft beneath the lip; black coat with a broad white collar.","sex":"male"},
{"room":7,"n":"Pierre de Fermat","d":"1607 – 1665","q":"I have discovered a truly marvellous proof of this, which this margin is too narrow to contain.","src":"note in the margin of his copy of Diophantus's Arithmetica, published by his son (1670)","a":"Fermat was a lawyer and judge in Toulouse who did mathematics in his spare time and shared it by letter. With Descartes he founded coordinate geometry, and with Pascal the theory of probability. He found ways to locate maxima, minima and tangents before calculus existed. His famous margin note on whole-number powers became Fermat's Last Theorem, proved only in 1994.","look":"Man of middle years; long dark curled hair falling to the shoulders, small moustache; dark magistrate's robe with white bands at the throat.","sex":"male"},
{"room":11,"n":"Blaise Pascal","d":"1623 – 1662","q":"I have made this letter longer than usual, only because I have not had the time to make it shorter.","src":"Provincial Letters, letter 16 (1657)","a":"Pascal proved a theorem about six points on a conic section when he was sixteen. He built one of the first calculating machines to help his father, a tax official. His letters with Fermat began the mathematics of chance, and his triangle of numbers bears his name. He also showed by experiment that air has weight and that a vacuum can exist.","look":"Young man with a thin, pale face; long straight dark hair to the shoulders, faint moustache; plain dark coat with a white collar.","sex":"male"},
{"room":13,"n":"Isaac Newton","d":"1643 – 1727","q":"If I have seen further it is by standing on the shoulders of Giants.","src":"letter to Robert Hooke (1676)","a":"Newton was a professor at Cambridge and later Master of the Royal Mint. In the Principia (1687) he gave three laws of motion and a law of gravity that explained both a falling apple and the orbits of the planets. He invented calculus, split white light into colours with a prism, and built the first reflecting telescope. He was president of the Royal Society for twenty-four years.","look":"Man with a long face and strong nose, clean-shaven; long white curled wig falling past the shoulders; dark robe with a white neckcloth.","sex":"male"},
{"room":17,"n":"Gottfried Wilhelm Leibniz","d":"1646 – 1716","q":"Music is a hidden exercise in arithmetic, of a mind unaware that it is counting.","src":"letter to Christian Goldbach (17 April 1712), from the Latin","a":"Leibniz was a German philosopher, lawyer and diplomat who worked for the court of Hanover. He invented calculus independently of Newton, and the d and ∫ signs we still use are his. He built a calculating machine that could multiply, and he studied counting in base two, the arithmetic of modern computers. He dreamed of a language of reasoning in which arguments could be settled by calculation.","look":"Man with a long face and large nose, clean-shaven; a huge full-bottomed curled dark wig; coat with a lace cravat.","sex":"male"},
{"room":19,"n":"Leonhard Euler","d":"1707 – 1783","q":"Nothing at all takes place in the universe in which some rule of maximum or minimum does not appear.","src":"introduction to his work on elastic curves (1744)","a":"Euler was born in Basel and worked at the academies of Saint Petersburg and Berlin. He wrote more mathematics than almost anyone, much of it after he went blind. He began graph theory with the seven bridges of Königsberg and gave us the notation f(x), e, i and π as we use them. His formula e^(iπ) + 1 = 0 links five of the most important numbers in mathematics.","look":"Heavy-set man, clean-shaven; a soft cloth cap or wrapped headcloth; right eye half-closed from illness; loose dressing gown.","sex":"male"},
{"room":23,"n":"Carl Friedrich Gauss","d":"1777 – 1855","q":"Mathematics is the queen of the sciences.","src":"as recalled by his friend Sartorius von Waltershausen (1856)","a":"Gauss was the son of a bricklayer in Brunswick, and his talent showed early. At nineteen he proved that a regular 17-sided polygon can be drawn with compass and straightedge alone. His book on numbers (1801) set the shape of number theory, and he found the lost dwarf planet Ceres by calculation. He directed the Göttingen observatory and surveyed the Kingdom of Hanover.","look":"Older man; white hair under a dark velvet skullcap, clean-shaven, firm mouth and keen eyes; high-collared dark coat.","sex":"male"},
{"room":29,"n":"Ada Lovelace","d":"1815 – 1852","q":"The Analytical Engine weaves algebraical patterns just as the Jacquard loom weaves flowers and leaves.","src":"her Notes on the Analytical Engine (1843)","a":"Ada Lovelace was the daughter of the poet Lord Byron, and her mother had her taught mathematics from childhood. She worked with Charles Babbage on his design for the Analytical Engine, a mechanical computer. Her notes on it include a step-by-step method for the machine to calculate Bernoulli numbers, the first published computer program. She saw that such a machine could work with symbols of any kind, even music.","look":"Young woman; dark hair parted in the middle and drawn back in smooth loops over the ears; oval face; off-the-shoulder evening gown.","sex":"female"},
{"room":31,"n":"Sofia Kovalevskaya","d":"1850 – 1891","q":"It is impossible to be a mathematician without being a poet in soul.","src":"as given in her Recollections of Childhood, with a biography by Anna Carlotta Leffler (1895)","a":"Kovalevskaya was born in Moscow and taught herself trigonometry as a girl. Universities would not admit women, so she studied privately with Karl Weierstrass in Berlin and earned a doctorate from Göttingen in 1874. In Stockholm she became the first woman in Northern Europe to be made a full professor. Her prize-winning work explained how a spinning top moves; she also wrote novels and plays.","look":"Woman with dark hair pulled back, a short fringe, large dark eyes; high-necked dark dress with a small brooch.","sex":"female"},
{"room":37,"n":"Henri Poincaré","d":"1854 – 1912","q":"Mathematics is the art of giving the same name to different things.","src":"Science and Method (1908)","a":"Poincaré was a French mathematician, physicist and engineer who made major advances in nearly every branch of mathematics he touched. Working on how three bodies move under gravity, he found that tiny changes can grow into huge ones, the beginning of chaos theory. He founded topology, the study of shapes that bend without tearing. His popular books on science and method are still read today.","look":"Man with short hair, a full rounded beard and moustache, pince-nez glasses; dark suit and waistcoat.","sex":"male"},
{"room":41,"n":"David Hilbert","d":"1862 – 1943","q":"We must know. We will know.","src":"closing words of his address in Königsberg (8 September 1930)","a":"Hilbert taught at Göttingen and made it the centre of the mathematical world. He rebuilt Euclid's geometry on a complete and careful set of axioms (1899). In 1900 he set out twenty-three unsolved problems that guided mathematics through the twentieth century. He believed every mathematical question could be answered, and the words of his 1930 address are carved on his gravestone.","look":"Man with a high forehead, neat goatee and moustache, round glasses; often a wide-brimmed Panama hat; light suit.","sex":"male"},
{"room":43,"n":"Albert Einstein","d":"1879 – 1955","q":"Do not worry about your difficulties in mathematics. I can assure you mine are still greater.","src":"letter to a schoolgirl (1943)","a":"Einstein worked as a clerk in the Swiss patent office when he wrote four great papers in 1905. One gave special relativity and the equation E = mc², linking mass and energy. In 1915 his general relativity described gravity as the bending of space and time, and its predictions are still confirmed today. He won the Nobel Prize in 1921 and later lived and worked in Princeton.","look":"Man with untidy, swept-back white hair, a bushy moustache and deep-set eyes; loose sweater or rumpled suit.","sex":"male"},
{"room":47,"n":"Emmy Noether","d":"1882 – 1935","q":"My methods are really methods of working and thinking; this is why they have crept in everywhere anonymously.","src":"letter to Helmut Hasse (1931)","a":"Noether was born in Erlangen and was allowed to lecture at Göttingen only under Hilbert's name at first. Her theorem of 1918 showed that every symmetry in physics goes with a conserved quantity, such as energy or momentum. She reshaped algebra by studying structures like rings and ideals in general rather than case by case. She left Germany in 1933 and taught at Bryn Mawr College until her death.","look":"Woman with dark hair drawn back in a low knot, round wire glasses, a broad cheerful face; plain loose dress.","sex":"female"}];
MINDS.forEach((m,i)=>{m.bust=false;m.bronze=i%3===2});
const STATUE_ROOMS=MINDS.map(m=>m.room),FRAG_NEED=10;
const mindOf=n=>MINDS.find(m=>m.room===n)||null;
const statueDone=n=>((S.statues||{})[n]||0)>=FRAG_NEED;
let PLQ=false;const plq=document.getElementById("plaque"),esc=x=>String(x).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
function showPlaque(m){plq.innerHTML=`${window.STATUES?'<canvas id="plqc" width="240" height="300" style="width:120px;height:150px;display:block;margin:0 auto 4px"></canvas>':""}<h2>${esc(m.n)}</h2><div class="d">${esc(m.d)}</div>${m.q?`<q>${esc(m.q)}</q>`:""}<div class="src">${m.q?"— ":""}${esc(m.src)}</div><div class="a">${esc(m.a)}</div><div class="x">Tap to close</div>`;plq.style.display="block";PLQ=true;sfxChime(false);const pc=document.getElementById("plqc");if(pc){const g=pc.getContext("2d");STATUES.draw(g,m,120,-6,200)}}
function statueTap(m){if(statueDone(m.room))return showPlaque(m);const got=(S.statues||{})[m.room]||0,have=S.frags||0;
 plq.innerHTML=`<h2>A broken statue</h2><div class="d">${got} of ${FRAG_NEED} pieces in place</div><div class="a">${have?`You carry ${have} statue fragment${have===1?"":"s"}.`:"Statue fragments turn up in the rooms. Bring them here to rebuild it and learn who it is."}</div>${have?`<button id="rebuild" style="margin-top:10px">Set the pieces</button>`:""}<div class="x">Tap to close</div>`;
 plq.style.display="block";PLQ=true;sfxChime(false);const b=document.getElementById("rebuild");if(b)b.onclick=e=>{e.stopPropagation();rebuildOpen(m)}}
/* the rebuild game (2 Dec 2026): the statue stands large with ten gaps; the fragments you carry wait below as the
   pieces that fit them. Drag each piece into its own gap; it clicks in, and one fragment is used. Pieces set so far are
   kept (S.statueM[room]); at ten the statue is whole and its plaque opens. */
const RB_PIECES=(()=>{const c=[];for(let a=0;a<10;a++)c.push([.5+.1*Math.cos(a/10*6.283),.19+.1*Math.sin(a/10*6.283)]);return[c,
 [[.3,.31],[.5,.31],[.5,.46],[.27,.49]],[[.5,.31],[.7,.31],[.73,.49],[.5,.46]],[[.27,.49],[.5,.46],[.5,.71],[.3,.73]],[[.5,.46],[.73,.49],[.7,.73],[.5,.71]],
 [[.73,.49],[.84,.53],[.82,.82],[.73,.8],[.7,.73]],[[.3,.73],[.5,.71],[.5,.99],[.26,1.01]],[[.5,.71],[.7,.73],[.74,1.01],[.5,.99]],
 [[.26,1.01],[.5,.99],[.5,1.25],[.22,1.25]],[[.5,.99],[.74,1.01],[.78,1.25],[.5,1.25]]]})();
const rbC=P=>[P.reduce((a,p)=>a+p[0],0)/P.length,P.reduce((a,p)=>a+p[1],0)/P.length];
let RB=null;
function rebuildOpen(m){hidePlaque();S.statueM=S.statueM||{};const done=S.statueM[m.room]=S.statueM[m.room]||[];
 let o=document.getElementById("rbuild");if(!o){o=document.createElement("div");o.id="rbuild";o.style.cssText="position:fixed;inset:0;z-index:8;background:rgba(12,9,6,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none";document.body.appendChild(o)}
 o.innerHTML=`<div style="color:#f0e2c0;font:600 18px 'Josefin Sans',system-ui,sans-serif;margin:6px">Set the pieces</div><canvas id="rbc" style="touch-action:none;max-width:96vw;max-height:78vh"></canvas><div id="rbm" style="color:#d8c8a0;font:15px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;margin:6px">Drag each piece into its gap.</div><button id="rbx">Close</button>`;o.style.display="flex";
 const cv=document.getElementById("rbc"),W0=420,H0=720,dpr=Math.min(2,devicePixelRatio||1);cv.width=W0*dpr;cv.height=H0*dpr;cv.style.width=W0+"px";cv.style.aspectRatio=W0+"/"+H0;const g=cv.getContext("2d");g.scale(dpr,dpr);
 const U=W0*.8,OX=W0*.1,OY=16,toP=([x,y])=>[OX+x*U,OY+y*U];
 const left=[...Array(10).keys()].filter(i=>!done.includes(i)),tray=left.slice(0,Math.min(left.length,S.frags||0)).map((i,k)=>({i,x:W0*((k%5)+.5)/5,y:H0-112+Math.floor(k/5)*86,s:.5}));
 RB={m,done,tray,drag:null,g,W0,H0,toP,U};document.getElementById("rbx").onclick=()=>{o.style.display="none";RB=null};
 if(!tray.length)document.getElementById("rbm").textContent=left.length?"You have no fragments to set. Find more in the rooms.":"";
 const draw=()=>{g.clearRect(0,0,W0,H0);g.fillStyle="#8a7f70";const pl=[toP([.13,1.25]),toP([.87,1.45])];g.fillRect(pl[0][0],pl[0][1],pl[1][0]-pl[0][0],pl[1][1]-pl[0][1]);g.fillStyle="#a89c8a";g.fillRect(pl[0][0]-6,pl[0][1]-8,pl[1][0]-pl[0][0]+12,10);
  const path=(P,ox,oy,sc)=>{g.beginPath();P.forEach((p,k)=>{const q=[ox+(p[0]-.5)*U*sc,oy+(p[1]-.75)*U*sc];k?g.lineTo(...q):g.moveTo(...q)});g.closePath()};
  const cx=OX+.5*U,cy=OY+.75*U;
  RB_PIECES.forEach((P,i)=>{path(P,cx,cy,1);if(done.includes(i)){g.fillStyle="#ddd5c6";g.fill();g.strokeStyle="rgba(90,80,66,.6)";g.lineWidth=1;g.stroke()}else{g.fillStyle="#2a231c";g.fill();g.setLineDash([5,4]);g.strokeStyle="#c9a55a";g.lineWidth=1.5;g.stroke();g.setLineDash([])}});
  for(const t of tray){if(t===RB.drag)continue;const P=RB_PIECES[t.i],c=rbC(P);path(P,t.x+(.5-c[0])*U*t.s,t.y+(.75-c[1])*U*t.s,t.s);g.fillStyle="#e6dfd2";g.fill();g.strokeStyle="#8a7f70";g.stroke()}
  const d=RB.drag;if(d){const P=RB_PIECES[d.i],c=rbC(P);path(P,d.x+(.5-c[0])*U,d.y+(.75-c[1])*U,1);g.fillStyle="rgba(240,233,220,.95)";g.fill();g.strokeStyle="#c9a55a";g.lineWidth=2;g.stroke()}};
 const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W0/r.width,(e.clientY-r.top)*H0/r.height]};
 cv.onpointerdown=e=>{const p=at(e);let best=null,bd=1e9;for(const t of tray){const dd=Math.hypot(p[0]-t.x,p[1]-t.y);if(dd<bd){bd=dd;best=t}}if(best&&bd<60){RB.drag=best;best.x=p[0];best.y=p[1];cv.setPointerCapture(e.pointerId);draw()}};
 cv.onpointermove=e=>{if(!RB||!RB.drag)return;const p=at(e);RB.drag.x=p[0];RB.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!RB||!RB.drag)return;const d=RB.drag;RB.drag=null;const c=rbC(RB_PIECES[d.i]),gp=toP(c);
  if(Math.hypot(d.x-gp[0],d.y-gp[1])<U*.09){done.push(d.i);tray.splice(tray.indexOf(d),1);S.frags=Math.max(0,(S.frags||0)-1);S.statues=S.statues||{};S.statues[m.room]=done.length;save();sfxChime(false);
   if(done.length>=FRAG_NEED){draw();setTimeout(()=>{o.style.display="none";RB=null;sfxChime(true);showPlaque(m)},700);return}
   document.getElementById("rbm").textContent=`${done.length} of ${FRAG_NEED} in place.`+(tray.length?"":" Find more fragments to finish it.")}
  else{tray.forEach((t,k)=>{t.x=W0*((k%5)+.5)/5;t.y=H0-112+Math.floor(k/5)*86});document.getElementById("rbm").textContent="That piece belongs somewhere else."}draw()};
 draw()}
function hidePlaque(){plq.style.display="none";PLQ=false}plq.addEventListener("click",hidePlaque);
/* blueprints: double-tap a painting to see its figure, its number and its steps */
let BP=null,artTap={id:null,t:0};const BPC={};
function bpCanvas(id){rTouch("BPC",id);if(BPC[id])return BPC[id];const c=document.createElement("canvas");c.width=c.height=480;const g=c.getContext("2d"),keep=ctx;let ok;ctx=g;try{ok=faceFull(id,240,240,220)}finally{ctx=keep}g.globalCompositeOperation="source-in";g.fillStyle="#eef6ff";g.fillRect(0,0,480,480);if(ok)BPC[id]=c;return c}
const bpSteps=id=>id===1?["Circle about A through B","Circle about B through A","Join AC","Join BC"]:id===4?["Lay AC on DF","Lay AB on DE","Lay ∠BAC on ∠EDF","Slide ABC onto DEF"]:PROOF(id)&&PROOF(id).steps?PROOF(id).steps.map(x=>x[0]):[];
const fitT=(s0,w)=>{if(ctx.measureText(s0).width<=w)return s0;while(s0.length>3&&ctx.measureText(s0+"…").width>w)s0=s0.slice(0,-1);return s0+"…"};
function drawBlueprint(t){const id=BP.id;ctx.save();ctx.globalAlpha=clamp((now()-BP.t0)/300);ctx.fillStyle="#1b4f8f";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(200,225,255,.13)";ctx.lineWidth=1;const gs=Math.max(16,Math.min(W,H)/24);for(let x=0;x<W;x+=gs){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=gs){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
ctx.strokeStyle="rgba(230,242,255,.75)";ctx.lineWidth=2;ctx.strokeRect(10,10,W-20,H-20);const S0=Math.min(W*.92,H*.52);ctx.drawImage(bpCanvas(id),(W-S0)/2,64+H*.06,S0,S0);
const big=Math.min(34,W*.07);ctx.fillStyle="#eef6ff";ctx.textAlign="left";ctx.font=`600 ${big}px 'Josefin Sans',system-ui,sans-serif`;ctx.fillText("1."+id,24,62+big);ctx.textAlign="right";ctx.font=`italic ${Math.max(12,big*.42)}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;ctx.fillText("Tap to close",W-24,62+big*.7);ctx.textAlign="left";
const steps=bpSteps(id),fs=Math.max(11,Math.min(15,W*.033)),bw=Math.min(W*.66,360),bh=fs*1.45*(steps.length+1)+fs*1.2,bx=W-bw-18,by=H-bh-74;ctx.fillStyle="rgba(18,58,108,.94)";ctx.fillRect(bx,by,bw,bh);ctx.strokeStyle="#eef6ff";ctx.strokeRect(bx,by,bw,bh);
ctx.fillStyle="#eef6ff";ctx.font=`600 ${fs}px 'Josefin Sans',system-ui,sans-serif`;let y=by+fs*1.35;ctx.fillText(fitT(`Proposition 1.${id}: ${NAMES[id]||""}`,bw-16),bx+8,y);ctx.beginPath();ctx.moveTo(bx,y+fs*.45);ctx.lineTo(bx+bw,y+fs*.45);ctx.stroke();ctx.font=`${fs}px system-ui,sans-serif`;steps.forEach((s0,i)=>{y+=fs*1.45;ctx.fillText(fitT(`${i+1}. ${s0}`,bw-16),bx+8,y)});ctx.restore()}
function inPoly(p,q){let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){if(((q[i][1]>p[1])!==(q[j][1]>p[1]))&&(p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0]))c=!c}return c}

