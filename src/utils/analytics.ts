import type {
  ChapterRow,
  ContentAccount,
  ContentCampaign,
  ContentFormat,
  ContentPost,
  GrandLaunchActuals,
  PostLaunchData,
  PreLaunchData,
  PreLaunchHDayActuals,
  ProductMilestone,
  SimulatorParams,
  StatusTone,
  WeeklyFunnelRow,
} from '../types/dashboard';

export interface CountdownSummary {
  milestone: ProductMilestone;
  days: number;
  hours: number;
  minutes: number;
  isPast: boolean;
  label: string;
}

export function getNearestCountdown(
  milestones: ProductMilestone[],
  nowMs: number = Date.now()
): CountdownSummary | null {
  if (!milestones.length) return null;
  const sorted = [...milestones].sort(
    (a, b) => new Date(a.isoDate).getTime() - new Date(b.isoDate).getTime()
  );
  const upcoming = sorted.find((m) => new Date(m.isoDate).getTime() > nowMs) ?? sorted[sorted.length - 1];
  const diffMs = new Date(upcoming.isoDate).getTime() - nowMs;

  if (diffMs <= 0) {
    return {
      milestone: upcoming,
      days: 0,
      hours: 0,
      minutes: 0,
      isPast: true,
      label: `${upcoming.shortLabel} Berlangsung`,
    };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  return {
    milestone: upcoming,
    days,
    hours,
    minutes,
    isPast: false,
    label: `H-${days} · ${hours}j ${minutes}m`,
  };
}

export interface ComputedPreLaunchScenarios {
  actualRtrPct: number;
  rtrDiffPct: number;
  rtrTone: StatusTone;
  rtrLabel: string;
  remainingRegistrants: number;
  avgViewsPerContent: number;
  scenarioA: {
    rtrPct: number;
    totalViewsNeeded: number;
    remainingViews: number;
    totalContentsNeeded: number;
    remainingContents: number;
  };
  scenarioB: {
    rtrPct: number;
    totalViewsNeeded: number;
    remainingViews: number;
    totalContentsNeeded: number;
    remainingContents: number;
  };
}

export function computePreLaunchScenarios(preLaunch: PreLaunchData): ComputedPreLaunchScenarios {
  const { targets, actuals } = preLaunch;
  const actualRtrPct = actuals.viewsCta > 0 ? (actuals.registrants / actuals.viewsCta) * 100 : 0;
  const rtrDiffPct = actualRtrPct - targets.rtrPct;
  const remainingRegistrants = Math.max(0, targets.registrants - actuals.registrants);
  const avgViewsPerContent =
    actuals.ctaContents > 0
      ? actuals.viewsCta / actuals.ctaContents
      : preLaunch.pacingAndDiagnosis.avgViewsPerCtaContent || 15000;

  let rtrTone: StatusTone = 'danger';
  let rtrLabel = 'Di Bawah Target';
  if (actualRtrPct >= targets.rtrPct) {
    rtrTone = 'success';
    rtrLabel = 'On Track';
  } else if (actualRtrPct >= targets.rtrPct * 0.7) {
    rtrTone = 'warning';
    rtrLabel = 'Perlu Optimasi';
  }

  // Scenario A: Target RTR 0.10%
  const scenarioATotalViews = targets.viewsCta;
  const scenarioARemainingViews = Math.max(0, scenarioATotalViews - actuals.viewsCta);
  const scenarioATotalContents = Math.ceil(scenarioATotalViews / Math.max(1, avgViewsPerContent));
  const scenarioARemainingContents = Math.max(0, scenarioATotalContents - actuals.ctaContents);

  // Scenario B: Field Reality at Actual RTR
  const effectiveRtrDecimal = actualRtrPct > 0 ? actualRtrPct / 100 : targets.rtrPct / 100;
  const scenarioBTotalViews = Math.ceil(targets.registrants / effectiveRtrDecimal);
  const scenarioBRemainingViews = Math.max(0, scenarioBTotalViews - actuals.viewsCta);
  const scenarioBTotalContents = Math.ceil(scenarioBTotalViews / Math.max(1, avgViewsPerContent));
  const scenarioBRemainingContents = Math.max(0, scenarioBTotalContents - actuals.ctaContents);

  return {
    actualRtrPct,
    rtrDiffPct,
    rtrTone,
    rtrLabel,
    remainingRegistrants,
    avgViewsPerContent,
    scenarioA: {
      rtrPct: targets.rtrPct,
      totalViewsNeeded: scenarioATotalViews,
      remainingViews: scenarioARemainingViews,
      totalContentsNeeded: scenarioATotalContents,
      remainingContents: scenarioARemainingContents,
    },
    scenarioB: {
      rtrPct: actualRtrPct,
      totalViewsNeeded: scenarioBTotalViews,
      remainingViews: scenarioBRemainingViews,
      totalContentsNeeded: scenarioBTotalContents,
      remainingContents: scenarioBRemainingContents,
    },
  };
}

export interface ComputedWeeklyRow extends WeeklyFunnelRow {
  rtrActualPct: number;
  rtrDiffPct: number;
  diagnosisLabel: string;
  diagnosisTone: StatusTone;
}

export function computeWeeklyTracker(rows: WeeklyFunnelRow[]): {
  rows: ComputedWeeklyRow[];
  total: ComputedWeeklyRow;
} {
  const computedRows: ComputedWeeklyRow[] = rows.map((row) => {
    const rtrActualPct = row.viewsCta > 0 ? (row.newRegistrants / row.viewsCta) * 100 : 0;
    const rtrDiffPct = row.viewsCta > 0 ? rtrActualPct - row.targetRtrPct : 0;

    let diagnosisLabel = 'Menunggu Data';
    let diagnosisTone: StatusTone = 'neutral';

    if (row.status === 'upcoming' || row.viewsCta === 0) {
      diagnosisLabel = 'Terjadwal';
      diagnosisTone = 'neutral';
    } else if (row.newRegistrants === 0 && row.weekCode === 'M0') {
      diagnosisLabel = 'Pemanasan (Pra-Form)';
      diagnosisTone = 'neutral';
    } else if (rtrActualPct >= row.targetRtrPct) {
      diagnosisLabel = 'On Track (≥ Target)';
      diagnosisTone = 'success';
    } else if (rtrActualPct >= row.targetRtrPct * 0.7) {
      diagnosisLabel = 'Perlu Optimasi CTA';
      diagnosisTone = 'warning';
    } else {
      diagnosisLabel = 'RTR Kritis (< 0,07%)';
      diagnosisTone = 'danger';
    }

    return {
      ...row,
      rtrActualPct,
      rtrDiffPct,
      diagnosisLabel,
      diagnosisTone,
    };
  });

  const totals = computedRows.reduce(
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

  const targetRtrPct = rows[0]?.targetRtrPct ?? 0.1;
  const totalRtrActualPct =
    totals.viewsCta > 0 ? (totals.newRegistrants / totals.viewsCta) * 100 : 0;
  const totalDiffPct = totalRtrActualPct - targetRtrPct;

  let totalTone: StatusTone = 'danger';
  let totalLabel = 'Di Bawah Target';
  if (totalRtrActualPct >= targetRtrPct) {
    totalTone = 'success';
    totalLabel = 'Tercapai';
  } else if (totalRtrActualPct >= targetRtrPct * 0.7) {
    totalTone = 'warning';
    totalLabel = 'Perlu Optimasi';
  }

  return {
    rows: computedRows,
    total: {
      weekCode: 'TOTAL',
      label: 'Total / Blended',
      period: 'M0–M5 Akumulasi',
      status: 'active',
      ...totals,
      targetRtrPct,
      rtrActualPct: totalRtrActualPct,
      rtrDiffPct: totalDiffPct,
      diagnosisLabel: totalLabel,
      diagnosisTone: totalTone,
    },
  };
}

export interface ComputedHDayMetrics {
  showUpRatePct: number;
  liveBuyRatePct: number;
  noShowCount: number;
  noShowBuyRatePct: number;
  totalPreLaunchBuyers: number;
  blendedConvPct: number;
  evaluationStatus: string;
  evaluationTone: StatusTone;
}

export function computeHDayMetrics(hDay: PreLaunchHDayActuals): ComputedHDayMetrics {
  const showUpRatePct =
    hDay.totalRegistrantsCutoff > 0
      ? (hDay.liveAttendeesActual / hDay.totalRegistrantsCutoff) * 100
      : 0;
  const liveBuyRatePct =
    hDay.liveAttendeesActual > 0 ? (hDay.liveBuyersActual / hDay.liveAttendeesActual) * 100 : 0;
  const noShowCount = Math.max(0, hDay.totalRegistrantsCutoff - hDay.liveAttendeesActual);
  const noShowBuyRatePct = noShowCount > 0 ? (hDay.followUpBuyersActual / noShowCount) * 100 : 0;
  const totalPreLaunchBuyers = hDay.liveBuyersActual + hDay.followUpBuyersActual;
  const blendedConvPct =
    hDay.totalRegistrantsCutoff > 0
      ? (totalPreLaunchBuyers / hDay.totalRegistrantsCutoff) * 100
      : 0;

  let evaluationStatus = 'Menunggu Hari-H (11 Des)';
  let evaluationTone: StatusTone = 'neutral';

  if (hDay.liveAttendeesActual > 0 || totalPreLaunchBuyers > 0) {
    const roundedBlended = Number(blendedConvPct.toFixed(1));
    if (roundedBlended >= hDay.targetBlendedConvPct) {
      evaluationStatus = 'Tercapai / Melampaui Target';
      evaluationTone = 'success';
    } else if (roundedBlended >= hDay.targetBlendedConvPct * 0.75) {
      evaluationStatus = 'Mendekati Target — Optimalkan Follow-Up';
      evaluationTone = 'warning';
    } else {
      evaluationStatus = 'Di Bawah Target — Perlu Intensifikasi Closing';
      evaluationTone = 'danger';
    }
  }

  return {
    showUpRatePct,
    liveBuyRatePct,
    noShowCount,
    noShowBuyRatePct,
    totalPreLaunchBuyers,
    blendedConvPct,
    evaluationStatus,
    evaluationTone,
  };
}

export interface ComputedGrandLaunchMetrics {
  preLaunchBuyersContribution: number;
  newGrandLaunchBuyers: number;
  combinedTotalBuyers: number;
  progressTo500Pct: number;
  totalPdfDistributed: number;
  viralMultiplierPdfCh1: number;
  pdfClickToBuyerPct: number;
  ecosystemContributionBuyers: number;
  ecosystemContributionTo500Pct: number;
}

export function computeGrandLaunchMetrics(
  grandLaunch: GrandLaunchActuals,
  preLaunchBuyers: number
): ComputedGrandLaunchMetrics {
  const newGrandLaunchBuyers =
    grandLaunch.buyersFromViralPdf +
    grandLaunch.buyersFromIgDigital +
    grandLaunch.buyersFromOfflineO2O;
  const combinedTotalBuyers = preLaunchBuyers + newGrandLaunchBuyers;
  const progressTo500Pct =
    grandLaunch.targetFirstBuyers > 0
      ? (combinedTotalBuyers / grandLaunch.targetFirstBuyers) * 100
      : 0;
  const totalPdfDistributed = preLaunchBuyers + grandLaunch.extraPdfDistribution;
  const viralMultiplierPdfCh1 =
    totalPdfDistributed > 0 ? grandLaunch.buyersFromViralPdf / totalPdfDistributed : 0;
  const pdfClickToBuyerPct =
    grandLaunch.totalPdfLinkClicks > 0
      ? (grandLaunch.buyersFromViralPdf / grandLaunch.totalPdfLinkClicks) * 100
      : 0;
  const ecosystemContributionBuyers = preLaunchBuyers + grandLaunch.buyersFromViralPdf;
  const ecosystemContributionTo500Pct =
    grandLaunch.targetFirstBuyers > 0
      ? (ecosystemContributionBuyers / grandLaunch.targetFirstBuyers) * 100
      : 0;

  return {
    preLaunchBuyersContribution: preLaunchBuyers,
    newGrandLaunchBuyers,
    combinedTotalBuyers,
    progressTo500Pct,
    totalPdfDistributed,
    viralMultiplierPdfCh1,
    pdfClickToBuyerPct,
    ecosystemContributionBuyers,
    ecosystemContributionTo500Pct,
  };
}

export interface ComputedChapterRow extends ChapterRow {
  ctrPct: number;
  totalBuyers: number;
  progressTargetPct: number;
  retentionRatePct: number;
  grossRevenueRp: number;
  midtransFeeRp: number;
  netRevenueRp: number;
  diagnosisLabel: string;
  diagnosisTone: StatusTone;
}

export interface MonthlyConsolidationRow {
  monthIndex: 1 | 2 | 3;
  monthLabel: string;
  chaptersReleased: number;
  totalViews: number;
  totalClicks: number;
  totalBuyers: number;
  avgBuyersPerChapter: number;
  grossRevenueRp: number;
  midtransFeeRp: number;
  netRevenueRp: number;
  creatorShareRp: number;
  sinemusShareRp: number;
}

export interface ComputedPostLaunchSummary {
  chapters: ComputedChapterRow[];
  releasedCount: number;
  avgBuyersPerChapter: number;
  avgRetentionRatePct: number;
  totalGrossRevenueRp: number;
  totalMidtransFeeRp: number;
  totalNetRevenueRp: number;
  creatorShareRp: number;
  sinemusShareRp: number;
  bepProgressPct: number;
  bepRemainingRp: number;
  isBepReached: boolean;
  monthlyConsolidation: MonthlyConsolidationRow[];
}

export function computePostLaunchSummary(postLaunch: PostLaunchData): ComputedPostLaunchSummary {
  const { tierPricesRp, midtransFeePct, creatorSharePct, sinemusSharePct, bepCapitalTargetRp } =
    postLaunch;

  const computedChapters: ComputedChapterRow[] = postLaunch.chapters.map((ch, idx) => {
    const totalBuyers = ch.newBuyers + ch.retentionBuyers;
    const ctrPct = ch.promoViews > 0 ? (ch.webClicks / ch.promoViews) * 100 : 0;
    const progressTargetPct = ch.targetBuyers > 0 ? (totalBuyers / ch.targetBuyers) * 100 : 0;

    // Previous chapter buyers baseline for retention rate
    const prevCh = idx > 0 ? postLaunch.chapters[idx - 1] : null;
    const prevBuyers =
      ch.prevChapterBuyers > 0
        ? ch.prevChapterBuyers
        : prevCh
          ? prevCh.newBuyers + prevCh.retentionBuyers
          : 0;
    const retentionRatePct = prevBuyers > 0 ? (ch.retentionBuyers / prevBuyers) * 100 : 0;

    const grossRevenueRp =
      ch.tierNewReleaseCount * tierPricesRp.newRelease +
      ch.tierPreSaleCount * tierPricesRp.preSale +
      ch.tierRegulerCount * tierPricesRp.reguler;
    const midtransFeeRp = Math.round(grossRevenueRp * (midtransFeePct / 100));
    const netRevenueRp = grossRevenueRp - midtransFeeRp;

    let diagnosisLabel = 'Siap Input';
    let diagnosisTone: StatusTone = 'neutral';
    if (totalBuyers > 0 || ch.promoViews > 0) {
      if (progressTargetPct >= 100 && (prevBuyers === 0 || retentionRatePct >= 60)) {
        diagnosisLabel = 'On Track';
        diagnosisTone = 'success';
      } else if (progressTargetPct >= 65) {
        diagnosisLabel = 'Optimasi Retensi/Akuisisi';
        diagnosisTone = 'warning';
      } else {
        diagnosisLabel = 'Di Bawah Target';
        diagnosisTone = 'danger';
      }
    }

    return {
      ...ch,
      status: totalBuyers > 0 || ch.promoViews > 0 ? 'released' : ch.status,
      ctrPct,
      totalBuyers,
      progressTargetPct,
      retentionRatePct,
      grossRevenueRp,
      midtransFeeRp,
      netRevenueRp,
      diagnosisLabel,
      diagnosisTone,
    };
  });

  const activeChapters = computedChapters.filter((c) => c.totalBuyers > 0 || c.status === 'released');
  const releasedCount = activeChapters.length;
  const totalBuyersAll = activeChapters.reduce((sum, c) => sum + c.totalBuyers, 0);
  const avgBuyersPerChapter = releasedCount > 0 ? totalBuyersAll / releasedCount : 0;

  const retentionSamples = activeChapters.filter((c) => c.retentionRatePct > 0);
  const avgRetentionRatePct =
    retentionSamples.length > 0
      ? retentionSamples.reduce((sum, c) => sum + c.retentionRatePct, 0) / retentionSamples.length
      : 0;

  const totalGrossRevenueRp = computedChapters.reduce((sum, c) => sum + c.grossRevenueRp, 0);
  const totalMidtransFeeRp = computedChapters.reduce((sum, c) => sum + c.midtransFeeRp, 0);
  const totalNetRevenueRp = computedChapters.reduce((sum, c) => sum + c.netRevenueRp, 0);
  const creatorShareRp = Math.round(totalNetRevenueRp * (creatorSharePct / 100));
  const sinemusShareRp = totalNetRevenueRp - creatorShareRp;

  const bepProgressPct =
    bepCapitalTargetRp > 0 ? Math.min(100, (totalNetRevenueRp / bepCapitalTargetRp) * 100) : 0;
  const bepRemainingRp = Math.max(0, bepCapitalTargetRp - totalNetRevenueRp);
  const isBepReached = totalNetRevenueRp >= bepCapitalTargetRp;

  const monthlyConsolidation: MonthlyConsolidationRow[] = ([1, 2, 3] as const).map((monthIndex) => {
    const group = computedChapters.filter((c) => c.monthIndex === monthIndex);
    const groupReleased = group.filter((c) => c.totalBuyers > 0 || c.status === 'released').length;
    const totalViews = group.reduce((s, c) => s + c.promoViews, 0);
    const totalClicks = group.reduce((s, c) => s + c.webClicks, 0);
    const totalBuyers = group.reduce((s, c) => s + c.totalBuyers, 0);
    const grossRevenueRp = group.reduce((s, c) => s + c.grossRevenueRp, 0);
    const midtransFeeRp = group.reduce((s, c) => s + c.midtransFeeRp, 0);
    const netRevenueRp = group.reduce((s, c) => s + c.netRevenueRp, 0);
    const cShare = Math.round(netRevenueRp * (creatorSharePct / 100));
    const sShare = Math.round(netRevenueRp * (sinemusSharePct / 100));

    return {
      monthIndex,
      monthLabel: group[0]?.monthLabel || `Bulan ${monthIndex}`,
      chaptersReleased: groupReleased,
      totalViews,
      totalClicks,
      totalBuyers,
      avgBuyersPerChapter: groupReleased > 0 ? totalBuyers / groupReleased : 0,
      grossRevenueRp,
      midtransFeeRp,
      netRevenueRp,
      creatorShareRp: cShare,
      sinemusShareRp: sShare,
    };
  });

  return {
    chapters: computedChapters,
    releasedCount,
    avgBuyersPerChapter,
    avgRetentionRatePct,
    totalGrossRevenueRp,
    totalMidtransFeeRp,
    totalNetRevenueRp,
    creatorShareRp,
    sinemusShareRp,
    bepProgressPct,
    bepRemainingRp,
    isBepReached,
    monthlyConsolidation,
  };
}

export interface SimulatorOutput {
  retentionReaders: number;
  newBuyersNeeded: number;
  targetFreeCh1Readers: number;
  targetWebClicks: number;
  targetTotalViews: number;
  viewsTikTok: number;
  viewsInstagramReels: number;
  viewsYouTubeShorts: number;
  grossRevenuePerChapterRp: number;
  netRevenuePerChapterRp: number;
  grossRevenuePerMonthRp: number;
  midtransFeePerMonthRp: number;
  netRevenuePerMonthRp: number;
  creatorSharePerMonthRp: number;
  sinemusSharePerMonthRp: number;
  bepBuyersNeeded: number;
  bepMonthsNeeded: number;
}

export function runTargetSimulator(
  params: SimulatorParams,
  bepCapitalTargetRp = 5000000
): SimulatorOutput {
  const retentionReaders = Math.round(params.lastMonthReaders * (params.retentionPct / 100));
  const newBuyersNeeded = Math.max(0, params.targetReadersPerMonth - retentionReaders);

  const cr2Dec = Math.max(0.001, params.cr2Pct / 100);
  const cr1Dec = Math.max(0.001, params.cr1Pct / 100);
  const ctrDec = Math.max(0.0001, params.blendedCtrPct / 100);

  const targetFreeCh1Readers = Math.ceil(newBuyersNeeded / cr2Dec);
  const targetWebClicks = Math.ceil(targetFreeCh1Readers / cr1Dec);
  const targetTotalViews = Math.ceil(targetWebClicks / ctrDec);

  const viewsTikTok = Math.round(targetTotalViews * 0.45);
  const viewsInstagramReels = Math.round(targetTotalViews * 0.4);
  const viewsYouTubeShorts = Math.max(0, targetTotalViews - viewsTikTok - viewsInstagramReels);

  // 1 chapter = targetReadersPerMonth buyers; 1 month = 4 chapters
  const grossRevenuePerChapterRp = Math.round(params.targetReadersPerMonth * params.arpuRp);
  const netRevenuePerChapterRp = Math.round(
    grossRevenuePerChapterRp * (1 - params.midtransFeePct / 100)
  );
  const grossRevenuePerMonthRp = grossRevenuePerChapterRp * 4;
  const midtransFeePerMonthRp = Math.round(
    grossRevenuePerMonthRp * (params.midtransFeePct / 100)
  );
  const netRevenuePerMonthRp = grossRevenuePerMonthRp - midtransFeePerMonthRp;
  const creatorSharePerMonthRp = Math.round(netRevenuePerMonthRp * 0.5);
  const sinemusSharePerMonthRp = netRevenuePerMonthRp - creatorSharePerMonthRp;

  const netArpu = Math.max(1, params.arpuRp * (1 - params.midtransFeePct / 100));
  const bepBuyersNeeded = Math.ceil(bepCapitalTargetRp / netArpu);
  const bepMonthsNeeded =
    netRevenuePerMonthRp > 0 ? bepCapitalTargetRp / netRevenuePerMonthRp : 0;

  return {
    retentionReaders,
    newBuyersNeeded,
    targetFreeCh1Readers,
    targetWebClicks,
    targetTotalViews,
    viewsTikTok,
    viewsInstagramReels,
    viewsYouTubeShorts,
    grossRevenuePerChapterRp,
    netRevenuePerChapterRp,
    grossRevenuePerMonthRp,
    midtransFeePerMonthRp,
    netRevenuePerMonthRp,
    creatorSharePerMonthRp,
    sinemusSharePerMonthRp,
    bepBuyersNeeded,
    bepMonthsNeeded,
  };
}

export interface GrowthScenarioRow {
  id: string;
  name: string;
  tag: string;
  buyersPerChapter: number;
  grossRevenuePerMonthRp: number;
  netRevenuePerMonthRp: number;
  creatorSharePerMonthRp: number;
  sinemusSharePerMonthRp: number;
  requiredViewsPerMonth: number;
  bepStatus: string;
}

export function buildGrowthScenarios(
  params: SimulatorParams,
  bepCapitalTargetRp = 5000000
): GrowthScenarioRow[] {
  const presets = [
    { id: 'minimal', name: 'Minimal (BEP)', tag: '391 pembeli', buyers: 391 },
    { id: 'konservatif', name: 'Konservatif', tag: '500 pembeli', buyers: 500 },
    { id: 'moderat', name: 'Moderat (Target Utama)', tag: '1.000 pembeli', buyers: 1000 },
    { id: 'agresif', name: 'Agresif', tag: '2.000 pembeli', buyers: 2000 },
  ];

  return presets.map((preset) => {
    const out = runTargetSimulator(
      { ...params, targetReadersPerMonth: preset.buyers },
      bepCapitalTargetRp
    );
    const monthsToBep = out.bepMonthsNeeded;
    const bepStatus =
      out.netRevenuePerChapterRp >= bepCapitalTargetRp
        ? 'BEP dalam 1 Chapter'
        : monthsToBep <= 1
          ? `BEP dalam ${Math.ceil(monthsToBep * 4)} Chapter (Bulan 1)`
          : `BEP dalam ${monthsToBep.toFixed(1)} Bulan`;

    return {
      id: preset.id,
      name: preset.name,
      tag: preset.tag,
      buyersPerChapter: preset.buyers,
      grossRevenuePerMonthRp: out.grossRevenuePerMonthRp,
      netRevenuePerMonthRp: out.netRevenuePerMonthRp,
      creatorSharePerMonthRp: out.creatorSharePerMonthRp,
      sinemusSharePerMonthRp: out.sinemusSharePerMonthRp,
      requiredViewsPerMonth: out.targetTotalViews,
      bepStatus,
    };
  });
}

export interface ContentFilterState {
  onlyPreLaunchCta: boolean;
  format: 'ALL' | ContentFormat;
  account: 'ALL' | ContentAccount;
  campaign: 'ALL' | ContentCampaign;
  search: string;
}

export function filterContentPosts(
  posts: ContentPost[],
  filter: ContentFilterState
): ContentPost[] {
  const q = filter.search.trim().toLowerCase();
  return posts.filter((post) => {
    if (filter.onlyPreLaunchCta && !post.isPreLaunchCta) return false;
    if (filter.format !== 'ALL' && post.format !== filter.format) return false;
    if (filter.account !== 'ALL' && post.account !== filter.account) return false;
    if (filter.campaign !== 'ALL' && post.campaign !== filter.campaign) return false;
    if (q) {
      const hay = `${post.title} ${post.campaign} ${post.account} ${post.finding} ${post.evaluation}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface ContentSummaryMetrics {
  totalPosts: number;
  totalViews: number;
  avgViews: number;
  totalReach: number;
  totalInteractions: number;
  avgErvPct: number;
  totalProfileVisits: number;
}

export function summarizeContentPosts(posts: ContentPost[]): ContentSummaryMetrics {
  const totalPosts = posts.length;
  if (totalPosts === 0) {
    return {
      totalPosts: 0,
      totalViews: 0,
      avgViews: 0,
      totalReach: 0,
      totalInteractions: 0,
      avgErvPct: 0,
      totalProfileVisits: 0,
    };
  }
  const totalViews = posts.reduce((s, p) => s + p.views, 0);
  const totalReach = posts.reduce((s, p) => s + p.reach, 0);
  const totalInteractions = posts.reduce((s, p) => s + p.interactions, 0);
  const totalProfileVisits = posts.reduce((s, p) => s + p.profileVisits, 0);
  const avgErvPct = posts.reduce((s, p) => s + p.ervPct, 0) / totalPosts;

  return {
    totalPosts,
    totalViews,
    avgViews: totalViews / totalPosts,
    totalReach,
    totalInteractions,
    avgErvPct,
    totalProfileVisits,
  };
}

export type LeaderboardSortKey = 'views' | 'ervPct' | 'savesShares' | 'profileVisits';

export function getTopContentPosts(
  posts: ContentPost[],
  sortBy: LeaderboardSortKey,
  limit = 5
): ContentPost[] {
  return [...posts]
    .sort((a, b) => {
      if (sortBy === 'savesShares') {
        return b.saves + b.shares - (a.saves + a.shares);
      }
      return b[sortBy] - a[sortBy];
    })
    .slice(0, limit);
}

export function computeFormatComparison(posts: ContentPost[]): Array<{
  format: ContentFormat;
  count: number;
  avgViews: number;
  avgErvPct: number;
}> {
  const formats: ContentFormat[] = ['REELS', 'CAROUSEL', 'FEED'];
  return formats.map((fmt) => {
    const matching = posts.filter((p) => p.format === fmt);
    const count = matching.length;
    const avgViews = count > 0 ? Math.round(matching.reduce((s, p) => s + p.views, 0) / count) : 0;
    const avgErvPct =
      count > 0 ? Number((matching.reduce((s, p) => s + p.ervPct, 0) / count).toFixed(2)) : 0;
    return { format: fmt, count, avgViews, avgErvPct };
  });
}
