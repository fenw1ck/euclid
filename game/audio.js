/* game/audio.js: music and sound effects, the music widget.
   Part of game.html, split into files (1 Dec 2026). The files share one global scope and load in order. */
"use strict";
/* ---------- audio ---------- */
let ac=null,master,musicBus,musicBuf,sfxBus,NB,VERB=null;
function audioInit(){if(ac){if(ac.state==="suspended")ac.resume();return}const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();
master=ac.createGain();master.gain.value=.9;master.connect(ac.destination);
const verb=ac.createConvolver();verb.buffer=impulse(2.6);const vg=ac.createGain();vg.gain.value=.3;verb.connect(vg);
musicBus=ac.createGain();musicBus.gain.value=S.muted?0:S.vol*.55;musicBus.connect(master);const ms=ac.createGain();ms.gain.value=.45;musicBus.connect(ms);
/* a rendered song already has its echo in it (renderSong), so it plays through musicBuf, which skips the live echo */
musicBuf=ac.createGain();musicBuf.gain.value=S.muted?0:S.vol*.55;musicBuf.connect(master);
sfxBus=ac.createGain();sfxBus.gain.value=.9;sfxBus.connect(master);const ss=ac.createGain();ss.gain.value=.6;sfxBus.connect(ss);VERB={verb,vg,ms,ss,on:false};verbSync();
NB=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
setInterval(sched,30);playTrack(S.track)}
/* the live echo (a convolver, the costliest node in the game) is only wired in when it is needed: not in Battery saver,
   where sounds play dry and the music's echo is the one baked into its rendering */
function verbSync(){if(!VERB)return;const on=!S.saver;if(on===VERB.on)return;VERB.on=on;const{verb,vg,ms,ss}=VERB;
 if(on){vg.connect(master);ms.connect(verb);ss.connect(verb)}else{try{vg.disconnect()}catch(e){}try{ms.disconnect()}catch(e){}try{ss.disconnect()}catch(e){}}}
