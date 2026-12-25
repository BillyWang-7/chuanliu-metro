/* ============================================================
   自由大城（既有站 + 自建站）：功能区 / 地名 / 片区 / 选址判定
   ============================================================ */
'use strict';

const PLANNER_STATION_BASE = 46;   // 万元：自建站基础土地与建设费
const PLANNER_MAX_STATIONS = 160;   // 车站总数上限（含既有站，防止地图与存档无限膨胀）
const PLANNER_MIN_SPACING = 34;    // 世界像素：最近站距（约 1.3 km）

const PLANNER_LEGEND = [
  { type: 'commercial',  label: '商业圈' },
  { type: 'residential', label: '居住社区' },
  { type: 'office',      label: '商务办公' },
  { type: 'university',  label: '科教高校' },
  { type: 'tourism',     label: '文旅景区' },
  { type: 'leisure',     label: '休闲生态' },
  { type: 'hub',         label: '交通门户' },
  { type: 'airport',     label: '航空门户' },
  { type: 'suburb',      label: '近郊新城' }
];

const PLANNER_TYPE_PROFILE = {
  commercial:  '午后与夜晚最旺，周末客流还会再涨一截',
  residential: '早出晚归的潮汐特征最明显',
  office:      '早高峰集中进站、晚高峰集中出站',
  university:  '上下课与周末出行扎堆，寒暑假略淡',
  tourism:     '午后到夜间游客最密，周末更旺',
  leisure:     '午后与周末最热闹，适合家庭出游',
  hub:         '全天到发客流叠加，早晚高峰都忙',
  airport:     '商旅与接送机客流全天不断，大件行李多',
  suburb:      '以早晚通勤为主，平峰较淡'
};

/* ------------------------- 功能区定义 -------------------------
   cx/cy/rx/ry 为世界坐标；tier 1 = 城市级核心功能区，2 = 片区级 */
/* 山海云栖的功能区：从西部雪域到东海群岛，覆盖一整片虚构国土。
   Z(id, 名称, 类型, x, y, 半径x, 半径y, 级别, 客流基数, 地价系数, 简称) */
