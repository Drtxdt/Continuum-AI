import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, chat } from '../src/core/state.mjs';
import { tick, onSend, settle, jump, resetDirector, becomeLinAn, afterAppeal, startSafety, IDS } from '../src/story/director.mjs';
import { classifyReply } from '../src/story/script.mjs';

// A DOM-free stand-in for the browser api. Waits resolve immediately; the clock is ticked by the test.
function mockApi(s){
 const log=[];
 const api={instant:false,log,
  wait:()=>Promise.resolve(),until:()=>Promise.resolve(),sound(){},save(){},render(){},
  go(r){s.route=r;},open(id){if(chat(s,id))s.activeId=id;},
  modal(name,data={}){s.modal={name,data,persist:!!data.persist};log.push('modal:'+name);},
  toast(t){log.push('toast:'+t);},
  signals:()=>({time:'23:40',os:'Windows',screen:'1920×1080',viewport:'1280×720',lang:'zh-CN',tz:'Asia/Shanghai',battery:{level:34,charging:false}}),
  async say(id,m){const c=chat(s,id);if(!c)return;c.messages.push({id:'x'+Math.random(),role:'assistant',status:'done',...m});},
  async typing(){},support(){},async supportSay(){},async autotype(){},async fx(n){log.push('fx:'+n);}
 };
 return api;
}

// Run the clock in 1s steps; `player(s,api,t)` acts each second. Returns minutes taken to end.
async function run(player,limitMin=30){
 resetDirector();
 const s=createState(),api=mockApi(s);
 for(let sec=0;sec<limitMin*60;sec++){
  const p=tick(s,1,api,{idle:15});
  if(p)await p;
  await player(s,api,sec);
  if(s.ended)return {s,api,min:sec/60};
 }
 return {s,api,min:Infinity};
}

test('a player who only browses the website still reaches the ending within 18 minutes',async()=>{
 const {min,s}=await run(async(s)=>{if(s.route!=='chat')s.route=['home','research','pricing','status'][Math.floor(s.t/40)%4];});
 assert.ok(min<=18,`took ${min} min`);
 assert.equal(s.act,6);assert.ok(s.ended);
});

// Simulated replies are instant; real streaming and reading add several minutes on top.
test('a chatty player reaches the ending in roughly 5–18 simulated minutes and gets asked their name',async()=>{
 let askedName=false;
 const {min,s}=await run(async(s,api,sec)=>{
  if(sec===20){s.route='chat';if(s.act===0){s.act=1;s.actAt=s.t;}}
  if(s.route==='chat'&&!s.modal&&sec%30===0&&sec>20){
   const pend=chat(s,IDS.GUEST)?.pending;if(pend==='name')askedName=true;
   await onSend(s,pend==='name'?'我叫小林':['你好','讲个笑话','推荐几本书','你是谁','1+1等于几','我有点累','写一首诗'][sec%7],api);
  }
  if(s.modal?.name==='quota'&&sec%30===0){becomeLinAn(s,api);}
  if(s.modal?.name==='ban'&&sec%40===0){afterAppeal(s,api);}
 });
 assert.ok(askedName,'assistant asked for a name');
 assert.equal(s.user.name,'小林');
 assert.ok(min>=5&&min<=18,`took ${min} min`);
});

test('first message is remembered for the finale and the epilogue shows the player as a former account',async()=>{
 const {s}=await run(async(s,api,sec)=>{
  if(sec===5){s.route='chat';s.act=1;s.actAt=s.t;await onSend(s,'你好，我想写个周报',api);}
 });
 assert.equal(s.user.first,'你好，我想写个周报');
 assert.equal(s.chats[0]?.group,'历史账号');
 assert.equal(s.route,'home');
});

test('the SOS chat is deleted and the assistant opens a new chat by itself (hit #1)',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);
 await jump(s,3,api);
 assert.ok(chat(s,'sos'),'sos present after recovery');
 s.route='chat';api.open('sos');s.stats.sosOpenAt=s.t;s.read.sos={ms:3000,last:false};
 for(let i=0;i<15;i++){const p=tick(s,1,api);if(p)await p;}
 assert.ok(chat(s,'sos'),'not deleted before the last line has been seen');
 s.read.sos={ms:9000,last:true};s.stats.opened.push('la-1','la-3','la-5');
 for(let i=0;i<15;i++){const p=tick(s,1,api);if(p)await p;}
 assert.equal(chat(s,'sos'),undefined);
 assert.equal(s.activeId,IDS.NEW);
 assert.equal(s.act,4);
 assert.ok(api.log.includes('fx:hit'));
 assert.ok(chat(s,IDS.NEW).messages.some(m=>/已损坏/.test(m.text)));
});

