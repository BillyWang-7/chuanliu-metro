// Offline build only. Render in a fresh browser so map lighting never mutates a player's game.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.EDGE_BIN});
 try{
  const p=await b.newPage();
  await p.route('**/*',route=>{
   const u=new URL(route.request().url()),f=u.pathname.slice(1);
   if(u.origin!=='http://localhost'||!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(html|png|js|webp|css|svg)$/.test(f)||!fs.existsSync(f))return route.abort();
   return route.fulfill({path:f});
  });
  await p.goto('http://localhost/index.html');
  await p.waitForSelector('[data-start=chengdu]',{timeout:20000});
  fs.mkdirSync('assets/central',{recursive:true});
  const tiles=await p.evaluate(()=>{
   const {x,y,w,h,cols,rows,scale}=centralGrid;
   const c=document.createElement('canvas');c.width=w*cols*scale;c.height=h*rows*scale;
   const ctx=c.getContext('2d');ctx.scale(scale,scale);ctx.translate(-x,-y);
   paintChengdu(ctx);ctx.fillStyle='rgba(255,250,240,0.025)';ctx.fillRect(x,y,w*cols,h*rows);
   const tile=document.createElement('canvas'),out=[];
   tile.width=w*scale;tile.height=h*scale;
   for(let i=0;i<rows*cols;i++){
    tile.getContext('2d').drawImage(c,-(i%cols)*tile.width,-Math.floor(i/cols)*tile.height);
    out.push(tile.toDataURL('image/webp',.97));
   }
   return out;
  });
  tiles.forEach((url,i)=>{assert.ok(url.startsWith('data:image/webp;base64,'));fs.writeFileSync('assets/central/'+i+'.webp',Buffer.from(url.split(',')[1],'base64'))});
  console.log(tiles.length,'tiles');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
