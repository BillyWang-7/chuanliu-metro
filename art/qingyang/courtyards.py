import json,random
from pathlib import Path
rng=random.Random(36)
s=['''<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">
<defs><pattern id="tile" width="5" height="10" patternUnits="userSpaceOnUse"><path stroke="#c0d0cf" opacity=".34" stroke-width="1.6" d="M1 0v10"/></pattern>
<pattern id="lane" width="18" height="10" patternUnits="userSpaceOnUse"><path stroke="#9c947e" opacity=".27" fill="none" d="M0 0h18M0 5h18M9 0v5M0 5v5"/></pattern></defs>''']
def path(d,col):s.append(f'<path d="{d}" fill="{col}"/>')
def box(x,y,w,h,col,r=0):s.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{col}" rx="{r}"/>')
def dot(x,y,r,col):s.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"/>')
def tree(x,y,r):
 dot(x+4,y+6,r,'#889369')
 dot(x,y,r,'#436c59')
 dot(x-2,y-3,r*.88,rng.choice(['#6b9565','#7b9b5b','#639377','#939e4d']))
 dot(x-r*.36,y-r*.4,r*.44,'#aac57b')
outline='M84 8L597 4 686 133 743 395 728 414 12 409 9 280 38 144Z'
path(outline,'#e8deca');path(outline,'url(#lane)')
for i,ring in enumerate(json.load(open('plots.json'))):
 x,y=ring[0];w,h=ring[2][0]-x,ring[2][1]-y
 box(x-4,y-3,w+8,h+6,rng.choice(['#c8bba2','#cfc8ac','#c0c5a0','#cdb9a1']),4)
 box(x+21,y+30,w-42,h-53,'#eee5cd',2)
 if i%2:box(x+27,y+39,w-58,11,'#a0ae82',3)
for i,x,y,w,h in json.load(open('footprints.json')):
 x,y,w,h=map(int,(x,y,w,h))
 vertical=w<h
 col=rng.choice(['#4f6267','#546065','#667577','#535960','#596e76','#595e64'])
 box(x+4,y+7,w,h,'#b4a892',2)
 box(x+1,y+4,w-2,h+2,'#ffebc8')
 if w>h:
  for a in range(x+5,x+w-4,12):box(a,y+h-3,7,9,'#874436')
 else:s.append(f'<g transform="translate({x+w} {y}) rotate(90) translate({-x} {-y})">');w,h=h,w
 box(x,y,w,h,'#303e46')
 path(f'M{x} {y}h{w}l-6 {h/2}H{x+6}Z','#869090')
 path(f'M{x} {y+h-2}l6 -{h/2-2}h{w-12}l6 {h/2-2}Z',col)
 box(x,y,w,h-2,'url(#tile)')
 box(x+2,y+h/2-2,w-4,3,'#263d46')
 box(x+1,y+h/2-2,w-2,1,'#d5cdac')
 if i%4==0 and w>65:box(x+12,y+1,19,5,'#acccc8')
 if h==20 and i%2==0:
  for xx in (x+6,x+w-6):dot(xx,y+h+4,3,'#c74c27')
 if vertical:s.append('</g>')
for i,ring in enumerate(json.load(open('plots.json'))):
 x,y=ring[0];w=ring[2][0]-x
 tree(x+int(w*rng.uniform(.29,.64)),y+rng.randrange(41,59),rng.randrange(7,16))
 if i%3==1:tree(x+w-29,y+58,9)
 if i%3==0:dot(x+w-24,y+47,8,'#b75536');dot(x+w-25,y+46,5,'#df9769')
for x,y in [(55,124),(24,257),(709,251),(630,80),(79,86),(698,204),(72,388),(185,278),(506,126),(566,130),(298,125),(732,358),(396,274)]:
 tree(x,y,rng.randrange(11,21))
s.append('</svg>')
Path('../../assets/kuanzhai.svg').write_text('\n'.join(s))
centres=[[round(618+(x+w/2)/10,2),round(378+(y+h/2)/10,2),w/10,h/10] for i,x,y,w,h in json.load(open('footprints.json'))]
Path('../../js/qingyang.js').write_text("""'use strict';
// Generated from art/qingyang/footprints.json
const qyRoofs="""+json.dumps(centres,separators=(',',':'))+""";
function drawQingyang(c){
  const im=document.getElementById('kuanzhai');
  if(im?.naturalWidth)c.drawImage(im,618,378,76,44);
}
""")
