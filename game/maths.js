/* ---------- bookshelves and the Library tab (2 Dec 2026; was Mathematics until 8 Dec) ----------
   The Collector's Library names the maths behind each minigame. Every bookshelf you have not read has its middle
   shelf's books lying flat in a stack; tap it to read it, and the books stand up. Each shelf read reveals the next
   piece, in order: the basic idea of all four games first, then the reasons, then the deeper results.
   Saved: S.shelvesRead[seed] = 1, S.maths = pieces revealed. */
const MATHS=[
 {name:"Euler Traps",where:"the pressure plates in trapped rooms"},
 {name:"Triangular Peg Solitaire",where:"the shop's game"},
 {name:"Knight's Tour",where:"the trap panel by the doors"},
 {name:"Tower of Hanoi",where:"the stacked dishes in kitchens"}];
/* the pieces, in the order they are revealed: [game, title, text]. Three tiers of four (3 Dec 2026: named on screen):
   the basic idea of every game, then the reasons, then the deeper results; no piece twice. */
const MATHTIER=i=>["Basic","Middle","Deeper"][Math.min(2,Math.floor(i/4))];
const MATHBITS=[
 [0,"Every edge once","A walk that crosses every line of a drawing exactly once is called an Euler path. Before you start, count how many lines meet at each junction."],
 [1,"One jump, one peg","A peg jumps over a neighbour in a straight line into an empty hole, and the peg it jumped is taken away. Each jump removes exactly one peg, so going from N pegs to one peg always takes N − 1 jumps."],
 [2,"The knight's L","A knight moves two squares one way and one square across. A tour visits every square of the board exactly once."],
 [3,"Fewest moves","Move one dish at a time and never put a bigger dish on a smaller one. With n dishes the fewest moves is 2ⁿ − 1: 7 for three dishes, 15 for four, 31 for five."],
 [0,"Odd and even junctions","Each time you pass through a junction you use two of its lines, one in and one out. So every junction except where you start and finish needs an even number of lines. A path exists exactly when the drawing is in one piece and has no odd junctions or two; with two, start at one and finish at the other. Euler proved this in 1736, showing the seven bridges of Königsberg could not each be crossed once."],
 [3,"Thinking in halves","To move n dishes: move the top n − 1 out of the way onto the spare post, move the biggest dish once, then put the n − 1 back on top of it. So each extra dish doubles the work and adds one move, which is where 2ⁿ − 1 comes from."],
 [2,"Light and dark","Every knight move lands on the other colour. So a tour alternates colours, and on a board with an odd number of squares, like 5 × 5, it must start and end on the colour there is more of. Warnsdorff's rule (1823) finds tours on most boards: always jump to the square with the fewest onward jumps."],
 [1,"Three colours","Colour the holes of the triangle in three colours so that every straight line of three holes has one of each. A jump empties two holes and fills the third, so every colour's count changes by one, and the evenness of the gaps between the counts never changes. That rules out many finishing holes before you begin (George Bell, 2008)."],
 [0,"Which bridge to cross","The counting rule says whether a path exists, not how to walk it. Fleury's rule finds one: never cross a line that would cut you off from lines you have not used yet, unless there is no other choice."],
 [2,"Squares, not lines","A knight's tour visits every square once, a Hamiltonian path, where Euler's walks use every line once. No simple count like Euler's tells you whether a Hamiltonian path exists; in general it is one of the hardest kinds of problem to decide, which is why tours are found by search. Schwenk (1991) found exactly which rectangles have a tour that returns to its start."],
 [3,"Counting in binary","On move k, the dish that moves is given by the last 1 in k written in binary: the smallest dish moves on every odd move, the next on moves 2, 6, 10, and so on. Drawing every arrangement of the dishes and joining those one move apart makes a Sierpiński triangle."],
 [1,"Pagoda weights","Give every hole a weight so that, for any jump, the hole landed in weighs no more than the two holes emptied. Then the total weight of the pegs can never go up. If the pegs you start with weigh less than the finish you want, it cannot be done."]];
