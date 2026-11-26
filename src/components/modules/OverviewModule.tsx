import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Gauge,
  Layers,
  Pencil,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import type {
  AiPriorityFinding,
  DashboardPayload,
  ModuleId,
  QuantitativeDataAction,
} from '../../types/dashboard';
import {
  computeGrandLaunchMetrics,
  computeHDayMetrics,
  computePostLaunchSummary,
  computePreLaunchScenarios,
} from '../../utils/analytics';
import {
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatRupiah,
} from '../../utils/formatters';
import { formatShortEventDate } from '../../utils/localEdits';
import { AiInsightsPanel } from '../ui/AiInsightsPanel';
import { Panel, ProgressBar, SectionHeader, StatusBadge } from '../ui/Primitives';

interface OverviewModuleProps {
  data: DashboardPayload;
  editMode: boolean;
  onNavigate: (module: ModuleId) => void;
  onOpenEditConfig: () => void;
  quantitativeActions: QuantitativeDataAction[];
  aiFindings: AiPriorityFinding[];
  aiSource: 'gemini' | 'rule-based';
  isAnalyzingAi: boolean;
  aiLastAnalyzedNote: string | null;
  completedAiMap: Record<string, boolean>;
  onToggleAiDone: (id: string) => void;
  onReanalyzeAi: () => void;
}

