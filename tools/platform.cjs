const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 const p=await browser.newPage({viewport:{width:1920,height:1080}}),errors=[];
 p.setDefaultTimeout(5500);p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 await p.click('[data-start=chengdu]');
 const version=await p.evaluate(()=>{
   $('#tut-skip').click();G.paused=true;G.cash=80000;G.hour=8;G.day=58;
   const routes=[['火车北站','天府广场','火车南站','金融城'],['天府广场','春熙路','成都东客站'],['宽窄巷子','天府广场','锦里'],['建设路','春熙路','金融城']];
   for(const row of routes){
    const ids=row.map(name=>G.city.stations.find(s=>s.name===name)?.id).filter(Boolean);
    startDraft(ids[0]);ids.slice(1).forEach(draftAddStation);completeDraft();rushLine(G.lines.at(-1).id);
   }
   const [l,m]=G.lines,[a,b,c]=lineSeq(l);
   G.tab='dispatch';selectLine(l.id);buyTrain();l.plan=[1,null,null];syncFleet(l);
   // 可重复的换乘高峰，两个方向和另一条线共用站台。
   const add=(id,to,n)=>{for(let i=0;i<n;i++)G.stationState[b].waiting.push({leg:0,waitStart:G.clock,fare:3,route:{lines:[id],stations:[b,to]}})};
   add(l.id,c,16);add(l.id,a,6);add(m.id,lineSeq(m)[1],21);
   const t={atIdx:1,toIdx:2,riders:Array(10),capacity:10};
   recordDeparture(l,t,G.clock);
   focusWorld(773,445,1.65);updateCamera(3);$('#toasts').replaceChildren();syncUI(true);return APP_VERSION;
 });
 await p.mouse.move(10,10);await p.waitForTimeout(450);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-platform.png'});
 if(version==='0.1.9.8')return;
 const result=()=>p.locator('[data-result]').textContent();
 assert.match(await result(),/1600 人/);
 assert.match(await p.locator('[data-people]').textContent(),/1600 人.*2100 人/);
 assert.match(await p.locator('[data-platform] b').nth(1).textContent(),/2200 人 · 46%/);
 assert.match(await p.locator('[data-platform]').nth(1).getAttribute('title'),/全站 90%/);
 assert.equal(await p.isVisible('[data-interchange]'),false);
 await p.click('[data-direction]');assert.match(await p.locator('[data-people]').textContent(),/600 人/);
 await p.click('[data-follow]');await p.click('[data-locate]');
 await p.click('[data-shift="0"][data-delta="1"]');
 assert.match(await result(),/1600 → 待发车/);
 await p.evaluate(()=>{
   const l=G.lines[0],t={atIdx:1,toIdx:2,dir:1,riders:[],capacity:10};
   G.clock+=.1;boardTrain(t,l,1,true);recordDeparture(l,t,G.clock);syncUI(true);
 });
 console.log(await result());assert.match(await result(),/1600 → 600 人/);
 await p.evaluate(()=>{saveGame();loadGame('chengdu');G.paused=true;selectLine(G.lines[0].id);syncUI(true)});
 assert.match(await result(),/滞留 600 人/);
 await p.click('[data-watch-stop]');await p.click('[data-queue]');
 assert.match(await p.locator('[data-locate]').textContent(),/天府广场/);
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
