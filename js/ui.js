/* ============================================================
   川流地铁 · 界面、弹窗与交互
   ============================================================ */
'use strict';

const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

let canvasEl = null;
let lastTs = 0;
let uiAcc = 0;
let sidebarPointerDown = false;
let lineStructSig = '';
let corridorKey = '';
let goalSig = '';
let panelSig = '';
let panelMode = '';
let lastCityModalRefresh = 0;
let zoneLegendSig = '';
let changelogVersion = '';

const TOAST_ICONS = {
  success: '<path d="M2.6 6.3l2.2 2.2 4.5-4.9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  info: '<circle cx="6" cy="6" r="4.9" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 5.4v3.2M6 3.4v.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
  warn: '<path d="M6 2.2l4.4 7.7H1.6L6 2.2z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M6 4.8v2.3M6 8.5v.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  gold: '<path d="M6 1.8l1.35 2.9 3.15.4-2.35 2.15.62 3.12L6 8.8 3.23 10.37 3.85 7.25 1.5 5.1l3.15-.4L6 1.8z" fill="currentColor"/>'
};

/* ============================ 通知 ============================ */
function toast(title, msg, type, dur) {
  const box = $('#toasts');
  if (!box) return;
  type = type || 'info';
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = `<span class="toast-icon"><svg viewBox="0 0 12 12" aria-hidden="true">${TOAST_ICONS[type] || TOAST_ICONS.info}</svg></span><div class="toast-content"><strong></strong><p></p></div>`;
  $('strong', el).textContent = title;
  $('p', el).textContent = msg || '';
  box.appendChild(el);
  while (box.children.length > 4) box.removeChild(box.firstElementChild);
  const ttl = dur || 3400;
  setTimeout(() => {
    if (!el.isConnected) return;
    el.classList.add('leaving');
    setTimeout(() => { if (el.isConnected) el.remove(); }, 300);
  }, ttl);
}

function overlayOpen() {
  if(geoDialog.open||document.getElementById("accounts").open)return true;
  const ids = ['city-modal', 'help-modal', 'victory-modal', 'changelog-modal'];
  return ids.some(id => { const el = document.getElementById(id); return el && !el.classList.contains('hidden'); });
}

