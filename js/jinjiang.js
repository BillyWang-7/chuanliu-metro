'use strict';
// Short survey reach. Surrounding streets and river connectors remain schematic.
function drawJinjiang(c){
 const {roads,houses,water}=riverSurvey;
 const rng=mulberry32(50615);
 c.save();c.lineJoin=c.lineCap='round';
 function path(pts){c.beginPath();for(const p of pts)c.lineTo(...p)}
 function line(pts,w,col){path(pts);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 function fill(pts,col){path(pts);c.closePath();c.fillStyle=col;c.fill()}
 for(const [pts] of roads)line(pts,5,'#e7decaaa');
 for(const pts of Object.values(water)){
  line(pts,17,'#b1c69d');line(pts,11,'#f5ebce');line(pts,9,'#b5a58a');
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[u,v]=pts[i],d=Math.hypot(u-x,v-y);
   for(let s=1;s<d;s+=2.4)for(const sign of [-1,1]){
    const k=sign*(5.9+rng()*1.7)/d;
    drawTree(c,x+(u-x)*s/d+(v-y)*k,y+(v-y)*s/d-(u-x)*k,.65+rng()*.9,TREE_PALETTES.jade,rng);
   }
  }
 }
 // Let the channel continue through the rounded stroke caps at the three joins.
 const [fu,nan,jin]=terrainFor('chengdu').rivers;
 for(const [a,b] of [[fu[7],fu[6]],[nan[6],nan[5]],[jin[water.锦江.length-1],jin[water.锦江.length]]]){
  const u=lerp(a[0],b[0],.58),v=lerp(a[1],b[1],.58);
  line([a,[u,v]],8.4,'#57a5ac');
  line([a,[u,v]],5.8,'#79bdbf');
 }
 for(const pts of Object.values(water))line(pts,8.4,'#57a5ac');
 for(const pts of Object.values(water))line(pts,6.1,'#76b9bc');
 for(const [x,y] of [[787,580],[811,587],[826,581],[833,613],[871,606],[797,621],[854,629],[868,583],[818,626],[806,632],[861,586],[837,575],[872,632]]){
  for(let i=0;i<6;i++)drawTree(c,x+rng()*5,y+rng()*4,.85+rng()*1.5,TREE_PALETTES.jade,rng);
 }
 for(const [p,w] of roads)line(p,w+.42,'#bcb49e');
 for(const [p,w,n] of roads){
  line(p,w,'#fff8e9');
  if(w>2.7)line(p,.15,'#d6be92');
  if(n==='安顺廊桥'){
   line(p,2.7,'#703d33');line(p,2.1,'#b75a3d');line(p,.35,'#ffe3a7');
   for(let j=0;j<=6;j++)cdLights[0].rect(lerp(p[0][0],p[1][0],j/6)-.22,lerp(p[0][1],p[1][1],j/6)-.22,.44,.44);
  }
 }
 const palette=['#af7661','#f5e4c6','#799194','#b2bcae','#d5ac81','#f0ceb0','#949799'];
 for(const [pts,h,key] of houses){
  const top=pts.map(([x,y])=>[x-.38*h,y-h]);
  fill(pts.map(([x,y])=>[x+.5*h,y+.3*h]),'#473a3340');
  for(let i=0;i<pts.length;i++){
   const j=(i+1)%pts.length,[x,y]=pts[i],[u,v]=pts[j];
   fill([pts[i],pts[j],top[j],top[i]],Math.abs(u-x)>Math.abs(v-y)?'#ac896c':'#697879');
  }
  fill(top,palette[key%palette.length]);c.lineWidth=.16;c.strokeStyle='#fff2d5';c.stroke();
  if(h>1){
   const [a,b]=top;line([a,b],.26,'#fff5d8');
   for(let i=0;i<top.length;i++){
    const [x,y]=top[i],[u,v]=top[(i+1)%top.length];
    if(u>=x||Math.abs(v-y)>Math.abs(u-x))continue;
    for(let m=1;m<x-u;m+=1.15){
     const sx=x-m+.22,sy=y+(v-y)*m/(x-u)+.53;
     c.fillStyle='#56656b';c.fillRect(sx,sy,.46,.34);
     if((key+Math.floor(m))%3===0)cdLights[0].rect(sx,sy,.46,.34);
    }
   }
  }
  if(c.snowLayer){
   const l=c.snowLayer,k=Math.floor(top[0][0]/150)+','+Math.floor(top[0][1]/150);
   const tile=l.tiles[k]??={wx:top[0][0],wy:top[0][1],path:new Path2D(),trees:new Path2D()};
   tile.path.moveTo(...top[0]);for(const p of top.slice(1))tile.path.lineTo(...p);tile.path.closePath();
  }
 }
 c.restore();
}
