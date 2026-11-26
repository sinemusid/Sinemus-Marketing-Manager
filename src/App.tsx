import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarClock, Info, X } from 'lucide-react';
import {
  APPS_SCRIPT_URL,
  fetchLiveDashboardData,
  loadApiSettings,
  postAppsScriptUpdate,
  requestServerAiInsights,
  saveApiSettings,
} from './config/api';
import {
  DEFAULT_PRODUCTS,
  getActiveProductId,
  loadProducts,
  saveCustomProduct,
  setActiveProductId,
} from './config/products';
import { MOCK_KOMIK_KHOAS_DATA } from './data/mockData';
import type {
  AiPriorityFinding,
  ApiSettings,
  CampaignConfigUpdatePayload,
  ChapterRow,
  ConnectionStatus,
  ContentPost,
  DashboardPayload,
  LocalEditsStore,
  ModuleId,
  ProductConfig,
  WeeklyFunnelRow,
} from './types/dashboard';
import { getNearestCountdown } from './utils/analytics';
import {
  buildLiveDataSummaryForAi,
  generateQuantitativeDataActions,
  generateRuleBasedFindings,
  loadCompletedFindingIds,
  normalizeGeminiFindings,
  saveCompletedFindingIds,
} from './utils/aiInsights';
import { formatTimeWib } from './utils/formatters';
import {
  applyAllLocalEdits,
  buildDynamicMilestones,
  extractCampaignConfig,
  loadLocalEdits,
  saveLocalEdits,
  summarizeConfigChanges,
} from './utils/localEdits';
import { NAV_ITEMS, Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import {
  EditCampaignConfigModal,
  EditWeeklyRowModal,
  PinVerifyModal,
  UpsertContentModal,
} from './components/modals/EditModals';
import { OverviewModule } from './components/modules/OverviewModule';
import { PreLaunchModule } from './components/modules/PreLaunchModule';
import { SalesModule } from './components/modules/SalesModule';
import { ContentModule } from './components/modules/ContentModule';
import { ParticipantsModule } from './components/modules/ParticipantsModule';
import { SettingsModule } from './components/modules/SettingsModule';
import { LoadingSkeleton, ModalDialog } from './components/ui/Primitives';
import { ToastContainer, type ToastMessage } from './components/ui/Toast';

function createInitialPayloadForProduct(product: ProductConfig): DashboardPayload {
  const base = structuredClone(MOCK_KOMIK_KHOAS_DATA);
  base.meta.productId = product.id;
  base.meta.productName = product.name;
  base.meta.organization = product.organization;
  return base;
}

export default function App() {
  const [products, setProducts] = useState<ProductConfig[]>(() => loadProducts());
  const [activeProductId, setActiveProdIdState] = useState<string>(() => getActiveProductId());
  const activeProduct = useMemo(
    () => products.find((p) => p.id === activeProductId) ?? products[0] ?? DEFAULT_PRODUCTS[0],
    [products, activeProductId]
  );

  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [apiSettings, setApiSettings] = useState<ApiSettings>(() =>
    loadApiSettings(activeProduct.id)
  );

  const [baseDashboardData, setBaseDashboardData] = useState<DashboardPayload>(() =>
    createInitialPayloadForProduct(activeProduct)
  );
  const [localEdits, setLocalEdits] = useState<LocalEditsStore>(() =>
    loadLocalEdits(activeProduct.id)
  );

  const dashboardData = useMemo(
    () => applyAllLocalEdits(baseDashboardData, localEdits),
    [baseDashboardData, localEdits]
  );

  const dynamicMilestones = useMemo(
    () =>
      buildDynamicMilestones(
        activeProduct.milestones,
        dashboardData.preLaunch.preLaunchEventIso,
        dashboardData.preLaunch.grandLaunchEventIso
      ),
    [
      activeProduct.milestones,
      dashboardData.preLaunch.preLaunchEventIso,
      dashboardData.preLaunch.grandLaunchEventIso,
    ]
  );

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);
  const [contactsUnlocked, setContactsUnlocked] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Inline Edit Mode + Modals State
  const [editMode, setEditMode] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const pendingEditActionRef = useRef<(() => void) | null>(null);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [weeklyModalState, setWeeklyModalState] = useState<{ open: boolean; weekCode?: string }>({
    open: false,
  });
  const [contentModalState, setContentModalState] = useState<{
    open: boolean;
    post: ContentPost | null;
  }>({ open: false, post: null });

  // AI Findings & Action Checklist State
  const [geminiFindings, setGeminiFindings] = useState<AiPriorityFinding[] | null>(null);
  const [isAnalyzingAi, setIsAnalyzingAi] = useState(false);
  const [aiLastAnalyzedNote, setAiLastAnalyzedNote] = useState<string | null>(null);
  const [completedAiMap, setCompletedAiMap] = useState<Record<string, boolean>>(() =>
    loadCompletedFindingIds(activeProduct.id)
  );

  const quantitativeActions = useMemo(
    () => generateQuantitativeDataActions(dashboardData),
    [dashboardData]
  );
  const ruleBasedFindings = useMemo(
    () => generateRuleBasedFindings(dashboardData),
    [dashboardData]
  );
  const activeAiFindings = geminiFindings ?? ruleBasedFindings;
  const activeAiSource: 'gemini' | 'rule-based' = geminiFindings ? 'gemini' : 'rule-based';

  const [connection, setConnection] = useState<ConnectionStatus>({
    mode: 'demo',
    lastSyncedAt: MOCK_KOMIK_KHOAS_DATA.meta.generatedAt,
    errorMessage: null,
    rawErrorSnippet: null,
    activeUrl: activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL,
    isDemoFallback: true,
  });

  // Add Product Modal State
  const [addProductOpen, setAddProductOpen] = useState(false);
  const [newProductForm, setNewProductForm] = useState({
    name: '',
    category: 'IP Komik Digital',
    organization: 'Sinemus · PT Sineas Muslim Indonesia',
    description: '',
    appsScriptUrl: '',
  });

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, tone, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistLocalEdits = useCallback(
    (updater: (prev: LocalEditsStore) => LocalEditsStore) => {
      setLocalEdits((prev) => {
        const next = updater(prev);
        saveLocalEdits(activeProduct.id, next);
        return next;
      });
    },
    [activeProduct.id]
  );

  const syncData = useCallback(
    async (
      options: {
        nocache?: boolean;
        silent?: boolean;
        settingsOverride?: ApiSettings;
        pinOverride?: string;
        productOverride?: ProductConfig;
      } = {}
    ): Promise<boolean> => {
      const prod = options.productOverride ?? activeProduct;
      const cfg = options.settingsOverride ?? apiSettings;
      const activeUrl = prod.defaultAppsScriptUrl || APPS_SCRIPT_URL;
      const activePin = options.pinOverride ?? cfg.adminPin;

      setIsRefreshing(true);
      try {
        // Always call ?action=all&nocache=1 directly against the hardcoded URL
        const result = await fetchLiveDashboardData(activeUrl, {
          nocache: options.nocache ?? true,
          pin: activePin,
        });

        if (result.ok && result.data) {
          setBaseDashboardData(result.data);
          if (!result.data.meta.maskedContacts) {
            setContactsUnlocked(true);
          }
          setConnection({
            mode: 'live',
            lastSyncedAt: result.data.meta.generatedAt || new Date().toISOString(),
            errorMessage: null,
            rawErrorSnippet: null,
            activeUrl,
            isDemoFallback: false,
          });
          if (!options.silent) {
            pushToast('success', 'Data Live tersinkronisasi', `Endpoint ${prod.name} diperbarui.`);
          }
          return true;
        }

        // Fallback to Demo Mode with original error + raw snippet for Settings debugging
        setConnection({
          mode: 'demo',
          lastSyncedAt: MOCK_KOMIK_KHOAS_DATA.meta.generatedAt,
          errorMessage: result.error ?? 'Koneksi API gagal.',
          rawErrorSnippet: result.rawSnippet ?? null,
          activeUrl,
          isDemoFallback: true,
        });
        if (!options.silent) {
          pushToast('error', 'Sinkronisasi Live gagal', result.error);
        }
        return false;
      } finally {
        setIsRefreshing(false);
        setIsInitialLoading(false);
      }
    },
    [activeProduct, apiSettings, pushToast]
  );

  // Auto-connect immediately on mount or product switch to ${APPS_SCRIPT_URL}?action=all&nocache=1
  useEffect(() => {
    const loaded = loadApiSettings(activeProduct.id);
    setApiSettings(loaded);
    setLocalEdits(loadLocalEdits(activeProduct.id));
    setCompletedAiMap(loadCompletedFindingIds(activeProduct.id));
    setGeminiFindings(null);
    setAiLastAnalyzedNote(null);
    setBaseDashboardData(createInitialPayloadForProduct(activeProduct));
    setContactsUnlocked(false);
    setEditMode(false);
    void syncData({
      nocache: true,
      silent: true,
      settingsOverride: loaded,
      productOverride: activeProduct,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProduct.id]);

  // Scroll to top cleanly when switching modules
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeModule]);

  // Optional auto-refresh timer
  useEffect(() => {
    if (!apiSettings.autoRefreshMs) return;
    const timer = window.setInterval(() => {
      void syncData({ nocache: true, silent: true });
    }, apiSettings.autoRefreshMs);
    return () => window.clearInterval(timer);
  }, [apiSettings.autoRefreshMs, syncData]);

  // PIN-gated Mode Edit helpers
  const requireEditAccess = useCallback(
    (onAllowed: () => void) => {
      if (editMode) {
        onAllowed();
        return;
      }
      if (apiSettings.adminPin.trim().length > 0) {
        setEditMode(true);
        onAllowed();
        return;
      }
      pendingEditActionRef.current = onAllowed;
      setPinModalOpen(true);
    },
    [editMode, apiSettings.adminPin]
  );

  const handleToggleEditMode = () => {
    if (editMode) {
      setEditMode(false);
      pushToast('info', 'Mode Edit dinonaktifkan', 'Dashboard kembali ke mode tampilan baca.');
      return;
    }
    if (apiSettings.adminPin.trim().length > 0) {
      setEditMode(true);
      pushToast('success', 'Mode Edit aktif', 'Anda dapat langsung mengubah target & data aktual.');
      return;
    }
    pendingEditActionRef.current = null;
    setPinModalOpen(true);
  };

  const handleConfirmEditPin = (enteredPin: string) => {
    const updatedSettings: ApiSettings = {
      ...apiSettings,
      adminPin: enteredPin,
    };
    setApiSettings(updatedSettings);
    saveApiSettings(activeProduct.id, updatedSettings);
    setEditMode(true);
    setPinModalOpen(false);
    pushToast('success', 'PIN terverifikasi — Mode Edit aktif', 'PIN Admin tersimpan lokal di browser.');

    const pending = pendingEditActionRef.current;
    pendingEditActionRef.current = null;
    if (pending) {
      pending();
    }
  };

  // AI Analysis Handler: refreshes BOTH Sub-Section 1 (latest live quantitative gaps) and Sub-Section 2 (AI tactical recommendations)
  const handleReanalyzeAi = useCallback(async () => {
    setIsAnalyzingAi(true);
    try {
      const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
      let latestPayload = dashboardData;

      // Refresh live source first so Sub-Section 1 & Sub-Section 2 both reflect the freshest spreadsheet state
      const liveRes = await fetchLiveDashboardData(activeUrl, {
        nocache: true,
        pin: apiSettings.adminPin,
      });
      if (liveRes.ok && liveRes.data) {
        setBaseDashboardData(liveRes.data);
        if (!liveRes.data.meta.maskedContacts) {
          setContactsUnlocked(true);
        }
        setConnection({
          mode: 'live',
          lastSyncedAt: liveRes.data.meta.generatedAt || new Date().toISOString(),
          errorMessage: null,
          rawErrorSnippet: null,
          activeUrl,
          isDemoFallback: false,
        });
        latestPayload = applyAllLocalEdits(liveRes.data, localEdits);
      }

      const summary = buildLiveDataSummaryForAi(latestPayload);
      const res = await requestServerAiInsights(summary);
      const nowLabel = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });

      if (res.ok && Array.isArray(res.findings)) {
        const normalized = normalizeGeminiFindings(res.findings);
        if (normalized.length > 0) {
          setGeminiFindings(normalized);
          setAiLastAnalyzedNote(
            `Gap kuantitatif & ${normalized.length} saran taktis Gemini AI diperbarui pada ${nowLabel} WIB.`
          );
          pushToast(
            'success',
            'Analisis AI & Data selesai',
            `Target gap kuantitatif dan ${normalized.length} rekomendasi taktis diperbarui.`
          );
          return;
        }
      }

      // Smart rule-based live analysis fallback
      setGeminiFindings(null);
      setAiLastAnalyzedNote(
        `Gap kuantitatif & saran taktis diperbarui otomatis dari data live pada ${nowLabel} WIB${
          res.reason === 'missing_api_key' ? ' (Gemini API key belum terpasang)' : ''
        }.`
      );
      pushToast(
        'info',
        'Data & Saran diperbarui',
        'Gap kuantitatif dan rekomendasi taktis dihitung ulang dari data live terkini.'
      );
    } finally {
      setIsAnalyzingAi(false);
    }
  }, [activeProduct.defaultAppsScriptUrl, apiSettings.adminPin, dashboardData, localEdits, pushToast]);

  const handleToggleAiDone = useCallback(
    (findingId: string) => {
      setCompletedAiMap((prev) => {
        const next = { ...prev, [findingId]: !prev[findingId] };
        saveCompletedFindingIds(activeProduct.id, next);
        return next;
      });
    },
    [activeProduct.id]
  );

  // Edit 1: Save Campaign Config & Targets (action: update_config)
  const handleSaveCampaignConfig = async (cfg: CampaignConfigUpdatePayload) => {
    // Always apply immediately to local state + localStorage for instant recalculation & persistence
    persistLocalEdits((prev) => ({ ...prev, config: cfg }));
    setGeminiFindings(null); // Re-sync rule-based findings immediately to updated targets

    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'update_config',
      pin: apiSettings.adminPin,
      payload: { ...cfg },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', summarizeConfigChanges(cfg));
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        `${summarizeConfigChanges(cfg)} — Proyeksi & progress bar telah terhitung ulang.`
      );
    }
  };

  // Edit 2A: Save Weekly Actuals (action: update_actual)
  const handleSaveWeeklyActual = async (row: WeeklyFunnelRow) => {
    persistLocalEdits((prev) => ({
      ...prev,
      weeklyRows: {
        ...(prev.weeklyRows ?? {}),
        [row.weekCode]: row,
      },
    }));
    setGeminiFindings(null);

    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'update_actual',
      pin: apiSettings.adminPin,
      payload: {
        entity: 'weekly_tracker',
        ...row,
      },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', `Data aktual minggu ${row.weekCode} diperbarui.`);
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        `Data minggu ${row.weekCode} tersimpan lokal dan RTR/total langsung terhitung ulang.`
      );
    }
  };

  // Edit 2B: Save H-Day Actuals (action: update_actual)
  const handleSubmitHDay = async (payload: {
    liveAttendeesActual: number;
    liveBuyersActual: number;
    followUpBuyersActual: number;
  }) => {
    persistLocalEdits((prev) => ({ ...prev, hDay: payload }));
    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'update_actual',
      pin: apiSettings.adminPin,
      payload: {
        entity: 'prelaunch_hday',
        ...payload,
      },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', 'Data Hari-H Pre-Launching diperbarui.');
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        'Metrik Show-Up & Blended Conversion langsung diperbarui di browser.'
      );
    }
  };

  // Edit 2C: Save Grand Launch Actuals (action: update_actual)
  const handleSubmitGrandLaunch = async (payload: {
    extraPdfDistribution: number;
    totalPdfLinkClicks: number;
    buyersFromViralPdf: number;
    buyersFromIgDigital: number;
    buyersFromOfflineO2O: number;
  }) => {
    persistLocalEdits((prev) => ({ ...prev, grandLaunch: payload }));
    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'update_actual',
      pin: apiSettings.adminPin,
      payload: {
        entity: 'grand_launch',
        ...payload,
      },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', 'Data Grand Launch diperbarui.');
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        'Progres target pembeli pertama & Viral Multiplier langsung diperbarui.'
      );
    }
  };

  // Edit 2D: Save Chapter Performance (action: update_actual)
  const handleUpdateChapter = async (chapter: ChapterRow) => {
    persistLocalEdits((prev) => ({
      ...prev,
      chapters: {
        ...(prev.chapters ?? {}),
        [chapter.chapterNumber]: chapter,
      },
    }));

    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'update_actual',
      pin: apiSettings.adminPin,
      payload: {
        entity: 'chapter_row',
        ...chapter,
      },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', `${chapter.chapterLabel} berhasil diperbarui.`);
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        `${chapter.chapterLabel} tersimpan lokal — Gross/Net Revenue & BEP terhitung ulang.`
      );
    }
  };

  // Edit 3: Upsert IG Content Metrics (action: upsert_content)
  const handleUpsertContent = async (post: ContentPost) => {
    persistLocalEdits((prev) => ({
      ...prev,
      contentPosts: {
        ...(prev.contentPosts ?? {}),
        [post.id]: post,
      },
    }));
    setGeminiFindings(null);

    const activeUrl = activeProduct.defaultAppsScriptUrl || APPS_SCRIPT_URL;
    const res = await postAppsScriptUpdate(activeUrl, {
      action: 'upsert_content',
      pin: apiSettings.adminPin,
      payload: { ...post },
    });

    if (res.ok) {
      pushToast('success', 'Tersimpan ke Spreadsheet', `Konten "${post.title}" berhasil disimpan.`);
    } else {
      pushToast(
        'info',
        'Tersimpan Lokal',
        `Konten "${post.title}" tersimpan lokal & ringkasan IG/Funnel diperbarui.`
      );
    }
  };

  const handleSelectProduct = (productId: string) => {
    setActiveProductId(productId);
    setActiveProdIdState(productId);
    setDemoBannerDismissed(false);
  };

  const handleSaveSettings = (next: ApiSettings) => {
    setApiSettings(next);
    saveApiSettings(activeProduct.id, next);
    pushToast('success', 'Pengaturan disimpan', 'PIN Admin & auto-refresh telah diperbarui.');
  };

  const handleUnlockContacts = async (pin: string): Promise<boolean> => {
    if (connection.mode === 'live') {
      const ok = await syncData({ nocache: true, silent: true, pinOverride: pin });
      if (ok) {
        setContactsUnlocked(true);
        const updatedSettings = { ...apiSettings, adminPin: pin };
        setApiSettings(updatedSettings);
        saveApiSettings(activeProduct.id, updatedSettings);
        pushToast('success', 'Data kontak penuh terbuka', 'Dimuat ulang dari Apps Script dengan PIN.');
        return true;
      }
      return false;
    }

    const expectedPin = apiSettings.adminPin.trim();
    if (expectedPin ? pin === expectedPin : pin.length >= 4) {
      setContactsUnlocked(true);
      pushToast('success', 'Mode Presentasi dinonaktifkan', 'Data kontak audit kini terlihat penuh.');
      return true;
    }
    return false;
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProductForm.name.trim();
    if (!trimmedName) return;
    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const newProd: ProductConfig = {
      ...DEFAULT_PRODUCTS[0],
      id: slug || `produk-${Date.now()}`,
      name: trimmedName,
      shortName: trimmedName.slice(0, 14),
      category: newProductForm.category.trim() || 'Produk Digital',
      organization: newProductForm.organization.trim() || 'Sinemus · PT Sineas Muslim Indonesia',
      description:
        newProductForm.description.trim() || `Dashboard performa marketing & sales ${trimmedName}.`,
      defaultAppsScriptUrl: newProductForm.appsScriptUrl.trim() || APPS_SCRIPT_URL,
    };
    const nextList = saveCustomProduct(newProd);
    setProducts(nextList);
    handleSelectProduct(newProd.id);
    setAddProductOpen(false);
    setNewProductForm({
      name: '',
      category: 'IP Komik Digital',
      organization: 'Sinemus · PT Sineas Muslim Indonesia',
      description: '',
      appsScriptUrl: '',
    });
    pushToast('success', `Produk "${newProd.name}" ditambahkan`, 'Produk baru telah diaktifkan.');
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        products={products}
        activeProduct={activeProduct}
        onSelectProduct={handleSelectProduct}
        onOpenAddProduct={() => setAddProductOpen(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          pageTitle={activeNav.label}
          product={activeProduct}
          milestones={dynamicMilestones}
          connection={connection}
          isRefreshing={isRefreshing}
          editMode={editMode}
          onToggleEditMode={handleToggleEditMode}
          onRefresh={() => void syncData({ nocache: true })}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
          {/* Compact Mobile-Only Countdown & Sync Status Strip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs md:hidden">
            {(() => {
              const cd = getNearestCountdown(dynamicMilestones);
              return cd ? (
                <span className="inline-flex items-center gap-1.5 text-[#0F172A]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
                  <span className="text-[#64748B]">{cd.milestone.shortLabel}:</span>
                  <span className="font-mono font-semibold tabular-nums">{cd.label}</span>
                </span>
              ) : null;
            })()}
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                connection.mode === 'live' ? 'text-[#059669]' : 'text-[#475569]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connection.mode === 'live' ? 'bg-[#059669]' : 'bg-[#64748B]'
                }`}
              />
              <span>{connection.mode === 'live' ? 'Live Sync' : 'Mode Demo'}</span>
              <span className="text-[#94A3B8]">·</span>
              <span className="tabular-nums text-[#64748B]">
                {formatTimeWib(connection.lastSyncedAt)}
              </span>
            </span>
          </div>

          {/* Subtle Fallback Info Banner only when Live API failed */}
          {connection.mode === 'demo' && !isInitialLoading && !demoBannerDismissed && activeModule !== 'settings' && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-2.5 text-xs text-[#92400E]">
              <div className="flex items-center gap-2 min-w-0">
                <Info className="h-4 w-4 shrink-0 text-[#D97706]" strokeWidth={1.75} />
                <span>
                  Koneksi Live Sync sedang tidak dapat dijangkau — menampilkan data cadangan{' '}
                  <strong className="text-[#0F172A]">Mode Demo</strong>. Buka halaman Pengaturan
                  untuk melihat detail error atau mencoba sinkronisasi ulang.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveModule('settings')}
                  className="font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
                >
                  Cek Status Koneksi
                </button>
                <button
                  type="button"
                  onClick={() => setDemoBannerDismissed(true)}
                  aria-label="Sembunyikan banner info Mode Demo"
                  className="rounded p-1 text-[#B45309] hover:bg-[#FEF3C7]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {isInitialLoading ? (
            <LoadingSkeleton />
          ) : (
            <>
              {activeModule === 'overview' && (
                <OverviewModule
                  data={dashboardData}
                  editMode={editMode}
                  onNavigate={setActiveModule}
                  onOpenEditConfig={() => requireEditAccess(() => setConfigModalOpen(true))}
                  quantitativeActions={quantitativeActions}
                  aiFindings={activeAiFindings}
                  aiSource={activeAiSource}
                  isAnalyzingAi={isAnalyzingAi}
                  aiLastAnalyzedNote={aiLastAnalyzedNote}
                  completedAiMap={completedAiMap}
                  onToggleAiDone={handleToggleAiDone}
                  onReanalyzeAi={() => void handleReanalyzeAi()}
                />
              )}
              {activeModule === 'prelaunch' && (
                <PreLaunchModule
                  data={dashboardData}
                  editMode={editMode}
                  onRequireEditAccess={requireEditAccess}
                  onOpenEditConfig={() => requireEditAccess(() => setConfigModalOpen(true))}
                  onOpenEditWeekly={(weekCode) =>
                    requireEditAccess(() => setWeeklyModalState({ open: true, weekCode }))
                  }
                  onSubmitHDay={handleSubmitHDay}
                  onSubmitGrandLaunch={handleSubmitGrandLaunch}
                />
              )}
              {activeModule === 'sales' && (
                <SalesModule
                  data={dashboardData}
                  editMode={editMode}
                  onRequireEditAccess={requireEditAccess}
                  onUpdateChapter={handleUpdateChapter}
                />
              )}
              {activeModule === 'content' && (
                <ContentModule
                  data={dashboardData}
                  editMode={editMode}
                  onOpenUpsertContent={(post) =>
                    requireEditAccess(() => setContentModalState({ open: true, post }))
                  }
                />
              )}
              {activeModule === 'participants' && (
                <ParticipantsModule
                  data={dashboardData}
                  contactsUnlocked={contactsUnlocked}
                  onUnlockContacts={handleUnlockContacts}
                  onLockContacts={() => setContactsUnlocked(false)}
                />
              )}
              {activeModule === 'settings' && (
                <SettingsModule
                  data={dashboardData}
                  product={activeProduct}
                  products={products}
                  settings={apiSettings}
                  connection={connection}
                  isSyncing={isRefreshing}
                  onSaveSettings={handleSaveSettings}
                  onSyncLiveNow={async (override) => {
                    await syncData({ nocache: true, settingsOverride: override });
                  }}
                  onOpenAddProduct={() => setAddProductOpen(true)}
                  onSelectProduct={handleSelectProduct}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Inline Edit Modals */}
      <PinVerifyModal
        open={pinModalOpen}
        onClose={() => {
          setPinModalOpen(false);
          pendingEditActionRef.current = null;
        }}
        onConfirmPin={handleConfirmEditPin}
        existingPin={apiSettings.adminPin}
      />

      <EditCampaignConfigModal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        initialConfig={extractCampaignConfig(dashboardData)}
        onSave={handleSaveCampaignConfig}
      />

      <EditWeeklyRowModal
        open={weeklyModalState.open}
        onClose={() => setWeeklyModalState({ open: false })}
        rows={dashboardData.preLaunch.weeklyTracker}
        initialWeekCode={weeklyModalState.weekCode}
        onSave={handleSaveWeeklyActual}
      />

      <UpsertContentModal
        open={contentModalState.open}
        onClose={() => setContentModalState({ open: false, post: null })}
        editingPost={contentModalState.post}
        onSave={handleUpsertContent}
      />

      {/* Add Modular Product Modal */}
      <ModalDialog
        open={addProductOpen}
        onClose={() => setAddProductOpen(false)}
        title="Tambah Produk Baru"
        description="Konfigurasi modular untuk memantau performa produk lain di ekosistem Sinemus."
      >
        <form onSubmit={handleCreateProduct} className="space-y-4">
          <div>
            <label htmlFor="prod-name" className="block text-xs font-medium text-[#0F172A]">
              Nama Produk
            </label>
            <input
              id="prod-name"
              type="text"
              required
              value={newProductForm.name}
              onChange={(e) => setNewProductForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Mis. Film Pendek Sinemus / Komik Seri 2"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prod-cat" className="block text-xs font-medium text-[#0F172A]">
                Kategori Produk
              </label>
              <input
                id="prod-cat"
                type="text"
                value={newProductForm.category}
                onChange={(e) => setNewProductForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="prod-org" className="block text-xs font-medium text-[#0F172A]">
                Organisasi / Unit
              </label>
              <input
                id="prod-org"
                type="text"
                value={newProductForm.organization}
                onChange={(e) => setNewProductForm((p) => ({ ...p, organization: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label htmlFor="prod-url" className="block text-xs font-medium text-[#0F172A]">
              URL Web App Google Apps Script (Opsional)
            </label>
            <input
              id="prod-url"
              type="url"
              value={newProductForm.appsScriptUrl}
              onChange={(e) => setNewProductForm((p) => ({ ...p, appsScriptUrl: e.target.value }))}
              placeholder="Kosongkan untuk memakai URL default"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prod-desc" className="block text-xs font-medium text-[#0F172A]">
              Deskripsi Singkat
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={newProductForm.description}
              onChange={(e) => setNewProductForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Ringkasan target kampanye dan kanal utama produk."
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setAddProductOpen(false)}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Tambahkan Produk
            </button>
          </div>
        </form>
      </ModalDialog>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
