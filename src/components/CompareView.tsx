import { useMemo, useState } from 'react';
import type { EChartsOption } from 'echarts';
import { BarChart3, Flame, LineChart, RotateCcw, Zap } from 'lucide-react';
import type { CaseDefinition, CvpParams, SliderBound } from '../data/cases';
import type { ThemePalette } from '../data/themes';
import {
  buildChartSeries,
  computeCvpMetrics,
  computeSensitivity,
  runMonteCarlo,
} from '../utils/cvpEngine';
import {
  buildCvpOption,
  buildProbabilityOption,
  buildTornadoOption,
} from '../utils/cvpChartOptions';
import { EChart } from './EChart';

interface CompareViewProps {
  teaCase: CaseDefinition;
  luckinCase: CaseDefinition;
  teaParams: CvpParams;
  luckinParams: CvpParams;
  palette: ThemePalette;
  onChangeCaseParam: (caseId: string, key: keyof CvpParams, value: number) => void;
  onApplyShockBoth: (
    updater: (base: CvpParams) => CvpParams,
    shockId: string | null,
  ) => void;
  activeShockId: string | null;
}

type SyncChartMode =
  | 'basic'
  | 'contribution'
  | 'profit-volume'
  | 'sensitivity'
  | 'probability';

function formatMoney(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '无解';
  const sign = val < 0 ? '-' : '';
  return `${sign}¥${Math.round(Math.abs(val)).toLocaleString('zh-CN')}`;
}

function formatDisplayNumber(val: number, step: number): number {
  return Number(val.toFixed(step < 1 ? 1 : 0));
}

interface StorePaneProps {
  caseDef: CaseDefinition;
  params: CvpParams;
  syncMode: SyncChartMode;
  palette: ThemePalette;
  accentHex: string;
  dotClass: string;
  badgeText: string;
  badgeClass: string;
  leaderTag?: string;
  onChangeParam: (key: keyof CvpParams, value: number) => void;
}

