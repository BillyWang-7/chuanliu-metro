'use strict';
// 预报按城市、游戏日和六小时窗口生成，读档不会重新抽取。
const skies=[
  ['☀ 晴',0,''],['☁ 多云',0,'#263e5c19'],['☁ 阴',0,'#28486437'],
  ['☂ 小雨',5,'#26486438'],['☂ 暴雨',14,'#13315568'],['☇ 雷雨',10,'#283c605b'],
  ['≋ 晨雾',0,'#dce8e74a'],['❄ 飘雪',8,'#e7f4fc31'],['❄ 大雪',12,'#edf7ff40'],['沙尘暴',8,'#b87934a3']
];
const skyMenu=$('#weather');
skyMenu.innerHTML='<option value="auto">自动</option>'+skies.map(([name,lift],i)=>`<option value="${i}">${name}${lift?' +'+lift+'%':''}</option>`).join('');
function weatherRegion(){return climateAt(cam.x,cam.y)}
const smoothWeather=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
skyMenu.onchange=()=>{
  const i=weatherRegion(),next=skyMenu.value;
  if(next==='9'&&i!==3)return;
  const before=conditions()[i];
  if(next==='auto')delete G.regionalSky[i];else G.regionalSky[i]=+next;
  G.fronts[i]={from:before,at:performance.now(),clock:G.clock};
  climateKey='';skyMenu.blur();saveGame();
};
// 公历闰年周期。气候参数用于游戏模拟，不代表实测气象值。
const climates=[
  ['成都中心',17,10,.28],['西部雪域',-3,11,.33],['北境草原',6,18,.19],
  ['戈壁绿洲',13,17,.06],['云栖主城',14,14,.26],['江南水乡',17,12,.34],
  ['东海沿岸',19,10,.32],['南境雨林',24,4,.47],
  ['西北山前',14,10,.37],['城南平原',17,10,.31],['龙泉山',14,10,.33],
  ['东部新区',18,11,.24],['城北平原',16,10,.26],['城西平原',16,10,.34]
];
function climateAt(x,y){
  // 以固定的地形扰动打散笔直的分界，天气、站点和积雪取同一片区。
  const span=G.cityId==='yunqi'?85:39;
  const dx=Math.sin(y/127)+.45*Math.cos(y/59+x/105);
  const dy=Math.cos(x/132)+.55*Math.sin(x/46-y/115);
  x+=dx*span;y+=dy*span;
  if(G.cityId!=='yunqi'){
    const ridge=x+.35*(y-540);
    if(x<355&&y<410)return 8;
    if(ridge>1660)return 11;
    if(ridge>1320&&y<1060)return 10;
    if(y>700+.11*(x-760))return 9;
    if(y<245+.06*(x-750))return 12;
    if(x<510-.18*(y-440))return 13;
    return 0;
  }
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
let climateKey='',observations,climateGame;
const localForecasts=new Map();
function weatherSample(i,slot){
  const key=slot*climates.length+i;
  if(localForecasts.has(key))return localForecasts.get(key);
  if(localForecasts.size>168)localForecasts.clear();
  const day=Math.max(1,Math.floor(slot/4)+1),part=(slot%4+4)%4;
  const {ordinal,days,season}=calendar(day),[,mean,amp,wet]=climates[i];
  const summer=-Math.cos((ordinal-18)*Math.PI*2/days);
  const temp=Math.round(mean+amp*summer+(mulberry32(day*8573+i*117)()-.5)*8+[-3,0,4,1][part]);
  const r=mulberry32(day*853+part*119+i*235)(),chance=wet*(1+.44*summer);
  let sky=0;
  if(day!==1||part>=2||i!==4&&i!==0){
    if(r<chance)sky=temp<=0?(r<chance*.28?8:7):temp>=20&&r<chance*.18?5:temp>9&&r<chance*.32?4:3;
    else if(i===3&&r>1-(season==='春' ? .17 : .055))sky=9;
    else if(part===1&&wet>.2&&r<chance+.11)sky=6;
    else if(r<chance+.16)sky=2;
    else if(r<chance+.38)sky=1;
  }
  const sample={sky,temp};localForecasts.set(key,sample);return sample;
}
function airMass(sky,temp){
  const [,lift]=skies[sky];
  return {sky,temp,lift,fall:sky===8?2.3:sky===7?.62:0,thaw:sky===0?.12:sky>=3&&sky<=5?.55:.015,weights:skies.map((_,j)=>+(sky===j))};
}
function mixAir(a,b,f){
  if(f>=1)return b;
  if(f<=0)return a;
  const value={sky:b.sky,weights:b.weights.map((w,i)=>lerp(a.weights[i],w,f))};
  for(const key of ['temp','lift','fall','thaw'])value[key]=lerp(a[key],b[key],f);
  return value;
}
function conditions(){
  const now=performance.now(),changing=Object.keys(G.fronts).length>0;
  const key=[G.day,Math.floor(G.hour*120),changing?Math.floor(now/30):0].join('/');
  if(climateGame===G&&climateKey===key)return observations;
  climateGame=G;climateKey=key;
  observations=climates.map(([name],i)=>{
    const hour=(G.day-1)*24+G.hour+(i*1.73%3)-1.5;
    const slot=Math.floor(hour/6),age=hour-slot*6;
    const cur=weatherSample(i,slot),prev=weatherSample(i,slot-1);
    const forced=G.regionalSky[i];
    let state;
    if(forced!=null&&skies[forced]&&(forced!==9||i===3)){
      const temp=lerp(prev.temp,cur.temp,smoothWeather(age/3));
      state=airMass(forced,forced===7||forced===8?Math.min(temp,forced===8?-4:-1):forced>=3&&forced<=5?Math.max(3,temp):temp);
    }else{
      state=mixAir(airMass(prev.sky,prev.temp),airMass(cur.sky,cur.temp),smoothWeather(age/1.8));
      state.sky=age<.9?prev.sky:cur.sky;
      if(state.sky===7||state.sky===8)state.temp=Math.min(0,state.temp);
    }
    const front=G.fronts[i];
    if(front){
      const f=smoothWeather(Math.max((now-front.at)/1700,(G.clock-front.clock)/1.8));
      if(f>=1)delete G.fronts[i];else state=mixAir(front.from,state,f);
    }
    return {...state,name};
  });
  return observations;
}
function forecast(){return conditions()[weatherRegion()].sky}
function advanceSnow(hours){
  conditions().forEach(({temp,fall,thaw},i)=>{
    G.snow[i]=clamp((G.snow[i]||0)+hours*(fall-Math.max(0,temp)*.145-thaw),0,22);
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
      for(let j=1;j<pts.length+(opt.closed?1:0);j++){
        const [x,y]=pts[j-1],[a,b]=pts[j%pts.length],n=Math.ceil(Math.hypot(a-x,b-y)/18);
        for(let k=0;k<n;k++)road(lerp(x,a,k/n),lerp(y,b,k/n),lerp(x,a,(k+1)/n),lerp(y,b,(k+1)/n),w);
      }
    }
  }
  c.restore();
}
// 在世界坐标上取样，低分辨率的云层遮罩经双线性插值，跨区时不切整屏。
const airCanvas=document.createElement('canvas'),airCtx=airCanvas.getContext('2d');
const skyTints=skies.map(([, ,s])=>[1,3,5,7].map(i=>parseInt(s.slice(i,i+2),16)||0));
function drawSky(c,now,nf){
  const met=conditions(),i=weatherRegion(),local=met[i],cal=calendar(G.day);
  const value=String(G.regionalSky[i]??'auto'),label=skies[local.sky][0];
  const title='自动 · '+label;
  if(skyMenu.options[0].text!==title)skyMenu.options[0].text=title;
  skyMenu.options[10].hidden=i!==3;skyMenu.options[10].disabled=i!==3;
  if(skyMenu.value!==value)skyMenu.value=value;
  const line=cal.year+'年 · '+cal.season+' · '+cal.date+'　'+local.name+' '+Math.round(local.temp)+'°C'+(G.snow[i]>.05?'　积雪 '+G.snow[i].toFixed(1)+' cm':'');
  const out=$('#climate');
  if(out.textContent!==line)out.textContent=line;
  skyMenu.title=local.name+' · '+label+' · 进站需求 +'+local.lift.toFixed(1)+'% · 仅调整镜头中心所在片区';
  const w=view.w,h=view.h,t=now/1000,origin=worldToScreen(0,0),z=cam.zoom;
  const zone=(x,y)=>climateAt((x-origin.x)/z,(y-origin.y)/z);
  const active=met.slice(G.cityId==='yunqi'?1:0,G.cityId==='yunqi'?8:14);
  if(!active.some((m,k)=>(G.cityId==='yunqi'||k===0||k>=8)&&m.weights[0]<1))return;
  // 云层缓慢变化，固定镜头每 80 毫秒采样一次。雨雪和沙尘粒子仍然逐帧移动。
  const airKey=[G.cityId,origin.x,origin.y,z,w,h,Math.floor(now/80)].join('/');
  if(airCanvas.mapKey!==airKey){
  airCanvas.mapKey=airKey;
  const colors=met.map(m=>{
    const rgba=[0,0,0,0];
    m.weights.forEach((f,k)=>{
      if(!f)return;
      const tint=skyTints[k],a=f*tint[3];
      for(let j=0;j<3;j++)rgba[j]+=tint[j]*a;
      rgba[3]+=a;
    });
    if(rgba[3])for(let j=0;j<3;j++)rgba[j]/=rgba[3];
    return rgba;
  });
  const W=Math.ceil(w/24),H=Math.ceil(h/24);
  if(airCanvas.width!==W||airCanvas.height!==H){airCanvas.width=W;airCanvas.height=H}
  const img=airCtx.createImageData(W,H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const sx=w*(x+.5)/W,sy=h*(y+.5)/H;
    const j=(y*W+x)*4,m=zone(sx,sy);
    const drift=6*Math.sin(t*.19+sy*.032),spread=clamp(52*z,28,85);
    let red=0,green=0,blue=0,alpha=0;
    for(let k=0;k<9;k++){
      const q=colors[zone(sx+drift+(k%3-1)*spread,sy+(Math.floor(k/3)-1)*spread)];
      const weight=q[3]*(k===4?4:k%2?2:1);
      red+=weight*q[0];green+=weight*q[1];blue+=weight*q[2];alpha+=weight;
    }
    if(!alpha)continue;
    const ripple=Math.sin(sy*.028+sx*.006-t*.46)+Math.cos(sx*.018-t*.19);
    img.data[j]=red/alpha;img.data[j+1]=green/alpha;img.data[j+2]=blue/alpha;
    img.data[j+3]=alpha/16*(1-nf*.48)*(.96+.13*ripple)+met[m].weights[5]*38*Math.exp(-Math.pow((t%11-5)*4,2));
  }
  airCtx.putImageData(img,0,0);
  }
  c.save();c.imageSmoothingEnabled=true;c.drawImage(airCanvas,0,0,w,h);
  const rng=mulberry32(729);
  const kinds=[0,1,2].filter(k=>active.some((m,i)=>(G.cityId==='yunqi'||i===0||i>=8)&&(k===0?m.weights[3]+m.weights[4]+m.weights[5]:k===1?m.weights[7]+m.weights[8]:m.weights[9])));
  if(!kinds.length){c.restore();return}
  // 合并相同笔触，避免每颗粒子都触发一次 Canvas 绘制。
  const paths=new Map();
  const dx=[114,18,286],dy=[465,44,12];
  for(let j=0;j<Math.min(3000,w*h/775);j++){
    const d=.4+.9*rng(),a=rng()*(w+80),b=rng()*(h+48),u=rng();
    for(const kind of kinds){
      const x=(a+t*d*dx[kind]+(kind===1?Math.sin(t+j)*9:0))%(w+80)-40;
      const y=(b+t*d*dy[kind])%(h+48)-24;
      const q=met[zone(x,y)].weights;
      const weight=kind===0?q[3]*.38+q[4]+q[5]*.8:kind===1?q[7]*.38+q[8]:q[9]*.8;
      if(weight<=u)continue;
      const alpha=Math.ceil(Math.min(1,5*(weight-u))*8);
      const style=kind===2?2+j%2:kind;
      const key=style*10+alpha;
      if(!paths.has(key))paths.set(key,new Path2D());
      const path=paths.get(key);
      if(kind===1){path.moveTo(x+d*2,y);path.arc(x,y,d*2,0,Math.PI*2)}
      else{
        const len=d*(kind===2?27:12+10*q[4]);
        path.moveTo(x,y);
        path.lineTo(x+(kind===2?len:len*.25),y+(kind===2?len*.04:len));
      }
    }
  }
  for(const [key,path] of paths){
    const style=Math.floor(key/10);
    c.globalAlpha=(key%10)/8;
    if(style===1){c.fillStyle='#ffffffdc';c.fill(path)}
    else{
      c.strokeStyle=style===3?'#ffe0a182':style===2?'#83522767':'#e9faff94';
      c.lineWidth=style>=2?1.6:1;c.stroke(path);
    }
  }
  c.restore();
}
