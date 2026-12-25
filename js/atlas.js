'use strict';

// 地块坐标与车站共用世界单位，图集仅提供屋顶、庭院和公园的材质。
const blockArt=document.getElementById('block-art');
blockArt.addEventListener('load',()=>{
  delete CITY_BACKGROUNDS.yunqi;
  if(!$('#city-modal').classList.contains('hidden'))rerenderCityPreviews();
});
const urbanAreas=[
  // 中心、东西半径、南北半径、街道偏转、街坊尺度
  [2520,2160,777,692,-.12,96],[4025,2250,307,617,.13,100],
  [3550,3310,410,364,-.32,106],[2060,910,245,178,.17,92],
  [2870,4490,226,178,.11,89],[960,3250,222,161,-.24,82],
  [540,650,199,144,.25,85],[1830,3540,165,128,-.28,80],
  [1170,4100,159,130,.18,76],[2520,4700,180,124,-.14,81]
];
function urbanType(x,y,rng){
  const d=(a,b)=>Math.hypot(x-a,y-b);
  if(rng()<.13)return 3;
  if(d(2400,2070)<179 || d(3520,3460)<146)return 0;
  if(d(2760,2010)<238 || d(2460,2590)<155 || d(4010,2360)<190)return 2;
  if(d(2100,2410)<170)return 3;
  return rng()<.17?0:1;
}
function paintBoroughs(c){
  const rng=mulberry32(320643),air=PLANNER_ZONES.filter(z=>z.type==='airport');
  const sw=blockArt.naturalWidth/4,sh=blockArt.naturalHeight/4;
  if(!sw)return;
  c.save();
  c.imageSmoothingQuality='high';
  for(const [cx,cy,rx,ry,angle,step] of urbanAreas){
    c.save();c.translate(cx,cy);c.rotate(angle);
    for(let j=-Math.floor(ry/step);j<=ry/step;j++){
      const v=j*step,shift=(j%3)*step*.15;
      for(let i=-Math.floor(rx/step);i<=rx/step;i++){
        const u=i*step+shift;
        if((u/rx)**2+(v/ry)**2>.87+rng()*.25)continue;
        const x=cx+u*Math.cos(angle)-v*Math.sin(angle),y=cy+u*Math.sin(angle)+v*Math.cos(angle);
        if(isOcean(x,y)||air.some(a=>Math.hypot(a.cx-x,a.cy-y)<115))continue;
        const type=urbanType(x,y,rng),col=Math.floor(4*rng()),w=step-5;
        if((u/rx)**2+(v/ry)**2>.69 && rng()<.42)continue;
        c.fillStyle='#fff5de';c.fillRect(u-step/2,v-step/2,step,step);
        c.save();c.translate(u,v);
        if(rng()<.5)c.scale(-1,1);
        c.globalAlpha=.76+rng()*.14;
        c.drawImage(blockArt,sw*col+3,sh*type+3,sw-6,sh-6,-w/2,-w/2,w,w);
        c.restore();
      }
    }
    c.restore();
  }
  c.restore();
}
function paintWaterfront(c){
  const t=terrainFor('yunqi'),rng=mulberry32(9291);
  c.save();c.lineCap='round';c.lineJoin='round';
  t.rivers.forEach((r,i)=>{
    for(const [width,col] of [[74,'#84b57b'],[58,'#c4d593'],[46,'#f7edcd'],[39,'#398e9a'],[35,'#5cb9c0'],[23,'#64c4c6']]){
      c.beginPath();r.forEach(([x,y])=>c.lineTo(x,y));c.lineWidth=width*(i?.48:1);c.strokeStyle=col;c.stroke();
    }
    for(let j=1;j<r.length;j++){
      const [x,y]=r[j-1],dx=r[j][0]-x,dy=r[j][1]-y,len=Math.hypot(dx,dy);
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
      for(let a=0;a<len;a+=8){
        for(const side of [-1,1]){
          const b=(i?15:30)*side+rng()*6-3;
          c.fillStyle=pick(['#468766','#387657','#7aa257','#dcae4a'],rng);
          c.beginPath();c.arc(a,b,2+rng()*4,0,Math.PI*2);c.fill();
        }
        if(rng()<.42){c.fillStyle='#ffffff85';c.fillRect(a,(rng()-.5)*(i?9:22),3+rng()*10,1.1)}
      }
      c.restore();
    }
  });
  t.lakes.forEach(l=>{
    for(const [pad,col] of [[12,'#8eb475'],[6,'#faf2d5'],[0,'#62bec3'],[-12,'#52a9b9']]){
      c.beginPath();c.ellipse(l.cx,l.cy,l.rx+pad,l.ry+pad,0,0,Math.PI*2);c.fillStyle=col;c.fill();
    }
  });
  c.restore();
}
const ringRoads=[[2530,2100,335,260,-.12,9],[2530,2170,662,561,-.12,12],[4000,2230,234,396,.08,8],[3510,3320,281,211,-.3,8]];
function paintBoulevards(c){
  c.save();c.lineCap='round';c.lineJoin='round';
  const draw=(w)=>{
    for(const [width,col] of [[w+6,'#46595a50'],[w+3,'#fff9dc'],[w,'#c6aa76'],[w-2,'#f8dfad'],[1.4,'#ac9c79']]){
      c.lineWidth=width;c.strokeStyle=col;c.stroke();
    }
  };
  for(const [x,y,rx,ry,a,w] of ringRoads){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);draw(w);
  }
  for(const road of [
    [[1510,2220],[2060,2145],[2380,2105],[2710,2062],[3230,1990],[3490,2015],[3910,2210],[4220,2300]],
    [[2520,1260],[2530,1530],[2542,1920],[2610,2440],[2550,2870],[2590,3290]],
    [[1860,2640],[2080,2490],[2320,2320],[2500,2160],[2760,1880],[2900,1710]],
    [[2070,1600],[2300,1850],[2700,2260],[3040,2560],[3540,2920],[3800,3310]]
  ]){
    c.beginPath();road.forEach(([x,y])=>c.lineTo(x,y));draw(7);
  }
  // 环路换道匝道和桥面伸缩缝。
  for(const [x,y] of [[2198,2129],[2860,2043],[2542,1841],[2593,2350],[1878,2155],[3180,1996]]){
    c.save();c.translate(x,y);c.rotate(-.12);
    for(const d of [1,-1]){
      c.beginPath();c.moveTo(-48*d,0);c.bezierCurveTo(-8*d,0,-15*d,42*d,2*d,28*d);
      c.bezierCurveTo(15*d,15*d,14*d,0,45*d,0);
      c.strokeStyle='#987e54';c.lineWidth=5;c.stroke();c.strokeStyle='#fff2cb';c.lineWidth=3.5;c.stroke();
    }
    c.restore();
  }
  // 城东工业码头与堆场。
  for(let i=0;i<5;i++){
    const y=1920+i*106,x=coastX(y)-66;
    c.save();c.translate(x,y);c.rotate(-.1);
    c.fillStyle='#b8b8a4';c.fillRect(-76,-39,160,78);
    for(let j=0;j<3;j++){
      c.fillStyle='#ddd9c8';c.fillRect(34,-34+j*25,93,14);
      c.fillStyle='#466472';c.fillRect(-67,-35+j*25,51,18);
      for(let k=0;k<7;k++){
        c.fillStyle=['#b95337','#4b807c','#e1a64a'][(k+j)%3];c.fillRect(-12+k*9,-32+j*25,7,15);
      }
    }
    c.restore();
  }
  c.restore();
}

