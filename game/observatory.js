/* ---------- room 48: the observatory and the telescope (2 Dec 2026) ----------
   Through door 48 is a painted round room, not a walkable one: a domed ceiling with its slit open to the night,
   bookshelves all the way round, and a great brass telescope in the middle. The Crown of the Elements (only in 48)
   rests on a cushion. Tap the telescope: the Book I relationship map lights up star by star in proof order, its links
   drawing in; then a constellation rises for each kind of creature you have killed (S.slain[kind]), brighter the more
   you killed. The sky then turns slowly until you tap, which takes you back to the room. Look again any time. */
let OBS=null,OBSLEFT=false,OBSPREV=false; /* OBSPREV: opened from Settings to watch the ending, from anywhere */const OBSSHELF=[];
/* the secret statue (2 Dec 2026): solving room 48's trap panel (the knight's tour) opens an alcove in the observatory
   wall with a broken statue; ten fragments rebuild it (S.statues[1]) and it is Euclid: Discovered Euclid. No portrait
   of him survives from life, so like every image of Euclid this one is a later imagining. */
const EUCLID={room:1,n:"Euclid",d:"lived around 300 BC",q:"There is no royal road to geometry.",src:"his reply to King Ptolemy I, as told by Proclus in his commentary on the Elements (5th century AD)",
 a:"Euclid taught mathematics in Alexandria in the time of Ptolemy I, around 300 BC. His Elements gathered the geometry and number theory of his day into thirteen books, each result proved from a few definitions, postulates and common notions. Almost nothing is known of his life: the little we have comes from writers centuries later. The Elements was copied, translated and taught for more than two thousand years, and every proposition in this game is from its first book.",bronze:false,bust:false};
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
function obsSync(){if(hallId!==48)OBSLEFT=false;if(OBS||OBSPREV||OBSLEFT||fade||scene!=="hall"||hallId!==48||scholar())return;obsOpen()}
function obsOpen(){let o=document.getElementById("obsov");if(!o){o=document.createElement("div");o.id="obsov";o.style.cssText="position:fixed;inset:0;z-index:6;background:#05060f;touch-action:none";document.body.appendChild(o)}
 o.innerHTML=`<canvas id="obsc" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas><div id="obsm" style="position:absolute;left:0;right:0;bottom:22px;text-align:center;color:#e8dcc0;font:16px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;pointer-events:none;transition:opacity 1s"></div><button class="btn" id="obsx" style="position:absolute;top:12px;left:12px">‹ Leave</button>`;o.style.display="block";
 const cv=document.getElementById("obsc"),g=cv.getContext("2d");OBS={cv,g,mode:"room",t0:now(),hits:[],stars:null};
 const msg=t=>{const m=document.getElementById("obsm");m.textContent=t};msg("Tap the telescope.");
 document.getElementById("obsx").onclick=()=>{if(OBS&&OBS.mode==="sky"){obsBack();return}obsHush();o.style.display="none";OBS=null;if(OBSPREV){OBSPREV=false;return}OBSLEFT=true;document.getElementById("back").click()};
 cv.onpointerdown=e=>{if(!OBS)return;const x=e.clientX,y=e.clientY;
  if(OBS.mode==="sky"){const T=(now()-OBS.t0)/1000;if(T<(OBS.end||1e9)){OBS.skipped=1;OBS.t0=now()-(OBS.end||0)*1000-50;obsHush(true)}else obsBack();return}
  for(const h of OBS.hits)if(x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1){if(h.kind==="scope")obsSky();else if(OBSPREV&&(h.kind==="panel"||h.kind==="crown"||h.kind==="euclid")){toast("Just watching: nothing here changes your game.")}else if(h.kind==="panel"){panelOpen(48)}else if(h.kind==="euclid"){statueTap(EUCLID)}else if(h.kind==="crown"){if(addInv("crown-elements")){S.crown48=1;save();bagIcon();sfxChime(true);toast("You take the Crown of the Elements.")}else toast("Your bag is full. Make room for the crown.")}return}};
 obsLoop()}
