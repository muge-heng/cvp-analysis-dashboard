import type { EChartsOption, SeriesOption } from 'echarts';
import type { CvpParams } from '../data/cases';
import type { ThemePalette } from '../data/themes';
import type {
  CvpChartSeries,
  CvpMetrics,
  MonteCarloResult,
  SensitivityFactor,
} from './cvpEngine';

export type CvpSubMode = 'basic' | 'contribution' | 'profit-volume';
export type ProbSubMode = 'scatter' | 'curve';

export function formatK(val: number): string {
  if (Math.abs(val) >= 10000) return `${Number((val / 10000).toFixed(1))}万`;
  if (Math.abs(val) >= 1000) return `${(val / 1000).toFixed(1)}k`;
  return `${Math.round(val)}`;
}

export function formatAxisWan(val: number): string {
  if (val === 0) return '¥0';
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 10000) return `${sign}¥${Number((abs / 10000).toFixed(1))}万`;
  if (abs >= 1000) return `${sign}¥${Number((abs / 1000).toFixed(1))}k`;
  return `${sign}¥${Math.round(abs)}`;
}

interface BuildCvpOptionArgs {
  caseId: string;
  cvpMode: CvpSubMode;
  params: CvpParams;
  metrics: CvpMetrics;
  seriesData: CvpChartSeries;
  palette: ThemePalette;
  unitLabel: string;
  compact?: boolean;
}

