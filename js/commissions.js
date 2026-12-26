'use strict';

// 委托以固定地标定位，进度按稳定编号保存。每项只发一次奖金。
const COMMISSIONS = {
  chengdu: [
    ['east','东站接驳','春熙路','成都东客站','direct',12000,180],
    ['cross','南北换乘','火车北站','成都东客站','transfer',5000,320],
    ['air','空铁联运','火车南站','天府机场','direct',6000,480]
  ],
  blank: [
    ['centre','商圈串联','天府广场','春熙路','direct',15000,160],
    ['school','大学走廊','建设路','成都大学','custom',8000,340],
    ['lake','湖畔新城','三岔湖','天府机场','custom',6000,450]
  ],
  yunqi: [
    ['core','老城通勤','老城钟楼','金融街','direct',12000,240],
    ['coast','海岛接驳','东港枢纽','离岛机场','custom',6000,680],
    ['snow','雪域门户','雪域新城','雪域高原机场','custom',6000,620]
  ]
};
const SERVICE_RULES = {
  direct: ['全程直达', r => r.lines.every(id => id === r.lines[0])],
  transfer: ['恰好换乘一次', r => r.lines.filter((id,i) => i && id !== r.lines[i-1]).length === 1],
  custom: ['途经自建站', r => r.stations.some(id => G.city.stationMap[id].custom)]
};
function initCommissions(saved) {
  const find = name => G.city.stations.find(s => s.name === name && !s.custom);
  G.jobs = (COMMISSIONS[G.cityId] || []).map(([key,title,a,b,rule,target,reward]) => ({
    key,title,a:find(a),b:find(b),rule,target,reward,
    count:clamp(Number(saved?.commissions?.[key]) || 0,0,target)
  })).filter(j => j.a && j.b);
  G.jobIndex = Math.max(0,G.jobs.findIndex(j => j.count < j.target));
  G.tracking = false;
}
function recordService(route) {
  const from = route.stations[0], to = route.stations[route.stations.length-1];
  for (const j of G.jobs) {
    if (j.count >= j.target) continue;
    if (!(from === j.a.id && to === j.b.id || from === j.b.id && to === j.a.id)) continue;
    if (!SERVICE_RULES[j.rule][1](route)) continue;
    j.count = Math.min(j.target,j.count + RIDERS_PER_TRIP);
    if (j.count === j.target) {
      G.cash += j.reward;
      toast('委托完成 · '+j.title, '累计送达 '+fmtWan(j.target)+' 人次，奖励 '+fmtMoney(j.reward)+' 已到账。','gold',5500);
      saveGame();
    }
  }
}
function locateService(a,b) {
  const f = freeRect();
  const z = Math.min(1.65,(f.w-120)/Math.max(1,Math.abs(a.x-b.x)),Math.max(90,f.h-250)/Math.max(1,Math.abs(a.y-b.y)));
  focusWorld((a.x+b.x)/2,(a.y+b.y)/2,z);
}
function drawService(ctx,occ) {
  if (!G.tracking) return;
  const {a,b} = G.jobs[G.jobIndex];
  const points = [a,b].map(s => worldToScreen(s.x,s.y));
  ctx.save();
  ctx.strokeStyle='#a73920'; ctx.lineWidth=2; ctx.setLineDash([6,6]);
  ctx.beginPath(); ctx.moveTo(points[0].x,points[0].y);ctx.lineTo(points[1].x,points[1].y);ctx.stroke();ctx.setLineDash([]);
  ctx.font='bold 13px sans-serif';ctx.textAlign='center';
  points.forEach(({x,y},i)=>{
    ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.stroke();
    const name = (i?'B  ':'A  ')+(i?b:a).name;
    const w = ctx.measureText(name).width+18, left=clamp(x-w/2,309,view.w-w-4);
    const top = y<100 ? y+19 : y-44;
    ctx.fillStyle='#99361e';ctx.fillRect(left,top,w,25);
    ctx.fillStyle='white';ctx.fillText(name,left+w/2,top+17);
    occ.push({box:[left,top,left+w,top+25],id:null});
  });
  ctx.restore();
}
function renderService() {
  const el = $('#service'), j=G.jobs[G.jobIndex];
  el.hidden=!j;
  if (!j) return;
  const routes=[G.routes[j.a.id]?.[j.b.id],G.routes[j.b.id]?.[j.a.id]];
  const valid=routes.filter(r=>r && SERVICE_RULES[j.rule][1](r)).length;
  const status=j.count===j.target?'已到账':valid===2?'双向达标':valid?'单向达标':routes.some(Boolean)?'路径不符':'待接通';
  const sig=[G.cityId,j.key,j.count,status,G.tracking].join('|');
  if (el.dataset.sig === sig) return;
  el.dataset.sig=sig;
  el.innerHTML=`<div class="job-head">城市委托　${G.jobIndex+1} / ${G.jobs.length}<button data-step="-1" aria-label="上一项委托">‹</button><button data-step="1" aria-label="下一项委托">›</button></div>
    <strong>${j.a.name} ↔ ${j.b.name}</strong>
    <div>${SERVICE_RULES[j.rule][0]} · ${status} <b>+${fmtMoney(j.reward)}</b></div>
    <progress max="${j.target}" value="${j.count}"></progress>
    <div class="job-foot">送达 ${fmtWan(j.count,2)} / ${fmtWan(j.target)} 人次<button data-track>${G.tracking?'取消标记':'定位两站'}</button></div>`;
}
$('#service').addEventListener('click',e=>{
  const btn=e.target.closest('button');
  if(!btn) return;
  if(btn.dataset.step) G.jobIndex=(G.jobIndex+Number(btn.dataset.step)+G.jobs.length)%G.jobs.length;
  else G.tracking=!G.tracking;
  const j=G.jobs[G.jobIndex];
  if(G.tracking) { clearSelection(); locateService(j.a,j.b); }
  renderService();
});

