import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { BarChart3, Flame, LineChart } from 'lucide-react';
import { EChart } from './EChart';
import {
  buildChartSeries,
  runMonteCarlo,
  type CvpMetrics,
  type SensitivityFactor,
} from '../utils/cvpEngine';
import {
  buildCvpOption,
  buildProbabilityOption,
  buildTornadoOption,
  type CvpSubMode,
  type ProbSubMode,
} from '../utils/cvpChartOptions';
import type { CvpParams } from '../data/cases';
import type { HighlightTarget } from '../data/demoScripts';
import type { ThemePalette } from '../data/themes';

export type MainTab = 'cvp' | 'sensitivity' | 'probability';
export type { CvpSubMode, ProbSubMode };

interface CvpChartPanelProps {
  caseId: string;
  params: CvpParams;
  metrics: CvpMetrics;
  sensitivity: SensitivityFactor[];
  palette: ThemePalette;
  unitLabel: string;
  maxVolumeBound: number;
  activeTab: MainTab;
  cvpMode: CvpSubMode;
  volumeCvPct: number;
  priceCvPct: number;
  varCostCvPct: number;
  fixedCostCvPct: number;
  highlights?: HighlightTarget[];
  onChangeTab: (tab: MainTab) => void;
  onChangeCvpMode: (mode: CvpSubMode) => void;
  onChangeVolumeCvPct: (val: number) => void;
  onChangePriceCvPct: (val: number) => void;
  onChangeVarCostCvPct: (val: number) => void;
  onChangeFixedCostCvPct: (val: number) => void;
}

