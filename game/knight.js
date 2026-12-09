/* ---------- trap panels: a knight's tour (2 Dec 2026) ----------
   Every room that can hold traps has a panel (the "Trap panel" button while you are in it). Its puzzle is a knight's
   tour: the knight starts on a lit square and must visit every square of the board exactly once, moving as a chess
   knight does (two squares one way and one square to the side). Visit them all and the room's traps switch off for good
   (S.trapsOff[room]). It answers the doorway trap: there, every doorway (an edge) is walked once; here, every square
   (a vertex) is visited once.
   Deeper rooms get bigger boards: up to room 9 a 3 x 4 board, then 4 x 5 (to 19), 5 x 5 (to 29), 5 x 6 (to 39), and
   6 x 6 from room 40. The start square comes from the room's number and is checked by a search (Warnsdorff's rule with
   backtracking) to have a tour, so every panel can be solved. The Golden Ratio Torc switches a room's traps off without
   the puzzle. */
S.trapsOff=S.trapsOff||{};
const trapsOff=n=>!!(S.trapsOff&&S.trapsOff[n]);
const KN_MOVES=[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
function knSpec(lv){return lv<10?[3,4]:lv<20?[4,5]:lv<30?[5,5]:lv<40?[5,6]:[6,6]}
/* does a tour exist from (r,c)? a depth-first search that tries the square with fewest onward moves first */
function knTour(R,C,r0,c0,budget=200000){const seen=new Uint8Array(R*C),N=R*C;let steps=0;
 const nb=(r,c)=>KN_MOVES.map(([a,b])=>[r+a,c+b]).filter(([y,x])=>y>=0&&y<R&&x>=0&&x<C&&!seen[y*C+x]);
 const go=(r,c,k)=>{seen[r*C+c]=1;if(k===N)return true;if(++steps>budget)return false;const L=nb(r,c).sort((p,q)=>nb(...p).length-nb(...q).length);for(const[y,x]of L)if(go(y,x,k+1))return true;seen[r*C+c]=0;return false};
 return go(r0,c0,1)}
/* (3 Dec 2026) the board grows with the tours you have finished (S.knPlays), not with the door: always easiest to hardest */
const knSpecPlays=n=>n<3?[3,4]:n<6?[4,5]:n<10?[5,5]:n<15?[5,6]:[6,6];
function knPuzzle(room){const np=S.knPlays||0,[R,C]=knSpecPlays(np),rnd=rng(room*911+5+np*7919),cells=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)cells.push([r,c]);
 for(let k=cells.length-1;k>0;k--){const j=Math.floor(rnd()*(k+1));[cells[k],cells[j]]=[cells[j],cells[k]]}
 for(const[r,c]of cells)if(knTour(R,C,r,c))return{R,C,start:[r,c]};return{R,C,start:[0,0]}}
