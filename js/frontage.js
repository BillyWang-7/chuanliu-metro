'use strict';
// 文殊院东侧。保留原来全城随机序列，只有该片区改用临街地块。
function eastBlock(x,y){
  return x>=752&&x<838&&y>=317&&y<409;
}
const eastLanes=[
 [[755,351],[780,350],[803,354],[828,365]],
 [[797,324],[795,343],[785,362],[776,385],[765,398]],
 [[763,368],[784,373],[811,384]],
 [[815,330],[818,348],[830,373]]
];
// 在与地图相同的曲线和线宽上生成局部用地掩膜。读一次像素，后续只写占用表。
function eastPlan(radials,ring,river){
 const mask=document.createElement('canvas'),k=4,x0=744,y0=306;
 mask.width=440;mask.height=460;
 const m=mask.getContext('2d',{willReadFrequently:true});
 m.scale(k,k);m.translate(-x0,-y0);
 function reserve(points,width){
   strokeSmooth(m,points,'black',width,{});
 }
 reserve(radials[0],7.2+2.4+3);reserve(radials[1],6.4+2.4+3);
 reserve(ring,6.6+2.4+3);reserve(river,32);
 for(const l of eastLanes)reserve(l,4.4);
 const used=m.getImageData(0,0,mask.width,mask.height).data,buildings=[],trees=[];
 // 检查旋转后的完整投影，包括屋檐、侧墙和墙基，额外预留半个图面单位。
 function occupy(x,y,w,h,t,pad=.6){
   const cs=Math.cos(t),sn=Math.sin(t),r=Math.ceil((w+h)/2+pad);
   const cells=[];
   for(let j=Math.floor((y-r-y0)*k);j<=(y+r-y0)*k;j++){
    for(let i=Math.floor((x-r-x0)*k);i<=(x+r-x0)*k;i++){
     const dx=x0+(i+.5)/k-x,dy=y0+(j+.5)/k-y;
     if(Math.abs(dx*cs+dy*sn)>w/2+pad||Math.abs(dy*cs-dx*sn)>h/2+pad)continue;
     if(i<0||j<0||i>=mask.width||j>=mask.height)return false;
     const id=4*(j*mask.width+i)+3;
     if(used[id])return false;
     cells.push(id);
    }
   }
   for(const i of cells)used[i]=255;
   return true;
 }
 // 屋脊跟随街边的局部切线。各排采用不同的进深、面宽和层高。
 const rand=mulberry32(873024);
 function row(ax,ay,bx,by,types){
  const t=Math.atan2(by-ay,bx-ax),cs=Math.cos(t),sn=Math.sin(t);
  for(let s=4;s<Math.hypot(bx-ax,by-ay);){
   const x=ax+s*cs,y=ay+s*sn;
   const kind=types[Math.floor(rand()*types.length)];
   const tall=kind==='glass',h=tall?9+rand()*5:3+rand()*4;
   const w=6+rand()*6,d=4+rand()*3,H=h*.66;
   if(occupy(x,y,w+2+H*.38,d+H+1,t)){
    buildings.push({x,y,t,h,w,d,kind});
    s+=w+4+rand()*2;
   }else s+=1.4;
  }
 }
 row(766,333,814,339,['glass','flat','villa']);
 row(779,395,826,351,['villa','lane','shop']);
 row(763,340,795,344,['lane','villa']);
 row(766,359,787,362,['lane','flat']);
 row(791,362,810,368,['flat','shop']);
 row(768,379,780,383,['lane']);
 row(802,346,823,350,['villa','flat']);
 // 窄地块内的矮铺沿最近街段展开，优先利用整排建筑留下的边角。
 let shops=0;
 for(let y=340;y<=390&&shops<9;y+=1.5)for(let x=766;x<818&&shops<9;x+=1.5){
   if(x+y>1180)continue;
   let t=0,dist=Infinity;
   for(const line of eastLanes)for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],[u,v]=line[j],dx=u-a,dy=v-b;
    const q=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
    const gap=Math.hypot(x-a-dx*q,y-b-dy*q);
    if(gap<dist){dist=gap;t=Math.atan2(dy,dx)}
   }
   if(t>Math.PI/2)t-=Math.PI;
   if(t< -Math.PI/2)t+=Math.PI;
   const w=4.8+rand()*2,d=2.9+rand(),h=2+rand();
   if(dist>=4.6&&occupy(x,y,w+2+h*.26,d+h*.66+.5,t,.4)){
     buildings.push({x,y,t,h,w,d,kind:shops%3?'lane':'villa'});shops++;
   }
 }
 for(let i=0;i<350;i++){
   const x=760+rand()*69,y=324+rand()*76,r=1.3+rand()*1.75;
   if(x+y>1189||x<759+(y-330)*.16)continue;
   if(occupy(x,y,r*2,r*2,0,.15))trees.push([x,y,r]);
 }
 return {buildings,trees};
}
function drawEastBlock(c,radials,ring,river){
 const {buildings,trees}=eastPlan(radials,ring,river);
 const rand=mulberry32(872);
 c.save();
 for(const p of eastLanes){
  strokeSmooth(c,p,'#c6baa3',3.3);strokeSmooth(c,p,'#fbf4df',2.45);
 }
 for(const {x,y,t,h,w,d,kind} of buildings.sort((a,b)=>a.y-b.y)){
   const H=h*.66;
   c.save();c.translate(x,y);c.rotate(t);
   blockHouse(c,H*.19,H/2,w,d,h,kind,lotSeed(x,y));
   if(kind==='shop'){
    c.fillStyle='#b25231';c.fillRect(-w*.4,d/2+H*.5-1,w*.8,1);
   }
   const lit=new Path2D();
   for(let j=1;j<H;j+=2.4)for(let i=1;i<w;i+=2)if(rand()>.34)lit.rect(-w/2+i+.19*H-.38*j,H/2+d/2-j-.6,1,.65);
   cdLights[kind==='glass'?1:0].addPath(lit,new DOMMatrix().translate(x,y).rotate(t*180/Math.PI));
   c.restore();
 }
 for(const [x,y,r] of trees)drawTree(c,x,y,r,TREE_PALETTES.jade,rand);
 c.restore();
}
