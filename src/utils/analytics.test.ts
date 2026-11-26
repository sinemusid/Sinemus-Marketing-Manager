import test from 'node:test';
import assert from 'node:assert/strict';
import { MOCK_KOMIK_KHOAS_DATA } from '../data/mockData';
import {
  buildGrowthScenarios,
  computeFormatComparison,
  computeGrandLaunchMetrics,
  computeHDayMetrics,
  computePostLaunchSummary,
  computePreLaunchScenarios,
  computeWeeklyTracker,
  filterContentPosts,
  getNearestCountdown,
  runTargetSimulator,
  summarizeContentPosts,
} from './analytics';
import { formatRupiah, toCsv } from './formatters';
import { DEFAULT_PRODUCTS } from '../config/products';

test('mock data matches exact 26 Nov 2026 Komik Khoas metrics', () => {
  const { preLaunch, postLaunch, contentInsights, participantInsights } = MOCK_KOMIK_KHOAS_DATA;

  assert.equal(preLaunch.actuals.registrants, 70);
  assert.equal(participantInsights.kpis.totalRegistrants, 70);
  assert.equal(postLaunch.chapters.length, 12);
  assert.equal(postLaunch.chapters[0].chapterNumber, 2);
  assert.equal(postLaunch.chapters[11].chapterNumber, 13);

  const allPosts = contentInsights.posts;
  const ctaPosts = allPosts.filter((p) => p.isPreLaunchCta);
  assert.equal(allPosts.length, 25);
  assert.equal(ctaPosts.length, 9);

  const allViews = allPosts.reduce((sum, p) => sum + p.views, 0);
  const ctaViews = ctaPosts.reduce((sum, p) => sum + p.views, 0);
  assert.equal(allViews, 529839);
  assert.equal(ctaViews, 152952);

  const scenarios = computePreLaunchScenarios(preLaunch);
  assert.equal(Number(scenarios.actualRtrPct.toFixed(3)), 0.046);
  assert.equal(scenarios.rtrTone, 'danger');

  const bandung = participantInsights.regionDistribution.clusters.find(
    (c) => c.cluster === 'Bandung Raya'
  );
  assert.equal(bandung?.pct, 62.9);
  assert.equal(participantInsights.kpis.persisAffiliationPct, 47.1);

  const igChannel = participantInsights.acquisitionChannels.find((c) => c.channel === 'Instagram');
  assert.equal(igChannel?.pctOfTracked, 80.0);
});

test('weekly tracker totals match actual CTA views and registrants', () => {
  const { rows, total } = computeWeeklyTracker(MOCK_KOMIK_KHOAS_DATA.preLaunch.weeklyTracker);
  assert.equal(rows.length, 6);
  assert.equal(total.ctaContents, 9);
  assert.equal(total.viewsCta, 152952);
  assert.equal(total.newRegistrants, 70);
  assert.equal(Number(total.rtrActualPct.toFixed(3)), 0.046);
});

test('H-Day and Grand Launch calculations update accurately with input actuals', () => {
  const hDay = computeHDayMetrics({
    ...MOCK_KOMIK_KHOAS_DATA.preLaunch.hDayEvaluation,
    totalRegistrantsCutoff: 582,
    liveAttendeesActual: 466,
    liveBuyersActual: 186,
    followUpBuyersActual: 14,
  });
  assert.equal(Number(hDay.showUpRatePct.toFixed(1)), 80.1);
  assert.equal(hDay.totalPreLaunchBuyers, 200);
  assert.equal(Number(hDay.blendedConvPct.toFixed(1)), 34.4);
  assert.equal(hDay.evaluationTone, 'success');

  const gl = computeGrandLaunchMetrics(
    {
      targetFirstBuyers: 500,
      extraPdfDistribution: 100,
      totalPdfLinkClicks: 400,
      buyersFromViralPdf: 120,
      buyersFromIgDigital: 110,
      buyersFromOfflineO2O: 70,
    },
    hDay.totalPreLaunchBuyers
  );
  assert.equal(gl.combinedTotalBuyers, 500);
  assert.equal(gl.progressTo500Pct, 100);
  assert.equal(Number(gl.viralMultiplierPdfCh1.toFixed(2)), 0.4);
  assert.equal(gl.pdfClickToBuyerPct, 30);
  assert.equal(gl.ecosystemContributionTo500Pct, 64);
});

