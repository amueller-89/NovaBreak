// Bundle the local game into one offline HTML file without third-party tooling.
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const data=(name,mime)=>'data:'+mime+';base64,'+fs.readFileSync(path.join(__dirname,'assets',name)).toString('base64');
const sprites=['arena','boss','pilot','observatory','vesper','redline','deadair','broadcast','crossing'];
const art=Object.fromEntries(sprites.map(k=>[k,data(k+'.png','image/png')]));
const css=read('style.css')
  .replace('assets/hero.png',data('hero.png','image/png'))
  .replace(/assets\/(\w+\.woff2)/g,(_,name)=>data(name,'font/woff2'));
const js=read('index.html')
  .replace(/<link rel="stylesheet" href="style\.css(?:\?v=[\w.-]+)?">/,()=>'<style>'+css+'</style>')
  .replace('<link rel="preload" as="image" href="assets/hero.png">','')
  .replace('assets/title.svg',data('title.svg','image/svg+xml'))
  .replace('assets/nova.svg',data('nova.svg','image/svg+xml'))
  .replace(/<script src="([\w.-]+\.js)(?:\?v=[\w.-]+)?"><\/script>/g,(_,file)=>{
    const code=read(file).replace("'assets/'+name+'.png'",()=>JSON.stringify(art)+'[name]');
    return '<script>'+code+'</script>';
  });
if(/<script\b[^>]*\bsrc\s*=/i.test(js))throw new Error('Offline build still has an external script.');
if(js.includes('assets/'))throw new Error('Offline build still references the assets folder.');
const licenses=['chakra','exo'].map(font=>read('assets/'+font+'-license.txt')).join('\n');
fs.writeFileSync(path.join(__dirname,'Nova Break.html'),js+'\n<!-- Font licenses\n'+licenses+'\n-->\n');
