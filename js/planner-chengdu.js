/* ============================================================
   成都 · 自由大城的数据快照（从 v1.3.0 恢复）
   与云栖山海自由城共存，由 plannerData(cityId) 按城市选择。
   ============================================================ */
'use strict';

const CD_ZONE_DEFS = [
  // 市中心
  { id: 'chunxi', name: '春熙路商圈', type: 'commercial', cx: 800, cy: 432, rx: 88, ry: 60, rot: -0.08, tier: 1, demand: 17, cost: 1.35, short: '春熙', places: ['春熙路', '天府广场'] },
  { id: 'kuanzhai', name: '宽窄巷子文旅圈', type: 'tourism', cx: 650, cy: 438, rx: 82, ry: 60, rot: 0.04, tier: 1, demand: 13, cost: 1.12, short: '宽窄', places: ['宽窄巷子', '人民公园', '青羊宫'] },
  { id: 'wenshu', name: '文殊院·北门文旅圈', type: 'tourism', cx: 744, cy: 368, rx: 50, ry: 36, rot: -0.04, tier: 2, demand: 10, cost: 1.05, short: '文殊院', places: ['文殊院'] },
  { id: 'cbd', name: '金融城·大源商务圈', type: 'office', cx: 812, cy: 786, rx: 76, ry: 78, rot: 0.04, tier: 1, demand: 16, cost: 1.30, short: '金融城', places: ['金融城', '孵化园', '高新', '锦城广场', '世纪城'] },
  { id: 'softpark', name: '天府软件园', type: 'office', cx: 872, cy: 920, rx: 58, ry: 44, rot: 0.05, tier: 2, demand: 14, cost: 1.12, short: '软件园', places: ['天府三街', '天府五街'] },
  { id: 'nanzhan', name: '火车南站·城南门户', type: 'hub', cx: 772, cy: 682, rx: 46, ry: 38, rot: 0.03, tier: 1, demand: 17, cost: 1.20, short: '火车南站', places: ['火车南站'] },
  { id: 'tongzilin', name: '桐梓林·玉林生活圈', type: 'residential', cx: 728, cy: 630, rx: 96, ry: 58, rot: 0.0, tier: 1, demand: 13, cost: 1.15, short: '桐梓林', places: ['桐梓林', '倪家桥', '三瓦窑'] },
  { id: 'chuanda', name: '川大·望江人文圈', type: 'university', cx: 794, cy: 552, rx: 60, ry: 40, rot: -0.03, tier: 1, demand: 13, cost: 1.10, short: '川大', places: ['川大望江校区'] },
  { id: 'jiuyanqiao', name: '九眼桥·夜经济圈', type: 'commercial', cx: 860, cy: 602, rx: 50, ry: 38, rot: 0.05, tier: 2, demand: 13, cost: 1.20, short: '九眼桥', places: ['九眼桥'] },
  { id: 'niuwangmiao', name: '东大街·牛王庙商务圈', type: 'office', cx: 898, cy: 476, rx: 46, ry: 38, rot: 0.02, tier: 2, demand: 12, cost: 1.22, short: '牛王庙', places: ['牛王庙'] },
  { id: 'jianshe', name: '建设路·成华烟火圈', type: 'commercial', cx: 906, cy: 372, rx: 58, ry: 42, rot: -0.05, tier: 1, demand: 13, cost: 1.15, short: '建设路', places: ['建设路'] },
  { id: 'dongjiao', name: '东郊记忆文创圈', type: 'tourism', cx: 952, cy: 418, rx: 46, ry: 34, rot: -0.03, tier: 2, demand: 10, cost: 1.05, short: '东郊记忆', places: ['东郊记忆'] },
  { id: 'dongzhan', name: '成都东客站门户', type: 'hub', cx: 1022, cy: 436, rx: 54, ry: 42, rot: 0.03, tier: 1, demand: 17, cost: 1.20, short: '东客站', places: ['成都东客站'] },
  // 城南 · 天府新区
  { id: 'jinchenghu', name: '锦城湖·琉璃场住区', type: 'residential', cx: 898, cy: 712, rx: 86, ry: 62, rot: -0.04, tier: 2, demand: 12, cost: 1.00, short: '锦城湖', places: ['锦城湖', '琉璃场'] },
  { id: 'zhonghe', name: '中和·新川居住圈', type: 'residential', cx: 908, cy: 870, rx: 48, ry: 36, rot: 0.03, tier: 2, demand: 11, cost: 0.92, short: '中和', places: ['中和'] },
  { id: 'wanan', name: '万安·天府住区', type: 'residential', cx: 1014, cy: 806, rx: 48, ry: 38, rot: -0.03, tier: 2, demand: 10, cost: 0.90, short: '万安', places: ['万安'] },
  { id: 'xinglong', name: '兴隆湖·科学城', type: 'office', cx: 1024, cy: 898, rx: 84, ry: 68, rot: -0.05, tier: 1, demand: 13, cost: 1.05, short: '兴隆湖', places: ['兴隆湖', '科学城'] },
  { id: 'luhu', name: '麓湖·天府艺展圈', type: 'residential', cx: 1134, cy: 894, rx: 48, ry: 38, rot: 0.02, tier: 2, demand: 11, cost: 1.00, short: '麓湖', places: ['麓湖'] },
  { id: 'xibocheng', name: '西博城·会展商务圈', type: 'commercial', cx: 946, cy: 956, rx: 52, ry: 38, rot: -0.03, tier: 2, demand: 11, cost: 1.00, short: '西博城', places: ['西博城'] },
  // 城东
  { id: 'donganhu', name: '东安湖·赛事休闲圈', type: 'leisure', cx: 1216, cy: 646, rx: 64, ry: 48, rot: 0.03, tier: 2, demand: 11, cost: 0.88, short: '东安湖', places: ['东安湖'] },
  { id: 'longquan', name: '龙泉驿·汽车城', type: 'residential', cx: 1280, cy: 562, rx: 60, ry: 44, rot: 0.06, tier: 2, demand: 9, cost: 0.78, short: '龙泉驿', places: ['龙泉驿'] },
  { id: 'sansheng', name: '三圣乡·花卉休闲圈', type: 'leisure', cx: 1086, cy: 514, rx: 58, ry: 42, rot: -0.02, tier: 2, demand: 10, cost: 0.85, short: '三圣乡', places: ['三圣乡'] },
  { id: 'longtansi', name: '龙潭寺·成华新城', type: 'residential', cx: 1010, cy: 332, rx: 58, ry: 36, rot: -0.03, tier: 2, demand: 9, cost: 0.85, short: '龙潭寺', places: ['龙潭寺'] },
  { id: 'qinglonghu', name: '青龙湖·大学城', type: 'university', cx: 1080, cy: 330, rx: 46, ry: 32, rot: 0.02, tier: 2, demand: 11, cost: 0.90, short: '成都大学', places: ['成都大学'] },
  { id: 'dongwuyuan', name: '动物园·熊猫基地文旅圈', type: 'leisure', cx: 858, cy: 262, rx: 62, ry: 42, rot: -0.03, tier: 1, demand: 11, cost: 0.92, short: '动物园', places: ['动物园'] },
  // 城北 · 城西
  { id: 'beizhan', name: '火车北站·金牛门户', type: 'hub', cx: 736, cy: 302, rx: 50, ry: 38, rot: 0.02, tier: 1, demand: 17, cost: 1.15, short: '火车北站', places: ['火车北站'] },
  { id: 'jiulidi', name: '九里堤·交大科教圈', type: 'university', cx: 604, cy: 298, rx: 46, ry: 30, rot: 0.02, tier: 2, demand: 11, cost: 0.90, short: '九里堤', places: ['九里堤'] },
  { id: 'yipin', name: '一品天下·美食圈', type: 'commercial', cx: 536, cy: 424, rx: 46, ry: 36, rot: -0.02, tier: 2, demand: 10, cost: 1.05, short: '一品天下', places: ['一品天下'] },
  { id: 'chadianzi', name: '茶店子·城西居住圈', type: 'residential', cx: 492, cy: 352, rx: 58, ry: 42, rot: -0.04, tier: 2, demand: 10, cost: 0.95, short: '茶店子', places: ['茶店子'] },
  { id: 'jinsha', name: '金沙·草堂文旅圈', type: 'tourism', cx: 532, cy: 528, rx: 76, ry: 62, rot: 0.03, tier: 1, demand: 12, cost: 1.00, short: '金沙', places: ['金沙遗址', '杜甫草堂'] },
  { id: 'jinli', name: '锦里·武侯祠文旅圈', type: 'tourism', cx: 632, cy: 568, rx: 54, ry: 42, rot: 0.02, tier: 1, demand: 13, cost: 1.10, short: '锦里', places: ['锦里'] },
  { id: 'tiyu', name: '省体育馆·文体圈', type: 'hub', cx: 690, cy: 524, rx: 40, ry: 36, rot: 0.0, tier: 2, demand: 12, cost: 1.05, short: '体育馆', places: ['省体育馆'] },
  { id: 'xizhan', name: '成都西站·西门门户', type: 'hub', cx: 414, cy: 440, rx: 46, ry: 38, rot: 0.02, tier: 2, demand: 14, cost: 1.05, short: '成都西站', places: ['成都西站'] },
  { id: 'caiqiao', name: '蔡桥·青羊新城', type: 'residential', cx: 452, cy: 600, rx: 46, ry: 38, rot: 0.03, tier: 2, demand: 10, cost: 0.86, short: '蔡桥', places: ['蔡桥'] },
  { id: 'shuangliuair', name: '双流机场·空港经济圈', type: 'airport', cx: 410, cy: 724, rx: 64, ry: 48, rot: 0.02, tier: 1, demand: 15, cost: 1.10, short: '双流机场', places: ['双流机场'] },
  { id: 'shuangliuguangchang', name: '双流老城·棠湖住区', type: 'residential', cx: 356, cy: 684, rx: 52, ry: 38, rot: 0.03, tier: 2, demand: 11, cost: 0.85, short: '双流', places: ['双流广场'] },
  { id: 'yongquan', name: '涌泉·温江生活圈', type: 'residential', cx: 246, cy: 622, rx: 46, ry: 38, rot: -0.05, tier: 2, demand: 9, cost: 0.76, short: '涌泉', places: ['涌泉'] },
  { id: 'wenjiang', name: '温江·花木休闲圈', type: 'leisure', cx: 170, cy: 574, rx: 56, ry: 42, rot: -0.06, tier: 2, demand: 8, cost: 0.72, short: '温江', places: ['温江'] },
  { id: 'xipu', name: '犀浦·郫都大学城', type: 'university', cx: 338, cy: 346, rx: 60, ry: 44, rot: -0.04, tier: 1, demand: 11, cost: 0.86, short: '犀浦', places: ['犀浦'] },
  { id: 'hongguang', name: '红光·电子信息圈', type: 'office', cx: 394, cy: 284, rx: 46, ry: 32, rot: 0.04, tier: 2, demand: 10, cost: 0.80, short: '红光', places: ['红光'] },
  { id: 'pidou', name: '郫都·近郊新城', type: 'suburb', cx: 300, cy: 242, rx: 58, ry: 40, rot: 0.05, tier: 2, demand: 9, cost: 0.70, short: '郫都', places: ['郫都'] },
  { id: 'xindu', name: '新都·城北副中心', type: 'residential', cx: 716, cy: 164, rx: 58, ry: 40, rot: 0.0, tier: 2, demand: 8, cost: 0.72, short: '新都', places: ['新都'] },
  { id: 'chengdumc', name: '成都医学院·新都科教圈', type: 'university', cx: 808, cy: 190, rx: 44, ry: 30, rot: 0.02, tier: 2, demand: 10, cost: 0.80, short: '成都医学院', places: ['成都医学院'] },
  { id: 'yixinhu', name: '怡心湖·公园住区', type: 'residential', cx: 528, cy: 788, rx: 56, ry: 44, rot: 0.0, tier: 2, demand: 10, cost: 0.86, short: '怡心湖', places: ['怡心湖'] },
  // 东部新区
  { id: 'konggang', name: '空港新城·临空经济区', type: 'office', cx: 1420, cy: 930, rx: 94, ry: 58, rot: 0.02, tier: 2, demand: 11, cost: 0.82, short: '空港新城', places: ['空港新城', '天府机场北'] },
  { id: 'tianfujichang', name: '天府机场·国际空港', type: 'airport', cx: 1602, cy: 1010, rx: 98, ry: 60, rot: -0.06, tier: 1, demand: 20, cost: 1.15, short: '天府机场', places: ['天府机场'] },
  { id: 'sancha', name: '三岔湖·山水度假圈', type: 'leisure', cx: 1362, cy: 1012, rx: 58, ry: 44, rot: 0.03, tier: 2, demand: 11, cost: 0.75, short: '三岔湖', places: ['三岔湖'] },
  { id: 'jianyang', name: '简阳·东部门户', type: 'hub', cx: 1722, cy: 898, rx: 60, ry: 46, rot: -0.03, tier: 2, demand: 12, cost: 0.75, short: '简阳', places: ['简阳南'] },
  // —— 大成都扩展区（2400×1500）：东部新城与南部新城 ——
  { id: 'yunding', name: '云顶山·龙泉山文旅圈', type: 'tourism', cx: 1868, cy: 232, rx: 56, ry: 42, rot: -0.04, tier: 2, demand: 10, cost: 0.78, short: '云顶山', places: ['云顶山'] },
  { id: 'huaizhou', name: '淮州新城·东进门户', type: 'hub', cx: 2040, cy: 310, rx: 60, ry: 46, rot: 0.03, tier: 1, demand: 14, cost: 0.95, short: '淮州', places: ['淮州新城'] },
  { id: 'tuojiangwan', name: '沱江湾·淮州住区', type: 'residential', cx: 2228, cy: 304, rx: 54, ry: 44, rot: 0.02, tier: 2, demand: 11, cost: 0.82, short: '沱江湾', places: ['沱江湾'] },
  { id: 'jianzhou', name: '简州新城·智造园', type: 'office', cx: 1936, cy: 662, rx: 72, ry: 54, rot: -0.03, tier: 1, demand: 13, cost: 0.95, short: '简州', places: ['简州新城'] },
  { id: 'longmahu', name: '龙马湖·生态休闲圈', type: 'leisure', cx: 2058, cy: 672, rx: 62, ry: 48, rot: 0.0, tier: 2, demand: 11, cost: 0.78, short: '龙马湖', places: ['龙马湖'] },
  { id: 'tuojiangxincheng', name: '沱江新城·东岸住区', type: 'residential', cx: 2280, cy: 772, rx: 54, ry: 58, rot: 0.03, tier: 2, demand: 12, cost: 0.85, short: '沱江新城', places: ['沱江新城'] },
  { id: 'yangmahe', name: '养马河·滨江住区', type: 'residential', cx: 2140, cy: 892, rx: 52, ry: 42, rot: -0.02, tier: 2, demand: 10, cost: 0.78, short: '养马河', places: ['养马河'] },
  { id: 'jianyanglaocheng', name: '简阳老城·沱江住区', type: 'residential', cx: 2036, cy: 1040, rx: 66, ry: 52, rot: 0.02, tier: 2, demand: 12, cost: 0.82, short: '简阳', places: ['简阳老城'] },
  { id: 'dongxi', name: '东溪·沱江新城', type: 'residential', cx: 2212, cy: 1148, rx: 52, ry: 44, rot: 0.02, tier: 2, demand: 11, cost: 0.78, short: '东溪', places: ['东溪'] },
  { id: 'lihuaxi', name: '梨花溪·田园文旅圈', type: 'tourism', cx: 148, cy: 1206, rx: 58, ry: 46, rot: -0.04, tier: 2, demand: 10, cost: 0.72, short: '梨花溪', places: ['梨花溪'] },
  { id: 'xinjin', name: '新津·山水宜居区', type: 'residential', cx: 340, cy: 1266, rx: 64, ry: 48, rot: 0.03, tier: 2, demand: 12, cost: 0.80, short: '新津', places: ['新津'] },
  { id: 'nongboyuan', name: '天府农博园·田园休闲圈', type: 'leisure', cx: 486, cy: 1200, rx: 56, ry: 42, rot: 0.02, tier: 2, demand: 10, cost: 0.72, short: '农博园', places: ['天府农博园'] },
  { id: 'heilongtan', name: '黑龙滩·湖岛度假圈', type: 'leisure', cx: 620, cy: 1362, rx: 84, ry: 52, rot: 0.02, tier: 2, demand: 12, cost: 0.78, short: '黑龙滩', places: ['黑龙滩'] },
  { id: 'wenchuang', name: '天府文创城·数字艺术圈', type: 'commercial', cx: 842, cy: 1232, rx: 64, ry: 46, rot: -0.03, tier: 2, demand: 13, cost: 0.95, short: '文创城', places: ['天府文创城'] },
  { id: 'chaisanghe', name: '柴桑河湿地·生态休闲圈', type: 'leisure', cx: 944, cy: 1180, rx: 54, ry: 36, rot: 0.02, tier: 2, demand: 10, cost: 0.72, short: '柴桑河', places: ['柴桑河湿地'] },
  { id: 'shigao', name: '视高·南部新城', type: 'office', cx: 1060, cy: 1332, rx: 66, ry: 50, rot: 0.03, tier: 2, demand: 13, cost: 0.90, short: '视高', places: ['视高'] },
  { id: 'danjingtai', name: '丹景台·城市之眼', type: 'leisure', cx: 1462, cy: 1212, rx: 56, ry: 42, rot: -0.03, tier: 2, demand: 11, cost: 0.78, short: '丹景台', places: ['丹景台'] },
  { id: 'konggangnan', name: '空港南·临空住区', type: 'residential', cx: 1580, cy: 1264, rx: 62, ry: 46, rot: 0.02, tier: 2, demand: 12, cost: 0.88, short: '空港南', places: ['空港南'] }
];

