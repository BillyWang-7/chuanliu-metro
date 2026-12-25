const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const city of ['chengdu','blank','yunqi']){
  const p=await browser.newPage({viewport:{width:1920,height:1080}});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)});
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const version=await p.evaluate(()=>APP_VERSION),modern=version!=='1.9.5';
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
    console.log('added buildings / towers',await p.evaluate(()=>{
      if(typeof neighborhoodPlan==='function'){
        const sites=neighborhoodPlan();
        if(sites.some((a,i)=>sites.slice(i+1).some(b=>Math.hypot(a.lot.x-b.lot.x,a.lot.y-b.lot.y)<36)))throw Error('overlap');
        return [sites.length,sites.filter(a=>a.high).length];
      }
      const used=new Set();let towers=0;
      for(const s of servedList())for(const {x,y,id} of parcelsFor(s)){
        const k=Math.round(x/18)+','+Math.round(y/17);
        if(used.has(k)||G.city.stations.some(a=>Math.hypot(a.x-x,a.y-y)<16))continue;
        used.add(k);if(id%3===0)towers++;
      }
      return [used.size,towers];
    }));
    await focus(810,500,1.84);await shot('density');
    await p.click('[data-line=L1]');await shot('desktop');
  }else if(city==='blank'){
    await focus(810,432,1.5);await p.selectOption('#weather','4');await p.waitForTimeout(1800);
    await focus(1260,510,.7);await shot('showers');
  }else{
    await focus(1000,3300,.84);
    if(modern){await p.selectOption('#weather','9');await p.waitForTimeout(1800)}
    await shot('dust');
  }
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
