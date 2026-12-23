'use strict';
// Regenerate the script list for direct local play, then inline the same files.
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {BOSS_FOLDERS,BOSSES}=require('./engine/registry.js');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const hash=file=>createHash('sha256').update(read(file)).digest('hex').slice(0,8);
const forBosses=file=>BOSS_FOLDERS.map(folder=>'bosses/'+folder+'/'+file+'.js');
const scripts=[
  'text/patterns.js','text/replay.js','text/menus.js','text/tutorial.js','text/controller.js','text/how-to-play.js','text/results.js','text/practice.js','text/combat.js','text/bosses.js',
  'engine/text.js','engine/gamepad.js','engine/storage.js',
  'engine/rules.js','engine/registry.js',...forBosses('attacks'),...forBosses('boss'),
  'engine/random.js','engine/input.js','engine/replay-versions.js','engine/timeline.js','engine/replay.js','engine/recording.js','engine/pilot.js','engine/projectiles.js','engine/rhythm.js','engine/cinematic.js',
  'engine/duel.js','engine/scores.js','engine/global-scores.js','engine/patterns.js',...forBosses('patterns'),'engine/pattern-duel.js','engine/tutorial.js',
  'assets/screen-tracks.js','assets/solar-crown.js','engine/screen-music.js','engine/audio.js','assets/dust-devil.js',...forBosses('audio'),'engine/pilot-motion.js','engine/effects.js','engine/arena.js',
  ...forBosses('motion'),...forBosses('view'),'dev/tuning.js','dev/practice.js',
  'dev/library.js','dev/analysis.js','dev/review.js','dev/release.js','dev/pattern-library.js','dev/pattern-editor.js','dev/release-panel.js','tutorial.js','controls.js','menus.js','jukebox.js','game.js'
];
const tags=scripts.map(file=>'<script src="'+file+'?v='+hash(file)+'"></script>');
const buildId=createHash('sha256').update(tags.join('\n')).digest('hex').slice(0,16);
const simulationId=require('./tools/version.js')();
tags.unshift('<script>const NOVA_BUILD="'+buildId+'", NOVA_SIM="'+simulationId+'";</script>');
const source=read('index.html');
const index=source.replace(/style\.css\?v=\w+/,'style.css?v='+hash('style.css'))
  .replace(/<!-- scripts -->[\s\S]*?<!-- \/scripts -->/,['<!-- scripts -->',...tags,'<!-- /scripts -->'].join('\n'));
if(!tags.every(tag=>index.includes(tag)))throw Error('Missing script list in index.html');
const checkOnly=process.argv.includes('--check');
if(checkOnly&&index!==source)throw Error('Refresh index.html with node build.js');
if(index!==source)fs.writeFileSync(path.join(__dirname,'index.html'),index);

const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,'assets',name)).toString('base64');
const sprites=new Set(['pilot','dojo','mentor',...Object.values(BOSSES).flatMap(b=>Object.values(b.art))]);
const art=Object.fromEntries([...sprites].map(k=>[k,data(k+'.png','image/png')]));
const css=read('style.css')
  .replace('assets/hero.png',data('hero.png','image/png'))
  .replace(/assets\/(\w+\.woff2)/g,(_,name)=>data(name,'font/woff2'));
const experimental=process.argv.includes('--experimental');
const offline=experimental?index.replace('<html ', '<html data-experimental '):index;
const js=offline
  .replace(/<link rel="stylesheet" href="style\.css(?:\?v=[\w.-]+)?">/,()=>'<style>'+css+'</style>')
  .replace('<link rel="preload" as="image" href="assets/hero.png">','')
  .replace('assets/title.svg',data('title.svg','image/svg+xml'))
  .replace('assets/nova.svg',data('nova.svg','image/svg+xml'))
  .replace(/<script src="([\w./-]+\.js)(?:\?v=[\w.-]+)?"><\/script>/g,(_,file)=>{
    const code=read(file).replace("'assets/'+name+'.png'",()=>JSON.stringify(art)+'[name]');
    // Text may contain literal HTML, including a closing script tag.
    const inline=file.startsWith('text/')?code.replace(/<\/script/gi,match=>'<\\/'+match.slice(2)):code;
    return '<script>'+inline+'</script>';
  });
if(/<script\b[^>]*\bsrc\s*=/i.test(js))throw new Error('Offline build still has an external script.');
if(js.includes('assets/'))throw new Error('Offline build still references the assets folder.');
const licenses=['chakra','exo'].map(font=>read('assets/'+font+'-license.txt')).join('\n');
const output=experimental?'Nova Break Experimental.html':'Nova Break.html';
if(!checkOnly)fs.writeFileSync(path.join(__dirname,output),js+'\n<!-- Font licenses\n'+licenses+'\n-->\n');
