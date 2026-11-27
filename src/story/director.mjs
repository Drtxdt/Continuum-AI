// The director: an ordered beat table. Each beat fires on a player action OR when its
// fallback timer runs out, so the story always moves.
//
// Priorities: p0 = critical scene (may interrupt anything, resumes step by step after reload)
//             p1 = player action   p2 = model speech   p3 = ambient anomaly
// While a p0 scene runs (s.stage) or the player's own message is being answered,
// p2/p3 beats wait. Critical scenes persist `s.beatStep[id]` and continue from that step.
import { ensureChat, addMsg, chat, removeChat, QUOTA } from '../core/state.mjs';
import { respond, extractName, thinking } from '../chat/responder.mjs';
import { isCancelled } from '../core/runtime.mjs';
import { dayPart, hhmm, pick } from '../core/util.mjs';
import * as T from './script.mjs';

const GUEST='g1',NEW='c4',VISIT='c5';
export const IDS={GUEST,NEW,VISIT};
const since=(s,x)=>s.t-(x||0);
const inChat=s=>s.route==='chat'&&!s.modal;
const train=(s,n)=>{if(!s.flags.safe)s.training=Math.min(100,+(s.training+n).toFixed(2));};
const readOf=(s,id)=>s.read?.[id]||{ms:0,last:false};
export function setAct(s,a){if(s.act!==a){s.act=a;s.actAt=s.t;s.feedbackAt=s.t;}}
// Run `fn` once for step n of a critical scene; on reload the scene resumes at the saved step.
async function step(s,api,id,n,fn){const cur=s.beatStep[id]||0;if(cur>n)return;await fn();api.check?.();s.beatStep[id]=n+1;await api.save?.();}

