import React, { useEffect, useState } from 'react';
import { CalendarClock, Lock, Menu, Pencil, RefreshCw } from 'lucide-react';
import type { ConnectionStatus, ProductConfig, ProductMilestone } from '../../types/dashboard';
import { getNearestCountdown } from '../../utils/analytics';
import { formatTimeWib } from '../../utils/formatters';

interface TopBarProps {
  pageTitle: string;
  product: ProductConfig;
  milestones?: ProductMilestone[];
  connection: ConnectionStatus;
  isRefreshing: boolean;
  editMode: boolean;
  onToggleEditMode: () => void;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  pageTitle,
  product,
  milestones,
  connection,
  isRefreshing,
  editMode,
  onToggleEditMode,
  onRefresh,
  onOpenMobileMenu,
}: TopBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const countdown = getNearestCountdown(milestones ?? product.milestones, nowMs);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
      {/* Left: Mobile Menu Trigger + Active Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="inline-flex lg:hidden items-center justify-center rounded-lg border border-[#E2E8F0] p-2 text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
        >
          <Menu className="h-4 w-4" strokeWidth={1.75} />
        </button>
        <h1 className="truncate text-base font-semibold tracking-tight text-[#0F172A] whitespace-nowrap">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Countdown + Sync Status + Mode Edit Toggle + Refresh Action */}
      <div className="flex items-center gap-2 shrink-0">
        {countdown && (
          <div
            title={`${countdown.milestone.label} (${countdown.milestone.displayDate})`}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] whitespace-nowrap shrink-0"
          >
            <CalendarClock className="h-3.5 w-3.5 text-[#2563EB] shrink-0" strokeWidth={1.75} />
            <span className="text-[#64748B]">{countdown.milestone.shortLabel}:</span>
            <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
              {countdown.label}
            </span>
          </div>
        )}

        <div
          className={`hidden md:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs whitespace-nowrap shrink-0 ${
            connection.mode === 'live'
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
              : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full shrink-0 ${
              connection.mode === 'live' ? 'bg-[#059669]' : 'bg-[#64748B]'
            }`}
            aria-hidden="true"
          />
          <span className="font-medium">
            {connection.mode === 'live' ? 'Live Sync' : 'Mode Demo'}
          </span>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="tabular-nums opacity-85">
            {formatTimeWib(connection.lastSyncedAt)}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleEditMode}
          aria-pressed={editMode}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            editMode
              ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
          }`}
        >
          {editMode ? (
            <Pencil className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          ) : (
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          )}
          <span>{editMode ? 'Mode Edit: Aktif' : 'Mode Edit'}</span>
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
            strokeWidth={2}
          />
          <span className="hidden sm:inline">Refresh Data</span>
        </button>
      </div>
    </header>
  );
}

