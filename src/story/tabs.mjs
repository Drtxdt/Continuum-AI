// Web Locks own the director; heartbeat expiry only affects presence.
const CONTROL='continuum.control',BUS='continuum.bus';
const uid=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);
export function initTabs(h,storage=globalThis.localStorage){
 const id=uid(),name='continuum:'+location.pathname,peers=new Map(),seen=new Set();
 let role='follower',term=null,generation=null,release=null,stopped=false,claiming=false,local=null;
 let request=null,channel=null,readyResolve;
 const ready=new Promise(r=>readyResolve=r),locked=!!navigator.locks;
 const read=()=>{try{return JSON.parse(storage?.getItem(CONTROL)||'null')||local;}catch{return local;}};
 const write=v=>{local=v;try{storage?.setItem(CONTROL,JSON.stringify(v));}catch{}};
 const transaction=fn=>locked?navigator.locks.request(name+':write',fn):Promise.resolve().then(fn);
 function post(m){const msg={...m,from:id,n:uid(),generation};seen.add(msg.n);try{channel?.postMessage(msg);}catch{}try{storage?.setItem(BUS,JSON.stringify(msg));}catch{}}
 function own(){const c=read();return !stopped&&role==='leader'&&c?.generation===generation&&c.owner===id&&c.term===term;}
 async function yieldRole(){
  if(role==='leader')await h.onYield?.();
  role='follower';term=null;await h.onRole?.(role);release?.();release=null;
 }
 async function granted(){
  let ok=false;
  await transaction(()=>{const c=read()||{generation:uid()};if(c.handoff&&c.handoff!==id)return;
   generation=c.generation;term=uid();write({generation,owner:id,term});ok=true;});
  if(!ok)return;
  const tenure=new Promise(r=>release=r);
  role='leader';post({type:'leader'});await h.onRole?.(role);readyResolve();
  await tenure;
 }
 function claim(){
  if(stopped||claiming)return;claiming=true;
  if(locked){
   request=new AbortController();
   navigator.locks.request(name+':leader',{signal:request.signal},async()=>{
    if(!stopped)await granted();
   }).catch(e=>{if(e.name!=='AbortError')console.error('[tabs]',e);}).finally(()=>{
    claiming=false;if(!stopped)setTimeout(claim,250);
   });
  }else{
   // No timeout-based takeover without a real mutex. Occupied slots remain read-only.
   const c=read();if(!c?.owner){generation=c?.generation||uid();term=uid();write({generation,owner:id,term});role='leader';h.onRole?.(role);}
   else generation=c.generation;
   claiming=false;readyResolve();
  }
 }
 async function resetNotice(){
  if(stopped)return;stopped=true;request?.abort();
  h.onReset?.();role='follower';term=null;release?.();release=null;
 }
 async function handle(m){
  if(!m||m.from===id||seen.has(m.n))return;seen.add(m.n);if(seen.size>500)seen.clear();
  if(m.type==='reset'){if(read()?.generation!==generation)await resetNotice();return;}
  if(stopped)return;
  if(m.type==='take'&&role==='leader'){await yieldRole();return;}
  if(['hello','leader','beat'].includes(m.type)){
   peers.set(m.from,{at:Date.now(),leader:m.type==='leader'||m.leader});h.onPeer?.();
   if(m.type==='hello')post({type:'beat',leader:role==='leader'});
  }else if(m.type==='bye'){peers.delete(m.from);h.onPeer?.();}
  else if(m.generation===generation)h.onMessage?.(m);
 }
 try{channel=new BroadcastChannel(name);channel.onmessage=e=>{handle(e.data).catch(console.error);};}catch{}
 addEventListener('storage',e=>{
  if(e.key===BUS&&e.newValue){try{handle(JSON.parse(e.newValue)).catch(console.error);}catch{}}
  if(e.key===CONTROL&&generation&&read()?.generation!==generation)resetNotice();
 });
 generation=read()?.generation||null;
 claim();post({type:'hello'});
 setTimeout(()=>{generation||=read()?.generation;readyResolve();},150);
 const heartbeat=setInterval(()=>{
  if(stopped)return;post({type:'beat',leader:role==='leader'});
  for(const [k,v]of peers)if(Date.now()-v.at>10000&&!v.leader)peers.delete(k);
  h.onPeer?.();
 },2000);
 addEventListener('pagehide',()=>{post({type:'bye'});stopped=true;request?.abort();release?.();clearInterval(heartbeat);
  if(!locked&&read()?.owner===id)write({...read(),owner:null,term:null});});
 return {ready,role:()=>role,owns:own,post,peers:()=>peers.size,
  async save(fn){const g=generation,t=term;return transaction(()=>{if(own()&&g===generation&&t===term){fn();return true;}return false;});},
  async take(){
   if(stopped)return false;
   if(!locked&&read()?.owner&&read().owner!==id)return false;
   await transaction(()=>write({...read(),handoff:id}));post({type:'take'});claim();return true;
  },
  async reset(fn){
   await transaction(()=>{const next=uid();write({generation:next,owner:null,term:null});fn();generation=next;});
   post({type:'reset'});stopped=true;request?.abort();release?.();clearInterval(heartbeat);
  }
 };
}
