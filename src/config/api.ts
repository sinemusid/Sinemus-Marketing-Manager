import type { ApiSettings, DashboardPayload } from '../types/dashboard';
import { parseDashboardApiResponse } from '../utils/apiParser';

/**
 * URL Google Apps Script Web App API tertanam permanen di dalam kode.
 * Aplikasi langsung melakukan fetch GET ke ${APPS_SCRIPT_URL}?action=all&nocache=1 saat dimuat.
 */
export const APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycby-75dAdfjBhj_g2VdzlPTkS3mGBf4_V1HPXztcv4nZsK75vaPWC7XRT3Qvi0fksJo7rA/exec';

export const STORAGE_KEYS = {
  API_SETTINGS_PREFIX: 'sinemus_analytics_api_settings_v2_',
  ACTIVE_PRODUCT: 'sinemus_analytics_active_product_v1',
  CUSTOM_PRODUCTS: 'sinemus_analytics_custom_products_v1',
} as const;

export function loadApiSettings(productId: string): ApiSettings {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEYS.API_SETTINGS_PREFIX}${productId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiSettings>;
      return {
        adminPin: typeof parsed.adminPin === 'string' ? parsed.adminPin : '',
        autoRefreshMs:
          parsed.autoRefreshMs === 60000 || parsed.autoRefreshMs === 300000 ? parsed.autoRefreshMs : 0,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    adminPin: '',
    autoRefreshMs: 0,
  };
}

export function saveApiSettings(productId: string, settings: ApiSettings): void {
  try {
    window.localStorage.setItem(
      `${STORAGE_KEYS.API_SETTINGS_PREFIX}${productId}`,
      JSON.stringify({
        adminPin: settings.adminPin,
        autoRefreshMs: settings.autoRefreshMs,
      })
    );
  } catch {
    // Ignore storage write errors
  }
}

export function buildGetEndpoint(
  baseUrl: string,
  params: {
    action: 'all' | 'ping';
    nocache?: boolean;
    pin?: string;
  }
): string {
  const url = new URL(baseUrl);
  url.searchParams.set('action', params.action);
  if (params.nocache) url.searchParams.set('nocache', '1');
  if (params.pin?.trim()) url.searchParams.set('pin', params.pin.trim());
  return url.toString();
}

export interface FetchDashboardResult {
  ok: boolean;
  data?: DashboardPayload;
  error?: string;
  rawSnippet?: string;
}

export async function fetchLiveDashboardData(
  baseUrl: string = APPS_SCRIPT_URL,
  options: { nocache?: boolean; pin?: string } = {}
): Promise<FetchDashboardResult> {
  const endpoint = buildGetEndpoint(baseUrl || APPS_SCRIPT_URL, {
    action: 'all',
    nocache: options.nocache ?? true,
    pin: options.pin,
  });

  let rawText = '';
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
    });

    rawText = await res.text();
    const rawSnippet = rawText.slice(0, 300);

    if (!res.ok) {
      return {
        ok: false,
        error: `HTTP ${res.status} (${res.statusText || 'Request Failed'}) saat mengambil data dari Apps Script.`,
        rawSnippet,
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch (parseErr) {
      const msg = parseErr instanceof Error ? parseErr.message : 'Invalid JSON';
      return {
        ok: false,
        error: `Gagal parsing JSON dari respons API: ${msg}`,
        rawSnippet,
      };
    }

    const normalized = parseDashboardApiResponse(parsedJson);
    if (!normalized.ok || !normalized.data) {
      return {
        ok: false,
        error: normalized.error || 'Respons JSON tidak dapat dinormalisasi.',
        rawSnippet,
      };
    }

    return {
      ok: true,
      data: normalized.data,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      error: `Gagal fetch ke Apps Script API: ${message}`,
      rawSnippet: rawText ? rawText.slice(0, 300) : undefined,
    };
  }
}

