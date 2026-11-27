import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDashboardApiResponse } from './apiParser';
import { APPS_SCRIPT_URL, buildGetEndpoint } from '../config/api';

test('APPS_SCRIPT_URL is permanently hardcoded and buildGetEndpoint appends action=all&nocache=1', () => {
  assert.equal(
    APPS_SCRIPT_URL,
    'https://script.google.com/macros/s/AKfycby-75dAdfjBhj_g2VdzlPTkS3mGBf4_V1HPXztcv4nZsK75vaPWC7XRT3Qvi0fksJo7rA/exec'
  );
  const url = buildGetEndpoint(APPS_SCRIPT_URL, { action: 'all', nocache: true });
  assert.equal(url, `${APPS_SCRIPT_URL}?action=all&nocache=1`);
});

test('parseDashboardApiResponse parses wrapped response.data live Apps Script schema cleanly', () => {
  const sampleLive = {
    ok: true,
    data: {
      meta: {
        productName: 'Komik Khoas',
        organization: 'Sinemus (PT Sineas Muslim Indonesia)',
        syncedAt: '2026-11-27 04:38:15 WIB',
        sources: {
          dashboard: 'https://docs.google.com/spreadsheets/d/dash/edit',
          timeline: 'https://docs.google.com/spreadsheets/d/time/edit',
          participants: 'https://docs.google.com/spreadsheets/d/part/edit',
        },
      },
      dashboard: {
        preLaunch: {
          liveSummary: { totalRegistrants: 75 },
          igComparison: {
            ctaPreLaunch: { contentCount: 9, views: 152952, reach: 85348, erv: 0.0399, profileVisits: 295 },
            allTime: { contentCount: 25, views: 529839, reach: 276323, erv: 0.0702 },
          },
          pacingAndDiagnosis: {
            remainingDays: 14,
            actualRunRateDaily: 6.3,
            requiredRunRateDaily: 36.3,
            actualRtr: 0.00049,
            targetRtr: 0.001,
            diagnosisHeadline: 'RTR AKTUAL DI BAWAH TARGET 0.10%',
            diagnosisNotes: ['• Solusi 1'],
          },
        },
        postLaunch: {
          parameters: { rupiahPerCoin: 300, midtransServerFeePct: 0.015 },
          chapters: [],
        },
      },
      content: {
        items: [
          {
            id: 1,
            date: '26 Oktober 2026',
            idea: 'KHOAS AKAN DIANGKAT JADI KOMIK',
            format: 'REELS',
            account: '@ucupilem',
            campaignType: 'OFFICIAL ANNOUNCEMENT',
            isPreLaunchCta: true,
            views: 15006,
            reach: 10032,
            totalInteraction: 1351,
            ervPct: 9,
          },
        ],
      },
      participants: {
        totalParticipants: 75,
        piiMasked: true,
        kpi: { totalRegistrantsText: '75 Pendaftar', peakDayText: '26 Nov (21 Orang)' },
      },
    },
  };

  const res = parseDashboardApiResponse(sampleLive);
  assert.equal(res.ok, true);
  assert.ok(res.data);
  assert.equal(res.data.preLaunch.actuals.registrants, 75);
  assert.equal(res.data.preLaunch.actuals.viewsCta, 152952);
  assert.equal(res.data.meta.sources[0].url, 'https://docs.google.com/spreadsheets/d/dash/edit');
  assert.equal(res.data.postLaunch.coinRateRp, 300);
  assert.equal(res.data.postLaunch.chapters.length, 12); // per-section fallback for empty chapters
  assert.equal(res.data.contentInsights.posts.length, 1);
  assert.equal(res.data.participantInsights.kpis.peakDayCount, 21);
});

test('parseDashboardApiResponse accepts root-level object without data wrapper and partial optional fields', () => {
  const partialRoot = {
    meta: { productName: 'Komik Khoas' },
    participants: { totalParticipants: 82 },
  };
  const res = parseDashboardApiResponse(partialRoot);
  assert.equal(res.ok, true);
  assert.ok(res.data);
  assert.equal(res.data.preLaunch.actuals.registrants, 82);
  assert.equal(res.data.contentInsights.posts.length, 25); // falls back per-section
});

