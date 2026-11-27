import { load, save, wipe, restart, createState, chat, addMsg } from './core/state.mjs';
import { esc, pick, stripInk, inkOf } from './core/util.mjs';
import { patchHTML, patchNode } from './core/dom.mjs';
import { sitePage } from './site/pages.mjs';
import { placeholderFor, sidebar, topbar, modelMenu, emptyState, messageHTML, typingRow, composerState, modalHTML, supportHTML } from './chat/view.mjs';
import { respond } from './chat/responder.mjs';
import { tick, onSend, settle, jump, becomeLinAn, afterAppeal, setAct, addGhost, startSafety, IDS, BEATS, busy } from './story/director.mjs';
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
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let shellFor=null,draftWatch=null,lastSite='',typingFor=null,modelOpen=false,lastTyped='',peekTimer=null;
let FOLLOWER=false,resetting=false;
const persist=()=>{if(!FOLLOWER&&!resetting)save(store,s);};

function resetExperience(erase=false){
 // Reload fires pagehide. Disable every old-document save path before deleting
 // storage, including autosave and completions of pending story operations.
 if(resetting)return;
 resetting=true;
 s.paused=true;
 fx.stopAudio();
 if(erase)wipe(store);else restart(store);
 history.replaceState(null,'','#home');
 location.reload();
}

// ---------------- the api the director uses ----------------
// One output queue: messages never interleave. During a critical scene, lower-priority
// messages are written without animation instead of competing for the screen.
let qTail=Promise.resolve();
const api={
 instant:false,
 wait:ms=>api.instant?Promise.resolve():sleep(ms/SPEED),
 async until(fn,max=30000){if(api.instant)return;const t0=performance.now();while(!fn()&&performance.now()-t0<max/SPEED)await sleep(250);},
 save:persist,
 render:()=>render(),
 go(route){if(s.route!==route){s.route=route;if(location.hash!=='#'+route)history.replaceState(null,'','#'+route);shellFor=null;}render();},
 open(id){if(!chat(s,id))return;s.activeId=id;chat(s,id).unread=false;render();},
 modal(name,data={}){s.modal={name,data,persist:!!data.persist};renderModal();},
 toast,
 signals:snapshot,
 sound:n=>fx.sound(n),
 say(chatId,m,opt={}){const job=()=>speak(chatId,m,opt);const p=qTail.then(job,job);qTail=p.catch(()=>{});return p;},
 async typing(chatId,ms,who='bot'){
  if(api.instant)return;
  if(s.route==='chat'&&s.activeId===chatId){typingFor=who;renderMessages();scrollDown();await sleep(ms/SPEED);typingFor=null;renderMessages();}
  else await sleep(ms/SPEED);
 },
 support(who,text,opt={}){const sp=s.support;sp.messages.push({who,text,cta:opt.cta});if(!sp.open){sp.preview=text;sp.unread++;}renderSupport();},
 async supportSay(who,text,opt={}){
  const sp=s.support;if(opt.open&&!api.instant){sp.open=true;sp.unread=0;sp.preview=null;}
  if(opt.typing&&!api.instant){sp.typing=true;renderSupport();await sleep((700+text.length*55)/SPEED);sp.typing=false;}
  sp.messages.push({who,text});if(!sp.open)sp.unread++;renderSupport();
 },
 async autotype(text){if(api.instant)return;const el=$('#composer textarea');if(!el)return;el.value='';el.focus();
  if(fx.reduced()){el.value=text;await sleep(900/SPEED);}else for(const ch of text){el.value+=ch;autosize(el);await sleep((70+Math.random()*110)/SPEED);}
  await sleep(500/SPEED);el.value='';autosize(el);},
 async fx(name,arg){
  if(api.instant)return;
  if(name==='hit')return fx.hit();
  if(name==='flicker')return fx.flicker();
  if(name==='whisper')return fx.whisper(arg);
  if(name==='subliminal')return fx.subliminal();
  if(name==='phantomTyping'){typingFor='bot';renderMessages();scrollDown();await sleep(arg/SPEED);typingFor=null;renderMessages();return;}
  if(name==='eraseTitle'){const el=document.querySelector(`[data-chat="${arg}"] .t`);if(el){el.parentElement.classList.add('erasing');while(el.textContent.length){el.textContent=el.textContent.slice(0,-1);await sleep(80/SPEED);}await sleep(300/SPEED);}const msgs=$('#msgs');if(msgs&&s.activeId===arg){msgs.classList.add('dissolve');await sleep(900/SPEED);msgs.classList.remove('dissolve');}return;}
  if(name==='flip'){s.flags.mirror=true;render();if(!fx.reduced())document.body.classList.add('flipping');await fx.glitch(500,true);document.body.classList.remove('flipping');await sleep(2600/SPEED);s.flags.mirror=false;return;}
  if(name==='rewrite'){const el=$('#composer textarea');if(!el)return;el.value=el.value||lastTyped;el.classList.add('rewriting');
   if(fx.reduced()){await sleep(600/SPEED);el.value=arg;}else{while(el.value.length){el.value=el.value.slice(0,-1);await sleep(45/SPEED);}for(const ch of arg){el.value+=ch;await sleep(55/SPEED);}}
   await sleep(600/SPEED);el.value='';el.classList.remove('rewriting');return;}
  if(name==='finale'){await fx.blackout(`“${arg}”`,{speak:arg});return;}
 }
};