function StorePane({
  caseDef,
  params,
  syncMode,
  palette,
  accentHex,
  dotClass,
  badgeText,
  badgeClass,
  leaderTag,
  onChangeParam,
}: StorePaneProps) {
  const metrics = useMemo(() => computeCvpMetrics(params), [params]);
  const sensitivity = useMemo(
    () => computeSensitivity(params, metrics),
    [params, metrics],
  );
  const seriesData = useMemo(
    () => buildChartSeries(params, metrics, caseDef.bounds.volume.max),
    [params, metrics, caseDef.bounds.volume.max],
  );

  // 仅在同步模式为概率分析时懒计算 10,000 次蒙特卡洛
  const monteCarlo = useMemo(
    () =>
      syncMode === 'probability'
        ? runMonteCarlo(
            params,
            {
              volumeCv: caseDef.defaultVolatility.volumeCv,
              priceCv: caseDef.defaultVolatility.priceCv,
              varCostCv: 0.06,
              fixedCostCv: 0.03,
            },
            10000,
          )
        : null,
    [syncMode, params, caseDef.defaultVolatility],
  );

  // 与普通视图共享完全相同的高质图表引擎（仅 compact 微调留白）
  const chartOption = useMemo<EChartsOption>(() => {
    if (syncMode === 'sensitivity') {
      return buildTornadoOption({
        sensitivity,
        metrics,
        palette,
        compact: true,
      });
    }
    if (syncMode === 'probability' && monteCarlo) {
      return buildProbabilityOption({
        monteCarlo,
        probSubMode: 'scatter',
        targetProfit: params.targetProfit,
        palette,
        compact: true,
      });
    }
    return buildCvpOption({
      caseId: caseDef.id,
      cvpMode:
        syncMode === 'contribution' || syncMode === 'profit-volume'
          ? syncMode
          : 'basic',
      params,
      metrics,
      seriesData,
      palette,
      unitLabel: caseDef.unitLabel,
      compact: true,
    });
  }, [
    caseDef.id,
    caseDef.unitLabel,
    syncMode,
    seriesData,
    metrics,
    sensitivity,
    monteCarlo,
    params,
    palette,
  ]);

  const sliders: Array<{
    key: keyof CvpParams;
    label: string;
    bounds: SliderBound;
    unit: string;
  }> = [
    { key: 'volume', label: '月业务量 Q', bounds: caseDef.bounds.volume, unit: '杯' },
    { key: 'price', label: '销售单价 P', bounds: caseDef.bounds.price, unit: '元' },
    { key: 'unitVarCost', label: '单位变动 V', bounds: caseDef.bounds.unitVarCost, unit: '元' },
    { key: 'fixedCost', label: '月固定 F', bounds: caseDef.bounds.fixedCost, unit: '元' },
  ];

  const msRate = metrics.safetyMarginRate;
  const probPct = monteCarlo ? `${(monteCarlo.probProfitable * 100).toFixed(1)}%` : null;

  return (
    <div
      data-compare-pane={caseDef.id}
      className="theme-card rounded-2xl border overflow-hidden flex flex-col min-h-0"
    >
      {/* 门店头部 + 4 项核心 KPI */}
      <div className="shrink-0 px-3.5 py-2 border-b border-slate-200/60 bg-slate-50/40 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotClass}`} />
            <h2 className="theme-heading text-sm font-bold text-slate-900 truncate">
              {caseDef.name}
            </h2>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${badgeClass}`}
            >
              {badgeText}
            </span>
            {leaderTag && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 shrink-0 tabular-nums">
                {leaderTag}
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
            保利{' '}
            <b className="text-slate-700">
              {metrics.targetVolume !== null
                ? `${Math.ceil(metrics.targetVolume).toLocaleString('zh-CN')}杯`
                : '无解'}
            </b>
            {probPct !== null && (
              <span className="ml-2 font-semibold text-emerald-700">盈利概率 {probPct}</span>
            )}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2 tabular-nums">
          <div className="rounded-lg bg-white/80 border border-slate-200/70 px-2.5 py-1">
            <div className="text-[10px] text-slate-500">保本销量 (日均)</div>
            <div className="theme-display-num text-xs font-bold text-slate-900 truncate">
              {metrics.bepVolume !== null
                ? `${Math.ceil(metrics.bepVolume).toLocaleString('zh-CN')} (${Math.ceil(metrics.bepVolume / 30)}/日)`
                : '无解'}
            </div>
          </div>
          <div className="rounded-lg bg-white/80 border border-slate-200/70 px-2.5 py-1">
            <div className="text-[10px] text-slate-500">预计月利润</div>
            <div
              className="theme-display-num text-xs font-bold"
              style={{ color: metrics.profit >= 0 ? palette.profitHex : palette.lossHex }}
            >
              {formatMoney(metrics.profit)}
            </div>
          </div>
          <div className="rounded-lg bg-white/80 border border-slate-200/70 px-2.5 py-1">
            <div className="text-[10px] text-slate-500">安全边际率</div>
            <div
              className={`theme-display-num text-xs font-bold ${
                msRate !== null && msRate >= 0 ? 'text-slate-900' : 'text-rose-600'
              }`}
            >
              {msRate !== null ? `${(msRate * 100).toFixed(1)}%` : '—'}
            </div>
          </div>
          <div className="rounded-lg bg-white/80 border border-slate-200/70 px-2.5 py-1">
            <div className="text-[10px] text-slate-500">经营杠杆 DOL</div>
            <div
              className="theme-display-num text-xs font-bold"
              style={{ color: palette.accentHex }}
            >
              {metrics.dol !== null ? `${metrics.dol.toFixed(2)}x` : '∞'}
            </div>
          </div>
        </div>
      </div>

      {/* 独立完整图表区（与普通视图同源高质渲染） */}
      <div className="flex-1 min-h-[195px] px-2.5 pt-2 pb-1 flex flex-col">
        <EChart
          replaceKey={syncMode}
          option={chartOption}
          className="w-full flex-1 min-h-[190px]"
        />
      </div>

      {/* 门店专属 2x2 滑杆操作台 */}
      <div className="shrink-0 px-3.5 py-2 border-t border-slate-100 bg-slate-50/40 grid grid-cols-2 gap-x-3.5 gap-y-1.5">
        {sliders.map((s) => {
          const val = params[s.key];
          const pct = Math.min(
            100,
            Math.max(0, ((val - s.bounds.min) / (s.bounds.max - s.bounds.min)) * 100),
          );
          return (
            <div key={s.key} className="space-y-0.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-600 font-medium">{s.label}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatDisplayNumber(val, s.bounds.step).toLocaleString('zh-CN')}
                  <span className="text-[10px] font-normal text-slate-500 ml-0.5">
                    {s.unit}
                  </span>
                </span>
              </div>
              <input
                type="range"
                aria-label={`${caseDef.shortName}-${s.label}`}
                min={s.bounds.min}
                max={s.bounds.max}
                step={s.bounds.step}
                value={Math.min(s.bounds.max, Math.max(s.bounds.min, val))}
                onChange={(e) => onChangeParam(s.key, Number(e.target.value))}
                className="cvp-slider"
                style={{
                  background: `linear-gradient(to right, ${accentHex} ${pct}%, #E2E8F0 ${pct}%)`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CompareView({
  teaCase,
  luckinCase,
  teaParams,
  luckinParams,
  palette,
  onChangeCaseParam,
  onApplyShockBoth,
  activeShockId,
}: CompareViewProps) {
  const [syncMode, setSyncMode] = useState<SyncChartMode>('basic');

  const teaMetricsOverview = useMemo(() => computeCvpMetrics(teaParams), [teaParams]);
  const luckinMetricsOverview = useMemo(
    () => computeCvpMetrics(luckinParams),
    [luckinParams],
  );
  const profitGap = Math.round(
    luckinMetricsOverview.profit - teaMetricsOverview.profit,
  );
  const teaMs = teaMetricsOverview.safetyMarginRate ?? -1;
  const luckinMs = luckinMetricsOverview.safetyMarginRate ?? -1;
  const teaLeaderTag =
    profitGap < 0
      ? `利润领先 +¥${Math.abs(profitGap).toLocaleString('zh-CN')}`
      : teaMs > luckinMs + 0.005
        ? `安全边际 +${((teaMs - luckinMs) * 100).toFixed(1)}%`
        : undefined;
  const luckinLeaderTag =
    profitGap > 0
      ? `利润领先 +¥${profitGap.toLocaleString('zh-CN')}`
      : luckinMs > teaMs + 0.005
        ? `安全边际 +${((luckinMs - teaMs) * 100).toFixed(1)}%`
        : undefined;

  const modeTabs: Array<{ id: SyncChartMode; label: string; icon: typeof LineChart }> = [
    { id: 'basic', label: '基本式', icon: LineChart },
    { id: 'contribution', label: '贡献式', icon: LineChart },
    { id: 'profit-volume', label: '利量式', icon: LineChart },
    { id: 'sensitivity', label: '敏感性龙卷风', icon: Flame },
    { id: 'probability', label: '概率置信椭圆', icon: BarChart3 },
  ];

  const shockButtons: Array<{
    id: string;
    label: string;
    apply: (base: CvpParams) => CvpParams;
  }> = [
    { id: 'base', label: '基准稳态', apply: (b) => ({ ...b }) },
    {
      id: 'price-cut-15',
      label: '降价 -15%',
      apply: (b) => ({ ...b, price: Number((b.price * 0.85).toFixed(1)) }),
    },
    {
      id: 'cost-up-15',
      label: '原料 +15%',
      apply: (b) => ({ ...b, unitVarCost: Number((b.unitVarCost * 1.15).toFixed(1)) }),
    },
    {
      id: 'vol-drop-30',
      label: '客流 -30%',
      apply: (b) => ({ ...b, volume: Math.round(b.volume * 0.7) }),
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* 顶部统一同步控制栏：左双图同步切视图，右双店同步压力测试 */}
      <div className="theme-card shrink-0 rounded-xl border px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] font-semibold text-slate-600 mr-1">
            双图同步视图：
          </span>
          <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5">
            {modeTabs.map((m) => {
              const Icon = m.icon;
              const active = syncMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSyncMode(m.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3 h-3 text-blue-600" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            同步冲击：
          </span>
          {shockButtons.map((btn) => {
            const active = activeShockId === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onApplyShockBoth(btn.apply, btn.id)}
                className={`px-2 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onApplyShockBoth((b) => ({ ...b }), 'base')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            重置
          </button>
        </div>
      </div>

      {/* 左右 50% / 50% 双店并排独立看板 */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-3">
        <StorePane
          caseDef={teaCase}
          params={teaParams}
          syncMode={syncMode}
          palette={palette}
          accentHex={palette.accentHex}
          dotClass="bg-blue-600"
          badgeText="本地调研"
          badgeClass="bg-blue-50 text-blue-700 border-blue-200"
          leaderTag={teaLeaderTag}
          onChangeParam={(k, v) => onChangeCaseParam(teaCase.id, k, v)}
        />
        <StorePane
          caseDef={luckinCase}
          params={luckinParams}
          syncMode={syncMode}
          palette={palette}
          accentHex={palette.profitHex}
          dotClass="bg-emerald-600"
          badgeText="财报对照"
          badgeClass="bg-emerald-50 text-emerald-700 border-emerald-200"
          leaderTag={luckinLeaderTag}
          onChangeParam={(k, v) => onChangeCaseParam(luckinCase.id, k, v)}
        />
      </div>
    </div>
  );
}