function obsBack(){obsHush();OBS.mode="room";OBS.t0=now();document.getElementById("obsm").textContent="";document.getElementById("obsx").textContent="‹ Leave"}
/* (2 Dec 2026, second cut) the film: tight on Book I, the camera travels left to right as 1 to 48 light, slowly for
   1-10 and then faster and faster, each with a little twinkle; then it rushes on to the right past the creatures and
   Books II-XIII and zooms far out to the Milky Way, with a rising whoosh and rumble that settles, lighter and more
   distant, into silence. Two seconds on the Milky Way in silence, then back to the observatory. */
function obsSky(){const M=starMap(),kinds=Object.keys(CREATURE_STARS).filter(k=>(S.slain||{})[k]>0),n=M.L.length;
 OBS.mode="sky";OBS.t0=now();OBS.skipped=0;OBS.map=M;OBS.kinds=kinds;OBS.books=null;OBS.plan=null;
 const tk=[0];let t=1.6;for(let k=1;k<=n;k++){tk[k]=t;t+=k<10?.7:Math.max(.1,.7*Math.pow(.93,k-9))}OBS.tk=tk;
 OBS.rushAt=tk[n]+.9;OBS.rushLen=12;OBS.end=OBS.rushAt+OBS.rushLen;OBS.hold=2;
 const R=rng(4801);OBS.field=Array.from({length:420},()=>[R(),R(),R()*R(),R()*6.28]);
 document.getElementById("obsm").textContent="";document.getElementById("obsx").textContent="‹ Step back";obsSound()}
/* the sounds, all scheduled at once on their own bus (so stepping back or skipping can silence them) */
function obsSound(){if(typeof ac==="undefined"||!ac)return;obsHush(true);const bus=ac.createGain();bus.gain.value=1;bus.connect(sfxBus);OBS.bus=bus;const b0=ac.currentTime+.05,tk=OBS.tk,n=tk.length-1,PENT=[0,2,4,7,9];
 try{musicBus.gain.setTargetAtTime(0,ac.currentTime,.4);musicBuf.gain.setTargetAtTime(0,ac.currentTime,.4)}catch(e){}
 /* a twinkle for each star of Book I: a soft bell, climbing a pentatonic scale over two octaves, with a faint sparkle an octave up */
 for(let k=1;k<=n;k++){const j=Math.round((k-1)*9/(n-1)),m=79+PENT[j%5]+12*Math.floor(j/5),t=b0+tk[k],v=k<=10?1:.75;
  tone(mtof(m),t,.02,"sine",.05*v,bus,{a:.003,r:1.2});tone(mtof(m+12),t+.025,.01,"sine",.016*v,bus,{a:.002,r:.6})}
 /* the rush: air through a falling filter and a low rumble, building, then settling thin and far away, then nothing */
 const T0=b0+OBS.rushAt,D=OBS.rushLen,at=f=>T0+f*D;
 const src=ac.createBufferSource();src.buffer=NB;src.loop=true;const lp=ac.createBiquadFilter();lp.type="lowpass";lp.Q.value=.8;const g=ac.createGain();g.gain.value=0;src.connect(lp);lp.connect(g);g.connect(bus);
 lp.frequency.setValueAtTime(2400,T0);lp.frequency.exponentialRampToValueAtTime(170,at(.6));lp.frequency.exponentialRampToValueAtTime(1100,at(.85));lp.frequency.exponentialRampToValueAtTime(2600,at(1));
 g.gain.setValueAtTime(0,T0);g.gain.linearRampToValueAtTime(.05,at(.15));g.gain.linearRampToValueAtTime(.42,at(.6));g.gain.linearRampToValueAtTime(.06,at(.78));g.gain.linearRampToValueAtTime(.015,at(.92));g.gain.linearRampToValueAtTime(0,at(1));
 src.start(T0);src.stop(at(1)+.1);
 const rl=ac.createBiquadFilter();rl.type="lowpass";rl.frequency.value=150;const rg=ac.createGain();rg.gain.value=0;rl.connect(rg);rg.connect(bus);const os=[];
 for(const[f0,ty]of[[46,"sawtooth"],[34.5,"triangle"]]){const o=ac.createOscillator();o.type=ty;o.frequency.setValueAtTime(f0,T0);o.frequency.exponentialRampToValueAtTime(f0*.62,at(.6));o.frequency.exponentialRampToValueAtTime(f0*.8,at(1));o.connect(rl);o.start(T0);o.stop(at(1)+.1);os.push(o)}
 rg.gain.setValueAtTime(0,T0);rg.gain.linearRampToValueAtTime(.1,at(.3));rg.gain.linearRampToValueAtTime(.55,at(.6));rg.gain.linearRampToValueAtTime(.04,at(.8));rg.gain.linearRampToValueAtTime(0,at(.95));
 OBS.srcs=[src,...os]}