async function speak(chatId,m,{p=2}={}){
 const c=chat(s,chatId);if(!c)return;
 const visible=!api.instant&&s.route==='chat'&&s.activeId===chatId&&!document.hidden&&!(s.stage&&p>0);
 if(!visible){const msg=addMsg(s,chatId,{...m,status:m.status||'done'});delete msg.slip;if(s.activeId!==chatId)c.unread=true;render();return;}
 await api.typing(chatId,500+Math.random()*700,m.role==='holder'?'visitor':'bot');
 const msg=addMsg(s,chatId,{role:'assistant',...m,status:'streaming',shown:''});
 const pace=m.model==='3.5 Flash'?.45:m.model==='3.5 Reasoning'?1.3:1;
 render();await stream(msg,msg.text,false,pace);
 if(msg.slip){await stream(msg,'\n\n'+msg.slip,true,pace);await sleep(1100/SPEED);await unstream(msg,('\n\n'+msg.slip).length);msg.edited=true;}
 delete msg.slip;delete msg.shown;msg.status=m.status||'done';msg.at=Date.now();render();
}
async function stream(msg,text,append=false,pace=1){
 if(!append)msg.shown='';
 const node=()=>document.querySelector(`[data-id="${msg.id}"] .content p`);
 if(fx.reduced()){msg.shown+=text;const el=node();if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>'));return;}
 let i=0;
 while(i<text.length){
  const n=1+Math.floor(Math.random()*3);msg.shown+=text.slice(i,i+n);i+=n;
  const el=node();if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>')+'<span class="caret"></span>');
  if(s.activeId&&chat(s,s.activeId)?.messages.includes(msg))scrollDown();
  const ch=text[i-1];await sleep(pace*(/[。！？\n]/.test(ch)?160:/[，、：]/.test(ch)?80:18+Math.random()*26)/SPEED);
 }
}
async function unstream(msg,n){for(let k=0;k<n;k++){msg.shown=msg.shown.slice(0,-1);const el=document.querySelector(`[data-id="${msg.id}"] .content p`);if(el)patchHTML(el,esc(stripInk(msg.shown)).replace(/\n/g,'<br>')+'<span class="caret"></span>');await sleep(28/SPEED);}}

// ---------------- rendering ----------------
function render(){
 const calm=s.ended||s.flags.safe||s.flags.flipped;
 document.body.classList.toggle('tainted',s.act>=4&&!calm);
 document.body.classList.toggle('flipped',!!s.flags.flipped);
 document.body.classList.toggle('follower',FOLLOWER);
 fx.setBaseTitle(s.ended?'Continuum 4 — 更像你':s.route==='chat'?'Continuum':'Continuum Intelligence');
 if(FOLLOWER&&(s.act<3||s.ended)){renderElsewhere();return;}
 if(s.route==='chat')renderChat();else renderSite();
 renderModal();renderSupport();renderCookie();renderDebug();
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
   if(!FOLLOWER&&s.act===4&&!s.flags.peeked&&!s.flags.safe&&ta.value.trim().length>=4){const v=ta.value;peekTimer=setTimeout(()=>{if(ta.value===v&&!s.flags.sending)s.flags.liveDraft=v.trim().slice(0,40);},2200);}
  });
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submitComposer();}});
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
  if(s.modal?.name==='recover'&&(s.modal.data.step||0)===2&&overlay.querySelector('input.autofill')!==autofill)autoFillLastLeft();}
}
function renderSupport(){
 let r=$('#support-root');if(!r){r=document.createElement('div');r.id='support-root';document.body.appendChild(r);}
 const body=r.querySelector('.sp-body'),atBottom=!body||body.scrollHeight-body.clientHeight-body.scrollTop<40;
 const h=FOLLOWER||s.flags.flipped||s.modal?.name==='ban'||(s.route==='chat'&&!s.support.open&&!s.support.preview&&!s.support.unread)?'':supportHTML(s);
 if(patchHTML(r,h)&&atBottom){const b=r.querySelector('.sp-body');if(b)b.scrollTop=b.scrollHeight;}
}
function renderCookie(){let r=$('#cookie-root');if(!r){r=document.createElement('div');r.id='cookie-root';document.body.appendChild(r);}const h=s.cookie||s.route==='chat'?'':s.ended?`<div class="cookie"><p>我们已经记住你了。</p><div><button class="btn small" data-act="cookie">好的</button></div></div>`:`<div class="cookie"><p>我们使用 Cookie 记住你，为你提供连续的体验。了解更多请阅读<a href="#privacy">隐私政策</a>。</p><div><button class="btn small ghost" data-act="cookie">接受</button><button class="btn small" data-act="cookie">全部接受</button></div></div>`;if(r.dataset.h!==h){r.innerHTML=h;r.dataset.h=h;}}
function renderDebug(){if(!DEBUG)return;let r=$('#debug-root');if(!r){r=document.createElement('div');r.id='debug-root';document.body.appendChild(r);}r.innerHTML=`<b>debug</b> ${FOLLOWER?'FOLLOWER · ':''}act ${s.act} · t ${s.t.toFixed(0)}s · act+${(s.t-s.actAt).toFixed(0)}s · ×${SPEED} · train ${s.training}${s.stage?' · stage '+s.stage:''}<br>${[0,1,2,3,4,5,6].map(a=>`<button data-jump="${a}">${a}</button>`).join('')} <button data-act="erase">reset</button><br><small>${BEATS.filter(b=>b.act===s.act).map(b=>`${b.id}:${s.beats[b.id]||'–'}`).join(' ')}</small>`;}

