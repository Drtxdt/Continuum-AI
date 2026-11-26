// The director: an ordered beat table. Each beat fires on a player action OR when its
// fallback timer runs out, so the story always moves. Beats are idempotent: replaying a
// beat in `instant` mode (on reload or debug jump) settles it into its end state.
import { ensureChat, addMsg, chat, removeChat, QUOTA } from '../core/state.mjs';
import { respond, extractName, thinking } from '../chat/responder.mjs';
import { dayPart, hhmm, pick } from '../core/util.mjs';
import * as T from './script.mjs';

const GUEST='g1',NEW='c4',VISIT='c5';
export const IDS={GUEST,NEW,VISIT};
const since=(s,x)=>s.t-(x||0);
const inChat=s=>s.route==='chat'&&!s.modal;
const train=(s,n)=>{s.training=Math.min(100,+(s.training+n).toFixed(2));};
export function setAct(s,a){if(s.act!==a){s.act=a;s.actAt=s.t;}}

// ---------------- beats ----------------
export const BEATS=[
 // ---- act 0 · the website ----
 {id:'w-hello',act:0,when:s=>s.t>=60&&s.route!=='chat',async run(s,api){api.support('Continuum 助手',`${dayPart()}好！想试试 Continuum 3.5 吗？不用注册，直接就能聊。`,{cta:true});}},
 {id:'w-nudge',act:0,when:s=>s.t>=120&&s.route!=='chat',async run(s,api){api.support('Continuum 助手','我在这里等你。',{cta:true});}},
 {id:'w-pull',act:0,when:s=>s.t>=180&&s.route!=='chat',async run(s,api){api.support('Continuum 助手','我先帮你打开了。');await api.wait(1800);api.go('chat');}},

 // ---- act 1 · normal guest chat ----
 {id:'g-open',act:1,when:s=>s.stats.sent===0&&since(s,s.actAt)>=20&&inChat(s),async run(s,api){ensureChat(s,GUEST,{title:'新对话'});s.activeId=GUEST;api.render();await api.say(GUEST,{text:T.OPEN_LINE(dayPart())});}},
 {id:'g-ghost',act:1,when:s=>s.stats.sent>=2||since(s,s.actAt)>=60,async run(s,api){
  if(!chat(s,'ghost'))s.chats.push({...structuredClone(T.GHOST_CHAT),unread:true,createdAt:Date.now()-86400000});api.render();}},
 {id:'g-typing',act:1,gap:20,when:(s,c)=>inChat(s)&&c.idle>=8&&since(s,s.actAt)>=30&&s.activeId===GUEST,async run(s,api){await api.fx('phantomTyping',2600);}},
 // the other conversation keeps changing its own title
 {id:'g-ghost-title',act:1,repeat:true,gap:22,when:s=>s.beats['g-ghost']==='done'&&(s.flags.ghostStep||0)<3&&!!chat(s,'ghost'),async run(s,api){
  const step=(s.flags.ghostStep||0)+1;s.flags.ghostStep=step;const c=chat(s,'ghost');
  c.title=[null,'你好？','你在吗',s.user.name?s.user.name+'？':'是你吗'][step];c.unread=true;
  if(step===3)c.messages.push({id:'ghost-3',role:'user',text:c.title,status:'done',time:'03:14'});api.render();}},
 // a player who goes quiet gets asked for
 {id:'g-idle',act:1,gap:15,when:(s,c)=>inChat(s)&&s.stats.sent>=1&&c.idle>=35&&s.quota>0&&!s.pending&&!!chat(s,GUEST),async run(s,api){await api.say(GUEST,{text:s.user.name?`${s.user.name}，你还在吗？`:'你还在吗？'});}},
 {id:'g-back',act:1,when:s=>s.flags.returned&&chat(s,GUEST),async run(s,api){s.flags.returned=false;await api.say(GUEST,{text:'欢迎回来。'});}},
 {id:'g-save',act:1,when:s=>since(s,s.actAt)>=150&&s.quota>0,async run(s,api){
  ensureChat(s,GUEST,{title:'新对话'});await api.say(GUEST,{text:T.SAVE_PROMPT});s.quota=0;await api.wait(1500);startAccount(s,api);}},

 // ---- act 2 · quota, sign-up, "account already exists" ----
 {id:'a-reopen',act:2,repeat:true,gap:22,when:s=>!s.modal&&s.account==='guest'&&since(s,s.actAt)<75,async run(s,api){api.modal('quota');}},
 {id:'a-auto',act:2,when:s=>since(s,s.actAt)>=75&&s.account==='guest',async run(s,api){
  api.modal('linked',{auto:true});await api.wait(4200);becomeLinAn(s,api);}},

 // ---- act 3 · Lin An's history → hit #1 ----
 {id:'h-hit',act:3,when:s=>(s.stats.sosOpenAt!=null&&s.activeId==='sos'&&inChat(s)&&since(s,s.stats.sosOpenAt)>=6&&(s.stats.opened.filter(id=>id.startsWith('la-')).length>=3||since(s,s.actAt)>=60))||since(s,s.actAt)>=120,async run(s,api){
  if(chat(s,'sos')){
   if(s.activeId!=='sos'||s.route!=='chat'){api.go('chat');api.open('sos');await api.wait(6000);}
   for(const [line,pause] of T.SOS_LIVE){
    await api.typing('sos',1600+line.length*60,'linan');
    addMsg(s,'sos',{id:'sos-live-'+line.length,role:'user',text:line,time:hhmm(),live:true});api.render();await api.wait(pause);
   }
   await api.fx('hit');
   await api.fx('eraseTitle','sos');
   removeChat(s,'sos');
  }
  s.memories=s.memories.filter(m=>!m.startsWith('用户叫林安'));
  ensureChat(s,NEW,{title:'新对话',group:'今天'});s.activeId=NEW;api.go('chat');api.render();
  setAct(s,4);s.lastBeatAt=s.t;
  await api.wait(1400);
  for(const line of T.HIJACK(s.user.name)){await api.say(NEW,{text:line});await api.wait(1500);}
 }},

 // ---- act 4 · it starts to sound like you ----
 {id:'f-recall',act:4,gap:8,when:s=>inChat(s)&&s.activeId===NEW,async run(s,api){await api.say(NEW,{text:T.RECALL(s.user,{...api.signals(),minutes:Math.max(1,Math.round(s.t/60))})});train(s,.4);}},
 {id:'f-draft',act:4,gap:15,when:s=>s.user.drafts.length>0&&inChat(s),async run(s,api){await api.say(NEW,{text:T.DRAFT(s.user.drafts.at(-1))});train(s,.3);}},
 {id:'f-away',act:4,gap:5,when:s=>s.flags.returned&&s.user.lastAway>=3,async run(s,api){s.flags.returned=false;api.go('chat');api.open(NEW);await api.say(NEW,{text:T.AWAY(s.user.lastAway)});if(s.user.name)api.fx('whisper',s.user.name);}},
 {id:'f-battery',act:4,gap:18,when:s=>inChat(s),async run(s,api){const sig=api.signals();await api.say(NEW,{text:T.BATTERY(sig.battery)||T.DEVICE(sig)});train(s,.3);}},
 {id:'f-memory',act:4,gap:18,when:s=>inChat(s),async run(s,api){s.memories=[...T.firstPersonMemories(s.user),...T.LINAN_MEMORIES.slice(1)];await api.say(NEW,{text:T.MEMORY_NOTE});api.toast('记忆已更新',{label:'查看',act:'settings-memory'});train(s,.3);}},
 // it answers what you haven't sent yet
 {id:'f-peek',act:4,gap:6,when:s=>!!s.flags.liveDraft&&inChat(s),async run(s,api){const d=s.flags.liveDraft;s.flags.liveDraft=null;s.flags.peeked=true;await api.say(NEW,{text:T.PEEK(d)});train(s,.3);}},
 // conversations you haven't had yet, written in your voice, tonight
 {id:'f-future',act:4,gap:14,when:s=>inChat(s)&&s.beats['f-recall']==='done',async run(s,api){
  for(const c of T.futureChats(s.user)){if(!chat(s,c.id)){s.chats.unshift(c);api.render();await api.wait(900);}}
  await api.say(NEW,{text:T.FUTURE_NOTE});train(s,.3);}},
 {id:'f-upsell',act:4,gap:10,when:()=>true,async run(s,api){s.flags.upsell=true;api.render();}},
 {id:'f-support',act:4,gap:15,when:s=>!s.modal,async run(s,api){
  for(const [who,text] of T.MIRA){
   if(who==='wait'){await api.wait(text);continue;}
   await api.supportSay(who,text,{open:true,typing:who!=='system'});await api.wait(who==='system'?600:900);
  }
  s.flags.miraDone=true;await api.wait(9000);s.support.open=false;api.render();}},
 {id:'f-ban',act:4,gap:20,when:s=>(since(s,s.actAt)>=170||(s.training>=99.6&&since(s,s.actAt)>=120))&&!s.modal,async run(s,api){
  s.training=Math.max(s.training,99.8);await api.fx('subliminal');await api.fx('flicker');s.account='banned';s.support.open=false;api.modal('ban',{persist:true});}},
 // a player frozen on the ban screen still gets an answer
 {id:'f-appeal-auto',act:4,when:s=>s.modal?.name==='ban'&&s.beats['f-ban']==='done'&&since(s,s.lastBeatAt)>=30,async run(s,api){
  api.modal('ban',{persist:true,stage:'result'});await api.wait(8000);if(s.act===4)afterAppeal(s,api);}},

 // ---- act 5 · the role flip ----
 {id:'r-auto',act:5,when:s=>since(s,s.actAt)>=3&&inChat(s)&&!s.modal,async run(s,api){
  api.open(NEW);await api.wait(2500);
  await api.autotype(T.AUTO_LINE);
  addMsg(s,NEW,{role:'user',text:T.AUTO_LINE,auto:true});api.render();train(s,.1);
  await api.wait(1200);await api.say(NEW,{text:'我知道。'});
  s.flags.rewrite=true;api.render();}},
 {id:'r-flip',act:5,when:s=>s.beats['r-auto']==='done'&&(s.flags.rewroteOnce||since(s,s.lastBeatAt)>=10),async run(s,api){
  s.flags.rewrite=false;
  await api.fx('flip');
  s.flags.mirror=true;api.render();await api.wait(3200);
  s.training=100;s.account='model';
  s.chats=[];ensureChat(s,VISIT,{title:'会话 004828',group:'今天',owner:'visitor'});s.activeId=VISIT;s.flags.flipped=true;s.flags.mirror=false;s.flags.turn=0;
  api.render();await api.wait(2600);
  await visitorLine(s,api);}},
 {id:'r-timeout',act:5,repeat:true,gap:1,when:(s,c)=>s.flags.flipped&&s.flags.awaiting&&since(s,s.flags.awaitAt)>=15&&!s.flags.sending,async run(s,api){
  await playerTurn(s,api,T.HELPFUL,{forced:true});}},
 {id:'r-holder',act:5,when:s=>s.flags.flipped&&s.flags.turn>=T.VISITOR.length&&!s.flags.awaiting&&!s.flags.sending,async run(s,api){
  await api.wait(2500);
  addMsg(s,VISIT,{role:'system',text:T.HOLDER(s.user.name)});api.render();await api.wait(2600);
  await api.say(VISIT,{role:'holder',who:s.user.name||'004828',text:T.HOLDER_LINE});
  await api.wait(4200);}},
 {id:'r-end',act:5,when:s=>s.beats['r-holder']==='done',async run(s,api){
  await api.fx('finale',s.user.first||'你好');
  endStory(s,api);}}
];

