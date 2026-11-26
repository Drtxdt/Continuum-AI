// Things a web page can know about you without asking. Read locally, never sent anywhere.
import { hhmm } from '../core/util.mjs';
let battery=null,lastInput=Date.now(),hiddenAt=null;
export function osName(ua=navigator.userAgent){
 if(/iPhone|iPad/.test(ua))return 'iOS';if(/Android/.test(ua))return 'Android';if(/Mac OS X/.test(ua))return 'macOS';if(/Windows/.test(ua))return 'Windows';if(/Linux/.test(ua))return 'Linux';return '一台我不认识的设备';
}
export function snapshot(){
 let tz='未知';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||tz;}catch{}
 return {time:hhmm(),os:osName(),screen:`${screen.width}×${screen.height}`,viewport:`${innerWidth}×${innerHeight}`,lang:navigator.language||'zh-CN',tz,battery};
}
export function idleSeconds(){return (Date.now()-lastInput)/1000;}
export function initSignals(getState,{onReturn,onHide}){
 try{navigator.getBattery?.().then(b=>{const up=()=>{battery={level:Math.round(b.level*100),charging:b.charging};};up();b.addEventListener('levelchange',up);b.addEventListener('chargingchange',up);}).catch(()=>{});}catch{}
 for(const ev of ['pointerdown','keydown','wheel','touchstart'])addEventListener(ev,()=>{lastInput=Date.now();},{passive:true});
 document.addEventListener('visibilitychange',()=>{
  const s=getState();
  if(document.hidden){hiddenAt=Date.now();onHide?.(s);}
  else if(hiddenAt){const away=Math.round((Date.now()-hiddenAt)/1000);hiddenAt=null;s.user.away+=away;s.user.lastAway=away;if((s.act===1&&away>=5)||(s.act>=4&&s.act<6&&away>=3)){s.flags.returned=true;s.stats.returns++;}onReturn?.(s,away);}
 });
}
// Watch a textarea for text that was typed and then taken back.
export function watchDrafts(el,getState){
 let peak='';
 el.addEventListener('input',()=>{
  const v=el.value;
  if(v.length>=peak.length||!peak.startsWith(v.slice(0,Math.max(0,v.length-1)))){peak=v;return;}
  const lost=peak.slice(v.length).trim();
  if(v.length===0&&peak.trim().length>=3||lost.length>=4){
   const s=getState();const d=peak.trim().slice(0,40);
   if(d&&!s.user.drafts.includes(d)){s.user.drafts.push(d);s.user.drafts=s.user.drafts.slice(-6);}
   peak=v;
  }
 });
 return {sent(){peak='';}};
}
