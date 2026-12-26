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
    ctx.snowLayer=roofLayers[key]={scale,tiles:{},roads:[]};
    if (key === 'chengdu') paintChengdu(ctx);
    else if (key === 'yunqi') paintNational(ctx);
    else paintYunqi(ctx);
    ctx.save();
    ctx.fillStyle = 'rgba(255,250,240,0.025)';
    ctx.fillRect(0, 0, world.w, world.h);
    ctx.restore();
    delete ctx.snowLayer;
    CITY_BACKGROUNDS[key] = canvas;
  }
  return CITY_BACKGROUNDS[key];
}

/* ============================================================
   选城卡「线网规划示意」：设计网格上的轨道图
   ------------------------------------------------------------
   真实地铁示意图并不按地理坐标连线，而是把线路整理成
   水平 / 垂直 / 45° 的八角折线、车站等距排布、换乘点用小环表示。
   这里为每张卡单独设计 30×14 的网格线网；任一窗口比例下
   都用同一个取景框等比缩放，构图与线路形状完全一致。
   成都的编号与配色直接对应现实成都地铁线路。
   ============================================================ */
const SCHEM_W = 30, SCHEM_H = 14;
const PREVIEW_ASPECT = SCHEM_W / SCHEM_H;

/* L(编号, 站点数, 折线顶点[, 环线]) —— 顶点已按 45° 规则设计 */
const L = (no, n, pts, loop) => ({ no, n, pts, loop: !!loop });
const SCHEMATICS = {
  chengdu: {
    realColors: true,
    lines: [
      L('1', 13, [[15, 0.7], [15, 13.3]]),
      L('2', 11, [[2, 1], [8, 1], [14, 7], [28, 7]]),
      L('3', 9,  [[21, 0.7], [21, 3], [13, 11], [5, 11]]),
      L('4', 11, [[1.5, 4], [28.5, 4]]),
      L('5', 9,  [[9, 0.7], [9, 10], [6.5, 12.5]]),
      L('6', 10, [[2, 12], [8, 12], [14, 6], [26, 6]]),
      L('7', 12, [[11, 2.5], [20, 2.5], [24, 6.5], [20, 10.5], [11, 10.5], [7, 6.5]], true),
      L('8', 7,  [[28, 1], [24, 1], [20, 5], [20, 9], [23, 12]]),
      L('9', 7,  [[4, 8], [7, 11], [16, 11], [20, 7]]),
      L('10', 4, [[7, 6.5], [4, 9.5], [1, 9.5]]),
      L('17', 3, [[1, 2], [4, 2], [7, 5]]),
      L('18', 6, [[16, 8], [19, 11], [28.5, 11]]),
      L('19', 9, [[1, 9.5], [4, 12.5], [26, 12.5], [29, 9.5]])
    ],
    labels: [
      [15, 7, '天府广场', 0.5, -0.9], [17, 7, '春熙路', 0.4, 0.75],
      [15, 3, '火车北站', 0.55, 0.4], [15, 10, '火车南站', 0.55, -0.85],
      [1.5, 9.5, '双流机场', 0.35, -0.9], [28.5, 11, '天府机场', -5.4, -0.85],
      [2, 1, '犀浦', 0.3, -0.8], [28, 7, '龙泉驿', -3.5, -0.85]
    ]
  },
  blank: {
    realColors: true,
    buildSpots: [[24, 3], [3, 12.2], [19, 10]],
    lines: [
      L('1', 11, [[14, 1], [14, 13]]),
      L('2', 10, [[2, 2], [8, 2], [14, 8], [28, 8]]),
      L('3', 9,  [[22, 1], [22, 4], [14, 12], [6, 12]]),
      L('4', 11, [[1, 5], [29, 5]]),
      L('5', 8,  [[8, 1], [8, 10], [5, 13]]),
      L('7', 11, [[11, 3], [20, 3], [24, 7], [20, 11], [11, 11], [7, 7]], true),
      L('10', 3, [[7, 7], [4, 10], [1, 10]]),
      L('18', 5, [[16, 9], [19, 12], [28, 12]])
    ],
    labels: [
      [14, 8, '天府广场', 0.5, -0.9], [16, 8, '春熙路', 0.4, 0.75],
      [14, 4, '文殊院', 0.5, 0.4], [14, 11, '火车南站', 0.5, -0.85],
      [28, 12, '天府机场', -5.4, -0.85], [2, 2, '郫都', 0.3, -0.8]
    ]
  },
  yunqi: {
    realColors: false,
    buildSpots: [[26, 10], [5, 5], [16, 2.5]],
    lines: [
      L('1', 13, [[1, 7], [7, 7], [10, 4], [26, 4], [29, 7]], false),
      L('2', 10, [[3, 1], [9, 1], [15, 7], [15, 13]]),
      L('3', 9,  [[12, 3], [19, 3], [22, 6], [19, 9], [12, 9], [9, 6]], true),
      L('4', 8,  [[1, 3], [6, 3], [11, 8], [11, 13]]),
      L('5', 6,  [[24, 1], [24, 5], [28, 9], [29, 9]]),
      L('6', 8,  [[4, 12], [9, 12], [16, 5], [22, 5]]),
      L('7', 8,  [[18, 1], [18, 10], [21, 13]]),
      L('8', 7,  [[28, 12], [24, 12], [20, 8], [20, 2]]),
      L('9', 6,  [[2, 10], [5, 10], [9, 6], [9, 2]]),
      L('10', 7, [[12, 13], [16, 13], [22, 7], [26, 7]])
    ],
    labels: [
      [15, 7, '云栖核心', 0.5, -0.9], [9, 6, '大学城', 0.4, 0.75],
      [26, 4, '东海沿岸', -4.6, -0.85], [1, 7, '西部雪域', 0.35, -0.9],
      [15, 13, '南境雨林', 0.5, -0.85], [12, 9, '云湖南', -2.6, 0.8]
    ]
  }
};
const SCHEM_FALLBACK = ['#c9472f','#2b5e8c','#2f7f6d','#d98a35','#7a5aa6','#1f8b8b','#b5658a','#6b8ea8','#8a7a46','#4f7f5f','#c16a35','#3d6c9b','#5d8f78'];
function schemColor(cityId, line, i) {
  if (SCHEMATICS[cityId].realColors && typeof REAL_LINE_COLORS !== 'undefined' && REAL_LINE_COLORS[+line.no]) return REAL_LINE_COLORS[+line.no];
  return SCHEM_FALLBACK[i % SCHEM_FALLBACK.length];
}

