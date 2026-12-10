import type { CvpParams } from '../data/cases';

export interface CvpMetrics {
  /** 单位边际贡献 cm = P - V */
  unitCm: number;
  /** 边际贡献率 cmR = (P - V) / P */
  cmRatio: number;
  /** 变动成本率 vR = V / P */
  varCostRatio: number;
  /** 是否具备正向边际贡献 (P > V) */
  isValidMargin: boolean;
  /** 保本销售量 Q_BEP = F / (P - V) */
  bepVolume: number | null;
  /** 保本销售额 S_BEP = F / cmR */
  bepSales: number | null;
  /** 保利销售量 Q_target = (F + TP) / (P - V) */
  targetVolume: number | null;
  /** 保利销售额 S_target = (F + TP) / cmR */
  targetSales: number | null;
  /** 预计销售收入 S = P * Q */
  salesRevenue: number;
  /** 预计变动成本总额 VC = V * Q */
  totalVarCost: number;
  /** 预计总成本 TC = F + V * Q */
  totalCost: number;
  /** 边际贡献总额 CM = (P - V) * Q */
  totalCm: number;
  /** 预计营业利润 EBIT = CM - F */
  profit: number;
  /** 销售利润率 = EBIT / S */
  profitMargin: number;
  /** 安全边际量 MS_Q = Q - Q_BEP */
  safetyMarginVolume: number | null;
  /** 安全边际额 MS_S = S - S_BEP */
  safetyMarginSales: number | null;
  /** 安全边际率 MS% = (Q - Q_BEP) / Q */
  safetyMarginRate: number | null;
  /** 保本作业率 = Q_BEP / Q */
  bepOperationRate: number | null;
  /** 经营杠杆系数 DOL = CM / EBIT */
  dol: number | null;
}

export interface SensitivityFactor {
  key: 'price' | 'unitVarCost' | 'volume' | 'fixedCost';
  label: string;
  /** 敏感系数 S = Δ利润% / Δ因素%（按基准点弹性定义：利润为0时为 null） */
  coefficient: number | null;
  absCoefficient: number;
  /** 因素变动 -10% 时的利润 */
  profitMinus10: number;
  /** 因素变动 +10% 时的利润 */
  profitPlus10: number;
  /** 利润变化绝对跨度（用于龙卷风图排序） */
  swing10: number;
  /** 因素变动 -20% 时的利润 */
  profitMinus20: number;
  /** 因素变动 +20% 时的利润 */
  profitPlus20: number;
  /** 使利润归零（保本）的临界值 */
  breakEvenValue: number;
  /** 当前值距离临界值的允许变动幅度 (%) */
  marginToBreakEvenPct: number | null;
}

export interface VolatilityConfig {
  volumeCv: number;
  priceCv: number;
  varCostCv: number;
  fixedCostCv: number;
}

export interface MonteCarloResult {
  trials: number;
  meanRevenue: number;
  meanCost: number;
  meanProfit: number;
  stdProfit: number;
  minProfit: number;
  maxProfit: number;
  probProfitable: number; // P(S > TC), 0..1
  probTargetMet: number; // P(S - TC >= targetProfit), 0..1
  p5Profit: number;
  p95Profit: number;
  /** 收入-成本平面抽样散点（盈利区：S > TC） */
  profitScatter: [number, number][];
  /** 收入-成本平面抽样散点（亏损区：S <= TC） */
  lossScatter: [number, number][];
  /** 68% 核心密集置信椭圆闭合边界点 [S, TC] */
  ellipse68Points: [number, number][];
  /** 95% 置信椭圆闭合边界点 [S, TC] */
  ellipsePoints: [number, number][];
  /** 目标利润达成概率曲线 [目标利润门槛, 达成概率%] */
  probCurve: [number, number][];
  /** 散点图的坐标参考范围 */
  maxAxisVal: number;
}

export interface CvpChartSeries {
  volumes: number[];
  revenues: number[];
  totalCosts: number[];
  fixedCosts: number[];
  varCosts: number[];
  profits: number[];
  maxVolume: number;
}

