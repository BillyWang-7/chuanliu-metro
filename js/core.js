/* ============================================================
   川流地铁 · 地图绘制基础库
   成都：2400 × 1500（2 倍缓存的经典成都底图，含完整大成都地理）
   云栖：5000 × 5000 的「山海自由城」国家级地图（降采样缓存，兼顾内存）
   ============================================================ */
'use strict';

const WORLD_W = 2400;
const WORLD_H = 1500;
const BG_SCALE = 2;
const CITY_WORLD = {
  chengdu: { w: 2400, h: 1500 },
  yunqi: { w: 5000, h: 5000 },
  blank: { w: 2400, h: 1500 }   // 成都 · 自由大城
};
const BG_SCALES = { chengdu: 2, yunqi: 1.04, blank: 2 };
function bgScaleFor(cityId) { return BG_SCALES[cityId] || 1; }
function worldOf(cityId) {
  return CITY_WORLD[cityId] || CITY_WORLD.chengdu;
}
function bgKeyFor(cityId) {
  return cityId === 'blank' ? 'chengdu' : cityId;
}
/* 山海云栖的东海海岸线：底图、地形判定与选址共用同一条曲线 */
function coastX(y) {
  return 4390 + 175 * Math.sin(y / 610) + 62 * Math.sin(y / 185 + 0.7);
}
const YQ_ISLANDS = [[4610,930,72,44],[4720,1240,58,40],[4680,2630,64,38],[4760,4210,88,50],[4830,3040,54,34],[4520,3620,46,28],[4330,3310,105,75],[4350,2210,85,60],[4260,2510,90,65],[4230,2810,123,90]];
function isOcean(x,y) {
  return x > coastX(y)+8 && !YQ_ISLANDS.some(([cx,cy,rx,ry]) =>
    ((x-cx)/rx)**2 + ((y-cy)/ry)**2 <= 1);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const pick = (arr, rng) => arr[Math.floor(rng() * arr.length) % arr.length];

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}

function distToPolyline(px, py, pts) {
  let m = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, py, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < m) m = d;
  }
  return m;
}

/* Catmull-Rom 转贝塞尔，让道路与河流更柔顺 */
function sPath(ctx, pts, closed) {
  if (!pts.length) return;
  const n = pts.length;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (closed) {
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1]
      );
    }
    ctx.closePath();
  } else {
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
      ctx.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6,
        p2[0], p2[1]
      );
    }
  }
}

function strokeSmooth(ctx, pts, color, width, opt) {
  opt = opt || {};
  ctx.save();
  ctx.lineCap = opt.cap || 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (opt.dash) ctx.setLineDash(opt.dash);
  if (opt.alpha != null) ctx.globalAlpha = opt.alpha;
  sPath(ctx, pts, !!opt.closed);
  ctx.stroke();
  ctx.restore();
}

function drawRoad(ctx, pts, width, opt) {
  if(ctx.snowLayer && width>=5)ctx.snowLayer.roads.push([pts,width,opt||{}]);
  opt = opt || {};
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // 道路投影
  ctx.strokeStyle = opt.shadow || 'rgba(60,60,48,0.10)';
  ctx.lineWidth = width + 4;
  ctx.save(); ctx.translate(1.5, 2.5); sPath(ctx, pts, !!opt.closed); ctx.stroke(); ctx.restore();
  // 路缘
  ctx.strokeStyle = opt.casing || '#cec6b4';
  ctx.lineWidth = width + 2.4;
  sPath(ctx, pts, !!opt.closed); ctx.stroke();
  // 路面
  ctx.strokeStyle = opt.fill || '#fbf7ec';
  ctx.lineWidth = width;
  sPath(ctx, pts, !!opt.closed); ctx.stroke();
  if (opt.center) {
    ctx.strokeStyle = opt.centerColor || 'rgba(180,160,120,0.55)';
    ctx.lineWidth = Math.max(0.8, width * 0.10);
    ctx.setLineDash(opt.dash || [6, 7]);
    sPath(ctx, pts, !!opt.closed); ctx.stroke();
  }
  ctx.restore();
}

