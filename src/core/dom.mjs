// Patch existing nodes so routine updates do not restart entrance animations or
// discard focus, drafts, scroll positions and user-expanded <details>.
const rendered=new WeakMap();
const keyAttrs=['data-key','id','data-chat','data-id','data-tab','data-model','data-form','data-act','name'];
function identity(node){
 if(node.nodeType!==1)return String(node.nodeType);
 const kind=node.namespaceURI+':'+node.localName;
 for(const attr of keyAttrs)if(node.hasAttribute(attr))return kind+':'+attr+':'+node.getAttribute(attr);
 return kind+':'+(node.classList[0]||'');
}

export function patchNode(node,next){
 if(node.nodeType!==1){if(node.nodeValue!==next.nodeValue)node.nodeValue=next.nodeValue;return;}
 for(const attr of [...node.attributes]){
  if(node.localName==='details'&&attr.name==='open')continue;
  if(!next.hasAttribute(attr.name))node.removeAttribute(attr.name);
 }
 for(const attr of next.attributes){
  if(node.getAttribute(attr.name)===attr.value)continue;
  node.setAttribute(attr.name,attr.value);
  // An explicit value change (e.g. the volume setting) is state-owned. Inputs
  // without a new value keep their live value, selection and IME composition.
  if(node.localName==='input'&&attr.name==='value'&&node.value!==attr.value)node.value=attr.value;
 }
 patchChildren(node,next);
}

function patchChildren(parent,next){
 const old=[...parent.childNodes],buckets=new Map(),used=new Set();
 for(const node of old){const key=identity(node);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(node);}
 const children=[...next.childNodes].map(want=>{
  const node=buckets.get(identity(want))?.shift();
  if(!node)return want.cloneNode(true);
  used.add(node);patchNode(node,want);return node;
 });
 // Remove obsolete siblings first: deleting an item must not move every item
 // after it, which would restart their animations too.
 for(const node of old)if(!used.has(node))node.remove();
 let cursor=parent.firstChild;
 for(const node of children){
  if(node!==cursor)parent.insertBefore(node,cursor);
  cursor=node.nextSibling;
 }
}

export function patchHTML(root,markup,reset=false){
 if(!reset&&rendered.get(root)===markup)return false;
 const template=root.ownerDocument.createElement('template');
 template.innerHTML=markup;
 if(reset)root.replaceChildren(template.content);else patchChildren(root,template.content);
 rendered.set(root,markup);
 return true;
}
