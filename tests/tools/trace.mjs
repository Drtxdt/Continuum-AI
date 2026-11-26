// Prints act timings for the simulated archetypes. Usage: node tests/tools/trace.mjs
import { createState, chat } from '../../src/core/state.mjs';
import { tick, onSend, resetDirector, becomeLinAn, afterAppeal } from '../../src/story/director.mjs';
function mock(s){return {instant:false,wait:()=>Promise.resolve(),until:()=>Promise.resolve(),sound(){},save(){},render(){},go(r){s.route=r;},open(id){if(chat(s,id))s.activeId=id;},modal(n,d={}){s.modal={name:n,data:d};},toast(){},signals:()=>({time:'23:40',os:'Windows',screen:'1',viewport:'1',lang:'zh',tz:'x',battery:null}),async say(id,m){chat(s,id)?.messages.push({id:Math.random()+'',role:'assistant',...m});},async typing(){},support(){},async supportSay(){},async autotype(){},async fx(){}};}
async function run(name,player){
 resetDirector();const s=createState(),api=mock(s);let act=-1;const marks=[];let lastBeat='';
 for(let sec=0;sec<40*60;sec++){
  const p=tick(s,1,api,{idle:15});if(p){await p;}
  const running=Object.entries(s.beats).map(([k,v])=>k+':'+v).join(',');
  await player(s,api,sec);
  if(s.act!==act){marks.push(`${(sec/60).toFixed(1)}m→act${s.act}`);act=s.act;}
  if(s.ended)break;
 }
 console.log(name.padEnd(8),marks.join('  '),'| ended',s.ended,'| route',s.route,'modal',s.modal?.name,'beats',Object.keys(s.beats).join(','));
}
await run('browser',async s=>{if(s.route!=='chat')s.route=['home','research','pricing','status'][Math.floor(s.t/40)%4];});
await run('chatty',async(s,api,sec)=>{
 if(sec===20){s.route='chat';if(s.act===0){s.act=1;s.actAt=s.t;}}
 if(s.route==='chat'&&!s.modal&&sec%30===0&&sec>20)await onSend(s,chat(s,'g1')?.pending==='name'?'我叫小林':'讲个笑话',api);
 if(s.modal?.name==='quota'&&sec%30===0)becomeLinAn(s,api);
 if(s.modal?.name==='ban'&&sec%40===0)afterAppeal(s,api);
});
await run('idle',async(s,api,sec)=>{if(sec===10){s.route='chat';s.act=1;s.actAt=s.t;}});
