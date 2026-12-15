/* ============================================================
   山海云栖 · 5000×5000 国家级底图
   西高东低：雪域 / 高原 / 戈壁 / 草原 / 水乡 / 雨林 / 东海 / 群岛
   ============================================================ */
'use strict';

function natRnd(seed) { return mulberry32(seed); }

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
    ellipse(z.cx, z.cy, r * 1.35, r * 1.12, 'rgba(250,247,237,.78)');
    const meta = TYPE_META[z.type] || { color: '#9a8f6d' };
    if (z.tier === 1) ellipse(z.cx, z.cy, r * 0.72, r * 0.6, 'rgba(255,255,255,.55)');
    ctx.save(); ctx.globalAlpha = 0.5;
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

  // 11) 地标：空港跑道、港口吊机、风电、大桥、水坝、灯塔
  PLANNER_ZONES.filter(z => z.type === 'airport').forEach(z => {
    ctx.save(); ctx.translate(z.cx, z.cy); ctx.rotate(-0.35);
    rect(-88, -9, 176, 18, '#6f7b74');
    ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(-82, 0); ctx.lineTo(82, 0);
    ctx.strokeStyle = '#f7f2e3'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    rect(-26, -34, 46, 24, '#d9d0bb'); ctx.restore();
  });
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

  // 12) 纸面微纹理
  ctx.save(); ctx.globalAlpha = 0.08;
  for (let i = 0; i < 420; i++) {
    const x = rng() * W, y = rng() * H;
    rect(x, y, 2 + rng() * 5, 2 + rng() * 4, '#6a6a55');
  }
  ctx.restore();
}