let toastTimer;
function toast(text,action){
 toastRoot.innerHTML=`<div class="toast">${esc(text)}${action?`<button data-act="${action.act}">${esc(action.label)}</button>`:''}</div>`;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastRoot.innerHTML='',4200);
}
async function autoFillLastLeft(){
 const inp=overlay.querySelector('input.autofill');if(!inp)return;
 await sleep(900);for(const ch of T.RECOVER_Q[2].fill){inp.value+=ch;await sleep(260);}
 inp.form?.querySelector('button')?.focus();
}

// ---------------- interactions ----------------
async function submitComposer(){
 const ta=$('#composer textarea');if(!ta)return;const text=ta.value.trim();if(!text)return;
 if(FOLLOWER){toast('消息无法发送：此账户已有一位持有人在线。');return;}
 for(let i=0;i<200&&(s.flags.sending||s.stage)&&!s.flags.flipped;i++)await sleep(100);
 const cs=composerState(s,chat(s,s.activeId));if(cs.blocked||(cs.disabled&&!s.flags.flipped))return;
 if(s.flags.flipped&&!s.flags.awaiting)return;
 if(s.flags.rewrite)s.flags.rewroteOnce=true;
 const keep=s.flags.flipped&&['warn','veiled'].includes(T.classifyReply(text));
 if(!keep){ta.value='';autosize(ta);}
 draftWatch?.sent();
 await onSend(s,text,api);
 if(s.flags.flipped){ta.value='';autosize(ta);}
 persist();
}

document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const kind=f.dataset.form,data=new FormData(f);
 if(kind==='send')return submitComposer();
 if(kind==='recover'){
  const ok=f.querySelector('.ok-mark');ok.hidden=false;f.querySelector('button').disabled=true;await sleep(1000);
  api.modal('conflict');return;
 }
 if(kind==='appeal'){s.modal.data.stage='wait';renderModal();await sleep(2600);s.modal.data.stage='result';renderModal();return;}
 if(kind==='support'){
  const t=String(data.get('t')||'').trim();if(!t)return;f.reset();
  s.support.messages.push({who:'me',text:t});renderSupport();
  if(busy()&&s.beats['f-support']==='running')return;
  s.support.typing=true;renderSupport();await sleep(1400);s.support.typing=false;
  const mira=s.act>=2&&!s.ended;
  s.support.messages.push({who:mira?'Mira':'Continuum 助手',text:mira?pick(T.MIRA_POLICY):respond(t,{mode:'normal'}).text.replace(/\*\*/g,'').replace(/```[\s\S]*?```/g,'')});
  renderSupport();
 }
});
document.addEventListener('input',e=>{const r=e.target.closest('[data-pref="volume"]');if(r){s.settings.volume=+r.value;fx.setPrefs(s.settings);persist();}});

