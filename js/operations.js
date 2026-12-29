'use strict';

const SHIFTS = ['早高峰','平峰','晚高峰'];
const STAGES = ['起步','街坊','街区','片区中心'];
const MILESTONES = [0,30,85,165];
const LAND_USE = {mixed:'综合',homes:'住宅',shops:'商业'};
function shiftAt(h) { return h>=6.8 && h<9 ? 0 : h>=16.5 && h<19.5 ? 2 : 1; }
function fleetFloor(l) {return Math.min(l.trains.length,l.loop?2:1)}
function duty(l,i=shiftAt(G.hour)) {
  return clamp(l.plan?.[i]??l.trains.length,fleetFloor(l),l.trains.length);
}
function running(l) {return l.active?l.trains.filter(t=>!t.parked).length:0}
function syncFleet(l) {
  const target=Math.min(l.trains.length,duty(l)+(l.auto && l.hold>0?1:0));
  l.trains.forEach((t,i)=>{
    t.retiring=i>=target;
    // 待收车的列车先送完车上乘客，在站内待命。保留原位置、方向和行驶进度。
    const was=t.parked;
    t.parked=t.retiring && !t.riders.length && t.state==='dwell';
    if(was && !t.parked && l.active)boardTrain(t,l,t.atIdx,true);
  });
}
function dispatch(l,dt) {
  reserveStep(l,dt);syncFleet(l);
  for(const t of l.trains){
    G.today.trainCost+=dt*(t.parked?.24:1.2)/24;
    if(!t.parked)updateTrain(t,l,dt);
  }
}
function stage(ss){
  const value=ss.growth||0;
  return value>=MILESTONES[3]?3:value>=MILESTONES[2]?2:value>=MILESTONES[1]?1:0;
}
function benefit(ss) {
  const n=stage(ss);
  return {origin:n*(ss.use==='homes'?.12:ss.use==='shops'?.03:.07),
    dest:n*(ss.use==='shops'?.12:ss.use==='homes'?.03:.07),
    income:n*(ss.use==='shops'?1.1:ss.use==='homes'?.3:.65)};
}
function develop(served) {
  let income=0;
  const changes=[];
  for(const s of served){
    const ss=G.stationState[s.id], before=stage(ss);
    income+=benefit(ss).income;
    const arrivals=ss.todayOut+(ss.changes||0)*.5;
    const stress=(ss.overflow||0)/Math.max(1,ss.todayIn);
    const gain=Math.round(Math.min(20,arrivals/10)*(1+.15*(ss.level-1))*clamp(1-stress,.25,1));
    ss.lastGain=gain;
    ss.growth=Math.min(165,(ss.growth||0)+gain);
    if(stage(ss)>before) changes.push(s.name+' · '+STAGES[stage(ss)]);
  }
  if(changes.length)toast('沿线发展 · '+changes.length+' 站',changes.slice(0,3).join('　'),'success',4000);
  return income;
}
function dailyStation(ss) {
  return {todayIn:ss.todayIn,todayOut:ss.todayOut,changes:ss.changes||0,missed:ss.missed||0,overflow:ss.overflow||0};
}
function saveOps(){
  return {today:G.today,traffic:saveTraffic(),stations:Object.fromEntries(G.city.stations.map(s=>{
    const ss=G.stationState[s.id];
    return [s.id,{...dailyStation(ss),growth:ss.growth||0,use:ss.use||'mixed',lastGain:ss.lastGain||0}];
  }))};
}
function initOps(saved){
  G.tab='network';
  $('[data-tab=commute]').hidden=G.cityId!=='yunqi';
  document.body.classList.toggle('in-yunqi',G.cityId==='yunqi');
  const tours=$('#districts');
  tours.hidden=G.cityId!=='yunqi';
  if(!tours.hidden)tours.innerHTML=PLANNER_DISTRICTS.map((d,i)=>`<button data-place="${i}">${d.name}</button>`).join('');
  G.today={...emptyToday(),...saved?.ops?.today};
  for(const s of G.city.stations){
    const data=saved?.ops?.stations?.[s.id];
    if(data)Object.assign(G.stationState[s.id],data);
  }
  for(const l of G.lines)syncFleet(l);
  $('#sidebar').scrollTop=0;
}
function projectCost(l){
  const hours=[2.2,18.8,3];
  return hours.reduce((cost,h,i)=>cost+h*(duty(l,i)*.96+l.trains.length*.24)/24,0);
}
function scheduleHTML(l){
  if(!l.active)return '';
  return `<section class="schedule"><header>分时配车 <b data-duty></b></header>
    ${SHIFTS.map((v,i)=>`<div data-period="${i}"><span>${v} <small>${['06:48–09:00','其余时段','16:30–19:30'][i]}</small><em class="plan-rate"></em></span>
    <button data-shift="${i}" data-delta="-1" aria-label="减少${v}配车" ${duty(l,i)<=fleetFloor(l)?'disabled':''}>−</button>
    <b>${duty(l,i)}</b><button data-shift="${i}" data-delta="1" aria-label="增加${v}配车" ${duty(l,i)>=l.trains.length?'disabled':''}>+</button></div>`).join('')}
    <nav><button data-reserve aria-pressed="${!!l.auto}">自动加班 · ${l.auto?'已开启':'关闭'}</button>
    <button data-action="buy-train" ${l.trains.length>=MAX_TRAINS||G.cash<TRAIN_COST?'disabled':''}>增购列车 · 85 万</button></nav>
    <p class="fleet-preview"></p>
    <aside data-reserve-note></aside>
    <details><summary>计划 ${projectCost(l).toFixed(2)} 万 / 日 · 较全配省 ${(1.2*l.trains.length-projectCost(l)).toFixed(2)} 万</summary>
    <footer>班距与单向运力按当前通车区间均匀发车估算，含停站时间和游戏客流换算，不含临时加班。环线依次为顺、逆向。本线候车达本站容量 80% 时可自动加开一列，至少运行一小时。减班列车送完乘客再收车。环线保留已开行方向。运行 1.2 万、待命 0.24 万 / 列日，按实际时长结算。</footer></details></section>`;
}
function developmentHTML(ss){
  return `<section class="schedule land"><header>站城发展 <b data-growth></b></header><progress max="165" data-grown></progress>
    <nav>${Object.entries(LAND_USE).map(([id,v])=>`<button data-use="${id}" aria-pressed="${(ss.use||'mixed')===id}">${v}</button>`).join('')}</nav>
    <footer data-yield></footer><footer>住宅侧重进站，商业吸引到访。每晚按出站、换乘与积压结算，停运暂停发展。</footer></section>`;
}
function liveOps(){
  const l=lineById(G.selectedLine);
  if(l && $('[data-duty]')){
    $('.fleet-preview').textContent=fleetPreview(l);
    $('[data-duty]').textContent=running(l)+' / '+l.trains.length+' 列在途';
    const extra=l.auto && l.hold>0 && duty(l)<l.trains.length;
    $('[data-reserve-note]').textContent=extra?'加班中 · 余 '+Math.ceil(l.hold*60)+' 分钟':duty(l)===l.trains.length?'全配运行 · 减班或增购后可留备用车':'待命 '+(l.trains.length-running(l))+' 列 · 自动加班阈值 80%';
    refreshWatch(l);
    $$('[data-period]').forEach(el=>{
      const i=Number(el.dataset.period),plan=servicePlan(l,duty(l,i));
      el.classList.toggle('current',i===shiftAt(G.hour));
      const label=el.querySelector('.plan-rate');
      const txt=(l.loop?'顺/逆 ':'')+plan.gap+' 分 · '+plan.capacity+' 万人/时';
      if(label.textContent!==txt)label.textContent=txt;
    });
  }
  const ss=G.stationState[G.selectedStation];
  if(ss && $('[data-growth]')){
    const b=benefit(ss);
    $('[data-growth]').textContent=STAGES[stage(ss)]+' · '+(ss.growth||0)+'/165';
    $('[data-grown]').value=ss.growth||0;
    $('[data-yield]').textContent='进站 +'+Math.round(100*b.origin)+'% · 到访权重 +'+Math.round(100*b.dest)+'% · 商业 +'+b.income.toFixed(2)+' 万/日';
  }
}
$('#detail-panel').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.hasAttribute('data-reserve')){
    const l=lineById(G.selectedLine);l.auto=!l.auto;reserveStep(l,0);syncFleet(l);
  }else if(b.dataset.shift!=null){
    const l=lineById(G.selectedLine),i=+b.dataset.shift;
    l.plan=l.plan||[null,null,null];
    const n=clamp(duty(l,i)+Number(b.dataset.delta),fleetFloor(l),l.trains.length);
    if(i===shiftAt(G.hour)&&n!==duty(l,i))beginWatch(l,i,n);
    l.plan[i]=n===l.trains.length?null:n;
    syncFleet(l);
  }else if(b.dataset.use){
    G.stationState[G.selectedStation].use=b.dataset.use;rebuildCommute();
  }else return;
  saveGame();syncUI(true);
});
function chart(){
  const today=G.today.hourly, old=G.lastReport?.hourly||[];
  const max=Math.max(1,...today,...old);
  return `<div class="chart-head">每小时进站 <span>今日峰值 ${fmtWan(Math.max(...today)*100)}</span></div>
    <div class="hourbars">${today.map((v,h)=>`<div title="${h} 时 · 今日 ${v*100} / 昨日 ${(old[h]||0)*100} 人次"><i style="height:${100*(old[h]||0)/max}%"></i><b style="height:${100*v/max}%"></b></div>`).join('')}</div>
    <div class="axis">00<span>06</span><span>12</span><span>18</span>24</div><p>青色为今日，灰色为昨日 · 悬停查看数值</p>`;
}
function trainBoard(l){
  const seq=lineSeq(l);
  const name=i=>G.city.stationMap[seq[i]].name;
  return `<h4>${l.no} 号线 · 列车实况</h4>`+l.trains.map((tr,i)=>{
    const dutyState=tr.parked?'待命':tr.retiring?'收车中':i>=duty(l)?'加班':tr.state==='moving'?'行驶':'停靠';
    const load=Math.round(tr.riders.length*100/tr.capacity);
    const position=name(tr.atIdx)+(tr.state==='moving'?' → '+name(tr.toIdx):'');
    return `<div class="train-strip ${load>=85?'hot':''}"><b>${load}%</b>${String(i+1).padStart(2,'0')} · ${dutyState}
      <span>${position}</span>${etaText(tr,seq)}<progress value="${load}" max="100" aria-label="载客率"></progress></div>`;
  }).join('');
}
function renderOps(){
  renderCensus();
  const tab=G.tab, box=$('#ops');
  $('#sidebar').dataset.tab=tab;
  $$('#work-tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
  if(tab==='network')return;
  const t=G.today, served=servedList();
  let html='';
  if(tab==='commute'){html=commuteHTML()}else if(tab==='dispatch'){
    html=`<h3>行车调度 <small>${SHIFTS[shiftAt(G.hour)]}</small></h3>
      <p>点选线路调整三个时段的配车。新增列车自动加入全配时段。</p>
      <div class="op-stat">今日车辆成本 <b>${t.trainCost.toFixed(2)} 万</b></div>`;
    html+=G.lines.map(l=>`<button data-route="${l.id}" aria-current="${G.selectedLine===l.id}" class="row" style="border-left:4px solid ${l.color}"><strong>${l.no} 号线</strong><b>${l.active?running(l)+' / '+l.trains.length+' 列运行':l.building?'施工中':'已停运'}</b><small>${l.active?'早 / 平 / 晚　'+SHIFTS.map((_,i)=>duty(l,i)).join(' / ')+'　满载率 '+Math.round(lineLoad(l)*100)+'%':'点击查看线路'}</small></button>`).join('');
    const current=lineById(G.selectedLine);
    if(current?.active)html+=trainBoard(current)+segmentBoard(current);
  }else{
    const flow=tab==='flow';
    const rows=served.map(s=>({s,ss:G.stationState[s.id]}));
    if(flow){
      rows.sort((a,b)=>b.ss.waiting.length/waitCap(b.ss.level)-a.ss.waiting.length/waitCap(a.ss.level));
      html=`<h3>客流分析 <small>今日</small></h3>${chart()}
        <div class="op-stat">换乘 <b>${fmtWan(t.transfers*100)}</b>　满载滞留 <b>${fmtWan(t.leftBehind*100)}</b></div>
        <h4>实时站台压力</h4><p>圆环由青转红表示候车人数接近或超过容量。点击查看车站及其线路。</p>`;
    }else{
      rows.sort((a,b)=>(b.ss.growth||0)-(a.ss.growth||0));
      html=`<h3>沿线发展 <small>${rows.filter(r=>stage(r.ss)).length} 站成长</small></h3>
        <div class="op-stat">沿线商业预期 <b>+${rows.reduce((a,r)=>a+benefit(r.ss).income,0).toFixed(2)} 万/日</b></div>
        <button id="growth-view" aria-pressed="${!!G.baseView}">${G.baseView?'查看沿线发展后':'对比 · 查看开发前'}</button>
        <p>金色标出施工与新建楼宇。点击车站选择住宅、综合或商业。到访和换乘带动建设，积压拖慢发展。</p><h4>30 街坊　85 街区　165 片区中心</h4>`;
    }
    html+=rows.map(({s,ss})=>{
      const pressure=Math.round(100*ss.waiting.length/waitCap(ss.level));
      return `<button class="row" data-stop="${s.id}"><strong>${s.name}</strong><b>${flow?'候车 '+ss.waiting.length*100+' · '+pressure+'%':STAGES[stage(ss)]+' '+(ss.growth||0)}</b>
        <small>${flow?'进 '+fmtWan(ss.todayIn*100)+'　出 '+fmtWan(ss.todayOut*100)+'　换乘 '+fmtWan((ss.changes||0)*100)+'　滞留 '+fmtWan((ss.missed||0)*100):LAND_USE[ss.use||'mixed']+' · 昨日 +'+(ss.lastGain||0)+' · 今日到访 '+fmtWan(ss.todayOut*100)}</small></button>`;
    }).join('');
  }
  if(!served.length && tab!=='commute')html+='<p>在线网页新建线路，通车后即可查看运营数据。</p>';
  if(!sidebarPointerDown && box._html!==html){box.innerHTML=html;box._html=html}
}
$('#work-tabs').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  G.baseView=false;G.tab=b.dataset.tab;if(G.tab==='commute')focusCommute(pickCommute());$('#sidebar').scrollTop=0;renderOps();
};
$('#ops').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.id==='growth-view'){G.baseView=!G.baseView;renderOps();return}
  if(b.dataset.mode){G.commuteMode=b.dataset.mode;focusCommute(pickCommute());renderOps()}
  if(b.dataset.pair)focusCommute(G.metro.pairs.find(p=>p.key===b.dataset.pair));
  if(b.dataset.route){selectLine(b.dataset.route);$('#detail-panel').scrollTop=0;}
  if(b.dataset.stop){
    const s=G.city.stationMap[b.dataset.stop];
    selectStation(s.id);focusWorld(s.x,s.y,Math.max(cam.zoom,1.25));
  }
};

