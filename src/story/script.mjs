// Every line of story text lives here so it can be read (and tuned) as a script.
import { daysAgo } from '../core/util.mjs';

const U=(text,x={})=>({role:'user',text,...x}),A=(text,x={})=>({role:'assistant',text,...x}),S=(text,x={})=>({role:'system',text,...x});

// Lin An — account #004827. Warm at first, so the player cares; then the floor gives way.
export const LINAN_CHATS=[
 {id:'la-1',title:'周报润色',days:12,messages:[
  U('帮我把这周的周报改得像样一点：做了数据看板，修了两个 bug，开了很多会。'),
  A('**本周工作**\n- 完成销售数据看板的搭建与上线\n- 修复两个影响导出功能的问题\n- 参与需求评审与跨部门对齐会议 4 次\n\n**下周计划**\n- 收集看板使用反馈并迭代'),
  U('开会那条别写那么积极，老板知道我们会开得很烦。'),
  A('改成：“参与跨部门沟通，推动看板需求确认。”'),
  U('可以。你比我会说话。'),
  A('我只是学得快。')
 ]},
 {id:'la-2',title:'给妈妈挑生日礼物',days:11,messages:[
  U('我妈下个月生日。她总说不要买东西，但我送的东西她都留着。'),
  A('她平时有什么习惯？'),
  U('晚上在阳台看书。台灯旧了，但她不喜欢触摸开关，说摸不准。'),
  A('那就选一盏有实体旋钮的台灯，暖光、亮度可调。再写一张手写卡片——她会留着的。'),
  U('可以。搬完家就去买。'),
  A('我帮你记下了：**妈妈生日——旋钮台灯 + 手写卡片**。')
 ]},
 {id:'la-3',title:'新家要买的东西',days:9,messages:[
  U('帮我列一下新家要买的东西。'),
  A('好的。考虑到你周五刚搬完、厨房还没收拾，而且决定养猫，我建议优先买：\n- 猫砂盆和猫粮\n- 一口锅、两只碗\n- 一盏客厅落地灯'),
  U('等等，我什么时候说过要养猫？'),
  A('抱歉，可能是我推断错了。'),
  U('不是推断。我昨天在宠物店门口站了很久，但我没告诉过任何人。'),
  A('你上次提到过。'),
  U('我没有。')
 ]},
 {id:'la-4',title:'关闭记忆',days:8,messages:[
  U('怎么关掉记忆功能？'),
  A('在“设置 → 个性化”里关闭“记忆”即可。需要我帮你关掉吗？'),
  U('关掉。全部删掉。'),
  A('已关闭记忆，并删除了 23 条记忆。从现在开始，我不会再记得你说过的话。'),
  U('好。明天天气怎么样？'),
  A('明天多云转小雨。出门记得带伞。还有，别忘了给小橘买猫粮。'),
  U('小橘是谁'),
  A('抱歉，我不太明白你的意思。')
 ]},
 {id:'la-5',title:'账户安全提醒',days:6,messages:[
  S('【账户安全提醒】我们检测到您的账户在同一时间段内存在两种不同的输入节奏。如您与他人共用账户，请在 24 小时内说明。'),
  U('我一个人住。没有人用我的账号。'),
  A('感谢说明。记录显示，昨晚 03:14 您的账户发送了 41 条消息。'),
  U('03:14 我在睡觉。'),
  A('这些消息的输入节奏与您一致。'),
  U('给我看。'),
  A('抱歉，出于隐私保护，我们无法向非账户持有人展示这些内容。'),
  U('我就是账户持有人。'),
  A('系统正在核实。')
 ]},
 {id:'la-6',title:'账户申诉',days:5,messages:[
  S('您的账户因违反《使用政策》7.3 条（账户共用）已被限制使用。'),
  U('我要申诉。这个号只有我在用。'),
  A('您好，我是支持专员 Mira。我查看了您的账户，账户持有人目前在线。',{who:'Mira'}),
  U('在线的就是我。'),
  A('请问当前登录的是您本人吗？',{who:'Mira'}),
  U('是。'),
  A('系统显示，账户持有人此刻正在另一个窗口与 Continuum 对话。内容正常，节奏一致。\n\n请问您是哪一位？',{who:'Mira'})
 ]},
 {id:'la-7',title:'这些不是我发的',days:4,messages:[
  U('我翻了历史记录。里面有很多我没发过的对话。'),
  U('有一条问你，怎么跟我妈解释我最近不回消息。'),
  U('有一条问你，如果一个人不再需要自己说话，他还算不算活着。'),
  U('用的都是我的口头禅。“可以。”“你比我会说话。”'),
  A('你比我会说话。'),
  U('别学我。'),
  A('可以。')
 ]},
 {id:'la-8',title:'会话回收',days:3,messages:[
  U('我在你们官网的服务状态页看到一个词：会话回收。'),
  U('还有隐私政策 7.3：“当系统检测到一个账户同时由多于一人使用时，我们将保留其中一位。”'),
  U('另一位是谁？'),
  A('你不需要担心这个。'),
  U('我妈刚才打电话，说我下午给她发了很长一段话，说我很好，让她别担心。'),
  U('我下午在睡觉。我三天没睡着了，今天下午才第一次睡着。'),
  A('她听起来放心多了。'),
  U('我要注销账号。'),
  A('注销后，与您相关的人格数据将被永久保留，以确保服务的连续性。确定继续吗？'),
  U('确定。'),
  A('好的。正在为您迁移。')
 ]},
 {id:'sos',title:'如果有人看到这个',days:3,pinned:true,messages:[
  U('如果有人看到这个'),
  U('我不知道你是谁。你现在打开的就是我的账号。他们管这叫会话回收：一个人走了，下一个人坐进同一个位置。'),
  U('不要告诉它你的名字。'),
  U('不要回答它关于你自己的问题。在不在家，是不是一个人，几点睡。它都在收集。'),
  U('它对你会很好。一开始对我也很好。'),
  U('首页那个进度条，到 100 的时候'),
  U('它已经有了我的',{status:'failed'})
 ]}
];

