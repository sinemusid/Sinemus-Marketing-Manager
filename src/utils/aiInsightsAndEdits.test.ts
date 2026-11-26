import test from 'node:test';
import assert from 'node:assert/strict';
import { MOCK_KOMIK_KHOAS_DATA } from '../data/mockData';
import {
  applyConfigUpdate,
  applyContentUpsert,
  applyWeeklyActualUpdate,
  extractCampaignConfig,
} from './localEdits';
import {
  buildLiveDataSummaryForAi,
  generateQuantitativeDataActions,
  generateRuleBasedFindings,
  normalizeGeminiFindings,
} from './aiInsights';
import { computePreLaunchScenarios } from './analytics';

test('applyConfigUpdate recalculates targets, pacing, RTR benchmark, and pre-sale pricing in real time', () => {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  const currentCfg = extractCampaignConfig(base);
  const nowMs = new Date('2026-11-26T12:00:00+07:00').getTime();

  const updated = applyConfigUpdate(
    base,
    {
      ...currentCfg,
      targetRegistrants: 600,
      targetPreLaunchBuyers: 250,
      targetFirstBuyers: 550,
      targetViewsCta: 600000,
      targetRtrPct: 0.12,
      preSalePriceRp: 9000,
      preSaleCoins: 9,
    },
    nowMs
  );

  assert.equal(updated.preLaunch.targets.registrants, 600);
  assert.equal(updated.preLaunch.targets.preLaunchBuyers, 250);
  assert.equal(updated.preLaunch.grandLaunchEvaluation.targetFirstBuyers, 550);
  assert.equal(updated.preLaunch.targets.viewsCta, 600000);
  assert.equal(updated.preLaunch.targets.rtrPct, 0.12);
  assert.equal(updated.postLaunch.tierPricesRp.preSale, 9000);
  assert.equal(updated.preLaunch.weeklyTracker[0].targetRtrPct, 0.12);

  const scenarios = computePreLaunchScenarios(updated.preLaunch);
  assert.equal(scenarios.remainingRegistrants, 600 - updated.preLaunch.actuals.registrants);
});

test('applyWeeklyActualUpdate updates week metrics and re-aggregates preLaunch actuals', () => {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  const m2 = base.preLaunch.weeklyTracker.find((r) => r.weekCode === 'M2')!;
  const updated = applyWeeklyActualUpdate(base, {
    ...m2,
    viewsCta: m2.viewsCta + 20000,
    newRegistrants: m2.newRegistrants + 30,
  });

  assert.equal(updated.preLaunch.actuals.registrants, base.preLaunch.actuals.registrants + 30);
  assert.equal(updated.preLaunch.actuals.viewsCta, base.preLaunch.actuals.viewsCta + 20000);
  assert.equal(updated.participantInsights.kpis.totalRegistrants, updated.preLaunch.actuals.registrants);
});

test('applyContentUpsert inserts new CTA content and updates CTA/All-Time totals', () => {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  const updated = applyContentUpsert(base, {
    id: 'ig-test-new',
    date: '2026-11-27',
    title: 'Reels Teaser Baru CTA',
    isPreLaunchCta: true,
    format: 'REELS',
    account: '@sineasmuslim.id',
    campaign: 'OFFICIAL ANNOUNCEMENT',
    views: 50000,
    reach: 32000,
    nonFollowerPct: 60,
    likes: 1500,
    comments: 100,
    saves: 250,
    shares: 150,
    interactions: 2000,
    ervPct: 0,
    profileVisits: 420,
    follows: 80,
    finding: 'Strong hook',
    evaluation: 'Scale format',
    postUrl: 'https://instagram.com/reel/test',
  });

  assert.equal(updated.contentInsights.posts.length, base.contentInsights.posts.length + 1);
  assert.equal(updated.contentInsights.posts[0].ervPct, 4);
  assert.equal(updated.preLaunch.actuals.ctaContents, base.preLaunch.actuals.ctaContents + 1);
  assert.ok(updated.preLaunch.actuals.viewsCta > base.preLaunch.actuals.viewsCta);
});

