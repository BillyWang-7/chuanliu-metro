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
    await p.evaluate(()=>$('#toasts').replaceChildren());
    await shot('city03');
    await p.click('[data-tab=commute]');
    await shot('need03');
    assert.equal(await p.locator('#btn-new-line').isVisible(),true);
    await p.click('#btn-build-site');
    await p.evaluate(()=>{
      const z=G.metro.places.find(z=>z.name==='西大街');attemptPlanSite(z.x,z.y);
    });
    await shot('site03');
    assert.ok((await p.locator('#site-card-meta').innerText()).includes('岗位'));
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.click('#btn-new-line');
    await p.keyboard.press('Escape');
    console.log(await p.evaluate(()=>{
      const check=(a,b)=>{if(!a)throw Error(b)};
      const info=()=>[G.metro.people,G.metro.jobs,G.metro.connected,G.metro.total,G.metro.places.length];
      const initial=info();
      check(!G.metro.connected && G.metro.people>8e6,'空线网');
      for(const z of G.metro.places){
        check(G.metro.pairs.filter(p=>p.work===z).reduce((a,b)=>a+b.amount,0)<=z.jobs,'超额岗位');
        check(G.metro.pairs.filter(p=>p.home===z).reduce((a,b)=>a+b.amount,0)<=z.people*.23,'超额人口');
      }
      const line=(...names)=>{
        const ids=names.map(name=>G.city.stations.find(s=>s.name===name).id);
        startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();
      };
      line('老城钟楼','市民中心','金融街');buyTrain();
      line('大学城','城隍庙市','市民中心','江东嘴');
      check(G.metro.active.length,'未匹配');
      selectLine('L1');G.lines[0].plan=[1,1,1];syncFleet(G.lines[0]);
      for(let i=0;i<55;i++)simulate(.05);
      check(G.today.out>0&&!G.today.back,'早高峰方向');
      const count=G.today.out;
      saveGame();loadGame('yunqi');G.paused=true;
      check(count===G.today.out && Object.keys(G.today.fractions).length,'通勤未保存');
      G.tab='commute';G.commuteMode='rail';focusCommute(pickCommute());$('#toasts').replaceChildren();
      return {initial,after:info(),first:pickCommute().key,morning:count};
    }));
    await shot('ride03');
    await p.click('[data-tab=dispatch]');
    await p.click('[data-route=L1]');
    await p.click('[data-reserve]');
    console.log(await p.evaluate(()=>{
      const l=G.lines[0];let boosted=false;
      for(let i=0;i<244;i++){
        simulate(.05);if(l.hold>0&&running(l)===2)boosted=true;
      }
      if(!boosted||!G.today.back||!G.today.arrived)throw Error('加班或回程失败');
      const result=[G.today.out,G.today.back,G.today.arrived,l.hold,running(l)];
      saveGame();loadGame('yunqi');G.paused=true;
      if(!G.lines[0].auto)throw Error('自动加班未保存');
      selectLine('L1');G.tab='dispatch';focusWorld(2540,2080,1.12);
      $('#toasts').replaceChildren();return result;
    }));
    await shot('auto03');
    await p.click('[data-action=close-panel]');
    await p.click('[data-tab=commute]');
    await p.click('[data-mode=rail]');
    await shot('evening03');
    await p.click('[data-tab=network]');
    await p.evaluate(()=>focusWorld(2510,2120,1.08));
    await shot('rain');
    await p.selectOption('#weather','0');
    await shot('night03');
    console.log(await p.evaluate(()=>{
      const id=G.lines[0].stationIds[0],ss=G.stationState[id];
      ss.growth=100;ss.use='homes';rebuildCommute();
      const homes=G.metro.people, jobs=G.metro.jobs;
      ss.use='shops';rebuildCommute();
      if(G.metro.people>=homes||G.metro.jobs<=jobs)throw Error('职住用途变化');
      function morning(day){
        G.day=day;G.today=emptyToday();
        for(let i=0;i<80;i++){
          G.hour=6+(i+1)*.05;
          for(const s of Object.values(G.stationState))s.waiting=[];
          commuteStep(.05);
        }
        return G.today.out;
      }
      const wd=morning(2),we=morning(6);
      if(wd!==G.metro.connected)throw Error('通勤批次与预测总量不一致');
      if(we/wd<.24||we/wd>.29)throw Error('周末比例');
      G.lines.forEach(l=>l.active=false);rebuildRoutes(false);
      if(G.metro.connected)throw Error('停运未切断客流');
      return {wd,we};
    }));
    assert.deepEqual([...errors],[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
