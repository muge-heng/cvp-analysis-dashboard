import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Calculator, Columns2, Maximize2, Minimize2, Palette, Play } from 'lucide-react';
import { CASES, type CvpParams, type ScenarioPreset } from './data/cases';
import { DEMO_SCRIPTS, type DemoStep } from './data/demoScripts';
import { THEME_LIST, THEME_PALETTES, type LightTheme } from './data/themes';
import {
  buildManagementDiagnosis,
  computeCvpMetrics,
  computeSensitivity,
} from './utils/cvpEngine';
import { KpiStrip } from './components/KpiStrip';
import { CvpChartPanel, type CvpSubMode, type MainTab } from './components/CvpChartPanel';
import { ControlDock } from './components/ControlDock';
import { ResearchModal } from './components/ResearchModal';
import { DemoDirectorBar } from './components/DemoDirectorBar';
import { DemoCursor } from './components/DemoCursor';
import { CompareView } from './components/CompareView';

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function App() {
  const [theme, setTheme] = useState<LightTheme>('classic');
  const palette = THEME_PALETTES[theme];
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'single' | 'compare'>('single');
  const [caseId, setCaseId] = useState<string>(CASES[0].id);
  const caseDef = useMemo(
    () => CASES.find((c) => c.id === caseId) ?? CASES[0],
    [caseId],
  );

  // 按案例 ID 持久化存储两店实时参数，切换单店/并排对比视图时状态同步保留
  const [paramsByCase, setParamsByCase] = useState<Record<string, CvpParams>>(() => ({
    [CASES[0].id]: { ...CASES[0].baseParams },
    [CASES[1].id]: { ...CASES[1].baseParams },
  }));
  const params = paramsByCase[caseDef.id] ?? caseDef.baseParams;

  const setActiveCaseParams = useCallback(
    (updater: CvpParams | ((prev: CvpParams) => CvpParams)) => {
      setParamsByCase((prev) => {
        const cur = prev[caseDef.id] ?? caseDef.baseParams;
        const next = typeof updater === 'function' ? updater(cur) : updater;
        return { ...prev, [caseDef.id]: next };
      });
    },
    [caseDef.id, caseDef.baseParams],
  );

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>('base');
  const [activeShockId, setActiveShockId] = useState<string | null>('base');
  const [researchOpen, setResearchOpen] = useState(false);

  // 受控图表与波动率状态
  const [activeTab, setActiveTab] = useState<MainTab>('cvp');
  const [cvpMode, setCvpMode] = useState<CvpSubMode>('basic');
  const [volumeCvPct, setVolumeCvPct] = useState<number>(
    Math.round(CASES[0].defaultVolatility.volumeCv * 100),
  );
  const [priceCvPct, setPriceCvPct] = useState<number>(
    Math.round(CASES[0].defaultVolatility.priceCv * 100),
  );
  const [varCostCvPct, setVarCostCvPct] = useState<number>(6);
  const [fixedCostCvPct, setFixedCostCvPct] = useState<number>(3);

  // 智能演示调度状态
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [stepProgressPct, setStepProgressPct] = useState<number>(0);

  const activeScript = useMemo(
    () => DEMO_SCRIPTS.find((s) => s.id === activeScriptId) ?? null,
    [activeScriptId],
  );
  const demoSteps = useMemo<DemoStep[]>(
    () => (activeScript ? activeScript.buildSteps(caseDef) : []),
    [activeScript, caseDef],
  );
  const currentDemoStep = activeScript ? demoSteps[stepIndex] : undefined;
  const activeHighlights = currentDemoStep?.highlights ?? [];

  const rafRef = useRef<number | null>(null);

  const cancelDemoRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopDemo = useCallback(() => {
    cancelDemoRaf();
    setActiveScriptId(null);
    setStepIndex(0);
    setIsPaused(false);
    setStepProgressPct(0);
  }, [cancelDemoRaf]);

  // 播放当前演示步骤：严格校准起始参数 fromParams -> 目标参数 toParams
  useEffect(() => {
    if (viewMode !== 'single' || !activeScript || !currentDemoStep) return;

    cancelDemoRaf();
    setActiveTab(currentDemoStep.tab);
    if (currentDemoStep.cvpMode) {
      setCvpMode(currentDemoStep.cvpMode);
    }
    if (currentDemoStep.volumeCvPct !== undefined) {
      setVolumeCvPct(currentDemoStep.volumeCvPct);
    }
    if (currentDemoStep.priceCvPct !== undefined) {
      setPriceCvPct(currentDemoStep.priceCvPct);
    }
    if (currentDemoStep.varCostCvPct !== undefined) {
      setVarCostCvPct(currentDemoStep.varCostCvPct);
    }
    if (currentDemoStep.fixedCostCvPct !== undefined) {
      setFixedCostCvPct(currentDemoStep.fixedCostCvPct);
    }
    setActiveScenarioId(null);

    const startParams = { ...currentDemoStep.fromParams };
    const targetParams = { ...currentDemoStep.toParams };

    // 进入该步骤先立即校准到起始状态
    setActiveCaseParams(startParams);

    const hasParamDiff = (Object.keys(targetParams) as Array<keyof CvpParams>).some(
      (k) => Math.abs(targetParams[k] - startParams[k]) > 1e-4,
    );

    const animDuration = hasParamDiff ? currentDemoStep.animateMs : 0;
    const totalStepMs = Math.max(100, animDuration + currentDemoStep.holdMs);
    const startTs = performance.now();

    if (isPaused) {
      setActiveCaseParams(targetParams);
      setStepProgressPct(animDuration > 0 ? (animDuration / totalStepMs) * 100 : 15);
      return;
    }

    if (animDuration === 0 && hasParamDiff) {
      setActiveCaseParams(targetParams);
    }

    const tick = (now: number) => {
      const elapsed = now - startTs;

      if (hasParamDiff && animDuration > 0) {
        const rawT = Math.min(1, elapsed / animDuration);
        const eased = easeInOutCubic(rawT);
        setActiveCaseParams({
          price: Number(
            (startParams.price + (targetParams.price - startParams.price) * eased).toFixed(
              1,
            ),
          ),
          unitVarCost: Number(
            (
              startParams.unitVarCost +
              (targetParams.unitVarCost - startParams.unitVarCost) * eased
            ).toFixed(1),
          ),
          fixedCost: Math.round(
            startParams.fixedCost + (targetParams.fixedCost - startParams.fixedCost) * eased,
          ),
          volume: Math.round(
            startParams.volume + (targetParams.volume - startParams.volume) * eased,
          ),
          targetProfit: Math.round(
            startParams.targetProfit +
              (targetParams.targetProfit - startParams.targetProfit) * eased,
          ),
        });
      }

      const pct = Math.min(100, (elapsed / totalStepMs) * 100);
      setStepProgressPct(pct);

      if (elapsed < totalStepMs) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        if (stepIndex < demoSteps.length - 1) {
          setStepIndex((i) => i + 1);
        } else {
          setIsPaused(true);
          setStepProgressPct(100);
        }
      }
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelDemoRaf();
    };
  }, [
    viewMode,
    activeScript,
    currentDemoStep,
    stepIndex,
    isPaused,
    demoSteps.length,
    cancelDemoRaf,
    setActiveCaseParams,
  ]);

  const handleStartScript = (scriptId: string) => {
    cancelDemoRaf();
    setViewMode('single');
    setActiveCaseParams({ ...caseDef.baseParams });
    setActiveScenarioId(null);
    setVolumeCvPct(Math.round(caseDef.defaultVolatility.volumeCv * 100));
    setPriceCvPct(Math.round(caseDef.defaultVolatility.priceCv * 100));
    setVarCostCvPct(6);
    setFixedCostCvPct(3);
    setActiveTab('cvp');
    setCvpMode('basic');
    setActiveScriptId(scriptId);
    setStepIndex(0);
    setIsPaused(false);
    setStepProgressPct(0);
  };

  const handleSwitchCase = (nextId: string) => {
    const nextCase = CASES.find((c) => c.id === nextId);
    if (!nextCase) return;
    stopDemo();
    setViewMode('single');
    setCaseId(nextId);
    setActiveScenarioId(null);
    setVolumeCvPct(Math.round(nextCase.defaultVolatility.volumeCv * 100));
    setPriceCvPct(Math.round(nextCase.defaultVolatility.priceCv * 100));
    setVarCostCvPct(6);
    setFixedCostCvPct(3);
  };

  const handleEnterCompare = () => {
    stopDemo();
    setViewMode('compare');
  };

  const handleParamChange = (key: keyof CvpParams, value: number) => {
    if (activeScriptId) stopDemo();
    setActiveCaseParams((prev) => ({ ...prev, [key]: value }));
    setActiveScenarioId(null);
    setActiveShockId(null);
  };

  const handleCompareParamChange = (
    targetCaseId: string,
    key: keyof CvpParams,
    value: number,
  ) => {
    setParamsByCase((prev) => ({
      ...prev,
      [targetCaseId]: {
        ...prev[targetCaseId],
        [key]: value,
      },
    }));
    setActiveShockId(null);
  };

  const handleApplyShockBoth = (
    updater: (base: CvpParams) => CvpParams,
    shockId: string | null,
  ) => {
    setParamsByCase({
      [CASES[0].id]: updater(CASES[0].baseParams),
      [CASES[1].id]: updater(CASES[1].baseParams),
    });
    setActiveShockId(shockId);
    setActiveScenarioId(shockId === 'base' ? 'base' : null);
  };

  const handleSelectScenario = (scenario: ScenarioPreset) => {
    if (activeScriptId) stopDemo();
    setActiveCaseParams((prev) => ({
      ...prev,
      ...scenario.params,
    }));
    setActiveScenarioId(scenario.id);
    setActiveShockId(null);
  };

  const handleReset = () => {
    if (activeScriptId) stopDemo();
    setActiveCaseParams({ ...caseDef.baseParams });
    setActiveScenarioId('base');
    setVolumeCvPct(Math.round(caseDef.defaultVolatility.volumeCv * 100));
    setPriceCvPct(Math.round(caseDef.defaultVolatility.priceCv * 100));
    setVarCostCvPct(6);
    setFixedCostCvPct(3);
  };

  const metrics = useMemo(() => computeCvpMetrics(params), [params]);
  const baseMetrics = useMemo(
    () => computeCvpMetrics(caseDef.baseParams),
    [caseDef.baseParams],
  );
  const sensitivity = useMemo(
    () => computeSensitivity(params, metrics),
    [params, metrics],
  );
  const diagnosis = useMemo(
    () => buildManagementDiagnosis(params, metrics, sensitivity, caseDef.unitLabel),
    [params, metrics, sensitivity, caseDef.unitLabel],
  );

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // 忽略浏览器权限拦截
    }
  };

  const trackParam = currentDemoStep?.cursorTrackParam;

  return (
    <div
      data-theme={theme}
      className="min-h-screen lg:h-dvh lg:overflow-hidden text-slate-900 flex flex-col"
    >
      <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 py-2.5 flex-1 min-h-0 flex flex-col gap-2">
        {/* 顶部紧凑导航：左案例与主题切换，右一键智能演示与全屏 */}
        <header className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="theme-logo w-8 h-8 rounded-xl text-white flex items-center justify-center shrink-0 transition-all">
              <Calculator className="w-4 h-4" />
            </div>
            <h1 className="theme-heading text-base font-bold tracking-tight text-slate-900">
              本量利分析面板
            </h1>
            <div className="theme-card inline-flex items-center rounded-lg border p-0.5">
              {CASES.map((c) => {
                const selected = viewMode === 'single' && c.id === caseDef.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSwitchCase(c.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                    }`}
                  >
                    {c.shortName}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleEnterCompare}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                  viewMode === 'compare'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
                }`}
              >
                <Columns2 className="w-3 h-3" />
                并排对比
              </button>
            </div>

            <button
              type="button"
              onClick={() => setResearchOpen(true)}
              className="theme-card inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              调研依据
            </button>

            {/* 3 套截然不同设计风格的浅色主题实时切换 */}
            <div
              className="theme-card inline-flex items-center gap-0.5 rounded-lg border p-0.5"
              title="切换完全不同的浅色设计风格"
            >
              <Palette className="w-3 h-3 text-slate-400 mx-1" />
              {THEME_LIST.map((t) => {
                const isCur = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    style={isCur ? { backgroundColor: t.swatchHex } : undefined}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                      isCur
                        ? 'text-white'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full border border-white/80 shrink-0"
                      style={{ backgroundColor: t.swatchHex }}
                    />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 右侧：一键演示按钮 + 全屏汇报 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {viewMode === 'single' ? (
              DEMO_SCRIPTS.map((script, idx) => {
                const isPlayingThis = activeScriptId === script.id;
                return (
                  <button
                    key={script.id}
                    type="button"
                    title={script.shortDesc}
                    onClick={() => handleStartScript(script.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      isPlayingThis
                        ? 'theme-primary-btn ring-2 ring-amber-300'
                        : idx === 0
                          ? 'theme-primary-btn'
                          : 'theme-card text-slate-700 border hover:text-slate-900'
                    }`}
                  >
                    <Play className="w-3 h-3 fill-current" />
                    {script.label}
                  </button>
                );
              })
            ) : (
              <div className="theme-card inline-flex items-center gap-2 text-[11px] text-slate-600 border rounded-lg px-2.5 py-1">
                <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                  <span className="w-2 h-2 rounded-full bg-blue-600" />
                  南湖茶饮
                </span>
                <span className="text-slate-300">vs</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                  瑞幸快取
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? '退出全屏' : '全屏汇报模式'}
              className="theme-card inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium text-slate-600 hover:text-slate-900 transition cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </header>

        {viewMode === 'compare' ? (
          <CompareView
            teaCase={CASES[0]}
            luckinCase={CASES[1]}
            teaParams={paramsByCase[CASES[0].id] ?? CASES[0].baseParams}
            luckinParams={paramsByCase[CASES[1].id] ?? CASES[1].baseParams}
            palette={palette}
            onChangeCaseParam={handleCompareParamChange}
            onApplyShockBoth={handleApplyShockBoth}
            activeShockId={activeShockId}
          />
        ) : (
          <>
            {/* 演示进行时显示紧凑导播条 */}
            {activeScript && (
              <DemoDirectorBar
                script={activeScript}
                steps={demoSteps}
                stepIndex={stepIndex}
                isPaused={isPaused}
                stepProgressPct={stepProgressPct}
                onPrev={() => {
                  setIsPaused(false);
                  setStepIndex((i) => Math.max(0, i - 1));
                }}
                onNext={() => {
                  setIsPaused(false);
                  setStepIndex((i) => (i < demoSteps.length - 1 ? i + 1 : 0));
                }}
                onTogglePause={() => setIsPaused((p) => !p)}
                onExit={stopDemo}
                onJumpStep={(idx) => {
                  setIsPaused(false);
                  setStepIndex(idx);
                }}
              />
            )}

            {/* 核心 KPI 指标条 */}
            <KpiStrip
              params={params}
              metrics={metrics}
              baseMetrics={baseMetrics}
              palette={palette}
              unitLabel={caseDef.unitLabel}
              periodLabel={caseDef.periodLabel}
              highlights={activeHighlights}
              isDemoActive={Boolean(activeScript)}
            />

            {/* 上半部分：自适应高度图表区 */}
            <CvpChartPanel
              caseId={caseDef.id}
              params={params}
              metrics={metrics}
              sensitivity={sensitivity}
              palette={palette}
              unitLabel={caseDef.unitLabel}
              maxVolumeBound={caseDef.bounds.volume.max}
              activeTab={activeTab}
              cvpMode={cvpMode}
              volumeCvPct={volumeCvPct}
              priceCvPct={priceCvPct}
              varCostCvPct={varCostCvPct}
              fixedCostCvPct={fixedCostCvPct}
              highlights={activeHighlights}
              onChangeTab={(tab) => {
                if (activeScriptId) stopDemo();
                setActiveTab(tab);
              }}
              onChangeCvpMode={(mode) => {
                if (activeScriptId) stopDemo();
                setCvpMode(mode);
              }}
              onChangeVolumeCvPct={(v) => {
                if (activeScriptId) stopDemo();
                setVolumeCvPct(v);
              }}
              onChangePriceCvPct={(v) => {
                if (activeScriptId) stopDemo();
                setPriceCvPct(v);
              }}
              onChangeVarCostCvPct={(v) => {
                if (activeScriptId) stopDemo();
                setVarCostCvPct(v);
              }}
              onChangeFixedCostCvPct={(v) => {
                if (activeScriptId) stopDemo();
                setFixedCostCvPct(v);
              }}
            />

            {/* 下半部分：紧凑交互式参数操作台 */}
            <ControlDock
              caseDef={caseDef}
              params={params}
              palette={palette}
              activeScenarioId={activeScenarioId}
              diagnosis={diagnosis}
              highlights={activeHighlights}
              isDemoActive={Boolean(activeScript)}
              onChangeParam={handleParamChange}
              onSelectScenario={handleSelectScenario}
              onReset={handleReset}
            />
          </>
        )}
      </div>

      {/* 演示模拟鼠标引导指针（纯净无气泡，零遮挡） */}
      <DemoCursor
        visible={viewMode === 'single' && Boolean(activeScript && currentDemoStep)}
        targetKey={currentDemoStep?.cursorTarget ?? ''}
        stepId={currentDemoStep?.id ?? ''}
        trackParam={trackParam}
        trackValue={trackParam ? params[trackParam] : undefined}
        trackBounds={trackParam ? caseDef.bounds[trackParam] : undefined}
      />

      {/* 调研数据与成本拆解弹窗 */}
      <ResearchModal
        caseDef={caseDef}
        open={researchOpen}
        onClose={() => setResearchOpen(false)}
      />
    </div>
  );
}

export default App;