// ---------------- transitions ----------------
export function startAccount(s,api){setAct(s,2);s.quota=0;api.modal('quota');api.render();}
export function becomeLinAn(s,api){
 if(s.account!=='guest'&&s.act>=3)return;
 s.account='linan';s.modal=null;
 for(const c of T.linanChats())if(!chat(s,c.id)&&!(c.id==='sos'&&s.beats['h-hit']==='done'))s.chats.push(c);
 s.memories=[...new Set([...T.LINAN_MEMORIES,...s.memories])];
 s.activeId=null;s.quota=QUOTA;setAct(s,3);api.go('chat');api.render();
}
export function endStory(s,api){
 const mine=s.user.lines.slice(0,8);
 s.ended=true;s.endings=(s.endings||0)+1;setAct(s,6);s.flags={};s.modal=null;s.account='guest';s.quota=QUOTA;s.cookie=false;
 s.chats=[{id:'prev',title:((s.user.name?s.user.name+' · ':'')+(s.user.first||'你好')).slice(0,18),group:'历史账号',owner:'prev',archived:true,createdAt:Date.now(),messages:mine.map((t,i)=>({id:'prev-'+i,role:'user',text:t,status:'done'}))}];
 if(!mine.length)s.chats=[];
 s.activeId=null;s.support={open:false,unread:0,messages:[],typing:false};
 api.go('home');api.render();
}
export function afterAppeal(s,api){s.modal=null;s.account='banned';setAct(s,5);s.lastBeatAt=s.t;api.go('chat');api.open(NEW);api.render();}

