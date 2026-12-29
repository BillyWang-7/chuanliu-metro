/* ============================================================
   川流地铁 · 经营模拟与地图渲染引擎
   ============================================================ */
'use strict';

const KM_PER_PX = 1 / 26;
const COST_PER_KM = 50;      // 万元 / km（基准平原造价）
const STATION_FEE = 12;      // 万元 / 站（接入费）
const TRAIN_COST = 85;       // 万元 / 列
const MAX_TRAINS = 8;

const TRAIN_CAP = 180;       // 模拟口径：每列车定员
const HOUR_SECONDS = 1.0;    // 1× 速度下，1 游戏小时 = 1 秒
const UPGRADE_COSTS = [80, 140];
const EXPAND_COST = 200;    // 万元 / 线：6 节扩编为 8 节，定员 +25%
const STATION_LEVELS = ['标准站', '悦行站', '城市客厅'];
const RIDERS_PER_TRIP = 100; // 每位模拟乘客代表 100 人次客流
const SAVE_ARCHIVE = 'chuanliu_metro_v2';
const SAVE_PREFIX = SAVE_ARCHIVE + '_';
const TUT_GLOBAL_KEY = SAVE_ARCHIVE + '_tutorial_seen';

const TUT_STEPS = [
  '点击左侧「新建线路」，开始规划第一条地铁',
  '依次点击至少 2 座车站，再按 Enter 或「通车」',
  '点开线路详情，增购列车并留意「建议运力」',
  '点击顶部 2× 或 4×，观察早晚高峰的客流变化'
];
const TUT_STEPS_PLAN = [
  '点击左侧「新建线路」，先把两座既有站连成第一条线',
  '点左侧「选址建站」→ 在彩色功能区点一下 → 点标记旁的「确认建站」',
  '在线路详情增购列车，并留意「建议运力」',
  '点击顶部 2× 或 4×，观察早晚高峰的客流变化'
];
function tutStepsFor(city) { return city && city.selfBuild ? TUT_STEPS_PLAN : TUT_STEPS; }

let G = null;

/* ============================ 小工具 ============================ */
function fmtMoney(v) {
  v = Math.round(v || 0);
  const sign = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 10000) return sign + '¥' + (a / 10000).toFixed(2) + ' 亿';
  return sign + '¥' + a.toLocaleString('zh-CN') + ' 万';
}
function fmtWan(v, digits) {
  v = Math.max(0, v || 0);
  if (v >= 10000) return (v / 10000).toFixed(digits == null ? 1 : digits) + ' 万';
  return Math.round(v).toLocaleString('zh-CN');
}
function fmtSignedWan(v) {
  const s = v >= 0 ? '+' : '−';
  return s + fmtMoney(Math.abs(v));
}
function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return `rgba(${r},${g},${b},${a})`;
}
function emptyToday() {
  return { fractions:{},out:0,back:0,arrived:0,denied:0,hourly:Array(24).fill(0), trainCost:0, boarded: 0, delivered: 0, leftBehind: 0, longWait: 0, waitTotal: 0, overflowHours: 0, revenue: 0, transfers: 0 };
}
const bell = (x, c, w) => Math.exp(-0.5 * Math.pow((x - c) / w, 2));

/* ============================ 地形与区段造价 ============================ */
const TERRAIN_CACHE = {};
function terrainFor(cityId) {
  const key = cityId === 'blank' ? 'chengdu' : cityId;
  if (TERRAIN_CACHE[key]) return TERRAIN_CACHE[key];
  let t;
  if (key === 'chengdu') {
    t = {
      rivers: [
        [[752,64],[776,165],[810,265],[852,350],[880,425],[872,495],[807,533],...riverSurvey.water.府河],
        [[350,505],[430,478],[510,512],[585,560],[660,590],[735,604],...riverSurvey.water.南河],
        [...riverSurvey.water.锦江,[889,648],[856,676],[773,681],[762,720],[756,790],[738,860],[716,935],[694,1015]],
        [[2078, -20], [2060, 84], [2042, 164], [2066, 238], [2090, 312], [2124, 388], [2160, 472], [2196, 550], [2214, 642], [2200, 730], [2204, 820], [2228, 922], [2266, 1022], [2288, 1110], [2312, 1210], [2342, 1322], [2364, 1424], [2392, 1520]],
        [[-20, 1118], [84, 1140], [170, 1178], [248, 1240], [292, 1320], [286, 1405], [318, 1520]]
      ],
      lakes: [
        { cx: 1020, cy: 910, rx: 54, ry: 30 },
        { cx: 556, cy: 806, rx: 26, ry: 17 },
        { cx: 950, cy: 752, rx: 23, ry: 14 },
        { cx: 1238, cy: 660, rx: 25, ry: 14 },
        { cx: 1172, cy: 900, rx: 24, ry: 14 },
        { cx: 1330, cy: 1072, rx: 68, ry: 30 },
        { cx: 2058, cy: 704, rx: 54, ry: 28 },
        { cx: 620, cy: 1392, rx: 96, ry: 42 }
      ],
      mountains: false
    };
  } else {
    // 山海云栖：西高东低，栖江东流入海；雪山、高原湖、江南水网与海岸并存
    t = {
      rivers: [
        [[880, 90], [910, 420], [965, 760], [1050, 1120], [1220, 1480], [1500, 1820], [1880, 2150], [2250, 2420], [2620, 2660], [3050, 2920], [3480, 3180], [3820, 3400], [4200, 3560], [4520, 3620]],
        [[1180, 230], [1390, 520], [1560, 880], [1710, 1260], [1880, 2150]],
        [[1780, 4820], [2020, 4470], [2290, 4040], [2620, 2660]],
        [[3160, 1080], [3340, 1560], [3530, 2200], [3820, 3400]]
      ],
      lakes: [
        { cx: 3000, cy: 2900, rx: 240, ry: 155 },
        { cx: 1880, cy: 3690, rx: 175, ry: 112 },
        { cx: 3920, cy: 2130, rx: 132, ry: 78 },
        { cx: 1210, cy: 880, rx: 86, ry: 52 },
        { cx: 3300, cy: 4120, rx: 118, ry: 70 }
      ],
      mountains: true,
      mountainAt: (x, y) => (x < 1450 && y < 2380 - 0.48 * x) || (x < 2650 && y < 1500 - 0.34 * x) || (x < 820 && y > 2850),
      oceanAt: isOcean
    };
  }
  TERRAIN_CACHE[key] = t;
  return t;
}
const SEG_CACHE = { chengdu: new Map(), yunqi: new Map(), blank: new Map() };
function segmentInfo(aId, bId, cityId) {
  cityId = cityId || (G && G.cityId) || 'chengdu';
  const city = (G && G.cityId === cityId) ? G.city : CITY_DEFS[cityId];
  const cache = SEG_CACHE[cityId] || (SEG_CACHE[cityId] = new Map());
  const key = aId + '>' + bId;
  if (cache.has(key)) return cache.get(key);
  const A = city.stationMap[aId], B = city.stationMap[bId];
  if (!A || !B) return { a: aId, b: bId, km: 0, mult: 1, tags: [], river: false, lake: false, mountain: false, cost: 0 };
  const lenPx = Math.hypot(A.x - B.x, A.y - B.y);
  const km = cityId!=='yunqi'&&geoPoint(A)&&geoPoint(B)?geoKm(geoPoint(A),geoPoint(B)):lenPx*KM_PER_PX;
  const ter = terrainFor(cityId);
  let river = false, lake = false, mountain = false;
  const N = 26;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    const x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
    if (!river) {
      for (const r of ter.rivers) { if (distToPolyline(x, y, r) < 21) { river = true; break; } }
    }
    if (!lake) {
      for (const l of ter.lakes) {
        const dx = (x - l.cx) / (l.rx * 0.86 + 2), dy = (y - l.cy) / (l.ry * 0.86 + 2);
        if (dx * dx + dy * dy < 1) { lake = true; break; }
      }
    }
    if (!mountain && ter.mountains) {
      if (ter.mountainAt ? ter.mountainAt(x, y) : ((x < 585 && y < 410 - 0.22 * x) || (x > 1235 && y < 385 - 0.28 * (x - 1235)))) mountain = true;
    }
  }
  let ocean = false;
  if (ter.oceanAt) {
    for (let i = 1; i < N; i++) {
      const t = i / N, x = A.x + (B.x - A.x) * t, y = A.y + (B.y - A.y) * t;
      if (ter.oceanAt(x, y)) { ocean = true; break; }
    }
  }
  let mult = 1;
  const tags = [];
  if (river) { mult = 1.55; tags.push('跨江'); }
  if (lake) { mult = Math.max(mult, 1.70); tags.push('穿湖'); }
  if (mountain) { mult += 0.55; tags.push('穿山'); }
  if (ocean) { mult = Math.max(mult, 1.85); tags.push('跨海'); }
  const fee = city.selfBuild ? 0 : STATION_FEE;
  const cost = fee + Math.round(km * COST_PER_KM * mult);
  const info = { a: aId, b: bId, km, mult, tags, river, lake, mountain, ocean, cost };
  cache.set(key, info);
  cache.set(bId + '>' + aId, info);
  return info;
}
function trainCapForLine(line) {
  return Math.round(TRAIN_CAP * (line && line.cars === 8 ? 1.25 : 1));
}
function closingSegmentCost(info) {
  // 闭合区间不再重复收起点站接入费，只计区间造价
  return Math.round(info.km * COST_PER_KM * info.mult);
}
function lineCostFor(ids, cityId, isLoop) {
  const n = ids.length;
  if (!n) return { total: 0, km: 0, segs: [], trainCost: 0, loop: false };
  const loop = !!isLoop && n >= 3;
  const def = CITY_DEFS[cityId];
  const fee = def && def.selfBuild ? 0 : STATION_FEE;
  let total = fee + TRAIN_COST, km = 0;
  const segs = [];
  for (let i = 0; i < n - 1; i++) {
    const info = segmentInfo(ids[i], ids[i + 1], cityId);
    segs.push(info);
    total += info.cost;
    km += info.km;
  }
  if (loop) {
    const closeInfo = segmentInfo(ids[n - 1], ids[0], cityId);
    segs.push(closeInfo);
    total += closingSegmentCost(closeInfo);
    km += closeInfo.km;
  }
  return { total, km, segs, trainCost: TRAIN_COST, loop };
}
function lineLengthKm(line) {
  const seq = lineSeq(line);
  let km = 0;
  for (let i = 0; i < seq.length - 1; i++) km += segmentInfo(seq[i], seq[i + 1], G.cityId).km;
  if (line.loop && seq.length >= 3) km += segmentInfo(seq[seq.length - 1], seq[0], G.cityId).km;
  return km;
}
function recommendedTrains(line){
  const seq=lineSeq(line);
  let cycle=0;
  for(let i=1;i<seq.length;i++)cycle+=runTime(seq[i-1],seq[i])+STOP_TIME;
  if(line.loop)cycle+=runTime(seq.at(-1),seq[0])+STOP_TIME;
  return clamp(line.loop?2*Math.ceil(cycle/.4):Math.ceil(2*cycle/.4),2,MAX_TRAINS);
}

/* ============================ 客流模型 ============================ */
function isWeekend(day) {
  const w = day % 7;
  return w === 6 || w === 0;
}
function serviceEnvelope(h) {
  // 运营时段约 05:30–23:40；夜间为维护天窗，不再产生新的出行需求
  if (h < 5.4 || h >= 23.6) return 0;
  if (h < 7) return lerp(0.32, 0.95, (h - 5.4) / 1.6);
  if (h < 22.5) return 1;
  return Math.max(0.14, 1 - ((h - 22.5) / 1.1) * 0.86);
}
function demandFactors(type, h, weekend) {
  const am = bell(h, 8.2, 1.05), pm = bell(h, 18.1, 1.35), mid = bell(h, 12.8, 2.9), eve = bell(h, 20.4, 1.9);
  let o, d;
  switch (type) {
    case 'hub':
      o = 0.55 + 0.75 * am + 0.8 * pm + 0.25 * mid; d = 0.6 + 0.75 * am + 0.85 * pm + 0.3 * mid; break;
    case 'office':
      o = 0.28 + 0.3 * am + 1.45 * pm + 0.35 * mid + 0.25 * eve; d = 0.32 + 1.65 * am + 0.45 * pm + 0.9 * mid + 0.15 * eve; break;
    case 'residential':
      o = 0.28 + 1.65 * am + 0.3 * pm + 0.5 * mid + 0.35 * eve; d = 0.32 + 0.3 * am + 1.65 * pm + 0.55 * mid + 0.5 * eve; break;
    case 'commercial':
      o = 0.3 + 0.55 * am + 0.85 * pm + 0.8 * mid + 0.7 * eve; d = 0.34 + 0.65 * am + 0.95 * pm + 1.0 * mid + 0.8 * eve; break;
    case 'tourism':
      o = 0.24 + 0.25 * am + 0.4 * pm + 1.0 * mid + 0.85 * eve; d = 0.3 + 0.25 * am + 0.5 * pm + 1.5 * mid + 1.0 * eve; break;
    case 'leisure':
      o = 0.24 + 0.3 * am + 0.45 * pm + 1.0 * mid + 0.8 * eve; d = 0.3 + 0.32 * am + 0.6 * pm + 1.45 * mid + 0.9 * eve; break;
    case 'university':
      o = 0.3 + 0.95 * am + 0.65 * pm + 0.8 * mid + 0.55 * eve; d = 0.34 + 1.05 * am + 0.7 * pm + 0.95 * mid + 0.45 * eve; break;
    case 'airport':
      o = 0.55 + 0.65 * am + 0.85 * pm + 0.6 * mid + 0.45 * eve; d = 0.6 + 0.8 * am + 0.95 * pm + 0.6 * mid + 0.5 * eve; break;
    case 'suburb':
    default:
      o = 0.22 + 1.8 * am + 0.3 * pm + 0.42 * mid + 0.28 * eve; d = 0.28 + 0.25 * am + 1.8 * pm + 0.4 * mid + 0.35 * eve; break;
  }
  if (weekend) {
    if (type === 'office') { o *= 0.6; d *= 0.62; }
    else if (type === 'residential') { o *= 0.86; d *= 0.92; }
    else if (type === 'commercial') { o *= 1.22; d *= 1.22; }
    else if (type === 'tourism' || type === 'leisure') { o *= 1.32; d *= 1.32; }
    else if (type === 'university') { o *= 0.82; d *= 0.82; }
    else if (type === 'suburb') { o *= 0.84; d *= 0.9; }
    else if (type === 'hub') { o *= 1.05; d *= 1.05; }
  }
  return { o: Math.max(0.05, o), d: Math.max(0.05, d) };
}
function waitCap(level) { return 48 + 22 * (level - 1); }

