# 锦江 · 合江亭至九眼桥

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，数据以 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。以 js/jinjiang-data.js 发布本作使用的衍生数据。Overpass Kumi 数据时间为 2026-12-29 21:11:37 UTC。原始查询如下。

```
[out:json][timeout:15];(way["waterway"](30.635,104.073,30.65,104.094);way["building"](30.639,104.078,30.646,104.09);way["highway"](30.639,104.078,30.646,104.09););out geom;
```

将返回的 JSON 存为本地文件，使用 QGIS Python 运行 prepare.py 并传入文件路径。程序以府河南河交汇点为锚，按局部经纬度米制近似旋转缩放到游戏图面，裁剪道路和水系，剔除未闭合、相交或侵入路岸缓冲区的建筑，保留 51 个建筑轮廓与 95 段道路及步道。高度、立面、绿化、路宽、桥面及外围衔接为艺术表达。非导航地图。

在工程根目录运行 node tools/detail-tiles.cjs 更新近景。三个 Blender 街区的窗灯可用 Blender -b art/texture/districts.blend -P art/texture/night.py 导出。再用 ImageMagick 以黑色背景合并 alpha，使用 screen 混合。墨绿色列车图标源文件见 assets/chuanliu.svg。
