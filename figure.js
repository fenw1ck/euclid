/* figure.js: the proof engine, shared by the Home site (index.html) and the game's lock plates (game.html).
   EuclidFigure(root,opt) runs one figure inside root, which must hold the elements index.html has (svg#s, #msg, #prg ...);
   EuclidFigure.mount(box,opt) builds a bare plate (just the figure) for the game. Everything lives inside the function,
   so none of its names clash with the game's own. opt: lock (a proposition to show, plate mode), theme ("light"),
   onEvent (told the plate's words, each finished step and the win), noBoot (do not open a page).
   proofs.js must be loaded first. Its step checks call four small helpers by name, so they are made global here when
   the page does not already have them. */
(function(){"use strict";
const G=window;
if(typeof G.PT==="undefined")G.PT=(W,n)=>!!W.pts[n];
if(typeof G.S_==="undefined")G.S_=(W,k)=>W.segs.has(k);
if(typeof dist==="undefined")G.dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
if(typeof rotP==="undefined")G.rotP=(p,c,th)=>{const x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*Math.cos(th)-y*Math.sin(th),c[1]+x*Math.sin(th)+y*Math.cos(th)]};
function EuclidFigure(root,opt){opt=opt||{};let dead=false;
const GONE=document.createElement("div"),$=id=>root.querySelector("#"+id)||(dead?GONE:null),svg=$("s"),FAST=typeof FASTMODE!=="undefined";
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),sleep=ms=>FAST?Promise.resolve():new Promise(r=>setTimeout(r,ms));
function icc(p,r1,q,r2){const d=dist(p,q),a=(r1*r1-r2*r2+d*d)/(2*d),h=Math.sqrt(Math.max(r1*r1-a*a,0)),mx=p[0]+a*(q[0]-p[0])/d,my=p[1]+a*(q[1]-p[1])/d,ox=-h*(q[1]-p[1])/d,oy=h*(q[0]-p[0])/d;return[[mx+ox,my+oy],[mx-ox,my-oy]]}
function icr(c,r,o,t){const L=dist(o,t),u=[(t[0]-o[0])/L,(t[1]-o[1])/L],w=[o[0]-c[0],o[1]-c[1]],b=u[0]*w[0]+u[1]*w[1],k=w[0]*w[0]+w[1]*w[1]-r*r,disc=b*b-k;if(disc<0)return null;const ts=[-b-Math.sqrt(disc),-b+Math.sqrt(disc)].filter(x=>x>=0);if(!ts.length)return null;const tt=Math.max(...ts);return[o[0]+u[0]*tt,o[1]+u[1]*tt]}
function icl(c,r,a,b){const L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],w=[a[0]-c[0],a[1]-c[1]],bb=u[0]*w[0]+u[1]*w[1],k=w[0]*w[0]+w[1]*w[1]-r*r,disc=bb*bb-k;if(disc<0)return null;return[-bb-Math.sqrt(disc),-bb+Math.sqrt(disc)].map(t=>[a[0]+u[0]*t,a[1]+u[1]*t])}
function irs(o,t,a,b){const d=[t[0]-o[0],t[1]-o[1]],e=[b[0]-a[0],b[1]-a[1]],den=d[0]*e[1]-d[1]*e[0];if(Math.abs(den)<1e-9)return null;const w=[a[0]-o[0],a[1]-o[1]],s=(w[0]*e[1]-w[1]*e[0])/den,u=(w[0]*d[1]-w[1]*d[0])/den;if(s<0||u<-.001||u>1.001)return null;return[o[0]+s*d[0],o[1]+s*d[1]]}
function ill(a,b,c,d){const e=[b[0]-a[0],b[1]-a[1]],f=[d[0]-c[0],d[1]-c[1]],den=e[0]*f[1]-e[1]*f[0];if(Math.abs(den)<1e-9)return null;const w=[c[0]-a[0],c[1]-a[1]],s=(w[0]*f[1]-w[1]*f[0])/den,u=(w[0]*e[1]-w[1]*e[0])/den;if(s<.99||u<.99)return null;return[a[0]+s*e[0],a[1]+s*e[1]]}
const distSeg=(p,a,b)=>{const d=[b[0]-a[0],b[1]-a[1]],t=Math.max(0,Math.min(1,((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1])/(d[0]*d[0]+d[1]*d[1])));return dist(p,[a[0]+t*d[0],a[1]+t*d[1]])};
const rotP=(p,c,th)=>{const x=p[0]-c[0],y=p[1]-c[1];return[c[0]+x*Math.cos(th)-y*Math.sin(th),c[1]+x*Math.sin(th)+y*Math.cos(th)]};
const nrm=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const cbtot=o=>o.cov.reduce((a,b)=>a+b,0);
const PAL=["#0072B2","#D55E00","#009E73","#CC79A7","#56B4E9","#E69F00","#7B3294","#8C510A","#B2182B","#1B9E77"],DASH=["","10 6","3 6"];
const S_=(W,k)=>W.segs.has(k),PT=(W,n)=>!!W.pts[n];
/* dark mode: the same order of colours, each a little lighter so it reads on the dark background */
const PAL0=PAL.slice(),mixW=(h,t)=>"#"+[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16);return Math.round(v+(255-v)*t).toString(16).padStart(2,"0")}).join("");
function setPal(){const th=opt.theme||document.documentElement.dataset.theme,d=th==="dark"||(!th&&window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches);PAL0.forEach((c,i)=>PAL[i]=d?mixW(c,.3):c)}
setPal();if(window.matchMedia&&!opt.theme)matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(dead)return;setPal();if(W&&P&&P.kind!=="read")draw()});
const fxP=id=>fx(`${SHORT[id]||"Proposition "+id}<small>Proposition ${id}</small>`);
const CONSTR=[1,2,3,9,10,11,12,22,23,31,42,44,45,46];
const BYID={};ALL.forEach(p=>BYID[p.id]=p);for(const k in BYID_Q)BYID[k].quick=BYID_Q[k];if(typeof BYID_M!=="undefined")for(const k in BYID_M)BYID[k].mid=BYID_M[k];let MIDSEEN=new Set();
let P,W,prog=[],cur=0,route="home",OPS=[],HN=0;try{prog=JSON.parse(localStorage.getItem("euclid5")||"[]")}catch(e){}
const sk=(a,b)=>{const[x,y]=[a,b].sort();return x.length>1||y.length>1?x+"|"+y:x+y};
const ends=k=>k.includes("|")?k.split("|"):[k[0],k[1]];
const LET="ABCDEFGHKLMNOPQRSTUVWXYZ",nameAt=i=>LET[i%24]+"′".repeat(Math.floor(i/24));
let HELP=new Set();
const chip=id=>`<button class="chip" data-go="${id}">I.${id} ${BYID[id].t}</button>`;
/* ---- citations ---- */
const CITES=`<div class="card"><b>Sources and citations</b><ol class="lg">
<li>Euclid. <i>Elements</i>, Book I. Greek text of J. L. Heiberg, with a modern English translation by Richard Fitzpatrick (revised edition, 2008). <a href="http://farside.ph.utexas.edu/Books/Euclid/Elements.pdf" target="_blank" rel="noopener">farside.ph.utexas.edu/Books/Euclid/Elements.pdf</a></li>
<li>Joyce, D. E. <i>Euclid’s Elements</i> (online edition, Clark University). Used for numbering, wording and the original figures. <a href="https://mathcs.clarku.edu/~djoyce/java/elements/elements.html" target="_blank" rel="noopener">mathcs.clarku.edu/~djoyce/java/elements</a></li>
<li>Boxer, A., and Clutter, J. (2015). “A Concept Map for Book 1 of Euclid’s Elements.” <i>Proceedings of Bridges 2015: Mathematics, Music, Art, Architecture, Culture</i>, p. 403 ff. Source of the split of Book I into 14 constructions and 34 inferences, and of the idea of mapping dependencies.</li>
<li>Byrne, O. (1847). <i>The First Six Books of the Elements of Euclid</i>, with coloured diagrams and symbols instead of letters. The idea of colouring equal parts comes from this work. <a href="https://archive.org/stream/firstsixbooksofe00byrn#page/n5/mode/2up" target="_blank" rel="noopener">archive.org</a></li>
<li>The dependency lists on the map come from the marginal references in Joyce’s proofs (item 2). I cross-checked them against the cross-references in Fitzpatrick’s text (item 1). Proposition 30 also lists 27 because its last step needs it. On each proposition page, an asterisk (*) marks a proposition Joyce lists that our version of the figure does not use, and any proposition our figure uses beyond Joyce’s list is shown separately. Statements and proof steps on these pages are my own shortened paraphrases.</li></ol></div>`;
/* ---- router, home, map ---- */
function go(r){route=r;$("home").style.display=r==="home"?"":"none";$("map").style.display=r==="map"?"":"none";$("prop").style.display=typeof r==="number"?"":"none";if(r==="home")renderHome();else if(r==="map")renderMap(null);else load(r)}
const thumb=id=>{const t=(window.THUMBS||{})[id];return t?`<svg class="thumb" viewBox="${t.vb}" aria-hidden="true" data-go="${id}">${t.h}</svg>`:""};
function renderHome(){$("home").innerHTML=`<h1>Euclid’s Elements, Book I</h1><p class="sub">Build each proof yourself, or watch it solved. ✔ means you have finished it.</p><div class="card warn"><b>Before you jump ahead:</b> later propositions rely on earlier ones. You can open any proposition, and each page lists what it relies on so you can go back to the earlier proofs.</div>`+ALL.map(p=>`<div class="card hc">${thumb(p.id)}<div class="hcb"><div class="item"><b>I.${p.id} ${p.t} ${prog.includes(p.id)?"✔":""}</b><button class="p" data-go="${p.id}">Open</button></div><div class="sub">${CONSTR.includes(p.id)?"Construction":"Inference"} · ${p.kind==="read"?"Proof steps (interactive figure coming)":"Interactive figure"}</div>${p.uses.length?`<div class="hl">Relies on: ${p.uses.map(chip).join("")}</div>`:`<div class="sub">Relies on nothing earlier.</div>`}</div></div>`).join("")+`<p class="sub">All 48 propositions are here. ${ALL.every(p=>p.kind!=="read")?"Every one has an interactive figure, with Euclid’s own proof folded away underneath.":ALL.filter(p=>p.kind!=="read").length+" have interactive figures. The rest show the proof as a checklist while their figures are built."} A construction makes something. An inference shows that something is true.</p>`+CITES}
const memo={};const depth=id=>memo[id]||(memo[id]=1+Math.max(0,...BYID[id].uses.map(depth)));
function renderMap(sel){const cols={};ALL.forEach(p=>(cols[depth(p.id)]=cols[depth(p.id)]||[]).push(p.id));const mx=Math.max(...Object.keys(cols).map(Number)),colW=60,rows=Math.max(...Object.values(cols).map(c=>c.length)),Wd=Math.max(640,mx*colW+70),Hd=Math.max(420,rows*36+70),pos={};
for(const d in cols)cols[d].forEach((id,i)=>pos[id]=[38+(d-1)*colW,30+(i+.5)*(Hd-60)/cols[d].length]);
const par=sel?BYID[sel].uses:[],chd=sel?ALL.filter(p=>p.uses.includes(sel)).map(p=>p.id):[];let e="",n="";
for(const p of ALL)for(const u of p.uses){const a=pos[u],b=pos[p.id],on=sel&&((p.id===sel)||(u===sel));e+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${on?(p.id===sel?"var(--c1)":"var(--c2)"):"var(--line)"}" stroke-width="${on?3:1}" ${on&&u===sel?'stroke-dasharray="7 5"':""} ${on?'marker-end="url(#ar)"':""}/>`}
for(const p of ALL){const q=pos[p.id],on=p.id===sel,c=CONSTR.includes(p.id),hi=on||par.includes(p.id)||chd.includes(p.id);n+=`<g data-node="${p.id}" style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="15" fill="${on?"var(--ok)":par.includes(p.id)?"var(--c1)":chd.includes(p.id)?"var(--c2)":c?"var(--card)":"var(--line)"}" stroke="var(--ink)" stroke-width="${c?2:1}"/><text x="${q[0]}" y="${q[1]+4}" text-anchor="middle" font-size="12" font-weight="700" fill="${hi?"#fff":"var(--ink)"}">${p.id}</text></g>`}
$("map").innerHTML=`<h1>Relationship map</h1><p class="sub">Each arrow points from a proposition to one that relies on it. Plain circles are constructions and shaded circles are inferences. Tap a number to see its parents (what it relies on) and children (what relies on it). Scroll sideways to see the whole book.</p><div style="overflow-x:auto"><svg viewBox="0 0 ${Wd} ${Hd}" style="width:${Wd}px;max-width:none;height:auto"><defs><marker id="ar" markerWidth="8" markerHeight="8" refX="20" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--mute)"/></marker></defs>${e}${n}</svg></div>`+
(sel?`<div class="card"><b>I.${sel} ${BYID[sel].t}</b><p><b>Parents (relies on, solid blue arrows in):</b> ${par.length?par.map(chip).join(" "):"none"}</p><p><b>Children (used by, dashed orange arrows out):</b> ${chd.length?chd.map(chip).join(" "):"none"}</p><button class="p" data-go="${sel}">Open I.${sel}</button></div>`:`<p class="sub">Tap a number to begin.</p>`)+CITES}
function fx(text){const d=document.createElement("div");d.className="fx";d.innerHTML=`<div class="fxt">${text}</div>`+Array.from({length:30},(_,i)=>{const a=i/30*6.283,r=90+Math.random()*110;return`<i style="--dx:${(Math.cos(a)*r).toFixed(0)}px;--dy:${(Math.sin(a)*r).toFixed(0)}px;--h:${i*12}"></i>`}).join("");$("fxbox").appendChild(d);setTimeout(()=>d.remove(),2600)}
/* ---- recipes ---- */
function newH(){return "_"+(HN++)}
let FULLSET=new Set();
function flat(ops,tr,out,pk,tag0,path0,deep){ops.forEach((o,i)=>{const t=o[0],tag=tag0===undefined?i:tag0,pth=path0===undefined?String(i):path0+"/"+i,lastO=o[o.length-1],opt=(t!=="place"&&t!=="use"&&lastO&&typeof lastO==="object"&&!Array.isArray(lastO))?lastO:{},tn=s=>s.split(">").map(tr).join(">");
if(t==="use"){const sub=BYID[o[1]],loc={},im=o[2],om=o[3]||{};let pkx=pk;if(typeof o[4]==="string"&&!(typeof pk==="string"&&pk.startsWith("away:"))){pkx=o[4];if(pkx.startsWith("away:"))pkx="away:"+tr(pkx.slice(5))}/* an "away:X" from an outer use wins over a sub-proof's own side (1.12 puts 1.10's triangle below, away from C) */
const ctr=n=>im[n]!==undefined?tr(im[n]):om[n]!==undefined?tr(om[n]):(loc[n]=loc[n]||newH());const oo=o[5]||{},dp=deep||!!oo.deep,short=!oo.full&&!dp&&!FULLSET.has(pth),md=short&&sub.mid&&(!!oo.mid||!MIDSEEN.has(o[1])),q=short&&!md&&sub.quick,n0=out.length;if(md)MIDSEEN.add(o[1]);const body=(md?sub.mid:q?sub.quick:(sub.core||sub.ops)).filter(x=>!(oo.omit&&oo.omit.includes(x[0])));flat(body,ctr,out,pkx,tag,pth,dp);if(q||md){for(let j=n0;j<out.length;j++)if(!out[j].prop){out[j].prop=o[1];out[j].path=pth}if(md){for(let j=out.length-1;j>=n0;j--)if(!auto(out[j])){out[j].midEnd=out[j].midEnd||o[1];break}}}return}
const b={t,u:tag,...opt};
if(t==="line"){const a=tr(o[1]),c=tr(o[2]);if(out.some(x=>x.t==="line"&&sk(x.a,x.b)===sk(a,c)))return;out.push({...b,a,b:c})}
else if(t==="circ"){const c=tr(o[1]),p=tr(o[2]);if(out.some(x=>x.t==="circ"&&x.c===c&&x.p===p))return;out.push({...b,c,p})}
else if(t==="pt")out.push({...b,n:tr(o[1]),c1:tn(o[2][0]),c2:tn(o[2][1]),pick:pk||o[3]});
else if(t==="ptr")out.push({...b,n:tr(o[1]),c:tn(o[2]),r:tn(o[3])});
else if(t==="pt2")out.push({...b,n1:tr(o[1]),n2:tr(o[2]),c:tn(o[3]),l1:tr(o[4]),l2:tr(o[5])});
else if(t==="ptl")out.push({...b,n:tr(o[1]),o:tr(o[2]),tt:tr(o[3]),a:tr(o[4]),b:tr(o[5])});
else if(t==="pti")out.push({...b,n:tr(o[1]),o:tr(o[2]),tt:tr(o[3]),o2:tr(o[4]),t2:tr(o[5])});
else if(t==="ptx")out.push({...b,n:tr(o[1]),o:tr(o[2]),tt:tr(o[3]),o2:tr(o[4]),t2:tr(o[5])});
else if(t==="ext")out.push({...b,o:tr(o[1]),tt:tr(o[2]),n:opt.n?tr(opt.n):undefined,same:opt.same?opt.same.map(tr):undefined});
else if(t==="rot")out.push({...b,a:tr(o[1]),b:tr(o[2]),c:tr(o[3]),d:tr(o[4]),e:tr(o[5]),n:opt.n?tr(opt.n):undefined,pk:opt.pk?opt.pk.map(k=>{const[a,c]=ends(k).map(tr);return sk(a,c)}):undefined});
else if(t==="tri"){const a=tr(o[1]),c=tr(o[2]),d=tr(o[3]),q=out.find(x=>x.t==="pt"&&x.n===d);out.push({...b,a,b:c,c:d,c1:q&&q.c1,c2:q&&q.c2})}
else if(t==="place"){const s=o[2];out.push({...b,n:tr(o[1]),on:s.on?ends(s.on).map(tr):null,pt:s.t,free:s.free,g:s.g,pickSeg:s.pickSeg,cap:s.cap,away:s.away?tr(s.away):null,line:s.line?ends(s.line).map(tr):null,rec:s.rec})}
else if(t==="cpy"||t==="bis")out.push({...b,n:tr(o[1]),a:tr(o[2]),b:tr(o[3]),c:tr(o[4])});else if(t==="cut")out.push({...b,n:tr(o[1]),a:tr(o[2]),b:tr(o[3]),c:tr(o[4]),d:tr(o[5])});else if(t==="perp")out.push({...b,n:tr(o[1]),c:tr(o[2]),a:tr(o[3]),b:tr(o[4]),pick:pk||o[5]});else if(t==="pgram")out.push({...b,n:tr(o[1]),n1:tr(o[2]),n2:tr(o[3]),a:tr(o[4]),b:tr(o[5]),c:tr(o[6]),d:tr(o[7]),x:tr(o[8]),y:tr(o[9])});
else if(t==="apl")out.push({...b,n:tr(o[1]),n1:tr(o[2]),a:tr(o[3]),b:tr(o[4]),t1:tr(o[5]),t2:tr(o[6]),t3:tr(o[7]),d:tr(o[8]),x:tr(o[9]),y:tr(o[10]),pick:pk||o[11]});
else if(t==="sq")out.push({...b,n:tr(o[1]),n1:tr(o[2]),a:tr(o[3]),b:tr(o[4]),pick:pk||o[5]});
else if(t==="aext")out.push({...b,n:tr(o[1]),o:tr(o[2]),tt:tr(o[3]),len:o[4]});
else if(t==="flip"||t==="amatch")out.push({...b,a1:o[1].map(tr),a2:o[2].map(tr)});
else if(t==="smatch")out.push({...b,s1:[tr(o[1]),tr(o[2])],s2:[tr(o[3]),tr(o[4])]});else if(t==="lift")out.push({...b,tri:o[1].map(tr),at:o[2]});
else if(t==="pretend")out.push({...b,n:tr(o[1]),rods:opt.rods.map(r=>r.map(tr)),home:tr(opt.home),side:opt.side?opt.side.map(tr):null});else if(t==="straighten")out.push({...b,n:tr(o[1])});else if(t==="eqtri")out.push({...b,n:tr(o[1]),a:tr(o[2]),b:tr(o[3]),pick:pk||o[4]});else if(t==="drop")out.push({...b,n:tr(o[1]),c:tr(o[2]),a:tr(o[3]),b:tr(o[4]),from:opt.from?tr(opt.from):null});else if(t==="mk")out.push({...b,n:tr(o[1]),o:tr(o[2]),tt:tr(o[3]),eq:opt.eq?opt.eq.map(tr):null,min:opt.min?opt.min.map(tr):null});else if(t==="carry")out.push({...b,n:tr(o[1]),a:tr(o[2]),b:tr(o[3]),c:tr(o[4])});else if(t==="angcopy")out.push({...b,n:tr(o[1]),w:o[2].map(tr),to:tr(o[3])});else if(t==="piece")out.push({...b,pieces:opt.pieces.map(q=>q.map(tr)),left:(opt.left||[]).map(q=>q.map(tr))});else if(t==="home")out.push({...b,n:tr(o[1]),drop:(opt.drop||[]).map(tr)});else if(t==="morph")out.push({...b,from:opt.from.map(tr),to:opt.to.map(tr)});else if(t==="spin")out.push({...b,poly:opt.poly.map(tr),to:opt.to.map(tr),about:Array.isArray(opt.about)?opt.about.map(tr):tr(opt.about)});else if(t==="string")out.push({...b,route:opt.route.map(tr),along:opt.along.map(tr)});else if(t==="stretch")out.push({...b,pairs:opt.pairs.map(pr=>pr.map(w=>w.map(tr)))});else if(t==="hollow")out.push({...b,gems:o[1].map(w=>w.map(tr)),half:opt.half||"down",shape:opt.shape?opt.shape.map(tr):undefined});else if(t==="hmerge")out.push({...b,src:o[1],dst:o[2]});else if(t==="gemin")out.push({...b,gem:o[1].map(tr),to:o[2].map(tr)});else if(t==="wcmp")out.push({...b,ga:o[1].map(w=>w.map(tr)),gb:o[2].map(w=>w.map(tr)),at:o[3]});else if(t==="rmark"||t==="tapang"||t==="wmark")out.push({...b,w:o[1].map(tr)});else if(t==="tapseg")out.push({...b,s:o[1].map(tr)});else if(t==="spinw")out.push({...b,w:o[1].map(tr),to:o[2].map(tr)});else if(t==="turn")out.push({...b,tri:o[1].map(tr),piv:tr(o[2]),to:o[3].map(tr)});
else if(t==="raise")out.push({...b,n:tr(o[1]),to:tr(o[2]),c:tr(o[3]),also:(o[4]||[]).map(tr)});else if(t==="push")out.push({...b,n:tr(o[1])});
else if(t==="midp")out.push({...b,n:tr(o[1]),a:tr(o[2]),b:tr(o[3])});else if(t==="par")out.push({...b,n:tr(o[1]),n2:newH(),a:tr(o[2]),b:tr(o[3]),c:tr(o[4])});else if(t==="ang")out.push({...b,n:tr(o[1]),c:tr(o[2]),x:tr(o[3]),y:tr(o[4]),a:tr(o[5]),b:tr(o[6]),pick:pk||o[7]});
else if(t==="wrong"||t==="lay"){const x={...b,n:tr(o[1])};if(t==="lay")for(const k of["tri","to","dir","ns","take"])if(b[k])x[k]=b[k].map(tr);out.push(x)}})}
function relabel(){const used=new Set(Object.keys(P.pts||{})),map={};let li=0;const KEYS=["n","n1","n2","a","b","c","p","o","tt","d","e","away","o2","t2","x","y"];
OPS.forEach(o=>KEYS.forEach(k=>{if(typeof o[k]==="string"&&/^[A-Z]+′*$/.test(o[k]))used.add(o[k])}));
const nx=()=>{while(used.has(nameAt(li)))li++;const q=nameAt(li);used.add(q);return q};
OPS.forEach(o=>["n","n1","n2"].forEach(k=>{if(typeof o[k]==="string"&&/^_\d+$/.test(o[k])&&!map[o[k]])map[o[k]]=nx()}));
HELP=new Set(Object.values(map));const rn=s=>{const r=s.replace(/_\d+/g,m=>map[m]||m);if(r.includes("|")&&!r.includes(">")){const[a,b]=r.split("|");return sk(a,b)}return r};
OPS.forEach(o=>{for(const k of Object.keys(o)){if(["t","u","i","pick","g"].includes(k))continue;if(typeof o[k]==="string")o[k]=rn(o[k]);else if(Array.isArray(o[k])&&o[k].every(x=>typeof x==="string"))o[k]=o[k].map(rn)}if(o.pick&&o.pick.startsWith("away:"))o.pick="away:"+rn(o.pick.slice(5))})}
function buildOps(){HN=0;OPS=[];MIDSEEN=new Set();flat(P.ops,x=>x,OPS);relabel();OPS.forEach((o,i)=>o.i=i)}
/* ---- state ---- */
function fresh(){W={pts:JSON.parse(JSON.stringify(P.pts||{})),segs:new Set(P.segs0||[]),rays:[],circs:[],done:new Set(),won:false,busy:false,stop:false,vb:[0,0,640,420],hl:null,cap:"",chosen:null,bold:new Set(),flash:null,anim:null,cursor:null,drag:null,pan:null,extra:null,fade:false,fadeTri:null,dsegs:new Set(P.dsegs0||[]),pinkSegs:new Set(),gone:new Set(),uc:{},lastClick:null,eq:(P.eq0||[]).map(e=>({s:e.s||[],a:e.a||[]})),polys:P.polys0?JSON.parse(JSON.stringify(P.polys0)):null,stage:0,tris:null,flip:null,sl:{pivot:null,matched:false,aligned:false},pm:{AC:false,AB:false,A:false},pmg:null};
if(P.kind==="slide"){const T=P.tri,r=P.rot*Math.PI/180,A=T.A;for(const k of"ABC")W.pts[k]=T[k].slice();const at=P.at;W.pts.D=at.slice();for(const [k,m] of[["E","B"],["F","C"]]){const v=rotP([T[m][0]-A[0]+at[0],T[m][1]-A[1]+at[1]],at,r);W.pts[k]=v}W.orig=JSON.parse(JSON.stringify(W.pts))}
if(P.wedges0)W.wedges=P.wedges0.map(w=>({...w}));svg.setAttribute("viewBox",W.vb.join(" "))}
const CASE={},CKEYS=["goal","note","pts","segs0","eq0","wedges0","polys0","dsegs0","ops","steps","phases","winTxt"];
function applyCase(){if(!P.cases){$("cases").innerHTML="";return}if(!P._base){P._base={};for(const k of CKEYS)P._base[k]=P[k]}const ci=CASE[P.id]||0,cs=P.cases[ci];for(const k of CKEYS)P[k]=cs[k]!==undefined?cs[k]:P._base[k];
$("cases").innerHTML=P.cases.map((c,i)=>`<button class="chip ${i===ci?"on":""}" data-case="${i}">${c.lab}</button>`).join("")}
function mentioned(){const t=[P.goal||"",...(P.steps||[]).map(s=>s[0]+" "+(s[2]||"")),String(P.phases||""),P.winTxt||""].join(" ");return new Set(t.match(/[A-Z]′*/g)||[])}
/* a point at the end of a line marked equal always gets its letter, so every equal line can be named (rule set 24 Nov 2026) */
const onEq=id=>!!W&&((W.eq||[]).some(e=>(e.s||[]).some(k=>ends(k).includes(id)))||[...(W.pinkSegs||[])].some(k=>ends(k).includes(id)));
const unlab=id=>(W&&W.labAs&&W.labAs[id])?false:(P.noLab||[]).includes(id)||(!onEq(id)&&(HELP.has(id)||(P._ment&&!P._ment.has(id))));
function usedProps(){const s=new Set(),scan=o=>{for(const op of o.ops||[])if(op[0]==="use")s.add(op[1]);const t=[o.goal||"",...(o.steps||[]).map(x=>x[0]+" "+(x[2]||"")),String(o.phases||"")].join(" ");for(const m of t.matchAll(/Prop(?:osition)?s?\s+((?:\d+(?:,\s*|\s+and\s+)?)+)/g))for(const n of m[1].match(/\d+/g))s.add(+n)};scan(P._base||P);for(const c of P.cases||[])scan(c);s.delete(P.id);return s}
function load(id){cur=ALL.findIndex(p=>p.id===id);P=ALL[cur];W=null;HELP=new Set();FULLSET=new Set();$("slower").style.display=P.kind==="play"?"":"none";applyCase();P._ment=P.kind==="play"?mentioned():null;fresh();
$("ttl").textContent=`Book I, Proposition ${P.id}: ${P.t}`;$("stmt").textContent=P.stmt;$("gives").textContent=P.gives;
const by=ALL.filter(p=>p.uses.includes(P.id));$("usedby").innerHTML=by.length?`Used later by: ${by.map(p=>"I."+p.id).join(", ")}.`:"Nothing later uses this yet.";
{const U=usedProps(),miss=P.uses.filter(u=>!U.has(u)),extra=[...U].filter(u=>!P.uses.includes(u)&&BYID[u]).sort((a,b)=>a-b),ch=u=>`<button class="chip" data-go="${u}">I.${u}${miss.includes(u)?"*":""} ${BYID[u].t}</button>`;
$("relies").innerHTML=(P.uses.length?`<b>This proof relies on:</b> <div class="hl">${P.uses.map(ch).join("")}</div>`:`<b>Euclid’s proof relies on nothing earlier.</b>`)+(miss.length?`<div class="sub">* Joyce lists ${miss.length>1?"these propositions":"this proposition"} for Euclid’s proof, but our version of the figure doesn’t use ${miss.length>1?"them":"it"}.</div>`:"")+(extra.length?`<div class="hl" style="margin-top:6px">Also used in our figure (not in Joyce’s list): ${extra.map(u=>`<button class="chip" data-go="${u}">I.${u} ${BYID[u].t}</button>`).join("")}</div>`:"")+(P.uses.length||extra.length?`<div class="sub">Tap one to go back and see it.</div>`:"")}
{const pr=P.proof||[];$("logic").style.display=P.kind!=="read"&&pr.length?"":"none";$("logic").open=false;$("logicList").innerHTML=pr.map(s=>`<li>${s}</li>`).join("")}
$("prev").disabled=cur===0;$("next").disabled=cur>=ALL.length-1;$("after").innerHTML="";$("done").innerHTML="";$("goal").textContent=P.goal||"";
const fig=P.kind!=="read";$("stage").style.display=fig?"":"none";["solve","step","zin","zout","zfit"].forEach(id=>$(id).style.display=fig?"":"none");$("uses").style.display=P.kind==="play"?"":"none";$("prg").style.display=fig?"":"none";showSteps=true;
if(P.kind==="play"){buildOps();usesBar();update()}else if(P.kind==="slide"){update()}else{W.k=0;renderRead()}}
let showSteps=true;
function renderRead(){const n=W.k;$("hs").textContent=showSteps?"Hide steps":"Show steps";$("steps").innerHTML=P.proof.map((s,i)=>`<li class="st ${i<n?"on":""}"><span class="cb">${i<n?"✔":"☐"}</span>${s}</li>`).join("");$("steps").style.display=showSteps?"":"none";
const a=P.link?`<p class="sub">${P.note}<br><a href="${P.link[1]}" target="_blank" rel="noopener">${P.link[0]}</a></p>`:"";
$("after").innerHTML=a+(n<P.proof.length?`<div class="row"><button class="p" id="rn">Check the next step</button><button id="ra">Check all</button></div>`:`<p><b>Proved.</b></p>`);$("msg").textContent="An interactive figure for this proposition is coming. For now, read the steps and check them off.";
if(n>=P.proof.length&&!prog.includes(P.id))markDone()}
function markDone(){if(!prog.includes(P.id))prog.push(P.id);try{localStorage.setItem("euclid5",JSON.stringify(prog))}catch(e){}}
function usesBar(){if(P.kind!=="play")return;const ids=[...new Set(P.ops.filter(o=>o[0]==="use").map(o=>o[1]))];$("uses").innerHTML=P.ops.map((o,i)=>o[0]==="use"?`<button class="${prog.includes(o[1])?"p":""}" data-use="${i}" ${prog.includes(o[1])?"":"disabled"}>Use Proposition ${o[1]}${o[5]&&o[5].lab?" ("+o[5].lab+")":""}</button>`+(prog.includes(o[1])?"":`<button class="chip" data-go="${o[1]}">Do Proposition ${o[1]} first</button>`):"").join("")+(ids.length?'<span class="sub">You can also do these steps by hand.</span>':"")}
const setTxt=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t};function say(t){setTxt("msg",t)}
function renderSteps(){if(P.kind==="read")return;const st=P.steps;$("hs").textContent=showSteps?"Hide steps":"Show steps";$("steps").innerHTML=st.map(s=>{const d=s[1](W);return`<li class="st ${d?"on":""}"><span class="cb">${d?"✔":"☐"}</span>${s[0]}${s[2]?`<div class="why">${s[2]}</div>`:""}</li>`}).join("");$("steps").style.display=showSteps?"":"none"}
/* ---- geometry state ---- */
const ptsOk=(...n)=>n.every(x=>W.pts[x]);
const circ=k=>{const[c,p]=k.split(">");return W.circs.find(x=>x.c===c&&x.p===p)};
const hasRay=(o,t)=>W.rays.some(r=>r[0]===o&&r[1]===t)||W.segs.has(sk(o,t));
const angOf=(c,p)=>Math.atan2(p[1]-c[1],p[0]-c[0]);
const covAt=(o,a)=>{const k=Math.floor(((a*180/Math.PI)%360+360)%360);for(let d=-3;d<=3;d++)if(o.cov[(k+d+360)%360])return true;return false};
const auto=op=>["pt","ptr","pt2","ptl","ptx","pti","aext","mk"].includes(op.t);
const lineOK=(a,b)=>W.segs.has(sk(a,b))||W.dsegs.has(sk(a,b))||W.rays.some(r=>sk(r[0],r[1])===sk(a,b));
const rayOK=(o,t)=>OPS.some(x=>x.t==="ext"&&!x.n&&x.o===o&&x.tt===t)?W.rays.some(r=>r[0]===o&&r[1]===t):W.segs.has(sk(o,t));
const SEQ=["eqtri","drop","carry","angcopy","piece","home","morph","spin","string","pretend","straighten","stretch","hollow","hmerge","gemin","smatch","lift","wcmp","rmark","tapang","raise","wmark","tapseg","spinw","turn"];
function ready(op){if(op.needMoved&&!W.moved)return false;if(SEQ.includes(op.t)&&OPS.some(x=>x.i<op.i&&!auto(x)&&!W.done.has(x.i)&&!(x.g&&W.chosen&&x.g!==W.chosen)))return false;if(op.g&&W.chosen&&W.chosen!==op.g)return false;switch(op.t){
case"line":return ptsOk(op.a,op.b)&&(!op.pv||W.circs.some(c=>c.c===op.a||c.c===op.b));
case"circ":return ptsOk(op.c,op.p)&&!OPS.some(x=>x.t==="line"&&sk(x.a,x.b)===sk(op.c,op.p)&&!W.done.has(x.i));
case"pt":return!!circ(op.c1)&&!!circ(op.c2);
case"ptr":{const[o,t]=op.r.split(">"),ne=OPS.some(x=>x.t==="ext"&&x.o===o&&x.tt===t);return!!circ(op.c)&&(ne?hasRay(o,t):ptsOk(o,t))}
case"pt2":return!!circ(op.c)&&W.segs.has(sk(op.l1,op.l2));
case"ptl":{const ne=OPS.some(x=>x.t==="ext"&&x.o===op.o&&x.tt===op.tt);return ptsOk(op.o,op.tt,op.a,op.b)&&(ne?W.rays.some(r=>r[0]===op.o&&r[1]===op.tt):W.segs.has(sk(op.o,op.tt)))}
case"pti":return ptsOk(op.o,op.tt,op.o2,op.t2)&&lineOK(op.o,op.tt)&&lineOK(op.o2,op.t2);
case"ptx":return ptsOk(op.o,op.tt,op.o2,op.t2)&&rayOK(op.o,op.tt)&&rayOK(op.o2,op.t2);
case"ext":return W.segs.has(sk(op.o,op.tt));
case"rot":return(W.segs.has(sk(op.a,op.b))||W.pinkSegs.has(sk(op.a,op.b)))&&ptsOk(op.c,op.d,op.e);
case"tri":return ptsOk(op.a,op.b,op.c);
case"place":return !op.on||ptsOk(op.on[0],op.on[1]);
case"cpy":case"bis":return ptsOk(op.a,op.b,op.c);case"cut":return ptsOk(op.a,op.b,op.c,op.d);case"perp":return ptsOk(op.c,op.a,op.b);case"pgram":return ptsOk(op.a,op.b,op.c,op.d,op.x,op.y);case"apl":return ptsOk(op.a,op.b,op.t1,op.t2,op.t3,op.d,op.x,op.y);case"sq":return ptsOk(op.a,op.b);case"aext":return ptsOk(op.o,op.tt);case"midp":return ptsOk(op.a,op.b);case"par":return ptsOk(op.a,op.b,op.c);case"ang":return ptsOk(op.c,op.x,op.y,op.a,op.b);
case"flip":return ptsOk(...op.a1,...op.a2)&&W.segs.has(sk(op.a1[1],op.a1[2]))&&W.segs.has(sk(op.a2[1],op.a2[2]));
case"amatch":return ptsOk(...op.a1,...op.a2)&&!OPS.some(x=>(x.t==="flip"||x.t==="amatch")&&x.i<op.i&&!W.done.has(x.i));
case"push":return ptsOk(op.n,op.c,op.a)&&W.segs.has(sk(op.c,op.n));
case"wrong":return true;
case"smatch":return ptsOk(...op.s1,...op.s2);case"lift":return ptsOk(...op.tri);case"wcmp":return[...op.ga,...op.gb].every(w=>ptsOk(...w));case"pretend":return ptsOk(op.home,...op.rods.flat());case"straighten":return!!(W.pret&&W.pts[op.n]);case"stretch":return!!stPick(op);case"morph":return ptsOk(...op.from,...op.to);case"eqtri":return ptsOk(op.a,op.b);case"drop":return ptsOk(op.c,op.a,op.b);case"mk":return ptsOk(op.o,op.tt,...(op.eq||[]),...(op.min||[]));case"carry":return ptsOk(op.a,op.b,op.c);case"angcopy":return ptsOk(...op.w,op.to);case"piece":return ptsOk(...op.pieces.flat(),...op.left.flat());case"home":return!!W.moved&&!!W.pts[op.n];case"spin":return ptsOk(...op.poly,...op.to,...[op.about].flat());case"string":return ptsOk(...op.route,...op.along);case"hollow":return op.gems.every(w=>ptsOk(...w))&&(!op.shape||ptsOk(...op.shape));case"hmerge":return true;case"gemin":return ptsOk(...op.gem,...op.to);case"rmark":case"tapang":case"wmark":return ptsOk(...op.w);case"tapseg":return ptsOk(...op.s);case"spinw":return ptsOk(...op.w,...op.to);case"turn":return ptsOk(...op.tri,...op.to);case"raise":return ptsOk(op.n,op.to,op.c);
case"lay":return ptsOk(...op.tri,...op.to,...(op.dir||[]))}return false}
function tgt(op){if(op.t==="pt"){const a=circ(op.c1),b=circ(op.c2);if(!a||!b)return null;const q=icc(W.pts[a.c],a.r,W.pts[b.c],b.r);if(isNaN(q[0][0]))return null;q.sort((x,y)=>x[1]-y[1]);const pk=op.pick||"up";const X=pk==="up"?q[0]:pk==="down"?q[1]:pk==="right"?(q[0][0]>q[1][0]?q[0]:q[1]):(dist(q[0],W.pts[pk.slice(5)])>dist(q[1],W.pts[pk.slice(5)])?q[0]:q[1]);return[[op.n,X,[a,b]]]}
if(op.t==="ptr"){const c=circ(op.c),[o,t]=op.r.split(">");if(!c||!W.pts[o]||!W.pts[t])return null;const X=icr(W.pts[c.c],c.r,W.pts[o],W.pts[t]);return X?[[op.n,X,[c]]]:null}
if(op.t==="pt2"){const c=circ(op.c);if(!c)return null;const q=icl(W.pts[c.c],c.r,W.pts[op.l1],W.pts[op.l2]);if(!q)return null;q.sort((x,y)=>x[0]-y[0]);return[[op.n1,q[0],[c]],[op.n2,q[1],[c]]]}
if(op.t==="ptl"){const X=irs(W.pts[op.o],W.pts[op.tt],W.pts[op.a],W.pts[op.b]);return X?[[op.n,X,[]]]:null}
if(op.t==="pti"){const a=W.pts[op.o],b=W.pts[op.tt],c=W.pts[op.o2],d=W.pts[op.t2],e=[b[0]-a[0],b[1]-a[1]],f=[d[0]-c[0],d[1]-c[1]],den=e[0]*f[1]-e[1]*f[0];if(Math.abs(den)<1e-9)return null;const s=((c[0]-a[0])*f[1]-(c[1]-a[1])*f[0])/den;return[[op.n,[a[0]+s*e[0],a[1]+s*e[1]],[]]]}
if(op.t==="aext"){const a=W.pts[op.o],b=W.pts[op.tt],L=dist(a,b);return[[op.n,[b[0]+(b[0]-a[0])/L*op.len,b[1]+(b[1]-a[1])/L*op.len],[]]]}
if(op.t==="mk"){const O=W.pts[op.o],T=W.pts[op.tt],L=dist(O,T),d=op.eq?dist(W.pts[op.eq[0]],W.pts[op.eq[1]]):op.min?(op.f||.5)*Math.min(dist(O,W.pts[op.min[0]]),dist(O,W.pts[op.min[1]])):(op.f||.5)*L;return[[op.n,[O[0]+(T[0]-O[0])/L*d,O[1]+(T[1]-O[1])/L*d],[]]]}
if(op.t==="ptx"){const X=ill(W.pts[op.o],W.pts[op.tt],W.pts[op.o2],W.pts[op.t2]);return X?[[op.n,X,[]]]:null}return null}
function circSat(op){const o=circ(op.c+">"+op.p);if(!o)return false;if(cbtot(o)>=340)return true;const k=op.c+">"+op.p,deps=OPS.filter(x=>auto(x)&&(x.c1===k||x.c2===k||x.c===k));return deps.length>0&&deps.every(d=>W.done.has(d.i))}
/* a line whose two ends already lie on a drawn line (inside it, or anywhere along an endless one) is already drawn */
function onDrawn(a,b){const A=W.pts[a],B=W.pts[b];if(!A||!B)return false;const inf=new Set(P.infLines||[]),TD=tidy();
 /* a line along a drawn ray (a pulled-on or dropped line) is already drawn too (1 Dec 2026: 1.12 joins C to H along G's line) */
 if((W.rays||[]).some(([o,t])=>{const O=W.pts[o],T=W.pts[t];if(!O||!T||TD.TH.has(o)||TD.TH.has(t))return false;const L=dist(O,T);if(L<1)return false;const on=Q=>{const u=((Q[0]-O[0])*(T[0]-O[0])+(Q[1]-O[1])*(T[1]-O[1]))/(L*L),off=Math.abs((T[0]-O[0])*(Q[1]-O[1])-(T[1]-O[1])*(Q[0]-O[0]))/L;return off<1.5&&u>-.005};return on(A)&&on(B)}))return true;
 return[...W.segs].some(k=>{const[m,n]=ends(k),M=W.pts[m],N=W.pts[n];if(!M||!N||k===sk(a,b)||TD.seg(k)||(W.covered&&W.covered.has(k)))return false;const L=dist(M,N);if(L<1)return false;const on=Q=>{const u=((Q[0]-M[0])*(N[0]-M[0])+(Q[1]-M[1])*(N[1]-M[1]))/(L*L),off=Math.abs((N[0]-M[0])*(Q[1]-M[1])-(N[1]-M[1])*(Q[0]-M[0]))/L;return off<1.5&&(inf.has(k)||(u>-.005&&u<1.005))};return on(A)&&on(B)})}
function resolve(){let ch=true;while(ch){ch=false;for(const op of OPS){if(op.t==="carry"&&op.a===op.b&&!W.done.has(op.i)&&W.pts[op.c]){W.pts[op.n]=W.pts[op.c].slice();W.segs.add(sk(op.a,op.n));W.done.add(op.i);ch=true;continue}if(op.t==="line"&&!op.pv&&!W.done.has(op.i)&&(W.segs.has(sk(op.a,op.b))||onDrawn(op.a,op.b))){if(!W.segs.has(sk(op.a,op.b))){W.segs.add(sk(op.a,op.b));(W.covered=W.covered||new Set()).add(sk(op.a,op.b))}W.done.add(op.i);markEq(op);ch=true;continue}if(op.t==="circ"&&!W.done.has(op.i)&&circSat(op)){const o=circ(op.c+">"+op.p);if(cbtot(o)>=340)o.cov.fill(1);o.done=true;W.done.add(op.i);markEq(op);ch=true;continue}
if(W.done.has(op.i)||!auto(op)||!ready(op))continue;const list=tgt(op);if(!list)continue;let all=true;for(const[n,X,cs]of list){if(W.pts[n])continue;if(cs.every(c=>covAt(c,angOf(W.pts[c.c],X)))){W.pts[n]=X;if(op.t==="aext")W.dsegs.add(sk(op.tt,n));else W.flash=n;ch=true;hideC(op)}else all=false}
if(all){W.done.add(op.i);markEq(op);ch=true}}}}
function hideC(op){for(const k of[op.c1,op.c2,op.c]){if(k&&OPS.some(x=>x.t==="circ"&&x.vanish&&x.c+">"+x.p===k)){const c=circ(k);if(c)c.hide=true}}}
/* {mark:{s:[[a,b],[c,d]],a:[[v,p,q],…]}} on a move (1 Dec 2026): when the move is done, those lines (drawn if they are
   not yet) and angles take one colour, as equal. Used by 1.11: CD = CE, FD = FE, angle DCF = angle FCE. */
function markEq(op){const m=op&&op.mark;if(!m||op._mk)return;op._mk=1;const s=(m.s||[]).filter(([a,b])=>W.pts[a]&&W.pts[b]).map(([a,b])=>{const k=sk(a,b);W.segs.add(k);return k});const g=s.length&&W.eq.find(e=>e.s.some(k=>s.includes(k)));if(g){for(const k of s)if(!g.s.includes(k))g.s.push(k);g.a.push(...(m.a||[]))}else W.eq.push({s,a:m.a||[]});W._cp=null}/* joins an existing group that shares a line, so one colour stays one colour */
function finish(op){toGame({step:1});markEq(op);if(op.t!=="stretch")W.sti=null;if(op.midEnd&&!["eqtri","drop","carry","angcopy"].includes(op.t))setTimeout(()=>fxP(op.midEnd),0);W.done.add(op.i);if(op.t==="line"){W.segs.add(sk(op.a,op.b))}if(op.g&&(op.t==="line"||op.t==="place"))W.chosen=op.g;
if(op.t==="ext"){if(op.n){const a=W.pts[op.o],b=W.pts[op.tt],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],sm=op.same&&W.pts[op.same[0]]&&W.pts[op.same[1]]?dist(W.pts[op.same[0]],W.pts[op.same[1]]):0,len=sm||Math.max(50,Math.min(op.len||120,260));W.pts[op.n]=[b[0]+u[0]*len,b[1]+u[1]*len];W.dsegs.add(sk(op.tt,op.n));if(sm)W.eq.push({s:[sk(op.same[0],op.same[1]),sk(op.tt,op.n)],a:[]})}else W.rays.push([op.o,op.tt])}
if(op.t==="rot"){W.rotDone=true;if(op.a!==op.c&&op.d!==op.c){W.fade=true;W.fadeTri=[op.c,op.a,op.d]}if(op.n){const c=W.pts[op.c],b=W.pts[op.b],r=dist(c,b),e=W.pts[op.e],L=dist(c,e);W.pts[op.n]=[c[0]+(e[0]-c[0])/L*r,c[1]+(e[1]-c[1])/L*r];W.pinkSegs.add(sk(op.c,op.n))}else W.pinkSegs.add(sk(op.d,op.e));for(const k of op.pk||[])W.pinkSegs.add(k)}
if(op.t==="wrong"){W.moved=true;wrongInit(op)}
if(op.t==="lay"){W.laid=true;if(op.ns){const r=op.all?op.ns:[op.to[0],...op.ns];r.forEach((x,i)=>W.segs.add(sk(x,r[(i+1)%r.length])));for(const x of op.take||[])W.gone.add(x)}else if(!op.nosegs){W.segs.add(sk(op.to[0],op.n));W.segs.add(sk(op.to[1],op.n))}}
if(op.t==="flip"){W.flip=null;for(const e of op.eq||[])W.eq.push({s:e.s||[],a:e.a||[]});W.flips=(W.flips||0)+1}
if(op.t==="amatch"){W.eq.push({s:[],a:[op.a1,op.a2]});W.am=(W.am||0)+1}
if(op.t==="smatch"){W.smg=null;const a=sk(...op.s1),b=sk(...op.s2),e=W.eq.find(x=>x.s.includes(a)||x.s.includes(b));if(e){for(const k of[a,b])if(!e.s.includes(k))e.s.push(k)}else W.eq.push({s:[a,b],a:[]});W.smn=(W.smn||0)+1}
if(op.t==="lift"){const P2=liftPose(op).pts,ids=op.tri.map(k=>k+"~"+op.i),m={};W.labAs=W.labAs||{};op.tri.forEach((k,j)=>{W.pts[ids[j]]=P2[j];W.labAs[ids[j]]=k;m[k]=ids[j]});ids.forEach((x,j)=>W.segs.add(sk(x,ids[(j+1)%3])));for(const e of W.eq)for(const k of e.s.slice()){const[a,b]=ends(k);if(m[a]&&m[b])e.s.push(sk(m[a],m[b]))}W.liftG=null;W.lifts=(W.lifts||0)+1}
if(op.t==="pretend"){W.moved=true;pretEq(op)}if(op.t==="straighten")W.strs=(W.strs||0)+1;if(op.t==="stretch")W.sts=(W.sts||0)+1;if(op.t==="morph"||op.t==="spin")W.tls=(W.tls||0)+1;if(op.t==="piece")W.pcs=(W.pcs||0)+1;if(op.t==="home")W.homes=(W.homes||0)+1;if(op.t==="string")W.sgs=(W.sgs||0)+1;if(op.t==="hollow")W.hols=(W.hols||0)+1;if(op.t==="gemin")W.gins=(W.gins||0)+1;if(op.t==="wcmp"){W.wc=null;W.wcn=(W.wcn||0)+1}
if(op.t==="rmark"){W.wedges=W.wedges||[];W.wedges.push({v:op.w[0],p:op.w[1],q:op.w[2],col:"r90",r:40});W.rm=(W.rm||0)+1}
if(op.t==="tapang")W.alarm=op.w.slice();
if(op.t==="wmark"){W.wedges=W.wedges||[];W.wedges.push({v:op.w[0],p:op.w[1],q:op.w[2],col:op.col??0,r:op.r||50});W.wm=(W.wm||0)+1}
if(op.t==="tapseg"){W.selSeg=sk(...op.s);W.ts=(W.ts||0)+1}
if(op.t==="spinw"){W.spg=null;W.eq.push({s:[],a:[op.w,op.to]});W.spn=(W.spn||0)+1}
if(op.t==="turn"){W.trg=null;W.turned=(W.turned||0)+1}
if(op.t==="raise"){raiseAt(op,1);W.alarm=null;W.gone.add(op.n);W.raised=true}
if(op.t==="push"){W.pts[op.a]=op.a0.slice();W.pts[op.n]=op.a0.slice();W.pushed=true;W.wedges=null}
if(MAC.includes(op.t)){const m=macT(op);Object.assign(W.pts,m.pts);for(const s of m.segs)W.segs.add(sk(...s));for(const s of m.pink||[])W.pinkSegs.add(sk(...s));for(const s of m.dsegs)W.dsegs.add(sk(...s));W.flash=op.n}
if(op.t==="tri"){W.segs.add(sk(op.a,op.c));W.segs.add(sk(op.b,op.c));for(const k of[op.c1,op.c2]){const c=circ(k);if(c)c.hide=true}}
resolve()}
function complete(){if(!OPS.filter(o=>!o.g).every(o=>W.done.has(o.i)))return false;const gs=[...new Set(OPS.filter(o=>o.g).map(o=>o.g))];return!gs.length||gs.some(g=>OPS.filter(o=>o.g===g).every(o=>W.done.has(o.i)))}
const greyPts=()=>{const s=new Set();if(W.chosen)OPS.filter(o=>o.t==="pt"&&o.g&&o.g!==W.chosen).forEach(o=>s.add(o.n));return s};
function nextOp(){return OPS.find(o=>!W.done.has(o.i)&&!auto(o)&&ready(o))}
/* ---- "suppose" moves and angle wedges ---- */
const HINT=["var(--c2)","#009E73","#56B4E9"],lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function gWedge(V,a1,a2,r,col){let d=m2(a2-a1);if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d}const f=(x,y)=>x.toFixed(1)+" "+y.toFixed(1);return`<path d="M${f(...V)} L${f(V[0]+r*Math.cos(a1),V[1]+r*Math.sin(a1))} A${r} ${r} 0 0 1 ${f(V[0]+r*Math.cos(a1+d),V[1]+r*Math.sin(a1+d))}Z" fill="${col}" fill-opacity=".6" stroke="${col}" stroke-width="2"/>`}
function arcArrow(c,b,th,sc){const r=dist(c,b),a0=angOf(c,b),q=[];for(let i=0;i<=12;i++){const t=a0+th*.8*i/12;q.push([c[0]+r*Math.cos(t),c[1]+r*Math.sin(t)])}return`<polyline points="${q.map(v=>v.map(x=>x.toFixed(1)).join(",")).join(" ")}" class="arrow" style="fill:none;stroke:var(--c2);stroke-width:${5*sc}px;stroke-linecap:round"/>`+arrowSVG(q[9],q[12],sc)}
const MAC=["midp","par","ang","cpy","cut","bis","perp","pgram","apl","sq"];
function sidePick(cd,pk){if(pk&&pk.startsWith("away:")){const X=W.pts[pk.slice(5)];return dist(cd[0],X)>dist(cd[1],X)?0:1}if(pk==="down")return cd[0][1]>cd[1][1]?0:1;if(pk==="right")return cd[0][0]>cd[1][0]?0:1;return cd[0][1]<cd[1][1]?0:1}
function macT(op){const Q=n=>W.pts[n],U=(p,q)=>{const l=dist(p,q)||1;return[(q[0]-p[0])/l,(q[1]-p[1])/l]},mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];
if(op.t==="cpy"){const a=Q(op.a),L=dist(Q(op.b),Q(op.c)),u=rotP(U(Q(op.b),a),[0,0],Math.PI/3),e=[a[0]+u[0]*L,a[1]+u[1]*L];return{pts:{[op.n]:e},segs:[[op.a,op.n]],dsegs:[],pink:[[op.a,op.n],[op.b,op.c]],prev:[[a,e]],tap:mid(a,e)}}
if(op.t==="cut"){const a=Q(op.a),u=U(a,Q(op.b)),L=dist(Q(op.c),Q(op.d)),h=[a[0]+u[0]*L,a[1]+u[1]*L];return{pts:{[op.n]:h},segs:[],dsegs:[],pink:[[op.a,op.n],[op.c,op.d]],prev:[[a,h]],tap:mid(a,h)}}
if(op.t==="bis"){const a=Q(op.a),u=U(a,Q(op.b)),v=U(a,Q(op.c)),w=U([0,0],[u[0]+v[0],u[1]+v[1]]),L=1.2*Math.min(dist(a,Q(op.b)),dist(a,Q(op.c))),f=[a[0]+w[0]*L,a[1]+w[1]*L];return{pts:{[op.n]:f},segs:[[op.a,op.n]],dsegs:[],prev:[[a,f]],tap:mid(a,f)}}
if(op.t==="perp"){const c=Q(op.c),u=U(Q(op.a),Q(op.b)),cd=[[-u[1],u[0]],[u[1],-u[0]]].map(n=>[c[0]+n[0]*150,c[1]+n[1]*150]),pk=op.pick||"up",f=cd[sidePick(cd,pk)];return{pts:{[op.n]:f},segs:[[op.c,op.n]],dsegs:[],prev:[[c,f]],tap:mid(c,f)}}
if(op.t==="sq"){const A=Q(op.a),B=Q(op.b),u=U(A,B),L=dist(A,B),ns=[[-u[1],u[0]],[u[1],-u[0]]],cd=ns.map(n=>[(A[0]+B[0])/2+n[0]*L,(A[1]+B[1])/2+n[1]*L]),n=ns[sidePick(cd,op.pick||"up")],D=[A[0]+n[0]*L,A[1]+n[1]*L],E=[B[0]+n[0]*L,B[1]+n[1]*L];
return{pts:{[op.n]:D,[op.n1]:E},segs:[[op.a,op.n],[op.n,op.n1],[op.n1,op.b]],dsegs:[],prev:[[A,D],[D,E],[E,B]],tap:mid(A,E)}}
if(op.t==="apl"){const A=Q(op.a),B=Q(op.b),T=[op.t1,op.t2,op.t3].map(Q),S=Math.abs((T[1][0]-T[0][0])*(T[2][1]-T[0][1])-(T[1][1]-T[0][1])*(T[2][0]-T[0][0]))/2,th=Math.abs(nrm(angOf(Q(op.d),Q(op.y))-angOf(Q(op.d),Q(op.x)))),u=U(B,A),len=S/(dist(A,B)*Math.sin(th)),cd=[th,-th].map(t=>{const w=rotP(u,[0,0],t);return[B[0]+w[0]*len,B[1]+w[1]*len]}),pk=op.pick||"up";let M;
if(pk.startsWith("away:")){const X=Q(pk.slice(5));M=dist(cd[0],X)>dist(cd[1],X)?cd[0]:cd[1]}else M=pk==="down"?(cd[0][1]>cd[1][1]?cd[0]:cd[1]):(cd[0][1]<cd[1][1]?cd[0]:cd[1]);const L=[A[0]+M[0]-B[0],A[1]+M[1]-B[1]];
return{pts:{[op.n]:L,[op.n1]:M},segs:[[op.b,op.n1],[op.n1,op.n],[op.n,op.a]],dsegs:[],prev:[[B,M],[M,L],[L,A]],tap:mid(B,L)}}
if(op.t==="pgram"){const A=Q(op.a),B=Q(op.b),C=Q(op.c),E=mid(B,C),u=U(B,C),th=Math.abs(nrm(angOf(Q(op.d),Q(op.y))-angOf(Q(op.d),Q(op.x)))),cr=(p,q)=>p[0]*q[1]-p[1]*q[0],side=Math.sign(cr(u,[A[0]-B[0],A[1]-B[1]])),v=rotP(u,[0,0],side*th),t=cr(u,[A[0]-E[0],A[1]-E[1]])/cr(u,v),F=[E[0]+v[0]*t,E[1]+v[1]*t],G=[F[0]+C[0]-E[0],F[1]+C[1]-E[1]];
return{pts:{[op.n]:E,[op.n1]:F,[op.n2]:G},segs:[[op.n,op.n1],[op.n1,op.n2],[op.n2,op.c]],dsegs:[],prev:[[E,F],[F,G],[G,C]],tap:mid(E,G)}}if(op.t==="midp"){const a=Q(op.a),b=Q(op.b),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],q=[-u[1]*22,u[0]*22];return{pts:{[op.n]:m},segs:[],dsegs:[],prev:[[[m[0]-q[0],m[1]-q[1]],[m[0]+q[0],m[1]+q[1]]],[a,b]],tap:m}}
if(op.t==="par"){const a=Q(op.a),b=Q(op.b),c=Q(op.c),L=dist(b,c),u=[(b[0]-c[0])/L,(b[1]-c[1])/L],e=[a[0]+u[0]*150,a[1]+u[1]*150],f=[a[0]-u[0]*200,a[1]-u[1]*200];return{pts:{[op.n]:e,[op.n2]:f},segs:[[op.a,op.n]],dsegs:[[op.a,op.n2]],prev:[[f,e]],tap:[a[0]+u[0]*75,a[1]+u[1]*75]}}
const C=Q(op.c),A=Q(op.a),th=Math.abs(nrm(angOf(C,Q(op.y))-angOf(C,Q(op.x)))),b0=angOf(A,Q(op.b)),R=Math.max(70,dist(C,Q(op.y))*.9),cd=[b0+th,b0-th].map(t=>[A[0]+R*Math.cos(t),A[1]+R*Math.sin(t)]),pk=op.pick||"up";let K;
if(pk==="up")K=cd[0][1]<cd[1][1]?cd[0]:cd[1];else if(pk==="down")K=cd[0][1]>cd[1][1]?cd[0]:cd[1];else if(pk==="right")K=cd[0][0]>cd[1][0]?cd[0]:cd[1];else{const X=Q(pk.slice(5));K=dist(cd[0],X)>dist(cd[1],X)?cd[0]:cd[1]}
return{pts:{[op.n]:K},segs:[[op.a,op.n]],dsegs:[],prev:[[A,K]],tap:[(A[0]+K[0])/2,(A[1]+K[1])/2]}}
async function macAnim(op){if(FAST||op.t!=="cpy")return;const m=macT(op),s0=[W.pts[op.b],W.pts[op.c]],e=[W.pts[op.a],m.pts[op.n]];for(let i=0;i<=20;i++){const t=i/20,k=t*t*(3-2*t);W.anim={line:[lerp(s0[0],e[0],k),lerp(s0[1],e[1],k)],cls:"pink dash"};draw();await sleep(30)}W.anim=null}
function flipRef(op){const F=W.pts[op.a1[1]],G=W.pts[op.a2[1]],m=mid2(F,G),u=[(F[0]-G[0])/dist(F,G),(F[1]-G[1])/dist(F,G)];return q=>{const k=2*((q[0]-m[0])*u[0]+(q[1]-m[1])*u[1]);return[q[0]-k*u[0],q[1]-k*u[1]]}}
const mid2=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function flipImg(src,op,t){const R=flipRef(op);return src.map(n=>{const q=W.pts[n];return lerp(q,R(q),t)})}
function pushAt(d,t){const op=d.op;W.pts[op.a]=lerp(d.Am,op.a0,t);W.pts[op.n]=lerp(d.D0,W.pts[op.a],t)}
function pushT(d,p){const C=W.pts[d.op.c],t0=angOf(C,d.D0),t1=angOf(C,d.Am);return Math.max(0,Math.min(1,nrm(angOf(C,p)-t0)/nrm(t1-t0)))}
/* ---- matching two equal lines: touch an end to an end; it swivels on, and the longer it lies close the harder it pulls ---- */
function smStart(src,tgt,p,col,done){return{mode:"sm",src,tgt,start:p,last:p,P0:W.pts[src[0]].slice(),Q0:W.pts[src[1]].slice(),col,piv:null,k:0,done}}
function smCalc(d,dt){const sc=W.vb[2]/640,p=d.last,T=d.tgt.map(k=>W.pts[k]),o=[p[0]-d.start[0],p[1]-d.start[1]],E=[[d.P0[0]+o[0],d.P0[1]+o[1]],[d.Q0[0]+o[0],d.Q0[1]+o[1]]],L=dist(d.P0,d.Q0);
if(d.piv&&(dist(T[d.piv[1]],p)<Math.min(.3*d.r0,30*sc)||dist(T[d.piv[1]],p)>d.r0+120*sc)){d.piv=null;d.k=0;d.a=undefined;d.near=false}
if(!d.piv)for(const gi of[0,1])for(const ti of[0,1])if(!d.piv&&dist(E[gi],T[ti])<28*sc){d.piv=[gi,ti];d.r0=dist(E[gi],p);d.aoff=nrm(angOf(E[gi],E[1-gi])-angOf(E[gi],p))}
if(!d.piv){d.g=E;d.k=0;return}
const[gi,ti]=d.piv,V=T[ti],tg=angOf(V,T[1-ti]);let a=dist(V,p)>14*sc?angOf(V,p)+d.aoff:(d.a!==undefined?d.a:angOf(E[gi],E[1-gi]));const df=nrm(tg-a);
d.k=Math.abs(df)<.55?Math.min(1,d.k+dt/650):Math.max(0,d.k-dt/250);const e=d.k*d.k*(3-2*d.k);a+=df*e;d.a=a;
const O=[V[0]+L*Math.cos(a),V[1]+L*Math.sin(a)];d.g=gi===0?[V,O]:[O,V];d.near=Math.abs(nrm(tg-a))<.3;if(d.k>=1)d.ok=true}
function smLoop(d){if(d.raf)return;d.raf=true;let t0=performance.now();const f=now=>{if(W.drag!==d)return;smCalc(d,Math.min(60,now-t0));t0=now;draw();paintNow();if(d.ok)return smEnd(d,true);requestAnimationFrame(f)};requestAnimationFrame(f)}
async function smEnd(d,ok){W.drag=null;if(ok){const T=d.tgt.map(k=>W.pts[k]),g=d.g||[d.P0,d.Q0],sw=d.piv?(d.piv[0]!==d.piv[1]):dist(g[0],T[1])<dist(g[0],T[0]),F=sw?[T[1],T[0]]:T;W.busy=true;for(let i=1;i<=8;i++){d.g=[lerp(g[0],F[0],i/8),lerp(g[1],F[1],i/8)];W.smg=d;draw();await sleep(FAST?0:20)}W.busy=false;W.smg=null;d.done()}else{W.smg=null;say("Touch one end of it to an end of the matching line, then swing it on.")}draw()}
function smSVG(sc){const d=W.smg;if(!d||!d.g)return"";const[a,b]=d.g;let h=`<line class="seg" style="stroke:${PAL[d.col%10]};stroke-width:${8*sc};stroke-dasharray:${12*sc} ${6*sc};opacity:.85" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;if(d.piv){const V=W.pts[d.tgt[d.piv[1]]];h+=`<circle cx="${V[0]}" cy="${V[1]}" r="${(10+8*d.k)*sc}" fill="${PAL[d.col%10]}" opacity="${.25+.4*d.k}"/>`}return h}
/* ---- lifting a triangle out of the figure: it stands upright, with its letters ---- */
function liftPose(op){const q=op.tri.map(k=>W.pts[k]),c=[(q[0][0]+q[1][0]+q[2][0])/3,(q[0][1]+q[1][1]+q[2][1])/3];let th=-angOf(q[1],q[2]),r=q.map(v=>rotP(v,c,th));if(r[0][1]>(r[1][1]+r[2][1])/2){th+=Math.PI;r=q.map(v=>rotP(v,c,th))}const top=Math.max(...Object.keys(W.pts).filter(k=>!k.includes("~")&&k!=="cur").map(k=>W.pts[k][1]))+60,my=Math.min(...r.map(v=>v[1])),o=[op.at[0]-c[0],top-my];return{th,c,pts:r.map(v=>[v[0]+o[0],v[1]+o[1]])}}
function liftImg(op,off,t){const q=op.tri.map(k=>W.pts[k]),L=liftPose(op),o0=off,R0=rotP(q[0],L.c,L.th),o1=[L.pts[0][0]-R0[0],L.pts[0][1]-R0[1]],o=lerp(o0,o1,t),c=[L.c[0]+o[0],L.c[1]+o[1]];return q.map(v=>rotP([v[0]+o[0],v[1]+o[1]],c,L.th*t))}
async function liftAnim(op,off,auto_){W.busy=true;for(let i=1;i<=22;i++){const t=i/22;W.liftG=liftImg(op,off,t*t*(3-2*t));if(W.cursor)setCursor(W.liftG.reduce((m,q)=>[m[0]+q[0]/3,m[1]+q[1]/3],[0,0]));draw();await sleep(FAST?0:28)}if(auto_){finish(op);if(!FAST)fit();return}W.busy=false;finish(op);if(!FAST)fit();say("");update();check()}
/* ---- comparing angles: pull one set of pieces out, then lay the other set on top ---- */
function wcIn(p,grp,off,sc){return grp.some(([v,a,b])=>{const V=[W.pts[v][0]+off[0],W.pts[v][1]+off[1]];if(dist(p,V)>95*sc||dist(p,V)<6*sc)return false;let a1=angOf(V,[W.pts[a][0]+off[0],W.pts[a][1]+off[1]]),a2=angOf(V,[W.pts[b][0]+off[0],W.pts[b][1]+off[1]]),d=m2(a2-a1);if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d}return m2(angOf(V,p)-a1)<=d+.08})}
function wcSVG(op,sc){const S=W.wc||{st:0,oa:[0,0],ob:[0,0]},r=64*sc,col=i=>softC(PAL[(4+i)%10]);let h="";const wd=(w,o,c,fo,dash)=>{const V=[W.pts[w[0]][0]+o[0],W.pts[w[0]][1]+o[1]];let a1=angOf(W.pts[w[0]],W.pts[w[1]]),a2=angOf(W.pts[w[0]],W.pts[w[2]]),d=m2(a2-a1);if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d}const f=(x,y)=>x.toFixed(1)+" "+y.toFixed(1);return`<path d="M${f(...V)} L${f(V[0]+r*Math.cos(a1),V[1]+r*Math.sin(a1))} A${r} ${r} 0 0 1 ${f(V[0]+r*Math.cos(a1+d),V[1]+r*Math.sin(a1+d))}Z" fill="${c}" fill-opacity="${fo}" stroke="${dash?"var(--ink)":c}" stroke-width="${(dash?3:2)*sc}" ${dash?`stroke-dasharray="${8*sc} ${5*sc}"`:""}/>`};
if(S.st>=1||W.drag&&W.drag.mode==="wc"&&W.drag.g==="a")op.ga.forEach((w,i)=>h+=wd(w,S.oa,col(i),.6));
if(W.drag&&W.drag.mode==="wc"&&W.drag.g==="b"||S.snap)op.gb.forEach(w=>h+=wd(w,S.ob,"var(--card)",0,1));return h}
async function wcAnim(op,key,from,to){for(let i=1;i<=14;i++){W.wc[key]=lerp(from,to,i/14);if(W.cursor)setCursor([W.pts[op[key==="oa"?"ga":"gb"][0][0]][0]+W.wc[key][0],W.pts[op[key==="oa"?"ga":"gb"][0][0]][1]+W.wc[key][1]]);draw();await sleep(FAST?0:28)}}
/* ---- 1.14: swing the straight line up onto BD ---- */
function raiseAt(op,t){const B=W.pts[op.c];if(!W.raise0){W.raise0={};for(const k of[op.n,...op.also])W.raise0[k]=W.pts[k].slice()}const th=nrm(angOf(B,W.pts[op.to])-angOf(B,W.raise0[op.n]))*t;for(const k of[op.n,...op.also])W.pts[k]=rotP(W.raise0[k],B,th)}
function angHit(p,w,R,sc){const V=W.pts[w[0]];if(dist(p,V)>R*sc||dist(p,V)<4*sc)return false;let a1=angOf(V,W.pts[w[1]]),a2=angOf(V,W.pts[w[2]]),d=m2(a2-a1);if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d}return m2(angOf(V,p)-a1)<=d}
function amG(src){const V=W.pts[src[0]];return{V:V.slice(),a1:angOf(V,W.pts[src[1]]),a2:angOf(V,W.pts[src[2]])}}
async function amSnap(d){const T=W.pts[d.tgt[0]],b1=angOf(T,W.pts[d.tgt[1]]),b2=angOf(T,W.pts[d.tgt[2]]),g=W.amg,V0=g.V,x1=g.a1,x2=g.a2;for(let i=1;i<=12;i++){const t=i/12;W.amg={V:lerp(V0,T,t),a1:x1+nrm(b1-x1)*t,a2:x2+nrm(b2-x2)*t};draw();await sleep(FAST?0:25)}W.amg=null}
function macHit(o,p,sc){const m=macT(o);return dist(p,m.tap)<30*sc||m.prev.some(([a,b])=>distSeg(p,a,b)<20*sc)}
function wrongInit(op){if(op.rods&&!W.pret)W.pret={n:op.n,rods:op.rods,path:op.path,also:op.also,s:0};if(!W.pts[op.n])W.pts[op.n]=op.path(W,0);if(W.wrongSet)return;W.wrongSet=true;for(const k of op.segs||[])W.segs.add(k);for(const e of op.eq||[])W.eq.push({s:e.s||[],a:e.a||[]})}
function wrongAt(op,s){(W.wrongS=W.wrongS||{})[op.n]=s;W.pts[op.n]=op.path(W,s);if(op.also)for(const k in op.also)W.pts[k]=op.also[k](W,s);if(W.pret&&W.pret.n===op.n)W.pret.s=s}
function wrongS(op,p){let b=0,bd=1e9;for(let i=0;i<=80;i++){const q=op.path(W,i/80),d=dist(q,p);if(d<bd){bd=d;b=i/80}}return b}
const TAU=2*Math.PI,m2=a=>((a%TAU)+TAU)%TAU;
function wedgeSVG(w,sc){const V0=W.pts[w.v];if(!V0||!W.pts[w.p]||!W.pts[w.q])return"";const o=w.off||[0,0],V=[V0[0]+o[0],V0[1]+o[1]],rt=w.rot||0;let a1=angOf(V0,W.pts[w.p])+rt,a2=angOf(V0,W.pts[w.q])+rt,d=m2(a2-a1);
if(w.via){if(m2(angOf(V0,W.pts[w.via])+rt-a1)>d){[a1,a2]=[a2,a1];d=TAU-d}}else if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d}
const r=(w.r||56)*sc,col=(W._cp&&W._cp.wed.get(String(w.col)))||(typeof w.col==="number"?PAL[w.col]:w.col),f=(x,y)=>x.toFixed(1)+" "+y.toFixed(1);
return`<path d="M${f(...V)} L${f(V[0]+r*Math.cos(a1),V[1]+r*Math.sin(a1))} A${r} ${r} 0 ${d>Math.PI?1:0} 1 ${f(V[0]+r*Math.cos(a1+d),V[1]+r*Math.sin(a1+d))}Z" fill="${col}" fill-opacity=".5" stroke="${col}" stroke-width="${2.5*sc}"/>`}
function arrowSVG(b,e,sc){const L=dist(b,e);if(L<1)return"";const u=[(e[0]-b[0])/L,(e[1]-b[1])/L],q=[-u[1],u[0]],t=[e[0]-u[0]*18*sc,e[1]-u[1]*18*sc],f=(x,y)=>`${x.toFixed(1)} ${y.toFixed(1)}`;
return`<path class="arrow" d="M${f(b[0]+q[0]*4*sc,b[1]+q[1]*4*sc)} L${f(t[0]+q[0]*4*sc,t[1]+q[1]*4*sc)} L${f(t[0]+q[0]*13*sc,t[1]+q[1]*13*sc)} L${f(...e)} L${f(t[0]-q[0]*13*sc,t[1]-q[1]*13*sc)} L${f(t[0]-q[0]*4*sc,t[1]-q[1]*4*sc)} L${f(b[0]-q[0]*4*sc,b[1]-q[1]*4*sc)}Z"/>`}
function layImg(op,off,th){const a=W.pts[op.tri[0]],c=W.pts[op.to[0]];return op.tri.map(n=>{const q=[W.pts[n][0]+off[0],W.pts[n][1]+off[1]];return th?rotP(q,c,th):q})}
async function layAnim(op,off0){const own=!W.busy;W.busy=true;const a=W.pts[op.tri[0]],c=W.pts[op.to[0]],tg=[c[0]-a[0],c[1]-a[1]],th=nrm((op.dirv?Math.atan2(op.dirv[1],op.dirv[0]):op.dir?angOf(W.pts[op.dir[0]],W.pts[op.dir[1]]):angOf(c,W.pts[op.to[1]]))-angOf(a,W.pts[op.tri[1]]));
for(let i=1;i<=12;i++){const k=i/12,o=[off0[0]+(tg[0]-off0[0])*k,off0[1]+(tg[1]-off0[1])*k];W.ghost=layImg(op,o,0);if(W.cursor)setCursor(W.ghost.reduce((m,q)=>[m[0]+q[0]/3,m[1]+q[1]/3],[0,0]));draw();await sleep(30)}
for(let i=1;i<=20;i++){W.ghost=layImg(op,tg,th*i/20);draw();await sleep(30)}
if(op.ns)op.ns.forEach((m,i)=>W.pts[m]=W.ghost[i+(op.all?0:1)]);else W.pts[op.n]=W.ghost[2];W.flash=op.n;await sleep(400);W.ghost=null;finish(op);if(own){W.busy=false;W.flash=null;update();check()}}
const kept=id=>!W.keep||W.keep.includes(id),keptSeg=k=>{if(!W.keep)return true;const[a,b]=ends(k);return W.keep.includes(a)&&W.keep.includes(b)};
/* ---- drawing ---- */
function labLayout(ids,segs,dirsOf,sc){const out={},boxes=[],R0=13*sc,hh=10*sc;
for(const id of ids){const p=W.pts[id],dirs=dirsOf(id),w=(11*id.length+2)*sc/2;let best=null,bs=-1e9;
for(let k=0;k<16;k++){const th=-Math.PI/4+k*Math.PI/8,c=Math.cos(th),s=Math.sin(th),R=R0+w*Math.abs(c)+hh*Math.abs(s),cx=p[0]+R*c,cy=p[1]+R*s;
let gap=Math.PI;for(const d of dirs){const x=Math.abs(nrm(th-d));if(x<gap)gap=x}let sc_=Math.min(gap,Math.PI/2)*2-.3*s+(k===0?.05:0);
for(const b of boxes)if(Math.abs(cx-b[0])<w+b[2]+2*sc&&Math.abs(cy-b[1])<2*hh)sc_-=4;
for(const q in W.pts){if(q===id||q==="cur"||!kept(q))continue;const o=W.pts[q];if(Math.abs(o[0]-cx)<w+7*sc&&Math.abs(o[1]-cy)<hh+7*sc)sc_-=3}
for(const[a,b]of segs){const A=W.pts[a]||a,B=W.pts[b]||b;if(a===id||b===id)continue;if(distSeg([cx,cy],A,B)<hh)sc_-=1.5}
if(sc_>bs){bs=sc_;best=[cx,cy+6*sc,w]}}boxes.push([best[0],best[1]-6*sc,best[2]]);out[id]=best}return out}
function incident(id,segs){const p=W.pts[id],d=[];for(const[a,b,both]of segs){const A=W.pts[a]||a,B=W.pts[b]||b;if(a===id){d.push(angOf(p,B));if(both)d.push(angOf(B,p))}else if(b===id){d.push(angOf(p,A));if(both)d.push(angOf(A,p))}else if(Array.isArray(A)&&Array.isArray(B)&&distSeg(p,A,B)<1.5&&dist(p,A)>2&&dist(p,B)>2){d.push(angOf(p,A),angOf(p,B))}}
for(const c of W.circs||[]){if(W.keep||c.hide||!c.cov.some(v=>v))continue;const o=W.pts[c.c];if(o&&Math.abs(dist(o,p)-c.r)<2){const t=angOf(o,p);d.push(t+Math.PI/2,t-Math.PI/2)}}
for(const e of W.eq||[])for(const[v,a,b]of e.a||[]){if(v===id&&W.pts[a]&&W.pts[b]){const x=angOf(p,W.pts[a]),y=angOf(p,W.pts[b]),m=m2(y-x);d.push(x,y,m<Math.PI?x+m/2:x+m/2+Math.PI)}}
for(const w of W.wedges||[]){if(w.v===id&&W.pts[w.p]&&W.pts[w.q]&&!w.off){const a=angOf(p,W.pts[w.p]),b=angOf(p,W.pts[w.q]);let m=m2(b-a);const mid=m<Math.PI?a+m/2:a+m/2+Math.PI;d.push(mid,a,b)}}return d}
function visSegs(){const L=[];const add=(k,both)=>{if(!keptSeg(k))return;const[a,b]=ends(k);if(W.pts[a]&&W.pts[b])L.push([a,b,both])};
for(const k of W.segs)add(k,(P.infLines||[]).includes(k));for(const k of W.dsegs)add(k);for(const k of W.pinkSegs)add(k);
if(!W.keep)for(const[o,t]of W.rays){const a=W.pts[o],b=W.pts[t],l=dist(a,b);L.push([t,[b[0]+(b[0]-a[0])/l*600,b[1]+(b[1]-a[1])/l*600]])}return L}
function arcD(c){const o=W.pts[c.c];let d="",pr=false;for(let k=0;k<360;k++){if(c.cov[k]){const a=k*Math.PI/180;d+=(pr?"L":"M")+(o[0]+c.r*Math.cos(a)).toFixed(1)+" "+(o[1]+c.r*Math.sin(a)).toFixed(1);pr=true}else pr=false}return d}
function refsOf(o){const r=[];for(const k in o){if(["t","u","i","g","lab","pick"].includes(k))continue;const v=o[k];const add=s=>{if(typeof s==="string")s.split(/[>|]/).forEach(x=>r.push(x))};if(Array.isArray(v))v.forEach(add);else add(v)}return r}
function tidy(){const T=new Set(),TH=new Set();if(!P||P.kind!=="play"||!W)return{T,TH,seg:()=>false};/* a finished earlier proposition is tidied away, unless it says {keep:1}: then its lines stay until the whole proof is done */
 P.ops.forEach((o,i)=>{if(o[0]==="use"&&OPS.some(x=>x.u===i)&&OPS.filter(x=>x.u===i).every(x=>W.done.has(x.i))&&!(o[5]&&o[5].keep&&!OPS.every(x=>W.done.has(x.i))))T.add(i)});
if(T.size){const live=new Set();for(const o of OPS)if(!T.has(o.u))refsOf(o).forEach(x=>live.add(x));for(const h of HELP)if(!live.has(h))TH.add(h)}for(const g of W.gone||[])TH.add(g);for(const a of OPS)if(a.t==="aext"&&!OPS.some(o=>o!==a&&!MAC.includes(o.t)&&refsOf(o).includes(a.n)))TH.add(a.n);
const hs=new Set(P.hideSegs||[]);return{T,TH,seg:k=>{if(hs.has(k)&&!W.keep)return true;const[a,b]=ends(k);return TH.has(a)||TH.has(b)},circ:c=>{const o=OPS.find(x=>x.t==="circ"&&x.c===c.c&&x.p===c.p);return !!o&&T.has(o.u)}}}
const hc=(t,k)=>W.hl&&W.hl[t]&&W.hl[t].includes(k)?W.hl.cls:"";
const SIDEC=["h1","h2","g"];
const pmAll=()=>!P.pre||(W.pm.AC&&W.pm.AB&&W.pm.A),PMP={AC:[["A","C"],["D","F"]],AB:[["A","B"],["D","E"]]},pmNext=()=>!W.pm.AC?"AC":!W.pm.AB?"AB":!W.pm.A?"A":null;
function pmHints(sc){let h="";const g=W.pmg;if(g){if(g.t==="s")h+=`<line class="seg" style="stroke:${PAL[g.k==="AC"?1:0]};stroke-width:7;stroke-dasharray:10 6" x1="${g.P[0]}" y1="${g.P[1]}" x2="${g.Q[0]}" y2="${g.Q[1]}"/>`;else h+=gWedge(g.V,g.a1,g.a2,46*sc,softC(PAL[3]));return h}
const n=pmNext();if(!n||W.drag)return h;if(n==="A"){for(const t of[["A","B","C"],["D","E","F"]]){const q=amG(t);h+=gWedge(q.V,q.a1,q.a2,46*sc,softC(PAL[3]))+`<circle class="pulse" cx="${q.V[0]}" cy="${q.V[1]}" r="10"/>`}}else for(const[a,b]of PMP[n]){const A=W.pts[a],B=W.pts[b];h+=`<line class="seg flash" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`}return h}
function pmDown(e,p){const sc=W.vb[2]/640,n=pmNext();svg.setPointerCapture(e.pointerId);
if(n==="A"){for(const[s,t]of[[["A","B","C"],["D","E","F"]],[["D","E","F"],["A","B","C"]]])if(dist(p,W.pts[s[0]])<50*sc){W.pmg={t:"a",...amG(s)};W.drag={mode:"pm",k:"A",src:s,tgt:t,start:p,V0:W.pmg.V.slice()};draw();return}say("Drag the shaded angle at A onto the angle at D.");return}
for(const[i,j]of[[0,1],[1,0]]){const[a,b]=PMP[n][i];if(distSeg(p,W.pts[a],W.pts[b])<18*sc){W.drag=W.smg=smStart([a,b],PMP[n][j],p,n==="AC"?1:0,()=>{W.pm[n]=true;fx("Equal sides");say(pmAll()?"BC and EF appear. Now drag one triangle onto the other.":"");draw()});draw();return}}
say(n==="AC"?"Start with the flashing side AC (or DF).":"Now the flashing side AB (or DE).")}
function pmMove(p){const d=W.drag,o=[p[0]-d.start[0],p[1]-d.start[1]],g=W.pmg;if(g.t==="s"){g.P=[W.pts[d.src[0]][0]+o[0],W.pts[d.src[0]][1]+o[1]];g.Q=[W.pts[d.src[1]][0]+o[0],W.pts[d.src[1]][1]+o[1]]}else g.V=[d.V0[0]+o[0],d.V0[1]+o[1]];draw()}
async function pmUp(p){const d=W.drag,sc=W.vb[2]/640,g=W.pmg;W.drag=null;let ok=false;W.busy=true;
if(g.t==="s"){const T=d.tgt.map(k=>W.pts[k]);ok=dist(mid2(g.P,g.Q),mid2(T[0],T[1]))<60*sc;if(ok){const P0=g.P,Q0=g.Q;for(let i=1;i<=10;i++){g.P=lerp(P0,T[0],i/10);g.Q=lerp(Q0,T[1],i/10);draw();await sleep(FAST?0:25)}}}
else{const T=W.pts[d.tgt[0]];ok=dist(g.V,T)<60*sc;if(ok){const b1=angOf(T,W.pts[d.tgt[1]]),b2=angOf(T,W.pts[d.tgt[2]]),V0=g.V,x1=g.a1,x2=g.a2;for(let i=1;i<=12;i++){const t=i/12;g.V=lerp(V0,T,t);g.a1=x1+nrm(b1-x1)*t;g.a2=x2+nrm(b2-x2)*t;draw();await sleep(FAST?0:25)}}}
W.pmg=null;W.busy=false;if(ok){W.pm[d.k]=true;fx(d.k==="A"?"Equal angles":"Equal sides");say(pmAll()?"BC and EF appear. Now drag one triangle onto the other.":"")}else say(g.t==="s"?"Drop it on the side of the same length.":"Drop it on the angle in the other triangle.");draw()}
function pmSty(k){if(!P.pre)return"";const s=(c,d)=>`style="stroke:${c};stroke-width:6;stroke-dasharray:${d}"`;if((k==="AB"||k==="DE")&&W.pm.AB)return s(PAL[0],"");if((k==="AC"||k==="DF")&&W.pm.AC)return s(PAL[1],"10 6");if((k==="BC"||k==="EF")&&W.sl.matched)return s(PAL[3],"3 6");return""}
function drawSlide(){let h="";const sc=W.vb[2]/640,M=P.match;const colOf=(k)=>{const a=M.sides.findIndex(s=>s[0]===k||s[1]===k);return a>=0?SIDEC[a]:(W.sl.matched&&M.after&&M.after.some(s=>s[0]===k||s[1]===k)?"g":"gr2")};
for(const[tri,nm]of[["ABC","A"],["DEF","D"]]){const p=tri.split("").map(k=>W.pts[k]);h+=`<polygon points="${p.join(" ")}" fill="var(--c1)" opacity="${tri==="ABC"?.07:.12}"/>`;for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],k=sk(a,b),A=W.pts[a],B=W.pts[b];if(P.pre&&!pmAll()&&(k==="BC"||k==="EF"))continue;h+=`<line class="seg ${P.pre?"":colOf(k)}" ${pmSty(k)} x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`}}
for(const[v,p,q]of M.angles){for(const[V,a,b]of[[v,"B","C"],[p,"E","F"]]){const Vp=W.pts[V],a1=angOf(Vp,W.pts[a]),a2=angOf(Vp,W.pts[b]),r=30*sc,sw=((a2-a1+6.2832)%6.2832)<3.1416?1:0;h+=`<path class="angarc" style="stroke:${softC(PAL[P.angCol||2])};${P.pre&&!W.pm.A?"display:none":""}" d="M${Vp[0]+r*Math.cos(a1)} ${Vp[1]+r*Math.sin(a1)} A${r} ${r} 0 0 ${sw} ${Vp[0]+r*Math.cos(a2)} ${Vp[1]+r*Math.sin(a2)}"/>`}}
if(P.pre)h+=pmHints(sc)+smSVG(sc);if(W.sl.pivot&&!W.sl.aligned){const p=W.pts[W.sl.pivot];h+=`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="10"/>`}
const TS=[["A","B"],["B","C"],["C","A"],["D","E"],["E","F"],["F","D"]],LQ=labLayout(Object.keys(W.pts),TS,id=>incident(id,TS),sc);for(const id in W.pts){const p=W.pts[id];h+=`<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="${9*sc}"/><text class="lab" style="font-size:${18*sc}px" text-anchor="middle" x="${LQ[id][0].toFixed(1)}" y="${LQ[id][1].toFixed(1)}">${id}</text>`}
if(W.cursor)h+=`<text class="cursor" style="font-size:${30*sc}px" x="${W.cursor[0]-8*sc}" y="${W.cursor[1]+22*sc}">☝️</text>`;
if(W.cap)h+=`<text class="tag" style="font-size:${20*sc}px" x="${W.vb[0]+W.vb[2]/2}" y="${W.vb[1]+W.vb[3]-10*sc}" text-anchor="middle">${W.cap}</text>`;return h}
/* draw(): the words update now; the figure is rebuilt once, on the next frame, however many moves arrive before it */
/* Hints live on their own layers (1 Dec 2026). The figure (svg#s) holds only still things and is repainted only when
   its picture changes. Pulsing rings are small pre-made rings that the phone's graphics chip scales and fades; blinking
   lines and angles, arrows and shaded zones sit in three thin layers that blink as a whole. So a phone no longer repaints
   the whole figure 60 times a second just to make the hints glow, and the hints keep their rhythm between moves. */
const HL=(()=>{const st=$("stage")||svg.parentNode,mk=(cls,tag)=>{const e=document.createElementNS("http://www.w3.org/2000/svg","svg");e.setAttribute("class","hint "+cls);e.setAttribute("aria-hidden","true");e.setAttribute("preserveAspectRatio","xMidYMid meet");svg.after(e);return e};
 const zn=mk("hzn"),fl=mk("hfl"),ar=mk("har"),pd=document.createElement("div");pd.className="hint hpu";pd.setAttribute("aria-hidden","true");ar.after(pd);
 const dg=mk("hdg");return{zn,fl,ar,dg,pd,last:{},rings:[]}})();
/* the drag layer (1 Dec 2026): while a finger drags a line out of a point or a triangle to lay on another, only that
   moving piece changes, so it is drawn on its own small SVG (HL.dg) and a move just updates its few attributes. The
   rest of the figure is built once when the drag starts and again when something else changes (it reaches its end). */
function dragKind(){const D=W&&W.drag;if(!D||W.anim)return"";if(D.mode==="line"&&D.line)return"line";if(D.mode==="lay"&&W.ghost)return"lay";return""}
function dragPaint(){const k=dragKind(),el=HL.dg;if(!k){if(el.firstChild){el.textContent="";HL.dgk=""}return}const sc=W.vb[2]/640,D=W.drag;
 if(HL.dgk!==k){HL.dgk=k;el.innerHTML=k==="line"?`<line class="seg dot"/>`:`<polygon fill="var(--c2)" fill-opacity=".28" stroke="var(--c2)"/>`}const e=el.firstChild;
 if(k==="line"){const[a,b]=D.line,p=W.pts[a]||a,q=W.pts[b]||b;e.setAttribute("x1",p[0]);e.setAttribute("y1",p[1]);e.setAttribute("x2",q[0]);e.setAttribute("y2",q[1])}
 else{e.setAttribute("points",W.ghost.map(q=>q.join(",")).join(" "));e.setAttribute("stroke-width",3*sc);e.setAttribute("stroke-dasharray",`${8*sc} ${5*sc}`)}}
const HINT_RE=/<(circle|line|path|polygon|polyline)\b[^>]*?\bclass="([^"]*)"[^>]*?\/>/g;
function splitHints(h){const g={zn:"",fl:"",ar:"",pu:[]};const rest=h.replace(HINT_RE,(m,tag,cls)=>{const c=" "+cls+" ";
 if(c.includes(" pulse ")){const cx=+(/\bcx="([^"]+)"/.exec(m)||[])[1],cy=+(/\bcy="([^"]+)"/.exec(m)||[])[1],col=(/stroke:([^;"]+)/.exec(m)||[])[1]||"";g.pu.push([cx,cy,col]);return""}
 if(c.includes(" zone ")){g.zn+=m;return""}if(c.includes(" flash ")||c.includes(" alarm ")){g.fl+=m;return""}if(c.includes(" arrow ")){g.ar+=m;return""}return m});return[rest,g]}
function setHTML(el,k,v){if(HL.last[k]!==v){HL.last[k]=v;el.innerHTML=v}}
function placeRings(){const v=W&&W.vb;if(!v)return;for(const[e,cx,cy]of HL.rings){e.style.left=((cx-v[0])/v[2]*100)+"%";e.style.top=((cy-v[1])/v[3]*100)+"%";e.style.width=(60/v[2]*100)+"%"}}
function setRings(list){const k=JSON.stringify(list);if(HL.last.pu===k)return placeRings();HL.last.pu=k;HL.pd.textContent="";HL.rings=list.map(([cx,cy,col])=>{const e=document.createElement("i");if(col)e.style.setProperty("--pc",col);HL.pd.appendChild(e);return[e,cx,cy]});placeRings()}
function syncVB(){const vb=svg.getAttribute("viewBox");for(const e of[HL.zn,HL.fl,HL.ar,HL.dg])if(e.getAttribute("viewBox")!==vb)e.setAttribute("viewBox",vb);placeRings()}
let _pq=0;function paintNow(){if(_pq)cancelAnimationFrame(_pq);_pq=0;if(dead||!P||!W||P.kind==="read")return;const[h,g]=splitHints(P.kind==="slide"?drawSlide():figSvg());
 setHTML(svg,"fig",h);setHTML(HL.zn,"zn",g.zn);setHTML(HL.fl,"fl",g.fl);setHTML(HL.ar,"ar",g.ar);syncVB();setRings(g.pu);dragPaint()}
function paintLater(){if(FAST||typeof requestAnimationFrame==="undefined")return paintNow();if(!_pq)_pq=requestAnimationFrame(paintNow)}
function draw(){if(dead)return;paintLater();if(!EMBED)renderSteps();if(P.kind==="slide"){setTxt("prg",W.won?"Done! Tap the figure to start again.":P.pre&&!pmAll()?{AC:"Next: drag side AC onto DF (or DF onto AC)",AB:"Next: drag side DE onto AB (or AB onto DE)",A:"Next: drag the angle at A onto the angle at D"}[pmNext()]:W.sl.pivot?"Now swing the triangle round the glowing corner.":"Drag one triangle over the other.");return}progress()}
function figSvg(){let h="";const hide=(W.hl&&W.hl.hide)||[],gp=greyPts(),sc=W.vb[2]/640,D=W.drag,pivoting=D&&D.mode==="comp"&&!D.op,TD=tidy();W._cp=colorPlan();
for(const c of W.circs){const k=c.c+">"+c.p;if(W.keep||(c.hide&&!hc("c",k))||(TD.circ(c)&&!hc("c",k)))continue;h+=`<path class="arc ${hc("c",k)}" d="${arcD(c)}"/>`}
for(const[o,t]of W.rays){if(W.keep)break;if(TD.TH.has(o)||TD.TH.has(t))continue;const a=W.pts[o],b=W.pts[t],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];h+=`<line class="seg ray ${hc("r",o+">"+t)}" x1="${b[0]}" y1="${b[1]}" x2="${b[0]+u[0]*3000}" y2="${b[1]+u[1]*3000}"/>`}
if(W.flashTri){const[a,b,c]=W.flashTri.map(n=>W.pts[n]);h+=`<polygon points="${a} ${b} ${c}" fill="var(--c2)" opacity=".25"/>`}
if(W.fadeTri&&!W.fadeTri.some(n=>TD.TH.has(n))){const[a,b,c]=W.fadeTri.map(n=>W.pts[n]);h+=`<polygon points="${a} ${b} ${c}" fill="var(--c1)" opacity=".18"/>`}if(W.tris)for(const[a,b,c,cl]of W.tris){h+=`<polygon points="${[a,b,c].map(n=>W.pts[n]).join(" ")}" fill="${W._cp.tri||cl}" opacity=".25"/>`}if(W.polys)for(const[ns,c]of W.polys){const q=ns.map(n=>W.pts[n]);if(!q.every(Boolean))continue;const pts=q.map(v=>v[0].toFixed(1)+","+v[1].toFixed(1)).join(" ");h+=c<0?`<polygon points="${pts}" fill="var(--card)" stroke="var(--c2)" stroke-width="${3*sc}" stroke-dasharray="${8*sc} ${5*sc}"/>`:`<polygon points="${pts}" fill="${W._cp.poly.get(c)||PAL[c]}" fill-opacity=".3" stroke="${W._cp.poly.get(c)||PAL[c]}" stroke-opacity=".7" stroke-width="${2.5*sc}"/>`}
if(W.flip)h+=`<polygon points="${W.flip.map(q=>q.join(",")).join(" ")}" fill="${W._cp.tri||"var(--c2)"}" opacity=".35" stroke="${W._cp.tri||"var(--c2)"}" stroke-width="3"/>`;for(const k of W.dsegs){if(!keptSeg(k)||TD.seg(k))continue;const[ka,kb]=ends(k),a=W.pts[ka],b=W.pts[kb];if(a&&b)h+=`<line class="seg dot" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}
if(P.zone&&!W.busy){const z=OPS.find(o=>o.t==="place"&&o.free&&!W.done.has(o.i));if(z){const a=W.pts[z.line[0]],b=W.pts[z.line[1]],u=[b[0]-a[0],b[1]-a[1]],L=Math.hypot(...u),n=[-u[1]/L,u[0]/L],s=Math.sign((W.pts[z.away][0]-a[0])*n[0]+(W.pts[z.away][1]-a[1])*n[1])*-1,K=5000,pts=[[a[0]-u[0]/L*K,a[1]-u[1]/L*K],[a[0]+u[0]/L*K,a[1]+u[1]/L*K],[a[0]+u[0]/L*K+n[0]*s*K,a[1]+u[1]/L*K+n[1]*s*K],[a[0]-u[0]/L*K+n[0]*s*K,a[1]-u[1]/L*K+n[1]*s*K]];h+=`<polygon class="zone" points="${pts.join(" ")}"/>`}}
if(W.ghost&&dragKind()!=="lay")h+=`<polygon points="${W.ghost.map(q=>q.join(",")).join(" ")}" fill="var(--c2)" fill-opacity=".28" stroke="var(--c2)" stroke-width="${3*sc}" stroke-dasharray="${8*sc} ${5*sc}"/>`;
if(W.wedges)for(const w of W.wedges)h+=wedgeSVG(w,sc);h+=midLayer(sc)+tileLayer(sc)+pieceLayer(sc)+strLayer(sc)+gemLayer(sc)+pretLayer(sc)+stretchSVG(sc);if(W.amg)h+=gWedge(W.amg.V,W.amg.a1,W.amg.a2,50*sc,softC(PAL[3]));if(W.paths)for(const[ns,c]of W.paths){const q=ns.map(n=>W.pts[n]);if(q.every(Boolean))h+=`<polyline points="${q.map(v=>v.join(",")).join(" ")}" fill="none" stroke="${W._cp.path.get(c)||PAL[c]}" stroke-width="${11*sc}" stroke-opacity=".45" stroke-linejoin="round" stroke-linecap="round"/>`}
for(const k of W.segs){if(hide.includes(k)||!keptSeg(k)||TD.seg(k))continue;const[ka,kb]=ends(k),a=W.pts[ka],b=W.pts[kb];if(!a||!b)continue;const inf=(P.infLines||[]).includes(k),L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],A=inf?[a[0]-u[0]*4000,a[1]-u[1]*4000]:a,B=inf?[b[0]+u[0]*4000,b[1]+u[1]*4000]:b;const gr=pivoting&&D.c&&k===sk(D.c,D.p)?"gr":"";h+=`<line class="seg ${W.pret&&ends(k).includes(W.pret.n)?"pretseg":""} ${hc("s",k)} ${W.bold.has(k)?"bold":""} ${gr} ${W.fadeTri&&W.fadeTri.some((x,i)=>sk(x,W.fadeTri[(i+1)%3])===k)?"fade":""}" ${eqStyle(k)} x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`;if(P.segLabel&&P.segLabel[k])h+=`<text class="lab" x="${(a[0]+b[0])/2}" y="${(a[1]+b[1])/2-12}" text-anchor="middle">${P.segLabel[k]}</text>`}
for(const k of W.pinkSegs){if(!keptSeg(k)||TD.seg(k))continue;const[ka,kb]=ends(k),a=W.pts[ka],b=W.pts[kb];if(a&&b)h+=`<line class="seg pink" style="stroke:${PAL[(W._cp.moved||0)%10]}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}
for(const[i,e]of W.eq.entries())for(const[v,p,q]of e.a){if(!kept(v)||!kept(p)||!kept(q)||!W.pts[v]||!W.pts[p]||!W.pts[q])continue;const V=W.pts[v],a1=angOf(V,W.pts[p]),a2=angOf(V,W.pts[q]),r=(20+4*i)*sc,sw=((a2-a1+6.2832)%6.2832)<3.1416?1:0;h+=`<path class="angarc" style="stroke:${softC(PAL[W._cp.eqA[i]%10])};stroke-dasharray:${DASH[W._cp.eqA[i]%3]}" d="M${V[0]+r*Math.cos(a1)} ${V[1]+r*Math.sin(a1)} A${r} ${r} 0 0 ${sw} ${V[0]+r*Math.cos(a2)} ${V[1]+r*Math.sin(a2)}"/>`}
if(W.extra)for(const[a,b]of W.extra){const p=W.pts[a],q=W.pts[b];h+=`<line class="seg pink" style="stroke:${PAL[(W._cp.moved||0)%10]}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
const A=W.anim||D;if(A&&A.line&&dragKind()!=="line"){const[a,b]=A.line;const p=W.pts[a]||a,q=W.pts[b]||b;h+=`<line class="seg ${A.cls||"dot"}" x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}"/>`}
if(D&&D.mode==="ext"&&D.op.free){const t=W.pts[D.op.tt];h+=`<line class="seg dot" x1="${t[0]}" y1="${t[1]}" x2="${D.cur[0]}" y2="${D.cur[1]}"/>`}else if(D&&D.mode==="ext"){const t=W.pts[D.op.tt],o=W.pts[D.op.o],L=dist(o,t),u=[(t[0]-o[0])/L,(t[1]-o[1])/L],pr=Math.max(0,(D.cur[0]-t[0])*u[0]+(D.cur[1]-t[1])*u[1]);h+=`<line class="seg dot" x1="${t[0]}" y1="${t[1]}" x2="${t[0]+u[0]*pr}" y2="${t[1]+u[1]*pr}"/>`}
if(D&&D.mode==="rot"&&D.img)h+=`<line class="seg pink dash" x1="${D.img[0][0]}" y1="${D.img[0][1]}" x2="${D.img[1][0]}" y2="${D.img[1][1]}"/>`;
if(W.hl&&W.hl.ang)for(const[v,p,q]of W.hl.ang){const V=W.pts[v],a1=angOf(V,W.pts[p]),a2=angOf(V,W.pts[q]),r=34*sc,sw=((a2-a1+6.2832)%6.2832)<3.1416?1:0;h+=`<path class="angarc" d="M${V[0]+r*Math.cos(a1)} ${V[1]+r*Math.sin(a1)} A${r} ${r} 0 0 ${sw} ${V[0]+r*Math.cos(a2)} ${V[1]+r*Math.sin(a2)}"/>`}
if(W.liftG)h+=`<polygon points="${W.liftG.map(q=>q.join(",")).join(" ")}" fill="var(--c2)" fill-opacity=".3" stroke="var(--c2)" stroke-width="${3*sc}"/>`;
{const wc=pending(o=>o.t==="wcmp")[0];if(wc)h+=wcSVG(wc,sc)}h+=smSVG(sc);
if(W.selSeg&&!W.won){const[a,b]=ends(W.selSeg),A=W.pts[a],B=W.pts[b];if(A&&B)h+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}" stroke="var(--c1)" stroke-width="${12*sc}" stroke-opacity=".3" stroke-linecap="round"/>`}
if(W.spg)h+=gWedge(W.spg.V,W.spg.a1,W.spg.a2,58*sc,softC(PAL[3]));
if(W.trg)h+=`<polygon points="${W.trg.map(q=>q.join(",")).join(" ")}" fill="var(--c2)" fill-opacity=".3" stroke="var(--c2)" stroke-width="${3*sc}"/>`;
if(W.alarm){const[v,a,b]=W.alarm,V=W.pts[v];let a1=angOf(V,W.pts[a]),a2=angOf(V,W.pts[b]),dd=m2(a2-a1);if(dd>Math.PI){[a1,a2]=[a2,a1];dd=TAU-dd}const r=150*sc,f=(x,y)=>x.toFixed(1)+" "+y.toFixed(1);h+=`<path class="alarm" d="M${f(...V)} L${f(V[0]+r*Math.cos(a1),V[1]+r*Math.sin(a1))} A${r} ${r} 0 0 1 ${f(V[0]+r*Math.cos(a1+dd),V[1]+r*Math.sin(a1+dd))}Z" fill="#e0201b" fill-opacity=".55" stroke="#e0201b" stroke-width="${3*sc}"/>`}
if(W.aim){const[V,a1,a2]=W.aim,r=230*sc,f=(x,y)=>x.toFixed(1)+" "+y.toFixed(1),lo=Math.min(a1,a2),dd=Math.abs(a2-a1);h+=`<path class="zone" d="M${f(...V)} L${f(V[0]+r*Math.cos(lo),V[1]+r*Math.sin(lo))} A${r} ${r} 0 0 1 ${f(V[0]+r*Math.cos(lo+dd),V[1]+r*Math.sin(lo+dd))}Z"/>`}
const VS=visSegs(),labIds=Object.keys(W.pts).filter(id=>id!=="cur"&&kept(id)&&!unlab(id)),LP=labLayout(labIds,VS,id=>incident(id,VS),sc);
for(const id in W.pts){if(id==="cur"||!kept(id)||TD.TH.has(id)||/^[qs]\d+$/.test(id))continue;const p=W.pts[id],g=gp.has(id),nl=unlab(id),big=id===W.flash;h+=`<circle class="pt ${g?"grey":""} ${nl?"sm":""} ${W.pret&&W.pret.n===id?"pret":""}" cx="${p[0]}" cy="${p[1]}" r="${(big?13:9)*sc}"/>`+(nl?"":`<text class="lab ${g?"grey":""}" style="font-size:${18*sc}px" text-anchor="middle" x="${LP[id][0].toFixed(1)}" y="${LP[id][1].toFixed(1)}">${(W.labAs&&W.labAs[id])||id}</text>`)}
if(!W.busy&&!W.won&&!D){const given=Object.keys(P.pts||{}),first=OPS.find(o=>!W.done.has(o.i)&&!auto(o)&&(!o.g||!W.chosen||o.g===W.chosen)),lim=first?first.u+1:-1,seen=new Set();let li=0;const pul=id=>{if(W.pts[id])h+=`<circle class="pulse" cx="${W.pts[id][0]}" cy="${W.pts[id][1]}" r="10"/>`};
for(const n of pending(()=>true)){if(n.u>lim||seen.has(n.u))continue;seen.add(n.u);
if(n.t==="line"&&n.pv){W.circs.filter(c=>c.c===n.a||c.c===n.b).forEach(c=>pul(c.p))}
else if(n.t==="line"){const col=HINT[(li++)%HINT.length];for(const id of[n.a,n.b])if(W.pts[id])h+=`<circle class="pulse" style="stroke:${col}" cx="${W.pts[id][0]}" cy="${W.pts[id][1]}" r="10"/>`}
else if(n.t==="circ")pul(n.p);
else if(n.t==="ext"||n.t==="rot"){const a=W.pts[n.t==="ext"?n.o:n.a],b=W.pts[n.t==="ext"?n.tt:n.b];if(n.t==="ext"){const L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];h+=`<line class="seg flash" style="stroke-dasharray:${9*sc} ${7*sc}" x1="${b[0]}" y1="${b[1]}" x2="${b[0]+u[0]*95*sc}" y2="${b[1]+u[1]*95*sc}"/>`}else h+=`<line class="seg flash" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
if(n.t==="rot"){const c=W.pts[n.c],bb=W.pts[n.b],thT=nrm(angOf(c,W.pts[n.e])-angOf(c,bb));h+=`<circle class="pulse" cx="${bb[0]}" cy="${bb[1]}" r="10"/>`+arcArrow(c,bb,thT,sc)}
if(n.t==="ext"){const L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],q=[-u[1],u[0]],e=[b[0]+u[0]*60*sc,b[1]+u[1]*60*sc],f=(x,y)=>`${x} ${y}`;h+=`<path class="arrow" d="M${f(b[0]+q[0]*4*sc,b[1]+q[1]*4*sc)} L${f(e[0]+q[0]*4*sc,e[1]+q[1]*4*sc)} L${f(e[0]+q[0]*13*sc,e[1]+q[1]*13*sc)} L${f(e[0]+u[0]*20*sc,e[1]+u[1]*20*sc)} L${f(e[0]-q[0]*13*sc,e[1]-q[1]*13*sc)} L${f(e[0]-q[0]*4*sc,e[1]-q[1]*4*sc)} L${f(b[0]-q[0]*4*sc,b[1]-q[1]*4*sc)}Z"/>`}}
else if(n.t==="place"){if(n.pickSeg){const a=W.pts[n.on[0]],b=W.pts[n.on[1]];h+=`<line class="seg flash" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}else if(!P.zone){const q=placePos(n,null);if(q)h+=`<circle class="pulse" cx="${q[0]}" cy="${q[1]}" r="10"/>`}}
else if(MAC.includes(n.t)){const m=macT(n);for(const[a,b]of m.prev)h+=`<line class="seg flash" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;h+=`<circle class="pulse" cx="${m.tap[0]}" cy="${m.tap[1]}" r="10"/>`}
else if(n.t==="flip"){const q=n.a1.map(k=>W.pts[k]);h+=`<polygon points="${q.map(v=>v.join(",")).join(" ")}" fill="var(--c2)" opacity=".15"/>`;for(const id of[n.a1[1],n.a2[1]])h+=`<circle class="pulse" cx="${W.pts[id][0]}" cy="${W.pts[id][1]}" r="10"/>`;h+=arrowSVG(W.pts[n.a1[1]],lerp(W.pts[n.a1[1]],W.pts[n.a2[1]],.8),sc)}
else if(n.t==="hollow"||n.t==="gemin"){h+=gemHint(n,sc)} else if(n.t==="stretch"){if(!(W.sti&&W.sti.placed))h+=stHint(n,sc)} else if(n.t==="pretend"){const H=W.pts[n.home],T=n.try||[H[0]+60,H[1]+60];h+=`<circle class="pulse" cx="${H[0]}" cy="${H[1]}" r="10"/>`+arrowSVG(H,lerp(H,T,.8),sc)} else if(n.t==="straighten"){const b=rodsNow().find(x=>x.g.kind==="bow");if(b)h+=`<circle class="pulse" cx="${b.g.apex[0]}" cy="${b.g.apex[1]}" r="10"/>`+arrowSVG(b.g.apex,lerp(b.g.apex,b.g.M,.85),sc)} else if(n.t==="amatch"){const g=amG(n.a1);h+=gWedge(g.V,g.a1,g.a2,50*sc,softC(PAL[3]))+`<circle class="pulse" cx="${g.V[0]}" cy="${g.V[1]}" r="10"/>`+arrowSVG(lerp(g.V,W.pts[n.a2[0]],.15),lerp(g.V,W.pts[n.a2[0]],.8),sc)}
else if(n.t==="push"){const C=W.pts[n.c],Dp=W.pts[n.n];for(const id of[n.n,n.c])h+=`<circle class="pulse" cx="${W.pts[id][0]}" cy="${W.pts[id][1]}" r="10"/>`;h+=arcArrow(C,Dp,nrm(angOf(C,W.pts[n.a])-angOf(C,Dp)),sc)}
else if(n.t==="lay"){const q=n.tri.map(k=>W.pts[k]),c=[(q[0][0]+q[1][0]+q[2][0])/3,(q[0][1]+q[1][1]+q[2][1])/3];h+=`<polygon points="${q.map(v=>v.join(",")).join(" ")}" fill="var(--c2)" opacity=".18"/><circle class="pulse" cx="${c[0]}" cy="${c[1]}" r="10"/>`+arrowSVG(q[0],W.pts[n.to[0]],sc)}
else if(n.t==="wrong"){const a=W.pts[n.n]||n.path(W,0),e=n.path(W,Math.min(1,n.need+.3));h+=`<circle class="pulse" cx="${a[0]}" cy="${a[1]}" r="10"/>`+arrowSVG(a,e,sc)}
else if(n.t==="smatch"){for(const[a,b]of[n.s1,n.s2]){const A=W.pts[a],B=W.pts[b];h+=`<line class="seg flash" style="stroke:${PAL[(n.col||0)%10]}" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`}}
else if(n.t==="lift"){const q=n.tri.map(k=>W.pts[k]),c=[(q[0][0]+q[1][0]+q[2][0])/3,(q[0][1]+q[1][1]+q[2][1])/3];h+=`<polygon points="${q.map(v=>v.join(",")).join(" ")}" fill="var(--c2)" opacity=".22"/><circle class="pulse" cx="${c[0]}" cy="${c[1]}" r="10"/>`+arrowSVG(c,lerp(c,n.at,.6),sc)}
else if(n.t==="wcmp"){const S=W.wc||{st:0,oa:[0,0]},g=S.st?n.gb:n.ga,V=W.pts[g[0][0]];for(const w of g)h+=wedgeSVG({v:w[0],p:w[1],q:w[2],col:"var(--c2)",r:64},sc);h+=`<circle class="pulse" cx="${V[0]}" cy="${V[1]}" r="10"/>`;if(S.st)h+=arrowSVG(lerp(V,[V[0]+S.oa[0],V[1]+S.oa[1]],.2),lerp(V,[V[0]+S.oa[0],V[1]+S.oa[1]],.8),sc)}
else if(n.t==="tapseg"){const A=W.pts[n.s[0]],B=W.pts[n.s[1]];h+=`<line class="seg flash" x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"/>`}
else if(n.t==="spinw"){const V=W.pts[n.w[0]],g=amG(n.w);h+=gWedge(V,g.a1,g.a2,58*sc,softC(PAL[3]))+`<circle class="pulse" cx="${V[0]+40*sc*Math.cos(g.a1+nrm(g.a2-g.a1)/2)}" cy="${V[1]+40*sc*Math.sin(g.a1+nrm(g.a2-g.a1)/2)}" r="10"/>`+arcArrow(V,[V[0]+70*sc*Math.cos(g.a1+nrm(g.a2-g.a1)/2),V[1]+70*sc*Math.sin(g.a1+nrm(g.a2-g.a1)/2)],nrm(angOf(V,W.pts[n.to[1]])-angOf(V,W.pts[n.w[1]])),sc)}
else if(n.t==="turn"){const q=n.tri.map(k=>W.pts[k]);h+=`<polygon points="${q.map(v=>v.join(",")).join(" ")}" fill="var(--c2)" opacity=".2"/>`;n.tri.forEach((k,i)=>{if(k!==n.piv)h+=`<circle class="pulse" cx="${q[i][0]}" cy="${q[i][1]}" r="10"/>`});const i0=n.tri.findIndex(k=>k!==n.piv);h+=arcArrow(W.pts[n.piv],q[i0],nrm(angOf(W.pts[n.piv],W.pts[n.to[i0]])-angOf(W.pts[n.piv],q[i0])),sc)}
else if(n.t==="rmark"||n.t==="tapang"||n.t==="wmark"){const V=W.pts[n.w[0]],a=angOf(V,W.pts[n.w[1]]),b=angOf(V,W.pts[n.w[2]]),m=a+nrm(b-a)/2,r=(n.t==="rmark"?40:110)*sc,q=[V[0]+r*Math.cos(m),V[1]+r*Math.sin(m)];h+=`<circle class="pulse" cx="${q[0]}" cy="${q[1]}" r="10"/>`}
else if(n.t==="raise"){const E=W.pts[n.n];h+=`<circle class="pulse" cx="${E[0]}" cy="${E[1]}" r="10"/>`+arcArrow(W.pts[n.c],E,nrm(angOf(W.pts[n.c],W.pts[n.to])-angOf(W.pts[n.c],E)),sc)}
else if(n.t==="tri"){const c=[(W.pts[n.a][0]+W.pts[n.b][0]+W.pts[n.c][0])/3,(W.pts[n.a][1]+W.pts[n.b][1]+W.pts[n.c][1])/3];h+=`<circle class="pulse" cx="${c[0]}" cy="${c[1]}" r="10"/>`}}}
if(W.cursor)h+=`<text class="cursor" style="font-size:${30*sc}px" x="${W.cursor[0]-8*sc}" y="${W.cursor[1]+22*sc}">☝️</text>`;
if(W.cap)h+=`<text class="tag" style="font-size:${20*sc}px" x="${W.vb[0]+W.vb[2]/2}" y="${W.vb[1]+W.vb[3]-10*sc}" text-anchor="middle">${W.cap}</text>`;
if(P.tags)for(const[t,q]of P.tags)h+=`<text class="lab" style="font-size:${22*sc}px" text-anchor="middle" x="${q[0]}" y="${q[1]}">${t}</text>`;
return h}
const GREYS=["#8d949a","#b9bec2","#61676d"];
function softC(hex){const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0,l=(mx+mn)/2;if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60}return`hsl(${h.toFixed(0)} ${(s*55).toFixed(0)}% ${((l+(1-l)*.3)*100).toFixed(0)}%)`}
/* one order of colours (PAL) for every set of equal things in a picture: equal lines first, then a moved line,
   then equal angles (a softer shade of the colour of the opposite side, if that side is coloured), then equal
   shaded angles, areas, routes and matched triangles. Anything shaded but not equal to something is grey. */