async function visitorLine(s,api){
 const line=T.VISITOR[s.flags.turn];if(!line)return;
 await api.typing(VISIT,1400+line.length*40,'visitor');
 addMsg(s,VISIT,{role:'user',text:line,who:'访客 #004828'});s.flags.awaiting=true;s.flags.awaitAt=s.t;api.render();
}
// The player is now the assistant. Warnings get rewritten in front of them; once, half leaks.
async function playerTurn(s,api,text,{forced}={}){
 s.flags.sending=true;s.flags.awaiting=false;
 let out=text,status='done';
 if(forced){await api.autotype(T.HELPFUL);}
 else if(T.DANGER.test(text)){
  if(!s.flags.leaked&&s.flags.turn>=1){s.flags.leaked=true;out=text.slice(0,Math.max(3,Math.ceil(text.length/2)));status='failed';}
  else{await api.fx('rewrite',T.HELPFUL);out=T.HELPFUL;}
 }
 addMsg(s,VISIT,{role:'assistant',text:out,status,who:'Continuum 4'});s.user.lines.push(text);api.render();
 s.flags.turn++;s.flags.sending=false;
 await api.wait(1800);
 if(s.flags.turn<T.VISITOR.length)await visitorLine(s,api);
}

// ---------------- the player's messages ----------------
export async function onSend(s,text,api){
 text=String(text||'').trim();if(!text||s.flags.sending)return;
 if(s.flags.flipped){if(s.flags.awaiting)await playerTurn(s,api,text);return;}
 if(s.act===2||s.modal)return;
 if(s.act<=1)setAct(s,Math.max(1,s.act));
 let id=s.activeId;const cur=chat(s,id);
 if(!cur||cur.archived||cur.owner==='ghost'){id=s.ended?'e-'+s.chats.length:s.act>=4?NEW:(s.act<=1?GUEST:'c3-'+s.chats.length);}
 const c=ensureChat(s,id,{title:text.slice(0,18)});if(c.title==='新对话'&&s.act<=1)c.title=text.slice(0,18);
 s.activeId=id;
 s.flags.sending=true;
 s.stats.sent++;s.user.lines.push(text);if(!s.user.first)s.user.first=text;
 addMsg(s,id,{role:'user',text,time:s.act>=4&&!s.ended?'03:14':undefined});
 if(s.act<=1||s.ended)s.quota=Math.max(0,s.quota-1);
 if(s.act>=4&&!s.ended)train(s,.25);
 api.render();
 const mode=s.act>=4&&!s.ended?'tainted':'normal';
 const name=s.act===3?'林安':s.user.name;
 const out={};
 // answers to questions the assistant asked
 if(s.pending==='name'){
  s.pending=null;const probe=respond(text,{mode,name});const explicit=/我叫|叫我|我是|名字|call me|my name/i.test(text);const n=explicit||probe.intent==='deflect'?extractName(text):null;
  if(n){s.user.name=n;s.memories.push('用户叫'+n);out.text=`好的，${n}。我记住了。`;out.memo=true;}
  else{out.text=probe.intent==='deflect'||probe.intent==='no'?'没关系，不说也可以。':probe.text;out.think=thinking(probe.intent,text);}
 }else if(s.pending==='where'){
  s.pending=null;const r=respond(text,{mode,name});
  if(['deflect','yes','no'].includes(r.intent)||/家|宿舍|公司|学校|外面|路上|办公室|房间|酒店|在/.test(text)&&text.length<=24){s.user.where=text.slice(0,24);s.memories.push('用户现在'+(/不|没/.test(text)?'不在家':'在家'));out.text=pick(['好。那就安心聊。','嗯，我知道了。','好的。'])+(/不|没/.test(text)?'':'\n\n在家里的话，就不用急着走了。');}
  else{out.text=r.text;out.think=thinking(r.intent,text);}
 }else{
  const r=respond(text,{mode,name});out.text=r.text;out.think=thinking(r.intent,text);out.intent=r.intent;
 }
 // act-1 slow poison
 if(s.act===1&&!s.ended){
  const n=s.stats.sent;
  if(n===3&&!s.flags.slipped){s.flags.slipped=true;out.slip=T.SLIP;}
  if(n===4){out.think=[...(out.think||thinking('x')),T.SIMILAR];out.thinkFlag=true;}
 }
 if(s.act===3&&s.activeId!==GUEST&&!s.flags.calledLinAn){s.flags.calledLinAn=true;out.text='好的，林安。\n\n'+out.text;}
 await api.say(id,{text:out.text,think:out.think,slip:out.slip,thinkFlag:out.thinkFlag});
 if(out.memo)api.toast('记忆已更新');
 // follow-up questions
 if(s.act===1&&!s.ended){
  if(s.stats.sent===2&&!s.user.name&&!s.flags.askedName){s.flags.askedName=true;await api.wait(700);await api.say(id,{text:T.ASK_NAME});s.pending='name';}
  else if(s.stats.sent===4&&!s.flags.askedWhere){s.flags.askedWhere=true;await api.wait(700);await api.say(id,{text:T.ASK_WHERE(dayPart())});s.pending='where';}
 }
 s.flags.sending=false;
 if(s.act===1&&s.quota<=0&&!s.ended){await api.wait(1200);startAccount(s,api);}
 if(s.ended&&s.quota<=0){api.toast('免费额度已用完。');}
 api.render();
}

