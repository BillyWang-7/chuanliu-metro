/* ============================================================
   山海云栖 · 5000×5000 国家级底图
   西高东低：雪域 / 高原 / 戈壁 / 草原 / 水乡 / 雨林 / 东海 / 群岛
   ============================================================ */
'use strict';

function natRnd(seed) { return mulberry32(seed); }


/* ---------------- 分级机场：通航 / 支线 / 国际枢纽 ---------------- */
function natAirport(ctx, z, idx, rng) {
  const sc = z.scale || 1;
  const R = 62 + sc * 34;                 // 空港整体尺度
  const runways = sc === 3 ? 3 : sc === 2 ? 2 : 1;
  const ang = -0.36 + (idx % 3) * 0.09;
  ctx.save(); ctx.translate(z.cx, z.cy);
  // 场区铺装
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.02, R * 0.78, ang, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(250,247,237,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(150,155,138,.5)'; ctx.lineWidth = 3; ctx.stroke();
  // 跑道（多跑道枢纽平行错开）
  const rl = 96 + sc * 30, rw = 8 + sc * 2.2;
  for (let k = 0; k < runways; k++) {
    const off = (k - (runways - 1) / 2) * (26 + sc * 3);
    ctx.save(); ctx.rotate(ang + k * 0.05); ctx.translate(0, off);
    ctx.fillStyle = '#6f7b74'; ctx.fillRect(-rl / 2, -rw / 2, rl, rw);
    ctx.fillStyle = '#e9e5d6'; ctx.fillRect(-rl / 2 + 5, -rw / 2 + 1, rl - 10, 1.6);
    ctx.setLineDash([11, 9]);
    ctx.beginPath(); ctx.moveTo(-rl / 2 + 12, 0); ctx.lineTo(rl / 2 - 12, 0);
    ctx.strokeStyle = '#f7f2e3'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.setLineDash([]);
    // 跑道端识别带与进近灯
    for (let t = 0; t < 4; t++) {
      ctx.fillStyle = '#f4efdf';
      ctx.fillRect(-rl / 2 + 3 + t * 5, -rw / 2 + 1, 2.4, rw - 2);
      ctx.fillRect(rl / 2 - 8 - t * 5, -rw / 2 + 1, 2.4, rw - 2);
    }
    for (let t = 0; t < 5; t++) {
      ctx.fillStyle = 'rgba(255,246,205,.9)';
      ctx.fillRect(-rl / 2 - 8 - t * 8, -1.5, 4, 3);
      ctx.fillRect(rl / 2 + 4 + t * 8, -1.5, 4, 3);
    }
    ctx.restore();
  }
  // 滑行道 / 联络道
  ctx.save(); ctx.rotate(ang);
  ctx.strokeStyle = '#8c9183'; ctx.lineWidth = 4;
  for (let k = 0; k < runways; k++) {
    const off = (k - (runways - 1) / 2) * (26 + sc * 3);
    ctx.beginPath(); ctx.moveTo(0, off); ctx.lineTo(0, -(R * 0.42)); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-rl * 0.32, -(R * 0.42)); ctx.lineTo(rl * 0.32, -(R * 0.42)); ctx.stroke();
  ctx.restore();
  // 航站楼：枢纽为中央大厅 + 多指廊，支线为小楼，通航为机库
  const ty = -(R * 0.48), tw = 30 + sc * 22, th = 13 + sc * 5;
  ctx.fillStyle = '#d9d0bb'; ctx.fillRect(-tw / 2, ty - th / 2, tw, th);
  ctx.strokeStyle = '#8d9385'; ctx.lineWidth = 2.5; ctx.strokeRect(-tw / 2, ty - th / 2, tw, th);
  ctx.fillStyle = '#a9bcc0';
  for (let k = 0; k < tw / 12; k++) ctx.fillRect(-tw / 2 + 4 + k * 12, ty - th / 2 + 3, 6, 4);
  const piers = sc === 3 ? 4 : sc === 2 ? 2 : 0;
  for (let k = 0; k < piers; k++) {
    const px = -tw / 2 + (k + 0.5) * (tw / piers);
    ctx.fillStyle = '#e3dcc8'; ctx.fillRect(px - 4, ty + th / 2, 8, 20 + sc * 3);
    ctx.strokeStyle = '#9aa093'; ctx.lineWidth = 1.5; ctx.strokeRect(px - 4, ty + th / 2, 8, 20 + sc * 3);
    // 廊桥机位
    ctx.fillStyle = '#f5f1e5';
    [[-9, 8], [7, 8], [-9, 24], [7, 24]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.arc(px + dx, ty + th / 2 + dy, 3, 0, Math.PI * 2); ctx.fill();
    });
  }
  // 塔台
  ctx.beginPath(); ctx.moveTo(tw / 2 + 15, ty + 16); ctx.lineTo(tw / 2 + 15, ty - 20);
  ctx.strokeStyle = '#8a8f83'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(tw / 2 + 15, ty - 24, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#f3eddf'; ctx.fill(); ctx.strokeStyle = '#72867f'; ctx.lineWidth = 2; ctx.stroke();
  // 货站 / 机库 / 停机坪上的小飞机
  if (sc >= 2) {
    ctx.fillStyle = 'rgba(160,170,160,.42)'; ctx.fillRect(-R * 0.82, -R * 0.25, 42, 26);
    for (let k = 0; k < 4; k++) ctx.fillStyle = ['#c17a55','#6d8f9a','#c8a260','#9ab28a'][k], ctx.fillRect(-R * 0.82 + k * 10, -R * 0.25 + 8, 8, 8);
  }
  const planes = sc * 2;
  for (let k = 0; k < planes; k++) {
    const px = -rl * 0.34 + k * (rl * 0.68 / Math.max(1, planes - 1));
    const py = R * 0.34 + (k % 2) * 12;
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.fillStyle = '#f2eee0';
    ctx.fillRect(-11, -1.6, 22, 3.2);
    ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(-6, -9); ctx.lineTo(6, -9); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-13, -5); ctx.lineTo(-13, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // 名称（枢纽才有，避免字海）
  if (sc >= 2) {
    ctx.font = '600 17px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(250,247,237,.92)';
    ctx.strokeText(z.name, 0, R * 0.66);
    ctx.fillStyle = '#3a4b45'; ctx.fillText(z.name, 0, R * 0.66);
  }
  ctx.restore();
}

/* 一个设施单元：按用途画成可辨识的小建筑群 */
function natFacility(ctx, x, y, kind, k, rng) {
  ctx.save(); ctx.translate(x, y);
  const R = (bx, by, bw, bh, fill) => { ctx.fillStyle = fill; ctx.fillRect(bx, by, bw, bh); };
  const E = (ex, ey, rx, ry, fill, stroke) => {
    ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  };
  const wall = '#d8d0bc', roof = '#a9b6aa', ink = '#8b968b', glass = '#a9c0c6';
  switch (kind) {
    case 'tower':
      for (let i = 0; i < 3; i++) {
        const bx = (i - 1) * 17, bh = 20 + rng() * 34;
        R(bx, -bh, 13, bh, wall); R(bx + 2, -bh + 3, 9, bh - 6, glass);
        ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.strokeRect(bx, -bh, 13, bh);
      }
      break;
    case 'campus':
      R(-30, -18, 60, 36, 'rgba(226,222,198,.72)');
      E(0, 0, 17, 12, '#cfd8c2', '#8fa287');
      R(-28, -24, 18, 12, wall); R(10, -24, 18, 12, wall); R(-28, 12, 18, 12, wall); R(10, 12, 18, 12, wall);
      break;
    case 'market':
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        R(Math.cos(a) * 20 - 6, Math.sin(a) * 14 - 5, 12, 10, ['#c98a5c','#8aa6a9','#c7b269'][i % 3]);
      }
      break;
    case 'blocks':
      for (let i = 0; i < 5; i++) R(-26 + i * 13, -12 - (i % 2) * 8, 10, 22 + (i % 2) * 8, wall);
      break;
    case 'station':
      R(-26, -11, 52, 22, '#e0d8c3'); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(-26, -11, 52, 22);
      for (let i = 0; i < 5; i++) R(-22 + i * 10, -7, 6, 8, glass);
      R(-4, -20, 8, 9, wall);
      break;
    case 'pagoda':
      for (let i = 0; i < 3; i++) R(-16 + i * 3, -10 - i * 12, 32 - i * 6, 10, '#c6a970');
      R(-2, -45, 4, 8, '#8d7b54');
      break;
    case 'park':
      E(0, 0, 26, 18, 'rgba(150,183,142,.55)');
      for (let i = 0; i < 5; i++) E((rng() - .5) * 40, (rng() - .5) * 26, 6, 5, '#7fa276');
      break;
    case 'solar':
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        ctx.save(); ctx.translate(-20 + i * 20, -8 + j * 16); ctx.transform(1, 0, -0.35, 1, 0, 0);
        R(0, 0, 16, 10, '#8ba8b4'); ctx.strokeStyle = '#6d8791'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, 16, 10); ctx.restore();
      }
      break;
    case 'wind':
      for (let i = 0; i < 3; i++) {
        const tx = -22 + i * 22;
        ctx.beginPath(); ctx.moveTo(tx, 8); ctx.lineTo(tx, -26); ctx.strokeStyle = '#dfe4da'; ctx.lineWidth = 3; ctx.stroke();
        for (let b = 0; b < 3; b++) { ctx.save(); ctx.translate(tx, -26); ctx.rotate(b * 2.09); R(-1.4, 0, 2.8, 16, '#f2f1e6'); ctx.restore(); }
      }
      break;
    case 'stadium':
      E(0, 0, 30, 20, '#e7dfc9', '#9aa58f'); E(0, 0, 20, 12, '#b7c9a8');
      break;
    case 'hospital':
      R(-16, -18, 32, 30, '#f0ece0'); R(-3, -12, 6, 20, '#c4755e'); R(-11, -5, 22, 6, '#c4755e');
      break;
    case 'greenhouse':
      for (let i = 0; i < 3; i++) { E(-20 + i * 20, 0, 9, 14, 'rgba(170,203,200,.75)', '#8fa89b'); }
      break;
    case 'silo':
      for (let i = 0; i < 3; i++) { E(-18 + i * 18, 0, 7, 7, '#ded4ba', '#a29a80'); R(-25 + i * 18, 0, 14, 14, '#ded4ba'); }
      break;
    case 'warehouse':
      for (let i = 0; i < 2; i++) R(-26 + i * 28, -12, 24, 22, '#cfc9b4');
      break;
    case 'pier':
      R(-30, -4, 60, 8, '#b9a98a');
      for (let i = 0; i < 5; i++) R(-28 + i * 13, 5, 3, 9, '#9c8d70');
      break;
    case 'temple':
      R(-18, -6, 36, 14, '#e2d3ac'); ctx.beginPath(); ctx.moveTo(-22, -6); ctx.lineTo(0, -20); ctx.lineTo(22, -6); ctx.closePath(); ctx.fillStyle = '#9a8062'; ctx.fill();
      break;
    case 'observatory':
      E(0, 0, 16, 16, '#e6e1d2', '#9aa39b'); E(0, 0, 8, 8, '#aebfc6');
      R(-2, -30, 4, 16, '#d9d6c8');
      break;
    case 'radar':
      ctx.beginPath(); ctx.arc(0, 0, 13, Math.PI, 0); ctx.fillStyle = '#e7e6dc'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.strokeStyle = '#8b968b'; ctx.lineWidth = 2; ctx.stroke();
      break;
    case 'ship':
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.lineTo(14, 9); ctx.lineTo(-15, 9); ctx.closePath();
      ctx.fillStyle = '#e8e2ce'; ctx.fill(); ctx.strokeStyle = '#7e8f8c'; ctx.lineWidth = 1.5; ctx.stroke();
      R(-4, -10, 9, 10, '#c99a6e');
      break;
    case 'terrace':
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, -9 + i * 6, 26 - i * 4, 5, 0, 0, Math.PI * 2); ctx.strokeStyle = '#9fb482'; ctx.lineWidth = 3; ctx.stroke(); }
      break;
    case 'salt':
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) R(-18 + i * 20, -12 + j * 14, 16, 10, i === j ? '#eeeae0' : '#c9ddd9');
      break;
    default:
      R(-12, -10, 24, 20, wall);
  }
  ctx.restore();
}