test('post-launch chapter revenue, Midtrans 1.5%, 50:50 split, and BEP progress', () => {
  const modified = structuredClone(MOCK_KOMIK_KHOAS_DATA.postLaunch);
  modified.chapters[0] = {
    ...modified.chapters[0],
    status: 'released',
    promoViews: 100000,
    webClicks: 3000,
    newCh1Readers: 1200,
    newBuyers: 200,
    retentionBuyers: 300,
    tierNewReleaseCount: 300, // 4,500,000
    tierPreSaleCount: 100, // 700,000
    tierRegulerCount: 100, // 1,100,000 -> Gross = 6,300,000
  };

  const summary = computePostLaunchSummary(modified);
  assert.equal(summary.releasedCount, 1);
  assert.equal(summary.totalGrossRevenueRp, 6300000);
  assert.equal(summary.totalMidtransFeeRp, 94500);
  assert.equal(summary.totalNetRevenueRp, 6205500);
  assert.equal(summary.creatorShareRp + summary.sinemusShareRp, summary.totalNetRevenueRp);
  assert.equal(summary.isBepReached, true);
  assert.equal(summary.bepProgressPct, 100);
  assert.equal(summary.chapters[0].retentionRatePct, 60);
});

test('target simulator computes views split 45/40/15 and 4 growth scenarios', () => {
  const out = runTargetSimulator(MOCK_KOMIK_KHOAS_DATA.postLaunch.defaultSimulator, 5000000);
  assert.equal(out.retentionReaders, 300);
  assert.equal(out.newBuyersNeeded, 700);
  assert.equal(out.viewsTikTok + out.viewsInstagramReels + out.viewsYouTubeShorts, out.targetTotalViews);
  assert.equal(out.creatorSharePerMonthRp + out.sinemusSharePerMonthRp, out.netRevenuePerMonthRp);

  const scenarios = buildGrowthScenarios(MOCK_KOMIK_KHOAS_DATA.postLaunch.defaultSimulator, 5000000);
  assert.equal(scenarios.length, 4);
  assert.equal(scenarios[0].buyersPerChapter, 391);
  assert.equal(scenarios[2].buyersPerChapter, 1000);
});

test('content filtering, format comparison, countdown, and CSV escaping work properly', () => {
  const ctaOnly = filterContentPosts(MOCK_KOMIK_KHOAS_DATA.contentInsights.posts, {
    onlyPreLaunchCta: true,
    format: 'ALL',
    account: 'ALL',
    campaign: 'ALL',
    search: '',
  });
  const summary = summarizeContentPosts(ctaOnly);
  assert.equal(summary.totalPosts, 9);
  assert.equal(summary.totalViews, 152952);

  const formats = computeFormatComparison(MOCK_KOMIK_KHOAS_DATA.contentInsights.posts);
  assert.equal(formats.length, 3);
  assert.equal(
    formats.reduce((sum, f) => sum + f.count, 0),
    25
  );

  const countdown = getNearestCountdown(
    DEFAULT_PRODUCTS[0].milestones,
    new Date('2026-11-26T12:00:00+07:00').getTime()
  );
  assert.ok(countdown);
  assert.equal(countdown.milestone.id, 'pre-launch');
  assert.equal(countdown.days, 15);

  assert.equal(formatRupiah(5000000), 'Rp5.000.000');
  const csv = toCsv(['Judul', 'Views'], [['Komik "Khoas", Ep. 1', 15000]]);
  assert.equal(csv, 'Judul,Views\r\n"Komik ""Khoas"", Ep. 1",15000');
});
