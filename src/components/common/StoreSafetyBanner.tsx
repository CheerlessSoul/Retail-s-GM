import React from 'react';
import { ShieldCheck, ShieldAlert, ArrowRight } from 'lucide-react';

interface StoreSafetyBannerProps {
  expiredCount: number;
  urgentCount: number;
  freshCount: number;
  atRiskValue: number;
  currency: string;
  onOpenExpiryTab: () => void;
}

export const StoreSafetyBanner: React.FC<StoreSafetyBannerProps> = ({
  expiredCount,
  urgentCount,
  freshCount: _freshCount,
  atRiskValue,
  currency,
  onOpenExpiryTab,
}) => {
  const isAllSafe = expiredCount === 0;

  return (
    <div
      className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-4 transition-colors ${
        isAllSafe
          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200/80 dark:border-emerald-900/60'
          : 'bg-red-50/80 dark:bg-red-950/35 border-red-200 dark:border-red-900/70'
      }`}
    >
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
            isAllSafe ? 'bg-brand-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {isAllSafe ? (
            <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
          ) : (
            <ShieldAlert className="w-4.5 h-4.5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-tight">
              {isAllSafe
                ? 'Counter Safety: 100% Safe to Sell'
                : `${expiredCount} Expired Batch${expiredCount > 1 ? 'es' : ''} Quarantined`}
            </h3>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                isAllSafe
                  ? 'bg-emerald-100 dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-100 dark:bg-red-900/70 text-red-800 dark:text-red-200'
              }`}
            >
              {isAllSafe ? 'FEFO Active' : 'Billing Blocked'}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
            {isAllSafe
              ? urgentCount > 0
                ? `${urgentCount} batch${urgentCount > 1 ? 'es' : ''} expiring within 7 days (${currency}${atRiskValue.toFixed(0)} at risk).`
                : 'No expired items on shelves. Billing counter guards against accidental expired sales.'
              : 'Quarantined batches cannot be billed at checkout. Review to return or dispose.'}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenExpiryTab}
        className={`w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shrink-0 min-h-[38px] ${
          isAllSafe
            ? 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
            : 'bg-red-600 hover:bg-red-700 text-white shadow-sm'
        }`}
      >
        <span>{isAllSafe ? 'Check Expiry' : 'Review Expired'}</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
