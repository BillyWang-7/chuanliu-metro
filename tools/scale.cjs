const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(8000);
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 const v=await p.evaluate(()=>APP_VERSION);
 await p.waitForSelector('[data-start=chengdu]');await p.waitForTimeout(1600);const shot=async k=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+k+'.png'})};await shot('identity');
 await p.click('[data-start=chengdu]');
 await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.day=58;clearSelection();G.regionalSky={0:0,8:0,9:0,10:0,11:0,12:0,13:0};climateKey='';focusWorld(672,421,2.6);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)});
 for(const [key,x,y,h] of [['banks',809,610,12],['windows',815,750,22],['riverlight',809,610,22]]){
  await p.evaluate(([x,y,h])=>{G.hour=h;climateKey='';focusWorld(x,y,4.2);updateCamera(4)},[x,y,h]);
  await p.waitForFunction(()=>centralCache.size&&[...centralCache.values()].every(t=>t.ready));
  await p.waitForTimeout(600);await shot(key);
 }
 if(v==='0.1.9.15'){
  const check=await p.evaluate(()=>{
   const make=()=>{const m=document.createElement('canvas');m.width=m.height=460;return m.getContext('2d',{willReadFrequently:true})};
   let tested=0,missed=0;
   for(const kind of ['flat','glass','villa'])for(const angle of [-.48,.14,.66]){
    const day=make(),night=make(),lit=make();
    for(const c of [day,night,lit]){c.translate(230,230);c.rotate(angle);c.scale(8,8)}
    blockHouse(day,2,2,18,9,22,kind,481,0,0,lit);
    blockHouse(night,2,2,18,9,22,kind,481,1);
    const pixels=c=>c.getImageData(0,0,460,460).data,a=pixels(day),b=pixels(night),l=pixels(lit);
    for(let i=0;i<a.length;i+=4)if(l[i+3]>245){
      tested++;if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])missed++;
    }
   }
   return {tested,missed,plots:riverSurvey.houses.length,paths:riverSurvey.roads.length,
    png:document.getElementById('windows').naturalWidth,icon:document.querySelector('.brand img').naturalWidth};
  });
  console.log(check);assert(check.tested>1000&&check.missed/check.tested<.03);
  assert(check.icon>0&&check.png===1152&&check.plots===51&&check.paths===95);
  await p.evaluate(()=>openChangelog('0.1.9.15'));
  for(const key of ['banks','windows','identity']){
   await p.selectOption('#comparison select',key);
   assert.deepEqual(await p.locator('#comparison img').evaluateAll(els=>Promise.all(els.map(async im=>{await im.decode();return im.naturalWidth}))),[1920,1920]);
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
