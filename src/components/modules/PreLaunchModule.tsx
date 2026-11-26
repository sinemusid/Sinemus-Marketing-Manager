import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Edit3, Plus, Share2, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { DashboardPayload } from '../../types/dashboard';
import {
  computeGrandLaunchMetrics,
  computeHDayMetrics,
  computePreLaunchScenarios,
  computeWeeklyTracker,
} from '../../utils/analytics';
import {
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from '../../utils/formatters';
import {
  ModalDialog,
  Panel,
  ProgressBar,
  SectionHeader,
  StatusBadge,
} from '../ui/Primitives';

interface PreLaunchModuleProps {
  data: DashboardPayload;
  editMode: boolean;
  onRequireEditAccess: (onAllowed: () => void) => void;
  onOpenEditConfig: () => void;
  onOpenEditWeekly: (weekCode?: string) => void;
  onSubmitHDay: (payload: {
    liveAttendeesActual: number;
    liveBuyersActual: number;
    followUpBuyersActual: number;
  }) => Promise<void>;
  onSubmitGrandLaunch: (payload: {
    extraPdfDistribution: number;
    totalPdfLinkClicks: number;
    buyersFromViralPdf: number;
    buyersFromIgDigital: number;
    buyersFromOfflineO2O: number;
  }) => Promise<void>;
}

export function PreLaunchModule({
  data,
  editMode,
  onRequireEditAccess,
  onOpenEditConfig,
  onOpenEditWeekly,
  onSubmitHDay,
  onSubmitGrandLaunch,
}: PreLaunchModuleProps) {
  const { preLaunch } = data;
  const scenarios = computePreLaunchScenarios(preLaunch);
  const weekly = computeWeeklyTracker(preLaunch.weeklyTracker);
  const hDay = computeHDayMetrics(preLaunch.hDayEvaluation);
  const grandLaunch = computeGrandLaunchMetrics(
    preLaunch.grandLaunchEvaluation,
    hDay.totalPreLaunchBuyers
  );

  // Modal states
  const [hDayModalOpen, setHDayModalOpen] = useState(false);
  const [glModalOpen, setGlModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [hDayForm, setHDayForm] = useState({
    liveAttendeesActual: String(preLaunch.hDayEvaluation.liveAttendeesActual),
    liveBuyersActual: String(preLaunch.hDayEvaluation.liveBuyersActual),
    followUpBuyersActual: String(preLaunch.hDayEvaluation.followUpBuyersActual),
  });

  const [glForm, setGlForm] = useState({
    extraPdfDistribution: String(preLaunch.grandLaunchEvaluation.extraPdfDistribution),
    totalPdfLinkClicks: String(preLaunch.grandLaunchEvaluation.totalPdfLinkClicks),
    buyersFromViralPdf: String(preLaunch.grandLaunchEvaluation.buyersFromViralPdf),
    buyersFromIgDigital: String(preLaunch.grandLaunchEvaluation.buyersFromIgDigital),
    buyersFromOfflineO2O: String(preLaunch.grandLaunchEvaluation.buyersFromOfflineO2O),
  });

  const openHDayModal = () => {
    onRequireEditAccess(() => {
      setHDayForm({
        liveAttendeesActual: String(preLaunch.hDayEvaluation.liveAttendeesActual),
        liveBuyersActual: String(preLaunch.hDayEvaluation.liveBuyersActual),
        followUpBuyersActual: String(preLaunch.hDayEvaluation.followUpBuyersActual),
      });
      setHDayModalOpen(true);
    });
  };

  const openGlModal = () => {
    onRequireEditAccess(() => {
      setGlForm({
        extraPdfDistribution: String(preLaunch.grandLaunchEvaluation.extraPdfDistribution),
        totalPdfLinkClicks: String(preLaunch.grandLaunchEvaluation.totalPdfLinkClicks),
        buyersFromViralPdf: String(preLaunch.grandLaunchEvaluation.buyersFromViralPdf),
        buyersFromIgDigital: String(preLaunch.grandLaunchEvaluation.buyersFromIgDigital),
        buyersFromOfflineO2O: String(preLaunch.grandLaunchEvaluation.buyersFromOfflineO2O),
      });
      setGlModalOpen(true);
    });
  };

  const handleHDaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmitHDay({
        liveAttendeesActual: Math.max(0, Number(hDayForm.liveAttendeesActual) || 0),
        liveBuyersActual: Math.max(0, Number(hDayForm.liveBuyersActual) || 0),
        followUpBuyersActual: Math.max(0, Number(hDayForm.followUpBuyersActual) || 0),
      });
      setHDayModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmitGrandLaunch({
        extraPdfDistribution: Math.max(0, Number(glForm.extraPdfDistribution) || 0),
        totalPdfLinkClicks: Math.max(0, Number(glForm.totalPdfLinkClicks) || 0),
        buyersFromViralPdf: Math.max(0, Number(glForm.buyersFromViralPdf) || 0),
        buyersFromIgDigital: Math.max(0, Number(glForm.buyersFromIgDigital) || 0),
        buyersFromOfflineO2O: Math.max(0, Number(glForm.buyersFromOfflineO2O) || 0),
      });
      setGlModalOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const funnelStages = [
    {
      step: '01',
      label: 'Target Views IG CTA',
      targetValue: formatNumber(preLaunch.targets.viewsCta),
      actualValue: formatNumber(preLaunch.actuals.viewsCta),
      connector: `RTR ${formatPercent(preLaunch.targets.rtrPct, 2)}`,
      pct: (preLaunch.actuals.viewsCta / preLaunch.targets.viewsCta) * 100,
    },
    {
      step: '02',
      label: 'Target Pendaftar',
      targetValue: formatNumber(preLaunch.targets.registrants),
      actualValue: formatNumber(preLaunch.actuals.registrants),
      connector: `Show-Up ${formatPercent(preLaunch.targets.showUpPct, 0)}`,
      pct: (preLaunch.actuals.registrants / preLaunch.targets.registrants) * 100,
    },
    {
      step: '03',
      label: 'Hadir Live (11 Des)',
      targetValue: formatNumber(preLaunch.targets.liveAttendees),
      actualValue: formatNumber(preLaunch.hDayEvaluation.liveAttendeesActual),
      connector: `Blended ${formatPercent(preLaunch.targets.blendedConvPct, 1)}`,
      pct: (preLaunch.hDayEvaluation.liveAttendeesActual / preLaunch.targets.liveAttendees) * 100,
    },
    {
      step: '04',
      label: 'Pembeli Pre-Launch',
      targetValue: formatNumber(preLaunch.targets.preLaunchBuyers),
      actualValue: formatNumber(hDay.totalPreLaunchBuyers),
      connector: null,
      pct: (hDay.totalPreLaunchBuyers / preLaunch.targets.preLaunchBuyers) * 100,
    },
  ];

  const weeklyChartData = weekly.rows.map((r) => ({
    week: r.weekCode,
    rtrActual: Number(r.rtrActualPct.toFixed(3)),
    targetRtr: r.targetRtrPct,
    tone: r.diagnosisTone,
  }));

  return (
    <div className="space-y-6">
      {/* Sub-bagian A: Reverse Funnel & Pacing Harian */}
      <Panel>
        <SectionHeader
          title="A. Reverse Funnel & Pacing Harian Pre-Launch"
          subtitle={`Alur target konversi dari Views IG CTA hingga ${formatNumber(preLaunch.targets.preLaunchBuyers)} pembeli Pre-Launch dan perbandingan skenario RTR`}
          action={
            <button
              type="button"
              onClick={onOpenEditConfig}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
              <span>Edit Target & Parameter</span>
            </button>
          }
        />
        <div className="p-5 space-y-6">
          {/* Funnel Visual */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
            {funnelStages.map((stage, idx) => (
              <div key={stage.step} className="relative flex items-stretch gap-2">
                <div className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
                    <span>Tahap {stage.step}</span>
                    {stage.connector && (
                      <span className="font-mono text-[#2563EB]">{stage.connector}</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#0F172A]">{stage.label}</p>
                  <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="text-xl font-bold text-[#0F172A]">{stage.actualValue}</span>
                    <span className="text-xs text-[#64748B]">Target {stage.targetValue}</span>
                  </div>
                  <div className="mt-2.5">
                    <ProgressBar
                      valuePct={stage.pct}
                      tone={stage.pct >= 100 ? 'success' : 'primary'}
                    />
                  </div>
                </div>
                {idx < funnelStages.length - 1 && (
                  <div className="hidden lg:flex items-center text-[#94A3B8]" aria-hidden="true">
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Scenario A vs Scenario B Comparison */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Skenario A — Acuan Target RTR ({formatPercent(scenarios.scenarioA.rtrPct, 2)})
                </h3>
                <StatusBadge tone="success" showIcon={false}>
                  Ideal
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Asumsi perbaikan CTA sehingga setiap 1.000 views menghasilkan 1 pendaftar.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#E2E8F0] pt-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#64748B]">Total Konten</p>
                  <p className="mt-0.5 text-base font-bold text-[#0F172A]">
                    {formatNumber(scenarios.scenarioA.totalContentsNeeded)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Sisa Konten</p>
                  <p className="mt-0.5 text-base font-bold text-[#2563EB]">
                    +{formatNumber(scenarios.scenarioA.remainingContents)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Sisa Views</p>
                  <p className="mt-0.5 text-base font-bold text-[#0F172A]">
                    {formatCompactNumber(scenarios.scenarioA.remainingViews)}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F172A]">
                  Skenario B — Realita Lapangan RTR ({formatPercent(scenarios.scenarioB.rtrPct, 3)})
                </h3>
                <StatusBadge tone={scenarios.rtrTone} showIcon={false}>
                  Realita Aktual
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Beban volume jika tingkat konversi Views → Daftar tidak diperbaiki hingga 11 Des.
              </p>
              <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#E2E8F0] pt-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#64748B]">Total Konten</p>
                  <p className="mt-0.5 text-base font-bold text-[#0F172A]">
                    {formatNumber(scenarios.scenarioB.totalContentsNeeded)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Sisa Konten</p>
                  <p className="mt-0.5 text-base font-bold text-[#DC2626]">
                    +{formatNumber(scenarios.scenarioB.remainingContents)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#64748B]">Sisa Views</p>
                  <p className="mt-0.5 text-base font-bold text-[#0F172A]">
                    {formatCompactNumber(scenarios.scenarioB.remainingViews)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 3 Contribution Scenarios Table */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-[#0F172A]">
              3 Skenario Kontribusi Pre-Launch Terhadap Target 500 Pembeli Pertama
            </h3>
            <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Skenario</th>
                    <th className="px-4 py-2.5 font-medium text-right">Target Pembeli</th>
                    <th className="px-4 py-2.5 font-medium text-right">Kebutuhan Pendaftar</th>
                    <th className="px-4 py-2.5 font-medium text-right">Views (RTR 0,10%)</th>
                    <th className="px-4 py-2.5 font-medium text-right">Est. Konten</th>
                    <th className="px-4 py-2.5 font-medium text-right">Porsi Target 500</th>
                    <th className="px-4 py-2.5 font-medium">Catatan Strategis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {preLaunch.contributionScenarios.map((sc) => (
                    <tr key={sc.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                        {sc.name}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#2563EB] tabular-nums">
                        {formatNumber(sc.targetBuyers)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(sc.requiredRegistrants)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(sc.requiredViewsAtTargetRtr)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(sc.estimatedContentsNeeded)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F172A]">
                        {formatPercent(sc.contributionTo500Pct, 0)}
                      </td>
                      <td className="px-4 py-3 text-[#64748B] max-w-xs">{sc.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Panel>

      {/* Sub-bagian B: Tracker Rekap Mingguan (M0–M5) */}
      <Panel>
        <SectionHeader
          title="B. Tracker Rekap Mingguan (M0–M5)"
          subtitle={`Monitoring kinerja konten IG CTA, pendaftar baru, dan pencapaian RTR mingguan terhadap garis acuan ${formatPercent(preLaunch.targets.rtrPct, 2)}`}
          action={
            <button
              type="button"
              onClick={() => onOpenEditWeekly()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>+ Input / Edit Data</span>
            </button>
          }
        />
        <div className="p-5 space-y-5">
          {/* Bar Chart: RTR Aktual vs Target 0.10% */}
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyChartData}
                margin={{ top: 14, right: 20, left: -8, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="week"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 0.14]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Number(v).toFixed(2)}%`}
                />
                <Tooltip
                  formatter={(v: unknown) => [`${formatNumber(Number(v), 3)}%`, 'RTR Aktual']}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <ReferenceLine
                  y={0.1}
                  stroke="#059669"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{
                    value: 'Target RTR 0,10%',
                    position: 'insideTopRight',
                    fill: '#059669',
                    fontSize: 11,
                  }}
                />
                <Bar
                  dataKey="rtrActual"
                  name="RTR Aktual %"
                  radius={[4, 4, 0, 0]}
                  barSize={36}
                  isAnimationActive={false}
                >
                  {weeklyChartData.map((entry) => (
                    <Cell
                      key={entry.week}
                      fill={
                        entry.tone === 'success'
                          ? '#059669'
                          : entry.tone === 'warning'
                            ? '#D97706'
                            : entry.tone === 'danger'
                              ? '#2563EB'
                              : '#CBD5E1'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Weekly Table */}
          <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Minggu</th>
                  <th className="px-3 py-2.5 font-medium">Periode</th>
                  <th className="px-3 py-2.5 font-medium text-right">Konten CTA</th>
                  <th className="px-3 py-2.5 font-medium text-right">Views CTA</th>
                  <th className="px-3 py-2.5 font-medium text-right">Reach CTA</th>
                  <th className="px-3 py-2.5 font-medium text-right">Profile Visit</th>
                  <th className="px-3 py-2.5 font-medium text-right">Pendaftar</th>
                  <th className="px-3 py-2.5 font-medium text-right">RTR Aktual</th>
                  <th className="px-3 py-2.5 font-medium text-right">Target RTR</th>
                  <th className="px-3 py-2.5 font-medium text-right">Selisih RTR</th>
                  <th className="px-3 py-2.5 font-medium">Diagnosa Otomatis</th>
                  <th className="px-3 py-2.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {weekly.rows.map((row) => (
                  <tr key={row.weekCode} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5 font-semibold text-[#0F172A] whitespace-nowrap">
                      {row.weekCode}
                    </td>
                    <td className="px-3 py-2.5 text-[#475569] whitespace-nowrap">{row.period}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                      {formatNumber(row.ctaContents)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                      {formatNumber(row.viewsCta)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                      {formatNumber(row.reachCta)}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                      {formatNumber(row.profileVisits)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#0F172A]">
                      {formatNumber(row.newRegistrants)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#0F172A]">
                      {row.viewsCta > 0 ? formatPercent(row.rtrActualPct, 3) : '—'}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#64748B]">
                      {formatPercent(row.targetRtrPct, 2)}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-medium tabular-nums ${
                        row.viewsCta === 0
                          ? 'text-[#64748B]'
                          : row.rtrDiffPct >= 0
                            ? 'text-[#059669]'
                            : 'text-[#DC2626]'
                      }`}
                    >
                      {row.viewsCta > 0 ? formatSignedPercent(row.rtrDiffPct, 3) : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge tone={row.diagnosisTone}>{row.diagnosisLabel}</StatusBadge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenEditWeekly(row.weekCode)}
                        aria-label={`Edit data ${row.weekCode}`}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                          editMode
                            ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                            : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A]'
                        }`}
                      >
                        <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {/* Blended Total Row */}
                <tr className="bg-[#F8FAFC] font-semibold">
                  <td className="px-3 py-3 text-[#0F172A]" colSpan={2}>
                    {weekly.total.label} ({weekly.total.period})
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                    {formatNumber(weekly.total.ctaContents)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                    {formatNumber(weekly.total.viewsCta)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                    {formatNumber(weekly.total.reachCta)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                    {formatNumber(weekly.total.profileVisits)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#2563EB]">
                    {formatNumber(weekly.total.newRegistrants)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                    {formatPercent(weekly.total.rtrActualPct, 3)}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums text-[#64748B]">
                    {formatPercent(weekly.total.targetRtrPct, 2)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right tabular-nums ${
                      weekly.total.rtrDiffPct >= 0 ? 'text-[#059669]' : 'text-[#DC2626]'
                    }`}
                  >
                    {formatSignedPercent(weekly.total.rtrDiffPct, 3)}
                  </td>
                  <td className="px-3 py-3" colSpan={2}>
                    <StatusBadge tone={weekly.total.diagnosisTone}>
                      {weekly.total.diagnosisLabel}
                    </StatusBadge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Panel>

      {/* Sub-bagian C & D: 2-column Grid for H-Day & Grand Launch Evaluation */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Sub-bagian C: Evaluasi Hari-H Pre-Launching */}
        <Panel>
          <SectionHeader
            title="C. Evaluasi Hari-H Pre-Launching (11 Des 2026) & Follow-Up"
            subtitle="Kinerja kehadiran sesi Live, konversi pembelian langsung, dan follow-up H+1 s.d. H+7"
            action={
              <button
                type="button"
                onClick={openHDayModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Update Data Hari-H</span>
              </button>
            }
          />
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">Status Evaluasi Pre-Launch</p>
                <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                  {hDay.evaluationStatus}
                </p>
              </div>
              <StatusBadge tone={hDay.evaluationTone}>
                Blended {formatPercent(hDay.blendedConvPct, 1)} /{' '}
                {formatPercent(preLaunch.hDayEvaluation.targetBlendedConvPct, 1)}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Total Pendaftar s.d. 11 Des</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.hDayEvaluation.totalRegistrantsCutoff)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  Target {formatNumber(preLaunch.targets.registrants)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Hadir Live (Show-Up)</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.hDayEvaluation.liveAttendeesActual)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatPercent(hDay.showUpRatePct, 1)} vs target{' '}
                  {formatPercent(preLaunch.hDayEvaluation.targetShowUpRatePct, 0)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Pembeli Live</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.hDayEvaluation.liveBuyersActual)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatPercent(hDay.liveBuyRatePct, 1)} vs target{' '}
                  {formatPercent(preLaunch.hDayEvaluation.targetLiveBuyRatePct, 0)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Pembeli Follow-Up H+1..H+7</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(preLaunch.hDayEvaluation.followUpBuyersActual)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  No-Show {formatPercent(hDay.noShowBuyRatePct, 1)} vs{' '}
                  {formatPercent(preLaunch.hDayEvaluation.targetNoShowBuyRatePct, 0)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Total Pembeli Pre-Launch</p>
                <p className="mt-1 text-lg font-bold text-[#2563EB] tabular-nums">
                  {formatNumber(hDay.totalPreLaunchBuyers)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  Target {formatNumber(preLaunch.targets.preLaunchBuyers)}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Blended Conversion Aktual</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatPercent(hDay.blendedConvPct, 1)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  Acuan {formatPercent(preLaunch.hDayEvaluation.targetBlendedConvPct, 1)}
                </p>
              </div>
            </div>
          </div>
        </Panel>

        {/* Sub-bagian D: Evaluasi Grand Launching & Dampak Viral PDF Ch 1 */}
        <Panel>
          <SectionHeader
            title="D. Evaluasi Grand Launching (27 Des 2026) & Viral PDF Ch. 1"
            subtitle="Akumulasi 500 pembeli pertama dari ekosistem Pre-Launch, Viral PDF, Digital IG, dan Luring BCH/O2O"
            action={
              <button
                type="button"
                onClick={openGlModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Update Data Grand Launch</span>
              </button>
            }
          />
          <div className="p-5 space-y-4">
            {/* Progress toward 500 */}
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#0F172A]">
                  Progres Target 500 Pembeli Pertama
                </span>
                <span className="font-semibold text-[#2563EB] tabular-nums">
                  {formatNumber(grandLaunch.combinedTotalBuyers)} /{' '}
                  {formatNumber(preLaunch.grandLaunchEvaluation.targetFirstBuyers)} (
                  {formatPercent(grandLaunch.progressTo500Pct, 1)})
                </span>
              </div>
              <ProgressBar
                valuePct={grandLaunch.progressTo500Pct}
                tone={grandLaunch.progressTo500Pct >= 100 ? 'success' : 'primary'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Kontribusi Pre-Launch</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(grandLaunch.preLaunchBuyersContribution)}
                </p>
                <p className="text-[11px] text-[#64748B]">Pembeli awal</p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Pembeli Baru Grand Launch</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(grandLaunch.newGrandLaunchBuyers)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  PDF {preLaunch.grandLaunchEvaluation.buyersFromViralPdf} · IG{' '}
                  {preLaunch.grandLaunchEvaluation.buyersFromIgDigital} · O2O{' '}
                  {preLaunch.grandLaunchEvaluation.buyersFromOfflineO2O}
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Total Pembeli Gabungan</p>
                <p className="mt-1 text-lg font-bold text-[#2563EB] tabular-nums">
                  {formatNumber(grandLaunch.combinedTotalBuyers)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatPercent(grandLaunch.progressTo500Pct, 1)} dari target
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                  <Share2 className="h-3 w-3 text-[#2563EB]" />
                  <span>Viral Multiplier PDF Ch. 1</span>
                </div>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatNumber(grandLaunch.viralMultiplierPdfCh1, 2)}x
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  Distribusi {formatNumber(grandLaunch.totalPdfDistributed)} PDF
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-[11px] text-[#64748B]">Konversi Klik PDF → Beli</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatPercent(grandLaunch.pdfClickToBuyerPct, 1)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatNumber(preLaunch.grandLaunchEvaluation.totalPdfLinkClicks)} klik tautan
                </p>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-3">
                <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                  <Sparkles className="h-3 w-3 text-[#059669]" />
                  <span>Kontribusi Ekosistem</span>
                </div>
                <p className="mt-1 text-lg font-bold text-[#059669] tabular-nums">
                  {formatPercent(grandLaunch.ecosystemContributionTo500Pct, 1)}
                </p>
                <p className="text-[11px] text-[#64748B] tabular-nums">
                  {formatNumber(grandLaunch.ecosystemContributionBuyers)} dari target 500
                </p>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      {/* Modal: Update Data Hari-H Pre-Launch */}
      <ModalDialog
        open={hDayModalOpen}
        onClose={() => setHDayModalOpen(false)}
        title="Update Data Hari-H Pre-Launching (11 Des 2026)"
        description="Kirim pembaruan angka aktual kehadiran & closing ke Spreadsheet (action: updatePreLaunchActuals)."
      >
        <form onSubmit={handleHDaySubmit} className="space-y-4">
          <div>
            <label
              htmlFor="hday-attendees"
              className="block text-xs font-medium text-[#0F172A]"
            >
              Jumlah Hadir Live Aktual (liveAttendeesActual)
            </label>
            <input
              id="hday-attendees"
              type="number"
              min={0}
              required
              value={hDayForm.liveAttendeesActual}
              onChange={(e) =>
                setHDayForm((prev) => ({ ...prev, liveAttendeesActual: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          <div>
            <label
              htmlFor="hday-live-buyers"
              className="block text-xs font-medium text-[#0F172A]"
            >
              Jumlah Pembeli Saat Live (liveBuyersActual)
            </label>
            <input
              id="hday-live-buyers"
              type="number"
              min={0}
              required
              value={hDayForm.liveBuyersActual}
              onChange={(e) =>
                setHDayForm((prev) => ({ ...prev, liveBuyersActual: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          <div>
            <label
              htmlFor="hday-followup-buyers"
              className="block text-xs font-medium text-[#0F172A]"
            >
              Pembeli Follow-Up H+1..H+7 (followUpBuyersActual)
            </label>
            <input
              id="hday-followup-buyers"
              type="number"
              min={0}
              required
              value={hDayForm.followUpBuyersActual}
              onChange={(e) =>
                setHDayForm((prev) => ({ ...prev, followUpBuyersActual: e.target.value }))
              }
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHDayModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Data Hari-H'}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Update Data Grand Launch */}
      <ModalDialog
        open={glModalOpen}
        onClose={() => setGlModalOpen(false)}
        title="Update Data Grand Launching (27 Des 2026)"
        description="Input realisasi distribusi PDF Chapter 1 dan pembeli per kanal (action: updateGrandLaunchActuals)."
      >
        <form onSubmit={handleGlSubmit} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="gl-extra-pdf" className="block text-xs font-medium text-[#0F172A]">
                Distribusi PDF Ekstra
              </label>
              <input
                id="gl-extra-pdf"
                type="number"
                min={0}
                required
                value={glForm.extraPdfDistribution}
                onChange={(e) =>
                  setGlForm((prev) => ({ ...prev, extraPdfDistribution: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="gl-pdf-clicks" className="block text-xs font-medium text-[#0F172A]">
                Total Klik Link di PDF
              </label>
              <input
                id="gl-pdf-clicks"
                type="number"
                min={0}
                required
                value={glForm.totalPdfLinkClicks}
                onChange={(e) =>
                  setGlForm((prev) => ({ ...prev, totalPdfLinkClicks: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <div>
              <label htmlFor="gl-viral-pdf" className="block text-xs font-medium text-[#0F172A]">
                Pembeli Viral PDF
              </label>
              <input
                id="gl-viral-pdf"
                type="number"
                min={0}
                required
                value={glForm.buyersFromViralPdf}
                onChange={(e) =>
                  setGlForm((prev) => ({ ...prev, buyersFromViralPdf: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="gl-ig" className="block text-xs font-medium text-[#0F172A]">
                Pembeli Digital IG
              </label>
              <input
                id="gl-ig"
                type="number"
                min={0}
                required
                value={glForm.buyersFromIgDigital}
                onChange={(e) =>
                  setGlForm((prev) => ({ ...prev, buyersFromIgDigital: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="gl-o2o" className="block text-xs font-medium text-[#0F172A]">
                Pembeli Luring BCH/O2O
              </label>
              <input
                id="gl-o2o"
                type="number"
                min={0}
                required
                value={glForm.buyersFromOfflineO2O}
                onChange={(e) =>
                  setGlForm((prev) => ({ ...prev, buyersFromOfflineO2O: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGlModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Data Grand Launch'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