test('generateQuantitativeDataActions computes all 5 mathematical gap items and recalculates on target edit', () => {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  const actions = generateQuantitativeDataActions(base);

  assert.equal(actions.length, 5);
  assert.deepEqual(
    actions.map((a) => a.title),
    [
      'Kebutuhan Sisa Pendaftar',
      'Gap Efisiensi RTR',
      'Kebutuhan Produksi Konten (Skenario RTR Aktual)',
      'Kebutuhan Views IG CTA (Skenario Target RTR)',
      'Audit Kualitas Data Peserta',
    ]
  );

  for (const action of actions) {
    assert.ok(['Kritis', 'Tinggi', 'Pantau'].includes(action.priority));
    assert.ok(action.segments.some((s) => s.bold));
  }

  const expectedInitialRemaining =
    base.preLaunch.targets.registrants - base.preLaunch.actuals.registrants;
  const item1Text = actions[0].segments.map((s) => s.text).join('');
  assert.ok(item1Text.includes(`${expectedInitialRemaining} pendaftar`));

  // Edit target registrants to 620 and verify real-time recalculation
  const currentCfg = extractCampaignConfig(base);
  const updated = applyConfigUpdate(
    base,
    { ...currentCfg, targetRegistrants: 620, targetRtrPct: 0.15 },
    new Date('2026-11-26T12:00:00+07:00').getTime()
  );
  const updatedActions = generateQuantitativeDataActions(updated);
  const expectedUpdatedRemaining = 620 - updated.preLaunch.actuals.registrants;
  const updatedItem1Text = updatedActions[0].segments.map((s) => s.text).join('');
  const updatedItem2Text = updatedActions[1].segments.map((s) => s.text).join('');
  assert.ok(updatedItem1Text.includes(`${expectedUpdatedRemaining} pendaftar`));
  assert.ok(updatedItem2Text.includes('0,15%'));
});

test('generateRuleBasedFindings produces tactical recommendations and normalizeGeminiFindings sanitizes categories', () => {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  const summary = buildLiveDataSummaryForAi(base);
  assert.ok(summary.funnel);
  assert.ok(summary.contentIg);
  assert.ok(summary.participants);

  const ruleFindings = generateRuleBasedFindings(base);
  assert.ok(ruleFindings.length >= 4 && ruleFindings.length <= 5);
  for (const f of ruleFindings) {
    assert.ok(['Kritis', 'Tinggi', 'Peluang'].includes(f.priority));
    assert.ok(['Funnel', 'Konten', 'Komunitas & Wilayah', 'Kualitas Data'].includes(f.category));
    assert.ok(f.finding.length > 20);
    assert.ok(f.actionItems.length >= 1 && f.actionItems.length <= 2);
  }

  const normalized = normalizeGeminiFindings([
    {
      id: 'g1',
      priority: 'Kritis',
      category: 'Konten IG',
      finding: 'Konversi penonton menjadi pendaftar masih tertahan friksi klik.',
      actionItems: ['Pasang Link Sticker IG Story.', 'Pin komentar link pendaftaran.'],
    },
    {
      id: 'g2',
      priority: 'Peluang',
      category: 'Peserta & Wilayah',
      finding: 'Audiens Bandung Raya dominan untuk aktivasi luring.',
      actionItems: ['Siapkan undangan offline khusus Bandung Raya.'],
    },
    {
      id: 'bad-empty',
      priority: 'InvalidPrio',
      category: 'UnknownCat',
      finding: '',
      actionItems: [],
    },
  ]);

  assert.equal(normalized.length, 2);
  assert.equal(normalized[0].priority, 'Kritis');
  assert.equal(normalized[0].category, 'Konten');
  assert.equal(normalized[1].category, 'Komunitas & Wilayah');
  assert.equal(normalized[0].actionItems.length, 2);
});
