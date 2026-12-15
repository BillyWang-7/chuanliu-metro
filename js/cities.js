/* ============================================================
   城市、车站与线路配色数据
   ============================================================ */
'use strict';

const LINE_COLORS = [
  '#E4573D', // 1 朱砂
  '#2F72B8', // 2 靛蓝
  '#E3A63A', // 3 琥珀
  '#2F9D82', // 4 松石
  '#8B63C7', // 5 藤紫
  '#D85A8A', // 6 海棠
  '#2A9DB5', // 7 湖青
  '#D97B32', // 8 蜜橘
  '#7C9A3D', // 9 橄榄
  '#5C6F8A'  // 10 岩灰
];

const TYPE_META = {
  hub:         { label: '交通枢纽', color: '#3568b8', short: '枢纽' },
  office:      { label: '商务办公', color: '#3d6c9b', short: '办公' },
  residential: { label: '居住社区', color: '#b57b34', short: '居住' },
  commercial:  { label: '商业中心', color: '#d1583f', short: '商业' },
  tourism:     { label: '文旅景区', color: '#2b907b', short: '文旅' },
  leisure:     { label: '休闲公园', color: '#4b9a7a', short: '休闲' },
  university:  { label: '大学校区', color: '#7b5cc7', short: '高校' },
  airport:     { label: '航空门户', color: '#2f7fa8', short: '机场' },
  suburb:      { label: '近郊新城', color: '#8b7a46', short: '新城' }
};

