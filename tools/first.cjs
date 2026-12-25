const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const [city,width] of [['blank',1280],['yunqi',1440],['chengdu',1280],['blank',1440]]){
  const p=await browser.newPage({viewport:{width,height:width===1280?720:900}});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(5000);
  const legacy=city==='blank'&&width===1440&&process.env.LEGACY;
  if(legacy)await p.addInitScript(obj=>Object.assign(localStorage,obj),JSON.parse(fs.readFileSync(legacy)));
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  await p.click('[data-start='+city+']');
  await p.evaluate(()=>{$('#tut-skip').click();$('#toasts').replaceChildren()});
  const shot=async key=>{await p.waitForTimeout(550);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+city+width+key+'.png'})};
  if(legacy){assert.deepEqual(await p.evaluate(()=>[G.lines.length,G.lines[0].stationIds.length,G.today.delivered]),[1,3,JSON.parse(JSON.parse(fs.readFileSync(legacy)).chuanliu_metro_v2_blank).ops.today.delivered]);await p.click('[data-line=L1]');await p.click('[data-action=buy-train]');assert.equal(await p.evaluate(()=>G.lines[0].trains.length),2);console.log('1.9.3 save OK');continue}
  await p.click('#btn-new-line');await p.waitForTimeout(850);
  for(let i=0;i<3;i++){
    const pos=await p.evaluate(i=>{const s=starterStops()[i],r=$('#game-canvas').getBoundingClientRect(),p=worldToScreen(s.x,s.y);return [p.x+r.x,p.y+r.y]},i);
    if(city==='blank')await p.mouse.click(...pos);else await p.locator('[data-pick]').nth(i).click();
    assert.equal(await p.evaluate(()=>G.draft.ids.length),i+1);
  }
  await p.mouse.move(50,10);
  await shot('plan');
  const left=await p.evaluate(()=>G.cash-lineCostFor(G.draft.ids,G.cityId,false).total);
  assert.ok(await p.evaluate(()=>$('#dock-cost-note').textContent.includes('余')));
  await p.click('#dock-finish');
  assert.equal(await p.evaluate(()=>G.cash),left);
  assert.equal(await p.evaluate(()=>G.lines[0].building),city==='chengdu');
  if(city!=='chengdu'){
    await p.evaluate(()=>{G.paused=true;for(let i=0;i<60;i++)simulate(.05);$('#toasts').replaceChildren();syncUI(true)});
    await shot('go');
    await p.click('#watch-line');await p.waitForTimeout(700);
    assert.ok(await p.evaluate(()=>G.watch&&!G.paused&&G.today.delivered>0));
    await p.click('#watch-line');
    await p.evaluate(()=>{G.paused=true;for(let i=0;i<1000;i++){simulate(.02);if(servedList().some(s=>platformPressure(s.id).ratio>=.5))break}syncUI(true)});
    console.log(city,await p.locator('#network-pressure').textContent());
    if(city==='yunqi')assert.ok(await p.isVisible('#network-pressure'));
    if(await p.isVisible('#network-pressure')){await p.click('#network-pressure');assert.equal(await p.evaluate(()=>G.tab),'dispatch')}else await p.click('[data-line=L1]');
    await p.click('[data-action=buy-train]');
    await p.click('[data-shift="1"][data-delta="-1"]');
    assert.ok((await p.locator('.fleet-preview').textContent()).includes('计划间隔'));
    await p.evaluate(()=>{startDraft(G.lines[0].stationIds[0]);draftAddStation(G.city.stations.find(s=>!G.servedSet.has(s.id)).id);completeDraft()});
    assert.equal(await p.evaluate(()=>stationLines(G.lines[0].stationIds[0]).length),2);
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
