'use strict';
// 地标局部坐标。日景、夜灯和积雪分别缓存，放大时仍保留屋瓦和窗格。
const sights=[
  ['钟楼老街',2329,2041,182,120,'clock'],
  ['大学城体育场',2034,2406,174,116,'college'],
  ['水乡廊桥',3518,3425,223,105,'canal'],
  ['金融街双塔',2634,1923,99,85,'towers'],
  ['云栖南站',2495,2862,162,105,'station'],
  ['集装箱码头',4194,2024,146,119,'dock'],
  ['云栖剧院',2764,1978,96,66,'arts']
];
const sightAngles={clock:-.12,college:-.12,canal:-.32,towers:-.12,dock:-.1,arts:-.12,station:0};
const sightMenu=$('#sights');
sightMenu.innerHTML='<option value="">地标导览 · 放大街景</option>'+sights.map(([name],i)=>`<option value="${i}">${name}</option>`).join('');
sightMenu.onchange=()=>{
  const s=sights[sightMenu.value];if(!s)return;
  clearSelection();focusWorld(s[1],s[2]-12,2.6);sightMenu.value='';sightMenu.blur();
};
function inSight(x,y){
  return sights.some(([,a,b,w,h,k])=>{
    const t=sightAngles[k],u=(x-a)*Math.cos(t)+(y-b)*Math.sin(t),v=(y-b)*Math.cos(t)-(x-a)*Math.sin(t);
    return (Math.abs(u)<w*.5+4&&Math.abs(v)<h*.5+4)
      ||(k==='towers'&&Math.abs(u)<36&&v<0&&v>-78);
  });
}
function hiddenRoad(x,y){
  return inSight(x,y)||PLANNER_ZONES.some(z=>z.type==='airport'&&Math.abs(x-z.cx)<132&&Math.abs(y-z.cy)<101)
    ||x>coastX(y)-150||distToPolyline(x,y,[[700,760],[1900,3700],[2500,2860],[3250,2300],[4000,2360],[4350,2210]])<14;
}
const sightArt=new Map();
function makeSight([,cx,cy,w,h,kind]){
  const rng=mulberry32(cx*317+cy),scale=3;
  const layers=Array.from({length:3},()=>{
    const canvas=document.createElement('canvas');
    canvas.width=(w+40)*scale;canvas.height=(h+100)*scale;
    const p=canvas.getContext('2d');p.scale(scale,scale);p.translate(w/2+20,h/2+85);
    p.lineCap='round';p.lineJoin='round';return p;
  });
  const [c,l,s]=layers;
  const rect=(x,y,a,b,col,r=0,p=c)=>{p.fillStyle=col;p.beginPath();p.roundRect(x,y,a,b,r);p.fill()};
  const oval=(x,y,a,b,col,p=c)=>{p.fillStyle=col;p.beginPath();p.ellipse(x,y,a,b,0,0,Math.PI*2);p.fill()};
  const path=(pts,col,n=0,p=c)=>{
    p.beginPath();for(const [a,b] of pts)p.lineTo(a,b);
    if(n){p.strokeStyle=col;p.lineWidth=n;p.stroke()}else{p.fillStyle=col;p.fill()}
  };
  function lamp(x,y,color='#ffd168'){
    const glow=l.createRadialGradient(x,y,0,x,y,7);
    glow.addColorStop(0,color+'b8');glow.addColorStop(1,color+'00');
    oval(x,y,7,7,glow,l);oval(x,y,.85,.85,'#fff2ba',l);
  }
  function tree(x,y){
    const r=2+rng()*2.3;
    oval(x+2,y+2,r*1.15,r,'#28453842');
    oval(x,y,r,r,'#45765f');oval(x-.5,y-.7,r*.86,r*.86,pick(['#7ba052','#92aa55','#519273','#c69e42'],rng));
    oval(x-1,y-1,r*.48,r*.52,'#d6eaa65a');oval(x-.6,y-.7,r*.76,r*.62,'#ebf8ffaf',s);
  }
  function house(x,y,a,b,col){
    rect(x+2,y+3,a,b,'#15373746',1);rect(x,y+2,a,b,'#f9ecd4');
    rect(x,y,a,b,col);rect(x,y,a,b*.47,'#fff1cc36');
    for(let i=1;i<a;i+=1.9)rect(x+i,y,.32,b,'#2b32393b');
    path([[x,y+b*.5],[x+a,y+b*.5]],'#f8e6bc',.75);
    for(let i=1;i<a-1;i+=3){
      rect(x+i,y+b,1.7,1.5,'#6f584a');
      if(rng()>.4)rect(x+i,y+b,1.7,1.3,'#ffd572',0,l);
    }
    rect(x+.3,y+.2,a-.6,b*.91,'#f5fbffdf',.6,s);
    rect(x,y+b*.45,a,.7,'#ffffff',0,s);
  }
  const tile=()=>pick(['#465963','#657174','#716761','#865649','#59696a'],rng);
  rect(-w/2-1,-h/2-1,w+2,h+2,'#e5dcc5',2);
  rect(-w/2,-h/2,w,h,kind==='college'?'#99b67e':kind==='canal'?'#c9c6a6':'#dfd4bc',2);
  for(let y=-h/2+1;y<h/2;y+=4)rect(-w/2,y,w,.38,'#8c80561e');
  for(let j=0;j<38;j++){
    const x=(rng()-.5)*(w-4),y=(rng()<.5?-1:1)*(h/2-2);
    if(kind!=='dock'&&kind!=='station')tree(x,y);
  }
  for(let i=0;i<120;i++)rect((rng()-.5)*(w-6),(rng()-.5)*(h-6),2,1,'#fff9e747');
  for(let x=-w/2+5;x<w/2-3;x+=9){tree(x,h/2-4);if(x%3)lamp(x,h/2-2)}
  if(kind==='clock'){
    for(const x of [-85,-46,-6]){
      for(const y of [-55,-19,20]){
        const a=27+rng()*6;
        if(x===-46&&y===-19){
          rect(x,y,a,29,'#9daf74',3);
          oval(x+15,y+12,10,8,'#77b2ad');
          for(let j=0;j<6;j++)tree(x+j*5,y+24);
          path([[x+5,y+19],[x+25,y+6]],'#ede0be',2);
          continue;
        }
        if((x===-6&&y===-55)||(x===-85&&y===20)){
          house(x,y,a*.45,23,tile());house(x+a*.55,y+3,a*.41,21,tile());
          for(let j=0;j<3;j++)tree(x+4+j*8,y+28);
          continue;
        }
        rect(x,y,a,29,'#f5e4c2',1);
        house(x,y,a,8,tile());house(x,y+9,6,11,tile());
        house(x+a-6,y+9,6,11,tile());tree(x+a*.46,y+14);
        house(x,y+21,a*.55,6,tile());house(x+a*.65,y+21,a*.35,6,tile());
        for(let j=0;j<3;j++)rect(x+j*7,y+29,5,2.3,pick(['#b75137','#eac578','#397f78'],rng));
        lamp(x+a-2,y+30);
      }
    }
    for(let y=-52;y<46;y+=8){tree(32,y);tree(83,y)}
    rect(38,-48,39,95,'#f0e0be',3);
    for(let y=-46;y<46;y+=5)rect(38,y,39,.35,'#bda988');
    rect(40,-8,34,34,'#a4947c',1);
    for(let i=0;i<5;i++)rect(49,26+i*1.6,16,1,'#fff3d8');
    for(let i=0;i<3;i++){
      const y=14-i*14,r=17-i*2.8;
      rect(57-r*.72,y-11,r*1.44,13,'#983f2d');
      for(let j=-2;j<=2;j++)rect(56+j*r*.28,y-9,2,10,'#f0ba6d');
      path([[57-r,y-8],[57-r*.55,y-16],[57+r*.55,y-16],[57+r,y-8],[57,y-5]],'#304b50');
      const eave=[[57-r,y-9],[57-r*.7,y-7],[57,y-6],[57+r*.7,y-7],[57+r,y-9]];
      path(eave,'#f4c779',1);path(eave,'#ffbd55',1,l);path(eave,'#f8fcff',4,s);
    }
    oval(57,-1,4.3,4.3,'#f9e6ba');path([[55,-2],[57,-1],[57,-4]],'#374b43',.8);
    path([[45,-29],[57,-40],[69,-29]],'#304b50');lamp(57,-39);
    path([[45,-29],[57,-40],[69,-29]],'#ffffff',2,s);
    for(let i=0;i<3;i++){
      const y=14-i*14,r=17-i*2.8;
      for(let j=-4;j<=4;j++)path([[57+j*r*.11,y-15],[57+j*r*.2,y-8]],'#68817c',.55);
    }
  }else if(kind==='college'){
    rect(-81,-52,161,99,'#75995d',5);
    for(const y of [-35,34])for(const x of [-72,-28,15,58]){
      house(x-7,y-4,25+rng()*7,9,'#b25a42');
      if(rng()<.55)house(x-7,y-7,6,16,'#994838');
      tree(x-11,y+2);
    }
    for(const x of [-4,72])rect(x,-51,3,98,'#e5d9b8');
    for(let j=0;j<5;j++)rect(-70+j*9,7,7,2,'#ebe2c6');
    for(const y of [-22,23]){rect(-84,y,167,3,'#e7d9b0');for(let x=-74;x<80;x+=8)tree(x,y)}
    rect(-73,-18,61,36,'#dce5da',18);rect(-70,-15,55,30,'#ae5342',15);
    for(let i=0;i<4;i++){c.strokeStyle='#fee3be';c.lineWidth=.45;c.beginPath();c.roundRect(-69+i,-14+i,53-i*2,28-i*2,14-i);c.stroke()}
    rect(-59,-10,33,20,'#4b946f');
    for(let i=0;i<6;i++)rect(-59+i*5.5,-10,2.75,20,'#83ad6a');
    c.strokeStyle='#fffbe4';c.strokeRect(-58,-9,31,18);c.strokeRect(-58,-9,15.5,18);
    c.beginPath();c.arc(-42.5,0,3,0,Math.PI*2);c.stroke();
    rect(-70,-17,55,34,'#f7fcff96',16,s);
    for(let x of [-67,-17])for(let y of [-15,15])lamp(x,y);
    rect(4,-18,62,36,'#d8ccad');house(7,-16,56,11,'#9f4839');
    house(8,-4,9,19,'#9f4839');house(54,-4,9,19,'#9f4839');
    for(let i=0;i<8;i++)rect(22+i*3.6,-6,1.7,5,'#ffefcd');
    oval(35,8,7,5,'#63aeb0');lamp(35,8);
  }else if(kind==='canal'){
    const channel=Array.from({length:48},(_,i)=>[i*4.7-110,Math.sin(i*.15)*8]);
    for(const [col,n] of [['#f6e4bd',34],['#887960',24],['#488f96',21],['#65b4af',16]])path(channel,col,n);
    for(let i=0;i<50;i++){const [x,y]=pick(channel,rng);rect(x,y+rng()*14-7,3,.5,'#effcf3ac')}
    for(let x=-105;x<100;x+=21){
      house(x,-49,15+rng()*4,8,tile());
      if(rng()<.6)house(x,35,16,8,tile());
      tree(x+9,-36);
    }
    for(const dir of [-1,1])for(let x=-107;x<99;){
      const a=9+rng()*10,y=Math.sin((x+110)*.15/4.7)*8+dir*25-6;
      house(x,y,a,12,pick(['#3f555a','#55636b','#657076'],rng));
      if(rng()<.65)tree(x,y+6-dir*10);
      lamp(x+4,y+6-dir*11);x+=a+1.5+rng()*3;
    }
    for(let x of [-69,5,72]){
      const y=Math.sin((x+110)*.15/4.7)*8;
      rect(x-5,y-17,10,34,'#e8d6ad',1);
      for(let j=-15;j<17;j+=2)rect(x-5,y+j,10,.45,'#9e8963');
      for(const dx of [-5,5]){rect(x+dx,y-17,1.3,34,'#974933');lamp(x+dx,y-16)}
      if(x===5)house(x-7,y-6,14,12,'#5a6260');
    }
  }else if(kind==='towers'){
    for(const [x,y,a,b] of [[-26,12,24,70],[13,24,29,96],[36,10,14,46]]){
      rect(x-a/2+6,y-b+7,a,b,'#233e4f40');
      const g=c.createLinearGradient(x-a/2,0,x+a/2,0);
      g.addColorStop(0,'#387482');g.addColorStop(.55,'#8bcbce');g.addColorStop(.61,'#345977');g.addColorStop(1,'#254a63');
      rect(x-a/2,y-b,a,b,g,2);
      for(let j=3;j<b;j+=3.5){
        rect(x-a/2,y-j,a,.7,'#def6fa9c');
        for(let k=1;k<a-2;k+=3)if(rng()<.52)rect(x-a/2+k,y-j,1.8,1.3,rng()<.7?'#9af3ff':'#ffe59b',0,l);
      }
      for(let dx of [-a/2,0,a/2])rect(x+dx,y-b,1,b,'#7ceeef',0,l);
      oval(x,y-b,a*.5,4,'#d8eeec');oval(x,y-b,a*.5,4,'#ffffff',s);lamp(x,y-b);
    }
  }else if(kind==='station'){
    c.save();c.rotate(-.78);
    for(let y=-24;y<=24;y+=8){
      rect(-65,y,130,5,'#807d74');
      for(let k=-65;k<65;k+=3)rect(k,y,1,5,'#564d49');
      for(let k of [1,4])rect(-65,y+k,130,.6,'#e6e4d9');
      if(y%16===0){rect(-52,y,98,4,'#f6f5ea',2);rect(-49,y+1,92,1.4,'#2e6279')}
    }
    c.restore();
    for(let i=0;i<5;i++){
      const x=-49+i*20;
      rect(x,-24,19,40,'#446979',3);rect(x,-25,17,38,'#a2cbd1',3);
      for(let j=0;j<9;j++)rect(x,-24+j*4,17,.9,'#f8ffff');
      rect(x,-24,15,37,'#edf6ff',2,s);lamp(x,15);
    }
    rect(-54,12,108,7,'#315368');rect(-56,10,112,4,'#eeeade');
    for(let x=-50;x<53;x+=6)rect(x,13,1,6,'#ffeecc');
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        tree(side*68,-19+j*10);
        rect(side*60-4,-14+j*8,8,4,'#f1e6c9',1);
      }
    }
    for(let j=0;j<7;j++)rect(-48,21+j*1.6,96,.7,'#fbedd7');
  }else if(kind==='dock'){
    rect(-72,-58,144,116,'#9ca4a0',3);
    for(let j=-2;j<=2;j++)for(let i=-5;i<4;i++){
      const x=i*11,y=j*21;
      rect(x-8,y-7,10,15,pick(['#a94432','#dda433','#2c7178','#475b74'],rng));
      for(let k=0;k<4;k++)rect(x-7+k*2,y-7,.55,15,'#fff3ce69');
      rect(x-8,y-7,10,13,'#ffffff',0,s);
    }
    for(const y of [-38,0,38]){
      path([[34,y],[44,y-25],[61,y],[34,y]],'#d65a2e',3);
      path([[23,y-21],[68,y-21]],'#f1a344',4);lamp(68,y-21);
      path([[44,y-24],[68,y-21],[68,y-6]],'#4f5f66',.9);
    }
  }else{
    oval(0,0,44,27,'#67aaae');
    for(let j=-1;j<=1;j++){
      const x=j*20,y=Math.abs(j)*9;
      const shell=[[x-15,y+10],[x-8,y-18],[x+8,y-24],[x+15,y+10]];
      path(shell,'#f6ebd0');path(shell,'#ffffff',0,s);path(shell,'#87ffff',1,l);
      for(let k=0;k<7;k++)path([[x-15+k*5,y+10],[x+8,y-24]],'#a4b8b5',.7);
    }
  }
  return layers.map(p=>p.canvas);
}
function drawSights(c,lights,nf=0){
  for(const sight of sights){
    const [,x,y,w,h,key]=sight,p=worldToScreen(x,y),z=cam.zoom;
    if(p.x< -180*z||p.x>view.w+180*z||p.y< -160*z||p.y>view.h+160*z)continue;
    if(!sightArt.has(key))sightArt.set(key,makeSight(sight));
    const art=sightArt.get(key),depth=G.snow[climateAt(x,y)];
    c.save();c.translate(p.x,p.y);c.scale(z,z);c.rotate(sightAngles[key]);
    const show=i=>c.drawImage(art[i],-w/2-20,-h/2-85,w+40,h+100);
    if(lights){c.globalCompositeOperation='screen';c.globalAlpha=nf;show(1)}
    else{show(0);if(depth>0){c.globalAlpha=Math.min(.94,depth/5);show(2)}}
    c.restore();
  }
}
