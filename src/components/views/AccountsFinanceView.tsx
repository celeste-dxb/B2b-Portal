import React, { useState, useMemo } from 'react';
import {
  Calculator,
  Plus,
  Download,
  Search,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Printer,
  X,
  RefreshCw,
  Calendar,
  Receipt,
  Pencil,
  Lock,
  ShieldCheck,
  History
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  AccountingTransaction,
  AccountingTransactionType,
  AccountingTransactionStatus,
  AccountingPaymentMethod,
  AccountingInvoice,
  AccountingInvoiceType,
  AccountingInvoiceStatus,
  AccountingInvoiceItem
} from '../../types';
import {
  JournalEntriesPanel,
  ChartOfAccountsPanel,
  BankReconciliationPanel
} from './accounts/AccountsLedgersPanels';
import { AccountsReportsPanel } from './accounts/AccountsReportsPanel';
import { FromDateToDateBar, normalizeDateRange } from '../common/FromDateToDateBar';

type PeriodScope = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom' | 'all';
type FinanceTab =
  | 'ledger'
  | 'invoices'
  | 'journals'
  | 'coa'
  | 'reconciliation'
  | 'reports';

const CATEGORY_PRESETS: Record<AccountingTransactionType, string[]> = {
  sale: [
    'Cruise Ticket Sales',
    'Private Yacht Charter',
    'Sunset Catamaran',
    'Holiday Home Suites',
    'Combo Packages',
    'Cruise & Tour Bookings'
  ],
  purchase: [
    'Hotel Catering Supply',
    'Marine Fuel & Diesel',
    'Marina Berth & Docking',
    'Vessel Maintenance',
    'Office & Admin'
  ],
  receipt: [
    'B2B Partner Settlement',
    'OTA Channel Payout',
    'Card Gateway Settlement',
    'Walk-in Cash Deposit',
    'Invoice Receipt Settlement'
  ],
  payment: [
    'Vendor Bill Payment',
    'Staff Payroll & Crew',
    'Entertainment & Crew',
    'UAE FTA VAT Payment',
    'Refund Issued'
  ]
};

