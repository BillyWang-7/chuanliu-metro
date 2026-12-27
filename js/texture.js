'use strict';
const districtOrigins=[[608,368],[784,400],[772,736]];
function districtImage(c,i){
 const im=document.getElementById('texture'),[x,y]=districtOrigins[i];
 if(!im?.naturalWidth)return false;
 c.drawImage(im,0,768*i,1152,768,x,y,96,64);
 return true;
}
function paintDistrict(c,i){
 const r=mulberry32(376+i);
 c.save();
 const rect=(color,x,y,w,d)=>{c.fillStyle=color;c.fillRect(x,y,w,d)};
 const path=(pts,w,color)=>strokeSmooth(c,pts,color,w,{});
 const tree=(x,y,s)=>drawTree(c,x,y,s,TREE_PALETTES.jade,r);
 if(i===0){
  for(const [n,[l,t,u,b]] of courtBounds.entries()){
    const x=l-.4,y=t-.4,w=u-l+.8,h=b-t+.8;
    rect('#b9ad93',x,y,w-.25,h);
    rect(r()<.45?'#e3d6b9':'#d2c9b3',x+.32,y+.35,w-.9,h-.7);
    rect('#ede5cd',x+w*.5,y+3,.85,h-3);
    for(let k=0;k<4;k++)rect('#b9ac91',x+w*.5,y+4+k*1.45,.85,.12);
    if(n%2)tree(x+w*.40,y+5.5,1.35+r()*1.2);
    else{
     rect('#86afaa',x+w*.56,y+4.4,2,2.3);
     tree(x+w*.32,y+6.7,1.25);
    }
  }
  for(const [x,y,u,width] of [[624,391.7,690,3.15],[621,406.9,691,1.45],[623,422,684,2.1]]){
   path([[x,y],[u,y]],width,'#fbf1d8');
   for(let a=x+1;a<u;a+=2.1)rect('#d6c6a8',a,y-.88,.09,width*.77);
   for(let a=x+5;a<u;a+=8+r()*6){
    rect('#753628',a,y-.9,1.9,.45);rect('#cf4930',a+.1,y-.72,.48,.52);
    if(r()<.6)tree(a+1.8,y+.3,1.4+r()*.75);
   }
  }
  // 老茶铺旁的大树和竹篱给长巷留出不等距的停顿。
  for(const [x,y] of [[627,387],[629,385],[643,390],[658,389],[682,387],[684,385],[686,389],[623,401],[642,404],[672,402],[678,405],[691,413],[662,417],[632,418]]){
   tree(x,y,1.55+r()*1.35);
  }
  for(const [x,y] of [[646,388],[651,389],[682,390],[639,403],[642,401],[687,403]]){
   c.fillStyle='#68442866';c.beginPath();c.arc(x+.4,y+.4,1.16,0,Math.PI*2);c.fill();
   for(let n=0;n<8;n++){c.beginPath();c.moveTo(x,y);c.arc(x,y,1.15,n*Math.PI/4,(n+1)*Math.PI/4);c.fillStyle=n%2?'#b75332':'#df8b50';c.fill()}
  }
 }else if(i===1){
  rect('#f8edd7',799,440,62,24);
  for(let u=802;u<860;u+=3)rect('#ead8c3',u,440,.16,23);
  rect('#b8c191',826,450,22,14);
  for(const x of [799,819,825.5,848])path([[x,439],[x,464]],1.65,'#fff6df');
  path([[796,450],[824,450],[850,449],[862,450]],2.8,'#fffdf1');
  for(const x of [801,806,813,822,828,843,851,858])tree(x,450,1+r());
  for(const x of [790,800,809,820,831])tree(x,422,1+r()*.8);
  for(const [x,y] of [[861,453],[861,457],[861,461],[796,445],[797,449],[796,454]])tree(x,y,1.6+r()*.55);
  tree(834,459,1.35);tree(841,459,1.6);
 }else{
  // 四角梯道落在人行道一侧。
  for(const [x,y,s,t] of [[772,765,-1,-1],[782,765,1,-1],[772,775,-1,1],[782,775,1,1]]){
   c.save();c.translate(x,y);c.scale(s,t);c.rotate(.78);
   rect('#70554680',-.75,-.8,5.7,2.8);
   rect('#efc78d',-1,-1.1,5.4,2.2);
   for(let j=.2;j<4.4;j+=.54)rect('#aa835e',j,-1,.13,2);
   c.restore();
  }
  // 交子大道西段的环形人行桥，车道从下方穿行。
  for(const [color,w,dx,dy] of [['#344f5555',4,1,1.8],['#925336',3.9,0,0],['#d38a48',3.1,0,0],['#ffd496',1.2,0,0]]){
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(777+dx,770+dy,6.8,0,Math.PI*2);c.stroke();
  }
  for(let k=0;k<32;k++){
   const t=Math.PI*k/16;
   rect(k%4?'#ffe6ad':'#ac4e28',776.8+6.8*Math.cos(t),769.8+6.8*Math.sin(t),.4,.4);
   cdLights[0].rect(776.8+6.8*Math.cos(t),769.8+6.8*Math.sin(t),.48,.48);
  }
 }
 for(const [zone,kind,x,y,w,d,h] of districtPlots){
  if(zone!==i)continue;
  rect('#323a4433',x-w/2+h*.26,y-d/2+h*.22,w,d);
  registerRoof(c,x-h*.24,y-h*.6,w,d);
  for(let j=.52;j<h*.59;j+=1.15)for(let a=.55;a<w-.35;a+=1.38){
   if(r()<.56)cdLights[kind==='office'?1:0].rect(x-w/2+a-.4*j,y+d/2-j,.62,.38);
  }
 }
 if(!districtImage(c,i)){
  if(!i)drawQingyang(c);
  else for(const [zone,,x,y,w,d,h] of districtPlots)if(zone===i)blockHouse(c,x,y,w,d,h,'flat',lotSeed(x,y));
 }
 c.restore();
}
