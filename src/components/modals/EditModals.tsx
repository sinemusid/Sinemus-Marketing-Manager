import React, { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import type {
  CampaignConfigUpdatePayload,
  ContentAccount,
  ContentCampaign,
  ContentFormat,
  ContentPost,
  WeeklyFunnelRow,
} from '../../types/dashboard';
import { ModalDialog } from '../ui/Primitives';

function toLocalDateTimeInput(iso: string): string {
  if (!iso) return '';
  // Preserve YYYY-MM-DDTHH:mm directly if already formatted with offset or plain ISO
  const match = iso.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
  if (match) return match[1];
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDateTimeInput(localStr: string, fallbackIso: string): string {
  if (!localStr) return fallbackIso;
  return `${localStr}:00+07:00`;
}

/* ============================================================================
 * 1. Short PIN Admin Verification Modal for Mode Edit
 * ========================================================================== */
interface PinVerifyModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmPin: (pin: string) => void;
  existingPin?: string;
}

export function PinVerifyModal({
  open,
  onClose,
  onConfirmPin,
  existingPin,
}: PinVerifyModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPin('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (trimmed.length < 4) {
      setError('Masukkan PIN Admin minimal 4 karakter.');
      return;
    }
    if (existingPin && existingPin.trim() && trimmed !== existingPin.trim()) {
      setError('PIN Admin tidak cocok dengan PIN yang tersimpan di Pengaturan.');
      return;
    }
    onConfirmPin(trimmed);
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Verifikasi PIN Admin — Mode Edit"
      description="Masukkan PIN Admin untuk mengaktifkan edit langsung target, data aktual, dan sinkronisasi ke Spreadsheet."
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div>
          <label htmlFor="edit-mode-pin-input" className="block text-xs font-medium text-[#0F172A]">
            PIN Admin
          </label>
          <div className="relative mt-1.5">
            <KeyRound
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              strokeWidth={1.75}
            />
            <input
              id="edit-mode-pin-input"
              name="sinemus-mode-edit-pin"
              type="password"
              autoComplete="new-password"
              required
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError(null);
              }}
              placeholder="Masukkan PIN Admin"
              className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
          {error && <p className="mt-1.5 text-xs text-[#DC2626]">{error}</p>}
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
          >
            Aktifkan Mode Edit
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ============================================================================
 * 2. Edit Campaign Targets & Parameters Modal (action: update_config)
 * ========================================================================== */
interface EditCampaignConfigModalProps {
  open: boolean;
  onClose: () => void;
  initialConfig: CampaignConfigUpdatePayload;
  onSave: (next: CampaignConfigUpdatePayload) => Promise<void>;
}