/* ============================ 顶栏 ============================ */
function updateTopbar() {
  if (!G) return;
  $('#stat-cash').textContent = fmtMoney(G.cash);
  const prof = $('#stat-profit');
  if (G.lastReport) {
    const net = G.lastReport.net;
    prof.textContent = '昨日 ' + fmtSignedWan(net)+' ›';
    prof.className = net >= 0 ? 'pos' : 'neg';
  } else {
    prof.textContent = '首日待结算 ›';
    prof.className = '';
  }
  $('#stat-riders').textContent = fmtWan(G.today.delivered * RIDERS_PER_TRIP);
  $('#stat-avg').textContent = fmtWan(G.avgRiders);
  const sat = Math.round(G.satisfaction);
  $('#stat-sat').textContent = String(sat);
  const note = $('#stat-sat-note');
  note.textContent = sat >= 80 ? '满意' : sat >= 65 ? '平稳' : '偏低';
  note.className = sat >= 80 ? 'good' : sat >= 65 ? 'mid' : 'bad';
  $('#stat-day').textContent = `第 ${G.day} 天`;
  $('#stat-clock').textContent = fmtClock(G.hour);
  const pi = periodInfo(G.hour);
  $('#stat-period').textContent = pi.label;
  $('#period-dot').className = 'period-dot ' + (pi.cls || '');
  const speedGroup = $('#speed-group');
  if (speedGroup) {
    speedGroup.classList.toggle('paused', !!G.paused);
    const play = $('#speed-play');
    play.textContent = G.paused ? '▶' : '❚❚';
    play.title = G.paused ? '开始运营（空格）' : '暂停（空格）';
    $('#speed-current-label').textContent = G.speed + '×';
    $$('#speed-menu button[data-speed]').forEach(b => b.classList.toggle('active', !G.paused && +b.dataset.speed === G.speed));
  }
  const pb = $('#paused-banner');
  if (pb) pb.classList.toggle('hidden', !G.paused || !!overlayOpen());
  $('#city-switch-label').textContent = G.city.fullName;
  $('#city-switch-dot').style.background = G.city.accent;
}
function fmtClock(h) {
  const hh = Math.floor(h) % 24;
  let mm = Math.floor((h - Math.floor(h)) * 60);
  mm = Math.floor(mm / 10) * 10;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
function periodInfo(h) {
  if (h < 5.4 || h >= 23.6) return { label: '夜间天窗', cls: 'night' };
  if (h < 6.8) return { label: '清晨首班', cls: '' };
  if (h < 9) return { label: '早高峰', cls: 'peak' };
  if (h < 11.5) return { label: '上午平峰', cls: '' };
  if (h < 13.5) return { label: '午间时段', cls: '' };
  if (h < 16.5) return { label: '午后平峰', cls: '' };
  if (h < 19.5) return { label: '晚高峰', cls: 'peak' };
  if (h < 22.5) return { label: '夜间休闲', cls: 'night' };
  return { label: '末班收车', cls: 'night' };
}

/* ============================ 左侧栏 ============================ */
function loadColor(load) {
  return load >= 0.86 ? '#e4573d' : load >= 0.66 ? '#e6aa3f' : '#49b99b';
}
function routeDirectory(){
  const tools=$('#route-tools'), list=$('#line-list');
  tools.hidden=G.lines.length<6;
  list.classList.toggle('many',!tools.hidden);
  if(tools.hidden){
    $('#route-search').value='';$('#route-order').value='number';
    return G.lines;
  }
  const query=$('#route-search').value.trim().normalize('NFKC').toLowerCase();
  const number=query.match(/^(\d+)\s*(号线?)?$/);
  const lines=G.lines.filter(l=>!query||(number&&l.no===Number(number[1]))||
    l.stationIds.some(id=>G.city.stationMap[id].name.toLowerCase().includes(query)));
  const key=$('#route-order').value;
  const score=l=>key==='fleet'?l.trains.length:key==='stations'?l.stationIds.length:0;
  lines.sort((a,b)=>score(b)-score(a)||a.no-b.no);
  $('#route-result').textContent=query?(lines.length?'找到 '+lines.length+' 条线路'+(lines.length===1?' · 回车查看':''):'没有匹配线路 · Esc 清空'):'';
  return lines;
}
function lineListHTML() {
  const lines=routeDirectory();
  if (!G.lines.length) return starterHTML();
  return lines.map(l => {
    const load = Math.round(clamp(lineLoad(l), 0, 1) * 100);
    const rec = recommendedTrains(l);
    const tight = l.active && running(l) < rec;
    return `<button type="button" class="line-card ${G.selectedLine === l.id ? 'active' : ''} ${l.active ? '' : 'paused'}" data-line="${l.id}">
      <span class="line-badge" style="background:${l.color}">${l.no}</span>
      <span class="line-info">
        <span class="line-name">${l.no} 号线 ${l.loop ? '<span class="line-state ring">环线</span>' : ''}${l.building ? `<span class="line-state build">建设中 · 剩 ${l.buildLeft} 天</span>` : l.active ? '' : '<span class="line-state off">停运</span>'}${tight ? '<span class="line-state">运力偏紧</span>' : ''}</span>
        <span class="line-meta">${l.stationIds.length} 站${l.loop ? ' ↺' : ''} · ${running(l)}/${l.trains.length} 列运行 · ${lineLengthKm(l).toFixed(1)} km</span>
      </span>
      <span class="line-load">
        <span class="load-track"><i class="load-fill" data-load-fill="${l.id}" style="width:${load}%;background:${loadColor(load / 100)}"></i></span>
        <span class="load-val" data-load-val="${l.id}">${load}%</span>
      </span>
    </button>`;
  }).join('');
}
function updateLineLoads() {
  for (const l of G.lines) {
    const load = clamp(lineLoad(l), 0, 1);
    const pct = l.active ? Math.round(load * 100) : 0;
    const fill = document.querySelector(`[data-load-fill="${l.id}"]`);
    const val = document.querySelector(`[data-load-val="${l.id}"]`);
    if (fill) { fill.style.width = pct + '%'; fill.style.background = loadColor(load); }
    if (val) val.textContent = l.active ? pct + '%' : '—';
  }
}
function corridorListHTML() {
  if (!G.hotCorridors.length) {
    if (G.city.selfBuild && G.city.stations.length < 2) {
      return '<div class="corridor-empty">建成两座以上车站并通车后，这里会实时提示潜在的热门出行方向。</div>';
    }
    return '<div class="corridor-empty">当前热门方向已全部直达。试试升级站点，或加密列车应对高峰。</div>';
  }
  return G.hotCorridors.map((c, i) => {
    const A = G.city.stationMap[c.a], B = G.city.stationMap[c.b];
    return `<button type="button" class="corridor-card" data-corridor="${i}">
      <span class="corridor-top"><span class="corridor-od">${A.name}<i>→</i>${B.name}</span><span class="corridor-tag ${c.tag}">${c.tag === 'unserved' ? '未连通' : '需换乘'}</span></span>
      <span class="corridor-bar"><i data-cbar="${i}" style="width:50%"></i></span>
    </button>`;
  }).join('') + '<div class="corridor-tip">点击方向，可在地图上追踪潜在客流</div>';
}
function updateCorridorBars() {
  if (!G.hotCorridors.length) return;
  const max = G.hotMax || 1;
  G.hotCorridors.forEach((c, i) => {
    const el = document.querySelector(`[data-cbar="${i}"]`);
    if (el) el.style.width = clamp((c.score / max) * 100, 24, 100).toFixed(0) + '%';
  });
}
function renderSidebar(force) {
  if (G) {renderService();renderOps();}
  if (!G) return;
  $('#line-count').textContent = `${G.lines.length} 条线 · ${G.servedSet.size} 站`;

  // 自建站点按钮 + 功能区图例
  const sb = $('#btn-build-site');
  if (sb) {
    const sbOn = !!G.city.selfBuild;
    sb.classList.toggle('hidden', !sbOn);
    if (sbOn) {
      sb.classList.toggle('planning', !!G.planSite);
      $('.btn-site-text', sb).textContent = G.planSite ? (G.site ? '重新选点' : '退出选址') : '选址建站';
      $('.btn-site-hint', sb).textContent = G.planSite ? (G.site ? '右键' : 'Esc') : '地图选点';
    }
  }
  const zs = $('#zone-section');
  if (zs) {
    const zOn = !!G.city.selfBuild;
    zs.classList.toggle('hidden', !zOn);
    if (zOn && typeof PLANNER_LEGEND !== 'undefined') {
      const counts = {};
      G.city.stations.forEach(st => { counts[st.type] = (counts[st.type] || 0) + 1; });
      const zSig = (G.zoneFocus || '') + '|' + PLANNER_LEGEND.map(l => counts[l.type] || 0).join(',') + '|' + currentTutStep();
      if (force || zSig !== zoneLegendSig) {
        zoneLegendSig = zSig;
        $('#show-zones').setAttribute('aria-pressed',!!G.showZones);
        $('#zone-legend-meta').textContent = `共 ${G.city.stations.length} 站`;
        $('#zone-legend').innerHTML = PLANNER_LEGEND.map(l => {
          const n = counts[l.type] || 0;
          const meta = TYPE_META[l.type];
          return `<button type="button" class="zone-chip ${G.zoneFocus === l.type ? 'active' : ''}" data-zone-type="${l.type}"><i style="background:${meta.color}"></i><span>${l.label}</span>${n ? `<em>${n}</em>` : ''}</button>`;
        }).join('');
        const fl = G.zoneFocus ? PLANNER_LEGEND.find(l => l.type === G.zoneFocus) : null;
        $('#zone-tip').textContent = fl
          ? `正在高亮「${fl.label}」：再点一次取消；放大地图可看该类全部功能区名称`
          : '选址时自动显示功能区，也可点选图例高亮同类用地';
      }
    }
  }

  // 新建线路 / 延伸线路按钮状态
  const nb = $('#btn-new-line');
  const isDraft = !!G.draft, isExt = !!G.ext, planning = isDraft || isExt;
  nb.classList.toggle('planning', planning);
  if (isExt) {
    $('.btn-new-text', nb).textContent = G.ext.ids.length ? '完成延伸' : '正在延伸…';
    $('.btn-new-hint', nb).textContent = G.ext.ids.length ? 'Enter' : '选新站';
  } else if (isDraft) {
    $('.btn-new-text', nb).textContent = G.draft.loop ? '完成环线通车' : (G.draft.ids.length >= 2 ? '完成并通车' : '正在选站…');
    $('.btn-new-hint', nb).textContent = G.draft.ids.length >= 2 ? 'Enter' : G.draft.ids.length + ' 站';
  } else {
    $('.btn-new-text', nb).textContent = '新建线路';
    $('.btn-new-hint', nb).textContent = '选站连线';
  }

  // 线路列表（结构性重绘 + 动态更新满载率）
  const lSig = G.lines.map(l => `${l.id}:${l.no}:${l.color}:${running(l)}:${l.buildLeft}:${l.stationIds.length}:${l.trains.length}:${l.active ? 1 : 0}:${l.loop ? 1 : 0}:${l.trains.length < recommendedTrains(l) ? 1 : 0}:${Math.round(lineLengthKm(l) * 10)}`).join('|') + '|' + (G.selectedLine || '') + '|' + (isDraft ? 'd' : '') + '|' + G.lines.length;
  if ((force || lSig !== lineStructSig) && !sidebarPointerDown) {
    $('#line-list').innerHTML = lineListHTML();
    for(const card of $$('#line-list.many .line-card')){
      const l=lineById(card.dataset.line), names=l.stationIds.map(id=>G.city.stationMap[id].name);
      const span=document.createElement('span');
      span.className='route-ends';
      span.textContent=l.loop?names[0]+' ↻ '+names[Math.floor(names.length/2)]:names[0]+' — '+names.at(-1);
      card.querySelector('.line-name').after(span);
      const meta=card.querySelector('.line-meta');
      meta.textContent=meta.textContent.replace(' 列运行',' 列').replace(' km','km');
      card.title=names.join(' → ');
    }
    lineStructSig = lSig;
  }
  updateLineLoads();
  updateFirstLine();

  // 城市目标
  const gs = getGoalProgress();
  const gSig = gs.map(g => `${g.id}:${Math.round(g.cur)}:${g.done ? 1 : 0}`).join('|') + '|' + G.claimed.length + '|' + Math.min(1, G.history.length);
  if (force || gSig !== goalSig) {
    goalSig = gSig;
    $('#goal-progress').textContent = `${gs.filter(g => g.done).length} / ${gs.length}`;
    $('#goal-list').innerHTML = gs.map(g => {
      const val = g.type === 'riders' ? (G.history.length ? `${fmtWan(g.cur)} / ${fmtWan(g.target)}` : `待首日结算 / ${fmtWan(g.target)}`) : `${g.cur} / ${g.target}`;
      return `<div class="goal-row ${g.done ? 'done' : ''}">
        <span class="goal-check"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
        <div class="goal-main"><div class="goal-top"><span>${g.label}</span><b>${val}</b></div><div class="goal-bar"><i style="width:${Math.round(g.pct * 100)}%"></i></div></div>
      </div>`;
    }).join('');
    const m = nextMilestone();
    $('#milestone-hint').innerHTML = m
      ? `下一笔补贴 · 近3日日均客流达 <b>${fmtWan(m.riders)} 人次</b> → <b>+${m.cash} 万</b>`
      : '全部补贴已到账 · 继续冲击「金质地铁城市」';
  }

  // 城市脉动
  const cKey = G.hotCorridors.length ? G.hotCorridors.map(c => `${c.a}>${c.b}:${c.tag}`).join('|') : 'empty';
  if ((force || cKey !== corridorKey) && !sidebarPointerDown) {
    $('#corridor-list').innerHTML = corridorListHTML();
    corridorKey = cKey;
  }
  updateCorridorBars();
}

/* ============================ 右侧详情 ============================ */
function stationPanelHTML(st) {
  const ss = G.stationState[st.id];
  const lines = stationLines(st.id);
  const activeLines = lines.filter(l => l.active);
  const meta = TYPE_META[st.type];
  const isCustom = !!st.custom;
  const isPreset = !!st.preset;
  const rmConfirm = G.confirmRemoveStation === st.id;
  const level = ss.level;
  const inter = activeLines.length >= 2;
  const accent = lines.length ? lines[0].color : meta.color;
  const nextCost = level < 3 ? UPGRADE_COSTS[level - 1] : null;
  const canUp = nextCost != null && G.cash >= nextCost && lines.length > 0;
  const chips = lines.length
    ? lines.map(l => `<button type="button" class="line-chip" data-jump-line="${l.id}"><i style="background:${l.color}"></i>${l.no} 号线${l.active ? '' : ' · 停运'}</button>`).join('')
    : '<span style="font-size:11.5px;color:#8b9893;line-height:1.6">暂无线路经过，先为这里修一条线吧。</span>';
  const upBlock = level < 3
    ? `<button type="button" class="btn-panel gold" data-action="upgrade-station" ${canUp ? '' : 'disabled'}>升级为${STATION_LEVELS[level]} · ${fmtMoney(nextCost)}<small>${lines.length ? '进站客流 +28% · 候车容量 +22 · 商业 +0.8 万/日' : '先让线路经过本站，再升级'}</small></button>`
    : '<div class="panel-note"><b>已达最高等级「城市客厅」</b>：进站客流 +56%、候车容量 +44、站内商业 +1.6 万/日。</div>';
  const removeBlock = isCustom
    ? `<button type="button" class="btn-panel danger ${rmConfirm ? 'confirm' : ''}" data-action="remove-station" ${lines.length ? 'disabled' : ''}>${rmConfirm ? '再次点击，确认拆除车站' : '拆除车站 · 返还 ' + fmtMoney(Math.round((st.buildCost || 0) * 0.5))}<small>${lines.length ? '先拆除经过本站的线路，才可拆除车站' : '仅自建车站可拆 · 拆除后返还 50% 建站费'}</small></button>`
    : '';
  return `<div class="panel-accent" style="background:${accent}"></div>
    <div class="panel-head">
      <div><span class="eyebrow">${isCustom ? '自建站 · 潜力 ' + '★'.repeat(st.rating || 3) : (isPreset ? '既有站 · 潜力 ' + '★'.repeat(st.rating || 3) : 'STATION')} · ${st.district}</span><h3>${st.name}</h3></div>
      <button type="button" class="panel-close" data-action="close-panel" aria-label="关闭">×</button>
    </div>
    <div class="tag-row">
      <span class="type-chip" style="--c:${meta.color};--c-soft:${meta.color}1f">${meta.label}</span>
      <span class="level-chip">${STATION_LEVELS[level - 1]} <span class="level-pips">${[1, 2, 3].map(i => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span></span>
      ${isCustom ? `<span class="inter-chip self-chip">自建站 · ${fmtMoney(st.buildCost || 0)}</span>` : (isPreset ? '<span class="inter-chip preset-chip">既有站 · 免费接入</span>' : '')}
      ${inter ? `<span class="inter-chip">换乘站 · ${activeLines.length} 线交汇</span>` : ''}
    </div>
    <div class="metric-grid">
      <div><span>今日进站</span><strong data-live="stIn">0 人次</strong></div>
      <div><span>候车压力</span><strong data-live="stPressure">—</strong><div class="pressure-bar" data-live="stBar"><i style="width:0%"></i></div></div>
      <div><span>经过线路</span><strong>${lines.length ? lines.length + ' 条' : '尚未通车'}</strong></div>
      <div><span>站内商业</span><strong>${level > 1 ? '+' + ((level - 1) * 0.8).toFixed(1) + ' 万/日' : '—'}</strong></div>
    </div>
    <div class="panel-subhead"><span>停靠线路</span><em>${lines.length ? '点击查看线路' : '等待第一条线路'}</em></div>
    <div class="line-chips">${chips}</div>
    <div class="station-reach" data-catchment></div>
    <button class="pressure-link" id="station-pressure" hidden></button>
    ${developmentHTML(ss)}
    <p class="panel-desc">${st.desc}</p>
    <div class="panel-actions">
      ${upBlock}
      <button type="button" class="btn-panel outline" data-action="new-line-here">从本站新建线路<small>以「${st.name}」为起点开始选站</small></button>
      ${removeBlock}
    </div>
    ${!lines.length ? '<div class="panel-note"><b>小提示：</b>车站通车后才会产生进站客流。先把它接入线网，再考虑升级。</div>' : ''}
    ${nextCost != null && !canUp && lines.length ? `<div class="panel-note">升级还差 <b>${fmtMoney(nextCost - G.cash)}</b>，可以先提高客流与票务收入。</div>` : ''}`;
}
function linePanelHTML(line) {
  const seq = lineSeq(line);
  const len = lineLengthKm(line);
  const rec = recommendedTrains(line);
  const confirm = G.confirmDemolishLine === line.id;
  const refund = Math.round(((line.costPaid || 0) + (line.extraSpent || 0)) * 0.35);
  const cInfo = closingInfoForLine(line);
  const canClose = !!cInfo && G.cash >= cInfo.cost;
  const firstName = G.city.stationMap[seq[0]].name, lastName = G.city.stationMap[seq[seq.length - 1]].name;
  const cars = line.cars === 8 ? 8 : 6, is8 = cars === 8, canExpand = !is8 && G.cash >= EXPAND_COST;
  const capNow = trainCapForLine(line), cap8 = Math.round(TRAIN_CAP * 1.25);
  return `<div class="panel-accent" style="background:${line.color}"></div>
    <div class="panel-head">
      <div><span class="eyebrow">LINE ${line.no} · ${line.building ? '建设中' : line.active ? '运营中' : '临时停运'}</span><h3>${line.no} 号线</h3></div>
      <button type="button" class="panel-close" data-action="close-panel" aria-label="关闭">×</button>
    </div>
    <div class="tag-row">
      <span class="type-chip" style="--c:${line.color};--c-soft:${line.color}1f">${seq.length} 座车站</span>
      <span class="level-chip">${len.toFixed(1)} km</span>
      <span class="level-chip">${cars} 节编组</span>
      ${line.loop ? '<span class="inter-chip loop-chip">环线</span>' : ''}
      <span class="inter-chip">${line.building ? `工期剩 ${line.buildLeft} 天` : line.active ? '正常运营' : '已停运'}</span>
      ${line.blueprint ? `<span class="inter-chip blue-chip">现实蓝图 · ${line.blueprint} 号线</span>` : ''}
      ${line.forecast ? `<span class="inter-chip fore-chip">可研 ${line.forecast.grade} 级 · 补贴 ${fmtMoney(line.forecast.subsidy)}</span>` : ''}
      ${!line.building && line.openCount && line.openCount < line.stationIds.length ? `<span class="inter-chip phase-chip">首通段 ${line.openCount}/${line.stationIds.length} 站</span>` : ''}
    </div>
    <div class="metric-grid line-vitals">
      <div><span>今日客流</span><strong data-live="lnRiders">0 人次</strong></div>
      <div><span>当前满载率</span><strong data-live="lnLoad">0%</strong><div class="pressure-bar" data-live="lnBar"><i style="width:0%"></i></div></div>
      <div><span>列车数</span><strong>${line.trains.length} 列</strong></div>
      <div><span>建议运力</span><strong>${rec} 列</strong></div>
    </div>
    <div class="ink-row">${quickInks(line.color)}<details class="line-tools"><summary>全部颜色 · 编号</summary><div class="panel-ident">${identHTML(line.no,line.color)}</div></details></div>
    <div class="panel-subhead"><span>${line.active?"本线候车 / 占站容":"停靠站序"}${line.loop?" ↺":""}</span><button type="button" data-queue hidden></button></div>
    <div class="platforms">${seq.map(id=>`<div data-platform="${id}"><button type="button" data-watch-stop="${id}" ${line.active?"":"disabled"}>${G.city.stationMap[id].name}</button><meter ${line.active?"":"hidden"} min="0" max="100" high="80" optimum="0"></meter><b></b></div>`).join('')}</div>
    ${line.active?watchPanel():""}
    ${scheduleHTML(line)}
    ${line.forecast || (!line.building && line.openCount && line.openCount < line.stationIds.length) ? `<div class="panel-phase"><span class="panel-subhead"><span>工程进度</span><em>经典成都</em></span>
      ${line.forecast ? `<p>可研评审 <b>${line.forecast.grade} 级</b> · 预测日均 ${fmtWan(line.forecast.daily)} 人次 · 通车补贴 ${fmtMoney(line.forecast.subsidy)}${line.forecastPaid ? '（已到账）' : ''}</p>` : ''}
      ${!line.building && line.openCount && line.openCount < line.stationIds.length ? `<p>首通段运营中：<b>${line.openCount}/${line.stationIds.length} 站</b> · 预计 <b>${line.phaseLeft}</b> 天后全线贯通；未开通区间在地图上以虚线显示。</p>` : ''}
    </div>` : ''}
    <div class="panel-actions">
      ${!line.building && line.openCount && line.openCount < line.stationIds.length ? `<button type="button" class="btn-panel gold" data-action="open-full-line" ${G.cash >= phaseOpenCost(line) ? '' : 'disabled'}>全线贯通 · ${fmtMoney(phaseOpenCost(line))}<small>${G.cash >= phaseOpenCost(line) ? `立即开通剩余 ${line.stationIds.length - line.openCount} 站，省下 ${line.phaseLeft} 天联调` : `资金不足，还差 ${fmtMoney(phaseOpenCost(line) - G.cash)}`}</small></button>` : ''}
      ${line.building ? `<button type="button" class="btn-panel gold" data-action="rush-line" ${G.cash >= rushCostFor(line) ? '' : 'disabled'}>赶工通车 · ${fmtMoney(rushCostFor(line))}<small>${G.cash >= rushCostFor(line) ? `立即完成剩余 ${line.buildLeft} 天工期并上线首列车` : `资金不足，还差 ${fmtMoney(rushCostFor(line) - G.cash)}`}</small></button>` : ''}
      <button type="button" class="btn-panel outline expand-btn" data-action="expand-line" ${(is8 || !canExpand) ? 'disabled' : ''}>${is8 ? '已扩编 · 8 节编组' : '列车扩编 · 6 节 → 8 节 · ' + fmtMoney(EXPAND_COST)}<small>${is8 ? `全线定员 ${capNow} 人/列 · 新购列车同为 8 节` : (canExpand ? `全线定员 ${capNow} → ${cap8} 人/列（+25%）· 现有与后续列车同步生效` : `资金不足，还差 ${fmtMoney(EXPAND_COST - G.cash)} · 扩编后定员 ${capNow} → ${cap8} 人/列`)}</small></button>
      ${line.loop
        ? `<div class="loop-seal">环形运营<small>${line.trains.length >= 2 ? '双向已启用 · 顺 / 逆时针绕环 · 无端点可延伸' : '当前仅顺时针发车 · 再购 1 列开启双向'}</small></div>`
        : `<div class="extend-row">
            <button type="button" class="btn-panel outline ext-btn" data-action="extend-line" data-end="head">从起点延伸<small>「${firstName}」外侧</small></button>
            <button type="button" class="btn-panel outline ext-btn" data-action="extend-line" data-end="tail">从终点延伸<small>「${lastName}」外侧</small></button>
          </div>
          <button type="button" class="btn-panel outline close-loop-btn" data-action="close-loop" ${canClose ? '' : 'disabled'}>${cInfo ? `闭合成环 · ${fmtMoney(cInfo.cost)}` : '闭合成环'}<small>${cInfo ? `把「${lastName}」接回「${firstName}」· 只计闭合区间 ${cInfo.km.toFixed(1)} km${canClose ? '' : ' · 资金不足'}` : '至少需要 3 座车站才能成环，可先延伸一站'}</small></button>`}
      <button type="button" class="btn-panel outline" data-action="toggle-line">${line.active ? '临时停运' : '恢复运营'}<small>${line.active ? '停运后乘客将重新规划路径，列车保留' : '恢复后立即重新接入线网'}</small></button>
      <button type="button" class="btn-panel danger ${confirm ? 'confirm' : ''}" data-action="demolish-line">${confirm ? '再次点击，确认拆除线路' : '拆除线路 · 返还 ' + fmtMoney(refund)}<small>${confirm ? '拆除后不可恢复，请确认' : '保留约 35% 已投入资产，可重新规划'}</small></button>
    </div>
    <div class="panel-note"><b>运营提示：</b>${line.loop ? '环线没有起终点，列车不会折返，会按顺时针 / 逆时针绕环运行；第 1 列顺时针上线，增购列车会交替加入逆时针方向，至少 2 列即可双向发车。' : '已通车的线路可「从起点/终点延伸」继续加站，3 站以上还可「闭合成环」；原有站点与列车保留，线路变长后请留意「建议运力」。'}满载率超过 85% 时站台会开始漏客，候车积压会拉低满意度。</div>`;
}
function updatePanelLive() {
  const panel = $('#detail-panel');
  if (!G || !panel || panel.classList.contains('hidden')) return;
  const setLive = (name, text) => { const el = panel.querySelector(`[data-live="${name}"]`); if (el) el.textContent = text; };
  if (G.selectedStation) {
    const st = G.city.stationMap[G.selectedStation];
    if (!st) return;
    const ss = G.stationState[st.id];
    $('[data-catchment]').textContent=catchmentText(st.id);
    setLive('stIn', `${fmtWan(ss.todayIn * RIDERS_PER_TRIP)} 人次`);
    const cap = waitCap(ss.level), n = ss.waiting.length, ratio = n / cap;
    let lab = '畅通', cls = '';
    if (n > 0 && ratio < 0.55) { lab = '舒适'; }
    else if (ratio >= 0.55 && ratio < 0.95) { lab = '偏挤'; cls = 'mid'; }
    else if (ratio >= 0.95) { lab = '拥挤'; cls = 'hot'; }
    const pct = Math.min(999, Math.round(ratio * 100));
    setLive('stPressure', n > 0 ? `${lab} ${pct}%` : lab);
    const bar = panel.querySelector('[data-live="stBar"]');
    if (bar) { bar.className = 'pressure-bar ' + cls; bar.firstElementChild.style.width = clamp(pct, n > 0 ? 8 : 0, 100) + '%'; }
  } else if (G.selectedLine) {
    const line = lineById(G.selectedLine);
    if (!line) return;
    setLive('lnRiders', `${fmtWan((line.todayRiders || 0) * RIDERS_PER_TRIP)} 人次`);
    const load = clamp(lineLoad(line), 0, 1), pct = Math.round(load * 100);
    setLive('lnLoad', line.active ? pct + '%' : '已停运');
    const bar = panel.querySelector('[data-live="lnBar"]');
    if (bar) {
      bar.className = 'pressure-bar ' + (pct >= 85 ? 'hot' : pct >= 66 ? 'mid' : '');
      bar.firstElementChild.style.width = (line.active ? clamp(pct, 0, 100) : 0) + '%';
    }
  }
}
function renderDetail(force) {
  if (!G) return;
  const panel = $('#detail-panel');
  if (!panel) return;
  const st = G.selectedStation ? G.city.stationMap[G.selectedStation] : null;
  const line = G.selectedLine ? lineById(G.selectedLine) : null;
  if (!st && !line) {
    panel.classList.add('hidden');
    panel.innerHTML = '';
    panelSig = ''; panelMode = '';
    document.body.classList.remove('panel-open');
    return;
  }
  let html, sig, mode;
  if (st) {
    mode = 'station';
    html = stationPanelHTML(st);
    const ss = G.stationState[st.id];
    const cost = ss.level < 3 ? UPGRADE_COSTS[ss.level - 1] : null;
    const hasLine = G.lines.some(l => l.stationIds.includes(st.id));
    const canUp = cost != null && G.cash >= cost && hasLine;
    const lsig = G.lines.filter(l => l.stationIds.includes(st.id)).map(l => l.id + (l.active ? 'a' : 'p')).join(',');
    sig = ['st', st.id, ss.level, lsig, canUp ? 1 : 0, G.confirmRemoveStation === st.id ? 1 : 0, st.custom ? 1 : 0, currentTutStep()].join('|');
  } else {
    mode = 'line';
    html = linePanelHTML(line);
    const canBuy = line.active && line.trains.length < MAX_TRAINS && G.cash >= TRAIN_COST;
    const ciSig = closingInfoForLine(line);
    const canClose = !line.loop && !!ciSig && G.cash >= ciSig.cost;
    const canExpand = line.cars !== 8 && G.cash >= EXPAND_COST;
    sig = ['ln', line.id,line.buildLeft,line.phaseLeft,line.openCount, line.active ? 1 : 0, line.loop ? 1 : 0, line.cars === 8 ? 8 : 6, canExpand ? 1 : 0, line.trains.length, line.stationIds.length, Math.round(lineLengthKm(line) * 10), canBuy ? 1 : 0, canClose ? 1 : 0, G.confirmDemolishLine === line.id ? 1 : 0, currentTutStep()].join('|');
  }
  if (force || sig !== panelSig || mode !== panelMode) {
    const keep=panelSig.split('|')[1]===line?.id && mode==='line' && panelMode==='line'
      ? [...panel.querySelectorAll('details')].map(d=>d.open):[];
    const same=panelSig.split('|')[1]===sig.split('|')[1]&&panelMode===mode;
    const scroll=same?panel.querySelector('.platforms')?.scrollTop:0;
    if(!same)panel.scrollTop=0;
    panel.innerHTML = html;
    if(scroll&&panel.querySelector('.platforms'))panel.querySelector('.platforms').scrollTop=scroll;
    panel.querySelectorAll('details').forEach((d,i)=>d.open=!!keep[i]);
    panelSig = sig;
    panelMode = mode;
  }
  panel.classList.remove('hidden');
  document.body.classList.add('panel-open');
  updatePanelLive();
  liveOps();
}

/* 线路编号与颜色控件（工具条与线路详情共用） */
function quickInks(color){
  const colors=LINE_PALETTE.slice(0,8);
  if(!colors.includes(color))colors[7]=color;
  return `<div class="quick-inks"><strong>改色</strong>${colors.map(c=>`<button type="button" style="--ink:${c}" aria-label="改为 ${c}" aria-pressed="${c===color}" data-line-color="${c}"></button>`).join('')}</div>`;
}
function identHTML(no, color) {
  const sw = LINE_PALETTE.map(c => `<button type="button" aria-label="线路颜色 ${c}" data-line-color="${c}" class="${c.toLowerCase() === String(color).toLowerCase() ? 'on' : ''}" style="background:${c}" title="线路颜色"></button>`).join('');
  // 常用编号一键选择：已占用的编号置灰，避免选完再被拒绝
  const quick = (G && G.cityId !== 'yunqi' ? [1,2,3,4,5,6,7,8,9,10,17,18,19] : [1,2,3,4,5,6,7,8,9,10])
    .map(n => `<button type="button" data-ident-set="${n}" class="${n === no ? 'on' : ''} ${lineNoTaken(n, G && G.selectedLine) ? 'taken' : ''}" title="选 ${n} 号线">${n}</button>`).join('');
  return `<span class="ident-label">编号</span><span class="ident-no"><button type="button" data-ident="dec" title="上一编号">−</button><input class="ident-input" type="number" min="1" step="1" value="${no}" data-ident-input aria-label="线路编号" title="直接输入 正整数，回车生效"><button type="button" data-ident="inc" title="下一编号">＋</button></span><span class="ident-quick">${quick}</span><span class="ident-label">颜色</span><span class="ident-colors">${sw}</span>`;
}

/* ============================ 修建工具条 ============================ */
function updateDock() {
  syncStopPicker();
  if (!G) return;
  const dock = $('#build-dock'), hint = $('#map-hint'), cancelBtn = $('#dock-cancel');
  const mode = G.ext ? 'ext' : (G.draft ? 'draft' : ((G.planSite || G.site) ? 'site' : null));
  $('#dock-options').hidden=mode!=='draft';
  const inks=$('#dock-inks');
  inks.hidden=mode!=='draft';
  if(mode==='draft'&&inks.dataset.ink!==G.draft.color){
    inks.innerHTML=quickInks(G.draft.color);inks.dataset.ink=G.draft.color;
  }
  if (!mode) {
    $('#dock-options').open=false;
    dock.classList.add('hidden');
    hint.classList.remove('hidden');
    hint.textContent = G.city.selfBuild
      ? '拖动平移 · 滚轮缩放 · 点击左侧「选址建站」在彩色功能区选点'
      : '拖动平移 · 滚轮缩放 · 点击车站或线路查看详情';
    return;
  }
  dock.classList.remove('hidden');
  hint.classList.add('hidden');
  const city = G.city, undo = $('#dock-undo'), finish = $('#dock-finish');
  const costEl = $('#dock-cost'), noteEl = $('#dock-cost-note'), segEl = $('#dock-seg');
  dock.classList.toggle('slim', mode === 'site');
  const identBox = $('#dock-ident'), bpBox = $('#dock-blueprints');
  if (identBox && mode !== 'draft') identBox.classList.add('hidden');
  if (bpBox) bpBox.classList.toggle('hidden', mode !== 'draft' || G.cityId === 'yunqi');

  if (mode === 'site') {
    const info = G.site ? plannerSiteInfo(G.site.x, G.site.y) : null;
    if (info) G.site.info = info;
    const meta = info ? info.meta : null;
    $('#dock-dot').style.background = info ? (info.zone ? meta.color : '#9c8a5a') : '#e9ae45';
    $('#dock-title').textContent = info ? `选址建站 · 第 2 步：确认「${info.name}」站` : '选址建站 · 第 1 步：点击地图选位置';
    $('#dock-hint').textContent = info ? '点标记旁的「确认建站」或按 Enter · 右键换位置' : '彩色功能区里任意位置都能建 · 城郊也能建，但客流低';
    costEl.textContent = info ? fmtMoney(info.cost) : '—';
    const over = !!info && G.cash < info.cost;
    noteEl.classList.toggle('over', over);
    if (!info) noteEl.textContent = '点击功能区后计算造价';
    else if (over) noteEl.textContent = `资金不足 · 还差 ${fmtMoney(info.cost - G.cash)}`;
    else noteEl.textContent = `位于${info.zoneName} · 建站与土地费`;
    if (!info) {
      segEl.innerHTML = '在彩色功能区里选择点位<span class="seg-next">类型、客流基数与土地造价由所在功能区决定 · 放大地图可见更多地名与功能区</span>';
    } else {
      const profile = PLANNER_TYPE_PROFILE[info.type] || '';
      const stars = info.rating ? ` · 潜力 ${'★'.repeat(info.rating)}${'☆'.repeat(5 - info.rating)}` : '';
      const sub = info.inZone
        ? `属于「${info.zoneName}」${info.zone.tier === 1 ? '核心区' : '片区'}${info.placeBonus ? ' · 近地名 +' + info.placeBonus + ' 客流' : ''} · ${profile}`
        : '位于功能区之外：只能作为城郊站，日客流基数较低';
      segEl.innerHTML = `<b>${info.name} · ${meta.label} · 日客流基数 ${info.demand}${stars}</b><span class="seg-next">${sub}</span>`;
    }
    undo.disabled = !info;
    cancelBtn.textContent = '退出选址';
    finish.disabled = !info || !info.valid || over;
    $('#dock-finish-label').textContent = '确认建站';
    return;
  }

  if (mode === 'ext') {
    const line = lineById(G.ext.lineId);
    if (!line) { G.ext = null; return; }
    const ext = G.ext, ids = ext.ids, seq = line.stationIds;
    const anchorId = ext.end === 'head' ? seq[0] : seq[seq.length - 1];
    const anchor = city.stationMap[anchorId];
    const endLabel = ext.end === 'head' ? '起点' : '终点';
    $('#dock-dot').style.background = line.color;
    $('#dock-title').textContent = ids.length
      ? `延伸 ${line.no} 号线 · 第 2 步：Enter 确认（已加 ${ids.length} 站）`
      : `延伸 ${line.no} 号线 · 第 1 步：点击「${anchor.name}」${endLabel}外侧的车站`;
    $('#dock-hint').textContent = `从${endLabel}向外逐站延伸 · 不含新列车 · 原有站序与列车保留`;
    const info = extensionCostFor(line, ext.end, ids);
    const over = ids.length > 0 && info.total > G.cash + 1e-6;
    costEl.textContent = ids.length ? fmtMoney(info.total) : '—';
    noteEl.classList.toggle('over', over);
    if (!ids.length) noteEl.textContent = '点击车站后计算延伸造价';
    else if (over) noteEl.textContent = `资金不足 · 还差 ${fmtMoney(info.total - G.cash)}`;
    else noteEl.textContent = G.city.selfBuild ? '只计新区间 · 不含新列车' : '只计新站与新区间 · 不含新列车';
    if (!ids.length) {
      segEl.innerHTML = `从「${anchor.name}」向外延伸<span class="seg-next">点击第一座新车站开始 · 原有站点与列车保留</span>`;
    } else {
      const names = ids.map(id => city.stationMap[id].name);
      const shown = names.length > 4 ? names.slice(0, 4).join(' → ') + ` → … 共 ${names.length} 站` : names.join(' → ');
      let nextLine = `继续点击车站延伸，按 Enter 完成<span class="seg-next">完成延伸后可在「${line.no} 号线」详情里补购列车</span>`;
      if (ext.hover) {
        const last = extTargetAnchorId(line, ext);
        const si = segmentInfo(last, ext.hover, G.cityId);
        const tags = si.tags.length ? si.tags.map(t => `<span class="seg-tag">${t} ×${si.mult.toFixed(2)}</span>`).join('') : '<span class="seg-tag">平地 ×1.00</span>';
        nextLine = `点击「${city.stationMap[ext.hover].name}」接入 · ${si.km.toFixed(1)} km · +${fmtMoney(si.cost)} ${tags}`;
      }
      segEl.innerHTML = `<b>${anchor.name} → ${shown}</b><span class="seg-next">${nextLine}</span>`;
    }
    undo.disabled = ids.length === 0;
    cancelBtn.textContent = '取消延伸';
    finish.disabled = ids.length < 1 || over;
    $('#dock-finish-label').textContent = '确认延伸';
    return;
  }

  // 新建线路草稿（3 站起可再次点击起点闭合成环线）
  cancelBtn.textContent = '取消';
  const ids = G.draft.ids, isLoop = !!G.draft.loop;
  const color = G.draft.color || lineColorForNo(G.draft.no || G.nextLineNo, G.cityId);
  $('#dock-dot').style.background = color;
  const identEl = $('#dock-ident');
  if(identEl){
    identEl.classList.remove('hidden');
    const key=G.draft.no+'|'+color+'|'+G.cityId+'|'+G.lines.map(l=>l.no).join(',');
    if(identEl.dataset.key!==key){identEl.dataset.key=key;identEl.innerHTML=identHTML(G.draft.no||G.nextLineNo,color)}
  }
  if (bpBox) {
    bpBox.innerHTML = '<button type="button" data-blueprint="2">地理线网 · 选择线路与区段</button>' +
      (draftBlueprint()?'<span class="bp-note">经典成都 · 蓝图批复生效</span>':'');
  }
  const forecast = G.cityId === 'chengdu' && ids.length >= 2 ? lineForecast(ids, G.cityId, draftBlueprint()) : null;
  $('#dock-hint').textContent = (isLoop ? '第 1 列顺时针绕环 · 再购 1 列开启双向发车' : '依次点击车站铺设线路 · 跨江 / 穿湖 / 穿山造价更高')
    + (forecast ? ` · 可研 ${forecast.grade} 级：预测 ${fmtWan(forecast.daily)} 人次/日，通车补贴 ${fmtMoney(forecast.subsidy)}` : '');
  const bpNow = draftBlueprint();
  const rawInfo = lineCostFor(ids, G.cityId, isLoop);
  const info = { ...rawInfo, total: rawInfo.total * (bpNow ? 0.90 : 1) };
  const over = ids.length > 0 && info.total > G.cash + 1e-6;
  costEl.textContent = ids.length ? fmtMoney(info.total) : '—';
  noteEl.classList.toggle('over', over);
  if (!ids.length) noteEl.textContent = '点击车站后计算造价';
  else if (over) noteEl.textContent = `资金不足 · 还差 ${fmtMoney(info.total - G.cash)}`;
  else if (G.city.selfBuild) noteEl.textContent = isLoop ? `含首列车 ${fmtMoney(TRAIN_COST)} · 自建站不收接入费` : `含首列车 ${fmtMoney(TRAIN_COST)} · 自建站不再收接入费`;
  else noteEl.textContent = isLoop ? `含首列车 ${fmtMoney(TRAIN_COST)} · 闭合段只计区间造价，不再收站费` : `含首列车 ${fmtMoney(TRAIN_COST)} 与车站接入费`;
  if (bpNow && ids.length) noteEl.textContent += ' · 批复优惠 -10%';
  const classic=G.cityId==='chengdu';
  if(ids.length){
    const extra=info.segs.reduce((sum,s)=>sum+Math.round(s.km*COST_PER_KM*s.mult)-Math.round(s.km*COST_PER_KM),0)*(bpNow ? .90 : 1);
    const tags=[...new Set(info.segs.flatMap(s=>s.tags))].join('、');
    noteEl.title=noteEl.textContent;
    if(!over)noteEl.textContent='余 ¥'+Math.round(G.cash-info.total).toLocaleString('zh-CN')+' 万'+(bpNow?' · 已减 10%':'');
    if(extra>0)noteEl.textContent+=' · '+tags+' +'+fmtMoney(extra);
  }
  const action=classic?'开工':'通车';
  $('#dock-title').textContent=G.draft.no+' 号线 · '+ids.length+' 站 · '+info.km.toFixed(1)+' km'+(isLoop?' · 环线':'')+(ids.length>=2&&classic?' · 工期 '+Math.max(1,Math.round(buildDaysFor(info.km)*(bpNow ? .75 : 1)))+' 天':'');
  $('.btn-new-text',$('#btn-new-line')).textContent=ids.length>=2?'确认'+action:'正在选站…';

  segEl.title='';
  if (!ids.length) {
    segEl.innerHTML = '点击任意车站作为起点<span class="seg-next">跨江 ×1.55 · 穿湖 ×1.70 · 穿山 +0.55 · 3 站起可点回起点成环</span>';
  } else {
    const names = ids.map(id => city.stationMap[id].name);
    segEl.title=names.join(' → ');
    const base = names.length > 4 ? names.slice(0,2).join(' → ')+' → … → '+names.at(-1) : names.join(' → ');
    const shown = isLoop ? `${base} → ${names[0]}（闭合）` : base;
    let nextLine;
    if (isLoop) {
      nextLine = '环线已闭合：按 Enter 或点「通车（环线）」完成<span class="seg-next">第 1 列顺时针绕环 · 再购 1 列即开启逆时针双向发车</span>';
    } else if (G.draft.hover) {
      const isClose = ids.length >= 3 && G.draft.hover === ids[0];
      const last = ids[ids.length - 1];
      const si = segmentInfo(last, G.draft.hover, G.cityId);
      const addCost = isClose ? closingSegmentCost(si) : si.cost;
      const tags = si.tags.length ? si.tags.map(t => `<span class="seg-tag">${t} ×${si.mult.toFixed(2)}</span>`).join('') : '<span class="seg-tag">平地 ×1.00</span>';
      nextLine = isClose
        ? `点击起点「${city.stationMap[G.draft.hover].name}」闭合成环 · ${si.km.toFixed(1)} km · +${fmtMoney(addCost)} ${tags}<span class="seg-next">闭合段只计区间造价，不再重复收站费</span>`
        : `点击「${city.stationMap[G.draft.hover].name}」接入 · ${si.km.toFixed(1)} km · +${fmtMoney(addCost)} ${tags}`;
    } else {
      nextLine = '继续点击车站延伸，或回到起点闭合成环<span class="seg-next">跨江 ×1.55 · 穿湖 ×1.70 · 穿山 +0.55 · 3 站起可成环</span>';
    }
    segEl.innerHTML = `<b>${shown}</b><span class="seg-next">${nextLine}</span>`;
  }
  undo.disabled = ids.length === 0;
  finish.disabled = ids.length < 2 || over;
  $('#dock-finish-label').textContent = over?'资金不足':ids.length>=2?'确认'+action:'再选 '+(2-ids.length)+' 站';

}

/* ============================ 上手引导 ============================ */
function updateTutorialUI() {
  const el = $('#tutorial');
  if (!el) return;
  if (!G || G.tutorialDone) { el.classList.add('hidden'); return; }
  const cur = currentTutStep();
  if (cur < 0) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  $('#tut-num').textContent = `${cur + 1}/${TUT_STEPS.length}`;
  $('#tut-text').textContent = tutStepsFor(G.city)[cur];
  $('#tut-dots').innerHTML = TUT_STEPS.map((_, i) => `<i class="${G.tutSteps[i] ? 'done' : i === cur ? 'now' : ''}"></i>`).join('');
}
function skipTutorial() {
  if (!G) return;
  G.tutorialDone = true;
  G.tutSteps = [true, true, true, true];
  markTutorialSeen();
  saveGame();
  updateTutorialUI();
  renderDetail(true);
  toast('已跳过上手引导', '需要时随时点右上角「?」查看玩法手册。', 'info', 3000);
}

/* ============================ 城市铭牌 ============================ */
function updatePlaque() {
  if (!G) return;
  const c = G.city;
  $('#plaque-name').textContent = c.fullName;
  $('#plaque-sub').textContent = G.cityId === 'blank' ? 'CHENGDU · OPEN CITY' : c.selfBuild ? 'YUNQI · METRO RAIL PLAN' : c.english + ' RAIL PLAN';
  const seal = $('#plaque-seal');
  seal.textContent = G.cityId === 'yunqi' ? '栖' : '蓉';
  seal.style.background = c.accent;
}

/* ============================ 游戏载入 ============================ */
function loadGame(cityId) {
  $('#route-search').value='';
  $('#route-order').value='number';
  const saved = loadSave(cityId);
  SEG_CACHE[cityId] = new Map();
  G = freshGame(cityId);
  if (saved) applySavedGame(saved);
  initOps(saved);
  resetAtlasBar();
  initCommissions(saved);
  rebuildRoutes(true);
  restoreTraffic(saved?.ops?.traffic);
  G.selectedLine = null; G.selectedStation = null; G.confirmDemolishLine = null; G.confirmRemoveStation = null; G.highlightPair = null; G.draft = null; G.ext = null;
  G.planSite = false; G.site = null; G.zoneFocus = null;
  lineStructSig = ''; corridorKey = ''; goalSig = ''; panelSig = ''; panelMode = ''; zoneLegendSig = '';
  hover.type = null; hover.id = null;
  if (!canvasEl) canvasEl = document.getElementById('game-canvas');
  updatePlaque();
  resizeCanvas();
  fitCamera(true);
  checkTutorial();
  syncUI(true);
  return { saved, hadSave: !!saved };
}
function syncUI(force) {
  updateTopbar();
  renderSidebar(force);
  renderDetail(force);
  updateDock();
  updateTutorialUI();
}
function updateZoomChip() {
  const read=$('#zoom-read'),percent=Math.round(cam.zoom*100)+'%';
  if(read.textContent!==percent)read.textContent=percent;
  const chip = $('#zoom-chip');
  if (!chip) return;
  if (!G || !G.city.selfBuild) { chip.classList.add('hidden'); return; }
  chip.classList.remove('hidden');
  const z = cam.zoom;
  const txt = z < 0.52 ? '片区总览 · 滚轮放大看地名' : z < 0.9 ? '功能区与地名 · 继续放大看街区' : '街区详图 · 选址时显示地名';
  if (chip.textContent !== txt) chip.textContent = txt;
}
function tickUI() {
  if (!G) return;
  updateTopbar();
  updateZoomChip();
  if (G.confirmRemoveStation && performance.now() > G.confirmRemoveUntil) {
    G.confirmRemoveStation = null;
    renderDetail(true);
  }
  if (G.confirmDemolishLine && performance.now() > G.confirmUntil) {
    G.confirmDemolishLine = null;
    renderDetail(true);
  }
  renderSidebar(false);
  renderDetail(false);
  updateDock();
  updateTutorialUI();
}

/* ============================ 建站确认浮卡 / 悬停速览 ============================ */
let siteCardSig = '';
function updateSiteCard() {
  const el = $('#site-card');
  if (!el) return;
  const show = !!(G && G.planSite && G.site && !overlayOpen());
  if (!show) {
    if (!el.classList.contains('hidden')) { el.classList.add('hidden'); siteCardSig = ''; }
    return;
  }
  const info = plannerSiteInfo(G.site.x, G.site.y);
  G.site.info = info;
  const over = G.cash < info.cost;
  // 浮卡紧跟标记：默认放在右下方，越界时换到左侧 / 上方
  const stage={width:view.w,height:view.h};
  const p = worldToScreen(G.site.x, G.site.y);
  const sx=p.x,sy=p.y;
  el.classList.remove('hidden');
  const W = el.offsetWidth || 244, H = el.offsetHeight || 132;
  let x = sx + 28, y = sy + 20;
  if (x + W > stage.width - 12) x = sx - 28 - W;
  if (y + H > stage.height - 16) y = sy - 20 - H;
  x = clamp(x, 8, Math.max(8, stage.width - W - 8));
  y = clamp(y, 8, Math.max(8, stage.height - H - 8));
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  const sig = `${info.x}|${info.y}|${info.name}|${info.zoneName}|${info.demand}|${info.cost}|${info.rating}|${info.valid}|${over}|${Math.round(G.cash)}`;
  if (sig === siteCardSig) return;
  siteCardSig = sig;
  const okColor = info.valid && !over ? (info.zone ? info.meta.color : '#8b7a46') : '#c24b32';
  $('#site-card-dot').style.background = okColor;
  $('#site-card-name').textContent = `${info.name}站`;
  $('#site-card-stars').textContent = '★'.repeat(info.rating) + '☆'.repeat(5 - info.rating);
  $('#site-card-meta').innerHTML = `${info.zoneName} · <b>${info.meta.label}</b><br>日客流基数 <b>${info.demand}</b>${info.placeBonus ? '（近地名 +' + info.placeBonus + '）' : ''} · 建站 <b>${fmtMoney(info.cost)}</b>${previewCatchment(info.x,info.y)}`;
  const ok = $('#site-card-ok');
  ok.disabled = !info.valid || over;
  $('#site-card-ok-label').textContent = over ? '资金不足' : `确认建站 · ${fmtMoney(info.cost)}`;
  const note = $('#site-card-note');
  note.classList.toggle('warn', !info.valid || over);
  note.textContent = !info.valid ? (info.reason || '这里不能建站')
    : over ? `还差 ${fmtMoney(info.cost - G.cash)}，可以先通车回笼资金`
    : '也可以按 Enter 确认 · 右键或 Esc 换位置';
}

let hoverTipSig = '';
function updateHoverTip() {
  const el = $('#hover-tip');
  if (!el) return;
  const show = !!(G && !overlayOpen() && !drag.active && hover.type === 'station' && hover.id && !G.draft && !G.ext && !G.planSite);
  const s = show ? G.city.stationMap[hover.id] : null;
  if (!s) {
    if (!el.classList.contains('hidden')) { el.classList.add('hidden'); hoverTipSig = ''; }
    return;
  }
  const ss = G.stationState[s.id];
  const lines = stationLines(s.id).filter(l => l.active);
  const waiting = ss ? ss.waiting.length : 0;
  const sig = `${s.id}|${lines.length}|${waiting}|${ss ? ss.level : 1}`;
  if (sig !== hoverTipSig) {
    hoverTipSig = sig;
    const meta = TYPE_META[s.type];
    const dots = lines.map(l => `<i style="background:${l.color}"></i>${l.no}号线`).join(' ');
    el.innerHTML = `<b>${s.name}</b> · ${meta.label}${s.preset ? ' · 既有站' : (s.custom ? ' · 自建站' : '')}<br>${lines.length ? dots : '尚未接入线路'}<small>候车 ${waiting} 人 · 点击查看详情</small>`;
  }
  el.classList.remove('hidden');
  const stage={width:view.w,height:view.h};
  const p = worldToScreen(s.x, s.y);
  const sx=p.x,sy=p.y;
  const W = el.offsetWidth || 190, H = el.offsetHeight || 58;
  let x = sx + 16, y = sy - H - 14;
  if (x + W > stage.width - 8) x = sx - 16 - W;
  if (y < 8) y = sy + 18;
  el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

/* ============================ 选城弹窗 ============================ */
function renderCityCards() {
  const grid = $('#city-grid');
  if (!grid) return;
  const ids = ['chengdu', 'blank', 'yunqi'];
  grid.innerHTML = ids.map(id => {
    const c = CITY_DEFS[id];
    const isBlank = id === 'blank';
    const isFree = !!CITY_DEFS[id].selfBuild;
    const saved = loadSave(id);
    const has = !!saved;
    const districts = new Set(CITIES_DISTRICTS(id)).size;
    const seal = id === 'yunqi' ? '栖' : '蓉';
    const sub = id === 'chengdu' ? 'SICHUAN · CHINA' : isBlank ? '自由模式' : isFree ? '山海自由城' : 'ORIGINAL CITY';
    const place = id === 'chengdu' ? '公园城市' : isBlank ? '自由大城' : isFree ? '山海自由城' : '山水新城';
    const avg = saved ? (saved.avgRiders || 0) : 0;
    const lc = saved && saved.lines ? saved.lines.length : 0;
    const sc = saved && saved.stations ? saved.stations.length : 0;
    const stats = c.cardStats || [
      { num: c.stations.length, label: '座车站' },
      { num: districts, label: '个片区' },
      { num: '¥' + c.startCash.toLocaleString('en-US'), label: '起步资金 / 万' }
    ];
    let saveNote;
    if (!has) saveNote = '全新开局';
    else if (isBlank) saveNote = avg > 0 ? `共 <b>${sc}</b> 站 · <b>${lc}</b> 条线 · 日均 <b>${fmtWan(avg)}</b>` : `共 <b>${sc}</b> 站 · <b>${lc}</b> 条线`;
    else saveNote = avg > 0 ? `已开 <b>${lc}</b> 条线 · 日均 <b>${fmtWan(avg)}</b>` : `已开 <b>${lc}</b> 条线 · 运营中`;
    return `<article class="city-card ${isBlank ? 'new-mode' : ''}" data-city="${id}" style="--accent:${c.accent}">
      <div class="city-preview">
        <canvas id="preview-${id}"></canvas>
        <span class="preview-tag">${'参考线网 · '+SCHEMATICS[id].lines.length+' 线'}</span>
        ${isBlank ? '<span class="mode-ribbon">自由模式</span>' : ''}
        <span class="diff-tag">${c.difficulty} · ${isBlank ? '既有 + 自建' : isFree ? '既有 + 自建' : c.stations.length + ' 站'}</span>
      </div>
      <div class="city-body">
        <div class="city-title-row">
          <div><span class="eyebrow">${c.english} · ${sub}</span><h2>${c.name} <em>· ${place}</em></h2></div>
          <span class="city-seal">${seal}</span>
        </div>
        <p class="city-tagline">${['分期建设，打通东站与市中心。','在建设路和大学之间，选一座新站。','连接卧城与金融街，疏解通勤潮。'][ids.indexOf(id)]}</p>
        <p class="city-intro">${c.intro}</p>
        <ul class="feature-list">${c.features.map(f => `<li>${f}</li>`).join('')}</ul>
        <div class="city-stats">
          ${stats.map(st => `<div><b>${st.num}</b><span>${st.label}</span></div>`).join('')}
        </div>
        <div class="city-actions">
          <button type="button" class="btn-primary" data-start="${id}">${has ? `继续经营 · 第 ${saved.day} 天` : (isBlank ? '进入自由大城' : isFree ? '进入山海自由城' : '开始规划')}</button>
          ${has ? `<button type="button" class="btn-text" data-reset="${id}">重新开始</button>` : ''}
          <span class="save-note">${saveNote}</span>
        </div>
      </div>
    </article>`;
  }).join('');
  renderCityPreview($('#preview-chengdu'), 'chengdu');
  renderCityPreview($('#preview-blank'), 'blank');
  renderCityPreview($('#preview-yunqi'), 'yunqi');
  watchCityPreviews();
  $('#city-close').classList.toggle('hidden', !G);
}

/* 预览图跟随卡片尺寸重绘：窗口缩放 / 进入全屏时不再把旧位图拉伸变形 */
let previewObserver = null, previewRaf = 0;
function rerenderCityPreviews() {
  const modal = $('#city-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  ['chengdu', 'blank', 'yunqi'].forEach(id => renderCityPreview($('#preview-' + id), id));
}
function watchCityPreviews() {
  if (typeof ResizeObserver === 'undefined') return;
  if (!previewObserver) {
    previewObserver = new ResizeObserver(() => {
      if (previewRaf) return;
      previewRaf = requestAnimationFrame(() => { previewRaf = 0; rerenderCityPreviews(); });
    });
  }
  previewObserver.disconnect();
  document.querySelectorAll('.city-preview').forEach(el => previewObserver.observe(el));
}
function CITIES_DISTRICTS(id) {
  if (CITY_DEFS[id].selfBuild) return plannerDistrictsFor(id).map(d => d.name);
  return CITY_DEFS[id].stations.map(s => s.district);
}
function openCityModal() {
  if (G) saveGame();
  const modal = $('#city-modal');
  modal.classList.remove('hidden');
  renderCityCards();
}
function closeCityModal() {
  if (!G) return;
  $('#city-modal').classList.add('hidden');
  tickUI();
}
function startCity(cityId) {
  if (!CITY_DEFS[cityId]) return;
  $('#city-modal').classList.add('hidden');
  $('#help-modal').classList.add('hidden');
  $('#victory-modal').classList.add('hidden');
  clearConfetti();
  const tbox = $('#toasts'); if (tbox) tbox.innerHTML = '';
  const info = loadGame(cityId);
  // 进入任何城市都先暂停：看清城市与线网后再按 ▶ / 空格 / 数字键开始
  G.paused = true;
  G.speed = clamp(G.speed || 1, 1, 64);
  const sm = $('#speed-menu'); if (sm) sm.classList.add('hidden');
  fitCamera(true);
  if(cityId==='yunqi'){
    focusWorld(2510,2120,Math.min(1.2,freeRect().w/1020));
    Object.assign(cam,{zoom:cam.tzoom,x:cam.tx,y:cam.ty,anim:false});
  }
  if (info.hadSave) {
    toast(G.cityId === 'blank' ? '欢迎回到成都自由大城' : G.city.selfBuild ? '欢迎回到山海自由城' : `欢迎回到${G.city.name}`, `第 ${G.day} 天 · ${G.lines.length} 条线路${G.city.selfBuild ? ' · ' + G.city.stations.length + ' 座车站（自建 ' + G.city.stations.filter(s => s.custom).length + '）' : ''} · 近3日日均 ${fmtWan(G.avgRiders)} 人次。`, 'info', 3800);
  } else if (G.tutorialDone) {
    if (G.cityId === 'blank') toast('成都 · 自由大城', `2400×1500 的大成都已就绪：${G.city.stations.length} 座既有站已亮灯，66 片功能区等你亲手加站。先点「新建线路」把既有站连成第一条线吧。`, 'gold', 6200);
    else if (G.city.selfBuild) toast('山海云栖 · 既有站 + 自建站', `5000×5000 的山海国土已就绪：${G.city.stations.length} 座既有站从雪域亮到东海，87 片功能区、12 座机场等你亲手加站。先点「新建线路」把既有站连成第一条线吧。`, 'gold', 6200);
    else toast(`欢迎来到${G.city.name}`, '从左侧「新建线路」开始，先连起一条能赚钱的线。', 'info', 3800);
  }
  tickUI();
}
function handleResetClick(btn, cityId) {
  if (btn.dataset.armed === '1') {
    deleteSave(cityId);
    if (G && G.cityId === cityId) {
      loadGame(cityId);
    }
    renderCityCards();
    return;
  }
  btn.dataset.armed = '1';
  btn.textContent = '再点一次确认';
  setTimeout(() => {
    if (btn.isConnected && btn.dataset.armed === '1') {
      btn.dataset.armed = '0';
      btn.textContent = '重新开始';
    }
  }, 3200);
}

/* ============================ 玩法手册 ============================ */
function openHelp() {
  $('#help-modal').classList.remove('hidden');
}
function closeHelp() {
  $('#help-modal').classList.add('hidden');
  if (G) tickUI();
}

/* ============================ 版本日志 ============================ */
function currentAppVersion() {
  return typeof APP_VERSION !== 'undefined' ? APP_VERSION : '0.1.9.12';
}
function syncVersionLabels() {
  const v = currentAppVersion();
  const setText = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
  setText('#version-label', v);
  setText('#onboard-version-label', v);
  setText('#changelog-current-label', v);
  const side = $('#btn-version-side');
  if (side) {
    side.textContent = v + ' 日志';
    side.title = `进度自动保存在本机 · 点击查看版本日志（当前 ${v}）`;
  }
  const top = $('#btn-version');
  if (top) top.title = `查看版本日志（当前 ${v}）`;
}
function renderChangelog(version) {
  const list = (typeof CHANGELOG !== 'undefined' && Array.isArray(CHANGELOG)) ? CHANGELOG : [];
  const nav = $('#version-nav'), detail = $('#version-detail');
  if (!nav || !detail) return;
  if (!list.length) {
    nav.innerHTML = '';
    detail.innerHTML = '<div class="vd-empty">暂无版本记录。</div>';
    return;
  }
  const appVer = currentAppVersion();
  const cur = version && list.some(v => v.version === version) ? version : (list.some(v => v.version === appVer) ? appVer : list[0].version);
  changelogVersion = cur;
  nav.innerHTML = list.map(v => {
    const isCur = v.version === cur;
    return `<button type="button" class="version-tab ${isCur ? 'active' : ''}" data-version="${v.version}" aria-pressed="${isCur ? 'true' : 'false'}">
      <span class="vt-dot"></span>
      <span class="vt-main"><b>${v.version}${v.version === appVer ? '<em>当前</em>' : ''}</b><small>${v.name}${v.date ? ' · ' + v.date : ''}</small></span>
    </button>`;
  }).join('');
  const v = list.find(x => x.version === cur) || list[0];
  const tags = (v.tags || []).map(t => `<span class="vd-tag">${t}</span>`).join('');
  const groups = (v.groups || []).map(g => `<div class="vd-group"><h4>${g.title || ''}</h4><ul>${(g.items || []).map(it => `<li>${it}</li>`).join('')}</ul></div>`).join('');
  detail.innerHTML = `<div class="vd-head">
      <div class="vd-version">${v.version}${v.version === appVer ? '<span class="vd-current">当前版本</span>' : ''}</div>
      <h3>${v.name || ''}</h3>
      <div class="vd-meta">${v.date ? `<span>${v.date}</span>` : ''}${tags}</div>
      ${v.summary ? `<p class="vd-summary">${v.summary}</p>` : ''}
    </div>
    <div id="comparison"></div>
    <div class="vd-groups">${groups}</div>`;
  if(v.compare){
    if(globalThis.bundledGallery&&!globalThis.bundledGallery.includes(v.version))
      $('#comparison').textContent='此组画面已归档，可在对应版本的历史包中查看。';
    else mountComparison(v);
  }
  detail.scrollTop = 0;
}
function openChangelog(version) {
  renderChangelog(version || currentAppVersion());
  $('#changelog-modal').classList.remove('hidden');
  const d = $('#version-detail'); if (d) d.scrollTop = 0;
}
function closeChangelog() {
  $('#comparison')?.replaceChildren();
  $('#changelog-modal').classList.add('hidden');
  if (G) tickUI();
}

/* ============================ 通关弹窗 ============================ */
function clearConfetti() {
  const c = $('#confetti');
  if (c) c.innerHTML = '';
}
function openVictory() {
  if (!G) return;
  const c = G.city;
  const days = G.history.length || (G.day - 1);
  const stats = [
    ['运营天数', days + ' 天'],
    ['开通线路', G.lines.length + ' 条'],
    ['覆盖车站', G.servedSet.size + ' 座'],
    ['日均客流', fmtWan(G.avgRiders) + ' 人次'],
    ['市民满意度', String(Math.round(G.satisfaction))],
    ['累计客流', fmtWan(G.totalDelivered * RIDERS_PER_TRIP) + ' 人次']
  ];
  $('#victory-sub').textContent = `${c.fullName} · ${c.english}`;
  $('#victory-text').textContent = G.city.selfBuild
    ? `${days} 天里，你从 ${G.city.stations.filter(s => !s.custom).length} 座既有站出发，亲手新建了 ${G.city.stations.filter(s => s.custom).length} 座车站，用 ${G.lines.length} 条线路把${c.name}连成了一张会呼吸的网。达成奖励 ${fmtMoney(c.completionBonus || 0)} 已计入运营资金，你可以继续自由经营。`
    : `${days} 天里，你把 ${G.servedSet.size} 座车站、${G.lines.length} 条线路织成了一张会呼吸的网。${c.name}的地铁，已经成了市民生活的一部分。达成奖励 ${fmtMoney(c.completionBonus || 0)} 已计入运营资金，你可以继续自由经营。`;
  $('#victory-stats').innerHTML = stats.map(s => `<div><b>${s[1]}</b><span>${s[0]}</span></div>`).join('');
  const cols = ['#e4573d', '#e9ae45', '#2a9d8f', '#2f72b8', '#d85a8a', '#8b63c7'];
  let html = '';
  for (let i = 0; i < 30; i++) {
    html += `<i style="left:${(Math.random() * 100).toFixed(1)}%;background:${cols[i % cols.length]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;animation-duration:${(1.7 + Math.random() * 1.5).toFixed(2)}s;--dx:${(Math.random() * 150 - 75).toFixed(0)}px;width:${(5 + Math.random() * 3).toFixed(1)}px;height:${(9 + Math.random() * 6).toFixed(1)}px"></i>`;
  }
  $('#confetti').innerHTML = html;
  $('#victory-modal').classList.remove('hidden');
  $('#toasts').innerHTML = '';
}
function closeVictory() {
  $('#victory-modal').classList.add('hidden');
  clearConfetti();
  if (G) { G.pendingVictory = false; saveGame(); tickUI(); }
}

/* ============================ 画布与输入 ============================ */
function resizeCanvas() {
  const stage = $('#stage');
  if (!stage || !canvasEl) return;
  // 使用浏览器逻辑视口，系统已设置的缩放只计入画布像素密度。
  const scale=clamp(Math.min(innerWidth/1680,innerHeight/945),.8,2.5);
  const uiScale=innerWidth>=1240&&innerHeight>=690?Math.max(1,scale):Math.min(1,innerWidth/1240,innerHeight/690);
  const app=$('#app');
  app.style.zoom=uiScale;
  app.style.setProperty('--vw',innerWidth/uiScale/100+'px');
  app.style.setProperty('--vh',innerHeight/uiScale/100+'px');
  view.w = Math.max(320,stage.clientWidth);
  view.h = Math.max(240,stage.clientHeight);
  view.dpr = Math.min(Math.sqrt(9000000/(view.w*view.h)),(window.devicePixelRatio||1)*uiScale);
  canvasEl.width = Math.round(view.w * view.dpr);
  canvasEl.height = Math.round(view.h * view.dpr);
  if (G) {
    if (cam.userMoved) clampCam();
    else fitCamera(true);
  }
}
function relPos(e) {
  const r = canvasEl.getBoundingClientRect();
  return {x:(e.clientX-r.left)*view.w/r.width,y:(e.clientY-r.top)*view.h/r.height};
}
function handleCanvasClick(sx, sy) {
  if (!G) return;
  // 选址模式优先：点到既有车站也按「离车站太近」提示，而不是切去查看车站
  if (G.planSite) {
    const w = screenToWorld(sx, sy);
    attemptPlanSite(w.x, w.y);
    updateHover(sx, sy);
    return;
  }
  const sid = stationAt(sx, sy);
  if (sid) {
    if (G.draft) draftAddStation(sid);
    else if (G.ext) extAddStation(sid);
    else selectStation(sid);
    updateHover(sx, sy);
    return;
  }
  if (G.draft || G.ext) return;
  const lid = lineAt(sx, sy);
  if (lid) selectLine(lid);
  else clearSelection();
  updateHover(sx, sy);
}

function bindEvents() {
  const sidebar = $('#sidebar');
  const panel = $('#detail-panel');
  const canvas = canvasEl;

  // 防止侧栏悬停 / 点击时被重绘打断
  sidebar.addEventListener('pointerdown', () => { sidebarPointerDown = true; });
  window.addEventListener('pointerup', () => { sidebarPointerDown = false; });
  window.addEventListener('pointercancel', () => { sidebarPointerDown = false; });

  const search=$('#route-search');
  function refreshDirectory(){
    lineStructSig='';renderSidebar(true);$('#line-list').scrollTop=0;
  }
  search.addEventListener('input',refreshDirectory);
  $('#route-order').addEventListener('change',refreshDirectory);
  search.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'||e.key==='Enter'){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Escape'){search.value='';refreshDirectory();search.blur()}
      else if($$('#line-list .line-card').length===1){search.blur();$('#line-list .line-card').click()}
    }
  });
  // 侧栏点击
  sidebar.addEventListener('click', e => {
    if (!G) return;
    const card = e.target.closest('.line-card');
    if (card) {
      if (G.draft || G.ext) {
        toast(G.ext ? '正在延伸线路' : '正在规划线路', G.ext ? '请先按 Enter 确认延伸，或点击底部「取消延伸」后再查看其它线路。' : '请先按 Enter 通车，或点击底部「取消」后再查看其它线路。', 'info', 3000);
        return;
      }
      selectLine(card.dataset.line);
      return;
    }
    const corr = e.target.closest('.corridor-card');
    if (corr) {
      if (G.draft || G.ext) {
        toast('先完成当前规划', '完成或取消当前线路操作后，再追踪城市脉动方向。', 'info', 2600);
        return;
      }
      if (G.planSite) exitPlanSite(true);
      const c = G.hotCorridors[+corr.dataset.corridor];
      if (c) focusPair(c.a, c.b);
      return;
    }
    const zchip = e.target.closest('.zone-chip');
    if (zchip) {
      if (G.draft || G.ext) {
        toast('先完成当前规划', '完成或取消当前线路操作后，再筛选功能区。', 'info', 2600);
        return;
      }
      const t = zchip.dataset.zoneType;
      G.zoneFocus = G.zoneFocus === t ? null : t;
      renderSidebar(true);
    }
  });
  $('#detail-panel').addEventListener('click',e=>{
    const b=e.target.closest('[data-queue]');if(!b)return;
    const list=$('.platforms');
    const row=[...list.children].find(r=>r.dataset.platform===b.dataset.hot);
    list.scrollTop=row?(row.getBoundingClientRect().top-list.getBoundingClientRect().top)*list.offsetHeight/list.getBoundingClientRect().height+list.scrollTop:0;
  });
  $('#show-zones').onclick=()=>{G.showZones=!G.showZones;renderSidebar(true)};
  const siteBtn = $('#btn-build-site');
  if (siteBtn) siteBtn.addEventListener('click', togglePlanSite);
  $('#btn-new-line').addEventListener('click', () => {
    if (!G) return;
    if (G.ext) {
      if (G.ext.ids.length) confirmExtension();
      else toast('继续选站', '点击端点外侧的车站加入延伸；至少加 1 站后按 Enter 或再点此按钮确认。', 'info', 3000);
      return;
    }
    if (G.draft) {
      if (G.draft.ids.length >= 2) completeDraft();
      else toast('继续选站', '点击地图上的车站加入线路；至少 2 站后按 Enter 或再点此按钮通车。', 'info', 2800);
      return;
    }
    startDraft();
  });

  // 速度按钮
  const speedPlay = $('#speed-play'), speedCurrent = $('#speed-current'), speedMenu = $('#speed-menu');
  if (speedPlay) speedPlay.addEventListener('click', () => { if (G) setSpeed(0); });
  if (speedCurrent) speedCurrent.addEventListener('click', e => {
    e.stopPropagation();
    speedMenu.classList.toggle('hidden');
  });
  if (speedMenu) speedMenu.addEventListener('click', e => {
    const b = e.target.closest('button[data-speed]');
    if (!b || !G) return;
    setSpeed(+b.dataset.speed);   // 选倍速即开始运营
    speedMenu.classList.add('hidden');
  });
  document.addEventListener('click', e => {
    if (speedMenu && !speedMenu.classList.contains('hidden') && !e.target.closest('#speed-group')) speedMenu.classList.add('hidden');
  });
  $('#city-switch').addEventListener('click', () => { if (G) openCityModal(); });
  $('#btn-help').addEventListener('click', openHelp);
  const onboardHelp = $('#onboard-help');
  if (onboardHelp) onboardHelp.addEventListener('click', openHelp);
  $('#btn-help-side').addEventListener('click', openHelp);
  // 版本日志入口
  const vTop = $('#btn-version'); if (vTop) vTop.addEventListener('click', () => openChangelog());
  const vSide = $('#btn-version-side'); if (vSide) vSide.addEventListener('click', () => openChangelog());
  const vOnboard = $('#onboard-version'); if (vOnboard) vOnboard.addEventListener('click', () => openChangelog());
  $('#changelog-close').addEventListener('click', closeChangelog);
  $('#changelog-ok').addEventListener('click', closeChangelog);
  $('#changelog-modal').addEventListener('click', e => { if (e.target === $('#changelog-modal')) closeChangelog(); });
  $('#version-nav').addEventListener('click', e => {
    const tab = e.target.closest('[data-version]');
    if (tab) renderChangelog(tab.dataset.version);
  });
  $('#help-close').addEventListener('click', closeHelp);
  $('#help-ok').addEventListener('click', closeHelp);
  $('#help-modal').addEventListener('click', e => { if (e.target === $('#help-modal')) closeHelp(); });
  $('#city-close').addEventListener('click', closeCityModal);
  $('#city-modal').addEventListener('click', e => { if (e.target === $('#city-modal') && G) closeCityModal(); });
  $('#tut-skip').addEventListener('click', skipTutorial);

  // 选城卡片
  $('#city-grid').addEventListener('click', e => {
    const start = e.target.closest('[data-start]');
    if (start) { startCity(start.dataset.start); return; }
    const reset = e.target.closest('[data-reset]');
    if (reset) { handleResetClick(reset, reset.dataset.reset); return; }
  });

  // 线路编号 / 颜色：工具条里改草稿，详情面板里改既有线路（任何时期都可改）
  document.addEventListener('click', e => {
    if (!G) return;
    const inDock = !!e.target.closest('#build-dock');
    const idBtn = e.target.closest('[data-ident]');
    const setBtn = e.target.closest('[data-ident-set]');
    const cBtn = e.target.closest('[data-line-color]');
    if (!idBtn && !setBtn && !cBtn) return;
    if (inDock) {
      if (!G.draft) return;
      if (setBtn) setDraftNoExact(+setBtn.dataset.identSet);
      else if (idBtn) setDraftNo(idBtn.dataset.ident === 'inc' ? 1 : -1);
      else setDraftColor(cBtn.dataset.lineColor);
      return;
    }
    if (setBtn) { const line0 = lineById(G.selectedLine); if (line0) setLineNo(line0.id, +setBtn.dataset.identSet); return; }
    const line = lineById(G.selectedLine);
    if (!line) return;
    if (idBtn) {
      const delta = idBtn.dataset.ident === 'inc' ? 1 : -1;
      let no = line.no;
      no=freeLineNo(no,delta,line.id);
      setLineNo(line.id, no);
    } else setLineColor(line.id, cBtn.dataset.lineColor);
  });

  // 经典成都：现实线网蓝图一键铺线
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-blueprint]');
    if (btn && !btn.disabled && G && G.draft) openGeo();
  });

  // 编号输入框：回车或失焦即生效（不在输入过程中重绘，避免打断打字）
  const applyIdentInput = (el) => {
    if (!G || !el) return;
    const no = Math.round(+el.value);
    if (el.closest('#build-dock')) { if (!setDraftNoExact(no)) el.value = G.draft ? G.draft.no : no; }
    else { const line = lineById(G.selectedLine); if (line && !setLineNo(line.id, no)) el.value = line.no; }
  };
  document.addEventListener('change', e => {
    if (e.target && e.target.matches('[data-ident-input]')) applyIdentInput(e.target);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target && e.target.matches('[data-ident-input]')) {
      e.preventDefault(); e.stopPropagation(); applyIdentInput(e.target); e.target.blur();
    }
  }, true);

  // 建站确认浮卡
  const siteOk = $('#site-card-ok'), siteCancel = $('#site-card-cancel');
  if (siteOk) siteOk.addEventListener('click', () => { if (G && G.planSite && G.site) confirmSite(); });
  if (siteCancel) siteCancel.addEventListener('click', () => { if (G && G.planSite) clearPendingSite(); });

  // 修建工具条
  $('#dock-undo').addEventListener('click', () => {
    if (G && G.planSite) clearPendingSite();
    else draftUndo();
  });
  $('#dock-cancel').addEventListener('click', () => {
    if (G && G.planSite) exitPlanSite(false);
    else cancelDraft();
  });
  $('#dock-finish').addEventListener('click', () => {
    if (G && G.planSite) confirmSite();
    else if (G && G.ext) confirmExtension();
    else completeDraft();
  });

  // 地图控件
  $('#zoom-in').addEventListener('click', () => { const f = freeRect(); zoomAt(f.x + f.w / 2, f.y + f.h / 2, 1.25); });
  $('#zoom-out').addEventListener('click', () => { const f = freeRect(); zoomAt(f.x + f.w / 2, f.y + f.h / 2, 0.8); });
  $('#zoom-fit').addEventListener('click', () => fitCamera(false));

  // 详情面板操作
  panel.addEventListener('click', e => {
    if (!G) return;
    const jump = e.target.closest('[data-jump-line]');
    if (jump) { selectLine(jump.dataset.jumpLine); return; }
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    switch (btn.dataset.action) {
      case 'close-panel': clearSelection(); break;
      case 'upgrade-station': upgradeStation(G.selectedStation); break;
      case 'new-line-here': if (G.selectedStation) startDraft(G.selectedStation); break;
      case 'remove-station': if (G.selectedStation) requestRemoveStation(G.selectedStation); break;
      case 'buy-train': buyTrain(); break;
      case 'rush-line': rushLine(); break;
      case 'open-full-line': openFullLine(); break;
      case 'extend-line': if (G.selectedLine) startExtend(G.selectedLine, btn.dataset.end); break;
      case 'close-loop': closeLoop(G.selectedLine); break;
      case 'expand-line': expandLine(G.selectedLine); break;
      case 'toggle-line': toggleSelectedLine(); break;
      case 'demolish-line': requestDemolish(G.selectedLine); break;
    }
  });

  // 通关弹窗
  $('#victory-continue').addEventListener('click', closeVictory);
  $('#victory-switch').addEventListener('click', () => { closeVictory(); openCityModal(); });

  // 画布指针交互
  canvas.addEventListener('pointerdown', e => {
    if (!G || overlayOpen()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = relPos(e);
    drag.active = true; drag.moved = false; drag.pid = e.pointerId;
    drag.sx = p.x; drag.sy = p.y; drag.lx = p.x; drag.ly = p.y;
    cam.anim = false;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', e => {
    if (!G || overlayOpen()) return;
    const p = relPos(e);
    pointerInside = true;
    pointerWorld = screenToWorld(p.x, p.y);
    if (drag.active) {
      const dx = p.x - drag.lx, dy = p.y - drag.ly;
      if (Math.hypot(p.x - drag.sx, p.y - drag.sy) > 4) drag.moved = true;
      if (drag.moved) {
        cam.x -= dx / cam.zoom; cam.y -= dy / cam.zoom;
        clampCam();
        cam.tx = cam.x; cam.ty = cam.y; cam.tzoom = cam.zoom;
        cam.userMoved = true;
        canvas.classList.add('dragging');
        hover.type = null; hover.id = null;
        if (G.draft || G.ext) { (G.draft || G.ext).hover = null; updateDock(); }
      }
      drag.lx = p.x; drag.ly = p.y;
    } else {
      updateHover(p.x, p.y);
    }
  });
  const endDrag = e => {
    if (!drag.active) return;
    const p = relPos(e);
    const wasMoved = drag.moved;
    drag.active = false;
    canvas.classList.remove('dragging');
    try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (!G || overlayOpen()) return;
    pointerWorld = screenToWorld(p.x, p.y);
    if (!wasMoved) handleCanvasClick(p.x, p.y);
    updateHover(p.x, p.y);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', e => {
    drag.active = false; canvas.classList.remove('dragging');
    try { if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointerenter', e => {
    if (!G || overlayOpen()) return;
    pointerInside = true;
    const p = relPos(e);
    pointerWorld = screenToWorld(p.x, p.y);
    updateHover(p.x, p.y);
  });
  canvas.addEventListener('pointerleave', () => {
    pointerInside = false;
    if (drag.active) return;
    hover.type = null; hover.id = null;
    if (G && (G.draft || G.ext)) { (G.draft || G.ext).hover = null; updateDock(); }
    canvas.classList.remove('pointer', 'crosshair');
  });
  canvas.addEventListener('wheel', e => {
    if (!G || overlayOpen()) return;
    e.preventDefault();
    const p = relPos(e);
    zoomAt(p.x, p.y, e.deltaY < 0 ? 1.14 : 1 / 1.14);
  }, { passive: false });
  canvas.addEventListener('dblclick', e => {
    if (!G || overlayOpen()) return;
    if (G.planSite) { if (G.site) confirmSite(); }
    else if (G.draft && G.draft.ids.length >= 2) completeDraft();
    else if (G.ext && G.ext.ids.length >= 1) confirmExtension();
  });
  canvas.addEventListener('contextmenu', e => {
    e.preventDefault();
    if (!G) return;
    if (G.planSite) { if (G.site) clearPendingSite(); else exitPlanSite(false); }
    else if (G.draft) draftUndo();
    else if (G.ext) extUndo();
  });

  // 键盘
  window.addEventListener('keydown', e => {
    if(geoDialog.open||document.getElementById("accounts").open)return;
    const tag = (e.target && e.target.tagName) || '';
    if ((tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') && e.key!=='Escape') return;
    if (e.key === 'Escape') {
      if ($('#comparison.large')) { $('#comparison button').click(); e.preventDefault();return; }
      if (!$('#help-modal').classList.contains('hidden')) { closeHelp(); e.preventDefault(); return; }
      if (!$('#victory-modal').classList.contains('hidden')) { closeVictory(); e.preventDefault(); return; }
      if (!$('#changelog-modal').classList.contains('hidden')) { closeChangelog(); e.preventDefault(); return; }
      if (!$('#city-modal').classList.contains('hidden')) { if (G) closeCityModal(); e.preventDefault(); return; }
      if (G && G.planSite) { if (G.site) clearPendingSite(); else exitPlanSite(false); e.preventDefault(); return; }
      if (G && G.ext) { cancelExtension(); e.preventDefault(); return; }
      if (G && G.draft) { cancelDraft(); e.preventDefault(); return; }
      if (G) clearSelection();
      return;
    }
    if (!G || overlayOpen() || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if(e.isComposing||e.target?.isContentEditable)return;
    if(tag==='BUTTON'&&e.target.closest('.atlas-bar,.map-controls')&&(k===' '||k==='Enter'))return;
    if(/^[vVrR0]$/.test(k)){
      if(e.repeat)return;
      if(k==='0')$('#zoom-read').click();
      else if(k.toLowerCase()==='v')$(G.railContrast?'#map-town':'#map-rail').click();
      else if(!$('#map-return').hidden)$('#map-return').click();
      return;
    }
    if (k === ' ') { e.preventDefault(); setSpeed(0); }
    else if (/^[1-7]$/.test(k)) { e.preventDefault(); setSpeed([1, 2, 4, 8, 16, 32, 64][+k - 1]); }
    else if (k === 'Enter') {
      if (G.planSite) { if (G.site) { e.preventDefault(); confirmSite(); } }
      else if (G.ext) { e.preventDefault(); confirmExtension(); }
      else if (G.draft) { e.preventDefault(); completeDraft(); }
    }
    else if (k === 'Backspace' || k === 'Delete') {
      if (G.planSite) { if (G.site) { e.preventDefault(); clearPendingSite(); } }
      else if (G.ext) { e.preventDefault(); extUndo(); }
      else if (G.draft) { e.preventDefault(); draftUndo(); }
    }
    else if (k === 'f' || k === 'F') fitCamera(false);
    else if (k === '+' || k === '=') { const f = freeRect(); zoomAt(f.x + f.w / 2, f.y + f.h / 2, 1.25); }
    else if (k === '-') { const f = freeRect(); zoomAt(f.x + f.w / 2, f.y + f.h / 2, 0.8); }
  });

  window.addEventListener('resize', () => {
    resizeCanvas();
    if (G) { if (!cam.userMoved) fitCamera(true); else clampCam(); }
    rerenderCityPreviews();
  });
  window.addEventListener('beforeunload', () => { if (G) saveGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G) saveGame(); });
}

/* ============================ 主循环 ============================ */
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.06, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!G) return;
  watchTrain();
  updateCamera(dt);
  if (!overlayOpen() && !G.paused) {
    // 高倍速用稍大的子步长，保证 64× 真正跑满而不把每帧卡死
    const scale = clamp(G.speed || 1, 1, 64);
    const step = scale >= 16 ? 0.06 : 0.022;
    let total = Math.min(dt * scale, 2.4), guard = 0;
    while (total > 1e-6 && guard++ < 64) {
      const s = Math.min(total, step);
      simulate(s);
      total -= s;
      if (G.pendingVictory) break;
    }
  }
  if (G.pendingVictory) { G.pendingVictory = false; openVictory(); }
  render(ts);
  drawNavigator();
  updateSiteCard();
  updateHoverTip();
  uiAcc += dt;
  if (uiAcc >= 0.12) { uiAcc = 0; tickUI(); }
}