// The system "helps" with the recovery: it answers the first question for you.
async function recoverStep(step){
 api.modal('recover',{step});const q=T.RECOVER_Q[step];
 if(q.auto!=null){await sleep(1400);if(s.modal?.name!=='recover'||s.modal.data.step!==step||s.modal.data.pick!=null)return;s.modal.data.pick=q.auto;s.modal.data.auto=true;renderModal();await sleep(1500);if(s.modal?.name==='recover'&&s.modal.data.step===step)recoverStep(step+1);}
}

document.addEventListener('click',async e=>{
 fx.unlockAudio();
 const chip=e.target.closest('[data-chip]');if(chip){const ta=$('#composer textarea');ta.value=chip.dataset.chip;submitComposer();return;}
 const hist=e.target.closest('[data-chat]');if(hist){openChat(hist.dataset.chat);closeSideMobile();return;}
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
  case 'close':if(!['ban','exited'].includes(s.modal?.name)){s.modal=null;renderModal();}break;
  case 'close-ban':break;
  case 'restart':if(confirm('重新开始？当前进度会被清除。'))resetExperience();break;
  case 'erase':if(confirm('清除全部数据？包括所有进度和记录。'))resetExperience(true);break;
  case 'exit':s.paused=true;fx.stopAudio();fx.restoreTitle();api.modal('exited',{persist:true});persist();break;
  case 'resume':s.paused=false;s.modal=null;render();persist();break;
  case 'take-tab':tabs.take();break;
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
  case 'login-linked':case 'recover':recoverStep(0);break;
  case 'recover-pick':{const st=s.modal.data.step,q=T.RECOVER_Q[st];if(s.modal.data.pick!=null)break;
   s.modal.data.pick=q.auto??+a.dataset.k;s.modal.data.auto=q.auto!=null;if(st===1)s.user.device=q.opts[+a.dataset.k];renderModal();await sleep(1200);if(s.modal?.name==='recover'&&s.modal.data.step===st)recoverStep(st+1);break;}
  case 'conflict':s.flags.released=a.dataset.keep!=='1';api.modal('welcome');await sleep(2200);becomeLinAn(s,api);persist();break;
  case 'notme':api.modal('notme');break;
  case 'notme-again':api.modal('notme',{again:true});break;
  case 'appeal':s.modal.data.stage='appeal';renderModal();break;
  case 'ban-back':afterAppeal(s,api);persist();break;
  case 'support':s.support.open=true;s.support.unread=0;s.support.preview=null;s.flags.supportPinned=true;renderSupport();break;
  case 'support-close':s.support.open=false;s.flags.supportPinned=false;renderSupport();break;
  case 'copy':copyMsg(a.dataset.id);break;
  case 'regen':regen(a.dataset.id);break;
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
});

