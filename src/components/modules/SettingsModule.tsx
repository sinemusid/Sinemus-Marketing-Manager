import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Wifi,
} from 'lucide-react';
import { APPS_SCRIPT_URL, pingAppsScriptApi } from '../../config/api';
import type {
  ApiSettings,
  ConnectionStatus,
  DashboardPayload,
  ProductConfig,
} from '../../types/dashboard';
import { formatTimeWib } from '../../utils/formatters';
import { Panel, SectionHeader, StatusBadge } from '../ui/Primitives';

interface SettingsModuleProps {
  data: DashboardPayload;
  product: ProductConfig;
  products: ProductConfig[];
  settings: ApiSettings;
  connection: ConnectionStatus;
  isSyncing: boolean;
  onSaveSettings: (next: ApiSettings) => void;
  onSyncLiveNow: (overrideSettings?: ApiSettings) => Promise<void>;
  onOpenAddProduct: () => void;
  onSelectProduct: (id: string) => void;
}

export function SettingsModule({
  data,
  product,
  products,
  settings,
  connection,
  isSyncing,
  onSaveSettings,
  onSyncLiveNow,
  onOpenAddProduct,
  onSelectProduct,
}: SettingsModuleProps) {
  const [form, setForm] = useState<ApiSettings>(settings);
  const [pingResult, setPingResult] = useState<{
    ok: boolean;
    message: string;
    rawSnippet?: string;
  } | null>(null);
  const [isPinging, setIsPinging] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
  };

  const handleTestPing = async () => {
    setIsPinging(true);
    setPingResult(null);
    try {
      const targetUrl = product.defaultAppsScriptUrl || APPS_SCRIPT_URL;
      const result = await pingAppsScriptApi(targetUrl);
      setPingResult({
        ok: result.ok,
        message: result.message,
        rawSnippet: result.rawSnippet,
      });
    } finally {
      setIsPinging(false);
    }
  };

  const handleSyncClick = async () => {
    onSaveSettings(form);
    await onSyncLiveNow(form);
  };

  return (
    <div className="space-y-6">
      {/* Live Sync Connection Status Panel */}
      <Panel className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Status Koneksi Live Sync — Google Apps Script API
              </h2>
              <StatusBadge tone={connection.mode === 'live' ? 'success' : 'danger'}>
                {connection.mode === 'live' ? 'Live Sync Terhubung' : 'Mode Demo (Koneksi Gagal)'}
              </StatusBadge>
            </div>
            <p className="text-xs text-[#64748B]">
              Endpoint permanen terintegrasi otomatis melalui{' '}
              <code className="font-mono text-[#0F172A]">?action=all&amp;nocache=1</code>.
            </p>
            <p className="text-xs text-[#64748B]">
              Sinkronisasi terakhir:{' '}
              <span className="font-medium text-[#0F172A] tabular-nums">
                {formatTimeWib(connection.lastSyncedAt)}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTestPing}
              disabled={isPinging}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-60 whitespace-nowrap"
            >
              <Wifi className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.75} />
              <span>{isPinging ? 'Menguji...' : 'Uji Koneksi'}</span>
            </button>
            <button
              type="button"
              onClick={handleSyncClick}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                strokeWidth={2}
              />
              <span>Sinkronkan Data Live</span>
            </button>
          </div>
        </div>

        {/* Ping Result Feedback */}
        {pingResult && (
          <div
            className={`mt-4 space-y-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              pingResult.ok
                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
            }`}
          >
            <div className="flex items-center gap-2">
              {pingResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2} />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={2} />
              )}
              <span className="font-medium">{pingResult.message}</span>
            </div>
            {!pingResult.ok && pingResult.rawSnippet && (
              <pre className="overflow-x-auto rounded border border-[#FECACA] bg-white p-2.5 font-mono text-[11px] text-[#7F1D1D] whitespace-pre-wrap break-all">
                {pingResult.rawSnippet}
              </pre>
            )}
          </div>
        )}

        {/* Debugging Panel if Live Fetch / Parsing Failed */}
        {connection.errorMessage && (
          <div className="mt-4 space-y-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" strokeWidth={2} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#DC2626]">Detail Error Sinkronisasi API</p>
                <p className="mt-0.5">{connection.errorMessage}</p>
              </div>
            </div>
            {connection.rawErrorSnippet && (
              <div className="space-y-1 pt-1">
                <p className="text-[11px] font-medium text-[#7F1D1D]">
                  Cuplikan 300 karakter pertama respons mentah API:
                </p>
                <pre className="overflow-x-auto rounded-md border border-[#FECACA] bg-white p-2.5 font-mono text-[11px] text-[#0F172A] whitespace-pre-wrap break-all">
                  {connection.rawErrorSnippet}
                </pre>
              </div>
            )}
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Admin PIN & Auto-Refresh Configuration */}
        <Panel className="xl:col-span-6">
          <SectionHeader
            title={`Keamanan Admin & Sinkronisasi — ${product.name}`}
            subtitle="PIN Admin digunakan untuk fitur Edit Data Aktual (Hari-H, Grand Launch, Chapter) dan membuka penyamaran kontak audit peserta"
          />
          <form onSubmit={handleSave} autoComplete="off" className="p-5 space-y-4">
            <div>
              <label htmlFor="cfg-pin" className="block text-xs font-medium text-[#0F172A]">
                PIN Admin
              </label>
              <div className="relative mt-1.5">
                <KeyRound
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  strokeWidth={1.75}
                />
                <input
                  id="cfg-pin"
                  name="sinemus-admin-pin"
                  type="password"
                  autoComplete="new-password"
                  value={form.adminPin}
                  onChange={(e) => setForm((f) => ({ ...f, adminPin: e.target.value }))}
                  placeholder="Masukkan PIN Admin"
                  className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#64748B]">
                Disimpan lokal di browser ini saja; dikirim sebagai parameter{' '}
                <code className="font-mono">&amp;pin=...</code> saat membuka kontak audit atau
                menyimpan perubahan.
              </p>
            </div>

            <div>
              <label htmlFor="cfg-refresh" className="block text-xs font-medium text-[#0F172A]">
                Auto-Refresh Interval
              </label>
              <select
                id="cfg-refresh"
                value={form.autoRefreshMs}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    autoRefreshMs: Number(e.target.value) as ApiSettings['autoRefreshMs'],
                  }))
                }
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              >
                <option value={0}>Mati (Refresh Manual)</option>
                <option value={60000}>Setiap 1 Menit</option>
                <option value={300000}>Setiap 5 Menit</option>
              </select>
            </div>

            <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
              >
                <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Simpan Pengaturan</span>
              </button>
            </div>
          </form>
        </Panel>

        {/* Quick Links to 3 Source Google Spreadsheets */}
        <Panel className="xl:col-span-6">
          <SectionHeader
            title="3 Google Spreadsheet Sumber (meta.sources)"
            subtitle="Tautan langsung menuju berkas sumber data real-time produk"
          />
          <div className="divide-y divide-[#E2E8F0]">
            {data.meta.sources.map((src, idx) => (
              <div key={src.id} className="p-4 space-y-1.5 hover:bg-[#F8FAFC]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileSpreadsheet
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F172A]">
                        0{idx + 1}. {src.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[#64748B]">
                        {src.description}
                      </p>
                    </div>
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Buka ${src.name}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#2563EB] hover:border-[#2563EB] whitespace-nowrap shrink-0"
                  >
                    <span>Buka</span>
                    <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                  </a>
                </div>
                <p className="pl-6 text-[11px] text-[#64748B]">
                  Tab: <span className="text-[#334155]">{src.tabs.join(' · ')}</span>
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      {/* Modular Product Registry */}
      <Panel>
        <SectionHeader
          title="Konfigurasi Modular Produk Sinemus"
          subtitle="Tambahkan produk baru kapan saja dengan endpoint Apps Script dan target peluncuran masing-masing"
          action={
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={2} />
              <span>Tambah Produk</span>
            </button>
          }
        />
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 lg:grid-cols-3">
          {products.map((prod) => {
            const isActive = prod.id === product.id;
            return (
              <div
                key={prod.id}
                className={`rounded-lg border p-4 space-y-2 ${
                  isActive
                    ? 'border-[#2563EB] bg-[#EFF6FF]/40'
                    : 'border-[#E2E8F0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#0F172A]">{prod.name}</p>
                  {isActive ? (
                    <StatusBadge tone="success" showIcon={false}>
                      Aktif
                    </StatusBadge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectProduct(prod.id)}
                      className="text-xs font-medium text-[#2563EB] hover:underline"
                    >
                      Pilih
                    </button>
                  )}
                </div>
                <p className="text-xs text-[#64748B]">{prod.organization}</p>
                <p className="text-xs text-[#475569]">{prod.description}</p>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