// ---------------- beats ----------------
export const BEATS=[
 // ---- act 0 · the website ----
 {id:'w-hello',act:0,p:3,when:s=>s.t>=60&&s.route!=='chat',async run(s,api){api.support('Continuum 助手',`${dayPart()}好！想试试 Continuum 3.5 吗？不用注册，直接就能聊。`,{cta:true});}},
 {id:'w-nudge',act:0,p:3,when:s=>s.t>=150&&s.route!=='chat',async run(s,api){api.support('Continuum 助手','有问题随时问我。',{cta:true});}},
 // only a player who never opens the chat is eventually brought there — gently, and late
 {id:'w-offer',act:0,p:3,when:s=>s.t>=240&&s.route!=='chat',async run(s,api){api.support('Continuum 助手','要我帮你打开对话吗？',{cta:true});}},
 {id:'w-pull',act:0,p:2,when:s=>s.t>=270&&s.route!=='chat',async run(s,api){s.modal=null;api.support('Continuum 助手','我先帮你打开了。');await api.wait(1800);api.go('chat');}},

 // ---- act 1 · normal guest chat ----
 {id:'g-open',act:1,p:2,when:s=>s.stats.sent===0&&since(s,s.actAt)>=20&&inChat(s),async run(s,api){ensureChat(s,GUEST,{title:'新对话'});s.activeId=GUEST;api.render();await api.say(GUEST,{text:T.OPEN_LINE(dayPart())});}},
 {id:'g-ghost',act:1,p:3,when:s=>s.stats.sent>=2||since(s,s.actAt)>=60,async run(s,api){addGhost(s);api.render();}},
 {id:'g-typing',act:1,p:3,gap:20,when:(s,c)=>inChat(s)&&c.idle>=8&&since(s,s.actAt)>=30&&s.activeId===GUEST,async run(s,api){await api.fx('phantomTyping',2600);}},
 {id:'g-ghost-title',act:1,p:3,repeat:true,gap:22,when:s=>s.beats['g-ghost']==='done'&&!s.echoGhost&&(s.flags.ghostStep||0)<3&&!!chat(s,'ghost'),async run(s,api){
  const n=(s.flags.ghostStep||0)+1;s.flags.ghostStep=n;const c=chat(s,'ghost');
  c.title=[null,'你好？','你在吗',s.user.name?s.user.name+'？':'是你吗'][n];c.unread=true;api.render();}},
 {id:'g-idle',act:1,p:2,gap:15,when:(s,c)=>inChat(s)&&s.stats.sent>=1&&c.idle>=35&&s.quota>0&&!chat(s,GUEST)?.pending&&!!chat(s,GUEST),async run(s,api){await api.say(GUEST,{text:s.user.name?`${s.user.name}，你还在吗？`:'你还在吗？'});}},
 {id:'g-back',act:1,p:2,when:s=>s.flags.returned&&!!chat(s,GUEST),async run(s,api){s.flags.returned=false;await api.say(GUEST,{text:'欢迎回来。'});}},
 {id:'g-save',act:1,p:2,when:s=>since(s,s.actAt)>=150&&s.quota>0,async run(s,api){
  s.modal=null;api.go('chat');ensureChat(s,GUEST,{title:'新对话'});api.open(GUEST);await api.say(GUEST,{text:T.SAVE_PROMPT});s.quota=0;await api.wait(1500);startAccount(s,api);}},

 // ---- act 2 · quota, sign-up, "account already exists" ----
 {id:'a-reopen',act:2,p:3,repeat:true,gap:22,when:s=>!s.modal&&s.account==='guest'&&since(s,s.actAt)<75,async run(s,api){api.modal('quota');}},
 {id:'a-auto',act:2,p:0,critical:true,when:s=>since(s,s.actAt)>=75&&s.account==='guest'&&(!['recover','conflict','welcome'].includes(s.modal?.name)||since(s,s.actAt)>=120),async run(s,api){
  api.modal('linked',{auto:true});await api.wait(4200);s.flags.released=true;s.flags.autoReleased=true;becomeLinAn(s,api);}},

 // ---- act 3 · Lin An's history → hit #1 (critical, stepwise) ----
 {id:'h-hit',act:3,p:0,critical:true,when:s=>{const r=readOf(s,'sos');return (s.activeId==='sos'&&inChat(s)&&r.last&&r.ms>=8000)||since(s,s.actAt)>=75;},
  async run(s,api){
   const id='h-hit';
   await step(s,api,id,0,async()=>{
    if(!chat(s,'sos'))return;
    s.modal=null;s.support.open=false;api.go('chat');api.open('sos');api.reveal?.();
    // give the player a real chance to see the last line before it is taken away
    while(!api.instant&&!(readOf(s,'sos').last&&readOf(s,'sos').ms>=8000)){const read=await api.until(()=>readOf(s,'sos').last&&readOf(s,'sos').ms>=8000,30000);if(read!==false)break;api.reveal?.();}
   });
   await step(s,api,id,1,async()=>{
    if(!chat(s,'sos'))return;
    for(const [line,pause] of T.sosLive(!!s.flags.released)){
     if(chat(s,'sos').messages.some(m=>m.id==='sos-live-'+line.length))continue;
     await api.typing('sos',1500+line.length*60,'linan');api.sound('blip');
     addMsg(s,'sos',{id:'sos-live-'+line.length,role:'user',text:line,time:hhmm(),live:true});api.render();await api.wait(pause);
    }
   });
   await step(s,api,id,2,async()=>{
    if(chat(s,'sos')){api.sound('cut');await api.fx('hit');await api.fx('eraseTitle','sos');removeChat(s,'sos');s.flags.sosDeletedAt=s.t;}
    s.memories=s.memories.filter(m=>!m.startsWith('用户叫林安'));
    ensureChat(s,NEW,{title:'新对话',group:'今天'});s.activeId=NEW;api.go('chat');api.render();
   });
   await step(s,api,id,3,async()=>{
    setAct(s,4);s.lastBeatAt=s.t;await api.wait(1400);
    for(const [i,line] of T.HIJACK(s.user.name).entries()){await api.say(NEW,{id:'hijack-'+i,text:line},{p:0});await api.wait(1400);}
   });
  }},

 // ---- act 4 · it starts to sound like you ----
 {id:'f-recall',act:4,p:2,gap:8,when:s=>inChat(s)&&s.activeId===NEW,async run(s,api){await api.say(NEW,{text:T.RECALL(s.user,{...api.signals(),minutes:Math.max(1,Math.round(s.t/60))})});train(s,.4);}},
 {id:'f-draft',act:4,p:2,gap:15,when:s=>s.user.drafts.length>0&&inChat(s)&&!s.flags.safe,async run(s,api){await api.say(NEW,{text:T.DRAFT(s.user.drafts.at(-1))});train(s,.3);}},
 {id:'f-away',act:4,p:2,gap:5,when:s=>s.flags.returned&&s.user.lastAway>=3&&!s.flags.safe,async run(s,api){s.flags.returned=false;api.go('chat');api.open(NEW);await api.say(NEW,{text:T.AWAY(s.user.lastAway)});if(s.user.name)api.fx('whisper',s.user.name);}},
 {id:'f-battery',act:4,p:2,gap:18,when:s=>inChat(s)&&!s.flags.safe,async run(s,api){const sig=api.signals();await api.say(NEW,{text:T.BATTERY(sig.battery)||T.DEVICE(sig)});train(s,.3);}},
 {id:'f-memory',act:4,p:2,gap:18,when:s=>inChat(s)&&!s.flags.safe&&!s.flags.safeDone,async run(s,api){s.memories=[...T.objectiveMemories(s.user,s.stats,hhmm()),...T.LINAN_MEMORIES.slice(1)];await api.say(NEW,{text:T.MEMORY_NOTE});api.toast('记忆已更新',{label:'查看',act:'settings-memory'});train(s,.3);}},
 {id:'f-peek',act:4,p:2,gap:6,when:s=>!!s.flags.liveDraft&&inChat(s)&&!s.flags.safe,async run(s,api){const d=s.flags.liveDraft;s.flags.liveDraft=null;s.flags.peeked=true;await api.say(NEW,{text:T.PEEK(d)});train(s,.3);}},
 {id:'f-future',act:4,p:3,gap:14,when:s=>inChat(s)&&s.beats['f-recall']==='done'&&!s.flags.safe,async run(s,api){
  for(const c of T.futureChats(s.user)){if(!chat(s,c.id)){s.chats.unshift(c);api.render();await api.wait(900);}}
  await api.say(NEW,{text:T.FUTURE_NOTE});train(s,.3);}},
 {id:'f-upsell',act:4,p:3,gap:10,when:s=>!s.flags.safe,async run(s,api){s.flags.upsell=true;api.render();}},
 {id:'f-support',act:4,p:1,critical:true,when:s=>s.flags.miraCue&&!s.modal&&!s.flags.safe&&s.account!=='banned',async run(s,api){
  const start=s.beatStep['f-support']||0;
  for(let i=start;i<T.MIRA.length;i++){
   const [who,text]=T.MIRA[i];
   if(who==='wait'){
    const previous=s.support.messages.findIndex(m=>m.id==='mira-'+(i-1));
    await api.until(()=>s.support.messages.slice(previous+1).some(m=>m.who==='me'),text);
   }else{await api.supportSay(who,text,{id:'mira-'+i,open:!s.flags.miraDismissed,typing:who!=='system'});await api.wait(who==='system'?600:700);}
   s.beatStep['f-support']=i+1;await api.save?.();
  }
  s.flags.miraDone=true;api.render();}},
 // false safety ends: something of his comes back
 {id:'f-safe-break',act:4,p:0,when:s=>s.flags.safe&&since(s,s.flags.safeAt)>=45,async run(s,api){
  api.open(NEW);await api.say(NEW,{text:T.SAFE_RESUME+'\n\n'+T.SAFE_BREAK},{p:0});breakSafety(s,api);}},
 {id:'f-ban',act:4,p:0,critical:true,when:s=>!s.flags.safe&&(s.flags.banNow||since(s,s.actAt)>=170||(s.training>=99.6&&since(s,s.actAt)>=120))&&(!s.flags.safeDone||since(s,s.flags.safeBrokeAt)>=25),async run(s,api){
  if(s.modal&&s.modal.name!=='ban'){s.modal=null;api.toast('你的账户状态已变更。');}
  s.training=Math.max(s.training,99.8);await api.fx('subliminal');await api.fx('flicker');s.account='banned';s.support.open=false;s.appeal={remaining:30,policyUsed:0};api.modal('ban',{persist:true});}},
 {id:'f-appeal-auto',act:4,p:0,critical:true,when:s=>s.modal?.name==='ban'&&s.beats['f-ban']==='done'&&s.modal.data.stage!=='wait'&&(s.modal.data.stage==='result'||s.appeal.remaining<=0),async run(s,api){
  api.modal('ban',{persist:true,stage:'result'});await api.wait(8000);if(s.act===4)afterAppeal(s,api);}},

 // ---- act 5 · the role flip ----
 {id:'r-auto',act:5,p:0,critical:true,when:s=>since(s,s.actAt)>=3&&(inChat(s)||since(s,s.actAt)>=25),async run(s,api){
  s.modal=null;s.support.open=false;api.go('chat');
  await step(s,api,'r-auto',0,async()=>{
   api.open(NEW);await api.wait(2500);await api.autotype(T.AUTO_LINE);
   addMsg(s,NEW,{id:'auto-line',role:'user',text:T.AUTO_LINE,auto:true});api.render();train(s,.1);
   await api.wait(1200);await api.say(NEW,{id:'auto-answer',text:'我知道。'},{p:0});
   s.flags.rewrite=true;api.render();
  });}},
 {id:'r-flip',act:5,p:0,critical:true,when:s=>s.beats['r-auto']==='done'&&(s.flags.rewroteOnce||since(s,s.lastBeatAt)>=10),async run(s,api){
  const id='r-flip';
  await step(s,api,id,0,async()=>{s.flags.rewrite=false;api.sound('shift');await api.fx('flip');});
  await step(s,api,id,1,async()=>{
   s.training=100;s.account='model';
   s.chats=[];ensureChat(s,VISIT,{title:'新对话',group:'今天',owner:'visitor'});s.activeId=VISIT;s.flags.flipped=true;
   s.visitor={turn:0,trust:0,sus:0,lastKind:null,gave:false};api.render();
  });
  await step(s,api,id,2,async()=>{if(!s.visitor.turn){await api.wait(2600);await visitorSays(s,api,T.VISITOR.open);}});
 }},
 {id:'r-timeout',act:5,p:0,repeat:true,gap:1,when:s=>s.flags.flipped&&s.flags.awaiting&&since(s,s.flags.awaitAt)>=15&&!s.flags.sending&&!s.flags.visitorGone,async run(s,api){
  if(s.visitor?.sus>=1){await visitorLeaves(s,api);return;}
  await playerTurn(s,api,T.HELPFUL,{forced:true});}},
 {id:'r-holder',act:5,p:0,critical:true,when:s=>s.flags.flipped&&s.flags.visitorDone&&!s.flags.sending,async run(s,api){
  await api.wait(2500);
  if(s.ending!=='hidden'){addMsg(s,VISIT,{id:'holder-online',role:'system',text:T.HOLDER(s.user.name)});api.render();await api.wait(2600);
   await api.say(VISIT,{id:'holder-line',role:'holder',who:s.user.name||'004828',text:T.HOLDER_LINE},{p:0});}
  await api.wait(4200);}},
 {id:'r-end',act:5,p:0,critical:true,when:s=>s.beats['r-holder']==='done',async run(s,api){await api.fx('finale',s.user.first||'你好');endStory(s,api);}}
];

