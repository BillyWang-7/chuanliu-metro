'use strict';

const avenues=[];
function dryLand(city,x,y) {
  const t=terrainFor(city);
  return !t.oceanAt?.(x,y) && !t.lakes.some(l=>((x-l.cx)/l.rx)**2+((y-l.cy)/l.ry)**2<1.1)
    && !t.rivers.some(r=>distToPolyline(x,y,r)<19);
}
function street(c,a,b,width) {
  c.beginPath();c.moveTo(...a);c.lineTo(...b);
  c.strokeStyle='#b8b39f';c.lineWidth=width+2;c.stroke();
  c.strokeStyle='#fff9e9';c.lineWidth=width;c.stroke();
}
function paintSettlements(c) {
  const rng=mulberry32(4229), zones=PLANNER_ZONES;
  avenues.length=0;
  c.save();
  // 以各地中心为节点连接近邻，公路不穿过外海。
  const seen=new Set();
  for(const z of zones){
    const distance=p=>Math.hypot(p.cx-z.cx,p.cy-z.cy);
    const near=zones.filter(p=>p!==z && distance(p)<810).sort((a,b)=>distance(a)-distance(b));
    for(const n of near.slice(0,3)){
      const key=[n.id,z.id].sort().join('.');
      if(seen.has(key))continue;
      seen.add(key);
      const a=[z.cx,z.cy],b=[n.cx,n.cy],dx=b[0]-a[0],dy=b[1]-a[1];
      if(Array.from({length:21},(_,i)=>isOcean(a[0]+dx*i/20,a[1]+dy*i/20)).some(Boolean))continue;
      avenues.push({a,dx,dy,len:distance(n),angle:Math.atan2(dy,dx)});
    }
  }
  for(const z of zones){
    const {cx,cy,type}=z;
    const core=cx>2100 && cx<3100 && cy>1650 && cy<2550;
    const rural=type==='leisure'||type==='tourism'||cx<1700;
    const angle=core?-.12:(rng()-.5)*.95;
    const radius=core?195:rural?100:146;
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const blocked=(x,y)=>!dryLand('yunqi',x,y) || (type==='airport'&&Math.hypot(x-cx,y-cy)<96);
    c.save();c.translate(cx,cy);c.rotate(angle);
    for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
      const u=i*42,v=j*42;
      if(u*u+v*v>radius*radius || blocked(cx+u*cos-v*sin,cy+u*sin+v*cos))continue;
      c.fillStyle=rng()<.16?'#afc59b':rural?'#dacfaa':'#e3dac6';
      c.fillRect(u-20,v-20,40,40);
      c.strokeStyle='#faf4de';c.lineWidth=3;c.strokeRect(u-21,v-21,42,42);
      if(rng()<.48){
        c.fillStyle='#719c78';
        for(let k=0;k<4;k++){c.beginPath();c.arc(u-15+k*10,v+16,3.3,0,Math.PI*2);c.fill()}
      }
    }
    c.restore();
    urbanFabric(c,{rng,cx,cy,rx:radius,ry:radius*.8,angle,step:19,fill:core?.95:rural?.44:.78,
      palette:cy>3400?['#fbf1d9','#9aa6a4','#859395']:cx<1500?['#cf9d71','#ecd9b8','#c0855e']:['#d7ac8f','#e7d9be','#9faea8','#c08064'],
      blocked,towerChance:rural?0:type==='office'?.48:core?.23:.06,
      towerPals:[GLASS_PALETTES.teal,GLASS_PALETTES.slate,GLASS_PALETTES.sand],towerH:[18,core?64:32]});
  }
  for(const {a,dx,dy,len,angle} of avenues){
    street(c,a,[a[0]+dx,a[1]+dy],7);
    for(let i=80;i<len-70;i+=20){
      const x=a[0]+dx*i/len,y=a[1]+dy*i/len;
      if(!dryLand('yunqi',x,y))continue;
      c.save();c.translate(x,y);c.rotate(angle);
      const side=rng()<.5?1:-1;
      if(rng()<.32)drawRoofBuilding(c,0,side*18,14,9,0,['#c78763','#8eaca6','#f6ecd5'],rng);
      else {c.fillStyle='#82a275';c.beginPath();c.arc(0,side*10,4,0,Math.PI*2);c.fill()}
      c.restore();
    }
  }
  c.restore();
}
// 只在画出来的环路和主干道上行驶。近邻连线属于乡间底图，可能被后续街区覆盖。
function trafficPose(index,t){
  if(index<ringRoads.length){
    const [x,y,a,b,r]=ringRoads[index],u=t*2*Math.PI;
    const dx=a*Math.cos(u),dy=b*Math.sin(u);
    return [x+dx*Math.cos(r)-dy*Math.sin(r),y+dx*Math.sin(r)+dy*Math.cos(r),
      r+Math.atan2(b*Math.cos(u),-a*Math.sin(u))];
  }
  const road=arterials[index-ringRoads.length],s=t*(road.length-1);
  const j=Math.min(road.length-2,Math.floor(s)),[x,y]=road[j],[xx,yy]=road[j+1];
  return [x+(s-j)*(xx-x),y+(s-j)*(yy-y),Math.atan2(yy-y,xx-x)];
}
function drawTraffic(c,nf) {
  if(cam.zoom<.24)return;
  c.save();
  const p=worldToScreen(0,0);
  c.translate(p.x,p.y);c.scale(cam.zoom,cam.zoom);
  const cars=shiftAt(G.hour)===1?21:34;
  if(cam.zoom>.58)for(let i=0;i<ringRoads.length+arterials.length;i++){
    for(let k=0;k<cars;k++){
      const phase=(G.clock*(.017+i*.0007+k%3*.0006)+i*.137+k*.618034)%1;
      const [x,y,angle]=trafficPose(i,k%2?1-phase:phase);
      const sx=x*cam.zoom+p.x,sy=y*cam.zoom+p.y;
      if(sx< -10||sx>view.w+10||sy< -10||sy>view.h+10||hiddenRoad(x,y))continue;
      c.save();c.translate(x,y);c.rotate(angle+(k%2?Math.PI:0));c.translate(0,1.7);
      c.fillStyle='#27364247';c.fillRect(-2.5,-.8,5.7,2.3);
      c.fillStyle=['#b45237','#436573','#f3efe1','#d69b48','#617477'][(i+k)%5];
      c.beginPath();c.roundRect(-2.8,-1.05,5.6,2.1,.7);c.fill();
      c.fillStyle='#284651';c.fillRect(.8,-.85,.75,1.7);c.fillRect(-1.8,-.85,.55,1.7);
      if(nf>.25){c.fillStyle='#fff2a7';c.fillRect(2,-.9,.9,1.8);c.fillStyle='#ff6347';c.fillRect(-2.8,-.8,.5,1.6)}
      c.restore();
    }
  }
  // 沿东部外海航行的货轮，速度与游戏时间一致。
  for(let i=0;i<12;i++){
    const y=(i*421+G.clock*18)%5000,x=4580+i%4*99;
    if(!isOcean(x,y)||!isOcean(x,y+25))continue;
    c.save();c.translate(x,y);c.fillStyle='#fff9e9';
    c.beginPath();c.moveTo(-7,-16);c.lineTo(7,-16);c.lineTo(7,12);c.lineTo(0,22);c.lineTo(-7,12);c.closePath();c.fill();
    c.fillStyle='#bd6842';c.fillRect(-5,-5,10,14);c.fillStyle='#365561';c.fillRect(-5,-13,10,5);
    c.strokeStyle='#ffffff80';c.lineWidth=2;c.beginPath();c.moveTo(-13,-39);c.lineTo(0,-8);c.lineTo(13,-39);c.stroke();c.restore();
  }
  c.restore();
}
function drawLivingCity(c,nf){
  if(G.cityId==='yunqi')drawTraffic(c,nf);
  const flow=G.tab==='flow', land=G.tab==='growth';
  c.save();
  for(const s of G.city.stations){
    const ss=G.stationState[s.id],n=stage(ss),p=worldToScreen(s.x,s.y);
    if(p.x<200||p.x>view.w+120||p.y< -120||p.y>view.h+120)continue;
    if(n && cam.zoom>.37 && !G.planSite){
      const rng=mulberry32(Math.round(s.x*157+s.y));
      c.save();c.translate(p.x,p.y);c.scale(cam.zoom,cam.zoom);
      for(let k=0;k<n*4;k++){
        const angle=k*2.4,r=26+k*2.6,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
        if(!dryLand(G.cityId,s.x+x,s.y+y))continue;
        const pal=ss.use==='shops'?GLASS_PALETTES.cobalt:ss.use==='homes'?GLASS_PALETTES.coral:GLASS_PALETTES.jade;
        drawOblique(c,x,y,11,9,10+3*k,pal,{rng});
        if(nf>.15){c.fillStyle='#ffdf82';c.fillRect(x-3,y-4,5,2)}
      }
      c.restore();
    }
    if(!(flow||land)||!G.servedSet.has(s.id))continue;
    const q=flow?ss.waiting.length/waitCap(ss.level):(ss.growth||0)/165;
    const col=flow?(q>=1?'#cd3b27':q>.6?'#de8616':'#008673'):['#788f89','#40986d','#037a80','#6846ad'][n];
    const radius=14+Math.min(1.5,q)*13;
    c.beginPath();c.arc(p.x,p.y,radius,0,Math.PI*2);
    c.fillStyle=col+'44';c.fill();c.strokeStyle=col;c.lineWidth=3;c.stroke();
  }
  c.restore();
}

