const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
  try {
    const p=await browser.newPage();
    const errors=[];
    p.on('pageerror',e=>{if(!errors.includes(e.message)){errors.push(e.message);console.error(e)}});
    p.setDefaultTimeout(6000);
    await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
    async function shot(name) {
      if(process.env.SHOTS) await p.screenshot({path:process.env.SHOTS+'/'+name+'.png'});
    }
    for(const width of [1920,1440,1280]){
      await p.setViewportSize({width,height:Math.round(width*9/16)});
      await p.waitForTimeout(360);
      console.log(width,await p.locator('[data-start]').evaluateAll(xs=>xs.map(x=>x.getBoundingClientRect().bottom)));
    }
    await shot('start');
    for(const id of ['chengdu','blank','yunqi']){
      await p.click('[data-start='+id+']');
      console.log(await p.evaluate(()=>[APP_VERSION,G.cityId,G.city.stations.length,G.jobs.map(j=>j.title)]));
      assert.equal(await p.evaluate(()=>G.paused && G.jobs.length===3),true);
      if(id!=='chengdu')await p.click('[data-step="1"]');
      await p.click('[data-track]');
      await p.waitForTimeout(700);
      await shot(id);
      if(id!=='chengdu')await p.click('#navigator');
      console.log(await p.evaluate(()=>{
        function check(cond,msg){if(!cond)throw Error(msg)}
        const build=(...ids)=>{startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();check(!G.draft,'线路未建成')};
        const [first,second]=G.jobs;
        function viaCustom({a,b}){
          togglePlanSite();
          for(let dx=0;dx<=600 && !G.site;dx+=25) for(let dy=0;dy<250 && !G.site;dy+=25){
            const x=(a.x+b.x)/2-dx,y=(a.y+b.y)/2+dy;
            if(plannerSiteInfo(x,y).valid)attemptPlanSite(x,y);
          }
          confirmSite();
          const s=G.city.stations.at(-1);
          check(s.custom,'建站失败');
          build(a.id,s.id,b.id);
        }
        if(G.city.selfBuild){
          viaCustom(second);
          build(first.a.id,first.b.id);
        }else{
          build(first.a.id,first.b.id);
          build(second.a.id,first.a.id);
        }
        for(let t=0;t<24*20*16;t++) simulate(.05);
        check(first.count===first.target && second.count===second.target,'进度 '+first.count+' '+second.count);
        const cash=G.cash;
        recordService(G.routes[first.a.id][first.b.id]);
        check(G.cash===cash,'重复领奖');
        saveGame();
        if(G.cityId==='yunqi'){
          const legacy=serializeGame();
          legacy.stations.find(s=>s.id===second.b.id).name='';
          localStorage.setItem(SAVE_PREFIX+G.cityId,JSON.stringify(legacy));
          check(!isOcean(second.b.x,second.b.y) && isOcean(4900,2000),'海岛边界');
        }
        loadGame(G.cityId);
        check(G.city.stations.every(s=>s.name) && G.lines.length===2,'旧存档线路丢失');
        check(G.jobs[1].count===second.target,'读档失败');
        if(!G.city.selfBuild){
          startDraft();openGeo(18);planGeo();completeDraft();
          const line=G.lines.at(-1);
          check(line.building,'蓝图开工失败');
          while(line.building) finishDay();
          check(line.phaseLeft===Math.max(2,Math.ceil((line.stationIds.length-line.openCount)*.7)),'联调天数');
          while(line.phaseLeft)finishDay();
          check(lineSeq(line).length===line.stationIds.length,'全线贯通');
        } else viaCustom(G.jobs[2]);
        for(let t=0;t<24*20*30 && G.jobs[2].count<G.jobs[2].target;t++)simulate(.05);
        check(G.jobs.every(j=>j.count===j.target),'第三项 '+G.jobs[2].count);
        return G.jobs.map(j=>j.count);
      }));
      await p.click('#btn-version');
      assert.ok((await p.locator('#version-detail').textContent()).includes(await p.evaluate(()=>APP_VERSION_NAME)));
      await p.keyboard.press('Escape');
      await p.click('#city-switch');
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
