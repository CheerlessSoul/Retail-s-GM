import React, { useState } from 'react';
import {
  Package,
  AlertTriangle,
  History,
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  Download,
  Send,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Product, ProductBatch, StockHistory, StockChangeType } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';

interface InventoryDashboardProps {
  products: Product[];
  batches: ProductBatch[];
  stockHistory: StockHistory[];
  currency: string;
  onAdjustStock: (
    productId: string,
    batchId: string,
    quantityDelta: number,
    type: StockChangeType,
    reason: string
  ) => Promise<void>;
  onAddBatch: (
    productId: string,
    batchData: {
      batchNumber: string;
      expiryDate: string;
      mfgDate?: string;
      quantity: number;
      notes?: string;
    }
  ) => Promise<void>;
}

export const InventoryDashboard: React.FC<InventoryDashboardProps> = ({
  products,
  batches,
  stockHistory,
  currency,
  onAdjustStock,
  onAddBatch,
}) => {
  const { strings } = useLanguage();
  const [activeTab, setActiveTab] = useState<'inventory' | 'low_stock' | 'history'>('inventory');
  const [searchQuery, setSearchQuery] = useState('');

  // Stock adjustment dialog state
  const [adjustModalProduct, setAdjustModalProduct] = useState<Product | null>(null);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [actionType, setActionType] = useState<StockChangeType>('restock');
  const [adjustmentDirection, setAdjustmentDirection] = useState<'add' | 'subtract'>('subtract');
  const [deltaQuantity, setDeltaQuantity] = useState<number>(5);
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Restock New Batch dialog
  const [quickRestockProduct, setQuickRestockProduct] = useState<Product | null>(null);
  const [newBatchNo, setNewBatchNo] = useState('');
  const [newExpiryDate, setNewExpiryDate] = useState('');
  const [newQuantity, setNewQuantity] = useState(10);

  const totalSkus = products.length;
  const totalUnits = products.reduce((acc, p) => acc + p.currentStock, 0);
  const lowStockProducts = products.filter((p) => p.currentStock <= p.minStockThreshold);
  const outOfStockProducts = products.filter((p) => p.currentStock === 0);
  const totalCostValuation = products.reduce((acc, p) => acc + p.costPrice * p.currentStock, 0);
  const totalRetailValuation = products.reduce((acc, p) => acc + p.sellingPrice * p.currentStock, 0);

  const q = searchQuery.toLowerCase();
  const filteredProducts = (activeTab === 'low_stock' ? lowStockProducts : products).filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q)
  );

  const filteredHistory = stockHistory
    .filter(
      (h) =>
        h.productName.toLowerCase().includes(q) ||
        h.reason.toLowerCase().includes(q) ||
        h.type.toLowerCase().includes(q)
    )
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const getProductBatches = (productId: string) =>
    batches.filter((b) => b.productId === productId && b.quantity > 0);

  const handleOpenAdjust = (product: Product) => {
    const bList = getProductBatches(product.id);
    setAdjustModalProduct(product);
    setSelectedBatchId(bList.length > 0 ? bList[0].id : '');
    setActionType('restock');
    setDeltaQuantity(5);
    setReason('');
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalProduct || !selectedBatchId) return;

    try {
      setIsSubmitting(true);
      let delta = Math.abs(deltaQuantity);
      if (actionType === 'damaged' || actionType === 'expired_removal') {
        delta = -delta;
      } else if (actionType === 'adjustment') {
        delta = adjustmentDirection === 'subtract' ? -delta : delta;
      }

      await onAdjustStock(
        adjustModalProduct.id,
        selectedBatchId,
        delta,
        actionType,
        reason.trim() || `${actionType} adjustment`
      );
      setAdjustModalProduct(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRestockProduct || !newExpiryDate) return;

    try {
      setIsSubmitting(true);
      await onAddBatch(quickRestockProduct.id, {
        batchNumber: newBatchNo.trim() || `B-${Date.now().toString().slice(-4)}`,
        expiryDate: newExpiryDate,
        quantity: Number(newQuantity) || 1,
        notes: 'Restocked from Inventory screen',
      });
      setQuickRestockProduct(null);
      setNewBatchNo('');
      setNewExpiryDate('');
      setNewQuantity(10);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShareWholesalerPo = () => {
    if (lowStockProducts.length === 0) return;
    const lines = [
      `*WHOLESALE REORDER LIST - RETAIL'S GM*`,
      `Date: ${new Date().toLocaleDateString()}`,
      `--------------------------------`,
      ...lowStockProducts.map((p, idx) => {
        const need = Math.max(p.minStockThreshold * 2 - p.currentStock, 1);
        return `${idx + 1}. ${p.name} (${p.brand || 'General'}) - Order: ${need} ${p.unit} (In Stock: ${p.currentStock})`;
      }),
      `--------------------------------`,
      `Total items to supply: ${lowStockProducts.length}`,
      `Generated via Retail's GM Store Manager`,
    ];
    const text = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleExportCsv = () => {
    if (activeTab === 'history') {
      const headers = ['Timestamp', 'Product Name', 'Change Type', 'Quantity Delta', 'Stock Before', 'Stock After', 'Reason'];
      const rows = filteredHistory.map((h) =>
        [
          `"${new Date(h.timestamp).toLocaleString()}"`,
          `"${h.productName}"`,
          h.type,
          h.quantityDelta,
          h.stockBefore,
          h.stockAfter,
          `"${h.reason}"`,
        ].join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `retails-gm-stock-audit-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['Product Name', 'Brand', 'Category', 'Barcode', 'Current Stock', 'Min Threshold', 'Cost Price', 'Selling Price', 'Status'];
      const rows = filteredProducts.map((p) =>
        [
          `"${p.name}"`,
          `"${p.brand}"`,
          `"${p.category}"`,
          `"${p.barcode}"`,
          p.currentStock,
          p.minStockThreshold,
          p.costPrice,
          p.sellingPrice,
          p.currentStock <= 0 ? 'Out of Stock' : p.currentStock <= p.minStockThreshold ? 'Low Stock' : 'In Stock',
        ].join(',')
      );
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `retails-gm-inventory-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
          {strings.inventory.title}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {strings.inventory.subtitle}
        </p>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="app-card p-3.5 sm:p-4">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">
            {strings.inventory.cardTotalStock}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 num-tabular">
            {totalUnits}{' '}
            <span className="text-xs font-medium text-slate-500">{strings.inventory.unitsLabel}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {strings.inventory.cardTotalStockSub.replace('{count}', String(totalSkus))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('low_stock')}
          className={`p-3.5 sm:p-4 rounded-2xl border text-left transition-all ${
            activeTab === 'low_stock'
              ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20'
              : 'app-card hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] sm:text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider truncate">
              {strings.inventory.cardLowStock}
            </span>
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" aria-hidden="true" />
          </div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1 num-tabular">
            {lowStockProducts.length}{' '}
            <span className="text-xs font-medium text-slate-500">{strings.common.items}</span>
          </div>
          <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-0.5 truncate">
            {strings.inventory.cardLowStockSub.replace('{count}', String(outOfStockProducts.length))}
          </div>
        </button>

        <div className="app-card p-3.5 sm:p-4">
          <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">
            {strings.inventory.cardCostValue}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 num-tabular">
            {currency}{totalCostValuation.toFixed(0)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {strings.inventory.cardCostValueSub}
          </div>
        </div>

        <div className="app-card p-3.5 sm:p-4">
          <span className="text-[10px] sm:text-[11px] font-bold text-brand-700 dark:text-emerald-400 uppercase tracking-wider block truncate">
            {strings.inventory.cardRetailValue}
          </span>
          <div className="text-xl sm:text-2xl font-extrabold text-brand-600 dark:text-emerald-400 mt-1 num-tabular">
            {currency}{totalRetailValuation.toFixed(0)}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 truncate num-tabular">
            {strings.inventory.cardExpectedProfit
              .replace('{currency}', currency)
              .replace('{amount}', (totalRetailValuation - totalCostValuation).toFixed(0))}
          </div>
        </div>
      </div>

      {/* Low Stock Wholesaler WhatsApp Quick Reorder Strip */}
      {lowStockProducts.length > 0 && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-900/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">
                {lowStockProducts.length} item{lowStockProducts.length > 1 ? 's' : ''} below minimum shelf stock
              </h3>
              <p className="text-[11px] text-amber-800 dark:text-amber-300 mt-0.5">
                Send a ready-to-order list straight to your wholesale supplier on WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleShareWholesalerPo}
            className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs shrink-0"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>WhatsApp Order List</span>
          </button>
        </div>
      )}

      {/* Navigation Tabs + Search Bar */}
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
              placeholder={strings.inventory.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-9 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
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
            title="Export report to CSV"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{strings.inventory.exportCsv}</span>
          </button>
        </div>

        {/* Single-Row Scrollable Segment Tabs */}
        <div
          role="tablist"
          aria-label="Inventory Sections"
          className="flex items-center flex-nowrap gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inventory'}
            onClick={() => setActiveTab('inventory')}
            className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap shrink-0 min-h-[38px] flex items-center gap-1.5 transition-colors ${
              activeTab === 'inventory'
                ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{strings.inventory.tabAllStock}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'low_stock'}
            onClick={() => setActiveTab('low_stock')}
            className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap shrink-0 min-h-[38px] flex items-center gap-1.5 transition-colors ${
              activeTab === 'low_stock'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {strings.inventory.tabLowStock} ({lowStockProducts.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-xl font-bold whitespace-nowrap shrink-0 min-h-[38px] flex items-center gap-1.5 transition-colors ${
              activeTab === 'history'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <History className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{strings.inventory.tabHistory}</span>
          </button>
        </div>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'history' ? (
        <>
          {/* Mobile Audit History Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredHistory.map((item) => {
              const isPositive = item.quantityDelta > 0;
              return (
                <div key={item.id} className="app-card p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {item.productName}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {new Date(item.timestamp).toLocaleString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-0.5 text-sm font-extrabold num-tabular shrink-0 ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {isPositive ? (
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
                      )}
                      {isPositive ? `+${item.quantityDelta}` : item.quantityDelta}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        item.type === 'restock'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : item.type === 'sale'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                          : item.type === 'damaged'
                          ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {item.type}
                    </span>
                    <span className="font-mono text-slate-600 dark:text-slate-300 num-tabular">
                      {item.stockBefore} &rarr; <strong>{item.stockAfter}</strong>
                    </span>
                  </div>
                  {item.reason && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.reason}</p>
                  )}
                </div>
              );
            })}
            {filteredHistory.length === 0 && (
              <div className="app-card p-8 text-center text-xs text-slate-400">
                {(strings.inventory as any).historyEmpty || 'No stock history log entries recorded yet.'}
              </div>
            )}
          </div>

          {/* Desktop History Table */}
          <div className="hidden md:block app-card overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {(strings.inventory as any).historyTitle || 'Audit History Log'} ({filteredHistory.length})
              </h3>
              <span className="text-xs text-slate-500">
                {(strings.inventory as any).historySubtitle || 'Every restock, sale, and adjustment is recorded'}
              </span>
            </div>
            <div tabIndex={0} role="region" aria-label="Stock Audit History Table" className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">{(strings.inventory as any).colTimestamp || 'Timestamp'}</th>
                    <th className="px-4 py-3">{strings.inventory.tableProduct}</th>
                    <th className="px-4 py-3">{(strings.inventory as any).colType || 'Type'}</th>
                    <th className="px-4 py-3">{(strings.inventory as any).colDelta || 'Delta'}</th>
                    <th className="px-4 py-3">{(strings.inventory as any).colChange || 'Before → After'}</th>
                    <th className="px-4 py-3">{(strings.inventory as any).colReason || 'Reason'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHistory.map((item) => {
                    const isPositive = item.quantityDelta > 0;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap num-tabular">
                          {new Date(item.timestamp).toLocaleString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">
                          {item.productName}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              item.type === 'restock'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : item.type === 'sale'
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                                : item.type === 'damaged'
                                ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {item.type}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-extrabold num-tabular">
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              isPositive
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isPositive ? `+${item.quantityDelta}` : item.quantityDelta}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-400 num-tabular">
                          {item.stockBefore} &rarr;{' '}
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {item.stockAfter}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{item.reason}</td>
                      </tr>
                    );
                  })}
                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        {(strings.inventory as any).historyEmpty || 'No stock history log entries recorded yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* MOBILE STOCK CARDS (< md) */}
          <div className="md:hidden space-y-3">
            {filteredProducts.map((product) => {
              const isLow = product.currentStock <= product.minStockThreshold;
              const isOut = product.currentStock === 0;
              const ratio = Math.min(
                100,
                Math.round((product.currentStock / Math.max(product.minStockThreshold * 2, 1)) * 100)
              );

              return (
                <div
                  key={product.id}
                  className={`app-card p-4 space-y-3 ${
                    isOut
                      ? 'border-red-200 dark:border-red-900/60'
                      : isLow
                      ? 'border-amber-200 dark:border-amber-900/60'
                      : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                        {product.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {product.brand || 'General'} • {product.category}
                      </p>
                    </div>
                    {isOut ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300 shrink-0">
                        <XCircle className="w-3 h-3" aria-hidden="true" />
                        {strings.inventory.statusOut}
                      </span>
                    ) : isLow ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        {strings.inventory.statusLow}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 shrink-0">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        {strings.inventory.statusInStock}
                      </span>
                    )}
                  </div>

                  {/* Stock vs Threshold Visual Meter */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100 num-tabular">
                        {product.currentStock} {product.unit}
                      </span>
                      <span className="text-[11px] text-slate-500 num-tabular">
                        Min alert: {product.minStockThreshold} {product.unit}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isOut ? 'bg-red-600' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.max(4, ratio)}%` }}
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setQuickRestockProduct(product)}
                      className="min-h-[42px] px-3 py-2 text-xs font-bold text-brand-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{strings.inventory.btnRestock}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenAdjust(product)}
                      className="min-h-[42px] px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{strings.inventory.btnAdjust}</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="app-card p-8 text-center text-xs text-slate-400">
                No products found matching your filter.
              </div>
            )}
          </div>

          {/* DESKTOP LIVE STOCK TABLE */}
          <div className="hidden md:block app-card overflow-hidden">
            <div tabIndex={0} role="region" aria-label="Inventory Levels Table" className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">{strings.inventory.tableProduct}</th>
                    <th className="px-4 py-3">{strings.inventory.tableCategory}</th>
                    <th className="px-4 py-3">{strings.inventory.tableInStock}</th>
                    <th className="px-4 py-3">{strings.inventory.tableThreshold}</th>
                    <th className="px-4 py-3">{strings.inventory.tableStatus}</th>
                    <th className="px-4 py-3 text-right">{strings.inventory.tableActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredProducts.map((product) => {
                    const isLow = product.currentStock <= product.minStockThreshold;
                    const isOut = product.currentStock === 0;

                    return (
                      <tr
                        key={product.id}
                        className={`transition-colors ${
                          isOut
                            ? 'bg-red-50/30 dark:bg-red-950/20'
                            : isLow
                            ? 'bg-amber-50/30 dark:bg-amber-950/15'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 dark:text-slate-100">
                            {product.name}
                          </div>
                          <div className="text-[11px] text-slate-400">{product.brand}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {product.category}
                        </td>
                        <td className="px-4 py-3 num-tabular">
                          <span
                            className={`font-bold text-sm ${
                              isOut
                                ? 'text-red-600 dark:text-red-400'
                                : isLow
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {product.currentStock} {product.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-600 dark:text-slate-400 num-tabular">
                          {product.minStockThreshold} {product.unit}
                        </td>
                        <td className="px-4 py-3">
                          {isOut ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                              {strings.inventory.statusOut}
                            </span>
                          ) : isLow ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              {strings.inventory.statusLow}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {strings.inventory.statusInStock}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setQuickRestockProduct(product)}
                              className="px-3 py-1.5 text-[11px] font-bold text-brand-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{strings.inventory.btnRestock}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenAdjust(product)}
                              className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-1"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{strings.inventory.btnAdjust}</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        No products found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Adjust Stock Sheet */}
      {adjustModalProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs modal-backdrop"
          onClick={() => setAdjustModalProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-md p-5 pb-safe shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Adjust Stock Level
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {adjustModalProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustModalProduct(null)}
                aria-label="Close"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Select Batch
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  {getProductBatches(adjustModalProduct.id).map((b) => (
                    <option key={b.id} value={b.id}>
                      Batch: {b.batchNumber} (Qty: {b.quantity}, Exp: {b.expiryDate})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Adjustment Reason Type
                </label>
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as StockChangeType)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                >
                  <option value="restock">Add Stock (Restock / Found Inventory)</option>
                  <option value="damaged">Damaged / Broken / Spilled Goods</option>
                  <option value="expired_removal">Expired Stock Write-Off</option>
                  <option value="adjustment">Inventory Count Audit Correction</option>
                </select>
              </div>

              {actionType === 'adjustment' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Audit Direction
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAdjustmentDirection('subtract')}
                      className={`min-h-[42px] py-2 px-3 text-xs font-bold rounded-xl border transition-colors ${
                        adjustmentDirection === 'subtract'
                          ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-300'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      - Shortage
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustmentDirection('add')}
                      className={`min-h-[42px] py-2 px-3 text-xs font-bold rounded-xl border transition-colors ${
                        adjustmentDirection === 'add'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      + Surplus
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Quantity ({adjustModalProduct.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={deltaQuantity}
                  onChange={(e) => setDeltaQuantity(parseInt(e.target.value, 10) || 1)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Note / Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Broken packet during display"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalProduct(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedBatchId}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl"
                >
                  {isSubmitting ? 'Updating...' : 'Confirm Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Restock New Batch Sheet */}
      {quickRestockProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/60 backdrop-blur-xs modal-backdrop"
          onClick={() => setQuickRestockProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-md p-5 pb-safe shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 max-h-[92dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Restock New Batch
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {quickRestockProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickRestockProduct(null)}
                aria-label="Close"
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleQuickRestockSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Batch Number
                </label>
                <input
                  type="text"
                  required
                  value={newBatchNo}
                  onChange={(e) => setNewBatchNo(e.target.value)}
                  placeholder="e.g. B-105"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Expiry Date *
                </label>
                <input
                  type="date"
                  required
                  value={newExpiryDate}
                  onChange={(e) => setNewExpiryDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Quantity ({quickRestockProduct.unit})
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(parseInt(e.target.value, 10) || 1)}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickRestockProduct(null)}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] px-4 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl"
                >
                  {isSubmitting ? 'Saving...' : 'Add Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
