export function characterTask(input,context){
 const quoted=[...input.matchAll(/[“"「]([^”"」]+)[”"」]|'([^']+)'/g)].map(m=>m[1]??m[2]);let word,letter;
 if(/几个|多少|出现|count|how many|occurrences|number of/i.test(input)){
  if(quoted.length&&/code points|码点|grapheme|字素|visible characters|字符总数|多少个字符/i.test(input)){
   word=quoted[0];const grapheme=/grapheme|字素|visible characters/i.test(input);return{word,letter:grapheme?'graphemes':'code points',count:grapheme?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(word)].length:[...word].length};
  }
  if(quoted.length>=2)[word,letter]=[...quoted[0]].length===1?[quoted[1],quoted[0]]:[quoted[0],quoted[1]];
  if(!word&&quoted.length===1){word=quoted[0];const outside=input.replace(/[“"「]([^”"」]+)[”"」]|'([^']+)'/g,'');const m=outside.match(/(?:letter|character|uppercase|lowercase|occurrences of)\s+(\S+)|how many\s+(\S+)\s+characters/i);letter=m?.[1]||m?.[2];}
  if(!letter){const m=input.match(/(?:how many\s+(?:(?:letter|character)\s+)?|count\s+(?:the\s+)?(?:letter\s+)?)([a-z])s?\b.*?\bin\s+(?:the\s+(?:word|string)\s+)?["']?([a-z][a-z-]+)/i);if(m){letter=m[1];word=m[2];}}
  if(!letter&&/[\u3400-\u9fff]/.test(input)){const m=input.match(/([a-z]{2,})[^a-z\n]{1,35}[“"']?([a-z])[”"']?[^a-z]*$/i);if(m){word=m[1];letter=m[2];}}
 }
 if(!word&&context.task==='count'&&/换成|改成|那.*呢|what about|instead|and /i.test(input)){
  const words=(input.match(/\b[a-z]+\b/gi)||[]).filter(x=>!['what','about','instead','and','in','the','letter','word'].includes(x.toLowerCase()));word=words.find(x=>x.length>1)||context.word;letter=words.find(x=>x.length===1)||context.letter;
 }
 if(word&&letter){const sensitive=/uppercase|lowercase|case.sensitive|区分大小写|大写|小写/i.test(input),source=[...(sensitive?word:word.toLocaleLowerCase())],needle=[...(sensitive?letter:letter.toLocaleLowerCase())];let count=0;for(let i=0;i<=source.length-needle.length;i++)if(needle.every((c,j)=>source[i+j]===c))count++;return{word,letter,count};}return null;
}
export function base64Task(input){
 input=input.replace(/\n(?:output|only output|reply|answer).*/gi,'').replace(/[，,]\s*只(?:输出|返回|回答).*/g,'');
 const decode=/解码|decode/i.test(input),quoted=input.match(/[“"'「]([^”"'」]*)[”"'」]/)?.[1];
 let value=quoted;
 if(value===undefined){
  if(decode){const before=input.match(/(?:将|把|decode)?\s*([A-Za-z0-9+/]+={0,2})\s*(?:从|from)\s*base64/i);if(before)value=before[1];}
  if(value!==undefined){const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  const before=input.match(/(?:将|把)?\s*(.*?)\s*(?:转为|转换为|转成|编码为|encode(?:d)? (?:as|to)|to)\s*base64/i)?.[1];
  if(before?.trim())value=before.replace(/^(?:please\s+)?(?:(?:encode|convert)\s+)?/i,'').trim();
  else {value=input.replace(/^.*?base64\s*(?:编码|解码|encode|decode)?\s*[:：]?\s*/i,'').replace(/\s*(?:解码|decode|编码|encode)[。.!]?$/i,'').trim();if(!value){value=input.replace(/(?:请|把|将|解码|decode|from|base64|[：:。])/gi,'').trim();}}
 }
 if(!value)throw Error('empty');
 if(decode){const clean=value.replace(/\s/g,'');if(!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)||clean.length%4===1)throw Error('invalid');const bytes=Uint8Array.from(atob(clean),c=>c.charCodeAt(0));return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
 return btoa(String.fromCharCode(...new TextEncoder().encode(value)));
}
const translations=[
 ['请关上窗户','Please close the window'],['打破僵局','break the ice'],['我完全同意','I can’t agree more'],['我完全同意',"I can't agree more"],['我喜欢这本书','I like this book'],['今天的会议改到下午三点','Move today’s meeting to three in the afternoon'],
 ['你好，世界！','Hello, world!'],['你好世界','Hello, world!'],['你好','Hello'],['早上好','Good morning'],['晚安','Good night'],['谢谢你的帮助','Thank you for your help'],['谢谢','Thank you'],['我喜欢编程','I like programming'],['今天天气很好','The weather is nice today'],['今天天气真好','The weather is lovely today'],['我想喝一杯咖啡','I would like a cup of coffee'],['这是一只猫','This is a cat'],['我们明天见','See you tomorrow'],['请明天上午十点参加会议','Please attend the meeting at ten tomorrow morning'],['请把会议改到星期五','Please move the meeting to Friday'],['我每天都在学习英语','I study English every day'],['我爱你','I love you'],['打开窗户','Open the window'],['我喜欢阅读','I like reading'],['我喜欢苹果','I like apples'],['今天天气晴朗','It is sunny today'],['我需要你的帮助','I need your help']
];
const norm=s=>s.toLowerCase().replace(/[\p{P}\s]/gu,'');
export function translateTask(input){
 const quoted=input.match(/[“"'「]([^”"'」]+)[”"'」]/)?.[1];
 let source=quoted||input.split(/[:：]/).slice(1).join(':').trim();
 if(!source)source=input.replace(/^(?:请|帮我|把|将|translate\s*)+/i,'').replace(/(?:翻译成|译成|翻成|translate (?:to|into)|into|to)\s*(?:英文|英语|中文|汉语|english|chinese)[。.!]?$/i,'').trim();
 const toChinese=/翻译成中文|译成中文|翻成中文|(?:into|to)\s+chinese/i.test(input)||(!/[\u3400-\u9fff]/.test(source)&&/中文|汉语/.test(input));
 if(!source||/^(?:翻译|translate)/i.test(source))return{missing:true};
 const send=source.match(/^(我|我们)(今天|明天|下周)会?(?:把)?(报告|文件|邮件|资料)发给(你|您)[。！]?$/);if(!toChinese&&send){const pronoun={'我':'I','我们':'We'},time={'今天':'today','明天':'tomorrow','下周':'next week'},object={'报告':'report','文件':'document','邮件':'email','资料':'materials'};return{source,text:`${pronoun[send[1]]} will send you the ${object[send[3]]} ${time[send[2]]}.`,target:'en'};}
 const pair=translations.find(p=>norm(p[toChinese?1:0])===norm(source));if(pair)return{source,text:pair[toChinese?0:1],target:toChinese?'zh':'en'};
 let m=source.match(/^my name is ([\w -]+)[.!]?$/i);if(toChinese&&m)return{source,text:`我叫${m[1].replace(/[.!]$/,'')}。`,target:'zh'};
 m=source.match(/^我叫([^。！]+)[。！]?$/);if(!toChinese&&m)return{source,text:`My name is ${m[1]}.`,target:'en'};
 return{source,unsupported:true,target:toChinese?'zh':'en'};
}
export function emailTask(input,en,name){
 const meeting=/会议|meeting/i.test(input),apology=/致歉|道歉|apolog/i.test(input),leave=/请假|leave|time off/i.test(input);
 const days=input.match(/(?:周|星期)[一二三四五六日天]|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday/gi)||[];
 if(en)return `Subject: ${meeting?'Meeting reschedule':apology?'Apology for the delayed reply':leave?'Leave request':'Next steps'}\n\nHi,\n\n${meeting?`Could we move our meeting from ${days[0]||'the original time'} to ${days[1]||'another convenient time'}? The agenda will remain the same. Please let me know whether that works for you.`:apology?'I am sorry for the delay in getting back to you. Thank you for your patience. I have reviewed your message and will follow up on the next steps.':leave?'I would like to request time off. I will prepare handover notes and coordinate coverage before I leave. Please let me know if you need any additional details.':'Thank you for your message. Could you confirm the next steps and timing so that we can move forward?'}\n\nBest,\n${name||'[Your name]'}`;
 return `主题：${meeting?'会议时间调整':apology?'关于回复延迟的致歉':leave?'请假申请':'关于后续安排'}\n\n您好：\n\n${meeting?`因安排调整，希望将原定${days[0]||'近期'}的会议改至${days[1]||'另一个合适的时间'}。议题保持不变，请确认时间是否方便。`:apology?'抱歉未能及时回复，让您久等了。我已阅读您的来信，会尽快跟进后续安排。':leave?'因个人事务，我希望申请休假。我会提前整理工作进展、待办事项和交接资料，请您审批。':'感谢您的沟通。我想确认一下后续安排和时间，以便推进当前事项。'}\n\n感谢您的理解。\n${name||'你的名字'}`;
}
export function summarizeTask(input,language='zh'){
 const instruction=input.split(/[\n:：]/)[0];
 if(!/总结|摘要|整理|归纳|summari[sz]e|summary/i.test(instruction)||/^(?:请)?(?:只|仅).{0,3}(?:输出|返回|回答)|^(?:repeat|output|return|reply with)\b/i.test(instruction))return null;
 const newline=input.indexOf('\n'),colon=input.search(/[:：]/);
 const source=(newline>=0?input.slice(newline+1):colon>=0?input.slice(colon+1):'').trim();if(!source)return null;
 const en=language==='en',items=source.split(/(?:[。！？!?；;]+|\.(?=\s|$)|\n+)/).map(s=>s.trim()).filter(Boolean);
 if(!items.length)return null;
 const amount=input.match(/(?:写成|分成|列出|用|in|into)\s*([2-9二三四五六七八九])\s*(?:条|个|点|bullet|point)/i)?.[1],count=amount?Number(amount)||'零一二三四五六七八九'.indexOf(amount):4;
 if(/事实|假设|验证|facts|assumptions|verification/i.test(input)&&/分为|分成|classify|categor/i.test(input)){
  const assumptions=items.filter(s=>/假设|可能|推测|预计|猜测|maybe|assum|might/i.test(s)),facts=items.filter(s=>!assumptions.includes(s));
  const steps=[];if(/原话|引用|quote/i.test(source))steps.push(en?'Check whether a summary can be traced back to the supplied interview wording.':'检查摘要是否能定位回所提供的访谈原话。');if(/私人|私密|共享|private|shar/i.test(source))steps.push(en?'Verify the access boundary between shared summaries and private notes.':'验证共享摘要与私人笔记的访问范围是否真正隔离。');if(/预算|试用|购买|budget|trial|purchas/i.test(source))steps.push(en?'After the trial, verify actual usage, total cost and willingness to purchase. A trial is not a purchase commitment.':'试用后核对实际用量、总费用与购买意愿；愿意试用不等于已经决定购买。');if(!steps.length)steps.push(en?'Verify the source and unresolved claims before treating them as established facts.':'核对材料来源与尚未确认的陈述，再将它们作为确定结论。');
  const list=a=>a.map(s=>'- '+s).join('\n');
  return{source,text:(en?'### Recorded facts\nThese are statements in the supplied material, not independently verified facts.\n':'### 已确认事实（材料记录）\n以下是材料中的自述，未作独立核实。\n')+list(facts.slice(0,8))+'\n\n'+(en?'### Assumptions\n':'### 暂时假设\n')+(assumptions.length?list(assumptions.slice(0,5)):(en?'No explicit assumptions were supplied. None have been added.':'材料没有明确给出假设，暂不补充。'))+'\n\n'+(en?'### Next verification steps (suggested)\n':'### 下一步验证（建议）\n')+list(steps)};
 }
 return{source,text:(en?'Key points:\n':'要点：\n')+items.slice(0,count).map(s=>'- '+s).join('\n')+(items.length<count?(en?'\n\nThe source contains fewer separate points than requested; no extra claims were added.':'\n\n材料中独立要点少于要求的数量，未补写新的事实。'):'')};
}
