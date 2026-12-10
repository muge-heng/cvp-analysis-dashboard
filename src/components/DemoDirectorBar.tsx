import { ChevronLeft, ChevronRight, Pause, Play, Sparkles, X } from 'lucide-react';
import type { DemoScript, DemoStep } from '../data/demoScripts';

interface DemoDirectorBarProps {
  script: DemoScript;
  steps: DemoStep[];
  stepIndex: number;
  isPaused: boolean;
  stepProgressPct: number; // 0..100
  onPrev: () => void;
  onNext: () => void;
  onTogglePause: () => void;
  onExit: () => void;
  onJumpStep: (index: number) => void;
}

export function DemoDirectorBar({
  script,
  steps,
  stepIndex,
  isPaused,
  stepProgressPct,
  onPrev,
  onNext,
  onTogglePause,
  onExit,
  onJumpStep,
}: DemoDirectorBarProps) {
  const currentStep = steps[stepIndex];
  if (!currentStep) return null;

  return (
    <div className="shrink-0 bg-white rounded-xl border border-blue-400 shadow-2xs overflow-hidden">
      <div className="px-3.5 py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 bg-linear-to-r from-blue-50/85 via-white to-indigo-50/50">
        {/* 左侧：导播标签 + 单行/紧凑字幕 */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-semibold shrink-0">
            <Sparkles className="w-3 h-3" />
            {script.label}
          </span>
          <span className="text-xs font-bold text-slate-900 shrink-0">
            {currentStep.title}
          </span>
          <span className="text-[11px] font-semibold text-blue-700 bg-blue-100/80 px-1.5 py-0.5 rounded-full tabular-nums shrink-0">
            {stepIndex + 1}/{steps.length}
          </span>
          <p className="text-xs text-slate-700 truncate min-w-0">
            {currentStep.narration}
          </p>
        </div>

        {/* 右侧：紧凑控制按钮 */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="hidden xl:flex items-center gap-1 mr-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                title={s.title}
                onClick={() => onJumpStep(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === stepIndex
                    ? 'w-5 bg-blue-600'
                    : idx < stepIndex
                      ? 'w-2 bg-blue-300'
                      : 'w-2 bg-slate-200 hover:bg-slate-300'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={onPrev}
            disabled={stepIndex === 0}
            className="p-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            title="上一步"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePause}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 transition cursor-pointer"
          >
            {isPaused ? (
              <>
                <Play className="w-3 h-3" />
                继续
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" />
                暂停
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            className="p-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            title={stepIndex === steps.length - 1 ? '重播第一步' : '下一步'}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-600 hover:text-rose-600 hover:border-rose-200 transition cursor-pointer ml-0.5"
          >
            <X className="w-3 h-3" />
            退出
          </button>
        </div>
      </div>

      <div className="h-[2px] w-full bg-slate-100">
        <div
          className="h-full bg-blue-600 transition-[width] duration-75 ease-linear"
          style={{ width: `${stepProgressPct}%` }}
        />
      </div>
    </div>
  );
}
