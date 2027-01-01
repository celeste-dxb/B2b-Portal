import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Send,
  Plus,
  Search,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Trash2,
  Copy,
  Edit2,
  Play,
  Pause,
  Users,
  FileText,
  X,
  Check,
  Calendar,
  ExternalLink,
  QrCode,
  Smartphone,
  Unlink,
  Phone,
  SlidersHorizontal,
  Image as ImageIcon,
  File as FileIcon,
  Video,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Inbox,
  Target,
  TrendingUp,
  BadgeDollarSign,
  ShoppingBag,
  Bot,
  Share2
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  CrmLeadPlatform,
  CrmSaleDeal,
  DirectWhatsAppRecipient,
  Reservation,
  TravelProduct,
  WhatsAppAccountType,
  WhatsAppAudienceCohort,
  WhatsAppCrmUiSettings,
  WhatsAppDispatchLog,
  WhatsAppDispatchUiOptions,
  WhatsAppHeaderType,
  WhatsAppTemplate,
  WhatsAppTemplateButton,
  WhatsAppTemplateCategory,
  WhatsAppVariableKey
} from '../../types';
import {
  COHORT_OPTIONS,
  ResolvedWhatsAppContent,
  WHATSAPP_VARIABLE_META,
  extractPlaceholderIndices,
  filterManifestByCohort,
  normalizeDirectWhatsAppNumber,
  parseBulkWhatsAppNumbers,
  resolveTemplateText,
  resolveTemplateWithCustomVars,
  slugifyWhatsAppTemplateName
} from '../../utils/whatsappTemplates';
import { formatLocalIsoDate } from '../common/DashboardDateRangePicker';
import { CrmConversationsScreen } from './crm/CrmConversationsScreen';
import { CrmLeadsScreen } from './crm/CrmLeadsScreen';
import { CrmConversionsScreen } from './crm/CrmConversionsScreen';
import { CrmSalesScreen } from './crm/CrmSalesScreen';
import { CrmCatalogScreen } from './crm/CrmCatalogScreen';
import { CrmAutoRepliesScreen } from './crm/CrmAutoRepliesScreen';
import { CrmPlatformsScreen } from './crm/CrmPlatformsScreen';
import { formatAed } from './crm/crmHelpers';

type CrmTab =
  | 'conversations'
  | 'leads'
  | 'conversions'
  | 'sales'
  | 'catalog'
  | 'auto_replies'
  | 'platforms'
  | 'dispatch'
  | 'direct'
  | 'templates'
  | 'automation'
  | 'logs';

interface TemplateFormState {
  displayName: string;
  name: string;
  nameManuallyEdited: boolean;
  category: WhatsAppTemplateCategory;
  language: string;
  recommendedCohort: WhatsAppAudienceCohort;
  headerType: WhatsAppHeaderType;
  headerText: string;
  headerMediaUrl: string;
  bodyText: string;
  footerText: string;
  variableOrder: WhatsAppVariableKey[];
  buttons: WhatsAppTemplateButton[];
}

const DEFAULT_TEMPLATE_FORM: TemplateFormState = {
  displayName: '',
  name: '',
  nameManuallyEdited: false,
  category: 'MARKETING',
  language: 'en_US',
  recommendedCohort: 'all_active',
  headerType: 'TEXT',
  headerText: 'Celeste Holidays · {{1}}',
  headerMediaUrl: '',
  bodyText:
    'Hello {{1}}, we look forward to welcoming you on {{2}} ({{3}} at {{4}}). Show ref {{5}} at boarding.',
  footerText: 'Celeste Holidays LLC · Reply STOP to opt out',
  variableOrder: ['guest_name', 'product_title', 'date', 'time_slot', 'booking_id'],
  buttons: [{ type: 'QUICK_REPLY', text: 'Confirm Arrival' }]
};

const CRM_UI_PREFS_STORAGE_KEY = 'celeste_whatsapp_crm_ui_prefs_v1';

const DEFAULT_CRM_UI_SETTINGS: WhatsAppCrmUiSettings = {
  density: 'comfortable',
  showKpiStrip: true,
  showLivePreview: true,
  previewTheme: 'whatsapp_light',
  defaultHeaderText: 'Celeste Holidays · {{1}}',
  defaultFooterText: 'Celeste Holidays LLC · Dubai Harbour Marina',
  appendOptOutByDefault: true
};

const FOOTER_PRESETS: { label: string; text: string }[] = [
  { label: 'Brand + Opt-Out', text: 'Celeste Holidays LLC · Reply STOP to opt out' },
  { label: 'Marina Gate', text: 'Dubai Harbour Marina · Slip 14 Gate 1' },
  { label: 'Concierge', text: 'Concierge Desk · +971 55 932 3853' }
];

