/* ---------- report a problem (3 Dec 2026) ----------
   A small 🐞 button on every screen (title, rooms, locks, minigames, the observatory), on by default; Settings can hide
   it (remembered per device, localStorage "eg-bugbtn"). Tapping it takes a picture of the screen (the game canvas, any
   open puzzle canvas, and the proposition figure, which is an SVG), gathers the facts needed to reproduce the problem
   (build, device, screen, scene, room, lock, mode, the last errors and messages), and asks "What went wrong?".
   "Make the ticket" opens the Request Builder (fenw1ck/Claude-API-Optimization) with the report in the address:
   ?bug=euclid&what=…&info=… and the picture in the hash (#img=data:…), the same hand-off the art library's Edit uses.
   The reporter then opens it as a GitHub issue in fenw1ck/euclid. With no connection the report is kept on the device
   (localStorage "eg-bugq", at most 3) and offered again once online. */
const BUG_FORM="https://fenw1ck.github.io/Claude-API-Optimization/";
const BUGLOG=[];
const bugNote=(k,m)=>{BUGLOG.push(`${new Date().toISOString().slice(11,19)} ${k}: ${String(m).slice(0,240)}`);if(BUGLOG.length>20)BUGLOG.shift()};
addEventListener("error",e=>bugNote("error",`${e.message} (${(e.filename||"").split("/").pop()}:${e.lineno})`));
addEventListener("unhandledrejection",e=>bugNote("error",e.reason&&e.reason.message||e.reason));
{const ce=console.error.bind(console);console.error=(...a)=>{bugNote("console",a.join(" "));ce(...a)}}
{const tb=document.getElementById("toast");if(tb)new MutationObserver(()=>{const t=tb.textContent.trim();if(t)bugNote("message",t)}).observe(tb,{childList:true,characterData:true,subtree:true})}
const bugOn=()=>{try{return localStorage.getItem("eg-bugbtn")!=="off"}catch(e){return true}};
function bugBtnSync(){let b=document.getElementById("bugb");if(!b){b=document.createElement("button");b.id="bugb";b.className="btn";b.title="Report a problem";b.setAttribute("aria-label","Report a problem");b.textContent="🐞";b.onclick=bugOpen;document.body.appendChild(b)}
 b.style.display=bugOn()&&!document.getElementById("bugov")?.classList.contains("on")?"":"none"}
/* a picture of the screen: every visible canvas and the big SVGs (the figure), drawn where they sit */
async function bugShot(){const W=innerWidth,H=innerHeight,k=Math.min(devicePixelRatio||1,1100/Math.max(W,H)),c=document.createElement("canvas");c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext("2d");g.fillStyle="#1d140a";g.fillRect(0,0,c.width,c.height);g.scale(k,k);
 const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>40&&r.height>40&&s.display!=="none"&&s.visibility!=="hidden"&&r.bottom>0&&r.right>0&&r.left<W&&r.top<H&&!e.closest("#bugov")};
 const els=[...document.querySelectorAll("canvas,svg")].filter(e=>!(e.tagName.toLowerCase()==="svg"&&e.ownerSVGElement)&&vis(e));
 for(const e of els){const r=e.getBoundingClientRect();try{if(e.tagName.toLowerCase()==="canvas"){g.drawImage(e,r.left,r.top,r.width,r.height);continue}
  /* an SVG: copy it with its computed colours written in, then draw it as a picture */
  const cl=e.cloneNode(true),src=[e,...e.querySelectorAll("*")],dst=[cl,...cl.querySelectorAll("*")];
  src.forEach((s,i)=>{const cs=getComputedStyle(s),d=dst[i];for(const p of["fill","stroke","stroke-width","stroke-dasharray","opacity","fill-opacity","stroke-opacity","font-size","font-family","font-weight","display","visibility"])d.style.setProperty(p,cs.getPropertyValue(p))});
  cl.setAttribute("width",r.width);cl.setAttribute("height",r.height);cl.setAttribute("xmlns","http://www.w3.org/2000/svg");
  const bg=getComputedStyle(e.parentElement||e).backgroundColor;if(bg&&bg!=="rgba(0, 0, 0, 0)"){g.fillStyle=bg;g.fillRect(r.left,r.top,r.width,r.height)}
  const img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(cl));await img.decode();g.drawImage(img,r.left,r.top,r.width,r.height)}catch(err){bugNote("shot",err.message)}}
 try{return c.toDataURL("image/jpeg",.72)}catch(e){bugNote("shot",e.message);return""}}
