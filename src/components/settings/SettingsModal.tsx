import React, { useState } from 'react';
import {
  X,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Download,
  Upload,
  Trash2,
  Store,
  Check,
  Globe,
  Sparkles,
  BookOpen,
  ArrowRight,
  LogOut,
  ShieldCheck,
  Cloud,
  CloudOff,
  RefreshCw,
} from 'lucide-react';
import type { ShopSettings, SupportedLanguage } from '../../types';
import { db } from '../../db';
import { loadSampleDemoData } from '../../db/seedData';
import { useLanguage } from '../../i18n/LanguageContext';
import { getStoredApiKey, setStoredApiKey } from '../../services/aiService';
import { cloudSyncService, type CloudSyncState } from '../../services/cloudSyncService';
import { TermsModal } from '../auth/TermsModal';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ShopSettings;
  onSaveSettings: (settings: ShopSettings) => Promise<void>;
  onThemeToggle: (theme: 'light' | 'dark') => void;
  onOpenGuide?: () => void;
  userEmail?: string;
  cloudSyncState?: CloudSyncState;
  onSignOut?: () => Promise<void> | void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  onThemeToggle,
  onOpenGuide,
  userEmail,
  cloudSyncState,
  onSignOut,
}) => {
  const { language, setLanguage, strings, supportedLanguages } = useLanguage();
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>(
    settings.language || language || 'en'
  );
  const [shopName, setShopName] = useState(settings.shopName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [phone, setPhone] = useState(settings.phone);
  const [storeType, setStoreType] = useState(settings.storeType || 'grocery');
  const [currency, setCurrency] = useState(settings.currency);
  const [urgentExpiryDays, setUrgentExpiryDays] = useState(settings.urgentExpiryDays);
  const [warningExpiryDays, setWarningExpiryDays] = useState(settings.warningExpiryDays);
  const [theme, setTheme] = useState(settings.theme);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [isSaved, setIsSaved] = useState(false);
  const [aiApiKey, setAiApiKey] = useState(getStoredApiKey());
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: ShopSettings = {
      ...settings,
      language: selectedLanguage,
      shopName: shopName.trim(),
      ownerName: ownerName.trim(),
      phone: phone.trim(),
      storeType,
      currency,
      urgentExpiryDays: Number(urgentExpiryDays) || 7,
      warningExpiryDays: Number(warningExpiryDays) || 30,
      theme,
      soundEnabled,
      isOnboarded: true,
    };
    await onSaveSettings(updated);
    setStoredApiKey(aiApiKey);
    setLanguage(selectedLanguage);
    onThemeToggle(theme);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 600);
  };

  const handleExportBackup = async () => {
    const [products, batches, history, sales, currentSettings] = await Promise.all([
      db.products.toArray(),
      db.batches.toArray(),
      db.stockHistory.toArray(),
      db.sales.toArray(),
      db.settings.toArray(),
    ]);

    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      shopName,
      products,
      batches,
      history,
      sales,
      settings: currentSettings,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retails-gm-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onerror = () => {
      alert('Error reading backup file.');
    };
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (
          Array.isArray(json.products) &&
          Array.isArray(json.batches) &&
          json.products.every((p: any) => p && typeof p.name === 'string' && typeof p.id === 'string') &&
          json.batches.every(
            (b: any) => b && typeof b.expiryDate === 'string' && typeof b.productId === 'string'
          )
        ) {
          await db.transaction(
            'rw',
            db.products,
            db.batches,
            db.stockHistory,
            db.sales,
            db.settings,
            async () => {
              await db.products.clear();
              await db.batches.clear();
              await db.stockHistory.clear();
              await db.sales.clear();

              await db.products.bulkPut(json.products);
              await db.batches.bulkPut(json.batches);
              if (Array.isArray(json.history)) await db.stockHistory.bulkPut(json.history);
              if (Array.isArray(json.sales)) await db.sales.bulkPut(json.sales);
              if (Array.isArray(json.settings) && json.settings.length > 0) {
                await db.settings.bulkPut(json.settings);
              }
            }
          );
          await cloudSyncService.clearStoreData();
          await cloudSyncService.pushAllLocalToCloud();
          alert('Backup restored successfully! The application will now reload.');
          window.location.reload();
        } else {
          alert('Invalid backup file format. Expected valid products and batches array.');
        }
      } catch {
        alert('Failed to parse backup JSON file: Invalid JSON syntax.');
      }
    };
    reader.readAsText(file);
  };

  const handleClearAllData = async () => {
    if (
      window.confirm(
        'Wipe all products, batches, and sales from your store? Your inventory will be completely empty.'
      )
    ) {
      await db.clearAllStoreData();
      await cloudSyncService.clearStoreData();
      alert('All products and sales data have been cleared.');
      window.location.reload();
    }
  };

  const handleLoadSampleData = async () => {
    if (window.confirm('Load sample Kirana products and sales into your store for testing?')) {
      await loadSampleDemoData();
      await cloudSyncService.clearStoreData();
      await cloudSyncService.pushAllLocalToCloud();
      alert('Sample products loaded.');
      window.location.reload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <Store className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                {strings.settings.title}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {strings.settings.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-5">
            {/* Cloud Account & Privacy Card */}
            {userEmail && (
              <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Signed In Account
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                      {userEmail}
                    </div>
                  </div>
                  {cloudSyncState && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        cloudSyncState === 'offline'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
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
                          ? 'Syncing'
                          : cloudSyncState === 'offline'
                          ? 'Local Cache'
                          : 'Supabase Synced'}
                      </span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsTermsOpen(true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>Terms &amp; Data Policy</span>
                  </button>

                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSignOut();
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-xs font-bold text-red-700 dark:text-red-300 flex items-center gap-1.5 ml-auto"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Store User Guide Banner */}
            {onOpenGuide && (
              <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {strings.settings.guideSectionTitle}
                    </h4>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {strings.settings.guideSectionSubtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGuide();
                  }}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.settings.openGuideBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* 1. 6-Language Selector */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{strings.settings.languageSection}</span>
                </h3>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {strings.settings.selectLanguagePrompt}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {supportedLanguages.map((lang) => {
                  const isSelected = selectedLanguage === lang.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setSelectedLanguage(lang.code);
                        setLanguage(lang.code);
                      }}
                      className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                        isSelected
                          ? 'bg-white dark:bg-slate-800 border-brand-600 ring-2 ring-brand-500/30 shadow-xs'
                          : 'bg-white/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-brand-400'
                      }`}
                    >
                      <span className="text-xl shrink-0">{lang.flag}</span>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-bold leading-tight truncate ${
                            isSelected
                              ? 'text-brand-700 dark:text-emerald-300'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {lang.nativeName}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                          {lang.name}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Theme & Sound */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {strings.settings.displaySection}
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setTheme('light');
                    onThemeToggle('light');
                  }}
                  className={`min-h-[44px] p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                    theme === 'light'
                      ? 'bg-white border-brand-600 text-brand-700 ring-2 ring-brand-500/20'
                      : 'bg-white/60 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
                  <span className="truncate">{strings.settings.lightMode}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTheme('dark');
                    onThemeToggle('dark');
                  }}
                  className={`min-h-[44px] p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                    theme === 'dark'
                      ? 'bg-slate-800 border-emerald-500 text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'bg-white/60 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Moon className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{strings.settings.darkMode}</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-xs gap-2">
                <span className="text-slate-700 dark:text-slate-300 font-semibold">
                  {strings.settings.soundBeeps}
                </span>
                <button
                  type="button"
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold shrink-0 ${
                    soundEnabled
                      ? 'bg-emerald-100 text-brand-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {soundEnabled ? strings.settings.soundEnabled : strings.settings.soundMuted}
                  </span>
                </button>
              </div>
            </div>

            {/* 3. Store Profile */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {strings.settings.profileSection}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.shopName}
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.ownerName}
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.phone}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.currency}
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="₹">₹ (Indian Rupee - INR)</option>
                    <option value="$">$ (US Dollar - USD)</option>
                    <option value="Ks">Ks (Myanmar Kyat - MMK)</option>
                    <option value="€">€ (Euro - EUR)</option>
                    <option value="£">£ (British Pound - GBP)</option>
                    <option value="AED">AED (UAE Dirham)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 4. Expiry Alert Thresholds */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {strings.settings.expirySection}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.urgentDays}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={urgentExpiryDays}
                    onChange={(e) => setUrgentExpiryDays(parseInt(e.target.value, 10) || 7)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    {strings.settings.warningDays}
                  </label>
                  <input
                    type="number"
                    min="7"
                    max="90"
                    value={warningExpiryDays}
                    onChange={(e) => setWarningExpiryDays(parseInt(e.target.value, 10) || 30)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* 5. Retail AI Copilot Key */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Retail AI Copilot</span>
                </h3>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-full font-bold">
                  Free Tier Active
                </span>
              </div>
              <input
                type="password"
                value={aiApiKey}
                onChange={(e) => setAiApiKey(e.target.value)}
                placeholder="OpenRouter API Key..."
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            {/* 6. Backup & Data Reset */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                {strings.settings.backupSection}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="min-h-[42px] px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.settings.exportBackup}</span>
                </button>

                <label className="min-h-[42px] px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.settings.importBackup}</span>
                  <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={handleClearAllData}
                  className="min-h-[42px] px-3 py-2 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 text-red-700 dark:text-red-300 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-red-200 dark:border-red-800"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.settings.clearAllData}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleLoadSampleData}
                className="w-full min-h-[40px] py-2 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700"
              >
                {strings.settings.loadDemoData}
              </button>
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 grid grid-cols-2 sm:flex sm:justify-end gap-2.5 shrink-0 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 hover:bg-slate-200 rounded-xl"
            >
              {strings.settings.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
            >
              {isSaved && <Check className="w-4 h-4" aria-hidden="true" />}
              <span>{isSaved ? strings.settings.savedSuccess : strings.settings.saveSettings}</span>
            </button>
          </div>
        </form>
      </div>

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        readOnly
      />
    </div>
  );
};
