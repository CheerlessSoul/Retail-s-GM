import React, { useState, useEffect } from 'react';
import {
  Store,
  User,
  FileSpreadsheet,
  PlusCircle,
  ArrowRight,
  Check,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import type { ShopSettings } from '../../types';
import { loadSampleDemoData } from '../../db/seedData';
import { detectCurrencyFromIp, getCachedGeoCurrency } from '../../services/geoCurrencyService';
import { cloudSyncService } from '../../services/cloudSyncService';
import { db } from '../../db';
import { StoreDeskIcon } from '../common/StoreDeskLogo';

interface StoreSetupModalProps {
  isOpen: boolean;
  initialSettings: ShopSettings;
  onCompleteSetup: (
    newSettings: ShopSettings,
    nextAction?: 'import_sheet' | 'add_product' | 'dashboard'
  ) => Promise<void>;
}

export const StoreSetupModal: React.FC<StoreSetupModalProps> = ({
  isOpen,
  initialSettings,
  onCompleteSetup,
}) => {
  const [step, setStep] = useState<'profile' | 'choice'>('profile');
  const [shopName, setShopName] = useState(initialSettings.shopName || '');
  const [ownerName, setOwnerName] = useState(initialSettings.ownerName || '');
  const [storeType, setStoreType] = useState<'grocery' | 'pharmacy' | 'general' | 'dairy' | 'other'>(
    initialSettings.storeType || 'grocery'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSettings.shopName && !shopName) {
      setShopName(initialSettings.shopName);
    }
    if (initialSettings.ownerName && !ownerName) {
      setOwnerName(initialSettings.ownerName);
    }
  }, [initialSettings.shopName, initialSettings.ownerName]);

  if (!isOpen) return null;

  const storeTypeOptions = [
    {
      id: 'grocery' as const,
      label: 'Grocery & Kirana Store',
      sublabel: 'Rice, Oil, Spices, Pulses, Daily Essentials',
      icon: '🛒',
    },
    {
      id: 'pharmacy' as const,
      label: 'Pharmacy & Medical Store',
      sublabel: 'Medicines, Strips, Syrups, Batch Expiry Focus',
      icon: '💊',
    },
    {
      id: 'general' as const,
      label: 'General Store & Mini-Mart',
      sublabel: 'Snacks, Beverages, Personal Care, Stationeries',
      icon: '🏬',
    },
    {
      id: 'dairy' as const,
      label: 'Dairy, Bakery & Sweets',
      sublabel: 'Milk, Bread, Paneer, Short Shelf-Life',
      icon: '🥛',
    },
    {
      id: 'other' as const,
      label: 'Other Retail Business',
      sublabel: 'Hardware, Cosmetics, Pet Shop, Electronics',
      icon: '📦',
    },
  ];

  const handleNextToChoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setError('Please enter your shop or store name to continue.');
      return;
    }
    setError(null);
    setStep('choice');
  };

  const handleFinish = async (action: 'import_sheet' | 'add_product' | 'dashboard') => {
    setIsSubmitting(true);
    try {
      const detectedCurrency =
        getCachedGeoCurrency() || (await detectCurrencyFromIp()) || initialSettings.currency || '₹';
      const updated: ShopSettings = {
        ...initialSettings,
        shopName: shopName.trim(),
        ownerName: ownerName.trim() || 'Store Owner',
        storeType,
        currency: detectedCurrency,
        isOnboarded: true,
      };
      await onCompleteSetup(updated, action);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/75 backdrop-blur-xs modal-backdrop">
      <div className="bg-white dark:bg-[#111A2E] w-full max-w-xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Header */}
        <div className="bg-storedesk-gradient p-4 sm:p-5 text-white shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <StoreDeskIcon className="w-6 h-6 text-white" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                  Welcome to StoreDesk
                </h1>
                <p className="text-xs text-blue-100/85 truncate">
                  Your entire store, one desk.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-bold bg-black/25 px-2.5 py-1 rounded-full shrink-0">
              <span
                className={`w-2 h-2 rounded-full ${
                  step === 'profile' ? 'bg-amber-300' : 'bg-[#60A5FA]'
                }`}
              />
              <span>Step {step === 'profile' ? '1 / 2' : '2 / 2'}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {step === 'profile' ? (
            <form onSubmit={handleNextToChoice} className="space-y-4">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Set Up Your Store
                </h2>
              </div>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-xl text-xs font-semibold">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Shop / Store Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Store
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => {
                      setShopName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. Gupta Kirana Store, City Medical"
                    className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 font-medium"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Owner / Manager Name
                </label>
                <div className="relative">
                  <User
                    className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                  Select Store Category
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {storeTypeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStoreType(opt.id)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                        storeType === opt.id
                          ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-slate-900 dark:text-slate-100 ring-1 ring-[#2563EB]'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xl shrink-0">{opt.icon}</span>
                        <div className="min-w-0">
                          <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {opt.sublabel}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          storeType === opt.id
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {storeType === opt.id && <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] py-2.5 rounded-xl font-bold text-sm text-white bg-[#2563EB] hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Choose How to Start
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={async () => {
                    setIsSubmitting(true);
                    await loadSampleDemoData();
                    const detectedCurrency = await detectCurrencyFromIp();
                    const currentSettings = await db.settings.get('default_settings');
                    if (currentSettings) {
                      await db.settings.put({ ...currentSettings, currency: detectedCurrency });
                    }
                    await cloudSyncService.clearStoreData();
                    await cloudSyncService.pushAllLocalToCloud();
                    window.location.reload();
                  }}
                  className="p-4 rounded-2xl border border-blue-200 dark:border-blue-800/70 bg-[#EFF6FF]/70 dark:bg-[#2563EB]/15 hover:border-[#2563EB] text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center mb-2.5">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      1-Click Demo Store
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                      Sample products &amp; sales history
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#60A5FA] flex items-center gap-1">
                    Load Demo <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('import_sheet')}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] bg-white dark:bg-slate-900/50 text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mb-2.5">
                      <FileSpreadsheet className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Import Sheet (.xlsx)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Upload Excel or CSV catalog
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#2563EB] dark:text-[#60A5FA] flex items-center gap-1">
                    Upload File <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('add_product')}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-[#2563EB] bg-white dark:bg-slate-900/50 text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-2.5">
                      <PlusCircle className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Add Manually
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Scan or enter items directly
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    Start Adding <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('dashboard')}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200"
                >
                  Skip to Dashboard &rarr;
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 pb-safe shrink-0">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
            <span>Offline-ready &amp; synced</span>
          </span>
          {step === 'choice' && (
            <button
              type="button"
              onClick={() => setStep('profile')}
              className="text-[#2563EB] dark:text-[#60A5FA] font-bold"
            >
              &larr; Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