function smoothPolylinePoints(pts, segs) {
  // 仅用于近似：返回沿折线加密的点（不用于精确几何）
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let s = 0; s < segs; s++) {
      const t = s / segs;
      out.push([lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function makeBlob(cx, cy, rx, ry, n, rng, jitter, rot) {
  jitter = jitter == null ? 0.12 : jitter;
  rot = rot || 0;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rot;
    const r = 1 + (rng() - 0.5) * 2 * jitter;
    pts.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]);
  }
  return pts;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

function drawBlob(ctx, pts, fill, stroke, lw, alpha) {
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  sPath(ctx, pts, true);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  ctx.restore();
}

/* ------------------------- 自然元素 ------------------------- */

const TREE_PALETTES = {
  spring: ['#9fbf8d', '#8db27f', '#b3cf9c', '#7fa676'],
  deep: ['#6f9a7e', '#5f8c76', '#84ac8c', '#54806b'],
  autumn: ['#d9b46a', '#cf9d55', '#e3c47f', '#b9884b'],
  pink: ['#efb6c1', '#e9a0b1', '#f5c9d0', '#dd8da4'],
  jade: ['#79a98c', '#689a80', '#8eb99c', '#5a8b74'],
  olive: ['#a4b27f', '#93a171', '#b7c390', '#849368'],
  mist: ['#8fa9a0', '#7e9a92', '#a1b8ae', '#718d86']
};

function drawTree(ctx, x, y, r, palette, rng, opt) {
  opt = opt || {};
  ctx.save();
  ctx.globalAlpha = opt.alpha == null ? 1 : opt.alpha;
  ctx.fillStyle = 'rgba(40,55,45,0.13)';
  ctx.beginPath();
  ctx.ellipse(x + r * 0.35, y + r * 0.45, r * 1.02, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette[0];
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = palette[1];
  ctx.beginPath(); ctx.arc(x - r * 0.28, y + r * 0.18, r * 0.72, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = palette[2];
  ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.3, r * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = palette[3];
  ctx.globalAlpha *= 0.7;
  ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.1, r * 0.36, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function scatterTrees(ctx, region, count, palette, rng, opt) {
  opt = opt || {};
  const { cx, cy, rx, ry } = region;
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const rr = Math.sqrt(rng());
    const x = cx + Math.cos(a) * rx * rr;
    const y = cy + Math.sin(a) * ry * rr;
    if (opt.filter && !opt.filter(x, y)) continue;
    drawTree(ctx, x, y, (opt.rMin || 3.2) + rng() * ((opt.rMax || 6) - (opt.rMin || 3.2)), palette, rng, opt);
  }
}

function drawLake(ctx, opt) {
  const { cx, cy, rx, ry, rng } = opt;
  const n = opt.n || 20;
  const green = makeBlob(cx, cy, rx + 14, ry + 12, n, rng, 0.07, 0.2);
  drawBlob(ctx, green, opt.rim || 'rgba(190,214,178,0.78)');
  const bank = makeBlob(cx, cy, rx + 4.5, ry + 4, n, rng, 0.08, 0.35);
  drawBlob(ctx, bank, opt.bank || '#d8d0bd');
  const shore = makeBlob(cx, cy, rx + 1.5, ry + 1.2, n, rng, 0.085, 0.42);
  drawBlob(ctx, shore, '#f3ecd9');
  const water = makeBlob(cx, cy, rx, ry, n, rng, 0.085, 0.42);
  const g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  g.addColorStop(0, opt.waterLight || '#b3dadd');
  g.addColorStop(0.55, opt.water || '#8fc4ca');
  g.addColorStop(1, opt.waterDeep || '#77b1ba');
  drawBlob(ctx, water, g);
  // 水波纹
  ctx.save();
  sPath(ctx, water, true); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  for (let i = 0; i < (opt.ripples || 8); i++) {
    const x = cx + (rng() - 0.5) * rx * 1.5;
    const y = cy + (rng() - 0.5) * ry * 1.5;
    const w = 8 + rng() * 16;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.quadraticCurveTo(x, y - 2.2, x + w / 2, y); ctx.stroke();
  }
  ctx.restore();
  return { water, bank };
}

function drawField(ctx, cx, cy, w, h, rot, color, rows, rng) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(rot || 0);
  ctx.fillStyle = color;
  const r = 6;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + r, -h / 2);
  ctx.arcTo(w / 2, -h / 2, w / 2, h / 2, r);
  ctx.arcTo(w / 2, h / 2, -w / 2, h / 2, r);
  ctx.arcTo(-w / 2, h / 2, -w / 2, -h / 2, r);
  ctx.arcTo(-w / 2, -h / 2, w / 2, -h / 2, r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 1;
  const n = rows || 6;
  for (let i = 1; i < n; i++) {
    const y = -h / 2 + (h * i) / n;
    ctx.beginPath(); ctx.moveTo(-w / 2 + 5, y); ctx.lineTo(w / 2 - 5, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(80,90,60,0.13)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}

/* ------------------------- 建筑元素 ------------------------- */

function drawRoofBuilding(ctx, x, y, w, h, rot, palette, rng, opt) {
  opt = opt || {};
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot || 0);
  registerRoof(ctx,0,0,w,h);
  const shadow = opt.shadow || 'rgba(45,50,40,0.15)';
  // 阴影
  ctx.fillStyle = shadow;
  ctx.fillRect(-w / 2 + 3.2, -h / 2 + 4, w, h);
  // 侧立面（俯视偏移）
  ctx.fillStyle = opt.side || '#bdb09b';
  ctx.fillRect(-w / 2 + 1.6, -h / 2 + 2, w, h);
  // 屋顶
  const roof = opt.roof || palette[Math.floor(rng() * palette.length)];
  ctx.fillStyle = roof;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // 屋顶高光与内框
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-w / 2, -h / 2, w, Math.max(1.6, h * 0.16));
  ctx.strokeStyle = 'rgba(60,55,45,0.16)';
  ctx.lineWidth = 0.9;
  ctx.strokeRect(-w / 2 + 0.8, -h / 2 + 0.8, w - 1.6, h - 1.6);
  if (w > 11 && h > 9) {
    // 屋顶细节：天窗 / 设备间
    if (rng() > 0.45) {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(-w * 0.22, -h * 0.16, w * 0.26, h * 0.3);
    }
    if (rng() > 0.55) {
      ctx.fillStyle = opt.side || '#bdb09b';
      ctx.fillRect(w * 0.12, h * 0.05, Math.max(3, w * 0.2), Math.max(3, h * 0.22));
    }
  }
  ctx.restore();
}

function drawOblique(ctx, x, y, w, d, h, pal, opt) {
  opt = opt || {};
  const rng = opt.rng || Math.random;
  const ux = -h * 0.24, uy = -h * 0.58;
  ctx.save();
  ctx.translate(x, y);
  // 地面阴影
  ctx.fillStyle = opt.shadow || 'rgba(35,45,40,0.20)';
  ctx.beginPath();
  ctx.ellipse(4 + ux * 0.25, 5 + h * 0.05, w * 0.62 + Math.abs(ux) * 0.18, d * 0.48, -0.18, 0, Math.PI * 2);
  ctx.fill();
  const bx0 = -w / 2, bx1 = w / 2, by0 = -d / 2, by1 = d / 2;
  // 右侧立面
  ctx.fillStyle = pal.side;
  ctx.beginPath();
  ctx.moveTo(bx1, by0); ctx.lineTo(bx1, by1);
  ctx.lineTo(bx1 + ux, by1 + uy); ctx.lineTo(bx1 + ux, by0 + uy);
  ctx.closePath(); ctx.fill();
  // 正面立面
  ctx.fillStyle = pal.front;
  ctx.beginPath();
  ctx.moveTo(bx0, by1); ctx.lineTo(bx1, by1);
  ctx.lineTo(bx1 + ux, by1 + uy); ctx.lineTo(bx0 + ux, by1 + uy);
  ctx.closePath(); ctx.fill();
  // 玻璃竖纹 / 材质
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx0, by1); ctx.lineTo(bx1, by1);
  ctx.lineTo(bx1 + ux, by1 + uy); ctx.lineTo(bx0 + ux, by1 + uy);
  ctx.closePath(); ctx.clip();
  if (pal.bands) {
    ctx.strokeStyle = pal.bands;
    ctx.lineWidth = 1;
    for (let v = 0.18; v < 1; v += pal.bandGap || 0.18) {
      ctx.beginPath();
      ctx.moveTo(bx0 + ux, by1 + uy + h * 0.58 * v);
      ctx.lineTo(bx1 + ux, by1 + uy + h * 0.58 * v);
      ctx.stroke();
    }
  }
  // 正立面窗格
  const cols = Math.min(7, Math.max(2, Math.floor(w / 6)));
  const rows = Math.min(14, Math.max(2, Math.floor(h / 6)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.28) / cols, v = (r + 0.28) / rows;
      const u2 = (c + 0.72) / cols, v2 = (r + 0.66) / rows;
      const xA = bx0 + (bx1 - bx0) * u, xB = bx0 + (bx1 - bx0) * u2;
      const yTop = by1 + uy * (1 - v), yBot = by1 + uy * (1 - v2);
      ctx.fillStyle = pal.windows || 'rgba(255,255,255,0.36)';
      ctx.globalAlpha = 0.45 + rng() * 0.5;
      ctx.beginPath();
      ctx.moveTo(xA + ux, yTop); ctx.lineTo(xB + ux, yTop);
      ctx.lineTo(xB + ux, yBot); ctx.lineTo(xA + ux, yBot); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // 右侧立面窗格
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(bx1, by0); ctx.lineTo(bx1, by1);
  ctx.lineTo(bx1 + ux, by1 + uy); ctx.lineTo(bx1 + ux, by0 + uy);
  ctx.closePath(); ctx.clip();
  const colsS = Math.min(5, Math.max(1, Math.floor(d / 6)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < colsS; c++) {
      const u = (c + 0.3) / colsS, v = (r + 0.3) / rows;
      const u2 = (c + 0.7) / colsS, v2 = (r + 0.65) / rows;
      const yA = by0 + (by1 - by0) * u, yB = by0 + (by1 - by0) * u2;
      const xT = bx1 + ux * (1 - v), xB = bx1 + ux * (1 - v2);
      ctx.fillStyle = pal.windows || 'rgba(255,255,255,0.3)';
      ctx.globalAlpha = 0.28 + rng() * 0.35;
      ctx.beginPath();
      ctx.moveTo(xT, yA + uy); ctx.lineTo(xT, yB + uy);
      ctx.lineTo(xB, yB + uy); ctx.lineTo(xB, yA + uy); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // 顶面
  registerRoof(ctx,ux,uy,w,d);
  ctx.fillStyle = pal.roof;
  ctx.beginPath();
  ctx.moveTo(bx0 + ux, by0 + uy); ctx.lineTo(bx1 + ux, by0 + uy);
  ctx.lineTo(bx1 + ux, by1 + uy); ctx.lineTo(bx0 + ux, by1 + uy);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (pal.crown) {
    ctx.fillStyle = pal.crown;
    ctx.fillRect(bx0 + ux + w * 0.22, by0 + uy + d * 0.22, w * 0.56, d * 0.56);
  }
  ctx.restore();
}

const GLASS_PALETTES = {
  cobalt: { front: '#6f93c4', side: '#4f74a4', roof: '#a9c4e2', windows: '#e9f3ff', bands: 'rgba(255,255,255,0.16)' },
  teal: { front: '#5f9ba0', side: '#437b82', roof: '#a3c9cb', windows: '#e7f7f4', bands: 'rgba(255,255,255,0.15)' },
  slate: { front: '#8297ab', side: '#64798e', roof: '#bdcbd8', windows: '#f2f7fb', bands: 'rgba(255,255,255,0.14)' },
  coral: { front: '#d98b73', side: '#b86d59', roof: '#f0b9a5', windows: '#fff1e8' },
  sand: { front: '#d8bc93', side: '#b99a70', roof: '#f0dcbc', windows: '#fffaf0' },
  plum: { front: '#9383b3', side: '#746392', roof: '#c3b5da', windows: '#f5efff' },
  jade: { front: '#6ba892', side: '#4d8773', roof: '#a9d2c0', windows: '#ecfaf4' }
};

function drawPagoda(ctx, x, y, s, col) {
  col = col || {};
  const roof = col.roof || '#b25a43', roof2 = col.roof2 || '#8f4335', wall = col.wall || '#f0e4cd', trim = col.trim || '#d8b36a';
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(40,45,35,0.16)';
  ctx.beginPath(); ctx.ellipse(4, 3, 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8cdb8';
  ctx.fillRect(-13 * s, -3 * s, 26 * s, 6 * s);
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const baseY = -3 * s - i * 12.5 * s;
    const w = (22 - i * 4.2) * s;
    ctx.fillStyle = wall;
    ctx.fillRect(-w * 0.34, baseY - 10 * s, w * 0.68, 10 * s);
    ctx.fillStyle = roof2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.62, baseY - 8 * s);
    ctx.quadraticCurveTo(-w * 0.44, baseY - 9.5 * s, -w * 0.32, baseY - 13 * s);
    ctx.lineTo(w * 0.32, baseY - 13 * s);
    ctx.quadraticCurveTo(w * 0.44, baseY - 9.5 * s, w * 0.62, baseY - 8 * s);
    ctx.quadraticCurveTo(w * 0.38, baseY - 10.5 * s, w * 0.3, baseY - 11 * s);
    ctx.lineTo(-w * 0.3, baseY - 11 * s);
    ctx.quadraticCurveTo(-w * 0.38, baseY - 10.5 * s, -w * 0.62, baseY - 8 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = roof; ctx.lineWidth = 1.4 * s; ctx.stroke();
  }
  ctx.fillStyle = trim;
  ctx.fillRect(-1.2 * s, -3 * s - tiers * 12.5 * s - 4 * s, 2.4 * s, 12 * s);
  ctx.beginPath(); ctx.arc(0, -3 * s - tiers * 12.5 * s - 5 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawTempleHall(ctx, x, y, w, h, rot, col, rng) {
  col = col || {};
  const roof = col.roof || '#7f938e', roofDark = col.roofDark || '#657b77', trim = col.trim || '#c9a25c';
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.fillStyle = 'rgba(40,45,35,0.17)';
  ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
  // 墙体
  ctx.fillStyle = col.wall || '#f4ead9';
  ctx.fillRect(-w / 2 + 2.5, -h / 2 + 3, w, h);
  // 飞檐屋顶
  ctx.fillStyle = roofDark;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 5, -h / 2 - 1);
  ctx.quadraticCurveTo(-w / 2, -h / 2 - 4, -w / 2 + 5, -h / 2 + 3);
  ctx.lineTo(-w / 2 + 7, h / 2 - 1);
  ctx.quadraticCurveTo(-w / 2, h / 2 + 3, -w / 2 - 5, h / 2 + 4);
  ctx.quadraticCurveTo(-w / 2 - 1, h / 2 - 2, -w / 2 - 2, -h / 2 + 2);
  ctx.quadraticCurveTo(-w / 2 - 1, -h / 2 - 2, -w / 2 - 5, -h / 2 - 1);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w / 2 + 5, -h / 2 - 1);
  ctx.quadraticCurveTo(w / 2, -h / 2 - 4, w / 2 - 5, -h / 2 + 3);
  ctx.lineTo(w / 2 - 7, h / 2 - 1);
  ctx.quadraticCurveTo(w / 2, h / 2 + 3, w / 2 + 5, h / 2 + 4);
  ctx.quadraticCurveTo(w / 2 + 1, h / 2 - 2, w / 2 + 2, -h / 2 + 2);
  ctx.quadraticCurveTo(w / 2 + 1, -h / 2 - 2, w / 2 + 5, -h / 2 - 1);
  ctx.closePath(); ctx.fill();
  // 主屋顶
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 3, -h / 2 + 1);
  ctx.quadraticCurveTo(-w / 2, -h / 2 - 2, -w / 2 + 4, -h / 2 + 2);
  ctx.lineTo(w / 2 - 4, -h / 2 + 2);
  ctx.quadraticCurveTo(w / 2, -h / 2 - 2, w / 2 + 3, -h / 2 + 1);
  ctx.lineTo(w / 2 + 4, h / 2 - 1);
  ctx.quadraticCurveTo(w / 2, h / 2 + 2, w / 2 - 4, h / 2 - 2);
  ctx.lineTo(-w / 2 + 4, h / 2 - 2);
  ctx.quadraticCurveTo(-w / 2, h / 2 + 2, -w / 2 - 4, h / 2 - 1);
  ctx.closePath(); ctx.fill();
  // 瓦垄
  ctx.strokeStyle = 'rgba(35,40,35,0.16)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 7; i++) {
    const y = -h / 2 + 3 + (h - 5) * (i / 7);
    ctx.beginPath(); ctx.moveTo(-w / 2 + 2, y); ctx.lineTo(w / 2 - 2, y); ctx.stroke();
  }
  // 正脊
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-w * 0.36, -h * 0.06); ctx.lineTo(w * 0.36, -h * 0.06); ctx.stroke();
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.arc(-w * 0.37, -h * 0.06, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.37, -h * 0.06, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawStadium(ctx, x, y, rx, ry, rot) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.fillStyle = 'rgba(40,45,35,0.15)';
  ctx.beginPath(); ctx.ellipse(3, 4, rx + 4, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9d2c1';
  ctx.beginPath(); ctx.ellipse(0, 0, rx + 5, ry + 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c78168';
  ctx.beginPath(); ctx.ellipse(0, 0, rx + 2, ry + 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 1.5, ry - 1.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#8fbd83';
  ctx.beginPath(); ctx.ellipse(0, 0, rx - 5, ry - 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
  ctx.strokeRect(-rx * 0.38, -ry * 0.32, rx * 0.76, ry * 0.64);
  ctx.beginPath(); ctx.moveTo(0, -ry * 0.32); ctx.lineTo(0, ry * 0.32); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.13, ry * 0.13, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawPlane(ctx, x, y, s, rot, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
  ctx.fillStyle = color || '#fdfdf8';
  ctx.strokeStyle = 'rgba(70,85,90,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.quadraticCurveTo(3, -10, 3, -4);
  ctx.lineTo(13, 3); ctx.lineTo(13, 6); ctx.lineTo(3, 3);
  ctx.lineTo(2.5, 9); ctx.lineTo(7, 12); ctx.lineTo(7, 13.5); ctx.lineTo(0, 12);
  ctx.lineTo(-7, 13.5); ctx.lineTo(-7, 12); ctx.lineTo(-2.5, 9);
  ctx.lineTo(-3, 3); ctx.lineTo(-13, 6); ctx.lineTo(-13, 3); ctx.lineTo(-3, -4);
  ctx.quadraticCurveTo(-3, -10, 0, -13);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function spacedText(ctx, text, x, y, spacing, align) {
  const chars = Array.from(text);
  let total = 0;
  const widths = chars.map(ch => { const w = ctx.measureText(ch).width; total += w + spacing; return w; });
  total -= spacing;
  let cx = x;
  if (align === 'center') cx = x - total / 2;
  else if (align === 'right') cx = x - total;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cx, y);
    cx += widths[i] + spacing;
  }
  return total;
}

function drawMapLabel(ctx, title, sub, x, y, opt) {
  opt = opt || {};
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opt.color || 'rgba(30,52,50,0.34)';
  ctx.font = opt.font || '700 30px "Songti SC","STSong","SimSun",serif';
  const w = spacedText(ctx, title, x, y, opt.spacing == null ? 8 : opt.spacing, 'center');
  if (sub) {
    ctx.font = '600 9px "Avenir Next","Helvetica Neue",sans-serif';
    ctx.fillStyle = opt.subColor || 'rgba(30,52,50,0.28)';
    spacedText(ctx, sub, x, y + 23, 3.2, 'center');
  }
  ctx.restore();
}

function drawTinyLabel(ctx, text, x, y, opt) {
  opt = opt || {};
  ctx.save();
  ctx.font = opt.font || '600 10px "PingFang SC","Hiragino Sans GB",sans-serif';
  ctx.textAlign = opt.align || 'center';
  ctx.textBaseline = 'middle';
  if (opt.bg) {
    const w = ctx.measureText(text).width + 12;
    const h = 18;
    ctx.fillStyle = opt.bg;
    const bx = opt.align === 'left' ? x - 6 : opt.align === 'right' ? x - w + 6 : x - w / 2;
    ctx.beginPath(); ctx.roundRect(bx, y - h / 2, w, h, 9); ctx.fill();
  }
  ctx.fillStyle = opt.color || 'rgba(45,65,62,0.72)';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function createBackgroundCanvas(w, h, scale) {
  const ww = w || WORLD_W, hh = h || WORLD_H, sc = scale || BG_SCALE;
  const c = document.createElement('canvas');
  c.width = Math.round(ww * sc);
  c.height = Math.round(hh * sc);
  const ctx = c.getContext('2d');
  ctx.scale(sc, sc);
  return { canvas: c, ctx };
}

function paintBase(ctx, top, bottom, bottom2) {
  const g = ctx.createLinearGradient(0, 0, WORLD_W * 0.35, WORLD_H);
  g.addColorStop(0, top);
  g.addColorStop(0.6, bottom);
  if (bottom2) g.addColorStop(1, bottom2);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
}

/* 给城市加上细微的纸面颗粒，避免大面积纯色 */
function addPaperGrain(ctx, rng, count, color) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H, r = 0.6 + rng() * 2.2;
    ctx.globalAlpha = 0.02 + rng() * 0.035;
    ctx.fillStyle = rng() > 0.5 ? (color || '#6b7a5f') : '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/* 港口龙门吊 */
function drawCrane(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color || '#de7a48';
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-11, 12); ctx.lineTo(-7, -12); ctx.lineTo(10, -12); ctx.lineTo(13, 12);
  ctx.moveTo(-8, -2); ctx.lineTo(12, -2);
  ctx.moveTo(-7, -12); ctx.lineTo(-18, -5);
  ctx.moveTo(9, -12); ctx.lineTo(19, -4);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-2, -12); ctx.lineTo(-2, 3); ctx.stroke();
  ctx.fillStyle = '#f0c15b';
  ctx.fillRect(-5, 3, 6, 4);
  ctx.restore();
}

/* 集装箱堆场 */
function drawContainers(ctx, x, y, cols, rows, size, rng, rot) {
  const colors = ['#d97b62', '#5f94b8', '#e2b25c', '#6fa392', '#c98a6b', '#8b9cb5'];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot || 0);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (rng() < 0.12) continue;
      ctx.fillStyle = 'rgba(40,40,30,0.14)';
      ctx.fillRect(c * (size + 2.4) + 1.2, r * (size * 0.52 + 2.2) + 1.4, size, size * 0.52);
      ctx.fillStyle = pick(colors, rng);
      ctx.fillRect(c * (size + 2.4), r * (size * 0.52 + 2.2), size, size * 0.52);
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fillRect(c * (size + 2.4), r * (size * 0.52 + 2.2), size, 1.3);
    }
  }
  ctx.restore();
}