function obsHush(keepMusic){if(OBS&&OBS.bus&&typeof ac!=="undefined"&&ac){const b=OBS.bus;b.gain.setTargetAtTime(0,ac.currentTime,.08);for(const x of OBS.srcs||[])try{x.stop(ac.currentTime+.4)}catch(e){}setTimeout(()=>{try{b.disconnect()}catch(e){}},800);OBS.bus=null;OBS.srcs=null}
 if(!keepMusic&&typeof setVol==="function"&&typeof ac!=="undefined"&&ac)setVol()}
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
 /* the alcove at the left: a sealed panel until room 48's knight's tour is solved, then Euclid's statue, broken or whole */
 {const ax0=cx-W*.36,ay=fy+H*.12,as=s*.34;g.fillStyle="#17120d";g.beginPath();g.moveTo(ax0-as*.32,ay);g.lineTo(ax0-as*.32,ay-as*.9);g.quadraticCurveTo(ax0,ay-as*1.25,ax0+as*.32,ay-as*.9);g.lineTo(ax0+as*.32,ay);g.closePath();g.fill();g.strokeStyle="#6b5230";g.lineWidth=3;g.stroke();
  if(!trapsOff(48)){const pw=as*.42,px0=ax0-pw/2,py0=ay-as*.78;for(let r=0;r<6;r++)for(let c=0;c<6;c++){g.fillStyle=(r+c)%2?"#8a6a3a":"#c9a55a";g.fillRect(px0+c*pw/6,py0+r*pw/6,pw/6,pw/6)}g.strokeStyle=`rgba(255,220,140,${.4+.3*Math.sin(T*3)})`;g.lineWidth=2;g.strokeRect(px0-3,py0-3,pw+6,pw+6);
   OBS.hits.push({kind:"panel",x0:ax0-as*.32,x1:ax0+as*.32,y0:ay-as*1.1,y1:ay})}
  else{g.fillStyle="#8a7f70";g.fillRect(ax0-as*.16,ay-as*.28,as*.32,as*.28);g.fillStyle="#a89c8a";g.fillRect(ax0-as*.19,ay-as*.3,as*.38,as*.04);
   if(statueDone(1)&&window.STATUES)STATUES.draw(g,EUCLID,ax0,ay-as*.3-as*.62,as*.33);
   else{const got=(S.statues||{})[1]||0;g.fillStyle="#cfc6b4";g.beginPath();g.moveTo(ax0-as*.1,ay-as*.3);g.lineTo(ax0-as*.07,ay-as*.3-as*.25*(.4+got/10));g.lineTo(ax0+as*.03,ay-as*.3-as*.18*(.4+got/10));g.lineTo(ax0+as*.1,ay-as*.3);g.closePath();g.fill();
    g.fillStyle="#b9b0a0";g.fillRect(ax0+as*.12,ay-as*.06,as*.07,as*.05);g.fillRect(ax0-as*.24,ay-as*.04,as*.05,as*.04)}
   OBS.hits.push({kind:"euclid",x0:ax0-as*.32,x1:ax0+as*.32,y0:ay-as*1.1,y1:ay})}}
 /* the crown on its cushion, until you take it */
 if(!S.crown48){const kx=cx+W*.3,ky=fy+H*.13,ks=s*.12;g.fillStyle="#4a3a2a";g.fillRect(kx-ks*.25,ky-ks*.1,ks*.5,ks*.6);g.fillStyle="#7a1f2a";g.beginPath();g.ellipse(kx,ky-ks*.12,ks*.42,ks*.14,0,0,7);g.fill();
  ITEMART.draw(g,"crown-elements",kx,ky-ks*.2,ks,{fill:0});OBS.hits.push({kind:"crown",x0:kx-ks*.6,x1:kx+ks*.6,y0:ky-ks*1.1,y1:ky+ks*.5})}
 const vg=g.createRadialGradient(cx,H*.55,Math.min(W,H)*.3,cx,H*.55,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.7)");g.fillStyle=vg;g.fillRect(0,0,W,H)}