function init() {
  canvasEl = document.getElementById('game-canvas');
  syncVersionLabels();
  bindEvents();
  resizeCanvas();
  openCityModal();
  document.getElementById('app').classList.remove('is-loading');
  requestAnimationFrame(frame);
}

window.addEventListener('DOMContentLoaded', ()=>{
  Promise.all(['windows','texture','kuanzhai','tianfu','tianfu-lights'].map(id=>document.getElementById(id).decode().catch(()=>{}))).then(init);
});

function mountComparison(v){
  const [prev,...scenes]=v.compare, box=$('#comparison');
  const titles={banks:'合江亭至九眼桥',windows:'金融城 · 窗灯',identity:'选城 · 新图标',queues:'天府广场 · 换乘调度',ledger:'首日结算 · 全网账单',westend:'宽窄巷子 · 院落',eastend:'春熙路 · 商街',southend:'金融城 · 交子大道',frontage:'文殊院东侧 · 街坊',litstreet:'文殊院东侧 · 夜间',parks:'人民公园 · 近景',central:'中心城区 · 楼宇与街道',evening:'城南 · 夜间',courts:'青羊 · 街巷与公园',atlas:'成都 · 线网读图',platform:'成都 · 换乘站调度',frequency:'班距与运力',afterdark:'成都 · 双塔夜景',tianfu:"成都 · 金融城",directory:"十二条线 · 线网运营",junction:"成都 · 天府广场换乘",panorama:"成都 · 主城线网",density:'成都 · 密集线网',desktop:'桌面调度',showers:'成都 · 局地雨带',dust:'戈壁 · 沙尘暴',jinjiang:'经典成都 · 锦江',avenue:'自由成都 · 金融城',skyline:'云栖 · 老城与金融街',alpine:'西部雪岭',grown:'沿线发展',board:'客流与改色',plan:'首线预算',go:'列车与班距',chengdu:'经典成都',blank:'成都自由大城',service:'云栖调度',oldtown:'钟楼老街',campus:'大学城',canal:'水乡古镇',lights:'金融街夜景',dispatch:'运营调度',core:'云栖主城',night:'夜景',start:'选城首页'};
  box.innerHTML=`<header><select aria-label="对比场景">${scenes.map(s=>`<option value="${s}">${titles[s]}</option>`).join('')}</select>
    <span>${prev}　↔　${v.version}</span><button type="button">放大查看</button></header>
    <figure><img alt="更新后"><img alt="更新前"><i></i><input type="range" aria-label="拖动比较更新前后" value="42"></figure>`;
  const select=box.querySelector('select'),range=box.querySelector('input'),btn=box.querySelector('button');
  select.onchange=()=>box.querySelectorAll('img').forEach((img,i)=>img.src='assets/history/'+(i?prev:v.version)+'-'+select.value+'.webp');
  range.oninput=()=>box.style.setProperty('--split',range.value+'%');
  btn.onclick=()=>{
    btn.textContent=box.classList.toggle('large')?'收起对比':'放大查看';
    range.focus();
  };
  select.onchange();range.oninput();
}

