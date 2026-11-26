import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calculator, Download, Edit3, Plus, RotateCcw, Table2 } from 'lucide-react';
import type { ChapterRow, DashboardPayload, SimulatorParams } from '../../types/dashboard';
import {
  buildGrowthScenarios,
  computePostLaunchSummary,
  runTargetSimulator,
} from '../../utils/analytics';
import {
  downloadCsv,
  formatCompactNumber,
  formatNumber,
  formatPercent,
  formatRupiah,
} from '../../utils/formatters';
import {
  ModalDialog,
  Panel,
  ProgressBar,
  SectionHeader,
  StatusBadge,
} from '../ui/Primitives';

interface SalesModuleProps {
  data: DashboardPayload;
  editMode: boolean;
  onRequireEditAccess: (onAllowed: () => void) => void;
  onUpdateChapter: (chapter: ChapterRow) => Promise<void>;
}

export function SalesModule({
  data,
  editMode,
  onRequireEditAccess,
  onUpdateChapter,
}: SalesModuleProps) {
  const { postLaunch } = data;
  const summary = useMemo(() => computePostLaunchSummary(postLaunch), [postLaunch]);

  const [activeSubTab, setActiveSubTab] = useState<'tracker' | 'simulator'>('tracker');
  const [editingChapter, setEditingChapter] = useState<ChapterRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Local Interactive Simulator State
  const [simParams, setSimParams] = useState<SimulatorParams>(postLaunch.defaultSimulator);
  const simOutput = useMemo(
    () => runTargetSimulator(simParams, postLaunch.bepCapitalTargetRp),
    [simParams, postLaunch.bepCapitalTargetRp]
  );
  const growthScenarios = useMemo(
    () => buildGrowthScenarios(simParams, postLaunch.bepCapitalTargetRp),
    [simParams, postLaunch.bepCapitalTargetRp]
  );

  const [chapterForm, setChapterForm] = useState({
    promoViews: '0',
    webClicks: '0',
    newCh1Readers: '0',
    newBuyers: '0',
    retentionBuyers: '0',
    tierNewReleaseCount: '0',
    tierPreSaleCount: '0',
    tierRegulerCount: '0',
  });

  const populateChapterForm = (ch: ChapterRow) => {
    setEditingChapter(ch);
    setChapterForm({
      promoViews: String(ch.promoViews),
      webClicks: String(ch.webClicks),
      newCh1Readers: String(ch.newCh1Readers),
      newBuyers: String(ch.newBuyers),
      retentionBuyers: String(ch.retentionBuyers),
      tierNewReleaseCount: String(ch.tierNewReleaseCount),
      tierPreSaleCount: String(ch.tierPreSaleCount),
      tierRegulerCount: String(ch.tierRegulerCount),
    });
  };

  const openEditChapter = (ch: ChapterRow) => {
    onRequireEditAccess(() => populateChapterForm(ch));
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter) return;
    setIsSaving(true);
    try {
      const updated: ChapterRow = {
        ...editingChapter,
        promoViews: Math.max(0, Number(chapterForm.promoViews) || 0),
        webClicks: Math.max(0, Number(chapterForm.webClicks) || 0),
        newCh1Readers: Math.max(0, Number(chapterForm.newCh1Readers) || 0),
        newBuyers: Math.max(0, Number(chapterForm.newBuyers) || 0),
        retentionBuyers: Math.max(0, Number(chapterForm.retentionBuyers) || 0),
        tierNewReleaseCount: Math.max(0, Number(chapterForm.tierNewReleaseCount) || 0),
        tierPreSaleCount: Math.max(0, Number(chapterForm.tierPreSaleCount) || 0),
        tierRegulerCount: Math.max(0, Number(chapterForm.tierRegulerCount) || 0),
      };
      await onUpdateChapter(updated);
      setEditingChapter(null);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportChapterCsv = () => {
    const headers = [
      'Chapter',
      'Tanggal Rilis',
      'Bulan',
      'Views Promosi',
      'Klik Web',
      'CTR %',
      'Pembaca Baru Ch 1',
      'Pembeli Baru',
      'Pembeli Retensi',
      'Total Pembeli',
      'Progres Target 1000 %',
      'Retention Rate %',
      'New Release (15 Koin)',
      'Pre-Sale (7 Koin)',
      'Reguler (11 Koin)',
      'Gross Revenue (Rp)',
      'Net Revenue (Rp)',
      'Diagnosa',
    ];
    const rows = summary.chapters.map((c) => [
      c.chapterLabel,
      c.releaseDate,
      c.monthLabel,
      c.promoViews,
      c.webClicks,
      c.ctrPct.toFixed(2),
      c.newCh1Readers,
      c.newBuyers,
      c.retentionBuyers,
      c.totalBuyers,
      c.progressTargetPct.toFixed(1),
      c.retentionRatePct.toFixed(1),
      c.tierNewReleaseCount,
      c.tierPreSaleCount,
      c.tierRegulerCount,
      c.grossRevenueRp,
      c.netRevenueRp,
      c.diagnosisLabel,
    ]);
    downloadCsv('tracker-chapter-komik-khoas.csv', headers, rows);
  };

  const chartData = summary.chapters.map((c) => ({
    name: `Ch ${c.chapterNumber}`,
    pembeliBaru: c.newBuyers,
    pembeliRetensi: c.retentionBuyers,
    netRevenueJuta: Number((c.netRevenueRp / 1_000_000).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* Cumulative Financial & BEP Summary */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Chapter Rilis</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary.releasedCount}{' '}
            <span className="text-xs font-normal text-[#64748B]">/ 12 chapter</span>
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">Periode Chapter 2–13</p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Rata-rata Pembeli / Chapter</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatNumber(Math.round(summary.avgBuyersPerChapter))}{' '}
            <span className="text-xs font-normal text-[#64748B]">/ 1.000</span>
          </p>
          <p className="mt-1 text-[11px] text-[#64748B]">
            Retensi rata-rata {formatPercent(summary.avgRetentionRatePct, 1)} (target 60%)
          </p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Akumulasi Gross & Potongan 1,5%</p>
          <p className="mt-1.5 text-xl font-bold text-[#0F172A] tabular-nums">
            {formatRupiah(summary.totalGrossRevenueRp)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            Midtrans & Server: -{formatRupiah(summary.totalMidtransFeeRp)}
          </p>
        </Panel>

        <Panel className="p-4 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-[#64748B]">Akumulasi Net Revenue</p>
            <p className="mt-1.5 text-xl font-bold text-[#2563EB] tabular-nums">
              {formatRupiah(summary.totalNetRevenueRp)}
            </p>
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[#64748B] tabular-nums">
            <span>Kreator: {formatRupiah(summary.creatorShareRp)}</span>
            <span>Sinemus: {formatRupiah(summary.sinemusShareRp)}</span>
          </div>
        </Panel>
      </div>

      {/* BEP Progress Bar Card */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">
              Status BEP Modal Kerja ({formatRupiah(postLaunch.bepCapitalTargetRp)})
            </p>
            <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
              Net Revenue terkumpul {formatRupiah(summary.totalNetRevenueRp)} ·{' '}
              {summary.isBepReached
                ? 'Plafon modal kerja telah tertutup penuh (Surplus)'
                : `Sisa ${formatRupiah(summary.bepRemainingRp)} menuju titik impas`}
            </p>
          </div>
          <StatusBadge tone={summary.isBepReached ? 'success' : 'neutral'}>
            {summary.isBepReached
              ? 'BEP Tercapai'
              : `${formatPercent(summary.bepProgressPct, 1)} Tercapai`}
          </StatusBadge>
        </div>
        <div className="mt-3">
          <ProgressBar
            valuePct={summary.bepProgressPct}
            tone={summary.isBepReached ? 'success' : 'primary'}
          />
        </div>
      </Panel>

      {/* Sub-module Segmented Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sub-bagian Sales & Simulasi"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'tracker'}
            onClick={() => setActiveSubTab('tracker')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === 'tracker'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Table2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Tracker Chapter & Konsolidasi</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'simulator'}
            onClick={() => setActiveSubTab('simulator')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              activeSubTab === 'simulator'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Calculator className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Kalkulator Target & Simulator Skenario</span>
          </button>
        </div>

        {activeSubTab === 'tracker' && (
          <button
            type="button"
            onClick={handleExportChapterCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Export CSV Tracker</span>
          </button>
        )}
      </div>

      {activeSubTab === 'tracker' ? (
        <div className="space-y-6">
          {/* Chart: Stacked Buyers + Net Revenue per Chapter */}
          <Panel>
            <SectionHeader
              title="Tren Pembeli (Baru vs Retensi) & Net Revenue per Chapter"
              subtitle="Visualisasi otomatis terbarui setiap kali realisasi Chapter 2–13 diinput"
            />
            <div className="p-5">
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 8, right: 16, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="name"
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
                      tickFormatter={(v) => `Rp${v}jt`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    <Bar
                      yAxisId="left"
                      dataKey="pembeliRetensi"
                      name="Pembeli Retensi"
                      stackId="buyers"
                      fill="#2563EB"
                      barSize={24}
                      isAnimationActive={false}
                    />
                    <Bar
                      yAxisId="left"
                      dataKey="pembeliBaru"
                      name="Pembeli Baru"
                      stackId="buyers"
                      fill="#93C5FD"
                      radius={[4, 4, 0, 0]}
                      barSize={24}
                      isAnimationActive={false}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="netRevenueJuta"
                      name="Net Revenue (Rp Juta)"
                      stroke="#059669"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#059669' }}
                      isAnimationActive={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Panel>

          {/* Tracker Rilis Mingguan (Chapter 2–13) */}
          <Panel>
            <SectionHeader
              title="Tracker Rilis Mingguan (Chapter 2–13)"
              subtitle={`Skema 3-Tier Koin: New Release (${formatRupiah(postLaunch.tierPricesRp.newRelease)}) · Pre-Sale (${formatRupiah(postLaunch.tierPricesRp.preSale)}) · Reguler (${formatRupiah(postLaunch.tierPricesRp.reguler)})`}
              action={
                <button
                  type="button"
                  onClick={() => {
                    const first = summary.chapters[0];
                    if (first) openEditChapter(first);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>+ Input / Edit Data</span>
                </button>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">Chapter</th>
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">Tgl Rilis</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Views</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Klik</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">CTR %</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Ch.1 Baru</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Baru</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Retensi</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Total</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Target %</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Retensi %</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">
                      3-Tier (15/7/11)
                    </th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Gross</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Net Rev</th>
                    <th className="px-3 py-2.5 font-medium whitespace-nowrap">Diagnosa</th>
                    <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {summary.chapters.map((ch) => (
                    <tr key={ch.chapterNumber} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5 font-semibold text-[#0F172A] whitespace-nowrap">
                        <div>{ch.chapterLabel}</div>
                        <div className="text-[11px] font-normal text-[#64748B]">
                          Bulan {ch.monthIndex}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[#475569] tabular-nums whitespace-nowrap">
                        {ch.releaseDate}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(ch.promoViews)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(ch.webClicks)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#475569]">
                        {ch.promoViews > 0 ? formatPercent(ch.ctrPct, 2) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(ch.newCh1Readers)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(ch.newBuyers)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(ch.retentionBuyers)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#0F172A]">
                        {formatNumber(ch.totalBuyers)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {formatPercent(ch.progressTargetPct, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#0F172A]">
                        {ch.retentionRatePct > 0 ? formatPercent(ch.retentionRatePct, 1) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-[#475569] whitespace-nowrap">
                        {ch.tierNewReleaseCount}/{ch.tierPreSaleCount}/{ch.tierRegulerCount}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-[#475569] whitespace-nowrap">
                        {formatRupiah(ch.grossRevenueRp)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#0F172A] whitespace-nowrap">
                        {formatRupiah(ch.netRevenueRp)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={ch.diagnosisTone}>{ch.diagnosisLabel}</StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditChapter(ch)}
                          aria-label={`Edit ${ch.chapterLabel}`}
                          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                            editMode
                              ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                              : 'border-[#E2E8F0] text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <Edit3 className="h-3 w-3" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {/* Konsolidasi Bulanan (Bulan 1–3) */}
          <Panel>
            <SectionHeader
              title="Konsolidasi Bulanan (Bulan 1–3)"
              subtitle="Rekap 4 chapter per bulan termasuk potongan Midtrans 1,5% dan bagi hasil bersih 50:50"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Periode Bulan</th>
                    <th className="px-4 py-2.5 font-medium text-right">Chapter Rilis</th>
                    <th className="px-4 py-2.5 font-medium text-right">Total Views</th>
                    <th className="px-4 py-2.5 font-medium text-right">Total Pembeli</th>
                    <th className="px-4 py-2.5 font-medium text-right">Gross Revenue</th>
                    <th className="px-4 py-2.5 font-medium text-right">Biaya Midtrans 1,5%</th>
                    <th className="px-4 py-2.5 font-medium text-right">Net Revenue</th>
                    <th className="px-4 py-2.5 font-medium text-right">Mitra Kreator (50%)</th>
                    <th className="px-4 py-2.5 font-medium text-right">Kas Sinemus (50%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {summary.monthlyConsolidation.map((m) => (
                    <tr key={m.monthIndex} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                        {m.monthLabel}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {m.chaptersReleased} / 4
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(m.totalViews)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F172A]">
                        {formatNumber(m.totalBuyers)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A] whitespace-nowrap">
                        {formatRupiah(m.grossRevenueRp)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#DC2626] whitespace-nowrap">
                        -{formatRupiah(m.midtransFeeRp)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#2563EB] whitespace-nowrap">
                        {formatRupiah(m.netRevenueRp)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#059669] whitespace-nowrap">
                        {formatRupiah(m.creatorShareRp)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#059669] whitespace-nowrap">
                        {formatRupiah(m.sinemusShareRp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      ) : (
        /* Interactive Target Calculator & Scenario Simulator */
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Simulator Controls */}
            <Panel className="xl:col-span-5">
              <SectionHeader
                title="Parameter Simulator Lokal"
                subtitle="Simulasi real-time tanpa mengubah data Spreadsheet"
                action={
                  <button
                    type="button"
                    onClick={() => setSimParams(postLaunch.defaultSimulator)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                }
              />
              <div className="p-5 space-y-4">
                {[
                  {
                    key: 'targetReadersPerMonth' as const,
                    label: 'Target Pembaca / Chapter (Bulan)',
                    min: 200,
                    max: 3000,
                    step: 50,
                    unit: 'pembeli',
                  },
                  {
                    key: 'lastMonthReaders' as const,
                    label: 'Basis Pembaca Bulan Lalu',
                    min: 0,
                    max: 2500,
                    step: 50,
                    unit: 'pembeli',
                  },
                  {
                    key: 'retentionPct' as const,
                    label: 'Retensi Pembaca (%)',
                    min: 10,
                    max: 95,
                    step: 1,
                    unit: '%',
                  },
                  {
                    key: 'cr1Pct' as const,
                    label: 'CR1 — Klik Web → Baca Ch. 1 Gratis (%)',
                    min: 10,
                    max: 90,
                    step: 1,
                    unit: '%',
                  },
                  {
                    key: 'cr2Pct' as const,
                    label: 'CR2 — Baca Ch. 1 → Beli Chapter (%)',
                    min: 5,
                    max: 70,
                    step: 1,
                    unit: '%',
                  },
                  {
                    key: 'blendedCtrPct' as const,
                    label: 'Blended CTR Promosi (%)',
                    min: 0.5,
                    max: 10,
                    step: 0.1,
                    unit: '%',
                  },
                  {
                    key: 'arpuRp' as const,
                    label: 'ARPU Rata-Rata per Chapter (Rp)',
                    min: 7000,
                    max: 20000,
                    step: 500,
                    unit: 'Rp',
                  },
                  {
                    key: 'midtransFeePct' as const,
                    label: 'Potongan Midtrans & Server (%)',
                    min: 0,
                    max: 5,
                    step: 0.1,
                    unit: '%',
                  },
                ].map((ctrl) => (
                  <div key={ctrl.key}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor={`sim-${ctrl.key}`} className="font-medium text-[#0F172A]">
                        {ctrl.label}
                      </label>
                      <input
                        id={`sim-${ctrl.key}-num`}
                        type="number"
                        min={ctrl.min}
                        max={ctrl.max * 2}
                        step={ctrl.step}
                        value={simParams[ctrl.key]}
                        onChange={(e) =>
                          setSimParams((prev) => ({
                            ...prev,
                            [ctrl.key]: Number(e.target.value) || 0,
                          }))
                        }
                        aria-label={ctrl.label}
                        className="w-24 rounded-md border border-[#CBD5E1] px-2 py-1 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                      />
                    </div>
                    <input
                      id={`sim-${ctrl.key}`}
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={Math.min(ctrl.max, Math.max(ctrl.min, simParams[ctrl.key]))}
                      onChange={(e) =>
                        setSimParams((prev) => ({
                          ...prev,
                          [ctrl.key]: Number(e.target.value),
                        }))
                      }
                      className="mt-1.5 h-1.5 w-full accent-[#2563EB]"
                    />
                  </div>
                ))}
              </div>
            </Panel>

            {/* Real-time Simulator Output */}
            <Panel className="xl:col-span-7">
              <SectionHeader
                title="Hasil Perhitungan Target Traffic & Finansial"
                subtitle="Kebutuhan funnel organik dan proyeksi bagi hasil 50:50 per bulan (4 chapter)"
              />
              <div className="p-5 space-y-5">
                {/* Traffic Reverse Funnel Outputs */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-[11px] text-[#64748B]">Pembeli Baru Dibutuhkan</p>
                    <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                      {formatNumber(simOutput.newBuyersNeeded)}
                    </p>
                    <p className="text-[11px] text-[#64748B] tabular-nums">
                      Retensi {formatNumber(simOutput.retentionReaders)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-[11px] text-[#64748B]">Target Pembaca Ch. 1 Gratis</p>
                    <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                      {formatNumber(simOutput.targetFreeCh1Readers)}
                    </p>
                    <p className="text-[11px] text-[#64748B]">CR2 {simParams.cr2Pct}%</p>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                    <p className="text-[11px] text-[#64748B]">Target Klik Web</p>
                    <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">
                      {formatNumber(simOutput.targetWebClicks)}
                    </p>
                    <p className="text-[11px] text-[#64748B]">CR1 {simParams.cr1Pct}%</p>
                  </div>
                  <div className="rounded-lg border border-[#2563EB]/30 bg-[#EFF6FF]/60 p-3">
                    <p className="text-[11px] font-medium text-[#1D4ED8]">Target Total Views</p>
                    <p className="mt-1 text-lg font-bold text-[#2563EB] tabular-nums">
                      {formatCompactNumber(simOutput.targetTotalViews)}
                    </p>
                    <p className="text-[11px] text-[#475569] tabular-nums">
                      {formatNumber(simOutput.targetTotalViews)} views
                    </p>
                  </div>
                </div>

                {/* Breakdown 3 Platforms: TikTok 45%, IG Reels 40%, YT Shorts 15% */}
                <div className="rounded-lg border border-[#E2E8F0] p-4 space-y-3">
                  <h3 className="text-xs font-semibold text-[#0F172A]">
                    Distribusi Target Views Lintas 3 Platform Video Pendek
                  </h3>
                  <div className="space-y-2.5">
                    {[
                      {
                        name: 'TikTok (45%)',
                        views: simOutput.viewsTikTok,
                        pct: 45,
                      },
                      {
                        name: 'Instagram Reels (40%)',
                        views: simOutput.viewsInstagramReels,
                        pct: 40,
                      },
                      {
                        name: 'YouTube Shorts (15%)',
                        views: simOutput.viewsYouTubeShorts,
                        pct: 15,
                      },
                    ].map((plat) => (
                      <div key={plat.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#0F172A]">{plat.name}</span>
                          <span className="font-semibold tabular-nums text-[#0F172A]">
                            {formatNumber(plat.views)} views
                          </span>
                        </div>
                        <ProgressBar valuePct={plat.pct} tone="primary" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Projection */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#E2E8F0] p-4 space-y-2 text-xs">
                    <p className="font-semibold text-[#0F172A]">Proyeksi Bulanan (4 Chapter)</p>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Gross Revenue</span>
                      <span className="font-semibold tabular-nums text-[#0F172A]">
                        {formatRupiah(simOutput.grossRevenuePerMonthRp)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">
                        Midtrans & Server ({simParams.midtransFeePct}%)
                      </span>
                      <span className="tabular-nums text-[#DC2626]">
                        -{formatRupiah(simOutput.midtransFeePerMonthRp)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                      <span className="font-semibold text-[#0F172A]">Net Revenue / Bulan</span>
                      <span className="font-bold tabular-nums text-[#2563EB]">
                        {formatRupiah(simOutput.netRevenuePerMonthRp)}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#E2E8F0] p-4 space-y-2 text-xs">
                    <p className="font-semibold text-[#0F172A]">Bagi Hasil & Titik Impas (BEP)</p>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Mitra Kreator (50%)</span>
                      <span className="font-semibold tabular-nums text-[#059669]">
                        {formatRupiah(simOutput.creatorSharePerMonthRp)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Kas Konsolidasi Sinemus (50%)</span>
                      <span className="font-semibold tabular-nums text-[#059669]">
                        {formatRupiah(simOutput.sinemusSharePerMonthRp)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#E2E8F0] pt-2">
                      <span className="text-[#64748B]">Titik BEP (Rp5.000.000)</span>
                      <span className="font-semibold tabular-nums text-[#0F172A]">
                        {formatNumber(simOutput.bepBuyersNeeded)} pembeli (
                        {formatNumber(simOutput.bepMonthsNeeded, 2)} bln)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          </div>

          {/* 4 Growth Scenarios Table */}
          <Panel>
            <SectionHeader
              title="Tabel 4 Skenario Pertumbuhan Pasca Launching"
              subtitle="Perbandingan skala Minimal (BEP 391), Konservatif (500), Moderat (Target Utama 1.000), dan Agresif (2.000)"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Skenario</th>
                    <th className="px-4 py-2.5 font-medium text-right">Pembeli / Chapter</th>
                    <th className="px-4 py-2.5 font-medium text-right">Kebutuhan Views</th>
                    <th className="px-4 py-2.5 font-medium text-right">Gross / Bulan (4 Ch)</th>
                    <th className="px-4 py-2.5 font-medium text-right">Net / Bulan (4 Ch)</th>
                    <th className="px-4 py-2.5 font-medium text-right">Kreator 50%</th>
                    <th className="px-4 py-2.5 font-medium text-right">Sinemus 50%</th>
                    <th className="px-4 py-2.5 font-medium">Estimasi BEP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {growthScenarios.map((sc) => (
                    <tr
                      key={sc.id}
                      className={
                        sc.id === 'moderat' ? 'bg-[#EFF6FF]/50 font-medium' : 'hover:bg-[#F8FAFC]'
                      }
                    >
                      <td className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                        {sc.name}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#2563EB]">
                        {formatNumber(sc.buyersPerChapter)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A]">
                        {formatNumber(sc.requiredViewsPerMonth)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#0F172A] whitespace-nowrap">
                        {formatRupiah(sc.grossRevenuePerMonthRp)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F172A] whitespace-nowrap">
                        {formatRupiah(sc.netRevenuePerMonthRp)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#059669] whitespace-nowrap">
                        {formatRupiah(sc.creatorSharePerMonthRp)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-[#059669] whitespace-nowrap">
                        {formatRupiah(sc.sinemusSharePerMonthRp)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge
                          tone={sc.id === 'minimal' ? 'warning' : 'success'}
                          showIcon={false}
                        >
                          {sc.bepStatus}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      )}

      {/* Modal: Edit Chapter Row */}
      <ModalDialog
        open={Boolean(editingChapter)}
        onClose={() => setEditingChapter(null)}
        title={`Input / Edit Data ${editingChapter?.chapterLabel ?? ''}`}
        description={`Perbarui realisasi performa & 3-tier koin untuk ${editingChapter?.monthLabel ?? ''} (dikirim via action: update_actual).`}
      >
        <form onSubmit={handleSaveChapter} className="space-y-4">
          <div>
            <label htmlFor="ch-selector" className="block text-xs font-medium text-[#0F172A]">
              Pilih Chapter (2–13)
            </label>
            <select
              id="ch-selector"
              value={editingChapter?.chapterNumber ?? 2}
              onChange={(e) => {
                const targetNum = Number(e.target.value);
                const found = summary.chapters.find((c) => c.chapterNumber === targetNum);
                if (found) populateChapterForm(found);
              }}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              {summary.chapters.map((c) => (
                <option key={c.chapterNumber} value={c.chapterNumber}>
                  {c.chapterLabel} — {c.releaseDate} ({c.monthLabel})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ch-views" className="block text-xs font-medium text-[#0F172A]">
                Views Promosi
              </label>
              <input
                id="ch-views"
                type="number"
                min={0}
                required
                value={chapterForm.promoViews}
                onChange={(e) => setChapterForm((p) => ({ ...p, promoViews: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ch-clicks" className="block text-xs font-medium text-[#0F172A]">
                Klik Web
              </label>
              <input
                id="ch-clicks"
                type="number"
                min={0}
                required
                value={chapterForm.webClicks}
                onChange={(e) => setChapterForm((p) => ({ ...p, webClicks: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ch-ch1" className="block text-xs font-medium text-[#0F172A]">
                Pembaca Baru Ch. 1
              </label>
              <input
                id="ch-ch1"
                type="number"
                min={0}
                required
                value={chapterForm.newCh1Readers}
                onChange={(e) => setChapterForm((p) => ({ ...p, newCh1Readers: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ch-new-buyers" className="block text-xs font-medium text-[#0F172A]">
                Pembeli Baru
              </label>
              <input
                id="ch-new-buyers"
                type="number"
                min={0}
                required
                value={chapterForm.newBuyers}
                onChange={(e) => setChapterForm((p) => ({ ...p, newBuyers: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ch-ret-buyers" className="block text-xs font-medium text-[#0F172A]">
                Pembeli Retensi
              </label>
              <input
                id="ch-ret-buyers"
                type="number"
                min={0}
                required
                value={chapterForm.retentionBuyers}
                onChange={(e) => setChapterForm((p) => ({ ...p, retentionBuyers: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5">
            <p className="text-xs font-semibold text-[#0F172A]">
              Breakdown Transaksi 3-Tier Koin
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="ch-tier-nr" className="block text-[11px] font-medium text-[#475569]">
                  New Release (15 Koin)
                </label>
                <input
                  id="ch-tier-nr"
                  type="number"
                  min={0}
                  required
                  value={chapterForm.tierNewReleaseCount}
                  onChange={(e) =>
                    setChapterForm((p) => ({ ...p, tierNewReleaseCount: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ch-tier-ps" className="block text-[11px] font-medium text-[#475569]">
                  Pre-Sale (7 Koin)
                </label>
                <input
                  id="ch-tier-ps"
                  type="number"
                  min={0}
                  required
                  value={chapterForm.tierPreSaleCount}
                  onChange={(e) =>
                    setChapterForm((p) => ({ ...p, tierPreSaleCount: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ch-tier-reg" className="block text-[11px] font-medium text-[#475569]">
                  Reguler (11 Koin)
                </label>
                <input
                  id="ch-tier-reg"
                  type="number"
                  min={0}
                  required
                  value={chapterForm.tierRegulerCount}
                  onChange={(e) =>
                    setChapterForm((p) => ({ ...p, tierRegulerCount: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditingChapter(null)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Chapter'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
