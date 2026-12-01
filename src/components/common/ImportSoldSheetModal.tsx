import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  X,
  Download,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
  Trash2,
  Plus,
  Minus,
} from 'lucide-react';
import type { Product } from '../../types';
import { sound } from '../../services/soundService';

interface ImportSoldSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currency: string;
  onImportComplete: (
    salesToRecord: Array<{
      productId: string;
      quantity: number;
      sellingPrice?: number;
      paymentMethod?: 'cash' | 'upi' | 'card' | 'credit';
      customerName?: string;
      timestamp?: string;
    }>
  ) => Promise<void>;
}

interface ParsedSoldRow {
  id: string;
  rawName: string;
  rawBarcode: string;
  rawQuantity: number;
  rawPrice?: number;
  rawDate?: string;
  rawPayment?: 'cash' | 'upi' | 'card' | 'credit';
  rawCustomer?: string;
  matchedProduct?: Product;
  matchStatus: 'matched' | 'unmatched';
  stockWarning?: string;
  lineRevenue: number;
  lineProfit: number;
}

export const ImportSoldSheetModal: React.FC<ImportSoldSheetModalProps> = ({
  isOpen,
  onClose,
  products,
  currency,
  onImportComplete,
}) => {
  const [parsedRows, setParsedRows] = useState<ParsedSoldRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'ready' | 'warnings'>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const findField = (row: any, patterns: string[]): any => {
    const keys = Object.keys(row);
    for (const p of patterns) {
      const matchedKey = keys.find((k) =>
        k
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .includes(p.toLowerCase().replace(/[^a-z0-9]/g, ''))
      );
      if (matchedKey && row[matchedKey] !== '') {
        return row[matchedKey];
      }
    }
    return '';
  };

  const handleFileUpload = async (uploadedFile: File) => {
    setErrorMsg(null);
    setIsProcessing(true);

    try {
      const buffer = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!jsonData || jsonData.length === 0) {
        setErrorMsg('The selected spreadsheet has no data rows. Please check the file.');
        setIsProcessing(false);
        return;
      }

      const extracted: ParsedSoldRow[] = [];

      jsonData.forEach((row, idx) => {
        const rawName = String(
          findField(row, ['productname', 'itemname', 'name', 'item', 'product', 'description', 'saman'])
        ).trim();
        const rawBarcode = String(findField(row, ['barcode', 'code', 'upc', 'ean', 'sku'])).trim();

        if (!rawName && !rawBarcode) return;

        const lower = rawName.toLowerCase();
        if (
          lower.includes('master catalog') ||
          lower.includes('automated stock') ||
          lower.includes('margin analysis') ||
          lower.startsWith('total ') ||
          lower === 'total skus' ||
          lower === 'total' ||
          lower === 'grand total' ||
          lower === 'subtotal' ||
          lower.startsWith('note:')
        ) {
          return;
        }

        const rawQtyNum = Number(
          findField(row, ['quantity', 'qty', 'sold', 'units', 'count', 'bikamal', 'quantitysold'])
        );
        const rawQuantity = !isNaN(rawQtyNum) && rawQtyNum > 0 ? rawQtyNum : 1;

        const rawPriceNum = Number(
          findField(row, ['sellingprice', 'saleprice', 'mrp', 'price', 'rate', 'sp', 'bikrirate'])
        );
        const rawPrice = !isNaN(rawPriceNum) && rawPriceNum > 0 ? rawPriceNum : undefined;

        const rawCustomer = String(
          findField(row, ['customer', 'customername', 'phone', 'mobile', 'client', 'billno'])
        ).trim();

        const rawPayStr = String(
          findField(row, ['payment', 'mode', 'type', 'paymentmethod'])
        ).toLowerCase();
        let rawPayment: 'cash' | 'upi' | 'card' | 'credit' = 'cash';
        if (
          rawPayStr.includes('upi') ||
          rawPayStr.includes('gpay') ||
          rawPayStr.includes('phonepe') ||
          rawPayStr.includes('paytm') ||
          rawPayStr.includes('online')
        ) {
          rawPayment = 'upi';
        } else if (rawPayStr.includes('card') || rawPayStr.includes('debit')) {
          rawPayment = 'card';
        } else if (
          rawPayStr.includes('credit') ||
          rawPayStr.includes('udhar') ||
          rawPayStr.includes('khata')
        ) {
          rawPayment = 'credit';
        }

        let matched: Product | undefined;
        if (rawBarcode) {
          matched = products.find(
            (p) => p.barcode && p.barcode.toLowerCase() === rawBarcode.toLowerCase()
          );
        }
        if (!matched && rawName) {
          const cleanRaw = rawName.toLowerCase().replace(/[^a-z0-9]/g, '');
          matched = products.find((p) => {
            const cleanProd = p.name.toLowerCase().replace(/[^a-z0-9]/g, '');
            return cleanProd === cleanRaw || cleanProd.includes(cleanRaw) || cleanRaw.includes(cleanProd);
          });
        }

        let stockWarning: string | undefined;
        let lineRevenue = 0;
        let lineProfit = 0;

        if (matched) {
          const effectivePrice = rawPrice && rawPrice > 0 ? rawPrice : matched.sellingPrice;
          lineRevenue = rawQuantity * effectivePrice;
          lineProfit = (effectivePrice - matched.costPrice) * rawQuantity;

          if (matched.currentStock === 0) {
            stockWarning = '0 units in stock (deficit)';
          } else if (matched.currentStock < rawQuantity) {
            stockWarning = `Only ${matched.currentStock} in stock`;
          }
        }

        extracted.push({
          id: `sold_row_${idx}_${Date.now()}`,
          rawName: rawName || (matched ? matched.name : 'Unknown Product'),
          rawBarcode,
          rawQuantity,
          rawPrice,
          rawCustomer: rawCustomer || undefined,
          rawPayment,
          matchedProduct: matched,
          matchStatus: matched ? 'matched' : 'unmatched',
          stockWarning,
          lineRevenue,
          lineProfit,
        });
      });

      if (extracted.length === 0) {
        setErrorMsg(
          'Could not detect any sold items. Ensure columns are named "Product Name" (or "Barcode") and "Quantity".'
        );
      } else {
        setParsedRows(extracted);
      }
    } catch (err: any) {
      setErrorMsg(`Failed to parse file: ${err.message || 'Invalid Excel or CSV format'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleRows =
      products.length > 0
        ? products.slice(0, 5).map((p, i) => ({
            Barcode: p.barcode || `890100${i + 1}`,
            'Product Name': p.name,
            'Quantity Sold': 5 + i * 2,
            'Selling Price (Optional)': p.sellingPrice,
            'Payment Mode (Cash/UPI/Card/Credit)': i % 2 === 0 ? 'Cash' : 'UPI',
            'Customer Name (Optional)': i === 0 ? 'Ramesh Kumar' : 'Walk-in',
          }))
        : [
            {
              Barcode: '8901030384729',
              'Product Name': 'Parle-G Gold 1kg',
              'Quantity Sold': 10,
              'Selling Price (Optional)': 80,
              'Payment Mode (Cash/UPI/Card/Credit)': 'Cash',
              'Customer Name (Optional)': 'Walk-in Customer',
            },
            {
              Barcode: '8901499008855',
              'Product Name': 'Tata Salt 1kg',
              'Quantity Sold': 8,
              'Selling Price (Optional)': 28,
              'Payment Mode (Cash/UPI/Card/Credit)': 'UPI',
              'Customer Name (Optional)': 'Sita Devi',
            },
          ];

    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Daily Sales Record');
    XLSX.writeFile(wb, `retails-gm-sold-products-template-${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleRemoveRow = (id: string) => {
    setParsedRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleQuantityChange = (id: string, newQty: number) => {
    if (newQty <= 0) return;
    setParsedRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const matched = r.matchedProduct;
        const effectivePrice = r.rawPrice && r.rawPrice > 0 ? r.rawPrice : matched ? matched.sellingPrice : 0;
        const lineRevenue = newQty * effectivePrice;
        const lineProfit = matched ? (effectivePrice - matched.costPrice) * newQty : 0;
        let stockWarning = r.stockWarning;
        if (matched) {
          if (matched.currentStock === 0) {
            stockWarning = '0 units in stock';
          } else if (matched.currentStock < newQty) {
            stockWarning = `Only ${matched.currentStock} in stock`;
          } else {
            stockWarning = undefined;
          }
        }
        return {
          ...r,
          rawQuantity: newQty,
          lineRevenue,
          lineProfit,
          stockWarning,
        };
      })
    );
  };

  const totalRows = parsedRows.length;
  const matchedRows = parsedRows.filter((r) => r.matchStatus === 'matched');
  const totalUnitsSold = matchedRows.reduce((acc, r) => acc + r.rawQuantity, 0);
  const totalRevenue = matchedRows.reduce((acc, r) => acc + r.lineRevenue, 0);
  const totalProfit = matchedRows.reduce((acc, r) => acc + r.lineProfit, 0);
  const warningCount = parsedRows.filter((r) => r.matchStatus === 'unmatched' || r.stockWarning).length;

  const filteredDisplayRows = parsedRows.filter((r) => {
    if (filterMode === 'ready') return r.matchStatus === 'matched' && !r.stockWarning;
    if (filterMode === 'warnings') return r.matchStatus === 'unmatched' || Boolean(r.stockWarning);
    return true;
  });

  const handleConfirmRecord = async () => {
    if (matchedRows.length === 0) return;
    setIsSubmitting(true);
    try {
      const salesPayload = matchedRows.map((r) => ({
        productId: r.matchedProduct!.id,
        quantity: r.rawQuantity,
        sellingPrice: r.rawPrice && r.rawPrice > 0 ? r.rawPrice : r.matchedProduct!.sellingPrice,
        paymentMethod: r.rawPayment || 'cash',
        customerName: r.rawCustomer,
        timestamp: r.rawDate,
      }));

      await onImportComplete(salesPayload);
      sound.playSuccessChime();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#131b24] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-w-4xl w-full max-h-[94dvh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                Drop Sold Products Sheet
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                Record daily Excel/CSV sales, deduct stock, and calculate profits
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {parsedRows.length === 0 ? (
            <div className="space-y-4">
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileUpload(e.dataTransfer.files[0]);
                  }
                }}
                className="border-2 border-dashed border-emerald-300 dark:border-emerald-800 hover:border-brand-600 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-2xl p-6 sm:p-10 text-center cursor-pointer transition-all"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-brand-700 dark:text-emerald-300 mx-auto flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                  Tap or Drop Sold Items Excel / CSV
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Needs columns like Product Name (or Barcode) and Quantity Sold.
                </p>
                {isProcessing && (
                  <div className="mt-4 flex items-center justify-center gap-2 text-xs font-bold text-brand-600">
                    <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Matching products &amp; calculating totals...</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-5 h-5 text-brand-600 shrink-0" aria-hidden="true" />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Download Pre-Filled Sales Sheet
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Includes your active store products for fast offline entry.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 text-xs font-bold text-brand-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/70 rounded-xl flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sample (.xlsx)</span>
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Units Sold</span>
                  <div className="text-lg font-extrabold text-slate-900 dark:text-slate-100 num-tabular">
                    {totalUnitsSold}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Sales Revenue</span>
                  <div className="text-lg font-extrabold text-brand-700 dark:text-emerald-400 num-tabular">
                    {currency}{totalRevenue.toFixed(0)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Est. Profit</span>
                  <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 num-tabular">
                    +{currency}{totalProfit.toFixed(0)}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Match Status</span>
                  <div className="text-xs font-extrabold mt-1">
                    {warningCount === 0 ? (
                      <span className="text-emerald-600">100% Ready</span>
                    ) : (
                      <span className="text-amber-600">{warningCount} Notices</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Filter Chips */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs overflow-x-auto scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setFilterMode('all')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
                      filterMode === 'all'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    All ({totalRows})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterMode('ready')}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
                      filterMode === 'ready'
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Ready ({matchedRows.filter((r) => !r.stockWarning).length})
                  </button>
                  {warningCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilterMode('warnings')}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold whitespace-nowrap ${
                        filterMode === 'warnings'
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-amber-600'
                      }`}
                    >
                      Warnings ({warningCount})
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setParsedRows([])}
                  className="text-xs font-semibold text-brand-700 dark:text-emerald-400 underline"
                >
                  Change file
                </button>
              </div>

              {/* Mobile Sold Preview Cards (< md) */}
              <div className="md:hidden space-y-2.5 max-h-72 overflow-y-auto">
                {filteredDisplayRows.map((row) => (
                  <div
                    key={row.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                      row.matchStatus === 'unmatched'
                        ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900'
                        : 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-slate-100 truncate">
                          {row.matchedProduct ? row.matchedProduct.name : row.rawName}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {row.matchStatus === 'matched'
                            ? row.stockWarning || 'Matched in store'
                            : 'Not found in catalog'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        aria-label="Remove row"
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(row.id, row.rawQuantity - 1)}
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="font-extrabold w-7 text-center num-tabular">
                          {row.rawQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuantityChange(row.id, row.rawQuantity + 1)}
                          className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="text-right num-tabular">
                        <span className="font-extrabold text-brand-700 dark:text-emerald-400">
                          {currency}{row.lineRevenue.toFixed(0)}
                        </span>
                        <span className="text-[10px] text-emerald-600 block">
                          +{currency}{row.lineProfit.toFixed(0)} profit
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Sold Preview Table */}
              <div className="hidden md:block border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-bold sticky top-0 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5">Product Name</th>
                      <th className="px-3 py-2.5 text-center">Qty</th>
                      <th className="px-3 py-2.5 text-right">Price</th>
                      <th className="px-3 py-2.5 text-right">Revenue</th>
                      <th className="px-3 py-2.5 text-right">Profit</th>
                      <th className="px-3 py-2.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDisplayRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {row.matchStatus === 'matched' ? (
                            row.stockWarning ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                {row.stockWarning}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Matched
                              </span>
                            )
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800">
                              Not Found
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-slate-100">
                          {row.matchedProduct ? row.matchedProduct.name : row.rawName}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="1"
                            value={row.rawQuantity}
                            onChange={(e) => handleQuantityChange(row.id, Number(e.target.value))}
                            className="w-16 px-2 py-1 text-center font-bold text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right num-tabular">
                          {currency}{row.rawPrice || (row.matchedProduct ? row.matchedProduct.sellingPrice : 0)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-brand-700 num-tabular">
                          {currency}{row.lineRevenue.toFixed(0)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-emerald-600 num-tabular">
                          +{currency}{row.lineProfit.toFixed(0)}
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(row.id)}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 flex items-center justify-between gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 rounded-xl"
          >
            Cancel
          </button>

          {parsedRows.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmRecord}
              disabled={isSubmitting || matchedRows.length === 0}
              className="flex-1 sm:flex-none min-h-[44px] px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Record {matchedRows.length} Sales ({currency}{totalRevenue.toFixed(0)})
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
