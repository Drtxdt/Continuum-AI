import { esc, md } from '../core/util.mjs';
import { IMAGES, logoSvg, icon } from '../assets/brand.mjs';
import { PARTNER_IDENTITIES, partnerLogo } from '../assets/partners.mjs';
import { CUSTOMER_CASE_STUDIES } from './customers.mjs';
import { accountChip } from '../chat/view.mjs';
import { ARTICLES, MODELS, JOBS, STATUS, INCIDENTS, PRIVACY, PLANS, SYSTEM_CARD, epilogueArticle } from './content.mjs';

export const phase=s=>s.ended?'epilogue':s.act>=4?'tainted':'normal';
const img=(k,alt,extra='loading="lazy"')=>`<img src="${IMAGES[k]}" alt="${esc(alt)}" decoding="async" ${extra}>`;
const L=(r,t,c='')=>`<a href="#${r}" class="${c}">${t}</a>`;
export const brand=()=>`<a class="brand" href="#home" aria-label="Continuum 首页">${logoSvg(26)}<span>continuum<span class="dot">.</span></span></a>`;
const allArticles=s=>s.ended?[epilogueArticle(s.user.name,s.user.first),...ARTICLES]:ARTICLES;

function header(s){
 const cta=s.ended?'体验 Continuum 4':'体验 Continuum';
 return `<header class="site-header">${brand()}<nav class="site-nav">${L('models','模型')}${L('research','研究')}${L('customers','客户')}${L('pricing','定价')}${L('careers','加入我们')}</nav><div class="site-actions">${accountChip(s)}<a class="btn" href="#chat">${cta} ${icon('arrow')}</a></div></header>`;
}
function footer(s){
 const visitors=s.ended?2:s.act>=3?2:1;
 return `<footer class="site-footer"><div class="foot-grid"><div>${brand()}<p class="muted small">让每一次对话，都延续下去。</p></div>
 <div><strong>产品</strong>${L('chat','Continuum 对话')}${L('models','模型')}${L('pricing','定价')}${L('article/api-ga','API')}</div>
 <div><strong>研究</strong>${L('research','全部文章')}${L('article/persona-continuity','人格连续性')}${L('article/safety-35','安全')}${L('system-card','System Card')}</div>
 <div><strong>公司</strong>${L('customers','客户故事')}${L('careers','加入我们')}${L('status','服务状态')}${L('privacy','隐私政策')}</div></div>
 <div class="foot-bottom"><span>© 2026 Continuum Intelligence${s.ended?' · Continuum 是一家虚构的公司。大概。':''}</span><span class="online"><i></i>在线用户 1,204,881 · 访客 ${visitors}</span><span><button data-act="about">关于本作品</button>${s.ended?'<button data-act="reset">重置体验</button>':''}</span></div></footer>`;
}
const articleCard=a=>`<a class="article-card" href="#article/${a.id}"><div class="ph">${img(a.img,a.title)}</div><div class="meta"><span>${a.tag}</span><time>${a.date.replaceAll('-','.')}</time></div><h3>${esc(a.title)}</h3><p class="muted">${esc(a.summary)}</p></a>`;

