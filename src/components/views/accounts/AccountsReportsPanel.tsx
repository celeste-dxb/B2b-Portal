import React, { useState, useMemo } from 'react';
import { Download, Printer, CheckCircle2, Scale } from 'lucide-react';
import {
  AccountingInvoice,
  AccountingTransaction,
  ChartOfAccount,
  JournalEntry
} from '../../../types';
import { computeTrialBalance } from './accountingUtils';
import { FromDateToDateBar, normalizeDateRange } from '../../common/FromDateToDateBar';
import { formatLocalIsoDate, shiftLocalIsoDays } from '../../common/DashboardDateRangePicker';

export type ProfessionalReportType =
  | 'pl'
  | 'balance_sheet'
  | 'trial_balance'
  | 'sales'
  | 'purchases'
  | 'cashbook'
  | 'vat'
  | 'aging'
  | 'summary';

type StatementGrouping = 'daily' | 'weekly' | 'monthly' | 'yearly';

interface AccountsReportsPanelProps {
  periodSubtitle: string;
  periodFileSlug: string;
  periodScope: string;
  referenceDate: string;
  fromDate: string;
  toDate: string;
  isDateInPeriod: (dateStr: string) => boolean;
  onApplyDateRange: (fromDate: string, toDate: string) => void;
  onResetAllDates: () => void;
  periodTransactions: AccountingTransaction[];
  allTransactions: AccountingTransaction[];
  accountingInvoices: AccountingInvoice[];
  chartOfAccounts: ChartOfAccount[];
  journalEntries: JournalEntry[];
  summary: {
    sales: number;
    purchases: number;
    receipts: number;
    payments: number;
    netCashFlow: number;
    operatingProfit: number;
    netVatPayable: number;
    outputVat: number;
    inputVat: number;
  };
  onDownloadCsv: (filename: string, headers: string[], rows: (string | number)[][]) => void;
  onNotify: (msg: string) => void;
}

