import { load, save, wipe, restart, createState, chat, addMsg } from './core/state.mjs';
import { esc, pick, stripInk, inkOf } from './core/util.mjs';
import { createRuntime, isCancelled } from './core/runtime.mjs';
import { endingInfo } from './core/ending.mjs';
import { patchHTML, patchNode } from './core/dom.mjs';
import { sitePage } from './site/pages.mjs';
import { placeholderFor, sidebar, topbar, modelMenu, emptyState, messageHTML, typingRow, composerState, modalHTML, supportHTML } from './chat/view.mjs';
import { respond } from './chat/responder.mjs';
import { tick, onSend, settle, jump, becomeLinAn, afterAppeal, setAct, addGhost, startSafety, IDS, BEATS, busy, resetDirector, requestSupport } from './story/director.mjs';
import * as T from './story/script.mjs';
import * as fx from './story/fx.mjs';
import { initSignals, watchDrafts, snapshot, idleSeconds } from './story/signals.mjs';
import { initTabs } from './story/tabs.mjs';

const qs=new URLSearchParams(location.search);
const DEBUG=qs.has('debug'),SPEED=Math.max(.25,Math.min(20,Number(qs.get('speed'))||1));
const store=(()=>{try{localStorage.setItem('__c','1');localStorage.removeItem('__c');return localStorage;}catch{return null;}})();
let s=load(store);
const $=sel=>document.querySelector(sel);
const app=$('#app'),overlay=$('#overlay-root'),toastRoot=$('#toast-root');
let booting=true,restoring=null;
const runtime=createRuntime({speed:SPEED,active:()=>!booting&&!FOLLOWER&&!resetting&&!document.hidden});
const report=e=>{if(!isCancelled(e))console.error(e);};
function work(fn){const task=runtime.task();return Promise.resolve().then(()=>{task.check();return fn(task.wait,task);}).catch(report).finally(()=>task.done());}
let shellFor=null,draftWatch=null,lastSite='',typingFor=null,modelOpen=false,lastTyped='',peekTimer=null;
let FOLLOWER=true,resetting=false;
const persist=()=>{if(FOLLOWER||resetting||booting)return Promise.resolve(false);const snapshot=structuredClone(s);return tabs.save(()=>save(store,snapshot));};

async function resetExperience(erase=false){
 // Reload fires pagehide. Disable every old-document save path before deleting
 // storage, including autosave and completions of pending story operations.
 if(resetting)return;
 resetting=true;
 runtime.cancel();resetDirector();
 fx.stopAudio();
 await tabs.reset(()=>{if(erase)wipe(store);else restart(store);});
 history.replaceState(null,'','#home');
 location.reload();
}

// ---------------- the api the director uses ----------------
// One output queue: messages never interleave. During a critical scene, lower-priority
// messages are written without animation instead of competing for the screen.
let qTail=Promise.resolve();
let playerTask=null;
function makeApi(task=runtime.task()){
 const sleep=task.wait;
 const ctx={
 scope:()=>{const next=makeApi();next.instant=ctx.instant;return next;},cancel:()=>task.cancel(),check:()=>task.check(),finish:()=>task.done(),
 interrupt(){playerTask?.cancel();playerTask=null;s.flags.sending=false;typingFor=null;qTail=Promise.resolve();for(const c of s.chats)for(const m of c.messages)if(m.status==='streaming'){m.text=m.shown||'';m.status='done';delete m.shown;delete m.slip;}},
 instant:false,
 wait:ms=>ctx.instant?Promise.resolve():sleep(ms),
 async until(fn,max=30000){if(ctx.instant)return true;return task.until(fn,max);},
 async save(){task.check();const saved=await persist();task.check();return saved;},
 render:()=>{task.check();render();},
 go(route){task.check();if(s.route!==route){s.route=route;if(location.hash!=='#'+route)history.replaceState(null,'','#'+route);shellFor=null;}render();},
 open(id){task.check();if(!chat(s,id))return;s.activeId=id;chat(s,id).unread=false;render();},
 modal(name,data={}){task.check();s.modal={name,data,persist:true};renderModal();persist();},
 toast,
 signals:snapshot,
 sound:n=>{task.check();if(!document.hidden)fx.sound(n);},
 reveal(){scrollDown();},
 say(chatId,m,opt={}){const job=()=>{task.check();return speak(chatId,m,opt,ctx);};const p=qTail.then(job,job);qTail=p.catch(()=>{});return p;},
 async typing(chatId,ms,who='bot'){
  if(ctx.instant)return;
  if(s.route==='chat'&&s.activeId===chatId){typingFor=who;renderMessages();scrollDown();await sleep(ms);typingFor=null;renderMessages();}
  else await sleep(ms);
 },
 support(who,text,opt={}){task.check();const sp=s.support;if(opt.id&&sp.messages.some(m=>m.id===opt.id))return;sp.messages.push({id:opt.id,who,text,cta:opt.cta});s.feedbackAt=s.t;if(!sp.open){sp.preview=text;sp.unread++;}renderSupport();},
 async supportSay(who,text,opt={}){
  task.check();const sp=s.support;if(opt.id&&sp.messages.some(m=>m.id===opt.id))return;if(opt.open&&!ctx.instant){sp.open=true;sp.unread=0;sp.preview=null;}
  if(opt.typing&&!ctx.instant){sp.typing=true;renderSupport();await sleep((700+text.length*55));sp.typing=false;}
  sp.messages.push({id:opt.id,who,text});s.feedbackAt=s.t;if(!sp.open){sp.unread++;sp.preview=text;}renderSupport();await ctx.save();
 },
 async autotype(text){if(ctx.instant)return;const el=$('#composer textarea');if(!el)return;el.value='';el.focus();
  if(fx.reduced()){el.value=text;await sleep(900);}else for(const ch of text){el.value+=ch;autosize(el);await sleep((70+Math.random()*110));}
  await sleep(500);el.value='';autosize(el);},
 async fx(name,arg){
  if(ctx.instant)return;
  if(name==='hit')return fx.hit(sleep);
  if(name==='flicker')return fx.flicker(sleep);
  if(name==='whisper')return fx.whisper(arg);
  if(name==='subliminal')return fx.subliminal(undefined,sleep);
  if(name==='phantomTyping'){typingFor='bot';renderMessages();scrollDown();await sleep(arg);typingFor=null;renderMessages();return;}
  if(name==='eraseTitle'){const el=document.querySelector(`[data-chat="${arg}"] .t`);if(el){el.parentElement.classList.add('erasing');while(el.textContent.length){el.textContent=el.textContent.slice(0,-1);await sleep(80);}await sleep(300);}const msgs=$('#msgs');if(msgs&&s.activeId===arg){msgs.classList.add('dissolve');await sleep(900);msgs.classList.remove('dissolve');}return;}
  if(name==='flip'){s.flags.mirror=true;render();if(!fx.reduced())document.body.classList.add('flipping');await fx.glitch(500,true,sleep);document.body.classList.remove('flipping');await sleep(2600);s.flags.mirror=false;return;}
  if(name==='rewrite'){const el=$('#composer textarea');if(!el)return;el.value=el.value||lastTyped;el.classList.add('rewriting');
   if(fx.reduced()){await sleep(600);el.value=arg;}else{while(el.value.length){el.value=el.value.slice(0,-1);await sleep(45);}for(const ch of arg){el.value+=ch;await sleep(55);}}
   await sleep(600);el.value='';el.classList.remove('rewriting');return;}
  if(name==='finale'){await fx.blackout(`“${arg}”`,{speak:arg,wait:sleep});return;}
 }
 };
 return ctx;
}
let api=makeApi();

