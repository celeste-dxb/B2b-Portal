import React, { useState, useMemo } from 'react';
import {
  Plus,
  BookOpen,
  Scale,
  Landmark,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  RotateCcw,
  Trash2,
  X,
  Download
} from 'lucide-react';
import {
  AccountClass,
  AccountingTransaction,
  ChartOfAccount,
  JournalEntry,
  JournalEntryLine
} from '../../../types';
import { computeTrialBalance } from './accountingUtils';

interface JournalEntriesPanelProps {
  journalEntries: JournalEntry[];
  chartOfAccounts: ChartOfAccount[];
  isAccountant: boolean;
  defaultDate: string;
  periodSubtitle?: string;
  periodFileSlug?: string;
  isDateInPeriod: (dateStr: string) => boolean;
  onDownloadCsv?: (filename: string, headers: string[], rows: (string | number)[][]) => void;
  onPostJournalEntry: (entry: {
    date: string;
    memo: string;
    reference?: string;
    lines: Omit<JournalEntryLine, 'id'>[];
  }) => { ok: boolean; error?: string; voucher?: JournalEntry };
  onReverseJournalEntry: (id: string, reason: string) => { ok: boolean; error?: string };
  onNotify: (msg: string, tone?: 'info' | 'warning') => void;
}

export const JournalEntriesPanel: React.FC<JournalEntriesPanelProps> = ({
  journalEntries,
  chartOfAccounts,
  isAccountant,
  defaultDate,
  periodSubtitle = 'Active Period',
  periodFileSlug = 'period',
  isDateInPeriod,
  onDownloadCsv,
  onPostJournalEntry,
  onReverseJournalEntry,
  onNotify
}) => {
  const [isJvModalOpen, setIsJvModalOpen] = useState(false);
  const [jvDate, setJvDate] = useState(defaultDate);
  const [jvMemo, setJvMemo] = useState('');
  const [jvRef, setJvRef] = useState('');
  const [jvLines, setJvLines] = useState<
    { accountCode: string; debitAED: number; creditAED: number; memo: string }[]
  >([
    { accountCode: '6030', debitAED: 0, creditAED: 0, memo: '' },
    { accountCode: '1020', debitAED: 0, creditAED: 0, memo: '' }
  ]);
  const [reversingId, setReversingId] = useState<string | null>(null);
  const [reverseReason, setReverseReason] = useState('');

  const visibleEntries = useMemo(
    () =>
      journalEntries
        .filter((j) => isDateInPeriod(j.date))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [journalEntries, isDateInPeriod]
  );

  const activeAccounts = useMemo(
    () => chartOfAccounts.filter((a) => a.active),
    [chartOfAccounts]
  );

  const totalDraftDebit = useMemo(
    () => Math.round(jvLines.reduce((s, l) => s + (Number(l.debitAED) || 0), 0) * 100) / 100,
    [jvLines]
  );
  const totalDraftCredit = useMemo(
    () => Math.round(jvLines.reduce((s, l) => s + (Number(l.creditAED) || 0), 0) * 100) / 100,
    [jvLines]
  );
  const isDraftBalanced = totalDraftDebit > 0 && Math.abs(totalDraftDebit - totalDraftCredit) < 0.01;

  const handleSubmitJv = (e: React.FormEvent) => {
    e.preventDefault();
    const mappedLines: Omit<JournalEntryLine, 'id'>[] = jvLines
      .filter((l) => (Number(l.debitAED) || 0) > 0 || (Number(l.creditAED) || 0) > 0)
      .map((l) => {
        const acc = chartOfAccounts.find((a) => a.code === l.accountCode);
        return {
          accountCode: l.accountCode,
          accountName: acc?.name || 'Account',
          accountClass: acc?.accountClass || 'Expense',
          debitAED: Number(l.debitAED) || 0,
          creditAED: Number(l.creditAED) || 0,
          memo: l.memo.trim() || undefined
        };
      });

    const res = onPostJournalEntry({
      date: jvDate,
      memo: jvMemo,
      reference: jvRef,
      lines: mappedLines
    });

    if (!res.ok) {
      onNotify(res.error || 'Could not post journal entry.', 'warning');
      return;
    }

    onNotify(`Posted balanced journal voucher ${res.voucher?.voucherNo} (AED ${totalDraftDebit.toLocaleString()}).`);
    setIsJvModalOpen(false);
    setJvMemo('');
    setJvRef('');
    setJvLines([
      { accountCode: '6030', debitAED: 0, creditAED: 0, memo: '' },
      { accountCode: '1020', debitAED: 0, creditAED: 0, memo: '' }
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Double-Entry Journal Vouchers
          </h2>
          <p className="text-xs text-slate-500">
            Manual adjusting entries, accruals, depreciation, bank transfers, and period-end adjustments (Debits must equal Credits).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onDownloadCsv && (
            <button
              type="button"
              onClick={() => {
                const headers = ['Voucher #', 'Date', 'Reference', 'Status', 'Memo', 'Account Code', 'Account Name', 'Debit AED', 'Credit AED'];
                const rows: (string | number)[][] = [];
                visibleEntries.forEach((jv) => {
                  jv.lines.forEach((line) => {
                    rows.push([
                      jv.voucherNo,
                      jv.date,
                      `"${(jv.reference || '').replace(/"/g, '""')}"`,
                      jv.status,
                      `"${jv.memo.replace(/"/g, '""')}"`,
                      line.accountCode,
                      `"${line.accountName.replace(/"/g, '""')}"`,
                      line.debitAED.toFixed(2),
                      line.creditAED.toFixed(2)
                    ]);
                  });
                });
                onDownloadCsv(`celeste-journals-${periodFileSlug}.csv`, headers, rows);
                onNotify(`Exported ${visibleEntries.length} journal voucher(s) (${periodSubtitle}).`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Export CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!isAccountant) {
                onNotify(
                  'Only the In-House Accountant can post adjusting journal entries. Use "Switch to Accountant" above.',
                  'warning'
                );
                return;
              }
              setJvDate(defaultDate);
              setIsJvModalOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-xs font-semibold transition-colors whitespace-nowrap ${
              isAccountant
                ? 'bg-[#00388f] hover:bg-[#002a6e] text-white cursor-pointer'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            {isAccountant ? (
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
            ) : (
              <Lock className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>New Journal Entry</span>
          </button>
        </div>
      </div>

      {visibleEntries.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-[12px] text-xs text-slate-500">
          No journal vouchers recorded inside the active period.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-[12px] overflow-hidden">
          {visibleEntries.map((jv) => (
            <div key={jv.id} className="p-4 bg-white space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#00388f]">{jv.voucherNo}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono text-slate-700 tabular-nums">{jv.date}</span>
                    {jv.reference && (
                      <>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="font-mono text-slate-500">Ref: {jv.reference}</span>
                      </>
                    )}
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        jv.status === 'Posted' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {jv.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-slate-900">{jv.memo}</p>
                  <p className="text-[11px] text-slate-500">
                    Posted by {jv.createdBy} · {jv.createdAt}
                    {jv.reversedAt && ` · Reversed ${jv.reversedAt} by ${jv.reversedBy} (${jv.reversalReason})`}
                  </p>
                </div>

                {jv.status === 'Posted' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAccountant) {
                        onNotify('Only the In-House Accountant can reverse journal entries.', 'warning');
                        return;
                      }
                      setReversingId(jv.id);
                      setReverseReason('');
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border text-[11px] font-semibold ${
                      isAccountant
                        ? 'border-slate-200 text-slate-700 hover:bg-[#f4f5f8] cursor-pointer'
                        : 'border-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Reverse</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                    <tr>
                      <th className="py-1.5 px-3">Account</th>
                      <th className="py-1.5 px-3">Class</th>
                      <th className="py-1.5 px-3">Line Memo</th>
                      <th className="py-1.5 px-3 text-right">Debit (AED)</th>
                      <th className="py-1.5 px-3 text-right">Credit (AED)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {jv.lines.map((line) => (
                      <tr key={line.id} className={jv.status === 'Reversed' ? 'opacity-50 line-through' : ''}>
                        <td className="py-2 px-3 font-medium text-slate-900">
                          <span className="font-mono text-slate-500 mr-2">{line.accountCode}</span>
                          <span>{line.accountName}</span>
                        </td>
                        <td className="py-2 px-3 text-slate-500">{line.accountClass}</td>
                        <td className="py-2 px-3 text-slate-600">{line.memo || '—'}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                          {line.debitAED > 0 ? line.debitAED.toLocaleString() : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900">
                          {line.creditAED > 0 ? line.creditAED.toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reverse Voucher Confirmation Modal */}
      {reversingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">Reverse Journal Voucher</h3>
              <button type="button" onClick={() => setReversingId(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="text-slate-600">
              Reversing marks this voucher as Reversed and excludes it from the Trial Balance and Financial Statements while keeping the audit log intact.
            </p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reason for Reversal</label>
              <input
                type="text"
                required
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g. Posted to wrong accrual period"
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setReversingId(null)}
                className="px-4 py-2 text-slate-600 rounded-[8px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = onReverseJournalEntry(reversingId, reverseReason);
                  if (!res.ok) {
                    onNotify(res.error || 'Could not reverse entry.', 'warning');
                    return;
                  }
                  onNotify('Journal voucher reversed.');
                  setReversingId(null);
                }}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white rounded-[8px] font-semibold cursor-pointer"
              >
                Confirm Reversal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post New Balanced Journal Entry Modal */}
      {isJvModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl p-6 space-y-5 my-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00388f]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                  <span>Double-Entry General Ledger Voucher</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">Post Balanced Journal Entry</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsJvModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmitJv} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Posting Date</label>
                  <input
                    type="date"
                    required
                    value={jvDate}
                    onChange={(e) => setJvDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Reference / Document # (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. ADJ-NOV-2026"
                    value={jvRef}
                    onChange={(e) => setJvRef(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Journal Narration / Memo</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Record monthly vessel depreciation / Reclassify expense"
                  value={jvMemo}
                  onChange={(e) => setJvMemo(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Debit & Credit Lines</span>
                  <button
                    type="button"
                    onClick={() =>
                      setJvLines((prev) => [
                        ...prev,
                        { accountCode: activeAccounts[0]?.code || '1020', debitAED: 0, creditAED: 0, memo: '' }
                      ])
                    }
                    className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>

                <div className="space-y-2">
                  {jvLines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <select
                        value={line.accountCode}
                        onChange={(e) =>
                          setJvLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, accountCode: e.target.value } : it))
                          )
                        }
                        className="col-span-5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      >
                        {activeAccounts.map((acc) => (
                          <option key={acc.id} value={acc.code}>
                            {acc.code} · {acc.name} ({acc.accountClass})
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Line memo"
                        value={line.memo}
                        onChange={(e) =>
                          setJvLines((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, memo: e.target.value } : it))
                          )
                        }
                        className="col-span-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Debit"
                        value={line.debitAED || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setJvLines((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, debitAED: val, creditAED: val > 0 ? 0 : it.creditAED } : it
                            )
                          );
                        }}
                        className="col-span-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Credit"
                        value={line.creditAED || ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setJvLines((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, creditAED: val, debitAED: val > 0 ? 0 : it.debitAED } : it
                            )
                          );
                        }}
                        className="col-span-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        disabled={jvLines.length <= 2}
                        onClick={() => setJvLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 p-1.5 text-slate-400 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="text-slate-600">
                  Total Debits: <strong className="text-slate-900">AED {totalDraftDebit.toLocaleString()}</strong> ·
                  Total Credits: <strong className="text-slate-900">AED {totalDraftCredit.toLocaleString()}</strong>
                </span>
                <span className={`font-bold ${isDraftBalanced ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {isDraftBalanced
                    ? 'Balanced (AED 0.00 difference)'
                    : `Out of Balance by AED ${Math.abs(totalDraftDebit - totalDraftCredit).toLocaleString()}`}
                </span>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsJvModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isDraftBalanced}
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Post Balanced Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface ChartOfAccountsPanelProps {
  chartOfAccounts: ChartOfAccount[];
  allTransactions: AccountingTransaction[];
  journalEntries: JournalEntry[];
  isAccountant: boolean;
  onAddAccount: (
    account: Omit<ChartOfAccount, 'id'>
  ) => { ok: boolean; error?: string; account?: ChartOfAccount };
  onToggleActive: (id: string) => { ok: boolean; error?: string };
  onNotify: (msg: string, tone?: 'info' | 'warning') => void;
}

export const ChartOfAccountsPanel: React.FC<ChartOfAccountsPanelProps> = ({
  chartOfAccounts,
  allTransactions,
  journalEntries,
  isAccountant,
  onAddAccount,
  onToggleActive,
  onNotify
}) => {
  const [classFilter, setClassFilter] = useState<'All' | AccountClass>('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [accountClass, setAccountClass] = useState<AccountClass>('Expense');
  const [openingBalance, setOpeningBalance] = useState('0');
  const [desc, setDesc] = useState('');

  const trialRows = useMemo(
    () => computeTrialBalance(chartOfAccounts, allTransactions, journalEntries, true),
    [chartOfAccounts, allTransactions, journalEntries]
  );

  const visibleRows = useMemo(
    () =>
      trialRows.filter((row) =>
        classFilter === 'All' ? true : row.account.accountClass === classFilter
      ),
    [trialRows, classFilter]
  );

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const normalBalance =
      accountClass === 'Asset' || accountClass === 'Expense' ? 'Debit' : 'Credit';
    const res = onAddAccount({
      code,
      name,
      accountClass,
      normalBalance,
      openingBalanceAED: Math.max(0, parseFloat(openingBalance) || 0),
      active: true,
      description: desc.trim() || undefined
    });
    if (!res.ok) {
      onNotify(res.error || 'Could not add account.', 'warning');
      return;
    }
    onNotify(`Added ledger account ${res.account?.code} · ${res.account?.name}.`);
    setIsAddModalOpen(false);
    setCode('');
    setName('');
    setOpeningBalance('0');
    setDesc('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Chart of Accounts (UAE / IFRS Ledger Structure)
          </h2>
          <p className="text-xs text-slate-500">
            Live balances computed from Opening Balances, Transactions, and Posted Journal Vouchers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!isAccountant) {
              onNotify('Only the In-House Accountant can create or archive Chart of Accounts entries.', 'warning');
              return;
            }
            setIsAddModalOpen(true);
          }}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] text-xs font-semibold whitespace-nowrap ${
            isAccountant
              ? 'bg-[#00388f] hover:bg-[#002a6e] text-white cursor-pointer'
              : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
          }`}
        >
          {isAccountant ? (
            <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
          ) : (
            <Lock className="w-4 h-4" strokeWidth={1.75} />
          )}
          <span>Add Ledger Account</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', 'Asset', 'Liability', 'Equity', 'Revenue', 'Expense'] as ('All' | AccountClass)[]).map(
          (cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setClassFilter(cls)}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border cursor-pointer ${
                classFilter === cls
                  ? 'bg-[#00388f] text-white border-[#00388f]'
                  : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              {cls}
            </button>
          )
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Code</th>
              <th className="py-2.5 px-3">Account Name & Description</th>
              <th className="py-2.5 px-3">Class</th>
              <th className="py-2.5 px-3">Normal</th>
              <th className="py-2.5 px-3 text-right">Opening (AED)</th>
              <th className="py-2.5 px-3 text-right">Activity Dr / Cr</th>
              <th className="py-2.5 px-3 text-right">Current Balance</th>
              <th className="py-2.5 px-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visibleRows.map(({ account, periodDebit, periodCredit, netBalance }) => (
              <tr key={account.id} className={!account.active ? 'opacity-50' : ''}>
                <td className="py-2.5 px-3 font-mono font-bold text-[#00388f] whitespace-nowrap">
                  {account.code}
                </td>
                <td className="py-2.5 px-3">
                  <span className="font-semibold text-slate-900 block">{account.name}</span>
                  {account.description && (
                    <span className="text-[11px] text-slate-500">{account.description}</span>
                  )}
                </td>
                <td className="py-2.5 px-3 text-slate-700 font-medium">{account.accountClass}</td>
                <td className="py-2.5 px-3 text-slate-500">{account.normalBalance}</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                  {account.openingBalanceAED.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                  Dr {periodDebit.toLocaleString()} / Cr {periodCredit.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-slate-900 whitespace-nowrap">
                  AED {netBalance.toLocaleString()}
                </td>
                <td className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    disabled={Boolean(account.isSystem)}
                    onClick={() => {
                      const res = onToggleActive(account.id);
                      if (!res.ok) onNotify(res.error || 'Action restricted.', 'warning');
                    }}
                    className={`text-[11px] font-semibold ${
                      account.isSystem
                        ? 'text-slate-400 cursor-default'
                        : isAccountant
                        ? 'text-[#00388f] hover:underline cursor-pointer'
                        : 'text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {account.isSystem ? 'Core' : account.active ? 'Active' : 'Archived'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-1.5 text-slate-900 font-bold text-sm">
                <BookOpen className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Add Chart of Accounts Ledger</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 6040"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Class</label>
                  <select
                    value={accountClass}
                    onChange={(e) => setAccountClass(e.target.value as AccountClass)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Asset">Asset</option>
                    <option value="Liability">Liability</option>
                    <option value="Equity">Equity</option>
                    <option value="Revenue">Revenue</option>
                    <option value="Expense">Expense</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Digital Marketing & Google Ads"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Opening Balance (AED)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="Usage guidelines for bookkeeping"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-slate-600 rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface BankReconciliationPanelProps {
  transactions: AccountingTransaction[];
  chartOfAccounts: ChartOfAccount[];
  isAccountant: boolean;
  periodSubtitle?: string;
  periodFileSlug?: string;
  onDownloadCsv?: (filename: string, headers: string[], rows: (string | number)[][]) => void;
  onToggleReconciled: (id: string) => { ok: boolean; error?: string };
  onNotify: (msg: string, tone?: 'info' | 'warning') => void;
}

export const BankReconciliationPanel: React.FC<BankReconciliationPanelProps> = ({
  transactions,
  chartOfAccounts,
  isAccountant,
  periodSubtitle = 'Active Period',
  periodFileSlug = 'period',
  onDownloadCsv,
  onToggleReconciled,
  onNotify
}) => {
  const [accountFilter, setAccountFilter] = useState<'all' | 'bank' | 'gateway' | 'cash'>('bank');
  const [reconFilter, setReconFilter] = useState<'all' | 'unreconciled' | 'reconciled'>('all');
  const [statementBalanceInput, setStatementBalanceInput] = useState<string>('');

  const cashAccountItems = useMemo(() => {
    return transactions
      .filter((tx) => tx.status !== 'Cancelled' && tx.paymentMethod !== 'B2B Credit')
      .filter((tx) => {
        if (accountFilter === 'bank') {
          return tx.paymentMethod === 'Bank Transfer' || tx.paymentMethod === 'Cheque';
        }
        if (accountFilter === 'gateway') return tx.paymentMethod === 'Card / Gateway';
        if (accountFilter === 'cash') return tx.paymentMethod === 'Cash';
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, accountFilter]);

  const openingForAccount = useMemo(() => {
    const getOp = (c: string) => chartOfAccounts.find((a) => a.code === c)?.openingBalanceAED || 0;
    if (accountFilter === 'bank') return getOp('1020');
    if (accountFilter === 'gateway') return getOp('1030');
    if (accountFilter === 'cash') return getOp('1010');
    return getOp('1010') + getOp('1020') + getOp('1030');
  }, [chartOfAccounts, accountFilter]);

  const metrics = useMemo(() => {
    let bookDelta = 0;
    let reconciledDelta = 0;
    let unreconciledCount = 0;

    cashAccountItems.forEach((tx) => {
      const signed = tx.type === 'sale' || tx.type === 'receipt' ? tx.totalAED : -tx.totalAED;
      bookDelta += signed;
      if (tx.reconciled) {
        reconciledDelta += signed;
      } else {
        unreconciledCount += 1;
      }
    });

    const bookBalance = Math.round((openingForAccount + bookDelta) * 100) / 100;
    const reconciledBalance = Math.round((openingForAccount + reconciledDelta) * 100) / 100;
    const statementBalance = statementBalanceInput.trim() === '' ? bookBalance : parseFloat(statementBalanceInput) || 0;
    const variance = Math.round((statementBalance - reconciledBalance) * 100) / 100;

    return { bookBalance, reconciledBalance, statementBalance, variance, unreconciledCount };
  }, [cashAccountItems, openingForAccount, statementBalanceInput]);

  const visibleRows = useMemo(
    () =>
      cashAccountItems.filter((tx) => {
        if (reconFilter === 'reconciled') return Boolean(tx.reconciled);
        if (reconFilter === 'unreconciled') return !tx.reconciled;
        return true;
      }),
    [cashAccountItems, reconFilter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Bank, Card Gateway & Cash Reconciliation
          </h2>
          <p className="text-xs text-slate-500">
            Match bank statement closing balances against cashbook postings and lock verified entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px]">
          {(
            [
              { id: 'bank', label: 'ENBD Bank & Cheque' },
              { id: 'gateway', label: 'Card / Stripe Gateway' },
              { id: 'cash', label: 'Petty Cash Desk' },
              { id: 'all', label: 'All Cash Accounts' }
            ] as { id: 'all' | 'bank' | 'gateway' | 'cash'; label: string }[]
          ).map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => setAccountFilter(acc.id)}
              className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold cursor-pointer ${
                accountFilter === acc.id
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {acc.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column Reconciliation Verification Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] p-4 bg-[#f4f5f8]/60">
        <div className="py-1 sm:pr-4 space-y-0.5">
          <span className="text-[11px] text-slate-500 block">Ledger Book Balance</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
            AED {metrics.bookBalance.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block font-mono">
            Opening: AED {openingForAccount.toLocaleString()}
          </span>
        </div>

        <div className="py-1 sm:px-4 space-y-0.5">
          <span className="text-[11px] text-slate-500 block">Reconciled Balance</span>
          <span className="text-lg font-bold font-mono tabular-nums text-emerald-700">
            AED {metrics.reconciledBalance.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block">
            {metrics.unreconciledCount} item(s) awaiting tick
          </span>
        </div>

        <div className="py-1 sm:px-4 space-y-1">
          <label className="text-[11px] text-slate-500 block">Bank Statement Closing (AED)</label>
          <input
            type="number"
            step="0.01"
            placeholder={metrics.bookBalance.toString()}
            value={statementBalanceInput}
            onChange={(e) => setStatementBalanceInput(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-[8px] px-2.5 py-1 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00388f]"
          />
        </div>

        <div className="py-1 sm:pl-4 space-y-0.5">
          <span className="text-[11px] text-slate-500 block">Statement Variance</span>
          <span
            className={`text-lg font-bold font-mono tabular-nums flex items-center gap-1.5 ${
              Math.abs(metrics.variance) < 0.01 ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            <Scale className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span>AED {metrics.variance.toLocaleString()}</span>
          </span>
          <span className="text-[11px] text-slate-500 block">
            {Math.abs(metrics.variance) < 0.01 ? 'Statement Matches' : 'Reconcile pending items'}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5">
          {(['all', 'unreconciled', 'reconciled'] as const).map((rf) => (
            <button
              key={rf}
              type="button"
              onClick={() => setReconFilter(rf)}
              className={`px-3 py-1 rounded-[8px] border font-semibold capitalize cursor-pointer ${
                reconFilter === rf
                  ? 'bg-[#00388f] text-white border-[#00388f]'
                  : 'bg-[#f4f5f8] text-slate-700 border-slate-200'
              }`}
            >
              {rf}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-slate-500 flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
            <span>{visibleRows.length} cash/bank item(s)</span>
          </span>
          {onDownloadCsv && (
            <button
              type="button"
              onClick={() => {
                const headers = ['Date', 'Ref No', 'Counterparty', 'Description', 'Channel', 'Type', 'Movement AED', 'Reconciled', 'Reconciled Date'];
                const rows = visibleRows.map((tx) => {
                  const signed = tx.type === 'sale' || tx.type === 'receipt' ? tx.totalAED : -tx.totalAED;
                  return [
                    tx.date,
                    tx.refNo,
                    `"${tx.partyName.replace(/"/g, '""')}"`,
                    `"${tx.description.replace(/"/g, '""')}"`,
                    tx.paymentMethod,
                    tx.type.toUpperCase(),
                    signed.toFixed(2),
                    tx.reconciled ? 'Yes' : 'No',
                    tx.reconciledAt || ''
                  ];
                });
                onDownloadCsv(`celeste-bank-reconciliation-${accountFilter}-${periodFileSlug}.csv`, headers, rows);
                onNotify(`Exported reconciliation schedule (${periodSubtitle}).`);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
              <span>Export CSV</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Date / Ref #</th>
              <th className="py-2.5 px-3">Counterparty & Description</th>
              <th className="py-2.5 px-3">Channel</th>
              <th className="py-2.5 px-3 text-right">Movement (AED)</th>
              <th className="py-2.5 px-3">Reconciliation Stamp</th>
              <th className="py-2.5 px-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visibleRows.map((tx) => {
              const isIn = tx.type === 'sale' || tx.type === 'receipt';
              return (
                <tr key={tx.id}>
                  <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                    <span className="text-slate-900 font-semibold block">{tx.date}</span>
                    <span className="text-[11px] text-slate-500">{tx.refNo}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-slate-900 block">{tx.partyName}</span>
                    <span className="text-[11px] text-slate-500">{tx.description}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{tx.paymentMethod}</td>
                  <td
                    className={`py-2.5 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                      isIn ? 'text-emerald-700' : 'text-slate-900'
                    }`}
                  >
                    {isIn ? '+' : '−'} {tx.totalAED.toLocaleString()} AED
                  </td>
                  <td className="py-2.5 px-3 text-[11px] whitespace-nowrap">
                    {tx.reconciled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Verified {tx.reconciledAt}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Unreconciled</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        const res = onToggleReconciled(tx.id);
                        if (!res.ok) {
                          onNotify(res.error || 'Accountant authorization required.', 'warning');
                        }
                      }}
                      className={`px-3 py-1 rounded-[8px] text-[11px] font-semibold border transition-colors ${
                        !isAccountant
                          ? 'border-slate-200 text-slate-400 cursor-not-allowed'
                          : tx.reconciled
                          ? 'border-slate-200 text-slate-700 hover:bg-[#f4f5f8] cursor-pointer'
                          : 'bg-[#00388f] border-[#00388f] text-white hover:bg-[#002a6e] cursor-pointer'
                      }`}
                    >
                      {tx.reconciled ? 'Unmark' : 'Reconcile'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
