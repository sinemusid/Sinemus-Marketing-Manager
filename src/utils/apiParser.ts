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
  const low = raw.trim().toLowerCase();
  if (low.includes('luar')) return 'Luar Jawa Barat';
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

function isPersisAffiliation(raw: string): boolean {
  const low = raw.trim().toLowerCase();
  if (!low) return false;
  if (
    low.includes('non-persis') ||
    low.includes('non persis') ||
    low.includes('nonpersis') ||
    low.includes('bukan persis')
  ) {
    return false;
  }
  return (
    low.includes('persis') ||
    low.includes('ppi') ||
    low.includes('iaipi') ||
    low.includes('staipi') ||
    low.includes('persatuan islam') ||
    low === 'ya' ||
    low === 'true'
  );
}

function parseDateToIsoYmd(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

  const dmyMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/.exec(s);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const monRaw = dmyMatch[2].toLowerCase();
    const year = dmyMatch[3];
    const monMap: Array<[string, string]> = [
      ['jan', '01'],
      ['feb', '02'],
      ['mar', '03'],
      ['apr', '04'],
      ['mei', '05'],
      ['may', '05'],
      ['jun', '06'],
      ['jul', '07'],
      ['agu', '08'],
      ['aug', '08'],
      ['sep', '09'],
      ['okt', '10'],
      ['oct', '10'],
      ['nov', '11'],
      ['des', '12'],
      ['dec', '12'],
    ];
    const found = monMap.find(([prefix]) => monRaw.startsWith(prefix));
    if (found) return `${year}-${found[1]}-${day}`;
  }
  return null;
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

  // Pre-parse content items FIRST so live IG actuals (CTA & All-Time) and Weekly Tracker M0-M5
  // stay 100% synced even when `marketing.igComparison` is 0 or `marketing.weeklyTracker` is []
  const rawItems = Array.isArray(rawContent.items)
    ? rawContent.items
    : Array.isArray(rawContent.posts)
      ? rawContent.posts
      : null;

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
          const desc = str(rec.deskripsi ?? rec.description);
          const title = str(rec.title ?? rec.judul, idea || desc || `Konten #${idx + 1}`);
          const viewsVal = num(rec.views, 0);
          const interVal = num(rec.totalInteraction ?? rec.interactions, 0);
          const rawErv = num(rec.ervPct ?? rec.erv, 0);
          const computedErvPct = viewsVal > 0 ? (interVal / viewsVal) * 100 : 0;
          const isFractionErv =
            rawErv > 0 && rawErv <= 1 && computedErvPct > 1 && Math.abs(rawErv * 100 - computedErvPct) < 2;
          const ervPct =
            rawErv > 0
              ? Number((isFractionErv ? rawErv * 100 : rawErv).toFixed(2))
              : Number(computedErvPct.toFixed(2));
          const rawDate = str(rec.date ?? rec.tanggal, '-');
          const isoDate = parseDateToIsoYmd(rawDate) ?? rawDate;
          return {
            id: `IG-${str(rec.id ?? rec.rowIndex, String(idx + 1))}`,
            date: isoDate,
            title,
            isPreLaunchCta: Boolean(rec.isPreLaunchCta ?? rec.isCTA),
            format: normalizeFormat(rec.format),
            account: normalizeAccount(rec.akunPost ?? rec.account),
            campaign: normalizeCampaign(
              rec.bentukCampaign ?? rec.campaignType ?? rec.campaign ?? rec.kategori
            ),
            views: viewsVal,
            reach: num(rec.reach, 0),
            nonFollowerPct: Number(num(rec.nonFollowerPct ?? rec.nonFollowerViewPct, 0).toFixed(1)),
            likes: num(rec.likes, 0),
            comments: num(rec.comments, 0),
            saves: num(rec.saves, 0),
            shares: num(rec.shares, 0),
            interactions: interVal,
            ervPct,
            profileVisits: num(rec.profileVisits ?? rec.profileVisit, 0),
            follows: num(rec.follow ?? rec.follows, 0),
            finding: str(rec.finding, '—'),
            evaluation: str(rec.evaluation, '—'),
            postUrl: str(rec.link ?? rec.postUrl, 'https://instagram.com'),
          };
        })
      : fallback.contentInsights.posts;

  const derivedFromLivePosts = rawItems !== null && rawItemsHaveMetrics;
  const liveCtaPosts = posts.filter((p) => p.isPreLaunchCta);
  const derivedAllViews = posts.reduce((s, p) => s + p.views, 0);
  const derivedAllReach = posts.reduce((s, p) => s + p.reach, 0);
  const derivedAllErv =
    posts.length > 0
      ? Number((posts.reduce((s, p) => s + p.ervPct, 0) / posts.length).toFixed(2))
      : 0;
  const derivedCtaViews = liveCtaPosts.reduce((s, p) => s + p.views, 0);
  const derivedCtaReach = liveCtaPosts.reduce((s, p) => s + p.reach, 0);
  const derivedCtaProfVisits = liveCtaPosts.reduce((s, p) => s + p.profileVisits, 0);
  const derivedCtaErv =
    liveCtaPosts.length > 0
      ? Number((liveCtaPosts.reduce((s, p) => s + p.ervPct, 0) / liveCtaPosts.length).toFixed(2))
      : 0;

  // IG actuals: prefer explicit legacy/marketing igComparison if positive, else derive live from content.items, else fallback
  const hasLiveMktIg =
    (positiveNum(mktIg.ctaViews) ?? 0) > 0 || (positiveNum(mktIg.allTimeViews) ?? 0) > 0;
  const viewsCtaActual =
    positiveNum(preIgCta.views) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaViews) : undefined) ??
    (derivedFromLivePosts && derivedCtaViews > 0 ? derivedCtaViews : undefined) ??
    fallback.preLaunch.actuals.viewsCta;
  const ctaContentsActual =
    positiveNum(preIgCta.contentCount) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaCount) : undefined) ??
    (derivedFromLivePosts && liveCtaPosts.length > 0 ? liveCtaPosts.length : undefined) ??
    fallback.preLaunch.actuals.ctaContents;
  const reachCtaActual =
    positiveNum(preIgCta.reach) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaReach) : undefined) ??
    (derivedFromLivePosts && derivedCtaReach > 0 ? derivedCtaReach : undefined) ??
    fallback.preLaunch.actuals.reachCta;
  const profileVisitsCtaActual =
    positiveNum(preIgCta.profileVisits) ??
    (hasLiveMktIg ? positiveNum(mktIg.ctaProfileVisit) : undefined) ??
    (derivedFromLivePosts && derivedCtaProfVisits > 0 ? derivedCtaProfVisits : undefined) ??
    fallback.preLaunch.actuals.profileVisitsCta;
  const allTimeContentsActual =
    positiveNum(preIgAll.contentCount) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeCount) : undefined) ??
    (derivedFromLivePosts && posts.length > 0 ? posts.length : undefined) ??
    fallback.preLaunch.actuals.allTimeContents;
  const allTimeViewsActual =
    positiveNum(preIgAll.views) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeViews) : undefined) ??
    (derivedFromLivePosts && derivedAllViews > 0 ? derivedAllViews : undefined) ??
    fallback.preLaunch.actuals.allTimeViews;
  const allTimeReachActual =
    positiveNum(preIgAll.reach) ??
    (hasLiveMktIg ? positiveNum(mktIg.allTimeReach) : undefined) ??
    (derivedFromLivePosts && derivedAllReach > 0 ? derivedAllReach : undefined) ??
    fallback.preLaunch.actuals.allTimeReach;
  const allTimeErvPct = pctFromFractionOrPct(
    preIgAll.erv ??
      (hasLiveMktIg ? positiveNum(mktIg.allTimeERV) : undefined) ??
      (derivedFromLivePosts && derivedAllErv > 0 ? derivedAllErv : undefined),
    fallback.preLaunch.actuals.allTimeErvPct,
    !derivedFromLivePosts
  );
  const ctaErvPct = pctFromFractionOrPct(
    preIgCta.erv ??
      (hasLiveMktIg ? positiveNum(mktIg.ctaERV) : undefined) ??
      (derivedFromLivePosts && derivedCtaErv > 0 ? derivedCtaErv : undefined),
    fallback.preLaunch.actuals.ctaErvPct,
    !derivedFromLivePosts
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
        `Fokuskan distribusi Story & broadcast WhatsApp pada jam puncak pendaftaran live berdasarkan tren peserta terbaru.`,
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
      : fallback.preLaunch.contributionScenarios.map((def) => ({
          ...def,
          estimatedContentsNeeded:
            avgViewsPerCtaContent > 0
              ? Math.ceil(def.requiredViewsAtTargetRtr / avgViewsPerCtaContent)
              : def.estimatedContentsNeeded,
        }));

  const rawWeeklyList =
    Array.isArray(rawPre.weeklyTracker) && rawPre.weeklyTracker.length > 0
      ? rawPre.weeklyTracker
      : Array.isArray(rawMarketing.weeklyTracker) && rawMarketing.weeklyTracker.length > 0
        ? rawMarketing.weeklyTracker
        : null;

  let weeklyTracker: WeeklyFunnelRow[];
  if (rawWeeklyList) {
    weeklyTracker = rawWeeklyList.map((w, idx) => {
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
    });
  } else if (derivedFromLivePosts || (rawParticipantItems && rawParticipantItems.length > 0)) {
    // Build M0..M5 Weekly Tracker live directly from CTA posts + participant registration dates
    const weekDefs = [
      { code: 'M0', label: 'Minggu 0 (Teaser)', period: '10–15 Nov 2026', start: '2026-10-01', end: '2026-11-15' },
      { code: 'M1', label: 'Minggu 1', period: '16–22 Nov 2026', start: '2026-11-16', end: '2026-11-22' },
      { code: 'M2', label: 'Minggu 2', period: '23–26 Nov 2026', start: '2026-11-23', end: '2026-11-26' },
      { code: 'M3', label: 'Minggu 3', period: '27 Nov–3 Des 2026', start: '2026-11-27', end: '2026-12-03' },
      { code: 'M4', label: 'Minggu 4', period: '4–10 Des 2026', start: '2026-12-04', end: '2026-12-10' },
      { code: 'M5', label: 'Minggu 5 (Hari-H)', period: '11 Des 2026', start: '2026-12-11', end: '2026-12-31' },
    ];
    const buckets = weekDefs.map((w) => ({
      ...w,
      ctaContents: 0,
      viewsCta: 0,
      reachCta: 0,
      profileVisits: 0,
      newRegistrants: 0,
    }));

    const findBucketIdx = (isoYmd: string | null): number => {
      if (!isoYmd) return -1;
      return buckets.findIndex((b) => isoYmd >= b.start && isoYmd <= b.end);
    };

    if (derivedFromLivePosts) {
      for (const p of liveCtaPosts) {
        const bIdx = findBucketIdx(parseDateToIsoYmd(p.date));
        if (bIdx >= 0) {
          buckets[bIdx].ctaContents += 1;
          buckets[bIdx].viewsCta += p.views;
          buckets[bIdx].reachCta += p.reach;
          buckets[bIdx].profileVisits += p.profileVisits;
        }
      }
    } else {
      // Retain fallback weekly IG columns if live posts had 0 metrics
      fallback.preLaunch.weeklyTracker.forEach((fw, i) => {
        if (buckets[i]) {
          buckets[i].ctaContents = fw.ctaContents;
          buckets[i].viewsCta = fw.viewsCta;
          buckets[i].reachCta = fw.reachCta;
          buckets[i].profileVisits = fw.profileVisits;
        }
      });
    }

    if (rawParticipantItems && rawParticipantItems.length > 0) {
      for (const item of rawParticipantItems) {
        const bIdx = findBucketIdx(parseDateToIsoYmd(str(item.tanggal)));
        if (bIdx >= 0) {
          buckets[bIdx].newRegistrants += 1;
        }
      }
    }

    let lastActiveIdx = -1;
    buckets.forEach((b, idx) => {
      if (b.ctaContents > 0 || b.viewsCta > 0 || b.newRegistrants > 0) {
        lastActiveIdx = idx;
      }
    });

    weeklyTracker = buckets.map((b, idx) => ({
      weekCode: b.code,
      label: b.label,
      period: idx === lastActiveIdx ? `${b.period} (Berjalan)` : b.period,
      status:
        idx === lastActiveIdx
          ? 'active'
          : b.ctaContents > 0 || b.viewsCta > 0 || b.newRegistrants > 0
            ? 'completed'
            : 'upcoming',
      ctaContents: b.ctaContents,
      viewsCta: b.viewsCta,
      reachCta: b.reachCta,
      profileVisits: b.profileVisits,
      newRegistrants: b.newRegistrants,
      targetRtrPct,
    }));
  } else {
    weeklyTracker = fallback.preLaunch.weeklyTracker;
  }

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

  // 4. Content Insights (posts already parsed above to keep IG actuals & weekly tracker synced)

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

  // 5B. Time Sessions — aggregate live from `item.sesiWaktu` when `timeSessions` isn't pre-aggregated
  const SESSION_RANGES: Record<'Malam' | 'Sore' | 'Siang' | 'Pagi', string> = {
    Malam: '19.00–24.00 WIB',
    Sore: '15.00–19.00 WIB',
    Siang: '11.00–15.00 WIB',
    Pagi: '05.00–11.00 WIB',
  };
  let sessionDistribution = fallback.participantInsights.sessionDistribution;
  if (Array.isArray(rawParticipants.timeSessions) && rawParticipants.timeSessions.length > 0) {
    sessionDistribution = rawParticipants.timeSessions.map((ts) => {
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
      const session = normalizeSessionName(rawLabel);
      return {
        session,
        timeRange: timeMatch ? `${timeMatch[1]} WIB` : SESSION_RANGES[session],
        count,
        pct,
      };
    });
  } else if (
    rawParticipantItems &&
    rawParticipantItems.some((item) => str(item.sesiWaktu).length > 0)
  ) {
    const sCounts: Record<'Malam' | 'Sore' | 'Siang' | 'Pagi', number> = {
      Malam: 0,
      Pagi: 0,
      Siang: 0,
      Sore: 0,
    };
    for (const item of rawParticipantItems) {
      const rawS = str(item.sesiWaktu);
      if (!rawS) continue;
      const key = normalizeSessionName(rawS);
      sCounts[key] += 1;
    }
    const denom = Math.max(1, rawParticipantItems.length);
    sessionDistribution = (['Malam', 'Pagi', 'Siang', 'Sore'] as const)
      .map((session) => ({
        session,
        timeRange: SESSION_RANGES[session],
        count: sCounts[session],
        pct: Number(((sCounts[session] / denom) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.count - a.count);
  }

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
      '23–29 tahun': 0,
      '30+ tahun': 0,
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
        else if (a <= 29) bracketCounts['23–29 tahun'] += 1;
        else bracketCounts['30+ tahun'] += 1;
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

  // 5D. Region Clusters & Top Cities — read `klasterWilayah` first!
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
        str(item.klasterWilayah ?? item.klaster ?? item.wilayah) ||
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
        str(item.klasterWilayah ?? item.klaster ?? item.wilayah) ||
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
        if (isPersisAffiliation(str(item.afiliasiPersis))) {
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
      affiliationSplit = [];
    }
  }

  const GENERIC_INSTITUTION_NAMES = new Set([
    '-',
    'belum diisi',
    'sekolah',
    'mahasiswa',
    'pelajar',
    'umum',
    'lainnya',
    'tidak ada',
  ]);
  let topInstitutions = fallback.participantInsights.institutionBreakdown.topInstitutions;
  if (Array.isArray(rawParticipants.topInstitutions) && rawParticipants.topInstitutions.length > 0) {
    topInstitutions = rawParticipants.topInstitutions.map((inst) => {
      const rec = isObject(inst) ? inst : {};
      const afStr = str(rec.affiliation, 'Umum');
      return {
        name: str(rec.name, '-'),
        affiliation: (isPersisAffiliation(afStr) ? 'PERSIS/PPI' : 'Umum') as 'PERSIS/PPI' | 'Umum',
        count: num(rec.count, 0),
      };
    });
  } else if (rawParticipantItems && rawParticipantItems.length > 0) {
    const hasRealInstansiField =
      !isInstansiActuallyCluster ||
      rawParticipantItems.some((i) => str(i.sekolah ?? i.asalInstansi).length > 0);
    if (hasRealInstansiField) {
      const instMap = new Map<
        string,
        { displayName: string; count: number; persisVotes: number; umumVotes: number }
      >();
      for (const item of rawParticipantItems) {
        const rawName = str(
          item.sekolah ?? item.asalInstansi ?? (!isInstansiActuallyCluster ? item.instansi : '')
        ).replace(/\s+/g, ' ');
        const normKey = rawName.toLowerCase();
        if (!normKey || GENERIC_INSTITUTION_NAMES.has(normKey)) continue;
        const itemIsPersis =
          isPersisAffiliation(rawName) || isPersisAffiliation(str(item.afiliasiPersis));
        const prev = instMap.get(normKey);
        instMap.set(normKey, {
          displayName: prev?.displayName ?? rawName,
          count: (prev?.count ?? 0) + 1,
          persisVotes: (prev?.persisVotes ?? 0) + (itemIsPersis ? 1 : 0),
          umumVotes: (prev?.umumVotes ?? 0) + (itemIsPersis ? 0 : 1),
        });
      }
      topInstitutions = [...instMap.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 7)
        .map((info) => ({
          name: info.displayName,
          affiliation: (info.persisVotes >= info.umumVotes ? 'PERSIS/PPI' : 'Umum') as
            | 'PERSIS/PPI'
            | 'Umum',
          count: info.count,
        }));
    } else {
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

  const persisAff = affiliationSplit.find((a) => isPersisAffiliation(a.label));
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

  const fmtIdInt = (v: number) => Math.round(v).toLocaleString('id-ID');
  const fmtIdDec = (v: number, digits = 1) => v.toFixed(digits).replace('.', ',');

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
      : rawParticipantItems && rawParticipantItems.length > 0
        ? (() => {
            const invalidEmailCount = Math.max(0, totalRegistrants - validEmailCount);
            const missingAgeCount = auditItems.filter((a) => a.issueType === 'Usia Non-Angka').length;
            const firstCluster = topClusterSorted[0];
            const secondCluster = topClusterSorted[1];
            const umumAff = affiliationSplit.find((a) => !isPersisAffiliation(a.label));
            const firstSession = topSessionSorted[0];
            const secondSession = topSessionSorted[1];
            const topPostByViews = [...posts].sort((a, b) => b.views - a.views)[0];

            return [
              {
                id: 'ai-live-1',
                category: 'Konversi RTR & Kecepatan Pendaftar',
                finding: `Terkumpul ${fmtIdInt(totalRegistrants)} dari target ${fmtIdInt(targetRegistrants)} pendaftar (${fmtIdDec((totalRegistrants / Math.max(1, targetRegistrants)) * 100, 1)}%) dari ${fmtIdInt(viewsCtaActual)} views CTA (${ctaContentsActual} konten), menghasilkan RTR aktual ${fmtIdDec(actualRtrPctLive, 3)}% vs target ${fmtIdDec(targetRtrPct, 2)}%.`,
                action: `Kejar sisa ${fmtIdInt(remainingReg)} pendaftar (wajib ${fmtIdDec(requiredDailyRunRate, 1)}/hari selama ${daysRemaining} hari) dengan memperkuat CTA verbal & Link Sticker IG Story serta kanal ${topTrackedCh?.channel ?? 'Instagram'}${topTrackedCh?.pctOfTracked ? ` (${fmtIdDec(topTrackedCh.pctOfTracked, 1)}% responden terdata)` : ''}.`,
                priority: actualRtrPctLive < targetRtrPct ? 'Tinggi' : 'Sedang',
              },
              {
                id: 'ai-live-2',
                category: 'Dominasi Wilayah & Komunitas',
                finding: `${firstCluster ? `${firstCluster.cluster} menyumbang ${fmtIdDec(firstCluster.pct, 1)}% (${firstCluster.count} org)` : 'Bandung Raya mendominasi'}${secondCluster ? `, diikuti ${secondCluster.cluster} ${fmtIdDec(secondCluster.pct, 1)}% (${secondCluster.count} org)` : ''}. Komposisi afiliasi: ${persisAff ? `Jaringan PERSIS/PPI ${fmtIdDec(persisAff.pct, 1)}% (${persisAff.count} org)` : 'PERSIS/PPI terdata'}${umumAff ? ` vs Umum ${fmtIdDec(umumAff.pct, 1)}% (${umumAff.count} org)` : ''}.`,
                action:
                  'Aktifkan roadshow/grup WA sekolah & kampus di Bandung Raya serta Jawa Barat Non-Bandung (Garut, Sumedang, Cianjur) dengan paket pesan terpisah untuk jaringan PPI/PERSIS dan audiens kampus umum.',
                priority: 'Tinggi',
              },
              {
                id: 'ai-live-3',
                category: 'Jam Puncak & Format Konten',
                finding: `${firstSession ? `Sesi ${firstSession.session} mendominasi ${fmtIdDec(firstSession.pct, 1)}% (${firstSession.count} org)` : 'Jam malam mendominasi'}${secondSession ? `, disusul ${secondSession.session} ${fmtIdDec(secondSession.pct, 1)}% (${secondSession.count} org)` : ''}.${topPostByViews ? ` Konten teratas saat ini (${topPostByViews.format} · ${topPostByViews.account}) mencapai ${fmtIdInt(topPostByViews.views)} views (ERV ${fmtIdDec(topPostByViews.ervPct, 2)}%).` : ''}`,
                action: `Jadwalkan rilis Reels CTA, repost IG Story bertautan form, dan broadcast WhatsApp pada jam ${firstSession?.timeRange ?? '18.00–23.59 WIB'}${secondSession ? ` serta ${secondSession.timeRange}` : ''} untuk memaksimalkan klik saat audiens paling aktif.`,
                priority: 'Sedang',
              },
              {
                id: 'ai-live-4',
                category: 'Kualitas & Kebersihan Data Peserta',
                finding: `Validitas email mencapai ${fmtIdDec(emailValidPct, 1)}% (${validEmailCount}/${totalRegistrants} valid, ${invalidEmailCount} bermasalah) dengan ${duplicateCount} entri duplikat${missingAgeCount > 0 ? ` dan ${missingAgeCount} entri usia kosong/non-angka` : ''}.`,
                action:
                  invalidEmailCount > 0 || duplicateCount > 0
                    ? `Segera verifikasi ${invalidEmailCount} email bermasalah via WhatsApp dan bersihkan ${duplicateCount} entri duplikat sebelum pengiriman tiket/tautan Zoom Pre-Launch.`
                    : missingAgeCount > 0
                      ? `Pertahankan kualitas email 100% & 0 duplikat; lengkapi ${missingAgeCount} data usia kosong saat konfirmasi kehadiran WhatsApp H-3.`
                      : 'Kualitas database peserta sangat bersih (email valid 100% dan 0 duplikat) — siap digunakan untuk blast pengingat H-7, H-3, dan H-1 Pre-Launch.',
                priority: invalidEmailCount > 0 || duplicateCount > 0 ? 'Tinggi' : 'Sedang',
              },
            ];
          })()
        : fallback.participantInsights.dailyRecommendations;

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
