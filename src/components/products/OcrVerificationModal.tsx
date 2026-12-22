import React, { useState } from 'react';
import { Check, X, FileText, AlertCircle, Calendar, Hash, Tag } from 'lucide-react';
import type { OcrExtractedData } from '../../types';

interface OcrVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  extractedData: OcrExtractedData;
  imagePreviewUrl: string | null;
  currency: string;
  onSave: (productData: {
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
}

export const OcrVerificationModal: React.FC<OcrVerificationModalProps> = ({
  isOpen,
  onClose,
  extractedData,
  imagePreviewUrl,
  currency,
  onSave,
}) => {
  const [name, setName] = useState(extractedData.productName || '');
  const [brand, setBrand] = useState(extractedData.brand || '');
  const [category, setCategory] = useState('Grocery');
  const [barcode, setBarcode] = useState('');
  const [unit, setUnit] = useState('pack');
  const [costPrice, setCostPrice] = useState<number>(
    extractedData.mrp ? Math.round(extractedData.mrp * 0.8) : 50
  );
  const [sellingPrice, setSellingPrice] = useState<number>(extractedData.mrp || 65);
  const [minStockThreshold, setMinStockThreshold] = useState<number>(5);
  const [batchNumber, setBatchNumber] = useState(extractedData.batchNumber || 'B-01');
  const [expiryDate, setExpiryDate] = useState(extractedData.expiryDate || '');
  const [mfgDate, setMfgDate] = useState(extractedData.mfgDate || '');
  const [quantity, setQuantity] = useState<number>(10);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please provide a product name.');
      return;
    }
    if (!expiryDate) {
      setError('Please verify or enter the product expiry date.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await onSave({
        name: name.trim(),
        brand: brand.trim(),
        category,
        barcode: barcode.trim(),
        unit,
        costPrice: Number(costPrice) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        minStockThreshold: Number(minStockThreshold) || 5,
        batchNumber: batchNumber.trim(),
        expiryDate,
        mfgDate: mfgDate || undefined,
        quantity: Number(quantity) || 1,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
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
        className="bg-white dark:bg-[#111A2E] rounded-t-3xl sm:rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[94dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 bg-[#2563EB] text-white rounded-xl flex items-center justify-center shrink-0">
              <FileText className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                Verify Scanned Label Details
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                Check extracted details before adding to inventory
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {error && (
          <div className="mx-4 mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="p-4 sm:p-5 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Image Preview */}
            <div className="md:col-span-5 space-y-3">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                  Label Preview
                </span>
                {imagePreviewUrl ? (
                  <div className="aspect-video md:aspect-square max-h-56 rounded-xl overflow-hidden bg-black flex items-center justify-center">
                    <img
                      src={imagePreviewUrl}
                      alt="Product Label"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-36 rounded-xl bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs text-slate-500">
                    No image preview
                  </div>
                )}
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex justify-between items-center mb-1.5">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    OCR Confidence
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-[#EFF6FF] dark:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#60A5FA]">
                    {Math.round(extractedData.confidence)}%
                  </span>
                </div>
                <div className="max-h-20 overflow-y-auto font-mono text-[11px] text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800 p-2 rounded-xl border border-slate-200 dark:border-slate-700 select-all">
                  {extractedData.rawText || 'No raw text extracted'}
                </div>
              </div>
            </div>

            {/* Form Fields */}
            <div className="md:col-span-7 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Product Name *
                </label>
                <div className="relative">
                  <Tag
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tata Salt 1kg"
                    className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="Grocery">Grocery</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Medicines">Medicines</option>
                    <option value="Snacks">Snacks</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="General Store">General Store</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#EFF6FF]/60 dark:bg-[#2563EB]/10 rounded-2xl border border-blue-200 dark:border-blue-900/60">
                <div>
                  <label className="block text-xs font-bold text-[#2563EB] dark:text-[#60A5FA] mb-1">
                    Expiry Date *
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]"
                      aria-hidden="true"
                    />
                    <input
                      type="date"
                      required
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    MFG Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={mfgDate}
                    onChange={(e) => setMfgDate(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Batch No
                  </label>
                  <div className="relative">
                    <Hash
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.value)}
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Barcode
                  </label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cost ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={costPrice}
                    onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-[44px] px-2.5 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Selling ({currency})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                    className="w-full min-h-[44px] px-2.5 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Qty
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                    className="w-full min-h-[44px] px-2.5 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  >
                    <option value="pack">pack</option>
                    <option value="pcs">pcs</option>
                    <option value="bottle">bottle</option>
                    <option value="strip">strip</option>
                    <option value="kg">kg</option>
                    <option value="pouch">pouch</option>
                    <option value="box">box</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Low Alert
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={minStockThreshold}
                    onChange={(e) => setMinStockThreshold(parseInt(e.target.value, 10) || 5)}
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 grid grid-cols-2 sm:flex sm:justify-end gap-2.5 shrink-0 pb-safe">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Saving...' : 'Confirm & Save'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
