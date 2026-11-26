import { queueEvent,clue,introduce } from './director.mjs';
import { SESSION_HISTORY } from '../content/session-004827.mjs';
import { newContext } from '../engine/index.mjs';
import { rememberArtifact } from '../core/artifact-store.mjs';
const message=(id,role,text,extra={})=>({id,role,blocks:[{type:'text',text}],status:'complete',origin:'archive',...extra});
const add=(c,m)=>{if(!c.messages.some(x=>x.id===m.id))c.messages.push(m);};
export function seedSession(s,only){
 for(const record of SESSION_HISTORY.filter(r=>!only||r.id===only)){
  if(s.conversations.some(c=>c.id===record.id))continue;
  s.conversations.push({id:record.id,title:record.title,group:record.group,recovered:true,unread:true,createdAt:Date.now()-86400000,messages:record.lines.map(([role,text,id],i)=>message(record.id+'-'+i,role,text,id?{clue:id}:{}))});
  s.contexts[record.id]=newContext();
 }
 s.narrative.flags.historySeeded=true;introduce(s.narrative,'life');introduce(s.narrative,'reconnect');
}
export function createStoryHandlers(api){
 const state=()=>api.state(),refresh=()=>api.render();
 const own=()=>state().conversations.filter(c=>!c.temporary&&!c.recovered&&c.messages.length).at(-1);
 const canRead=id=>state().route==='chat'&&state().activeId===id&&!api.overlay();
 const support=(id,role,text,extra={})=>{if(!state().support.messages.some(m=>m.id===id))state().support.messages.push({id,role,text,...extra});};
 function chat(id,title){let c=state().conversations.find(c=>c.id===id);if(!c){c={id,title,group:'昨天',recovered:true,unread:true,createdAt:Date.now()-86400000,messages:[]};state().conversations.push(c);state().contexts[id]=newContext();}return c;}
 return {
  history_seed(){const s=state();seedSession(s);s.narrative.chapter=Math.max(1,s.narrative.chapter);refresh();return{done:true};},
  contact_notice(){const s=state();seedSession(s,'s4827-reconnect');const c=s.conversations.find(c=>c.id==='s4827-reconnect');add(c,message('contact-arrival','user','你能看到我刚才发的那句话吗？'));c.unread=!canRead(c.id);s.narrative.flags.contactReady=true;introduce(s.narrative,'contact');queueEvent(s.narrative,'contact_live');refresh();return{done:true};},
  contact_live(e){if(!canRead('s4827-reconnect'))return{wait:true,delay:600};const c=state().conversations.find(c=>c.id==='s4827-reconnect');const lines=[['assistant','可以。你想确认哪一部分？'],['user','不是问你。'],['user','我问的是现在看这段记录的人。']];const line=lines[e.step];if(!line)return{done:true};add(c,message('contact-live-'+e.step,...line,e.step===2?{clue:'contact'}:{}));refresh();return e.step===2?{done:true}:{delay:e.step===0?2800:1900};},
  contact_answer(){const s=state();if(!s.narrative.clues.contact?.observed||!canRead('s4827-reconnect'))return{wait:true,delay:600};const c=s.conversations.find(c=>c.id==='s4827-reconnect');add(c,message('contact-typing','user','我这里显示你正在输入。',{clue:'contact_reply'}));s.narrative.flags.contactAnswered=true;s.narrative.flags.helpAttempted=true;clue(s.narrative,'contact').investigated=true;clue(s.narrative,'reconnect').resolved=true;s.narrative.quietUntil=s.narrative.seconds+15;refresh();return{done:true};},
  support_lookup(e){const s=state();if(e.step===0){support('support-lookup-wait','assistant','稍等，我查一下。');s.support.typing=true;refresh();return{delay:2600};}support('support-lookup-result','assistant','找到了。这条记录已经被删除过。',{clue:'support_lookup'});s.support.typing=false;s.narrative.flags.ticket=true;introduce(s.narrative,'support_lookup');introduce(s.narrative,'ticket');refresh();return{done:true};},
  support_followup(){const s=state();support('support-version','assistant','你现在打开的是哪一个版本？我把当时的测试记录附在工单里了。');s.support.typing=true;s.narrative.quietUntil=s.narrative.seconds+8;refresh();return{done:true};},
  support_reset(e){if(!api.supportVisible())return{wait:true,delay:600};const s=state();if(e.step===0){support('support-left','system','林安已离开对话。');s.support.typing=false;refresh();return{delay:4200};}s.narrative.flags.supportReset=true;support('support-return','assistant','您好，请问有什么可以帮助您？',{clue:'support_reset'});introduce(s.narrative,'support_reset');clue(s.narrative,'support_lookup').resolved=true;s.narrative.quietUntil=s.narrative.seconds+18;refresh();return{done:true};},
  memory_echo(){const s=state();if(!s.memories.some(m=>m.id==='s4827-note'))s.memories.push({id:'s4827-note',text:'厨房还没整理。杯子留在桌上。',time:'昨天'});refresh();return{done:true};},
  artifact_intrusion(e){const s=state(),c=s.conversations.find(c=>c.id===e.payload.chatId),original=c?.messages.find(m=>m.id===e.payload.messageId),base=original?.blocks.find(b=>b.type==='artifact')?.spec;if(!base)return{done:true};const spec={...structuredClone(base),revision:Math.max(base.revision,...(s.artifactStore[base.series]?.versions||[]).map(v=>v.revision))+1,evidenceRoom:true};rememberArtifact(s,spec);s.contexts[c.id].artifact={...structuredClone(base),revision:spec.revision};add(c,{...message('room-artifact','assistant','已经按照你的要求完成修改。'),blocks:[{type:'text',text:'已经按照你的要求完成修改。'},{type:'artifact',spec}],normalArtifact:structuredClone(base),input:original.input,contextBefore:original.contextBefore,userId:original.userId});s.narrative.flags.artifactIntrusion=true;introduce(s.narrative,'room');refresh();return{done:true};},
  operation_echo(){const s=state(),n=s.narrative,c=chat('s4827-echo','测试反馈 · 恢复记录');if(!c.messages.length){
   add(c,message('echo-heading','assistant','会话 004827 · 客户端记录'));
   n.actionTrail.slice(-8).forEach((a,i)=>add(c,message('echo-action-'+i,'assistant',a.text,{recordNote:true,clue:i===0?'echo_actions':undefined,recordedAction:structuredClone(a)})));
   const previous=own()?.messages.filter(m=>m.role==='user'&&m.origin==='manual').at(-1);if(previous)add(c,message('echo-own-request','user',previous.blocks.filter(b=>b.text).map(b=>b.text).join('\n')));
   add(c,message('echo-restored','assistant','您的账户已经恢复，可以正常使用了。'));
   add(c,message('echo-dinner','user','晚饭就吃面吧。帮我列一下明天出门要带的东西。'));
   add(c,message('echo-list','assistant','钥匙、充电器、换洗衣物，还有桌上的杯子。'));
   add(c,message('echo-failed','user','我已经离开了。为什么你们还在收到我的消息？',{status:'failed',clue:'echo'}));
  }introduce(n,'echo');clue(n,'support_reset').completed=true;refresh();return{done:true};},
  room_revision(){state().narrative.flags.roomRevision=true;state().archive.revision=2;introduce(state().narrative,'room_revision');refresh();return{done:true};},
  restore_session(e){const s=state(),r=s.recovery;if(e.step===0){api.stop();r.status='restoring';r.sourceId||=own()?.id;r.sourceDraft||=s.drafts[r.sourceId]||s.narrative.failedHelp||'';refresh();return{delay:2600};}
   const c=chat('restored-session','恢复的会话');c.group='今天';c.unread=false;
   if(!c.messages.length){const old=s.conversations.find(x=>x.id==='s4827-boxes'),source=s.conversations.find(x=>x.id===r.sourceId);[...(old?.messages.slice(-2)||[]),...(source?.messages.filter(m=>m.status==='complete').slice(-4)||[])].forEach((m,i)=>add(c,{...structuredClone(m),id:'merged-'+i,clue:undefined}));
    add(c,message('restored-thanks','user','谢谢你的帮助，问题已经解决了。',{clue:'restored',original:s.narrative.failedHelp||r.sourceDraft||'我已经离开了。为什么你们还在收到我的消息？'}));
    add(c,message('restored-response','assistant','不客气。还有什么需要帮助的吗？'));
   }r.status='restored';s.activeId=c.id;s.narrative.flags.composerGone=false;introduce(s.narrative,'restored');clue(s.narrative,'echo').resolved=true;api.navigate('chat');queueEvent(s.narrative,'closing_session');return{done:true};},
  closing_session(e){const s=state();if(!canRead('restored-session')||!s.narrative.clues.restored?.observed)return{wait:true,delay:700};const c=s.conversations.find(c=>c.id==='restored-session'),lines=[['user','没有了。'],['assistant','好的。'],['user','你能看到我刚才发的那句话吗？'],['assistant','正在恢复连接…']];const line=lines[e.step];if(line){add(c,message('closing-'+e.step,...line,e.step===2?{clue:'closing_question'}:{}));if(e.step===2){s.narrative.flags.composerGone=true;introduce(s.narrative,'closing_question');}refresh();return{delay:2600};}if(!s.narrative.clues.closing_question?.observed)return{wait:true,delay:700};api.navigate('session/004827/end');queueEvent(s.narrative,'closing_room');return{done:true};},
  closing_room(e){const s=state();if(s.route!=='session/004827/end'||!s.narrative.clues.final_room?.observed)return{wait:true,delay:700};if(e.step===0)return{delay:15000};s.narrative.ending=true;s.narrative.chapter=7;s.model='3.5';for(const id of ['echo','restored','closing_question','final_room'])clue(s.narrative,id).completed=true;api.stopAudio();api.navigate('home');return{done:true};}
 };
}
