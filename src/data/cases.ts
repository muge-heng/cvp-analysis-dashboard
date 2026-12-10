export interface CvpParams {
  /** 单价 P (元/杯) */
  price: number;
  /** 单位变动成本 V (元/杯) */
  unitVarCost: number;
  /** 月固定成本 F (元/月) */
  fixedCost: number;
  /** 预计月业务量 Q (杯/月) */
  volume: number;
  /** 月目标利润 TP (元/月) */
  targetProfit: number;
}

export interface SliderBound {
  min: number;
  max: number;
  step: number;
}

export interface CostBreakdownItem {
  name: string;
  amount: number;
  note: string;
}

export interface ScenarioPreset {
  id: string;
  label: string;
  tag: string;
  description: string;
  params: Partial<CvpParams>;
}

export interface CaseDefinition {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  subtitle: string;
  unitLabel: string;
  periodLabel: string;
  baseParams: CvpParams;
  bounds: {
    price: SliderBound;
    unitVarCost: SliderBound;
    fixedCost: SliderBound;
    volume: SliderBound;
    targetProfit: SliderBound;
  };
  /** 蒙特卡洛概率模拟默认波动率（相对标准差） */
  defaultVolatility: {
    volumeCv: number; // 业务量标准差占比
    priceCv: number; // 单价标准差占比
  };
  scenarios: ScenarioPreset[];
  research: {
    industrySummary: string;
    painPoints: string[];
    cvpRelevance: string;
    fixedCostItems: CostBreakdownItem[];
    varCostItems: CostBreakdownItem[];
    sources: string[];
  };
}

