import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  BokunBaseUrl,
  BokunDynamicImportResult,
  BokunNormalizedBooking,
  BokunNormalizedProduct
} from '../../types';

interface BokunSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'bookings' | 'products';
}

interface AuthStatusResponse {
  ok: boolean;
  configured: boolean;
  source: 'env' | 'claimed' | 'unclaimed';
  sessionActive: boolean;
  email?: string;
  expectedEmail?: string;
}

interface BokunCredentialStatus {
  configured: boolean;
  source: 'portal' | 'session' | 'env' | 'none';
  accessKeyPreview: string | null;
  hasSecretKey: boolean;
  baseUrl?: BokunBaseUrl;
}

const shiftIsoDays = (base: Date, days: number): string => {
  const d = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const normalizeMatchText = (val: string): string =>
  val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const BokunSyncModal: React.FC<BokunSyncModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'bookings'
}) => {
  const {
    currentUser,
    serverAdminToken,
    setServerAdminToken,
    products,
    reservations,
    importBokunProductsAndBookingsToDb,
    firebaseAuthReady,
    firebaseUser,
    isFirebaseAdmin,
    isSavingToDb,
    lastDbSyncAt,
    dbSyncError,
    signInWithFirebaseGoogle,
    signOutFirebase,
    syncCatalogAndManifestToFirestore,
    refreshOtaCredentialStatus
  } = useCeleste();
  const { notifySuccess, notifyError, notifyWarning } = useNotification();

  // Server Super Admin verification state
  const [authLoading, setAuthLoading] = useState(false);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Server-stored Bókun credential status + optional write-only inputs
  const [credentialStatus, setCredentialStatus] = useState<BokunCredentialStatus | null>(null);
  const [showCredentialForm, setShowCredentialForm] = useState(false);
  const [accessKeyInput, setAccessKeyInput] = useState('');
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [showAccessKey, setShowAccessKey] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isSavingCredentials, setIsSavingCredentials] = useState(false);
  const [credentialError, setCredentialError] = useState<string | null>(null);

  // Pull query options
  const [baseUrl, setBaseUrl] = useState<BokunBaseUrl>('https://api.bokun.io');
  const [dateRangeType, setDateRangeType] = useState<'travel' | 'creation'>('travel');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(50);
  const [pullAllPages, setPullAllPages] = useState<boolean>(true);
  const [productTextFilter, setProductTextFilter] = useState<string>('');

  // Pulled preview state
  const [pullScopeLoading, setPullScopeLoading] = useState<
    'all' | 'products' | 'bookings' | 'import_all_db' | null
  >(null);
  const [isImportingToDb, setIsImportingToDb] = useState(false);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  const [pullError, setPullError] = useState<string | null>(null);
  const [pulledProducts, setPulledProducts] = useState<BokunNormalizedProduct[]>([]);
  const [pulledBookings, setPulledBookings] = useState<BokunNormalizedBooking[]>([]);
  const [selectedProductIds, setSelectedProductIds] = useState<Record<string, boolean>>({});
  const [selectedBookingIds, setSelectedBookingIds] = useState<Record<string, boolean>>({});
  const [productMappingOverrides, setProductMappingOverrides] = useState<Record<string, string>>({});
  const [previewTab, setPreviewTab] = useState<'bookings' | 'products'>(defaultTab);
  const [lastImportSummary, setLastImportSummary] = useState<BokunDynamicImportResult | null>(null);

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const isServerAuthorized = Boolean(serverAdminToken && authStatus?.sessionActive);

  useEffect(() => {
    if (!isOpen) return;
    setPreviewTab(defaultTab);
  }, [isOpen, defaultTab]);

  const checkServerAuthStatus = async (tokenOverride?: string | null) => {
    setAuthLoading(true);
    setAuthError(null);
    const activeToken = tokenOverride !== undefined ? tokenOverride : serverAdminToken;
    try {
      const res = await fetch('/api/admin/auth/status', {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined
      });
      const data = (await res.json()) as AuthStatusResponse;
      setAuthStatus(data);
      if (activeToken && !data.sessionActive) {
        setServerAdminToken(null);
      }
    } catch {
      setAuthError('Could not reach backend server to verify Super Admin authorization.');
    } finally {
      setAuthLoading(false);
    }
  };

  const shouldPromptCredentialsForFailure = (httpStatus: number, data: any): boolean => {
    const upstreamStatus = Number(data?.upstreamStatus || 0);
    const errText = String(data?.error || '').toLowerCase();
    return (
      httpStatus === 503 ||
      upstreamStatus === 401 ||
      upstreamStatus === 403 ||
      errText.includes('not configured') ||
      errText.includes('unauthorized') ||
      errText.includes('forbidden') ||
      errText.includes('signature') ||
      errText.includes('access key') ||
      errText.includes('credential')
    );
  };

  const fetchCredentialStatus = async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride !== undefined ? tokenOverride : serverAdminToken;
    if (!activeToken) {
      setCredentialStatus(null);
      return;
    }
    try {
      const res = await fetch('/api/bokun/credentials/status', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        const nextBaseUrl: BokunBaseUrl | undefined =
          data.baseUrl === 'https://api.bokuntest.com'
            ? 'https://api.bokuntest.com'
            : data.baseUrl === 'https://api.bokun.io'
            ? 'https://api.bokun.io'
            : undefined;
        const nextStatus: BokunCredentialStatus = {
          configured: Boolean(data.configured),
          source: data.source || 'none',
          accessKeyPreview: data.accessKeyPreview || null,
          hasSecretKey: Boolean(data.hasSecretKey),
          baseUrl: nextBaseUrl
        };
        setCredentialStatus(nextStatus);
        if (nextBaseUrl) {
          setBaseUrl(nextBaseUrl);
        }
        setShowCredentialForm(!nextStatus.configured || Boolean(data.needsCredentials));
      }
    } catch {
      // Ignore transient fetch failure
    }
  };

  useEffect(() => {
    if (!isOpen || !isSuperAdmin) return;
    void checkServerAuthStatus();
  }, [isOpen, isSuperAdmin, serverAdminToken]);

  useEffect(() => {
    if (!isOpen || !isSuperAdmin) return;
    if (serverAdminToken && authStatus?.sessionActive) {
      void fetchCredentialStatus(serverAdminToken);
    } else {
      setCredentialStatus(null);
      setAccessKeyInput('');
      setSecretKeyInput('');
    }
  }, [isOpen, isSuperAdmin, serverAdminToken, authStatus?.sessionActive]);

  const existingBookingLookup = useMemo(() => {
    const bokunIdSet = new Set<string>();
    const refSet = new Set<string>();
    reservations.forEach((r) => {
      if (r.bokunBookingId) bokunIdSet.add(r.bokunBookingId);
      if (r.otaBookingRef) refSet.add(`${r.otaBookingRef}::${r.date}`);
    });
    return { bokunIdSet, refSet };
  }, [reservations]);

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
        setAuthError(data?.error || 'Could not configure Super Admin passcode.');
        return;
      }
      setServerAdminToken(data.token);
      setAuthPassword('');
      setAuthConfirmPassword('');
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error while saving Super Admin passcode.');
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
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error verifying Super Admin session.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredentialError(null);
    const trimmedAccess = accessKeyInput.trim();
    const trimmedSecret = secretKeyInput.trim();
    if (!trimmedAccess || !trimmedSecret) {
      setCredentialError('Enter both Bókun Access Key and Secret Key.');
      return;
    }
    if (!serverAdminToken) return;

    setIsSavingCredentials(true);
    try {
      const res = await fetch('/api/bokun/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({ accessKey: trimmedAccess, secretKey: trimmedSecret, baseUrl })
      });
      const data = await res.json();
      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        notifyError(data?.error || 'Server authorization expired.');
        return;
      }
      if (!res.ok || !data?.ok) {
        setCredentialError(data?.error || 'Could not save Bókun credentials.');
        return;
      }
      setCredentialStatus({
        configured: true,
        source: data.source || 'portal',
        accessKeyPreview: data.accessKeyPreview || null,
        hasSecretKey: true,
        baseUrl: data.baseUrl || baseUrl
      });
      setAccessKeyInput('');
      setSecretKeyInput('');
      setShowAccessKey(false);
      setShowSecretKey(false);
      setShowCredentialForm(false);
      setPullError(null);
      void refreshOtaCredentialStatus(serverAdminToken);
      notifySuccess('Bókun credentials stored securely in portal vault and synced with OTA Channel APIs.');
    } catch {
      setCredentialError('Network error saving credentials.');
    } finally {
      setIsSavingCredentials(false);
    }
  };

  const buildAutoProductMappings = (fetchedProducts: BokunNormalizedProduct[]) => {
    const nextMappings: Record<string, string> = { ...productMappingOverrides };
    for (const bp of fetchedProducts) {
      if (!bp.bokunProductId || nextMappings[bp.bokunProductId]) continue;
      const byBokunId = products.find(
        (lp) => lp.bokunProductId === bp.bokunProductId || lp.id === `bokun-prod-${bp.bokunProductId}`
      );
      if (byBokunId) {
        nextMappings[bp.bokunProductId] = byBokunId.id;
        continue;
      }
      const normTitle = normalizeMatchText(bp.title);
      const byTitle = products.find((lp) => normalizeMatchText(lp.title) === normTitle);
      if (byTitle) {
        nextMappings[bp.bokunProductId] = byTitle.id;
      } else {
        nextMappings[bp.bokunProductId] = '__create_new__';
      }
    }
    return nextMappings;
  };

  const handleConnectGoogleDb = async () => {
    setIsConnectingGoogle(true);
    const res = await signInWithFirebaseGoogle();
    setIsConnectingGoogle(false);
    if (res.ok) {
      notifySuccess('Google account connected to database.');
    } else if (res.error) {
      notifyError(res.error);
    }
  };

  const applyPulledResults = (
    fetchedProducts: BokunNormalizedProduct[] | null,
    fetchedBookings: BokunNormalizedBooking[] | null
  ) => {
    let nextMappings = productMappingOverrides;
    if (fetchedProducts) {
      setPulledProducts(fetchedProducts);
      const sel: Record<string, boolean> = {};
      fetchedProducts.forEach((p) => {
        sel[p.bokunProductId] = true;
      });
      setSelectedProductIds(sel);
      nextMappings = buildAutoProductMappings(fetchedProducts);
      setProductMappingOverrides(nextMappings);
    }
    if (fetchedBookings) {
      setPulledBookings(fetchedBookings);
      const sel: Record<string, boolean> = {};
      fetchedBookings.forEach((b) => {
        sel[b.bokunBookingId] = true;
      });
      setSelectedBookingIds(sel);
    }
    return nextMappings;
  };

  const handlePullFromBokun = async (scope: 'all' | 'products' | 'bookings') => {
    if (!serverAdminToken) {
      notifyError('Verify your server Super Admin passcode first.');
      return;
    }

    setPullScopeLoading(scope);
    setPullError(null);
    setLastImportSummary(null);

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${serverAdminToken}`
    };

    try {
      if (scope === 'all') {
        const res = await fetch('/api/bokun/pull/all', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            baseUrl,
            dateRangeType,
            from: fromDate || undefined,
            to: toDate || undefined,
            pageSize,
            textFilter: productTextFilter.trim() || undefined,
            includeDetails: true,
            enrichDetails: true
          })
        });

        if (res.status === 401 || res.status === 403) {
          setServerAdminToken(null);
          setPullError('Server Super Admin authorization rejected or expired. Please verify passcode again.');
          return;
        }

        const data = await res.json();
        if (!res.ok || !data?.ok) {
          setPullError(data?.error || `Bókun pull failed (HTTP ${res.status})`);
          if (shouldPromptCredentialsForFailure(res.status, data)) {
            setShowCredentialForm(true);
            setCredentialError(data?.error || 'Bókun rejected the current credentials. Enter valid keys below.');
          }
          return;
        }

        const prods = (data.products || []) as BokunNormalizedProduct[];
        const bookings = (data.bookings || []) as BokunNormalizedBooking[];
        applyPulledResults(prods, bookings);
        setPreviewTab(bookings.length > 0 ? 'bookings' : 'products');
        notifySuccess(
          `Pulled ${prods.length} product${prods.length === 1 ? '' : 's'} and ${bookings.length} booking${bookings.length === 1 ? '' : 's'} from Bókun.`
        );
        return;
      }

      const endpoint =
        scope === 'products' ? '/api/bokun/pull/products' : '/api/bokun/pull/bookings';
      const payload =
        scope === 'products'
          ? {
              baseUrl,
              page: 1,
              pageSize,
              pullAll: pullAllPages,
              textFilter: productTextFilter.trim() || undefined,
              includeDetails: true
            }
          : {
              baseUrl,
              dateRangeType,
              from: fromDate || undefined,
              to: toDate || undefined,
              page: 1,
              pageSize,
              pullAll: pullAllPages,
              enrichDetails: true
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        setPullError('Server Super Admin authorization rejected or expired. Please verify passcode again.');
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setPullError(data?.error || `Bókun pull failed (HTTP ${res.status})`);
        if (shouldPromptCredentialsForFailure(res.status, data)) {
          setShowCredentialForm(true);
          setCredentialError(data?.error || 'Bókun rejected the current credentials. Enter valid keys below.');
        }
        return;
      }

      if (scope === 'products') {
        const list = (data.products || []) as BokunNormalizedProduct[];
        applyPulledResults(list, null);
        setPreviewTab('products');
        notifySuccess(`Pulled ${list.length} product${list.length === 1 ? '' : 's'} from Bókun.`);
      } else {
        const list = (data.bookings || []) as BokunNormalizedBooking[];
        applyPulledResults(null, list);
        setPreviewTab('bookings');
        notifySuccess(`Pulled ${list.length} booking${list.length === 1 ? '' : 's'} from Bókun.`);
      }
    } catch (err: any) {
      setPullError(err?.message || 'Network error communicating with Bókun pull proxy.');
    } finally {
      setPullScopeLoading(null);
    }
  };

  const handlePullAndImportAllToDb = async () => {
    if (!serverAdminToken) {
      notifyError('Verify your server Super Admin passcode first.');
      return;
    }

    setPullScopeLoading('import_all_db');
    setPullError(null);
    setLastImportSummary(null);

    try {
      const res = await fetch('/api/bokun/pull/all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({
          baseUrl,
          dateRangeType,
          from: fromDate || undefined,
          to: toDate || undefined,
          pageSize,
          textFilter: productTextFilter.trim() || undefined,
          includeDetails: true,
          enrichDetails: true
        })
      });

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        setPullError('Server Super Admin authorization rejected or expired. Please verify passcode again.');
        return;
      }

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setPullError(data?.error || `Bókun full pull failed (HTTP ${res.status})`);
        if (shouldPromptCredentialsForFailure(res.status, data)) {
          setShowCredentialForm(true);
          setCredentialError(data?.error || 'Bókun rejected the current credentials. Enter valid keys below.');
        }
        return;
      }

      const prods = (data.products || []) as BokunNormalizedProduct[];
      const bookings = (data.bookings || []) as BokunNormalizedBooking[];
      const resolvedMappings = applyPulledResults(prods, bookings);

      if (prods.length === 0 && bookings.length === 0) {
        notifyWarning('No products or bookings were returned by Bókun for this query.');
        return;
      }

      const importResult = await importBokunProductsAndBookingsToDb({
        pulledProducts: prods,
        pulledBookings: bookings,
        productMappingOverrides: resolvedMappings
      });
      setLastImportSummary(importResult);
      setPreviewTab(bookings.length > 0 ? 'bookings' : 'products');

      if (importResult.savedToFirestore) {
        notifySuccess(
          `Synced & saved to database: +${importResult.addedProductsCount} new / ${importResult.updatedProductsCount} updated products · +${importResult.addedBookingsCount} new / ${importResult.updatedBookingsCount} updated bookings.`
        );
      } else {
        notifyWarning(
          `Imported into session manifest, but database save requires connecting your Google account: ${importResult.firestoreError || 'Not connected'}`
        );
      }
    } catch (err: any) {
      setPullError(err?.message || 'Network error importing full catalog and bookings.');
    } finally {
      setPullScopeLoading(null);
    }
  };

  const selectedProductsList = useMemo(
    () => pulledProducts.filter((p) => selectedProductIds[p.bokunProductId]),
    [pulledProducts, selectedProductIds]
  );

  const selectedBookingsList = useMemo(
    () => pulledBookings.filter((b) => selectedBookingIds[b.bokunBookingId]),
    [pulledBookings, selectedBookingIds]
  );

  const handleImportSelected = async () => {
    if (selectedProductsList.length === 0 && selectedBookingsList.length === 0) {
      notifyWarning('Select at least one pulled product or booking to import.');
      return;
    }
    setIsImportingToDb(true);
    try {
      const result = await importBokunProductsAndBookingsToDb({
        pulledProducts: selectedProductsList,
        pulledBookings: selectedBookingsList,
        productMappingOverrides
      });
      setLastImportSummary(result);
      if (result.savedToFirestore) {
        notifySuccess(
          `Saved to database & manifest: +${result.addedBookingsCount} new & ${result.updatedBookingsCount} updated bookings, +${result.addedProductsCount} new & ${result.updatedProductsCount} updated products.`
        );
      } else {
        notifyWarning(
          `Imported locally, pending database save: ${result.firestoreError || 'Connect Google account to store in Firestore.'}`
        );
      }
    } finally {
      setIsImportingToDb(false);
    }
  };

  const handlePersistAllCurrentToDb = async () => {
    const res = await syncCatalogAndManifestToFirestore();
    if (res.ok) {
      notifySuccess(
        `Saved ${res.savedProductsCount} catalog products and ${res.savedReservationsCount} manifest bookings to database.`
      );
    } else if (res.error) {
      notifyError(res.error);
    }
  };

  const applyDatePreset = (
    preset: 'all_dates' | 'last30_created' | 'next30_travel' | 'next90_travel'
  ) => {
    const now = new Date();
    if (preset === 'all_dates') {
      setFromDate('');
      setToDate('');
    } else if (preset === 'last30_created') {
      setDateRangeType('creation');
      setFromDate(shiftIsoDays(now, -30));
      setToDate(shiftIsoDays(now, 0));
    } else if (preset === 'next30_travel') {
      setDateRangeType('travel');
      setFromDate(shiftIsoDays(now, 0));
      setToDate(shiftIsoDays(now, 30));
    } else {
      setDateRangeType('travel');
      setFromDate(shiftIsoDays(now, 0));
      setToDate(shiftIsoDays(now, 90));
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pull Products & Bookings from Bókun"
    >
      <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#00388f]">Bókun Dynamic Sync</span>
              <span aria-hidden="true">·</span>
              <span>Products &amp; Reservations Manifest</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Pull Products &amp; Bookings from Bókun
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bókun sync modal"
            className="w-9 h-9 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1 bg-[#f8fafc]">
          {!isSuperAdmin ? (
            <div className="bg-white border border-rose-200 rounded-[12px] p-6 text-center space-y-2">
              <ShieldAlert className="w-7 h-7 text-rose-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">Super Admin Access Required</h3>
              <p className="text-xs text-slate-600">
                Pulling live products and bookings from Bókun API is restricted to signed-in Super Administrators.
              </p>
            </div>
          ) : authLoading && !authStatus ? (
            <div className="bg-white border border-slate-200 rounded-[12px] p-6 text-xs text-slate-600">
              Checking server Super Admin verification status...
            </div>
          ) : !isServerAuthorized ? (
            <div className="bg-white border border-slate-200 rounded-[12px] p-5 max-w-lg mx-auto space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-[8px] bg-[#eef3fb] border border-[#00388f]/20 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-[#00388f]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {authStatus?.source === 'unclaimed'
                      ? 'Set Server Super Admin Passcode'
                      : 'Verify Server Super Admin Session'}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {authStatus?.source === 'unclaimed'
                      ? 'Set a one-time server passcode (8+ characters) to authorize server-side Bókun API pulls.'
                      : `Enter your server Super Admin passcode for ${
                          authStatus?.expectedEmail || currentUser?.email
                        }.`}
                  </p>
                </div>
              </div>

              {authError && (
                <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                  {authError}
                </div>
              )}

              {authStatus?.source === 'unclaimed' ? (
                <form onSubmit={handleSetupPasscode} className="space-y-3">
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="New passcode (at least 8 characters)"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={authConfirmPassword}
                    onChange={(e) => setAuthConfirmPassword(e.target.value)}
                    placeholder="Confirm passcode"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="submit"
                    disabled={isAuthenticating}
                    className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {isAuthenticating ? 'Authorizing...' : 'Set Passcode & Continue'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPasscode} className="space-y-3">
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter server Super Admin passcode"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="submit"
                    disabled={isAuthenticating}
                    className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {isAuthenticating ? 'Verifying...' : 'Verify & Unlock Sync'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <>
              {/* Credentials Summary Bar + Optional Write-Only Entry */}
              <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs">
                    <ShieldCheck className="w-4 h-4 text-[#00388f] shrink-0" />
                    <span className="font-semibold text-slate-900">Bókun Credentials:</span>
                    <span
                      className={`font-semibold ${
                        credentialStatus?.configured ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {credentialStatus?.source === 'portal'
                        ? `Portal Vault (${credentialStatus.accessKeyPreview})`
                        : credentialStatus?.source === 'session'
                        ? `Server Session (${credentialStatus.accessKeyPreview})`
                        : credentialStatus?.source === 'env'
                        ? `Server Environment (${credentialStatus.accessKeyPreview})`
                        : 'Not Configured'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowCredentialForm((prev) => !prev)}
                    className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    {showCredentialForm
                      ? 'Hide Credential Form'
                      : credentialStatus?.configured
                      ? 'Update Credentials'
                      : 'Enter Credentials'}
                  </button>
                </div>

                {showCredentialForm && (
                  <form
                    onSubmit={handleSaveCredentials}
                    autoComplete="off"
                    className="pt-3 border-t border-slate-100 space-y-3"
                  >
                    {credentialError && (
                      <div className="p-2.5 rounded-[8px] bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                        {credentialError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="relative">
                        <input
                          type={showAccessKey ? 'text' : 'password'}
                          autoComplete="off"
                          value={accessKeyInput}
                          onChange={(e) => setAccessKeyInput(e.target.value)}
                          placeholder="Bókun Access Key"
                          className="w-full pl-3 pr-9 py-2 rounded-[8px] border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAccessKey((p) => !p)}
                          aria-label={showAccessKey ? 'Hide access key' : 'Show access key'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showAccessKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type={showSecretKey ? 'text' : 'password'}
                          autoComplete="off"
                          value={secretKeyInput}
                          onChange={(e) => setSecretKeyInput(e.target.value)}
                          placeholder="Bókun Secret Key"
                          className="w-full pl-3 pr-9 py-2 rounded-[8px] border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSecretKey((p) => !p)}
                          aria-label={showSecretKey ? 'Hide secret key' : 'Show secret key'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Stored encrypted in portal vault &amp; synced with OTA Channel APIs; cleared from browser immediately on save.
                      </span>
                      <button
                        type="submit"
                        disabled={
                          isSavingCredentials || !accessKeyInput.trim() || !secretKeyInput.trim()
                        }
                        className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {isSavingCredentials ? 'Saving...' : 'Save Credentials'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Cloud Database Connection Status Bar */}
              <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5 text-xs">
                  <Database className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5 sm:mt-0" />
                  <div>
                    <div className="font-semibold text-slate-900">
                      {!firebaseAuthReady
                        ? 'Checking Cloud Database connection...'
                        : firebaseUser && firebaseUser.emailVerified
                        ? `Database Connected (${firebaseUser.email}${
                            isFirebaseAdmin ? ' · Super Admin' : ''
                          })`
                        : 'Connect Google Account to Store in Cloud Database'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {firebaseUser && firebaseUser.emailVerified
                        ? lastDbSyncAt
                          ? `Last saved to database at ${new Date(lastDbSyncAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}`
                          : 'Pulled Bókun products and bookings save directly into Firestore.'
                        : 'Sign in with your verified Google account to persist imported Bókun products and reservations across devices.'}
                      {dbSyncError ? ` · ${dbSyncError}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {firebaseUser && firebaseUser.emailVerified ? (
                    <>
                      <button
                        type="button"
                        disabled={isSavingToDb}
                        onClick={() => void handlePersistAllCurrentToDb()}
                        className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5 text-[#00388f]" />
                        {isSavingToDb ? 'Saving...' : 'Sync Existing Catalog & Manifest'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOutFirebase()}
                        className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Disconnect
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isConnectingGoogle}
                      onClick={() => void handleConnectGoogleDb()}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Database className="w-3.5 h-3.5" />
                      {isConnectingGoogle ? 'Connecting...' : 'Connect Google Account'}
                    </button>
                  )}
                </div>
              </div>

              {/* Query Parameters & Pull Controls */}
              <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-4 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Bókun Environment
                    </label>
                    <select
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value as BokunBaseUrl)}
                      className="w-full px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                    >
                      <option value="https://api.bokun.io">Production (https://api.bokun.io)</option>
                      <option value="https://api.bokuntest.com">
                        Sandbox (https://api.bokuntest.com)
                      </option>
                    </select>
                  </div>

                  <div className="md:col-span-3 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Booking Date Filter
                    </label>
                    <select
                      value={dateRangeType}
                      onChange={(e) =>
                        setDateRangeType(e.target.value === 'creation' ? 'creation' : 'travel')
                      }
                      className="w-full px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                    >
                      <option value="travel">Travel / Departure Date</option>
                      <option value="creation">Booking Creation Date</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">From</label>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">To</label>
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div className="md:col-span-1 space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">Page Size</label>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value) || 50)}
                      className="w-full px-2 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                    >
                      <option value={20}>20</option>
                      <option value={50}>50</option>
                      <option value={100}>100</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500 font-medium mr-1">Date Scope:</span>
                    <button
                      type="button"
                      onClick={() => applyDatePreset('all_dates')}
                      className={`px-2.5 py-1 rounded-[6px] border font-medium cursor-pointer whitespace-nowrap ${
                        !fromDate && !toDate
                          ? 'border-[#00388f] bg-[#eef3fb] text-[#00388f]'
                          : 'border-slate-200 bg-[#f8fafc] hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      All Dates
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDatePreset('next30_travel')}
                      className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-[#f8fafc] hover:bg-slate-100 text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                    >
                      Next 30D Travel
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDatePreset('next90_travel')}
                      className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-[#f8fafc] hover:bg-slate-100 text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                    >
                      Next 90D Travel
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDatePreset('last30_created')}
                      className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-[#f8fafc] hover:bg-slate-100 text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                    >
                      Last 30D Created
                    </button>
                    <label className="inline-flex items-center gap-1.5 ml-2 text-slate-700 font-medium cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={pullAllPages}
                        onChange={(e) => setPullAllPages(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#00388f]"
                      />
                      All pages
                    </label>
                    <input
                      type="text"
                      value={productTextFilter}
                      onChange={(e) => setProductTextFilter(e.target.value)}
                      placeholder="Optional product filter..."
                      className="ml-1 px-2.5 py-1 rounded-[6px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={pullScopeLoading !== null || !credentialStatus?.configured}
                      onClick={() => void handlePullFromBokun('products')}
                      className="min-h-[38px] px-3 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#00388f]" />
                      {pullScopeLoading === 'products' ? 'Pulling...' : 'Pull Products'}
                    </button>

                    <button
                      type="button"
                      disabled={pullScopeLoading !== null || !credentialStatus?.configured}
                      onClick={() => void handlePullFromBokun('bookings')}
                      className="min-h-[38px] px-3 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Users className="w-3.5 h-3.5 text-[#00388f]" />
                      {pullScopeLoading === 'bookings' ? 'Pulling...' : 'Pull Bookings'}
                    </button>

                    <button
                      type="button"
                      disabled={pullScopeLoading !== null || !credentialStatus?.configured}
                      onClick={() => void handlePullFromBokun('all')}
                      className="min-h-[38px] px-3.5 py-2 rounded-[8px] border border-[#00388f]/30 bg-[#eef3fb] hover:bg-blue-100 disabled:opacity-50 text-xs font-semibold text-[#00388f] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${pullScopeLoading === 'all' ? 'animate-spin' : ''}`}
                      />
                      {pullScopeLoading === 'all' ? 'Pulling...' : 'Preview All'}
                    </button>

                    <button
                      type="button"
                      disabled={
                        pullScopeLoading !== null ||
                        isSavingToDb ||
                        !credentialStatus?.configured
                      }
                      onClick={() => void handlePullAndImportAllToDb()}
                      className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Database
                        className={`w-3.5 h-3.5 ${
                          pullScopeLoading === 'import_all_db' ? 'animate-pulse' : ''
                        }`}
                      />
                      {pullScopeLoading === 'import_all_db'
                        ? 'Importing All to Database...'
                        : 'Import All & Save to Database'}
                    </button>
                  </div>
                </div>
              </div>

              {pullError && (
                <div className="bg-rose-50 border border-rose-200 rounded-[10px] p-3.5 text-xs font-medium text-rose-800">
                  {pullError}
                </div>
              )}

              {lastImportSummary && (
                <div
                  className={`border rounded-[10px] p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
                    lastImportSummary.savedToFirestore
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${
                        lastImportSummary.savedToFirestore ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    />
                    <span>
                      Import completed: +{lastImportSummary.addedBookingsCount} new &amp;{' '}
                      {lastImportSummary.updatedBookingsCount} updated bookings · +
                      {lastImportSummary.addedProductsCount} new &amp;{' '}
                      {lastImportSummary.updatedProductsCount} updated products
                      {lastImportSummary.savedToFirestore
                        ? ' · Saved permanently to Firestore database.'
                        : ` · Stored locally (Database save pending: ${
                            lastImportSummary.firestoreError || 'Connect Google Account'
                          }).`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {!lastImportSummary.savedToFirestore && (
                      <button
                        type="button"
                        onClick={() =>
                          void (firebaseUser?.emailVerified
                            ? handlePersistAllCurrentToDb()
                            : handleConnectGoogleDb())
                        }
                        className="px-3 py-1.5 rounded-[6px] bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        {firebaseUser?.emailVerified ? 'Retry Save to Database' : 'Connect & Save'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3 py-1.5 rounded-[6px] bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      View in Manifest
                    </button>
                  </div>
                </div>
              )}

              {/* Pulled Preview Tabs */}
              <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex items-center p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewTab('bookings')}
                      className={`px-3 py-1.5 rounded-[6px] font-semibold cursor-pointer whitespace-nowrap ${
                        previewTab === 'bookings'
                          ? 'bg-white text-[#00388f] border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      Bookings ({pulledBookings.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab('products')}
                      className={`px-3 py-1.5 rounded-[6px] font-semibold cursor-pointer whitespace-nowrap ${
                        previewTab === 'products'
                          ? 'bg-white text-[#00388f] border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900 border border-transparent'
                      }`}
                    >
                      Products ({pulledProducts.length})
                    </button>
                  </div>

                  {previewTab === 'bookings' && pulledBookings.length > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          const allOn: Record<string, boolean> = {};
                          pulledBookings.forEach((b) => {
                            allOn[b.bokunBookingId] = true;
                          });
                          setSelectedBookingIds(allOn);
                        }}
                        className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300">/</span>
                      <button
                        type="button"
                        onClick={() => setSelectedBookingIds({})}
                        className="text-slate-600 font-semibold hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}

                  {previewTab === 'products' && pulledProducts.length > 0 && (
                    <div className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          const allOn: Record<string, boolean> = {};
                          pulledProducts.forEach((p) => {
                            allOn[p.bokunProductId] = true;
                          });
                          setSelectedProductIds(allOn);
                        }}
                        className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300">/</span>
                      <button
                        type="button"
                        onClick={() => setSelectedProductIds({})}
                        className="text-slate-600 font-semibold hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                {previewTab === 'bookings' ? (
                  pulledBookings.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Click <span className="font-semibold text-slate-800">Pull Products &amp; Bookings</span> above to fetch live Bókun reservations for preview and manifest import.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[340px]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-600 sticky top-0">
                          <tr>
                            <th className="py-2.5 px-3 w-10">Import</th>
                            <th className="py-2.5 px-3">Ref / Channel</th>
                            <th className="py-2.5 px-3">Guest</th>
                            <th className="py-2.5 px-3">Product &amp; Package</th>
                            <th className="py-2.5 px-3">Departure</th>
                            <th className="py-2.5 px-3 text-right">Pax</th>
                            <th className="py-2.5 px-3 text-right">Total</th>
                            <th className="py-2.5 px-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pulledBookings.map((bb) => {
                            const checked = Boolean(selectedBookingIds[bb.bokunBookingId]);
                            const existsInManifest =
                              existingBookingLookup.bokunIdSet.has(bb.bokunBookingId) ||
                              existingBookingLookup.refSet.has(`${bb.confirmationCode}::${bb.date}`);
                            return (
                              <tr key={bb.bokunBookingId} className="hover:bg-slate-50/80">
                                <td className="py-2.5 px-3">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      setSelectedBookingIds((prev) => ({
                                        ...prev,
                                        [bb.bokunBookingId]: e.target.checked
                                      }))
                                    }
                                    className="w-4 h-4 accent-[#00388f] cursor-pointer"
                                  />
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-mono font-semibold text-slate-900">
                                    {bb.confirmationCode}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {bb.channel} · {existsInManifest ? 'Update' : 'New'}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-slate-900">
                                    {bb.customer.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500 font-mono">
                                    {bb.customer.phone}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-medium text-slate-900 max-w-[240px] truncate">
                                    {bb.productTitle}
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    {bb.packageName}
                                    {bb.deck ? ` · ${bb.deck}` : ''}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                  <div>{bb.date}</div>
                                  <div className="text-[11px] text-slate-500">{bb.timeSlot}</div>
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                  {bb.totalGuests} ({bb.pax.adult}A/{bb.pax.kid}C/{bb.pax.infant}I)
                                </td>
                                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                                  {bb.currency} {bb.totalPrice.toLocaleString()}
                                </td>
                                <td className="py-2.5 px-3 whitespace-nowrap">
                                  <span
                                    className={`font-semibold ${
                                      bb.manifestStatus === 'Cancelled'
                                        ? 'text-rose-700'
                                        : bb.manifestStatus === 'No Show'
                                        ? 'text-amber-700'
                                        : bb.manifestStatus === 'Checked In'
                                        ? 'text-emerald-700'
                                        : 'text-slate-700'
                                    }`}
                                  >
                                    {bb.manifestStatus}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )
                ) : pulledProducts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    No Bókun products pulled yet. Click <span className="font-semibold text-slate-800">Pull Products</span> or <span className="font-semibold text-slate-800">Pull Products &amp; Bookings</span> above.
                  </div>
                ) : (
                  <div className="overflow-x-auto max-h-[340px]">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-600 sticky top-0">
                        <tr>
                          <th className="py-2.5 px-3 w-10">Sync</th>
                          <th className="py-2.5 px-3">Bókun Product</th>
                          <th className="py-2.5 px-3">Category / Duration</th>
                          <th className="py-2.5 px-3 text-right">Rates / Price</th>
                          <th className="py-2.5 px-3">Target Catalog Product</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {pulledProducts.map((bp) => {
                          const checked = Boolean(selectedProductIds[bp.bokunProductId]);
                          const currentMapping =
                            productMappingOverrides[bp.bokunProductId] || '__create_new__';
                          return (
                            <tr key={bp.bokunProductId} className="hover:bg-slate-50/80">
                              <td className="py-2.5 px-3">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    setSelectedProductIds((prev) => ({
                                      ...prev,
                                      [bp.bokunProductId]: e.target.checked
                                    }))
                                  }
                                  className="w-4 h-4 accent-[#00388f] cursor-pointer"
                                />
                              </td>
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-slate-900">{bp.title}</div>
                                <div className="text-[11px] font-mono text-slate-500">
                                  ID #{bp.bokunProductId} · {bp.location}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-slate-700">
                                <div>{bp.category}</div>
                                <div className="text-[11px] text-slate-500">{bp.duration}</div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                                <div>
                                  {bp.currency} {bp.defaultAdultPrice.toLocaleString()}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {bp.packages.length} rate{bp.packages.length === 1 ? '' : 's'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 min-w-[240px]">
                                <select
                                  value={currentMapping}
                                  onChange={(e) =>
                                    setProductMappingOverrides((prev) => ({
                                      ...prev,
                                      [bp.bokunProductId]: e.target.value
                                    }))
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                                >
                                  <option value="__create_new__">
                                    Create / Update Bókun Catalog Entry
                                  </option>
                                  {products.map((lp) => (
                                    <option key={lp.id} value={lp.id}>
                                      Link to: {lp.title}
                                    </option>
                                  ))}
                                </select>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 tabular-nums">
            Selected for import: <span className="font-semibold text-slate-900">{selectedProductsList.length}</span>{' '}
            product{selectedProductsList.length === 1 ? '' : 's'} ·{' '}
            <span className="font-semibold text-slate-900">{selectedBookingsList.length}</span>{' '}
            booking{selectedBookingsList.length === 1 ? '' : 's'}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-4 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
            >
              Close
            </button>
            {isSuperAdmin && isServerAuthorized && (
              <button
                type="button"
                disabled={
                  isImportingToDb ||
                  isSavingToDb ||
                  (selectedProductsList.length === 0 && selectedBookingsList.length === 0)
                }
                onClick={() => void handleImportSelected()}
                className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {isImportingToDb || isSavingToDb
                  ? 'Saving to Database...'
                  : 'Import Selected to Manifest & Database'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