const Z = (id, name, type, cx, cy, rx, ry, tier, demand, cost, short, scale) => ({
  id, name, type, cx, cy, rx, ry, tier, demand, cost, short,
  scale: scale || 0,   // 机场规模：1 通航 / 2 支线 / 3 国际枢纽（多跑道 + 大航站楼）
  rot: ((id.length % 5) - 2) * 0.02, places: [short]
});
const PLANNER_ZONE_DEFS = [
  // 西部雪域 · 高原
  Z('bingchuan','冰川之门','tourism',320,430,88,62,2,12,0.95,'冰川门'),
  Z('xueyu','雪域新城','residential',540,650,100,72,1,15,1.05,'雪域城'),
  Z('muchang','高原牧场','leisure',800,430,92,64,2,9,0.78,'牧场'),
  Z('yanchi','镜像盐湖','leisure',450,1080,96,58,2,10,0.85,'盐湖'),
  Z('xueling','雪岭口岸','hub',270,890,76,56,2,11,0.92,'雪岭关'),
  Z('guangfu','高原光伏城','office',880,1200,88,60,2,10,0.88,'光伏城'),
  Z('xiagu','峡谷温泉','leisure',1130,570,78,56,2,11,0.92,'峡谷泉'),
  Z('xueshan','雪山观景台','tourism',650,270,84,56,1,13,1.00,'雪山顶'),
  // 北部草原 · 森林
  Z('youshan','云杉林海','leisure',1370,350,94,66,2,10,0.82,'林海'),
  Z('caoyuan','风吹草原','leisure',1780,540,110,74,1,11,0.80,'草原'),
  Z('fengdian','北岭风电场','office',2180,340,90,62,2,10,0.90,'风电城'),
  Z('mudu','牧都新城','residential',1990,900,96,68,2,11,0.86,'牧都'),
  Z('senlinhu','森林湖','tourism',1520,1120,88,60,2,10,0.84,'森林湖'),
  Z('beijiang','北疆门户','hub',2520,640,82,58,2,12,1.00,'北疆关'),
  Z('baihua','白桦林','leisure',1690,1260,86,58,2,9,0.80,'白桦林'),
  Z('machang','马场小镇','tourism',2310,1070,78,54,2,10,0.85,'马场'),
  // 戈壁 · 绿洲
  Z('luzhou','沙海绿洲','residential',960,3250,92,64,2,11,0.86,'绿洲城'),
  Z('gobi','戈壁光伏港','office',1280,3720,94,64,2,11,0.90,'光伏港'),
  Z('shamo','沙漠公园','tourism',800,3930,100,66,2,10,0.82,'沙海'),
  Z('huyang','胡杨林','leisure',1480,4160,86,58,2,9,0.80,'胡杨林'),
  Z('silu','丝路驿站','tourism',1060,2910,80,56,2,11,0.88,'驿站'),
  Z('kuangye','矿产新城','office',1630,3310,90,62,2,12,0.98,'矿业城'),
  // 云栖核心 · 老城与滨江
  Z('zhonglou','老城钟楼','commercial',2390,2050,86,62,1,18,1.35,'钟楼'),
  Z('chenghuang','城隍庙市','tourism',2260,2210,72,52,2,13,1.08,'城隍庙'),
  Z('xidajie','西大街','residential',2190,1980,72,52,2,11,1.00,'西大街'),
  Z('wangjiang','望江门','residential',2490,1930,72,52,2,12,1.05,'望江门'),
  Z('shimin','市民中心','hub',2680,2020,88,64,1,18,1.32,'市民中心'),
  Z('binjiang','滨江塔','office',2760,2110,80,58,1,17,1.30,'滨江塔'),
  Z('jinrongjie','金融街','office',2650,1880,76,54,2,16,1.25,'金融街'),
  Z('yishu','艺术中心','commercial',2820,2000,76,54,2,14,1.18,'艺术中心'),
  Z('jiangdong','江东嘴','office',2900,1980,82,58,2,17,1.22,'江东嘴'),
  Z('daxue','大学城','university',2060,2350,104,74,1,16,1.12,'大学城'),
  Z('shida','师大校区','university',1950,2460,76,54,2,12,1.02,'师大'),
  Z('ligong','理工大','university',2130,2530,76,54,2,12,1.02,'理工大'),
  Z('xuezi','学子路','residential',2190,2320,70,50,2,10,0.98,'学子路'),
  Z('kechuang','科创谷','office',2430,2560,100,70,1,17,1.20,'科创谷'),
  Z('ruanjian','软件园','office',2320,2660,80,56,2,15,1.14,'软件园'),
  Z('jinghu','镜湖','leisure',2210,2730,78,54,2,10,0.94,'镜湖'),
  Z('zhizao','智造大街','office',2530,2630,80,56,2,13,1.08,'智造大街'),
  Z('nanzhan','云栖南站','hub',2510,2860,88,62,1,18,1.25,'云栖南站'),
  Z('huizhan','会展中心','commercial',2750,2770,80,56,2,13,1.10,'会展中心'),
  Z('beizhan','云栖北站','hub',2560,1460,86,60,1,17,1.22,'云栖北站'),
  Z('gaotie','高铁枢纽','hub',2930,2510,84,58,1,16,1.20,'高铁城'),
  // 江南水乡 · 云湖
  Z('yunhuxi','云湖西岸','residential',3020,2760,88,60,2,11,1.05,'湖西'),
  Z('hupan','湖畔广场','commercial',3210,2820,82,58,2,15,1.16,'湖畔'),
  Z('yunhudong','云湖东岸','residential',3360,2910,88,60,2,10,1.02,'湖东'),
  Z('dujia','云湖度假区','leisure',3230,3200,100,70,1,14,1.10,'度假区'),
  Z('shuixiang','水乡古镇','tourism',3520,3460,98,68,1,15,1.14,'水乡'),
  Z('chaxiang','江南茶乡','leisure',3330,3720,86,58,2,10,0.90,'茶乡'),
  Z('shidi','湿地公园','leisure',3010,3610,90,62,2,10,0.88,'湿地'),
  Z('jiangnan','江南新城','residential',3730,3330,92,64,2,12,1.00,'江南城'),
  Z('yunhe','运河码头','hub',3620,3060,84,58,2,13,1.06,'码头'),
  Z('sichou','丝绸工坊','commercial',3460,3860,78,54,2,11,0.98,'丝绸城'),
  // 南部雨林 · 边疆
  Z('yulin','热带雨林','leisure',2120,4410,108,74,1,13,0.96,'雨林'),
  Z('zhiwu','植物园','tourism',2360,4310,86,60,2,11,0.94,'植物园'),
  Z('biangjing','边疆口岸','hub',2620,4660,90,62,1,16,1.16,'口岸'),
  Z('yulincheng','雨林新城','residential',2870,4510,92,64,2,11,0.90,'雨林城'),
  Z('xiangjiao','橡胶产业园','office',3060,4760,84,58,2,11,0.92,'橡胶园'),
  Z('daizhai','傣族村寨','tourism',2260,4660,82,56,2,10,0.88,'村寨'),
  Z('nanji','南境机场','airport',3220,4410,96,66,1,15,1.18,'南境空港',2),
  // 东海沿海 · 港口
  Z('haigang','海港新城','residential',4050,1810,96,68,1,14,1.16,'海港城'),
  Z('matou','集装箱码头','hub',4160,2060,88,60,1,16,1.20,'码头'),
  Z('binhai','滨海CBD','office',4010,2360,96,68,1,17,1.28,'滨海CBD'),
  Z('yugang','渔港小镇','tourism',4110,2900,80,56,2,10,0.94,'渔港'),
  Z('haixian','海鲜市场','commercial',4220,3160,74,52,2,11,1.00,'海鲜城'),
  Z('haibin','滨海度假区','leisure',4160,3620,98,68,1,14,1.12,'海滨'),
  Z('shengang','深水港','hub',4260,2510,86,60,2,15,1.18,'深水港'),
  Z('fenghai','海上风电','office',4310,1510,80,56,2,10,0.94,'海电城'),
  Z('qiaodao','跨海大桥','hub',4350,2210,76,54,2,13,1.10,'跨海桥'),
  Z('donggang','东港枢纽','hub',3910,2210,90,62,1,17,1.22,'东港'),
  Z('donghai','东海机场','airport',4330,3310,92,62,1,15,1.20,'东海空港',2),
  // 离岛群
  Z('yueya','月牙岛','tourism',4610,930,76,52,1,12,1.05,'月牙岛'),
  Z('shanhu','珊瑚岛','leisure',4720,1240,74,50,2,10,0.98,'珊瑚岛'),
  Z('dengta','灯塔岛','hub',4680,2630,72,50,2,11,1.02,'灯塔岛'),
  Z('nanhai','南海诸岛','tourism',4760,4210,86,58,2,10,1.00,'南海岛'),
  Z('lijian','离岛机场','airport',4830,3040,78,54,1,13,1.12,'离岛空港',2),
  // 支线机场 / 区域枢纽
  Z('xibuair','西部机场','airport',1120,1520,90,62,1,14,1.10,'西部空港',2),
  Z('gaoyuanhu','高原湖城','leisure',1900,3700,88,60,2,10,0.88,'湖城'),
  Z('nanjiang','南疆新城','residential',2560,4820,86,58,2,10,0.86,'南疆城'),

  // 各个片区都有的机场：偏远地区为通航 / 支线，繁华地区是大型国际枢纽
  Z('xueyuair','雪域高原机场','airport',760,880,84,58,2,13,1.02,'雪域空港',1),
  Z('beijiangair','北疆支线机场','airport',2080,600,80,56,2,12,0.96,'北疆空港',1),
  Z('gobiair','戈壁通航机场','airport',1180,4120,80,56,2,11,0.86,'戈壁空港',1),
  Z('linhaiair','林海通航机场','airport',1600,820,76,54,2,10,0.82,'林海空港',1),
  Z('gaoyuanair','高原湖机场','airport',1900,3450,78,54,2,11,0.90,'湖城空港',1),
  Z('yunqiair','云栖国际枢纽','airport',2850,1660,110,76,1,20,1.35,'云栖国际',3),
  Z('jiangnanair','江南国际机场','airport',3760,2880,104,70,1,18,1.25,'江南国际',3),
  Z('binhaiair','滨海国际机场','airport',4230,2810,106,72,1,19,1.28,'滨海国际',3)
];

