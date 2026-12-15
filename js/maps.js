/* ============================================================
   地图构建缓存与选城预览（纸本图集风格）
   ============================================================ */
'use strict';

const CITY_BACKGROUNDS = {};

function getCityBackground(cityId) {
  const key = bgKeyFor(cityId);
  if (!CITY_BACKGROUNDS[key]) {
    const world = worldOf(cityId), scale = bgScaleFor(cityId);
    const { canvas, ctx } = createBackgroundCanvas(world.w, world.h, scale);
    if (key === 'chengdu') paintChengdu(ctx);
    else if (key === 'yunqi') paintNational(ctx);
    else paintYunqi(ctx);
    // 统一加一层极淡的暖色罩，保证叠加线路后仍然柔和
    ctx.save();
    ctx.fillStyle = 'rgba(255,250,240,0.025)';
    ctx.fillRect(0, 0, world.w, world.h);
    ctx.restore();
    CITY_BACKGROUNDS[key] = canvas;
  }
  return CITY_BACKGROUNDS[key];
}

/* ------------------------- 三张图的示意线网配置 -------------------------
   预览不是把整座城的线路硬画上去：每张图只挑 2~3 条最具辨识度的走廊，
   用平滑曲线与少量站点构成海报式示意图。 */
/* 选城预览的示意线网：以真实成都地铁的骨架为参照，把城市里的站点
   按 1～10 号线、环线等脉络全部串起来；云栖与自由大城也按各自地形编成线网。 */
const PREVIEW_CONFIGS = {
  chengdu: {
    routeWidth: 3.2, dot: 2.5, isFree: false,
    labels: ['天府广场', '春熙路', '火车北站', '火车南站', '双流机场', '天府机场']
  },
  yunqi: {
    routeWidth: 3.0, dot: 2.3, isFree: false,
    labels: ['市民中心', '大学城', '东港', '云栖南站', '度假区']
  },
  blank: {
    routeWidth: 2.9, dot: 2.2, isFree: true,
    labels: ['天府广场', '春熙路', '兴隆湖', '天府机场', '淮州新城', '黑龙滩'],
    buildSpots: [[2058, 660], [150, 1206], [1462, 1212], [944, 1180]]
  },
};

