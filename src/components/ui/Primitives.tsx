import React, { useEffect } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from 'lucide-react';
import type { StatusTone } from '../../types/dashboard';

export function StatusBadge({
  tone,
  children,
  showIcon = true,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  showIcon?: boolean;
}) {
  const styles: Record<StatusTone, string> = {
    success: 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#D97706] border border-[#FDE68A]',
    danger: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    neutral: 'bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]',
  };

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? AlertCircle
          : Info;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${styles[tone]}`}
    >
      {showIcon && <Icon className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

export function ProgressBar({
  valuePct,
  tone = 'primary',
}: {
  valuePct: number;
  tone?: 'primary' | StatusTone;
}) {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(valuePct) ? valuePct : 0));
  const fillClass =
    tone === 'success'
      ? 'bg-[#059669]'
      : tone === 'warning'
        ? 'bg-[#D97706]'
        : tone === 'danger'
          ? 'bg-[#DC2626]'
          : tone === 'neutral'
            ? 'bg-[#64748B]'
            : 'bg-[#2563EB]';

  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-[#E2E8F0] bg-white ${className}`}>
      {children}
    </section>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <h2 className="text-[15px] font-semibold tracking-tight text-[#0F172A]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function ModalDialog({
  open,
  title,
  description,
  onClose,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white shadow-lg`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-5 py-4">
          <div>
            <h3 id="modal-title" className="text-base font-semibold text-[#0F172A]">
              {title}
            </h3>
            {description && <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Memuat data dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-[#E2E8F0]" />
            <div className="h-7 w-28 rounded bg-[#E2E8F0]" />
            <div className="h-1.5 w-full rounded bg-[#F1F5F9]" />
            <div className="h-3 w-20 rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>
      <div className="h-24 rounded-xl border border-[#E2E8F0] bg-white p-5">
        <div className="h-4 w-2/3 rounded bg-[#E2E8F0]" />
        <div className="mt-3 h-3 w-1/2 rounded bg-[#F1F5F9]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-72 rounded-xl border border-[#E2E8F0] bg-white p-5" />
        <div className="h-72 rounded-xl border border-[#E2E8F0] bg-white p-5" />
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <p className="text-sm font-medium text-[#0F172A]">{title}</p>
      <p className="mt-1 max-w-md text-xs text-[#64748B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
