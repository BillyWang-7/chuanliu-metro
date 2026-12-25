'use strict';

const urbanAreas=[
  // 中心、东西半径、南北半径、街道偏转、街坊尺度
  [2520,2160,777,692,-.12,96],[4025,2250,307,617,.13,100],
  [3550,3310,410,364,-.32,106],[2060,910,245,178,.17,92],
  [2870,4490,226,178,.11,89],[960,3250,222,161,-.24,82],
  [540,650,199,144,.25,85],[1830,3540,165,128,-.28,80],
  [1170,4100,159,130,.18,76],[2520,4700,180,124,-.14,81]
];
function urbanType(x,y,rng){
  const d=(a,b)=>Math.hypot(x-a,y-b);
  if(rng()<.09)return 3;
  if(x>3900&&y<2150)return 4;
  if(d(3510,3450)<260)return 0;
  if(d(2400,2070)<179 || d(3520,3460)<146)return 0;
  if(d(2760,2010)<238 || d(2460,2590)<155 || d(4010,2360)<190)return 2;
  if(d(2100,2410)<170)return 3;
  return rng()<.17?0:1;
}
// 道路、楼体和夜景共用街坊坐标。只缓存有建筑的组团灯光。
const boroughLights=[];
function paintBoroughs(c){
  const rng=mulberry32(320643),air=PLANNER_ZONES.filter(z=>z.type==='airport');
  boroughLights.length=0;
  const disk=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  };
  function tree(x,y){
    const r=1.7+rng()*2.9;
    registerRoof(c,x-.6,y-.75,r*1.55,r*1.38,true);
    disk(x+1.6,y+1.9,r,'#334a4244');
    disk(x,y,r,pick(['#518569','#649261','#88a452','#4e8978','#afaa54'],rng));
    disk(x-.6,y-.85,r*.69,'#e0ef863f');
  }
  for(const [cx,cy,rx,ry,angle,step] of urbanAreas){
    const tile=document.createElement('canvas');
    tile.width=2*(rx+125);tile.height=2*(ry+125);
    const l=tile.getContext('2d');
    l.translate(tile.width/2,tile.height/2);
    boroughLights.push({cx,cy,angle,tile});
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const world=(u,v)=>[cx+u*cos-v*sin,cy+u*sin+v*cos];
    const free=(x,y)=>{
      if(inSight(x,y)||!dryLand('yunqi',x,y)||air.some(a=>Math.hypot(a.cx-x,a.cy-y)<112))return false;
      for(const [a,b,w,h,t] of ringRoads){
        const dx=x-a,dy=y-b;
        if(Math.abs(Math.hypot((dx*Math.cos(t)+dy*Math.sin(t))/w,(dy*Math.cos(t)-dx*Math.sin(t))/h)-1)*h<13)return false;
      }
      return !arterials.some(p=>distToPolyline(x,y,p)<12);
    };
    c.save();c.translate(cx,cy);c.rotate(angle);
    for(let top=-ry;top<ry;){
      const h=step*(.6+rng()*.55),v=top+h/2;
      top+=h;
      for(let left=-rx-rng()*40;left<rx;){
        const w=step*(.68+rng()*.98),u=left+w/2;
        left+=w;
        const edge=(u/rx)**2+(v/ry)**2;
        if(edge>1.07+rng()*.11)continue;
        const [x,y]=world(u,v);
        if(isOcean(x,y)||air.some(a=>Math.hypot(a.cx-x,a.cy-y)<94))continue;
        const type=urbanType(x,y,rng),park=type===3,office=type===2,old=type===0;
        const sparse=Math.max(0,(edge-.6)*1.5);
        c.save();c.translate(u,v);l.save();l.translate(u,v);
        c.fillStyle='#faf4de';c.fillRect(-w/2,-h/2,w,h);
        c.fillStyle=park?'#aaca8b':office?'#c9d4c9':old?'#e3ceb0':pick(['#c5d3ad','#ced5b3','#d8d7b8'],rng);
        c.beginPath();c.roundRect(-w/2+2.7,-h/2+2.7,w-5.4,h-5.4,5);c.fill();
        if(type===4){
          for(let k=-1;k<=1;k++){
            const b=k*h*.28;
            drawRoofBuilding(c,0,b,w*.7,h*.19,0,['#83989e','#bcc7bc','#8499ac'],rng);
            c.fillStyle='#ebf1dba0';
            for(let i=-w*.3;i<w*.32;i+=6)c.fillRect(i,b-h*.09,1.5,h*.18);
          }
        }else if(park){
          for(let k=0;k<w*h/95;k++)tree((rng()-.5)*(w-13),(rng()-.5)*(h-13));
          c.beginPath();c.moveTo(-w/2,h*.2);c.bezierCurveTo(0,-h*.5,-w*.18,h*.55,w/2,-h*.15);
          c.strokeStyle='#f8ebc1';c.lineWidth=3;c.stroke();
          const feature=rng();
          if(feature<.35){
            c.save();c.rotate((rng()-.5)*.89);
            const r=Math.min(w,h)*.29;
            c.beginPath();c.moveTo(-r,0);
            c.bezierCurveTo(-r,-r*1.2,-r*.3,r*.2,r*.5,-r*.73);
            c.bezierCurveTo(r*1.4,-r*.9,r*1.35,r*.5,r*.34,r*.42);
            c.bezierCurveTo(-r*.3,r*.33,-r*.95,r*1.1,-r,0);
            c.fillStyle='#5aadb0';c.fill();c.stroke();
            c.fillStyle='#fff6da80';for(let j=0;j<5;j++)c.fillRect((rng()-.5)*r,rng()*r*.25,4,.9);
            if(rng()<.55)street(c,[-4,-r*.55],[2,r*.62],2);
            c.restore();
          }else if(feature<.74){
            disk(0,0,15,'#ebe1bd');
            if(feature<.47)drawPagoda(c,0,6,.56);
            else {
              disk(0,0,10,'#7fbabd');disk(0,0,6,'#b8e1d8');disk(0,0,2,'#fff8db');
              street(c,[0,10],[0,h/2],3);
            }
          }else{
            c.beginPath();c.roundRect(-24,-14,48,28,13);c.fillStyle='#ba755c';c.fill();
            c.fillStyle='#86aa65';c.fillRect(-16,-10,32,20);
            c.strokeStyle='#fffce4';c.lineWidth=.8;c.strokeRect(-16,-10,32,20);c.strokeRect(-16,-10,16,20);
          }
        }else{
          // 半数院落沿纵向小街分割，建筑仍保持一致的日照方向。
          const vertical=rng()<.39,across=vertical?h:w,along=vertical?w:h;
          const rows=Math.max(2,Math.round(along/(old?17:office?39:27)));
          const courtyard=rng()<.28;
          if(courtyard){
            disk(0,0,Math.min(w,h)*.27,'#94b780');
            for(let j=0;j<16;j++)tree((rng()-.5)*w*.36,(rng()-.5)*h*.32);
          }
          const palette=pick(office?['slate','teal','cobalt']:['sand','slate','sand','coral'],rng);
          for(let j=0;j<rows;j++){
            const base=(j+.5)*(along-10)/rows-along/2+5;
            const cols=Math.max(2,Math.round(across/((old?17:office?34:28)*(.85+.36*rng()))));
            const pitch=(across-10)/cols;
            const curb=base-(along-10)/rows/2;
            if(j>0){
              const end=rng()<.35?.29:.5;
              if(vertical)street(c,[curb,-h/2],[curb,h*end],1.35);
              else street(c,[-w/2,curb],[w*end,curb],1.35);
            }
            for(let i=0;i<cols;i++){
              const pos=(i+.5)*pitch-across/2+5;
              const a=(vertical?base:pos)+rng()*3-1.5,b=(vertical?pos:base)+rng()*4-2;
              if(courtyard&&Math.hypot(a/w,b/h)<.22)continue;
              if(!free(...world(u+a,v+b))||rng()<sparse+.07){
                for(let k=0;k<5;k++)tree(a+(rng()-.5)*pitch,b+(rng()-.5)*12);
                continue;
              }
              const bw=(vertical?(along-10)/rows:pitch)*(.51+.32*rng());
              const d=Math.min((vertical?pitch:(along-10)/rows)*(.42+.26*rng()),office?19:14);
              const height=old?0:office?15+40*rng():5+17*rng();
              if(old){
                drawRoofBuilding(c,a,b,bw,d,0,cy>3000?['#54676a','#748484','#45585e']:['#a05d45','#7a7980','#c4835e','#62767c'],rng);
                if(rng()<.55)drawRoofBuilding(c,a-bw*.34,b+d*.45,bw*.31,d*.68,0,['#83665b','#597073'],rng);
                c.fillStyle='#ffedcda8';c.fillRect(a-bw/2,b,bw,.9);
              }else{
                const skin=rng()<.72?palette:pick(office?['teal','slate','jade']:['sand','coral','slate'],rng);
                drawOblique(c,a,b,bw,d,height,GLASS_PALETTES[skin],{rng});
                const roofX=a-height*.24,roofY=b-height*.58;
                c.fillStyle='#394d5659';c.fillRect(roofX-bw*.24,roofY-d*.22,bw*.55,d*.54);
                c.fillStyle=office?'#cce2df':'#f9e6c3';c.fillRect(roofX-bw*.31,roofY-d*.36,bw*.54,d*.51);
                if(office&&rng()<.44){
                  c.fillStyle='#516f7a';c.fillRect(roofX,roofY-9,1,9);
                  l.fillStyle='#ff8558';l.fillRect(roofX-1,roofY-9,2,2);
                }
              }
              const light=l.createRadialGradient(a,b,0,a,b,16);
              light.addColorStop(0,office?'#4bcaff6e':'#ffad474f');light.addColorStop(1,'#ffbf4200');
              l.fillStyle=light;l.fillRect(a-16,b-16,32,32);
              l.fillStyle=office?'#9ee8ff':'#ffda78';
              for(let floor=0;floor<=height*.54;floor+=3.5)
                for(let win=1;win<bw-1;win+=4)if(rng()<.58)
                  l.fillRect(a-bw/2+win-floor*.41,b+d/2-floor,2.1,1.65);
              if(office){l.fillStyle='#77deff';l.fillRect(a-height*.24-bw/2,b-height*.58+d/2,bw,1.3)}
              tree(a+pitch*.41,b+4);
            }
          }
        }
        for(let a=-w/2+6;a<w/2-2;a+=10){
          tree(a,h/2-5);
          if(free(...world(u+a,v+h/2))){l.fillStyle='#ffc96c';l.fillRect(a,h/2-2,2.7,2)}
        }
        l.restore();c.restore();
      }
    }
    c.restore();
  }
}
function paintWaterfront(c){
  const t=terrainFor('yunqi'),rng=mulberry32(9291);
  c.save();c.lineCap='round';c.lineJoin='round';
  t.rivers.forEach((r,i)=>{
    for(const [width,col] of [[74,'#84b57b'],[58,'#c4d593'],[46,'#f7edcd'],[39,'#398e9a'],[35,'#5cb9c0'],[23,'#64c4c6']]){
      c.beginPath();r.forEach(([x,y])=>c.lineTo(x,y));c.lineWidth=width*(i?.48:1);c.strokeStyle=col;c.stroke();
    }
    for(let j=1;j<r.length;j++){
      const [x,y]=r[j-1],dx=r[j][0]-x,dy=r[j][1]-y,len=Math.hypot(dx,dy);
      c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
      for(let a=0;a<len;a+=8){
        for(const side of [-1,1]){
          const b=(i?15:30)*side+rng()*6-3;
          c.fillStyle=pick(['#468766','#387657','#7aa257','#dcae4a'],rng);
          c.beginPath();c.arc(a,b,2+rng()*4,0,Math.PI*2);c.fill();
        }
        if(rng()<.42){c.fillStyle='#ffffff85';c.fillRect(a,(rng()-.5)*(i?9:22),3+rng()*10,1.1)}
      }
      c.restore();
    }
  });
  t.lakes.forEach(l=>{
    for(const [pad,col] of [[12,'#8eb475'],[6,'#faf2d5'],[0,'#62bec3'],[-12,'#52a9b9']]){
      c.beginPath();c.ellipse(l.cx,l.cy,l.rx+pad,l.ry+pad,0,0,Math.PI*2);c.fillStyle=col;c.fill();
    }
  });
  c.restore();
}
const ringRoads=[[2530,2100,335,260,-.12,9],[2530,2170,662,561,-.12,12],[4000,2230,234,396,.08,8],[3510,3320,281,211,-.3,8]];
const arterials=[
    [[1510,2220],[2060,2145],[2380,2105],[2710,2062],[3230,1990],[3490,2015],[3910,2210],[4220,2300]],
    [[2520,1260],[2530,1530],[2542,1920],[2610,2440],[2550,2870],[2590,3290]],
    [[1860,2640],[2080,2490],[2320,2320],[2500,2160],[2760,1880],[2900,1710]],
    [[2070,1600],[2300,1850],[2700,2260],[3040,2560],[3540,2920],[3800,3310]]
  ];
