import React, { useState } from 'react';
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
  BookOpen,
  Menu,
  X,
  FileSpreadsheet,
  Upload,
  Globe,
  Cloud,
  CloudOff,
  RefreshCw,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import type { ActiveTab } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import type { CloudSyncState } from '../../services/cloudSyncService';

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
  onOpenGuide?: () => void;
  onOpenImportSheet?: () => void;
  onOpenImportSoldSheet?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  shopName: string;
  userEmail?: string;
  cloudSyncState?: CloudSyncState;
  onSignOut?: () => void;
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
  onOpenGuide,
  onOpenImportSheet,
  onOpenImportSoldSheet,
  theme,
  onToggleTheme,
  shopName,
  userEmail,
  cloudSyncState,
  onSignOut,
}) => {
  const { strings, language, setLanguage, supportedLanguages } = useLanguage();
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const totalExpiryBadge = expiredCount + urgentExpiryCount;
  const currentLangInfo = supportedLanguages.find((l) => l.code === language) || supportedLanguages[0];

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
      <aside className="hidden lg:flex fixed inset-y-0 left-0 z-30 w-64 flex-col bg-white dark:bg-[#131b24] border-r border-slate-200 dark:border-slate-800">
        {/* Store Brand Identity */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onTabChange('products')}
            className="w-full flex items-center gap-3 text-left p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center font-display font-extrabold text-base shadow-sm shrink-0">
              R
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                  {strings.nav.brand}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-brand-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                  POS
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {shopName || strings.nav.myStore}
              </p>
            </div>
          </button>

          {/* Primary Billing Register Action */}
          <button
            type="button"
            onClick={onOpenPos}
            className="mt-3.5 w-full py-2.5 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-between shadow-sm transition-all active:scale-[0.98]"
            title="Open POS Register / Billing Counter (Space or F2)"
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
              Store Workspace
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
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-brand-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/80 shadow-xs'
                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4.5 h-4.5 shrink-0 ${
                          isActive ? 'text-brand-600 dark:text-emerald-400' : 'text-slate-400'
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
              Quick Tools
            </div>
            <div className="space-y-1">
              {onOpenScannerHub && (
                <button
                  type="button"
                  onClick={onOpenScannerHub}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Barcode className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="truncate">Scanner &amp; Sync</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded-full shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </button>
              )}

              {onOpenImportSoldSheet && (
                <button
                  type="button"
                  onClick={onOpenImportSoldSheet}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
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

              {onOpenGuide && (
                <button
                  type="button"
                  onClick={onOpenGuide}
                  aria-current={activeTab === 'guide' ? 'page' : undefined}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                    activeTab === 'guide'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 text-brand-700 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <BookOpen className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{strings.settings.openGuideBtn || 'How to Use'}</span>
                </button>
              )}

              {onLoadDemoData && (
                <button
                  type="button"
                  onClick={onLoadDemoData}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 border border-emerald-200/70 dark:border-emerald-800/70 transition-colors mt-2"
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
          </div>

          {/* Inline Language Pill */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Language</span>
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {currentLangInfo.flag} {currentLangInfo.nativeName}
            </span>
          </button>

          {userEmail && onSignOut && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {userEmail}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign Out"
                aria-label="Sign Out"
                className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* DESKTOP TOP STATUS STRIP (lg and above)                              */}
      {/* Minimal, uncluttered workspace header bar                            */}
      {/* ==================================================================== */}
      <header className="hidden lg:flex sticky top-0 z-20 lg:pl-64 h-14 bg-white/90 dark:bg-[#131b24]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-8 items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
            {getActiveTabTitle()}
          </h2>
          {cloudSyncState && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                cloudSyncState === 'offline'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              {cloudSyncState === 'syncing' ? (
                <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
              ) : cloudSyncState === 'offline' ? (
                <CloudOff className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Cloud className="w-3 h-3" aria-hidden="true" />
              )}
              <span>
                {cloudSyncState === 'syncing'
                  ? 'Syncing...'
                  : cloudSyncState === 'offline'
                  ? 'Saved Locally'
                  : 'Cloud Synced'}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Select App Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            {supportedLanguages.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.nativeName}
              </option>
            ))}
          </select>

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
      {/* Clean 3-element header: Store Name + Scanner + Menu Drawer           */}
      {/* ==================================================================== */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 dark:bg-[#131b24]/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800 pt-safe">
        <div className="flex items-center justify-between h-14 px-3.5 gap-2">
          {/* Store Title & Current Section */}
          <button
            type="button"
            onClick={() => onTabChange('products')}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-display font-extrabold text-sm shadow-xs shrink-0">
              R
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate leading-tight">
                {shopName || strings.nav.brand}
              </div>
              <div className="text-[11px] font-medium text-brand-700 dark:text-emerald-400 truncate leading-tight mt-0.5">
                {getActiveTabTitle()}
              </div>
            </div>
          </button>

          {/* Compact Right Actions (Max 3 touch-friendly targets) */}
          <div className="flex items-center gap-1 shrink-0">
            {onOpenScannerHub && (
              <button
                type="button"
                onClick={onOpenScannerHub}
                aria-label="Open Scanner & Sync Hub"
                className="touch-target flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 relative transition-colors"
              >
                <Barcode className="w-5 h-5 text-brand-600 dark:text-emerald-400" aria-hidden="true" />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#131b24]" />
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
            className="w-full max-w-xs h-full bg-white dark:bg-[#131b24] border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Drawer Header */}
            <div className="px-4 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between pt-safe">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                  R
                </div>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                    {shopName || strings.nav.brand}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Store Tools &amp; Settings
                  </div>
                </div>
              </div>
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
                  Quick Store Actions
                </div>

                {onOpenImportSoldSheet && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenImportSoldSheet();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-center justify-between text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileSpreadsheet className="w-4.5 h-4.5 text-emerald-600" aria-hidden="true" />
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
                      <Upload className="w-4.5 h-4.5 text-brand-600" aria-hidden="true" />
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
                      <Barcode className="w-4.5 h-4.5 text-brand-600" aria-hidden="true" />
                      <span>Hardware Scanner &amp; Sync</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                      Live
                    </span>
                  </button>
                )}

                {onOpenGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenGuide();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 flex items-center justify-between text-sm font-semibold"
                  >
                    <span className="flex items-center gap-2.5">
                      <BookOpen className="w-4.5 h-4.5 text-brand-600" aria-hidden="true" />
                      <span>{strings.settings.openGuideBtn || 'How to Use & Guide'}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-60" aria-hidden="true" />
                  </button>
                )}

                {onLoadDemoData && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onLoadDemoData();
                    }}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white flex items-center justify-between text-sm font-bold shadow-xs"
                  >
                    <span className="flex items-center gap-2.5">
                      <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                      <span>Load 1-Click Demo Store</span>
                    </span>
                    <ChevronRight className="w-4 h-4 opacity-80" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Instant 6-Language Switcher */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Language</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {supportedLanguages.map((lang) => {
                    const active = language === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => setLanguage(lang.code)}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left flex items-center gap-2 text-xs font-semibold transition-all ${
                          active
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border-brand-600 text-brand-800 dark:text-emerald-200 ring-1 ring-brand-600'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        <span className="text-base shrink-0">{lang.flag}</span>
                        <span className="truncate">{lang.nativeName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drawer Bottom Settings & Account Actions */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 pb-safe space-y-2">
              {userEmail && (
                <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="truncate">{userEmail}</span>
                  {cloudSyncState && (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      {cloudSyncState === 'offline'
                        ? 'Local Cache'
                        : cloudSyncState === 'syncing'
                        ? 'Syncing...'
                        : 'Synced'}
                    </span>
                  )}
                </div>
              )}

              <div className={`grid ${onSignOut ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    onOpenSettings();
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold text-sm flex items-center justify-center gap-2"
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
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#131b24]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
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
                    ? 'text-brand-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-brand-600 dark:bg-emerald-400" />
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
                    ? 'text-brand-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-brand-600 dark:bg-emerald-400" />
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
              className="w-full h-11 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white flex flex-col items-center justify-center shadow-sm transition-transform"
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
                    ? 'text-brand-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-brand-600 dark:bg-emerald-400" />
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
                    ? 'text-brand-600 dark:text-emerald-400 font-bold'
                    : 'text-slate-500 dark:text-slate-400 font-medium'
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-brand-600 dark:bg-emerald-400" />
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
