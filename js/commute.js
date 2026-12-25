'use strict';

// 功能区基数取自游戏设定。每个区只能分配给一座最近的运营站。
const YQ_BASE={
  residential:[365,41],office:[45,253],commercial:[155,164],hub:[132,84],
  leisure:[65,18],airport:[22,72],tourism:[78,35],university:[182,93],suburb:[125,38]
};
const WALK=108;
function rebuildCommute(){
  G.metro=null;
  if(G.cityId!=='yunqi')return;
  const served=servedList(),byStation={},pairs=[];
  const places=PLANNER_ZONES.map(z=>{
    const {cx:x,cy:y,id,name,type}=z;
    const density=(z.tier===1?1.06:.82)*(Math.hypot(x-2530,y-2140)<800?1.48:1)*(z.demand/14);
    let [people,jobs]=YQ_BASE[type].map(n=>Math.round(n*density)*1000);
    let station=null,best=WALK;
    for(const s of served){
      const d=Math.hypot(s.x-x,s.y-y);
      if(d<best){station=s;best=d}
    }
    // 暂时停运不抹除已经建成的住宅和商业。发展归属与通勤接驳分别判定。
    let developed=null,nearest=WALK;
    for(const s of G.city.stations){
      if(!G.stationState[s.id].growth)continue;
      const d=Math.hypot(s.x-x,s.y-y);
      if(d<nearest){developed=s;nearest=d}
    }
    if(developed){
      const ss=G.stationState[developed.id],n=ss.growth||0;
      people+=Math.round(n*(ss.use==='homes'?570:ss.use==='shops'?90:310));
      jobs+=Math.round(n*(ss.use==='shops'?440:ss.use==='homes'?60:210));
    }
    if(station){
      const cell=byStation[station.id]??={people:0,jobs:0};
      cell.people+=people;cell.jobs+=jobs;
    }
    return {id,name,x,y,type,people,jobs,station,allocated:0};
  });
  // 就近匹配三个就业中心，供给超过岗位容量时按比例缩减。
  for(const home of places){
    const options=places.filter(w=>w!==home).map(work=>{
      const km=Math.hypot(home.x-work.x,home.y-work.y)*KM_PER_PX;
      return {work,weight:work.jobs*Math.exp(-km/14),km};
    }).filter(o=>o.km<40 && o.km>2).sort((a,b)=>b.weight-a.weight).slice(0,3);
    const sum=options.reduce((s,o)=>s+o.weight,0);
    for(const {work,weight} of options){
      const amount=home.people*.23*weight/sum;
      work.allocated+=amount;
      pairs.push({home,work,amount,key:home.id+'-'+work.id});
    }
  }
  let total=0,connected=0;
  for(const p of pairs){
    const {home,work}=p;
    p.amount=Math.floor(p.amount*Math.min(1,work.jobs/work.allocated)/100)*100;
    total+=p.amount;
    const a=home.station?.id,b=work.station?.id;
    p.ok=!!(a&&b&&G.routes[a]?.[b]&&G.routes[b]?.[a]);
    if(p.ok)connected+=p.amount;
    p.state=p.ok?'已接通':a&&a===b?'同站覆盖':a&&b?'待换乘':'待接入';
  }
  pairs.sort((a,b)=>b.amount-a.amount);
  const selected=pairs.find(p=>p.key===G.commuteKey);
  if(selected)G.commuteMode=selected.ok?'rail':'demand';
  G.metro={places,pairs,byStation,total,connected,active:pairs.filter(p=>p.ok),
    people:places.reduce((n,s)=>n+s.people,0),jobs:places.reduce((n,s)=>n+s.jobs,0)};
}
// 06–10 / 16–20，三角分布，峰值在 08 与 18 点。通勤客流进入普通候车队列。
function commuteStep(dt){
  if(!G.metro)return;
  const h=G.hour,pm=h>=12,peak=pm?18:8;
  // 对三角分布积分，避免改变倍速时跨过峰顶产生额外通勤批次。
  const cdf=x=>x<=-2?0:x<0?(x+2)**2/8:x<2?1-(2-x)**2/8:1;
  const weight=cdf(h-peak)-cdf(h-dt-peak);
  if(!weight)return;
  const t=G.today,scale=weight*(isWeekend(G.day)?.28:1)/RIDERS_PER_TRIP;
  const bucket=pm?'back':'out';
  for(const p of G.metro.active){
    const a=p.home.station.id,b=p.work.station.id;
    const origin=pm?b:a,dest=pm?a:b,route=G.routes[origin][dest];
    const ss=G.stationState[origin],key=bucket+p.key;
    let credit=(t.fractions[key]||0)+scale*p.amount;
    while(credit>=1-1e-9){
      credit--;
      if(ss.waiting.length>=360){t.denied+=RIDERS_PER_TRIP;continue}
      ss.waiting.push({id:G.nextRiderId++,dest,route,leg:0,waitStart:G.clock,fare:Math.round(260+14*route.distKm),commuter:bucket});
      ss.todayIn++;t.hourly[Math.floor(h)]++;t[bucket]+=RIDERS_PER_TRIP;
    }
    t.fractions[key]=Math.max(0,credit);
  }
}
function commuteHTML(){
  const m=G.metro,t=G.today;
  const mode=G.commuteMode||'demand',pm=G.hour>=12;
  const options=mode==='rail'?[...m.active]:m.pairs.filter(p=>!p.ok);
  const chosen=options.findIndex(p=>p.key===G.commuteKey);
  if(chosen>=20) options.unshift(...options.splice(chosen,1));
  return `<h3>职住通勤 <small>${isWeekend(G.day)?'周末':'工作日'} · ${pm?'返家':'上班'}</small></h3>
  <div class="census"><div>常住人口<strong>${fmtWan(m.people)}</strong></div><div>就业岗位<strong>${fmtWan(m.jobs)}</strong></div></div>
  <section class="reach"><span>通勤需求已接通</span><b>${(100*m.connected/Math.max(1,m.total)).toFixed(1)}%</b>
  <progress value="${m.connected}" max="${m.total}"></progress>工作日单向 ${fmtWan(m.connected)} / ${fmtWan(m.total)} 人</section>
  <p>今日上班 ${fmtWan(t.out)}　返家 ${fmtWan(t.back)}<br>实际送达 ${fmtWan(t.arrived)}　未能进站 ${fmtWan(t.denied)}</p>
  <div class="pair-switch"><button data-mode="demand" aria-pressed="${mode==='demand'}">缺口</button><button data-mode="rail" aria-pressed="${mode==='rail'}">已连通</button></div>
  <p>橙色为居住地，蓝色为工作地。点选通勤方向，连接两端各自附近的车站。</p>
  ${options.length?options.slice(0,20).map(p=>`<button class="row" data-pair="${p.key}" aria-pressed="${G.commuteKey===p.key}"><strong>${pm?p.work.name:p.home.name} → ${pm?p.home.name:p.work.name}</strong><small>${p.state}　·　工作日 ${fmtWan(p.amount)} 人 / 单向</small></button>`).join(''):'<p>暂无对应走廊</p>'}`;
}
function pickCommute(){
  const m=G.metro;
  if(!m)return;
  const list=G.commuteMode==='rail'?m.active:m.pairs.filter(p=>!p.ok);
  return list.find(p=>p.key===G.commuteKey)||list[0];
}
function focusCommute(p){
  if(!p){G.commuteKey=null;return}
  G.commuteKey=p.key;G.tracking=false;clearSelection();locateService(p.home,p.work);
}
function drawCommute(c,occ){
  if(!G.metro||G.tab!=='commute')return;
  const p=pickCommute();
  if(!p)return;
  c.save();
  const pm=G.hour>=12;
  const [a,b]=(pm?[p.work,p.home]:[p.home,p.work]).map(z=>worldToScreen(z.x,z.y));
  const angle=Math.atan2(b.y-a.y,b.x-a.x);
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.strokeStyle='#fffcf0';c.lineWidth=8;c.stroke();c.strokeStyle='#183d52';c.lineWidth=4;c.setLineDash([9,7]);c.stroke();c.setLineDash([]);
  for(const u of [.35,.5,.65]){
    c.save();c.translate(lerp(a.x,b.x,u),lerp(a.y,b.y,u));c.rotate(angle);c.fillStyle='#183d52';
    c.beginPath();c.moveTo(9,0);c.lineTo(-6,-7);c.lineTo(-6,7);c.closePath();c.fill();c.restore();
  }
  for(const z of [p.home,p.work]){
    const q=worldToScreen(z.x,z.y),home=z===p.home,col=home?'#bf481e':'#105591';
    const r=WALK*cam.zoom;
    c.fillStyle=col+'25';c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,r,0,Math.PI*2);c.fill();c.stroke();
    c.font='bold 13px sans-serif';c.textAlign='center';
    const text=z.name+' · '+(home?'居民 '+fmtWan(z.people):'岗位 '+fmtWan(z.jobs));
    const w=c.measureText(text).width+22,x=clamp(q.x-w/2,316,view.w-w-9),y=q.y<130?q.y+24:q.y-55;
    c.fillStyle=col;c.fillRect(x,y,w,29);c.fillStyle='white';c.fillText(text,x+w/2,y+19);
    occ.push({box:[x,y,x+w,y+29],id:null});
  }
  c.restore();
}
function catchmentText(id){
  if(!G.metro)return '';
  const cell=G.metro.byStation[id];
  return cell?'服务人口 '+fmtWan(cell.people)+' · 岗位 '+fmtWan(cell.jobs):'暂无分配到本站的功能区';
}

