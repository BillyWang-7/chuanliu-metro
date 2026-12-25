const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const city of ['blank','chengdu','yunqi']){
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>{errors.push(e);console.error(e.message)});p.setDefaultTimeout(12000);
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 const version=await p.evaluate(()=>APP_VERSION),modern=version!=='1.9.4';
 await p.click('[data-start='+city+']');
 await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.regionalSky={[weatherRegion()]:0};clearSelection()});
 async function shot(k,x,y,z){
  await p.evaluate(([x,y,z])=>{if(z){focusWorld(x,y,z);updateCamera(3)}$('#toasts').replaceChildren();syncUI(true)},[x,y,z]);
  await p.mouse.move(20,10);await p.waitForTimeout(350);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-'+k+'.png'});
 }
 if(city==='blank'){
  await shot('avenue',819,728,2.04);
  await p.click('#btn-new-line');
  if(modern){
   await p.locator('#build-dock .quick-inks button').nth(2).click();
   assert.equal(await p.evaluate(()=>G.draft.color),await p.locator('#build-dock .quick-inks button').nth(2).getAttribute('data-line-color'));
   await p.click('#dock-cancel');await p.click('#btn-new-line');
  }
  await p.evaluate(()=>{starterStops().forEach(s=>draftAddStation(s.id));completeDraft();for(let i=0;i<20;i++)simulate(.05)});
  await shot('board',1006,440,1.52);
  if(modern){
    await p.click('#show-zones');assert.ok(await p.evaluate(()=>G.showZones));await p.click('#show-zones');
    const row=p.locator('#detail-panel .quick-inks button').nth(4);
    const color=await row.getAttribute('data-line-color');await row.click();
    assert.equal(await p.evaluate(()=>G.lines[0].color),color);
    await p.click('#detail-panel .line-tools summary');
    await p.locator('#detail-panel .ident-colors [data-line-color]').last().click();
    assert.ok(await p.evaluate(()=>{const c=G.lines[0].color;saveGame();loadGame('blank');return c===LINE_PALETTE.at(-1)&&G.lines[0].color===c}));
    await p.evaluate(()=>{G.paused=true;selectLine('L1')});
    for(const sel of ['.quick-inks','[data-platform]:last-child','[data-action=buy-train]']){
     const r=await p.locator('#detail-panel '+sel).boundingBox();console.log(sel,r.y+r.height);assert.ok(r.y+r.height<720);
    }
  }
 }else if(city==='chengdu'){
  await shot('jinjiang',794,448,1.66);await shot('ridge',1480,518,.86);
 }else{
  await shot('skyline',2550,1996,1.64);await shot('alpine',695,766,.65);
  await p.evaluate(()=>{const [a,b,c]=starterStops();startDraft(a.id);draftAddStation(b.id);draftAddStation(c.id);completeDraft();buyTrain();clearSelection();G.tab='growth';G.hour=12});
  await shot('startbuild',2510,2040,1.6);
  console.log(await p.evaluate(()=>{for(let i=0;i<24*20*20;i++)simulate(.05);G.hour=12;G.regionalSky={[weatherRegion()]:0};return servedList().map(s=>[s.name,G.stationState[s.id].growth])}));
  await shot('grown',2510,2040,1.6);
  if(modern){
   assert.ok(await p.evaluate(()=>servedList().every(s=>stage(G.stationState[s.id])>0&&parcelsFor(s).length>0)));
   await p.click('#growth-view');assert.ok(await p.evaluate(()=>G.baseView));await shot('prior',2510,2040,1.6);await p.click('#growth-view');
   await p.evaluate(()=>{G.hour=22});await shot('grown-night',2510,2040,1.6);
  }
 }
 assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
