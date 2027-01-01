import {
  AccountingPaymentMethod,
  AccountingTransaction,
  ChartOfAccount,
  JournalEntry
} from '../../../types';

export interface LedgerAccountSummary {
  account: ChartOfAccount;
  periodDebit: number;
  periodCredit: number;
  endingDebit: number;
  endingCredit: number;
  netBalance: number; // Positive in normalBalance direction
}

export const getSettlementAccountCode = (method: AccountingPaymentMethod): string => {
  if (method === 'Cash') return '1010';
  if (method === 'Card / Gateway') return '1030';
  if (method === 'B2B Credit') return '1100';
  return '1020'; // Bank Transfer / Cheque
};

export const mapCategoryToAccountCode = (
  category: string,
  type: AccountingTransaction['type']
): string => {
  const c = category.toLowerCase();
  if (type === 'sale') {
    if (c.includes('yacht')) return '4020';
    if (c.includes('sunset')) return '4030';
    if (c.includes('holiday') || c.includes('suite')) return '4040';
    if (c.includes('combo') || c.includes('tour')) return '4050';
    return '4010';
  }
  if (type === 'purchase' || type === 'payment') {
    if (c.includes('catering') || c.includes('hotel')) return '5010';
    if (c.includes('fuel') || c.includes('diesel')) return '5020';
    if (c.includes('berth') || c.includes('marina')) return '5030';
    if (c.includes('maintenance') || c.includes('vessel')) return '5040';
    if (c.includes('payroll') || c.includes('salary')) return '6010';
    if (c.includes('entertainment') || c.includes('artist')) return '6020';
    if (c.includes('vat')) return '2100';
    if (c.includes('vendor bill')) return '2010';
    return '6030';
  }
  return '1100';
};

/**
 * Generates balanced double-entry postings for every non-cancelled transaction
 * and posted journal voucher, returning exact Debit/Credit/Balance per COA account.
 */
export const computeTrialBalance = (
  accounts: ChartOfAccount[],
  transactions: AccountingTransaction[],
  journalEntries: JournalEntry[],
  includeOpeningBalances: boolean = true
): LedgerAccountSummary[] => {
  const debits: Record<string, number> = {};
  const credits: Record<string, number> = {};

  const post = (code: string, debit: number, credit: number) => {
    if (debit > 0) debits[code] = (debits[code] || 0) + debit;
    if (credit > 0) credits[code] = (credits[code] || 0) + credit;
  };

  transactions.forEach((tx) => {
    if (tx.status === 'Cancelled') return;
    const settleCode = getSettlementAccountCode(tx.paymentMethod);

    if (tx.type === 'sale') {
      const revCode = tx.accountCode || mapCategoryToAccountCode(tx.category, 'sale');
      post(settleCode, tx.totalAED, 0);
      post(revCode, 0, tx.subtotalAED);
      if (tx.vatAED > 0) post('2100', 0, tx.vatAED);
    } else if (tx.type === 'purchase') {
      const expCode = tx.accountCode || mapCategoryToAccountCode(tx.category, 'purchase');
      post(expCode, tx.subtotalAED, 0);
      if (tx.vatAED > 0) post('2110', tx.vatAED, 0);
      const creditCode =
        tx.status === 'Pending' || tx.paymentMethod === 'B2B Credit' ? '2010' : settleCode;
      post(creditCode, 0, tx.totalAED);
    } else if (tx.type === 'receipt') {
      post(settleCode, tx.totalAED, 0);
      const c = tx.category.toLowerCase();
      if (c.includes('ota') || c.includes('gateway')) {
        post('1030', 0, tx.totalAED);
      } else if (c.includes('walk-in')) {
        post('4010', 0, tx.totalAED);
      } else {
        post('1100', 0, tx.totalAED);
      }
    } else if (tx.type === 'payment') {
      if (tx.vatAED > 0) {
        const expCode = tx.accountCode || mapCategoryToAccountCode(tx.category, 'payment');
        post(expCode, tx.subtotalAED, 0);
        post('2110', tx.vatAED, 0);
        post(settleCode, 0, tx.totalAED);
      } else if (tx.linkedInvoiceId || tx.category.toLowerCase().includes('vendor bill')) {
        post('2010', tx.totalAED, 0);
        post(settleCode, 0, tx.totalAED);
      } else {
        const expCode = tx.accountCode || mapCategoryToAccountCode(tx.category, 'payment');
        post(expCode, tx.totalAED, 0);
        post(settleCode, 0, tx.totalAED);
      }
    }
  });

  journalEntries.forEach((jv) => {
    if (jv.status !== 'Posted') return;
    jv.lines.forEach((line) => {
      post(line.accountCode, line.debitAED || 0, line.creditAED || 0);
    });
  });

  return accounts.map((acc) => {
    const openingDebit =
      includeOpeningBalances && acc.normalBalance === 'Debit' ? acc.openingBalanceAED : 0;
    const openingCredit =
      includeOpeningBalances && acc.normalBalance === 'Credit' ? acc.openingBalanceAED : 0;

    const pDebit = Math.round((debits[acc.code] || 0) * 100) / 100;
    const pCredit = Math.round((credits[acc.code] || 0) * 100) / 100;

    const rawNet =
      acc.normalBalance === 'Debit'
        ? openingDebit + pDebit - (openingCredit + pCredit)
        : openingCredit + pCredit - (openingDebit + pDebit);

    const netBalance = Math.round(rawNet * 100) / 100;
    const endingDebit =
      acc.normalBalance === 'Debit'
        ? netBalance >= 0
          ? netBalance
          : 0
        : netBalance < 0
        ? Math.abs(netBalance)
        : 0;
    const endingCredit =
      acc.normalBalance === 'Credit'
        ? netBalance >= 0
          ? netBalance
          : 0
        : netBalance < 0
        ? Math.abs(netBalance)
        : 0;

    return {
      account: acc,
      periodDebit: pDebit,
      periodCredit: pCredit,
      endingDebit,
      endingCredit,
      netBalance
    };
  });
};