/* Books II–XIII (Fitzpatrick's citations, euclid-deps.js), each laid out like Book I (columns by depth of reliance
   within its book) and set along a spiral arm out from Book I. World units are the view's first frame. */
function obsBooks(W,H,M,sx,sy,ox,oy){const D=window.EUCLID_DEPS||{},out=[],key=k=>k.split(".").map(Number),sp=30*Math.max(sx,.6);
 const raw=[];for(let b=2;b<=13;b++){const ids=Object.keys(D).filter(k=>key(k)[0]===b).sort((p,q)=>key(p)[1]-key(q)[1]),n=ids.length,ix={};ids.forEach((k,i)=>ix[k]=i);
  const E=[];ids.forEach((k,i)=>(D[k]||[]).forEach(q=>{if(ix[q]!=null&&ix[q]!==i)E.push([ix[q],i])}));
  /* a force layout: linked stars pull together, all stars push apart; starts in reading order round a circle, so it is the same every time */
  const P=ids.map((_,i)=>{const a=i*2.39996,r=Math.sqrt(i+1);return[Math.cos(a)*r,Math.sin(a)*r]});
  for(let it=0;it<260;it++){const F=P.map(()=>[0,0]),cool=1-it/260;
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=P[i][0]-P[j][0],dy=P[i][1]-P[j][1],d2=dx*dx+dy*dy+.01,f=1/d2;F[i][0]+=dx*f*1.6;F[i][1]+=dy*f*1.6;F[j][0]-=dx*f*1.6;F[j][1]-=dy*f*1.6}
   for(const[i,j]of E){const dx=P[j][0]-P[i][0],dy=P[j][1]-P[i][1],d=Math.hypot(dx,dy)+.01,f=(d-1)*.08;F[i][0]+=dx/d*f;F[i][1]+=dy/d*f;F[j][0]-=dx/d*f;F[j][1]-=dy/d*f}
   for(let i=0;i<n;i++){F[i][0]-=P[i][0]*.01;F[i][1]-=P[i][1]*.01;const m=Math.hypot(...F[i]),c=Math.min(m,.5*cool+.02)/(m||1);P[i][0]+=F[i][0]*c;P[i][1]+=F[i][1]*c}}
  const mx=P.reduce((s,p)=>s+p[0],0)/n,my=P.reduce((s,p)=>s+p[1],0)/n,R=Math.max(...P.map(p=>Math.hypot(p[0]-mx,p[1]-my)))||1;
  raw.push({b,ids,P:P.map(p=>[(p[0]-mx),(p[1]-my)]),rad:R})}
 /* scale so neighbouring stars sit about as far apart as in Book I, then (2 Dec 2026) set the books in a line running on
    to the right of Book I, gently up and down, after a stretch of sky for the creatures, so the camera only ever travels
    left to right */
 const xr=ox+M.Wd*sx,CRW=Math.max(W*.8,S0w(W,H)*1.2);let x=xr+CRW;
 raw.forEach((bk,i)=>{const s=sp*Math.sqrt(bk.ids.length)/bk.rad*.85,R=bk.rad*s;x+=R;const cx=x,cy=H/2+Math.sin(i*1.7+.6)*H*.3,pos={};
  bk.ids.forEach((k,j)=>pos[k]=[cx+bk.P[j][0]*s,cy+bk.P[j][1]*s]);out.push({b:bk.b,ids:bk.ids,pos,cx,cy,w:2*R,h:2*R});x+=R+sp*2.5})
 const p1={};for(const p of M.L)p1["1."+p.id]=[ox+M.pos[p.id][0]*sx,oy+M.pos[p.id][1]*sy];
 /* the creatures' places: across that stretch, above and below the middle */
 const cr={};Object.keys(CREATURE_STARS).forEach((k,i)=>{const sz=CREATURE_SLOTS[k][2]*S0w(W,H)*.9;cr[k]={x:xr+CRW*(i+.6)/5.4-sz/2,y:H/2+(i%2?-1:1)*H*.2-sz/2,sz}});
 return{list:out,p1,xr,CRW,cr,x0:ox,y0:oy}}
