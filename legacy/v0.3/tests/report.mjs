import { mkdir,writeFile } from 'node:fs/promises';
import { BENCH_CASES } from './bench-cases.mjs';
import { evaluateCase } from './evaluate.mjs';
const rows=BENCH_CASES.filter(c=>c.group!=='narrative').map(c=>{try{return evaluateCase(c);}catch(e){return{id:c.id,group:c.group,pass:false,error:e.message};}});
const counts={};for(const r of rows){counts[r.group]??={passed:0,total:0};counts[r.group].total++;if(r.pass)counts[r.group].passed++;}
const report={benchmark:'ContinuumBench v2 legacy-task regression',retired:'20 fixed-count story fixtures from v1; replaced by actual queue/runtime tests in v2-architecture.test.mjs',scope:'Curated regression suite; not a blind evaluation of open-domain intelligence.',counts,passed:rows.filter(x=>x.pass).length,total:rows.length,failures:rows.filter(x=>!x.pass)};
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});await writeFile(new URL('../test-results/benchmark.json',import.meta.url),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));if(report.failures.length)process.exitCode=1;
