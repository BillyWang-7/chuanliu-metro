"""Extract the metro reference database from the Zouzou public registry."""
import json, gzip, hashlib, sys
from pathlib import Path
src=Path(sys.argv[1])
assert hashlib.sha256(src.read_bytes()).hexdigest()=='ef83c539727182f487d5a0c5cb141d22897b7418e4caa5454fc579af7b9bc71b'
d=json.load(gzip.open(src))
h={v['id']:v for v in d['hubs'] if v['city']=='chengdu' and v['kind']=='metro'}
def label(n):
    if n in ['火车北站','火车南站','双流西站','成都东客站','成都西站','龙泉驿火车站','新津站','天府站','茶店子客运站']:return n
    return {'建设北路':'电子科大建设北路','兴业北街':'交大兴业北街'}.get(n[:-1],n[:-1])
lines={};points={}
for v in d['lines']:
    if v['city']!='chengdu' or not v['code'].isdigit():continue
    names=[label(h[i]['zh']) for i in v['stops']]
    if v['code']=='10':names.insert(1,'高升桥')
    lines[v['code']]=[v['color'],names]
lines['1B']=[lines['1'][0],lines['1'][1][:22]+['广都','五根松']]
for v in h.values():
    n=label(v['zh'])
    if any(n in row[1] for row in lines.values()):
        assert n not in points,n
        points[n]=[v['lon'],v['lat']]
assert all(n in points for row in lines.values() for n in row[1])
print(len(points),len(lines),[k for k,v in points.items() if not (103.75<v[0]<104.55 and 30.26<v[1]<30.85)])
db={k:d[k] for k in ['version','license','attribution']}
db.update(source='https://zouzou.app/zh/data',points=points,lines=lines)
Path('js/chengdu-data.js').write_text('// Derived database under ODbL 1.0. See attribution and license below.\nconst CD_GEO='+json.dumps(db,ensure_ascii=False,separators=(',',':'))+';\n')
