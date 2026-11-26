import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { buildSite } from './build.mjs';
await buildSite();
const server = http.createServer(async(req,res)=>{
  if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return;}
  try {const html=await readFile(new URL(req.url==='/__qa/artifacts'?'./test-results/artifacts.html':'./dist/index.html',import.meta.url));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}
  catch {res.writeHead(500);res.end('Build unavailable');}
});
const port=Number(process.env.CONTINUUM_PORT)||4178;
server.listen(port,'127.0.0.1',()=>console.log(`Continuum preview: http://127.0.0.1:${port}`));