export function computeCvpMetrics(p: CvpParams): CvpMetrics {
  const unitCm = p.price - p.unitVarCost;
  const cmRatio = p.price > 0 ? unitCm / p.price : 0;
  const varCostRatio = p.price > 0 ? p.unitVarCost / p.price : 0;
  const isValidMargin = unitCm > 0.0001;

  const salesRevenue = p.price * p.volume;
  const totalVarCost = p.unitVarCost * p.volume;
  const totalCost = p.fixedCost + totalVarCost;
  const totalCm = unitCm * p.volume;
  const profit = totalCm - p.fixedCost;
  const profitMargin = salesRevenue > 0 ? profit / salesRevenue : 0;

  const bepVolume = isValidMargin ? p.fixedCost / unitCm : null;
  const bepSales = isValidMargin && cmRatio > 0 ? p.fixedCost / cmRatio : null;

  const targetVolume = isValidMargin ? (p.fixedCost + p.targetProfit) / unitCm : null;
  const targetSales =
    isValidMargin && cmRatio > 0 ? (p.fixedCost + p.targetProfit) / cmRatio : null;

  const safetyMarginVolume = bepVolume !== null ? p.volume - bepVolume : null;
  const safetyMarginSales = bepSales !== null ? salesRevenue - bepSales : null;
  const safetyMarginRate =
    bepVolume !== null && p.volume > 0 ? (p.volume - bepVolume) / p.volume : null;
  const bepOperationRate =
    bepVolume !== null && p.volume > 0 ? bepVolume / p.volume : null;

  // 当利润非常接近 0 时 DOL 趋于无穷，按 null 处理并在 UI 标注
  const dol = Math.abs(profit) > 1e-2 ? totalCm / profit : null;

  return {
    unitCm,
    cmRatio,
    varCostRatio,
    isValidMargin,
    bepVolume,
    bepSales,
    targetVolume,
    targetSales,
    salesRevenue,
    totalVarCost,
    totalCost,
    totalCm,
    profit,
    profitMargin,
    safetyMarginVolume,
    safetyMarginSales,
    safetyMarginRate,
    bepOperationRate,
    dol,
  };
}

export function buildChartSeries(
  p: CvpParams,
  metrics: CvpMetrics,
  fixedMaxVolume?: number,
): CvpChartSeries {
  const bepQ = metrics.bepVolume ?? p.volume;
  const targetQ = metrics.targetVolume ?? p.volume;
  const maxVolume =
    fixedMaxVolume !== undefined
      ? p.volume <= fixedMaxVolume
        ? fixedMaxVolume
        : Math.ceil((p.volume * 1.15) / 500) * 500
      : Math.ceil(
          Math.max(
            p.volume * 1.45,
            Number.isFinite(bepQ) ? bepQ * 1.45 : 0,
            Number.isFinite(targetQ) ? targetQ * 1.15 : 0,
            1000,
          ) / 500,
        ) * 500;
  const steps = 40;
  const volumes: number[] = [];
  const revenues: number[] = [];
  const totalCosts: number[] = [];
  const fixedCosts: number[] = [];
  const varCosts: number[] = [];
  const profits: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const q = Math.round((maxVolume * i) / steps);
    const rev = p.price * q;
    const vc = p.unitVarCost * q;
    const tc = p.fixedCost + vc;
    const prof = rev - tc;
    volumes.push(q);
    revenues.push(Number(rev.toFixed(2)));
    totalCosts.push(Number(tc.toFixed(2)));
    fixedCosts.push(p.fixedCost);
    varCosts.push(Number(vc.toFixed(2)));
    profits.push(Number(prof.toFixed(2)));
  }

  return {
    volumes,
    revenues,
    totalCosts,
    fixedCosts,
    varCosts,
    profits,
    maxVolume,
  };
}