// 乘客复用同一路径，避免每个乘客重复序列化完整站序。
function saveTraffic(){
  const paths=[],index=new Map();
  function pack(r){
    if(!index.has(r.route)){index.set(r.route,paths.length);paths.push(r.route)}
    return [index.get(r.route),r.leg,r.waitStart,r.fare,r.commuter];
  }
  const queues=Object.fromEntries(servedList().map(s=>[s.id,G.stationState[s.id].waiting.map(pack)]));
  const trains=Object.fromEntries(G.lines.map(l=>[l.id,l.trains.map(t=>({
    atIdx:t.atIdx,toIdx:t.toIdx,state:t.state,dir:t.dir,dwell:t.dwell,progress:t.progress,
    riders:t.riders.map(pack)
  }))]));
  return {paths,queues,trains,spawn:G.spawnAcc};
}
function restoreTraffic(data){
  if(!data)return;
  function unpack([path,leg,waitStart,fare,commuter]){
    const route=data.paths[path];
    return {id:G.nextRiderId++,route,dest:route.stations.at(-1),leg,waitStart,fare,commuter};
  }
  for(const s of servedList()){
    G.stationState[s.id].waiting=(data.queues[s.id]||[]).map(unpack);
    G.spawnAcc[s.id]=data.spawn[s.id]||0;
  }
  for(const l of G.lines){
    l.trains.forEach((t,i)=>{
      const saved=data.trains[l.id]?.[i];
      if(saved)Object.assign(t,saved,{riders:saved.riders.map(unpack),parked:false});
    });
    syncFleet(l);
  }
}

