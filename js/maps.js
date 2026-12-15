/* ============================================================
   地图构建缓存与选城预览（纸本图集风格）
   ============================================================ */
'use strict';

const CITY_BACKGROUNDS = {};

function getCityBackground(cityId) {
  const key = bgKeyFor(cityId);
  if (!CITY_BACKGROUNDS[key]) {
    const { canvas, ctx } = createBackgroundCanvas();
    if (key === 'chengdu') paintChengdu(ctx);
    else paintYunqi(ctx);
    // 统一加一层极淡的暖色罩，保证叠加线路后仍然柔和
    ctx.save();
    ctx.fillStyle = 'rgba(255,250,240,0.025)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.restore();
    CITY_BACKGROUNDS[key] = canvas;
  }
  return CITY_BACKGROUNDS[key];
}

/* ------------------------- 三张图的示意线网配置 -------------------------
   预览不是把整座城的线路硬画上去：每张图只挑 2~3 条最具辨识度的走廊，
   用平滑曲线与少量站点构成海报式示意图。 */
const PREVIEW_CONFIGS = {
  chengdu: {
    routeWidth: 4.4,
    dot: 3.1,
    isFree: false,
    routes: [
      { color: '#c9472f', pts: [[342, 352], [536, 422], [760, 435], [826, 422], [905, 366], [1022, 436]] },
      { color: '#2b5e8c', pts: [[736, 300], [760, 435], [688, 522], [772, 682], [832, 770], [1016, 866]] }
    ],
    extras: []
  },
  yunqi: {
    routeWidth: 4.2,
    dot: 3.0,
    isFree: false,
    routes: [
      { color: '#1f6f66', pts: [[300, 565], [388, 560], [612, 490], [808, 470], [908, 478], [982, 462], [1165, 520]] },
      { color: '#c16a35', pts: [[660, 195], [555, 250], [565, 450], [808, 470], [675, 735], [805, 885], [1110, 830]] }
    ],
    extras: []
  },
  blank: {
    routeWidth: 3.6,
    dot: 2.7,
    isFree: true,
    routes: [
      { color: '#c9472f', pts: [[342, 352], [760, 435], [1022, 436], [1284, 556], [1938, 660], [2040, 310]] },
      { color: '#2b5e8c', pts: [[736, 300], [760, 435], [772, 682], [832, 770], [1016, 866]] },
      { color: '#2f7f6d', pts: [[340, 1264], [620, 1334], [842, 1232], [1060, 1332], [1580, 1264], [1590, 1010]] }
    ],
    // 可亲手新建车站的示意点位（虚线圆环）
    buildSpots: [[2058, 660], [150, 1206], [1462, 1212], [944, 1180]]
  }
};

function previewSmoothPath(c, pts) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    c.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
  }
}

