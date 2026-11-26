import type {
  AiFindingCategory,
  AiFindingPriority,
  AiPriorityFinding,
  DashboardPayload,
  QuantitativeDataAction,
  QuantitativePriority,
} from '../types/dashboard';
import {
  computeFormatComparison,
  computePostLaunchSummary,
  computePreLaunchScenarios,
} from './analytics';
import { formatCompactNumber, formatNumber, formatPercent, formatRupiah } from './formatters';
import { formatShortEventDate } from './localEdits';

const VALID_PRIORITIES = new Set<AiFindingPriority>(['Kritis', 'Tinggi', 'Peluang']);

const DONE_STORAGE_PREFIX = 'sinemus_analytics_ai_actions_done_v1_';

export function loadCompletedFindingIds(productId: string): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`${DONE_STORAGE_PREFIX}${productId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, boolean>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCompletedFindingIds(
  productId: string,
  map: Record<string, boolean>
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${DONE_STORAGE_PREFIX}${productId}`, JSON.stringify(map));
  } catch {
    // Ignore storage write errors
  }
}

function normalizeCategory(raw: unknown): AiFindingCategory {
  if (typeof raw !== 'string') return 'Funnel';
  const trimmed = raw.trim();
  if (trimmed === 'Konten' || trimmed === 'Konten IG') return 'Konten';
  if (trimmed === 'Komunitas & Wilayah' || trimmed === 'Peserta & Wilayah') {
    return 'Komunitas & Wilayah';
  }
  if (trimmed === 'Kualitas Data') return 'Kualitas Data';
  return 'Funnel';
}

/**
 * SUB-SECTION 1: Pure real-time quantitative gap & mathematical actions derived strictly from live data.
 * Recalculates immediately whenever live data or edited campaign targets change.
 */
