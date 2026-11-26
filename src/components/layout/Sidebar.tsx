import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  Plus,
  Rocket,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import type { ModuleId, ProductConfig } from '../../types/dashboard';

export interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Ringkasan Eksekutif', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'prelaunch', label: 'Pre-Launch & Launch', shortLabel: 'Pre-Launch', icon: Rocket },
  { id: 'sales', label: 'Sales & Simulasi', shortLabel: 'Sales', icon: TrendingUp },
  { id: 'content', label: 'Insight Konten', shortLabel: 'Konten', icon: BarChart3 },
  { id: 'participants', label: 'Insight Peserta', shortLabel: 'Peserta', icon: Users },
  { id: 'settings', label: 'Pengaturan', shortLabel: 'Pengaturan', icon: Settings },
];

interface SidebarProps {
  activeModule: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  products: ProductConfig[];
  activeProduct: ProductConfig;
  onSelectProduct: (productId: string) => void;
  onOpenAddProduct: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeModule,
  onSelectModule,
  products,
  activeProduct,
  onSelectProduct,
  onOpenAddProduct,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const renderSidebarInner = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full flex-col border-r border-[#E2E8F0] bg-white">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[#E2E8F0] px-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <Compass className="h-4 w-4" strokeWidth={2} />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-[#0F172A]">
                  Sinemus Analytics
                </p>
                <p className="truncate text-[11px] text-[#64748B]">PT Sineas Muslim Indonesia</p>
              </div>
            )}
          </div>
          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup menu navigasi"
              className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              className="hidden lg:inline-flex rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          )}
        </div>

        {/* Modular Product Switcher */}
        <div className="relative border-b border-[#E2E8F0] p-3">
          {!isCompact && (
            <p className="mb-1.5 px-1 text-[11px] font-medium text-[#64748B]">Produk Aktif</p>
          )}
          <button
            type="button"
            onClick={() => setSwitcherOpen((o) => !o)}
            aria-expanded={switcherOpen}
            aria-label={`Pilih produk, saat ini ${activeProduct.name}`}
            className={`flex w-full items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-left transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9] ${
              isCompact ? 'justify-center px-0' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB]">
                <BookOpen className="h-3.5 w-3.5" strokeWidth={1.9} />
              </span>
              {!isCompact && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0F172A]">
                    {activeProduct.name}
                  </p>
                  <p className="truncate text-[11px] text-[#64748B]">{activeProduct.category}</p>
                </div>
              )}
            </div>
            {!isCompact && (
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${
                  switcherOpen ? 'rotate-180' : ''
                }`}
                strokeWidth={1.75}
              />
            )}
          </button>

          {switcherOpen && (
            <div className="absolute left-3 right-3 top-full z-30 mt-1 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-md">
              <div className="space-y-0.5">
                {products.map((prod) => {
                  const selected = prod.id === activeProduct.id;
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        onSelectProduct(prod.id);
                        setSwitcherOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                          : 'text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <span className="truncate">{prod.name}</span>
                      {selected && <span className="text-[11px] font-medium">Aktif</span>}
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 border-t border-[#E2E8F0] pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onOpenAddProduct();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>Tambah Produk Baru</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav aria-label="Navigasi utama dashboard" className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectModule(item.id);
                  if (isMobileDrawer) onCloseMobile();
                }}
                aria-current={active ? 'page' : undefined}
                title={isCompact ? item.label : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors whitespace-nowrap ${
                  isCompact ? 'justify-center px-0' : ''
                } ${
                  active
                    ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                    : 'font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    active ? 'text-[#2563EB]' : 'text-[#64748B]'
                  }`}
                  strokeWidth={1.75}
                />
                {!isCompact && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Quiet Footer Context */}
        {!isCompact && (
          <div className="border-t border-[#E2E8F0] px-4 py-3 text-[11px] text-[#64748B]">
            <p className="font-medium text-[#0F172A]">{activeProduct.name}</p>
            <p className="mt-0.5 truncate">Ekosistem Sinemus · 3 Spreadsheet</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarInner(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi mobile"
        >
          <div
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[260px] max-w-[82vw] h-full">
            {renderSidebarInner(true)}
          </div>
        </div>
      )}
    </>
  );
}
