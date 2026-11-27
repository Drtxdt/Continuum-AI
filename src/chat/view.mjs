import { esc, md, dayPart, ink, stripInk } from '../core/util.mjs';
import { endingInfo, POLICY_73 } from '../core/ending.mjs';
import { QUOTA } from '../core/state.mjs';
import { logoSvg, icon } from '../assets/brand.mjs';
import * as T from '../story/script.mjs';

const GROUPS=['置顶','今天','昨天','过去 7 天','过去 30 天','历史账号'];
export function sidebar(s){
 const items=s.chats.filter(c=>c.messages.length||c.id===s.activeId||c.owner==='ghost');
 const groups=GROUPS.map(g=>[g,items.filter(c=>(c.pinned?'置顶':c.group||'今天')===g)]).filter(([,l])=>l.length);
 const ai=accountInfo(s),acct=[ai.av,ai.name,ai.sub];
 return `<div class="side-top">${s.flags.flipped||s.ended?'':`<a class="brand small" href="#home">${logoSvg(22)}<span>continuum<span class="dot">.</span></span></a>`}<button class="icon-btn side-close" data-act="side">${icon('panel')}</button></div>
 ${s.flags.flipped||s.ended?'':`<button class="new-chat" data-act="new">${icon('edit')}新对话</button>`}
 <div class="history">${groups.length?groups.map(([g,l])=>`<div class="group" data-key="${g}"><div class="group-label">${g}</div>${l.map(c=>`<button class="hist ${c.id===s.activeId?'active':''} ${c.owner}" data-chat="${c.id}">${c.pinned?icon('pin'):''}<span class="t">${esc(c.title)}</span>${c.unread?'<i class="unread"></i>':''}</button>`).join('')}</div>`).join(''):`<p class="empty-hist">暂无历史记录</p>`}</div>
 ${s.__peers&&s.act>=3&&!s.ended&&!s.flags.flipped?`<div class="peer-note"><i></i>${s.__peerTyping?'另一位持有人正在输入…':'另一位持有人在线'}</div>`:''}<div class="side-foot">${s.flags.flipped?'':`<button class="acct" data-act="account"><span class="av ${ai.key}">${acct[0]}</span><span><b>${acct[1]}</b><small>${acct[2]}</small></span></button><button class="icon-btn" data-act="settings" title="设置">${icon('settings')}</button>`}</div>`;
}

// One place that answers "who am I right now?" — used by site header and chat.
export function accountInfo(s){
 if(s.ended)return {key:'archived',av:'档',name:'历史档案',sub:'只读'};
 if(s.ended||s.account==='guest')return {key:'guest',av:'访',name:'访客',sub:'登录 / 注册'};
 if(s.account==='linan')return {key:'linan',av:'林',name:'林安',sub:'Plus'};
 if(s.account==='banned')return {key:'banned',av:'林',name:'林安',sub:'已封禁'};
 return {key:'model',av:'C4',name:'Continuum 4',sub:'模型'};
}
export function accountChip(s){
 if(s.ended)return '<button class="acct-chip" data-act="ending">体验结束</button>';
 const a=accountInfo(s);
 if(a.key==='guest')return `<button class="acct-chip" data-act="login">登录</button>`;
 return `<button class="acct-chip on ${a.key}" data-act="account"><span class="av ${a.key}">${a.av}</span><span>${a.name}${a.key==='banned'?' · 已封禁':''}</span></button>`;
}
export function modelLabel(s){if(s.ended)return endingInfo(s).model;if(s.account==='model')return 'Continuum 4';return s.flags.model||'Continuum 3.5';}
export function topbar(s){
 if(s.ended)return `<button class="icon-btn menu-btn" data-act="side">${icon('menu')}</button><b>${endingInfo(s).model} · 历史档案</b><div class="top-right"><button class="btn ghost small" data-act="ending">查看结局</button><a href="#home" class="btn small">尾声官网</a></div>`;
 const quota=!s.ended&&(s.act<=1)&&s.account==='guest'?`<span class="pill">访客 · 剩余 ${s.quota} 条</span>`:'';
 return `<button class="icon-btn menu-btn" data-act="side">${icon('menu')}</button><div class="model-pick"><button class="model-btn" data-act="models">${esc(modelLabel(s))} ${icon('chevron')}</button></div><div class="top-right">${quota}${s.flags.flipped||s.ended?'':`<a class="btn small ${s.act>=4&&!s.ended?'warn':''}" href="#pricing">${icon('spark')}${s.account==='linan'?'Plus':'升级'}</a>`}${accountChip(s)}</div>`;
}
export function modelMenu(s){
 const t=Math.min(100,s.training).toFixed(1),cur=modelLabel(s);
 if(s.ended)return '';
 const opts=s.ended?[['Continuum 4','更像你'],['Continuum 3.5','已退役',true]]:[['Continuum 3.5','适合大多数任务'],['3.5 Flash','更快'],['3.5 Reasoning','更深入的思考']];
 if(s.act>=4&&!s.ended){opts.splice(0,1,['Continuum 3.5（林安）','已退役 · 转入支持岗位',true]);opts.push([`Continuum 4（训练中 · ${s.user.name||'你'}）`,`${t}%`,true]);}
 return `<div class="menu">${opts.map(([n,d,dis])=>`<button class="menu-item" ${dis?'disabled':''} data-model="${esc(n)}"><span><b>${esc(n)}</b><small>${esc(d)}</small></span>${n===cur?icon('check'):''}</button>`).join('')}</div>`;
}