export const CASES: CaseDefinition[] = [
  {
    id: 'nanhu-tea',
    name: '南湖大学城新茶饮店',
    shortName: '南湖新茶饮店',
    badge: '本地调研主案例',
    subtitle: '25㎡ 校园商圈现制茶饮单店 · 月度经营本量利模型',
    unitLabel: '杯',
    periodLabel: '月',
    baseParams: {
      price: 14.0,
      unitVarCost: 5.2,
      fixedCost: 26400,
      volume: 5400,
      targetProfit: 20000,
    },
    bounds: {
      price: { min: 6, max: 28, step: 0.1 },
      unitVarCost: { min: 2, max: 14, step: 0.1 },
      fixedCost: { min: 10000, max: 55000, step: 200 },
      volume: { min: 500, max: 12000, step: 50 },
      targetProfit: { min: 0, max: 60000, step: 500 },
    },
    defaultVolatility: {
      volumeCv: 0.18,
      priceCv: 0.06,
    },
    scenarios: [
      {
        id: 'base',
        label: '基准学期经营',
        tag: '正常状态',
        description: '学期内日均 180 杯（月销 5,400 杯），单价 14 元，毛利率约 62.9%',
        params: {
          price: 14.0,
          unitVarCost: 5.2,
          fixedCost: 26400,
          volume: 5400,
          targetProfit: 20000,
        },
      },
      {
        id: 'vacation',
        label: '寒暑假淡季危机',
        tag: '跌破保本',
        description: '学生离校后日均骤降至约 73 杯（月销 2,200 杯），房租人工刚性支出导致亏损',
        params: {
          price: 14.0,
          unitVarCost: 5.2,
          fixedCost: 26400,
          volume: 2200,
        },
      },
      {
        id: 'price-war',
        label: '9.9元价格战',
        tag: '以价换量',
        description: '周边竞品打折被迫跟进促销，平均客单价降至 10.5 元，销量提升至 6,800 杯',
        params: {
          price: 10.5,
          unitVarCost: 5.2,
          fixedCost: 26400,
          volume: 6800,
        },
      },
      {
        id: 'cost-up',
        label: '鲜果原料涨价',
        tag: '成本冲击',
        description: '夏季鲜果及乳制品采购价上涨，单位变动成本由 5.2 元攀升至 6.5 元/杯',
        params: {
          price: 14.0,
          unitVarCost: 6.5,
          fixedCost: 26400,
          volume: 5400,
        },
      },
      {
        id: 'peak-season',
        label: '开学季爆单',
        tag: '杠杆放大',
        description: '9月迎新叠加校园联名活动，月销冲高至 7,500 杯（日均 250 杯），经营杠杆显现',
        params: {
          price: 14.0,
          unitVarCost: 5.2,
          fixedCost: 26400,
          volume: 7500,
        },
      },
    ],
    research: {
      industrySummary:
        '大学城新茶饮属于典型“高频刚需、低客单、强季节性”的线下零售业态。由于客群高度集中在大学生，价格敏感度高（10–16 元为主流黄金价格带），同时面临寒暑假（每年约 3 个月）客流断崖与门店房租/核心人工刚性支出的核心矛盾。',
      painPoints: [
        '降价促销“以价换量”到底赚不赚钱？降价 25% 需要多卖多少杯才能保住原有利润？',
        '寒暑假留校学生减少，日均出杯量跌到多少杯就会触及盈亏平衡底线（保本点）？',
        '鲜果、牛乳等原料涨价与房租续约上涨，哪一项对门店净利润的杀伤力更大？',
      ],
      cvpRelevance:
        '茶饮店单品标准化程度高、变动成本（原料+包材+弹性提成）与固定成本（房租+基础工资+折旧）边界清晰，非常适合用本量利（CVP）模型测算保本杯量、安全边际率及定价/降本敏感性。',
      fixedCostItems: [
        { name: '25㎡ 铺面月租金', amount: 12000, note: '南湖大学城商业街二线临街铺面（全年按12个月均摊）' },
        { name: '核心全职人工', amount: 10000, note: '1名店长（5,500元）+ 1名全职调茶师（4,500元）' },
        { name: '设备装修折旧摊销', amount: 2400, note: '制冰机/净水/封口机/软装前期投入约 8.64 万，按 3 年折旧' },
        { name: '基础物业宽带系统费', amount: 2000, note: '含固定物业保洁、收银SaaS及基础保底水电' },
      ],
      varCostItems: [
        { name: '茶底/鲜奶/鲜果原料', amount: 3.8, note: '约占零售价 27%，含约 5% 鲜果损耗折算' },
        { name: '杯具吸管及封口包材', amount: 0.5, note: '定制纸杯/PET杯、杯盖、纸袋与吸管' },
        { name: '弹性兼职及外卖扣点均摊', amount: 0.9, note: '学生兼职按杯/时段排班 + 约30%外卖订单平台扣点均摊' },
      ],
      sources: [
        '2025–2026 大学城新茶饮单店模型行业调研（原料包材占比 28%–35%，房租 12%–20%）',
        '武汉/南湖周边高校商圈商铺挂牌租金与茶饮加盟单店测算样本对比',
      ],
    },
  },
  {
    id: 'luckin-pickup',
    name: '瑞幸咖啡快取店',
    shortName: '瑞幸快取店（财报对照）',
    badge: '上市公司财报对照',
    subtitle: '2024–2025 公开财报参考 · 小面积高坪效快取单店月度模型',
    unitLabel: '杯',
    periodLabel: '月',
    baseParams: {
      price: 14.5,
      unitVarCost: 6.2,
      fixedCost: 58000,
      volume: 13500,
      targetProfit: 50000,
    },
    bounds: {
      price: { min: 9, max: 24, step: 0.1 },
      unitVarCost: { min: 3.5, max: 12, step: 0.1 },
      fixedCost: { min: 30000, max: 110000, step: 500 },
      volume: { min: 4000, max: 26000, step: 100 },
      targetProfit: { min: 0, max: 150000, step: 1000 },
    },
    defaultVolatility: {
      volumeCv: 0.15,
      priceCv: 0.08,
    },
    scenarios: [
      {
        id: 'base',
        label: '基准快取店',
        tag: '财报稳态',
        description: '成熟快取店日均 450 杯（月销 13,500 杯），单杯净收入 14.5 元',
        params: {
          price: 14.5,
          unitVarCost: 6.2,
          fixedCost: 58000,
          volume: 13500,
          targetProfit: 50000,
        },
      },
      {
        id: 'promo-99',
        label: '9.9元常态促销',
        tag: '高频走量',
        description: '扩大 9.9 元券覆盖面导致单杯净收入降至 11.5 元，同时日均销量冲高至 550 杯',
        params: {
          price: 11.5,
          unitVarCost: 6.2,
          fixedCost: 58000,
          volume: 16500,
        },
      },
      {
        id: 'bean-surge',
        label: '咖啡生豆涨价',
        tag: '成本上行',
        description: '国际咖啡豆价格上行传导至原料成本，单杯变动成本升至 7.4 元',
        params: {
          price: 14.5,
          unitVarCost: 7.4,
          fixedCost: 58000,
          volume: 13500,
        },
      },
      {
        id: 'ip-boom',
        label: '爆款联名旺季',
        tag: '高利润区',
        description: '现象级 IP 联名拉动日均销量达 650 杯（月销 19,500 杯），单店利润大幅释放',
        params: {
          price: 14.5,
          unitVarCost: 6.2,
          fixedCost: 58000,
          volume: 19500,
        },
      },
    ],
    research: {
      industrySummary:
        '根据瑞幸咖啡 2024–2025 年公开财报（2024年总净收入 344.75 亿元、2025年增至 492.88 亿元，门店超 3.1 万家），其核心护城河在于“小面积快取店（Pickup）+ 自建烘焙厂与直采供应链 + 高频联名拉新”构成的极致单店模型。',
      painPoints: [
        '“9.9 元咖啡战”边界如何把控？单杯净收入下降时，需要多高的日均杯量才能维持门店盈利？',
        '在巴西咖啡生豆价格剧烈波动背景下，供应链自建烘焙能对冲多少单位变动成本压力？',
        '快取店租金与人工显著低于传统第三空间咖啡馆，门店盈亏平衡点位于日均多少杯？',
      ],
      cvpRelevance:
        '将瑞幸上市公司损益表拆解至单店维度：材料成本与履约包材归入变动成本（约占单杯净收入 42%–43%），小店租金、全自动咖啡机折旧与基础排班人工归入固定成本，清晰呈现高周转快取模型的经营杠杆特征。',
      fixedCostItems: [
        { name: '快取店月租金及物业', amount: 22000, note: '写字楼/高校/商场小型档口（15–30㎡ 无大堂座位）' },
        { name: '门店固定排班人工', amount: 24000, note: '店长 + 2–3 名全兼职咖啡师，全自动咖啡机降低培训壁垒' },
        { name: '设备折旧与数字化摊销', amount: 12000, note: '瑞士全自动咖啡机、冷链柜及门店装修折旧与运营杂费' },
      ],
      varCostItems: [
        { name: '咖啡豆/乳制品/糖浆原料', amount: 4.5, note: '参考财报材料成本占比约 31%–33%（含自建烘焙降本）' },
        { name: '定制纸杯/杯套/吸管', amount: 0.7, note: '含 IP 联名限定包材均摊' },
        { name: '配送履约与变动水电', amount: 1.0, note: '外送补贴与高出杯量对应的变动水电耗材' },
      ],
      sources: [
        '瑞幸咖啡 2024 年报及 2025 年全年业绩公告（总净收入 344.75 亿 → 492.88 亿元，门店达 31,048 家）',
        '券商与消费行业公开快取店单店模型测算（ASP 约 14.5–14.7 元，成熟店日均 400–600 杯）',
      ],
    },
  },
];
