/* ---------- kitchens: the Tower of Hanoi with dishes (2 Dec 2026) ----------
   In every kitchen, the dish shelf by the stove opens a stack of dishes on the first of three posts, the blue china plate at the
   bottom. Lift the others off it onto another post: one dish at a time, only the top dish of a stack, and never a bigger
   dish on a smaller one. When the blue china is freed (every other dish lifted off it into one stack on another post), the kitchen gives 3 cooked
   foods fitted to the room. Once a day in each kitchen (S.hanoi[room] = the day). Since 8 Dec 2026 the size and rules come
   from the player's level (HANLV below), not the room; before that: 4 dishes up to room 14, 5 to 29,
   6 after; the fewest moves to free it from under n-1 dishes is 2^(n-1) - 1. */
let HAN=null;
const hanoiDone=n=>(S.hanoi||{})[n]===today();
/* (8 Dec 2026) the puzzle adapts to the player, not the room: a win moves the next one up a level, quitting moves it down
   one (S.hanLv). Levels (dishes counting the blue china; fewest moves found by a solver, so each can be done): more dishes,
   then a named post the stack must end on, then a long shelf where a dish moves only to the next post. */
const HANLV=[{nd:4,best:7},{nd:5,best:15},{nd:5,tg:2,best:15},{nd:6,tg:2,best:31},{nd:4,adj:1,best:13},{nd:4,adj:1,tg:2,best:26},{nd:5,adj:1,best:40},{nd:5,adj:1,tg:2,best:80}];
function hanoiOpen(){const room=hallId;if(hanoiDone(room)){toast("You freed the blue china here today. The dishes are stacked again tomorrow.");return}
 const lv=lvl(room),hl=Math.max(0,Math.min(HANLV.length-1,S.hanLv||0)),LV=HANLV[hl],nd=LV.nd;HAN={room,nd,hl,LV,posts:[[...Array(nd).keys()].map(i=>nd-i),[],[]],moves:0,drag:null};
 let o=document.getElementById("hanov");if(!o){o=document.createElement("div");o.id="hanov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;color:#f0e2c0;font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:center";document.body.appendChild(o)}
 o.innerHTML=`<div style="font:600 19px 'Josefin Sans',system-ui,sans-serif;margin:4px">Stacked dishes</div><div style="max-width:min(520px,92vw);margin:2px 10px 8px;color:#d8c8a0">The blue china is at the bottom of the stack. Free it: lift every other dish off it and stack them all on another post. Drag one dish at a time, only from the top of a stack, and never put a bigger dish on a smaller one. Free the blue china and the kitchen gives you three cooked foods.</div><div style="font:600 14px system-ui,sans-serif;color:#ffd27a;margin-bottom:6px">Level ${hl+1} of ${HANLV.length}${LV.tg!=null?" · stack them on the gold post":""}${LV.adj?" · a long shelf: a dish moves only to the next post":""}</div><canvas id="hanc" style="touch-action:none;max-width:94vw;max-height:50vh"></canvas><div id="hanm" style="margin:6px;min-height:1.4em"></div><div><button class="btn" id="hanr">Start again</button> <button class="btn" id="hanx">Close</button></div>`;o.style.display="flex";
 const Wd=480,Hd=260,dpr=Math.min(2,devicePixelRatio||1),cv=document.getElementById("hanc");cv.width=Wd*dpr;cv.height=Hd*dpr;cv.style.width=Wd+"px";cv.style.aspectRatio=Wd+"/"+Hd;const g=cv.getContext("2d");g.scale(dpr,dpr);
 const px=i=>Wd*(i*2+1)/6,base=Hd-30,dh=Math.min(30,(Hd-80)/nd),dw=s=>40+s*(100/nd),msg=t=>document.getElementById("hanm").textContent=t,best=LV.best,freed=()=>HAN.posts.some(P=>P.length===1&&P[0]===nd)&&HAN.posts.some((P,i)=>P.length===nd-1&&(LV.tg==null||i===LV.tg));
 const dish=(x,y,s,lift)=>{const w=dw(s),blue=s===nd;g.save();g.translate(x,y);const G=g.createLinearGradient(0,-dh/2,0,dh/2);G.addColorStop(0,blue?"#e8f0ff":"#fbf7ee");G.addColorStop(1,blue?"#9fb4d8":"#cfc6b4");g.fillStyle=G;g.beginPath();g.ellipse(0,0,w/2,dh*.42,0,0,7);g.fill();g.strokeStyle=blue?"#2c4f9e":"#9c8f78";g.lineWidth=blue?2.5:1.5;g.stroke();
  g.beginPath();g.ellipse(0,0,w/2-6,dh*.42-4,0,0,7);g.strokeStyle=blue?"#2c4f9e":"rgba(156,143,120,.6)";g.lineWidth=blue?2:1;g.setLineDash(blue?[4,3]:[]);g.stroke();g.setLineDash([]);if(lift){g.shadowColor="rgba(0,0,0,.5)"}g.restore()};
 const draw=()=>{g.clearRect(0,0,Wd,Hd);g.fillStyle="#5a3d22";g.fillRect(20,base,Wd-40,12);for(let i=0;i<3;i++){const tg=LV.tg===i;if(tg){g.fillStyle="rgba(255,200,90,.25)";g.fillRect(px(i)-Wd/7,base-dh*nd-34,Wd/3.5,dh*nd+34)}g.fillStyle=tg?"#e3b04b":"#7a5530";g.fillRect(px(i)-5,base-dh*nd-30,10,dh*nd+30)}if(LV.adj){g.fillStyle="#ffd27a";g.font="600 13px system-ui,sans-serif";g.textAlign="center";g.fillText("⇄",(px(0)+px(1))/2,base+26);g.fillText("⇄",(px(1)+px(2))/2,base+26)}
  HAN.posts.forEach((P,i)=>P.forEach((s,j)=>{if(HAN.drag&&HAN.drag.from===i&&j===P.length-1)return;dish(px(i),base-dh*(j+.5),s)}));if(HAN.drag)dish(HAN.drag.x,HAN.drag.y,HAN.drag.s,true)};
 const at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*Wd/b.width,(e.clientY-b.top)*Hd/b.height]},post=p=>Math.max(0,Math.min(2,Math.floor(p[0]/(Wd/3))));
 const status=()=>msg(`Moves: ${HAN.moves}. The fewest it can be done in is ${best}.`);
 cv.onpointerdown=e=>{const p=at(e),i=post(p),P=HAN.posts[i];if(!P.length)return;HAN.drag={from:i,s:P[P.length-1],x:p[0],y:p[1]};cv.setPointerCapture(e.pointerId);draw()};
 cv.onpointermove=e=>{if(!HAN||!HAN.drag)return;const p=at(e);HAN.drag.x=p[0];HAN.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!HAN||!HAN.drag)return;const d=HAN.drag,to=post(at(e)),T=HAN.posts[to];HAN.drag=null;
  if(to!==d.from){if(LV.adj&&Math.abs(to-d.from)>1)msg("This shelf is long: move a dish only to the next post.");else if(T.length&&T[T.length-1]<d.s)msg("A bigger dish can't go on a smaller one.");else{HAN.posts[d.from].pop();T.push(d.s);HAN.moves++;sfxChime(false);status();
   if(freed()){draw();win();return}}}draw()};
 const win=()=>{HAN.won=1;S.hanLv=Math.min(HANLV.length-1,hl+1);S.hanoi=S.hanoi||{};S.hanoi[room]=today();if(nd===6&&HAN.moves===best)S.hanBest5=1;achAdd("han",room);const ok=id=>{const it=itemById(id);return it&&tierOK(it,lv)},pool=Object.keys(ITEMCSV).filter(id=>/^(dish-|cooked-)/.test(id)&&ok(id)),got=[];
  for(let k=0;k<3;k++){const id=pool.length?pool[Math.floor(Math.random()*pool.length)]:"dish-potato-baked";if(addInv(id))got.push(itemById(id).name);else(S.drops[room]=S.drops[room]||[]).push({uid:"h"+Date.now()+k,id,x:CAM.x,z:CAM.z+1.4})}
  save();bagIcon();sfxChime(true);msg(HAN.moves===best?`Done in ${best} moves, the fewest possible!`:`Done in ${HAN.moves} moves.`);setTimeout(()=>{o.style.display="none";HAN=null;toast(`The blue china is free. The kitchen gives you: ${got.length?got.join(", "):"three dishes, set on the floor (your bag is full)"}.`)},1500)};
 document.getElementById("hanr").onclick=()=>{if(HAN){HAN.posts=[[...Array(nd).keys()].map(i=>nd-i),[],[]];HAN.moves=0;status();draw()}};
 document.getElementById("hanx").onclick=()=>{if(HAN&&!HAN.won){S.hanLv=Math.max(0,hl-1);save()}o.style.display="none";HAN=null}; /* quitting: the next one is a level easier */
 status();draw()}