const S0w=(W,H)=>Math.min(W,H);
const smooth=u=>u<=0?0:u>=1?1:u*u*(3-2*u);
/* the camera (2 Dec 2026, second cut). Book I: tight at first (2.4 times), following the newest lit star from the left,
   never moving back; by 48 the whole of Book I is in view. Then the rush: on to the right across the creatures and Books
   II-XIII, and far out to the Milky Way, slow to start, fastest in the middle, settling at the end. */
function obsPlan(W,H){const BK=OBS.books,M=OBS.map,n=M.L.length,tk=OBS.tk,keys=[];let mx=-1e9,px=-1e9;const zT=2.4;
 for(let k=1;k<=n;k++){const p=BK.p1["1."+k];if(!p)continue;mx=Math.max(mx,p[0]);const f=(k-1)/(n-1),z=Math.exp(Math.log(zT)*Math.pow(1-f,1.3)),xc=Math.max(px,mx-.22*W/z,BK.x0+.5*W/z);px=xc;
  let ys=0,c=0;for(let j=Math.max(1,k-4);j<=k;j++){const q=BK.p1["1."+j];if(q){ys+=q[1];c++}}keys.push({t:tk[k],x:xc,y:.5*H/2+.5*ys/c,z})}
 keys.unshift(Object.assign({},keys[0],{t:0}));
 const B=BK.list;let x0=BK.x0,y0=1e9,x1=-1e9,y1=-1e9;for(const bk of B){x1=Math.max(x1,bk.cx+bk.w/2);y0=Math.min(y0,bk.cy-bk.h/2);y1=Math.max(y1,bk.cy+bk.h/2)}y0=Math.min(y0,BK.y0);y1=Math.max(y1,H-BK.y0);
 const zAll=Math.min(W*.92/(x1-x0),H*.92/(y1-y0)),ex=(x0+x1)/2,ey=(y0+y1)/2,Es=Math.max(x1-x0,y1-y0);
 if(!OBS.galaxy)OBS.galaxy=obsGalaxy(ex,ey,Es);const G=OBS.galaxy;OBS.zAll=zAll;
 const last=keys[keys.length-1],P=[{x:last.x,y:last.y,z:last.z},{x:Math.max(ex,last.x+W*.5),y:ey,z:zAll},{x:Math.max(G.cx,ex+W),y:G.cy,z:Math.min(W/G.L*1.05,H/(G.s*7))}];
 OBS.plan={keys,P,s1:.45};
 /* when the camera reaches each book and each creature's place, it lights (sampled once) */
 const seen=x=>{for(let T=0;T<=OBS.end;T+=.05){const c=obsCam(W,H,T);if(c.x+W/(2*c.z)>=x)return T}return OBS.end};
 for(const bk of B)bk.t0=seen(bk.cx-bk.w/2);OBS.crT={};for(const k in BK.cr)OBS.crT[k]=seen(BK.cr[k].x+BK.cr[k].sz*.3)}
const easeRush=u=>u<=0?0:u>=1?1:(1-Math.cos(Math.PI*Math.pow(u,1.45)))/2;
function obsCam(W,H,T){const{keys,P,s1}=OBS.plan;
 if(T<OBS.rushAt){if(T<=keys[0].t)return keys[0];for(let i=1;i<keys.length;i++)if(T<=keys[i].t){const a=keys[i-1],b=keys[i],u=smooth((T-a.t)/(b.t-a.t));return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:Math.exp(Math.log(a.z)+(Math.log(b.z)-Math.log(a.z))*u)}}return keys[keys.length-1]}
 const s=easeRush((T-OBS.rushAt)/OBS.rushLen),[a,b,u]=s<s1?[P[0],P[1],s/s1]:[P[1],P[2],(s-s1)/(1-s1)];
 return{x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:Math.exp(Math.log(a.z)+(Math.log(b.z)-Math.log(a.z))*u)}}
