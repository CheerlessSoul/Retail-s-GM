import React from 'react';
import { ShieldAlert, ArrowRight, Clock } from 'lucide-react';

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
  atRiskValue,
  currency,
  onOpenExpiryTab,
}) => {
  // Keep Items view direct when no expiry alerts need attention
  if (expiredCount === 0 && urgentCount === 0) return null;

  const hasExpired = expiredCount > 0;

  return (
    <div className="app-card px-3.5 py-2.5 sm:px-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            hasExpired
              ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
              : 'bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300'
          }`}
        >
          {hasExpired ? (
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Clock className="w-4 h-4" aria-hidden="true" />
          )}
        </div>

        <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
          {hasExpired
            ? `${expiredCount} expired batch${expiredCount > 1 ? 'es' : ''}`
            : `${urgentCount} expiring in ≤ 7 days (${currency}${atRiskValue.toFixed(0)})`}
        </span>
      </div>

      <button
        type="button"
        onClick={onOpenExpiryTab}
        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white flex items-center gap-1 shrink-0 min-h-[36px] transition-colors"
      >
        <span>Review</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
