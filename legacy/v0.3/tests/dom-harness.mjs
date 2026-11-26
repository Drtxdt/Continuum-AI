import { JSDOM,VirtualConsole } from 'jsdom';
import { readFile } from 'node:fs/promises';
const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
export function boot({saved,hash='chat'}={}){
 let now=0,id=0;const timers=new Map(),errors=[];
 const dom=new JSDOM(html,{url:'http://continuum.test/#'+hash,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole().on('jsdomError',e=>errors.push(e)),beforeParse(w){
  w.structuredClone=structuredClone;w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.scrollTo=()=>{};w.CSS||={};w.CSS.escape=s=>String(s).replace(/[^a-z0-9_-]/gi,'\\$&');
  Object.defineProperty(w.performance,'now',{value:()=>now});
  w.Date.now=()=>1795600000000+now;
  w.setTimeout=(fn,delay=0)=>{timers.set(++id,{fn,at:now+Math.max(1,Number(delay)||0),interval:0});return id;};
  w.clearTimeout=i=>timers.delete(i);w.setInterval=(fn,delay=1)=>{timers.set(++id,{fn,at:now+delay,interval:delay});return id;};w.clearInterval=w.clearTimeout;w.requestAnimationFrame=fn=>w.setTimeout(()=>fn(now),1);w.cancelAnimationFrame=w.clearTimeout;
  if(saved)w.localStorage.setItem('continuum.experience.v2',JSON.stringify(saved));
 }});
 function advance(ms){const until=now+ms;let calls=0;while(true){const next=[...timers].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;if(++calls>200000)throw Error('Timer loop');const[key,t]=next;now=t.at;if(t.interval)t.at+=t.interval;else timers.delete(key);t.fn();}now=until;}
 const q=selector=>dom.window.document.querySelector(selector),all=selector=>[...dom.window.document.querySelectorAll(selector)];
 function click(selector){const n=q(selector);if(!n)throw Error('Missing UI '+selector);n.click();advance(2);}
 function fill(selector,value){const n=q(selector);n.value=value;n.dispatchEvent(new dom.window.Event('input',{bubbles:true}));}
 function send(text){fill('#prompt',text);q('#composer').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));}
 const savedState=()=>{dom.window.dispatchEvent(new dom.window.Event('pagehide'));return JSON.parse(dom.window.localStorage.getItem('continuum.experience.v2'));};
 return{dom,q,all,advance,click,fill,send,savedState,errors,close:()=>dom.window.close()};
}