const PREVIEW_LINES = {
  chengdu: [
    { no: '1', color: '#c9472f', names: ['火车北站','文殊院','天府广场','省体育馆','倪家桥','桐梓林','火车南站','高新','金融城','孵化园','锦城广场','世纪城','天府三街','天府五街','西博城','科学城'] },
    { no: '2', color: '#2b5e8c', names: ['犀浦','茶店子','一品天下','金沙遗址','人民公园','天府广场','春熙路','牛王庙','成都东客站','东安湖','龙泉驿'] },
    { no: '3', color: '#2f7f6d', names: ['新都','成都医学院','动物园','建设路','春熙路','省体育馆','川大望江校区','三瓦窑','锦里','杜甫草堂','蔡桥','温江'] },
    { no: '4', color: '#7a5aa6', names: ['温江','涌泉','蔡桥','金沙遗址','宽窄巷子','天府广场','春熙路','东郊记忆','三圣乡','东安湖','龙泉驿'] },
    { no: '5', color: '#1f8b8b', names: ['郫都','红光','九里堤','火车北站','文殊院','天府广场','省体育馆','倪家桥','桐梓林','火车南站','锦城湖','万安','中和','麓湖'] },
    { no: '6', color: '#d98a35', loop: true, names: ['火车北站','建设路','成都东客站','九眼桥','火车南站','桐梓林','省体育馆','人民公园','宽窄巷子'] },
    { no: '7', color: '#3d6c9b', names: ['成都西站','茶店子','一品天下','青羊宫','人民公园','天府广场','春熙路','九眼桥','琉璃场','火车南站','孵化园','西博城','空港新城','天府机场北','天府机场'] },
    { no: '8', color: '#b5658a', names: ['双流机场','怡心湖','双流广场','杜甫草堂','锦里','川大望江校区','九眼桥','建设路','龙潭寺','成都大学','东安湖','简阳南'] },
    { no: '9', color: '#6b8ea8', names: ['双流机场','怡心湖','科学城','兴隆湖','麓湖','万安','中和','锦城湖','金融城','孵化园','世纪城','西博城','三岔湖','天府机场'] },
    { no: '10', color: '#8a7a46', names: ['郫都','犀浦','红光','九里堤','新都','成都医学院','龙潭寺','动物园','成都大学','龙泉驿'] }
  ],
  yunqi: [
    { no: '1', color: '#c9472f', names: ['雪域新城','峡谷温泉','西部机场','风吹草原','云杉林海','云栖北站','老城钟楼','市民中心','滨江塔','江东嘴','高铁枢纽','湖畔广场','水乡古镇','东港枢纽','海港新城','滨海CBD','跨海大桥','离岛机场'] },
    { no: '2', color: '#2b5e8c', names: ['北疆门户','牧都新城','云栖北站','大学城','科创谷','云栖南站','湿地公园','水乡古镇','植物园','热带雨林','边疆口岸','南境机场','南疆新城'] },
    { no: '3', color: '#d98a35', loop: true, names: ['老城钟楼','城隍庙市','市民中心','滨江塔','艺术中心','金融街'] },
    { no: '4', color: '#7a5aa6', names: ['雪岭口岸','镜像盐湖','高原光伏城','沙海绿洲','丝路驿站','戈壁光伏港','矿产新城','高原湖城','大学城','镜湖'] },
    { no: '5', color: '#1f8b8b', names: ['云湖西岸','湖畔广场','云湖度假区','水乡古镇','湿地公园','江南新城','运河码头','丝绸工坊','南境机场','月牙岛'] },
    { no: '6', color: '#b5658a', names: ['北岭风电场','风电城','深水港','东港枢纽','集装箱码头','海港新城','滨海CBD','海鲜市场','滨海度假区','东海机场'] },
    { no: '7', color: '#2f7f6d', names: ['热带雨林','植物园','雨林新城','边疆口岸','南境机场','橡胶园'] },
    { no: '8', color: '#6b8ea8', names: ['离岛机场','月牙岛','珊瑚岛','东海机场','跨海大桥','深水港','滨海CBD'] },
    { no: '9', color: '#8a7a46', names: ['雪山观景台','雪域新城','风吹草原','高原湖城','西部机场','云栖北站','市民中心','高铁枢纽','云湖西岸','云湖度假区'] },
    { no: '10', color: '#4f7f5f', names: ['大学城','师大校区','理工大','科创谷','软件园','云栖南站','会展中心','高铁枢纽','滨江塔'] }
  ],
  blank: [
    { no: '1', color: '#c9472f', names: ['火车北站','文殊院','天府广场','春熙路','省体育馆','火车南站','金融城','孵化园','兴隆湖','三岔湖','天府机场北','天府机场','空港南'] },
    { no: '2', color: '#2b5e8c', names: ['郫都','犀浦','茶店子','宽窄巷子','天府广场','春熙路','成都东客站','成都大学','龙泉驿','简州新城','淮州新城','云顶山','沱江湾'] },
    { no: '3', color: '#2f7f6d', names: ['温江','新津','天府农博园','黑龙滩','蔡桥','锦里','天府广场','建设路','龙潭寺','东安湖','龙马湖','沱江湾'] },
    { no: '4', color: '#d98a35', loop: true, names: ['火车北站','建设路','成都东客站','三圣乡','火车南站','金融城','锦城湖','省体育馆','人民公园','宽窄巷子'] },
    { no: '5', color: '#7a5aa6', names: ['双流机场','怡心湖','视高','天府文创城','柴桑河湿地','丹景台','空港南','养马河','简阳老城','东溪'] },
    { no: '6', color: '#1f8b8b', names: ['新都','成都医学院','淮州新城','沱江新城','简阳南','简阳老城','东溪'] }
  ],
};

