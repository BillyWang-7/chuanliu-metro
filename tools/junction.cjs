const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const city of ['chengdu']){
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)});
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const version=await p.evaluate(()=>APP_VERSION);
  await p.click('[data-start='+city+']');
  await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.day=58;clearSelection()});
  const focus=async (x,y,z)=>p.evaluate(([x,y,z])=>{focusWorld(x,y,z);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)},[x,y,z]);
  const shot=async k=>{await p.mouse.move(25,20);await p.waitForTimeout(450);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-'+k+'.png'})};
  if(city==='chengdu'){
    console.log(await p.evaluate(()=>{
      G.cash=80000;
      const routes=[['天府广场','春熙路','成都东客站'],['火车北站','天府广场','火车南站','金融城'],['宽窄巷子','天府广场','锦里'],['建设路','春熙路','金融城']];
      for(const row of routes){
        const ids=row.map(name=>G.city.stations.find(s=>s.name===name)?.id).filter(Boolean);
        if(ids.length<2)continue;
        startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();rushLine(G.lines.at(-1).id);
      }
      for(const s of servedList())G.stationState[s.id].growth=165;
      clearSelection();return [G.lines.length,servedList().length];
    }));
    await focus(773,445,2.6);await shot('junction');
    await focus(773,445,1.12);await shot('panorama');
    await p.evaluate(()=>saveGame());
    const fs=require('node:fs'),fixture=process.env.FIXTURE;
    if(fixture&&version==='1.9.6')fs.writeFileSync(fixture,JSON.stringify(await p.evaluate(()=>loadSave('chengdu'))));
    if(fixture&&version!=='1.9.6'){
      assert.equal(await p.evaluate(data=>{
        localStorage.setItem(SAVE_PREFIX+'chengdu',JSON.stringify(data));
        loadGame('chengdu');G.paused=true;return G.lines.length;
      },JSON.parse(fs.readFileSync(fixture))),4);
      await focus(773,445,1.12);
    }
    await p.evaluate(()=>{G.paused=false;G.speed=1});
    await p.waitForTimeout(600);
    console.log(version,await p.evaluate(async()=>{
      let values=[],last;
      for(let i=0;i<61;i++){
        const t=await new Promise(requestAnimationFrame);
        if(last)values.push(t-last);last=t;
      }
      values.sort((a,b)=>a-b);
      const t=performance.now();for(let i=0;i<40;i++)render(performance.now());
      return {median:values[30],p95:values[56],cpu:(performance.now()-t)/40,sites:neighborhoodPlan().length}
    }));
    if(version!=='1.9.6'){
      console.log(await p.evaluate(()=>{
        G.paused=true;G.cash=1e7;
        for(let i=0;i<7;i++){
          startDraft(G.city.stations[i].id);draftAddStation(G.city.stations[i+10].id);
          completeDraft();rushLine(G.lines.at(-1).id);
        }
        setLineNo(G.lines.at(-1).id,101);
        startDraft();openGeo(18);planGeo();completeDraft();rushLine(G.lines.at(-1).id);
        setLineColor(G.lines[10].id,'#277aaa');saveGame();loadGame('chengdu');G.paused=true;
        if(G.lines.find(l=>l.no===101)?.color!=='#277aaa'||!G.lines.some(l=>l.no===18)||G.lines.some(l=>!l.active))throw Error('load failed');
        const l=G.lines.find(l=>l.no===101);
        const id=G.city.stations.find(s=>!l.stationIds.includes(s.id)).id;
        startExtend(l.id,'tail');extAddStation(id);confirmExtension();
        if(!stationLines(id).includes(l))throw Error('extension missing');
        const part=G.lines.find(l=>l.no===18),before=lineSeq(part),days=part.phaseLeft;
        const head=G.city.stations.find(s=>!part.stationIds.includes(s.id)).id;
        const train=part.trains[0],pos=train.atIdx;
        startExtend(part.id,'head');extAddStation(head);confirmExtension();
        if(lineSeq(part).join()!==[head,...before].join()||days!==part.phaseLeft||train.atIdx!==pos+1)throw Error('head extension');
        saveGame();loadGame('chengdu');
        if(!stationLines(head).some(v=>v.no===18)||!stationLines(id).some(v=>v.no===101))throw Error('extension save');
        return G.lines.map(l=>l.no);
      }));
      assert.equal(await p.evaluate(()=>G.lines.length),12);
      await p.evaluate(()=>{G.paused=false;G.speed=1});
      await p.waitForTimeout(1200);
      assert.ok(await p.evaluate(()=>G.clock>0));
      assert.ok(await p.evaluate(()=>G.lines.some(l=>l.no===101)));
    }
    assert.deepEqual(errors,[]);
  }
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