function paintBoulevards(c){
  c.save();c.lineCap='round';c.lineJoin='round';
  const draw=(w)=>{
    for(const [width,col] of [[w+6,'#46595a50'],[w+3,'#fff9dc'],[w,'#c6aa76'],[w-2,'#f8dfad'],[1.4,'#ac9c79']]){
      c.lineWidth=width;c.strokeStyle=col;c.stroke();
    }
    c.setLineDash([4,5]);c.lineWidth=.85;c.strokeStyle='#fffbe8';c.stroke();c.setLineDash([]);
  };
  for(const [x,y,rx,ry,a,w] of ringRoads){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);draw(w);
  }
  for(const road of arterials){
    c.beginPath();road.forEach(([x,y])=>c.lineTo(x,y));draw(7);
  }
  // 环路换道匝道和桥面伸缩缝。
  for(const [x,y] of [[2198,2129],[2860,2043],[2542,1841],[2593,2350],[1878,2155],[3180,1996]]){
    c.save();c.translate(x,y);c.rotate(-.12);
    for(const d of [1,-1]){
      c.beginPath();c.moveTo(-48*d,0);c.bezierCurveTo(-8*d,0,-15*d,42*d,2*d,28*d);
      c.bezierCurveTo(15*d,15*d,14*d,0,45*d,0);
      c.strokeStyle='#987e54';c.lineWidth=5;c.stroke();c.strokeStyle='#fff2cb';c.lineWidth=3.5;c.stroke();
    }
    c.restore();
  }
  // 城东工业码头与堆场。
  for(let i=0;i<5;i++){
    const y=1920+i*106,x=coastX(y)-66;
    c.save();c.translate(x,y);c.rotate(-.1);
    c.fillStyle='#b8b8a4';c.fillRect(-76,-39,160,78);
    for(let j=0;j<3;j++){
      c.fillStyle='#ddd9c8';c.fillRect(34,-34+j*25,93,14);
      c.fillStyle='#466472';c.fillRect(-67,-35+j*25,51,18);
      for(let k=0;k<7;k++){
        c.fillStyle=['#b95337','#4b807c','#e1a64a'][(k+j)%3];c.fillRect(-12+k*9,-32+j*25,7,15);
      }
    }
    c.restore();
  }
  c.restore();
}