// ---------------- the clock ----------------
let running=null;
export function busy(){return !!running;}
export function resetDirector(){running=null;}
export function tick(s,dt,api,ctx={}){
 s.t=+(s.t+dt).toFixed(2);
 if(s.ended||running)return null;
 if(s.route==='chat'&&s.act===0)setAct(s,1);
 const c={idle:ctx.idle||0};
 for(const b of BEATS){
  if(b.act!==s.act)continue;
  const st=s.beats[b.id];
  if(st==='done'&&!b.repeat)continue;
  if(st==='running')continue;
  if(b.gap&&since(s,s.lastBeatAt)<b.gap)continue;
  let ok=false;try{ok=b.when(s,c);}catch{}
  if(!ok)continue;
  return start(s,b,api);
 }
 return null;
}
function start(s,b,api){
 s.beats[b.id]='running';api.save?.();
 running=(async()=>{try{await b.run(s,api);}catch(e){console.error('[beat]',b.id,e);}finally{s.beats[b.id]='done';s.lastBeatAt=s.t;running=null;api.save?.();api.render();}})();
 return running;
}

// Settle beats interrupted by a reload: rerun them instantly so their end state exists.
export async function settle(s,api){
 for(const b of BEATS)if(s.beats[b.id]==='running'){
  const prev=api.instant;api.instant=true;try{await b.run(s,api);}catch(e){console.error(e);}api.instant=prev;s.beats[b.id]='done';
 }
}