/* through the eyepiece: the Book I map lights up, the creatures rise, then the view pans out across the rest of Euclid */
function obsStars(g,W,H,T){const M=OBS.map,cx=W/2,cy=H/2,S0=Math.min(W,H),open=Math.min(1,T/1.2);
 const sx=Math.min(W*.66/M.Wd,H*.58/M.Hd),sy=Math.min(H*.5/M.Hd,sx*2.2),ox=cx-M.Wd*sx/2,oy=cy-M.Hd*sy/2;
 if(!OBS.books||OBS.books.W!==W||OBS.books.H!==H){OBS.books=obsBooks(W,H,M,sx,sy,ox,oy);OBS.books.W=W;OBS.books.H=H;OBS.galaxy=null;obsPlan(W,H)}
 const cam=obsCam(W,H,T),z=cam.z,V=([x,y])=>[(x-cam.x)*z+cx,(y-cam.y)*z+cy];
 g.fillStyle="#000";g.fillRect(0,0,W,H);g.save();g.beginPath();g.arc(cx,cy,Math.hypot(W,H)/2*open,0,7);g.clip();
 const bg=g.createRadialGradient(cx,cy,10,cx,cy,Math.hypot(W,H)/2);bg.addColorStop(0,"#141a38");bg.addColorStop(1,"#03040c");g.fillStyle=bg;g.fillRect(0,0,W,H);
 const after=Math.max(0,T-OBS.end);if(after>0&&!OBS.skipped&&!S.stargazer&&!OBSPREV){S.stargazer=1;save();achCheck(true)}if(after>OBS.hold&&!OBS.released){OBS.released=1;setTimeout(()=>{if(OBS&&OBS.mode==="sky")obsBack()},0)}g.save();g.translate(cx,cy);g.rotate(after*.02);g.translate(-cx,-cy);
 for(const[x,y,b,ph]of OBS.field){const tw=.6+.4*Math.sin(T*1.3+ph);g.fillStyle=`rgba(225,232,255,${(.15+b*.7)*tw})`;const X=(x-.5)*Math.hypot(W,H)*1.1+cx,Y=(y-.5)*Math.hypot(W,H)*1.1+cy;g.fillRect(X,Y,1+b*1.5,1+b*1.5)}
 g.restore();const sway=Math.sin(after*.15)*.025;g.translate(cx,cy);g.rotate(sway);g.translate(-cx,-cy);
 const ga=OBS.galaxy&&z<OBS.zAll*.98?Math.min(1,Math.log(OBS.zAll/z)/Math.log(3)):0;if(ga>0)obsDrawGalaxy(g,W,H,V,z,ga);g.globalAlpha=1-.45*ga;
 const star=(p,l,r0)=>{const[x,y]=V(p),r=Math.max(.8,(r0+3*l)*Math.sqrt(z));if(x<-20||y<-20||x>W+20||y>H+20)return;if(l>0&&r>1.5){l*=Math.min(1,z*1.6);const gl=g.createRadialGradient(x,y,0,x,y,r*4);gl.addColorStop(0,`rgba(255,255,255,${.35*l})`);gl.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gl;g.beginPath();g.arc(x,y,r*4,0,7);g.fill()}
  g.fillStyle=l>0?`rgb(${125+130*l},${132+123*l},${148+107*l})`:"#5d6474";g.beginPath();g.arc(x,y,r,0,7);g.fill()};
 const line=(a,b,al,u=1)=>{const A=V(a),B=V(b);g.strokeStyle=al;g.beginPath();g.moveTo(...A);g.lineTo(A[0]+(B[0]-A[0])*u,A[1]+(B[1]-A[1])*u);g.stroke()};
 /* Books II–XIII: each lights as the view reaches it */
 const D=window.EUCLID_DEPS||{},BK=OBS.books,litB=(b,k)=>{if(b===1)return Math.max(0,Math.min(1,(T-OBS.tk[+k.split(".")[1]])/.5));const bk=BK.list[b-2],i=bk.ids.indexOf(k);return Math.max(0,Math.min(1,(T-bk.t0-i/bk.ids.length*1.2)/.5))},P=k=>{const b=+k.split(".")[0];return b===1?BK.p1[k]:BK.list[b-2]&&BK.list[b-2].pos[k]};
 g.lineWidth=Math.max(.5,1.1*Math.sqrt(z));
 if(T>OBS.rushAt-1)for(const bk of BK.list)for(const k of bk.ids)for(const q of D[k]||[]){const a=P(q),b=P(k);if(!a||!b)continue;const same=+q.split(".")[0]===bk.b,l=Math.min(litB(bk.b,k),litB(+q.split(".")[0],q));
  if(same)line(a,b,"rgba(140,150,170,.1)");if(l>0)line(a,b,same?`rgba(220,232,255,${.45*l})`:`rgba(200,214,255,${.045*l})`)}
 if(T>OBS.rushAt-1)for(const bk of BK.list)for(const k of bk.ids)star(bk.pos[k],litB(bk.b,k),1.6);
 /* Book I */
 const litAt=id=>OBS.tk[id],lit=id=>Math.max(0,Math.min(1,(T-litAt(id))/.5)),P1=id=>BK.p1["1."+id];
 for(const p of M.L)for(const q of p.uses)if(M.pos[q]){const u=Math.max(0,Math.min(1,(T-litAt(p.id))/.8));line(P1(q),P1(p.id),"rgba(140,150,170,.14)");if(u>0)line(P1(q),P1(p.id),`rgba(220,232,255,${.5*u})`,u)}
 for(const p of M.L)star(P1(p.id),lit(p.id),2);
 /* the creatures rise into the sky around the map, brighter the more of that kind you killed */
 OBS.kinds.forEach((k,i)=>{const u=Math.max(0,Math.min(1,(T-OBS.crT[k])/1.6));if(!u)return;const C=CREATURE_STARS[k],cp=BK.cr[k],n=(S.slain||{})[k]||0,br=(.35+.65*Math.min(1,n/6))*u,sz=cp.sz,bx=cp.x,by=cp.y+(1-u)*sz*.25,pt=j=>[bx+C.s[j][0]*sz,by+C.s[j][1]*sz*.7];
  g.lineWidth=1;for(const[a,b]of C.e)line(pt(a),pt(b),`rgba(200,214,255,${.35*br})`);
  C.s.forEach((_,j)=>{const[x,y]=V(pt(j)),tw=.8+.2*Math.sin(T*2+j);g.fillStyle=`rgba(240,236,255,${br*tw})`;g.beginPath();g.arc(x,y,Math.max(.8,(1.6+1.6*br)*Math.sqrt(z)),0,7);g.fill()})});
 g.restore();const vg=g.createRadialGradient(cx,cy,Math.min(W,H)*.35,cx,cy,Math.hypot(W,H)/2);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.55)");g.fillStyle=vg;g.fillRect(0,0,W,H)}