// 停运、拆线或环线重新布车时，按列车最后经过的车站安置乘客。
function unloadFleet(l){
  const seq=lineSeq(l);
  for(const t of l.trains){
    const ss=G.stationState[seq[t.atIdx]];
    for(const r of t.riders){
      r.waitStart=G.clock;
      ss.waiting.push(r);
    }
    t.riders=[];
  }
}
function reconcileTraffic(){
  // 未被改动的行程继续原路运行，只有失效的后续区段需要改乘。
  const valid=r=>{
    const {stations,lines}=r.route;
    for(let i=r.leg;i<lines.length;i++){
      if(!G.adj[stations[i]]?.some(e=>e.lineId===lines[i]&&e.to===stations[i+1]))return false;
    }
    return true;
  };
  for(const l of G.lines){
    if(!l.active){unloadFleet(l);continue}
    const seq=lineSeq(l);
    for(const t of l.trains)t.riders=t.riders.filter(r=>{
      if(valid(r))return true;
      const ss=G.stationState[seq[t.atIdx]];
      r.waitStart=G.clock;ss.waiting.push(r);
      return false;
    });
  }
  for(const s of G.city.stations){
    const ss=G.stationState[s.id];
    ss.waiting=ss.waiting.filter(r=>{
      if(valid(r))return true;
      const replacement=G.routes[s.id]?.[r.dest];
      if(!replacement)return false;
      // 保留已乘坐的区段，委托仍以完整行程为准。
      r.route={stations:r.route.stations.slice(0,r.leg).concat(replacement.stations),
        lines:r.route.lines.slice(0,r.leg).concat(replacement.lines)};
      return true;
    });
  }
}

