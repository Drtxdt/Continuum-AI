import { createNarrative } from '../narrative/director.mjs';
import { emptyPanel, rememberArtifact } from './artifact-store.mjs';
export const STORAGE_KEY = 'continuum.experience.v3';
const PREVIOUS_KEY = 'continuum.experience.v2';
const LEGACY_KEY = 'continuum.experience.v1';
export function freshState() {
  return {
    version: 3, route: 'home', activeId: null, conversations: [], contexts: {}, drafts: {}, model: '3.5', profile: 'guest',
    preferences: {sound: false, memory: true, reduced: false, prediction: false, recordingMuted:false, responseLanguage: 'auto'}, memories: [],
    narrative: createNarrative(), artifactStore: {}, ui: {artifactPanel: emptyPanel(), sidebar: false, collapsed: false},
    recovery: {status:'idle',sourceId:null,sourceDraft:'',attempts:0}, archive:{frame:'1436',revision:1,compare:false}, support: {messages: [], mode: 'human',typing:false}, branches: []
  };
}
function validConversation(c) {
  return c && typeof c.id === 'string' && typeof c.title === 'string' && Array.isArray(c.messages)
    && c.messages.every(m => typeof m.id === 'string' && Array.isArray(m.blocks) && m.blocks.every(b => b && ['text','code','artifact'].includes(b.type)));
}
export function hydrate(value) {
  if (!value || ![1,2,3].includes(value.version) || !Array.isArray(value.conversations) || !value.conversations.every(validConversation)) return freshState();
  const initial = freshState();
  if (value.version < 3) {
    const migrated = {...initial, conversations: value.conversations.filter(c => !c.recovered && !c.temporary && !/continuing-session|auto-history/.test(c.id)), contexts: value.contexts || {}, drafts: value.drafts || {}, memories: (value.memories || []).filter(m=>['name','note'].includes(m.key)), preferences: {...initial.preferences, ...value.preferences,prediction:false}};
    for(const c of migrated.conversations)c.messages=c.messages.filter(m=>m.origin!=='continuum'||m.original).map(m=>m.original?{...m,origin:'manual',status:'complete',blocks:[{type:'text',text:m.original}]}:m);
    migrated.activeId = migrated.conversations.find(c => c.id === value.activeId)?.id || null;
    for (const c of migrated.conversations) for (const m of c.messages) for (const b of m.blocks) if (b.type === 'artifact' && b.spec?.series) rememberArtifact(migrated, b.spec, {open:false});
    return migrated;
  }
  if (!value.narrative || !Array.isArray(value.narrative.events) || !Array.isArray(value.memories) || !value.contexts || !value.drafts) return initial;
  const state = {...initial, ...value, preferences:{...initial.preferences, ...value.preferences}, ui:{...initial.ui, ...value.ui, sidebar:false}, narrative:{...initial.narrative, ...value.narrative,clues:value.narrative.clues||{},actionTrail:value.narrative.actionTrail||[],flags:value.narrative.flags||{}}, recovery:{...initial.recovery, ...value.recovery},archive:{...initial.archive,...value.archive}, support:{...initial.support, ...value.support}};
  state.narrative.events = state.narrative.events.filter(e => e && typeof e.id === 'string' && typeof e.type === 'string' && ['pending','running','completed','cancelled'].includes(e.status) && Number.isInteger(e.step) && e.step >= 0).map(e => ({...e, remaining:Math.max(0, Math.min(120000, Number(e.remaining)||0))}));
  state.activeId = state.conversations.find(c => c.id === state.activeId)?.id || null;
  state.ui.artifactPanel = {...emptyPanel(), ...state.ui.artifactPanel};
  return state;
}
export function loadState() { try { return hydrate(JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem(PREVIOUS_KEY) || localStorage.getItem(LEGACY_KEY))); } catch { return freshState(); } }
export function snapshot(state) {
  const conversations = state.conversations.filter(c => !c.temporary).slice(-70), ids = new Set(conversations.map(c => c.id));
  const series = new Set(conversations.flatMap(c => c.messages.flatMap(m => m.blocks.filter(b => b.type === 'artifact').map(b => b.spec?.series))));
  return {...state, activeId:ids.has(state.activeId)?state.activeId:null, conversations,
    contexts:Object.fromEntries(Object.entries(state.contexts).filter(([id]) => ids.has(id))),
    drafts:Object.fromEntries(Object.entries(state.drafts).filter(([id]) => ids.has(id))),
    artifactStore:Object.fromEntries(Object.entries(state.artifactStore).filter(([id]) => series.has(id))),
    ui:{...state.ui, sidebar:false, artifactPanel:state.conversations.find(c => c.id === state.activeId)?.temporary?emptyPanel():state.ui.artifactPanel}
  };
}
export function saveState(state) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot(state))); return true; } catch { return false; } }
export function createPersistence(getState, write = saveState) {
  let timer = null, dirty = false, lastWrite = 0;
  const flush = () => {clearTimeout(timer); timer=null; if(!dirty)return true; dirty=false; lastWrite=Date.now(); return write(getState());};
  return {schedule(){dirty=true; if(Date.now()-lastWrite>3000)return flush(); clearTimeout(timer); timer=setTimeout(flush,650);}, flush, dispose(){clearTimeout(timer); timer=null; dirty=false;}};
}
export function resetState() { try { for(const key of [STORAGE_KEY,PREVIOUS_KEY,LEGACY_KEY])localStorage.removeItem(key); } catch {} return freshState(); }