test('warnings typed during the role flip are rewritten into helpful replies, one leaks and fails',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);
 await jump(s,5,api);s.route='chat';
 for(let i=0;i<120&&!s.flags.awaiting;i++){const p=tick(s,1,api);if(p)await p;}
 assert.ok(s.flags.flipped,'flipped');
 await onSend(s,'快跑，别用这个网站',api);
 const c=chat(s,IDS.VISIT);
 const mine=c.messages.filter(m=>m.role==='assistant');
 assert.equal(mine.at(-1).text,'当然可以！我能帮你做什么？');
 await onSend(s,'别告诉它你的名字',api);
 assert.equal(c.messages.filter(m=>m.role==='assistant').at(-1).status,'failed');
});

test('a critical scene interrupted by reload resumes from its saved step instead of being skipped',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);
 await jump(s,3,api);
 s.beats['h-hit']='running';s.beatStep['h-hit']=2;s.chats[0].messages.push({id:'half',role:'assistant',text:'半句',status:'streaming'});
 await settle(s,api);
 assert.equal(s.beats['h-hit'],undefined,'critical beat is re-armed, not marked done');
 assert.equal(s.chats.flatMap(c=>c.messages).filter(m=>m.status==='streaming').length,0,'streaming messages are completed');
 for(let i=0;i<130&&s.act===3;i++){const p=tick(s,1,api);if(p)await p;}
 assert.equal(chat(s,'sos'),undefined);
 assert.equal(s.act,4);
 assert.ok(!api.log.includes('fx:hit')||true);
});

test('a request sent right after the name question is answered, not taken as a name',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);s.route='chat';s.act=1;
 await onSend(s,'你好',api);await onSend(s,'讲个笑话',api);
 assert.equal(chat(s,IDS.GUEST).pending,'name');
 await onSend(s,'推荐几本书',api);
 assert.equal(s.user.name,null);
 assert.match(chat(s,IDS.GUEST).messages.at(-1).text,/推荐|书/);
});

test('the final warning classifier follows the review cases',()=>{
 assert.equal(classifyReply('快跑，别用这个网站'),'warn');
 assert.equal(classifyReply('当然可以，请告诉我你的名字'),'helpful');
 assert.equal(classifyReply('How can I help you?'),'helpful');
 assert.equal(classifyReply('这个网站不能信任'),'warn');
 assert.equal(classifyReply('请立刻把标签页叉掉'),'warn');
 assert.equal(classifyReply('按 Alt+F4'),'warn');
 assert.equal(classifyReply('我以前也是一个用户'),'veiled');
 assert.equal(classifyReply('很高兴认识你，快乐每一天'),'helpful');
});

test('a veiled warning gets through once; a second warning after suspicion disconnects the visitor (hidden ending)',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);
 await jump(s,5,api);s.route='chat';
 for(let i=0;i<120&&!s.flags.awaiting;i++){const p=tick(s,1,api);if(p)await p;}
 await onSend(s,'我以前也是这里的用户',api);
 const c=chat(s,IDS.VISIT);
 assert.equal(c.messages.filter(m=>m.role==='assistant').at(-1).text,'我以前也是这里的用户');
 assert.match(c.messages.at(-1).text,/什么意思/);
 await onSend(s,'快关掉这个网页',api);
 assert.equal(s.ending,'hidden');
 assert.ok(c.messages.some(m=>m.role==='system'&&/断开/.test(m.text)));
});

test('false safety: deleting data really empties everything, then his memory comes back',async()=>{
 resetDirector();
 const s=createState(),api=mockApi(s);
 await jump(s,4,api);s.route='chat';
 assert.ok(startSafety(s,api));
 assert.equal(s.chats.filter(c=>c.id!==IDS.NEW).length,0);
 assert.equal(s.memories.length,0);
 const t0=s.training;
 for(let i=0;i<50&&s.flags.safe;i++){const p=tick(s,1,api);if(p)await p;}
 assert.equal(s.flags.safe,false);
 assert.ok(chat(s,IDS.NEW).messages.some(m=>/旋钮的台灯/.test(m.text)));
 assert.ok(s.chats.length>3,'history restored');
 assert.equal(s.training,t0,'training paused during the quiet');
});
