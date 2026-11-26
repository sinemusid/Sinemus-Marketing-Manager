import React from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Eye,
  Flame,
  Lightbulb,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {
  AiFindingCategory,
  AiFindingPriority,
  AiPriorityFinding,
  QuantitativeDataAction,
  QuantitativePriority,
} from '../../types/dashboard';
import { Panel, SectionHeader } from './Primitives';

interface AiInsightsPanelProps {
  quantitativeActions: QuantitativeDataAction[];
  findings: AiPriorityFinding[];
  source: 'gemini' | 'rule-based';
  isAnalyzing: boolean;
  lastAnalyzedNote: string | null;
  completedMap: Record<string, boolean>;
  onToggleDone: (id: string) => void;
  onReanalyze: () => void;
}

const QUANT_PRIORITY_STYLES: Record<
  QuantitativePriority,
  { badge: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }
> = {
  Kritis: {
    badge: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
    icon: Flame,
  },
  Tinggi: {
    badge: 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]',
    icon: AlertTriangle,
  },
  Pantau: {
    badge: 'border-[#CBD5E1] bg-[#F1F5F9] text-[#475569]',
    icon: Eye,
  },
};

const TACTICAL_PRIORITY_STYLES: Record<
  AiFindingPriority,
  { badge: string; icon: React.ComponentType<{ className?: string; strokeWidth?: number }> }
> = {
  Kritis: {
    badge: 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]',
    icon: Flame,
  },
  Tinggi: {
    badge: 'border-[#FDE68A] bg-[#FFFBEB] text-[#D97706]',
    icon: AlertTriangle,
  },
  Peluang: {
    badge: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]',
    icon: Lightbulb,
  },
};

const CATEGORY_STYLES: Record<AiFindingCategory, string> = {
  Funnel: 'border-[#BFDBFE] bg-[#EFF6FF]/60 text-[#1D4ED8]',
  Konten: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]',
  'Komunitas & Wilayah': 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#047857]',
  'Kualitas Data': 'border-[#FDE68A] bg-[#FFFBEB]/60 text-[#B45309]',
};