export function CvpChartPanel({
  caseId,
  params,
  metrics,
  sensitivity,
  palette,
  unitLabel,
  maxVolumeBound,
  activeTab,
  cvpMode,
  volumeCvPct,
  priceCvPct,
  varCostCvPct,
  fixedCostCvPct,
  highlights = [],
  onChangeTab,
  onChangeCvpMode,
  onChangeVolumeCvPct,
  onChangePriceCvPct,
  onChangeVarCostCvPct,
  onChangeFixedCostCvPct,
}: CvpChartPanelProps) {
  const [probSubMode, setProbSubMode] = useState<ProbSubMode>('scatter');

  const seriesData = useMemo(
    () => buildChartSeries(params, metrics, maxVolumeBound),
    [params, metrics, maxVolumeBound],
  );

  // 仅在概率分析页签激活时计算 10,000 次四因素联合蒙特卡洛模拟
  const monteCarlo = useMemo(
    () =>
      activeTab === 'probability'
        ? runMonteCarlo(
            params,
            {
              volumeCv: volumeCvPct / 100,
              priceCv: priceCvPct / 100,
              varCostCv: varCostCvPct / 100,
              fixedCostCv: fixedCostCvPct / 100,
            },
            10000,
          )
        : null,
    [activeTab, params, volumeCvPct, priceCvPct, varCostCvPct, fixedCostCvPct],
  );

  const cvpOption = useMemo<EChartsOption>(
    () =>
      buildCvpOption({
        caseId,
        cvpMode,
        params,
        metrics,
        seriesData,
        palette,
        unitLabel,
        compact: false,
      }),
    [caseId, cvpMode, params, metrics, seriesData, palette, unitLabel],
  );

  const tornadoOption = useMemo<EChartsOption>(
    () =>
      buildTornadoOption({
        sensitivity,
        metrics,
        palette,
        compact: false,
      }),
    [sensitivity, metrics, palette],
  );

  const probabilityOption = useMemo<EChartsOption>(() => {
    if (!monteCarlo) return {};
    return buildProbabilityOption({
      monteCarlo,
      probSubMode,
      targetProfit: params.targetProfit,
      palette,
      compact: false,
    });
  }, [monteCarlo, probSubMode, params.targetProfit, palette]);

  return (
    <section className="theme-card lg:flex-1 lg:min-h-[240px] rounded-2xl border overflow-hidden flex flex-col">
      {/* 顶部标签栏 */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-slate-100 bg-slate-50/50">
        <div className="inline-flex items-center rounded-xl bg-slate-100 p-0.5">
          <button
            type="button"
            data-demo-target="tab-cvp"
            onClick={() => onChangeTab('cvp')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'cvp'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LineChart className="w-3.5 h-3.5 text-blue-600" />
            本量利分析图
          </button>
          <button
            type="button"
            data-demo-target="tab-sensitivity"
            onClick={() => onChangeTab('sensitivity')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'sensitivity'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-600" />
            敏感性分析
          </button>
          <button
            type="button"
            data-demo-target="tab-probability"
            onClick={() => onChangeTab('probability')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === 'probability'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            概率分析（1万次模拟）
          </button>
        </div>

        {/* 右侧子视图切换或说明 */}
        {activeTab === 'cvp' && (
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-0.5">
            {[
              { id: 'basic' as const, label: '基本式' },
              { id: 'contribution' as const, label: '贡献式' },
              { id: 'profit-volume' as const, label: '利量式' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                data-demo-target={`mode-${item.id}`}
                onClick={() => onChangeCvpMode(item.id)}
                style={cvpMode === item.id ? { backgroundColor: palette.accentHex } : undefined}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  cvpMode === item.id
                    ? 'text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'sensitivity' && (
          <span className="text-[11px] text-slate-500">
            各单因素独立变动 ±10% 对营业利润的冲击排序
          </span>
        )}

        {activeTab === 'probability' && (
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-0.5">
            {[
              { id: 'scatter' as const, label: '收入-成本置信椭圆' },
              { id: 'curve' as const, label: '达标概率曲线' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setProbSubMode(item.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                  probSubMode === item.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 图表内容区 */}
      <div className="p-3 flex-1 min-h-0 flex flex-col">
        {activeTab === 'cvp' && (
          <div className="flex-1 min-h-[200px] flex flex-col">
            <EChart replaceKey={cvpMode} option={cvpOption} className="w-full flex-1 min-h-[185px]" />
            <div className="shrink-0 mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
              <span className="truncate">
                {cvpMode === 'basic' &&
                  '基本式视图：同时标出保本点与保利点（保利点处收入线与总成本线垂直间距即目标利润 TP）。'}
                {cvpMode === 'contribution' &&
                  '贡献式视图：收入线与变动成本线 (VC) 垂直距离为边际贡献总额，先补固定成本再形成利润。'}
                {cvpMode === 'profit-volume' &&
                  '利量式视图：利润线与 0 轴交点为保本点，与目标利润水平线 (y=TP) 交点即为保利点。'}
              </span>
              <span className="tabular-nums font-medium text-slate-700 shrink-0">
                保本作业率：
                {metrics.bepOperationRate !== null
                  ? `${(metrics.bepOperationRate * 100).toFixed(1)}%`
                  : '—'}
              </span>
            </div>
          </div>
        )}

        {activeTab === 'sensitivity' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch flex-1 min-h-0">
            <div className="lg:col-span-7 min-h-[210px] flex flex-col">
              <EChart option={tornadoOption} className="w-full flex-1 min-h-[210px]" />
            </div>
            <div
              data-demo-target="sensitivity-table"
              className={`lg:col-span-5 border border-slate-200/80 rounded-xl overflow-hidden transition-all self-center ${
                highlights.includes('sensitivity-table') ? 'demo-spotlight' : ''
              }`}
            >
              <div className="bg-slate-50 px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  敏感系数与利润归零临界值
                </span>
                <span className="text-[11px] text-slate-500">按影响强弱排序</span>
              </div>
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 font-medium">因素</th>
                    <th className="py-2 px-2 font-medium text-right">敏感系数</th>
                    <th className="py-2 px-2 font-medium text-right">保本临界值</th>
                    <th className="py-2 px-3 font-medium text-right">允许波动</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {sensitivity.map((item, idx) => {
                    const isUnitPriceOrCost =
                      item.key === 'price' || item.key === 'unitVarCost';
                    const breakEvenStr = Number.isFinite(item.breakEvenValue)
                      ? isUnitPriceOrCost
                        ? `¥${item.breakEvenValue.toFixed(2)}`
                        : `${Math.round(item.breakEvenValue).toLocaleString('zh-CN')}`
                      : '—';
                    return (
                      <tr key={item.key} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-medium text-slate-800">
                          <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-slate-100 text-[10px] text-slate-600 mr-1.5">
                            {idx + 1}
                          </span>
                          {item.label}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-semibold ${
                            item.coefficient === null
                              ? 'text-slate-400'
                              : item.coefficient >= 0
                                ? 'text-blue-600'
                                : 'text-rose-600'
                          }`}
                        >
                          {item.coefficient !== null ? item.coefficient.toFixed(2) : '∞'}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-700">
                          {breakEvenStr}
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-600">
                          {item.marginToBreakEvenPct !== null
                            ? `${item.marginToBreakEvenPct >= 0 ? '+' : ''}${item.marginToBreakEvenPct.toFixed(1)}%`
                            : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <div className="px-3.5 py-2.5 bg-amber-50/60 border-t border-amber-100 text-[11px] text-amber-900 leading-relaxed">
                管理启示：<b>敏感系数绝对值越大，越不能轻易恶化</b>。通常「单价」敏感度最高，盲目打折往往比原料涨价更伤利润。
              </div>
            </div>
          </div>
        )}

        {activeTab === 'probability' && monteCarlo && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch flex-1 min-h-0">
            <div className="lg:col-span-8 min-h-[200px] flex flex-col">
              <EChart
                replaceKey={probSubMode}
                option={probabilityOption}
                className="w-full flex-1 min-h-[195px]"
              />
            </div>
            <div className="lg:col-span-4 space-y-2 self-center">
              {/* 概率结果摘要 */}
              <div
                data-demo-target="probability-summary"
                className={`grid grid-cols-2 gap-2 rounded-xl transition-all ${
                  highlights.includes('probability-summary') ? 'demo-spotlight p-1' : ''
                }`}
              >
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-2.5 py-2">
                  <div className="text-[11px] font-medium text-emerald-800">
                    保本盈利概率 P(S&gt;TC)
                  </div>
                  <div className="mt-0.5 text-xl font-bold text-emerald-700 tabular-nums">
                    {(monteCarlo.probProfitable * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-2.5 py-2">
                  <div className="text-[11px] font-medium text-blue-800">
                    达成目标利润概率
                  </div>
                  <div className="mt-0.5 text-xl font-bold text-blue-700 tabular-nums">
                    {(monteCarlo.probTargetMet * 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 space-y-1 text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-500">期望月利润 (1万次均值)</span>
                  <span className="font-semibold text-slate-900">
                    ¥{Math.round(monteCarlo.meanProfit).toLocaleString('zh-CN')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">利润 90% 置信区间 (P5~P95)</span>
                  <span className="font-semibold text-slate-700">
                    ¥{Math.round(monteCarlo.p5Profit).toLocaleString('zh-CN')} ~ ¥
                    {Math.round(monteCarlo.p95Profit).toLocaleString('zh-CN')}
                  </span>
                </div>
              </div>

              {/* 四因素未来变动概率（波动率假设 2x2 紧凑面板） */}
              <div className="rounded-xl border border-slate-200 px-3 py-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-800">
                    四因素未来波动概率 (σ)
                  </span>
                  <span className="text-[10px] text-slate-500">与敏感性互补</span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-600">销量 σ_Q</span>
                      <span className="font-semibold text-blue-600 tabular-nums">
                        ±{volumeCvPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      step={1}
                      value={volumeCvPct}
                      onChange={(e) => onChangeVolumeCvPct(Number(e.target.value))}
                      className="cvp-slider"
                      style={{
                        background: `linear-gradient(to right, #2563EB ${(volumeCvPct / 40) * 100}%, #E2E8F0 ${(volumeCvPct / 40) * 100}%)`,
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-600">单价 σ_P</span>
                      <span className="font-semibold text-blue-600 tabular-nums">
                        ±{priceCvPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      step={1}
                      value={priceCvPct}
                      onChange={(e) => onChangePriceCvPct(Number(e.target.value))}
                      className="cvp-slider"
                      style={{
                        background: `linear-gradient(to right, #2563EB ${(priceCvPct / 25) * 100}%, #E2E8F0 ${(priceCvPct / 25) * 100}%)`,
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-600">变动成本 σ_V</span>
                      <span className="font-semibold text-emerald-600 tabular-nums">
                        ±{varCostCvPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      step={1}
                      value={varCostCvPct}
                      onChange={(e) => onChangeVarCostCvPct(Number(e.target.value))}
                      className="cvp-slider"
                      style={{
                        background: `linear-gradient(to right, #059669 ${(varCostCvPct / 25) * 100}%, #E2E8F0 ${(varCostCvPct / 25) * 100}%)`,
                      }}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-0.5">
                      <span className="text-slate-600">固定成本 σ_F</span>
                      <span className="font-semibold text-slate-600 tabular-nums">
                        ±{fixedCostCvPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={20}
                      step={1}
                      value={fixedCostCvPct}
                      onChange={(e) => onChangeFixedCostCvPct(Number(e.target.value))}
                      className="cvp-slider"
                      style={{
                        background: `linear-gradient(to right, #64748B ${(fixedCostCvPct / 20) * 100}%, #E2E8F0 ${(fixedCostCvPct / 20) * 100}%)`,
                      }}
                    />
                  </div>
                </div>
                <div className="text-[10px] text-slate-500 leading-snug">
                  提示：即使某因素敏感系数高，只要供应链/锁价稳定（σ 极小），其风险占比依然可控。
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