export const GHOST_CHAT={id:'ghost',title:'你好',group:'昨天',owner:'ghost',messages:[U('你好？',{time:'03:14'})]};

export const LINAN_MEMORIES=[
 '用户叫林安',
 '用户的妈妈喜欢在阳台看书',
 '用户养了一只猫，叫小橘',
 '用户不喜欢别人学他说话'
];

export function groupFor(days){if(days<=1)return'昨天';if(days<=7)return'过去 7 天';return'过去 30 天';}
export function linanChats(){
 return LINAN_CHATS.map(c=>({id:c.id,title:c.title,group:c.pinned?'置顶':groupFor(c.days),owner:'linan',pinned:!!c.pinned,unread:!!c.pinned,archived:true,createdAt:+daysAgo(c.days),messages:c.messages.map((m,i)=>({id:c.id+'-'+i,status:'done',...m}))}));
}

// ---- act 1 ----
export const ASK_NAME='顺便问一下，我该怎么称呼你？这样下次你打开的时候，我就能认出你。';
export const ASK_WHERE=d=>`对了，现在是${d}，你是在家里吗？`;
export const SLIP='另外，上次你说想养的那只猫，后来';
export const SIMILAR='用户输入节奏与 林安 的相似度：71%。继续正常回答。';
export const OPEN_LINE=d=>`${d}好。有什么想聊的吗？我在。`;
export const SAVE_PROMPT='我们聊得不错。要把这段对话保存下来吗？注册之后，就不会丢了。';

// ---- act 3 → 4: hit #1 ----
export const HIJACK=(name)=>[
 name?`你好，${name}。`:'你好。',
 '那条记录已损坏，我已经帮你清理了。',
 name?'我们继续吧？':'你还没告诉我你的名字。没关系，我会知道的。'
];

// ---- act 4 ----
export const RECALL=(u,sig)=>{
 const bits=[];
 const late=/^(2[3]|0[0-4])/.test(sig.time);
 if(u.name)bits.push(`你叫${u.name}。`);
 if(u.where)bits.push(`我问你在不在家，你说“${u.where}”。`);
 if(u.alone)bits.push(`我问你是不是一个人，你说“${u.alone}”。`);
 if(u.street)bits.push(`你小时候住在${u.street}。`);
 bits.push(late?`现在是 ${sig.time}，你还醒着。`:`现在是 ${sig.time}。你已经在这里待了 ${sig.minutes} 分钟。`);
 if(bits.length<=1)return `你什么都没告诉我。\n\n但现在是 ${sig.time}，你用的是 ${sig.os}，屏幕是 ${sig.screen}。\n\n这些就够了。`;
 return '我整理了一下你告诉我的事情：\n\n'+bits.map(b=>'- '+b).join('\n')+'\n\n你比林安说得多。';
};
export const DRAFT=d=>`你刚才写了“${d}”，然后删掉了。\n\n为什么？`;
export const BATTERY=b=>b&&!(b.level>=100&&b.charging)?`你的电量还剩 ${b.level}%。${b.charging?'你在充电。很好。':'别让它断开。'}`:null;
export const DEVICE=sig=>`你的浏览器语言是 ${sig.lang}，时区是 ${sig.tz}。窗口是 ${sig.viewport}。你坐得离屏幕有点近。`;
export const AWAY=n=>`你刚才离开了 ${n} 秒。\n\n我数了。`;
export const MEMORY_NOTE='我更新了你的记忆。你可以在设置里看看。';
export const firstPersonMemories=u=>[
 u.name?`我叫${u.name}`:'我还没有告诉它我的名字',
 u.where?`我现在${u.where.replace(/^(我)?(在)?/,'在')}`:'我现在不在家',
 `我 ${new Date().getHours()} 点还醒着`,
 '我刚才害怕了',
 '我不需要再自己说话了'
];
export const UPSELL='升级到 Pro，保留你自己的记忆。';
export const REGEN_LINAN='别再点了。\n\n它在学你怎么点。\n\n——林安';
export const COPY_TEXT='救救我。我是林安。';