let KN=null;
function panelOpen(room0,after){const room=room0!=null?room0:hallId;if(trapsOff(room)){toast("This room's traps are already switched off.");if(after)after(true);return}
 const pz=knPuzzle(room);KN={room,R:pz.R,C:pz.C,path:[pz.start],drag:null};
 let o=document.getElementById("knov");if(!o){o=document.createElement("div");o.id="knov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;color:#f0e2c0;font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:center";document.body.appendChild(o)}
 o.innerHTML=`<div style="font:600 19px 'Josefin Sans',system-ui,sans-serif;margin:4px">The trap panel · room ${room}</div><div style="max-width:min(520px,92vw);margin:2px 10px 8px;color:#d8c8a0">Move the knight as in chess: two squares one way, then one to the side. Drag it (or tap a square) to visit every square exactly once. Visit them all and this room's traps switch off for good.</div><canvas id="knc" style="touch-action:none;max-width:94vw;max-height:58vh"></canvas><div id="knm" style="margin:6px;min-height:1.4em"></div><div><button class="btn" id="knu">Undo</button> <button class="btn" id="knr">Start again</button> <button class="btn" id="knx">Close</button></div>`;o.style.display="flex";
 const R=KN.R,C=KN.C,cs=Math.floor(420/Math.max(R,C)),Wd=C*cs+20,Hd=R*cs+20,dpr=Math.min(2,devicePixelRatio||1),cv=document.getElementById("knc");cv.width=Wd*dpr;cv.height=Hd*dpr;cv.style.width=Wd+"px";cv.style.aspectRatio=Wd+"/"+Hd;const g=cv.getContext("2d");g.scale(dpr,dpr);
 const msg=t=>document.getElementById("knm").textContent=t,at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*Wd/b.width,(e.clientY-b.top)*Hd/b.height]},sq=p=>{const c=Math.floor((p[0]-10)/cs),r=Math.floor((p[1]-10)/cs);return r>=0&&r<R&&c>=0&&c<C?[r,c]:null},
  here=()=>KN.path[KN.path.length-1],visited=(r,c)=>KN.path.findIndex(q=>q[0]===r&&q[1]===c),legal=(r,c)=>{const[h0,h1]=here();return visited(r,c)<0&&KN_MOVES.some(([a,b])=>h0+a===r&&h1+b===c)},
  movesLeft=()=>{const[h0,h1]=here();return KN_MOVES.some(([a,b])=>{const r=h0+a,c=h1+b;return r>=0&&r<R&&c>=0&&c<C&&visited(r,c)<0})};
 const knight=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s/40,s/40);g.fillStyle="#f4e8c8";g.strokeStyle="#3a2a18";g.lineWidth=2;g.beginPath();g.moveTo(-12,16);g.lineTo(12,16);g.lineTo(10,8);g.quadraticCurveTo(12,-4,4,-14);g.lineTo(2,-18);g.lineTo(-2,-13);g.quadraticCurveTo(-14,-8,-14,2);g.lineTo(-6,0);g.quadraticCurveTo(-2,4,-8,8);g.closePath();g.fill();g.stroke();g.fillStyle="#3a2a18";g.beginPath();g.arc(1,-7,1.8,0,7);g.fill();g.restore()};
 const draw=()=>{g.clearRect(0,0,Wd,Hd);g.fillStyle="#3a2a18";g.fillRect(0,0,Wd,Hd);for(let r=0;r<R;r++)for(let c=0;c<C;c++){const v=visited(r,c),x=10+c*cs,y=10+r*cs;g.fillStyle=v>=0?"#d9a441":(r+c)%2?"#6b5640":"#8a7254";g.fillRect(x+1,y+1,cs-2,cs-2);
   if(v>=0&&v<KN.path.length-1){g.fillStyle="#3a2a18";g.font=`600 ${Math.round(cs*.32)}px 'Josefin Sans',system-ui,sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(String(v+1),x+cs/2,y+cs/2)}
   else if(v<0&&legal(r,c)&&!KN.drag){g.strokeStyle="rgba(255,226,140,.7)";g.lineWidth=2;g.strokeRect(x+4,y+4,cs-8,cs-8)}}
  g.strokeStyle="rgba(255,240,200,.35)";g.lineWidth=2;g.beginPath();KN.path.forEach(([r,c],i)=>{const x=10+c*cs+cs/2,y=10+r*cs+cs/2;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
  const[h0,h1]=here();if(KN.drag)knight(KN.drag.x,KN.drag.y,cs*.8);else knight(10+h1*cs+cs/2,10+h0*cs+cs/2,cs*.8)};
 const status=()=>{const left=R*C-KN.path.length;if(!left)return;msg(movesLeft()?`${left} square${left===1?"":"s"} still to visit.`:`The knight is stuck with ${left} square${left===1?"":"s"} unvisited. Undo, or start again.`)};
 const moveTo=(r,c)=>{if(!legal(r,c)){if(visited(r,c)<0)msg("A knight moves two squares one way and one to the side, onto a square not yet visited.");return}KN.path.push([r,c]);sfxChime(false);
  if(KN.path.length===R*C){draw();msg(room===48?"Every square visited once: the panel slides away, and an alcove opens in the wall.":"Every square visited once: the traps in this room switch off.");S.trapsOff[room]=1;S.knPlays=(S.knPlays||0)+1;achAdd("kn",room);save();sfxChime(true);setTimeout(()=>{o.style.display="none";KN=null;if(after){after(true);return}toast(room===48?"Behind the panel, an alcove: a broken statue on its plinth.":"The panel clicks: this room's traps are off for good.")},1300);return}status()};
 cv.onpointerdown=e=>{const p=at(e),s=sq(p);if(!s)return;const[h0,h1]=here();if(s[0]===h0&&s[1]===h1){KN.drag={x:p[0],y:p[1]};cv.setPointerCapture(e.pointerId);draw();return}moveTo(...s);draw()};
 cv.onpointermove=e=>{if(!KN||!KN.drag)return;const p=at(e);KN.drag.x=p[0];KN.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!KN||!KN.drag)return;KN.drag=null;const s=sq(at(e));if(s)moveTo(...s);if(KN)draw()};
 document.getElementById("knu").onclick=()=>{if(KN&&KN.path.length>1){KN.path.pop();status();draw()}};
 document.getElementById("knr").onclick=()=>{if(KN){KN.path=[pz.start];status();draw()}};
 document.getElementById("knx").onclick=()=>{o.style.display="none";KN=null;if(after)after(false)};
 status();draw()}
/* the panel button shows in a room that can hold traps and still has them */
function panelSync(){} /* (2 Dec 2026) no HUD button: the panel is on the back of the doorway (trapDoorAsk) */
/* the back of the door (2 Dec 2026): walking back through a doorway you have already walked today sets a trap in the
   room beyond (crossWay). Before you step through, the doorway's back plate asks: walk on in, or work its panel (the
   knight's tour, full screen). Solve it and that room's traps are off for good, and you walk in safely. The same asks
   when the room beyond already has its trap set. go() walks through. */
function trapDoorNeeds(id,from){if(scholar()||id==null||id<=0||from==null||noTraps(id))return false;const k=Math.min(from,id)+"-"+Math.max(from,id);return!!(walkDay().ways[k]||S.arm[id])}
function trapDoorAsk(id,from,go){if(!trapDoorNeeds(id,from))return go();
 let o=document.getElementById("tdov");if(!o){o=document.createElement("div");o.id="tdov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.86);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f0e2c0;font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:center;padding:16px";document.body.appendChild(o)}
 const set=!!S.arm[id];o.innerHTML=`<canvas id="tdc" width="240" height="200" style="width:200px;height:auto;margin-bottom:6px"></canvas><div style="font:600 19px 'Josefin Sans',system-ui,sans-serif;margin:4px">The back of the door</div><div style="max-width:min(460px,92vw);margin:2px 10px 12px;color:#d8c8a0">${set?"A trap is set in the room beyond.":"You have already walked this doorway today: step through and a trap is set in the room beyond."} A knight's panel is set in the back of the door. Solve it and that room's traps switch off for good.</div><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="btn big" id="tdgo">Walk on in</button><button class="btn big" id="tdkn">Disarm the traps</button><button class="btn" id="tdx">Stay here</button></div>`;o.style.display="flex";
 {const c=document.getElementById("tdc"),g=c.getContext("2d");g.fillStyle="#3b2615";g.fillRect(40,0,160,200);g.fillStyle="#5a3a1e";g.fillRect(50,8,140,192);g.strokeStyle="#c9a55a";g.lineWidth=4;g.strokeRect(50,8,140,192);
  for(let r=0;r<4;r++)for(let q=0;q<4;q++){g.fillStyle=(r+q)%2?"#8a6a3a":"#c9a55a";g.fillRect(84+q*18,60+r*18,18,18)}g.strokeStyle="#2a1c0a";g.lineWidth=2;g.strokeRect(84,60,72,72);
  g.fillStyle="#f4e8c8";g.beginPath();g.moveTo(108,112);g.lineTo(122,112);g.lineTo(121,104);g.quadraticCurveTo(124,94,116,86);g.lineTo(112,90);g.quadraticCurveTo(104,94,104,100);g.lineTo(110,99);g.closePath();g.fill()}
 const close=()=>{o.style.display="none"};
 document.getElementById("tdgo").onclick=()=>{close();go()};
 document.getElementById("tdx").onclick=close;
 document.getElementById("tdkn").onclick=()=>{close();panelOpen(id,ok=>{if(ok){toast("The panel clicks: the traps beyond are off for good.");go()}})}}