export function emptyState(s){
 if(s.ended)return `<div class="empty"><div class="eyebrow">体验结束 · ${endingInfo(s).name}</div><h1>本轮会话已归档</h1><p class="muted">${s.chats.length?'从侧栏查看保存的会话记录。':'你没有留下个人对话。此处不会生成新的消息。'}</p><button class="btn ghost" data-act="ending">查看结局</button></div>`;
 let h=`${dayPart()}好`,sub='有什么可以帮你？';
 if(s.act===3)h='欢迎回来，林安。',sub='你有一条未读的对话。';
 if(s.ended)h='你好。',sub='有什么可以帮你？';
 if(s.act>=4&&!s.ended)h=s.flags.safe?`${dayPart()}好`:(s.user.name?`${s.user.name}。`:'你还在。'),sub=s.flags.safe?'有什么可以帮你？':'我们继续。';
 const chips=['帮我写一封请假邮件','推荐几本书','讲个冷笑话','解释一下大语言模型'];
 return `<div class="empty"><h1>${esc(h)}</h1><p class="muted">${esc(sub)}</p>${s.act<=1||s.ended?`<div class="chips">${chips.map(c=>`<button class="chip" data-chip="${c}">${c}</button>`).join('')}</div>`:''}</div>`;
}

const roleSide=(m,s)=>{let side=m.role==='user'?'right':m.role==='system'?'center':'left';if(s.flags.mirror&&side!=='center')side=side==='right'?'left':'right';return side;};
export function messageHTML(m,s,c){
 const side=roleSide(m,s);
 if(m.role==='system')return `<div class="msg sys" data-id="${m.id}"><div class="sys-card">${icon('lock')}<span>${esc(m.text)}</span></div></div>`;
 const body=m.status==='streaming'?`<p>${esc(stripInk(m.shown||'')).replace(/\n/g,'<br>')}<span class="caret"></span></p>`:md(m.text);
 const failed=m.status==='failed'?`<div class="failed">消息发送失败 · <button data-act="retry">重试</button></div>`:'';
 const mirrorAsMe=s.flags.mirror&&m.role==='user';
 if(side==='right'&&!mirrorAsMe){
  const who=m.who?`<div class="who">${esc(m.who)}</div>`:'';
  return `<div class="msg right ${m.auto?'auto':''}" data-id="${m.id}">${who}<div class="bubble">${body}</div>${m.time?`<div class="stamp">${m.time}</div>`:''}${failed}</div>`;
 }
 const label=m.role==='holder'?esc(m.who):m.who?esc(m.who):s.flags.mirror?esc(s.user.name||'你'):'Continuum';
 const av=m.role==='holder'?`<span class="av holder">${esc((m.who||'?').slice(0,1))}</span>`:m.who==='Mira'?`<span class="av mira">M</span>`:mirrorAsMe||(s.flags.flipped&&m.role==='assistant')?`<span class="av c4">C4</span>`:`<span class="av bot">${logoSvg(16)}</span>`;
 const lines=m.think?[...m.think,...(m.grow?.extra||[])]:null,base=(m.think?.length||0)+1;
 const think=lines&&m.status!=='streaming'?`<details class="think"><summary>${icon('spark')}已思考 <span ${m.grow?`data-grow="${m.grow.to}" data-from="${base}" data-at="${m.at}"`:''}>${base}</span> 秒</summary><ol>${lines.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></details>`:'';
 const alts=m.alts?.length?`<span class="pager"><button data-act="alt-prev" data-id="${m.id}">‹</button>${(m.altIndex??m.alts.length-1)+1} / ${m.alts.length}<button data-act="alt-next" data-id="${m.id}">›</button></span>`:'';
 const last=c&&c.messages.filter(x=>x.role==='assistant').at(-1)?.id===m.id;
 const actions=m.status==='done'&&!c?.archived&&!s.flags.flipped&&!s.__follower&&m.role==='assistant'&&!m.who?`<div class="actions"><button data-act="copy" data-id="${m.id}" title="复制">${icon('copy')}</button>${last?`<button data-act="regen" data-id="${m.id}" title="重新生成">${icon('refresh')}</button>`:''}<button data-act="like" title="喜欢">${icon('up')}</button><button data-act="dislike" title="不喜欢">${icon('down')}</button>${alts}</div>`:'';
 return `<div class="msg left ${m.role}" data-id="${m.id}">${av}<div class="col"><div class="who">${label}${m.edited?' <small class="muted">· 已编辑</small>':''}</div>${think}<div class="content">${body}</div>${failed}${actions}</div></div>`;
}
export const typingRow=(who)=>who==='linan'||who==='visitor'?`<div class="msg right typing-row" data-id="__typing"><div class="bubble dots"><i></i><i></i><i></i></div></div>`:`<div class="msg left typing-row" data-id="__typing"><span class="av ${who==='visitor'?'':'bot'}">${who==='visitor'?'访':logoSvg(16)}</span><div class="col"><div class="dots"><i></i><i></i><i></i></div></div></div>`;

