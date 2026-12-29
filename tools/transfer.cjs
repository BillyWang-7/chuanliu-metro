// Set BASELINE to the extracted 0.1.9.13 game directory.
const out=process.env.SHOTS||require('node:fs').mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'metro-'));
const {chromium}=require('playwright'),assert=require('assert/strict'),fs=require('fs');
(async()=>{let b=await chromium.launch({executablePath:process.env.EDGE_BIN});try{
for(let folder of process.argv.slice(2).length?process.argv.slice(2):['基线','改进','手动']){
let p=await b.newPage({viewport:{width:1280,height:720}});p.setDefaultTimeout(5000);let errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
await p.goto(require('url').pathToFileURL((folder==='改进'?process.cwd():process.env.BASELINE)+'/index.html').href);
await p.click('[data-start=blank]');await p.click('#btn-new-line');for(let i=0;i<3;i++)await p.locator('[data-pick]').nth(i).click();await p.click('#dock-finish');
await p.click('#btn-new-line');await p.click('#zoom-fit');await p.waitForTimeout(900);
for(let name of ['火车北站','天府广场','火车南站','金融城','天府机场']){
 const xy=await p.evaluate(n=>{const s=G.city.stations.find(s=>s.name===n),r=$('#game-canvas').getBoundingClientRect(),pt=worldToScreen(s.x,s.y);return [pt.x+r.x,pt.y+r.y]},name);
 await p.mouse.click(...xy);
}
await p.click('#dock-finish');await p.click('[data-tab=dispatch]');
await p.click('#ops [data-route="L1"]');
const sample=await p.evaluate(()=>{
let seed=7712;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<3600;i++){
 simulate(.02);
 let rows=G.lines[0].stationIds.map(id=>{const ss=G.stationState[id],n=ss.waiting.filter(r=>r.route.lines[r.leg]==='L1').length;return [id,n,ss.waiting.length-n]});
 let [id,n,m]=rows[0],other=Math.max(rows[1][1],rows[2][1]);
 if((m>n*2&&m+n>=39&&other>n+1)||i===3599){syncUI(true);return {i,rows,h:G.hour,version:APP_VERSION}}
}
});console.log(folder,sample);await p.waitForTimeout(450);console.log(await p.locator('.watch').innerText());await p.screenshot({path:out+'/'+folder+'.png'});assert.deepEqual(sample.rows,[['P1',1,38],['P2',6,0],['P5',2,0]]);
const initial=await p.locator('[data-queue]').innerText(),from=await p.locator('[data-locate]').innerText();
assert(from.includes(folder==='改进'?'春熙路':'天府广场'));
const before=await p.evaluate(()=>G.cash);
if(folder==='改进'){
 assert((await p.locator('[data-interchange]').innerText()).includes('3800'));
 await p.click('[data-interchange]');await p.waitForTimeout(300);
 assert.equal(await p.evaluate(()=>G.selectedLine),'L2');
 assert((await p.locator('[data-locate]').innerText()).includes('天府广场'));
 assert.equal(await p.locator('[data-follow]').innerText(),'恢复跟随');
 assert.equal(await p.evaluate(()=>G.cash),before);
 await p.screenshot({path:out+'/锁定.png'});
}
if(folder==='手动')await p.click('#ops [data-route="L2"]');
await p.click('[data-action=buy-train]');
assert.equal(await p.evaluate(()=>G.cash),before-85);
const outcome=await p.evaluate(()=>{
 let seed=224;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let sum=0,peak=0,over=0,all=0;
 for(let i=0;i<150;i++){
  simulate(.02);const ss=G.stationState.P1,n=ss.waiting.filter(r=>r.route.lines[r.leg]==='L2').length*100;
  sum+=n;peak=Math.max(peak,n);if(ss.waiting.length>=waitCap(ss.level)*.8)over++;
  all+=servedList().reduce((a,s)=>a+G.stationState[s.id].waiting.length*100,0)
 }
 syncUI(true);return {trains:G.lines.map(l=>l.trains.length),mean:Math.round(sum/150),peak,overMinutes:over*1.2,networkMean:Math.round(all/150),cash:G.cash}
});
if(folder==='手动')assert.deepEqual(outcome,JSON.parse(fs.readFileSync(out+'/改进.json')).outcome);
console.log(outcome);assert.deepEqual(errors,[]);
fs.writeFileSync(out+'/'+folder+'.json',JSON.stringify({sample,initial,from,before,outcome,errors},null,2));
await p.close();
}
}finally{await b.close()}})()