test('parseDashboardApiResponse parses new live Apps Script schema (updatedAt, marketing, participants.summary/items)', () => {
  const newSchemaLive = {
    ok: true,
    status: 'ok',
    updatedAt: '2026-11-26T22:53:37.534Z',
    data: {
      marketing: {
        config: {
          targetPembeli: 200,
          targetPendaftar: 582,
          targetViewsCTA: 195000,
          hargaKoinPreSale: 0.0103,
          targetRTR: 0.001,
          launchDate: '2026-12-11',
        },
        kpi: { totalPendaftar: 0, rtrAktual: 0 },
        igComparison: { ctaCount: 0, ctaViews: 0, allTimeViews: 0 },
        weeklyTracker: [],
        chapters: [{ chapter: 'Chapter 2', targetPembeli: 1000, aktualPembeli: 0, status: 'Belum Rilis' }],
      },
      content: {
        total: 1,
        ctaTotal: 0,
        items: [{ rowIndex: 2, tanggal: '', judul: 'Definisi kampanye', views: 0, reach: 0, interactions: 0 }],
      },
      participants: {
        summary: {
          totalPendaftar: 75,
          rataRataHarian: 6.8,
          emailValidText: '75 / 75 (100.0%)',
          duplikatText: '0 Entri Duplikat (75 Pendaftar Unik dari 75 Total Entri)',
        },
        total: 75,
        items: [
          {
            tanggal: '2026-11-25',
            nama: 'A',
            email: 'a***@gmail.com',
            whatsapp: '0812****111',
            usia: 18,
            kota: 'Bandung Raya',
            instansi: 'Bandung Raya',
            afiliasiPersis: 'Mahasiswa/Kampus',
            kanal: 'IG',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
          {
            tanggal: '2026-11-26',
            nama: 'B',
            email: 'b***@gmail.com',
            whatsapp: '0812****222',
            usia: 16,
            kota: 'Garut',
            instansi: 'Jawa Barat Non-Bandung',
            afiliasiPersis: 'Pelajar SMA/SMK/MA/Pesantren',
            kanal: 'WA',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
          {
            tanggal: '2026-11-26',
            nama: 'C',
            email: 'c***@gmail.com',
            whatsapp: '0812****333',
            usia: '',
            kota: 'Bandung Raya',
            instansi: 'Bandung Raya',
            afiliasiPersis: 'Mahasiswa/Kampus',
            kanal: 'IG',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
        ],
      },
    },
  };

  const res = parseDashboardApiResponse(newSchemaLive);
  assert.equal(res.ok, true);
  assert.ok(res.data);
  assert.equal(res.data.meta.generatedAt, '2026-11-26T22:53:37.534Z');
  assert.equal(res.data.preLaunch.actuals.registrants, 75);
  assert.equal(res.data.preLaunch.pacingAndDiagnosis.actualDailyRunRate, 6.8);
  assert.equal(res.data.participantInsights.kpis.emailValidityPct, 100);
  assert.equal(res.data.participantInsights.kpis.validEmailCount, 75);
  assert.equal(res.data.participantInsights.kpis.duplicateCount, 0);
  assert.equal(res.data.participantInsights.kpis.peakDayDate, '26 Nov');
  assert.equal(res.data.participantInsights.kpis.peakDayCount, 2);
  assert.equal(res.data.participantInsights.dailyTrend.length, 2);
  assert.equal(res.data.postLaunch.tierPricesRp.preSale, 7000); // ignores bogus 0.0103
  assert.equal(res.data.contentInsights.posts.length, 25); // keeps fallback when all content items have 0 metrics
  assert.ok(res.data.meta.dataNotes?.contentFallbackReason);
  assert.equal(res.data.participantInsights.institutionBreakdown.topInstitutions.length, 0);
  assert.equal(res.data.participantInsights.institutionBreakdown.affiliationSplit.length, 0);
  assert.ok(res.data.meta.dataNotes?.institutionFallbackReason);

  // Also verify live aggregation once Apps Script maps real school names & PERSIS affiliation
  const fixedCols = structuredClone(newSchemaLive);
  fixedCols.data.participants.items = [
    {
      tanggal: '2026-11-26',
      nama: 'D',
      email: 'd@mail.com',
      whatsapp: '081',
      usia: 17,
      kota: 'Bandung Raya',
      instansi: 'PPI 1 Pajagalan',
      afiliasiPersis: 'PERSIS',
      kanal: 'IG',
      statusEmail: 'Valid',
      duplikat: 'Unik',
    },
    {
      tanggal: '2026-11-26',
      nama: 'E',
      email: 'e@mail.com',
      whatsapp: '082',
      usia: 19,
      kota: 'Bandung Raya',
      instansi: 'PPI 1 Pajagalan',
      afiliasiPersis: 'PERSIS',
      kanal: 'WA',
      statusEmail: 'Valid',
      duplikat: 'Unik',
    },
    {
      tanggal: '2026-11-26',
      nama: 'F',
      email: 'f@mail.com',
      whatsapp: '083',
      usia: 20,
      kota: 'Garut',
      instansi: 'UIN SGD Bandung',
      afiliasiPersis: 'Umum',
      kanal: 'IG',
      statusEmail: 'Valid',
      duplikat: 'Unik',
    },
  ];
  const resFixed = parseDashboardApiResponse(fixedCols);
  assert.equal(resFixed.ok, true);
  assert.equal(resFixed.data?.participantInsights.institutionBreakdown.topInstitutions[0].name, 'PPI 1 Pajagalan');
  assert.equal(resFixed.data?.participantInsights.institutionBreakdown.topInstitutions[0].count, 2);
  assert.equal(resFixed.data?.participantInsights.institutionBreakdown.affiliationSplit[0].count, 2);
});

test('parseDashboardApiResponse accurately syncs Non-PERSIS/Umum, klasterWilayah, sesiWaktu, live content.items, weeklyTracker, and dailyRecommendations', () => {
  const realShapePayload = {
    ok: true,
    updatedAt: '2026-11-27T01:00:00.000Z',
    data: {
      marketing: {
        config: {
          targetPendaftar: 582,
          targetViewsCTA: 195000,
          targetRTR: 0.001,
          launchDate: '2026-12-11',
        },
        kpi: { totalPendaftar: 0, rtrAktual: 0 },
        igComparison: { ctaCount: 0, ctaViews: 0, allTimeViews: 0 },
        weeklyTracker: [],
      },
      content: {
        items: [
          {
            tanggal: '26 Oktober 2026',
            judul: 'KHOAS AKAN DIANGKAT JADI KOMIK',
            format: 'REELS',
            akunPost: '@ucupilem',
            bentukCampaign: 'OFFICIAL ANNOUNCEMENT',
            isCTA: false,
            views: 15006,
            reach: 10032,
            interactions: 1351,
            profileVisit: 120,
            follow: 45,
            erv: 9.003,
            link: 'https://instagram.com/reel/1',
          },
          {
            tanggal: '2 Novemver 2026',
            judul: 'Teaser Khoas CTA #1',
            format: 'REELS',
            akunPost: '@sineasmuslim.id',
            bentukCampaign: 'PRE-LAUNCH CTA',
            isCTA: true,
            views: 100000,
            reach: 55000,
            interactions: 4500,
            profileVisit: 200,
            follow: 80,
            erv: 4.5,
            link: 'https://instagram.com/reel/2',
          },
          {
            tanggal: '2026-11-24',
            judul: 'Countdown Pre-Launch CTA #2',
            format: 'CAROUSEL',
            akunPost: '@madrasahpena',
            bentukCampaign: 'PRE-LAUNCH CTA',
            isCTA: true,
            views: 62503,
            reach: 35333,
            interactions: 2066,
            profileVisit: 133,
            follow: 22,
            erv: 3.3,
            link: 'https://instagram.com/p/3',
          },
        ],
      },
      participants: {
        summary: {
          totalPendaftar: 4,
          rataRataHarian: 2.0,
          emailValidText: '4 / 4 (100.0%)',
          duplikatText: '0 Entri Duplikat (4 Pendaftar Unik dari 4 Total Entri)',
        },
        total: 4,
        items: [
          {
            tanggal: '2026-11-18',
            sesiWaktu: 'Malam',
            nama: 'A',
            email: 'a@mail.com',
            whatsapp: '081',
            usia: 18,
            kota: 'Bandung Raya',
            klasterWilayah: 'Bandung Raya',
            jenjang: 'Mahasiswa/Kampus',
            instansi: 'UIN Sunan Gunung Djati Bandung',
            afiliasiPersis: 'Non-PERSIS/Umum',
            kanal: 'Instagram',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
          {
            tanggal: '2026-11-24',
            sesiWaktu: 'Malam',
            nama: 'B',
            email: 'b@mail.com',
            whatsapp: '082',
            usia: 17,
            kota: 'Garut',
            klasterWilayah: 'Jawa Barat Non-Bandung',
            jenjang: 'Pelajar SMA/SMK/MA/Pesantren',
            instansi: 'MA Persis 60 Katapang',
            afiliasiPersis: 'Jaringan PERSIS/PPI',
            kanal: 'WhatsApp',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
          {
            tanggal: '2026-11-25',
            sesiWaktu: 'Pagi',
            nama: 'C',
            email: 'c@mail.com',
            whatsapp: '083',
            usia: 17,
            kota: 'Bandung Raya',
            klasterWilayah: 'Bandung Raya',
            jenjang: 'Pelajar SMA/SMK/MA/Pesantren',
            instansi: 'ma persis 60 katapang',
            afiliasiPersis: 'Jaringan PERSIS/PPI',
            kanal: 'Instagram',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
          {
            tanggal: '2026-11-26',
            sesiWaktu: 'Sore',
            nama: 'D',
            email: 'd@mail.com',
            whatsapp: '084',
            usia: 21,
            kota: 'Kendal',
            klasterWilayah: 'Luar Jawa Barat',
            jenjang: 'Mahasiswa/Kampus',
            instansi: 'sekolah',
            afiliasiPersis: 'Non-PERSIS/Umum',
            kanal: 'Instagram',
            statusEmail: 'Valid',
            duplikat: 'Unik',
          },
        ],
      },
    },
  };

  const res = parseDashboardApiResponse(realShapePayload);
  assert.equal(res.ok, true);
  assert.ok(res.data);

  // 1. Live content.items syncs preLaunch.actuals & posts cleanly (no content fallback)
  assert.equal(res.data.meta.dataNotes?.contentFallbackReason, undefined);
  assert.equal(res.data.contentInsights.posts.length, 3);
  assert.equal(res.data.contentInsights.posts[0].account, '@ucupilem');
  assert.equal(res.data.contentInsights.posts[1].date, '2026-11-02');
  assert.equal(res.data.preLaunch.actuals.ctaContents, 2);
  assert.equal(res.data.preLaunch.actuals.viewsCta, 162503);
  assert.equal(res.data.preLaunch.actuals.allTimeContents, 3);
  assert.equal(res.data.preLaunch.actuals.allTimeViews, 177509);

  // 2. Weekly tracker M0..M5 synced live with content CTA + participants
  const totalWeeklyReg = res.data.preLaunch.weeklyTracker.reduce((s, r) => s + r.newRegistrants, 0);
  const totalWeeklyViews = res.data.preLaunch.weeklyTracker.reduce((s, r) => s + r.viewsCta, 0);
  assert.equal(totalWeeklyReg, 4);
  assert.equal(totalWeeklyViews, 162503);

  // 3. Non-PERSIS/Umum must NOT be counted as PERSIS/PPI
  const aff = res.data.participantInsights.institutionBreakdown.affiliationSplit;
  assert.equal(aff[0].label, 'Jaringan PERSIS / PPI');
  assert.equal(aff[0].count, 2);
  assert.equal(aff[0].pct, 50);
  assert.equal(aff[1].label, 'Umum / Non-PERSIS');
  assert.equal(aff[1].count, 2);
  assert.equal(res.data.participantInsights.kpis.persisAffiliationPct, 50);

  // 4. Top institutions dedupes case-insensitively, filters generic 'sekolah', tags UIN as Umum
  const topInst = res.data.participantInsights.institutionBreakdown.topInstitutions;
  assert.equal(topInst.length, 2);
  assert.equal(topInst[0].name, 'MA Persis 60 Katapang');
  assert.equal(topInst[0].count, 2);
  assert.equal(topInst[0].affiliation, 'PERSIS/PPI');
  assert.equal(topInst[1].name, 'UIN Sunan Gunung Djati Bandung');
  assert.equal(topInst[1].affiliation, 'Umum');

  // 5. klasterWilayah accurately populates Jawa Barat Non-Bandung
  const clusters = res.data.participantInsights.regionDistribution.clusters;
  assert.equal(clusters.find((c) => c.cluster === 'Bandung Raya')?.count, 2);
  assert.equal(clusters.find((c) => c.cluster === 'Jawa Barat Non-Bandung')?.count, 1);
  assert.equal(clusters.find((c) => c.cluster === 'Luar Jawa Barat')?.count, 1);

  // 6. sesiWaktu aggregated live
  assert.equal(res.data.participantInsights.kpis.topSessionName, 'Malam');
  assert.equal(res.data.participantInsights.kpis.topSessionPct, 50);

  // 7. Dynamic dailyRecommendations reflect live counts (never stale '70 pendaftar' or '4 email')
  const recsText = res.data.participantInsights.dailyRecommendations
    .map((r) => `${r.finding} ${r.action}`)
    .join(' ');
  assert.ok(recsText.includes('4 dari target 582'));
  assert.ok(recsText.includes('100,0%'));
  assert.equal(recsText.includes('70 pendaftar'), false);
  assert.equal(recsText.includes('4 email tidak valid'), false);
});

test('parseDashboardApiResponse returns clear error on ok:false or invalid JSON shapes', () => {
  const err1 = parseDashboardApiResponse({ ok: false, error: 'PIN salah' });
  assert.equal(err1.ok, false);
  assert.equal(err1.error, 'PIN salah');

  const err2 = parseDashboardApiResponse({ foo: 'bar' });
  assert.equal(err2.ok, false);
  assert.ok(err2.error && err2.error.length > 0);
});
