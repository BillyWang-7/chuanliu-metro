const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const [width,height,deviceScaleFactor] of [[1280,720,1],[1920,1080,1],[2560,1440,1],[3840,2160,1],[2560,1440,1.5],[1920,1080,2]]){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  const on=await p.locator('[data-start=blank]').boundingBox();
  console.log(width,height,deviceScaleFactor,'start bottom',on.y+on.height);
  assert.ok(on.y+on.height<=height+1);
  await p.click('[data-start=blank]');await p.evaluate(()=>{$('#tut-skip').click();G.paused=true;$('#toasts').replaceChildren()});
  await p.click('#btn-new-line');await p.waitForFunction(()=>!cam.anim);
  for(let i=0;i<3;i++){
    const pos=await p.evaluate(i=>{const s=starterStops()[i],r=canvasEl.getBoundingClientRect(),a=worldToScreen(s.x,s.y);return [r.left+a.x*r.width/view.w,r.top+a.y*r.height/view.h]},i);
    await p.mouse.click(...pos);
    assert.equal(await p.evaluate(()=>G.draft.ids.length),i+1);
  }
  await p.click('#dock-finish');await p.evaluate(()=>{$('#toasts').replaceChildren()});await p.waitForTimeout(650);
  const size=await p.evaluate(()=>[canvasEl.width,canvasEl.height,view.w,view.h,$('#detail-panel').scrollTop]);
  console.log('canvas',size);
  assert.ok(Math.abs(size[0]-width*deviceScaleFactor)<5);
  for(const sel of ['#weather','#detail-panel .quick-inks','[data-platform]:last-child','[data-action=buy-train]']){
    const q=await p.locator(sel).boundingBox();assert.ok(q.y+q.height<height&&q.x+q.width<=width,sel)
  }
  if(process.env.SHOTS&&deviceScaleFactor===1)await p.screenshot({path:process.env.SHOTS+'/display-'+width+'.png'});
  await p.click('#detail-panel .quick-inks button:nth-of-type(2)');
  await p.click('#btn-version');await p.waitForTimeout(350);
  assert.ok((await p.locator('#version-detail').textContent()).includes(await p.evaluate(()=>APP_VERSION_NAME)));
  assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