function renderCityPreview(canvas, cityId) {
  const city = CITY_DEFS[cityId];
  if (!city) return;
  const cfg = PREVIEW_CONFIGS[cityId];
  if (!cfg) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || 520, ch = canvas.clientHeight || 220;
  if (!cw || !ch) return;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  const world = worldOf(cityId);
  const bg = getCityBackground(cityId);

  // 1) 计算示意线路的屏幕取景（保证多宽多矮的卡片上路线都能完整、留白均衡）
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const addPt = (x, y) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; };
  cfg.routes.forEach(r => r.pts.forEach(p => addPt(p[0], p[1])));
  if (cfg.isFree && typeof plannerPlaces === 'function') {
    plannerPlaces().forEach(p => { if (FREE_PRESET_PLACES.includes(p.name)) addPt(p.x, p.y); });
  }
  const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
  const padX = Math.max(26, cw * 0.085), padTop = Math.max(20, ch * 0.13), padBottom = Math.max(18, ch * 0.11);
  const s = Math.min((cw - padX * 2) / bw, (ch - padTop - padBottom) / bh);
  const cxw = (minX + maxX) / 2, cyw = (minY + maxY) / 2;
  const ox = cw / 2 - cxw * s;
  const oy = (padTop + (ch - padBottom)) / 2 - cyw * s;
  const P = (x, y) => [ox + x * s, oy + y * s];

  // 2) 满幅底图：以示意中心为锚点稍微放大，保证卡片四边被地图铺满
  c.fillStyle = '#e9e2d3';
  c.fillRect(0, 0, cw, ch);
  const sBg = Math.max(s * 1.03, cw / world.w * 1.02, ch / world.h * 1.02);
  const bgOx = cw / 2 - cxw * sBg, bgOy = ch / 2 - cyw * sBg;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(bg, 0, 0, Math.round(world.w * BG_SCALE), Math.round(world.h * BG_SCALE),
    bgOx, bgOy, world.w * sBg, world.h * sBg);

  // 3) 纸面罩层：压低地图细节对比，让示意线路成为主角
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

  // 4) 自由大城：淡淡的重点功能区 + 既有站小点
  if (cfg.isFree && typeof PLANNER_ZONES !== 'undefined') {
    c.save();
    PLANNER_ZONES.forEach(z => {
      if (z.tier !== 1) return;
      const pts = z.poly.map(p => { const q = P(p[0], p[1]); return [q[0], q[1]]; });
      sPath(c, pts, true);
      c.fillStyle = hexToRgba(z.meta.color, 0.15);
      c.fill();
    });
    c.restore();
    if (typeof plannerPlaces === 'function') {
      plannerPlaces().forEach(p => {
        if (!FREE_PRESET_PLACES.includes(p.name)) return;
        const q = P(p.x, p.y);
        if (q[0] < 6 || q[0] > cw - 6 || q[1] < 6 || q[1] > ch - 6) return;
        c.beginPath(); c.arc(q[0], q[1], 2.5, 0, Math.PI * 2);
        c.fillStyle = 'rgba(252,248,239,0.94)'; c.fill();
        c.lineWidth = 1.5; c.strokeStyle = 'rgba(30,48,44,0.62)'; c.stroke();
      });
    }
  }

  // 5) 示意线路：纸色描边 + 平滑色带
  const lw = Math.max(3.2, Math.min(5.2, cfg.routeWidth * (cw / 390) * 0.92));
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  cfg.routes.forEach(r => {
    const pts = r.pts.map(p => P(p[0], p[1]));
    previewSmoothPath(c, pts);
    c.strokeStyle = 'rgba(250,246,238,0.94)'; c.lineWidth = lw + 3.4; c.stroke();
    previewSmoothPath(c, pts);
    c.strokeStyle = r.color; c.lineWidth = lw; c.stroke();
  });
  c.restore();

  // 6) 站点：普通站为纸色圆点 + 线路色描边；多线交汇处为墨色换乘环
  const stationHits = {};
  cfg.routes.forEach(r => r.pts.forEach(p => {
    const k = Math.round(p[0] / 6) + ',' + Math.round(p[1] / 6);
    if (!stationHits[k]) stationHits[k] = { p, colors: [] };
    stationHits[k].colors.push(r.color);
  }));
  const dr = Math.max(2.6, Math.min(4.4, cfg.dot * (cw / 390) * 0.96));
  Object.values(stationHits).forEach(h => {
    const q = P(h.p[0], h.p[1]);
    const uni = [...new Set(h.colors)];
    if (uni.length >= 2) {
      c.beginPath(); c.arc(q[0], q[1], dr + 1.6, 0, Math.PI * 2);
      c.fillStyle = '#fbf6eb'; c.fill();
      c.lineWidth = 2.2; c.strokeStyle = '#1c302d'; c.stroke();
      c.beginPath(); c.arc(q[0], q[1], 1.6, 0, Math.PI * 2);
      c.fillStyle = '#1c302d'; c.fill();
    } else {
      c.beginPath(); c.arc(q[0], q[1], dr, 0, Math.PI * 2);
      c.fillStyle = '#fcf8ef'; c.fill();
      c.lineWidth = Math.max(1.7, lw * 0.44); c.strokeStyle = uni[0]; c.stroke();
    }
  });

  // 7) 自由大城：可亲手新建车站的点位（虚线圆环 + 小十字）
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

  // 8) 卡片底部的纸色渐隐，便于叠放标签
  const foot = c.createLinearGradient(0, ch * 0.72, 0, ch);
  foot.addColorStop(0, 'rgba(245,239,228,0)');
  foot.addColorStop(1, 'rgba(244,238,226,0.5)');
  c.fillStyle = foot; c.fillRect(0, ch * 0.72, cw, ch * 0.28);
}
