const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
  p.setDefaultTimeout(7000);
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const shot=async name=>{
    await p.waitForTimeout(450);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
  };
  await p.click('#onboard-version');
  for(const version of await p.evaluate(()=>CHANGELOG.filter(x=>x.compare&&(!globalThis.bundledGallery||bundledGallery.includes(x.version))).map(x=>x.version).reverse())){
    await p.click('[data-version="'+version+'"]');
    for(const key of await p.locator('#comparison option').evaluateAll(xs=>xs.map(x=>x.value))){
      await p.selectOption('#comparison select',key);
      await p.evaluate(async()=>Promise.all([...document.querySelectorAll('#comparison img')].map(i=>i.decode())));
      assert.ok(await p.evaluate(()=>{const [a,b]=document.querySelectorAll('#comparison img');return a.naturalWidth===b.naturalWidth&&a.naturalHeight===b.naturalHeight}));
    }
  }
  await p.selectOption('#comparison select',{index:1});
  await shot('log');
  await p.click('#comparison button');
  await p.locator('#comparison input').press('ArrowRight');
  assert.equal(await p.inputValue('#comparison input'),'43');
  await shot('large');
  await p.keyboard.press('Escape');
  await p.keyboard.press('Escape');
  await p.click('[data-start=yunqi]');await p.click('#tut-skip');
  await p.evaluate(()=>{focusWorld(2520,2040,1.45);$('#toasts').replaceChildren()});
  for(let i=0;i<9;i++){
    await p.selectOption('#weather',String(i));
    assert.equal(await p.evaluate(()=>forecast()),i);
    if(i===8||i===0)await shot(i?'snow':'clear');
  }
  assert.equal(await p.evaluate(()=>{loadGame('yunqi');G.paused=true;return forecast()}),8);
  await p.selectOption('#weather','auto');
  assert.equal(await p.evaluate(()=>forecast()),0);
  await p.evaluate(()=>{
    const ids=['老城钟楼','市民中心','滨江塔','江东嘴'].map(n=>G.city.stations.find(s=>s.name===n).id);
    startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();
    for(let i=0;i<55;i++)simulate(.05);
    $('#toasts').replaceChildren();
  });
  await p.click('[data-tab=dispatch]');await p.click('[data-route=L1]');
  await p.evaluate(()=>focusWorld(2520,2080,1.12));
  await shot('compact');
  assert.ok(await p.locator('.train-strip').count());
  await p.click('.line-tools summary');
  await p.click('[data-reserve]');
  assert.ok(await p.locator('.line-tools').evaluate(el=>el.open));
  assert.ok(await p.evaluate(()=>$('.platforms').getBoundingClientRect().bottom<innerHeight));
  assert.equal(await p.locator('[data-platform]').count(),4);
  assert.deepEqual(errors,[]);
  console.log('对比页、9 种天气、天气存档、1280 调度通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
