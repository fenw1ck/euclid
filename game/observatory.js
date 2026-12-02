/* ---------- room 48: the observatory and the telescope (2 Dec 2026) ----------
   Through door 48 is a painted round room, not a walkable one: a domed ceiling with its slit open to the night,
   bookshelves all the way round, and a great brass telescope in the middle. The Crown of the Elements (only in 48)
   rests on a cushion. Tap the telescope: the Book I relationship map lights up star by star in proof order, its links
   drawing in; then a constellation rises for each kind of creature you have killed (S.slain[kind]), brighter the more
   you killed. The sky then turns slowly until you tap, which takes you back to the room. Look again any time. */
let OBS=null,OBSLEFT=false;const OBSSHELF=[];
/* the Book I relationship map, laid out as on the Constellation tab: columns by depth of reliance */
function starMap(){const L=PROOFS_ALL(),dep={},d=id=>{if(dep[id]!=null)return dep[id];const p=L.find(x=>x.id===id);return dep[id]=p&&p.uses.length?1+Math.max(...p.uses.map(d)):0};
 const cols={};L.forEach(p=>(cols[d(p.id)]=cols[d(p.id)]||[]).push(p.id));const mx=Math.max(...Object.keys(cols).map(Number)),Wd=Math.max(560,(mx+1)*58+40),Hd=Math.max(...Object.values(cols).map(c=>c.length))*34+50,pos={};
 for(const k in cols)cols[k].forEach((id,i)=>{const c=cols[k];pos[id]=[30+k*58+((id*37)%11)-5,25+(Hd-50)*(c.length>1?i/(c.length-1):.5)+((id*53)%9)-4]});return{L,pos,Wd,Hd}}
/* the creatures as constellations: stars in a unit box (x right, y down) and the lines joining them */
const CREATURE_STARS={
 hydra:{s:[[0,.3],[.08,.18],[.16,.26],[.1,.38],[.24,.42],[.36,.5],[.48,.46],[.6,.56],[.72,.52],[.84,.62],[1,.58]],e:[[0,1],[1,2],[2,3],[3,0],[2,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10]]},
 harpy:{s:[[.5,.15],[.5,.35],[.5,.6],[.15,.2],[0,.45],[.85,.2],[1,.45],[.38,.85],[.62,.85]],e:[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[2,8]]},
 minotaur:{s:[[.2,0],[.32,.22],[.5,.3],[.68,.22],[.8,0],[.5,.55],[.25,.6],[.75,.6],[.38,1],[.62,1]],e:[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[5,7],[5,8],[5,9]]},
 manticore:{s:[[0,.45],[.15,.35],[.45,.4],[.75,.38],[.12,.8],[.42,.8],[.7,.8],[.88,.15],[1,0],[.95,.25]],e:[[0,1],[1,2],[2,3],[1,4],[2,5],[3,6],[3,7],[7,8],[8,9]]},
 basilisk:{s:[[0,.2],[.08,.05],[.16,.2],[.2,.4],[.35,.55],[.5,.45],[.65,.6],[.8,.5],[1,.65]],e:[[0,1],[1,2],[0,3],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8]]}};
const CREATURE_SLOTS={hydra:[.5,.87,.42],harpy:[.16,.17,.2],minotaur:[.84,.17,.17],manticore:[.15,.78,.2],basilisk:[.85,.78,.2]}; /* centre x, y (of the view) and size (of the view's short side) */
function obsSync(){if(hallId!==48)OBSLEFT=false;if(OBS||OBSLEFT||fade||scene!=="hall"||hallId!==48||scholar())return;obsOpen()}
function obsOpen(){let o=document.getElementById("obsov");if(!o){o=document.createElement("div");o.id="obsov";o.style.cssText="position:fixed;inset:0;z-index:9;background:#05060f;touch-action:none";document.body.appendChild(o)}
 o.innerHTML=`<canvas id="obsc" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas><div id="obsm" style="position:absolute;left:0;right:0;bottom:22px;text-align:center;color:#e8dcc0;font:16px Georgia,serif;pointer-events:none;transition:opacity 1s"></div><button class="btn" id="obsx" style="position:absolute;top:12px;left:12px">‹ Leave</button>`;o.style.display="block";
 const cv=document.getElementById("obsc"),g=cv.getContext("2d");OBS={cv,g,mode:"room",t0:now(),hits:[],stars:null};
 const msg=t=>{const m=document.getElementById("obsm");m.textContent=t};msg("Tap the telescope.");
 document.getElementById("obsx").onclick=()=>{if(OBS&&OBS.mode==="sky"){obsBack();return}o.style.display="none";OBS=null;OBSLEFT=true;document.getElementById("back").click()};
 cv.onpointerdown=e=>{if(!OBS)return;const x=e.clientX,y=e.clientY;
  if(OBS.mode==="sky"){const T=(now()-OBS.t0)/1000;if(T<OBS.end)OBS.t0=now()-OBS.end*1000;else obsBack();return}
  for(const h of OBS.hits)if(x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1){if(h.kind==="scope")obsSky();else if(h.kind==="crown"){if(addInv("crown-elements")){S.crown48=1;save();bagIcon();sfxChime(true);toast("You take the Crown of the Elements.")}else toast("Your bag is full. Make room for the crown.")}return}};
 obsLoop()}