// 背景绘制一次。按海拔和水系组织村庄、田垄、疏林和高地等高线。
function paintCountryside(c){
  const rng=mulberry32(18202);
  c.save();
  for(let i=0;i<460;i++){
    const x=160+4040*rng(),y=130+4710*rng();
    if(!dryLand('yunqi',x,y))continue;
    const farm=x>1840 && y>1200 && y<4060;
    if(farm && PLANNER_ZONES.some(z=>Math.hypot(z.cx-x,z.cy-y)<151))continue;
    c.save();c.translate(x,y);c.rotate(Math.sin(x/340+y/660)*.57);
    if(farm){
      const w=24+rng()*38,h=17+rng()*26;
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
        if(rng()<.13)continue;
        c.fillStyle=pick(['#ccd39e','#c2cf97','#e0cc8c','#b5caa0','#dddaae'],rng);
        c.fillRect(a*w,b*h,w-2,h-2);
        c.fillStyle='rgba(255,249,209,.38)';
        for(let k=3;k<h-2;k+=5)c.fillRect(a*w,b*h+k,w-2,1);
      }
      if(rng()<.6){
        street(c,[-w*1.6,-4],[w*2.3,-4],4);
        for(let k=0;k<6;k++)drawRoofBuilding(c,-w+k*15,7+rng()*7,12,8,0,['#99664f','#eee1c9','#748b8a'],rng);
      }
    }else if(x<1540 && y<2390){
      for(let j=0;j<4;j++){
        c.beginPath();c.moveTo(-74,j*11);c.bezierCurveTo(-21,-77+j*10,17,2+j*11,73,-54+j*12);
        c.strokeStyle='#7c91884a';c.lineWidth=1.6;c.stroke();
      }
    }else{
      for(let k=0;k<24;k++){
        const u=rng()*145,v=30*Math.sin(u/45)+rng()*46;
        c.fillStyle=x<1740&&y>2690?'#bd996b55':y>4000?'#4b846baa':'#73966588';
        c.beginPath();c.arc(u,v,3+rng()*7,0,Math.PI*2);c.fill();
      }
    }
    c.restore();
  }
  c.restore();
}
