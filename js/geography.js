'use strict';
// 站点地理坐标与经营底图坐标分开。原有存档上的既有站保持原位。
const geoLabels={'双流机场':'双流机场2航站楼','天府机场':'天府机场1号2号航站楼'};
const geoName=s=>s&&!s.custom&&(geoLabels[s.name]||s.name);
const geoPoint=s=>CD_GEO.points[geoName(s)];
function geoKm(p,q){return Math.hypot((p[0]-q[0])*95.8,(p[1]-q[1])*111.1)}
const geoLines=Object.entries(CD_GEO.lines);
const geoCount=n=>new Set(geoLines.filter(([,v])=>v[1].includes(n)).map(([k])=>parseInt(k))).size;
const geoDialog=$('#geo-dialog'),geoLine=$('#geo-line'),geoA=$('#geo-a'),geoB=$('#geo-b');
geoLine.innerHTML=geoLines.map(([id,[,names]])=>`<option value="${id}">${id==='1B'?'1 号线 · 五根松支线':id+' 号线'}　${names.length} 站</option>`).join('');
function geoStops(){
  const names=CD_GEO.lines[geoLine.value][1],a=+geoA.value,b=+geoB.value;
  const stops=names.slice(Math.min(a,b),Math.max(a,b)+1);
  return a>b?stops.reverse():stops;
}
function geoSetLine(){
  const names=CD_GEO.lines[geoLine.value][1];
  geoA.innerHTML=geoB.innerHTML=names.map((n,i)=>`<option value="${i}">${n}</option>`).join('');
  geoA.value='0';geoB.value=String(names.length-1);geoRender();
}
function openGeo(no){
  if(G.cityId==='yunqi')return;
  if(!geoA.options.length||no){geoLine.value=String(no||2);geoSetLine()}
  geoDialog.showModal();geoRender();
}
function geoRender(){
  const code=geoLine.value,[color,all]=CD_GEO.lines[code],part=geoStops();
  const loop=code==='7'&&part.length===all.length;
  const path=loop?[...part,part[0]]:part;
  const km=path.slice(1).reduce((sum,n,i)=>sum+geoKm(CD_GEO.points[n],CD_GEO.points[path[i]]),0);
  $('#geo-stat').textContent=part.length+' 站 · '+km.toFixed(1)+' km'+(loop?' · 环线':'');
  $('#geo-plan').disabled=part.length<2||!!G.ext||G.lines.length>=MAX_LINES;
  $('#geo-plan').textContent=G.ext?'请先结束延伸':G.lines.length>=MAX_LINES?'线路已达上限':part.length<2?'请选不同的起终点':G.draft?.ids.length?'替换当前草案':'导入建设草案';
  $('#geo-stops').innerHTML=part.map((n,i)=>`<div><b>${String(i+1).padStart(2,'0')}</b>${n}<small>${geoCount(n)>1?'换乘 '+[...new Set(geoLines.filter(([,v])=>v[1].includes(n)).map(([k])=>parseInt(k)))].join(' / '):''}</small></div>`).join('');
  $('#geo-stops').scrollTop=0;
  const c=$('#geo-canvas').getContext('2d');
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,760,580);
  const xy=n=>{const [x,y]=CD_GEO.points[n];return [(x-104)*95.8,(31-y)*111.1]};
  const points=($('#geo-full').checked?Object.keys(CD_GEO.points):part).map(xy);
  const bounds=[0,1].map(i=>[Math.min(...points.map(p=>p[i])),Math.max(...points.map(p=>p[i]))]);
  const scale=Math.min(630/Math.max(2,bounds[0][1]-bounds[0][0]),460/Math.max(2,bounds[1][1]-bounds[1][0]));
  const project=n=>xy(n).map((a,i)=>(i?290:380)+(a-(bounds[i][0]+bounds[i][1])/2)*scale);
  c.lineJoin='round';c.lineCap='round';
  function route(seq,col,width){
    c.beginPath();for(const n of seq)c.lineTo(...project(n));
    c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  for(const [key,[col,names]] of geoLines)route(key==='7'?[...names,names[0]]:names,col+'55',2);
  for(const n in CD_GEO.points){const [x,y]=project(n);c.fillStyle='#607d795e';c.beginPath();c.arc(x,y,1.9,0,7);c.fill()}
  route(path,'#fff',9);route(path,color,5);
  const busy=[];
  for(const n of new Set([part[0],part.at(-1),...part.filter(n=>geoCount(n)>1),...part])){
    const [x,y]=project(n),end=n===part[0]||n===part.at(-1);
    c.fillStyle=end?color:'#fff';c.strokeStyle=end?'#fff':color;c.lineWidth=2;
    c.beginPath();c.arc(x,y,end?7:4,0,7);c.fill();c.stroke();
    c.font='bold 13px sans-serif';const w=c.measureText(n).width+10;
    for(const [dx,dy] of [[10,-10],[-w-10,-10],[10,-26],[-w-10,5]]){
      const a=x+dx,b=y+dy;
      if(a<3||b<3||a+w>757||b+20>577||busy.some(([l,t,r])=>a+w>l&&a<r&&Math.abs(b-t)<22))continue;
      busy.push([a,b,a+w]);c.fillStyle=end?'#123e40':'#fffdf0ee';c.fillRect(a,b,w,20);c.fillStyle=end?'white':'#183e3d';c.fillText(n,a+5,b+14);break;
    }
  }
  const unit=[10,5,2,1,.5,.2,.1].find(k=>k*scale<110);
  c.fillStyle='#153e40';c.fillRect(20,551,scale*unit,3);
  c.font='12px sans-serif';c.fillText(unit+' km',20,545);c.fillText('↑ 北',709,29);
}
function geoRecord(n){
  const existing=G.city.stations.find(s=>geoName(s)===n);
  if(existing)return existing;
  const p=CD_GEO.points[n];
  const anchors=CITY_DEFS.chengdu.stations.filter(st=>geoPoint(st));
  // 靠近既有锚点时平滑贴合旧底图，保留用户建好的网络。
  const world=([x,y])=>[760+(x-104.063855)*2200,435+(30.659916-y)*2510];
  let [x,y]=world(p),dx=0,dy=0,sum=0;
  for(const st of anchors){
    const q=geoPoint(st),[a,b]=world(q),weight=1/(.001+geoKm(p,q)**2)**1.5;
    dx+=(st.x-a)*weight;dy+=(st.y-b)*weight;sum+=weight;
  }
  x=clamp(x+dx/sum,22,2378);y=clamp(y+dy/sum,22,1478);
  const hub=geoCount(n)>1;
  return {id:'geo-'+n,name:n,x,y,preset:true,custom:false,level:1,type:hub?'hub':'residential',
    district:'成都轨道',demand:hub?14:9,desc:'成都参考站 · '+p[0].toFixed(5)+'° E　'+p[1].toFixed(5)+'° N · 客流为模拟值'};
}
function discardGeoDraft(keep=[]){
  const ids=new Set((G.draft?.temporary||[]).filter(id=>!keep.includes(id)));
  if(!ids.size)return;
  G.hotCorridors=G.hotCorridors.filter(r=>!ids.has(r.a)&&!ids.has(r.b));
  G.city.stations=G.city.stations.filter(s=>!ids.has(s.id));
  for(const id of ids){delete G.city.stationMap[id];delete G.stationState[id];delete G.spawnAcc[id]}
}
function planGeo(){
  const stops=geoStops(),no=parseInt(geoLine.value);
  if(stops.length<2||G.ext||G.lines.length>=MAX_LINES)return;
  const extra=stops.filter(n=>!G.city.stations.some(s=>geoName(s)===n&&!G.draft?.temporary?.includes(s.id)));
  if(G.city.selfBuild&&G.city.stations.length-(G.draft?.temporary?.length||0)+extra.length>PLANNER_MAX_STATIONS){
    $('#geo-stat').textContent='超过车站上限，请缩短区段';return;
  }
  discardGeoDraft();
  if(!G.draft)startDraft();
  const d=G.draft;d.temporary=[];
  d.ids=stops.map(n=>{
    const s=geoRecord(n);
    if(!G.city.stationMap[s.id]){addStationRecord(s);d.temporary.push(s.id)}
    return s.id;
  });
  d.loop=no===7&&stops.length===CD_GEO.lines[7][1].length;
  d.geoLoop=d.loop;
  d.no=lineNoTaken(no)?suggestLineNo():no;
  d.color=CD_GEO.lines[geoLine.value][0];d.blueprint=no;d.blueprintIds=d.ids.join(',');
  geoDialog.close();$('#toasts').replaceChildren();syncUI(true);
  const coords=d.ids.map(id=>G.city.stationMap[id]);
  const xs=coords.map(s=>s.x),ys=coords.map(s=>s.y);
  focusWorld((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,
    Math.min(freeRect().w/(Math.max(...xs)-Math.min(...xs)+140),freeRect().h/(Math.max(...ys)-Math.min(...ys)+170)));
}
geoLine.onchange=geoSetLine;geoA.onchange=geoB.onchange=$('#geo-full').onchange=geoRender;
$('#geo-open').onclick=()=>openGeo();$('#geo-close').onclick=()=>geoDialog.close();$('#geo-plan').onclick=planGeo;
