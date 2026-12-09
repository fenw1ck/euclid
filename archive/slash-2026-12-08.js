/* ARCHIVED 8 Dec 2026: slashing on phones (swipe across the screen near an angry creature to attack).
   Taken out of the game when the owner tried the joystick-and-buttons phone layout instead; kept here in case that
   layout is not preferred. It was live in builds 20261208l to 20261208y.

   TO RESTORE, in game/ui.js:
   1. Paste the two functions below (slashReady, slashTrail) back just above "function canvasDown(e)".
   2. In canvasDown, where the touch record is made ("const t=TL=" with x0, y0, lx, ly, moved, walk, steer),
      add  ,fight:slashReady(),sl:0  to the end of that object.
   3. In the "pointermove" listener, right after the TL.walk part, put back the block marked MOVE below.
   4. Words: the first-touch hint ended "Swipe to look; near an angry creature, swipe to slash." and the Keys help said
      "swipe to look around; near an angry creature, swipe across the screen to slash at it."
   Then change the build stamp (README rule 7) and run tools/test-phone.py in blocks of 12.
*/

/* (8 Dec 2026) slashing on phones: when an angry creature is close, a finger drag is a slash, not a look. Every 60 px of
   stroke is a blow (the weapon's own speed still limits how often it lands); a golden trail follows the finger. */
function slashReady(){if(scholar())return false;const m=mobOf(hallId);if(!m||m.hp<=0||(m.friendly&&!m.struck))return false;const w=S.wield&&EN.combat.weapon(S.wield.id),R=(w&&S.wield.left>0?w:EN.combat.FIST).reach;return Math.hypot(m.x-CAM.x,m.z-PZ())<R+1.2}
let SLT=null;function slashTrail(x,y){let s=document.getElementById("slash");if(!s){s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.id="slash";s.setAttribute("style","position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:6");s.innerHTML='<polyline fill="none" stroke="rgba(255,214,120,.9)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 6px rgba(255,200,90,.9))"/>';document.body.appendChild(s)}
 const T=now();SLT=(SLT||[]).filter(p=>T-p[2]<160);SLT.push([x,y,T]);s.firstChild.setAttribute("points",SLT.map(p=>p[0]+","+p[1]).join(" "));s.style.opacity=1;clearTimeout(slashTrail.t);slashTrail.t=setTimeout(()=>{s.style.opacity=0;SLT=null},180)}

/* MOVE (goes inside the pointermove listener):
 if(TL.fight){const d=Math.hypot(e.clientX-TL.lx,e.clientY-TL.ly);TL.lx=e.clientX;TL.ly=e.clientY;slashTrail(e.clientX,e.clientY);if(!TL.moved&&Math.hypot(e.clientX-TL.x0,e.clientY-TL.y0)>10)TL.moved=true;TL.sl+=d;if(TL.moved&&TL.sl>=60){TL.sl=0;attack(true)}return}
*/