function impulse(sec,cx=ac){const n=Math.floor(cx.sampleRate*sec),b=cx.createBuffer(2,n,cx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2)}return b}
const mtof=m=>440*Math.pow(2,(m-69)/12);
function tone(f,t,dur,type,gain,dest,o={}){const a=o.a??.01,r=o.r??.15,sus=Math.max(a,dur),osc=ac.createOscillator(),g=ac.createGain();osc.type=type;osc.frequency.setValueAtTime(f,t);if(o.slide)osc.frequency.exponentialRampToValueAtTime(o.slide,t+sus);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+a);g.gain.setValueAtTime(gain,t+sus);g.gain.exponentialRampToValueAtTime(.0001,t+sus+r);
let n=osc;if(o.cut){const fl=ac.createBiquadFilter();fl.type="lowpass";fl.frequency.value=o.cut;osc.connect(fl);n=fl}n.connect(g);g.connect(dest);osc.start(t);osc.stop(t+sus+r+.05)}
function noiseHit(t,dur,gain,type,freq,dest,q=1){const s=ac.createBufferSource();s.buffer=NB;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;const g=ac.createGain();g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(dest);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
function kick(t,dest){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(.62,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(dest);o.start(t);o.stop(t+.3)}

/* ten songs: dungeon crawling, but bright. Each is composed from a seed when it is first played. */
const MODES={ion:[0,2,4,5,7,9,11],mix:[0,2,4,5,7,9,10],dor:[0,2,3,5,7,9,10],lyd:[0,2,4,6,7,9,11]};
const TRACKS=[
{name:"The First Postulate",bpm:108,root:60,mode:"ion",prog:[0,4,5,3],lead:"square",drums:1,arp:1,seed:1},
{name:"Lantern Corridor",bpm:96,root:62,mode:"dor",prog:[0,3,0,6],lead:"triangle",drums:1,arp:1,seed:2},
{name:"Compass and Ivy",bpm:118,root:55,mode:"mix",prog:[0,6,3,0],lead:"square",drums:2,arp:0,seed:3},
{name:"Gnomon's March",bpm:112,root:53,mode:"ion",prog:[0,3,4,0],lead:"sawtooth",drums:2,arp:0,seed:4},
{name:"The Greenhouse Fountain",bpm:86,root:52,mode:"lyd",prog:[0,1,0,4],lead:"triangle",drums:0,arp:1,seed:5},
{name:"Parallel Halls",bpm:124,root:57,mode:"dor",prog:[0,3,0,6],lead:"square",drums:2,arp:1,seed:6},
{name:"The Gilded Theorem",bpm:100,root:58,mode:"ion",prog:[0,5,3,4],lead:"triangle",drums:1,arp:0,seed:7},
{name:"Stairs of Alexandria",bpm:132,root:50,mode:"mix",prog:[0,6,3,0],lead:"square",drums:2,arp:1,seed:8},
{name:"Byrne's Colours",bpm:92,root:60,mode:"lyd",prog:[0,1,0,4],lead:"triangle",drums:1,arp:1,seed:9},
{name:"Q.E.D.",bpm:140,root:55,mode:"ion",prog:[0,4,5,3],lead:"square",drums:2,arp:0,seed:10}];
const BUILT={};
function build(D){if(BUILT[D.name])return BUILT[D.name];const R=rng(D.seed*7919+17),M=MODES[D.mode],N=i=>D.root+M[((i%7)+7)%7]+12*Math.floor(i/7);
const rot=D.prog.slice(2).concat(D.prog.slice(0,2)),chords=[];for(let b=0;b<16;b++)chords.push(b>=8&&b<12?rot[b%4]:D.prog[b%4]);
const RH=[[0,4,6,8,12],[0,2,4,8,10,12,14],[0,3,6,8,12],[0,4,8,10,12,14],[0,6,8,12],[0,2,4,6,8,12],[0,4,7,8,11,12],[0,8,10,12,14]];
const nearest=(ch,cur)=>{let b=null;for(const o of[0,7,14])for(const x of[0,2,4]){const c=ch+x+o;if(b===null||Math.abs(c-cur)<Math.abs(b-cur))b=c}return b};
function phrase(prog,hi){const ev=[],r1=RH[Math.floor(R()*RH.length)],r2=RH[Math.floor(R()*RH.length)],base=hi?10:7;let cur=prog[0]+base;
for(let b=0;b<4;b++){const ch=prog[b],rh=b%2?r2:r1;for(let k=0;k<rh.length;k++){const s=rh[k],nx=k+1<rh.length?rh[k+1]:16,last=b===3&&k===rh.length-1;let idx;
if(s%8===0||last)idx=nearest(ch,cur);else idx=cur+[-2,-1,-1,1,1,2,0,3,-3][Math.floor(R()*9)];
idx=Math.max(base-2,Math.min(base+10,idx));if(last)idx=nearest(ch,cur)-((nearest(ch,cur)-ch)%7===0?0:0);cur=idx;ev.push([b*16+s,idx,Math.max(1,Math.min(nx-s,6))])}}return ev}
const A=phrase(D.prog,false),B=phrase(rot,true),mel=Array.from({length:256},()=>[]),sh=D.root>=57?-12:0;
const put=(ev,bar0)=>ev.forEach(([s,i,d])=>mel[bar0*16+s].push([N(i)+sh,d]));put(A,0);put(A,4);put(B,8);put(A,12);
const BP=[[0,8],[0,6,8,14],[0,3,8,11],[0,8,10]][Math.floor(R()*4)];return BUILT[D.name]={...D,len:256,chords,mel,BP,N}}
const SEQ={T:null,step:0,next:0,loops:0};
/* songs are rendered once into a sound buffer (OfflineAudioContext) and looped, so playing makes almost no new audio
   nodes. A song plays note by note until its buffer is ready, then switches to the buffer at the top of a loop.
   The next song is rendered while this one plays. Only the current and next songs are kept (mono, about 7 MB each). */
const SBUF={};
function renderSong(T){if(SBUF[T.name])return Promise.resolve(SBUF[T.name]);const OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!OAC||!ac)return Promise.resolve(null);
 const spb=60/T.bpm/4,L=T.len*spb,tail=2.7,sr=ac.sampleRate,off=new OAC(1,Math.ceil((L+tail)*sr),sr),live=ac,liveNB=NB;
 const offNB=off.createBuffer(1,liveNB.length,sr);offNB.getChannelData(0).set(liveNB.getChannelData(0));const out=off.createGain();out.connect(off.destination);
 /* the echo is baked in (1 Dec 2026): the same send, room and level as the live one, rendered once with the song */
 {const s=off.createGain();s.gain.value=.45;const v=off.createConvolver();v.buffer=impulse(2.6,off);const g=off.createGain();g.gain.value=.3;out.connect(s);s.connect(v);v.connect(g);g.connect(off.destination)}
 /* the notes are set up a bar at a time when the phone is idle, not all at once: a whole song is thousands of notes,
    and making them in one go froze the game for a moment at every change of song */
 const later=f=>window.requestIdleCallback?requestIdleCallback(f,{timeout:250}):setTimeout(f,40);
 const ready=new Promise(res=>{let st=0;const slice=()=>{ac=off;NB=offNB;try{for(const e=Math.min(T.len,st+16);st<e;st++)playStep(T,st,st*spb+.02,spb,out)}finally{ac=live;NB=liveNB}if(st<T.len)later(slice);else res()};later(slice)});
 const p=ready.then(()=>off.startRendering()).then(buf=>{const n=Math.round(L*sr),b=live.createBuffer(1,n,sr),d=b.getChannelData(0),x=buf.getChannelData(0);d.set(x.subarray(0,n));
  for(let i=0;i+n<x.length;i++)d[i]+=x[n+i]; /* the last notes ring on into the start of the next loop */
  SBUF[T.name]=b;const keep=[SEQ.T&&SEQ.T.name,TRACKS[(S.track+1)%TRACKS.length].name];for(const k in SBUF)if(!keep.includes(k)&&SBUF[k]instanceof AudioBuffer)delete SBUF[k];return b}).catch(()=>{delete SBUF[T.name];return null});
 SBUF[T.name]=p;return p}
function playTrack(i){S.track=((i%TRACKS.length)+TRACKS.length)%TRACKS.length;save();if(SEQ.src){try{SEQ.src.stop()}catch(e){}SEQ.src=null}SEQ.T=build(TRACKS[S.track]);SEQ.step=0;SEQ.loops=0;if(ac)SEQ.next=ac.currentTime+.1;trSel.value=S.track;
 if(ac&&!musicOff()){const T=SEQ.T;renderSong(T).then(()=>{if(!musicOff())renderSong(build(TRACKS[(S.track+1)%TRACKS.length]))})}}
const musicOff=()=>S.muted||!(S.vol>0);
function sched(){if(!SEQ.T||!ac)return;if(musicOff()){if(SEQ.src){try{SEQ.src.stop()}catch(e){}SEQ.src=null;SEQ.step=0;SEQ.loops=0}SEQ.next=ac.currentTime+.05;return}const T=SEQ.T,spb=60/T.bpm/4,L=T.len*spb;
if(SEQ.src){if(ac.currentTime>=SEQ.end-.1){SEQ.src=null;playTrack(S.track+1)}return} /* the buffer is playing: wait for the song to end */
if(SEQ.next<ac.currentTime-.25)SEQ.next=ac.currentTime+.05;
if(S.saver&&SEQ.step===0&&!(SBUF[T.name]instanceof AudioBuffer)){SEQ.next=ac.currentTime+.05;return} /* Battery saver: no note-by-note playing; wait for the rendered song */
while(SEQ.next<ac.currentTime+.15){if(SEQ.step===0&&SBUF[T.name]instanceof AudioBuffer){const src=ac.createBufferSource();src.buffer=SBUF[T.name];src.loop=true;src.connect(musicBuf);src.start(SEQ.next);SEQ.end=SEQ.next+(2-SEQ.loops)*L;src.stop(SEQ.end+.05);SEQ.src=src;return}
playStep(T,SEQ.step,SEQ.next,spb);SEQ.next+=spb;SEQ.step++;if(SEQ.step>=T.len){SEQ.step=0;if(++SEQ.loops>=2){playTrack(S.track+1);return}}}}
function playStep(T,st,t,spb,to){const bar=st>>4,s=st&15,ch=T.chords[bar],N=T.N,out=to||musicBus;
if(s===0)for(const x of[0,2,4])tone(mtof(N(ch+x)+(T.root<55?12:0)),t,spb*15,"sawtooth",.016,out,{a:.25,r:.5,cut:900});
if(T.BP.includes(s))tone(mtof(N(ch)-24+(T.root<52?12:0)),t,spb*1.8,"triangle",.16,out,{a:.005,r:.08});
if(T.arp&&s%2===0){const k=[0,2,4,7][(s>>1)%4];tone(mtof(N(ch+k)+12-(T.root>=57?12:0)),t,spb*1.2,"sine",.032,out,{a:.004,r:.12})}
for(const[m,d]of T.mel[st])tone(mtof(m),t,spb*d*.9,T.lead,T.lead==="square"?.02:T.lead==="sawtooth"?.016:.05,out,{a:.012,r:.12,cut:T.lead==="triangle"?0:1500});
{const dr=Math.max(1,T.drums);if(s===0||s===8||(dr>1&&(s===10||s===14)&&bar%2)||(dr===1&&s===11&&bar%4===3))kick(t,out);if(s%2===0)noiseHit(t,.045,s%4===2?.07:.035,"highpass",7000,out);
if(s===4||s===12){noiseHit(t,.16,.16,"bandpass",1800,out,.8);tone(190,t,.03,"triangle",.12,out,{a:.001,r:.08,slide:120})}if(dr>1&&s===15&&bar%4===3)noiseHit(t,.1,.09,"bandpass",2400,out,.9);if(s===0&&bar%8===0)noiseHit(t,.9,.05,"highpass",5000,out)}}
function setVol(){if(ac){const v=S.muted?0:S.vol*.55;musicBus.gain.setTargetAtTime(v,ac.currentTime,.05);musicBuf.gain.setTargetAtTime(v,ac.currentTime,.05)}muteB.style.opacity=S.muted?.45:1}

/* sound effects */
function sfxChime(hi){if(typeof buzz==="function")buzz(hi);if(!ac)return;const t=ac.currentTime+.01,b=hi?79:72;[0,4,7,12].forEach((x,i)=>tone(mtof(b+x),t+i*.07,.05,"sine",.11,sfxBus,{a:.004,r:.9}))}
function sfxTick(){if(!ac)return;tone(mtof(91+Math.floor(Math.random()*5)),ac.currentTime,.01,"sine",.025,sfxBus,{a:.002,r:.2})}
function sfxRattle(){if(!ac)return;const t=ac.currentTime+.01;[0,.09,.21].forEach((d,i)=>{noiseHit(t+d,.08,.35,"bandpass",3200-i*400,sfxBus,5);tone(700-i*90,t+d,.02,"square",.03,sfxBus,{a:.001,r:.06})})}
/* tumbling locks, the bolt, then creaking hinges and the door coming to rest */
function sfxUnlock(){if(!ac)return;const t=ac.currentTime+.05;
[0,.2,.36,.48,.57,.64].forEach((d,i)=>{noiseHit(t+d,.045,.5,"bandpass",2200+i*260,sfxBus,9);tone(1500+i*140,t+d,.015,"square",.03,sfxBus,{a:.001,r:.04})});
noiseHit(t+.85,.3,.8,"lowpass",500,sfxBus);tone(120,t+.85,.12,"sine",.5,sfxBus,{a:.002,r:.2,slide:45});
const c=t+1.15,d=2.6,o=ac.createOscillator(),bp=ac.createBiquadFilter(),pk=ac.createBiquadFilter(),g=ac.createGain();o.type="sawtooth";
const n=64,fc=new Float32Array(n),bc=new Float32Array(n);let v=38;for(let i=0;i<n;i++){v=clamp(v+(Math.random()-.5)*14,22,75);fc[i]=v;bc[i]=700+Math.sin(i*.4)*250+Math.random()*200}
o.frequency.setValueCurveAtTime(fc,c,d);bp.type="bandpass";bp.Q.value=7;bp.frequency.setValueCurveAtTime(bc,c,d);pk.type="peaking";pk.frequency.value=1400;pk.gain.value=8;pk.Q.value=3;
g.gain.setValueAtTime(0,c);g.gain.linearRampToValueAtTime(.35,c+.3);g.gain.setValueAtTime(.3,c+d-.6);g.gain.linearRampToValueAtTime(0,c+d);
o.connect(bp);bp.connect(pk);pk.connect(g);g.connect(sfxBus);o.start(c);o.stop(c+d+.05);
noiseHit(c+d-.1,.45,.5,"lowpass",250,sfxBus);tone(70,c+d-.1,.15,"sine",.4,sfxBus,{a:.003,r:.3,slide:40})}

/* ---------- music widget ---------- */
const trSel=document.getElementById("track"),muteB=document.getElementById("mute"),volI=document.getElementById("vol");
TRACKS.forEach((t,i)=>{const o=document.createElement("option");o.value=i;o.textContent=t.name;trSel.appendChild(o)});trSel.value=S.track;volI.value=S.vol;setVol();
trSel.addEventListener("change",()=>{audioInit();playTrack(+trSel.value)});
document.getElementById("nexttr").addEventListener("click",()=>{audioInit();playTrack(S.track+1)});
muteB.addEventListener("click",()=>{audioInit();S.muted=!S.muted;save();setVol();if(!musicOff())playTrack(S.track)});
volI.addEventListener("input",()=>{audioInit();const was=musicOff();S.vol=+volI.value;if(S.muted&&S.vol>0)S.muted=false;save();setVol();if(was&&!musicOff())playTrack(S.track)});
let toastT;function toast(m){const e=document.getElementById("toast");e.textContent=m;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,2600)}