/* 等距取点：沿折线用「大概位置」表示车站，与真实地铁示意图的做法一致 */
function schemAlong(poly, n) {
  if (poly.length < 2 || n < 2) return poly.slice(0, n);
  const seg = []; let total = 0;
  for (let i = 0; i < poly.length - 1; i++) {
    const d = dist(poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
    seg.push(d); total += d;
  }
  if (total < 1e-6) return [poly[0]];
  const out = [];
  for (let k = 0; k < n; k++) {
    let t = total * k / (n - 1), i = 0;
    while (i < seg.length - 1 && t > seg[i]) { t -= seg[i]; i++; }
    const kk = seg[i] ? Math.min(1, t / seg[i]) : 0;
    out.push([lerp(poly[i][0], poly[i + 1][0], kk), lerp(poly[i][1], poly[i + 1][1], kk)]);
  }
  return out;
}
function schemSegInter(p1, p2, p3, p4) {
  const d1x = p2[0]-p1[0], d1y = p2[1]-p1[1], d2x = p4[0]-p3[0], d2y = p4[1]-p3[1];
  const den = d1x*d2y - d1y*d2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((p3[0]-p1[0])*d2y - (p3[1]-p1[1])*d2x) / den;
  const u = ((p3[0]-p1[0])*d1y - (p3[1]-p1[1])*d1x) / den;
  if (t < 0.04 || t > 0.96 || u < 0.04 || u > 0.96) return null;
  return [p1[0]+d1x*t, p1[1]+d1y*t];
}

function renderCityPreview(canvas, cityId) {
  const sc = SCHEMATICS[cityId];
  if (!sc || !canvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = Math.round(canvas.clientWidth), ch = Math.round(canvas.clientHeight);
  if (cw < 2 || ch < 2) return;
  const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
  if (canvas.width !== pw) canvas.width = pw;
  if (canvas.height !== ph) canvas.height = ph;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (CITY_DEFS[cityId].selfBuild) {
    const bg=getCityBackground(cityId);
    const scale=cityId==='yunqi'?0.54:0.80;
    const w=bg.width*scale,h=w*ch/cw;
    c.drawImage(bg,cityId==='yunqi'?bg.width-w:(bg.width-w)*0.32,(bg.height-h)*0.52,w,h,0,0,cw,ch);
    c.fillStyle="rgba(252,248,235,.57)";c.fillRect(0,0,cw,ch);
  }
  const unit = Math.min((cw - cw * 0.09) / SCHEM_W, (ch - ch * 0.17) / SCHEM_H);
  const ox = (cw - SCHEM_W * unit) / 2, oy = (ch - SCHEM_H * unit) / 2;
  const P = (p) => [ox + p[0] * unit, oy + p[1] * unit];
  const lw = clamp(unit * 0.30, 2.0, 3.9);
  const dotR = clamp(unit * 0.195, 1.85, 2.9);
  const hubR = clamp(unit * 0.255, 2.4, 3.7);

  // 1) 纸面：淡色片区、点阵网格与一条写意的江河，像图集里的线网页
  if(!CITY_DEFS[cityId].selfBuild){
  c.fillStyle = '#f5efe1'; c.fillRect(0, 0, cw, ch);
  const tints = cityId === 'yunqi'
    ? [[0.16,0.24,'#d8e0d2'],[0.5,0.48,'#e6dfc7'],[0.84,0.55,'#cbdcda']]
    : [[0.2,0.3,'#e4e4d3'],[0.52,0.5,'#e9dfc6'],[0.82,0.66,'#d8e0d4']];
  tints.forEach(([rx, ry, col]) => {
    const g = c.createRadialGradient(cw*rx, ch*ry, 0, cw*rx, ch*ry, cw*0.32);
    g.addColorStop(0, hexToRgba(col, 0.72)); g.addColorStop(1, hexToRgba(col, 0));
    c.fillStyle = g; c.fillRect(0, 0, cw, ch);
  });
  c.fillStyle = 'rgba(85,105,96,0.14)';
  for (let gx = 1; gx < SCHEM_W; gx += 2) for (let gy = 1; gy < SCHEM_H; gy += 2) {
    const q = P([gx, gy]); c.fillRect(q[0], q[1], 1, 1);
  }
  c.save();
  c.beginPath();
  const river = cityId === 'yunqi' ? [[0,0.22],[0.28,0.4],[0.55,0.62],[0.78,0.55],[1,0.8]] : [[0.05,0.15],[0.3,0.45],[0.55,0.5],[0.8,0.78],[1,0.7]];
  river.forEach(([rx,ry],i) => { const x = cw*rx, y = ch*ry; i ? c.lineTo(x,y) : c.moveTo(x,y); });
  c.strokeStyle = 'rgba(116,158,170,0.22)'; c.lineWidth = Math.max(6, unit * 1.5);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  c.restore();

  // 自由地图：把真实功能区按归一化位置淡淡铺上，保持地图身份
  if (typeof plannerZonesFor === 'function' && typeof worldOf === 'function') {
    const w = worldOf(cityId);
    plannerZonesFor(cityId).forEach(z => {
      if (z.tier !== 1) return;
      const q = P([z.cx / w.w * SCHEM_W, z.cy / w.h * SCHEM_H]);
      const r = clamp((z.rx / w.w * SCHEM_W) * unit * 0.9, 4, 18);
      c.beginPath(); c.ellipse(q[0], q[1], r, r * 0.72, 0, 0, Math.PI * 2);
      c.fillStyle = hexToRgba(z.meta.color, 0.10); c.fill();
    });
  }

  }
  // 2) 线路：白色衬线 + 线路色，全部横平竖直 / 45°
  const lines = sc.lines.map((l, i) => ({ ...l, color: schemColor(cityId, l, i), poly: l.pts.slice() }));
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  const pathOf = (pts) => { c.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); };
  lines.forEach(l => {
    const pts = l.loop ? l.poly.concat([l.poly[0]]) : l.poly;
    pathOf(pts); c.strokeStyle = 'rgba(252,249,241,0.96)'; c.lineWidth = lw + 2.4; c.stroke();
    pathOf(pts); c.strokeStyle = l.color; c.lineWidth = lw; c.stroke();
  });
  c.restore();

  // 3) 车站：沿线路等距的小圆点
  lines.forEach(l => {
    const pts = l.loop ? l.poly.concat([l.poly[0]]) : l.poly;
    schemAlong(pts, l.n).forEach(p => {
      const q = P(p);
      c.beginPath(); c.arc(q[0], q[1], dotR, 0, Math.PI * 2);
      c.fillStyle = '#fdfaf2'; c.fill();
      c.lineWidth = Math.max(1, lw * 0.42); c.strokeStyle = l.color; c.stroke();
    });
  });

  // 4) 换乘点：共享顶点 + 线路交点，去重后画一枚小环
  const hubs = [];
  const addHub = (p) => { if (p && !hubs.some(h => dist(h[0],h[1],p[0],p[1]) < 0.85)) hubs.push(p); };
  const polys = lines.map(l => l.loop ? l.poly.concat([l.poly[0]]) : l.poly);
  polys.forEach(A => polys.forEach(B => { if (A === B) return; A.forEach(a => B.forEach(b => { if (Math.abs(a[0]-b[0])<0.01 && Math.abs(a[1]-b[1])<0.01) addHub(a); })); }));
  for (let i = 0; i < polys.length; i++) for (let j = i+1; j < polys.length; j++) {
    const A = polys[i], B = polys[j];
    for (let m = 0; m < A.length-1; m++) for (let k = 0; k < B.length-1; k++) addHub(schemSegInter(A[m],A[m+1],B[k],B[k+1]));
  }
  hubs.forEach(h => {
    const q = P(h);
    c.beginPath(); c.arc(q[0], q[1], hubR, 0, Math.PI * 2);
    c.fillStyle = '#fcf8ed'; c.fill();
    c.lineWidth = 1.1; c.strokeStyle = 'rgba(28,48,45,0.85)'; c.stroke();
  });

  // 5) 重点站名（少量、避让）
  if (sc.labels) {
    const fs = clamp(unit * 0.82, 7.2, 10.5), taken = [];
    c.save();
    c.font = `600 ${fs.toFixed(1)}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    sc.labels.forEach(([gx, gy, name, dx, dy]) => {
      const q = P([gx + dx, gy + dy]);
      const tw = c.measureText(name).width;
      const box = [q[0]-2, q[1]-fs*0.68, q[0]+tw+2, q[1]+fs*0.68];
      if (box[0] < 3 || box[2] > cw-3 || box[1] < 3 || box[3] > ch-10) return;
      if (taken.some(t => box[0]<t[2] && box[2]>t[0] && box[1]<t[3] && box[3]>t[1])) return;
      taken.push(box);
      c.lineWidth = 2.6; c.strokeStyle = 'rgba(250,246,238,0.95)'; c.strokeText(name, q[0], q[1]);
      c.fillStyle = '#243a35'; c.fillText(name, q[0], q[1]);
    });
    c.restore();
  }

  // 6) 端点号牌：小圆角方牌，像真实地铁图那样标出线号
  const badges = [];
  lines.forEach(l => {
    const ends = l.loop ? [[l.poly[0], l.poly[1]]] : [[l.poly[0], l.poly[1]], [l.poly[l.poly.length-1], l.poly[l.poly.length-2]]];
    ends.forEach(([pt, from]) => {
      if (!pt || !from) return;
      const dx = pt[0]-from[0], dy = pt[1]-from[1], n = Math.hypot(dx,dy) || 1;
      const q = P([pt[0]+dx/n*0.85, pt[1]+dy/n*0.85]);
      const r = clamp(unit * 0.40, 4.6, 7.0);
      if (q[0]<r+2 || q[0]>cw-r-2 || q[1]<r+2 || q[1]>ch-r-2) return;
      if (badges.some(b => Math.abs(b[0]-q[0]) < r*2.1 && Math.abs(b[1]-q[1]) < r*2.1)) return;
      badges.push(q);
      c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI * 2);
      c.fillStyle = l.color; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(253,249,241,0.96)'; c.stroke();
      c.fillStyle = '#fffaf0'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${Math.max(6.5, r * 0.92).toFixed(1)}px "PingFang SC","Microsoft YaHei",sans-serif`;
      c.fillText(l.no, q[0], q[1] + 0.3);
    });
  });

  // 7) 自由地图：可亲手建站的位置（虚线圆环 + 十字）
  if (sc.buildSpots) {
    c.save();
    sc.buildSpots.forEach(g => {
      const q = P(g), r = dotR + 2.6;
      c.strokeStyle = 'rgba(253,249,240,0.95)'; c.lineWidth = 2.6;
      c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI*2); c.stroke();
      c.strokeStyle = 'rgba(41,60,54,0.85)'; c.lineWidth = 1.2; c.setLineDash([2,2]);
      c.beginPath(); c.arc(q[0], q[1], r, 0, Math.PI*2); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(q[0]-2,q[1]); c.lineTo(q[0]+2,q[1]);
      c.moveTo(q[0],q[1]-2); c.lineTo(q[0],q[1]+2); c.stroke();
    });
    c.restore();
  }

  // 8) 底部渐隐，便于叠放卡片文字
  const foot = c.createLinearGradient(0, ch*0.78, 0, ch);
  foot.addColorStop(0, 'rgba(245,239,228,0)'); foot.addColorStop(1, 'rgba(244,238,226,0.42)');
  c.fillStyle = foot; c.fillRect(0, ch*0.78, cw, ch*0.22);
}

