import morphdom from 'morphdom';

// Keys express identity. Interactive islands own their live DOM separately.
export function patch(target, html) {
  if (!target) return;
  const template = target.ownerDocument.createElement('template');
  template.innerHTML = `<${target.tagName.toLowerCase()}>${html}</${target.tagName.toLowerCase()}>`;
  const active = target.ownerDocument.activeElement;
  const selection = active && /^(TEXTAREA|INPUT)$/.test(active.tagName)
    ? {node: active, start: active.selectionStart, end: active.selectionEnd, direction: active.selectionDirection} : null;
  morphdom(target, template.content.firstChild, {
    childrenOnly: true,
    getNodeKey: node => node.nodeType === 1 ? node.id || node.getAttribute('data-key') : undefined,
    onBeforeElUpdated(from, to) {
      if (from.isEqualNode(to) || from.hasAttribute('data-owned')) return false;
      if (/^(TEXTAREA|INPUT)$/.test(from.tagName) && from === active && !to.hasAttribute('data-reset-value')) return false;
      return true;
    }
  });
  if (selection?.node.isConnected && selection.start !== null) {
    if (target.ownerDocument.activeElement !== active) active.focus({preventScroll: true});
    try { active.setSelectionRange(selection.start, selection.end, selection.direction); } catch {}
  }
}
export function patchMessage(container, id, html) {
  const old = container.querySelector(`[data-key="${CSS.escape(id)}"]`);
  if (!old) {container.insertAdjacentHTML('beforeend', html);return;}
  const template=document.createElement('template');template.innerHTML=html;
  morphdom(old,template.content.firstElementChild,{getNodeKey:node=>node.nodeType===1?node.id||node.getAttribute('data-key'):undefined,onBeforeElUpdated:(a,b)=>!a.isEqualNode(b)});
}
