import React, { useState, useEffect, useRef } from 'react';
import {
  Package,
  Hourglass,
  Boxes,
  TrendingUp,
  ShoppingBag,
  Settings,
  Moon,
  Sun,
  Sparkles,
  Barcode,
  Menu,
  X,
  FileSpreadsheet,
  Upload,
  LogOut,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { ActiveTab } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { StoreDeskLogo, StoreDeskIcon } from '../common/StoreDeskLogo';

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  expiredCount: number;
  urgentExpiryCount: number;
  lowStockCount: number;
  onOpenPos: () => void;
  onLoadDemoData?: () => void;
  onOpenSettings: () => void;
  onOpenScannerHub?: () => void;
  onOpenImportSheet?: () => void;
  onOpenImportSoldSheet?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  shopName: string;
  onSignOut?: () => void;
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  expiredCount,
  urgentExpiryCount,
  lowStockCount,
  onOpenPos,
  onLoadDemoData,
  onOpenSettings,
  onOpenScannerHub,
  onOpenImportSheet,
  onOpenImportSoldSheet,
  theme,
  onToggleTheme,
  shopName,
  onSignOut,
  isSidebarOpen = true,
  onToggleSidebar,
}) => {
  const { strings } = useLanguage();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);

  const totalExpiryBadge = expiredCount + urgentExpiryCount;

  const alerts: Array<{
    id: string;
    title: string;
    actionLabel: string;
    targetTab: ActiveTab;
    tone: 'danger' | 'warn';
  }> = [];

  if (expiredCount > 0) {
    alerts.push({
      id: 'expired',
      title: `${expiredCount} expired batch${expiredCount === 1 ? '' : 'es'} blocked from checkout`,
      actionLabel: 'Review',
      targetTab: 'expiry',
      tone: 'danger',
    });
  }

  if (urgentExpiryCount > 0) {
    alerts.push({
      id: 'urgent_expiry',
      title: `${urgentExpiryCount} batch${urgentExpiryCount === 1 ? '' : 'es'} expiring in ≤ 7 days`,
      actionLabel: 'Check',
      targetTab: 'expiry',
      tone: 'warn',
    });
  }

  if (lowStockCount > 0) {
    alerts.push({
      id: 'low_stock',
      title: `${lowStockCount} item${lowStockCount === 1 ? '' : 's'} low on stock`,
      actionLabel: 'View Stock',
      targetTab: 'inventory',
      tone: 'warn',
    });
  }

  useEffect(() => {
    if (!isNotificationsOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsNotificationsOpen(false);
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationsOpen]);

  const getActiveTabTitle = () => {
    switch (activeTab) {
      case 'products':
        return strings.nav.productsTab;
      case 'expiry':
        return strings.nav.expiryTab;
      case 'inventory':
        return strings.nav.stockTab;
      case 'analytics':
        return strings.nav.analyticsTab;
      case 'guide':
        return 'Store Guide';
      default:
        return strings.nav.brand;
    }
  };

  const navItems: Array<{
    id: ActiveTab;
    label: string;
    mobLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: 'danger' | 'warn';
  }> = [
    {
      id: 'products',
      label: strings.nav.productsTab,
      mobLabel: strings.nav.mobProducts,
      icon: Package,
    },
    {
      id: 'expiry',
      label: strings.nav.expiryTab,
      mobLabel: strings.nav.mobExpiry,
      icon: Hourglass,
      badge: totalExpiryBadge > 0 ? totalExpiryBadge : undefined,
      badgeTone: expiredCount > 0 ? 'danger' : 'warn',
    },
    {
      id: 'inventory',
      label: strings.nav.stockTab,
      mobLabel: strings.nav.mobStock,
      icon: Boxes,
      badge: lowStockCount > 0 ? lowStockCount : undefined,
      badgeTone: 'warn',
    },
    {
      id: 'analytics',
      label: strings.nav.analyticsTab,
      mobLabel: strings.nav.mobHisab,
      icon: TrendingUp,
    },
  ];

  return (
    <>
      {/* ==================================================================== */}
      {/* DESKTOP FIXED LEFT NAVIGATION RAIL (lg and above)                    */}
      {/* Zero horizontal wrapping regardless of language script length        */}
      {/* ==================================================================== */}
      <aside
        className={`${
          isSidebarOpen ? 'lg:flex' : 'hidden'
        } hidden fixed inset-y-0 left-0 z-30 w-64 flex-col bg-white dark:bg-[#0F172A] border-r border-[#E2E8F0] dark:border-slate-800`}
      >
        {/* Store Brand Identity + Sidebar Close Button */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onTabChange('products')}
              className="flex-1 min-w-0 flex items-center gap-2.5 text-left p-1 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0">
                <StoreDeskIcon className="w-5.5 h-5.5" colorClass="text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-sans font-extrabold text-sm tracking-tight leading-none truncate">
                  <span className="text-[#0F172A] dark:text-white">Store</span>
                  <span className="text-[#2563EB] dark:text-[#60A5FA]">Desk</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                  {shopName || strings.nav.myStore}
                </p>
              </div>
            </button>

            {onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                aria-label="Close Sidebar"
                title="Close Sidebar"
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Primary Billing Register Action */}
          <button
            type="button"
            onClick={onOpenPos}
            className="mt-3.5 w-full py-2.5 px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-sm flex items-center justify-between shadow-sm transition-all active:scale-[0.98]"
            title="New Bill (Space or F2)"
          >
            <span className="flex items-center gap-2 min-w-0">
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.nav.billingBtn}</span>
            </span>
            <kbd className="text-[10px] font-mono bg-white/20 px-1.5 py-0.5 rounded shrink-0">
              Space
            </kbd>
          </button>
        </div>

        {/* Workspace Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Workspace
            </div>
            <nav aria-label="Primary Workspace" className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all text-left border ${
                      isActive
                        ? 'bg-[#EFF6FF] dark:bg-brand-950/60 text-[#2563EB] dark:text-[#60A5FA] border-blue-200/80 dark:border-blue-800/70 shadow-xs'
                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 ${
                          isActive ? 'text-[#2563EB] dark:text-[#60A5FA]' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold num-tabular shrink-0 ${
                          item.badgeTone === 'danger'
                            ? 'bg-red-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Store Utilities & Sheets */}
          <div>
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Tools
            </div>
            <div className="space-y-1">
              {onOpenScannerHub && (
                <button
                  type="button"
                  onClick={onOpenScannerHub}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Barcode className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                    <span className="truncate">Scanner &amp; Sync</span>
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" title="Ready" />
                </button>
              )}

              {onOpenImportSoldSheet && (
                <button
                  type="button"
                  onClick={onOpenImportSoldSheet}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
                  <span className="truncate">Drop Sold Sheet</span>
                </button>
              )}

              {onOpenImportSheet && (
                <button
                  type="button"
                  onClick={onOpenImportSheet}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <Upload className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="truncate">{strings.products.importSheet}</span>
                </button>
              )}

              {onLoadDemoData && (
                <button
                  type="button"
                  onClick={onLoadDemoData}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] bg-[#EFF6FF] dark:bg-brand-950/40 hover:bg-blue-100/70 dark:hover:bg-brand-900/40 border border-blue-200/70 dark:border-blue-800/60 transition-colors mt-2"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">Load Demo Store</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors"
            >
              <Settings className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.nav.settingsBtn}</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={strings.nav.toggleTheme}
              title={strings.nav.toggleTheme}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* DESKTOP TOP STATUS STRIP (lg and above)                              */}
      {/* Minimal, uncluttered workspace header bar                            */}
      {/* ==================================================================== */}
      <header
        className={`hidden lg:flex sticky top-0 z-20 ${
          isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
        } h-14 bg-white/85 dark:bg-[#0F172A]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 px-6 items-center justify-between transition-all duration-200`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {!isSidebarOpen && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Open Sidebar"
              title="Open Sidebar"
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <PanelLeftOpen className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          )}
          <h2 className="font-sans font-bold text-sm text-[#0F172A] dark:text-slate-100 truncate">
            {getActiveTabTitle()}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop Notification Bell */}
          <div className="relative" ref={notifContainerRef}>
            <button
              type="button"
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              aria-label={`Notifications${alerts.length > 0 ? ` (${alerts.length})` : ''}`}
              title="Notifications"
              className={`relative p-2 rounded-lg border transition-colors flex items-center justify-center ${
                isNotificationsOpen
                  ? 'bg-[#EFF6FF] dark:bg-brand-950/60 border-blue-200 dark:border-blue-800 text-[#2563EB] dark:text-[#60A5FA]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              {alerts.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center num-tabular">
                  {alerts.length}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div
                role="dialog"
                aria-label="Store Notifications"
                className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0F172A] dark:text-slate-100">
                    Notifications
                  </span>
                  {alerts.length > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 num-tabular">
                      {alerts.length} active
                    </span>
                  )}
                </div>

                {alerts.length === 0 ? (
                  <div className="px-4 py-8 text-center space-y-2">
                    <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" aria-hidden="true" />
                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      All clear — no active alerts.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                    {alerts.map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => {
                          onTabChange(alert.targetTab);
                          setIsNotificationsOpen(false);
                        }}
                        className="w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            alert.tone === 'danger'
                              ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {alert.tone === 'danger' ? (
                            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 leading-snug">
                            {alert.title}
                          </p>
                          <span className="text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA] inline-block mt-1">
                            {alert.actionLabel} &rarr;
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{strings.nav.settingsBtn}</span>
          </button>
        </div>
      </header>

      {/* ==================================================================== */}
      {/* MOBILE & TABLET COMPACT TOP APP BAR (< lg)                           */}
      {/* ==================================================================== */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-[#E2E8F0] dark:border-slate-800 pt-safe">
        <div className="flex items-center justify-between h-14 px-3.5 gap-2">
          {/* Store Title & Current Section */}
          <button
            type="button"
            onClick={() => onTabChange('products')}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-xs shrink-0">
              <StoreDeskIcon className="w-5.5 h-5.5" colorClass="text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-sans font-extrabold text-sm text-[#0F172A] dark:text-slate-100 truncate leading-tight">
                {shopName || (
                  <>
                    Store<span className="text-[#2563EB] dark:text-[#60A5FA]">Desk</span>
                  </>
                )}
              </div>
              <div className="text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA] truncate leading-tight mt-0.5">
                {getActiveTabTitle()}
              </div>
            </div>
          </button>

          {/* Compact Right Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setIsNotificationsOpen((prev) => !prev)}
              aria-label={`Notifications${alerts.length > 0 ? ` (${alerts.length})` : ''}`}
              className="touch-target flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 relative transition-colors"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              {alerts.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center num-tabular">
                  {alerts.length}
                </span>
              )}
            </button>

            {onOpenScannerHub && (
              <button
                type="button"
                onClick={onOpenScannerHub}
                aria-label="Open Scanner & Sync Hub"
                className="touch-target flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 relative transition-colors"
              >
                <Barcode className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={strings.nav.toggleTheme}
              className="touch-target flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="Open Store Menu & Tools"
              className="touch-target flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Notification Dropdown Sheet (< lg) */}
      {isNotificationsOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-[1px]"
          onClick={() => setIsNotificationsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fixed left-3 right-3 top-[62px] bg-white dark:bg-[#111A2E] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-[#0F172A] dark:text-slate-100">
                Notifications
              </span>
              <button
                type="button"
                onClick={() => setIsNotificationsOpen(false)}
                aria-label="Close notifications"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {alerts.length === 0 ? (
              <div className="px-4 py-8 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" aria-hidden="true" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  All clear — no active alerts.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                {alerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    onClick={() => {
                      onTabChange(alert.targetTab);
                      setIsNotificationsOpen(false);
                    }}
                    className="w-full px-4 py-3.5 text-left flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        alert.tone === 'danger'
                          ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
                          : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {alert.tone === 'danger' ? (
                        <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#0F172A] dark:text-slate-100 leading-snug">
                        {alert.title}
                      </p>
                      <span className="text-[11px] font-bold text-[#2563EB] dark:text-[#60A5FA] inline-block mt-1">
                        {alert.actionLabel} &rarr;
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MOBILE SLIDE-OVER TOOLS & STORE DRAWER                               */}
      {/* Houses Settings, User Guide, Language Picker, Sold Sheet & Scanner   */}
      {/* ==================================================================== */}
      {isMobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs modal-backdrop"
          onClick={() => setIsMobileDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs h-full bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between pt-safe">
              <StoreDeskLogo size="md" showWordmark showTagline={false} />
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(false)}
                aria-label="Close Menu"
                className="touch-target flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {/* Quick Actions */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  Tools
                </div>

                {onOpenImportSoldSheet && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenImportSoldSheet();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-between text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileSpreadsheet className="w-4.5 h-4.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                      <span>Drop Sold Sheet (Excel)</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-60" aria-hidden="true" />
                  </button>
                )}

                {onOpenImportSheet && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenImportSheet();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-between text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2.5">
                      <Upload className="w-4.5 h-4.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                      <span>{strings.products.importSheet}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-60" aria-hidden="true" />
                  </button>
                )}

                {onOpenScannerHub && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenScannerHub();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-between text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2.5">
                      <Barcode className="w-4.5 h-4.5 text-[#2563EB] dark:text-[#60A5FA]" aria-hidden="true" />
                      <span>Scanner &amp; Sync</span>
                    </span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  </button>
                )}

                {onLoadDemoData && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onLoadDemoData();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#2563EB] text-white flex items-center justify-between text-sm font-bold shadow-xs"
                  >
                    <span className="flex items-center gap-2.5">
                      <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                      <span>Load Demo Store</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-80" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Drawer Bottom Settings & Account Actions */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 pb-safe space-y-2">
              <div className={`grid ${onSignOut ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-slate-100 text-white dark:text-[#0F172A] font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Settings className="w-4 h-4" aria-hidden="true" />
                  <span>{strings.nav.settingsBtn}</span>
                </button>

                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onSignOut();
                    }}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MOBILE FIXED BOTTOM NAVIGATION DOCK (< lg)                           */}
      {/* Safe-area inset aware, thumb-sized targets, non-overlapping Billing  */}
      {/* ==================================================================== */}
      <nav
        aria-label="Mobile Primary Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-5 items-stretch max-w-lg mx-auto px-1">
          {/* 1. Products */}
          {(() => {
            const isActive = activeTab === 'products';
            return (
              <button
                type="button"
                onClick={() => onTabChange('products')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center py-2 px-1 min-h-[54px] transition-colors ${
                  isActive
                    ? 'text-[#2563EB] dark:text-[#60A5FA] font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                )}
                <Package className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-[10px] mt-1 truncate max-w-full">
                  {strings.nav.mobProducts}
                </span>
              </button>
            );
          })()}

          {/* 2. Expiry */}
          {(() => {
            const isActive = activeTab === 'expiry';
            return (
              <button
                type="button"
                onClick={() => onTabChange('expiry')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center py-2 px-1 min-h-[54px] transition-colors ${
                  isActive
                    ? 'text-[#2563EB] dark:text-[#60A5FA] font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                )}
                <div className="relative">
                  <Hourglass className="w-5 h-5 shrink-0" aria-hidden="true" />
                  {totalExpiryBadge > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-extrabold text-white flex items-center justify-center num-tabular ${
                        expiredCount > 0 ? 'bg-red-600' : 'bg-amber-500'
                      }`}
                    >
                      {totalExpiryBadge > 99 ? '99+' : totalExpiryBadge}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 truncate max-w-full">
                  {strings.nav.mobExpiry}
                </span>
              </button>
            );
          })()}

          {/* 3. Center Docked POS Billing Action */}
          <div className="flex items-center justify-center p-1">
            <button
              type="button"
              onClick={onOpenPos}
              className="w-full h-11 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white flex flex-col items-center justify-center shadow-sm transition-transform"
              aria-label="Open POS Billing Counter"
            >
              <ShoppingBag className="w-4.5 h-4.5 shrink-0" aria-hidden="true" />
              <span className="text-[10px] font-bold leading-none mt-0.5 truncate max-w-full px-1">
                {strings.nav.mobGalla}
              </span>
            </button>
          </div>

          {/* 4. Stock */}
          {(() => {
            const isActive = activeTab === 'inventory';
            return (
              <button
                type="button"
                onClick={() => onTabChange('inventory')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center py-2 px-1 min-h-[54px] transition-colors ${
                  isActive
                    ? 'text-[#2563EB] dark:text-[#60A5FA] font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                )}
                <div className="relative">
                  <Boxes className="w-5 h-5 shrink-0" aria-hidden="true" />
                  {lowStockCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9px] font-extrabold flex items-center justify-center num-tabular">
                      {lowStockCount > 99 ? '99+' : lowStockCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 truncate max-w-full">
                  {strings.nav.mobStock}
                </span>
              </button>
            );
          })()}

          {/* 5. Profit / Hisab */}
          {(() => {
            const isActive = activeTab === 'analytics';
            return (
              <button
                type="button"
                onClick={() => onTabChange('analytics')}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center py-2 px-1 min-h-[54px] transition-colors ${
                  isActive
                    ? 'text-[#2563EB] dark:text-[#60A5FA] font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#2563EB] dark:bg-[#60A5FA]" />
                )}
                <TrendingUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-[10px] mt-1 truncate max-w-full">
                  {strings.nav.mobHisab}
                </span>
              </button>
            );
          })()}
        </div>
      </nav>
    </>
  );
};
