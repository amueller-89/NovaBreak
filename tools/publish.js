'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const node=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit'});
const publish=process.argv[2]==='--publish';
const branch=git('branch','--show-current');
const revision=git('rev-parse','HEAD');
assert.equal(git('rev-parse','--show-toplevel'),process.cwd());
if(publish||branch!=='codex/tutorial')assert.match(branch,/^(main|codex\/(oni-9|vesper|redline|dead-air|pattern-editor|controls))$/);
if(publish){
  assert.equal(git('status','--porcelain'),'','Commit intended changes before publication');
  git('fetch','origin');
  git('merge-base','--is-ancestor','origin/main','HEAD');
  git('diff','--check','origin/main...HEAD');
}
node('build.js','--check');
node('--test');
git('diff','--check','HEAD');
const html=fs.readFileSync('index.html','utf8');
for(const [,file,hash] of html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))\?v=(\w+)"/g)){
  assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,8),hash,file);
}
console.log('Verified',branch,git('rev-parse','--short','HEAD'));
if(publish){
  git('fetch','origin');
  git('merge-base','--is-ancestor','origin/main','HEAD');
  assert.equal(git('rev-parse','HEAD'),revision,'HEAD changed during verification');
  assert.equal(git('status','--porcelain'),'','Checkout changed during verification');
  if(branch!=='main')git('push','-u','origin','HEAD');
  git('push','origin',branch==='main'?'main':'HEAD:main');
  console.log('Verify Pages once deployed with node tools/playtest.js all both live');
}