// 沿街灯与窗光仅绘制可见部分，共用昼夜权重。
function cityLights(c,nf){
  if(!G.metro||nf<.12)return;
  c.save();
  const offset=worldToScreen(0,0);
  c.translate(offset.x,offset.y);c.scale(cam.zoom,cam.zoom);
  c.globalCompositeOperation='screen';c.globalAlpha=nf;
  // 避免地面的道路光带透过地标屋顶。
  c.beginPath();c.rect(0,0,5000,5000);
  for(const [,x,y,w,h,key] of sights){
    c.save();c.translate(x,y);c.rotate(sightAngles[key]);
    c.rect(-w/2,-h/2,w,h);
    if(key==='towers')c.rect(-35,-h/2-34,72,34);
    c.restore();
  }
  c.clip('evenodd');
  for(const [x,y,rx,ry,a,w] of ringRoads){
    c.beginPath();c.ellipse(x,y,rx,ry,a,0,Math.PI*2);
    c.lineWidth=w;c.strokeStyle='#ffae4d65';c.stroke();
    c.setLineDash([2,7]);c.strokeStyle='#ffe197';c.lineWidth=3;c.stroke();c.setLineDash([]);
  }
  for(const {cx,cy,angle,tile} of boroughLights){
    const p=worldToScreen(cx,cy),r=cam.zoom*Math.hypot(tile.width,tile.height)/2;
    if(p.x<-r||p.y<-r||p.x>view.w+r||p.y>view.h+r)continue;
    c.save();c.translate(cx,cy);c.rotate(angle);c.drawImage(tile,-tile.width/2,-tile.height/2);c.restore();
  }
  for(const road of arterials){
    c.beginPath();road.forEach(([x,y])=>c.lineTo(x,y));
    c.strokeStyle='#ffb44570';c.lineWidth=7;c.stroke();
    c.setLineDash([2,9]);c.lineWidth=2.5;c.strokeStyle='#fff5aa';c.stroke();c.setLineDash([]);
  }
  c.restore();
}