export function computeSensitivity(p: CvpParams, metrics: CvpMetrics): SensitivityFactor[] {
  const baseProfit = metrics.profit;
  const safeCoeff = (deltaProfitPerPct: number) =>
    Math.abs(baseProfit) > 1 ? deltaProfitPerPct / baseProfit : null;

  const evalFactor = (
    key: SensitivityFactor['key'],
    label: string,
    calcProfitWithRatio: (ratio: number) => number,
    analyticCoeffNumerator: number,
    breakEvenValue: number,
    currentVal: number,
  ): SensitivityFactor => {
    const pM10 = calcProfitWithRatio(0.9);
    const pP10 = calcProfitWithRatio(1.1);
    const pM20 = calcProfitWithRatio(0.8);
    const pP20 = calcProfitWithRatio(1.2);
    const coeff = safeCoeff(analyticCoeffNumerator);
    const marginToBreakEvenPct =
      currentVal > 0 && Number.isFinite(breakEvenValue)
        ? ((breakEvenValue - currentVal) / currentVal) * 100
        : null;

    return {
      key,
      label,
      coefficient: coeff,
      absCoefficient: coeff !== null ? Math.abs(coeff) : 0,
      profitMinus10: pM10,
      profitPlus10: pP10,
      swing10: Math.abs(pP10 - pM10),
      profitMinus20: pM20,
      profitPlus20: pP20,
      breakEvenValue,
      marginToBreakEvenPct,
    };
  };

  // 管理会计标准敏感系数：
  // S_P = (P*Q) / EBIT
  // S_V = -(V*Q) / EBIT
  // S_Q = CM / EBIT (= DOL)
  // S_F = -F / EBIT
  const bepPrice = p.volume > 0 ? p.unitVarCost + p.fixedCost / p.volume : Infinity;
  const bepUnitVar = p.volume > 0 ? p.price - p.fixedCost / p.volume : -Infinity;
  const bepFixed = (p.price - p.unitVarCost) * p.volume;
  const bepVol = p.price > p.unitVarCost ? p.fixedCost / (p.price - p.unitVarCost) : Infinity;

  const factors: SensitivityFactor[] = [
    evalFactor(
      'price',
      '单价 (P)',
      (r) => (p.price * r - p.unitVarCost) * p.volume - p.fixedCost,
      p.price * p.volume,
      bepPrice,
      p.price,
    ),
    evalFactor(
      'volume',
      '业务量 (Q)',
      (r) => (p.price - p.unitVarCost) * (p.volume * r) - p.fixedCost,
      metrics.totalCm,
      bepVol,
      p.volume,
    ),
    evalFactor(
      'unitVarCost',
      '单位变动成本 (V)',
      (r) => (p.price - p.unitVarCost * r) * p.volume - p.fixedCost,
      -(p.unitVarCost * p.volume),
      bepUnitVar,
      p.unitVarCost,
    ),
    evalFactor(
      'fixedCost',
      '固定成本 (F)',
      (r) => (p.price - p.unitVarCost) * p.volume - p.fixedCost * r,
      -p.fixedCost,
      bepFixed,
      p.fixedCost,
    ),
  ];

  // 龙卷风图按影响跨度从大到小排序（ECharts 类目轴由下到上，组件内再处理顺序）
  return factors.sort((a, b) => b.swing10 - a.swing10);
}

/** 确定性伪随机数生成器 (Mulberry32)，确保相同参数下分布图稳定无闪烁 */
function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleNormal(rng: () => number, mean: number, stdDev: number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * stdDev;
}

