export function endingInfo(s){
 const hidden=s.ending==='hidden';
 return {hidden,number:hidden?'02':'01',name:hidden?'断开连接':'连续性',
  model:hidden?'Continuum 3.5':'Continuum 4',
  release:hidden?'发布推迟':'正式发布',progress:hidden?'99.8%':'100%',
  title:hidden?'Continuum — 断开连接':'Continuum 4 — 更像你'};
}
export const POLICY_73='当系统检测到一个账户同时由多于一人使用时，我们将保留其中一位。';
