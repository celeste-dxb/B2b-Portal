import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  MessageSquare,
  ArrowRightCircle,
  Trash2,
  X,
  LayoutGrid,
  List
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { CrmLead, CrmLeadPlatform, CrmLeadPriority, CrmLeadStage } from '../../../types';
import { CRM_LEAD_STAGE_META, CRM_PLATFORM_META } from '../../../data/mockCrmData';
import { PlatformLabel, formatAed } from './crmHelpers';

interface CrmLeadsScreenProps {
  onOpenChatForLead: (leadId: string) => void;
  onNavigateScreen: (screen: string) => void;
}

export const CrmLeadsScreen: React.FC<CrmLeadsScreenProps> = ({
  onOpenChatForLead,
  onNavigateScreen
}) => {
  const {
    crmLeads,
    products,
    users,
    whatsappAccounts,
    crmPlatforms,
    createCrmLead,
    moveCrmLeadStage,
    deleteCrmLead,
    convertCrmLeadToSale
  } = useCeleste();
  const { notifySuccess, notifyWarning, notifyError, confirm } = useNotification();

  const defaultWaAccount = useMemo(
    () => whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0] || null,
    [whatsappAccounts]
  );

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [platformFilter, setPlatformFilter] = useState<'all' | CrmLeadPlatform>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | CrmLeadPriority>('all');
  const [whatsappAccountFilter, setWhatsappAccountFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Lead Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    name: '',
    phone: '',
    email: '',
    platform: 'whatsapp' as CrmLeadPlatform,
    campaignName: '',
    priority: 'hot' as CrmLeadPriority,
    estimatedValueAED: 2400,
    paxCount: 4,
    preferredDate: new Date().toISOString().split('T')[0],
    interestedProductId: products[0]?.id || '',
    assignedStaffName: 'Kareem Farouq',
    whatsappAccountId: defaultWaAccount?.id || '',
    notes: ''
  });

  // Convert Lead Modal
  const [convertingLead, setConvertingLead] = useState<CrmLead | null>(null);
  const [convertForm, setConvertForm] = useState({
    productId: '',
    packageName: '',
    travelDate: '',
    paxCount: 4,
    amountAED: 0,
    discountAED: 0,
    markAsWonBooking: true,
    paymentMethod: 'Stripe Payment Link'
  });

  const staffOptions = useMemo(
    () => users.filter((u) => u.active && (u.role === 'super_admin' || u.role === 'staff')),
    [users]
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return crmLeads.filter((l) => {
      if (platformFilter !== 'all' && l.platform !== platformFilter) return false;
      if (priorityFilter !== 'all' && l.priority !== priorityFilter) return false;
      if (whatsappAccountFilter !== 'all' && l.whatsappAccountId !== whatsappAccountFilter) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.campaignName || '').toLowerCase().includes(q) ||
        (l.interestedProductTitle || '').toLowerCase().includes(q) ||
        (l.whatsappAccountLabel || '').toLowerCase().includes(q)
      );
    });
  }, [crmLeads, platformFilter, priorityFilter, whatsappAccountFilter, searchQuery]);

  const pipelineSummary = useMemo(() => {
    const openLeads = filteredLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const wonLeads = filteredLeads.filter((l) => l.stage === 'won');
    const openValue = openLeads.reduce((acc, l) => acc + l.estimatedValueAED, 0);
    const wonValue = wonLeads.reduce((acc, l) => acc + l.estimatedValueAED, 0);
    return {
      totalCount: filteredLeads.length,
      openCount: openLeads.length,
      openValue,
      wonCount: wonLeads.length,
      wonValue
    };
  }, [filteredLeads]);

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadForm.name.trim() || !newLeadForm.phone.trim()) {
      notifyWarning('Guest name and phone number are required.');
      return;
    }
    const product = products.find((p) => p.id === newLeadForm.interestedProductId) || products[0];
    const platformConn = crmPlatforms.find((p) => p.platform === newLeadForm.platform);
    const selectedWa =
      whatsappAccounts.find((a) => a.id === newLeadForm.whatsappAccountId) ||
      whatsappAccounts.find((a) => a.id === platformConn?.routedWhatsAppAccountId) ||
      defaultWaAccount;

    const created = createCrmLead({
      name: newLeadForm.name.trim(),
      phone: newLeadForm.phone.trim(),
      email: newLeadForm.email.trim() || undefined,
      platform: newLeadForm.platform,
      campaignName:
        newLeadForm.campaignName.trim() ||
        `${CRM_PLATFORM_META[newLeadForm.platform].shortLabel} Direct Inquiry`,
      stage: 'new',
      priority: newLeadForm.priority,
      estimatedValueAED: Number(newLeadForm.estimatedValueAED || 1500),
      paxCount: Math.max(1, Number(newLeadForm.paxCount || 2)),
      preferredDate: newLeadForm.preferredDate,
      interestedProductId: product?.id,
      interestedProductTitle: product?.title,
      interestedPackageName: product?.packages[0]?.name,
      assignedStaffName: newLeadForm.assignedStaffName || 'Kareem Farouq',
      whatsappAccountId: selectedWa?.id,
      whatsappAccountLabel: selectedWa?.label,
      notes: newLeadForm.notes.trim() || 'Added manually inside CRM Lead Pipeline.',
      tags: [CRM_PLATFORM_META[newLeadForm.platform].shortLabel]
    });

    setIsAddModalOpen(false);
    setNewLeadForm({
      name: '',
      phone: '',
      email: '',
      platform: 'whatsapp',
      campaignName: '',
      priority: 'hot',
      estimatedValueAED: 2400,
      paxCount: 4,
      preferredDate: new Date().toISOString().split('T')[0],
      interestedProductId: products[0]?.id || '',
      assignedStaffName: 'Kareem Farouq',
      whatsappAccountId: defaultWaAccount?.id || '',
      notes: ''
    });
    notifySuccess(`Lead "${created.name}" added to New Lead pipeline.`);
  };

  const openConvertModal = (lead: CrmLead) => {
    const product = products.find((p) => p.id === lead.interestedProductId) || products[0];
    setConvertingLead(lead);
    setConvertForm({
      productId: product?.id || '',
      packageName: lead.interestedPackageName || product?.packages[0]?.name || 'Standard VIP',
      travelDate: lead.preferredDate || new Date().toISOString().split('T')[0],
      paxCount: Math.max(1, lead.paxCount || 2),
      amountAED: lead.estimatedValueAED || 1800,
      discountAED: 0,
      markAsWonBooking: true,
      paymentMethod: 'Stripe Payment Link'
    });
  };

  const handleConfirmConvert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingLead) return;
    const result = convertCrmLeadToSale(convertingLead.id, convertForm);
    if (!result.ok) {
      notifyError(result.error || 'Could not convert lead.');
      return;
    }
    setConvertingLead(null);
    notifySuccess(
      result.reservationId
        ? `Converted to paid booking #${result.reservationId} and deal ${result.deal?.dealCode}.`
        : `Created sales proposal ${result.deal?.dealCode}.`
    );
    onNavigateScreen('sales');
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="relative min-w-[230px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search lead name, phone, campaign..."
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-[#00388f]"
            />
          </div>

          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'all' | CrmLeadPlatform)}
            aria-label="Filter leads by platform"
            className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            <option value="all">All Platforms ({crmLeads.length})</option>
            {(['whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'website'] as CrmLeadPlatform[]).map(
              (plat) => (
                <option key={plat} value={plat}>
                  {CRM_PLATFORM_META[plat].shortLabel} (
                  {crmLeads.filter((l) => l.platform === plat).length})
                </option>
              )
            )}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | CrmLeadPriority)}
            aria-label="Filter leads by priority"
            className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            <option value="all">All Priorities</option>
            <option value="hot">Hot Intent</option>
            <option value="warm">Warm Intent</option>
            <option value="cold">Cold / Nurture</option>
          </select>

          <select
            value={whatsappAccountFilter}
            onChange={(e) => setWhatsappAccountFilter(e.target.value)}
            aria-label="Filter leads by linked WhatsApp account"
            className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            <option value="all">All WA Accounts</option>
            {whatsappAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.label} ({crmLeads.filter((l) => l.whatsappAccountId === acc.id).length})
              </option>
            ))}
          </select>

          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Open Pipeline: <strong className="text-slate-900">{formatAed(pipelineSummary.openValue)}</strong> ({pipelineSummary.openCount})
            <span aria-hidden="true" className="mx-1.5">·</span>
            Won: <strong className="text-emerald-700">{formatAed(pipelineSummary.wonValue)}</strong>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex items-center p-0.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px]">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`px-2.5 py-1.5 rounded-[6px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'board' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Pipeline Board</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1.5 rounded-[6px] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'table' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {/* Pipeline Kanban Board View */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-3 items-start">
          {CRM_LEAD_STAGE_META.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.stage === stage.key);
            const stageTotal = stageLeads.reduce((acc, l) => acc + l.estimatedValueAED, 0);
            return (
              <div
                key={stage.key}
                className="bg-white border border-slate-200 rounded-[12px] overflow-hidden flex flex-col"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {stage.label}{' '}
                      <span className="font-mono text-slate-500 font-semibold tabular-nums">
                        ({stageLeads.length})
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {formatAed(stageTotal)}
                    </div>
                  </div>
                </div>

                <div className="p-2.5 space-y-2.5 max-h-[540px] overflow-y-auto">
                  {stageLeads.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-slate-400">
                      No leads in {stage.label}
                    </div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className="p-3 border border-slate-200 rounded-[10px] bg-white space-y-2 hover:border-slate-300 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {lead.name}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                              <PlatformLabel platform={lead.platform} short />
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  lead.priority === 'hot'
                                    ? 'text-rose-700 font-semibold'
                                    : lead.priority === 'warm'
                                    ? 'text-amber-700 font-semibold'
                                    : 'text-slate-500'
                                }
                              >
                                {lead.priority.toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <div className="text-xs font-mono font-bold text-slate-900 tabular-nums shrink-0">
                            {formatAed(lead.estimatedValueAED)}
                          </div>
                        </div>

                        {lead.interestedProductTitle && (
                          <div className="text-[11px] text-slate-600 line-clamp-2 leading-snug">
                            {lead.interestedProductTitle}
                          </div>
                        )}

                        <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {lead.paxCount} guests · {lead.preferredDate || 'Flexible'} · {lead.assignedStaffName || 'Unassigned'}
                        </div>

                        {lead.whatsappAccountLabel && (
                          <div className="text-[11px] text-[#00388f] truncate">
                            Line: {lead.whatsappAccountLabel}
                          </div>
                        )}

                        <div className="pt-1.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5">
                          <select
                            value={lead.stage}
                            onChange={(e) =>
                              moveCrmLeadStage(lead.id, e.target.value as CrmLeadStage)
                            }
                            aria-label={`Change stage for ${lead.name}`}
                            className="bg-[#f4f5f8] border border-slate-200 rounded-[6px] px-1.5 py-1 text-[11px] font-medium text-slate-700"
                          >
                            {CRM_LEAD_STAGE_META.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenChatForLead(lead.id)}
                              title="Open Omnichannel Chat"
                              className="p-1.5 rounded-[6px] border border-slate-200 text-[#00388f] hover:bg-[#e8f0fe] cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                            {lead.stage !== 'won' && (
                              <button
                                type="button"
                                onClick={() => openConvertModal(lead)}
                                title="Convert to Sale / Booking"
                                className="p-1.5 rounded-[6px] border border-slate-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <ArrowRightCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-slate-200 rounded-[12px] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4">Lead Contact</th>
                <th className="py-2.5 px-4">Source Platform</th>
                <th className="py-2.5 px-4">Interested Experience</th>
                <th className="py-2.5 px-4">Owner</th>
                <th className="py-2.5 px-4 text-right">Est. Value</th>
                <th className="py-2.5 px-4">Stage</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4">
                    <div className="font-bold text-slate-900">{lead.name}</div>
                    <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {lead.phone} · {lead.paxCount} guests
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <PlatformLabel platform={lead.platform} short />
                    {(lead.campaignName || lead.whatsappAccountLabel) && (
                      <div className="text-[11px] text-slate-500 truncate max-w-[200px] mt-0.5">
                        {lead.campaignName || ''}
                        {lead.campaignName && lead.whatsappAccountLabel ? ' · ' : ''}
                        {lead.whatsappAccountLabel ? (
                          <span className="text-[#00388f]">{lead.whatsappAccountLabel}</span>
                        ) : null}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 max-w-[240px]">
                    <div className="text-slate-800 truncate">{lead.interestedProductTitle || 'Custom Inquiry'}</div>
                    <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                      Date: {lead.preferredDate || 'Flexible'}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700">{lead.assignedStaffName || 'Unassigned'}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                    {formatAed(lead.estimatedValueAED)}
                  </td>
                  <td className="py-2.5 px-4">
                    <select
                      value={lead.stage}
                      onChange={(e) => moveCrmLeadStage(lead.id, e.target.value as CrmLeadStage)}
                      className="bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-xs font-medium text-slate-800"
                    >
                      {CRM_LEAD_STAGE_META.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenChatForLead(lead.id)}
                        className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-[#00388f] cursor-pointer"
                      >
                        Chat
                      </button>
                      {lead.stage !== 'won' && (
                        <button
                          type="button"
                          onClick={() => openConvertModal(lead)}
                          className="px-2.5 py-1 rounded-[6px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-semibold text-emerald-800 cursor-pointer"
                        >
                          Convert
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete Lead?',
                            message: `Remove ${lead.name} from the CRM lead pipeline?`,
                            confirmLabel: 'Delete',
                            severity: 'warning'
                          });
                          if (ok) {
                            deleteCrmLead(lead.id);
                            notifyWarning(`Deleted lead ${lead.name}.`);
                          }
                        }}
                        className="p-1.5 rounded-[6px] text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                        title="Delete lead"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Lead Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleCreateLead}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Add Omnichannel CRM Lead</h3>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Guest Full Name *</span>
                <input
                  type="text"
                  required
                  value={newLeadForm.name}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                  placeholder="e.g. Layla Al Hashimi"
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">WhatsApp / Phone *</span>
                <input
                  type="text"
                  required
                  value={newLeadForm.phone}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                  placeholder="+971 50 123 4567"
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Source Platform</span>
                <select
                  value={newLeadForm.platform}
                  onChange={(e) => {
                    const nextPlat = e.target.value as CrmLeadPlatform;
                    const platRouted = crmPlatforms.find((p) => p.platform === nextPlat)?.routedWhatsAppAccountId;
                    setNewLeadForm({
                      ...newLeadForm,
                      platform: nextPlat,
                      whatsappAccountId: platRouted || newLeadForm.whatsappAccountId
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
                <span className="font-semibold text-slate-700">Priority</span>
                <select
                  value={newLeadForm.priority}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, priority: e.target.value as CrmLeadPriority })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  <option value="hot">Hot</option>
                  <option value="warm">Warm</option>
                  <option value="cold">Cold</option>
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Attributed WhatsApp Account</span>
                <select
                  value={newLeadForm.whatsappAccountId}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, whatsappAccountId: e.target.value })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {whatsappAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} — {acc.phoneNumber} ({acc.accountType === 'whatsapp_business' ? 'Business' : 'WhatsApp'})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Interested Experience</span>
                <select
                  value={newLeadForm.interestedProductId}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, interestedProductId: e.target.value })
                  }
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
                <span className="font-semibold text-slate-700">Estimated Value (AED)</span>
                <input
                  type="number"
                  min={0}
                  value={newLeadForm.estimatedValueAED}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, estimatedValueAED: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Assign Staff</span>
                <select
                  value={newLeadForm.assignedStaffName}
                  onChange={(e) =>
                    setNewLeadForm({ ...newLeadForm, assignedStaffName: e.target.value })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {staffOptions.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Notes</span>
                <textarea
                  rows={2}
                  value={newLeadForm.notes}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-[8px] px-3 py-1.5"
                  placeholder="Requested charter details, hotel pickup location..."
                />
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                Save Lead
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Convert Lead to Deal / Booking Modal */}
      {convertingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleConfirmConvert}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Convert Lead to Sale &amp; Booking
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {convertingLead.name} · {CRM_PLATFORM_META[convertingLead.platform].label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConvertingLead(null)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Experience</span>
                <select
                  value={convertForm.productId}
                  onChange={(e) => {
                    const p = products.find((item) => item.id === e.target.value);
                    setConvertForm({
                      ...convertForm,
                      productId: e.target.value,
                      packageName: p?.packages[0]?.name || convertForm.packageName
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
                <span className="font-semibold text-slate-700">Package Tier</span>
                <input
                  type="text"
                  value={convertForm.packageName}
                  onChange={(e) => setConvertForm({ ...convertForm, packageName: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Departure Date</span>
                <input
                  type="date"
                  value={convertForm.travelDate}
                  onChange={(e) => setConvertForm({ ...convertForm, travelDate: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Guests (Pax)</span>
                <input
                  type="number"
                  min={1}
                  value={convertForm.paxCount}
                  onChange={(e) =>
                    setConvertForm({ ...convertForm, paxCount: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Gross Deal Value (AED)</span>
                <input
                  type="number"
                  min={0}
                  value={convertForm.amountAED}
                  onChange={(e) =>
                    setConvertForm({ ...convertForm, amountAED: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>

              <label className="sm:col-span-2 flex items-center gap-2 pt-1 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={convertForm.markAsWonBooking}
                  onChange={(e) =>
                    setConvertForm({ ...convertForm, markAsWonBooking: e.target.checked })
                  }
                  className="rounded border-slate-300 text-[#00388f]"
                />
                <span>Confirm immediately as Won Sale &amp; add to Reservations Manifest</span>
              </label>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConvertingLead(null)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                {convertForm.markAsWonBooking ? 'Confirm Won Booking' : 'Create Proposal'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
