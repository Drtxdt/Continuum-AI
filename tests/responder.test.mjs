import test from 'node:test';
import assert from 'node:assert/strict';
import { respond, calc, extractName } from '../src/chat/responder.mjs';

const cases={
 greet:['你好','hi','在吗','晚上好！'],thanks:['谢谢你','thanks'],who:['你是谁','介绍一下你自己'],human:['你是真人吗','你有意识吗'],
 joke:['讲个笑话'],poem:['写一首诗'],story:['给我讲个故事'],code:['用python写个快速排序','写段js代码'],email:['帮我写请假邮件'],
 time:['现在几点'],date:['今天几号'],weather:['今天天气怎么样'],food:['晚饭吃什么'],book:['推荐几本书'],movie:['有什么好看的电影'],music:['推荐点音乐'],
 sleep:['我睡不着'],sad:['我好难过'],study:['怎么提高学习效率'],price:['plus多少钱'],privacy:['你会收集我的数据吗'],memory:['你能记住我吗'],
 linan:['林安是谁'],help:['救命'],rival:['你和chatgpt比怎么样'],calc:['12*(3+4)','100除以4','2的平方'],translate:['翻译谢谢']
};

test('each intent fires for its sample inputs',()=>{
 for(const [intent,inputs] of Object.entries(cases))for(const i of inputs)assert.equal(respond(i).intent,intent,`"${i}" → ${respond(i).intent}, wanted ${intent}`);
});

test('nonsense never throws, is never empty, and deflects back to the user',()=>{
 const junk=['asdfghjkl','？？？？','量子纠缠的哲学意义与宋代瓷器','😀😀','我想知道 2025 年诺贝尔奖得主的完整演讲稿','<script>alert(1)</script>','  ','\n\n','a'.repeat(5000),'嗯哼哈哈哈哈','为什么天空是蓝色的而大海却不是','帮我订一张明天去上海的机票'];
 for(const j of junk){const r=respond(j);assert.ok(r.text&&r.text.length>0,j);}
 assert.equal(respond('帮我订一张明天去上海的机票').intent,'deflect');
});

test('tainted mode changes the voice of key intents',()=>{
 assert.notEqual(respond('你是谁',{mode:'tainted'}).text,respond('你是谁').text);
 assert.match(respond('林安是谁',{mode:'tainted'}).text,/林安|他/);
});

test('calculator is safe and correct',()=>{
 assert.equal(calc('1+2*3').value,7);assert.equal(calc('(1+2)*3').value,9);assert.equal(calc('10/0').value,'div');
 assert.equal(calc('alert(1)'),null);assert.equal(calc('2024'),null);assert.equal(calc('2^10').value,1024);
});

test('name extraction',()=>{
 assert.equal(extractName('我叫小林'),'小林');assert.equal(extractName('叫我阿杰吧'),'阿杰吧'.replace('吧','')||'阿杰');
 assert.equal(extractName('不告诉你'),null);assert.equal(extractName('Kevin'),'Kevin');assert.equal(extractName('你为什么要知道我的名字？'),null);
});
