import type { CaseDefinition, CvpParams } from './cases';
import type { CvpSubMode, MainTab } from '../components/CvpChartPanel';

export type HighlightTarget =
  | 'kpi-bep'
  | 'kpi-target'
  | 'kpi-profit'
  | 'kpi-safety'
  | 'kpi-dol'
  | 'sensitivity-table'
  | 'probability-summary'
  | 'param-volume'
  | 'param-price'
  | 'param-unitVarCost'
  | 'param-fixedCost'
  | 'param-targetProfit';

export interface DemoStep {
  id: string;
  title: string;
  narration: string;
  tab: MainTab;
  cvpMode?: CvpSubMode;
  /** 进入本步时严格校准的起始完整参数 */
  fromParams: CvpParams;
  /** 本步结束时的完整目标参数 */
  toParams: CvpParams;
  volumeCvPct?: number;
  priceCvPct?: number;
  varCostCvPct?: number;
  fixedCostCvPct?: number;
  highlights: HighlightTarget[];
  /** 模拟鼠标指向的目标元素 data-demo-target 值 */
  cursorTarget: string;
  /** 若当前正在拖动滑杆，按此参数比例实时追踪滑杆拇指位置 */
  cursorTrackParam?: keyof CvpParams;
  /** 参数平滑插值耗时 (ms)；非折线图页签应为 0 */
  animateMs: number;
  /** 讲解停留节奏 (ms) */
  holdMs: number;
}

export interface DemoScript {
  id: string;
  label: string;
  shortDesc: string;
  buildSteps: (caseDef: CaseDefinition) => DemoStep[];
}