const PLANNER_FREE_PLACES = PLANNER_ZONE_DEFS.map(z => ({
  name: z.name, x: z.cx, y: z.cy, type: z.type, demand: z.demand, minor: false, scale: z.scale
}));
const PLANNER_EXTRA_NAMES = [
  ['雪线营地',360,360],['冰川裂缝',250,560],['高原星空',700,820],['盐湖栈道',520,1180],
  ['牧场集市',900,510],['白桦溪',1600,1180],['风车谷',2080,430],['草原那达慕',1850,680],
  ['胡杨古道',1180,4020],['沙漠月牙泉',880,3650],['丝路烽燧',960,3060],['绿洲果园',1120,3390],
  ['钟楼夜市',2420,2120],['望江码头',2520,1870],['书院街',2330,2140],['大学城东门',2160,2260],
  ['科创之环',2490,2490],['云栖剧院',2790,1940],['南站商圈',2460,2930],['水乡廊桥',3580,3520],
  ['茶山步道',3260,3810],['云湖灯塔',3120,3000],['湿地观鸟台',2950,3560],['运河集市',3690,3120],
  ['雨林瀑布',2180,4480],['热带果园',2460,4380],['边民互市',2580,4730],['海岛渔村',4650,1080],
  ['跨海观景台',4380,2360],['滨海栈道',4080,2630],['海鲜夜市',4260,3200],['灯塔守望',4700,2700],
  ['月牙沙滩',4590,860],['珊瑚礁',4770,1300],['海港机场快线',4000,1910],['深水集装箱区',4280,2600],
  ['云栖国际T3',2930,1720],['江南机场跑道',3820,2820],['滨海国际T2',4290,2760],['雪域高原塔台',800,910],
  ['北疆跑道',2120,620],['戈壁机库',1220,4160],['林海跑道',1640,840],['高原湖塔台',1940,3490]
];
const PLANNER_EXTRA_PLACES = PLANNER_EXTRA_NAMES.map(([name, x, y]) => ({ name, x, y, type: 'leisure', demand: 4, minor: true }));

/* 已有车站：跨越雪域、核心城、江南、雨林、沿海与群岛的 48 座种子站 */
const FREE_PRESET_PLACES = [
  '雪域新城','雪山观景台','雪岭口岸','镜像盐湖','高原光伏城','峡谷温泉',
  '风吹草原','北岭风电场','牧都新城','森林湖','北疆门户','云杉林海',
  '沙海绿洲','戈壁光伏港','沙漠公园','丝路驿站','矿产新城',
  '老城钟楼','城隍庙市','市民中心','滨江塔','金融街','艺术中心','江东嘴',
  '大学城','师大校区','理工大','科创谷','软件园','云栖南站','云栖北站','高铁枢纽',
  '云湖西岸','湖畔广场','云湖度假区','水乡古镇','江南新城','运河码头','湿地公园',
  '热带雨林','植物园','边疆口岸','南境机场','雨林新城',
  '海港新城','集装箱码头','滨海CBD','东港枢纽','跨海大桥','东海机场','月牙岛','离岛机场',
  '西部机场','雪域高原机场','北疆支线机场','戈壁通航机场','林海通航机场','高原湖机场',
  '云栖国际枢纽','江南国际机场','滨海国际机场'
];

const PLANNER_DISTRICTS = [
  { name: '西部雪域', x: 700, y: 780 }, { name: '北疆草原', x: 2050, y: 640 },
  { name: '河西戈壁', x: 1280, y: 3600 }, { name: '云栖核心', x: 2600, y: 2280 },
  { name: '江南水乡', x: 3450, y: 3450 }, { name: '南境雨林', x: 2520, y: 4520 },
  { name: '东海沿岸', x: 4080, y: 2480 }, { name: '南海诸岛', x: 4700, y: 2300 },
  { name: '高原湖区', x: 1880, y: 3760 }, { name: '北岭林海', x: 1700, y: 1180 },
  { name: '云栖空港', x: 2900, y: 1560 }, { name: '滨海国际', x: 4100, y: 2950 }
];

function plannerZonePoly(z, idx) {
  const rng = mulberry32(9071 + idx * 131);
  const n = 26, pts = [];
  const c = Math.cos(z.rot || 0), s = Math.sin(z.rot || 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 3 + idx * 1.7) * 0.035 + (rng() - 0.5) * 0.045;
    const lx = Math.cos(a) * z.rx * wob, ly = Math.sin(a) * z.ry * wob;
    pts.push([z.cx + lx * c - ly * s, z.cy + lx * s + ly * c]);
  }
  return pts;
}
const PLANNER_ZONES = PLANNER_ZONE_DEFS.map((z, i) => Object.assign({}, z, {
  meta: TYPE_META[z.type],
  poly: plannerZonePoly(z, i)
}));

/* 两张自由地图各有自己的功能区 / 地名 / 既有站数据 */
const YQ_DATA = {
  world: 'yunqi', terrain: 'yunqi',
  zones: PLANNER_ZONES, freePlaces: PLANNER_FREE_PLACES, extraPlaces: PLANNER_EXTRA_PLACES,
  presets: FREE_PRESET_PLACES, districts: PLANNER_DISTRICTS
};
function plannerData(cityId) {
  const cid = cityId || (G && G.cityId) || 'yunqi';
  return cid === 'blank' && typeof CD_DATA !== 'undefined' ? CD_DATA : YQ_DATA;
}
function plannerZonesFor(cityId) { return plannerData(cityId).zones; }
function plannerDistrictsFor(cityId) { return plannerData(cityId).districts; }
function plannerPresetsFor(cityId) { return plannerData(cityId).presets; }

function plannerZoneNorm(z, x, y) {
  const dx = x - z.cx, dy = y - z.cy;
  const c = Math.cos(-(z.rot || 0)), s = Math.sin(-(z.rot || 0));
  const ux = dx * c - dy * s, uy = dx * s + dy * c;
  const t = (ux * ux) / (z.rx * z.rx) + (uy * uy) / (z.ry * z.ry);
  return { t, inside: t <= 1, ux, uy };
}

/* 返回点位命中的功能区（重叠时取更靠近中心的功能区，核心区略有加成） */
function plannerZoneAtFor(cityId, x, y) {
  let best = null, bestScore = Infinity;
  for (const z of plannerZonesFor(cityId)) {
    const q = plannerZoneNorm(z, x, y);
    if (!q.inside) continue;
    const score = q.t - (z.tier === 1 ? 0.07 : 0);
    if (score < bestScore) { bestScore = score; best = z; }
  }
  return best;
}
function plannerZoneAt(x, y) { return plannerZoneAtFor((G && G.cityId) || 'yunqi', x, y); }

const _plannerPlaces = {};
function plannerPlacesFor(cityId) {
  const cid = cityId || (G && G.cityId) || 'yunqi';
  if (_plannerPlaces[cid]) return _plannerPlaces[cid];
  const d = plannerData(cid);
  // 成都自由大城沿用经典成都的地名坐标做命名基准；云栖自由城用云栖自己的功能区的地名
  const def = cid === 'blank' ? CITY_DEFS.chengdu : (CITY_DEFS[cid] || CITY_DEFS.yunqi);
  const list = (def.stations || []).map(s => ({
    name: s.name, x: s.x, y: s.y, type: s.type, demand: s.demand, minor: false
  }));
  d.freePlaces.forEach(p => list.push({ name: p.name, x: p.x, y: p.y, type: p.type || 'residential', demand: p.demand || 11, minor: false }));
  d.extraPlaces.forEach(p => list.push({ name: p.name, x: p.x, y: p.y, type: 'leisure', demand: p.demand || 4, minor: true }));
  _plannerPlaces[cid] = list;
  return list;
}
function plannerPlaces() { return plannerPlacesFor(); }

