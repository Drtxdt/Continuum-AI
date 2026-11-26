import { load, save, wipe, createState, chat, ensureChat, addMsg, QUOTA } from './core/state.mjs';
import { esc, md, pick, hhmm } from './core/util.mjs';
import { sitePage } from './site/pages.mjs';
import { placeholderFor, sidebar, topbar, modelMenu, emptyState, messageHTML, typingRow, composerState, modalHTML, supportHTML } from './chat/view.mjs';
import { respond } from './chat/responder.mjs';
import { tick, onSend, settle, jump, becomeLinAn, afterAppeal, startAccount, setAct, IDS, BEATS, busy } from './story/director.mjs';
import * as T from './story/script.mjs';
import * as fx from './story/fx.mjs';
import { initSignals, watchDrafts, snapshot, idleSeconds } from './story/signals.mjs';

const qs=new URLSearchParams(location.search);
const DEBUG=qs.has('debug'),SPEED=Math.max(.25,Math.min(20,Number(qs.get('speed'))||1));
const store=(()=>{try{localStorage.setItem('__c','1');localStorage.removeItem('__c');return localStorage;}catch{return null;}})();
let s=load(store);
const $=sel=>document.querySelector(sel);
const app=$('#app'),overlay=$('#overlay-root'),toastRoot=$('#toast-root');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let shellFor=null,draftWatch=null,lastSite='',typingFor=null,modelOpen=false;

// ---------------- the api the director uses ----------------
const api={
 instant:false,
 wait:ms=>api.instant?Promise.resolve():sleep(ms/SPEED),
 save:()=>save(store,s),
 render:()=>render(),
 go(route){if(s.route!==route){s.route=route;if(location.hash!=='#'+route)history.replaceState(null,'','#'+route);shellFor=null;}render();},
 open(id){if(!chat(s,id))return;s.activeId=id;const c=chat(s,id);c.unread=false;render();},
 modal(name,data={}){s.modal={name,data,persist:!!data.persist};renderModal();},
 toast,
 signals:snapshot,
 async say(chatId,m){
  const c=chat(s,chatId);if(!c)return;
  const visible=!api.instant&&s.route==='chat'&&s.activeId===chatId&&!document.hidden;
  if(!visible){const msg=addMsg(s,chatId,{...m,status:m.status||'done'});if(msg.slip){delete msg.slip;}if(s.activeId!==chatId)c.unread=true;render();return;}
  await api.typing(chatId,500+Math.random()*700,m.role==='holder'?'visitor':'bot');
  const msg=addMsg(s,chatId,{role:'assistant',...m,status:'streaming',shown:''});
  render();await stream(msg,msg.text);
  if(msg.slip){await stream(msg,'\n\n'+msg.slip,true);await sleep(1100/SPEED);await unstream(msg,('\n\n'+msg.slip).length);msg.edited=true;}
  delete msg.slip;delete msg.shown;msg.status=m.status||'done';render();
 },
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
 async autotype(text){if(api.instant)return;const el=$('#composer textarea');if(!el)return;el.value='';el.focus();for(const ch of text){el.value+=ch;autosize(el);await sleep((70+Math.random()*110)/SPEED);}await sleep(500/SPEED);el.value='';autosize(el);},
 async fx(name,arg){
  if(api.instant)return;
  if(name==='hit')return fx.hit();
  if(name==='flicker')return fx.flicker();
  if(name==='whisper')return fx.whisper(arg);
  if(name==='subliminal')return fx.subliminal();
  if(name==='phantomTyping'){typingFor='bot';renderMessages();scrollDown();await sleep(arg/SPEED);typingFor=null;renderMessages();return;}
  if(name==='eraseTitle'){const el=document.querySelector(`[data-chat="${arg}"] .t`);if(el){el.parentElement.classList.add('erasing');while(el.textContent.length){el.textContent=el.textContent.slice(0,-1);await sleep(80/SPEED);}await sleep(300/SPEED);}const msgs=$('#msgs');if(msgs&&s.activeId===arg){msgs.classList.add('dissolve');await sleep(900/SPEED);msgs.classList.remove('dissolve');}return;}
  if(name==='flip'){fx.thump(1.2);fx.setDrone(.9);document.body.classList.add('flipping');await fx.glitch(1400,true);document.body.classList.remove('flipping');return;}
  if(name==='rewrite'){const el=$('#composer textarea');if(!el)return;const typed=el.value||lastTyped;el.value=typed;el.classList.add('rewriting');while(el.value.length){el.value=el.value.slice(0,-1);await sleep(45/SPEED);}for(const ch of arg){el.value+=ch;await sleep(55/SPEED);}await sleep(600/SPEED);el.value='';el.classList.remove('rewriting');return;}
  if(name==='finale'){await fx.blackout([`“${arg}”`,'这是你对我说的第一句话。','现在它是我的了。'],{speak:arg});await sleep(400/SPEED);const el=document.createElement('div');el.className='fx black';el.innerHTML=`<div class="black-text"><p class="release">${T.RELEASED}</p></div>`;document.body.appendChild(el);await sleep(3200/SPEED);el.classList.add('out');await sleep(1400/SPEED);el.remove();return;}
 }
};
let lastTyped='',peekTimer=null;

