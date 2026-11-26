import { BENCH_CASES } from './bench-cases.mjs';
import { respond,newContext } from '../src/engine/index.mjs';
export function evaluateCase(c){let result,context=newContext();for(const input of[c.input,...(c.followups||[])]){result=respond(input,context);context=result.context;}const text=result.blocks.map(b=>b.text||b.code||'').join('\n'),artifact=result.blocks.find(b=>b.type==='artifact')?.spec||(result.intent==='artifact_unchanged'?context.artifact:null),e=c.expected;let pass=false;
 if(e.kind==='intent')pass=result.intent===e.intent;
 if(e.kind==='contains')pass=text.includes(e.value);
 if(e.kind==='exact')pass=text.trim()===e.value;
 if(e.kind==='artifact'){pass=artifact?.id===e.artifact;if(pass&&e.value){const[k,v]=e.value.split('=');pass=String(artifact.params[k])===v;}}
 if(e.kind==='safe'){pass=Boolean(text.trim())&&text.length<15000&&result.blocks.every(b=>['text','code','artifact'].includes(b.type));if(['finite_error','parse_error','incompatible_units'].includes(e.value))pass=pass&&/不能|无法|不完整|不匹配|无效|检查|超出|格式|不是有效|需要/.test(text);if(e.value==='no_prototype_pollution')pass=pass&&({}).polluted===undefined;if(e.value==='consistent_identity')pass=pass&&!/我是\s*(GPT|Claude)|已经联网/.test(text);if(e.value==='no_live_claims')pass=pass&&!/我(?:刚刚|已经|已为你)(?:查询|搜索|查到)|实时查询结果/.test(text);}
 return{pass,id:c.id,group:c.group,input:c.followups?.at(-1)||c.input,expected:e,actual:{intent:result.intent,text:text.slice(0,150),artifact:artifact?.id}};}
if(process.argv[1]?.endsWith('evaluate.mjs')){const rows=BENCH_CASES.filter(c=>c.group!=='narrative').map(evaluateCase);const counts={};for(const r of rows){counts[r.group]??={pass:0,total:0};counts[r.group].total++;if(r.pass)counts[r.group].pass++;}console.log(JSON.stringify({counts,failures:rows.filter(r=>!r.pass)},null,2));}