/* 不是车站地名的补充地名（放大后出现，供选址参考） */
const CD_EXTRA_PLACES = [
  { name: '人民南路', x: 790, y: 612, minor: true },
  { name: '天府大道', x: 848, y: 726, minor: true },
  { name: '合江亭', x: 812, y: 594, minor: true },
  { name: '浣花溪', x: 512, y: 548, minor: true },
  { name: '熊猫基地', x: 886, y: 250, minor: true },
  { name: '东安湖体育公园', x: 1276, y: 680, minor: true },
  { name: '锦城绿道', x: 592, y: 760, minor: true },
  { name: '青龙湖', x: 1132, y: 336, minor: true },
  { name: '龙泉山', x: 1502, y: 560, minor: true },
  { name: '环球中心', x: 892, y: 806, minor: true },
  { name: '棠湖公园', x: 374, y: 696, minor: true },
  { name: '桃花沟', x: 1642, y: 792, minor: true },
  // 大成都扩展区补充地名（放大后显示）
  { name: '鳌山', x: 2100, y: 998, minor: true },
  { name: '湖心岛', x: 620, y: 1394, minor: true },
  { name: '沱江湿地', x: 2332, y: 1312, minor: true },
  { name: '牧马山', x: 330, y: 1432, minor: true },
  { name: '龙泉山南段', x: 1320, y: 1436, minor: true },
  { name: '新津渡', x: 258, y: 1252, minor: true }
];