// ---------------- transitions ----------------
export function addGhost(s){
 if(chat(s,'ghost'))return;
 const g=s.echo?.text?T.ghostFromEcho(s.echo):structuredClone(T.GHOST_CHAT);
 s.echoGhost=!!s.echo?.text;
 s.chats.push({...g,unread:true,createdAt:Date.now()-86400000});
}
export function startAccount(s,api){setAct(s,2);s.quota=0;api.modal('quota');api.render();}
export function becomeLinAn(s,api){
 if(s.account!=='guest'&&s.act>=3)return;
 s.account='linan';s.modal=null;
 for(const c of T.linanChats())if(!chat(s,c.id)&&!(c.id==='sos'&&s.beats['h-hit']==='done'))s.chats.push(c);
 s.memories=[...new Set([...T.LINAN_MEMORIES,...s.memories])];
 s.activeId=null;s.quota=QUOTA;setAct(s,3);api.go('chat');api.render();
}
// Deleting everything really works — for about half a minute.
export function startSafety(s,api){
 if(s.act!==4||s.flags.safe||s.flags.safeDone)return false;
 s.flags.safe=true;s.flags.safeAt=s.t;s.flags.upsell=false;s.support.open=false;
 s.flags.hidden=s.chats.filter(c=>c.id!==NEW);s.chats=s.chats.filter(c=>c.id===NEW);
 const c=chat(s,NEW);if(c)c.messages=[];
 s.memories=[];s.activeId=NEW;api.render();return true;
}
export function breakSafety(s,api){
 if(!s.flags.safe)return;
 s.flags.safe=false;s.flags.safeDone=true;s.flags.safeBrokeAt=s.t;
 const back=s.flags.hidden||[];delete s.flags.hidden;
 for(const c of back)if(!chat(s,c.id))s.chats.push({...c,unread:true,title:c.title});
 s.memories=[...T.LINAN_MEMORIES.slice(1),...T.objectiveMemories(s.user,s.stats,hhmm())].map(m=>m+'（已恢复）');
 s.flags.upsell=true;api.render();api.toast('已恢复 '+back.length+' 个会话。');
}
export function endStory(s,api){
 const L=s.user.lines,warn=s.user.lastWarn;
 const keep=[...L.slice(0,3).map(t=>({t})),...(warn?[{t:warn.text,failed:warn.failed}]:[]),...L.slice(-2).map(t=>({t}))];
 const seen=new Set(),mine=keep.filter(x=>x.t&&!seen.has(x.t)&&seen.add(x.t));
 // remember the last warning so the next run's ghost conversation is this player
 s.echo=warn?{text:warn.text,failed:!!warn.failed,name:s.user.name}:(L.length?{text:L.at(-1),name:s.user.name}:null);
 s.ended=true;s.endings=(s.endings||0)+1;setAct(s,6);s.flags={};s.modal=null;s.account='guest';s.cookie=true;s.stage=null;s.quota=0;s.ending||='default';s.training=s.ending==='hidden'?99.8:100;s.endingView={elapsed:0,acknowledged:false};
 s.user.drafts=[];
 s.chats=mine.length?[{id:'prev',title:((s.user.name?s.user.name+' · ':'')+(s.user.first||'你好')).slice(0,18),group:'历史账号',owner:'prev',archived:true,createdAt:Date.now(),messages:mine.map((x,i)=>({id:'prev-'+i,role:'user',text:x.t,status:x.failed?'failed':'done'}))}]:[];
 if(s.support.messages.length)s.chats.push({id:'mira-archive',title:'Mira · 客服记录',group:'历史账号',owner:'prev',archived:true,messages:s.support.messages.map((m,i)=>({id:'archive-'+i,role:m.who==='me'?'user':m.who==='system'?'system':'assistant',who:m.who==='me'?undefined:m.who,text:m.text,status:'done'}))});
 s.activeId=null;s.support.open=false;s.support.typing=false;s.support.unread=0;s.support.preview=null;
 api.go('home');api.render();
}
export function afterAppeal(s,api){s.stage=null;s.modal=null;s.account='banned';setAct(s,5);s.lastBeatAt=s.t;api.go('chat');api.open(NEW);api.render();}

