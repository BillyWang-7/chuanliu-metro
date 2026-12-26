const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.setDefaultTimeout(8000);
  await p.goto(require('node:url').pathToFileURL(process.cwd()+'/index.html').href);
  await p.click('[data-start=yunqi]');await p.click('#tut-skip');
  const version=await p.evaluate(()=>APP_VERSION);
  for(const [scene,x,y,h] of [['oldtown',2370,2020,10],['campus',2020,2380,10],['canal',3520,3450,10],['lights',2720,1940,21],['hub',2510,2850,10],['port',4080,2010,10],['center',2520,2110,10]]){
    await p.evaluate(([x,y,h,scene])=>{
      G.hour=h;G.regionalSky={[weatherRegion()]:0};G.paused=true;$('#toasts').replaceChildren();
      focusWorld(x,y,scene==='center'?1.14:2.6);updateCamera(3);
    },[x,y,h,scene]);
    await p.waitForTimeout(300);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-'+scene+'.png'});
  }
  if(version.replace(/^0[.]/,'').localeCompare('1.9.3','en',{numeric:true})>=0){
    await p.selectOption('#sights','0');
    console.log(await p.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      check(cam.tzoom===2.6,'导览缩放');
      const times=[1,59,60,152,244,335,366].map(d=>calendar(d));
      check(times.map(t=>t.season).join('')==='冬冬春夏秋冬冬'&&times[6].year===2,'季节切换');
      for(const year of [4,100,400]){
        const first=1+365*(year-1)+Math.floor((year-1)/4)-Math.floor((year-1)/100)+Math.floor((year-1)/400);
        const leap=year!==100;
        check(calendar(first+59).date===(leap?'2月29日':'3月1日'),'闰年 '+year);
        check(calendar(first+(leap?366:365)).year===year+1,'跨年');
      }
      G.regionalSky={};
      let snow=0,rain=0,desert=0;
      for(let day=1;day<=365;day++)for(const hour of [0,6,12,18]){
        G.day=day;G.hour=hour;
        const local=conditions();
        check(local.every(r=>![7,8].includes(r.sky)||r.temp<=0),'高温降雪');
        check(local[7].sky<7,'雨林下雪');
        if([7,8].includes(local[1].sky))snow++;
        if([3,4,5].includes(local[7].sky))rain++;
        if([3,4,5].includes(local[3].sky))desert++;
      }
      check(snow>0&&rain>desert,'地区差异');
      for(let i=0;i<ringRoads.length+arterials.length;i++)for(let k=0;k<1000;k++){
        const [x,y]=trafficPose(i,k/1000);
        if(i>=ringRoads.length)check(distToPolyline(x,y,arterials[i-ringRoads.length])<.001,'主路脱轨');
        else{
          const [u,v,a,b,t]=ringRoads[i];
          check(Math.abs(Math.hypot(((x-u)*Math.cos(t)+(y-v)*Math.sin(t))/a,((y-v)*Math.cos(t)-(x-u)*Math.sin(t))/b)-1)<.001,'环路脱轨');
        }
      }
      G.day=1;G.hour=7;G.regionalSky={4:8};G.snow.fill(0);
      for(let i=0;i<60;i++)simulate(.05);
      const depth=G.snow[4];
      check(depth>0,'无积雪');saveGame();loadGame('yunqi');G.paused=true;
      check(G.snow[4]===depth,'积雪丢失');
      focusWorld(2340,2041,2.2);updateCamera(3);
      return {snow,rain,desert,depth};
    }));
    await p.waitForTimeout(600);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-winter.png'});
    assert.ok(await p.evaluate(()=>{G.regionalSky={[weatherRegion()]:0};G.day=180;G.hour=12;advanceSnow(5);return !G.snow[4]}));
    await p.evaluate(()=>{G.day=285;focusWorld(2340,2041,2.2);updateCamera(3)});
    await p.waitForTimeout(400);
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+version+'-autumn.png'});
  }
  assert.deepEqual(errors,[]);
  console.log(version,'街区实机截图通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
