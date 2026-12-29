"""QGIS Python. Input Overpass JSON, see README. Local tangent plane, paper units."""
from qgis.core import QgsGeometry as G,QgsPointXY as P,QgsRectangle
import math,json,sys
from pathlib import Path
src=json.load(open(sys.argv[1]))
def point(p):
 x=(p['lon']-104.081588)*95870;y=(30.6448359-p['lat'])*110860
 return P(806+.085*x+.03*y,598-.03*x+.085*y)
def coords(ps):return [[round(a.x(),2),round(a.y(),2)] for a in ps]
area=G.fromRect(QgsRectangle(779,571,878,639))
roads=[];build=[];water={};limit=[]
for f in src['elements']:
 t=f['tags'];ps=list(map(point,f['geometry']));line=G.fromPolylineXY(ps)
 if t.get('waterway') and t.get('name') in ['府河','南河','锦江']:
  water[t['name']]=coords(line.intersection(area).asPolyline())
  limit.append(line.buffer(4.4,6))
 if 'building' in t and ps[0]==ps[-1]:build.append((f,t,G.fromPolygonXY([ps])))
 if 'highway' in t and t['highway'] not in ['steps','construction'] and not t.get('tunnel'):
  w=2.8 if t['highway'] in ['primary','secondary','trunk'] else 1.7 if t['highway'] in ['tertiary','residential','unclassified'] else .86
  if t.get('name')=='安顺廊桥':w=2.6
  part=line.intersection(area)
  if part.isEmpty():continue
  for seg in part.asGeometryCollection() or [part]:
   if seg.length()<.5:continue
   roads.append([coords(seg.asPolyline()),w,t.get('name','') if t.get('bridge') else ''])
   limit.append(seg.buffer(w/2+.2,4))
blocked=G.unaryUnion(limit);houses=[];taken=[]
for f,t,g in sorted(build,key=lambda v:-v[2].area()):
 if not area.contains(g) or g.area()<2 or not g.isGeosValid():continue
 if any(g.intersection(q).area()>.1 for q in taken):continue
 seed=f['id']%997
 h=min(float(t.get('building:levels',3+seed%10))*.18,4.5)
 while h>.35:
  top=G(g);top.translate(-h*.38,-h)
  env=g.combine(top).convexHull()
  if not blocked.intersects(env) and not any(env.intersection(q).area()>.2 for q in taken):break
  h*=.64
 if h<=.35:continue
 taken.append(env);houses.append([coords(g.simplify(.08).asPolygon()[0][:-1]),round(h,2),seed])
print(len(houses),len(roads),water)
assert len(houses)>10 and len(water)==3
out=Path(__file__).resolve().parents[2]/'js/jinjiang-data.js'
out.write_text('// © OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright\nconst riverSurvey='+json.dumps(dict(water=water,roads=roads,houses=houses),ensure_ascii=False,separators=(',',':'))+';\n')
