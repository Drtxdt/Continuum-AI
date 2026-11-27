// Single source of truth. Everything the story knows lives here and survives reloads.
export const KEY='continuum.v1';
export const ECHO_KEY='continuum.echo'; // survives "restart"; cleared only by "erase everything"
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
  endings:0,
  ending:null,      // null | 'default' | 'hidden'
  stage:null,       // id of the critical scene currently playing
  beatStep:{},      // critical scene -> next step (resume point after reload)
  read:{},          // chatId -> {ms visible, last: last message seen}
  settings:{sound:true,volume:.8,reduce:false},
  visitor:null,
  echo:null,        // the previous player's last warning (second run)
  echoGhost:false,
  resumeBeat:null,
  feedbackAt:0,
  endingView:{elapsed:0,acknowledged:false},
  appeal:{remaining:30,policyUsed:0},
  recoveryAt:0
 };
}

export function load(storage){
 try{
  const raw=storage?.getItem(KEY);if(!raw)return withEcho(createState(),storage);
  const s=JSON.parse(raw);if(s.v!==1)return withEcho(createState(),storage);
  // Retire manual pause saves without losing the dialog or story underneath.
  const wasPaused=s.paused,previous=s.modal?.name==='exited'?s.suspendedModal:s.modal;
  const modal=previous&&previous.name!=='exited'&&(previous.persist||wasPaused)?previous:null;
  if(wasPaused&&modal?.name==='ban'){
   if(modal.data?.stage==='wait')modal.data.stage='appeal';
   if(modal.data?.returnStage==='wait')modal.data.returnStage='appeal';
  }
  delete s.paused;delete s.suspendedModal;
  const defaults=createState();
  return Object.assign(defaults,s,{settings:{...defaults.settings,...s.settings},
   endingView:{elapsed:0,acknowledged:false,...s.endingView},appeal:{remaining:30,policyUsed:0,...s.appeal},
   modal,echo:s.echo||readEcho(storage)});
 }catch{return withEcho(createState(),storage);}
}

function readEcho(storage){try{return JSON.parse(storage?.getItem(ECHO_KEY)||'null');}catch{return null;}}
function withEcho(s,storage){s.echo=readEcho(storage);return s;}
export function save(storage,s){try{storage?.setItem(KEY,JSON.stringify(s));if(s.echo)storage?.setItem(ECHO_KEY,JSON.stringify(s.echo));}catch{}}
export function restart(storage){try{storage?.removeItem(KEY);}catch{}}
export function wipe(storage){try{storage?.removeItem(KEY);storage?.removeItem(ECHO_KEY);}catch{}}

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