export function generateQuantitativeDataActions(
  data: DashboardPayload
): QuantitativeDataAction[] {
  const { preLaunch, participantInsights } = data;
  const scenarios = computePreLaunchScenarios(preLaunch);
  const preLaunchDateLabel = formatShortEventDate(preLaunch.preLaunchEventIso, '11 Des 2026');

  const targetPendaftar = preLaunch.targets.registrants;
  const totalPendaftar = preLaunch.actuals.registrants;
  const sisaPendaftar = Math.max(0, targetPendaftar - totalPendaftar);
  const daysLeft = Math.max(1, preLaunch.pacingAndDiagnosis.daysRemaining);
  const runRateHarian = Number((sisaPendaftar / daysLeft).toFixed(1));
  const baselineHarian = Number(preLaunch.pacingAndDiagnosis.actualDailyRunRate.toFixed(1));
  const selisihHarian = Number(Math.max(0, runRateHarian - baselineHarian).toFixed(1));

  const regPriority: QuantitativePriority =
    sisaPendaftar === 0
      ? 'Pantau'
      : runRateHarian >= baselineHarian * 2.5
        ? 'Kritis'
        : runRateHarian > baselineHarian
          ? 'Tinggi'
          : 'Pantau';

  // 1. Kebutuhan Sisa Pendaftar
  const item1: QuantitativeDataAction = {
    id: 'quant-sisa-pendaftar',
    title: 'Kebutuhan Sisa Pendaftar',
    priority: regPriority,
    segments:
      sisaPendaftar > 0
        ? [
            { text: 'Mengumpulkan sisa ' },
            { text: `${formatNumber(sisaPendaftar)} pendaftar`, bold: true },
            { text: ` lagi sebelum tanggal launching (${preLaunchDateLabel}) — laju wajib ` },
            { text: `${formatNumber(runRateHarian, 1)} pendaftar/hari`, bold: true },
            { text: ', saat ini baru ' },
            { text: `${formatNumber(baselineHarian, 1)} pendaftar/hari`, bold: true },
            selisihHarian > 0
              ? { text: ' — perlu naik ' }
              : { text: ' — laju sudah melampaui target (' },
            selisihHarian > 0
              ? { text: `+${formatNumber(selisihHarian, 1)} pendaftar/hari`, bold: true }
              : { text: 'On Track', bold: true },
            { text: selisihHarian > 0 ? '.' : ').' },
          ]
        : [
            { text: 'Target ' },
            { text: `${formatNumber(targetPendaftar)} pendaftar`, bold: true },
            { text: ' telah tercapai (aktual ' },
            { text: `${formatNumber(totalPendaftar)} pendaftar`, bold: true },
            { text: ` dengan sisa ${daysLeft} hari menuju ${preLaunchDateLabel}).` },
          ],
  };

  // 2. Gap Efisiensi RTR
  const targetRtr = preLaunch.targets.rtrPct;
  const rtrAktual = scenarios.actualRtrPct;
  const gapRtr = targetRtr - rtrAktual;
  const rtrPriority: QuantitativePriority =
    gapRtr <= 0 ? 'Pantau' : rtrAktual < targetRtr * 0.7 ? 'Kritis' : 'Tinggi';

  const item2: QuantitativeDataAction = {
    id: 'quant-gap-rtr',
    title: 'Gap Efisiensi RTR',
    priority: rtrPriority,
    segments:
      gapRtr > 0
        ? [
            { text: 'Menaikkan RTR (Regist-Through Rate) sebesar ' },
            { text: `+${formatPercent(gapRtr, 3)}`, bold: true },
            { text: ' (dari ' },
            { text: formatPercent(rtrAktual, 3), bold: true },
            { text: ' menuju target ' },
            { text: formatPercent(targetRtr, 2), bold: true },
            { text: ').' },
          ]
        : [
            { text: 'Mempertahankan efisiensi RTR aktual ' },
            { text: formatPercent(rtrAktual, 3), bold: true },
            { text: ' yang telah melampaui target ' },
            { text: formatPercent(targetRtr, 2), bold: true },
            { text: ' (+' },
            { text: formatPercent(Math.abs(gapRtr), 3), bold: true },
            { text: ').' },
          ],
  };

  // 3. Kebutuhan Produksi Konten (Skenario RTR Aktual)
  const sisaViewsAktual = scenarios.scenarioB.remainingViews;
  const avgViewsPerKonten = Math.max(1, Math.round(scenarios.avgViewsPerContent));
  const kontenAtAvg = Math.ceil(sisaViewsAktual / avgViewsPerKonten);
  const kontenAt10k = Math.ceil(sisaViewsAktual / 10000);
  const contentPriority: QuantitativePriority =
    kontenAtAvg >= 35 ? 'Kritis' : kontenAtAvg >= 15 ? 'Tinggi' : 'Pantau';

  const item3: QuantitativeDataAction = {
    id: 'quant-produksi-konten-aktual',
    title: 'Kebutuhan Produksi Konten (Skenario RTR Aktual)',
    priority: contentPriority,
    segments: [
      { text: 'Membuat ' },
      { text: `${formatNumber(kontenAtAvg)} konten IG CTA`, bold: true },
      { text: ' lagi dengan rata-rata ' },
      { text: `${formatNumber(avgViewsPerKonten)} views/konten`, bold: true },
      { text: ' (atau ' },
      { text: `${formatNumber(kontenAt10k)} konten`, bold: true },
      { text: ' jika patokan ' },
      { text: '10.000 views/konten', bold: true },
      { text: ') untuk mencapai sisa pendaftar pada RTR saat ini.' },
    ],
  };

  // 4. Kebutuhan Views IG CTA (Skenario Target RTR)
  const sisaViewsTarget = scenarios.scenarioA.remainingViews;
  const viewsPerHari = Math.ceil(sisaViewsTarget / daysLeft);
  const viewsPriority: QuantitativePriority =
    sisaViewsTarget === 0 ? 'Pantau' : viewsPerHari >= 25000 ? 'Tinggi' : 'Pantau';

  const item4: QuantitativeDataAction = {
    id: 'quant-views-target-rtr',
    title: 'Kebutuhan Views IG CTA (Skenario Target RTR)',
    priority: viewsPriority,
    segments:
      sisaViewsTarget > 0
        ? [
            { text: 'Mengejar kekurangan ' },
            { text: `${formatNumber(sisaViewsTarget)} views IG CTA`, bold: true },
            { text: ' lagi (minimal ' },
            { text: `${formatNumber(viewsPerHari)} views/hari`, bold: true },
            { text: ` hingga hari-H dalam ${daysLeft} hari).` },
          ]
        : [
            { text: 'Target ' },
            { text: `${formatNumber(preLaunch.targets.viewsCta)} views IG CTA`, bold: true },
            { text: ' sudah terlampaui (aktual ' },
            { text: `${formatNumber(preLaunch.actuals.viewsCta)} views`, bold: true },
            { text: ').' },
          ],
  };

  // 5. Audit Kualitas Data Peserta
  const emailIssuesFromAudit = participantInsights.auditItems.filter(
    (item) => item.issueType === 'Email Bermasalah' && !item.resolved
  ).length;
  const emailIssuesFromValidCount = Math.max(
    0,
    participantInsights.kpis.totalRegistrants - participantInsights.kpis.validEmailCount
  );
  const jumlahEmailBermasalah = Math.max(emailIssuesFromAudit, emailIssuesFromValidCount);
  const jumlahDuplikat = Math.max(0, participantInsights.kpis.duplicateCount);
  const auditTotal = jumlahEmailBermasalah + jumlahDuplikat;
  const auditPriority: QuantitativePriority =
    auditTotal >= 5 ? 'Tinggi' : auditTotal > 0 ? 'Pantau' : 'Pantau';

  const item5: QuantitativeDataAction = {
    id: 'quant-audit-peserta',
    title: 'Audit Kualitas Data Peserta',
    priority: auditPriority,
    segments: [
      { text: 'Memverifikasi ' },
      { text: `${formatNumber(jumlahEmailBermasalah)} alamat email bermasalah`, bold: true },
      { text: ' dan membersihkan ' },
      { text: `${formatNumber(jumlahDuplikat)} data pendaftar duplikat`, bold: true },
      { text: ' di sheet peserta.' },
    ],
  };

  return [item1, item2, item3, item4, item5];
}