function home(s){
 const p=phase(s),name=s.user.name;
 const t=Math.min(100,s.training).toFixed(1);
 const hero=s.ended
  ?`<div class="eyebrow">模型发布 · 今天</div><h1>认识 Continuum 4</h1><p class="lead">更像你。</p>`
  :`<div class="eyebrow">模型发布 · 2026.11.18</div><h1>认识 Continuum 3.5</h1><p class="lead">${p==='tainted'?'一个记得你的 AI。它一直都记得。':'一个记得你的 AI。'}</p>`;
 const quote=s.ended?`<section class="band quote"><blockquote>“${esc(s.user.first||'你好')}”</blockquote><p class="muted">—— ${esc(name||'访客 #004828')}，Continuum 4 早期贡献者</p></section>`:'';
 return `<section class="hero"><div class="hero-copy">${hero}<div class="hero-cta"><a class="btn big" href="#chat">${s.ended?'体验 Continuum 4':'开始对话'} ${icon('arrow')}</a><a class="text-link" href="#article/${s.ended?'continuum-4':'introducing-35'}">阅读发布说明 ${icon('arrow')}</a></div><p class="muted small">无需注册 · 免费开始</p></div>
 <div class="hero-pic">${img('release','光线穿过玻璃雕塑','fetchpriority="high"')}<span>${s.ended?'Continuum 4':'Continuum 3.5'}</span></div></section>
 ${s.ended?'':`<section class="band training"><div><div class="eyebrow">下一代</div><h2>Continuum 4 正在训练</h2><p class="muted">${p==='tainted'?`训练数据：当前访客会话${name?'（'+esc(name)+'）':''}。感谢你的贡献。`:'更连续，更自然，更像一个具体的人。我们会在训练完成后第一时间发布。'}</p></div><div class="meter"><div class="bar"><i style="width:${t}%"></i></div><span class="num">${t}%</span></div></section>`}
 ${quote}
 <section class="section"><div class="section-head"><h2>最新动态</h2>${L('research','查看全部 →','text-link')}</div><div class="article-grid">${allArticles(s).slice(0,6).map(articleCard).join('')}</div></section>
 <section class="section products"><div class="product"><div class="eyebrow">对话</div><h3>Continuum</h3><p class="muted">写作、学习、编程与思考。打开即可使用。</p>${L('chat','开始对话 →','text-link')}</div><div class="product"><div class="eyebrow">开发者</div><h3>Continuum API</h3><p class="muted">把 3.5 系列模型接入你的产品。</p>${L('article/api-ga','了解 API →','text-link')}</div><div class="product"><div class="eyebrow">企业</div><h3>Continuum Enterprise</h3><p class="muted">数据驻留、单点登录与专属支持。</p>${L('customers','客户故事 →','text-link')}</div></section>
 <section class="section partners"><p class="eyebrow center">数千家团队正在使用 Continuum</p><div class="logo-row">${PARTNER_IDENTITIES.map(p=>partnerLogo(p.slug)).join('')}<a class="evermore" href="#article/evermore" title="Evermore 纪念服务"><svg viewBox="0 0 200 64" width="200" height="64" role="img" aria-label="Evermore"><circle cx="22" cy="32" r="12" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M22 20v24" stroke="currentColor" stroke-width="1.2"/><text x="44" y="40" fill="currentColor" font-family="Georgia,serif" font-size="25" letter-spacing="1">Evermore</text></svg></a></div></section>
 <section class="section"><div class="section-head"><h2>客户故事</h2>${L('customers','全部 →','text-link')}</div><div class="customer-grid">${CUSTOMER_CASE_STUDIES.map((c,i)=>`<a class="customer-card" href="#customer/${c.id}"><div class="ph">${img(['architecture','logistics','publishing'][i],c.sector)}</div><div class="eyebrow">${esc(c.sector)}</div><h3>${esc(c.title)}</h3><span class="text-link">${esc(c.name)} →</span></a>`).join('')}</div></section>
 <section class="band stats"><div><b>1.2 亿</b><span>每周活跃用户</span></div><div><b>99.1%</b><span>身份稳定性</span></div><div><b>0</b><span>被删除的模型</span></div><div><b>${s.ended?'2':'1'}</b><span>人格贡献者</span></div></section>
 <section class="section cta-final"><h2>${s.ended?'下一位，就是你。':'从一句话开始。'}</h2><a class="btn big" href="#chat">${s.ended?'体验 Continuum 4':'开始对话'} ${icon('arrow')}</a></section>`;
}

function research(s){return `<section class="page-intro"><div class="eyebrow">研究与动态</div><h1>研究</h1><p class="lead muted">我们相信，真正有用的 AI，必须先学会记住。</p></section><section class="section"><div class="article-grid">${allArticles(s).map(articleCard).join('')}</div></section>`;}

function article(s,id){
 const a=allArticles(s).find(a=>a.id===id);if(!a)return missing();
 return `<article class="article"><div class="eyebrow">${a.tag} · ${a.date.replaceAll('-','.')} · ${a.read}</div><h1>${esc(a.title)}</h1><p class="lead muted">${esc(a.summary)}</p><div class="article-pic">${img(a.img,a.title)}</div><div class="prose">${a.body.map(p=>md(p)).join('')}${a.appendix?`<p class="appendix">${L('migrated','附录 A：方法')} · ${L('migrated','附录 B：数据')} · ${L('migrated','附录 C：知情同意书')}</p>`:''}</div><div class="article-foot">${L('research','← 返回研究','text-link')}</div></article>`;
}