function shelfTap(seed){S.shelvesRead=S.shelvesRead||{};S.shelfPiece=S.shelfPiece||{};if(S.shelvesRead[seed]){const k=S.shelfPiece[seed];if(k!=null)return bookOpen(k,false);toast((S.maths||0)<MATHBITS.length?"You have read this shelf. Find another bookshelf to learn more.":"You have read every piece of mathematics in the shelves. It's all in the Collector's Library.");return}
 S.shelvesRead[seed]=1;
 if((S.maths||0)<MATHBITS.length){const k=S.maths||0;S.maths=k+1;S.shelfPiece[seed]=k;save();sfxChime(true);return bookOpen(k,true)}
 save();toast("You read the shelf and stand the books back up.")}
/* (8 Dec 2026) the open book: a bookshelf opens its piece of mathematics as an open-book wireframe. The left page names
   the game, the tier and the title; the text runs on from the right page, a spread at a time, with a page turn (arrows,
   a swipe, or the arrow keys). Body text 17px sans-serif. The game is paused while the book is open; Esc, B, ✕ or a tap
   outside closes it. */
let BOOK=null;
function bookPages(k){const b=MATHBITS[k],sents=b[2].match(/[^.!?]+[.!?]+["”]?\s*/g)||[b[2]],cap=Math.max(180,Math.min(420,Math.round(Math.min(W,H)*.75))),out=[];let cur="";
 for(const s of sents){if(cur&&(cur+s).length>cap){out.push(cur.trim());cur=""}cur+=s}if(cur.trim())out.push(cur.trim());
 return[`<div class="bk-t">${MATHTIER(k)}</div><div class="bk-g">${esc(MATHS[b[0]].name)}</div><h2>${esc(b[1])}</h2><div class="bk-w">${esc(MATHS[b[0]].where)}</div>`].concat(out.map(t=>`<p>${esc(t)}</p>`))}
function bookOpen(k,fresh){BOOK={k,pages:bookPages(k),at:0,fresh};let e=document.getElementById("book");if(!e){e=document.createElement("div");e.id="book";document.body.appendChild(e);
  e.addEventListener("pointerdown",ev=>{if(ev.target===e)bookClose();else BOOK&&(BOOK.sx=ev.clientX)});e.addEventListener("pointerup",ev=>{if(!BOOK||BOOK.sx==null)return;const dx=ev.clientX-BOOK.sx;BOOK.sx=null;if(Math.abs(dx)>50)bookTurn(dx<0?1:-1)});
  addEventListener("keydown",ev=>{if(!BOOK)return;if(ev.key==="Escape"){ev.stopImmediatePropagation();bookClose()}else if(ev.key==="ArrowRight"){ev.stopImmediatePropagation();bookTurn(1)}else if(ev.key==="ArrowLeft"){ev.stopImmediatePropagation();bookTurn(-1)}},true)}
 e.style.display="flex";bookDraw();if(fresh)toast(`New in the Collector's Library: ${MATHS[MATHBITS[k][0]].name}, “${MATHBITS[k][1]}”.`)}
function bookDraw(turn){const e=document.getElementById("book");if(!e||!BOOK)return;const P=BOOK.pages,a=BOOK.at,last=a+2>=P.length;
 e.innerHTML=`<div class="bk"><svg class="bk-wire" viewBox="0 0 100 64" preserveAspectRatio="none" aria-hidden="true"><path d="M2 6 Q25 1 50 6 Q75 1 98 6 L98 60 Q75 55 50 60 Q25 55 2 60 Z"/><path d="M50 6 L50 60"/>${[1,2,3].map(i=>`<path d="M${2-i*.6} ${6+i*.7} L${2-i*.6} ${60+i*.5} M${98+i*.6} ${6+i*.7} L${98+i*.6} ${60+i*.5}"/>`).join("")}<path d="M4 58.5 Q25 53.5 48 58.5 M52 58.5 Q75 53.5 96 58.5" class="thin"/></svg>
  <div class="bk-p bk-l">${P[a]||""}</div><div class="bk-p bk-r">${P[a+1]||""}</div>${turn?`<div class="bk-leaf ${turn>0?"fwd":"back"}"></div>`:""}
  <button class="bk-x" aria-label="Close the book">✕</button>${a>0?`<button class="bk-a bk-prev" aria-label="Turn back">‹</button>`:""}${!last?`<button class="bk-a bk-next" aria-label="Turn the page">›</button>`:""}<div class="bk-n">${Math.floor(a/2)+1} / ${Math.ceil(P.length/2)}</div></div>`;
 e.querySelector(".bk-x").onclick=bookClose;const pv=e.querySelector(".bk-prev"),nx=e.querySelector(".bk-next");if(pv)pv.onclick=()=>bookTurn(-1);if(nx)nx.onclick=()=>bookTurn(1)}
function bookTurn(d){if(!BOOK)return;const n=BOOK.at+2*d;if(n<0||n>=BOOK.pages.length)return;BOOK.at=n;sfxRustle&&sfxRustle();bookDraw(d)}
function bookClose(){const e=document.getElementById("book");if(e)e.style.display="none";BOOK=null}
/* (8 Dec 2026) the Collector: the bag's discovery tab. Subtabs Stats, Creatures, Recipes, Statues and Library (the
   old Mathematics tab). What you have found is in colour; what you have not is greyed out but listed, so the player sees
   what exists. A gold badge marks a subtab with something not looked at yet (for now: Library pages not read). */
let COLTAB="goals";const COLTABS=[["goals","Goals"],["stats","Stats"],["beasts","Creatures"],["recipes","Recipes"],["statues","Statues"],["lib","Library"]];
const colBadge=k=>k==="lib"&&(S.maths||0)>(S.mathsSeen||0);
function colTabsSync(){const b=document.querySelector('#tabs [data-t="maths"]');if(b)b.classList.toggle("badge",COLTABS.some(([k])=>colBadge(k)))}
function colBar(){return `<div class="isub" role="tablist">${COLTABS.map(([k,nm])=>`<button class="btn${k===COLTAB?" on":""}${colBadge(k)?" badge":""}" data-c="${k}" role="tab">${nm}</button>`).join("")}</div>`}
function colWire(box){box.querySelectorAll(".isub button").forEach(b=>b.onclick=()=>{COLTAB=b.dataset.c;renderCollector()});document.getElementById("svx").onclick=menuClose}
const colRow=(ok,name,line,desc)=>`<div class="irow${ok?"":" dim"}"><div><b>${esc(ok?name:"???")}</b><span class="ip">${esc(line)}</span>${desc&&ok?`<p>${esc(desc)}</p>`:""}</div></div>`;
function renderCollector(){if(COLTAB==="lib"){renderMaths();S.mathsSeen=S.maths||0;save();colTabsSync();return}
 const box=document.getElementById("solved");box.style.display="block";let body="",sub="";
 if(COLTAB==="goals"){ /* (8 Dec 2026) what to aim for next, in one place */
  const st=S.statues||{},nx=MINDS.find(m=>(st[m.room]||0)<FRAG_NEED&&(S.solved||[]).includes(m.room))||MINDS.find(m=>(st[m.room]||0)<FRAG_NEED),fr=S.frags||0,ns=(S.solved||[]).length,ax=S.ax||0,sl=S.slain||{},C=EN.combat.CREATURES,unmet=Object.keys(C).filter(k=>!sl[k]).length,rows=[];
  rows.push(["Locks",`${ns} of 48 solved`,ns<48?`Each first solve also gives a statue fragment.`:"Every lock is open."]);
  if(nx)rows.push(["Next statue",`room ${nx.room}: ${(st[nx.room]||0)} of ${FRAG_NEED} pieces set`,fr?`You carry ${fr} fragment${fr===1?"":"s"}: take them there.`:"Fragments lie in the rooms; solving locks gives them too."]);
  if(ax<3)rows.push(["Ax",ax===0?"find the Bronze Ax by the front doors":ax===1?`Iron Ax at 12 locks (${ns} now)`:`Starmetal Ax at 30 locks (${ns} now)`,"A better ax cuts vines in fewer blows."]);
  rows.push(["Library",`${S.maths||0} of ${MATHBITS.length} pieces read`,(S.maths||0)<MATHBITS.length?`Next: a ${MATHTIER(S.maths||0).toLowerCase()} piece. Read an unread bookshelf.`:"All read."]);
  rows.push(["Dish puzzle",`level ${Math.min(HANLV.length,(S.hanLv||0)+1)} of ${HANLV.length}`,"Win in a kitchen to go up a level."]);
  if(unmet)rows.push(["Creatures",`${Object.keys(C).length-unmet} of ${Object.keys(C).length} beaten`,`${unmet} still to meet, deeper in the house.`]);
  sub="what to aim for next";body=rows.map(([n,v,d])=>`<div class="irow"><div><b>${esc(n)}</b><span class="ip">${esc(v)}</span><p>${esc(d)}</p></div></div>`).join("")}
 else if(COLTAB==="stats"){const sl=S.slain||{},beaten=Object.values(sl).reduce((a,b)=>a+b,0),W=S.wins||{},mini=(W.kn||0)+(W.peg||0)+(W.han||0),rows=[
   ["Locks solved",`${(S.solved||[]).length} of 48`,1],["Day",EN.clock.day(S.time),1],["Most health",EN.health.MAX,1],["Bag size",bagSize(),1],
   ["Creatures beaten",beaten,beaten],["Trap strips passed unhurt",S.dodged||0,S.dodged],["Dishes cooked",S.cookN||0,S.cookN],["Minigames won",mini,mini],
   ["Bookshelves read",Object.keys(S.shelvesRead||{}).length,Object.keys(S.shelvesRead||{}).length],["Statue fragments carried",S.frags||0,S.frags],["Coins",S.coins||0,1]];
  sub="hidden numbers show once you have done them";body=rows.map(([n,v,ok])=>`<div class="irow${ok?"":" dim"}"><div><b>${esc(n)}</b><span class="ip">${ok?esc(String(v)):"not yet"}</span></div></div>`).join("")}
 else if(COLTAB==="beasts"){const C=EN.combat.CREATURES,sl=S.slain||{},ks=Object.keys(C).sort((a,b)=>C[a].from-C[b].from);sub=`${ks.filter(k=>sl[k]).length} of ${ks.length} beaten`;
  body=ks.map(k=>colRow(sl[k],C[k].name,sl[k]?`beaten ${sl[k]} time${sl[k]===1?"":"s"} · ${C[k].hp} health · bites for ${C[k].dmg}`:`not met yet · from room ${C[k].from}`,C[k].lore)).join("")}
 else if(COLTAB==="recipes"){const R=EN.cook.RECIPES,rc=S.recipes||{};sub=`${R.filter(r=>rc[r.id]).length} of ${R.length} cooked`;
  body=R.map(r=>colRow(rc[r.id],r.name,rc[r.id]?`heals ${r.hp} · needs ${r.needs.join(", ")}`:`not cooked yet · needs ${r.needs.length} ingredient${r.needs.length===1?"":"s"}`,"")).join("")}
 else if(COLTAB==="statues"){const st=S.statues||{};sub=`${MINDS.filter(m=>st[m.room]).length} of ${MINDS.length} found`;
  body=MINDS.map(m=>colRow(st[m.room],m.n,st[m.room]?`${m.d} · room ${m.room}`:`a statue waits in room ${m.room}`,st[m.room]?m.q:"")).join("")}
 box.innerHTML=`<div class="bh"><b>Collector</b><span>${esc(sub)}</span><button class="btn" id="svx">✕</button></div>`+colBar()+`<div class="ilist">${body}</div>`;colWire(box);colTabsSync()}
function renderMaths(){const box=document.getElementById("solved");box.style.display="block";const k=S.maths||0;
 box.innerHTML=`<div class="bh"><b>Library</b><span>${k} of ${MATHBITS.length} read · ${k<MATHBITS.length?`next: ${MATHTIER(k).toLowerCase()}, `:""}read a bookshelf to learn more</span><button class="btn" id="svx">✕</button></div>`+colBar()+
  MATHS.map((m,i)=>{const bits=MATHBITS.slice(0,k).map((b,j)=>b.concat([MATHTIER(j)])).filter(b=>b[0]===i);return `<div style="margin:10px 0 14px"><div style="font:600 17px 'Josefin Sans',system-ui,sans-serif;color:#f3e6c4">${esc(m.name)}</div><div style="color:#bfa97e;font-size:13px;margin-bottom:4px">${esc(m.where)}</div>${bits.map(b=>`<p style="margin:6px 0;line-height:1.45"><span style="font:600 11px system-ui;color:#9fc7a0;letter-spacing:.04em;text-transform:uppercase;margin-right:6px">${b[3]}</span><b style="color:#e8cf95">${esc(b[1])}.</b> ${esc(b[2])}</p>`).join("")||`<p style="margin:6px 0;color:#8f7d5c;font-style:italic">Not read yet.</p>`}</div>`}).join("");
 colWire(box)}
