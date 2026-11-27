import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.dirname(fileURLToPath(import.meta.url));
export async function buildSite(){
 const result=await build({entryPoints:[path.join(root,'src/main.mjs')],bundle:true,write:false,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'none',charset:'utf8',loader:{'.webp':'dataurl'}});
 const css=await readFile(path.join(root,'src/style.css'),'utf8');
 const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\/script');
 const html=`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#f8f8f5"><meta name="description" content="Continuum Intelligence — 一个记得你的 AI。"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>Continuum Intelligence</title><link rel="icon" href="data:,"><style>${css}</style></head><body><div id="app"></div><div id="overlay-root"></div><div id="toast-root" aria-live="polite"></div><noscript>请启用 JavaScript 以使用 Continuum。</noscript><script>${js}</script></body></html>`;
 await mkdir(path.join(root,'dist'),{recursive:true});
 await writeFile(path.join(root,'dist/index.html'),html);
 await writeFile(path.join(root,'index.html'),html);
 return {bytes:Buffer.byteLength(html),file:path.join(root,'dist/index.html')};
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log(await buildSite());