/* 每个功能区按用地类型生成 2~4 组设施 */
const NAT_ZONE_KINDS = {
  office: ['tower','tower','blocks','station'], commercial: ['market','tower','blocks'],
  residential: ['blocks','blocks','market','park'], university: ['campus','campus','park','stadium'],
  hub: ['station','warehouse','pier','blocks'], airport: ['warehouse','tower','silo'],
  tourism: ['pagoda','temple','park','market'], leisure: ['park','greenhouse','stadium','temple']
};
function natZoneFacilities(ctx, rng) {
  PLANNER_ZONES.forEach((z, zi) => {
    if (z.cx > coastX(z.cy) - 20) return;
    const kinds = NAT_ZONE_KINDS[z.type] || ['blocks'];
    const n = z.tier === 1 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + zi * 0.7, r = 0.62 + rng() * 0.28;
      const x = z.cx + Math.cos(a) * z.rx * r, y = z.cy + Math.sin(a) * z.ry * r;
      if (x > coastX(y) - 12 || x < 20 || y < 20 || y > 4980) continue;
      natFacility(ctx, x, y, kinds[(k + zi) % kinds.length], k, rng);
    }
  });
}

/* 跨区域地标：按地貌与产业布置 */
function natLandmarks(ctx, rng) {
  const spots = [
    ['wind',2180,340],['wind',4310,1510],['solar',880,1200],['solar',1280,3720],['solar',960,3250],
    ['port',4160,2060],['port',4260,2510],['port',3620,3060],['port',4000,1910],
    ['stadium',2680,2020],['stadium',2060,2350],['hospital',2390,2050],['hospital',3730,3330],
    ['observatory',650,270],['observatory',4760,4210],['radar',4680,2630],
    ['greenhouse',2360,4310],['greenhouse',3060,4760],['silo',1630,3310],['silo',1900,3700],
    ['terrace',3330,3720],['terrace',2260,4660],['salt',450,1080],['ship',4110,2900],
    ['ship',4610,930],['temple',2260,2210],['temple',3520,3460],['pier',4160,3620],
    ['warehouse',2510,2860],['warehouse',2620,4660],['campus',1950,2460],['campus',2130,2530],
    ['tower',4010,2360],['tower',2650,1880],['tower',2430,2560],['tower',2900,1980]
  ];
  spots.forEach(([kind, x, y], i) => natFacility(ctx, x, y, kind === 'port' ? 'pier' : kind, i, rng));
  // 铁路编组站与货场
  [[2560,1460],[2930,2510],[2510,2860],[3620,3060]].forEach(([x,y]) => {
    for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x - 40 + k * 11, y - 20); ctx.lineTo(x - 40 + k * 11, y + 20); ctx.strokeStyle = '#a89a80'; ctx.lineWidth = 2.5; ctx.stroke(); }
    ctx.fillStyle = '#8f968a'; ctx.fillRect(x - 44, y - 24, 88, 4); ctx.fillRect(x - 44, y + 20, 88, 4);
  });
}

