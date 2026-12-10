import { RotateCcw, Sparkles, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { CaseDefinition, CvpParams, ScenarioPreset, SliderBound } from '../data/cases';
import type { DiagnosisNote } from '../utils/cvpEngine';
import type { HighlightTarget } from '../data/demoScripts';
import type { ThemePalette } from '../data/themes';

interface ControlDockProps {
  caseDef: CaseDefinition;
  params: CvpParams;
  palette: ThemePalette;
  activeScenarioId: string | null;
  diagnosis: DiagnosisNote;
  highlights?: HighlightTarget[];
  isDemoActive?: boolean;
  onChangeParam: (key: keyof CvpParams, value: number) => void;
  onSelectScenario: (scenario: ScenarioPreset) => void;
  onReset: () => void;
}

interface ParamFieldConfig {
  key: keyof CvpParams;
  highlightKey: HighlightTarget;
  sliderTarget: string;
  label: string;
  symbol: string;
  unit: string;
  bounds: SliderBound;
  accentColor: string;
}

const TONE_STYLES: Record<
  DiagnosisNote['tone'],
  { wrapper: string; iconColor: string; titleColor: string }
> = {
  emerald: {
    wrapper: 'bg-emerald-50/80 border-emerald-200 text-emerald-900',
    iconColor: 'text-emerald-600',
    titleColor: 'text-emerald-900',
  },
  amber: {
    wrapper: 'bg-amber-50/80 border-amber-200 text-amber-900',
    iconColor: 'text-amber-600',
    titleColor: 'text-amber-900',
  },
  rose: {
    wrapper: 'bg-rose-50/80 border-rose-200 text-rose-900',
    iconColor: 'text-rose-600',
    titleColor: 'text-rose-900',
  },
  blue: {
    wrapper: 'bg-blue-50/80 border-blue-200 text-blue-900',
    iconColor: 'text-blue-600',
    titleColor: 'text-blue-900',
  },
};

function formatDisplayNumber(val: number, step: number): number {
  const decimals = step < 1 ? 1 : 0;
  return Number(val.toFixed(decimals));
}

export function ControlDock({
  caseDef,
  params,
  palette,
  activeScenarioId,
  diagnosis,
  highlights = [],
  isDemoActive = false,
  onChangeParam,
  onSelectScenario,
  onReset,
}: ControlDockProps) {
  const fields: ParamFieldConfig[] = [
    {
      key: 'volume',
      highlightKey: 'param-volume',
      sliderTarget: 'slider-volume',
      label: '预计月业务量',
      symbol: 'Q',
      unit: `${caseDef.unitLabel}/${caseDef.periodLabel}`,
      bounds: caseDef.bounds.volume,
      accentColor: palette.accentHex,
    },
    {
      key: 'price',
      highlightKey: 'param-price',
      sliderTarget: 'slider-price',
      label: '销售单价',
      symbol: 'P',
      unit: `元/${caseDef.unitLabel}`,
      bounds: caseDef.bounds.price,
      accentColor: palette.accentHex,
    },
    {
      key: 'unitVarCost',
      highlightKey: 'param-unitVarCost',
      sliderTarget: 'slider-unitVarCost',
      label: '单位变动成本',
      symbol: 'V',
      unit: `元/${caseDef.unitLabel}`,
      bounds: caseDef.bounds.unitVarCost,
      accentColor: palette.profitHex,
    },
    {
      key: 'fixedCost',
      highlightKey: 'param-fixedCost',
      sliderTarget: 'slider-fixedCost',
      label: '月固定成本',
      symbol: 'F',
      unit: '元/月',
      bounds: caseDef.bounds.fixedCost,
      accentColor: palette.fixedHex,
    },
    {
      key: 'targetProfit',
      highlightKey: 'param-targetProfit',
      sliderTarget: 'slider-targetProfit',
      label: '月目标利润',
      symbol: 'TP',
      unit: '元/月',
      bounds: caseDef.bounds.targetProfit,
      accentColor: palette.bepHex,
    },
  ];

  const toneStyle = TONE_STYLES[diagnosis.tone];
  const ToneIcon =
    diagnosis.tone === 'emerald'
      ? CheckCircle2
      : diagnosis.tone === 'rose' || diagnosis.tone === 'amber'
        ? AlertTriangle
        : Info;

  return (
    <section className="theme-card shrink-0 rounded-2xl border p-3 space-y-2.5">
      {/* 顶部：情景一键模拟 + 重置 */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 mr-0.5">
            <Sparkles className="w-3 h-3 text-blue-600" />
            经营情景预设：
          </span>
          {caseDef.scenarios.map((sc) => {
            const isActive = activeScenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                title={sc.description}
                onClick={() => onSelectScenario(sc)}
                style={
                  isActive
                    ? { backgroundColor: palette.accentHex, borderColor: palette.accentHex }
                    : undefined
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'bg-white/80 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{sc.label}</span>
                <span
                  className={`text-[10px] px-1 rounded-full ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-500 border border-slate-200'
                  }`}
                >
                  {sc.tag}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          恢复基准参数
        </button>
      </div>

      {/* 5组紧凑滑杆 + 精准输入框 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {fields.map((field) => {
          const rawVal = params[field.key];
          const displayVal = formatDisplayNumber(rawVal, field.bounds.step);
          const pct = Math.min(
            100,
            Math.max(
              0,
              ((rawVal - field.bounds.min) / (field.bounds.max - field.bounds.min)) * 100,
            ),
          );
          const isLit = highlights.includes(field.highlightKey);

          return (
            <div
              key={field.key}
              className={`rounded-xl border border-slate-200/80 bg-slate-50/50 px-2.5 py-2 flex flex-col gap-1.5 hover:border-blue-300/80 transition-all duration-200 ${
                isLit
                  ? 'demo-spotlight bg-blue-50/35 opacity-100'
                  : isDemoActive
                    ? 'opacity-45'
                    : 'opacity-100'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <label
                  htmlFor={`input-${field.key}`}
                  className="text-[11px] font-semibold text-slate-700 flex items-center gap-1 truncate"
                >
                  <span className="inline-flex items-center justify-center px-1 py-0.2 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                    {field.symbol}
                  </span>
                  {field.label}
                </label>
                <div className="flex items-baseline gap-1 shrink-0">
                  <input
                    id={`input-${field.key}`}
                    type="number"
                    min={field.bounds.min}
                    max={field.bounds.max}
                    step={field.bounds.step}
                    value={displayVal}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      if (Number.isFinite(num)) {
                        onChangeParam(field.key, Math.max(0, num));
                      }
                    }}
                    className="no-spinner w-[68px] rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-right text-xs font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-500">{field.unit}</span>
                </div>
              </div>

              <input
                type="range"
                data-demo-target={field.sliderTarget}
                aria-label={field.label}
                min={field.bounds.min}
                max={field.bounds.max}
                step={field.bounds.step}
                value={Math.min(field.bounds.max, Math.max(field.bounds.min, rawVal))}
                onChange={(e) => onChangeParam(field.key, Number(e.target.value))}
                className="cvp-slider"
                style={{
                  background: `linear-gradient(to right, ${field.accentColor} ${pct}%, #E2E8F0 ${pct}%)`,
                }}
              />
            </div>
          );
        })}
      </div>

      {/* 底部：单行紧凑经营诊断条 */}
      <div
        className={`min-h-[34px] rounded-xl border px-3 py-1.5 flex items-center gap-2 transition-colors duration-200 ${toneStyle.wrapper}`}
      >
        <ToneIcon className={`w-3.5 h-3.5 shrink-0 ${toneStyle.iconColor}`} />
        <div className="text-[11px] leading-snug truncate">
          <span className={`font-bold mr-1.5 ${toneStyle.titleColor}`}>
            {diagnosis.title}
          </span>
          <span className="opacity-90">{diagnosis.detail}</span>
        </div>
      </div>
    </section>
  );
}
