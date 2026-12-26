const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
  for(const city of ['chengdu','blank','yunqi']){
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    p.setDefaultTimeout(9000);
    const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
    await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
    const v=await p.evaluate(()=>APP_VERSION);
    const shot=async name=>{
      await p.waitForTimeout(450);
      if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+name+'.png'});
    };
    await p.click('[data-start='+city+']');
    await p.evaluate(()=>{$('#tut-skip').click();$('#toasts').replaceChildren()});
    if(city!=='yunqi'){
      await p.evaluate(()=>{focusWorld(790,437,1.42);updateCamera(3)});
      if(v.replace(/^0[.]/,'').localeCompare('1.9.3','en',{numeric:true})>=0){
        await p.click('#geo-open');
        const records=await p.evaluate(()=>Object.entries(CD_GEO.lines).map(([id,[,names]])=>{
          if(new Set(names).size!==names.length||names.some(n=>!CD_GEO.points[n]))throw Error(id);
          return names.length;
        }));
        assert.equal(records.length,17);
        await p.selectOption('#geo-line','2');
        await p.selectOption('#geo-a','14');await p.selectOption('#geo-b','21');
      }
      await shot(city);
      if(v.replace(/^0[.]/,'').localeCompare('1.9.3','en',{numeric:true})>=0){
        await p.click('#geo-plan');
        assert.equal(await p.evaluate(()=>G.draft.ids.length),8);
        assert.ok(await p.evaluate(()=>{
          const before=G.draft.temporary.slice();
          const during=serializeGame();cancelDraft();
          return before.length&&before.every(id=>!G.city.stationMap[id]&&!during.stations.some(s=>s.id===id));
        }));
        await p.click('#geo-open');await p.click('#geo-plan');
        await p.evaluate(()=>{completeDraft();saveGame();loadGame(G.cityId);G.paused=true});
        assert.equal(await p.evaluate(()=>G.lines[0].stationIds.length),8);
      }
    }
    if(city==='yunqi'||v.replace(/^0[.]/,'').localeCompare('1.9.3','en',{numeric:true})>=0){
      console.log(city,await p.evaluate(()=>{
        if(G.cityId==='yunqi'){
          const ids=['老城钟楼','市民中心','金融街'].map(n=>G.city.stations.find(s=>s.name===n).id);
          startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();buyTrain();
          focusWorld(2510,2040,1.1);updateCamera(3);
        }
        if(G.lines[0].building){G.cash+=5000;rushLine(G.lines[0].id)}
        G.tab='dispatch';selectLine(G.lines[0].id);
        for(let i=0;i<90;i++)simulate(.05);
        $('#toasts').replaceChildren();syncUI(true);
        return [G.today.delivered,servedList().reduce((n,s)=>n+G.stationState[s.id].waiting.length,0)];
      }));
      await shot(city==='yunqi'?'service':'train-'+city);
      if(v.replace(/^0[.]/,'').localeCompare('1.9.3','en',{numeric:true})>=0){
        assert.ok(await p.locator('[data-segment]').count());
        assert.ok(await p.evaluate(()=>{
          const l=G.lines[0],data=JSON.stringify(l.service);
          if(!Object.values(l.service).some(r=>r.prev!=null&&r.time>r.prev))return false;
          saveGame();loadGame(G.cityId);return data===JSON.stringify(G.lines[0].service);
        }));
      }
    }
    assert.deepEqual(errors,[]);await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
