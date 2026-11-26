import { MOCK_KOMIK_KHOAS_DATA } from '../data/mockData';
import type {
  AiDailyRecommendation,
  AuditParticipantItem,
  ChapterRow,
  ContentAccount,
  ContentCampaign,
  ContentFormat,
  ContentPost,
  DailyRegistrationPoint,
  DashboardPayload,
  KolTalent,
  MediaPartner,
  PreLaunchScenarioRow,
  SpreadsheetSource,
  StatusTone,
  WeeklyFunnelRow,
} from '../types/dashboard';

type AnyRecord = Record<string, unknown>;

function isObject(val: unknown): val is AnyRecord {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function num(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^\d.,-]/g, '').replace(',', '.');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function str(val: unknown, fallback = ''): string {
  if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return fallback;
}

function pctFromFractionOrPct(val: unknown, fallback: number, assumeFractionIfLeOne = true): number {
  const n = num(val, Number.NaN);
  if (Number.isNaN(n)) return fallback;
  if (assumeFractionIfLeOne && n > 0 && n <= 1) {
    return Number((n * 100).toFixed(4));
  }
  return n;
}

function formatShortDateId(isoOrLabel: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoOrLabel);
  if (!m) return isoOrLabel;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = Number(m[3]);
  const monthIdx = Number(m[2]) - 1;
  return `${day} ${months[monthIdx] ?? m[2]}`;
}

function normalizeFormat(val: unknown): ContentFormat {
  const up = str(val, 'REELS').toUpperCase();
  if (up.includes('CAROUSEL')) return 'CAROUSEL';
  if (up.includes('FEED') || up.includes('POST')) return 'FEED';
  return 'REELS';
}

function normalizeAccount(val: unknown): ContentAccount {
  const low = str(val, '@sineasmuslim.id').toLowerCase();
  if (low.includes('madrasahpena')) return '@madrasahpena';
  if (low.includes('ucupilem')) return '@ucupilem';
  return '@sineasmuslim.id';
}

function normalizeCampaign(val: unknown): ContentCampaign {
  const up = str(val, 'KONTEN VIRALITAS/RELATABLE').toUpperCase();
  if (up.includes('OFFICIAL')) return 'OFFICIAL ANNOUNCEMENT';
  if (up.includes('ORIGIN')) return 'ORIGIN STORY SERIES';
  if (up.includes('TEAS')) return 'TEASING';
  if (up.includes('MOTION')) return 'MOTION COMIC SERIES';
  return 'KONTEN VIRALITAS/RELATABLE';
}

function normalizeSources(rawSources: unknown, defaults: SpreadsheetSource[]): SpreadsheetSource[] {
  if (Array.isArray(rawSources) && rawSources.length > 0) {
    return rawSources.map((s, idx) => {
      const def = defaults[idx] ?? defaults[0];
      const rec = isObject(s) ? s : {};
      return {
        id: str(rec.id, def.id),
        name: str(rec.name, def.name),
        description: str(rec.description, def.description),
        tabs: Array.isArray(rec.tabs) ? rec.tabs.map(String) : def.tabs,
        url: str(rec.url, def.url),
      };
    });
  }

  if (isObject(rawSources)) {
    return [
      {
        ...defaults[0],
        url: str(rawSources.dashboard, defaults[0].url),
      },
      {
        ...defaults[1],
        url: str(rawSources.timeline, defaults[1].url),
      },
      {
        ...defaults[2],
        url: str(rawSources.participants, defaults[2].url),
      },
    ];
  }

  return defaults;
}

function normalizeSessionName(label: string): 'Malam' | 'Sore' | 'Siang' | 'Pagi' {
  const low = label.toLowerCase();
  if (low.includes('pagi')) return 'Pagi';
  if (low.includes('siang')) return 'Siang';
  if (low.includes('sore')) return 'Sore';
  return 'Malam';
}

function normalizeChannelName(
  raw: string
): 'Instagram' | 'WhatsApp' | 'Rekomendasi Teman' | 'Belum Terdata' {
  const low = raw.toLowerCase();
  if (low === 'ig' || low.includes('instagram')) return 'Instagram';
  if (low === 'wa' || low.includes('whatsapp')) return 'WhatsApp';
  if (low.includes('temen') || low.includes('teman') || low.includes('friend')) {
    return 'Rekomendasi Teman';
  }
  return 'Belum Terdata';
}

function normalizeClusterName(
  raw: string
): 'Bandung Raya' | 'Jawa Barat Non-Bandung' | 'Luar Jawa Barat' {
  const low = raw.toLowerCase();
  if (low.includes('bandung raya')) return 'Bandung Raya';
  if (low.includes('non-bandung') || low.includes('jawa barat') || low.includes('jabar')) {
    return 'Jawa Barat Non-Bandung';
  }
  return 'Luar Jawa Barat';
}

function parseFirstNumberFromText(text: string, fallback: number): number {
  const match = /(\d+(?:[.,]\d+)?)/.exec(text);
  if (!match) return fallback;
  const parsed = Number(match[1].replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function positiveNum(val: unknown): number | undefined {
  const n = num(val, Number.NaN);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function formatIsoDateWib(isoStr: string): string | null {
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Jakarta',
    }).format(dt);
  } catch {
    return null;
  }
}

