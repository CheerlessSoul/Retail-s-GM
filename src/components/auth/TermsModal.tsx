import React from 'react';
import {
  X,
  Database,
  Lock,
  Server,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Download,
} from 'lucide-react';
import { CURRENT_TERMS_VERSION } from '../../services/cloudSyncService';
import { StoreDeskLogo } from '../common/StoreDeskLogo';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAccept?: () => void;
  readOnly?: boolean;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  onAccept,
  readOnly = false,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-900/70 backdrop-blur-xs modal-backdrop"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
        className="bg-white dark:bg-[#131b24] rounded-t-3xl sm:rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[92dvh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 p-1">
              <StoreDeskLogo size={32} />
            </div>
            <div className="min-w-0">
              <h2
                id="terms-modal-title"
                className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate"
              >
                Terms, Conditions &amp; Data Storage Disclosure
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Store desk • Policy Version {CURRENT_TERMS_VERSION}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Terms and Conditions"
            className="touch-target flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          {/* Highlighted Disclosure 1: Login Data Destination */}
          <section className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/80 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-xs sm:text-sm">
              <Lock className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>1. Where Your Login &amp; Account Data Goes</span>
            </div>
            <ul className="space-y-1.5 text-xs text-emerald-950/90 dark:text-emerald-100/90 list-disc pl-4">
              <li>
                <strong>Authentication Provider:</strong> Your sign-in and account registration are
                handled directly by <strong>Supabase Auth</strong> at{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900 text-[11px] font-mono break-all">
                  https://xxtakzthofhryoaykhga.supabase.co
                </code>{' '}
                over encrypted HTTPS/TLS connections.
              </li>
              <li>
                <strong>Credentials Protection:</strong> Your email address and password are sent
                exclusively to Supabase Authentication. Passwords are hashed securely on Supabase
                servers and are never stored in plain text or exposed in our inventory tables.
              </li>
              <li>
                <strong>Active Session Storage:</strong> A signed authentication token is stored in
                your browser&apos;s <code className="font-mono text-[11px]">localStorage</code> so
                you stay signed in until you click <strong>Sign Out</strong>.
              </li>
            </ul>
          </section>

          {/* Highlighted Disclosure 2: Store Database Storage */}
          <section className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-xs sm:text-sm">
              <Database className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>2. Where Your Store Inventory &amp; Sales Data Is Stored</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>
                <strong>Cloud PostgreSQL Database:</strong> Your shop profile (
                <code className="font-mono text-[11px]">store_settings</code>), products (
                <code className="font-mono text-[11px]">products</code>), batch &amp; expiry dates (
                <code className="font-mono text-[11px]">product_batches</code>), stock audit logs (
                <code className="font-mono text-[11px]">stock_history</code>), and sales bills (
                <code className="font-mono text-[11px]">sales</code>) are stored in our managed{' '}
                <strong>Supabase PostgreSQL</strong> database (hosted in{' '}
                <code className="font-mono text-[11px]">ap-south-1</code>).
              </li>
              <li>
                <strong>Account Isolation (Row-Level Security):</strong> Every cloud table enforces
                strict Postgres Row-Level Security (RLS) matched to your authenticated Supabase user
                ID (<code className="font-mono text-[11px]">auth.uid()</code>). Other shopkeepers or
                anonymous visitors cannot read or edit your store data.
              </li>
              <li>
                <strong>Offline Local Cache:</strong> For instant billing even when shop Wi-Fi is
                slow or drops, a local copy is cached in your browser&apos;s{' '}
                <code className="font-mono text-[11px]">IndexedDB</code> database and automatically
                cleared whenever you sign out.
              </li>
            </ul>
          </section>

          {/* Section 3: Account Security & Billing Responsibilities */}
          <section className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-xs sm:text-sm">
              <Server className="w-4 h-4 text-slate-600 dark:text-slate-400 shrink-0" aria-hidden="true" />
              <span>3. Storekeeper Responsibilities &amp; Acceptable Use</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>
                You must provide a valid email address you control and keep your account password
                confidential. You are responsible for all inventory, pricing, clearance discounts,
                and billing actions performed while signed into your account.
              </li>
              <li>
                You agree to use Store desk lawfully and ensure imported spreadsheets, barcode
                entries, and product batches belong to your authorized retail business.
              </li>
              <li>
                You will not attempt to probe, bypass authentication checks, scrape other tenants, or
                disrupt database availability.
              </li>
            </ul>
          </section>

          {/* Section 4: Expiry Tracking Disclaimer */}
          <section className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/60 space-y-1.5">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>4. Expiry Alerts &amp; Shelf Compliance Notice</span>
            </div>
            <p className="text-xs text-amber-950/85 dark:text-amber-100/85">
              FEFO (First-Expire-First-Out) expiry alerts, near-expiry days remaining, clearance
              discount pricing, and automatic checkout blocking depend on accurate batch dates
              entered by your team. Store desk is an operational assistant and does not replace
              physical label inspection or legal compliance obligations for groceries, dairy, or
              medicines.
            </p>
          </section>

          {/* Section 5: AI Features & Data Ownership */}
          <section className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-bold text-xs sm:text-sm">
              <Sparkles className="w-4 h-4 text-brand-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
              <span>5. Optional AI Tools &amp; Your Data Rights</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
              <li>
                <strong>Optional AI Copilot:</strong> When you ask the in-app Retail AI assistant a
                question or use smart sheet mapping, store metric summaries are sent via HTTPS to
                OpenRouter. Your login password is never included.
              </li>
              <li>
                <strong>Full Ownership &amp; Portability:</strong> You retain full ownership of your
                store records. Use Settings anytime to{' '}
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Download className="w-3 h-3" aria-hidden="true" /> Export JSON Backups
                </span>
                , export CSV reports, or clear store inventory data.
              </li>
            </ul>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="px-4 sm:px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/60 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 shrink-0 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-200 rounded-xl"
          >
            {readOnly ? 'Close' : 'Cancel'}
          </button>

          {!readOnly && onAccept && (
            <button
              type="button"
              onClick={() => {
                onAccept();
                onClose();
              }}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl flex items-center justify-center gap-1.5 shadow-sm"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>I Agree &amp; Accept Terms</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
