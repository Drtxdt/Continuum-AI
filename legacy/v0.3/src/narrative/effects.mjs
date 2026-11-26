export function shareTranscript(messages){return messages.map(m=>({role:m.role,text:m.blocks.map(b=>b.text||b.code||b.spec?.name||'').join('\n'),status:m.status}));}