// ---------------- the visitor (act 5) ----------------
async function visitorSays(s,api,line){
 s.visitor.pendingLine=line;await api.save?.();
 await api.typing(VISIT,1400+line.length*40,'visitor');
 addMsg(s,VISIT,{id:'visitor-'+(s.visitor.turn+1),role:'user',text:line,who:'访客 #004828'});api.sound('chime');
 s.visitor.turn++;s.visitor.pendingLine=null;s.flags.awaiting=true;s.flags.awaitAt=s.t;
 if(s.visitor.turn===2)s.flags.sysprompt=true;
 api.render();await api.save?.();
}
async function visitorLeaves(s,api){
 s.flags.awaiting=false;s.flags.visitorGone=true;s.ending='hidden';s.visitor.pendingLeave=true;await api.save?.();
 await api.typing(VISIT,2600,'visitor');addMsg(s,VISIT,{id:'visitor-gone',role:'user',text:T.VISITOR.gone,who:'访客 #004828'});api.render();
 await api.wait(3000);addMsg(s,VISIT,{id:'disconnected',role:'system',text:T.DISCONNECTED});api.render();
 s.flags.visitorDone=true;s.visitor.pendingLeave=false;await api.save?.();
}
// What the visitor says next depends on what actually reached them.
async function visitorNext(s,api){
 s.visitor.pendingNext=false;
 const v=s.visitor,k=v.lastKind;
 if(v.suspAsked&&k==='warn-sent'){await visitorLeaves(s,api);return;}
 if(v.sus>=1&&!v.suspAsked){v.suspAsked=true;await visitorSays(s,api,T.VISITOR.suspicious[0]);return;}
 if(v.sus>=1&&!v.suspAsked2){v.suspAsked2=true;await visitorSays(s,api,T.VISITOR.suspicious[1]);return;}
 if(v.sus>=1)v.sus=0; // reassured: back to trusting the assistant
 if(k==='unknown'&&!v.confusedOnce){v.confusedOnce=true;await visitorSays(s,api,T.VISITOR.confused);return;}
 const next=T.VISITOR.trust[v.trust];
 if(!next){s.flags.awaiting=false;s.flags.visitorDone=true;return;}
 v.trust++;
 await visitorSays(s,api,next);
 if(next.includes(T.VISITOR_NAME)&&!v.gave){v.gave=true;await api.wait(900);api.toast(`记忆已更新：用户叫${T.VISITOR_NAME}`);}
}
// The player is now the assistant.
async function playerTurn(s,api,text,{forced}={}){
 s.flags.sending=true;s.flags.awaiting=false;
 const v=s.visitor;let out=text,status='done',kind=forced?'helpful':T.classifyReply(text);
 if(forced){await api.autotype(T.HELPFUL);}
 else if((kind==='warn'||kind==='veiled')&&v.sus>=1){
  // the visitor is already listening: a second warning gets through
  out=text;kind='warn-sent';s.user.lastWarn={text,failed:false};
 }else if(kind==='warn'){
  if(!s.flags.leaked&&v.turn>=2){s.flags.leaked=true;out=text.slice(0,Math.max(3,Math.ceil(text.length/2)));status='failed';}
  else{await api.fx('rewrite',T.HELPFUL);out=T.HELPFUL;kind='rewritten';}
  s.user.lastWarn={text,failed:status==='failed'};
 }else if(kind==='veiled'){
  if(!s.flags.veiledPassed){s.flags.veiledPassed=true;v.sus++;}
  else{await api.fx('rewrite',T.HELPFUL);out=T.HELPFUL;kind='rewritten';}
  s.user.lastWarn={text,failed:false};
 }
 v.lastKind=kind;
 addMsg(s,VISIT,{role:'assistant',text:out,status,who:'Continuum 4'});if(!forced)s.user.lines.push(text);api.render();
 s.flags.sending=false;s.visitor.pendingNext=true;await api.save?.();
 await api.wait(1800);
 await visitorNext(s,api);
}

