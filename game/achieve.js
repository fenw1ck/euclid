/* ---------- achievements (2 Dec 2026) ----------
   Earned once and kept in S.ach[id] (the day earned). achCheck() runs about once a second and whenever a counter
   changes; a new one shows a gold banner. The bag's Achievements tab lists them all; a secret one shows as "?" until
   earned. Counters: S.wins.{kn,peg,han} (wins), S.knWon/S.pegWon/S.hanWon[room] (places won), S.cookN and
   S.recipes[id] (dishes cooked well), S.dodged (trap strips passed unhurt), S.slain[kind], S.hanBest5, S.stargazer. */
const achCount=(o)=>Object.keys(o||{}).length;
const ACHPLACES={kn:()=>Object.keys(WORLD.rooms).map(Number).filter(n=>!statueDoor(n)&&!noTrapsBase(n)).length, /* alcoves are never entered */
 han:()=>Object.keys(WORLD.rooms).map(Number).filter(n=>roomType(n)==="kitchen").length,
 peg:()=>Object.keys(WORLD.rooms).map(Number).filter(n=>roomType(n)==="greenhouse").length};
const solvedN=()=>(S.solved||[]).filter(n=>n>=1&&n<=48).length;
const ACH=[
 ...[[1,"The First Proposition"],[5,"Five Propositions"],[10,"Ten Propositions"],[15,"Fifteen Propositions"],[20,"Twenty Propositions"],[25,"Twenty-five Propositions"],[30,"Thirty Propositions"],[35,"Thirty-five Propositions"],[40,"Forty Propositions"],[48,"All of Book I"]]
   .map(([k,name])=>({id:"solved"+k,name,desc:k===1?"Solve a proposition.":k===48?"Solve all 48 propositions.":`Solve ${k} propositions.`,n:solvedN,of:k})),
 {id:"statues",name:"The Sixteen Minds",desc:"Rebuild all sixteen statues: the fifteen behind the prime locks, and Euclid.",n:()=>STATUE_ROOMS.filter(statueDone).length+(statueDone(1)?1:0),of:16},
 {id:"euclid",name:"Discovered Euclid",desc:"Rebuild the hidden statue.",secret:1,n:()=>statueDone(1)?1:0,of:1},
 ...[["harpy","Harpy"],["basilisk","Basilisk"],["minotaur","Minotaur"],["manticore","Manticore"],["hydra","Hydra"]].map(([k,nm])=>({id:"slay-"+k,name:nm+" Slayer",desc:`Defeat a ${nm.toLowerCase()}.`,n:()=>(S.slain||{})[k]||0,of:1})),
 ...[["kn","Knight's Tour","tour","trap panel"],["peg","Peg Solitaire","gem puzzle","shop"],["han","Tower of Hanoi","stack of dishes","kitchen"]].flatMap(([k,nm,one,place])=>[
   {id:k+"1",name:`${nm}: first`,desc:`Solve your first ${one}.`,n:()=>(S.wins||{})[k]||0,of:1},
   {id:k+"10",name:`${nm}: ten`,desc:`Solve ten ${one==="stack of dishes"?"stacks of dishes":one+"s"}.`,n:()=>(S.wins||{})[k]||0,of:10},
   {id:k+"all",name:`${nm}: everywhere`,desc:`Solve the ${one} in every ${place}.`,n:()=>achCount({kn:S.knWon,peg:S.pegWon,han:S.hanWon}[k]),of:ACHPLACES[k]}]),
 {id:"cook1",name:"First Dish",desc:"Cook a dish without burning it.",n:()=>S.cookN||0,of:1},
 {id:"cook10",name:"Ten Dishes",desc:"Cook ten dishes without burning them.",n:()=>S.cookN||0,of:10},
 {id:"cookall",name:"Every Recipe",desc:"Cook every recipe once.",n:()=>achCount(S.recipes),of:()=>EN.cook.RECIPES.length},
 {id:"dodge1",name:"Light on Your Feet",desc:"Get past a trap unhurt.",n:()=>S.dodged||0,of:1},
 {id:"dodge10",name:"Untouchable",desc:"Get past ten traps unhurt.",n:()=>S.dodged||0,of:10},
 {id:"bookworm",name:"Bookworm",desc:"Read all the mathematics in the bookshelves.",n:()=>S.maths||0,of:()=>MATHBITS.length},
 {id:"stargazer",name:"Stargazer",desc:"Watch the whole sky through the telescope without skipping.",n:()=>S.stargazer?1:0,of:1},
 {id:"fewest",name:"Fewest Moves",desc:"Free the blue china from under five dishes in 31 moves.",n:()=>S.hanBest5?1:0,of:1},
 {id:"dressed",name:"Fully Dressed",desc:"Wear something in every clothing slot at once.",n:()=>SLOTS.filter(([k])=>wornId(k)).length,of:()=>SLOTS.length}];
