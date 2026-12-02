import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Trash2,
  Tag,
  CornerUpLeft,
  CheckCircle2,
  Search,
  ShieldAlert,
  Download,
  X,
} from 'lucide-react';
import type { Product, ProductBatch } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface ExpiryDashboardProps {
  products: Product[];
  batches: ProductBatch[];
  currency: string;
  onDisposeBatch: (productId: string, batchId: string, reason: string) => Promise<void>;
  onClearanceBatch: (productId: string, newSellingPrice: number) => Promise<void>;
}

export const ExpiryDashboard: React.FC<ExpiryDashboardProps> = ({
  products,
  batches,
  currency,
  onDisposeBatch,
  onClearanceBatch,
}) => {
  const { strings } = useLanguage();
  const [filterMode, setFilterMode] = useState<'all' | 'expired' | 'urgent' | 'warning' | 'safe'>('expired');
  const [searchQuery, setSearchQuery] = useState('');

  const [clearanceModalBatch, setClearanceModalBatch] = useState<{
    batch: ProductBatch;
    product: Product;
  } | null>(null);
  const [discountPercent, setDiscountPercent] = useState<string>('25');
  const [customPriceInput, setCustomPriceInput] = useState<string>('');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getDaysRemaining = (expStr: string) => {
    const parts = expStr.split(/[-/]/).map(Number);
    const exp =
      parts.length === 3 && parts[0] > 1900
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date(expStr);
    exp.setHours(0, 0, 0, 0);
    return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getProduct = (productId: string) => products.find((p) => p.id === productId);

  const activeBatches = batches.filter((b) => b.quantity > 0 && b.status !== 'disposed');

  const expiredBatches = activeBatches.filter((b) => getDaysRemaining(b.expiryDate) <= 0);
  const urgentBatches = activeBatches.filter((b) => {
    const d = getDaysRemaining(b.expiryDate);
    return d > 0 && d <= 7;
  });
  const warningBatches = activeBatches.filter((b) => {
    const d = getDaysRemaining(b.expiryDate);
    return d > 7 && d <= 30;
  });
  const safeBatches = activeBatches.filter((b) => getDaysRemaining(b.expiryDate) > 30);

  const expiredLossValue = expiredBatches.reduce((acc, b) => {
    const p = getProduct(b.productId);
    return acc + (p ? p.costPrice * b.quantity : 0);
  }, 0);

  const atRiskValue = urgentBatches.reduce((acc, b) => {
    const p = getProduct(b.productId);
    return acc + (p ? p.sellingPrice * b.quantity : 0);
  }, 0);

  const currentList = (() => {
    let list: ProductBatch[] = [];
    if (filterMode === 'all') list = activeBatches;
    else if (filterMode === 'expired') list = expiredBatches;
    else if (filterMode === 'urgent') list = urgentBatches;
    else if (filterMode === 'warning') list = warningBatches;
    else if (filterMode === 'safe') list = safeBatches;

    const q = searchQuery.toLowerCase();
    return list
      .filter((b) => {
        const p = getProduct(b.productId);
        if (!p) return false;
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          b.batchNumber.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  })();

  const openClearanceModal = (batch: ProductBatch, product: Product) => {
    const defaultPct = 25;
    const defaultNewPrice = Math.max(1, Math.round(product.sellingPrice * (1 - defaultPct / 100)));
    setDiscountPercent(String(defaultPct));
    setCustomPriceInput(String(defaultNewPrice));
    setClearanceModalBatch({ batch, product });
  };

  const handleSelectDiscountPreset = (pct: number) => {
    if (!clearanceModalBatch) return;
    setDiscountPercent(String(pct));
    const computed = Math.max(
      1,
      Math.round(clearanceModalBatch.product.sellingPrice * (1 - pct / 100))
    );
    setCustomPriceInput(String(computed));
  };

  const handleCustomDiscountChange = (val: string) => {
    setDiscountPercent(val);
    if (!clearanceModalBatch) return;
    const parsed = parseFloat(val);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.max(0, Math.min(99, parsed));
      const computed = Math.max(
        1,
        Math.round(clearanceModalBatch.product.sellingPrice * (1 - clamped / 100))
      );
      setCustomPriceInput(String(computed));
    }
  };

  const handleCustomPriceChange = (val: string) => {
    setCustomPriceInput(val);
    if (!clearanceModalBatch) return;
    const parsedPrice = parseFloat(val);
    const orig = clearanceModalBatch.product.sellingPrice;
    if (!Number.isNaN(parsedPrice) && orig > 0) {
      const pct = Math.max(0, Math.min(99, ((orig - parsedPrice) / orig) * 100));
      setDiscountPercent(Number.isInteger(pct) ? String(pct) : pct.toFixed(1));
    }
  };

  const resolvedNewPrice = (() => {
    if (!clearanceModalBatch) return 1;
    const parsedPrice = parseFloat(customPriceInput);
    if (!Number.isNaN(parsedPrice) && parsedPrice > 0) {
      return Math.round(parsedPrice * 100) / 100;
    }
    const pct = Math.max(0, Math.min(99, parseFloat(discountPercent) || 0));
    return Math.max(1, Math.round(clearanceModalBatch.product.sellingPrice * (1 - pct / 100)));
  })();

  const handleApplyClearance = async () => {
    if (!clearanceModalBatch) return;
    await onClearanceBatch(clearanceModalBatch.product.id, resolvedNewPrice);
    setClearanceModalBatch(null);
  };

  const handleExportCsv = () => {
    const headers = ['Product', 'Brand', 'Category', 'Batch', 'Expiry Date', 'Days Left', 'Quantity', 'Status'];
    const rows = currentList.map((b) => {
      const p = getProduct(b.productId);
      const d = getDaysRemaining(b.expiryDate);
      return [
        `"${p?.name || ''}"`,
        `"${p?.brand || ''}"`,
        `"${p?.category || ''}"`,
        `"${b.batchNumber}"`,
        `"${b.expiryDate}"`,
        d,
        b.quantity,
        d === 0 ? 'Expires Today' : d < 0 ? 'Expired' : d <= 7 ? 'Urgent' : d <= 30 ? 'Upcoming' : 'Fresh',
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retails-gm-expiry-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {strings.expiry.title}
        </h1>
      </div>

      {/* Interactive Filter KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setFilterMode('expired')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filterMode === 'expired'
              ? 'bg-red-50/90 dark:bg-red-950/40 border-red-500 ring-2 ring-red-500/20'
              : 'app-card hover:border-red-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-red-700 dark:text-red-400 truncate">
              {strings.expiry.cardExpired}
            </span>
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-red-700 dark:text-red-300 mt-1 num-tabular">
            {expiredBatches.length}
          </div>
          <div className="text-[11px] text-red-600 dark:text-red-400 mt-0.5 truncate num-tabular">
            {strings.expiry.cardExpiredSub
              .replace('{currency}', currency)
              .replace('{val}', expiredLossValue.toFixed(0))}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('urgent')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filterMode === 'urgent'
              ? 'bg-orange-50/90 dark:bg-orange-950/40 border-orange-500 ring-2 ring-orange-500/20'
              : 'app-card hover:border-orange-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400 truncate">
              {strings.expiry.cardUrgent}
            </span>
            <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-orange-600 dark:text-orange-400 mt-1 num-tabular">
            {urgentBatches.length}
          </div>
          <div className="text-[11px] text-orange-700 dark:text-orange-400 mt-0.5 truncate num-tabular">
            {strings.expiry.cardUrgentSub
              .replace('{currency}', currency)
              .replace('{val}', atRiskValue.toFixed(0))}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('warning')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filterMode === 'warning'
              ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20'
              : 'app-card hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 truncate">
              {strings.expiry.cardWarning}
            </span>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 num-tabular">
            {warningBatches.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {strings.expiry.cardWarningSub}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterMode('safe')}
          className={`p-3.5 rounded-2xl border text-left transition-all ${
            filterMode === 'safe'
              ? 'bg-emerald-50/90 dark:bg-emerald-950/40 border-brand-600 ring-2 ring-brand-600/20'
              : 'app-card hover:border-brand-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 truncate">
              {strings.expiry.cardSafe}
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 num-tabular">
            {safeBatches.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {strings.expiry.cardSafeSub}
          </div>
        </button>
      </div>

      {/* Filter Tabs & Search Toolbar */}
      <div className="app-card p-3 sm:p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={strings.expiry.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-9 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-xl transition-colors flex items-center gap-1.5 shrink-0"
            title="Export Expiry Report to CSV"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{strings.expiry.exportCsv}</span>
          </button>
        </div>

        {/* Single-Line Scrollable Filter Pills */}
        <div
          role="tablist"
          aria-label="Expiry Status Filter"
          className="flex items-center flex-nowrap gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs"
        >
          {[
            { id: 'expired', label: `${strings.expiry.filterExpired} (${expiredBatches.length})`, activeClass: 'bg-red-600 text-white' },
            { id: 'urgent', label: `${strings.expiry.filterUrgent} (${urgentBatches.length})`, activeClass: 'bg-orange-600 text-white' },
            { id: 'warning', label: `${strings.expiry.filterWarning} (${warningBatches.length})`, activeClass: 'bg-amber-600 text-white' },
            { id: 'safe', label: `${strings.expiry.filterSafe} (${safeBatches.length})`, activeClass: 'bg-brand-600 text-white' },
            { id: 'all', label: `${strings.expiry.filterAll} (${activeBatches.length})`, activeClass: 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900' },
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(tab.id as typeof filterMode)}
                className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                  active
                    ? `${tab.activeClass} shadow-xs`
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE CARD LIST (< md) — Zero Sideways Scrolling */}
      <div className="md:hidden space-y-3">
        {currentList.map((batch) => {
          const product = getProduct(batch.productId);
          if (!product) return null;

          const days = getDaysRemaining(batch.expiryDate);
          const isExpired = days <= 0;
          const isUrgent = days > 0 && days <= 7;
          const isUpcoming = days > 7 && days <= 30;

          return (
            <div
              key={batch.id}
              className={`app-card p-4 space-y-3 ${
                isExpired
                  ? 'border-red-200 dark:border-red-900/70'
                  : isUrgent
                  ? 'border-orange-200 dark:border-orange-900/70'
                  : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                    {product.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {product.brand} • {product.category}
                  </p>
                </div>

                {days === 0 ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-200 shrink-0">
                    TODAY
                  </span>
                ) : isExpired ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300 shrink-0">
                    EXPIRED
                  </span>
                ) : isUrgent ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 shrink-0">
                    URGENT ({days}d)
                  </span>
                ) : isUpcoming ? (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
                    {days}d left
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 shrink-0">
                    FRESH ({days}d)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Batch</span>
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {batch.batchNumber}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Expiry</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 num-tabular">
                    {batch.expiryDate}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Stock</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 num-tabular">
                    {batch.quantity} {product.unit}
                  </span>
                </div>
              </div>

              {isExpired ? (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Mark ${batch.quantity} units of ${product.name} (Batch ${batch.batchNumber}) as disposed?`
                        )
                      ) {
                        onDisposeBatch(product.id, batch.id, 'Disposed due to product expiry');
                      }
                    }}
                    className="min-h-[42px] px-3 py-2 text-xs font-bold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/50 hover:bg-red-200 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{strings.expiry.disposeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Return ${batch.quantity} units of ${product.name} to distributor?`
                        )
                      ) {
                        onDisposeBatch(product.id, batch.id, 'Returned to vendor/distributor');
                      }
                    }}
                    className="min-h-[42px] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl flex items-center justify-center gap-1.5"
                  >
                    <CornerUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Return</span>
                  </button>
                </div>
              ) : isUrgent || isUpcoming ? (
                <button
                  type="button"
                  onClick={() => openClearanceModal(batch, product)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs font-bold text-orange-800 dark:text-orange-200 bg-orange-100 dark:bg-orange-950/60 hover:bg-orange-200 rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{strings.expiry.clearanceBtn}</span>
                </button>
              ) : null}
            </div>
          );
        })}

        {currentList.length === 0 && (
          <div className="app-card p-8 text-center text-xs text-slate-400">
            {strings.expiry.noBatchesMatch}
          </div>
        )}
      </div>

      {/* DESKTOP TABLE VIEW (hidden on < md) */}
      <div className="hidden md:block app-card overflow-hidden">
        <div tabIndex={0} role="region" aria-label="Expiry Batches Table" className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-4 py-3">{strings.expiry.tableProduct}</th>
                <th className="px-4 py-3">{strings.expiry.tableBatch}</th>
                <th className="px-4 py-3">{strings.expiry.tableExpiry}</th>
                <th className="px-4 py-3">{strings.expiry.tableDays}</th>
                <th className="px-4 py-3">{strings.expiry.tableStock}</th>
                <th className="px-4 py-3">{strings.expiry.tableStatus}</th>
                <th className="px-4 py-3 text-right">{strings.expiry.tableActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {currentList.map((batch) => {
                const product = getProduct(batch.productId);
                if (!product) return null;

                const days = getDaysRemaining(batch.expiryDate);
                const isExpired = days <= 0;
                const isUrgent = days > 0 && days <= 7;
                const isUpcoming = days > 7 && days <= 30;

                return (
                  <tr
                    key={batch.id}
                    className={`transition-colors ${
                      isExpired
                        ? 'bg-red-50/40 dark:bg-red-950/20 hover:bg-red-50/70'
                        : isUrgent
                        ? 'bg-orange-50/30 dark:bg-orange-950/15 hover:bg-orange-50/60'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {product.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {product.brand} • {product.category}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-700 dark:text-slate-300">
                      {batch.batchNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 num-tabular">
                      {batch.expiryDate}
                    </td>
                    <td className="px-4 py-3 num-tabular">
                      {days === 0 ? (
                        <span className="font-extrabold text-red-600 dark:text-red-400">
                          Expires Today
                        </span>
                      ) : isExpired ? (
                        <span className="font-bold text-red-600 dark:text-red-400">
                          Expired {Math.abs(days)}d ago
                        </span>
                      ) : isUrgent ? (
                        <span className="font-bold text-orange-600 dark:text-orange-400">
                          {days}d left
                        </span>
                      ) : isUpcoming ? (
                        <span className="font-semibold text-amber-600 dark:text-amber-400">
                          {days}d left
                        </span>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-400">{days}d left</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100 num-tabular">
                      {batch.quantity} {product.unit}
                    </td>
                    <td className="px-4 py-3">
                      {days === 0 ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-200">
                          EXPIRES TODAY
                        </span>
                      ) : isExpired ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300">
                          QUARANTINED
                        </span>
                      ) : isUrgent ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                          URGENT
                        </span>
                      ) : isUpcoming ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                          UPCOMING
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                          FRESH
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {isExpired ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Mark ${batch.quantity} units of ${product.name} (Batch ${batch.batchNumber}) as disposed?`
                                  )
                                ) {
                                  onDisposeBatch(product.id, batch.id, 'Disposed due to product expiry');
                                }
                              }}
                              className="px-2.5 py-1.5 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/50 hover:bg-red-200 rounded-lg transition-colors flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{strings.expiry.disposeBtn}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Return ${batch.quantity} units of ${product.name} to distributor?`
                                  )
                                ) {
                                  onDisposeBatch(product.id, batch.id, 'Returned to vendor/distributor');
                                }
                              }}
                              className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                            >
                              <CornerUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Return</span>
                            </button>
                          </>
                        ) : isUrgent || isUpcoming ? (
                          <button
                            type="button"
                            onClick={() => openClearanceModal(batch, product)}
                            className="px-2.5 py-1.5 text-[11px] font-semibold text-orange-800 dark:text-orange-300 bg-orange-100 dark:bg-orange-950/60 hover:bg-orange-200 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{strings.expiry.clearanceBtn}</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">
                            {strings.expiry.safeOnShelf}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {currentList.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    {strings.expiry.noBatchesMatch}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Bottom Sheet / Desktop Modal for Clearance Discount */}
      {clearanceModalBatch && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs modal-backdrop"
          onClick={() => setClearanceModalBatch(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-md p-5 pb-safe shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {strings.expiry.clearanceModalTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {strings.expiry.clearanceModalDesc} ({clearanceModalBatch.batch.expiryDate})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClearanceModalBatch(null)}
                aria-label="Close"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Product</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {clearanceModalBatch.product.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Selling Price</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 num-tabular">
                  {currency}{clearanceModalBatch.product.sellingPrice}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cost Price</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 num-tabular">
                  {currency}{clearanceModalBatch.product.costPrice}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  {strings.expiry.discountLabel}
                </label>
                <div className="grid grid-cols-5 gap-1.5 mb-3">
                  {[10, 15, 25, 35, 50].map((pct) => {
                    const isSelected = Number(discountPercent) === pct;
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleSelectDiscountPreset(pct)}
                        className={`min-h-[40px] py-1.5 text-xs font-bold rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {pct}%
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Custom Discount (%)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      max="99"
                      step="0.5"
                      value={discountPercent}
                      onChange={(e) => handleCustomDiscountChange(e.target.value)}
                      placeholder="e.g. 20"
                      className="w-full min-h-[42px] pl-3 pr-7 py-2 text-base sm:text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-orange-500 num-tabular"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      %
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Custom Final Price ({currency})
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      {currency}
                    </span>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={customPriceInput}
                      onChange={(e) => handleCustomPriceChange(e.target.value)}
                      placeholder="Custom price"
                      className="w-full min-h-[42px] pl-7 pr-3 py-2 text-base sm:text-sm font-bold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 focus:outline-none focus:ring-2 focus:ring-orange-500 num-tabular"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-orange-50 dark:bg-orange-950/30 rounded-xl border border-orange-200 dark:border-orange-900/50 space-y-1 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-orange-800 dark:text-orange-300 font-semibold">
                    {strings.expiry.newPriceLabel}
                  </span>
                  <span className="text-xl font-extrabold text-orange-600 dark:text-orange-400 num-tabular">
                    {currency}
                    {resolvedNewPrice}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400 num-tabular">
                  <span>Discount Applied: {discountPercent || '0'}% off</span>
                  <span
                    className={
                      resolvedNewPrice >= clearanceModalBatch.product.costPrice
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-red-600 dark:text-red-400 font-semibold'
                    }
                  >
                    {resolvedNewPrice >= clearanceModalBatch.product.costPrice
                      ? `+${currency}${(resolvedNewPrice - clearanceModalBatch.product.costPrice).toFixed(1)} margin`
                      : `Below cost by ${currency}${(clearanceModalBatch.product.costPrice - resolvedNewPrice).toFixed(1)}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setClearanceModalBatch(null)}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl"
              >
                {strings.expiry.cancelBtn}
              </button>
              <button
                type="button"
                onClick={handleApplyClearance}
                className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 rounded-xl transition-colors shadow-sm"
              >
                {strings.expiry.applyClearanceBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
