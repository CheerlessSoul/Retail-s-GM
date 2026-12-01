import React, { useState, useEffect } from 'react';
import {
  X,
  Search,
  Barcode,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Printer,
  ShoppingBag,
  Camera,
  AlertTriangle,
  FileSpreadsheet,
  ArrowRight,
  MessageCircle,
  Copy,
} from 'lucide-react';
import type { Product, ProductBatch, SaleTransaction } from '../../types';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { sound } from '../../services/soundService';
import { useLanguage } from '../../i18n/LanguageContext';

interface QuickSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  batches: ProductBatch[];
  currency: string;
  autoAttemptExpiredProductId?: string | null;
  initialBarcode?: string | null;
  onClearInitialBarcode?: () => void;
  onOpenImportSoldSheet?: () => void;
  onOpenScannerHub?: () => void;
  onProcessSale: (
    cart: { productId: string; quantity: number }[],
    paymentMethod: 'cash' | 'upi' | 'card' | 'credit',
    customerName?: string
  ) => Promise<SaleTransaction>;
}

export const QuickSaleModal: React.FC<QuickSaleModalProps> = ({
  isOpen,
  onClose,
  products,
  batches,
  currency,
  autoAttemptExpiredProductId,
  initialBarcode,
  onClearInitialBarcode,
  onOpenImportSoldSheet,
  onOpenScannerHub,
  onProcessSale,
}) => {
  const { strings } = useLanguage();
  const [mobilePane, setMobilePane] = useState<'items' | 'bill'>('items');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'credit'>('cash');
  const [customerName, setCustomerName] = useState('');

  const [showScanner, setShowScanner] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleTransaction | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tenderedAmount, setTenderedAmount] = useState<number | null>(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getProductStockStatus = (productId: string) => {
    const prodBatches = batches.filter(
      (b) => b.productId === productId && b.quantity > 0 && b.status !== 'disposed'
    );

    let saleableStock = 0;
    let expiredStock = 0;
    let urgentStock = 0;

    prodBatches.forEach((b) => {
      const parts = b.expiryDate.split(/[-/]/).map(Number);
      const exp =
        parts.length === 3 && parts[0] > 1900
          ? new Date(parts[0], parts[1] - 1, parts[2])
          : new Date(b.expiryDate);
      exp.setHours(0, 0, 0, 0);

      const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 0 || b.status === 'expired') {
        expiredStock += b.quantity;
      } else {
        saleableStock += b.quantity;
        if (diffDays <= 7) urgentStock += b.quantity;
      }
    });

    return {
      saleableStock,
      expiredStock,
      urgentStock,
      isCompletelyExpired: saleableStock === 0 && expiredStock > 0,
      hasUrgentBatch: urgentStock > 0,
    };
  };

  const addToCart = (product: Product) => {
    const status = getProductStockStatus(product.id);

    if (status.isCompletelyExpired) {
      sound.playAlertBuzz();
      setError(
        `SAFETY LOCK: All stock for "${product.name}" is EXPIRED and quarantined. Billing expired items is blocked.`
      );
      return;
    }

    if (status.saleableStock <= 0) {
      sound.playAlertBuzz();
      setError(`Cannot add "${product.name}": Out of stock.`);
      return;
    }

    setError(null);
    sound.playScannerBeep();

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= status.saleableStock) {
          setError(`Max available fresh stock for "${product.name}" is ${status.saleableStock}`);
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  useEffect(() => {
    if (isOpen && autoAttemptExpiredProductId) {
      const expiredProd = products.find((p) => p.id === autoAttemptExpiredProductId);
      if (expiredProd) addToCart(expiredProd);
    }
  }, [isOpen, autoAttemptExpiredProductId]);

  useEffect(() => {
    if (isOpen && initialBarcode) {
      const found = products.find(
        (p) => p.barcode && p.barcode.toLowerCase() === initialBarcode.toLowerCase()
      );
      if (found) {
        addToCart(found);
      } else {
        setError(`No product registered with barcode: ${initialBarcode}`);
      }
      if (onClearInitialBarcode) onClearInitialBarcode();
    }
  }, [isOpen, initialBarcode]);

  if (!isOpen) return null;

  const updateQuantity = (productId: string, delta: number) => {
    const status = getProductStockStatus(productId);
    setError(null);

    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > status.saleableStock) {
              setError(`Max fresh stock for "${item.product.name}" is ${status.saleableStock}`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean) as { product: Product; quantity: number }[];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const totalAmount = cart.reduce(
    (acc, item) => acc + item.product.sellingPrice * item.quantity,
    0
  );
  const totalCartItems = cart.reduce((a, b) => a + b.quantity, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      setIsSubmitting(true);
      setError(null);

      const items = cart.map((c) => ({
        productId: c.product.id,
        quantity: c.quantity,
      }));

      const transaction = await onProcessSale(items, paymentMethod, customerName);
      sound.playSuccessChime();
      setCompletedSale(transaction);
      setCart([]);
      setTenderedAmount(null);
      setMobilePane('items');
    } catch (err) {
      sound.playAlertBuzz();
      setError(err instanceof Error ? err.message : 'Sale transaction failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndNewSale = () => {
    setCompletedSale(null);
    setCart([]);
    setCustomerName('');
    setTenderedAmount(null);
    setError(null);
    setMobilePane('items');
  };

  const generateBillText = () => {
    if (!completedSale) return '';
    const lines = [
      `*RETAIL'S GM STORE RECEIPT*`,
      `Receipt No: #${completedSale.receiptNumber}`,
      `Date: ${new Date(completedSale.timestamp).toLocaleString()}`,
      completedSale.customerName ? `Customer: ${completedSale.customerName}` : '',
      `--------------------------------`,
      ...completedSale.items.map(
        (i) => `${i.productName} (${i.quantity} pcs) - ${currency}${i.totalPrice}`
      ),
      `--------------------------------`,
      `*TOTAL AMOUNT: ${currency}${completedSale.totalAmount}*`,
      `Payment: ${completedSale.paymentMethod.toUpperCase()}`,
      `Thank you for your visit!`,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(generateBillText());
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const handleCopyBill = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(generateBillText());
      alert('Receipt details copied to clipboard!');
    }
  };

  const q = searchTerm.toLowerCase();
  const searchResults = products
    .filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.barcode.includes(searchTerm)
    )
    .slice(0, 12);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop">
        <div className="bg-white dark:bg-[#131b24] w-full max-w-5xl h-dvh md:h-auto md:max-h-[92dvh] md:rounded-2xl shadow-2xl border-0 md:border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 shrink-0 pt-safe">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 bg-brand-600 text-white rounded-xl flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4.5 h-4.5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  {strings.pos.title}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                  {strings.pos.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenScannerHub && (
                <button
                  type="button"
                  onClick={onOpenScannerHub}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-brand-700 dark:text-emerald-300"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <Barcode className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Scanner Ready</span>
                </button>
              )}

              {onOpenImportSoldSheet && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenImportSoldSheet();
                  }}
                  aria-label="Drop Sold Sheet"
                  className="min-h-[38px] flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <FileSpreadsheet className="w-4 h-4 text-brand-600 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Drop Sold Sheet</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Billing Counter"
                className="touch-target flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mobile Segmented Switcher (Catalog <-> Current Bill) */}
          {!completedSale && (
            <div className="md:hidden grid grid-cols-2 gap-1.5 p-2.5 bg-slate-100/80 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setMobilePane('items')}
                className={`min-h-[40px] rounded-xl text-xs font-bold transition-all ${
                  mobilePane === 'items'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Items &amp; Scan ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('bill')}
                className={`min-h-[40px] rounded-xl text-xs font-bold transition-all num-tabular ${
                  mobilePane === 'bill'
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Bill ({totalCartItems}) • {currency}{totalAmount.toFixed(0)}
              </button>
            </div>
          )}

          {error && (
            <div className="mx-4 mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs font-semibold text-red-700 dark:text-red-300 shrink-0">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{error}</span>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="Dismiss error"
                className="p-1"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* MAIN POS CONTENT */}
          {completedSale ? (
            /* RECEIPT VIEW */
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center text-center space-y-4 pb-safe">
              <div className="w-11 h-11 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Payment Received • Bill Ready
                </h3>
                <p className="text-xs text-slate-500">
                  Stock deducted automatically via oldest batch (FEFO).
                </p>
              </div>

              <div
                id="printable-receipt"
                className="receipt-paper w-full max-w-[300px] p-4 font-mono text-xs text-left space-y-2.5"
              >
                <div className="text-center border-b border-dashed border-slate-400 pb-2">
                  <h4 className="font-extrabold text-slate-900 text-sm tracking-wider">
                    RETAIL'S GM STORE
                  </h4>
                  <p className="text-slate-600 text-[10px]">Retail Cash Memo</p>
                  <p className="text-slate-700 text-[10px] mt-1 font-semibold">
                    Bill #{completedSale.receiptNumber}
                  </p>
                  <p className="text-slate-500 text-[10px]">
                    {new Date(completedSale.timestamp).toLocaleDateString()}{' '}
                    {new Date(completedSale.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  {completedSale.customerName && (
                    <p className="text-slate-700 text-[10px] font-medium">
                      Customer: {completedSale.customerName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 divide-y divide-dashed divide-slate-300">
                  {completedSale.items.map((item, idx) => (
                    <div key={idx} className="pt-1.5 flex justify-between">
                      <div className="pr-2">
                        <span className="font-bold text-slate-900 block leading-tight">
                          {item.productName}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {item.quantity} x {currency}{item.unitPrice}{' '}
                          <span className="opacity-75">(Batch: {item.batchNumber})</span>
                        </span>
                      </div>
                      <span className="font-extrabold text-slate-900 shrink-0 num-tabular">
                        {currency}{item.totalPrice}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t-2 border-dashed border-slate-800 pt-2 space-y-1">
                  <div className="flex justify-between font-extrabold text-sm text-slate-900">
                    <span>GRAND TOTAL:</span>
                    <span className="num-tabular">{currency}{completedSale.totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-600">
                    <span>Payment Mode:</span>
                    <span className="font-bold uppercase tracking-wider">
                      {completedSale.paymentMethod === 'credit'
                        ? 'KHATA (CREDIT)'
                        : completedSale.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="border-t border-dashed border-slate-300 pt-2 flex items-center justify-between gap-2">
                  <div className="w-10 h-10 bg-slate-100 border border-slate-300 rounded flex items-center justify-center text-[8px] font-bold text-slate-500 text-center leading-none">
                    UPI
                    <br />
                    QR
                  </div>
                  <div className="text-[9px] text-slate-500 text-right leading-tight">
                    <span>Scan to verify digital receipt</span>
                    <br />
                    <span className="font-bold text-slate-800">Fresh Stock Guaranteed</span>
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-600 pt-1 border-t border-dashed border-slate-300">
                  Thank You! Visit Again.
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex flex-wrap items-center justify-center gap-2 pt-2 w-full max-w-md">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[42px] px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={handleShareWhatsApp}
                  className="min-h-[42px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyBill}
                  className="min-h-[42px] px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-4 h-4" aria-hidden="true" />
                  <span>Copy Text</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAndNewSale}
                  className="min-h-[42px] px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <span>Next Customer</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            /* SPLIT DESKTOP / TABBED MOBILE POS REGISTER */
            <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 md:gap-5 md:p-5 overflow-hidden">
              {/* LEFT PANE: Product Search & Shelf Grid */}
              <div
                className={`${
                  mobilePane === 'items' ? 'flex' : 'hidden md:flex'
                } md:col-span-7 flex-col min-h-0 flex-1 p-4 md:p-0 space-y-3`}
              >
                {/* Search + Camera Scan */}
                <div className="flex gap-2 shrink-0">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={strings.pos.searchPlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className="min-h-[44px] px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Scan</span>
                  </button>
                </div>

                {/* Fast Speed-Dial Pills */}
                {products.length > 0 && (
                  <div className="shrink-0">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                      {products.slice(0, 6).map((p) => {
                        const { isCompletelyExpired } = getProductStockStatus(p.id);
                        return (
                          <button
                            key={`staple-${p.id}`}
                            type="button"
                            onClick={() => addToCart(p)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 min-h-[36px] transition-colors ${
                              isCompletelyExpired
                                ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:border-red-800'
                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-brand-500'
                            }`}
                          >
                            + {p.name.split(' ')[0]} ({currency}{p.sellingPrice})
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Shelf Grid */}
                <div className="flex-1 overflow-y-auto min-h-0 pr-0.5 space-y-2">
                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 gap-2.5 pb-4">
                    {searchResults.map((p) => {
                      const { saleableStock, isCompletelyExpired, hasUrgentBatch } =
                        getProductStockStatus(p.id);
                      const inCartQty = cart.find((c) => c.product.id === p.id)?.quantity || 0;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addToCart(p)}
                          className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between min-h-[82px] relative ${
                            isCompletelyExpired
                              ? 'bg-red-50/70 dark:bg-red-950/30 border-red-300 cursor-not-allowed'
                              : inCartQty > 0
                              ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-brand-600 ring-1 ring-brand-600/40'
                              : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-brand-500 active:scale-[0.98]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 w-full">
                            <div className="min-w-0">
                              <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 line-clamp-1">
                                {p.name}
                              </h4>
                              <span className="text-[10px] text-slate-400 block truncate">
                                {p.brand || 'General'}
                              </span>
                            </div>
                            {inCartQty > 0 ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-600 text-white shrink-0 num-tabular">
                                {inCartQty}x
                              </span>
                            ) : isCompletelyExpired ? (
                              <span className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-bold shrink-0">
                                EXPIRED
                              </span>
                            ) : hasUrgentBatch ? (
                              <span className="px-1.5 py-0.5 rounded bg-orange-100 text-orange-800 text-[9px] font-bold shrink-0">
                                &le;7d
                              </span>
                            ) : null}
                          </div>

                          <div className="mt-2 flex items-center justify-between text-xs w-full">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 num-tabular">
                              Safe: {saleableStock} {p.unit}
                            </span>
                            <span className="font-extrabold text-sm text-brand-700 dark:text-emerald-400 num-tabular">
                              {currency}{p.sellingPrice}
                            </span>
                          </div>
                        </button>
                      );
                    })}

                    {products.length === 0 ? (
                      <div className="col-span-full text-center py-8 text-xs text-slate-400">
                        No products in store yet. Add products first to bill items.
                      </div>
                    ) : searchResults.length === 0 ? (
                      <div className="col-span-full text-center py-8 text-xs text-slate-400">
                        No products matching "{searchTerm}".
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Sticky Mobile Bottom Review Bar when Cart > 0 */}
                {cart.length > 0 && (
                  <div className="md:hidden pt-2 pb-safe shrink-0">
                    <button
                      type="button"
                      onClick={() => setMobilePane('bill')}
                      className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-between shadow-lg"
                    >
                      <span className="num-tabular">
                        {totalCartItems} item{totalCartItems > 1 ? 's' : ''} • {currency}
                        {totalAmount.toFixed(0)}
                      </span>
                      <span className="flex items-center gap-1 text-xs font-extrabold">
                        Review Bill <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* RIGHT PANE: Bill Tape & Payment */}
              <div
                className={`${
                  mobilePane === 'bill' ? 'flex' : 'hidden md:flex'
                } md:col-span-5 flex-col min-h-0 flex-1 bg-slate-50 dark:bg-slate-900/60 md:rounded-2xl md:border border-slate-200 dark:border-slate-800 p-4 overflow-hidden`}
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    {strings.pos.cartTitle} ({totalCartItems})
                  </h3>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-xs text-red-600 hover:text-red-800 font-bold"
                    >
                      Clear Bill
                    </button>
                  )}
                </div>

                {/* Scrollable Cart List */}
                <div className="flex-1 overflow-y-auto min-h-0 py-2.5 space-y-2">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-2.5 bg-white dark:bg-[#131b24] rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                          {item.product.name}
                        </h4>
                        <span className="text-[11px] text-slate-500 num-tabular">
                          {currency}{item.product.sellingPrice} each
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.product.name}`}
                          onClick={() => updateQuantity(item.product.id, -1)}
                          className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="text-xs font-extrabold w-6 text-center num-tabular">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.product.name}`}
                          onClick={() => updateQuantity(item.product.id, 1)}
                          className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-extrabold text-xs sm:text-sm text-brand-700 dark:text-emerald-400 w-14 text-right num-tabular shrink-0">
                        {currency}{(item.product.sellingPrice * item.quantity).toFixed(0)}
                      </span>

                      <button
                        type="button"
                        aria-label={`Remove ${item.product.name}`}
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}

                  {cart.length === 0 && (
                    <div className="text-center py-10 text-slate-400 text-xs">
                      {strings.pos.cartEmpty}
                    </div>
                  )}
                </div>

                {/* Payment Section */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 shrink-0 pb-safe">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={strings.pos.customerName}
                    className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  />

                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1.5">
                      {strings.pos.paymentMethod}
                    </span>
                    <div className="grid grid-cols-4 gap-1.5 text-xs font-bold">
                      {[
                        { id: 'cash', label: 'Cash' },
                        { id: 'upi', label: 'UPI' },
                        { id: 'card', label: 'Card' },
                        { id: 'credit', label: 'Khata' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPaymentMethod(p.id as typeof paymentMethod)}
                          className={`min-h-[38px] py-1.5 rounded-xl border transition-colors ${
                            paymentMethod === p.id
                              ? 'bg-slate-900 dark:bg-brand-600 text-white border-slate-900 dark:border-brand-600'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Cash Tendered Change Helper */}
                  {paymentMethod === 'cash' && totalAmount > 0 && (
                    <div className="flex items-center justify-between gap-2 text-[11px] bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <span className="text-slate-500 font-medium shrink-0">Cash given:</span>
                      <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
                        {[100, 200, 500].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setTenderedAmount(amt)}
                            className={`px-2 py-0.5 rounded-lg border font-bold num-tabular ${
                              tenderedAmount === amt
                                ? 'bg-emerald-50 border-brand-600 text-brand-700'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {currency}{amt}
                          </button>
                        ))}
                      </div>
                      {tenderedAmount !== null && tenderedAmount >= totalAmount && (
                        <span className="font-extrabold text-emerald-700 dark:text-emerald-400 shrink-0 num-tabular">
                          Change {currency}{(tenderedAmount - totalAmount).toFixed(0)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="p-3 bg-white dark:bg-[#131b24] rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-500">{strings.pos.totalAmount}</span>
                    <span className="text-xl font-extrabold text-brand-700 dark:text-emerald-400 num-tabular">
                      {currency}{totalAmount.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={cart.length === 0 || isSubmitting}
                    className="w-full min-h-[46px] py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl text-sm font-extrabold transition-all shadow-sm"
                  >
                    {isSubmitting
                      ? 'Recording Bill...'
                      : `Confirm & Charge ${currency}${totalAmount.toFixed(2)}`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <BarcodeScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onScanSuccess={(code) => {
          setShowScanner(false);
          const found = products.find((p) => p.barcode === code);
          if (found) {
            addToCart(found);
          } else {
            setError(`No product registered with barcode: ${code}`);
          }
        }}
        title="Scan Barcode to Add to Bill"
      />
    </>
  );
};
