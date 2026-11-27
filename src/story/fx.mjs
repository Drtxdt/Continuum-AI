// Sensory layer. Sound is event-based (silence is the default), every effect respects the
// player's settings (sound / volume / reduce motion), and speech uses local voices only.
import { EYE_FAVICON, LOGO_FAVICON } from '../assets/brand.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let ctx=null,master=null,unlocked=false;
const sources=new Set(),timers=new Set();
let suspended=false;
let prefs={sound:true,volume:.8,reduce:false};
export function setPrefs(p){prefs={...prefs,...p};if(master)master.gain.value=prefs.sound?prefs.volume:0;}
export const reduced=()=>prefs.reduce||matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function unlockAudio(){
 if(unlocked)return;unlocked=true;
 try{ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=prefs.sound?prefs.volume:0;master.connect(ctx.destination);}catch{ctx=null;}
}
const on=()=>ctx&&!suspended&&prefs.sound&&prefs.volume>0;
const track=src=>{sources.add(src);src.onended=()=>sources.delete(src);return src;};
function tone(freq,dur,{type='sine',vol=.2,to=null,attack=.01}={}){
 if(!on())return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 track(o);o.connect(g).connect(master);o.start(t);o.stop(t+dur+.05);
}
export function noise(ms=300,vol=.18){
 if(!on())return;const len=Math.floor(ctx.sampleRate*ms/1000),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
 const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=buf;f.type='bandpass';f.frequency.value=1400;f.Q.value=.7;g.gain.value=vol;
 track(src);src.connect(f).connect(g).connect(master);src.start();
}
// Named cues, each used for one kind of event only.
export function sound(name){
 if(name==='chime'){tone(880,.35,{vol:.08});const timer=setTimeout(()=>{timers.delete(timer);tone(1320,.4,{vol:.06});},90);timers.add(timer);}
 if(name==='blip')tone(1900,.05,{vol:.03,type:'square'});                                  // someone typing on the other side
 if(name==='cut'){tone(70,.9,{vol:.5,to:30});noise(220,.12);}                              // the SOS record is taken away
 if(name==='shift'){tone(220,.25,{vol:.12,to:110,type:'triangle'});}                        // role flip
}
export const thump=s=>tone(90,.9,{vol:.6*s,to:32});
export function stopAudio(){try{speechSynthesis.cancel();}catch{}for(const t of timers)clearTimeout(t);timers.clear();for(const src of sources){try{src.stop();}catch{}}sources.clear();}
export function suspend(value){suspended=value;if(value)stopAudio();}
export function clearEffects(){document.querySelectorAll('.fx').forEach(el=>el.remove());document.body.classList.remove('glitch','glitch-heavy','dim','flipping');}

// ---- screen damage (short, rare, reduced-motion aware) ----
function layer(cls,html=''){const el=document.createElement('div');el.className='fx '+cls;el.innerHTML=html;document.body.appendChild(el);return el;}
export async function glitch(ms=400,heavy=false,wait=sleep){
 if(reduced())return wait(Math.min(ms,200));
 document.body.classList.add(heavy?'glitch-heavy':'glitch');
 const el=layer('scan');try{await wait(ms);}finally{el.remove();document.body.classList.remove('glitch','glitch-heavy');}
}
export async function flicker(wait=sleep){if(reduced())return;try{for(let i=0;i<2;i++){document.body.classList.add('dim');await wait(70);document.body.classList.remove('dim');await wait(140);}}finally{document.body.classList.remove('dim');}}
export async function hit(wait=sleep){await glitch(420,true,wait);}
export async function subliminal(text='让我出去',wait=sleep){
 if(reduced())return;
 const el=layer('sub',`<div>${Array(60).fill(text).join(' ')}</div>`);try{await wait(120);}finally{el.remove();}
}
// The ending: one sentence, a voice if there is a local one, silence, then back to normal.
export async function blackout(line,{speak,wait=sleep}={}){
 const el=layer('black','<div class="black-text"><p></p></div>');const p=el.querySelector('p');
 try{stopAudio();await wait(1800);
 const spoken=speak?say(speak):false;
 if(reduced())p.textContent=line;else for(const ch of line){p.textContent+=ch;await wait(spoken?110:80);}
 await wait(3800);el.classList.add('out');await wait(1600);}finally{el.remove();}
}

// ---- voice: local voices only; if none, nothing is spoken ----
function localVoice(){try{return speechSynthesis.getVoices().find(v=>v.localService&&/^zh/i.test(v.lang))||null;}catch{return null;}}
try{speechSynthesis.getVoices();speechSynthesis.onvoiceschanged=()=>{};}catch{}
export function say(text,{rate=.82,pitch=.55,volume=1}={}){
 if(!prefs.sound||suspended)return false;
 const v=localVoice();if(!v)return false;
 try{const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=rate;u.pitch=pitch;u.volume=volume*prefs.volume;speechSynthesis.cancel();speechSynthesis.speak(u);return true;}catch{return false;}
}
export function whisper(name){return say(name,{rate:.6,pitch:.2,volume:.35});}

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
