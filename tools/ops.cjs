const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
  try {
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(6000);
    const errors=new Set();
    p.on('pageerror',e=>{if(!errors.has(e.message))console.error(e.message);errors.add(e.message)});
    await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
    async function shot(name){
      await p.waitForTimeout(500);
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
    }
    await p.click('[data-start=yunqi]');
    await p.click('#tut-skip');
    await p.click('[data-place="3"]');
    await shot('tour');
    await p.evaluate(()=>{
      const path=(...names)=>{
        const ids=names.map(n=>G.city.stations.find(s=>s.name===n).id);
        startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();
      };
      path('老城钟楼','市民中心','滨江塔','江东嘴');
      path('金融街','市民中心','城隍庙市');
      focusWorld(2520,2080,1.12);
      clearSelection();$('#toasts').replaceChildren();
    });
    await p.click('[data-tab=dispatch]');
    await p.click('[data-route=L1]');
    await p.click('[data-action=buy-train]');
    await p.click('[data-shift="1"][data-delta="-1"]');
    await p.evaluate(()=>{for(let i=0;i<2;i++)simulate(.05);$('#toasts').replaceChildren()});
    assert.deepEqual(await p.evaluate(()=>[...SHIFTS.map((_,i)=>duty(G.lines[0],i)),running(G.lines[0])]),[2,1,2,1]);
    await p.evaluate(()=>{document.querySelector('#detail-panel').scrollTop=0;updateCamera(3)});
    await shot('dispatch');
    await p.evaluate(()=>{for(let i=0;i<42;i++)simulate(.05)});
    assert.equal(await p.evaluate(()=>running(G.lines[0])),2);
    await p.click('[data-action=close-panel]');
    await p.click('[data-tab=growth]');
    await p.locator('[data-stop]').first().click();
    await p.click('[data-use=shops]');
    console.log(await p.evaluate(()=>{
      const id=G.selectedStation;
      for(let i=0;i<24*20*15;i++)simulate(.05);
      const station=G.stationState[id];
      if(!stage(station)||!G.lastReport.landRevenue||!G.lastReport.hourly.some(Boolean))throw Error('发展未生效');
      const snap=()=>JSON.stringify([G.today,G.lines.map(l=>[l.plan,l.trains.map(t=>[t.riders.length,t.progress])]),servedList().map(s=>G.stationState[s.id].waiting.length)]);
      const before=snap();
      rebuildRoutes(false);
      if(snap()!==before)throw Error('路径重算清空了运营数据');
      if(G.lastReport.trainCost>=3.6)throw Error('减班未省成本');
      if(G.today.hourly.reduce((a,b)=>a+b,0)!==servedList().reduce((a,s)=>a+G.stationState[s.id].todayIn,0))throw Error('客流分时总量不符');
      saveGame();loadGame(G.cityId);G.paused=true;
      if(snap()!==before||G.stationState[id].use!=='shops'||G.stationState[id].growth!==station.growth)throw Error('存档不一致');
      focusWorld(2520,2080,1.12);$('#toasts').replaceChildren();return [G.lastReport.trainCost,G.lastReport.landRevenue,station.growth,G.lastReport.riders,avenues.length];
    }));
    await p.click('[data-tab=growth]');
    await p.locator('[data-stop]').first().click();
    await shot('growth');
    await p.click('[data-action=close-panel]');
    await p.click('[data-tab=flow]');
    await p.evaluate(()=>{focusWorld(2520,2080,1.12);for(let i=0;i<175;i++)simulate(.05)});
    await shot('flow');
    assert.equal(await p.locator('.hourbars div').count(),24);
    await p.locator('[data-stop]').first().click();
    assert.ok(await p.evaluate(()=>!!G.selectedStation));
    await p.click('[data-action=close-panel]');
    await p.click('[data-tab=network]');
    await p.evaluate(()=>{focusWorld(2540,2030,.74);$('#toasts').replaceChildren()});
    await p.selectOption('#weather','0');
    await shot('core');
    await p.evaluate(()=>{
      const line=G.lines[0], saved=serializeGame();
      delete saved.ops;
      for(const l of saved.lines)delete l.plan;
      localStorage.setItem(SAVE_PREFIX+G.cityId,JSON.stringify(saved));
      loadGame(G.cityId);
      if(G.lines.length!==2 || G.today.hourly.length!==24 || duty(G.lines[0])!==line.trains.length)throw Error('PC-01 兼容');
      const ring=G.lines[0];
      closeLoop(ring.id);
      if(!ring.loop||fleetFloor(ring)!==2)throw Error('环线双向保护');
      ring.plan=[1,1,1];syncFleet(ring);
      if(running(ring)!==2)throw Error('环线方向被停用');
      for(let i=0;i<240;i++)simulate(.05);
      selectLine(ring.id);toggleSelectedLine();
      if(ring.trains.some(t=>t.riders.length))throw Error('停运后仍有乘客');
    });
    assert.deepEqual([...errors],[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
