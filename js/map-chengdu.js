/* ============================================================
   成都 · 公园城市 —— 手绘风城市底图
   一环至绕城四重环线 / 府河南河汇成锦江 / 熊猫基地 / 双流机场
   ============================================================ */
'use strict';

function paintChengdu(ctx) {
  const city = CITY_DEFS.chengdu;
  const stations = city.stations;
  const rng = mulberry32(city.seed);
  const RC = { x: 760, y: 438 };
  const BLUE = '#8fc4cb';

  /* ------------------------- 基础地形 ------------------------- */
  paintBase(ctx, '#f2ecdd', '#ece5d3', '#e6dfcd');
  addPaperGrain(ctx, rng, 1000);

  // 城郊农田拼布
  const FIELDS = [
    [70, 125, 130, 66, -0.10, '#d8dfc0'], [190, 74, 120, 52, 0.08, '#e5dcb6'], [80, 248, 104, 58, 0.10, '#cdd9b5'],
    [218, 190, 86, 50, -0.15, '#e3d6b0'], [510, 72, 110, 48, 0.03, '#dce0c0'], [622, 80, 92, 42, -0.04, '#e6d8b4'],
    [882, 68, 118, 50, 0.05, '#d7dfbd'], [1020, 88, 100, 42, -0.08, '#e7dab6'], [1192, 108, 118, 56, 0.10, '#d9dfc0'],
    [1322, 214, 98, 50, -0.08, '#e3d7b3'], [1462, 170, 86, 52, 0.10, '#d4ddb8'], [1528, 342, 76, 56, 0.06, '#e6dcba'],
    [1450, 760, 92, 58, -0.10, '#d5ddb9'], [1542, 888, 78, 60, 0.08, '#e3d9b5'], [1332, 760, 66, 46, 0.04, '#d9dfbe'],
    [1150, 1000, 86, 28, 0.03, '#d2d8b3'], [108, 690, 92, 52, -0.08, '#d8dfbd'], [80, 822, 90, 52, 0.06, '#e4dab4'],
    [206, 884, 100, 50, -0.06, '#cfd9b4'], [118, 956, 80, 40, 0.02, '#e6dcb9'], [486, 934, 92, 40, 0.03, '#d8ddba'],
    [612, 982, 88, 36, -0.03, '#e4dcb9'], [392, 972, 72, 38, 0.04, '#d9ddbc'], [1460, 640, 76, 38, 0.05, '#dfe2c2'],
    // 扩展区（东侧 1800 / 南侧 1140）田野
    [1672, 86, 118, 52, -0.06, '#d9dfbd'], [1724, 214, 104, 48, 0.08, '#e5d9b5'], [1742, 360, 92, 52, -0.05, '#d5ddb9'],
    [1708, 500, 104, 56, 0.06, '#e3d8b4'], [1740, 642, 88, 46, -0.08, '#d8dfbf'], [1770, 782, 72, 48, 0.04, '#e6dcba'],
    [66, 1078, 120, 44, 0.03, '#d8dfbd'], [214, 1084, 110, 42, -0.04, '#e4dab6'], [390, 1080, 116, 42, 0.05, '#d2dab5'],
    [565, 1092, 116, 40, -0.02, '#e6dcb9'], [760, 1082, 98, 44, 0.04, '#d9debc'], [904, 1094, 92, 38, -0.03, '#e3dab7'],
    [1040, 1106, 94, 32, 0.02, '#d6ddba'], [1738, 1084, 88, 42, -0.04, '#d3dcb8'], [309, 1002, 92, 42, -0.04, '#dde1c0'],
    [1194, 1040, 110, 40, 0.03, '#e2d9b6'], [1664, 806, 80, 40, 0.05, '#dde0c0'],
    // 大成都扩展区（2400×1500）：东部与南部田野
    [1876, 54, 104, 46, -0.05, '#d9dfbd'], [2036, 64, 112, 48, 0.07, '#e5d9b5'], [2192, 86, 100, 46, -0.06, '#d6ddb9'], [2320, 178, 84, 50, 0.08, '#e4d9b6'],
    [2302, 424, 96, 50, 0.05, '#dfe2c0'], [1968, 474, 92, 46, -0.06, '#d8dfbd'], [1872, 800, 86, 44, 0.04, '#e5dab5'], [1962, 1152, 96, 42, -0.03, '#d7debb'],
    [2100, 1270, 104, 44, 0.05, '#e4dab7'], [1986, 1420, 92, 38, -0.05, '#d5ddb9'], [2222, 1368, 108, 44, 0.03, '#e5dcb8'], [2336, 1452, 80, 34, -0.04, '#d7dfbd'],
    [62, 1326, 80, 36, 0.04, '#dce0be'], [242, 1124, 82, 32, -0.04, '#e3d8b4'], [432, 1124, 88, 32, 0.05, '#d8dfbd'],
    [528, 1262, 66, 34, 0.03, '#e6dcb9'], [750, 1308, 84, 36, -0.04, '#d9dfbe'], [838, 1136, 92, 32, 0.04, '#e4dab6'],
    [1028, 1182, 84, 32, -0.03, '#d6ddbb'], [1148, 1258, 76, 36, 0.05, '#e2d9b7'], [906, 1452, 86, 34, 0.03, '#d8debc'], [1212, 1448, 92, 38, -0.04, '#e5dab6'],
    [1428, 1380, 86, 34, 0.04, '#dadfbd'], [1672, 1428, 92, 36, -0.03, '#e4dab5'], [1804, 1288, 84, 34, 0.05, '#d7debb'], [1764, 1132, 70, 30, -0.04, '#e3d9b6']
  ];
  FIELDS.forEach(f => drawField(ctx, f[0], f[1], f[2], f[3], f[4], f[5], Math.round(f[3] / 9), rng));

  ridgeLand(ctx,184,154,490,370,-.39,false);
  farmClusters(ctx);
  // 东侧龙泉山浅丘与桃花林
  const longHill = makeBlob(1560, 560, 175, 255, 18, rng, 0.08, 0.4);
  drawBlob(ctx, longHill, 'rgba(201,216,186,0.9)');
  drawBlob(ctx, makeBlob(1572, 575, 120, 190, 16, rng, 0.10, 0.6), 'rgba(184,204,171,0.65)');
  ctx.save();
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = 'rgba(120,150,120,0.20)'; ctx.lineWidth = 2;
    sPath(ctx, [[1430, 430 + i * 60], [1490, 400 + i * 64], [1550, 430 + i * 58], [1610, 410 + i * 64]]); ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 40; i++) {
    const x = 1440 + rng() * 150, y = 360 + rng() * 400;
    if (!pointInPoly(x, y, longHill)) continue;
    drawTree(ctx, x, y, 3.2 + rng() * 3.6, rng() > 0.4 ? TREE_PALETTES.pink : TREE_PALETTES.olive, rng, { alpha: 0.86 });
  }

  // 龙泉山北段（淮州西侧山脊，向东北延伸）
  const ridgeBlobs = [
    makeBlob(1772, 118, 92, 122, 16, rng, 0.08, 0.3),
    makeBlob(1802, 264, 76, 108, 16, rng, 0.08, 0.5),
    makeBlob(1792, 414, 80, 112, 16, rng, 0.08, 0.2),
    makeBlob(1814, 566, 66, 102, 14, rng, 0.09, 0.6),
    makeBlob(1784, 706, 70, 86, 14, rng, 0.09, 0.4)
  ];
  ridgeBlobs.forEach((b, i) => {
    drawBlob(ctx, b, i % 2 ? 'rgba(201,216,186,0.92)' : 'rgba(190,210,176,0.92)');
    const cx = 1772 + (i % 2 ? 20 : 0) + i * 8, cy = 120 + i * 148;
    drawBlob(ctx, makeBlob(cx, cy, 44, 66, 12, rng, 0.10, i), 'rgba(178,200,165,0.55)');
  });
  ctx.save();
  for (let i = 0; i < 7; i++) {
    ctx.strokeStyle = 'rgba(112,142,112,0.22)'; ctx.lineWidth = 2;
    sPath(ctx, [[1690, 40 + i * 108], [1748, 22 + i * 112], [1810, 50 + i * 106], [1872, 26 + i * 112]]); ctx.stroke();
  }
  ctx.restore();
  for (let i = 0; i < 84; i++) {
    const x = 1688 + rng() * 190, y = 24 + rng() * 760;
    let inside = false;
    for (const b of ridgeBlobs) if (pointInPoly(x, y, b)) { inside = true; break; }
    if (!inside) continue;
    drawTree(ctx, x, y, 3 + rng() * 3.4, rng() > 0.35 ? TREE_PALETTES.olive : TREE_PALETTES.jade, rng, { alpha: 0.88 });
  }
  // 丹景台、牧马山、龙泉山南段的浅丘林地
  const extraHills = [
    [1462, 1234, 96, 54, 'rgba(196,214,182,0.9)'],
    [330, 1432, 100, 46, 'rgba(190,210,176,0.9)'],
    [1320, 1436, 136, 46, 'rgba(201,216,186,0.9)'],
    [2100, 998, 40, 26, 'rgba(196,214,182,0.9)'],
    [2332, 1312, 52, 28, 'rgba(204,219,190,0.85)']
  ];
  extraHills.forEach((h, i) => {
    const blob = makeBlob(h[0], h[1], h[2], h[3], 14, rng, 0.09, i * 0.6);
    drawBlob(ctx, blob, h[4]);
    drawBlob(ctx, makeBlob(h[0] - 4, h[1] - 4, h[2] * 0.62, h[3] * 0.58, 12, rng, 0.1, i), 'rgba(178,200,165,0.5)');
    const n = Math.round(h[2] * 0.14);
    for (let k = 0; k < n; k++) {
      const x = h[0] + (rng() - 0.5) * h[2] * 1.5, y = h[1] + (rng() - 0.5) * h[3] * 1.4;
      if (pointInPoly(x, y, blob)) drawTree(ctx, x, y, 3 + rng() * 2.8, rng() > 0.5 ? TREE_PALETTES.jade : TREE_PALETTES.olive, rng, { alpha: 0.86 });
    }
  });

  /* ------------------------- 公园与湖泊 ------------------------- */
  const PARKS = [
    { cx: 692, cy: 450, rx: 30, ry: 22, pal: 'spring', n: 11, path: false },
    { cx: 587, cy: 472, rx: 40, ry: 32, pal: 'jade', n: 20, path: true },
    { cx: 607, cy: 577, rx: 42, ry: 40, pal: 'deep', n: 20, path: true },
    { cx: 864, cy: 262, rx: 54, ry: 36, pal: 'jade', n: 34, path: true },
    { cx: 484, cy: 488, rx: 30, ry: 26, pal: 'olive', n: 11, path: false },
    { cx: 968, cy: 421, rx: 35, ry: 30, pal: 'olive', n: 12, path: false },
    { cx: 1117, cy: 520, rx: 44, ry: 34, pal: 'spring', n: 18, path: true },
    { cx: 1020, cy: 908, rx: 80, ry: 52, pal: 'jade', n: 28, path: true },
    { cx: 894, cy: 836, rx: 31, ry: 19, pal: 'spring', n: 10, path: true },
    { cx: 902, cy: 224, rx: 42, ry: 27, pal: 'jade', n: 18, path: false },
    { cx: 806, cy: 560, rx: 27, ry: 21, pal: 'spring', n: 9, path: false },
    { cx: 128, cy: 604, rx: 40, ry: 29, pal: 'spring', n: 11, path: false },
    { cx: 298, cy: 264, rx: 44, ry: 31, pal: 'spring', n: 14, path: true },
    { cx: 690, cy: 176, rx: 28, ry: 20, pal: 'olive', n: 7, path: false },
    { cx: 380, cy: 600, rx: 22, ry: 15, pal: 'spring', n: 6, path: false },
    // 扩展片区：新站周边公园与校园绿地
    { cx: 542, cy: 557, rx: 31, ry: 21, pal: 'jade', n: 14, path: true },   // 杜甫草堂 · 浣花溪
    { cx: 950, cy: 752, rx: 38, ry: 24, pal: 'jade', n: 15, path: true },   // 锦城湖公园
    { cx: 1236, cy: 656, rx: 46, ry: 29, pal: 'spring', n: 18, path: true }, // 东安湖公园
    { cx: 1168, cy: 898, rx: 40, ry: 26, pal: 'jade', n: 15, path: true },  // 麓湖生态区
    { cx: 604, cy: 280, rx: 25, ry: 14, pal: 'spring', n: 7, path: false }, // 九里堤校园
    { cx: 410, cy: 267, rx: 24, ry: 14, pal: 'spring', n: 7, path: false }, // 红光校园
    { cx: 818, cy: 178, rx: 20, ry: 11, pal: 'spring', n: 6, path: false }, // 成都医学院
    { cx: 374, cy: 696, rx: 21, ry: 13, pal: 'spring', n: 8, path: true },  // 双流棠湖公园
    // 62 站扩展：青龙湖校园、中和/万安/蔡桥公园、简阳鳌山
    { cx: 1094, cy: 336, rx: 30, ry: 18, pal: 'spring', n: 10, path: true },
    { cx: 894, cy: 884, rx: 19, ry: 12, pal: 'spring', n: 6, path: false },
    { cx: 1024, cy: 816, rx: 20, ry: 12, pal: 'jade', n: 6, path: false },
    { cx: 438, cy: 614, rx: 17, ry: 11, pal: 'spring', n: 5, path: false },
    { cx: 1746, cy: 870, rx: 26, ry: 19, pal: 'olive', n: 10, path: true },
    { cx: 1378, cy: 922, rx: 16, ry: 10, pal: 'spring', n: 5, path: false },
    // 大成都扩展区：公园、田园与林地
    { cx: 2058, cy: 660, rx: 46, ry: 22, pal: 'jade', n: 10, path: true },   // 龙马湖公园
    { cx: 150, cy: 1206, rx: 38, ry: 25, pal: 'pink', n: 18, path: true },   // 梨花溪
    { cx: 486, cy: 1196, rx: 34, ry: 22, pal: 'spring', n: 8, path: true },  // 农博园
    { cx: 944, cy: 1184, rx: 36, ry: 20, pal: 'jade', n: 10, path: true },   // 柴桑河湿地
    { cx: 1576, cy: 1272, rx: 24, ry: 14, pal: 'spring', n: 6, path: true }, // 空港南社区公园
    { cx: 2228, cy: 322, rx: 22, ry: 12, pal: 'spring', n: 5, path: false }  // 沱江湾
  ];
  PARKS.forEach(p => {
    const pts = makeBlob(p.cx, p.cy, p.rx, p.ry, 14, rng, 0.07, rng() * 6);
    drawBlob(ctx, pts, 'rgba(48,70,50,0.10)');
    drawBlob(ctx, makeBlob(p.cx - 1.5, p.cy - 2, p.rx, p.ry, 14, rng, 0.07, 0.3), '#c6d7b7');
    drawBlob(ctx, makeBlob(p.cx - 2, p.cy - 2, p.rx * 0.78, p.ry * 0.76, 12, rng, 0.10, 0.8), 'rgba(217,229,196,0.72)');
    if (p.path) {
      strokeSmooth(ctx, [[p.cx - p.rx * 0.7, p.cy + p.ry * 0.15], [p.cx - p.rx * 0.15, p.cy - p.ry * 0.2], [p.cx + p.rx * 0.25, p.cy + p.ry * 0.25], [p.cx + p.rx * 0.7, p.cy - p.ry * 0.05]],
        'rgba(250,245,232,0.72)', 2.2);
    }
    const pal = TREE_PALETTES[p.pal];
    for (let i = 0; i < p.n * 2; i++) {
      const a = rng() * Math.PI * 2, rr = Math.sqrt(rng()) * 0.86;
      const x = p.cx + Math.cos(a) * p.rx * rr, y = p.cy + Math.sin(a) * p.ry * rr;
      if (!pointInPoly(x - 1.5, y - 2, pts)) continue;
      drawTree(ctx, x, y, 3 + rng() * 3.4, pal, rng, { alpha: 0.92 });
      if (--p.n <= 0) break;
    }
  });

  // 湖泊
  const LAKES = [
    { cx: 1020, cy: 910, rx: 54, ry: 30, rim: 'rgba(196,218,184,0.8)' },
    { cx: 556, cy: 806, rx: 26, ry: 17, rim: 'rgba(196,218,184,0.8)' },
    { cx: 950, cy: 752, rx: 23, ry: 14, rim: 'rgba(196,218,184,0.7)' },   // 锦城湖
    { cx: 1238, cy: 660, rx: 25, ry: 14, rim: 'rgba(196,218,184,0.7)' },  // 东安湖
    { cx: 1172, cy: 900, rx: 24, ry: 14, rim: 'rgba(196,218,184,0.7)' },  // 麓湖
    { cx: 1330, cy: 1072, rx: 68, ry: 30, rim: 'rgba(196,218,184,0.8)' },  // 三岔湖
    { cx: 2058, cy: 704, rx: 54, ry: 28, rim: 'rgba(196,218,184,0.8)' },   // 龙马湖
    { cx: 620, cy: 1392, rx: 96, ry: 42, rim: 'rgba(196,218,184,0.85)' }   // 黑龙滩
  ];
  drawLake(ctx, { cx: 1020, cy: 910, rx: 54, ry: 30, rng, n: 20, ripples: 10 });
  drawLake(ctx, { cx: 556, cy: 806, rx: 26, ry: 17, rng, n: 16, ripples: 5 });
  drawLake(ctx, { cx: 950, cy: 752, rx: 23, ry: 14, rng, n: 16, ripples: 5 });
  drawLake(ctx, { cx: 1238, cy: 660, rx: 25, ry: 14, rng, n: 16, ripples: 5 });
  drawLake(ctx, { cx: 1172, cy: 900, rx: 24, ry: 14, rng, n: 16, ripples: 5 });
  drawLake(ctx, { cx: 1330, cy: 1072, rx: 68, ry: 30, rng, n: 22, ripples: 9 });
  drawLake(ctx, { cx: 2058, cy: 704, rx: 54, ry: 28, rng, n: 20, ripples: 8 });
  drawLake(ctx, { cx: 620, cy: 1392, rx: 96, ry: 42, rng, n: 26, ripples: 12 });
  // 龙马湖与黑龙滩：环湖步道、湖心岛与游船
  ctx.save();
  ctx.strokeStyle = 'rgba(248,240,223,0.88)'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.ellipse(2058, 704, 65, 37, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(620, 1392, 108, 51, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,145,130,0.3)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.ellipse(620, 1392, 108, 51, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // 黑龙滩岛屿
  const islands = [
    makeBlob(584, 1392, 24, 12, 12, rng, 0.1, 0.3),
    makeBlob(662, 1404, 18, 9, 10, rng, 0.1, 0.8),
    makeBlob(2078, 706, 10, 5.5, 10, rng, 0.1, 0.4)
  ];
  islands.forEach((b, i) => {
    drawBlob(ctx, b, i < 2 ? 'rgba(214,224,196,0.96)' : 'rgba(214,224,196,0.9)');
    drawBlob(ctx, makeBlob(i < 2 ? (i === 0 ? 584 : 662) : 2078, i < 2 ? (i === 0 ? 1392 : 1404) : 706, i < 2 ? 14 : 5.5, i < 2 ? 6.5 : 2.8, 8, rng, 0.1, i), 'rgba(176,202,166,0.75)');
  });
  [[574, 1388], [592, 1396], [656, 1400], [668, 1407], [2075, 704]].forEach(t => drawTree(ctx, t[0], t[1], 3.4 + rng() * 1.6, TREE_PALETTES.jade, rng));
  drawBoat(1312, 1066, 0.85, '#fbf6e9'); drawTinyBoat(2044, 700, 0.9, '#fbf6e9'); drawBoat(598, 1408, 0.8, '#e8a45a');
  // 三岔湖环湖绿道 + 游船
  ctx.save();
  ctx.strokeStyle = 'rgba(248,240,223,0.86)'; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.ellipse(1330, 1072, 80, 40, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,145,130,0.3)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.ellipse(1330, 1072, 80, 40, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  drawBoat(1312, 1066, 0.85, '#fbf6e9'); drawTinyBoat(1360, 1078, 0.85, '#e8a45a');
  // 新湖环湖步道 + 小船
  ctx.save();
  ctx.strokeStyle = 'rgba(248,240,223,0.88)'; ctx.lineWidth = 2.6;
  [[950, 752, 31, 20], [1238, 660, 33, 20], [1172, 900, 32, 20]].forEach(l => {
    ctx.beginPath(); ctx.ellipse(l[0], l[1], l[2], l[3], 0, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.restore();
  drawTinyBoat(944, 749, 0.7, '#f7f1e3'); drawTinyBoat(1232, 657, 0.7, '#f7f1e3');
  drawTinyBoat(1166, 898, 0.75, '#f7f1e3'); drawTinyBoat(1179, 904, 0.65, '#e8a45a');
  // 人民公园小湖
  drawLake(ctx, { cx: 684, cy: 452, rx: 10, ry: 7, rng, n: 12, ripples: 2, rim: 'rgba(190,212,180,0.5)' });
  // 兴隆湖环湖步道
  ctx.save();
  ctx.strokeStyle = 'rgba(248,240,223,0.9)'; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.ellipse(1020, 910, 65, 39, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,145,130,0.32)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
  ctx.beginPath(); ctx.ellipse(1020, 910, 65, 39, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  // 兴隆湖小船
  drawTinyBoat(1004, 907, 0.8, '#f7f1e3'); drawTinyBoat(1036, 918, 0.65, '#e8a45a');

  ridgeLand(ctx,1510,520,740,240,-1.12,false);
  /* ------------------------- 府河 · 南河 · 锦江 ------------------------- */
  const fuHe = [[752, 64], [776, 165], [810, 265], [852, 350], [880, 425], [872, 495], [842, 552], [808, 598]];
  const nanHe = [[350, 505], [430, 478], [510, 512], [585, 560], [660, 590], [735, 604], [808, 598]];
  const jinJiang = [[808, 598], [776, 650], [762, 720], [756, 790], [738, 860], [716, 935], [694, 1015]];
  function drawRiver(pts, w) {
    strokeSmooth(ctx, pts, 'rgba(196,214,183,0.86)', w * 2.5);
    strokeSmooth(ctx, pts, '#d3cab8', w * 1.48);
    strokeSmooth(ctx, pts, '#f0e8d6', w * 1.26);
    strokeSmooth(ctx, pts, '#57a5ac', w);
    strokeSmooth(ctx, pts, 'rgba(146,219,222,0.52)', w * 0.38);
  }
  const tuoJiang = [[2078, -20], [2060, 84], [2042, 164], [2066, 238], [2090, 312], [2124, 388], [2160, 472], [2196, 550], [2214, 642], [2200, 730], [2204, 820], [2228, 922], [2266, 1022], [2288, 1110], [2312, 1210], [2342, 1322], [2364, 1424], [2392, 1520]];
  const minJiang = [[-20, 1118], [84, 1140], [170, 1178], [248, 1240], [292, 1320], [286, 1405], [318, 1520]];
  drawRiver(fuHe, 18); drawRiver(nanHe, 16); drawRiver(jinJiang, 19);
  drawRiver(tuoJiang, 15); drawRiver(minJiang, 14);
  // 合江亭小洲
  ctx.save();
  ctx.fillStyle = 'rgba(206,219,189,0.9)';
  ctx.beginPath(); ctx.ellipse(836, 576, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 滨河绿道行道树
  function plantAlong(pts, spacing, off, pal, r0, r1, alpha) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1);
      const nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      const n = Math.floor(len / spacing);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        const side = k % 2 === 0 ? 1 : -1;
        const jitter = (rng() - 0.5) * 4;
        const x = lerp(x1, x2, t) + nx * (off * side + jitter);
        const y = lerp(y1, y2, t) + ny * (off * side + jitter);
        drawTree(ctx, x, y, r0 + rng() * (r1 - r0), pal, rng, { alpha: alpha == null ? 0.9 : alpha });
      }
    }
  }
  plantAlong(fuHe, 42, 34, TREE_PALETTES.spring, 3, 5.6);
  plantAlong(nanHe, 44, 33, TREE_PALETTES.jade, 3, 5.4);
  plantAlong(jinJiang, 44, 35, TREE_PALETTES.spring, 3, 5.6);
  plantAlong(tuoJiang, 58, 29, TREE_PALETTES.spring, 2.6, 4.4);
  plantAlong(minJiang, 60, 27, TREE_PALETTES.jade, 2.6, 4.4);

  /* ------------------------- 街区避让判定 ------------------------- */
  const RIVERS = [fuHe, nanHe, jinJiang, tuoJiang, minJiang];
  const LANDMARKS = [
    [760, 435, 40, 36], [656, 401, 38, 23], [724, 340, 30, 22], [586, 472, 27, 21], [604, 574, 33, 34],
    [500, 486, 27, 22], [848, 414, 22, 20], [850, 786, 82, 54], [980, 420, 28, 28], [876, 264, 31, 25],
    [414, 452, 25, 15], [736, 316, 31, 16], [1022, 451, 35, 16], [772, 699, 26, 12], [668, 537, 19, 15],
    [808, 561, 21, 17], [962, 980, 36, 18], [1078, 932, 27, 22], [795, 877, 22, 15], [824, 752, 20, 18],
    [694, 168, 12, 12], [128, 640, 36, 18], [1288, 604, 50, 34], [300, 270, 24, 18], [410, 784, 34, 26],
    [558, 556, 17, 12], [792, 598, 10, 8], [1011, 344, 17, 13], [1276, 678, 17, 11], [890, 702, 16, 12],
    [1092, 330, 28, 15], [1392, 906, 34, 22], [1502, 944, 20, 12], [1600, 1012, 110, 52], [1722, 902, 28, 18],
    [812, 660, 20, 12], [452, 606, 20, 12], [908, 874, 20, 12], [1012, 806, 20, 12],
    // 大成都扩展区地标占位
    [2040, 310, 30, 20], [1938, 656, 42, 26], [2228, 302, 24, 16], [2058, 660, 22, 12], [2280, 770, 24, 18],
    [2140, 892, 24, 16], [2036, 1040, 36, 22], [2212, 1148, 22, 14], [150, 1206, 26, 16], [340, 1264, 34, 20],
    [486, 1200, 28, 16], [620, 1336, 34, 16], [842, 1232, 34, 20], [944, 1180, 22, 12], [1060, 1332, 42, 24],
    [1462, 1210, 28, 18], [1580, 1264, 28, 16], [1868, 232, 24, 16], [2100, 998, 20, 14]
  ];
  function blockedFabric(x, y, pad) {
    pad = pad || 0;
    for (const r of RIVERS) if (distToPolyline(x, y, r) < 29 + pad * 0.9) return true;
    for (const l of LAKES) {
      const dx = (x - l.cx) / (l.rx + pad + 8), dy = (y - l.cy) / (l.ry + pad + 8);
      if (dx * dx + dy * dy < 1) return true;
    }
    // 机场（双流 / 天府）
    if (x > 230 - pad && x < 510 + pad && y > 730 - pad && y < 824 + pad) return true;
    if (x > 1482 - pad && x < 1722 + pad && y > 950 - pad && y < 1080 + pad) return true;
    // 公园
    for (const p of PARKS) {
      const dx = (x - p.cx) / (p.rx + pad * 0.6), dy = (y - p.cy) / (p.ry + pad * 0.6);
      if (dx * dx + dy * dy < 0.92) return true;
    }
    // 地标
    for (const b of LANDMARKS) {
      if (Math.abs(x - b[0]) < b[2] + pad * 0.5 && Math.abs(y - b[1]) < b[3] + pad * 0.5) return true;
    }
    if (Math.abs(x - 760) < 50 + pad && Math.abs(y - 438) < 48 + pad) return true; // 天府广场
    for (const s of stations) if (dist(x, y, s.x, s.y) < 17) return true;
    return false;
  }

  /* ------------------------- 分区街区肌理 ------------------------- */
  const P = {
    warm: ['#e8d7c3', '#ead9c5', '#dfc7ae', '#e4c0aa', '#d9b39c', '#f0e3d1'],
    cream: ['#f1e6d0', '#eadcc0', '#f3ead7', '#e6d5b9', '#e2cfb0'],
    grey: ['#aab7b3', '#9fada9', '#b8c2bd', '#c4c9c0', '#d9cebb', '#e2d3bd'],
    cool: ['#bfd0d6', '#c7d7db', '#b2c7cf', '#d6e0df', '#cbd6d2'],
    rose: ['#e5b4a3', '#dca592', '#ecc2b3', '#d99a86', '#f0d2c4'],
    tech: ['#b8d3ce', '#c9ddd8', '#a6c7c2', '#d9e7e1', '#d5e4dc'],
    spring: ['#d5dec4', '#c9d6b6', '#e0e4cc', '#dce2c2'],
    terra: ['#d9b79d', '#cfa78b', '#e4c6af', '#c7a78f']
  };

  chengduBlocks(ctx,blockedFabric);
  // 旧城区图层在试验街区内只消耗原随机数，避免牵动图外其他建筑。
  ctx.eastSkip=document.createElement('canvas').getContext('2d');
  // 青羊老城
  urbanFabric(ctx, { rng, cx: 624, cy: 432, rx: 134, ry: 74, angle: 0.02, step: 18, fill: 0.6, palette: P.grey, side: '#a79c8b', blocked: blockedFabric });
  // 茶店子—一品天下
  urbanFabric(ctx, { rng, cx: 520, cy: 390, rx: 52, ry: 40, angle: -0.06, step: 20, fill: 0.48, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 春熙商圈
  urbanFabric(ctx, {
    rng, cx: 795, cy: 440, rx: 66, ry: 44, angle: 0.03, step: 17, fill: 0.72, palette: P.rose, side: '#c09985',
    blocked: blockedFabric, towerChance: 0.22, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.coral, GLASS_PALETTES.teal], towerH: [12, 28]
  });
  // 成华烟火
  urbanFabric(ctx, {
    rng, cx: 900, cy: 366, rx: 98, ry: 60, angle: -0.05, step: 21, fill: 0.62, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.07, towerPals: [GLASS_PALETTES.coral, GLASS_PALETTES.sand], towerH: [10, 22]
  });
  // 金牛城北
  urbanFabric(ctx, {
    rng, cx: 610, cy: 342, rx: 124, ry: 46, angle: -0.03, step: 21, fill: 0.56, palette: P.cream, side: '#c4b39b',
    blocked: blockedFabric, towerChance: 0.06, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.slate], towerH: [10, 22]
  });
  // 武侯生活圈
  urbanFabric(ctx, {
    rng, cx: 712, cy: 606, rx: 98, ry: 64, angle: 0.05, step: 20, fill: 0.64, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.11, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral, GLASS_PALETTES.slate], towerH: [12, 26]
  });
  // 天府三街 / 五街
  urbanFabric(ctx, {
    rng, cx: 868, cy: 918, rx: 58, ry: 44, angle: 0.14, step: 20, fill: 0.68, palette: P.tech, side: '#8fb0ab',
    blocked: blockedFabric, towerChance: 0.4, towerPals: [GLASS_PALETTES.teal, GLASS_PALETTES.slate, GLASS_PALETTES.jade, GLASS_PALETTES.cobalt],
    towerH: [10, 30], towerW: [9, 14], towerD: [8, 11]
  });
  // 天府新区 · 兴隆湖周边
  urbanFabric(ctx, {
    rng, cx: 1010, cy: 948, rx: 96, ry: 50, angle: -0.05, step: 24, fill: 0.42, palette: P.tech, side: '#9ab5b0',
    blocked: blockedFabric, towerChance: 0.24, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.teal, GLASS_PALETTES.jade], towerH: [10, 26]
  });
  // 双流空港居住区
  urbanFabric(ctx, { rng, cx: 548, cy: 738, rx: 62, ry: 32, angle: 0.04, step: 20, fill: 0.5, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 温江
  urbanFabric(ctx, { rng, cx: 184, cy: 574, rx: 74, ry: 56, angle: -0.12, step: 22, fill: 0.5, palette: P.spring, side: '#aeb59b', blocked: blockedFabric });
  // 郫都
  urbanFabric(ctx, {
    rng, cx: 300, cy: 246, rx: 72, ry: 44, angle: 0.12, step: 22, fill: 0.5, palette: P.cream, side: '#bfb098',
    blocked: blockedFabric, towerChance: 0.1, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.slate], towerH: [10, 24]
  });
  // 犀浦
  urbanFabric(ctx, { rng, cx: 350, cy: 340, rx: 40, ry: 29, angle: -0.05, step: 20, fill: 0.5, palette: P.warm, side: '#bfa48e', blocked: blockedFabric });
  // 新都
  urbanFabric(ctx, {
    rng, cx: 720, cy: 164, rx: 64, ry: 36, angle: 0.0, step: 21, fill: 0.56, palette: P.cream, side: '#c2b199',
    blocked: blockedFabric, towerChance: 0.1, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 龙泉驿
  urbanFabric(ctx, {
    rng, cx: 1276, cy: 566, rx: 76, ry: 50, angle: 0.1, step: 22, fill: 0.48, palette: P.terra, side: '#b0937c',
    blocked: blockedFabric, towerChance: 0.06, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 20]
  });
  // 东客站周边
  urbanFabric(ctx, {
    rng, cx: 1062, cy: 462, rx: 42, ry: 28, angle: 0.06, step: 21, fill: 0.46, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.18, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.teal], towerH: [12, 28]
  });

  // —— 扩展片区：新站周边肌理 ——
  // 九眼桥 / 合江亭
  urbanFabric(ctx, {
    rng, cx: 860, cy: 616, rx: 40, ry: 28, angle: -0.04, step: 19, fill: 0.56, palette: P.rose, side: '#c09985',
    blocked: blockedFabric, towerChance: 0.16, towerPals: [GLASS_PALETTES.coral, GLASS_PALETTES.slate, GLASS_PALETTES.teal], towerH: [12, 28]
  });
  // 牛王庙
  urbanFabric(ctx, {
    rng, cx: 904, cy: 486, rx: 35, ry: 26, angle: 0.05, step: 19, fill: 0.58, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.22, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.coral, GLASS_PALETTES.cobalt], towerH: [14, 34]
  });
  // 锦城湖 · 西岸住区
  urbanFabric(ctx, {
    rng, cx: 914, cy: 760, rx: 34, ry: 28, angle: 0.04, step: 20, fill: 0.5, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.34, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.teal, GLASS_PALETTES.cobalt], towerH: [12, 32]
  });
  // 琉璃场
  urbanFabric(ctx, {
    rng, cx: 876, cy: 700, rx: 36, ry: 26, angle: 0.06, step: 20, fill: 0.52, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.12, towerPals: [GLASS_PALETTES.coral, GLASS_PALETTES.slate], towerH: [10, 24]
  });
  // 龙潭寺
  urbanFabric(ctx, {
    rng, cx: 1004, cy: 334, rx: 42, ry: 28, angle: -0.04, step: 21, fill: 0.54, palette: P.cream, side: '#c2b199',
    blocked: blockedFabric, towerChance: 0.08, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 涌泉
  urbanFabric(ctx, { rng, cx: 244, cy: 626, rx: 34, ry: 25, angle: -0.1, step: 21, fill: 0.46, palette: P.spring, side: '#aeb59b', blocked: blockedFabric });
  // 双流广场
  urbanFabric(ctx, {
    rng, cx: 342, cy: 676, rx: 42, ry: 27, angle: 0.04, step: 20, fill: 0.5, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.08, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 红光
  urbanFabric(ctx, {
    rng, cx: 392, cy: 288, rx: 36, ry: 22, angle: 0.1, step: 20, fill: 0.46, palette: P.terra, side: '#b0937c',
    blocked: blockedFabric, towerChance: 0.06, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 20]
  });
  // 成都医学院
  urbanFabric(ctx, { rng, cx: 808, cy: 192, rx: 34, ry: 18, angle: 0.03, step: 20, fill: 0.46, palette: P.rose, side: '#c09985', blocked: blockedFabric });
  // 东安湖 · 西岸社区
  urbanFabric(ctx, { rng, cx: 1204, cy: 626, rx: 32, ry: 20, angle: 0.05, step: 21, fill: 0.36, palette: P.spring, side: '#aeb59b', blocked: blockedFabric });
  // 麓湖 · 艺展社区
  urbanFabric(ctx, { rng, cx: 1138, cy: 868, rx: 30, ry: 16, angle: -0.05, step: 19, fill: 0.36, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 九里堤
  urbanFabric(ctx, { rng, cx: 606, cy: 304, rx: 36, ry: 16, angle: 0.02, step: 20, fill: 0.46, palette: P.cream, side: '#c2b199', blocked: blockedFabric });

  // —— 62 站 / 东部新区：新站周边肌理 ——
  // 成都大学 · 青龙湖校园
  urbanFabric(ctx, { rng, cx: 1092, cy: 332, rx: 36, ry: 20, angle: 0.03, step: 20, fill: 0.44, palette: P.rose, side: '#c09985', blocked: blockedFabric });
  // 三瓦窑
  urbanFabric(ctx, { rng, cx: 808, cy: 662, rx: 30, ry: 20, angle: -0.04, step: 20, fill: 0.5, palette: P.warm, side: '#bfa48e', blocked: blockedFabric });
  // 蔡桥
  urbanFabric(ctx, { rng, cx: 450, cy: 606, rx: 34, ry: 24, angle: 0.03, step: 20, fill: 0.46, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 中和
  urbanFabric(ctx, { rng, cx: 904, cy: 876, rx: 38, ry: 24, angle: 0.04, step: 20, fill: 0.52, palette: P.cool, side: '#95aab1', blocked: blockedFabric, towerChance: 0.12, towerPals: [GLASS_PALETTES.slate, GLASS_PALETTES.teal], towerH: [10, 24] });
  // 万安
  urbanFabric(ctx, { rng, cx: 1014, cy: 808, rx: 34, ry: 22, angle: -0.03, step: 20, fill: 0.48, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 空港新城 · 临空总部与物流园
  urbanFabric(ctx, {
    rng, cx: 1390, cy: 906, rx: 52, ry: 32, angle: 0.04, step: 20, fill: 0.58, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.3, towerPals: [GLASS_PALETTES.teal, GLASS_PALETTES.slate, GLASS_PALETTES.cobalt], towerH: [14, 32]
  });
  // 三岔湖 · 北岸度假区
  urbanFabric(ctx, { rng, cx: 1364, cy: 1000, rx: 34, ry: 17, angle: 0.04, step: 21, fill: 0.34, palette: P.spring, side: '#aeb59b', blocked: blockedFabric });
  // 天府机场北 · 航空基地
  urbanFabric(ctx, { rng, cx: 1502, cy: 936, rx: 30, ry: 15, angle: 0.06, step: 21, fill: 0.46, palette: P.tech, side: '#8fb0ab', blocked: blockedFabric });
  // 简阳 · 东部新城
  urbanFabric(ctx, {
    rng, cx: 1724, cy: 898, rx: 54, ry: 34, angle: -0.04, step: 21, fill: 0.5, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.1, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral, GLASS_PALETTES.slate], towerH: [10, 24]
  });

  // —— 大成都扩展区（2400×1500）：东部与南部新城肌理 ——
  // 淮州新城 · 沱江西岸
  urbanFabric(ctx, {
    rng, cx: 2040, cy: 310, rx: 54, ry: 36, angle: 0.03, step: 19, fill: 0.6, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.38, towerPals: [GLASS_PALETTES.cobalt, GLASS_PALETTES.slate, GLASS_PALETTES.teal], towerH: [14, 40]
  });
  // 沱江湾 · 东岸住区
  urbanFabric(ctx, {
    rng, cx: 2232, cy: 304, rx: 46, ry: 31, angle: 0.02, step: 20, fill: 0.52, palette: P.cream, side: '#c2b199',
    blocked: blockedFabric, towerChance: 0.1, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 简州新城 · 智造园
  urbanFabric(ctx, {
    rng, cx: 1938, cy: 664, rx: 66, ry: 46, angle: -0.03, step: 20, fill: 0.56, palette: P.tech, side: '#8fb0ab',
    blocked: blockedFabric, towerChance: 0.26, towerPals: [GLASS_PALETTES.teal, GLASS_PALETTES.slate, GLASS_PALETTES.jade], towerH: [12, 30]
  });
  // 沱江新城 · 东岸
  urbanFabric(ctx, {
    rng, cx: 2282, cy: 772, rx: 46, ry: 44, angle: 0.03, step: 20, fill: 0.54, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.14, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral, GLASS_PALETTES.slate], towerH: [12, 26]
  });
  // 养马河
  urbanFabric(ctx, { rng, cx: 2140, cy: 892, rx: 42, ry: 30, angle: -0.02, step: 21, fill: 0.5, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 简阳老城
  urbanFabric(ctx, {
    rng, cx: 2036, cy: 1040, rx: 58, ry: 40, angle: 0.02, step: 20, fill: 0.56, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.08, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 东溪
  urbanFabric(ctx, { rng, cx: 2210, cy: 1148, rx: 40, ry: 30, angle: 0.02, step: 21, fill: 0.46, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 新津
  urbanFabric(ctx, {
    rng, cx: 342, cy: 1266, rx: 54, ry: 38, angle: 0.03, step: 20, fill: 0.54, palette: P.warm, side: '#bfa48e',
    blocked: blockedFabric, towerChance: 0.08, towerPals: [GLASS_PALETTES.sand, GLASS_PALETTES.coral], towerH: [10, 22]
  });
  // 文创城
  urbanFabric(ctx, {
    rng, cx: 842, cy: 1232, rx: 52, ry: 36, angle: -0.03, step: 19, fill: 0.56, palette: P.rose, side: '#c09985',
    blocked: blockedFabric, towerChance: 0.26, towerPals: [GLASS_PALETTES.coral, GLASS_PALETTES.plum, GLASS_PALETTES.teal], towerH: [12, 30]
  });
  // 视高
  urbanFabric(ctx, {
    rng, cx: 1060, cy: 1332, rx: 56, ry: 40, angle: 0.03, step: 19, fill: 0.58, palette: P.cool, side: '#95aab1',
    blocked: blockedFabric, towerChance: 0.34, towerPals: [GLASS_PALETTES.cobalt, GLASS_PALETTES.slate, GLASS_PALETTES.teal], towerH: [14, 36]
  });
  // 空港南
  urbanFabric(ctx, { rng, cx: 1582, cy: 1266, rx: 46, ry: 30, angle: 0.02, step: 20, fill: 0.5, palette: P.cream, side: '#c2b199', blocked: blockedFabric });
  // 黑龙滩北岸度假区
  urbanFabric(ctx, { rng, cx: 570, cy: 1324, rx: 32, ry: 13, angle: 0.03, step: 21, fill: 0.34, palette: P.spring, side: '#aeb59b', blocked: blockedFabric });
  urbanFabric(ctx, { rng, cx: 678, cy: 1326, rx: 28, ry: 12, angle: -0.04, step: 21, fill: 0.32, palette: P.cream, side: '#c2b199', blocked: blockedFabric });

  /* ------------------------- 四重环线 + 放射干道 ------------------------- */
  function ellipsePts(cx, cy, rx, ry, n) {
    const a = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; a.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]); }
    return a;
  }
  const rings = [
    { rx: 600, ry: 404, w: 10.5, opt: { center: true, dash: [12, 13] } },
    { rx: 444, ry: 296, w: 9.2, opt: {} },
    { rx: 288, ry: 194, w: 8.2, opt: {} },
    { rx: 170, ry: 118, w: 6.6, opt: {} }
  ];
  const RADIALS = [
    [[760, 438], [764, 385], [752, 340], [742, 300], [754, 250], [740, 200], [716, 160], [704, 120], [690, 20]],
    [[760, 438], [800, 395], [850, 350], [900, 312], [940, 270], [975, 200], [1000, 90], [1010, 20]],
    [[760, 438], [820, 430], [880, 428], [945, 430], [1022, 438], [1090, 472], [1150, 512], [1220, 540], [1284, 556], [1380, 585], [1500, 605], [1600, 612]],
    [[760, 438], [780, 500], [825, 545], [880, 600], [940, 635], [1000, 660], [1060, 665], [1120, 672], [1210, 675]],
    [[760, 438], [760, 500], [736, 555], [740, 610], [772, 680], [800, 730], [832, 770], [812, 830], [850, 900], [890, 940], [930, 990], [950, 1040]],
    [[760, 438], [700, 475], [640, 520], [590, 570], [548, 650], [505, 696], [430, 706], [330, 712], [220, 692], [90, 680], [0, 690]],
    [[760, 438], [700, 434], [640, 432], [580, 430], [536, 422], [470, 430], [414, 438], [370, 455], [300, 500], [240, 530], [168, 566], [80, 580], [0, 590]],
    [[760, 438], [710, 395], [640, 360], [580, 335], [510, 315], [430, 300], [365, 300], [330, 285], [304, 240], [270, 180], [230, 80], [220, 0]],
    [[414, 438], [382, 396], [342, 352], [318, 300], [304, 240]],
    [[772, 680], [760, 740], [720, 800], [660, 840], [600, 880], [540, 960], [520, 1040]]
  ];
  delete ctx.eastSkip;
  drawEastBlock(ctx,RADIALS,ellipsePts(RC.x,RC.y,rings[3].rx,rings[3].ry,44),fuHe);
  rings.forEach(r => drawRoad(ctx, ellipsePts(RC.x, RC.y, r.rx, r.ry, 44), r.w, r.opt));
  // 三环与绕城之间的林荫点
  ctx.save();
  for (let i = 0; i < 52; i++) {
    const t = (i / 52) * Math.PI * 2 + 0.05;
    if (rng() < 0.25) continue;
    ctx.fillStyle = rng() > 0.5 ? '#a9c199' : '#95b48a';
    ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(RC.x + Math.cos(t) * 613, RC.y + Math.sin(t) * 417, 2.3 + rng() * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  RADIALS.forEach((r, i) => drawRoad(ctx, r, i === 0 || i === 2 || i === 5 ? 7.2 : 6.4, { center: i === 2 || i === 5, dash: [8, 10] }));
  // 东进延伸：东西城市轴线继续向东，直达简阳
  drawRoad(ctx, [[1600, 612], [1672, 620], [1740, 606], [1800, 594]], 6.6, { center: true, dash: [8, 10] });
  // 天府机场高速：龙泉驿 → 空港新城 → 天府机场 → 简阳
  drawRoad(ctx, [[1284, 556], [1338, 642], [1374, 738], [1412, 818], [1466, 884], [1506, 946], [1560, 990]], 6.8, { center: true, dash: [8, 10] });
  drawRoad(ctx, [[1412, 818], [1392, 902], [1376, 952], [1362, 992]], 5.4, {});
  drawRoad(ctx, [[1506, 946], [1590, 928], [1668, 912], [1722, 902]], 5.8, { center: true, dash: [7, 9] });
  drawRoad(ctx, [[1130, 900], [1220, 930], [1296, 940], [1356, 922], [1392, 902]], 5.6, {});
  drawRail([[1040, 806], [1130, 862], [1240, 898], [1340, 908], [1392, 902], [1502, 942], [1590, 1010]]);
  // —— 大成都扩展区路网：东进走廊、淮州—简州—简阳、南部新城环线与新津/黑龙滩 ——
  drawRoad(ctx, [[1800, 594], [1872, 612], [1938, 650], [2010, 676], [2058, 672], [2120, 620], [2096, 520], [2062, 420], [2040, 320]], 6.0, { center: true, dash: [8, 10] });
  drawRoad(ctx, [[2040, 320], [2040, 230], [2060, 150], [2070, 60], [2078, -10]], 5.2, { center: true, dash: [7, 9] });
  drawRoad(ctx, [[2040, 320], [2100, 308], [2168, 302], [2238, 302], [2296, 356], [2312, 440], [2296, 520]], 5.2, {});
  drawRoad(ctx, [[1938, 650], [2020, 690], [2100, 740], [2174, 766], [2228, 770], [2282, 772], [2322, 820]], 5.4, { center: true, dash: [7, 9] });
  drawRoad(ctx, [[2228, 770], [2222, 840], [2178, 892], [2140, 892], [2090, 960], [2036, 1040]], 5.0, {});
  drawRoad(ctx, [[2238, 302], [2280, 380], [2296, 470], [2270, 560], [2282, 650], [2282, 772]], 4.8, {});
  drawRoad(ctx, [[1722, 902], [1800, 938], [1880, 980], [1960, 1016], [2036, 1040], [2120, 1050], [2210, 1148], [2222, 1238], [2260, 1322], [2334, 1396], [2372, 1466]], 5.8, { center: true, dash: [8, 10] });
  drawRoad(ctx, [[1396, 1050], [1412, 1128], [1462, 1212], [1538, 1242], [1580, 1264], [1652, 1212], [1770, 1140], [1880, 1088], [1960, 1060], [2036, 1040]], 5.6, {});
  drawRoad(ctx, [[772, 698], [840, 780], [884, 880], [902, 1000], [864, 1118], [842, 1232], [958, 1300], [1060, 1332], [1228, 1292], [1380, 1242], [1462, 1212]], 6.2, { center: true, dash: [8, 10] });
  drawRoad(ctx, [[1060, 1332], [1110, 1220], [1128, 1100], [1092, 994], [1056, 952]], 5.0, {});
  drawRoad(ctx, [[520, 1040], [468, 1120], [402, 1208], [340, 1264], [420, 1290], [520, 1312], [600, 1330], [680, 1336]], 5.4, {});
  drawRoad(ctx, [[340, 1264], [270, 1242], [200, 1222], [150, 1206], [84, 1130]], 4.8, {});
  drawRoad(ctx, [[842, 1232], [730, 1232], [610, 1220], [486, 1200], [410, 1150], [402, 1080]], 4.8, {});
  drawRoad(ctx, [[620, 1336], [760, 1360], [900, 1362], [1060, 1332]], 4.8, {});
  drawRoad(ctx, [[486, 1200], [486, 1264], [540, 1312]], 4.4, {});
  drawRail([[1722, 902], [1840, 950], [1960, 1000], [2036, 1040], [2210, 1148], [2280, 1240]]);

  /* ------------------------- 地标与公共建筑 ------------------------- */
  function sunBird(x, y, r) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(50,45,30,0.13)'; ctx.beginPath(); ctx.arc(3, 4, r + 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4e9d1'; ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8c69f'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#e7d5b0'; ctx.beginPath(); ctx.arc(0, 0, r + 3.5, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 12; i++) {
      ctx.save(); ctx.rotate((i / 12) * Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#dca640' : '#c9902f';
      ctx.beginPath(); ctx.moveTo(r * 0.42, -r * 0.1); ctx.lineTo(r * 0.92, 0); ctx.lineTo(r * 0.42, r * 0.1); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate((i / 4) * Math.PI * 2 + 0.3);
      ctx.strokeStyle = '#b77f24'; ctx.lineWidth = 2.1; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(r * 0.16, -r * 0.04); ctx.quadraticCurveTo(r * 0.4, -r * 0.42, r * 0.7, -r * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.22, 0); ctx.quadraticCurveTo(r * 0.46, -r * 0.16, r * 0.64, -r * 0.1); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#d6a03b'; ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f3dc9e'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
  }
  function pandaIcon(x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(30,40,35,0.16)'; ctx.beginPath(); ctx.ellipse(2, 15, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    // 竹子
    ctx.strokeStyle = '#6f9a62'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(9, 13); ctx.lineTo(15, -9); ctx.stroke();
    ctx.fillStyle = '#7fae6c';
    [[13, -4, 0.6], [10, 2, -0.5], [15, -8, -0.4]].forEach(l => {
      ctx.save(); ctx.translate(l[0], l[1]); ctx.rotate(l[2]);
      ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 1.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
    // 身体
    ctx.fillStyle = '#232b2b';
    ctx.beginPath(); ctx.ellipse(-8, 9, 5, 6, 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, 10, 4.6, 6, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-4, 14, 4.6, 3.4, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, 14, 4.6, 3.4, -0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbf8ef'; ctx.beginPath(); ctx.ellipse(0, 7, 10.5, 11.5, 0, 0, Math.PI * 2); ctx.fill();
    // 耳朵
    ctx.fillStyle = '#232b2b';
    ctx.beginPath(); ctx.arc(-7.2, -8, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7.2, -8, 4.2, 0, Math.PI * 2); ctx.fill();
    // 头
    ctx.fillStyle = '#fcf9f1'; ctx.beginPath(); ctx.arc(0, -2, 9.6, 0, Math.PI * 2); ctx.fill();
    // 眼圈
    ctx.fillStyle = '#232b2b';
    ctx.save(); ctx.translate(-3.8, -3); ctx.rotate(0.45); ctx.beginPath(); ctx.ellipse(0, 0, 2.9, 3.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(3.8, -3); ctx.rotate(-0.45); ctx.beginPath(); ctx.ellipse(0, 0, 2.9, 3.9, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-3.2, -3.4, 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3.2, -3.4, 1.05, 0, Math.PI * 2); ctx.fill();
    // 鼻子与嘴
    ctx.fillStyle = '#232b2b'; ctx.beginPath(); ctx.ellipse(0, 1.1, 2.15, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#232b2b'; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 2.4); ctx.quadraticCurveTo(-1.6, 4, -2.8, 2.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 2.4); ctx.quadraticCurveTo(1.6, 4, 2.8, 2.8); ctx.stroke();
    ctx.restore();
  }
  function bamboo(x, y, n, s) {
    ctx.save(); ctx.translate(x, y);
    for (let i = 0; i < n; i++) {
      const bx = (rng() - 0.5) * 14 * s, bh = (16 + rng() * 12) * s, bend = (rng() - 0.5) * 7 * s;
      ctx.strokeStyle = i % 2 ? '#7fa56f' : '#6b9462'; ctx.lineWidth = 1.8 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, 6 * s); ctx.quadraticCurveTo(bx + bend * 0.3, 6 * s - bh * 0.6, bx + bend, 6 * s - bh); ctx.stroke();
      ctx.fillStyle = 'rgba(116,158,102,0.9)';
      for (let k = 0; k < 3; k++) {
        const t = 0.45 + k * 0.2;
        const lx = bx + bend * t * t + (k % 2 ? 3 : -3) * s, ly = 6 * s - bh * t;
        ctx.save(); ctx.translate(lx, ly); ctx.rotate((k % 2 ? 1 : -1) * 0.7);
        ctx.beginPath(); ctx.ellipse(0, 0, 4.4 * s, 1.55 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawTinyBoat(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(30,50,55,0.16)'; ctx.beginPath(); ctx.ellipse(2, 3, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color || '#fbf6e9';
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, 5.6, 8, 0); ctx.quadraticCurveTo(0, 2.2, -8, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBoat(x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(20,50,60,0.18)'; ctx.beginPath(); ctx.ellipse(2, 3.5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color || '#fbf6e9';
    ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(0, 7.5, 12, 0); ctx.quadraticCurveTo(0, 2.6, -12, 0); ctx.fill();
    ctx.fillStyle = '#d8a34b'; ctx.fillRect(-4, -2.5, 7, 3);
    ctx.restore();
  }
  function drawSunSmall(x, y, r, color) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#f0e3c8'; ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = color || '#c9973c'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * Math.PI / 6); ctx.beginPath(); ctx.moveTo(r * 0.48, 0); ctx.lineTo(r * 0.9, 0); ctx.stroke(); ctx.restore(); }
    ctx.fillStyle = color || '#c9973c'; ctx.beginPath(); ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  function drawRail(pts) {
    strokeSmooth(ctx, pts, '#d4cabb', 4.6);
    strokeSmooth(ctx, pts, '#969188', 3);
    strokeSmooth(ctx, pts, '#f0e9dc', 1.1, { dash: [2, 4] });
  }
  function drawHall(x, y, w, h, rot, roof, side, rng2) {
    ctx.save();
    ctx.fillStyle = 'rgba(40,45,40,0.14)';
    ctx.beginPath(); ctx.ellipse(x + 3, y + 5, w * 0.56, h * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawRoofBuilding(ctx, x, y, w, h, rot || 0, [roof], rng2 || rng, { side: side || '#a9b2b4' });
  }

  // 1. 天府广场 · 太阳神鸟
  sunBird(760, 435, 21);

  // 青羊院落单独绘制，近景直取高清素材。构造时登记屋顶，供天气和夜景使用。
  const laneRand=mulberry32(4833);
  for(const path of [
    [[612,403],[626,405],[687,405],[703,404],[728,424],[740,432]],
    [[620,390],[682,391],[692,385]],
    [[615,427],[619,413],[624,391],[633,378],[649,365]],
    [[622,421],[686,421],[699,417],[715,415]],
    [[651,432],[653,421],[654,405]],
    [[684,434],[685,422],[704,395]]
  ]){
    strokeSmooth(ctx,path,'#c2baa7',3.7);
    strokeSmooth(ctx,path,'#fcf3df',2.65);
  }
  for(const [x,y] of [[618,396],[616,402],[622,385],[638,376],[648,375],[675,375],[693,399],[699,404],[701,409],[701,414],[617,416],[623,425],[630,425],[637,425],[647,425],[664,426],[675,427],[690,427],[699,422],[707,428]]){
    drawTree(ctx,x,y,1.8+laneRand()*1.75,TREE_PALETTES.jade,laneRand);
  }
  for(const [x,y,w] of [[622,411,7],[643,425,7],[660,425,6],[672,425,10],[696,412,6],[690,391,8],[632,375,8]]){
    drawRoofBuilding(ctx,x,y,w,4,.05,['#869397','#996c52','#5f787c'],laneRand,{side:'#b79f79'});
  }
  drawQingyang(ctx);
  for(const [x,y,w,h] of qyRoofs){
    registerRoof(ctx,x,y,w,h);
    if(w>h)for(let dx=-w*.4;dx<w*.4;dx+=2.15)cdLights[0].rect(x+dx,y+h*.54,.78,.44);
  }
  // 人民公园。步道在道路南侧围合，茶社、亲水平台沿湖东侧展开。
  ctx.save();
  const parkRng=mulberry32(44168);
  ctx.fillStyle='#a9c48b';ctx.beginPath();ctx.roundRect(667,440,42,26,8);ctx.fill();
  ctx.beginPath();ctx.ellipse(687,453,17,10,.02,0,Math.PI*2);
  ctx.strokeStyle='#f9eccb';ctx.lineWidth=1.55;ctx.stroke();
  drawLake(ctx,{cx:684,cy:452,rx:10.8,ry:7.3,rng:parkRng,n:15,ripples:4,rim:'transparent',bank:'#b6c696',waterLight:'#98cfbf',water:'#70afa6',waterDeep:'#539b99'});
  for(let i=0;i<28;i++){
    const t=2*Math.PI*(i+parkRng()*.45)/28;
    const x=687+(16+parkRng()*5)*Math.cos(t),y=453+(9+parkRng()*4)*Math.sin(t);
    if(x>696&&y<460)continue;
    drawTree(ctx,x,y,1.7+parkRng()*1.4,TREE_PALETTES.jade,parkRng);
  }
  ctx.fillStyle='#c69c68';ctx.fillRect(692,449,7,6);
  strokeSmooth(ctx,[[698,451],[705,450],[711,442]],'#ffecd1',1.7);
  ctx.save();ctx.translate(700,449);ctx.scale(.32,.32);
  drawTempleHall(ctx,0,0,25,14,-.1,{roof:'#627b77',roofDark:'#495e60',wall:'#fff5dc',trim:'#ab5839'},parkRng);ctx.restore();
  drawTinyBoat(682,454,.43,'#f6c776');
  ctx.restore();

  // 4. 文殊院
  ctx.save();
  ctx.fillStyle = 'rgba(40,40,30,0.12)'; ctx.beginPath(); ctx.roundRect(700, 323, 48, 37, 6); ctx.fill();
  ctx.fillStyle = '#c7a785'; ctx.beginPath(); ctx.roundRect(698, 321, 48, 37, 6); ctx.fill();
  ctx.fillStyle = '#f1e6d3'; ctx.beginPath(); ctx.roundRect(703, 326, 38, 27, 3); ctx.fill();
  ctx.restore();
  drawTempleHall(ctx, 721, 339, 33, 15, -0.03, { roof: '#c2934e', roofDark: '#a1763b', wall: '#f5ead8', trim: '#e0b95f' }, rng);
  drawTempleHall(ctx, 711, 354, 13, 9, 0.05, { roof: '#b68849', roofDark: '#946c39', wall: '#f5ead8' }, rng);
  drawTempleHall(ctx, 732, 354, 13, 9, -0.03, { roof: '#b68849', roofDark: '#946c39', wall: '#f5ead8' }, rng);
  drawPagoda(ctx, 706, 327, 0.55, { roof: '#b27e3f', roof2: '#8e622f', trim: '#e6c469' });
  [[697, 345], [747, 328], [743, 336]].forEach(t => drawTree(ctx, t[0], t[1], 4.6, TREE_PALETTES.jade, rng));

  // 5. 青羊宫
  ctx.save();
  ctx.fillStyle = 'rgba(40,40,30,0.11)'; ctx.beginPath(); ctx.roundRect(563, 457, 45, 31, 6); ctx.fill();
  ctx.fillStyle = '#d8cbb5'; ctx.beginPath(); ctx.roundRect(561, 455, 45, 31, 6); ctx.fill();
  ctx.fillStyle = '#f2e8d6'; ctx.beginPath(); ctx.roundRect(566, 460, 35, 21, 3); ctx.fill();
  ctx.restore();
  drawTempleHall(ctx, 583, 470, 28, 13, 0.08, { roof: '#6f9085', roofDark: '#58786e', wall: '#f3ead9', trim: '#d4aa5a' }, rng);
  drawPagoda(ctx, 573, 486, 0.42, { roof: '#6f9085', roof2: '#54746b', trim: '#d4aa5a' });
  [[606, 466], [552, 458], [601, 496]].forEach(t => drawTree(ctx, t[0], t[1], 4.4, TREE_PALETTES.jade, rng));

  // 6. 锦里 / 武侯祠
  ctx.save();
  ctx.fillStyle = 'rgba(50,35,25,0.16)'; ctx.beginPath(); ctx.roundRect(580, 552, 58, 56, 9); ctx.fill();
  ctx.fillStyle = '#b35242'; ctx.beginPath(); ctx.roundRect(578, 549, 58, 56, 9); ctx.fill();
  ctx.fillStyle = '#f1e4cf'; ctx.beginPath(); ctx.roundRect(583.5, 554.5, 47, 45, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,45,0.35)'; ctx.lineWidth = 1.2; ctx.strokeRect(583.5, 554.5, 47, 45);
  ctx.restore();
  drawTempleHall(ctx, 596, 563, 28, 12, 0.02, { roof: '#5f857d', roofDark: '#496b64', wall: '#f5ebd9', trim: '#d6ae5d' }, rng);
  drawTempleHall(ctx, 596, 585, 26, 12, 0.02, { roof: '#5f857d', roofDark: '#496b64', wall: '#f5ebd9', trim: '#d6ae5d' }, rng);
  drawTempleHall(ctx, 615, 585, 11, 19, 0, { roof: '#587d75', roofDark: '#43635c', wall: '#f5ebd9' }, rng);
  drawTempleHall(ctx, 618, 558, 11, 17, 0, { roof: '#587d75', roofDark: '#43635c', wall: '#f5ebd9' }, rng);
  ctx.save(); // 红墙照壁
  strokeSmooth(ctx, [[575, 603], [600, 608], [626, 603]], '#b35242', 4.4);
  strokeSmooth(ctx, [[575, 603], [600, 608], [626, 603]], '#e1b25a', 1.1);
  ctx.restore();
  drawLake(ctx, { cx: 644, cy: 589, rx: 8, ry: 6, rng, n: 10, ripples: 2, rim: 'rgba(190,212,180,0.55)' });

  // 7. 金沙遗址
  drawSunSmall(500, 477, 8.5);
  drawRoofBuilding(ctx, 477, 498, 24, 11, -0.08, ['#e2cdac'], rng, { side: '#bca789' });

  // 8. 春熙路 · 太古里 · 爬墙熊猫
  ctx.save();
  strokeSmooth(ctx, [[815, 427], [835, 437], [850, 447]], 'rgba(250,242,226,0.9)', 4.2);
  strokeSmooth(ctx, [[840, 412], [824, 440], [812, 453]], 'rgba(250,242,226,0.9)', 3.6);
  ctx.restore();
  drawRoofBuilding(ctx, 800, 444, 22, 10, 0.04, ['#d7b596'], rng, { side: '#b39478' });
  drawRoofBuilding(ctx, 807, 456, 16, 8, 0.04, ['#cfae90'], rng, { side: '#aa8a6f' });
  drawOblique(ctx, 849, 416, 20, 16, 32, GLASS_PALETTES.slate, { rng });
  // 商场露台与退台玻璃幕墙
  ctx.save();
  ctx.translate(854,395);ctx.transform(1,-.13,0,1,0,0);
  ctx.fillStyle='#37536a';ctx.fillRect(-15,-9,30,21);
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    ctx.fillStyle=['#a3cdda','#7599a9','#c6dce0'][(i+2*j)%3];ctx.fillRect(-14+i*3.2,-8+j*5,2.6,4);
  }
  ctx.fillStyle='#f2e6c9';ctx.fillRect(-17,-14,34,7);
  ctx.fillStyle='#8baf7c';ctx.fillRect(-15,-13,30,4);ctx.restore();
  pandaIcon(856, 391, .84);
  // 街角咖啡伞
  [[792, 432], [812, 430], [836, 414]].forEach((u, i) => {
    ctx.fillStyle = ['#e9ae45', '#e4573d', '#2a9d8f'][i];
    ctx.beginPath(); ctx.arc(u[0], u[1], 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(40,40,30,0.15)'; ctx.beginPath(); ctx.arc(u[0] + 1.2, u[1] + 1.4, 2.8, 0, Math.PI * 2); ctx.fill();
  });

  // 9. 建设路夜市
  [[888, 350, '#e4573d'], [899, 345, '#e9ae45'], [911, 354, '#2a9d8f'], [922, 346, '#e4573d'], [894, 375, '#e9ae45'], [908, 378, '#8b63c7']].forEach((u, i) => {
    ctx.save(); ctx.translate(u[0], u[1]);
    ctx.fillStyle = 'rgba(40,35,30,0.14)'; ctx.beginPath(); ctx.ellipse(1.6, 2.2, 4.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = u[2]; ctx.beginPath(); ctx.arc(0, 0, 3.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(-1.1, -1.2, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });

  // 10. 东郊记忆 · 红砖厂房与烟囱
  drawRoofBuilding(ctx, 977, 403, 23, 12, 0.06, ['#c37b61'], rng, { side: '#98594a' });
  drawRoofBuilding(ctx, 979, 421, 25, 13, 0.04, ['#cf8a6d'], rng, { side: '#a26353' });
  drawRoofBuilding(ctx, 975, 440, 22, 12, 0.03, ['#bd745c'], rng, { side: '#925547' });
  ctx.save();
  [[986, 398, '#d7c4b0'], [986, 416, '#d7c4b0'], [982, 434, '#d7c4b0']].forEach((u, i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(u[0] - 6, u[1] - 1, 18, 2.2);
  });
  ctx.restore();
  [[996, 397, 5.4], [1003, 432, 4.6], [993, 446, 4]].forEach(c => {
    ctx.fillStyle = 'rgba(40,40,35,0.16)'; ctx.beginPath(); ctx.arc(c[0] + 3, c[1] + 4, c[2], 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9c7b3'; ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9b5e4e'; ctx.beginPath(); ctx.arc(c[0], c[1], c[2] * 0.52, 0, Math.PI * 2); ctx.fill();
  });
  drawTempleHall(ctx, 957, 431, 14, 8, 0.05, { roof: '#b86e58', roofDark: '#985646', wall: '#f1e4d0', trim: '#dcb470' }, rng);

  // 11. 铁路枢纽：火车北站 / 成都东客站 / 成都西站 / 火车南站 / 犀浦
  [[722, 24, 722, 308], [728, 24, 728, 308], [734, 24, 734, 308], [740, 24, 740, 308]].forEach(l => drawRail([[l[0], l[1]], [l[2], l[3]]]));
  drawHall(736, 319, 52, 16, 0, '#cbd8dd', '#9fb0b6');
  ctx.save(); strokeSmooth(ctx, [[714, 317], [736, 311], [758, 317]], 'rgba(255,255,255,0.65)', 2); ctx.restore();

  [[1024, 446], [1024, 451], [1024, 456], [1024, 461]].forEach((l, i) => drawRail([[l[0] - 12, l[1] - 2], [1150, 446 + i * 4], [1320, 462 + i * 6], [1600, 488 + i * 7]]));
  drawHall(1022, 453, 54, 16, 0.02, '#c6d5dc', '#9bafb8');
  ctx.save(); strokeSmooth(ctx, [[996, 451], [1022, 444], [1048, 451]], 'rgba(255,255,255,0.65)', 2); ctx.restore();

  // 东站雨棚、采光带与进站大厅
  ctx.save();ctx.translate(1022,452);ctx.rotate(.02);
  ctx.fillStyle='#446476';ctx.fillRect(-29,3,58,7);
  for(let i=-27;i<29;i+=4){ctx.fillStyle='#a3c8cc';ctx.fillRect(i,4,3,5)}
  for(let i=-3;i<=3;i++){
    const x=i*8.4,h=1+Math.abs(i)*.85;
    ctx.fillStyle='#667e86';ctx.fillRect(x-4,-9-h,8,14+h);
    ctx.fillStyle='#e6ece9';ctx.fillRect(x-4,-10-h,7,13+h);
    ctx.fillStyle='#95b8c5';ctx.fillRect(x-2,-9-h,3,11+h);
    ctx.fillStyle='#fffcef';ctx.fillRect(x-4,-10-h,1,14+h);
  }
  ctx.fillStyle='#294b58';ctx.fillRect(-15,1,30,7);
  ctx.font='bold 5px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff3d0';ctx.fillText('成 都 东',0,6.3);ctx.restore();

  [[398, 446], [398, 451], [398, 456]].forEach((l, i) => drawRail([[l[0], l[1]], [250, 450 + i * 4], [110, 456 + i * 5], [0, 470 + i * 6]]));
  drawHall(414, 455, 38, 13, 0, '#d2dde0', '#a5b3b8');
  drawRail([[342, 366], [370, 400], [396, 436], [412, 452]]);
  drawHall(342, 366, 24, 9, 0.3, '#d6d2c8', '#b0a99b');
  drawRail([[330, 350], [320, 300], [304, 258]]);

  drawRail([[700, 705], [760, 703], [830, 708], [930, 722]]);
  drawRail([[706, 710], [760, 708], [830, 713], [930, 727]]);
  drawHall(772, 698, 38, 11, 0.02, '#d0d9db', '#a5b0b2');

  // 12. 省体育馆
  drawStadium(ctx, 667, 537, 16, 11, -0.18);

  // 13. 熊猫基地
  bamboo(852, 254, 5, 0.9); bamboo(890, 276, 4, 0.85); bamboo(872, 247, 3, 0.75); bamboo(843, 271, 3, 0.7);
  pandaIcon(884, 262, 1.2);
  ctx.save();
  ctx.strokeStyle = 'rgba(214,196,160,0.85)'; ctx.lineWidth = 2.6; ctx.setLineDash([3, 4]);
  sPath(ctx, [[845, 277], [856, 268], [868, 272], [877, 266]]); ctx.stroke();
  ctx.restore();

  // 14. 川大望江校区
  drawRoofBuilding(ctx, 808, 558, 23, 12, 0.04, ['#c9896e'], rng, { side: '#a26b55' });
  drawRoofBuilding(ctx, 814, 570, 17, 9, 0.04, ['#d6b493'], rng, { side: '#ae9075' });
  drawRoofBuilding(ctx, 785, 562, 14, 10, -0.05, ['#c9896e'], rng, { side: '#a26b55' });
  ctx.save(); ctx.fillStyle = 'rgba(247,242,228,0.8)'; ctx.fillRect(795, 564, 4, 12); ctx.fillStyle = '#7fa57d'; ctx.beginPath(); ctx.ellipse(800, 575, 9, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // 15. 三圣乡 · 花田与温室
  [[1100, 531, 16, 7, 0.08, 'rgba(255,255,255,0.55)'], [1118, 538, 18, 8, 0.12, 'rgba(255,255,255,0.5)'], [1133, 528, 14, 7, -0.1, 'rgba(255,255,255,0.55)']].forEach(g => {
    ctx.save(); ctx.translate(g[0], g[1]); ctx.rotate(g[4]);
    ctx.fillStyle = 'rgba(40,50,40,0.12)'; ctx.beginPath(); ctx.roundRect(-g[2] / 2 + 2, -g[3] / 2 + 2.5, g[2], g[3], 3.5); ctx.fill();
    ctx.fillStyle = g[5]; ctx.beginPath(); ctx.roundRect(-g[2] / 2, -g[3] / 2, g[2], g[3], 3.5); ctx.fill();
    ctx.strokeStyle = 'rgba(100,135,125,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-g[2] / 2 + 1, 0); ctx.lineTo(g[2] / 2 - 1, 0); ctx.stroke();
    ctx.restore();
  });
  [[1084, 540, '#f0b6c0'], [1097, 548, '#f2d276'], [1111, 550, '#cbb6e6'], [1126, 552, '#f0b6c0'], [1140, 543, '#f2d276'], [1090, 530, '#cbb6e6']].forEach(f => drawField(ctx, f[0], f[1], 11, 5, 0.1, f[2], 2, rng));

  // 16. 温江花田
  [[126, 636, '#f0b6c0'], [138, 646, '#f2d276'], [150, 632, '#cbb6e6'], [128, 652, '#f2d276'], [152, 650, '#f0b6c0'], [160, 640, '#cbb6e6']]
    .forEach(f => drawField(ctx, f[0], f[1], 12, 6, -0.08, f[2], 2, rng));
  drawLake(ctx, { cx: 118, cy: 620, rx: 7, ry: 4, rng, n: 10, ripples: 1, rim: 'rgba(190,212,180,0.4)' });

  // 17. 郫都校园 / 新都宝光寺 / 龙泉驿汽车城
  drawRoofBuilding(ctx, 291, 270, 24, 13, 0.12, ['#c8a37d'], rng, { side: '#a08362' });
  drawRoofBuilding(ctx, 311, 278, 16, 10, 0.12, ['#d9c0a0'], rng, { side: '#b39d81' });
  drawPagoda(ctx, 694, 167, 0.6, { roof: '#b25a43', roof2: '#8f4335', trim: '#e2bd6d' });
  drawTempleHall(ctx, 711, 173, 20, 9, 0.02, { roof: '#bd8c4c', roofDark: '#9a6f3a', wall: '#f3e9d6', trim: '#e0b95f' }, rng);
  drawRoofBuilding(ctx, 1297, 602, 30, 17, 0.08, ['#dbe3e5'], rng, { side: '#b2c0c4' });
  drawRoofBuilding(ctx, 1330, 597, 24, 15, 0.08, ['#cbd8dd'], rng, { side: '#a5b6bc' });
  ctx.save(); // 厂房锯齿与蓝色檐带
  ctx.strokeStyle = 'rgba(47,114,184,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(1283, 601); ctx.lineTo(1311, 603); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1318, 597); ctx.lineTo(1342, 598); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(1287 + i * 6, 595); ctx.lineTo(1290 + i * 6, 608); ctx.stroke(); }
  ctx.restore();
  // 停车场与小车
  ctx.save();
  ctx.fillStyle = '#dcd9cf'; ctx.beginPath(); ctx.roundRect(1290, 618, 56, 18, 4); ctx.fill();
  for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
    ctx.fillStyle = ['#e8e4db', '#c7d1d6', '#d9a18b', '#aebfc4'][Math.floor(rng() * 4)];
    ctx.fillRect(1294 + c * 5.8, 621 + r * 7, 3.8, 4.6);
  }
  ctx.restore();
  // 龙泉山脚桃林
  [[1368, 540], [1382, 572], [1398, 520], [1408, 592], [1354, 598], [1378, 612], [1420, 548]].forEach(t => drawTree(ctx, t[0], t[1], 5.4 + rng() * 2, TREE_PALETTES.pink, rng));

  // 18. 双流国际机场
  ctx.save();
  ctx.fillStyle = 'rgba(40,45,35,0.10)'; ctx.beginPath(); ctx.roundRect(238, 738, 272, 88, 16); ctx.fill();
  ctx.fillStyle = '#dfe2d7'; ctx.beginPath(); ctx.roundRect(236, 734, 272, 88, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(120,130,120,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  // 滑行道
  ctx.strokeStyle = '#d3d2c8'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(258, 766); ctx.lineTo(300, 790); ctx.lineTo(360, 775); ctx.lineTo(420, 796); ctx.lineTo(468, 780); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(470, 752); ctx.lineTo(470, 800); ctx.stroke();
  // 跑道
  function runway(x1, y1, x2, y2) {
    ctx.save();
    ctx.strokeStyle = '#c4c4b9'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.3; ctx.setLineDash([9, 8]);
    ctx.beginPath(); ctx.moveTo(x1 + 10, y1 + 1); ctx.lineTo(x2 - 10, y2 - 1); ctx.stroke();
    ctx.setLineDash([]);
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.translate(x1, y1); ctx.rotate(ang);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    [-3.4, 0, 3.4].forEach(o => ctx.fillRect(3, -4.5 + o + 3.5, 9, 1.6));
    ctx.restore();
  }
  runway(256, 762, 456, 746);
  runway(264, 789, 462, 773);
  // 航站楼与塔台
  drawRoofBuilding(ctx, 484, 790, 20, 36, 0.02, ['#c7d8dd'], rng, { side: '#9db2ba' });
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(478, 776); ctx.quadraticCurveTo(484, 789, 478, 804); ctx.stroke(); ctx.restore();
  ctx.fillStyle = 'rgba(40,45,40,0.15)'; ctx.beginPath(); ctx.arc(493, 754, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8d2c4'; ctx.beginPath(); ctx.arc(491, 751, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7fa4b0'; ctx.beginPath(); ctx.arc(491, 751, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawPlane(ctx, 362, 754, 0.62, -Math.PI / 2 - 0.08, '#fefdf8');
  drawPlane(ctx, 446, 786, 0.52, 0.55, '#fefdf8');
  drawTinyLabel(ctx, '双流国际机场', 350, 826, { color: 'rgba(55,75,72,0.7)', font: '600 11px "PingFang SC",sans-serif' });

  // 19. 城南 CBD 地标
  southDistrict(ctx);
  // 金融城，天府大道东侧的双塔与步行广场。建筑由 art/tianfu.py 离线生成。
  ctx.save();
  ctx.translate(850,751);
  ctx.rotate(-.065);
  ctx.fillStyle='#eee4ce';ctx.beginPath();ctx.roundRect(-21,-15,43,29,4);ctx.fill();
  for(let i=0;i<5;i++){
    ctx.fillStyle=i%2?'#dad3bd':'#f5efdf';ctx.fillRect(-19+i*8,0,5,13);
  }
  ctx.fillStyle='#7dbdb9';ctx.beginPath();ctx.ellipse(1,8,10,3,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#f5faf2';ctx.stroke();
  for(const x of [-18,17])for(let y=1;y<14;y+=5)drawTree(ctx,x,y,2.7,TREE_PALETTES.jade,mulberry32(lotSeed(x,y)));
  ctx.fillStyle='#24425444';ctx.beginPath();ctx.moveTo(-15,0);ctx.lineTo(17,3);ctx.lineTo(32,-9);ctx.lineTo(3,-13);ctx.fill();
  const image=document.getElementById('tianfu');
  ctx.imageSmoothingQuality="high";
  if(image?.naturalWidth)ctx.drawImage(image,-26,-46.8,52,52);
  else for(const x of [-12,12])blockHouse(ctx,x,0,16,12,65,'glass',783);
  ctx.restore();
  // 环球中心，层叠的弧面屋顶与下凹的玻璃立面
  ctx.save();ctx.translate(901,815);ctx.rotate(-.09);ctx.scale(.87,.75);
  ctx.fillStyle='#314d544d';ctx.fillRect(-25,-8,60,24);
  ctx.fillStyle='#467d8e';ctx.fillRect(-28,-12,56,24);
  for(let i=-27;i<28;i+=2){ctx.fillStyle='#c1ded8';ctx.fillRect(i,0,.7,12)}
  for(let i=0;i<20;i++){
    const y=4-i;
    ctx.beginPath();ctx.moveTo(-29,y);ctx.bezierCurveTo(-14,y-14,12,y-14,29,y);
    ctx.strokeStyle=i===0?'#faf8e8':i%5===0?'#6e9dad':i%2?'#e5f0e8':'#bdced0';
    ctx.lineWidth=i===0?3:1.4;ctx.stroke();
  }
  ctx.fillStyle='#d1e7df';ctx.fillRect(-8,7,16,6);
  ctx.fillStyle='#34667b';ctx.fillRect(-5,8,10,5);
  ctx.restore();
  // 世纪城会展
  drawHall(797, 877, 30, 14, 0.04, '#e3b6a3', '#c0907f');
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(784, 875); ctx.quadraticCurveTo(797, 867, 810, 876); ctx.stroke(); ctx.restore();
  drawHall(784, 864, 12, 9, 0.04, '#d9c7b9', '#b6a496');
  // 天府三街 · 五街 科技园
  drawRoofBuilding(ctx, 870, 886, 20, 11, 0.1, ['#a9cfc3'], rng, { side: '#86aca1' });
  drawRoofBuilding(ctx, 876, 904, 16, 10, 0.1, ['#c7dcd5'], rng, { side: '#9db9b2' });
  drawRoofBuilding(ctx, 862, 925, 18, 10, 0.15, ['#b7d3c8'], rng, { side: '#8eafa4' });
  drawRoofBuilding(ctx, 834, 882, 14, 9, 0.12, ['#d6e2dc'], rng, { side: '#a9bab5' });
  // 西博城
  drawOblique(ctx, 962, 982, 50, 17, 12, GLASS_PALETTES.slate, { rng });
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.8;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(962 + i * 9 - 3, 983); ctx.quadraticCurveTo(962 + i * 9 - 3, 975, 962 + i * 9 - 1, 971); ctx.stroke();
  }
  ctx.restore();
  // 兴隆湖 · 科学城
  drawOblique(ctx, 1074, 922, 16, 12, 24, GLASS_PALETTES.teal, { rng });
  drawRoofBuilding(ctx, 1088, 944, 20, 11, -0.08, ['#b8d6ce'], rng, { side: '#90b2a9' });
  drawRoofBuilding(ctx, 1060, 972, 22, 10, -0.03, ['#c9ddd7'], rng, { side: '#a0b8b2' });
  drawRoofBuilding(ctx, 1044, 930, 14, 9, 0.1, ['#d7e4dd'], rng, { side: '#aabdb7' });
  drawBoat(1008, 915, 0.85, '#f8f3e6');
  drawBoat(1030, 902, 0.7, '#e9ab5e');
  // 湖西小型总部
  drawRoofBuilding(ctx, 984, 936, 16, 9, 0.02, ['#c0d8d1'], rng, { side: '#98b3ac' });

  // 20. 河上桥梁细节（在河岸与主干道交叉处加护栏阴影短线）
  ctx.save();
  ctx.strokeStyle = 'rgba(95,90,80,0.4)'; ctx.lineWidth = 1.2;
  [[760, 582, 46], [760, 475, 44], [900, 444, 52], [886, 492, 46], [744, 570, 44]].forEach(b => {
    ctx.beginPath(); ctx.moveTo(b[0] - b[2] / 2, b[1] - 1.5); ctx.lineTo(b[0] + b[2] / 2, b[1] - 1.5);
    ctx.moveTo(b[0] - b[2] / 2, b[1] + 1.5); ctx.lineTo(b[0] + b[2] / 2, b[1] + 1.5); ctx.stroke();
  });
  ctx.restore();

  // 河面小船
  drawBoat(868, 428, 0.8, '#fbf5e6');
  drawBoat(856, 552, 0.75, '#e9ab5e');
  drawBoat(756, 800, 0.85, '#fbf5e6');
  drawBoat(520, 516, 0.72, '#f0c76d');

  /* ------------------------- 新片区地标（52 站扩展） ------------------------- */
  // 合江亭与九眼桥廊桥
  drawTempleHall(ctx, 780, 597, 11, 8, -0.18, { roof: '#b5523f', roofDark: '#944334', wall: '#f6ecda', trim: '#e2b95f' }, rng);
  ctx.save();
  strokeSmooth(ctx, [[778, 616], [800, 611], [823, 617], [842, 611]], '#d2c5b0', 8.5);
  strokeSmooth(ctx, [[778, 616], [800, 611], [823, 617], [842, 611]], '#f7efe0', 5.2);
  strokeSmooth(ctx, [[778, 616], [800, 611], [823, 617], [842, 611]], 'rgba(150,105,90,0.55)', 1.2, { dash: [4, 4] });
  ctx.restore();
  [[846, 626], [836, 632], [862, 632]].forEach(t => drawTree(ctx, t[0], t[1], 4, TREE_PALETTES.spring, rng));

  // 杜甫草堂：茅屋、竹林、小池
  drawTempleHall(ctx, 557, 553, 20, 10, -0.05, { roof: '#c7b08a', roofDark: '#a78f6c', wall: '#f4ecdc', trim: '#9d8a68' }, rng);
  drawRoofBuilding(ctx, 548, 566, 12, 8, 0.05, ['#b9a582'], rng, { side: '#9b8968' });
  drawLake(ctx, { cx: 523, cy: 566, rx: 8, ry: 5, rng, n: 10, ripples: 1, rim: 'rgba(190,212,180,0.5)' });
  bamboo(568, 560, 4, 0.75); bamboo(540, 547, 3, 0.7);
  [[574, 546], [517, 552], [548, 578]].forEach(t => drawTree(ctx, t[0], t[1], 4.2, TREE_PALETTES.jade, rng));

  // 锦城湖
  drawBoat(950, 753, 0.62, '#fbf6e9');
  // 东安湖体育公园
  drawStadium(ctx, 1278, 678, 14, 9, 0.14);
  ctx.save();
  ctx.strokeStyle = 'rgba(240,191,100,0.85)'; ctx.lineWidth = 1.6; ctx.setLineDash([3, 4]);
  sPath(ctx, [[1286, 668], [1294, 670], [1300, 678]]); ctx.stroke(); ctx.restore();
  // 麓湖：水上剧场、展馆与湖岸别墅
  drawRoofBuilding(ctx, 1194, 882, 18, 10, -0.2, ['#f0ede5'], rng, { side: '#c9c4b8' });
  drawOblique(ctx, 1198, 920, 12, 9, 13, GLASS_PALETTES.teal, { rng });
  [[1150, 924, '#e8d5bf'], [1194, 934, '#dfc3ad'], [1138, 934, '#ead9c5']].forEach(v => {
    drawRoofBuilding(ctx, v[0], v[1], 14, 9, 0.06, [v[2]], rng, { side: '#b9a893' });
    ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(v[0] + 10, v[1] + 7, 5.4, 3.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#93cdd5'; ctx.beginPath(); ctx.ellipse(v[0] + 10, v[1] + 7, 4.2, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  // 龙潭寺
  drawTempleHall(ctx, 1011, 344, 22, 11, -0.04, { roof: '#b88848', roofDark: '#966c38', wall: '#f4ead8', trim: '#e0b95f' }, rng);
  drawPagoda(ctx, 1000, 336, 0.5, { roof: '#b25a43', roof2: '#8f4335', trim: '#e2bd6d' });
  [[1024, 353], [995, 354], [1018, 327]].forEach(t => drawTree(ctx, t[0], t[1], 4.2, TREE_PALETTES.jade, rng));
  // 琉璃场窑址文创园
  drawRoofBuilding(ctx, 891, 699, 16, 9, 0.05, ['#c37b61'], rng, { side: '#98594a' });
  drawRoofBuilding(ctx, 878, 708, 12, 8, 0.05, ['#cf8a6d'], rng, { side: '#a26353' });
  ctx.fillStyle = 'rgba(40,40,35,0.15)'; ctx.beginPath(); ctx.arc(902, 702, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c7b3'; ctx.beginPath(); ctx.arc(899, 699, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9b5e4e'; ctx.beginPath(); ctx.arc(899, 699, 1.8, 0, Math.PI * 2); ctx.fill();
  // 校园与街区小地标
  drawRoofBuilding(ctx, 826, 189, 20, 10, 0.03, ['#c9896e'], rng, { side: '#a26b55' });
  drawRoofBuilding(ctx, 792, 197, 14, 9, 0.05, ['#d6b493'], rng, { side: '#ae9075' });
  drawRoofBuilding(ctx, 390, 296, 20, 10, 0.08, ['#c9896e'], rng, { side: '#a26b55' });
  drawRoofBuilding(ctx, 408, 289, 14, 9, 0.1, ['#d4b08e'], rng, { side: '#ae8f73' });
  drawRoofBuilding(ctx, 610, 303, 18, 9, 0.02, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 592, 311, 12, 8, 0.02, ['#ddbfa5'], rng, { side: '#b59a83' });
  drawTempleHall(ctx, 374, 696, 11, 7, 0.05, { roof: '#b5523f', roofDark: '#944334', wall: '#f6ecda', trim: '#e2b95f' }, rng);

  /* ------------------------- 东部新区地标（62 站扩展） ------------------------- */
  // 成都大学 · 校园与操场
  drawRoofBuilding(ctx, 1098, 326, 26, 12, 0.04, ['#c9896e'], rng, { side: '#a26b55' });
  drawRoofBuilding(ctx, 1066, 332, 18, 10, -0.03, ['#d6b493'], rng, { side: '#ae9075' });
  ctx.save(); ctx.strokeStyle = 'rgba(200,150,128,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(1082, 346, 13, 6.5, 0.05, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(143,189,131,0.75)'; ctx.beginPath(); ctx.ellipse(1082, 346, 10, 4.2, 0.05, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // 三瓦窑 / 蔡桥 / 中和 / 万安
  drawRoofBuilding(ctx, 808, 662, 22, 11, -0.04, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 824, 674, 14, 9, 0.08, ['#e0c1a8'], rng, { side: '#b99b84' });
  drawRoofBuilding(ctx, 452, 606, 22, 11, 0.03, ['#d9bd98'], rng, { side: '#b59a78' });
  drawRoofBuilding(ctx, 436, 614, 14, 9, -0.06, ['#e6cfb1'], rng, { side: '#c0a587' });
  drawRoofBuilding(ctx, 908, 874, 22, 11, 0.04, ['#b9cfd6'], rng, { side: '#93adb4' });
  drawRoofBuilding(ctx, 890, 880, 16, 10, -0.05, ['#d7e2e3'], rng, { side: '#aebdc0' });
  drawOblique(ctx, 922, 890, 14, 10, 22, GLASS_PALETTES.slate, { rng });
  drawRoofBuilding(ctx, 1012, 806, 22, 11, -0.03, ['#e2c8a8'], rng, { side: '#bca484' });
  drawRoofBuilding(ctx, 1028, 812, 15, 9, 0.06, ['#f0dcc0'], rng, { side: '#c9b294' });

  // 空港新城 · 临空总部、物流仓与塔台
  drawOblique(ctx, 1404, 892, 18, 12, 30, GLASS_PALETTES.teal, { rng });
  drawOblique(ctx, 1376, 898, 14, 10, 22, GLASS_PALETTES.cobalt, { rng });
  drawRoofBuilding(ctx, 1388, 918, 30, 14, 0.04, ['#cbd8db'], rng, { side: '#a2b2b6' });
  ctx.save(); ctx.fillStyle = 'rgba(90,110,120,0.55)'; ctx.fillRect(1374, 920, 28, 2.2); ctx.fillRect(1374, 925, 28, 2.2); ctx.restore();
  drawOblique(ctx, 1516, 944, 14, 10, 18, GLASS_PALETTES.sand, { rng });

  // 三岔湖 · 北岸度假酒店与露营
  drawRoofBuilding(ctx, 1296, 1036, 24, 12, 0.08, ['#f0e4cd'], rng, { side: '#c8b89e' });
  drawRoofBuilding(ctx, 1316, 1044, 16, 9, -0.05, ['#e5d2b4'], rng, { side: '#c0ad90' });
  drawRoofBuilding(ctx, 1392, 1034, 20, 10, -0.08, ['#e9dcc4'], rng, { side: '#c1b299' });
  [[1280, 1020], [1308, 1024], [1408, 1016], [1420, 1046], [1380, 1052]].forEach(t => drawTree(ctx, t[0], t[1], 4.4 + rng() * 1.6, rng() > 0.5 ? TREE_PALETTES.jade : TREE_PALETTES.spring, rng));

  // 简阳 · 东部门户（鳌山下的小城）
  drawRoofBuilding(ctx, 1702, 884, 22, 11, -0.05, ['#d8b792'], rng, { side: '#b39370' });
  drawRoofBuilding(ctx, 1738, 892, 18, 10, 0.04, ['#e4c9a6'], rng, { side: '#bfa481' });
  drawPagoda(ctx, 1752, 880, 0.44, { roof: '#b25a43', roof2: '#8f4335', trim: '#e2bd6d' });
  drawRoofBuilding(ctx, 1728, 910, 26, 13, 0.02, ['#cfdadd'], rng, { side: '#a7b5b8' });

  // 天府国际机场 · 神鸟展翼
  (function drawTianfuAirport(cx, cy) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(-0.14);
    // 用地底板
    ctx.fillStyle = 'rgba(40,45,35,0.12)'; ctx.beginPath(); ctx.roundRect(-120, -52, 248, 112, 20); ctx.fill();
    ctx.fillStyle = '#e2e3d9'; ctx.beginPath(); ctx.roundRect(-122, -56, 248, 112, 20); ctx.fill();
    ctx.strokeStyle = 'rgba(110,125,115,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    // 滑行道与机坪
    ctx.strokeStyle = '#d2d1c7'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [[-112, -32, 112, -32], [-112, 34, 112, 34]].forEach(r => { ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.lineTo(r[2], r[3]); ctx.stroke(); });
    ctx.strokeStyle = '#d7d6cc'; ctx.lineWidth = 4;
    [[-70, -32, -46, -8], [70, -32, 46, -8], [-70, 34, -46, 12], [70, 34, 46, 12]].forEach(r => { ctx.beginPath(); ctx.moveTo(r[0], r[1]); ctx.lineTo(r[2], r[3]); ctx.stroke(); });
    ctx.fillStyle = '#d9d8ce'; ctx.beginPath(); ctx.roundRect(-66, -16, 132, 38, 10); ctx.fill();
    // 两条跑道
    function strip(y) {
      ctx.strokeStyle = '#bfc0b6'; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-110, y); ctx.lineTo(112, y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3; ctx.setLineDash([9, 8]);
      ctx.beginPath(); ctx.moveTo(-98, y); ctx.lineTo(100, y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      [-104, 100].forEach(x0 => { for (let k = -1; k <= 1; k++) ctx.fillRect(x0, y + k * 3.4 - 0.9, 8, 1.7); });
    }
    strip(-32); strip(34);
    // 航站楼：中央大厅 + 四道指廊（神鸟展翼）
    ctx.fillStyle = 'rgba(50,50,40,0.16)'; ctx.beginPath(); ctx.roundRect(-28, -5, 56, 16, 6); ctx.fill();
    ctx.fillStyle = '#ecd9b9'; ctx.beginPath(); ctx.roundRect(-28, -8, 56, 16, 6); ctx.fill();
    ctx.strokeStyle = '#c7ae86'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#f5e8cf';
    [[0.58, 40], [-0.58, 40]].forEach(a => {
      ctx.save(); ctx.rotate(a[0]);
      ctx.beginPath(); ctx.roundRect(-a[1] - 9, -4.6, a[1] * 2 + 18, 9.2, 4.6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8fc4cb';
      for (let k = -3; k <= 3; k++) ctx.fillRect(k * 10 - 2.4, -1.1, 4.8, 2.2);
      ctx.fillStyle = '#f5e8cf';
      ctx.restore();
    });
    // 屋顶脊线
    ctx.strokeStyle = 'rgba(210,170,105,0.9)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(18, 0); ctx.stroke();
    // 塔台
    ctx.fillStyle = '#d7d2c5'; ctx.beginPath(); ctx.roundRect(76, 2, 4, 13, 2); ctx.fill();
    ctx.fillStyle = '#8fb6c2'; ctx.beginPath(); ctx.roundRect(72, -4, 12, 8, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    // 飞机
    drawPlane(ctx, -70, -32, 0.52, Math.PI / 2, '#fefdf8');
    drawPlane(ctx, 44, 34, 0.48, -Math.PI / 2 + 0.2, '#fefdf8');
    drawPlane(ctx, 6, -24, 0.4, Math.PI, '#f0e9dc');
    ctx.restore();
    drawTinyLabel(ctx, '天府国际机场', cx, cy + 78, { color: 'rgba(45,68,64,0.78)', font: '600 11.5px "PingFang SC",sans-serif' });
  })(1600, 1012);

  /* ------------------------- 大成都扩展区地标（自由大城） ------------------------- */
  function spanBridge(x1, y1, x2, y2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(40,45,40,0.22)'; ctx.lineWidth = 10; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x1 + 2, y1 + 3); ctx.lineTo(x2 + 2, y2 + 3); ctx.stroke();
    ctx.strokeStyle = '#d9d0bd'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#f7f1e2'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(120,110,95,0.5)'; ctx.lineWidth = 1.1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }
  // 云顶山：山脊古寺与石城
  drawTempleHall(ctx, 1850, 240, 20, 10, -0.06, { roof: '#b88848', roofDark: '#966c38', wall: '#f4ead8', trim: '#e0b95f' }, rng);
  drawPagoda(ctx, 1876, 232, 0.52, { roof: '#b25a43', roof2: '#8f4335', trim: '#e2bd6d' });
  [[1836, 250], [1892, 244], [1862, 252], [1844, 222]].forEach(t => drawTree(ctx, t[0], t[1], 4.2 + rng() * 1.4, TREE_PALETTES.olive, rng));
  // 淮州新城：总部塔楼、滨江公园与沱江大桥
  drawOblique(ctx, 2026, 300, 16, 11, 40, GLASS_PALETTES.cobalt, { rng });
  drawOblique(ctx, 2048, 308, 14, 10, 30, GLASS_PALETTES.slate, { rng });
  drawOblique(ctx, 2012, 320, 13, 10, 24, GLASS_PALETTES.teal, { rng });
  drawRoofBuilding(ctx, 2056, 328, 24, 12, 0.03, ['#cbd8db'], rng, { side: '#a2b2b6' });
  [[1996, 314], [2020, 330], [2064, 304]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.4, TREE_PALETTES.spring, rng));
  spanBridge(2062, 306, 2116, 314);
  // 沱江湾：东岸住区与新桥
  drawRoofBuilding(ctx, 2222, 292, 22, 11, 0.02, ['#e2c8a8'], rng, { side: '#bca484' });
  drawRoofBuilding(ctx, 2250, 302, 20, 10, -0.03, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 2234, 314, 16, 9, 0.04, ['#f0dcc0'], rng, { side: '#c9b294' });
  [[2202, 292], [2264, 316], [2212, 326]].forEach(t => drawTree(ctx, t[0], t[1], 4.2 + rng() * 1.2, TREE_PALETTES.jade, rng));
  // 简州新城 · 智造园厂房
  drawHall(1918, 652, 34, 16, 0.02, '#d5dfe2', '#a8b8bd');
  drawHall(1954, 666, 28, 14, -0.02, '#cdd9dc', '#9fb1b7');
  drawRoofBuilding(ctx, 1924, 674, 26, 12, 0.02, ['#c7d8dd'], rng, { side: '#9db2ba' });
  ctx.save();
  ctx.strokeStyle = 'rgba(47,114,184,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(1902, 649); ctx.lineTo(1934, 651); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1941, 663); ctx.lineTo(1967, 665); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#dcd9cf'; ctx.beginPath(); ctx.roundRect(1898, 684, 62, 18, 4); ctx.fill();
  for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) {
    ctx.fillStyle = ['#e8e4db', '#c7d1d6', '#d9a18b', '#aebfc4'][Math.floor(rng() * 4)];
    ctx.fillRect(1902 + c * 5.8, 687 + r * 7, 3.8, 4.6);
  }
  ctx.restore();
  [[1904, 642], [1978, 648], [1952, 686]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.6, TREE_PALETTES.olive, rng));
  // 龙马湖：湖畔亭与跑道
  drawTempleHall(ctx, 2114, 674, 12, 7, 0.03, { roof: '#b5523f', roofDark: '#944334', wall: '#f6ecda', trim: '#e2b95f' }, rng);
  [[2022, 666], [2038, 654], [2140, 676], [2130, 690]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.4, TREE_PALETTES.jade, rng));
  // 沱江新城与养马河
  drawOblique(ctx, 2270, 748, 15, 11, 34, GLASS_PALETTES.jade, { rng });
  drawOblique(ctx, 2292, 760, 13, 10, 26, GLASS_PALETTES.sand, { rng });
  drawRoofBuilding(ctx, 2262, 792, 24, 12, 0.04, ['#e4c8a8'], rng, { side: '#bda486' });
  drawRoofBuilding(ctx, 2304, 786, 18, 10, -0.03, ['#d8b796'], rng, { side: '#b39473' });
  drawRoofBuilding(ctx, 2132, 886, 24, 12, -0.02, ['#e2c8a8'], rng, { side: '#bca484' });
  drawRoofBuilding(ctx, 2152, 898, 16, 9, 0.05, ['#f0dcc0'], rng, { side: '#c9b294' });
  spanBridge(2176, 766, 2226, 769);
  [[2242, 800], [2310, 806], [2146, 878], [2120, 902]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.4, TREE_PALETTES.spring, rng));
  // 简阳老城：老街、鳌山与跨江桥
  drawTempleHall(ctx, 2092, 1004, 15, 8, -0.04, { roof: '#b88848', roofDark: '#966c38', wall: '#f4ead8', trim: '#e0b95f' }, rng);
  drawPagoda(ctx, 2104, 996, 0.46, { roof: '#b25a43', roof2: '#8f4335', trim: '#e2bd6d' });
  drawRoofBuilding(ctx, 2004, 1024, 24, 12, 0.03, ['#d8b792'], rng, { side: '#b39370' });
  drawRoofBuilding(ctx, 2036, 1030, 20, 11, -0.02, ['#e4c9a6'], rng, { side: '#bfa481' });
  drawRoofBuilding(ctx, 2064, 1042, 22, 12, 0.04, ['#cfdadd'], rng, { side: '#a7b5b8' });
  drawRoofBuilding(ctx, 2020, 1056, 26, 12, 0.02, ['#e0c3a4'], rng, { side: '#b9a086' });
  spanBridge(2266, 1060, 2314, 1070);
  [[2080, 1018], [2010, 1012], [2052, 1064]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.4, TREE_PALETTES.jade, rng));
  // 东溪
  drawRoofBuilding(ctx, 2204, 1142, 24, 12, 0.02, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 2226, 1156, 18, 10, -0.03, ['#e0c1a8'], rng, { side: '#b99b84' });
  [[2192, 1164], [2238, 1136]].forEach(t => drawTree(ctx, t[0], t[1], 4.2, TREE_PALETTES.spring, rng));

  // 梨花溪：果林与农舍
  drawRoofBuilding(ctx, 162, 1216, 20, 10, 0.04, ['#f0e4cd'], rng, { side: '#c8b89e' });
  drawRoofBuilding(ctx, 130, 1198, 14, 9, -0.05, ['#e5d2b4'], rng, { side: '#c0ad90' });
  [[124, 1218], [178, 1200], [196, 1216], [142, 1232], [112, 1206]].forEach(t => drawTree(ctx, t[0], t[1], 5 + rng() * 2, rng() > 0.35 ? TREE_PALETTES.pink : TREE_PALETTES.spring, rng));
  // 新津：老城、廊桥与岷江
  drawTempleHall(ctx, 320, 1256, 13, 7, 0.03, { roof: '#b5523f', roofDark: '#944334', wall: '#f6ecda', trim: '#e2b95f' }, rng);
  drawRoofBuilding(ctx, 348, 1250, 24, 12, 0.03, ['#e2c8a8'], rng, { side: '#bca484' });
  drawRoofBuilding(ctx, 372, 1262, 18, 10, -0.04, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 336, 1278, 22, 11, 0.02, ['#f0dcc0'], rng, { side: '#c9b294' });
  drawRoofBuilding(ctx, 310, 1226, 18, 10, -0.02, ['#d8e2e4'], rng, { side: '#aebfc2' });
  spanBridge(228, 1248, 286, 1258);
  [[300, 1242], [386, 1272], [322, 1300]].forEach(t => drawTree(ctx, t[0], t[1], 4.2 + rng() * 1.2, TREE_PALETTES.jade, rng));
  // 天府农博园：展馆与温室田块
  drawHall(486, 1196, 30, 15, 0.02, '#e6dcc5', '#c2b49c');
  ctx.save();
  [[448, 1214, 26, 8], [482, 1220, 28, 8], [516, 1214, 24, 8], [464, 1230, 22, 7]].forEach(g => {
    ctx.fillStyle = 'rgba(255,255,255,0.62)'; ctx.beginPath(); ctx.roundRect(g[0] - g[2] / 2, g[1] - g[3] / 2, g[2], g[3], 3.5); ctx.fill();
    ctx.strokeStyle = 'rgba(110,140,125,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(g[0] - g[2] / 2 + 1, g[1]); ctx.lineTo(g[0] + g[2] / 2 - 1, g[1]); ctx.stroke();
  });
  ctx.restore();
  [[430, 1238, '#f2d276'], [452, 1244, '#f0b6c0'], [506, 1240, '#cbb6e6'], [534, 1232, '#f2d276'], [476, 1248, '#f0b6c0']].forEach(f => drawField(ctx, f[0], f[1], 12, 5, 0.05, f[2], 2, rng));
  // 黑龙滩：北岸度假酒店与湖滨栈道
  drawRoofBuilding(ctx, 566, 1318, 26, 12, 0.04, ['#f0e4cd'], rng, { side: '#c8b89e' });
  drawRoofBuilding(ctx, 592, 1326, 18, 10, -0.03, ['#e5d2b4'], rng, { side: '#c0ad90' });
  drawRoofBuilding(ctx, 678, 1320, 24, 12, -0.04, ['#e9dcc4'], rng, { side: '#c1b299' });
  drawRoofBuilding(ctx, 704, 1328, 16, 9, 0.05, ['#f4ead6'], rng, { side: '#cbbda1' });
  ctx.save();
  ctx.strokeStyle = 'rgba(160,132,95,0.7)'; ctx.lineWidth = 2;
  sPath(ctx, [[548, 1336], [590, 1340], [636, 1344], [680, 1340], [722, 1332]]); ctx.stroke();
  ctx.restore();
  [[540, 1310], [610, 1310], [660, 1308], [726, 1318]].forEach(t => drawTree(ctx, t[0], t[1], 4.4 + rng() * 1.6, TREE_PALETTES.spring, rng));
  // 柴桑河湿地：水塘、芦苇与木栈道
  ctx.save();
  [[916, 1172, 16, 7], [952, 1180, 20, 8], [984, 1170, 14, 6], [940, 1196, 12, 5]].forEach(w => {
    ctx.fillStyle = 'rgba(197,219,190,0.8)'; ctx.beginPath(); ctx.ellipse(w[0], w[1], w[2] + 4, w[3] + 3, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9dcdd0'; ctx.beginPath(); ctx.ellipse(w[0], w[1], w[2], w[3], 0.1, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(176,150,112,0.75)'; ctx.lineWidth = 2.2;
  sPath(ctx, [[898, 1190], [932, 1182], [968, 1188], [1000, 1178]]); ctx.stroke();
  ctx.restore();
  [[902, 1176], [974, 1168], [996, 1190], [922, 1202]].forEach(t => drawTree(ctx, t[0], t[1], 3.6 + rng() * 1.2, TREE_PALETTES.jade, rng));
  // 天府文创城：美术馆、艺展中心与雕塑广场
  drawOblique(ctx, 822, 1226, 16, 12, 30, GLASS_PALETTES.plum, { rng });
  drawOblique(ctx, 852, 1232, 16, 12, 24, GLASS_PALETTES.teal, { rng });
  drawHall(842, 1244, 30, 13, 0.0, '#e8ddd0', '#c6b7a5');
  ctx.save();
  ctx.fillStyle = '#f3ecdf'; ctx.beginPath(); ctx.ellipse(886, 1244, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c96f50'; ctx.beginPath(); ctx.arc(886, 1242, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f1dcc6'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
  [[802, 1242], [868, 1218], [900, 1236]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.4, TREE_PALETTES.spring, rng));
  // 视高：南部新城总部与校园
  drawOblique(ctx, 1048, 1322, 16, 11, 38, GLASS_PALETTES.cobalt, { rng });
  drawOblique(ctx, 1072, 1332, 15, 11, 30, GLASS_PALETTES.slate, { rng });
  drawOblique(ctx, 1092, 1320, 13, 10, 22, GLASS_PALETTES.teal, { rng });
  drawRoofBuilding(ctx, 1030, 1348, 24, 12, 0.03, ['#c9896e'], rng, { side: '#a26b55' });
  drawRoofBuilding(ctx, 1062, 1356, 20, 11, -0.03, ['#d6b493'], rng, { side: '#ae9075' });
  ctx.save(); ctx.strokeStyle = 'rgba(200,150,128,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(1078, 1308, 12, 6, 0.04, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(143,189,131,0.75)'; ctx.beginPath(); ctx.ellipse(1078, 1308, 9, 4, 0.04, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // 丹景台 · 城市之眼
  drawOblique(ctx, 1442, 1218, 12, 9, 22, GLASS_PALETTES.sand, { rng });
  ctx.save();
  ctx.strokeStyle = '#d7d1c2'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.ellipse(1466, 1208, 14, 9, -0.12, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8fb6c2'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(1466, 1208, 14, 9, -0.12, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(205,222,198,0.9)'; ctx.beginPath(); ctx.ellipse(1466, 1208, 8, 4.8, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d7d1c2'; ctx.fillRect(1478, 1212, 4, 16);
  ctx.restore();
  [[1432, 1236], [1492, 1230], [1506, 1220], [1448, 1252]].forEach(t => drawTree(ctx, t[0], t[1], 4 + rng() * 1.6, TREE_PALETTES.olive, rng));
  // 空港南：住区、社区公园与树带
  drawRoofBuilding(ctx, 1562, 1258, 24, 12, 0.02, ['#e2c8a8'], rng, { side: '#bca484' });
  drawRoofBuilding(ctx, 1594, 1268, 22, 11, -0.03, ['#d4a089'], rng, { side: '#ad806a' });
  drawRoofBuilding(ctx, 1574, 1280, 18, 10, 0.04, ['#f0dcc0'], rng, { side: '#c9b294' });
  [[1608, 1248], [1550, 1282], [1610, 1288]].forEach(t => drawTree(ctx, t[0], t[1], 4.2 + rng() * 1.4, TREE_PALETTES.spring, rng));

  /* ------------------------- 片区题字 ------------------------- */
  ctx.save();
  drawMapLabel(ctx, '青羊', 'QINGYANG', 575, 365, { font: '700 24px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.26)' });
  drawMapLabel(ctx, '锦江', 'JINJIANG', 835, 388, { font: '700 24px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.25)' });
  drawMapLabel(ctx, '武侯', 'WUHOU', 655, 645, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.24)' });
  drawMapLabel(ctx, '成华', 'CHENGHUA', 905, 318, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.25)' });
  drawMapLabel(ctx, '金牛', 'JINNIU', 590, 296, { font: '700 23px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.24)' });
  drawMapLabel(ctx, '高新', 'HIGH-TECH ZONE', 738, 700, { font: '700 26px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.22)', spacing: 10 });
  drawMapLabel(ctx, '天府新区', 'TIANFU NEW AREA', 1002, 862, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.34)', spacing: 10 });
  drawMapLabel(ctx, '温江', 'WENJIANG', 192, 494, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)' });
  drawMapLabel(ctx, '郫都', 'PIDU', 300, 190, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)' });
  drawMapLabel(ctx, '新都', 'XINDU', 722, 104, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)' });
  drawMapLabel(ctx, '龙泉驿', 'LONGQUAN', 1272, 506, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.33)' });
  drawMapLabel(ctx, '双流', 'SHUANGLIU', 300, 882, { font: '700 25px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.28)' });
  drawMapLabel(ctx, '东部新区', 'EASTERN NEW AREA', 1520, 838, { font: '700 24px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)', spacing: 9 });
  drawMapLabel(ctx, '淮州新城', 'HUAIZHOU', 2060, 118, { font: '700 23px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)', spacing: 8 });
  drawMapLabel(ctx, '简州新城', 'JIANZHOU', 1912, 566, { font: '700 22px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)', spacing: 8 });
  drawMapLabel(ctx, '新津', 'XINJIN', 272, 1182, { font: '700 24px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)' });
  drawMapLabel(ctx, '黑龙滩', 'HEILONGTAN', 620, 1466, { font: '700 22px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)', spacing: 6 });
  drawMapLabel(ctx, '视高', 'SHIGAO', 1156, 1414, { font: '700 22px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)' });
  drawMapLabel(ctx, '空港南', 'AIRPORT SOUTH', 1702, 1338, { font: '700 22px "Songti SC","STSong",serif', color: 'rgba(40,60,55,0.30)', spacing: 6 });

  ctx.restore();

  // 云朵 / 飞鸟小点缀
  ctx.save();
  ctx.strokeStyle = 'rgba(70,95,95,0.32)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  [[600, 70, 5], [622, 60, 4], [644, 72, 4.2], [980, 250, 4], [1002, 242, 3.6], [1400, 690, 4.5], [1422, 682, 3.8]].forEach(b => {
    ctx.beginPath(); ctx.moveTo(b[0] - b[2], b[1]); ctx.quadraticCurveTo(b[0] - b[2] * 0.4, b[1] - b[2] * 0.9, b[0], b[1]);
    ctx.quadraticCurveTo(b[0] + b[2] * 0.4, b[1] - b[2] * 0.9, b[0] + b[2], b[1]); ctx.stroke();
  });
  ctx.restore();
}

// 从主路到人行道逐层铺设，地块坐标与双塔和金融城站共用。
function southDistrict(c){
  const rand=mulberry32(88275);
  c.save();
  function polygon(color,pts){
    c.beginPath();for(const p of pts)c.lineTo(...p);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function stroke(color,width,pts){
    c.beginPath();for(const p of pts)c.lineTo(...p);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  const path=(...pts)=>stroke('#fffae8',1.3,pts);
  function road(pts,w){
    stroke('#c2bfae',w+1.4,pts);stroke('#fcf7eb',w,pts);
    stroke('#dedacf',w*.6,pts);
    if(w>=5){c.setLineDash([3,2]);stroke('#fffdf2',.6,pts);c.setLineDash([])}
    c.snowLayer?.roads.push([pts,w,{}]);
  }
  function trees(x,y,u,v,count,r=1.6){
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      drawTree(c,lerp(x,u,t)+rand()-.5,lerp(y,v,t)+rand()-.5,r*(.8+rand()*.55),
        rand()<.25?TREE_PALETTES.olive:TREE_PALETTES.jade,rand);
    }
  }
  polygon('#dbdfcf',[[775,739],[808,735],[823,753],[845,738],[903,743],[919,766],[935,788],[927,822],[771,830]]);
  polygon('#b9d09e',[[775,739],[786,738],[782,773],[777,790],[781,813],[772,830],[766,822]]);
  path([778,736],[781,762],[773,786],[774,803],[769,829]);
  trees(777,742,769,823,24,2.4);
  trees(783,745,775,801,14);
  // 西侧办公组团、东侧商务街、南侧会展前场
  polygon('#c5d5ba',[[788,740],[802,739],[822,765],[783,768]]);
  polygon('#cdd6c0',[[785,771],[822,770],[805,804],[778,801]]);
  polygon('#ccd7c7',[[834,772],[865,771],[862,795],[846,797]]);
  polygon('#abc797',[[872,767],[912,755],[930,782],[921,790],[875,792]]);
  for(let i=0;i<5;i++)trees(879+i*7,767-i,882+i*7,786-i,6,2.1);
  path([871,772],[886,780],[902,776],[915,764],[930,765]);
  path([885,790],[889,776],[907,766],[909,752]);
  c.fillStyle='#79b4bc';c.beginPath();c.ellipse(901,774,12,4.5,-.5,0,Math.PI*2);c.fill();
  stroke('#f4e7cc',1.8,[[897,767],[902,781]]);
  c.lineJoin='round';c.lineCap='round';
  road([[782,732],[777,770],[774,803],[770,841]],3.6);
  road([[740,774],[778,771],[831,769],[872,766],[912,751]],5.2);
  road([[774,804],[804,805],[844,799],[867,797],[924,791],[971,781]],4);
  road([[871,722],[875,765],[867,797],[870,820],[872,833]],3.6);
  road([[779,787],[812,787],[821,781]],2.4);
  road([[797,769],[795,805],[798,840]],2.5);
  road([[800,730],[830,769],[846,800],[862,833]],7);
  road([[830,769],[811,804],[811,838]],5.1);
  road([[851,799],[856,834]],2.7);
  road([[876,745],[898,742],[909,727]],2.3);
  road([[813,746],[829,742],[846,738],[873,736]],2.5);
  road([[875,766],[911,754],[919,754]],2.8);
  road([[930,790],[933,814],[933,823]],2.4);
  trees(880,796,916,792,11,1.3);
  trees(874,829,911,823,10,1.6);
  trees(838,775,847,794,5,1.2);
  trees(782,805,777,825,5,1.8);
  // 入口广场和连续街墙。跨路的人行线靠近站口。
  for(const [x,y] of [[822,769],[839,768],[865,766],[783,771],[854,798]])
    for(let i=0;i<4;i++)stroke('#ffffff',.6,[[x+i,y-2],[x+i,y+2]]);
  for(const [x,y,w,d,a] of [[790,751,18,9,0],[802,761,28,7,-.04],[846,789,20,9,-.09],[832,816,23,12,-.1],[789,815,12,10,0]]){
    path([x,y],[x,y+8],[x+8,y+8]);
    c.save();c.translate(x,y);c.rotate(a);
    c.fillStyle='#eae5d8';c.fillRect(-w/2-1,-d/2-1,w+2,d+2);
    c.fillStyle='#b3c1bc';c.fillRect(-w/2,-d/2,w,d);
    c.fillStyle='#faf5dc';c.fillRect(-w/2,d/2-1,w,1);
    c.restore();
  }
  trees(785,766,816,765,9);trees(779,775,789,775,4);
  trees(837,773,866,771,8);trees(861,791,866,775,5);
  trees(818,802,811,817,5);trees(859,805,864,824,7);
  trees(807,739,824,760,7);trees(809,798,819,778,6);
  // 玻璃幕墙、石材裙房、低矮科研楼沿道路错落组合。
  const blocks=[
    [792,750,12,7,14],[803,760,11,8,19],[789,761,10,5,6],
    [886,752,11,7,17],[898,750,9,6,11],
    [786,783,10,6,8],[805,782,9,6,10],[785,798,12,7,10],[802,798,7,5,7],
    [844,789,10,8,16],[860,786,8,8,11],
    [787,817,10,7,10],[804,825,8,5,7],[828,818,11,7,18],[842,820,10,8,9],
    [878,819,7,9,6],[925,805,8,7,7]
  ];
  for(const [x,y,w,d,h] of blocks.sort((a,b)=>a[1]-b[1])){
    c.save();c.translate(x,y);c.rotate(y>805?-.09:-.035);
    blockHouse(c,0,0,w,d,h,h>=12?'glass':h===7?'villa':'flat',lotSeed(x,y));
    c.restore();
    for(let j=1;j<h*.62;j+=2.9)for(let i=1;i<w;i+=2.8)
      if(rand()<.52)cdLights[h>=12?1:0].rect(x-w/2+i-.38*j,y+d/2-j-1,1.2,.9);
  }
  c.restore();
}
