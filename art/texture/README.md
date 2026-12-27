# 城市肌理 · 成都三处街区

此处为原创游戏示意模型。参考 [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) 的成都局部影像观察街坊尺度与疏密，并参考 [太古地产的成都太古里项目介绍](https://www.swireproperties.com/en/portfolio/current-developments/taikoo-li-chengdu/taikoo-li-chengdu/) 和 [交子之环介绍](https://sichuan.scol.com.cn/xwtg/202201/58383801.html)。不分发影像。使用既有游戏坐标，未作实地测绘或逐栋配准。

- 由 QGIS Python 的 QgsGeometry 对 15 处院落地块进行负缓冲，并检查所有 69 座建筑主体的轴对齐基底互不相交。瓦檐和雨棚外挑未计入基底。
- Blender 脚本按相同底面生成屋脊、花园露台和楼层等部件，使用斜投影与正交相机渲染。三块透明图按宽窄巷子、春熙路、金融城顺序纵向排列。双塔沿用此前的独立模型。
- 运行时从 plots.js 获取底面、屋顶积雪和灯光位置。地标和车站坐标沿用游戏示意图，环桥为缩绘。

在工程根目录运行以下命令。重新生成会覆盖导出物及本地 districts.blend，请先另存手工改动。构建机使用 QGIS 4.2.3 和 Blender 5.3.1，浏览器测试依赖 Playwright 与 EDGE_BIN。

```sh
/Applications/QGIS*/Contents/MacOS/python art/texture/plan.py
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/texture/build.py
magick assets/texture.png -strip -depth 8 PNG32:assets/texture.png
node tools/detail-tiles.cjs
node tools/texture.cjs
```

texture.cjs 检查素材分区、完整拼合、透明边缘、主体投影和游戏内对比图。设置 SHOTS 目录可另存三处日景、夜间和宽窄巷子模拟积雪截图。测试未覆盖每种线路布局的遮挡情况。