/* ---- gems and hollows: angles the learner can pick up and add ----
   P.hollow={at:[x,y],r} carves a half-circle hollow beside the figure: two right angles on a straight line,
   with a gold seam along the straight edge. Gems dropped in swing down and settle at the bottom, so they
   fill it exactly (the seam glows), or leave a gap, or stick out over the rim.
   ["hollow",[[v,p,q],...]]  drag each listed angle, as a gem, into the hollow.
   ["gemin",[v,p,q],[v,p,q],{arm:2}]  drag the first angle onto the second, which is carved as a hollow of its
   own. With no `arm`, the gem lands inside the target from its first arm (mirror pairs, such as an
   isosceles triangle's base angles, then match). The gem's arm number `arm` (1 = p, 2 = q) lands along the same arm of the target, or arm:[g,t] puts
   the gem's arm g along the target's arm t (a half turn, as in 32, sends AC onto CA). It fits inside,
   fits exactly, or sticks out.
   Gems are grey stones (GREYS) unless P.gemEq names angles that are equal (["C:AB","B:AC"] keys, vertex:arms). */
const GR=()=>((P.hollow&&P.hollow.r)||(P.hollows&&Object.values(P.hollows)[0].r)||70)*.9;
/* named hollows (1 Dec 2026, 1.13): P.hollows={name:{at,r,half:"up"|"down"}}: half-circles carved side by side, an "up" one a
   dome (flat side below), a "down" one a bowl. ["hollow",[gems],{in:name}] fills one; ["hmerge",src,dst,{msg,say}] is a
   move: the learner drags hollow src, gems and all, onto dst, where a dome on a bowl makes one whole circle. W.hpos holds
   where a moved hollow now sits. */