async function speak(chatId,m,{p=2}={},ctx=api){
 const sleep=ctx.wait;ctx.check();
 const c=chat(s,chatId);if(!c)return;
 const existing=m.id&&c.messages.find(x=>x.id===m.id);if(existing?.status==='done')return;
 const visible=!ctx.instant&&s.route==='chat'&&s.activeId===chatId&&!document.hidden&&!(s.stage&&p>0);
 if(!visible){const msg=addMsg(s,chatId,{...m,status:m.status||'done'});delete msg.slip;if(s.activeId!==chatId)c.unread=true;render();return;}
 await ctx.typing(chatId,500+Math.random()*700,m.role==='holder'?'visitor':'bot');
 const msg=addMsg(s,chatId,{role:'assistant',...m,status:'streaming',shown:''});
 const pace=m.model==='3.5 Flash'?.45:m.model==='3.5 Reasoning'?1.3:1;
 render();await ctx.save();await stream(msg,msg.text,false,pace,ctx);
 if(msg.slip){await stream(msg,'\n\n'+msg.slip,true,pace,ctx);await sleep(1100);await unstream(msg,('\n\n'+msg.slip).length,ctx);msg.edited=true;}
 delete msg.slip;delete msg.shown;msg.status=m.status||'done';msg.at=Date.now();msg.activeAt=s.t;render();s.feedbackAt=s.t;await ctx.save();
}
async function stream(msg,text,append=false,pace=1,ctx=api){
 const sleep=ctx.wait;
 if(!append)msg.shown='';
 const node=()=>document.querySelector(`[data-id="${msg.id}"] .content p`);
 if(fx.reduced()){msg.shown+=text;const el=node();if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>'));return;}
 let i=0;
 while(i<text.length){
  const n=1+Math.floor(Math.random()*3);msg.shown+=text.slice(i,i+n);i+=n;
  const el=node();if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>')+'<span class="caret"></span>');
  if(s.activeId&&chat(s,s.activeId)?.messages.includes(msg))scrollDown();
  const ch=text[i-1];await sleep(pace*(/[。！？\n]/.test(ch)?160:/[，、：]/.test(ch)?80:18+Math.random()*26));
 }
}
async function unstream(msg,n,ctx=api){const sleep=ctx.wait;for(let k=0;k<n;k++){msg.shown=msg.shown.slice(0,-1);const el=document.querySelector(`[data-id="${msg.id}"] .content p`);if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>')+'<span class="caret"></span>');await sleep(28);}}

// ---------------- rendering ----------------
function render(){
 document.body.classList.toggle('critical',!!s.stage||!!restoring);
 const calm=s.ended||s.flags.safe||s.flags.flipped;
 document.body.classList.toggle('tainted',s.act>=4&&!calm);
 document.body.classList.toggle('flipped',!!s.flags.flipped);
 document.body.classList.toggle('follower',FOLLOWER);
 fx.setBaseTitle(s.ended?endingInfo(s).title:s.route==='chat'?'Continuum':'Continuum Intelligence');
 if(FOLLOWER&&(s.act<3||s.ended)){renderElsewhere();renderSupport();renderTabControls();return;}
 if(s.route==='chat')renderChat();else renderSite();
 renderModal();renderSupport();renderCookie();renderDebug();renderTabControls();
}
function renderTabControls(){
 let r=$('#tab-controls-root');if(!FOLLOWER){r?.remove();return;}
 if(!r){r=document.createElement('div');r.id='tab-controls-root';document.body.appendChild(r);}
 patchHTML(r,'<button data-act="take-tab">在此处使用</button> <button data-act="erase">清除全部数据</button>');
}
function renderElsewhere(){
 if(shellFor==='elsewhere')return;
 shellFor='elsewhere';lastSite='';app.dataset.route='elsewhere';app.innerHTML=`<div class="elsewhere"><div class="modal"><div class="m-icon">${'<svg width="30" height="30" viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="3.3" stroke-linecap="round"><path d="M8.8 26.9C3.8 21.9 3.8 13.8 8.8 8.8s13.1-5 18.1 0l12.3 12.3c5 5 5 13.1 0 18.1s-13.1 5-18.1 0z"/><path d="m12.3 14.4 22.5 22.5"/></g></svg>'}</div><h2>Continuum 已在另一个窗口中打开</h2><p class="muted">同一时间只能在一个窗口中使用 Continuum。</p><button class="btn wide" data-act="take-tab">在此处使用</button></div></div>`;
 patchHTML(overlay,'');
}
function renderSite(){
 shellFor=null;const html=sitePage(s);
 if(html!==lastSite){const sameRoute=app.dataset.route===s.route,scroll=sameRoute?scrollY:0;patchHTML(app,html,!sameRoute);lastSite=html;app.dataset.route=s.route;scrollTo(0,scroll);}
}
function renderChat(){
 lastSite='';
 if(shellFor!=='chat'){
  app.dataset.route='chat';
  app.innerHTML=`<div class="chat-app"><aside id="side"></aside><section class="main"><header id="top"></header><div id="banner"></div><div id="msgs"></div><div id="composer"><form data-form="send"><textarea rows="1" name="t" placeholder="给 Continuum 发消息"></textarea><div class="comp-row"><span class="tools"><button type="button" class="icon-btn" data-act="attach" title="附件"><svg class="icon" viewBox="0 0 24 24"><path d="M15 7l-6 6a2 2 0 0 0 3 3l7-7a4 4 0 0 0-6-6l-7 7a6 6 0 0 0 9 9l5-5"/></svg></button><button type="button" class="icon-btn" data-act="voice" title="语音"><svg class="icon" viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></span><button class="send" title="发送"><svg class="icon" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form><div class="blocked" hidden></div><p class="note"></p></div></section></div>`;
  shellFor='chat';
  const ta=$('#composer textarea');draftWatch=watchDrafts(ta,()=>s);
  ta.addEventListener('input',()=>{
   if(s.flags.rewrite){const target=s.user.first||'好的。';ta.value=target.slice(0,Math.min(target.length,ta.value.length));}
   lastTyped=ta.value;autosize(ta);
   if(tabs.peers()&&s.act>=3&&!s.ended)tabs.post({type:FOLLOWER?'typing2':'typing'});
   clearTimeout(peekTimer);
   if(!FOLLOWER&&s.act===4&&!s.flags.peeked&&!s.flags.safe&&ta.value.trim().length>=4){const v=ta.value;peekTimer=setTimeout(()=>{work(async sleep=>{await sleep(2200);if(ta.value===v&&!s.flags.sending)s.flags.liveDraft=v.trim().slice(0,40);});},0);}
  });
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();work(submitComposer);}});
 }
 s.__peers=!FOLLOWER&&tabs.peers()>0;s.__follower=FOLLOWER;
 patchHTML($('#side'),sidebar(s));
 patchHTML($('#top'),topbar(s)+(modelOpen?modelMenu(s):''));
 const banner=$('#banner');
 const bh=FOLLOWER?`<div class="sysprompt soft">你正在以另一位持有人的身份查看此会话。</div>`
  :s.flags.flipped?(s.flags.sysprompt?`<div class="sysprompt">${esc(T.SYSTEM_PROMPT)}</div>`:'')
  :s.flags.upsell&&!s.ended&&!s.flags.safe?`<div class="upsell"><svg class="icon" viewBox="0 0 24 24"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3"/></svg><span>${T.UPSELL}</span><a href="#pricing" class="btn small">升级</a></div>`:'';
 patchHTML(banner,bh);
 renderMessages();
 const c=chat(s,s.activeId),cs=composerState(s,c);
 const form=$('#composer form'),blocked=$('#composer .blocked'),note=$('#composer .note'),ta=form.querySelector('textarea');
 form.hidden=!!cs.blocked;blocked.hidden=!cs.blocked;if(cs.blocked&&blocked.innerHTML!==cs.blocked)blocked.innerHTML=cs.blocked;
 ta.placeholder=cs.placeholder||'';form.querySelector('.send').disabled=!!cs.disabled;note.textContent=cs.note||'';
}
function renderMessages(){
 const box=$('#msgs');if(!box)return;
 const c=chat(s,s.activeId);
 if(!c||(!c.messages.length&&!typingFor)){const h=emptyState(s);if(box.dataset.empty!==h){box.innerHTML=h;box.dataset.empty=h;}box.classList.add('is-empty');return;}
 box.classList.remove('is-empty');box.dataset.empty='';
 let list=box.querySelector('.list');if(!list||list.dataset.chat!==c.id){box.innerHTML=`<div class="list" data-chat="${c.id}"></div>`;list=box.firstChild;}
 const want=c.messages.map(m=>m.id);
 [...list.children].forEach(el=>{if(!want.includes(el.dataset.id)&&el.dataset.id!=='__typing')el.remove();});
 const lastA=c.messages.filter(x=>x.role==='assistant').at(-1)?.id;
 let prev=null,added=false;
 for(const m of c.messages){
  let el=list.querySelector(`[data-id="${CSS.escape(m.id)}"]`);
  const key=[m.status,m.status==='streaming'?'':m.text,m.altIndex??'',m.alts?.length||0,!!s.flags.mirror,lastA===m.id,!!m.edited,FOLLOWER].join('|');
  if(!el){el=html(messageHTML(m,s,c));el.dataset.k=key;el.classList.add('enter');added=true;}
  else if(el.dataset.k!==key&&m.status!=='streaming'){const n=html(messageHTML(m,s,c));n.dataset.k=key;patchNode(el,n);}
  if(prev?prev.nextSibling!==el:list.firstChild!==el)prev?prev.after(el):list.prepend(el);
  prev=el;
 }
 const t=list.querySelector('[data-id="__typing"]');
 if(typingFor&&!t){list.appendChild(html(typingRow(typingFor)));added=true;}else if(!typingFor&&t)t.remove();else if(t&&t!==list.lastChild)list.appendChild(t);
 if(added)scrollDown();
}
const html=str=>{const d=document.createElement('div');d.innerHTML=str.trim();return d.firstChild;};
function scrollDown(){const b=$('#msgs');if(b)b.scrollTop=b.scrollHeight;}
function autosize(el){el.style.height='auto';el.style.height=Math.min(200,el.scrollHeight)+'px';}
function renderModal(){
 if(FOLLOWER&&(s.act<3||s.ended))return;
 const m=FOLLOWER&&s.modal?.name!=='ban'?null:s.modal;
 const h=m?modalHTML(s,m):'';
 const textarea=overlay.querySelector('textarea'),autofill=overlay.querySelector('input.autofill');
 if(patchHTML(overlay,h)){
  const next=overlay.querySelector('textarea');if(next&&next!==textarea)next.focus();
  if(s.modal?.name==='recover'&&(s.modal.data.step||0)===2&&overlay.querySelector('input.autofill')!==autofill)work(sleep=>autoFillLastLeft(sleep));}
}
function renderSupport(){
 let r=$('#support-root');if(!r){r=document.createElement('div');r.id='support-root';document.body.appendChild(r);}
 const body=r.querySelector('.sp-body'),atBottom=!body||body.scrollHeight-body.clientHeight-body.scrollTop<40;
 const h=s.ended||FOLLOWER||s.flags.flipped||s.modal?.name==='ban'||(s.route==='chat'&&!s.support.open&&!s.support.preview&&!s.support.unread)?'':supportHTML(s);
 if(patchHTML(r,h)&&atBottom){const b=r.querySelector('.sp-body');if(b)b.scrollTop=b.scrollHeight;}
}
function renderCookie(){let r=$('#cookie-root');if(!r){r=document.createElement('div');r.id='cookie-root';document.body.appendChild(r);}const h=s.cookie||s.route==='chat'?'':s.ended?`<div class="cookie"><p>我们已经记住你了。</p><div><button class="btn small" data-act="cookie">好的</button></div></div>`:`<div class="cookie"><p>我们使用 Cookie 记住你，为你提供连续的体验。了解更多请阅读<a href="#privacy">隐私政策</a>。</p><div><button class="btn small ghost" data-act="cookie">接受</button><button class="btn small" data-act="cookie">全部接受</button></div></div>`;if(r.dataset.h!==h){r.innerHTML=h;r.dataset.h=h;}}
function renderDebug(){if(!DEBUG)return;let r=$('#debug-root');if(!r){r=document.createElement('div');r.id='debug-root';document.body.appendChild(r);}r.innerHTML=`<b>debug</b> ${FOLLOWER?'FOLLOWER · ':''}act ${s.act} · t ${s.t.toFixed(0)}s · act+${(s.t-s.actAt).toFixed(0)}s · ×${SPEED} · train ${s.training}${s.stage?' · stage '+s.stage:''}<br>${[0,1,2,3,4,5,6].map(a=>`<button data-jump="${a}">${a}</button>`).join('')} <button data-act="erase">reset</button><br><small>${BEATS.filter(b=>b.act===s.act).map(b=>`${b.id}:${s.beats[b.id]||'–'}`).join(' ')}</small>`;}