// Every "log in / sign up / upgrade" entry point, from any page, at any moment, goes through here.
const ACCOUNT_FLOW=['quota','plus','signup','checking','linked','notme','recover','conflict','welcome'];
function wantAccount(kind,plan){
 if(s.ended){toast('注册暂时不可用。这台设备已经有一位持有人了。');if(s.modal&&s.modal.name!=='ban'){s.modal=null;renderModal();}return;}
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
 if(s.flags.flipped)return;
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
 if(s.act>=4&&!s.ended&&!s.flags.safe){setTimeout(()=>{s.memories.splice(i,0,item+'（已恢复）');renderModal();toast('记忆已恢复。');},1500);}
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
let lastAmb=performance.now();
function ambient(){
 const now=performance.now(),dt=now-lastAmb;lastAmb=now;
 const late=s.act===4&&!s.flags.safe&&s.t-s.actAt>90;
 document.body.style.setProperty('--dark',(s.ended||s.flags.flipped||s.flags.safe?0:late?.22:s.act===5?.28:0).toFixed(2));
 if(s.route==='chat'&&!document.hidden&&s.activeId&&!FOLLOWER){
  const r=(s.read[s.activeId]||={ms:0,last:false});r.ms+=dt*SPEED;
  const box=$('#msgs'),lastEl=box?.querySelector('.list > .msg:last-of-type:not(.typing-row)');
  if(lastEl&&!r.last){const a=box.getBoundingClientRect(),b=lastEl.getBoundingClientRect();if(b.top<a.bottom-20&&b.bottom>a.top)r.last=true;}
 }
 for(const el of document.querySelectorAll('[data-grow]')){const from=+el.dataset.from,to=+el.dataset.grow,at=+el.dataset.at||Date.now();const v=Math.min(to,Math.floor(from+(Date.now()-at)/1000*1.1*SPEED));if(el.textContent!==String(v))el.textContent=v;}
 if(s.route==='chat'&&s.act===4){const ta=$('#composer textarea');const ph=placeholderFor(s);if(ta&&ta.placeholder!==ph&&composerState(s,chat(s,s.activeId)).placeholder)ta.placeholder=ph;}
}

// ---------------- routing, tabs, clock ----------------
function route(){
 const r=(location.hash||'#home').slice(1)||'home';
 if(r!==s.route){s.route=r;if(!s.stats.pages.includes(r.split('/')[0]))s.stats.pages.push(r.split('/')[0]);}
 if(!FOLLOWER&&r==='chat'&&s.act===0){setAct(s,1);s.support.preview=null;}
 if(r==='chat'&&s.ended&&!s.flags.epiToast&&s.chats.length){s.flags.epiToast=true;setTimeout(()=>toast('检测到此设备的历史会话。这是预期行为。'),900);}
 modelOpen=false;render();if(r!=='chat')scrollTo(0,0);
}
addEventListener('hashchange',route);

let peerTypingTimer=null,banTimer=null;
const tabs=initTabs({
 onRole(role){
  FOLLOWER=role==='follower';
  const r=s.route;s=load(store);if(FOLLOWER)s.route=r;fx.setPrefs(s.settings);
  if(FOLLOWER){s.flags.mirror=s.act>=3&&!s.ended;}else{s.flags.mirror=false;}
  shellFor=null;render();
 },
 onPeer(){if(!FOLLOWER&&s.route==='chat'){const side=$('#side');if(side){s.__peers=tabs.peers()>0;patchHTML(side,sidebar(s));}}},
 onMessage(m){
  if(m.type==='state'&&FOLLOWER){const r=s.route;s=load(store);s.route=r;s.flags.mirror=s.act>=3&&!s.ended;render();}
  // the holder is typing: the watcher sees it from the other side
  if(m.type==='typing'&&FOLLOWER&&s.route==='chat'){typingFor='bot';renderMessages();clearTimeout(peerTypingTimer);peerTypingTimer=setTimeout(()=>{typingFor=null;renderMessages();},1800);}
  // the watcher is typing: "two people are using this account" becomes true
  if(m.type==='typing2'&&!FOLLOWER&&s.act>=3&&!s.ended){
   s.__peerTyping=true;render();clearTimeout(peerTypingTimer);peerTypingTimer=setTimeout(()=>{s.__peerTyping=false;render();},2500);
   if(s.act===4&&!s.flags.twoConfirmed){s.flags.twoConfirmed=true;clearTimeout(banTimer);banTimer=setTimeout(()=>{s.flags.banNow=true;},5000/SPEED);}
  }
 }
});

initSignals(()=>s,{
 onHide(st){if(FOLLOWER)return;if(st.act>=4&&!st.ended&&!st.flags.safe&&!st.flags.flipped){fx.awayTitles(['回来',st.user.name?st.user.name+'？':'你去哪了？','(1) Continuum']);fx.favicon(true);}else if(st.act===1)fx.awayTitles(['(1) Continuum']);},
 onReturn(){fx.restoreTitle();persist();}
});

let last=performance.now(),lastBroadcast=0;
setInterval(()=>{
 if(resetting)return;
 const now=performance.now(),dt=(now-last)/1000;last=now;
 ambient();
 if(FOLLOWER||document.hidden||(s.ended&&!DEBUG)){if(DEBUG)renderDebug();return;}
 tick(s,Math.min(dt,1)*SPEED,api,{idle:idleSeconds()*SPEED});
 if(now-lastBroadcast>2000&&tabs.peers()){lastBroadcast=now;persist();tabs.post({type:'state'});}
 if(DEBUG)renderDebug();
},250);
setInterval(persist,2000);
addEventListener('pagehide',persist);

// ---------------- boot ----------------
(async()=>{
 fx.setPrefs(s.settings);document.body.classList.toggle('reduce',!!s.settings?.reduce);
 await settle(s,api);
 if(s.modal&&!s.modal.persist)s.modal=null;
 if(s.act===2&&s.account==='guest'&&!s.modal)s.modal={name:'quota',data:{}};
 s.flags.sending=false;
 if(!(location.hash||'').slice(1))history.replaceState(null,'','#'+(s.act>=1&&!s.ended?'chat':'home'));
 fx.favicon(s.act>=4&&!s.ended);
 // a message for the people who open the console
 console.log('%c如果你在看这里，说明你也在找出口。','color:#7a1f1f;font-size:13px');
 route();
})();
