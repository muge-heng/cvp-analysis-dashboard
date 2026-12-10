import { Target, TrendingUp, ShieldCheck, Scale, Percent } from 'lucide-react';
import type { CvpMetrics } from '../utils/cvpEngine';
import type { CvpParams } from '../data/cases';
import type { HighlightTarget } from '../data/demoScripts';
import type { ThemePalette } from '../data/themes';

interface KpiStripProps {
  params: CvpParams;
  metrics: CvpMetrics;
  baseMetrics: CvpMetrics;
  palette: ThemePalette;
  unitLabel: string;
  periodLabel: string;
  highlights?: HighlightTarget[];
  isDemoActive?: boolean;
}

function formatMoney(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '无解';
  const sign = val < 0 ? '-' : '';
  return `${sign}¥${Math.round(Math.abs(val)).toLocaleString('zh-CN')}`;
}

export function KpiStrip({
  params,
  metrics,
  baseMetrics,
  palette,
  unitLabel,
  periodLabel,
  highlights = [],
  isDemoActive = false,
}: KpiStripProps) {
  const profitPositive = metrics.profit >= 0;
  const safetyRate = metrics.safetyMarginRate;
  const isLit = (t: HighlightTarget) => highlights.includes(t);
  const cardStateCls = (t: HighlightTarget) =>
    isLit(t)
      ? 'demo-spotlight opacity-100'
      : isDemoActive
        ? 'opacity-45'
        : 'opacity-100';

  // 较基准变化 Δ
  const profitDelta = Math.round(metrics.profit - baseMetrics.profit);
  const showProfitDelta = Math.abs(profitDelta) >= 10;

  const bepDelta =
    metrics.bepVolume !== null && baseMetrics.bepVolume !== null
      ? Math.ceil(metrics.bepVolume) - Math.ceil(baseMetrics.bepVolume)
      : null;
  const showBepDelta = bepDelta !== null && Math.abs(bepDelta) >= 5;

  // 保本达成进度（当前业务量 / 保本点，封顶 100%）
  const bepCoverRatio =
    metrics.bepVolume !== null && metrics.bepVolume > 0
      ? Math.min(1.5, params.volume / metrics.bepVolume)
      : 0;
  const bepBarPct = Math.min(100, (bepCoverRatio / 1.5) * 100);
  const bepLineMarkPct = (1 / 1.5) * 100; // 66.7% 处为 100% 保本线

  // 安全边际温度计游标 (-20% ~ +60% 映射到 0% ~ 100%)
  const safetyMarkerPct =
    safetyRate !== null
      ? Math.min(98, Math.max(2, ((safetyRate * 100 + 20) / 80) * 100))
      : 2;

  let safetyBadgeText = '无保本点';
  let safetyBadgeColor = 'bg-rose-50 text-rose-700 border-rose-200';
  if (safetyRate !== null) {
    if (safetyRate >= 0.3) {
      safetyBadgeText = '经营很安全';
      safetyBadgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
    } else if (safetyRate >= 0.15) {
      safetyBadgeText = '较安全';
      safetyBadgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
    } else if (safetyRate >= 0) {
      safetyBadgeText = '偏薄预警';
      safetyBadgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
    } else {
      safetyBadgeText = '已亏损';
      safetyBadgeColor = 'bg-rose-50 text-rose-700 border-rose-200';
    }
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 shrink-0">
      {/* 1. 保本点 + 保本覆盖进度条 */}
      <div
        data-demo-target="kpi-bep"
        className={`theme-card rounded-xl border px-3.5 py-2 transition-all duration-200 flex flex-col justify-between ${cardStateCls('kpi-bep')}`}
      >
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>保本点（盈亏平衡）</span>
            <Scale className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 leading-tight">
            <span className="theme-display-num text-lg font-bold tracking-tight text-slate-900 tabular-nums">
              {metrics.bepVolume !== null
                ? `${Math.ceil(metrics.bepVolume).toLocaleString('zh-CN')} ${unitLabel}/${periodLabel}`
                : '不存在'}
            </span>
            {showBepDelta && bepDelta !== null && (
              <span
                className={`text-[10px] font-semibold px-1.5 py-0 rounded-full tabular-nums ${
                  bepDelta < 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {bepDelta > 0 ? `+${bepDelta}` : bepDelta}
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
            保本额 {formatMoney(metrics.bepSales)}
            {metrics.bepVolume !== null && (
              <span className="text-slate-400">
                {' '}
                · 日均 {Math.ceil(metrics.bepVolume / 30)}
                {unitLabel}
              </span>
            )}
          </div>
        </div>
        {/* 3px 保本线覆盖度进度条 */}
        <div className="mt-1.5 relative h-[4px] w-full rounded-full bg-slate-100 overflow-visible">
          <div
            className={`h-full rounded-full transition-all duration-150 ${
              bepCoverRatio >= 1 ? 'bg-emerald-500' : 'bg-rose-500'
            }`}
            style={{ width: `${bepBarPct}%` }}
          />
          <span
            title="100% 保本线"
            className="absolute -top-[2px] w-[2px] h-[8px] bg-amber-500 rounded-full"
            style={{ left: `${bepLineMarkPct}%` }}
          />
        </div>
      </div>

      {/* 2. 保利点 */}
      <div
        data-demo-target="kpi-target"
        className={`theme-card rounded-xl border px-3.5 py-2 transition-all duration-200 flex flex-col justify-between ${cardStateCls('kpi-target')}`}
      >
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>保利点（达成目标）</span>
            <Target className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <div className="mt-0.5 theme-display-num text-lg font-bold tracking-tight text-slate-900 tabular-nums leading-tight">
            {metrics.targetVolume !== null
              ? `${Math.ceil(metrics.targetVolume).toLocaleString('zh-CN')} ${unitLabel}/${periodLabel}`
              : '不存在'}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
            目标 {formatMoney(params.targetProfit)} · 保利额 {formatMoney(metrics.targetSales)}
          </div>
        </div>
        <div className="mt-1.5 h-[4px] w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              backgroundColor: palette.accentHex,
              width: `${
                metrics.targetVolume && metrics.targetVolume > 0
                  ? Math.min(100, (params.volume / metrics.targetVolume) * 100)
                  : 0
              }%`,
            }}
          />
        </div>
      </div>

      {/* 3. 预计利润 + 顶部语义色条 + 较基准 Δ */}
      <div
        data-demo-target="kpi-profit"
        className={`theme-card relative overflow-hidden rounded-xl border px-3.5 py-2 transition-all duration-200 flex flex-col justify-between ${cardStateCls('kpi-profit')}`}
      >
        <div
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ backgroundColor: profitPositive ? palette.profitHex : palette.lossHex }}
        />
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>预计营业利润 (EBIT)</span>
            <TrendingUp
              className="w-3.5 h-3.5"
              style={{ color: profitPositive ? palette.profitHex : palette.lossHex }}
            />
          </div>
          <div className="mt-0.5 flex items-baseline gap-1.5 leading-tight">
            <span
              className="theme-display-num text-lg font-bold tracking-tight tabular-nums"
              style={{ color: profitPositive ? palette.profitHex : palette.lossHex }}
            >
              {formatMoney(metrics.profit)}
            </span>
            {showProfitDelta && (
              <span
                className={`text-[10px] font-semibold px-1.5 py-0 rounded-full tabular-nums ${
                  profitDelta >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {profitDelta >= 0 ? `+¥${profitDelta.toLocaleString('zh-CN')}` : `-¥${Math.abs(profitDelta).toLocaleString('zh-CN')}`}
              </span>
            )}
          </div>
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
          营收 {formatMoney(metrics.salesRevenue)} · 利润率{' '}
          {(metrics.profitMargin * 100).toFixed(1)}%
        </div>
      </div>

      {/* 4. 安全边际 + 4段风险温度计 */}
      <div
        data-demo-target="kpi-safety"
        className={`theme-card rounded-xl border px-3.5 py-2 transition-all duration-200 flex flex-col justify-between ${cardStateCls('kpi-safety')}`}
      >
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>安全边际率 (MS%)</span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 leading-tight">
            <span
              className={`theme-display-num text-lg font-bold tracking-tight tabular-nums ${
                safetyRate !== null && safetyRate >= 0 ? 'text-slate-900' : 'text-rose-600'
              }`}
            >
              {safetyRate !== null ? `${(safetyRate * 100).toFixed(1)}%` : '—'}
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-1.5 py-0 text-[10px] font-medium ${safetyBadgeColor}`}
            >
              {safetyBadgeText}
            </span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
            安全边际量{' '}
            {metrics.safetyMarginVolume !== null
              ? `${Math.round(metrics.safetyMarginVolume).toLocaleString('zh-CN')} ${unitLabel}`
              : '—'}
          </div>
        </div>
        {/* 4 段式安全边际温度计 */}
        <div className="mt-1.5 relative h-[4px] w-full rounded-full overflow-visible flex gap-[1px]">
          <div className="w-1/4 h-full bg-rose-400 rounded-l-full" />
          <div className="w-1/4 h-full bg-amber-400" />
          <div className="w-1/4 h-full bg-blue-400" />
          <div className="w-1/4 h-full bg-emerald-500 rounded-r-full" />
          <span
            className="absolute -top-[2.5px] -translate-x-1/2 w-[9px] h-[9px] rounded-full bg-white border-2 border-slate-900 shadow-2xs transition-all duration-150"
            style={{ left: `${safetyMarkerPct}%` }}
          />
        </div>
      </div>

      {/* 5. 边际贡献与经营杠杆 */}
      <div
        data-demo-target="kpi-dol"
        className={`col-span-2 lg:col-span-1 theme-card rounded-xl border px-3.5 py-2 transition-all duration-200 flex flex-col justify-between ${cardStateCls('kpi-dol')}`}
      >
        <div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>边际贡献率 / 杠杆</span>
            <Percent className="w-3.5 h-3.5 text-slate-500" />
          </div>
          <div className="mt-0.5 theme-display-num text-lg font-bold tracking-tight text-slate-900 tabular-nums leading-tight">
            {(metrics.cmRatio * 100).toFixed(1)}%
            <span
              className="ml-1.5 text-xs font-semibold"
              style={{ color: palette.accentHex }}
            >
              DOL {metrics.dol !== null ? `${metrics.dol.toFixed(2)}x` : '∞'}
            </span>
          </div>
        </div>
        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums truncate">
          单位边际贡献 ¥{metrics.unitCm.toFixed(2)}/{unitLabel} · 变动成本率{' '}
          {(metrics.varCostRatio * 100).toFixed(1)}%
        </div>
      </div>
    </div>
  );
}
