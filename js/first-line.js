'use strict';
// 首线建议只定位既有站，所有选择仍经过原有建设工具。
function starterStops(){
  const names=G.cityId==='yunqi'?['老城钟楼','市民中心','金融街']:['天府广场','春熙路','成都东客站'];
  return names.map(n=>G.city.stations.find(s=>s.name===n&&!s.custom)).filter(Boolean);
}
function starterHTML(){
  const stops=starterStops();
  if(stops.length!==3)return '<div class="line-empty">新建线路，依次点选地图车站。</div>';
  return `<section class="starter"><b>首线建议 · ${G.cityId==='yunqi'?'老城通勤':'东站接驳'}</b>
  <p>${G.cityId==='yunqi'?'从老城出发，经市民中心送上班族去金融街。':'连接市中心、春熙商圈与高铁枢纽。'}</p>
  ${stops.map((s,i)=>`<button data-pick="${s.id}"><i>${i+1}</i>${s.name}<span></span></button>`).join('')}
  <small>点站名选站，或在地图自由规划</small></section>`;
}
function frameStops(ids,right=0,bottom=0){
  const pts=ids.map(id=>G.city.stationMap[id]),f=freeRect();
  const x=pts.map(s=>s.x),y=pts.map(s=>s.y);
  const z=clamp(Math.min((f.w-right-150)/(Math.max(...x)-Math.min(...x)||1),
    (f.h-bottom-105)/(Math.max(...y)-Math.min(...y)||1)),.12,1.85);
  focusWorld((Math.min(...x)+Math.max(...x)+right/z)/2,(Math.min(...y)+Math.max(...y)+bottom/z)/2,z);
}
function platformPressure(id){
  const ss=G.stationState[id],counts=new Map();
  for(const r of ss.waiting){
    const line=r.route.lines[r.leg];counts.set(line,(counts.get(line)||0)+1);
  }
  const [line,n]=[...counts].sort((a,b)=>b[1]-a[1])[0]||[];
  return {line,n:n||0,ratio:ss.waiting.length/waitCap(ss.level),id};
}
function pressureLink(el,hot){
  if(!el)return;
  const l=hot&&lineById(hot.line);
  el.hidden=!l;
  if(!l)return;
  el.dataset.relieve=l.id;
  el.classList.toggle('urgent',hot.ratio>=.8);
  el.textContent=G.city.stationMap[hot.id].name+' · 站台 '+Math.round(hot.ratio*100)+'%　'+l.no+' 号线候车 '+hot.n*RIDERS_PER_TRIP+' 人 → 调度';
}
function updateFirstLine(){
  for(const b of $$('[data-pick]')){
    const i=G.draft?.ids.indexOf(b.dataset.pick)??-1;
    b.disabled=i>=0||!!G.draft?.loop;
    b.lastElementChild.textContent=i>=0?'已选 '+(i+1):'＋';
  }
  const busy=$('#network-pressure');
  busy.hidden=true;
  const w=$('#watch-line'),line=G.watch||lineById(G.selectedLine)||G.lines.find(l=>l.active);
  w.hidden=!line?.active||!!(G.draft||G.ext||G.planSite||G.site);
  if(!w.hidden){
    w.dataset.watch=line.id;
    w.textContent=(G.watch===line?'结束跟车':G.paused?'运行并跟车':'跟随列车')+' · '+line.no+' 号线　送达 '+fmtWan(line.todayRiders*RIDERS_PER_TRIP)+' 人';
    if(G.tab==='network'){
      let hot;
      for(const s of servedList()){
        const ss=G.stationState[s.id],ratio=ss.waiting.length/waitCap(ss.level);
        if(ratio>=.5&&(!hot||ratio>hot.ratio))hot=platformPressure(s.id);
      }
      pressureLink(busy,hot);
    }
  }
  if(G.selectedStation)pressureLink($('#station-pressure'),platformPressure(G.selectedStation));
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!G||!b)return;
  if(b.dataset.pick){
    const id=b.dataset.pick;
    if(!G.draft){G.planSite=false;G.site=null;startDraft(id);frameStops(starterStops().map(s=>s.id),0,160)}
    else draftAddStation(id);
  }else if(b.dataset.relieve){
    G.watch=null;G.tab='dispatch';selectLine(b.dataset.relieve);
    $('#sidebar').scrollTop=$('#detail-panel').scrollTop=0;
  }else if(b.dataset.watch){
    const l=lineById(b.dataset.watch);
    if(G.watch===l){G.watch=null;updateFirstLine();return}
    if(!l?.active)return;
    clearSelection();G.watch=l;if(G.paused)setSpeed(1);
  }
});
function watchTrain(){
  const l=G.watch;if(!l)return;
  if(!l.active||!G.lines.includes(l)||G.selectedStation||G.selectedLine||G.draft||G.ext||G.planSite||G.site||drag.active||G.tab!=='network'){
    G.watch=null;return;
  }
  const t=l.trains.find(t=>!t.parked);if(!t)return;
  const seq=lineSeq(l),a=G.city.stationMap[seq[t.atIdx]],b=G.city.stationMap[seq[t.toIdx]];
  const k=t.state==='moving'?t.progress:0;
  focusWorld(lerp(a.x,b.x,k),lerp(a.y,b.y,k),1.8);
}
// 计划间隔按均匀排班估算，保留调度页的实测值。
function tripMinutes(l){
  const seq=lineSeq(l);
  let cycle=0;
  for(let k=0;k<seq.length-(l.loop?0:1);k++)cycle+=60*(runTime(seq[k],seq[(k+1)%seq.length])+STOP_TIME);
  return l.loop?cycle:2*cycle;
}
function servicePlan(l,n){
  const cycle=tripMinutes(l);
  const trains=l.loop?[Math.ceil(n/2),Math.floor(n/2)]:[n];
  const rate=trainCapForLine(l)*RIDERS_PER_TRIP*60/cycle;
  return {
    gap:trains.map(k=>k?(cycle/k).toFixed(1):'—').join('/'),
    capacity:trains.map(k=>k?(rate*k/10000).toFixed(1):'—').join('/')
  };
}
function fleetPreview(l){
  const i=shiftAt(G.hour),n=duty(l),gap=m=>servicePlan(l,m).gap;
  const next={...l,trains:[...l.trains,{}]},m=duty(next);
  return SHIFTS[i]+' · '+(l.loop?'顺/逆':'同向')+'计划间隔 '+gap(n)+(l.trains.length>=MAX_TRAINS?' 分 · 已满编':
    ' → '+gap(m)+' 分'+(n===m?'（本时段限配）':'')+' · 增购后 +'+(projectCost(next)-projectCost(l)).toFixed(2)+' 万/日');
}
