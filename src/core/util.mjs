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
const inline=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>');
