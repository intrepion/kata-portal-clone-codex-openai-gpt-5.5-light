import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import cov from 'istanbul-lib-coverage';
import instrument from 'istanbul-lib-instrument';
import {scope} from './scope.mjs';
const root=fileURLToPath(new URL('../..',import.meta.url));
process.chdir(root);
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'portal-light-coverage-'));
const cases=fs.mkdtempSync(path.resolve('.coverage-cases-'));
try {
 const raw=path.join(tmp,'raw');
 fs.mkdirSync(raw);
 const tests=['movement-controls.spec.ts','mvp1-traversal.spec.ts','mvp2-cube-button.spec.ts','mvp3-fling.spec.ts'];
 for(const n of tests){
  const src=fs.readFileSync(path.join('tests','browser',n),'utf8');
  const importTest=/from ['"]@playwright\/test['"]/g;
  const direct='${pathToFileURL(process.cwd())}/index.html';
  if([...src.matchAll(importTest)].length!==1||!src.includes(direct))throw Error('Unexpected browser fixture: '+n);
  let prepared=src
   .replace(/^import .* from ['"]node:url['"];\s*$/m,'')
   .replace(importTest,"from '../.github/coverage/browser-fixture.mjs'")
   .replaceAll(direct,'/app.html');
  if(n==='mvp3-fling.spec.ts'){
   const before="  await page.goto(";
   const invoke="  const snapshot = await page.evaluate(() => window.portalCloneTest!.completeFlingSmoke());";
   if(!prepared.includes(before)||!prepared.includes(invoke))throw Error('Unexpected fling fixture');
   prepared=prepared.replace(before,`  // Keep the real UI live until the scripted fling takes over physics stepping.
  await page.addInitScript(() => {
    const liveFrame = requestAnimationFrame.bind(window);
    const state = window as Window & { holdFlingFrames?: () => Promise<void> };
    let held = false;
    window.requestAnimationFrame = (callback) =>
      liveFrame((now) => { if (!held) callback(now); });
    state.holdFlingFrames = () => new Promise((done) => {
      held = true;
      liveFrame(() => done());
    });
  });
`+before).replace(invoke,`  await page.evaluate(() =>
    (window as Window & { holdFlingFrames: () => Promise<void> }).holdFlingFrames(),
  );
`+invoke);
  }
  fs.writeFileSync(path.join(cases,n),prepared,{flag:'wx'});
 }
 fs.copyFileSync(path.resolve('.github/coverage/controls.browser-case.ts'),path.join(cases,'fallback-controls.spec.ts'));
 const r=spawnSync(process.execPath,[path.resolve('node_modules/@playwright/test/cli.js'),'test','--config=.github/coverage/playwright.config.mjs'],{cwd:root,env:{...process.env,SUDOKU_COVERAGE_RAW:raw,SUDOKU_COVERAGE_CASES:cases,SUDOKU_COVERAGE_OUTPUT:path.join(tmp,'output')},stdio:'inherit'});
 if(r.error)throw r.error;
 if(r.status!==0)throw Error('Browser tests failed: '+(r.status??r.signal));
 if(!fs.readdirSync(raw).length)throw Error('Browser did not return coverage');
 const measured=cov.createCoverageMap({});
 const known=new Set(scope.map(p=>path.resolve(p)));
 for(const n of fs.readdirSync(raw).sort()){
  const data=JSON.parse(fs.readFileSync(path.join(raw,n),'utf8'));
  for(const k of Object.keys(data))if(!known.has(k)||data[k].path!==k)throw Error('Unexpected coverage path: '+k);
  measured.merge(data);
 }
 const totals=cov.createCoverageSummary();
 for(const file of scope){
  const absolute=path.resolve(file);
  const ins=instrument.createInstrumenter({esModules:true,parserPlugins:['typescript','jsx'],compact:false,coverageGlobalScope:'globalThis',coverageGlobalScopeFunc:false});
  ins.instrumentSync(fs.readFileSync(absolute,'utf8'),absolute);
  const exists=measured.files().includes(absolute);
  const hit=exists?measured.fileCoverageFor(absolute):cov.createFileCoverage(ins.lastFileCoverage());
  if(exists)for(const key of ['statementMap','fnMap','branchMap'])if(JSON.stringify(hit[key])!==JSON.stringify(ins.lastFileCoverage()[key]))throw Error('Unexpected source coordinates: '+file+' '+key);
  const sum=hit.toSummary();totals.merge(sum);
  const lines=hit.getLineCoverage();
  const missing=Object.keys(lines).filter(n=>lines[n]===0).map(Number).sort((a,b)=>a-b);
  const branches=Object.entries(hit.b).filter(([,hits])=>hits.includes(0)).map(([id])=>hit.branchMap[id].line);
  console.log('uncovered lines:',missing.join(',')||'none','; branch groups:',[...new Set(branches)].sort((a,b)=>a-b).join(',')||'none');
  console.log(file,exists?'measured':'unloaded',sum.lines.covered+'/'+sum.lines.total,sum.branches.covered+'/'+sum.branches.total);
 }
 if(process.env.COVERAGE_OUTPUT)fs.writeFileSync(process.env.COVERAGE_OUTPUT,JSON.stringify(measured.toJSON()));
 console.log('TOTAL',totals.lines.covered+'/'+totals.lines.total,totals.branches.covered+'/'+totals.branches.total);
 if(measured.files().length!==scope.length)throw Error('Browser did not return coverage');
} finally {
 fs.rmSync(cases,{recursive:true,force:true});
 fs.rmSync(tmp,{recursive:true,force:true});
}