export function EditCampaignConfigModal({
  open,
  onClose,
  initialConfig,
  onSave,
}: EditCampaignConfigModalProps) {
  const [form, setForm] = useState({
    targetRegistrants: String(initialConfig.targetRegistrants),
    targetPreLaunchBuyers: String(initialConfig.targetPreLaunchBuyers),
    targetFirstBuyers: String(initialConfig.targetFirstBuyers),
    targetViewsCta: String(initialConfig.targetViewsCta),
    targetRtrPct: String(initialConfig.targetRtrPct),
    preLaunchEventLocal: toLocalDateTimeInput(initialConfig.preLaunchEventIso),
    grandLaunchEventLocal: toLocalDateTimeInput(initialConfig.grandLaunchEventIso),
    preSalePriceRp: String(initialConfig.preSalePriceRp),
    preSaleCoins: String(initialConfig.preSaleCoins),
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        targetRegistrants: String(initialConfig.targetRegistrants),
        targetPreLaunchBuyers: String(initialConfig.targetPreLaunchBuyers),
        targetFirstBuyers: String(initialConfig.targetFirstBuyers),
        targetViewsCta: String(initialConfig.targetViewsCta),
        targetRtrPct: String(initialConfig.targetRtrPct),
        preLaunchEventLocal: toLocalDateTimeInput(initialConfig.preLaunchEventIso),
        grandLaunchEventLocal: toLocalDateTimeInput(initialConfig.grandLaunchEventIso),
        preSalePriceRp: String(initialConfig.preSalePriceRp),
        preSaleCoins: String(initialConfig.preSaleCoins),
      });
    }
  }, [open, initialConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        targetRegistrants: Math.max(1, Number(form.targetRegistrants) || 582),
        targetPreLaunchBuyers: Math.max(1, Number(form.targetPreLaunchBuyers) || 200),
        targetFirstBuyers: Math.max(1, Number(form.targetFirstBuyers) || 500),
        targetViewsCta: Math.max(1, Number(form.targetViewsCta) || 582000),
        targetRtrPct: Math.max(0.01, Number(form.targetRtrPct) || 0.1),
        preLaunchEventIso: fromLocalDateTimeInput(
          form.preLaunchEventLocal,
          initialConfig.preLaunchEventIso
        ),
        grandLaunchEventIso: fromLocalDateTimeInput(
          form.grandLaunchEventLocal,
          initialConfig.grandLaunchEventIso
        ),
        preSalePriceRp: Math.max(100, Number(form.preSalePriceRp) || 7000),
        preSaleCoins: Math.max(1, Number(form.preSaleCoins) || 7),
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Edit Target & Parameter Kampanye"
      description="Perubahan langsung menghitung ulang progress bar, sisa kebutuhan, pacing harian, countdown, dan proyeksi."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="cfg-target-reg" className="block text-xs font-medium text-[#0F172A]">
              Target Pendaftar Pre-Launch
            </label>
            <input
              id="cfg-target-reg"
              type="number"
              min={1}
              required
              value={form.targetRegistrants}
              onChange={(e) => setForm((p) => ({ ...p, targetRegistrants: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-target-pl-buyers" className="block text-xs font-medium text-[#0F172A]">
              Target Pembeli Pre-Launch
            </label>
            <input
              id="cfg-target-pl-buyers"
              type="number"
              min={1}
              required
              value={form.targetPreLaunchBuyers}
              onChange={(e) => setForm((p) => ({ ...p, targetPreLaunchBuyers: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-target-gl-buyers" className="block text-xs font-medium text-[#0F172A]">
              Target Pembeli Grand Launch
            </label>
            <input
              id="cfg-target-gl-buyers"
              type="number"
              min={1}
              required
              value={form.targetFirstBuyers}
              onChange={(e) => setForm((p) => ({ ...p, targetFirstBuyers: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-target-views" className="block text-xs font-medium text-[#0F172A]">
              Target Views IG CTA
            </label>
            <input
              id="cfg-target-views"
              type="number"
              min={1}
              required
              value={form.targetViewsCta}
              onChange={(e) => setForm((p) => ({ ...p, targetViewsCta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-target-rtr" className="block text-xs font-medium text-[#0F172A]">
              Target RTR (%)
            </label>
            <input
              id="cfg-target-rtr"
              type="number"
              min={0.01}
              max={10}
              step={0.01}
              required
              value={form.targetRtrPct}
              onChange={(e) => setForm((p) => ({ ...p, targetRtrPct: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-prelaunch-date" className="block text-xs font-medium text-[#0F172A]">
              Tanggal Pre-Launching (WIB)
            </label>
            <input
              id="cfg-prelaunch-date"
              type="datetime-local"
              required
              value={form.preLaunchEventLocal}
              onChange={(e) => setForm((p) => ({ ...p, preLaunchEventLocal: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-grandlaunch-date" className="block text-xs font-medium text-[#0F172A]">
              Tanggal Grand Launching (WIB)
            </label>
            <input
              id="cfg-grandlaunch-date"
              type="datetime-local"
              required
              value={form.grandLaunchEventLocal}
              onChange={(e) => setForm((p) => ({ ...p, grandLaunchEventLocal: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="cfg-presale-rp" className="block text-xs font-medium text-[#0F172A]">
              Harga Pre-Sale (Rp)
            </label>
            <input
              id="cfg-presale-rp"
              type="number"
              min={100}
              step={100}
              required
              value={form.preSalePriceRp}
              onChange={(e) => setForm((p) => ({ ...p, preSalePriceRp: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cfg-presale-coins" className="block text-xs font-medium text-[#0F172A]">
              Jumlah Koin Pre-Sale
            </label>
            <input
              id="cfg-presale-coins"
              type="number"
              min={1}
              required
              value={form.preSaleCoins}
              onChange={(e) => setForm((p) => ({ ...p, preSaleCoins: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Target & Parameter'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ============================================================================
 * 3. Edit Weekly Tracker Row Modal (action: update_actual)
 * ========================================================================== */
interface EditWeeklyRowModalProps {
  open: boolean;
  onClose: () => void;
  rows: WeeklyFunnelRow[];
  initialWeekCode?: string;
  onSave: (updated: WeeklyFunnelRow) => Promise<void>;
}

export function EditWeeklyRowModal({
  open,
  onClose,
  rows,
  initialWeekCode,
  onSave,
}: EditWeeklyRowModalProps) {
  const [selectedCode, setSelectedCode] = useState(initialWeekCode || rows[0]?.weekCode || 'M2');
  const [form, setForm] = useState({
    ctaContents: '0',
    viewsCta: '0',
    reachCta: '0',
    profileVisits: '0',
    newRegistrants: '0',
  });
  const [isSaving, setIsSaving] = useState(false);

  const syncFormForWeek = (code: string) => {
    const found = rows.find((r) => r.weekCode === code) ?? rows[0];
    if (!found) return;
    setSelectedCode(found.weekCode);
    setForm({
      ctaContents: String(found.ctaContents),
      viewsCta: String(found.viewsCta),
      reachCta: String(found.reachCta),
      profileVisits: String(found.profileVisits),
      newRegistrants: String(found.newRegistrants),
    });
  };

  useEffect(() => {
    if (open) {
      syncFormForWeek(initialWeekCode || rows.find((r) => r.status === 'active')?.weekCode || rows[0]?.weekCode || 'M2');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialWeekCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const base = rows.find((r) => r.weekCode === selectedCode);
    if (!base) return;
    setIsSaving(true);
    try {
      await onSave({
        ...base,
        ctaContents: Math.max(0, Number(form.ctaContents) || 0),
        viewsCta: Math.max(0, Number(form.viewsCta) || 0),
        reachCta: Math.max(0, Number(form.reachCta) || 0),
        profileVisits: Math.max(0, Number(form.profileVisits) || 0),
        newRegistrants: Math.max(0, Number(form.newRegistrants) || 0),
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Input / Edit Data Aktual Mingguan"
      description="Perbarui angka Views, Reach, Profile Visit, dan Pendaftar aktual per minggu (dikirim via action: update_actual)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="wk-select" className="block text-xs font-medium text-[#0F172A]">
            Pilih Minggu Tracker
          </label>
          <select
            id="wk-select"
            value={selectedCode}
            onChange={(e) => syncFormForWeek(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          >
            {rows.map((r) => (
              <option key={r.weekCode} value={r.weekCode}>
                {r.weekCode} — {r.period}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wk-cta-cnt" className="block text-xs font-medium text-[#0F172A]">
              Jumlah Konten CTA
            </label>
            <input
              id="wk-cta-cnt"
              type="number"
              min={0}
              required
              value={form.ctaContents}
              onChange={(e) => setForm((p) => ({ ...p, ctaContents: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="wk-registrants" className="block text-xs font-medium text-[#0F172A]">
              Pendaftar Baru Aktual
            </label>
            <input
              id="wk-registrants"
              type="number"
              min={0}
              required
              value={form.newRegistrants}
              onChange={(e) => setForm((p) => ({ ...p, newRegistrants: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wk-views" className="block text-xs font-medium text-[#0F172A]">
              Views IG CTA
            </label>
            <input
              id="wk-views"
              type="number"
              min={0}
              required
              value={form.viewsCta}
              onChange={(e) => setForm((p) => ({ ...p, viewsCta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="wk-reach" className="block text-xs font-medium text-[#0F172A]">
              Reach IG CTA
            </label>
            <input
              id="wk-reach"
              type="number"
              min={0}
              required
              value={form.reachCta}
              onChange={(e) => setForm((p) => ({ ...p, reachCta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="wk-profvisit" className="block text-xs font-medium text-[#0F172A]">
              Profile Visit
            </label>
            <input
              id="wk-profvisit"
              type="number"
              min={0}
              required
              value={form.profileVisits}
              onChange={(e) => setForm((p) => ({ ...p, profileVisits: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan Data Mingguan'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

/* ============================================================================
 * 4. Quick Add / Update IG Content Modal (action: upsert_content)
 * ========================================================================== */
interface UpsertContentModalProps {
  open: boolean;
  onClose: () => void;
  editingPost: ContentPost | null;
  onSave: (post: ContentPost) => Promise<void>;
}

const FORMATS: ContentFormat[] = ['REELS', 'CAROUSEL', 'FEED'];
const ACCOUNTS: ContentAccount[] = ['@sineasmuslim.id', '@madrasahpena', '@ucupilem'];
const CAMPAIGNS: ContentCampaign[] = [
  'OFFICIAL ANNOUNCEMENT',
  'KONTEN VIRALITAS/RELATABLE',
  'ORIGIN STORY SERIES',
  'TEASING',
  'MOTION COMIC SERIES',
];

function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://instagram.com/sineasmuslim.id';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Fallback to safe default
  }
  return 'https://instagram.com/sineasmuslim.id';
}

export function UpsertContentModal({
  open,
  onClose,
  editingPost,
  onSave,
}: UpsertContentModalProps) {
  const [form, setForm] = useState({
    title: '',
    date: new Date().toISOString().slice(0, 10),
    isPreLaunchCta: 'cta',
    format: 'REELS' as ContentFormat,
    account: '@sineasmuslim.id' as ContentAccount,
    campaign: 'OFFICIAL ANNOUNCEMENT' as ContentCampaign,
    views: '0',
    reach: '0',
    interactions: '0',
    profileVisits: '0',
    follows: '0',
    finding: '',
    evaluation: '',
    postUrl: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingPost) {
      setForm({
        title: editingPost.title,
        date: editingPost.date,
        isPreLaunchCta: editingPost.isPreLaunchCta ? 'cta' : 'non-cta',
        format: editingPost.format,
        account: editingPost.account,
        campaign: editingPost.campaign,
        views: String(editingPost.views),
        reach: String(editingPost.reach),
        interactions: String(editingPost.interactions),
        profileVisits: String(editingPost.profileVisits),
        follows: String(editingPost.follows),
        finding: editingPost.finding,
        evaluation: editingPost.evaluation,
        postUrl: editingPost.postUrl,
      });
    } else {
      setForm({
        title: '',
        date: new Date().toISOString().slice(0, 10),
        isPreLaunchCta: 'cta',
        format: 'REELS',
        account: '@sineasmuslim.id',
        campaign: 'OFFICIAL ANNOUNCEMENT',
        views: '0',
        reach: '0',
        interactions: '0',
        profileVisits: '0',
        follows: '0',
        finding: '',
        evaluation: '',
        postUrl: '',
      });
    }
  }, [open, editingPost]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) return;
    setIsSaving(true);
    try {
      const views = Math.max(0, Number(form.views) || 0);
      const reach = Math.max(0, Number(form.reach) || 0);
      const interactions = Math.max(0, Number(form.interactions) || 0);
      const profileVisits = Math.max(0, Number(form.profileVisits) || 0);
      const follows = Math.max(0, Number(form.follows) || 0);
      const ervPct = views > 0 ? Number(((interactions / views) * 100).toFixed(2)) : 0;

      const post: ContentPost = {
        id: editingPost?.id ?? `ig-local-${Date.now()}`,
        date: form.date || new Date().toISOString().slice(0, 10),
        title: trimmedTitle,
        isPreLaunchCta: form.isPreLaunchCta === 'cta',
        format: form.format,
        account: form.account,
        campaign: form.campaign,
        views,
        reach,
        nonFollowerPct: editingPost?.nonFollowerPct ?? 50,
        likes: editingPost?.likes ?? Math.round(interactions * 0.7),
        comments: editingPost?.comments ?? Math.round(interactions * 0.08),
        saves: editingPost?.saves ?? Math.round(interactions * 0.12),
        shares: editingPost?.shares ?? Math.round(interactions * 0.1),
        interactions,
        ervPct,
        profileVisits,
        follows,
        finding: form.finding.trim() || 'Input metrik terbaru dari dashboard.',
        evaluation: form.evaluation.trim() || 'Pantau konversi CTA & retensi audiens.',
        postUrl: sanitizeUrl(form.postUrl),
      };

      await onSave(post);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={editingPost ? 'Update Metrik Konten IG' : 'Input Cepat Konten IG Baru'}
      description="Tambahkan atau perbarui metrik performa konten Instagram (dikirim via action: upsert_content)."
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="cnt-title" className="block text-xs font-medium text-[#0F172A]">
            Judul / Ide Konten
          </label>
          <input
            id="cnt-title"
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Mis. Reels Teaser Episode 1 + Ajakan Daftar Pre-Launch"
            className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="cnt-date" className="block text-xs font-medium text-[#0F172A]">
              Tanggal Tayang
            </label>
            <input
              id="cnt-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs tabular-nums text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="cnt-cta" className="block text-xs font-medium text-[#0F172A]">
              Kategori CTA
            </label>
            <select
              id="cnt-cta"
              value={form.isPreLaunchCta}
              onChange={(e) => setForm((p) => ({ ...p, isPreLaunchCta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              <option value="cta">CTA Pre-Launch</option>
              <option value="non-cta">Non-CTA (Organik / Awareness)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cnt-format" className="block text-xs font-medium text-[#0F172A]">
              Format
            </label>
            <select
              id="cnt-format"
              value={form.format}
              onChange={(e) =>
                setForm((p) => ({ ...p, format: e.target.value as ContentFormat }))
              }
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cnt-account" className="block text-xs font-medium text-[#0F172A]">
              Akun Instagram
            </label>
            <select
              id="cnt-account"
              value={form.account}
              onChange={(e) =>
                setForm((p) => ({ ...p, account: e.target.value as ContentAccount }))
              }
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              {ACCOUNTS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cnt-campaign" className="block text-xs font-medium text-[#0F172A]">
              Jenis Campaign
            </label>
            <select
              id="cnt-campaign"
              value={form.campaign}
              onChange={(e) =>
                setForm((p) => ({ ...p, campaign: e.target.value as ContentCampaign }))
              }
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            >
              {CAMPAIGNS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label htmlFor="cnt-views" className="block text-xs font-medium text-[#0F172A]">
              Views
            </label>
            <input
              id="cnt-views"
              type="number"
              min={0}
              required
              value={form.views}
              onChange={(e) => setForm((p) => ({ ...p, views: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-sm tabular-nums text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="cnt-reach" className="block text-xs font-medium text-[#0F172A]">
              Reach
            </label>
            <input
              id="cnt-reach"
              type="number"
              min={0}
              required
              value={form.reach}
              onChange={(e) => setForm((p) => ({ ...p, reach: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-sm tabular-nums text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="cnt-interactions" className="block text-xs font-medium text-[#0F172A]">
              Interaksi
            </label>
            <input
              id="cnt-interactions"
              type="number"
              min={0}
              required
              value={form.interactions}
              onChange={(e) => setForm((p) => ({ ...p, interactions: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-sm tabular-nums text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="cnt-profvisit" className="block text-xs font-medium text-[#0F172A]">
              Profile Visit
            </label>
            <input
              id="cnt-profvisit"
              type="number"
              min={0}
              required
              value={form.profileVisits}
              onChange={(e) => setForm((p) => ({ ...p, profileVisits: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 text-sm tabular-nums text-[#0F172A]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cnt-finding" className="block text-xs font-medium text-[#0F172A]">
              Finding (Opsional)
            </label>
            <input
              id="cnt-finding"
              type="text"
              value={form.finding}
              onChange={(e) => setForm((p) => ({ ...p, finding: e.target.value }))}
              placeholder="Catatan temuan performa"
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
          <div>
            <label htmlFor="cnt-url" className="block text-xs font-medium text-[#0F172A]">
              URL Post Instagram (Opsional)
            </label>
            <input
              id="cnt-url"
              type="url"
              value={form.postUrl}
              onChange={(e) => setForm((p) => ({ ...p, postUrl: e.target.value }))}
              placeholder="https://instagram.com/reel/..."
              className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs text-[#0F172A]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {isSaving ? 'Menyimpan...' : editingPost ? 'Simpan Perubahan' : 'Simpan Konten'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
