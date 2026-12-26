# 青羊街坊美术源文件

这是为游戏独立设计的示意院落。坐标使用画布单位，不代表测绘边界。离线游戏使用导出图和屋顶位置表，无需安装开发工具。

在此目录依次执行以下步骤。可将应用路径改成本机对应版本。

```sh
python3 places.py /Applications/QGIS*/Contents/MacOS/ogr2ogr
/Applications/Godot.app/Contents/MacOS/Godot --headless --script "$PWD/layout.gd" -- "$PWD"
python3 courtyards.py
cd ../..
/Applications/Inkscape.app/Contents/MacOS/inkscape "$PWD/assets/kuanzhai.svg" -o "$PWD/assets/kuanzhai.png" -w 1140
```

1. QGIS 附带的 GDAL 对 15 个地块做向内缓冲，留出巷道。
2. Godot 4.7 的脚本划分正房及厢房，检查矩形占地是否界内、互不相交。当前结果为 48 个屋顶。
3. Python 按固定随机种子生成可编辑 SVG 和 js/qingyang.js。重新生成会覆盖 SVG，手绘变体请另存。
4. Inkscape 导出透明 PNG。游戏在近景直接取高清素材，积雪以屋顶为单位，檐下灯光采用局部缓存。清晰度取决于周边底图分辨率。