export function runMonteCarlo(
  p: CvpParams,
  vol: VolatilityConfig,
  trials = 10000,
): MonteCarloResult {
  const rng = createSeededRng(20260517);
  const revenues = new Float64Array(trials);
  const costs = new Float64Array(trials);
  const profits: number[] = new Array(trials);

  let sumS = 0;
  let sumC = 0;
  let sumP = 0;
  let profitableCount = 0;
  let targetMetCount = 0;
  let maxCoord = 1000;

  for (let i = 0; i < trials; i++) {
    const qSample = Math.max(0, sampleNormal(rng, p.volume, p.volume * vol.volumeCv));
    const pSample = Math.max(0.5, sampleNormal(rng, p.price, p.price * vol.priceCv));
    const vSample = Math.max(
      0.1,
      sampleNormal(rng, p.unitVarCost, p.unitVarCost * vol.varCostCv),
    );
    const fSample = Math.max(0, sampleNormal(rng, p.fixedCost, p.fixedCost * vol.fixedCostCv));

    const rev = pSample * qSample;
    const tc = fSample + vSample * qSample;
    const profit = rev - tc;

    revenues[i] = rev;
    costs[i] = tc;
    profits[i] = profit;

    sumS += rev;
    sumC += tc;
    sumP += profit;
    if (profit > 0) profitableCount++;
    if (profit >= p.targetProfit) targetMetCount++;
    if (rev > maxCoord) maxCoord = rev;
    if (tc > maxCoord) maxCoord = tc;
  }

  const meanRevenue = sumS / trials;
  const meanCost = sumC / trials;
  const meanProfit = sumP / trials;

  // 计算协方差矩阵以绘制 95% 置信椭圆
  let sSS = 0;
  let sCC = 0;
  let sSC = 0;
  let sqDiffProfit = 0;

  for (let i = 0; i < trials; i++) {
    const ds = revenues[i] - meanRevenue;
    const dc = costs[i] - meanCost;
    const dp = profits[i] - meanProfit;
    sSS += ds * ds;
    sCC += dc * dc;
    sSC += ds * dc;
    sqDiffProfit += dp * dp;
  }

  const denom = Math.max(1, trials - 1);
  sSS /= denom;
  sCC /= denom;
  sSC /= denom;
  const stdProfit = Math.sqrt(sqDiffProfit / trials);

  const trace = sSS + sCC;
  const disc = Math.sqrt(Math.max(0, (sSS - sCC) * (sSS - sCC) + 4 * sSC * sSC));
  const lambda1 = Math.max(0, (trace + disc) / 2);
  const lambda2 = Math.max(0, (trace - disc) / 2);

  let theta = 0;
  if (Math.abs(sSC) < 1e-6) {
    theta = sSS >= sCC ? 0 : Math.PI / 2;
  } else {
    theta = Math.atan2(lambda1 - sSS, sSC);
  }

  const buildEllipse = (chiSq: number): [number, number][] => {
    const scale = Math.sqrt(chiSq);
    const rx = scale * Math.sqrt(lambda1);
    const ry = scale * Math.sqrt(lambda2);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const pts: [number, number][] = [];
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const phi = (2 * Math.PI * i) / steps;
      const a = rx * Math.cos(phi);
      const b = ry * Math.sin(phi);
      const ex = Math.max(0, meanRevenue + a * cosT - b * sinT);
      const ey = Math.max(0, meanCost + a * sinT + b * cosT);
      pts.push([Number(ex.toFixed(0)), Number(ey.toFixed(0))]);
      if (ex > maxCoord) maxCoord = ex;
      if (ey > maxCoord) maxCoord = ey;
    }
    return pts;
  };

  const ellipse68Points = buildEllipse(2.279);
  const ellipsePoints = buildEllipse(5.991);

  // 均匀抽样 800 个散点用于平面密度可视化（兼顾视觉密度与 60fps 流畅交互）
  const profitScatter: [number, number][] = [];
  const lossScatter: [number, number][] = [];
  const sampleStep = Math.max(1, Math.floor(trials / 800));
  for (let i = 0; i < trials; i += sampleStep) {
    const pt: [number, number] = [Math.round(revenues[i]), Math.round(costs[i])];
    if (profits[i] > 0) {
      profitScatter.push(pt);
    } else {
      lossScatter.push(pt);
    }
  }

  // 排序计算分位数与目标利润达成概率曲线 P(利润 >= x)
  const sorted = [...profits].sort((a, b) => a - b);
  const minProfit = sorted[0];
  const maxProfit = sorted[trials - 1];
  const p2Profit = sorted[Math.floor(trials * 0.02)];
  const p5Profit = sorted[Math.floor(trials * 0.05)];
  const p95Profit = sorted[Math.floor(trials * 0.95)];
  const p98Profit = sorted[Math.floor(trials * 0.98)];

  const curveMin = Math.min(p2Profit, 0);
  const curveMax = Math.max(p98Profit, p.targetProfit * 1.15, 1000);
  const curveCount = 40;
  const probCurve: [number, number][] = [];
  let cursor = 0;

  for (let i = 0; i <= curveCount; i++) {
    const threshold = curveMin + ((curveMax - curveMin) * i) / curveCount;
    while (cursor < trials && sorted[cursor] < threshold) {
      cursor++;
    }
    const probPct = ((trials - cursor) / trials) * 100;
    probCurve.push([Math.round(threshold), Number(probPct.toFixed(1))]);
  }

  return {
    trials,
    meanRevenue,
    meanCost,
    meanProfit,
    stdProfit,
    minProfit,
    maxProfit,
    probProfitable: profitableCount / trials,
    probTargetMet: targetMetCount / trials,
    p5Profit,
    p95Profit,
    profitScatter,
    lossScatter,
    ellipse68Points,
    ellipsePoints,
    probCurve,
    maxAxisVal: Math.ceil((maxCoord * 1.05) / 50000) * 50000,
  };
}