// 根据本线下一段实际排队人数触发备用车，低负荷持续一小时后撤回。
function reserveStep(l,dt){
  if(!l.auto||!l.active){l.hold=0;return}
  l.hold=Math.max(0,(l.hold||0)-dt);
  if(l.hold>0)return;
  for(const id of lineSeq(l)){
    const ss=G.stationState[id];
    if(ss.waiting.length<waitCap(ss.level)*.8)continue;
    let n=0;
    for(const r of ss.waiting)if(r.route.lines[r.leg]===l.id)n++;
    if(n>=waitCap(ss.level)*.8){l.hold=1;break}
  }
}

function renderCensus(){
  const el=$('#city-report');
  el.hidden=!G.metro;
  $('#district-menu').hidden=!G.metro;
  if(!G.metro)return;
  const {people,jobs,total,connected}=G.metro;
  const pct=(connected*100/Math.max(1,total)).toFixed(1);
  const html=`<span>云栖都市圈　·　通勤覆盖 ${pct}%　↗</span>
    <strong>${fmtWan(people)} <small>人口</small>　${fmtWan(jobs)} <small>岗位</small></strong>`;
  if(el.innerHTML!==html)el.innerHTML=html;
}
$('#city-report').onclick=()=>$('[data-tab=commute]').click();

function previewCatchment(x,y){
  if(!G.metro)return '';
  const possible=G.metro.places.filter(z=>{
    const d=Math.hypot(z.x-x,z.y-y);
    return d<WALK && (!z.station||d<Math.hypot(z.station.x-z.x,z.station.y-z.y));
  });
  return possible.length?'<br>通车后预计服务 '+possible.map(z=>z.name).join('、')+
    '<br>居民 '+fmtWan(possible.reduce((n,z)=>n+z.people,0))+' · 岗位 '+fmtWan(possible.reduce((n,z)=>n+z.jobs,0)):'<br>附近无可新增接驳的功能区';
}
