export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral';

export type ModuleId =
  | 'overview'
  | 'prelaunch'
  | 'sales'
  | 'content'
  | 'participants'
  | 'settings';

export interface ProductMilestone {
  id: string;
  label: string;
  shortLabel: string;
  isoDate: string;
  displayDate: string;
}

export interface ProductConfig {
  id: string;
  name: string;
  shortName: string;
  organization: string;
  category: string;
  description: string;
  defaultAppsScriptUrl: string;
  defaultApiKey: string;
  milestones: ProductMilestone[];
  targets: {
    preLaunchRegistrants: number;
    preLaunchCtaViews: number;
    targetRtrPct: number;
    preLaunchBuyers: number;
    grandLaunchFirstBuyers: number;
    postLaunchBuyersPerChapter: number;
    postLaunchRetentionTargetPct: number;
    workingCapitalBepRp: number;
    midtransFeePct: number;
    creatorSharePct: number;
    sinemusSharePct: number;
  };
}

export interface SpreadsheetSource {
  id: string;
  name: string;
  description: string;
  tabs: string[];
  url: string;
}

export interface DashboardMeta {
  productId: string;
  productName: string;
  organization: string;
  generatedAt: string;
  dataAsOf: string;
  maskedContacts: boolean;
  sources: SpreadsheetSource[];
  dataNotes?: {
    contentFallbackReason?: string;
    institutionFallbackReason?: string;
  };
}

export interface WeeklyFunnelRow {
  weekCode: string; // M0..M5
  label: string;
  period: string;
  status: 'completed' | 'active' | 'upcoming';
  ctaContents: number;
  viewsCta: number;
  reachCta: number;
  profileVisits: number;
  newRegistrants: number;
  targetRtrPct: number;
}

export interface PreLaunchScenarioRow {
  id: string;
  name: string;
  targetBuyers: number;
  requiredRegistrants: number;
  requiredViewsAtTargetRtr: number;
  estimatedContentsNeeded: number;
  contributionTo500Pct: number;
  note: string;
}

export interface PreLaunchHDayActuals {
  totalRegistrantsCutoff: number;
  liveAttendeesActual: number;
  liveBuyersActual: number;
  followUpBuyersActual: number;
  targetShowUpRatePct: number; // 80
  targetLiveBuyRatePct: number; // 40
  targetNoShowBuyRatePct: number; // 12
  targetBlendedConvPct: number; // 34.4
}

export interface GrandLaunchActuals {
  targetFirstBuyers: number; // 500
  extraPdfDistribution: number;
  totalPdfLinkClicks: number;
  buyersFromViralPdf: number;
  buyersFromIgDigital: number;
  buyersFromOfflineO2O: number;
}

export interface PreLaunchData {
  preLaunchEventIso: string;
  grandLaunchEventIso: string;
  targets: {
    viewsCta: number; // 582000
    rtrPct: number; // 0.10
    registrants: number; // 582
    showUpPct: number; // 80
    liveAttendees: number; // 466
    blendedConvPct: number; // 34.4
    preLaunchBuyers: number; // 200
  };
  actuals: {
    registrants: number; // 70
    ctaContents: number; // 9
    viewsCta: number; // 152952
    reachCta: number;
    profileVisitsCta: number;
    allTimeContents: number; // 25
    allTimeViews: number; // 529839
    allTimeReach: number;
    allTimeErvPct: number;
    ctaErvPct: number;
  };
  pacingAndDiagnosis: {
    diagnosisHeadline: string;
    diagnosisTone: StatusTone;
    tacticalPoints: string[];
    daysRemaining: number;
    campaignElapsedDays: number;
    actualDailyRunRate: number;
    requiredDailyRunRate: number;
    avgViewsPerCtaContent: number;
  };
  contributionScenarios: PreLaunchScenarioRow[];
  weeklyTracker: WeeklyFunnelRow[];
  hDayEvaluation: PreLaunchHDayActuals;
  grandLaunchEvaluation: GrandLaunchActuals;
}