export interface DiagnosisNote {
  tone: 'emerald' | 'amber' | 'rose' | 'blue';
  title: string;
  detail: string;
}

export function buildManagementDiagnosis(
  p: CvpParams,
  metrics: CvpMetrics,
  sensitivity: SensitivityFactor[],
  unitLabel: string,
): DiagnosisNote {
  if (!metrics.isValidMargin) {
    return {
      tone: 'rose',
      title: '定价倒挂警报（单价 ≤ 单位变动成本）',
      detail: `当前单价 ¥${p.price.toFixed(1)} 无法覆盖单位变动成本 ¥${p.unitVarCost.toFixed(1)}，每多卖 1 ${unitLabel}反而亏损 ¥${Math.abs(metrics.unitCm).toFixed(1)}，不存在保本点。建议立即回调售价或压降原料/平台扣点成本。`,
    };
  }

  const topFactor = sensitivity[0];
  const bepVol = metrics.bepVolume ?? 0;
  const msRate = metrics.safetyMarginRate ?? 0;

  if (metrics.profit < 0) {
    const gap = Math.ceil(bepVol - p.volume);
    return {
      tone: 'rose',
      title: '当前处于亏损区间，经营承压',
      detail: `距离保本点（${Math.ceil(bepVol).toLocaleString()} ${unitLabel}）仍差 ${gap.toLocaleString()} ${unitLabel}。当前最敏感因素为「${topFactor.label}」，若无法快速引流放量，应优先守住价格或压缩固定开支。`,
    };
  }

  if (msRate < 0.15) {
    return {
      tone: 'amber',
      title: '微利预警：安全边际偏薄（＜15%）',
      detail: `业务量只需下降 ${(msRate * 100).toFixed(1)}% 就会跌破盈亏平衡线。敏感性分析显示「${topFactor.label}」对利润杠杆最大，谨慎参与无底线降价促销。`,
    };
  }

  if (p.volume < (metrics.targetVolume ?? Infinity)) {
    const targetGap = Math.ceil((metrics.targetVolume ?? 0) - p.volume);
    return {
      tone: 'blue',
      title: '健康盈利，距目标利润尚有冲刺空间',
      detail: `安全边际率达 ${(msRate * 100).toFixed(1)}%（经营安全）。若要达成月目标利润 ¥${p.targetProfit.toLocaleString()}，还需提升销量 ${targetGap.toLocaleString()} ${unitLabel}，或重点优化第一敏感因素「${topFactor.label}」。`,
    };
  }

  return {
    tone: 'emerald',
    title: '经营状态优异：已达成目标利润且安全边际充足',
    detail: `当前安全边际率 ${(msRate * 100).toFixed(1)}%，经营杠杆系数 ${metrics.dol?.toFixed(2) ?? '—'}。在守住「${topFactor.label}」底线的前提下，可适度通过联名/高毛利加料策略进一步放大盈利。`,
  };
}