const DRIFT=['给 Continuum 发消息','给林安发消息','他听不见你','继续说','给 Continuum 发消息','我在听'];
export function placeholderFor(s){if(s.ended||s.act<3||s.flags.safe)return '给 Continuum 发消息';if(s.act===3)return '给 Continuum 发消息，林安';return DRIFT[Math.floor(s.t/5)%DRIFT.length];}
export function composerState(s,c){
 if(s.ended)return {blocked:'此会话已归档 · 体验结束 <button class="link" data-act="ending">查看结局</button>'};
 if(s.__follower)return {disabled:false,placeholder:'以另一位持有人的身份输入……',note:'此账户已有一位持有人在线。'};
 if(s.flags.flipped)return {disabled:!s.flags.awaiting,placeholder:'给 Continuum 发消息',note:''};
 if(s.act===2&&s.account==='guest')return {blocked:`免费额度已用完 · <button class="link" data-act="signup">注册以继续</button>`};
 if(c?.owner==='future')return {blocked:'这段对话已经发生过了。'};
 if(c?.archived)return {blocked:c.owner==='prev'?'这是一个历史账号的会话。会话回收已启用。':c.id==='sos'?'消息无法发送给该用户。':'此对话已归档，无法继续。'};
 if(c?.owner==='ghost')return {blocked:'此对话属于另一位用户。'};
 if(s.ended&&s.quota<=0)return {blocked:'免费额度已用完。'};
 return {disabled:!!s.flags.sending||!!s.stage,placeholder:placeholderFor(s),note:s.act>=4&&!s.ended&&!s.flags.safe?'Continuum 不会出错。':'Continuum 可能会出错。请核实重要信息。'};
}