export async function pingAppsScriptApi(
  baseUrl: string = APPS_SCRIPT_URL
): Promise<{ ok: boolean; latencyMs: number; message: string; rawSnippet?: string }> {
  const startedAt = performance.now();
  let rawText = '';
  try {
    const endpoint = buildGetEndpoint(baseUrl || APPS_SCRIPT_URL, { action: 'ping' });
    const res = await fetch(endpoint, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    const latencyMs = Math.round(performance.now() - startedAt);
    rawText = await res.text();
    const rawSnippet = rawText.slice(0, 300);

    if (!res.ok) {
      return {
        ok: false,
        latencyMs,
        message: `Server merespons HTTP ${res.status}.`,
        rawSnippet,
      };
    }

    try {
      const json = JSON.parse(rawText) as { ok?: boolean; message?: string; status?: string };
      if (json.ok === false) {
        return {
          ok: false,
          latencyMs,
          message: json.message || 'Endpoint menolak permintaan ping.',
          rawSnippet,
        };
      }
      return {
        ok: true,
        latencyMs,
        message: json.message || `Koneksi Live Sync aktif (${latencyMs} ms).`,
      };
    } catch (parseErr) {
      const msg = parseErr instanceof Error ? parseErr.message : 'Invalid JSON';
      return {
        ok: false,
        latencyMs,
        message: `Respons ping bukan JSON valid: ${msg}`,
        rawSnippet,
      };
    }
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      latencyMs,
      message: `Gagal terhubung ke endpoint: ${message}`,
      rawSnippet: rawText ? rawText.slice(0, 300) : undefined,
    };
  }
}

export type PostActionName =
  | 'update_config'
  | 'update_actual'
  | 'upsert_content'
  | 'updatePreLaunchActuals'
  | 'updateGrandLaunchActuals'
  | 'updateChapterRow';

export async function postAppsScriptUpdate(
  baseUrl: string = APPS_SCRIPT_URL,
  body: {
    action: PostActionName;
    pin?: string;
    payload: Record<string, unknown>;
  }
): Promise<{ ok: boolean; message?: string; rawSnippet?: string }> {
  let rawText = '';
  try {
    // CORS-safe: text/plain;charset=utf-8 prevents OPTIONS preflight in Google Apps Script
    const res = await fetch(baseUrl || APPS_SCRIPT_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action: body.action,
        pin: body.pin || '',
        payload: body.payload,
      }),
    });

    rawText = await res.text();
    const rawSnippet = rawText.slice(0, 300);

    if (!res.ok) {
      return {
        ok: false,
        message: `HTTP ${res.status} saat menyimpan ke Spreadsheet.`,
        rawSnippet,
      };
    }

    const json = JSON.parse(rawText) as { ok?: boolean; error?: string; message?: string };
    if (!json.ok) {
      return {
        ok: false,
        message: json.error || json.message || 'Apps Script menolak pembaruan.',
        rawSnippet,
      };
    }

    return { ok: true, message: json.message || 'Data berhasil diperbarui di Spreadsheet.' };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: `Gagal mengirim POST ke Apps Script: ${message}`,
      rawSnippet: rawText ? rawText.slice(0, 300) : undefined,
    };
  }
}

export interface ServerAiInsightsResponse {
  ok: boolean;
  source?: 'gemini';
  generatedAt?: string;
  findings?: unknown[];
  reason?: 'missing_api_key' | 'api_error' | 'invalid_request';
  error?: string;
}

export async function requestServerAiInsights(
  summary: Record<string, unknown>
): Promise<ServerAiInsightsResponse> {
  try {
    const res = await fetch('/api/ai-insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary }),
    });
    const text = await res.text();
    if (!text) {
      return { ok: false, reason: 'api_error', error: `Respons kosong (HTTP ${res.status})` };
    }
    const parsed = JSON.parse(text) as ServerAiInsightsResponse;
    return parsed;
  } catch (err) {
    return {
      ok: false,
      reason: 'api_error',
      error: err instanceof Error ? err.message : 'Tidak dapat menghubungi endpoint AI.',
    };
  }
}