export const AccountsFinanceView: React.FC = () => {
  const {
    accountingTransactions,
    addAccountingTransaction,
    correctAccountingTransaction,
    updateAccountingTransactionStatus,
    toggleTransactionReconciled,
    deleteAccountingTransaction,
    accountingInvoices,
    addAccountingInvoice,
    correctAccountingInvoice,
    recordInvoicePayment,
    deleteAccountingInvoice,
    chartOfAccounts,
    addChartOfAccount,
    toggleChartOfAccountActive,
    journalEntries,
    postJournalEntry,
    reverseJournalEntry,
    booksClosedThrough,
    updateBooksClosedThrough,
    reservations,
    whiteLabel,
    currentUser,
    isAccountant,
    loginAs
  } = useCeleste();

  const todayIso = new Date().toISOString().split('T')[0];
  const nextWeekIso = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

  // Period & Navigation State
  const [periodScope, setPeriodScope] = useState<PeriodScope>('monthly');
  const [referenceDate, setReferenceDate] = useState<string>('2026-11-17');
  const [referenceMonth, setReferenceMonth] = useState<string>('2026-11');
  const [referenceYear, setReferenceYear] = useState<string>('2026');
  const [customStartDate, setCustomStartDate] = useState<string>('2026-09-01');
  const [customEndDate, setCustomEndDate] = useState<string>(todayIso);
  const [activeTab, setActiveTab] = useState<FinanceTab>('ledger');

  // Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | AccountingTransactionType>('all');
  const [txStatusFilter, setTxStatusFilter] = useState<'all' | AccountingTransactionStatus>('all');
  const [invTypeFilter, setInvTypeFilter] = useState<'all' | AccountingInvoiceType>('all');

  // Modals & Feedback
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isInvModalOpen, setIsInvModalOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<AccountingInvoice | null>(null);
  const [settlingInvoice, setSettlingInvoice] = useState<AccountingInvoice | null>(null);
  const [settleAmount, setSettleAmount] = useState<string>('');
  const [settleMethod, setSettleMethod] = useState<AccountingPaymentMethod>('Bank Transfer');
  const [settleDate, setSettleDate] = useState<string>(todayIso);

  const [isPeriodLockEditing, setIsPeriodLockEditing] = useState(false);
  const [periodLockDraft, setPeriodLockDraft] = useState<string>(booksClosedThrough);
  const { notify } = useNotification();

  // Accountant Transaction Correction Modal State
  const [editingTx, setEditingTx] = useState<AccountingTransaction | null>(null);
  const [editTxType, setEditTxType] = useState<AccountingTransactionType>('sale');
  const [editTxDate, setEditTxDate] = useState<string>('2026-11-17');
  const [editTxCategory, setEditTxCategory] = useState<string>('');
  const [editTxParty, setEditTxParty] = useState<string>('');
  const [editTxDesc, setEditTxDesc] = useState<string>('');
  const [editTxMethod, setEditTxMethod] = useState<AccountingPaymentMethod>('Bank Transfer');
  const [editTxSubtotal, setEditTxSubtotal] = useState<string>('0');
  const [editTxVat, setEditTxVat] = useState<string>('0');
  const [editTxStatus, setEditTxStatus] = useState<AccountingTransactionStatus>('Cleared');
  const [editTxNotes, setEditTxNotes] = useState<string>('');
  const [editTxReason, setEditTxReason] = useState<string>('');

  // Accountant Invoice Correction Modal State
  const [editingInv, setEditingInv] = useState<AccountingInvoice | null>(null);
  const [editInvType, setEditInvType] = useState<AccountingInvoiceType>('sales_invoice');
  const [editInvIssueDate, setEditInvIssueDate] = useState<string>('2026-11-17');
  const [editInvDueDate, setEditInvDueDate] = useState<string>('2026-11-24');
  const [editInvParty, setEditInvParty] = useState<string>('');
  const [editInvEmail, setEditInvEmail] = useState<string>('');
  const [editInvTrn, setEditInvTrn] = useState<string>('');
  const [editInvCategory, setEditInvCategory] = useState<string>('');
  const [editInvStatus, setEditInvStatus] = useState<AccountingInvoiceStatus>('Pending');
  const [editInvPaidAmount, setEditInvPaidAmount] = useState<string>('0');
  const [editInvNotes, setEditInvNotes] = useState<string>('');
  const [editInvItems, setEditInvItems] = useState<AccountingInvoiceItem[]>([]);
  const [editInvReason, setEditInvReason] = useState<string>('');

  // New Transaction Form State
  const [txType, setTxType] = useState<AccountingTransactionType>('sale');
  const [txDate, setTxDate] = useState<string>(todayIso);
  const [txCategory, setTxCategory] = useState<string>(CATEGORY_PRESETS.sale[0]);
  const [txParty, setTxParty] = useState<string>('');
  const [txDesc, setTxDesc] = useState<string>('');
  const [txMethod, setTxMethod] = useState<AccountingPaymentMethod>('Bank Transfer');
  const [txAmount, setTxAmount] = useState<string>('');
  const [txApplyVat, setTxApplyVat] = useState<boolean>(true);
  const [txStatus, setTxStatus] = useState<'Cleared' | 'Pending'>('Cleared');

  // New Invoice / Bill Form State
  const [invType, setInvType] = useState<AccountingInvoiceType>('sales_invoice');
  const [invIssueDate, setInvIssueDate] = useState<string>(todayIso);
  const [invDueDate, setInvDueDate] = useState<string>(nextWeekIso);
  const [invParty, setInvParty] = useState<string>('');
  const [invEmail, setInvEmail] = useState<string>('');
  const [invTrn, setInvTrn] = useState<string>('');
  const [invCategory, setInvCategory] = useState<string>('Cruise Ticket Sales');
  const [invStatus, setInvStatus] = useState<'Pending' | 'Paid' | 'Draft'>('Pending');
  const [invNotes, setInvNotes] = useState<string>('');
  const [invItems, setInvItems] = useState<AccountingInvoiceItem[]>([
    { description: 'Dubai Marina Luxury Dinner Cruise Charter', qty: 1, unitPriceAED: 2500 }
  ]);

  const showToast = (msg: string, tone: 'info' | 'warning' = 'info') => {
    notify({
      message: msg,
      severity: tone === 'warning' ? 'warning' : 'success'
    });
  };

  // Available Years for Yearly Selector
  const availableYears = useMemo(() => {
    const years = new Set<string>(['2024', '2025', '2026', '2027']);
    accountingTransactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 4) years.add(tx.date.slice(0, 4));
    });
    accountingInvoices.forEach((inv) => {
      if (inv.issueDate && inv.issueDate.length >= 4) years.add(inv.issueDate.slice(0, 4));
    });
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [accountingTransactions, accountingInvoices]);

  // Normalized Custom Date Bounds
  const normalizedCustomBounds = useMemo(() => {
    const start = customStartDate || '2026-01-01';
    const end = customEndDate || '2026-12-31';
    return start <= end ? { start, end } : { start: end, end: start };
  }, [customStartDate, customEndDate]);

  // Resolved Weekly Window
  const weeklyBounds = useMemo(() => {
    const end = new Date(`${referenceDate}T12:00:00`);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    return {
      startStr: start.toISOString().split('T')[0],
      endStr: referenceDate
    };
  }, [referenceDate]);

  // Resolved Monthly Bounds helper (end of selected month)
  const effectiveFromToBounds = useMemo((): { from: string; to: string } => {
    if (periodScope === 'daily') {
      return { from: referenceDate, to: referenceDate };
    }
    if (periodScope === 'weekly') {
      return { from: weeklyBounds.startStr, to: weeklyBounds.endStr };
    }
    if (periodScope === 'monthly') {
      const [yrStr, moStr] = referenceMonth.split('-');
      const yr = Number(yrStr) || 2026;
      const mo = Number(moStr) || 1;
      const lastDay = String(new Date(yr, mo, 0).getDate()).padStart(2, '0');
      return { from: `${referenceMonth}-01`, to: `${referenceMonth}-${lastDay}` };
    }
    if (periodScope === 'yearly') {
      return { from: `${referenceYear}-01-01`, to: `${referenceYear}-12-31` };
    }
    if (periodScope === 'custom') {
      return { from: normalizedCustomBounds.start, to: normalizedCustomBounds.end };
    }
    return { from: '', to: '' };
  }, [periodScope, referenceDate, weeklyBounds, referenceMonth, referenceYear, normalizedCustomBounds]);

  // Helper: Check if YYYY-MM-DD falls inside active PeriodScope
  const isDateInPeriod = (dateStr: string): boolean => {
    if (!dateStr) return false;
    if (periodScope === 'all') return true;
    if (periodScope === 'daily') return dateStr === referenceDate;
    if (periodScope === 'monthly') return dateStr.startsWith(referenceMonth);
    if (periodScope === 'yearly') return dateStr.startsWith(`${referenceYear}-`);
    if (periodScope === 'custom') {
      return (
        dateStr >= normalizedCustomBounds.start &&
        dateStr <= normalizedCustomBounds.end
      );
    }
    if (periodScope === 'weekly') {
      return dateStr >= weeklyBounds.startStr && dateStr <= weeklyBounds.endStr;
    }
    return true;
  };

  // Period-filtered Transactions
  const periodTransactions = useMemo(
    () => accountingTransactions.filter((t) => isDateInPeriod(t.date)),
    [
      accountingTransactions,
      periodScope,
      referenceDate,
      referenceMonth,
      referenceYear,
      normalizedCustomBounds,
      weeklyBounds
    ]
  );

  // Visible Ledger Rows (Period + Type + Status + Search)
  const filteredTransactions = useMemo(() => {
    return periodTransactions
      .filter((t) => {
        if (txTypeFilter !== 'all' && t.type !== txTypeFilter) return false;
        if (txStatusFilter !== 'all' && t.status !== txStatusFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            t.refNo.toLowerCase().includes(q) ||
            t.partyName.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [periodTransactions, txTypeFilter, txStatusFilter, searchQuery]);

  // Visible Invoices
  const filteredInvoices = useMemo(() => {
    return accountingInvoices
      .filter((inv) => {
        if (periodScope !== 'all' && !isDateInPeriod(inv.issueDate)) return false;
        if (invTypeFilter !== 'all' && inv.type !== invTypeFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            inv.invoiceNumber.toLowerCase().includes(q) ||
            inv.partyName.toLowerCase().includes(q) ||
            inv.category.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }, [
    accountingInvoices,
    periodScope,
    referenceDate,
    referenceMonth,
    referenceYear,
    normalizedCustomBounds,
    weeklyBounds,
    invTypeFilter,
    searchQuery
  ]);

  // Financial Summary KPI Totals (AED)
  const summary = useMemo(() => {
    let sales = 0;
    let purchases = 0;
    let receipts = 0;
    let payments = 0;
    let outputVat = 0;
    let inputVat = 0;

    periodTransactions.forEach((tx) => {
      if (tx.status === 'Cancelled') return;
      if (tx.type === 'sale') {
        sales += tx.totalAED;
        outputVat += tx.vatAED;
      } else if (tx.type === 'purchase') {
        purchases += tx.totalAED;
        inputVat += tx.vatAED;
      } else if (tx.type === 'receipt') {
        receipts += tx.totalAED;
      } else if (tx.type === 'payment') {
        payments += tx.totalAED;
      }
    });

    const openReceivables = accountingInvoices
      .filter(
        (i) =>
          i.type === 'sales_invoice' &&
          i.status !== 'Paid' &&
          i.status !== 'Draft' &&
          i.status !== 'Void'
      )
      .reduce((acc, i) => acc + Math.max(0, i.totalAED - i.paidAmountAED), 0);

    const openPayables = accountingInvoices
      .filter(
        (i) =>
          i.type === 'purchase_bill' &&
          i.status !== 'Paid' &&
          i.status !== 'Draft' &&
          i.status !== 'Void'
      )
      .reduce((acc, i) => acc + Math.max(0, i.totalAED - i.paidAmountAED), 0);

    return {
      sales,
      purchases,
      receipts,
      payments,
      netCashFlow: receipts - payments,
      operatingProfit: sales - purchases,
      netVatPayable: Math.max(0, outputVat - inputVat),
      outputVat,
      inputVat,
      openReceivables,
      openPayables
    };
  }, [periodTransactions, accountingInvoices]);

  // Reservations that can be synced to Ledger (not yet synced by booking id ref)
  const unsyncedBookings = useMemo(() => {
    return reservations.filter(
      (r) =>
        r.manifestStatus !== 'Cancelled' &&
        !accountingTransactions.some((tx) => tx.description.includes(r.id))
    );
  }, [reservations, accountingTransactions]);

  const handleSyncBookingsToLedger = () => {
    if (unsyncedBookings.length === 0) return;
    const processedReservationIds = new Set<string>();
    let syncedCount = 0;

    unsyncedBookings.forEach((res) => {
      if (!res.id || processedReservationIds.has(res.id)) return;
      processedReservationIds.add(res.id);
      const gross = res.financials.grossAmountAED;
      const subtotal = Math.round((gross / 1.05) * 100) / 100;
      const vat = Math.round((gross - subtotal) * 100) / 100;
      addAccountingTransaction({
        date: res.date || referenceDate,
        type: 'sale',
        category: 'Cruise & Tour Bookings',
        partyName: res.customer?.name || res.channel,
        description: `Reservation ${res.id}: ${res.productTitle} (${res.totalGuests} Pax)`,
        paymentMethod: res.paymentStatus === 'Paid Online' ? 'Card / Gateway' : 'B2B Credit',
        subtotalAED: subtotal,
        vatAED: vat,
        totalAED: gross,
        status: res.paymentStatus === 'Paid Online' ? 'Cleared' : 'Pending',
        createdBy: currentUser?.name || 'System Sync'
      });
      syncedCount += 1;
    });
    if (syncedCount > 0) {
      showToast(`Synced ${syncedCount} booking(s) into the Accounts Ledger.`);
    }
  };

  // Open Accountant Transaction Correction Modal
  const openTransactionCorrectionModal = (tx: AccountingTransaction) => {
    if (!isAccountant) {
      showToast(
        'Corrections and changes are restricted to the In-House Accountant. Use "Switch to Accountant" above.',
        'warning'
      );
      return;
    }
    setEditingTx(tx);
    setEditTxType(tx.type);
    setEditTxDate(tx.date);
    setEditTxCategory(tx.category);
    setEditTxParty(tx.partyName);
    setEditTxDesc(tx.description);
    setEditTxMethod(tx.paymentMethod);
    setEditTxSubtotal(tx.subtotalAED.toString());
    setEditTxVat(tx.vatAED.toString());
    setEditTxStatus(tx.status);
    setEditTxNotes(tx.notes || '');
    setEditTxReason('');
  };

  const handleSubmitTransactionCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;
    const sub = parseFloat(editTxSubtotal);
    const vat = parseFloat(editTxVat);
    if (isNaN(sub) || sub < 0 || isNaN(vat) || vat < 0) {
      showToast('Please enter valid non-negative subtotal and VAT amounts.', 'warning');
      return;
    }
    const total = Math.round((sub + vat) * 100) / 100;
    const res = correctAccountingTransaction(
      editingTx.id,
      {
        type: editTxType,
        date: editTxDate,
        category: editTxCategory,
        partyName: editTxParty.trim(),
        description: editTxDesc.trim(),
        paymentMethod: editTxMethod,
        subtotalAED: Math.round(sub * 100) / 100,
        vatAED: Math.round(vat * 100) / 100,
        totalAED: total,
        status: editTxStatus,
        notes: editTxNotes.trim() || undefined
      },
      editTxReason
    );

    if (!res.ok) {
      showToast(res.error || 'Correction could not be applied.', 'warning');
      return;
    }

    showToast(
      `Applied accountant correction to ${editingTx.refNo} (New Total: AED ${total.toLocaleString()}).`
    );
    setEditingTx(null);
  };

  // Open Accountant Invoice Correction Modal
  const openInvoiceCorrectionModal = (inv: AccountingInvoice) => {
    if (!isAccountant) {
      showToast(
        'Invoice corrections are restricted to the In-House Accountant. Use "Switch to Accountant" above.',
        'warning'
      );
      return;
    }
    setEditingInv(inv);
    setEditInvType(inv.type);
    setEditInvIssueDate(inv.issueDate);
    setEditInvDueDate(inv.dueDate);
    setEditInvParty(inv.partyName);
    setEditInvEmail(inv.partyEmail || '');
    setEditInvTrn(inv.trn || '');
    setEditInvCategory(inv.category);
    setEditInvStatus(inv.status);
    setEditInvPaidAmount(inv.paidAmountAED.toString());
    setEditInvNotes(inv.notes || '');
    setEditInvItems(inv.items.map((it) => ({ ...it })));
    setEditInvReason('');
  };

  const handleSubmitInvoiceCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInv) return;
    const cleanItems = editInvItems.filter((it) => it.description.trim() && it.qty > 0);
    if (cleanItems.length === 0) {
      showToast('At least one valid line item is required.', 'warning');
      return;
    }
    const subtotal =
      Math.round(cleanItems.reduce((s, it) => s + it.qty * it.unitPriceAED, 0) * 100) / 100;
    const vat = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + vat) * 100) / 100;
    const paid =
      editInvStatus === 'Paid'
        ? total
        : Math.min(total, Math.max(0, parseFloat(editInvPaidAmount) || 0));

    const res = correctAccountingInvoice(
      editingInv.id,
      {
        type: editInvType,
        issueDate: editInvIssueDate,
        dueDate: editInvDueDate,
        partyName: editInvParty.trim(),
        partyEmail: editInvEmail.trim() || undefined,
        trn: editInvTrn.trim() || undefined,
        category: editInvCategory,
        items: cleanItems,
        subtotalAED: subtotal,
        vatAED: vat,
        totalAED: total,
        paidAmountAED: paid,
        status: editInvStatus,
        notes: editInvNotes.trim() || undefined
      },
      editInvReason
    );

    if (!res.ok) {
      showToast(res.error || 'Invoice correction failed.', 'warning');
      return;
    }

    showToast(
      `Applied accountant correction to ${editingInv.invoiceNumber} (AED ${total.toLocaleString()}).`
    );
    setEditingInv(null);
  };

  // Partial or Full Invoice Settlement Handler
  const openSettleModal = (inv: AccountingInvoice) => {
    if (!isAccountant) {
      showToast('Only the In-House Accountant can record invoice settlements.', 'warning');
      return;
    }
    const remaining = Math.max(0, Math.round((inv.totalAED - inv.paidAmountAED) * 100) / 100);
    setSettlingInvoice(inv);
    setSettleAmount(remaining.toString());
    setSettleMethod('Bank Transfer');
    setSettleDate(referenceDate);
  };

  const handleSubmitSettlement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingInvoice) return;
    const amt = parseFloat(settleAmount);
    const res = recordInvoicePayment(settlingInvoice.id, amt, settleMethod, settleDate);
    if (!res.ok) {
      showToast(res.error || 'Could not record payment.', 'warning');
      return;
    }
    showToast(
      `Recorded AED ${amt.toLocaleString()} settlement against ${settlingInvoice.invoiceNumber}.`
    );
    setSettlingInvoice(null);
  };

  // Create Handlers
  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(txAmount);
    if (isNaN(amt) || amt <= 0 || !txParty.trim() || !txDesc.trim()) return;

    const shouldTax = txApplyVat && (txType === 'sale' || txType === 'purchase');
    const subtotal = amt;
    const vat = shouldTax ? Math.round(amt * 0.05 * 100) / 100 : 0;
    const total = Math.round((subtotal + vat) * 100) / 100;

    addAccountingTransaction({
      date: txDate,
      type: txType,
      category: txCategory,
      partyName: txParty.trim(),
      description: txDesc.trim(),
      paymentMethod: txMethod,
      subtotalAED: subtotal,
      vatAED: vat,
      totalAED: total,
      status: txStatus,
      createdBy: currentUser?.name || 'In-House Accountant'
    });

    setTxAmount('');
    setTxParty('');
    setTxDesc('');
    setIsTxModalOpen(false);
    showToast(`Recorded ${txType} entry for AED ${total.toLocaleString()}.`);
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invParty.trim() || invItems.length === 0) return;

    const cleanItems = invItems.filter((i) => i.description.trim() && i.qty > 0);
    if (cleanItems.length === 0) return;

    const subtotal = cleanItems.reduce((sum, item) => sum + item.qty * item.unitPriceAED, 0);
    const vat = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + vat) * 100) / 100;

    const created = addAccountingInvoice({
      type: invType,
      issueDate: invIssueDate,
      dueDate: invDueDate,
      partyName: invParty.trim(),
      partyEmail: invEmail.trim() || undefined,
      trn: invTrn.trim() || undefined,
      category: invCategory,
      items: cleanItems,
      subtotalAED: subtotal,
      vatAED: vat,
      totalAED: total,
      paidAmountAED: invStatus === 'Paid' ? total : 0,
      status: invStatus,
      notes: invNotes.trim() || undefined
    });

    setIsInvModalOpen(false);
    setInvParty('');
    setInvEmail('');
    setInvTrn('');
    setInvNotes('');
    setInvItems([{ description: '', qty: 1, unitPriceAED: 0 }]);
    showToast(`Created ${created.invoiceNumber} (${total.toLocaleString()} AED).`);
  };

  const periodFileSlug =
    periodScope === 'monthly'
      ? referenceMonth
      : periodScope === 'yearly'
      ? referenceYear
      : periodScope === 'custom'
      ? `${normalizedCustomBounds.start}_to_${normalizedCustomBounds.end}`
      : periodScope === 'all'
      ? 'all-time'
      : referenceDate;

  const downloadCsvFile = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'Date',
      'Ref No',
      'Type',
      'Category',
      'Counterparty',
      'Description',
      'Method',
      'Subtotal AED',
      'VAT AED',
      'Total AED',
      'Status',
      'Reconciled',
      'Last Corrected'
    ];
    const rows = filteredTransactions.map((t) => [
      t.date,
      t.refNo,
      t.type.toUpperCase(),
      `"${t.category.replace(/"/g, '""')}"`,
      `"${t.partyName.replace(/"/g, '""')}"`,
      `"${t.description.replace(/"/g, '""')}"`,
      t.paymentMethod,
      t.subtotalAED.toFixed(2),
      t.vatAED.toFixed(2),
      t.totalAED.toFixed(2),
      t.status,
      t.reconciled ? 'Yes' : 'No',
      t.lastCorrectedAt ? `"${t.lastCorrectedAt} by ${t.lastCorrectedBy}"` : '—'
    ]);
    downloadCsvFile(`celeste-ledger-${periodScope}-${periodFileSlug}.csv`, headers, rows);
    showToast(`Exported ${filteredTransactions.length} ledger transaction(s) (${periodSubtitle}).`);
  };

  const handleExportInvoicesCsv = () => {
    const headers = [
      'Document #',
      'Document Type',
      'Issue Date',
      'Due Date',
      'Counterparty',
      'TRN',
      'Category',
      'Subtotal AED',
      'VAT AED',
      'Total AED',
      'Paid AED',
      'Balance Due AED',
      'Status'
    ];
    const rows = filteredInvoices.map((inv) => {
      const balance = Math.max(0, Math.round((inv.totalAED - inv.paidAmountAED) * 100) / 100);
      return [
        inv.invoiceNumber,
        inv.type,
        inv.issueDate,
        inv.dueDate,
        `"${inv.partyName.replace(/"/g, '""')}"`,
        `"${(inv.trn || '').replace(/"/g, '""')}"`,
        `"${inv.category.replace(/"/g, '""')}"`,
        inv.subtotalAED.toFixed(2),
        inv.vatAED.toFixed(2),
        inv.totalAED.toFixed(2),
        inv.paidAmountAED.toFixed(2),
        balance.toFixed(2),
        inv.status
      ];
    });
    downloadCsvFile(`celeste-invoices-bills-${periodFileSlug}.csv`, headers, rows);
    showToast(`Exported ${filteredInvoices.length} invoice/bill document(s) (${periodSubtitle}).`);
  };

  const typeLabelMap: Record<AccountingTransactionType, { label: string; colorClass: string }> = {
    sale: { label: 'Sale', colorClass: 'text-[#00388f]' },
    purchase: { label: 'Purchase', colorClass: 'text-rose-700' },
    receipt: { label: 'Receipt', colorClass: 'text-emerald-700' },
    payment: { label: 'Payment', colorClass: 'text-amber-700' }
  };

  const periodSubtitle =
    periodScope === 'daily'
      ? `Daily · ${referenceDate}`
      : periodScope === 'weekly'
      ? `Weekly · ${weeklyBounds.startStr} to ${weeklyBounds.endStr}`
      : periodScope === 'monthly'
      ? `Monthly · ${referenceMonth}`
      : periodScope === 'yearly'
      ? `Yearly · ${referenceYear}`
      : periodScope === 'custom'
      ? `Custom · ${normalizedCustomBounds.start} to ${normalizedCustomBounds.end}`
      : 'All Recorded Dates';

  return (
    <div className="space-y-6 font-sans pb-10">
      {/* 1. Header Bar + Period Switcher + Accountant Authority & Period Lock Strip */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#00388f]">
              <Calculator className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Double-Entry Accounting & UAE VAT Suite</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="text-slate-500 font-mono">{periodSubtitle}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight">
              Accounts, General Ledger & Financial Statements
            </h1>
            <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
              Manage daybook transactions, partial & full invoice settlements, balanced journal vouchers, Chart of Accounts, bank reconciliation, and P&L / Balance Sheet / Trial Balance / UAE 5% VAT reports in {whiteLabel.currency || 'AED'}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unsyncedBookings.length > 0 && (
              <button
                type="button"
                onClick={handleSyncBookingsToLedger}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-[#f4f5f8] hover:bg-slate-200/80 border border-slate-200 rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Sync Bookings ({unsyncedBookings.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-[#f4f5f8] border border-slate-200 rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsInvModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-[#00388f] bg-white hover:bg-[#f4f5f8] border border-[#00388f] rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>New Invoice / Bill</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setTxType('sale');
                setTxCategory(CATEGORY_PRESETS.sale[0]);
                setIsTxModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
              <span>Record Transaction</span>
            </button>
          </div>
        </div>

        {/* Period Filter Controls: Daily, Weekly, Monthly, Yearly, Custom From->To Dates, All Time */}
        <div className="pt-4 border-t border-slate-200 flex flex-col gap-3">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] w-fit">
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                  { id: 'yearly', label: 'Yearly' },
                  { id: 'custom', label: 'From – To Dates' },
                  { id: 'all', label: 'All Time' }
                ] as { id: PeriodScope; label: string }[]
              ).map((scope) => (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => setPeriodScope(scope.id)}
                  className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap ${
                    periodScope === scope.id
                      ? 'bg-[#00388f] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {scope.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {(periodScope === 'daily' || periodScope === 'weekly') && (
                <label className="flex items-center gap-2 text-slate-600 font-medium">
                  <Calendar className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>{periodScope === 'daily' ? 'Date:' : 'Week Ending:'}</span>
                  <input
                    type="date"
                    value={referenceDate}
                    onChange={(e) => setReferenceDate(e.target.value)}
                    className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  {periodScope === 'weekly' && (
                    <span className="text-slate-500 font-mono">
                      ({weeklyBounds.startStr} – {weeklyBounds.endStr})
                    </span>
                  )}
                </label>
              )}

              {periodScope === 'monthly' && (
                <label className="flex items-center gap-2 text-slate-600 font-medium">
                  <Calendar className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Month:</span>
                  <input
                    type="month"
                    value={referenceMonth}
                    onChange={(e) => setReferenceMonth(e.target.value)}
                    className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </label>
              )}

              {periodScope === 'yearly' && (
                <label className="flex items-center gap-2 text-slate-600 font-medium">
                  <Calendar className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Fiscal Year:</span>
                  <select
                    value={referenceYear}
                    onChange={(e) => setReferenceYear(e.target.value)}
                    className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-1.5 text-xs font-mono font-semibold text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Direct From Date -> To Date Filter (always accessible to inspect/export custom range) */}
              <FromDateToDateBar
                fromDate={periodScope === 'custom' ? customStartDate : effectiveFromToBounds.from}
                toDate={periodScope === 'custom' ? customEndDate : effectiveFromToBounds.to}
                onFromDateChange={(val) => {
                  const nextEnd =
                    periodScope === 'custom'
                      ? customEndDate
                      : effectiveFromToBounds.to || val;
                  const { from, to } = normalizeDateRange(val, nextEnd);
                  setCustomStartDate(from);
                  setCustomEndDate(to);
                  setPeriodScope('custom');
                }}
                onToDateChange={(val) => {
                  const nextStart =
                    periodScope === 'custom'
                      ? customStartDate
                      : effectiveFromToBounds.from || val;
                  const { from, to } = normalizeDateRange(nextStart, val);
                  setCustomStartDate(from);
                  setCustomEndDate(to);
                  setPeriodScope('custom');
                }}
                onClear={periodScope !== 'all' ? () => setPeriodScope('all') : undefined}
              />
            </div>
          </div>
        </div>

        {/* Accountant-Only Correction Authority & Books-Closed Period Lock Strip */}
        <div className="pt-3 border-t border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
          {isAccountant ? (
            <div className="flex items-center gap-2 text-emerald-700 font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>
                In-House Accountant Authority Active ({currentUser?.name}) · Full correction, journal voucher, bank reconciliation, and period-lock permissions enabled.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-amber-800 font-medium">
                <Lock className="w-4 h-4 shrink-0 text-amber-700" strokeWidth={1.75} />
                <span>
                  View & Report Mode ({currentUser?.name || 'Viewer'}) · Corrections, journal entries, and reconciliations are restricted to the In-House Accountant.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  loginAs('staff', 'finance@celesteholidays.com', true);
                  showToast('Switched to In-House Accountant session (Nadia Al Mansoori). Full accounting controls unlocked.');
                }}
                className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap"
              >
                Switch to Accountant
              </button>
            </div>
          )}

          {/* Period Lock Control */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="text-slate-500 font-mono">
              Books Closed Through: <strong className="text-slate-900">{booksClosedThrough || 'Open'}</strong>
            </span>
            {isAccountant && (
              isPeriodLockEditing ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={periodLockDraft}
                    onChange={(e) => setPeriodLockDraft(e.target.value)}
                    className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2 py-1 text-xs font-mono text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateBooksClosedThrough(periodLockDraft);
                      setIsPeriodLockEditing(false);
                      showToast(
                        periodLockDraft
                          ? `Accounting books locked through ${periodLockDraft}.`
                          : 'Accounting period lock cleared.'
                      );
                    }}
                    className="px-2.5 py-1 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
                  >
                    Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateBooksClosedThrough('');
                      setPeriodLockDraft('');
                      setIsPeriodLockEditing(false);
                      showToast('Period lock cleared by Accountant.');
                    }}
                    className="px-2 py-1 rounded-[8px] border border-slate-200 text-slate-600 hover:bg-[#f4f5f8] cursor-pointer"
                  >
                    Unlock
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPeriodLockDraft(booksClosedThrough);
                    setIsPeriodLockEditing(true);
                  }}
                  className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                >
                  Change Close Date
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* 2. Single-Surface 4-Column Financial Summary (1px Dividers) */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
          <div className="py-2 sm:pr-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Sales Booked</span>
              <ArrowUpRight className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              AED {summary.sales.toLocaleString()}
            </div>
            <span className="text-xs text-slate-500 block font-mono tabular-nums">
              Output VAT: AED {summary.outputVat.toLocaleString()}
            </span>
          </div>

          <div className="py-2 sm:px-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Purchases & Bills</span>
              <ArrowDownLeft className="w-4 h-4 text-rose-700" strokeWidth={1.75} />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              AED {summary.purchases.toLocaleString()}
            </div>
            <span className="text-xs text-slate-500 block font-mono tabular-nums">
              Input VAT: AED {summary.inputVat.toLocaleString()}
            </span>
          </div>

          <div className="py-2 sm:px-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Cash & Bank Receipts</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-700" strokeWidth={1.75} />
            </div>
            <div className="text-2xl font-bold text-emerald-700 font-mono tabular-nums">
              AED {summary.receipts.toLocaleString()}
            </div>
            <span className="text-xs text-slate-500 block font-mono tabular-nums">
              Open Receivables: AED {summary.openReceivables.toLocaleString()}
            </span>
          </div>

          <div className="py-2 sm:pl-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Payments Outflow</span>
              <Receipt className="w-4 h-4 text-amber-700" strokeWidth={1.75} />
            </div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              AED {summary.payments.toLocaleString()}
            </div>
            <span className="text-xs text-slate-500 block font-mono tabular-nums">
              Open Payables: AED {summary.openPayables.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Bottom Reconciliation Strip */}
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-slate-500">Net Cash Flow (Receipts − Payments): </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  summary.netCashFlow >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {summary.netCashFlow >= 0 ? '+' : ''}AED {summary.netCashFlow.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Operating Margin (Sales − Purchases): </span>
              <span className="font-mono font-bold tabular-nums text-[#00388f]">
                AED {summary.operatingProfit.toLocaleString()}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Net UAE 5% VAT Position: </span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                AED {summary.netVatPayable.toLocaleString()}
              </span>
            </div>
          </div>

          <span className="text-slate-500 font-mono tabular-nums">
            {periodTransactions.length} ledger record(s) · {journalEntries.filter((j) => j.status === 'Posted').length} journal(s)
          </span>
        </div>
      </section>

      {/* 3. Main Professional Accounting Workspace */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-6 space-y-5">
        {/* Sub-Navigation Tabs + Live Search */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap items-center gap-1 bg-[#f4f5f8] p-1 rounded-[8px] border border-slate-200 w-fit">
            {(
              [
                { id: 'ledger', label: 'Daybook Ledger' },
                { id: 'invoices', label: `Invoices & Bills (${filteredInvoices.length})` },
                { id: 'journals', label: 'Journal Entries' },
                { id: 'coa', label: 'Chart of Accounts' },
                { id: 'reconciliation', label: 'Bank Reconciliation' },
                { id: 'reports', label: 'Financial Statements' }
              ] as { id: FinanceTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-[6px] text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#00388f] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(activeTab === 'ledger' || activeTab === 'invoices') && (
            <div className="relative w-full xl:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search party, ref #, invoice..."
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] pl-9 pr-8 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* TAB 1: TRANSACTIONS & DAYBOOK */}
        {activeTab === 'ledger' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Entries' },
                    { id: 'sale', label: 'Sales' },
                    { id: 'purchase', label: 'Purchases' },
                    { id: 'receipt', label: 'Receipts' },
                    { id: 'payment', label: 'Payments' }
                  ] as { id: 'all' | AccountingTransactionType; label: string }[]
                ).map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setTxTypeFilter(filter.id)}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors duration-150 ease-out cursor-pointer ${
                      txTypeFilter === filter.id
                        ? 'bg-[#00388f] text-white border-[#00388f]'
                        : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              <select
                value={txStatusFilter}
                onChange={(e) => setTxStatusFilter(e.target.value as 'all' | AccountingTransactionStatus)}
                className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#00388f]"
              >
                <option value="all">All Statuses</option>
                <option value="Cleared">Cleared Only</option>
                <option value="Pending">Pending Only</option>
                <option value="Cancelled">Cancelled / Void</option>
              </select>
            </div>

            {filteredTransactions.length === 0 ? (
              <div className="py-12 text-center space-y-3 border border-dashed border-slate-200 rounded-[12px]">
                <p className="text-sm font-semibold text-slate-700">
                  No accounting transactions match the selected period or filters.
                </p>
                <p className="text-xs text-slate-500">
                  Switch to Yearly / Custom Dates / All Time or record a new sale, purchase, receipt, or payment entry.
                </p>
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                  <span>Log First Transaction</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Date / Ref #</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Counterparty & Category</th>
                      <th className="py-2.5 px-3">Description & Audit</th>
                      <th className="py-2.5 px-3">Method</th>
                      <th className="py-2.5 px-3 text-right">VAT (5%)</th>
                      <th className="py-2.5 px-3 text-right">Amount (AED)</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Accountant Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {filteredTransactions.map((tx) => {
                      const typeInfo = typeLabelMap[tx.type];
                      const isInflow = tx.type === 'sale' || tx.type === 'receipt';
                      const isPeriodLocked = Boolean(booksClosedThrough && tx.date <= booksClosedThrough);
                      return (
                        <tr key={tx.id} className="hover:bg-[#f4f5f8]/60 transition-colors">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-mono font-semibold text-slate-900 block tabular-nums">
                              {tx.date}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">{tx.refNo}</span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-semibold">
                            <span className={typeInfo.colorClass}>{typeInfo.label}</span>
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-slate-900 block">{tx.partyName}</span>
                            <span className="text-[11px] text-slate-500">{tx.category}</span>
                          </td>
                          <td className="py-3 px-3 max-w-xs space-y-1">
                            <span className="text-slate-700 line-clamp-2 leading-relaxed block">
                              {tx.description}
                            </span>
                            {tx.lastCorrectedAt && (
                              <span className="text-[11px] text-slate-500 block">
                                Corrected {tx.lastCorrectedAt} · {tx.lastCorrectedBy} · {tx.lastCorrectionReason}
                              </span>
                            )}
                            {tx.reconciled && (
                              <span className="text-[11px] text-emerald-700 block">
                                Bank Reconciled {tx.reconciledAt}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                            {tx.paymentMethod}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {tx.vatAED > 0 ? `${tx.vatAED.toLocaleString()}` : '—'}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                              tx.status === 'Cancelled'
                                ? 'text-slate-400 line-through'
                                : isInflow
                                ? 'text-emerald-700'
                                : 'text-slate-900'
                            }`}
                          >
                            {isInflow ? '+' : '−'} {tx.totalAED.toLocaleString()} AED
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                if (!isAccountant) {
                                  showToast(
                                    'Only the In-House Accountant can change transaction clearance status.',
                                    'warning'
                                  );
                                  return;
                                }
                                if (isPeriodLocked) {
                                  showToast(
                                    `Entry date (${tx.date}) is inside the closed period (${booksClosedThrough}).`,
                                    'warning'
                                  );
                                  return;
                                }
                                updateAccountingTransactionStatus(
                                  tx.id,
                                  tx.status === 'Cleared' ? 'Pending' : 'Cleared'
                                );
                              }}
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                                isAccountant && !isPeriodLocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'
                              } ${
                                tx.status === 'Cleared'
                                  ? 'text-emerald-700'
                                  : tx.status === 'Cancelled'
                                  ? 'text-slate-400'
                                  : 'text-amber-700'
                              }`}
                            >
                              {tx.status === 'Cleared' ? (
                                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                              ) : (
                                <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                              )}
                              <span>{tx.status}</span>
                            </button>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isPeriodLocked) {
                                    showToast(
                                      `Books locked through ${booksClosedThrough}. Unlock period to amend ${tx.refNo}.`,
                                      'warning'
                                    );
                                    return;
                                  }
                                  openTransactionCorrectionModal(tx);
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] text-[11px] font-semibold border transition-colors ${
                                  isAccountant && !isPeriodLocked
                                    ? 'border-slate-200 text-[#00388f] hover:bg-[#f4f5f8] cursor-pointer'
                                    : 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
                                }`}
                                title={
                                  isPeriodLocked
                                    ? `Closed period (${booksClosedThrough})`
                                    : isAccountant
                                    ? 'Make accountant correction or amendment'
                                    : 'Restricted to In-House Accountant'
                                }
                              >
                                {isAccountant && !isPeriodLocked ? (
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                                )}
                                <span>Correct</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  if (!isAccountant) {
                                    showToast(
                                      'Only the In-House Accountant can remove ledger entries.',
                                      'warning'
                                    );
                                    return;
                                  }
                                  if (isPeriodLocked) {
                                    showToast(
                                      `Books locked through ${booksClosedThrough}.`,
                                      'warning'
                                    );
                                    return;
                                  }
                                  deleteAccountingTransaction(tx.id);
                                  showToast(`Removed ledger entry ${tx.refNo}.`);
                                }}
                                className={`p-1.5 rounded-[8px] transition-colors ${
                                  isAccountant && !isPeriodLocked
                                    ? 'text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                              >
                                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                              </button>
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
        )}

        {/* TAB 2: INVOICES, SUPPLIER BILLS & PARTIAL SETTLEMENTS */}
        {activeTab === 'invoices' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'All Documents' },
                    { id: 'sales_invoice', label: 'Sales Invoices (AR)' },
                    { id: 'purchase_bill', label: 'Supplier Bills (AP)' },
                    { id: 'credit_note', label: 'Credit Notes' }
                  ] as { id: 'all' | AccountingInvoiceType; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setInvTypeFilter(f.id)}
                    className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors duration-150 ease-out cursor-pointer ${
                      invTypeFilter === f.id
                        ? 'bg-[#00388f] text-white border-[#00388f]'
                        : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportInvoicesCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                <span>Export Invoices & Bills CSV</span>
              </button>
            </div>

            {filteredInvoices.length === 0 ? (
              <div className="py-12 text-center space-y-3 border border-dashed border-slate-200 rounded-[12px]">
                <p className="text-sm font-semibold text-slate-700">
                  No invoices or supplier bills found for this period.
                </p>
                <button
                  type="button"
                  onClick={() => setIsInvModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                  <span>Create First Invoice</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f4f5f8] text-slate-600 text-[11px] font-semibold border-y border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Doc #</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Counterparty & TRN</th>
                      <th className="py-2.5 px-3">Issue / Due Date</th>
                      <th className="py-2.5 px-3 text-right">Total (AED)</th>
                      <th className="py-2.5 px-3 text-right">Paid / Balance</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-700">
                    {filteredInvoices.map((inv) => {
                      const isSales = inv.type === 'sales_invoice';
                      const balance = Math.max(0, Math.round((inv.totalAED - inv.paidAmountAED) * 100) / 100);
                      return (
                        <tr key={inv.id} className="hover:bg-[#f4f5f8]/60 transition-colors">
                          <td className="py-3 px-3 font-mono font-bold text-[#00388f] whitespace-nowrap">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap font-semibold">
                            <span className={isSales ? 'text-[#00388f]' : inv.type === 'credit_note' ? 'text-amber-700' : 'text-slate-700'}>
                              {isSales ? 'Sales Invoice' : inv.type === 'credit_note' ? 'Credit Note' : 'Supplier Bill'}
                            </span>
                          </td>
                          <td className="py-3 px-3 space-y-0.5">
                            <span className="font-semibold text-slate-900 block">{inv.partyName}</span>
                            <span className="text-[11px] text-slate-500 font-mono block">
                              {inv.trn ? `TRN: ${inv.trn}` : inv.category}
                            </span>
                            {inv.lastCorrectedAt && (
                              <span className="text-[11px] text-slate-500 block">
                                Corrected {inv.lastCorrectedAt} · {inv.lastCorrectedBy} · {inv.lastCorrectionReason}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap tabular-nums">
                            <span className="block text-slate-900">Issued: {inv.issueDate}</span>
                            <span className="text-slate-500">Due: {inv.dueDate}</span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {inv.totalAED.toLocaleString()} AED
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-[11px] tabular-nums whitespace-nowrap">
                            <span className="block text-emerald-700">Paid: {inv.paidAmountAED.toLocaleString()}</span>
                            <span className="text-slate-500">Due: {balance.toLocaleString()}</span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 font-semibold text-[11px] ${
                                inv.status === 'Paid'
                                  ? 'text-emerald-700'
                                  : inv.status === 'Overdue'
                                  ? 'text-rose-700'
                                  : inv.status === 'Pending' || inv.status === 'Partially Paid'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                              }`}
                            >
                              {inv.status === 'Paid' && <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />}
                              {inv.status === 'Overdue' && <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />}
                              {(inv.status === 'Pending' || inv.status === 'Partially Paid') && (
                                <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                              )}
                              <span>{inv.status}</span>
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {inv.status !== 'Paid' && inv.status !== 'Void' && inv.type !== 'credit_note' && (
                                <button
                                  type="button"
                                  onClick={() => openSettleModal(inv)}
                                  className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold ${
                                    isAccountant
                                      ? 'bg-[#00388f] hover:bg-[#002a6e] text-white cursor-pointer'
                                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  {isSales ? 'Receive' : 'Pay Bill'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openInvoiceCorrectionModal(inv)}
                                className={`inline-flex items-center gap-1 px-2 py-1 rounded-[8px] border text-[11px] font-semibold ${
                                  isAccountant
                                    ? 'border-slate-200 text-[#00388f] hover:bg-[#f4f5f8] cursor-pointer'
                                    : 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
                                }`}
                              >
                                {isAccountant ? (
                                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" strokeWidth={1.75} />
                                )}
                                <span>Correct</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewInvoice(inv)}
                                className="p-1.5 text-slate-600 hover:text-[#00388f] rounded-[8px] hover:bg-[#f4f5f8] cursor-pointer"
                                title="View / Print Tax Invoice"
                              >
                                <Printer className="w-4 h-4" strokeWidth={1.75} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isAccountant) {
                                    showToast(
                                      'Only the In-House Accountant can delete invoices or supplier bills.',
                                      'warning'
                                    );
                                    return;
                                  }
                                  deleteAccountingInvoice(inv.id);
                                  showToast(`Removed ${inv.invoiceNumber}.`);
                                }}
                                className={`p-1.5 rounded-[8px] ${
                                  isAccountant
                                    ? 'text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer'
                                    : 'text-slate-300 cursor-not-allowed'
                                }`}
                              >
                                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                              </button>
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
        )}

        {/* TAB 3: DOUBLE-ENTRY JOURNAL VOUCHERS */}
        {activeTab === 'journals' && (
          <JournalEntriesPanel
            journalEntries={journalEntries}
            chartOfAccounts={chartOfAccounts}
            isAccountant={isAccountant}
            defaultDate={referenceDate}
            periodSubtitle={periodSubtitle}
            periodFileSlug={periodFileSlug}
            isDateInPeriod={isDateInPeriod}
            onDownloadCsv={downloadCsvFile}
            onPostJournalEntry={postJournalEntry}
            onReverseJournalEntry={reverseJournalEntry}
            onNotify={showToast}
          />
        )}

        {/* TAB 4: CHART OF ACCOUNTS */}
        {activeTab === 'coa' && (
          <ChartOfAccountsPanel
            chartOfAccounts={chartOfAccounts}
            allTransactions={accountingTransactions}
            journalEntries={journalEntries}
            isAccountant={isAccountant}
            onAddAccount={addChartOfAccount}
            onToggleActive={toggleChartOfAccountActive}
            onNotify={showToast}
          />
        )}

        {/* TAB 5: BANK & CASH RECONCILIATION */}
        {activeTab === 'reconciliation' && (
          <BankReconciliationPanel
            transactions={periodTransactions}
            chartOfAccounts={chartOfAccounts}
            isAccountant={isAccountant}
            periodSubtitle={periodSubtitle}
            periodFileSlug={periodFileSlug}
            onDownloadCsv={downloadCsvFile}
            onToggleReconciled={toggleTransactionReconciled}
            onNotify={showToast}
          />
        )}

        {/* TAB 6: FINANCIAL STATEMENTS & REPORTS */}
        {activeTab === 'reports' && (
          <AccountsReportsPanel
            periodSubtitle={periodSubtitle}
            periodFileSlug={periodFileSlug}
            periodScope={periodScope}
            referenceDate={referenceDate}
            fromDate={effectiveFromToBounds.from}
            toDate={effectiveFromToBounds.to}
            isDateInPeriod={isDateInPeriod}
            onApplyDateRange={(from, to) => {
              setCustomStartDate(from);
              setCustomEndDate(to);
              setPeriodScope('custom');
            }}
            onResetAllDates={() => setPeriodScope('all')}
            periodTransactions={periodTransactions}
            allTransactions={accountingTransactions}
            accountingInvoices={accountingInvoices}
            chartOfAccounts={chartOfAccounts}
            journalEntries={journalEntries}
            summary={summary}
            onDownloadCsv={downloadCsvFile}
            onNotify={(m) => showToast(m, 'info')}
          />
        )}
      </section>

      {/* MODAL 1: RECORD NEW TRANSACTION */}
      {isTxModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Record Accounting Entry</h3>
                <p className="text-xs text-slate-500">Log a business sale, purchase, receipt, or payment</p>
              </div>
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="space-y-4 text-xs">
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#f4f5f8] rounded-[10px] border border-slate-200">
                {(['sale', 'purchase', 'receipt', 'payment'] as AccountingTransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTxType(t);
                      setTxCategory(CATEGORY_PRESETS[t][0]);
                    }}
                    className={`py-2 rounded-[8px] font-semibold capitalize transition-colors cursor-pointer ${
                      txType === t ? 'bg-[#00388f] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction Date</label>
                  <input
                    type="date"
                    required
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Category</label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    {CATEGORY_PRESETS[txType].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {txType === 'sale' || txType === 'receipt' ? 'Customer / B2B Partner Name' : 'Supplier / Payee Name'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={txType === 'sale' ? 'e.g. Emirates Voyages DWC-LLC' : 'e.g. Copthorne Hotel Dubai'}
                  value={txParty}
                  onChange={(e) => setTxParty(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description / Memo</label>
                <input
                  type="text"
                  required
                  placeholder="Brief note for ledger audit trail..."
                  value={txDesc}
                  onChange={(e) => setTxDesc(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (AED)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={txMethod}
                    onChange={(e) => setTxMethod(e.target.value as AccountingPaymentMethod)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card / Gateway">Card / Gateway</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="B2B Credit">B2B Credit</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={txStatus}
                    onChange={(e) => setTxStatus(e.target.value as 'Cleared' | 'Pending')}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Cleared">Cleared</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
              </div>

              {(txType === 'sale' || txType === 'purchase') && (
                <label className="flex items-center justify-between p-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] cursor-pointer">
                  <span className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={txApplyVat}
                      onChange={(e) => setTxApplyVat(e.target.checked)}
                      className="accent-[#00388f]"
                    />
                    <span>Add 5% UAE VAT on top</span>
                  </span>
                  <span className="font-mono font-bold text-[#00388f] tabular-nums">
                    Total: AED{' '}
                    {((parseFloat(txAmount) || 0) * (txApplyVat ? 1.05 : 1)).toLocaleString(undefined, {
                      maximumFractionDigits: 2
                    })}
                  </span>
                </label>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ACCOUNTANT-ONLY TRANSACTION CORRECTION */}
      {editingTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-xl p-6 space-y-5 my-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00388f]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                  <span>Accountant Correction · {editingTx.refNo}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Amend Ledger Transaction & Audit Trail
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTx(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmitTransactionCorrection} className="space-y-4 text-xs">
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#f4f5f8] rounded-[10px] border border-slate-200">
                {(['sale', 'purchase', 'receipt', 'payment'] as AccountingTransactionType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setEditTxType(t);
                      if (!CATEGORY_PRESETS[t].includes(editTxCategory)) {
                        setEditTxCategory(CATEGORY_PRESETS[t][0]);
                      }
                    }}
                    className={`py-2 rounded-[8px] font-semibold capitalize transition-colors cursor-pointer ${
                      editTxType === t ? 'bg-[#00388f] text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Transaction Date</label>
                  <input
                    type="date"
                    required
                    value={editTxDate}
                    onChange={(e) => setEditTxDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Account Category</label>
                  <select
                    value={editTxCategory}
                    onChange={(e) => setEditTxCategory(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    {Array.from(new Set([...CATEGORY_PRESETS[editTxType], editTxCategory])).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Counterparty / Payee Name</label>
                <input
                  type="text"
                  required
                  value={editTxParty}
                  onChange={(e) => setEditTxParty(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description / Memo</label>
                <input
                  type="text"
                  required
                  value={editTxDesc}
                  onChange={(e) => setEditTxDesc(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Subtotal (AED)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={editTxSubtotal}
                    onChange={(e) => setEditTxSubtotal(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">VAT Amount (AED)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={editTxVat}
                      onChange={(e) => setEditTxVat(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const s = parseFloat(editTxSubtotal) || 0;
                        setEditTxVat((Math.round(s * 0.05 * 100) / 100).toString());
                      }}
                      className="px-2 py-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-[11px] font-mono font-semibold text-[#00388f] hover:bg-slate-200/70 cursor-pointer shrink-0"
                    >
                      5%
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amended Total</label>
                  <div className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono font-bold text-[#00388f] tabular-nums">
                    AED{' '}
                    {((parseFloat(editTxSubtotal) || 0) + (parseFloat(editTxVat) || 0)).toLocaleString(undefined, {
                      maximumFractionDigits: 2
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={editTxMethod}
                    onChange={(e) => setEditTxMethod(e.target.value as AccountingPaymentMethod)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card / Gateway">Card / Gateway</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                    <option value="B2B Credit">B2B Credit</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ledger Status</label>
                  <select
                    value={editTxStatus}
                    onChange={(e) => setEditTxStatus(e.target.value as AccountingTransactionStatus)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Cleared">Cleared</option>
                    <option value="Pending">Pending</option>
                    <option value="Cancelled">Cancelled / Void</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reason for Correction (Required for Audit Log)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Adjusted 5% VAT calculation / Corrected supplier invoice date"
                  value={editTxReason}
                  onChange={(e) => setEditTxReason(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              {editingTx.correctionHistory && editingTx.correctionHistory.length > 0 && (
                <div className="pt-3 border-t border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <History className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                    <span>Previous Corrections ({editingTx.correctionHistory.length})</span>
                  </div>
                  <div className="max-h-28 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-[8px] px-3 bg-[#f4f5f8]">
                    {editingTx.correctionHistory.map((h, idx) => (
                      <div key={idx} className="py-2 text-[11px] text-slate-600 space-y-0.5">
                        <div className="font-semibold text-slate-800">
                          {h.correctedAt} · {h.correctedBy} · {h.reason}
                        </div>
                        <div className="font-mono text-slate-500">Prior: {h.previousSummary}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Save Accountant Correction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: CREATE NEW INVOICE, SUPPLIER BILL OR CREDIT NOTE */}
      {isInvModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-2xl p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Invoice, Supplier Bill or Credit Note</h3>
                <p className="text-xs text-slate-500">Automatically calculates 5% UAE VAT and posts to the ledger</p>
              </div>
              <button
                type="button"
                onClick={() => setIsInvModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#f4f5f8] rounded-[10px] border border-slate-200">
                <button
                  type="button"
                  onClick={() => setInvType('sales_invoice')}
                  className={`py-2 rounded-[8px] font-semibold cursor-pointer ${
                    invType === 'sales_invoice' ? 'bg-[#00388f] text-white' : 'text-slate-600'
                  }`}
                >
                  Sales Invoice (AR)
                </button>
                <button
                  type="button"
                  onClick={() => setInvType('purchase_bill')}
                  className={`py-2 rounded-[8px] font-semibold cursor-pointer ${
                    invType === 'purchase_bill' ? 'bg-[#00388f] text-white' : 'text-slate-600'
                  }`}
                >
                  Supplier Bill (AP)
                </button>
                <button
                  type="button"
                  onClick={() => setInvType('credit_note')}
                  className={`py-2 rounded-[8px] font-semibold cursor-pointer ${
                    invType === 'credit_note' ? 'bg-[#00388f] text-white' : 'text-slate-600'
                  }`}
                >
                  Credit Note
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counterparty Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Client, B2B Partner, or Vendor"
                    value={invParty}
                    onChange={(e) => setInvParty(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counterparty UAE TRN (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 100492817200003"
                    value={invTrn}
                    onChange={(e) => setInvTrn(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={invIssueDate}
                    onChange={(e) => setInvIssueDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={invDueDate}
                    onChange={(e) => setInvDueDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Billing Email</label>
                  <input
                    type="email"
                    placeholder="accounts@partner.ae"
                    value={invEmail}
                    onChange={(e) => setInvEmail(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={invStatus}
                    onChange={(e) => setInvStatus(e.target.value as 'Pending' | 'Paid' | 'Draft')}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Pending">Pending Payment</option>
                    <option value="Paid">Already Paid</option>
                    <option value="Draft">Save as Draft</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setInvItems((prev) => [...prev, { description: '', qty: 1, unitPriceAED: 0 }])
                    }
                    className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>

                <div className="space-y-2">
                  {invItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        placeholder="Item or service description"
                        value={item.description}
                        onChange={(e) =>
                          setInvItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                          )
                        }
                        className="col-span-6 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.qty}
                        onChange={(e) =>
                          setInvItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, qty: Math.max(1, Number(e.target.value)) } : it
                            )
                          )
                        }
                        className="col-span-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        placeholder="AED"
                        value={item.unitPriceAED}
                        onChange={(e) =>
                          setInvItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, unitPriceAED: Number(e.target.value) || 0 } : it
                            )
                          )
                        }
                        className="col-span-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        disabled={invItems.length === 1}
                        onClick={() => setInvItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 p-1.5 text-slate-400 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Terms (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Net-15 settlement terms via ENBD corporate bank"
                  value={invNotes}
                  onChange={(e) => setInvNotes(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              {(() => {
                const sub = invItems.reduce((s, it) => s + it.qty * it.unitPriceAED, 0);
                const vat = Math.round(sub * 0.05 * 100) / 100;
                const tot = Math.round((sub + vat) * 100) / 100;
                return (
                  <div className="p-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-600">
                      Subtotal: AED {sub.toLocaleString()} · 5% VAT: AED {vat.toLocaleString()}
                    </span>
                    <span className="font-bold text-[#00388f] text-sm">Total: AED {tot.toLocaleString()}</span>
                  </div>
                );
              })()}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsInvModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Issue {invType === 'sales_invoice' ? 'Sales Invoice' : invType === 'credit_note' ? 'Credit Note' : 'Supplier Bill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: PARTIAL OR FULL INVOICE SETTLEMENT */}
      {settlingInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-xs font-semibold text-[#00388f]">
                  {settlingInvoice.type === 'sales_invoice' ? 'Record Customer Receipt' : 'Record Vendor Bill Payment'}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5 font-mono">
                  {settlingInvoice.invoiceNumber} · {settlingInvoice.partyName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSettlingInvoice(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmitSettlement} className="space-y-3">
              <div className="p-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] flex justify-between font-mono">
                <span className="text-slate-600">Outstanding Balance:</span>
                <strong className="text-[#00388f]">
                  AED {Math.max(0, settlingInvoice.totalAED - settlingInvoice.paidAmountAED).toLocaleString()}
                </strong>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Settlement Amount (AED — Partial or Full)
                </label>
                <input
                  type="number"
                  min="0.01"
                  max={Math.max(0.01, settlingInvoice.totalAED - settlingInvoice.paidAmountAED)}
                  step="0.01"
                  required
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Settlement Date</label>
                  <input
                    type="date"
                    required
                    value={settleDate}
                    onChange={(e) => setSettleDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Channel</label>
                  <select
                    value={settleMethod}
                    onChange={(e) => setSettleMethod(e.target.value as AccountingPaymentMethod)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card / Gateway">Card / Gateway</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSettlingInvoice(null)}
                  className="px-4 py-2 text-slate-600 rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Post Settlement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 5: ACCOUNTANT-ONLY INVOICE / SUPPLIER BILL CORRECTION */}
      {editingInv && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-2xl p-6 space-y-5 my-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#00388f]">
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                  <span>Accountant Amendment · {editingInv.invoiceNumber}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  Correct Tax Invoice or Supplier Bill
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingInv(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmitInvoiceCorrection} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counterparty Name</label>
                  <input
                    type="text"
                    required
                    value={editInvParty}
                    onChange={(e) => setEditInvParty(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counterparty UAE TRN</label>
                  <input
                    type="text"
                    value={editInvTrn}
                    onChange={(e) => setEditInvTrn(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Issue Date</label>
                  <input
                    type="date"
                    required
                    value={editInvIssueDate}
                    onChange={(e) => setEditInvIssueDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={editInvDueDate}
                    onChange={(e) => setEditInvDueDate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Paid Amount (AED)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editInvPaidAmount}
                    onChange={(e) => setEditInvPaidAmount(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Invoice Status</label>
                  <select
                    value={editInvStatus}
                    onChange={(e) => setEditInvStatus(e.target.value as AccountingInvoiceStatus)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Partially Paid">Partially Paid</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Draft">Draft</option>
                    <option value="Void">Void</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Amended Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditInvItems((prev) => [...prev, { description: '', qty: 1, unitPriceAED: 0 }])
                    }
                    className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>
                <div className="space-y-2">
                  {editInvItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        required
                        value={item.description}
                        onChange={(e) =>
                          setEditInvItems((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, description: e.target.value } : it))
                          )
                        }
                        className="col-span-6 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.qty}
                        onChange={(e) =>
                          setEditInvItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, qty: Math.max(1, Number(e.target.value)) } : it
                            )
                          )
                        }
                        className="col-span-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={item.unitPriceAED}
                        onChange={(e) =>
                          setEditInvItems((prev) =>
                            prev.map((it, i) =>
                              i === idx ? { ...it, unitPriceAED: Number(e.target.value) || 0 } : it
                            )
                          )
                        }
                        className="col-span-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        disabled={editInvItems.length === 1}
                        onClick={() => setEditInvItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 p-1.5 text-slate-400 hover:text-rose-700 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Reason for Invoice Correction (Required)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Updated passenger count / Corrected UAE TRN / Applied credit adjustment"
                  value={editInvReason}
                  onChange={(e) => setEditInvReason(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              {(() => {
                const sub = editInvItems.reduce((s, it) => s + it.qty * it.unitPriceAED, 0);
                const vat = Math.round(sub * 0.05 * 100) / 100;
                const tot = Math.round((sub + vat) * 100) / 100;
                return (
                  <div className="p-3 bg-[#f4f5f8] border border-slate-200 rounded-[8px] flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-600">
                      Amended Subtotal: AED {sub.toLocaleString()} · 5% VAT: AED {vat.toLocaleString()}
                    </span>
                    <span className="font-bold text-[#00388f] text-sm">
                      Amended Total: AED {tot.toLocaleString()}
                    </span>
                  </div>
                );
              })()}

              {editingInv.correctionHistory && editingInv.correctionHistory.length > 0 && (
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                    <History className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                    <span>Previous Invoice Amendments ({editingInv.correctionHistory.length})</span>
                  </div>
                  <div className="max-h-24 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-[8px] px-3 bg-[#f4f5f8]">
                    {editingInv.correctionHistory.map((h, idx) => (
                      <div key={idx} className="py-1.5 text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-800">{h.correctedAt} · {h.correctedBy}:</span>{' '}
                        {h.reason} <span className="font-mono text-slate-500">({h.previousSummary})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingInv(null)}
                  className="px-4 py-2 text-slate-600 hover:bg-[#f4f5f8] rounded-[8px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold cursor-pointer"
                >
                  Save Invoice Correction
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: PRINTABLE TAX INVOICE / BILL PREVIEW */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-2xl p-6 sm:p-8 space-y-6 my-8">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-semibold text-[#00388f] block">
                  {previewInvoice.type === 'sales_invoice'
                    ? 'UAE TAX INVOICE'
                    : previewInvoice.type === 'credit_note'
                    ? 'TAX CREDIT NOTE'
                    : 'SUPPLIER PURCHASE BILL'}
                </span>
                <h3 className="text-xl font-bold text-slate-900 font-mono mt-0.5">
                  {previewInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {whiteLabel.legalEntityName || 'Celeste Holidays Destination Management LLC'} ·{' '}
                  {whiteLabel.trnDisplay || 'TRN: 100492817200003'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs border-b border-slate-200 pb-4">
              <div>
                <span className="text-slate-500 block">Billed To / Counterparty</span>
                <span className="font-bold text-slate-900 text-sm block mt-0.5">
                  {previewInvoice.partyName}
                </span>
                {previewInvoice.trn && (
                  <span className="text-slate-600 font-mono block">TRN: {previewInvoice.trn}</span>
                )}
                {previewInvoice.partyEmail && (
                  <span className="text-slate-500 block">{previewInvoice.partyEmail}</span>
                )}
              </div>
              <div className="text-right font-mono space-y-0.5">
                <div className="text-slate-600">Issue Date: {previewInvoice.issueDate}</div>
                <div className="text-slate-600">Due Date: {previewInvoice.dueDate}</div>
                <div className="font-bold text-[#00388f]">Status: {previewInvoice.status}</div>
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-[#f4f5f8] text-slate-600 border-y border-slate-200">
                <tr>
                  <th className="py-2 px-3">Description</th>
                  <th className="py-2 px-3 text-right">Qty</th>
                  <th className="py-2 px-3 text-right">Unit Price</th>
                  <th className="py-2 px-3 text-right">Line Total (AED)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {previewInvoice.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">{it.description}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{it.qty}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {it.unitPriceAED.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                      {(it.qty * it.unitPriceAED).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-slate-200 pt-4 flex flex-col items-end space-y-1 text-xs font-mono">
              <div className="flex justify-between w-60 text-slate-600">
                <span>Subtotal:</span>
                <span>AED {previewInvoice.subtotalAED.toLocaleString()}</span>
              </div>
              <div className="flex justify-between w-60 text-slate-600">
                <span>UAE VAT (5%):</span>
                <span>AED {previewInvoice.vatAED.toLocaleString()}</span>
              </div>
              <div className="flex justify-between w-60 text-slate-600">
                <span>Paid to Date:</span>
                <span>AED {previewInvoice.paidAmountAED.toLocaleString()}</span>
              </div>
              <div className="flex justify-between w-60 font-bold text-sm text-[#00388f] pt-1 border-t border-slate-200">
                <span>Balance Due:</span>
                <span>
                  AED {Math.max(0, previewInvoice.totalAED - previewInvoice.paidAmountAED).toLocaleString()}
                </span>
              </div>
            </div>

            {previewInvoice.notes && (
              <p className="text-xs text-slate-500 bg-[#f4f5f8] p-3 rounded-[8px] border border-slate-200">
                {previewInvoice.notes}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="px-4 py-2 rounded-[8px] border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-[#f4f5f8] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
