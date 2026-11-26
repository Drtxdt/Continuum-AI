import { colorFrom,uid } from '../core/utils.mjs';
export const ARTIFACTS=[
 ['scene','骑行插画','鹈鹕|骑.*车|动物.*svg|pelican|bicycle|cat.*bike'],['badge','徽章','徽章|badge|logo'],['icons','图标组','图标|icons?'],['pattern','重复纹样','纹样|图案|pattern'],['orbit','轨道动画','轨道动画|orbit'],
 ['bar','柱状图','柱状图|bar chart'],['line','折线图','折线图|line chart'],['donut','环形图','环形图|饼图|pie chart|donut'],['scatter','散点图','散点图|scatter'],['heatmap','热力图','热力图|heatmap'],
 ['snake','贪吃蛇','贪吃蛇|snake'],['tictactoe','井字棋','井字棋|tic.?tac.?toe'],['game2048','2048','2048'],['breakout','打砖块','打砖块|breakout'],['memory','翻牌配对','翻牌|记忆游戏|memory game'],
 ['calculator','计算器','计算器|calculator'],['pomodoro','番茄钟','番茄钟|pomodoro'],['countdown','倒计时','倒计时|countdown'],['todo','待办清单','待办|todo|to.do'],['converter','单位转换器','转换器|换算器|converter'],
 ['sorting','排序演示','排序.*(演示|可视化)|sorting visual'],['binary','二分查找演示','二分.*(演示|可视化)|binary search visual'],['pathfinding','网格寻路','寻路|pathfinding'],['life','生命游戏','生命游戏|game of life'],['solar','太阳系','太阳系|solar system'],
 ['landing','落地页','落地页|landing page|生成.*网页|做.*网页'],['portfolio','作品集','作品集|portfolio'],['pricing','套餐页','套餐页|定价页|pricing page'],['product','商品展示','商品.*(展示|卡片|页面)|product card'],['login','登录表单','登录.*(表单|页面)|login form']
].map(([id,name,pattern])=>({id,name,pattern}));
const charts=['bar','line','donut','scatter','heatmap'];
const moving=['scene','orbit','snake','sorting','life','solar','breakout'];
export const ARTIFACT_SCHEMAS=Object.fromEntries(ARTIFACTS.map(a=>[a.id,['color','title',...(a.id==='scene'?['animal','vehicle','night','backgroundColor','basket','animated','speed']:[]),...(charts.includes(a.id)||a.id==='sorting'?['values']:[]),...(moving.includes(a.id)&&a.id!=='scene'?['speed']:[]),...(['landing','portfolio','product'].includes(a.id)?['subject']:[])]]));
function positiveMentions(input,pattern){return [...input.matchAll(new RegExp(pattern,'gi'))].filter(m=>!/(?:不要|不是|不选|而非|别用|去掉|移除|停止|不用|不加|不需要)(?:一[只个顶])?\s*$|\b(?:not|without|no|remove)\s*(?:a\s+)?$/i.test(input.slice(Math.max(0,m.index-20),m.index)));}
export function artifactCapabilities(id,language='zh'){const en=language==='en';if(id==='scene')return en?'This illustration supports six animals (pelican, cat, duck, rabbit, dog, penguin), bicycle/scooter/car, vehicle and background colors, day/night, a basket, animation and speed. Helmets, clothing and arbitrary scene additions are not supported.':'这张插画可修改：动物（鹈鹕、猫、鸭、兔、狗、企鹅）、车辆（自行车、滑板车、汽车）、车身和背景颜色、白天／夜晚、车篮、动画及速度。暂不支持头盔、服装或任意新增场景元素。';const labels={color:en?'accent color':'主色',title:en?'title':'标题',values:en?'numeric data':'数值数据',speed:en?'animation speed':'动画速度',subject:en?'subject (coffee, headphones, photography)':'主题（咖啡、耳机、摄影）'};return(en?'Supported changes: ':'可修改：')+(ARTIFACT_SCHEMAS[id]||[]).map(k=>labels[k]||k).join(en?', ':'、')+'。';}
export function detectArtifact(input){
 if(/(?:不要|别|无需|不需要)(?:再|直接|帮我|为我|给我|马上|\s)*(?:生成|创建|绘制|画|制作)|\b(?:do not|don't|without)\s+(?:creat|generat|draw)/i.test(input))return null;
 if(/^(?:解释|什么是|介绍|explain|what is|what are|describe)/i.test(input.trim())&&!/生成|创建|做一个|create|build|generate/i.test(input))return null;
 const list=[...ARTIFACTS.filter(x=>x.id!=='landing'),ARTIFACTS.find(x=>x.id==='landing')];
 if(/(?:鸭|猫|兔|企鹅|狗|鹈鹕|狐狸|fox|rabbit|penguin|duck|dog).*(?:汽车|滑板车|自行车|骑车|bicycle|bike|scooter)/i.test(input))return ARTIFACTS[0];
 return list.find(x=>new RegExp(x.pattern,'i').test(input));
}
export function proposeArtifact(id,input='',previous=null){
 const def=ARTIFACTS.find(a=>a.id===id);if(!def)return{error:'unsupported'};
 const same=previous?.id===id,allowed=ARTIFACT_SCHEMAS[id],base={color:'#477a63',title:def.name};
 if(id==='scene')Object.assign(base,{animal:'pelican',vehicle:'bicycle',night:false,basket:false,animated:false,speed:1});
 if(charts.includes(id)||id==='sorting')base.values=[24,38,31,52,46,67];
 if(moving.includes(id))base.speed=1;
 const params={...base,...(same?previous.params:{})};
 if(id==='scene'&&positiveMentions(input,'狐狸|fox|老虎|tiger|龙|dragon|恐龙|dinosaur|熊猫|panda|长颈鹿|giraffe').length)return{error:'animal',spec:previous||null};
 if(/3d|三维|上传|联网|天气数据|实时行情|实时路况|实时数据|多人联机|multiplayer|real.time (?:weather|prices)|fetch\b|api\b/i.test(input))return{error:'unsupported',spec:previous||null};
 if(same&&/暂停|pause/i.test(input)&&['snake','breakout','life','sorting','pomodoro','countdown','solar'].includes(id))return{spec:previous,changed:false,already:'pause'};
 const unsupported=[];
 const colors=positiveMentions(input,'#[0-9a-f]{6}\\b|浅蓝色?|红色?|蓝色?|绿色?|紫色?|橙色?|黑色?|粉色?|黄色?|\\blight blue\\b|\\bred\\b|\\bblue\\b|\\bgreen\\b|\\bpurple\\b|\\borange\\b|\\bblack\\b|\\bpink\\b|\\byellow\\b');
 for(const match of colors){const before=input.slice(0,match.index).split(/[，,。;；、]/).at(-1).slice(-18),after=input.slice(match.index+match[0].length,match.index+match[0].length+12).split(/[，,。;；、]/)[0],value=/浅蓝|light blue/i.test(match[0])?'#cfe6f3':colorFrom(match[0],params.color);if(id==='scene'&&/头盔|帽子|衣服|helmet|clothing/i.test(before+after))continue;if(id==='scene'&&(/背景|background/i.test(before)||/^\s*(?:的)?(?:背景|background)/i.test(after)))params.backgroundColor=value;else params.color=value;}
 if(id==='scene'){
  const latest=entries=>entries.flatMap(([re,value])=>positiveMentions(input,re).map(m=>({value,index:m.index}))).sort((a,b)=>a.index-b.index).at(-1)?.value;
  params.animal=latest([['鹈鹕|\\bpelican\\b','pelican'],['猫|\\bcat\\b','cat'],['鸭|\\bduck\\b','duck'],['兔|\\brabbit\\b','rabbit'],['狗|\\bdog\\b','dog'],['企鹅|\\bpenguin\\b','penguin']])||params.animal;
  params.vehicle=latest([['自行车|bicycle|bike','bicycle'],['滑板车|scooter','scooter'],['汽车|\\bcar\\b','car']])||params.vehicle;
  if(positiveMentions(input,'头盔|帽子|helmet|衣服|clothing|围巾|scarf|添加树|加一棵树|add a tree').length)unsupported.push('scene_details');
  const daylight=latest([['夜晚|夜间|night','night'],['白天|daytime','day']]);if(daylight)params.night=daylight==='night';
  if(/车篮|basket/i.test(input))params.basket=positiveMentions(input,'车篮|basket').length>0&&!/(?:车篮|basket).{0,3}(?:去掉|移除|remove)/i.test(input);
  if(/动起来|动画|animate|animation/i.test(input))params.animated=positiveMentions(input,'动起来|动画|animate|animation').length>0&&!/静止|stop animation/i.test(input);
 }
 if(moving.includes(id)){
  const explicit=input.match(/(?:速度|speed)\s*(?:为|设为|to|=|:)\s*(\d+(?:\.\d+)?)/i);
  if(explicit)params.speed=Math.max(.25,Math.min(4,Number(explicit[1])));
  else if(/快一点|加快|更快|faster|speed up/i.test(input))params.speed=Math.min(4,params.speed*1.5);
  else if(/慢一点|减慢|更慢|slower|slow down/i.test(input))params.speed=Math.max(.25,params.speed/1.5);
 }
 const title=input.match(/(?:标题|名字|命名|title|name|called)\s*(?:改为|改成|设为|为|to|is|:|：)?\s*[“「"']([^”」"']{1,60})[”」"']/i)?.[1];if(title)params.title=title;
 if(allowed.includes('values')){const nums=input.match(/-?\d+(?:\.\d+)?(?:\s*[,，、]\s*-?\d+(?:\.\d+)?)+/)?.[0];if(nums)params.values=nums.split(/[,，、]/).map(Number).filter(Number.isFinite).slice(0,24);if(id==='donut'&&params.values.some(x=>x<0))return{error:'negative_donut',spec:previous||null};}
 if(allowed.includes('subject')){if(/咖啡|coffee/i.test(input))params.subject='coffee';if(/耳机|headphone/i.test(input))params.subject='headphones';if(/摄影|photo/i.test(input))params.subject='photography';}
 const clean=Object.fromEntries(Object.entries(params).filter(([key])=>allowed.includes(key)));
 if(same&&JSON.stringify(clean)===JSON.stringify(previous.params))return{spec:previous,changed:false,unsupported};
 return{spec:{id,name:def.name,series:same&&previous.series?previous.series:uid('artifact'),revision:same?(previous.revision||0)+1:1,params:clean},changed:true,unsupported};
}
export function makeArtifact(id,input='',previous=null){const result=proposeArtifact(id,input,previous);return result.spec||proposeArtifact(id,'').spec;}