export function buildCvpOption({
  caseId,
  cvpMode,
  params,
  metrics,
  seriesData,
  palette,
  unitLabel,
  compact = false,
}: BuildCvpOptionArgs): EChartsOption {
  const bepQ = metrics.bepVolume;
  const bepS = metrics.bepSales;
  const targetQ = metrics.targetVolume;
  const targetS = metrics.targetSales;
  const hasTarget =
    params.targetProfit > 0 &&
    metrics.isValidMargin &&
    targetQ !== null &&
    targetS !== null &&
    targetQ <= seriesData.maxVolume * 1.05;

  const currentQ = params.volume;
  const currentS = metrics.salesRevenue;
  const currentProfit = metrics.profit;
  const isTea = caseId === 'nanhu-tea';

  const commonGrid = compact
    ? { left: 60, right: 16, top: 32, bottom: 32, containLabel: false }
    : { left: 68, right: 24, top: 36, bottom: 38, containLabel: false };

  const commonXAxis = {
    type: 'value' as const,
    name: compact ? undefined : `业务量 (${unitLabel}/月)`,
    nameLocation: 'middle' as const,
    nameGap: 22,
    min: 0,
    max: seriesData.maxVolume,
    nameTextStyle: { color: '#64748B', fontSize: 11 },
    axisLabel: {
      color: '#64748B',
      fontSize: compact ? 10 : 11,
      formatter: (v: number) =>
        compact && v >= 1000
          ? `${Number((v / 1000).toFixed(1))}k`
          : v.toLocaleString('zh-CN'),
    },
    splitLine: { lineStyle: { color: '#F1F5F9' } },
  };

  if (cvpMode === 'profit-volume') {
    const lossPairs: [number, number][] = [];
    const gainPairs: [number, number][] = [];

    if (bepQ === null || !metrics.isValidMargin) {
      seriesData.volumes.forEach((q, i) => lossPairs.push([q, seriesData.profits[i]]));
    } else if (bepQ <= 0) {
      seriesData.volumes.forEach((q, i) => gainPairs.push([q, seriesData.profits[i]]));
    } else if (bepQ >= seriesData.maxVolume) {
      seriesData.volumes.forEach((q, i) => lossPairs.push([q, seriesData.profits[i]]));
    } else {
      seriesData.volumes.forEach((q, i) => {
        if (q < bepQ) lossPairs.push([q, seriesData.profits[i]]);
      });
      lossPairs.push([Number(bepQ.toFixed(2)), 0]);
      gainPairs.push([Number(bepQ.toFixed(2)), 0]);
      seriesData.volumes.forEach((q, i) => {
        if (q > bepQ) gainPairs.push([q, seriesData.profits[i]]);
      });
    }

    const defaultPvMin = isTea ? -60000 : -120000;
    const defaultPvMax = isTea ? 120000 : 240000;
    const pvInterval = isTea ? 30000 : 60000;
    const minSeriesProfit = Math.min(...seriesData.profits, currentProfit);
    const maxSeriesProfit = Math.max(
      ...seriesData.profits,
      currentProfit,
      params.targetProfit,
    );
    const pvYMin =
      minSeriesProfit >= defaultPvMin
        ? defaultPvMin
        : -Math.ceil(Math.abs(minSeriesProfit) / pvInterval) * pvInterval;
    const pvYMax =
      maxSeriesProfit <= defaultPvMax
        ? defaultPvMax
        : Math.ceil(maxSeriesProfit / pvInterval) * pvInterval;

    const currentLabelNearTarget =
      hasTarget && targetQ !== null && Math.abs(currentQ - targetQ) < seriesData.maxVolume * 0.1;

    const currentPoint = {
      name: '当前经营点',
      coord: [currentQ, currentProfit],
      value: `当前 ¥${Math.round(currentProfit).toLocaleString('zh-CN')}`,
      itemStyle: { color: currentProfit >= 0 ? palette.profitHex : palette.lossHex },
      label: {
        position: (currentProfit >= 0 ? 'top' : 'bottom') as 'top' | 'bottom',
        fontSize: compact ? 10 : 11,
        color: '#0F172A',
        fontWeight: 600,
        backgroundColor: '#FFFFFF',
        borderColor: currentProfit >= 0 ? palette.profitHex : palette.lossHex,
        borderWidth: 1,
        borderRadius: 6,
        padding: compact ? [2, 5] : [3, 7],
      },
    };

    const bepPoint =
      bepQ !== null && bepQ <= seriesData.maxVolume * 1.1
        ? {
            name: '保本点',
            coord: [bepQ, 0],
            value: `保本 ${Math.ceil(bepQ).toLocaleString('zh-CN')}${unitLabel}`,
            itemStyle: { color: palette.bepHex },
            label: {
              position: 'top' as const,
              fontSize: compact ? 10 : 11,
              color: '#92400E',
              fontWeight: 600,
              backgroundColor: '#FFFBEB',
              borderColor: palette.bepHex,
              borderWidth: 1,
              borderRadius: 6,
              padding: compact ? [2, 5] : [3, 7],
            },
          }
        : null;

    const targetPoint =
      hasTarget && targetQ !== null
        ? {
            name: '保利点',
            coord: [targetQ, params.targetProfit],
            value: `保利 ${Math.ceil(targetQ).toLocaleString('zh-CN')}${unitLabel}`,
            itemStyle: { color: palette.accentHex },
            label: {
              position: (currentLabelNearTarget ? 'bottom' : 'top') as 'top' | 'bottom',
              fontSize: compact ? 10 : 11,
              color: '#FFFFFF',
              fontWeight: 600,
              backgroundColor: palette.accentHex,
              borderColor: palette.accentHex,
              borderWidth: 1,
              borderRadius: 6,
              padding: compact ? [2, 5] : [3, 7],
            },
          }
        : null;

    const gainMarkPoints = [
      ...(currentProfit >= 0 ? [currentPoint] : []),
      ...(bepPoint ? [bepPoint] : []),
      ...(targetPoint ? [targetPoint] : []),
    ];

    const markLineData: Array<
      | {
          yAxis: number;
          lineStyle?: { type: 'dashed' | 'dotted'; color: string; width?: number };
          label: { formatter: string; position: 'insideEndTop' | 'insideStartTop'; color: string; fontSize?: number };
        }
      | {
          xAxis: number;
          lineStyle: { type: 'dotted' | 'dashed'; color: string };
          label: { show: boolean };
        }
    > = [
      {
        yAxis: 0,
        label: {
          formatter: compact ? '保本线 (¥0)' : '盈亏平衡线 (利润=0)',
          position: 'insideEndTop',
          color: '#64748B',
          fontSize: compact ? 10 : 11,
        },
      },
    ];

    if (bepQ !== null && bepQ <= seriesData.maxVolume) {
      markLineData.push({
        xAxis: bepQ,
        lineStyle: { type: 'dotted', color: palette.bepHex },
        label: { show: false },
      });
    }

    if (hasTarget && targetQ !== null) {
      markLineData.push({
        yAxis: params.targetProfit,
        lineStyle: { type: 'dashed', color: palette.accentHex, width: 1.5 },
        label: {
          formatter: `目标利润 ¥${Math.round(params.targetProfit).toLocaleString('zh-CN')}`,
          position: 'insideStartTop',
          color: palette.accentHex,
          fontSize: compact ? 10 : 11,
        },
      });
      markLineData.push({
        xAxis: targetQ,
        lineStyle: { type: 'dotted', color: palette.accentHex },
        label: { show: false },
      });
    }

    const pvSeries: SeriesOption[] = [
      {
        id: 'pv-gain',
        name: '盈利区利润线',
        type: 'line',
        smooth: false,
        symbol: 'none',
        lineStyle: { width: compact ? 2.5 : 3, color: palette.profitHex },
        itemStyle: { color: palette.profitHex },
        areaStyle: { color: palette.profitFill },
        data: gainPairs,
        markLine: {
          animation: false,
          symbol: 'none',
          silent: true,
          lineStyle: { type: 'dashed', color: '#94A3B8', width: 1.5 },
          data: markLineData,
        },
        markPoint:
          gainMarkPoints.length > 0
            ? { animation: false, symbolSize: compact ? 8 : 10, symbol: 'circle', data: gainMarkPoints }
            : undefined,
      },
      {
        id: 'pv-loss',
        name: '亏损区利润线',
        type: 'line',
        smooth: false,
        symbol: 'none',
        lineStyle: { width: compact ? 2.5 : 3, color: palette.lossHex },
        itemStyle: { color: palette.lossHex },
        areaStyle: { color: palette.lossFill },
        data: lossPairs,
        markPoint:
          currentProfit < 0
            ? {
                animation: false,
                symbolSize: compact ? 8 : 10,
                symbol: 'circle',
                data: [currentPoint],
              }
            : undefined,
      },
    ];

    return {
      animation: false,
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        textStyle: { color: '#0F172A', fontSize: 12 },
        formatter: (raw: unknown) => {
          const list = Array.isArray(raw) ? raw : [raw];
          const first = list[0] as { data?: [number, number] };
          if (!first?.data) return '';
          const [q, prof] = first.data;
          const gapToTarget = prof - params.targetProfit;
          return `<div style="font-weight:600;margin-bottom:4px;">业务量：${Math.round(q).toLocaleString('zh-CN')} ${unitLabel}</div>
            <div>营业利润：<span style="font-weight:700;color:${prof >= 0 ? palette.profitHex : palette.lossHex}">¥${Math.round(prof).toLocaleString('zh-CN')}</span></div>
            ${
              params.targetProfit > 0
                ? `<div style="font-size:11px;color:#64748B;margin-top:2px;">距目标利润 ¥${Math.round(params.targetProfit).toLocaleString('zh-CN')}：${gapToTarget >= 0 ? `超出 +¥${Math.round(gapToTarget).toLocaleString('zh-CN')}` : `尚差 -¥${Math.round(Math.abs(gapToTarget)).toLocaleString('zh-CN')}`}</div>`
                : ''
            }`;
        },
      },
      legend: {
        top: compact ? 2 : 6,
        right: compact ? 8 : 16,
        textStyle: { color: '#475569', fontSize: compact ? 10 : 12 },
      },
      grid: commonGrid,
      xAxis: commonXAxis,
      yAxis: {
        type: 'value',
        min: pvYMin,
        max: pvYMax,
        interval: pvYMin === defaultPvMin && pvYMax === defaultPvMax ? pvInterval : undefined,
        name: compact ? undefined : '营业利润',
        nameTextStyle: { color: '#64748B', fontSize: 11 },
        axisLabel: { color: '#64748B', fontSize: compact ? 10 : 11, formatter: formatAxisWan },
        splitLine: { lineStyle: { color: '#F1F5F9' } },
      },
      series: pvSeries,
    };
  }

  // 基本式 vs 贡献式
  const revPairs = seriesData.volumes.map((q, i) => [q, seriesData.revenues[i]]);
  const totalCostPairs = seriesData.volumes.map((q, i) => [q, seriesData.totalCosts[i]]);
  const fixedPairs = seriesData.volumes.map((q, i) => [q, seriesData.fixedCosts[i]]);
  const varPairs = seriesData.volumes.map((q, i) => [q, seriesData.varCosts[i]]);

  const currentNearTarget =
    hasTarget && targetQ !== null && Math.abs(currentQ - targetQ) < seriesData.maxVolume * 0.1;

  const markPoints: Array<{
    name: string;
    coord: [number, number];
    value: string;
    itemStyle: { color: string };
    label: Record<string, unknown>;
  }> = [
    {
      name: '当前销售点',
      coord: [currentQ, currentS],
      value: `当前 ${currentQ.toLocaleString('zh-CN')}${unitLabel}`,
      itemStyle: { color: palette.revenueHex },
      label: {
        position: 'top',
        fontSize: compact ? 10 : 11,
        color: '#0F172A',
        fontWeight: 600,
        backgroundColor: '#FFFFFF',
        borderColor: palette.revenueHex,
        borderWidth: 1,
        borderRadius: 6,
        padding: compact ? [2, 5] : [3, 7],
      },
    },
  ];

  if (bepQ !== null && bepS !== null && bepQ <= seriesData.maxVolume * 1.1) {
    markPoints.push({
      name: '保本点',
      coord: [bepQ, bepS],
      value: `保本 ${Math.ceil(bepQ).toLocaleString('zh-CN')}${unitLabel}`,
      itemStyle: { color: palette.bepHex },
      label: {
        position: 'bottom',
        fontSize: compact ? 10 : 11,
        color: '#92400E',
        fontWeight: 600,
        backgroundColor: '#FFFBEB',
        borderColor: palette.bepHex,
        borderWidth: 1,
        borderRadius: 6,
        padding: compact ? [2, 5] : [3, 7],
      },
    });
  }

  if (hasTarget && targetQ !== null && targetS !== null) {
    markPoints.push({
      name: '保利点',
      coord: [targetQ, targetS],
      value: `保利 ${Math.ceil(targetQ).toLocaleString('zh-CN')}${unitLabel}`,
      itemStyle: { color: palette.accentHex },
      label: {
        position: currentNearTarget ? 'bottom' : 'top',
        fontSize: compact ? 10 : 11,
        color: '#FFFFFF',
        fontWeight: 600,
        backgroundColor: palette.accentHex,
        borderColor: palette.accentHex,
        borderWidth: 1,
        borderRadius: 6,
        padding: compact ? [2, 5] : [3, 7],
      },
    });
  }

  const defaultAmountCeil = isTea ? 250000 : 500000;
  const amountInterval = isTea ? 50000 : 100000;
  const peakAmount = Math.max(
    seriesData.revenues[seriesData.revenues.length - 1] ?? 0,
    seriesData.totalCosts[seriesData.totalCosts.length - 1] ?? 0,
    hasTarget && targetS !== null ? targetS * 1.08 : 0,
  );
  const amountYMax =
    peakAmount <= defaultAmountCeil
      ? defaultAmountCeil
      : Math.ceil(peakAmount / amountInterval) * amountInterval;

  const xMax = seriesData.maxVolume;
  const tc0 = params.fixedCost;
  const sMax = params.price * xMax;
  const tcMax = params.fixedCost + params.unitVarCost * xMax;

  let lossPoly: [number, number][] = [];
  let gainPoly: [number, number][] = [];

  if (!metrics.isValidMargin || bepQ === null || bepQ >= xMax) {
    lossPoly = [
      [0, 0],
      [0, tc0],
      [xMax, tcMax],
      [xMax, sMax],
    ];
  } else if (bepQ <= 0) {
    gainPoly = [
      [0, 0],
      [xMax, sMax],
      [xMax, tcMax],
      [0, tc0],
    ];
  } else if (bepS !== null) {
    lossPoly = [
      [0, 0],
      [0, tc0],
      [bepQ, bepS],
    ];
    gainPoly = [
      [bepQ, bepS],
      [xMax, sMax],
      [xMax, tcMax],
    ];
  }

  const showSafetyBand =
    bepQ !== null && metrics.isValidMargin && currentQ > bepQ && bepQ < xMax;

  // 保利点处的收入线与总成本线垂直距离 = 目标利润 TP
  const targetTC =
    hasTarget && targetQ !== null ? params.fixedCost + params.unitVarCost * targetQ : 0;

  const seriesList: SeriesOption[] = [
    {
      id: 'cvp-loss-wedge',
      type: 'custom',
      silent: true,
      z: 1,
      renderItem: (_p, api) => {
        if (lossPoly.length < 3) return null;
        const points = lossPoly.map((pt) => api.coord(pt));
        return {
          type: 'polygon',
          shape: { points },
          style: { fill: palette.lossFill },
        };
      },
      data: [0],
    },
    {
      id: 'cvp-gain-wedge',
      type: 'custom',
      silent: true,
      z: 1,
      renderItem: (_p, api) => {
        if (gainPoly.length < 3) return null;
        const points = gainPoly.map((pt) => api.coord(pt));
        return {
          type: 'polygon',
          shape: { points },
          style: { fill: palette.profitFill },
        };
      },
      data: [0],
    },
    {
      id: 'cvp-target-gap',
      type: 'custom',
      silent: true,
      z: 4,
      renderItem: (_p, api) => {
        if (!hasTarget || targetQ === null || targetS === null) return null;
        const top = api.coord([targetQ, targetS]);
        const bot = api.coord([targetQ, targetTC]);
        const midY = (top[1] + bot[1]) / 2;
        return {
          type: 'group',
          children: [
            {
              type: 'line',
              shape: { x1: top[0], y1: top[1], x2: bot[0], y2: bot[1] },
              style: { stroke: palette.accentHex, lineWidth: 2, lineDash: [4, 3] },
            },
            {
              type: 'line',
              shape: { x1: top[0] - 5, y1: top[1], x2: top[0] + 5, y2: top[1] },
              style: { stroke: palette.accentHex, lineWidth: 2 },
            },
            {
              type: 'line',
              shape: { x1: bot[0] - 5, y1: bot[1], x2: bot[0] + 5, y2: bot[1] },
              style: { stroke: palette.accentHex, lineWidth: 2 },
            },
            {
              type: 'text',
              style: {
                text: compact
                  ? `TP ¥${formatK(params.targetProfit)}`
                  : `目标利润 ¥${Math.round(params.targetProfit).toLocaleString('zh-CN')}`,
                x: top[0] + 7,
                y: midY,
                fill: palette.accentHex,
                font: `600 ${compact ? 10 : 11}px sans-serif`,
                verticalAlign: 'middle',
                backgroundColor: 'rgba(255,255,255,0.88)',
                padding: [2, 4],
                borderRadius: 4,
              },
            },
          ],
        };
      },
      data: [0],
    },
    {
      id: 'rev',
      name: '销售收入线 (S)',
      type: 'line',
      symbol: 'none',
      z: 3,
      lineStyle: { width: compact ? 2.5 : 3, color: palette.revenueHex },
      itemStyle: { color: palette.revenueHex },
      data: revPairs,
      markArea: showSafetyBand
        ? {
            animation: false,
            silent: true,
            itemStyle: { color: palette.safetyBandFill },
            label: {
              show: true,
              position: 'insideBottom',
              formatter: '安全边际区',
              color: palette.profitHex,
              fontSize: 10,
              fontWeight: 600,
            },
            data: [[{ xAxis: bepQ }, { xAxis: Math.min(currentQ, xMax) }]],
          }
        : undefined,
      markPoint: {
        animation: false,
        symbolSize: compact ? 8 : 10,
        symbol: 'circle',
        data: markPoints,
      },
      markLine:
        bepQ !== null && bepQ <= seriesData.maxVolume
          ? {
              animation: false,
              symbol: 'none',
              silent: true,
              lineStyle: { type: 'dashed', color: palette.bepHex, width: 1.5 },
              data: [
                {
                  xAxis: bepQ,
                  label: {
                    formatter: `保本 ${Math.ceil(bepQ).toLocaleString('zh-CN')}`,
                    position: 'insideEndTop',
                    color: palette.bepHex,
                    fontSize: compact ? 10 : 11,
                  },
                },
              ],
            }
          : undefined,
    },
    {
      id: 'tc',
      name: '总成本线 (TC)',
      type: 'line',
      symbol: 'none',
      z: 3,
      lineStyle: { width: compact ? 2 : 2.5, color: palette.costHex },
      itemStyle: { color: palette.costHex },
      data: totalCostPairs,
      markLine:
        hasTarget && targetQ !== null
          ? {
              animation: false,
              symbol: 'none',
              silent: true,
              lineStyle: { type: 'dotted', color: palette.accentHex, width: 1.3 },
              data: [
                {
                  xAxis: targetQ,
                  label: {
                    formatter: `保利 ${Math.ceil(targetQ).toLocaleString('zh-CN')}`,
                    position: 'insideStartTop',
                    color: palette.accentHex,
                    fontSize: compact ? 10 : 11,
                  },
                },
              ],
            }
          : undefined,
    },
  ];

  if (cvpMode === 'basic') {
    seriesList.push({
      id: 'fc',
      name: '固定成本线 (F)',
      type: 'line',
      symbol: 'none',
      lineStyle: { width: compact ? 1.8 : 2, type: 'dashed', color: palette.fixedHex },
      itemStyle: { color: palette.fixedHex },
      data: fixedPairs,
    });
  } else {
    seriesList.push({
      id: 'vc',
      name: '变动成本线 (VC)',
      type: 'line',
      symbol: 'none',
      lineStyle: { width: compact ? 1.8 : 2, type: 'dashed', color: palette.profitHex },
      itemStyle: { color: palette.profitHex },
      areaStyle: { color: palette.safetyBandFill },
      data: varPairs,
    });
  }

  return {
    animation: false,
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      textStyle: { color: '#0F172A', fontSize: 12 },
      formatter: (raw: unknown) => {
        const items = (Array.isArray(raw) ? raw : [raw]) as Array<{
          seriesName: string;
          seriesType?: string;
          color: string;
          data: [number, number];
        }>;
        const lineItems = items.filter(
          (it) => Array.isArray(it.data) && it.seriesType === 'line',
        );
        if (!lineItems.length) return '';
        const q = lineItems[0].data[0];
        const rev = params.price * q;
        const tc = params.fixedCost + params.unitVarCost * q;
        const prof = rev - tc;
        const lines = lineItems
          .map(
            (it) =>
              `<div style="display:flex;justify-content:space-between;gap:14px;">
                <span><span style="display:inline-block;width:8px;height:8px;border-radius:99px;background:${it.color};margin-right:6px;"></span>${it.seriesName}</span>
                <span style="font-weight:600;">¥${Math.round(it.data[1]).toLocaleString('zh-CN')}</span>
              </div>`,
          )
          .join('');
        return `<div style="font-weight:600;margin-bottom:6px;">业务量：${q.toLocaleString('zh-CN')} ${unitLabel}</div>
          ${lines}
          <div style="border-top:1px solid #E2E8F0;margin-top:6px;padding-top:4px;display:flex;justify-content:space-between;">
            <span>对应利润</span>
            <span style="font-weight:700;color:${prof >= 0 ? palette.profitHex : palette.lossHex}">¥${Math.round(prof).toLocaleString('zh-CN')}</span>
          </div>`;
      },
    },
    legend: {
      top: compact ? 2 : 6,
      right: compact ? 8 : 16,
      textStyle: { color: '#475569', fontSize: compact ? 10 : 12 },
    },
    grid: commonGrid,
    xAxis: commonXAxis,
    yAxis: {
      type: 'value',
      min: 0,
      max: amountYMax,
      interval: amountYMax === defaultAmountCeil ? amountInterval : undefined,
      name: compact ? undefined : '金额 (元)',
      nameTextStyle: { color: '#64748B', fontSize: 11 },
      axisLabel: { color: '#64748B', fontSize: compact ? 10 : 11, formatter: formatAxisWan },
      splitLine: { lineStyle: { color: '#F1F5F9' } },
    },
    series: seriesList,
  };
}

