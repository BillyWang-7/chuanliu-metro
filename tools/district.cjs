const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const city of ['chengdu']){
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  p.setDefaultTimeout(30000);
  const errors=[];p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)});
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const version=await p.evaluate(()=>APP_VERSION);
  await p.click('[data-start='+city+']');
  await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.day=58;G.regionalSky={0:0,8:0,9:0,10:0,11:0,12:0,13:0};climateKey='';clearSelection()});
  const focus=async (x,y,z)=>p.evaluate(([x,y,z])=>{focusWorld(x,y,z);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)},[x,y,z]);
  const shot=async k=>{await p.mouse.move(25,20);await p.waitForTimeout(450);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-'+k+'.png'})};
  await focus(840,760,2.6);await shot('tianfu');
  await p.evaluate(()=>{G.hour=22;climateKey=''});
  await shot('afterdark');
  await p.evaluate(()=>{G.hour=12;climateKey=''});
  await p.evaluate(()=>{
    G.cash=1e6;
    for(let i=0;i<12;i++){
      const a=G.city.stations[i],b=G.city.stations[i+12];
      startDraft(a.id);draftAddStation(b.id);if(i===7)draftAddStation(G.city.stations[0].id);completeDraft();rushLine(G.lines.at(-1).id);
    }
    clearSelection();saveGame();
  });
  await focus(775,458,1.4);await shot('directory');
  assert.equal(await p.evaluate(()=>G.lines.length),12);
  await p.evaluate(()=>{selectLine('L8');buyTrain();syncUI(true)});
  const minus=p.locator('[data-shift="2"][data-delta="-1"]');
  await minus.click();await shot('frequency');
  if(version.startsWith('0.')){
    const rate=p.locator('[data-period="2"] .plan-rate');
    const before=await rate.textContent();
    await p.locator('[data-shift="2"][data-delta="1"]').click();
    await p.waitForTimeout(300);
    const after=await rate.textContent();
    console.log(before,after);assert.ok(parseFloat(before)>parseFloat(after));
    assert.ok(parseFloat(before.split('·')[1])<parseFloat(after.split('·')[1]));
    await p.evaluate(()=>clearSelection());
    const search=p.locator('#route-search');
    for(const [width,height] of [[1280,720],[3840,2160],[1920,1080]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(250);
      const b=await p.locator('#btn-new-line').boundingBox();
      assert.ok(b.y+b.height<height,'new line button '+height);
      assert.ok(await p.evaluate(()=>{const el=$('#line-list');return el.scrollWidth<=el.clientWidth+1}),'overflow');
    }
    await search.fill('12号线');
    assert.equal(await p.locator('.line-card').count(),1);
    await search.press('Enter');assert.equal(await p.evaluate(()=>lineById(G.selectedLine).no),12);
    await p.evaluate(()=>clearSelection());
    await search.fill('天府广场');
    assert.equal(await p.locator('.line-card').count(),await p.evaluate(()=>G.lines.filter(l=>l.stationIds.some(id=>G.city.stationMap[id].name.includes('天府广场'))).length));
    await search.fill('不存在的站');assert.equal(await p.locator('.line-card').count(),0);
    await search.press('Escape');assert.equal(await p.locator('.line-card').count(),12);
    await p.selectOption('#route-order','stations');
    assert.equal(await p.locator('.line-card').first().getAttribute('data-line'),'L8');
    assert.equal(await p.evaluate(()=>G.lines[0].no),1);
    await p.evaluate(()=>{selectLine(G.lines[4].id);buyTrain();buyTrain();clearSelection();syncUI(true)});
    await p.selectOption('#route-order','fleet');
    assert.equal(await p.locator('.line-card').first().getAttribute('data-line'),'L5');
    assert.ok(await p.evaluate(()=>document.getElementById('tianfu').naturalWidth>0));
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