// 视图偏好只在本局生效，不写入城市模拟或存档。
function resetAtlasBar(){
  const destinations=G.cityId==='yunqi'?sights:[
    ['宽窄巷子',656,400],['人民公园',685,452],['天府广场',760,435],
    ['文殊院',724,340],['金融城双塔',850,746],['兴隆湖',1020,910],['合江亭与九眼桥',827,605]
  ];
  const place=$('#map-place'),back=$('#map-return');
  const stack=[];
  place.replaceChildren(new Option('地标直达',''),...destinations.map(([name],i)=>new Option(name,i)));
  function contrast(value){
    G.railContrast=value;
    $('#map-town').setAttribute('aria-pressed',String(!value));
    $('#map-rail').setAttribute('aria-pressed',String(value));
  }
  contrast(false);back.hidden=true;
  $('#map-rail').onclick=()=>contrast(true);
  $('#map-town').onclick=()=>contrast(false);
  place.onchange=()=>{
    const s=destinations[place.value];if(!s)return;
    stack.push([cam.x,cam.y,cam.zoom,G.railContrast]);
    if(stack.length>10)stack.shift();
    G.watch=null;back.hidden=false;contrast(false);
    focusWorld(s[1],s[2],G.cityId==='yunqi'?2.6:4.2);
    place.value='';place.blur();
  };
  back.onclick=()=>{
    if(!stack.length)return;
    G.watch=null;
    const [x,y,z,mode]=stack.pop();contrast(mode);focusWorld(x,y,z);
    if(stack.length===0&&document.activeElement===back)place.focus({preventScroll:true});
    back.hidden=!stack.length;
  };
  $('#zoom-read').onclick=()=>focusWorld(cam.x,cam.y,1);
}

