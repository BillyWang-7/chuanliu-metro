/* ============================================================
   自由大城（既有站 + 自建站）：功能区 / 地名 / 片区 / 选址判定
   ============================================================ */
'use strict';

const PLANNER_STATION_BASE = 46;   // 万元：自建站基础土地与建设费
const PLANNER_MAX_STATIONS = 64;   // 车站总数上限（含既有站，防止地图与存档无限膨胀）
const PLANNER_MIN_SPACING = 34;    // 世界像素：最近站距（约 1.3 km）

const PLANNER_LEGEND = [
  { type: 'commercial',  label: '商业圈' },
  { type: 'residential', label: '居住社区' },
  { type: 'office',      label: '商务办公' },
  { type: 'university',  label: '科教高校' },
  { type: 'tourism',     label: '文旅景区' },
  { type: 'leisure',     label: '休闲生态' },
  { type: 'hub',         label: '交通门户' },
  { type: 'airport',     label: '航空门户' },
  { type: 'suburb',      label: '近郊新城' }
];

const PLANNER_TYPE_PROFILE = {
  commercial:  '午后与夜晚最旺，周末客流还会再涨一截',
  residential: '早出晚归的潮汐特征最明显',
  office:      '早高峰集中进站、晚高峰集中出站',
  university:  '上下课与周末出行扎堆，寒暑假略淡',
  tourism:     '午后到夜间游客最密，周末更旺',
  leisure:     '午后与周末最热闹，适合家庭出游',
  hub:         '全天到发客流叠加，早晚高峰都忙',
  airport:     '商旅与接送机客流全天不断，大件行李多',
  suburb:      '以早晚通勤为主，平峰较淡'
};

/* ------------------------- 功能区定义 -------------------------
   cx/cy/rx/ry 为世界坐标；tier 1 = 城市级核心功能区，2 = 片区级 */
