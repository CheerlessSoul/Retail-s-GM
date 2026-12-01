import React, { useState } from 'react';
import {
  X,
  Plus,
  Barcode,
  Camera,
  Upload,
  ScanLine,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { extractProductDetailsFromImage } from '../../services/ocrService';
import { BarcodeScannerModal } from '../common/BarcodeScannerModal';
import { OcrVerificationModal } from './OcrVerificationModal';
import type { OcrExtractedData } from '../../types';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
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

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  currency,
  onSave,
}) => {
  const [activeMode, setActiveMode] = useState<'manual' | 'ocr'>('manual');

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('Grocery');
  const [barcode, setBarcode] = useState('');
  const [unit, setUnit] = useState('pack');
  const [costPrice, setCostPrice] = useState<string>('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [minStockThreshold, setMinStockThreshold] = useState<number>(5);
  const [batchNumber, setBatchNumber] = useState('B-01');
  const [expiryDate, setExpiryDate] = useState('');
  const [mfgDate, setMfgDate] = useState('');
  const [quantity, setQuantity] = useState<number>(10);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);

  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [extractedOcrData, setExtractedOcrData] = useState<OcrExtractedData | null>(null);
  const [ocrImagePreview, setOcrImagePreview] = useState<string | null>(null);
  const [showOcrVerification, setShowOcrVerification] = useState(false);

  if (!isOpen) return null;

  const resetForm = () => {
    setName('');
    setBrand('');
    setBarcode('');
    setCostPrice('');
    setSellingPrice('');
    setExpiryDate('');
    setMfgDate('');
    setQuantity(10);
    setError(null);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Product name is required.');
      return;
    }
    if (!expiryDate) {
      setError('Expiry date is required to protect customers from expired goods.');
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
        costPrice: parseFloat(costPrice) || 0,
        sellingPrice: parseFloat(sellingPrice) || 0,
        minStockThreshold: Number(minStockThreshold) || 5,
        batchNumber: batchNumber.trim() || 'B-01',
        expiryDate,
        mfgDate: mfgDate || undefined,
        quantity: Number(quantity) || 1,
      });
      resetForm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessingOcr(true);
      setError(null);
      setOcrProgress(10);
      setOcrStatusText('Loading image...');

      const reader = new FileReader();
      reader.onerror = () => {
        setIsProcessingOcr(false);
        setError('Failed to read image file. Please try another image.');
      };
      reader.onload = async (event) => {
        const previewUrl = event.target?.result as string;
        setOcrImagePreview(previewUrl);

        try {
          const extracted = await extractProductDetailsFromImage(file, (p, status) => {
            setOcrProgress(p);
            setOcrStatusText(status);
          });
          setExtractedOcrData(extracted);
          setShowOcrVerification(true);
        } catch (ocrErr) {
          setError(
            ocrErr instanceof Error
              ? `OCR failed: ${ocrErr.message}`
              : 'Could not extract text from label. Enter details manually.'
          );
        } finally {
          setIsProcessingOcr(false);
        }
      };
      reader.readAsDataURL(file);
    } catch {
      setError('Failed to process image');
      setIsProcessingOcr(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[94dvh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 bg-brand-600 text-white rounded-xl flex items-center justify-center shrink-0">
                <Plus className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  Add Product &amp; Stock Batch
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                  Manual entry, barcode camera scan, or label photo OCR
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

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/30 shrink-0">
            <button
              type="button"
              onClick={() => setActiveMode('manual')}
              className={`min-h-[44px] py-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                activeMode === 'manual'
                  ? 'border-brand-600 text-brand-700 dark:text-emerald-400 bg-white dark:bg-[#131b24]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Manual &amp; Barcode</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('ocr')}
              className={`min-h-[44px] py-2.5 px-3 text-xs font-bold border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                activeMode === 'ocr'
                  ? 'border-brand-600 text-brand-700 dark:text-emerald-400 bg-white dark:bg-[#131b24]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ScanLine className="w-4 h-4 text-brand-600" aria-hidden="true" />
              <span>Scan Label Photo</span>
            </button>
          </div>

          {error && (
            <div className="mx-4 mt-3 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-center gap-2 text-xs text-red-700 dark:text-red-300 shrink-0">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {activeMode === 'ocr' ? (
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 pb-safe">
              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 text-center bg-slate-50/70 dark:bg-slate-900/30">
                <div className="w-12 h-12 mx-auto mb-3 bg-emerald-50 dark:bg-emerald-950/60 text-brand-700 dark:text-emerald-300 rounded-xl flex items-center justify-center">
                  <Camera className="w-6 h-6" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
                  Upload Product Package Photo
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                  Extracts product name, brand, expiry date, MRP, and batch number from package photos.
                </p>

                {isProcessingOcr ? (
                  <div className="max-w-xs mx-auto space-y-3">
                    <div className="flex items-center justify-center gap-2 text-brand-600 font-bold text-xs">
                      <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                      <span>{ocrStatusText || 'Reading label with OCR...'}</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-brand-600 h-2 transition-all duration-300 rounded-full"
                        style={{ width: `${ocrProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-md mx-auto">
                    <label className="cursor-pointer min-h-[44px] px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                      <Upload className="w-4 h-4" aria-hidden="true" />
                      <span>Upload Photo</span>
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                    <label className="cursor-pointer min-h-[44px] px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border border-slate-200 dark:border-slate-700">
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      <span>Take Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
                {/* Barcode quick trigger */}
                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Barcode className="w-5 h-5 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        Scan Barcode with Camera
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Auto-fill barcode from package
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBarcodeScanner(true)}
                    className="min-h-[38px] px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0"
                  >
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Scan</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Tata Salt 1kg, Paracetamol 650mg"
                    className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Brand / Manufacturer
                    </label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Tata, Amul, Cipla"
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
                      <option value="Medicines">Medicines / Pharmacy</option>
                      <option value="Snacks">Snacks &amp; Confectionery</option>
                      <option value="Beverages">Beverages</option>
                      <option value="Personal Care">Personal Care</option>
                      <option value="General Store">General Retail</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Barcode
                    </label>
                    <input
                      type="text"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder="890103..."
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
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
                      <option value="jar">jar</option>
                    </select>
                  </div>
                </div>

                <div className="p-3.5 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 rounded-2xl grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-brand-800 dark:text-emerald-300 mb-1">
                      Expiry Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={expiryDate}
                      onChange={(e) => setExpiryDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Batch Number
                    </label>
                    <input
                      type="text"
                      value={batchNumber}
                      onChange={(e) => setBatchNumber(e.target.value)}
                      placeholder="B-01"
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      MFG Date
                    </label>
                    <input
                      type="date"
                      value={mfgDate}
                      onChange={(e) => setMfgDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Cost ({currency})
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      required
                      value={costPrice}
                      onChange={(e) => setCostPrice(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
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
                      required
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={quantity}
                      onChange={(e) => setQuantity(parseInt(e.target.value, 10) || 1)}
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Min Alert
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

              {/* Sticky Footer */}
              <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 grid grid-cols-2 sm:flex sm:justify-end gap-2.5 shrink-0 pb-safe">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 disabled:opacity-50 rounded-xl shadow-sm"
                >
                  {isSubmitting ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <BarcodeScannerModal
        isOpen={showBarcodeScanner}
        onClose={() => setShowBarcodeScanner(false)}
        onScanSuccess={(code) => {
          setBarcode(code);
          setShowBarcodeScanner(false);
        }}
      />

      {showOcrVerification && extractedOcrData && (
        <OcrVerificationModal
          isOpen={showOcrVerification}
          onClose={() => {
            setShowOcrVerification(false);
            setExtractedOcrData(null);
            setOcrImagePreview(null);
          }}
          extractedData={extractedOcrData}
          imagePreviewUrl={ocrImagePreview}
          currency={currency}
          onSave={async (data) => {
            await onSave(data);
            setShowOcrVerification(false);
            setExtractedOcrData(null);
            setOcrImagePreview(null);
            onClose();
          }}
        />
      )}
    </>
  );
};
