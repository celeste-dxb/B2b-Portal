import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, AlertCircle, X } from 'lucide-react';
import { MuiAlertSeverity } from '../components/common/MuiAlert';

export interface NotifyOptions {
  message: string;
  title?: string;
  severity?: MuiAlertSeverity;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  severity?: 'info' | 'warning' | 'error';
}

interface SnackbarItem extends NotifyOptions {
  id: string;
  severity: MuiAlertSeverity;
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

interface NotificationContextType {
  notify: (input: string | NotifyOptions, severityOverride?: MuiAlertSeverity) => void;
  notifySuccess: (message: string, title?: string) => void;
  notifyInfo: (message: string, title?: string) => void;
  notifyWarning: (message: string, title?: string) => void;
  notifyError: (message: string, title?: string) => void;
  dismissSnackbar: (id: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snackbars, setSnackbars] = useState<SnackbarItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const timersRef = useRef<Record<string, number>>({});

  const dismissSnackbar = useCallback((id: string) => {
    if (timersRef.current[id]) {
      window.clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
    setSnackbars((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (input: string | NotifyOptions, severityOverride?: MuiAlertSeverity) => {
      const opts: NotifyOptions = typeof input === 'string' ? { message: input } : input;
      const severity: MuiAlertSeverity = severityOverride || opts.severity || 'success';
      const duration = opts.duration ?? 4000;
      const id = `sb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setSnackbars((prev) => {
        // Deduplicate rapid identical messages
        const filtered = prev.filter((p) => p.message !== opts.message);
        return [...filtered.slice(-2), { ...opts, id, severity }];
      });

      if (duration > 0) {
        timersRef.current[id] = window.setTimeout(() => {
          dismissSnackbar(id);
        }, duration);
      }
    },
    [dismissSnackbar]
  );

  const notifySuccess = useCallback(
    (message: string, title?: string) => notify({ message, title, severity: 'success' }),
    [notify]
  );

  const notifyInfo = useCallback(
    (message: string, title?: string) => notify({ message, title, severity: 'info' }),
    [notify]
  );

  const notifyWarning = useCallback(
    (message: string, title?: string) => notify({ message, title, severity: 'warning' }),
    [notify]
  );

  const notifyError = useCallback(
    (message: string, title?: string) => notify({ message, title, severity: 'error' }),
    [notify]
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPendingConfirm({ ...options, resolve });
    });
  }, []);

  const handleConfirmChoice = (choice: boolean) => {
    if (pendingConfirm) {
      pendingConfirm.resolve(choice);
      setPendingConfirm(null);
    }
  };

  useEffect(() => {
    if (!pendingConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleConfirmChoice(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingConfirm]);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const getSeverityIcon = (severity: MuiAlertSeverity) => {
    switch (severity) {
      case 'success':
        return <CheckCircle2 className="w-[18px] h-[18px] text-[#66bb6a] shrink-0" strokeWidth={2} />;
      case 'warning':
        return <AlertTriangle className="w-[18px] h-[18px] text-[#ffa726] shrink-0" strokeWidth={2} />;
      case 'error':
        return <AlertCircle className="w-[18px] h-[18px] text-[#f44336] shrink-0" strokeWidth={2} />;
      default:
        return <Info className="w-[18px] h-[18px] text-[#64b5f6] shrink-0" strokeWidth={2} />;
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notify,
        notifySuccess,
        notifyInfo,
        notifyWarning,
        notifyError,
        dismissSnackbar,
        confirm
      }}
    >
      {children}

      {/* Minimal Material UI Snackbar Stack */}
      {snackbars.length > 0 && (
        <div
          aria-live="polite"
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:right-auto sm:bottom-5 sm:left-5 sm:w-auto sm:max-w-[420px] z-[90] flex flex-col gap-2 pointer-events-none"
        >
          {snackbars.map((item) => (
            <div
              key={item.id}
              className="mui-snackbar pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-[8px] shadow-md text-[13px] font-normal leading-snug animate-fadeIn"
            >
              {getSeverityIcon(item.severity)}
              <div className="flex-1 min-w-0">
                {item.title && (
                  <div className="font-medium text-white text-[13px] leading-tight mb-0.5">
                    {item.title}
                  </div>
                )}
                <div className="text-white/95 break-words">{item.message}</div>
              </div>
              {item.actionLabel && item.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction?.();
                    dismissSnackbar(item.id);
                  }}
                  className="text-[12px] font-semibold uppercase tracking-wide text-[#90caf9] hover:text-white px-2 py-1 rounded-[4px] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  {item.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissSnackbar(item.id)}
                aria-label="Close notification"
                className="p-1 rounded-[4px] text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Minimal Material UI Confirmation Dialog */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-[100] bg-slate-900/45 flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => handleConfirmChoice(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mui-confirm-title"
            className="w-full max-w-[400px] bg-white border border-slate-200 rounded-[12px] m3-elevation-3 p-5 space-y-4 text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              {pendingConfirm.severity === 'error' ? (
                <AlertCircle className="w-5 h-5 text-[#d32f2f] shrink-0 mt-0.5" strokeWidth={2} />
              ) : pendingConfirm.severity === 'warning' ? (
                <AlertTriangle className="w-5 h-5 text-[#ed6c02] shrink-0 mt-0.5" strokeWidth={2} />
              ) : (
                <Info className="w-5 h-5 text-[#0047b3] shrink-0 mt-0.5" strokeWidth={2} />
              )}
              <div className="space-y-1.5 min-w-0">
                <h3 id="mui-confirm-title" className="text-base font-medium text-slate-900 leading-snug">
                  {pendingConfirm.title}
                </h3>
                <p className="text-[13px] text-slate-600 leading-relaxed">{pendingConfirm.message}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmChoice(false)}
                className="px-3.5 py-2 rounded-[8px] text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {pendingConfirm.cancelLabel || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmChoice(true)}
                className={`px-4 py-2 rounded-[8px] text-xs font-medium text-white transition-colors cursor-pointer ${
                  pendingConfirm.severity === 'error'
                    ? 'bg-[#d32f2f] hover:bg-[#b71c1c]'
                    : pendingConfirm.severity === 'warning'
                    ? 'bg-[#ed6c02] hover:bg-[#e65100]'
                    : 'bg-[#0047b3] hover:bg-[#003b99]'
                }`}
              >
                {pendingConfirm.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return ctx;
};
