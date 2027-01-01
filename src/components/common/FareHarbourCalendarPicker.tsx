import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  Sparkles,
  Check
} from 'lucide-react';

interface FareHarbourCalendarPickerProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  bookingCountsByDate?: Record<string, number>;
  className?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAYS_OF_WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const FareHarbourCalendarPicker: React.FC<FareHarbourCalendarPickerProps> = ({
  selectedDate,
  onSelectDate,
  bookingCountsByDate = {},
  className = ''
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Parse initial view month & year from selectedDate
  const parsedInitial = useMemo(() => {
    const parts = (selectedDate || '').split('-');
    if (parts.length === 3) {
      return {
        year: parseInt(parts[0], 10),
        month: parseInt(parts[1], 10) - 1 // 0-indexed
      };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }, [selectedDate]);

  const [viewYear, setViewYear] = useState<number>(parsedInitial.year);
  const [viewMonth, setViewMonth] = useState<number>(parsedInitial.month);

  // Sync view when selectedDate changes from outside
  useEffect(() => {
    const parts = (selectedDate || '').split('-');
    if (parts.length === 3) {
      setViewYear(parseInt(parts[0], 10));
      setViewMonth(parseInt(parts[1], 10) - 1);
    }
  }, [selectedDate]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Helper for shifting months
  const shiftMonth = (step: number) => {
    let nextMonth = viewMonth + step;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  // Generate Year Options: 2024 to 2030
  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = 2024; y <= 2030; y++) {
      years.push(y);
    }
    return years;
  }, []);

  // Today string
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Formatted trigger label
  const formattedTriggerLabel = useMemo(() => {
    try {
      const [y, m, d] = (selectedDate || todayStr).split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return dateObj.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate, todayStr]);

  const isTodaySelected = selectedDate === todayStr;

  // Compute Days for the active viewMonth and viewYear
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      bookingCount: number;
    }> = [];

    // 1. Previous Month Spillover Days
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const dNum = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      const mStr = String(prevMonth + 1).padStart(2, '0');
      const dStr = `${prevYear}-${mStr}-${String(dNum).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: dNum,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        bookingCount: bookingCountsByDate[dStr] || 0
      });
    }

    // 2. Current Month Days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = `${viewYear}-${mStr}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        bookingCount: bookingCountsByDate[dStr] || 0
      });
    }

    // 3. Next Month Spillover to make 35 or 42 grid cells
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      const mStr = String(nextMonth + 1).padStart(2, '0');
      const dStr = `${nextYear}-${mStr}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        bookingCount: bookingCountsByDate[dStr] || 0
      });
    }

    return cells;
  }, [viewYear, viewMonth, selectedDate, todayStr, bookingCountsByDate]);

  const handleSelect = (dateStr: string) => {
    onSelectDate(dateStr);
    setIsOpen(false);
  };

  const handleJumpToToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    onSelectDate(todayStr);
    setIsOpen(false);
  };

  const handleJumpToTomorrow = () => {
    const tm = new Date();
    tm.setDate(tm.getDate() + 1);
    const tmStr = tm.toISOString().split('T')[0];
    setViewYear(tm.getFullYear());
    setViewMonth(tm.getMonth());
    onSelectDate(tmStr);
    setIsOpen(false);
  };

  const handleJumpToPlus7 = () => {
    const curr = new Date(selectedDate || todayStr);
    curr.setDate(curr.getDate() + 7);
    const plus7Str = curr.toISOString().split('T')[0];
    setViewYear(curr.getFullYear());
    setViewMonth(curr.getMonth());
    onSelectDate(plus7Str);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      {/* FareHarbour Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-2.5 bg-white hover:bg-slate-50 border border-slate-200 px-3 sm:px-3.5 py-2 min-h-[44px] rounded-[8px] text-left transition-colors cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-[8px] bg-blue-50 flex items-center justify-center text-[#00388f] group-hover:scale-105 transition-transform shrink-0">
            <CalendarIcon className="w-4 h-4" />
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-[11px] text-slate-500 uppercase font-semibold leading-none">
              Schedule Date
            </span>
            <span className="font-bold text-slate-900 text-xs mt-0.5 truncate">
              {formattedTriggerLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isTodaySelected ? (
            <span className="px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold uppercase bg-blue-50 text-[#00388f] border border-blue-200">
              Today
            </span>
          ) : null}

          <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-[#00388f]' : ''}`} />
        </div>
      </button>

      {/* Popover Calendar Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-auto mt-2 z-50 w-[min(20rem,calc(100vw-2rem))] sm:w-88 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-[12px] p-3 sm:p-4 animate-fadeIn text-xs">
          {/* Header Controls: Month Selector, Year Selector & Arrow Controls */}
          <div className="flex items-center justify-between gap-1.5 pb-3 mb-3 border-b border-slate-100">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 sm:p-1.5 rounded-[8px] bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition cursor-pointer shrink-0"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Month & Year Selection Dropdown Options */}
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Month Dropdown */}
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(parseInt(e.target.value, 10))}
                className="bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs rounded-[8px] px-2 py-1.5 min-h-[36px] outline-none cursor-pointer hover:border-[#00388f] focus:border-[#00388f] transition min-w-0"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx}>
                    {name}
                  </option>
                ))}
              </select>

              {/* Year Dropdown */}
              <select
                value={viewYear}
                onChange={(e) => setViewYear(parseInt(e.target.value, 10))}
                className="bg-slate-50 border border-slate-200 text-slate-800 font-bold text-xs rounded-[8px] px-2 py-1.5 min-h-[36px] outline-none cursor-pointer hover:border-[#00388f] focus:border-[#00388f] transition"
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 sm:p-1.5 rounded-[8px] bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition cursor-pointer shrink-0"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-slate-400 font-bold mb-2">
            {DAYS_OF_WEEK.map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell) => {
              const isSelected = cell.isSelected;
              const isToday = cell.isToday;
              const hasBookings = cell.bookingCount > 0;

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => handleSelect(cell.dateStr)}
                  className={`relative h-10 sm:h-9 rounded-[8px] flex flex-col items-center justify-center text-xs font-medium transition-all cursor-pointer group ${
                    isSelected
                      ? 'bg-[#00388f] text-white font-bold'
                      : isToday
                      ? 'bg-blue-50 text-[#00388f] border border-[#00388f]/40 font-bold'
                      : cell.isCurrentMonth
                      ? 'text-slate-700 hover:bg-blue-50/70 hover:text-[#00388f]'
                      : 'text-slate-300 hover:text-slate-500 hover:bg-slate-50'
                  }`}
                  title={`${cell.dateStr}${hasBookings ? ` (${cell.bookingCount} bookings)` : ''}`}
                >
                  <span>{cell.dayNumber}</span>

                  {/* Booking count indicator */}
                  {hasBookings && !isSelected && (
                    <span className="w-1 h-1 rounded-[2px] bg-[#00388f] absolute bottom-1" />
                  )}
                  {hasBookings && isSelected && (
                    <span className="w-1 h-1 rounded-[2px] bg-white absolute bottom-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Shortcuts Footer */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleJumpToToday}
                className="px-2.5 py-1.5 rounded-[8px] bg-blue-50 text-[#00388f] font-bold border border-blue-200 hover:bg-blue-100 transition cursor-pointer text-[11px]"
              >
                Today
              </button>

              <button
                type="button"
                onClick={handleJumpToTomorrow}
                className="px-2.5 py-1.5 rounded-[8px] bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium border border-slate-200 transition cursor-pointer text-[11px]"
              >
                Tomorrow
              </button>

              <button
                type="button"
                onClick={handleJumpToPlus7}
                className="px-2.5 py-1.5 rounded-[8px] bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium border border-slate-200 transition cursor-pointer text-[11px]"
              >
                +7 Days
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2.5 py-1.5 text-slate-400 hover:text-slate-700 font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