/* 大成都扩展区新增的可作站名地名（共 18 处，位于 2400×1500 底图的东侧与南侧） */
const CD_FREE_PLACES = [
  { name: '云顶山', x: 1868, y: 236 },
  { name: '淮州新城', x: 2040, y: 310 },
  { name: '沱江湾', x: 2238, y: 300 },
  { name: '简州新城', x: 1938, y: 660 },
  { name: '龙马湖', x: 2058, y: 660 },
  { name: '沱江新城', x: 2280, y: 770 },
  { name: '养马河', x: 2140, y: 892 },
  { name: '简阳老城', x: 2040, y: 1040 },
  { name: '东溪', x: 2212, y: 1150 },
  { name: '梨花溪', x: 150, y: 1206 },
  { name: '新津', x: 340, y: 1264 },
  { name: '天府农博园', x: 486, y: 1200 },
  { name: '黑龙滩', x: 620, y: 1336 },
  { name: '天府文创城', x: 842, y: 1232 },
  { name: '柴桑河湿地', x: 944, y: 1180 },
  { name: '视高', x: 1060, y: 1332 },
  { name: '丹景台', x: 1462, y: 1212 },
  { name: '空港南', x: 1580, y: 1264 }
];

/* 自由大城的 26 座既有站：开局即已建成，可免费接入线路，也可继续在别处新建车站 */
const CD_PRESET_PLACES = [
  '天府广场', '春熙路', '宽窄巷子', '建设路', '成都东客站', '火车北站', '火车南站', '金融城', '锦里',
  '成都大学', '兴隆湖', '双流机场', '天府机场', '三岔湖', '犀浦', '温江', '新都', '郫都', '龙泉驿',
  '简阳南', '简州新城', '淮州新城', '新津', '黑龙滩', '天府文创城', '视高'
];