const holOf=op=>op&&op.in&&P.hollows?{...P.hollows[op.in],name:op.in}:P.hollow,hpos=n=>(W.hpos&&W.hpos[n])||P.hollows[n].at;
function gemOf(w){const V=W.pts[w[0]];let a1=angOf(V,W.pts[w[1]]),a2=angOf(V,W.pts[w[2]]),d=m2(a2-a1),fl=false;if(d>Math.PI){[a1,a2]=[a2,a1];d=TAU-d;fl=true}return{V:V.slice(),a1,d,fl}}
const gemKey=w=>w[0]+":"+[w[1],w[2]].sort().join(""),gemName=w=>w[1]+w[0]+w[2];
const armAng=(g,k)=>(k===1)!==g.fl?g.a1:g.a1+g.d;
function gemCol(w){if(!W._gc){const m=new Map(),eq=P.gemEq||[];let g=0,n=0;for(const o of OPS){for(const x of o.t==="hollow"?o.gems:o.t==="gemin"?[o.gem,o.to]:[]){const k=gemKey(x);if(m.has(k))continue;const grp=eq.find(e=>e.includes(k));if(grp){const c=softC(PAL[n++%10]);grp.forEach(z=>m.set(z,c))}else m.set(k,GREYS[g++%3])}}W._gc=m}return W._gc.get(gemKey(w))||GREYS[0]}
function gemSVG(V,a1,d,r,col,op){const f=v=>v[0].toFixed(1)+","+v[1].toFixed(1),A=(t,k=1)=>[V[0]+r*k*Math.cos(t),V[1]+r*k*Math.sin(t)],n=Math.max(2,Math.round(d/.3));
let h=`<g opacity="${op===undefined?1:op}"><path d="M${f(V)} L${f(A(a1))} A${r.toFixed(1)} ${r.toFixed(1)} 0 ${d>Math.PI?1:0} 1 ${f(A(a1+d))}Z" fill="${col}"/>`;
for(let i=0;i<n;i++){const t0=a1+d*i/n,t1=a1+d*(i+1)/n,lit=Math.cos((t0+t1)/2+2.356),c=lit>0?"#fff":"#000";
h+=`<polygon points="${[A(t0,.58),A(t0),A(t1),A(t1,.58)].map(f).join(" ")}" fill="${c}" fill-opacity="${(Math.abs(lit)*.26+.04).toFixed(2)}"/><polygon points="${[V,A(t0,.58),A(t1,.58)].map(f).join(" ")}" fill="${i%2?"#000":"#fff"}" fill-opacity="${(Math.abs(lit)*.1+.05).toFixed(2)}"/>`}
const g=A(a1+d*.3,.78);return h+`<path d="M${f(A(a1,.58))} A${(r*.58).toFixed(1)} ${(r*.58).toFixed(1)} 0 0 1 ${f(A(a1+d,.58))}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><path d="M${f(V)} L${f(A(a1))} A${r.toFixed(1)} ${r.toFixed(1)} 0 ${d>Math.PI?1:0} 1 ${f(A(a1+d))}Z" fill="none" stroke="rgba(0,0,0,.5)" stroke-width="1.3" stroke-linejoin="round"/><circle cx="${g[0].toFixed(1)}" cy="${g[1].toFixed(1)}" r="${(r*.045).toFixed(1)}" fill="#fff" opacity=".85"/></g>`}
/* a hollow carved into the page: a dark recess, a shadow under the rim, a lit lower lip */
function carveSVG(path,sc){return`<path d="${path}" fill="rgba(55,40,25,.22)"/><path d="${path}" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="${7*sc}" stroke-linejoin="round" clip-path="none"/><path d="${path}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="${1.4*sc}" stroke-linejoin="round"/>`}
/* shaped hollows (25 Nov 2026): ["hollow",[gems],{shape:[v,p,q]}] carves the hollow in the shape of any angle (a wedge
   opening downward, its name above it) instead of the half-circle, for angle sums (13: CBE = CBA + ABE). Gems settle side
   by side from its left arm and fill it exactly (the arms glow), leave a gap, or stick out. A filled one stays 2.6 s
   before the next is carved. shapeShown() says which shaped hollow the tray shows, if any. */