function obsBack(){OBS.mode="room";OBS.t0=now();document.getElementById("obsm").textContent="";document.getElementById("obsx").textContent="‹ Leave"}
function obsSky(){const M=starMap(),kinds=Object.keys(CREATURE_STARS).filter(k=>(S.slain||{})[k]>0),n=M.L.length;
 OBS.mode="sky";OBS.t0=now();OBS.map=M;OBS.kinds=kinds;OBS.lightAt=1.5;OBS.step=.22;OBS.rise=OBS.lightAt+n*OBS.step+1;OBS.end=OBS.rise+kinds.length*1.6+1.5;
 const R=rng(4801);OBS.field=Array.from({length:420},()=>[R(),R(),R()*R(),R()*6.28]);
 document.getElementById("obsm").textContent="";document.getElementById("obsx").textContent="‹ Step back";sfxChime(true)}
function obsLoop(){if(!OBS)return;const{cv,g}=OBS,dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 g.setTransform(dpr,0,0,dpr,0,0);const T=(now()-OBS.t0)/1000;OBS.hits=[];if(OBS.mode==="room")obsRoom(g,W,H,T);else obsStars(g,W,H,T);requestAnimationFrame(obsLoop)}
/* the round room, painted: far wall of bookshelves on an ellipse, dome with ribs and the open slit, the telescope */
function obsRoom(g,W,H,T){const cx=W/2,fy=H*.78,Rx=W*.62,Ry=H*.16,wallH=H*.36,top=a=>fy+Ry*Math.sin(a)-wallH*(.8+.2*-Math.sin(a));
 g.fillStyle="#0b0a12";g.fillRect(0,0,W,H);
 /* the dome: from the top of the far wall up to the apex, with the slit open to the stars */
 const ax=cx,ay=-H*.25,wt=top(-Math.PI/2);g.fillStyle="#1d1712";g.beginPath();g.moveTo(cx-Rx,top(Math.PI));for(let i=0;i<=40;i++){const a=Math.PI+i/40*Math.PI;g.lineTo(cx+Rx*Math.cos(a),top(a))}g.lineTo(W,0);g.lineTo(0,0);g.closePath();g.fill();
 const sw=W*.07;g.save();g.beginPath();g.moveTo(cx-sw,wt);g.lineTo(cx-sw*.35,0);g.lineTo(cx+sw*.35,0);g.lineTo(cx+sw,wt);g.closePath();g.clip();const sg=g.createLinearGradient(0,0,0,wt);sg.addColorStop(0,"#03040c");sg.addColorStop(1,"#141a3a");g.fillStyle=sg;g.fillRect(0,0,W,wt);
 const R=rng(77);for(let i=0;i<70;i++){const x=cx+(R()-.5)*sw*2,y=R()*wt,tw=.5+.5*Math.sin(T*2+i);g.fillStyle=`rgba(230,236,255,${.35+.5*tw*R()})`;g.fillRect(x,y,1.4,1.4)}g.restore();
 g.strokeStyle="#5a4630";g.lineWidth=3;g.beginPath();g.moveTo(cx-sw,wt);g.lineTo(cx-sw*.35,0);g.moveTo(cx+sw,wt);g.lineTo(cx+sw*.35,0);g.stroke();
 g.strokeStyle="rgba(120,92,60,.55)";g.lineWidth=2;for(let i=1;i<10;i++){const a=Math.PI+i/10*Math.PI;if(Math.abs(Math.cos(a))<.12)continue;g.beginPath();g.moveTo(cx+Rx*Math.cos(a),top(a));g.quadraticCurveTo(cx+Rx*Math.cos(a)*.55,top(a)*.3,ax+(Math.cos(a))*sw*.6,0);g.stroke()}
 /* the far wall: bookshelves in a ring */
 const N=16;for(let i=0;i<N;i++){const a0=Math.PI+i/N*Math.PI,a1=Math.PI+(i+1)/N*Math.PI,x0=cx+Rx*Math.cos(a0),x1=cx+Rx*Math.cos(a1),y0=Math.min(top(a0),top(a1)),yb=Math.max(fy+Ry*Math.sin(a0),fy+Ry*Math.sin(a1)),am=(a0+a1)/2,dim=.35+.65*(-Math.sin(am));
  if(x1-x0<2)continue;g.drawImage(OBSSHELF[i%4]||(OBSSHELF[i%4]=FURNITURE.bookshelf(220,380,4800+i%4,false)),x0,y0,x1-x0+1,yb-y0);g.fillStyle=`rgba(8,6,10,${.75-dim*.55})`;g.fillRect(x0,y0,x1-x0+1,yb-y0);g.fillStyle="#3a2a1c";g.fillRect(x0-1,y0,2.5,yb-y0)}
 /* the floor: a round inlay of a compass rose */
 const fg=g.createRadialGradient(cx,fy+H*.08,10,cx,fy+H*.08,Rx);fg.addColorStop(0,"#5a4a38");fg.addColorStop(1,"#1e1812");g.fillStyle=fg;g.beginPath();g.moveTo(0,H);for(let i=0;i<=40;i++){const a=Math.PI+i/40*Math.PI;g.lineTo(cx+Rx*Math.cos(a),fy+Ry*Math.sin(a))}g.lineTo(W,H);g.closePath();g.fill();
 g.strokeStyle="rgba(214,178,110,.45)";g.lineWidth=1.5;g.beginPath();g.ellipse(cx,fy+H*.1,W*.24,H*.06,0,0,7);g.stroke();for(let i=0;i<8;i++){const a=i/8*6.283;g.beginPath();g.moveTo(cx,fy+H*.1);g.lineTo(cx+Math.cos(a)*W*.24,fy+H*.1+Math.sin(a)*H*.06);g.stroke()}
 /* the telescope: a stone pier, a brass yoke and a long tube aimed up at the slit */
 const px=cx,py=fy+H*.1,s=Math.min(W,H);g.fillStyle="#6b6258";g.beginPath();g.moveTo(px-s*.06,py);g.lineTo(px-s*.04,py-s*.2);g.lineTo(px+s*.04,py-s*.2);g.lineTo(px+s*.06,py);g.closePath();g.fill();g.fillStyle="rgba(0,0,0,.25)";g.fillRect(px+s*.01,py-s*.2,s*.04,s*.2);
 const hx=px,hy=py-s*.22,ang=-1.15+Math.sin(T*.3)*.01,len=s*.62,r0=s*.035,r1=s*.06;g.save();g.translate(hx,hy);g.rotate(ang);
 const bg=g.createLinearGradient(0,-r1,0,r1);bg.addColorStop(0,"#f2d58a");bg.addColorStop(.45,"#b8862e");bg.addColorStop(1,"#5c3e12");g.fillStyle=bg;g.beginPath();g.moveTo(-len*.3,-r0);g.lineTo(len*.7,-r1);g.lineTo(len*.7,r1);g.lineTo(-len*.3,r0);g.closePath();g.fill();
 g.fillStyle="#7a5418";for(const u of[-.15,.2,.5])g.fillRect(len*u,-(r0+(r1-r0)*(u+.3))-2,s*.012,2*(r0+(r1-r0)*(u+.3))+4);g.fillStyle="#2a1c0a";g.fillRect(len*.7,-r1-3,s*.02,2*r1+6);g.fillStyle="#d9b25e";g.fillRect(-len*.36,-r0*.5,len*.06,r0);g.restore();
 g.fillStyle="#8a6424";g.beginPath();g.arc(hx,hy,s*.03,0,7);g.fill();
 const tx=[hx-len*.36*Math.cos(ang),hx+len*.7*Math.cos(ang)],ty=[hy-len*.36*Math.sin(ang),hy+len*.7*Math.sin(ang)];OBS.hits.push({kind:"scope",x0:Math.min(...tx)-30,x1:Math.max(...tx)+30,y0:Math.min(...ty)-30,y1:py});
 if(T<4&&OBS.mode==="room"){g.strokeStyle=`rgba(255,220,140,${.5+.5*Math.sin(T*4)})`;g.lineWidth=2;g.beginPath();g.arc(hx-len*.33*Math.cos(ang),hy-len*.33*Math.sin(ang),s*.03+4*Math.sin(T*4),0,7);g.stroke()}
 /* the crown on its cushion, until you take it */
 if(!S.crown48){const kx=cx+W*.3,ky=fy+H*.13,ks=s*.12;g.fillStyle="#4a3a2a";g.fillRect(kx-ks*.25,ky-ks*.1,ks*.5,ks*.6);g.fillStyle="#7a1f2a";g.beginPath();g.ellipse(kx,ky-ks*.12,ks*.42,ks*.14,0,0,7);g.fill();
  ITEMART.draw(g,"crown-elements",kx,ky-ks*.2,ks,{fill:0});OBS.hits.push({kind:"crown",x0:kx-ks*.6,x1:kx+ks*.6,y0:ky-ks*1.1,y1:ky+ks*.5})}
 const vg=g.createRadialGradient(cx,H*.55,Math.min(W,H)*.3,cx,H*.55,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.7)");g.fillStyle=vg;g.fillRect(0,0,W,H)}
/* through the eyepiece: the Book I map lights up, then the creatures rise, then the sky turns */
function obsStars(g,W,H,T){const M=OBS.map,cx=W/2,cy=H/2,S0=Math.min(W,H),open=Math.min(1,T/1.2);
 g.fillStyle="#000";g.fillRect(0,0,W,H);g.save();g.beginPath();g.arc(cx,cy,Math.hypot(W,H)/2*open,0,7);g.clip();
 const bg=g.createRadialGradient(cx,cy,10,cx,cy,Math.hypot(W,H)/2);bg.addColorStop(0,"#141a38");bg.addColorStop(1,"#03040c");g.fillStyle=bg;g.fillRect(0,0,W,H);
 const after=Math.max(0,T-OBS.end),turn=after*.02,sway=Math.sin(after*.15)*.025;g.save();g.translate(cx,cy);g.rotate(turn);g.translate(-cx,-cy);
 for(const[x,y,b,ph]of OBS.field){const tw=.6+.4*Math.sin(T*1.3+ph);g.fillStyle=`rgba(225,232,255,${(.15+b*.7)*tw})`;const X=(x-.5)*Math.hypot(W,H)*1.1+cx,Y=(y-.5)*Math.hypot(W,H)*1.1+cy;g.fillRect(X,Y,1+b*1.5,1+b*1.5)}
 g.restore();g.translate(cx,cy);g.rotate(sway);g.translate(-cx,-cy);
 /* Book I: fit the map into the middle of the view (taller than on the tab, so it reads as a sky) */
 const sx=Math.min(W*.66/M.Wd,H*.58/M.Hd),sy=Math.min(H*.5/M.Hd,sx*2.2),ox=cx-M.Wd*sx/2,oy=cy-M.Hd*sy/2,P=id=>[ox+M.pos[id][0]*sx,oy+M.pos[id][1]*sy],litAt=id=>OBS.lightAt+(id-1)*OBS.step,lit=id=>Math.max(0,Math.min(1,(T-litAt(id))/.6));
 g.lineWidth=1.1;for(const p of M.L)for(const q of p.uses)if(M.pos[q]){const a=P(q),b=P(p.id),u=Math.max(0,Math.min(1,(T-litAt(p.id))/.8));g.strokeStyle="rgba(140,150,170,.14)";g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  if(u>0){g.strokeStyle=`rgba(220,232,255,${.5*u})`;g.beginPath();g.moveTo(...a);g.lineTo(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u);g.stroke()}}
 for(const p of M.L){const[x,y]=P(p.id),l=lit(p.id),r=2+3*l;if(l>0){const gl=g.createRadialGradient(x,y,0,x,y,r*4);gl.addColorStop(0,`rgba(255,255,255,${.35*l})`);gl.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gl;g.beginPath();g.arc(x,y,r*4,0,7);g.fill()}
  g.fillStyle=l>0?`rgb(${125+130*l},${132+123*l},${148+107*l})`:"#7d8494";g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 /* the creatures rise into the sky around the map, brighter the more of that kind you killed */
 OBS.kinds.forEach((k,i)=>{const u=Math.max(0,Math.min(1,(T-OBS.rise-i*1.6)/2.4));if(!u)return;const C=CREATURE_STARS[k],[sx,sy,ss]=CREATURE_SLOTS[k],n=(S.slain||{})[k]||0,br=(.35+.65*Math.min(1,n/6))*u,sz=ss*S0,bx=sx*W-sz/2,by=sy*H-sz/2+(1-u)*S0*.08,pt=j=>[bx+C.s[j][0]*sz,by+C.s[j][1]*sz*.7];
  g.strokeStyle=`rgba(200,214,255,${.35*br})`;g.lineWidth=1;g.beginPath();for(const[a,b]of C.e){g.moveTo(...pt(a));g.lineTo(...pt(b))}g.stroke();
  C.s.forEach((_,j)=>{const[x,y]=pt(j),tw=.8+.2*Math.sin(T*2+j);g.fillStyle=`rgba(240,236,255,${br*tw})`;g.beginPath();g.arc(x,y,1.6+1.6*br,0,7);g.fill()})});
 g.restore();const vg=g.createRadialGradient(cx,cy,Math.min(W,H)*.35,cx,cy,Math.hypot(W,H)/2);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.55)");g.fillStyle=vg;g.fillRect(0,0,W,H)}
