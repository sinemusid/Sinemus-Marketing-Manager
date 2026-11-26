import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  Download,
  Edit3,
  ExternalLink,
  Megaphone,
  Plus,
  Search,
  Sparkles,
  Users2,
} from 'lucide-react';
import type {
  ContentAccount,
  ContentCampaign,
  ContentFormat,
  ContentPost,
  DashboardPayload,
} from '../../types/dashboard';
import {
  computeFormatComparison,
  filterContentPosts,
  getTopContentPosts,
  summarizeContentPosts,
  type ContentFilterState,
  type LeaderboardSortKey,
} from '../../utils/analytics';
import {
  downloadCsv,
  formatCompactNumber,
  formatNumber,
  formatPercent,
} from '../../utils/formatters';
import { EmptyState, Panel, SectionHeader, StatusBadge } from '../ui/Primitives';

interface ContentModuleProps {
  data: DashboardPayload;
  editMode: boolean;
  onOpenUpsertContent: (post: ContentPost | null) => void;
}

const FORMAT_OPTIONS: Array<'ALL' | ContentFormat> = ['ALL', 'REELS', 'CAROUSEL', 'FEED'];
const ACCOUNT_OPTIONS: Array<'ALL' | ContentAccount> = [
  'ALL',
  '@sineasmuslim.id',
  '@madrasahpena',
  '@ucupilem',
];
const CAMPAIGN_OPTIONS: Array<'ALL' | ContentCampaign> = [
  'ALL',
  'KONTEN VIRALITAS/RELATABLE',
  'OFFICIAL ANNOUNCEMENT',
  'ORIGIN STORY SERIES',
  'TEASING',
  'MOTION COMIC SERIES',
];