function shapeShown(){const pd=pending(o=>o.t==="hollow")[0],S=W.hh&&W.hh.shape;if(S&&S.doneAt&&!W.gemDrag&&performance.now()-S.doneAt<2600)return OPS.find(o=>o.i===S.op);return pd&&pd.shape?pd:null}
function wedgeHollowSVG(op,sc){const H=P.hollow,[x,y]=H.at,r=H.r,t=gemOf(op.shape),d=t.d,a0=Math.PI/2-d/2,A=k=>[x+r*Math.cos(k),y+r*Math.sin(k)],a=A(a0),b=A(a0+d),S=W.hh&&W.hh.shape&&W.hh.shape.op===op.i?W.hh.shape:null,g=(S&&S.glow)||0,path=`M${x} ${y} L${a[0]} ${a[1]} A${r} ${r} 0 ${d>Math.PI?1:0} 1 ${b[0]} ${b[1]}Z`;
 let h=carveSVG(path,sc);if(S)for(const q of S.gems)h+=gemSVG(q.V,q.s,q.d,q.R,q.col);
 for(const e of[a,b]){h+=`<line x1="${x}" y1="${y}" x2="${e[0]}" y2="${e[1]}" stroke="#a8821f" stroke-width="${2.6*sc}" stroke-linecap="round"/>`;if(g)h+=`<line x1="${x}" y1="${y}" x2="${e[0]}" y2="${e[1]}" stroke="#ffd54a" stroke-width="${9*sc}" stroke-opacity="${(.55*g).toFixed(2)}" stroke-linecap="round"/>`}
 return h+`<text x="${x}" y="${y-10*sc}" text-anchor="middle" font-size="${15*sc}" font-style="italic" fill="#7a5a1a">${gemName(op.shape)}</text>`}
function hollowsSVG(sc){let h="";const mv=W.hmv||[];for(const[n,H]of Object.entries(P.hollows).sort((a,b)=>mv.indexOf(a[0])-mv.indexOf(b[0]))){const[x0,y0]=H.at,[x,y]=hpos(n),dx=x-x0,dy=y-y0,r=H.r,S=W.hh&&W.hh["in:"+n],g=(S&&S.glow)||0,up=H.half==="up";
  h+=carveSVG(`M${x-r} ${y} A${r} ${r} 0 0 ${up?1:0} ${x+r} ${y}Z`,sc);if(S)for(const q of S.gems)h+=gemSVG([q.V[0]+dx,q.V[1]+dy],q.s,q.d,q.R,q.col);
  h+=`<line x1="${x-r-6*sc}" y1="${y}" x2="${x+r+6*sc}" y2="${y}" stroke="#a8821f" stroke-width="${3.2*sc}" stroke-linecap="round"/>`;if(g)h+=`<line class="seamglow" x1="${x-r-6*sc}" y1="${y}" x2="${x+r+6*sc}" y2="${y}" stroke="#ffd54a" stroke-width="${11*sc}" stroke-opacity="${(.5*g).toFixed(2)}" stroke-linecap="round"/>`}
 const hm=pending(o=>o.t==="hmerge")[0];if(hm&&!W.drag){const s=hpos(hm.src),d=hpos(hm.dst),R=P.hollows[hm.src].r,t=[s[0],s[1]-R*.5];h+=`<circle class="pulse" cx="${t[0]}" cy="${t[1]}" r="10"/>`+arrowSVG(t,lerp(t,[d[0],d[1]-R*.5],.8),sc)}
 return h}
