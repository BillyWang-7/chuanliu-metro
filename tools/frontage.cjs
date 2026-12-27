const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}}),errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.setDefaultTimeout(8000);
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 const v=await p.evaluate(()=>APP_VERSION);
 await p.click('[data-start=chengdu]');
 await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;G.hour=12;G.day=58;clearSelection();G.regionalSky={0:0,8:0,9:0,10:0,11:0,12:0,13:0};climateKey='';focusWorld(672,421,2.6);updateCamera(3);$('#toasts').replaceChildren();syncUI(true)});
 for(const [key,h] of [['frontage',12],['litstreet',22]]){
  await p.evaluate(h=>{G.hour=h;climateKey='';focusWorld(792,368,4.2);updateCamera(4)},h);
  await p.waitForFunction(()=>centralCache.size&&[...centralCache.values()].every(t=>t.ready));
  await p.waitForTimeout(400);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+key+'.png'});
 }
 const report=await p.evaluate(()=>{
  // Collect the final roof geometry and actual curved road strokes independently of the planner.
  const mask=()=>{const m=document.createElement('canvas');m.width=440;m.height=460;
   const c=m.getContext('2d',{willReadFrequently:true});c.scale(4,4);c.translate(-744,-306);return c};
  const road=mask(),roofs=mask(),one=mask(),scratch=mask(),buildings=[];
  scratch.snowLayer={tiles:{},roads:[],scale:4};
  const oldRoof=registerRoof,oldRoad=drawRoad;
  registerRoof=(c,x,y,w,h,tree)=>{
   if(tree||c!==scratch)return;
   const t=c.getTransform(),a=(t.a*x+t.c*y+t.e)/4,b=(t.b*x+t.d*y+t.f)/4;
   if(a>=754&&a<=838&&b>=318&&b<=407)buildings.push({t,x,y,w,h});
  };
  drawRoad=(c,path,w,o)=>{
   if(w>=6){road.lineWidth=w+2.4;road.lineJoin='round';road.lineCap='round';sPath(road,path,!!o?.closed);road.stroke()}
   oldRoad(c,path,w,o);
  };
  scratch.translate(744,306);
  try{paintChengdu(scratch)}finally{registerRoof=oldRoof;drawRoad=oldRoad}
  const raster=c=>c.getImageData(0,0,440,460).data,asphalt=raster(road);
  const alleys=mask();
  if(typeof eastLanes!=='undefined')for(const line of eastLanes)strokeSmooth(alleys,line,'black',3.3);
  const lanePixels=raster(alleys);
  let overlaps=0,inRoad=0,inLane=0;
  const angles=new Set(),forms=new Set();
  for(const {t,x,y,w,h} of buildings){
   one.clearRect(744,306,110,115);
   const prior=raster(roofs);
   for(const c of [one,roofs]){
    c.save();c.setTransform(1,0,0,1,-744*4,-306*4);c.transform(t.a,t.b,t.c,t.d,t.e,t.f);
    c.fillRect(x-w/2,y-h/2,w,h);c.restore();
   }
   const pixels=raster(one);let a=0,b=0,l=0;
   for(let j=3;j<pixels.length;j+=4)if(pixels[j]>127){if(asphalt[j]>127)a++;if(prior[j]>127)b++;if(lanePixels[j]>127)l++}
   if(a)inRoad++;if(b)overlaps++;if(l)inLane++;
   angles.add(Math.round(Math.atan2(t.b,t.a)*18/Math.PI));
   forms.add(Math.round(w)+'x'+Math.round(h));
  }
  return {roofs:buildings.length,inRoad,inLane,overlaps,orientations:angles.size,sizes:forms.size};
 });
 console.log(v,report);
 if(v!=='0.1.9.11'){
  await p.evaluate(()=>{G.day=350;G.hour=12;G.snow.fill(6);render(performance.now())});
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-snow.png'});
  const growth=await p.evaluate(()=>{
   G.cash=80000;
   const ids=['文殊院','春熙路','天府广场'].map(n=>G.city.stations.find(s=>s.name===n).id);
   startDraft(ids[0]);ids.slice(1).forEach(id=>draftAddStation(id));completeDraft();rushLine(G.lines.at(-1).id);
   for(const s of servedList())G.stationState[s.id].growth=165;
   render(performance.now());
   const sites=neighborhoodPlan();
   return {served:G.servedSet.size,sites:sites.length,inBlock:sites.filter(({lot:{x,y}})=>eastBlock(x,y)).length};
  });
  console.log(growth);
  assert.ok(growth.served>=3&&growth.sites>0);assert.equal(growth.inBlock,0);
  assert.equal(report.inLane,0);
  await p.evaluate(()=>openChangelog('0.1.9.12'));
  for(const scene of ['frontage','litstreet']){
   await p.selectOption('#comparison select',scene);
   const widths=await p.locator('#comparison img').evaluateAll(images=>Promise.all(images.map(async img=>{await img.decode();return img.naturalWidth})));
   assert.deepEqual(widths,[1920,1920]);
  }
  assert.ok(report.roofs>=9);assert.equal(report.inRoad,0);assert.equal(report.overlaps,0);
  assert.ok(report.orientations>=3&&report.sizes>=6);
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