function bugInfo(){const lines=[];const add=(k,v)=>{if(v!==undefined&&v!==null&&v!=="")lines.push(`${k}: ${v}`)};
 try{add("Build",typeof BUILD!=="undefined"?BUILD:"?");add("Device",navigator.userAgent);add("Screen",`${innerWidth} x ${innerHeight} at ${devicePixelRatio}x, ${matchMedia("(display-mode: standalone)").matches?"installed app":"browser"}, ${navigator.onLine?"online":"offline"}`);
  add("Screen in game",typeof scene!=="undefined"?scene:"?");add("Mode",typeof S!=="undefined"?(S.mode||"?"):"?");
  if(typeof hallId!=="undefined"&&(scene==="hall"||scene==="lock"))add("Room",`${hallId}${typeof roomNo==="function"?" (room "+roomNo(hallId)+" on the map)":""}${typeof roomType==="function"?", "+roomType(hallId):""}`);
  if(typeof lockId!=="undefined"&&scene==="lock")add("Lock",`1.${lockId}${typeof NAMES!=="undefined"&&NAMES[lockId]?" "+NAMES[lockId]:""}`);
  for(const[n,v]of[["Dish puzzle",typeof HAN!=="undefined"&&HAN],["Knight's tour",typeof KN!=="undefined"&&KN],["Gem puzzle",typeof PEG!=="undefined"&&PEG],["Observatory",typeof OBS!=="undefined"&&OBS]])if(v)add("Open",n);
  if(typeof MENU!=="undefined"&&MENU)add("Menu tab",MENU);if(typeof S!=="undefined")add("Solved",(S.solved||[]).length+" of 48");add("Saved game",typeof SLOT!=="undefined"?SLOT:"?")}catch(e){add("Info error",e.message)}
 if(BUGLOG.length)lines.push("Recent errors and messages:\n"+BUGLOG.slice(-12).join("\n"));return lines.join("\n")}
function bugURL(r){return BUG_FORM+"?bug=euclid&what="+encodeURIComponent(r.what||"")+"&info="+encodeURIComponent(r.info)+"&from="+encodeURIComponent(location.href.split("#")[0])+(r.img?"#img="+encodeURIComponent(r.img):"")}
function bugQueue(r){try{const q=JSON.parse(localStorage.getItem("eg-bugq")||"[]");q.push(r);while(q.length>3)q.shift();localStorage.setItem("eg-bugq",JSON.stringify(q));return true}catch(e){/* too big to keep with its picture: keep the words */try{const q=JSON.parse(localStorage.getItem("eg-bugq")||"[]");q.push(Object.assign({},r,{img:""}));while(q.length>3)q.shift();localStorage.setItem("eg-bugq",JSON.stringify(q));return true}catch(e2){return false}}}
function bugSend(r){if(!navigator.onLine){toast(bugQueue(r)?"No connection: the report is kept on this device and offered again when you are online.":"No connection, and no room to keep the report. Save the picture instead.");return}
 const w=window.open(bugURL(r),"_blank");if(!w)location.href=bugURL(r)}
async function bugOpen(){let o=document.getElementById("bugov");const was=document.getElementById("bugb");if(was)was.style.display="none";
 const img=await bugShot(),info=bugInfo();if(was)was.style.display=bugOn()?"":"none";
 if(!o){o=document.createElement("div");o.id="bugov";document.body.appendChild(o)}o.classList.add("on");
 o.innerHTML=`<div class="bugbox"><h3>Report a problem</h3><label for="bugwhat">What went wrong? <small>(optional: what you did, what you expected)</small></label><textarea id="bugwhat" rows="3" placeholder="For example: I dragged C round B and nothing happened."></textarea>
  ${img?`<img id="bugimg" src="${img}" alt="A picture of the screen">`:""}<details><summary>What is sent with it</summary><pre>${esc(info)}</pre></details>
  <p class="bn">Make the ticket opens the Request Builder with this report filled in; there, open it as a GitHub issue so it can be fixed.</p>
  <div class="bugbtns"><button class="btn big" id="bugsend">Make the ticket</button>${img?`<button class="btn" id="bugsave">Save picture</button>`:""}<button class="btn" id="bugx">Cancel</button></div></div>`;
 const close=()=>{o.classList.remove("on");o.innerHTML="";bugBtnSync()};
 document.getElementById("bugx").onclick=close;
 if(img)document.getElementById("bugsave").onclick=()=>{const a=document.createElement("a");a.href=img;a.download=`euclid-problem-${new Date().toISOString().slice(0,16).replace(/[:T]/g,"-")}.jpg`;document.body.appendChild(a);a.click();a.remove()};
 document.getElementById("bugsend").onclick=()=>{const r={what:document.getElementById("bugwhat").value.trim(),info,img,at:Date.now()};close();bugSend(r)}}
/* reports kept while offline are offered once there is a connection */
function bugQueued(){if(!navigator.onLine)return;let q=[];try{q=JSON.parse(localStorage.getItem("eg-bugq")||"[]")}catch(e){}if(!q.length||document.getElementById("bugq"))return;
 const d=document.createElement("div");d.id="bugq";d.innerHTML=`<span>${q.length===1?"A problem report":q.length+" problem reports"} saved while offline.</span><button class="btn" id="bugqgo">Make the ticket</button><button class="btn" id="bugqx">Later</button>`;document.body.appendChild(d);
 document.getElementById("bugqx").onclick=()=>d.remove();
 document.getElementById("bugqgo").onclick=()=>{const r=q.shift();try{localStorage.setItem("eg-bugq",JSON.stringify(q))}catch(e){}d.remove();bugSend(r);if(q.length)setTimeout(bugQueued,1500)}}
addEventListener("online",bugQueued);setTimeout(bugQueued,4000);
/* the setting (Settings writes the checkbox; this keeps it) */
document.addEventListener("change",e=>{if(e.target&&e.target.id==="stbug"){try{localStorage.setItem("eg-bugbtn",e.target.checked?"on":"off")}catch(err){}bugBtnSync()}});
bugBtnSync();