export interface ChapterRow {
  chapterNumber: number; // 2..13
  chapterLabel: string;
  releaseDate: string;
  monthIndex: 1 | 2 | 3;
  monthLabel: string;
  status: 'released' | 'scheduled';
  promoViews: number;
  webClicks: number;
  newCh1Readers: number;
  newBuyers: number;
  retentionBuyers: number;
  tierNewReleaseCount: number; // 15 Koin
  tierPreSaleCount: number; // 7 Koin
  tierRegulerCount: number; // 11 Koin
  targetBuyers: number; // 1000
  prevChapterBuyers: number;
}

export interface SimulatorParams {
  targetReadersPerMonth: number;
  lastMonthReaders: number;
  retentionPct: number;
  cr1Pct: number; // Klik -> Baca Ch 1 Gratis
  cr2Pct: number; // Baca Ch 1 -> Beli
  blendedCtrPct: number;
  arpuRp: number;
  midtransFeePct: number;
}

export interface PostLaunchData {
  bepCapitalTargetRp: number; // 5000000
  midtransFeePct: number; // 1.5
  creatorSharePct: number; // 50
  sinemusSharePct: number; // 50
  coinRateRp: number; // 1000 per coin
  tierPricesRp: {
    newRelease: number; // 15000 (15 Koin)
    preSale: number; // 7000 (7 Koin)
    reguler: number; // 11000 (11 Koin)
  };
  chapters: ChapterRow[];
  defaultSimulator: SimulatorParams;
}

export type ContentFormat = 'REELS' | 'CAROUSEL' | 'FEED';
export type ContentAccount = '@sineasmuslim.id' | '@madrasahpena' | '@ucupilem';
export type ContentCampaign =
  | 'KONTEN VIRALITAS/RELATABLE'
  | 'OFFICIAL ANNOUNCEMENT'
  | 'ORIGIN STORY SERIES'
  | 'TEASING'
  | 'MOTION COMIC SERIES';

export interface ContentPost {
  id: string;
  date: string;
  title: string;
  isPreLaunchCta: boolean;
  format: ContentFormat;
  account: ContentAccount;
  campaign: ContentCampaign;
  views: number;
  reach: number;
  nonFollowerPct: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  interactions: number;
  ervPct: number;
  profileVisits: number;
  follows: number;
  finding: string;
  evaluation: string;
  postUrl: string;
}

export interface MediaPartner {
  id: string;
  name: string;
  platform: string;
  scheme: string;
  audienceReach: string;
  status: 'Aktif' | 'Terjadwal' | 'Negosiasi';
}

export interface KolTalent {
  id: string;
  name: string;
  category: string;
  instagramHandle: string;
  contentFocus: string;
  status: 'Confirmed' | 'Briefing' | 'Outreach';
}

export interface ContentInsightsData {
  posts: ContentPost[];
  mediaPartners: MediaPartner[];
  kolTalents: KolTalent[];
}

export interface DailyRegistrationPoint {
  date: string;
  label: string;
  daily: number;
  cumulative: number;
  targetCumulative: number;
  isFuture?: boolean;
}

export interface AuditParticipantItem {
  id: string;
  registeredAt: string;
  name: string;
  issueType: 'Email Bermasalah' | 'Data Duplikat' | 'Usia Non-Angka';
  emailMasked: string;
  emailFull: string;
  whatsappMasked: string;
  whatsappFull: string;
  rawAge: string;
  followUpNote: string;
  resolved: boolean;
}

export interface AiDailyRecommendation {
  id: string;
  category: string;
  finding: string;
  action: string;
  priority: 'Tinggi' | 'Sedang';
}