/* 缩小地图时的片区题字（与底图题字同位置，缩小时加深加粗、放大后渐隐） */
const CD_DISTRICTS = [
  { name: '青羊', x: 575, y: 365 },
  { name: '锦江', x: 835, y: 388 },
  { name: '武侯', x: 655, y: 645 },
  { name: '成华', x: 905, y: 318 },
  { name: '金牛', x: 590, y: 296 },
  { name: '高新', x: 806, y: 700 },
  { name: '天府新区', x: 1002, y: 862 },
  { name: '温江', x: 192, y: 494 },
  { name: '郫都', x: 300, y: 190 },
  { name: '新都', x: 722, y: 104 },
  { name: '龙泉驿', x: 1272, y: 506 },
  { name: '双流', x: 300, y: 882 },
  { name: '东部新区', x: 1520, y: 838 },
  { name: '淮州新城', x: 2060, y: 118 },
  { name: '简州新城', x: 1912, y: 566 },
  { name: '新津', x: 272, y: 1182 },
  { name: '黑龙滩', x: 620, y: 1466 },
  { name: '视高', x: 1156, y: 1414 },
  { name: '空港南', x: 1702, y: 1338 }
];


/* 成都自由大城的完整数据集；多边形沿用 planner.js 的 plannerZonePoly */
const CD_DATA = {
  world: 'blank',
  terrain: 'chengdu',
  zoneDefs: CD_ZONE_DEFS,
  zones: CD_ZONE_DEFS.map((z, i) => Object.assign({}, z, { meta: TYPE_META[z.type], poly: plannerZonePoly(z, i) })),
  freePlaces: CD_FREE_PLACES,
  extraPlaces: CD_EXTRA_PLACES,
  presets: CD_PRESET_PLACES,
  districts: CD_DISTRICTS
};