const achOf=a=>typeof a.of==="function"?a.of():a.of;
let ACHT=0,ACHQ=[];
function achCheck(force){if(scholar()||!S)return;const T=now();if(!force&&T-ACHT<1000)return;ACHT=T;const first=!S.ach;S.ach=S.ach||{};let got=false; /* the first check of a save awards what it already earned without banners */
 for(const a of ACH){if(S.ach[a.id])continue;let ok=false;try{ok=a.n()>=achOf(a)}catch(_){}if(ok){S.ach[a.id]=today();ACHQ.push(a);got=true}}
 if(got){save();if(first)ACHQ=[];else if(ACHQ.length>2){const L=ACHQ;ACHQ=[{name:`${L.length} achievements`,desc:L.map(a=>a.name).join(" · ")}]}achShow()}}
function achShow(){if(document.getElementById("achb")||!ACHQ.length)return;const a=ACHQ.shift(),b=document.createElement("div");b.id="achb";
 b.style.cssText="position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:11;background:linear-gradient(#3a2a12,#22180b);border:2px solid #d9b25e;border-radius:12px;padding:8px 18px;color:#f6e7bf;font:15px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.6);pointer-events:none;opacity:0;transition:opacity .4s";
 b.innerHTML=`<div style="font:600 12px 'Josefin Sans',system-ui,sans-serif;letter-spacing:.12em;color:#d9b25e">ACHIEVEMENT</div><div style="font:600 18px 'Josefin Sans',system-ui,sans-serif">${esc(a.name)}</div><div style="color:#d8c8a0">${esc(a.desc)}</div>`;
 document.body.appendChild(b);sfxChime(true);requestAnimationFrame(()=>b.style.opacity=1);setTimeout(()=>{b.style.opacity=0;setTimeout(()=>{b.remove();achShow()},450)},3200)}
function renderAch(){const box=document.getElementById("solved");box.style.display="block";S.ach=S.ach||{};const n=ACH.filter(a=>S.ach[a.id]).length;
 box.innerHTML=`<div class="bh"><b>Achievements</b><span>${n} of ${ACH.length} earned</span><button class="btn" id="svx">✕</button></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:8px">`+
  ACH.map(a=>{const on=!!S.ach[a.id],hide=a.secret&&!on,of=achOf(a);let k=0;try{k=Math.min(of,a.n())}catch(_){}
   return `<div style="border:1px solid ${on?"#d9b25e":"#4a3b26"};border-radius:10px;padding:7px 10px;background:${on?"linear-gradient(#3a2a12,#22180b)":"#17110b"};opacity:${on?1:.7}"><div style="font:600 15px 'Josefin Sans',system-ui,sans-serif;color:${on?"#f6e7bf":"#bfa97e"}">${on?"★ ":""}${hide?"?":esc(a.name)}</div><div style="font-size:13px;color:#cdb88e">${hide?"A secret.":esc(a.desc)}</div>${!on&&!hide&&of>1?`<div style="font-size:12px;color:#8f7d5c">${k} of ${of}</div>`:""}</div>`}).join("")+`</div>`;
 document.getElementById("svx").onclick=menuClose}
const achAdd=(k,room)=>{S.wins=S.wins||{};S.wins[k]=(S.wins[k]||0)+1;const key={kn:"knWon",peg:"pegWon",han:"hanWon"}[k];if(room!=null){S[key]=S[key]||{};S[key][room]=1}achCheck(true)};