export function buildLiveDataSummaryForAi(data: DashboardPayload): Record<string, unknown> {
  const { preLaunch, postLaunch, contentInsights, participantInsights } = data;
  const scenarios = computePreLaunchScenarios(preLaunch);
  const postSummary = computePostLaunchSummary(postLaunch);
  const formatComp = computeFormatComparison(contentInsights.posts);

  const topChannel = [...participantInsights.acquisitionChannels]
    .filter((c) => c.channel !== 'Belum Terdata')
    .sort((a, b) => b.count - a.count)[0];
  const untrackedChannel = participantInsights.acquisitionChannels.find(
    (c) => c.channel === 'Belum Terdata'
  );

  return {
    product: data.meta.productName,
    dataAsOf: data.meta.dataAsOf,
    funnel: {
      registrantsActual: preLaunch.actuals.registrants,
      registrantsTarget: preLaunch.targets.registrants,
      remainingRegistrants: scenarios.remainingRegistrants,
      achievementPct: Number(
        (
          (preLaunch.actuals.registrants / Math.max(1, preLaunch.targets.registrants)) *
          100
        ).toFixed(1)
      ),
      daysRemaining: preLaunch.pacingAndDiagnosis.daysRemaining,
      actualDailyRunRate: preLaunch.pacingAndDiagnosis.actualDailyRunRate,
      requiredDailyRunRate: preLaunch.pacingAndDiagnosis.requiredDailyRunRate,
      viewsCtaActual: preLaunch.actuals.viewsCta,
      viewsCtaTarget: preLaunch.targets.viewsCta,
      actualRtrPct: Number(scenarios.actualRtrPct.toFixed(3)),
      targetRtrPct: preLaunch.targets.rtrPct,
      scenarioARemainingContents: scenarios.scenarioA.remainingContents,
      scenarioBRemainingContents: scenarios.scenarioB.remainingContents,
    },
    contentIg: {
      ctaPostsCount: preLaunch.actuals.ctaContents,
      allTimePostsCount: preLaunch.actuals.allTimeContents,
      ctaViews: preLaunch.actuals.viewsCta,
      allTimeViews: preLaunch.actuals.allTimeViews,
      ctaErvPct: Number(preLaunch.actuals.ctaErvPct.toFixed(2)),
      allTimeErvPct: Number(preLaunch.actuals.allTimeErvPct.toFixed(2)),
      avgViewsPerCtaPost: Math.round(scenarios.avgViewsPerContent),
      formatPerformance: formatComp,
    },
    participants: {
      total: participantInsights.kpis.totalRegistrants,
      unique: participantInsights.kpis.uniqueCount,
      duplicates: participantInsights.kpis.duplicateCount,
      emailValidityPct: Number(participantInsights.kpis.emailValidityPct.toFixed(1)),
      topSession: {
        name: participantInsights.kpis.topSessionName,
        pct: Number(participantInsights.kpis.topSessionPct.toFixed(1)),
      },
      regionClusters: participantInsights.regionDistribution.clusters.map((c) => ({
        cluster: c.cluster,
        count: c.count,
        pct: Number(c.pct.toFixed(1)),
      })),
      persisAffiliationPct: Number(participantInsights.kpis.persisAffiliationPct.toFixed(1)),
      topTrackedChannel: topChannel
        ? {
            channel: topChannel.channel,
            count: topChannel.count,
            pctOfTracked:
              topChannel.pctOfTracked !== null
                ? Number(topChannel.pctOfTracked.toFixed(1))
                : null,
          }
        : null,
      untrackedChannelCount: untrackedChannel?.count ?? 0,
      auditIssuesCount: participantInsights.auditItems.length,
    },
    postLaunch: {
      releasedChapters: postSummary.releasedCount,
      totalNetRevenueRp: postSummary.totalNetRevenueRp,
      bepTargetRp: postLaunch.bepCapitalTargetRp,
      bepProgressPct: Number(postSummary.bepProgressPct.toFixed(1)),
    },
  };
}

