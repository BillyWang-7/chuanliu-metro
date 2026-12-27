'use strict';
// 楼体沿相同斜轴投影。每宗地单独取种，放大、切换昼夜和读档不会换楼。
function lotSeed(x,y){return Math.imul(Math.round(x*17),73856093)^Math.imul(Math.round(y*17),19349663)}
function facet(c,color,...xy){
  c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.closePath();c.fill();
}
const homesPaint=[
 ['#f9e6bd','#b19378','#ad533c'],['#f9f2df','#ababa1','#566576'],
 ['#e6c5a8','#a17661','#904935'],['#f2e1c9','#b7aa90','#768e88'],
 ['#f6d6a0','#a27c67','#c46b3c']
];
function blockHouse(c,x,y,w,d,h,kind,seed,light=0,snow=0){
  const r=mulberry32(seed),a=-w/2,b=w/2,f=d/2,t=-d/2;
  const old=kind==='lane'||kind==='canal',glass=kind==='glass',shed=kind==='shed';
  const [wall,side,tile]=homesPaint[kind==='canal'?1:old?(r()<.76?1:2):Math.floor(r()*5)];
  const skin=pick(['#327e91','#456387','#367e81','#687b99'],r);
  const H=h*.66,X=-H*.38;
  c.save();c.translate(x,y);
  const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  facet(c,'#2336333d',a,f,b,t,b+h*.38+2,t+h*.18,b+h*.38+2,f+h*.22+2,a+3,f+h*.22+2);
  rect('#383f383d',a-1,t,w+3,d+2);
  facet(c,glass?'#294457':side,b,t,b,f,b+X,f-H,b+X,t-H);
  facet(c,glass?skin:wall,a,f,b,f,b+X,f-H,a+X,f-H);
  const rows=Math.max(1,Math.round(H/(glass?3:3.8))),cols=Math.max(2,Math.floor(w/3.2)),dy=H/rows,dx=w/cols;
  c.save();c.translate(a,f);c.transform(1,0,.38,1,0,0);
  if(glass){
    const reflection=c.createLinearGradient(0,-H,w,0);
    reflection.addColorStop(0,'#c8f2f6aa');reflection.addColorStop(.55,'#d0f7ff00');reflection.addColorStop(1,'#17273b77');
    rect(reflection,0,-H,w,H);
    for(let i=0;i<cols;i++)rect('#edf7f573',i*dx,-H,.48,H);
  }
  const balcony=!glass&&!old&&r()<.55;
  for(let j=0;j<rows;j++){
    const y=-dy*(j+1);
    if(!shed)for(let i=0;i<cols;i++){
      const lit=r()<.32;
      if(!glass||lit&&light>.15)rect(lit&&light>.15?'#ffe09c':old?'#5c463a':'#455c69',i*dx+.6,y+.55,dx*.58,dy*.56);
    }
    if(glass||balcony)rect(glass?'#c6e6eb91':'#fffaeb',0,y,w,.64);
  }
  if(old||shed)rect('#67473b',w*.36,-Math.min(H,3),w*.27,Math.min(H,3));
  c.restore();
  for(let j=0;j<rows;j++){
    const u=(j+.45)/rows;
    facet(c,glass?'#8eb2bc':'#4a5357',b+X*u,t-H*u+1,b+X*u,f-H*u-1,b+X*u-.42,f-H*u-2,b+X*u-.42,t-H*u);
  }
  c.translate(X,-H);
  if(c.snowLayer)registerRoof(c,0,0,w,d);
  if(old||kind==='villa'){
    const ridge=d*.29;
    facet(c,tile,a-1,t,b+1,t,b+1,f,a-1,f);
    facet(c,'#ffffff42',a-1,t,b+1,t,b-1,-ridge,a+1,-ridge);
    facet(c,'#1028344d',b-1,-ridge,b+1,t,b+1,f);
    rect('#faf0d5',a,-ridge-.5,w,.85);
    rect('#493d36',a-1,f-.55,w+2,.75);
    for(let k=a+1;k<b;k+=2)rect('#ffffff26',k,-ridge,.45,f+ridge);
  }else{
    rect(shed?'#8fa5ab':glass?'#b3cdd0':'#e1cfc0',a,t,w,d);
    rect('#fff6e4',a,t,w,.9);rect('#fffee9',a,t,.8,d);
    if(shed){for(let i=a+1;i<b-1;i+=4)rect('#e1efec',i,t,1.4,d)}
    else{
      const top=glass?pick(['#4d8691','#648f8d','#416488'],r):r()<.4?'#8caa69':'#b0a89a';
      rect(top,a+1,t+1,w-2,d-2);
      if(glass&&r()<.47){
        rect('#274554',a*.62,t*.6,w*.64,d*.64);
        rect('#d5e8e8',a*.62-1,t*.6-2,w*.64,d*.64);
      }else{
        rect('#6d777a',a+2,t+2,w*.32,d*.38);
        rect('#fcf5de',a+1.5,t+1,w*.32,d*.38);
      }
    }
  }
  if(snow>.1)rect('rgba(248,252,255,'+Math.min(.86,snow/6)+')',a,t,w,d);
  c.restore();
}
// 由既有片区、地标及水系确定成都街坊，保留经营站点和道路的原坐标。
function chengduBlocks(c,blocked){
  const rand=mulberry32(67528),lots=[],parks=[];
  cdLights[0]=new Path2D();cdLights[1]=new Path2D();
  for(let y=44;y<1460;){
    const h=28+rand()*22;
    for(let x=rand()*39;x<2380;){
      const w=30+rand()*34,cx=x+w/2,cy=y+h/2;x+=w;
      const z=plannerZoneAtFor('blank',cx,cy);
      const core=Math.hypot((cx-760)/495,(cy-438)/325);
      const south=Math.hypot((cx-823)/159,(cy-755)/266);
      const density=Math.min(core,south);
      if(z?.type==='airport'||(!z&&density>.86+rand()*.42)||blocked(cx,cy,-5))continue;
      const type=z?.type||'residential',garden=type==='leisure'||rand()<.09;
      const a=(z?.rot||0)+(rand()-.5)*.09;
      c.save();c.translate(cx,cy);c.rotate(a);
      c.fillStyle='#faf6e8';c.fillRect(-w/2,-h/2,w,h);
      const old=type==='tourism'||(cx<755&&core<.45&&rand()<.75);
      const tower=type==='office'||type==='commercial'&&rand()<.65;
      c.fillStyle=garden?'#97b781':old?'#dbccb4':tower?'#c9d5cc':pick(['#ccd6ae','#d6dbbc','#c2d1b2'],rand);
      c.beginPath();c.roundRect(-w/2+1.6,-h/2+1.6,w-3.2,h-3.2,3);c.fill();
      const nx=Math.max(2,Math.round(w/(tower?24:old?12:17))),ny=Math.max(2,Math.round(h/(old?11:17)));
      for(let j=0;j<ny;j++){
        if(j>0){c.fillStyle='#f6efd9';c.fillRect(-w/2+2,j*h/ny-h/2,w-4,1.4)}
        for(let i=0;i<nx;i++){
          const u=(i+.5)*w/nx-w/2,v=(j+.5)*h/ny-h/2;
          const px=cx+u*Math.cos(a)-v*Math.sin(a),py=cy+u*Math.sin(a)+v*Math.cos(a);
          if(blocked(px,py,-4))continue;
          if(garden||rand()<.18){
            for(let k=0;k<4;k++)parks.push([px+rand()*8-4,py+rand()*8-4,2+rand()*2.4]);
            continue;
          }
          const variant=mulberry32(lotSeed(px,py))();
          if(variant<.13){parks.push([px,py,3.5]);continue}
          const kind=old?'lane':tower&&variant>.4?'glass':type==='university'?'villa':rand()<.4?'villa':'flat';
          const rise=old?4+rand()*3:kind==='glass'?13+rand()*(type==='office'?24:13):kind==='villa'?6:8+rand()*12;
          if(rand()<.76)parks.push([px+w/nx*.39,py+h/ny*.28,1.2+rand()*1.7]);
          lots.push([px,py,w/nx*(.55+rand()*.26),h/ny*(.41+rand()*.21),rise,kind,a]);
        }
      }
      c.restore();
    }
    y+=h;
  }

  for(let [x,y,w,d,h,k,a] of lots.sort((a,b)=>a[1]-b[1])){
    const windows=mulberry32(lotSeed(x,y));
    if(eastBlock(x,y)||blocked(x-h*.25,y-h*.66,-3)||Math.hypot(x-656,y-401)<45)continue;
    const west=x<764&&Math.hypot(x-760,y-435)<185;
    if(west){
      if(windows()<.25){parks.push([x,y,4]);continue}
      k=windows()<.72?'lane':'villa';h=4+windows()*4;
    }else if(k==='glass'&&y<590)h*=.72;
    for(let row=1;row<h*.66;row+=3.4)for(let u=-w/2+1;u<w/2-1;u+=3.4){
      if(windows()<.55)cdLights[k==='glass'?1:0].rect(x+u-row*.38,y+d/2-row-1,1.65,1.25);
    }
    c.save();c.translate(x,y);c.rotate(a);blockHouse(c,0,0,w,d,h,k,lotSeed(x,y));c.restore();
  }
  for(const [x,y,r] of parks)drawTree(c,x,y,r,TREE_PALETTES.jade,rand);
}
// 多尺度山脊，按相邻高程差计算受光，雪线随高程而变。只在构建底图时生成。
function ridgeLand(c,x,y,w,h,angle,ice){
  const r=mulberry32(lotSeed(x,y)),grid=Float32Array.from({length:65536},()=>r()*2-1);
  const noise=(u,v)=>{
    const a=Math.floor(u),b=Math.floor(v),i=(b&255)*256,j=((b+1)&255)*256,k=a&255,l=(a+1)&255;
    u-=a;v-=b;u=u*u*(3-2*u);v=v*v*(3-2*v);
    return lerp(lerp(grid[i+k],grid[i+l],u),lerp(grid[j+k],grid[j+l],u),v);
  };
  const W=Math.round(w*(ice ? .42 : 1)),H=Math.round(h*(ice ? .42 : 1)),tile=document.createElement('canvas');
  tile.width=W;tile.height=H;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(W,H),z=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const u=i/W-.5,v=j/H-.5;
    const warp=noise(3*u+13,5*v)*.14;
    let a=u*6+warp,b=(v+warp)*4,level=0;
    for(let n=1;n>=.05;n*=.54){
      level+=n*(.56-Math.abs(noise(a,b)));
      const q=a*1.8+b*.93;a=b*1.8-a*.93+4;b=q+11;
    }
    const edge=clamp(1-4*u*u-4*v*v+warp*.6,0,1);
    z[j*W+i]=edge*(.65+level);
  }
  for(let i=W+1;i<z.length-W-1;i++){
    const e=z[i],s=clamp((z[i+1]-z[i-1])*.62+(z[i+W]-z[i-W])*.8,-.15,.15);
    const light=clamp(s*(ice?530:435),-49,49)+r()*6;
    const cold=clamp((e-.44)*2.6,0,1),rgb=ice?[127+111*cold,159+85*cold,163+85*cold]:[149-28*e,181-24*e,114+10*e];
    for(let k=0;k<3;k++)img.data[i*4+k]=rgb[k]+light;
    img.data[i*4+3]=255*clamp(e*5,0,1)*Math.min(1,(i%W)/12,(W-i%W)/12,i/W/10,(H-i/W)/10);
  }
  ctx.putImageData(img,0,0);
  c.save();c.translate(x,y);c.rotate(angle);c.drawImage(tile,-w/2,-h/2,w,h);
  for(let i=0;i<1150;i++){
    const u=r(),v=r(),e=z[Math.floor(v*H)*W+Math.floor(u*W)];
    if(e<.12||ice&&e>.47)continue;
    const px=(u-.5)*w,py=(v-.5)*h,b=(ice?8:3)*(.6+r()*.9);
    facet(c,'#325e4b88',px,py-b,px+b*.6,py,px-b*.6,py);
    facet(c,'#d5eab675',px,py-b,px,py,px-b*.6,py);
  }
  c.restore();
}

