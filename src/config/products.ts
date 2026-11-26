import type { ProductConfig } from '../types/dashboard';
import { APPS_SCRIPT_URL, STORAGE_KEYS } from './api';

export const DEFAULT_PRODUCTS: ProductConfig[] = [
  {
    id: 'komik-khoas',
    name: 'Komik Khoas',
    shortName: 'Khoas',
    organization: 'Sinemus · PT Sineas Muslim Indonesia',
    category: 'IP Komik Digital',
    description: 'Campaign Pre-Launch, Grand Launch, & Sales Chapter Komik Khoas.',
    defaultAppsScriptUrl: APPS_SCRIPT_URL,
    defaultApiKey: '',
    milestones: [
      {
        id: 'pre-launch',
        label: 'Pre-Launching Komik Khoas',
        shortLabel: 'Pre-Launch',
        isoDate: '2026-12-11T19:30:00+07:00',
        displayDate: '11 Des 2026 · 19:30 WIB',
      },
      {
        id: 'grand-launch',
        label: 'Grand Launching Komik Khoas',
        shortLabel: 'Grand Launch',
        isoDate: '2026-12-27T08:00:00+07:00',
        displayDate: '27 Des 2026 · 08:00 WIB',
      },
    ],
    targets: {
      preLaunchRegistrants: 582,
      preLaunchCtaViews: 582000,
      targetRtrPct: 0.1,
      preLaunchBuyers: 200,
      grandLaunchFirstBuyers: 500,
      postLaunchBuyersPerChapter: 1000,
      postLaunchRetentionTargetPct: 60,
      workingCapitalBepRp: 5000000,
      midtransFeePct: 1.5,
      creatorSharePct: 50,
      sinemusSharePct: 50,
    },
  },
];

export function loadProducts(): ProductConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.CUSTOM_PRODUCTS);
    if (!raw) return DEFAULT_PRODUCTS;
    const custom = JSON.parse(raw) as ProductConfig[];
    if (!Array.isArray(custom)) return DEFAULT_PRODUCTS;
    const existingIds = new Set(DEFAULT_PRODUCTS.map((p) => p.id));
    return [...DEFAULT_PRODUCTS, ...custom.filter((p) => p && p.id && !existingIds.has(p.id))];
  } catch {
    return DEFAULT_PRODUCTS;
  }
}

export function saveCustomProduct(product: ProductConfig): ProductConfig[] {
  const all = loadProducts();
  const next = [...all.filter((p) => p.id !== product.id), product];
  const customOnly = next.filter((p) => !DEFAULT_PRODUCTS.some((d) => d.id === p.id));
  try {
    window.localStorage.setItem(STORAGE_KEYS.CUSTOM_PRODUCTS, JSON.stringify(customOnly));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getActiveProductId(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.ACTIVE_PRODUCT) || DEFAULT_PRODUCTS[0].id;
  } catch {
    return DEFAULT_PRODUCTS[0].id;
  }
}

export function setActiveProductId(productId: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.ACTIVE_PRODUCT, productId);
  } catch {
    // Ignore storage errors
  }
}
