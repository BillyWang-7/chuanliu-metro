#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for file in js/*.js tools/*.cjs; do node --check "$file"; done
version=$(node tools/version.cjs)
mkdir -p releases
python3 - "$version" <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import sys, json, subprocess
gallery=json.loads(subprocess.check_output(["node","tools/gallery.cjs"]))
base='chuanliu-metro-'+sys.argv[1]
dest=Path('releases')/(base+'.zip')
with ZipFile(dest,'w',ZIP_DEFLATED) as z:
 for f in [Path('index.html'),Path('styles.css'),Path('assets/yunqi.webp'),Path('assets/windows.png'),Path('assets/chuanliu.svg'),Path('assets/texture.png'),Path('assets/kuanzhai.png'),Path('assets/tianfu.png'),Path('assets/tianfu-lights.png'),*sorted(Path('assets/central').glob('*.webp')),*map(Path,gallery['files']),*sorted(Path('js').glob('*.js'))]:
  if f.name=='changelog.js':
   z.writestr(base+'/'+str(f), f.read_text()+'\nglobalThis.bundledGallery='+json.dumps(gallery['included'])+';\n')
  else:
   z.write(f,base+'/'+str(f))
with ZipFile(dest) as z:
 assert z.testzip() is None
print(dest)
PY