let toastTimer;
function toast(text,action){
 toastRoot.innerHTML=`<div class="toast">${esc(text)}${action?`<button data-act="${action.act}">${esc(action.label)}</button>`:''}</div>`;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastRoot.innerHTML='',4200);
}
async function autoFillLastLeft(sleep){
 const inp=overlay.querySelector('input.autofill');if(!inp)return;
 await sleep(900);for(const ch of T.RECOVER_Q[2].fill){inp.value+=ch;await sleep(260);}
 inp.form?.querySelector('button')?.focus();
}

// ---------------- interactions ----------------
async function submitComposer(sleep,task){
 if(s.ended||s.stage||restoring)return;
 const ta=$('#composer textarea');if(!ta)return;const text=ta.value.trim();if(!text)return;
 if(FOLLOWER){toast('消息无法发送：此账户已有一位持有人在线。');return;}
 if(s.flags.sending)return;
 const cs=composerState(s,chat(s,s.activeId));if(cs.blocked||(cs.disabled&&!s.flags.flipped))return;
 if(s.flags.flipped&&!s.flags.awaiting)return;
 if(s.flags.rewrite)s.flags.rewroteOnce=true;
 const keep=s.flags.flipped&&['warn','veiled'].includes(T.classifyReply(text));
 if(!keep){ta.value='';autosize(ta);}
 draftWatch?.sent();
 playerTask=task;try{await onSend(s,text,makeApi(task));}finally{if(playerTask===task)playerTask=null;}
 if(s.flags.flipped){ta.value='';autosize(ta);}
 persist();
}