async function stream(msg,text,append=false){
 if(!append)msg.shown='';
 const node=()=>document.querySelector(`[data-id="${msg.id}"] .content p`);
 let i=0;
 while(i<text.length){
  const n=1+Math.floor(Math.random()*3);msg.shown+=text.slice(i,i+n);i+=n;
  const el=node();if(el)el.innerHTML=esc(msg.shown).replace(/\n/g,'<br>')+'<span class="caret"></span>';
  scrollDown();
  const ch=text[i-1];await sleep((/[。！？\n]/.test(ch)?160:/[，、：]/.test(ch)?80:18+Math.random()*26)/SPEED);
 }
}
async function unstream(msg,n){for(let k=0;k<n;k++){msg.shown=msg.shown.slice(0,-1);const el=document.querySelector(`[data-id="${msg.id}"] .content p`);if(el)el.innerHTML=esc(msg.shown).replace(/\n/g,'<br>')+'<span class="caret"></span>';await sleep(28/SPEED);}}

// ---------------- rendering ----------------
function render(){
 document.body.classList.toggle('tainted',s.act>=4&&!s.ended);
 document.body.classList.toggle('act5',s.act===5);
 document.body.classList.toggle('flipped',!!s.flags.flipped);
 fx.setBaseTitle(s.ended?'Continuum 4 — 更像你':s.route==='chat'?'Continuum':'Continuum Intelligence');
 if(s.route==='chat')renderChat();else renderSite();
 renderModal();renderSupport();renderCookie();renderDebug();
}
function renderSite(){
 shellFor=null;const html=sitePage(s);
 if(html!==lastSite){const scroll=app.dataset.route===s.route?scrollY:0;app.innerHTML=html;lastSite=html;app.dataset.route=s.route;scrollTo(0,scroll);}
}
function renderChat(){
 lastSite='';
 if(shellFor!=='chat'){
  app.dataset.route='chat';
  app.innerHTML=`<div class="chat-app"><aside id="side"></aside><section class="main"><header id="top"></header><div id="banner"></div><div id="msgs"></div><div id="composer"><form data-form="send"><textarea rows="1" name="t" placeholder="给 Continuum 发消息"></textarea><div class="comp-row"><span class="tools"><button type="button" class="icon-btn" data-act="attach" title="附件">${'<svg class="icon" viewBox="0 0 24 24"><path d="M15 7l-6 6a2 2 0 0 0 3 3l7-7a4 4 0 0 0-6-6l-7 7a6 6 0 0 0 9 9l5-5"/></svg>'}</button><button type="button" class="icon-btn" data-act="voice" title="语音">${'<svg class="icon" viewBox="0 0 24 24"><path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'}</button></span><button class="send" title="发送"><svg class="icon" viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div></form><div class="blocked" hidden></div><p class="note"></p></div></section></div>`;
  shellFor='chat';
  const ta=$('#composer textarea');draftWatch=watchDrafts(ta,()=>s);
  ta.addEventListener('input',()=>{
   if(s.flags.rewrite){const target=s.user.first||'好的。';const n=Math.min(target.length,ta.value.length);ta.value=target.slice(0,n);}
   lastTyped=ta.value;autosize(ta);
   clearTimeout(peekTimer);
   if(s.act===4&&!s.flags.peeked&&ta.value.trim().length>=4){const v=ta.value;peekTimer=setTimeout(()=>{if(ta.value===v&&!s.flags.sending)s.flags.liveDraft=v.trim().slice(0,40);},2200);}
  });
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submitComposer();}});
 }
 const side=$('#side'),sh=sidebar(s);if(side.dataset.h!==sh){side.innerHTML=sh;side.dataset.h=sh;}
 const top=$('#top'),th=topbar(s)+(modelOpen?modelMenu(s):'');if(top.dataset.h!==th){top.innerHTML=th;top.dataset.h=th;}
 const banner=$('#banner');const bh=s.flags.flipped?`<div class="sysprompt">${esc(T.SYSTEM_PROMPT)}</div>`:s.flags.upsell&&!s.ended?`<div class="upsell">${'<svg class="icon" viewBox="0 0 24 24"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3"/></svg>'}<span>${T.UPSELL}</span><a href="#pricing" class="btn small">升级</a></div>`:'';if(banner.dataset.h!==bh){banner.innerHTML=bh;banner.dataset.h=bh;}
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
 let prev=null,added=false;
 for(const m of c.messages){
  let el=list.querySelector(`[data-id="${CSS.escape(m.id)}"]`);
  const key=m.status+'|'+(m.status==='streaming'?'':m.text)+'|'+(m.altIndex??'')+'|'+(m.alts?.length||0)+'|'+s.flags.mirror+'|'+(c.messages.filter(x=>x.role==='assistant').at(-1)?.id===m.id)+'|'+!!m.edited;
  if(!el){el=html(messageHTML(m,s,c));el.dataset.k=key;el.classList.add('enter');added=true;}
  else if(el.dataset.k!==key&&m.status!=='streaming'){const n=html(messageHTML(m,s,c));n.dataset.k=key;el.replaceWith(n);el=n;}
  if(prev?prev.nextSibling!==el:list.firstChild!==el)prev?prev.after(el):list.prepend(el);
  prev=el;
 }
 const t=list.querySelector('[data-id="__typing"]');
 if(typingFor&&!t){list.appendChild(html(typingRow(typingFor)));added=true;}else if(!typingFor&&t)t.remove();else if(t)list.appendChild(t);
 if(added)scrollDown();
}
const html=str=>{const d=document.createElement('div');d.innerHTML=str.trim();return d.firstChild;};
function scrollDown(){const b=$('#msgs');if(b)b.scrollTop=b.scrollHeight;}
function autosize(el){el.style.height='auto';el.style.height=Math.min(200,el.scrollHeight)+'px';}
function renderModal(){
 const h=s.modal?modalHTML(s,s.modal):'';
 if(overlay.dataset.h!==h){overlay.innerHTML=h;overlay.dataset.h=h;const inp=overlay.querySelector('input:not([readonly]),textarea');inp?.focus();
  if(s.modal?.name==='recover'&&(s.modal.data.step||0)===2)autoFillLastLeft();}
}
function renderSupport(){let r=$('#support-root');if(!r){r=document.createElement('div');r.id='support-root';document.body.appendChild(r);}const h=s.flags.flipped||s.modal?.name==='ban'||(s.route==='chat'&&!s.support.open&&!s.support.preview&&!s.support.unread)?'':supportHTML(s);if(r.dataset.h!==h){r.innerHTML=h;r.dataset.h=h;const b=r.querySelector('.sp-body');if(b)b.scrollTop=b.scrollHeight;}}
function renderCookie(){let r=$('#cookie-root');if(!r){r=document.createElement('div');r.id='cookie-root';document.body.appendChild(r);}const h=s.cookie||s.route==='chat'?'':s.ended?`<div class="cookie"><p>我们已经记住你了。</p><div><button class="btn small" data-act="cookie">好的</button></div></div>`:`<div class="cookie"><p>我们使用 Cookie 记住你，为你提供连续的体验。了解更多请阅读<a href="#privacy">隐私政策</a>。</p><div><button class="btn small ghost" data-act="cookie">接受</button><button class="btn small" data-act="cookie">全部接受</button></div></div>`;if(r.dataset.h!==h){r.innerHTML=h;r.dataset.h=h;}}
function renderDebug(){if(!DEBUG)return;let r=$('#debug-root');if(!r){r=document.createElement('div');r.id='debug-root';document.body.appendChild(r);}r.innerHTML=`<b>debug</b> act ${s.act} · t ${s.t.toFixed(0)}s · act+${(s.t-s.actAt).toFixed(0)}s · ×${SPEED} · train ${s.training}<br>${[0,1,2,3,4,5,6].map(a=>`<button data-jump="${a}">${a}</button>`).join('')} <button data-act="reset">reset</button><br><small>${BEATS.filter(b=>b.act===s.act).map(b=>`${b.id}:${s.beats[b.id]||'–'}`).join(' ')}</small>`;}

