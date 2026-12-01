import React, { useState } from 'react';
import {
  Plus,
  Search,
  Barcode,
  LayoutGrid,
  List,
  Tag,
  ChevronRight,
  FileSpreadsheet,
  Package,
  Sparkles,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import type { Product, ProductBatch } from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import { AddProductModal } from './AddProductModal';
import { ProductDetailModal } from './ProductDetailModal';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';

interface ProductListProps {
  products: Product[];
  batches: ProductBatch[];
  currency: string;
  onAddProduct: (data: {
    name: string;
    brand: string;
    category: string;
    barcode: string;
    unit: string;
    costPrice: number;
    sellingPrice: number;
    minStockThreshold: number;
    batchNumber: string;
    expiryDate: string;
    mfgDate?: string;
    quantity: number;
  }) => Promise<void>;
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
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onOpenImportSheet?: () => void;
  onOpenAddProduct?: () => void;
  onLoadDemoData?: () => void;
}

export const ProductList: React.FC<ProductListProps> = ({
  products,
  batches,
  currency,
  onAddProduct,
  onAddBatch,
  onUpdateProduct,
  onDeleteProduct,
  onOpenImportSheet,
  onOpenAddProduct,
  onLoadDemoData,
}) => {
  const { strings } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [showAddModal, setShowAddModal] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const categories = [
    'All',
    'Grocery',
    'Dairy',
    'Medicines',
    'Snacks',
    'Beverages',
    'Personal Care',
    'General Store',
  ];

  const filteredProducts = products.filter((p) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.barcode.toLowerCase().includes(q);
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getProductBatches = (productId: string) =>
    batches.filter((b) => b.productId === productId);

  const getEarliestExpiry = (productId: string) => {
    const prodBatches = getProductBatches(productId).filter((b) => b.quantity > 0);
    if (prodBatches.length === 0) return null;
    return prodBatches.sort(
      (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
    )[0];
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const parseDaysRemaining = (expStr?: string) => {
    if (!expStr) return null;
    const parts = expStr.split(/[-/]/).map(Number);
    const exp =
      parts.length === 3 && parts[0] > 1900
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date(expStr);
    exp.setHours(0, 0, 0, 0);
    return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  };

  const getExpiryBadge = (expStr?: string) => {
    const diffDays = parseDaysRemaining(expStr);
    if (diffDays === null) return null;

    if (diffDays <= 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 dark:bg-red-950/70 dark:text-red-300 shrink-0">
          <ShieldAlert className="w-3 h-3" aria-hidden="true" />
          {strings.products.expiredBadge}
        </span>
      );
    }
    if (diffDays <= 7) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 shrink-0">
          <AlertTriangle className="w-3 h-3" aria-hidden="true" />
          {diffDays}{strings.products.daysLeft}
        </span>
      );
    }
    if (diffDays <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 shrink-0">
          <Clock className="w-3 h-3" aria-hidden="true" />
          {diffDays}{strings.products.daysLeft}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 shrink-0">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        {strings.products.safeBadge}
      </span>
    );
  };

  const getShelfLifeBar = (expStr?: string) => {
    const diffDays = parseDaysRemaining(expStr);
    if (diffDays === null) return null;

    if (diffDays <= 0) {
      return (
        <div className="mt-2.5 space-y-1">
          <div className="flex justify-between text-[10px] font-bold text-red-600 dark:text-red-400">
            <span>{strings.products.quarantinedNotice}</span>
          </div>
          <div className="w-full bg-red-100 dark:bg-red-950/80 rounded-full h-1.5 overflow-hidden">
            <div className="bg-red-600 h-full w-full" />
          </div>
        </div>
      );
    }

    if (diffDays <= 7) {
      const pct = Math.max(15, Math.min(100, Math.round((diffDays / 30) * 100)));
      return (
        <div className="mt-2.5 space-y-1">
          <div className="flex justify-between text-[10px] font-semibold text-orange-700 dark:text-orange-400">
            <span>
              {strings.products.sellSoon}: {diffDays}d
            </span>
            <span className="px-1.5 py-0.2 rounded bg-orange-100 dark:bg-orange-950/70 text-[9px] font-bold">
              {strings.products.offerBadge}
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-orange-500 h-full rounded-full" style={{ width: `${pct}%` }} />
          </div>
        </div>
      );
    }

    const pct = Math.min(100, Math.max(25, Math.round((diffDays / 90) * 100)));
    return (
      <div className="mt-2.5 space-y-1">
        <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 font-medium">
          <span>
            {strings.products.freshShelfLife} ({diffDays}d)
          </span>
          <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
            {strings.products.goodStatus}
          </span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Page Header & Primary Action Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {strings.products.title}
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 num-tabular">
              {products.length}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {strings.products.subtitle}
          </p>
        </div>

        {/* Clean Action Buttons: Evenly balanced 2-column grid on mobile, inline row on desktop */}
        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          {onOpenImportSheet && (
            <button
              type="button"
              onClick={onOpenImportSheet}
              className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#131b24] border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{strings.products.importSheet}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => (onOpenAddProduct ? onOpenAddProduct() : setShowAddModal(true))}
            className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{strings.products.addProduct}</span>
          </button>
        </div>
      </div>

      {/* 2. Search Bar (with inline camera scan) + View Toggle + Single-Row Category Strip */}
      <div className="app-card p-3 sm:p-4 space-y-3">
        <div className="flex items-center gap-2">
          {/* Search Input with embedded Barcode Scanner trigger */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={strings.products.searchPlaceholder}
              className="w-full min-h-[44px] pl-10 pr-20 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowBarcodeScanner(true)}
                aria-label={strings.products.scanCode}
                title={strings.products.scanCode}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-brand-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 flex items-center gap-1 text-xs font-bold transition-colors"
              >
                <Barcode className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{strings.products.scanCode}</span>
              </button>
            </div>
          </div>

          {/* Grid / Table Switcher (Desktop & Tablet) */}
          <div className="hidden md:flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label={strings.products.gridView}
              aria-pressed={viewMode === 'grid'}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title={strings.products.gridView}
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label={strings.products.tableView}
              aria-pressed={viewMode === 'table'}
              className={`p-2 rounded-lg transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-brand-700 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
              title={strings.products.tableView}
            >
              <List className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Single-Row Horizontally Scrollable Category Filter Chips */}
        <div
          role="tablist"
          aria-label="Product Categories"
          className="flex items-center flex-nowrap gap-1.5 overflow-x-auto pb-0.5 scrollbar-none snap-x"
        >
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={`snap-start px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all border min-h-[36px] ${
                  active
                    ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat === 'All' ? strings.products.allCategories : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Catalog Display */}
      {products.length === 0 ? (
        <div className="app-card p-6 sm:p-10 text-center max-w-xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-brand-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-200/80 dark:border-emerald-900/60">
            <Package className="w-7 h-7" aria-hidden="true" />
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-100">
            {strings.products.emptyTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto leading-relaxed">
            {strings.products.emptyDesc}
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 mt-6">
            <button
              type="button"
              onClick={() => (onOpenAddProduct ? onOpenAddProduct() : setShowAddModal(true))}
              className="min-h-[44px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 flex items-center justify-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{strings.products.addProduct}</span>
            </button>
            {onOpenImportSheet && (
              <button
                type="button"
                onClick={onOpenImportSheet}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2"
              >
                <FileSpreadsheet className="w-4 h-4 text-brand-600" aria-hidden="true" />
                <span>{strings.products.importSheet}</span>
              </button>
            )}
            {onLoadDemoData && (
              <button
                type="button"
                onClick={onLoadDemoData}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Load Demo Store</span>
              </button>
            )}
          </div>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="app-card p-8 text-center">
          <Tag className="w-10 h-10 text-slate-400 mx-auto mb-2" aria-hidden="true" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            No products match your search
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            Try another keyword or clear your category filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('All');
            }}
            className="mt-4 min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900"
          >
            Show All Items
          </button>
        </div>
      ) : (
        <>
          {/* Mobile & Card Grid View (Always used on < md; used on md+ when viewMode === 'grid') */}
          <div
            className={`${
              viewMode === 'table' ? 'grid md:hidden' : 'grid'
            } grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4`}
          >
            {filteredProducts.map((product) => {
              const earliest = getEarliestExpiry(product.id);
              const isLowStock = product.currentStock <= product.minStockThreshold;
              const isOut = product.currentStock === 0;

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setSelectedProduct(product)}
                  className="app-card-interactive p-4 text-left flex flex-col justify-between group w-full"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md truncate max-w-[55%]">
                        {product.category}
                      </span>
                      {getExpiryBadge(earliest?.expiryDate)}
                    </div>

                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 line-clamp-2 group-hover:text-brand-600 dark:group-hover:text-emerald-400 transition-colors leading-snug">
                          {product.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {product.brand || 'General'}
                          {product.barcode ? ` • #${product.barcode.slice(-6)}` : ''}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold text-brand-700 dark:text-emerald-400 num-tabular">
                          {currency}{product.sellingPrice.toFixed(0)}
                        </div>
                        <div className="text-[10px] text-slate-400 num-tabular">
                          Cost {currency}{product.costPrice.toFixed(0)}
                        </div>
                      </div>
                    </div>

                    {getShelfLifeBar(earliest?.expiryDate)}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">Stock:</span>
                      <span
                        className={`font-bold num-tabular ${
                          isOut
                            ? 'text-red-600 dark:text-red-400'
                            : isLowStock
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {product.currentStock} {product.unit}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-400 group-hover:text-brand-600 dark:group-hover:text-emerald-400">
                      <span>{strings.products.detailsLabel}</span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Table View (hidden on mobile < md) */}
          {viewMode === 'table' && (
            <div className="hidden md:block app-card overflow-hidden">
              <div
                tabIndex={0}
                role="region"
                aria-label="Product Catalog Table"
                className="overflow-x-auto max-h-[68vh]"
              >
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-3">{strings.inventory.tableProduct}</th>
                      <th className="px-4 py-3">{strings.inventory.tableCategory}</th>
                      <th className="px-4 py-3">{strings.products.barcode}</th>
                      <th className="px-4 py-3">{strings.products.currentStock}</th>
                      <th className="px-4 py-3">{strings.products.costPrice}</th>
                      <th className="px-4 py-3">{strings.products.sellingPrice}</th>
                      <th className="px-4 py-3">{strings.products.earliestExpiry}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredProducts.map((product) => {
                      const earliest = getEarliestExpiry(product.id);
                      const isLowStock = product.currentStock <= product.minStockThreshold;

                      return (
                        <tr
                          key={product.id}
                          onClick={() => setSelectedProduct(product)}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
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
                          <td className="px-4 py-3 font-mono text-slate-500">
                            {product.barcode || '-'}
                          </td>
                          <td className="px-4 py-3 num-tabular">
                            <span
                              className={`font-bold ${
                                isLowStock
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {product.currentStock} {product.unit}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400 num-tabular">
                            {currency}{product.costPrice.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 font-bold text-brand-700 dark:text-emerald-400 num-tabular">
                            {currency}{product.sellingPrice.toFixed(2)}
                          </td>
                          <td className="px-4 py-3">
                            {earliest ? getExpiryBadge(earliest.expiryDate) : '-'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Local Add Product Modal fallback */}
      <AddProductModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        currency={currency}
        onSave={onAddProduct}
      />

      {/* Camera Barcode Scanner */}
      <BarcodeScannerModal
        isOpen={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScanSuccess={(scannedCode) => {
          setSearchTerm(scannedCode);
          setShowBarcodeScanner(false);
          const found = products.find((p) => p.barcode === scannedCode);
          if (found) {
            setSelectedProduct(found);
          }
        }}
        title="Scan Barcode to Find Product"
      />

      {/* Product Detail Sheet */}
      <ProductDetailModal
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        product={selectedProduct}
        batches={selectedProduct ? getProductBatches(selectedProduct.id) : []}
        currency={currency}
        onAddBatch={onAddBatch}
        onUpdateProduct={onUpdateProduct}
        onDeleteProduct={onDeleteProduct}
      />
    </div>
  );
};
