/* Finished statues (2 Dec 2026): a carved bust of each of the sixteen great minds, from the features recorded for
   them (minds.csv, "look"), never copied from a picture. Marble or bronze, lit from the upper left like the halls.
   STATUES.draw(g, who, cx, top, w): draws the bust and its pedestal with its top centre at (cx, top), w wide and
   1.6 w tall. Proportions follow the classical canon: eyes halfway down the head, the nose's base halfway from eyes
   to chin, the mouth a third of the way from nose to chin, the ears between the brow and the nose's base. */
(function(){
/* features per person: hair, beard, glasses, dress, face (width, length, nose), age */
const F={
"Euclid":{hair:"curls",beard:"full",dress:"robe",fw:1,fl:1.02,nose:1.04,age:.75},
 "Galileo Galilei":{hair:"receding",beard:"full",dress:"gown",fw:1.02,fl:1,nose:1.05,age:.9},
 "Johannes Kepler":{hair:"short",beard:"pointed",dress:"ruff",fw:.92,fl:1.06,nose:1,age:.4},
 "René Descartes":{hair:"shoulder",beard:"tuft",dress:"collar",fw:.9,fl:1.06,nose:1.08,age:.5},
 "Pierre de Fermat":{hair:"curls",beard:"moustache",dress:"bands",fw:.96,fl:1.03,nose:1.04,age:.5},
 "Blaise Pascal":{hair:"shoulder",beard:"faint",dress:"collar",fw:.86,fl:1.06,nose:1.06,age:.2},
 "Isaac Newton":{hair:"wigwhite",beard:"",dress:"neckcloth",fw:.92,fl:1.06,nose:1.1,age:.6},
 "Gottfried Wilhelm Leibniz":{hair:"fullwig",beard:"",dress:"cravat",fw:.9,fl:1.08,nose:1.14,age:.5},
 "Leonhard Euler":{hair:"turban",beard:"",dress:"robe",fw:1.06,fl:.98,nose:1.05,age:.5,squint:1},
 "Carl Friedrich Gauss":{hair:"skullcap",beard:"",dress:"highcollar",fw:.96,fl:1.02,nose:1,age:.8},
 "Ada Lovelace":{hair:"loops",beard:"",dress:"offshoulder",fw:.86,fl:1.02,nose:.9,age:.1,f:1},
 "Sofia Kovalevskaya":{hair:"fringe",beard:"",dress:"highneck",fw:.88,fl:1,nose:.92,age:.3,f:1},
 "Henri Poincaré":{hair:"short",beard:"full",dress:"suit",fw:1,fl:1,nose:1,age:.6,glasses:"pince"},
 "David Hilbert":{hair:"hat",beard:"goatee",dress:"suit",fw:.94,fl:1.04,nose:1,age:.6,glasses:"round"},
 "Albert Einstein":{hair:"wild",beard:"bushy",dress:"sweater",fw:1,fl:1,nose:1.04,age:.8},
 "Emmy Noether":{hair:"knot",beard:"",dress:"plain",fw:1.04,fl:.96,nose:.96,age:.5,glasses:"round",f:1},
 "Srinivasa Ramanujan":{hair:"combed",beard:"",dress:"jacket",fw:1.06,fl:.96,nose:.96,age:.2}};
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t)),rgb=c=>`rgb(${c[0]},${c[1]},${c[2]})`;
function draw(g,who,cx,top,w){const f=F[who.n]||{hair:"short",beard:"",dress:"gown",fw:1,fl:1,nose:1,age:.5},br=who.bronze;
 const base=br?[150,104,58]:[226,220,208],hi=br?[214,170,110]:[248,245,238],lo=br?[70,46,24]:[160,152,138],ink=br?"rgba(40,24,10,.55)":"rgba(90,80,66,.5)";
 const C=t=>rgb(t<.5?mix(lo,base,t*2):mix(base,hi,(t-.5)*2));
 g.save();g.translate(cx,top+w*.85);const u=w/2;g.scale(u,u);g.lineCap=g.lineJoin="round";
 const P=(pts)=>{g.beginPath();g.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)g.lineTo(...pts[i]);g.closePath()};
 const shade=(x0,y0,x1,y1,a,b)=>{const L=g.createLinearGradient(x0,y0,x1,y1);L.addColorStop(0,C(a));L.addColorStop(1,C(b));return L};
 const stroke=(lw,a)=>{g.strokeStyle=a||ink;g.lineWidth=lw;g.stroke()};
 /* pedestal: a moulded square column */
 g.fillStyle=shade(-.7,0,.7,0,.75,.3);P([[-.62,.62],[.62,.62],[.56,2.1],[-.56,2.1]]);g.fill();g.fillStyle=shade(-.8,0,.8,0,.85,.35);P([[-.8,.5],[.8,.5],[.74,.66],[-.74,.66]]);g.fill();
 g.fillStyle=shade(-.8,0,.8,0,.8,.3);P([[-.72,2.06],[.72,2.06],[.8,2.25],[-.8,2.25]]);g.fill();
 const hx=0,hy=-.82,HW=.31*f.fw,HH=.42*f.fl; /* head centre and half-sizes */
 /* hair behind the head and shoulders */
 g.fillStyle=C(.38);
 if(f.hair==="wigwhite"||f.hair==="fullwig"){const s=f.hair==="fullwig"?1.25:1;g.beginPath();g.ellipse(hx,hy+.12,HW*1.55*s,HH*1.35*s,0,0,7);g.fill();g.beginPath();g.ellipse(-.36*s,hy+.62,.2*s,.42*s,.2,0,7);g.ellipse(.36*s,hy+.62,.2*s,.42*s,-.2,0,7);g.fill()}
 if(f.hair==="shoulder"||f.hair==="curls"){g.beginPath();g.ellipse(hx,hy+.18,HW*1.38,HH*1.22,0,0,7);g.fill()}
 if(f.hair==="loops"||f.hair==="knot"||f.hair==="fringe"){g.beginPath();g.ellipse(hx,hy-.04,HW*1.15,HH*1.08,0,0,7);g.fill();if(f.hair==="knot"){g.beginPath();g.ellipse(hx,hy+.36,.13,.1,0,0,7);g.fill()}}
 /* neck */
 g.fillStyle=shade(-.15,0,.15,0,.62,.35);P([[-.13*f.fw,hy+HH*.7],[.13*f.fw,hy+HH*.7],[.15,-.14],[-.15,-.14]]);g.fill();
 /* the bust: shoulders cut in a curve, with the dress */
 const bust=()=>{g.beginPath();g.moveTo(-.18,-.2);g.quadraticCurveTo(-.7,-.16,-.82,.12);g.quadraticCurveTo(-.7,.42,-.4,.52);g.lineTo(.4,.52);g.quadraticCurveTo(.7,.42,.82,.12);g.quadraticCurveTo(.7,-.16,.18,-.2);g.closePath()};
 bust();g.fillStyle=shade(-.8,-.2,.8,.5,.72,.3);g.fill();
 const d=f.dress;g.save();bust();g.clip();
 if(d==="gown"||d==="robe"){g.strokeStyle=ink;g.lineWidth=.025;for(const x of[-.5,-.3,.25,.48]){g.beginPath();g.moveTo(x,-.05);g.quadraticCurveTo(x*1.1,.25,x*1.2,.55);g.stroke()}g.fillStyle=C(.78);P([[-.16,-.2],[.16,-.2],[.1,.02],[-.1,.02]]);g.fill()}
 if(d==="ruff"){g.fillStyle=C(.82);for(let i=0;i<9;i++){g.beginPath();g.ellipse(-.32+i*.08,-.17,.06,.07,0,0,7);g.fill();stroke(.012)}}
 if(d==="collar"||d==="bands"){g.fillStyle=C(.85);P([[-.42,-.18],[.42,-.18],[.3,.12],[0,.0],[-.3,.12]]);g.fill();stroke(.015);if(d==="bands"){g.fillStyle=C(.9);P([[-.07,0],[.07,0],[.06,.28],[-.06,.28]]);g.fill();stroke(.012)}}
 if(d==="neckcloth"||d==="cravat"){g.fillStyle=C(.86);g.beginPath();g.ellipse(0,-.08,.12,.09,0,0,7);g.fill();P([[-.1,-.02],[.1,-.02],[.13,.3],[0,.36],[-.13,.3]]);g.fill();stroke(.012);if(d==="cravat"){g.strokeStyle=ink;g.lineWidth=.01;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-.1,.06+i*.07);g.quadraticCurveTo(0,.1+i*.07,.1,.06+i*.07);g.stroke()}}}
 if(d==="highcollar"){g.fillStyle=C(.6);P([[-.2,-.22],[.2,-.22],[.24,.06],[0,.12],[-.24,.06]]);g.fill();stroke(.015);g.fillStyle=C(.85);P([[-.1,-.16],[.1,-.16],[.06,.04],[-.06,.04]]);g.fill()}
 if(d==="offshoulder"){g.fillStyle=C(.5);g.beginPath();g.moveTo(-.86,.2);g.quadraticCurveTo(0,.06,.86,.2);g.lineTo(.86,.6);g.lineTo(-.86,.6);g.closePath();g.fill();g.strokeStyle=ink;g.lineWidth=.02;g.beginPath();g.moveTo(-.86,.2);g.quadraticCurveTo(0,.06,.86,.2);g.stroke()}
 if(d==="highneck"||d==="plain"){g.fillStyle=C(.5);P([[-.9,-.25],[.9,-.25],[.9,.6],[-.9,.6]]);g.fill();g.fillStyle=C(.58);P([[-.15,-.22],[.15,-.22],[.15,-.12],[-.15,-.12]]);g.fill();if(d==="highneck"){g.fillStyle=C(.85);g.beginPath();g.ellipse(0,-.05,.045,.055,0,0,7);g.fill();stroke(.01)}}
 if(d==="suit"||d==="jacket"){g.fillStyle=C(.45);P([[-.9,-.2],[.9,-.2],[.9,.6],[-.9,.6]]);g.fill();g.fillStyle=C(.86);P([[-.16,-.2],[.16,-.2],[.05,.36],[-.05,.36]]);g.fill();g.fillStyle=C(.3);P([[-.04,-.08],[.04,-.08],[.05,.3],[0,.36],[-.05,.3]]);g.fill();g.strokeStyle=ink;g.lineWidth=.02;g.beginPath();g.moveTo(-.16,-.2);g.lineTo(-.3,.2);g.lineTo(-.06,.5);g.moveTo(.16,-.2);g.lineTo(.3,.2);g.lineTo(.06,.5);g.stroke()}
 if(d==="sweater"){g.fillStyle=C(.48);P([[-.9,-.25],[.9,-.25],[.9,.6],[-.9,.6]]);g.fill();g.strokeStyle=ink;g.lineWidth=.012;for(let x=-.8;x<=.8;x+=.08){g.beginPath();g.moveTo(x,-.05);g.lineTo(x,.55);g.stroke()}g.fillStyle=C(.55);g.beginPath();g.ellipse(0,-.19,.2,.08,0,0,7);g.fill()}
 g.restore();bust();stroke(.02);
 /* the head: skull, cheek and jaw (the jaw is squarer for men, rounder for women) */
 const jaw=f.f?.62:.74;g.beginPath();g.moveTo(hx-HW,hy-.05);g.bezierCurveTo(hx-HW,hy-HH*1.25,hx+HW,hy-HH*1.25,hx+HW,hy-.05);g.bezierCurveTo(hx+HW,hy+HH*.45,hx+HW*jaw,hy+HH*.88,hx,hy+HH);g.bezierCurveTo(hx-HW*jaw,hy+HH*.88,hx-HW,hy+HH*.45,hx-HW,hy-.05);g.closePath();
 const R=g.createRadialGradient(hx-HW*.45,hy-HH*.5,HW*.1,hx,hy,HW*1.5);R.addColorStop(0,C(1));R.addColorStop(.55,C(.68));R.addColorStop(1,C(.32));g.fillStyle=R;g.fill();stroke(.018);
 /* ears, between the brow and the base of the nose */
 for(const s of[-1,1]){g.beginPath();g.ellipse(hx+s*HW*1.02,hy+HH*.08,.05,.11,s*.15,0,7);g.fillStyle=C(s<0?.62:.45);g.fill();stroke(.012)}
 /* features */
 const ey=hy,ny=hy+HH*.42,my=hy+HH*.6,ex=HW*.38,ew=HW*.24;
 g.strokeStyle=ink;g.lineWidth=.022;for(const s of[-1,1]){g.beginPath();g.moveTo(hx+s*(ex-ew*1.1),ey-HH*.17);g.quadraticCurveTo(hx+s*ex,ey-HH*.27-f.age*.01,hx+s*(ex+ew*1.15),ey-HH*.15);g.stroke()}/* brows */
 for(const s of[-1,1]){const sq=f.squint&&s>0?.45:1;g.fillStyle=C(.34);g.beginPath();g.ellipse(hx+s*ex,ey,ew,ew*.42*sq,0,0,7);g.fill();g.fillStyle=C(.86);g.beginPath();g.ellipse(hx+s*ex,ey+ew*.06,ew*.72,ew*.26*sq,0,0,7);g.fill();g.strokeStyle=ink;g.lineWidth=.014;g.beginPath();g.ellipse(hx+s*ex,ey,ew,ew*.42*sq,0,Math.PI,0);g.stroke()}/* lids and the carved eye */
 if(f.age>.55){g.strokeStyle=ink;g.lineWidth=.008;for(const s of[-1,1]){g.beginPath();g.moveTo(hx+s*(ex+ew*.9),ey+ew*.1);g.lineTo(hx+s*(ex+ew*1.35),ey+ew*.3);g.stroke()}g.beginPath();g.moveTo(hx-HW*.3,hy-HH*.55);g.lineTo(hx+HW*.3,hy-HH*.55);g.stroke()}
 const nw=HW*.18*f.nose;g.fillStyle=C(.4);g.beginPath();g.moveTo(hx+nw*.3,ey-HH*.05);g.quadraticCurveTo(hx+nw*1.1,ny-HH*.05,hx+nw*1.2,ny);g.quadraticCurveTo(hx,ny+HH*.06,hx-nw*1.2,ny);g.quadraticCurveTo(hx-nw*.5,ny-HH*.1,hx-nw*.15,ey-HH*.05);g.closePath();g.fill();/* nose shadow on the lit side's far edge */
 g.fillStyle=C(.9);g.beginPath();g.ellipse(hx-nw*.3,ny-HH*.18,nw*.25,HH*.15,0,0,7);g.fill();
 g.strokeStyle=ink;g.lineWidth=.014;g.beginPath();g.moveTo(hx-nw*1.2,ny);g.quadraticCurveTo(hx,ny+HH*.07,hx+nw*1.2,ny);g.stroke();
 if(f.age>.45){g.beginPath();g.moveTo(hx-nw*1.6,ny-HH*.02);g.quadraticCurveTo(hx-HW*.42,my,hx-HW*.36,my+HH*.12);g.moveTo(hx+nw*1.6,ny-HH*.02);g.quadraticCurveTo(hx+HW*.42,my,hx+HW*.36,my+HH*.12);g.stroke()}
 const mw=HW*(f.f?.26:.3);g.fillStyle=C(f.f?.5:.45);g.beginPath();g.moveTo(hx-mw,my);g.quadraticCurveTo(hx,my-HH*.05,hx+mw,my);g.quadraticCurveTo(hx,my+HH*.09,hx-mw,my);g.fill();g.strokeStyle=ink;g.lineWidth=.016;g.beginPath();g.moveTo(hx-mw,my);g.quadraticCurveTo(hx,my+HH*.025,hx+mw,my);g.stroke();
 g.fillStyle=C(.78);g.beginPath();g.ellipse(hx,hy+HH*.86,HW*.2,HH*.07,0,0,7);g.fill();/* chin */
 /* beards and moustaches */
 g.fillStyle=C(.5);const b=f.beard;
 if(b==="full"||b==="bushy"||b==="moustache"||b==="pointed"||b==="goatee"||b==="tuft"||b==="faint"){
  if(b==="full"){g.beginPath();g.moveTo(hx-HW*.98,hy+HH*.15);g.quadraticCurveTo(hx-HW,hy+HH*1.25,hx,hy+HH*1.32);g.quadraticCurveTo(hx+HW,hy+HH*1.25,hx+HW*.98,hy+HH*.15);g.quadraticCurveTo(hx+HW*.6,my+HH*.12,hx,my+HH*.1);g.quadraticCurveTo(hx-HW*.6,my+HH*.12,hx-HW*.98,hy+HH*.15);g.fill();stroke(.012)}
  if(b==="pointed"||b==="goatee"){g.beginPath();g.moveTo(hx-HW*.32,my+HH*.08);g.quadraticCurveTo(hx-HW*.25,hy+HH*1.12,hx,hy+HH*(b==="pointed"?1.4:1.2));g.quadraticCurveTo(hx+HW*.25,hy+HH*1.12,hx+HW*.32,my+HH*.08);g.closePath();g.fill();stroke(.012)}
  if(b==="tuft"){g.beginPath();g.ellipse(hx,my+HH*.16,HW*.07,HH*.07,0,0,7);g.fill()}
  const mt=b==="bushy"?2.2:b==="faint"?.5:1;g.beginPath();g.moveTo(hx,ny+HH*.06);g.quadraticCurveTo(hx-mw*1.2,ny+HH*.04,hx-mw*1.35,my+HH*.07*mt);g.quadraticCurveTo(hx-mw*.6,my-HH*.02,hx,my-HH*.03);g.quadraticCurveTo(hx+mw*.6,my-HH*.02,hx+mw*1.35,my+HH*.07*mt);g.quadraticCurveTo(hx+mw*1.2,ny+HH*.04,hx,ny+HH*.06);g.fillStyle=C(b==="faint"?.6:.5);g.fill()}
 /* hair and hats in front */
 const crown=hy-HH*1.02;g.fillStyle=C(.55);
 const cap=(y0,lo,hi)=>{g.beginPath();g.moveTo(hx-HW*1.04,y0);g.bezierCurveTo(hx-HW*1.08,crown-hi,hx+HW*1.08,crown-hi,hx+HW*1.04,y0);g.quadraticCurveTo(hx,y0-lo,hx-HW*1.04,y0);g.fill();g.save();g.clip();g.strokeStyle=ink;g.lineWidth=.009;for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(hx+i*HW*.22,y0-lo*.6);g.quadraticCurveTo(hx+i*HW*.3,crown,hx+i*HW*.12,crown-hi);g.stroke()}g.restore();g.beginPath();g.moveTo(hx-HW*1.04,y0);g.bezierCurveTo(hx-HW*1.08,crown-hi,hx+HW*1.08,crown-hi,hx+HW*1.04,y0);stroke(.012)};
 const H0=f.hair;
 if(H0==="receding"){g.beginPath();g.moveTo(hx-HW*1.04,hy-.02);g.quadraticCurveTo(hx-HW*1.05,crown+.06,hx-HW*.55,crown+.1);g.lineTo(hx-HW*.75,hy-HH*.25);g.closePath();g.fill();g.beginPath();g.moveTo(hx+HW*1.04,hy-.02);g.quadraticCurveTo(hx+HW*1.05,crown+.06,hx+HW*.55,crown+.1);g.lineTo(hx+HW*.75,hy-HH*.25);g.closePath();g.fill()}
 if(H0==="short"||H0==="combed")cap(hy-HH*.45,.12,.08);
 if(H0==="shoulder"||H0==="curls"){cap(hy-HH*.4,.18,.12);if(H0==="curls"){g.strokeStyle=ink;g.lineWidth=.012;for(let i=0;i<10;i++){const s=i<5?-1:1,k=i%5;g.beginPath();g.arc(hx+s*HW*(1.1+.06*(k%2)),hy+HH*(-.2+k*.25),.05,0,5);g.stroke()}}}
 if(H0==="wigwhite"||H0==="fullwig"){cap(hy-HH*.4,.2,f.hair==="fullwig"?.22:.14);g.strokeStyle=ink;g.lineWidth=.012;for(let i=0;i<12;i++){const s=i<6?-1:1,k=i%6;g.beginPath();g.arc(hx+s*HW*(1.12+.08*(k%2)),hy+HH*(-.3+k*.3),.06,0,5);g.stroke()}}
 if(H0==="turban"){g.fillStyle=C(.66);g.beginPath();g.ellipse(hx,crown+.04,HW*1.12,HH*.42,0,0,7);g.fill();stroke(.014);g.strokeStyle=ink;g.lineWidth=.012;for(let i=0;i<3;i++){g.beginPath();g.moveTo(hx-HW*1.05,crown+.1-i*.07);g.quadraticCurveTo(hx,crown-.04-i*.08,hx+HW*1.05,crown+.14-i*.07);g.stroke()}}
 if(H0==="skullcap"){g.fillStyle=C(.58);g.beginPath();g.moveTo(hx-HW*.95,hy-HH*.62);g.bezierCurveTo(hx-HW,crown-.1,hx+HW,crown-.1,hx+HW*.95,hy-HH*.62);g.quadraticCurveTo(hx,hy-HH*.72,hx-HW*.95,hy-HH*.62);g.fill();stroke(.014);g.fillStyle=C(.6);for(const s of[-1,1]){g.beginPath();g.ellipse(hx+s*HW*.98,hy-HH*.2,.05,.13,0,0,7);g.fill()}}
 if(H0==="loops"){cap(hy-HH*.5,.06,.06);g.strokeStyle=ink;g.lineWidth=.012;g.beginPath();g.moveTo(hx,crown-.02);g.lineTo(hx,hy-HH*.6);g.stroke();g.fillStyle=C(.55);for(const s of[-1,1]){g.beginPath();g.ellipse(hx+s*HW*1.0,hy+HH*.08,.065,.12,s*.2,0,7);g.fill();stroke(.01)}}
 if(H0==="fringe"){cap(hy-HH*.55,.04,.08);g.fillStyle=C(.55);P([[hx-HW*.6,hy-HH*.62],[hx+HW*.6,hy-HH*.62],[hx+HW*.5,hy-HH*.45],[hx-HW*.5,hy-HH*.45]]);g.fill()}
 if(H0==="knot")cap(hy-HH*.52,.08,.06);
 if(H0==="wild"){g.fillStyle=C(.62);for(let i=0;i<16;i++){const a=Math.PI*(1.05+i/16*.9)+.0,r=HW*1.25+(i%3)*.04;g.beginPath();g.ellipse(hx+Math.cos(a)*r*.95,hy-.05+Math.sin(a)*r,.09,.06,a,0,7);g.fill()}cap(hy-HH*.5,.1,.08)}
 if(H0==="hat"){g.fillStyle=C(.7);g.beginPath();g.ellipse(hx,crown+.12,HW*1.9,.1,0,0,7);g.fill();stroke(.014);g.beginPath();g.moveTo(hx-HW*1.05,crown+.1);g.bezierCurveTo(hx-HW*1.05,crown-.32,hx+HW*1.05,crown-.32,hx+HW*1.05,crown+.1);g.closePath();g.fill();stroke(.014);g.fillStyle=C(.4);P([[hx-HW*1.05,crown+.02],[hx+HW*1.05,crown+.02],[hx+HW*1.05,crown+.1],[hx-HW*1.05,crown+.1]]);g.fill()}
 /* glasses */
 if(f.glasses){g.strokeStyle=br?"rgba(30,18,6,.8)":"rgba(70,60,50,.8)";g.lineWidth=.016;const r=f.glasses==="round"?ew*1.25:ew*1.1;for(const s of[-1,1]){g.beginPath();g.ellipse(hx+s*ex,ey,r,f.glasses==="round"?r:r*.75,0,0,7);g.stroke()}g.beginPath();g.moveTo(hx-ex+r,ey);g.quadraticCurveTo(hx,ey-r*.4,hx+ex-r,ey);g.stroke();if(f.glasses==="round"){for(const s of[-1,1]){g.beginPath();g.moveTo(hx+s*(ex+r),ey);g.lineTo(hx+s*HW*1.02,ey+HH*.02);g.stroke()}}}
 g.restore()}
window.STATUES={draw,F};
})();
