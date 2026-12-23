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
    switch (type) {
      case 'profit':
        return {
          icon: TrendingUp,
          bg: 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]',
          border: 'border-slate-200 dark:border-slate-800',
        };
      case 'expiry':
        return {
          icon: Hourglass,
          bg: 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]',
          border: 'border-slate-200 dark:border-slate-800',
        };
      case 'stock':
        return {
          icon: Boxes,
          bg: 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#2563EB]/20 dark:text-[#60A5FA]',
          border: 'border-slate-200 dark:border-slate-800',
        };
      default:
        return {
          icon: Lightbulb,
          bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          border: 'border-slate-200 dark:border-slate-800',
        };
    }
  };

  return (
    <div className="border-t border-slate-200/80 dark:border-slate-800 pt-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                {language === 'hi' ? 'StoreDesk AI सुझाव' : 'StoreDesk Insights'}
              </h3>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchInsights}
          disabled={isLoading}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
        >
          <RotateCw
            className={`w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isLoading
              ? language === 'hi'
                ? 'विश्लेषण...'
                : 'Analyzing...'
              : language === 'hi'
              ? 'रीफ्रेश करें'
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
              className={`p-3.5 rounded-xl border ${style.border} bg-slate-50/70 dark:bg-slate-900/40 flex items-start gap-2.5`}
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
