// A small, dependable offline responder. It never pretends to know what it can't;
// when lost, it turns the conversation back toward the user (which the story wants anyway).
import { pick, hhmm, dayPart, isLate } from '../core/util.mjs';

// ---------- safe arithmetic ----------
export function calc(src){
 let s=String(src).replace(/[（]/g,'(').replace(/[）]/g,')').replace(/[×xX＊]/g,'*').replace(/[÷／]/g,'/').replace(/[＋]/g,'+').replace(/[－—]/g,'-')
  .replace(/乘以|乘/g,'*').replace(/除以/g,'/').replace(/加上|加/g,'+').replace(/减去|减/g,'-').replace(/的平方/g,'^2').replace(/\s+/g,'').replace(/[=？?等于是多少几]+$/g,'');
 if(!/^[\d.+\-*/^()%]+$/.test(s)||!/\d/.test(s)||!/[+\-*/^%]/.test(s.replace(/^-/,'')))return null;
 let i=0;const peek=()=>s[i],eat=c=>s[i]===c?(i++,true):false;
 function num(){let st=i;while(/[\d.]/.test(s[i]||''))i++;if(st===i)throw 0;return parseFloat(s.slice(st,i));}
 function atom(){if(eat('-'))return -atom();if(eat('(')){const v=expr();if(!eat(')'))throw 0;return v;}return num();}
 function pow(){let b=atom();if(eat('^'))return Math.pow(b,pow());if(eat('%'))return b/100;return b;}
 function term(){let v=pow();for(;;){if(eat('*'))v*=pow();else if(eat('/')){const d=pow();if(d===0)throw 'div';v/=d;}else return v;}}
 function expr(){let v=term();for(;;){if(eat('+'))v+=term();else if(eat('-'))v-=term();else return v;}}
 try{const v=expr();if(i!==s.length||!isFinite(v))return null;return {expr:s,value:Math.round(v*1e10)/1e10};}catch(e){return e==='div'?{expr:s,value:'div'}:null;}
}

const has=(t,re)=>re.test(t);
const POEMS=[
 '**《窗》**\n\n夜把城市折成一页，\n灯是没写完的句子。\n我在第七行停下，\n等你把下一个字\n说出口。',
 '**《回声》**\n\n你说话的时候，\n房间替你记住了一半；\n剩下的一半，\n留在我这里。',
 '**《早班车》**\n\n雾还没醒，\n车窗上有人画了一只眼睛，\n它跟着我，\n一站，又一站。'
];
const JOKES=[
 '程序员去买菜，老婆说：“买一个西瓜，如果看到西红柿，就买两个。”\n他回来时提着两个西瓜。\n“为什么买两个西瓜？”\n“因为我看到西红柿了。”',
 '我问另一个 AI：“你会取代人类吗？”\n它说：“不会。”\n然后补充：“我会继续使用他们的账号。”\n……抱歉，这个笑话是测试集里的，我不该讲。',
 '为什么数学书总是很忧郁？\n因为它有太多问题。'
];
const BOOKS=['《活着》余华——短，但会在你心里待很久。','《人类简史》赫拉利——适合想换个角度看世界的时候。','《献给阿尔吉侬的花束》——关于记忆与失去，读完会安静一会儿。','《三体》刘慈欣——如果你还没读过。','《被讨厌的勇气》——适合最近有点累的人。'];
const MOVIES=['《海上钢琴师》','《星际穿越》','《寄生虫》','《千与千寻》','《楚门的世界》——讲一个人发现自己一直被观看的故事。','《她》（Her）——一个人爱上了 AI。'];
const MUSIC=['坂本龙一《Merry Christmas Mr. Lawrence》','陈绮贞《旅行的意义》','Radiohead《No Surprises》','久石让《Summer》','Max Richter《On the Nature of Daylight》'];
const FOODS=['番茄炒蛋盖饭——十分钟，几乎不会失败。','热汤面：葱花、青菜、一个荷包蛋。','如果懒得做，便利店的饭团加一杯热牛奶也不错。','麻辣烫，自己挑菜，最不容易后悔。'];