export interface ParticipantInsightsData {
  kpis: {
    totalRegistrants: number; // 70
    latestRegistrantNote: string;
    avgPerDay: number; // 6.4
    last7DaysTotal: number;
    peakDayDate: string;
    peakDayCount: number;
    uniqueCount: number; // 68
    duplicateCount: number; // 2
    topSessionName: string; // Malam
    topSessionPct: number;
    regionDominanceLabel: string; // Bandung Raya 62,9%
    persisAffiliationPct: number; // 47.1
    persisAffiliationCount: number; // 33
    primaryChannelLabel: string; // Instagram 80,0%
    emailValidityPct: number;
    validEmailCount: number;
  };
  dailyTrend: DailyRegistrationPoint[];
  sessionDistribution: Array<{
    session: 'Malam' | 'Sore' | 'Siang' | 'Pagi';
    timeRange: string;
    count: number;
    pct: number;
  }>;
  broadcastRecommendation: string;
  ageProfile: {
    averageAge: number;
    youngestAge: number;
    oldestAge: number;
    youth15To22Pct: number;
    brackets: Array<{
      bracket: string;
      count: number;
      pct: number;
    }>;
  };
  regionDistribution: {
    clusters: Array<{
      cluster: 'Bandung Raya' | 'Jawa Barat Non-Bandung' | 'Luar Jawa Barat';
      count: number;
      pct: number;
    }>;
    topCities: Array<{
      city: string;
      cluster: string;
      count: number;
      pct: number;
    }>;
  };
  institutionBreakdown: {
    educationLevels: Array<{
      level: string;
      count: number;
      pct: number;
    }>;
    affiliationSplit: Array<{
      label: string;
      count: number;
      pct: number;
    }>;
    topInstitutions: Array<{
      name: string;
      affiliation: 'PERSIS/PPI' | 'Umum';
      count: number;
    }>;
  };
  acquisitionChannels: Array<{
    channel: 'Instagram' | 'WhatsApp' | 'Rekomendasi Teman' | 'Belum Terdata';
    count: number;
    pctOfTotal: number;
    pctOfTracked: number | null;
  }>;
  auditItems: AuditParticipantItem[];
  dailyRecommendations: AiDailyRecommendation[];
}

export interface DashboardPayload {
  meta: DashboardMeta;
  preLaunch: PreLaunchData;
  postLaunch: PostLaunchData;
  contentInsights: ContentInsightsData;
  participantInsights: ParticipantInsightsData;
}

export interface ApiSettings {
  adminPin: string;
  autoRefreshMs: 0 | 60000 | 300000;
}

export interface ConnectionStatus {
  mode: 'live' | 'demo';
  lastSyncedAt: string | null;
  errorMessage: string | null;
  rawErrorSnippet: string | null;
  activeUrl: string;
  isDemoFallback: boolean;
}

export interface CampaignConfigUpdatePayload {
  targetRegistrants: number;
  targetPreLaunchBuyers: number;
  targetFirstBuyers: number;
  targetViewsCta: number;
  targetRtrPct: number;
  preLaunchEventIso: string;
  grandLaunchEventIso: string;
  preSalePriceRp: number;
  preSaleCoins: number;
}

export interface LocalEditsStore {
  config?: CampaignConfigUpdatePayload;
  weeklyRows?: Record<string, WeeklyFunnelRow>;
  chapters?: Record<number, ChapterRow>;
  hDay?: {
    liveAttendeesActual: number;
    liveBuyersActual: number;
    followUpBuyersActual: number;
  };
  grandLaunch?: {
    extraPdfDistribution: number;
    totalPdfLinkClicks: number;
    buyersFromViralPdf: number;
    buyersFromIgDigital: number;
    buyersFromOfflineO2O: number;
  };
  contentPosts?: Record<string, ContentPost>;
  updatedAt?: string;
}

export type QuantitativePriority = 'Kritis' | 'Tinggi' | 'Pantau';

export interface QuantitativeGapSegment {
  text: string;
  bold?: boolean;
}

export interface QuantitativeDataAction {
  id: string;
  title: string;
  priority: QuantitativePriority;
  segments: QuantitativeGapSegment[];
}

export type AiFindingPriority = 'Kritis' | 'Tinggi' | 'Peluang';
export type AiFindingCategory =
  | 'Funnel'
  | 'Konten'
  | 'Komunitas & Wilayah'
  | 'Kualitas Data';

export interface AiPriorityFinding {
  id: string;
  priority: AiFindingPriority;
  category: AiFindingCategory;
  finding: string;
  actionItems: string[];
}