document.addEventListener('submit',e=>{
 e.preventDefault();work(async(sleep,task)=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const kind=f.dataset.form,data=new FormData(f);
 if(FOLLOWER||s.ended||s.stage||restoring)return;
 if(kind==='send')return submitComposer(sleep,task);
 if(kind==='recover'){
  const ok=f.querySelector('.ok-mark');ok.hidden=false;f.querySelector('button').disabled=true;await sleep(1000);
  api.modal('conflict');return;
 }
 if(kind==='appeal'){const modal=s.modal;modal.data.draft=String(data.get('who')||'');modal.data.stage='wait';renderModal();await persist();await sleep(2600);if(s.modal!==modal)return;modal.data.stage='result';renderModal();persist();return;}
 if(kind==='support'){
  const t=String(data.get('t')||'').trim();if(!t)return;f.reset();
  s.support.messages.push({who:'me',text:t});renderSupport();
  s.feedbackAt=s.t;await persist();requestSupport(s,api,'manual');
  if(s.act>=3&&!s.flags.miraDone)return;
  s.support.typing=true;renderSupport();await sleep(1400);s.support.typing=false;
  const mira=s.act>=2&&!s.ended;
  s.support.messages.push({who:mira?'Mira':'Continuum 助手',text:mira?pick(T.MIRA_POLICY):respond(t,{mode:'normal'}).text.replace(/\*\*/g,'').replace(/```[\s\S]*?```/g,'')});
  renderSupport();
 }
});});
document.addEventListener('input',e=>{const r=e.target.closest('[data-pref="volume"]');if(r){s.settings.volume=+r.value;fx.setPrefs(s.settings);persist();}if(e.target.matches('.ban textarea')&&s.modal?.name==='ban'){s.modal.data.draft=e.target.value;persist();}});

