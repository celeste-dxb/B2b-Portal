import React from 'react';
import { CheckCircle2, Info, AlertTriangle, AlertCircle, X } from 'lucide-react';

export type MuiAlertSeverity = 'success' | 'info' | 'warning' | 'error';
export type MuiAlertVariant = 'standard' | 'outlined';

interface MuiAlertProps {
  severity?: MuiAlertSeverity;
  variant?: MuiAlertVariant;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  onClose?: () => void;
  dense?: boolean;
  className?: string;
}

const SEVERITY_STYLES: Record<
  MuiAlertSeverity,
  {
    standard: string;
    outlined: string;
    iconClass: string;
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  success: {
    standard: 'bg-[#edf7ed] border-[#cce8cd] text-[#1e4620]',
    outlined: 'bg-white border-[#4caf50] text-[#1e4620]',
    iconClass: 'text-[#2e7d32]',
    Icon: CheckCircle2
  },
  info: {
    standard: 'bg-[#e8f0fe] border-[#c2d7fa] text-[#002b66]',
    outlined: 'bg-white border-[#00388f] text-[#002b66]',
    iconClass: 'text-[#00388f]',
    Icon: Info
  },
  warning: {
    standard: 'bg-[#fff8e6] border-[#fde2a4] text-[#5f3b07]',
    outlined: 'bg-white border-[#ed6c02] text-[#5f3b07]',
    iconClass: 'text-[#ed6c02]',
    Icon: AlertTriangle
  },
  error: {
    standard: 'bg-[#fdeded] border-[#f8c4c4] text-[#5f2120]',
    outlined: 'bg-white border-[#d32f2f] text-[#5f2120]',
    iconClass: 'text-[#d32f2f]',
    Icon: AlertCircle
  }
};

export const MuiAlert: React.FC<MuiAlertProps> = ({
  severity = 'info',
  variant = 'standard',
  title,
  children,
  action,
  onClose,
  dense = false,
  className = ''
}) => {
  const config = SEVERITY_STYLES[severity];
  const Icon = config.Icon;

  return (
    <div
      role="alert"
      className={`mui-alert flex items-start gap-2.5 rounded-[8px] border text-[13px] leading-snug transition-colors ${
        dense ? 'px-3 py-2' : 'px-3.5 py-2.5'
      } ${config[variant]} ${className}`}
    >
      <Icon className={`w-[18px] h-[18px] shrink-0 mt-0.5 ${config.iconClass}`} strokeWidth={2} />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold text-[13px] mb-0.5 leading-tight">{title}</p>}
        <div className="text-[12px] sm:text-[13px] leading-relaxed">{children}</div>
      </div>
      {(action || onClose) && (
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {action}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss alert"
              className="p-1 rounded-[6px] opacity-70 hover:opacity-100 hover:bg-black/5 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
