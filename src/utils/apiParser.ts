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

/**
 * Normalizes any valid Apps Script API response (wrapped in `response.data` or directly at root,
 * in either live Apps Script schema or internal DashboardPayload schema) into a complete,
 * type-safe DashboardPayload with per-section fallbacks for missing optional fields.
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
    isObject(root.preLaunch) ||
    isObject(root.postLaunch) ||
    isObject(root.content) ||
    isObject(root.contentInsights) ||
    isObject(root.participants) ||
    isObject(root.participantInsights);

  if (!hasAnySection) {
    return {
      ok: false,
      error: 'JSON tidak memuat bagian data dashboard yang dikenali (meta/dashboard/content/participants).',
    };
  }

  const fallback = structuredClone(MOCK_KOMIK_KHOAS_DATA);

  // If payload is already in internal DashboardPayload shape (has preLaunch & postLaunch at root without nested dashboard)
  if (!isObject(root.dashboard) && isObject(root.preLaunch) && isObject(root.postLaunch)) {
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

  // --- Map Live Google Apps Script Schema (`meta`, `dashboard`, `content`, `participants`) ---
  const rawMeta = isObject(root.meta) ? root.meta : {};
  const rawDashboard = isObject(root.dashboard) ? root.dashboard : {};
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

  // 1. Meta
  const syncedAt = str(rawMeta.syncedAt, str(rawMeta.generatedAt, fallback.meta.generatedAt));
  const dataAsOfMatch = /^(\d{4}-\d{2}-\d{2})/.exec(syncedAt);
  const dataAsOf = dataAsOfMatch
    ? `${formatShortDateId(dataAsOfMatch[1])} ${dataAsOfMatch[1].slice(0, 4)}`
    : str(rawMeta.dataAsOf, fallback.meta.dataAsOf);

  const meta: DashboardPayload['meta'] = {
    productId: str(rawMeta.productId, fallback.meta.productId),
    productName: str(rawMeta.productName, fallback.meta.productName),
    organization: str(rawMeta.organization, fallback.meta.organization),
    generatedAt: syncedAt,
    dataAsOf,
    maskedContacts:
      typeof rawParticipants.piiMasked === 'boolean'
        ? rawParticipants.piiMasked
        : fallback.meta.maskedContacts,
    sources: normalizeSources(rawMeta.sources, fallback.meta.sources),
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

  const totalRegistrants = num(
    preLiveSummary.totalRegistrants ?? rawParticipants.totalParticipants,
    fallback.preLaunch.actuals.registrants
  );

  const targetRtrPct = pctFromFractionOrPct(
    preFunnel.targetRtr ?? preAssump.targetRtr ?? prePacing.targetRtr,
    fallback.preLaunch.targets.rtrPct,
    true
  );

  const actualRtrPctLive = pctFromFractionOrPct(
    prePacing.actualRtr,
    fallback.preLaunch.actuals.viewsCta > 0
      ? (totalRegistrants / fallback.preLaunch.actuals.viewsCta) * 100
      : 0,
    true
  );

  const diagnosisTone: StatusTone =
    actualRtrPctLive >= targetRtrPct
      ? 'success'
      : actualRtrPctLive >= targetRtrPct * 0.7
        ? 'warning'
        : 'danger';

  const diagnosisNotesRaw = Array.isArray(prePacing.diagnosisNotes)
    ? prePacing.diagnosisNotes
        .map((n) => str(n).replace(/^[•\-*]\s*/, ''))
        .filter(Boolean)
    : fallback.preLaunch.pacingAndDiagnosis.tacticalPoints;

  const contributionScenarios: PreLaunchScenarioRow[] =
    Array.isArray(rawPre.contributionScenarios) && rawPre.contributionScenarios.length > 0
      ? rawPre.contributionScenarios.map((sc, idx) => {
          const rec = isObject(sc) ? sc : {};
          const def =
            fallback.preLaunch.contributionScenarios[idx] ??
            fallback.preLaunch.contributionScenarios[0];
          const buyers = num(rec.targetBuyers, def.targetBuyers);
          const reqViews = num(rec.requiredViewsIg, def.requiredViewsAtTargetRtr);
          const avgV = num(preIgCta.avgViews, fallback.preLaunch.pacingAndDiagnosis.avgViewsPerCtaContent);
          return {
            id: `sc-${idx}`,
            name: str(rec.name, def.name),
            targetBuyers: buyers,
            requiredRegistrants: num(rec.totalRegistrants, def.requiredRegistrants),
            requiredViewsAtTargetRtr: reqViews,
            estimatedContentsNeeded: avgV > 0 ? Math.ceil(reqViews / avgV) : def.estimatedContentsNeeded,
            contributionTo500Pct: (buyers / 500) * 100,
            note: def.note,
          };
        })
      : fallback.preLaunch.contributionScenarios;

  const weeklyTracker: WeeklyFunnelRow[] =
    Array.isArray(rawPre.weeklyTracker) && rawPre.weeklyTracker.length > 0
      ? rawPre.weeklyTracker.map((w, idx) => {
          const rec = isObject(w) ? w : {};
          const weekLabel = str(rec.week, `Minggu ${idx}`);
          const viewsCta = num(rec.viewsCta, 0);
          const ctaContents = num(rec.ctaContentCount, 0);
          return {
            weekCode: `M${idx}`,
            label: weekLabel,
            period: str(rec.period, `Minggu ${idx}`),
            status: viewsCta > 0 || ctaContents > 0 ? 'completed' : 'upcoming',
            ctaContents,
            viewsCta,
            reachCta: num(rec.reachCta, 0),
            profileVisits: num(rec.profileVisitsCta, 0),
            newRegistrants: num(rec.newRegistrants, 0),
            targetRtrPct: pctFromFractionOrPct(rec.targetRtr, targetRtrPct, true),
          };
        })
      : fallback.preLaunch.weeklyTracker;

  const preLaunch: DashboardPayload['preLaunch'] = {
    preLaunchEventIso: str(rawMeta.preLaunchDate, fallback.preLaunch.preLaunchEventIso),
    grandLaunchEventIso: str(rawMeta.grandLaunchDate, fallback.preLaunch.grandLaunchEventIso),
    targets: {
      viewsCta: num(preFunnel.requiredIgViews, fallback.preLaunch.targets.viewsCta),
      rtrPct: targetRtrPct,
      registrants: num(preFunnel.requiredRegistrants, fallback.preLaunch.targets.registrants),
      showUpPct: pctFromFractionOrPct(preAssump.showUpRate, fallback.preLaunch.targets.showUpPct, true),
      liveAttendees: num(preFunnel.estimatedLiveAttendees, fallback.preLaunch.targets.liveAttendees),
      blendedConvPct: pctFromFractionOrPct(
        preFunnel.blendedConversion,
        fallback.preLaunch.targets.blendedConvPct,
        true
      ),
      preLaunchBuyers: num(preAssump.targetBuyers, fallback.preLaunch.targets.preLaunchBuyers),
    },
    actuals: {
      registrants: totalRegistrants,
      ctaContents: num(preIgCta.contentCount, fallback.preLaunch.actuals.ctaContents),
      viewsCta: num(preIgCta.views, fallback.preLaunch.actuals.viewsCta),
      reachCta: num(preIgCta.reach, fallback.preLaunch.actuals.reachCta),
      profileVisitsCta: num(preIgCta.profileVisits, fallback.preLaunch.actuals.profileVisitsCta),
      allTimeContents: num(preIgAll.contentCount, fallback.preLaunch.actuals.allTimeContents),
      allTimeViews: num(preIgAll.views, fallback.preLaunch.actuals.allTimeViews),
      allTimeReach: num(preIgAll.reach, fallback.preLaunch.actuals.allTimeReach),
      allTimeErvPct: pctFromFractionOrPct(preIgAll.erv, fallback.preLaunch.actuals.allTimeErvPct, true),
      ctaErvPct: pctFromFractionOrPct(preIgCta.erv, fallback.preLaunch.actuals.ctaErvPct, true),
    },
    pacingAndDiagnosis: {
      diagnosisHeadline: str(
        prePacing.diagnosisHeadline,
        fallback.preLaunch.pacingAndDiagnosis.diagnosisHeadline
      ).replace(/^🚨\s*/, ''),
      diagnosisTone,
      tacticalPoints: diagnosisNotesRaw.length > 0 ? diagnosisNotesRaw : fallback.preLaunch.pacingAndDiagnosis.tacticalPoints,
      daysRemaining: num(prePacing.remainingDays, fallback.preLaunch.pacingAndDiagnosis.daysRemaining),
      campaignElapsedDays: Math.max(
        1,
        num(preAssump.campaignDays, 26) -
          num(prePacing.remainingDays, fallback.preLaunch.pacingAndDiagnosis.daysRemaining)
      ),
      actualDailyRunRate: num(
        prePacing.actualRunRateDaily,
        fallback.preLaunch.pacingAndDiagnosis.actualDailyRunRate
      ),
      requiredDailyRunRate: num(
        prePacing.requiredRunRateDaily ?? preLiveSummary.pacingDailyNeeded,
        fallback.preLaunch.pacingAndDiagnosis.requiredDailyRunRate
      ),
      avgViewsPerCtaContent: num(
        preIgCta.avgViews,
        fallback.preLaunch.pacingAndDiagnosis.avgViewsPerCtaContent
      ),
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

  const chapters: ChapterRow[] =
    Array.isArray(rawPost.chapters) && rawPost.chapters.length > 0
      ? rawPost.chapters.map((ch, idx) => {
          const rec = isObject(ch) ? ch : {};
          const def = fallback.postLaunch.chapters[idx] ?? fallback.postLaunch.chapters[0];
          const chLabel = str(rec.chapter, def.chapterLabel);
          const chNum = parseFirstNumberFromText(chLabel, def.chapterNumber);
          const monthText = str(rec.monthLabel, def.monthLabel);
          const monthNum = parseFirstNumberFromText(monthText, def.monthIndex);
          const clampedMonth = (monthNum === 2 ? 2 : monthNum === 3 ? 3 : 1) as 1 | 2 | 3;
          const totalBuyers = num(rec.totalBuyers, num(rec.newBuyers, 0) + num(rec.retainedBuyers, 0));

          return {
            chapterNumber: Math.round(chNum),
            chapterLabel: chLabel,
            releaseDate: str(rec.releaseDate, def.releaseDate),
            monthIndex: clampedMonth,
            monthLabel: monthText,
            status: totalBuyers > 0 || num(rec.promoViews, 0) > 0 ? 'released' : 'scheduled',
            promoViews: num(rec.promoViews, 0),
            webClicks: num(rec.webClicks, 0),
            newCh1Readers: num(rec.newCh1Readers, 0),
            newBuyers: num(rec.newBuyers, 0),
            retentionBuyers: num(rec.retainedBuyers ?? rec.retentionBuyers, 0),
            tierNewReleaseCount: num(rec.tierNewRelease15, 0),
            tierPreSaleCount: num(rec.tierPreSale7, 0),
            tierRegulerCount: num(rec.tierRegular11, 0),
            targetBuyers: num(postParams.targetReadersPerChapter, 1000),
            prevChapterBuyers: idx === 0 ? 500 : 0,
          };
        })
      : fallback.postLaunch.chapters;

  const postLaunch: DashboardPayload['postLaunch'] = {
    bepCapitalTargetRp: num(postSummary.bepTargetRp, fallback.postLaunch.bepCapitalTargetRp),
    midtransFeePct,
    creatorSharePct: 50,
    sinemusSharePct: 50,
    coinRateRp,
    tierPricesRp: {
      newRelease: 15 * coinRateRp,
      preSale: 7 * coinRateRp,
      reguler: 11 * coinRateRp,
    },
    chapters,
    defaultSimulator: {
      targetReadersPerMonth: num(kalkAssump.targetReadersMonthly, fallback.postLaunch.defaultSimulator.targetReadersPerMonth),
      lastMonthReaders: num(kalkAssump.prevMonthReaders, fallback.postLaunch.defaultSimulator.lastMonthReaders),
      retentionPct: pctFromFractionOrPct(kalkAssump.retentionRate, fallback.postLaunch.defaultSimulator.retentionPct, true),
      cr1Pct: pctFromFractionOrPct(kalkAssump.cr1, fallback.postLaunch.defaultSimulator.cr1Pct, true),
      cr2Pct: pctFromFractionOrPct(kalkAssump.cr2, fallback.postLaunch.defaultSimulator.cr2Pct, true),
      blendedCtrPct: pctFromFractionOrPct(kalkAssump.blendedCtr, fallback.postLaunch.defaultSimulator.blendedCtrPct, true),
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

  const posts: ContentPost[] = rawItems
    ? rawItems.map((item, idx) => {
        const rec = isObject(item) ? item : {};
        const idea = str(rec.idea);
        const desc = str(rec.description);
        const title = str(rec.title, idea || desc || `Konten #${idx + 1}`);
        return {
          id: `IG-${str(rec.id, String(idx + 1))}`,
          date: str(rec.date, '-'),
          title,
          isPreLaunchCta: Boolean(rec.isPreLaunchCta),
          format: normalizeFormat(rec.format),
          account: normalizeAccount(rec.account),
          campaign: normalizeCampaign(rec.campaignType ?? rec.campaign),
          views: num(rec.views, 0),
          reach: num(rec.reach, 0),
          nonFollowerPct: num(rec.nonFollowerViewPct ?? rec.nonFollowerPct, 0),
          likes: num(rec.likes, 0),
          comments: num(rec.comments, 0),
          saves: num(rec.saves, 0),
          shares: num(rec.shares, 0),
          interactions: num(rec.totalInteraction ?? rec.interactions, 0),
          ervPct: num(rec.ervPct, 0),
          profileVisits: num(rec.profileVisits, 0),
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

  // 5. Participant Insights
  const pKpi = isObject(rawParticipants.kpi) ? rawParticipants.kpi : {};
  const pAgeStats = isObject(rawParticipants.ageStats) ? rawParticipants.ageStats : {};

  const rawDailyTrend = Array.isArray(rawParticipants.dailyTrend) ? rawParticipants.dailyTrend : null;
  const targetTotalReg = preLaunch.targets.registrants || 582;
  let lastNonZeroIdx = -1;
  if (rawDailyTrend) {
    rawDailyTrend.forEach((d, idx) => {
      if (isObject(d) && num(d.newCount ?? d.daily, 0) > 0) {
        lastNonZeroIdx = idx;
      }
    });
  }

  const dailyTrend: DailyRegistrationPoint[] = rawDailyTrend
    ? rawDailyTrend.map((d, idx) => {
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
      })
    : fallback.participantInsights.dailyTrend;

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

  const ageBrackets =
    Array.isArray(rawParticipants.ageGroups) && rawParticipants.ageGroups.length > 0
      ? rawParticipants.ageGroups.map((ag) => {
          const rec = isObject(ag) ? ag : {};
          return {
            bracket: str(rec.group, '-').replace(/\s*\([^)]*\)/g, ''),
            count: num(rec.count, 0),
            pct: pctFromFractionOrPct(rec.pct, 0, true),
          };
        })
      : fallback.participantInsights.ageProfile.brackets;

  const regionClusters =
    Array.isArray(rawParticipants.regionClusters) && rawParticipants.regionClusters.length > 0
      ? rawParticipants.regionClusters.map((rc) => {
          const rec = isObject(rc) ? rc : {};
          return {
            cluster: normalizeClusterName(str(rec.cluster, 'Bandung Raya')),
            count: num(rec.count, 0),
            pct: pctFromFractionOrPct(rec.pct, 0, true),
          };
        })
      : fallback.participantInsights.regionDistribution.clusters;

  const topCities =
    Array.isArray(rawParticipants.topCities) && rawParticipants.topCities.length > 0
      ? rawParticipants.topCities.slice(0, 8).map((c) => {
          const rec = isObject(c) ? c : {};
          return {
            city: str(rec.city, '-'),
            cluster: str(rec.cluster, '-'),
            count: num(rec.count, 0),
            pct: pctFromFractionOrPct(rec.pct, 0, true),
          };
        })
      : fallback.participantInsights.regionDistribution.topCities;

  const educationLevels =
    Array.isArray(rawParticipants.educationLevels) && rawParticipants.educationLevels.length > 0
      ? rawParticipants.educationLevels.map((el) => {
          const rec = isObject(el) ? el : {};
          return {
            level: str(rec.level, '-'),
            count: num(rec.count, 0),
            pct: pctFromFractionOrPct(rec.pct, 0, true),
          };
        })
      : fallback.participantInsights.institutionBreakdown.educationLevels;

  const affiliationSplit =
    Array.isArray(rawParticipants.affiliations) && rawParticipants.affiliations.length > 0
      ? rawParticipants.affiliations.map((af) => {
          const rec = isObject(af) ? af : {};
          return {
            label: str(rec.group, '-'),
            count: num(rec.count, 0),
            pct: pctFromFractionOrPct(rec.pct, 0, true),
          };
        })
      : fallback.participantInsights.institutionBreakdown.affiliationSplit;

  const topInstitutions =
    Array.isArray(rawParticipants.topInstitutions) && rawParticipants.topInstitutions.length > 0
      ? rawParticipants.topInstitutions.map((inst) => {
          const rec = isObject(inst) ? inst : {};
          const afStr = str(rec.affiliation, 'Umum').toLowerCase();
          return {
            name: str(rec.name, '-'),
            affiliation: (afStr.includes('persis') || afStr.includes('ppi') ? 'PERSIS/PPI' : 'Umum') as
              | 'PERSIS/PPI'
              | 'Umum',
            count: num(rec.count, 0),
          };
        })
      : fallback.participantInsights.institutionBreakdown.topInstitutions;

  const acquisitionChannels =
    Array.isArray(rawParticipants.acquisitionChannels) &&
    rawParticipants.acquisitionChannels.length > 0
      ? rawParticipants.acquisitionChannels.map((ch) => {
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
        })
      : fallback.participantInsights.acquisitionChannels;

  const auditItems: AuditParticipantItem[] = Array.isArray(rawParticipants.auditIssues)
    ? rawParticipants.auditIssues.map((ai, idx) => {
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
      })
    : fallback.participantInsights.auditItems;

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
  const last7Match = /(\d+)/.exec(str(pKpi.last7DaysNote, ''));
  const emailValidPct = parseFirstNumberFromText(
    str(pKpi.validEmailText, ''),
    fallback.participantInsights.kpis.emailValidityPct
  );
  const validEmailCount = Math.round((emailValidPct / 100) * totalRegistrants);

  const participantInsights: DashboardPayload['participantInsights'] = {
    kpis: {
      totalRegistrants,
      latestRegistrantNote: str(pKpi.latestRegistrantsNote, fallback.participantInsights.kpis.latestRegistrantNote),
      avgPerDay: parseFirstNumberFromText(
        str(pKpi.avgPerDayText, ''),
        preLaunch.pacingAndDiagnosis.actualDailyRunRate
      ),
      last7DaysTotal: last7Match ? Number(last7Match[1]) : fallback.participantInsights.kpis.last7DaysTotal,
      peakDayDate: peakMatch ? peakMatch[1].trim() : fallback.participantInsights.kpis.peakDayDate,
      peakDayCount: peakMatch ? Number(peakMatch[2]) : fallback.participantInsights.kpis.peakDayCount,
      uniqueCount: uniqueMatch ? Number(uniqueMatch[1]) : totalRegistrants,
      duplicateCount: uniqueMatch ? Number(uniqueMatch[2]) : 0,
      topSessionName: topSessionSorted[0]?.session ?? fallback.participantInsights.kpis.topSessionName,
      topSessionPct: topSessionSorted[0]?.pct ?? fallback.participantInsights.kpis.topSessionPct,
      regionDominanceLabel: str(
        pKpi.topRegionNote,
        fallback.participantInsights.kpis.regionDominanceLabel
      ).replace(/^Dominasi Wilayah:\s*/i, ''),
      persisAffiliationPct: persisAff?.pct ?? parseFirstNumberFromText(str(pKpi.persisAffiliationText, ''), fallback.participantInsights.kpis.persisAffiliationPct),
      persisAffiliationCount: persisAff?.count ?? fallback.participantInsights.kpis.persisAffiliationCount,
      primaryChannelLabel: str(
        pKpi.topChannelNote,
        fallback.participantInsights.kpis.primaryChannelLabel
      ).replace(/^Kanal Utama:\s*/i, ''),
      emailValidityPct: emailValidPct,
      validEmailCount,
    },
    dailyTrend,
    sessionDistribution,
    broadcastRecommendation:
      topSessionSorted.length >= 2
        ? `Prioritaskan posting Reels CTA, IG Story link, dan broadcast WhatsApp pada sesi ${topSessionSorted[0].session} (${topSessionSorted[0].pct.toFixed(1)}%) serta ${topSessionSorted[1].session} (${topSessionSorted[1].pct.toFixed(1)}%).`
        : fallback.participantInsights.broadcastRecommendation,
    ageProfile: {
      averageAge: parseFirstNumberFromText(str(pAgeStats.avgAge, ''), fallback.participantInsights.ageProfile.averageAge),
      youngestAge: Math.round(parseFirstNumberFromText(str(pAgeStats.youngest, ''), fallback.participantInsights.ageProfile.youngestAge)),
      oldestAge: Math.round(parseFirstNumberFromText(str(pAgeStats.oldest, ''), fallback.participantInsights.ageProfile.oldestAge)),
      youth15To22Pct: parseFirstNumberFromText(
        str(pAgeStats.mainSegment, '').replace(/15\s*[-–]\s*22/g, ''),
        fallback.participantInsights.ageProfile.youth15To22Pct
      ),
      brackets: ageBrackets,
    },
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
