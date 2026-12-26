"""Schematic courtyards in drawing units, not survey coordinates."""
import json,subprocess,sys
from pathlib import Path
from tempfile import TemporaryDirectory
lots=[]
for y,h,xs in [(10,105,[92,212,338,479,605]),(145,112,[46,156,279,393,534,681]),(287,111,[20,158,256,368,486,596,726])]:
 for a,b in zip(xs,xs[1:]):
  ring=[[a,y],[b,y],[b,y+h],[a,y+h],[a,y]]
  lots.append(dict(type='Feature',properties={'lot':len(lots)},geometry={'type':'Polygon','coordinates':[ring]}))
with TemporaryDirectory() as tmp:
 f=Path(tmp)/'blocks.geojson'
 f.write_text(json.dumps(dict(type='FeatureCollection',features=lots)))
 cmd=[sys.argv[1],'-f','GeoJSON','/vsistdout/',str(f),'-dialect','SQLite','-sql','SELECT lot, ST_Buffer(geometry,-7) AS geometry FROM blocks ORDER BY lot']
 d=json.loads(subprocess.check_output(cmd))
 assert len(d['features'])==15
 Path('plots.json').write_text(json.dumps([x['geometry']['coordinates'][0][:-1] for x in d['features']]))
