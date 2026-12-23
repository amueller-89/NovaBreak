'use strict';
// Optional automation dependencies are external to both game builds.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
async function browserCheck(modes,check,options={}){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nova-'));
  console.log('Artifacts',dir);
  const browser=await chromium.launch({channel:process.env.CHROME_PATH?undefined:'chrome',
    executablePath:process.env.CHROME_PATH,headless:true,args:['--mute-audio']});
  try{
    for(const mode of modes){
      const page=await browser.newPage({viewport:{width:1280,height:720},...options});
      const errors=[];
      // Synthetic clears and initials must never reach the public leaderboard.
      await page.route('https://nova-break-scores.*/**',route=>route.abort());
      page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(()=>{window.requestAnimationFrame=cb=>window.nextFrame=cb});
      try{
        await page.goto(mode==='live'?'https://amueller-89.github.io/NovaBreak/?verify='+Date.now():
          pathToFileURL(path.resolve(mode==='experimental'?'Nova Break Experimental.html':mode==='offline'?'Nova Break.html':'index.html')).href);
        const build=fs.readFileSync('index.html','utf8').match(/const NOVA_BUILD="(\w+)"/)[1];
        if(await page.evaluate(()=>NOVA_BUILD)!==build)throw Error('Stale '+mode+' build');
        await check(page,mode,dir);
        if(errors.length)throw Error(errors.join('\n'));
      }catch(e){
        await page.screenshot({path:path.join(dir,mode+'-failure.png')});
        fs.writeFileSync(path.join(dir,'failure.txt'),[mode,e.stack,...errors].join('\n'));
        throw e;
      }finally{await page.close()}
    }
  }finally{await browser.close()}
}
module.exports=browserCheck;