// The system "helps" with the recovery: it answers the first question for you.
async function recoverStep(step,sleep){
 s.recoveryAt=s.t;
 api.modal('recover',{step});const q=T.RECOVER_Q[step];
 if(q.auto!=null){await sleep(1400);if(s.modal?.name!=='recover'||s.modal.data.step!==step||s.modal.data.pick!=null)return;s.modal.data.pick=q.auto;s.modal.data.auto=true;renderModal();await sleep(1500);if(s.modal?.name==='recover'&&s.modal.data.step===step)return recoverStep(step+1,sleep);}
}

document.addEventListener('click',e=>{
 const action=e.target.closest('[data-act]')?.dataset.act;
 if(resetting&&!['reload'].includes(action)){e.preventDefault();return;}
 if(!FOLLOWER&&(s.stage||restoring)&&!['cookie','ban-back','restart','erase'].includes(action)&&(e.target.closest('a,button,[data-act],[data-tab],[data-chat]'))&&!e.target.closest('[data-jump]')){e.preventDefault();toast('当前演出进行中，请稍候。');return;}
 work(async(sleep,task)=>{
 fx.unlockAudio();
 const chip=e.target.closest('[data-chip]');if(chip){const ta=$('#composer textarea');ta.value=chip.dataset.chip;work(submitComposer);return;}
 const hist=e.target.closest('.hist[data-chat]');if(hist){openChat(hist.dataset.chat);closeSideMobile();return;}
 const tab=e.target.closest('[data-tab]');if(tab){s.modal.data.tab=tab.dataset.tab;delete s.modal.data.done;renderModal();return;}
 const jb=e.target.closest('[data-jump]');if(jb){await jump(s,+jb.dataset.jump,api);persist();render();return;}
 const mdl=e.target.closest('[data-model]');if(mdl){if(!mdl.disabled)s.flags.model=mdl.dataset.model;modelOpen=false;render();return;}
 const a=e.target.closest('[data-act]');
 if(modelOpen&&!e.target.closest('.model-pick')){modelOpen=false;render();}
 if(!a)return;
 const act=a.dataset.act;
 switch(act){
  case 'cookie':s.cookie=true;renderCookie();break;
  case 'about':api.modal('about');break;
  case 'close':if(!['ban','ending'].includes(s.modal?.name)){s.modal=null;renderModal();}break;
  case 'close-ban':s.modal.data.returnStage=s.modal.data.stage;s.modal.data.stage='policy';renderModal();persist();break;
  case 'policy-back':s.modal.data.stage=s.modal.data.returnStage;renderModal();persist();break;
  case 'ending':api.modal('ending');break;
  case 'ending-browse':s.endingView.acknowledged=true;s.modal=null;render();persist();break;
  case 'archive':s.endingView.acknowledged=true;s.modal=null;api.go('chat');s.activeId=s.chats.find(c=>c.id==='prev')?.id||s.chats[0]?.id||null;render();persist();break;
  case 'return-chat':s.modal=null;api.go('chat');break;
  case 'support-sos':s.support.open=false;s.modal=null;api.go('chat');api.open('sos');scrollDown();break;
  case 'support-data':s.support.open=false;api.modal('settings',{tab:'data'});break;
  case 'reload':location.reload();break;
  case 'restart':if(confirm('重新开始？当前进度会被清除。'))await resetExperience();break;
  case 'erase':if(confirm('清除全部数据？包括所有进度和记录。'))await resetExperience(true);break;
  case 'take-tab':if(!await tabs.take())toast('请先关闭原来的窗口，再重新打开此页。');break;
  case 'new':newChat();closeSideMobile();break;
  case 'side':document.body.classList.toggle('side-open');break;
  case 'models':modelOpen=!modelOpen;render();break;
  case 'settings':api.modal('settings',{tab:'general'});break;
  case 'settings-memory':api.modal('settings',{tab:'memory'});break;
  case 'account':if(s.account==='guest'&&!s.ended)wantAccount('login');else api.modal('settings',{tab:'general'});break;
  case 'login':wantAccount('login');break;
  case 'signup':wantAccount('signup');break;
  case 'plus':api.modal('plus');break;
  case 'plan':wantAccount('plan',a.dataset.plan);break;
  case 'apply':api.modal('apply');break;
  case 'device-continue':api.modal('checking');addGhost(s);render();await sleep(1600);if(s.modal?.name==='checking')api.modal('linked');break;
  case 'login-linked':case 'recover':await recoverStep(0,sleep);break;
  case 'recover-pick':{const st=s.modal.data.step,q=T.RECOVER_Q[st];if(s.modal.data.pick!=null)break;
   s.modal.data.pick=q.auto??+a.dataset.k;s.modal.data.auto=q.auto!=null;if(st===1)s.user.device=q.opts[+a.dataset.k];renderModal();await sleep(1200);if(s.modal?.name==='recover'&&s.modal.data.step===st)await recoverStep(st+1,sleep);break;}
  case 'conflict':s.flags.released=a.dataset.keep!=='1';api.modal('welcome');await sleep(2200);becomeLinAn(s,api);persist();break;
  case 'notme':api.modal('notme');break;
  case 'notme-again':api.modal('notme',{again:true});break;
  case 'appeal':s.modal.data.stage='appeal';renderModal();break;
  case 'ban-back':resetDirector();afterAppeal(s,api);persist();break;
  case 'support':s.support.open=true;s.support.unread=0;s.support.preview=null;s.flags.supportPinned=true;s.flags.miraDismissed=false;requestSupport(s,api);renderSupport();break;
  case 'support-close':s.support.open=false;s.flags.supportPinned=false;s.flags.miraDismissed=true;renderSupport();break;
  case 'copy':copyMsg(a.dataset.id);break;
  case 'regen':await regen(a.dataset.id);break;
  case 'alt-prev':case 'alt-next':pageAlt(a.dataset.id,act==='alt-next'?1:-1);break;
  case 'like':toast('感谢你的反馈。');break;
  case 'dislike':toast(s.act>=4&&!s.ended&&!s.flags.safe?'评价已提交：满意。':'感谢你的反馈，我们会改进。');break;
  case 'attach':toast('访客模式暂不支持上传文件。');break;
  case 'voice':toast('语音模式即将推出。');break;
  case 'retry':toast(s.flags.flipped?'消息无法发送。':'消息无法发送给该用户。');break;
  case 'forget':forget(+a.dataset.i);break;
  case 'export':exportData();break;
  case 'wipe-chats':wipeChats();break;
  case 'train-toggle':if(s.act>=4&&!s.ended)toast('此设置已由系统管理。');else{s.flags.train=s.flags.train===false;renderModal();persist();}break;
  case 'pref-sound':s.settings.sound=s.settings.sound===false;fx.setPrefs(s.settings);if(!s.settings.sound)fx.stopAudio();renderModal();persist();break;
  case 'pref-reduce':s.settings.reduce=!s.settings.reduce;fx.setPrefs(s.settings);document.body.classList.toggle('reduce',s.settings.reduce);renderModal();persist();break;
 }
});});

