// Set BASELINE to the extracted 0.1.9.13 game directory.
const out=process.env.SHOTS||require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'metro-'));
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
try{for(const name of process.argv.slice(2).length?process.argv.slice(2):['原版','改进']){
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[],data=[];
 p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
 const click=s=>p.click(s),shot=async label=>{await p.waitForTimeout(250);await p.screenshot({path:out+'/'+name+label+'.png'})};
 await p.goto(require('url').pathToFileURL((name==='原版'?process.env.BASELINE:process.cwd())+'/index.html').href);
 await click('[data-start=blank]');
 await p.evaluate(()=>{let seed=219;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<825;i++)simulate(.02);syncUI(true)});
 await click('#btn-new-line');for(let i=0;i<3;i++)await p.locator('[data-pick]').nth(i).click();await click('#dock-finish');
 await click('[data-tab=dispatch]');await click('#ops [data-route=L1]');
 for(let d=1;d<=2;d++){
 const r=await p.evaluate(()=>{const day=G.day;let seed=219+day;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);for(let i=0;i<1300&&G.day===day;i++)simulate(.02);syncUI(true);
 const {day:n,net,fares,commercial,expense,trainCost,served,riders}=G.lastReport;
 return {n,net,fares,commercial,expense,trainCost,served,riders,cash:G.cash}});
 console.log(name,r);data.push(r);
 await p.reload();await click('[data-start=blank]');await click('[data-tab=dispatch]');await click('#ops [data-route=L1]');
 console.log(await p.locator('#stat-profit').innerText());
 if(name==='改进'){
 await click('#stat-profit');const txt=await p.locator('#accounts').innerText();console.log(txt);
 for(const v of [r.fares,r.commercial,r.expense,r.trainCost,Math.abs(r.net),r.served*.9])assert(txt.includes(v.toFixed(2)),String(v));
 if(d===2){await click('#acct-prev');assert.match(await p.locator('#accounts').innerText(),/运营亏损/);await click('#acct-next');assert.match(await p.locator('#accounts').innerText(),/运营盈利/)}
 await shot(d);await p.keyboard.press('Escape');assert(!await p.isVisible('#accounts'))
 }else await shot(d);
 }
 assert(data[0].net<0&&data[1].net>0);assert.deepEqual(errors,[]);
 fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(data,null,2));if(name==='改进')assert.deepEqual(data,JSON.parse(fs.readFileSync(out+'/原版.json')));
 if(name==='改进'){
  const count=await p.evaluate(()=>{
   const r=G.history[0];
   if(r.stationCost!==2.7||r.idleCost!==0)throw Error('missing expense detail');
   const legacy={...r};delete legacy.stationRate;delete legacy.stationCost;delete legacy.idleCost;
   G.history=Array.from({length:40},(_,i)=>({...legacy,day:i+1}));
   saveGame();loadGame('blank');G.paused=true;syncUI(true);return G.history.length;
  });
  assert.equal(count,40);await click('#stat-profit');
  assert.match(await p.locator('#accounts').innerText(),/2.70/);
  await p.keyboard.press('Escape');
  await p.evaluate(()=>openChangelog('0.1.9.14'));
  for(const scene of ['queues','ledger']){
    await p.selectOption('#comparison select',scene);
    assert.deepEqual(await p.locator('#comparison img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{await img.decode();return img.naturalWidth}))),[1280,1280]);
  }
 }
 await p.close()
}}finally{await browser.close()}})()
