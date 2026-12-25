'use strict';
// 预报按城市、游戏日和六小时窗口生成，读档不会重新抽取。
const skies=[
  ['☀ 晴',0,''],['☁ 多云',0,'#263e5c19'],['☁ 阴',0,'#28486437'],
  ['☂ 小雨',5,'#26486438'],['☂ 暴雨',14,'#13315568'],['☇ 雷雨',10,'#283c605b'],
  ['≋ 晨雾',0,'#dce8e74a'],['❄ 飘雪',8,'#e7f4fc53'],['❄ 大雪',12,'#edf7ff73']
];
const skyMenu=$('#weather');
skyMenu.innerHTML='<option value="auto">自动</option>'+skies.map(([name,lift],i)=>`<option value="${i}">${name}${lift?' +'+lift+'%':''}</option>`).join('');
skyMenu.onchange=()=>{G.sky=skyMenu.value;skyMenu.blur();saveGame()};
function forecast(){
  if(G.sky!=='auto'&&skies[G.sky])return +G.sky;
  if(G.day===1&&G.hour<12)return 0;
  const slot=Math.floor(G.hour/6),season=Math.floor((G.day-1)/7)%4;
  const r=mulberry32(G.day*8573+slot*37+G.cityId.length)();
  if(r<.34)return 0;
  if(r<.55)return 1;
  if(r<.66)return slot===1?6:2;
  if(season===3)return r<.9?7:8;
  return r<.85?3:r<.94?4:5;
}
function drawSky(c,now,nf){
  const k=forecast(),[label,lift,tint]=skies[k];
  const title='自动 · '+label;
  if(skyMenu.options[0].text!==title)skyMenu.options[0].text=title;
  if(skyMenu.value!==G.sky)skyMenu.value=G.sky;
  skyMenu.title=label+' · 普通进站需求 +'+lift+'% · 自动天气每 6 小时更新';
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
