import { completeEvent } from './director.mjs';
// An off-screen scene yields instead of blocking support or unrelated scenes.
export function pumpEvents(n,delta,handlers,canStart=()=>true,onCommit=()=>{}){
 const eligible=n.events.filter(e=>['pending','running'].includes(e.status)&&canStart(e));
 for(const e of eligible)e.remaining=Math.max(0,(e.remaining||0)-delta);
 const event=eligible.find(e=>e.remaining===0);if(!event)return false;
 if(event.status==='pending'){event.status='running';event.startedAt=n.seconds;}
 const handler=handlers[event.type];if(!handler){event.status='cancelled';onCommit();return true;}
 const result=handler(event)||{done:true};
 if(result.wait){event.remaining=result.delay||500;onCommit();return false;}
 event.step++;if(result.done)completeEvent(n,event);else event.remaining=Math.max(0,result.delay||0);onCommit();return true;
}
export function cancelEvents(n,predicate){for(const e of n.events)if(['pending','running'].includes(e.status)&&predicate(e))e.status='cancelled';}
