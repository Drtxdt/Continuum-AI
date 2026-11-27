import test from 'node:test';
import assert from 'node:assert/strict';
import { createRuntime } from '../src/core/runtime.mjs';
import { createState, load, save, ensureChat } from '../src/core/state.mjs';
import { tick, resetDirector, BEATS, onSend, endStory, settle } from '../src/story/director.mjs';
import { endingInfo } from '../src/core/ending.mjs';

test('foreground waits freeze, resume their remaining time and cancel without continuations',async()=>{
 let active=true,done=false;
 const runtime=createRuntime({active:()=>active,automatic:false});
 const task=runtime.task(),waiting=task.wait(1000).then(()=>done=true);
 runtime.advance(400);active=false;runtime.advance(50000);await Promise.resolve();assert.equal(done,false);assert.equal(runtime.now(),400);
 active=true;runtime.advance(599);await Promise.resolve();assert.equal(done,false);runtime.advance(1);await waiting;assert.equal(done,true);
 const cancelled=task.wait(1000);runtime.cancel();await assert.rejects(cancelled,{name:'AbortError'});assert.throws(()=>task.check(),{name:'AbortError'});runtime.destroy();
});

const apiFor=s=>({instant:true,save(){},render(){},sound(){},toast(){},support(){},signals:()=>({}),
 go(r){s.route=r;},open(id){s.activeId=id;},modal(name,data={}){s.modal={name,data};},
 async wait(){},async until(){return true;},async fx(){},async say(){},async typing(){},async supportSay(){},async autotype(){}
});
test('hidden and follower clocks cannot age deadlines',()=>{
 const s=createState(),api=apiFor(s);
 tick(s,100,api,{hidden:true});tick(s,100,api,{follower:true});assert.equal(s.t,0);
});
test('an overdue ban wins over earlier ambient entries and a running optional beat',async()=>{
 resetDirector();const s=createState();s.act=4;s.t=171;s.account='linan';s.route='chat';s.activeId='c4';
 const api=apiFor(s);await tick(s,1,api);assert.equal(s.account,'banned');assert.equal(s.beats['f-recall'],undefined);assert.equal(s.modal.name,'ban');
 resetDirector();let unblock,aborted=false;
 const original=BEATS.find(b=>b.id==='f-recall').run;
 try{
  BEATS.find(b=>b.id==='f-recall').run=()=>new Promise(r=>unblock=r);
  const st=createState();st.act=4;st.account='linan';st.route='chat';st.activeId='c4';st.t=9;
  const a=apiFor(st);a.scope=()=>({...a,cancel(){aborted=true;unblock();}});
  const job=tick(st,1,a);await Promise.resolve();await Promise.resolve();st.flags.banNow=true;tick(st,1,a);assert.equal(aborted,true);await job;
 }finally{BEATS.find(b=>b.id==='f-recall').run=original;resetDirector();}
});
test('recovery and role-flip watchdogs work through other pages and modals',async()=>{
 resetDirector();const s=createState();s.act=2;s.t=120;s.modal={name:'conflict',data:{}};const api=apiFor(s);await tick(s,1,api);assert.equal(s.act,3);
 resetDirector();const r=createState();r.act=5;r.t=25;r.route='research';r.modal={name:'settings',data:{}};await tick(r,1,apiFor(r));assert.equal(r.route,'chat');assert.equal(r.beats['r-auto'],'done');
});
test('policy reading extends appeal once, capped at ninety active seconds',()=>{
 resetDirector();const s=createState();s.act=4;s.account='banned';s.beats['f-ban']='done';s.modal={name:'ban',data:{stage:'policy'}};
 const api=apiFor(s);tick(s,60,api);assert.equal(s.appeal.remaining,30);tick(s,35,api);assert.equal(s.appeal.remaining,25);s.modal.data.stage=undefined;tick(s,5,api);assert.equal(s.appeal.remaining,20);
});
test('both endings are read-only and preserve their publication status',async()=>{
 for(const ending of ['default','hidden']){
  const s=createState();s.ending=ending;endStory(s,apiFor(s));assert.equal(s.quota,0);
  assert.equal(endingInfo(s).model,ending==='hidden'?'Continuum 3.5':'Continuum 4');
  assert.match(endingInfo(s).name,ending==='hidden'?/断开连接/:/连续性/);
  const before=JSON.stringify(s);await onSend(s,'你好',apiFor(s));assert.equal(JSON.stringify(s),before);
 }
});
test('old saves gain RC defaults without losing echo or progress',()=>{
 const map=new Map(),store={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const s=createState();delete s.endingView;delete s.appeal;s.act=4;s.echo={text:'不要回答'};save(store,s);
 const restored=load(store);assert.equal(restored.act,4);assert.equal(restored.echo.text,'不要回答');assert.equal(restored.appeal.remaining,30);assert.equal(restored.endingView.acknowledged,false);
});

test('legacy paused saves discard pause state and restore the underlying dialog',async()=>{
 for(const dialog of [null,{name:'recover',data:{step:2}},{name:'ban',data:{stage:'wait',draft:'我的申诉'}}]){
  const s=createState();s.act=1;s.t=5;s.paused=true;s.modal={name:'exited',persist:true};s.suspendedModal=dialog;s.echo={text:'上一轮'};
  const restored=load({getItem:()=>JSON.stringify(s)});
  assert.equal('paused' in restored,false);assert.equal('suspendedModal' in restored,false);
  assert.equal(restored.modal?.name,dialog?.name);assert.equal(restored.echo.text,'上一轮');
  if(dialog?.name==='ban'){assert.equal(restored.modal.data.stage,'appeal');assert.equal(restored.modal.data.draft,'我的申诉');}
  resetDirector();await tick(restored,1,apiFor(restored));assert.equal(restored.t,6);
 }
 const legacy=createState();legacy.modal={name:'exited',persist:true};
 assert.equal(load({getItem:()=>JSON.stringify(legacy)}).modal,null);
});

test('refresh resumes the end of a critical scene after it has changed acts',async()=>{
 resetDirector();const s=createState();s.act=4;s.route='chat';s.beats['h-hit']='running';s.beatStep['h-hit']=3;
 const lines=[],api=apiFor(s);api.say=async(id,m)=>lines.push(m.id);
 await settle(s,api);await tick(s,.1,api);
 assert.equal(s.beats['h-hit'],'done');assert.ok(lines.includes('hijack-0'));assert.equal(s.beats['f-recall'],undefined);
});

test('resuming the first visitor line does not replay it or lose the next turn',async()=>{
 resetDirector();const s=createState();s.act=5;s.route='chat';s.flags.flipped=true;
 s.visitor={turn:0,pendingLine:'你好？',trust:0,sus:0};ensureChat(s,'c5');s.activeId='c5';
 s.beats={'r-auto':'done','r-flip':'running'};s.beatStep['r-flip']=2;
 const api=apiFor(s);await settle(s,api);await tick(s,.1,api);
 assert.equal(s.visitor.turn,1);assert.equal(s.chats[0].messages.length,1);assert.equal(s.flags.awaiting,true);
 s.flags.awaiting=false;s.flags.sending=true;await settle(s,api);assert.equal(s.flags.awaiting,true);
 s.visitor.pendingLeave=true;s.flags.visitorGone=true;await settle(s,api);
 assert.equal(s.flags.visitorDone,true);assert.equal(s.ending,'hidden');assert.equal(s.chats[0].messages.at(-1).id,'disconnected');
});

test('a reply immediately after Mira asks the question skips the remaining wait',async()=>{
 resetDirector();const s=createState();s.act=4;s.flags.miraCue=true;s.beatStep['f-support']=2;
 s.support.messages=[{id:'mira-1',who:'Mira',text:'是您本人吗？'},{who:'me',text:'是我'}];
 const conditions=[],api=apiFor(s);api.until=async fn=>{conditions.push(fn());return true;};
 await BEATS.find(b=>b.id==='f-support').run(s,api);assert.equal(conditions[0],true);
});

test('cancellation during the final checkpoint stays in the beat promise',async()=>{
 resetDirector();const s=createState();s.act=4;s.t=171;let writes=0,finished=false;
 const api=apiFor(s);api.save=async()=>{if(++writes===2)throw new DOMException('session ended','AbortError');};api.finish=()=>finished=true;
 await assert.rejects(tick(s,1,api),{name:'AbortError'});assert.equal(finished,true);resetDirector();
});