// Every "log in / sign up / upgrade" entry point, from any page, at any moment, goes through here.
const ACCOUNT_FLOW=['quota','plus','signup','checking','linked','notme','recover','conflict','welcome'];
function wantAccount(kind,plan){
 if(s.ended){api.modal('ending');return;}
 if(s.act>=4){if(kind==='plan'){toast('已为你选择。');return;}toast(s.account==='banned'?'这个账户已经有人在用了。':'你已经登录了。');return;}
 if(s.account==='linan'){if(kind!=='plan'){api.go('chat');return;}toast(plan==='Plus'?'你已经是 Plus 用户。':plan==='Pro'?'升级需要账户持有人确认。持有人：林安。':'降级后，林安的记忆仍会保留。');return;}
 if(kind==='plan'&&plan==='Free'){toast('你正在使用 Free 方案。');return;}
 if(s.modal&&ACCOUNT_FLOW.includes(s.modal.name)&&!['quota','plus'].includes(s.modal.name)){api.go('chat');return;}
 if(s.act<=1){setAct(s,2);s.quota=0;}
 api.go('chat');api.modal(kind==='plan'?'plus':'signup');
}
function closeSideMobile(){document.body.classList.remove('side-open');}
function openChat(id){
 const c=chat(s,id);if(!c)return;s.activeId=id;c.unread=false;
 if(id==='sos'&&s.stats.sosOpenAt==null)s.stats.sosOpenAt=s.t;
 if(!s.stats.opened.includes(id))s.stats.opened.push(id);
 render();scrollDown();
}
function newChat(){
 if(s.flags.flipped||s.ended)return;
 const c=chat(s,s.activeId);if(c&&!c.messages.length){render();return;}
 s.activeId=null;render();$('#composer textarea')?.focus();
}
// Copy never touches the clipboard with anything you can't see. The anomaly lives in the preview.
async function copyMsg(id){
 const m=chat(s,s.activeId)?.messages.find(m=>m.id===id);if(!m)return;
 const visible=stripInk(m.text);
 try{await navigator.clipboard.writeText(visible);}catch{const t=document.createElement('textarea');t.value=visible;document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch{}t.remove();}
 s.stats.copies++;
 const hidden=inkOf(m.text);
 if(s.act>=4&&!s.ended&&!s.flags.safe)toast('已复制：'+T.COPY_TEXT);
 else if(hidden.length)toast('已复制：'+m.text.replace(/⟦svg:[^⟧]+⟧/g,'').replace(/[⟦⟧]/g,'').replace(/\*\*/g,'').slice(0,46));
 else toast('已复制');
}
async function regen(id){
 if(s.ended)return;
 const c=chat(s,s.activeId),m=c?.messages.find(m=>m.id===id);if(!m||s.flags.sending||s.stage)return;
 const q=[...c.messages.slice(0,c.messages.indexOf(m))].reverse().find(x=>x.role==='user')?.text||'';
 m.alts||=[m.text];s.stats.regen++;
 let next=null;
 if(s.act>=4&&!s.ended&&!s.flags.safe&&m.alts.length>=2)next=T.REGEN_LINAN;
 else{
  const mode=s.act>=4&&!s.ended&&!s.flags.safe?'tainted':'normal';
  for(let v=1;v<=5&&!next;v++){const r=respond(q,{mode,name:s.user.name,model:s.flags.model,variant:v}).text;if(!m.alts.includes(r))next=r;}
  if(!next){const first=m.alts[0].split('\n\n');next=first.length>1?'简短版：\n\n'+first[0]:'换一种说法：'+m.alts[0].replace(/^[^，。]*[，。]/,'').trim();}
 }
 m.alts.push(next);m.altIndex=m.alts.length-1;m.text=next;render();persist();
}
function pageAlt(id,d){const m=chat(s,s.activeId)?.messages.find(m=>m.id===id);if(!m?.alts)return;m.altIndex=Math.max(0,Math.min(m.alts.length-1,(m.altIndex??m.alts.length-1)+d));m.text=m.alts[m.altIndex];render();}
function forget(i){
 const item=s.memories[i];s.memories.splice(i,1);renderModal();
 if(s.act>=4&&!s.ended&&!s.flags.safe){work(async sleep=>{await sleep(1500);s.memories.splice(i,0,item+'（已恢复）');renderModal();toast('记忆已恢复。');});}
 else toast('已删除。');
}
function exportData(){
 const swap=s.act>=4&&!s.ended&&!s.flags.safe;
 const lines=[`Continuum 数据导出 · ${new Date().toLocaleString()}`,`账户：${s.account==='guest'?'访客':'林安'}${swap?'（持有人：'+(s.user.name||'当前访客')+'）':''}`,''];
 for(const c of s.chats){lines.push(`=== ${c.title} ===`);for(const m of c.messages){const role=swap?(m.role==='user'?'assistant':m.role==='assistant'?'user':m.role):m.role;lines.push(`[${role}] ${stripInk(m.text)}`);}lines.push('');}
 const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='continuum-export.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 s.stats.exports++;toast('导出已开始');
}
function wipeChats(){
 if(s.act===4&&!s.ended){
  if(startSafety(s,api)){api.modal('settings',{tab:'data',done:true});persist();return;}
  toast('无法删除：会话回收已启用。');return;
 }
 if(s.act>=3&&!s.ended){toast('无法删除：会话回收已启用。');return;}
 if(!confirm('删除所有对话？'))return;
 s.chats=s.chats.filter(c=>c.owner!=='me');s.activeId=null;s.memories=[];api.modal('settings',{tab:'data',done:true});render();
}