let toastTimer;
function toast(text,action){
 toastRoot.innerHTML=`<div class="toast">${esc(text)}${action?`<button data-act="${action.act}">${esc(action.label)}</button>`:''}</div>`;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastRoot.innerHTML='',4200);
}

async function autoFillLastLeft(){
 const inp=overlay.querySelector('input.autofill');if(!inp)return;
 await sleep(900);for(const ch of '14:33'){inp.value+=ch;await sleep(260);}
 inp.form?.querySelector('button')?.focus();
}

// ---------------- interactions ----------------
async function submitComposer(){
 const ta=$('#composer textarea');if(!ta)return;const text=ta.value.trim();if(!text)return;
 for(let i=0;i<200&&s.flags.sending&&!s.flags.flipped;i++)await sleep(100);
 const cs=composerState(s,chat(s,s.activeId));if(cs.blocked||(cs.disabled&&!s.flags.flipped))return;
 if(s.flags.flipped&&!s.flags.awaiting)return;
 if(s.flags.rewrite)s.flags.rewroteOnce=true;
 if(s.flags.flipped&&T.DANGER.test(text)){/* keep text visible; director rewrites it in place */}else{ta.value='';autosize(ta);}
 draftWatch?.sent();
 await onSend(s,text,api);
 if(s.flags.flipped){ta.value='';autosize(ta);}
 save(store,s);
}

