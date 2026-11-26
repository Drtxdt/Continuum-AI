import http from 'node:http';
import { readFile } from 'node:fs/promises';
const html=await readFile(new URL('../test-results/v2-research-snapshot.html',import.meta.url));
http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html);}).listen(4180,'127.0.0.1',()=>console.log('Bounded research snapshot: http://127.0.0.1:4180'));
