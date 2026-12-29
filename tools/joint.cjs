const out=process.env.SHOTS||require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'metro-'));
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 const report=[],errors=[];
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 p.setDefaultTimeout(6000);
 const click=s=>p.click(s),key=s=>p.keyboard.press(s),wait=ms=>p.waitForTimeout(ms),q='#pick-query';
 const shot=async name=>{await wait(350);await p.screenshot({path:out+'/'+name+'.png'})};
 const pick=async name=>{await p.fill(q,name);await key('Enter')};
 const windows=async name=>{
 for(let [width,height] of [[1280,720],[1440,900],[1920,1080]]){
 await p.setViewportSize({width,height});await wait(300);
 const dims=await p.evaluate(()=>['#pick-preview','#pick-results','#dock-finish','[data-interchange]','[data-action=buy-train]'].map(s=>{
 const e=document.querySelector(s);if(!e||!e.clientWidth)return;
 const {x,y,width,height,bottom,right}=e.getBoundingClientRect();return {s,height,inside:x>=0&&y>=0&&bottom<=innerHeight&&right<=innerWidth,visible:e.contains(document.elementFromPoint(x+width/2,y+height/2))}
 }).filter(Boolean));
 assert(dims.length===(name==='重名'?3:2)&&dims.every(d=>d.inside&&d.visible));
 if(name==='重名'){
 const delta=await p.evaluate(()=>{const a=$('#sidebar').getBoundingClientRect(),b=$('#pick-panel').getBoundingClientRect();return Math.max(...['left','right','top','bottom'].map(k=>Math.abs(a[k]-b[k])))});
 assert(delta<1,'sidebar gap '+delta);report.push({width,delta})
 }
 console.log(name,width,dims);report.push({name,width,dims});await shot(name+width);
 }
 await p.setViewportSize({width:1280,height:720});await wait(350)
 };
 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href);
 await click('[data-start=blank]');
 for(const names of [['天府广场','春熙路','成都东客站'],['火车北站','天府广场','火车南站','金融城','天府机场']]){
  await click('#btn-new-line');await click('#pick-open');
  for(const n of names)await pick(n);
  assert.deepEqual(await p.evaluate(()=>G.draft.ids.map(id=>G.city.stationMap[id].name)),names);
  await click('#dock-finish')
 }
 await click('[data-tab=dispatch]');await click('#ops [data-route=L1]');
 const queue=await p.evaluate(()=>{
 let seed=7712;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<99;i++)simulate(.02);
 syncUI(true);return G.lines.map(l=>G.stationState.P1.waiting.filter(r=>r.route.lines[r.leg]===l.id).length*100)
 });
 console.log(queue);assert.deepEqual(queue,[100,3800]);report.push({queue});
 await windows('换乘');const cash=await p.evaluate(()=>G.cash);
 await click('[data-interchange]');assert.equal(await p.evaluate(()=>G.selectedLine),'L2');
 assert.match(await p.locator('[data-locate]').innerText(),/天府广场/);
 await click('[data-action=buy-train]');assert.equal(await p.evaluate(()=>G.cash),cash-85);
 await p.evaluate(()=>{for(let i=0;i<150;i++)simulate(.02);syncUI(true)});
 await click('[data-tab=network]');await click('#zoom-fit');await wait(800);
 await click('#btn-build-site');await wait(500);
 const pt=await p.evaluate(()=>{
 const el=$('#game-canvas'),r=el.getBoundingClientRect();
 for(let y=230;y<440;y+=10)for(let x=520;x<990;x+=10){
 if(document.elementFromPoint(x,y)!==el)continue;
 const w=screenToWorld(x-r.left,y-r.top),i=plannerSiteInfo(w.x,w.y);
 if(i.valid&&i.zone)return [x,y]
 }});
 console.log('site',pt);await p.mouse.click(...pt);await key('Enter');await key('Escape');
 const station=await p.evaluate(()=>G.city.stations.find(s=>s.custom));assert(station);
 await click('[data-line=L2]');await click('[data-action=extend-line][data-end=tail]');await click('#pick-open');
 await pick(station.name);assert.deepEqual(await p.evaluate(()=>G.ext.ids),[station.id]);await click('#dock-finish');
 const state=()=>p.evaluate(()=>({day:G.day,cash:Math.round(G.cash*10),ids:G.lines.map(l=>l.stationIds),fleet:G.lines.map(l=>l.trains.length),delivered:G.today.delivered,custom:G.city.stations.filter(s=>s.custom).map(s=>s.name)}));
 const before=await state();console.log('save',before);assert.equal(before.ids[1].at(-1),station.id);assert.deepEqual(before.fleet,[1,2]);assert(before.delivered>0);
 await p.reload();await click('[data-start=blank]');assert.deepEqual(await state(),before);report.push({before,after:await state()});await shot('读档');
 await click('#btn-new-line');await click('#pick-open');await p.fill(q,station.name);await shot('自建站');
 await key('Escape');await key('Escape');await click('#city-switch');await click('[data-start=yunqi]');
 await click('#btn-new-line');await p.evaluate(()=>{for(let i=0;i<2;i++){
 let z=plannerZonesFor(G.cityId).filter(z=>['老城钟楼','金融街'].includes(z.name))[i];
 addStationRecord({...G.city.stations[i],id:'same'+i,name:'长安里',x:z.cx+38,y:z.cy+15,custom:true,preset:false,district:z.name,zoneName:z.name})
 }});
 await click('#pick-open');const ime=await p.context().newCDPSession(p);
 await ime.send('Input.imeSetComposition',{text:'长安',selectionStart:2,selectionEnd:2});
 await p.evaluate(()=>$('#pick-query').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,isComposing:true})));
 assert.equal(await p.evaluate(()=>G.draft.ids.length),0);
 await ime.send('Input.insertText',{text:'长安里'});await wait(180);
 assert.equal(await p.inputValue(q),'长安里');const names=await p.locator('#pick-results button').allInnerTexts();console.log(names);assert.equal(names.length,2);assert.notEqual(...names);
 await key('Enter');assert.equal(await p.evaluate(()=>G.draft.ids.length),0);
 const preview=()=>p.locator('#pick-preview').innerText();const first=await preview();await key('ArrowDown');assert.notEqual(await preview(),first);
 await click('#pick-preview button');await wait(900);assert.equal(await p.evaluate(()=>G.draft.ids.length),0);await windows('重名');
 await key('Enter');assert.deepEqual(await p.evaluate(()=>G.draft.ids),['same1']);
 await p.evaluate(()=>{for(const s of G.city.stations.slice(0,60))draftAddStation(s.id)});await shot('长线');
 assert(await p.isDisabled('#dock-finish'));await click('#dock-undo');assert.equal(await p.evaluate(()=>G.draft.ids.length),60);
 await key('Escape');await key('Escape');await click('#city-switch');await click('[data-start=chengdu]');
 await click('#btn-new-line');await click('#pick-open');
 for(const n of ['天府广场','春熙路','成都东客站'])await pick(n);
 await click('#dock-finish');assert(await p.evaluate(()=>G.lines[0].building));
 report.push({names,classicConstruction:true,errors});assert.deepEqual(errors,[]);fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2));console.log('PASS')
 }finally{await browser.close()}
})()
