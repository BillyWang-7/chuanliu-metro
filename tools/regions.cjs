const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
 for(const city of ['chengdu','blank','yunqi']){
 const p=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
 await p.click('[data-start='+city+']');
 const result=await p.evaluate(city=>{
   $('#tut-skip').click();G.paused=true;
   const yun=city==='yunqi',first=yun?[985,3280]:[790,440],second=yun?[2510,2130]:[2050,780];
   const move=([x,y])=>{focusWorld(x,y,1.85);updateCamera(3);return weatherRegion()};
   const set=k=>{skyMenu.options[10].disabled=weatherRegion()!==3;skyMenu.value=String(k);skyMenu.onchange()};
   const check=(v,msg)=>{if(!v)throw Error(msg)};
   const a=move(first),b=move(second);
   check(a!==b,'same region');
   move(first);set(yun?9:4);
   const f=G.fronts[a],target=yun?9:4;
   check(f.from.weights[target]===0,'baseline');
   G.clock+=.9;climateKey='';const mid=conditions()[a].weights[target];
   check(mid>.45&&mid<.56,'fade in '+mid);
   G.clock+=1;climateKey='';check(conditions()[a].weights[target]===1,'full');
   move(second);set(8);G.clock+=2;climateKey='';advanceSnow(1);
   check(G.snow[b]>1&&G.snow[a]===0,'local snow');
   check(conditions()[a].sky===target&&conditions()[b].sky===8,'local overrides');
   saveGame();loadGame(city);G.paused=true;
   check(conditions()[a].sky===target&&conditions()[b].sky===8,'restore');
   move(first);set(0);G.clock+=.9;climateKey='';
   check(Math.abs(conditions()[a].weights[target]-.5)<.03,'fade out');
   set('auto');check(!(a in G.regionalSky)&&G.regionalSky[b]===8,'independent auto');
   G.regionalSky={};G.fronts={};climateKey='';
   const months=new Set(),natural=new Set(),spread=new Set();
   for(let d=1;d<=365;d++)for(const h of [0,6,12,18]){
     G.day=d;G.hour=h;const all=conditions();
     if(all.some((q,i)=>i!==3&&q.sky===9))throw Error('non-desert dust');
     if(all[3].sky===9)months.add(calendar(d).season);
     natural.add(all[a].sky);if(all[a].sky!==all[b].sky)spread.add(d);
   }
   check(months.size&&spread.size>100,'auto climate');
   return [a,b,mid,G.snow[b],natural.size,spread.size];
 },city);
 console.log(city,result);assert.deepEqual(errors,[]);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
