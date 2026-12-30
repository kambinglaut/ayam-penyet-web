import React from 'react';
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((t) => {
        const toneStyles = {
          success: 'bg-[#242424] text-[#F8F0D9] border-[#D9A441]/50',
          error: 'bg-[#861319] text-white border-[#861319]',
          warning: 'bg-[#4E3411] text-[#F8F0D9] border-[#D9A441]',
          info: 'bg-white text-[#242424] border-[#242424]/15',
        }[t.tone];

        const Icon = {
          success: CheckCircle2,
          error: AlertCircle,
          warning: AlertTriangle,
          info: Info,
        }[t.tone];

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm ${toneStyles}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <p className="flex-1 leading-snug">{t.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="opacity-70 hover:opacity-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#242424]/10">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#242424]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-[#5C534A] max-w-2xl leading-relaxed">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}

export function StatMetric({
  label,
  value,
  note,
  highlight = false,
}: {
  label: string;
  value: string;
  note?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`p-5 rounded-lg border ${
        highlight
          ? 'bg-[#861319] text-[#F8F0D9] border-[#861319]'
          : 'bg-white text-[#242424] border-[#242424]/10'
      }`}
    >
      <p className={`text-xs font-medium ${highlight ? 'text-[#F8F0D9]/80' : 'text-[#5C534A]'}`}>
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
      {note && (
        <p className={`mt-1.5 text-xs ${highlight ? 'text-[#D9A441]' : 'text-[#5C534A]'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

export function StatusText({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  let colorClass = 'text-[#5C534A]';
  if (['COMPLETED', 'VERIFIED', 'CONFIRMED', 'APPROVED', 'AVAILABLE', 'DISPOSED'].includes(normalized)) {
    colorClass = 'text-[#1E6B3A]';
  } else if (['PENDING', 'PREPARING', 'READY', 'PENDING_VERIFICATION', 'PENDING_INSPECTION', 'AWAITING_APPROVAL', 'ESTIMATED', 'RESERVED'].includes(normalized)) {
    colorClass = 'text-[#9A6300]';
  } else if (['CANCELLED', 'REJECTED', 'FAILED', 'UNAVAILABLE', 'INCOMPLETE', 'EXPIRED'].includes(normalized)) {
    colorClass = 'text-[#861319]';
  } else if (['OCCUPIED', 'SEATED'].includes(normalized)) {
    colorClass = 'text-[#1D4E89]';
  }
  return (
    <span className={`text-xs font-semibold tracking-tight whitespace-nowrap ${colorClass}`}>
      {status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase())}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-12 px-6 text-center rounded-lg border border-dashed border-[#242424]/20 bg-white/60">
      <h3 className="text-base font-semibold text-[#242424]">{title}</h3>
      <p className="mt-1 text-sm text-[#5C534A] max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="bg-white rounded-xl border border-[#242424]/15 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#242424]/10">
          <h2 className="font-display text-xl font-semibold text-[#242424]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="p-1.5 rounded-md text-[#5C534A] hover:text-[#242424] hover:bg-[#F8F0D9]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function DemoBanner({ label }: { label?: string }) {
  const { isDemoMode } = useApp();
  if (!isDemoMode) return null;
  return (
    <div className="px-4 py-2 bg-[#F8F0D9] border-b border-[#D9A441]/50 text-xs text-[#242424] flex items-center justify-between gap-4">
      <span>
        {label ??
          'Demo Preview Data — Changes stay in this browser session until you sign in with Google to sync with Firestore.'}
      </span>
    </div>
  );
}