$('#districts').onclick=e=>{
  const b=e.target.closest('[data-place]');
  if(!b)return;
  const i=+b.dataset.place,d=PLANNER_DISTRICTS[i];
  clearSelection();
  const [x,y,z]=({3:[2510,2130,1.08],7:[4660,2740,.66],10:[2850,1660,1.5]})[i]||[d.x,d.y,.82];
  focusWorld(x,y,z);
};

// 观察只属于本次游玩。读档、改线后不沿用上一个线网的基线。
const platformObservations=new WeakMap();
function watchPanel(){
  return '<button type="button" data-interchange hidden></button><section class="watch"><header><button data-locate title="在地图上定位观察站"></button><button data-direction title="切换下一站方向"></button><button data-follow title="切换自动跟随和锁定车站"></button></header><p data-people></p><p data-result></p></section>';
}
function watchState(l,seq){
  let w=platformObservations.get(l);
  const key=JSON.stringify([l.loop,seq]);
  if(w?.key!==key){w={key};platformObservations.set(l,w)}
  return w;
}
function beginWatch(l,i,n){
  const w=watchState(l,lineSeq(l));
  if(!w.from||!w.to)return;
  w.lock=true;
  w.change={at:G.clock,before:l.service?.[w.from+'>'+w.to]?.left,old:duty(l,i),n,shift:i,day:G.day};
}
function refreshWatch(l){
  const seq=lineSeq(l),w=watchState(l,seq);
  let total=0,peak=-1,hot,transfer;
  const rows=$$('[data-platform]');
  for(const row of rows){
    const id=row.dataset.platform,ss=G.stationState[id];
    const n=ss.waiting.reduce((sum,r)=>sum+Number(r.route.lines[r.leg]===l.id),0);
    total+=n;
    const capacity=waitCap(ss.level),ratio=n/capacity;
    // 同一站可有多条线排队。备用车按本线人数触发，不能用全站人数代替。
    if(ss.waiting.length>2*n && ss.waiting.length>=capacity*.5){
      const info=platformPressure(id);
      if(info.n>n && lineById(info.line)?.active && (!transfer||info.ratio>transfer.ratio))
        transfer={...info,own:n};
    }
    row.title='全站 '+Math.round(100*ss.waiting.length/capacity)+'% · '+ss.waiting.length*RIDERS_PER_TRIP+' 人 / 容量 '+capacity*RIDERS_PER_TRIP+' 人 · 本线自动加班门槛 '+Math.ceil(capacity*.8)*RIDERS_PER_TRIP+' 人';
    if(ratio>peak){peak=ratio;hot=id}
    const pressure=Math.round(100*ratio);
    row.querySelector('meter').value=pressure;
    row.querySelector('b').textContent=n*RIDERS_PER_TRIP+' 人 · '+pressure+'%';
    row.classList.toggle('busy',ratio>=.8);
  }
  const jump=$('[data-interchange]');
  jump.hidden=!transfer;
  if(transfer){
    const other=lineById(transfer.line);
    jump.dataset.target=other.id;
    jump.dataset.stopId=transfer.id;
    jump.textContent=G.city.stationMap[transfer.id].name+' · 全站 '+Math.round(100*transfer.ratio)+'%　'+l.no+' 号线 '+transfer.own*RIDERS_PER_TRIP+' 人\n查看 '+other.no+' 号线 · 本站候车 '+transfer.n*RIDERS_PER_TRIP+' 人 →';
  }
  const queue=$('[data-queue]');
  queue.hidden=false;queue.dataset.hot=hot||'';
  queue.textContent=total*RIDERS_PER_TRIP+' 人'+(peak>0?' · '+G.city.stationMap[hot].name+' '+Math.round(100*peak)+'% ↗':'');
  queue.title='本线候车合计 · 点击跳至本线候车占站台容量比例最高的站';
  if(!hot)return;
  if(!w.lock)w.from=hot;
  const k=seq.indexOf(w.from),ss=G.stationState[w.from];
  const dirs=[k+1,k-1].map(i=>seq[l.loop?(i+seq.length)%seq.length:i]).filter(Boolean);
  const counts=dirs.map(id=>ss.waiting.reduce((a,r)=>a+Number(r.route.lines[r.leg]===l.id&&r.route.stations[r.leg+1]===id),0));
  if(!w.lock||!dirs.includes(w.to))w.to=dirs[counts.indexOf(Math.max(...counts))];
  w.dirs=dirs;
  for(const row of rows)row.querySelector('button').setAttribute('aria-pressed',String(row.dataset.platform===w.from));
  const name=id=>G.city.stationMap[id].name;
  $('[data-locate]').textContent=name(w.from)+' ↗';
  const direction=$('[data-direction]');
  direction.textContent='→ '+name(w.to)+(dirs.length>1?' ⇄':'');
  direction.disabled=dirs.length<2;
  $('[data-follow]').textContent=w.lock?'恢复跟随':'锁定本站';
  const others=ss.waiting.length-counts.reduce((a,b)=>a+b,0);
  const here=counts[dirs.indexOf(w.to)],back=ss.waiting.length-others-here;
  $('[data-people]').textContent='该方向 '+here*RIDERS_PER_TRIP+' 人'+(dirs.length>1?'　反向 '+back*RIDERS_PER_TRIP+' 人':'')+'　其他线路 '+others*RIDERS_PER_TRIP+' 人';
  if(w.change&&(w.change.shift!==shiftAt(G.hour)||w.change.day!==G.day))w.change=null;
  const r=l.service?.[w.from+'>'+w.to],c=w.change;
  const left=r?.left,age=r?Math.max(0,Math.round((G.clock-r.time)*60)):0;
  const note=$('[data-result]');
  note.classList.toggle('alert',left>0);
  note.textContent=c?SHIFTS[c.shift]+' '+c.old+'→'+c.n+' 列 · 滞留 '+(c.before??'—')+' → '+(r?.time>c.at&&left!=null?left+' 人':'待发车'):
    left==null?'等待同向首个样本 · 点站名锁定观察':(age?age+' 分前发车':'刚刚发车')+' · 满载率 '+r.load+'% · 滞留 '+left+' 人';
  note.title='满载发车后仍等本方向的人数。调车时锁定此前最近一次，与之后最新一次同向发车比较，切换时段结束。— 表示缺少记录。跨时段及客流变化也会影响结果。';
}
$('#detail-panel').addEventListener('click',e=>{
  const jump=e.target.closest('[data-interchange]');
  if(jump&&!jump.hidden){
    const target=lineById(jump.dataset.target),id=jump.dataset.stopId;
    if(!target?.active||!lineSeq(target).includes(id))return;
    const state=watchState(target,lineSeq(target));
    Object.assign(state,{lock:true,from:id,to:null,change:null});
    G.watch=null;G.tab='dispatch';selectLine(target.id);
    $('#detail-panel').scrollTop=0;
    const list=$('.platforms'),row=$$('[data-platform]').find(r=>r.dataset.platform===id);
    if(row)list.scrollTop=row.offsetTop-list.firstElementChild.offsetTop;
    return;
  }
  const b=e.target.closest('[data-watch-stop],[data-direction],[data-locate],[data-follow],[data-queue]');
  if(!b)return;
  const l=lineById(G.selectedLine);
  if(!l?.active)return;
  const w=watchState(l,lineSeq(l));
  if(b.hasAttribute('data-locate')){
    const s=G.city.stationMap[w.from];focusWorld(s.x,s.y,1.8);return;
  }
  w.change=null;
  if(b.hasAttribute('data-direction')){w.to=w.dirs.find(id=>id!==w.to);w.lock=true}
  else if(b.hasAttribute('data-follow'))w.lock=!w.lock;
  else {w.from=b.dataset.watchStop||b.dataset.hot;w.to=null;w.lock=true}
  refreshWatch(l);
});
