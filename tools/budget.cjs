const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  await p.click('[data-start=blank]');
  await p.evaluate(()=>{$('#tut-skip').click();$('#toasts').replaceChildren()});
  await p.locator('[data-pick]').first().click();
  for(const i of [1,2])await p.locator('[data-pick]').nth(i).click();
  await p.click('#dock-options summary');
  assert.ok(await p.isVisible('#dock-ident'));
  await p.click('#dock-options summary');
  const quote=await p.evaluate(()=>{
    const ids=G.draft.ids;
    draftAddStation(ids[0]);
    const base=ids.reduce((cost,a,i)=>cost+Math.round(COST_PER_KM*segmentInfo(a,ids[(i+1)%3]).km),TRAIN_COST);
    const line=lineCostFor(ids,G.cityId,true);
    if(line.segs.length!==3||!line.segs[2].river||!G.draft.loop)throw Error('闭合段');
    const expected=line.total-base;
    if(!$('#dock-cost-note').textContent.includes('+'+fmtMoney(expected)))throw Error('地形附加费用');
    return {cash:G.cash,total:line.total,expected};
  });
  await p.click('#dock-finish');
  assert.equal(await p.evaluate(()=>G.cash),quote.cash-quote.total);
  const delta=await p.evaluate(()=>{const l=G.lines[0];return {cash:G.cash,cost:projectCost(l),preview:fleetPreview(l)}});
  await p.click('[data-action=buy-train]');
  const post=await p.evaluate(()=>({cash:G.cash,cost:projectCost(G.lines[0]),preview:fleetPreview(G.lines[0])}));
  assert.equal(delta.cash-post.cash,85);
  assert.ok(delta.preview.includes('+'+(post.cost-delta.cost).toFixed(2)+' 万/日'));
  assert.ok(delta.preview.includes('→ '+post.preview.split('计划间隔 ')[1].split(' →')[0]+' 分'));
  console.log(quote,delta,post);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