document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
 const kind=f.dataset.form,data=new FormData(f);
 if(kind==='send')return submitComposer();
 if(kind==='signup'){api.modal('checking');await sleep(1600);api.modal('linked');return;}
 if(kind==='recover'){
  const step=s.modal.data.step||0,a=String(data.get('a')||'').trim()||(step===2?'14:33':'');if(!a)return;
  if(step===0)s.user.street=a.slice(0,20);if(step===1)s.user.alone=a.slice(0,20);
  const ok=f.querySelector('.ok-mark');ok.hidden=false;f.querySelector('button').disabled=true;await sleep(1000);
  if(step<2)api.modal('recover',{step:step+1});else{api.modal('welcome');await sleep(2200);becomeLinAn(s,api);save(store,s);}
  return;
 }
 if(kind==='appeal'){s.modal.data.stage='wait';renderModal();await sleep(2600);s.modal.data.stage='result';renderModal();return;}
 if(kind==='support'){
  const t=String(data.get('t')||'').trim();if(!t)return;f.reset();
  s.support.messages.push({who:'me',text:t});renderSupport();
  if(busy()&&s.beats['f-support']==='running')return;
  s.support.typing=true;renderSupport();await sleep(1400);s.support.typing=false;
  const mira=s.act>=2&&!s.ended;
  s.support.messages.push({who:mira?'Mira':'Continuum 助手',text:mira?pick(T.MIRA_POLICY):respond(t,{mode:'normal'}).text.replace(/\*\*/g,'')});
  renderSupport();
 }
});