// 沿街灯与窗光仅绘制可见部分，共用昼夜权重。
function cityLights(c,nf){
  if(!G.metro||nf<.12)return;
  c.save();
  const offset=worldToScreen(0,0);
  c.translate(offset.x,offset.y);c.scale(cam.zoom,cam.zoom);
  c.globalCompositeOperation='screen';c.globalAlpha=nf;
  for(const [x,y,rx,ry,a,w] of ringRoads){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);
    c.lineWidth=w;c.strokeStyle='#ffae4d65';c.stroke();
    c.setLineDash([2,7]);c.strokeStyle='#ffe197';c.lineWidth=3;c.stroke();c.setLineDash([]);
  }
  for(const z of PLANNER_ZONES){
    const px=z.cx*cam.zoom+offset.x,py=z.cy*cam.zoom+offset.y,r=cam.zoom*145;
    if(px<310-r||px>view.w+r||py< -r||py>view.h+r)continue;
    const rng=mulberry32(z.cx*53+z.cy);
    const light=c.createRadialGradient(z.cx,z.cy,0,z.cx,z.cy,128);
    light.addColorStop(0,z.type==='office'?'#82c5f154':'#ffc85147');light.addColorStop(1,'#ffa44300');
    c.fillStyle=light;c.fillRect(z.cx-128,z.cy-128,256,256);
    c.fillStyle=z.type==='office'?'#b6f3ff':'#ffda80';
    for(let i=0;i<28;i++){
      const x=z.cx+(rng()-.5)*184,y=z.cy+(rng()-.5)*165;
      for(let j=0;j<4;j++)if(rng()>.3)c.fillRect(x+4*j,y-j*.48,2.3,1.8);
    }
  }
  c.restore();
}
