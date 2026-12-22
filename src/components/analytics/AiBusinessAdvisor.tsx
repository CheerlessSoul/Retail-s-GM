import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  RotateCw,
  TrendingUp,
  Hourglass,
  Boxes,
  Lightbulb,
} from 'lucide-react';
import type { Product, ProductBatch, SaleTransaction } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { generateSmartAnalyticsInsights } from '../../services/aiService';

interface AiBusinessAdvisorProps {
  products: Product[];
  batches: ProductBatch[];
  sales: SaleTransaction[];
  currency: string;
}

export const AiBusinessAdvisor: React.FC<AiBusinessAdvisorProps> = ({
  products,
  batches,
  sales,
  currency,
}) => {
  const { language } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [insights, setInsights] = useState<
    Array<{ title: string; desc: string; type: 'profit' | 'expiry' | 'stock' | 'growth' }>
  >([]);

  const fetchInsights = async () => {
    setIsLoading(true);
    try {
      const result = await generateSmartAnalyticsInsights(
        products,
        batches,
        sales,
        currency,
        language
      );
      setInsights(result);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, [products.length, batches.length, sales.length, language]);

  const getCardStyle = (type: string) => {
    const icon =
      type === 'profit'
        ? TrendingUp
        : type === 'expiry'
        ? Hourglass
        : type === 'stock'
        ? Boxes
        : Lightbulb;
    return {
      icon,
      bg: 'bg-brand-100/80 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300',
      border: 'border-[#d5e3db] dark:border-[#1c3830]',
    };
  };

  return (
    <div className="app-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-800 dark:bg-brand-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
          </div>
          <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
            {language === 'hi' ? 'स्मार्ट सलाह' : 'Store Insights'}
          </h3>
        </div>

        <button
          type="button"
          onClick={fetchInsights}
          disabled={isLoading}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#d5e3db] dark:border-[#1c3830] bg-slate-50 hover:bg-slate-100 dark:bg-slate-900/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
        >
          <RotateCw
            className={`w-3.5 h-3.5 text-brand-600 dark:text-brand-400 ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isLoading
              ? language === 'hi'
                ? 'विश्लेषण...'
                : 'Loading...'
              : language === 'hi'
              ? 'रीफ्रेश'
              : 'Refresh'}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {insights.map((item, idx) => {
          const style = getCardStyle(item.type);
          const Icon = style.icon;
          return (
            <div
              key={`insight_${idx}`}
              className={`p-3.5 rounded-xl border ${style.border} bg-slate-50/60 dark:bg-slate-900/35 flex items-start gap-2.5`}
            >
              <div
                className={`w-7 h-7 rounded-lg ${style.bg} flex items-center justify-center shrink-0 mt-0.5`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">
                  {item.title}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