/* ============================ 游戏状态 ============================ */
function hasSeenTutorial() {
  try { return localStorage.getItem(TUT_GLOBAL_KEY) === '1'; } catch (e) { return false; }
}
function markTutorialSeen() {
  try { localStorage.setItem(TUT_GLOBAL_KEY, '1'); } catch (e) { /* ignore */ }
}
function freshGame(cityId) {
  const def = CITY_DEFS[cityId];
  const selfBuild = !!def.selfBuild;
  // 自由大城每次开局都使用独立的运行时城市对象，避免不同存档之间互相污染
  const city = selfBuild ? Object.assign({}, def, { stations: [], stationMap: {} }) : {...def,stations:[...def.stations],stationMap:{...def.stationMap}};
  const seen = hasSeenTutorial();
  const g = {
    cityId, city,
    selfBuild,
    cash: city.startCash,
    regionalSky:{},fronts:{},snow:climates.map(()=>0),
    day: city.startDay || 1,
    hour: city.startHour || 6,
    clock: 0,
    paused: false,
    speed: 1,
    lines: [],
    nextLineNo: 1,
    nextLineSeq: 1,
    nextStationNo: 1,
    nextTrainId: 1,
    nextRiderId: 1,
    stationState: {},
    spawnAcc: {},
    routes: {},
    adj: {},
    servedSet: new Set(),
    satisfaction: 68,
    today: emptyToday(),
    history: [],
    avgRiders: 0,
    totalDelivered: 0,
    claimed: [],
    completed: false,
    tutorialDone: seen,
    tutSteps: seen ? [true, true, true, true] : [false, false, false, false],
    tutorialSped: false,
    hotCorridors: [],
    hotMax: 1,
    hotTimer: 0,
    highlightPair: null,
    highlightUntil: 0,
    draft: null,
    ext: null,
    planSite: false,
    site: null,
    zoneFocus: null,
    confirmRemoveStation: null,
    confirmRemoveUntil: 0,
    selectedStation: null,
    selectedLine: null,
    confirmDemolishLine: null,
    confirmUntil: 0,
    lastReport: null,
    bestDayRiders: 0,
    pendingVictory: false
  };
  if (!selfBuild) {
    city.stations.forEach(s => {
      g.stationState[s.id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
      g.spawnAcc[s.id] = 0;
    });
  } else if (typeof plannerSeedCity === 'function') {
    // 播种时需要 plannerSiteInfo 看到当前城市（此时 G 还是上一座城），临时切换全局状态
    const prevG = G;
    G = g;
    try { plannerSeedCity(g); } finally { G = prevG; }
  }
  return g;
}
function lineById(id) { return G ? G.lines.find(l => l.id === id) : null; }
function addStationRecord(rec) {
  if (!G || !rec || !rec.id) return null;
  const city = G.city;
  if (city.stationMap[rec.id]) return city.stationMap[rec.id];
  city.stations.push(rec);
  city.stationMap[rec.id] = rec;
  if (!G.stationState[rec.id]) G.stationState[rec.id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
  if (G.spawnAcc[rec.id] == null) G.spawnAcc[rec.id] = 0;
  return rec;
}
function stationTypeVariety() {
  if (!G) return 0;
  return new Set(G.city.stations.map(s => s.type)).size;
}
function servedList() {
  if (!G) return [];
  return G.city.stations.filter(s => G.servedSet.has(s.id));
}
function stationLines(id) {
  return G.linesAt?.get(id) || [];
}

/* ------------------------- 存档 ------------------------- */
function serializeGame() {
  if (!G) return null;
  return {
    v: 2,
    modeRev: 4, ops:saveOps(),
    commissions: Object.fromEntries(G.jobs.map(j => [j.key,j.count])),
    cityId: G.cityId,
    cash: Math.round(G.cash * 10) / 10,
    regionalSky:{...G.regionalSky},snow:G.snow.slice(),
    day: G.day,
    hour: G.hour,
    clock: G.clock,
    nextLineNo: G.nextLineNo,
    nextLineSeq: G.nextLineSeq || 1,
    satisfaction: Math.round(G.satisfaction * 10) / 10,
    totalDelivered: G.totalDelivered,
    avgRiders: G.avgRiders,
    bestDayRiders: G.bestDayRiders,
    history: G.history.slice(-40),
    claimed: [...G.claimed],
    completed: G.completed,
    tutorialDone: G.tutorialDone,
    tutSteps: [...G.tutSteps],
    tutorialSped: G.tutorialSped,
    stationLevels: Object.fromEntries(G.city.stations.map(s => [s.id, G.stationState[s.id].level])),
    lines: G.lines.map(l => ({
      service:l.service,
      id: l.id, no: l.no, plan:l.plan, auto:!!l.auto,hold:l.hold||0,todayRiders:l.todayRiders, color: l.color, building: !!l.building, buildLeft: l.buildLeft || 0,
      blueprint: l.blueprint || null, forecast: l.forecast || null, forecastPaid: !!l.forecastPaid,
      openCount: l.openCount || null, phaseLeft: l.phaseLeft || 0,
      stationIds: [...l.stationIds], active: !!l.active, loop: !!l.loop, cars: l.cars === 8 ? 8 : 6, costPaid: l.costPaid || 0,
      extraSpent: l.extraSpent || 0, extraTrains: Math.max(0, l.trains.length - 1), openedDay: l.openedDay || 1
    })),
    stations: G.city.stations.filter(s=>(G.city.selfBuild||s.id.startsWith("geo-"))&&!G.draft?.temporary?.includes(s.id)).map(s => ({
      id: s.id, name: s.name, x: s.x, y: s.y, district: s.district, type: s.type, demand: s.demand,
      desc: s.desc, custom: !!s.custom, preset: !!s.preset, zoneId: s.zoneId, zoneName: s.zoneName,
      buildCost: s.buildCost, builtDay: s.builtDay, rating: s.rating
    })),
    nextStationNo: G.nextStationNo || 1
  };
}
function saveGame() {
  if (!G) return;
  try { localStorage.setItem(SAVE_PREFIX + G.cityId, JSON.stringify(serializeGame())); } catch (e) { if(!G.saveFailed)toast('进度未保存','浏览器存储不可用或空间不足，请保留当前窗口。','warn',8000); G.saveFailed=true; }
}
function loadSave(cityId) {
  try {
    const raw = localStorage.getItem(SAVE_PREFIX + cityId);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || d.v !== 2 || d.cityId !== cityId) return null;
    // 云栖从 1600×1040 的山水新城改为 5000×5000 的山海自由城，旧档不兼容，重开避免坐标错乱
    if (cityId === 'yunqi' && (d.modeRev || 0) < 4) return null;
    return d;
  } catch (e) { return null; }
}
function deleteSave(cityId) {
  try { localStorage.removeItem(SAVE_PREFIX + cityId); } catch (e) { /* ignore */ }
}
function applySavedGame(saved) {
  // 自由大城：先恢复既有站与玩家亲手新建的车站，再恢复站点等级与线路
  if (G.city.selfBuild) {
    const presets = G.city.stationMap;
    G.city.stations.length = 0; G.city.stationMap = {};
    G.stationState = {}; G.spawnAcc = {};
    if (Array.isArray(saved.stations)) {
      saved.stations.forEach(sr => {
        // 旧版把岛上既有站判为海面，留下空站名。按原坐标和 ID 恢复，保留关联线路。
        const seed = sr && presets[sr.id];
        if (seed && sr.preset && !sr.name && seed.x === sr.x && seed.y === sr.y) sr = seed;
        if (!sr || !sr.id || !sr.name || !Number.isFinite(sr.x) || !Number.isFinite(sr.y)) return;
        addStationRecord(Object.assign({}, sr, { custom: !!sr.custom, preset: !!sr.preset }));
      });
    }
    let maxNo = 0;
    G.city.stations.forEach(s => { const m = /^P(\d+)$/.exec(s.id); if (m) maxNo = Math.max(maxNo, +m[1]); });
    G.nextStationNo = Math.max(saved.nextStationNo || 1, maxNo + 1);
    // 成都自由大城旧档：补齐历史既有站（云栖旧档因世界重做在 loadSave 处已拒绝）
    if (G.cityId === 'blank' && saved.modeRev !== 4 && typeof plannerTopUpPresets === 'function') {
      plannerTopUpPresets(G);
    }
  }
  G.cash = saved.cash != null ? saved.cash : G.cash;
  if(G.cityId==='chengdu')for(const s of saved.stations||[]){
    if(s?.id==='geo-'+s.name&&CD_GEO.points[s.name])addStationRecord(geoRecord(s.name));
  }
  G.day = saved.day || 1;
  G.snow=climates.map((_,i)=>clamp(Number(saved.snow?.[i])||0,0,22));
  if(G.cityId!=='yunqi')for(let i=8;i<climates.length;i++)if(saved.snow?.[i]==null)G.snow[i]=G.snow[0];
  for(const [i,v] of Object.entries(saved.regionalSky||{})){
    if(climates[i]&&Number.isInteger(v)&&skies[v]&&(v!==9||i==='3'))G.regionalSky[i]=v;
  }
  if(saved.sky!=='auto'&&skies[saved.sky])G.regionalSky[G.cityId==='yunqi'?4:0]=+saved.sky;
  G.hour = clamp(saved.hour != null ? saved.hour : 6, 0, 23.999);
  G.clock = saved.clock || 0;
  G.nextLineNo = saved.nextLineNo || 1;
  G.nextLineSeq = saved.nextLineSeq || 1;
  G.satisfaction = saved.satisfaction != null ? saved.satisfaction : 68;
  G.totalDelivered = saved.totalDelivered || 0;
  G.avgRiders = saved.avgRiders || 0;
  G.bestDayRiders = saved.bestDayRiders || 0;
  G.history = Array.isArray(saved.history) ? saved.history : [];
  G.claimed = Array.isArray(saved.claimed) ? [...saved.claimed] : [];
  G.completed = !!saved.completed;
  G.tutorialDone = !!saved.tutorialDone;
  G.tutSteps = Array.isArray(saved.tutSteps) && saved.tutSteps.length === 4 ? [...saved.tutSteps] : (G.tutorialDone ? [true, true, true, true] : [false, false, false, false]);
  G.tutorialSped = !!saved.tutorialSped;
  G.lastReport = G.history.length ? G.history[G.history.length - 1] : null;
  if (saved.stationLevels) {
    G.city.stations.forEach(s => {
      const lv = saved.stationLevels[s.id];
      if (lv >= 1 && lv <= 3) G.stationState[s.id].level = lv;
    });
  }
  if (Array.isArray(saved.lines)) {
    saved.lines.forEach(sl => {
      if (!Array.isArray(sl.stationIds) || sl.stationIds.length < 2) return;
      if (sl.stationIds.some(id => !G.city.stationMap[id])) return;
      const no = sl.no || G.nextLineNo;
      const id = sl.id || ('L' + no);
      const seqNum = /^L(\d+)$/.exec(id);
      if (seqNum) G.nextLineSeq = Math.max(G.nextLineSeq, +seqNum[1] + 1);
      const line = {
        service:sl.service, id, no, color: sl.color || lineColorForNo(no, G.cityId),
        stationIds: [...sl.stationIds], trains: [], active: sl.active !== false, loop: !!sl.loop && sl.stationIds.length >= 3, cars: sl.cars === 8 ? 8 : 6,
        building: !!sl.building, buildLeft: sl.buildLeft || 0,
        blueprint: sl.blueprint || null, forecast: sl.forecast || null, forecastPaid: !!sl.forecastPaid,
        openCount: sl.openCount || null, phaseLeft: sl.phaseLeft || 0,
        costPaid: sl.costPaid || lineCostFor(sl.stationIds, G.cityId, !!sl.loop).total,
        extraSpent: sl.extraSpent || 0, openedDay: sl.openedDay || 1, todayRiders: sl.todayRiders||0, plan:sl.plan,auto:!!sl.auto,hold:sl.hold||0
      };
      G.lines.push(line);
      G.nextLineNo = Math.max(G.nextLineNo, no + 1);
      if (line.building) return;      // 建设中：通车后再上线列车
      const count = clamp(1 + (sl.extraTrains || 0), 1, MAX_TRAINS);
      for (let k = 0; k < count; k++) addTrainToLine(line, k === 0 ? 0 : extraTrainStart(line), true);
    });
  }
  G.lines.sort((a, b) => a.no - b.no);
  refreshDisruption();
  let maxTrain = 1;
  G.lines.forEach(l => l.trains.forEach(t => { maxTrain = Math.max(maxTrain, t.id + 1); }));
  G.nextTrainId = maxTrain;
}

/* ------------------------- 网络与路由 ------------------------- */
function rebuildRoutes(quiet) {
  if (!G) return;
  const city = G.city;
  const adj = {};
  city.stations.forEach(s => { adj[s.id] = []; });
  const servedSet = new Set();
  G.linesAt=new Map();
  for (const line of G.lines) {
    if (!line.active) continue;
    const seq = lineSeq(line);
    for(const id of new Set(seq)){
      if(!G.linesAt.has(id))G.linesAt.set(id,[]);
      G.linesAt.get(id).push(line);
    }
    if (line.loop && seq.length >= 3) {
      // 环线按实际开行方向建图：1 列为顺时针，增购后交替加入逆时针列车
      const dirs = new Set();
      line.trains.forEach(t => dirs.add(t.dir > 0 ? 1 : -1));
      if (!dirs.size) { dirs.add(1); dirs.add(-1); }
      for (let i = 0; i < seq.length; i++) {
        const a = seq[i], b = seq[(i + 1) % seq.length];
        const km = segmentInfo(a, b, G.cityId).km;
        if (dirs.has(1)) adj[a].push({ to: b, lineId: line.id, km });
        if (dirs.has(-1)) adj[b].push({ to: a, lineId: line.id, km });
        servedSet.add(a); servedSet.add(b);
      }
    } else {
      for (let i = 0; i < seq.length - 1; i++) {
        const a = seq[i], b = seq[i + 1];
        const km = segmentInfo(a, b, G.cityId).km;
        adj[a].push({ to: b, lineId: line.id, km });
        adj[b].push({ to: a, lineId: line.id, km });
        servedSet.add(a); servedSet.add(b);
      }
    }
  }
  G.adj = adj;
  G.servedSet = servedSet;

  const routes = {};
  for (const origin of Object.keys(adj)) {
    if (!adj[origin].length) continue;
    const dist = new Map(), prev = new Map(), pq = [];
    const startKey = origin + '|';
    dist.set(startKey, 0);
    pq.push({ key: startKey, d: 0, station: origin, line: '' });
    while (pq.length) {
      let bi = 0;
      for (let i = 1; i < pq.length; i++) if (pq[i].d < pq[bi].d) bi = i;
      const cur = pq.splice(bi, 1)[0];
      if (cur.d > (dist.get(cur.key) != null ? dist.get(cur.key) : Infinity) + 1e-9) continue;
      for (const e of adj[cur.station]) {
        if (e.to === origin) continue;
        const same = cur.line === e.lineId;
        const nd = cur.d + 0.9 + 0.018 * e.km + (cur.line && !same ? 1.0 : 0);
        const nk = e.to + '|' + e.lineId;
        const old = dist.get(nk) != null ? dist.get(nk) : Infinity;
        if (nd < old - 1e-9) {
          dist.set(nk, nd);
          prev.set(nk, { key: cur.key, station: e.to, line: e.lineId });
          pq.push({ key: nk, d: nd, station: e.to, line: e.lineId });
        }
      }
    }
    const best = {};
    for (const [key, d] of dist) {
      const sid = key.slice(0, key.indexOf('|'));
      if (sid === origin || sid === '') continue;
      if (!best[sid] || d < best[sid].d) best[sid] = { key, d };
    }
    routes[origin] = {};
    for (const dest of Object.keys(best)) {
      let k = best[dest].key;
      const st = [], ln = [];
      while (k && prev.has(k)) {
        const p = prev.get(k);
        st.push(p.station); ln.push(p.line);
        k = p.key;
      }
      st.push(origin); st.reverse(); ln.reverse();
      let dk = 0;
      for (let i = 0; i < st.length - 1; i++) dk += segmentInfo(st[i], st[i + 1], G.cityId).km;
      routes[origin][dest] = { stations: st, lines: ln, distKm: dk, cost: best[dest].d };
    }
  }
  G.routes = routes;

  reconcileTraffic();
  rebuildCommute();
  G.hotTimer = 0;
  rebuildHotCorridors();
}

function rebuildHotCorridors() {
  if (!G) return;
  const city = G.city, weekend = isWeekend(G.day);
  const list = [];
  const info = city.stations.map(s => {
    const f = demandFactors(s.type, G.hour, weekend);
    return { o: f.o, d: f.d, lvl: G.stationState[s.id].level };
  });
  const sameLinePairs = new Set();
  G.lines.forEach(l => {
    if (!l.active) return;
    const seq = lineSeq(l);
    for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) {
      sameLinePairs.add(seq[i] + '>' + seq[j]);
      sameLinePairs.add(seq[j] + '>' + seq[i]);
    }
  });
  for (let i = 0; i < city.stations.length; i++) {
    for (let j = i + 1; j < city.stations.length; j++) {
      const a = city.stations[i], b = city.stations[j];
      if (sameLinePairs.has(a.id + '>' + b.id)) continue;
      const dkm = Math.hypot(a.x - b.x, a.y - b.y) * KM_PER_PX;
      if (dkm < 2.2) continue;
      const fa = info[i], fb = info[j];
      let score = ((fa.o * fb.d) * (a.demand * (1 + 0.25 * (fa.lvl - 1))) + (fb.o * fa.d) * (b.demand * (1 + 0.25 * (fb.lvl - 1)))) / (1 + dkm / 15);
      if (a.type === 'hub' || b.type === 'hub') score *= 1.07;
      const reachable = !!(G.routes[a.id] && G.routes[a.id][b.id]);
      list.push({ a: a.id, b: b.id, score, tag: reachable ? 'transfer' : 'unserved' });
    }
  }
  list.sort((p, q) => q.score - p.score);
  G.hotCorridors = list.slice(0, 3);
  G.hotMax = G.hotCorridors.length ? G.hotCorridors[0].score : 1;
}