function normalizeLaunchDateIso(raw: string, defaultTimeOffset: string, fallbackIso: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallbackIso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T${defaultTimeOffset}`;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? fallbackIso : trimmed;
}

/**
 * Normalizes any valid Apps Script API response (wrapped in `response.data` or directly at root,
 * in either legacy Apps Script schema (`meta`/`dashboard`/`content`/`participants`),
 * new Apps Script schema (`updatedAt`/`marketing`/`content`/`participants.items`),
 * or internal DashboardPayload schema) into a complete, type-safe DashboardPayload
 * with per-section fallbacks for missing optional fields.
 */
export function parseDashboardApiResponse(rawJson: unknown): {
  ok: boolean;
  data?: DashboardPayload;
  error?: string;
} {
  if (!isObject(rawJson)) {
    return {
      ok: false,
      error: 'Respons API bukan objek JSON yang valid.',
    };
  }

  if (rawJson.ok === false) {
    return {
      ok: false,
      error: str(rawJson.error || rawJson.message, 'Apps Script mengembalikan status ok: false.'),
    };
  }

  // Unwrap response.data if present, otherwise read directly from root
  const root: AnyRecord = isObject(rawJson.data) ? rawJson.data : rawJson;

  // Check if at least one recognized dashboard section exists
  const hasAnySection =
    isObject(root.meta) ||
    isObject(root.dashboard) ||
    isObject(root.marketing) ||
    isObject(root.preLaunch) ||
    isObject(root.postLaunch) ||
    isObject(root.content) ||
    isObject(root.contentInsights) ||
    isObject(root.participants) ||
    isObject(root.participantInsights);

  if (!hasAnySection) {
    return {
      ok: false,
      error:
        'JSON tidak memuat bagian data dashboard yang dikenali (meta/dashboard/marketing/content/participants).',
    };
  }

  const fallback = structuredClone(MOCK_KOMIK_KHOAS_DATA);

  // If payload is already in internal DashboardPayload shape (has preLaunch & postLaunch at root without nested dashboard/marketing)
  if (
    !isObject(root.dashboard) &&
    !isObject(root.marketing) &&
    isObject(root.preLaunch) &&
    isObject(root.postLaunch)
  ) {
    const mergedMeta = isObject(root.meta)
      ? {
          ...fallback.meta,
          ...root.meta,
          sources: normalizeSources(root.meta.sources, fallback.meta.sources),
        }
      : fallback.meta;

    return {
      ok: true,
      data: {
        meta: mergedMeta,
        preLaunch: { ...fallback.preLaunch, ...(root.preLaunch as Partial<DashboardPayload['preLaunch']>) },
        postLaunch: { ...fallback.postLaunch, ...(root.postLaunch as Partial<DashboardPayload['postLaunch']>) },
        contentInsights: isObject(root.contentInsights)
          ? {
              ...fallback.contentInsights,
              ...(root.contentInsights as Partial<DashboardPayload['contentInsights']>),
            }
          : fallback.contentInsights,
        participantInsights: isObject(root.participantInsights)
          ? {
              ...fallback.participantInsights,
              ...(root.participantInsights as Partial<DashboardPayload['participantInsights']>),
            }
          : fallback.participantInsights,
      },
    };
  }

  // --- Map Live Google Apps Script Schema (both legacy `dashboard` and new `marketing`/`updatedAt`) ---
  const rawMeta = isObject(root.meta) ? root.meta : {};
  const rawDashboard = isObject(root.dashboard) ? root.dashboard : {};
  const rawMarketing = isObject(root.marketing)
    ? root.marketing
    : isObject(rawJson.marketing)
      ? rawJson.marketing
      : {};
  const mktConfig = isObject(rawMarketing.config) ? rawMarketing.config : {};
  const mktKpi = isObject(rawMarketing.kpi) ? rawMarketing.kpi : {};
  const mktIg = isObject(rawMarketing.igComparison) ? rawMarketing.igComparison : {};

  const rawPre = isObject(rawDashboard.preLaunch)
    ? rawDashboard.preLaunch
    : isObject(root.preLaunch)
      ? root.preLaunch
      : {};
  const rawPost = isObject(rawDashboard.postLaunch)
    ? rawDashboard.postLaunch
    : isObject(root.postLaunch)
      ? root.postLaunch
      : {};
  const rawContent = isObject(root.content)
    ? root.content
    : isObject(root.contentInsights)
      ? root.contentInsights
      : {};
  const rawParticipants = isObject(root.participants)
    ? root.participants
    : isObject(root.participantInsights)
      ? root.participantInsights
      : {};
  const pSummary = isObject(rawParticipants.summary) ? rawParticipants.summary : {};
  const rawParticipantItems = Array.isArray(rawParticipants.items)
    ? rawParticipants.items.filter(isObject)
    : null;

  // 1. Meta — read live timestamp from updatedAt (new schema) or meta.syncedAt (legacy schema)
  const syncedAt = str(
    rawMeta.syncedAt ?? rawMeta.generatedAt ?? root.updatedAt ?? rawJson.updatedAt,
    fallback.meta.generatedAt
  );
  const wibDateLabel = formatIsoDateWib(syncedAt);
  const dataAsOfMatch = /^(\d{4}-\d{2}-\d{2})/.exec(syncedAt);
  const dataAsOf =
    wibDateLabel ??
    (dataAsOfMatch
      ? `${formatShortDateId(dataAsOfMatch[1])} ${dataAsOfMatch[1].slice(0, 4)}`
      : str(rawMeta.dataAsOf, fallback.meta.dataAsOf));

  const hasMaskedEmailsInItems =
    rawParticipantItems !== null &&
    rawParticipantItems.some((item) => str(item.email).includes('***'));

  const dataNotes: NonNullable<DashboardPayload['meta']['dataNotes']> = {};

  const meta: DashboardPayload['meta'] = {
    productId: str(rawMeta.productId, fallback.meta.productId),
    productName: str(rawMeta.productName, fallback.meta.productName),
    organization: str(rawMeta.organization, fallback.meta.organization),
    generatedAt: syncedAt,
    dataAsOf,
    maskedContacts:
      typeof rawParticipants.piiMasked === 'boolean'
        ? rawParticipants.piiMasked
        : rawParticipantItems
          ? hasMaskedEmailsInItems
          : fallback.meta.maskedContacts,
    sources: normalizeSources(rawMeta.sources, fallback.meta.sources),
    dataNotes,
  };

  // 2. Pre-Launch & Grand Launch
  const preAssump = isObject(rawPre.assumptions) ? rawPre.assumptions : {};
  const preFunnel = isObject(rawPre.reverseFunnel) ? rawPre.reverseFunnel : {};
  const preLiveSummary = isObject(rawPre.liveSummary) ? rawPre.liveSummary : {};
  const preIgComp = isObject(rawPre.igComparison) ? rawPre.igComparison : {};
  const preIgCta = isObject(preIgComp.ctaPreLaunch) ? preIgComp.ctaPreLaunch : {};
  const preIgAll = isObject(preIgComp.allTime) ? preIgComp.allTime : {};
  const prePacing = isObject(rawPre.pacingAndDiagnosis) ? rawPre.pacingAndDiagnosis : {};
  const preHDay = isObject(rawPre.preLaunchEventEval) ? rawPre.preLaunchEventEval : {};
  const preGL = isObject(rawPre.grandLaunchEval) ? rawPre.grandLaunchEval : {};

  // Pick the first positive live registrant count so an empty marketing.kpi (0) never hides real participants.total (e.g. 75)
  const totalRegistrants =
    positiveNum(preLiveSummary.totalRegistrants) ??
    positiveNum(mktKpi.totalPendaftar) ??
    positiveNum(pSummary.totalPendaftar) ??
    positiveNum(rawParticipants.totalParticipants) ??
    positiveNum(rawParticipants.total) ??
    (rawParticipantItems && rawParticipantItems.length > 0 ? rawParticipantItems.length : undefined) ??
    fallback.preLaunch.actuals.registrants;

  const targetRegistrants =
    positiveNum(preFunnel.requiredRegistrants) ??
    positiveNum(mktConfig.targetPendaftar) ??
    fallback.preLaunch.targets.registrants;

  const targetPreLaunchBuyers =
    positiveNum(preAssump.targetBuyers) ??
    positiveNum(mktConfig.targetPembeli) ??
    fallback.preLaunch.targets.preLaunchBuyers;

  const targetRtrPct = pctFromFractionOrPct(
    preFunnel.targetRtr ?? preAssump.targetRtr ?? prePacing.targetRtr ?? mktConfig.targetRTR,
    fallback.preLaunch.targets.rtrPct,
    true
  );

  // Reverse-funnel views target: prefer explicit legacy funnel target, else compute consistent target from targetRegistrants / targetRTR
  const computedRequiredViews =
    targetRtrPct > 0 ? Math.round(targetRegistrants / (targetRtrPct / 100)) : fallback.preLaunch.targets.viewsCta;
  const targetViewsCta =
    positiveNum(preFunnel.requiredIgViews) ??
    (positiveNum(mktKpi.totalPendaftar) ? positiveNum(mktConfig.targetViewsCTA) : undefined) ??
    computedRequiredViews;

  // IG actuals: use live values if positive (legacy or new marketing.igComparison), else retain per-section fallback
  const hasLiveMktIg =
    (positiveNum(mktIg.ctaViews) ?? 0) > 0 || (positiveNum(mktIg.allTimeViews) ?? 0) > 0;
  const viewsCtaActual =
    positiveNum(preIgCta.views) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaViews) : undefined) ??
    fallback.preLaunch.actuals.viewsCta;
  const ctaContentsActual =
    positiveNum(preIgCta.contentCount) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaCount) : undefined) ??
    fallback.preLaunch.actuals.ctaContents;
  const reachCtaActual =
    positiveNum(preIgCta.reach) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaReach) : undefined) ??
    fallback.preLaunch.actuals.reachCta;
  const profileVisitsCtaActual =
    positiveNum(preIgCta.profileVisits) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaProfileVisit) : undefined) ??
    fallback.preLaunch.actuals.profileVisitsCta;
  const allTimeContentsActual =
    positiveNum(preIgAll.contentCount) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeCount) : undefined) ??
    fallback.preLaunch.actuals.allTimeContents;
  const allTimeViewsActual =
    positiveNum(preIgAll.views) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeViews) : undefined) ??
    fallback.preLaunch.actuals.allTimeViews;
  const allTimeReachActual =
    positiveNum(preIgAll.reach) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeReach) : undefined) ??
    fallback.preLaunch.actuals.allTimeReach;
  const allTimeErvPct = pctFromFractionOrPct(
    preIgAll.erv ?? (hasLiveMktIg ? positiveNum(mktIg.allTimeERV) : undefined),
    fallback.preLaunch.actuals.allTimeErvPct,
    true
  );
  const ctaErvPct = pctFromFractionOrPct(
    preIgCta.erv ?? (hasLiveMktIg ? positiveNum(mktIg.ctaERV) : undefined),
    fallback.preLaunch.actuals.ctaErvPct,
    true
  );

  const preLaunchEventIso = normalizeLaunchDateIso(
    str(rawMeta.preLaunchDate ?? mktConfig.launchDate, ''),
    '19:30:00+07:00',
    fallback.preLaunch.preLaunchEventIso
  );
  const grandLaunchEventIso = normalizeLaunchDateIso(
    str(rawMeta.grandLaunchDate, ''),
    '08:00:00+07:00',
    fallback.preLaunch.grandLaunchEventIso
  );

  // Compute live RTR & pacing dynamically when prePacing isn't supplied by the API
  const liveComputedRtrPct = viewsCtaActual > 0 ? (totalRegistrants / viewsCtaActual) * 100 : 0;
  const actualRtrPctLive = pctFromFractionOrPct(
    positiveNum(prePacing.actualRtr) ?? positiveNum(mktKpi.rtrAktual),
    liveComputedRtrPct,
    true
  );

  const launchMs = new Date(preLaunchEventIso).getTime();
  const refNowMs = !Number.isNaN(new Date(syncedAt).getTime())
    ? new Date(syncedAt).getTime()
    : Date.now();
  const computedDaysRemaining = Number.isFinite(launchMs)
    ? Math.max(1, Math.ceil((launchMs - refNowMs) / (1000 * 60 * 60 * 24)))
    : fallback.preLaunch.pacingAndDiagnosis.daysRemaining;

  const daysRemaining =
    positiveNum(prePacing.remainingDays) ??
    positiveNum(mktKpi.sisaHari) ??
    computedDaysRemaining;

  const uniqueParticipantDates = rawParticipantItems
    ? new Set(rawParticipantItems.map((i) => str(i.tanggal)).filter(Boolean)).size
    : 0;
  const campaignElapsedDays = Math.max(
    1,
    positiveNum(preAssump.campaignDays)
      ? num(preAssump.campaignDays, 26) - daysRemaining
      : uniqueParticipantDates > 0
        ? uniqueParticipantDates
        : fallback.preLaunch.pacingAndDiagnosis.campaignElapsedDays
  );

  const actualDailyRunRate =
    positiveNum(prePacing.actualRunRateDaily) ??
    positiveNum(mktKpi.baselineHarian) ??
    positiveNum(pSummary.rataRataHarian) ??
    Number((totalRegistrants / campaignElapsedDays).toFixed(1));

  const remainingReg = Math.max(0, targetRegistrants - totalRegistrants);
  const requiredDailyRunRate =
    positiveNum(prePacing.requiredRunRateDaily) ??
    positiveNum(preLiveSummary.pacingDailyNeeded) ??
    positiveNum(mktKpi.runRateHarian) ??
    Number((remainingReg / Math.max(1, daysRemaining)).toFixed(1));

  const avgViewsPerCtaContent =
    positiveNum(preIgCta.avgViews) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaAvgViews) : undefined) ??
    (ctaContentsActual > 0
      ? Math.round(viewsCtaActual / ctaContentsActual)
      : fallback.preLaunch.pacingAndDiagnosis.avgViewsPerCtaContent);

  const diagnosisTone: StatusTone =
    actualRtrPctLive >= targetRtrPct
      ? 'success'
      : actualRtrPctLive >= targetRtrPct * 0.7
        ? 'warning'
        : 'danger';

  const rtrFormatted = actualRtrPctLive.toFixed(3).replace('.', ',');
  const targetRtrFormatted = targetRtrPct.toFixed(2).replace('.', ',');
  const computedHeadline =
    diagnosisTone === 'success'
      ? `RTR Aktual (${rtrFormatted}%) sudah ON TRACK terhadap target ${targetRtrFormatted}% — pertahankan momentum konten & distribusi komunitas.`
      : diagnosisTone === 'warning'
        ? `RTR Aktual (${rtrFormatted}%) mendekati target ${targetRtrFormatted}% — optimalkan CTA & distribusi komunitas untuk menutup selisih.`
        : `RTR Aktual (${rtrFormatted}%) masih di bawah target ${targetRtrFormatted}% — bottleneck utama berada pada konversi Views ke Registrasi (CTA & friksi tautan).`;

  const diagnosisNotesRaw = Array.isArray(prePacing.diagnosisNotes)
    ? prePacing.diagnosisNotes
        .map((n) => str(n).replace(/^[•\-*]\s*/, ''))
        .filter(Boolean)
    : [
        `Naikkan RTR dari ${rtrFormatted}% menuju >=${targetRtrFormatted}% dengan CTA verbal & visual di 10 detik awal Reels serta Link Sticker IG Story.`,
        `Kebut run-rate pendaftaran dari ${actualDailyRunRate.toFixed(1).replace('.', ',')}/hari menjadi ${requiredDailyRunRate.toFixed(1).replace('.', ',')}/hari (sisa ${daysRemaining} hari menuju launching) melalui aktivasi komunitas & KOL terkonfirmasi.`,
        `Fokuskan distribusi Story & broadcast WhatsApp di jam puncak pendaftaran Malam (19.00–22.00 WIB) dan Sore (15.00–18.00 WIB).`,
      ];

  const contributionScenarios: PreLaunchScenarioRow[] =
    Array.isArray(rawPre.contributionScenarios) && rawPre.contributionScenarios.length > 0
      ? rawPre.contributionScenarios.map((sc, idx) => {
          const rec = isObject(sc) ? sc : {};
          const def =
            fallback.preLaunch.contributionScenarios[idx] ??
            fallback.preLaunch.contributionScenarios[0];
          const buyers = num(rec.targetBuyers, def.targetBuyers);
          const reqViews = num(rec.requiredViewsIg, def.requiredViewsAtTargetRtr);
          return {
            id: `sc-${idx}`,
            name: str(rec.name, def.name),
            targetBuyers: buyers,
            requiredRegistrants: num(rec.totalRegistrants, def.requiredRegistrants),
            requiredViewsAtTargetRtr: reqViews,
            estimatedContentsNeeded:
              avgViewsPerCtaContent > 0
                ? Math.ceil(reqViews / avgViewsPerCtaContent)
                : def.estimatedContentsNeeded,
            contributionTo500Pct: (buyers / 500) * 100,
            note: def.note,
          };
        })
      : fallback.preLaunch.contributionScenarios;

  const rawWeeklyList =
    Array.isArray(rawPre.weeklyTracker) && rawPre.weeklyTracker.length > 0
      ? rawPre.weeklyTracker
      : Array.isArray(rawMarketing.weeklyTracker) && rawMarketing.weeklyTracker.length > 0
        ? rawMarketing.weeklyTracker
        : null;

  const weeklyTracker: WeeklyFunnelRow[] = rawWeeklyList
    ? rawWeeklyList.map((w, idx) => {
        const rec = isObject(w) ? w : {};
        const weekLabel = str(rec.week ?? rec.minggu, `Minggu ${idx}`);
        const viewsCta = num(rec.viewsCta ?? rec.views, 0);
        const ctaContents = num(rec.ctaContentCount ?? rec.ctaCount, 0);
        return {
          weekCode: str(rec.weekCode, `M${idx}`),
          label: weekLabel,
          period: str(rec.period ?? rec.periode, `Minggu ${idx}`),
          status: viewsCta > 0 || ctaContents > 0 ? 'completed' : 'upcoming',
          ctaContents,
          viewsCta,
          reachCta: num(rec.reachCta ?? rec.reach, 0),
          profileVisits: num(rec.profileVisitsCta ?? rec.profileVisits, 0),
          newRegistrants: num(rec.newRegistrants ?? rec.pendaftar, 0),
          targetRtrPct: pctFromFractionOrPct(rec.targetRtr, targetRtrPct, true),
        };
      })
    : fallback.preLaunch.weeklyTracker;

  const preLaunch: DashboardPayload['preLaunch'] = {
    preLaunchEventIso,
    grandLaunchEventIso,
    targets: {
      viewsCta: targetViewsCta,
      rtrPct: targetRtrPct,
      registrants: targetRegistrants,
      showUpPct: pctFromFractionOrPct(
        preAssump.showUpRate,
        fallback.preLaunch.targets.showUpPct,
        true
      ),
      liveAttendees: num(
        preFunnel.estimatedLiveAttendees,
        Math.round(targetRegistrants * (fallback.preLaunch.targets.showUpPct / 100))
      ),
      blendedConvPct: pctFromFractionOrPct(
        preFunnel.blendedConversion,
        fallback.preLaunch.targets.blendedConvPct,
        true
      ),
      preLaunchBuyers: targetPreLaunchBuyers,
    },
    actuals: {
      registrants: totalRegistrants,
      ctaContents: ctaContentsActual,
      viewsCta: viewsCtaActual,
      reachCta: reachCtaActual,
      profileVisitsCta: profileVisitsCtaActual,
      allTimeContents: allTimeContentsActual,
      allTimeViews: allTimeViewsActual,
      allTimeReach: allTimeReachActual,
      allTimeErvPct,
      ctaErvPct,
    },
    pacingAndDiagnosis: {
      diagnosisHeadline: str(prePacing.diagnosisHeadline, computedHeadline).replace(/^🚨\s*/, ''),
      diagnosisTone,
      tacticalPoints:
        diagnosisNotesRaw.length > 0
          ? diagnosisNotesRaw
          : fallback.preLaunch.pacingAndDiagnosis.tacticalPoints,
      daysRemaining,
      campaignElapsedDays,
      actualDailyRunRate,
      requiredDailyRunRate,
      avgViewsPerCtaContent,
    },
    contributionScenarios,
    weeklyTracker,
    hDayEvaluation: {
      totalRegistrantsCutoff: num(preHDay.totalRegistrantsToDec11, totalRegistrants),
      liveAttendeesActual: num(preHDay.liveAttendeesActual, 0),
      liveBuyersActual: num(preHDay.liveBuyersActual, 0),
      followUpBuyersActual: num(preHDay.followUpBuyersActual, 0),
      targetShowUpRatePct: pctFromFractionOrPct(preAssump.showUpRate, 80, true),
      targetLiveBuyRatePct: pctFromFractionOrPct(preAssump.liveBuyRate, 40, true),
      targetNoShowBuyRatePct: pctFromFractionOrPct(preAssump.noShowBuyRate, 12, true),
      targetBlendedConvPct: pctFromFractionOrPct(preFunnel.blendedConversion, 34.4, true),
    },
    grandLaunchEvaluation: {
      targetFirstBuyers: num(preGL.targetTotalFirstBuyers, 500),
      extraPdfDistribution: num(preGL.extraPdfDistribution, 0),
      totalPdfLinkClicks: num(preGL.totalPdfLinkClicks, 0),
      buyersFromViralPdf: num(preGL.buyersFromViralPdf, 0),
      buyersFromIgDigital: num(preGL.buyersFromIgDigital, 0),
      buyersFromOfflineO2O: num(preGL.buyersFromOfflineO2O, 0),
    },
  };

  // 3. Post-Launch & Simulator
  const postParams = isObject(rawPost.parameters) ? rawPost.parameters : {};
  const postSummary = isObject(rawPost.summary) ? rawPost.summary : {};
  const kalkulator = isObject(rawDashboard.kalkulator) ? rawDashboard.kalkulator : {};
  const kalkAssump = isObject(kalkulator.assumptions) ? kalkulator.assumptions : {};

  const coinRateRp = num(postParams.rupiahPerCoin, fallback.postLaunch.coinRateRp);
  const midtransFeePct = pctFromFractionOrPct(
    postParams.midtransServerFeePct ?? kalkAssump.midtransServerFeePct,
    fallback.postLaunch.midtransFeePct,
    true
  );

  const rawChapters =
    Array.isArray(rawPost.chapters) && rawPost.chapters.length > 0
      ? rawPost.chapters
      : Array.isArray(rawMarketing.chapters) && rawMarketing.chapters.length > 0
        ? rawMarketing.chapters
        : null;

  const chapters: ChapterRow[] = rawChapters
    ? rawChapters.map((ch, idx) => {
        const rec = isObject(ch) ? ch : {};
        const def = fallback.postLaunch.chapters[idx] ?? fallback.postLaunch.chapters[0];
        const chLabel = str(rec.chapter, def.chapterLabel);
        const chNum = parseFirstNumberFromText(chLabel, def.chapterNumber);
        const monthText = str(rec.monthLabel, def.monthLabel);
        const monthNum = parseFirstNumberFromText(monthText, def.monthIndex);
        const clampedMonth = (monthNum === 2 ? 2 : monthNum === 3 ? 3 : 1) as 1 | 2 | 3;
        const aktualBuyers = num(rec.aktualPembeli, 0);
        const totalBuyers = num(
          rec.totalBuyers,
          aktualBuyers > 0 ? aktualBuyers : num(rec.newBuyers, 0) + num(rec.retainedBuyers, 0)
        );
        const statusStr = str(rec.status, '').toLowerCase();
        const isReleased =
          totalBuyers > 0 ||
          num(rec.promoViews, 0) > 0 ||
          (statusStr.includes('rilis') && !statusStr.includes('belum'));

        return {
          chapterNumber: Math.round(chNum),
          chapterLabel: chLabel,
          releaseDate: str(rec.releaseDate, def.releaseDate),
          monthIndex: clampedMonth,
          monthLabel: monthText,
          status: isReleased ? 'released' : 'scheduled',
          promoViews: num(rec.promoViews, 0),
          webClicks: num(rec.webClicks, 0),
          newCh1Readers: num(rec.newCh1Readers, 0),
          newBuyers: num(rec.newBuyers, aktualBuyers),
          retentionBuyers: num(rec.retainedBuyers ?? rec.retentionBuyers, 0),
          tierNewReleaseCount: num(rec.tierNewRelease15, 0),
          tierPreSaleCount: num(rec.tierPreSale7, 0),
          tierRegulerCount: num(rec.tierRegular11, 0),
          targetBuyers: num(rec.targetPembeli ?? postParams.targetReadersPerChapter, 1000),
          prevChapterBuyers: idx === 0 ? 500 : 0,
        };
      })
    : fallback.postLaunch.chapters;

  const rawPreSalePrice = num(mktConfig.hargaKoinPreSale, 0);
  const preSalePriceRp = rawPreSalePrice >= 100 ? Math.round(rawPreSalePrice) : 7 * coinRateRp;

  const postLaunch: DashboardPayload['postLaunch'] = {
    bepCapitalTargetRp: num(postSummary.bepTargetRp, fallback.postLaunch.bepCapitalTargetRp),
    midtransFeePct,
    creatorSharePct: 50,
    sinemusSharePct: 50,
    coinRateRp,
    tierPricesRp: {
      newRelease: 15 * coinRateRp,
      preSale: preSalePriceRp,
      reguler: 11 * coinRateRp,
    },
    chapters,
    defaultSimulator: {
      targetReadersPerMonth: num(
        kalkAssump.targetReadersMonthly,
        fallback.postLaunch.defaultSimulator.targetReadersPerMonth
      ),
      lastMonthReaders: num(
        kalkAssump.prevMonthReaders,
        fallback.postLaunch.defaultSimulator.lastMonthReaders
      ),
      retentionPct: pctFromFractionOrPct(
        kalkAssump.retentionRate,
        fallback.postLaunch.defaultSimulator.retentionPct,
        true
      ),
      cr1Pct: pctFromFractionOrPct(kalkAssump.cr1, fallback.postLaunch.defaultSimulator.cr1Pct, true),
      cr2Pct: pctFromFractionOrPct(kalkAssump.cr2, fallback.postLaunch.defaultSimulator.cr2Pct, true),
      blendedCtrPct: pctFromFractionOrPct(
        kalkAssump.blendedCtr,
        fallback.postLaunch.defaultSimulator.blendedCtrPct,
        true
      ),
      arpuRp: num(kalkAssump.blendedArpu, fallback.postLaunch.defaultSimulator.arpuRp),
      midtransFeePct,
    },
  };

  // 4. Content Insights
  const rawItems = Array.isArray(rawContent.items)
    ? rawContent.items
    : Array.isArray(rawContent.posts)
      ? rawContent.posts
      : null;

  // Guard against empty strategy-definition rows (all 0 views/reach/interactions & empty dates)
  const rawItemsHaveMetrics =
    rawItems !== null &&
    rawItems.some((item) => {
      if (!isObject(item)) return false;
      return (
        num(item.views, 0) > 0 ||
        num(item.reach, 0) > 0 ||
        num(item.totalInteraction ?? item.interactions, 0) > 0 ||
        str(item.date ?? item.tanggal, '').length > 0
      );
    });

  if (rawItems && rawItems.length > 0 && !rawItemsHaveMetrics) {
    dataNotes.contentFallbackReason = `Endpoint Apps Script saat ini mengembalikan ${rawItems.length} baris di "content.items" tanpa tanggal & dengan 0 views/reach (tampaknya membaca tab strategi/definisi kampanye, bukan tab log performa konten IG). Menampilkan data cadangan sementara agar grafik tidak nol.`;
  }

  const posts: ContentPost[] =
    rawItems && rawItemsHaveMetrics
      ? rawItems.map((item, idx) => {
          const rec = isObject(item) ? item : {};
          const idea = str(rec.idea);
          const desc = str(rec.description);
          const title = str(rec.title ?? rec.judul, idea || desc || `Konten #${idx + 1}`);
          const viewsVal = num(rec.views, 0);
          const interVal = num(rec.totalInteraction ?? rec.interactions, 0);
          const rawErv = num(rec.ervPct ?? rec.erv, 0);
          const ervPct =
            rawErv > 0
              ? pctFromFractionOrPct(rawErv, rawErv, rawErv > 0 && rawErv <= 1)
              : viewsVal > 0
                ? Number(((interVal / viewsVal) * 100).toFixed(2))
                : 0;
          return {
            id: `IG-${str(rec.id ?? rec.rowIndex, String(idx + 1))}`,
            date: str(rec.date ?? rec.tanggal, '-'),
            title,
            isPreLaunchCta: Boolean(rec.isPreLaunchCta ?? rec.isCTA),
            format: normalizeFormat(rec.format),
            account: normalizeAccount(rec.account),
            campaign: normalizeCampaign(rec.campaignType ?? rec.campaign ?? rec.kategori),
            views: viewsVal,
            reach: num(rec.reach, 0),
            nonFollowerPct: num(rec.nonFollowerViewPct ?? rec.nonFollowerPct, 0),
            likes: num(rec.likes, 0),
            comments: num(rec.comments, 0),
            saves: num(rec.saves, 0),
            shares: num(rec.shares, 0),
            interactions: interVal,
            ervPct,
            profileVisits: num(rec.profileVisits ?? rec.profileVisit, 0),
            follows: num(rec.follows, 0),
            finding: str(rec.finding, '—'),
            evaluation: str(rec.evaluation, '—'),
            postUrl: str(rec.postUrl, 'https://instagram.com'),
          };
        })
      : fallback.contentInsights.posts;

  const mediaPartners: MediaPartner[] = Array.isArray(rawContent.mediaPartners)
    ? rawContent.mediaPartners.map((mp, idx) => {
        const rec = isObject(mp) ? mp : {};
        return {
          id: `mp-${idx + 1}`,
          name: str(rec.name, `Media Partner ${idx + 1}`),
          platform: str(rec.platform, 'Instagram'),
          scheme: str(rec.role ?? rec.scheme, 'Kolaborasi Publikasi'),
          audienceReach: str(rec.audienceReach, 'Komunitas & Organik'),
          status: 'Aktif',
        };
      })
    : fallback.contentInsights.mediaPartners;

  const kolTalents: KolTalent[] = Array.isArray(rawContent.kols ?? rawContent.kolTalents)
    ? ((rawContent.kols ?? rawContent.kolTalents) as unknown[]).map((k, idx) => {
        const rec = isObject(k) ? k : {};
        return {
          id: `kol-${idx + 1}`,
          name: str(rec.name, `KOL ${idx + 1}`),
          category: str(rec.category, 'Kreator'),
          instagramHandle: str(rec.instagram ?? rec.instagramHandle, '-'),
          contentFocus: str(rec.focus ?? rec.contentFocus, '-'),
          status: 'Confirmed',
        };
      })
    : fallback.contentInsights.kolTalents;

  // 5. Participant Insights — aggregate live from `participants.items` whenever pre-aggregated arrays are absent
  const pKpi = isObject(rawParticipants.kpi) ? rawParticipants.kpi : {};
  const pAgeStats = isObject(rawParticipants.ageStats) ? rawParticipants.ageStats : {};
  const targetTotalReg = preLaunch.targets.registrants || 582;

  // 5A. Daily Trend
  const rawDailyTrend = Array.isArray(rawParticipants.dailyTrend)
    ? rawParticipants.dailyTrend
    : null;
  let dailyTrend: DailyRegistrationPoint[];
  let derivedPeakDate: string | null = null;
  let derivedPeakCount: number | null = null;
  let derivedLast7Days: number | null = null;
  let derivedLatestDateStr: string | null = null;

  if (rawDailyTrend && rawDailyTrend.length > 0) {
    let lastNonZeroIdx = -1;
    rawDailyTrend.forEach((d, idx) => {
      if (isObject(d) && num(d.newCount ?? d.daily, 0) > 0) {
        lastNonZeroIdx = idx;
      }
    });
    dailyTrend = rawDailyTrend.map((d, idx) => {
      const rec = isObject(d) ? d : {};
      const dateStr = str(rec.date, `Hari ${idx + 1}`);
      const totalSteps = Math.max(1, rawDailyTrend.length);
      return {
        date: dateStr,
        label: formatShortDateId(dateStr),
        daily: num(rec.newCount ?? rec.daily, 0),
        cumulative: num(rec.cumulative, 0),
        targetCumulative: Math.round(((idx + 1) / totalSteps) * targetTotalReg),
        isFuture: lastNonZeroIdx >= 0 ? idx > lastNonZeroIdx : false,
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const countsByDate = new Map<string, number>();
    for (const item of rawParticipantItems) {
      const dStr = str(item.tanggal);
      if (!dStr) continue;
      countsByDate.set(dStr, (countsByDate.get(dStr) ?? 0) + 1);
    }
    const sortedDates = [...countsByDate.keys()].sort();
    let runningCum = 0;
    const totalCampaignDays = Math.max(sortedDates.length, 26);
    dailyTrend = sortedDates.map((dStr, idx) => {
      const count = countsByDate.get(dStr) ?? 0;
      runningCum += count;
      if (derivedPeakCount === null || count > derivedPeakCount) {
        derivedPeakCount = count;
        derivedPeakDate = formatShortDateId(dStr);
      }
      return {
        date: dStr,
        label: formatShortDateId(dStr),
        daily: count,
        cumulative: runningCum,
        targetCumulative: Math.round(((idx + 1) / totalCampaignDays) * targetTotalReg),
        isFuture: false,
      };
    });
    derivedLast7Days = dailyTrend.slice(-7).reduce((sum, pt) => sum + pt.daily, 0);
    if (sortedDates.length > 0) {
      const latestDate = sortedDates[sortedDates.length - 1];
      const latestCount = countsByDate.get(latestDate) ?? 0;
      derivedLatestDateStr = `+${latestCount} pendaftar pada ${formatShortDateId(latestDate)}`;
    }
  } else {
    dailyTrend = fallback.participantInsights.dailyTrend;
  }

  // 5B. Time Sessions
  const sessionDistribution =
    Array.isArray(rawParticipants.timeSessions) && rawParticipants.timeSessions.length > 0
      ? rawParticipants.timeSessions.map((ts) => {
          const rec = isObject(ts) ? ts : {};
          const rawLabel = str(rec.label, 'Malam');
          const count = num(rec.count, 0);
          const timeMatch = /\(([^)]+)\)/.exec(rawLabel);
          const pctMatch = /\((\d+(?:[.,]\d+)?)%\)/.exec(str(rec.valueText));
          const pct = pctMatch
            ? Number(pctMatch[1].replace(',', '.'))
            : totalRegistrants > 0
              ? Number(((count / totalRegistrants) * 100).toFixed(1))
              : 0;
          return {
            session: normalizeSessionName(rawLabel),
            timeRange: timeMatch ? `${timeMatch[1]} WIB` : '-',
            count,
            pct,
          };
        })
      : fallback.participantInsights.sessionDistribution;

  // 5C. Age Profile
  let ageProfile = fallback.participantInsights.ageProfile;
  if (Array.isArray(rawParticipants.ageGroups) && rawParticipants.ageGroups.length > 0) {
    ageProfile = {
      averageAge: parseFirstNumberFromText(
        str(pAgeStats.avgAge, ''),
        fallback.participantInsights.ageProfile.averageAge
      ),
      youngestAge: Math.round(
        parseFirstNumberFromText(
          str(pAgeStats.youngest, ''),
          fallback.participantInsights.ageProfile.youngestAge
        )
      ),
      oldestAge: Math.round(
        parseFirstNumberFromText(
          str(pAgeStats.oldest, ''),
          fallback.participantInsights.ageProfile.oldestAge
        )
      ),
      youth15To22Pct: parseFirstNumberFromText(
        str(pAgeStats.mainSegment, '').replace(/15\s*[-–]\s*22/g, ''),
        fallback.participantInsights.ageProfile.youth15To22Pct
      ),
      brackets: rawParticipants.ageGroups.map((ag) => {
        const rec = isObject(ag) ? ag : {};
        return {
          bracket: str(rec.group, '-').replace(/\s*\([^)]*\)/g, ''),
          count: num(rec.count, 0),
          pct: pctFromFractionOrPct(rec.pct, 0, true),
        };
      }),
    };
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const validAges: number[] = [];
    const bracketCounts = {
      '≤ 14 tahun': 0,
      '15–17 tahun': 0,
      '18–22 tahun': 0,
      '23–25 tahun': 0,
      '≥ 26 tahun': 0,
      'Belum Diisi': 0,
    };
    for (const item of rawParticipantItems) {
      const a = num(item.usia, Number.NaN);
      if (!Number.isFinite(a) || a <= 0 || a > 100) {
        bracketCounts['Belum Diisi'] += 1;
      } else {
        validAges.push(a);
        if (a <= 14) bracketCounts['≤ 14 tahun'] += 1;
        else if (a <= 17) bracketCounts['15–17 tahun'] += 1;
        else if (a <= 22) bracketCounts['18–22 tahun'] += 1;
        else if (a <= 25) bracketCounts['23–25 tahun'] += 1;
        else bracketCounts['≥ 26 tahun'] += 1;
      }
    }
    const denom = Math.max(1, rawParticipantItems.length);
    const youthCount = bracketCounts['15–17 tahun'] + bracketCounts['18–22 tahun'];
    ageProfile = {
      averageAge:
        validAges.length > 0
          ? Number((validAges.reduce((s, v) => s + v, 0) / validAges.length).toFixed(1))
          : fallback.participantInsights.ageProfile.averageAge,
      youngestAge:
        validAges.length > 0
          ? Math.min(...validAges)
          : fallback.participantInsights.ageProfile.youngestAge,
      oldestAge:
        validAges.length > 0
          ? Math.max(...validAges)
          : fallback.participantInsights.ageProfile.oldestAge,
      youth15To22Pct: Number(((youthCount / denom) * 100).toFixed(1)),
      brackets: Object.entries(bracketCounts)
        .filter(([, count]) => count > 0)
        .map(([bracket, count]) => ({
          bracket,
          count,
          pct: Number(((count / denom) * 100).toFixed(1)),
        })),
    };
  }

  // 5D. Region Clusters & Top Cities
  const CLUSTER_LABELS = new Set(['bandung raya', 'jawa barat non-bandung', 'luar jawa barat']);
  const isInstansiActuallyCluster =
    rawParticipantItems !== null &&
    rawParticipantItems.length > 0 &&
    rawParticipantItems.every((item) => {
      const v = str(item.instansi).toLowerCase();
      return !v || CLUSTER_LABELS.has(v);
    });

  let regionClusters = fallback.participantInsights.regionDistribution.clusters;
  if (Array.isArray(rawParticipants.regionClusters) && rawParticipants.regionClusters.length > 0) {
    regionClusters = rawParticipants.regionClusters.map((rc) => {
      const rec = isObject(rc) ? rc : {};
      return {
        cluster: normalizeClusterName(str(rec.cluster, 'Bandung Raya')),
        count: num(rec.count, 0),
        pct: pctFromFractionOrPct(rec.pct, 0, true),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const clusterCounts: Record<'Bandung Raya' | 'Jawa Barat Non-Bandung' | 'Luar Jawa Barat', number> = {
      'Bandung Raya': 0,
      'Jawa Barat Non-Bandung': 0,
      'Luar Jawa Barat': 0,
    };
    for (const item of rawParticipantItems) {
      const rawCluster =
        str(item.klaster ?? item.wilayah) ||
        (isInstansiActuallyCluster ? str(item.instansi) : '') ||
        str(item.kota, 'Bandung Raya');
      const key = normalizeClusterName(rawCluster);
      clusterCounts[key] += 1;
    }
    const denom = Math.max(1, rawParticipantItems.length);
    regionClusters = (
      ['Bandung Raya', 'Jawa Barat Non-Bandung', 'Luar Jawa Barat'] as const
    ).map((cluster) => ({
      cluster,
      count: clusterCounts[cluster],
      pct: Number(((clusterCounts[cluster] / denom) * 100).toFixed(1)),
    }));
  }

  let topCities = fallback.participantInsights.regionDistribution.topCities;
  if (Array.isArray(rawParticipants.topCities) && rawParticipants.topCities.length > 0) {
    topCities = rawParticipants.topCities.slice(0, 8).map((c) => {
      const rec = isObject(c) ? c : {};
      return {
        city: str(rec.city, '-'),
        cluster: str(rec.cluster, '-'),
        count: num(rec.count, 0),
        pct: pctFromFractionOrPct(rec.pct, 0, true),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const cityMap = new Map<string, { cluster: string; count: number }>();
    for (const item of rawParticipantItems) {
      const city = str(item.kota, 'Lainnya');
      const cluster = normalizeClusterName(
        str(item.klaster ?? item.wilayah) ||
          (isInstansiActuallyCluster ? str(item.instansi) : '') ||
          city
      );
      const prev = cityMap.get(city);
      cityMap.set(city, { cluster, count: (prev?.count ?? 0) + 1 });
    }
    const denom = Math.max(1, rawParticipantItems.length);
    topCities = [...cityMap.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 8)
      .map(([city, info]) => ({
        city,
        cluster: info.cluster,
        count: info.count,
        pct: Number(((info.count / denom) * 100).toFixed(1)),
      }));
  }

  // 5E. Education Levels, Affiliations & Top Schools/Institutions
  const isAfiliasiActuallyEducation =
    rawParticipantItems !== null &&
    rawParticipantItems.length > 0 &&
    rawParticipantItems.some((item) => {
      const v = str(item.afiliasiPersis).toLowerCase();
      return v.includes('pelajar') || v.includes('mahasiswa') || v.includes('pekerja');
    });

  let educationLevels = fallback.participantInsights.institutionBreakdown.educationLevels;
  if (Array.isArray(rawParticipants.educationLevels) && rawParticipants.educationLevels.length > 0) {
    educationLevels = rawParticipants.educationLevels.map((el) => {
      const rec = isObject(el) ? el : {};
      return {
        level: str(rec.level, '-'),
        count: num(rec.count, 0),
        pct: pctFromFractionOrPct(rec.pct, 0, true),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const eduMap = new Map<string, number>();
    for (const item of rawParticipantItems) {
      const level = str(
        item.jenjang ?? item.pendidikan ?? (isAfiliasiActuallyEducation ? item.afiliasiPersis : ''),
        'Belum Diisi'
      );
      eduMap.set(level, (eduMap.get(level) ?? 0) + 1);
    }
    const denom = Math.max(1, rawParticipantItems.length);
    educationLevels = [...eduMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([level, count]) => ({
        level,
        count,
        pct: Number(((count / denom) * 100).toFixed(1)),
      }));
  }

  let affiliationSplit = fallback.participantInsights.institutionBreakdown.affiliationSplit;
  if (Array.isArray(rawParticipants.affiliations) && rawParticipants.affiliations.length > 0) {
    affiliationSplit = rawParticipants.affiliations.map((af) => {
      const rec = isObject(af) ? af : {};
      return {
        label: str(rec.group, '-'),
        count: num(rec.count, 0),
        pct: pctFromFractionOrPct(rec.pct, 0, true),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    if (!isAfiliasiActuallyEducation) {
      let persisCount = 0;
      let umumCount = 0;
      for (const item of rawParticipantItems) {
        const af = str(item.afiliasiPersis).toLowerCase();
        if (af.includes('persis') || af.includes('ppi') || af === 'ya' || af === 'true') {
          persisCount += 1;
        } else {
          umumCount += 1;
        }
      }
      const denom = Math.max(1, rawParticipantItems.length);
      affiliationSplit = [
        {
          label: 'Jaringan PERSIS / PPI',
          count: persisCount,
          pct: Number(((persisCount / denom) * 100).toFixed(1)),
        },
        {
          label: 'Umum / Non-PERSIS',
          count: umumCount,
          pct: Number(((umumCount / denom) * 100).toFixed(1)),
        },
      ];
    } else {
      // Do NOT render contradictory demo counts (33+37=70) next to live 75 participants
      affiliationSplit = [];
    }
  }

  let topInstitutions = fallback.participantInsights.institutionBreakdown.topInstitutions;
  if (Array.isArray(rawParticipants.topInstitutions) && rawParticipants.topInstitutions.length > 0) {
    topInstitutions = rawParticipants.topInstitutions.map((inst) => {
      const rec = isObject(inst) ? inst : {};
      const afStr = str(rec.affiliation, 'Umum').toLowerCase();
      return {
        name: str(rec.name, '-'),
        affiliation: (afStr.includes('persis') || afStr.includes('ppi') ? 'PERSIS/PPI' : 'Umum') as
          | 'PERSIS/PPI'
          | 'Umum',
        count: num(rec.count, 0),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const hasRealInstansiField =
      !isInstansiActuallyCluster ||
      rawParticipantItems.some((i) => str(i.sekolah ?? i.asalInstansi).length > 0);
    if (hasRealInstansiField) {
      const instMap = new Map<string, { count: number; isPersis: boolean }>();
      for (const item of rawParticipantItems) {
        const name = str(
          item.sekolah ?? item.asalInstansi ?? (!isInstansiActuallyCluster ? item.instansi : '')
        );
        if (!name || name === '-' || name.toLowerCase() === 'belum diisi') continue;
        const low = `${name} ${str(item.afiliasiPersis)}`.toLowerCase();
        const isPersis = low.includes('persis') || low.includes('ppi') || low.includes('staipi');
        const prev = instMap.get(name);
        instMap.set(name, { count: (prev?.count ?? 0) + 1, isPersis: prev?.isPersis || isPersis });
      }
      topInstitutions = [...instMap.entries()]
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 7)
        .map(([name, info]) => ({
          name,
          affiliation: (info.isPersis ? 'PERSIS/PPI' : 'Umum') as 'PERSIS/PPI' | 'Umum',
          count: info.count,
        }));
    } else {
      // Do NOT show fake demo schools when live Apps Script hasn't mapped school/campus names yet
      topInstitutions = [];
      dataNotes.institutionFallbackReason =
        'Kolom "instansi" & "afiliasiPersis" dari endpoint Apps Script saat ini berisi Klaster Wilayah dan Jenjang Pendidikan (bukan nama sekolah/kampus & status PERSIS). Perbaiki indeks kolom di skrip Apps Script agar Top Sekolah & Afiliasi PERSIS tampil otomatis dari sheet.';
    }
  }

  // 5F. Acquisition Channels
  let acquisitionChannels = fallback.participantInsights.acquisitionChannels;
  if (
    Array.isArray(rawParticipants.acquisitionChannels) &&
    rawParticipants.acquisitionChannels.length > 0
  ) {
    acquisitionChannels = rawParticipants.acquisitionChannels.map((ch) => {
      const rec = isObject(ch) ? ch : {};
      const mappedName = normalizeChannelName(str(rec.channel, 'Belum Terdata'));
      return {
        channel: mappedName,
        count: num(rec.count, 0),
        pctOfTotal: pctFromFractionOrPct(rec.pctTotal, 0, true),
        pctOfTracked:
          mappedName === 'Belum Terdata'
            ? null
            : pctFromFractionOrPct(rec.pctRecorded, 0, true),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const chCounts: Record<'Instagram' | 'WhatsApp' | 'Rekomendasi Teman' | 'Belum Terdata', number> = {
      Instagram: 0,
      WhatsApp: 0,
      'Rekomendasi Teman': 0,
      'Belum Terdata': 0,
    };
    for (const item of rawParticipantItems) {
      const ch = normalizeChannelName(str(item.kanal, 'Belum Terdata'));
      chCounts[ch] += 1;
    }
    const denom = Math.max(1, rawParticipantItems.length);
    const trackedDenom = Math.max(1, denom - chCounts['Belum Terdata']);
    acquisitionChannels = (
      ['Instagram', 'WhatsApp', 'Rekomendasi Teman', 'Belum Terdata'] as const
    ).map((channel) => ({
      channel,
      count: chCounts[channel],
      pctOfTotal: Number(((chCounts[channel] / denom) * 100).toFixed(1)),
      pctOfTracked:
        channel === 'Belum Terdata'
          ? null
          : Number(((chCounts[channel] / trackedDenom) * 100).toFixed(1)),
    }));
  }

  // 5G. Audit Items & Email/Duplicate Integrity
  let auditItems: AuditParticipantItem[];
  if (Array.isArray(rawParticipants.auditIssues)) {
    auditItems = rawParticipants.auditIssues.map((ai, idx) => {
      const rec = isObject(ai) ? ai : {};
      const emailStatus = str(rec.emailStatus, 'Valid');
      const dupStatus = str(rec.duplicateStatus, 'Unik');
      const ageGrp = str(rec.ageGroup, '');
      let issueType: AuditParticipantItem['issueType'] = 'Usia Non-Angka';
      if (!emailStatus.toLowerCase().includes('valid')) {
        issueType = 'Email Bermasalah';
      } else if (dupStatus.toLowerCase().includes('duplikat')) {
        issueType = 'Data Duplikat';
      }
      const emailVal = str(rec.email, '-');
      const waVal = str(rec.whatsapp, '-');
      return {
        id: `AUD-LIVE-${str(rec.row, String(idx + 1))}`,
        registeredAt: `Baris #${str(rec.row, String(idx + 1))}`,
        name: str(rec.name, '-'),
        issueType,
        emailMasked: emailVal,
        emailFull: emailVal,
        whatsappMasked: waVal,
        whatsappFull: waVal,
        rawAge: ageGrp || '-',
        followUpNote: str(rec.note, 'Perlu verifikasi admin'),
        resolved: false,
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    auditItems = [];
    rawParticipantItems.forEach((item, idx) => {
      const emailStatus = str(item.statusEmail, 'Valid');
      const dupStatus = str(item.duplikat, 'Unik');
      const rawAgeVal = item.usia;
      const ageNum = num(rawAgeVal, Number.NaN);
      const isEmailBad = !emailStatus.toLowerCase().includes('valid');
      const isDup = dupStatus.toLowerCase().includes('duplikat');
      const isAgeBad = !Number.isFinite(ageNum) || ageNum <= 0;

      if (isEmailBad || isDup || isAgeBad) {
        const emailVal = str(item.email, '-');
        const waVal = str(item.whatsapp, '-');
        auditItems.push({
          id: `AUD-ITEM-${idx + 1}`,
          registeredAt: str(item.tanggal, `Baris #${idx + 1}`),
          name: str(item.nama, '-'),
          issueType: isEmailBad
            ? 'Email Bermasalah'
            : isDup
              ? 'Data Duplikat'
              : 'Usia Non-Angka',
          emailMasked: emailVal,
          emailFull: emailVal,
          whatsappMasked: waVal,
          whatsappFull: waVal,
          rawAge: rawAgeVal === '' || rawAgeVal === null || rawAgeVal === undefined ? 'Kosong' : String(rawAgeVal),
          followUpNote: isEmailBad
            ? 'Verifikasi format email via WhatsApp peserta'
            : isDup
              ? 'Gabungkan atau hapus entri duplikat di sheet'
              : 'Lengkapi data usia peserta bila diperlukan',
          resolved: false,
        });
      }
    });
  } else {
    auditItems = fallback.participantInsights.auditItems;
  }

  const dailyRecommendations: AiDailyRecommendation[] =
    Array.isArray(rawParticipants.aiInsights) && rawParticipants.aiInsights.length > 0
      ? rawParticipants.aiInsights.map((ins, idx) => {
          const rec = isObject(ins) ? ins : {};
          return {
            id: `ai-${idx + 1}`,
            category: str(rec.topic, `Temuan ${idx + 1}`),
            finding: str(rec.finding, '-'),
            action: str(rec.recommendation, '-'),
            priority: idx < 2 ? 'Tinggi' : 'Sedang',
          };
        })
      : fallback.participantInsights.dailyRecommendations;

  const persisAff = affiliationSplit.find((a) => a.label.toLowerCase().includes('persis'));
  const topSessionSorted = [...sessionDistribution].sort((a, b) => b.count - a.count);
  const peakText = str(pKpi.peakDayText, '');
  const peakMatch = /^([^(]+)\((\d+)/.exec(peakText);
  const uniqueMatch = /(\d+)\s*\((\d+)\s*Duplikat/i.exec(str(pKpi.uniqueVsDupNote, ''));
  const dupSummaryMatch = /(\d+)\s*Entri Duplikat/i.exec(str(pSummary.duplikatText, ''));
  const uniqueSummaryMatch = /(\d+)\s*Pendaftar Unik/i.exec(str(pSummary.duplikatText, ''));
  const last7Match = /(\d+)/.exec(str(pKpi.last7DaysNote, ''));

  const emailSummaryPctMatch = /\((\d+(?:[.,]\d+)?)%\)/.exec(str(pSummary.emailValidText, ''));
  const emailSummaryCountMatch = /^(\d+)\s*\//.exec(str(pSummary.emailValidText, ''));
  const emailValidPct = emailSummaryPctMatch
    ? Number(emailSummaryPctMatch[1].replace(',', '.'))
    : parseFirstNumberFromText(
        str(pKpi.validEmailText, ''),
        rawParticipantItems
          ? Number(
              (
                (rawParticipantItems.filter((i) =>
                  str(i.statusEmail, 'Valid').toLowerCase().includes('valid')
                ).length /
                  Math.max(1, rawParticipantItems.length)) *
                100
              ).toFixed(1)
            )
          : fallback.participantInsights.kpis.emailValidityPct
      );
  const validEmailCount = emailSummaryCountMatch
    ? Number(emailSummaryCountMatch[1])
    : Math.round((emailValidPct / 100) * totalRegistrants);

  const duplicateCount = uniqueMatch
    ? Number(uniqueMatch[2])
    : dupSummaryMatch
      ? Number(dupSummaryMatch[1])
      : rawParticipantItems
        ? rawParticipantItems.filter((i) => str(i.duplikat, 'Unik').toLowerCase().includes('duplikat'))
            .length
        : 0;

  const uniqueCount = uniqueMatch
    ? Number(uniqueMatch[1])
    : uniqueSummaryMatch
      ? Number(uniqueSummaryMatch[1])
      : Math.max(0, totalRegistrants - duplicateCount);

  const topClusterSorted = [...regionClusters].sort((a, b) => b.count - a.count);
  const topRegionDerived = topClusterSorted[0]
    ? `${topClusterSorted[0].cluster} (${topClusterSorted[0].pct.toFixed(1).replace('.', ',')}%)`
    : fallback.participantInsights.kpis.regionDominanceLabel;

  const topTrackedCh = [...acquisitionChannels]
    .filter((c) => c.channel !== 'Belum Terdata')
    .sort((a, b) => b.count - a.count)[0];
  const topChannelDerived =
    topTrackedCh && topTrackedCh.pctOfTracked !== null
      ? `${topTrackedCh.channel} (${topTrackedCh.pctOfTracked.toFixed(1).replace('.', ',')}%)`
      : fallback.participantInsights.kpis.primaryChannelLabel;

  const participantInsights: DashboardPayload['participantInsights'] = {
    kpis: {
      totalRegistrants,
      latestRegistrantNote: str(
        pKpi.latestRegistrantsNote,
        derivedLatestDateStr ?? fallback.participantInsights.kpis.latestRegistrantNote
      ),
      avgPerDay:
        positiveNum(pSummary.rataRataHarian) ??
        parseFirstNumberFromText(str(pKpi.avgPerDayText, ''), actualDailyRunRate),
      last7DaysTotal: last7Match
        ? Number(last7Match[1])
        : derivedLast7Days ?? fallback.participantInsights.kpis.last7DaysTotal,
      peakDayDate: peakMatch
        ? peakMatch[1].trim()
        : derivedPeakDate ?? fallback.participantInsights.kpis.peakDayDate,
      peakDayCount: peakMatch
        ? Number(peakMatch[2])
        : derivedPeakCount ?? fallback.participantInsights.kpis.peakDayCount,
      uniqueCount,
      duplicateCount,
      topSessionName: topSessionSorted[0]?.session ?? fallback.participantInsights.kpis.topSessionName,
      topSessionPct: topSessionSorted[0]?.pct ?? fallback.participantInsights.kpis.topSessionPct,
      regionDominanceLabel: str(pKpi.topRegionNote, topRegionDerived).replace(
        /^Dominasi Wilayah:\s*/i,
        ''
      ),
      persisAffiliationPct:
        persisAff?.pct ??
        parseFirstNumberFromText(
          str(pKpi.persisAffiliationText, ''),
          fallback.participantInsights.kpis.persisAffiliationPct
        ),
      persisAffiliationCount:
        persisAff?.count ?? fallback.participantInsights.kpis.persisAffiliationCount,
      primaryChannelLabel: str(pKpi.topChannelNote, topChannelDerived).replace(
        /^Kanal Utama:\s*/i,
        ''
      ),
      emailValidityPct: emailValidPct,
      validEmailCount,
    },
    dailyTrend,
    sessionDistribution,
    broadcastRecommendation:
      topSessionSorted.length >= 2
        ? `Prioritaskan posting Reels CTA, IG Story link, dan broadcast WhatsApp pada sesi ${topSessionSorted[0].session} (${topSessionSorted[0].pct.toFixed(1)}%) serta ${topSessionSorted[1].session} (${topSessionSorted[1].pct.toFixed(1)}%).`
        : fallback.participantInsights.broadcastRecommendation,
    ageProfile,
    regionDistribution: {
      clusters: regionClusters,
      topCities,
    },
    institutionBreakdown: {
      educationLevels,
      affiliationSplit,
      topInstitutions,
    },
    acquisitionChannels,
    auditItems,
    dailyRecommendations,
  };

  return {
    ok: true,
    data: {
      meta,
      preLaunch,
      postLaunch,
      contentInsights: {
        posts,
        mediaPartners,
        kolTalents,
      },
      participantInsights,
    },
  };
}
