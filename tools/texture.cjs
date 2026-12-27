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
 for(const [key,x,y] of [['westend',656,400],['eastend',849,427],['southend',817,754]]){
  await p.evaluate(([x,y])=>{focusWorld(x,y,4.2);updateCamera(4)},[x,y]);
  await p.waitForFunction(()=>centralCache.size&&[...centralCache.values()].every(t=>t.ready));
  await p.waitForTimeout(550);
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+v+'-'+key+'.png'});
 }
 if(v==='0.1.9.13'){
  // File URLs can display local images but do not grant canvas readback.
  const bytes=require('node:fs').readFileSync('assets/texture.png','base64');
  const pixels=await p.evaluate(async bytes=>{
   const im=document.getElementById('texture');
   const original=im.getAttribute('src');
   im.src='data:image/png;base64,'+bytes;await im.decode();
   function surface(){
    const canvas=document.createElement('canvas');
    canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;
    return canvas.getContext('2d',{willReadFrequently:true});
   }
   const full=surface(),joined=surface();
   full.drawImage(im,0,0);
   for(const [i,[x,y]] of districtOrigins.entries()){
    joined.setTransform(12,0,0,12,-12*x,i*768-12*y);
    districtImage(joined,i);
   }
   const a=full.getImageData(0,0,1152,2304).data,b=joined.getImageData(0,0,1152,2304).data;
   let different=0,border=0;
   for(let j=0;j<a.length;j+=4){
    if(a[j]!==b[j]||a[j+1]!==b[j+1]||a[j+2]!==b[j+2]||a[j+3]!==b[j+3])different++;
    const x=(j/4)%1152,y=Math.floor(j/4608)%768;
    if(a[j+3]&&(x<2||x>=1150||y<2||y>=766))border++;
   }
   im.src=original;await im.decode();
   return {different,border};
  },bytes);
  console.log(pixels);assert.deepEqual(pixels,{different:0,border:0});
  const report=await p.evaluate(()=>{
   const im=document.getElementById('texture'),groups=[0,0,0];
   let collisions=0,clipped=0;
   districtPlots.forEach(([i,,x,y,w,d,h],k)=>{
    groups[i]++;
    const [u,b]=districtOrigins[i];
    if(x-.24*h-w/2<u||x+w/2>u+96||y-.6*h-d/2<b||y+d/2>b+64)clipped++;
    for(const [,,a,t,W,D] of districtPlots.slice(0,k))
     if(2*Math.abs(x-a)<w+W&&2*Math.abs(y-t)<d+D)collisions++;
   });
   return [im.naturalWidth,im.naturalHeight,groups,collisions,clipped,courtBounds.length];
  });
  console.log(report);assert.deepEqual(report,[1152,2304,[45,15,9],0,0,15]);
  for(const [key,x,y,h,snow] of [['westnight',656,400,22,0],['eastnight',849,427,22,0],['southnight',817,754,22,0],['westsnow',656,400,12,6]]){
   await p.evaluate(([x,y,h,snow])=>{G.hour=h;G.day=350;G.snow.fill(snow);climateKey='';focusWorld(x,y,4.2);updateCamera(4);render(performance.now())},[x,y,h,snow]);
   await p.waitForTimeout(480);
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+key+'.png'});
  }
  await p.evaluate(()=>openChangelog('0.1.9.13'));
  for(const scene of ['westend','eastend','southend']){
   await p.selectOption('#comparison select',scene);
   const widths=await p.locator('#comparison img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{await img.decode();return img.naturalWidth})));
   assert.deepEqual(widths,[1920,1920]);
  }
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
