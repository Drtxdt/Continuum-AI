// Two tabs = two people. The first tab is the "holder" (leader): it runs the story and
// writes the save. Any other tab is the "other holder" (follower): read-only, it watches.
// Local only: BroadcastChannel, with no network involved.
const id=Math.random().toString(36).slice(2,10);
let ch=null,role='leader',peers=new Map(),handlers={};
const now=()=>Date.now();
const seen=new Set();
// Two transports: BroadcastChannel, plus localStorage "storage" events (works for file:// pages).
function post(msg){
 const m={...msg,from:id,n:Math.random().toString(36).slice(2)};seen.add(m.n);
 try{ch?.postMessage(m);}catch{}
 try{localStorage.setItem('continuum.bus',JSON.stringify(m));}catch{}
}

export function initTabs(h){
 handlers=h;
 try{ch=new BroadcastChannel('continuum');}catch{ch=null;}
 const handle=m=>{
  if(!m||m.from===id||seen.has(m.n))return;seen.add(m.n);if(seen.size>400)seen.clear();
  if(m.type==='hello'){if(role==='leader')post({type:'here'});peers.set(m.from,now());handlers.onPeer?.();}
  else if(m.type==='here'){if(role==='leader'&&deciding){role='follower';handlers.onRole?.(role);}peers.set(m.from,now());}
  else if(m.type==='beat'){peers.set(m.from,now());if(m.leader&&role==='leader'&&m.since<since){role='follower';handlers.onRole?.(role);}}
  else if(m.type==='take'){if(role==='leader'){role='follower';handlers.onRole?.(role);}}
  else if(m.type==='bye'){peers.delete(m.from);handlers.onPeer?.();}
  else handlers.onMessage?.(m);
 };
 if(ch)ch.onmessage=e=>handle(e.data);
 addEventListener('storage',e=>{if(e.key==='continuum.bus'&&e.newValue){try{handle(JSON.parse(e.newValue));}catch{}}});
 let deciding=true;const since=now();
 post({type:'hello'});
 setTimeout(()=>{deciding=false;},350);
 setInterval(()=>{
  post({type:'beat',leader:role==='leader',since});
  const cut=now()-5000;for(const [k,t] of peers)if(t<cut)peers.delete(k);
  // the holder left: the watcher takes over
  if(role==='follower'&&peers.size===0){role='leader';handlers.onRole?.(role);}
  handlers.onPeer?.();
 },2000);
 addEventListener('pagehide',()=>post({type:'bye'}));
 return {
  role:()=>role,
  post,
  peers:()=>peers.size,
  take(){post({type:'take'});role='leader';handlers.onRole?.(role);}
 };
}