/* 把这些线路里的站名换成真实地图坐标；自由大城用既有站 + 补充地名 */
function previewResolveRoutes(cityId) {
  const selfBuild = !!(CITY_DEFS[cityId] && CITY_DEFS[cityId].selfBuild);
  const source = selfBuild ? plannerPlacesFor(cityId) : CITY_DEFS[cityId].stations;
  const byName = new Map(source.map(p => [p.name, [p.x, p.y]]));
  const lines = PREVIEW_LINES[cityId].map(l => ({ ...l, names: l.names.slice() }));
  // 既有站全部纳入线网：未覆盖的站按地理最近点插入一条线路
  const allStations = selfBuild
    ? plannerPresetsFor(cityId).map(n => ({ name: n, p: byName.get(n) })).filter(o => o.p)
    : CITY_DEFS[cityId].stations.map(s => ({ name: s.name, p: [s.x, s.y] }));
  const covered = new Set(lines.reduce((a, l) => a.concat(l.names), []));
  allStations.forEach(({ name, p }) => {
    if (covered.has(name)) return;
    let best = null, bd = Infinity;
    lines.forEach((l, li) => {
      l.names.forEach((n, ni) => {
        const q = byName.get(n); if (!q) return;
        const d = dist(p[0], p[1], q[0], q[1]);
        if (d < bd) { bd = d; best = { li, ni }; }
      });
    });
    if (best) lines[best.li].names.splice(best.ni + 1, 0, name);
    covered.add(name);
  });
  return lines.map(l => {
    const step = selfBuild ? 74 : 34;
    const pts = l.names.map(n => {
      const q = byName.get(n);
      return q ? [Math.round(q[0] / step) * step, Math.round(q[1] / step) * step] : null;
    }).filter(Boolean);
    if (l.loop && pts.length) pts.push(pts[0].slice());
    return { no: l.no, color: l.color, pts, names: l.names };
  });
}

/* 轨道图风格：把任意相邻两站拆成「水平/垂直 + 45°」的八角折线，
   像真实地铁示意图一样横平竖直，而不是随意穿插的曲线。 */
function previewSmoothPath(c, pts) {
  if (!pts.length) return;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 1 || ay < 1) { c.lineTo(b[0], b[1]); continue; }
    if (ax > ay) {
      const k = ax - ay;
      c.lineTo(a[0] + Math.sign(dx) * k, a[1]);
      c.lineTo(b[0], b[1]);
    } else {
      const k = ay - ax;
      c.lineTo(a[0], a[1] + Math.sign(dy) * k);
      c.lineTo(b[0], b[1]);
    }
  }
}

