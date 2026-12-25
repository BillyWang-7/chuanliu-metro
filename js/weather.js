'use strict';
// 预报按城市、游戏日和六小时窗口生成，读档不会重新抽取。
const skies=[
  ['☀ 晴',0,''],['☁ 多云',0,'#263e5c19'],['☁ 阴',0,'#28486437'],
  ['☂ 小雨',5,'#26486438'],['☂ 暴雨',14,'#13315568'],['☇ 雷雨',10,'#283c605b'],
  ['≋ 晨雾',0,'#dce8e74a'],['❄ 飘雪',8,'#e7f4fc31'],['❄ 大雪',12,'#edf7ff40']
];
const skyMenu=$('#weather');
skyMenu.innerHTML='<option value="auto">自动</option>'+skies.map(([name,lift],i)=>`<option value="${i}">${name}${lift?' +'+lift+'%':''}</option>`).join('');
skyMenu.onchange=()=>{G.sky=skyMenu.value;skyMenu.blur();saveGame()};
// 公历闰年周期。气候参数用于游戏模拟，不代表实测气象值。
const climates=[
  ['成都盆地',17,10,.28],['西部雪域',-3,11,.33],['北境草原',6,18,.19],
  ['戈壁绿洲',13,17,.06],['云栖主城',14,14,.26],['江南水乡',17,12,.34],
  ['东海沿岸',19,10,.32],['南境雨林',24,4,.47]
];
function climateAt(x,y){
  if(G.cityId!=='yunqi')return 0;
  if(x<1450&&y<2320)return 1;
  if(y<1400&&x<3650)return 2;
  if(x<1720&&y>=2320)return 3;
  if(y>=4050)return 7;
  if(x>=3850)return 6;
  return y>=3000?5:4;
}
// 虚拟纪元的第 1 年元旦是周一，与旧档周末相位一致。2000 年恰为五个公历周期。
function calendar(day){
  const d=new Date(Date.UTC(2001,0,day)),year=d.getUTCFullYear()-2000,m=d.getUTCMonth()+1;
  const days=year%4===0&&(year%100!==0||year%400===0)?366:365;
  const ordinal=1+(d-Date.UTC(year+2000,0,1))/86400000;
  return {year,days,ordinal,date:m+'月'+d.getUTCDate()+'日',season:['冬','春','夏','秋','冬'][Math.floor(m/3)]};
}
let climateKey='',observations;
function conditions(){
  const slot=Math.floor(G.hour/6),key=[G.day,slot,G.sky].join('/');
  if(climateKey===key)return observations;
  climateKey=key;
  const {ordinal,days}=calendar(G.day);
  const summer=-Math.cos((ordinal-18)*Math.PI*2/days);
  observations=climates.map(([name,mean,amp,wet],i)=>{
    const rnd=mulberry32(G.day*8573+i*117);
    let temp=Math.round(mean+amp*summer+(rnd()-.5)*8+[-3,0,4,1][slot%4]);
    const r=mulberry32(G.day*853+slot*119+i*235)();
    const chance=wet*(1+.44*summer);
    let sky=0;
    if(G.sky!=='auto'&&skies[G.sky]){
      sky=+G.sky;
      if(sky>=7)temp=Math.min(temp,sky===8?-4:-1);
      if(sky>=3&&sky<=5)temp=Math.max(temp,3);
    }else if(G.day!==1||slot>=2||i===1){
      if(r<chance)sky=temp<=0?(r<chance*.28?8:7):temp>=20&&r<chance*.18?5:temp>9&&r<chance*.32?4:3;
      else if(slot===1&&wet>.2&&r<chance+.11)sky=6;
      else if(r<chance+.16)sky=2;
      else if(r<chance+.38)sky=1;
    }
    return {name,temp,sky,lift:skies[sky][1]};
  });
  return observations;
}
function forecast(){return conditions()[climateAt(cam.x,cam.y)].sky}
function advanceSnow(hours){
  conditions().forEach(({temp,sky},i)=>{
    const depth=G.snow[i]||0;
    const gain=sky===8?2.3:sky===7?.62:0;
    const melt=Math.max(0,temp)*.145+(sky===0?.12:sky>=3&&sky<=5?.55:.015);
    G.snow[i]=clamp(depth+hours*(gain-melt),0,22);
  });
}
const roofLayers={};
function registerRoof(c,x,y,w,h,canopy=false){
  const layer=c.snowLayer;
  if(!layer)return;
  const t=c.getTransform(),scale=layer.scale;
  const wx=(t.a*x+t.c*y+t.e)/scale,wy=(t.b*x+t.d*y+t.f)/scale;
  if(layer===roofLayers.yunqi){
    if(!dryLand('yunqi',wx,wy)||arterials.some(p=>distToPolyline(wx,wy,p)<8))return;
    if(ringRoads.some(([a,b,rx,ry,t,width])=>{
      const x=wx-a,y=wy-b;
      return Math.abs(Math.hypot((x*Math.cos(t)+y*Math.sin(t))/rx,(y*Math.cos(t)-x*Math.sin(t))/ry)-1)*Math.min(rx,ry)<width/2+5;
    }))return;
  }
  const key=Math.floor(wx/150)+','+Math.floor(wy/150);
  const tile=layer.tiles[key]??={wx,wy,path:new Path2D(),trees:new Path2D()};
  if(canopy){
    tile.trees.moveTo(wx+w/2,wy);tile.trees.ellipse(wx,wy,w/2,h/2,0,0,Math.PI*2);return;
  }
  const roof=new Path2D();roof.roundRect(-w*.46,-h*.46,w*.92,h*.9,.65);
  tile.path.addPath(roof,new DOMMatrix([t.a/scale,t.b/scale,t.c/scale,t.d/scale,wx,wy]));
}
function drawSnow(c){
  const season=calendar(G.day).season;
  const tone={春:'#a3d675',夏:'#308458',秋:'#eb8939',冬:'#a29670'}[season];
  const origin=worldToScreen(0,0),layer=roofLayers[bgKeyFor(G.cityId)];
  c.save();c.translate(origin.x,origin.y);c.scale(cam.zoom,cam.zoom);
  c.fillStyle='#f8fdff';
  for(const {wx,wy,path,trees} of Object.values(layer.tiles)){
    const depth=G.snow[climateAt(wx,wy)];
    if(Math.abs(wx-cam.x)>view.w/cam.zoom+180||Math.abs(wy-cam.y)>view.h/cam.zoom+180)continue;
    if(G.cityId==='yunqi'&&cam.zoom>.35){
      c.fillStyle=depth>.3?'#f4f9ff':tone;
      c.globalAlpha=depth>.3?Math.min(.73,depth/8):climateAt(wx,wy)===7?.08:season==='秋'?.66:.23;
      c.fill(trees);
    }
    if(depth>.02){
      c.fillStyle='#f7fcff';c.globalAlpha=Math.min(.81,depth/6);c.fill(path);
    }
  }
  if(!G.snow.some(v=>v>.02)){c.restore();return}
  c.fillStyle="#f8fdff";
  // 路肩先积雪，中央行车带因车流与清扫保持可见。
  function road(x,y,a,b,w){
    const depth=G.snow[climateAt((x+a)/2,(y+b)/2)];
    if(!depth)return;
    const len=Math.hypot(a-x,b-y);
    c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x));
    c.globalAlpha=Math.min(.96,depth/4);
    for(const side of [-1,1])c.fillRect(-.35,w*side*.46-1,len+.7,2);
    c.globalAlpha=Math.min(.42,depth/18);
    c.fillRect(0,-w*.37,len,w*.74);c.restore();
  }
  if(G.cityId==='yunqi'){
    ringRoads.forEach((r,i)=>{
      let p=trafficPose(i,0);
      for(let k=1;k<=180;k++){const q=trafficPose(i,k/180);road(p[0],p[1],q[0],q[1],r[5]);p=q}
    });
    for(const pts of arterials)for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i-1],dx=pts[i][0]-x,dy=pts[i][1]-y;
      const n=Math.ceil(Math.hypot(dx,dy)/25);
      for(let j=0;j<n;j++)road(x+dx*j/n,y+dy*j/n,x+dx*(j+1)/n,y+dy*(j+1)/n,7);
    }
  }else{
    for(const [pts,w,opt] of layer.roads){
      c.beginPath();sPath(c,pts,!!opt.closed);c.lineWidth=w+1;c.strokeStyle='#f9fdff';
      c.globalAlpha=Math.min(.7,G.snow[0]/10);c.stroke();
    }
  }
  c.restore();
}
function drawSky(c,now,nf){
  const k=forecast(),[label,lift,tint]=skies[k];
  const title='自动 · '+label;
  if(skyMenu.options[0].text!==title)skyMenu.options[0].text=title;
  if(skyMenu.value!==G.sky)skyMenu.value=G.sky;
  const i=climateAt(cam.x,cam.y),{name,temp}=conditions()[i],cal=calendar(G.day);
  const line=cal.year+'年 · '+cal.season+' · '+cal.date+'　'+name+' '+temp+'°C'+(G.snow[i]>.05?'　积雪 '+G.snow[i].toFixed(1)+' cm':'');
  const out=$('#climate');
  if(out.textContent!==line)out.textContent=line;
  skyMenu.title='第 '+cal.year+' 年 · '+line+' · '+label+' · 普通进站需求 +'+lift+'% · 自动天气每 6 小时更新';
  if(!k)return;
  const t=now/1000,w=view.w,h=view.h,rng=mulberry32(729);
  c.save();c.globalAlpha=1-nf*.58;c.fillStyle=tint;c.fillRect(0,0,w,h);
  if(k<=2||k===6){
    for(let i=0;i<12;i++){
      const r=180+240*rng(),x=(rng()*(w+2*r)+t*(4+rng()*7))%(w+2*r)-r,y=rng()*h;
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,k===6?'#ffffff90':'#27485a32');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    }
  }else{
    const snow=k>=7,hard=k===4||k===8,count=Math.min(1600,w*h/(hard?900:2600));
    c.strokeStyle='#e9faff88';c.lineWidth=1;c.beginPath();
    for(let i=0;i<count;i++){
      const d=.4+.9*rng(),y=(rng()*(h+32)+t*d*(snow?48:485))%(h+32)-16;
      const x=(rng()*(w+40)+t*d*(snow?20:120)+(snow?Math.sin(t+i)*10:0))%(w+40)-20;
      if(snow){c.moveTo(x+2*d,y);c.arc(x,y,2*d,0,Math.PI*2)}
      else{const len=d*(hard?22:12);c.moveTo(x,y);c.lineTo(x+len*.25,y+len)}
    }
    if(snow){c.fillStyle='#ffffffd9';c.fill()}else c.stroke();
    if(k===5){c.fillStyle='rgba(201,221,255,'+.17*Math.exp(-Math.pow((t%11-5)*4,2))+')';c.fillRect(0,0,w,h)}
  }
  c.restore();
}
