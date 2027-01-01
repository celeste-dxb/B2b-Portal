import React, { useMemo, useState } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  TrendingUp,
  BarChart3,
  DollarSign,
  PieChart,
  Layers,
  Download,
  Users
} from 'lucide-react';
import {
  FromDateToDateBar,
  isIsoDateInRange,
  normalizeDateRange
} from '../common/FromDateToDateBar';
import { formatLocalIsoDate, shiftLocalIsoDays } from '../common/DashboardDateRangePicker';

export const RevenueAnalyticsView: React.FC = () => {
  const { reservations, whiteLabel } = useCeleste();
  const { notifySuccess } = useNotification();
  const [timePreset, setTimePreset] = useState<'7d' | '30d' | 'all' | 'custom'>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  const applyPreset = (preset: '7d' | '30d' | 'all') => {
    const now = new Date();
    const today = formatLocalIsoDate(now);
    setTimePreset(preset);
    if (preset === '7d') {
      setFromDate(shiftLocalIsoDays(now, -6));
      setToDate(today);
    } else if (preset === '30d') {
      setFromDate(shiftLocalIsoDays(now, -29));
      setToDate(today);
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const normalizedRange = useMemo(
    () => normalizeDateRange(fromDate, toDate),
    [fromDate, toDate]
  );

  const rangeLabel = useMemo(() => {
    if (!normalizedRange.from && !normalizedRange.to) return 'All Recorded Dates';
    if (normalizedRange.from && normalizedRange.to) {
      return `${normalizedRange.from} to ${normalizedRange.to}`;
    }
    return normalizedRange.from ? `From ${normalizedRange.from}` : `Through ${normalizedRange.to}`;
  }, [normalizedRange]);

  const dateFilteredReservations = useMemo(() => {
    return reservations.filter((r) =>
      isIsoDateInRange(r.date, normalizedRange.from, normalizedRange.to)
    );
  }, [reservations, normalizedRange]);

  const confirmedReservations = useMemo(
    () => dateFilteredReservations.filter((r) => r.manifestStatus !== 'Cancelled'),
    [dateFilteredReservations]
  );

  const totalGross = useMemo(
    () => confirmedReservations.reduce((acc, r) => acc + r.financials.grossAmountAED, 0),
    [confirmedReservations]
  );
  const totalNet = useMemo(
    () => confirmedReservations.reduce((acc, r) => acc + r.financials.netAmountAED, 0),
    [confirmedReservations]
  );
  const totalCommission = useMemo(
    () => confirmedReservations.reduce((acc, r) => acc + r.financials.commissionAED, 0),
    [confirmedReservations]
  );
  const avgBookingValue =
    confirmedReservations.length > 0 ? Math.round(totalGross / confirmedReservations.length) : 0;
  const totalPax = useMemo(
    () => confirmedReservations.reduce((acc, r) => acc + r.totalGuests, 0),
    [confirmedReservations]
  );

  // Group by channel
  const channelList = useMemo(() => {
    const channelData: Record<string, { count: number; gross: number; net: number }> = {};
    confirmedReservations.forEach((r) => {
      const ch = r.channel;
      if (!channelData[ch]) {
        channelData[ch] = { count: 0, gross: 0, net: 0 };
      }
      channelData[ch].count += 1;
      channelData[ch].gross += r.financials.grossAmountAED;
      channelData[ch].net += r.financials.netAmountAED;
    });
    return Object.entries(channelData).sort((a, b) => b[1].gross - a[1].gross);
  }, [confirmedReservations]);

  // Dynamic monthly revenue trend computed from date-filtered confirmed bookings
  const monthlyTrends = useMemo(() => {
    const buckets: Record<string, { monthKey: string; label: string; gross: number; net: number; pax: number }> = {};
    confirmedReservations.forEach((r) => {
      const monthKey = r.date ? r.date.slice(0, 7) : 'Unknown';
      if (!buckets[monthKey]) {
        const dt = new Date(`${monthKey}-01T12:00:00`);
        const label = Number.isNaN(dt.getTime())
          ? monthKey
          : dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        buckets[monthKey] = { monthKey, label, gross: 0, net: 0, pax: 0 };
      }
      buckets[monthKey].gross += r.financials.grossAmountAED;
      buckets[monthKey].net += r.financials.netAmountAED;
      buckets[monthKey].pax += r.totalGuests;
    });
    return Object.values(buckets).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [confirmedReservations]);

  const maxMonthlyGross = Math.max(1, ...monthlyTrends.map((m) => m.gross));

  const handleExportRevenueCsv = () => {
    const headers = [
      'Booking ID',
      'Date',
      'Channel',
      'Product',
      'Lead Passenger',
      'Guests',
      'Gross AED',
      'Commission AED',
      'B2B Discount AED',
      'Net Payout AED',
      'Status'
    ];
    const esc = (val: string | undefined) => `"${(val || '').replace(/"/g, '""')}"`;
    const rows = confirmedReservations.map((r) => [
      esc(r.id),
      esc(r.date),
      esc(r.channel),
      esc(r.productTitle),
      esc(r.customer.name),
      r.totalGuests,
      r.financials.grossAmountAED.toFixed(2),
      r.financials.commissionAED.toFixed(2),
      r.financials.b2bDiscountAED.toFixed(2),
      r.financials.netAmountAED.toFixed(2),
      esc(r.manifestStatus)
    ]);

    const slug =
      normalizedRange.from || normalizedRange.to
        ? `${normalizedRange.from || 'start'}_to_${normalizedRange.to || 'end'}`
        : 'all-time';
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste-revenue-analytics-${slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Exported ${confirmedReservations.length} revenue record(s) (${rangeLabel}).`);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col gap-4 p-5 rounded-[12px] bg-white border border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <TrendingUp className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Financial Intelligence & Margin Analytics</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">{rangeLabel}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight mt-1">
              Revenue Analytics & Margins
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Track gross booking volume, OTA commissions, wholesale agent net payouts, and monthly trends in {whiteLabel.currency}.
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportRevenueCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer self-start lg:self-auto"
          >
            <Download className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <span>Export Revenue Report (CSV)</span>
          </button>
        </div>

        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-1 text-xs gap-1">
            <button
              type="button"
              onClick={() => applyPreset('7d')}
              className={`px-3 py-1.5 rounded-[6px] transition font-semibold cursor-pointer ${
                timePreset === '7d' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => applyPreset('30d')}
              className={`px-3 py-1.5 rounded-[6px] transition font-semibold cursor-pointer ${
                timePreset === '30d' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              Last 30 Days
            </button>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className={`px-3 py-1.5 rounded-[6px] transition font-semibold cursor-pointer ${
                timePreset === 'all' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              All Time
            </button>
          </div>

          <FromDateToDateBar
            fromDate={fromDate}
            toDate={toDate}
            onFromDateChange={(val) => {
              setFromDate(val);
              setTimePreset('custom');
            }}
            onToDateChange={(val) => {
              setToDate(val);
              setTimePreset('custom');
            }}
            onClear={() => applyPreset('all')}
          />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Total Gross Bookings</span>
            <DollarSign className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {totalGross.toLocaleString()} <span className="text-xs text-[#00388f] font-semibold">AED</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {confirmedReservations.length} confirmed booking{confirmedReservations.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Net Realized Payout</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold text-[#00388f] font-mono tabular-nums">
            {totalNet.toLocaleString()} <span className="text-xs text-slate-500 font-semibold">AED</span>
          </div>
          <div className="text-[11px] text-emerald-700 font-medium font-mono tabular-nums">
            {totalGross > 0 ? Math.round((totalNet / totalGross) * 100) : 100}% net retention after fees
          </div>
        </div>

        <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Channel Commissions Paid</span>
            <PieChart className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {totalCommission.toLocaleString()} <span className="text-xs text-slate-500 font-semibold">AED</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            {totalGross > 0 ? ((totalCommission / totalGross) * 100).toFixed(1) : '0.0'}% blended commission rate
          </div>
        </div>

        <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Avg Booking Value</span>
            <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          </div>
          <div className="text-2xl font-bold text-[#00388f] font-mono tabular-nums">
            {avgBookingValue.toLocaleString()} <span className="text-xs text-slate-500 font-semibold">AED</span>
          </div>
          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
            Across {totalPax} total manifested guests
          </div>
        </div>
      </div>

      {/* Revenue Trend Visual Bar Graph */}
      <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Monthly Revenue Performance & Forecast Trajectory</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Comparative gross receipts vs net operational retention in {whiteLabel.currency}.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-[#00388f]">
              <span className="w-3 h-3 rounded-[3px] bg-[#00388f] inline-block" /> Gross Revenue
            </span>
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-3 h-3 rounded-[3px] bg-blue-300 inline-block" /> Net Retained
            </span>
          </div>
        </div>

        {/* Visual Bar Chart */}
        {monthlyTrends.length === 0 ? (
          <div className="py-12 text-center space-y-3 border border-dashed border-slate-200 rounded-[12px] bg-[#f4f5f8]/60">
            <p className="text-xs font-medium text-slate-600">
              No confirmed reservations found in {rangeLabel}. Adjust your date filters to view trends.
            </p>
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="px-3.5 py-1.5 text-xs font-semibold text-[#00388f] bg-white border border-slate-200 hover:bg-slate-50 rounded-[8px] cursor-pointer"
            >
              Reset Date Range
            </button>
          </div>
        ) : (
          <div
            className="pt-8 pb-2 grid gap-3 sm:gap-6 items-end h-64 border-b border-slate-200"
            style={{ gridTemplateColumns: `repeat(${monthlyTrends.length}, minmax(0, 1fr))` }}
          >
            {monthlyTrends.map((item) => {
              const grossHeightPct = Math.max(4, Math.round((item.gross / maxMonthlyGross) * 100));
              const netHeightPct = Math.max(4, Math.round((item.net / maxMonthlyGross) * 100));

              return (
                <div key={item.monthKey} className="flex flex-col items-center h-full justify-end group">
                  <div className="w-full flex items-end justify-center gap-1 sm:gap-2 h-full">
                    <div
                      style={{ height: `${grossHeightPct}%` }}
                      className="w-1/2 max-w-[28px] bg-[#00388f] rounded-t-[4px] relative transition-colors duration-200 group-hover:bg-[#002a6e]"
                    >
                      <span className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-[6px] whitespace-nowrap z-20 pointer-events-none">
                        {item.gross.toLocaleString()} AED
                      </span>
                    </div>

                    <div
                      style={{ height: `${netHeightPct}%` }}
                      className="w-1/2 max-w-[28px] bg-blue-300 rounded-t-[4px] relative transition-colors duration-200 group-hover:bg-blue-400"
                    >
                      <span className="opacity-0 group-hover:opacity-100 absolute -top-7 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-[6px] whitespace-nowrap z-20 pointer-events-none">
                        {item.net.toLocaleString()} AED
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 text-center">
                    <span className="text-[11px] font-semibold text-slate-800 block">{item.label}</span>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums">{item.pax} Pax</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Breakdown by Booking Channel Table */}
      <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <h2 className="text-base font-display font-bold text-slate-900">
              Channel Distribution & Margin Analysis
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {channelList.length} Integrated Channels
          </span>
        </div>

        {channelList.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[8px]">
            No channel settlements recorded for {rangeLabel}.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-[8px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f4f5f8] text-slate-600 font-semibold text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Channel / Partner</th>
                  <th className="py-2.5 px-4">Reservations</th>
                  <th className="py-2.5 px-4">Gross Revenue</th>
                  <th className="py-2.5 px-4">Net Payout</th>
                  <th className="py-2.5 px-4">Avg Margin</th>
                  <th className="py-2.5 px-4">Revenue Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {channelList.map(([channel, stats]) => {
                  const sharePct = totalGross > 0 ? Math.round((stats.gross / totalGross) * 100) : 0;
                  const marginPct = stats.gross > 0 ? Math.round((stats.net / stats.gross) * 100) : 100;

                  return (
                    <tr key={channel} className="hover:bg-[#f4f5f8]/60 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {channel}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 font-semibold">
                        {stats.count} Bookings
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-[#00388f]">
                        {stats.gross.toLocaleString()} AED
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-bold text-emerald-700">
                        {stats.net.toLocaleString()} AED
                      </td>
                      <td className="py-3 px-4 tabular-nums font-mono text-slate-700">
                        {marginPct}%
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-100 rounded-[4px] h-1.5 overflow-hidden">
                            <div
                              className="bg-[#00388f] h-full rounded-[4px]"
                              style={{ width: `${sharePct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-600 font-semibold">
                            {sharePct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