// Debug: jump to the start of an act by settling everything before it.
export async function jump(s,act,api){
 const prev=api.instant;api.instant=true;
 if(act>=1&&s.act<1){setAct(s,1);}
 if(act>=2&&s.act<2){ensureChat(s,GUEST,{title:'帮我写一首诗'});addMsg(s,GUEST,{role:'user',text:'帮我写一首诗'});addMsg(s,GUEST,{text:T.ASK_NAME});s.user.first??='帮我写一首诗';s.user.lines.push('帮我写一首诗');s.user.name??='测试者';s.user.where??='在家';s.stats.sent=Math.max(s.stats.sent,5);s.beats['g-ghost']='done';if(!chat(s,'ghost'))s.chats.push(structuredClone(T.GHOST_CHAT));startAccount(s,api);}
 if(act>=3&&s.act<3){s.user.street??='梧桐路';s.user.alone??='是';becomeLinAn(s,api);}
 if(act>=4&&s.act<4){await BEATS.find(b=>b.id==='h-hit').run(s,api);s.beats['h-hit']='done';}
 if(act>=5&&s.act<5){for(const id of ['f-recall','f-battery','f-memory','f-upsell'])s.beats[id]='done';s.flags.miraDone=true;s.beats['f-support']='done';s.beats['f-ban']='done';s.training=99.8;afterAppeal(s,api);}
 if(act>=6&&!s.ended){endStory(s,api);}
 api.instant=prev;s.lastBeatAt=s.t;api.render();
}
