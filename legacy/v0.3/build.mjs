import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.dirname(fileURLToPath(import.meta.url));
export async function buildSite() {
  const result = await build({entryPoints:[path.join(root,'src/app.mjs')],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',charset:'utf8',loader:{'.webp':'dataurl','.wav':'dataurl'}});
  const notices = (await readFile(path.join(root,'THIRD_PARTY_NOTICES.txt'),'utf8')).replace(/-->/g,'-- >');
  const css = (await Promise.all(['src/style.css','src/session.css'].map(file=>readFile(path.join(root,file),'utf8')))).join('\n');
  const js = result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const html = `<!doctype html><html lang="zh-CN"><!-- ${notices} --><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f8f8f5"><meta name="description" content="Continuum Intelligence — 模型、研究与持续协作。"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; frame-src 'self' blob: about:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>Continuum Intelligence</title><style>${css}</style></head><body><div id="app"></div><div id="overlay-root"></div><div id="toast-root" aria-live="polite"></div><noscript>请启用 JavaScript 以使用 Continuum。</noscript><script>${js}</script></body></html>`;
  await mkdir(path.join(root,'dist'),{recursive:true});
  await writeFile(path.join(root,'dist/index.html'),html);
  return {bytes:Buffer.byteLength(html),file:path.join(root,'dist/index.html')};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(await buildSite());
