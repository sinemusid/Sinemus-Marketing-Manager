import React, { useState } from 'react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Eye, EyeOff, KeyRound, ShieldCheck, Sparkles } from 'lucide-react';
import type { DashboardPayload } from '../../types/dashboard';
import { formatNumber, formatPercent } from '../../utils/formatters';
import {
  ModalDialog,
  Panel,
  ProgressBar,
  SectionHeader,
  StatusBadge,
} from '../ui/Primitives';

interface ParticipantsModuleProps {
  data: DashboardPayload;
  contactsUnlocked: boolean;
  onUnlockContacts: (pin: string) => Promise<boolean>;
  onLockContacts: () => void;
}

const SESSION_COLORS = ['#2563EB', '#60A5FA', '#94A3B8', '#CBD5E1'];

export function ParticipantsModule({
  data,
  contactsUnlocked,
  onUnlockContacts,
  onLockContacts,
}: ParticipantsModuleProps) {
  const { participantInsights } = data;
  const { kpis } = participantInsights;

  const [presentationMode, setPresentationMode] = useState(true);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  const showFullContacts = !presentationMode && contactsUnlocked;

  const handleTogglePresentation = () => {
    if (!presentationMode) {
      setPresentationMode(true);
      onLockContacts();
    } else if (contactsUnlocked) {
      setPresentationMode(false);
    } else {
      setPinError('');
      setPinModalOpen(true);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setPinError('Masukkan PIN Admin terlebih dahulu.');
      return;
    }
    setIsVerifyingPin(true);
    setPinError('');
    try {
      const ok = await onUnlockContacts(pinInput.trim());
      if (ok) {
        setPresentationMode(false);
        setPinModalOpen(false);
        setPinInput('');
      } else {
        setPinError('PIN Admin tidak valid atau gagal memuat ulang data penuh.');
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 6 Participant KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Total Pendaftar</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatNumber(kpis.totalRegistrants)}
          </p>
          <p className="mt-1 text-[11px] text-[#059669]">{kpis.latestRegistrantNote}</p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Rata-rata / Hari</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatNumber(kpis.avgPerDay, 1)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            7 hari terakhir: {formatNumber(kpis.last7DaysTotal)} pendaftar
          </p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Hari Puncak</p>
          <p className="mt-1.5 text-xl font-bold text-[#2563EB] tabular-nums">
            {formatNumber(kpis.peakDayCount)} <span className="text-xs font-normal text-[#64748B]">({kpis.peakDayDate})</span>
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {kpis.uniqueCount} unik · {kpis.duplicateCount} duplikat
          </p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Sesi Terbanyak</p>
          <p className="mt-1.5 text-xl font-bold text-[#0F172A] tabular-nums">
            {kpis.topSessionName} ({formatPercent(kpis.topSessionPct, 1)})
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] truncate">{kpis.regionDominanceLabel}</p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Afiliasi PERSIS / PPI</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatPercent(kpis.persisAffiliationPct, 1)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] truncate">{kpis.primaryChannelLabel}</p>
        </Panel>

        <Panel className="p-4">
          <p className="text-xs font-medium text-[#64748B]">Validitas Email</p>
          <p className="mt-1.5 text-2xl font-bold text-[#059669] tabular-nums">
            {formatPercent(kpis.emailValidityPct, 1)}
          </p>
          <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
            {kpis.validEmailCount} valid dari {kpis.totalRegistrants}
          </p>
        </Panel>
      </div>

      {/* 2x2 Demographic & Behavioral Visualization Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1. Daily & Cumulative Trend (16 Nov - 11 Des 2026) */}
        <Panel>
          <SectionHeader
            title="1. Tren Registrasi Harian & Kumulatif (16 Nov–11 Des 2026)"
            subtitle={`Pendaftar harian, kurva aktual kumulatif, dan garis lintasan target ${formatNumber(data.preLaunch.targets.registrants)}`}
          />
          <div className="p-5">
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={participantInsights.dailyTrend}
                  margin={{ top: 8, right: 12, left: -10, bottom: 0 }}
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
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    yAxisId="left"
                    dataKey="daily"
                    name="Harian"
                    fill="#93C5FD"
                    radius={[3, 3, 0, 0]}
                    barSize={16}
                    isAnimationActive={false}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="cumulative"
                    name="Kumulatif Aktual"
                    stroke="#2563EB"
                    fill="#DBEAFE"
                    fillOpacity={0.45}
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="targetCumulative"
                    name={`Lintasan Target ${formatNumber(data.preLaunch.targets.registrants)}`}
                    stroke="#94A3B8"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Panel>

        {/* 2. Registration Time Session Donut Chart */}
        <Panel>
          <SectionHeader
            title="2. Distribusi Sesi Waktu Pendaftaran"
            subtitle="Pola jam aktif audiens untuk penjadwalan posting & broadcast WA"
          />
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-[190px] w-full min-w-[180px]">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={participantInsights.sessionDistribution}
                      dataKey="count"
                      nameKey="session"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                      isAnimationActive={false}
                    >
                      {participantInsights.sessionDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.session}
                          fill={SESSION_COLORS[idx % SESSION_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: unknown) => [`${formatNumber(Number(v))} pendaftar`, '']}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2.5 text-xs">
                {participantInsights.sessionDistribution.map((s, idx) => (
                  <div key={s.session} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: SESSION_COLORS[idx % SESSION_COLORS.length] }}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0F172A]">{s.session}</p>
                        <p className="text-[11px] text-[#64748B]">{s.timeRange}</p>
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="font-semibold text-[#0F172A]">{s.count}</span>
                      <span className="ml-1 text-[#64748B]">({formatPercent(s.pct, 1)})</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#334155]">
              <span className="font-semibold text-[#2563EB]">Rekomendasi Jam Broadcast: </span>
              {participantInsights.broadcastRecommendation}
            </div>
          </div>
        </Panel>

        {/* 3. Age Profile Horizontal Bar Chart */}
        <Panel>
          <SectionHeader
            title="3. Profil Kelompok Usia Pendaftar"
            subtitle="Sebaran rentang usia hasil normalisasi Helper_Normalisasi"
          />
          <div className="p-5 space-y-4">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={participantInsights.ageProfile.brackets}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="bracket"
                    width={72}
                    tick={{ fontSize: 11, fill: '#0F172A' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: unknown) => [`${formatNumber(Number(v))} pendaftar`, 'Jumlah']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#2563EB"
                    radius={[0, 4, 4, 0]}
                    barSize={18}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-4 divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] pt-3 text-xs tabular-nums">
              <div className="pr-2">
                <p className="text-[11px] text-[#64748B]">Rata-rata</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {formatNumber(participantInsights.ageProfile.averageAge, 1)} thn
                </p>
              </div>
              <div className="px-2">
                <p className="text-[11px] text-[#64748B]">Termuda</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {participantInsights.ageProfile.youngestAge} thn
                </p>
              </div>
              <div className="px-2">
                <p className="text-[11px] text-[#64748B]">Tertua</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {participantInsights.ageProfile.oldestAge} thn
                </p>
              </div>
              <div className="pl-2">
                <p className="text-[11px] text-[#64748B]">Usia 15–22 thn</p>
                <p className="mt-0.5 font-bold text-[#2563EB]">
                  {formatPercent(participantInsights.ageProfile.youth15To22Pct, 1)}
                </p>
              </div>
            </div>
          </div>
        </Panel>

        {/* 4. Regional & Cluster Distribution */}
        <Panel>
          <SectionHeader
            title="4. Sebaran Wilayah & 3 Klaster Geografis"
            subtitle="Top Kota/Kabupaten pendaftar dan kontribusi klaster Bandung Raya vs Jawa Barat vs Nasional"
          />
          <div className="p-5 space-y-4">
            <div className="h-[200px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={participantInsights.regionDistribution.topCities}
                  margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="city"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(v: unknown) => [`${formatNumber(Number(v))} pendaftar`, 'Jumlah']}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#2563EB"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2.5 border-t border-[#E2E8F0] pt-3 text-xs">
              {participantInsights.regionDistribution.clusters.map((cl, idx) => (
                <div
                  key={`${cl.cluster}-${idx}`}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5"
                >
                  <p className="text-[11px] text-[#64748B] truncate">{cl.cluster}</p>
                  <p className="mt-0.5 text-sm font-bold text-[#0F172A] tabular-nums">
                    {formatPercent(cl.pct, 1)}{' '}
                    <span className="text-[11px] font-normal text-[#64748B]">({cl.count})</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      {/* Institution Segments & Acquisition Channels (2 Columns) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left: Education, Affiliation Split, Top Schools/Campuses */}
        <Panel>
          <SectionHeader
            title="Segmen Instansi, Jenjang & Afiliasi PERSIS/PPI"
            subtitle="Komposisi jenjang pendidikan, jaringan PERSIS/PPI vs Umum, dan institusi penyumbang tertinggi"
          />
          <div className="p-5 space-y-5">
            {/* Affiliation Split */}
            {participantInsights.institutionBreakdown.affiliationSplit.length > 0 && (
              <div className="grid grid-cols-2 gap-3">
                {participantInsights.institutionBreakdown.affiliationSplit.map((af, idx) => (
                  <div
                    key={`${af.label}-${idx}`}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
                  >
                    <p className="text-[11px] font-medium text-[#64748B]">{af.label}</p>
                    <p
                      className={`mt-1 text-xl font-bold tabular-nums ${
                        idx === 0 ? 'text-[#2563EB]' : 'text-[#0F172A]'
                      }`}
                    >
                      {formatPercent(af.pct, 1)}{' '}
                      <span className="text-xs font-normal text-[#64748B]">({af.count} org)</span>
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Education Levels */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A]">Breakdown Jenjang Pendidikan</p>
              {participantInsights.institutionBreakdown.educationLevels.map((edu, idx) => (
                <div key={`${edu.level}-${idx}`} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#334155]">{edu.level}</span>
                    <span className="font-semibold tabular-nums text-[#0F172A]">
                      {edu.count} ({formatPercent(edu.pct, 1)})
                    </span>
                  </div>
                  <ProgressBar valuePct={edu.pct} tone="primary" />
                </div>
              ))}
            </div>

            {/* Top Schools & Campuses */}
            <div>
              <p className="mb-2 text-xs font-semibold text-[#0F172A]">
                Top Sekolah & Kampus Penyumbang Pendaftar
              </p>
              {participantInsights.institutionBreakdown.topInstitutions.length > 0 ? (
                <div className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                  {participantInsights.institutionBreakdown.topInstitutions.map((inst, idx) => (
                    <div
                      key={`${inst.name}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-[#0F172A]">{inst.name}</span>
                        <span className="ml-2 text-[11px] text-[#64748B]">· {inst.affiliation}</span>
                      </div>
                      <span className="font-semibold tabular-nums text-[#2563EB] shrink-0">
                        {inst.count} pendaftar
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-3 text-xs leading-relaxed text-[#92400E]">
                  {data.meta.dataNotes?.institutionFallbackReason ??
                    'Data nama sekolah/kampus dan status afiliasi PERSIS belum dikirim oleh endpoint Google Apps Script.'}
                </div>
              )}
            </div>
          </div>
        </Panel>

        {/* Right: Acquisition Channel Effectiveness */}
        {(() => {
          const totalChannelCount = participantInsights.acquisitionChannels.reduce(
            (sum, c) => sum + c.count,
            0
          );
          const untrackedCount =
            participantInsights.acquisitionChannels.find((c) => c.channel === 'Belum Terdata')
              ?.count ?? 0;
          const trackedCount = Math.max(0, totalChannelCount - untrackedCount);
          const topTracked = [...participantInsights.acquisitionChannels]
            .filter((c) => c.channel !== 'Belum Terdata')
            .sort((a, b) => b.count - a.count)[0];
          const channelSubtitle =
            topTracked && topTracked.pctOfTracked !== null
              ? `${topTracked.channel} mendominasi ${formatPercent(topTracked.pctOfTracked, 1)} dari ${formatNumber(trackedCount)} responden yang mengisi sumber informasi`
              : 'Distribusi sumber informasi pendaftar berdasarkan data live';

          return (
            <Panel>
              <SectionHeader title="Efektivitas Kanal Akuisisi" subtitle={channelSubtitle} />
              <div className="p-5 space-y-5">
                <div className="h-[220px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={participantInsights.acquisitionChannels}
                      margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="channel"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(v: unknown) => [`${formatNumber(Number(v))} pendaftar`, 'Jumlah']}
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={36} isAnimationActive={false}>
                        {participantInsights.acquisitionChannels.map((ch, idx) => (
                          <Cell
                            key={`${ch.channel}-${idx}`}
                            fill={
                              ch.channel === 'Instagram'
                                ? '#2563EB'
                                : ch.channel === 'WhatsApp'
                                  ? '#059669'
                                  : ch.channel === 'Rekomendasi Teman'
                                    ? '#D97706'
                                    : '#CBD5E1'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto rounded-lg border border-[#E2E8F0]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-medium">Kanal Akuisisi</th>
                        <th className="px-3.5 py-2.5 font-medium text-right">Jumlah</th>
                        <th className="px-3.5 py-2.5 font-medium text-right">
                          % Total ({formatNumber(totalChannelCount || kpis.totalRegistrants)})
                        </th>
                        <th className="px-3.5 py-2.5 font-medium text-right">
                          % Responden Terdata ({formatNumber(trackedCount)})
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] bg-white">
                      {participantInsights.acquisitionChannels.map((ch) => (
                        <tr key={ch.channel} className="hover:bg-[#F8FAFC]">
                          <td className="px-3.5 py-2.5 font-semibold text-[#0F172A]">{ch.channel}</td>
                          <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-[#0F172A]">
                            {formatNumber(ch.count)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right tabular-nums text-[#475569]">
                            {formatPercent(ch.pctOfTotal, 1)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-semibold tabular-nums text-[#2563EB]">
                            {ch.pctOfTracked !== null ? formatPercent(ch.pctOfTracked, 1) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Panel>
          );
        })()}
      </div>

      {/* Operational Data Quality Audit Panel */}
      <Panel>
        <SectionHeader
          title="Audit Kualitas Data Operasional Peserta"
          subtitle="Daftar email bermasalah, data duplikat, dan usia non-angka untuk tindak lanjut tim admin"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePresentation}
                aria-pressed={presentationMode}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  presentationMode
                    ? 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0F172A]'
                    : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                }`}
              >
                {presentationMode ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Mode Presentasi (Samarkan Kontak): Aktif</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Kontak Terbuka (Klik untuk Samarkan)</span>
                  </>
                )}
              </button>

              {!showFullContacts && (
                <button
                  type="button"
                  onClick={() => {
                    setPinError('');
                    setPinModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                >
                  <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Buka Data Penuh (PIN Admin)</span>
                </button>
              )}
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Waktu Daftar</th>
                <th className="px-4 py-2.5 font-medium">Nama Pendaftar</th>
                <th className="px-4 py-2.5 font-medium">Kategori Temuan</th>
                <th className="px-4 py-2.5 font-medium">Email</th>
                <th className="px-4 py-2.5 font-medium">WhatsApp</th>
                <th className="px-4 py-2.5 font-medium">Usia Input</th>
                <th className="px-4 py-2.5 font-medium min-w-[240px]">Catatan Tindak Lanjut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {participantInsights.auditItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-xs text-[#059669]">
                    Seluruh data peserta bersih — tidak ada email bermasalah, duplikat, atau usia non-angka.
                  </td>
                </tr>
              ) : null}
              {participantInsights.auditItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-[#64748B] whitespace-nowrap">
                    {item.registeredAt}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0F172A] whitespace-nowrap">
                    {item.name}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge
                      tone={
                        item.issueType === 'Email Bermasalah'
                          ? 'danger'
                          : item.issueType === 'Data Duplikat'
                            ? 'warning'
                            : 'neutral'
                      }
                      showIcon={false}
                    >
                      {item.issueType}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#0F172A] whitespace-nowrap">
                    {showFullContacts ? item.emailFull : item.emailMasked}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-[#0F172A] whitespace-nowrap">
                    {showFullContacts ? item.whatsappFull : item.whatsappMasked}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#475569] whitespace-nowrap">
                    {item.rawAge}
                  </td>
                  <td className="px-4 py-3 text-[#475569] leading-relaxed">
                    {item.followUpNote}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {/* AI Daily Analysis & Recommendations Card (Insight Tab Section 8) */}
      <Panel>
        <SectionHeader
          title="Analisis & Rekomendasi Harian (Tab Insight Bagian 8)"
          subtitle="Ringkasan temuan kunci dan prioritas aksi strategis terbaru berbasis data pendaftaran"
          action={
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Terbaru · {data.meta.dataAsOf}</span>
            </span>
          }
        />
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          {participantInsights.dailyRecommendations.map((rec, idx) => (
            <div
              key={rec.id}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  0{idx + 1}. {rec.category}
                </span>
                <StatusBadge
                  tone={rec.priority === 'Tinggi' ? 'danger' : 'warning'}
                  showIcon={false}
                >
                  Prioritas {rec.priority}
                </StatusBadge>
              </div>
              <p className="text-xs leading-relaxed text-[#475569]">
                <span className="font-semibold text-[#0F172A]">Temuan: </span>
                {rec.finding}
              </p>
              <p className="text-xs leading-relaxed text-[#0F172A]">
                <span className="font-semibold text-[#2563EB]">Rekomendasi Aksi: </span>
                {rec.action}
              </p>
            </div>
          ))}
        </div>
      </Panel>

      {/* Modal: Unlock Full Participant Contact Data with Admin PIN */}
      <ModalDialog
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Buka Data Kontak Penuh (PIN Admin)"
        description="Masukkan PIN Admin untuk memuat ulang endpoint dengan parameter &pin=... dan menonaktifkan penyamaran kontak."
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePinSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" strokeWidth={1.75} />
            <span>
              Pada Mode Live, PIN akan dikirim ke Apps Script untuk membuka email/WhatsApp penuh.
              Pada Mode Demo, gunakan PIN yang tersimpan di Pengaturan (atau masukkan minimal 4
              digit, mis. 1234).
            </span>
          </div>
          <div>
            <label htmlFor="admin-pin-input" className="block text-xs font-medium text-[#0F172A]">
              PIN Admin
            </label>
            <input
              id="admin-pin-input"
              name="sinemus-audit-pin"
              type="password"
              autoComplete="new-password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan PIN Admin"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
            {pinError && <p className="mt-1.5 text-xs text-[#DC2626]">{pinError}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isVerifyingPin}
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {isVerifyingPin ? 'Memverifikasi...' : 'Buka Data Penuh'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
