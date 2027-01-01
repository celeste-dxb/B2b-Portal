import React, { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';

export type DateRangePreset = 'today' | '7d' | '30d' | 'custom';

export interface DateRangeSelection {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  label: string;
}

export const formatLocalIsoDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const shiftLocalIsoDays = (base: Date, deltaDays: number): string => {
  const shifted = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return formatLocalIsoDate(shifted);
};

export const formatHumanRange = (startDate: string, endDate: string): string => {
  if (!startDate || !endDate) return 'Select dates';
  const start = new Date(`${startDate}T12:00:00`);
  const end = new Date(`${endDate}T12:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} – ${endDate}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const startFormatted = start.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' })
  });
  const endFormatted = end.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  return startDate === endDate ? endFormatted : `${startFormatted} – ${endFormatted}`;
};

export const resolveDateRangePreset = (
  preset: Exclude<DateRangePreset, 'custom'>
): DateRangeSelection => {
  const now = new Date();
  const today = formatLocalIsoDate(now);
  if (preset === 'today') {
    return {
      preset: 'today',
      startDate: today,
      endDate: today,
      label: 'Today'
    };
  }
  if (preset === '7d') {
    return {
      preset: '7d',
      startDate: shiftLocalIsoDays(now, -6),
      endDate: today,
      label: 'Last 7 Days'
    };
  }
  return {
    preset: '30d',
    startDate: shiftLocalIsoDays(now, -29),
    endDate: today,
    label: 'Last 30 Days'
  };
};

interface DashboardDateRangePickerProps {
  value: DateRangeSelection;
  onChange: (next: DateRangeSelection) => void;
}

const PRESET_OPTIONS: Array<{ key: Exclude<DateRangePreset, 'custom'>; label: string }> = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' }
];

export const DashboardDateRangePicker: React.FC<DashboardDateRangePickerProps> = ({
  value,
  onChange
}) => {
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(value.startDate);
  const [draftEnd, setDraftEnd] = useState(value.endDate);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftStart(value.startDate);
    setDraftEnd(value.endDate);
  }, [value.startDate, value.endDate]);

  useEffect(() => {
    if (!isCustomOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsCustomOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCustomOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCustomOpen]);

  const handleSelectPreset = (preset: Exclude<DateRangePreset, 'custom'>) => {
    setIsCustomOpen(false);
    onChange(resolveDateRangePreset(preset));
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftStart || !draftEnd) return;
    const [startDate, endDate] =
      draftStart <= draftEnd ? [draftStart, draftEnd] : [draftEnd, draftStart];
    onChange({
      preset: 'custom',
      startDate,
      endDate,
      label: formatHumanRange(startDate, endDate)
    });
    setIsCustomOpen(false);
  };

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-2">
      {/* Segmented Material Preset Filter Tabs */}
      <div
        role="group"
        aria-label="Timeframe presets"
        className="inline-flex items-center p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] gap-1"
      >
        {PRESET_OPTIONS.map((opt) => {
          const isActive = value.preset === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => handleSelectPreset(opt.key)}
              aria-pressed={isActive}
              className={`px-3 py-1.5 text-xs rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white text-[#00388f] border border-slate-200 font-semibold'
                  : 'text-slate-600 hover:text-slate-900 font-medium border border-transparent'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Custom Date Range Popover Trigger */}
      <button
        type="button"
        onClick={() => setIsCustomOpen((prev) => !prev)}
        aria-expanded={isCustomOpen}
        aria-haspopup="dialog"
        className={`inline-flex items-center gap-2 px-3 py-2 text-xs rounded-[8px] border transition-colors cursor-pointer ${
          value.preset === 'custom' || isCustomOpen
            ? 'bg-[#e8f0fe] text-[#00388f] border-[#00388f]/40 font-semibold'
            : 'bg-white text-slate-700 border-slate-200 hover:bg-[#f4f5f8] font-medium'
        }`}
      >
        <Calendar className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
        <span className="font-mono tabular-nums">
          {formatHumanRange(value.startDate, value.endDate)}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
            isCustomOpen ? 'rotate-180' : ''
          }`}
          strokeWidth={1.75}
        />
      </button>

      {/* Custom Date Range Popover */}
      {isCustomOpen && (
        <div
          role="dialog"
          aria-label="Custom date range"
          className="absolute right-0 top-full mt-2 z-30 w-72 sm:w-80 bg-white border border-slate-200 rounded-[12px] p-4 space-y-3.5"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-xs font-semibold text-slate-900">Custom Date Range</span>
            <button
              type="button"
              onClick={() => handleSelectPreset('30d')}
              className="text-[11px] font-medium text-[#00388f] hover:underline cursor-pointer"
            >
              Reset (30d)
            </button>
          </div>

          <form onSubmit={handleApplyCustom} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={draftStart}
                  max={draftEnd || undefined}
                  onChange={(e) => setDraftStart(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  required
                  value={draftEnd}
                  min={draftStart || undefined}
                  onChange={(e) => setDraftEnd(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsCustomOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] cursor-pointer"
              >
                Apply Range
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
