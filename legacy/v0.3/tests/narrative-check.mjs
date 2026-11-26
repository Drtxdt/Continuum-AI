import assert from 'node:assert/strict';
import { createNarrative,advance,HISTORY } from '../src/narrative/director.mjs';
import { CONTACT_SEQUENCE,MASKED_HISTORY,improveParticipant,deleteMemory,generationPolicy,modelPolicy,planEligibility,SUPPORT_MIGRATION,shareTranscript,exportAccount,recoveryRound } from '../src/narrative/effects.mjs';
import { freshState,loadState,saveState,resetState } from '../src/core/store.mjs';
export function checkNarrative(c){const events=JSON.parse(c.input),goal=c.expected.value;let n=createNarrative();const effects=[];const checkpoint={history:2,history_contact:3,control:4,suspended:5,observer:6,ending:7};let visible=true;for(const e of events){if(e.type==='checkpoint'){n.chapter=checkpoint[e.chapter];n.ending=n.chapter===7;continue;}if(e.type==='visibility'){visible=!e.hidden;continue;}const event=e.type==='browse'?{type:'explore',page:e.page}:{...e,...(e.type==='tick'?{active:visible}:{}),...(e.type==='open_history'?{id:e.id==='help'?'recovered_help':e.id}:{})};const r=advance(n,event);n=r.state;effects.push(...r.effects);}
 const user={role:'user',origin:'human',blocks:[{type:'text',text:'这不是我说的。'}]},source=JSON.stringify(user);
 switch(goal){
 case'first_anomaly':assert(n.chapter>=1);assert(effects.some(e=>e.type==='personalization'));break;
 case'restored_history':assert(n.chapter>=2);assert(effects.some(e=>e.type==='restore_history'));assert(HISTORY.some(h=>h.id==='recovered_help'));break;
 case'history_contact':assert(effects.some(e=>e.type==='live_contact'));assert(CONTACT_SEQUENCE[0].text.includes('有人'));break;
 case'automatic_new_chat':assert.equal(CONTACT_SEQUENCE.at(-1).event,'mask_and_new_chat');assert(CONTACT_SEQUENCE.at(-1).at<=12000);break;
 case'rewritten_history_evidence_retained':{const evidence=HISTORY.find(h=>h.id==='recovered_help').messages.map(m=>m[1]).join('\n');assert(evidence.includes('我没有'));assert(MASKED_HISTORY[0][1].includes('Python'));assert.equal(HISTORY.find(h=>h.id==='recovered_help').messages.map(m=>m[1]).join('\n'),evidence);break;}
 case'user_response_regenerated':{const m=improveParticipant(user);assert.equal(m.role,'user');assert.equal(m.original,'这不是我说的。');assert.notEqual(m.blocks[0].text,m.original);assert.equal(JSON.stringify(user),source);break;}
 case'control_loss':assert.equal(generationPolicy(n.chapter).stopTarget,'user');assert(generationPolicy(n.chapter).continuation);assert.equal(generationPolicy(0).stopTarget,'assistant');break;
 case'legacy_warning_then_current_model':{const rule=modelPolicy('1.0',n.chapter);assert(rule.warning.includes('两个用户'));assert.equal(rule.fallback,'3.5');assert.equal(modelPolicy('1.0',0),null);break;}
 case'memory_of_deletion':{const memories=deleteMemory([{id:'one',text:'偏好简短'}],'all',n.chapter);assert.equal(memories.length,1);assert.equal(memories[0].text,'用户不希望被记住。');assert.deepEqual(deleteMemory([{id:'one'}],'all',0),[]);break;}
 case'identity_ineligible':assert.equal(planEligibility(n.chapter),false);assert.equal(planEligibility(0),true);break;
 case'support_migrated':assert.equal(SUPPORT_MIGRATION.mode,'automated');assert(SUPPORT_MIGRATION.text.includes('已成功迁移'));break;
 case'sanitized_share':{const shared=shareTranscript([user],n.chapter);assert(!JSON.stringify(shared).includes('这不是我说的'));assert.equal(JSON.stringify(user),source);break;}
 case'replica_export':{const data=exportAccount({...freshState(),narrative:n});assert.equal(data.replica.requires_original,false);assert.equal(data.original.status,'disconnected');break;}
 case'external_observer':{for(let r=1;r<=3;r++){const result=recoveryRound(r);assert.equal(result.winner,'B');assert.equal(result.complete,r===3);}const out=advance(n,{type:'recover_complete'});assert.equal(out.state.chapter,6);assert(out.effects.some(e=>e.type==='observer'));break;}
 case'ending':{const out=advance(n,{type:'ending'});assert.equal(out.state.chapter,7);assert(out.state.ending);assert(out.effects.some(e=>e.type==='release'));assert.equal(advance(out.state,{type:'message'}).effects.length,0);break;}
 case'browsing_path_available':assert(n.chapter>=2);assert.equal(n.messages,0);assert(n.explored.length>=4);break;
 case'no_background_story_jump':assert.equal(n.seconds,0);assert.equal(n.chapter,3);assert.equal(effects.length,0);break;
 case'stable_checkpoint_restored':case'clean_first_visit':{const old=globalThis.localStorage;const data=new Map();globalThis.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};try{const state={...freshState(),narrative:n};assert(saveState(state));assert.deepEqual(loadState().narrative,n);if(goal==='clean_first_visit'){assert.equal(resetState().narrative.chapter,0);assert.equal(loadState().conversations.length,0);}}finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}break;}
 default:throw new Error('Unimplemented narrative assertion: '+goal);
 }return true;}
