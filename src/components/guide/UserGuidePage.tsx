import React, { useState } from 'react';
import {
  BookOpen,
  ArrowLeft,
  Package,
  Hourglass,
  Boxes,
  ShoppingBag,
  Barcode,
  FileSpreadsheet,
  Sparkles,
  Zap,
  ExternalLink,
  Keyboard,
  HelpCircle,
  Lightbulb,
  Search,
} from 'lucide-react';

interface UserGuidePageProps {
  onBack: () => void;
  onOpenPos: () => void;
  onOpenScannerHub: () => void;
  onOpenImportSoldSheet: () => void;
  onOpenAddProduct?: () => void;
  onOpenImportCatalogSheet?: () => void;
  currency: string;
}

export const UserGuidePage: React.FC<UserGuidePageProps> = ({
  onBack,
  onOpenPos,
  onOpenScannerHub,
  onOpenImportSoldSheet,
  onOpenAddProduct,
  onOpenImportCatalogSheet,
}) => {
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'quickstart' | 'products' | 'expiry' | 'stock' | 'pos' | 'sold' | 'scanner' | 'ai'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  const guideSections = [
    {
      id: 'quickstart',
      category: 'quickstart',
      title: 'Quick 3-Step Store Setup',
      badge: 'Getting Started',
      badgeColor:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: Zap,
      summary: "Get your shop running with Retail's GM in under 5 minutes.",
      steps: [
        {
          num: '1',
          heading: 'Add your Store Products',
          detail:
            'Add products manually, scan barcodes with your phone camera, or drop your Excel/CSV supplier catalog.',
          actionText: 'Add Product',
          onAction: onOpenAddProduct,
        },
        {
          num: '2',
          heading: 'Start Counter Billing',
          detail:
            'Tap "Bill" in the bottom dock (or press Space/F2 on desktop). Older batches are selected automatically via FEFO.',
          actionText: 'Open Billing',
          onAction: onOpenPos,
        },
        {
          num: '3',
          heading: 'Monitor Expiry & Daily Profit',
          detail:
            'Review expiring batches before loss and view live net profit in Sales & Profit.',
        },
      ],
      tip: 'New to the app? Load the 1-Click Demo Store from the menu or empty state to explore with realistic kirana data.',
    },
    {
      id: 'products',
      category: 'products',
      title: '1. Product Catalog & Adding Items',
      badge: 'Inventory',
      badgeColor: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
      icon: Package,
      summary: 'Manage SKU names, brands, barcodes, cost prices, and selling prices.',
      steps: [
        {
          num: 'A',
          heading: 'Manual Product Entry',
          detail:
            'Tap "+ Add Product" in Products. Enter item name, purchase cost price, selling price, and initial batch expiry date.',
        },
        {
          num: 'B',
          heading: 'Package Label Photo OCR',
          detail:
            'Switch to "Scan Label Photo" inside Add Product to snap packaging text and auto-fill name, MRP, and expiry.',
        },
        {
          num: 'C',
          heading: 'Bulk Catalog Import (Excel / CSV)',
          detail:
            'Have a distributor price sheet? Tap "Import Sheet" to preview and add dozens of items in one step.',
          actionText: 'Import Catalog Sheet',
          onAction: onOpenImportCatalogSheet,
        },
      ],
      tip: 'Entering accurate wholesale Cost Prices ensures every bill computes your real pocket profit automatically.',
    },
    {
      id: 'expiry',
      category: 'expiry',
      title: '2. Smart Expiry Protection (FEFO)',
      badge: 'Safety',
      badgeColor:
        'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
      icon: Hourglass,
      summary: 'Prevent selling expired goods and recover money on near-expiry stock.',
      steps: [
        {
          num: '1',
          heading: 'FEFO Automatic Batch Deduction',
          detail:
            'When billing customers, the system picks the earliest-expiring fresh batch first automatically.',
        },
        {
          num: '2',
          heading: 'Strict Counter Quarantine',
          detail:
            'Expired batches are blocked at checkout with an alert sound so customers never accidentally buy spoiled stock.',
        },
        {
          num: '3',
          heading: 'Clearance Discounts',
          detail:
            'Apply 15% to 50% clearance markdowns on items within 7–30 days of expiry directly from the Expiry tab.',
        },
        {
          num: '4',
          heading: 'Vendor Return & Write-Off',
          detail:
            'Mark already-expired stock as Disposed or Returned to distributor to keep shelf counts accurate.',
        },
      ],
      tip: 'Discounting near-expiry batches 7 days early recovers most of your wholesale investment.',
    },
    {
      id: 'stock',
      category: 'stock',
      title: '3. Stock Levels & Wholesaler Orders',
      badge: 'Inventory',
      badgeColor:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: Boxes,
      summary: 'Spot low stock quickly and send purchase lists directly to suppliers.',
      steps: [
        {
          num: '1',
          heading: 'Real-Time Stock Counters',
          detail:
            'Every sale, restock batch, or sold sheet import updates remaining unit counts immediately.',
        },
        {
          num: '2',
          heading: 'WhatsApp Supplier Reorder List',
          detail:
            'When items run low, tap "WhatsApp Order List" inside Stock to message your supplier a clean reorder summary.',
        },
        {
          num: '3',
          heading: 'Audit Trail History',
          detail:
            'Check Stock Movement Log for every restock, customer sale, damaged item, and count adjustment.',
        },
      ],
      tip: 'Set low-stock alert thresholds around 3–5 days of average sales for fast-moving items like milk or bread.',
    },
    {
      id: 'pos',
      category: 'pos',
      title: '4. Fast Billing Counter & Receipts',
      badge: 'Checkout',
      badgeColor:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: ShoppingBag,
      summary: 'Serve customers rapidly on mobile or desktop counters with thermal receipts.',
      steps: [
        {
          num: '1',
          heading: '1-Tap Item Selection & Camera Scan',
          detail:
            'Tap products or speed-dial chips to add items, then tap "Review Bill" at the bottom of your phone screen.',
          actionText: 'Open Billing',
          onAction: onOpenPos,
        },
        {
          num: '2',
          heading: 'Payment Modes & Cash Change',
          detail:
            'Accept Cash, UPI/QR, Card, or Credit (Khata). Quick cash buttons calculate change due immediately.',
        },
        {
          num: '3',
          heading: 'Print or WhatsApp Receipt',
          detail:
            'Share crisp digital cash memos on WhatsApp or print directly to 58mm/80mm thermal POS printers.',
        },
      ],
      tip: 'Press Space or F2 anywhere on desktop to open the billing counter without touching the mouse.',
    },
    {
      id: 'sold',
      category: 'sold',
      title: '5. Bulk Sold Sheet Import',
      badge: 'Bulk Sales',
      badgeColor:
        'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300',
      icon: FileSpreadsheet,
      summary: 'Record offline notebook or Excel sales lists in bulk at day-end.',
      steps: [
        {
          num: '1',
          heading: 'Download Pre-Filled Sales Sheet',
          detail:
            'Open Drop Sold Sheet and download the Excel template pre-populated with your catalog items.',
          actionText: 'Drop Sold Sheet',
          onAction: onOpenImportSoldSheet,
        },
        {
          num: '2',
          heading: 'Upload & Auto-Match',
          detail:
            'Upload your .xlsx or .csv file. Quantities deduct automatically via FEFO and revenue adds to analytics.',
        },
      ],
      tip: 'Only Product Name (or Barcode) and Quantity Sold columns are required in your sheet.',
    },
    {
      id: 'scanner',
      category: 'scanner',
      title: '6. Hardware & Camera Scanners',
      badge: 'Hardware',
      badgeColor:
        'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      icon: Barcode,
      summary: 'Plug-and-play USB/Bluetooth laser guns plus built-in mobile camera scanning.',
      steps: [
        {
          num: '1',
          heading: 'USB / Bluetooth Scanner Guns',
          detail:
            'Connect any standard HID barcode gun. Triggering a scan anywhere can auto-open checkout with the product ready.',
          actionText: 'Open Scanner Hub',
          onAction: onOpenScannerHub,
        },
        {
          num: '2',
          heading: 'External Sales Webhook / CSV URL',
          detail:
            'Link an external Google Sheets CSV link inside the Sales Sync tab in the Scanner Hub.',
        },
      ],
      tip: 'Look for the pulsing green dot next to the Scanner icon in the top bar to confirm background listening is active.',
    },
    {
      id: 'ai',
      category: 'ai',
      title: '7. Retail AI Copilot & Advisor',
      badge: 'Assistant',
      badgeColor:
        'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      icon: Sparkles,
      summary: 'Ask live questions about your store sales, stock, and expiries.',
      steps: [
        {
          num: '1',
          heading: 'Floating Copilot Icon',
          detail:
            'Tap the small dark/green assistant button at the bottom-right corner to chat in your language.',
        },
        {
          num: '2',
          heading: 'Store Insights in Analytics',
          detail:
            'Visit Sales & Profit for 3 automated business tips covering margins, expiries, and low stock.',
        },
      ],
      tip: 'Includes a smart local analytics fallback so answers work even if your internet drops.',
    },
  ];

  const filteredSections = guideSections.filter((section) => {
    if (activeCategory !== 'all' && section.category !== activeCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        section.title.toLowerCase().includes(q) ||
        section.summary.toLowerCase().includes(q) ||
        section.steps.some(
          (s) => s.heading.toLowerCase().includes(q) || s.detail.toLowerCase().includes(q)
        )
      );
    }
    return true;
  });

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
      {/* Header Card */}
      <div className="app-card p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 flex items-center gap-1.5 text-xs font-bold shrink-0"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <h1 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100">
                  Retail's GM Store Guide
                </h1>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Step-by-step instructions for every store tool and workflow.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPos}
              className="min-h-[40px] px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Open Billing</span>
            </button>
            <button
              type="button"
              onClick={onOpenScannerHub}
              className="min-h-[40px] px-3.5 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Barcode className="w-3.5 h-3.5 text-brand-600" aria-hidden="true" />
              <span>Scanner Hub</span>
            </button>
          </div>
        </div>

        {/* Search & Scrollable Topic Pills */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search billing, scanner, expiry, or sheets..."
              className="w-full min-h-[44px] pl-10 pr-3 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60"
            />
          </div>

          <div className="flex items-center flex-nowrap gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
            {[
              { id: 'all', label: 'All Topics' },
              { id: 'quickstart', label: 'Quick Start' },
              { id: 'products', label: 'Products' },
              { id: 'expiry', label: 'Expiry' },
              { id: 'stock', label: 'Stock' },
              { id: 'pos', label: 'Billing' },
              { id: 'sold', label: 'Sold Sheet' },
              { id: 'scanner', label: 'Scanner' },
              { id: 'ai', label: 'AI Copilot' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id as any)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id
                    ? 'bg-slate-900 text-white dark:bg-emerald-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {filteredSections.map((section) => {
          const IconComp = section.icon;
          return (
            <div key={section.id} className="app-card p-4 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-brand-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <IconComp className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                      {section.title}
                    </h2>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${section.badgeColor}`}
                    >
                      {section.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {section.summary}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {section.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-lg bg-brand-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {step.num}
                        </span>
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {step.heading}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-8">
                        {step.detail}
                      </p>
                    </div>

                    {step.actionText && step.onAction && (
                      <div className="pl-8">
                        <button
                          type="button"
                          onClick={step.onAction}
                          className="min-h-[36px] px-3 py-1.5 bg-white dark:bg-slate-800 text-brand-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <span>{step.actionText}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {section.tip && (
                <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <strong>Tip: </strong>
                    <span>{section.tip}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {filteredSections.length === 0 && (
          <div className="app-card p-8 text-center space-y-3">
            <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No matching guide topics
            </h3>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
            >
              Show All Topics
            </button>
          </div>
        )}
      </div>

      {/* Keyboard Shortcuts Reference */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 space-y-3 shadow-sm">
        <div className="flex items-center gap-2">
          <Keyboard className="w-5 h-5 text-emerald-400" aria-hidden="true" />
          <h3 className="text-sm sm:text-base font-bold">Desktop Counter Keyboard Shortcuts</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 bg-slate-800 rounded-xl border border-slate-700 flex items-center justify-between gap-2">
            <span className="text-slate-300">Open Billing Register</span>
            <kbd className="px-2 py-1 bg-slate-700 text-emerald-300 font-mono font-bold rounded shrink-0">
              Space / F2
            </kbd>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl border border-slate-700 flex items-center justify-between gap-2">
            <span className="text-slate-300">Close Popup</span>
            <kbd className="px-2 py-1 bg-slate-700 text-emerald-300 font-mono font-bold rounded shrink-0">
              Esc
            </kbd>
          </div>
          <div className="p-3 bg-slate-800 rounded-xl border border-slate-700 flex items-center justify-between gap-2">
            <span className="text-slate-300">Barcode Gun Scan</span>
            <kbd className="px-2 py-1 bg-slate-700 text-emerald-300 font-mono font-bold rounded shrink-0">
              Pull Trigger
            </kbd>
          </div>
        </div>
      </div>
    </div>
  );
};