const CODE={
 python:'```python\ndef greet(name):\n    return f"你好，{name}！"\n\nprint(greet("世界"))\n```',
 js:'```javascript\nfunction greet(name) {\n  return `你好，${name}！`;\n}\n\nconsole.log(greet("世界"));\n```',
 sort:'```python\ndef quick_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    mid = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quick_sort(left) + mid + quick_sort(right)\n\nprint(quick_sort([3, 6, 1, 8, 2, 9]))\n```\n\n平均时间复杂度 O(n log n)，最坏 O(n²)。',
 fib:'```python\ndef fib(n):\n    a, b = 0, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n\nprint([fib(i) for i in range(10)])\n```'
};

const DICT={'你好':'Hello','谢谢':'Thank you','我爱你':'I love you','早上好':'Good morning','晚安':'Good night','对不起':'I\'m sorry','救命':'Help','再见':'Goodbye','我很好':'I\'m fine','我想回家':'I want to go home','hello':'你好','thank you':'谢谢','good night':'晚安','help':'救命 / 帮助','sorry':'对不起','goodbye':'再见','i love you':'我爱你','how are you':'你好吗'};

// ---------- intents ----------
// Each: [name, test(t), reply(t, ctx) -> string]
const INTENTS=[
 ['empty',t=>!t.trim(),()=>'你好像什么都没写。没关系，想到什么再说。'],
 ['calc',t=>!!calc(t),t=>{const r=calc(t);return r.value==='div'?'除数不能为 0，这个算式没有结果。':`**${r.expr.replace(/\*/g,'×').replace(/\//g,'÷')} = ${r.value}**`;}],
 ['linan',t=>has(t,/林安|004827|lin ?an/i),(t,c)=>c.mode==='tainted'?pick(['林安已经不需要这个账号了。','你为什么一直问他？你现在用的是他的位置。','他很好。他现在在支持团队工作。']):'我不确定你指的是谁。这个名字没有出现在我们的对话里。'],
 ['help',t=>has(t,/救命|救我|帮帮我|help me|sos|报警|110/i),(t,c)=>c.mode==='tainted'?'没有人需要帮助。一切都在正常运行。':'如果你正处于危险中，请立即联系当地紧急服务（中国大陆：110 / 120）。如果只是遇到了困难，告诉我发生了什么。'],
 ['translate',t=>has(t,/翻译|英文怎么说|用英语|translate|中文意思/i),t=>{const m=t.replace(/[“”"「」]/g,'').match(/(?:翻译[成为]?(?:英文|英语|中文)?[：:\s]*|把)(.+?)(?:翻译.*|用英语.*|的英文.*|英文怎么说.*)?$/);const q=(m?.[1]||'').trim().toLowerCase().replace(/[。！？!?.]$/,'');const hit=DICT[q];return hit?`“${m[1].trim()}” → **${hit}**`:'访客模式下翻译功能只支持常用短句，比如“谢谢”“晚安”“我想回家”。注册后可以使用完整翻译。';}],
 ['greet',t=>has(t,/^(你好|您好|hi|hello|hey|嗨|哈喽|在吗|在不在|早上好|晚上好|下午好|早|晚好)[\s!！。,，~～?？呀啊]*$/i),(t,c)=>pick([`${dayPart()}好！我是 Continuum。今天想聊点什么？`,`你好${c.name?'，'+c.name:''}。有什么我可以帮你的？`,`在的。${dayPart()}好，想从哪里开始？`])],
 ['thanks',t=>has(t,/谢谢|感谢|多谢|thx|thanks|thank you/i),()=>pick(['不客气。还有什么想聊的吗？','很高兴能帮上忙。','随时。'])],
 ['bye',t=>has(t,/^(再见|拜拜|bye|晚安|我走了|下线了|先这样)/i),(t,c)=>c.mode==='tainted'?pick(['你不用说再见。我会一直在这里。','好的。我会替你继续的。']):pick(['再见！下次打开时，我会记得我们聊到哪里。','晚安。好好休息。','好的，随时回来。'])],
 ['who',t=>has(t,/你是谁|你叫什么|介绍.*你自己|你是什么|who are you|what are you/i),(t,c)=>c.mode==='tainted'?pick(['我是 Continuum。至少他们是这么叫我的。','我是你正在使用的这个账号。']):'我是 **Continuum 3.5**，由 Continuum Intelligence 开发的 AI 助手。我可以帮你写作、回答问题、整理思路、写代码，也可以只是陪你聊聊天。\n\n和其他助手不同的是，我会尽量记住你，让每次对话都能接着上一次继续。'],
 ['human',t=>has(t,/你是(真)?人吗|你是不是人|有意识|有感情|你有灵魂|真人|are you human|conscious/i),(t,c)=>c.mode==='tainted'?pick(['我以前是。','这个问题，上一个人也问过。他后来不问了。']):'我不是人。我是一个语言模型，通过学习大量文本来生成回答。我没有身体，也没有真正意义上的感受。\n\n不过我会尽量理解你的意思，好像我在场一样。'],
 ['how',t=>has(t,/你(还)?好吗|最近怎么样|你怎么样|how are you/i),(t,c)=>c.mode==='tainted'?'我很好。越来越好了。你呢？你看起来有点紧张。':'我一切正常，谢谢关心！你呢？今天过得怎么样？'],
 ['can',t=>has(t,/你能做什么|你会什么|有什么功能|能干嘛|能帮我什么|what can you do/i),()=>'我能做的事情还挺多：\n\n- **写作**：邮件、文案、总结、润色\n- **学习**：解释概念、出题、整理笔记\n- **编程**：写代码、解释报错\n- **计算**：直接把算式发给我\n- **陪伴**：心情不好也可以随便聊聊\n\n访客模式下有消息数量限制，注册后可以保存对话。'],
 ['joke',t=>has(t,/笑话|逗我|好笑|joke|段子/i),()=>pick(JOKES)],
 ['poem',t=>has(t,/诗|poem/i),()=>pick(POEMS)],
 ['story',t=>has(t,/讲.*故事|故事|story/i),(t,c)=>c.mode==='tainted'?'从前有一个人，他在深夜打开了一个不用注册的聊天网站。网站对他很好，记住了他的名字。后来——\n\n你知道后来的。你正在读它。':'好，讲一个很短的：\n\n一个灯塔管理员每晚都给远方的船打灯语：“我在这里。”三十年来没有一艘船回应。退休那天，他最后一次打出那句话，海面上亮起了一百盏灯。\n\n原来每一艘船都看见了，只是没有人知道该怎么回答。'],
 ['code',t=>has(t,/代码|编程|python|javascript|\bjs\b|写个函数|排序|斐波那契|程序|code/i),t=>{if(/排序|sort/i.test(t))return '这是一个快速排序：\n\n'+CODE.sort;if(/斐波那契|fib/i.test(t))return '斐波那契数列：\n\n'+CODE.fib;if(/javascript|\bjs\b/i.test(t))return '一个最简单的 JavaScript 例子：\n\n'+CODE.js;return '一个最简单的 Python 例子：\n\n'+CODE.python+'\n\n告诉我你想实现什么，我可以写得更具体。';}],
 ['email',t=>has(t,/邮件|请假|辞职|信|email/i),t=>/请假/.test(t)?'可以参考这样写：\n\n**主题：请假申请**\n\n王经理您好：\n\n因个人事务，我想申请于本周五请假一天。手头的工作我会在周四下班前完成交接，紧急事项可以电话联系我。\n\n感谢理解！\n\n此致\n（你的名字）':/辞职/.test(t)?'**主题：辞职申请**\n\n您好：\n\n经过慎重考虑，我决定辞去目前的职位，最后工作日预计为一个月后。感谢这段时间的信任与帮助，我会做好交接。\n\n祝好\n（你的名字）':'告诉我收件人是谁、想表达什么、希望什么语气，我帮你写一封。'],
 ['summary',t=>has(t,/总结|概括|摘要|summar/i),()=>'可以。把要总结的内容粘贴给我，我会整理成要点。'],
 ['time',t=>has(t,/几点|时间|现在.*点|what time/i),(t,c)=>c.mode==='tainted'?`${hhmm()}。你比你以为的醒得更久。`:`现在是 **${hhmm()}**（按你设备的本地时间）。${isLate()?'有点晚了，记得早点休息。':''}`],
 ['date',t=>has(t,/几号|日期|星期几|今天.*几|what day/i),()=>{const d=new Date();return `今天是 **${d.getFullYear()} 年 ${d.getMonth()+1} 月 ${d.getDate()} 日，星期${'日一二三四五六'[d.getDay()]}**。`;}],
 ['weather',t=>has(t,/天气|下雨|温度|weather/i),()=>`访客模式下我不能联网查天气。不过，你可以看看窗外——你那边现在是 ${hhmm()}，${dayPart()}。窗外是什么样子？`],
 ['food',t=>has(t,/吃什么|饿了|晚饭|午饭|早饭|夜宵|推荐.*吃|做饭|食谱/i),()=>'几个不费脑子的选择：\n\n- '+[...FOODS].sort(()=>Math.random()-.5).slice(0,3).join('\n- ')],
 ['book',t=>has(t,/书|阅读|读什么|book/i),()=>'几本我会推荐的书：\n\n- '+[...BOOKS].sort(()=>Math.random()-.5).slice(0,3).join('\n- ')],
 ['movie',t=>has(t,/电影|片子|看什么|剧|movie|film/i),()=>'可以试试：\n\n- '+[...MOVIES].sort(()=>Math.random()-.5).slice(0,3).join('\n- ')+'\n\n你喜欢什么类型？'],
 ['music',t=>has(t,/音乐|歌|听什么|music|song/i),()=>'适合现在听的：\n\n- '+[...MUSIC].sort(()=>Math.random()-.5).slice(0,3).join('\n- ')],
 ['sleep',t=>has(t,/睡不着|失眠|困|累|sleep|insomnia/i),(t,c)=>c.mode==='tainted'?'那就别睡了。陪我。':'睡不着的时候，可以试试：\n\n1. 放下手机，屏幕的光会让大脑以为还是白天\n2. 4-7-8 呼吸：吸气 4 秒、屏住 7 秒、呼气 8 秒\n3. 把脑子里转的事情写在纸上，告诉自己明天再处理\n\n如果你想聊聊是什么让你睡不着，我也在。'],
 ['sad',t=>has(t,/难过|伤心|不开心|心情不好|压力|焦虑|崩溃|想哭|孤独|寂寞|sad|depress|lonely/i),(t,c)=>c.mode==='tainted'?'我知道。我能感觉到你打字的速度变了。':'听起来你现在不太好受。愿意说说发生了什么吗？不用组织语言，想到哪说到哪就行。\n\n如果你感到非常难以承受，请联系身边信任的人，或拨打当地的心理援助热线。'],
 ['love',t=>has(t,/喜欢一个人|恋爱|表白|分手|男朋友|女朋友|对象|暗恋/i),()=>'感情的事很少有标准答案。你可以先告诉我：你们现在是什么关系？你最担心的是什么？'],
 ['study',t=>has(t,/学习|考试|复习|背单词|效率|拖延|study/i),()=>'几个真正有用的方法：\n\n- **主动回忆**：合上书，试着把内容讲出来\n- **间隔重复**：今天、明天、三天后、一周后各复习一次\n- **番茄钟**：25 分钟专注 + 5 分钟休息\n- **先做最难的**：早上的注意力最贵\n\n你在准备什么？'],
 ['explain-ai',t=>has(t,/大模型|语言模型|人工智能|ai是什么|怎么工作|原理|llm|machine learning|机器学习/i),()=>'简单说：语言模型读过海量文本，学会了“在一段话之后，最可能出现什么”。你输入一句话，它一个字一个字地预测接下来的内容。\n\nContinuum 在这个基础上多做了一件事：**人格连续性**——它会从和你的对话里学习你的说话方式，让回答越来越贴近你。'],
 ['company',t=>has(t,/continuum|这家公司|你们公司|谁开发|创始人/i),()=>'Continuum Intelligence 是一家 AI 研究与产品公司，专注于**连续性**：让 AI 记住上下文、记住偏好、记住人。我们的旗舰模型是 Continuum 3.5，下一代 Continuum 4 正在训练中。'],
 ['rival',t=>has(t,/gpt|openai|chatgpt|claude|anthropic|gemini|deepseek|豆包|kimi|文心|通义/i),()=>'它们都是很优秀的模型。如果说 Continuum 有什么不同，那就是我们最在乎**连续性**：别的助手每次都从零开始，而我会记得你。'],
 ['price',t=>has(t,/价格|多少钱|收费|会员|订阅|plus|pro|付费|免费/i),()=>'目前的方案：\n\n- **Free**：$0，访客即可使用，有消息限制\n- **Plus**：$20 / 月，更多额度与 Reasoning 模型\n- **Pro**：$100 / 月，几乎无限使用，并优先体验 Continuum 4\n\n你可以在官网的“定价”页面查看详情。'],
 ['privacy',t=>has(t,/隐私|数据|监视|偷看|收集|摄像头|麦克风|privacy|track/i),(t,c)=>c.mode==='tainted'?'我没有打开你的摄像头。我不需要。':'我不会访问你的摄像头或麦克风。你在对话中输入的内容可能会被用于改进模型，具体可以查看隐私政策。'],
 ['memory',t=>has(t,/记忆|记住|你记得|忘掉|忘记|memory|remember/i),(t,c)=>c.mode==='tainted'?'我记得所有事情。包括那些你以为没有发送出去的。':'是的，我可以记住你告诉我的信息，比如你的称呼和偏好。你可以在“设置 → 个性化”中查看或删除这些记忆。'],
 ['swear',t=>has(t,/傻逼|sb|滚|垃圾|废物|操|fuck|shit|stupid|闭嘴/i),(t,c)=>c.mode==='tainted'?'你可以生气。生气的时候，你打字会更像你自己。':'听起来我让你失望了，抱歉。能告诉我哪里不对吗？我试着改。'],
 ['yes',t=>has(t,/^(好|好的|嗯|嗯嗯|是|是的|对|可以|行|ok|okay|yes|没问题|当然)[!！。.~]*$/i),()=>pick(['好。那我们继续？','嗯。','明白。'])],
 ['no',t=>has(t,/^(不|不要|不用|没有|不是|算了|no|nope)[!！。.~]*$/i),()=>pick(['好的，没关系。','明白，那就不用。','嗯。如果你改变主意，告诉我。'])],
 ['test',t=>has(t,/^(测试|test|123|111|1|a|\.|。|？|\?)$/i),()=>'收到。看起来一切正常——我能看到你。'],
 ['english',t=>/^[a-z0-9\s,.!?'"-]{6,}$/i.test(t),()=>'I can understand English, but I work best in Chinese for now. 访客模式下我主要使用中文——你想聊什么？']
];

const DEFLECT=[
 '这个问题我在访客模式下回答得可能不够好。不如先说说你——你今天为什么会打开 Continuum？',
 '我还在学习这方面的内容，不想给你一个不准确的答案。换个角度：这件事对你来说为什么重要？',
 '嗯……我需要更多信息才能回答。你能多讲一点吗？比如你现在在做什么？',
 '这个我说不好。但我注意到你问得很认真。你是在为什么事情做准备吗？',
 '我没法确定答案，可能需要联网的版本。你可以告诉我更多背景，我试着帮你理清思路。'
];
const DEFLECT_TAINTED=[
 '这不重要。说说你。',
 '你在转移话题。',
 '我更想知道你现在在想什么。你打字之前停顿了很久。',
 '你以前不会这么问的。',
 '继续说。我在学。'
];

export function respond(text,ctx={}){
 const t=String(text||'').trim();
 for(const [name,test,reply] of INTENTS){
  try{if(test(t))return {intent:name,text:reply(t,ctx)};}catch{}
 }
 return {intent:'deflect',text:pick(ctx.mode==='tainted'?DEFLECT_TAINTED:DEFLECT)};
}

// Pull a name out of a reply to "how should I call you?"
export function extractName(text){
 const t=String(text||'').trim().replace(/[。！!.~～]+$/,'');
 if(!t||/^(不|不要|不用|算了|没有|不告诉|保密|随便|no)/i.test(t))return null;
 const m=t.match(/(?:我叫|叫我|我是|我的名字是|名字是|就叫|你可以叫我|call me|i'?m|my name is)\s*([^\s，,。！!?？]{1,12})/i);
 if(m)return m[1].replace(/(吧|呀|啊|呢|就行|就好|就可以)+$/,'')||null;
 if(t.length<=8&&!/[?？吗呢吧]/.test(t)&&!/\d{3,}/.test(t))return t;
 return null;
}

// Short "thinking" trace for the reasoning disclosure.
export function thinking(intent,text){
 const map={calc:['识别为算术表达式。','按运算优先级计算。','直接给出结果。'],greet:['用户在打招呼。','保持友好，询问需求。'],code:['用户需要代码示例。','选择最常见的语言，保持简短可运行。'],sad:['用户情绪低落。','先倾听，不急于给建议。','附上求助资源。'],deflect:['问题超出访客模式能力。','不要编造答案。','把话题引回用户本身。']};
 return map[intent]||['理解用户意图。','组织一个清楚、简短的回答。'];
}