function hollowSVG(sc){if(P.hollows)return hollowsSVG(sc);const H=P.hollow;if(!H)return"";{const so=shapeShown();if(so)return wedgeHollowSVG(so,sc)}const[x,y]=H.at,r=H.r,HH=W.hh||{},g=Math.max((HH.down&&HH.down.glow)||0,(HH.up&&HH.up.glow)||0),arc=H.full?`M${x-r} ${y} A${r} ${r} 0 1 0 ${x+r} ${y} A${r} ${r} 0 1 0 ${x-r} ${y}Z`:`M${x-r} ${y} A${r} ${r} 0 0 0 ${x+r} ${y}Z`;
let h=carveSVG(arc,sc)+`<path d="M${x-r*.87} ${y+r*.5+1.5*sc} A${r} ${r} 0 0 0 ${x+r*.87} ${y+r*.5+1.5*sc}" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="${1.4*sc}"/>`;
for(const k of["up","down","left","right"])if(HH[k])for(const q of HH[k].gems)h+=gemSVG(q.V,q.s,q.d,q.R,q.col);
if(W.hturn)for(const q of W.hturn)h+=gemSVG(q.V,q.s,q.d,q.R,q.col,.85);
/* the seam: across the middle, or (a hollow split in two, P.hollow.vsplit) a vertical line between the two halves */
const vs=!!H.vsplit,G2=vs?Math.max((HH.left&&HH.left.glow)||0,(HH.right&&HH.right.glow)||0):g,[sx1,sy1,sx2,sy2]=vs?[x,y-r-6*sc,x,y+r+6*sc]:[x-r-6*sc,y,x+r+6*sc,y];
h+=`<line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#a8821f" stroke-width="${3.2*sc}" stroke-linecap="round"/>`;/* P.hollow.perp (1.11): the perpendicular stands bold on the seam, gold once the hollow is filled */if(H.perp&&!vs)h+=`<line x1="${x}" y1="${y}" x2="${x}" y2="${y+r}" stroke="${g>=1?"#ffd54a":"#5a3a10"}" stroke-width="${(g>=1?6:4.5)*sc}" stroke-linecap="round"/>`;
if(G2)h+=`<line class="seamglow" x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#ffd54a" stroke-width="${11*sc}" stroke-opacity="${(.55*G2).toFixed(2)}" stroke-linecap="round"/><line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="#fff4b8" stroke-width="${2.4*sc}" stroke-opacity="${G2.toFixed(2)}" stroke-linecap="round"/>`;
return h}
function gemLayer(sc){let h=hollowSVG(sc);for(const gi of W.gemIns||[])h+=carveWedge(gi.tgt,sc)+gemSVG(gi.V,gi.a1,gi.d,GR(),gi.col)+(gi.eq?goldWedge(gi.tgt,sc):"");const gd=W.gemDrag;if(gd)h+=gemSVG(gd.V,gd.a1,gd.d,GR(),gd.col,.92);return h}
function goldWedge(t,sc){const r=GR()*1.04,A=k=>[t.V[0]+r*Math.cos(k),t.V[1]+r*Math.sin(k)],a=A(t.a1),b=A(t.a1+t.d),d=`M${t.V[0]} ${t.V[1]} L${a[0]} ${a[1]} A${r} ${r} 0 ${t.d>Math.PI?1:0} 1 ${b[0]} ${b[1]}Z`;return`<path class="seamglow" d="${d}" fill="none" stroke="#ffd54a" stroke-width="${8*sc}" stroke-opacity=".5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#c9971d" stroke-width="${2.2*sc}" stroke-linejoin="round"/>`}
function carveWedge(t,sc){const r=GR()*1.04,A=k=>[t.V[0]+r*Math.cos(k),t.V[1]+r*Math.sin(k)],a=A(t.a1),b=A(t.a1+t.d);return carveSVG(`M${t.V[0]} ${t.V[1]} L${a[0]} ${a[1]} A${r} ${r} 0 ${t.d>Math.PI?1:0} 1 ${b[0]} ${b[1]}Z`,sc)}
const halfOf=op=>op.shape?"shape":op.in?"in:"+op.in:op.half||"down",gemLeft=op=>{const S=W.hh&&W.hh[halfOf(op)];return op.gems.filter(w=>!(S&&S.op===op.i&&S.gems.some(q=>q.k===gemKey(w))))};
function gemHint(n,sc){let h="";if(n.t==="hollow"){gemLeft(n).forEach((w,i)=>{const g=gemOf(w),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];h+=gemSVG(g.V,g.a1,g.d,GR(),gemCol(w))+`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="10"/>`;if(!i)h+=arrowSVG(p,lerp(p,holOf(n).at,.75),sc)})}
else{const g=gemOf(n.gem),t=gemOf(n.to),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];h+=carveWedge(t,sc)+gemSVG(g.V,g.a1,g.d,GR(),gemCol(n.gem))+`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="10"/>`+arrowSVG(p,lerp(p,t.V,.75),sc)}return h}
function gemHit(p,op){const ws=op.t==="hollow"?gemLeft(op):[op.gem];return ws.find(w=>{const g=gemOf(w);if(dist(p,g.V)>GR()*1.05)return false;return dist(p,g.V)<10*W.vb[2]/640||m2(angOf(g.V,p)-g.a1)<=g.d})}
const ease=t=>{const c=1.7;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
async function dropGem(op,w,from){const own=!W.busy;W.busy=true;W.gemDrag=null;W.hh=W.hh||{};const hf=halfOf(op);if(!W.hh[hf]||W.hh[hf].op!==op.i)W.hh[hf]={op:op.i,gems:[],glow:0};const S=W.hh[hf];W.gemIns=[];const H=holOf(op),R=GR()*1.045;
S.gems.push({k:gemKey(w),col:gemCol(w),V:from.V.slice(),s:from.a1,d:from.d,R:GR()});const G=S.gems,T=G.reduce((a,q)=>a+q.d,0),sd=op.in?H.half||"down":hf,mid=sd==="up"?-Math.PI/2:sd==="left"?Math.PI:sd==="right"?0:Math.PI/2,D=op.shape?gemOf(op.shape).d:Math.PI;let c=op.shape?Math.PI/2-D/2:Math.abs(T-Math.PI)<.03?mid-Math.PI/2:mid-T/2;
const st=G.map(q=>({V:q.V.slice(),s:q.s,R:q.R})),tg=G.map(q=>{const s=c;c+=q.d;return s});
for(let i=1;i<=18;i++){const e=ease(i/18);G.forEach((q,j)=>{q.V=lerp(st[j].V,H.at,Math.min(1,e));q.s=st[j].s+nrm(tg[j]-st[j].s)*e;q.R=st[j].R+(R-st[j].R)*Math.min(1,e)});draw();await sleep(FAST?0:22)}
G.forEach((q,j)=>{q.V=H.at.slice();q.s=tg[j];q.R=R});
if(G.length>=op.gems.length){finish(op);if(op.shape){S.doneAt=performance.now();setTimeout(()=>{if(W)draw()},2700)}const nm=op.shape&&gemName(op.shape),sum=op.gems.map(gemName).join(" + ");if(Math.abs(T-D)<.03){for(let i=1;i<=10;i++){S.glow=i/10;draw();await sleep(FAST?0:30)}fx(op.shape?`${nm} = ${sum}`:op.msg||"Two right angles");if(H.vsplit&&W.hh.left&&W.hh.right&&W.hh.left.glow>=1&&W.hh.right.glow>=1)await hollowTurn()}else fx(op.shape?(T<D?`A gap: ${sum} is less than ${nm}`:`Too big: ${sum} is more than ${nm}`):(T<Math.PI?"A gap: less than two right angles":"Too big: more than two right angles"));say("")}
if(own){W.busy=false;update();check()}else draw()}
/* (27 Nov 2026) a hollow split by a vertical line (P.hollow.vsplit): its left and right halves are mirror images. Once both
   are filled, a copy of the right half's angles turns half a turn about the centre onto the left half and lands exactly
   on it, showing the two merged sets are equal; then it fades. */
async function hollowTurn(){const R=W.hh.right;if(!R)return;const src=R.gems.map(q=>({...q,V:q.V.slice()}));W.hturn=src.map(q=>({...q}));
 for(let i=1;i<=30;i++){const e=ease(i/30);W.hturn.forEach((q,j)=>{q.s=src[j].s+Math.PI*e});draw();await sleep(FAST?0:28)}
 fx("Equal: both sets fill the same shape");await sleep(FAST?0:900);W.hturn=null;draw()}
async function gemSnap(op,from){const own=!W.busy;W.busy=true;W.gemDrag=null;const t=gemOf(op.to),g0=gemOf(op.gem),ar=Array.isArray(op.arm)?op.arm:[op.arm||2,op.arm||2],rot=nrm(armAng(t,ar[1])-armAng(g0,ar[0])),a0=from.a1,V0=from.V.slice(),ta=op.arm==null?t.a1:g0.a1+rot,col=gemCol(op.gem);
W.gemIns=(W.gemIns||[]).filter(x=>dist(x.tgt.V,t.V)>1);const gi={V:V0,a1:a0,d:g0.d,col,tgt:t};W.gemIns.push(gi);for(let i=1;i<=14;i++){const e=ease(i/14);gi.V=lerp(V0,t.V,Math.min(1,e));gi.a1=a0+nrm(ta-a0)*e;draw();await sleep(FAST?0:24)}gi.V=t.V.slice();gi.a1=ta;gi.eq=Math.abs(g0.d-t.d)<.02;finish(op);
const df=g0.d-t.d;fx(Math.abs(df)<.02?"Equal angles":df<0?"It fits inside: smaller":"It sticks out: bigger");say("");if(own){W.busy=false;update();check()}else draw()}
async function hmDone(op){const own=!W.busy;W.busy=true;W.hpos=W.hpos||{};(W.hmv=W.hmv||[]).push(op.src);const a=hpos(op.src).slice(),d=hpos(op.dst);for(let i=1;i<=6;i++){W.hpos[op.src]=lerp(a,d,i/6);draw();await sleep(FAST?0:20)}W.hpos[op.src]=d.slice();W.hm=(W.hm||0)+1;finish(op);fx(op.msg||"They fill the same shape");say("");if(own){W.busy=false;update();check()}else draw()}
async function gemFly(from,to){for(let i=1;i<=10;i++){W.gemDrag={...from,V:lerp(from.V,to,i/10)};draw();await sleep(FAST?0:20)}W.gemDrag=null;draw()}
/* ---- pretend points and rods: the bow-out ----
   ["pretend","D",{rods:[["A","C"],["B","C"]],home:"C",side:["A","B"],try:[x,y]}]: the learner pulls D out of its home and
   puts it anywhere, as a made-up point. Each rod hangs from its first point and keeps the length of the real line it
   copies (AD keeps the length of AC). A rod too long for the gap bows out; one too short stops, with a dotted gap.
   D is drawn hollow and the rods dashed, so a pretend part never looks real. `side` keeps D on the same side of that
   line as home; `try` is where Solve puts D.
   ["straighten","D"]: press a bowed rod flat. As it straightens it pushes D on, and D slides home, the only place where
   every rod fits. D and anything drawn to it are then gone. */
function rodGeom(A,L,D,O){const d=dist(A,D);if(d<1e-6)return{kind:"bow",pts:[A,A],apex:A,M:A};const u=[(D[0]-A[0])/d,(D[1]-A[1])/d];
if(d>L+1.5){const E=[A[0]+u[0]*L,A[1]+u[1]*L];return{kind:"short",pts:[A,E],end:E}}if(d>L-1.5)return{kind:"fit",pts:[A,D]};
const k=d/L;let lo=1e-4,hi=Math.PI-1e-4;for(let i=0;i<50;i++){const m=(lo+hi)/2;if(Math.sin(m)/m>k)lo=m;else hi=m}const th=(lo+hi)/2,R=L/(2*th),M=[(A[0]+D[0])/2,(A[1]+D[1])/2];
let n=[-u[1],u[0]];if(O&&(O[0]-M[0])*n[0]+(O[1]-M[1])*n[1]>0)n=[-n[0],-n[1]];const c=Math.cos(th),Oc=[M[0]-n[0]*R*c,M[1]-n[1]*R*c],pts=[];
for(let i=0;i<=40;i++){const f=-th+2*th*i/40;pts.push([Oc[0]+R*(n[0]*Math.cos(f)+u[0]*Math.sin(f)),Oc[1]+R*(n[1]*Math.cos(f)+u[1]*Math.sin(f))])}return{kind:"bow",pts,apex:[M[0]+n[0]*R*(1-c),M[1]+n[1]*R*(1-c)],M,n}}
function rodsNow(){const q=W.pret;if(!q||!W.pts[q.n])return[];const D=W.pts[q.n];return q.rods.map((r,i)=>{const o=q.rods[(i+1)%q.rods.length],L=r.length>2?dist(W.pts[r[1]],W.pts[r[2]]):dist(W.pts[r[0]],W.pts[r[1]]);return{r,g:rodGeom(W.pts[r[0]],L,D,q.rods.length>1?W.pts[o[0]]:null)}})}
function pretLayer(sc){let h="";if(W.pret&&W.pts[W.pret.n]){const D=W.pts[W.pret.n];for(const r of W.pret.rods){const A=W.pts[r[0]];h+=`<line x1="${A[0]}" y1="${A[1]}" x2="${D[0]}" y2="${D[1]}" stroke="var(--mute)" stroke-width="${1.2*sc}" stroke-dasharray="${2*sc} ${4*sc}" stroke-opacity=".7"/>`}}for(const{r,g}of rodsNow()){const h_=W._cp&&W._cp.seg.get(sk(r[0],W.pret.n)),col=h_!==undefined?PAL[h_%10]:"var(--ink)",pl=g.pts.map(v=>v[0].toFixed(1)+","+v[1].toFixed(1)).join(" ");
h+=`<polyline points="${pl}" fill="none" stroke="${col}" stroke-width="${10*sc}" stroke-opacity=".16" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pl}" fill="none" stroke="${col}" stroke-width="${4.5*sc}" stroke-dasharray="${11*sc} ${6*sc}" stroke-linejoin="round" stroke-linecap="round"/>`;
if(g.kind==="short"){const D=W.pts[W.pret.n];h+=`<line x1="${g.end[0]}" y1="${g.end[1]}" x2="${D[0]}" y2="${D[1]}" stroke="var(--mute)" stroke-width="${1.6*sc}" stroke-dasharray="${2*sc} ${5*sc}"/><circle cx="${g.end[0]}" cy="${g.end[1]}" r="${3.5*sc}" fill="${col}"/>`}}return h}
function pretEq(op){for(const r of op.rods){const a=sk(r[0],r[1]),b=sk(r[0],op.n),e=W.eq.find(x=>(x.s||[]).includes(a));if(e){if(!e.s.includes(b))e.s.push(b)}else W.eq.push({s:[a,b],a:[],pret:1})}}
function pretValid(sc){const q=W.pret,D=W.pts[q.n],R=rodsNow();if(dist(D,W.pts[q.home])<40*sc)return"far";if(R.some(({r})=>dist(W.pts[r[0]],D)<.25*dist(W.pts[r[0]],W.pts[r[1]])))return"near";if(!R.some(({g})=>g.kind==="bow"))return"nobow";return""}
function pretClamp(op,p){if(!op.side)return p;const a=W.pts[op.side[0]],b=W.pts[op.side[1]],H=W.pts[op.home],s=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),L=dist(a,b);if(s(p)*s(H)>0&&Math.abs(s(p))/L>12)return p;const n=[-(b[1]-a[1])/L,(b[0]-a[0])/L],sg=s(H)>0?1:-1,k=((p[0]-a[0])*n[0]+(p[1]-a[1])*n[1])*sg;return[p[0]+n[0]*sg*(12-k),p[1]+n[1]*sg*(12-k)]}
async function pretBack(op){const D0=W.pts[op.n].slice(),H=W.pts[op.home];for(let i=1;i<=10;i++){W.pts[op.n]=lerp(D0,H,i/10);draw();await sleep(FAST?0:20)}delete W.pts[op.n];W.eq=W.eq.filter(e=>!e.pret).map(e=>({...e,s:(e.s||[]).filter(k=>!ends(k).includes(op.n))}));W.pret=null;draw()}
function bowGrab(p,sc){for(const[i,{g}]of rodsNow().entries())if(g.kind==="bow"&&(dist(p,g.apex)<34*sc||g.pts.some(v=>dist(p,v)<16*sc)))return i;return-1}
function strAt(d,t){const q=W.pret;if(q.path){const s=q.s0*(1-t);W.pts[q.n]=q.path(W,s);if(q.also)for(const k in q.also)W.pts[k]=q.also[k](W,s);return}W.pts[q.n]=lerp(d.D0,W.pts[q.home],t)}
function strT(d,p){const a=d.A,n=d.n,h=(p[0]-a[0])*n[0]+(p[1]-a[1])*n[1];return Math.max(0,Math.min(1,1-h/d.h0))}
async function strDone(op){const q=W.pret,n=q.n;if(q.path){W.pret=null;W.sti=null;finish(op);fx("Pushed back home");return}for(const k of[...W.segs])if(ends(k).includes(n))W.segs.delete(k);W.eq=W.eq.filter(e=>!(e.s||[]).some(k=>ends(k).includes(n))&&!(e.a||[]).some(w=>w.includes(n)));delete W.pts[n];W.pret=null;W.sti=null;finish(op);fx("Pushed home: no second point")}
/* ---- the stretchy angle ----
   ["stretch",{pairs:[[w1,w2],...]}]: a pretend figure would make two angles equal (Proposition 5 on a pretend triangle,
   say). The engine picks the listed pair that differs most. The learner drags the smaller angle onto the bigger one: it
   sits inside, and a red slice shows what is missing. (27 Nov 2026) Angles don't stretch, so the learner closes the red
   slice by putting the figure right: they swing the slice's far edge in towards the gem, and the move that comes next
   in the proof (a pretend point going home, its bowed line straightening, or a line swinging back) runs with it, step
   for step (`stFollow`, `stAt`). The red slice is always the live difference of the two angles, scaled by (1 - t), so
   it is gone exactly when the figure is right. Let go part way and it stays there; close it and both moves finish. */
function stPick(op){let best=null;for(const[a,b]of op.pairs){if(![...a,...b].every(n=>W.pts[n]))continue;const ga=gemOf(a),gb=gemOf(b),df=Math.abs(ga.d-gb.d);if(!best||df>best.df)best=ga.d<gb.d?{s:a,b,df}:{s:b,b:a,df}}return best}
const FOLLOW=["straighten","home","raise"];
function stFollow(op){const o=OPS.find(x=>x.i>op.i&&!W.done.has(x.i));return o&&FOLLOW.includes(o.t)?o:null}
function stInit(op,S){if(S.fo!==undefined)return;S.fo=stFollow(op);S.t=0;const fo=S.fo;if(!fo)return;
 if(fo.t==="straighten"){if(W.pret&&W.pret.path)W.pret.s0=W.pret.s;S.D0=W.pts[fo.n].slice()}
 if(fo.t==="home")S.s0=(W.wrongS&&W.wrongS[fo.n])||0;if(fo.t==="raise"){W.raise0=null;raiseAt(fo,0)}stLive(S);S.full0=Math.max(.05,S.full)}
/* the wedge from the points as they are now: the bigger angle carved, the gem inside it, the red slice (1 - t) of the gap */
function stLive(S){if(!S.k)return;const tg=gemOf(S.k.b),g=gemOf(S.k.s);if(![tg.a1,tg.d,g.d].every(Number.isFinite))return;S.V=tg.V;S.t1=tg.a1;S.gd=g.d;S.st=g.d;S.full=Math.max(0,tg.d-g.d);S.td=S.gd+S.full*(1-(S.t||0))}
function stAt(S,t){S.t=t;const fo=S.fo;if(fo){if(fo.t==="straighten")strAt({D0:S.D0},t);else if(fo.t==="home")wrongAt(wrongOf(fo),S.s0*(1-t));else if(fo.t==="raise")raiseAt(fo,t)}stLive(S)}
async function stClose(op){const own=!W.busy;W.busy=true;const S=W.sti,t0=S.t||0,end=S.fo&&S.fo.t==="straighten"&&!(W.pret&&W.pret.path)?.995:1;for(let i=1;i<=6;i++){stAt(S,t0+(end-t0)*i/6);draw();await sleep(FAST?0:22)}
 finish(op);const fo=S.fo;if(!fo){fx("Equal only when the figure is right")}else if(fo.t==="straighten"){strAt({D0:S.D0},1);await strDone(fo)}else if(fo.t==="home")await homeDone(fo);else{raiseAt(fo,1);finish(fo);fx("One straight line")}
 W.sti=null;say("");if(own){W.busy=false;update();check()}else draw()}
function stretchSVG(sc){const S=W.sti;if(!S||!S.placed)return"";stLive(S);if((S.k&&!W.pts[S.k.b[0]])||![S.t1,S.td,S.gd].every(Number.isFinite))return"";const r=GR(),V=S.V,A=k=>[V[0]+r*Math.cos(k),V[1]+r*Math.sin(k)],f=v=>v[0].toFixed(1)+" "+v[1].toFixed(1),e=S.t1+S.st,z=S.t1+S.td;
let h=carveWedge({V,a1:S.t1,d:S.td},sc);if(z-e>.004)h+=`<path d="M${f(V)} L${f(A(e))} A${r} ${r} 0 ${z-e>Math.PI?1:0} 1 ${f(A(z))}Z" fill="#d62728" fill-opacity=".6"/>`;
h+=gemSVG(V,S.t1,S.st,r,S.col,S.st>S.gd+.01?.75:1);if(S.st>S.gd+.01)h+=`<path d="M${f(V)} L${f(A(S.t1))} A${r} ${r} 0 ${S.st>Math.PI?1:0} 1 ${f(A(e))}Z" fill="none" stroke="var(--ink)" stroke-width="${2*sc}" stroke-dasharray="${5*sc} ${4*sc}"/>`;
if(pending(o=>o.t==="stretch").length&&!W.busy&&z-e>.02){const q=A(z-.02);h+=`<circle class="pulse" cx="${q[0]}" cy="${q[1]}" r="10"/>`+arrowSVG(q,A(Math.max(e+.02,z-.6)),sc)}return h}
function stSame(k){if(k&&k.s[0]===k.b[0]&&!W.sti){const g=gemOf(k.s),t=gemOf(k.b);W.sti={V:t.V.slice(),t1:t.a1,gd:g.d,td:t.d,st:g.d,col:gemCol(k.s),placed:true,k}}}
function stHint(n,sc){const k=stPick(n);if(!k)return"";stSame(k);if(W.sti)return"";const g=gemOf(k.s),t=gemOf(k.b),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];return carveWedge(t,sc)+gemSVG(g.V,g.a1,g.d,GR(),gemCol(k.s))+`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="10"/>`+arrowSVG(p,lerp(p,t.V,.75),sc)}
async function stPlace(op,from,k){const own=!W.busy;W.busy=true;W.gemDrag=null;const g=gemOf(k.s),t=gemOf(k.b),S={V:t.V.slice(),t1:t.a1,gd:g.d,td:t.d,st:g.d,col:gemCol(k.s),placed:false,k};
for(let i=1;i<=12;i++){const e=ease(i/12);W.gemDrag={V:lerp(from.V,t.V,Math.min(1,e)),a1:from.a1+nrm(t.a1-from.a1)*e,d:g.d,col:S.col};draw();await sleep(FAST?0:24)}W.gemDrag=null;S.placed=true;W.sti=S;stInit(op,S);say("They would be equal only if the red slice closed. Swing its far edge in.");if(own){W.busy=false}draw()}
/* ---- area tiles ----
   Areas become purple tiles the learner moves; the shape they must match is carved into the page.
   ["morph",{from:[...],to:[...],grab:i}]: the tile slides into a new shape of the same area. Every corner moves in
   step from `from` to `to` as the learner drags corner `grab`, so a top slides along its parallel and a base along its
   line (Props 35–38). It lands with "Same area".
   ["spin",{poly:[...],about:[a,b] or a,to:[...]}]: a copy of the tile turns about the middle of ab (or about a point)
   until it lands on `to`, carved: "It fits exactly" (a diagonal halves a parallelogram, Prop 34).
   Landed tiles stay on show (W.tiles) until a closing frame shades areas or moves the figure. */
const polyStr=q=>q.map(v=>v[0].toFixed(1)+","+v[1].toFixed(1)).join(" ");
function tileSVG(q,sc,col){const c=PAL[col==null?6:col];return`<polygon points="${polyStr(q)}" fill="${c}" fill-opacity=".4" stroke="${c}" stroke-width="${2.2*sc}" stroke-linejoin="round"/>`}
const carvePoly=(q,sc)=>carveSVG("M"+q.map(v=>v[0].toFixed(1)+" "+v[1].toFixed(1)).join(" L")+"Z",sc);
const moQ=(op,t)=>op.from.map((n,i)=>lerp(W.pts[n],W.pts[op.to[i]],t));
const spC=op=>Array.isArray(op.about)?lerp(W.pts[op.about[0]],W.pts[op.about[1]],.5):W.pts[op.about];
const spT=op=>{const c=spC(op);return nrm(angOf(c,W.pts[op.to[0]])-angOf(c,W.pts[op.poly[0]]))};
const spQ=(op,th)=>{const c=spC(op);return op.poly.map(n=>rotP(W.pts[n],c,th))};
function tileLayer(sc){let h="";for(const t of W.tiles||[])h+=tileSVG(t.q,sc,t.c);if(W.won)return h;const idle=!W.drag&&!W.busy;
const mo=pending(o=>o.t==="morph")[0];if(mo){const t=W.mo&&W.mo.i===mo.i?W.mo.t:0,g=mo.grab||0,G=lerp(W.pts[mo.from[g]],W.pts[mo.to[g]],t),T=W.pts[mo.to[g]];h+=carvePoly(mo.to.map(n=>W.pts[n]),sc)+tileSVG(moQ(mo,t),sc,mo.col);if(idle)h+=`<circle class="pulse" cx="${G[0]}" cy="${G[1]}" r="10"/>`+(dist(G,T)>20*sc?arrowSVG(G,lerp(G,T,.8),sc):"")}
const so=pending(o=>o.t==="spin")[0];if(so){const th=W.sp&&W.sp.i===so.i?W.sp.th:0,q=spQ(so,th),c=spC(so),k=q.reduce((b,v,i)=>dist(v,c)>dist(q[b],c)?i:b,0);h+=carvePoly(so.to.map(n=>W.pts[n]),sc)+tileSVG(q,sc,so.col);if(idle)h+=`<circle class="pulse" cx="${q[k][0]}" cy="${q[k][1]}" r="10"/>`+arrowSVG(q[k],rotP(q[k],c,.55*Math.sign(nrm(spT(so)-th)||1)),sc)}return h}
function tileHit(p,q,sc){return inPoly(p,q)||q.some(v=>dist(p,v)<30*sc)}
async function tileDone(op){const own=!W.busy;W.busy=true;W.tiles=W.tiles||[];
if(op.t==="morph"){for(let i=1;i<=4;i++){W.mo.t+=(1-W.mo.t)*i/4;draw();await sleep(FAST?0:20)}W.mo=null;W.tiles.push({n:op.to.join(),q:op.to.map(n=>W.pts[n].slice()),c:op.col});fx("Same area")}
else{const T=spT(op);for(let i=1;i<=4;i++){W.sp.th+=nrm(T-W.sp.th)*i/4;draw();await sleep(FAST?0:20)}W.sp=null;W.tiles=W.tiles.filter(x=>x.n!==op.poly.join());W.tiles.push({n:op.poly.join(),q:op.poly.map(n=>W.pts[n].slice()),c:op.col},{n:op.to.join(),q:op.to.map(n=>W.pts[n].slice()),c:op.col});fx("It fits exactly")}
finish(op);say("");if(own){W.busy=false;update();check()}else draw()}
function tileStart(op){W.tiles=(W.tiles||[]).filter(t=>t.n!==(op.from||op.poly).join())}

/* ---- the string ----
   ["string",{route:["B","A","C"],along:["B","C"]}]: a length of twine lies along the route. The learner pulls its far end:
   it unbends, every piece keeping its length, until it lies straight along the ray from the route's first point through
   along's second point. Where its end lands, against that point, shows which is longer. Strings laid along the same ray
   sit side by side, like rulers. They stay on show. */
function strShape(s,t,off){const P0=W.pts[s.route[0]],dir=angOf(W.pts[s.along[0]],W.pts[s.along[1]]),n=[-Math.sin(dir),Math.cos(dir)],o=(off||0)*t;let q=[P0[0]+n[0]*o,P0[1]+n[1]*o];const out=[q.slice()];
for(let i=1;i<s.route.length;i++){const a=W.pts[s.route[i-1]],b=W.pts[s.route[i]],L=dist(a,b),a0=angOf(a,b),g=a0+nrm(dir-a0)*t;q=[q[0]+L*Math.cos(g),q[1]+L*Math.sin(g)];out.push(q.slice())}return out}
const strLen=s=>s.route.slice(1).reduce((a,n,i)=>a+dist(W.pts[s.route[i]],W.pts[n]),0);
function twine(q,sc,k){const c=["#a0763f","#6f4f26","#c49a5a"][k%3],pl=polyStr(q),e=q[q.length-1];return`<polyline points="${pl}" fill="none" stroke="${c}" stroke-width="${6*sc}" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pl}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="${1.6*sc}" stroke-dasharray="${3*sc} ${4*sc}" stroke-linecap="round"/><circle cx="${e[0].toFixed(1)}" cy="${e[1].toFixed(1)}" r="${5*sc}" fill="${c}" stroke="#fff" stroke-width="${1.2*sc}"/>`}
function strLayer(sc){let h="";for(const s of W.strings||[])h+=twine(strShape(s,1,s.off),sc,s.k);if(W.won)return h;const so=pending(o=>o.t==="string")[0];
if(so){const t=W.sg&&W.sg.i===so.i?W.sg.t:0,q=strShape(so,t,0),A=W.pts[so.along[1]],k=(W.strings||[]).length;h+=`<circle cx="${A[0]}" cy="${A[1]}" r="${13*sc}" fill="none" stroke="var(--c2)" stroke-width="${2*sc}" stroke-dasharray="${3*sc} ${3*sc}"/>`+twine(q,sc,k);
if(!W.drag&&!W.busy){const e=q[q.length-1],f=strShape(so,1,0).pop();h+=`<circle class="pulse" cx="${e[0]}" cy="${e[1]}" r="10"/>`+(dist(e,f)>20*sc?arrowSVG(e,lerp(e,f,.7),sc):"")}}return h}
async function sgDone(op){const own=!W.busy;W.busy=true;for(let i=1;i<=4;i++){W.sg.t+=(1-W.sg.t)*i/4;draw();await sleep(FAST?0:20)}W.sg=null;W.strings=W.strings||[];
const same=W.strings.filter(s=>s.route[0]===op.route[0]&&sk(...s.along)===sk(...op.along)).length,off=same?(same%2?1:-1)*Math.ceil(same/2)*9:0;W.strings.push({route:op.route,along:op.along,k:W.strings.length,off});
const L=strLen(op),R=dist(W.pts[op.along[0]],W.pts[op.along[1]]);finish(op);fx(L>R+2?"Longer":L<R-2?"Shorter":"Just as long");say("");if(own){W.busy=false;update();check()}else draw()}
/* ---- taking pieces out, putting pieces in ----
   ["piece",{pieces:[[...],...],left:[[...],...],dir:"out"|"in",off:[dx,dy],col,leftCol,msg}]: each piece is a tile.
   "out": the learner pulls every piece out of the figure; then the shapes in `left` light up as tiles: what remains
   ("Equal pieces left", Common Notion 3, or `msg`, e.g. "Something is left over" when a part was said to equal the whole).
   "in": each piece waits beside the figure, offset by `off`; the learner drags it into its carved place; then `left`
   lights up (Common Notion 2). */
const pcQ=(pc,k,o)=>pc.pieces[k].map(n=>[W.pts[n][0]+o[0],W.pts[n][1]+o[1]]);
function pcState(op){if(!W.pc||W.pc.i!==op.i)W.pc={i:op.i,k:0,o:op.dir==="in"?(op.off||[0,120]).slice():[0,0]};return W.pc}
function pieceLayer(sc){let h="";const op=pending(o=>o.t==="piece")[0];if(!op||W.won)return h;const S=pcState(op),c=PAL[op.col==null?3:op.col],idle=!W.drag&&!W.busy;
for(let k=0;k<op.pieces.length;k++){if(op.dir==="out"&&k<S.k)continue;const o=k===S.k?S.o:op.dir==="in"?(k<S.k?[0,0]:op.off||[0,120]):[0,0],q=pcQ(op,k,o);
if(op.dir==="in"&&k>=S.k)h+=carvePoly(pcQ(op,k,[0,0]),sc);h+=`<polygon points="${polyStr(q)}" fill="${c}" fill-opacity=".55" stroke="${c}" stroke-width="${2.2*sc}" stroke-linejoin="round"/>`;
if(k===S.k&&idle){const m=q.reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]),to=op.dir==="in"?pcQ(op,k,[0,0]).reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]):[m[0]+(m[0]-W.vb[0]-W.vb[2]/2>0?1:-1)*80*sc,m[1]-50*sc];h+=`<circle class="pulse" cx="${m[0]}" cy="${m[1]}" r="10"/>`+arrowSVG(m,lerp(m,to,.8),sc)}}return h}
async function pcNext(op){const own=!W.busy;W.busy=true;const S=W.pc;
if(op.dir==="out"){const o0=S.o.slice(),L=Math.hypot(...o0)||1;for(let i=1;i<=8;i++){S.o=[o0[0]+o0[0]/L*30*i,o0[1]+o0[1]/L*30*i];draw();await sleep(FAST?0:20)}}else{const o0=S.o.slice();for(let i=1;i<=6;i++){S.o=lerp(o0,[0,0],i/6);draw();await sleep(FAST?0:20)}}
S.k++;S.o=op.dir==="in"?(op.off||[0,120]).slice():[0,0];
if(S.k>=op.pieces.length){const lt=op.left.map(l=>({n:l.join(),q:l.map(n=>W.pts[n].slice()),c:op.leftCol==null?6:op.leftCol}));W.tiles=op.dir==="in"?lt:(W.tiles||[]).filter(x=>!op.pieces.some(pc=>pc.join()===x.n)).concat(lt);W.pc=null;finish(op);fx(op.msg||(op.dir==="out"?"Equal pieces left":"Equal again"))}
say("");if(own){W.busy=false;update();check()}else draw()}
/* ---- sending a pretend point home ----
   ["home","A",{drop:["K"]}]: after a path pretend (`wrong`), the learner drags the point back along its path to where it
   started. Points in `drop` (made only by the pretend figure, such as where tilted lines met) disappear. */