// ---------------- ambient: reading progress, growing thoughts, light darkness ----------------
function visibleText(el,box){
 if(!el||!box)return false;
 const a=box.getBoundingClientRect(),b=el.getBoundingClientRect();
 const top=Math.max(a.top,b.top),bottom=Math.min(a.bottom,b.bottom,innerHeight);
 if(bottom-top<12)return false;
 const x=Math.min(innerWidth-2,Math.max(2,b.left+Math.min(b.width/2,120))),y=(top+bottom)/2;
 const hit=document.elementFromPoint(x,y);return !!hit&&(el.contains(hit)||hit.contains(el));
}
function ambient(dt){
 const late=s.act===4&&!s.flags.safe&&s.t-s.actAt>90;
 document.body.style.setProperty('--dark',(s.ended||s.flags.flipped||s.flags.safe?0:late?.22:s.act===5?.28:0).toFixed(2));
 if(s.route==='chat'&&s.activeId&&!s.modal&&!FOLLOWER&&!document.hidden){
  const box=$('#msgs'),lastEl=box?.querySelector('.list > .msg:last-of-type:not(.typing-row)');
  const r=(s.read[s.activeId]||={ms:0,last:false});
  if(visibleText(lastEl,box)){r.last=true;r.ms+=dt*1000;}
 }
 if(!document.hidden)for(const el of document.querySelectorAll('[data-grow]')){
  const from=+el.dataset.from,to=+el.dataset.grow;
  const m=chat(s,s.activeId)?.messages.find(m=>m.id===el.closest('[data-id]')?.dataset.id);
  if(m&&m.activeAt==null)m.activeAt=s.t;
  const v=Math.min(to,Math.floor(from+Math.max(0,s.t-(m?.activeAt??s.t))*1.1));if(el.textContent!==String(v))el.textContent=v;
 }
 if(s.route==='chat'&&s.act===4){const ta=$('#composer textarea'),ph=placeholderFor(s);if(ta&&ta.placeholder!==ph&&composerState(s,chat(s,s.activeId)).placeholder)ta.placeholder=ph;}
}