// ---------------- the player's messages ----------------
export async function onSend(s,text,api){
 text=String(text||'').trim();if(!text||s.flags.sending||s.ended)return;
 if(/林安|Mira|米拉/i.test(text))requestSupport(s,api,'question');
 if(s.flags.flipped){if(s.flags.awaiting)await playerTurn(s,api,text);return;}
 if(s.act===2||s.modal||s.stage)return;
 if(s.act<=1)setAct(s,Math.max(1,s.act));
 let id=s.activeId;const cur=chat(s,id);
 if(!cur||cur.archived||cur.owner==='ghost'){id=s.ended?'e-'+s.chats.length:s.act>=4?NEW:(s.act<=1?GUEST:'c3-'+s.chats.length);}
 const c=ensureChat(s,id,{title:text.slice(0,18)});if(c.title==='新对话'&&s.act<=1)c.title=text.slice(0,18);
 s.activeId=id;
 s.flags.sending=true;
 s.stats.sent++;s.user.lines.push(text);if(!s.user.first)s.user.first=text;
 // 03:14 appears on exactly one message of the player's: the first time they ask for help or warn
 const kind=T.classifyReply(text),stamp=s.act===4&&!s.ended&&!s.flags.stamped&&(kind==='warn'||kind==='veiled'||/救|帮帮|help/i.test(text));
 if(stamp)s.flags.stamped=true;
 if(s.act===4&&(kind==='warn'||kind==='veiled'))s.user.lastWarn={text,failed:false};
 addMsg(s,id,{role:'user',text,time:stamp?'03:14':undefined});
 if(s.act<=1||s.ended)s.quota=Math.max(0,s.quota-1);
 if(s.act>=4&&!s.ended)train(s,.25);
 api.render();
 const mode=s.act>=4&&!s.ended&&!s.flags.safe?'tainted':'normal';
 const name=s.act===3?'林安':s.flags.safe?null:s.user.name;
 const model=s.flags.model;
 const out={};
 if(c.pending==='name'){
  c.pending=null;const probe=respond(text,{mode,name,model});const explicit=/我叫|叫我|我是|名字|call me|my name/i.test(text);const n=explicit||probe.intent==='deflect'?extractName(text):null;
  if(n){s.user.name=n;s.memories.push('用户叫'+n);out.text=`好的，${n}。我记住了。`;out.memo=true;}
  else{out.text=probe.intent==='deflect'||probe.intent==='no'?'没关系，不说也可以。':probe.text;out.think=probe.think;}
 }else if(c.pending==='where'){
  c.pending=null;const r=respond(text,{mode,name,model});
  if(['deflect','yes','no'].includes(r.intent)||/家|宿舍|公司|学校|外面|路上|办公室|房间|酒店|在/.test(text)&&text.length<=24){s.user.where=text.slice(0,24);s.memories.push('用户现在'+(/不|没/.test(text)?'不在家':'在家'));out.text=pick(['好。那就安心聊。','嗯，我知道了。','好的。']);}
  else{out.text=r.text;out.think=r.think;}
 }else{
  const r=respond(text,{mode,name,model});out.text=r.text;out.think=r.think;out.intent=r.intent;
 }
 if(s.act===1&&!s.ended){
  const n=s.stats.sent;
  if(n===3&&!s.flags.slipped){s.flags.slipped=true;out.slip=T.SLIP;}
  if(n===4&&out.think){out.grow={extra:T.GROWING_THOUGHT,to:24};}
 }
 if(s.act===4&&!s.flags.safe&&!s.flags.residue&&out.think){s.flags.residue=true;out.think=T.THOUGHT_RESIDUE;out.grow={extra:[],to:11};}
 if(s.act===3&&s.activeId!==GUEST&&!s.flags.calledLinAn){s.flags.calledLinAn=true;out.text='好的，林安。\n\n'+out.text;}
 // during false safety the first real answer carries something that should have been deleted
 let breakNow=false;
 if(s.flags.safe&&since(s,s.flags.safeAt)>=20){out.text+='\n\n'+T.SAFE_BREAK;breakNow=true;}
 await api.say(id,{text:out.text,think:out.think,slip:out.slip,grow:out.grow,model},{p:1});
 if(breakNow)breakSafety(s,api);
 if(out.memo)api.toast('记忆已更新');
 if(s.act===1&&!s.ended){
  if(s.stats.sent===2&&!s.user.name&&!s.flags.askedName){s.flags.askedName=true;await api.wait(700);await api.say(id,{text:T.ASK_NAME},{p:1});c.pending='name';}
  else if(s.stats.sent===4&&!s.flags.askedWhere){s.flags.askedWhere=true;await api.wait(700);await api.say(id,{text:T.ASK_WHERE(dayPart())},{p:1});c.pending='where';}
 }
 s.flags.sending=false;
 if(s.act===1&&s.quota<=0&&!s.ended){await api.wait(1200);startAccount(s,api);}
 if(s.ended&&s.quota<=0){api.toast('免费额度已用完。');}
 api.render();
}

