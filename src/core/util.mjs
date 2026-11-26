export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=(p='m')=>p+'-'+Math.random().toString(36).slice(2,9);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const pad=n=>String(n).padStart(2,'0');
export function hhmm(d=new Date()){return pad(d.getHours())+':'+pad(d.getMinutes());}
export function dayPart(d=new Date()){const h=d.getHours();if(h<5)return'深夜';if(h<9)return'早上';if(h<12)return'上午';if(h<14)return'中午';if(h<18)return'下午';if(h<23)return'晚上';return'深夜';}
export function isLate(d=new Date()){const h=d.getHours();return h>=23||h<5;}
export function daysAgo(n){const d=new Date();d.setDate(d.getDate()-n);return d;}
export function fmtDate(d){return d.getFullYear()+'.'+pad(d.getMonth()+1)+'.'+pad(d.getDate());}
export function md(text){
 // Minimal, safe markdown: escape first, then **bold**, `code`, ```blocks```, line breaks, lists.
 const blocks=String(text).split(/```(\w*)\n?([\s\S]*?)```/g);let out='';
 for(let i=0;i<blocks.length;i++){
  if(i%3===1)continue;
  if(i%3===2){out+=`<pre><code>${esc(blocks[i].replace(/\n$/,''))}</code></pre>`;continue;}
  const paras=esc(blocks[i]).trim().split(/\n{2,}/).filter(Boolean);
  out+=paras.map(p=>{
   const lines=p.split('\n');
   if(lines.every(l=>/^\s*([-•]|\d+\.)\s/.test(l))){const ol=/^\s*\d/.test(lines[0]);return `<${ol?'ol':'ul'}>${lines.map(l=>`<li>${inline(l.replace(/^\s*([-•]|\d+\.)\s/,''))}</li>`).join('')}</${ol?'ol':'ul'}>`;}
   return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('');
 }
 return out;
}
const inline=s=>ink(s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>'));
// ⟦text⟧ → hidden ink (background-coloured, visible when selected). ⟦svg:pelican⟧ → fixed illustration.
export const ink=s=>String(s).replace(/⟦svg:pelican⟧/g,PELICAN).replace(/⟦([^⟧]+)⟧/g,'<span class="ink">$1</span>');
export const stripInk=s=>String(s).replace(/⟦svg:[^⟧]+⟧/g,'').replace(/⟦[^⟧]+⟧/g,'');
export const inkOf=s=>[...String(s).matchAll(/⟦(?!svg:)([^⟧]+)⟧/g)].map(m=>m[1]);
const PELICAN='<svg class="pelican" viewBox="0 0 320 220" width="320" height="220" role="img" aria-label="一只骑自行车的鹈鹕"><g fill="none" stroke="#2c3a33" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="80" cy="165" r="38"/><circle cx="240" cy="165" r="38"/><path d="M80 165 135 105h70l35 60M135 105l25 60h-80M205 105l-8-22h-20M150 92l-15 13"/></g><ellipse cx="170" cy="78" rx="42" ry="26" fill="#f1f1ec" stroke="#2c3a33" stroke-width="4"/><path d="M196 62c8-22 26-26 34-14 6 9-2 20-14 22" fill="#f1f1ec" stroke="#2c3a33" stroke-width="4"/><path d="M226 52l66 14-58 12z" fill="#e8a33c" stroke="#2c3a33" stroke-width="3.5" stroke-linejoin="round"/><path d="M232 70c18 14 40 10 56-2" fill="#f2c26b" stroke="#2c3a33" stroke-width="3"/><circle cx="220" cy="54" r="3.5" fill="#2c3a33"/><path d="M150 100l-10 30M175 102l10 26" stroke="#e8a33c" stroke-width="5" stroke-linecap="round"/></svg>';
