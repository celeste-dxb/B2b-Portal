import React, { useMemo, useState } from 'react';
import {
  Copy,
  QrCode,
  Sliders,
  Zap,
  CheckCircle2,
  X,
  Unlink,
  Link2,
  Plus,
  Smartphone,
  Trash2,
  Edit2,
  Star
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import {
  CrmLeadPlatform,
  CrmPlatformConnection,
  WhatsAppAccountType,
  WhatsAppConnectionMethod,
  WhatsAppLinkedAccountProfile
} from '../../../types';
import { CRM_PLATFORM_META } from '../../../data/mockCrmData';
import { PlatformIcon, formatAed } from './crmHelpers';

interface CrmPlatformsScreenProps {
  onOpenQrConnectModal: (accountId?: string) => void;
  onOpenCapturedConversation: (convId: string) => void;
}

const ALL_CHANNEL_OPTIONS: CrmLeadPlatform[] = [
  'whatsapp',
  'facebook',
  'instagram',
  'google',
  'tiktok',
  'website'
];

export const CrmPlatformsScreen: React.FC<CrmPlatformsScreenProps> = ({
  onOpenQrConnectModal,
  onOpenCapturedConversation
}) => {
  const {
    crmPlatforms,
    whatsappAccounts,
    crmConversations,
    crmLeads,
    crmSales,
    products,
    users,
    whatsappStatus,
    connectCrmPlatform,
    disconnectCrmPlatform,
    updateCrmPlatform,
    captureWebhookLead,
    addWhatsAppAccount,
    updateWhatsAppAccount,
    removeWhatsAppAccount,
    setDefaultWhatsAppAccount,
    disconnectWhatsAppAccountQr
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyWarning, notifyError, confirm } = useNotification();

  const [editingPlatform, setEditingPlatform] = useState<CrmPlatformConnection | null>(null);
  const [configForm, setConfigForm] = useState({
    accountHandle: '',
    accountId: '',
    autoAssignTo: 'Kareem Farouq',
    adSpendAED: 0,
    autoWelcomeEnabled: true,
    routedWhatsAppAccountId: ''
  });

  // Add / Edit WhatsApp Account Modal
  const [isWaModalOpen, setIsWaModalOpen] = useState(false);
  const [editingWaAccount, setEditingWaAccount] = useState<WhatsAppLinkedAccountProfile | null>(null);
  const [waForm, setWaForm] = useState({
    label: '',
    accountType: 'whatsapp_business' as WhatsAppAccountType,
    connectionMethod: 'qr_device' as WhatsAppConnectionMethod,
    phoneNumber: '',
    displayName: '',
    assignedAgentName: 'Kareem Farouq',
    routedLeadChannels: ['whatsapp'] as CrmLeadPlatform[],
    isDefault: false,
    openQrAfterSave: true
  });

  // Webhook Test Lead Capture Drawer
  const [simTargetPlatform, setSimTargetPlatform] = useState<CrmLeadPlatform | null>(null);
  const [simLeadForm, setSimLeadForm] = useState({
    name: 'Zayd Al Maktoum',
    phone: '+971559014482',
    email: 'zayd@dubaivip.ae',
    campaignName: '',
    message: 'Hi! Saw your Marina Yacht ad — looking for price & availability for 8 guests Friday.',
    productId: products[0]?.id || '',
    estimatedValueAED: 4200,
    paxCount: 8,
    whatsappAccountId: ''
  });
  const [isSubmittingSim, setIsSubmittingSim] = useState(false);

  const staffOptions = useMemo(
    () => users.filter((u) => u.active && (u.role === 'super_admin' || u.role === 'staff')),
    [users]
  );

  const defaultWaAccount = useMemo(
    () => whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0],
    [whatsappAccounts]
  );

  const connectedWaCount = useMemo(
    () => whatsappAccounts.filter((a) => a.status === 'connected').length,
    [whatsappAccounts]
  );

  const openConfig = (conn: CrmPlatformConnection) => {
    setEditingPlatform(conn);
    setConfigForm({
      accountHandle: conn.accountHandle,
      accountId: conn.accountId,
      autoAssignTo: conn.autoAssignTo,
      adSpendAED: conn.adSpendAED,
      autoWelcomeEnabled: conn.autoWelcomeEnabled,
      routedWhatsAppAccountId: conn.routedWhatsAppAccountId || defaultWaAccount?.id || ''
    });
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlatform) return;
    updateCrmPlatform(editingPlatform.platform, {
      accountHandle: configForm.accountHandle.trim() || editingPlatform.accountHandle,
      accountId: configForm.accountId.trim() || editingPlatform.accountId,
      autoAssignTo: configForm.autoAssignTo,
      adSpendAED: Math.max(0, Number(configForm.adSpendAED || 0)),
      autoWelcomeEnabled: configForm.autoWelcomeEnabled,
      routedWhatsAppAccountId: configForm.routedWhatsAppAccountId || undefined
    });
    if (!editingPlatform.connected) {
      connectCrmPlatform(editingPlatform.platform);
    }
    notifySuccess(`Updated ${editingPlatform.displayName} integration & WhatsApp routing.`);
    setEditingPlatform(null);
  };

  const openAddWaModal = () => {
    setEditingWaAccount(null);
    setWaForm({
      label: '',
      accountType: 'whatsapp_business',
      connectionMethod: 'qr_device',
      phoneNumber: '',
      displayName: '',
      assignedAgentName: staffOptions[0]?.name || 'Kareem Farouq',
      routedLeadChannels: ['whatsapp'],
      isDefault: false,
      openQrAfterSave: true
    });
    setIsWaModalOpen(true);
  };

  const openEditWaModal = (acc: WhatsAppLinkedAccountProfile) => {
    setEditingWaAccount(acc);
    setWaForm({
      label: acc.label,
      accountType: acc.accountType,
      connectionMethod: acc.connectionMethod,
      phoneNumber: acc.phoneNumber,
      displayName: acc.displayName,
      assignedAgentName: acc.assignedAgentName,
      routedLeadChannels: [...acc.routedLeadChannels],
      isDefault: acc.isDefault,
      openQrAfterSave: false
    });
    setIsWaModalOpen(true);
  };

  const handleSaveWaAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waForm.label.trim()) {
      notifyWarning('Enter an account label (e.g. "Airport Transfers WhatsApp").');
      return;
    }

    if (editingWaAccount) {
      updateWhatsAppAccount(editingWaAccount.id, {
        label: waForm.label.trim(),
        accountType: waForm.accountType,
        connectionMethod: waForm.connectionMethod,
        phoneNumber: waForm.phoneNumber.trim() || editingWaAccount.phoneNumber,
        displayName: waForm.displayName.trim() || waForm.label.trim(),
        assignedAgentName: waForm.assignedAgentName,
        routedLeadChannels: waForm.routedLeadChannels,
        isDefault: waForm.isDefault
      });
      notifySuccess(`Updated WhatsApp account "${waForm.label.trim()}".`);
      setIsWaModalOpen(false);
      return;
    }

    const created = addWhatsAppAccount({
      label: waForm.label.trim(),
      accountType: waForm.accountType,
      connectionMethod: waForm.connectionMethod,
      phoneNumber: waForm.phoneNumber.trim() || 'Pending QR Scan',
      displayName: waForm.displayName.trim() || waForm.label.trim(),
      assignedAgentName: waForm.assignedAgentName,
      routedLeadChannels: waForm.routedLeadChannels,
      isDefault: waForm.isDefault
    });
    setIsWaModalOpen(false);
    notifySuccess(`Added "${created.label}" to linked WhatsApp lines.`);
    if (waForm.openQrAfterSave && waForm.connectionMethod === 'qr_device') {
      onOpenQrConnectModal(created.id);
    }
  };

  const handleRemoveWaAccount = async (acc: WhatsAppLinkedAccountProfile) => {
    if (whatsappAccounts.length <= 1) {
      notifyWarning('Keep at least one WhatsApp account configured.');
      return;
    }
    const ok = await confirm({
      title: `Remove ${acc.label}?`,
      message: `Unlink ${acc.phoneNumber} (${
        acc.accountType === 'whatsapp_business' ? 'WhatsApp Business' : 'Standard WhatsApp'
      }) and disconnect its QR device session if active?`,
      confirmLabel: 'Remove Account',
      cancelLabel: 'Keep Account',
      severity: 'warning'
    });
    if (!ok) return;
    const res = await removeWhatsAppAccount(acc.id);
    if (res.ok) {
      notifyWarning(`Removed "${acc.label}".`);
    } else {
      notifyError(res.error || 'Could not remove account.');
    }
  };

  const handleCopyWebhook = async (path: string, platformName: string) => {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      notifySuccess(`Copied webhook URL for ${platformName}.`);
    } catch {
      notifyInfo(`Webhook URL: ${fullUrl}`);
    }
  };

  const handleOpenSimModal = (conn: CrmPlatformConnection) => {
    setSimTargetPlatform(conn.platform);
    setSimLeadForm((prev) => ({
      ...prev,
      campaignName: `${conn.displayName} Live Campaign`,
      whatsappAccountId: conn.routedWhatsAppAccountId || defaultWaAccount?.id || ''
    }));
  };

  const handleRunWebhookCapture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simTargetPlatform) return;
    setIsSubmittingSim(true);
    const prod = products.find((p) => p.id === simLeadForm.productId);
    const result = await captureWebhookLead({
      platform: simTargetPlatform,
      name: simLeadForm.name,
      phone: simLeadForm.phone,
      email: simLeadForm.email,
      campaignName: simLeadForm.campaignName,
      message: simLeadForm.message,
      estimatedValueAED: simLeadForm.estimatedValueAED,
      paxCount: simLeadForm.paxCount,
      productId: prod?.id,
      productTitle: prod?.title,
      whatsappAccountId: simLeadForm.whatsappAccountId || undefined
    });
    setIsSubmittingSim(false);
    if (!result.ok || !result.conversation) {
      notifyError(result.error || 'Webhook simulation failed.');
      return;
    }

    const capturedId = result.conversation.id;
    setSimTargetPlatform(null);
    notifySuccess(
      result.autoReplied
        ? `Captured ${result.lead?.name} via ${simTargetPlatform.toUpperCase()} (${
            result.conversation.whatsappAccountLabel || 'WhatsApp'
          }) & triggered Auto-Reply.`
        : `Captured ${result.lead?.name} into Leads & Conversations.`
    );
    onOpenCapturedConversation(capturedId);
  };

  return (
    <div className="space-y-4">
      {/* SECTION 1: LINKED WHATSAPP & WHATSAPP BUSINESS ACCOUNTS */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Linked WhatsApp &amp; WhatsApp Business Accounts ({connectedWaCount}/{whatsappAccounts.length} Active)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pair multiple WhatsApp Business and standard WhatsApp numbers concurrently via independent QR sessions or Cloud API to monitor every lead channel
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenQrConnectModal(defaultWaAccount?.id)}
              className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 border border-[#00388f]/25 text-xs font-semibold text-[#00388f] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QR Device Manager</span>
            </button>

            <button
              type="button"
              onClick={openAddWaModal}
              className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Link WhatsApp Account</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {whatsappAccounts.map((acc) => {
            const convCount = crmConversations.filter((c) => c.whatsappAccountId === acc.id).length;
            const leadCount = crmLeads.filter((l) => l.whatsappAccountId === acc.id).length;
            const wonRev = crmSales
              .filter((s) => s.whatsappAccountId === acc.id && s.stage === 'won')
              .reduce((sum, s) => sum + s.netAmountAED, 0);

            const statusLabel =
              acc.status === 'connected'
                ? acc.connectionMethod === 'cloud_api'
                  ? 'Cloud API Connected'
                  : 'QR Linked Live'
                : acc.status === 'qr_ready'
                ? 'Awaiting QR Scan'
                : acc.status === 'connecting'
                ? 'Connecting...'
                : acc.status === 'error'
                ? 'Session Error'
                : 'Disconnected';

            return (
              <div
                key={acc.id}
                className={`border rounded-[12px] p-4 flex flex-col justify-between space-y-3 ${
                  acc.isDefault ? 'border-[#00388f]/40 bg-[#f8faff]' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-[8px] bg-[#f4f5f8] border border-slate-200 flex items-center justify-center text-[#00388f] shrink-0">
                        <Smartphone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-slate-900 truncate">{acc.label}</h3>
                          {acc.isDefault && (
                            <span className="text-[11px] font-bold text-[#00388f] shrink-0">
                              · Default
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {acc.accountType === 'whatsapp_business'
                            ? 'WhatsApp Business'
                            : 'Standard WhatsApp'}{' '}
                          · {acc.connectionMethod === 'cloud_api' ? 'Cloud API' : 'QR Multi-Device'}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                        acc.status === 'connected'
                          ? 'text-emerald-700'
                          : acc.status === 'error'
                          ? 'text-rose-700'
                          : acc.status === 'qr_ready' || acc.status === 'connecting'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{statusLabel}</span>
                    </span>
                  </div>

                  <div className="bg-white border border-slate-200/80 rounded-[8px] p-3 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Number</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {acc.phoneNumber}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Assigned Owner</span>
                      <span className="font-medium text-slate-800">{acc.assignedAgentName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Tracked Activity</span>
                      <span className="font-mono font-semibold text-[#00388f] tabular-nums">
                        {convCount} chats · {leadCount} leads · {formatAed(wonRev)} won
                      </span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 truncate">
                    Routed Channels:{' '}
                    <span className="font-medium text-slate-700">
                      {acc.routedLeadChannels.length > 0
                        ? acc.routedLeadChannels
                            .map((ch) => CRM_PLATFORM_META[ch].shortLabel)
                            .join(', ')
                        : 'Manual / Direct Only'}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenQrConnectModal(acc.id)}
                      className="px-2.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>{acc.status === 'connected' ? 'Manage QR' : 'Pair via QR'}</span>
                    </button>

                    {acc.status === 'connected' && acc.connectionMethod === 'qr_device' && (
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await disconnectWhatsAppAccountQr(acc.id);
                          if (r.ok) notifyWarning(`Disconnected QR session for ${acc.label}.`);
                          else notifyError(r.error || 'Could not disconnect.');
                        }}
                        className="px-2.5 py-1.5 rounded-[8px] bg-white hover:bg-rose-50 border border-slate-200 text-xs font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Unlink className="w-3 h-3" />
                        <span>Unlink</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {!acc.isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          setDefaultWhatsAppAccount(acc.id);
                          notifyInfo(`Set "${acc.label}" as default outgoing WhatsApp line.`);
                        }}
                        title="Set as Default Sending Line"
                        className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#00388f] cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditWaModal(acc)}
                      title="Edit account"
                      className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {whatsappAccounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => void handleRemoveWaAccount(acc)}
                        title="Remove account"
                        className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 2: CONNECTED LEAD-GENERATING PLATFORMS & WEBHOOK ROUTING */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Connected Lead-Generating Platforms &amp; Channel Routing
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Assign which WhatsApp or WhatsApp Business account receives leads &amp; sends follow-ups for Facebook, Instagram, Google, TikTok, and Web bookings
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenQrConnectModal(defaultWaAccount?.id)}
          className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>
            {whatsappStatus.qrStatus === 'connected'
              ? `Default Active (${whatsappStatus.linkedAccount?.phone || defaultWaAccount?.phoneNumber || 'WA'})`
              : `${connectedWaCount} of ${whatsappAccounts.length} WA Linked`}
          </span>
        </button>
      </div>

      {/* Platforms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {crmPlatforms.map((conn) => {
          const isWhatsApp = conn.platform === 'whatsapp';
          const routedAcc =
            whatsappAccounts.find((a) => a.id === conn.routedWhatsAppAccountId) || defaultWaAccount;
          const waPhoneLabel =
            isWhatsApp && whatsappStatus.qrStatus === 'connected' && whatsappStatus.linkedAccount
              ? whatsappStatus.linkedAccount.phone
              : isWhatsApp && routedAcc
              ? routedAcc.phoneNumber
              : conn.accountHandle;
          const waStatusLabel = isWhatsApp
            ? connectedWaCount > 0
              ? `${connectedWaCount} WA Lines Active`
              : 'CRM Connected'
            : conn.connected
            ? 'Connected'
            : 'Disconnected';

          return (
            <div
              key={conn.id}
              className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-[8px] bg-[#f4f5f8] border border-slate-200 flex items-center justify-center shrink-0">
                      <PlatformIcon platform={conn.platform} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">{conn.displayName}</h3>
                      <div className="text-[11px] text-slate-500 truncate">{conn.channelTypeLabel}</div>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                      conn.connected ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{waStatusLabel}</span>
                  </span>
                </div>

                <div className="bg-[#f4f5f8] border border-slate-200/80 rounded-[8px] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Account / Handle</span>
                    <span className="font-mono font-semibold text-slate-900 truncate">
                      {waPhoneLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Auto-Assign Owner</span>
                    <span className="font-medium text-slate-800">{conn.autoAssignTo}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Leads Captured</span>
                    <span className="font-mono font-bold text-[#00388f] tabular-nums">
                      {conn.leadsCapturedCount} · Ad Spend {formatAed(conn.adSpendAED)}
                    </span>
                  </div>
                </div>

                <label className="block space-y-1 text-[11px]">
                  <span className="font-semibold text-slate-600">Routed WhatsApp Account</span>
                  <select
                    value={conn.routedWhatsAppAccountId || defaultWaAccount?.id || ''}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const acc = whatsappAccounts.find((a) => a.id === nextId);
                      updateCrmPlatform(conn.platform, { routedWhatsAppAccountId: nextId });
                      notifyInfo(
                        `New ${conn.displayName} leads will route to ${acc?.label || 'selected WhatsApp account'}.`
                      );
                    }}
                    className="w-full min-h-[34px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    {whatsappAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.label} ({acc.phoneNumber})
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-mono truncate">{conn.webhookUrl}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyWebhook(conn.webhookUrl, conn.displayName)}
                    className="text-[#00388f] hover:underline font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy Webhook</span>
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openConfig(conn)}
                    className="px-2.5 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Configure</span>
                  </button>

                  {isWhatsApp ? (
                    <button
                      type="button"
                      onClick={() => onOpenQrConnectModal(routedAcc?.id)}
                      className="px-2.5 py-1.5 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 border border-[#00388f]/20 text-xs font-semibold text-[#00388f] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>QR / Lines</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (conn.connected) {
                          disconnectCrmPlatform(conn.platform);
                          notifyWarning(`Paused ${conn.displayName} webhook.`);
                        } else {
                          connectCrmPlatform(conn.platform);
                          notifySuccess(`Connected ${conn.displayName} into CRM.`);
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        conn.connected
                          ? 'bg-white hover:bg-rose-50 border-slate-200 text-slate-700 hover:text-rose-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                      }`}
                    >
                      {conn.connected ? <Unlink className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                      <span>{conn.connected ? 'Pause' : 'Connect'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenSimModal(conn)}
                  className="px-2.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Capture Test Lead</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit WhatsApp Account Modal */}
      {isWaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleSaveWaAccount}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingWaAccount ? 'Edit WhatsApp Account' : 'Link New WhatsApp / Business Account'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure a WhatsApp Business or standard WhatsApp line with dedicated QR session &amp; channel attribution
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsWaModalOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Account Label *</span>
                  <input
                    type="text"
                    required
                    value={waForm.label}
                    onChange={(e) => setWaForm({ ...waForm, label: e.target.value })}
                    placeholder="e.g. Desert Safari Desk"
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Account Type</span>
                  <select
                    value={waForm.accountType}
                    onChange={(e) =>
                      setWaForm({ ...waForm, accountType: e.target.value as WhatsAppAccountType })
                    }
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                  >
                    <option value="whatsapp_business">WhatsApp Business (WABA / App)</option>
                    <option value="whatsapp_personal">Standard WhatsApp (Mobile Line)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Connection Method</span>
                  <select
                    value={waForm.connectionMethod}
                    onChange={(e) =>
                      setWaForm({
                        ...waForm,
                        connectionMethod: e.target.value as WhatsAppConnectionMethod
                      })
                    }
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                  >
                    <option value="qr_device">QR Multi-Device Session</option>
                    <option value="cloud_api">Meta WhatsApp Cloud API</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Phone Number</span>
                  <input
                    type="text"
                    value={waForm.phoneNumber}
                    onChange={(e) => setWaForm({ ...waForm, phoneNumber: e.target.value })}
                    placeholder="+971 50 000 0000 (auto-fills on QR)"
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Display Profile Name</span>
                  <input
                    type="text"
                    value={waForm.displayName}
                    onChange={(e) => setWaForm({ ...waForm, displayName: e.target.value })}
                    placeholder="e.g. Celeste Safari Concierge"
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                  />
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Assigned Staff Owner</span>
                  <select
                    value={waForm.assignedAgentName}
                    onChange={(e) => setWaForm({ ...waForm, assignedAgentName: e.target.value })}
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                  >
                    {staffOptions.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-slate-700 block">
                  Lead Channels Monitored by This Account
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_CHANNEL_OPTIONS.map((ch) => {
                    const checked = waForm.routedLeadChannels.includes(ch);
                    return (
                      <label
                        key={ch}
                        className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          checked
                            ? 'bg-[#e8f0fe] border-[#00388f]/30 text-[#00388f]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setWaForm((prev) => ({
                              ...prev,
                              routedLeadChannels: e.target.checked
                                ? [...prev.routedLeadChannels, ch]
                                : prev.routedLeadChannels.filter((item) => item !== ch)
                            }))
                          }
                          className="rounded border-slate-300 text-[#00388f]"
                        />
                        <span>{CRM_PLATFORM_META[ch].shortLabel}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={waForm.isDefault}
                  onChange={(e) => setWaForm({ ...waForm, isDefault: e.target.checked })}
                  className="rounded border-slate-300 text-[#00388f]"
                />
                <span>Set as default outgoing WhatsApp sending account</span>
              </label>

              {!editingWaAccount && waForm.connectionMethod === 'qr_device' && (
                <label className="flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waForm.openQrAfterSave}
                    onChange={(e) => setWaForm({ ...waForm, openQrAfterSave: e.target.checked })}
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Open QR Scanner immediately after saving</span>
                </label>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setIsWaModalOpen(false)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                {editingWaAccount ? 'Save Changes' : 'Add WhatsApp Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Configure Platform Modal */}
      {editingPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleSaveConfig}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Configure {editingPlatform.displayName}
              </h3>
              <button
                type="button"
                onClick={() => setEditingPlatform(null)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Page / Account Handle</span>
                <input
                  type="text"
                  value={configForm.accountHandle}
                  onChange={(e) => setConfigForm({ ...configForm, accountHandle: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Platform Account / Page ID</span>
                <input
                  type="text"
                  value={configForm.accountId}
                  onChange={(e) => setConfigForm({ ...configForm, accountId: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">
                  Route Inbound Leads to WhatsApp Line
                </span>
                <select
                  value={configForm.routedWhatsAppAccountId}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, routedWhatsAppAccountId: e.target.value })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {whatsappAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} ({acc.phoneNumber})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Default Assignee</span>
                  <select
                    value={configForm.autoAssignTo}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, autoAssignTo: e.target.value })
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
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700">Monthly Ad Spend (AED)</span>
                  <input
                    type="number"
                    min={0}
                    value={configForm.adSpendAED}
                    onChange={(e) =>
                      setConfigForm({ ...configForm, adSpendAED: Number(e.target.value) })
                    }
                    className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 pt-1 font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configForm.autoWelcomeEnabled}
                  onChange={(e) =>
                    setConfigForm({ ...configForm, autoWelcomeEnabled: e.target.checked })
                  }
                  className="rounded border-slate-300 text-[#00388f]"
                />
                <span>Trigger matching Auto-Reply when a lead arrives from this channel</span>
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setEditingPlatform(null)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer"
              >
                Save &amp; Enable
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Webhook Test Lead Capture Modal */}
      {simTargetPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <form
            onSubmit={handleRunWebhookCapture}
            className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Ingest Lead via {simTargetPlatform.toUpperCase()} Webhook
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Posts to <span className="font-mono">/api/crm/webhooks/{simTargetPlatform}</span> and attributes the selected WhatsApp line
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSimTargetPlatform(null)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Guest Full Name</span>
                <input
                  type="text"
                  required
                  value={simLeadForm.name}
                  onChange={(e) => setSimLeadForm({ ...simLeadForm, name: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Phone / WhatsApp</span>
                <input
                  type="text"
                  required
                  value={simLeadForm.phone}
                  onChange={(e) => setSimLeadForm({ ...simLeadForm, phone: e.target.value })}
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Handling WhatsApp / Business Account</span>
                <select
                  value={simLeadForm.whatsappAccountId}
                  onChange={(e) =>
                    setSimLeadForm({ ...simLeadForm, whatsappAccountId: e.target.value })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-2.5 py-1.5"
                >
                  {whatsappAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} ({acc.phoneNumber})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Interested Experience</span>
                <select
                  value={simLeadForm.productId}
                  onChange={(e) => setSimLeadForm({ ...simLeadForm, productId: e.target.value })}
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
                  value={simLeadForm.estimatedValueAED}
                  onChange={(e) =>
                    setSimLeadForm({ ...simLeadForm, estimatedValueAED: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700">Pax Count</span>
                <input
                  type="number"
                  min={1}
                  value={simLeadForm.paxCount}
                  onChange={(e) =>
                    setSimLeadForm({ ...simLeadForm, paxCount: Number(e.target.value) })
                  }
                  className="w-full min-h-[36px] border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono"
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className="font-semibold text-slate-700">Inbound Inquiry Message</span>
                <textarea
                  rows={2}
                  value={simLeadForm.message}
                  onChange={(e) => setSimLeadForm({ ...simLeadForm, message: e.target.value })}
                  className="w-full border border-slate-300 rounded-[8px] px-3 py-1.5"
                />
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSimTargetPlatform(null)}
                className="px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingSim}
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSubmittingSim ? 'Capturing...' : 'Capture Lead & Open Chat'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

