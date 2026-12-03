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
function knPuzzle(room){const[R,C]=knSpec(lvl(room)),rnd=rng(room*911+5),cells=[];for(let r=0;r<R;r++)for(let c=0;c<C;c++)cells.push([r,c]);
 for(let k=cells.length-1;k>0;k--){const j=Math.floor(rnd()*(k+1));[cells[k],cells[j]]=[cells[j],cells[k]]}
 for(const[r,c]of cells)if(knTour(R,C,r,c))return{R,C,start:[r,c]};return{R,C,start:[0,0]}}
let KN=null;
function panelOpen(){const room=hallId;if(trapsOff(room)){toast("This room's traps are already switched off.");return}
 const pz=knPuzzle(room);KN={room,R:pz.R,C:pz.C,path:[pz.start],drag:null};
 let o=document.getElementById("knov");if(!o){o=document.createElement("div");o.id="knov";o.style.cssText="position:fixed;inset:0;z-index:9;background:rgba(10,8,6,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none;color:#f0e2c0;font:15px/1.4 Georgia,serif;text-align:center";document.body.appendChild(o)}
 o.innerHTML=`<div style="font:600 19px Georgia,serif;margin:4px">The trap panel · room ${room}</div><div style="max-width:min(520px,92vw);margin:2px 10px 8px;color:#d8c8a0">Move the knight as in chess: two squares one way, then one to the side. Drag it (or tap a square) to visit every square exactly once. Visit them all and this room's traps switch off for good.</div><canvas id="knc" style="touch-action:none;max-width:94vw;max-height:58vh"></canvas><div id="knm" style="margin:6px;min-height:1.4em"></div><div><button class="btn" id="knu">Undo</button> <button class="btn" id="knr">Start again</button> <button class="btn" id="knx">Close</button></div>`;o.style.display="flex";
 const R=KN.R,C=KN.C,cs=Math.floor(420/Math.max(R,C)),Wd=C*cs+20,Hd=R*cs+20,dpr=Math.min(2,devicePixelRatio||1),cv=document.getElementById("knc");cv.width=Wd*dpr;cv.height=Hd*dpr;cv.style.width=Wd+"px";cv.style.aspectRatio=Wd+"/"+Hd;const g=cv.getContext("2d");g.scale(dpr,dpr);
 const msg=t=>document.getElementById("knm").textContent=t,at=e=>{const b=cv.getBoundingClientRect();return[(e.clientX-b.left)*Wd/b.width,(e.clientY-b.top)*Hd/b.height]},sq=p=>{const c=Math.floor((p[0]-10)/cs),r=Math.floor((p[1]-10)/cs);return r>=0&&r<R&&c>=0&&c<C?[r,c]:null},
  here=()=>KN.path[KN.path.length-1],visited=(r,c)=>KN.path.findIndex(q=>q[0]===r&&q[1]===c),legal=(r,c)=>{const[h0,h1]=here();return visited(r,c)<0&&KN_MOVES.some(([a,b])=>h0+a===r&&h1+b===c)},
  movesLeft=()=>{const[h0,h1]=here();return KN_MOVES.some(([a,b])=>{const r=h0+a,c=h1+b;return r>=0&&r<R&&c>=0&&c<C&&visited(r,c)<0})};
 const knight=(x,y,s)=>{g.save();g.translate(x,y);g.scale(s/40,s/40);g.fillStyle="#f4e8c8";g.strokeStyle="#3a2a18";g.lineWidth=2;g.beginPath();g.moveTo(-12,16);g.lineTo(12,16);g.lineTo(10,8);g.quadraticCurveTo(12,-4,4,-14);g.lineTo(2,-18);g.lineTo(-2,-13);g.quadraticCurveTo(-14,-8,-14,2);g.lineTo(-6,0);g.quadraticCurveTo(-2,4,-8,8);g.closePath();g.fill();g.stroke();g.fillStyle="#3a2a18";g.beginPath();g.arc(1,-7,1.8,0,7);g.fill();g.restore()};
 const draw=()=>{g.clearRect(0,0,Wd,Hd);g.fillStyle="#3a2a18";g.fillRect(0,0,Wd,Hd);for(let r=0;r<R;r++)for(let c=0;c<C;c++){const v=visited(r,c),x=10+c*cs,y=10+r*cs;g.fillStyle=v>=0?"#d9a441":(r+c)%2?"#6b5640":"#8a7254";g.fillRect(x+1,y+1,cs-2,cs-2);
   if(v>=0&&v<KN.path.length-1){g.fillStyle="#3a2a18";g.font=`600 ${Math.round(cs*.32)}px Georgia,serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(String(v+1),x+cs/2,y+cs/2)}
   else if(v<0&&legal(r,c)&&!KN.drag){g.strokeStyle="rgba(255,226,140,.7)";g.lineWidth=2;g.strokeRect(x+4,y+4,cs-8,cs-8)}}
  g.strokeStyle="rgba(255,240,200,.35)";g.lineWidth=2;g.beginPath();KN.path.forEach(([r,c],i)=>{const x=10+c*cs+cs/2,y=10+r*cs+cs/2;i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
  const[h0,h1]=here();if(KN.drag)knight(KN.drag.x,KN.drag.y,cs*.8);else knight(10+h1*cs+cs/2,10+h0*cs+cs/2,cs*.8)};
 const status=()=>{const left=R*C-KN.path.length;if(!left)return;msg(movesLeft()?`${left} square${left===1?"":"s"} still to visit.`:`The knight is stuck with ${left} square${left===1?"":"s"} unvisited. Undo, or start again.`)};
 const moveTo=(r,c)=>{if(!legal(r,c)){if(visited(r,c)<0)msg("A knight moves two squares one way and one to the side, onto a square not yet visited.");return}KN.path.push([r,c]);sfxChime(false);
  if(KN.path.length===R*C){draw();msg(room===48?"Every square visited once: the panel slides away, and an alcove opens in the wall.":"Every square visited once: the traps in this room switch off.");S.trapsOff[room]=1;achAdd("kn",room);save();sfxChime(true);setTimeout(()=>{o.style.display="none";KN=null;toast(room===48?"Behind the panel, an alcove: a broken statue on its plinth.":"The panel clicks: this room's traps are off for good.")},1300);return}status()};
 cv.onpointerdown=e=>{const p=at(e),s=sq(p);if(!s)return;const[h0,h1]=here();if(s[0]===h0&&s[1]===h1){KN.drag={x:p[0],y:p[1]};cv.setPointerCapture(e.pointerId);draw();return}moveTo(...s);draw()};
 cv.onpointermove=e=>{if(!KN||!KN.drag)return;const p=at(e);KN.drag.x=p[0];KN.drag.y=p[1];draw()};
 cv.onpointerup=e=>{if(!KN||!KN.drag)return;KN.drag=null;const s=sq(at(e));if(s)moveTo(...s);if(KN)draw()};
 document.getElementById("knu").onclick=()=>{if(KN&&KN.path.length>1){KN.path.pop();status();draw()}};
 document.getElementById("knr").onclick=()=>{if(KN){KN.path=[pz.start];status();draw()}};
 document.getElementById("knx").onclick=()=>{o.style.display="none";KN=null};
 status();draw()}
/* the panel button shows in a room that can hold traps and still has them */
function panelSync(){const b=document.getElementById("panelb");if(!b)return;const on=scene==="hall"&&!scholar()&&typeof noTrapsBase==="function"&&!noTrapsBase(hallId)&&!trapsOff(hallId);const v=on?"":"none";if(b.style.display!==v)b.style.display=v}
