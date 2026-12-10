import { X, BookOpen, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import type { CaseDefinition } from '../data/cases';

interface ResearchModalProps {
  caseDef: CaseDefinition;
  open: boolean;
  onClose: () => void;
}

export function ResearchModal({ caseDef, open, onClose }: ResearchModalProps) {
  if (!open) return null;

  const totalFixed = caseDef.research.fixedCostItems.reduce((s, i) => s + i.amount, 0);
  const totalVar = caseDef.research.varCostItems.reduce((s, i) => s + i.amount, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 backdrop-blur border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {caseDef.name} · 市场调研与成本拆解依据
              </h2>
              <p className="text-xs text-slate-500">{caseDef.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 弹窗正文 */}
        <div className="p-6 space-y-5 text-sm text-slate-700">
          {/* 行业特点与核心痛点 */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              一、行业特征与调研背景
            </div>
            <p className="leading-relaxed text-slate-700">{caseDef.research.industrySummary}</p>
            <div className="pt-1 space-y-1.5">
              <div className="text-xs font-semibold text-slate-800">管理者关注的核心问题：</div>
              {caseDef.research.painPoints.map((pt, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
            <div className="pt-1 text-xs text-blue-800 bg-blue-50/70 border border-blue-100 rounded-lg px-3 py-2">
              <b>为什么适用本量利（CVP）分析：</b>
              {caseDef.research.cvpRelevance}
            </div>
          </div>

          {/* 固定成本 vs 变动成本拆解 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 固定成本明细 */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  月固定成本拆解 (F)
                </span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  合计 ¥{totalFixed.toLocaleString('zh-CN')}/月
                </span>
              </div>
              <div className="p-3.5 space-y-3">
                {caseDef.research.fixedCostItems.map((item) => {
                  const pct = totalFixed > 0 ? (item.amount / totalFixed) * 100 : 0;
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-800">{item.name}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          ¥{item.amount.toLocaleString('zh-CN')} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-slate-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">{item.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 单位变动成本明细 */}
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2.5 bg-emerald-50/60 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  单位变动成本拆解 (V)
                </span>
                <span className="text-xs font-bold text-emerald-700 tabular-nums">
                  合计 ¥{totalVar.toFixed(2)}/{caseDef.unitLabel}
                </span>
              </div>
              <div className="p-3.5 space-y-3">
                {caseDef.research.varCostItems.map((item) => {
                  const pct = totalVar > 0 ? (item.amount / totalVar) * 100 : 0;
                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-800">{item.name}</span>
                        <span className="font-semibold text-slate-900 tabular-nums">
                          ¥{item.amount.toFixed(2)} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">{item.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 数据参考来源 */}
          <div className="rounded-xl border border-slate-200/80 px-4 py-3 bg-white">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
              调研与数据出处说明
            </div>
            <ul className="list-disc list-inside space-y-1 text-xs text-slate-500">
              {caseDef.research.sources.map((src, idx) => (
                <li key={idx}>{src}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
