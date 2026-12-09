/* game/intro.js: the title and the opening scene.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---- title ---- */
function skyBack(t,a=1){ctx.fillStyle="#04050b";ctx.fillRect(0,0,W,H);const s=Math.max(W/MAP.Wd,H/MAP.Hd)*.6;for(const st of SKY){const x=W/2+st[0]*s*.5,y=H/2+st[1]*s*.5;if(x<0||y<0||x>W||y>H)continue;ctx.fillStyle=`rgba(255,250,235,${a*st[4]*(.45+.35*Math.sin(t*1.5+st[3]))})`;ctx.fillRect(x,y,st[2],st[2])}}
function drawTitle(t){skyBack(t);ctx.textAlign="center";ctx.fillStyle="#f3e2b4";ctx.font=`600 ${Math.min(56,W*.09)}px 'Josefin Sans',system-ui,sans-serif`;ctx.shadowColor="rgba(240,190,90,.7)";ctx.shadowBlur=24;ctx.fillText("Elemental Geometry",W/2,H*.42);ctx.shadowBlur=0;
ctx.font=`italic ${Math.min(20,W*.045)}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;ctx.fillStyle=`rgba(243,226,180,${.55+.35*Math.sin(t*2.4)})`;{const mn=document.getElementById("menu"),mt=mn&&mn.style.display!=="none"?mn.getBoundingClientRect().top:H;ctx.fillText(hasProgress()?"Continue or start a new game":"Choose how to play",W/2,Math.min(H*.52,mt-14))}}

/* ---- opening scene ----
   0–20 s   the night sky: the map draws itself; the camera starts at 48, the furthest proposition,
            and travels back along the chain of what it relies on, all the way to 1, which swells into the sun
   20–31 s  the sun and its planets; the Earth swings across our path; the atmosphere; a continent; a mountain
   31–38 s  the temple at dusk, up the great stairs to the doors
   The four lines of text are spread across the whole journey. */
const LINES=[[1.2,8.2,"When things are too complex to be understood,"],[9.6,16.6,"we make connections, we simplify,"],[18,24.8,"we go back…"],[26.4,34.2,"to the beginning."]];
const T_SUN=20,T_RUIN=31,T_END=37.8;
function drawIntro(t){if(t<T_SUN)introSky(t);else if(t<T_RUIN)introFall(t-T_SUN);else introRuin(t-T_RUIN);introText(t);if(t>=T_END)endIntro()}
function endIntro(){if(scene!=="intro"||fade)return;S.seenIntro=true;save();fadeTo("doors",1000)}
function introText(t){for(const[a,b,txt]of LINES){const al=Math.min(seg(t,a,a+.8),1-seg(t,b-.8,b));if(al<=0)continue;const fs=Math.min(28,Math.max(17,W*.05));ctx.font=`italic ${fs}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif`;ctx.textAlign="center";
const words=txt.split(" "),lines=[];let cur="";for(const w of words){const tr=cur?cur+" "+w:w;if(ctx.measureText(tr).width>W*.86&&cur){lines.push(cur);cur=w}else cur=tr}lines.push(cur);
const y0=H*.86-(lines.length-1)*fs*1.3,band=ctx.createLinearGradient(0,y0-fs*2,0,H);band.addColorStop(0,"rgba(0,0,0,0)");band.addColorStop(.35,`rgba(0,0,0,${.42*al})`);band.addColorStop(1,`rgba(0,0,0,${.5*al})`);ctx.fillStyle=band;ctx.fillRect(0,y0-fs*2,W,H);
ctx.fillStyle=`rgba(246,232,196,${al})`;ctx.shadowColor="rgba(0,0,0,.9)";ctx.shadowBlur=10;lines.forEach((l,i)=>ctx.fillText(l,W/2,y0+i*fs*1.3));ctx.shadowBlur=0}}
/* the road back: from 48, always step to the deepest proposition it relies on that still leads to 1 */
const CHAIN=(()=>{const R={},to1=i=>R[i]??(R[i]=i===1||USES[i].some(to1)),c=[48];while(c[c.length-1]!==1){const k=USES[c[c.length-1]].filter(to1);c.push(k.reduce((a,b)=>depth(b)>depth(a)?b:a))}
const P=c.map(i=>MAP.pos[i]),L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+dist(P[i-1],P[i]));return{ids:c,P,L,tot:L[L.length-1]}})();
function chainAt(d){const{P,L}=CHAIN;let i=1;while(i<P.length-1&&L[i]<d)i++;const f=clamp((d-L[i-1])/((L[i]-L[i-1])||1));return[lerp(P[i-1][0],P[i][0],f),lerp(P[i-1][1],P[i][1],f)]}
function introSky(t){ctx.fillStyle="#03040a";ctx.fillRect(0,0,W,H);const s0=Math.min(W/MAP.Wd,H/MAP.Hd)*.9,P=MAP.pos,a48=P[48],a1=P[1];let cx=0,cy=0,s=s0,trav=-1;
if(t>=8.5&&t<10.2){const u=ease(seg(t,8.5,10.2));cx=lerp(0,a48[0],u);cy=lerp(0,a48[1],u);s=s0*Math.exp(Math.log(3.2)*u)}
else if(t>=10.2&&t<17.5){trav=ease(seg(t,10.2,17.5))*CHAIN.tot;[cx,cy]=chainAt(trav);s=s0*3.2*(1-.12*Math.sin(Math.PI*seg(t,10.2,17.5)))}
else if(t>=17.5){const v=seg(t,17.5,20);cx=a1[0];cy=a1[1];s=s0*3.2*Math.exp(v*v*Math.log(14));trav=CHAIN.tot}
ctx.save();ctx.translate(W/2,H/2);ctx.scale(s,s);ctx.translate(-cx,-cy);
const bg=t<6.5?seg(t,0,2.5):1-seg(t,6.5,8.5);if(bg>0)for(const st of SKY){ctx.fillStyle=`rgba(255,250,235,${bg*st[4]*(.6+.4*Math.sin(t*2+st[3]))})`;const z=st[2]/s;ctx.fillRect(st[0],st[1],z,z)}
const E=MAP.edges.length,fa=t>17.5?1-seg(t,17.5,19):1;ctx.lineWidth=1.1/s;
MAP.edges.forEach(([u,p],k)=>{const st=2.5+4.2*k/E,g=ease(seg(t,st,st+.6));if(g<=0)return;const a=P[u],b=P[p];ctx.strokeStyle=`rgba(170,200,255,${.5*g*fa})`;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(lerp(a[0],b[0],g),lerp(a[1],b[1],g));ctx.stroke()});
/* the road travelled so far glows gold */
if(trav>0){ctx.strokeStyle=`rgba(255,214,140,${.85*fa})`;ctx.lineWidth=2.2/s;ctx.beginPath();ctx.moveTo(...CHAIN.P[0]);for(let i=1;i<CHAIN.P.length&&CHAIN.L[i-1]<trav;i++){const e=CHAIN.L[i]<=trav?CHAIN.P[i]:chainAt(trav);ctx.lineTo(...e)}ctx.stroke()}
const na=seg(t,0,2.5),passed=new Set(CHAIN.ids.filter((id,i)=>trav>=CHAIN.L[i]));for(const id of IDS){const q=P[id];let r=(1.5+(t>6.5?seg(t,6.5,8.5)*1.3:0))/s,a=na,c=passed.has(id)?[255,222,150]:[215,228,255];
if(id!==1&&t>17.5)a*=1-seg(t,17.5,19);if(id===1&&t>15){c=[255,222,150];const v=seg(t,17.5,20);r=(2.9+Math.pow(v,3)*Math.max(W,H)*1.2)/s}
glow(q[0],q[1],r*4,a*.8,c);ctx.fillStyle=`rgba(255,255,250,${a})`;circ(q[0],q[1],r);ctx.fill()}
ctx.restore();if(t>19){ctx.fillStyle=`rgba(255,238,195,${seg(t,19,20)})`;ctx.fillRect(0,0,W,H)}}
const CONT=(()=>{const r=rng(31),a=[];for(let i=0;i<14;i++)a.push([(r()-.5)*1.6,(r()-.5)*1.6,.12+r()*.28]);return a})();
const STREAK=(()=>{const r=rng(41),a=[];for(let i=0;i<90;i++)a.push([r()*6.283,r(),.4+r()*.6]);return a})();
const LAND=(()=>{const r=rng(53),n=48,ph=[r()*6,r()*6,r()*6],pts=[];for(let i=0;i<n;i++){const a=i/n*6.283,k=1+.22*Math.sin(3*a+ph[0])+.14*Math.sin(5*a+ph[1])+.08*Math.sin(9*a+ph[2]);pts.push([Math.cos(a)*k*1.1,Math.sin(a)*k*.8])}
const spots=[];for(let i=0;i<26;i++)spots.push([(r()-.5)*1.5,(r()-.5)*1.0,.06+r()*.16,r()]);const clouds=[];for(let i=0;i<10;i++)clouds.push([(r()-.5)*2.4,(r()-.5)*1.8,.15+r()*.25]);return{pts,spots,clouds}})();
const SITE=[.28,-.12];
function introFall(u){if(u<5)introSpace(u);else if(u<6.6)introAtmo(u-5);else if(u<9)introLand(u-6.6);else introMount(u-9)}
/* the sun and planets; then the Earth swings across our path and fills the view */
function introSpace(u){ctx.fillStyle="#03040a";ctx.fillRect(0,0,W,H);
for(let i=0;i<300;i++){const st=SKY[i],x=((st[0]*1.7)%W+W)%W,y=((st[1]*1.9)%H+H)%H;ctx.fillStyle=`rgba(255,250,235,${st[4]*.55})`;ctx.fillRect(x,y,st[2],st[2])}
const k=Math.min(W,H)/760,orb=[70,105,150,205,275,350].map(x=>x*k),sz=[3,5,6,4,12,10].map(x=>x*k),col=["#b9a58c","#e8c27a","#3d7be0","#c1593a","#d9b48a","#e6d29a"],spd=[1.6,1.2,.9,.7,.4,.3];
const ang=i=>1.3+i*1.7+u*spd[i]*.5,pos=i=>[Math.cos(ang(i))*orb[i],Math.sin(ang(i))*orb[i]*.55],zs=Math.exp(Math.log(2.8)*ease(seg(u,1,4.6))),X=x=>W/2+x*zs,Y=y=>H/2+y*zs;
ctx.strokeStyle="rgba(200,210,255,.16)";ctx.lineWidth=1;orb.forEach(r=>{ctx.beginPath();ctx.ellipse(X(0),Y(0),r*zs,r*.55*zs,0,0,7);ctx.stroke()});
const sr=u<1.1?lerp(Math.max(W,H),30*k,ease(seg(u,0,1.1))):30*k*zs;glow(X(0),Y(0),sr*3,.55,[255,205,120]);
const sg=ctx.createRadialGradient(X(0),Y(0),0,X(0),Y(0),sr);sg.addColorStop(0,"#fffbe8");sg.addColorStop(.6,"#ffd977");sg.addColorStop(1,"#f39a2b");ctx.fillStyle=sg;circ(X(0),Y(0),sr);ctx.fill();
for(let i=0;i<6;i++){if(i===2&&u>2.8)continue;const p=pos(i),x=X(p[0]),y=Y(p[1]),r=sz[i]*zs;if(i===2)drawEarth(x,y,r,u);else{ctx.fillStyle=col[i];circ(x,y,r);ctx.fill()}}
if(u>2.8){const e=seg(u,2.8,5),x=lerp(W*1.08,W*.5,ease(Math.min(1,e*1.3))),y=lerp(H*.66,H*.5,e),r=lerp(Math.min(W,H)*.06,Math.max(W,H)*1.9,Math.pow(e,2.4));drawEarth(x,y,r,u)}
if(u>4.5){ctx.fillStyle=`rgba(120,175,240,${seg(u,4.5,5)})`;ctx.fillRect(0,0,W,H)}
if(u<.6){ctx.fillStyle=`rgba(255,238,195,${1-seg(u,0,.6)})`;ctx.fillRect(0,0,W,H)}}
/* falling through the atmosphere: blue deepening to sky, cloud rushing past */
function introAtmo(a){const k=a/1.6,g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgb(${lerp(120,60,k)},${lerp(175,130,k)},${lerp(240,220,k)})`);g.addColorStop(1,`rgb(${lerp(170,150,k)},${lerp(210,205,k)},255)`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
const M=Math.hypot(W,H)/2;ctx.lineCap="round";for(const[th,ph,w]of STREAK){const d=(a*1.3+ph)%1,r0=d*d*M*1.2,len=M*.25*d*w;ctx.strokeStyle=`rgba(255,255,255,${.65*(1-d)*w})`;ctx.lineWidth=1+d*5*w;ctx.beginPath();ctx.moveTo(W/2+Math.cos(th)*r0,H/2+Math.sin(th)*r0);ctx.lineTo(W/2+Math.cos(th)*(r0+len),H/2+Math.sin(th)*(r0+len));ctx.stroke()}
for(let i=0;i<5;i++){const d=(a*.8+i*.21)%1,an=i*1.9,rr=M*(.3+d*1.6);ctx.fillStyle=`rgba(255,255,255,${.35*Math.sin(Math.PI*d)})`;ctx.beginPath();ctx.ellipse(W/2+Math.cos(an)*rr*.8,H/2+Math.sin(an)*rr*.6,rr*.5,rr*.28,an,0,7);ctx.fill()}
if(a<.25){ctx.fillStyle=`rgba(120,175,240,${1-a/.25})`;ctx.fillRect(0,0,W,H)}if(a>1.3){ctx.fillStyle=`rgba(255,255,255,${seg(a,1.3,1.6)})`;ctx.fillRect(0,0,W,H)}}
/* a continent grows beneath us, and we drop towards a mountain on it */
function introLand(b){const k=b/2.4,z=Math.exp(Math.log(10)*ease(k)),S0=Math.min(W,H)*.34*z,tx=SITE[0]*ease(Math.min(1,k*1.3)),ty=SITE[1]*ease(Math.min(1,k*1.3)),X=x=>W/2+(x-tx)*S0,Y=y=>H/2+(y-ty)*S0;
const sea=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H));sea.addColorStop(0,"#2b74bd");sea.addColorStop(1,"#174a86");ctx.fillStyle=sea;ctx.fillRect(0,0,W,H);
ctx.strokeStyle="rgba(160,215,255,.55)";ctx.lineWidth=Math.max(2,S0*.03);poly(LAND.pts.map(p=>[X(p[0]),Y(p[1])]));ctx.stroke();ctx.fillStyle="#5a8f45";ctx.fill();
ctx.save();poly(LAND.pts.map(p=>[X(p[0]),Y(p[1])]));ctx.clip();for(const[x,y,r,c]of LAND.spots){ctx.fillStyle=c<.35?"#3e6f34":c<.6?"#7e9a52":c<.8?"#b59a63":"#6b8040";ctx.beginPath();ctx.ellipse(X(x),Y(y),r*S0,r*.7*S0,c*3,0,7);ctx.fill()}
/* a ridge of mountains running to the site */
for(let i=0;i<9;i++){const x=SITE[0]-.3+i*.07,y=SITE[1]+.12-i*.03,h=(.04+.03*Math.sin(i*1.7))*(i===5?1.8:1);ctx.fillStyle="#6c5a48";poly([[X(x-h),Y(y)],[X(x),Y(y-h*1.4)],[X(x+h),Y(y)]]);ctx.fill();ctx.fillStyle="#f1ede4";poly([[X(x-h*.35),Y(y-h*.9)],[X(x),Y(y-h*1.4)],[X(x+h*.35),Y(y-h*.9)]]);ctx.fill()}ctx.restore();
for(const[x,y,r]of LAND.clouds){const px=W/2+(x-tx)*S0*1.6,py=H/2+(y-ty)*S0*1.6;ctx.fillStyle="rgba(255,255,255,.55)";ctx.beginPath();ctx.ellipse(px,py,r*S0*1.6,r*S0*.7,0,0,7);ctx.fill()}
if(b<.4){ctx.fillStyle=`rgba(255,255,255,${1-b/.4})`;ctx.fillRect(0,0,W,H)}if(b>2){ctx.fillStyle=`rgba(255,240,225,${seg(b,2,2.4)})`;ctx.fillRect(0,0,W,H)}}
/* evening: the mountain rises ahead, with the temple on its shoulder */
function introMount(m){const k=m/2,sc=Math.exp(Math.log(2.6)*ease(k)),sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#171a3a");sky.addColorStop(.55,"#5b3b5c");sky.addColorStop(1,"#e8995a");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
glow(W*.78,H*.78,Math.min(W,H)*.3,.5,[255,200,120]);ctx.fillStyle="rgba(255,226,160,.9)";circ(W*.78,H*.78,Math.min(W,H)*.05);ctx.fill();
for(const[c,base,amp,f]of[["#3b2c45",.7,.08,.013],["#2f2338",.78,.06,.02]]){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(0,H);for(let x=0;x<=W;x+=8)ctx.lineTo(x,H*(base+amp*Math.sin(x*f+m*.2*(c.length))-amp*.5*Math.sin(x*f*2.3)));ctx.lineTo(W,H);ctx.fill()}
const cx=W/2,by=H*(1.02+.25*(sc-1)/1.6),hh=H*.5*sc,ww=W*.75*sc,pk=[cx,by-hh];
ctx.fillStyle="#2a2030";poly([[cx-ww,by],[cx-ww*.35,by-hh*.55],[cx-ww*.12,by-hh*.85],pk,[cx+ww*.16,by-hh*.8],[cx+ww*.45,by-hh*.45],[cx+ww,by]]);ctx.fill();
ctx.fillStyle="rgba(240,230,240,.85)";poly([[cx-ww*.12,by-hh*.85],pk,[cx+ww*.16,by-hh*.8],[cx+ww*.06,by-hh*.86],[cx-ww*.03,by-hh*.83]]);ctx.fill();
/* the temple on a ledge, its doors glowing */
const tx=cx-ww*.2,ty=by-hh*.5,tw=ww*.12,th=tw*.5;ctx.fillStyle="#c9b796";ctx.fillRect(tx-tw/2,ty-th,tw,th*.18);poly([[tx-tw*.55,ty-th],[tx+tw*.55,ty-th],[tx,ty-th*1.45]]);ctx.fill();
for(let i=0;i<6;i++)ctx.fillRect(tx-tw/2+i*tw/5.4,ty-th*.82,tw*.05,th*.82);glow(tx,ty-th*.35,tw*.5,.5+.2*Math.sin(m*5),[255,170,60]);
if(m<.3){ctx.fillStyle=`rgba(255,240,225,${1-m/.3})`;ctx.fillRect(0,0,W,H)}if(m>1.6){ctx.fillStyle=`rgba(28,20,40,${seg(m,1.6,2)})`;ctx.fillRect(0,0,W,H)}}
function drawEarth(x,y,r,u){const g=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);g.addColorStop(0,"#6fb2ff");g.addColorStop(1,"#163f8c");ctx.fillStyle=g;circ(x,y,r);ctx.fill();
if(r>6){ctx.save();circ(x,y,r);ctx.clip();ctx.fillStyle="#3f8a4a";for(const c of CONT){ctx.beginPath();ctx.ellipse(x+(c[0]+u*.05)*r,y+c[1]*r,c[2]*r,c[2]*r*.7,c[0],0,7);ctx.fill()}
ctx.strokeStyle="rgba(255,255,255,.55)";ctx.lineWidth=r*.03;for(let i=0;i<5;i++){ctx.beginPath();ctx.arc(x+(i-2)*r*.3,y+(i%2-.5)*r*.6,r*.35,.4,1.6);ctx.stroke()}
const sh=ctx.createLinearGradient(x-r,y,x+r,y);sh.addColorStop(.55,"rgba(0,0,20,0)");sh.addColorStop(1,"rgba(0,0,20,.6)");ctx.fillStyle=sh;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()}
glow(x,y,r*1.25,.25,[120,180,255])}
const RUIN=(()=>{const r=rng(77),hills=[],ivy=[],cracks=[];for(let x=-1600;x<=1600;x+=60)hills.push([x,585-40*r()-30*Math.sin(x/260)]);
for(let i=0;i<120;i++)ivy.push([[-280,-200,-120,120,200][i%5]+(r()-.5)*30,300+r()*205,2+r()*4]);for(let i=0;i<26;i++)cracks.push([(r()-.5)*600,540+r()*400,(r()-.5)*40,r()*16]);return{hills,ivy,cracks}})();
function introRuin(u){const c0=[0,640],c1=[0,438],s0=Math.max(H/1000*1.05,W/1300),s1=Math.min(H/200,W/180),k=ease(seg(u,.8,6.6)),cx=lerp(c0[0],c1[0],k),cy=lerp(c0[1],c1[1],k),s=Math.exp(lerp(Math.log(s0),Math.log(s1),k));
const X=x=>W/2+(x-cx)*s,Y=y=>H/2+(y-cy)*s;
const sky=ctx.createLinearGradient(0,Y(0),0,Y(600));sky.addColorStop(0,"#171a3a");sky.addColorStop(.55,"#5b3b5c");sky.addColorStop(1,"#e8995a");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
glow(X(330),Y(585),90*s,.55,[255,200,120]);ctx.fillStyle="rgba(255,226,160,.9)";circ(X(330),Y(585),34*s);ctx.fill();
ctx.fillStyle="#2c2238";poly([[X(-1600),Y(1100)],...RUIN.hills.map(p=>[X(p[0]),Y(p[1])]),[X(1600),Y(1100)]]);ctx.fill();
ctx.fillStyle="#3a2a2c";poly([[X(-1000),Y(1100)],[X(-480),Y(640)],[X(-300),Y(545)],[X(300),Y(545)],[X(480),Y(640)],[X(1000),Y(1100)]]);ctx.fill();
/* the great stairs */
const n=24;for(let i=0;i<n;i++){const y0=lerp(960,525,i/n),y1=lerp(960,525,(i+1)/n),hw0=lerp(330,150,i/n),hw1=lerp(330,150,(i+1)/n),v=i%2?6:0;
ctx.fillStyle=`rgb(${120+v+i},${104+v+i},${86+v})`;poly([[X(-hw0),Y(y0)],[X(hw0),Y(y0)],[X(hw1),Y(y1)],[X(-hw1),Y(y1)]]);ctx.fill();ctx.fillStyle="rgba(255,230,190,.18)";ctx.fillRect(X(-hw1),Y(y1),2*hw1*s,Math.max(1,2*s))}
ctx.strokeStyle="rgba(40,28,22,.55)";ctx.lineWidth=Math.max(1,1.2*s);for(const c of RUIN.cracks){if(c[1]<530)continue;ctx.beginPath();ctx.moveTo(X(c[0]),Y(c[1]));ctx.lineTo(X(c[0]+c[2]),Y(c[1]-c[3]));ctx.stroke()}
/* platform, doorway, doors */
ctx.fillStyle="#a2907a";ctx.fillRect(X(-340),Y(505),680*s,20*s);ctx.fillStyle="#140f12";ctx.fillRect(X(-95),Y(318),190*s,187*s);
for(const[sx,lk]of[[-85,1],[0,0]]){const g=ctx.createLinearGradient(X(sx),0,X(sx+85),0);g.addColorStop(0,"#4a2f1b");g.addColorStop(.5,"#6a4428");g.addColorStop(1,"#3e2716");ctx.fillStyle=g;ctx.fillRect(X(sx),Y(330),85*s,175*s);
ctx.fillStyle="#2d2a27";ctx.fillRect(X(sx),Y(350),85*s,5*s);ctx.fillRect(X(sx),Y(480),85*s,5*s);ctx.fillStyle="#b07d3b";circ(X(sx+42.5),Y(418),11*s);ctx.fill();if(lk)glow(X(sx+42.5),Y(418),30*s,.55+.25*Math.sin(u*4),[255,170,60])}
/* columns, one broken */
for(const x of[-280,-200,-120,120,200,280]){const top=x===280?400:300;const g=ctx.createLinearGradient(X(x-17),0,X(x+17),0);g.addColorStop(0,"#8a7a66");g.addColorStop(.4,"#d6c6aa");g.addColorStop(1,"#776753");ctx.fillStyle=g;ctx.fillRect(X(x-17),Y(top),34*s,(505-top)*s);
ctx.strokeStyle="rgba(60,48,38,.35)";ctx.lineWidth=Math.max(.5,s*.8);for(let f=-12;f<=12;f+=6){ctx.beginPath();ctx.moveTo(X(x+f),Y(top));ctx.lineTo(X(x+f),Y(505));ctx.stroke()}
if(x===280){ctx.fillStyle="#d6c6aa";poly([[X(263),Y(400)],[X(270),Y(388)],[X(279),Y(396)],[X(290),Y(384)],[X(297),Y(400)]]);ctx.fill()}else{ctx.fillStyle="#cdbd9f";ctx.fillRect(X(x-23),Y(top-10),46*s,10*s)}}
ctx.fillStyle="#b9a789";ctx.beginPath();ctx.ellipse(X(330),Y(498),30*s,9*s,0,0,7);ctx.fill();
ctx.fillStyle="#bba98c";ctx.fillRect(X(-320),Y(262),560*s,28*s);ctx.fillStyle="#c9b796";poly([[X(-330),Y(262)],[X(250),Y(262)],[X(0),Y(170)]]);ctx.fill();
ctx.strokeStyle="rgba(90,70,50,.6)";ctx.lineWidth=Math.max(1,1.5*s);const P0=[X(-25),Y(240)],P1=[X(25),Y(240)],rr=50*s;ctx.beginPath();ctx.arc(P0[0],P0[1],rr,Math.PI*1.55,Math.PI*1.95);ctx.stroke();ctx.beginPath();ctx.arc(P1[0],P1[1],rr,Math.PI*1.05,Math.PI*1.45);ctx.stroke();
poly([P0,P1,[X(0),Y(240-43.3)]]);ctx.stroke();
ctx.fillStyle="#3f6b34";for(const v of RUIN.ivy){ctx.beginPath();ctx.ellipse(X(v[0]),Y(v[1]),v[2]*s,v[2]*.6*s,v[0],0,7);ctx.fill()}
const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.max(W,H)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.6)");ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
if(u<.8){ctx.fillStyle=`rgba(28,20,40,${1-seg(u,0,.8)})`;ctx.fillRect(0,0,W,H)}}

