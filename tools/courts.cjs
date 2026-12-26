const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(8000);
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 const v=await p.evaluate(()=>APP_VERSION);
 await p.click('[data-start=chengdu]');
 await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.day=58;clearSelection();G.regionalSky={0:0,8:0,9:0,10:0,11:0,12:0,13:0};climateKey='';focusWorld(672,421,2.6);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)});
 async function shot(k){await p.waitForTimeout(550);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+k+'.png'})}
 await shot('courts');
 if(v!=='0.1.9.9'){
   await p.selectOption('#map-place','0');await p.waitForFunction(()=>!cam.anim);
   await shot('lanes');
   await p.evaluate(()=>{G.hour=22;climateKey=''});await shot('lanterns');
   await p.evaluate(()=>{G.hour=12;climateKey=''});
   await p.click('#map-return');await p.waitForFunction(()=>!cam.anim);
 }
 await p.evaluate(()=>{G.cash=1e5;for(const a of [['kuanzhai','tfplaza','renmin'],['renmin','kuanzhai']]){startDraft(a[0]);a.slice(1).forEach(draftAddStation);completeDraft();rushLine(G.lines.at(-1).id)}clearSelection();focusWorld(710,425,2.3);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)});
 if(v!=='0.1.9.9')await p.click('#map-rail');await shot('atlas');
 if(v!=="0.1.9.9"){
   const start=await p.evaluate(()=>[cam.x,cam.y,cam.zoom]);
   await p.selectOption("#map-place","0");await p.waitForFunction(()=>!cam.anim);
   assert.deepEqual(await p.evaluate(()=>[cam.x,cam.y,cam.zoom,G.railContrast]),[656,400,4.2,false]);
   await shot("close");await p.click("#map-return");await p.waitForFunction(()=>!cam.anim);
   assert.deepEqual(await p.evaluate(()=>[cam.x,cam.y,cam.zoom]),start);
   assert.equal(await p.getAttribute("#map-rail","aria-pressed"),"true");
   await p.click("#map-town");await p.click("#zoom-read");await p.waitForFunction(()=>!cam.anim);
   assert.equal(await p.evaluate(()=>cam.zoom),1);
   await p.keyboard.press('v');assert.equal(await p.evaluate(()=>G.railContrast),true);
   await p.selectOption('#map-place','1');await p.waitForFunction(()=>!cam.anim);
   await p.keyboard.press('r');await p.waitForFunction(()=>!cam.anim);
   assert.deepEqual(await p.evaluate(()=>[cam.zoom,G.railContrast]),[1,true]);
   await p.click('#zoom-in');await p.keyboard.press('0');await p.waitForFunction(()=>!cam.anim);
   assert.equal(await p.evaluate(()=>cam.zoom),1);
   await p.focus('#map-place');await p.keyboard.press('v');
   assert.equal(await p.evaluate(()=>G.railContrast),true);
   await p.evaluate(()=>selectLine(G.lines[0].id));await p.waitForTimeout(450);
   for(const sel of [".map-controls",".atlas-bar"]){const r=await p.locator(sel).boundingBox();assert.ok(r.x+r.width<=(await p.locator("#detail-panel").boundingBox()).x)}
 }
 if(v!=='0.1.9.9'){
   for(const city of ['blank','yunqi']){
     await p.evaluate(city=>{loadGame(city);G.paused=true;$('#tut-skip').click();syncUI(true)},city);
     await p.click('#map-rail');await p.selectOption('#map-place','0');await p.waitForFunction(()=>!cam.anim);
     assert.equal(await p.evaluate(()=>cam.x),city==='blank'?656:2329);
     await p.click('#map-return');await p.waitForFunction(()=>!cam.anim);
     assert.equal(await p.evaluate(()=>G.railContrast),true);
   }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