export function OverviewModule({
  data,
  editMode,
  onNavigate,
  onOpenEditConfig,
  quantitativeActions,
  aiFindings,
  aiSource,
  isAnalyzingAi,
  aiLastAnalyzedNote,
  completedAiMap,
  onToggleAiDone,
  onReanalyzeAi,
}: OverviewModuleProps) {
  const { preLaunch, postLaunch, participantInsights } = data;
  const preLaunchDateLabel = formatShortEventDate(preLaunch.preLaunchEventIso, '11 Des 2026');
  const grandLaunchDateLabel = formatShortEventDate(preLaunch.grandLaunchEventIso, '27 Des 2026');
  const scenarios = computePreLaunchScenarios(preLaunch);
  const hDay = computeHDayMetrics(preLaunch.hDayEvaluation);
  const grandLaunch = computeGrandLaunchMetrics(
    preLaunch.grandLaunchEvaluation,
    hDay.totalPreLaunchBuyers
  );
  const postSummary = computePostLaunchSummary(postLaunch);

  const regProgressPct =
    preLaunch.targets.registrants > 0
      ? (preLaunch.actuals.registrants / preLaunch.targets.registrants) * 100
      : 0;
  const viewsProgressPct =
    preLaunch.targets.viewsCta > 0
      ? (preLaunch.actuals.viewsCta / preLaunch.targets.viewsCta) * 100
      : 0;

  const actualTrendData = participantInsights.dailyTrend.filter((d) => !d.isFuture);

  const contentCompareData = [
    {
      metric: 'Views (rb)',
      ctaPreLaunch: Number((preLaunch.actuals.viewsCta / 1000).toFixed(1)),
      allTime: Number((preLaunch.actuals.allTimeViews / 1000).toFixed(1)),
      rawCta: preLaunch.actuals.viewsCta,
      rawAll: preLaunch.actuals.allTimeViews,
    },
    {
      metric: 'Reach (rb)',
      ctaPreLaunch: Number((preLaunch.actuals.reachCta / 1000).toFixed(1)),
      allTime: Number((preLaunch.actuals.allTimeReach / 1000).toFixed(1)),
      rawCta: preLaunch.actuals.reachCta,
      rawAll: preLaunch.actuals.allTimeReach,
    },
  ];

  const diagnosisTone = preLaunch.pacingAndDiagnosis.diagnosisTone;
  const diagnosisBannerBg =
    diagnosisTone === 'success'
      ? 'border-[#A7F3D0] bg-[#ECFDF5]/60'
      : diagnosisTone === 'warning'
        ? 'border-[#FDE68A] bg-[#FFFBEB]/70'
        : 'border-[#FECACA] bg-[#FEF2F2]/60';
  const diagnosisIconColor =
    diagnosisTone === 'success'
      ? 'text-[#059669]'
      : diagnosisTone === 'warning'
        ? 'text-[#D97706]'
        : 'text-[#DC2626]';

  return (
    <div className="space-y-6">
      {/* Inline Mode Edit Action Strip */}
      {editMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs text-[#1E3A8A]">
          <div className="flex items-center gap-2">
            <Pencil className="h-3.5 w-3.5 text-[#2563EB] shrink-0" strokeWidth={2} />
            <span>
              <strong className="font-semibold">Mode Edit Aktif</strong> — Ubah target kampanye,
              tanggal launching, atau harga pre-sale untuk menghitung ulang seluruh proyeksi secara
              real-time.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenEditConfig}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Edit Target & Parameter</span>
          </button>
        </div>
      )}

      {/* Row 1: 5 Core KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {/* KPI 1: Pendaftar Pre-Launch */}
        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs font-medium text-[#64748B]">Pendaftar Pre-Launch</p>
              {editMode && (
                <button
                  type="button"
                  onClick={onOpenEditConfig}
                  aria-label="Edit Target Pendaftar Pre-Launch"
                  className="rounded p-1 text-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  <Pencil className="h-3 w-3" strokeWidth={2} />
                </button>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatNumber(preLaunch.actuals.registrants)}
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">
                / {formatNumber(preLaunch.targets.registrants)}
              </span>
            </div>
          </div>
          <div className="mt-3 space-y-1.5">
            <ProgressBar
              valuePct={regProgressPct}
              tone={regProgressPct >= 75 ? 'success' : regProgressPct >= 35 ? 'warning' : 'primary'}
            />
            <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>Capaian {formatPercent(regProgressPct, 1)}</span>
              <span>Sisa {formatNumber(scenarios.remainingRegistrants)}</span>
            </div>
          </div>
        </Panel>

        {/* KPI 2: Views IG CTA Pre-Launch */}
        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Views IG CTA Pre-Launch</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatNumber(preLaunch.actuals.viewsCta)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
              Target {formatNumber(preLaunch.targets.viewsCta)} · {preLaunch.actuals.ctaContents} konten
            </p>
          </div>
          <div className="mt-3 space-y-1.5">
            <ProgressBar valuePct={viewsProgressPct} tone="primary" />
            <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>Capaian {formatPercent(viewsProgressPct, 1)}</span>
              <span>Avg {formatCompactNumber(scenarios.avgViewsPerContent)}/post</span>
            </div>
          </div>
        </Panel>

        {/* KPI 3: RTR Aktual vs Target */}
        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#64748B]">RTR Aktual vs Target</p>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatPercent(scenarios.actualRtrPct, 3)}
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">
                vs {formatPercent(preLaunch.targets.rtrPct, 2)}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <StatusBadge tone={scenarios.rtrTone}>{scenarios.rtrLabel}</StatusBadge>
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {scenarios.rtrDiffPct >= 0 ? '+' : ''}
              {formatPercent(scenarios.rtrDiffPct, 3)}
            </span>
          </div>
        </Panel>

        {/* KPI 4: Target 500 Pembeli Pertama */}
        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Target 500 Pembeli Pertama</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatNumber(grandLaunch.combinedTotalBuyers)}
              </span>
              <span className="text-xs text-[#64748B] tabular-nums">
                / {formatNumber(preLaunch.grandLaunchEvaluation.targetFirstBuyers)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
              Pre-Launch {formatNumber(grandLaunch.preLaunchBuyersContribution)} · GL{' '}
              {formatNumber(grandLaunch.newGrandLaunchBuyers)}
            </p>
          </div>
          <div className="mt-3 space-y-1.5">
            <ProgressBar
              valuePct={grandLaunch.progressTo500Pct}
              tone={grandLaunch.progressTo500Pct >= 100 ? 'success' : 'primary'}
            />
            <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>Progres {formatPercent(grandLaunch.progressTo500Pct, 1)}</span>
              <span>{grandLaunchDateLabel}</span>
            </div>
          </div>
        </Panel>

        {/* KPI 5: Akumulasi Net Revenue & BEP */}
        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Net Revenue & Status BEP</p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-xl font-bold tracking-tight text-[#0F172A] tabular-nums">
                {formatRupiah(postSummary.totalNetRevenueRp)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
              Plafon BEP {formatRupiah(postLaunch.bepCapitalTargetRp)}
            </p>
          </div>
          <div className="mt-3 space-y-1.5">
            <ProgressBar
              valuePct={postSummary.bepProgressPct}
              tone={postSummary.isBepReached ? 'success' : 'primary'}
            />
            <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
              <span>
                {postSummary.isBepReached
                  ? 'BEP Tercapai'
                  : `${formatPercent(postSummary.bepProgressPct, 1)} menuju BEP`}
              </span>
              <span>{postSummary.releasedCount}/12 Ch</span>
            </div>
          </div>
        </Panel>
      </div>

      {/* Row 2: Automatic Funnel Diagnosis Banner */}
      <section className={`rounded-xl border p-5 ${diagnosisBannerBg}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            {diagnosisTone === 'success' ? (
              <CheckCircle2
                className={`mt-0.5 h-5 w-5 shrink-0 ${diagnosisIconColor}`}
                strokeWidth={2}
              />
            ) : (
              <AlertCircle
                className={`mt-0.5 h-5 w-5 shrink-0 ${diagnosisIconColor}`}
                strokeWidth={2}
              />
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#64748B]">
                  Diagnosa Funnel Otomatis
                </span>
                <span aria-hidden="true" className="text-xs text-[#94A3B8]">
                  ·
                </span>
                <span className="text-xs text-[#64748B]">Data per {data.meta.dataAsOf}</span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                {preLaunch.pacingAndDiagnosis.diagnosisHeadline}
              </p>
              <ul className="mt-3 space-y-1.5">
                {preLaunch.pacingAndDiagnosis.tacticalPoints.map((point, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-xs leading-relaxed text-[#334155]"
                  >
                    <span className="mt-0.5 font-mono text-[11px] font-semibold text-[#2563EB] tabular-nums">
                      0{index + 1}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('prelaunch')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <span>Bedah Funnel</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </section>

      {/* Row 3: Two Primary Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Chart: Daily & Cumulative Registrations */}
        <Panel>
          <SectionHeader
            title="Tren Registrasi Harian & Kumulatif"
            subtitle={
              actualTrendData.length >= 2
                ? `Pendaftar harian (batang) dan akumulasi (garis) periode ${actualTrendData[0].label}–${actualTrendData[actualTrendData.length - 1].label}`
                : 'Pendaftar harian (batang) dan akumulasi (garis)'
            }
            action={
              <button
                type="button"
                onClick={() => onNavigate('participants')}
                className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap"
              >
                Detail Peserta
              </button>
            }
          />
          <div className="p-5">
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={actualTrendData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="left"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="daily"
                    name="Pendaftar Harian"
                    fill="#93C5FD"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulative"
                    name="Kumulatif Aktual"
                    stroke="#2563EB"
                    strokeWidth={2.25}
                    dot={{ r: 3, fill: '#2563EB', strokeWidth: 0 }}
                    activeDot={{ r: 5 }}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Panel>

        {/* Right Chart: IG Content Performance Comparison (CTA Pre-Launch vs All-Time) */}
        <Panel>
          <SectionHeader
            title="Komparasi Konten IG: CTA Pre-Launch vs All-Time"
            subtitle="Perbandingan volume Views, Reach, dan rata-rata ERV % lintas 3 akun resmi"
            action={
              <button
                type="button"
                onClick={() => onNavigate('content')}
                className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap"
              >
                Insight Konten
              </button>
            }
          />
          <div className="p-5 space-y-4">
            <div className="h-[195px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={contentCompareData}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  barGap={8}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="metric"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}rb`}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [`${formatNumber(Number(value), 1)} rb`, '']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="ctaPreLaunch"
                    name={`CTA Pre-Launch (${preLaunch.actuals.ctaContents} post)`}
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="allTime"
                    name={`All-Time (${preLaunch.actuals.allTimeContents} post)`}
                    fill="#CBD5E1"
                    radius={[4, 4, 0, 0]}
                    barSize={32}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Clean Hairline Comparison Strip */}
            <div className="grid grid-cols-3 divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] pt-3">
              <div className="pr-3">
                <p className="text-[11px] text-[#64748B]">Views CTA / All-Time</p>
                <p className="mt-0.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.actuals.viewsCta)}{' '}
                  <span className="font-normal text-[#64748B]">
                    / {formatNumber(preLaunch.actuals.allTimeViews)}
                  </span>
                </p>
              </div>
              <div className="px-3">
                <p className="text-[11px] text-[#64748B]">Reach CTA / All-Time</p>
                <p className="mt-0.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.actuals.reachCta)}{' '}
                  <span className="font-normal text-[#64748B]">
                    / {formatNumber(preLaunch.actuals.allTimeReach)}
                  </span>
                </p>
              </div>
              <div className="pl-3">
                <p className="text-[11px] text-[#64748B]">Rata-rata ERV %</p>
                <p className="mt-0.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                  {formatPercent(preLaunch.actuals.ctaErvPct, 2)}{' '}
                  <span className="font-normal text-[#64748B]">
                    vs {formatPercent(preLaunch.actuals.allTimeErvPct, 2)}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* Row 4: Temuan AI & Rencana Aksi Prioritas */}
      <AiInsightsPanel
        quantitativeActions={quantitativeActions}
        findings={aiFindings}
        source={aiSource}
        isAnalyzing={isAnalyzingAi}
        lastAnalyzedNote={aiLastAnalyzedNote}
        completedMap={completedAiMap}
        onToggleDone={onToggleAiDone}
        onReanalyze={onReanalyzeAi}
      />

      {/* Row 5: Quick Pacing Summary */}
      <Panel>
        <SectionHeader
          title={`Ringkasan Pacing Cepat Menuju Pre-Launching (${preLaunchDateLabel})`}
          subtitle="Kecepatan pendaftaran aktual dibandingkan kebutuhan run-rate harian dan kuota produksi konten IG CTA"
          action={
            <button
              type="button"
              onClick={onOpenEditConfig}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
              <span>Edit Target & Parameter</span>
            </button>
          }
        />
        <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] md:grid-cols-4 md:divide-x md:divide-y-0">
          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <CalendarDays className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              <span>Sisa Hari Menuju {preLaunchDateLabel}</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
              {preLaunch.pacingAndDiagnosis.daysRemaining} Hari
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              Hari ke-{preLaunch.pacingAndDiagnosis.campaignElapsedDays} masa pendaftaran
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <Gauge className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              <span>Run-Rate Aktual vs Kebutuhan</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl font-bold text-[#DC2626]">
                {formatNumber(preLaunch.pacingAndDiagnosis.actualDailyRunRate, 1)}
              </span>
              <span className="text-xs text-[#64748B]">
                vs {formatNumber(preLaunch.pacingAndDiagnosis.requiredDailyRunRate, 1)} /hari
              </span>
            </div>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Perlu akselerasi{' '}
              {formatNumber(
                preLaunch.pacingAndDiagnosis.requiredDailyRunRate /
                  Math.max(0.1, preLaunch.pacingAndDiagnosis.actualDailyRunRate),
                1
              )}
              x lipat dari laju saat ini
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <Target className="h-4 w-4 text-[#2563EB]" strokeWidth={1.75} />
              <span>Sisa Konten (Skenario A: RTR {formatPercent(preLaunch.targets.rtrPct, 2)})</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#0F172A] tabular-nums">
              +{formatNumber(scenarios.scenarioA.remainingContents)} Konten
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Sisa {formatNumber(scenarios.scenarioA.remainingViews)} views (avg{' '}
              {formatNumber(Math.round(scenarios.avgViewsPerContent))}/post)
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
              <Layers className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
              <span>Sisa Konten (Skenario B: RTR Aktual)</span>
            </div>
            <p className="mt-2 text-2xl font-bold text-[#D97706] tabular-nums">
              +{formatNumber(scenarios.scenarioB.remainingContents)} Konten
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              Sisa {formatCompactNumber(scenarios.scenarioB.remainingViews)} views jika RTR tetap{' '}
              {formatPercent(scenarios.actualRtrPct, 3)}
            </p>
          </div>
        </div>
      </Panel>
    </div>
  );
}