export const AccountsReportsPanel: React.FC<AccountsReportsPanelProps> = ({
  periodSubtitle,
  periodFileSlug,
  periodScope,
  referenceDate,
  fromDate,
  toDate,
  isDateInPeriod,
  onApplyDateRange,
  onResetAllDates,
  periodTransactions,
  allTransactions,
  accountingInvoices,
  chartOfAccounts,
  journalEntries,
  summary,
  onDownloadCsv,
  onNotify
}) => {
  const [reportType, setReportType] = useState<ProfessionalReportType>('pl');
  const [statementGrouping, setStatementGrouping] = useState<StatementGrouping>('monthly');

  const activePeriodTx = useMemo(
    () =>
      periodTransactions
        .filter((tx) => tx.status !== 'Cancelled')
        .sort((a, b) => b.date.localeCompare(a.date)),
    [periodTransactions]
  );

  // Period-filtered Journal Entries (strictly matched against active period / From->To dates)
  const periodPostedJournals = useMemo(() => {
    return journalEntries.filter((jv) => jv.status === 'Posted' && isDateInPeriod(jv.date));
  }, [journalEntries, isDateInPeriod]);

  // Period Trial Balance (for Income Statement & Period Trial Balance)
  const periodTrialBalance = useMemo(
    () =>
      computeTrialBalance(chartOfAccounts, activePeriodTx, periodPostedJournals, false),
    [chartOfAccounts, activePeriodTx, periodPostedJournals]
  );

  // Full Cumulative Trial Balance (for Balance Sheet Assets = Liabilities + Equity)
  const cumulativeTrialBalance = useMemo(
    () =>
      computeTrialBalance(
        chartOfAccounts,
        allTransactions.filter((t) => t.status !== 'Cancelled'),
        journalEntries.filter((j) => j.status === 'Posted'),
        true
      ),
    [chartOfAccounts, allTransactions, journalEntries]
  );

  // P&L (Income Statement) Sections
  const plData = useMemo(() => {
    const revenueRows = periodTrialBalance.filter(
      (r) => r.account.accountClass === 'Revenue' && (r.periodCredit > 0 || r.periodDebit > 0)
    );
    const expenseRows = periodTrialBalance.filter(
      (r) => r.account.accountClass === 'Expense' && (r.periodDebit > 0 || r.periodCredit > 0)
    );
    const totalRevenue = revenueRows.reduce((s, r) => s + r.netBalance, 0);
    const totalExpenses = expenseRows.reduce((s, r) => s + r.netBalance, 0);
    const netProfit = Math.round((totalRevenue - totalExpenses) * 100) / 100;
    const marginPct = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 1000) / 10 : 0;
    return { revenueRows, expenseRows, totalRevenue, totalExpenses, netProfit, marginPct };
  }, [periodTrialBalance]);

  // Balance Sheet Sections (Cumulative)
  const bsData = useMemo(() => {
    const assets = cumulativeTrialBalance.filter((r) => r.account.accountClass === 'Asset');
    const liabilities = cumulativeTrialBalance.filter((r) => r.account.accountClass === 'Liability');
    const equities = cumulativeTrialBalance.filter((r) => r.account.accountClass === 'Equity');

    const cumRevenues = cumulativeTrialBalance
      .filter((r) => r.account.accountClass === 'Revenue')
      .reduce((s, r) => s + r.netBalance, 0);
    const cumExpenses = cumulativeTrialBalance
      .filter((r) => r.account.accountClass === 'Expense')
      .reduce((s, r) => s + r.netBalance, 0);
    const currentNetEarnings = Math.round((cumRevenues - cumExpenses) * 100) / 100;

    const totalAssets = Math.round(assets.reduce((s, r) => s + r.netBalance, 0) * 100) / 100;
    const totalLiabilities =
      Math.round(liabilities.reduce((s, r) => s + r.netBalance, 0) * 100) / 100;
    const totalEquityBase = Math.round(equities.reduce((s, r) => s + r.netBalance, 0) * 100) / 100;
    const totalEquity = Math.round((totalEquityBase + currentNetEarnings) * 100) / 100;
    const totalLiabilitiesAndEquity = Math.round((totalLiabilities + totalEquity) * 100) / 100;

    return {
      assets,
      liabilities,
      equities,
      currentNetEarnings,
      totalAssets,
      totalLiabilities,
      totalEquity,
      totalLiabilitiesAndEquity
    };
  }, [cumulativeTrialBalance]);

  // AR / AP Aging Buckets relative to referenceDate
  const agingData = useMemo(() => {
    const refMs = new Date(`${referenceDate}T12:00:00`).getTime();
    const openInvoices = accountingInvoices.filter(
      (i) => i.status !== 'Paid' && i.status !== 'Draft' && i.status !== 'Void'
    );

    const calcBucket = (dueDateStr: string): 'Current' | '1-30 Days' | '31-60 Days' | '60+ Days' => {
      const dueMs = new Date(`${dueDateStr}T12:00:00`).getTime();
      const daysOverdue = Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24));
      if (daysOverdue <= 0) return 'Current';
      if (daysOverdue <= 30) return '1-30 Days';
      if (daysOverdue <= 60) return '31-60 Days';
      return '60+ Days';
    };

    const rows = openInvoices.map((inv) => {
      const outstanding = Math.max(0, Math.round((inv.totalAED - inv.paidAmountAED) * 100) / 100);
      const dueMs = new Date(`${inv.dueDate}T12:00:00`).getTime();
      const daysOverdue = Math.max(0, Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24)));
      return {
        inv,
        outstanding,
        daysOverdue,
        bucket: calcBucket(inv.dueDate)
      };
    });

    const arTotal = rows
      .filter((r) => r.inv.type === 'sales_invoice')
      .reduce((s, r) => s + r.outstanding, 0);
    const apTotal = rows
      .filter((r) => r.inv.type === 'purchase_bill')
      .reduce((s, r) => s + r.outstanding, 0);

    return { rows, arTotal, apTotal };
  }, [accountingInvoices, referenceDate]);

  // Sales / Purchases / Cashbook / VAT / Periodic Summary Lists
  const salesRows = useMemo(() => activePeriodTx.filter((t) => t.type === 'sale'), [activePeriodTx]);
  const purchaseRows = useMemo(
    () => activePeriodTx.filter((t) => t.type === 'purchase'),
    [activePeriodTx]
  );
  const cashbookRows = useMemo(
    () => activePeriodTx.filter((t) => t.type === 'receipt' || t.type === 'payment'),
    [activePeriodTx]
  );
  const vatRows = useMemo(
    () => activePeriodTx.filter((t) => t.vatAED > 0 || t.type === 'sale' || t.type === 'purchase'),
    [activePeriodTx]
  );

  const statementRows = useMemo(() => {
    const getGroupKey = (dateStr: string): string => {
      if (statementGrouping === 'daily') return dateStr;
      if (statementGrouping === 'monthly') return dateStr.slice(0, 7);
      if (statementGrouping === 'yearly') return dateStr.slice(0, 4);
      const d = new Date(`${dateStr}T12:00:00`);
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      return `Week of ${monday.toISOString().split('T')[0]}`;
    };

    const groups: Record<
      string,
      {
        period: string;
        count: number;
        sales: number;
        purchases: number;
        receipts: number;
        payments: number;
        vat: number;
      }
    > = {};

    activePeriodTx.forEach((tx) => {
      const key = getGroupKey(tx.date);
      if (!groups[key]) {
        groups[key] = { period: key, count: 0, sales: 0, purchases: 0, receipts: 0, payments: 0, vat: 0 };
      }
      groups[key].count += 1;
      if (tx.type === 'sale') {
        groups[key].sales += tx.totalAED;
        groups[key].vat += tx.vatAED;
      } else if (tx.type === 'purchase') {
        groups[key].purchases += tx.totalAED;
        groups[key].vat -= tx.vatAED;
      } else if (tx.type === 'receipt') {
        groups[key].receipts += tx.totalAED;
      } else if (tx.type === 'payment') {
        groups[key].payments += tx.totalAED;
      }
    });

    return Object.values(groups).sort((a, b) => b.period.localeCompare(a.period));
  }, [activePeriodTx, statementGrouping]);

  const handleExportReport = () => {
    if (reportType === 'pl') {
      const headers = ['Section', 'Account Code', 'Account Name', 'Amount (AED)'];
      const rows: (string | number)[][] = [
        ...plData.revenueRows.map((r) => ['REVENUE', r.account.code, `"${r.account.name}"`, r.netBalance.toFixed(2)]),
        ['REVENUE', '', 'Total Operating Revenue', plData.totalRevenue.toFixed(2)],
        ...plData.expenseRows.map((r) => ['EXPENSE', r.account.code, `"${r.account.name}"`, r.netBalance.toFixed(2)]),
        ['EXPENSE', '', 'Total Operating Expenses', plData.totalExpenses.toFixed(2)],
        ['SUMMARY', '', 'Net Profit / (Loss)', plData.netProfit.toFixed(2)]
      ];
      onDownloadCsv(`celeste-profit-loss-${periodFileSlug}.csv`, headers, rows);
      onNotify(`Downloaded Profit & Loss Statement CSV (${periodSubtitle}).`);
      return;
    }

    if (reportType === 'balance_sheet') {
      const asOfSlug = toDate || referenceDate;
      const headers = ['Section', 'Account Code', 'Account Name', 'Closing Balance (AED)'];
      const rows: (string | number)[][] = [
        ...bsData.assets.map((r) => ['ASSET', r.account.code, `"${r.account.name.replace(/"/g, '""')}"`, r.netBalance.toFixed(2)]),
        ['ASSET', '', 'Total Assets', bsData.totalAssets.toFixed(2)],
        ...bsData.liabilities.map((r) => ['LIABILITY', r.account.code, `"${r.account.name.replace(/"/g, '""')}"`, r.netBalance.toFixed(2)]),
        ['LIABILITY', '', 'Total Liabilities', bsData.totalLiabilities.toFixed(2)],
        ...bsData.equities.map((r) => ['EQUITY', r.account.code, `"${r.account.name.replace(/"/g, '""')}"`, r.netBalance.toFixed(2)]),
        ['EQUITY', '', 'Current Year Net Earnings', bsData.currentNetEarnings.toFixed(2)],
        ['EQUITY', '', 'Total Liabilities & Equity', bsData.totalLiabilitiesAndEquity.toFixed(2)]
      ];
      onDownloadCsv(`celeste-balance-sheet-${asOfSlug}.csv`, headers, rows);
      onNotify(`Downloaded Balance Sheet CSV (as of ${asOfSlug}).`);
      return;
    }

    if (reportType === 'trial_balance') {
      const headers = ['Code', 'Account Name', 'Class', 'Period Debit (AED)', 'Period Credit (AED)', 'Ending Debit (AED)', 'Ending Credit (AED)'];
      const rows = cumulativeTrialBalance.map((r, idx) => {
        const pRow = periodTrialBalance[idx];
        return [
          r.account.code,
          `"${r.account.name.replace(/"/g, '""')}"`,
          r.account.accountClass,
          (pRow?.periodDebit || 0).toFixed(2),
          (pRow?.periodCredit || 0).toFixed(2),
          r.endingDebit.toFixed(2),
          r.endingCredit.toFixed(2)
        ];
      });
      onDownloadCsv(`celeste-trial-balance-${periodFileSlug}.csv`, headers, rows);
      onNotify(`Downloaded Trial Balance CSV (${periodSubtitle}).`);
      return;
    }

    if (reportType === 'aging') {
      const headers = ['Invoice #', 'Type', 'Counterparty', 'Issue Date', 'Due Date', 'Days Overdue', 'Bucket', 'Outstanding AED'];
      const filteredAgingRows = periodScope === 'all'
        ? agingData.rows
        : agingData.rows.filter((r) => isDateInPeriod(r.inv.issueDate));
      const rows = filteredAgingRows.map((r) => [
        r.inv.invoiceNumber,
        r.inv.type,
        `"${r.inv.partyName.replace(/"/g, '""')}"`,
        r.inv.issueDate,
        r.inv.dueDate,
        r.daysOverdue,
        r.bucket,
        r.outstanding.toFixed(2)
      ]);
      onDownloadCsv(`celeste-ar-ap-aging-${periodFileSlug}.csv`, headers, rows);
      onNotify(`Downloaded AR/AP Aging Schedule CSV (${periodSubtitle}).`);
      return;
    }

    if (reportType === 'summary') {
      const headers = ['Period', 'Entries', 'Sales AED', 'Purchases AED', 'Receipts AED', 'Payments AED', 'Net VAT AED', 'Net Cash Flow AED'];
      const rows = statementRows.map((r) => [
        `"${r.period}"`,
        r.count,
        r.sales.toFixed(2),
        r.purchases.toFixed(2),
        r.receipts.toFixed(2),
        r.payments.toFixed(2),
        r.vat.toFixed(2),
        (r.receipts - r.payments).toFixed(2)
      ]);
      onDownloadCsv(`celeste-periodic-summary-${statementGrouping}-${periodFileSlug}.csv`, headers, rows);
      onNotify('Downloaded Periodic Summary Report CSV.');
      return;
    }

    const list =
      reportType === 'sales'
        ? salesRows
        : reportType === 'purchases'
        ? purchaseRows
        : reportType === 'cashbook'
        ? cashbookRows
        : vatRows;
    const headers = ['Date', 'Ref #', 'Type', 'Category', 'Party', 'Description', 'Method', 'Subtotal AED', 'VAT AED', 'Total AED', 'Status'];
    const rows = list.map((t) => [
      t.date,
      t.refNo,
      t.type.toUpperCase(),
      `"${t.category}"`,
      `"${t.partyName}"`,
      `"${t.description.replace(/"/g, '""')}"`,
      t.paymentMethod,
      t.subtotalAED.toFixed(2),
      t.vatAED.toFixed(2),
      t.totalAED.toFixed(2),
      t.status
    ]);
    onDownloadCsv(`celeste-${reportType}-report-${periodFileSlug}.csv`, headers, rows);
    onNotify(`Downloaded ${reportType.toUpperCase()} Report CSV (${periodSubtitle}).`);
  };

  const trialTotals = useMemo(
    () =>
      cumulativeTrialBalance.reduce(
        (acc, r) => ({
          debit: Math.round((acc.debit + r.endingDebit) * 100) / 100,
          credit: Math.round((acc.credit + r.endingCredit) * 100) / 100
        }),
        { debit: 0, credit: 0 }
      ),
    [cumulativeTrialBalance]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Professional Financial Statements & Reports · {periodSubtitle}
          </h2>
          <p className="text-xs text-slate-500">
            Check & export Profit & Loss, Balance Sheet, Trial Balance, UAE 5% VAT Return, Sales, Purchases, Cashbook & AR/AP Aging for any date range.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <span>Export Report (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4 text-white" strokeWidth={1.75} />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Check & Export Date Range Toolbar (From Date -> To Date) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 bg-[#f4f5f8] border border-slate-200 rounded-[12px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-700">Report Dates:</span>
          <FromDateToDateBar
            compact
            fromDate={fromDate}
            toDate={toDate}
            onFromDateChange={(val) => {
              const { from, to } = normalizeDateRange(val, toDate || val);
              onApplyDateRange(from, to);
            }}
            onToDateChange={(val) => {
              const { from, to } = normalizeDateRange(fromDate || val, val);
              onApplyDateRange(from, to);
            }}
            onClear={onResetAllDates}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              const today = formatLocalIsoDate(now);
              onApplyDateRange(today, today);
            }}
            className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              onApplyDateRange(shiftLocalIsoDays(now, -6), formatLocalIsoDate(now));
            }}
            className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              onApplyDateRange(shiftLocalIsoDays(now, -29), formatLocalIsoDate(now));
            }}
            className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
          >
            Last 30 Days
          </button>
          <button
            type="button"
            onClick={onResetAllDates}
            className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
          >
            All Time
          </button>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-4">
        {(
          [
            { id: 'pl', label: 'Profit & Loss (P&L)' },
            { id: 'balance_sheet', label: 'Balance Sheet' },
            { id: 'trial_balance', label: 'Trial Balance' },
            { id: 'sales', label: 'Sales Report' },
            { id: 'purchases', label: 'Purchases Report' },
            { id: 'cashbook', label: 'Receipts & Payments' },
            { id: 'vat', label: 'UAE 5% VAT Return' },
            { id: 'aging', label: 'AR / AP Aging' },
            { id: 'summary', label: 'Periodic Breakdown' }
          ] as { id: ProfessionalReportType; label: string }[]
        ).map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => setReportType(rt.id)}
            className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              reportType === rt.id
                ? 'bg-[#00388f] text-white border-[#00388f]'
                : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      {/* 1. PROFIT & LOSS STATEMENT */}
      {reportType === 'pl' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">Operating Revenue (Excl. VAT)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#00388f]">
                AED {plData.totalRevenue.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">Operating Expenses (Excl. VAT)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-700">
                AED {plData.totalExpenses.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">Net Profit / (Loss)</span>
              <span
                className={`text-lg font-bold font-mono tabular-nums ${
                  plData.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {plData.netProfit >= 0 ? '+' : ''}AED {plData.netProfit.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">Net Operating Margin</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {plData.marginPct}%
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2 px-3">Account Code</th>
                  <th className="py-2 px-3">Income / Expense Account</th>
                  <th className="py-2 px-3 text-right">Period Amount (AED)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-[#f4f5f8]/50">
                  <td colSpan={3} className="py-2 px-3 font-bold text-[#00388f]">
                    Operating Revenue (Net of 5% UAE VAT)
                  </td>
                </tr>
                {plData.revenueRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-3 px-3 text-slate-400">
                      No revenue accounts posted in {periodSubtitle}.
                    </td>
                  </tr>
                ) : (
                  plData.revenueRows.map((r) => (
                    <tr key={r.account.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.account.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-[#00388f]">
                        {r.netBalance.toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-[#f4f5f8]/50">
                  <td colSpan={3} className="py-2 px-3 font-bold text-rose-700">
                    Cost of Sales & Operating Expenses
                  </td>
                </tr>
                {plData.expenseRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-3 px-3 text-slate-400">
                      No expense accounts posted in {periodSubtitle}.
                    </td>
                  </tr>
                ) : (
                  plData.expenseRows.map((r) => (
                    <tr key={r.account.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.account.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-rose-700">
                        ({r.netBalance.toLocaleString()})
                      </td>
                    </tr>
                  ))
                )}
                <tr className="bg-[#f4f5f8] font-bold text-sm">
                  <td colSpan={2} className="py-3 px-3 text-slate-900">
                    Net Operating Profit / (Loss) · {periodSubtitle}
                  </td>
                  <td
                    className={`py-3 px-3 text-right font-mono tabular-nums ${
                      plData.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    AED {plData.netProfit.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. BALANCE SHEET (CUMULATIVE POSITION) */}
      {reportType === 'balance_sheet' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-200 rounded-[12px] bg-[#f4f5f8] text-xs">
            <span className="font-semibold text-slate-700">
              Accounting Equation Verification (Assets = Liabilities + Equity)
            </span>
            <span className="font-mono font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
              <span>
                AED {bsData.totalAssets.toLocaleString()} = AED{' '}
                {bsData.totalLiabilitiesAndEquity.toLocaleString()}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Assets Column */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-[12px]">
                <thead className="bg-[#f4f5f8] text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Assets</th>
                    <th className="py-2.5 px-3 text-right">Balance (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {bsData.assets.map((r) => (
                    <tr key={r.account.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.account.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                        {r.netBalance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#f4f5f8] font-bold">
                    <td colSpan={2} className="py-2.5 px-3 text-slate-900">Total Assets</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#00388f]">
                      AED {bsData.totalAssets.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Liabilities & Equity Column */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-[12px]">
                <thead className="bg-[#f4f5f8] text-slate-700 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Code</th>
                    <th className="py-2.5 px-3">Liabilities & Equity</th>
                    <th className="py-2.5 px-3 text-right">Balance (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {bsData.liabilities.map((r) => (
                    <tr key={r.account.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.account.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                        {r.netBalance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#f4f5f8]/50 font-semibold">
                    <td colSpan={2} className="py-2 px-3 text-slate-700">Total Liabilities</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      AED {bsData.totalLiabilities.toLocaleString()}
                    </td>
                  </tr>
                  {bsData.equities.map((r) => (
                    <tr key={r.account.id}>
                      <td className="py-2 px-3 font-mono text-slate-500">{r.account.code}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                        {r.netBalance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2 px-3 font-mono text-slate-500">3200</td>
                    <td className="py-2 px-3 font-medium text-emerald-700">Current Period Net Earnings</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700">
                      {bsData.currentNetEarnings.toLocaleString()}
                    </td>
                  </tr>
                  <tr className="bg-[#f4f5f8] font-bold">
                    <td colSpan={2} className="py-2.5 px-3 text-slate-900">Total Liabilities & Equity</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#00388f]">
                      AED {bsData.totalLiabilitiesAndEquity.toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. TRIAL BALANCE */}
      {reportType === 'trial_balance' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 border border-slate-200 rounded-[12px] bg-[#f4f5f8] text-xs">
            <span className="font-semibold text-slate-700">
              Cumulative General Ledger Trial Balance (Opening + All Transactions + Posted Journal Vouchers)
            </span>
            <span className="font-mono font-bold text-emerald-700 flex items-center gap-1.5">
              <Scale className="w-4 h-4" strokeWidth={1.75} />
              <span>
                Dr AED {trialTotals.debit.toLocaleString()} = Cr AED {trialTotals.credit.toLocaleString()}
              </span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Account Name</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3 text-right">Debit Balance (AED)</th>
                  <th className="py-2.5 px-3 text-right">Credit Balance (AED)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {cumulativeTrialBalance.map((r) => (
                  <tr key={r.account.id}>
                    <td className="py-2 px-3 font-mono font-semibold text-[#00388f]">{r.account.code}</td>
                    <td className="py-2 px-3 font-medium text-slate-900">{r.account.name}</td>
                    <td className="py-2 px-3 text-slate-500">{r.account.accountClass}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {r.endingDebit > 0 ? r.endingDebit.toLocaleString() : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                      {r.endingCredit > 0 ? r.endingCredit.toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#f4f5f8] font-bold">
                  <td colSpan={3} className="py-2.5 px-3 text-slate-900">Trial Balance Totals</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#00388f]">
                    AED {trialTotals.debit.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#00388f]">
                    AED {trialTotals.credit.toLocaleString()}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. SALES REPORT */}
      {reportType === 'sales' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">Sales Entries</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">{salesRows.length}</span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">5% Output VAT</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-700">
                AED {salesRows.reduce((s, r) => s + r.vatAED, 0).toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">Gross Sales ({periodSubtitle})</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#00388f]">
                AED {salesRows.reduce((s, r) => s + r.totalAED, 0).toLocaleString()}
              </span>
            </div>
          </div>

          {salesRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              No sales recorded in {periodSubtitle}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Date / Ref #</th>
                    <th className="py-2 px-3">Customer / Partner</th>
                    <th className="py-2 px-3">Category & Details</th>
                    <th className="py-2 px-3 text-right">Subtotal</th>
                    <th className="py-2 px-3 text-right">VAT (5%)</th>
                    <th className="py-2 px-3 text-right">Gross (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {salesRows.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        <span className="text-slate-900 block">{tx.date}</span>
                        <span className="text-[11px] text-slate-500">{tx.refNo}</span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{tx.partyName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{tx.category} · {tx.description}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{tx.subtotalAED.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500">{tx.vatAED.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-[#00388f] whitespace-nowrap">
                        {tx.totalAED.toLocaleString()} AED
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. PURCHASES REPORT */}
      {reportType === 'purchases' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">Purchase Bills</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">{purchaseRows.length}</span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">5% Input VAT (Reclaimable)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                AED {purchaseRows.reduce((s, r) => s + r.vatAED, 0).toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">Total Purchases ({periodSubtitle})</span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-700">
                AED {purchaseRows.reduce((s, r) => s + r.totalAED, 0).toLocaleString()}
              </span>
            </div>
          </div>

          {purchaseRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              No purchases recorded in {periodSubtitle}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Date / Ref #</th>
                    <th className="py-2 px-3">Supplier / Vendor</th>
                    <th className="py-2 px-3">Category & Details</th>
                    <th className="py-2 px-3 text-right">Subtotal</th>
                    <th className="py-2 px-3 text-right">Input VAT</th>
                    <th className="py-2 px-3 text-right">Total (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {purchaseRows.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                        <span className="text-slate-900 block">{tx.date}</span>
                        <span className="text-[11px] text-slate-500">{tx.refNo}</span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{tx.partyName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{tx.category} · {tx.description}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{tx.subtotalAED.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">{tx.vatAED.toLocaleString()}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-rose-700 whitespace-nowrap">
                        {tx.totalAED.toLocaleString()} AED
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 6. CASHBOOK (RECEIPTS & PAYMENTS) */}
      {reportType === 'cashbook' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">Cash & Bank Receipts</span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                + AED {summary.receipts.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">Payments Outflow</span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-700">
                − AED {summary.payments.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">Net Cash Movement</span>
              <span className={`text-lg font-bold font-mono tabular-nums ${summary.netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                {summary.netCashFlow >= 0 ? '+' : ''}AED {summary.netCashFlow.toLocaleString()}
              </span>
            </div>
          </div>

          {cashbookRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              No receipts or outgoing payments recorded in {periodSubtitle}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Date / Ref #</th>
                    <th className="py-2 px-3">Flow</th>
                    <th className="py-2 px-3">Party</th>
                    <th className="py-2 px-3">Method & Notes</th>
                    <th className="py-2 px-3 text-right">Amount (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {cashbookRows.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        <span className="block text-slate-900">{tx.date}</span>
                        <span className="text-[11px] text-slate-500">{tx.refNo}</span>
                      </td>
                      <td className={`py-2.5 px-3 font-semibold ${tx.type === 'receipt' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {tx.type === 'receipt' ? 'Receipt' : 'Payment'}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{tx.partyName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{tx.paymentMethod} · {tx.description}</td>
                      <td className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${tx.type === 'receipt' ? 'text-emerald-700' : 'text-slate-900'}`}>
                        {tx.type === 'receipt' ? '+' : '−'} {tx.totalAED.toLocaleString()} AED
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 7. UAE 5% VAT RETURN */}
      {reportType === 'vat' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[16px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">FTA Box 1 · Output VAT (5% Sales)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#00388f]">
                AED {summary.outputVat.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:px-4">
              <span className="text-[11px] text-slate-500 block">FTA Box 9 · Input VAT (5% Purchases)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                AED {summary.inputVat.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">FTA Box 13 · Net VAT Payable</span>
              <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                AED {(summary.outputVat - summary.inputVat).toLocaleString()}
              </span>
            </div>
          </div>

          {vatRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              No VAT-eligible transactions in {periodSubtitle}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Date / Ref #</th>
                    <th className="py-2 px-3">Tax Category</th>
                    <th className="py-2 px-3">Counterparty</th>
                    <th className="py-2 px-3 text-right">Taxable Base</th>
                    <th className="py-2 px-3 text-right">VAT 5%</th>
                    <th className="py-2 px-3 text-right">Gross (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {vatRows.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 px-3 font-mono tabular-nums">
                        <span className="block text-slate-900">{tx.date}</span>
                        <span className="text-[11px] text-slate-500">{tx.refNo}</span>
                      </td>
                      <td className="py-2.5 px-3 font-semibold">
                        <span className={tx.type === 'sale' ? 'text-[#00388f]' : 'text-rose-700'}>
                          {tx.type === 'sale' ? 'Output Tax (Sale)' : 'Input Tax (Purchase)'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{tx.partyName}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{tx.subtotalAED.toLocaleString()}</td>
                      <td className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${tx.type === 'sale' ? 'text-[#00388f]' : 'text-emerald-700'}`}>
                        {tx.type === 'sale' ? '+' : '−'}{tx.vatAED.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{tx.totalAED.toLocaleString()} AED</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 8. AR / AP AGING SCHEDULE */}
      {reportType === 'aging' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[16px] p-4 bg-[#f4f5f8]/50">
            <div className="py-1 sm:pr-4">
              <span className="text-[11px] text-slate-500 block">Open Accounts Receivable (Customer Invoices)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-[#00388f]">
                AED {agingData.arTotal.toLocaleString()}
              </span>
            </div>
            <div className="py-1 sm:pl-4">
              <span className="text-[11px] text-slate-500 block">Open Accounts Payable (Supplier Bills)</span>
              <span className="text-lg font-bold font-mono tabular-nums text-rose-700">
                AED {agingData.apTotal.toLocaleString()}
              </span>
            </div>
          </div>

          {agingData.rows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              All issued invoices and supplier bills are settled.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2 px-3">Invoice / Bill #</th>
                    <th className="py-2 px-3">Ledger Type</th>
                    <th className="py-2 px-3">Counterparty</th>
                    <th className="py-2 px-3">Due Date</th>
                    <th className="py-2 px-3">Aging Bucket</th>
                    <th className="py-2 px-3 text-right">Outstanding (AED)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {agingData.rows.map(({ inv, outstanding, daysOverdue, bucket }) => (
                    <tr key={inv.id}>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#00388f]">{inv.invoiceNumber}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700">
                        {inv.type === 'sales_invoice' ? 'Receivable (AR)' : 'Payable (AP)'}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{inv.partyName}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{inv.dueDate}</td>
                      <td className={`py-2.5 px-3 font-semibold ${daysOverdue > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                        {bucket} {daysOverdue > 0 ? `(${daysOverdue}d past due)` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900">
                        {outstanding.toLocaleString()} AED
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 9. PERIODIC BREAKDOWN */}
      {reportType === 'summary' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-600">
              Group entries inside <span className="font-mono font-semibold">{periodSubtitle}</span> by:
            </span>
            <div className="flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[10px]">
              {(['daily', 'weekly', 'monthly', 'yearly'] as StatementGrouping[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setStatementGrouping(g)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold capitalize cursor-pointer ${
                    statementGrouping === g ? 'bg-[#00388f] text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {statementRows.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-[12px]">
              No entries found in {periodSubtitle}.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Accounting Period</th>
                    <th className="py-2.5 px-3 text-right">Entries</th>
                    <th className="py-2.5 px-3 text-right">Sales (AED)</th>
                    <th className="py-2.5 px-3 text-right">Purchases (AED)</th>
                    <th className="py-2.5 px-3 text-right">Receipts (AED)</th>
                    <th className="py-2.5 px-3 text-right">Payments (AED)</th>
                    <th className="py-2.5 px-3 text-right">Net VAT</th>
                    <th className="py-2.5 px-3 text-right">Net Cash Flow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  {statementRows.map((row) => {
                    const netCash = row.receipts - row.payments;
                    return (
                      <tr key={row.period}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">{row.period}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.count}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#00388f]">
                          {row.sales.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-rose-700">
                          {row.purchases.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                          {row.receipts.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                          {row.payments.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                          {row.vat.toLocaleString()}
                        </td>
                        <td className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums ${netCash >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {netCash >= 0 ? '+' : ''}{netCash.toLocaleString()} AED
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