function hanoiSync(){} /* (2 Dec 2026) no HUD button now: the dish shelf beside the stove opens it (dishShelf below) */
/* the dish shelf beside every kitchen's stove (2 Dec 2026): a wall shelf, its dishes in crooked piles with the blue china
   trapped at the bottom of one until the puzzle is solved today; then tidy, one neat stack and the blue china stood
   upright on its stand. Tap it to play. x, y: the middle of the plank on screen; s: pixels per metre. */
function dishShelf(g,x,y,s,tidy,seed,t,cue){const R=rng(seed*13+7),W=1.25*s,dish=(cx,cy,w,blue,rot)=>{g.save();g.translate(cx,cy);g.rotate(rot||0);const h=w*.16;
  g.fillStyle=blue?"#dfe8fb":"#f6f1e4";g.strokeStyle=blue?"#2c4f9e":"rgba(110,96,74,.8)";g.lineWidth=Math.max(1,s*.006);g.beginPath();g.ellipse(0,0,w/2,h/2,0,0,7);g.fill();g.stroke();
  if(blue){g.strokeStyle="#2c4f9e";g.beginPath();g.ellipse(0,0,w*.34,h*.3,0,0,7);g.stroke()}g.restore()};
 g.fillStyle="#7a4f2c";g.fillRect(x-W/2,y,W,s*.05);g.fillStyle="#4e321c";for(const dx of[-.38,.38]){g.beginPath();g.moveTo(x+dx*W,y+s*.05);g.lineTo(x+dx*W,y+s*.2);g.lineTo(x+dx*W-s*.07*Math.sign(dx),y+s*.05);g.fill()}
 const dw=s*.3,dh=dw*.16*.9;
 if(tidy){for(let i=0;i<5;i++)dish(x+W*.25,y-dh*(i+.5),dw*(1-i*.1),false,0);
  g.strokeStyle="#5a3a24";g.lineWidth=Math.max(1,s*.012);g.beginPath();g.moveTo(x-W*.18,y);g.lineTo(x-W*.12,y-s*.08);g.lineTo(x-W*.06,y);g.stroke();
  g.save();g.translate(x-W*.12,y-s*.2);g.fillStyle="#dfe8fb";g.strokeStyle="#2c4f9e";g.lineWidth=Math.max(1,s*.008);g.beginPath();g.arc(0,0,s*.15,0,7);g.fill();g.stroke();g.beginPath();g.arc(0,0,s*.1,0,7);g.stroke();
  for(let k=0;k<8;k++){const a=k/8*6.283;g.beginPath();g.arc(Math.cos(a)*s*.125,Math.sin(a)*s*.125,s*.012,0,7);g.fillStyle="#2c4f9e";g.fill()}g.restore();
  g.fillStyle="#6a3a2a";g.fillRect(x-W*.44,y-s*.1,s*.07,s*.1);g.fillStyle="#c8b89a";g.fillRect(x+W*.04,y-s*.08,s*.06,s*.08)}
 else{const pile=(px,n,blue)=>{let yy=y;for(let i=0;i<n;i++){const w=dw*(blue&&!i?1.02:.75+R()*.3);dish(px+(R()-.5)*s*.04,yy-dh*.5,w,blue&&!i,(R()-.5)*.22);yy-=dh*(.85+R()*.2)}};
  pile(x-W*.28,5,true);pile(x+W*.05,3,false);
  g.save();g.translate(x+W*.33,y-dw*.45);g.rotate(.35);g.fillStyle="#f6f1e4";g.strokeStyle="rgba(110,96,74,.8)";g.lineWidth=Math.max(1,s*.006);g.beginPath();g.ellipse(0,0,dw*.16,dw*.48,0,0,7);g.fill();g.stroke();g.restore();
  g.save();g.translate(x+W*.18,y-s*.035);g.rotate(1.45);g.fillStyle="#c8b89a";g.fillRect(-s*.035,-s*.03,s*.07,s*.06);g.restore();
  if(cue){const a=.35+.3*Math.sin(t*3);g.strokeStyle=`rgba(255,214,120,${a})`;g.lineWidth=Math.max(1.5,s*.01);g.beginPath();g.ellipse(x-W*.28,y-dh*2.4,dw*.75,dh*4,0,0,7);g.stroke()}}}