/* ------------------------- 乘客与列车 ------------------------- */
function spawnPassenger(origin, ss, weekend, env) {
  const routes = G.routes[origin.id];
  if (!routes) return;
  const destIds = Object.keys(routes);
  if (!destIds.length) return;
  const city = G.city;
  let total = 0;
  const cand = [];
  for (const did of destIds) {
    const d = city.stationMap[did];
    const f = demandFactors(d.type, G.hour, weekend);
    const dss = G.stationState[did];
    const km = routes[did].distKm;
    let w = Math.pow(d.demand, 0.9) * (1+benefit(dss).dest) * f.d * (1 + 0.15 * (dss.level - 1)) * Math.exp(-km / 26);
    if (km < 2) w *= 0.5;
    total += w;
    cand.push([did, w]);
  }
  if (total <= 0) return;
  let r = Math.random() * total, chosen = cand[cand.length - 1][0];
  for (const c of cand) { r -= c[1]; if (r <= 0) { chosen = c[0]; break; } }
  const route = routes[chosen];
  const fare = Math.round(260 + 14 * route.distKm);
  const rider = { id: G.nextRiderId++, dest: chosen, route, leg: 0, waitStart: G.clock, fare };
  ss.waiting.push(rider);
  ss.todayIn++;
  G.today.hourly[Math.min(23,Math.floor(G.hour))]++;
}

function extraTrainStart(line) {
  const n = lineSeq(line).length, k = line.trains.length;
  if (line.loop && n >= 3) {
    // 沿环线隔半圈错开投放，尽量不与其他列车挤在同一站
    const step = Math.floor(n / 2) + 1;
    let idx = (k * step) % n;
    if (idx === 0 && k > 0) idx = 1;
    return idx;
  }
  if (n <= 2) return k % 2 ? n - 1 : 0;
  if (k === 1) return n - 1;
  return 1 + ((k * 2) % (n - 2));
}
function addTrainToLine(line, startIdx, silent) {
  const n = lineSeq(line).length, k = line.trains.length;
  let idx = clamp(startIdx || 0, 0, n - 1);
  let dir = 1;
  if (line.loop && n >= 3) {
    // 环线列车永不折返：第 1、3、5…列顺时针，第 2、4、6…列逆时针
    dir = (k % 2 === 0) ? 1 : -1;
    if (k === 0) idx = 0;
  } else if (idx === n - 1) dir = -1;
  else if (idx > 0) dir = idx < n / 2 ? 1 : -1;
  const tr = {
    id: G.nextTrainId++, lineId: line.id, atIdx: idx, toIdx: idx, dir,
    state: 'dwell', dwell: STOP_TIME, progress: 0, riders: [], capacity: trainCapForLine(line)
  };
  line.trains.push(tr);
  if (!silent && k < duty(line)) boardTrain(tr, line, idx, true);
  return tr;
}
function boardTrain(train, line, idx, count) {
  if(train.retiring)return;
  const seq = lineSeq(line), n = seq.length;
  const loop = line.loop && n >= 3;
  let nextIdx;
  if (loop) nextIdx = (idx + train.dir + n) % n;
  else {
    nextIdx = idx + train.dir;
    if (nextIdx < 0 || nextIdx >= n) return;
  }
  const sid = seq[idx], nextSid = seq[nextIdx];
  const ss = G.stationState[sid];
  if (!ss || !ss.waiting.length) return;
  const waiting = ss.waiting;
  let i = 0;
  while (i < waiting.length && train.riders.length < train.capacity) {
    const r = waiting[i];
    if (r.route.lines[r.leg] === line.id && r.route.stations[r.leg + 1] === nextSid) {
      waiting.splice(i, 1);
      train.riders.push(r);
      if (count) {
        G.today.boarded++;
        const w = G.clock - r.waitStart;
        G.today.waitTotal += w;
        if (w > 6.5) G.today.longWait++;
      }
    } else i++;
  }
  if (count && train.riders.length >= train.capacity) {
    let left = 0;
    for (let j = 0; j < waiting.length; j++) {
      const r = waiting[j];
      if (r.route.lines[r.leg] === line.id && r.route.stations[r.leg + 1] === nextSid) left++;
    }
    G.today.leftBehind += left;
    ss.missed=(ss.missed||0)+left;
  }
}
function deliverRider(r, line, ss) {
  const rev = r.fare / 10000;
  G.cash += rev;
  G.today.revenue += rev;
  G.today.delivered++;
  if(r.commuter)G.today.arrived+=RIDERS_PER_TRIP;
  G.totalDelivered++;
  recordService(r.route);
  if (line) line.todayRiders = (line.todayRiders || 0) + 1;
  if (ss) ss.todayOut++;
}
function handleArrival(train, line, idx) {
  const seq = lineSeq(line);
  const sid = seq[idx];
  const loop = line.loop && seq.length >= 3;
  if (!loop) {
    if (idx === 0) train.dir = 1; else if (idx === seq.length - 1) train.dir = -1;
  }
  const ss = G.stationState[sid];
  if (train.riders.length) {
    const remain = [];
    for (const r of train.riders) {
      if (r.route.stations[r.leg + 1] === sid) {
        if (r.dest === sid) deliverRider(r, line, ss);
        else {
          r.leg++;
          if (r.route.lines[r.leg] === line.id) { remain.push(r); continue; }
          r.waitStart = G.clock;
          ss.waiting.push(r);
          G.today.transfers++;
          ss.changes=(ss.changes||0)+1;
        }
      } else remain.push(r);
    }
    train.riders = remain;
  }
}

function updateTrain(tr,line,dt){
  const seq=lineSeq(line),n=seq.length;
  if(n<2)return;
  // 跨越到站或发车时保留本步剩余时间，避免高倍速累计漂移。
  while(dt>1e-8){
    if(tr.state==='dwell'){
      const used=Math.min(dt,Math.max(0,tr.dwell));
      tr.dwell-=used;dt-=used;
      if(tr.dwell>1e-8)return;
      if(!line.loop){if(!tr.atIdx)tr.dir=1;else if(tr.atIdx===n-1)tr.dir=-1}
      tr.toIdx=(tr.atIdx+tr.dir+n)%n;
      boardTrain(tr,line,tr.atIdx,true);
      tr.progress=0;tr.state='moving';
      recordDeparture(line,tr,G.clock-dt);
    }else{
      const travel=runTime(seq[tr.atIdx],seq[tr.toIdx]);
      const used=Math.min(dt,Math.max(0,(1-tr.progress)*travel));
      tr.progress+=used/travel;dt-=used;
      if(tr.progress<1-1e-8)return;
      tr.atIdx=tr.toIdx;tr.progress=0;tr.state='dwell';tr.dwell=STOP_TIME;
      handleArrival(tr,line,tr.atIdx);
      if(tr.retiring&&!tr.riders.length){tr.parked=true;return}
    }
  }
}

/* ------------------------- 满意度与目标 ------------------------- */
function computeSatisfactionTarget() {
  const city = G.city;
  const served = servedList();
  // 自建站点模式按 20 座车站的理想覆盖规模衡量，避免「建一座通一座」让覆盖项虚高
  const coverBase = Math.max(city.stations.length, G.city.selfBuild ? 20 : 0);
  const coverage = coverBase ? Math.min(1, served.length / coverBase) : 0;
  let comfort = 0;
  served.forEach(s => { comfort += (G.stationState[s.id].level - 1) / 2; });
  comfort = served.length ? comfort / served.length : 0;
  const denom = Math.max(120, G.today.boarded);
  const pressure = (G.today.leftBehind + G.today.overflowHours * 0.22 + G.today.longWait * 0.35) / denom;
  const crowd = clamp(1 - pressure, 0.08, 1);
  const activeLines = G.lines.filter(l => l.active).length;
  let target = 32 + 31 * coverage + 31 * crowd + 6 * comfort + 8 * Math.min(1, activeLines / 4);
  // 正在站台上积压超员的即时惩罚
  let totalWait = 0, over = 0;
  served.forEach(s => {
    const ss = G.stationState[s.id];
    totalWait += ss.waiting.length;
    over += Math.max(0, ss.waiting.length - waitCap(ss.level));
  });
  if (totalWait > 0 && over > 0) target -= Math.min(6, (over / totalWait) * 8 + (over > 22 ? 1.5 : 0));
  return clamp(target, 10, 99);
}
function getGoalProgress() {
  if (!G) return [];
  const servedCount = G.servedSet.size;
  const sat = Math.round(G.satisfaction);
  return G.city.goals.map(g => {
    let cur;
    switch (g.type) {
      case 'lines': cur = G.lines.filter(l => l.active).length; break;
      case 'coverage': cur = servedCount; break;
      case 'riders': cur = G.avgRiders; break;
      case 'satisfaction': cur = sat; break;
      case 'stations': cur = G.city.stations.length; break;
      case 'custom': cur = G.city.stations.filter(s => s.custom).length; break;
      case 'variety': cur = new Set(servedList().map(s => s.type)).size; break;
      default: cur = 0;
    }
    return { id: g.id, type: g.type, label: g.label, target: g.target, unit: g.unit, cur, pct: clamp(cur / g.target, 0, 1), done: cur >= g.target };
  });
}
function nextMilestone() {
  return G.city.milestones.find(m => !G.claimed.includes(m.id)) || null;
}
function checkMilestones() {
  const city = G.city;
  for (const m of city.milestones) {
    if (G.claimed.includes(m.id)) continue;
    if (G.avgRiders >= m.riders) {
      G.claimed.push(m.id);
      G.cash += m.cash;
      toast('里程碑 · ' + m.title, m.note + ' 奖励 ' + fmtMoney(m.cash) + ' 已到账。', 'gold', 5600);
    }
  }
}
function checkGoals() {
  if (G.completed) return;
  const gs = getGoalProgress();
  if (gs.every(g => g.done)) {
    G.completed = true;
    G.cash += G.city.completionBonus || 0;
    G.pendingVictory = true;
  }
}

/* ------------------------- 每日结算与时间推进 ------------------------- */
function finishDay() {
  const city = G.city;
  const served = servedList();
  const landRevenue=develop(served);
  let commercial = landRevenue;
  served.forEach(s => { commercial += (G.stationState[s.id].level - 1) * 0.8; });
  const fares = G.today.revenue;
  const revenue = fares + commercial;

  const pausedCount = G.lines.filter(l => !l.active).length;
  const stationRate=0.9, stationCost=served.length*stationRate, idleCost=pausedCount*0.2;
  const expense = stationCost + G.today.trainCost + idleCost;
  const net = revenue - expense;
  G.cash = Math.max(0, G.cash + commercial - expense);
  const riders = G.today.delivered * RIDERS_PER_TRIP;
  const sat = Math.round(G.satisfaction);
  const rep = {
    day: G.day, riders, revenue, commercial, landRevenue, stationRate, stationCost, idleCost, trainCost:G.today.trainCost, hourly:G.today.hourly, fares, expense, net, satisfaction: sat, cash: G.cash,
    boarded: G.today.boarded, lines: G.lines.length, served: served.length, lineCount: G.lines.length
  };
  const commissioning = G.lines.filter(l => l.active && l.openCount && l.openCount < l.stationIds.length);
  // 经典成都的在建线路：每天推进工期，完工即首通段通车
  G.lines.filter(l => l.building).forEach(l => {
    l.buildLeft = Math.max(0, (l.buildLeft || 0) - 1);
    if (l.buildLeft === 0) openBuiltLine(l);
  });
  // 分期开通：剩余区间按天联调，到点全线贯通
  commissioning.forEach(l => {
    l.phaseLeft = Math.max(0, (l.phaseLeft || 0) - 1);
    if (l.phaseLeft === 0) {
      l.openCount = l.stationIds.length;
      rebuildRoutes(false);
      toast(`${l.no} 号线全线贯通`, `剩余区间完成联调，${l.stationIds.length} 座车站全部接入线网。`, 'success', 4600);
    }
  });
  refreshDisruption();
  G.history.push(rep);
  if (G.history.length > 40) G.history.shift();
  const recent = G.history.slice(-3);
  G.avgRiders = Math.round(recent.reduce((a, d) => a + d.riders, 0) / recent.length);
  G.bestDayRiders = Math.max(G.bestDayRiders || 0, riders);
  G.lastReport = rep;

  toast(`第 ${rep.day} 天 · 运营日报`,
    `客流 ${fmtWan(riders)} 人次 · 票务 ${fmtMoney(fares)}${commercial > 0.005 ? ' · 商业 ' + fmtMoney(commercial) : ''} · 成本 ${fmtMoney(expense)} · 净额 ${fmtSignedWan(net)}`,
    net >= 0 ? 'success' : 'warn', 5600);
  checkMilestones();
  checkGoals();

  // 进入新的一天
  G.day += 1;
  G.today = emptyToday();
  rebuildCommute();
  city.stations.forEach(s => {
    const ss = G.stationState[s.id];
    ss.todayIn = 0; ss.todayOut = 0; ss.changes=ss.missed=ss.overflow=0;
    G.spawnAcc[s.id] = 0;
  });
  G.lines.forEach(l => { l.todayRiders = 0; });
  rebuildHotCorridors();
  saveGame();
}

function simulate(dt) {
  if (!G) return;
  const dh = dt / HOUR_SECONDS;
  advanceSnow(dh);
  G.hour += dh;
  G.clock += dh;
  const weekend = isWeekend(G.day);
  const env = serviceEnvelope(G.hour), regional=conditions();
  // 1. 各站生成出行需求
  if (env > 0.02) {
    for (const st of G.city.stations) {
      const adj = G.adj[st.id];
      if (!adj || !adj.length) { G.spawnAcc[st.id] = 0; continue; }
      const ss = G.stationState[st.id];
      const f = demandFactors(st.type, G.hour, weekend);
      const rate = st.demand * (1+regional[climateAt(st.x,st.y)].lift/100) * (1+benefit(ss).origin) * f.o * (1 + 0.28 * (ss.level - 1)) * env * (G.disruptSet && G.disruptSet.has(st.id) ? 0.78 : 1);
      G.spawnAcc[st.id] = (G.spawnAcc[st.id] || 0) + rate * dh;
      let guard = 0;
      while (G.spawnAcc[st.id] >= 1 && guard++ < 24) {
        G.spawnAcc[st.id] -= 1;
        if (ss.waiting.length < 360) spawnPassenger(st, ss, weekend, env);
      }
    }
  }
  commuteStep(dh);
  // 2. 列车运行
  for (const line of G.lines) {
    if (!line.active) continue;
    dispatch(line,dh);
  }
  // 3. 站台积压统计与满意度
  let over = 0;
  for (const st of G.city.stations) {
    const ss = G.stationState[st.id];
    const cap = waitCap(ss.level);
    if (ss.waiting.length > cap) { over += ss.waiting.length - cap; ss.overflow=(ss.overflow||0)+(ss.waiting.length-cap)*dh; }
  }
  G.today.overflowHours += over * dh;
  const target = computeSatisfactionTarget();
  G.satisfaction += (target - G.satisfaction) * Math.min(1, dh * 0.42);
  // 4. 热门走廊更新
  G.hotTimer -= dh;
  if (G.hotTimer <= 0) { G.hotTimer = 0.4; rebuildHotCorridors(); }
  // 5. 跨日
  if (G.hour >= 24) {
    G.hour -= 24;
    finishDay();
  }
}

