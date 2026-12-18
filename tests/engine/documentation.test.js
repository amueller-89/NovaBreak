'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const read=file=>fs.readFileSync(file,'utf8');

test('project docs and skills point to existing files, headings and Node tools',()=>{
  const issues=[];
  for(const dir of ['.','design','text','.agents/skills']){
    const base=path.join(root,dir);
    for(const name of fs.readdirSync(base,{recursive:dir==='.agents/skills'})){
      if(!name.endsWith('.md'))continue;
      const file=path.join(base,name),md=read(file);
      for(const [,link] of md.matchAll(/\]\(([^)\s]+)\)/g)){
        if(/^\w+:/.test(link))continue;
        const [relative,anchor]=link.split('#');
        const target=relative?path.resolve(path.dirname(file),relative):file;
        if(!fs.existsSync(target))issues.push(name+' → '+link);
        else if(anchor&&target.endsWith('.md')){
          const headings=[...read(target).matchAll(/^#+ (.+)$/gm)].map(([,s])=>
            s.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').toLowerCase().replace(/[^\w -]/g,'').replaceAll(' ','-'));
          if(!headings.includes(anchor))issues.push(name+' → '+link);
        }
      }
      for(const [,tool] of md.matchAll(/`node (tools\/[\w-]+\.js|build\.js)\b/g)){
        if(!fs.existsSync(path.join(root,tool)))issues.push(name+' → '+tool);
      }
    }
  }
  assert.deepEqual(issues,[]);
});
