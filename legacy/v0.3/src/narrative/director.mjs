export const createNarrative=()=>({version:3,chapter:0,seconds:0,entered:false,trust:0,suspicion:0,resistance:0,exposure:0,replacement:0,events:[],seen:[],explored:[],clues:{},actionTrail:[],counts:{message:0,successful:0,artifact:0,regenerate:0,switch_model:0,developer:0,delete:0},flags:{},ending:false,lastEventAt:0,quietUntil:0});
export function clue(n,id){return n.clues[id]||={introduced:false,presented:false,observed:false,investigated:false,resolved:false,completed:false,visibleMs:0,visits:0};}
export function introduce(n,id){const c=clue(n,id);c.introduced=true;c.introducedAt??=n.seconds;return c;}
export function queueEvent(n,type,payload={}){if(n.events.some(e=>e.type===type&&e.status!=='cancelled'))return null;const e={id:'story-'+type,type,status:'pending',step:0,remaining:0,payload,startedAt:null,completedAt:null};n.events.push(e);return e;}
export function completeEvent(n,e){e.status='completed';e.completedAt=n.seconds;n.lastEventAt=n.seconds;if(!n.seen.includes(e.type))n.seen.push(e.type);}
export function advance(previous,event){
 const n=structuredClone(previous),effects=[];n.clues||={};n.actionTrail||=[];n.counts={...createNarrative().counts,...n.counts};
 const observed=id=>!!n.clues[id]?.observed,investigated=id=>!!n.clues[id]?.investigated;
 const queue=(type,payload)=>{const e=queueEvent(n,type,payload);if(e)effects.push(e);};
 if(n.ending)return{state:n,effects};
 if(event.type==='tick'&&event.active)n.seconds+=Math.min(5,event.seconds||1);
 if(event.type==='enter_chat'){n.entered=true;n.chatStartedAt??=n.seconds;}
 if(event.type==='message')n.counts.message++;
 if(event.type==='reply_complete'&&!event.temporary&&!/unknown|unsupported|too_long|_limit/.test(event.intent||'')){n.counts.successful++;n.trust=Math.min(100,n.trust+4);n.lastNormalAt=n.seconds;}
 if(event.type==='explore'&&!n.explored.includes(event.page))n.explored.push(event.page);
 const actions={switch_model:'切换模型',memory_off:'关闭个性化记忆',delete:'删除一条记录',support:'联系支持',regenerate:'重新生成回复',export:'导出会话',stop:'停止生成'};
 if(actions[event.type]&&!event.temporary){n.actionTrail.push({kind:event.type,text:actions[event.type]+(event.model?' · '+event.model:''),at:n.seconds});n.actionTrail=n.actionTrail.slice(-18);}
 if(event.type==='observe'){const c=introduce(n,event.id);c.presented=true;c.visibleMs+=Math.min(1000,event.ms||0);if(c.visibleMs>=3500&&!c.observed){c.observed=true;c.observedAt=n.seconds;n.suspicion=Math.min(100,n.suspicion+7);}}
 if(event.type==='investigate'){const c=introduce(n,event.id);c.investigated=true;c.visits++;c.lastInvestigatedAt=n.seconds;}
 if(event.type==='open_history'){const id=event.id==='s4827-reconnect'?'reconnect':event.id==='s4827-echo'?'echo':'life';const c=introduce(n,id);c.investigated=true;c.visits++;}
 if(event.type==='contact_typing'&&n.flags.contactReady&&!n.flags.contactAnswered)queue('contact_answer');
 if(event.type==='contact_reply'){clue(n,'contact').investigated=true;n.flags.helpAttempted=true;queue('contact_answer');}
 if(event.type==='support_request'&&(observed('contact')||observed('room'))&&!n.flags.supportChecked){n.flags.supportChecked=true;if(observed('contact'))clue(n,'contact').investigated=true;queue('support_lookup');}
 if(event.type==='support_followup'&&n.flags.supportChecked&&!n.flags.supportReset){n.flags.supportFollowed=true;queue('support_followup');}
 if(event.type==='archive_frame'){const c=introduce(n,'room');c.investigated=true;c.visits++;}
 if(event.type==='recording_play'){n.flags.audioConsent=true;clue(n,'room').investigated=true;}
 if(event.type==='regenerate'&&!event.temporary&&observed('reconnect')&&event.hasArtifact&&!n.flags.artifactIntrusion)queue('artifact_intrusion',{chatId:event.chatId,messageId:event.messageId});
 if(event.type==='delete'&&observed('contact')&&!n.flags.memoryEcho){n.flags.memoryEcho=true;queue('memory_echo');}
 if(event.type==='recover_previous'){n.chapter=5;queue('restore_session');}
 const engaged=n.counts.successful>=2||n.explored.length>=3;
 if(engaged&&n.seconds>=45&&!n.flags.historySeeded)queue('history_seed');
 const returned=['message','contact_reply','support_request','explore','switch_model'].includes(event.type)||(event.type==='open_history'&&clue(n,'reconnect').visits>1);
 if(observed('reconnect')&&returned)n.flags.returnedAfterReconnect=true;
 if(observed('reconnect')&&n.flags.returnedAfterReconnect&&n.seconds>(clue(n,'reconnect').observedAt||0)+8)queue('contact_notice');
 if(observed('contact')&&n.flags.helpAttempted)n.chapter=Math.max(n.chapter,2);
 if(n.flags.supportFollowed&&observed('support_lookup')&&(investigated('ticket')||investigated('room'))&&n.seconds>=n.quietUntil)queue('support_reset');
 const engagedAgain=['message','open_history','archive_frame','explore','support_request'].includes(event.type);
 if(observed('support_reset')&&engagedAgain)n.flags.continuedAfterSupport=true;
 if(observed('support_reset')&&observed('room')&&observed('room_log')&&observed('contact')&&investigated('contact')&&n.flags.continuedAfterSupport&&n.seconds>=n.quietUntil){n.chapter=Math.max(3,n.chapter);queue('operation_echo');}
 if(observed('echo')&&investigated('echo')){queue('room_revision');n.flags.recoveryAvailable=true;n.chapter=Math.max(n.chapter,4);}
 return{state:n,effects};
}
export { SESSION_HISTORY as HISTORY } from '../content/session-004827.mjs';
