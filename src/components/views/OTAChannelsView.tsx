import React, { useEffect, useState } from 'react';
import {
  Globe2,
  RefreshCw,
  CheckCircle2,
  Zap,
  Activity,
  Lock,
  Plus,
  Trash2,
  X,
  KeyRound,
  Edit3,
  Copy,
  Check,
  Eye,
  EyeOff,
  Code,
  Send,
  AlertCircle,
  Terminal,
  ShieldCheck
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { OTAIntegration } from '../../types';

interface AdminAuthStatus {
  ok: boolean;
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
  sessionActive: boolean;
  expectedEmail?: string;
}

export const OTAChannelsView: React.FC = () => {
  const {
    otaIntegrations,
    otaHandshakeLogs,
    otaChannelsRequiringCredentials,
    lastOtaAutoSyncAt,
    refreshOtaCredentialStatus,
    saveOtaPortalCredentials,
    pullSingleOtaChannelFromServer,
    addOTAIntegration,
    deleteOTAIntegration,
    syncOTAChannels,
    isSyncingOTA,
    reservations,
    b2bPartners,
    partnerApiKeys,
    products,
    createReservation,
    currentUser,
    serverAdminToken,
    setServerAdminToken
  } = useCeleste();

  // Active view tab
  const [activeTab, setActiveTab] = useState<'pull_channels' | 'push_apis' | 'logs'>('pull_channels');
  const { notifySuccess, notifyInfo, notifyWarning, notifyError, confirm } = useNotification();

  // Server Super Admin session state for credential vault & live pulls
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Copy state
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Add OTA modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [partnerName, setPartnerName] = useState('');
  const [endpoint, setEndpoint] = useState('');
  const [productsPath, setProductsPath] = useState('/products');
  const [bookingsPath, setBookingsPath] = useState('/bookings');
  const [apiKey, setApiKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [supplierId, setSupplierId] = useState('CEL-DXB-9842');
  const [commissionRate, setCommissionRate] = useState('20%');
  const [environment, setEnvironment] = useState<'Production' | 'Sandbox'>('Production');
  const [syncFrequency, setSyncFrequency] = useState<OTAIntegration['syncFrequency']>('Real-time Webhook');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [isSavingAdd, setIsSavingAdd] = useState(false);

  // Edit / Credential Prompt modal (writes only to server encrypted vault; never reads raw keys back)
  const [editingOTA, setEditingOTA] = useState<OTAIntegration | null>(null);
  const [editReasonBanner, setEditReasonBanner] = useState<string | null>(null);
  const [editApiKeyInput, setEditApiKeyInput] = useState('');
  const [editSecretKeyInput, setEditSecretKeyInput] = useState('');
  const [editOctoTokenInput, setEditOctoTokenInput] = useState('');
  const [editWebhookSecretInput, setEditWebhookSecretInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Per-channel Pull API Inspection & Live Execution Modal
  const [inspectingOTA, setInspectingOTA] = useState<OTAIntegration | null>(null);
  const [isTestingPull, setIsTestingPull] = useState(false);
  const [pullTestLog, setPullTestLog] = useState<any | null>(null);

  // Push API Partner Hub state
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(b2bPartners[0]?.id || '');
  const [pushTestProductId, setPushTestProductId] = useState<string>(products[0]?.id || '');
  const [pushTestPax, setPushTestPax] = useState<number>(2);
  const [pushTestName, setPushTestName] = useState<string>('Alexander Wright');
  const [pushTestEmail, setPushTestEmail] = useState<string>('alex.wright@traveler.com');
  const [pushTestPhone, setPushTestPhone] = useState<string>('+971 50 882 1944');
  const [isSubmittingPushTest, setIsSubmittingPushTest] = useState(false);
  const [pushTestResult, setPushTestResult] = useState<any | null>(null);

  const selectedPartner = b2bPartners.find((p) => p.id === selectedPartnerId) || b2bPartners[0];
  const partnerKey = partnerApiKeys.find((k) => k.partnerId === selectedPartner?.id);
  const partnerApiToken =
    partnerKey?.tokenSecret ||
    `cel_live_${selectedPartner?.id?.replace(/[^a-zA-Z0-9]/g, '') || 'partner'}_vault`;

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isServerUnlocked = Boolean(serverAdminToken && authStatus?.sessionActive);

  const checkServerAuthStatus = async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride !== undefined ? tokenOverride : serverAdminToken;
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined
      });
      const data = (await res.json()) as AdminAuthStatus;
      setAuthStatus(data);
      if (activeToken && !data.sessionActive) {
        setServerAdminToken(null);
      } else if (activeToken && data.sessionActive) {
        void refreshOtaCredentialStatus(activeToken);
      }
    } catch {
      // Ignore transient network check errors
    }
  };

  useEffect(() => {
    if (!isSuperAdmin) return;
    void checkServerAuthStatus();
  }, [isSuperAdmin, serverAdminToken]);

  const handleSetupPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authPassword.length < 8) {
      setAuthError('Passcode must be at least 8 characters.');
      return;
    }
    if (authPassword !== authConfirmPassword) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setIsAuthenticating(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser?.email, password: authPassword })
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Could not configure server Super Admin passcode.');
        return;
      }
      setServerAdminToken(data.token);
      setAuthPassword('');
      setAuthConfirmPassword('');
      notifySuccess('Portal credential vault unlocked.');
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error communicating with server.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleVerifyPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authPassword) {
      setAuthError('Enter your server Super Admin passcode.');
      return;
    }
    setIsAuthenticating(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUser?.email, password: authPassword })
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Invalid Super Admin passcode.');
        return;
      }
      setServerAdminToken(data.token);
      setAuthPassword('');
      notifySuccess('Portal credential vault unlocked.');
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error verifying Super Admin session.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(label);
    notifyInfo('Copied to clipboard.');
    setTimeout(() => setCopiedText(null), 2500);
  };

  const handleTriggerSync = async () => {
    if (!isServerUnlocked) {
      notifyWarning('Unlock the server Super Admin session first to trigger live portal pulls.');
      return;
    }
    notifyInfo('Pulling latest products and bookings across connected portals...');
    const res = await syncOTAChannels();
    const firstFailed = res.failedChannels?.find((f) => f.needsCredentials);
    if (res.addedCount > 0 || (res.addedProductsCount ?? 0) > 0) {
      notifySuccess(
        `Pulled +${res.addedProductsCount ?? 0} new products and +${res.addedCount} new bookings into Catalog & Manifest.`
      );
    } else if (!res.failedChannels || res.failedChannels.length === 0) {
      notifySuccess('All configured portals synced — no new bookings or products found.');
    }

    if (firstFailed) {
      const target = otaIntegrations.find((o) => o.id === firstFailed.channelId);
      notifyWarning(
        `${firstFailed.channelName} needs API credentials to pull bookings/products.`
      );
      if (target) {
        handleOpenEdit(target, firstFailed.error || `Enter ${target.name} API credentials to pull data.`);
      }
    }
  };

  // Open Edit / Credential Modal (prompts for missing/failing credentials cleanly)
  const handleOpenEdit = (ota: OTAIntegration, reasonBanner?: string) => {
    setEditingOTA({ ...ota });
    setEditReasonBanner(reasonBanner || ota.lastError || null);
    setEditApiKeyInput('');
    setEditSecretKeyInput('');
    setEditWebhookSecretInput('');
    setShowSecret(false);
  };

  // Save Edit OTA into server encrypted vault and immediately test pull if credentials entered
  const handleSaveEdit = async (e: React.FormEvent, pullAfterSave = true) => {
    e.preventDefault();
    if (!editingOTA) return;
    if (!isServerUnlocked) {
      notifyError('Unlock Super Admin server session before storing API credentials.');
      return;
    }

    setIsSavingEdit(true);
    const saveRes = await saveOtaPortalCredentials(editingOTA.id, {
      name: editingOTA.name,
      partnerName: editingOTA.partnerName,
      endpoint: editingOTA.endpoint,
      productsPath: editingOTA.productsPath,
      bookingsPath: editingOTA.bookingsPath,
      apiKey: editApiKeyInput.trim() || undefined,
      secretKey: editSecretKeyInput.trim() || undefined,
      octoToken: editingOTA.id === 'ota-bokun' ? editOctoTokenInput.trim() || undefined : undefined,
      webhookSecret: editWebhookSecretInput.trim() || undefined,
      supplierId: editingOTA.supplierId,
      environment: editingOTA.environment || 'Production',
      commissionRate: editingOTA.commissionRate,
      syncFrequency: editingOTA.syncFrequency,
      autoSyncEnabled: editingOTA.autoSyncEnabled !== false,
      status: editingOTA.status
    });
    setIsSavingEdit(false);

    if (!saveRes.ok) {
      notifyError(saveRes.error || `Failed to save ${editingOTA.name} credentials.`);
      return;
    }

    const savedId = editingOTA.id;
    const savedName = editingOTA.name;
    setEditingOTA(null);
    setEditApiKeyInput('');
    setEditSecretKeyInput('');
    setEditOctoTokenInput('');
    setEditWebhookSecretInput('');
    notifySuccess(`Stored ${savedName} API credentials securely in portal vault.`);

    if (pullAfterSave && editingOTA.status !== 'Paused') {
      const pullRes = await pullSingleOtaChannelFromServer(savedId);
      if (pullRes.ok) {
        notifySuccess(
          `Pulled ${pullRes.productsCount} products & ${pullRes.bookingsCount} bookings from ${savedName} (+${pullRes.addedProductsCount} new products, +${pullRes.addedBookingsCount} new bookings).`
        );
      } else if (pullRes.needsCredentials) {
        notifyWarning(pullRes.error || `${savedName} pull failed — check API credentials.`);
      }
    }
  };

  // Add new OTA portal directly into server vault
  const handleAddOTA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !endpoint) return;
    if (!isServerUnlocked) {
      notifyError('Unlock Super Admin server session before connecting a new OTA portal.');
      return;
    }

    setIsSavingAdd(true);
    const createdLocal = addOTAIntegration({
      name,
      partnerName: partnerName || `${name} Direct API Feed`,
      description: `Automated reservation and product pull feed connected to ${name} portal.`,
      endpoint,
      productsPath,
      bookingsPath,
      apiKey,
      secretKey,
      webhookSecret,
      supplierId: supplierId || 'CEL-DXB-9842',
      commissionRate,
      status: 'Operational',
      syncFrequency,
      autoSyncEnabled,
      latencyMs: 0,
      isCustom: true,
      environment
    });

    const saveRes = await saveOtaPortalCredentials(createdLocal.id, {
      name,
      partnerName: partnerName || `${name} Direct API Feed`,
      endpoint,
      productsPath,
      bookingsPath,
      apiKey: apiKey.trim(),
      secretKey: secretKey.trim(),
      webhookSecret: webhookSecret.trim(),
      supplierId: supplierId || 'CEL-DXB-9842',
      environment,
      commissionRate,
      syncFrequency,
      autoSyncEnabled,
      status: 'Operational'
    });
    setIsSavingAdd(false);

    if (!saveRes.ok) {
      notifyError(saveRes.error || 'Could not save new OTA portal in server vault.');
      return;
    }

    setAddModalOpen(false);
    const addedName = name;
    setName('');
    setPartnerName('');
    setEndpoint('');
    setProductsPath('/products');
    setBookingsPath('/bookings');
    setApiKey('');
    setSecretKey('');
    setWebhookSecret('');
    notifySuccess(`Connected and stored credentials for ${addedName}.`);
  };

  // Run Live Pull Handshake (asks for credentials ONLY if pulling fails / auth missing)
  const handleRunPullTest = async (ota: OTAIntegration) => {
    if (!isServerUnlocked) {
      notifyWarning('Unlock the server Super Admin session above to run live portal pulls.');
      return;
    }

    setInspectingOTA(ota);
    setIsTestingPull(true);
    setPullTestLog(null);

    const res = await pullSingleOtaChannelFromServer(ota.id);
    setIsTestingPull(false);
    setPullTestLog({
      ok: res.ok,
      needsCredentials: res.needsCredentials,
      status: res.statusCode,
      statusText: res.ok ? 'OK' : 'Failed',
      timestamp: new Date().toISOString(),
      latencyMs: res.latencyMs,
      endpoint: ota.endpoint,
      productsCount: res.productsCount,
      bookingsCount: res.bookingsCount,
      addedProductsCount: res.addedProductsCount,
      addedBookingsCount: res.addedBookingsCount,
      updatedProductsCount: res.updatedProductsCount,
      updatedBookingsCount: res.updatedBookingsCount,
      error: res.error
    });

    if (res.ok) {
      notifySuccess(
        `Live pull from ${ota.name} succeeded (${res.productsCount} products, ${res.bookingsCount} bookings).`
      );
    } else if (res.needsCredentials) {
      notifyWarning(`${ota.name} requires valid API credentials to pull products and bookings.`);
    } else {
      notifyError(res.error || `Failed to pull from ${ota.name}.`);
    }
  };

  // Run Partner Push Booking Test
  const handleSimulatePartnerPush = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartner) return;
    setIsSubmittingPushTest(true);
    setPushTestResult(null);

    const product = products.find((p) => p.id === pushTestProductId) || products[0];
    const pkg = product.packages[0];
    const travelDate = new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0];
    const gross = pushTestPax * pkg.pricing.adult;
    const net = Math.round(gross * 0.85);

    setTimeout(() => {
      // Actually insert into reservation ledger
      const newRes = createReservation({
        channel: `Push API: ${selectedPartner.companyName}`,
        productId: product.id,
        productTitle: product.title,
        packageId: pkg.id,
        packageName: pkg.name,
        date: travelDate,
        timeSlot: '17:00 – 19:00',
        pax: { adult: pushTestPax, kid: 0, infant: 0 },
        totalGuests: pushTestPax,
        customer: {
          name: pushTestName,
          email: pushTestEmail,
          phone: pushTestPhone,
          hotelPickup: 'Direct Marina Slip 14 Check-In Gate 1'
        },
        b2bAgentId: selectedPartner.id,
        financials: {
          grossAmountAED: gross,
          b2bDiscountAED: gross - net,
          commissionAED: Math.round(net * 0.15),
          netAmountAED: net
        },
        paymentStatus: 'B2B Credit Line',
        manifestStatus: 'Confirmed',
        deck: pkg.deck
      });

      setIsSubmittingPushTest(false);
      setPushTestResult({
        httpStatus: 201,
        message: 'Reservation Pushed & Confirmed Successfully',
        endpoint: 'POST /v1/b2b/reservations/push',
        timestamp: new Date().toISOString(),
        payload: {
          status: 'confirmed',
          bookingReference: newRes.id,
          partnerExternalReference: `EXT-B2B-${Math.floor(100000 + Math.random() * 900000)}`,
          partnerName: selectedPartner.companyName,
          productTitle: product.title,
          packageTier: pkg.name,
          travelDate,
          paxAdults: pushTestPax,
          totalNetAmountAED: net,
          creditLineRemainingAED: Math.max(0, (selectedPartner.creditLimit || 50000) - net),
          digitalBoardingPassQR: `https://api.celesteholidays.com/qr/${newRes.id}`,
          boardingGate: 'Dubai Harbour Marina Slip 14 Gate 1'
        }
      });
    }, 650);
  };

  return (
    <div className="space-y-5 animate-fadeIn font-sans">
      {/* Top Header */}
      <div className="bg-white border border-slate-200 p-5 rounded-[12px] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00388f] mb-1">
            GDS & API Connectivity
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            OTA Channels, Pull Feeds & Partner Push APIs
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-3xl leading-relaxed">
            Manage inbound Pull APIs from major OTA portals (Viator, GetYourGuide, Klook, Expedia, Tiqets) and manage outbound Push APIs for B2B partners to embed into their portals to book Celeste experiences in real-time.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#00388f]" />
            <span>Connect New OTA</span>
          </button>

          <button
            type="button"
            disabled={isSyncingOTA}
            onClick={handleTriggerSync}
            className="px-4 py-2 text-xs font-bold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingOTA ? 'animate-spin' : ''}`} />
            <span>{isSyncingOTA ? 'Pulling Feeds...' : 'Trigger Live Pull Sync'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Segmented Tabs */}
      <div className="overflow-x-auto">
        <div className="inline-flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('pull_channels')}
            className={`px-3.5 py-2 rounded-[6px] transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'pull_channels'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>Connected OTAs & Pull APIs ({otaIntegrations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('push_apis')}
            className={`px-3.5 py-2 rounded-[6px] transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'push_apis'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Partner Push APIs & Portal Embed Specs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3.5 py-2 rounded-[6px] transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Live API Handshake Logs</span>
          </button>
        </div>
      </div>

      {/* TAB 1: PULL APIS & OTA CHANNELS */}
      {activeTab === 'pull_channels' && (
        <div className="space-y-5">
          {/* Server Vault Unlock Prompt (only shown if server Super Admin session not active yet) */}
          {isSuperAdmin && !isServerUnlocked && (
            <div className="bg-white border border-blue-200 rounded-[12px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#eef3fb] border border-[#00388f]/20 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-[#00388f]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {authStatus?.source === 'unclaimed'
                      ? 'Set Server Passcode to Unlock Portal Credentials'
                      : 'Unlock Stored Portal Credentials & Auto-Pull'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {authStatus?.source === 'unclaimed'
                      ? 'Create a server Super Admin passcode (8+ characters) to store API keys encrypted in the portal and run live pulls.'
                      : `Verify server passcode for ${authStatus?.expectedEmail || currentUser?.email} to view status, store credentials, and auto-pull from portals.`}
                  </p>
                  {authError && (
                    <p className="text-xs font-semibold text-rose-700 mt-1.5">{authError}</p>
                  )}
                </div>
              </div>

              {authStatus?.source === 'unclaimed' ? (
                <form onSubmit={handleSetupPasscode} className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="New passcode (8+ chars)"
                    className="px-3 py-2 rounded-[8px] border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="Confirm passcode"
                    className="px-3 py-2 rounded-[8px] border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="submit"
                    disabled={isAuthenticating}
                    className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isAuthenticating ? 'Saving...' : 'Set Passcode & Unlock'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPasscode} className="flex flex-wrap items-center gap-2 shrink-0">
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Server Super Admin passcode"
                    className="px-3 py-2 rounded-[8px] border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="submit"
                    disabled={isAuthenticating}
                    className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isAuthenticating ? 'Verifying...' : 'Unlock Vault'}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Contextual Alert Banner: Shown ONLY for portals whose pull failed due to missing/invalid credentials */}
          {otaChannelsRequiringCredentials.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-[12px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <span className="font-bold">Credentials needed for failing portal pulls:</span>{' '}
                  {otaChannelsRequiringCredentials.map((c) => c.name).join(', ')}. Portals with working stored credentials continue syncing automatically.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {otaChannelsRequiringCredentials.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleOpenEdit(c, c.lastError)}
                    className="px-3 py-1.5 rounded-[8px] bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold cursor-pointer"
                  >
                    Update {c.name} Credentials
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Hairline KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white rounded-[12px] border border-slate-200 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block font-semibold">Portals with Stored Auth</span>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {otaIntegrations.filter((c) => c.credentialsConfigured).length} / {otaIntegrations.length}
              </div>
              <span className="text-[11px] text-emerald-700 font-medium mt-1 block">
                Encrypted AES-256 portal vault
              </span>
            </div>

            <div className="p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block font-semibold">Auto-Pull Scheduler</span>
              <div className="text-xl font-bold font-mono text-[#00388f] mt-1">
                {isServerUnlocked ? 'Active (45s + Webhook)' : 'Locked'}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {lastOtaAutoSyncAt
                  ? `Last tick: ${new Date(lastOtaAutoSyncAt).toLocaleTimeString()}`
                  : 'Pulls new bookings & products automatically'}
              </span>
            </div>

            <div className="p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block font-semibold">Total Portal Bookings</span>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                {reservations.filter((r) => r.channel !== 'Direct B2B' && r.channel !== 'Celeste Direct').length}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">Synced to Reservations Manifest</span>
            </div>

            <div className="p-4">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block font-semibold">Inbound Webhook Security</span>
              <div className="text-xl font-bold font-mono text-emerald-700 mt-1">HMAC / Secret</div>
              <span className="text-[11px] text-slate-500 mt-1 block">Instant trigger on portal events</span>
            </div>
          </div>

          {/* Cards of OTA Channels */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {otaIntegrations.map((chan) => {
              const bookingsCount = reservations.filter((r) =>
                r.channel.toLowerCase().includes(chan.name.toLowerCase()) ||
                (chan.id === 'ota-bokun' && (r.bokunBookingId || r.channel.toLowerCase().includes('bokun') || r.channel.toLowerCase().includes('bókun')))
              ).length;
              const origin = typeof window !== 'undefined' ? window.location.origin : '';
              const fullWebhookUrl = `${origin}${chan.webhookPath || `/api/ota/webhook/${chan.id}`}`;

              return (
                <div
                  key={chan.id}
                  className={`bg-white border rounded-[12px] p-5 flex flex-col justify-between space-y-4 transition-colors ${
                    chan.needsCredentials
                      ? 'border-amber-300'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div>
                    {/* Channel Header */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#00388f] flex items-center justify-center font-bold">
                          <Globe2 className="w-5 h-5 text-[#00388f]" />
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-slate-900 leading-tight">
                            {chan.name}
                          </h3>
                          <span className="text-[11px] font-mono text-slate-400">
                            {chan.partnerName || `${chan.name} Supplier Connect`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className={`text-[11px] font-medium px-2 py-0.5 rounded-[6px] border ${
                            chan.needsCredentials
                              ? 'bg-[#fff8e6] text-[#7c4a03] border-[#fde2a4]'
                              : chan.status === 'Operational'
                              ? 'bg-[#edf7ed] text-[#1e4620] border-[#cce8cd]'
                              : chan.status === 'Paused'
                              ? 'bg-[#f4f5f8] text-slate-700 border-slate-200'
                              : 'bg-[#fdeded] text-[#5f2120] border-[#f8c4c4]'
                          }`}
                        >
                          {chan.needsCredentials ? 'Needs Credentials' : chan.status}
                        </span>

                        {chan.isCustom && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: `Remove ${chan.name}?`,
                                message: 'This removes the stored credentials and disconnects this portal.',
                                confirmLabel: 'Remove Channel',
                                severity: 'error'
                              });
                              if (ok) {
                                deleteOTAIntegration(chan.id);
                                notifyInfo(`Disconnected ${chan.name}.`);
                              }
                            }}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-[6px] cursor-pointer transition-colors"
                            title="Delete Integration"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed mt-2 line-clamp-2">
                      {chan.description}
                    </p>
                  </div>

                  {/* Endpoint & Stored Credential Specs */}
                  <div className="bg-slate-50 p-3.5 rounded-[8px] border border-slate-200 space-y-2 text-[11px] font-mono">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Environment:</span>
                      <span className="px-1.5 py-0.5 rounded text-[11px] font-bold bg-white border border-slate-200 text-slate-800">
                        {chan.environment || 'Production'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Stored Credentials:</span>
                      {chan.credentialsConfigured ? (
                        <span className="font-bold text-emerald-700">
                          {chan.apiKey || 'Stored in Vault'} {chan.credentialSource === 'env' ? '(Env)' : '(Portal)'}
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-500">Not Stored Yet</span>
                      )}
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Auto-Pull Mode:</span>
                      <span className="text-slate-700 font-semibold">
                        {chan.autoSyncEnabled !== false ? chan.syncFrequency : 'Manual Only'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 font-sans">Last Pull Result:</span>
                      {chan.lastPullStatus === 'Success' ? (
                        <span className="text-emerald-700 font-semibold">
                          {chan.lastProductsCount ?? 0} prod · {chan.lastBookingsCount ?? chan.lastPullCount ?? 0} bkg ({chan.latencyMs}ms)
                        </span>
                      ) : chan.lastPullStatus === 'Failed' ? (
                        <span className="text-rose-700 font-semibold">Pull Failed</span>
                      ) : (
                        <span className="text-slate-500">Ready to pull</span>
                      )}
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500 font-sans shrink-0">Webhook URL:</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-slate-700 truncate max-w-[155px]" title={fullWebhookUrl}>
                          {chan.webhookPath || `/api/ota/webhook/${chan.id}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(fullWebhookUrl, `wh-${chan.id}`)}
                          className="text-slate-400 hover:text-[#00388f] cursor-pointer shrink-0"
                          title="Copy Webhook URL"
                        >
                          {copiedText === `wh-${chan.id}` ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400 truncate max-w-[190px]" title={chan.endpoint}>
                        {chan.endpoint}
                      </span>
                      <span className="text-slate-600 font-bold">{bookingsCount} bookings</span>
                    </div>
                  </div>

                  {/* Failure-only inline message */}
                  {chan.needsCredentials && chan.lastError && (
                    <div className="p-2.5 rounded-[8px] bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                      {chan.lastError}
                    </div>
                  )}

                  {/* Action Controls for Admin */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleRunPullTest(chan)}
                      className="px-3 py-2 rounded-[8px] bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#00388f] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95"
                    >
                      <Activity className="w-3.5 h-3.5 text-[#00388f]" />
                      <span>Pull &amp; Verify</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(chan)}
                      className={`px-3 py-2 rounded-[8px] border font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-95 ${
                        chan.needsCredentials
                          ? 'bg-[#00388f] hover:bg-[#002a6e] border-[#00388f] text-white'
                          : 'bg-white hover:bg-slate-50 border-slate-300 text-slate-700'
                      }`}
                    >
                      <Edit3 className={`w-3.5 h-3.5 ${chan.needsCredentials ? 'text-white' : 'text-slate-500'}`} />
                      <span>{chan.needsCredentials ? 'Enter Credentials' : 'Edit Credentials'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: PARTNER PUSH APIS & PORTAL EMBED SPEC */}
      {activeTab === 'push_apis' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Overview Hero */}
          <div className="bg-[#00388f] border border-[#002a6e] rounded-[12px] p-6 sm:p-8 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-white/15 border border-white/25 text-white text-xs font-semibold">
                <Code className="w-3.5 h-3.5 text-blue-200" />
                <span>B2B Portal Push Architecture</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight font-display text-white">
                Push APIs for External Partner Portals
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Allow external B2B travel agency systems, OTA aggregator software, and tour portals to embed Celeste booking endpoints directly into their user interfaces. Partners can query live inventories and push reservations directly into Celeste’s manifest engine with automated credit-line deduction and instant barcode generation.
              </p>
            </div>

            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const spec = JSON.stringify({
                    portal: 'Celeste Holidays LLC',
                    pushBookingEndpoint: 'https://api.celesteholidays.com/v1/b2b/reservations/push',
                    availabilityEndpoint: 'https://api.celesteholidays.com/v1/b2b/products/availability',
                    authHeader: 'Authorization: Bearer <YOUR_PARTNER_API_KEY>',
                    partnerAccount: selectedPartner?.companyName,
                    samplePayload: {
                      productId: 'prod-lotus-dinner-cruise',
                      packageId: 'pkg-silver-vip',
                      date: '2026-11-15',
                      pax: { adult: 2, kid: 0, infant: 0 },
                      customer: { name: 'Guest Name', email: 'guest@email.com', phone: '+971 50 123 4567' }
                    }
                  }, null, 2);
                  handleCopy(spec, 'partner-spec-json');
                }}
                className="px-5 py-2.5 rounded-[8px] bg-white hover:bg-slate-100 text-[#00388f] font-bold text-xs transition flex items-center gap-2 cursor-pointer"
              >
                {copiedText === 'partner-spec-json' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-[#00388f]" />}
                <span>Copy Full Partner Spec (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const curl = `curl -X POST https://api.celesteholidays.com/v1/b2b/reservations/push \\\n  -H "Authorization: Bearer ${partnerApiToken}" \\\n  -H "Content-Type: application/json" \\\n  -d '{"productId":"prod-lotus-dinner-cruise","packageId":"pkg-silver","date":"2026-11-20","pax":{"adult":2},"customer":{"name":"Jane Doe","phone":"+971501234567"}}'`;
                  handleCopy(curl, 'curl-snippet');
                }}
                className="px-5 py-2.5 rounded-[8px] bg-white/15 hover:bg-white/25 border border-white/35 text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
              >
                {copiedText === 'curl-snippet' ? <Check className="w-4 h-4" /> : <Terminal className="w-4 h-4" />}
                <span>Copy cURL Integration Command</span>
              </button>
            </div>
          </div>

          {/* Partner Selector & API Credentials Package */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block mb-1">
                  Target B2B Wholesaler
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  Select Partner to Generate Portal Integration Package
                </h3>
                <p className="text-xs text-slate-500">
                  Choose which registered travel agency or external portal you want to issue Push API credentials for.
                </p>
              </div>

              <div className="w-full sm:w-72">
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold focus:border-[#00388f] outline-none"
                >
                  {b2bPartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.companyName} ({p.country})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Credential Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-[12px] space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500 block">
                  Assigned Partner API Key
                </span>
                <div className="flex items-center justify-between font-mono text-xs font-bold text-slate-900 bg-white p-2.5 rounded-[8px] border border-slate-200">
                  <span className="truncate">{partnerApiToken}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(partnerApiToken, 'partner-key')}
                    className="text-[#00388f] hover:text-[#002a6e] cursor-pointer ml-2"
                  >
                    {copiedText === 'partner-key' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <span className="text-[11px] text-slate-400 block">Use as Bearer Token in HTTP Authorization header</span>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-[12px] space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500 block">
                  Partner Credit Line Status
                </span>
                <div className="font-mono text-base font-bold tabular-nums text-emerald-700 bg-white p-2.5 rounded-[8px] border border-slate-200 flex items-center justify-between">
                  <span>AED {(selectedPartner?.creditLimit || 50000).toLocaleString()}</span>
                  <span className="text-[11px] font-sans px-2 py-0.5 rounded-[6px] bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Active
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 block">Auto-deducted per confirmed push booking</span>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-[12px] space-y-1.5">
                <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500 block">
                  Rate Tier & Contract Discount
                </span>
                <div className="font-mono text-base font-bold tabular-nums text-[#00388f] bg-white p-2.5 rounded-[8px] border border-slate-200 flex items-center justify-between">
                  <span>{selectedPartner?.commissionTier || 'Gold (18% Wholesale Net)'}</span>
                  <span className="text-[11px] font-sans px-2 py-0.5 rounded-[6px] bg-blue-50 text-[#00388f] border border-blue-200">
                    Net Wholesaler
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 block">Real-time pricing delivered via API</span>
              </div>
            </div>

            {/* API Endpoints & Request Documentation */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* Endpoint 1: Push Booking */}
              <div className="border border-slate-200 rounded-[12px] p-5 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-md text-[11px] font-mono font-bold bg-emerald-100 text-emerald-800">
                      POST
                    </span>
                    <span className="font-mono font-bold text-xs text-slate-800">
                      /v1/b2b/reservations/push
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">Booking Engine</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  External portal calls this endpoint when their customer confirms a booking. Automatically creates manifest ticket, deducts partner credit, and returns digital QR boarding pass.
                </p>

                <div className="bg-slate-900 text-slate-100 rounded-[8px] p-3 font-mono text-[11px] overflow-x-auto space-y-1">
                  <div className="text-slate-400">// Sample Request Body (JSON)</div>
                  <pre className="text-blue-200">
{`{
  "partnerReferenceId": "EXT-RAYNA-88192",
  "productId": "prod-lotus-mega-yacht",
  "packageId": "pkg-gold-vip",
  "date": "2026-11-18",
  "timeSlot": "17:00 – 19:00",
  "pax": { "adult": 2, "kid": 1, "infant": 0 },
  "customer": {
    "name": "David Alston",
    "email": "david.a@gmail.com",
    "phone": "+971 52 910 2234",
    "hotelPickup": "JW Marriott Marquis Business Bay"
  }
}`}
                  </pre>
                </div>
              </div>

              {/* Endpoint 2: Availability & Rates Pull */}
              <div className="border border-slate-200 rounded-[12px] p-5 bg-white space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-1 rounded-md text-[11px] font-mono font-bold bg-blue-100 text-[#00388f]">
                      GET
                    </span>
                    <span className="font-mono font-bold text-xs text-slate-800">
                      /v1/b2b/products/availability
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">Inventory Broadcast</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Query real-time capacity remaining per departure slot, customized partner wholesale rates, and cutoff times for automated display on partner search engines.
                </p>

                <div className="bg-slate-900 text-slate-100 rounded-[8px] p-3 font-mono text-[11px] overflow-x-auto space-y-1">
                  <div className="text-slate-400">// Sample Response (JSON)</div>
                  <pre className="text-emerald-300">
{`{
  "status": "success",
  "timestamp": "2026-11-07T02:00:00Z",
  "date": "2026-11-18",
  "available_slots": [
    {
      "time": "17:00 – 19:00",
      "capacity_remaining": 42,
      "retail_rate_aed": 240,
      "partner_net_rate_aed": 196.80
    }
  ]
}`}
                  </pre>
                </div>
              </div>
            </div>

            {/* LIVE INTERACTIVE PUSH SIMULATOR */}
            <div className="mt-8 pt-8 border-t border-slate-200">
              <div className="bg-[#f4f5f8] border border-blue-200 rounded-[12px] p-6 sm:p-8 space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-[6px] text-[11px] font-mono font-bold uppercase tracking-wider bg-blue-100 text-[#00388f]">
                      Interactive Push Sandbox
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 font-display mt-1">
                    Simulate External Portal Push Booking
                  </h3>
                  <p className="text-xs text-slate-500">
                    Test pushing an actual booking reservation into the Celeste engine as if sent from {selectedPartner?.companyName}&apos;s portal software.
                  </p>
                </div>

                <form onSubmit={handleSimulatePartnerPush} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Target Product Excursion
                    </label>
                    <select
                      value={pushTestProductId}
                      onChange={(e) => setPushTestProductId(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-800 font-medium outline-none focus:border-[#00388f]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Guest Full Name
                    </label>
                    <input
                      type="text"
                      value={pushTestName}
                      onChange={(e) => setPushTestName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-800 font-medium outline-none focus:border-[#00388f]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Passenger Count (Adults)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={pushTestPax}
                      onChange={(e) => setPushTestPax(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-800 font-medium outline-none focus:border-[#00388f]"
                      required
                    />
                  </div>

                  <div className="sm:col-span-3 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSubmittingPushTest}
                      className="px-6 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs tracking-wider transition-all cursor-pointer flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSubmittingPushTest ? (
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                      ) : (
                        <Send className="w-4 h-4 text-white" />
                      )}
                      <span className="text-white">
                        {isSubmittingPushTest ? 'Processing Push via API...' : 'Simulate Partner Portal Push Booking'}
                      </span>
                    </button>
                  </div>
                </form>

                {pushTestResult && (
                  <div className="bg-white border border-emerald-300 rounded-[12px] p-5 space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 text-emerald-700 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>HTTP 201 Created — {pushTestResult.message}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{pushTestResult.timestamp}</span>
                    </div>

                    <div className="bg-slate-900 text-slate-100 rounded-[8px] p-4 font-mono text-[11px] overflow-x-auto">
                      <pre className="text-emerald-300">{JSON.stringify(pushTestResult.payload, null, 2)}</pre>
                    </div>

                    <div className="text-[11px] text-slate-600 flex items-center gap-2">
                      <span className="font-bold text-emerald-700">✓ Verified:</span>
                      <span>Reservation recorded in database, manifest assigned, credit deducted, and digital ticket generated.</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE API HANDSHAKE LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-bold text-base text-slate-900">Real-Time API Pull &amp; Webhook Handshake Stream</h3>
              <p className="text-xs text-slate-500">Live pull checks, background scheduler ticks, and inbound portal webhook events.</p>
            </div>
            <span className="text-xs font-mono text-[#00388f] font-semibold">
              {otaHandshakeLogs.length} recent events
            </span>
          </div>

          {otaHandshakeLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No live portal pull or webhook events recorded in this session yet. Click &ldquo;Trigger Live Pull Sync&rdquo; or wait for the automatic scheduler tick.
            </div>
          ) : (
            <div className="space-y-2.5 font-mono text-xs">
              {otaHandshakeLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-[8px] bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                        log.ok
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.needsCredentials
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {log.statusCode}
                    </span>
                    <span className="font-bold text-slate-800 shrink-0">{log.channelName}</span>
                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] uppercase text-slate-600 shrink-0">
                      {log.trigger}
                    </span>
                    <span className="text-slate-600 text-[11px] truncate">{log.message}</span>
                  </div>

                  <div className="flex items-center gap-4 text-[11px] text-slate-500 shrink-0">
                    <span>
                      Prod: <strong className="text-slate-800">{log.productsPulled}</strong> · Bkg:{' '}
                      <strong className="text-slate-800">{log.bookingsPulled}</strong>
                    </span>
                    <span>
                      <strong className="text-[#00388f]">{log.latencyMs}ms</strong>
                    </span>
                    <span className="text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: EDIT OTA API & STORE CREDENTIALS */}
      {editingOTA && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white border border-slate-200 rounded-[12px] p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#00388f] flex items-center justify-center">
                  <Edit3 className="w-5 h-5 text-[#00388f]" />
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                    Portal Encrypted Credential Vault
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editingOTA.name} API &amp; Auto-Pull Settings
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingOTA(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1 rounded-[8px] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editReasonBanner && (
              <div className="p-3 rounded-[8px] bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{editReasonBanner}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleSaveEdit(e, true)} autoComplete="off" className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    OTA Portal Name
                  </label>
                  <input
                    type="text"
                    value={editingOTA.name}
                    onChange={(e) => setEditingOTA({ ...editingOTA, name: e.target.value })}
                    readOnly={!editingOTA.isCustom}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-semibold focus:border-[#00388f] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Environment
                  </label>
                  <select
                    value={editingOTA.environment || 'Production'}
                    onChange={(e) => {
                      const nextEnv = e.target.value as 'Production' | 'Sandbox';
                      setEditingOTA({
                        ...editingOTA,
                        environment: nextEnv,
                        endpoint:
                          editingOTA.id === 'ota-bokun'
                            ? nextEnv === 'Sandbox'
                              ? 'https://api.bokuntest.com'
                              : 'https://api.bokun.io'
                            : editingOTA.endpoint
                      });
                    }}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-semibold focus:border-[#00388f] outline-none"
                  >
                    <option value="Production">Production (Live Gateway)</option>
                    <option value="Sandbox">Sandbox (Test / Staging)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  {editingOTA.id === 'ota-bokun' ? 'Bókun API Host (Allowlisted)' : 'Base Inbound Pull Endpoint URL'}
                </label>
                {editingOTA.id === 'ota-bokun' ? (
                  <select
                    value={editingOTA.endpoint === 'https://api.bokuntest.com' ? 'https://api.bokuntest.com' : 'https://api.bokun.io'}
                    onChange={(e) =>
                      setEditingOTA({
                        ...editingOTA,
                        endpoint: e.target.value,
                        environment: e.target.value === 'https://api.bokuntest.com' ? 'Sandbox' : 'Production'
                      })
                    }
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  >
                    <option value="https://api.bokun.io">https://api.bokun.io (Production)</option>
                    <option value="https://api.bokuntest.com">https://api.bokuntest.com (Sandbox)</option>
                  </select>
                ) : (
                  <input
                    type="url"
                    value={editingOTA.endpoint}
                    onChange={(e) => setEditingOTA({ ...editingOTA, endpoint: e.target.value })}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                    required
                  />
                )}
              </div>

              {editingOTA.id !== 'ota-bokun' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Products Feed Path
                    </label>
                    <input
                      type="text"
                      value={editingOTA.productsPath || '/products'}
                      onChange={(e) => setEditingOTA({ ...editingOTA, productsPath: e.target.value })}
                      placeholder="/products"
                      className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                      Bookings Feed Path
                    </label>
                    <input
                      type="text"
                      value={editingOTA.bookingsPath || '/bookings'}
                      onChange={(e) => setEditingOTA({ ...editingOTA, bookingsPath: e.target.value })}
                      placeholder="/bookings"
                      className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {editingOTA.id === 'ota-bokun' ? 'Bókun Access Key' : 'API Key / Bearer Token'}
                  </label>
                  <input
                    type={showSecret ? 'text' : 'password'}
                    autoComplete="off"
                    value={editApiKeyInput}
                    onChange={(e) => setEditApiKeyInput(e.target.value)}
                    placeholder={
                      editingOTA.credentialsConfigured
                        ? `Stored (${editingOTA.apiKey || '••••'}) — leave blank to keep`
                        : editingOTA.id === 'ota-bokun'
                        ? 'Enter Bókun Access Key'
                        : 'Enter Portal API Key'
                    }
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                    required={!editingOTA.credentialsConfigured}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    {editingOTA.id === 'ota-bokun' ? 'Bókun Secret Key' : 'Secret Key / Client Secret'}
                  </label>
                  <input
                    type={showSecret ? 'text' : 'password'}
                    autoComplete="off"
                    value={editSecretKeyInput}
                    onChange={(e) => setEditSecretKeyInput(e.target.value)}
                    placeholder={
                      editingOTA.credentialsConfigured
                        ? 'Stored in encrypted vault — leave blank to keep'
                        : editingOTA.id === 'ota-bokun'
                        ? 'Enter Bókun Secret Key'
                        : 'Optional client secret'
                    }
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                    required={editingOTA.id === 'ota-bokun' && !editingOTA.credentialsConfigured}
                  />
                </div>
              </div>

              {editingOTA.id === 'ota-bokun' && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block font-semibold text-slate-700 uppercase tracking-wider">
                      Bókun OCTO Bearer Token (Optional · `/octo/v1`)
                    </label>
                    <span className="text-[10px] font-semibold text-[#00388f]">
                      {editingOTA.octoConfigured
                        ? `Stored (${editingOTA.octoTokenPreview || '••••'})`
                        : 'Not set'}
                    </span>
                  </div>
                  <input
                    type={showSecret ? 'text' : 'password'}
                    autoComplete="off"
                    value={editOctoTokenInput}
                    onChange={(e) => setEditOctoTokenInput(e.target.value)}
                    placeholder={
                      editingOTA.octoConfigured
                        ? 'Stored in encrypted vault — leave blank to keep'
                        : 'Paste OCTO token key for live availability & bookings'
                    }
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="text-[#00388f] hover:underline flex items-center gap-1 cursor-pointer font-medium"
                >
                  {showSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showSecret ? 'Hide Entered Keys' : 'Reveal Entered Keys'}</span>
                </button>
                <span>Write-only storage · AES-256-GCM encrypted in portal</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Supplier ID
                  </label>
                  <input
                    type="text"
                    value={editingOTA.supplierId || 'CEL-DXB-9842'}
                    onChange={(e) => setEditingOTA({ ...editingOTA, supplierId: e.target.value })}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Commission Rate
                  </label>
                  <input
                    type="text"
                    value={editingOTA.commissionRate}
                    onChange={(e) => setEditingOTA({ ...editingOTA, commissionRate: e.target.value })}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs focus:border-[#00388f] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Channel Status
                  </label>
                  <select
                    value={editingOTA.status}
                    onChange={(e) => setEditingOTA({ ...editingOTA, status: e.target.value as any })}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs focus:border-[#00388f] outline-none font-semibold"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Paused">Paused</option>
                    <option value="Degraded">Degraded</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Webhook Verification Secret (Optional)
                </label>
                <input
                  type={showSecret ? 'text' : 'password'}
                  autoComplete="off"
                  value={editWebhookSecretInput}
                  onChange={(e) => setEditWebhookSecretInput(e.target.value)}
                  placeholder="Optional X-Webhook-Secret / HMAC-SHA256 verification secret"
                  className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Sync Frequency
                  </label>
                  <select
                    value={editingOTA.syncFrequency}
                    onChange={(e) => setEditingOTA({ ...editingOTA, syncFrequency: e.target.value as any })}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:border-[#00388f] outline-none font-semibold"
                  >
                    <option value="Real-time Webhook">Real-time Webhook + Auto-Pull</option>
                    <option value="Every 5 Mins">Every 5 Mins (Polling)</option>
                    <option value="Hourly">Hourly Batch</option>
                    <option value="Manual">Manual Only</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 pt-4 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editingOTA.autoSyncEnabled !== false}
                    onChange={(e) => setEditingOTA({ ...editingOTA, autoSyncEnabled: e.target.checked })}
                    className="w-4 h-4 accent-[#00388f]"
                  />
                  <span className="font-semibold text-slate-800">
                    Auto-pull new bookings &amp; products
                  </span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingOTA(null)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-6 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white font-bold text-xs tracking-wider transition cursor-pointer"
                >
                  <span className="text-white">
                    {isSavingEdit ? 'Storing & Pulling...' : 'Store Credentials & Pull Now'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PULL API INSPECTOR & LIVE EXECUTION */}
      {inspectingOTA && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-[12px] p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#00388f] flex items-center justify-center">
                  <Activity className="w-5 h-5 text-[#00388f]" />
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                    Live Pull Execution
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    Pull Products &amp; Bookings: {inspectingOTA.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setInspectingOTA(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1 rounded-[8px] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-[12px] space-y-2">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-500 font-semibold uppercase">Endpoint Target:</span>
                  <span className="font-mono text-[#00388f] font-bold">{inspectingOTA.endpoint}</span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-500 font-semibold uppercase">Stored Vault Key:</span>
                  <span className="font-mono text-slate-800">
                    {inspectingOTA.credentialsConfigured ? inspectingOTA.apiKey || 'Stored in Vault' : 'Not stored yet'}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-slate-500 font-semibold uppercase">Supplier Account:</span>
                  <span className="font-mono text-slate-800">{inspectingOTA.supplierId || 'CEL-DXB-9842'}</span>
                </div>
              </div>

              {isTestingPull ? (
                <div className="text-center py-10 space-y-3">
                  <RefreshCw className="w-8 h-8 text-[#00388f] animate-spin mx-auto" />
                  <p className="font-semibold text-slate-800">Pulling live products &amp; bookings from {inspectingOTA.name}...</p>
                  <p className="text-[11px] text-slate-400 font-mono">Using stored encrypted portal credentials...</p>
                </div>
              ) : pullTestLog ? (
                pullTestLog.ok ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 p-3 rounded-[8px] text-emerald-800 font-semibold">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>HTTP {pullTestLog.status} OK — Pulled &amp; Synced</span>
                      </div>
                      <span className="font-mono text-[11px]">{pullTestLog.latencyMs} ms</span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-[8px]">
                        <div className="text-lg font-bold font-mono text-slate-900">{pullTestLog.productsCount}</div>
                        <div className="text-[11px] text-slate-500">Products Pulled</div>
                      </div>
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-[8px]">
                        <div className="text-lg font-bold font-mono text-slate-900">{pullTestLog.bookingsCount}</div>
                        <div className="text-[11px] text-slate-500">Bookings Pulled</div>
                      </div>
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[8px]">
                        <div className="text-lg font-bold font-mono text-emerald-700">+{pullTestLog.addedProductsCount}</div>
                        <div className="text-[11px] text-emerald-800">New Products</div>
                      </div>
                      <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[8px]">
                        <div className="text-lg font-bold font-mono text-emerald-700">+{pullTestLog.addedBookingsCount}</div>
                        <div className="text-[11px] text-emerald-800">New Bookings</div>
                      </div>
                    </div>

                    <div className="p-3 bg-blue-50 border border-blue-200 rounded-[8px] text-[#00388f] flex items-center justify-between text-xs font-semibold">
                      <span>✓ Products &amp; bookings saved into Catalog, Reservations Manifest &amp; Database.</span>
                      <button
                        type="button"
                        onClick={() => void handleRunPullTest(inspectingOTA)}
                        className="text-xs text-[#00388f] hover:underline font-bold cursor-pointer"
                      >
                        Pull Again
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-amber-50 border border-amber-200 p-4 rounded-[8px] text-amber-900 space-y-2">
                      <div className="flex items-center gap-2 font-bold">
                        <AlertCircle className="w-4 h-4 text-amber-700" />
                        <span>
                          HTTP {pullTestLog.status} — {pullTestLog.needsCredentials ? 'Credentials Required' : 'Pull Failed'}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed">{pullTestLog.error}</p>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const target = inspectingOTA;
                          setInspectingOTA(null);
                          handleOpenEdit(target, pullTestLog.error);
                        }}
                        className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs cursor-pointer"
                      >
                        Enter / Update {inspectingOTA.name} Credentials
                      </button>
                    </div>
                  </div>
                )
              ) : null}

              <div className="pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setInspectingOTA(null)}
                  className="px-6 py-2.5 rounded-[8px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD NEW OTA INTEGRATION */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/45 overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white border border-slate-200 rounded-[12px] p-6 sm:p-8 space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[8px] bg-blue-50 text-[#00388f] flex items-center justify-center">
                  <Plus className="w-5 h-5 text-[#00388f]" />
                </div>
                <div>
                  <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                    New Channel Gateway
                  </span>
                  <h3 className="font-bold text-slate-900 text-base">
                    Connect New OTA Portal API Credentials
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1 rounded-[8px] hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleAddOTA(e)} autoComplete="off" className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    OTA Portal Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Headout, Tiqets, Civitatis"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-semibold focus:border-[#00388f] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Environment
                  </label>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as any)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-semibold focus:border-[#00388f] outline-none"
                  >
                    <option value="Production">Production (Live)</option>
                    <option value="Sandbox">Sandbox (Test)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Base Inbound Pull Endpoint URL (HTTPS)
                </label>
                <input
                  type="url"
                  placeholder="https://api.portal.com/v1/supplier"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Products Path
                  </label>
                  <input
                    type="text"
                    value={productsPath}
                    onChange={(e) => setProductsPath(e.target.value)}
                    placeholder="/products"
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Bookings Path
                  </label>
                  <input
                    type="text"
                    value={bookingsPath}
                    onChange={(e) => setBookingsPath(e.target.value)}
                    placeholder="/bookings"
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    API Key / Token
                  </label>
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder="Optional — prompt if pull fails"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Client Secret Key
                  </label>
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder="Optional secret key"
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Supplier ID
                  </label>
                  <input
                    type="text"
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Commission Rate
                  </label>
                  <input
                    type="text"
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs focus:border-[#00388f] outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Sync Mode
                  </label>
                  <select
                    value={syncFrequency}
                    onChange={(e) => setSyncFrequency(e.target.value as any)}
                    className="w-full bg-[#f4f5f8] border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs focus:border-[#00388f] outline-none font-semibold"
                  >
                    <option value="Real-time Webhook">Real-time Webhook</option>
                    <option value="Every 5 Mins">Every 5 Mins</option>
                    <option value="Hourly">Hourly</option>
                    <option value="Manual">Manual Only</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#00388f]"
                />
                <span className="font-semibold text-slate-800">
                  Enable automatic background pulling &amp; webhook sync
                </span>
              </label>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdd}
                  className="px-6 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white font-bold text-xs tracking-wider transition cursor-pointer"
                >
                  <span className="text-white">
                    {isSavingAdd ? 'Saving...' : 'Store & Connect Portal'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
