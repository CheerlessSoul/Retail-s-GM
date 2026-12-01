import React, { useState } from 'react';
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
  const [currency, setCurrency] = useState(initialSettings.currency || '₹');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const updated: ShopSettings = {
        ...initialSettings,
        shopName: shopName.trim(),
        ownerName: ownerName.trim() || 'Store Owner',
        storeType,
        currency,
        isOnboarded: true,
      };
      await onCompleteSetup(updated, action);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/75 backdrop-blur-xs modal-backdrop">
      <div className="bg-white dark:bg-[#131b24] w-full max-w-xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Header */}
        <div className="bg-gradient-to-br from-brand-700 to-brand-950 p-4 sm:p-5 text-white shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center font-display font-extrabold text-lg shrink-0">
                R
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight truncate">
                  Welcome to Retail's GM
                </h1>
                <p className="text-xs text-emerald-100/85 truncate">
                  Store Inventory, Expiry Control &amp; Fast Billing
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-bold bg-black/25 px-2.5 py-1 rounded-full shrink-0">
              <span
                className={`w-2 h-2 rounded-full ${
                  step === 'profile' ? 'bg-amber-300' : 'bg-emerald-300'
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
                <p className="text-xs text-slate-500 mt-0.5">
                  Your shop name appears on receipts and daily sales reports.
                </p>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="₹">₹ (Indian Rupee - INR)</option>
                    <option value="$">$ (US Dollar - USD)</option>
                    <option value="Ks">Ks (Myanmar Kyat - MMK)</option>
                    <option value="AED">AED (UAE Dirham)</option>
                    <option value="£">£ (British Pound)</option>
                    <option value="€">€ (Euro)</option>
                  </select>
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
                          ? 'border-brand-600 bg-emerald-50/70 dark:bg-emerald-950/35 text-slate-900 dark:text-slate-100 ring-1 ring-brand-600'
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
                            ? 'border-brand-600 bg-brand-600 text-white'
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
                className="w-full min-h-[46px] py-2.5 rounded-xl font-bold text-sm text-white bg-brand-600 hover:bg-brand-700 transition-all flex items-center justify-center gap-2 shadow-sm"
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
                <p className="text-xs text-slate-500 mt-0.5">
                  Load demo data to test immediately, import your Excel catalog, or start adding items.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={async () => {
                    setIsSubmitting(true);
                    await loadSampleDemoData();
                    window.location.reload();
                  }}
                  className="p-4 rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/35 hover:border-emerald-500 text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center mb-2.5">
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      1-Click Demo Store
                    </h3>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                      Sample kirana items, live expiries, and sales history ready to explore.
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-brand-700 dark:text-emerald-400 flex items-center gap-1">
                    Load Demo <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('import_sheet')}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 bg-white dark:bg-slate-900/50 text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-brand-700 dark:text-emerald-400 flex items-center justify-center mb-2.5">
                      <FileSpreadsheet className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Import Sheet (.xlsx)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Upload Excel or Google Sheets CSV to bulk-add products and stock.
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-brand-700 dark:text-emerald-400 flex items-center gap-1">
                    Upload File <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleFinish('add_product')}
                  className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-slate-400 bg-white dark:bg-slate-900/50 text-left flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-2.5">
                      <PlusCircle className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Add Manually
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Add items one by one or scan package labels &amp; barcodes.
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    Start Adding <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <span className="text-slate-500 text-xs text-center sm:text-left">
                  You can add or import products anytime later.
                </span>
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
            <ShieldCheck className="w-4 h-4 text-brand-600 shrink-0" aria-hidden="true" />
            <span>100% Offline-Ready in your browser</span>
          </span>
          {step === 'choice' && (
            <button
              type="button"
              onClick={() => setStep('profile')}
              className="text-brand-700 dark:text-emerald-400 font-bold"
            >
              &larr; Back
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
