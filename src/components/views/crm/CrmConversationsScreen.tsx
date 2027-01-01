import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Send,
  StickyNote,
  CheckCircle2,
  UserCheck,
  FileText,
  ShoppingBag,
  Sparkles,
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCheck,
  Clock,
  MessageSquarePlus
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { CrmConversationStatus, CrmLeadPlatform } from '../../../types';
import { CRM_PLATFORM_META } from '../../../data/mockCrmData';
import { PlatformIcon, PlatformLabel, formatAed } from './crmHelpers';

interface CrmConversationsScreenProps {
  selectedConversationId: string | null;
  onSelectConversationId: (id: string | null) => void;
  draftPresetText?: string | null;
  onClearDraftPreset?: () => void;
  onNavigateScreen: (screen: string) => void;
}

const CHANNEL_FILTERS: Array<{ key: 'all' | CrmLeadPlatform; label: string }> = [
  { key: 'all', label: 'All Channels' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'google', label: 'Google' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'website', label: 'Website' }
];

export const CrmConversationsScreen: React.FC<CrmConversationsScreenProps> = ({
  selectedConversationId,
  onSelectConversationId,
  draftPresetText,
  onClearDraftPreset,
  onNavigateScreen
}) => {
  const {
    crmConversations,
    crmLeads,
    whatsappAccounts,
    whatsappTemplates,
    products,
    users,
    whatsappStatus,
    sendCrmConversationMessage,
    addCrmInternalNote,
    updateCrmConversationStatus,
    assignCrmConversation,
    assignConversationWhatsAppAccount,
    markCrmConversationRead,
    simulateInboundCrmMessage,
    convertCrmLeadToSale
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyError } = useNotification();

  const [channelFilter, setChannelFilter] = useState<'all' | CrmLeadPlatform>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmConversationStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [composerMode, setComposerMode] = useState<'reply' | 'note'>('reply');
  const [draftText, setDraftText] = useState('');
  const [selectedReplyAccountId, setSelectedReplyAccountId] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [showCatalogPicker, setShowCatalogPicker] = useState(false);
  const [showSimInput, setShowSimInput] = useState(false);
  const [simInboundText, setSimInboundText] = useState('Hi, what is the price for 6 guests tomorrow?');

  const staffOptions = useMemo(
    () => users.filter((u) => u.active && (u.role === 'super_admin' || u.role === 'staff')),
    [users]
  );

  const defaultWaAccount = useMemo(
    () => whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0],
    [whatsappAccounts]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return crmConversations.filter((conv) => {
      if (channelFilter !== 'all' && conv.platform !== channelFilter) return false;
      if (accountFilter === 'unassigned_line' && conv.whatsappAccountId) return false;
      if (
        accountFilter !== 'all' &&
        accountFilter !== 'unassigned_line' &&
        conv.whatsappAccountId !== accountFilter
      ) {
        return false;
      }
      if (statusFilter !== 'all' && conv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        conv.contactName.toLowerCase().includes(q) ||
        conv.phone.toLowerCase().includes(q) ||
        conv.contactHandle.toLowerCase().includes(q) ||
        conv.lastMessagePreview.toLowerCase().includes(q) ||
        (conv.whatsappAccountLabel || '').toLowerCase().includes(q) ||
        (conv.campaignSource || '').toLowerCase().includes(q)
      );
    });
  }, [crmConversations, channelFilter, accountFilter, statusFilter, searchQuery]);

  const activeConversation = useMemo(() => {
    if (selectedConversationId) {
      const exact = crmConversations.find((c) => c.id === selectedConversationId);
      if (exact) return exact;
    }
    return filteredConversations[0] || null;
  }, [crmConversations, selectedConversationId, filteredConversations]);

  useEffect(() => {
    if (activeConversation?.whatsappAccountId) {
      setSelectedReplyAccountId(activeConversation.whatsappAccountId);
    } else if (defaultWaAccount?.id) {
      setSelectedReplyAccountId(defaultWaAccount.id);
    }
  }, [activeConversation?.id, activeConversation?.whatsappAccountId, defaultWaAccount?.id]);

  const activeReplyAccount = useMemo(
    () =>
      whatsappAccounts.find((a) => a.id === selectedReplyAccountId) ||
      whatsappAccounts.find((a) => a.id === activeConversation?.whatsappAccountId) ||
      defaultWaAccount,
    [whatsappAccounts, selectedReplyAccountId, activeConversation?.whatsappAccountId, defaultWaAccount]
  );

  const linkedLead = useMemo(() => {
    if (!activeConversation?.leadId) return null;
    return crmLeads.find((l) => l.id === activeConversation.leadId) || null;
  }, [crmLeads, activeConversation]);

  useEffect(() => {
    if (draftPresetText && draftPresetText.trim()) {
      setComposerMode('reply');
      setDraftText(draftPresetText);
      onClearDraftPreset?.();
    }
  }, [draftPresetText, onClearDraftPreset]);

  const handleOpenThread = (convId: string) => {
    onSelectConversationId(convId);
    markCrmConversationRead(convId);
  };

  const handleSendComposer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draftText.trim()) return;

    if (composerMode === 'note') {
      addCrmInternalNote(activeConversation.id, draftText);
      setDraftText('');
      notifySuccess('Internal team note saved to conversation timeline.');
      return;
    }

    setIsSending(true);
    const result = await sendCrmConversationMessage(activeConversation.id, draftText, {
      accountId: activeReplyAccount?.id
    });
    setIsSending(false);
    if (!result.ok) {
      notifyError(result.error || 'Failed to send reply.');
      return;
    }
    setDraftText('');
    if (activeConversation.platform === 'whatsapp') {
      notifySuccess(
        result.mode === 'qr_linked'
          ? `WhatsApp reply delivered via ${activeReplyAccount?.label || 'linked device'}.`
          : result.mode === 'live_api'
          ? `WhatsApp Cloud API reply dispatched (${activeReplyAccount?.label || 'WABA'}).`
          : `WhatsApp reply recorded (${activeReplyAccount?.label || 'CRM Sandbox'}).`
      );
    } else {
      notifySuccess(`Reply posted to ${CRM_PLATFORM_META[activeConversation.platform].shortLabel} thread.`);
    }
  };

  const handleInsertTemplate = (templateId: string) => {
    const tpl = whatsappTemplates.find((t) => t.id === templateId);
    if (!tpl || !activeConversation) return;
    const populated = tpl.bodyText
      .replace('{{1}}', activeConversation.contactName.split(' ')[0] || 'Guest')
      .replace('{{2}}', activeConversation.linkedProductTitle || 'Dubai Marina Luxury Cruise')
      .replace('{{3}}', linkedLead?.preferredDate || 'this weekend')
      .replace('{{4}}', '17:00 – 19:00')
      .replace('{{5}}', linkedLead?.id.slice(-6).toUpperCase() || 'VIP-INQ')
      .replace('{{6}}', 'Dubai Harbour Slip 14 Gate 1');
    setComposerMode('reply');
    setDraftText(populated);
    setShowTemplatePicker(false);
  };

  const handleInsertProductCard = async (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod || !activeConversation) return;
    const basePkg = prod.packages[0];
    const pitchText = `Featured Experience: ${prod.title}\nLocation: ${prod.location} · Duration: ${prod.duration}\nStarting From: ${formatAed(
      basePkg?.pricing.adult || 165
    )}/adult (${basePkg?.name || 'Standard Pack'})\nReply with your preferred date & guest count to confirm boarding passes.`;

    setShowCatalogPicker(false);
    setIsSending(true);
    const res = await sendCrmConversationMessage(activeConversation.id, pitchText, {
      attachmentProductId: prod.id,
      attachmentProductTitle: prod.title,
      accountId: activeReplyAccount?.id
    });
    setIsSending(false);
    if (res.ok) {
      notifySuccess(`Sent catalog card "${prod.title}" to ${activeConversation.contactName}.`);
    } else {
      notifyError(res.error || 'Could not dispatch catalog card.');
    }
  };

  const handleSimulateInbound = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !simInboundText.trim()) return;
    const res = simulateInboundCrmMessage(activeConversation.id, simInboundText);
    setShowSimInput(false);
    if (res.autoReplyTriggered) {
      notifyInfo(
        `Inbound message received & Auto-Reply "${res.autoReplyTriggered.name}" triggered automatically.`
      );
    } else {
      notifyInfo(`Inbound ${CRM_PLATFORM_META[activeConversation.platform].shortLabel} message logged.`);
    }
  };

  const handleCreateQuickQuote = () => {
    if (!activeConversation) return;
    if (linkedLead) {
      const res = convertCrmLeadToSale(linkedLead.id, { markAsWonBooking: false });
      if (res.ok && res.deal) {
        notifySuccess(
          `Created sales proposal ${res.deal.dealCode} (${formatAed(res.deal.netAmountAED)}).`
        );
        onNavigateScreen('sales');
      } else {
        notifyError(res.error || 'Unable to generate sales quote.');
      }
      return;
    }
    notifyInfo('Open Sales tab to create a new deal for this contact.');
    onNavigateScreen('sales');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
      {/* Top Omnichannel Filter Bar */}
      <div className="px-4 py-3 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] overflow-x-auto">
          {CHANNEL_FILTERS.map((ch) => {
            const count =
              ch.key === 'all'
                ? crmConversations.length
                : crmConversations.filter((c) => c.platform === ch.key).length;
            const active = channelFilter === ch.key;
            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => setChannelFilter(ch.key)}
                className={`px-2.5 py-1.5 rounded-[6px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ch.key !== 'all' && <PlatformIcon platform={ch.key} className="w-3.5 h-3.5" />}
                <span>{ch.label}</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            aria-label="Filter conversations by linked WhatsApp account"
            className="min-h-[34px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            <option value="all">All WA Accounts ({crmConversations.length})</option>
            {whatsappAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.label} ({crmConversations.filter((c) => c.whatsappAccountId === acc.id).length})
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-0.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px]">
            {(['all', 'open', 'pending', 'resolved'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold capitalize cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigateScreen('platforms')}
            className="min-h-[34px] px-3 py-1 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>Channel Setup</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Master-Detail Inbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
        {/* Left: Conversation Threads List */}
        <div
          className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col ${
            selectedConversationId ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search guest, phone, handle, or campaign..."
                className="w-full min-h-[36px] pl-8 pr-3 py-1.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-[#00388f]"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-200 overflow-y-auto max-h-[600px]">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <div className="text-xs font-semibold text-slate-800">No Matching Conversations</div>
                <p className="text-xs text-slate-500">
                  Capture a lead from Facebook, Instagram, or WhatsApp to start chatting.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateScreen('platforms')}
                  className="px-3 py-1.5 rounded-[8px] bg-[#00388f] text-white text-xs font-semibold cursor-pointer"
                >
                  Simulate Lead Webhook
                </button>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConversation?.id === conv.id;
                const platMeta = CRM_PLATFORM_META[conv.platform];
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleOpenThread(conv.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer block ${
                      isSelected ? 'bg-[#e8f0fe]/60' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <PlatformIcon platform={conv.platform} className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {conv.contactName}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span className="font-mono text-[11px] font-bold text-[#00388f] tabular-nums">
                              ({conv.unreadCount} new)
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5 truncate">
                          <span>{platMeta.shortLabel}</span>
                          {conv.whatsappAccountLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#00388f] font-medium truncate">
                                {conv.whatsappAccountLabel}
                              </span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums truncate">{conv.contactHandle}</span>
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                        {conv.lastMessageAt.slice(-5)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                      {conv.lastMessagePreview}
                    </p>

                    <div className="flex items-center justify-between gap-2 mt-2 text-[11px] text-slate-500">
                      <span className="truncate">
                        {conv.assignedStaffName || 'Unassigned'} ·{' '}
                        <span
                          className={
                            conv.status === 'open'
                              ? 'text-emerald-700 font-semibold'
                              : conv.status === 'pending'
                              ? 'text-amber-700 font-semibold'
                              : 'text-slate-500'
                          }
                        >
                          {conv.status.charAt(0).toUpperCase() + conv.status.slice(1)}
                        </span>
                      </span>
                      {conv.linkedProductTitle && (
                        <span className="truncate max-w-[140px] text-slate-400">
                          {conv.linkedProductTitle}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center + Right: Active Chat Thread & Contact Context */}
        <div
          className={`lg:col-span-8 flex flex-col ${
            selectedConversationId ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-2">
              <div className="text-sm font-bold text-slate-900">Select a Conversation</div>
              <p className="text-xs text-slate-500 max-w-md">
                Choose any WhatsApp, Facebook Messenger, Instagram DM, Google, or Website thread from the left panel to reply or dispatch a catalog experience.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => onSelectConversationId(null)}
                    className="lg:hidden p-1.5 rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                    aria-label="Back to thread list"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {activeConversation.contactName}
                      </h3>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <PlatformLabel platform={activeConversation.platform} short />
                      {linkedLead && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-xs font-mono font-semibold text-[#00388f] tabular-nums">
                            {formatAed(linkedLead.estimatedValueAED)}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono tabular-nums">{activeConversation.phone}</span>
                      {activeConversation.campaignSource && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{activeConversation.campaignSource}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={activeConversation.whatsappAccountId || defaultWaAccount?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      assignConversationWhatsAppAccount(activeConversation.id, nextId);
                      setSelectedReplyAccountId(nextId);
                      const acc = whatsappAccounts.find((a) => a.id === nextId);
                      if (acc) notifyInfo(`Assigned thread to WhatsApp line "${acc.label}".`);
                    }}
                    aria-label="Assign handling WhatsApp account"
                    className="min-h-[34px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-[#00388f]"
                  >
                    {whatsappAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        Line: {acc.label}
                      </option>
                    ))}
                  </select>

                  <select
                    value={activeConversation.assignedStaffName || ''}
                    onChange={(e) => assignCrmConversation(activeConversation.id, e.target.value)}
                    aria-label="Assign conversation owner"
                    className="min-h-[34px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    <option value="">Unassigned</option>
                    {staffOptions.map((staff) => (
                      <option key={staff.id} value={staff.name}>
                        {staff.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleCreateQuickQuote}
                    className="min-h-[34px] px-3 py-1 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-[#00388f] cursor-pointer whitespace-nowrap"
                  >
                    Create Quote / Deal
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateCrmConversationStatus(
                        activeConversation.id,
                        activeConversation.status === 'resolved' ? 'open' : 'resolved'
                      )
                    }
                    className={`min-h-[34px] px-3 py-1 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      activeConversation.status === 'resolved'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{activeConversation.status === 'resolved' ? 'Reopen' : 'Resolve'}</span>
                  </button>
                </div>
              </div>

              {/* Message Timeline */}
              <div className="flex-1 p-4 space-y-3 bg-[#f4f5f8]/70 overflow-y-auto max-h-[400px]">
                {activeConversation.messages.map((msg) => {
                  if (msg.direction === 'note') {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <div className="max-w-lg w-full bg-amber-50 border border-amber-200 rounded-[8px] px-3.5 py-2 text-xs text-amber-950">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-amber-800 mb-0.5">
                            <span>
                              Team Note · {msg.senderName}
                            </span>
                            <span className="font-mono tabular-nums">{msg.timestamp}</span>
                          </div>
                          <p className="leading-relaxed">{msg.text.replace(/^Internal Note:\s*/i, '')}</p>
                        </div>
                      </div>
                    );
                  }

                  const isOutbound = msg.direction === 'outbound';
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isOutbound ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-[10px] px-3.5 py-2.5 border text-xs space-y-1 ${
                          isOutbound
                            ? 'bg-[#00388f] text-white border-[#00388f]'
                            : 'bg-white text-slate-900 border-slate-200'
                        }`}
                      >
                        <div
                          className={`flex items-center justify-between gap-3 text-[11px] ${
                            isOutbound ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          <span className="font-semibold">{msg.senderName}</span>
                          <span className="font-mono tabular-nums">{msg.timestamp.slice(-5)}</span>
                        </div>
                        {msg.attachmentProductTitle && (
                          <div
                            className={`text-[11px] font-semibold px-2 py-1 rounded-[6px] ${
                              isOutbound
                                ? 'bg-white/10 text-white'
                                : 'bg-slate-100 text-slate-800'
                            }`}
                          >
                            Catalog Experience: {msg.attachmentProductTitle}
                          </div>
                        )}
                        <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                        {isOutbound && (
                          <div className="flex items-center justify-end gap-1 text-[11px] text-blue-100">
                            {msg.status === 'read' ? (
                              <CheckCheck className="w-3 h-3" />
                            ) : msg.status === 'delivered' ? (
                              <CheckCheck className="w-3 h-3 opacity-80" />
                            ) : msg.status === 'failed' ? (
                              <Clock className="w-3 h-3 text-rose-200" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )}
                            <span className="capitalize">{msg.status}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Assist Drawers (Templates / Catalog / Simulate Inbound) */}
              {showTemplatePicker && (
                <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>Insert Approved WhatsApp Template</span>
                    <button
                      type="button"
                      onClick={() => setShowTemplatePicker(false)}
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto">
                    {whatsappTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => handleInsertTemplate(tpl.id)}
                        className="text-left p-2.5 bg-white hover:bg-[#e8f0fe]/60 border border-slate-200 rounded-[8px] cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {tpl.displayName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {tpl.category} · {tpl.name}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showCatalogPicker && (
                <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-800">
                    <span>Send Product Catalog Card</span>
                    <button
                      type="button"
                      onClick={() => setShowCatalogPicker(false)}
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {products.slice(0, 8).map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => void handleInsertProductCard(prod.id)}
                        className="text-left p-2.5 bg-white hover:bg-[#e8f0fe]/60 border border-slate-200 rounded-[8px] cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {prod.title}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {prod.category} · {prod.duration}
                          </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#00388f] shrink-0 tabular-nums">
                          {formatAed(prod.packages[0]?.pricing.adult || 165)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showSimInput && (
                <form
                  onSubmit={handleSimulateInbound}
                  className="px-4 py-2.5 border-t border-slate-200 bg-amber-50/70 flex flex-wrap items-center gap-2"
                >
                  <span className="text-[11px] font-semibold text-amber-900">
                    Simulate Guest Reply (Tests Auto-Replies):
                  </span>
                  <input
                    type="text"
                    value={simInboundText}
                    onChange={(e) => setSimInboundText(e.target.value)}
                    className="flex-1 min-w-[200px] min-h-[32px] bg-white border border-amber-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-900"
                    placeholder="Type a guest message e.g. 'price for sunset yacht'..."
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-[6px] bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Trigger Inbound
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSimInput(false)}
                    className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}

              {/* Composer */}
              <form onSubmit={handleSendComposer} className="p-3.5 border-t border-slate-200 bg-white space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-0.5 bg-[#f4f5f8] border border-slate-200 rounded-[6px]">
                      <button
                        type="button"
                        onClick={() => setComposerMode('reply')}
                        className={`px-2.5 py-1 rounded-[5px] text-[11px] font-semibold cursor-pointer ${
                          composerMode === 'reply'
                            ? 'bg-white text-[#00388f] border border-slate-200'
                            : 'text-slate-600'
                        }`}
                      >
                        Reply ({CRM_PLATFORM_META[activeConversation.platform].shortLabel})
                      </button>
                      <button
                        type="button"
                        onClick={() => setComposerMode('note')}
                        className={`px-2.5 py-1 rounded-[5px] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          composerMode === 'note'
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'text-slate-600'
                        }`}
                      >
                        <StickyNote className="w-3 h-3" />
                        <span>Internal Note</span>
                      </button>
                    </div>

                    {composerMode === 'reply' && activeConversation.platform === 'whatsapp' && (
                      <select
                        value={activeReplyAccount?.id || ''}
                        onChange={(e) => setSelectedReplyAccountId(e.target.value)}
                        aria-label="Select outgoing WhatsApp sending account"
                        className="min-h-[28px] bg-white border border-slate-300 rounded-[6px] px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {whatsappAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            From: {acc.label} ({acc.status === 'connected' ? 'Live' : 'Sandbox'})
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowCatalogPicker((v) => !v);
                        setShowTemplatePicker(false);
                      }}
                      className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <ShoppingBag className="w-3 h-3 text-[#00388f]" />
                      <span>Catalog Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowTemplatePicker((v) => !v);
                        setShowCatalogPicker(false);
                      }}
                      className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3 h-3 text-[#00388f]" />
                      <span>Template</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSimInput((v) => !v)}
                      className="px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3 h-3 text-slate-500" />
                      <span>Test Inbound</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={
                      composerMode === 'note'
                        ? 'Write an internal note visible only to Celeste Holidays staff...'
                        : activeConversation.platform === 'whatsapp'
                        ? `Reply via ${activeReplyAccount?.label || 'WhatsApp'} (${
                            activeReplyAccount?.status === 'connected'
                              ? activeReplyAccount.connectionMethod === 'cloud_api'
                                ? 'Cloud API'
                                : 'Live QR Device'
                              : whatsappStatus.mode === 'live_api'
                              ? 'Cloud API'
                              : 'CRM Sandbox'
                          })...`
                        : `Reply on ${CRM_PLATFORM_META[activeConversation.platform].label}...`
                    }
                    className={`flex-1 rounded-[8px] border px-3 py-2 text-xs text-slate-900 focus:outline-none ${
                      composerMode === 'note'
                        ? 'bg-amber-50/50 border-amber-300 focus:border-amber-500'
                        : 'bg-white border-slate-300 focus:border-[#00388f]'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={isSending || !draftText.trim()}
                    className={`min-h-[42px] px-4 py-2 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                      composerMode === 'note'
                        ? 'bg-amber-700 hover:bg-amber-800 text-white'
                        : 'bg-[#00388f] hover:bg-[#002d73] text-white'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSending ? 'Sending...' : composerMode === 'note' ? 'Add Note' : 'Send'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-slate-400" />
                    <span>Assigned: {activeConversation.assignedStaffName || 'Unassigned'}</span>
                  </span>
                  {linkedLead && (
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#00388f]" />
                      <span>
                        Pipeline Stage: <strong className="uppercase">{linkedLead.stage.replace('_', ' ')}</strong>
                      </span>
                    </span>
                  )}
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
