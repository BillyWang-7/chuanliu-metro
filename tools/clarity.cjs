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
 if(process.env.MISSING_TILE){
  await p.evaluate(()=>{focusWorld(550,328,4.2);updateCamera(4)});
  await p.waitForFunction(()=>centralCache.get(0)?.image.complete&&centralCache.get(1)?.ready);
  assert.equal(await p.evaluate(()=>centralCache.get(0).ready),false);
  await p.click('#map-rail');
  assert.equal(await p.evaluate(()=>G.railContrast),true);
  assert.deepEqual(errors,[]);
  return;
 }
 const modern=v!=='0.1.9.10';
 async function settle(){
   if(modern)await p.waitForFunction(()=>centralCache.size>0&&[...centralCache.values()].every(t=>t.ready));
   await p.waitForTimeout(450);
 }
 for(const [name,x,y,hour] of [['parks',682,441,12],['central',765,415,12],['evening',832,745,20]]){
  await p.evaluate(([x,y,h])=>{G.hour=h;climateKey='';focusWorld(x,y,4.2);updateCamera(4);syncUI(true)},[x,y,hour]);
  await settle();
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+name+'.png'});
  console.log(name,await p.evaluate(()=>typeof centralCache==='undefined'?0:centralCache.size));
 }
 console.log('pan',await p.evaluate(async()=>{
  const times=[];
  let prev=performance.now();
  drag.active=true;
  for(let i=0;i<90;i++){
   cam.x=740+Math.sin(i/16)*90;cam.y=440+Math.sin(i/12)*30;
   await new Promise(resolve=>requestAnimationFrame(resolve));
   const t=performance.now();if(i>=15)times.push(t-prev);prev=t;
  }
  drag.active=false;
  times.sort((a,b)=>a-b);return [times[37],times[71]];
 }));
 if(modern){
  await p.evaluate(()=>{focusWorld(740,440,1);updateCamera(4)});
  await p.waitForFunction(()=>centralCache.size===0);
  await p.evaluate(()=>{loadGame('blank');G.paused=true;focusWorld(610,387,4);updateCamera(4)});
  await settle();
  await p.evaluate(()=>{loadGame('yunqi');G.paused=true;focusWorld(740,440,4);updateCamera(4)});
  await p.waitForFunction(()=>centralCache.size===0);
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
