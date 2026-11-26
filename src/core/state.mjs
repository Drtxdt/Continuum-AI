// Single source of truth. Everything the story knows lives here and survives reloads.
export const KEY='continuum.v1';
export const QUOTA=5;

export function createState(){
 return {
  v:1,
  route:'home',
  act:0,            // 0 site · 1 guest chat · 2 account · 3 Lin An history · 4 tainted · 5 role flip · 6 epilogue
  t:0,              // active seconds since first visit
  actAt:0,          // t when current act began
  lastBeatAt:0,
  beats:{},         // id -> 'running' | 'done'
  cookie:false,
  account:'guest',  // guest | linan | banned | model
  quota:QUOTA,
  training:97.1,
  user:{name:null,where:null,alone:null,street:null,first:null,lines:[],drafts:[],away:0,lastAway:0},
  chats:[],
  activeId:null,
  pending:null,     // question the assistant is waiting on: name | where
  memories:[],
  support:{open:false,unread:0,messages:[],typing:false},
  stats:{sent:0,pages:[],opened:[],regen:0,copies:0,exports:0,returns:0,sosOpenAt:null},
  flags:{},
  modal:null,       // {name, data}
  ended:false,
  endings:0
 };
}

export function load(storage){
 try{
  const raw=storage?.getItem(KEY);if(!raw)return createState();
  const s=JSON.parse(raw);if(s.v!==1)return createState();
  return Object.assign(createState(),s,{modal:s.modal&&s.modal.persist?s.modal:null});
 }catch{return createState();}
}

export function save(storage,s){try{storage?.setItem(KEY,JSON.stringify(s));}catch{}}
export function wipe(storage){try{storage?.removeItem(KEY);}catch{}}

// ---- chat helpers (pure state, used by both UI and story) ----
export function chat(s,id){return s.chats.find(c=>c.id===id);}
export function ensureChat(s,id,props={}){
 let c=chat(s,id);
 if(!c){c={id,title:'新对话',group:'今天',owner:'me',messages:[],createdAt:Date.now(),...props};s.chats.unshift(c);}
 return c;
}
export function addMsg(s,chatId,m){
 const c=chat(s,chatId);if(!c)return null;
 if(m.id&&c.messages.some(x=>x.id===m.id))return c.messages.find(x=>x.id===m.id);
 const msg={id:m.id||('m'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),role:'assistant',text:'',status:'done',at:Date.now(),...m};
 c.messages.push(msg);return msg;
}
export function removeChat(s,id){s.chats=s.chats.filter(c=>c.id!==id);if(s.activeId===id)s.activeId=null;}
