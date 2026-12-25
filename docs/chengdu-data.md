# 成都地理线网

1.9.3 采用 [Zouzou 开放数据](https://zouzou.app/zh/data)的 2026-12-13 快照，源自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。处理后的站点与线路数据库随包放在 js/chengdu-data.js，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

从[原始快照](https://zouzou.app/data/transit/v2026-12-13/transit-registry-v2026-12-13.json.gz)下载到本地后，运行 `python3 tools/chengdu.py 文件路径` 可校验 SHA-256 并重建数据。脚本筛选成都地铁、整理站名和站序、补充支线，站序参考[高德成都线网](https://amap-pc-ssr.amap.com/ssr/subway/chengdu-5101)。

本版收录 16 条编号地铁线路，另列 1 号线五根松支线，共 359 个去重站点。未收录市域 S3 线。离线快照不会随运营调整自动更新。

地理线网按站点经纬度绘制。站间连线和累计距离采用局部平面近似，未使用实际轨道曲线。导入经营图时保留原有站点位置，新增站点根据附近已知站点映射，可能出现局部折线和距离偏差。道路、建筑、人口、票价、时刻和客流均为游戏模拟。
