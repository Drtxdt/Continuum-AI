import { marked } from 'marked';
import createDOMPurify from 'dompurify';
let purifier;
const escape=text=>String(text||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const renderer=new marked.Renderer();
renderer.html=({text})=>escape(text);
renderer.image=({text})=>`<span>${escape(text)}</span>`;
marked.use({gfm:true,breaks:true,renderer});
export function markdown(source){
  purifier ||= createDOMPurify(window);
  return purifier.sanitize(marked.parse(String(source||'')),{
    ALLOWED_TAGS:['p','br','strong','em','del','code','pre','blockquote','ul','ol','li','h1','h2','h3','h4','hr','table','thead','tbody','tr','th','td','a','span','input'],
    ALLOWED_ATTR:['href','title','class','type','checked','disabled','align','start'],ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false
  }).replace(/<a /g,'<a rel="noopener noreferrer" target="_blank" ');
}
