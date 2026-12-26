'use strict';
// 时间统一用游戏小时。到站预测与运行模拟共享区间速度、停站时间。
const STOP_TIME=1/60;
function runTime(a,b){return .5/60+segmentInfo(a,b,G.cityId).km/48}
function recordDeparture(line,t,time){
  const seq=lineSeq(line),key=seq[t.atIdx]+'>'+seq[t.toIdx];
  const samples=line.service??={};
  const old=samples[key];
  // 只统计本次实际满载发车后，仍在等同线同方向的乘客。收车不载客，不算一次服务。
  if(t.retiring)return;
  const remaining=t.riders.length<t.capacity?0:G.stationState[seq[t.atIdx]].waiting.reduce((sum,r)=>
    sum+Number(r.route.lines[r.leg]===line.id&&r.route.stations[r.leg+1]===seq[t.toIdx]),0);
  const sample={time,load:Math.round(100*t.riders.length/t.capacity),left:remaining*RIDERS_PER_TRIP};
  if(old){
    // 同一模拟步中多车出发，按实际离站时刻排序。
    if(old.time>time){
      if(old.prev==null||time>old.prev)old.prev=time;
      return;
    }
    sample.prev=old.time;
  }
  samples[key]=sample;
}
function etaText(t,seq){
  if(t.parked||t.retiring&&!t.riders.length)return '';
  const moving=t.state==='moving';
  const next=moving?t.toIdx:(t.atIdx+t.dir+seq.length)%seq.length;
  const hours=(moving?0:t.dwell)+(moving?1-t.progress:1)*runTime(seq[t.atIdx],seq[next]);
  const min=Math.max(1,Math.ceil(hours*60));
  const clock=(Math.floor(G.hour*60)+min)%1440;
  return '<small>预计 '+String(Math.floor(clock/60)).padStart(2,'0')+':'+String(clock%60).padStart(2,'0')+' 到 '+G.city.stationMap[seq[next]].name+' · '+min+' 分</small>';
}
function segmentBoard(l){
  const seq=lineSeq(l),rows=[];
  for(let i=0;i<seq.length-(l.loop?0:1);i++){
    const from=seq[i],to=seq[(i+1)%seq.length];
    for(const [a,b] of [[from,to],[to,from]]){
      const r=l.service?.[a+'>'+b];
      const gap=r?.prev==null?'—':Math.round((r.time-r.prev)*60)+' 分';
      rows.push({a,b,r,gap});
    }
  }
  const hot=rows.filter(o=>o.r?.load>=85).sort((a,b)=>b.r.load-a.r.load);
  const label=o=>G.city.stationMap[o.a].name+' → '+G.city.stationMap[o.b].name;
  return `<h4>区间运行 · 最近发车</h4>
    ${hot.length?`<div class="load-alert">${hot.length} 个方向达到 85%<br>${label(hot[0])} · ${hot[0].r.load}%</div>`:''}
    <div class="segment-table"><div><span>行车方向</span><span>间隔</span><span>满载</span></div>
    ${rows.map(o=>`<div data-segment class="${o.r?.load>=85?'busy':''}"><span>${label(o)}</span><span>${o.gap}</span><b>${o.r?o.r.load+'%':'—'}</b></div>`).join('')}</div>
    <p>间隔取同方向最近两次离站时刻。未发车或样本不足显示 —。</p>`;
}