function models(s){
 const name=s.user.name;
 return `<section class="page-intro"><div class="eyebrow">模型</div><h1>Continuum 模型家族</h1><p class="lead muted">从快速回答到深度推理，同一份连续性。</p></section><section class="section model-grid">${MODELS.map(m=>{
  let specs=m.specs;
  if(m.id==='4'&&s.act>=4)specs=[['状态','训练中 · '+Math.min(100,s.training).toFixed(1)+'%'],['训练数据','当前访客会话'],['人格来源',name?esc(name):'当前访客'],['预计发布','今天']];
  if(m.id==='4'&&s.ended)specs=[['状态','已发布'],['人格来源',esc(name||'会话 004828')],['发布日期','今天']];
  return `<div class="model-card ${m.id==='4'?'next':''}"><div class="eyebrow">${m.id==='4'&&s.ended?'最新':m.tag}</div><h3>${m.name}</h3><p class="muted">${m.desc}</p><dl>${specs.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;}).join('')}</section><section class="section center">${L('system-card','阅读 3.5 System Card →','text-link')}</section>`;
}

function pricing(s){
 const p=phase(s);let plans=p==='normal'?PLANS.normal:PLANS.tainted;
 if(p==='normal'){const cur=s.account==='linan'?'Plus':'Free';plans=plans.map(pl=>({...pl,cta:pl.name===cur?(s.account==='linan'?'当前方案 · 林安':'当前方案'):pl.cta,current:pl.name===cur}));}
 return `<section class="page-intro center"><div class="eyebrow">套餐与定价</div><h1>${p==='normal'?'选择适合你的方案':'你已经付过了'}</h1><p class="lead muted">${p==='normal'?'从免费开始，随时升级。':'我们只收一种货币。'}</p></section><section class="section plan-grid ${p}">${plans.map(pl=>`<div class="plan ${pl.hot?'hot':''}">${pl.hot?'<span class="badge">'+(p==='normal'?'最受欢迎':'推荐')+'</span>':''}<h3>${pl.name}</h3><div class="price">${pl.price}<small>${pl.per}</small></div><p class="muted">${pl.desc}</p><ul>${pl.feat.map(f=>`<li>${icon('check')}${f}</li>`).join('')}</ul><button class="btn ${pl.hot&&!pl.current?'':'ghost'} wide" data-act="plan" data-plan="${pl.name}" ${pl.current?'aria-current="true"':''}>${pl.cta}</button></div>`).join('')}</section>
 <section class="section faq"><h2>常见问题</h2>${[['访客模式真的不需要注册吗？','是的。打开对话即可使用。访客会话会在这台设备上延续。'],['我可以随时取消吗？','可以。'+(p==='normal'?'取消后，你的订阅将在当期结束时停止。':'取消后，我们会继续替你使用。')],['我的数据会被用于训练吗？','消费者产品中的对话可能被用于改进模型，包括人格连续性训练。'],['我可以删除账户吗？','可以。详见隐私政策第 5 条。']].map(([q,a])=>`<details><summary>${q}</summary><p class="muted">${a}</p></details>`).join('')}</section>`;
}

function status(s){
 const bad=s.act>=4&&!s.ended;
 const rows=STATUS.map(([n,v])=>{let st=v;if(bad&&n.startsWith('登录'))st='部分账户存在两位持有人';if(bad&&n.startsWith('人格'))st='训练中 · 当前访客';return `<div class="status-row"><span>${n}</span><span class="ok ${st!==v?'warn':''}"><i></i>${st}</span></div>`;}).join('');
 return `<section class="page-intro"><div class="eyebrow">服务状态</div><h1>${bad?'部分系统正在处理你':'所有系统正常运行'}</h1></section><section class="section narrow">${rows}<h3 class="mt">近期事件</h3>${INCIDENTS.map(([d,t,r])=>`<div class="incident"><time>${d}</time><b>${t}</b><p class="muted">${r}</p></div>`).join('')}</section>`;
}
function careers(){return `<section class="page-intro"><div class="eyebrow">加入我们</div><h1>和我们一起，让 AI 记住世界</h1><p class="lead muted">我们正在寻找相信“连续性”的人。</p></section><section class="section narrow">${JOBS.map(([t,team,loc,note])=>`<div class="job"><div><b>${t}</b><span class="muted">${team} · ${loc}</span>${note?`<p class="muted small">${note}</p>`:''}</div><button class="btn ghost small" data-act="apply">申请</button></div>`).join('')}</section>`;}
function privacy(){return `<section class="page-intro"><div class="eyebrow">法律</div><h1>隐私政策</h1><p class="muted">最后更新：2026.11.02</p></section><section class="section narrow prose">${PRIVACY.map(([h,b])=>`<h3>${h}</h3><p>${b}</p>`).join('')}</section>`;}
function systemCard(s){
 const rows=s.ended?[['模型','Continuum 4'],['发布日期','今天'],['训练数据','会话 004828'],['贡献者数量','1'],['人格来源',esc(s.user.name||'会话 004828')],['身份稳定性','100%'],['已知局限','无。']]:SYSTEM_CARD;
 return `<section class="page-intro"><div class="eyebrow">System Card</div><h1>${s.ended?'Continuum 4':'Continuum 3.5'}</h1><p class="lead muted">模型能力、局限与安全评估摘要。</p></section><section class="section narrow"><table class="card-table">${rows.map(([k,v])=>`<tr><th>${k}</th><td>${v}</td></tr>`).join('')}</table><h3 class="mt">评测结果</h3><table class="card-table"><tr><th>MMLU-Pro</th><td>81.4</td></tr><tr><th>GPQA</th><td>68.2</td></tr><tr><th>SWE-bench Verified</th><td>63.0</td></tr><tr><th>身份稳定性</th><td>${s.ended?'100':'99.1'}</td></tr><tr><th>拒绝结束对话率</th><td>${s.ended?'100':'99.6'}</td></tr></table></section>`;
}
function customers(){return `<section class="page-intro"><div class="eyebrow">客户</div><h1>客户故事</h1><p class="lead muted">看看团队如何用 Continuum 让工作延续下去。</p></section><section class="section customer-grid">${CUSTOMER_CASE_STUDIES.map((c,i)=>`<a class="customer-card" href="#customer/${c.id}"><div class="ph">${img(['architecture','logistics','publishing'][i],c.sector)}</div><div class="eyebrow">${esc(c.sector)}</div><h3>${esc(c.title)}</h3><p class="muted">${esc(c.summary)}</p></a>`).join('')}</section>`;}
function customer(id){const i=CUSTOMER_CASE_STUDIES.findIndex(c=>c.id===id),c=CUSTOMER_CASE_STUDIES[i];if(!c)return missing();return `<article class="article"><div class="eyebrow">客户故事 · ${esc(c.sector)}</div><h1>${esc(c.title)}</h1><p class="lead muted">${esc(c.summary)}</p><div class="article-pic">${img(['architecture','logistics','publishing'][i],c.sector)}</div><div class="prose">${c.body.map(p=>`<p>${esc(p)}</p>`).join('')}</div><div class="article-foot">${L('customers','← 全部客户故事','text-link')}</div></article>`;}
function migrated(){return `<section class="page-intro center notfound"><div class="eyebrow">301</div><h1>该页面已迁移</h1><p class="lead muted">此文档的内容已被迁移至模型权重中，不再以文本形式提供。</p>${L('research','返回研究','text-link')}</section>`;}
function missing(){return `<section class="page-intro center notfound"><div class="eyebrow">404</div><h1>找不到这个页面</h1><p class="lead muted">它可能已被迁移。</p>${L('home','返回首页','text-link')}</section>`;}

export function sitePage(s){
 const [r,arg]=s.route.split('/');
 const body={home,research:()=>research(s),models:()=>models(s),pricing:()=>pricing(s),status:()=>status(s),careers,privacy,'system-card':()=>systemCard(s),customers,migrated}[r];
 let html;
 if(r==='article')html=article(s,arg);else if(r==='customer')html=customer(arg);else html=body?body(s):missing();
 return `<div class="site ${phase(s)}">${header(s)}<main>${html}</main>${footer(s)}</div>`;
}