const safeCsvCell = (val: string | number | undefined): string => {
  const raw = String(val ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
};

export const WhatsAppCRMView: React.FC = () => {
  const {
    reservations,
    whatsappStatus,
    whatsappAccounts,
    refreshWhatsAppStatus,
    connectWhatsAppAccountQr,
    disconnectWhatsAppAccountQr,
    addWhatsAppAccount,
    setDefaultWhatsAppAccount,
    whatsappTemplates,
    createWhatsAppTemplate,
    updateWhatsAppTemplate,
    deleteWhatsAppTemplate,
    syncWhatsAppTemplatesFromApi,
    whatsappDispatchLogs,
    sendWhatsAppToReservations,
    sendWhatsAppToCustomNumbers,
    updateWhatsAppLogStatus,
    whatsappDailyRules,
    updateWhatsAppDailyRule,
    runWhatsAppDailyRule,
    crmConversations,
    crmLeads,
    crmSales,
    crmAutoReplies,
    crmPlatforms,
    startConversationFromLead,
    setActiveModule
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyWarning, notifyError, confirm } = useNotification();

  const todayIso = formatLocalIsoDate(new Date());
  const [activeTab, setActiveTab] = useState<CrmTab>('conversations');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(
    () => crmConversations[0]?.id || null
  );
  const [chatDraftPreset, setChatDraftPreset] = useState<string | null>(null);

  // Connection & Multi-Account WhatsApp state
  const [isRefreshingStatus, setIsRefreshingStatus] = useState(false);
  const [isSyncingTemplates, setIsSyncingTemplates] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isQrActionBusy, setIsQrActionBusy] = useState(false);
  const [qrModalAccountId, setQrModalAccountId] = useState<string>(
    () => whatsappAccounts.find((a) => a.isDefault)?.id || whatsappAccounts[0]?.id || ''
  );
  const [selectedSendingAccountId, setSelectedSendingAccountId] = useState<string>(
    () => whatsappAccounts.find((a) => a.isDefault)?.id || whatsappAccounts[0]?.id || ''
  );
  const [isAddingQrAccount, setIsAddingQrAccount] = useState(false);
  const [quickQrAccountForm, setQuickQrAccountForm] = useState({
    label: '',
    accountType: 'whatsapp_business' as WhatsAppAccountType,
    phoneNumber: '+971 50 '
  });

  // Tab 1: Daily Manifest Dispatch state
  const [dispatchDate, setDispatchDate] = useState<string>(todayIso);
  const [includeAllManifestDates, setIncludeAllManifestDates] = useState<boolean>(false);
  const [selectedCohort, setSelectedCohort] = useState<WhatsAppAudienceCohort>('not_checked_in');
  const [dispatchSearch, setDispatchSearch] = useState<string>('');
  const [avoidDuplicatesToday, setAvoidDuplicatesToday] = useState<boolean>(true);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    () => whatsappTemplates[0]?.id || ''
  );
  const [selectedReservationIds, setSelectedReservationIds] = useState<Record<string, boolean>>({});
  const [previewReservationId, setPreviewReservationId] = useState<string>('');
  const [isSendingBatch, setIsSendingBatch] = useState(false);

  // Tab 1B: Direct / Multiple Numbers Dispatch state
  const [singlePhoneInput, setSinglePhoneInput] = useState<string>('');
  const [singleNameInput, setSingleNameInput] = useState<string>('');
  const [bulkNumbersInput, setBulkNumbersInput] = useState<string>('');
  const [addedDirectContacts, setAddedDirectContacts] = useState<DirectWhatsAppRecipient[]>([]);
  const [excludedDirectPhones, setExcludedDirectPhones] = useState<Record<string, boolean>>({});
  const [directVarOverrides, setDirectVarOverrides] = useState<
    Partial<Record<WhatsAppVariableKey, string>>
  >({
    product_title: 'Celeste Dubai Sunset Cruise',
    date: todayIso,
    time_slot: '17:00 – 19:00',
    pickup_location: 'Dubai Harbour Marina · Slip 14 Gate 1'
  });
  const [isSendingDirect, setIsSendingDirect] = useState(false);
  const [directDispatchSummary, setDirectDispatchSummary] = useState<{
    sentCount: number;
    failedCount: number;
    mode: string;
    results: Array<{ phone: string; guestName: string; ok: boolean; error?: string }>;
  } | null>(null);

  // Tab 2: Template Builder state
  const [templateSearch, setTemplateSearch] = useState('');
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<'ALL' | WhatsAppTemplateCategory>('ALL');
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] = useState<TemplateFormState>(DEFAULT_TEMPLATE_FORM);
  const [samplePreviewBookingId, setSamplePreviewBookingId] = useState<string>(
    () => reservations[0]?.id || ''
  );
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);

  // Tab 3: Automation Rules state
  const [ruleTargetDate, setRuleTargetDate] = useState<string>(todayIso);
  const [runningRuleId, setRunningRuleId] = useState<string | null>(null);

  // CRM Screen UI Preferences (persisted in localStorage)
  const [crmUiSettings, setCrmUiSettings] = useState<WhatsAppCrmUiSettings>(() => {
    try {
      const saved = localStorage.getItem(CRM_UI_PREFS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_CRM_UI_SETTINGS, ...JSON.parse(saved) };
    } catch {}
    return DEFAULT_CRM_UI_SETTINGS;
  });

  const updateCrmUiSettings = (updates: Partial<WhatsAppCrmUiSettings>) => {
    setCrmUiSettings((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(CRM_UI_PREFS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Composer Header, Footer & CTA Button Overrides (for active CRM send)
  const [isComposerOptionsOpen, setIsComposerOptionsOpen] = useState<boolean>(true);
  const [isUiDefaultsModalOpen, setIsUiDefaultsModalOpen] = useState<boolean>(false);
  const [dispatchUiOptions, setDispatchUiOptions] = useState<WhatsAppDispatchUiOptions>(() => ({
    includeHeader: true,
    includeFooter: true,
    appendOptOutNotice: DEFAULT_CRM_UI_SETTINGS.appendOptOutByDefault,
    includeButtons: true
  }));

  // Sync overrides cleanly whenever user switches template if they haven't locked overrides
  const handleSelectDispatchTemplate = (nextId: string) => {
    setSelectedTemplateId(nextId);
    setDispatchUiOptions({
      includeHeader: true,
      includeFooter: true,
      appendOptOutNotice: crmUiSettings.appendOptOutByDefault,
      includeButtons: true
    });
  };

  const resetDispatchUiOptions = () => {
    setDispatchUiOptions({
      includeHeader: true,
      includeFooter: true,
      appendOptOutNotice: crmUiSettings.appendOptOutByDefault,
      includeButtons: true
    });
  };

  const hasComposerOverrides = Boolean(
    !dispatchUiOptions.includeHeader ||
      !dispatchUiOptions.includeFooter ||
      !dispatchUiOptions.includeButtons ||
      dispatchUiOptions.headerTypeOverride !== undefined ||
      dispatchUiOptions.headerTextOverride !== undefined ||
      dispatchUiOptions.headerMediaUrlOverride !== undefined ||
      dispatchUiOptions.footerTextOverride !== undefined ||
      dispatchUiOptions.buttonsOverride !== undefined
  );

  // Tab 4: Logs state
  const [logSearch, setLogSearch] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | WhatsAppDispatchLog['status']>('ALL');
  const [logCategoryFilter, setLogCategoryFilter] = useState<'ALL' | WhatsAppTemplateCategory>('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Available dates present on manifest for quick switching
  const manifestDateSummaries = useMemo(() => {
    const counts = new Map<string, number>();
    reservations.forEach((r) => {
      if (r.date && r.manifestStatus !== 'Cancelled') {
        counts.set(r.date, (counts.get(r.date) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [reservations]);

  const activeTemplate = useMemo(
    () => whatsappTemplates.find((t) => t.id === selectedTemplateId) || whatsappTemplates[0] || null,
    [whatsappTemplates, selectedTemplateId]
  );

  // Sent today lookup for duplicate protection
  const sentTodayReservationSet = useMemo(() => {
    const map = new Map<string, WhatsAppDispatchLog>();
    whatsappDispatchLogs.forEach((log) => {
      if (log.status !== 'Failed' && log.dispatchedAt.startsWith(todayIso)) {
        const key = `${log.reservationId}::${log.templateId}`;
        if (!map.has(key)) map.set(key, log);
      }
    });
    return map;
  }, [whatsappDispatchLogs, todayIso]);

  const reservationHasAnyLog = useMemo(() => {
    const set = new Set<string>();
    whatsappDispatchLogs.forEach((l) => {
      if (l.status !== 'Failed') set.add(l.reservationId);
    });
    return set;
  }, [whatsappDispatchLogs]);

  // Manifest base bookings by selected date (or all dates)
  const dateScopedReservations = useMemo(() => {
    if (includeAllManifestDates) return reservations;
    return reservations.filter((r) => r.date === dispatchDate);
  }, [reservations, includeAllManifestDates, dispatchDate]);

  // Cohort counts for the scoped manifest
  const cohortCounts = useMemo(() => {
    const counts: Record<WhatsAppAudienceCohort, number> = {
      all_active: 0,
      not_checked_in: 0,
      pickup_service: 0,
      checked_in: 0,
      standard_main_deck: 0,
      no_show: 0,
      cancelled: 0
    };
    COHORT_OPTIONS.forEach((c) => {
      counts[c.key] = filterManifestByCohort(dateScopedReservations, c.key).length;
    });
    return counts;
  }, [dateScopedReservations]);

  // Final filtered queue for Tab 1
  const dispatchQueue = useMemo(() => {
    const cohortFiltered = filterManifestByCohort(dateScopedReservations, selectedCohort);
    const q = dispatchSearch.trim().toLowerCase();
    return cohortFiltered.filter((r) => {
      if (!q) return true;
      return (
        r.customer.name.toLowerCase().includes(q) ||
        r.customer.phone.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.productTitle.toLowerCase().includes(q)
      );
    });
  }, [dateScopedReservations, selectedCohort, dispatchSearch]);

  // Eligible recipients currently checked (default all eligible in queue checked unless manually unchecked)
  const selectedQueueRecipients = useMemo(() => {
    return dispatchQueue.filter((r) => {
      const alreadySent =
        activeTemplate && sentTodayReservationSet.has(`${r.id}::${activeTemplate.id}`);
      if (avoidDuplicatesToday && alreadySent) return false;
      const explicit = selectedReservationIds[r.id];
      return explicit === undefined ? true : explicit;
    });
  }, [dispatchQueue, selectedReservationIds, avoidDuplicatesToday, activeTemplate, sentTodayReservationSet]);

  const previewReservation: Reservation | undefined = useMemo(() => {
    if (previewReservationId) {
      const found = dispatchQueue.find((r) => r.id === previewReservationId);
      if (found) return found;
    }
    return selectedQueueRecipients[0] || dispatchQueue[0] || reservations[0];
  }, [previewReservationId, dispatchQueue, selectedQueueRecipients, reservations]);

  const resolvedPreview: ResolvedWhatsAppContent = useMemo(() => {
    if (!activeTemplate) {
      return {
        headerType: 'NONE',
        header: '',
        body: 'Select a template to preview.',
        footer: '',
        buttons: []
      };
    }
    return resolveTemplateText(activeTemplate, previewReservation, dispatchUiOptions);
  }, [activeTemplate, previewReservation, dispatchUiOptions]);

  // Direct / Multiple Numbers parsing & resolution
  const parsedBulkRecipients = useMemo(
    () => parseBulkWhatsAppNumbers(bulkNumbersInput),
    [bulkNumbersInput]
  );

  const directRecipients = useMemo(() => {
    const merged: DirectWhatsAppRecipient[] = [];
    const seenValidPhones = new Set<string>();
    const addUnique = (item: DirectWhatsAppRecipient) => {
      if (item.isValid) {
        if (seenValidPhones.has(item.phone)) return;
        seenValidPhones.add(item.phone);
      }
      merged.push(item);
    };
    addedDirectContacts.forEach(addUnique);
    parsedBulkRecipients.forEach(addUnique);
    return merged;
  }, [addedDirectContacts, parsedBulkRecipients]);

  const validDirectRecipients = useMemo(
    () => directRecipients.filter((r) => r.isValid),
    [directRecipients]
  );

  const invalidDirectRecipients = useMemo(
    () => directRecipients.filter((r) => !r.isValid),
    [directRecipients]
  );

  const selectedDirectValidRecipients = useMemo(
    () => validDirectRecipients.filter((r) => !excludedDirectPhones[r.phone]),
    [validDirectRecipients, excludedDirectPhones]
  );

  const activeTemplateVariableKeys = useMemo(() => {
    if (!activeTemplate) return [] as WhatsAppVariableKey[];
    const effectiveHeader =
      dispatchUiOptions.headerTextOverride !== undefined
        ? dispatchUiOptions.headerTextOverride
        : activeTemplate.headerText || '';
    const combinedText = `${dispatchUiOptions.includeHeader ? effectiveHeader : ''} ${
      activeTemplate.bodyText || ''
    }`;
    const indices = extractPlaceholderIndices(combinedText);
    const keys: WhatsAppVariableKey[] = [];
    indices.forEach((idx) => {
      const k = activeTemplate.variableOrder[idx - 1] || 'guest_name';
      if (!keys.includes(k)) keys.push(k);
    });
    return keys;
  }, [activeTemplate, dispatchUiOptions.headerTextOverride, dispatchUiOptions.includeHeader]);

  const firstSelectedDirectRecipient =
    selectedDirectValidRecipients[0] || validDirectRecipients[0];

  const resolvedDirectPreview: ResolvedWhatsAppContent = useMemo(() => {
    if (!activeTemplate) {
      return {
        headerType: 'NONE',
        header: '',
        body: 'Select a template to preview.',
        footer: '',
        buttons: []
      };
    }
    const effectiveGuestName =
      firstSelectedDirectRecipient?.guestName?.trim() ||
      directVarOverrides.guest_name?.trim() ||
      'Valued Guest';
    return resolveTemplateWithCustomVars(
      activeTemplate,
      {
        ...directVarOverrides,
        guest_name: effectiveGuestName
      },
      dispatchUiOptions
    );
  }, [activeTemplate, firstSelectedDirectRecipient, directVarOverrides, dispatchUiOptions]);

  // Filtered templates for Tab 2
  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return whatsappTemplates.filter((t) => {
      if (templateCategoryFilter !== 'ALL' && t.category !== templateCategoryFilter) return false;
      if (!q) return true;
      return (
        t.displayName.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.bodyText.toLowerCase().includes(q)
      );
    });
  }, [whatsappTemplates, templateSearch, templateCategoryFilter]);

  // Filtered logs for Tab 4
  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return whatsappDispatchLogs.filter((l) => {
      if (logStatusFilter !== 'ALL' && l.status !== logStatusFilter) return false;
      if (logCategoryFilter !== 'ALL' && l.category !== logCategoryFilter) return false;
      if (!q) return true;
      return (
        l.guestName.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.reservationId.toLowerCase().includes(q) ||
        l.templateDisplayName.toLowerCase().includes(q) ||
        l.wamid.toLowerCase().includes(q)
      );
    });
  }, [whatsappDispatchLogs, logSearch, logStatusFilter, logCategoryFilter]);

  // Summary metrics (Omnichannel CRM + WhatsApp Business)
  const crmSummary = useMemo(() => {
    const sentToday = whatsappDispatchLogs.filter(
      (l) => l.status !== 'Failed' && l.dispatchedAt.startsWith(todayIso)
    ).length;
    const totalSent = whatsappDispatchLogs.filter((l) => l.status !== 'Failed').length;
    const marketingTemplates = whatsappTemplates.filter((t) => t.category === 'MARKETING').length;
    const utilityTemplates = whatsappTemplates.filter((t) => t.category === 'UTILITY').length;
    const activeRules = whatsappDailyRules.filter((r) => r.enabled).length;

    const unreadChats = crmConversations.reduce((acc, c) => acc + c.unreadCount, 0);
    const openChats = crmConversations.filter((c) => c.status !== 'resolved').length;
    const openPipelineAED = crmLeads
      .filter((l) => l.stage !== 'won' && l.stage !== 'lost')
      .reduce((acc, l) => acc + l.estimatedValueAED, 0);
    const closedWonAED = crmSales
      .filter((s) => s.stage === 'won')
      .reduce((acc, s) => acc + s.netAmountAED, 0);
    const connectedChannels = crmPlatforms.filter((p) => p.connected).length;
    const activeAutoReplies = crmAutoReplies.filter((r) => r.enabled).length;

    return {
      sentToday,
      totalSent,
      marketingTemplates,
      utilityTemplates,
      activeRules,
      unreadChats,
      openChats,
      openPipelineAED,
      closedWonAED,
      connectedChannels,
      activeAutoReplies
    };
  }, [
    whatsappDispatchLogs,
    whatsappTemplates,
    whatsappDailyRules,
    todayIso,
    crmConversations,
    crmLeads,
    crmSales,
    crmPlatforms,
    crmAutoReplies
  ]);

  const handleOpenChatForLead = (leadId: string) => {
    const conv = startConversationFromLead(leadId);
    if (conv) {
      setSelectedConversationId(conv.id);
      setActiveTab('conversations');
    }
  };

  const handleSendProductToChat = (product: TravelProduct) => {
    const basePkg = product.packages[0];
    const preset = `Featured Experience: ${product.title}\nLocation: ${product.location} · Duration: ${product.duration}\nStarting From: ${formatAed(
      basePkg?.pricing.adult || 165
    )}/adult (${basePkg?.name || 'Standard Pack'})\nShare your preferred sailing date & guest count to confirm boarding passes.`;
    setChatDraftPreset(preset);
    if (!selectedConversationId && crmConversations[0]) {
      setSelectedConversationId(crmConversations[0].id);
    }
    setActiveTab('conversations');
    notifyInfo(`Prepared "${product.title}" inside Conversations composer.`);
  };

  const handleSendProductDirect = (product: TravelProduct) => {
    setDirectVarOverrides((prev) => ({
      ...prev,
      product_title: product.title
    }));
    setActiveTab('direct');
    notifyInfo(`Loaded "${product.title}" into Direct / Bulk Numbers dispatch.`);
  };

  const handleSendQuoteInChat = (deal: CrmSaleDeal) => {
    const preset = `Official Quote (${deal.dealCode}): ${deal.productTitle}\nPackage: ${deal.packageName} · Travel Date: ${deal.travelDate} · Guests: ${deal.paxCount}\nTotal Amount: ${formatAed(
      deal.netAmountAED
    )}\nReply CONFIRM to receive your instant Stripe payment link & e-boarding passes.`;
    setChatDraftPreset(preset);
    if (deal.conversationId) {
      setSelectedConversationId(deal.conversationId);
    } else if (deal.leadId) {
      const conv = startConversationFromLead(deal.leadId);
      if (conv) setSelectedConversationId(conv.id);
    }
    setActiveTab('conversations');
    notifyInfo(`Prepared quote ${deal.dealCode} in Conversations composer.`);
  };

  const connectedWaAccounts = useMemo(
    () => whatsappAccounts.filter((a) => a.status === 'connected'),
    [whatsappAccounts]
  );

  const selectedSendingAccount = useMemo(
    () =>
      whatsappAccounts.find((a) => a.id === selectedSendingAccountId) ||
      whatsappAccounts.find((a) => a.isDefault) ||
      whatsappAccounts[0] ||
      null,
    [whatsappAccounts, selectedSendingAccountId]
  );

  const qrSelectedAccount = useMemo(
    () =>
      whatsappAccounts.find((a) => a.id === qrModalAccountId) ||
      whatsappAccounts.find((a) => a.isDefault) ||
      whatsappAccounts[0] ||
      null,
    [whatsappAccounts, qrModalAccountId]
  );

  // Handlers
  const handleRefreshConnection = async () => {
    setIsRefreshingStatus(true);
    const latest = await refreshWhatsAppStatus();
    setIsRefreshingStatus(false);
    const current = latest || whatsappStatus;
    if (connectedWaAccounts.length > 0) {
      notifySuccess(
        `${connectedWaAccounts.length} of ${whatsappAccounts.length} WhatsApp accounts connected live.`
      );
    } else if (current.mode === 'live_api') {
      notifyInfo('Connected to live Meta WhatsApp Business Cloud API.');
    } else if (current.mode === 'qr_linked') {
      notifySuccess(
        `Connected via QR Linked Device (${current.linkedAccount?.phone || 'WhatsApp Business'}).`
      );
    } else {
      notifyInfo(
        `${whatsappAccounts.length} WhatsApp profiles configured in CRM Sandbox. Pair any account via QR code to send live.`
      );
    }
  };

  const handleOpenQrModal = async (targetAccountId?: string) => {
    const resolvedId =
      targetAccountId ||
      qrSelectedAccount?.id ||
      whatsappAccounts.find((a) => a.isDefault)?.id ||
      whatsappAccounts[0]?.id ||
      '';
    if (resolvedId) {
      setQrModalAccountId(resolvedId);
    }
    setIsAddingQrAccount(false);
    setIsQrModalOpen(true);
    const targetAcc = whatsappAccounts.find((a) => a.id === resolvedId);
    if (
      resolvedId &&
      targetAcc &&
      targetAcc.status !== 'connected' &&
      targetAcc.status !== 'qr_ready'
    ) {
      setIsQrActionBusy(true);
      await connectWhatsAppAccountQr(resolvedId, false);
      setIsQrActionBusy(false);
    }
  };

  const handleSelectQrModalAccount = async (accountId: string) => {
    setQrModalAccountId(accountId);
    setIsAddingQrAccount(false);
    const acc = whatsappAccounts.find((a) => a.id === accountId);
    if (acc && acc.status !== 'connected' && acc.status !== 'qr_ready') {
      setIsQrActionBusy(true);
      await connectWhatsAppAccountQr(accountId, false);
      setIsQrActionBusy(false);
    }
  };

  const handleQuickAddQrAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQrAccountForm.label.trim() || !quickQrAccountForm.phoneNumber.trim()) {
      notifyWarning('Enter an account label and WhatsApp phone number.');
      return;
    }
    const created = addWhatsAppAccount({
      label: quickQrAccountForm.label.trim(),
      accountType: quickQrAccountForm.accountType,
      connectionMethod: 'qr_device',
      phoneNumber: quickQrAccountForm.phoneNumber.trim(),
      displayName: quickQrAccountForm.label.trim(),
      assignedAgentName: 'Super Admin',
      routedLeadChannels: ['whatsapp' as CrmLeadPlatform],
      isDefault: false
    });
    setQuickQrAccountForm({
      label: '',
      accountType: 'whatsapp_business',
      phoneNumber: '+971 50 '
    });
    setIsAddingQrAccount(false);
    setQrModalAccountId(created.id);
    setIsQrActionBusy(true);
    await connectWhatsAppAccountQr(created.id, false);
    setIsQrActionBusy(false);
    notifySuccess(`Added "${created.label}" — scan the QR code to pair this number.`);
  };

  const handleRefreshQrCode = async (resetSession = false) => {
    if (!qrSelectedAccount) return;
    setIsQrActionBusy(true);
    const res = await connectWhatsAppAccountQr(qrSelectedAccount.id, resetSession);
    setIsQrActionBusy(false);
    if (!res.ok && res.error) {
      notifyWarning(res.error);
    }
  };

  const handleDisconnectQrDevice = async () => {
    if (!qrSelectedAccount) return;
    const ok = await confirm({
      title: `Disconnect "${qrSelectedAccount.label}"?`,
      message: `Unlink ${
        qrSelectedAccount.phoneNumber || 'this WhatsApp account'
      } from Celeste Holidays CRM?`,
      confirmLabel: 'Disconnect Device',
      cancelLabel: 'Keep Connected',
      severity: 'warning'
    });
    if (!ok) return;

    setIsQrActionBusy(true);
    const res = await disconnectWhatsAppAccountQr(qrSelectedAccount.id);
    setIsQrActionBusy(false);
    if (res.ok) {
      notifyWarning(`Disconnected "${qrSelectedAccount.label}".`);
    } else {
      notifyError(res.error || 'Could not disconnect device.');
    }
  };

  const handleSyncMetaTemplates = async () => {
    setIsSyncingTemplates(true);
    const res = await syncWhatsAppTemplatesFromApi();
    setIsSyncingTemplates(false);
    if (!res.ok) {
      notifyError(res.error || 'Unable to sync templates from Meta Business Account.');
      return;
    }
    if (res.mode === 'live_api') {
      notifySuccess(`Synchronized ${res.syncedCount} Meta Business template(s).`);
    } else {
      notifyInfo('Meta template endpoint ready in CRM Sandbox mode; local library is active.');
    }
  };

  const handleToggleRecipient = (id: string) => {
    const current = selectedReservationIds[id];
    const nextVal = current === undefined ? false : !current;
    setSelectedReservationIds((prev) => ({ ...prev, [id]: nextVal }));
  };

  const handleSelectAllQueue = (checked: boolean) => {
    const updates: Record<string, boolean> = { ...selectedReservationIds };
    dispatchQueue.forEach((r) => {
      updates[r.id] = checked;
    });
    setSelectedReservationIds(updates);
  };

  const handleSendDailyBatch = async () => {
    if (!activeTemplate) {
      notifyWarning('Select a WhatsApp template before dispatching.');
      return;
    }
    if (selectedQueueRecipients.length === 0) {
      notifyWarning('No eligible booking guests are selected for this dispatch.');
      return;
    }

    setIsSendingBatch(true);
    const result = await sendWhatsAppToReservations(
      activeTemplate.id,
      selectedQueueRecipients,
      dispatchUiOptions,
      selectedSendingAccount?.id
    );
    setIsSendingBatch(false);

    if (!result.ok && result.sentCount === 0) {
      notifyError(result.error || 'Failed to dispatch WhatsApp batch.');
      return;
    }

    if (result.failedCount > 0) {
      notifyWarning(
        `Sent ${result.sentCount} message(s), ${result.failedCount} failed (${result.mode === 'live_api' ? 'Meta Live API' : 'CRM Sandbox'}).`
      );
    } else {
      notifySuccess(
        `Dispatched "${activeTemplate.displayName}" to ${result.sentCount} manifest guest${
          result.sentCount === 1 ? '' : 's'
        }.`
      );
    }
  };

  // Direct / Multiple Numbers Handlers
  const handleAddSingleDirectNumber = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = singlePhoneInput.trim();
    if (!raw) {
      notifyWarning('Enter a WhatsApp phone number with country code.');
      return;
    }
    const norm = normalizeDirectWhatsAppNumber(raw);
    if (!norm.isValid || !norm.normalized) {
      notifyError(norm.reason || 'Invalid WhatsApp phone number.');
      return;
    }
    const targetPhone = norm.normalized;
    const alreadyExists = directRecipients.some(
      (r) => r.isValid && r.phone === targetPhone
    );
    if (alreadyExists) {
      notifyInfo(`${targetPhone} is already in your recipient queue.`);
      setSinglePhoneInput('');
      setSingleNameInput('');
      return;
    }

    setAddedDirectContacts((prev) => [
      {
        id: `dir-${targetPhone}`,
        phone: targetPhone,
        rawInput: raw,
        guestName: singleNameInput.trim() || undefined,
        isValid: true
      },
      ...prev
    ]);
    setExcludedDirectPhones((prev) => {
      const next = { ...prev };
      delete next[targetPhone];
      return next;
    });
    setSinglePhoneInput('');
    setSingleNameInput('');
  };

  const handleRemoveDirectRecipient = (rec: DirectWhatsAppRecipient) => {
    setAddedDirectContacts((prev) =>
      prev.filter((item) => item.id !== rec.id && item.phone !== rec.phone)
    );
    if (bulkNumbersInput.trim()) {
      const filteredLines = bulkNumbersInput
        .split(/\r?\n/)
        .filter((line) => {
          const parsedLine = parseBulkWhatsAppNumbers(line);
          if (parsedLine.length === 0) return false;
          if (parsedLine.length === 1) {
            return parsedLine[0].phone !== rec.phone && parsedLine[0].rawInput !== rec.rawInput;
          }
          return true;
        });
      // Also strip matching comma/semicolon segments if multiple were on one line
      const cleanedText = filteredLines
        .map((line) => {
          const parsedLine = parseBulkWhatsAppNumbers(line);
          if (parsedLine.length <= 1) return line;
          const remaining = parsedLine.filter(
            (p) => p.phone !== rec.phone && p.rawInput !== rec.rawInput
          );
          return remaining.map((p) => (p.guestName ? `${p.phone}, ${p.guestName}` : p.phone)).join('\n');
        })
        .filter(Boolean)
        .join('\n');
      setBulkNumbersInput(cleanedText);
    }
    setExcludedDirectPhones((prev) => {
      const next = { ...prev };
      delete next[rec.phone];
      return next;
    });
  };

  const handleClearInvalidDirect = () => {
    setAddedDirectContacts((prev) => prev.filter((r) => r.isValid));
    if (bulkNumbersInput.trim()) {
      const validOnly = parsedBulkRecipients
        .filter((r) => r.isValid)
        .map((r) => (r.guestName ? `${r.phone}, ${r.guestName}` : r.phone))
        .join('\n');
      setBulkNumbersInput(validOnly);
    }
    notifyInfo('Removed invalid phone entries.');
  };

  const handleClearAllDirect = () => {
    setSinglePhoneInput('');
    setSingleNameInput('');
    setBulkNumbersInput('');
    setAddedDirectContacts([]);
    setExcludedDirectPhones({});
    setDirectDispatchSummary(null);
  };

  const handleToggleDirectInclude = (phone: string) => {
    setExcludedDirectPhones((prev) => ({
      ...prev,
      [phone]: !prev[phone]
    }));
  };

  const handleToggleAllDirectInclude = (includeAll: boolean) => {
    if (includeAll) {
      setExcludedDirectPhones({});
    } else {
      const allExcluded: Record<string, boolean> = {};
      validDirectRecipients.forEach((r) => {
        allExcluded[r.phone] = true;
      });
      setExcludedDirectPhones(allExcluded);
    }
  };

  const handleSendDirectNumbers = async () => {
    if (!activeTemplate) {
      notifyWarning('Select a WhatsApp template before sending.');
      return;
    }

    // Also include singlePhoneInput seamlessly if valid and user didn't click "Add Number" yet
    const targets = selectedDirectValidRecipients.map((r) => ({
      phone: r.phone,
      guestName: r.guestName
    }));

    if (singlePhoneInput.trim()) {
      const draftNorm = normalizeDirectWhatsAppNumber(singlePhoneInput);
      if (draftNorm.isValid && draftNorm.normalized) {
        const alreadyInTargets = targets.some((t) => t.phone === draftNorm.normalized);
        if (!alreadyInTargets) {
          targets.unshift({
            phone: draftNorm.normalized,
            guestName: singleNameInput.trim() || undefined
          });
        }
      } else if (targets.length === 0) {
        notifyError(draftNorm.reason || 'Insert a valid WhatsApp phone number.');
        return;
      }
    }

    if (targets.length === 0) {
      notifyWarning('Insert at least one valid WhatsApp phone number to send.');
      return;
    }

    setIsSendingDirect(true);
    setDirectDispatchSummary(null);
    const result = await sendWhatsAppToCustomNumbers(
      activeTemplate.id,
      targets,
      directVarOverrides,
      dispatchUiOptions,
      selectedSendingAccount?.id
    );
    setIsSendingDirect(false);

    if (singlePhoneInput.trim()) {
      const draftNorm = normalizeDirectWhatsAppNumber(singlePhoneInput);
      if (draftNorm.isValid) {
        setSinglePhoneInput('');
        setSingleNameInput('');
      }
    }

    setDirectDispatchSummary({
      sentCount: result.sentCount,
      failedCount: result.failedCount,
      mode: result.mode,
      results: result.results || []
    });

    if (!result.ok && result.sentCount === 0) {
      notifyError(result.error || 'Failed to send WhatsApp template to direct numbers.');
      return;
    }

    const modeLabel =
      result.mode === 'live_api'
        ? 'Meta Live API'
        : result.mode === 'qr_linked'
        ? 'QR Linked Device'
        : 'CRM Sandbox';

    if (result.failedCount > 0) {
      notifyWarning(
        `Sent to ${result.sentCount} number(s), ${result.failedCount} failed (${modeLabel}).`
      );
    } else {
      notifySuccess(
        `Sent "${activeTemplate.displayName}" to ${result.sentCount} WhatsApp number${
          result.sentCount === 1 ? '' : 's'
        } (${modeLabel}).`
      );
    }
  };

  // Template Builder Modal Helpers
  const openCreateTemplateModal = () => {
    setEditingTemplateId(null);
    setTemplateForm({
      ...DEFAULT_TEMPLATE_FORM,
      headerText: crmUiSettings.defaultHeaderText,
      footerText: crmUiSettings.defaultFooterText
    });
    setIsTemplateModalOpen(true);
  };

  const openEditTemplateModal = (tpl: WhatsAppTemplate) => {
    setEditingTemplateId(tpl.id);
    setTemplateForm({
      displayName: tpl.displayName,
      name: tpl.name,
      nameManuallyEdited: true,
      category: tpl.category,
      language: tpl.language,
      recommendedCohort: tpl.recommendedCohort,
      headerType: tpl.headerType || (tpl.headerText?.trim() ? 'TEXT' : 'NONE'),
      headerText: tpl.headerText || '',
      headerMediaUrl: tpl.headerMediaUrl || '',
      bodyText: tpl.bodyText,
      footerText: tpl.footerText || '',
      variableOrder: [...tpl.variableOrder],
      buttons: tpl.buttons.map((b) => ({ ...b }))
    });
    setIsTemplateModalOpen(true);
  };

  const handleInsertVariableToken = (varKey: WhatsAppVariableKey) => {
    setTemplateForm((prev) => {
      let existingIdx = prev.variableOrder.indexOf(varKey);
      let nextOrder = [...prev.variableOrder];
      if (existingIdx === -1) {
        nextOrder.push(varKey);
        existingIdx = nextOrder.length - 1;
      }
      const placeholder = `{{${existingIdx + 1}}}`;
      return {
        ...prev,
        variableOrder: nextOrder,
        bodyText: `${prev.bodyText}${prev.bodyText.endsWith(' ') || prev.bodyText === '' ? '' : ' '}${placeholder}`
      };
    });
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateForm.displayName.trim() || !templateForm.bodyText.trim()) {
      notifyError('Template title and message body are required.');
      return;
    }

    const cleanName = slugifyWhatsAppTemplateName(
      templateForm.name || templateForm.displayName
    );
    if (!cleanName || cleanName.length < 3) {
      notifyError('Meta template identifier must contain at least 3 alphanumeric/underscore characters.');
      return;
    }

    const cleanHeaderText =
      templateForm.headerType === 'TEXT' ? templateForm.headerText.trim() : '';
    const cleanMediaUrl =
      templateForm.headerType === 'IMAGE' ||
      templateForm.headerType === 'DOCUMENT' ||
      templateForm.headerType === 'VIDEO'
        ? templateForm.headerMediaUrl.trim()
        : '';

    if (editingTemplateId) {
      updateWhatsAppTemplate(editingTemplateId, {
        displayName: templateForm.displayName.trim(),
        category: templateForm.category,
        language: templateForm.language,
        recommendedCohort: templateForm.recommendedCohort,
        headerType: templateForm.headerType,
        headerText: cleanHeaderText,
        headerMediaUrl: cleanMediaUrl || undefined,
        bodyText: templateForm.bodyText.trim(),
        footerText: templateForm.footerText.trim(),
        variableOrder: templateForm.variableOrder,
        buttons: templateForm.buttons.filter((b) => b.text.trim())
      });
      notifySuccess(`Updated WhatsApp template "${templateForm.displayName.trim()}".`);
      setIsTemplateModalOpen(false);
      return;
    }

    setIsSavingTemplate(true);
    const res = await createWhatsAppTemplate({
      name: cleanName,
      displayName: templateForm.displayName.trim(),
      category: templateForm.category,
      language: templateForm.language,
      recommendedCohort: templateForm.recommendedCohort,
      headerType: templateForm.headerType,
      headerText: cleanHeaderText,
      headerMediaUrl: cleanMediaUrl || undefined,
      bodyText: templateForm.bodyText.trim(),
      footerText: templateForm.footerText.trim(),
      variableOrder: templateForm.variableOrder,
      buttons: templateForm.buttons.filter((b) => b.text.trim())
    });
    setIsSavingTemplate(false);

    if (!res.ok) {
      notifyError(res.error || 'Could not save WhatsApp template.');
      return;
    }

    if (res.template) {
      setSelectedTemplateId(res.template.id);
    }
    notifySuccess(
      `Created ${templateForm.category} template "${templateForm.displayName.trim()}" (${
        res.mode === 'live_api' ? 'submitted to Meta Graph API' : 'approved in CRM Sandbox'
      }).`
    );
    setIsTemplateModalOpen(false);
  };

  const handleDeleteTemplate = async (tpl: WhatsAppTemplate) => {
    const ok = await confirm({
      title: 'Delete WhatsApp template?',
      message: `Remove "${tpl.displayName}" (${tpl.name}) from the CRM template library? Existing dispatch logs will remain intact.`,
      confirmLabel: 'Delete Template',
      cancelLabel: 'Keep Template',
      severity: 'error'
    });
    if (!ok) return;
    deleteWhatsAppTemplate(tpl.id);
    if (selectedTemplateId === tpl.id) {
      setSelectedTemplateId(whatsappTemplates.find((t) => t.id !== tpl.id)?.id || '');
    }
    notifyWarning(`Removed template "${tpl.displayName}".`);
  };

  const handleUseTemplateInDispatch = (tpl: WhatsAppTemplate) => {
    setSelectedTemplateId(tpl.id);
    setSelectedCohort(tpl.recommendedCohort);
    setActiveTab('dispatch');
  };

  const handleRunRuleNow = async (ruleId: string, ruleName: string) => {
    setRunningRuleId(ruleId);
    const res = await runWhatsAppDailyRule(ruleId, ruleTargetDate);
    setRunningRuleId(null);

    if (!res.ok) {
      notifyWarning(res.error || `No messages sent for "${ruleName}".`);
      return;
    }
    if (res.sentCount === 0 && res.skippedCount > 0) {
      notifyInfo(res.error || `Skipped ${res.skippedCount} guest(s) already messaged today.`);
      return;
    }
    notifySuccess(
      `Rule "${ruleName}" sent ${res.sentCount} message(s) for ${ruleTargetDate}${
        res.skippedCount > 0 ? ` (${res.skippedCount} deduplicated)` : ''
      }.`
    );
  };

  const handleExportLogsCsv = () => {
    const headers =
      'Dispatched At,Booking ID,Guest Name,Phone,Tour,Booking Date,Template ID Name,Template Title,Category,Status,Mode,WAMID,Dispatched By,Rendered Message\n';
    const rows = filteredLogs
      .map((l) =>
        [
          safeCsvCell(l.dispatchedAt),
          safeCsvCell(l.reservationId),
          safeCsvCell(l.guestName),
          safeCsvCell(l.phone),
          safeCsvCell(l.productTitle),
          safeCsvCell(l.bookingDate),
          safeCsvCell(l.templateName),
          safeCsvCell(l.templateDisplayName),
          safeCsvCell(l.category),
          safeCsvCell(l.status),
          safeCsvCell(l.mode),
          safeCsvCell(l.wamid),
          safeCsvCell(l.dispatchedBy),
          safeCsvCell(l.renderedMessage.replace(/\n/g, ' '))
        ].join(',')
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste-whatsapp-crm-logs-${todayIso}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Exported ${filteredLogs.length} WhatsApp CRM log record(s).`);
  };

  // Sample reservation for Template Modal preview
  const modalPreviewReservation = useMemo(
    () => reservations.find((r) => r.id === samplePreviewBookingId) || reservations[0],
    [reservations, samplePreviewBookingId]
  );

  const modalResolvedPreview: ResolvedWhatsAppContent = useMemo(() => {
    const syntheticTpl: WhatsAppTemplate = {
      id: 'preview',
      name: templateForm.name || 'preview_tpl',
      displayName: templateForm.displayName || 'Preview',
      category: templateForm.category,
      language: templateForm.language,
      status: 'APPROVED',
      headerType: templateForm.headerType,
      headerText: templateForm.headerText,
      headerMediaUrl: templateForm.headerMediaUrl,
      bodyText: templateForm.bodyText,
      footerText: templateForm.footerText,
      variableOrder: templateForm.variableOrder,
      buttons: templateForm.buttons,
      recommendedCohort: templateForm.recommendedCohort,
      createdAt: todayIso,
      updatedAt: todayIso,
      sentCount: 0
    };
    return resolveTemplateText(syntheticTpl, modalPreviewReservation);
  }, [templateForm, modalPreviewReservation, todayIso]);

  // Shared UI Renderer: Composer Header, Footer & CTA Button Options Panel
  const renderComposerHeaderFooterPanel = () => {
    if (!activeTemplate) return null;
    const baseHeaderType: WhatsAppHeaderType =
      activeTemplate.headerType || (activeTemplate.headerText?.trim() ? 'TEXT' : 'NONE');
    const activeHeaderType = dispatchUiOptions.headerTypeOverride ?? baseHeaderType;
    const activeHeaderText =
      dispatchUiOptions.headerTextOverride !== undefined
        ? dispatchUiOptions.headerTextOverride
        : activeTemplate.headerText || '';
    const activeMediaUrl =
      dispatchUiOptions.headerMediaUrlOverride !== undefined
        ? dispatchUiOptions.headerMediaUrlOverride
        : activeTemplate.headerMediaUrl || '';
    const activeFooterText =
      dispatchUiOptions.footerTextOverride !== undefined
        ? dispatchUiOptions.footerTextOverride
        : activeTemplate.footerText || '';
    const activeButtons =
      dispatchUiOptions.buttonsOverride !== undefined
        ? dispatchUiOptions.buttonsOverride
        : activeTemplate.buttons || [];

    return (
      <div className="border border-slate-200 rounded-[10px] bg-slate-50/70 overflow-hidden">
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white border-b border-slate-200/80">
          <button
            type="button"
            onClick={() => setIsComposerOptionsOpen((v) => !v)}
            className="flex items-center gap-2 text-left min-w-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
            <span className="text-xs font-bold text-slate-900">
              Header, Footer &amp; Button UI Options
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-500 truncate">
              {dispatchUiOptions.includeHeader ? activeHeaderType : 'No Header'} ·{' '}
              {dispatchUiOptions.includeFooter ? 'Footer On' : 'Footer Off'} ·{' '}
              {dispatchUiOptions.includeButtons ? `${activeButtons.length} CTA` : 'No Buttons'}
            </span>
            {isComposerOptionsOpen ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
          </button>

          {hasComposerOverrides && (
            <button
              type="button"
              onClick={resetDispatchUiOptions}
              className="text-[11px] font-semibold text-[#00388f] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              Reset Defaults
            </button>
          )}
        </div>

        {isComposerOptionsOpen && (
          <div className="p-3.5 space-y-3.5 text-xs">
            {/* Message Header Controls */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchUiOptions.includeHeader}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        includeHeader: e.target.checked
                      }))
                    }
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Message Header</span>
                </label>

                {dispatchUiOptions.includeHeader && (
                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-white border border-slate-200 rounded-[6px]">
                    {(['NONE', 'TEXT', 'IMAGE', 'DOCUMENT', 'VIDEO'] as const).map((hType) => (
                      <button
                        key={hType}
                        type="button"
                        onClick={() =>
                          setDispatchUiOptions((prev) => ({
                            ...prev,
                            headerTypeOverride: hType
                          }))
                        }
                        className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                          activeHeaderType === hType
                            ? 'bg-[#00388f] text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {hType === 'NONE'
                          ? 'None'
                          : hType === 'TEXT'
                          ? 'Text'
                          : hType === 'IMAGE'
                          ? 'Image'
                          : hType === 'DOCUMENT'
                          ? 'PDF'
                          : 'Video'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {dispatchUiOptions.includeHeader && activeHeaderType === 'TEXT' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={activeHeaderText}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        headerTextOverride: e.target.value
                      }))
                    }
                    placeholder="e.g. Celeste Holidays · {{1}}"
                    aria-label="Message header text"
                    className="flex-1 min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        headerTextOverride: crmUiSettings.defaultHeaderText
                      }))
                    }
                    className="min-h-[34px] px-2.5 py-1 rounded-[6px] bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    Apply Default
                  </button>
                </div>
              )}

              {dispatchUiOptions.includeHeader &&
                (activeHeaderType === 'IMAGE' ||
                  activeHeaderType === 'DOCUMENT' ||
                  activeHeaderType === 'VIDEO') && (
                  <input
                    type="url"
                    value={activeMediaUrl}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        headerMediaUrlOverride: e.target.value
                      }))
                    }
                    placeholder={`Public HTTPS URL for ${activeHeaderType.toLowerCase()} header...`}
                    aria-label="Header media URL"
                    className="w-full min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                )}
            </div>

            {/* Message Footer Controls */}
            <div className="pt-2.5 border-t border-slate-200/80 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchUiOptions.includeFooter}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        includeFooter: e.target.checked
                      }))
                    }
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Message Footer</span>
                </label>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(dispatchUiOptions.appendOptOutNotice)}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        appendOptOutNotice: e.target.checked
                      }))
                    }
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Append STOP opt-out</span>
                </label>
              </div>

              {dispatchUiOptions.includeFooter && (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={activeFooterText}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        footerTextOverride: e.target.value
                      }))
                    }
                    placeholder={crmUiSettings.defaultFooterText}
                    aria-label="Message footer text"
                    className="w-full min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-slate-500">Presets:</span>
                    {FOOTER_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setDispatchUiOptions((prev) => ({
                            ...prev,
                            includeFooter: true,
                            footerTextOverride: preset.text
                          }))
                        }
                        className="px-2 py-0.5 rounded-[4px] bg-white hover:bg-[#e8f0fe] border border-slate-200 text-slate-700 hover:text-[#00388f] font-medium cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Interactive CTA / Quick Reply Buttons */}
            <div className="pt-2.5 border-t border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dispatchUiOptions.includeButtons}
                    onChange={(e) =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        includeButtons: e.target.checked
                      }))
                    }
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Interactive Action Buttons ({activeButtons.length}/3)</span>
                </label>

                {dispatchUiOptions.includeButtons && activeButtons.length < 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDispatchUiOptions((prev) => ({
                        ...prev,
                        buttonsOverride: [
                          ...(prev.buttonsOverride ?? activeTemplate.buttons),
                          { type: 'QUICK_REPLY', text: 'Confirm Booking' }
                        ]
                      }))
                    }
                    className="text-[11px] font-semibold text-[#00388f] hover:underline cursor-pointer"
                  >
                    + Add Button
                  </button>
                )}
              </div>

              {dispatchUiOptions.includeButtons && activeButtons.length > 0 && (
                <div className="space-y-1.5">
                  {activeButtons.map((btn, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={btn.type}
                        onChange={(e) => {
                          const nextType = e.target.value as WhatsAppTemplateButton['type'];
                          setDispatchUiOptions((prev) => ({
                            ...prev,
                            buttonsOverride: (prev.buttonsOverride ?? activeTemplate.buttons).map(
                              (b, i) => (i === idx ? { ...b, type: nextType } : b)
                            )
                          }));
                        }}
                        aria-label={`Button ${idx + 1} type`}
                        className="min-h-[32px] bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-[11px]"
                      >
                        <option value="QUICK_REPLY">Quick Reply</option>
                        <option value="URL">Website URL</option>
                        <option value="PHONE_NUMBER">Call Phone</option>
                      </select>
                      <input
                        type="text"
                        value={btn.text}
                        maxLength={25}
                        onChange={(e) =>
                          setDispatchUiOptions((prev) => ({
                            ...prev,
                            buttonsOverride: (prev.buttonsOverride ?? activeTemplate.buttons).map(
                              (b, i) => (i === idx ? { ...b, text: e.target.value } : b)
                            )
                          }))
                        }
                        placeholder="Label"
                        className="flex-1 min-w-[110px] min-h-[32px] bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-[11px]"
                      />
                      {btn.type === 'URL' && (
                        <input
                          type="url"
                          value={btn.url || ''}
                          onChange={(e) =>
                            setDispatchUiOptions((prev) => ({
                              ...prev,
                              buttonsOverride: (
                                prev.buttonsOverride ?? activeTemplate.buttons
                              ).map((b, i) => (i === idx ? { ...b, url: e.target.value } : b))
                            }))
                          }
                          placeholder="https://..."
                          className="flex-1 min-w-[130px] min-h-[32px] bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-[11px] font-mono"
                        />
                      )}
                      {btn.type === 'PHONE_NUMBER' && (
                        <input
                          type="tel"
                          value={btn.phoneNumber || ''}
                          onChange={(e) =>
                            setDispatchUiOptions((prev) => ({
                              ...prev,
                              buttonsOverride: (
                                prev.buttonsOverride ?? activeTemplate.buttons
                              ).map((b, i) =>
                                i === idx ? { ...b, phoneNumber: e.target.value } : b
                              )
                            }))
                          }
                          placeholder="+971559323853"
                          className="flex-1 min-w-[120px] min-h-[32px] bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-[11px] font-mono"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setDispatchUiOptions((prev) => ({
                            ...prev,
                            buttonsOverride: (
                              prev.buttonsOverride ?? activeTemplate.buttons
                            ).filter((_, i) => i !== idx)
                          }))
                        }
                        className="p-1 text-slate-400 hover:text-rose-700 cursor-pointer"
                        aria-label={`Remove button ${idx + 1}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Shared UI Renderer: Live WhatsApp Bubble Preview (Light / Dark theme + Media Header + Footer + CTA Buttons)
  const renderWhatsAppBubblePreview = (
    resolved: ResolvedWhatsAppContent,
    recipientLabel: string,
    recipientPhone: string
  ) => {
    if (!crmUiSettings.showLivePreview) {
      return (
        <div className="border border-dashed border-slate-300 rounded-[10px] px-4 py-3 flex items-center justify-between text-xs text-slate-500">
          <span>Live WhatsApp message preview is hidden</span>
          <button
            type="button"
            onClick={() => updateCrmUiSettings({ showLivePreview: true })}
            className="font-semibold text-[#00388f] hover:underline cursor-pointer"
          >
            Show Preview
          </button>
        </div>
      );
    }

    const isDark = crmUiSettings.previewTheme === 'whatsapp_dark';

    return (
      <div
        className={`border rounded-[10px] p-4 space-y-2 transition-colors ${
          isDark
            ? 'bg-[#0b141a] border-slate-800'
            : 'bg-[#efeae2] border-slate-200'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-2 text-[11px] ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <span className="font-semibold truncate">
            Preview for: {recipientLabel}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono tabular-nums">{recipientPhone}</span>
            <button
              type="button"
              onClick={() =>
                updateCrmUiSettings({
                  previewTheme: isDark ? 'whatsapp_light' : 'whatsapp_dark'
                })
              }
              title="Toggle WhatsApp Light / Dark preview"
              aria-label="Toggle WhatsApp Light or Dark preview"
              className={`p-1 rounded-[5px] border cursor-pointer ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {isDark ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
            </button>
          </div>
        </div>

        <div
          className={`rounded-[10px] border p-3.5 space-y-2 text-xs ${
            isDark
              ? 'bg-[#202c33] border-slate-700 text-slate-100'
              : 'bg-white border-slate-200/80 text-slate-800'
          }`}
        >
          {resolved.headerType === 'IMAGE' && (
            <div className="rounded-[8px] overflow-hidden border border-slate-200/60 bg-slate-100">
              {resolved.headerMediaUrl ? (
                <img
                  src={resolved.headerMediaUrl}
                  alt="WhatsApp message header banner"
                  referrerPolicy="no-referrer"
                  className="w-full h-32 object-cover"
                />
              ) : (
                <div className="h-24 flex flex-col items-center justify-center text-slate-500 gap-1">
                  <ImageIcon className="w-5 h-5" />
                  <span className="text-[11px]">Image Header (insert media URL above)</span>
                </div>
              )}
            </div>
          )}

          {(resolved.headerType === 'DOCUMENT' || resolved.headerType === 'VIDEO') && (
            <div
              className={`rounded-[8px] px-3 py-2 flex items-center gap-2 border text-[11px] font-medium ${
                isDark
                  ? 'bg-[#111b21] border-slate-700 text-slate-200'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              {resolved.headerType === 'DOCUMENT' ? (
                <FileIcon className="w-4 h-4 text-[#00388f] shrink-0" />
              ) : (
                <Video className="w-4 h-4 text-[#00388f] shrink-0" />
              )}
              <span className="truncate">
                {resolved.headerMediaUrl || `${resolved.headerType} attachment`}
              </span>
            </div>
          )}

          {resolved.headerType === 'TEXT' && resolved.header && (
            <div className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {resolved.header}
            </div>
          )}

          <div className="whitespace-pre-wrap leading-relaxed">{resolved.body}</div>

          {resolved.footer && (
            <div className={`text-[11px] pt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {resolved.footer}
            </div>
          )}

          {resolved.buttons.length > 0 && (
            <div
              className={`pt-2 border-t flex flex-wrap gap-1.5 ${
                isDark ? 'border-slate-700' : 'border-slate-100'
              }`}
            >
              {resolved.buttons.map((btn, idx) => (
                <span
                  key={`${btn.text}-${idx}`}
                  className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold inline-flex items-center gap-1 ${
                    isDark
                      ? 'bg-[#111b21] border-slate-700 text-sky-400'
                      : 'bg-slate-50 border-slate-200 text-[#00388f]'
                  }`}
                >
                  {btn.type === 'URL' && <ExternalLink className="w-3 h-3" />}
                  {btn.type === 'PHONE_NUMBER' && <Phone className="w-3 h-3" />}
                  <span>{btn.text}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 font-sans">
      {/* 1. Workspace Header & API Environment Summary */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#00388f]">
            Omnichannel Revenue Hub · WhatsApp, Meta &amp; Web Leads
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
            WhatsApp Business CRM
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-600 tabular-nums">
            <span className="font-semibold text-slate-800">
              {connectedWaAccounts.length > 0
                ? `${connectedWaAccounts.length} of ${whatsappAccounts.length} WhatsApp Accounts Live`
                : whatsappStatus.mode === 'live_api'
                ? 'Live Meta Cloud API Connected'
                : `${whatsappAccounts.length} WhatsApp Accounts (Sandbox · Ready to Scan QR)`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{crmSummary.connectedChannels} connected platforms</span>
            <span aria-hidden="true">·</span>
            <span>{crmSummary.openChats} open threads</span>
            <span aria-hidden="true">·</span>
            <span>{crmSummary.sentToday} sent today</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveModule('reservations')}
            className="min-h-[38px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            <span>Open Manifest</span>
          </button>

          <button
            type="button"
            onClick={handleSyncMetaTemplates}
            disabled={isSyncingTemplates}
            className="min-h-[38px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isSyncingTemplates ? 'animate-spin' : ''}`} />
            <span>Sync Meta Templates</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenQrModal()}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              connectedWaAccounts.length > 0
                ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                : 'bg-[#e8f0fe] hover:bg-blue-100 border-[#00388f]/25 text-[#00388f]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>
              {connectedWaAccounts.length > 0
                ? `WA Accounts (${connectedWaAccounts.length}/${whatsappAccounts.length} Live)`
                : `Pair WA Accounts (${whatsappAccounts.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRefreshConnection}
            disabled={isRefreshingStatus}
            className="min-h-[38px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Check Status</span>
          </button>

          <button
            type="button"
            onClick={openCreateTemplateModal}
            className="min-h-[38px] px-4 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New Template</span>
          </button>
        </div>
      </div>

      {/* 1B. CRM Screen UI Display & Workspace Toolbar */}
      <div className="bg-white border border-slate-200 rounded-[12px] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-600">
          <span className="font-semibold text-slate-800 inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#00388f]" />
            <span>CRM Screen UI Options</span>
          </span>

          <div className="inline-flex items-center p-0.5 bg-[#f4f5f8] border border-slate-200 rounded-[6px]">
            {(['comfortable', 'compact'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => updateCrmUiSettings({ density: mode })}
                className={`px-2.5 py-1 rounded-[5px] text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  crmUiSettings.density === mode
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode === 'comfortable' ? 'Comfortable' : 'Compact'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => updateCrmUiSettings({ showKpiStrip: !crmUiSettings.showKpiStrip })}
            className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              crmUiSettings.showKpiStrip
                ? 'bg-[#e8f0fe] border-[#00388f]/25 text-[#00388f]'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {crmUiSettings.showKpiStrip ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>Summary KPIs</span>
          </button>

          <button
            type="button"
            onClick={() => updateCrmUiSettings({ showLivePreview: !crmUiSettings.showLivePreview })}
            className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              crmUiSettings.showLivePreview
                ? 'bg-[#e8f0fe] border-[#00388f]/25 text-[#00388f]'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {crmUiSettings.showLivePreview ? (
              <Eye className="w-3 h-3" />
            ) : (
              <EyeOff className="w-3 h-3" />
            )}
            <span>Live Bubble Preview</span>
          </button>
        </div>
      </div>

      {/* 2. Flat 4-Column Operational Summary Strip */}
      {crmUiSettings.showKpiStrip && (
        <div
          className={`grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-[12px] divide-y sm:divide-y-0 sm:divide-x divide-slate-200 ${
            crmUiSettings.density === 'compact' ? 'text-xs' : ''
          }`}
        >
          <div className={crmUiSettings.density === 'compact' ? 'p-3' : 'p-4'}>
            <div className="text-xs text-slate-500 font-medium">Omnichannel Inbox</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {crmSummary.openChats}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {crmSummary.unreadChats} unread · {crmSummary.activeAutoReplies} auto-reply bots
            </div>
          </div>
          <div className={crmUiSettings.density === 'compact' ? 'p-3' : 'p-4'}>
            <div className="text-xs text-slate-500 font-medium">Lead Pipeline Value</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {formatAed(crmSummary.openPipelineAED)}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {crmLeads.length} total leads · {formatAed(crmSummary.closedWonAED)} won
            </div>
          </div>
          <div className={crmUiSettings.density === 'compact' ? 'p-3' : 'p-4'}>
            <div className="text-xs text-slate-500 font-medium">Templates &amp; Broadcasts</div>
            <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
              {crmSummary.sentToday} sent
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {whatsappTemplates.length} templates · {crmSummary.activeRules} cadence rules
            </div>
          </div>
          <div className={crmUiSettings.density === 'compact' ? 'p-3' : 'p-4'}>
            <div className="text-xs text-slate-500 font-medium">Channels &amp; WA Lines</div>
            <div className="text-base font-bold text-slate-900 mt-1.5 tabular-nums">
              {crmSummary.connectedChannels}/{crmPlatforms.length} Platforms · {whatsappAccounts.length} WA Lines
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
              {connectedWaAccounts.length > 0
                ? `${connectedWaAccounts.length} live WA device(s) paired + FB/IG/Web`
                : 'Business & Personal WA lines ready to pair'}
            </div>
          </div>
        </div>
      )}

      {/* 3. Structured Multi-Screen CRM Navigation */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-2 space-y-2">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-slate-100">
          <span className="px-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap shrink-0">
            CRM Suite
          </span>
          {(
            [
              {
                key: 'conversations',
                label:
                  crmSummary.unreadChats > 0
                    ? `Conversations (${crmSummary.unreadChats})`
                    : `Conversations (${crmConversations.length})`,
                icon: Inbox
              },
              { key: 'leads', label: `Leads (${crmLeads.length})`, icon: Target },
              { key: 'conversions', label: 'Conversions', icon: TrendingUp },
              { key: 'sales', label: `Sales (${crmSales.length})`, icon: BadgeDollarSign },
              { key: 'catalog', label: 'Catalog', icon: ShoppingBag },
              { key: 'auto_replies', label: `Auto Replies (${crmSummary.activeAutoReplies})`, icon: Bot },
              {
                key: 'platforms',
                label: `Platforms (${crmSummary.connectedChannels}/${crmPlatforms.length})`,
                icon: Share2
              }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#00388f] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          <span className="px-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap shrink-0">
            Broadcast &amp; Manifest
          </span>
          {(
            [
              { key: 'dispatch', label: 'Daily Manifest Dispatch', icon: Send },
              {
                key: 'direct',
                label:
                  selectedDirectValidRecipients.length > 0
                    ? `Direct Numbers (${selectedDirectValidRecipients.length})`
                    : 'Direct / Bulk Numbers',
                icon: Phone
              },
              { key: 'templates', label: `Templates (${whatsappTemplates.length})`, icon: FileText },
              { key: 'automation', label: `Daily Cadence (${whatsappDailyRules.length})`, icon: Clock },
              { key: 'logs', label: `Delivery Logs (${whatsappDispatchLogs.length})`, icon: MessageSquare }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#00388f] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* NEW CRM SUITE SCREENS */}
      {activeTab === 'conversations' && (
        <CrmConversationsScreen
          selectedConversationId={selectedConversationId}
          onSelectConversationId={setSelectedConversationId}
          draftPresetText={chatDraftPreset}
          onClearDraftPreset={() => setChatDraftPreset(null)}
          onNavigateScreen={(scr) => setActiveTab(scr as CrmTab)}
        />
      )}

      {activeTab === 'leads' && (
        <CrmLeadsScreen
          onOpenChatForLead={handleOpenChatForLead}
          onNavigateScreen={(scr) => setActiveTab(scr as CrmTab)}
        />
      )}

      {activeTab === 'conversions' && <CrmConversionsScreen />}

      {activeTab === 'sales' && (
        <CrmSalesScreen
          onSendQuoteInChat={handleSendQuoteInChat}
          onNavigateManifest={() => setActiveModule('reservations')}
        />
      )}

      {activeTab === 'catalog' && (
        <CrmCatalogScreen
          onSendProductToChat={handleSendProductToChat}
          onSendProductDirect={handleSendProductDirect}
        />
      )}

      {activeTab === 'auto_replies' && <CrmAutoRepliesScreen />}

      {activeTab === 'platforms' && (
        <CrmPlatformsScreen
          onOpenQrConnectModal={handleOpenQrModal}
          onOpenCapturedConversation={(convId) => {
            setSelectedConversationId(convId);
            setActiveTab('conversations');
          }}
        />
      )}

      {/* TAB 1: DAILY MANIFEST DISPATCH */}
      {activeTab === 'dispatch' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Manifest Audience Selection Table */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-[12px] overflow-hidden">
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    01. Select Manifest Date &amp; Guest Cohort
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Connected directly to Reservations Manifest guest records and phone numbers
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={includeAllManifestDates}
                    onChange={(e) => setIncludeAllManifestDates(e.target.checked)}
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>All Manifest Dates</span>
                </label>
              </div>

              {/* Date Picker + Quick Manifest Dates */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 border border-slate-300 rounded-[8px] px-2.5 py-1.5 bg-white">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <input
                    type="date"
                    value={dispatchDate}
                    disabled={includeAllManifestDates}
                    onChange={(e) => {
                      setIncludeAllManifestDates(false);
                      setDispatchDate(e.target.value);
                    }}
                    className="text-xs font-mono text-slate-800 bg-transparent focus:outline-none disabled:opacity-40"
                    aria-label="Manifest departure date"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {manifestDateSummaries.slice(0, 5).map(({ date, count }) => (
                    <button
                      key={date}
                      type="button"
                      onClick={() => {
                        setIncludeAllManifestDates(false);
                        setDispatchDate(date);
                      }}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-mono border cursor-pointer whitespace-nowrap transition-colors tabular-nums ${
                        !includeAllManifestDates && dispatchDate === date
                          ? 'bg-[#e8f0fe] border-[#00388f]/35 text-[#00388f] font-semibold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {date === todayIso ? `Today (${count})` : `${date} (${count})`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cohort Selector + Search */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={selectedCohort}
                  onChange={(e) =>
                    setSelectedCohort(e.target.value as WhatsAppAudienceCohort)
                  }
                  aria-label="Guest audience cohort"
                  className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#00388f]"
                >
                  {COHORT_OPTIONS.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label} ({cohortCounts[opt.key]})
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={dispatchSearch}
                    onChange={(e) => setDispatchSearch(e.target.value)}
                    placeholder="Filter guest name, #ID, phone..."
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={avoidDuplicatesToday}
                    onChange={(e) => setAvoidDuplicatesToday(e.target.checked)}
                    className="rounded border-slate-300 text-[#00388f]"
                  />
                  <span>Skip guests who already received this template today</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectAllQueue(true)}
                    className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Select All
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={() => handleSelectAllQueue(false)}
                    className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>

            {/* Recipient Queue Table */}
            {dispatchQueue.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <Users className="w-7 h-7 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold text-slate-900">
                  No manifest bookings match this date &amp; cohort
                </div>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Switch to another departure date pill above or toggle &ldquo;All Manifest Dates&rdquo; to queue bookings across your schedule.
                </p>
                <button
                  type="button"
                  onClick={() => setIncludeAllManifestDates(true)}
                  className="mt-2 px-3.5 py-1.5 rounded-[8px] bg-[#e8f0fe] text-[#00388f] text-xs font-semibold cursor-pointer"
                >
                  Show All Manifest Dates
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[540px] overflow-y-auto">
                {dispatchQueue.map((res) => {
                  const alreadySentLog =
                    activeTemplate &&
                    sentTodayReservationSet.get(`${res.id}::${activeTemplate.id}`);
                  const isDisabledByDup = Boolean(avoidDuplicatesToday && alreadySentLog);
                  const isChecked =
                    !isDisabledByDup &&
                    (selectedReservationIds[res.id] === undefined
                      ? true
                      : selectedReservationIds[res.id]);
                  const isPreviewing = previewReservation?.id === res.id;
                  const hasPriorMessage = reservationHasAnyLog.has(res.id);

                  return (
                    <div
                      key={res.id}
                      onClick={() => setPreviewReservationId(res.id)}
                      className={`px-4 py-3 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                        isPreviewing ? 'bg-[#f4f7fc]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isDisabledByDup}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleToggleRecipient(res.id);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${res.customer.name} for WhatsApp dispatch`}
                          className="mt-1 rounded border-slate-300 text-[#00388f] disabled:opacity-40"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-xs font-bold text-slate-900">
                              {res.customer.name}
                            </span>
                            <span className="text-[11px] font-mono text-[#00388f]">
                              #{res.id}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {res.customer.phone}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                            {res.productTitle} · {res.packageName}
                            {res.deck ? ` (${res.deck})` : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span>
                              {res.date} · {res.timeSlot}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{res.manifestStatus}</span>
                            {hasPriorMessage && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-sans font-semibold text-emerald-700">
                                  Messaged
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        {alreadySentLog ? (
                          <span className="text-[11px] font-medium text-emerald-700">
                            Sent today
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-500">
                            {res.totalGuests} pax
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Template Selector, Live Preview & Batch Dispatch */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  02. Choose Template &amp; Dispatch
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Variables auto-fill per booking guest at dispatch time
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateTemplateModal}
                className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer whitespace-nowrap"
              >
                + Create Template
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Sending WhatsApp / Business Account
              </label>
              <select
                value={selectedSendingAccount?.id || ''}
                onChange={(e) => setSelectedSendingAccountId(e.target.value)}
                aria-label="Select sending WhatsApp or WhatsApp Business account"
                className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00388f]"
              >
                {whatsappAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label} — {acc.phoneNumber} ({acc.accountType === 'whatsapp_business' ? 'Business' : 'WhatsApp'} · {acc.status === 'connected' ? 'Live' : 'Sandbox'})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Approved WhatsApp Business Template
              </label>
              <select
                value={activeTemplate?.id || ''}
                onChange={(e) => handleSelectDispatchTemplate(e.target.value)}
                className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00388f]"
              >
                {whatsappTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    [{tpl.category}] {tpl.displayName} ({tpl.name})
                  </option>
                ))}
              </select>
              {activeTemplate && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                  <span className="font-semibold text-slate-700">{activeTemplate.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeTemplate.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>Status: {activeTemplate.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeTemplate.sentCount} sends</span>
                </div>
              )}
            </div>

            {/* Inline Header, Footer & CTA UI Options */}
            {renderComposerHeaderFooterPanel()}

            {/* WhatsApp Message Bubble Preview */}
            {renderWhatsAppBubblePreview(
              resolvedPreview,
              previewReservation?.customer.name || 'Sample Guest',
              previewReservation?.customer.phone || '+971 50 000 0000'
            )}

            {/* Dispatch Action */}
            <div className="pt-1 space-y-2">
              <button
                type="button"
                onClick={handleSendDailyBatch}
                disabled={isSendingBatch || selectedQueueRecipients.length === 0 || !activeTemplate}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSendingBatch
                    ? 'Dispatching via WhatsApp API...'
                    : `Send via ${selectedSendingAccount?.label || 'WhatsApp'} (${selectedQueueRecipients.length})`}
                </span>
              </button>

              <p className="text-[11px] text-slate-500 text-center">
                {selectedSendingAccount?.status === 'connected'
                  ? `Sending live from ${selectedSendingAccount.label} (${selectedSendingAccount.phoneNumber}).`
                  : whatsappStatus.mode === 'live_api'
                  ? 'Messages submit directly to Meta Graph API and record WAMID receipts in CRM Logs.'
                  : `Routing through ${selectedSendingAccount?.label || 'CRM Sandbox'}. Pair via QR to deliver live messages.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: DIRECT / MULTIPLE NUMBERS WHATSAPP DISPATCH */}
      {activeTab === 'direct' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Insert Single or Multiple Phone Numbers */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-[12px] overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    01. Insert Single or Multiple WhatsApp Numbers
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Add a single contact or paste multiple numbers (newline, comma, or semicolon separated)
                  </p>
                </div>

                {directRecipients.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAllDirect}
                    className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Quick Single Contact Add */}
              <form
                onSubmit={handleAddSingleDirectNumber}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2"
              >
                <div className="sm:col-span-5">
                  <input
                    type="tel"
                    value={singlePhoneInput}
                    onChange={(e) => setSinglePhoneInput(e.target.value)}
                    placeholder="Phone e.g. +971 50 123 4567"
                    aria-label="Single WhatsApp phone number"
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={singleNameInput}
                    onChange={(e) => setSingleNameInput(e.target.value)}
                    placeholder="Contact name (optional)"
                    aria-label="Contact name optional"
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full min-h-[38px] px-3 py-1.5 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 border border-[#00388f]/25 text-xs font-semibold text-[#00388f] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Number</span>
                  </button>
                </div>
              </form>

              {/* Multiple Numbers Bulk Textarea */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Bulk / Multiple Numbers Input
                </label>
                <textarea
                  rows={4}
                  value={bulkNumbersInput}
                  onChange={(e) => setBulkNumbersInput(e.target.value)}
                  placeholder={
                    'Enter one or multiple numbers (new line, comma, or semicolon):\n+971 50 123 4567\n055 987 6543, Sara Al Maktoum\n+44 7911 123456 | Oliver Queen'
                  }
                  aria-label="Multiple WhatsApp numbers input"
                  className="w-full bg-white border border-slate-300 rounded-[8px] p-3 text-xs font-mono text-slate-900 placeholder-slate-400 leading-relaxed focus:outline-none focus:border-[#00388f]"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="font-semibold text-emerald-700">
                      {validDirectRecipients.length} valid
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        invalidDirectRecipients.length > 0 ? 'font-semibold text-rose-700' : ''
                      }
                    >
                      {invalidDirectRecipients.length} invalid
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>UAE local 05xxxxxxxx converts to +971</span>
                  </div>

                  <div className="flex items-center gap-3">
                    {invalidDirectRecipients.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearInvalidDirect}
                        className="font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        Remove Invalid
                      </button>
                    )}
                    {validDirectRecipients.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleAllDirectInclude(true)}
                          className="font-semibold text-[#00388f] hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleAllDirectInclude(false)}
                          className="font-semibold text-slate-600 hover:underline cursor-pointer"
                        >
                          Uncheck All
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Template Placeholder Variable Overrides */}
              {activeTemplateVariableKeys.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Template Variable Values
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Applied to placeholders in &ldquo;{activeTemplate?.displayName}&rdquo;
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeTemplateVariableKeys.map((varKey) => {
                      const meta = WHATSAPP_VARIABLE_META.find((m) => m.key === varKey);
                      return (
                        <label key={varKey} className="block space-y-1 text-[11px]">
                          <span className="font-semibold text-slate-600">
                            {varKey === 'guest_name'
                              ? 'Default Guest Name (if contact unnamed)'
                              : meta?.label || varKey}
                          </span>
                          <input
                            type="text"
                            value={directVarOverrides[varKey] ?? ''}
                            onChange={(e) =>
                              setDirectVarOverrides((prev) => ({
                                ...prev,
                                [varKey]: e.target.value
                              }))
                            }
                            placeholder={meta?.sample || ''}
                            className="w-full min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Parsed & Validated Recipient List */}
            {directRecipients.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-1.5">
                <Phone className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold text-slate-900">
                  No phone numbers queued yet
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Type or paste one or multiple WhatsApp numbers above, choose a template on the right, and send immediately.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 max-h-[380px] overflow-y-auto">
                {directRecipients.map((rec, idx) => {
                  const isIncluded = rec.isValid && !excludedDirectPhones[rec.phone];
                  return (
                    <div
                      key={rec.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 ${
                        rec.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isIncluded}
                          disabled={!rec.isValid}
                          onChange={() => handleToggleDirectInclude(rec.phone)}
                          aria-label={`Include ${rec.phone}`}
                          className="rounded border-slate-300 text-[#00388f] disabled:opacity-40"
                        />
                        <span className="text-[11px] font-mono text-slate-400 w-5 text-right tabular-nums shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-xs font-mono font-semibold text-slate-900 tabular-nums">
                              {rec.phone}
                            </span>
                            {rec.guestName && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">
                                  ·
                                </span>
                                <span className="text-xs font-medium text-slate-700 truncate">
                                  {rec.guestName}
                                </span>
                              </>
                            )}
                          </div>
                          {!rec.isValid && rec.validationError && (
                            <div className="text-[11px] text-rose-700">
                              {rec.validationError}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-[11px] font-semibold ${
                            rec.isValid ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {rec.isValid ? 'Ready' : 'Invalid'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDirectRecipient(rec)}
                          className="p-1 rounded-[6px] text-slate-400 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label={`Remove ${rec.phone}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Choose Template, Live Preview & Send to Direct Numbers */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  02. Select Template &amp; Send
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Send any marketing or utility template directly to your queued numbers
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateTemplateModal}
                className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer whitespace-nowrap"
              >
                + Create Template
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Sending WhatsApp / Business Account
              </label>
              <select
                value={selectedSendingAccount?.id || ''}
                onChange={(e) => setSelectedSendingAccountId(e.target.value)}
                aria-label="Select sending account for direct WhatsApp dispatch"
                className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00388f]"
              >
                {whatsappAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.label} — {acc.phoneNumber} ({acc.accountType === 'whatsapp_business' ? 'Business' : 'WhatsApp'} · {acc.status === 'connected' ? 'Live' : 'Sandbox'})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                WhatsApp Business Template
              </label>
              <select
                value={activeTemplate?.id || ''}
                onChange={(e) => handleSelectDispatchTemplate(e.target.value)}
                aria-label="Select template for direct WhatsApp dispatch"
                className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#00388f]"
              >
                {whatsappTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    [{tpl.category}] {tpl.displayName} ({tpl.name})
                  </option>
                ))}
              </select>
              {activeTemplate && (
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                  <span className="font-semibold text-slate-700">{activeTemplate.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeTemplate.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>Status: {activeTemplate.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeTemplate.sentCount} sends</span>
                </div>
              )}
            </div>

            {/* Inline Header, Footer & CTA UI Options */}
            {renderComposerHeaderFooterPanel()}

            {/* Live WhatsApp Bubble Preview */}
            {renderWhatsAppBubblePreview(
              resolvedDirectPreview,
              firstSelectedDirectRecipient?.guestName ||
                directVarOverrides.guest_name?.trim() ||
                'Valued Guest',
              firstSelectedDirectRecipient?.phone ||
                normalizeDirectWhatsAppNumber(singlePhoneInput).normalized ||
                '+971 50 000 0000'
            )}

            {/* Send Button */}
            {(() => {
              const draftValid = normalizeDirectWhatsAppNumber(singlePhoneInput).isValid;
              const draftPhone = normalizeDirectWhatsAppNumber(singlePhoneInput).normalized;
              const draftAlreadyCounted = Boolean(
                draftPhone && selectedDirectValidRecipients.some((r) => r.phone === draftPhone)
              );
              const effectiveRecipientCount =
                selectedDirectValidRecipients.length + (draftValid && !draftAlreadyCounted ? 1 : 0);

              return (
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={handleSendDirectNumbers}
                    disabled={isSendingDirect || effectiveRecipientCount === 0 || !activeTemplate}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {isSendingDirect
                        ? 'Sending WhatsApp Messages...'
                        : `Send via ${selectedSendingAccount?.label || 'WhatsApp'} (${effectiveRecipientCount})`}
                    </span>
                  </button>

                  <p className="text-[11px] text-slate-500 text-center">
                    {selectedSendingAccount?.status === 'connected'
                      ? `Delivering live from ${selectedSendingAccount.label} (${selectedSendingAccount.phoneNumber}).`
                      : whatsappStatus.mode === 'live_api'
                      ? 'Submitting live via Meta WhatsApp Business Cloud API.'
                      : `Routing via ${selectedSendingAccount?.label || 'CRM Sandbox'}. Pair account via QR to deliver live messages.`}
                  </p>
                </div>
              );
            })()}

            {/* Last Dispatch Result Summary */}
            {directDispatchSummary && (
              <div className="border-t border-slate-200 pt-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">
                    Dispatch Complete · {directDispatchSummary.sentCount} sent
                    {directDispatchSummary.failedCount > 0
                      ? `, ${directDispatchSummary.failedCount} failed`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
                  >
                    View CRM Logs
                  </button>
                </div>

                {directDispatchSummary.results.some((r) => !r.ok) && (
                  <div className="bg-rose-50 border border-rose-200 rounded-[8px] p-2.5 space-y-1 text-[11px] text-rose-900">
                    {directDispatchSummary.results
                      .filter((r) => !r.ok)
                      .slice(0, 5)
                      .map((item) => (
                        <div key={item.phone} className="font-mono">
                          {item.phone}: {item.error || 'Failed'}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MESSAGE & MARKETING TEMPLATES */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Search template title, Meta ID, copy..."
                  className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="inline-flex items-center p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs">
                {(['ALL', 'MARKETING', 'UTILITY'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTemplateCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-[6px] font-semibold cursor-pointer whitespace-nowrap ${
                      templateCategoryFilter === cat
                        ? 'bg-white text-[#00388f] border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Categories' : cat === 'MARKETING' ? 'Marketing Promos' : 'Utility Alerts'}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateTemplateModal}
              className="min-h-[38px] px-4 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Marketing / Utility Template</span>
            </button>
          </div>

          {filteredTemplates.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-[12px] p-12 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-bold text-slate-900">No templates match your filter</div>
              <button
                type="button"
                onClick={openCreateTemplateModal}
                className="px-4 py-2 rounded-[8px] bg-[#00388f] text-white text-xs font-semibold cursor-pointer"
              >
                Create First Template
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTemplates.map((tpl) => {
                const cohortMeta = COHORT_OPTIONS.find((c) => c.key === tpl.recommendedCohort);
                return (
                  <div
                    key={tpl.id}
                    className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                            <span
                              className={`font-bold ${
                                tpl.category === 'MARKETING' ? 'text-amber-700' : 'text-[#00388f]'
                              }`}
                            >
                              {tpl.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{tpl.language}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700">{tpl.status}</span>
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 mt-1">
                            {tpl.displayName}
                          </h3>
                          <div className="text-[11px] font-mono text-slate-500">
                            {tpl.name}
                          </div>
                        </div>

                        <div className="text-right text-[11px] font-mono text-slate-600 tabular-nums shrink-0">
                          {tpl.sentCount} sends
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200/80 rounded-[8px] p-3 text-xs text-slate-700 space-y-1">
                        {tpl.headerText && (
                          <div className="font-semibold text-slate-900">{tpl.headerText}</div>
                        )}
                        <p className="leading-relaxed whitespace-pre-wrap">{tpl.bodyText}</p>
                        {tpl.footerText && (
                          <div className="text-[11px] text-slate-500 pt-1">{tpl.footerText}</div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                        <span>Target Cohort: {cohortMeta?.label || tpl.recommendedCohort}</span>
                        {tpl.buttons.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              Buttons: {tpl.buttons.map((b) => b.text).join(' / ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditTemplateModal(tpl)}
                          className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(tpl.name);
                            notifyInfo(`Copied Meta identifier "${tpl.name}".`);
                          }}
                          className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy ID</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl)}
                          className="p-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-700 cursor-pointer"
                          aria-label={`Delete ${tpl.displayName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTemplateId(tpl.id);
                            setActiveTab('direct');
                          }}
                          className="px-3 py-1.5 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Send to Numbers</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUseTemplateInDispatch(tpl)}
                          className="px-3 py-1.5 rounded-[6px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send to Manifest</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DAILY CADENCE AUTOMATION RULES */}
      {activeTab === 'automation' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Daily Manifest Automation Cadences
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure recurring daily WhatsApp workflows and execute any rule immediately for a selected manifest date
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-600">Run Target Date:</span>
              <input
                type="date"
                value={ruleTargetDate}
                onChange={(e) => setRuleTargetDate(e.target.value)}
                className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-mono text-slate-800"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-[12px] divide-y divide-slate-200">
            {whatsappDailyRules.map((rule) => {
              const matchedCount = filterManifestByCohort(
                reservations.filter((r) => r.date === ruleTargetDate),
                rule.cohort
              ).length;
              const isRunning = runningRuleId === rule.id;

              return (
                <div
                  key={rule.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{rule.name}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span
                        className={`text-xs font-semibold ${
                          rule.enabled ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {rule.enabled ? 'Active Daily' : 'Paused'}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-mono text-slate-600">{rule.scheduleTime}</span>
                    </div>
                    <p className="text-xs text-slate-600">{rule.description}</p>
                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                      <select
                        value={rule.cohort}
                        onChange={(e) =>
                          updateWhatsAppDailyRule(rule.id, {
                            cohort: e.target.value as WhatsAppAudienceCohort
                          })
                        }
                        aria-label={`Cohort for ${rule.name}`}
                        className="min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-800"
                      >
                        {COHORT_OPTIONS.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>

                      <select
                        value={rule.templateId}
                        onChange={(e) =>
                          updateWhatsAppDailyRule(rule.id, { templateId: e.target.value })
                        }
                        aria-label={`Template for ${rule.name}`}
                        className="min-h-[34px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs text-slate-800 max-w-xs"
                      >
                        {whatsappTemplates.map((t) => (
                          <option key={t.id} value={t.id}>
                            [{t.category}] {t.displayName}
                          </option>
                        ))}
                      </select>

                      {rule.lastRunDate && (
                        <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                          Last run {rule.lastRunDate} ({rule.lastSentCount || 0} sent)
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateWhatsAppDailyRule(rule.id, { enabled: !rule.enabled })
                      }
                      className={`min-h-[36px] px-3 py-1.5 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        rule.enabled
                          ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {rule.enabled ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Enable</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRunRuleNow(rule.id, rule.name)}
                      disabled={isRunning}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {isRunning ? 'Running...' : `Run Now (${matchedCount} on ${ruleTargetDate})`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: CRM DELIVERY LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search guest, phone, booking #, wamid..."
                  className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] pl-8 pr-3 py-1.5 text-xs text-slate-800"
                />
              </div>

              <select
                value={logStatusFilter}
                onChange={(e) => setLogStatusFilter(e.target.value as any)}
                className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="ALL">All Delivery Statuses</option>
                <option value="Sent">Sent</option>
                <option value="Delivered">Delivered</option>
                <option value="Read">Read</option>
                <option value="Failed">Failed</option>
              </select>

              <select
                value={logCategoryFilter}
                onChange={(e) => setLogCategoryFilter(e.target.value as any)}
                className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 text-xs text-slate-800"
              >
                <option value="ALL">All Categories</option>
                <option value="MARKETING">Marketing</option>
                <option value="UTILITY">Utility</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportLogsCsv}
              className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export Logs CSV</span>
            </button>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <AlertCircle className="w-7 h-7 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">
                No WhatsApp dispatch logs match your filter
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                    <th className="py-2.5 px-4">Dispatched</th>
                    <th className="py-2.5 px-3">Guest &amp; Phone</th>
                    <th className="py-2.5 px-3">Booking</th>
                    <th className="py-2.5 px-3">Template</th>
                    <th className="py-2.5 px-3">Status &amp; Mode</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredLogs.map((log) => {
                    const isOpen = expandedLogId === log.id;
                    return (
                      <React.Fragment key={log.id}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 tabular-nums whitespace-nowrap">
                            <div>{log.dispatchedAt}</div>
                            <div className="text-[11px] text-slate-400">{log.dispatchedBy}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">{log.guestName}</div>
                            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {log.phone}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="font-mono font-semibold text-[#00388f]">
                              {log.reservationId === 'DIRECT'
                                ? 'Direct Number'
                                : `#${log.reservationId}`}
                            </div>
                            <div className="text-[11px] text-slate-500 max-w-[200px] truncate">
                              {log.productTitle}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-slate-900">
                              {log.templateDisplayName}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {log.category} · <span className="font-mono">{log.templateName}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div
                              className={`font-semibold ${
                                log.status === 'Read' || log.status === 'Delivered'
                                  ? 'text-emerald-700'
                                  : log.status === 'Failed'
                                  ? 'text-rose-700'
                                  : 'text-[#00388f]'
                              }`}
                            >
                              {log.status}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500">
                              {log.mode === 'live_api'
                                ? 'Meta Live API'
                                : log.mode === 'qr_linked'
                                ? 'QR Linked Device'
                                : 'CRM Sandbox'}
                              {log.whatsappAccountLabel ? ` · ${log.whatsappAccountLabel}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                            {log.mode === 'crm_sandbox' && log.status === 'Sent' && (
                              <button
                                type="button"
                                onClick={() => updateWhatsAppLogStatus(log.id, 'Delivered')}
                                className="px-2 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                              >
                                Mark Delivered
                              </button>
                            )}
                            {log.mode === 'crm_sandbox' && log.status === 'Delivered' && (
                              <button
                                type="button"
                                onClick={() => updateWhatsAppLogStatus(log.id, 'Read')}
                                className="px-2 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-emerald-700 cursor-pointer"
                              >
                                Mark Read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setExpandedLogId(isOpen ? null : log.id)}
                              className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-[#00388f] cursor-pointer"
                            >
                              {isOpen ? 'Hide' : 'Inspect'}
                            </button>
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="bg-slate-50/80">
                            <td colSpan={6} className="px-4 py-3 space-y-1.5">
                              <div className="text-[11px] font-mono text-slate-500">
                                Meta WAMID: {log.wamid}
                                {log.errorMessage ? ` · Error: ${log.errorMessage}` : ''}
                              </div>
                              <div className="bg-white border border-slate-200 rounded-[8px] p-3 text-xs text-slate-800 whitespace-pre-wrap">
                                {log.renderedMessage}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT TEMPLATE MODAL */}
      {isTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingTemplateId
                    ? 'Edit WhatsApp Business Template'
                    : 'Create WhatsApp Business Template'}
                </h3>
                <p className="text-xs text-slate-500">
                  Submit structured MARKETING or UTILITY templates bound to Reservations Manifest variables
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTemplateModalOpen(false)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close template modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveTemplate}
              className="flex-1 overflow-y-auto p-5 grid grid-cols-1 lg:grid-cols-12 gap-5"
            >
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Template Title</span>
                    <input
                      type="text"
                      required
                      value={templateForm.displayName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTemplateForm((prev) => ({
                          ...prev,
                          displayName: val,
                          name: prev.nameManuallyEdited
                            ? prev.name
                            : slugifyWhatsAppTemplateName(val)
                        }));
                      }}
                      placeholder="e.g. Sunset Dinner Boarding Reminder"
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Meta Template ID (snake_case)</span>
                    <input
                      type="text"
                      required
                      disabled={Boolean(editingTemplateId)}
                      value={templateForm.name}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({
                          ...prev,
                          nameManuallyEdited: true,
                          name: slugifyWhatsAppTemplateName(e.target.value)
                        }))
                      }
                      placeholder="sunset_dinner_reminder"
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f] disabled:bg-slate-100"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Category</span>
                    <select
                      value={templateForm.category}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({
                          ...prev,
                          category: e.target.value as WhatsAppTemplateCategory
                        }))
                      }
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 text-slate-900"
                    >
                      <option value="MARKETING">MARKETING (Promos &amp; Upsells)</option>
                      <option value="UTILITY">UTILITY (Boarding &amp; Pickups)</option>
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Language</span>
                    <select
                      value={templateForm.language}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({ ...prev, language: e.target.value }))
                      }
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 font-mono text-slate-900"
                    >
                      <option value="en_US">en_US</option>
                      <option value="en">en</option>
                      <option value="ar">ar</option>
                      <option value="hi">hi</option>
                      <option value="ru">ru</option>
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-semibold text-slate-700">Recommended Cohort</span>
                    <select
                      value={templateForm.recommendedCohort}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({
                          ...prev,
                          recommendedCohort: e.target.value as WhatsAppAudienceCohort
                        }))
                      }
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 text-slate-900"
                    >
                      {COHORT_OPTIONS.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700">Header Format &amp; Content</span>
                    <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 border border-slate-200 rounded-[6px]">
                      {(['NONE', 'TEXT', 'IMAGE', 'DOCUMENT', 'VIDEO'] as const).map((hType) => (
                        <button
                          key={hType}
                          type="button"
                          onClick={() =>
                            setTemplateForm((prev) => ({ ...prev, headerType: hType }))
                          }
                          className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer ${
                            templateForm.headerType === hType
                              ? 'bg-[#00388f] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {hType === 'NONE'
                            ? 'None'
                            : hType === 'TEXT'
                            ? 'Text'
                            : hType === 'IMAGE'
                            ? 'Image'
                            : hType === 'DOCUMENT'
                            ? 'PDF Doc'
                            : 'Video'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {templateForm.headerType === 'TEXT' && (
                    <input
                      type="text"
                      value={templateForm.headerText}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({ ...prev, headerText: e.target.value }))
                      }
                      placeholder="e.g. Boarding Reminder · {{1}}"
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-900"
                    />
                  )}

                  {(templateForm.headerType === 'IMAGE' ||
                    templateForm.headerType === 'DOCUMENT' ||
                    templateForm.headerType === 'VIDEO') && (
                    <input
                      type="url"
                      value={templateForm.headerMediaUrl}
                      onChange={(e) =>
                        setTemplateForm((prev) => ({ ...prev, headerMediaUrl: e.target.value }))
                      }
                      placeholder={`https://... (${templateForm.headerType.toLowerCase()} URL)`}
                      className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-mono text-slate-900"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      Message Body (Click variable chips to insert placeholders)
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {extractPlaceholderIndices(templateForm.bodyText).length} placeholder(s)
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {WHATSAPP_VARIABLE_META.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => handleInsertVariableToken(v.key)}
                        className="px-2 py-1 rounded-[6px] border border-slate-200 bg-slate-50 hover:bg-[#e8f0fe] hover:border-[#00388f]/30 text-[11px] font-medium text-slate-700 hover:text-[#00388f] cursor-pointer"
                      >
                        + {v.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    rows={4}
                    required
                    value={templateForm.bodyText}
                    onChange={(e) =>
                      setTemplateForm((prev) => ({ ...prev, bodyText: e.target.value }))
                    }
                    className="w-full bg-white border border-slate-300 rounded-[8px] p-3 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-[#00388f]"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Footer Text (Optional)</span>
                    <div className="flex items-center gap-1.5">
                      {FOOTER_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setTemplateForm((prev) => ({ ...prev, footerText: preset.text }))
                          }
                          className="text-[11px] font-medium text-[#00388f] hover:underline cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={templateForm.footerText}
                    onChange={(e) =>
                      setTemplateForm((prev) => ({ ...prev, footerText: e.target.value }))
                    }
                    placeholder="e.g. Reply STOP to opt out"
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">Quick Reply / CTA Buttons (max 3)</span>
                    {templateForm.buttons.length < 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setTemplateForm((prev) => ({
                            ...prev,
                            buttons: [...prev.buttons, { type: 'QUICK_REPLY', text: '' }]
                          }))
                        }
                        className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
                      >
                        + Add Button
                      </button>
                    )}
                  </div>

                  {templateForm.buttons.map((btn, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <select
                        value={btn.type}
                        onChange={(e) =>
                          setTemplateForm((prev) => ({
                            ...prev,
                            buttons: prev.buttons.map((b, i) =>
                              i === idx
                                ? {
                                    ...b,
                                    type: e.target.value as WhatsAppTemplateButton['type']
                                  }
                                : b
                            )
                          }))
                        }
                        className="min-h-[36px] bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-xs"
                      >
                        <option value="QUICK_REPLY">Quick Reply</option>
                        <option value="URL">Website URL</option>
                        <option value="PHONE_NUMBER">Call Phone</option>
                      </select>
                      <input
                        type="text"
                        value={btn.text}
                        onChange={(e) =>
                          setTemplateForm((prev) => ({
                            ...prev,
                            buttons: prev.buttons.map((b, i) =>
                              i === idx ? { ...b, text: e.target.value } : b
                            )
                          }))
                        }
                        placeholder="Button label (max 25 chars)"
                        maxLength={25}
                        className="flex-1 min-w-[120px] min-h-[36px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs"
                      />
                      {btn.type === 'URL' && (
                        <input
                          type="url"
                          value={btn.url || ''}
                          onChange={(e) =>
                            setTemplateForm((prev) => ({
                              ...prev,
                              buttons: prev.buttons.map((b, i) =>
                                i === idx ? { ...b, url: e.target.value } : b
                              )
                            }))
                          }
                          placeholder="https://celesteholidays.com/..."
                          className="flex-1 min-w-[140px] min-h-[36px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs font-mono"
                        />
                      )}
                      {btn.type === 'PHONE_NUMBER' && (
                        <input
                          type="tel"
                          value={btn.phoneNumber || ''}
                          onChange={(e) =>
                            setTemplateForm((prev) => ({
                              ...prev,
                              buttons: prev.buttons.map((b, i) =>
                                i === idx ? { ...b, phoneNumber: e.target.value } : b
                              )
                            }))
                          }
                          placeholder="+971559323853"
                          className="flex-1 min-w-[140px] min-h-[36px] bg-white border border-slate-300 rounded-[6px] px-2.5 py-1 text-xs font-mono"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setTemplateForm((prev) => ({
                            ...prev,
                            buttons: prev.buttons.filter((_, i) => i !== idx)
                          }))
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Remove button"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Live Variable Mapping + Real Manifest Preview */}
              <div className="lg:col-span-5 space-y-4">
                <div className="space-y-1.5 text-xs">
                  <label className="font-semibold text-slate-700 block">
                    Test Preview Against Manifest Booking
                  </label>
                  <select
                    value={modalPreviewReservation?.id || ''}
                    onChange={(e) => setSamplePreviewBookingId(e.target.value)}
                    className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    {reservations.slice(0, 15).map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.customer.name} · #{r.id} ({r.date})
                      </option>
                    ))}
                  </select>
                </div>

                {renderWhatsAppBubblePreview(
                  modalResolvedPreview,
                  modalPreviewReservation?.customer.name || 'Sample Guest',
                  modalPreviewReservation?.customer.phone || '+971 50 000 0000'
                )}

                {templateForm.variableOrder.length > 0 && (
                  <div className="border border-slate-200 rounded-[8px] p-3 space-y-2">
                    <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                      Placeholder Mapping
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {templateForm.variableOrder.map((varKey, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#00388f] w-10">
                            {`{{${idx + 1}}}`}
                          </span>
                          <select
                            value={varKey}
                            onChange={(e) => {
                              const nextVal = e.target.value as WhatsAppVariableKey;
                              setTemplateForm((prev) => ({
                                ...prev,
                                variableOrder: prev.variableOrder.map((v, i) =>
                                  i === idx ? nextVal : v
                                )
                              }));
                            }}
                            className="flex-1 bg-white border border-slate-300 rounded-[6px] px-2 py-1 text-xs"
                          >
                            {WHATSAPP_VARIABLE_META.map((m) => (
                              <option key={m.key} value={m.key}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsTemplateModalOpen(false)}
                    className="px-4 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingTemplate}
                    className="px-5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {isSavingTemplate
                        ? 'Submitting to Meta API...'
                        : editingTemplateId
                        ? 'Save Template Changes'
                        : 'Register WhatsApp Template'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MULTI-ACCOUNT WHATSAPP & WHATSAPP BUSINESS QR MANAGER MODAL */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Link Multiple WhatsApp &amp; WhatsApp Business Accounts
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pair multiple Business or personal WhatsApp phones concurrently for multi-channel dispatch and inbox tracking
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close QR connection modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12">
              {/* Left Account Selector Column */}
              <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    WhatsApp Lines ({whatsappAccounts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingQrAccount((v) => !v)}
                    className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddingQrAccount ? 'Cancel' : 'Link Another'}</span>
                  </button>
                </div>

                {isAddingQrAccount && (
                  <form
                    onSubmit={handleQuickAddQrAccount}
                    className="bg-white border border-slate-200 rounded-[10px] p-3 space-y-2 text-xs"
                  >
                    <input
                      type="text"
                      required
                      value={quickQrAccountForm.label}
                      onChange={(e) =>
                        setQuickQrAccountForm({ ...quickQrAccountForm, label: e.target.value })
                      }
                      placeholder="Account label (e.g. Abu Dhabi Sales Desk)"
                      className="w-full min-h-[34px] border border-slate-300 rounded-[6px] px-2.5 py-1 text-slate-900"
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={quickQrAccountForm.accountType}
                        onChange={(e) =>
                          setQuickQrAccountForm({
                            ...quickQrAccountForm,
                            accountType: e.target.value as WhatsAppAccountType
                          })
                        }
                        className="min-h-[34px] border border-slate-300 rounded-[6px] px-2 py-1 text-slate-900"
                      >
                        <option value="whatsapp_business">WhatsApp Business</option>
                        <option value="whatsapp_personal">Standard WhatsApp</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={quickQrAccountForm.phoneNumber}
                        onChange={(e) =>
                          setQuickQrAccountForm({
                            ...quickQrAccountForm,
                            phoneNumber: e.target.value
                          })
                        }
                        placeholder="+971 50 ..."
                        className="min-h-[34px] border border-slate-300 rounded-[6px] px-2 py-1 font-mono text-slate-900"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full min-h-[34px] rounded-[6px] bg-[#00388f] text-white font-semibold cursor-pointer"
                    >
                      Add &amp; Generate QR Code
                    </button>
                  </form>
                )}

                <div className="space-y-1.5">
                  {whatsappAccounts.map((acc) => {
                    const selected = qrSelectedAccount?.id === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleSelectQrModalAccount(acc.id)}
                        className={`w-full text-left p-3 rounded-[10px] border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-white border-[#00388f] ring-1 ring-[#00388f]/20'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">
                              {acc.label}
                              {acc.isDefault ? ' (Default)' : ''}
                            </div>
                            <div className="text-[11px] font-mono text-slate-600 tabular-nums mt-0.5">
                              {acc.phoneNumber}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {acc.accountType === 'whatsapp_business'
                                ? 'WhatsApp Business'
                                : 'Standard WhatsApp'}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-semibold shrink-0 ${
                              acc.status === 'connected'
                                ? 'text-emerald-700'
                                : acc.status === 'qr_ready' || acc.status === 'connecting'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {acc.status === 'connected'
                              ? 'Live'
                              : acc.status === 'qr_ready'
                              ? 'Scan QR'
                              : acc.status === 'connecting'
                              ? 'Syncing'
                              : 'Offline'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Active Account Pairing Panel */}
              <div className="md:col-span-7 p-5 sm:p-6">
                {!qrSelectedAccount ? (
                  <div className="text-xs text-slate-500">Select or add a WhatsApp account to link.</div>
                ) : qrSelectedAccount.status === 'connected' ? (
                  <div className="space-y-4">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-[10px] p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-[8px] bg-white border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                          <Smartphone className="w-5 h-5" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-semibold text-emerald-800">
                            {qrSelectedAccount.accountType === 'whatsapp_business'
                              ? 'WhatsApp Business Live'
                              : 'WhatsApp Device Live'}
                          </div>
                          <div className="text-sm font-bold text-slate-900">
                            {qrSelectedAccount.displayName}
                          </div>
                          <div className="text-xs font-mono text-slate-700 tabular-nums">
                            {qrSelectedAccount.phoneNumber}
                          </div>
                          {qrSelectedAccount.connectedAt && (
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              Paired {qrSelectedAccount.connectedAt.slice(0, 16).replace('T', ' ')}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {!qrSelectedAccount.isDefault && (
                          <button
                            type="button"
                            onClick={() => {
                              setDefaultWhatsAppAccount(qrSelectedAccount.id);
                              notifySuccess(`Set "${qrSelectedAccount.label}" as default dispatch line.`);
                            }}
                            className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-[#00388f] cursor-pointer"
                          >
                            Set as Default Line
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDisconnectQrDevice}
                          disabled={isQrActionBusy}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-white hover:bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          <span>{isQrActionBusy ? 'Disconnecting...' : 'Disconnect Device'}</span>
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      Inbound guest replies sent to <strong>{qrSelectedAccount.phoneNumber}</strong> automatically ingest into Omnichannel Conversations tagged under <strong>{qrSelectedAccount.label}</strong>, and operators can select this account as the sending line for campaigns or 1-to-1 chats.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">
                          {qrSelectedAccount.label}
                        </div>
                        <div className="text-xs text-slate-500">
                          {qrSelectedAccount.accountType === 'whatsapp_business'
                            ? 'WhatsApp Business'
                            : 'Standard WhatsApp'}{' '}
                          · {qrSelectedAccount.phoneNumber}
                        </div>
                      </div>
                      {!qrSelectedAccount.isDefault && (
                        <button
                          type="button"
                          onClick={() => {
                            setDefaultWhatsAppAccount(qrSelectedAccount.id);
                            notifySuccess(`Set "${qrSelectedAccount.label}" as default line.`);
                          }}
                          className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Set Default
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <div className="flex flex-col items-center shrink-0">
                        <div className="w-52 h-52 bg-white border border-slate-200 rounded-[12px] p-2.5 flex items-center justify-center">
                          {qrSelectedAccount.qrDataUrl ? (
                            <img
                              src={qrSelectedAccount.qrDataUrl}
                              alt={`QR code for ${qrSelectedAccount.label}`}
                              className="w-full h-full object-contain"
                            />
                          ) : qrSelectedAccount.status === 'connecting' || isQrActionBusy ? (
                            <div className="text-center space-y-2 px-3">
                              <RefreshCw className="w-6 h-6 text-[#00388f] animate-spin mx-auto" />
                              <div className="text-xs font-semibold text-slate-800">
                                Generating QR Code...
                              </div>
                            </div>
                          ) : (
                            <div className="text-center space-y-1.5 px-3">
                              <AlertCircle className="w-6 h-6 text-amber-600 mx-auto" />
                              <div className="text-xs font-semibold text-slate-900">
                                QR Not Active
                              </div>
                              <div className="text-[11px] text-slate-500">
                                {qrSelectedAccount.lastQrError ||
                                  'Click Generate QR Code to pair this number.'}
                              </div>
                            </div>
                          )}
                        </div>
                        {qrSelectedAccount.qrGeneratedAt &&
                          qrSelectedAccount.status === 'qr_ready' && (
                            <div className="text-[11px] font-mono text-slate-500 mt-1.5 tabular-nums">
                              Waiting for scan · Auto-refreshes
                            </div>
                          )}
                      </div>

                      <div className="space-y-3 text-xs text-slate-700">
                        <ol className="space-y-1.5 list-decimal list-inside leading-relaxed">
                          <li>
                            Open{' '}
                            <strong>
                              {qrSelectedAccount.accountType === 'whatsapp_business'
                                ? 'WhatsApp Business'
                                : 'WhatsApp'}
                            </strong>{' '}
                            on the phone for {qrSelectedAccount.phoneNumber}.
                          </li>
                          <li>
                            Go to <strong>Settings</strong> / <strong>More options</strong> →{' '}
                            <strong>Linked Devices</strong>.
                          </li>
                          <li>
                            Tap <strong>Link a Device</strong> and scan this QR code.
                          </li>
                        </ol>

                        {qrSelectedAccount.lastQrError && (
                          <div className="bg-amber-50 border border-amber-200 rounded-[8px] p-2.5 text-xs text-amber-900">
                            {qrSelectedAccount.lastQrError}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleRefreshQrCode(true)}
                            disabled={isQrActionBusy}
                            className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${isQrActionBusy ? 'animate-spin' : ''}`}
                            />
                            <span>
                              {qrSelectedAccount.qrDataUrl ? 'Refresh QR Code' : 'Generate QR Code'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={handleRefreshConnection}
                            className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                          >
                            Verify Status
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
              <span>
                Each account stores isolated multi-device auth state under server session storage.
              </span>
              <button
                type="button"
                onClick={() => setIsQrModalOpen(false)}
                className="px-3 py-1.5 rounded-[6px] bg-white hover:bg-slate-100 border border-slate-200 font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HEADER, FOOTER & CRM UI DEFAULTS MODAL */}
      {isUiDefaultsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  CRM Header, Footer &amp; UI Preferences
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure default brand signatures and workspace display preferences
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUiDefaultsModalOpen(false)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close UI preferences modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Default Brand Header Text</span>
                <input
                  type="text"
                  value={crmUiSettings.defaultHeaderText}
                  onChange={(e) => updateCrmUiSettings({ defaultHeaderText: e.target.value })}
                  placeholder="Celeste Holidays · {{1}}"
                  className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-semibold text-slate-700">Default Brand Footer Signature</span>
                <input
                  type="text"
                  value={crmUiSettings.defaultFooterText}
                  onChange={(e) => updateCrmUiSettings({ defaultFooterText: e.target.value })}
                  placeholder="Celeste Holidays LLC · Dubai Harbour Marina"
                  className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900"
                />
              </label>

              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={crmUiSettings.appendOptOutByDefault}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    updateCrmUiSettings({ appendOptOutByDefault: checked });
                    setDispatchUiOptions((prev) => ({ ...prev, appendOptOutNotice: checked }));
                  }}
                  className="rounded border-slate-300 text-[#00388f]"
                />
                <span>Append &ldquo;Reply STOP to opt out&rdquo; footer by default</span>
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">CRM Table &amp; Card Density</span>
                  <select
                    value={crmUiSettings.density}
                    onChange={(e) =>
                      updateCrmUiSettings({
                        density: e.target.value as WhatsAppCrmUiSettings['density']
                      })
                    }
                    className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs text-slate-900"
                  >
                    <option value="comfortable">Comfortable</option>
                    <option value="compact">Compact</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-semibold text-slate-700">WhatsApp Preview Theme</span>
                  <select
                    value={crmUiSettings.previewTheme}
                    onChange={(e) =>
                      updateCrmUiSettings({
                        previewTheme: e.target.value as WhatsAppCrmUiSettings['previewTheme']
                      })
                    }
                    className="w-full min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs text-slate-900"
                  >
                    <option value="whatsapp_light">WhatsApp Light</option>
                    <option value="whatsapp_dark">WhatsApp Dark</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  updateCrmUiSettings(DEFAULT_CRM_UI_SETTINGS);
                  resetDispatchUiOptions();
                  notifyInfo('Restored default CRM Header, Footer & UI settings.');
                }}
                className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setIsUiDefaultsModalOpen(false)}
                className="px-4 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. CRM WORKSPACE FOOTER */}
      <footer className="bg-white border border-slate-200 rounded-[12px] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <span className="font-bold text-slate-900">Celeste Holidays WhatsApp CRM</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="truncate max-w-sm">
            Default Footer: {crmUiSettings.defaultFooterText}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {connectedWaAccounts.length > 0
              ? `${connectedWaAccounts.length}/${whatsappAccounts.length} WA Accounts Linked`
              : whatsappStatus.mode === 'live_api'
              ? 'Meta Cloud API'
              : `${whatsappAccounts.length} WA Lines (Sandbox)`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0 font-semibold">
          <button
            type="button"
            onClick={() => setIsUiDefaultsModalOpen(true)}
            className="text-[#00388f] hover:underline cursor-pointer"
          >
            Header &amp; Footer Defaults
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className="text-slate-700 hover:text-[#00388f] cursor-pointer"
          >
            Manage Templates
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={handleExportLogsCsv}
            className="text-slate-700 hover:text-[#00388f] cursor-pointer"
          >
            Export Logs CSV
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={() => {
              updateCrmUiSettings(DEFAULT_CRM_UI_SETTINGS);
              resetDispatchUiOptions();
              notifyInfo('Reset CRM UI preferences.');
            }}
            className="text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Reset UI
          </button>
        </div>
      </footer>
    </div>
  );
};