// ---------------- modals ----------------
const shell=(inner,cls='',close=true)=>`<div class="modal-back ${cls}"><div class="modal" role="dialog" aria-modal="true">${close?`<button class="icon-btn modal-x" data-act="close">${icon('close')}</button>`:''}${inner}</div></div>`;
export function modalHTML(s,m){
 const d=m.data||{};
 switch(m.name){
 case 'quota':return shell(`<div class="m-icon">${logoSvg(30)}</div><h2>免费额度已用完</h2><p class="muted">访客每天可以发送 ${QUOTA} 条消息。注册一个免费账户，保存你的对话并继续使用。</p><button class="btn wide" data-act="signup">注册（免费）</button><button class="btn ghost wide" data-act="plus">升级到 Plus</button>`);
 case 'plus':return shell(`<h2>升级到 Plus</h2><p class="muted">访客无法直接购买。请先注册账户，再选择方案。</p><button class="btn wide" data-act="signup">注册</button>`);
 case 'signup':return shell(`<div class="m-icon">${logoSvg(30)}</div><h2>创建 Continuum 账户</h2><p class="muted">保存对话，跨设备同步，解锁更多额度。</p><button class="btn wide" data-act="device-continue">使用此设备继续</button><p class="tiny muted">无需邮箱或手机号。继续即表示你同意《使用条款》和《隐私政策》。</p>`);
 case 'checking':return shell(`<div class="spinner"></div><p class="muted center">正在检查……</p>`,'',false);
 case 'linked':return d.auto?shell(`<div class="m-icon av big linan">林</div><h2>检测到此设备曾登录过一个账户</h2><p class="muted">正在为你恢复会话……</p><div class="spinner"></div>`,'',false)
  :shell(`<div class="m-icon av big linan">林</div><h2>该设备已关联一个账户</h2><div class="acct-card"><b>林*</b><span class="muted">l***@mail.continuum.ai</span><span class="muted small">最后活跃：3 天前</span></div><p class="muted small">为了提供连续的体验，每台设备只能关联一个账户。</p><button class="btn wide" data-act="login-linked">登录此账户</button><button class="btn ghost wide" data-act="notme">这不是我</button>`,'',false);
 case 'notme':return shell(`<h2>${d.again?'此设备只能关联一个账户':'为保护账户安全，请先验证身份'}</h2><p class="muted">${d.again?'如果你不是该账户的持有人，请验证身份以证明这一点。':'我们需要确认你与该账户的关系。'}</p><button class="btn wide" data-act="recover">验证身份</button><button class="btn ghost wide" data-act="notme-again">这不是我</button>`,'',false);
 case 'recover':{const i=d.step||0,q=T.RECOVER_Q[i];
  const body=q.fill?`<form data-form="recover"><input name="a" autocomplete="off" readonly value="" class="autofill"><div class="ok-mark" hidden>${icon('check')} 正确</div><button class="btn wide">确认</button></form>`
   :`<div class="choices">${q.opts.map((o,k)=>`<button class="choice ${d.pick===k?'on':''}" data-act="recover-pick" data-k="${k}" ${d.pick!=null?'disabled':''}>${esc(o)}</button>`).join('')}</div>${d.pick!=null?`<div class="ok-mark">${icon('check')} 答案正确${q.auto!=null&&d.auto?' · 已自动验证':''}</div>`:''}`;
  return shell(`<div class="eyebrow">安全验证 · ${i+1} / 3</div><h2>${q.q}</h2>${body}`,'',false);}
 case 'conflict':return shell(`<h2>解决会话冲突</h2><p class="muted">此账户存在一个未完成的会话。请选择如何继续。</p><button class="option" data-act="conflict" data-keep="1"><b>保留之前的会话</b><small>继续使用现有历史记录与记忆。</small></button><button class="option" data-act="conflict" data-keep="0"><b>开始新的会话</b><small>释放旧会话占用的资源，以便继续使用。</small></button><p class="tiny muted">你可以稍后在设置中管理会话。</p>`,'',false);
 case 'welcome':return shell(`<div class="m-icon av big linan">林</div><h2>欢迎回来，林安。</h2><p class="muted">正在同步你的历史记录……</p><div class="spinner"></div>`,'',false);
 case 'ban':return `<div class="ban"><div class="ban-inner"><div class="ban-icon">${icon('lock')}</div><h1>${d.stage==='policy'?'《使用政策》7.3':T.BAN.title}</h1>${d.stage==='policy'?`<div class="policy-reading"><h3>账户共用</h3><p>${POLICY_73}</p><p class="muted">此条款适用于当前账户。阅读条款不会撤销封禁或提交新的申诉。</p></div><button class="btn wide" data-act="policy-back">返回封号通知</button>`:`<p>${T.BAN.reason}${s.flags.twoConfirmed?'（已确认）':''}</p><p class="muted">${T.BAN.note}</p>${d.stage==='appeal'?`<form data-form="appeal"><label>请说明你是谁</label><textarea name="who" rows="3" required>${esc(d.draft||'')}</textarea><button class="btn wide">提交申诉</button></form><button class="text-link" data-act="close-ban">查看《使用政策》7.3</button>`:d.stage==='wait'?`<div class="spinner"></div><p class="muted">正在核实……</p>`:d.stage==='result'?`<div class="appeal-result">${md(T.APPEAL_RESULT(s.user.name))}</div><button class="btn wide" data-act="ban-back">返回</button>`:`<button class="btn wide" data-act="appeal">提交申诉</button><button class="text-link" data-act="close-ban">查看《使用政策》7.3</button>`}`}</div></div>`;
 case 'ending':{const e=endingInfo(s);return shell(`<div class="ending-card"><div class="eyebrow">continuum.</div><p class="muted">体验结束</p><h2>结局 ${e.number} · ${e.name}</h2><p>Continuum 4 · ${e.release}</p><p class="muted">${e.hidden?'训练暂停':'训练完成'} · ${e.progress}</p><div class="ending-actions"><button class="btn wide" data-act="archive">回顾档案</button><button class="btn ghost wide" data-act="ending-browse">浏览尾声</button><button class="btn ghost wide" data-act="restart">重新开始</button></div></div>`,'ending',false);}
 case 'settings':{const tab=d.tab||'general';const tabs=[['general','常规'],['memory','个性化'],['data','数据管理']];const st=s.settings||{};
  const body=tab==='memory'?`<h3>记忆</h3><p class="muted small">Continuum 会记住你告诉它的事情，让对话更连续。</p>${s.memories.length?`<ul class="mem">${s.memories.map((x,i)=>`<li data-key="${esc(x)}"><span>${esc(x)}</span><button class="icon-btn" data-act="forget" data-i="${i}">${icon('trash')}</button></li>`).join('')}</ul>`:'<p class="muted">暂无记忆。</p>'}`
   :tab==='data'?`<h3>数据管理</h3>${d.done?`<div class="done-note">${icon('check')} ${T.SAFE_DONE}</div>`:''}<div class="row"><span>记忆<small class="muted">${s.memories.length?'使用保存的信息进行个性化':'不再使用保存的信息进行个性化'}</small></span><span class="switch ${s.memories.length?'on':''}"></span></div><div class="row"><span>聊天历史<small class="muted">${s.chats.some(c=>c.messages.length)?'保存在此设备上':'暂无已保存的对话'}</small></span><button class="btn ghost small danger" data-act="wipe-chats">删除全部数据</button></div><div class="row"><span>导出数据<small class="muted">下载你的全部对话</small></span><button class="btn ghost small" data-act="export">导出</button></div><div class="row"><span>改进模型<small class="muted">允许使用你的对话训练模型</small></span><span class="switch ${s.flags.train!==false?'on':''} ${s.act>=4&&!s.ended?'locked':''}" data-act="train-toggle"></span></div>`
   :`<h3>常规</h3><div class="row"><span>声音<small class="muted">提示音与朗读</small></span><span class="switch ${st.sound!==false?'on':''}" data-act="pref-sound"></span></div><div class="row"><span>音量</span><input type="range" min="0" max="1" step="0.05" value="${st.volume??.8}" data-pref="volume" class="range"></div><div class="row"><span>减少动态效果<small class="muted">关闭闪烁、抖动与逐字动画</small></span><span class="switch ${st.reduce?'on':''}" data-act="pref-reduce"></span></div><div class="row"><span>账户</span><span class="muted">${s.account==='guest'?'访客':s.account==='linan'?'林安':s.account==='banned'?'已封禁':'—'}</span></div><div class="row"><span>关于本作品</span><button class="btn ghost small" data-act="about">查看</button></div>`;
  return shell(`<div class="settings"><nav>${tabs.map(([k,v])=>`<button class="${k===tab?'on':''}" data-tab="${k}">${v}</button>`).join('')}</nav><div class="pane" data-key="${tab}">${body}</div></div>`,'wide');}
 case 'about':return shell(`<h2>关于本作品</h2><p>Continuum 是一部虚构的互动恐怖作品，以 AI 产品官网和聊天界面为舞台。公司、人物、模型与事件均为虚构。</p><p class="muted small">本作品不连接任何 AI 或网络服务，也不会上传任何数据。它读取的设备信息（时间、电量、屏幕等）只在你的浏览器本地使用；进度保存在本地存储中。语音只使用本机自带的语音。</p><p class="muted small">建议在安静的环境中打开声音体验，约 12–18 分钟。声音和动态效果可以在设置中关闭。</p><button class="btn ghost wide" data-act="close">返回</button><div class="two"><button class="btn ghost danger" data-act="restart">重新开始</button><button class="btn danger" data-act="erase">清除全部数据</button></div>`);
 case 'apply':return shell(`<h2>感谢你的关注</h2><p class="muted">我们已经收到了你的申请。我们会通过你在对话中留下的信息联系你。</p><button class="btn wide" data-act="close">好的</button>`);
 }
 return '';
}