/* the Milky Way of mathematics (part 3): past Euclid, a vast band of unknown, unlabelled clusters, each a little web of
   stars, in a haze of dust. None of them is a real map: they stand for all the mathematics not drawn here. Euclid sits
   off to one side of the band, as the Sun does in ours. */
function obsGalaxy(ex,ey,Es){const R=rng(4848),gs=()=>{let s=0;for(let i=0;i<4;i++)s+=R();return(s-2)/.577},L=Es*34,s=Es*2.4,ang=-.32,ca=Math.cos(ang),sa=Math.sin(ang),
  cx=ex+ca*L*.18-sa*s*.55,cy=ey+sa*L*.18+ca*s*.55,at=(u,v)=>[cx+ca*u-sa*v,cy+sa*u+ca*v],cl=[];
 for(let i=0;i<360;i++){const u=gs()*L*.22,bul=1+1.2*Math.exp(-((u/(L*.12))**2)),v=gs()*s*.45*bul,[x,y]=at(u,v);if(Math.hypot(x-ex,y-ey)<Es*.9)continue;
  const n=8+Math.floor(R()*R()*70),rc=Es*(.06+R()*.22)*Math.sqrt(n/30),P=[],E=[];
  for(let j=0;j<n;j++){P.push([x+gs()*rc*.5,y+gs()*rc*.5]);if(j){let b=-1,bd=1e18;for(let k=0;k<j;k++){const d=(P[k][0]-P[j][0])**2+(P[k][1]-P[j][1])**2;if(d<bd){bd=d;b=k}}E.push([b,j]);if(R()<.35){const k=Math.floor(R()*j);if(k!==b)E.push([k,j])}}}
  cl.push({x,y,rc,P,E,b:.45+R()*.55})}
 /* the glow, a dark dust lane and fine dust, painted once onto a canvas laid along the band */
 const LW=L*1.5,LH=s*11,cw=2600,ch=Math.round(cw*LH/LW),cv=document.createElement("canvas");cv.width=cw;cv.height=ch;const q=cv.getContext("2d"),k=cw/LW,U=u=>(u+LW/2)*k,Vv=v=>(v+LH/2)*k;
 for(let i=0;i<1400;i++){const u=gs()*L*.22,bul=Math.exp(-((u/(L*.1))**2)),v=gs()*s*.45*(1+.45*bul),r=(s*(.3+R()*.6)+bul*s*.25)*k,x=U(u),y=Vv(v),G=q.createRadialGradient(x,y,0,x,y,r),w=bul>.4;
  G.addColorStop(0,w?`rgba(255,220,186,${.01+bul*.022})`:`rgba(150,170,255,.012)`);G.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=G;q.fillRect(x-r,y-r,2*r,2*r)}
 for(let i=0;i<420;i++){const u=gs()*L*.2,v=s*(.08+Math.sin(u/L*9)*.12)+gs()*s*.12,r=s*(.1+R()*.22)*k,x=U(u),y=Vv(v),G=q.createRadialGradient(x,y,0,x,y,r);G.addColorStop(0,"rgba(2,3,10,.07)");G.addColorStop(1,"rgba(2,3,10,0)");q.fillStyle=G;q.fillRect(x-r,y-r,2*r,2*r)}
 for(let i=0;i<30000;i++){const u=gs()*L*.23,bul=1+1.4*Math.exp(-((u/(L*.12))**2)),v=gs()*s*.5*bul,a=.1+R()*.45;q.fillStyle=R()<.2?`rgba(255,230,200,${a})`:`rgba(215,224,255,${a})`;q.fillRect(U(u),Vv(v),R()<.1?2:1,R()<.1?2:1)}
 return{cx,cy,L,s,cl,img:cv,ang,ox:-LW/2,oy:-LH/2,k}}