export const DEMO_SCRIPTS: DemoScript[] = [
  {
    id: 'full-tour',
    label: '课堂 60 秒全景演示',
    shortDesc: '保本点 → 利量式 → 淡季危机 → 价格战 → 敏感性 → 概率分布',
    buildSteps: (caseDef) => {
      const b = { ...caseDef.baseParams };
      const isTea = caseDef.id === 'nanhu-tea';
      const defaultVolCv = Math.round(caseDef.defaultVolatility.volumeCv * 100);
      const defaultPriceCv = Math.round(caseDef.defaultVolatility.priceCv * 100);

      const crisisParams: CvpParams = {
        ...b,
        volume: isTea ? 2200 : 5800,
      };
      const priceWarParams: CvpParams = {
        ...b,
        price: isTea ? 10.5 : 11.5,
        volume: isTea ? 6800 : 16500,
      };

      return [
        {
          id: 'step-base',
          title: '1. 基准盘面与保本底线',
          narration: isTea
            ? '南湖新茶饮店基准：固定成本 ¥26,400/月，单杯边际贡献 ¥8.8，保本点 3,000 杯/月（日均 100 杯），安全边际率 44.4%。'
            : '瑞幸快取店基准：固定成本 ¥58,000/月，单杯边际贡献 ¥8.3，保本点 6,988 杯/月，当前盈利稳健。',
          tab: 'cvp',
          cvpMode: 'basic',
          fromParams: { ...b },
          toParams: { ...b },
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['kpi-bep', 'kpi-safety'],
          cursorTarget: 'kpi-bep',
          animateMs: 0,
          holdMs: 3800,
        },
        {
          id: 'step-pv',
          title: '2. 利量式视角看盈亏分界',
          narration:
            '切换至「利量式」视图：横轴交点即保本销量，红区亏损、绿区盈利，斜率直观反映每杯边际贡献。',
          tab: 'cvp',
          cvpMode: 'profit-volume',
          fromParams: { ...b },
          toParams: { ...b },
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['kpi-bep'],
          cursorTarget: 'mode-profit-volume',
          animateMs: 0,
          holdMs: 3600,
        },
        {
          id: 'step-crisis',
          title: '3. 寒暑假/淡季销量断崖冲击',
          narration: isTea
            ? '拖动业务量滑杆至 2,200 杯/月：经营点滑破保本线进入亏损区（-¥7,040），刚性房租人工成为淡季最大风险。'
            : '拖动业务量降至 5,800 杯/月：利润跌破零轴进入亏损区，直观检验门店抗风险底线。',
          tab: 'cvp',
          cvpMode: 'profit-volume',
          fromParams: { ...b },
          toParams: crisisParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['param-volume', 'kpi-profit'],
          cursorTarget: 'slider-volume',
          cursorTrackParam: 'volume',
          animateMs: 1300,
          holdMs: 3800,
        },
        {
          id: 'step-pricewar',
          title: '4. 9.9 元价格战“以价换量”真相',
          narration: isTea
            ? '单价从 ¥14 压至 ¥10.5、销量虽冲高至 6,800 杯，预计利润反而从 ¥21,120 缩水至 ¥9,640！'
            : '单杯净收入压至 ¥11.5，即使销量冲高至 16,500 杯，单店利润仍明显低于稳价基准。',
          tab: 'cvp',
          cvpMode: 'basic',
          fromParams: { ...b },
          toParams: priceWarParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['param-price', 'param-volume', 'kpi-profit'],
          cursorTarget: 'slider-price',
          cursorTrackParam: 'price',
          animateMs: 1300,
          holdMs: 4000,
        },
        {
          id: 'step-sensitivity',
          title: '5. 敏感性龙卷风图揭示第一杠杆',
          narration:
            '切回基准数据并查看敏感性分析：±10% 波动下「单价 (P)」敏感系数居首，证明盲目打折比原料涨价更伤利润。',
          tab: 'sensitivity',
          fromParams: { ...b },
          toParams: { ...b },
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['sensitivity-table'],
          cursorTarget: 'sensitivity-table',
          animateMs: 0,
          holdMs: 4000,
        },
        {
          id: 'step-probability',
          title: '6. 1万次收入-成本模拟与 95% 置信椭圆',
          narration:
            '将四因素未来波动概率引入本量利：1万次模拟出收入-成本平面与 95% 置信椭圆，保本线右下方占比直接给出盈利概率！',
          tab: 'probability',
          fromParams: { ...b },
          toParams: { ...b },
          volumeCvPct: 20,
          priceCvPct: 7,
          varCostCvPct: 6,
          fixedCostCvPct: 3,
          highlights: ['probability-summary'],
          cursorTarget: 'probability-summary',
          animateMs: 0,
          holdMs: 4400,
        },
      ];
    },
  },
  {
    id: 'price-vs-cost',
    label: '价格战 vs 降本推演',
    shortDesc: '对比盲目降价与供应链降本的利润剪刀差',
    buildSteps: (caseDef) => {
      const b = { ...caseDef.baseParams };
      const isTea = caseDef.id === 'nanhu-tea';
      const defaultVolCv = Math.round(caseDef.defaultVolatility.volumeCv * 100);
      const defaultPriceCv = Math.round(caseDef.defaultVolatility.priceCv * 100);

      const discountParams: CvpParams = {
        ...b,
        price: Number((b.price * 0.78).toFixed(1)),
        volume: Math.round(b.volume * 1.22),
      };
      const supplyOptParams: CvpParams = {
        ...b,
        price: isTea ? 14.5 : b.price,
        unitVarCost: isTea ? 4.4 : 5.2,
      };

      return [
        {
          id: 'pc-1',
          title: '1. 盲目降价促销的利润陷阱',
          narration:
            '单价下调约 22% 虽带来 22% 销量增量，但单位边际贡献大幅缩水，营业利润不升反降。',
          tab: 'cvp',
          cvpMode: 'contribution',
          fromParams: { ...b },
          toParams: discountParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          highlights: ['param-price', 'kpi-profit', 'kpi-dol'],
          cursorTarget: 'slider-price',
          cursorTrackParam: 'price',
          animateMs: 1200,
          holdMs: 3800,
        },
        {
          id: 'pc-2',
          title: '2. 敏感性排序定位最优抓手',
          narration:
            '敏感系数表证明：稳住价格体系优先于单纯追量，其次再重点压降单位变动成本。',
          tab: 'sensitivity',
          fromParams: { ...b },
          toParams: { ...b },
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          highlights: ['sensitivity-table'],
          cursorTarget: 'sensitivity-table',
          animateMs: 0,
          holdMs: 3600,
        },
        {
          id: 'pc-3',
          title: '3. 稳价微调 + 供应链降本实现双升',
          narration: isTea
            ? '回归正常定价（¥14.5）并将单位变动成本降至 ¥4.4/杯，利润大幅跃升且安全边际突破 50%。'
            : '通过供应链降本把单杯变动成本压降至 ¥5.2，门店利润与安全边际实现双提升。',
          tab: 'cvp',
          cvpMode: 'basic',
          fromParams: { ...b },
          toParams: supplyOptParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          highlights: ['param-unitVarCost', 'kpi-profit', 'kpi-safety'],
          cursorTarget: 'slider-unitVarCost',
          cursorTrackParam: 'unitVarCost',
          animateMs: 1200,
          holdMs: 4000,
        },
      ];
    },
  },
  {
    id: 'offseason-rescue',
    label: '淡季止损自救推演',
    shortDesc: '低销量亏损下如何通过压缩固定成本左移保本点',
    buildSteps: (caseDef) => {
      const b = { ...caseDef.baseParams };
      const isTea = caseDef.id === 'nanhu-tea';
      const defaultVolCv = Math.round(caseDef.defaultVolatility.volumeCv * 100);
      const defaultPriceCv = Math.round(caseDef.defaultVolatility.priceCv * 100);

      const lowVolParams: CvpParams = {
        ...b,
        volume: isTea ? 2500 : 6200,
      };
      const rescueParams: CvpParams = {
        ...lowVolParams,
        fixedCost: Math.round((b.fixedCost * 0.7) / 200) * 200,
      };

      return [
        {
          id: 'os-1',
          title: '1. 淡季客流下滑触及亏损',
          narration:
            '业务量跌至基准的约 46%，利量式曲线显示经营点已落入零轴下方亏损区。',
          tab: 'cvp',
          cvpMode: 'profit-volume',
          fromParams: { ...b },
          toParams: lowVolParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          highlights: ['param-volume', 'kpi-profit'],
          cursorTarget: 'slider-volume',
          cursorTrackParam: 'volume',
          animateMs: 1200,
          holdMs: 3600,
        },
        {
          id: 'os-2',
          title: '2. 弹性排班 + 降租谈判压低固定成本',
          narration:
            '将月固定成本压降约 30%，保本点显著左移，同一淡季销量下成功扭亏为盈！',
          tab: 'cvp',
          cvpMode: 'profit-volume',
          fromParams: lowVolParams,
          toParams: rescueParams,
          volumeCvPct: defaultVolCv,
          priceCvPct: defaultPriceCv,
          highlights: ['param-fixedCost', 'kpi-bep', 'kpi-profit'],
          cursorTarget: 'slider-fixedCost',
          cursorTrackParam: 'fixedCost',
          animateMs: 1300,
          holdMs: 4000,
        },
        {
          id: 'os-3',
          title: '3. 1万次模拟检验止损后盈利概率',
          narration:
            '固定成本瘦身后，95% 置信椭圆整体右移至保本线盈利侧，P(S>TC) 盈利概率显著回升。',
          tab: 'probability',
          fromParams: rescueParams,
          toParams: rescueParams,
          volumeCvPct: 18,
          priceCvPct: 5,
          varCostCvPct: 5,
          fixedCostCvPct: 2,
          highlights: ['probability-summary'],
          cursorTarget: 'probability-summary',
          animateMs: 0,
          holdMs: 4000,
        },
      ];
    },
  },
];
