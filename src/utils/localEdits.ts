import type {
  CampaignConfigUpdatePayload,
  ChapterRow,
  ContentPost,
  DashboardPayload,
  LocalEditsStore,
  ProductMilestone,
  StatusTone,
  WeeklyFunnelRow,
} from '../types/dashboard';
import { formatNumber, formatPercent } from './formatters';

const LOCAL_EDITS_PREFIX = 'sinemus_analytics_local_edits_v1_';

export function loadLocalEdits(productId: string): LocalEditsStore {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(`${LOCAL_EDITS_PREFIX}${productId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LocalEditsStore;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalEdits(productId: string, edits: LocalEditsStore): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${LOCAL_EDITS_PREFIX}${productId}`,
      JSON.stringify({ ...edits, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage write errors
  }
}

export function clearLocalEdits(productId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${LOCAL_EDITS_PREFIX}${productId}`);
  } catch {
    // Ignore storage remove errors
  }
}

export function extractCampaignConfig(data: DashboardPayload): CampaignConfigUpdatePayload {
  const preSalePriceRp = data.postLaunch.tierPricesRp.preSale || 7000;
  const coinRate = data.postLaunch.coinRateRp || 1000;
  const preSaleCoins = Math.max(1, Math.round(preSalePriceRp / Math.max(1, coinRate)));
  return {
    targetRegistrants: data.preLaunch.targets.registrants,
    targetPreLaunchBuyers: data.preLaunch.targets.preLaunchBuyers,
    targetFirstBuyers: data.preLaunch.grandLaunchEvaluation.targetFirstBuyers,
    targetViewsCta: data.preLaunch.targets.viewsCta,
    targetRtrPct: data.preLaunch.targets.rtrPct,
    preLaunchEventIso: data.preLaunch.preLaunchEventIso,
    grandLaunchEventIso: data.preLaunch.grandLaunchEventIso,
    preSalePriceRp,
    preSaleCoins,
  };
}

function recomputePacingAndDiagnosis(
  payload: DashboardPayload,
  nowMs: number = Date.now()
): DashboardPayload {
  const pre = payload.preLaunch;
  const targetMs = new Date(pre.preLaunchEventIso).getTime();
  const daysRemaining = Number.isFinite(targetMs)
    ? Math.max(1, Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24)))
    : Math.max(1, pre.pacingAndDiagnosis.daysRemaining || 15);

  const elapsed = Math.max(1, pre.pacingAndDiagnosis.campaignElapsedDays || 11);
  const actualDailyRunRate = Number((pre.actuals.registrants / elapsed).toFixed(1));
  const remainingRegistrants = Math.max(0, pre.targets.registrants - pre.actuals.registrants);
  const requiredDailyRunRate = Number((remainingRegistrants / daysRemaining).toFixed(1));
  const actualRtrPct =
    pre.actuals.viewsCta > 0 ? (pre.actuals.registrants / pre.actuals.viewsCta) * 100 : 0;

  let diagnosisTone: StatusTone = 'danger';
  let diagnosisHeadline = `DIAGNOSA STATUS FUNNEL: RTR AKTUAL (${formatPercent(actualRtrPct, 3)}) DI BAWAH TARGET ${formatPercent(pre.targets.rtrPct, 2)}`;
  if (actualRtrPct >= pre.targets.rtrPct) {
    diagnosisTone = 'success';
    diagnosisHeadline = `DIAGNOSA STATUS FUNNEL: RTR AKTUAL (${formatPercent(actualRtrPct, 3)}) ON TRACK TERHADAP TARGET ${formatPercent(pre.targets.rtrPct, 2)}`;
  } else if (actualRtrPct >= pre.targets.rtrPct * 0.7) {
    diagnosisTone = 'warning';
    diagnosisHeadline = `DIAGNOSA STATUS FUNNEL: RTR AKTUAL (${formatPercent(actualRtrPct, 3)}) PERLU OPTIMASI MENUJU ${formatPercent(pre.targets.rtrPct, 2)}`;
  }

  const avgViewsPerCtaContent =
    pre.actuals.ctaContents > 0
      ? Math.round(pre.actuals.viewsCta / pre.actuals.ctaContents)
      : pre.pacingAndDiagnosis.avgViewsPerCtaContent || 15000;

  return {
    ...payload,
    preLaunch: {
      ...pre,
      pacingAndDiagnosis: {
        ...pre.pacingAndDiagnosis,
        diagnosisHeadline,
        diagnosisTone,
        daysRemaining,
        actualDailyRunRate,
        requiredDailyRunRate,
        avgViewsPerCtaContent,
      },
    },
  };
}

export function applyConfigUpdate(
  data: DashboardPayload,
  cfg: CampaignConfigUpdatePayload,
  nowMs: number = Date.now()
): DashboardPayload {
  const next = structuredClone(data);
  const targetReg = Math.max(1, Math.round(cfg.targetRegistrants));
  const targetBuyers = Math.max(1, Math.round(cfg.targetPreLaunchBuyers));
  const targetFirst = Math.max(1, Math.round(cfg.targetFirstBuyers));
  const targetViews = Math.max(1, Math.round(cfg.targetViewsCta));
  const targetRtr = Math.max(0.01, Number(cfg.targetRtrPct));
  const showUpPct = next.preLaunch.targets.showUpPct || 80;
  const liveAttendees = Math.round(targetReg * (showUpPct / 100));
  const blendedConvPct = Number(((targetBuyers / targetReg) * 100).toFixed(1));

  next.preLaunch.targets = {
    ...next.preLaunch.targets,
    registrants: targetReg,
    preLaunchBuyers: targetBuyers,
    viewsCta: targetViews,
    rtrPct: targetRtr,
    liveAttendees,
    blendedConvPct,
  };
  next.preLaunch.preLaunchEventIso = cfg.preLaunchEventIso || next.preLaunch.preLaunchEventIso;
  next.preLaunch.grandLaunchEventIso =
    cfg.grandLaunchEventIso || next.preLaunch.grandLaunchEventIso;
  next.preLaunch.grandLaunchEvaluation.targetFirstBuyers = targetFirst;

  // Propagate targetRtrPct into weekly tracker benchmark column
  next.preLaunch.weeklyTracker = next.preLaunch.weeklyTracker.map((row) => ({
    ...row,
    targetRtrPct: targetRtr,
  }));

  // Update Pre-Sale price & coin rate
  const preSaleCoins = Math.max(1, Math.round(cfg.preSaleCoins || 7));
  const preSalePriceRp = Math.max(100, Math.round(cfg.preSalePriceRp || 7000));
  next.postLaunch.tierPricesRp = {
    ...next.postLaunch.tierPricesRp,
    preSale: preSalePriceRp,
  };
  next.postLaunch.coinRateRp = Math.round(preSalePriceRp / preSaleCoins);

  // Recalculate contribution scenarios against updated targetFirst & targetRtr
  const avgViews = Math.max(
    1,
    next.preLaunch.actuals.ctaContents > 0
      ? next.preLaunch.actuals.viewsCta / next.preLaunch.actuals.ctaContents
      : next.preLaunch.pacingAndDiagnosis.avgViewsPerCtaContent || 15000
  );
  next.preLaunch.contributionScenarios = next.preLaunch.contributionScenarios.map((sc) => {
    const reqViews = Math.round(sc.requiredRegistrants / (targetRtr / 100));
    return {
      ...sc,
      requiredViewsAtTargetRtr: reqViews,
      estimatedContentsNeeded: Math.ceil(reqViews / avgViews),
      contributionTo500Pct: Math.round((sc.targetBuyers / targetFirst) * 100),
    };
  });

  return recomputePacingAndDiagnosis(next, nowMs);
}

export function applyWeeklyActualUpdate(
  data: DashboardPayload,
  updatedRow: WeeklyFunnelRow,
  nowMs: number = Date.now()
): DashboardPayload {
  const next = structuredClone(data);
  const idx = next.preLaunch.weeklyTracker.findIndex((r) => r.weekCode === updatedRow.weekCode);
  if (idx >= 0) {
    next.preLaunch.weeklyTracker[idx] = {
      ...next.preLaunch.weeklyTracker[idx],
      ...updatedRow,
      status:
        updatedRow.viewsCta > 0 || updatedRow.newRegistrants > 0
          ? updatedRow.status === 'upcoming'
            ? 'active'
            : updatedRow.status
          : updatedRow.status,
    };
  } else {
    next.preLaunch.weeklyTracker.push(updatedRow);
  }

  // Re-aggregate Pre-Launch actuals from weekly tracker totals
  const totals = next.preLaunch.weeklyTracker.reduce(
    (acc, r) => {
      acc.ctaContents += r.ctaContents;
      acc.viewsCta += r.viewsCta;
      acc.reachCta += r.reachCta;
      acc.profileVisits += r.profileVisits;
      acc.newRegistrants += r.newRegistrants;
      return acc;
    },
    { ctaContents: 0, viewsCta: 0, reachCta: 0, profileVisits: 0, newRegistrants: 0 }
  );

  next.preLaunch.actuals = {
    ...next.preLaunch.actuals,
    ctaContents: totals.ctaContents,
    viewsCta: totals.viewsCta,
    reachCta: totals.reachCta,
    profileVisitsCta: totals.profileVisits,
    registrants: totals.newRegistrants,
  };
  next.preLaunch.hDayEvaluation.totalRegistrantsCutoff = totals.newRegistrants;
  next.participantInsights.kpis.totalRegistrants = totals.newRegistrants;

  return recomputePacingAndDiagnosis(next, nowMs);
}

export function applyChapterUpdate(data: DashboardPayload, chapter: ChapterRow): DashboardPayload {
  const next = structuredClone(data);
  next.postLaunch.chapters = next.postLaunch.chapters.map((ch) =>
    ch.chapterNumber === chapter.chapterNumber ? { ...chapter } : ch
  );
  return next;
}

export function applyContentUpsert(
  data: DashboardPayload,
  post: ContentPost,
  nowMs: number = Date.now()
): DashboardPayload {
  const next = structuredClone(data);
  const computedErv =
    post.views > 0 ? Number(((post.interactions / post.views) * 100).toFixed(2)) : post.ervPct;
  const cleanPost: ContentPost = {
    ...post,
    ervPct: post.ervPct > 0 ? post.ervPct : computedErv,
  };

  const existingIdx = next.contentInsights.posts.findIndex((p) => p.id === cleanPost.id);
  if (existingIdx >= 0) {
    next.contentInsights.posts[existingIdx] = cleanPost;
  } else {
    next.contentInsights.posts = [cleanPost, ...next.contentInsights.posts];
  }

  // Recompute IG comparison metrics across CTA & All-Time posts
  const allPosts = next.contentInsights.posts;
  const ctaPosts = allPosts.filter((p) => p.isPreLaunchCta);

  const allViews = allPosts.reduce((s, p) => s + p.views, 0);
  const allReach = allPosts.reduce((s, p) => s + p.reach, 0);
  const allErv =
    allPosts.length > 0
      ? Number((allPosts.reduce((s, p) => s + p.ervPct, 0) / allPosts.length).toFixed(2))
      : 0;

  const ctaViews = ctaPosts.reduce((s, p) => s + p.views, 0);
  const ctaReach = ctaPosts.reduce((s, p) => s + p.reach, 0);
  const ctaProfVisits = ctaPosts.reduce((s, p) => s + p.profileVisits, 0);
  const ctaErv =
    ctaPosts.length > 0
      ? Number((ctaPosts.reduce((s, p) => s + p.ervPct, 0) / ctaPosts.length).toFixed(2))
      : 0;

  next.preLaunch.actuals = {
    ...next.preLaunch.actuals,
    allTimeContents: allPosts.length,
    allTimeViews: allViews,
    allTimeReach: allReach,
    allTimeErvPct: allErv,
    ctaContents: ctaPosts.length,
    viewsCta: ctaViews,
    reachCta: ctaReach,
    profileVisitsCta: ctaProfVisits,
    ctaErvPct: ctaErv,
  };

  return recomputePacingAndDiagnosis(next, nowMs);
}

export function applyAllLocalEdits(
  baseData: DashboardPayload,
  edits: LocalEditsStore,
  nowMs: number = Date.now()
): DashboardPayload {
  let result = structuredClone(baseData);

  if (edits.config) {
    result = applyConfigUpdate(result, edits.config, nowMs);
  }
  if (edits.weeklyRows) {
    for (const row of Object.values(edits.weeklyRows)) {
      result = applyWeeklyActualUpdate(result, row, nowMs);
    }
  }
  if (edits.chapters) {
    for (const ch of Object.values(edits.chapters)) {
      result = applyChapterUpdate(result, ch);
    }
  }
  if (edits.hDay) {
    result.preLaunch.hDayEvaluation = {
      ...result.preLaunch.hDayEvaluation,
      ...edits.hDay,
    };
  }
  if (edits.grandLaunch) {
    result.preLaunch.grandLaunchEvaluation = {
      ...result.preLaunch.grandLaunchEvaluation,
      ...edits.grandLaunch,
    };
  }
  if (edits.contentPosts) {
    for (const post of Object.values(edits.contentPosts)) {
      result = applyContentUpsert(result, post, nowMs);
    }
  }

  return result;
}

export function buildDynamicMilestones(
  defaultMilestones: ProductMilestone[],
  preLaunchIso: string,
  grandLaunchIso: string
): ProductMilestone[] {
  const formatDisplay = (iso: string, fallback: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return fallback;
    return `${dt.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} · ${dt.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })} WIB`;
  };

  return defaultMilestones.map((m) => {
    if (m.id === 'pre-launch' && preLaunchIso) {
      return {
        ...m,
        isoDate: preLaunchIso,
        displayDate: formatDisplay(preLaunchIso, m.displayDate),
      };
    }
    if (m.id === 'grand-launch' && grandLaunchIso) {
      return {
        ...m,
        isoDate: grandLaunchIso,
        displayDate: formatDisplay(grandLaunchIso, m.displayDate),
      };
    }
    return m;
  });
}

export function formatShortEventDate(iso: string, fallback: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return fallback;
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function summarizeConfigChanges(cfg: CampaignConfigUpdatePayload): string {
  return `Target ${formatNumber(cfg.targetRegistrants)} pendaftar · RTR ${formatPercent(cfg.targetRtrPct, 2)} · Views ${formatNumber(cfg.targetViewsCta)}`;
}