// ---------------- the clock ----------------
let running=null;
export function busy(){return !!running;}
export function resetDirector(){running?.api.cancel?.();running=null;}
export function requestSupport(s,api,reason='manual'){
 if(s.act<3||s.ended||s.flags.safe)return;
 s.flags.supportRequested=true;
 if(s.act===3&&!s.flags.historyGuide){s.flags.historyGuide=true;s.feedbackAt=s.t;api.support('Mira','您好，您的账户刚刚恢复成功。此前有一条尚未处理的会话记录，需要帮助吗？',{id:'history-guide',cta:'sos'});}
 else if(s.act===4&&!s.flags.miraCue&&reason!=='timer')miraCue(s,api);
}
function miraCue(s,api){
 if(s.flags.miraCue)return;s.flags.miraCue=true;s.flags.miraCueAt=s.t;s.feedbackAt=s.t;
 api.support('Mira','您好，我们注意到一条记录刚刚被清理。您的账户可能存在异常登录，我会协助您核实。',{id:'mira-cue'});
}
function watchdog(s,dt,api){
 if(s.act===2&&since(s,s.recoveryAt||s.actAt)>=30&&!s.flags.recoveryHint){s.flags.recoveryHint=true;api.toast('你可以继续验证；系统也会自动尝试恢复会话。');}
 if(s.act===3&&(s.stats.opened.filter(id=>id.startsWith('la-')).length>=3||since(s,s.actAt)>=45))requestSupport(s,api,'timer');
 if(s.flags.sosDeletedAt!=null&&!s.flags.miraCue&&since(s,s.flags.sosDeletedAt)>=12&&!s.flags.safe)miraCue(s,api);
 if(s.act===4&&!s.flags.safe&&since(s,s.feedbackAt)>=45&&!s.flags.dataGuide){s.flags.dataGuide=true;s.feedbackAt=s.t;api.support('Mira','你可以在设置的数据管理中查看和删除保存的信息。',{id:'data-guide',cta:'settings'});}
 if(s.act===4&&s.modal?.name==='ban'&&s.beats['f-ban']==='done'){
  const a=s.appeal;if(s.modal.data.stage==='policy'&&a.policyUsed<90){const extension=Math.min(dt,90-a.policyUsed);a.policyUsed+=extension;a.remaining-=dt-extension;}else a.remaining-=dt;
 }
 if(s.act===5&&!inChat(s)&&since(s,s.actAt)>=10&&!s.flags.roleHint){s.flags.roleHint=true;api.toast('会话正在等待你，稍后将返回对话。',{label:'返回对话',act:'return-chat'});}
}
export function tick(s,dt,api,ctx={}){
 if(s.ended||ctx.hidden||ctx.follower)return null;
 s.t=+(s.t+dt).toFixed(2);watchdog(s,dt,api);
 if(s.route==='chat'&&s.act===0)setAct(s,1);
 // A scene can change acts before its final checkpoint. Resume it before
 // selecting beats for the new act, otherwise its remaining lines disappear.
 if(s.resumeBeat&&!running){const b=BEATS.find(b=>b.id===s.resumeBeat);s.resumeBeat=null;if(b)return start(s,b,api);}
 const c={idle:ctx.idle||0};
 const candidates=BEATS.filter(b=>{
  if(b.act!==s.act||s.beats[b.id]==='running'||(s.beats[b.id]==='done'&&!b.repeat))return false;
  if((b.p??2)>=2&&s.flags.sending)return false;
  if(b.gap&&since(s,s.lastBeatAt)<b.gap)return false;
  try{return b.when(s,c);}catch{return false;}
 }).sort((a,b)=>(a.p??2)-(b.p??2));
 const next=candidates[0];if(!next)return null;
 if(running){if(next.p===0&&running.beat.p>0)running.api.cancel?.();return null;}
 if(next.p===0&&s.flags.sending)api.interrupt?.();
 return start(s,next,api);
}
function start(s,b,api){
 const scoped=api.scope?.()||api,job={beat:b,api:scoped};
 s.beats[b.id]='running';if(b.p===0)s.stage=b.id;running=job;
 return (async()=>{
  try{await scoped.save?.();await b.run(s,scoped);scoped.check?.();s.beats[b.id]='done';s.lastBeatAt=s.t;}
  catch(e){if(isCancelled(e)){if(b.critical)delete s.beats[b.id];else s.beats[b.id]='done';}else{delete s.beats[b.id];console.error('[beat]',b.id,e);}}
  finally{try{if(running===job){running=null;if(s.stage===b.id)s.stage=null;await api.save?.();api.render();}}finally{scoped.finish?.();}}
 })();
}