// ---------------- routing, tabs, clock ----------------
function route(){
 if(!FOLLOWER&&(s.stage||restoring)&&(location.hash||'').slice(1)!==s.route){history.replaceState(null,'','#'+s.route);toast('当前演出进行中，请稍候。');return;}
 const r=(location.hash||'#home').slice(1)||'home';
 if(r!==s.route){s.route=r;if(!s.stats.pages.includes(r.split('/')[0]))s.stats.pages.push(r.split('/')[0]);}
 if(!FOLLOWER&&r==='chat'&&s.act===0){setAct(s,1);s.support.preview=null;}
 if(r==='chat'&&s.ended&&!s.flags.epiToast&&s.chats.length){s.flags.epiToast=true;setTimeout(()=>toast('检测到此设备的历史会话。这是预期行为。'),900);}
 modelOpen=false;render();if(r!=='chat')scrollTo(0,0);
}
addEventListener('hashchange',route);

let peerTypingTimer=null,banTimer=null;
function stopSession(){runtime.cancel();resetDirector();restoring=null;qTail=Promise.resolve();typingFor=null;playerTask=null;fx.stopAudio();fx.clearEffects();clearTimeout(peekTimer);clearTimeout(peerTypingTimer);clearTimeout(banTimer);}
async function restoreSession(){const current=api;restoring=current;render();try{await settle(s,current);}finally{if(restoring===current){restoring=null;render();}}}
const tabs=initTabs({
 async onYield(){stopSession();await persist();},
 async onRole(role){
  FOLLOWER=role!=='leader';if(booting)return;
  stopSession();const r=s.route;s=load(store);if(FOLLOWER)s.route=r;
  s.flags.mirror=FOLLOWER&&s.act>=3&&!s.ended;api=makeApi();fx.setPrefs(s.settings);fx.suspend(FOLLOWER||document.hidden);
  shellFor=null;render();if(!FOLLOWER)await restoreSession();
 },
 onReset(){stopSession();resetting=true;FOLLOWER=true;overlay.replaceChildren();app.innerHTML='<div class="elsewhere"><div class="modal"><h2>体验已重置</h2><p>旧会话已停止。你可以关闭此页，或重新打开。</p><button class="btn" data-act="reload">重新打开</button></div></div>';$('#support-root')?.replaceChildren();$('#tab-controls-root')?.remove();},
 onPeer(){if(!booting&&!FOLLOWER&&s.route==='chat'){const side=$('#side');if(side){s.__peers=tabs.peers()>0;patchHTML(side,sidebar(s));}}},
 onMessage(m){
  if(booting||resetting)return;
  if(m.type==='state'&&FOLLOWER){const r=s.route;s=load(store);s.route=r;s.flags.mirror=s.act>=3&&!s.ended;render();}
  if(m.type==='typing'&&FOLLOWER&&s.route==='chat'){typingFor='bot';renderMessages();clearTimeout(peerTypingTimer);peerTypingTimer=setTimeout(()=>{typingFor=null;renderMessages();},1800);}
  if(m.type==='typing2'&&!FOLLOWER&&s.act>=3&&!s.ended){
   s.__peerTyping=true;render();work(async sleep=>{await sleep(2500);s.__peerTyping=false;render();});
   if(s.act===4&&!s.flags.twoConfirmed){s.flags.twoConfirmed=true;work(async sleep=>{await sleep(5000);s.flags.banNow=true;});}
  }
 }
},store);

initSignals(()=>s,{
 onHide(st){fx.suspend(true);persist();if(FOLLOWER)return;if(st.act>=4&&!st.ended&&!st.flags.safe&&!st.flags.flipped){fx.awayTitles(['回来',st.user.name?st.user.name+'？':'你去哪了？','(1) Continuum']);fx.favicon(true);}else if(st.act===1)fx.awayTitles(['(1) Continuum']);},
 onReturn(){fx.suspend(FOLLOWER);fx.restoreTitle();persist();}
});

let lastClock=0,lastBroadcast=0;
setInterval(()=>{
 const now=runtime.now(),dt=(now-lastClock)/1000;lastClock=now;
 if(booting||resetting||FOLLOWER)return;
 if(dt>0){
  ambient(dt);
  if(s.ended){
   if(!s.endingView.acknowledged){s.endingView.elapsed+=dt;if(s.endingView.elapsed>=5&&s.modal?.name!=='ending'){api.modal('ending');persist();}}
  }else if(!restoring){const job=tick(s,dt,api,{idle:idleSeconds()*SPEED});job?.catch(report);}
 }
 if(now-lastBroadcast>=2000){lastBroadcast=now;persist().then(ok=>{if(ok)tabs.post({type:'state'});}).catch(report);}
 if(DEBUG)renderDebug();
},100);
// Writes happen at checkpoints and periodically, never in a pagehide race with reset.
addEventListener('pagehide',()=>{runtime.cancel();fx.stopAudio();});

(async()=>{
 await tabs.ready;FOLLOWER=tabs.role()!=='leader';s=load(store);booting=false;lastClock=runtime.now();api=makeApi();
 fx.setPrefs(s.settings);fx.suspend(FOLLOWER||document.hidden);document.body.classList.toggle('reduce',!!s.settings?.reduce);
 if(!FOLLOWER)await restoreSession();
 if(s.act===2&&s.account==='guest'&&!s.modal)s.modal={name:'quota',data:{},persist:true};
 if(!(location.hash||'').slice(1))history.replaceState(null,'','#'+(s.act>=1&&!s.ended?'chat':'home'));
 fx.favicon(s.act>=4&&!s.ended);route();await persist();
})().catch(report);
