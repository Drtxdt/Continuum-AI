import { mkdir,writeFile } from 'node:fs/promises';
import { ARTIFACTS,makeArtifact } from '../src/artifacts/catalog.mjs';
import { artifactDocument } from '../src/artifacts/factory.mjs';
import { esc } from '../src/core/utils.mjs';
await mkdir(new URL('../test-results/',import.meta.url),{recursive:true});
await writeFile(new URL('../test-results/artifacts.html',import.meta.url),`<!doctype html><meta charset="utf-8"><title>Continuum Artifact QA</title><style>body{font:16px system-ui;background:#e8ece1;margin:30px}section{margin:30px auto;max-width:750px}iframe{width:100%;height:550px;border:1px solid #bcc9ae;background:white}</style><h1>30 artifact runtime checks</h1>${ARTIFACTS.map(a=>`<section id="${a.id}"><h2>${esc(a.id)} — ${esc(a.name)}</h2><iframe id="frame-${a.id}" title="${a.id}" sandbox="allow-scripts" srcdoc="${esc(artifactDocument(makeArtifact(a.id,'')))}"></iframe></section>`).join('')}`);
console.log('Artifact QA fixture written.');
