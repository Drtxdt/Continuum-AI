// One foreground clock for all narrative work. Pauses keep remaining waits;
// cancellation rejects them, so old continuations cannot reach their next write.
export const isCancelled=e=>e?.name==='AbortError';
const cancelled=()=>new DOMException('Session no longer active','AbortError');
export function createRuntime({active=()=>true,speed=1,automatic=true}={}){
 let time=0,generation=0,last=performance.now();
 const jobs=new Set(),tasks=new Set();
 function advance(ms){
  if(active())time+=Math.max(0,ms)*speed;
  for(const job of [...jobs]){
   if(job.task.signal.aborted||job.generation!==generation){jobs.delete(job);job.reject(cancelled());}
   else if(active()&&time>=job.until){jobs.delete(job);job.resolve();}
  }
 }
 const timer=automatic?setInterval(()=>{const now=performance.now();advance(Math.min(250,now-last));last=now;},25):null;
 function task(){
  const controller=new AbortController(),epoch=generation;
  const t={signal:controller.signal,
   check(){if(epoch!==generation||controller.signal.aborted)throw cancelled();},
   cancel(){controller.abort();tasks.delete(t);advance(0);},
   wait(ms=0){t.check();return new Promise((resolve,reject)=>{jobs.add({task:t,generation:epoch,until:time+Math.max(0,ms),resolve,reject});advance(0);});},
   async until(fn,max=30000){const end=time+max;while(!fn()&&time<end)await t.wait(Math.min(100,end-time));t.check();return !!fn();},
   done(){tasks.delete(t);}
  };
  tasks.add(t);return t;
 }
 return {task,advance,now:()=>time,
  cancel(){generation++;for(const t of [...tasks])t.cancel();advance(0);},
  destroy(){if(timer)clearInterval(timer);this.cancel();}
 };
}