/* ============================ 玩家操作 ============================ */
function checkTutorial() {
  if (!G || G.tutorialDone) return;
  const totalExtra = G.lines.reduce((a, l) => a + Math.max(0, l.trains.length - 1), 0);
  let flags;
  if (G.city.selfBuild) {
    const customN = G.city.stations.filter(s => s.custom).length;
    // ① 开始连线 ② 亲手新建一座车站 ③ 已有线路且增购过列车 ④ 提速观察过高峰
    flags = [G.lines.length > 0 || !!G.draft, customN >= 1, G.lines.length >= 1 && totalExtra >= 1, G.tutorialSped];
  } else {
    flags = [G.lines.length > 0 || !!G.draft, G.lines.length >= 1, totalExtra >= 1, G.tutorialSped];
  }
  let newlyDone = false;
  for (let i = 0; i < 4; i++) {
    if (flags[i] && !G.tutSteps[i]) { G.tutSteps[i] = true; newlyDone = true; }
  }
  if (G.tutSteps.every(Boolean)) {
    G.tutorialDone = true;
    markTutorialSeen();
    if (newlyDone) toast('上手完成', G.city.selfBuild
      ? '接下来把这座大城连成一张网：既有站与自建站一起用，按功能区的潮汐互补安排线路，让各线列车数达到「建议运力」，再按「城市脉动」补齐热门方向。'
      : '接下来把整座城市连成一张网：让各线列车数达到「建议运力」，并按「城市脉动」补齐热门方向。', 'success', 4800);
    saveGame();
  }
  if (typeof updateTutorialUI === 'function') updateTutorialUI();
}
function currentTutStep() {
  if (!G || G.tutorialDone) return -1;
  for (let i = 0; i < 4; i++) if (!G.tutSteps[i]) return i;
  return -1;
}
/* ============================================================
   经典成都 · 现实线网蓝图（按真实成都地铁的编号 / 走向编排）
   站名取自本地图已有的地标站，走向与换乘关系贴近现实线网。
   ============================================================ */
function draftBlueprint(){
  const d=G?.draft;
  if(G.cityId!=='chengdu'||!d?.blueprint||d.no!==d.blueprint||d.blueprintIds!==d.ids.join(',')||d.loop!==d.geoLoop)return null;
  return {no:d.blueprint};
}
/* 可研评审：按沿线车站客流基数与枢纽数量预测日均客流，评级决定通车补贴 */
function lineForecast(ids, cityId, blueprint) {
  let sum = 0, hubs = 0;
  ids.forEach(id => {
    const st = G && G.city && G.city.stationMap[id];
    if (!st) return;
    sum += st.demand || 8;
    if (['hub','airport','commercial'].includes(st.type)) hubs++;
  });
  const daily = Math.round(sum * 220 * (1 + 0.08 * hubs) * (blueprint ? 1.12 : 1));
  const grade = daily >= 60000 ? 'A' : daily >= 30000 ? 'B' : 'C';
  return { daily, hubs, grade, subsidy: grade === 'A' ? 420 : grade === 'B' ? 210 : 70 };
}
/* 首通段：分期开通时只把前 openCount 座车站接入线网（往后追加，列车索引不变） */
function lineSeq(line) {
  const seq = line.stationIds;
  return (line.openCount && line.openCount < seq.length) ? seq.slice(0, line.openCount) : seq;
}
function phaseOpenCost(line) { return Math.max(80, Math.round((line.phaseLeft || 0) * 70)); }
function openFullLine(lineId) {
  const line = lineById(lineId || (G && G.selectedLine));
  if (!line || !line.openCount || line.openCount >= line.stationIds.length) return;
  const cost = phaseOpenCost(line);
  if (G.cash < cost) { toast('资金不足', `全线贯通需要 ${fmtMoney(cost)}，还差 ${fmtMoney(cost - G.cash)}。`, 'warn', 3000); return; }
  G.cash -= cost;
  line.extraSpent = (line.extraSpent || 0) + cost;
  line.openCount = line.stationIds.length;
  line.phaseLeft = 0;
  rebuildRoutes(false);
  toast(`${line.no} 号线全线贯通`, `剩余区间一次性开通，支付 ${fmtMoney(cost)} 赶工与联调费用。`, 'success', 4600);
  saveGame(); if (typeof syncUI === 'function') syncUI(true);
}
/* 施工围挡：在建线路沿线车站的出行需求短期下降 */
function refreshDisruption() {
  const set = new Set();
  (G ? G.lines.filter(l => l.building) : []).forEach(l => l.stationIds.forEach(id => set.add(id)));
  if (G) G.disruptSet = set;
  return set;
}

/* ------------------------- 线路编号、颜色与工期 ------------------------- */
function lineNoTaken(no, exceptId) {
  return !!(G && G.lines.some(l => l.no === no && l.id !== exceptId));
}
function suggestLineNo() {
  if (!G) return 1;
  return freeLineNo(0,1);
}
function freeLineNo(start,delta,except){
  const used=new Set(G.lines.filter(l=>l.id!==except).map(l=>l.no));
  let n=start;
  do {
    n+=delta;
    if(n<1)n=Math.max(start,G.lines.length)+1;
    if(!Number.isSafeInteger(n))n=delta>0?1:G.lines.length+1;
  }while(used.has(n));
  return n;
}
function setLineNo(lineId, no) {
  const line = lineById(lineId);
  no = Math.round(+no);
  if (!line || !(Number.isSafeInteger(no) && no >= 1)) return false;
  if (lineNoTaken(no, line.id)) { toast('编号已被占用', `${no} 号线已经存在，请换一个编号。`, 'warn', 2600); return false; }
  line.no = no;
  saveGame();
  if (typeof syncUI === 'function') syncUI(true);
  return true;
}
function setLineColor(lineId, color) {
  const line = lineById(lineId);
  if (!line || !color) return;
  line.color = color;
  saveGame();
  if (typeof syncUI === 'function') syncUI(true);
}
function setDraftNo(delta) {
  if (!G || !G.draft) return;
  const no=freeLineNo(G.draft.no||suggestLineNo(),delta);
  G.draft.no = no;
  G.draft.color = lineColorForNo(no, G.cityId);
  if (typeof updateDock === 'function') updateDock();
}
function setDraftColor(color) {
  if (!G || !G.draft || !color) return;
  G.draft.color = color;
  if (typeof updateDock === 'function') updateDock();
}
/* 直接输入 / 一键选择编号：比逐次加减快得多 */
function setDraftNoExact(no) {
  if (!G || !G.draft) return false;
  no = Math.round(+no);
  if (!(Number.isSafeInteger(no) && no >= 1)) { toast('编号无效', '线路编号需为正整数。', 'warn', 2400); return false; }
  if (lineNoTaken(no)) { toast('编号已被占用', `${no} 号线已经存在，请换一个编号。`, 'warn', 2600); return false; }
  G.draft.no = no;
  G.draft.color = lineColorForNo(no, G.cityId);
  if (typeof updateDock === 'function') updateDock();
  return true;
}
/* 经典成都：新建线路需要工期（按里程折算），自由地图即时通车 */
function buildDaysFor(km) { return Math.max(1, Math.round(km / 5)); }
function rushCostFor(line) { return Math.max(60, Math.round((line.buildLeft || 0) * 60)); }
function rushLine(lineId) {
  const line = lineById(lineId || (G && G.selectedLine));
  if (!line || !line.building) return;
  const cost = rushCostFor(line);
  if (G.cash < cost) { toast('资金不足', `赶工需要 ${fmtMoney(cost)}，还差 ${fmtMoney(cost - G.cash)}。`, 'warn', 3000); return; }
  G.cash -= cost;
  line.extraSpent = (line.extraSpent || 0) + cost;
  openBuiltLine(line);
  saveGame();
}
function openBuiltLine(line) {
  line.building = false; line.buildLeft = 0; line.active = true; line.openedDay = G.day;
  if (line.openCount && line.openCount < line.stationIds.length) {
    line.phaseLeft = Math.max(2, Math.ceil((line.stationIds.length - line.openCount) * 0.7));
  } else line.phaseLeft = 0;
  if (!line.trains.length) addTrainToLine(line, 0, true);
  rebuildRoutes(false);
  if (line.forecast && !line.forecastPaid) {
    G.cash += line.forecast.subsidy;
    line.forecastPaid = true;
    toast('可研补贴到账', `${line.no} 号线评审 ${line.forecast.grade} 级 · 预测 ${fmtWan(line.forecast.daily)} 人次/日，财政拨付 ${fmtMoney(line.forecast.subsidy)}。`, 'success', 4200);
  }
  toast(`${line.no} 号线首通段通车`, `先开通 ${lineSeq(line).length}/${line.stationIds.length} 座车站 · ${lineLengthKm(line).toFixed(1)} km · 预计 ${line.phaseLeft || 0} 天后全线贯通，也可付费提前贯通。`, 'success', 5200);
  refreshDisruption();
  checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
}