interface BuildTornadoOptionArgs {
  sensitivity: SensitivityFactor[];
  metrics: CvpMetrics;
  palette: ThemePalette;
  compact?: boolean;
}

export function buildTornadoOption({
  sensitivity,
  metrics,
  palette,
  compact = false,
}: BuildTornadoOptionArgs): EChartsOption {
  const ordered = [...sensitivity].reverse();
  const baseProfit = metrics.profit;

  return {
    animation: false,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      textStyle: { color: '#0F172A', fontSize: 12 },
      formatter: (raw: unknown) => {
        const items = (Array.isArray(raw) ? raw : [raw]) as Array<{ dataIndex: number }>;
        if (!items.length) return '';
        const factor = ordered[items[0].dataIndex];
        return `<div style="font-weight:600;margin-bottom:6px;">${factor.label}（基准利润 ¥${Math.round(baseProfit).toLocaleString('zh-CN')}）</div>
          <div>参数 -10% → 利润 <b style="color:#0F172A">¥${Math.round(factor.profitMinus10).toLocaleString('zh-CN')}</b>（变化 ${factor.profitMinus10 - baseProfit >= 0 ? '+' : ''}¥${Math.round(factor.profitMinus10 - baseProfit).toLocaleString('zh-CN')}）</div>
          <div>参数 +10% → 利润 <b style="color:#0F172A">¥${Math.round(factor.profitPlus10).toLocaleString('zh-CN')}</b>（变化 ${factor.profitPlus10 - baseProfit >= 0 ? '+' : ''}¥${Math.round(factor.profitPlus10 - baseProfit).toLocaleString('zh-CN')}）</div>`;
      },
    },
    legend: {
      top: compact ? 2 : 4,
      right: compact ? 8 : 12,
      textStyle: { color: '#475569', fontSize: compact ? 11 : 12 },
    },
    grid: compact
      ? { left: 108, right: 18, top: 32, bottom: 28, containLabel: false }
      : { left: 124, right: 28, top: 40, bottom: 36, containLabel: false },
    xAxis: {
      type: 'value',
      name: compact ? undefined : '相对当前利润变化额 (元)',
      nameLocation: 'middle',
      nameGap: 24,
      nameTextStyle: { color: '#64748B', fontSize: 11 },
      axisLabel: {
        color: '#64748B',
        fontSize: compact ? 10 : 11,
        formatter: (v: number) => `${v >= 0 ? '+' : ''}${formatK(v)}`,
      },
      splitLine: { lineStyle: { color: '#F1F5F9' } },
    },
    yAxis: {
      type: 'category',
      data: ordered.map((f) => f.label),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#CBD5E1' } },
      axisLabel: { color: '#0F172A', fontWeight: 600, fontSize: compact ? 11 : 12 },
    },
    series: [
      {
        id: 'tornado-plus',
        name: '因素 +10%',
        type: 'bar',
        barWidth: compact ? 12 : 15,
        itemStyle: { color: palette.accentHex, borderRadius: 4 },
        data: ordered.map((f) => Number((f.profitPlus10 - baseProfit).toFixed(0))),
      },
      {
        id: 'tornado-minus',
        name: '因素 -10%',
        type: 'bar',
        barWidth: compact ? 12 : 15,
        itemStyle: { color: palette.bepHex, borderRadius: 4 },
        data: ordered.map((f) => Number((f.profitMinus10 - baseProfit).toFixed(0))),
      },
    ],
  };
}

