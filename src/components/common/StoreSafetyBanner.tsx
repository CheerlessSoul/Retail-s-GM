import React from 'react';
import { ShieldAlert, AlertTriangle, ArrowRight } from 'lucide-react';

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
  // Keep workspace uncluttered when everything on shelves is fine
  if (expiredCount === 0 && urgentCount === 0) {
    return null;
  }

  const hasExpired = expiredCount > 0;

  return (
    <div className="app-card px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            hasExpired
              ? 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400'
              : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400'
          }`}
        >
          {hasExpired ? (
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-slate-100 truncate">
          {hasExpired
            ? `${expiredCount} expired batch${expiredCount > 1 ? 'es' : ''} blocked from checkout`
            : `${urgentCount} batch${urgentCount > 1 ? 'es' : ''} expiring within 7 days (${currency}${atRiskValue.toFixed(0)})`}
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenExpiryTab}
        className="w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center gap-1.5 transition-colors shrink-0 min-h-[38px]"
      >
        <span>{hasExpired ? 'Review Expired' : 'Check Expiry'}</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
