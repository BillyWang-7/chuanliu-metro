/* ============================================================
   街区肌理生成：在椭圆片区内按街道朝向铺排屋顶建筑 / 斜投影高楼
   ============================================================ */
'use strict';

function urbanFabric(ctx, opts) {
  const {
    rng, cx, cy, rx, ry, angle = 0, step = 22, fill = 0.7,
    palette, side = '#b9a893', blocked = () => false,
    towerChance = 0, towerPals = null, towerH = [12, 28],
    towerW = [10, 15], towerD = [8, 12], roofOpt = {},
    fillScale = 1
  } = opts;
  const cos = Math.cos(-angle), sin = Math.sin(-angle);
  const nU = Math.ceil(rx / step) + 1, nV = Math.ceil(ry / step) + 1;
  for (let iu = -nU; iu <= nU; iu++) {
    for (let iv = -nV; iv <= nV; iv++) {
      const lu = iu * step + (rng() - 0.5) * step * 0.38;
      const lv = iv * step + (rng() - 0.5) * step * 0.38;
      const e = (lu * lu) / (rx * rx) + (lv * lv) / (ry * ry);
      if (e > 1) continue;
      if (rng() > fill * (0.55 + 0.45 * (1 - e * 0.55)) * fillScale) continue;
      const wx = cx + lu * Math.cos(angle) - lv * Math.sin(angle);
      const wy = cy + lu * Math.sin(angle) + lv * Math.cos(angle);
      const pad = 10;
      if (blocked(wx, wy, pad)) continue;
      const target=ctx.eastSkip&&(eastBlock(wx,wy)||(wx>777&&wx<879&&wy>570&&wy<640))?ctx.eastSkip:ctx;
      if (towerPals && towerChance > 0 && rng() < towerChance) {
        const w = lerp(towerW[0], towerW[1], rng());
        const d = lerp(towerD[0], towerD[1], rng());
        const h = lerp(towerH[0], towerH[1], Math.pow(rng(), 1.25));
        const pal = pick(towerPals, rng);
        drawOblique(target, wx, wy, w, d, h, pal, { rng });
        // 塔楼顶部亮灯 / 天线
        if (rng() > 0.72) {
          target.save();
          target.strokeStyle = 'rgba(70,85,95,0.7)';
          target.lineWidth = 1.2;
          const tx = wx - h * 0.24, ty = wy - h * 0.58;
          target.beginPath(); target.moveTo(tx, ty); target.lineTo(tx, ty - 8 - rng() * 6); target.stroke();
          target.restore();
        }
      } else {
        const w = step * (0.4 + rng() * 0.24);
        const h = step * (0.32 + rng() * 0.2) * (opts.roofAspect || 0.94);
        drawRoofBuilding(target, wx, wy, w, h, angle + (rng() - 0.5) * 0.06, palette, rng, { side, ...roofOpt });
      }
    }
  }
}