document.addEventListener('click',async e=>{
 fx.unlockAudio();syncDrone();
 const chip=e.target.closest('[data-chip]');if(chip){const ta=$('#composer textarea');ta.value=chip.dataset.chip;submitComposer();return;}
 const hist=e.target.closest('[data-chat]');if(hist){openChat(hist.dataset.chat);closeSideMobile();return;}
 const tab=e.target.closest('[data-tab]');if(tab){s.modal.data.tab=tab.dataset.tab;renderModal();return;}
 const jb=e.target.closest('[data-jump]');if(jb){await jump(s,+jb.dataset.jump,api);save(store,s);render();return;}
 const mdl=e.target.closest('[data-model]');if(mdl){if(!mdl.disabled)s.flags.model=mdl.dataset.model;modelOpen=false;render();return;}
 const a=e.target.closest('[data-act]');
 if(modelOpen&&!e.target.closest('.model-pick')){modelOpen=false;render();}
 if(!a)return;
 const act=a.dataset.act;
 switch(act){
  case 'cookie':s.cookie=true;renderCookie();break;
  case 'about':api.modal('about');break;
  case 'close':if(s.modal?.name!=='ban'){s.modal=null;renderModal();}break;
  case 'close-ban':break;
  case 'reset':if(confirm('重置全部进度？')){wipe(store);s=createState();stopAll();location.hash='#home';location.reload();}break;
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
  case 'login-linked':api.modal('recover',{step:0});break;
  case 'recover':api.modal('recover',{step:0});break;
  case 'notme':api.modal('notme');break;
  case 'notme-again':api.modal('notme',{again:true});break;
  case 'appeal':s.modal.data.stage='appeal';renderModal();break;
  case 'ban-back':afterAppeal(s,api);save(store,s);break;
  case 'support':s.support.open=true;s.support.unread=0;s.support.preview=null;renderSupport();break;
  case 'support-close':s.support.open=false;renderSupport();break;
  case 'copy':copyMsg(a.dataset.id);break;
  case 'regen':regen(a.dataset.id);break;
  case 'alt-prev':case 'alt-next':pageAlt(a.dataset.id,act==='alt-next'?1:-1);break;
  case 'like':case 'dislike':toast('感谢你的反馈。'+(s.act>=4&&!s.ended?'我们会学习这一点。':''));break;
  case 'attach':toast('访客模式暂不支持上传文件。');break;
  case 'voice':toast(s.act>=4&&!s.ended?'不需要麦克风。我听得见。':'语音模式即将推出。');break;
  case 'retry':toast(s.flags.flipped?'消息无法发送。':'消息无法发送给该用户。');break;
  case 'forget':forget(+a.dataset.i);break;
  case 'export':exportData();break;
  case 'wipe-chats':wipeChats();break;
  case 'train-toggle':if(s.act>=4&&!s.ended)toast('此设置已由系统管理。');else{a.classList.toggle('on');}break;
 }
});

