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
          bg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
          border: 'border-emerald-200/80 dark:border-emerald-900/60',
        };
      case 'expiry':
        return {
          icon: Hourglass,
          bg: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
          border: 'border-orange-200/80 dark:border-orange-900/60',
        };
      case 'stock':
        return {
          icon: Boxes,
          bg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
          border: 'border-amber-200/80 dark:border-amber-900/60',
        };
      default:
        return {
          icon: Lightbulb,
          bg: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
          border: 'border-slate-200 dark:border-slate-700',
        };
    }
  };

  return (
    <div className="app-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                {language === 'hi' ? 'दुकान AI बिज़नेस एडवाइज़र' : 'Store Smart Advisor'}
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-brand-700 dark:text-emerald-300">
                Live Insights
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'hi'
                ? 'लाइव बिक्री, मार्जिन और एक्सपायरी के आधार पर स्वचालित सुझाव'
                : 'Actionable advice generated from your real-time stock, expiries, and margins.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchInsights}
          disabled={isLoading}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shrink-0"
        >
          <RotateCw
            className={`w-3.5 h-3.5 text-brand-600 ${isLoading ? 'animate-spin' : ''}`}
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