export function AiInsightsPanel({
  quantitativeActions,
  findings,
  source,
  isAnalyzing,
  lastAnalyzedNote,
  completedMap,
  onToggleDone,
  onReanalyze,
}: AiInsightsPanelProps) {
  const quantDoneCount = quantitativeActions.filter((a) => completedMap[a.id]).length;
  const tacticalDoneCount = findings.filter((f) => completedMap[f.id]).length;
  const totalItems = quantitativeActions.length + findings.length;
  const totalDone = quantDoneCount + tacticalDoneCount;

  return (
    <section aria-label="Temuan AI dan Rencana Aksi Prioritas" className="space-y-4">
      {/* Unified Header Bar with Analisis Ulang (AI) button that refreshes both sub-sections */}
      <Panel>
        <SectionHeader
          title="Temuan AI & Rencana Aksi Prioritas"
          subtitle="Dipisah antara gap target matematis real-time (atas) dan rekomendasi taktis strategis AI (bawah)"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#475569] tabular-nums whitespace-nowrap">
                <CheckCircle2 className="h-3 w-3 text-[#059669]" strokeWidth={2} />
                <span>
                  {totalDone}/{totalItems} Selesai
                </span>
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                  source === 'gemini'
                    ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB]'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                <Sparkles className="h-3 w-3" strokeWidth={1.75} />
                <span>{source === 'gemini' ? 'Gemini AI' : 'Analisis Otomatis Live'}</span>
              </span>
              <button
                type="button"
                onClick={onReanalyze}
                disabled={isAnalyzing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isAnalyzing ? 'animate-spin' : ''}`}
                  strokeWidth={2}
                />
                <span>{isAnalyzing ? 'Menganalisis...' : 'Analisis Ulang (AI)'}</span>
              </button>
            </div>
          }
        />

        {lastAnalyzedNote && (
          <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2 text-[11px] text-[#64748B]">
            {lastAnalyzedNote}
          </div>
        )}

        {/* ================================================================
         * SUB-SECTION 1 (ATAS): Target & Gap Kuantitatif (100% Matematis)
         * ================================================================ */}
        <div className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB]">
                <Calculator className="h-3.5 w-3.5" strokeWidth={2} />
              </span>
              <div>
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Yang Harus Dilakukan Terhadap Data (Target &amp; Gap Kuantitatif)
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Dihitung real-time 100% dari angka live &amp; otomatis berubah saat target diedit
                </p>
              </div>
            </div>
            <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
              {quantDoneCount}/{quantitativeActions.length} Selesai
            </span>
          </div>

          <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
            {quantitativeActions.map((item, idx) => {
              const isDone = Boolean(completedMap[item.id]);
              const prioStyle =
                QUANT_PRIORITY_STYLES[item.priority] ?? QUANT_PRIORITY_STYLES.Pantau;
              const PrioIcon = prioStyle.icon;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-start sm:justify-between transition-colors ${
                    isDone ? 'bg-[#F8FAFC]/90' : 'bg-white hover:bg-[#F8FAFC]/60'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-[#2563EB] tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${prioStyle.badge}`}
                        >
                          <PrioIcon className="h-3 w-3 shrink-0" strokeWidth={2} />
                          <span>{item.priority}</span>
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            isDone ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>
                      <p
                        className={`text-xs leading-relaxed tabular-nums ${
                          isDone ? 'text-[#94A3B8] line-through' : 'text-[#334155]'
                        }`}
                      >
                        {item.segments.map((seg, segIdx) =>
                          seg.bold ? (
                            <strong
                              key={segIdx}
                              className={
                                isDone
                                  ? 'font-semibold text-[#64748B]'
                                  : 'font-semibold text-[#0F172A]'
                              }
                            >
                              {seg.text}
                            </strong>
                          ) : (
                            <React.Fragment key={segIdx}>{seg.text}</React.Fragment>
                          )
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 pl-7 sm:pl-0 sm:pt-0.5">
                    <label
                      htmlFor={`ai-done-${item.id}`}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors select-none whitespace-nowrap ${
                        isDone
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                      }`}
                    >
                      <input
                        id={`ai-done-${item.id}`}
                        type="checkbox"
                        checked={isDone}
                        onChange={() => onToggleDone(item.id)}
                        className="h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#059669]"
                      />
                      <span>Selesai</span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Panel>

      {/* ================================================================
       * SUB-SECTION 2 (BAWAH, TERPISAH): Saran & Rekomendasi Taktis AI
       * ================================================================ */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-[#2563EB]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2} />
            </span>
            <div>
              <h3 className="text-xs font-semibold text-[#0F172A]">
                Saran &amp; Rekomendasi Taktis AI
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Taktik eksekusi konten, funnel, komunitas &amp; wilayah berdasarkan pembacaan data
                terkini
              </p>
            </div>
          </div>
          <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
            {tacticalDoneCount}/{findings.length} Selesai
          </span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {findings.map((item) => {
            const isDone = Boolean(completedMap[item.id]);
            const prioStyle =
              TACTICAL_PRIORITY_STYLES[item.priority] ?? TACTICAL_PRIORITY_STYLES.Tinggi;
            const PrioIcon = prioStyle.icon;

            return (
              <div
                key={item.id}
                className={`px-5 py-4 transition-colors ${
                  isDone ? 'bg-[#F8FAFC]/80' : 'bg-white hover:bg-[#F8FAFC]/50'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${prioStyle.badge}`}
                      >
                        <PrioIcon className="h-3 w-3 shrink-0" strokeWidth={2} />
                        <span>{item.priority}</span>
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${
                          CATEGORY_STYLES[item.category] ??
                          'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                        }`}
                      >
                        {item.category}
                      </span>
                      {isDone && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                          <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                          <span>Sudah Dikerjakan</span>
                        </span>
                      )}
                    </div>

                    <p
                      className={`text-sm font-semibold leading-snug tabular-nums ${
                        isDone ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                      }`}
                    >
                      {item.finding}
                    </p>

                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/70 px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                        Langkah Taktis
                      </p>
                      <ul className="mt-1.5 space-y-1">
                        {item.actionItems.map((step, stepIdx) => (
                          <li
                            key={stepIdx}
                            className={`flex items-start gap-2 text-xs leading-relaxed ${
                              isDone ? 'text-[#94A3B8]' : 'text-[#334155]'
                            }`}
                          >
                            <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums shrink-0">
                              {stepIdx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="shrink-0 sm:pt-0.5">
                    <label
                      htmlFor={`ai-done-${item.id}`}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors select-none whitespace-nowrap ${
                        isDone
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                      }`}
                    >
                      <input
                        id={`ai-done-${item.id}`}
                        type="checkbox"
                        checked={isDone}
                        onChange={() => onToggleDone(item.id)}
                        className="h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#059669]"
                      />
                      <span>Selesai</span>
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </section>
  );
}