const CITY_DEFS = {
  chengdu: {
    id: 'chengdu',
    name: '成都',
    fullName: '成都 · 公园城市',
    english: 'CHENGDU',
    tagline: '在千年锦官城的地下，织一张通往未来的网。',
    intro: '从天府广场的太阳神鸟到兴隆湖畔的实验室，从宽窄巷子的盖碗茶到金融城的加班灯。四重环线、府河南河与锦江，把烟火与野心揉进同一座城。',
    difficulty: '进阶',
    stars: 2,
    accent: '#c9472f',
    accentSoft: '#f3ddd4',
    startCash: 3600,
    startDay: 1,
    startHour: 6,
    seed: 20260618,
    features: ['一环至绕城 · 四重环线', '府河南河 · 锦江汇流', '双流机场 · 天府国际机场', '62 座地标车站 · 13 个片区'],
    completionBonus: 1200,
    milestones: [
      { id: 'm1', riders: 80000, cash: 450, title: '首航补贴到账', note: '日均客流突破 8 万，市财政拨付首批运营补贴。' },
      { id: 'm2', riders: 220000, cash: 900, title: 'TOD 开发反哺', note: '沿线地块升值，地铁集团获得综合开发收益。' },
      { id: 'm3', riders: 380000, cash: 1500, title: '绿色出行示范城市', note: '客流突破 38 万，省级奖励资金已到账。' }
    ],
    goals: [
      { id: 'lines', type: 'lines', label: '开通 4 条地铁线路', target: 4, unit: '条' },
      { id: 'coverage', type: 'coverage', label: '覆盖 28 座车站', target: 28, unit: '座' },
      { id: 'riders', type: 'riders', label: '近 3 日日均客流 45 万', target: 450000, unit: '人次' },
      { id: 'satisfaction', type: 'satisfaction', label: '市民满意度达到 78', target: 78, unit: '' }
    ],
    sampleLines: [
      ['pidou', 'xipu', 'xizhan', 'yipin', 'kuanzhai', 'tfplaza', 'chunxi', 'dongjiao', 'dongzhan', 'sansheng', 'longquan'],
      ['xindu', 'beizhan', 'wenshu', 'tfplaza', 'tiyu', 'nijiaqiao', 'tongzilin', 'nanzhan', 'gaoxin', 'jinrong', 'fuhua', 'shiji', 'tfs3', 'tfs5', 'xibo', 'kexue'],
      ['wenjiang', 'yixin', 'shuangliu', 'jinsha', 'qingyang', 'renmin', 'tfplaza', 'chuanda', 'jincheng', 'shiji'],
      ['chengdudaxue', 'dongzhan', 'longquan', 'donganhu', 'konggang', 'tianfubei', 'tianfujichang']
    ],
    stations: [
      { id: 'tfplaza',   name: '天府广场',     x: 760,  y: 435,  district: '锦江·春熙', type: 'hub',         demand: 18, desc: '城市原点，四重环线与多条地铁在此交汇，全天客流不断。' },
      { id: 'chunxi',    name: '春熙路',       x: 826,  y: 422,  district: '锦江·春熙', type: 'commercial',  demand: 18, desc: '百年金街与太古里相邻，购物、约会与游客客流叠加。' },
      { id: 'renmin',    name: '人民公园',     x: 704,  y: 458,  district: '青羊·文博', type: 'leisure',     demand: 12, desc: '鹤鸣茶社与保路纪念碑，老成都最松弛的一角。' },
      { id: 'kuanzhai',  name: '宽窄巷子',     x: 658,  y: 404,  district: '青羊·文博', type: 'tourism',     demand: 14, desc: '青砖黛瓦的清代街巷，游客与咖啡香并存。' },
      { id: 'wenshu',    name: '文殊院',       x: 748,  y: 356,  district: '青羊·文博', type: 'tourism',     demand: 10, desc: '红墙古刹，香火、素斋与园林吸引着全城来客。' },
      { id: 'qingyang',  name: '青羊宫',       x: 606,  y: 482,  district: '青羊·文博', type: 'tourism',     demand: 9,  desc: '川西第一道观，被锦江与绿荫环抱。' },
      { id: 'tiyu',      name: '省体育馆',     x: 688,  y: 522,  district: '武侯·生活', type: 'hub',         demand: 12, desc: '演出、赛事与地铁换乘叠加的文体节点。' },
      { id: 'jinli',     name: '锦里',         x: 624,  y: 566,  district: '武侯·生活', type: 'tourism',     demand: 13, desc: '紧邻武侯祠的仿古街，入夜后灯笼最盛。' },
      { id: 'jianshe',   name: '建设路',       x: 905,  y: 366,  district: '成华·烟火', type: 'commercial',  demand: 14, desc: '高校与夜市交界的条条美食街，越晚越热闹。' },
      { id: 'dongjiao',  name: '东郊记忆',     x: 952,  y: 412,  district: '成华·烟火', type: 'tourism',     demand: 10, desc: '老厂房改造的音乐与创意园区，展览演出密集。' },
      { id: 'dongzhan',  name: '成都东客站',   x: 1022, y: 435,  district: '成华·烟火', type: 'hub',         demand: 18, desc: '高铁、长途与城市轨道汇合的东部门户。' },
      { id: 'beizhan',   name: '火车北站',     x: 736,  y: 300,  district: '金牛·门户', type: 'hub',         demand: 18, desc: '老牌铁路枢纽，改造后仍是城北第一门户。' },
      { id: 'dongwu',    name: '动物园',       x: 842,  y: 276,  district: '成华·烟火', type: 'leisure',     demand: 11, desc: '周末亲子目的地，邻近熊猫基地的竹林。' },
      { id: 'xizhan',    name: '成都西站',     x: 414,  y: 438,  district: '青羊·文博', type: 'hub',         demand: 14, desc: '通往温江、郫都的城西综合交通枢纽。' },
      { id: 'chadianzi', name: '茶店子',       x: 494,  y: 345,  district: '金牛·门户', type: 'residential', demand: 10, desc: '成熟的大型居住区，早高峰通勤客源稳定。' },
      { id: 'yipin',     name: '一品天下',     x: 536,  y: 422,  district: '金牛·门户', type: 'commercial',  demand: 9,  desc: '美食街与社区商业混搭的城西会客厅。' },
      { id: 'jinsha',    name: '金沙遗址',     x: 488,  y: 488,  district: '青羊·文博', type: 'tourism',     demand: 9,  desc: '太阳神鸟出土地，博物馆与遗址公园相邻。' },
      { id: 'xipu',      name: '犀浦',         x: 342,  y: 352,  district: '郫都',     type: 'residential', demand: 11, desc: '高校环绕的城西枢纽，通勤与求学客流叠加。' },
      { id: 'wenjiang',  name: '温江',         x: 168,  y: 566,  district: '温江',     type: 'residential', demand: 8,  desc: '花木之乡与大学城，宜居的西部新城。' },
      { id: 'pidou',     name: '郫都',         x: 304,  y: 236,  district: '郫都',     type: 'suburb',      demand: 9,  desc: '电子产业与高校云集的近郊新城。' },
      { id: 'xindu',     name: '新都',         x: 716,  y: 156,  district: '新都',     type: 'residential', demand: 8,  desc: '城北副中心，老城烟火与新兴居住区并存。' },
      { id: 'longquan',  name: '龙泉驿',       x: 1284, y: 556,  district: '龙泉驿',   type: 'residential', demand: 9,  desc: '汽车城与桃花山，产城融合的东部新城。' },
      { id: 'chuanda',   name: '川大望江校区', x: 794,  y: 542,  district: '武侯·生活', type: 'university',  demand: 13, desc: '百年学府，师生、家长与访客带来全天候客流。' },
      { id: 'nijiaqiao', name: '倪家桥',       x: 712,  y: 582,  district: '武侯·生活', type: 'residential', demand: 10, desc: '玉林生活圈边缘，烟火小店与写字楼混杂。' },
      { id: 'tongzilin', name: '桐梓林',       x: 718,  y: 636,  district: '武侯·生活', type: 'residential', demand: 11, desc: '成都最早的国际社区之一，消费力强。' },
      { id: 'nanzhan',   name: '火车南站',     x: 772,  y: 680,  district: '高新·引擎', type: 'hub',         demand: 17, desc: '城南门户，高铁与多条地铁线在此换乘。' },
      { id: 'gaoxin',    name: '高新',         x: 802,  y: 730,  district: '高新·引擎', type: 'office',      demand: 15, desc: '高新区起步区，写字楼与住宅高度混合。' },
      { id: 'jinrong',   name: '金融城',       x: 832,  y: 770,  district: '高新·引擎', type: 'office',      demand: 18, desc: '金融机构密集，早晚高峰潮汐特征最明显。' },
      { id: 'fuhua',     name: '孵化园',       x: 800,  y: 812,  district: '高新·引擎', type: 'office',      demand: 14, desc: '科技企业孵化器与软件人才聚集地。' },
      { id: 'jincheng',  name: '锦城广场',     x: 866,  y: 806,  district: '高新·引擎', type: 'commercial',  demand: 15, desc: '环球中心与城市公园，周末客流同样可观。' },
      { id: 'shiji',     name: '世纪城',       x: 818,  y: 856,  district: '高新·引擎', type: 'office',      demand: 14, desc: '会展与总部经济区，展会日客流激增。' },
      { id: 'tfs3',      name: '天府三街',     x: 850,  y: 900,  district: '高新·引擎', type: 'office',      demand: 16, desc: '互联网与游戏公司扎堆的“加班一条街”。' },
      { id: 'tfs5',      name: '天府五街',     x: 890,  y: 940,  district: '高新·引擎', type: 'office',      demand: 15, desc: '新经济企业总部带，通勤距离长、支付意愿高。' },
      { id: 'xibo',      name: '西博城',       x: 946,  y: 956,  district: '天府·未来', type: 'commercial',  demand: 10, desc: '西部最大会展综合体，展会期间客流爆发。' },
      { id: 'xinglong',  name: '兴隆湖',       x: 1016, y: 866,  district: '天府·未来', type: 'leisure',     demand: 10, desc: '天府新区的生态心脏，环湖总部与实验室。' },
      { id: 'kexue',     name: '科学城',       x: 1060, y: 952,  district: '天府·未来', type: 'office',      demand: 11, desc: '大科学装置与研发机构集聚的未来之城。' },
      { id: 'shuangliu', name: '双流机场',     x: 410,  y: 724,  district: '双流·空港', type: 'airport',     demand: 15, desc: '西南航空门户，商旅与接送机客流全天不断。' },
      { id: 'yixin',     name: '怡心湖',       x: 536,  y: 786,  district: '双流·空港', type: 'residential', demand: 10, desc: '公园城市示范居住区，南向通勤需求旺盛。' },
      { id: 'sansheng',  name: '三圣乡',       x: 1090, y: 505,  district: '锦江·春熙', type: 'leisure',     demand: 9,  desc: '花卉与农家乐闻名的城市后花园。' },
      { id: 'jiuyanqiao', name: '九眼桥',       x: 852,  y: 606,  district: '锦江·春熙', type: 'commercial',  demand: 13, desc: '合江亭畔的廊桥与酒吧街，入夜后仍是城南最热闹的江岸。' },
      { id: 'niuwangmiao', name: '牛王庙',       x: 900,  y: 480,  district: '锦江·春熙', type: 'commercial',  demand: 12, desc: '东大街与一环路交汇的老码头，写字楼与市井馆子各占一半。' },
      { id: 'jinchenghu', name: '锦城湖',       x: 912,  y: 748,  district: '高新·引擎', type: 'residential', demand: 13, desc: '环湖绿道与高端住区相邻，晨跑和加班晚归的人一样多。' },
      { id: 'liulichang', name: '琉璃场',       x: 878,  y: 690,  district: '锦江·春熙', type: 'residential',  demand: 11, desc: '老窑址上长出的新社区，被锦江与高新写字楼夹在中间。' },
      { id: 'longtansi',  name: '龙潭寺',       x: 1000, y: 330,  district: '成华·烟火', type: 'residential',  demand: 9,  desc: '城东北的千年古寺与工业园，通勤客流在早晚聚散。' },
      { id: 'yongquan',   name: '涌泉',         x: 245,  y: 618,  district: '温江',     type: 'residential',  demand: 9,  desc: '温江老城与新城之间的居住片区，生活节奏舒缓。' },
      { id: 'shuangliuguangchang', name: '双流广场', x: 356, y: 680, district: '双流·空港', type: 'commercial', demand: 11, desc: '双流老城中心，棠湖公园与机场通勤客在此交汇。' },
      { id: 'hongguang',  name: '红光',         x: 396,  y: 278,  district: '郫都',     type: 'university',  demand: 10, desc: '高校与电子产业园连成一片，年轻人的客流全天在线。' },
      { id: 'chengdumc',  name: '成都医学院',   x: 808,  y: 188,  district: '新都',     type: 'university',  demand: 10, desc: '医学院校与城北居住区相邻，早课与实习通勤潮汐分明。' },
      { id: 'donganhu',   name: '东安湖',       x: 1196, y: 634,  district: '龙泉驿',   type: 'leisure',     demand: 10, desc: '东安湖体育公园与环湖绿道，赛事和周末露营带旺人气。' },
      { id: 'luhu',       name: '麓湖',         x: 1128, y: 894,  district: '天府·未来', type: 'residential', demand: 10, desc: '水面与艺展空间交错的新型社区，周末访客络绎不绝。' },
      { id: 'jiulidi',    name: '九里堤',       x: 604,  y: 294,  district: '金牛·门户', type: 'university',  demand: 10, desc: '西南交大老校区与府河绿道，学生与铁路职工客流稳定。' },
      { id: 'dufu',       name: '杜甫草堂',     x: 532,  y: 560,  district: '青羊·文博', type: 'tourism',     demand: 12, desc: '浣花溪畔的茅屋与竹林，诗意成都最安静的一处坐标。' },
      { id: 'chengdudaxue', name: '成都大学',   x: 1078, y: 322,  district: '成华·烟火', type: 'university',  demand: 10, desc: '青龙湖畔的市属高校，师范与工科校区连成一片。' },
      { id: 'sanwayao',   name: '三瓦窑',       x: 812,  y: 652,  district: '武侯·生活', type: 'residential', demand: 10, desc: '锦江南岸的老场镇与新社区，烟火气沿着河岸铺开。' },
      { id: 'caiqiao',    name: '蔡桥',         x: 452,  y: 596,  district: '青羊·文博', type: 'residential', demand: 10, desc: '青羊新城的安置社区与新建住区，早高峰向城内通勤。' },
      { id: 'zhonghe',    name: '中和',         x: 908,  y: 866,  district: '高新·引擎', type: 'residential', demand: 10, desc: '高新南区南侧的老场镇，被软件园与锦江环抱。' },
      { id: 'wanan',      name: '万安',         x: 1012, y: 800,  district: '天府·未来', type: 'residential', demand: 9,  desc: '天府新区东侧的居住片区，公园与学校沿街排开。' },
      { id: 'konggang',   name: '空港新城',     x: 1392, y: 902,  district: '东部新区', type: 'office',      demand: 11, desc: '依托天府机场生长的临空经济区，航空物流与总部基地聚集。' },
      { id: 'tianfubei',  name: '天府机场北',   x: 1502, y: 942,  district: '东部新区', type: 'hub',         demand: 13, desc: '空港北部门户，航空公司基地与临空产业园在此设站。' },
      { id: 'tianfujichang', name: '天府机场', x: 1590, y: 1010, district: '东部新区', type: 'airport',     demand: 20, desc: '成都天府国际机场，4F 级国际航空枢纽，航站楼如神鸟展翼。' },
      { id: 'sancha',     name: '三岔湖',       x: 1360, y: 1016, district: '东部新区', type: 'leisure',     demand: 10, desc: '天府新区东部的山水湖泊，环湖绿道与度假酒店连成一片。' },
      { id: 'jianyang',   name: '简阳南',       x: 1722, y: 900,  district: '东部新区', type: 'hub',         demand: 12, desc: '成渝高铁与空港快线交汇的东部门户，通往川东与重庆。' }
    ]
  },

  yunqi: {
    id: 'yunqi',
    name: '云栖',
    fullName: '云栖 · 山水新城',
    english: 'YUNQI',
    tagline: '背山面湖，一江穿城，亲手规划一座理想新城。',
    intro: '北山云岭挡住季风，栖江从山谷蜿蜒而下，穿过老城厢与滨江 CBD，最终汇入云栖湖。大学城、科创谷、东港与云湖度假区隔江相望，地形更丰富，造价也更考验眼光。',
    difficulty: '轻松',
    stars: 1,
    accent: '#2c6e6c',
    accentSoft: '#d9e8e3',
    startCash: 3500,
    startDay: 1,
    startHour: 6,
    seed: 884812,
    features: ['北山云岭 · 栖江入湖', '老城厢 · 滨江 CBD · 科创谷', '大学城 · 东港 · 云湖', '32 座原创车站 · 7 大片区'],
    completionBonus: 1000,
    milestones: [
      { id: 'm1', riders: 70000, cash: 400, title: '首航补贴到账', note: '日均客流突破 7 万，市财政拨付首批运营补贴。' },
      { id: 'm2', riders: 180000, cash: 850, title: 'TOD 开发反哺', note: '沿线地块升值，轨道公司获得综合开发收益。' },
      { id: 'm3', riders: 320000, cash: 1400, title: '绿色出行示范城市', note: '客流突破 32 万，省级奖励资金已到账。' }
    ],
    goals: [
      { id: 'lines', type: 'lines', label: '开通 3 条地铁线路', target: 3, unit: '条' },
      { id: 'coverage', type: 'coverage', label: '覆盖 18 座车站', target: 18, unit: '座' },
      { id: 'riders', type: 'riders', label: '近 3 日日均客流 36 万', target: 360000, unit: '人次' },
      { id: 'satisfaction', type: 'satisfaction', label: '市民满意度达到 76', target: 76, unit: '' }
    ],
    sampleLines: [
      ['beishan', 'wenquan', 'xidajie', 'zhonglou', 'shuyuan', 'shimin', 'yishu', 'jiangdong', 'donggang', 'xincheng', 'yunling'],
      ['daxue', 'xuezi', 'shuyuan', 'wangjiang', 'shimin', 'yishu', 'donggang', 'jizhuang', 'bailu', 'hupan', 'yunhueast'],
      ['jinghu', 'ruanjian', 'kechuang', 'zhizao', 'nanzhan', 'huizhan', 'yunhuwest', 'hupan', 'yunhueast']
    ],
    stations: [
      { id: 'beishan',    name: '北山门',     x: 660,  y: 195,  district: '北山',     type: 'hub',         demand: 13, desc: '北山风景区南大门，温泉与登山客在此集散。' },
      { id: 'wenquan',    name: '温泉谷',     x: 555,  y: 250,  district: '北山',     type: 'leisure',     demand: 11, desc: '山林温泉与民宿村，周末一房难求。' },
      { id: 'zhonglou',   name: '钟楼',       x: 565,  y: 450,  district: '老城厢',   type: 'hub',         demand: 17, desc: '老城正中心，钟楼与四条老街在此交汇。' },
      { id: 'chenghuang', name: '城隍庙',     x: 520,  y: 505,  district: '老城厢',   type: 'tourism',     demand: 13, desc: '香火与小吃摊交织的六百年庙市。' },
      { id: 'shuyuan',    name: '书院街',     x: 612,  y: 490,  district: '老城厢',   type: 'commercial',  demand: 13, desc: '旧书院改造的文创街区，咖啡馆连成片。' },
      { id: 'wangjiang',  name: '望江门',     x: 655,  y: 430,  district: '老城厢',   type: 'residential', demand: 12, desc: '老城东门，出门就是滨江步道。' },
      { id: 'xidajie',    name: '西大街',     x: 495,  y: 425,  district: '老城厢',   type: 'residential', demand: 11, desc: '老城西侧的市井生活区，早餐店云集。' },
      { id: 'daxue',      name: '大学城',     x: 300,  y: 565,  district: '大学城',   type: 'university',  demand: 15, desc: '三所高校交汇的大学城站，青春气息最浓。' },
      { id: 'shida',      name: '师大',       x: 225,  y: 645,  district: '大学城',   type: 'university',  demand: 12, desc: '师范校区与附属中学，作息潮汐分明。' },
      { id: 'ligong',     name: '理工大',     x: 352,  y: 675,  district: '大学城',   type: 'university',  demand: 12, desc: '工科校区与实验室，通勤与访客稳定。' },
      { id: 'xuezi',      name: '学子路',     x: 388,  y: 560,  district: '大学城',   type: 'residential', demand: 10, desc: '学生街与青年教师公寓，夜市热闹。' },
      { id: 'shimin',     name: '市民中心',   x: 808,  y: 470,  district: '滨江CBD',  type: 'hub',         demand: 17, desc: '市政大厅与中央广场，办事与通勤叠加。' },
      { id: 'binjiang',   name: '滨江塔',     x: 838,  y: 526,  district: '滨江CBD',  type: 'office',      demand: 18, desc: '云栖第一高楼与总部办公区。' },
      { id: 'jinrong',    name: '金融街',     x: 825,  y: 412,  district: '滨江CBD',  type: 'office',      demand: 16, desc: '银行与基金公司密布的金融走廊。' },
      { id: 'yishu',      name: '艺术中心',   x: 908,  y: 478,  district: '滨江CBD',  type: 'commercial',  demand: 14, desc: '歌剧院、美术馆与滨江商业。' },
      { id: 'jiangdong',  name: '江东嘴',     x: 982,  y: 462,  district: '滨江CBD',  type: 'office',      demand: 17, desc: '跨江发展的新金融城，摩天楼群初成。' },
      { id: 'kechuang',   name: '科创谷',     x: 675,  y: 735,  district: '科创谷',   type: 'office',      demand: 17, desc: '创新之环与研发总部，程序员浓度最高。' },
      { id: 'ruanjian',   name: '软件园',     x: 612,  y: 790,  district: '科创谷',   type: 'office',      demand: 15, desc: '软件外包与创业公司聚集地。' },
      { id: 'jinghu',     name: '镜湖',       x: 520,  y: 818,  district: '科创谷',   type: 'leisure',     demand: 10, desc: '公园与人才公寓环绕的生态湖区。' },
      { id: 'zhizao',     name: '智造大街',   x: 755,  y: 790,  district: '科创谷',   type: 'office',      demand: 13, desc: '智能制造与机器人企业一条街。' },
      { id: 'nanzhan',    name: '云栖南站',   x: 805,  y: 885,  district: '科创谷',   type: 'hub',         demand: 18, desc: '高铁新城门户，连接全省的南向枢纽。' },
      { id: 'donggang',   name: '东港',       x: 1165, y: 520,  district: '东港',     type: 'hub',         demand: 14, desc: '港口与城区交界，产业工人与商务客并存。' },
      { id: 'jizhuang',   name: '集装箱码头', x: 1112, y: 605,  district: '东港',     type: 'residential', demand: 10, desc: '码头工人与物流从业者的居住片区。' },
      { id: 'xincheng',   name: '东港新城',   x: 1245, y: 560,  district: '东港',     type: 'residential', demand: 13, desc: '新建的滨水住区，年轻家庭快速入住。' },
      { id: 'yunling',    name: '云岭公园',   x: 1300, y: 430,  district: '东港',     type: 'leisure',     demand: 10, desc: '东北山脚的森林公园，周末露营热门地。' },
      { id: 'bailu',      name: '白鹭湾',     x: 1210, y: 675,  district: '东港',     type: 'leisure',     demand: 9,  desc: '湿地、芦苇与白鹭，城市的观鸟角落。' },
      { id: 'yunhuwest',  name: '云湖西',     x: 1185, y: 790,  district: '云湖',     type: 'residential', demand: 11, desc: '湖畔西岸的度假公寓与民宿。' },
      { id: 'hupan',      name: '湖畔广场',   x: 1310, y: 748,  district: '云湖',     type: 'commercial',  demand: 15, desc: '云湖正北的滨湖商业与酒店群。' },
      { id: 'yunhueast',  name: '云湖东',     x: 1495, y: 775,  district: '云湖',     type: 'residential', demand: 10, desc: '湖东低密住区，推窗见水。' },
      { id: 'dujia',      name: '度假区',     x: 1360, y: 990,  district: '云湖',     type: 'leisure',     demand: 12, desc: '水乐园、度假酒店与湖滨夜市。' },
      { id: 'yunhusouth', name: '云湖南',     x: 1220, y: 962,  district: '云湖',     type: 'residential', demand: 11, desc: '湖西南的新社区，通勤依赖南站。' },
      { id: 'huizhan',    name: '会展中心',   x: 1110, y: 830,  district: '云湖',     type: 'commercial',  demand: 13, desc: '云栖国际会展中心，展会日一票难求。' }
    ]
  },

  /* ------------------ 第三张图 · 自由大城（既有站 + 自建站） ------------------ */
  blank: {
    id: 'blank',
    baseCity: 'chengdu',
    selfBuild: true,
    name: '成都',
    fullName: '成都 · 自由大城',
    modeName: '自由大城',
    english: 'OPEN CITY',
    tagline: '一座 2400×1500 的大成都：既有车站已经亮灯，剩下的线网与新城由你亲手补完。',
    intro: '从龙泉山、沱江到三岔湖与黑龙滩，从春熙路到淮州、简州、新津与视高——这座大城把山地、江河、湖泊、田园、机场与新城都装进同一张图。26 座既有站免费接入，你也可以在 66 片功能区里任意选址新建车站，用 ¥1.2 亿起步资金规划属于你的大都市圈。',
    difficulty: '自由',
    stars: 2,
    accent: '#2f6f63',
    accentSoft: '#dcebe5',
    startCash: 12000,
    startDay: 1,
    startHour: 6,
    seed: 20260618,
    features: ['2400×1500 大成都 · 山地 / 江河 / 湖泊 / 田园 / 空港 / 新城', '26 座既有站免费接入 + 可亲手新建车站，9 类功能区共 66 片', '98 处地名 · 19 个片区 · 缩放分层阅读', '¥1.2 亿起步资金，自由经营大都市圈'],
    cardStats: [
      { num: '26', label: '座既有站' },
      { num: '98', label: '处地名' },
      { num: '¥12,000', label: '起步资金 / 万' }
    ],
    completionBonus: 2000,
    milestones: [
      { id: 'm1', riders: 120000, cash: 600, title: '首航补贴到账', note: '自由大城日均客流突破 12 万，市财政拨付首批运营补贴。' },
      { id: 'm2', riders: 300000, cash: 1200, title: 'TOD 开发反哺', note: '既有站与新建站共同带动沿线地块升值，获得综合开发收益。' },
      { id: 'm3', riders: 520000, cash: 2000, title: '绿色出行示范城市', note: '客流突破 52 万，省级奖励资金已到账。' }
    ],
    goals: [
      { id: 'lines', type: 'lines', label: '开通 4 条地铁线路', target: 4, unit: '条' },
      { id: 'custom', type: 'custom', label: '亲手新建 10 座车站', target: 10, unit: '座' },
      { id: 'variety', type: 'variety', label: '线网覆盖 7 种功能区类型', target: 7, unit: '种' },
      { id: 'riders', type: 'riders', label: '近 3 日日均客流 48 万', target: 480000, unit: '人次' },
      { id: 'satisfaction', type: 'satisfaction', label: '市民满意度达到 80', target: 80, unit: '' }
    ],
    sampleLines: [],
    stations: []
  }
};

/* 每个车站方便查找的索引 */
Object.values(CITY_DEFS).forEach(city => {
  city.stationMap = {};
  city.stations.forEach(s => { city.stationMap[s.id] = s; });
});