function startDraft(startId) {
  if (!G) return;
  if (G.planSite) { G.planSite = false; G.site = null; }
  if (G.ext) {
    toast('正在延伸线路', '请先完成或取消当前延伸，再规划新线路。', 'info', 2800);
    return;
  }
  if (G.draft) {
    if (startId) draftAddStation(startId);
    return;
  }
  const no0 = suggestLineNo();
  G.draft = { ids: startId ? [startId] : [], hover: null, loop: false, no: no0, color: lineColorForNo(no0, G.cityId) };
  G.selectedLine = null;
  G.selectedStation = null;
  G.confirmDemolishLine = null;
  G.highlightPair = null;
  checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
  if(!startId&&!G.lines.length&&starterStops().length===3)frameStops(starterStops().map(s=>s.id),0,160);
}
function draftAddStation(id) {
  if (!G || !G.draft) return;
  if (!G.city.stationMap[id]) return;
  const ids = G.draft.ids;
  const name = G.city.stationMap[id].name;
  if (G.draft.loop) {
    toast('环线已闭合', '按 Enter 或点「通车」完成环线；如需继续加站，请先「撤销一步」重新打开环线。', 'info', 3000);
    return;
  }
  if (ids.length && ids[ids.length - 1] === id) return;
  // 规划中再次点击起点：把 3 站以上的线路闭合成环线（终点可以与起点相同）
  if (ids.length >= 2 && id === ids[0]) {
    if (ids.length < 3) {
      toast('环线至少需要 3 站', '再增加一座车站后，再次点击起点即可闭合成环。', 'warn', 2800);
      return;
    }
    G.draft.loop = true;
    G.draft.hover = null;
    if (typeof updateDock === 'function') updateDock();
    if (typeof renderSidebar === 'function') renderSidebar();
    toast('环线已闭合', `已把「${name}」接回线路末端：按 Enter 或底部「通车」完成环线。`, 'info', 3200);
    return;
  }
  if (ids.includes(id)) {
    toast('不能重复经过', `「${name}」已经在这条线路上；只有起点可以在最后再次点击，用来闭合成环线。`, 'warn', 3200);
    return;
  }
  ids.push(id);
  checkTutorial();
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function draftUndo() {
  if (!G || !G.draft) return;
  G.draft.hover = null;
  if (G.draft.loop) {
    // 第一步撤销先打开环线，第二步再撤掉最后一站
    G.draft.loop = false;
    if (typeof updateDock === 'function') updateDock();
    if (typeof renderSidebar === 'function') renderSidebar();
    return;
  }
  if (G.draft.ids.length) G.draft.ids.pop();
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function cancelDraft() {
  if (!G || !G.draft) return;
  discardGeoDraft();
  G.draft = null;
  if (typeof syncUI === 'function') syncUI(true);
}
/* ------------------------- 既有线路延伸 ------------------------- */
function extensionCostFor(line, end, ids) {
  if (!ids || !ids.length) return { total: 0, km: 0 };
  const anchor = end === 'head' ? line.stationIds[0] : line.stationIds[line.stationIds.length - 1];
  // 起点延伸：由外向内为 ids[last] → … → ids[0] → anchor；终点延伸：anchor → ids[0] → …
  const seq = end === 'head' ? [...ids.slice().reverse(), anchor] : [anchor, ...ids];
  let total = 0, km = 0;
  for (let i = 0; i < seq.length - 1; i++) {
    const info = segmentInfo(seq[i], seq[i + 1], G.cityId);
    total += info.cost; km += info.km;
  }
  return { total, km };
}
function startExtend(lineId, end) {
  if (!G) return;
  const line = lineById(lineId || G.selectedLine);
  if (!line) return;
  if (G.planSite) { G.planSite = false; G.site = null; }
  if (line.loop) {
    toast('环线没有端点', `${line.no} 号线已经闭合成环，不能按起点或终点向外延伸。如需增加车站，可以拆除后重新规划。`, 'info', 4000);
    return;
  }
  if (G.draft) {
    toast('正在规划新线路', '请先按 Enter 通车，或点击底部「取消」，再延伸既有线路。', 'info', 3000);
    return;
  }
  if (G.ext) {
    toast('正在延伸线路', '请先完成或取消当前延伸。', 'info', 2600);
    return;
  }
  end = end === 'head' ? 'head' : 'tail';
  const seq = line.stationIds;
  const anchorId = end === 'head' ? seq[0] : seq[seq.length - 1];
  G.ext = { lineId: line.id, end, ids: [], hover: null };
  G.selectedLine = null;
  G.selectedStation = null;
  G.confirmDemolishLine = null;
  G.highlightPair = null;
  if (typeof syncUI === 'function') syncUI(true);
  toast(`延伸 ${line.no} 号线`, `点击「${G.city.stationMap[anchorId].name}」${end === 'head' ? '起点' : '终点'}外侧的车站，逐站延伸；按 Enter 或底部「确认延伸」完成。`, 'info', 4200);
}
function extTargetAnchorId(line, ext) {
  const ids = ext.ids;
  if (ids.length) return ids[ids.length - 1];
  return ext.end === 'head' ? line.stationIds[0] : line.stationIds[line.stationIds.length - 1];
}
function extAddStation(id) {
  if (!G || !G.ext) return;
  const line = lineById(G.ext.lineId);
  if (!line || !G.city.stationMap[id]) return;
  const name = G.city.stationMap[id].name;
  if (line.stationIds.includes(id)) {
    toast('已在当前线路', `「${name}」已经在这条线路上，不能重复加入。`, 'warn', 2800);
    return;
  }
  if (G.ext.ids.includes(id)) return;
  G.ext.ids.push(id);
  G.ext.hover = null;
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function extUndo() {
  if (!G || !G.ext) return;
  if (G.ext.ids.length) G.ext.ids.pop();
  G.ext.hover = null;
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function cancelExtension() {
  if (!G || !G.ext) return;
  const lineId = G.ext.lineId;
  G.ext = null;
  if (lineById(lineId)) G.selectedLine = lineId;
  if (typeof syncUI === 'function') syncUI(true);
}
function confirmExtension() {
  if (!G || !G.ext) return;
  const line = lineById(G.ext.lineId);
  if (!line) { G.ext = null; if (typeof syncUI === 'function') syncUI(true); return; }
  const ids = G.ext.ids, end = G.ext.end;
  if (!ids.length) {
    toast('还差一座新车站', '请点击端点外侧至少一座新车站，再确认延伸。', 'warn', 2800);
    return;
  }
  const info = extensionCostFor(line, end, ids);
  if (info.total > G.cash + 1e-6) {
    toast('资金不足', `本次延伸需要 ${fmtMoney(info.total)}，还差 ${fmtMoney(info.total - G.cash)}。可以少加几站，或改走更平缓的路线。`, 'warn', 4400);
    return;
  }
  const anchorId = end === 'head' ? line.stationIds[0] : line.stationIds[line.stationIds.length - 1];
  const anchorName = G.city.stationMap[anchorId].name;
  G.cash -= info.total;
  line.costPaid = (line.costPaid || 0) + info.total;
  const old = line.stationIds;
  // 全线已开通时延伸立即纳入运营。联调期间，前插不能挤掉原来的运营站点。
  if(line.openCount && (line.openCount===old.length || end==='head'))line.openCount+=ids.length;
  if (end === 'head') {
    const shift = ids.length;
    line.stationIds = [...ids.slice().reverse(), ...old];
    // 起点侧新增站后，原有列车索引整体后移；正停在旧起点的列车直接掉头开往新站
    line.trains.forEach(tr => {
      tr.atIdx += shift; tr.toIdx += shift;
      if (!tr.riders.length && tr.state === 'dwell' && tr.atIdx === shift) { tr.dir = -1; tr.toIdx = tr.atIdx; tr.progress = 0; }
    });
  } else {
    const oldLast = old.length - 1;
    line.stationIds = [...old, ...ids];
    // 正停在旧终点的列车直接向新终点方向发车
    line.trains.forEach(tr => {
      if (!tr.riders.length && tr.state === 'dwell' && tr.atIdx === oldLast) { tr.dir = 1; tr.toIdx = tr.atIdx; tr.progress = 0; }
    });
  }
  G.ext = null;
  G.selectedLine = line.id;
  G.selectedStation = null;
  G.confirmDemolishLine = null;
  rebuildRoutes(false);
  saveGame();
  checkTutorial();
  const rec = recommendedTrains(line);
  toast(`${line.no} 号线已延伸`, `从「${anchorName}」${end === 'head' ? '起点' : '终点'}侧新增 ${ids.length} 站，现为 ${line.stationIds.length} 站 / ${lineLengthKm(line).toFixed(1)} km。原有列车保留${line.trains.length < rec ? `，建议补足至 ${rec} 列` : ''}。`, 'success', 4800);
  if (typeof syncUI === 'function') syncUI(true);
}

function completeDraft() {
  if (!G || !G.draft) return;
  const ids = G.draft.ids;
  if (ids.length < 2) {
    toast('还差一座车站', '一条线路至少需要连接两座车站。', 'warn', 2600);
    return;
  }
  const isLoop = !!G.draft.loop;
  const bp = draftBlueprint();
  const raw = lineCostFor(ids, G.cityId, isLoop);
  const info = { ...raw, total: raw.total * (bp ? 0.90 : 1) };
  if (info.total > G.cash + 1e-6) {
    toast('资金不足', `本次${isLoop ? '环线' : '线路'}需要 ${fmtMoney(info.total)}，还差 ${fmtMoney(info.total - G.cash)}。可以减少车站，或改走更平缓的路线。`, 'warn', 4600);
    return;
  }
  G.cash -= info.total;
  let no = G.draft.no && !lineNoTaken(G.draft.no) ? G.draft.no : suggestLineNo();
  const color = G.draft.color || lineColorForNo(no, G.cityId);
  const seq = G.nextLineSeq = (G.nextLineSeq || 1) + 1;
  const needBuild = !G.city.selfBuild && G.cityId === 'chengdu';
  const days = needBuild ? Math.max(1, Math.round(buildDaysFor(info.km) * (bp ? 0.75 : 1))) : 0;
  const forecast = needBuild ? lineForecast(ids, G.cityId, bp) : null;
  const openCount = needBuild && !isLoop ? Math.min(ids.length, Math.max(3, Math.ceil(ids.length * 0.62))) : null;
  const line = {
    id: 'L' + (seq - 1), no, color,
    stationIds: [...ids], trains: [], active: !needBuild, building: needBuild, buildLeft: days, loop: isLoop, cars: 6, costPaid: info.total, extraSpent: 0,
    blueprint: bp ? bp.no : null, forecast, openCount, phaseLeft: 0,
    openedDay: G.day, todayRiders: 0
  };
  G.nextLineNo = Math.max(G.nextLineNo, no + 1);
  G.lines.push(line);
  if (!needBuild) addTrainToLine(line, 0, true);
  discardGeoDraft(ids);
  G.draft = null;
  G.selectedLine = line.id;
  G.selectedStation = null;
  G.highlightPair = null;
  rebuildRoutes(false);
  saveGame();
  if (needBuild) {
    toast(`${no} 号线开工`, `工期 ${days} 天 · 预计第 ${G.day + days} 天首通段通车（${openCount || ids.length}/${ids.length} 站）${forecast ? ` · 可研 ${forecast.grade} 级，预测 ${fmtWan(forecast.daily)} 人次/日，通车补贴 ${fmtMoney(forecast.subsidy)}` : ''}。施工围挡使沿线车站客流暂时下降。`, 'gold', 6200);
  } else if (isLoop) toast(`${no} 号线环线通车`, `环线闭合 · ${ids.length} 座车站 · ${info.km.toFixed(1)} km · 首列车按顺时针上线；增购列车会交替加入逆时针方向，实现双向绕环发车。`, 'success', 5200);
  else toast(`${no} 号线通车`, `${ids.length} 座车站 · ${info.km.toFixed(1)} km · 首列车已上线。点击线路可查看详情并增购列车。`, 'success', 4600);
  refreshDisruption();
  checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
  frameStops(ids,$('#detail-panel').offsetWidth+24,40);
}

/* ------------------------- 既有线路闭合成环 ------------------------- */
function closingInfoForLine(line) {
  if (!line || line.loop) return null;
  const seq = line.stationIds;
  if (seq.length < 3) return null;
  const info = segmentInfo(seq[seq.length - 1], seq[0], G.cityId);
  return { info, cost: closingSegmentCost(info), km: info.km };
}
function closeLoop(lineId) {
  if (!G) return;
  const line = lineById(lineId || G.selectedLine);
  if (!line) return;
  if (line.loop) { toast('已经是环线', `${line.no} 号线已闭合成环。`, 'info', 2400); return; }
  const cInfo = closingInfoForLine(line);
  if (!cInfo) {
    toast('至少需要 3 站', '线路目前不足 3 座车站，先用「从起点/终点延伸」补足后再闭合成环。', 'warn', 3400);
    return;
  }
  if (G.cash < cInfo.cost) {
    toast('资金不足', `闭合成环需要 ${fmtMoney(cInfo.cost)}，还差 ${fmtMoney(cInfo.cost - G.cash)}。`, 'warn', 3000);
    return;
  }
  const firstName = G.city.stationMap[line.stationIds[0]].name;
  const lastName = G.city.stationMap[line.stationIds[line.stationIds.length - 1]].name;
  G.cash -= cInfo.cost;
  line.costPaid = (line.costPaid || 0) + cInfo.cost;
  unloadFleet(line);
  line.loop = true;
  // 列车改为绕环运行：按顺、逆时针交替重新部署，原有站点与列车数量不变
  const count = line.trains.length;
  line.trains = [];
  for (let k = 0; k < count; k++) addTrainToLine(line, k === 0 ? 0 : extraTrainStart(line), true);
  G.confirmDemolishLine = null;
  G.selectedLine = line.id;
  G.selectedStation = null;
  rebuildRoutes(false);
  saveGame();
  const both = count >= 2;
  toast(`${line.no} 号线已闭合成环`, `新增「${lastName} ↔ ${firstName}」闭合区间（${cInfo.km.toFixed(1)} km），现为 ${line.stationIds.length} 站环线。列车已切换为绕环运行${both ? '，顺时针 / 逆时针双向发车' : '（再增购 1 列即可双向发车）'}，乘客正在重新规划路径。`, 'success', 5200);
  checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
}
function panelSigForSelection() {
  if (!G.selectedLine) return '';
  const l = lineById(G.selectedLine);
  if (!l) return '';
  return l;
}
function buyTrain() {
  if (!G) return;
  const line = lineById(G.selectedLine);
  if (!line) { toast('先选一条线路', '在左侧或地图上点击一条线路，再增购列车。', 'info', 2600); return; }
  if (line.trains.length >= MAX_TRAINS) { toast('列车已配满', `${line.no} 号线最多配置 ${MAX_TRAINS} 列列车。`, 'warn', 2600); return; }
  if (G.cash < TRAIN_COST) {
    toast('资金不足', `增购列车需要 ${fmtMoney(TRAIN_COST)}，还差 ${fmtMoney(TRAIN_COST - G.cash)}。`, 'warn', 3000);
    return;
  }
  const hadBothDirs = line.loop && line.trains.some(t => t.dir > 0) && line.trains.some(t => t.dir < 0);
  G.cash -= TRAIN_COST;
  line.extraSpent = (line.extraSpent || 0) + TRAIN_COST;
  addTrainToLine(line, extraTrainStart(line), false);
  const hasBothDirs = line.loop && line.trains.some(t => t.dir > 0) && line.trains.some(t => t.dir < 0);
  if (line.loop && !hadBothDirs && hasBothDirs) rebuildRoutes(false);
  saveGame();
  checkTutorial();
  const recN = recommendedTrains(line);
  if (line.loop && !hadBothDirs && hasBothDirs) {
    toast('增购列车 · 双向发车启用', `${line.no} 号线（环线）现共 ${line.trains.length} 列：顺时针与逆时针双向绕环发车已启用，乘客正在重新规划路径。建议配置 ${recN} 列。`, 'success', 4200);
  } else {
    toast('增购列车', `${line.no} 号线${line.loop ? '（环线）' : ''}新增 1 列列车，现共 ${line.trains.length} 列${line.trains.length < recN ? `，建议配置 ${recN} 列以应对高峰。` : '，已达建议运力。'}`, 'success', 3200);
  }
  if (typeof syncUI === 'function') syncUI(true);
}
function expandLine(lineId) {
  if (!G) return;
  const line = lineById(lineId || G.selectedLine);
  if (!line) return;
  if (line.cars === 8) { toast('已是 8 节编组', `${line.no} 号线已完成扩编，全线定员 ${trainCapForLine(line)} 人/列。`, 'info', 2600); return; }
  if (G.cash < EXPAND_COST) {
    toast('资金不足', `列车扩编需要 ${fmtMoney(EXPAND_COST)}，还差 ${fmtMoney(EXPAND_COST - G.cash)}。`, 'warn', 3000);
    return;
  }
  const oldCap = trainCapForLine(line);
  G.cash -= EXPAND_COST;
  line.costPaid = (line.costPaid || 0) + EXPAND_COST;
  line.cars = 8;
  const newCap = trainCapForLine(line);
  line.trains.forEach(tr => { tr.capacity = newCap; });
  G.selectedLine = line.id;
  G.confirmDemolishLine = null;
  saveGame();
  checkTutorial();
  toast(`${line.no} 号线完成扩编`, `6 节 → 8 节编组：全线定员 ${oldCap} → ${newCap} 人/列（+25%）。现有 ${line.trains.length} 列已同步扩编，后续增购列车也按 8 节编组上线。`, 'success', 4800);
  if (typeof syncUI === 'function') syncUI(true);
}

function toggleSelectedLine() {
  if (!G) return;
  const line = lineById(G.selectedLine);
  if (!line) return;
  line.active = !line.active;
  rebuildRoutes(false);
  saveGame();
  checkTutorial();
  toast(line.active ? '恢复运营' : '临时停运', line.active ? `${line.no} 号线已重新接入线网，乘客正在规划路径。` : `${line.no} 号线暂时停运，列车与线路保留，不参与客流路径。`, line.active ? 'info' : 'warn', 3200);
  if (typeof syncUI === 'function') syncUI(true);
}
function requestDemolish(lineId) {
  if (!G) return;
  lineId = lineId || G.selectedLine;
  if (!lineId) return;
  const now = performance.now();
  if (G.confirmDemolishLine === lineId && now < G.confirmUntil) {
    demolishLine(lineId);
    return;
  }
  G.confirmDemolishLine = lineId;
  G.confirmUntil = now + 4200;
  if (typeof syncUI === 'function') syncUI(true);
}
function demolishLine(lineId) {
  if (!G) return;
  const idx = G.lines.findIndex(l => l.id === lineId);
  if (idx < 0) return;
  const line = G.lines[idx];
  const refund = Math.round(((line.costPaid || 0) + (line.extraSpent || 0)) * 0.35);
  G.cash += refund;
  unloadFleet(line);
  G.lines.splice(idx, 1);
  G.confirmDemolishLine = null;
  if (G.selectedLine === lineId) { G.selectedLine = null; G.selectedStation = null; }
  rebuildRoutes(false);
  saveGame();
  toast(`${line.no} 号线已拆除`, `回收残值 ${fmtMoney(refund)}，线网已更新，乘客正在重新规划。`, 'info', 3400);
  checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
}
function upgradeStation(stationId) {
  if (!G) return;
  stationId = stationId || G.selectedStation;
  const st = G.city.stationMap[stationId];
  if (!st) return;
  const ss = G.stationState[stationId];
  if (ss.level >= 3) { toast('已是最高等级', `${st.name} 已是「城市客厅」。`, 'info', 2400); return; }
  const cost = UPGRADE_COSTS[ss.level - 1];
  if (G.cash < cost) {
    toast('资金不足', `升级需要 ${fmtMoney(cost)}，还差 ${fmtMoney(cost - G.cash)}。`, 'warn', 3000);
    return;
  }
  G.cash -= cost;
  ss.level++;
  saveGame();
  rebuildHotCorridors();
  toast('站点升级', `${st.name} 升级为「${STATION_LEVELS[ss.level - 1]}」：进站客流 +28%，候车容量 +22，站内商业 +0.8 万/日。`, 'success', 3800);
  if (typeof syncUI === 'function') syncUI(true);
}
function setSpeed(v) {
  if (!G) return;
  if (v === 0) G.paused = !G.paused;
  else {
    G.speed = v;
    G.paused = false;
    if (v >= 2) G.tutorialSped = true;
  }
  checkTutorial();
  if (typeof updateTopbar === 'function') updateTopbar();
}
function selectStation(id) {
  if (!G) return;
  G.planSite = false; G.site = null;
  G.selectedStation = id;
  G.selectedLine = null;
  G.confirmDemolishLine = null;
  G.confirmRemoveStation = null;
  G.highlightPair = null;
  if (typeof syncUI === 'function') syncUI(true);
}
function selectLine(id) {
  if (!G) return;
  if (!lineById(id)) return;
  G.planSite = false; G.site = null;
  G.selectedLine = id;
  G.selectedStation = null;
  G.confirmDemolishLine = null;
  G.confirmRemoveStation = null;
  G.highlightPair = null;
  if (typeof syncUI === 'function') syncUI(true);
}
function clearSelection() {
  if (!G) return;
  G.selectedStation = null;
  G.selectedLine = null;
  G.confirmDemolishLine = null;
  if (typeof syncUI === 'function') syncUI(true);
}

/* ============================ 视图与相机 ============================ */
const view = { w: 0, h: 0, dpr: 1 };
const cam = { x: 800, y: 520, zoom: 0.68, tx: 800, ty: 520, tzoom: 0.68, anim: false, userMoved: false };
const hover = { type: null, id: null };
let pointerWorld = { x: 0, y: 0 };
let pointerInside = false;
const drag = { active: false, moved: false, sx: 0, sy: 0, lx: 0, ly: 0, pid: null };

function freeRect() {
  const W = view.w, H = view.h;
  return { x: 318, y: 14, w: Math.max(200, W - 318 - 22), h: Math.max(200, H - 14 - 18) };
}
function worldToScreen(wx, wy) {
  const f = freeRect();
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  return { x: cx + (wx - cam.x) * cam.zoom, y: cy + (wy - cam.y) * cam.zoom };
}
function screenToWorld(sx, sy) {
  const f = freeRect();
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  return { x: cam.x + (sx - cx) / cam.zoom, y: cam.y + (sy - cy) / cam.zoom };
}
function camBounds() {
  const world = worldOf(G ? G.cityId : 'chengdu');
  const mx = Math.min(180, world.w * 0.125), my = Math.min(120, world.h * 0.115);
  return { x0: mx, x1: world.w - mx, y0: my, y1: world.h - my, cx: world.w / 2, cy: world.h / 2, w: world.w, h: world.h };
}
/* 依据当前缩放动态限制取景中心：放大后不允许把地图边缘拖进画面留白 */
function camLimitsFor(zoom) {
  const b = camBounds();
  const f = freeRect();
  const hw = f.w / 2 / zoom, hh = f.h / 2 / zoom;
  const x0 = Math.min(b.cx, hw), x1 = Math.max(b.cx, b.w - hw);
  const y0 = Math.min(b.cy, hh), y1 = Math.max(b.cy, b.h - hh);
  return { x0, x1, y0, y1, cx: b.cx, cy: b.cy, w: b.w, h: b.h };
}
function clampCam() {
  cam.zoom = clamp(cam.zoom, 0.12, 4.2);
  const lim = camLimitsFor(cam.zoom);
  cam.x = clamp(cam.x, lim.x0, lim.x1);
  cam.y = clamp(cam.y, lim.y0, lim.y1);
}
function fitCamera(instant) {
  const f = freeRect();
  const b = camBounds();
  const z = clamp(Math.min(f.w / b.w, f.h / b.h) * 0.97, 0.12, 4.2);
  cam.tzoom = z; cam.tx = b.cx; cam.ty = b.cy;
  cam.userMoved = false;
  if (instant) { cam.zoom = z; cam.x = b.cx; cam.y = b.cy; cam.anim = false; }
  else cam.anim = true;
}
function focusWorld(wx, wy, zoom) {
  const z = clamp(zoom, 0.12, 4.2);
  const lim = camLimitsFor(z);
  cam.tzoom = z;
  cam.tx = clamp(wx, lim.x0, lim.x1);
  cam.ty = clamp(wy, lim.y0, lim.y1);
  cam.anim = true;
  cam.userMoved = true;
}
function updateCamera(dt) {
  if (!cam.anim || drag.active) return;
  const k = 1 - Math.exp(-dt * 8.5);
  cam.x += (cam.tx - cam.x) * k;
  cam.y += (cam.ty - cam.y) * k;
  cam.zoom += (cam.tzoom - cam.zoom) * k;
  if (Math.abs(cam.x - cam.tx) < 0.4 && Math.abs(cam.y - cam.ty) < 0.4 && Math.abs(cam.zoom - cam.tzoom) < 0.0015) {
    cam.x = cam.tx; cam.y = cam.ty; cam.zoom = cam.tzoom; cam.anim = false;
  }
}
function zoomAt(sx, sy, factor) {
  if(G)G.watch=null;
  cam.anim = false;
  const f = freeRect();
  const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  const wx = cam.x + (sx - cx) / cam.zoom, wy = cam.y + (sy - cy) / cam.zoom;
  const nz = clamp(cam.zoom * factor, 0.12, 4.2);
  cam.zoom = nz;
  cam.x = wx - (sx - cx) / nz;
  cam.y = wy - (sy - cy) / nz;
  clampCam();
  cam.tx = cam.x; cam.ty = cam.y; cam.tzoom = cam.zoom;
  cam.userMoved = true;
}
function focusPair(aId, bId) {
  if (!G) return;
  const A = G.city.stationMap[aId], B = G.city.stationMap[bId];
  if (!A || !B) return;
  G.highlightPair = { a: aId, b: bId };
  G.highlightUntil = performance.now() + 11000;
  locateService(A,B);
}

/* ============================ 命中测试 ============================ */
function stationAt(sx, sy) {
  if (!G) return null;
  let best = null, bd = 12.5 * 12.5;
  for (const s of G.city.stations) {
    const p = worldToScreen(s.x, s.y);
    const d = (p.x - sx) * (p.x - sx) + (p.y - sy) * (p.y - sy);
    if (d < bd) { bd = d; best = s.id; }
  }
  return best;
}
function lineAt(sx, sy) {
  if (!G) return null;
  for (let li = G.lines.length - 1; li >= 0; li--) {
    const line = G.lines[li];
    const pts = line.stationIds.map(id => { const s = G.city.stationMap[id]; return worldToScreen(s.x, s.y); });
    if (line.loop && pts.length >= 3) pts.push(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      if (distToSegment(sx, sy, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y) < 7.5) return line.id;
    }
  }
  return null;
}
function updateHover(sx, sy) {
  const cvs = document.getElementById('game-canvas');
  if (!cvs) return;
  if (!G) { hover.type = null; hover.id = null; return; }
  if (G.planSite) {
    hover.type = null; hover.id = null;
    cvs.classList.add('crosshair'); cvs.classList.remove('pointer');
    return;
  }
  if (G.draft || G.ext) {
    const sid = stationAt(sx, sy);
    const plan = G.draft || G.ext;
    const ids = plan.ids;
    let cand = null;
    if (sid) {
      if (G.draft) {
        if (!G.draft.loop) {
          // 新站可接入；3 站以上时再次指向起点，可作为闭合成环的目标
          if (!ids.includes(sid)) cand = sid;
          else if (sid === ids[0] && ids.length >= 3) cand = sid;
        }
      } else {
        const line = lineById(G.ext.lineId);
        const blocked = line ? line.stationIds : [];
        if (!ids.includes(sid) && !blocked.includes(sid)) cand = sid;
      }
    }
    plan.hover = cand;
    hover.type = null; hover.id = null;
    cvs.classList.add('crosshair'); cvs.classList.remove('pointer');
    if (typeof updateDock === 'function') updateDock();
    return;
  }
  const s = stationAt(sx, sy);
  if (s) { hover.type = 'station'; hover.id = s; cvs.classList.add('pointer'); cvs.classList.remove('crosshair'); return; }
  const l = lineAt(sx, sy);
  if (l) { hover.type = 'line'; hover.id = l; cvs.classList.add('pointer'); cvs.classList.remove('crosshair'); return; }
  hover.type = null; hover.id = null;
  cvs.classList.remove('pointer', 'crosshair');
}

/* ============================ 地图渲染 ============================ */
function nightFactor(h) {
  if (h >= 18.4) return clamp((h - 18.4) / 2.3, 0, 1) * 0.82;
  if (h < 6.3) return 0.82 * clamp((6.3 - h) / 1.25 + 0.04, 0, 1);
  return 0;
}
function duskFactor(h) {
  return clamp(1 - Math.abs(h - 18.1) / 1.5, 0, 1);
}
function lineLoad(line) {
  if (!line.trains.length) return 0;
  let total = 0;
  for (const t of line.trains) total += t.riders.length / t.capacity;
  return total / Math.max(1,running(line));
}
function rectsOverlap(a, b) { return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]; }

const baseViewCache={tile:document.createElement('canvas')};
function paintBaseView(ctx,bg,world,tl,mw,mh){
  // 地图像一张铺开的图纸
  ctx.save();
  ctx.shadowColor = 'rgba(24,44,38,0.22)';
  ctx.shadowBlur = tl.x<0&&tl.y<0&&tl.x+mw>view.w&&tl.y+mh>view.h ? 0 : 34;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#f1ebdd';
  ctx.fillRect(tl.x, tl.y, mw, mh);
  ctx.restore();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const x=Math.max(0,tl.x),y=Math.max(0,tl.y);
  const width=Math.min(view.w,tl.x+mw)-x,height=Math.min(view.h,tl.y+mh)-y;
  const sx=bg.width/mw,sy=bg.height/mh;
  if(width>0&&height>0)ctx.drawImage(bg,(x-tl.x)*sx,(y-tl.y)*sy,width*sx,height*sy,x,y,width,height);
  drawCentralDetail(ctx,tl);
}
function render(now) {
  if (!G || !view.w) return;
  const cvs = document.getElementById('game-canvas');
  const ctx = cvs.getContext('2d');
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  ctx.clearRect(0, 0, view.w, view.h);
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(0, 0, view.w, view.h);

  const bg = getCityBackground(G.cityId);
  const world = worldOf(G.cityId);
  const tl = worldToScreen(0, 0), br = worldToScreen(world.w, world.h);
  const mw = br.x - tl.x, mh = br.y - tl.y;
  // 镜头静止时复用像素对齐的底图，动态光照、天气和线路独立绘制。
  const key=[tl.x,tl.y,mw,mh,cvs.width,cvs.height,view.dpr].join('/');
  if(cam.anim||drag.active||cvs.width*cvs.height>9000000){
    paintBaseView(ctx,bg,world,tl,mw,mh);
  }else{
    if(baseViewCache.bg!==bg||baseViewCache.key!==key){
      const tile=baseViewCache.tile;
      if(tile.width!==cvs.width)tile.width=cvs.width;
      if(tile.height!==cvs.height)tile.height=cvs.height;
      const c=tile.getContext('2d');
      c.setTransform(view.dpr,0,0,view.dpr,0,0);
      c.clearRect(0,0,view.w,view.h);
      paintBaseView(c,bg,world,tl,mw,mh);
      baseViewCache.bg=bg;baseViewCache.key=key;
    }
    ctx.save();ctx.resetTransform();ctx.drawImage(baseViewCache.tile,0,0);ctx.restore();
  }
  if(G.cityId!=='yunqi'&&cam.zoom*view.dpr>2&&Math.abs(cam.x-656)<view.w/cam.zoom+60&&Math.abs(cam.y-400)<view.h/cam.zoom+50){
    ctx.save();ctx.translate(tl.x,tl.y);ctx.scale(cam.zoom,cam.zoom);if(!districtImage(ctx,0))drawQingyang(ctx);ctx.restore();
  }
  drawSnow(ctx);
  developedBlocks(ctx,nightFactor(G.hour));
  if(G.cityId==='yunqi')drawSights(ctx,false);
  if(G.metro && (!['network','growth'].includes(G.tab)||G.draft||G.ext)){
    ctx.fillStyle='rgba(255,252,237,.26)';ctx.fillRect(tl.x,tl.y,mw,mh);
  }
  // 昼夜光影只压暗底图，线路与站点保持通明
  const nf = nightFactor(G.hour), df = duskFactor(G.hour);
  ctx.save();
  ctx.beginPath(); ctx.rect(tl.x, tl.y, mw, mh); ctx.clip();
  if (df > 0.01) { ctx.fillStyle = `rgba(242,140,74,${df * 0.075})`; ctx.fillRect(tl.x, tl.y, mw, mh); }
  if (nf > 0.01) { ctx.fillStyle = `rgba(16,30,72,${nf * (G.metro ? .79 : .44)})`; ctx.fillRect(tl.x, tl.y, mw, mh); }
  // 四角轻微暗角
  const vg = ctx.createRadialGradient(tl.x + mw / 2, tl.y + mh / 2, Math.min(mw, mh) * 0.38, tl.x + mw / 2, tl.y + mh / 2, Math.max(mw, mh) * 0.72);
  vg.addColorStop(0, 'rgba(20,40,35,0)'); vg.addColorStop(1, 'rgba(20,40,35,0.16)');
  ctx.fillStyle = vg; ctx.fillRect(tl.x, tl.y, mw, mh);
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,60,52,0.16)'; ctx.lineWidth = 1; ctx.strokeRect(tl.x - 0.5, tl.y - 0.5, mw + 1, mh + 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.2; ctx.strokeRect(tl.x + 1, tl.y + 1, mw - 2, mh - 2);

  const labelOcc = [];
  if (G.city.selfBuild && G.planSite) {
    // 选址模式：压淡底图细节，让彩色功能区成为主角
    ctx.save();
    ctx.fillStyle = 'rgba(244,238,226,0.32)';
    ctx.fillRect(tl.x, tl.y, mw, mh);
    ctx.restore();
  }
  if (G.city.selfBuild && (G.planSite||G.zoneFocus||G.showZones||G.cityId==='blank'&&cam.zoom<.65)) drawPlannerZones(ctx, now, nf);
  lightChengdu(ctx,nf);
  cityLights(ctx,nf);
  if(G.cityId==='yunqi'&&nf>.05)drawSights(ctx,true,nf);
  drawLivingCity(ctx,nf);
  ctx.save();ctx.beginPath();ctx.rect(tl.x,tl.y,mw,mh);ctx.clip();drawSky(ctx,now,nf);ctx.restore();
  if(G.railContrast){
    ctx.save();ctx.fillStyle=nf>.5?'rgba(18,38,52,.57)':'rgba(248,245,231,.64)';
    ctx.fillRect(tl.x,tl.y,mw,mh);ctx.restore();
  }
  drawCorridorHighlight(ctx, now);
  drawLines(ctx, now, nf);
  drawTrains(ctx, now, nf);
  drawDraft(ctx, now, nf);
  drawExt(ctx, now, nf);
  drawService(ctx,labelOcc);
  drawCommute(ctx,labelOcc);
  if (G.city.selfBuild && (G.planSite||G.zoneFocus||G.showZones||cam.zoom<(G.cityId==='yunqi' ? .42 : .65))) drawPlannerOverlayLabels(ctx, now, labelOcc);
  drawStationsBase(ctx, now, nf, labelOcc);
  if (G.city.selfBuild && G.flash) drawStationFlash(ctx, now);
  drawLineBadges(ctx, now, labelOcc);
  drawLabels(ctx, now, labelOcc);
  if (G.selectedStation) drawSelectedCallout(ctx, G.selectedStation);
  if (G.city.selfBuild) drawPlannerSitePreview(ctx, now);
}

function drawLines(ctx, now, nf) {
  const city = G.city;
  const w = clamp(4.4 + cam.zoom * 2.3, 5.2, 8.8);
  const lines=G.selectedLine ? [...G.lines].sort((a,b)=>Number(a.id===G.selectedLine)-Number(b.id===G.selectedLine)) : G.lines;
  lines.forEach(line => {
    const fullSeq = line.stationIds, seq = lineSeq(line);
    const pts = seq.map(id => { const s = city.stationMap[id]; return worldToScreen(s.x, s.y); });
    if (line.loop && pts.length >= 3) pts.push(pts[0]);
    if (pts.length < 2) return;
    const selected = G.selectedLine === line.id;
    const hovered = hover.type === 'line' && hover.id === line.id;
    const extending = !!G.ext && G.ext.lineId === line.id;
    const path = () => { ctx.beginPath(); pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }); };
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // 选中 / 悬停 / 延伸中光晕
    if (selected || hovered || extending) {
      const strong = selected || extending;
      ctx.strokeStyle = hexToRgba(line.color, strong ? 0.25 : 0.15);
      ctx.lineWidth = w + (strong ? 11 : 7);
      path(); ctx.stroke();
    }
    // 白色描边
    ctx.strokeStyle = line.active ? 'rgba(255,253,247,0.96)' : 'rgba(255,253,247,0.6)';
    ctx.lineWidth = w + 5;
    path(); ctx.stroke();
    // 未开通段（分期开通）：虚线浅色，标注后续区间
    if (line.openCount && line.openCount < fullSeq.length) {
      const rest = fullSeq.slice(line.openCount - 1).map(id => { const st = city.stationMap[id]; return worldToScreen(st.x, st.y); });
      if (line.loop && rest.length) rest.push(pts[0]);
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); rest.forEach((p, i2) => { if (i2 === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.strokeStyle = hexToRgba(line.color, 0.42); ctx.lineWidth = w * 0.55; ctx.stroke();
      ctx.restore();
    }
    // 线路色：建设中为浅色虚线，表示尚未开通
    ctx.strokeStyle = line.color;
    if (line.building) { ctx.setLineDash([9, 7]); ctx.globalAlpha = 0.62; }
    ctx.globalAlpha = line.active ? 1 : 0.45;
    ctx.lineWidth = w;
    if (!line.active) { ctx.setLineDash([0.5, w + 3.2]); }
    path(); ctx.stroke();
    if (line.building) { ctx.setLineDash([]); ctx.globalAlpha = 1; }
    ctx.restore();
  });
}

function drawTrainIcon(ctx, x, y, angle, color, load, active) {
  const L = clamp(17 + cam.zoom * 4.5, 18, 25);
  const h = 7.4;
  const carL = L * 0.455, gap = L * 0.09;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  ctx.globalAlpha = active ? 1 : 0.42;
  // 投影
  ctx.fillStyle = 'rgba(15,32,30,0.24)';
  ctx.beginPath(); ctx.roundRect(-L / 2 + 1.5, -h / 2 + 2.4, L, h, 3); ctx.fill();
  for (let i = 0; i < 2; i++) {
    const cx = -L / 2 + i * (carL + gap);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(cx, -h / 2, carL, h, 2.7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,253,247,0.96)'; ctx.lineWidth = 1.3; ctx.stroke();
    // 车窗
    ctx.fillStyle = 'rgba(255,253,247,0.86)';
    const wc = 3;
    for (let k = 0; k < 3; k++) {
      const wx = cx + carL * 0.16 + k * carL * 0.25;
      const ww = Math.max(2, carL * 0.15);
      ctx.beginPath(); ctx.roundRect(wx, -h * 0.22, ww, h * 0.44, 1); ctx.fill();
    }
  }
  // 车头灯
  ctx.fillStyle = '#fff7d9';
  ctx.beginPath(); ctx.arc(L / 2 - 2, 0, 1.25, 0, Math.PI * 2); ctx.fill();
  // 拥挤标记
  if (load >= 0.9) {
    ctx.fillStyle = '#e4573d';
    ctx.beginPath(); ctx.arc(0, -h / 2 - 4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}
function drawTrains(ctx, now, nf) {
  const city = G.city;
  for (const line of G.lines) {
    const seq = lineSeq(line);
    if (seq.length < 2) continue;
    for (const tr of line.trains) {
      if(tr.parked)continue;
      let px, py, ang;
      if (tr.state === 'moving') {
        const A = city.stationMap[seq[tr.atIdx]], B = city.stationMap[seq[tr.toIdx]];
        const a = worldToScreen(A.x, A.y), b = worldToScreen(B.x, B.y);
        px = lerp(a.x, b.x, tr.progress); py = lerp(a.y, b.y, tr.progress);
        ang = Math.atan2(b.y - a.y, b.x - a.x);
      } else {
        const A = city.stationMap[seq[tr.atIdx]];
        const a = worldToScreen(A.x, A.y);
        const loop = line.loop && seq.length >= 3;
        let ni;
        if (loop) ni = (tr.atIdx + tr.dir + seq.length) % seq.length;
        else { ni = tr.atIdx + tr.dir; if (ni < 0 || ni >= seq.length) ni = tr.atIdx - tr.dir; }
        const B = city.stationMap[seq[ni]];
        const b = worldToScreen(B.x, B.y);
        ang = Math.atan2(b.y - a.y, b.x - a.x);
        px = a.x + Math.cos(ang + Math.PI / 2) * 9.5;
        py = a.y + Math.sin(ang + Math.PI / 2) * 9.5;
      }
      drawTrainIcon(ctx, px, py, ang, line.color, tr.riders.length / tr.capacity, line.active);
    }
  }
}

function drawCorridorHighlight(ctx, now) {
  if (!G.highlightPair) return;
  if (now > G.highlightUntil) { G.highlightPair = null; return; }
  const A = G.city.stationMap[G.highlightPair.a], B = G.city.stationMap[G.highlightPair.b];
  if (!A || !B) return;
  const a = worldToScreen(A.x, A.y), b = worldToScreen(B.x, B.y);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const lift = clamp(len * 0.22, 26, 110);
  const nx = -dy / len, ny = dx / len;
  // 弧线向屏幕上方拱起
  let sign = 1;
  if (ny > 0) sign = -1;
  const cx = mx + nx * lift * sign, cy = my + ny * lift * sign;
  const life = clamp((G.highlightUntil - now) / 600, 0, 1);
  ctx.save();
  ctx.globalAlpha = life;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,252,244,0.9)'; ctx.lineWidth = 6.4;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
  ctx.strokeStyle = '#d99b34'; ctx.lineWidth = 3;
  ctx.setLineDash([3, 8]); ctx.lineDashOffset = -(now / 38) % 11;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cx, cy, b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  // 端点脉冲
  for (const p of [a, b]) {
    const r = 11 + 3.5 * Math.sin(now / 220);
    ctx.strokeStyle = 'rgba(224,160,50,0.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(224,160,50,0.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 10, 0, Math.PI * 2); ctx.stroke();
  }
  // 弧顶标签
  const tx = mx + nx * lift * 0.5 * sign, ty = my + ny * lift * 0.5 * sign;
  const text = `${A.name} → ${B.name} · 潜在客流`;
  ctx.font = '600 11.5px "PingFang SC","Hiragino Sans GB",sans-serif';
  const w = ctx.measureText(text).width + 22;
  let bx = clamp(tx - w / 2, 330, view.w - 24 - w), by = ty - 12;
  if (by < 12) by = 12;
  ctx.fillStyle = 'rgba(18,42,40,0.94)';
  ctx.beginPath(); ctx.roundRect(bx, by, w, 24, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(233,174,69,0.8)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#f6eddb'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + 12.5);
  ctx.restore();
}

function drawDraft(ctx, now, nf) {
  if (!G.draft) return;
  const city = G.city, draft = G.draft, ids = draft.ids, isLoop = !!draft.loop;
  const color = (G.draft && G.draft.color) || lineColorForNo(G.nextLineNo, G.cityId);
  const w = clamp(4.4 + cam.zoom * 2.3, 5.2, 8.8);
  const pts = ids.map(id => { const s = city.stationMap[id]; return worldToScreen(s.x, s.y); });
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const drawPts = (isLoop && pts.length >= 3) ? [...pts, pts[0]] : pts;
  if (drawPts.length >= 2) {
    ctx.strokeStyle = 'rgba(255,253,247,0.95)'; ctx.lineWidth = w + 5;
    ctx.beginPath(); drawPts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.globalAlpha = 0.98;ctx.setLineDash([12,13]);
    ctx.beginPath(); drawPts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.globalAlpha = 1;ctx.setLineDash([]);
  }
  if (isLoop && pts.length >= 3) {
    // 闭合段柔和光晕 + 环线标签
    const a = pts[pts.length - 1], b = pts[0];
    ctx.strokeStyle = 'rgba(233,174,69,0.30)'; ctx.lineWidth = w + 9;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const txt = '环线已闭合 · 末端接回起点';
    ctx.font = '600 10.5px "PingFang SC","Hiragino Sans GB",sans-serif';
    const tw = ctx.measureText(txt).width + 18;
    let lx = clamp(mx - tw / 2, 326, view.w - tw - 24), ly = clamp(my - 28, 12, view.h - 30);
    ctx.fillStyle = 'rgba(17,40,38,0.93)'; ctx.beginPath(); ctx.roundRect(lx, ly, tw, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(233,174,69,0.85)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f7edd3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, lx + tw / 2, ly + 11.3);
    ctx.restore();
    return;
  }
  const last = ids.length ? city.stationMap[ids[ids.length - 1]] : null;
  if (last) {
    const a = worldToScreen(last.x, last.y);
    const hovId = draft.hover;
    let target = null, targetScreen = null;
    if (hovId && city.stationMap[hovId]) {
      target = city.stationMap[hovId];
      targetScreen = worldToScreen(target.x, target.y);
    } else if (pointerInside && !drag.active) {
      targetScreen = worldToScreen(pointerWorld.x, pointerWorld.y);
    }
    if (targetScreen) {
      const isClose = !!(target && ids.length >= 3 && hovId === ids[0]);
      const costInfo = target ? segmentInfo(last.id, target.id, G.cityId) : null;
      // 虚线预览
      ctx.strokeStyle = 'rgba(255,253,247,0.82)'; ctx.lineWidth = w + 2.2; ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(targetScreen.x, targetScreen.y); ctx.stroke();
      ctx.strokeStyle = isClose ? '#d99b34' : color; ctx.lineWidth = Math.max(2.2, w * 0.62); ctx.globalAlpha = 0.88;
      ctx.setLineDash([1, 8]); ctx.lineDashOffset = -(now / 55) % 9;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(targetScreen.x, targetScreen.y); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
      if (target) {
        // 吸附光圈
        const r = 13 + 1.2 * Math.sin(now / 180);
        ctx.strokeStyle = 'rgba(255,253,247,0.9)'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(targetScreen.x, targetScreen.y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = isClose ? '#d99b34' : color; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(targetScreen.x, targetScreen.y, r, 0, Math.PI * 2); ctx.stroke();
        if (costInfo) {
          const curCost = lineCostFor(ids, G.cityId, false).total;
          const addCost = isClose ? closingSegmentCost(costInfo) : costInfo.cost;
          const over = curCost + addCost > G.cash + 1e-6;
          const txt = (isClose ? '点击起点闭合成环 · +' : '+') + `${fmtMoney(addCost)} · ${costInfo.km.toFixed(1)} km` + (costInfo.tags.length ? ' · ' + costInfo.tags.join(' / ') : ' · 平地');
          ctx.font = '600 10.5px "PingFang SC","Hiragino Sans GB",sans-serif';
          const tw = ctx.measureText(txt).width + 16;
          let lx = (a.x + targetScreen.x) / 2 - tw / 2, ly = (a.y + targetScreen.y) / 2 - 28;
          lx = clamp(lx, 326, view.w - tw - 24); ly = Math.max(12, ly);
          ctx.fillStyle = over ? 'rgba(120,38,26,0.94)' : 'rgba(17,40,38,0.92)';
          ctx.beginPath(); ctx.roundRect(lx, ly, tw, 21, 10.5); ctx.fill();
          ctx.strokeStyle = over ? 'rgba(241,143,120,0.8)' : 'rgba(233,174,69,0.55)'; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = over ? '#ffd9ce' : '#f5ead4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(txt, lx + tw / 2, ly + 11);
        }
      }
    }
  }
  ctx.restore();
}

function drawExt(ctx, now, nf) {
  if (!G.ext) return;
  const line = lineById(G.ext.lineId);
  if (!line) { G.ext = null; return; }
  const city = G.city, seq = line.stationIds, ext = G.ext, ids = ext.ids;
  const color = line.color;
  const w = clamp(4.4 + cam.zoom * 2.3, 5.2, 8.8);
  const anchorId = ext.end === 'head' ? seq[0] : seq[seq.length - 1];
  const anchor = city.stationMap[anchorId];
  const a = worldToScreen(anchor.x, anchor.y);
  const pts = ids.map(id => { const s = city.stationMap[id]; return worldToScreen(s.x, s.y); });
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 已选延伸段
  if (pts.length) {
    const chain = [a, ...pts];
    ctx.strokeStyle = 'rgba(255,253,247,0.95)'; ctx.lineWidth = w + 5;
    ctx.beginPath(); chain.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.strokeStyle = color; ctx.globalAlpha = 0.95; ctx.lineWidth = w;
    ctx.beginPath(); chain.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  const lastId = ids.length ? ids[ids.length - 1] : anchorId;
  const last = city.stationMap[lastId];
  const lp = worldToScreen(last.x, last.y);
  const hov = ext.hover;
  let targetS = null, targetId = null;
  if (hov && city.stationMap[hov]) {
    targetId = hov;
    const t = city.stationMap[hov];
    targetS = worldToScreen(t.x, t.y);
  } else if (pointerInside && !drag.active) {
    targetS = worldToScreen(pointerWorld.x, pointerWorld.y);
  }
  if (targetS) {
    ctx.strokeStyle = 'rgba(255,253,247,0.85)'; ctx.lineWidth = w + 2.2; ctx.globalAlpha = 0.72;
    ctx.beginPath(); ctx.moveTo(lp.x, lp.y); ctx.lineTo(targetS.x, targetS.y); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.2, w * 0.62); ctx.globalAlpha = 0.88;
    ctx.setLineDash([1, 8]); ctx.lineDashOffset = -(now / 55) % 9;
    ctx.beginPath(); ctx.moveTo(lp.x, lp.y); ctx.lineTo(targetS.x, targetS.y); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (targetId) {
      const r = 13 + 1.2 * Math.sin(now / 180);
      ctx.strokeStyle = 'rgba(255,253,247,0.94)'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(targetS.x, targetS.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.arc(targetS.x, targetS.y, r, 0, Math.PI * 2); ctx.stroke();
      const si = segmentInfo(lastId, targetId, G.cityId);
      const extInfo = extensionCostFor(line, ext.end, ids);
      const over = extInfo.total + si.cost > G.cash + 1e-6;
      const txt = `+${fmtMoney(si.cost)} · ${si.km.toFixed(1)} km` + (si.tags.length ? ' · ' + si.tags.join(' / ') : ' · 平地');
      ctx.font = '600 10.5px "PingFang SC","Hiragino Sans GB",sans-serif';
      const tw = ctx.measureText(txt).width + 16;
      let lx = (lp.x + targetS.x) / 2 - tw / 2, ly = (lp.y + targetS.y) / 2 - 28;
      lx = clamp(lx, 326, view.w - tw - 24); ly = Math.max(12, ly);
      ctx.fillStyle = over ? 'rgba(120,38,26,0.94)' : 'rgba(17,40,38,0.92)';
      ctx.beginPath(); ctx.roundRect(lx, ly, tw, 21, 10.5); ctx.fill();
      ctx.strokeStyle = over ? 'rgba(241,143,120,0.8)' : 'rgba(233,174,69,0.55)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = over ? '#ffd9ce' : '#f5ead4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, lx + tw / 2, ly + 11);
    }
  }
  // 端点脉冲环
  const rr = 13 + 2.2 * Math.sin(now / 210);
  ctx.strokeStyle = 'rgba(255,253,247,0.9)'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(a.x, a.y, rr + 2.4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(a.x, a.y, rr + 2.4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexToRgba(color, 0.35); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(a.x, a.y, rr + 9, 0, Math.PI * 2); ctx.stroke();
  // 端点提示胶囊
  const label = `${ext.end === 'head' ? '从起点' : '从终点'}「${anchor.name}」向外延伸`;
  ctx.font = '600 10.5px "PingFang SC","Hiragino Sans GB",sans-serif';
  const lw = ctx.measureText(label).width + 18;
  let bx = clamp(a.x - lw / 2, 330, view.w - lw - 24), by = a.y - 46;
  if (by < 12) by = a.y + 24;
  ctx.fillStyle = 'rgba(18,42,40,0.93)'; ctx.beginPath(); ctx.roundRect(bx, by, lw, 22, 11); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#f7f0e3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + lw / 2, by + 11.3);
  ctx.restore();
}

function drawStationsBase(ctx, now, nf, occ) {
  const city = G.city;
  const draftIds = G.draft ? G.draft.ids : [];
  const extIds = G.ext ? G.ext.ids : [];
  const plannedIds = draftIds.concat(extIds);
  const extLine = G.ext ? lineById(G.ext.lineId) : null;
  const draftColor = G.ext ? (extLine ? extLine.color : '#e9ae45') : ((G.draft && G.draft.color) || lineColorForNo(G.nextLineNo, G.cityId));
  const draftLast = draftIds.length ? draftIds[draftIds.length - 1] : null;
  // 夜间暖光
  if (nf > 0.16) {
    ctx.save();
    for (const s of city.stations) {
      const p = worldToScreen(s.x, s.y);
    if(p.x < -50 || p.x > view.w+50 || p.y < -50 || p.y > view.h+50)continue;
      const served = G.servedSet.has(s.id);
      const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, served ? 23 : 15);
      g.addColorStop(0, `rgba(255,216,140,${(served ? 0.38 : 0.2) * nf})`);
      g.addColorStop(1, 'rgba(255,216,140,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, served ? 23 : 15, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  const allActiveLines = G.lines.filter(l => l.active);
  for (const s of city.stations) {
    const p = worldToScreen(s.x, s.y);
    if(p.x < -50 || p.x > view.w+50 || p.y < -50 || p.y > view.h+50)continue;
    const lines = stationLines(s.id);
    const activeLines = lines.filter(l => l.active);
    const served = activeLines.length > 0;
    const anyLine = lines.length > 0;
    const inter = activeLines.length >= 2;
    const selected = G.selectedStation === s.id;
    const isHover = hover.type === 'station' && hover.id === s.id;
    const ss = G.stationState[s.id];
    let r = served ? 6.8 : 5.5;
    if(G.metro && cam.zoom>.44) r+=1.6;
    if (inter) r = 10;
    if (selected) r += 1.4;
    // 选中 / 规划末站脉冲
    if (selected || draftLast === s.id) {
      const rr = r + 7 + 2.4 * Math.sin(now / 230);
      ctx.strokeStyle = draftLast === s.id ? hexToRgba(draftColor, 0.55) : 'rgba(233,174,69,0.6)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    }
    if (isHover) {
      ctx.strokeStyle = 'rgba(233,174,69,0.9)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 4.5, 0, Math.PI * 2); ctx.stroke();
    }
    // 站点圆点阴影
    ctx.fillStyle = 'rgba(20,40,35,0.2)';
    ctx.beginPath(); ctx.arc(p.x + 0.8, p.y + 1.6, r + 0.8, 0, Math.PI * 2); ctx.fill();
    // 圆点主体
    ctx.fillStyle = '#fffdf7';
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
    if (inter) {
      ctx.strokeStyle = '#1a3330'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#1a3330';
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
      // 多条线路颜色小点外环
      activeLines.slice(0, 4).forEach((l, i) => {
        const a = -Math.PI / 2 + (i - (Math.min(activeLines.length, 4) - 1) / 2) * 0.7;
        ctx.fillStyle = l.color;
        ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * (r + 0.2), p.y + Math.sin(a) * (r + 0.2), 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 0.8; ctx.stroke();
      });
    } else if (served) {
      ctx.strokeStyle = activeLines[0].color; ctx.lineWidth = 3.1; ctx.stroke();
      ctx.fillStyle = '#fffdf7';
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
    } else if (anyLine) {
      // 仅停运线路经过
      ctx.strokeStyle = 'rgba(100,120,114,0.8)'; ctx.lineWidth = 2.2; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = TYPE_META[s.type].color; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.7, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    } else if (s.custom) {
      // 玩家亲手新建、尚未接入线路的车站：虚线外圈 + 功能区色心
      ctx.strokeStyle = TYPE_META[s.type].color; ctx.lineWidth = 2; ctx.setLineDash([2.4, 2]); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = TYPE_META[s.type].color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.strokeStyle = '#6e827d'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = TYPE_META[s.type].color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    // 规划中 / 延伸中的车站加一圈线路色描边
    if (plannedIds.includes(s.id)) {
      ctx.strokeStyle = draftColor; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 2.2, 0, Math.PI * 2); ctx.stroke();
    }
    if(draftIds.includes(s.id)&&cam.zoom>.48){
      ctx.save();ctx.fillStyle='#173937';ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#ffcf64';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='white';ctx.font='bold 11px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(draftIds.indexOf(s.id)+1,p.x,p.y+.5);ctx.restore();
    }
    // 站点升级标记：等级越高，圆点左侧的金色小徽记越多
    if (ss.level > 1) {
      for (let k = 0; k < ss.level - 1; k++) {
        const a = Math.PI * 0.78 + k * 0.52;
        const gx = p.x + Math.cos(a) * (r + 4.6), gy = p.y + Math.sin(a) * (r + 4.6);
        ctx.fillStyle = '#e9ae45';
        ctx.beginPath(); ctx.arc(gx, gy, 2.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    // 候车乘客小点
    const n = ss.waiting.length;
    if (n > 0) {
      const show = Math.min(n, 8);
      const overCap = n > waitCap(ss.level);
      for (let k = 0; k < show; k++) {
        const a = -0.68 + (k - (show - 1) / 2) * 0.155;
        const dx = p.x + Math.cos(a) * 14.2, dy = p.y + Math.sin(a) * 14.2;
        ctx.fillStyle = overCap ? '#e4573d' : '#eeb142';
        ctx.beginPath(); ctx.arc(dx, dy, 2.05, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,253,247,0.9)'; ctx.lineWidth = 0.9; ctx.stroke();
      }
    }
    const ext = (n > 2 || selected) ? 17 : 10;
    occ.push({ box: [p.x - ext, p.y - ext, p.x + ext, p.y + ext], id: s.id });
  }
}

function drawLineBadges(ctx, now, occ) {
  const city = G.city;
  for (const line of G.lines) {
    const seq = lineSeq(line);
    if (seq.length < 2) continue;
    // 选择最长的一段放线路号牌（环线包含首尾闭合段）
    const edgeCount = (line.loop && seq.length >= 3) ? seq.length : seq.length - 1;
    let best = 0, bl = -1;
    for (let i = 0; i < edgeCount; i++) {
      const A = city.stationMap[seq[i]], B = city.stationMap[seq[(i + 1) % seq.length]];
      const l = Math.hypot(A.x - B.x, A.y - B.y);
      if (l > bl) { bl = l; best = i; }
    }
    const A = city.stationMap[seq[best]], B = city.stationMap[seq[(best + 1) % seq.length]];
    const a = worldToScreen(A.x, A.y), b = worldToScreen(B.x, B.y);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    // 向屏幕上方一侧偏移
    let nx = -dy / len, ny = dx / len;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const ox = mx + nx * 13, oy = my + ny * 13;
    if (ox < 324 || ox > view.w - 24 || oy < 10 || oy > view.h - 10) continue;
    if (occ.some(o => { const r = o.box; return ox > r[0] - 8 && ox < r[2] + 8 && oy > r[1] - 8 && oy < r[3] + 8; })) {
      // 若与站点冲突则不画
      continue;
    }
    ctx.save();
    ctx.fillStyle = line.active ? line.color : 'rgba(110,128,123,0.75)';
    ctx.beginPath(); ctx.arc(ox, oy, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fffdf8'; ctx.font = '800 10.5px "DIN Alternate","Avenir Next",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(line.no), ox, oy + 0.6);
    ctx.restore();
    occ.push({ box: [ox - 9, oy - 9, ox + 9, oy + 9], id: null });
  }
}

// 线段和留有轨道宽度的文字框做分离轴检测。
function railTouches(box,[a,b]){
  const x=(box[0]+box[2]-a.x-b.x)*.5,y=(box[1]+box[3]-a.y-b.y)*.5;
  const dx=b.x-a.x,dy=b.y-a.y,w=(box[2]-box[0])/2+8,h=(box[3]-box[1])/2+8;
  return Math.abs(x)<=w+Math.abs(dx)/2 && Math.abs(y)<=h+Math.abs(dy)/2 &&
    Math.abs(x*dy-y*dx)<=w*Math.abs(dy)+h*Math.abs(dx);
}
function drawLabels(ctx, now, occ) {
  const rails=[];
  for(const line of G.lines){
    const pts=line.stationIds.map(id=>{const s=G.city.stationMap[id];return worldToScreen(s.x,s.y)});
    if(line.loop)pts.push(pts[0]);
    for(let i=1;i<pts.length;i++)rails.push([pts[i-1],pts[i]]);
  }
  const city = G.city;
  const draftIds = (G.draft ? G.draft.ids : []).concat(G.ext ? G.ext.ids : []);
  const extLine = G.ext ? lineById(G.ext.lineId) : null;
  const extAnchor = G.ext && extLine ? (G.ext.end === 'head' ? extLine.stationIds[0] : extLine.stationIds[extLine.stationIds.length - 1]) : null;
  const hl = (G.highlightPair && now < G.highlightUntil) ? [G.highlightPair.a, G.highlightPair.b] : [];
  const zoom = cam.zoom;
  const fontSize = G.metro && zoom>.42 ? 13 : zoom > 1.2 ? 11.8 : 11;
  const showAll = zoom >= 0.54;
  const items = [];
  for (const s of city.stations) {
    if (G.selectedStation === s.id) continue;
    if (G.tracking && [G.jobs[G.jobIndex].a,G.jobs[G.jobIndex].b].includes(s)) continue;
    const p = worldToScreen(s.x, s.y);
    if(p.x < -50 || p.x > view.w+50 || p.y < -50 || p.y > view.h+50)continue;
    const active = stationLines(s.id).filter(l => l.active);
    const served = active.length > 0;
    const inter = active.length >= 2;
    const isDraft = draftIds.includes(s.id);
    const isHover = (hover.type === 'station' && hover.id === s.id) || (G.draft && G.draft.hover === s.id) || (G.ext && G.ext.hover === s.id);
    const isHL = hl.includes(s.id);
    const isExtAnchor = extAnchor === s.id;
    let pr = 10 + s.demand * 0.2;
    if (served) pr += 8;
    if (inter) pr += 48;
    if (isHL) pr += 36;
    if (isExtAnchor) pr += 48;
    if (isDraft) pr += 40;
    if (isHover) pr += 32;
    if (s.type === 'hub') pr += 10;
    if (!showAll && !(pr >= 30 || isHover || isDraft || isHL || inter)) continue;
    items.push({ s, p, served, inter, isDraft, isHover, isHL, pr, bold: s.type === 'hub' || inter, busy: G.stationState[s.id].waiting.length > 2 });
  }
  items.sort((a, b) => b.pr - a.pr);
  const H = 14;
  ctx.save();
  ctx.textBaseline = 'middle';
  for (const it of items) {
    const name = it.s.name;
    const fw = it.bold || it.isHover ? 700 : 600;
    ctx.font = `${fw} ${fontSize}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    const w = ctx.measureText(name).width;
    const x = it.p.x, y = it.p.y;
    const pad=it.inter?24:it.isDraft||it.served?18:10;
    const C = {
      r:  { box: [x + pad, y - H / 2, x + pad + w, y + H / 2], tx: x + pad, ty: y, align: 'left' },
      l:  { box: [x - pad - w, y - H / 2, x - pad, y + H / 2], tx: x - pad, ty: y, align: 'right' },
      t:  { box: [x - w / 2, y - pad - H, x + w / 2, y - pad], tx: x, ty: y - pad - H / 2, align: 'center' },
      b:  { box: [x - w / 2, y + pad, x + w / 2, y + pad + H], tx: x, ty: y + pad + H / 2, align: 'center' },
      tr: { box: [x + 8, y - 9 - H, x + 8 + w, y - 9], tx: x + 8, ty: y - 9 - H / 2, align: 'left' },
      br: { box: [x + 8, y + 9, x + 8 + w, y + 9 + H], tx: x + 8, ty: y + 9 + H / 2, align: 'left' },
      tl: { box: [x - 8 - w, y - 9 - H, x - 8, y - 9], tx: x - 8, ty: y - 9 - H / 2, align: 'right' },
      bl: { box: [x - 8 - w, y + 9, x - 8, y + 9 + H], tx: x - 8, ty: y + 9 + H / 2, align: 'right' }
    };
    const order = it.isDraft||it.served ? ['t','b','r','l','tl','tr','br','bl'] : it.busy ? ['l', 'b', 't', 'bl', 'br', 'tl', 'tr', 'r'] : ['r', 'l', 't', 'b', 'tr', 'br', 'tl', 'bl'];
    if(it.inter){
      // 多条线向外放射时，在夹角里寻找第二圈空位。
      for(const dx of [-1,1])for(const dy of [-1,1]){
        const key='outer'+dx+dy,tx=x+dx*23,ty=y+dy*39;
        C[key]={box:[tx+(dx<0?-w:0),ty-H/2,tx+(dx>0?w:0),ty+H/2],tx,ty,align:dx<0?'right':'left',leader:true};
        order.push(key);
      }
    }
    let chosen = null, best=Infinity;
    const nearby=rails.filter(r=>railTouches([x-w-35,y-50,x+w+35,y+50],r));
    for (const key of order) {
      const c = C[key];
      const b = [c.box[0] - 1.5, c.box[1] - 1.5, c.box[2] + 1.5, c.box[3] + 1.5];
      if(b[0]<freeRect().x+3||b[1]<4||b[2]>view.w-4||b[3]>view.h-4)continue;
      if (occ.some(o => o.id !== it.s.id && rectsOverlap(b, o.box))) continue;
      let hits=0;
      for(const r of nearby)if(railTouches(b,r))hits++;
      if(hits>=best)continue;
      best=hits;chosen = { ...c, eb: b };
      if(!hits)break;
    }
    if (!chosen || best && !it.served && !it.isDraft && !it.isHover && !it.isHL) continue;
    if(it.isDraft||it.served||(G.metro && zoom>.42)){
      const [x0,y0,x1,y1]=chosen.eb;
      if(chosen.leader){
        const dx=chosen.tx-x,dy=chosen.ty-y;
        ctx.beginPath();ctx.moveTo(x+dx*.28,y+dy*.28);ctx.lineTo(chosen.tx,chosen.ty);
        ctx.lineWidth=3;ctx.strokeStyle='#fffae9';ctx.stroke();
        ctx.lineWidth=1.4;ctx.strokeStyle='#202835';ctx.stroke();
      }
      ctx.fillStyle=it.isDraft?'#ffd16a':it.inter?'#202835':it.served?'#103f41f5':'#fffef2f5';
      ctx.beginPath();ctx.roundRect(x0-3,y0-3,x1-x0+6,y1-y0+6,5);ctx.fill();
      if(it.inter){ctx.lineWidth=1.6;ctx.strokeStyle='#ffda81';ctx.stroke()}
      ctx.textAlign=chosen.align;ctx.fillStyle=it.served&&!it.isDraft?'#ffffff':'#163c3c';
      ctx.fillText(name,chosen.tx,chosen.ty+.5);
      occ.push({box:[x0-3,y0-3,x1+3,y1+3],id:it.s.id});
      continue;
    }
    ctx.textAlign = chosen.align;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = it.isHL ? 'rgba(255,245,214,0.95)' : 'rgba(253,249,241,0.94)';
    ctx.strokeText(name, chosen.tx, chosen.ty + 0.5);
    ctx.fillStyle = it.isHover ? '#0f2725' : (it.served || it.isDraft ? 'rgba(22,43,40,0.96)' : 'rgba(50,71,66,0.86)');
    ctx.fillText(name, chosen.tx, chosen.ty + 0.5);
    occ.push({ box: chosen.eb, id: it.s.id });
  }
  ctx.restore();
}

function drawSelectedCallout(ctx, id) {
  const s = G.city.stationMap[id];
  if (!s) return;
  const p = worldToScreen(s.x, s.y);
  const name = s.name;
  ctx.save();
  ctx.font = '700 12px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const w = ctx.measureText(name).width + 22;
  const h = 25;
  let bx = p.x + 14, by = p.y - 35;
  if (bx + w > view.w - 10) bx = p.x - 14 - w;
  if (by < 8) by = p.y + 16;
  if (by + h > view.h - 8) by = view.h - 8 - h;
  // 小尖角
  ctx.fillStyle = '#132b2a';
  ctx.beginPath();
  ctx.moveTo(p.x + (bx > p.x ? -5 : 5), by + h - 2);
  ctx.lineTo(p.x + (bx > p.x ? 6 : -6), by + h + (by > p.y ? -4 : 4));
  ctx.lineTo(p.x + (bx > p.x ? 8 : -8), by + h - 12);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(bx, by, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(233,174,69,0.7)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#f8f1e3'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(name, bx + 11, by + h / 2 + 0.5);
  ctx.restore();
}