// 只读取历史结算，不把全程票款重复分给换乘线路。
window.addEventListener('DOMContentLoaded',()=>{
  const box=$('#accounts'),body=box.querySelector('section');
  const prev=$('#acct-prev'),next=$('#acct-next');
  let index;
  function show(i){
    index=i;
    const r=G.history[i];
    prev.disabled=i<=0;next.disabled=i>=G.history.length-1;
    if(!r){body.textContent='每天零点结算。票款送达时到账，站费与车辆费用在结算时扣除。';return}
    const money=x=>Number.isFinite(x)?x.toFixed(2):'—';
    const row=(label,v)=>`<div>${label}<b>${money(v)}</b></div>`;
    const rate=r.stationRate??.9; // 旧存档每站 0.90 万
    const stations=r.stationCost??r.served*rate;
    const idle=r.idleCost??Math.max(0,r.expense-stations-r.trainCost);
    const gap=r.expense-r.commercial;
    const costs=[['车站费用',stations],['车辆费用',r.trainCost],['未运营线路费用',idle]];
    const top=costs.sort((a,b)=>b[1]-a[1])[0];
    const reason=r.net<0?
      '扣除商业收入后，票款需要达到 '+money(gap)+' 万才能保本。实际还差 '+money(-r.net)+' 万。':
      '收入已覆盖运营成本。';
    body.innerHTML=`
      <small>第 ${Number(r.day)} 天　·　全网合计　·　单位 万元</small>
      <div class="balance ${r.net<0?'loss':''}">${r.net<0?'运营亏损':r.net>0?'运营盈利':'收支平衡'}<b>${money(Math.abs(r.net))}</b></div>
      <article>${row('收入合计',r.revenue)}${row('票款',r.fares)}${row('沿线商业',r.commercial)}</article>
      <article>${row('支出合计',r.expense)}${row('车站 · '+Number(r.served)+' 站 × '+money(rate),stations)}${row('车辆 · 按实际时长',r.trainCost)}${row('未运营线路 · 含在建',idle)}</article>
      <p>${reason}${r.expense>0&&Number.isFinite(idle)?'最大支出为'+top[0]+'，占 '+Math.round(top[1]/r.expense*100)+'%。':''}</p>
      <small>车站按结算时的通车站数收费。票款送达时已到账，午夜只补入商业收入并扣费。净额不含建设、购车与补贴。换乘票款未分摊到单线。各项独立四舍五入。</small>`;
  }
  $('#stat-profit').onclick=()=>{show(G.history.length-1);box.showModal()};
  prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
});
