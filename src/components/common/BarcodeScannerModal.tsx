import React, { useEffect, useRef, useState, useId } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, RefreshCw, Barcode } from 'lucide-react';
import { sound } from '../../services/soundService';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanSuccess: (barcode: string) => void;
  title?: string;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScanSuccess,
  title = 'Scan Product Barcode',
}) => {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const isStartingRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);

  const reactId = useId().replace(/:/g, '');
  const containerId = `qr-reader-${reactId}`;

  const stopScanner = async () => {
    if (isStartingRef.current) {
      await new Promise((r) => setTimeout(r, 200));
    }

    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    if (isMountedRef.current) {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;

    if (!isOpen) {
      stopScanner();
      return;
    }

    setCameraError(null);

    const initScanner = async () => {
      await new Promise((r) => setTimeout(r, 250));
      if (!isMountedRef.current) return;

      const container = document.getElementById(containerId);
      if (!container) return;

      try {
        isStartingRef.current = true;
        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          {
            fps: 12,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.333,
          },
          (decodedText) => {
            sound.playScannerBeep();
            stopScanner();
            onScanSuccess(decodedText);
          },
          () => {
            // Frame scan miss ignored
          }
        );

        isStartingRef.current = false;
        if (isMountedRef.current) {
          setIsScanning(true);
        } else {
          stopScanner();
        }
      } catch (err) {
        isStartingRef.current = false;
        if (isMountedRef.current) {
          setCameraError(
            err instanceof Error
              ? err.message
              : 'Camera unavailable. Allow camera permissions or type barcode manually.'
          );
          setIsScanning(false);
        }
      }
    };

    initScanner();

    return () => {
      isMountedRef.current = false;
      stopScanner();
    };
  }, [isOpen, containerId]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    sound.playScannerBeep();
    stopScanner();
    onScanSuccess(manualCode.trim());
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/70 backdrop-blur-xs modal-backdrop"
      onClick={() => {
        stopScanner();
        onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#111A2E] rounded-t-3xl sm:rounded-2xl w-full max-w-md shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 max-h-[92dvh] flex flex-col"
      >
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/50">
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-5 h-5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" aria-hidden="true" />
            <h3 className="font-display font-bold text-slate-900 dark:text-slate-100 text-sm sm:text-base truncate">
              {title}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close scanner"
            onClick={() => {
              stopScanner();
              onClose();
            }}
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4 pb-safe">
          <div className="relative w-full aspect-[4/3] bg-black rounded-2xl overflow-hidden flex items-center justify-center">
            <div id={containerId} className="w-full h-full" />

            {!isScanning && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-slate-900/80">
                <RefreshCw className="w-8 h-8 animate-spin text-[#60A5FA] mb-2" aria-hidden="true" />
                <p className="text-xs text-slate-300">Starting camera...</p>
              </div>
            )}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white bg-slate-900/95">
                <Barcode className="w-10 h-10 text-amber-400 mb-2" aria-hidden="true" />
                <p className="text-sm font-bold text-amber-200">Camera Unavailable</p>
                <p className="text-xs text-slate-400 mt-1 max-w-xs">{cameraError}</p>
              </div>
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Barcode
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Or enter barcode manually..."
                className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              disabled={!manualCode.trim()}
              className="min-h-[44px] px-4 py-2 bg-[#2563EB] hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shrink-0"
            >
              Use Code
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Quick Test Barcodes
            </span>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {[
                { name: 'Tata Salt', code: '8901058852272' },
                { name: 'Maggi', code: '8901058863414' },
                { name: 'Atta 5kg', code: '8901030383701' },
                { name: 'Amul Milk', code: '8901262010052' },
              ].map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    sound.playScannerBeep();
                    stopScanner();
                    onScanSuccess(item.code);
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-[#EFF6FF] hover:text-[#2563EB] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors"
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