/* Douglas–Peucker：去掉走向上的细小抖动，让线路只保留几个大转角 */
function previewSimplify(pts, tol) {
  if (pts.length <= 2) return pts.slice();
  const a = pts[0], b = pts[pts.length - 1];
  let idx = -1, dmax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distToSegment(pts[i][0], pts[i][1], a[0], a[1], b[0], b[1]);
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= tol || idx < 0) return [a, b];
  const left = previewSimplify(pts.slice(0, idx + 1), tol);
  const right = previewSimplify(pts.slice(idx), tol);
  return left.slice(0, -1).concat(right);
}
/* 把每段拆成「水平/垂直 + 45°」的八角折线 */
function previewOcto(pts) {
  if (pts.length < 2) return pts.slice();
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 1 || ay < 1) { out.push(b); continue; }
    if (ax > ay) out.push([a[0] + Math.sign(dx) * (ax - ay), a[1]]);
    else out.push([a[0], a[1] + Math.sign(dy) * (ay - ax)]);
    out.push(b);
  }
  return out;
}
/* 沿折线等距取 n 个点（含首尾），用近似位置表示站点 */
function previewAlong(poly, n) {
  if (poly.length < 2 || n < 2) return poly.slice(0, n);
  const seg = [];
  let total = 0;
  for (let i = 0; i < poly.length - 1; i++) {
    const d = dist(poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
    seg.push(d); total += d;
  }
  const out = [];
  for (let k = 0; k < n; k++) {
    let t = total * k / (n - 1), i = 0;
    while (i < seg.length - 1 && t > seg[i]) { t -= seg[i]; i++; }
    const kk = seg[i] ? Math.min(1, t / seg[i]) : 0;
    out.push([lerp(poly[i][0], poly[i + 1][0], kk), lerp(poly[i][1], poly[i + 1][1], kk)]);
  }
  return out;
}
function previewSegInter(p1, p2, p3, p4) {
  const d1x = p2[0] - p1[0], d1y = p2[1] - p1[1], d2x = p4[0] - p3[0], d2y = p4[1] - p3[1];
  const den = d1x * d2y - d1y * d2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((p3[0] - p1[0]) * d2y - (p3[1] - p1[1]) * d2x) / den;
  const u = ((p3[0] - p1[0]) * d1y - (p3[1] - p1[1]) * d1x) / den;
  if (t < 0.02 || t > 0.98 || u < 0.02 || u > 0.98) return null;
  return [p1[0] + d1x * t, p1[1] + d1y * t];
}

/* 取景框的固定宽高比：与 styles.css 里 .city-preview 的 aspect-ratio 保持一致。
   任何尺寸、任何卡片比例下，示意线路都按同一个取景框等比缩放，形状与相对位置完全一致。 */
const PREVIEW_ASPECT = 2.12;
const PREVIEW_DESIGN_W = 390;

function renderCityPreview(canvas, cityId) {
  const city = CITY_DEFS[cityId];
  if (!city || !canvas) return;
  const base = PREVIEW_CONFIGS[cityId];
  if (!base) return;
  const cfg = { ...base, routes: previewResolveRoutes(cityId) };
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.round(canvas.clientWidth), ch = Math.round(canvas.clientHeight);
  if (cw < 2 || ch < 2) return;           // 弹窗未显示或尺寸为 0 时跳过，等下次尺寸变化再画
  const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
  if (canvas.width !== pw) canvas.width = pw;      // 位图尺寸始终跟随 CSS 尺寸，避免被拉伸
  if (canvas.height !== ph) canvas.height = ph;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  const world = worldOf(cityId);
  const bg = getCityBackground(cityId);

  // 1) 取景框（世界坐标）：以示意线路包围盒为中心，固定宽高比 + 固定比例留白
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const addPt = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
  cfg.routes.forEach(r => r.pts.forEach(p => addPt(p[0], p[1])));
  if (cfg.isFree && typeof plannerPlaces === 'function') {
    plannerPlacesFor(cityId).forEach(p => { if (plannerPresetsFor(cityId).includes(p.name)) addPt(p[0], p[1]); });
  }
  const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
  const margin = Math.max(bw, bh) * 0.07;
  let fw = bw + margin * 2, fh = bh + margin * 2;
  if (fw / fh < PREVIEW_ASPECT) fw = fh * PREVIEW_ASPECT; else fh = fw / PREVIEW_ASPECT;
  const cxw = (minX + maxX) / 2, cyw = (minY + maxY) / 2;

  // 2) 示意线路：整框等比「完整放入」画面，比例变化只影响四周露出多少底图
  const s = Math.min(cw / fw, ch / fh);
  const ox = cw / 2 - cxw * s, oy = ch / 2 - cyw * s;
  const P = (x, y) => [ox + x * s, oy + y * s];
  // 线宽与站圈大小跟随示意图自身的缩放，而不是卡片宽度：整张图等比放大 / 缩小
  const u = s / (PREVIEW_DESIGN_W / fw);

  // 3) 满幅底图：以同一锚点铺满画面（cover 世界范围），绝不拉伸
  c.fillStyle = '#e9e2d3';
  c.fillRect(0, 0, cw, ch);
  const sBg = Math.max(cw / world.w, ch / world.h, s * 1.04);
  const bgOx = cw / 2 - cxw * sBg, bgOy = ch / 2 - cyw * sBg;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(bg, 0, 0, Math.round(world.w * bgScaleFor(cityId)), Math.round(world.h * bgScaleFor(cityId)),
    bgOx, bgOy, world.w * sBg, world.h * sBg);

  // 4) 纸面罩层：压低地图细节对比，让示意线路成为主角
  const wash = c.createLinearGradient(0, 0, 0, ch);
  wash.addColorStop(0, 'rgba(247,242,232,0.44)');
  wash.addColorStop(0.55, 'rgba(247,241,229,0.34)');
  wash.addColorStop(1, 'rgba(239,231,215,0.58)');
  c.fillStyle = wash; c.fillRect(0, 0, cw, ch);
  // 四角轻微暗角，让画面更聚焦
  const vg = c.createRadialGradient(cw * 0.5, ch * 0.48, Math.min(cw, ch) * 0.22, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72);
  vg.addColorStop(0, 'rgba(35,45,38,0)');
  vg.addColorStop(1, 'rgba(35,45,38,0.22)');
  c.fillStyle = vg; c.fillRect(0, 0, cw, ch);

  // 5) 自由大城：淡淡的重点功能区 + 既有站小点
  if (cfg.isFree && typeof plannerZonesFor === 'function') {
    c.save();
    plannerZonesFor(cityId).forEach(z => {
      if (z.tier !== 1) return;
      const pts = z.poly.map(p => { const q = P(p[0], p[1]); return [q[0], q[1]]; });
      sPath(c, pts, true);
      c.fillStyle = hexToRgba(z.meta.color, 0.15);
      c.fill();
    });
    c.restore();
    if (typeof plannerPlaces === 'function') {
      plannerPlacesFor(cityId).forEach(p => {
        if (!plannerPresetsFor(cityId).includes(p.name)) return;
        const q = P(p.x, p.y);
        if (q[0] < 6 || q[0] > cw - 6 || q[1] < 6 || q[1] > ch - 6) return;
        const rr = 1.5 * Math.max(0.85, Math.min(1.4, u));
        c.beginPath(); c.arc(q[0], q[1], rr, 0, Math.PI * 2);
        c.fillStyle = 'rgba(252,248,239,0.9)'; c.fill();
        c.lineWidth = 1; c.strokeStyle = 'rgba(30,48,44,0.5)'; c.stroke();
      });
    }
  }

  // 6) 示意线路：先按取景尺度简化走向，再转成八角折线；站点沿线路等距排布（近似位置，线条干净不打折）
  const tol = Math.max(bw, bh) * 0.045;
  const schem = cfg.routes.map(r => {
    const raw = r.pts.slice();
    const poly = raw.length >= 2 ? previewOcto(previewSimplify(raw, tol)) : raw;
    const color = (cityId !== 'yunqi' && REAL_LINE_COLORS[+r.no]) ? REAL_LINE_COLORS[+r.no] : r.color;
    return { no: r.no, color, poly, n: raw.length, pts: raw };
  });
  const lw = Math.max(1.8, Math.min(4.2, cfg.routeWidth * 0.8 * u));
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  const pathOf = pts => { c.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); };
  schem.forEach(r => {
    pathOf(r.poly);
    c.strokeStyle = 'rgba(250,246,238,0.92)'; c.lineWidth = lw + 2 * Math.max(0.9, u); c.stroke();
    pathOf(r.poly);
    c.strokeStyle = r.color; c.lineWidth = lw; c.stroke();
  });
  c.restore();

  // 7) 站点与换乘：站点用小圆点沿线路等距排布；两条线路相交处画一枚小换乘环
  const dr = Math.max(1.5, Math.min(2.8, cfg.dot * 0.62 * u));
  schem.forEach(r => {
    previewAlong(r.poly, r.n).forEach(p => {
      const q = P(p[0], p[1]);
      c.beginPath(); c.arc(q[0], q[1], dr, 0, Math.PI * 2);
      c.fillStyle = '#fcf8ef'; c.fill();
      c.lineWidth = Math.max(1.1, lw * 0.42); c.strokeStyle = r.color; c.stroke();
    });
  });
  const hits = [];
  for (let i = 0; i < schem.length; i++) {
    for (let j = i + 1; j < schem.length; j++) {
      const A = schem[i].poly, B = schem[j].poly;
      for (let m = 0; m < A.length - 1; m++) {
        for (let k = 0; k < B.length - 1; k++) {
          const pt = previewSegInter(A[m], A[m + 1], B[k], B[k + 1]);
          if (pt && !hits.some(h => dist(h[0], h[1], pt[0], pt[1]) < tol * 0.5)) hits.push(pt);
        }
      }
    }
  }
  hits.forEach(h => {
    const q = P(h[0], h[1]);
    c.beginPath(); c.arc(q[0], q[1], dr + 1.5, 0, Math.PI * 2);
    c.fillStyle = '#fbf6eb'; c.fill();
    c.lineWidth = 1.3 * Math.max(1, u * 0.9); c.strokeStyle = '#1c302d'; c.stroke();
  });

  // 8a) 重点站名：只标几座地标站，避免小卡片变成字海
  if (cfg.labels && cfg.labels.length) {
    const byName = new Map(((CITY_DEFS[cityId] && CITY_DEFS[cityId].selfBuild) ? plannerPlacesFor(cityId) : CITY_DEFS[cityId].stations).map(p => [p.name, p]));
    const taken = [];
    ctx_save_label: {
      c.save();
      const fs = Math.max(7.5, Math.min(11, 9 * Math.max(0.9, u)));
      c.font = `600 ${fs.toFixed(1)}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
      c.textAlign = 'left'; c.textBaseline = 'middle';
      cfg.labels.forEach(name => {
        const pl = byName.get(name); if (!pl) return;
        const q = P(pl.x, pl.y);
        const tw = c.measureText(name).width;
        const bx = q[0] + 6, by = q[1] - fs * 0.9;
        const box = [bx - 2, by - fs * 0.7, bx + tw + 2, by + fs * 0.7];
        if (box[0] < 4 || box[2] > cw - 4 || box[1] < 4 || box[3] > ch - 12) return;
        for (const t of taken) if (box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]) return;
        taken.push(box);
        c.lineWidth = 2.8; c.strokeStyle = 'rgba(250,246,238,0.92)';
        c.strokeText(name, bx, by);
        c.fillStyle = '#243a35'; c.fillText(name, bx, by);
      });
      c.restore();
    }
  }

  // 8b) 线路端点号牌：像真实地铁图一样，一眼看出有几条线、分别叫什么
  if (cfg.routes.length <= 12) {
    const badgeBoxes = [];
    cfg.routes.forEach(r => {
      const ends = [r.pts[0], r.pts[r.pts.length - 1]];
      ends.forEach((pt, k) => {
        if (!pt) return;
        const q = P(pt[0], pt[1]);
        if (q[0] < 6 || q[0] > cw - 6 || q[1] < 6 || q[1] > ch - 6) return;
        const rad = Math.max(5.6, Math.min(9, 7 * Math.max(0.9, u)));
        const bx = q[0] + (k === 0 ? -rad - 1 : rad + 1), by = q[1] + (k === 0 ? -rad - 1 : rad + 1);
        if (bx < rad || bx > cw - rad || by < rad || by > ch - rad) return;
        const bb = [bx - rad - 2, by - rad - 2, bx + rad + 2, by + rad + 2];
        if (badgeBoxes.some(t => bb[0] < t[2] && bb[2] > t[0] && bb[1] < t[3] && bb[3] > t[1])) return;
        badgeBoxes.push(bb);
        c.beginPath(); c.arc(bx, by, rad, 0, Math.PI * 2);
        c.fillStyle = r.color; c.fill();
        c.lineWidth = 1.3; c.strokeStyle = 'rgba(253,249,241,0.95)'; c.stroke();
        c.fillStyle = '#fffaf0';
        c.font = `700 ${Math.max(7, rad * 0.95).toFixed(1)}px "PingFang SC","Microsoft YaHei",sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(r.no, bx, by + 0.3);
      });
    });
  }

  // 8c) 自由大城：可亲手新建车站的点位（虚线圆环 + 小十字）
  if (cfg.buildSpots) {
    c.save();
    cfg.buildSpots.forEach(([x, y]) => {
      const q = P(x, y);
      if (q[0] < 10 || q[0] > cw - 10 || q[1] < 10 || q[1] > ch - 10) return;
      const r = dr + 2.4;
      c.strokeStyle = 'rgba(252,247,237,0.92)'; c.lineWidth = 3.2;
      c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(41,60,54,0.82)'; c.lineWidth = 1.4; c.setLineDash([2.4, 2.2]);
      c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(q[0] - 2.4, q[1]); c.lineTo(q[0] + 2.4, q[1]);
      c.moveTo(q[0], q[1] - 2.4); c.lineTo(q[0], q[1] + 2.4); c.stroke();
    });
    c.restore();
  }

  // 9) 卡片底部的纸色渐隐，便于叠放标签
  const foot = c.createLinearGradient(0, ch * 0.72, 0, ch);
  foot.addColorStop(0, 'rgba(245,239,228,0)');
  foot.addColorStop(1, 'rgba(244,238,226,0.5)');
  c.fillStyle = foot; c.fillRect(0, ch * 0.72, cw, ch * 0.28);
}
