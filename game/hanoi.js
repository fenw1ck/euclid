/* ---------- kitchens: the Tower of Hanoi with dishes (2 Dec 2026) ----------
   In every kitchen, "Stacked dishes" opens a stack of dishes on the first of three posts, the blue china plate at the
   bottom. Move the whole stack to the far post: one dish at a time, only the top dish of a stack, and never a bigger
   dish on a smaller one. When the blue china is freed (the stack stands on the far post), the kitchen gives 3 cooked
   foods fitted to the room. Once a day in each kitchen (S.hanoi[room] = the day). Dishes: 3 up to room 14, 4 to 29,
   5 after; the fewest moves for n dishes is 2^n - 1. */
let HAN=null;
const hanoiDone=n=>(S.hanoi||{})[n]===today();
function hanoiOpen(){const room=hallId;if(hanoiDone(room)){toast("You freed the blue china here today. The dishes are stacked again tomorrow.");return}
 const lv=lvl(room),nd=lv<15?3:lv<30?4:5;HAN={room,nd,posts:[[...Array(nd).keys()].map(i=>nd-i),[],[]],moves:0,drag:null};
 let o=document.getElementById("hanov");if(!o){o=document.createElement("div");o.id="hanov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;color:#f0e2c0;font:15px/1.4 Georgia,serif;text-align:center";document.body.appendChild(o)}
 o.innerHTML=`<div style="font:600 19px Georgia,serif;margin:4px">Stacked dishes</div><div style="max-width:min(520px,92vw);margin:2px 10px 8px;color:#d8c8a0">The blue china is at the bottom of the stack. Move the whole stack to the far post: drag one dish at a time, only from the top of a stack, and never put a bigger dish on a smaller one. Free the blue china and the kitchen gives you three cooked foods.</div><canvas id="hanc" style="touch-action:none;max-width:94vw;max-height:50vh"></canvas><div id="hanm" style="margin:6px;min-height:1.4em"></div><div><button class="btn" id="hanr">Start again</button> <button class="btn" id="hanx">Close</button></div>`;o.style.display="flex";
 const Wd=480,Hd=260,dpr=Math.min(2,devicePixelRatio||1),cv=document.getElementById("hanc");cv.width=Wd*dpr;cv.height=Hd*dpr;cv.style.width=Wd+"px";cv.style.aspectRatio=Wd+"/"+Hd;const g=cv.getContext("2d");g.scale(dpr,dpr);
 const px=i=>Wd*(i*2+1)/6,base=Hd-30,dh=Math.min(30,(Hd-80)/nd),dw=s=>40+s*(100/nd),msg=t=>document.getElementById("hanm").textContent=t,best=2**nd-1;
 const dish=(x,y,s,lift)=>{const w=dw(s),blue=s===nd;g.save();g.translate(x,y);const G=g.createLinearGradient(0,-dh/2,0,dh/2);G.addColorStop(0,blue?"#e8f0ff":"#fbf7ee");G.addColorStop(1,blue?"#9fb4d8":"#cfc6b4");g.fillStyle=G;g.beginPath();g.ellipse(0,0,w/2,dh*.42,0,0,7);g.fill();g.strokeStyle=blue?"#2c4f9e":"#9c8f78";g.lineWidth=blue?2.5:1.5;g.stroke();
  g.beginPath();g.ellipse(0,0,w/2-6,dh*.42-4,0,0,7);g.strokeStyle=blue?"#2c4f9e":"rgba(156,143,120,.6)";g.lineWidth=blue?2:1;g.setLineDash(blue?[4,3]:[]);g.stroke();g.setLineDash([]);if(lift){g.shadowColor="rgba(0,0,0,.5)"}g.restore()};
 const draw=()=>{g.clearRect(0,0,Wd,Hd);g.fillStyle="#5a3d22";g.fillRect(20,base,Wd-40,12);for(let i=0;i<3;i++){g.fillStyle="#7a5530";g.fillRect(px(i)-5,base-dh*nd-30,10,dh*nd+30)}
  HAN.posts.forEach((P,i)=>P.forEach((s,j)=>{if(HAN.drag&&HAN.drag.from===i&&j===P.length-1)return;dish(px(i),base-dh*(j+.5),s)}));if(HAN.drag)dish(HAN.drag.x,HAN.drag.y,HAN.drag.s,true)};
 const at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*Wd/b.width,(e.clientY-b.top)*Hd/b.height]},post=p=>Math.max(0,Math.min(2,Math.floor(p[0]/(Wd/3))));
 const status=()=>msg(`Moves: ${HAN.moves}. The fewest it can be done in is ${best}.`);
 cv.onpointerdown=e=>{const p=at(e),i=post(p),P=HAN.posts[i];if(!P.length)return;HAN.drag={from:i,s:P[P.length-1],x:p[0],y:p[1]};cv.setPointerCapture(e.pointerId);draw()};
 cv.onpointermove=e=>{if(!HAN||!HAN.drag)return;const p=at(e);HAN.drag.x=p[0];HAN.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!HAN||!HAN.drag)return;const d=HAN.drag,to=post(at(e)),T=HAN.posts[to];HAN.drag=null;
  if(to!==d.from){if(T.length&&T[T.length-1]<d.s)msg("A bigger dish can't go on a smaller one.");else{HAN.posts[d.from].pop();T.push(d.s);HAN.moves++;sfxChime(false);status();
   if(HAN.posts[2].length===nd){draw();win();return}}}draw()};
 const win=()=>{S.hanoi=S.hanoi||{};S.hanoi[room]=today();if(nd===5&&HAN.moves===best)S.hanBest5=1;achAdd("han",room);const ok=id=>{const it=itemById(id);return it&&tierOK(it,lv)},pool=Object.keys(ITEMCSV).filter(id=>/^(dish-|cooked-)/.test(id)&&ok(id)),got=[];
  for(let k=0;k<3;k++){const id=pool.length?pool[Math.floor(Math.random()*pool.length)]:"dish-potato-baked";if(addInv(id))got.push(itemById(id).name);else(S.drops[room]=S.drops[room]||[]).push({uid:"h"+Date.now()+k,id,x:CAM.x,z:CAM.z+1.4})}
  save();bagIcon();sfxChime(true);msg(HAN.moves===best?`Done in ${best} moves, the fewest possible!`:`Done in ${HAN.moves} moves.`);setTimeout(()=>{o.style.display="none";HAN=null;toast(`The blue china is free. The kitchen gives you: ${got.length?got.join(", "):"three dishes, set on the floor (your bag is full)"}.`)},1500)};
 document.getElementById("hanr").onclick=()=>{if(HAN){HAN.posts=[[...Array(nd).keys()].map(i=>nd-i),[],[]];HAN.moves=0;status();draw()}};
 document.getElementById("hanx").onclick=()=>{o.style.display="none";HAN=null};
 status();draw()}
function hanoiSync(){const b=document.getElementById("hanb");if(!b)return;const on=scene==="hall"&&!scholar()&&roomType(hallId)==="kitchen"&&!hanoiDone(hallId);const v=on?"":"none";if(b.style.display!==v)b.style.display=v}