function paintNational(ctx) {
  const W = 5000, H = 5000, rng = natRnd(884812);
  const C = {
    paper: '#f3eddf', snow: '#eef0e9', rock: '#b8b7a8', pine: '#5b7b68',
    grass: '#a9b98a', farm: '#e2d9ad', desert: '#e5cf9d', forest: '#6f8f6d',
    water: '#8fb4bf', deep: '#5e93a9', city: '#e9e0cd', road: '#fbf7ec'
  };
  const rect = (x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
  const ellipse = (x, y, rx, ry, fill, stroke) => {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  };

  // 1) 国土底色：从西部冷色高地过渡到东部暖色平原
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#e4e6dc'); bg.addColorStop(0.25, '#dfe3cc');
  bg.addColorStop(0.52, '#eee5c8'); bg.addColorStop(0.78, '#e6d8b8'); bg.addColorStop(1, '#d8cfb6');
  rect(0, 0, W, H, bg);

  // 2) 地貌大区（柔和的不规则色块）
  const blob = (x, y, rx, ry, color, n) => {
    const pts = [];
    for (let i = 0; i < (n || 16); i++) {
      const a = i / (n || 16) * Math.PI * 2;
      const k = 0.78 + rng() * 0.42;
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
    }
    sPath(ctx, pts, true); ctx.fillStyle = color; ctx.fill();
  };
  blob(620, 760, 760, 780, '#dfe3e0', 18);       // 雪域
  blob(1850, 660, 820, 620, '#cad9b4', 18);      // 草原
  blob(1200, 3600, 720, 900, '#ecd6a4', 18);     // 戈壁
  blob(2500, 4400, 900, 640, '#b6cda0', 18);     // 雨林
  blob(3250, 2300, 900, 820, '#e9dfbd', 18);     // 中部平原
  blob(3650, 3500, 760, 600, '#dbe4c5', 18);     // 江南水乡

  // 3) 雪岭：多层山脊 + 雪线
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const yBase = 300 + layer * 210;
    ctx.moveTo(0, yBase + 380);
    for (let x = 0; x <= 1750; x += 120) {
      const peak = yBase + 300 - Math.abs(Math.sin(x / 200 + layer * 1.7)) * (330 - layer * 60) - rng() * 70;
      if (x < 1750 - 0.48 * (yBase - 300)) ctx.lineTo(x, peak);
    }
    ctx.lineTo(1680, 2600); ctx.lineTo(0, 2700); ctx.closePath();
    ctx.fillStyle = ['#d8dedb', '#c3cdc6', '#aab8b0'][layer]; ctx.fill();
  }
  for (let i = 0; i < 80; i++) {
    const x = 120 + rng() * 1450, y = 260 + rng() * (2100 - x * 0.4);
    if (y < 60) continue;
    ctx.beginPath(); ctx.moveTo(x - 26, y + 18); ctx.lineTo(x, y - 28); ctx.lineTo(x + 26, y + 18); ctx.closePath();
    ctx.fillStyle = '#f4f5ef'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 12, y + 8); ctx.lineTo(x, y - 14); ctx.lineTo(x + 12, y + 8); ctx.closePath();
    ctx.fillStyle = '#aab5ae'; ctx.fill();
  }

  // 4) 森林 / 草原 / 雨林的树丛
  const trees = (cx, cy, rx, ry, n, color) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng());
      const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
      ellipse(x, y, 7 + rng() * 10, 5 + rng() * 7, color);
    }
  };
  trees(1430, 400, 480, 330, 300, '#75977b');
  trees(1820, 950, 520, 360, 260, '#8fab7b');
  trees(2360, 4380, 660, 380, 420, '#5f8a66');
  trees(2900, 4600, 420, 260, 200, '#6e986d');

  // 5) 戈壁沙丘与绿洲
  for (let i = 0; i < 70; i++) {
    const x = 700 + rng() * 1000, y = 2900 + rng() * 1250;
    ctx.beginPath(); ctx.ellipse(x, y, 40 + rng() * 90, 12 + rng() * 24, -0.2, Math.PI, 0);
    ctx.strokeStyle = 'rgba(172,136,80,.22)'; ctx.lineWidth = 4; ctx.stroke();
  }
  ellipse(960, 3250, 105, 72, '#a9c39b', '#8aa37c');
  ellipse(1480, 4160, 90, 58, '#a9c39b', '#8aa37c');

  // 6) 农田肌理：中部与江南的规整田格
  for (let y = 1600; y < 4000; y += 86) {
    for (let x = 2050 + (y % 172 ? 40 : 0); x < 4050; x += 128) {
      if (x > coastX(y) - 60) continue;
      if (x > 2500 && x < 3300 && y > 1700 && y < 3000) continue;
      rect(x, y, 92, 48, rng() > 0.5 ? '#e3dcad' : '#dbe4bb');
    }
  }

  // 7) 湖泊与河流
  const ter = terrainFor('yunqi');
  ter.lakes.forEach(l => {
    ellipse(l.cx, l.cy, l.rx, l.ry, C.water, '#7fa5ae');
    ellipse(l.cx - l.rx * 0.18, l.cy - l.ry * 0.18, l.rx * 0.58, l.ry * 0.52, '#a8c9cf');
  });
  ter.rivers.forEach((r, i) => {
    strokeSmooth(ctx, r, 'rgba(246,242,225,.86)', i === 0 ? 30 : 16);
    strokeSmooth(ctx, r, i === 0 ? '#8fbdd0' : '#9dc8d5', i === 0 ? 22 : 11);
  });

  // 8) 东海：海岸线、浅滩、岛屿与航线
  const sea = ctx.createLinearGradient(4100, 0, W, 0);
  sea.addColorStop(0, '#a6cbd0'); sea.addColorStop(0.35, '#7fb1c2'); sea.addColorStop(1, '#5d93ad');
  ctx.beginPath(); ctx.moveTo(coastX(0), 0);
  for (let y = 0; y <= H; y += 50) ctx.lineTo(coastX(y), y);
  ctx.lineTo(W, H); ctx.lineTo(W, 0); ctx.closePath(); ctx.fillStyle = sea; ctx.fill();
  ctx.beginPath(); ctx.moveTo(coastX(0), 0);
  for (let y = 0; y <= H; y += 50) ctx.lineTo(coastX(y), y);
  ctx.strokeStyle = '#e9e2cd'; ctx.lineWidth = 9; ctx.stroke();
  for (let i = 0; i < 120; i++) {
    const y = rng() * H, x = coastX(y) + 30 + rng() * 520;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18 + rng() * 26, y);
    ctx.strokeStyle = 'rgba(244,250,246,.32)'; ctx.lineWidth = 2.4; ctx.stroke();
  }
  [[4610,930,72,44],[4720,1240,58,40],[4680,2630,64,38],[4760,4210,88,50],[4830,3040,54,34],[4520,3620,46,28]].forEach(([x,y,rx,ry]) => {
    ellipse(x, y, rx + 8, ry + 6, 'rgba(233,226,205,.55)');
    ellipse(x, y, rx, ry, '#c6d3a8', '#a9bb8d');
  });

  // 9) 城市群：功能区地块 + 街路网
  PLANNER_ZONES.forEach((z, i) => {
    if (z.cx > coastX(z.cy)) return;
    const r = Math.max(70, Math.min(180, (z.rx + z.ry) * 0.95));
    ellipse(z.cx, z.cy, r * 1.3, r * 1.08, 'rgba(250,247,237,.48)');
    const meta = TYPE_META[z.type] || { color: '#9a8f6d' };
    if (z.tier === 1) ellipse(z.cx, z.cy, r * 0.72, r * 0.6, 'rgba(255,255,255,.30)');
    ctx.save(); ctx.globalAlpha = 0.34;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath(); ctx.moveTo(z.cx - r, z.cy + k * r * 0.34); ctx.lineTo(z.cx + r, z.cy + k * r * 0.34);
      ctx.moveTo(z.cx + k * r * 0.38, z.cy - r * 0.8); ctx.lineTo(z.cx + k * r * 0.38, z.cy + r * 0.8);
      ctx.strokeStyle = '#cfc5ae'; ctx.lineWidth = k === 0 ? 5 : 2.4; ctx.stroke();
    }
    ctx.restore();
    // 城市色点，让不同用地一眼可辨
    ellipse(z.cx, z.cy, 9, 9, meta.color);
    // 高层建筑群剪影
    if (z.tier === 1) {
      for (let k = 0; k < 6; k++) {
        const bx = z.cx + (rng() - 0.5) * r * 1.2, by = z.cy + (rng() - 0.5) * r;
        const bw = 10 + rng() * 16, bh = 18 + rng() * 46;
        rect(bx, by - bh, bw, bh, 'rgba(90,112,104,.38)');
      }
    }
  });

  // 10) 跨区域交通：高铁与国道
  const trunk = [[700,760],[1900,3700],[2500,2860],[3250,2300],[4000,2360],[4350,2210]];
  strokeSmooth(ctx, trunk, 'rgba(251,247,236,.9)', 18);
  strokeSmooth(ctx, trunk, '#9a8c76', 9);
  ctx.setLineDash([18, 16]); strokeSmooth(ctx, trunk, '#f6efdd', 4); ctx.setLineDash([]);
  [[530,650],[1400,1100],[2500,2200],[2600,4660],[4050,1810],[4720,1240]].forEach(([x,y]) => {
    ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fillStyle = '#fbf7ec'; ctx.fill();
    ctx.strokeStyle = '#6f7f74'; ctx.lineWidth = 4; ctx.stroke();
  });

  // 11) 空港：每个片区都有机场，繁华地区为多跑道 + 大航站楼的国际枢纽
  PLANNER_ZONES.filter(z => z.type === 'airport').forEach((z, i) => natAirport(ctx, z, i, rng));
  PLANNER_ZONES.filter(z => z.id === 'matou' || z.id === 'shengang' || z.id === 'yunhe').forEach(z => {
    ctx.save(); ctx.translate(z.cx, z.cy);
    rect(-90, -16, 180, 32, 'rgba(90,110,112,.42)');
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath(); ctx.moveTo(k * 24, -12); ctx.lineTo(k * 24 - 10, -54); ctx.lineTo(k * 24 + 16, -54);
      ctx.strokeStyle = '#71877e'; ctx.lineWidth = 4; ctx.stroke();
    }
    for (let k = 0; k < 7; k++) rect(-88 + k * 25, 8, 18, 12, ['#c17a55','#6d8f9a','#c8a260'][k % 3]);
    ctx.restore();
  });
  [[2180,340],[4310,1510],[1280,3720]].forEach(([x,y]) => {
    for (let k = 0; k < 5; k++) {
      const tx = x + k * 34;
      ctx.beginPath(); ctx.moveTo(tx, y + 26); ctx.lineTo(tx, y - 22);
      ctx.strokeStyle = '#e9e6da'; ctx.lineWidth = 3; ctx.stroke();
      for (let b = 0; b < 3; b++) {
        ctx.beginPath(); ctx.moveTo(tx, y - 22); ctx.lineTo(tx - 14 + b * 14, y - 34);
        ctx.strokeStyle = '#f6f4eb'; ctx.lineWidth = 2.4; ctx.stroke();
      }
    }
  });
  ctx.beginPath(); ctx.moveTo(coastX(2210) - 90, 2250); ctx.lineTo(4380 + 620 * 0.0, 2170);
  ctx.strokeStyle = 'rgba(245,242,230,.92)'; ctx.lineWidth = 12; ctx.stroke();
  ctx.strokeStyle = '#7e978f'; ctx.lineWidth = 5; ctx.stroke();
  [[4680,2630],[4610,930]].forEach(([x,y]) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 56); ctx.lineTo(x + 26, y - 44); ctx.lineTo(x, y - 32);
    ctx.fillStyle = '#f3eddf'; ctx.fill(); ctx.strokeStyle = '#8a8f7b'; ctx.lineWidth = 3; ctx.stroke();
  });
  // 水坝
  ctx.beginPath(); ctx.moveTo(2960, 2790); ctx.quadraticCurveTo(3010, 2830, 3060, 2790);
  ctx.strokeStyle = '#d6c9ab'; ctx.lineWidth = 16; ctx.stroke();

  // 11b) 世界风光补充：梯田、盐田、海上钻井、植物温室、观象台、珊瑚航道
  for (let t = 0; t < 26; t++) {
    const x = 2380 + t * 46, y = 4620 - Math.sin(t / 3) * 90;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath(); ctx.ellipse(x, y + k * 12, 54 - k * 6, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(126,154,104,.42)'; ctx.lineWidth = 4; ctx.stroke();
    }
  }
  for (let k = 0; k < 14; k++) {
    rect(360 + k * 22, 1050 + (k % 3) * 26, 17, 17, 'rgba(247,246,235,.78)');
    rect(364 + k * 22, 1054 + (k % 3) * 26, 9, 9, '#d6e3df');
  }
  [[4460,1780],[4530,3320],[4650,3850]].forEach(([x,y]) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 40); ctx.strokeStyle = '#7c8d84'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 30, y - 40); ctx.lineTo(x + 30, y - 40); ctx.moveTo(x - 18, y - 52); ctx.lineTo(x + 18, y - 52);
    ctx.strokeStyle = '#cbd6cf'; ctx.lineWidth = 4; ctx.stroke();
    rect(x - 16, y, 32, 10, 'rgba(210,180,130,.6)');
  });
  ellipse(2360, 4310, 58, 36, 'rgba(246,246,235,.55)');
  ctx.beginPath(); ctx.moveTo(2310, 4310); ctx.quadraticCurveTo(2360, 4255, 2410, 4310); ctx.quadraticCurveTo(2360, 4365, 2310, 4310);
  ctx.fillStyle = 'rgba(126,171,148,.62)'; ctx.fill(); ctx.strokeStyle = '#8aa58f'; ctx.lineWidth = 3; ctx.stroke();
  [[2120,430],[1420,360],[3520,3460]].forEach(([x,y]) => {
    ctx.beginPath(); ctx.moveTo(x - 30, y + 20); ctx.lineTo(x, y - 26); ctx.lineTo(x + 30, y + 20); ctx.closePath();
    ctx.fillStyle = '#c9b58b'; ctx.fill(); ctx.strokeStyle = '#9c8a68'; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - 34, 10, 0, Math.PI * 2); ctx.strokeStyle = '#8c9c8c'; ctx.lineWidth = 3; ctx.stroke();
  });
  for (let k = 0; k < 9; k++) {
    const x = 4490 + k * 34, y = 1240 + Math.sin(k) * 24;
    ellipse(x, y, 13, 7, 'rgba(245,170,140,.5)');
  }

  // 11c) 各功能区按用地性质生成设施群：校园、写字楼、市场、站房、园区、民居、厂房……
  natZoneFacilities(ctx, rng);
  // 11d) 跨区域地标：港口、风电、光伏、桥梁、灯塔、天文台、体育场、医院、温室等
  natLandmarks(ctx, rng);

  // 12) 纸面微纹理
  ctx.save(); ctx.globalAlpha = 0.08;
  for (let i = 0; i < 420; i++) {
    const x = rng() * W, y = rng() * H;
    rect(x, y, 2 + rng() * 5, 2 + rng() * 4, '#6a6a55');
  }
  ctx.restore();
}