/* 点位是否不可建站：河流 / 湖泊 / 出界 */
function plannerTerrainBlock(x, y) {
  const d = plannerData();
  const world = worldOf(d.world);
  if (x < 26 || y < 26 || x > world.w - 26 || y > world.h - 26) return true;
  const ter = terrainFor(d.terrain);
  // 已知地名点（如火车南站、锦里）本身就在江岸，允许贴岸设站，只拦截真正落水的点位
  let onNamedPlace = false;
  for (const p of plannerPlaces()) {
    if (!p.minor && dist(x, y, p.x, p.y) < 18) { onNamedPlace = true; break; }
  }
  if (ter.oceanAt && ter.oceanAt(x, y)) return true;
  if (!onNamedPlace) {
    for (const r of ter.rivers) if (distToPolyline(x, y, r) < 15) return true;
  }
  for (const l of ter.lakes) {
    const shrink = onNamedPlace ? 8 : 0;
    const dx = (x - l.cx) / Math.max(8, l.rx * 0.92 + 2 - shrink), dy = (y - l.cy) / Math.max(8, l.ry * 0.92 + 2 - shrink);
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

const PLANNER_DIRS = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
function plannerDirName(base, dx, dy) {
  let a = Math.atan2(dy, dx) * 180 / Math.PI; // 东=0，顺时针（屏幕 y 向下即南）
  if (a < 0) a += 360;
  return base + PLANNER_DIRS[Math.round(a / 45) % 8];
}

/* 给定坐标，推算可建车站的名称 / 类型 / 需求 / 造价 / 潜力
   cityOverride 用于开局播种既有站（此时全局 G 尚未建立） */
let _siteCache = { key: '', info: null };
function plannerSiteInfo(wx, wy, cityOverride) {
  const city = cityOverride || (G && G.city ? G.city : CITY_DEFS[plannerData().world] || CITY_DEFS.yunqi);
  const useCache = !cityOverride;
  const cacheKey = useCache
    ? `${G && G.cityId}|${city.stations.length}|${G ? G.nextStationNo : 0}|${Math.round(wx * 2)}|${Math.round(wy * 2)}`
    : '';
  if (useCache && _siteCache.key === cacheKey && _siteCache.info) return _siteCache.info;
  const existing = city.stations || [];
  const used = new Set(existing.map(s => s.name));
  const terrainBlock = !cityOverride && plannerTerrainBlock(wx, wy);
  // 最近车站
  let near = null, nd = Infinity;
  for (const s of existing) {
    const d = dist(wx, wy, s.x, s.y);
    if (d < nd) { nd = d; near = s; }
  }
  const tooClose = !!near && nd < PLANNER_MIN_SPACING;
  const maxed = existing.length >= PLANNER_MAX_STATIONS;
  const zone = terrainBlock ? null : plannerZoneAt(wx, wy);
  const type = zone ? zone.type : 'suburb';
  const meta = TYPE_META[type];

  // 命名：优先用附近尚未设站的地名，其次按方位派生
  let nearPlace = null, pd = Infinity;
  for (const p of plannerPlaces()) {
    if (p.minor) continue;
    const d = dist(wx, wy, p.x, p.y);
    if (d < pd) { pd = d; nearPlace = p; }
  }
  let name = '', nameFromPlace = null;
  if (!terrainBlock) {
    if (nearPlace && pd <= 50 && !used.has(nearPlace.name)) {
      name = nearPlace.name;
      nameFromPlace = nearPlace;
    } else if (nearPlace && pd <= 50 && used.has(nearPlace.name)) {
      name = plannerDirName(nearPlace.name, wx - nearPlace.x, wy - nearPlace.y);
      nameFromPlace = nearPlace;
    } else if (zone) {
      name = plannerDirName(zone.short, wx - zone.cx, wy - zone.cy);
    } else if (nearPlace && pd <= 50) {
      name = plannerDirName(nearPlace.name, wx - nearPlace.x, wy - nearPlace.y);
    } else {
      // 既不在功能区、也不靠地名：按最近片区题字 + 方位命名
      let d0 = null, dd = Infinity;
      for (const d of plannerDistrictsFor()) {
        const k = dist(wx, wy, d.x, d.y);
        if (k < dd) { dd = k; d0 = d; }
      }
      const base = d0 ? d0.name.split('·')[0] : '蓉城';
      name = plannerDirName(base, wx - (d0 ? d0.x : wx), wy - (d0 ? d0.y : wy));
    }
    let candidate = name, k = 2;
    while (used.has(candidate)) { candidate = name + k; k++; }
    name = candidate;
  }

  // 需求：功能区基础需求 × 中心衰减 + 紧邻已命名地名的加成
  let demand = 6, placeBonus = 0;
  if (zone) {
    const q = plannerZoneNorm(zone, wx, wy);
    const t = clamp(q.t, 0, 1);
    demand = Math.max(7, Math.round(zone.demand * (1.08 - 0.36 * t)));
    if (nearPlace && pd <= 32) placeBonus = 2;
    else if (nearPlace && pd <= 52) placeBonus = 1;
    demand = Math.min(20, demand + placeBonus);
  } else {
    demand = 6;
  }
  const costMult = zone ? zone.cost : 0.68;
  const cost = terrainBlock ? 0 : Math.round(PLANNER_STATION_BASE * costMult);
  const rating = demand >= 16 ? 5 : demand >= 13 ? 4 : demand >= 10 ? 3 : demand >= 8 ? 2 : 1;

  let reason = '';
  if (terrainBlock) reason = '水面或边界之外无法设站';
  else if (maxed) reason = `自建车站已达上限（${PLANNER_MAX_STATIONS} 座）`;
  else if (tooClose) reason = `离「${near.name}」太近（需间隔 1.3 km 以上）`;
  else if (!zone) reason = '功能区之外：仅作城郊站，客流潜力较低';

  const valid = !terrainBlock && !tooClose && !maxed;
  const result = {
    x: wx, y: wy, valid, terrainBlock, water: terrainBlock, tooClose, maxed,
    nearName: near ? near.name : '', nearDist: nd, reason,
    zone, zoneId: zone ? zone.id : null, zoneName: zone ? zone.name : (terrainBlock ? '—' : '城郊地区'),
    inZone: !!zone, type, meta, name, demand, cost, rating, placeBonus,
    place: nameFromPlace, placeDist: pd, usedName: used.has(name)
  };
  if (useCache) _siteCache = { key: cacheKey, info: result };
  return result;
}

/* 把一次选址结果转为站点记录（由引擎或开局播种调用） */
function plannerMakeStationRecord(info, id, day) {
  const meta = info.meta;
  const profile = PLANNER_TYPE_PROFILE[info.type] || PLANNER_TYPE_PROFILE.suburb;
  const where = info.zone
    ? `位于「${info.zone.name}」${info.zone.tier === 1 ? '核心区' : '片区'}，周边以${meta.label}功能为主`
    : '位于城市功能区之外，属于自建城郊站';
  const desc = `${where}，${profile}。${info.place && info.placeDist <= 52 ? `紧邻「${info.place.name}」地名，自带辨识度与到站客流。` : ''}`;
  return {
    id, name: info.name, x: info.x, y: info.y,
    district: info.zone ? info.zone.name : '城郊地区',
    type: info.type, demand: info.demand, desc,
    custom: true, preset: false, zoneId: info.zoneId, zoneName: info.zoneName,
    buildCost: info.cost, builtDay: day != null ? day : (G ? G.day : 1),
    baseName: info.name, rating: info.rating
  };
}

/* 开局播种：把 FREE_PRESET_PLACES 中的地名直接建成「既有站」（免费、不可拆除） */
function plannerSeedCity(g) {
  if (!g || !g.city || !g.city.selfBuild) return;
  const city = g.city;
  const byName = {};
  plannerPlaces().forEach(p => { if (!p.minor) byName[p.name] = p; });
  plannerPresetsFor().forEach((name, idx) => {
    const pl = byName[name];
    if (!pl) return;
    const info = plannerSiteInfo(pl.x, pl.y, city);
    const id = 'P' + (g.nextStationNo++);
    const rec = plannerMakeStationRecord(info, id, g.day || 1);
    rec.custom = false;
    rec.preset = true;
    rec.buildCost = 0;
    rec.rating = info.rating;
    rec.desc = `既有站 · ${info.zone ? '位于「' + info.zone.name + '」' + (info.zone.tier === 1 ? '核心区' : '片区') : '城郊地区'}，周边以${info.meta.label}功能为主，${PLANNER_TYPE_PROFILE[info.type] || ''}。`;
    city.stations.push(rec);
    city.stationMap[id] = rec;
    g.stationState[id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
    g.spawnAcc[id] = 0;
  });
}

/* 旧版自由模式存档升级：保留玩家原有车站与线路，补齐尚未拥有的既有站 */
function plannerTopUpPresets(g) {
  if (!g || !g.city || !g.city.selfBuild) return 0;
  const city = g.city;
  const usedNames = new Set(city.stations.map(s => s.name));
  const byName = {};
  plannerPlaces().forEach(p => { if (!p.minor) byName[p.name] = p; });
  let added = 0;
  plannerPresetsFor().forEach(name => {
    if (usedNames.has(name)) return;
    const pl = byName[name];
    if (!pl) return;
    const info = plannerSiteInfo(pl.x, pl.y, city);
    const id = 'P' + (g.nextStationNo++);
    const rec = plannerMakeStationRecord(info, id, g.day || 1);
    rec.custom = false;
    rec.preset = true;
    rec.buildCost = 0;
    rec.rating = info.rating;
    rec.desc = `既有站 · ${info.zone ? '位于「' + info.zone.name + '」' + (info.zone.tier === 1 ? '核心区' : '片区') : '城郊地区'}，周边以${info.meta.label}功能为主，${PLANNER_TYPE_PROFILE[info.type] || ''}。`;
    city.stations.push(rec);
    city.stationMap[id] = rec;
    g.stationState[id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
    g.spawnAcc[id] = 0;
    usedNames.add(name);
    added++;
  });
  return added;
}

/* ============================================================
   自由大城 · 地图图层（功能区 / 分层标签 / 选址预览）
   ============================================================ */
function drawPlannerZones(ctx, now, nf) {
  if (!G || !G.city.selfBuild) return;
  const zoom = cam.zoom;
  const focus = G.zoneFocus;
  const siteZoneId = G.site && G.site.info ? G.site.info.zoneId : null;
  let hoverZoneId = null;
  if (pointerInside && !drag.active && !G.draft && !G.ext) {
    const hz = plannerZoneAt(pointerWorld.x, pointerWorld.y);
    if (hz) hoverZoneId = hz.id;
  }
  ctx.save();
  for (const z of plannerZonesFor()) {
    // 视口裁剪：页面放大后只绘制屏幕内的功能区，减少大城 66 片区域的重复路径开销
    const sc = worldToScreen(z.cx, z.cy);
    const reach = Math.max(z.rx, z.ry) * zoom * 1.22;
    if (sc.x + reach < 310 || sc.x - reach > view.w + 20 || sc.y + reach < -20 || sc.y - reach > view.h + 20) continue;
    // worldToScreen 返回 {x, y}，而 sPath 需要 [x, y] 数组：此前直接传对象，功能区在游戏地图上从未真正画出来
    const pts = z.poly.map(p => { const q = worldToScreen(p[0], p[1]); return [q.x, q.y]; });
    const focused = focus === z.type;
    const dimmed = !!focus && !focused;
    const hot = !dimmed && (focused || z.id === siteZoneId || (G.planSite && z.id === hoverZoneId));
    let a = z.tier === 1 ? 0.20 : 0.135;
    if (zoom < 0.55) a *= 0.9;
    if (focused) a = 0.31; else if (dimmed) a *= 0.38;
    if (hot && !focused) a = Math.max(a, 0.30);
    // 选址模式：功能区整体提亮、描边改实线，「哪里能建站」一眼可见
    const planning = G.planSite && !dimmed;
    if (planning) a = Math.max(a, z.tier === 1 ? 0.42 : 0.32);
    ctx.fillStyle = hexToRgba(z.meta.color, a);
    sPath(ctx, pts, true); ctx.fill();
    if (z.tier === 1 || hot) {
      ctx.fillStyle = hexToRgba(z.meta.color, dimmed ? 0.025 : (hot ? 0.10 : 0.05));
      sPath(ctx, pts, true); ctx.fill();
    }
    ctx.strokeStyle = hexToRgba(z.meta.color, dimmed ? 0.22 : (hot ? 0.92 : (planning ? 0.78 : 0.52)));
    ctx.lineWidth = hot ? 2.1 : (planning ? 1.6 : 1.05);
    if (!hot && !planning) ctx.setLineDash([4, 4]);
    sPath(ctx, pts, true); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function plannerLabelCollides(taken, b) {
  for (const r of taken) if (b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]) return true;
  return false;
}

function plannerDrawDistrictLabels(ctx, zoom) {
  if (zoom > 1.2) return;
  const a = zoom <= 0.6 ? 0.4 : zoom <= 0.92 ? lerp(0.4, 0.14, (zoom - 0.6) / 0.32) : lerp(0.14, 0, (zoom - 0.92) / 0.28);
  if (a <= 0.015) return;
  const fs = clamp(27 * zoom / 0.6, 19, 34);
  const gap = fs * 0.18;
  const font = `700 ${fs}px "Songti SC","STSong","SimSun",serif`;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.lineJoin = 'round';
  for (const d of plannerDistrictsFor()) {
    const p = worldToScreen(d.x, d.y);
    if (p.x < 335 || p.x > view.w - 24 || p.y < 18 || p.y > view.h - 18) continue;
    const chars = Array.from(d.name);
    let total = 0;
    const ws = chars.map(ch => { const w = ctx.measureText(ch).width; total += w + gap; return w; });
    total -= gap;
    let cx = p.x - total / 2;
    ctx.strokeStyle = `rgba(248,243,231,${(a * 0.7).toFixed(3)})`;
    ctx.lineWidth = Math.max(3, fs * 0.14);
    ctx.fillStyle = `rgba(34,62,56,${(a * 0.92).toFixed(3)})`;
    for (let i = 0; i < chars.length; i++) {
      ctx.textAlign = 'left';
      ctx.strokeText(chars[i], cx, p.y);
      ctx.fillText(chars[i], cx, p.y);
      cx += ws[i] + gap;
    }
  }
  ctx.restore();
}

function plannerDrawZoneLabels(ctx, zoom, taken, occ) {
  const focus = G.zoneFocus;
  const siteZoneId = G.site && G.site.info ? G.site.info.zoneId : null;
  let hoverZoneId = null;
  if (pointerInside && !drag.active && !G.draft && !G.ext) {
    const hz = plannerZoneAt(pointerWorld.x, pointerWorld.y);
    if (hz) hoverZoneId = hz.id;
  }
  const list = [];
  for (const z of plannerZonesFor()) {
    const hot = z.id === siteZoneId || z.id === hoverZoneId;
    const focused = focus === z.type;
    if (focus && !focused && !hot) continue;
    const visible = focused || hot || G.planSite || zoom >= (z.tier === 1 ? 0.5 : 0.72);
    if (!visible) continue;
    let pr = z.tier === 1 ? 40 : 20;
    pr += z.demand;
    if (focused) pr += 400;
    if (hot) pr += 260;
    list.push({ z, pr });
  }
  list.sort((a, b) => b.pr - a.pr);
  ctx.save();
  ctx.textBaseline = 'middle';
  for (const it of list) {
    const z = it.z, meta = z.meta;
    // 视口裁剪：屏幕外的功能区不必参与标签排版与碰撞测试
    const sc0 = worldToScreen(z.cx, z.cy);
    const reach0 = Math.max(z.rx, z.ry) * zoom + 40;
    if (sc0.x + reach0 < 322 || sc0.x - reach0 > view.w + 10 || sc0.y + reach0 < -10 || sc0.y - reach0 > view.h + 10) continue;
    const p = worldToScreen(z.cx, z.cy - z.ry * 0.56);
    if (p.x < 332 || p.x > view.w - 12 || p.y < 12 || p.y > view.h - 12) continue;
    const mainFont = `700 10.5px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    const typeFont = `600 8.5px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    const hot = z.id === siteZoneId || z.id === hoverZoneId;
    const focused = focus === z.type;
    ctx.font = mainFont;
    const nameW = ctx.measureText(z.name).width;
    ctx.font = typeFont;
    const showType = zoom >= 0.72 || focused || hot;
    const typeTxt = meta.label;
    const typeW = showType ? ctx.measureText(typeTxt).width + 6 : 0;
    const w = 8 + 6 + 5 + nameW + typeW + 8;
    const h = 19;
    const bx = p.x - w / 2, by = p.y - h / 2;
    const box = [bx - 2, by - 1.5, bx + w + 2, by + h + 1.5];
    if (plannerLabelCollides(taken, box)) continue;
    // 胶囊底
    ctx.fillStyle = hot ? 'rgba(255,252,243,0.97)' : 'rgba(252,247,236,0.88)';
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 9.5); ctx.fill();
    ctx.strokeStyle = hexToRgba(meta.color, hot || focused ? 0.95 : 0.6);
    ctx.lineWidth = hot || focused ? 1.5 : 1;
    ctx.stroke();
    // 类型色点
    ctx.fillStyle = meta.color;
    ctx.beginPath(); ctx.arc(bx + 11, by + h / 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
    // 名称
    ctx.font = mainFont; ctx.textAlign = 'left'; ctx.fillStyle = '#233b37';
    ctx.fillText(z.name, bx + 19, by + h / 2 + 0.5);
    // 类型小字（缩小时省略，放大后出现）
    if (showType) {
      ctx.font = typeFont; ctx.fillStyle = meta.color;
      ctx.fillText(typeTxt, bx + 19 + nameW + 6, by + h / 2 + 0.7);
    }
    taken.push(box); occ.push({ box, id: null });
  }
  ctx.restore();
}

function plannerDrawPlaceLabels(ctx, zoom, taken, occ) {
  const city = G.city;
  const places = plannerPlaces();
  const showMinor = zoom >= 0.82;
  const fs = zoom >= 1.15 ? 11.2 : zoom >= 0.78 ? 10.4 : 9.6;
  const fsMinor = zoom >= 1.15 ? 10 : 9.2;
  const list = [];
  places.forEach((pl, idx) => {
    if (pl.minor && !showMinor) return;
    // 已被自建车站占用的地名不再重复标注
    let covered = false;
    for (const st of city.stations) { if (dist(st.x, st.y, pl.x, pl.y) < 25) { covered = true; break; } }
    if (covered) return;
    const minZ = pl.minor ? 0.82 : (pl.demand >= 13 ? 0 : pl.demand >= 10 ? 0.55 : 0.7);
    if (zoom < minZ) return;
    let pr = pl.minor ? 6 : pl.demand;
    if (!pl.minor && (pl.type === 'hub' || pl.type === 'airport')) pr += 8;
    if (!pl.minor && pl.demand >= 15) pr += 5;
    list.push({ pl, pr, idx });
  });
  list.sort((a, b) => (b.pr - a.pr) || (a.idx - b.idx));
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const it of list) {
    const pl = it.pl;
    const p = worldToScreen(pl.x, pl.y);
    if (p.x < 330 || p.x > view.w - 10 || p.y < 10 || p.y > view.h - 10) continue;
    const font = `${pl.minor ? '500' : '600'} ${pl.minor ? fsMinor : fs}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    ctx.font = font;
    const w = ctx.measureText(pl.name).width;
    const H = 12;
    const cands = [
      { box: [p.x + 6, p.y - H / 2, p.x + 6 + w, p.y + H / 2], tx: p.x + 6, ty: p.y, align: 'left' },
      { box: [p.x - 6 - w, p.y - H / 2, p.x - 6, p.y + H / 2], tx: p.x - 6, ty: p.y, align: 'right' },
      { box: [p.x - w / 2, p.y - 8 - H, p.x + w / 2, p.y - 8], tx: p.x, ty: p.y - 8 - H / 2, align: 'center' },
      { box: [p.x - w / 2, p.y + 8, p.x + w / 2, p.y + 8 + H], tx: p.x, ty: p.y + 8 + H / 2, align: 'center' }
    ];
    let chosen = null;
    for (const c of cands) {
      const b = [c.box[0] - 2, c.box[1] - 1, c.box[2] + 2, c.box[3] + 1];
      if (plannerLabelCollides(taken, b)) continue;
      chosen = { ...c, eb: b };
      break;
    }
    if (!chosen) continue;
    // 地名点
    const col = TYPE_META[pl.type] ? TYPE_META[pl.type].color : '#70857f';
    if (pl.minor) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(252,248,238,0.9)'; ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeStyle = 'rgba(84,106,100,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(-2, -2, 4, 4);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(252,248,238,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.75, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = chosen.align;
    ctx.lineWidth = pl.minor ? 2.6 : 3;
    ctx.strokeStyle = 'rgba(252,248,238,0.88)';
    ctx.strokeText(pl.name, chosen.tx, chosen.ty + 0.5);
    ctx.fillStyle = pl.minor ? 'rgba(70,90,84,0.62)' : 'rgba(38,60,56,0.84)';
    ctx.fillText(pl.name, chosen.tx, chosen.ty + 0.5);
    taken.push(chosen.eb); occ.push({ box: chosen.eb, id: null });
  }
  ctx.restore();
}

function drawPlannerOverlayLabels(ctx, now, occ) {
  if (!G) return;
  const zoom = cam.zoom;
  const taken = occ.map(o => o.box);
  // 已建车站占位，避免地名标签压住站名与站点
  for (const s of G.city.stations) {
    const p = worldToScreen(s.x, s.y);
    taken.push([p.x - 12, p.y - 12, p.x + 12, p.y + 12]);
  }
  plannerDrawDistrictLabels(ctx, zoom);
  plannerDrawZoneLabels(ctx, zoom, taken, occ);
  plannerDrawPlaceLabels(ctx, zoom, taken, occ);
}

function plannerDrawBubble(ctx, px, py, info, pending) {
  const meta = info.meta;
  const valid = info.valid;
  const accent = !valid || (!pending && G.cash < info.cost) ? '#c24b32' : meta.color;
  const title = pending ? `待建 · ${info.name}站` : (valid ? `${info.name}站  ${'★'.repeat(info.rating)}${'☆'.repeat(5 - info.rating)}` : '不能在这里设站');
  let l2, l3;
  if (info.terrainBlock) {
    l2 = '水面 / 地图边界'; l3 = info.reason || '请换一块陆地';
  } else if (info.tooClose) {
    l2 = `离「${info.nearName}」过近`; l3 = info.reason || '需间隔 1.3 km 以上';
  } else if (info.maxed) {
    l2 = '自建车站已达上限'; l3 = info.reason || '';
  } else {
    l2 = `${info.zoneName} · ${meta.label} · 日客流基数 ${info.demand}`;
    if (pending) {
      const over = G.cash < info.cost;
      l3 = `建站 ${fmtMoney(info.cost)} · Enter 确认${over ? ' · 资金不足' : ''}`;
    } else {
      const over = G.cash < info.cost;
      l3 = `建站 ${fmtMoney(info.cost)} · 点击选址${over ? ' · 资金不足' : ''}${!info.zone ? ' · 城郊潜力低' : ''}`;
    }
  }
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const w1 = ctx.measureText(title).width;
  ctx.font = '500 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const w2 = ctx.measureText(l2).width;
  const w3 = ctx.measureText(l3).width;
  const bw = Math.max(150, Math.ceil(Math.max(w1, w2, w3)) + 24);
  const bh = 62;
  let bx = px + 18, by = py - bh - 14;
  if (bx + bw > view.w - 14) bx = px - 18 - bw;
  if (by < 70) by = py + 20;
  bx = clamp(bx, 330, view.w - bw - 12);
  by = clamp(by, 70, view.h - bh - 112);
  ctx.shadowColor = 'rgba(20,40,36,0.24)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = 'rgba(253,249,240,0.975)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = hexToRgba(accent, 0.8); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '700 12px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#1b3330';
  ctx.fillText(title, bx + 12, by + 16);
  ctx.font = '500 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#52665f';
  ctx.fillText(l2, bx + 12, by + 33);
  ctx.fillStyle = accent;
  ctx.font = '600 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillText(l3, bx + 12, by + 49);
  ctx.restore();
}

function drawPlannerSitePreview(ctx, now) {
  if (!G || !G.planSite) return;
  const d = plannerData();
  const world = worldOf(d.world);
  // 待建站标记 + 信息气泡
  if (G.site) {
    const info = plannerSiteInfo(G.site.x, G.site.y);
    G.site.info = info;
    const p = worldToScreen(G.site.x, G.site.y);
    const col = info.valid && G.cash >= info.cost ? (info.zone ? info.meta.color : '#8b7a46') : '#c24b32';
    const rr = 15 + 2.2 * Math.sin(now / 220);
    ctx.save();
    ctx.fillStyle = hexToRgba(col, 0.16);
    ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,253,247,0.96)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -(now / 70) % 9;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(p.x, p.y, 6.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 待建站的信息与确认按钮由标记旁的 HTML 浮卡承担，这里不再叠一层气泡
    if (!document.getElementById('site-card')) plannerDrawBubble(ctx, p.x, p.y, info, true);
    return;
  }
  // 悬停幽灵预览
  if (!pointerInside || drag.active) return;
  if (pointerWorld.x < 0 || pointerWorld.y < 0 || pointerWorld.x > world.w || pointerWorld.y > world.h) return;
  const info = plannerSiteInfo(pointerWorld.x, pointerWorld.y);
  const p = worldToScreen(pointerWorld.x, pointerWorld.y);
  ctx.save();
  if (info.valid) {
    const col = info.zone ? info.meta.color : '#8b7a46';
    const over = G.cash < info.cost;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = 'rgba(255,253,247,0.92)'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = over ? '#c24b32' : col; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -(now / 80) % 8;
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = hexToRgba(over ? '#c24b32' : col, 0.26);
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = over ? '#c24b32' : col; ctx.lineWidth = 1.8; ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(192,73,50,0.9)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 5); ctx.lineTo(p.x + 5, p.y + 5);
    ctx.moveTo(p.x + 5, p.y - 5); ctx.lineTo(p.x - 5, p.y + 5); ctx.stroke();
  }
  ctx.restore();
  plannerDrawBubble(ctx, p.x, p.y, info, false);
}

/* 新站落成动效：以站点为圆心扩散两圈功能区色的涟漪 */
function drawStationFlash(ctx, now) {
  if (!G || !G.flash) return;
  const st = G.city.stationMap[G.flash.id];
  const age = now - G.flash.t;
  if (!st || age > 1100 || age < 0) { G.flash = null; return; }
  const p = worldToScreen(st.x, st.y);
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const k = clamp(age / 1100 - i * 0.2, 0, 1);
    if (k <= 0) continue;
    ctx.strokeStyle = hexToRgba(TYPE_META[st.type].color, (1 - k) * 0.85);
    ctx.lineWidth = 3.2 - k * 1.8;
    ctx.beginPath(); ctx.arc(p.x, p.y, 9 + k * 36, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/* ============================================================
   自由大城 · 选址 / 拆除交互
   ============================================================ */
function exitPlanSite(silent) {
  if (!G) return;
  const was = G.planSite || !!G.site;
  G.planSite = false; G.site = null;
  const cvs = document.getElementById('game-canvas');
  if (cvs) cvs.classList.remove('crosshair');
  if (was && !silent) {
    toast('已退出选址模式', '已建车站与线路不受影响；随时可以再点左侧「选址建站」。', 'info', 2800);
  }
  if (was && silent && typeof syncUI === 'function') syncUI(true);
}
function togglePlanSite() {
  if (!G || !G.city.selfBuild) return;
  if (G.draft) { toast('先完成当前线路', '正在规划新线路：请先按 Enter 通车或取消，再选址建站。', 'info', 3000); return; }
  if (G.ext) { toast('先完成当前延伸', '正在延伸既有线路：请先确认或取消，再选址建站。', 'info', 3000); return; }
  if (G.planSite) {
    if (G.site) { G.site = null; if (typeof syncUI === 'function') syncUI(true); return; }
    exitPlanSite(false); return;
  }
  G.planSite = true; G.site = null;
  G.selectedLine = null; G.selectedStation = null; G.confirmDemolishLine = null; G.confirmRemoveStation = null; G.highlightPair = null;
  if (typeof syncUI === 'function') syncUI(true);
  toast('选址模式', '第 1 步：点击地图上的彩色功能区选点；第 2 步：点标记旁的「确认建站」（或按 Enter）。可连续建站，Esc 退出。', 'info', 5200);
}
function attemptPlanSite(wx, wy) {
  if (!G || !G.planSite) return;
  const info = plannerSiteInfo(wx, wy);
  if (info.terrainBlock) { toast('这里无法设站', '水面与地图边界不能建站，请换一块陆地。', 'warn', 2800); return; }
  if (info.tooClose) { toast('离已有车站太近', info.reason + '。', 'warn', 3000); return; }
  if (info.maxed) { toast('车站已达上限', info.reason + '。', 'warn', 3000); return; }
  G.site = { x: wx, y: wy, info };
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function clearPendingSite() {
  if (!G || !G.site) return;
  G.site = null;
  if (typeof syncUI === 'function') syncUI(true);
}
function confirmSite() {
  if (!G || !G.site) return;
  const info = plannerSiteInfo(G.site.x, G.site.y);
  G.site.info = info;
  if (!info.valid) { toast('这里不能建站', (info.reason || '请换一个位置') + '。', 'warn', 3000); return; }
  if (G.cash < info.cost) {
    toast('资金不足', `在「${info.zoneName}」建站需要 ${fmtMoney(info.cost)}，还差 ${fmtMoney(info.cost - G.cash)}。可以先通一条线回笼资金。`, 'warn', 3600);
    return;
  }
  const id = 'P' + G.nextStationNo++;
  const rec = plannerMakeStationRecord(info, id);
  G.cash -= info.cost;
  addStationRecord(rec);
  rebuildRoutes(false);
  saveGame();
  G.site = null;
  const count = G.city.stations.filter(s => s.custom).length;
  G.flash = { id, t: performance.now() };
  toast(`建成「${rec.name}」站`, `${info.meta.label} · ${info.zoneName} · 预计日客流基数 ${info.demand} · 潜力 ${'★'.repeat(info.rating)}。已亲手新建 ${count} 座车站${G.planSite ? '，可继续选点' : ''}。`, 'success', 4600);
  if (typeof checkTutorial === 'function') checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
}
function requestRemoveStation(stationId) {
  if (!G) return;
  const id = stationId || G.selectedStation;
  const st = id ? G.city.stationMap[id] : null;
  if (!st || !st.custom) return;
  if (G.lines.some(l => l.stationIds.includes(id))) {
    toast('该站仍在线路上', '请先拆除或调整经过这座车站的线路，才能拆除车站。', 'warn', 3400);
    return;
  }
  const now = performance.now();
  if (G.confirmRemoveStation === id && now < G.confirmRemoveUntil) { removeStation(id); return; }
  G.confirmRemoveStation = id; G.confirmRemoveUntil = now + 4200;
  if (typeof syncUI === 'function') syncUI(true);
}
function removeStation(stationId) {
  if (!G) return;
  const city = G.city, id = stationId;
  const idx = city.stations.findIndex(s => s.id === id);
  if (idx < 0) return;
  if (G.lines.some(l => l.stationIds.includes(id))) {
    G.confirmRemoveStation = null;
    toast('该站仍在线路上', '请先拆除经过这座车站的线路。', 'warn', 3000);
    if (typeof syncUI === 'function') syncUI(true);
    return;
  }
  const st = city.stations[idx];
  const refund = Math.round((st.buildCost || 0) * 0.5);
  G.cash += refund;
  city.stations.splice(idx, 1);
  delete city.stationMap[id]; delete G.stationState[id]; delete G.spawnAcc[id];
  G.confirmRemoveStation = null;
  if (G.selectedStation === id) G.selectedStation = null;
  rebuildRoutes(false);
  saveGame();
  toast(`已拆除「${st.name}」站`, `土地退回与残值回收 ${fmtMoney(refund)}（建站投入的 50%）。`, 'info', 3600);
  if (typeof syncUI === 'function') syncUI(true);
}
