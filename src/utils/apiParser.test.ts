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

test('parseDashboardApiResponse returns clear error on ok:false or invalid JSON shapes', () => {
  const err1 = parseDashboardApiResponse({ ok: false, error: 'PIN salah' });
  assert.equal(err1.ok, false);
  assert.equal(err1.error, 'PIN salah');

  const err2 = parseDashboardApiResponse({ foo: 'bar' });
  assert.equal(err2.ok, false);
  assert.ok(err2.error && err2.error.length > 0);
});