export function normalizeGeminiFindings(raw: unknown): AiPriorityFinding[] {
  if (!Array.isArray(raw)) return [];
  const normalized: AiPriorityFinding[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const priority = VALID_PRIORITIES.has(obj.priority as AiFindingPriority)
      ? (obj.priority as AiFindingPriority)
      : 'Tinggi';
    const category = normalizeCategory(obj.category);
    const finding = typeof obj.finding === 'string' ? obj.finding.trim() : '';
    const actionsRaw = Array.isArray(obj.actionItems) ? obj.actionItems : [];
    const actionItems = actionsRaw
      .filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
      .map((a) => a.trim())
      .slice(0, 2);

    if (finding && actionItems.length > 0) {
      normalized.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : `tactical-ai-${idx + 1}`,
        priority,
        category,
        finding,
        actionItems,
      });
    }
  });
  return normalized.slice(0, 6);
}

/**
 * SUB-SECTION 2 (Fallback): Smart rule-based tactical recommendations outside pure math gaps.
 * Focuses on creative execution, IG Story/pin comment tactics, WA/PERSIS community broadcasts,
 * Bandung Raya offline activation, and attribution hygiene.
 */
export function generateRuleBasedFindings(data: DashboardPayload): AiPriorityFinding[] {
  const { preLaunch, postLaunch, contentInsights, participantInsights } = data;
  const scenarios = computePreLaunchScenarios(preLaunch);
  const postSummary = computePostLaunchSummary(postLaunch);
  const formatComp = computeFormatComparison(contentInsights.posts);

  const findings: AiPriorityFinding[] = [];

  // 1. Funnel Tactics: Link Sticker IG Story & Pin Komentar
  findings.push({
    id: 'tactical-funnel-cta',
    priority: scenarios.actualRtrPct < preLaunch.targets.rtrPct * 0.7 ? 'Kritis' : 'Tinggi',
    category: 'Funnel',
    finding: `Konversi penonton menjadi pendaftar masih tertahan friksi klik (RTR ${formatPercent(scenarios.actualRtrPct, 3)}), sehingga ajakan daftar di akhir konten belum cukup tanpa jembatan tautan langsung.`,
    actionItems: [
      'Wajibkan Link Sticker pendaftaran di IG Story setiap rilis konten baru dan sematkan (pin) komentar tautan daftar langsung di semua Reels & Carousel CTA.',
      'Uji 2 variasi hook 3 detik pertama yang langsung menonjolkan benefit Pre-Launch (PDF Chapter 1 gratis & akses harga Pre-Sale).',
    ],
  });

  // 2. Konten Tactics: Format Storytelling + Collab Post lintas 3 akun
  const bestErvFormat = [...formatComp]
    .filter((f) => f.count > 0)
    .sort((a, b) => b.avgErvPct - a.avgErvPct)[0];
  const bestViewsFormat = [...formatComp]
    .filter((f) => f.count > 0)
    .sort((a, b) => b.avgViews - a.avgViews)[0];

  findings.push({
    id: 'tactical-content-format',
    priority: preLaunch.actuals.ctaErvPct < preLaunch.actuals.allTimeErvPct * 0.75 ? 'Tinggi' : 'Peluang',
    category: 'Konten',
    finding: `ERV konten CTA (${formatPercent(preLaunch.actuals.ctaErvPct, 2)}) lebih rendah dibanding rata-rata All-Time (${formatPercent(preLaunch.actuals.allTimeErvPct, 2)}), menandakan materi ajakan daftar perlu dikemas lebih organik.`,
    actionItems: [
      bestViewsFormat && bestErvFormat
        ? `Padukan daya jangkau ${bestViewsFormat.format} (avg ${formatCompactNumber(bestViewsFormat.avgViews)} views) dengan pendekatan storytelling ${bestErvFormat.format} (ERV ${formatPercent(bestErvFormat.avgErvPct, 2)}) yang menyelipkan CTA halus di slide/detik penutup.`
        : 'Sisipkan ajakan Pre-Launch di akhir konten relatable/origin story alih-alih poster pengumuman keras.',
      'Aktifkan fitur Collab Post antara @sineasmuslim.id, @madrasahpena, dan @ucupilem agar jangkauan non-follower langsung berlipat ganda.',
    ],
  });

  // 3. Komunitas & Wilayah: Broadcast WA & Jaringan PERSIS/PPI + Jam Puncak
  const persisPct = participantInsights.kpis.persisAffiliationPct;
  findings.push({
    id: 'tactical-community-wa',
    priority: 'Tinggi',
    category: 'Komunitas & Wilayah',
    finding: `Afiliasi PERSIS/PPI menyumbang ${formatPercent(persisPct, 1)} basis peserta dan sesi ${participantInsights.kpis.topSessionName} mencatat ${formatPercent(participantInsights.kpis.topSessionPct, 1)} pendaftaran, namun distribusi WhatsApp masih belum dimaksimalkan.`,
    actionItems: [
      `Jalankan gelombang broadcast WhatsApp ke grup alumni, santri, dan pengurus PPI tepat pada jam puncak ${participantInsights.kpis.topSessionName} dengan skrip pesan siap-teruskan ("Ajak 2 Teman").`,
      'Tunjuk perwakilan santri/mahasiswa di tiap pesantren & kampus utama sebagai koordinator referral kelas.',
    ],
  });

  // 4. Komunitas & Wilayah: Aktivasi Audiens Bandung Raya untuk Event Offline
  const topRegion = [...participantInsights.regionDistribution.clusters].sort(
    (a, b) => b.pct - a.pct
  )[0];
  const bandungPct = topRegion?.pct ?? 62.9;
  const bandungLabel = topRegion?.cluster ?? 'Bandung Raya';

  findings.push({
    id: 'tactical-region-offline',
    priority: 'Peluang',
    category: 'Komunitas & Wilayah',
    finding: `Konsentrasi audiens di ${bandungLabel} mencapai ${formatPercent(bandungPct, 1)} — modal kuat untuk mengisi kehadiran luring Grand Launching & aktivasi komunitas lokal.`,
    actionItems: [
      `Siapkan skema undangan khusus peserta ${bandungLabel} untuk acara offline BCH/O2O lengkap dengan sesi meet-the-creator & pembagian eksklusif Chapter 1.`,
      'Gandeng media partner & KOL komunitas pelajar luar Jawa Barat untuk memperluas akuisisi nasional secara paralel.',
    ],
  });

  // 5. Kualitas Data & Atribusi Kanal
  const untrackedCh = participantInsights.acquisitionChannels.find(
    (c) => c.channel === 'Belum Terdata'
  );
  if (untrackedCh && untrackedCh.count > 0) {
    findings.push({
      id: 'tactical-data-attribution',
      priority: untrackedCh.pctOfTotal > 30 ? 'Tinggi' : 'Peluang',
      category: 'Kualitas Data',
      finding: `Sebanyak ${formatNumber(untrackedCh.count)} pendaftar (${formatPercent(untrackedCh.pctOfTotal, 1)}) belum memiliki catatan sumber kanal informasi, menyulitkan evaluasi efektivitas IG vs WhatsApp.`,
      actionItems: [
        'Jadikan pertanyaan sumber informasi sebagai dropdown wajib di formulir pendaftaran dan bedakan tautan UTM khusus IG Story vs broadcast WhatsApp.',
        'Aktifkan validasi format email otomatis di Google Form agar pengiriman link Live & PDF Chapter 1 tidak gagal kirim.',
      ],
    });
  } else if (postSummary.releasedCount > 0) {
    findings.push({
      id: 'tactical-postlaunch-retention',
      priority: 'Peluang',
      category: 'Funnel',
      finding: `Pasca Launching telah merilis ${postSummary.releasedCount} chapter dengan Net Revenue ${formatRupiah(postSummary.totalNetRevenueRp)}.`,
      actionItems: [
        'Kirim pengingat rilis chapter baru via WhatsApp & email tepat 2 jam sebelum jendela Pre-Sale dibuka untuk menjaga retensi di atas 60%.',
      ],
    });
  }

  return findings.slice(0, 5);
}
