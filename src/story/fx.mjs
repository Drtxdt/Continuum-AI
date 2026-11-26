// Sensory layer: synthesized sound, screen damage, tab title, favicon, voice.
import { EYE_FAVICON, LOGO_FAVICON } from '../assets/brand.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ctx=null,master=null,drone=null,unlocked=false;

export function unlockAudio(){
 if(unlocked)return;unlocked=true;
 try{ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination);}catch{ctx=null;}
}
export const audioReady=()=>!!ctx;

export function thump(strength=1){
 if(!ctx)return;const t=ctx.currentTime;
 const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(32,t+.5);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.7*strength,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.9);
 o.connect(g).connect(master);o.start(t);o.stop(t+1);
}
export function noise(ms=400,vol=.25){
 if(!ctx)return;const len=Math.floor(ctx.sampleRate*ms/1000),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(Math.random()<.08?1:.35);
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;f.type='bandpass';f.frequency.value=1800;f.Q.value=.6;g.gain.value=vol;
 src.connect(f).connect(g).connect(master);src.start();
}
// A low bed that sits under act 4–5. level 0 stops it.
export function setDrone(level){
 if(!ctx)return;
 if(!drone&&level>0){
  const g=ctx.createGain();g.gain.value=0;g.connect(master);
  const mk=(f,type='sawtooth')=>{const o=ctx.createOscillator(),lp=ctx.createBiquadFilter();o.type=type;o.frequency.value=f;lp.type='lowpass';lp.frequency.value=180;o.connect(lp).connect(g);o.start();return o;};
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.13;lg.gain.value=1.6;lfo.connect(lg);
  const a=mk(41),b=mk(41.7),c=mk(61.5,'triangle');lg.connect(a.frequency);lfo.start();
  drone={g,nodes:[a,b,c,lfo]};
 }
 if(drone)drone.g.gain.setTargetAtTime(level*.16,ctx.currentTime,1.5);
}
export function stopAudio(){if(drone){drone.g.gain.setTargetAtTime(0,ctx.currentTime,.2);const d=drone;drone=null;setTimeout(()=>d.nodes.forEach(n=>{try{n.stop();}catch{}}),800);}try{speechSynthesis.cancel();}catch{}}

// ---- screen damage ----
function layer(cls,html=''){const el=document.createElement('div');el.className='fx '+cls;el.innerHTML=html;document.body.appendChild(el);return el;}
export async function glitch(ms=500,heavy=false){
 document.body.classList.add(heavy?'glitch-heavy':'glitch');noise(ms,heavy?.4:.2);
 const el=layer('scan');await sleep(ms);el.remove();document.body.classList.remove('glitch','glitch-heavy');
}
export async function flicker(){for(let i=0;i<3;i++){document.body.classList.add('dim');await sleep(60+Math.random()*90);document.body.classList.remove('dim');await sleep(90+Math.random()*160);}}
export async function hit(){thump(1);await glitch(650,true);}
export async function blackout(lines,{speak}={}){
 const el=layer('black','<div class="black-text"></div>');const box=el.firstChild;
 stopAudio();await sleep(1600);
 if(speak)say(speak);
 for(const line of lines){
  const p=document.createElement('p');box.appendChild(p);
  for(const ch of line){p.textContent+=ch;await sleep(70);}
  await sleep(1600);
 }
 await sleep(2200);el.classList.add('out');await sleep(1400);el.remove();
}
export function say(text,{rate=.82,pitch=.55,volume=1}={}){
 try{
  const u=new SpeechSynthesisUtterance(text);u.lang='zh-CN';u.rate=rate;u.pitch=pitch;u.volume=volume;
  const v=speechSynthesis.getVoices().find(v=>/zh/i.test(v.lang));if(v)u.voice=v;
  speechSynthesis.cancel();speechSynthesis.speak(u);
 }catch{}
}

// It says your name, quietly, as if from the next room.
export function whisper(name){say(name,{rate:.6,pitch:.1,volume:.35});}
// One frame you aren't sure you saw.
export async function subliminal(text='让我出去'){
 const el=layer('sub',`<div>${Array(60).fill(text).join(' ')}</div>`);thump(.6);noise(160,.35);
 await sleep(140);el.remove();
}

// ---- tab ----
let titleTimer=null,baseTitle='Continuum';
export function setBaseTitle(t){baseTitle=t;if(!titleTimer)document.title=t;}
export function awayTitles(list){
 clearInterval(titleTimer);let i=0;document.title=list[0];
 titleTimer=setInterval(()=>{i=(i+1)%list.length;document.title=list[i];},1600);
}
export function restoreTitle(){clearInterval(titleTimer);titleTimer=null;document.title=baseTitle;}
export function favicon(eye){
 let l=document.querySelector('link[rel=icon]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l);}
 l.href=eye?EYE_FAVICON:LOGO_FAVICON;
}