const PLANNER_ZONE_DEFS = [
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
const PLANNER_EXTRA_PLACES = [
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
const PLANNER_FREE_PLACES = [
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
const FREE_PRESET_PLACES = [
  '天府广场', '春熙路', '宽窄巷子', '建设路', '成都东客站', '火车北站', '火车南站', '金融城', '锦里',
  '成都大学', '兴隆湖', '双流机场', '天府机场', '三岔湖', '犀浦', '温江', '新都', '郫都', '龙泉驿',
  '简阳南', '简州新城', '淮州新城', '新津', '黑龙滩', '天府文创城', '视高'
];

/* 缩小地图时的片区题字（与底图题字同位置，缩小时加深加粗、放大后渐隐） */
const PLANNER_DISTRICTS = [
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

/* ------------------------- 预计算几何 ------------------------- */
function plannerZonePoly(z, idx) {
  const rng = mulberry32(9071 + idx * 131);
  const n = 26, pts = [];
  const c = Math.cos(z.rot || 0), s = Math.sin(z.rot || 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + Math.sin(a * 3 + idx * 1.7) * 0.035 + (rng() - 0.5) * 0.045;
    const lx = Math.cos(a) * z.rx * wob, ly = Math.sin(a) * z.ry * wob;
    pts.push([z.cx + lx * c - ly * s, z.cy + lx * s + ly * c]);
  }
  return pts;
}
const PLANNER_ZONES = PLANNER_ZONE_DEFS.map((z, i) => Object.assign({}, z, {
  meta: TYPE_META[z.type],
  poly: plannerZonePoly(z, i)
}));

function plannerZoneNorm(z, x, y) {
  const dx = x - z.cx, dy = y - z.cy;
  const c = Math.cos(-(z.rot || 0)), s = Math.sin(-(z.rot || 0));
  const ux = dx * c - dy * s, uy = dx * s + dy * c;
  const t = (ux * ux) / (z.rx * z.rx) + (uy * uy) / (z.ry * z.ry);
  return { t, inside: t <= 1, ux, uy };
}

/* 返回点位命中的功能区（重叠时取更靠近中心的功能区，核心区略有加成） */
function plannerZoneAt(x, y) {
  let best = null, bestScore = Infinity;
  for (const z of PLANNER_ZONES) {
    const q = plannerZoneNorm(z, x, y);
    if (!q.inside) continue;
    const score = q.t - (z.tier === 1 ? 0.07 : 0);
    if (score < bestScore) { bestScore = score; best = z; }
  }
  return best;
}

let _plannerPlaces = null;
function plannerPlaces() {
  if (_plannerPlaces) return _plannerPlaces;
  const cd = CITY_DEFS.chengdu;
  const list = cd.stations.map(s => ({
    name: s.name, x: s.x, y: s.y, type: s.type, demand: s.demand, minor: false
  }));
  PLANNER_FREE_PLACES.forEach(p => list.push({ name: p.name, x: p.x, y: p.y, type: 'residential', demand: 11, minor: false }));
  PLANNER_EXTRA_PLACES.forEach(p => list.push({ name: p.name, x: p.x, y: p.y, type: 'leisure', demand: 4, minor: true }));
  _plannerPlaces = list;
  return list;
}

/* 点位是否不可建站：河流 / 湖泊 / 出界 */
function plannerTerrainBlock(x, y) {
  const world = worldOf('blank');
  if (x < 26 || y < 26 || x > world.w - 26 || y > world.h - 26) return true;
  const ter = terrainFor('chengdu');
  // 已知地名点（如火车南站、锦里）本身就在江岸，允许贴岸设站，只拦截真正落水的点位
  let onNamedPlace = false;
  for (const p of plannerPlaces()) {
    if (!p.minor && dist(x, y, p.x, p.y) < 18) { onNamedPlace = true; break; }
  }
  if (!onNamedPlace) {
    for (const r of ter.rivers) if (distToPolyline(x, y, r) < 15) return true;
  }
  for (const l of ter.lakes) {
    const shrink = onNamedPlace ? 8 : 0;
    const dx = (x - l.cx) / Math.max(8, l.rx * 0.92 + 2 - shrink), dy = (y - l.cy) / Math.max(8, l.ry * 0.92 + 2 - shrink);
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

const PLANNER_DIRS = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
function plannerDirName(base, dx, dy) {
  let a = Math.atan2(dy, dx) * 180 / Math.PI; // 东=0，顺时针（屏幕 y 向下即南）
  if (a < 0) a += 360;
  return base + PLANNER_DIRS[Math.round(a / 45) % 8];
}

/* 给定坐标，推算可建车站的名称 / 类型 / 需求 / 造价 / 潜力
   cityOverride 用于开局播种既有站（此时全局 G 尚未建立） */
let _siteCache = { key: '', info: null };
function plannerSiteInfo(wx, wy, cityOverride) {
  const city = cityOverride || (G && G.city ? G.city : CITY_DEFS.blank);
  const useCache = !cityOverride;
  const cacheKey = useCache
    ? `${G && G.cityId}|${city.stations.length}|${G ? G.nextStationNo : 0}|${Math.round(wx * 2)}|${Math.round(wy * 2)}`
    : '';
  if (useCache && _siteCache.key === cacheKey && _siteCache.info) return _siteCache.info;
  const existing = city.stations || [];
  const used = new Set(existing.map(s => s.name));
  const terrainBlock = plannerTerrainBlock(wx, wy);
  // 最近车站
  let near = null, nd = Infinity;
  for (const s of existing) {
    const d = dist(wx, wy, s.x, s.y);
    if (d < nd) { nd = d; near = s; }
  }
  const tooClose = !!near && nd < PLANNER_MIN_SPACING;
  const maxed = existing.length >= PLANNER_MAX_STATIONS;
  const zone = terrainBlock ? null : plannerZoneAt(wx, wy);
  const type = zone ? zone.type : 'suburb';
  const meta = TYPE_META[type];

  // 命名：优先用附近尚未设站的地名，其次按方位派生
  let nearPlace = null, pd = Infinity;
  for (const p of plannerPlaces()) {
    if (p.minor) continue;
    const d = dist(wx, wy, p.x, p.y);
    if (d < pd) { pd = d; nearPlace = p; }
  }
  let name = '', nameFromPlace = null;
  if (!terrainBlock) {
    if (nearPlace && pd <= 50 && !used.has(nearPlace.name)) {
      name = nearPlace.name;
      nameFromPlace = nearPlace;
    } else if (nearPlace && pd <= 50 && used.has(nearPlace.name)) {
      name = plannerDirName(nearPlace.name, wx - nearPlace.x, wy - nearPlace.y);
      nameFromPlace = nearPlace;
    } else if (zone) {
      name = plannerDirName(zone.short, wx - zone.cx, wy - zone.cy);
    } else if (nearPlace && pd <= 50) {
      name = plannerDirName(nearPlace.name, wx - nearPlace.x, wy - nearPlace.y);
    } else {
      // 既不在功能区、也不靠地名：按最近片区题字 + 方位命名
      let d0 = null, dd = Infinity;
      for (const d of PLANNER_DISTRICTS) {
        const k = dist(wx, wy, d.x, d.y);
        if (k < dd) { dd = k; d0 = d; }
      }
      const base = d0 ? d0.name.split('·')[0] : '蓉城';
      name = plannerDirName(base, wx - (d0 ? d0.x : wx), wy - (d0 ? d0.y : wy));
    }
    let candidate = name, k = 2;
    while (used.has(candidate)) { candidate = name + k; k++; }
    name = candidate;
  }

  // 需求：功能区基础需求 × 中心衰减 + 紧邻已命名地名的加成
  let demand = 6, placeBonus = 0;
  if (zone) {
    const q = plannerZoneNorm(zone, wx, wy);
    const t = clamp(q.t, 0, 1);
    demand = Math.max(7, Math.round(zone.demand * (1.08 - 0.36 * t)));
    if (nearPlace && pd <= 32) placeBonus = 2;
    else if (nearPlace && pd <= 52) placeBonus = 1;
    demand = Math.min(20, demand + placeBonus);
  } else {
    demand = 6;
  }
  const costMult = zone ? zone.cost : 0.68;
  const cost = terrainBlock ? 0 : Math.round(PLANNER_STATION_BASE * costMult);
  const rating = demand >= 16 ? 5 : demand >= 13 ? 4 : demand >= 10 ? 3 : demand >= 8 ? 2 : 1;

  let reason = '';
  if (terrainBlock) reason = '水面或边界之外无法设站';
  else if (maxed) reason = `自建车站已达上限（${PLANNER_MAX_STATIONS} 座）`;
  else if (tooClose) reason = `离「${near.name}」太近（需间隔 1.3 km 以上）`;
  else if (!zone) reason = '功能区之外：仅作城郊站，客流潜力较低';

  const valid = !terrainBlock && !tooClose && !maxed;
  const result = {
    x: wx, y: wy, valid, terrainBlock, water: terrainBlock, tooClose, maxed,
    nearName: near ? near.name : '', nearDist: nd, reason,
    zone, zoneId: zone ? zone.id : null, zoneName: zone ? zone.name : (terrainBlock ? '—' : '城郊地区'),
    inZone: !!zone, type, meta, name, demand, cost, rating, placeBonus,
    place: nameFromPlace, placeDist: pd, usedName: used.has(name)
  };
  if (useCache) _siteCache = { key: cacheKey, info: result };
  return result;
}

/* 把一次选址结果转为站点记录（由引擎或开局播种调用） */
function plannerMakeStationRecord(info, id, day) {
  const meta = info.meta;
  const profile = PLANNER_TYPE_PROFILE[info.type] || PLANNER_TYPE_PROFILE.suburb;
  const where = info.zone
    ? `位于「${info.zone.name}」${info.zone.tier === 1 ? '核心区' : '片区'}，周边以${meta.label}功能为主`
    : '位于城市功能区之外，属于自建城郊站';
  const desc = `${where}，${profile}。${info.place && info.placeDist <= 52 ? `紧邻「${info.place.name}」地名，自带辨识度与到站客流。` : ''}`;
  return {
    id, name: info.name, x: info.x, y: info.y,
    district: info.zone ? info.zone.name : '城郊地区',
    type: info.type, demand: info.demand, desc,
    custom: true, preset: false, zoneId: info.zoneId, zoneName: info.zoneName,
    buildCost: info.cost, builtDay: day != null ? day : (G ? G.day : 1),
    baseName: info.name, rating: info.rating
  };
}

/* 开局播种：把 FREE_PRESET_PLACES 中的地名直接建成「既有站」（免费、不可拆除） */
function plannerSeedCity(g) {
  if (!g || !g.city || !g.city.selfBuild) return;
  const city = g.city;
  const byName = {};
  plannerPlaces().forEach(p => { if (!p.minor) byName[p.name] = p; });
  FREE_PRESET_PLACES.forEach((name, idx) => {
    const pl = byName[name];
    if (!pl) return;
    const info = plannerSiteInfo(pl.x, pl.y, city);
    const id = 'P' + (g.nextStationNo++);
    const rec = plannerMakeStationRecord(info, id, g.day || 1);
    rec.custom = false;
    rec.preset = true;
    rec.buildCost = 0;
    rec.rating = info.rating;
    rec.desc = `既有站 · ${info.zone ? '位于「' + info.zone.name + '」' + (info.zone.tier === 1 ? '核心区' : '片区') : '城郊地区'}，周边以${info.meta.label}功能为主，${PLANNER_TYPE_PROFILE[info.type] || ''}。`;
    city.stations.push(rec);
    city.stationMap[id] = rec;
    g.stationState[id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
    g.spawnAcc[id] = 0;
  });
}

/* 旧版自由模式存档升级：保留玩家原有车站与线路，补齐尚未拥有的既有站 */
function plannerTopUpPresets(g) {
  if (!g || !g.city || !g.city.selfBuild) return 0;
  const city = g.city;
  const usedNames = new Set(city.stations.map(s => s.name));
  const byName = {};
  plannerPlaces().forEach(p => { if (!p.minor) byName[p.name] = p; });
  let added = 0;
  FREE_PRESET_PLACES.forEach(name => {
    if (usedNames.has(name)) return;
    const pl = byName[name];
    if (!pl) return;
    const info = plannerSiteInfo(pl.x, pl.y, city);
    const id = 'P' + (g.nextStationNo++);
    const rec = plannerMakeStationRecord(info, id, g.day || 1);
    rec.custom = false;
    rec.preset = true;
    rec.buildCost = 0;
    rec.rating = info.rating;
    rec.desc = `既有站 · ${info.zone ? '位于「' + info.zone.name + '」' + (info.zone.tier === 1 ? '核心区' : '片区') : '城郊地区'}，周边以${info.meta.label}功能为主，${PLANNER_TYPE_PROFILE[info.type] || ''}。`;
    city.stations.push(rec);
    city.stationMap[id] = rec;
    g.stationState[id] = { level: 1, waiting: [], todayIn: 0, todayOut: 0 };
    g.spawnAcc[id] = 0;
    usedNames.add(name);
    added++;
  });
  return added;
}

/* ============================================================
   自由大城 · 地图图层（功能区 / 分层标签 / 选址预览）
   ============================================================ */
function drawPlannerZones(ctx, now, nf) {
  if (!G || !G.city.selfBuild) return;
  const zoom = cam.zoom;
  const focus = G.zoneFocus;
  const siteZoneId = G.site && G.site.info ? G.site.info.zoneId : null;
  let hoverZoneId = null;
  if (pointerInside && !drag.active && !G.draft && !G.ext) {
    const hz = plannerZoneAt(pointerWorld.x, pointerWorld.y);
    if (hz) hoverZoneId = hz.id;
  }
  ctx.save();
  for (const z of PLANNER_ZONES) {
    // 视口裁剪：页面放大后只绘制屏幕内的功能区，减少大城 66 片区域的重复路径开销
    const sc = worldToScreen(z.cx, z.cy);
    const reach = Math.max(z.rx, z.ry) * zoom * 1.22;
    if (sc.x + reach < 310 || sc.x - reach > view.w + 20 || sc.y + reach < -20 || sc.y - reach > view.h + 20) continue;
    // worldToScreen 返回 {x, y}，而 sPath 需要 [x, y] 数组：此前直接传对象，功能区在游戏地图上从未真正画出来
    const pts = z.poly.map(p => { const q = worldToScreen(p[0], p[1]); return [q.x, q.y]; });
    const focused = focus === z.type;
    const dimmed = !!focus && !focused;
    const hot = !dimmed && (focused || z.id === siteZoneId || (G.planSite && z.id === hoverZoneId));
    let a = z.tier === 1 ? 0.20 : 0.135;
    if (zoom < 0.55) a *= 0.9;
    if (focused) a = 0.31; else if (dimmed) a *= 0.38;
    if (hot && !focused) a = Math.max(a, 0.30);
    // 选址模式：功能区整体提亮、描边改实线，「哪里能建站」一眼可见
    const planning = G.planSite && !dimmed;
    if (planning) a = Math.max(a, z.tier === 1 ? 0.42 : 0.32);
    ctx.fillStyle = hexToRgba(z.meta.color, a);
    sPath(ctx, pts, true); ctx.fill();
    if (z.tier === 1 || hot) {
      ctx.fillStyle = hexToRgba(z.meta.color, dimmed ? 0.025 : (hot ? 0.10 : 0.05));
      sPath(ctx, pts, true); ctx.fill();
    }
    ctx.strokeStyle = hexToRgba(z.meta.color, dimmed ? 0.22 : (hot ? 0.92 : (planning ? 0.78 : 0.52)));
    ctx.lineWidth = hot ? 2.1 : (planning ? 1.6 : 1.05);
    if (!hot && !planning) ctx.setLineDash([4, 4]);
    sPath(ctx, pts, true); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function plannerLabelCollides(taken, b) {
  for (const r of taken) if (b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]) return true;
  return false;
}

function plannerDrawDistrictLabels(ctx, zoom) {
  if (zoom > 1.2) return;
  const a = zoom <= 0.6 ? 0.4 : zoom <= 0.92 ? lerp(0.4, 0.14, (zoom - 0.6) / 0.32) : lerp(0.14, 0, (zoom - 0.92) / 0.28);
  if (a <= 0.015) return;
  const fs = clamp(27 * zoom / 0.6, 19, 34);
  const gap = fs * 0.18;
  const font = `700 ${fs}px "Songti SC","STSong","SimSun",serif`;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.lineJoin = 'round';
  for (const d of PLANNER_DISTRICTS) {
    const p = worldToScreen(d.x, d.y);
    if (p.x < 335 || p.x > view.w - 24 || p.y < 18 || p.y > view.h - 18) continue;
    const chars = Array.from(d.name);
    let total = 0;
    const ws = chars.map(ch => { const w = ctx.measureText(ch).width; total += w + gap; return w; });
    total -= gap;
    let cx = p.x - total / 2;
    ctx.strokeStyle = `rgba(248,243,231,${(a * 0.7).toFixed(3)})`;
    ctx.lineWidth = Math.max(3, fs * 0.14);
    ctx.fillStyle = `rgba(34,62,56,${(a * 0.92).toFixed(3)})`;
    for (let i = 0; i < chars.length; i++) {
      ctx.textAlign = 'left';
      ctx.strokeText(chars[i], cx, p.y);
      ctx.fillText(chars[i], cx, p.y);
      cx += ws[i] + gap;
    }
  }
  ctx.restore();
}

function plannerDrawZoneLabels(ctx, zoom, taken, occ) {
  const focus = G.zoneFocus;
  const siteZoneId = G.site && G.site.info ? G.site.info.zoneId : null;
  let hoverZoneId = null;
  if (pointerInside && !drag.active && !G.draft && !G.ext) {
    const hz = plannerZoneAt(pointerWorld.x, pointerWorld.y);
    if (hz) hoverZoneId = hz.id;
  }
  const list = [];
  for (const z of PLANNER_ZONES) {
    const hot = z.id === siteZoneId || z.id === hoverZoneId;
    const focused = focus === z.type;
    if (focus && !focused && !hot) continue;
    const visible = focused || hot || G.planSite || zoom >= (z.tier === 1 ? 0.5 : 0.72);
    if (!visible) continue;
    let pr = z.tier === 1 ? 40 : 20;
    pr += z.demand;
    if (focused) pr += 400;
    if (hot) pr += 260;
    list.push({ z, pr });
  }
  list.sort((a, b) => b.pr - a.pr);
  ctx.save();
  ctx.textBaseline = 'middle';
  for (const it of list) {
    const z = it.z, meta = z.meta;
    // 视口裁剪：屏幕外的功能区不必参与标签排版与碰撞测试
    const sc0 = worldToScreen(z.cx, z.cy);
    const reach0 = Math.max(z.rx, z.ry) * zoom + 40;
    if (sc0.x + reach0 < 322 || sc0.x - reach0 > view.w + 10 || sc0.y + reach0 < -10 || sc0.y - reach0 > view.h + 10) continue;
    const p = worldToScreen(z.cx, z.cy - z.ry * 0.56);
    if (p.x < 332 || p.x > view.w - 12 || p.y < 12 || p.y > view.h - 12) continue;
    const mainFont = `700 10.5px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    const typeFont = `600 8.5px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    const hot = z.id === siteZoneId || z.id === hoverZoneId;
    const focused = focus === z.type;
    ctx.font = mainFont;
    const nameW = ctx.measureText(z.name).width;
    ctx.font = typeFont;
    const showType = zoom >= 0.72 || focused || hot;
    const typeTxt = meta.label;
    const typeW = showType ? ctx.measureText(typeTxt).width + 6 : 0;
    const w = 8 + 6 + 5 + nameW + typeW + 8;
    const h = 19;
    const bx = p.x - w / 2, by = p.y - h / 2;
    const box = [bx - 2, by - 1.5, bx + w + 2, by + h + 1.5];
    if (plannerLabelCollides(taken, box)) continue;
    // 胶囊底
    ctx.fillStyle = hot ? 'rgba(255,252,243,0.97)' : 'rgba(252,247,236,0.88)';
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 9.5); ctx.fill();
    ctx.strokeStyle = hexToRgba(meta.color, hot || focused ? 0.95 : 0.6);
    ctx.lineWidth = hot || focused ? 1.5 : 1;
    ctx.stroke();
    // 类型色点
    ctx.fillStyle = meta.color;
    ctx.beginPath(); ctx.arc(bx + 11, by + h / 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
    // 名称
    ctx.font = mainFont; ctx.textAlign = 'left'; ctx.fillStyle = '#233b37';
    ctx.fillText(z.name, bx + 19, by + h / 2 + 0.5);
    // 类型小字（缩小时省略，放大后出现）
    if (showType) {
      ctx.font = typeFont; ctx.fillStyle = meta.color;
      ctx.fillText(typeTxt, bx + 19 + nameW + 6, by + h / 2 + 0.7);
    }
    taken.push(box); occ.push({ box, id: null });
  }
  ctx.restore();
}

function plannerDrawPlaceLabels(ctx, zoom, taken, occ) {
  const city = G.city;
  const places = plannerPlaces();
  const showMinor = zoom >= 0.82;
  const fs = zoom >= 1.15 ? 11.2 : zoom >= 0.78 ? 10.4 : 9.6;
  const fsMinor = zoom >= 1.15 ? 10 : 9.2;
  const list = [];
  places.forEach((pl, idx) => {
    if (pl.minor && !showMinor) return;
    // 已被自建车站占用的地名不再重复标注
    let covered = false;
    for (const st of city.stations) { if (dist(st.x, st.y, pl.x, pl.y) < 25) { covered = true; break; } }
    if (covered) return;
    const minZ = pl.minor ? 0.82 : (pl.demand >= 13 ? 0 : pl.demand >= 10 ? 0.55 : 0.7);
    if (zoom < minZ) return;
    let pr = pl.minor ? 6 : pl.demand;
    if (!pl.minor && (pl.type === 'hub' || pl.type === 'airport')) pr += 8;
    if (!pl.minor && pl.demand >= 15) pr += 5;
    list.push({ pl, pr, idx });
  });
  list.sort((a, b) => (b.pr - a.pr) || (a.idx - b.idx));
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const it of list) {
    const pl = it.pl;
    const p = worldToScreen(pl.x, pl.y);
    if (p.x < 330 || p.x > view.w - 10 || p.y < 10 || p.y > view.h - 10) continue;
    const font = `${pl.minor ? '500' : '600'} ${pl.minor ? fsMinor : fs}px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif`;
    ctx.font = font;
    const w = ctx.measureText(pl.name).width;
    const H = 12;
    const cands = [
      { box: [p.x + 6, p.y - H / 2, p.x + 6 + w, p.y + H / 2], tx: p.x + 6, ty: p.y, align: 'left' },
      { box: [p.x - 6 - w, p.y - H / 2, p.x - 6, p.y + H / 2], tx: p.x - 6, ty: p.y, align: 'right' },
      { box: [p.x - w / 2, p.y - 8 - H, p.x + w / 2, p.y - 8], tx: p.x, ty: p.y - 8 - H / 2, align: 'center' },
      { box: [p.x - w / 2, p.y + 8, p.x + w / 2, p.y + 8 + H], tx: p.x, ty: p.y + 8 + H / 2, align: 'center' }
    ];
    let chosen = null;
    for (const c of cands) {
      const b = [c.box[0] - 2, c.box[1] - 1, c.box[2] + 2, c.box[3] + 1];
      if (plannerLabelCollides(taken, b)) continue;
      chosen = { ...c, eb: b };
      break;
    }
    if (!chosen) continue;
    // 地名点
    const col = TYPE_META[pl.type] ? TYPE_META[pl.type].color : '#70857f';
    if (pl.minor) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = 'rgba(252,248,238,0.9)'; ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeStyle = 'rgba(84,106,100,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(-2, -2, 4, 4);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(252,248,238,0.95)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.75, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = chosen.align;
    ctx.lineWidth = pl.minor ? 2.6 : 3;
    ctx.strokeStyle = 'rgba(252,248,238,0.88)';
    ctx.strokeText(pl.name, chosen.tx, chosen.ty + 0.5);
    ctx.fillStyle = pl.minor ? 'rgba(70,90,84,0.62)' : 'rgba(38,60,56,0.84)';
    ctx.fillText(pl.name, chosen.tx, chosen.ty + 0.5);
    taken.push(chosen.eb); occ.push({ box: chosen.eb, id: null });
  }
  ctx.restore();
}

function drawPlannerOverlayLabels(ctx, now, occ) {
  if (!G) return;
  const zoom = cam.zoom;
  const taken = [];
  // 已建车站占位，避免地名标签压住站名与站点
  for (const s of G.city.stations) {
    const p = worldToScreen(s.x, s.y);
    taken.push([p.x - 12, p.y - 12, p.x + 12, p.y + 12]);
  }
  plannerDrawDistrictLabels(ctx, zoom);
  plannerDrawZoneLabels(ctx, zoom, taken, occ);
  plannerDrawPlaceLabels(ctx, zoom, taken, occ);
}

function plannerDrawBubble(ctx, px, py, info, pending) {
  const meta = info.meta;
  const valid = info.valid;
  const accent = !valid || (!pending && G.cash < info.cost) ? '#c24b32' : meta.color;
  const title = pending ? `待建 · ${info.name}站` : (valid ? `${info.name}站  ${'★'.repeat(info.rating)}${'☆'.repeat(5 - info.rating)}` : '不能在这里设站');
  let l2, l3;
  if (info.terrainBlock) {
    l2 = '水面 / 地图边界'; l3 = info.reason || '请换一块陆地';
  } else if (info.tooClose) {
    l2 = `离「${info.nearName}」过近`; l3 = info.reason || '需间隔 1.3 km 以上';
  } else if (info.maxed) {
    l2 = '自建车站已达上限'; l3 = info.reason || '';
  } else {
    l2 = `${info.zoneName} · ${meta.label} · 日客流基数 ${info.demand}`;
    if (pending) {
      const over = G.cash < info.cost;
      l3 = `建站 ${fmtMoney(info.cost)} · Enter 确认${over ? ' · 资金不足' : ''}`;
    } else {
      const over = G.cash < info.cost;
      l3 = `建站 ${fmtMoney(info.cost)} · 点击选址${over ? ' · 资金不足' : ''}${!info.zone ? ' · 城郊潜力低' : ''}`;
    }
  }
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = '700 12px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const w1 = ctx.measureText(title).width;
  ctx.font = '500 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  const w2 = ctx.measureText(l2).width;
  const w3 = ctx.measureText(l3).width;
  const bw = Math.max(150, Math.ceil(Math.max(w1, w2, w3)) + 24);
  const bh = 62;
  let bx = px + 18, by = py - bh - 14;
  if (bx + bw > view.w - 14) bx = px - 18 - bw;
  if (by < 70) by = py + 20;
  bx = clamp(bx, 330, view.w - bw - 12);
  by = clamp(by, 70, view.h - bh - 112);
  ctx.shadowColor = 'rgba(20,40,36,0.24)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = 'rgba(253,249,240,0.975)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = hexToRgba(accent, 0.8); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 11); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '700 12px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#1b3330';
  ctx.fillText(title, bx + 12, by + 16);
  ctx.font = '500 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillStyle = '#52665f';
  ctx.fillText(l2, bx + 12, by + 33);
  ctx.fillStyle = accent;
  ctx.font = '600 10px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
  ctx.fillText(l3, bx + 12, by + 49);
  ctx.restore();
}

function drawPlannerSitePreview(ctx, now) {
  if (!G || !G.planSite) return;
  const world = worldOf('blank');
  // 待建站标记 + 信息气泡
  if (G.site) {
    const info = plannerSiteInfo(G.site.x, G.site.y);
    G.site.info = info;
    const p = worldToScreen(G.site.x, G.site.y);
    const col = info.valid && G.cash >= info.cost ? (info.zone ? info.meta.color : '#8b7a46') : '#c24b32';
    const rr = 15 + 2.2 * Math.sin(now / 220);
    ctx.save();
    ctx.fillStyle = hexToRgba(col, 0.16);
    ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,253,247,0.96)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -(now / 70) % 9;
    ctx.beginPath(); ctx.arc(p.x, p.y, rr, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(p.x, p.y, 6.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 待建站的信息与确认按钮由标记旁的 HTML 浮卡承担，这里不再叠一层气泡
    if (!document.getElementById('site-card')) plannerDrawBubble(ctx, p.x, p.y, info, true);
    return;
  }
  // 悬停幽灵预览
  if (!pointerInside || drag.active) return;
  if (pointerWorld.x < 0 || pointerWorld.y < 0 || pointerWorld.x > world.w || pointerWorld.y > world.h) return;
  const info = plannerSiteInfo(pointerWorld.x, pointerWorld.y);
  const p = worldToScreen(pointerWorld.x, pointerWorld.y);
  ctx.save();
  if (info.valid) {
    const col = info.zone ? info.meta.color : '#8b7a46';
    const over = G.cash < info.cost;
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = 'rgba(255,253,247,0.92)'; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = over ? '#c24b32' : col; ctx.lineWidth = 2.2; ctx.setLineDash([4, 4]);
    ctx.lineDashOffset = -(now / 80) % 8;
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = hexToRgba(over ? '#c24b32' : col, 0.26);
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = over ? '#c24b32' : col; ctx.lineWidth = 1.8; ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(192,73,50,0.9)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 5); ctx.lineTo(p.x + 5, p.y + 5);
    ctx.moveTo(p.x + 5, p.y - 5); ctx.lineTo(p.x - 5, p.y + 5); ctx.stroke();
  }
  ctx.restore();
  plannerDrawBubble(ctx, p.x, p.y, info, false);
}

/* 新站落成动效：以站点为圆心扩散两圈功能区色的涟漪 */
function drawStationFlash(ctx, now) {
  if (!G || !G.flash) return;
  const st = G.city.stationMap[G.flash.id];
  const age = now - G.flash.t;
  if (!st || age > 1100 || age < 0) { G.flash = null; return; }
  const p = worldToScreen(st.x, st.y);
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const k = clamp(age / 1100 - i * 0.2, 0, 1);
    if (k <= 0) continue;
    ctx.strokeStyle = hexToRgba(TYPE_META[st.type].color, (1 - k) * 0.85);
    ctx.lineWidth = 3.2 - k * 1.8;
    ctx.beginPath(); ctx.arc(p.x, p.y, 9 + k * 36, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/* ============================================================
   自由大城 · 选址 / 拆除交互
   ============================================================ */
function exitPlanSite(silent) {
  if (!G) return;
  const was = G.planSite || !!G.site;
  G.planSite = false; G.site = null;
  const cvs = document.getElementById('game-canvas');
  if (cvs) cvs.classList.remove('crosshair');
  if (was && !silent) {
    toast('已退出选址模式', '已建车站与线路不受影响；随时可以再点左侧「选址建站」。', 'info', 2800);
  }
  if (was && silent && typeof syncUI === 'function') syncUI(true);
}
function togglePlanSite() {
  if (!G || !G.city.selfBuild) return;
  if (G.draft) { toast('先完成当前线路', '正在规划新线路：请先按 Enter 通车或取消，再选址建站。', 'info', 3000); return; }
  if (G.ext) { toast('先完成当前延伸', '正在延伸既有线路：请先确认或取消，再选址建站。', 'info', 3000); return; }
  if (G.planSite) {
    if (G.site) { G.site = null; if (typeof syncUI === 'function') syncUI(true); return; }
    exitPlanSite(false); return;
  }
  G.planSite = true; G.site = null;
  G.selectedLine = null; G.selectedStation = null; G.confirmDemolishLine = null; G.confirmRemoveStation = null; G.highlightPair = null;
  if (typeof syncUI === 'function') syncUI(true);
  toast('选址模式', '第 1 步：点击地图上的彩色功能区选点；第 2 步：点标记旁的「确认建站」（或按 Enter）。可连续建站，Esc 退出。', 'info', 5200);
}
function attemptPlanSite(wx, wy) {
  if (!G || !G.planSite) return;
  const info = plannerSiteInfo(wx, wy);
  if (info.terrainBlock) { toast('这里无法设站', '水面与地图边界不能建站，请换一块陆地。', 'warn', 2800); return; }
  if (info.tooClose) { toast('离已有车站太近', info.reason + '。', 'warn', 3000); return; }
  if (info.maxed) { toast('车站已达上限', info.reason + '。', 'warn', 3000); return; }
  G.site = { x: wx, y: wy, info };
  if (typeof updateDock === 'function') updateDock();
  if (typeof renderSidebar === 'function') renderSidebar();
}
function clearPendingSite() {
  if (!G || !G.site) return;
  G.site = null;
  if (typeof syncUI === 'function') syncUI(true);
}
function confirmSite() {
  if (!G || !G.site) return;
  const info = plannerSiteInfo(G.site.x, G.site.y);
  G.site.info = info;
  if (!info.valid) { toast('这里不能建站', (info.reason || '请换一个位置') + '。', 'warn', 3000); return; }
  if (G.cash < info.cost) {
    toast('资金不足', `在「${info.zoneName}」建站需要 ${fmtMoney(info.cost)}，还差 ${fmtMoney(info.cost - G.cash)}。可以先通一条线回笼资金。`, 'warn', 3600);
    return;
  }
  const id = 'P' + G.nextStationNo++;
  const rec = plannerMakeStationRecord(info, id);
  G.cash -= info.cost;
  addStationRecord(rec);
  rebuildRoutes(false);
  saveGame();
  G.site = null;
  const count = G.city.stations.filter(s => s.custom).length;
  G.flash = { id, t: performance.now() };
  toast(`建成「${rec.name}」站`, `${info.meta.label} · ${info.zoneName} · 预计日客流基数 ${info.demand} · 潜力 ${'★'.repeat(info.rating)}。已亲手新建 ${count} 座车站${G.planSite ? '，可继续选点' : ''}。`, 'success', 4600);
  if (typeof checkTutorial === 'function') checkTutorial();
  if (typeof syncUI === 'function') syncUI(true);
}
function requestRemoveStation(stationId) {
  if (!G) return;
  const id = stationId || G.selectedStation;
  const st = id ? G.city.stationMap[id] : null;
  if (!st || !st.custom) return;
  if (G.lines.some(l => l.stationIds.includes(id))) {
    toast('该站仍在线路上', '请先拆除或调整经过这座车站的线路，才能拆除车站。', 'warn', 3400);
    return;
  }
  const now = performance.now();
  if (G.confirmRemoveStation === id && now < G.confirmRemoveUntil) { removeStation(id); return; }
  G.confirmRemoveStation = id; G.confirmRemoveUntil = now + 4200;
  if (typeof syncUI === 'function') syncUI(true);
}
function removeStation(stationId) {
  if (!G) return;
  const city = G.city, id = stationId;
  const idx = city.stations.findIndex(s => s.id === id);
  if (idx < 0) return;
  if (G.lines.some(l => l.stationIds.includes(id))) {
    G.confirmRemoveStation = null;
    toast('该站仍在线路上', '请先拆除经过这座车站的线路。', 'warn', 3000);
    if (typeof syncUI === 'function') syncUI(true);
    return;
  }
  const st = city.stations[idx];
  const refund = Math.round((st.buildCost || 0) * 0.5);
  G.cash += refund;
  city.stations.splice(idx, 1);
  delete city.stationMap[id]; delete G.stationState[id]; delete G.spawnAcc[id];
  G.confirmRemoveStation = null;
  if (G.selectedStation === id) G.selectedStation = null;
  rebuildRoutes(false);
  saveGame();
  toast(`已拆除「${st.name}」站`, `土地退回与残值回收 ${fmtMoney(refund)}（建站投入的 50%）。`, 'info', 3600);
  if (typeof syncUI === 'function') syncUI(true);
}
