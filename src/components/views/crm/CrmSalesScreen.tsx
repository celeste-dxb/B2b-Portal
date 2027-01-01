import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  CheckCircle2,
  CreditCard,
  MessageSquare,
  X,
  ExternalLink
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { CrmLeadPlatform, CrmSaleDeal, CrmSaleStage } from '../../../types';
import { CRM_PLATFORM_META } from '../../../data/mockCrmData';
import { PlatformLabel, formatAed } from './crmHelpers';

interface CrmSalesScreenProps {
  onSendQuoteInChat: (deal: CrmSaleDeal) => void;
  onNavigateManifest: () => void;
}

const STAGE_LABELS: Record<CrmSaleStage, string> = {
  proposal: 'Proposal Sent',
  payment_pending: 'Awaiting Payment',
  won: 'Won / Paid',
  lost: 'Lost'
};

export const CrmSalesScreen: React.FC<CrmSalesScreenProps> = ({
  onSendQuoteInChat,
  onNavigateManifest
}) => {
  const { crmSales, products, users, whatsappAccounts, crmPlatforms, createCrmSale, updateCrmSaleStage } = useCeleste();
  const { notifySuccess, notifyWarning } = useNotification();

  const defaultWaAccount = useMemo(
    () => whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0] || null,
    [whatsappAccounts]
  );

  const [stageFilter, setStageFilter] = useState<'all' | CrmSaleStage>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isNewDealOpen, setIsNewDealOpen] = useState(false);

  const [dealForm, setDealForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    platform: 'whatsapp' as CrmLeadPlatform,
    whatsappAccountId: defaultWaAccount?.id || '',
    productId: products[0]?.id || '',
    packageName: products[0]?.packages[0]?.name || 'Standard VIP',
    travelDate: new Date().toISOString().split('T')[0],
    paxCount: 4,
    amountAED: 1800,
    discountAED: 0,
    stage: 'proposal' as CrmSaleStage,
    closedBy: users[0]?.name || 'Super Admin'
  });

  const filteredSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return crmSales.filter((s) => {
      if (stageFilter !== 'all' && s.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        s.customerName.toLowerCase().includes(q) ||
        s.dealCode.toLowerCase().includes(q) ||
        s.productTitle.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [crmSales, stageFilter, searchQuery]);

  const metrics = useMemo(() => {
    const won = crmSales.filter((s) => s.stage === 'won');
    const open = crmSales.filter((s) => s.stage === 'proposal' || s.stage === 'payment_pending');
    const wonTotal = won.reduce((acc, s) => acc + s.netAmountAED, 0);
    const openTotal = open.reduce((acc, s) => acc + s.netAmountAED, 0);
    const avgDeal = won.length > 0 ? Math.round(wonTotal / won.length) : 0;
    const closedTotal = won.length + crmSales.filter((s) => s.stage === 'lost').length;
    const winRate = closedTotal > 0 ? Math.round((won.length / closedTotal) * 100) : 100;
    return { wonTotal, wonCount: won.length, openTotal, openCount: open.length, avgDeal, winRate };
  }, [crmSales]);

  const handleCreateDeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dealForm.customerName.trim() || !dealForm.phone.trim()) {
      notifyWarning('Customer name and WhatsApp/phone are required.');
      return;
    }
    const prod = products.find((p) => p.id === dealForm.productId) || products[0];
    const platRouted = crmPlatforms.find((p) => p.platform === dealForm.platform)?.routedWhatsAppAccountId;
    const selectedWa =
      whatsappAccounts.find((a) => a.id === dealForm.whatsappAccountId) ||
      whatsappAccounts.find((a) => a.id === platRouted) ||
      defaultWaAccount;

    const created = createCrmSale({
      customerName: dealForm.customerName.trim(),
      phone: dealForm.phone.trim(),
      email: dealForm.email.trim() || undefined,
      platform: dealForm.platform,
      whatsappAccountId: selectedWa?.id,
      whatsappAccountLabel: selectedWa?.label,
      productId: prod?.id || dealForm.productId,
      productTitle: prod?.title || 'Dubai Marina Experience',
      packageName: dealForm.packageName.trim() || 'Standard VIP',
      travelDate: dealForm.travelDate,
      paxCount: Math.max(1, Number(dealForm.paxCount || 2)),
      amountAED: Math.max(0, Number(dealForm.amountAED || 0)),
      discountAED: Math.max(0, Number(dealForm.discountAED || 0)),
      stage: dealForm.stage,
      paymentMethod: dealForm.stage === 'won' ? 'Stripe Payment Link' : 'Payment Link Pending',
      closedBy: dealForm.closedBy
    });
    setIsNewDealOpen(false);
    setDealForm({
      customerName: '',
      phone: '',
      email: '',
      platform: 'whatsapp',
      whatsappAccountId: defaultWaAccount?.id || '',
      productId: products[0]?.id || '',
      packageName: products[0]?.packages[0]?.name || 'Standard VIP',
      travelDate: new Date().toISOString().split('T')[0],
      paxCount: 4,
      amountAED: 1800,
      discountAED: 0,
      stage: 'proposal',
      closedBy: users[0]?.name || 'Super Admin'
    });
    notifySuccess(`Created deal ${created.dealCode} (${formatAed(created.netAmountAED)}).`);
  };

  const handleMarkWonWithBooking = (deal: CrmSaleDeal) => {
    const res = updateCrmSaleStage(deal.id, 'won', 'Stripe Payment Link', true);
    if (res.ok) {
      notifySuccess(
        res.reservationId
          ? `Deal ${deal.dealCode} marked Won & synced to Booking #${res.reservationId}.`
          : `Deal ${deal.dealCode} marked Won.`
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Sales Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-[12px] divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">CRM Closed Won</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatAed(metrics.wonTotal)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {metrics.wonCount} paid deals
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Active Open Quotes</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatAed(metrics.openTotal)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {metrics.openCount} awaiting payment
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Average Closed Deal</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatAed(metrics.avgDeal)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Net after promo discount</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Deal Win Rate</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {metrics.winRate}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Closed won vs closed lost</div>
        </div>
      </div>

      {/* Filters + CTA */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[240px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search deal code, guest, experience..."
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-[#00388f]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] overflow-x-auto">
            {(['all', 'proposal', 'payment_pending', 'won', 'lost'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  stageFilter === st
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'all' ? 'All Deals' : STAGE_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsNewDealOpen(true)}
          className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Sales Quote</span>
        </button>
      </div>

      {/* Deals Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-4">Deal Ref</th>
              <th className="py-2.5 px-4">Guest &amp; Channel</th>
              <th className="py-2.5 px-4">Experience &amp; Travel Date</th>
              <th className="py-2.5 px-4 text-right">Net Amount</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4">Booking Link</th>
              <th className="py-2.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {filteredSales.map((deal) => (
              <tr key={deal.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <div className="font-mono font-bold text-slate-900 tabular-nums">{deal.dealCode}</div>
                  <div className="text-[11px] text-slate-500">By {deal.closedBy}</div>
                </td>
                <td className="py-3 px-4">
                  <div className="font-bold text-slate-900">{deal.customerName}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <PlatformLabel platform={deal.platform} short />
                    <span className="text-slate-300">·</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">{deal.phone}</span>
                  </div>
                  {deal.whatsappAccountLabel && (
                    <div className="text-[11px] text-[#00388f] truncate max-w-[220px] mt-0.5">
                      Line: {deal.whatsappAccountLabel}
                    </div>
                  )}
                </td>
                <td className="py-3 px-4 max-w-[260px]">
                  <div className="font-medium text-slate-900 truncate">{deal.productTitle}</div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {deal.travelDate} · {deal.paxCount} guests · {deal.packageName}
                  </div>
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums">
                  <div className="font-bold text-slate-900">{formatAed(deal.netAmountAED)}</div>
                  {deal.discountAED > 0 && (
                    <div className="text-[11px] text-slate-500">-{formatAed(deal.discountAED)} promo</div>
                  )}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`font-semibold ${
                      deal.stage === 'won'
                        ? 'text-emerald-700'
                        : deal.stage === 'payment_pending'
                        ? 'text-amber-700'
                        : deal.stage === 'lost'
                        ? 'text-rose-700'
                        : 'text-[#00388f]'
                    }`}
                  >
                    {STAGE_LABELS[deal.stage]}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-[11px] tabular-nums">
                  {deal.reservationId ? (
                    <button
                      type="button"
                      onClick={onNavigateManifest}
                      className="text-[#00388f] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>#{deal.reservationId}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ) : (
                    <span className="text-slate-400">Not issued yet</span>
                  )}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSendQuoteInChat(deal)}
                      className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-[#00388f] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>Send Quote</span>
                    </button>
                    {deal.stage === 'proposal' && (
                      <button
                        type="button"
                        onClick={() => {
                          updateCrmSaleStage(deal.id, 'payment_pending', 'Stripe Payment Link', false);
                          notifySuccess(`Payment link status updated for ${deal.dealCode}.`);
                        }}
                        className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-amber-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CreditCard className="w-3 h-3" />
                        <span>Await Pay</span>
                      </button>
                    )}
                    {(deal.stage === 'proposal' || deal.stage === 'payment_pending') && (
                      <button
                        type="button"
                        onClick={() => handleMarkWonWithBooking(deal)}
                        className="px-2.5 py-1 rounded-[6px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Mark Paid</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New Sales Quote Modal */}
      {isNewDealOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleCreateDeal}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Create CRM Sales Quote</h3>
              <button
                type="button"
                onClick={() => setIsNewDealOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Customer Name *</span>
                <input
                  type="text"
                  required
                  value={dealForm.customerName}
                  onChange={(e) => setDealForm({ ...dealForm, customerName: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">WhatsApp / Phone *</span>
                <input
                  type="text"
                  required
                  value={dealForm.phone}
                  onChange={(e) => setDealForm({ ...dealForm, phone: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Experience</span>
                <select
                  value={dealForm.productId}
                  onChange={(e) => {
                    const p = products.find((item) => item.id === e.target.value);
                    setDealForm({
                      ...dealForm,
                      productId: e.target.value,
                      packageName: p?.packages[0]?.name || dealForm.packageName
                    });
                  }}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Source Channel</span>
                <select
                  value={dealForm.platform}
                  onChange={(e) => {
                    const nextPlat = e.target.value as CrmLeadPlatform;
                    const platRouted = crmPlatforms.find((p) => p.platform === nextPlat)?.routedWhatsAppAccountId;
                    setDealForm({
                      ...dealForm,
                      platform: nextPlat,
                      whatsappAccountId: platRouted || dealForm.whatsappAccountId
                    });
                  }}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {(['whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'website'] as CrmLeadPlatform[]).map(
                    (p) => (
                      <option key={p} value={p}>
                        {CRM_PLATFORM_META[p].label}
                      </option>
                    )
                  )}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Travel Date</span>
                <input
                  type="date"
                  value={dealForm.travelDate}
                  onChange={(e) => setDealForm({ ...dealForm, travelDate: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Attributed WhatsApp Account</span>
                <select
                  value={dealForm.whatsappAccountId}
                  onChange={(e) => setDealForm({ ...dealForm, whatsappAccountId: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {whatsappAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} — {acc.phoneNumber} ({acc.accountType === 'whatsapp_business' ? 'Business' : 'WhatsApp'})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Gross Quote (AED)</span>
                <input
                  type="number"
                  min={0}
                  value={dealForm.amountAED}
                  onChange={(e) => setDealForm({ ...dealForm, amountAED: Number(e.target.value) })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Discount (AED)</span>
                <input
                  type="number"
                  min={0}
                  value={dealForm.discountAED}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, discountAED: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsNewDealOpen(false)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                Save Quote
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
