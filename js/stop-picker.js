'use strict';
// 只管理选站视图。草案、计费、撤销与确认均由原工具处理。
const syncStopPicker=(()=>{
 const trigger=document.createElement('button'), panel=document.createElement('section');
 trigger.id='pick-open'; trigger.type='button';trigger.textContent='查站 / 站序';trigger.hidden=true;
 $('.dock-head').append(trigger);
 panel.id='pick-panel';panel.hidden=true;
 panel.innerHTML=`<header><b>沿线选站</b><button aria-label="关闭查站">×</button></header>
 <div id="pick-path"></div><input id="pick-query" type="search" autocomplete="off" aria-label="搜索全城车站" placeholder="输入站名，回车加入草案">
 <div id="pick-preview" hidden><canvas width="224" height="164" aria-label="候选站全城位置"></canvas><div><strong></strong><small></small><button type="button">地图定位 ↗</button></div></div>
 <div id="pick-info" aria-live="polite"></div><div id="pick-results"></div>
 <footer>↑ ↓ 选择　回车加站　Esc 收起<br>只改草案，确认建设时扣款</footer>`;
 document.body.append(panel);
 const input=$('#pick-query'),rows=$('#pick-results'),path=$('#pick-path'),info=$('#pick-info');
 const preview=$('#pick-preview'),map=preview.querySelector('canvas'),locate=preview.querySelector('button');
 let options=[],composing=false,chosen=false,ambiguous=false;
 const approx=(s,t)=>Math.hypot(s.x-t.x,s.y-t.y);
 function describe(s){
  const area=G.city.selfBuild?plannerZoneAtFor(G.cityId,s.x,s.y)?.name:s.district;
  const places=G.city.selfBuild?plannerPlacesFor(G.cityId):G.city.stations;
  let near;
  for(const t of places)if(t.name!==s.name&&(!near||approx(s,t)<approx(s,near)))near=t;
  const dir=near?['东','东南','南','西南','西','西北','北','东北'][(Math.round(Math.atan2(s.y-near.y,s.x-near.x)*4/Math.PI)+8)%8]:'';
  const ref=near?near.name+(approx(s,near)<5?'附近':dir+'侧'):'';
  return {area:area||s.district||'城郊',ref,xy:Math.round(s.x)+' / '+Math.round(s.y)};
 }
 function showLocation(o){
  preview.hidden=!o;if(!o)return;
  const {s,where}=o;
  preview.querySelector('strong').textContent=where.area;
  preview.querySelector('small').textContent=where.ref+'\n坐标 '+where.xy;
  const c=map.getContext('2d'),w=worldOf(G.cityId),k=Math.min(map.width/w.w,map.height/w.h);
  c.save();c.fillStyle='#e4eddf';c.fillRect(0,0,map.width,map.height);
  c.translate((map.width-w.w*k)/2,(map.height-w.h*k)/2);
  c.drawImage(getCityBackground(G.cityId),0,0,w.w*k,w.h*k);
  function pin(a,r,color){
   c.beginPath();c.arc(a.x*k,a.y*k,r,0,2*Math.PI);c.fillStyle=color;c.fill();c.strokeStyle='white';c.lineWidth=3;c.stroke();
  }
  for(const t of G.city.stations)if(t.name===s.name&&t!==s)pin(t,6,'#18565a');
  pin(s,11,'#c54724');pin(s,2,'white');c.restore();
  map.setAttribute('aria-label',s.name+'，'+where.area+'，'+where.ref);
 }
 locate.onclick=()=>{
  const s=options[active]?.s;if(!s)return;
  frameStops([s.id],0,$('#build-dock').offsetHeight+20);
  input.focus({preventScroll:true});
 };
 let owner=null,signature='',active=0;
 function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false');input.value='';composing=false;}
 function highlight(n,scroll=true){
  if(!rows.children.length)return;
  active=Math.max(0,Math.min(n,rows.children.length-1));
  for(const [i,b] of Array.from(rows.children).entries())b.classList.toggle('chosen',active===i);
  const b=rows.children[active];input.setAttribute('aria-activedescendant',b.id);
  showLocation(options[active]);if(scroll)b.scrollIntoView({block:'nearest'});
 }
 function render(){
  const d=owner, line=G.ext&&lineById(d.lineId), base=line?[line.stationIds[d.end==='head'?0:line.stationIds.length-1]]:[];
  const seq=base.concat(d.ids),last=seq.at(-1);
  signature=JSON.stringify([d.ids,d.loop,d.no]);
  const counts=new Map();
  for(const s of G.city.stations)counts.set(s.name,(counts.get(s.name)||0)+1);
  const label=s=>counts.get(s.name)>1?s.name+'〔'+describe(s).xy+'〕':s.name;
  path.textContent=(line?'向外选站 · ':'')+(seq.map(id=>label(G.city.stationMap[id])).join(' → ')||'先选一座起点站')+(d.loop?' ↺':'');
  path.scrollTop=path.scrollHeight;
  const norm=s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase(),q=norm(input.value);
  const used=new Set([...d.ids,...(line?.stationIds||[])]);
  options=[];chosen=false;
  if(!d.loop)for(const s of G.city.stations){
   const loop=!line&&d.ids.length>=3&&s.id===seq[0];
   if((used.has(s.id)&&!loop)||!norm(s.name).includes(q))continue;
   const seg=last?segmentInfo(last,s.id,G.cityId):null;
   const served=stationLines(s.id).filter(l=>l.active);
   const detail=[loop?'闭合环线':'',served.length?'换乘 '+served.map(l=>l.no).join('/')+' 号线':'',s.custom?'自建':'',seg?seg.km.toFixed(1)+' km':'',...(seg?.tags||[])].filter(Boolean);
   options.push({s,where:describe(s),detail,seg,loop,rank:norm(s.name)===q?-1:seg?seg.km:served.length?0:1});
  }
  options.sort((a,b)=>a.rank-b.rank);
  info.textContent=d.loop?'环线已闭合 · 撤销一步可继续选站':!options.length?'没有可加入的站，请检查站名或已选站序':options.length+' 个可选站 · '+(last?'按区间距离排列':'已通车站优先');
  ambiguous=options.length>1&&options.some((o,i)=>i>0&&o.s.name===options[0].s.name);
  if(ambiguous)info.textContent='同名车站 · 请点选或用方向键确认位置';
  if(!options.length)showLocation(null);
  rows.replaceChildren();input.removeAttribute('aria-activedescendant');
  for(const [i,{s,where,detail,seg,loop}] of options.entries()){
   const b=document.createElement('button'),title=document.createElement('strong'),sub=document.createElement('small');
   title.textContent=s.name;sub.textContent=detail.join(' · ')||'可作起点';
   b.id='pick-option-'+i;b.append(title,sub);
   const region=document.createElement('em'),same=counts.get(s.name)>1;
   region.textContent=(where.ref.startsWith(where.area)?where.ref:where.area+(where.ref?' · '+where.ref:''))+(same?' · '+where.xy:'');
   b.append(region);
   b.onpointermove=()=>{if(active!==i){chosen=false;highlight(i,false)}};
   b.onfocus=()=>highlight(i,false);
   if(seg){const fee=document.createElement('span');fee.textContent='+'+fmtMoney(loop?closingSegmentCost(seg):seg.cost);b.append(fee)}
   b.onclick=()=>{
    if(owner!==d)return;
    input.value='';d.hover=null;
    if(line)extAddStation(s.id);else draftAddStation(s.id);
    frameStops([...seq,s.id],0,$('#build-dock').offsetHeight+20);
    input.focus({preventScroll:true});
   };
   rows.append(b);
  }
  if(draftBlueprint())info.textContent='区间原价 · 改动蓝图会失去优惠';
  highlight(0);
 }
 function place(){
  const r=$('#sidebar').getBoundingClientRect();
  Object.assign(panel.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 }
 trigger.onkeydown=e=>{if(['Enter',' '].includes(e.key))e.stopPropagation()};
 trigger.onclick=()=>{
  if(!panel.hidden)return close();
  panel.hidden=false;trigger.setAttribute('aria-expanded','true');place();render();input.focus();
 };
 panel.querySelector('header button').onclick=close;
 input.oncompositionstart=()=>composing=true;
 input.oncompositionend=()=>{composing=false;render()};
 input.oninput=()=>{if(!composing)render()};
 panel.onkeydown=e=>{
  e.stopPropagation();if(composing||e.isComposing||e.keyCode===229)return;
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.target===input&&['ArrowDown','ArrowUp','Enter'].includes(e.key)){
   e.preventDefault();
   if(e.key==='Enter'){if(!e.repeat&&(!ambiguous||chosen)&&(input.value.trim()||chosen))rows.children[active]?.click()}
   else {chosen=true;highlight(active+(e.key==='ArrowDown'?1:-1))}
  }
 };
 $('#work-tabs').addEventListener('click',close);
 // 游戏先更新缩放与侧栏尺寸，再读取最终布局。
 window.addEventListener('resize',()=>requestAnimationFrame(()=>{if(!panel.hidden)place()}));
 return ()=>{
  const d=G?.ext||G?.draft||null;
  if(!panel.hidden&&overlayOpen())close();
  if(d!==owner){close();owner=d}
  trigger.hidden=!d;
  if(!panel.hidden&&signature!==JSON.stringify([d.ids,d.loop,d.no]))render();
 };
})();