interface BuildProbabilityOptionArgs {
  monteCarlo: MonteCarloResult;
  probSubMode: ProbSubMode;
  targetProfit: number;
  palette: ThemePalette;
  compact?: boolean;
}

export function buildProbabilityOption({
  monteCarlo,
  probSubMode,
  targetProfit,
  palette,
  compact = false,
}: BuildProbabilityOptionArgs): EChartsOption {
  if (probSubMode === 'curve') {
    const targetMetPct = Number((monteCarlo.probTargetMet * 100).toFixed(1));
    const breakEvenPct = Number((monteCarlo.probProfitable * 100).toFixed(1));

    return {
      animation: false,
      tooltip: {
        trigger: 'axis',
        backgroundColor: '#FFFFFF',
        borderColor: '#E2E8F0',
        textStyle: { color: '#0F172A', fontSize: 12 },
        formatter: (raw: unknown) => {
          const list = Array.isArray(raw) ? raw : [raw];
          const first = list[0] as { data?: [number, number] };
          if (!first?.data) return '';
          const [threshold, pct] = first.data;
          return `<div style="font-weight:600;margin-bottom:4px;">目标利润门槛：¥${Math.round(threshold).toLocaleString('zh-CN')}</div>
            <div>达成概率：<b style="color:${palette.accentHex}">${pct.toFixed(1)}%</b></div>`;
        },
      },
      grid: compact
        ? { left: 54, right: 18, top: 32, bottom: 30, containLabel: false }
        : { left: 60, right: 24, top: 34, bottom: 36, containLabel: false },
      xAxis: {
        type: 'value',
        name: compact ? undefined : '目标利润门槛 (元)',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: { color: '#64748B', fontSize: 11 },
        axisLabel: { color: '#64748B', fontSize: compact ? 10 : 11, formatter: formatAxisWan },
        splitLine: { lineStyle: { color: '#F1F5F9' } },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        interval: 25,
        name: compact ? undefined : '达成概率 (%)',
        nameTextStyle: { color: '#64748B', fontSize: 11 },
        axisLabel: {
          color: '#64748B',
          fontSize: compact ? 10 : 11,
          formatter: (v: number) => `${v}%`,
        },
        splitLine: { lineStyle: { color: '#F1F5F9' } },
      },
      series: [
        {
          id: 'mc-curve',
          name: '达成概率 P(利润 ≥ 门槛)',
          type: 'line',
          smooth: true,
          symbol: 'none',
          lineStyle: { width: 3, color: palette.accentHex },
          areaStyle: { color: palette.ellipseInnerFill },
          data: monteCarlo.probCurve,
          markLine: {
            animation: false,
            symbol: 'none',
            silent: true,
            lineStyle: { type: 'dashed', width: 1.5 },
            data: [
              {
                xAxis: 0,
                lineStyle: { color: palette.bepHex },
                label: {
                  formatter: `保本概率 ${breakEvenPct}%`,
                  position: 'insideEndTop',
                  color: palette.bepHex,
                },
              },
              ...(targetProfit > 0
                ? [
                    {
                      xAxis: targetProfit,
                      lineStyle: { color: palette.profitHex },
                      label: {
                        formatter: `目标达成 ${targetMetPct}%`,
                        position: 'insideMiddleTop' as const,
                        color: palette.profitHex,
                      },
                    },
                  ]
                : []),
            ],
          },
        },
      ],
    };
  }

  const axisMax = monteCarlo.maxAxisVal;
  const tp = Math.max(0, targetProfit);
  const bepLine: [number, number][] = [
    [0, 0],
    [axisMax, axisMax],
  ];
  const targetLine: [number, number][] =
    tp > 0 && tp < axisMax
      ? [
          [tp, 0],
          [axisMax, axisMax - tp],
        ]
      : [];

  return {
    animation: false,
    tooltip: {
      trigger: 'item',
      backgroundColor: '#FFFFFF',
      borderColor: '#E2E8F0',
      textStyle: { color: '#0F172A', fontSize: 12 },
      formatter: (raw: unknown) => {
        const item = raw as { seriesName?: string; data?: [number, number] };
        if (!item?.data) return '';
        const [s, tc] = item.data;
        const prof = s - tc;
        return `<div style="font-weight:600;margin-bottom:4px;">${item.seriesName ?? '模拟情景'}</div>
          <div>模拟收入：<b>¥${Math.round(s).toLocaleString('zh-CN')}</b></div>
          <div>模拟成本：<b>¥${Math.round(tc).toLocaleString('zh-CN')}</b></div>
          <div>对应利润：<b style="color:${prof >= 0 ? palette.profitHex : palette.lossHex}">¥${Math.round(prof).toLocaleString('zh-CN')}</b></div>`;
      },
    },
    legend: {
      top: compact ? 2 : 4,
      right: compact ? 6 : 12,
      textStyle: { color: '#475569', fontSize: compact ? 10 : 11 },
    },
    grid: compact
      ? { left: 60, right: 16, top: 32, bottom: 30, containLabel: false }
      : { left: 68, right: 24, top: 34, bottom: 36, containLabel: false },
    xAxis: {
      type: 'value',
      min: 0,
      max: axisMax,
      name: compact ? undefined : '未来月度收入 S (元)',
      nameLocation: 'middle',
      nameGap: 22,
      nameTextStyle: { color: '#64748B', fontSize: 11 },
      axisLabel: { color: '#64748B', fontSize: compact ? 10 : 11, formatter: formatAxisWan },
      splitLine: { lineStyle: { color: '#F1F5F9' } },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: axisMax,
      name: compact ? undefined : '未来总成本 TC (元)',
      nameTextStyle: { color: '#64748B', fontSize: 11 },
      axisLabel: { color: '#64748B', fontSize: compact ? 10 : 11, formatter: formatAxisWan },
      splitLine: { lineStyle: { color: '#F1F5F9' } },
    },
    series: [
      {
        id: 'mc-profit',
        name: '盈利情景',
        type: 'scatter',
        large: true,
        largeThreshold: 300,
        symbolSize: compact ? 4 : 4.5,
        itemStyle: { color: palette.scatterProfit },
        data: monteCarlo.profitScatter,
      },
      {
        id: 'mc-loss',
        name: '亏损情景',
        type: 'scatter',
        large: true,
        largeThreshold: 300,
        symbolSize: compact ? 4 : 4.5,
        itemStyle: { color: palette.scatterLoss },
        data: monteCarlo.lossScatter,
      },
      {
        id: 'mc-ellipse',
        name: '95%置信圈',
        type: 'line',
        symbol: 'none',
        smooth: true,
        lineStyle: { width: 1.8, type: 'dashed', color: palette.ellipseOuterHex },
        areaStyle: { color: palette.ellipseOuterFill },
        data: monteCarlo.ellipsePoints,
      },
      {
        id: 'mc-ellipse-68',
        name: '68%核心圈',
        type: 'line',
        symbol: 'none',
        smooth: true,
        lineStyle: { width: 2.2, color: palette.ellipseInnerHex },
        areaStyle: { color: palette.ellipseInnerFill },
        data: monteCarlo.ellipse68Points,
      },
      {
        id: 'mc-bep-line',
        name: '保本线',
        type: 'line',
        symbol: 'none',
        lineStyle: { width: 2, type: 'dashed', color: palette.bepHex },
        data: bepLine,
      },
      ...(targetLine.length
        ? [
            {
              id: 'mc-target-line',
              name: '目标利润线',
              type: 'line' as const,
              symbol: 'none',
              lineStyle: { width: 1.8, type: 'dotted' as const, color: palette.accentHex },
              data: targetLine,
            },
          ]
        : []),
      {
        id: 'mc-mean',
        name: '期望均值',
        type: 'scatter',
        symbol: 'diamond',
        symbolSize: compact ? 9 : 11,
        itemStyle: { color: '#0F172A', borderColor: '#FFFFFF', borderWidth: 1.5 },
        data: [[Math.round(monteCarlo.meanRevenue), Math.round(monteCarlo.meanCost)]],
      },
    ],
  };
}
