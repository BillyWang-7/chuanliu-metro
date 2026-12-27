"""Run with QGIS Python. Local paper coordinates, no geographic CRS."""
from qgis.core import QgsGeometry as Geom, QgsRectangle, Qgis
import json,random
from pathlib import Path
rng=random.Random(19313)
houses=[]; parcels=[]; used=[]
def rect(x,y,w,h):
 return Geom.fromRect(QgsRectangle(x,y,x+w,y+h))
def add(kind,x,y,w,d,z):
 g=rect(x-w/2,y-d/2,w,d)
 for a in used: assert not g.intersects(a),(x,y,a.asWkt())
 used.append(g)
 houses.append([kind,*[round(n,3) for n in (x,y,w,d,z)]])
# Narrow service alleys, tea courts and paired wings. Insets leave shared fire walls clear.
for j,(start,end,edges) in enumerate([(379,390,[629,640,656,665,680]),(393,405,[625,639,648,661,678,687]),(408,420,[622,631,646,658,668,681,690])]):
 for i,(l,r) in enumerate(zip(edges,edges[1:])):
  shift=[[-1,.8,-.35,1.2],[1.3,.3,1.6,.6,1.4],[1,-.35,.65,1.6,.15,1]][j][i]
  top,bottom=start+shift,end+shift
  lot=rect(l,top,r-l,bottom-top).buffer(-.48,4)
  parcels.append(lot)
  b=lot.boundingBox();x=b.center().x();w=b.width()-.32
  if i==1 or i==4:w*=.79;x+=.55
  z=rng.uniform(1.2,2.3);d=rng.uniform(2.1,3.2)
  add('hall',x,top+1+d/2,w,d,z)
  if (i+j)%4!=1:add('gate',x,bottom-1.9,w*(.65 if i==2 else .93),2,1.05)
  for side in [-1,1]:
   if (side==1 and w<10) or (side==-1 and i==1):continue
   add('wing',x+side*(w/2-1),top+6.3,1.8,3.6 if j else 3,1.2)
# North of the shopping street and the pedestrian quarter to the south.
for a in [('store',804,417,12,6,6),('shop',816,417,8,6,4),('shop',793,417,8,6,3),('store',830,415,12,7,5),
 ('store',811,445,13,6,4),('shop',823,446,8,6,3),('shop',836,445,10,6,4),('store',850,446,12,7,4),
 ('hall',837,455,10,5,4),('gate',837,462,9,2,2),('wing',829,457,3,10,2),('wing',845,457,3,10,2),
 ('shop',854,457,9,9,3),('store',817,459,12,7,5),('shop',804,456,8,6,3),
 ('office',791,750,12,7,14),('terrace',803,760,11,7,9),('shop',789,760,10,6,3),
 ('terrace',786,785,9,5,5),('office',805,785,9,6,11),('store',786,795,11,7,5),('terrace',803,795,8,6,6),
 ('office',845,790,10,7,12),('terrace',859,787,9,7,9)]:
 add(*a)
for roof in used[:len(houses)-24]:assert any(p.contains(roof) for p in parcels)
p=Path(__file__).parent
(p/'plan.json').write_text(json.dumps(dict(houses=houses,plots=[json.loads(a.asJson())["coordinates"][0] for a in parcels]),indent=1))
print(Qgis.QGIS_VERSION,len(used),len(parcels))