// 站区用同一组地块逐步施工与更新。只缓存空间位置，成长数据始终来自运营存档。
const stationParcels=new WeakMap();
function parcelsFor(s){
  if(stationParcels.has(s))return stationParcels.get(s);
  const yun=G.cityId==='yunqi',r=mulberry32(lotSeed(s.x,s.y)),lots=[];
  const area=yun&&urbanAreas.find(([x,y,w,h])=>((s.x-x)/w)**2+((s.y-y)/h)**2<1.25);
  const angle=area?area[4]:plannerZoneAtFor(G.cityId,s.x,s.y)?.rot||0;
  const ca=Math.cos(angle),sa=Math.sin(angle),world=worldOf(G.cityId);
  const roads=roofLayers[bgKeyFor(G.cityId)]?.roads||[];
  for(let k=0;k<230&&lots.length<12;k++){
    const span=k<55?3:5;
    const u=(Math.floor(r()*(span*2+1))-span)*21,v=(Math.floor(r()*(span*2+1))-span)*19;
    const x=s.x+u*ca-v*sa,y=s.y+v*ca+u*sa;
    if(x<15||y<24||x>world.w-15||y>world.h-12||Math.hypot(u,v)<26)continue;
    if(lots.some(b=>b.x===x&&b.y===y)||!dryLand(G.cityId,x,y))continue;
    if(plannerZoneAtFor(G.cityId,x,y)?.type==='airport')continue;
    if(yun){
      if(inSight(x,y)||inSight(x,y-14)||inSight(x-8,y)||inSight(x+8,y)||arterials.some(p=>distToPolyline(x,y,p)<18))continue;
      if(ringRoads.some(([a,b,w,h,t])=>{
        const dx=x-a,dy=y-b;
        return Math.abs(Math.hypot((dx*Math.cos(t)+dy*Math.sin(t))/w,(dy*Math.cos(t)-dx*Math.sin(t))/h)-1)*h<18;
      }))continue;
    }else if(roads.some(([pts,w])=>distToPolyline(x,y,pts)<10+w*.5)||Math.hypot(x-760,y-435)<36)continue;
    lots.push({x,y,angle,seed:lotSeed(x,y),id:lots.length});
  }
  stationParcels.set(s,lots);return lots;
}
function stationWorks(c,x,y){
  c.fillStyle='#ad906e';c.fillRect(x-9,y-6,18,12);
  c.fillStyle='#e6d5ae';c.fillRect(x-7,y-5,14,9);
  c.fillStyle='#717977';c.fillRect(x-6,y-4,6,7);c.fillRect(x+1,y,5,3);
  c.strokeStyle='#754627';c.lineWidth=2.5;
  c.beginPath();c.moveTo(x+4,y+2);c.lineTo(x+4,y-19);c.moveTo(x-12,y-16);c.lineTo(x+10,y-16);c.stroke();
  c.lineWidth=1.5;c.strokeStyle='#ffba32';c.stroke();
  c.lineWidth=.7;c.strokeStyle='#583e30';c.beginPath();c.moveTo(x-9,y-16);c.lineTo(x-9,y-9);c.stroke();
}
// 跨站点共享间距与高度限制。全图选址后再按镜头裁剪，避免拖动地图时楼群跳动。
const developmentPlans=new WeakMap();
function neighborhoodPlan(){
  const stations=G.city.stations,works=new Set(G.lines.filter(l=>l.building).flatMap(l=>l.stationIds));
  const signature=G.lines.map(l=>l.stationIds.join(',')+':'+l.loop).join(';')+'|'+stations.map(s=>{
    const ss=G.stationState[s.id];
    return [s.id,stage(ss),ss.use,works.has(s.id),G.servedSet.has(s.id)].join('.');
  }).join('|');
  const cached=developmentPlans.get(G);
  if(cached?.signature===signature)return cached.sites;
  const tracks=G.lines.map(l=>{
    const pts=l.stationIds.map(id=>{const s=G.city.stationMap[id];return [s.x,s.y]});
    if(l.loop)pts.push(pts[0]);
    return pts;
  });
  const sites=[],yun=G.cityId==='yunqi',candidates=[];
  for(const s of stations){
    const ss=G.stationState[s.id],n=stage(ss);
    if(!n&&!works.has(s.id))continue;
    const nearby=stations.filter(a=>a!==s&&G.servedSet.has(a.id)&&Math.hypot(a.x-s.x,a.y-s.y)<165).length;
    const quota=[1,1,nearby>=3?1:2,nearby>=3?1:3][n];
    const owner={count:0,quota,towers:0};
    const lots=parcelsFor(s);
    for(const lot of lots){
      const {x,y,seed}=lot;
      if(stations.some(a=>Math.hypot(a.x-x,a.y-y)<24))continue;
      const zone=plannerZoneAtFor(G.cityId,x,y);
      if(!yun&&Math.abs(x-850)<83&&Math.abs(y-785)<54)continue;
      if(zone?.type==='leisure'||zone?.type==='airport')continue;
      const old=zone?.type==='tourism'||(!yun&&Math.hypot(x-714,y-430)<142)||(yun&&Math.hypot(x-2330,y-2041)<163);
      const cbd=zone?.type==='office'||zone?.type==='commercial';
      const r=mulberry32(seed);
      const high=n===3&&cbd&&!old&&ss.use!=='homes'&&r()<(ss.use==='shops' ? .92 : .58);
      const shape=old?(yun&&y>3000?'canal':'lane'):high?'glass':ss.use==='shops'?'shop':r()<.4?'villa':'flat';
      const h=old?4+r()*4:high?23+r()*15:shape==='villa'?5+r()*4:6+r()*4+n*2.4;
      const w=old?12+r()*5:10+r()*7,d=6+r()*4;
      candidates.push({lot,n,owner,shape,h,w,d,high,score:lot.id+.4*r()});
    }
  }
  candidates.sort((a,b)=>a.score-b.score);
  for(const b of candidates){
    const {x,y}=b.lot;
    if(b.owner.count>=b.owner.quota||b.high&&b.owner.towers)continue;
    const roofY=y-(b.n?b.h*.7:19),roofX=x-b.h*.25;
    // 以旋转后的最远角作保守包围，避免工地和屋檐压住保护街坊。
    const reach=b.n?Math.hypot(b.w+b.h*.3,b.d+b.h*.74):24;
    if(!yun&&[[787,407,866,464],[752,317,838,409],[614,374,697,425],[660,438,715,472],[734,408,786,462],[695,316,753,365]].some(
      ([a,b,u,v])=>Math.hypot(x-clamp(x,a,u),y-clamp(y,b,v))<reach))continue;
    if(!dryLand(G.cityId,roofX,roofY)||!dryLand(G.cityId,x,y+5))continue;
    if(tracks.some(p=>distToPolyline(x,y,p)<16||distToPolyline(roofX,roofY,p)<16||distToPolyline((x+roofX)/2,(y+roofY)/2,p)<16))continue;
    if(stations.some(s=>Math.hypot(s.x-roofX,s.y-roofY)<25))continue;
    if(sites.some(a=>Math.hypot(a.lot.x-x,a.lot.y-y)<(!a.n&&!b.n?154:a.high&&b.high?165:a.high||b.high?72:48)))continue;
    sites.push(b);b.owner.count++;if(b.high)b.owner.towers++;
  }
  sites.sort((a,b)=>a.lot.y-b.lot.y);
  developmentPlans.set(G,{signature,sites});return sites;
}
function developedBlocks(c,nf){
  if(cam.zoom<.28||G.planSite||G.tab==='growth'&&G.baseView)return;
  const overview=G.tab==='growth',o=worldToScreen(0,0),z=cam.zoom;
  c.save();c.translate(o.x,o.y);c.scale(z,z);
  for(const {lot:{x,y,angle,seed},n,h,w,d,shape} of neighborhoodPlan()){
    if(x*z+o.x<230||x*z+o.x>view.w+55||y*z+o.y< -45||y*z+o.y>view.h+120)continue;
    c.save();c.translate(x,y);c.rotate(angle);
    if(overview){
      c.fillStyle='#ffd254aa';c.beginPath();c.ellipse(0,0,15,10,0,0,Math.PI*2);c.fill();
      c.strokeStyle='#ae6428';c.lineWidth=1;c.stroke();
    }
    if(!n)stationWorks(c,0,0);
    else{
      const snow=G.snow[climateAt(x,y)];
      blockHouse(c,0,0,w,d,h,shape,seed,nf,snow);
      if(shape==='shop'){
        c.fillStyle=seed%2?'#c34f2e':'#18655b';c.fillRect(-w/2,d/2-2,w,1.6);
        c.fillStyle='#fff1dc';for(let i=-w/2;i<w/2-1;i+=3)c.fillRect(i,d/2-2,1,1.6);
      }else if(shape==='lane'||shape==='canal'){
        blockHouse(c,-w*.44,d*.56,4,6,h*.75,shape,seed+13,nf,snow);
      }
      if(overview){
        c.strokeStyle='#fff2a1';c.lineWidth=1.3;c.strokeRect(-h*.25-w/2,-h*.66-d/2,w,d);
      }
    }
    c.restore();
  }
  c.restore();
}
// 平原上的林盘和灌渠。以小路串联院落，在城区外自然收疏。
function farmClusters(c){
  const r=mulberry32(89733);
  for(let i=0;i<480;i++){
    const x=r()*2400,y=r()*1500;
    if(Math.hypot((x-760)/570,(y-425)/342)<1||Math.hypot((x-830)/185,(y-780)/275)<1)continue;
    if(plannerZoneAtFor('blank',x,y)||!dryLand('chengdu',x,y))continue;
    c.save();c.translate(x,y);c.rotate((r()-.5)*.92);
    const size=14+r()*21;
    for(let k=0;k<4;k++){
      const u=k%2*size-size,v=k<2?-size*.61:1;
      c.fillStyle=pick(['#d1d9a9','#e4d7a5','#b9cb9b','#e3daaa','#c9d4b6'],r);
      c.fillRect(u,v,size-1,size*.6);
      c.fillStyle='#fffaee53';
      for(let j=1;j<5;j++)c.fillRect(u+1,v+j*size*.12,size-3,.6);
    }
    c.fillStyle='#9fb7a8';c.fillRect(-size,-.8,size*2,1.4);
    if(r()<.44){
      for(let k=0;k<8;k++)drawTree(c,r()*17-13,r()*10-13,r()*2.4+1.6,TREE_PALETTES.jade,r);
      blockHouse(c,5,-5,10,5,4,'canal',i);
    }
    c.restore();
  }
}
const cdLights=[new Path2D(),new Path2D()];
function lightChengdu(c,nf){
  if(nf<.12||G.cityId==='yunqi'||cam.zoom<.33)return;
  const o=worldToScreen(0,0);
  c.save();c.translate(o.x,o.y);c.scale(cam.zoom,cam.zoom);
  c.globalCompositeOperation='screen';c.globalAlpha=nf*.92;
  c.fillStyle='#ffcb64';c.fill(cdLights[0]);c.fillStyle='#a0f1ff';c.fill(cdLights[1]);
  if(cam.zoom>.85&&Math.abs(cam.x-656)<view.w/cam.zoom+60&&Math.abs(cam.y-400)<view.h/cam.zoom+45){
    c.globalAlpha=nf*.85;
    c.drawImage(courtLighting(),615,375,82,50);
  }
  const glow=document.getElementById('tianfu-lights');
  if(glow?.naturalWidth){
    c.translate(850,751);c.rotate(-.065);
    c.globalAlpha=nf*.84;
    c.drawImage(glow,-26,-46.8,52,52);
  }
  c.restore();
}

// 灯笼、檐下暖光共用一块小缓存，不为全城分配第二张夜景底图。
let courtLightTile;
function courtLighting(){
  if(courtLightTile)return courtLightTile;
  const tile=courtLightTile=document.createElement('canvas');
  tile.width=656;tile.height=400;
  const c=tile.getContext('2d');
  c.scale(8,8);c.translate(-615,-375);
  for(const [zone,,a,b,w,d,h] of districtPlots){
    if(zone!==0)continue;
    const x=a-.24*h,y=b-.6*h;
    if(w<=d)continue;
    const rng=mulberry32(lotSeed(x,y)),ty=y+d/2+.35;
    for(let u=x-w*.39;u<x+w*.4;u+=1.6){
      if(rng()<.32)continue;
      const g=c.createRadialGradient(u,ty,0,u,ty,2.1);
      g.addColorStop(0,'#ffb450bd');g.addColorStop(1,'#e2651800');
      c.fillStyle=g;c.fillRect(u-2.1,ty-2.1,4.2,4.2);
      c.fillStyle='#ffcb72';c.fillRect(u-.31,ty-.3,.62,.52);
    }
  }
  return tile;
}