// 缩略图只在观察范围小于整张地图时出现，复用已缓存的地形。
const navCache=document.createElement('canvas');
function drawNavigator() {
  const el=$('#navigator'), w=worldOf(G.cityId), f=freeRect();
  el.hidden=!G.city.selfBuild || !!(G.selectedLine || G.selectedStation || G.draft || G.ext || G.planSite) ||
    (f.w>=w.w*cam.zoom && f.h>=w.h*cam.zoom);
  if(el.hidden) return;
  const j=G.jobs[G.jobIndex];
  const overlaps=G.tracking && [j.a,j.b].some(s=>{
    const p=worldToScreen(s.x,s.y);
    return p.x>view.w-300 && p.y>view.h-220;
  });
  el.style.right=overlaps?'auto':'74px';
  el.style.left=overlaps?'330px':'auto';
  const c=el.getContext('2d'), k=el.width/w.w;
  const height=Math.round(w.h*k);
  if(el.height!==height) el.height=height;
  const bg=getCityBackground(G.cityId);
  if(navCache.source!==bg||navCache.width!==el.width||navCache.height!==height){
    navCache.width=el.width;navCache.height=height;
    navCache.getContext('2d').drawImage(bg,0,0,el.width,height);
    navCache.source=bg;
  }
  c.drawImage(navCache,0,0);
  for(const line of G.lines){
    c.beginPath();c.lineWidth=4;c.strokeStyle=line.active?line.color:'#888';
    lineSeq(line).forEach(id=>{const s=G.city.stationMap[id];c.lineTo(s.x*k,s.y*k)});
    if(line.loop)c.closePath();
    c.stroke();
  }
  const vw=f.w*k/cam.zoom,vh=f.h*k/cam.zoom;
  c.beginPath();c.rect(0,0,el.width,height);c.rect(cam.x*k-vw/2,cam.y*k-vh/2,vw,vh);
  c.fillStyle='rgba(16,43,40,.43)';c.fill('evenodd');
  c.strokeStyle='#fff';c.lineWidth=4;c.stroke();
}
$('#navigator').onclick=e=>{
  const w=worldOf(G.cityId);
  const box=e.target.getBoundingClientRect();
  focusWorld(w.w*(e.clientX-box.left)/box.width,w.h*(e.clientY-box.top)/box.height,cam.tzoom);
};
