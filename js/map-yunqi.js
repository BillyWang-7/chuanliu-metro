/* ============================================================
   云栖 · 山水新城 —— 原创中国山水城市底图
   北山云岭 / 栖江入湖 / 老城厢 / 滨江 CBD / 大学城 / 科创谷 / 东港 / 云湖
   ============================================================ */
'use strict';

function paintYunqi(ctx) {
  const city = CITY_DEFS.yunqi;
  const stations = city.stations;
  const rng = mulberry32(city.seed);
  const LAKE = { cx: 1365, cy: 865, rx: 200, ry: 105 };
  const MIRROR = { cx: 505, cy: 842, rx: 29, ry: 17 };
  const RING = { cx: 1365, cy: 865, rx: 211, ry: 115 };
  const OLD = { x0: 433, y0: 379, x1: 697, y1: 557, r: 36 };

  /* ------------------------- 基础地形 ------------------------- */
  paintBase(ctx, '#eef0e2', '#e9ecdb', '#e4e7d3');
  addPaperGrain(ctx, rng, 1000);

  // 西南田野
  const FIELDS = [
    [92, 842, 120, 54, -0.05, '#d5dfbd'], [228, 850, 112, 50, 0.06, '#e6dcb4'], [360, 832, 92, 44, -0.07, '#d0dbb8'],
    [72, 936, 110, 52, 0.03, '#e3d8b3'], [196, 956, 120, 52, -0.04, '#d7dfbe'], [336, 944, 104, 50, 0.07, '#e4dab6'],
    [444, 902, 70, 38, 0.1, '#d3ddba'], [470, 968, 60, 34, -0.1, '#e7ddba']
  ];
  FIELDS.forEach(f => drawField(ctx, f[0], f[1], f[2], f[3], f[4], f[5], Math.round(f[3] / 9), rng));
  // 山脚与湖东花田
  [[1260, 330, 88, 40, 0.1, '#d8e0bd'], [1352, 340, 74, 36, -0.05, '#e6dcb5'], [1548, 900, 64, 40, 0.1, '#d6dfbd'], [1564, 676, 56, 34, -0.1, '#e5dab4']]
    .forEach(f => drawField(ctx, f[0], f[1], f[2], f[3], f[4], f[5], 4, rng));

  /* ------------------------- 北山 · 云岭 ------------------------- */
  function mountainLayer(peaks, baseY, fill, hi, dark) {
    ctx.save();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(peaks[0][0], baseY);
    for (const p of peaks) ctx.lineTo(p[0], p[1]);
    ctx.lineTo(peaks[peaks.length - 1][0], baseY);
    ctx.closePath(); ctx.fill();
    // 山脊高光与阴面
    for (let i = 0; i < peaks.length; i++) {
      const p = peaks[i];
      const spread = 30 + (i % 3) * 10;
      ctx.fillStyle = dark; ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 6, baseY); ctx.lineTo(p[0] + spread, baseY); ctx.closePath(); ctx.fill();
      ctx.fillStyle = hi; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - spread * 1.15, baseY); ctx.lineTo(p[0] - 8, baseY); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  // 后山
  mountainLayer([[-30, 138], [52, 88], [100, 128], [168, 58], [236, 112], [300, 46], [366, 104], [438, 72], [504, 130], [575, 156], [620, 190]], 380, '#bccdc1', 'rgba(220,232,222,0.7)', 'rgba(90,120,104,0.22)');
  // 中峰
  mountainLayer([[-30, 236], [60, 206], [130, 250], [206, 172], [276, 228], [348, 186], [420, 238], [492, 208], [566, 262], [630, 280]], 420, '#98b6a7', 'rgba(206,224,214,0.66)', 'rgba(64,98,82,0.26)');
  // 前山
  mountainLayer([[-30, 318], [50, 300], [128, 318], [200, 282], [270, 316], [346, 286], [416, 318], [486, 300], [556, 330], [628, 318]], 455, '#7e9f90', 'rgba(176,204,190,0.62)', 'rgba(46,80,68,0.30)');
  // 等高线
  ctx.save();
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = 'rgba(245,250,243,0.18)'; ctx.lineWidth = 1.1;
    sPath(ctx, [[20, 260 + i * 22], [120, 244 + i * 23], [220, 262 + i * 20], [330, 252 + i * 24], [450, 272 + i * 20], [580, 292 + i * 22]]); ctx.stroke();
  }
  ctx.restore();
  // 山间云雾
  [[130, 262, 90, 20], [330, 286, 110, 22], [490, 250, 70, 16]].forEach(m => {
    const g = ctx.createRadialGradient(m[0], m[1], 2, m[0], m[1], m[2]);
    g.addColorStop(0, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.translate(m[0], m[1]); ctx.scale(1, m[3] / m[2]); ctx.translate(-m[0], -m[1]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m[0], m[1], m[2], 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  // 后山松林
  for (let i = 0; i < 46; i++) {
    const x = 20 + rng() * 540, y = 318 + rng() * 98;
    drawTree(ctx, x, y, 2.8 + rng() * 3.2, TREE_PALETTES.mist, rng, { alpha: 0.72 });
  }

  // 东北云岭
  mountainLayer([[1240, 190], [1292, 138], [1348, 165], [1410, 96], [1476, 148], [1542, 88], [1618, 126]], 372, '#b2c8ba', 'rgba(218,232,220,0.66)', 'rgba(76,108,92,0.2)');
  mountainLayer([[1220, 272], [1290, 224], [1360, 252], [1438, 204], [1508, 242], [1574, 198], [1630, 232]], 408, '#8eac9d', 'rgba(186,210,196,0.6)', 'rgba(52,86,72,0.24)');
  for (let i = 0; i < 40; i++) {
    const x = 1280 + rng() * 330, y = 288 + rng() * 78;
    drawTree(ctx, x, y, 3 + rng() * 3.2, TREE_PALETTES.deep, rng, { alpha: 0.85 });
  }

  // 缆车：温泉谷后山 → 前山山脊
  ctx.save();
  ctx.strokeStyle = 'rgba(70,80,75,0.5)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(540, 286); ctx.lineTo(350, 178); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(540, 283); ctx.lineTo(350, 175); ctx.stroke();
  [[488, 265], [430, 237], [382, 211]].forEach((c, i) => {
    const x = c[0], y = c[1];
    ctx.strokeStyle = 'rgba(60,70,65,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x, y + 6); ctx.stroke();
    ctx.fillStyle = ['#e4573d', '#e9ae45', '#2a9d8f'][i];
    ctx.beginPath(); ctx.roundRect(x - 5, y + 3, 10, 8, 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - 3.2, y + 4.6, 6.4, 2.4);
  });
  ctx.restore();

  /* ------------------------- 公园、湿地与山门小品 ------------------------- */
  const PARKS = [
    { cx: 258, cy: 520, rx: 72, ry: 32, pal: 'spring', n: 14, path: true },
    { cx: 302, cy: 610, rx: 60, ry: 44, pal: 'spring', n: 18, path: true },
    { cx: 560, cy: 318, rx: 44, ry: 25, pal: 'jade', n: 12, path: true },
    { cx: 660, cy: 205, rx: 42, ry: 24, pal: 'jade', n: 14, path: true },
    { cx: 1310, cy: 424, rx: 47, ry: 33, pal: 'deep', n: 24, path: true },
    { cx: 1238, cy: 705, rx: 46, ry: 31, pal: 'jade', n: 18, path: true },
    { cx: 1130, cy: 900, rx: 30, ry: 24, pal: 'spring', n: 9, path: false },
    { cx: 545, cy: 930, rx: 46, ry: 24, pal: 'olive', n: 14, path: false },
    { cx: 1480, cy: 862, rx: 58, ry: 30, pal: 'jade', n: 16, path: true }
  ];
  PARKS.forEach(p => {
    const pts = makeBlob(p.cx, p.cy, p.rx, p.ry, 14, rng, 0.08, rng() * 6);
    drawBlob(ctx, pts, 'rgba(40,65,50,0.10)');
    drawBlob(ctx, makeBlob(p.cx - 1.5, p.cy - 2, p.rx, p.ry, 14, rng, 0.08, 0.2), '#c3d6b6');
    drawBlob(ctx, makeBlob(p.cx - 2, p.cy - 2, p.rx * 0.78, p.ry * 0.76, 12, rng, 0.10, 0.7), 'rgba(216,230,198,0.72)');
    if (p.path) strokeSmooth(ctx, [[p.cx - p.rx * 0.65, p.cy + p.ry * 0.2], [p.cx - p.rx * 0.1, p.cy - p.ry * 0.25], [p.cx + p.rx * 0.3, p.cy + p.ry * 0.2], [p.cx + p.rx * 0.68, p.cy - p.ry * 0.1]], 'rgba(250,245,232,0.7)', 2.1);
    const pal = TREE_PALETTES[p.pal];
    for (let i = 0; i < p.n * 2; i++) {
      const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.86;
      const x = p.cx + Math.cos(a) * p.rx * rr, y = p.cy + Math.sin(a) * p.ry * rr;
      if (!pointInPoly(x - 1.5, y - 2, pts)) continue;
      drawTree(ctx, x, y, 3 + rng() * 3.4, pal, rng, { alpha: 0.92 });
      if (--p.n <= 0) break;
    }
  });

  // 北山门牌坊与温泉小屋
  drawTempleHall(ctx, 674, 214, 20, 9, 0.12, { roof: '#b5523f', roofDark: '#944334', wall: '#f5ebda', trim: '#e2b95f' }, rng);
  [[540, 270, '#a95743'], [571, 268, '#7c8e88'], [553, 233, '#8f6c4e']].forEach(b => drawTempleHall(ctx, b[0], b[1], 14, 8, -0.1, { roof: b[2], roofDark: '#5d6d69', wall: '#f3e8d6' }, rng));
  drawLake(ctx, { cx: 528, cy: 274, rx: 9, ry: 5.5, rng, n: 9, ripples: 2, rim: 'rgba(190,212,180,0.45)' });
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  [[524, 268, 6], [532, 266, 5], [529, 263, 4]].forEach(s => { ctx.beginPath(); ctx.moveTo(s[0], s[1]); ctx.quadraticCurveTo(s[0] + 4, s[1] - 4, s[0], s[1] - 8); ctx.stroke(); });
  ctx.restore();

  /* ------------------------- 栖江与云栖湖 ------------------------- */
  const RIVER = [[760, 140], [735, 235], [752, 320], [790, 380], [840, 420], [872, 462], [900, 505], [930, 548], [958, 610], [995, 668], [1065, 718], [1130, 745], [1180, 775], [1215, 812], [1248, 846]];
  strokeSmooth(ctx, RIVER, 'rgba(194,214,182,0.86)', 48);
  strokeSmooth(ctx, RIVER, '#d4cbb8', 30);
  strokeSmooth(ctx, RIVER, '#f0e8d6', 25.5);
  strokeSmooth(ctx, RIVER, '#8dc3ca', 20);
  strokeSmooth(ctx, RIVER, 'rgba(190,228,232,0.5)', 7.5);

  // 江岸绿道树
  function plantAlong(pts, spacing, off, pal, r0, r1, alpha) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      const n = Math.floor(len / spacing);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, side = k % 2 === 0 ? 1 : -1, j = (rng() - 0.5) * 4;
        const x = lerp(x1, x2, t) + nx * (off * side + j), y = lerp(y1, y2, t) + ny * (off * side + j);
        drawTree(ctx, x, y, r0 + rng() * (r1 - r0), pal, rng, { alpha: alpha == null ? 0.9 : alpha });
      }
    }
  }
  plantAlong(RIVER, 42, 35, TREE_PALETTES.spring, 3, 5.4);

  // 云栖湖
  drawLake(ctx, { cx: LAKE.cx, cy: LAKE.cy, rx: LAKE.rx, ry: LAKE.ry, rng, n: 26, ripples: 22, water: '#8cc2c9', waterLight: '#b7dcdf', waterDeep: '#72adb8' });
  // 湖中岛
  const isl1 = makeBlob(1404, 882, 25, 12, 12, rng, 0.1, 0.4);
  drawBlob(ctx, makeBlob(1404, 884, 29, 15, 12, rng, 0.1, 0.4), '#d9d0bc');
  drawBlob(ctx, isl1, '#b9d1a8');
  drawBlob(ctx, makeBlob(1404, 881, 18, 8, 10, rng, 0.1, 0.8), '#cadcb5');
  [[1394, 878], [1408, 884], [1416, 876], [1398, 887]].forEach(t => drawTree(ctx, t[0], t[1], 3.8 + rng() * 1.8, TREE_PALETTES.deep, rng));
  drawTempleHall(ctx, 1405, 872, 10, 7, 0.1, { roof: '#b5523f', roofDark: '#904233', wall: '#f6ecda' }, rng);
  const isl2 = makeBlob(1302, 905, 13, 6.5, 10, rng, 0.1, 0.2);
  drawBlob(ctx, makeBlob(1302, 907, 16, 8.5, 10, rng, 0.1, 0.2), '#d9d0bc');
  drawBlob(ctx, isl2, '#bdd3ab');
  drawTree(ctx, 1298, 904, 4, TREE_PALETTES.spring, rng); drawTree(ctx, 1307, 905, 3.2, TREE_PALETTES.jade, rng);
  // 岛与岸的小拱桥
  ctx.save();
  ctx.strokeStyle = '#eadfc9'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1424, 892); ctx.quadraticCurveTo(1436, 902, 1444, 916); ctx.stroke();
  ctx.restore();
  // 荷花
  ctx.save();
  [[1272, 852], [1282, 845], [1262, 862], [1290, 858], [1252, 855]].forEach(p => {
    ctx.fillStyle = 'rgba(126,168,120,0.85)'; ctx.beginPath(); ctx.ellipse(p[0], p[1], 4.4, 2.8, rng() * 3, 0, Math.PI * 2); ctx.fill();
    if (rng() > 0.5) { ctx.fillStyle = 'rgba(240,166,182,0.9)'; ctx.beginPath(); ctx.arc(p[0] - 1, p[1] - 1, 1.5, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.restore();
  // 环湖步道
  ctx.save();
  ctx.strokeStyle = 'rgba(248,241,225,0.92)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(RING.cx, RING.cy, RING.rx, RING.ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,140,128,0.34)'; ctx.lineWidth = 1; ctx.setLineDash([5, 6]);
  ctx.beginPath(); ctx.ellipse(RING.cx, RING.cy, RING.rx, RING.ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // 湖畔树（跳开站点）
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + 0.03;
    const x = RING.cx + Math.cos(a) * (RING.rx + 9), y = RING.cy + Math.sin(a) * (RING.ry + 9);
    if (x > 1590 || y > 1032 || y < 20) continue;
    if (stations.some(s => dist(x, y, s.x, s.y) < 22)) continue;
    if (rng() < 0.28) continue;
    drawTree(ctx, x, y, 3.4 + rng() * 2.8, rng() > 0.35 ? TREE_PALETTES.spring : TREE_PALETTES.pink, rng, { alpha: 0.92 });
  }

  // 镜湖
  drawLake(ctx, { cx: MIRROR.cx, cy: MIRROR.cy, rx: MIRROR.rx, ry: MIRROR.ry, rng, n: 16, ripples: 5, rim: 'rgba(194,214,182,0.82)' });
  [[478, 832], [470, 846], [544, 852], [535, 828]].forEach(t => drawTree(ctx, t[0], t[1], 4.2 + rng() * 2, TREE_PALETTES.jade, rng));
  strokeSmooth(ctx, [[505, 859], [509, 872], [520, 876]], '#e7d7ba', 3);

  // 白鹭湾湿地小水塘
  drawLake(ctx, { cx: 1247, cy: 709, rx: 15, ry: 9, rng, n: 12, ripples: 3, rim: 'rgba(196,216,184,0.6)' });
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2, r = 0.75 + rng() * 0.45;
    const x = 1247 + Math.cos(a) * 16 * r, y = 709 + Math.sin(a) * 10 * r;
    ctx.strokeStyle = 'rgba(104,130,92,0.8)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + 1.5, y - 5); ctx.stroke();
    ctx.fillStyle = '#a37a52'; ctx.beginPath(); ctx.ellipse(x + 1.6, y - 5.5, 1.2, 2.3, 0.2, 0, Math.PI * 2); ctx.fill();
  }
  // 白鹭
  ctx.strokeStyle = 'rgba(250,250,246,0.95)'; ctx.lineWidth = 1.6;
  [[1218, 688], [1226, 695], [1232, 684]].forEach(b => {
    ctx.beginPath(); ctx.moveTo(b[0] - 4, b[1] + 1); ctx.quadraticCurveTo(b[0] - 1, b[1] - 5, b[0], b[1]); ctx.quadraticCurveTo(b[0] + 3, b[1] - 4, b[0] + 5, b[1] + 1); ctx.stroke();
  });
  ctx.restore();

  /* ------------------------- 街区避让 ------------------------- */
  const LANDMARKS = [
    [565, 450, 24, 22], [512, 500, 22, 19], [622, 493, 22, 18], [690, 470, 10, 18], [320, 590, 15, 14],
    [1096, 856, 28, 18], [1350, 738, 26, 17], [1474, 978, 28, 26], [1352, 996, 38, 14], [1210, 984, 30, 12],
    [805, 900, 32, 18], [696, 760, 25, 25], [590, 812, 26, 15], [760, 804, 28, 15], [958, 442, 20, 20],
    [850, 538, 16, 16], [794, 460, 22, 17], [924, 494, 20, 15], [478, 878, 34, 16]
  ];
  function inLake(x, y, pad) { const dx = (x - LAKE.cx) / (LAKE.rx + 9 + pad), dy = (y - LAKE.cy) / (LAKE.ry + 9 + pad); return dx * dx + dy * dy < 1; }
  function blockedFabric(x, y, pad, allowOld) {
    pad = pad || 0;
    if (distToPolyline(x, y, RIVER) < 31 + pad * 0.9) return true;
    if (inLake(x, y, pad)) return true;
    { const dx = (x - MIRROR.cx) / (MIRROR.rx + 11 + pad), dy = (y - MIRROR.cy) / (MIRROR.ry + 11 + pad); if (dx * dx + dy * dy < 1) return true; }
    // 老城厢城墙内单独处理，城外肌理不越过
    if (!allowOld && x > OLD.x0 - 10 - pad && x < OLD.x1 + 10 + pad && y > OLD.y0 - 10 - pad && y < OLD.y1 + 10 + pad) return true;
    // 机场般的大块特殊用地
    if (x > 1024 - pad && x < 1108 + pad && y > 555 - pad && y < 664 + pad) return true; // 港区堆场
    if (x > 1000 - pad && x < 1040 + pad && y > 530 - pad && y < 700 + pad) return true; // 码头岸线
    if (x > 680 - pad && x < 840 + pad && y > 872 - pad && y < 922 + pad) return true; // 南站
    if (distToPolyline(x, y, RAIL) < 16 + pad * 0.5) return true;
    // 铁路线 / 南部轨道走廊
    for (const p of PARKS) {
      const dx = (x - p.cx) / (p.rx + pad * 0.6), dy = (y - p.cy) / (p.ry + pad * 0.6);
      if (dx * dx + dy * dy < 0.9) return true;
    }
    for (const b of LANDMARKS) {
      if (Math.abs(x - b[0]) < b[2] + pad * 0.5 && Math.abs(y - b[1]) < b[3] + pad * 0.5) return true;
    }
    for (const s of stations) if (dist(x, y, s.x, s.y) < 17) return true;
    return false;
  }
  const RAIL = [[-20, 992], [250, 962], [560, 920], [805, 885], [980, 920], [1120, 962], [1380, 1000], [1620, 1012]];

  /* ------------------------- 片区街区肌理 ------------------------- */
  const P = {
    oldGrey: ['#879a95', '#93a5a0', '#7c908c', '#a4b2ac', '#b7c0b6', '#d9cdb9'],
    brick: ['#d5a189', '#cb8d74', '#e2c5ab', '#dab7a0', '#c69a80', '#ecd7c0'],
    warm: ['#e8d5bf', '#ead9c5', '#dfc5ab', '#e4c0a9', '#f0e3d1', '#d9b39c'],
    cool: ['#bfd0d6', '#c7d7db', '#b2c7cf', '#d6e0df', '#cbd6d2'],
    tech: ['#b8d3ce', '#c9ddd8', '#a6c7c2', '#d9e7e1', '#d5e4dc', '#eef4ef'],
    coast: ['#e8d2bd', '#e4c3ae', '#f0e2d0', '#d7b9a4', '#dcc7b1', '#f2e8d9'],
    spring: ['#d5dec4', '#c9d6b6', '#e0e4cc', '#dce2c2', '#e9e3cb']
  };

  // 老城厢（限定在城墙椭圆内的传统灰瓦）
  urbanFabric(ctx, {
    rng, cx: 565, cy: 466, rx: 98, ry: 64, angle: 0, step: 17, fill: 0.62,
    palette: P.oldGrey, side: '#8a8375', blocked: (x, y, pad) => {
      if (x < 452 || x > 678 || y < 398 || y > 534) return true;
      return blockedFabric(x, y, pad, true);
    }
  });
  // 大学城
  urbanFabric(ctx, {
    rng, cx: 292, cy: 612, rx: 92, ry: 84, angle: -0.08, step: 22, fill: 0.5, palette: P.brick, side: '#ac8b76',
    blocked: blockedFabric, towerChance: 0.06, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 科创谷
  urbanFabric(ctx, {
    rng, cx: 674, cy: 785, rx: 104, ry: 70, angle: 0.03, step: 22, fill: 0.58, palette: P.tech, side: '#94b2ad',
    blocked: blockedFabric, towerChance: 0.28, towerPals: [GLASS_PALETTES.teal, GLASS_PALETTES.slate, GLASS_PALETTES.jade, GLASS_PALETTES.cobalt],
    towerH: [10, 28], towerW: [9, 14], towerD: [8, 11]
  });
  // 滨江 CBD 西岸
  urbanFabric(ctx, {
    rng, cx: 820, cy: 466, rx: 46, ry: 60, angle: -0.08, step: 19, fill: 0.72, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.68, towerPals: [GLASS_PALETTES.cobalt, GLASS_PALETTES.teal, GLASS_PALETTES.slate, GLASS_PALETTES.coral],
    towerH: [18, 46], towerW: [10, 14], towerD: [8, 11]
  });
  // 滨江 CBD 东岸 · 江东
  urbanFabric(ctx, {
    rng, cx: 976, cy: 480, rx: 54, ry: 46, angle: 0.04, step: 19, fill: 0.68, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.62, towerPals: [GLASS_PALETTES.teal, GLASS_PALETTES.cobalt, GLASS_PALETTES.slate, GLASS_PALETTES.jade],
    towerH: [16, 48], towerW: [10, 14], towerD: [8, 11]
  });
  // 东港新城
  urbanFabric(ctx, {
    rng, cx: 1248, cy: 562, rx: 64, ry: 46, angle: 0.08, step: 20, fill: 0.56, palette: P.coast, side: '#b99e89',
    blocked: blockedFabric, towerChance: 0.34, towerPals: [GLASS_PALETTES.coral, GLASS_PALETTES.sand, GLASS_PALETTES.slate, GLASS_PALETTES.teal],
    towerH: [14, 34], towerW: [9, 14], towerD: [8, 11]
  });
  // 东港老居住区（集装箱码头北侧）
  urbanFabric(ctx, { rng, cx: 1178, cy: 618, rx: 38, ry: 24, angle: 0.08, step: 20, fill: 0.42, palette: P.warm, side: '#bda28c', blocked: blockedFabric });
  // 科创谷西侧人才公寓
  urbanFabric(ctx, { rng, cx: 470, cy: 872, rx: 48, ry: 30, angle: -0.04, step: 20, fill: 0.42, palette: P.spring, side: '#a9b499', blocked: blockedFabric });
  // 会展中心周边
  urbanFabric(ctx, { rng, cx: 1125, cy: 900, rx: 34, ry: 26, angle: 0.06, step: 21, fill: 0.36, palette: P.coast, side: '#b99e89', blocked: blockedFabric });
  // 云湖南岸度假小镇
  urbanFabric(ctx, { rng, cx: 1280, cy: 1002, rx: 62, ry: 20, angle: 0.02, step: 20, fill: 0.44, palette: P.coast, side: '#b99e89', blocked: blockedFabric });

  /* ------------------------- 主干道与桥梁 ------------------------- */
  // 湖环路
  function ellipsePts(cx, cy, rx, ry, n) {
    const a = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
    return a;
  }
  drawRoad(ctx, ellipsePts(RING.cx, RING.cy, RING.rx, RING.ry, 44), 6.6, { closed: true, center: true, dash: [7, 9] });

  // 云栖大道（东西主轴）
  const EW = [[0, 650], [130, 610], [225, 580], [300, 565], [388, 560], [450, 532], [500, 500], [535, 470], [565, 450], [612, 490], [670, 486], [730, 478], [770, 472], [808, 470], [855, 480], [890, 500], [925, 487], [955, 472], [982, 462], [1050, 472], [1120, 495], [1165, 520], [1210, 540], [1245, 560], [1282, 500], [1300, 440], [1340, 370], [1400, 330], [1460, 250], [1500, 120], [1520, 0]];
  drawRoad(ctx, EW, 8.2, { center: true, dash: [9, 11] });
  // 北山—老城—科创谷—南站
  const NS = [[548, 0], [570, 90], [600, 160], [660, 195], [640, 260], [615, 330], [565, 382], [565, 450], [612, 490], [650, 540], [665, 610], [675, 735], [612, 790], [640, 845], [700, 875], [805, 885]];
  drawRoad(ctx, NS, 7.4, { center: true, dash: [8, 10] });
  // 温泉谷连接线
  drawRoad(ctx, [[660, 195], [615, 222], [555, 250], [520, 300], [495, 360], [495, 425], [535, 444], [565, 450]], 6.2);
  drawRoad(ctx, [[555, 250], [580, 350], [565, 382]], 5.4);
  // 金融街—江东嘴北桥
  drawRoad(ctx, [[825, 412], [855, 440], [885, 460], [920, 456], [955, 458], [982, 462]], 6.4);
  // 大学城内部
  drawRoad(ctx, [[225, 645], [262, 610], [300, 590], [326, 588], [388, 560]], 5.4);
  drawRoad(ctx, [[388, 560], [380, 615], [365, 650], [352, 675], [290, 680], [225, 645]], 5.0);
  drawRoad(ctx, [[0, 720], [90, 690], [180, 660], [225, 645], [300, 650], [352, 675], [450, 690], [560, 720], [612, 790]], 5.6);
  // 港区连接
  drawRoad(ctx, [[1165, 520], [1140, 565], [1112, 605], [1096, 665], [1110, 720], [1100, 780], [1110, 830], [1150, 815], [1205, 792]], 6.2);
  // 南站—会展—南岸
  drawRoad(ctx, [[805, 885], [900, 880], [985, 850], [1050, 832], [1110, 830]], 6.0);
  drawRoad(ctx, [[805, 885], [860, 925], [930, 962], [1040, 986], [1130, 976], [1220, 962]], 5.6);
  drawRoad(ctx, [[1110, 830], [1140, 885], [1150, 940], [1170, 1010]], 5.2);
  // 东港内部与云岭
  drawRoad(ctx, [[1165, 520], [1180, 560], [1190, 600], [1210, 640], [1210, 675], [1205, 710], [1205, 750]], 5.4);
  drawRoad(ctx, [[1245, 560], [1220, 610], [1210, 675]], 5.0);
  // 山林路
  drawRoad(ctx, [[1300, 440], [1360, 470], [1400, 420], [1460, 330], [1500, 260]], 4.6);
  drawRoad(ctx, [[660, 195], [700, 240], [730, 300], [748, 360], [760, 430]], 4.8);

  // 主干道跨江桥面白色护栏点缀
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  [
    [[884, 470], [925, 500], [965, 520], [1005, 534]],
    [[884, 555], [925, 588], [965, 622], [1005, 650]],
    [[775, 443], [820, 432], [865, 450]],
    [[795, 592], [825, 640], [850, 680]]
  ].forEach(b => { strokeSmooth(ctx, b, 'rgba(255,255,255,0.72)', 1.4); });
  ctx.restore();

  // 南站铁路与列车
  function drawRail(pts, off) {
    const shifted = off ? pts.map(p => [p[0], p[1] + off]) : pts;
    strokeSmooth(ctx, shifted, '#d1c8b8', 5);
    strokeSmooth(ctx, shifted, '#9a958b', 3.1);
    strokeSmooth(ctx, shifted, '#f2ebde', 1.1, { dash: [2, 4] });
  }
  drawRail(RAIL, -2.4); drawRail(RAIL, 2.4);
  // 小高铁
  ctx.save();
  ctx.translate(468, 933); ctx.rotate(-0.082);
  ctx.fillStyle = 'rgba(30,40,35,0.18)'; ctx.beginPath(); ctx.roundRect(-25, -3.5 + 3, 52, 7, 4); ctx.fill();
  ctx.fillStyle = '#fbfaf5'; ctx.beginPath(); ctx.roundRect(-26, -4.5, 52, 9, 4.5); ctx.fill();
  ctx.fillStyle = '#2f72b8'; ctx.fillRect(-20, -1, 42, 2);
  ctx.fillStyle = '#41545b'; for (let i = -18; i <= 16; i += 6.5) ctx.fillRect(i, -3.2, 3.4, 2.1);
  ctx.fillStyle = '#e4573d'; ctx.beginPath(); ctx.moveTo(26, -2); ctx.lineTo(32, 0); ctx.lineTo(26, 2); ctx.closePath(); ctx.fill();
  ctx.restore();

  /* ------------------------- 地标与公共建筑 ------------------------- */
  function drawTinyBoat(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(25,55,60,0.16)'; ctx.beginPath(); ctx.ellipse(2, 3, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color || '#fbf6e9';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, 5.4, 8, 0); ctx.quadraticCurveTo(0, 2.2, -8, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBoat(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(20,50,60,0.17)'; ctx.beginPath(); ctx.ellipse(2, 3.5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color || '#fbf6e9';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(0, 7.5, 12, 0); ctx.quadraticCurveTo(0, 2.6, -12, 0); ctx.fill();
    ctx.fillStyle = '#d8a34b'; ctx.fillRect(-4, -2.5, 7, 3);
    ctx.restore();
  }
  function drawBridgeRail(x1, y1, x2, y2) {
    ctx.save(); ctx.strokeStyle = 'rgba(92,86,74,0.45)'; ctx.lineWidth = 1.2;
    const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l * 3, ny = dx / l * 3;
    ctx.beginPath(); ctx.moveTo(x1 + nx, y1 + ny); ctx.lineTo(x2 + nx, y2 + ny);
    ctx.moveTo(x1 - nx, y1 - ny); ctx.lineTo(x2 - nx, y2 - ny); ctx.stroke(); ctx.restore();
  }
  function villa(x, y, s, rot, roof, pool) {
    drawRoofBuilding(ctx, x, y, 16 * s, 11 * s, rot || 0, [roof], rng, { side: '#b6a18d' });
    if (pool) {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(x + pool[0], y + pool[1], 6.4, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#94cdd5'; ctx.beginPath(); ctx.ellipse(x + pool[0], y + pool[1], 5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  // 1. 老城厢城墙与护城河
  ctx.save();
  // 街坊底
  ctx.beginPath(); ctx.roundRect(OLD.x0 + 2, OLD.y0 + 2, OLD.x1 - OLD.x0 - 4, OLD.y1 - OLD.y0 - 4, OLD.r - 3);
  ctx.fillStyle = '#f1e8d7'; ctx.fill();
  // 护城河
  ctx.beginPath(); ctx.roundRect(OLD.x0 - 8, OLD.y0 - 8, OLD.x1 - OLD.x0 + 16, OLD.y1 - OLD.y0 + 16, OLD.r + 8);
  ctx.strokeStyle = '#d4cbb8'; ctx.lineWidth = 21; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(OLD.x0 - 8, OLD.y0 - 8, OLD.x1 - OLD.x0 + 16, OLD.y1 - OLD.y0 + 16, OLD.r + 8);
  ctx.strokeStyle = '#8fc4cb'; ctx.lineWidth = 13; ctx.stroke();
  // 城墙
  ctx.beginPath(); ctx.roundRect(OLD.x0, OLD.y0, OLD.x1 - OLD.x0, OLD.y1 - OLD.y0, OLD.r);
  ctx.strokeStyle = 'rgba(55,45,35,0.25)'; ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = '#cfc2a5'; ctx.lineWidth = 6.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,238,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // 垛口
  ctx.fillStyle = 'rgba(255,248,232,0.8)';
  for (let x = OLD.x0 + 44; x <= OLD.x1 - 44; x += 11) {
    if (Math.abs(x - 565) < 18) continue;
    ctx.fillRect(x, OLD.y0 - 4.6, 4.6, 3); ctx.fillRect(x, OLD.y1 + 1.6, 4.6, 3);
  }
  for (let y = OLD.y0 + 46; y <= OLD.y1 - 46; y += 11) {
    if (Math.abs(y - 468) < 18) continue;
    ctx.fillRect(OLD.x0 - 4.6, y, 3, 4.6); ctx.fillRect(OLD.x1 + 1.6, y, 3, 4.6);
  }
  // 四角角楼
  [[OLD.x0 + 10, OLD.y0 + 10], [OLD.x1 - 10, OLD.y0 + 10], [OLD.x0 + 10, OLD.y1 - 10], [OLD.x1 - 10, OLD.y1 - 10]].forEach(c => {
    drawRoofBuilding(ctx, c[0], c[1], 12, 12, 0, ['#b5523f'], rng, { side: '#8f4335' });
  });
  // 四门门楼：望江门（东）、拱辰门（北）、迎薰门（南）、阜成门（西）
  drawTempleHall(ctx, 692, 468, 11, 24, 0, { roof: '#b5523f', roofDark: '#944334', wall: '#f7eddb', trim: '#e2b95f' }, rng);
  drawTempleHall(ctx, 565, 383, 25, 11, 0, { roof: '#b5523f', roofDark: '#944334', wall: '#f7eddb', trim: '#e2b95f' }, rng);
  drawTempleHall(ctx, 565, 553, 25, 11, 0, { roof: '#b5523f', roofDark: '#944334', wall: '#f7eddb', trim: '#e2b95f' }, rng);
  drawTempleHall(ctx, 438, 468, 11, 24, 0, { roof: '#b5523f', roofDark: '#944334', wall: '#f7eddb', trim: '#e2b95f' }, rng);
  // 城门洞（浅色短桥面）
  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(557, 373, 16, 14); ctx.fillRect(557, 549, 16, 14);
  ctx.fillRect(428, 460, 14, 16); ctx.fillRect(688, 460, 18, 16);
  ctx.restore();
  // 城门小字
  drawTinyLabel(ctx, '望江门', 696, 487, { color: 'rgba(60,65,55,0.6)', font: '600 9px "PingFang SC",sans-serif' });

  // 2. 钟楼
  ctx.save();
  ctx.fillStyle = 'rgba(45,35,25,0.16)'; ctx.beginPath(); ctx.roundRect(548, 440, 38, 30, 6); ctx.fill();
  ctx.fillStyle = '#ead9c2'; ctx.beginPath(); ctx.roundRect(545, 436, 38, 30, 6); ctx.fill();
  ctx.strokeStyle = '#c9ad86'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.restore();
  drawTempleHall(ctx, 564, 451, 31, 19, 0, { roof: '#b5523f', roofDark: '#944334', wall: '#f8eedc', trim: '#e4bb62' }, rng);
  // 钟面
  ctx.save(); ctx.translate(564, 442); ctx.fillStyle = '#f8efd9'; ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8f4335'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = '#6b3a2e'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -3.2); ctx.moveTo(0, 0); ctx.lineTo(2.4, 1); ctx.stroke(); ctx.restore();
  // 钟楼广场铺地
  ctx.save(); ctx.strokeStyle = 'rgba(190,170,140,0.5)'; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.arc(565, 450, 31, 0, Math.PI * 2); ctx.stroke(); ctx.restore();

  // 3. 城隍庙
  ctx.save();
  ctx.fillStyle = 'rgba(50,35,25,0.15)'; ctx.beginPath(); ctx.roundRect(492, 486, 42, 36, 6); ctx.fill();
  ctx.fillStyle = '#b35242'; ctx.beginPath(); ctx.roundRect(490, 484, 42, 36, 6); ctx.fill();
  ctx.fillStyle = '#f1e5d1'; ctx.beginPath(); ctx.roundRect(495, 489, 32, 26, 3); ctx.fill(); ctx.restore();
  drawTempleHall(ctx, 511, 500, 27, 13, 0.04, { roof: '#5f8b83', roofDark: '#4a716b', wall: '#f5ebda', trim: '#d7af5c' }, rng);
  drawPagoda(ctx, 498, 489, 0.43, { roof: '#5f8b83', roof2: '#4a716b', trim: '#d7af5c' });
  [[532, 516], [500, 520], [486, 504]].forEach(t => drawTree(ctx, t[0], t[1], 3.8, TREE_PALETTES.jade, rng));

  // 4. 书院街
  drawTempleHall(ctx, 626, 486, 22, 11, 0.03, { roof: '#788e88', roofDark: '#617772', wall: '#f6eddc', trim: '#c9a25c' }, rng);
  drawTempleHall(ctx, 604, 505, 17, 9, 0.02, { roof: '#83958f', roofDark: '#6b7e79', wall: '#f6eddc', trim: '#c9a25c' }, rng);
  drawLake(ctx, { cx: 640, cy: 506, rx: 7.5, ry: 5, rng, n: 9, ripples: 1, rim: 'rgba(192,214,180,0.5)' });
  [[652, 498], [631, 510], [600, 516]].forEach(t => drawTree(ctx, t[0], t[1], 4, TREE_PALETTES.spring, rng));
  // 西大街小院
  drawRoofBuilding(ctx, 480, 444, 18, 11, 0.02, ['#879a95'], rng, { side: '#75837f' });
  drawRoofBuilding(ctx, 505, 456, 16, 10, 0.02, ['#99a7a1'], rng, { side: '#7d8b86' });

  // 5. 大学城：草坪、图书馆、体育场
  ctx.save();
  ctx.fillStyle = 'rgba(247,242,229,0.8)';
  ctx.beginPath(); ctx.ellipse(326, 588, 26, 20, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // 图书馆（圆顶）
  ctx.save();
  ctx.fillStyle = 'rgba(40,45,35,0.16)'; ctx.beginPath(); ctx.arc(323, 594, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8c4a8'; ctx.beginPath(); ctx.arc(321, 591, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e9dcc6'; ctx.beginPath(); ctx.arc(321, 590, 9.3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#bfa989'; ctx.lineWidth = 1.1; ctx.stroke();
  ctx.strokeStyle = 'rgba(160,135,105,0.6)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(321, 590); ctx.lineTo(321 + Math.cos(i * Math.PI / 4) * 9, 590 + Math.sin(i * Math.PI / 4) * 9); ctx.stroke(); }
  ctx.fillStyle = '#e0b25c'; ctx.beginPath(); ctx.arc(321, 590, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawStadium(ctx, 288, 628, 25, 16, 0.12);
  // 红砖教学楼
  drawRoofBuilding(ctx, 248, 604, 24, 12, -0.08, ['#d09880'], rng, { side: '#aa7c68' });
  drawRoofBuilding(ctx, 372, 640, 22, 12, 0.1, ['#d5a58d'], rng, { side: '#ae856f' });
  drawRoofBuilding(ctx, 336, 704, 24, 11, -0.06, ['#dbb79e'], rng, { side: '#b3937d' });
  drawRoofBuilding(ctx, 210, 700, 20, 11, 0.12, ['#c98f77'], rng, { side: '#a37360' });
  ctx.save(); ctx.fillStyle = 'rgba(248,243,231,0.75)'; ctx.beginPath(); ctx.ellipse(262, 682, 20, 9, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  drawTinyLabel(ctx, '大学城', 280, 730, { color: 'rgba(60,75,65,0.55)', font: '600 10px "PingFang SC",sans-serif' });

  // 6. 滨江 CBD
  // 市民中心
  ctx.save(); ctx.fillStyle = 'rgba(248,243,231,0.85)'; ctx.beginPath(); ctx.ellipse(806, 480, 28, 15, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(180,160,130,0.6)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  drawOblique(ctx, 792, 458, 30, 16, 13, GLASS_PALETTES.sand, { rng });
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(777, 457, 20, 1.2); ctx.restore();
  // 金融街高层组
  drawOblique(ctx, 812, 402, 12, 10, 34, GLASS_PALETTES.cobalt, { rng });
  drawOblique(ctx, 846, 424, 13, 10, 38, GLASS_PALETTES.slate, { rng });
  drawOblique(ctx, 808, 430, 12, 9, 26, GLASS_PALETTES.teal, { rng });
  // 滨江塔（云栖第一高楼）
  drawOblique(ctx, 852, 539, 17, 14, 96, { front: '#5b97a0', side: '#3f7880', roof: '#b2d6d5', windows: '#eefbf9', bands: 'rgba(255,255,255,0.20)', bandGap: 0.15 }, { rng });
  ctx.save();
  ctx.strokeStyle = '#89aeb0'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(829, 484); ctx.lineTo(829, 456); ctx.stroke();
  ctx.fillStyle = '#e4573d'; ctx.beginPath(); ctx.arc(829, 455, 2.3, 0, Math.PI * 2); ctx.fill();
  // 观景层
  ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.fillRect(824, 492, 11, 2.4);
  ctx.restore();
  // 江东嘴 · 江东之门
  drawOblique(ctx, 954, 444, 13, 10, 44, GLASS_PALETTES.cobalt, { rng });
  drawOblique(ctx, 972, 438, 13, 10, 52, GLASS_PALETTES.teal, { rng });
  drawOblique(ctx, 996, 476, 12, 9, 32, GLASS_PALETTES.slate, { rng });
  // 艺术中心（江畔艺莲）
  ctx.save();
  ctx.translate(925, 495); ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(35,45,42,0.16)'; ctx.beginPath(); ctx.ellipse(3, 5, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fa9b0'; ctx.beginPath(); ctx.ellipse(0, 3, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
  [[-11, 1, 0.55, '#eef2ef'], [0, -4, 0.15, '#f7f8f4'], [11, 1, -0.55, '#e9efec'], [-6, 4, 1.0, '#dfe9e6'], [6, 4, -1.0, '#e7eeeb']].forEach(p => {
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]);
    ctx.fillStyle = p[3]; ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(145,170,170,0.65)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(0, -4, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 7. 科创谷
  // 创新之环
  ctx.save();
  ctx.translate(696, 760);
  ctx.fillStyle = 'rgba(35,45,40,0.16)'; ctx.beginPath(); ctx.arc(3, 5, 25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d6e3dd'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#93bdbb'; ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c4d9c4'; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(55,90,88,0.35)'; ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); ctx.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
  [[-4, 2], [5, -3], [1, 5]].forEach(t => drawTree(ctx, t[0], t[1], 3.2, TREE_PALETTES.spring, rng));
  ctx.restore();
  // 软件园
  drawOblique(ctx, 588, 810, 22, 12, 12, GLASS_PALETTES.teal, { rng });
  drawOblique(ctx, 610, 818, 16, 10, 10, GLASS_PALETTES.slate, { rng });
  drawRoofBuilding(ctx, 566, 798, 14, 9, 0.04, ['#cfe1dc'], rng, { side: '#a5bfba' });
  // 智造大街
  drawOblique(ctx, 766, 805, 26, 13, 11, GLASS_PALETTES.slate, { rng });
  drawOblique(ctx, 740, 800, 14, 10, 10, GLASS_PALETTES.jade, { rng });
  [[690, 808], [716, 818], [670, 824]].forEach(t => drawTree(ctx, t[0], t[1], 4.2, TREE_PALETTES.spring, rng));
  // 云栖南站
  drawOblique(ctx, 805, 901, 48, 15, 12, GLASS_PALETTES.slate, { rng });
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(782, 901); ctx.quadraticCurveTo(805, 892, 828, 902); ctx.stroke(); ctx.restore();
  ctx.save(); ctx.fillStyle = 'rgba(247,241,228,0.82)'; ctx.beginPath(); ctx.ellipse(805, 920, 34, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // 8. 东港：码头、龙门吊、堆场、仓库
  ctx.save(); // 码头岸线
  ctx.fillStyle = '#dedacf';
  ctx.beginPath(); ctx.moveTo(986, 536); ctx.lineTo(1024, 545); ctx.lineTo(1024, 684); ctx.lineTo(984, 668); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,95,85,0.3)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let y = 552; y < 672; y += 15) { ctx.beginPath(); ctx.arc(992, y, 2.1, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  drawContainers(ctx, 1038, 557, 6, 10, 7.6, rng, 0.10);
  drawContainers(ctx, 1062, 620, 4, 4, 7, rng, 0.10);
  drawCrane(ctx, 1004, 572, 1.25, '#d97a48');
  drawCrane(ctx, 1006, 602, 1.25, '#d97a48');
  drawCrane(ctx, 1006, 634, 1.25, '#d97a48');
  // 仓库
  drawRoofBuilding(ctx, 1078, 542, 32, 17, 0.08, ['#a9bdc3'], rng, { side: '#8a9ea4' });
  drawRoofBuilding(ctx, 1080, 674, 28, 15, 0.06, ['#b7c8cc'], rng, { side: '#95a7ab' });
  // 港口小吊机 / 灯塔
  ctx.save(); ctx.fillStyle = '#f2ede2'; ctx.beginPath(); ctx.arc(1014, 530, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4573d'; ctx.beginPath(); ctx.arc(1014, 530, 1.8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  drawTinyLabel(ctx, '东港码头', 1052, 690, { color: 'rgba(55,72,70,0.65)', font: '600 10px "PingFang SC",sans-serif' });

  // 9. 云岭公园亭子
  drawTempleHall(ctx, 1316, 418, 15, 9, 0.1, { roof: '#b5523f', roofDark: '#944334', wall: '#f5ebda', trim: '#e2b95f' }, rng);

  // 10. 云湖：酒店、会展、度假区、摩天轮、别墅
  // 湖畔广场铺地 + 酒店
  ctx.save(); ctx.fillStyle = 'rgba(248,240,224,0.86)'; ctx.beginPath(); ctx.ellipse(1310, 734, 38, 17, -0.05, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(180,160,130,0.55)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
  drawOblique(ctx, 1350, 735, 34, 15, 17, GLASS_PALETTES.sand, { rng });
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(1336, 727, 27, 1.4); ctx.restore();
  // 泳池
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.roundRect(1302, 719, 15, 8, 3); ctx.fill();
  ctx.fillStyle = '#8fcbd3'; ctx.beginPath(); ctx.roundRect(1303.4, 720.2, 12.2, 5.6, 2.2); ctx.fill(); ctx.restore();
  // 会展中心
  drawOblique(ctx, 1094, 857, 42, 20, 15, GLASS_PALETTES.teal, { rng });
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(1078, 855); ctx.quadraticCurveTo(1095, 845, 1114, 856); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1080, 861); ctx.quadraticCurveTo(1095, 853, 1112, 861); ctx.stroke(); ctx.restore();
  drawTempleHall(ctx, 1118, 878, 13, 8, 0.02, { roof: '#8fa7ad', roofDark: '#70888e', wall: '#f6f1e6' }, rng);
  // 度假区：酒店与水乐园
  drawOblique(ctx, 1338, 996, 34, 14, 15, GLASS_PALETTES.coral, { rng });
  drawOblique(ctx, 1375, 1000, 22, 12, 11, GLASS_PALETTES.sand, { rng });
  ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(1290, 1000, 15, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8ecbd4'; ctx.beginPath(); ctx.ellipse(1290, 1000, 13, 5.6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e9ae45'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1281, 998); ctx.quadraticCurveTo(1287, 988, 1295, 994); ctx.stroke(); ctx.restore();
  // 云湖之眼（摩天轮）
  (function ferris(cx, cy, r) {
    ctx.save();
    ctx.fillStyle = 'rgba(30,45,45,0.16)'; ctx.beginPath(); ctx.ellipse(cx + 5, cy + 4, r * 0.7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e8e2d5'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.55, cy + r + 6); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.55, cy + r + 6); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.1;
    const cols = ['#e4573d', '#e9ae45', '#2a9d8f', '#2f72b8', '#d85a8a', '#8b63c7'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.stroke();
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#f4ede0'; ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e9ae45'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  })(1478, 977, 25);
  drawTinyLabel(ctx, '云湖之眼', 1478, 1020, { color: 'rgba(55,75,72,0.68)', font: '600 10px "PingFang SC",sans-serif' });
  // 湖畔别墅与泳池
  [[1150, 842, '#e6c7ad'], [1144, 862, '#dfb9a4'], [1158, 884, '#ead4bd'], [1518, 806, '#e7cdb9'], [1540, 794, '#dbc0aa'], [1548, 834, '#f0dbc8'], [1140, 812, '#d8c1aa']].forEach((v, i) => villa(v[0], v[1], 1, [0.08, -0.05, 0.12, -0.1, 0.08, -0.06, 0.05][i], v[2], i % 2 === 0 ? [9, 8] : null));
  // 湖上船只
  drawBoat(1270, 842, 0.95, '#fbf6e9');
  drawBoat(1436, 836, 0.85, '#e9ab5e');
  drawBoat(1372, 922, 0.9, '#fbf6e9');
  drawBoat(1340, 868, 0.7, '#f1c26b');
  drawTinyBoat(1312, 894, 0.9, '#fbf6e9');
  drawTinyBoat(1462, 858, 0.85, '#f1c26b');

  // 江上小船（CBD 与东港河段）
  drawBoat(856, 440, 0.8, '#fbf6e9');
  drawBoat(927, 540, 0.78, '#e9ab5e');
  drawBoat(973, 638, 0.85, '#fbf6e9');
  drawBoat(1080, 728, 0.8, '#f1c26b');

  // 11. 田野点缀：花田、稻草人、果树
  [[104, 886, '#f0b6c0'], [120, 898, '#f2d276'], [92, 910, '#cbb6e6'], [118, 920, '#f0b6c0'], [150, 890, '#f2d276'], [142, 912, '#cbb6e6']]
    .forEach(f => drawField(ctx, f[0], f[1], 12, 6, -0.05, f[2], 2, rng));
  [[150, 856], [190, 872], [245, 888], [285, 862], [390, 866], [410, 944], [70, 800], [120, 792], [390, 792], [440, 812], [540, 874], [578, 900]]
    .forEach(t => drawTree(ctx, t[0] + rng() * 8, t[1] + rng() * 6, 4.4 + rng() * 2.2, rng() > 0.65 ? TREE_PALETTES.autumn : TREE_PALETTES.spring, rng, { alpha: 0.88 }));

  /* ------------------------- 片区题字 ------------------------- */
  drawMapLabel(ctx, '北山', 'BEISHAN HILLS', 262, 186, { font: '700 30px "Songti SC","STSong",serif', color: 'rgba(40,70,62,0.38)', subColor: 'rgba(40,70,62,0.28)', spacing: 14 });
  drawMapLabel(ctx, '老城厢', 'OLD TOWN', 564, 410, { font: '700 22px "Songti SC","STSong",serif', color: 'rgba(70,62,48,0.30)', subColor: 'rgba(70,62,48,0.22)', spacing: 7 });
  drawMapLabel(ctx, '大学城', 'UNIVERSITY TOWN', 292, 532, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(55,72,58,0.32)', spacing: 9 });
  drawMapLabel(ctx, '滨江 CBD', 'RIVER CBD', 944, 394, { font: '700 24px "Songti SC","STSong",serif', color: 'rgba(42,64,72,0.28)', spacing: 6 });
  drawMapLabel(ctx, '科创谷', 'TECH VALLEY', 686, 700, { font: '700 26px "Songti SC","STSong",serif', color: 'rgba(42,68,64,0.28)', spacing: 10 });
  drawMapLabel(ctx, '东港', 'EAST HARBOR', 1226, 506, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(55,70,62,0.30)', spacing: 10 });
  drawMapLabel(ctx, '云湖', 'YUNHU LAKE', 1358, 862, { font: '700 27px "Songti SC","STSong",serif', color: 'rgba(28,72,82,0.30)', subColor: 'rgba(28,72,82,0.24)', spacing: 14 });

  // 飞鸟
  ctx.save();
  ctx.strokeStyle = 'rgba(60,88,86,0.35)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  [[640, 78, 5], [664, 68, 4], [690, 80, 4.2], [1180, 310, 4], [1204, 300, 3.6], [330, 732, 4.4], [352, 724, 3.8], [1230, 866, 4.6], [1252, 858, 4]].forEach(b => {
    ctx.beginPath(); ctx.moveTo(b[0] - b[2], b[1]); ctx.quadraticCurveTo(b[0] - b[2] * 0.4, b[1] - b[2] * 0.9, b[0], b[1]);
    ctx.quadraticCurveTo(b[0] + b[2] * 0.4, b[1] - b[2] * 0.9, b[0] + b[2], b[1]); ctx.stroke();
  });
  ctx.restore();
}
