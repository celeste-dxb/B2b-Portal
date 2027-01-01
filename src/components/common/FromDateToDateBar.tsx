import React from 'react';
import { Calendar, X } from 'lucide-react';

export const normalizeDateRange = (
  fromDate: string,
  toDate: string
): { from: string; to: string } => {
  if (fromDate && toDate && fromDate > toDate) {
    return { from: toDate, to: fromDate };
  }
  return { from: fromDate, to: toDate };
};

export const isIsoDateInRange = (
  dateStr: string | undefined | null,
  fromDate: string,
  toDate: string
): boolean => {
  if (!dateStr) return false;
  const iso = dateStr.slice(0, 10);
  if (!fromDate && !toDate) return true;
  const { from, to } = normalizeDateRange(fromDate, toDate);
  if (from && iso < from) return false;
  if (to && iso > to) return false;
  return true;
};

interface FromDateToDateBarProps {
  fromDate: string;
  toDate: string;
  onFromDateChange: (value: string) => void;
  onToDateChange: (value: string) => void;
  onClear?: () => void;
  fromLabel?: string;
  toLabel?: string;
  compact?: boolean;
  className?: string;
}

export const FromDateToDateBar: React.FC<FromDateToDateBarProps> = ({
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  onClear,
  fromLabel = 'From',
  toLabel = 'To',
  compact = false,
  className = ''
}) => {
  const hasValue = Boolean(fromDate || toDate);

  return (
    <div
      className={`flex flex-wrap items-center gap-2 w-full sm:w-auto ${
        compact ? '' : 'bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2'
      } ${className}`}
    >
      <Calendar className="w-3.5 h-3.5 text-[#00388f] shrink-0 hidden sm:block" strokeWidth={1.75} />

      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium flex-1 sm:flex-initial min-w-[130px]">
        <span className="shrink-0">{fromLabel}</span>
        <input
          type="date"
          value={fromDate}
          max={toDate || undefined}
          onChange={(e) => onFromDateChange(e.target.value)}
          aria-label={`${fromLabel} date`}
          className="w-full sm:w-auto min-w-0 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#00388f]"
        />
      </label>

      <span className="text-xs text-slate-400 hidden sm:inline" aria-hidden="true">
        →
      </span>

      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 font-medium flex-1 sm:flex-initial min-w-[130px]">
        <span className="shrink-0">{toLabel}</span>
        <input
          type="date"
          value={toDate}
          min={fromDate || undefined}
          onChange={(e) => onToDateChange(e.target.value)}
          aria-label={`${toLabel} date`}
          className="w-full sm:w-auto min-w-0 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-[#00388f]"
        />
      </label>

      {onClear && hasValue && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-[6px] transition-colors cursor-pointer shrink-0"
          title="Clear date filter"
        >
          <X className="w-3 h-3" strokeWidth={1.75} />
          <span>All</span>
        </button>
      )}
    </div>
  );
};
