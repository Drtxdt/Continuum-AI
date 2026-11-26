export const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let serial=0;
export const uid = (prefix='id') => `${prefix}_${Date.now().toString(36)}_${(++serial).toString(36)}`;
export const clamp = (n,min,max)=>Math.max(min,Math.min(max,n));
export function download(name,content,type='text/plain') {const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export const colors={绿:'#477a63',绿色:'#477a63',green:'#477a63',蓝:'#4175aa',蓝色:'#4175aa',blue:'#4175aa',红:'#b75045',红色:'#b75045',red:'#b75045',紫:'#8260a7',紫色:'#8260a7',purple:'#8260a7',橙:'#c87c45',橙色:'#c87c45',orange:'#c87c45',粉:'#cb7d96',粉色:'#cb7d96',pink:'#cb7d96',黑:'#242823',黑色:'#242823',black:'#242823',黄:'#d3a83c',黄色:'#d3a83c',yellow:'#d3a83c'};
export function colorFrom(text,fallback='#477a63'){const hex=text.match(/#[\da-f]{6}\b/i);if(hex)return hex[0];for(const key of Object.keys(colors).sort((a,b)=>b.length-a.length))if(text.toLowerCase().includes(key))return colors[key];return fallback;}
export function richText(text) {return esc(text).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\n/g,'<br>');}