function obsDrawGalaxy(g,W,H,V,z,a){const G=OBS.galaxy;if(a<=0)return;
 {const[X,Y]=V([G.cx,G.cy]);g.save();g.globalAlpha=Math.max(0,Math.min(1,(Math.log(OBS.zAll/z)-Math.log(3))/Math.log(5)));g.translate(X,Y);g.rotate(G.ang);g.scale(z/G.k,z/G.k);g.drawImage(G.img,G.ox*G.k,G.oy*G.k);g.restore()}
 g.lineWidth=.6;for(const c of G.cl){const[X,Y]=V([c.x,c.y]),r=c.rc*z*2+4;if(X<-r||Y<-r||X>W+r||Y>H+r)continue;
  if(c.rc*z>3){g.strokeStyle=`rgba(190,204,255,${.16*a*c.b})`;g.beginPath();for(const[i,j]of c.E){g.moveTo(...V(c.P[i]));g.lineTo(...V(c.P[j]))}g.stroke()}
  const sz=Math.max(.9,Math.min(2.4,c.rc*z*.08+.9));g.fillStyle=`rgba(236,240,255,${.75*a*c.b})`;for(const p of c.P){const[px,py]=V(p);g.fillRect(px-sz/2,py-sz/2,sz,sz)}}}
/* Settings → Testing: watch the ending from anywhere (the observatory and its telescope; nothing is changed) */
function obsPreview(){if(OBS)return;OBSPREV=true;if(typeof menuClose==="function")menuClose();if(typeof hideDlgs==="function")hideDlgs();obsOpen()}