export function ContentModule({
  data,
  editMode,
  onOpenUpsertContent,
}: ContentModuleProps) {
  const { contentInsights } = data;
  const [subTab, setSubTab] = useState<'instagram' | 'directory'>('instagram');
  const [filter, setFilter] = useState<ContentFilterState>({
    onlyPreLaunchCta: false,
    format: 'ALL',
    account: 'ALL',
    campaign: 'ALL',
    search: '',
  });
  const [leaderboardSort, setLeaderboardSort] = useState<LeaderboardSortKey>('views');

  const filteredPosts = useMemo(
    () => filterContentPosts(contentInsights.posts, filter),
    [contentInsights.posts, filter]
  );

  const summary = useMemo(() => summarizeContentPosts(filteredPosts), [filteredPosts]);
  const topPosts = useMemo(
    () => getTopContentPosts(filteredPosts, leaderboardSort, 5),
    [filteredPosts, leaderboardSort]
  );
  const formatComparison = useMemo(
    () => computeFormatComparison(filteredPosts),
    [filteredPosts]
  );

  const resetFilters = () =>
    setFilter({
      onlyPreLaunchCta: false,
      format: 'ALL',
      account: 'ALL',
      campaign: 'ALL',
      search: '',
    });

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Tanggal',
      'Ide / Deskripsi Konten',
      'CTA Pre-Launch',
      'Format',
      'Akun',
      'Campaign',
      'Views',
      'Reach',
      'Non-Follower %',
      'Interaksi',
      'ERV %',
      'Profile Visit',
      'Follow',
      'Finding',
      'Evaluation',
      'URL Post',
    ];
    const rows = filteredPosts.map((p) => [
      p.id,
      p.date,
      p.title,
      p.isPreLaunchCta ? 'Ya' : 'Tidak',
      p.format,
      p.account,
      p.campaign,
      p.views,
      p.reach,
      p.nonFollowerPct,
      p.interactions,
      p.ervPct,
      p.profileVisits,
      p.follows,
      p.finding,
      p.evaluation,
      p.postUrl,
    ]);
    downloadCsv('insight-konten-instagram-komik-khoas.csv', headers, rows);
  };

  return (
    <div className="space-y-6">
      {data.meta.dataNotes?.contentFallbackReason && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#92400E]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" strokeWidth={1.75} />
          <span>{data.meta.dataNotes.contentFallbackReason}</span>
        </div>
      )}

      {/* Top Sub-tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sub-halaman Insight Konten"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'instagram'}
            onClick={() => setSubTab('instagram')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'instagram'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Performa Konten Instagram</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'directory'}
            onClick={() => setSubTab('directory')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'directory'
                ? 'bg-[#2563EB] text-white'
                : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <Users2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Direktori Media Partner & KOL</span>
          </button>
        </div>

        {subTab === 'instagram' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenUpsertContent(null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              <span>Input / Update Konten</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Export CSV Konten</span>
            </button>
          </div>
        )}
      </div>

      {subTab === 'instagram' ? (
        <div className="space-y-6">
          {/* Interactive Filter Bar */}
          <Panel className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Quick Toggle: All-Time vs Only CTA Pre-Launch */}
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => setFilter((f) => ({ ...f, onlyPreLaunchCta: false }))}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    !filter.onlyPreLaunchCta
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Semua Konten (All-Time)
                </button>
                <button
                  type="button"
                  onClick={() => setFilter((f) => ({ ...f, onlyPreLaunchCta: true }))}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    filter.onlyPreLaunchCta
                      ? 'bg-[#2563EB] text-white'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  Hanya Konten CTA Pre-Launch
                </button>
              </div>

              {/* Search Input */}
              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                  strokeWidth={1.75}
                />
                <input
                  type="search"
                  value={filter.search}
                  onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value }))}
                  placeholder="Cari judul, ide, atau temuan..."
                  aria-label="Cari konten Instagram"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white py-1.5 pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label htmlFor="filter-format" className="sr-only">
                  Filter Format Konten
                </label>
                <select
                  id="filter-format"
                  value={filter.format}
                  onChange={(e) =>
                    setFilter((f) => ({
                      ...f,
                      format: e.target.value as ContentFilterState['format'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  {FORMAT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'ALL' ? 'Semua Format (Reels, Carousel, Feed)' : `Format: ${opt}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-account" className="sr-only">
                  Filter Akun Post
                </label>
                <select
                  id="filter-account"
                  value={filter.account}
                  onChange={(e) =>
                    setFilter((f) => ({
                      ...f,
                      account: e.target.value as ContentFilterState['account'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  {ACCOUNT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'ALL' ? 'Semua Akun Post' : `Akun: ${opt}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="filter-campaign" className="sr-only">
                  Filter Jenis Campaign
                </label>
                <select
                  id="filter-campaign"
                  value={filter.campaign}
                  onChange={(e) =>
                    setFilter((f) => ({
                      ...f,
                      campaign: e.target.value as ContentFilterState['campaign'],
                    }))
                  }
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                >
                  {CAMPAIGN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'ALL' ? 'Semua Jenis Campaign' : opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Panel>

          {/* 7 Comparative Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {[
              { label: 'Total Konten', value: formatNumber(summary.totalPosts) },
              { label: 'Total Views', value: formatNumber(summary.totalViews) },
              { label: 'Rata-rata Views', value: formatNumber(Math.round(summary.avgViews)) },
              { label: 'Total Reach', value: formatNumber(summary.totalReach) },
              { label: 'Total Interaksi', value: formatNumber(summary.totalInteractions) },
              { label: 'Rata-rata ERV %', value: formatPercent(summary.avgErvPct, 2) },
              { label: 'Total Profile Visit', value: formatNumber(summary.totalProfileVisits) },
            ].map((item) => (
              <Panel key={item.label} className="p-3.5">
                <p className="text-[11px] font-medium text-[#64748B] truncate">{item.label}</p>
                <p className="mt-1 text-lg font-bold text-[#0F172A] tabular-nums">{item.value}</p>
              </Panel>
            ))}
          </div>

          {/* 2-Column Leaderboard & Format Performance */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Left: Top 5 Best Content Leaderboard */}
            <Panel>
              <SectionHeader
                title="Top 5 Konten Terbaik"
                subtitle="Urutkan berdasarkan metrik performa utama"
                action={
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'views', label: 'Views' },
                        { id: 'ervPct', label: 'ERV %' },
                        { id: 'savesShares', label: 'Saves+Shares' },
                        { id: 'profileVisits', label: 'Profile Visit' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLeaderboardSort(opt.id)}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                          leaderboardSort === opt.id
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                }
              />
              <div className="divide-y divide-[#E2E8F0]">
                {topPosts.length === 0 ? (
                  <EmptyState
                    title="Tidak ada konten cocok"
                    description="Ubah filter pencarian untuk menampilkan peringkat konten."
                  />
                ) : (
                  topPosts.map((post, idx) => {
                    const metricValue =
                      leaderboardSort === 'views'
                        ? formatNumber(post.views)
                        : leaderboardSort === 'ervPct'
                          ? formatPercent(post.ervPct, 2)
                          : leaderboardSort === 'savesShares'
                            ? formatNumber(post.saves + post.shares)
                            : formatNumber(post.profileVisits);

                    return (
                      <div
                        key={post.id}
                        className="flex items-start justify-between gap-3 px-5 py-3 hover:bg-[#F8FAFC]"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="mt-0.5 font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                            0{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#0F172A] line-clamp-1">
                              {post.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                              <span>{post.format}</span>
                              <span aria-hidden="true">·</span>
                              <span>{post.account}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{post.date}</span>
                              {post.isPreLaunchCta && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-[#2563EB]">CTA Pre-Launch</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-[#0F172A] tabular-nums">
                            {metricValue}
                          </p>
                          <p className="text-[11px] text-[#64748B] tabular-nums">
                            ERV {formatPercent(post.ervPct, 2)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Panel>

            {/* Right: Performance by Content Format */}
            <Panel>
              <SectionHeader
                title="Performa Berdasarkan Format Konten"
                subtitle="Komparasi rata-rata Views dan ERV % antara Reels, Carousel, dan Feed"
              />
              <div className="p-5">
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={formatComparison}
                      margin={{ top: 10, right: 12, left: -8, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis
                        dataKey="format"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={{ stroke: '#E2E8F0' }}
                        tickLine={false}
                      />
                      <YAxis
                        yAxisId="left"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => formatCompactNumber(Number(v))}
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `${v}%`}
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
                        dataKey="avgViews"
                        name="Rata-rata Views"
                        fill="#2563EB"
                        radius={[4, 4, 0, 0]}
                        barSize={32}
                        isAnimationActive={false}
                      />
                      <Bar
                        yAxisId="right"
                        dataKey="avgErvPct"
                        name="Rata-rata ERV %"
                        fill="#059669"
                        radius={[4, 4, 0, 0]}
                        barSize={32}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-3 grid grid-cols-3 divide-x divide-[#E2E8F0] border-t border-[#E2E8F0] pt-3 text-xs">
                  {formatComparison.map((f) => (
                    <div key={f.format} className="px-3 first:pl-0 last:pr-0">
                      <p className="font-semibold text-[#0F172A]">
                        {f.format}{' '}
                        <span className="font-normal text-[#64748B]">({f.count})</span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                        {formatNumber(f.avgViews)} views · {formatPercent(f.avgErvPct, 2)} ERV
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          </div>

          {/* Detailed Content Table */}
          <Panel>
            <SectionHeader
              title={`Tabel Detail Konten (${filteredPosts.length} entri)`}
              subtitle="Audit metrik, temuan lapangan (finding), evaluasi kreatif, dan tautan langsung postingan Instagram"
            />
            {filteredPosts.length === 0 ? (
              <EmptyState
                title="Tidak ada konten yang sesuai filter"
                description="Atur ulang filter format, akun, campaign, atau kata kunci untuk melihat kembali seluruh konten."
                action={
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
                  >
                    Reset Filter
                  </button>
                }
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Tanggal</th>
                      <th className="px-3 py-2.5 font-medium min-w-[240px]">Ide / Deskripsi Konten</th>
                      <th className="px-3 py-2.5 font-medium whitespace-nowrap">Format & Akun</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Views</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Reach</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Non-Foll %</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Interaksi</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">ERV %</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Prof. Visit</th>
                      <th className="px-3 py-2.5 font-medium text-right whitespace-nowrap">Follow</th>
                      <th className="px-3 py-2.5 font-medium min-w-[190px]">Finding</th>
                      <th className="px-3 py-2.5 font-medium min-w-[190px]">Evaluation</th>
                      <th className="px-3 py-2.5 font-medium text-center whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] bg-white align-top">
                    {filteredPosts.map((post) => (
                      <tr key={post.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-3 text-[#475569] tabular-nums whitespace-nowrap">
                          {post.date}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#0F172A] leading-snug">
                            {post.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span>{post.campaign}</span>
                            {post.isPreLaunchCta && (
                              <span className="inline-flex items-center gap-1 rounded bg-[#EFF6FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                                <Sparkles className="h-2.5 w-2.5" />
                                CTA Pre-Launch
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <div className="font-medium text-[#0F172A]">{post.format}</div>
                          <div className="text-[11px] text-[#64748B]">{post.account}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#0F172A]">
                          {formatNumber(post.views)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                          {formatNumber(post.reach)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#475569]">
                          {formatPercent(post.nonFollowerPct, 1)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                          {formatNumber(post.interactions)}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold tabular-nums text-[#059669]">
                          {formatPercent(post.ervPct, 2)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                          {formatNumber(post.profileVisits)}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[#0F172A]">
                          {formatNumber(post.follows)}
                        </td>
                        <td className="px-3 py-3 text-[#475569] leading-relaxed">
                          {post.finding}
                        </td>
                        <td className="px-3 py-3 text-[#475569] leading-relaxed">
                          {post.evaluation}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenUpsertContent(post)}
                              aria-label={`Edit metrik konten ${post.title}`}
                              className={`inline-flex items-center justify-center rounded-md border p-1.5 transition-colors ${
                                editMode
                                  ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE]'
                                  : 'border-[#E2E8F0] text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]'
                              }`}
                            >
                              <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                            <a
                              href={post.postUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Buka postingan Instagram ${post.title}`}
                              className="inline-flex items-center justify-center rounded-md border border-[#E2E8F0] p-1.5 text-[#475569] hover:border-[#2563EB] hover:text-[#2563EB]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
      ) : (
        /* Sub-tab: Direktori Media Partner & KOL */
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Panel>
            <SectionHeader
              title={`Daftar Media Partner (${contentInsights.mediaPartners.length})`}
              subtitle="Sumber tab LIST MEDIA PARTNER & KOL — saluran distribusi komunitas & media lokal"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Nama Media Partner</th>
                    <th className="px-4 py-2.5 font-medium">Platform</th>
                    <th className="px-4 py-2.5 font-medium">Skema Kerja Sama</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {contentInsights.mediaPartners.map((mp) => (
                    <tr key={mp.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A]">{mp.name}</div>
                        <div className="text-[11px] text-[#64748B]">{mp.audienceReach}</div>
                      </td>
                      <td className="px-4 py-3 text-[#475569] whitespace-nowrap">{mp.platform}</td>
                      <td className="px-4 py-3 text-[#475569]">{mp.scheme}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            mp.status === 'Aktif'
                              ? 'success'
                              : mp.status === 'Terjadwal'
                                ? 'warning'
                                : 'neutral'
                          }
                          showIcon={false}
                        >
                          {mp.status}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel>
            <SectionHeader
              title={`Daftar KOL & Talent (${contentInsights.kolTalents.length})`}
              subtitle="Kreator, ilustrator, dan community leader pendukung kampanye Komik Khoas"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Nama & Kategori</th>
                    <th className="px-4 py-2.5 font-medium">Akun IG</th>
                    <th className="px-4 py-2.5 font-medium">Fokus Konten</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {contentInsights.kolTalents.map((kol) => (
                    <tr key={kol.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A]">{kol.name}</div>
                        <div className="text-[11px] text-[#64748B]">{kol.category}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#2563EB] whitespace-nowrap">
                        {kol.instagramHandle}
                      </td>
                      <td className="px-4 py-3 text-[#475569]">{kol.contentFocus}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          tone={
                            kol.status === 'Confirmed'
                              ? 'success'
                              : kol.status === 'Briefing'
                                ? 'warning'
                                : 'neutral'
                          }
                          showIcon={false}
                        >
                          {kol.status}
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
    </div>
  );
}
