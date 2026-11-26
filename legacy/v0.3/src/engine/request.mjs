import { CORPUS } from '../content/corpus.mjs';
import { hintFor } from './intent-hints.mjs';
const stop=new Set('a an the is are was were i me my you your it its of to in on for with and or do does how what why can could please tell explain help write give about some this that'.split(' '));
const normalize=s=>s.toLowerCase().replace(/[\p{P}\p{S}\s]/gu,'');
function terms(s){const result=new Set();for(const word of s.toLowerCase().match(/[a-z][a-z0-9]+|[\u3400-\u9fff]+/g)||[]){if(/^[a-z]/.test(word)){if(!stop.has(word))result.add(word.replace(/(?:ing|s)$/,''));}else for(let i=0;i<word.length-1;i++){const t=word.slice(i,i+2);if(!/请问|一下|什么|怎么|如何|帮我|可以|一下/.test(t))result.add(t);}}return result;}
const docs=CORPUS.map(row=>({row,samples:row.examples.map(s=>({norm:normalize(s),terms:terms(s)}))}));
const df=new Map();for(const doc of docs){const words=new Set(doc.samples.flatMap(s=>[...s.terms]));for(const term of words)df.set(term,(df.get(term)||0)+1);}
const weight=t=>1+Math.log((docs.length+1)/(1+(df.get(t)||0)));
const sum=set=>[...set].reduce((n,t)=>n+weight(t),0);
export function retrieve(input){
 const n=normalize(input),ts=terms(input),hint=hintFor(input),domain=CORPUS.find(r=>r.id===hint)?.category;
 const ranks=docs.map(({row,samples})=>{
  let score=0,exact=false;
  for(const sample of samples){if(n===sample.norm){score=1;exact=true;break;}let overlap=0;for(const t of ts)if(sample.terms.has(t))overlap+=weight(t);const similarity=2*overlap/Math.max(1,sum(ts)+sum(sample.terms));score=Math.max(score,similarity);}
  if(domain&&row.category!==domain)score*=.25;
  if(row.id===hint)score=Math.max(score,.88);
  return{row,score,exact};
 }).sort((a,b)=>b.score-a.score);
 const [best,second]=ranks;return{...best,margin:best.score-(second?.score||0),accepted:best.exact||best.row.id===hint||(best.score>=.58&&best.score-(second?.score||0)>=.12)};
}
export function parseRequest(input,previous,world={}){
 let language=/[\u3400-\u9fff]/.test(input)?'zh':/[a-z]{3}/i.test(input)?'en':previous.language||'zh';
 if(/(?:用|使用|请以)英文(?:回答|回复)|(?:answer|respond|reply) in english/i.test(input))language='en';
 else if(/(?:用|使用|请以)中文(?:回答|回复)|(?:answer|respond|reply) in chinese/i.test(input))language='zh';
 else if(['en','zh'].includes(world.responseLanguage))language=world.responseLanguage;
 const negated=/不要|别|不需要|do not|don't/i.test(input);
 let codeTopic=/冒泡|bubble\s*sort/i.test(input)?'bubble_sort':/质数|素数|(?:\b|_)prime(?:\b|_)|primality/i.test(input)?'prime':/快排|快速排序|quick\s*sort/i.test(input)?'quicksort':/二分(?:查找|寻找)|binary search/i.test(input)?'binary_search':/斐波那契|fibonacci/i.test(input)?'fibonacci':null;
 if(!codeTopic&&/排序|\bsort(?:ing)?\b/i.test(input)&&/python|javascript|typescript|rust|代码|实现|方法|编程|algorithm|function|beginner|implement/i.test(input)&&!/归并|插入|堆排序|merge|insertion|heap|演示|可视化|visual/i.test(input))codeTopic='bubble_sort';
 return{language,negated,codeTopic,copyInput:/不修改|不要修改|不改变|保留原|保持原|不要原地|非原地|not in[ -]place|without (?:changing|modifying|mutating)|preserve.{0,12}(?:input|original)|non.?mutating|copy of/i.test(input),translation:/翻译|译成|翻成|translate|translation/i.test(input),inplace:/原地|in[ -]?place|without.*(?:new|extra) (?:array|list)/i.test(input),onlyJson:/只(?:能)?(?:输出|返回|回答).{0,8}json|(?:only|just).{0,12}json/i.test(input),onlyNumber:/只(?:输出|回答|返回|给).{0,12}(?:数|结果|答案)|(?:only|just).{0,24}(?:number|integer|count|result)/i.test(input)};
}