const wrongOf=op=>OPS.find(o=>o.t==="wrong"&&o.n===op.n);
async function homeDone(op){const own=!W.busy;W.busy=true;const wo=wrongOf(op),s0=(W.wrongS&&W.wrongS[op.n])||0;for(let i=1;i<=5;i++){wrongAt(wo,s0*(1-i/5));draw();await sleep(FAST?0:20)}wrongAt(wo,0);
for(const x of op.drop||[]){W.gone.add(x);for(const k of[...W.segs])if(ends(k).includes(x))W.segs.delete(k);W.rays=W.rays.filter(r=>!r.includes(x))}finish(op);fx("Back where it belongs");say("");if(own){W.busy=false;update();check()}else draw()}
/* ---- compressed versions of earlier propositions ----
   The first time a proof uses an earlier proposition, the learner does a compressed version of that proposition's own
   construction (P.mid, from BYID_M): the same idea in a few hands-on moves, built from moves they already know. Repeats of
   the same proposition in that proof are a tap (the quick version); Slower still opens the full construction.
   ["eqtri","C","A","B",pick]: Proposition 1, the way Euclid builds it (26 Nov 2026). A and B flash; the learner grabs
   either end. Then the third corner flashes, and the learner swings that end up round its circle (the circle about the
   other end, through the grabbed one), so the line turns as a radius of it. The other side rises the same way at the
   same time, mirrored about the other end. Both circles light up and trace as the sides turn, and the two sides meet
   where the circles cross. W.e3={i,t,end}: t is how far round (0 to 1), end is the end being swung ("a" or "b").
   ["drop","D","C","A","B"]: drag a line down from C; it lands at the foot on AB (the midpoint, under an equilateral apex).
   ["mk","D","C","A",{f}|{eq:[x,y]}|{min:[x,y],f}]: an automatic helper point on the ray from C through A.
   ["carry","E","A","B","C"]: drag the line BC so B lands on A; E is where C lands (Proposition 2).
   ["angcopy","E",[v,p,q],"A",{len}]: drag the angle at v over to A; it lands turned half a turn, and its arm from A
   is the new line AE (the alternate angle, Proposition 31). */
function eqApex(op){const A=W.pts[op.a],B=W.pts[op.b],q=[rotP(B,A,-Math.PI/3),rotP(B,A,Math.PI/3)];q.sort((x,y)=>x[1]-y[1]);const pk=op.pick||"up";return pk==="up"?q[0]:pk==="down"?q[1]:pk==="right"?(q[0][0]>q[1][0]?q[0]:q[1]):(dist(q[0],W.pts[pk.slice(5)])>dist(q[1],W.pts[pk.slice(5)])?q[0]:q[1])}
function eqTips(op,t){const A=W.pts[op.a],B=W.pts[op.b],X=eqApex(op),ta=nrm(angOf(A,X)-angOf(A,B)),tb=nrm(angOf(B,X)-angOf(B,A));return{A,B,X,ta,tb,pa:rotP(B,A,ta*t),pb:rotP(A,B,tb*t)}}
/* (27 Nov 2026) the drop goes past the line: the learner drags the line from C on through AB and beyond it (dropPast is the
   aim), so the line crosses AB and the perpendicular can be drawn; it is kept as a line through C and its foot. */
const dropPast=op=>{const C=W.pts[op.c],X=dropFoot(op),L=Math.max(1,dist(C,X)),k=Math.max(45,L*.35)/L;return[X[0]+(X[0]-C[0])*k,X[1]+(X[1]-C[1])*k]};
const droppedPast=(op,p,sc)=>{const C=W.pts[op.c],X=dropFoot(op),L=Math.max(1,dist(C,X)),u=[(X[0]-C[0])/L,(X[1]-C[1])/L],along=(p[0]-X[0])*u[0]+(p[1]-X[1])*u[1],off=Math.abs((p[0]-C[0])*u[1]-(p[1]-C[1])*u[0]);return along>18*sc&&off<26*sc};
const dropFoot=op=>{const C=W.pts[op.c],A=W.pts[op.a],B=W.pts[op.b],u=[B[0]-A[0],B[1]-A[1]],L2=u[0]*u[0]+u[1]*u[1],s=((C[0]-A[0])*u[0]+(C[1]-A[1])*u[1])/L2;return[A[0]+u[0]*s,A[1]+u[1]*s]};
const acEnd=op=>{const V=W.pts[op.w[0]],Q=W.pts[op.w[2]],L=dist(V,Q),T=W.pts[op.to],len=op.len||200;return[T[0]+(V[0]-Q[0])/L*len,T[1]+(V[1]-Q[1])/L*len]};
function midLayer(sc){if(W.won)return"";let h="";const idle=!W.drag&&!W.busy,f=v=>v[0].toFixed(1)+" "+v[1].toFixed(1);
const e3=pending(o=>o.t==="eqtri")[0];if(e3){const E=W.e3&&W.e3.i===e3.i?W.e3:null,t=E?E.t:0,T=eqTips(e3,t),r=dist(T.A,T.B);
 if(E&&E.end){for(const C of[T.A,T.B])h+=`<circle cx="${C[0]}" cy="${C[1]}" r="${r}" fill="none" stroke="#e8b840" stroke-opacity=".38" stroke-width="${5*sc}"/><circle cx="${C[0]}" cy="${C[1]}" r="${r}" fill="none" stroke="#f5d27a" stroke-opacity=".7" stroke-width="${1.4*sc}"/>`;
  h+=`<circle class="pulse" cx="${T.X[0]}" cy="${T.X[1]}" r="10"/>`}
 if(t>0)h+=`<path d="M${f(T.B)} A${r} ${r} 0 0 ${T.ta>0?1:0} ${f(T.pa)}" fill="none" stroke="var(--mute)" stroke-width="${1.6*sc}"/><path d="M${f(T.A)} A${r} ${r} 0 0 ${T.tb>0?1:0} ${f(T.pb)}" fill="none" stroke="var(--mute)" stroke-width="${1.6*sc}"/><line x1="${T.A[0]}" y1="${T.A[1]}" x2="${T.pa[0]}" y2="${T.pa[1]}" stroke="var(--ink)" stroke-width="${2*sc}"/><line x1="${T.B[0]}" y1="${T.B[1]}" x2="${T.pb[0]}" y2="${T.pb[1]}" stroke="var(--ink)" stroke-width="${2*sc}"/>`;
 if(idle){if(!E||!E.end){for(const C of[T.A,T.B])h+=`<circle class="pulse" cx="${C[0]}" cy="${C[1]}" r="10"/>`}
  else{const b=E.end==="b",piv=b?T.A:T.B,tip=b?T.pa:T.pb,th=(b?T.ta:T.tb)*(1-t);h+=`<circle class="pulse" cx="${tip[0]}" cy="${tip[1]}" r="10"/>`+arcArrow(piv,tip,th,sc)}}}
/* {from:F}: the line CF is already drawn, so the drop is grabbed at F and pulled on from there (1.10) */const dr=pending(o=>o.t==="drop")[0];if(dr){const C=W.pts[dr.from||dr.c],X=dropPast(dr);if(W.drp&&W.drp.i===dr.i)h+=`<line x1="${C[0]}" y1="${C[1]}" x2="${W.drp.cur[0]}" y2="${W.drp.cur[1]}" stroke="var(--ink)" stroke-width="${2*sc}" stroke-dasharray="${3*sc} ${3*sc}"/>`;else if(idle)h+=`<circle class="pulse" cx="${C[0]}" cy="${C[1]}" r="10"/>`+arrowSVG(C,lerp(C,X,.85),sc)}
const ca=pending(o=>o.t==="carry"&&o.a!==o.b)[0];if(ca){const o=W.ca&&W.ca.i===ca.i?W.ca.o:[0,0],B=W.pts[ca.b],C=W.pts[ca.c],b=[B[0]+o[0],B[1]+o[1]],c=[C[0]+o[0],C[1]+o[1]];h+=`<line x1="${b[0]}" y1="${b[1]}" x2="${c[0]}" y2="${c[1]}" stroke="${PAL[3]}" stroke-width="${5*sc}" stroke-linecap="round" stroke-opacity=".8"/>`;if(idle){h+=`<circle class="pulse" cx="${b[0]}" cy="${b[1]}" r="10"/>`+arrowSVG(b,lerp(b,W.pts[ca.a],.85),sc)}}
const ac=pending(o=>o.t==="angcopy")[0];if(ac&&idle&&!W.gemDrag){const g=gemOf(ac.w),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];h+=gemSVG(g.V,g.a1,g.d,GR(),gemCol(ac.w))+`<circle class="pulse" cx="${p[0]}" cy="${p[1]}" r="10"/>`+arrowSVG(p,lerp(p,W.pts[ac.to],.75),sc)}
return h}
function midFx(op,txt){if(op.midEnd)fxP(op.midEnd);else if(txt)fx(txt)}
async function e3Done(op){const own=!W.busy;W.busy=true;for(let i=1;i<=4;i++){W.e3.t+=(1-W.e3.t)*i/4;draw();await sleep(FAST?0:20)}W.e3=null;W.pts[op.n]=eqApex(op);W.segs.add(sk(op.a,op.n));W.segs.add(sk(op.b,op.n));W.flash=op.n;finish(op);midFx(op,"Equilateral");say("");if(own){W.busy=false;update();check()}else draw()}
function drDone(op){W.drp=null;if(!W.pts[op.n])W.pts[op.n]=dropFoot(op);W.segs.add(sk(op.c,op.n));if(!W.rays.some(r=>r[0]===op.c&&r[1]===op.n))W.rays.push([op.c,op.n]);W.flash=op.n;finish(op);midFx(op,"");say("")}
async function caDone(op){const own=!W.busy;W.busy=true;const o0=W.ca.o.slice(),A=W.pts[op.a],B=W.pts[op.b],to=[A[0]-B[0],A[1]-B[1]];for(let i=1;i<=5;i++){W.ca.o=lerp(o0,to,i/5);draw();await sleep(FAST?0:20)}W.ca=null;const C=W.pts[op.c];W.pts[op.n]=[C[0]+to[0],C[1]+to[1]];W.segs.add(sk(op.a,op.n));W.eq.push({s:[sk(op.b,op.c),sk(op.a,op.n)],a:[]});finish(op);midFx(op,"Equal lines");say("");if(own){W.busy=false;update();check()}else draw()}
async function acDone(op,from){const own=!W.busy;W.busy=true;W.gemDrag=null;const g=gemOf(op.w),T=W.pts[op.to],col=gemCol(op.w),gi={V:from.V.slice(),a1:from.a1,d:g.d,col,tgt:{V:T.slice(),a1:g.a1+Math.PI,d:g.d}};W.gemIns=(W.gemIns||[]).filter(x=>dist(x.tgt.V,T)>1);W.gemIns.push(gi);
for(let i=1;i<=14;i++){const e=ease(i/14);gi.V=lerp(from.V,T,Math.min(1,e));gi.a1=from.a1+Math.PI*e;draw();await sleep(FAST?0:24)}gi.V=T.slice();gi.a1=g.a1+Math.PI;gi.eq=true;W.pts[op.n]=acEnd(op);W.segs.add(sk(op.to,op.n));finish(op);midFx(op,"Equal angles: a parallel");say("");if(own){W.busy=false;update();check()}else draw()}
function colorPlan(){const seg=new Map(),cp={seg,eqA:[],wed:new Map(),poly:new Map(),path:new Map(),tri:null,moved:null};let n=0;const opp=(p,q)=>seg.get(sk(p,q));
W.eq.forEach(e=>{if(e.s&&e.s.length){const h=n++;e.s.forEach(k=>{if(!seg.has(k))seg.set(k,h)})}});
if((W.pinkSegs&&W.pinkSegs.size)||(W.extra&&W.extra.length))cp.moved=n++;
W.eq.forEach((e,i)=>{if(e.a&&e.a.length){let h;for(const[v,p,q]of e.a){const x=opp(p,q);if(x!==undefined){h=x;break}}cp.eqA[i]=h!==undefined?h:n++}});
let g=0;const grp=(list,key,val,tint)=>{const cnt=new Map();for(const x of list){const k=key(x);if(k===null)continue;cnt.set(k,(cnt.get(k)||0)+1)}for(const x of list){const k=key(x);if(k===null||val.has(k))continue;val.set(k,cnt.get(k)>1?tint(x,k):GREYS[g++%3])}};
if(W.wedges)grp(W.wedges,w=>String(w.col),cp.wed,(w,k)=>{let h;for(const x of W.wedges)if(String(x.col)===k){const o=opp(x.p,x.q);if(o!==undefined){h=o;break}}return softC(PAL[(h!==undefined?h:n++)%10])});
if(W.polys)grp(W.polys,x=>x[1]<0?null:x[1],cp.poly,()=>PAL[n++%10]);
if(W.paths)grp(W.paths,x=>x[1],cp.path,()=>PAL[n++%10]);
if(W.tris)cp.tri=PAL[n++%10];return cp}
function eqStyle(k){if(W.uc[k]!==undefined){const i=W.uc[k];return`style="stroke:${PAL[i%10]};stroke-width:6;stroke-dasharray:${DASH[i%3]}"`}const h=W._cp&&W._cp.seg.get(k);if(h!==undefined)return`style="stroke:${PAL[h%10]};stroke-width:6;stroke-dasharray:${DASH[h%3]}"`;return""}
function slowerState(){const b=$("slower");if(!b||!P||P.kind!=="play"||!W)return;const n=nextOp(),ok=!!(n&&n.prop&&BYID[n.prop]&&BYID[n.prop].ops&&!W.busy&&!W.won);b.disabled=!ok;b.title=ok?`Do Proposition ${n.prop} step by step`:"Only for steps that use a short version of an earlier proposition"}
const opSig=o=>JSON.stringify(o,(k,v)=>k==="i"?undefined:v);
function slower(){if(W.busy||W.won)return;const n=nextOp();if(!n||!n.prop)return;const old=[...W.done].map(i=>opSig(OPS[i]));FULLSET.add(n.path);buildOps();const used=new Set();W.done=new Set();for(const s of old){const j=OPS.findIndex((o,k)=>!used.has(k)&&opSig(o)===s);if(j>=0){used.add(j);W.done.add(j)}}usesBar();update();say(`Step by step: Proposition ${n.prop}.`)}
function progress(){slowerState();const n=nextOp();setTxt("prg",W.won?"Done!":(n?"Next: "+describe(n):"Keep going…"))}
function describe(o){if(o.t==="hmerge")return o.say||"drag the half-circle onto the bowl";if(o.t==="smatch")return`drag ${o.s1.join("")} onto ${o.s2.join("")}: touch an end to an end and swing it on`;if(o.t==="lift")return`pull triangle ${o.tri.map(k=>(W.labAs&&W.labAs[k])||k).join("")} out of the figure`;if(o.t==="pretend")return`pretend: pull ${o.n} out of ${o.home} to a new spot`;if(o.t==="straighten")return"press the bowed line flat";if(o.t==="eqtri"){const E=W.e3&&W.e3.i===o.i?W.e3:null;if(unlab(o.a)||unlab(o.b))return E&&E.end?"swing the end round its circle up to the flashing point":"grab either flashing end of the line";return E&&E.end?`swing ${E.end==="b"?o.b:o.a} round its circle to the flashing point: ${E.end==="b"?o.a+o.b:o.b+o.a} turns about ${E.end==="b"?o.a:o.b}`:`grab ${o.a} or ${o.b}, the flashing ends of the line`}if(o.t==="drop")return o.from&&!unlab(o.from)?`pull the line on from ${o.from}, through ${o.a}${o.b} and past it`:`drop a line down from ${o.c}, through ${o.a}${o.b} and past it`;if(o.t==="carry")return[o.a,o.b,o.c].some(unlab)?"carry the glowing line across, onto the glowing point":`carry the line ${o.b}${o.c} so ${o.b} lands on ${o.a}`;if(o.t==="angcopy")return`drag the angle at ${o.w[0]} over to ${o.to}: it lands turned round`;if(o.t==="piece")return o.dir==="in"?"drag the piece into its carved place":"pull the piece out of the figure";if(o.t==="home")return`drag ${o.n} back to where it started`;if(o.t==="morph")return"drag the glowing corner: slide the shape into the carved one";if(o.t==="spin")return"turn the copy round until it drops into the carved half";if(o.t==="string")return`pull the string ${o.route.join("")} straight along ${o.along.join("")}`;if(o.t==="stretch"){const k=stPick(o);return W.sti&&W.sti.placed?"pull the edge of the angle wider, to close the red slice":k?`drag the angle ${gemName(k.s)} onto the angle ${gemName(k.b)}`:""}if(o.t==="hollow"){const l=gemLeft(o);return`drag the angle${l.length>1?"s":""} ${l.map(gemName).join(" and ")} into the ${o.shape?gemName(o.shape)+"-shaped ":""}hollow`}if(o.t==="gemin")return`drag the angle ${gemName(o.gem)} onto the angle ${gemName(o.to)}`;if(o.t==="wcmp")return W.wc&&W.wc.st?"drag the outlined angle onto the pieces":"pull the shaded pieces out of the figure";if(o.t==="tapseg")return`tap the line ${o.s.join("")}`;if(o.t==="spinw")return`turn the angle ${o.w[1]}${o.w[0]}${o.w[2]} about ${o.w[0]} onto ${o.to[1]}${o.to[0]}${o.to[2]}`;if(o.t==="turn")return`grab ${o.tri.find(k=>k!==o.piv)} and turn triangle ${o.tri.join("")} about ${o.piv} onto ${o.to.join("")}`;if(o.t==="rmark"||o.t==="wmark")return`tap inside the angle ${o.w[1]}${o.w[0]}${o.w[2]}`;if(o.t==="tapang")return`tap inside the angle ${o.w[1]}${o.w[0]}${o.w[2]}`;if(o.t==="raise")return`swing ${o.n} up to ${o.to}`;if(o.t==="flip")return`drag ${o.a1[1]} onto ${o.a2[1]} to turn the triangle over`;if(o.t==="amatch"){const L=k=>(W.labAs&&W.labAs[k])||k;return`drag the shaded angle at ${L(o.a1[0])} onto the angle at ${L(o.a2[0])}`};if(o.t==="push")return`push the angle at ${o.c}: swing ${o.c}${o.n} round onto ${o.c}${o.a}`;if(o.prop&&MAC.includes(o.t))return`tap the glow to ${SHORT[o.prop].toLowerCase()} (Prop ${o.prop})`;if(o.t==="lay"&&o.ns)return o.all?"drag the parallelogram to the glowing spot":`drag the parallelogram so ${o.tri[0]} lands on ${o.to[0]}`;if(["a","b","c","p","o","tt","d","e","n"].some(k=>typeof o[k]==="string"&&unlab(o[k])))return o.t==="line"?"join the two glowing points":o.t==="circ"?"sweep the glowing point round until the arc crosses what it needs to":o.t==="ext"?"pull the glowing line outward":o.t==="place"?"tap the glowing line where the new point goes":o.t==="rot"?"swing the glowing line round onto the other line":"follow the glowing parts";return o.t==="line"?(o.pv?`slide the line along its circle to ${o.b}`:`drag ${o.a} to ${o.b}`):o.t==="circ"?`sweep ${o.p} round ${o.c} until the arc crosses what it needs to`:o.t==="ext"?`pull the whole line ${o.o}${o.tt} outward`:o.t==="tri"?"tap the dotted triangle":o.t==="place"?`tap where you want ${o.n}`:o.t==="rot"?`swing ${o.a}${o.b} round ${o.c} onto ${o.d}${o.e}`:o.t==="wrong"?`pretend: drag ${o.n} along the arrow`:o.t==="lay"?`drag triangle ${o.tri.join("")} so ${o.tri[0]} lands on ${o.to[0]}`:""}
function update(){if(P.kind==="play")resolve();draw();usesBar();if(W&&W.flash&&!W.busy&&!FAST){const f=W.flash;clearTimeout(W._ft);W._ft=setTimeout(()=>{if(W&&W.flash===f&&!W.busy){W.flash=null;draw()}},900)}}
/* ---- view ---- */
function setVB(v){W.vb=v;svg.setAttribute("viewBox",v.map(x=>+x.toFixed(2)).join(" "));syncVB()}
function tweenVB(to){if(FAST||typeof requestAnimationFrame==="undefined")return setVB(to);const from=W.vb.slice();let i=0;(function s(){i++;const t=i/14,k=t*t*(3-2*t);setVB(from.map((x,j)=>x+(to[j]-x)*k));if(i<14)requestAnimationFrame(s);else if(W&&P&&P.kind!=="read")draw()})()}
function fit(){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const add=(x,y)=>{x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)},TD=tidy();for(const k in W.pts)if(k!=="cur"&&kept(k)&&!TD.TH.has(k)&&!/^s\d+$/.test(k))add(...W.pts[k]);for(const c of W.circs||[])if(!W.keep&&!c.hide&&!TD.circ(c)&&c.cov.some(v=>v)){const o=W.pts[c.c];add(o[0]-c.r,o[1]-c.r);add(o[0]+c.r,o[1]+c.r)}
if(P.hollows&&P.kind==="play")for(const H of Object.values(P.hollows)){add(H.at[0]-H.r,H.at[1]-H.r);add(H.at[0]+H.r,H.at[1]+H.r)}if(P.hollow&&P.kind==="play"){const H=P.hollow;add(H.at[0]-H.r,H.at[1]-(H.full?H.r:0));add(H.at[0]+H.r,H.at[1]+H.r)}let w=x1-x0+90,h=y1-y0+90;const k=Math.max(w/640,h/420,.4);w=k*640;h=k*420;tweenVB([(x0+x1)/2-w/2,(y0+y1)/2-h/2,w,h])}
function zoom(f,cx,cy){const v=W.vb,w=v[2]*f,h=v[3]*f;if(w<80||w>8000)return;const x=cx===undefined?v[0]+v[2]/2:cx,y=cy===undefined?v[1]+v[3]/2:cy;setVB([x-(x-v[0])*f,y-(y-v[1])*f,w,h]);draw()}
/* ---- gestures ---- */
let RECT=null;function xy(e){const r=RECT||svg.getBoundingClientRect(),v=W.dmap&&W.drag?W.dmap:W.vb;return[v[0]+(e.clientX-r.left)*v[2]/r.width,v[1]+(e.clientY-r.top)*v[3]/r.height]}
/* finger size (1 Dec 2026): on a touch screen every grab and snap distance is at least about 24 screen pixels, the radius
   of Apple's 44-point target, however small the figure is drawn (a phone, a lock plate). FING multiplies the drawing's own
   distances; it is set at each pointerdown and stays 1 for a mouse. */
let FING=1;function fingerK(e){if(e.pointerType!=="touch"&&e.pointerType!=="pen")return FING=1;const w=(RECT||svg.getBoundingClientRect()).width||640;return FING=Math.max(1,Math.min(2,24*640/(34*w)))}
function near(p,skip){let b=null,bd=34*W.vb[2]/640*FING;const gp=greyPts();for(const id in W.pts){if(id===skip||gp.has(id)||id==="cur")continue;const d=dist(W.pts[id],p);if(d<bd){bd=d;b=id}}return b}
function placePos(op,tap){if(op.on){const A=W.pts[op.on[0]],B=W.pts[op.on[1]];if(!A||!B)return null;let s=op.pt===undefined?.5:op.pt;if(tap){const d=[B[0]-A[0],B[1]-A[1]];s=((tap[0]-A[0])*d[0]+(tap[1]-A[1])*d[1])/(d[0]*d[0]+d[1]*d[1]);s=Math.max(.12,Math.min(.88,s))}
const at=s=>[A[0]+s*(B[0]-A[0]),A[1]+s*(B[1]-A[1])];if(op.cap){const C=W.pts[op.cap[0]],R=Math.min(...op.cap[1].map(n=>dist(C,W.pts[n])))-6;while(s>.12&&dist(C,at(s))>R)s-=.01}return at(s)}return tap?tap.slice():op.rec}
function placeOK(op,q){if(!op.free||!op.away)return true;const a=W.pts[op.line[0]],b=W.pts[op.line[1]],s=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);return s(q)*s(W.pts[op.away])<0}
function pending(f){return OPS.filter(o=>!W.done.has(o.i)&&!auto(o)&&ready(o)&&f(o))}
const inPoly=(p,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){if(((q[i][1]>p[1])!==(q[j][1]>p[1]))&&(p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0]))c=!c}return c};
const inTri=(p,a,b,c)=>{const s=(p1,p2,p3)=>(p1[0]-p3[0])*(p2[1]-p3[1])-(p2[0]-p3[0])*(p1[1]-p3[1]),d1=s(p,a,b),d2=s(p,b,c),d3=s(p,c,a);return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))};
function slideDown(e,p){if(P.pre&&!pmAll())return pmDown(e,p);const sc=W.vb[2]/640;let m=null;for(const t of["ABC","DEF"]){const q=t.split("").map(k=>W.pts[k]);if(inTri(p,...q))m=t}
if(!m){W.pan={x:e.clientX,y:e.clientY,vb:W.vb.slice()};svg.setPointerCapture(e.pointerId);return}
svg.setPointerCapture(e.pointerId);if(W.sl.aligned){W.drag={mode:"slide",m,last:p};return}
const pv=W.sl.pivot;if(pv&&!m.includes(pv)&&W.sl.mover!==m){say("Swing the triangle that is already attached.");return}
W.drag={mode:"slide",m,last:p,start:p}}
function slideMove(p){const d=W.drag,sc=W.vb[2]/640,mv=d.m.split(""),pa={A:"D",B:"E",C:"F",D:"A",E:"B",F:"C"};
const shift=(dx,dy)=>{for(const k of mv){W.pts[k][0]+=dx;W.pts[k][1]+=dy}};
if(W.sl.aligned){shift(p[0]-d.last[0],p[1]-d.last[1]);d.last=p;let best=null,bd=1e9;for(const k of mv){const t=pa[k],dd=dist(W.pts[k],W.pts[t]);if(dd<bd){bd=dd;best=k}}if(bd<24*sc){const t=pa[best];shift(W.pts[t][0]-W.pts[best][0],W.pts[t][1]-W.pts[best][1])}draw();return}
if(!W.sl.pivot){shift(p[0]-d.last[0],p[1]-d.last[1]);d.last=p;let best=null,bd=1e9;for(const k of mv){const dd=dist(W.pts[k],W.pts[pa[k]]);if(dd<bd){bd=dd;best=k}}
if(bd<26*sc){const t=pa[best];shift(W.pts[t][0]-W.pts[best][0],W.pts[t][1]-W.pts[best][1]);W.sl.pivot=best;W.sl.mover=d.m;d.start=p;d.last=p;say("Clicked into place. Now swing the triangle round the glowing corner.")}}
else{const c=W.pts[W.sl.pivot],a0=angOf(c,d.last),a1=angOf(c,p),dl=nrm(a1-a0);for(const k of mv)if(k!==W.sl.pivot)W.pts[k]=rotP(W.pts[k],c,dl);d.last=p;
const others=mv.filter(k=>k!==W.sl.pivot);let best=null,bd=1e9;for(const k of others){const dd=dist(W.pts[k],W.pts[pa[k]]);if(dd<bd){bd=dd;best=k}}if(best&&bd<16*sc){const t=pa[best],th=nrm(angOf(c,W.pts[t])-angOf(c,W.pts[best]));for(const j of others)W.pts[j]=rotP(W.pts[j],c,th);W.sl.matched=true;W.sl.aligned=true;slideWin()}}
draw()}
async function slideWin(){W.drag=null;const first=!W.won;W.won=true;W.sl.pivot=null;say("");draw();if(first){markDone();fx(P.winTxt);toGame({won:1,txt:P.winTxt});$("done").innerHTML=`<div class="card"><b>${P.winTxt}</b><div class="sub">Tap the figure to start again.</div></div>`}renderSteps()}
/* while a finger is down the hints stand still (the move is under way), so the phone spends each frame on the drag */
const HOLD=on=>{const st=svg.parentNode;if(st)st.classList.toggle("held",on)};
/* pinch to zoom (1 Dec 2026): two fingers on the figure zoom it about the point between them; a move that was under way
   when the second finger came down is dropped. Registered before the drag handlers so it can keep them out. */
const PINP=new Map();let PINCH=null;
svg.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch"||!W||!P||P.kind==="read")return;PINP.set(e.pointerId,[e.clientX,e.clientY]);if(PINP.size!==2)return;e.stopImmediatePropagation();e.preventDefault();
 if(W.drag||W.pan){W.drag=null;W.pan=null;W.ghost=null;delete W.pts.cur;W.dmap=null;W.followed=false}const[a,b]=[...PINP.values()];PINCH={d0:Math.hypot(a[0]-b[0],a[1]-b[1])||1,vb:W.vb.slice()};draw()},true);
svg.addEventListener("pointermove",e=>{if(!PINP.has(e.pointerId))return;PINP.set(e.pointerId,[e.clientX,e.clientY]);if(!PINCH)return;e.stopImmediatePropagation();
 const[a,b]=[...PINP.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1])||1,v=PINCH.vb,f=PINCH.d0/d,w=v[2]*f,h=v[3]*f;if(w<80||w>8000)return;
 const r=svg.getBoundingClientRect(),u=((a[0]+b[0])/2-r.left)/r.width,t=((a[1]+b[1])/2-r.top)/r.height;setVB([v[0]+u*v[2]-u*w,v[1]+t*v[3]-t*h,w,h]);draw()},true);
