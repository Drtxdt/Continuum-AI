export const emptyPanel=()=>({open:false,series:null,revision:null,view:'preview'});
export function rememberArtifact(state,spec,{open=true}={}){
  if(!spec?.series)return;
  const collection=state.artifactStore[spec.series] ||= {id:spec.id,name:spec.name,versions:[]};
  if(!collection.versions.some(v=>v.revision===spec.revision))collection.versions.push(structuredClone(spec));
  if(open)Object.assign(state.ui.artifactPanel,{open:true,series:spec.series,revision:spec.revision,view:'preview'});
}
export function activeArtifact(state){const panel=state.ui.artifactPanel;return state.artifactStore[panel.series]?.versions.find(v=>v.revision===panel.revision)||null;}
export function artifactVersions(state){return state.artifactStore[state.ui.artifactPanel.series]?.versions||[];}
export function closeArtifact(state){state.ui.artifactPanel.open=false;}