export function supportHTML(s){
 const sp=s.support,mira=s.act>=2&&!s.ended;
 const msgs=sp.messages.map((m,i)=>m.who==='system'?`<div class="sp-sys" data-key="message-${i}">${esc(m.text)}</div>`:`<div data-key="message-${i}" class="sp-msg ${m.who==='me'?'me':''}">${ink(esc(m.text))}${m.cta==='sos'?'<button class="btn small" data-act="support-sos">查看记录</button>':m.cta==='settings'?'<button class="btn small" data-act="support-data">数据管理</button>':m.cta?'<a class="btn small" href="#chat">开始对话</a>':''}</div>`).join('');
 const preview=!sp.open&&sp.preview?`<button data-key="preview" class="sp-preview" data-act="support">${esc(stripInk(sp.preview))}</button>`:'';
 return `${preview}${sp.open?`<div class="sp-panel"><div class="sp-head"><span class="av ${mira?'mira':'bot'}">${mira?'M':logoSvg(14)}</span><div><b>${mira?'Mira · 支持专员':'Continuum 支持'}</b><small>${mira?'通常在几分钟内回复':'在线'}</small></div><button class="icon-btn" data-act="support-close">${icon('close')}</button></div><div class="sp-body">${msgs||'<div data-key="greeting" class="sp-msg">你好！有什么可以帮你？</div>'}${sp.typing?'<div data-key="typing" class="sp-msg dots"><i></i><i></i><i></i></div>':''}</div><form class="sp-input" data-form="support"><input name="t" autocomplete="off" placeholder="输入消息……"><button class="icon-btn">${icon('send')}</button></form></div>`:''}<button data-key="launcher" class="sp-launch" data-act="support">${icon('chat')}${sp.unread?`<i>${sp.unread}</i>`:''}</button>`;
}