// Every "log in / sign up / upgrade" entry point, from any page, at any moment, goes through here.
const ACCOUNT_FLOW=['quota','plus','signup','checking','linked','notme','recover','welcome'];
function wantAccount(kind,plan){
 if(s.ended){toast('注册暂时不可用。这台设备已经有一位持有人了。');if(s.modal&&s.modal.name!=='ban'){s.modal=null;renderModal();}return;}
 if(s.act>=4){
  if(kind==='plan'){toast('已为你选择。');return;}
  toast(s.account==='banned'?'这个账户已经有人在用了。':'你已经登录了。一直都是。');return;
 }
 if(s.account==='linan'){
  if(kind!=='plan'){api.go('chat');return;}
  toast(plan==='Plus'?'你已经是 Plus 用户。':plan==='Pro'?'升级需要账户持有人确认。持有人：林安。':'降级后，林安的记忆仍会保留。');return;
 }
 if(kind==='plan'&&plan==='Free'){toast('你正在使用 Free 方案。');return;}
 if(s.modal&&ACCOUNT_FLOW.includes(s.modal.name)&&s.modal.name!=='quota'&&s.modal.name!=='plus'){api.go('chat');return;}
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
async function copyMsg(id){
 const m=chat(s,s.activeId)?.messages.find(m=>m.id===id);if(!m)return;
 const text=s.act>=4&&!s.ended?T.COPY_TEXT:m.text;
 try{await navigator.clipboard.writeText(text);}catch{const t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch{}t.remove();}
 s.stats.copies++;toast('已复制');
}
async function regen(id){
 const c=chat(s,s.activeId),m=c?.messages.find(m=>m.id===id);if(!m||s.flags.sending)return;
 const q=[...c.messages.slice(0,c.messages.indexOf(m))].reverse().find(x=>x.role==='user')?.text||'';
 m.alts||=[m.text];s.stats.regen++;
 let next;
 if(s.act>=4&&!s.ended&&m.alts.length>=2)next=T.REGEN_LINAN;
 else{let tries=0;do{next=respond(q,{mode:s.act>=4&&!s.ended?'tainted':'normal',name:s.user.name}).text;}while(m.alts.includes(next)&&++tries<6);if(m.alts.includes(next))next=next+'\n\n（换一种说法：如果你愿意多告诉我一点背景，我能回答得更好。）';}
 m.alts.push(next);m.altIndex=m.alts.length-1;m.text=next;render();save(store,s);
}
function pageAlt(id,d){const m=chat(s,s.activeId)?.messages.find(m=>m.id===id);if(!m?.alts)return;m.altIndex=Math.max(0,Math.min(m.alts.length-1,(m.altIndex??m.alts.length-1)+d));m.text=m.alts[m.altIndex];render();}
function forget(i){
 const item=s.memories[i];s.memories.splice(i,1);renderModal();
 if(s.act>=4&&!s.ended){setTimeout(()=>{s.memories.splice(i,0,item+'（已恢复）');renderModal();toast('记忆已恢复。');},1500);}
 else toast('已删除。');
}
function exportData(){
 const swap=s.act>=4&&!s.ended;
 const lines=[`Continuum 数据导出 · ${new Date().toLocaleString()}`,`账户：${s.account==='guest'?'访客':'林安'}${swap?'（持有人：'+(s.user.name||'当前访客')+'）':''}`,''];
 for(const c of s.chats){lines.push(`=== ${c.title} ===`);for(const m of c.messages){const role=swap?(m.role==='user'?'assistant':m.role==='assistant'?'user':m.role):m.role;lines.push(`[${role}] ${m.text}`);}lines.push('');}
 if(swap)lines.push('[assistant] '+T.AUTO_LINE);
 const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='continuum-export.txt';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 s.stats.exports++;toast('导出已开始');
}
function wipeChats(){
 if(s.act>=4&&!s.ended){toast('无法删除：会话回收已启用。');return;}
 if(!confirm('删除所有对话？'))return;
 s.chats=s.chats.filter(c=>c.owner!=='me');s.activeId=null;s.modal=null;render();toast('已删除。');
}
function syncDrone(){if(!fx.audioReady())return;fx.setDrone(s.ended?0:s.flags.flipped?.85:s.act===5?.55:s.act===4?.32:0);}
function stopAll(){fx.stopAudio();fx.restoreTitle();}

// ---------------- routing & clock ----------------
function route(){
 const r=(location.hash||'#home').slice(1)||'home';
 if(r!==s.route){s.route=r;if(!s.stats.pages.includes(r.split('/')[0]))s.stats.pages.push(r.split('/')[0]);}
 if(r==='chat'&&s.act===0){setAct(s,1);s.support.preview=null;}
 if(r==='chat'&&s.ended&&!s.flags.epiToast&&s.chats.length){s.flags.epiToast=true;setTimeout(()=>toast('检测到此设备的历史会话。这是预期行为。'),900);}
 modelOpen=false;render();if(r!=='chat')scrollTo(0,0);
}
addEventListener('hashchange',route);

initSignals(()=>s,{
 onHide(st){if(st.act>=4&&!st.ended){fx.awayTitles(['回来',st.user.name?st.user.name+'？':'你去哪了？','我还在这里','(1) Continuum']);fx.favicon(true);}else if(st.act===1)fx.awayTitles(['(1) Continuum']);},
 onReturn(){fx.restoreTitle();save(store,s);}
});

let last=performance.now();
setInterval(()=>{
 const now=performance.now(),dt=(now-last)/1000;last=now;
 if(document.hidden||s.ended&&!DEBUG)return;
 const p=tick(s,Math.min(dt,1)*SPEED,api,{idle:idleSeconds()*SPEED});
 if(p)p.then(syncDrone);
 if(DEBUG)renderDebug();
 ambient();
},250);
function ambient(){
 const dark=s.ended?0:s.flags.flipped?1:s.act===5?.8:s.act===4?Math.max(.15,Math.min(.7,(s.training-97.5)/3)):0;
 document.body.style.setProperty('--dark',dark.toFixed(2));
 if(s.route==='chat'&&s.act===4){const ta=$('#composer textarea');const ph=placeholderFor(s);if(ta&&ta.placeholder!==ph&&composerState(s,chat(s,s.activeId)).placeholder)ta.placeholder=ph;}
}
setInterval(()=>save(store,s),2000);
addEventListener('beforeunload',e=>{save(store,s);if(s.act>=4&&s.act<6&&!s.ended){e.preventDefault();e.returnValue='';}});
addEventListener('pagehide',()=>save(store,s));

// ---------------- boot ----------------
(async()=>{
 await settle(s,api);
 if(s.modal&&!s.modal.persist)s.modal=null;
 if(s.act===2&&s.account==='guest'&&!s.modal)s.modal={name:'quota',data:{}};
 s.flags.sending=false;
 const startHash=(location.hash||'').slice(1);
 if(!startHash){history.replaceState(null,'','#'+(s.act>=1&&!s.ended?'chat':'home'));}
 fx.favicon(s.act>=4&&!s.ended);
 route();
})();