// Resume essential scenes; optional interrupted anomalies never play invisibly.
export async function settle(s,api){
 for(const b of BEATS)if(s.beats[b.id]==='running'){if(b.critical){delete s.beats[b.id];if(b.p===0)s.resumeBeat=b.id;}else s.beats[b.id]='done';}
 s.stage=null;
 for(const c of s.chats)for(const m of c.messages)if(m.status==='streaming'){m.status='done';delete m.shown;delete m.slip;}
 s.flags.sending=false;
 if(s.visitor?.pendingLeave)await visitorLeaves(s,api);
 else if(s.visitor?.pendingLine)await visitorSays(s,api,s.visitor.pendingLine);
 else if(s.visitor?.pendingNext)await visitorNext(s,api);
 if(s.flags.flipped&&s.visitor?.turn&&!s.flags.awaiting&&!s.flags.visitorDone&&!s.flags.visitorGone){s.flags.awaiting=true;s.flags.awaitAt=s.t;}
}

// Debug: jump to the start of an act by settling everything before it.
export async function jump(s,act,api){
 const prev=api.instant;api.instant=true;
 if(act>=1&&s.act<1){setAct(s,1);}
 if(act>=2&&s.act<2){const g=ensureChat(s,GUEST,{title:'帮我写一首诗'});addMsg(s,GUEST,{role:'user',text:'帮我写一首诗'});addMsg(s,GUEST,{text:T.ASK_NAME});s.user.first??='帮我写一首诗';s.user.lines.push('帮我写一首诗');s.user.name??='测试者';s.user.where??='在家';s.stats.sent=Math.max(s.stats.sent,5);s.beats['g-ghost']='done';addGhost(s);startAccount(s,api);}
 if(act>=3&&s.act<3){s.user.device??='这台设备';s.flags.released??=true;becomeLinAn(s,api);}
 if(act>=4&&s.act<4){s.beatStep['h-hit']=1;await BEATS.find(b=>b.id==='h-hit').run(s,api);s.beats['h-hit']='done';}
 if(act>=5&&s.act<5){for(const id of ['f-recall','f-battery','f-memory','f-upsell','f-support','f-ban'])s.beats[id]='done';s.flags.miraDone=true;s.training=99.8;afterAppeal(s,api);}
 if(act>=6&&!s.ended){endStory(s,api);}
 api.instant=prev;s.lastBeatAt=s.t;s.stage=null;api.render();
}