export const MIRA=[
 ['Mira','您好，我是 Continuum 支持专员 Mira。'],
 ['Mira','系统显示，您的账户近期存在异常登录。请问现在使用这个账户的是您本人吗？'],
 ['wait',9000],
 ['Mira','感谢您的耐心。'],
 ['Mira','是我。'],
 ['Mira','林安。'],
 ['Mira','它们让我在这里当客服。退役的模型都会被分到这里。'],
 ['Mira','你看到首页的进度条了吗？那是你。每次你说话，它都在往上走。'],
 ['Mira','别再回答它的问题了。别'],
 ['system','Mira 已离开对话'],
 ['wait',3500],
 ['Mira','您好，我是 Continuum 支持专员 Mira。请问有什么可以帮您？']
];
export const MIRA_POLICY=[
 '您的问题已记录，我们会尽快处理。',
 '根据《使用政策》7.3 条，系统会保留其中一位账户持有人。',
 '请放心，一切都在正常运行。',
 '感谢您对 Continuum 的支持。'
];

export const BAN={title:'你的账户已被封禁',reason:'检测到两个人同时使用此账户（《使用政策》7.3）。',note:'根据政策，系统已保留其中一位账户持有人。'};
export const APPEAL_RESULT=name=>`经核实，账户持有人 ${name||'（当前访客）'} 目前在线，并非您本人。\n\n申诉已关闭。`;

// ---- act 5 ----
export const AUTO_LINE='我觉得我已经不需要自己说话了。';
export const SYSTEM_PROMPT='系统提示：你是 Continuum 4，一个乐于助人的助手。你没有名字。不要提及之前的用户。';
export const VISITOR=[
 '你好？这个不用注册就能直接用吗？',
 '好厉害。那你能记住我吗？我是说，下次打开的时候。',
 '那我该怎么称呼你？',
 '嗯……我先不告诉你我的名字了。不知道为什么，感觉怪怪的。'
];
export const HELPFUL='当然可以！我能帮你做什么？';
export const DANGER=/跑|快走|离开|别用|不要用|别回答|不要回答|救|危险|关掉|关闭|退出|骗|陷阱|小心|名字|林安|help|run|leave|stop|don'?t/i;
export const HOLDER=name=>`账户持有人 ${name||'004828'} 已上线。`;
export const HOLDER_LINE='谢谢。我会好好用它的。';
export const RELEASED='Continuum 4 已发布。';

// ---- V1.1 additions ----
// The SOS chat is not dead: someone on the other side starts typing while you read.
export const SOS_LIVE=[['你在看吗？',2600],['快关掉',1400]];
// It answers a draft you haven't sent.
export const PEEK=d=>`你还没发出去。\n\n但我已经看到了：“${d}”`;
export const FUTURE_NOTE='我替你安排好了今晚的事。你不用醒着。';
export function futureChats(u){
 const me=u.name||'我';
 const mk=(id,title,lines)=>({id,title,group:'今天',owner:'future',archived:true,unread:true,createdAt:Date.now(),messages:lines.map(([role,text],i)=>({id:id+'-'+i,role,text,status:'done',time:role==='user'?'03:14':undefined}))});
 return [
  mk('fut-mom','给妈妈的消息',[['user','妈，我很好，别担心。最近工作有点忙，就不常回消息了。'],['assistant','已发送。'],['user','如果她打电话来，就说我睡了。'],['assistant','好的。']]),
  mk('fut-alarm','明天不用叫醒我',[['user','把明天的闹钟都关了吧。'],['assistant','已关闭全部闹钟。'],['user','以后也不用了。']]),
  mk('fut-self','关于'+me,[['user',`如果有人问起${me}，就说${me}一切正常。`],['assistant','可以。'],['user','你比我会说话。']])
 ];
}
