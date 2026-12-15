/* ============================================================
   地图构建缓存与选城预览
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

function renderCityPreview(canvas, cityId) {
  const city = CITY_DEFS[cityId];
  if (!city) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || 520, ch = canvas.clientHeight || 220;
  if (!cw || !ch) return;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = getCityBackground(cityId);
  const world = worldOf(cityId);
  const scale = Math.max(cw / world.w, ch / world.h);
  const sw = cw / scale, sh = ch / scale;
  const sx = clamp((world.w - sw) / 2, 0, Math.max(0, world.w - sw));
  const focusY = cityId === 'yunqi' ? 512 : 560;
  const sy = clamp(focusY - sh / 2, 0, Math.max(0, world.h - sh));
  c.drawImage(bg, sx * BG_SCALE, sy * BG_SCALE, sw * BG_SCALE, sh * BG_SCALE, 0, 0, cw, ch);

  // 柔和暗角与底部渐隐
  const vg = c.createRadialGradient(cw / 2, ch * 0.45, ch * 0.2, cw / 2, ch * 0.5, cw * 0.72);
  vg.addColorStop(0, 'rgba(12,34,32,0)');
  vg.addColorStop(1, 'rgba(12,34,32,0.30)');
  c.fillStyle = vg; c.fillRect(0, 0, cw, ch);

  const tx = wx => (wx - sx) * scale, ty = wy => (wy - sy) * scale;

  // 白纸锦城：预览里叠上功能区与示意自建线网
  if (cityId === 'blank') {
    if (typeof paintPlannerPreview === 'function') paintPlannerPreview(c, { sx, sy, scale });
    return;
  }

  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  // 示意线路（仅用于预览，让玩家一眼看懂这是一张地铁规划图）
  city.sampleLines.forEach((line, li) => {
    const pts = line.map(id => city.stationMap[id]).filter(Boolean);
    if (pts.length < 2) return;
    for (let pass = 0; pass < 2; pass++) {
      c.beginPath();
      pts.forEach((p, i) => { const x = tx(p.x), y = ty(p.y); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
      c.strokeStyle = pass === 0 ? 'rgba(255,252,244,0.95)' : LINE_COLORS[li % LINE_COLORS.length];
      c.lineWidth = pass === 0 ? 5.4 : 3.1;
      c.globalAlpha = pass === 0 ? 0.88 : 0.95;
      c.stroke();
    }
  });
  c.globalAlpha = 1;
  const drawn = new Set();
  city.sampleLines.forEach((line, li) => {
    line.forEach(id => {
      const s = city.stationMap[id]; if (!s) return;
      const key = id;
      const prev = drawn.has(key);
      const x = tx(s.x), y = ty(s.y);
      c.beginPath(); c.arc(x, y, prev ? 4.1 : 3.2, 0, Math.PI * 2);
      c.fillStyle = '#fffdf7'; c.fill();
      c.lineWidth = prev ? 2.1 : 1.5; c.strokeStyle = prev ? '#1b3533' : LINE_COLORS[li % LINE_COLORS.length]; c.stroke();
      drawn.add(key);
    });
  });
  c.restore();
}
