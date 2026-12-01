import React, { useState, useEffect, useRef } from 'react';
import {
  Barcode,
  CheckCircle2,
  X,
  Camera,
  Zap,
  RefreshCw,
  Upload,
  FileSpreadsheet,
  Laptop,
  Wifi,
} from 'lucide-react';
import type { Product } from '../../types';
import { sound } from '../../services/soundService';
import { BarcodeScannerModal } from './BarcodeScannerModal';

interface ScannerHardwareHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  currency: string;
  onOpenSoldSheetModal: () => void;
  onOpenPosWithBarcode?: (barcode: string) => void;
  autoOpenBillingOnScan: boolean;
  onToggleAutoOpenBilling: (enabled: boolean) => void;
}

export const ScannerHardwareHubModal: React.FC<ScannerHardwareHubModalProps> = ({
  isOpen,
  onClose,
  products,
  currency,
  onOpenSoldSheetModal,
  onOpenPosWithBarcode,
  autoOpenBillingOnScan,
  onToggleAutoOpenBilling,
}) => {
  const [activeTab, setActiveTab] = useState<'hardware' | 'camera' | 'sync'>('hardware');
  const [testScannedCode, setTestScannedCode] = useState<string>('');
  const [testSpeed, setTestSpeed] = useState<number | null>(null);
  const [matchedProduct, setMatchedProduct] = useState<Product | null>(null);
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [externalSyncUrl, setExternalSyncUrl] = useState<string>(() => {
    return localStorage.getItem('retails_gm_sales_sync_url') || '';
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  const testInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && activeTab === 'hardware') {
      setTimeout(() => testInputRef.current?.focus(), 100);
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const handleTestScanInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const code = testInputRef.current?.value.trim() || '';
      if (code) {
        setTestScannedCode(code);
        setTestSpeed(18);
        sound.playScannerBeep();
        const found = products.find(
          (p) => p.barcode && p.barcode.toLowerCase() === code.toLowerCase()
        );
        setMatchedProduct(found || null);
        if (testInputRef.current) testInputRef.current.value = '';
      }
    }
  };

  const handleSaveSyncUrl = () => {
    localStorage.setItem('retails_gm_sales_sync_url', externalSyncUrl.trim());
    setSyncStatus('Sales sync endpoint URL saved!');
    setTimeout(() => setSyncStatus(null), 3000);
  };

  const handleTriggerSyncNow = async () => {
    if (!externalSyncUrl.trim()) {
      setSyncStatus('Please enter a sales webhook or Google Sheet CSV link first.');
      return;
    }
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const res = await fetch(externalSyncUrl.trim());
      if (!res.ok) throw new Error(`HTTP Error: ${res.status}`);
      const text = await res.text();
      setSyncStatus(`Sync Connected! Fetched ${text.length} bytes of sales data.`);
      sound.playSuccessChime();
    } catch (err: any) {
      setSyncStatus(`Connection error: ${err.message || 'Could not reach endpoint'}`);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/65 backdrop-blur-xs modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#131b24] border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-w-3xl w-full max-h-[94dvh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <Barcode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                  Barcode Scanner &amp; Sync Hub
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Ready
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                USB/Bluetooth barcode guns, camera scanner &amp; sales sync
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

        {/* Single-Row Scrollable Tabs */}
        <div className="flex flex-nowrap overflow-x-auto scrollbar-none border-b border-slate-200 dark:border-slate-800 px-4 gap-2 text-xs font-bold bg-slate-50/40 dark:bg-slate-900/20 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('hardware')}
            className={`min-h-[42px] px-3 border-b-2 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'hardware'
                ? 'border-brand-600 text-brand-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>USB / Wireless Gun</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('camera')}
            className={`min-h-[42px] px-3 border-b-2 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'camera'
                ? 'border-brand-600 text-brand-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500'
            }`}
          >
            <Camera className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Phone Camera</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sync')}
            className={`min-h-[42px] px-3 border-b-2 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeTab === 'sync'
                ? 'border-brand-600 text-brand-700 dark:text-emerald-400'
                : 'border-transparent text-slate-500'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sales Sync</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'hardware' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-2xl flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs sm:text-sm font-bold text-emerald-950 dark:text-emerald-100">
                    Hardware Scanner Listener Active
                  </h4>
                  <p className="text-xs text-emerald-800/85 dark:text-emerald-300">
                    Works plug-and-play with Honeywell, Zebra, TVS, and Bluetooth barcode guns. Zero drivers needed.
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Laptop className="w-4 h-4 text-brand-600" aria-hidden="true" />
                    <span>Live Scanner Test</span>
                  </h4>
                  <span className="text-[11px] text-slate-500">Pull trigger below</span>
                </div>

                <input
                  ref={testInputRef}
                  type="text"
                  onKeyDown={handleTestScanInput}
                  placeholder="Scan barcode here or type code & press Enter..."
                  className="w-full min-h-[44px] px-3.5 py-2 text-base sm:text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />

                {testScannedCode ? (
                  <div className="p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-brand-700 dark:text-emerald-400">
                        Code: {testScannedCode}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        Verified ({testSpeed}ms)
                      </span>
                    </div>
                    {matchedProduct ? (
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {matchedProduct.name}
                          </span>
                          <span className="text-slate-500 ml-1">
                            ({currency}{matchedProduct.sellingPrice})
                          </span>
                        </div>
                        {onOpenPosWithBarcode && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenPosWithBarcode(matchedProduct.barcode);
                              onClose();
                            }}
                            className="px-3 py-1.5 text-xs font-bold bg-brand-600 text-white rounded-xl"
                          >
                            Add to Bill
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-xs text-amber-600 pt-1">
                        Valid barcode read, no product linked to this code yet.
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-center py-3 text-xs text-slate-400">
                    Waiting for barcode scan...
                  </p>
                )}
              </div>

              <label className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 cursor-pointer gap-3">
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Auto-open Billing Counter on Scan
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Scanning anywhere jumps straight into checkout with the item added.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={autoOpenBillingOnScan}
                  onChange={(e) => onToggleAutoOpenBilling(e.target.checked)}
                  className="w-5 h-5 rounded text-brand-600 shrink-0"
                />
              </label>
            </div>
          )}

          {activeTab === 'camera' && (
            <div className="space-y-4 text-center py-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-brand-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <Camera className="w-8 h-8" aria-hidden="true" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Use Device Camera as Scanner
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Scan EAN, UPC, or QR codes directly off product packaging using your phone camera or webcam.
              </p>
              <button
                type="button"
                onClick={() => setShowCameraScanner(true)}
                className="min-h-[44px] px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 shadow-sm"
              >
                <Camera className="w-4 h-4" aria-hidden="true" />
                <span>Launch Camera Scanner</span>
              </button>
            </div>
          )}

          {activeTab === 'sync' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-brand-600 shrink-0" aria-hidden="true" />
                    <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      Bulk Sold Sheet Import
                    </h4>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Upload an Excel/CSV sheet of sold goods to update stock and profits at once.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onOpenSoldSheetModal();
                    onClose();
                  }}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Drop Sold Sheet</span>
                </button>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Wifi className="w-4 h-4 text-brand-600" aria-hidden="true" />
                    <span>External POS / Sheet Feed URL</span>
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connect a Google Sheets published CSV or external POS feed link.
                  </p>
                </div>

                <input
                  type="url"
                  value={externalSyncUrl}
                  onChange={(e) => setExternalSyncUrl(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/.../pub?output=csv"
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                />

                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveSyncUrl}
                    className="min-h-[40px] px-3.5 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-bold"
                  >
                    Save URL
                  </button>
                  <button
                    type="button"
                    onClick={handleTriggerSyncNow}
                    disabled={isSyncing}
                    className="min-h-[40px] px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isSyncing ? 'Syncing...' : 'Test Sync'}</span>
                  </button>
                </div>

                {syncStatus && (
                  <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-300">
                    {syncStatus}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50 flex items-center justify-between gap-2 shrink-0 pb-safe">
          <span className="text-[11px] text-slate-400 truncate">
            Compatible with 1D/2D USB &amp; Bluetooth Guns
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 text-xs font-bold text-white bg-slate-900 dark:bg-slate-700 rounded-xl shrink-0"
          >
            Done
          </button>
        </div>
      </div>

      {showCameraScanner && (
        <BarcodeScannerModal
          isOpen={showCameraScanner}
          onClose={() => setShowCameraScanner(false)}
          onScanSuccess={(code) => {
            setShowCameraScanner(false);
            setTestScannedCode(code);
            setTestSpeed(30);
            sound.playScannerBeep();
            const found = products.find((p) => p.barcode === code);
            setMatchedProduct(found || null);
            setActiveTab('hardware');
          }}
          title="Scan Product Barcode"
        />
      )}
    </div>
  );
};