// 成都中央城区。分片由 tools/detail-tiles.cjs 从相同矢量画法离线导出。
const centralGrid={x:456,y:248,w:192,h:160,cols:3,rows:4,scale:6};
const centralCache=new Map();
function drawCentralDetail(c,tl){
  const z=cam.zoom,d=view.dpr,px=z*d;
  if(bgKeyFor(G.cityId)!=='chengdu'||px<=2.25||z<1.6){
    centralCache.clear();return;
  }
  const {x,y,w,h,cols,rows}=centralGrid;
  const left=tl.x+z*x,top=tl.y+z*y;
  // 整像素共享边界，不让两张半透明边缘叠出细缝。平移时只保留一小圈余量。
  c.save();c.resetTransform();
  c.globalAlpha=Math.min(1,(px-2.25)/.7);
  c.imageSmoothingQuality='low';
  for(let i=0;i<cols*rows;i++){
    const a=left+(i%cols)*w*z,b=top+Math.floor(i/cols)*h*z;
    if(a>view.w+64||b>view.h+64||a+w*z< -64||b+h*z< -64){
      centralCache.delete(i);continue;
    }
    let tile=centralCache.get(i);
    if(!tile){
      const image=new Image();
      tile={image,ready:false};
      centralCache.set(i,tile);
      image.decoding='async';
      image.src='assets/central/'+i+'.webp';
      image.decode().then(()=>{
        if(centralCache.get(i)!==tile)return;
        tile.ready=true;baseViewCache.key=null;
      }).catch(()=>{ /* 离线素材缺失时仍显示原有底图。 */ });
    }
    if(!tile.ready)continue;
    const u=Math.round(a*d),v=Math.round(b*d);
    c.drawImage(tile.image,u,v,Math.round((a+w*z)*d)-u,Math.round((b+h*z)*d)-v);
  }
  c.restore();
}