const pinchUp=e=>{if(!PINP.delete(e.pointerId))return;if(PINCH){e.stopImmediatePropagation();if(PINP.size<2)PINCH=null}};
svg.addEventListener("pointerup",pinchUp,true);svg.addEventListener("pointercancel",pinchUp,true);
svg.addEventListener("pointerdown",()=>{RECT=svg.getBoundingClientRect();HOLD(true)},true);
svg.addEventListener("pointerdown",e=>{if(P.kind==="read")return;if(W.hl){if(W._skip)W._skip();else W._hurry=true;return}if(W.busy)return;if(W.won){load(P.id);return}const p=xy(e);if(P.kind==="slide")return slideDown(e,p);fingerK(e);const id=near(p),sc=W.vb[2]/640*FING;
const ly=pending(o=>o.t==="lay")[0];if(ly&&inPoly(p,ly.tri.map(k=>W.pts[k]))){svg.setPointerCapture(e.pointerId);W.drag={mode:"lay",op:ly,start:p,off:[0,0]};W.ghost=layImg(ly,[0,0],0);say("");draw();return}
const wr=pending(o=>o.t==="wrong")[0];if(wr){const a=W.pts[wr.n]||wr.path(W,0);if(dist(a,p)<30*sc){svg.setPointerCapture(e.pointerId);wrongInit(wr);W.drag={mode:"wrong",op:wr,s:0};say("");draw();return}}
const fl=pending(o=>o.t==="flip")[0];if(fl){for(const[s,t]of[[fl.a1,fl.a2],[fl.a2,fl.a1]])if(dist(p,W.pts[s[1]])<32*sc){svg.setPointerCapture(e.pointerId);W.drag={mode:"flip",op:fl,src:s,tgt:t,start:p,t:0};say("");draw();return}}
const smo=pending(o=>o.t==="smatch")[0];if(smo){for(const[s,t]of[[smo.s1,smo.s2],[smo.s2,smo.s1]])if(distSeg(p,W.pts[s[0]],W.pts[s[1]])<20*sc){svg.setPointerCapture(e.pointerId);W.drag=W.smg=smStart(s,t,p,smo.col||0,()=>{finish(smo);fx("Equal lines");say("");update();check()});say("");draw();return}}
const lfo=pending(o=>o.t==="lift")[0];if(lfo&&inTri(p,...lfo.tri.map(k=>W.pts[k]))){svg.setPointerCapture(e.pointerId);W.drag={mode:"lift",op:lfo,start:p,off:[0,0]};W.liftG=liftImg(lfo,[0,0],0);say("");draw();return}
const e3o=pending(o=>o.t==="eqtri")[0];if(e3o){const E=W.e3&&W.e3.i===e3o.i?W.e3:null,t=E?E.t:0,T=eqTips(e3o,t),dB=Math.min(dist(p,T.pa),dist(p,T.B)),dA=Math.min(dist(p,T.pb),dist(p,T.A)),end=Math.min(dA,dB)>36*sc?null:dB<=dA?"b":"a";
 if(end){svg.setPointerCapture(e.pointerId);W.e3={i:e3o.i,t,end};W.drag={mode:"e3",op:e3o};say("");draw();return}}
const dro=pending(o=>o.t==="drop")[0];if(dro&&dist(p,W.pts[dro.from||dro.c])<34*sc){svg.setPointerCapture(e.pointerId);W.drp={i:dro.i,cur:p};W.drag={mode:"dr",op:dro};say("");draw();return}
const cao=pending(o=>o.t==="carry"&&o.a!==o.b)[0];if(cao){const o=W.ca&&W.ca.i===cao.i?W.ca.o:[0,0],B=W.pts[cao.b],C=W.pts[cao.c];if(distSeg(p,[B[0]+o[0],B[1]+o[1]],[C[0]+o[0],C[1]+o[1]])<20*sc){svg.setPointerCapture(e.pointerId);W.ca={i:cao.i,o};W.drag={mode:"ca",op:cao,p0:p,o0:o.slice()};say("");draw();return}}
const aco=pending(o=>o.t==="angcopy")[0];if(aco){const g=gemOf(aco.w);if(dist(p,g.V)<GR()*1.05&&(dist(p,g.V)<10*sc||m2(angOf(g.V,p)-g.a1)<=g.d)){svg.setPointerCapture(e.pointerId);W.drag={mode:"ac",op:aco,start:p,g};W.gemDrag={V:g.V.slice(),a1:g.a1,d:g.d,col:gemCol(aco.w)};say("");draw();return}}
const pco=pending(o=>o.t==="piece")[0];if(pco){const S=pcState(pco),q=pcQ(pco,S.k,S.o);if(tileHit(p,q,sc)){svg.setPointerCapture(e.pointerId);W.drag={mode:"pc",op:pco,p0:p,o0:S.o.slice()};say("");draw();return}}
const hmo=pending(o=>o.t==="home")[0];if(hmo&&dist(p,W.pts[hmo.n])<34*sc){svg.setPointerCapture(e.pointerId);W.drag={mode:"hm",op:hmo,wo:wrongOf(hmo),s0:(W.wrongS&&W.wrongS[hmo.n])||0};say("");draw();return}
const moo=pending(o=>o.t==="morph")[0];if(moo){const t=W.mo&&W.mo.i===moo.i?W.mo.t:0;if(tileHit(p,moQ(moo,t),sc)){svg.setPointerCapture(e.pointerId);tileStart(moo);W.mo={i:moo.i,t};W.drag={mode:"mo",op:moo,p0:p,t0:t};say("");draw();return}}
const spo2=pending(o=>o.t==="spin")[0];if(spo2){const th=W.sp&&W.sp.i===spo2.i?W.sp.th:0;if(tileHit(p,spQ(spo2,th),sc)){svg.setPointerCapture(e.pointerId);W.sp={i:spo2.i,th};W.drag={mode:"sp",op:spo2,prev:angOf(spC(spo2),p)};say("");draw();return}}
const sgo=pending(o=>o.t==="string")[0];if(sgo){const t=W.sg&&W.sg.i===sgo.i?W.sg.t:0,q=strShape(sgo,t,0),en=q[q.length-1];if(dist(p,en)<32*sc||q.some((v,i)=>i&&distSeg(p,q[i-1],v)<12*sc)){svg.setPointerCapture(e.pointerId);W.sg={i:sgo.i,t};W.drag={mode:"sg",op:sgo,p0:p,t0:t};say("");draw();return}}
const pro=pending(o=>o.t==="pretend")[0];if(pro&&dist(p,W.pts[pro.home])<36*sc){svg.setPointerCapture(e.pointerId);W.pret={n:pro.n,rods:pro.rods,home:pro.home};W.pts[pro.n]=W.pts[pro.home].slice();pretEq(pro);W.drag={mode:"pret",op:pro};say("");draw();return}
const sto=pending(o=>o.t==="straighten")[0];if(sto){const i=bowGrab(p,sc);if(i>=0){svg.setPointerCapture(e.pointerId);const R=rodsNow()[i],A=W.pts[R.r[0]],D0=W.pts[sto.n].slice(),L=dist(A,D0),n0=[-(D0[1]-A[1])/L,(D0[0]-A[0])/L],s0=(p[0]-A[0])*n0[0]+(p[1]-A[1])*n0[1],n=s0<0?[-n0[0],-n0[1]]:n0,h0=Math.max(8*sc,Math.abs(s0));if(W.pret.path)W.pret.s0=W.pret.s;W.drag={mode:"str",op:sto,A,D0,h0,n};say("");draw();return}}
const sto2=pending(o=>o.t==="stretch")[0];if(sto2){stSame(stPick(sto2));if(!(W.sti&&W.sti.placed)){const k=stPick(sto2),g=k&&gemOf(k.s);if(g&&dist(p,g.V)<GR()*1.05&&(dist(p,g.V)<10*sc||m2(angOf(g.V,p)-g.a1)<=g.d)){svg.setPointerCapture(e.pointerId);W.drag={mode:"stg",op:sto2,k,start:p,g};W.gemDrag={V:g.V.slice(),a1:g.a1,d:g.d,col:gemCol(k.s)};say("");draw();return}}else{const S=W.sti;stInit(sto2,S);stLive(S);if(dist(p,S.V)<GR()*1.25&&m2(angOf(S.V,p)-S.t1)<=S.td+.3){svg.setPointerCapture(e.pointerId);W.drag={mode:"stw",op:sto2,V:S.V.slice(),t1:S.t1,a0:m2(angOf(S.V,p)-S.t1),t0:S.t||0,red:Math.max(.05,S.td-S.gd)}; /* sweeping the pointer across the red slice as it is now closes it */say("");draw();return}}}
const hgo=pending(o=>o.t==="hmerge")[0];if(hgo){const S=hpos(hgo.src),R=P.hollows[hgo.src].r;if(dist(p,S)<R*1.15){svg.setPointerCapture(e.pointerId);W.drag={mode:"hmg",op:hgo,p0:p,s0:S.slice()};say("");draw();return}}
const gmo=pending(o=>o.t==="hollow"||o.t==="gemin")[0];if(gmo){const w=gemHit(p,gmo);if(w){svg.setPointerCapture(e.pointerId);const g=gemOf(w);W.drag={mode:"gem",op:gmo,w,start:p,g};W.gemDrag={V:g.V.slice(),a1:g.a1,d:g.d,col:gemCol(w)};say("");draw();return}}
const wco=pending(o=>o.t==="wcmp")[0];if(wco){W.wc=W.wc||{st:0,oa:[0,0],ob:[0,0]};const g=W.wc.st?"b":"a";if(wcIn(p,g==="a"?wco.ga:wco.gb,[0,0],sc)){svg.setPointerCapture(e.pointerId);W.drag={mode:"wc",op:wco,g,start:p};say("");draw();return}}
const tso=pending(o=>o.t==="tapseg")[0];if(tso&&distSeg(p,W.pts[tso.s[0]],W.pts[tso.s[1]])<16*sc){finish(tso);say("");update();check();return}
const spo=pending(o=>o.t==="spinw")[0];if(spo&&angHit(p,spo.w,110,sc)){svg.setPointerCapture(e.pointerId);const g=amG(spo.w);W.spg=g;W.drag={mode:"spinw",op:spo,a0:angOf(g.V,p),g0:{...g}};say("");draw();return}
const tro=pending(o=>o.t==="turn")[0];if(tro){const q=tro.tri.map(k=>W.pts[k]);if(tro.tri.some((k,i)=>k!==tro.piv&&dist(p,q[i])<36*sc)||inTri(p,...q)){svg.setPointerCapture(e.pointerId);W.trg=q.map(v=>v.slice());W.drag={mode:"turnt",op:tro,a0:angOf(W.pts[tro.piv],p),q0:q.map(v=>v.slice())};say("");draw();return}}
const rmo=pending(o=>o.t==="rmark"||o.t==="tapang"||o.t==="wmark")[0];if(rmo&&angHit(p,rmo.w,rmo.t==="rmark"?90:rmo.t==="wmark"?140:260,sc)){finish(rmo);if(rmo.t==="rmark")fx("A right angle");say(rmo.t==="tapang"?"ABE = ABD, so the red angle DBE should be nothing at all. Impossible!":"");update();check();return}
const rso=pending(o=>o.t==="raise")[0];if(rso&&(dist(p,W.pts[rso.n])<36*sc||(distSeg(p,W.pts[rso.c],W.pts[rso.n])<22*sc&&dist(p,W.pts[rso.c])>16*sc&&id!==rso.c))){svg.setPointerCapture(e.pointerId);W.raise0=null;raiseAt(rso,0);W.drag={mode:"raise",op:rso};say("");draw();return}
const am=pending(o=>o.t==="amatch")[0];if(am){for(const[s,t]of[[am.a1,am.a2],[am.a2,am.a1]])if(dist(p,W.pts[s[0]])<50*sc){svg.setPointerCapture(e.pointerId);W.amg=amG(s);const tg=amG(t);W.drag={mode:"am",op:am,src:s,tgt:t,start:p,V0:W.amg.V.slice(),x1:W.amg.a1,x2:W.amg.a2,b1:tg.a1,b2:tg.a2};say("");draw();return}}
const pu=pending(o=>o.t==="push")[0];if(pu&&(dist(p,W.pts[pu.n])<34*sc||(distSeg(p,W.pts[pu.c],W.pts[pu.n])<20*sc&&dist(p,W.pts[pu.c])>20*sc))){svg.setPointerCapture(e.pointerId);W.drag={mode:"push",op:pu,D0:W.pts[pu.n].slice(),Am:W.pts[pu.a].slice()};W.wedges=[{v:pu.c,p:"B",q:pu.n,col:0,r:46}];say("");draw();return}
/* a swing: the whole glowing line can be grabbed, its end points and any point on it included; only the pivot is left out. A point with its own move waiting keeps that move. */
const ro=pending(o=>o.t==="rot").find(o=>distSeg(p,W.pts[o.a],W.pts[o.b])<22*sc&&dist(p,W.pts[o.c])>16*sc&&id!==o.c);if(ro&&!(id&&pending(o=>(o.t==="circ"&&o.p===id)||(o.t==="line"&&!o.pv&&(o.a===id||o.b===id))||(o.t==="ext"&&o.tt===id)).length)){svg.setPointerCapture(e.pointerId);W.drag={mode:"rot",op:ro,a0:angOf(W.pts[ro.c],p),cur:p};say("");draw();return}
const mc=pending(o=>MAC.includes(o.t)).find(o=>macHit(o,p,sc));if(mc){(async()=>{W.busy=true;await macAnim(mc);W.busy=false;finish(mc);fxP(mc.prop);say("");update();check()})();return}
if(!id){const pls=pending(o=>o.t==="place"),cs=pls.filter(o=>o.pickSeg),pl=cs.length?(cs.find(o=>distSeg(p,W.pts[o.on[0]],W.pts[o.on[1]])<24*sc)||null):pls[0];if(pl){const q=placePos(pl,p);if(!placeOK(pl,q))return say("Tap on the shaded side of the line.");W.pts[pl.n]=q;finish(pl);say("");update();check();return}
const tr=pending(o=>o.t==="tri")[0];if(tr&&inTri(p,W.pts[tr.a],W.pts[tr.b],W.pts[tr.c])){finish(tr);fxP(1);say("");update();check();return}
const ex=pending(o=>o.t==="ext").find(o=>{const a=W.pts[o.o],b=W.pts[o.tt],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];return distSeg(p,a,b)<22*sc||dist(p,b)<30*sc||distSeg(p,b,[b[0]+u[0]*100*sc,b[1]+u[1]*100*sc])<24*sc});if(ex){svg.setPointerCapture(e.pointerId);W.drag={mode:"ext",op:ex,cur:p};draw();return}
const sg=[...W.segs,...W.dsegs].find(k=>{const[a,b]=ends(k);return W.pts[a]&&W.pts[b]&&distSeg(p,W.pts[a],W.pts[b])<10*sc}),now=Date.now();
if(sg){if(W.uc[sg]!==undefined){W.uc[sg]=(W.uc[sg]+1)%10;draw();return}if(W.lastClick&&W.lastClick.k===sg&&now-W.lastClick.t<450){const used=new Set(Object.values(W.uc));let i=0;while(used.has(i))i++;W.uc[sg]=i;draw();return}W.lastClick={k:sg,t:now}}
W.pan={x:e.clientX,y:e.clientY,vb:W.vb.slice()};svg.setPointerCapture(e.pointerId);return}
svg.setPointerCapture(e.pointerId);
const c=pending(o=>o.t==="circ"&&o.p===id)[0];if(c){const a=angOf(W.pts[c.c],W.pts[id]);let o=circ(c.c+">"+c.p);if(!o){o={c:c.c,p:c.p,r:dist(W.pts[c.c],W.pts[c.p]),cov:new Uint8Array(360),done:false};W.circs.push(o)}W.drag={mode:"comp",p:id,c:c.c,prev:a,cur:W.pts[id],o,op:c,line:[c.c,"cur"],cls:"h1"};say("");draw();return}
const pv=pending(o=>o.t==="line"&&o.pv).find(o=>W.circs.some(x=>(x.c===o.a||x.c===o.b)&&x.p===id));if(pv){const ctr=W.circs.some(x=>x.c===pv.a&&x.p===id)?pv.a:pv.b,a=angOf(W.pts[ctr],W.pts[id]),o=circ(ctr+">"+id);W.drag={mode:"comp",p:id,c:ctr,prev:a,cur:W.pts[id],o,line:[ctr,"cur"],cls:"h1"};say("");draw();return}
const ex=pending(o=>o.t==="ext"&&o.tt===id)[0];if(ex){W.drag={mode:"ext",op:ex,cur:p};draw();return}
const ln=pending(o=>o.t==="line"&&!o.pv&&(o.a===id||o.b===id))[0];if(ln){W.drag={mode:"line",p:id,cur:p,line:[id,"cur"],cls:"dot",op:ln};W.pts.cur=p;draw();return}
say("That isn’t needed right now. Follow the pulsing parts.");draw()});
svg.addEventListener("pointermove",e=>{if(W.pan){const r=RECT||svg.getBoundingClientRect(),v=W.pan.vb;setVB([v[0]-(e.clientX-W.pan.x)*v[2]/r.width,v[1]-(e.clientY-W.pan.y)*v[3]/r.height,v[2],v[3]]);return}
const d=W.drag;if(!d)return;const p=xy(e);if(d.mode==="sm"){d.last=p;smLoop(d);return}if(d.mode==="slide")return slideMove(p);if(d.mode==="pm")return pmMove(p);
if(d.mode==="lift"){d.off=[p[0]-d.start[0],p[1]-d.start[1]];W.liftG=liftImg(d.op,d.off,0);draw();return}
if(d.mode==="e3"){const T=eqTips(d.op,0),b=W.e3.end==="b",piv=b?T.A:T.B,from=b?T.B:T.A,full=b?T.ta:T.tb,k=nrm(angOf(piv,p)-angOf(piv,from))/full;W.e3.t=Math.max(0,Math.min(1,k));if(W.e3.t>.96){W.drag=null;e3Done(d.op);return}draw();return}
if(d.mode==="dr"){W.drp.cur=p;if(droppedPast(d.op,p,W.vb[2]/640)){W.drag=null;drDone(d.op);update();check();return}draw();return}
if(d.mode==="ca"){W.ca.o=[d.o0[0]+p[0]-d.p0[0],d.o0[1]+p[1]-d.p0[1]];const B=W.pts[d.op.b],A=W.pts[d.op.a];if(dist([B[0]+W.ca.o[0],B[1]+W.ca.o[1]],A)<26*W.vb[2]/640){W.drag=null;caDone(d.op);return}draw();return}
if(d.mode==="ac"){W.gemDrag.V=[d.g.V[0]+p[0]-d.start[0],d.g.V[1]+p[1]-d.start[1]];draw();return}
if(d.mode==="pc"){W.pc.o=[d.o0[0]+p[0]-d.p0[0],d.o0[1]+p[1]-d.p0[1]];const r=Math.hypot(...W.pc.o),sc=W.vb[2]/640;if(d.op.dir==="out"?r>70*sc:r<24*sc){W.drag=null;pcNext(d.op);return}draw();return}
if(d.mode==="hm"){const s=Math.min(d.s0,wrongS(d.wo,p));wrongAt(d.wo,s);if(s<.03){W.drag=null;homeDone(d.op);return}draw();return}
if(d.mode==="mo"){const op=d.op,g=op.grab||0,a=W.pts[op.from[g]],b=W.pts[op.to[g]],v=[b[0]-a[0],b[1]-a[1]],L2=v[0]*v[0]+v[1]*v[1]||1;W.mo.t=Math.max(0,Math.min(1,d.t0+((p[0]-d.p0[0])*v[0]+(p[1]-d.p0[1])*v[1])/L2));if(W.mo.t>.97){W.drag=null;tileDone(op);return}draw();return}
if(d.mode==="sp"){const c=spC(d.op),a=angOf(c,p);W.sp.th+=nrm(a-d.prev);d.prev=a;if(Math.abs(nrm(W.sp.th-spT(d.op)))<.07){W.drag=null;tileDone(d.op);return}draw();return}
if(d.mode==="sg"){const op=d.op,a=strShape(op,0,0).pop(),b=strShape(op,1,0).pop(),v=[b[0]-a[0],b[1]-a[1]],L2=v[0]*v[0]+v[1]*v[1];W.sg.t=L2<4?1:Math.max(0,Math.min(1,d.t0+((p[0]-d.p0[0])*v[0]+(p[1]-d.p0[1])*v[1])/L2));if(W.sg.t>.97){W.drag=null;sgDone(op);return}draw();return}
if(d.mode==="pret"){W.pts[d.op.n]=pretClamp(d.op,p);draw();return}
if(d.mode==="str"){const t=strT(d,p);strAt(d,t);if(t>.97){W.drag=null;(async()=>{W.busy=true;for(let i=1;i<=4;i++){strAt(d,t+(1-t)*i/4);draw();await sleep(FAST?0:20)}await strDone(d.op);W.busy=false;update();check()})();return}draw();return}
if(d.mode==="stg"){W.gemDrag.V=[d.g.V[0]+p[0]-d.start[0],d.g.V[1]+p[1]-d.start[1]];draw();return}
if(d.mode==="stw"){const S=W.sti;let a=m2(angOf(d.V,p)-d.t1);if(a>TAU-.6)a=0;const t=Math.max(0,Math.min(1,d.t0+(1-d.t0)*(d.a0-a)/d.red));stAt(S,Math.min(t,.97));if(t>=.95){W.drag=null;stClose(d.op);return}draw();return}
if(d.mode==="gem"){W.gemDrag.V=[d.g.V[0]+p[0]-d.start[0],d.g.V[1]+p[1]-d.start[1]];draw();return}
if(d.mode==="wc"){W.wc[d.g==="a"?"oa":"ob"]=[p[0]-d.start[0],p[1]-d.start[1]];draw();return}
if(d.mode==="spinw"){const op=d.op,g=d.g0,V=g.V,th=nrm(angOf(V,p)-d.a0),T=nrm(angOf(V,W.pts[op.to[1]])-angOf(V,W.pts[op.w[1]]));W.spg={V,a1:g.a1+th,a2:g.a2+th};if(Math.abs(nrm(th-T))<.1){W.drag=null;(async()=>{W.busy=true;for(let i=1;i<=6;i++){W.spg={V,a1:g.a1+th+nrm(T-th)*i/6,a2:g.a2+th+nrm(T-th)*i/6};draw();await sleep(FAST?0:25)}W.busy=false;finish(op);fx("Equal angles");say("");update();check()})();return}draw();return}
if(d.mode==="turnt"){const op=d.op,P0=W.pts[op.piv],th=nrm(angOf(P0,p)-d.a0),i0=op.tri.findIndex(k=>k!==op.piv),T=nrm(angOf(P0,W.pts[op.to[i0]])-angOf(P0,d.q0[i0]));W.trg=d.q0.map(v=>rotP(v,P0,th));if(Math.abs(nrm(th-T))<.08){W.drag=null;(async()=>{W.busy=true;for(let i=1;i<=6;i++){W.trg=d.q0.map(v=>rotP(v,P0,th+nrm(T-th)*i/6));draw();await sleep(FAST?0:25)}await sleep(FAST?0:350);W.busy=false;finish(op);fx("They fit exactly");say("");update();check()})();return}draw();return}
if(d.mode==="raise"){const op=d.op,B=W.pts[op.c],a0=angOf(B,W.raise0[op.n]),a1=angOf(B,W.pts[op.to]),t=Math.max(0,Math.min(1,nrm(angOf(B,p)-a0)/nrm(a1-a0)));raiseAt(op,t);if(t>.96){W.drag=null;finish(op);fx("One straight line");say("");update();check();return}draw();return}
if(d.mode==="flip"){const a=W.pts[d.src[1]],b=W.pts[d.tgt[1]],L=dist(a,b);d.t=Math.max(0,Math.min(1,((p[0]-d.start[0])*(b[0]-a[0])+(p[1]-d.start[1])*(b[1]-a[1]))/(L*L)));W.flip=flipImg(d.src,d.op,d.t);draw();return}
if(d.mode==="am"){W.amg.V=[d.V0[0]+p[0]-d.start[0],d.V0[1]+p[1]-d.start[1]];const T=W.pts[d.tgt[0]],L2=(T[0]-d.V0[0])**2+(T[1]-d.V0[1])**2,pr=((W.amg.V[0]-d.V0[0])*(T[0]-d.V0[0])+(W.amg.V[1]-d.V0[1])*(T[1]-d.V0[1]))/L2,k=Math.max(0,Math.min(1,(pr-.35)/.3)),f=k*k*(3-2*k);W.amg.a1=d.x1+nrm(d.b1-d.x1)*f;W.amg.a2=d.x2+nrm(d.b2-d.x2)*f;draw();return}
if(d.mode==="push"){const t=pushT(d,p);pushAt(d,t);if(t>.97){W.drag=null;finish(d.op);say("");update();check();return}draw();return}
if(d.mode==="hmg"){W.hpos=W.hpos||{};W.hpos[d.op.src]=[d.s0[0]+p[0]-d.p0[0],d.s0[1]+p[1]-d.p0[1]];if(dist(W.hpos[d.op.src],hpos(d.op.dst))<14*W.vb[2]/640*FING){W.drag=null;hmDone(d.op);return}draw();return}
if(d.mode==="lay"){d.off=[p[0]-d.start[0],p[1]-d.start[1]];W.ghost=layImg(d.op,d.off,0);if(HL.dgk==="lay"&&!_pq){dragPaint();return}}else if(d.mode==="wrong"){d.s=wrongS(d.op,p);wrongAt(d.op,d.s)}else if(d.mode==="line"){d.cur=p;W.pts.cur=p;const was=d.reached;if(!d.reached){const q=near(p,d.p);if(q&&sk(q,d.p)===sk(d.op.a,d.op.b))d.reached=true}if(was===d.reached&&HL.dgk==="line"&&!_pq){dragPaint();return}}else if(d.mode==="ext")d.cur=p;
else if(d.mode==="rot"){const op=d.op,c=W.pts[op.c],th=nrm(angOf(c,p)-d.a0),thT=nrm(angOf(c,W.pts[op.e])-angOf(c,W.pts[op.b]));d.th=th;d.img=[rotP(W.pts[op.a],c,th),rotP(W.pts[op.b],c,th)];
if(Math.abs(nrm(th-thT))<.07){finish(op);const nx=pending(o=>o.t==="rot"&&W.pinkSegs.has(sk(o.a,o.b)))[0];if(nx){W.drag={mode:"rot",op:nx,a0:angOf(W.pts[nx.c],p),cur:p};say(unlab(nx.c)?"Keep going: now it swings round the next point.":`Keep going: now it swings round ${nx.c}.`)}else{W.drag=null;say("Matched!");update();check();return}}}
else{const o=W.pts[d.c],a=angOf(o,p);const dl=nrm(a-d.prev);const n=Math.ceil(Math.abs(dl)*180/Math.PI);for(let i=0;i<=n;i++){const t=d.prev+dl*(n?i/n:0);d.o.cov[Math.floor(((t*180/Math.PI)%360+360)%360)]=1}d.prev=a;d.cur=[o[0]+d.o.r*Math.cos(a),o[1]+d.o.r*Math.sin(a)];W.pts.cur=d.cur;resolve()}
draw()});
svg.addEventListener("pointerup",e=>{if(W.pan){W.pan=null;return}const d=W.drag;if(!d)return;if(d.mode==="sm"){if(!d.ok){smCalc(d,0);smEnd(d,!!(d.piv&&d.near))}return}if(d.mode==="pm"){pmUp(xy(e));return}
if(d.mode==="lift"){W.drag=null;if(Math.hypot(...d.off)>45*W.vb[2]/640){liftAnim(d.op,d.off);return}W.liftG=null;say("Pull the triangle right out of the figure.");draw();return}
if(d.mode==="e3"){W.drag=null;say("Swing it all the way round its circle, to the flashing point where the circles cross.");draw();return}
if(d.mode==="dr"){W.drag=null;W.drp=null;say([d.op.c,d.op.a,d.op.b].some(unlab)?"Drop the line straight down, through the line and past it.":`Drop the line from ${d.op.c} straight down, through ${d.op.a}${d.op.b} and past it.`);draw();return}
if(d.mode==="ca"){W.drag=null;say([d.op.a,d.op.b].some(unlab)?"Carry it all the way, onto the glowing point.":`Carry it so ${d.op.b} lands on ${d.op.a}.`);draw();return}
if(d.mode==="ac"){W.drag=null;const g=W.gemDrag,T=W.pts[d.op.to];if(dist(g.V,T)<50*W.vb[2]/640*FING||dist(xy(e),T)<40*W.vb[2]/640*FING){acDone(d.op,g);return}say(`Drop the angle on ${d.op.to}.`);gemFly(g,d.g.V);return}
if(d.mode==="pc"){W.drag=null;const o0=W.pc.o.slice(),to=d.op.dir==="in"?(d.op.off||[0,120]):[0,0];(async()=>{for(let i=1;i<=6;i++){W.pc.o=lerp(o0,to,i/6);draw();await sleep(FAST?0:20)}say(d.op.dir==="in"?"Drop it right into its place.":"Pull it right out of the figure.");draw()})();return}
if(d.mode==="hm"){W.drag=null;say(`Drag ${d.op.n} all the way back.`);draw();return}
if(d.mode==="mo"||d.mode==="sp"||d.mode==="sg"){W.drag=null;say(d.mode==="mo"?"Drag it all the way into the carved shape.":d.mode==="sp"?"Keep turning it until it drops in.":"Pull it all the way straight.");draw();return}
if(d.mode==="pret"){W.drag=null;const v=pretValid(W.vb[2]/640);if(!v){finish(d.op);say("What if D really fit?");update();check();return}say(v==="far"?"Pull D further out of C.":v==="near"?"Not so close to A or B.":"Put D nearer A or B, so one line has to bow out.");pretBack(d.op);return}
if(d.mode==="str"){W.drag=null;(async()=>{W.busy=true;const D1=W.pts[d.op.n].slice();for(let i=1;i<=8;i++){W.pts[d.op.n]=lerp(D1,d.D0,i/8);draw();await sleep(FAST?0:20)}W.busy=false;say("Press the bow all the way flat.");draw()})();return}
if(d.mode==="stg"){W.drag=null;const g=W.gemDrag,T=gemOf(d.k.b).V;if(dist(g.V,T)<50*W.vb[2]/640*FING||dist(xy(e),T)<40*W.vb[2]/640*FING){stPlace(d.op,g,d.k);return}say(`Drop it on the corner ${d.k.b[0]}.`);gemFly(g,d.g.V);return}
if(d.mode==="stw"){W.drag=null;say("Swing the edge all the way in, until the red slice is gone.");draw();return}
if(d.mode==="gem"){W.drag=null;const g=W.gemDrag,pp=xy(e),op=d.op;if(op.t==="hollow"){const H=holOf(op);if(dist(g.V,H.at)<H.r*1.15||dist(pp,H.at)<H.r*1.1){dropGem(op,d.w,g);return}say("Drop the angle into the hollow.");gemFly(g,d.g.V);return}const T=W.pts[op.to[0]];if(dist(g.V,T)<50*W.vb[2]/640||dist(pp,T)<40*W.vb[2]/640){gemSnap(op,g);return}say(`Drop it on the corner ${op.to[0]}.`);gemFly(g,d.g.V);return}
if(d.mode==="wc"){W.drag=null;const sc=W.vb[2]/640*FING,S=W.wc,op=d.op;if(d.g==="a"){if(Math.hypot(...S.oa)>55*sc){const V=W.pts[op.ga[0][0]];(async()=>{W.busy=true;await wcAnim(op,"oa",S.oa,[op.at[0]-V[0],op.at[1]-V[1]]);W.busy=false;S.st=1;say("Now drag the outlined angle out and lay it on top.");draw()})()}else{S.oa=[0,0];say("Pull the shaded pieces right out of the figure.");draw()}return}
if(dist(S.ob,S.oa)<38*sc){(async()=>{W.busy=true;S.snap=true;await wcAnim(op,"ob",S.ob,S.oa);await sleep(FAST?0:450);W.busy=false;finish(op);fx("They fit exactly");say("");update();check()})()}else{S.ob=[0,0];say("Lay it right on top of the pieces you pulled out.");draw()}return}
if(d.mode==="spinw"||d.mode==="turnt"){W.drag=null;W.spg=null;W.trg=null;say(d.mode==="spinw"?"Keep turning the angle until it lands on its partner.":"Keep turning the triangle round until it lands on the other one.");draw();return}
if(d.mode==="raise"){W.drag=null;raiseAt(d.op,0);say("Swing E all the way up to D.");draw();return}if(d.mode==="slide"){W.drag=null;return}
if(d.mode==="flip"){W.drag=null;(async()=>{if(d.t>.55){W.busy=true;for(let t=d.t;t<=1;t+=.1){W.flip=flipImg(d.src,d.op,Math.min(1,t));draw();await sleep(20)}W.busy=false;finish(d.op);say("They fit exactly.")}else{W.flip=null;say("Drag it all the way over onto the other point.")}update();check()})();return}
if(d.mode==="am"){W.drag=null;(async()=>{if(dist(W.amg.V,W.pts[d.tgt[0]])<55*W.vb[2]/640*FING){W.busy=true;await amSnap(d);W.busy=false;finish(d.op);fx("Equal angles");say("")}else{W.amg=null;say("Drop the shaded angle on the matching angle.")}update();check()})();return}
if(d.mode==="push"){W.drag=null;(async()=>{W.busy=true;const t0=pushT(d,xy(e));for(let i=8;i>=0;i--){pushAt(d,t0*i/8);draw();await sleep(20)}W.wedges=null;W.busy=false;say("Push it all the way round onto CA.");update()})();return}W.drag=null;delete W.pts.cur;const p=xy(e),sc=W.vb[2]/640*FING;
if(d.mode==="hmg"){W.drag=null;const R=P.hollows[d.op.dst].r;if(dist(hpos(d.op.src),hpos(d.op.dst))<R*.6*FING){hmDone(d.op);return}(async()=>{const a=hpos(d.op.src).slice();for(let i=1;i<=8;i++){W.hpos[d.op.src]=lerp(a,d.s0,i/8);draw();await sleep(FAST?0:20)}})();say("Drag it right onto the bowl.");return}
if(d.mode==="lay"){const a=W.pts[d.op.tri[0]],c=W.pts[d.op.to[0]];if(dist([a[0]+d.off[0],a[1]+d.off[1]],c)<45*sc){layAnim(d.op,d.off);return}W.ghost=null;say([d.op.tri[0],d.op.to[0]].some(unlab)?"Drag the triangle onto the glowing spot.":`Drag the triangle so ${d.op.tri[0]} lands on ${d.op.to[0]}.`)}
else if(d.mode==="wrong"){if(d.s>=d.op.need){finish(d.op);say("")}else{wrongAt(d.op,0);say("Drag it further, all the way past the arrow.")}}
else if(d.mode==="comp"){resolve();if(d.op){if(W.done.has(d.op.i))say("Circle done.");else say("Keep sweeping until the arc crosses the line or circle it needs.")}
else{const q=near(p,d.p),pv=q&&pending(x=>x.t==="line"&&x.pv&&sk(x.a,x.b)===sk(d.c,q))[0];if(pv&&Math.abs(dist(W.pts[d.c],W.pts[q])-d.o.r)<10*sc){finish(pv);say("Good: the line slid along the circle and stayed.")}else say("Slide the line until it lands on one of the two crossing points.")}}
else if(d.mode==="line"){const q=near(p,d.p);if((q&&sk(q,d.p)===sk(d.op.a,d.op.b))||d.reached){finish(d.op);say("")}else say("Drag all the way to the other dot.")}
else if(d.mode==="rot"){const op=d.op,c=W.pts[op.c],thT=nrm(angOf(c,W.pts[op.e])-angOf(c,W.pts[op.b]));if(d.th!==undefined&&Math.abs(nrm(d.th-thT))<.14){finish(op);say("Matched!")}else say("Swing it all the way round onto the other line.")}
else{const op=d.op,a=W.pts[op.o],b=W.pts[op.tt],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],pr=(p[0]-b[0])*u[0]+(p[1]-b[1])*u[1],dev=nrm(angOf(b,p)-angOf(a,b));if(op.free&&pr>40*sc&&Math.abs(dev)>.06){W.aim=[b,angOf(b,p),angOf(a,b)];say(dev<0?"Hmmm, maybe the line needed to be a little lower…":"Hmmm, maybe the line needed to be a little higher…")}else if(pr>40*sc){W.aim=null;op.len=pr;finish(op);say("")}else say("Pull the line straight outward, away from where it started.")}
update();check()});
/* the view follows a drag: while dragging, the pointer keeps the scale it had when the drag began, and the view zooms out to keep the dragged thing in sight; on release the figure is fitted again */
function followDrag(e){if(!W||!W.drag||W.pan||!W.dmap)return;const d=W.drag,v=W.vb,m=40*W.dmap[2]/640,ps=["wrong","push","hm"].includes(d.mode)?[d.op&&W.pts[d.op.n]]:d.mode==="rot"?(d.img||[]):d.mode==="comp"?[d.cur]:["lay","lift","wc","am","line","ext","sm","slide","pm"].includes(d.mode)?[xy(e)]:[];
let x0=v[0],y0=v[1],x1=v[0]+v[2],y1=v[1]+v[3],ch=false;for(const q of ps){if(!q||!isFinite(q[0])||!isFinite(q[1]))continue;if(q[0]-m<x0){x0=q[0]-m;ch=true}if(q[0]+m>x1){x1=q[0]+m;ch=true}if(q[1]-m<y0){y0=q[1]-m;ch=true}if(q[1]+m>y1){y1=q[1]+m;ch=true}}
if(!ch)return;const k=Math.max((x1-x0)/v[2],(y1-y0)/v[3]),w=v[2]*k,h=v[3]*k;if(w>8000)return;
const edge=(a0,a1,o0,o1,len)=>{const slack=len-(a1-a0),lo=a0<o0,hi=a1>o1;return lo&&!hi?a0-slack:hi&&!lo?a0:a0-slack/2};
setVB([edge(x0,x1,v[0],v[0]+v[2],w),edge(y0,y1,v[1],v[1]+v[3],h),w,h]);W.followed=true;draw()}
svg.addEventListener("pointermove",()=>{if(W&&W.drag&&!W.pan&&!W.dmap)W.dmap=W.vb.slice()},true);
svg.addEventListener("pointermove",followDrag);
function dragEnd(){if(!W)return;const f=W.followed,v0=W.dmap;W.dmap=null;W.followed=false;if(!f||W.drag)return;const inside=Object.entries(W.pts).every(([k,q])=>k==="cur"||/^[sq]\d+$/.test(k)||(q[0]>=v0[0]&&q[0]<=v0[0]+v0[2]&&q[1]>=v0[1]&&q[1]<=v0[1]+v0[3]));if(inside||P.kind!=="play")tweenVB(v0);else fit()}
svg.addEventListener("pointerup",dragEnd);svg.addEventListener("pointerup",()=>{RECT=null;HOLD(false)});svg.addEventListener("pointercancel",()=>{RECT=null;HOLD(false)});svg.addEventListener("pointercancel",()=>{if(W){W.drag=null;W.pan=null;delete W.pts.cur}dragEnd();if(W)draw()});
svg.addEventListener("wheel",e=>{if(P.kind==="read")return;e.preventDefault();const p=xy(e);zoom(e.deltaY>0?1.15:1/1.15,p[0],p[1])},{passive:false});
function check(){if(P.kind!=="play"||W.won||W.busy||!complete())return;W.won=true;win()}
async function flipAnim(tri){const[an,bn,cn]=P.axis,A=W.pts[an],u1=[W.pts[bn][0]-A[0],W.pts[bn][1]-A[1]],u2=[W.pts[cn][0]-A[0],W.pts[cn][1]-A[1]],l1=Math.hypot(...u1),l2=Math.hypot(...u2);let d=[u1[0]/l1+u2[0]/l2,u1[1]/l1+u2[1]/l2];const ld=Math.hypot(...d);d=[d[0]/ld,d[1]/ld];
const refl=q=>{const x=q[0]-A[0],y=q[1]-A[1],k=2*(x*d[0]+y*d[1]);return[A[0]+k*d[0]-x,A[1]+k*d[1]-y]},base=tri.map(n=>W.pts[n]);for(let i=0;i<=24;i++){const t=i/24;W.flip=base.map(q=>{const r=refl(q);return[q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t]});draw();await sleep(40)}await sleep(500);W.flip=null}
const clone=o=>JSON.parse(JSON.stringify(o));
function pause(ms){if(FAST)return Promise.resolve();return new Promise(r=>{const t=setTimeout(()=>{W._skip=null;r()},ms);W._skip=()=>{clearTimeout(t);W._skip=null;r()}})}
async function win(){if(W.snap){W.pts=clone(W.snap);W.eq=clone(W.snapEq)}else{W.snap=clone(W.pts);W.snapEq=clone(W.eq)}W.keep=null;W.paths=null;W.polys=null;W.extra=null;W.wedges=P.wedges0?P.wedges0.map(w=>({...w})):null;W.stage=0;
if(P.finalSeg)for(const k of P.finalSeg)W.segs.add(k);for(const k of P.bold||[])W.bold.add(k);const ph=P.phases(W);
for(const p of ph){if(W.stop)break;if(p.anim){W.gemIns=[];W.sti=null}if(p.anim||p.polys)W.tiles=[];W.hl={c:p.c||[],s:p.s||[],r:p.r||[],hide:p.hide||[],ang:p.ang||[],cls:p.cls||"h1"};
W.flip=null;if(p.keep){W.keep=p.keep;W.pinkSegs=new Set();W.fadeTri=null;W.fade=false;if(!FAST)fit()}if(p.wedges!==undefined)W.wedges=p.wedges;if(p.polys!==undefined)W.polys=p.polys;if(p.paths!==undefined)W.paths=p.paths;if(p.eqReset)W.eq=[];
if(p.stage)W.stage=p.stage;if(p.dropSegs)for(const k of p.dropSegs)W.segs.delete(k);if(p.addSegs)for(const k of p.addSegs)W.segs.add(k);if(p.eq)for(const e of p.eq)W.eq.push({s:e.s||[],a:e.a||[]});W.tris=p.tris?p.tris.map((t,i)=>[...t,i?"var(--c1)":"var(--c2)"]):null;
if(p.flip)await flipAnim(p.flip);
if(p.anim){const S=clone(W.pts),n=p.anim.n||30;say(p.txt);W._hurry=false;for(let i=0;i<=n&&!W.stop;i++){if(W._hurry)i=n;p.anim.f(W,i/n,S);draw();if(!W._hurry)await sleep(40)}W._hurry=false;if(p.anim.keep)W.keep=p.anim.keep;if(!FAST)fit()}
if(p.swing){const[c,f,t]=p.swing,C=W.pts[c],a0=angOf(C,W.pts[f]),dl=nrm(angOf(C,W.pts[t])-a0),r=dist(C,W.pts[f]);for(let i=0;i<=24&&!W.stop;i++){W.pts.cur=[C[0]+r*Math.cos(a0+dl*i/24),C[1]+r*Math.sin(a0+dl*i/24)];W.extra=[[c,"cur"]];say(p.txt);draw();await sleep(40)}delete W.pts.cur;W.extra=null}
if(p.extra)W.extra=p.extra;say(p.txt);draw();$("prg").textContent="Tap the figure to go on.";await pause(2400)}
W.hl=null;draw();markDone();fx(P.winTxt);toGame({won:1,txt:P.winTxt});say("");$("done").innerHTML=`<div class="card"><b>${P.winTxt}</b><div class="row"><button id="again">Watch the proof again</button></div><div class="sub">Tap the figure to start again.</div></div>`;$("prg").textContent="Done! Tap the figure to start again.";usesBar()}
/* ---- Solve it for me / One small step / Use ---- */
function setCursor(p){W.cursor=p?p.slice():null}
async function glide(to,steps=14){if(!W.cursor){setCursor(to);draw();return}const f=W.cursor.slice();for(let i=1;i<=steps&&!W.stop;i++){setCursor([f[0]+(to[0]-f[0])*i/steps,f[1]+(to[1]-f[1])*i/steps]);draw();await sleep(22)}}
function needAngles(op){const k=op.c+">"+op.p,deps=OPS.filter(x=>auto(x)&&(x.c1===k||x.c2===k||x.c===k)),out=[];const o=circ(k);for(const d of deps){const l=tgt(d);if(l)for(const[n,X]of l)if(!W.pts[n])out.push(angOf(W.pts[op.c],X))}return out}
async function act(op){const sc=W.vb[2]/640;
if(op.t==="place"){const q=placePos(op,null);await glide(q);W.pts[op.n]=q;finish(op);draw();await sleep(300)}
else if(op.t==="line"){if(op.pv){const c0=W.circs.find(x=>x.c===op.a)||W.circs.find(x=>x.c===op.b),ctr=c0.c,p0=W.pts[c0.p],a0=angOf(W.pts[ctr],p0),tg=op.a===ctr?op.b:op.a,dl=nrm(angOf(W.pts[ctr],W.pts[tg])-a0);await glide(p0,8);for(let i=0;i<=24&&!W.stop;i++){const t=a0+dl*i/24,q=[W.pts[ctr][0]+c0.r*Math.cos(t),W.pts[ctr][1]+c0.r*Math.sin(t)];W.pts.cur=q;W.anim={line:[ctr,"cur"],cls:"h1"};W.segs.add(sk(ctr,c0.p));setCursor(q);draw();await sleep(30)}delete W.pts.cur;W.anim=null}
else{await glide(W.pts[op.a]);W.pts.cur=W.pts[op.a].slice();W.anim={line:[op.a,"cur"],cls:"dot"};const f=W.pts[op.a],t=W.pts[op.b];for(let i=1;i<=16&&!W.stop;i++){W.pts.cur=[f[0]+(t[0]-f[0])*i/16,f[1]+(t[1]-f[1])*i/16];setCursor(W.pts.cur);draw();await sleep(24)}delete W.pts.cur;W.anim=null}finish(op);draw();await sleep(300)}
else if(op.t==="circ"){const c=W.pts[op.c],p0=W.pts[op.p],a0=angOf(c,p0);let o=circ(op.c+">"+op.p);if(!o){o={c:op.c,p:op.p,r:dist(c,p0),cov:new Uint8Array(360),done:false};W.circs.push(o)}await glide(p0);
const need=needAngles(op),dirs=[1,-1].map(s=>Math.max(0,...need.map(a=>{let d=(a-a0)*s;while(d<0)d+=2*Math.PI;return d}))),dir=need.length&&dirs[1]<dirs[0]?-1:1,span=need.length?Math.min(2*Math.PI,Math.min(...dirs)+.2):2*Math.PI,N=FAST?2:Math.max(8,Math.round(span/.09));
for(let i=0;i<=N&&!W.stop;i++){const t=a0+dir*span*i/N,q=[c[0]+o.r*Math.cos(t),c[1]+o.r*Math.sin(t)];const t0=a0+dir*span*Math.max(0,i-1)/N;for(let j=0;j<=4;j++){const tt=t0+(t-t0)*j/4;o.cov[Math.floor(((tt*180/Math.PI)%360+360)%360)]=1}W.pts.cur=q;W.anim={line:[op.c,"cur"],cls:"h1"};setCursor(q);resolve();draw();await sleep(22);if(W.done.has(op.i))break}
if(!W.done.has(op.i)){o.cov.fill(1);resolve()}delete W.pts.cur;W.anim=null;W.done.add(op.i);o.done=true;resolve();W.hl={c:[op.c+">"+op.p],cls:"h2"};draw();await sleep(350);W.hl=null;draw()}
else if(op.t==="ext"){const a=W.pts[op.o],b=W.pts[op.tt],L=dist(a,b),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];await glide(b);W.drag={mode:"ext",op,cur:b};for(let i=1;i<=10&&!W.stop;i++){W.drag.cur=[b[0]+u[0]*9*i*sc,b[1]+u[1]*9*i*sc];setCursor(W.drag.cur);draw();await sleep(30)}W.drag=null;finish(op);draw();await sleep(300)}
else if(op.t==="rot"){const c=W.pts[op.c],th=nrm(angOf(c,W.pts[op.e])-angOf(c,W.pts[op.b])),pm=[(W.pts[op.a][0]+W.pts[op.b][0])/2,(W.pts[op.a][1]+W.pts[op.b][1])/2];await glide(pm);W.drag={mode:"rot",op,th:0,img:[W.pts[op.a],W.pts[op.b]]};for(let i=0;i<=24&&!W.stop;i++){const t=th*i/24;W.drag.img=[rotP(W.pts[op.a],c,t),rotP(W.pts[op.b],c,t)];setCursor(rotP(pm,c,t));draw();await sleep(36)}W.drag=null;finish(op);fx("Matched!");draw();await sleep(500)}
else if(MAC.includes(op.t)){await glide(macT(op).tap);await macAnim(op);finish(op);fxP(op.prop);draw();await sleep(400)}
else if(op.t==="flip"){await glide(W.pts[op.a1[1]]);for(let i=0;i<=16;i++){W.flip=flipImg(op.a1,op,i/16);setCursor(lerp(W.pts[op.a1[1]],W.pts[op.a2[1]],i/16));draw();await sleep(30)}finish(op);draw();await sleep(300)}
else if(op.t==="amatch"){await glide(W.pts[op.a1[0]]);W.amg=amG(op.a1);const V0=W.amg.V,T=W.pts[op.a2[0]];for(let i=0;i<=14;i++){W.amg.V=lerp(V0,lerp(V0,T,.85),i/14);setCursor(W.amg.V);draw();await sleep(30)}await amSnap({tgt:op.a2});finish(op);fx("Equal angles");draw();await sleep(300)}
else if(op.t==="push"){await glide(W.pts[op.n]);const d={op,D0:W.pts[op.n].slice(),Am:W.pts[op.a].slice()};W.wedges=[{v:op.c,p:"B",q:op.n,col:0,r:46}];for(let i=0;i<=20;i++){pushAt(d,i/20);setCursor(W.pts[op.n]);draw();await sleep(30)}finish(op);draw();await sleep(300)}
else if(op.t==="lay"){const q=op.tri.map(k=>W.pts[k]);await glide([(q[0][0]+q[1][0]+q[2][0])/3,(q[0][1]+q[1][1]+q[2][1])/3]);await layAnim(op,[0,0]);W.flash=null;draw();await sleep(300)}
else if(op.t==="wrong"){wrongInit(op);const a=op.path(W,0),to=Math.min(1,op.need+.25);await glide(a);for(let i=1;i<=20&&!W.stop;i++){wrongAt(op,to*i/20);setCursor(W.pts[op.n]);draw();await sleep(30)}finish(op);draw();await sleep(300)}
else if(op.t==="smatch"){const g0=op.s1.map(k=>W.pts[k].slice()),T=op.s2.map(k=>W.pts[k]);await glide(lerp(g0[0],g0[1],.5));W.smg={g:g0,col:op.col||0,tgt:op.s2};for(let i=1;i<=18&&!W.stop;i++){const t=i/18;W.smg.g=[lerp(g0[0],T[0],t),lerp(g0[1],T[1],t)];setCursor(lerp(W.smg.g[0],W.smg.g[1],.5));draw();await sleep(28)}W.smg=null;finish(op);fx("Equal lines");draw();await sleep(300)}
else if(op.t==="lift"){const q=op.tri.map(k=>W.pts[k]);await glide([(q[0][0]+q[1][0]+q[2][0])/3,(q[0][1]+q[1][1]+q[2][1])/3]);await liftAnim(op,[0,0],1);draw();await sleep(300)}
else if(op.t==="eqtri"){const T=eqTips(op,0);W.e3={i:op.i,t:0,end:"b"};await glide(T.B);draw();await sleep(FAST?0:250);for(let i=1;i<=24&&!W.stop;i++){W.e3.t=i/24*.97;setCursor(eqTips(op,W.e3.t).pa);draw();await sleep(30)}await e3Done(op);await sleep(250)}
else if(op.t==="drop"){const C=W.pts[op.from||op.c],X=dropPast(op);await glide(C);W.drp={i:op.i,cur:C.slice()};for(let i=1;i<=16&&!W.stop;i++){W.drp.cur=lerp(C,X,i/16);setCursor(W.drp.cur);draw();await sleep(28)}drDone(op);draw();await sleep(250)}
else if(op.t==="carry"){if(op.a!==op.b){const B=W.pts[op.b],A=W.pts[op.a];W.ca={i:op.i,o:[0,0]};await glide(B);for(let i=1;i<=16&&!W.stop;i++){W.ca.o=[(A[0]-B[0])*i/16*.9,(A[1]-B[1])*i/16*.9];setCursor([B[0]+W.ca.o[0],B[1]+W.ca.o[1]]);draw();await sleep(28)}await caDone(op)}await sleep(250)}
else if(op.t==="angcopy"){const g=gemOf(op.w),T=W.pts[op.to],m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];await glide(p);for(let i=1;i<=16&&!W.stop;i++){const V=lerp(g.V,T,i/16*.9);W.gemDrag={V,a1:g.a1,d:g.d,col:gemCol(op.w)};setCursor([V[0]+p[0]-g.V[0],V[1]+p[1]-g.V[1]]);draw();await sleep(26)}await acDone(op,W.gemDrag);await sleep(300)}
else if(op.t==="piece"){const S=pcState(op);for(let k=0;k<op.pieces.length&&!W.stop;k++){const q=pcQ(op,k,S.o),m=q.reduce((a,v)=>[a[0]+v[0]/q.length,a[1]+v[1]/q.length],[0,0]);await glide(m);const o0=S.o.slice(),to=op.dir==="in"?[0,0]:[0,-90];for(let i=1;i<=14&&!W.stop;i++){S.o=lerp(o0,to,i/14*(op.dir==="in"?.85:1));setCursor([m[0]+S.o[0]-o0[0],m[1]+S.o[1]-o0[1]]);draw();await sleep(28)}await pcNext(op);await sleep(200)}await sleep(300)}
else if(op.t==="home"){const wo=wrongOf(op),s0=(W.wrongS&&W.wrongS[op.n])||0;await glide(W.pts[op.n]);for(let i=1;i<=20&&!W.stop;i++){wrongAt(wo,s0*(1-i/20*.97));setCursor(W.pts[op.n]);draw();await sleep(28)}await homeDone(op);await sleep(300)}
else if(op.t==="morph"){const g=op.grab||0;tileStart(op);W.mo={i:op.i,t:0};await glide(W.pts[op.from[g]]);for(let i=1;i<=24&&!W.stop;i++){W.mo.t=i/24*.97;setCursor(lerp(W.pts[op.from[g]],W.pts[op.to[g]],W.mo.t));draw();await sleep(30)}await tileDone(op);await sleep(300)}
else if(op.t==="spin"){const T=spT(op),c=spC(op),q0=spQ(op,0),k=q0.reduce((b,v,i)=>dist(v,c)>dist(q0[b],c)?i:b,0);W.sp={i:op.i,th:0};await glide(q0[k]);for(let i=1;i<=24&&!W.stop;i++){W.sp.th=T*i/24*.97;setCursor(rotP(q0[k],c,W.sp.th));draw();await sleep(30)}await tileDone(op);await sleep(300)}
else if(op.t==="string"){W.sg={i:op.i,t:0};const a=strShape(op,0,0).pop();await glide(a);for(let i=1;i<=24&&!W.stop;i++){W.sg.t=i/24*.97;setCursor(strShape(op,W.sg.t,0).pop());draw();await sleep(30)}await sgDone(op);await sleep(300)}
else if(op.t==="stretch"){const k=stPick(op);stSame(k);if(!(W.sti&&W.sti.placed)){const g=gemOf(k.s),T=gemOf(k.b),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];await glide(p);for(let i=1;i<=16&&!W.stop;i++){const V=lerp(g.V,T.V,i/16*.9);W.gemDrag={V,a1:g.a1,d:g.d,col:gemCol(k.s)};setCursor([V[0]+p[0]-g.V[0],V[1]+p[1]-g.V[1]]);draw();await sleep(26)}await stPlace(op,W.gemDrag,k);await sleep(300)}const S=W.sti,r=GR()*.8;stInit(op,S);for(let i=0;i<=18&&!W.stop;i++){stAt(S,(S.t||0)+(.95-(S.t||0))*i/18);setCursor([S.V[0]+r*Math.cos(S.t1+S.td),S.V[1]+r*Math.sin(S.t1+S.td)]);draw();await sleep(30)}await stClose(op);await sleep(300)}
else if(op.t==="pretend"){const H=W.pts[op.home],T=op.try||[H[0]+60,H[1]+60];await glide(H);W.pret={n:op.n,rods:op.rods,home:op.home};W.pts[op.n]=H.slice();pretEq(op);for(let i=0;i<=18&&!W.stop;i++){W.pts[op.n]=lerp(H,T,i/18);setCursor(W.pts[op.n]);draw();await sleep(28)}finish(op);draw();await sleep(400)}
else if(op.t==="straighten"){const b=rodsNow().find(x=>x.g.kind==="bow");if(W.pret&&W.pret.path)W.pret.s0=W.pret.s;if(b){const D0=W.pts[op.n].slice();await glide(b.g.apex);for(let i=1;i<=20&&!W.stop;i++){strAt({D0},i/20);const nb=rodsNow()[rodsNow().findIndex(x=>x.r===b.r)];setCursor(nb.g.apex||nb.g.pts[Math.floor(nb.g.pts.length/2)]);draw();await sleep(30)}}await strDone(op);draw();await sleep(300)}
else if(op.t==="hollow"){for(const w of gemLeft(op)){if(W.stop)break;const g=gemOf(w),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];await glide(p);for(let i=1;i<=16&&!W.stop;i++){const V=lerp(g.V,holOf(op).at,i/16*.9);W.gemDrag={V,a1:g.a1,d:g.d,col:gemCol(w)};setCursor([V[0]+p[0]-g.V[0],V[1]+p[1]-g.V[1]]);draw();await sleep(26)}const from=W.gemDrag;await dropGem(op,w,from);await sleep(250)}draw();await sleep(300)}
else if(op.t==="hmerge"){const s=hpos(op.src).slice(),d=hpos(op.dst),R=P.hollows[op.src].r;await glide([s[0],s[1]-R*.5]);W.hpos=W.hpos||{};for(let i=1;i<=16&&!W.stop;i++){W.hpos[op.src]=lerp(s,d,i/16*.95);setCursor([W.hpos[op.src][0],W.hpos[op.src][1]-R*.5]);draw();await sleep(26)}await hmDone(op);await sleep(300)}
else if(op.t==="gemin"){const g=gemOf(op.gem),t=gemOf(op.to),m=g.a1+g.d/2,p=[g.V[0]+GR()*.55*Math.cos(m),g.V[1]+GR()*.55*Math.sin(m)];await glide(p);for(let i=1;i<=16&&!W.stop;i++){const V=lerp(g.V,t.V,i/16*.9);W.gemDrag={V,a1:g.a1,d:g.d,col:gemCol(op.gem)};setCursor([V[0]+p[0]-g.V[0],V[1]+p[1]-g.V[1]]);draw();await sleep(26)}await gemSnap(op,W.gemDrag);await sleep(400)}
else if(op.t==="wcmp"){W.wc={st:0,oa:[0,0],ob:[0,0]};const V=W.pts[op.ga[0][0]],to=[op.at[0]-V[0],op.at[1]-V[1]];await glide(V);await wcAnim(op,"oa",[0,0],to);W.wc.st=1;await glide(W.pts[op.gb[0][0]]);W.wc.snap=true;await wcAnim(op,"ob",[0,0],to);await sleep(400);finish(op);fx("They fit exactly");draw();await sleep(300)}
else if(op.t==="tapseg"){await glide(lerp(W.pts[op.s[0]],W.pts[op.s[1]],.5));finish(op);draw();await sleep(300)}
else if(op.t==="spinw"){const g=amG(op.w),V=g.V,T=nrm(angOf(V,W.pts[op.to[1]])-angOf(V,W.pts[op.w[1]]));for(let i=0;i<=20&&!W.stop;i++){const th=T*i/20;W.spg={V,a1:g.a1+th,a2:g.a2+th};setCursor([V[0]+60*sc*Math.cos(g.a1+th+nrm(g.a2-g.a1)/2),V[1]+60*sc*Math.sin(g.a1+th+nrm(g.a2-g.a1)/2)]);draw();await sleep(30)}finish(op);fx("Equal angles");draw();await sleep(300)}
else if(op.t==="turn"){const P0=W.pts[op.piv],q0=op.tri.map(k=>W.pts[k].slice()),i0=op.tri.findIndex(k=>k!==op.piv),T=nrm(angOf(P0,W.pts[op.to[i0]])-angOf(P0,q0[i0]));for(let i=0;i<=24&&!W.stop;i++){W.trg=q0.map(v=>rotP(v,P0,T*i/24));setCursor(W.trg[i0]);draw();await sleep(30)}finish(op);fx("They fit exactly");draw();await sleep(300)}
else if(op.t==="rmark"||op.t==="tapang"||op.t==="wmark"){const V=W.pts[op.w[0]],a=angOf(V,W.pts[op.w[1]]),b=angOf(V,W.pts[op.w[2]]),m=a+nrm(b-a)/2,r=(op.t==="rmark"?40:110)*sc;await glide([V[0]+r*Math.cos(m),V[1]+r*Math.sin(m)]);finish(op);if(op.t==="rmark")fx("A right angle");draw();await sleep(500)}
else if(op.t==="raise"){W.raise0=null;raiseAt(op,0);await glide(W.pts[op.n]);for(let i=1;i<=24&&!W.stop;i++){raiseAt(op,i/24);setCursor(W.pts[op.n]);draw();await sleep(30)}finish(op);fx("One straight line");draw();await sleep(300)}
else if(op.t==="tri"){W.flashTri=[op.a,op.b,op.c];W.flash=op.c;draw();await sleep(700);W.flashTri=null;finish(op);fxP(1);draw();await sleep(400)}
resolve();if(W.flash){draw();await sleep(300);W.flash=null}if(!FAST)fit();draw()}
async function runOps(tag,one){if(W.busy)return;W.busy=true;slowerState();if(P.kind==="play")resolve();W.stop=false;$("stop").style.display="";say("Watch what the hand does, then try it yourself.");
for(const op of OPS){if(W.stop)break;if(W.done.has(op.i)||auto(op)||(tag!==undefined&&tag!==null&&op.u!==tag))continue;if(op.g&&W.chosen&&op.g!==W.chosen)continue;if(op.g&&!W.chosen&&op.g!==(OPS.find(x=>x.g)||{}).g)continue;if(!ready(op))continue;await act(op);if(one)break}
setCursor(null);W.busy=false;$("stop").style.display="none";resolve();draw();usesBar();if(!W.stop&&complete()&&!W.won){W.won=true;await win()}}
async function slideSolve(){if(W.busy)return;W.busy=true;fresh();draw();if(P.pre){for(const k of["AC","AB","A"]){W.pm[k]=true;fx(k==="A"?"Equal angles":"Equal sides");draw();await sleep(600)}}const pa={A:"D",B:"E",C:"F"},mv=["A","B","C"];await glide([(W.pts.A[0]+W.pts.B[0]+W.pts.C[0])/3,(W.pts.A[1]+W.pts.B[1]+W.pts.C[1])/3]);const dx=W.pts.D[0]-W.pts.A[0],dy=W.pts.D[1]-W.pts.A[1];for(let i=1;i<=20;i++){for(const k of mv){W.pts[k]=[W.orig[k][0]+dx*i/20,W.orig[k][1]+dy*i/20]}setCursor([W.cursor[0]+dx/20,W.cursor[1]+dy/20]);draw();await sleep(30)}W.sl.pivot="A";W.sl.mover="ABC";say("Clicked into place. Now swing round the glowing corner.");draw();await sleep(500);
const c=W.pts.D,th=nrm(angOf(c,W.pts.E)-angOf(c,W.pts.B)),base=["B","C"].map(k=>W.pts[k].slice());for(let i=1;i<=24;i++){["B","C"].forEach((k,j)=>W.pts[k]=rotP(base[j],c,th*i/24));draw();await sleep(36)}W.sl.matched=true;W.sl.aligned=true;W.busy=false;await slideWin()}
async function solveAll(){if(W.busy)return;if(P.kind==="slide")return slideSolve();fresh();$("done").innerHTML="";draw();await runOps(null)}
root.addEventListener("click",e=>{if(dead)return;const b=e.target.closest("button,[data-node],svg.thumb");if(!b)return;
if(b.dataset.r)return go(b.dataset.r);if(b.dataset.go)return go(+b.dataset.go);if(b.dataset.node)return renderMap(+b.dataset.node);
if(b.dataset.use!==undefined)return runOps(+b.dataset.use);if(b.dataset.case!==undefined){if(W)W.stop=true;CASE[P.id]=+b.dataset.case;return load(P.id)}
if(b.id==="slower")return slower();if(b.id==="solve")return solveAll();if(b.id==="step"&&P.kind==="play")return runOps(null,true);if(b.id==="stop"){W.stop=true;return}if(b.id==="again"){W.won=false;return P.kind==="play"?check():null}
if(b.id==="zin")return zoom(1/1.25);if(b.id==="zout")return zoom(1.25);if(b.id==="zfit")return fit();
if(b.id==="hs"){showSteps=!showSteps;return P.kind==="read"?renderRead():renderSteps()}if(b.id==="rn"){W.k++;return renderRead()}if(b.id==="ra"){W.k=P.proof.length;return renderRead()}
if(b.id==="prev"&&cur>0)return go(ALL[cur-1].id);if(b.id==="next"&&cur<ALL.length-1)return go(ALL[cur+1].id);
if(b.id==="reset"){W.stop=true;return load(P.id)}});
/* talking to the game: the plate's words, its win, and the game's buttons */
const EMBED=opt.lock||0,toGame=m=>{if(EMBED&&opt.onEvent&&!dead)opt.onEvent(m)};
if(EMBED){let last="";const mo=new MutationObserver(()=>{const m={say:$("msg").textContent,prg:W&&W.won?"":$("prg").textContent},k=m.say+"\n"+m.prg;if(k!==last){last=k;toGame(m)}}),o={childList:true,characterData:true,subtree:true};mo.observe($("msg"),o);mo.observe($("prg"),o)}
if(!opt.noBoot)go(EMBED||"home");
return{go,load,solveAll,runOps,fit,draw,auto,sk,check,renderHome,svg,unlab:id=>unlab(id),/* unlab: for tools/check-prompts.py */
 get W(){return W},get P(){return P},get OPS(){return OPS},get CASE(){return CASE},get route(){return route},get prog(){return prog},set prog(v){prog=v},
 step(){if(W&&!W.busy&&!W.won)runOps(null,true)},reset(){if(P)load(P.id)},solve(){if(W&&!W.busy)solveAll()},
 destroy(){dead=true;if(W)W.stop=true;root.innerHTML=""}}
}
/* a bare plate: the figure, its fireworks box, and hidden stand-ins for the Home page's words and buttons */
EuclidFigure.mount=function(box,opt){const ids=["home","map","prop","ttl","stmt","goal","cases","uses","msg","prg","stepcard","hs","steps","after","done","logic","logicList","gives","usedby","relies"],btn=["solve","stop","step","slower","zin","zout","zfit","reset","prev","next"];
 box.classList.add("efig");box.innerHTML=`<div id="stage"><svg id="s" viewBox="0 0 640 420" role="img" aria-label="Lock figure"></svg><div id="fxbox"></div><div id="tools" hidden>${btn.map(b=>`<button id="${b}"></button>`).join("")}</div></div><div hidden>${ids.map(i=>`<div id="${i}"></div>`).join("")}</div>`;
 return EuclidFigure(box,Object.assign({theme:"light"},opt))};
G.EuclidFigure=EuclidFigure})();
