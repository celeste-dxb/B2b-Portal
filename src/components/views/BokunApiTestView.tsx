import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  RotateCcw,
  Save,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';

type BokunBaseUrl = 'https://api.bokun.io' | 'https://api.bokuntest.com';

const BOKUN_ENVIRONMENTS: Array<{ value: BokunBaseUrl; label: string }> = [
  { value: 'https://api.bokun.io', label: 'Production (https://api.bokun.io)' },
  { value: 'https://api.bokuntest.com', label: 'Sandbox / Test (https://api.bokuntest.com)' }
];

const formatUtcDateOnly = (date: Date): string => {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const createDefaultSearchBody = (): string => {
  const now = new Date();
  const fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return JSON.stringify(
    {
      page: 1,
      pageSize: 20,
      creationDateRange: {
        from: formatUtcDateOnly(fromDate),
        to: formatUtcDateOnly(now)
      }
    },
    null,
    2
  );
};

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
  octoConfigured?: boolean;
  octoSource?: 'portal' | 'env' | 'none';
  octoTokenPreview?: string | null;
  baseUrl?: BokunBaseUrl;
}

interface BokunCallResult {
  httpStatus: number;
  httpStatusText: string;
  method: 'GET' | 'POST';
  baseUrl: string;
  path: string;
  bokunDate?: string;
  durationMs?: number;
  contentType?: string;
  body: unknown;
  error?: string;
}

export const BokunApiTestView: React.FC = () => {
  const {
    currentUser,
    serverAdminToken,
    setServerAdminToken,
    refreshOtaCredentialStatus
  } = useCeleste();
  const { notifySuccess, notifyError, notifyInfo } = useNotification();

  // Server session state
  const [authLoading, setAuthLoading] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Server-stored Bókun credentials status & write-only form inputs
  const [credentialStatus, setCredentialStatus] = useState<BokunCredentialStatus | null>(null);
  const [showCredentialForm, setShowCredentialForm] = useState(false);
  const [accessKeyInput, setAccessKeyInput] = useState('');
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [showAccessKey, setShowAccessKey] = useState(false);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [isSavingCredentials, setIsSavingCredentials] = useState(false);
  const [credentialError, setCredentialError] = useState<string | null>(null);

  // Bókun read-only request controls
  const [baseUrl, setBaseUrl] = useState<BokunBaseUrl>('https://api.bokun.io');
  const [searchBodyText, setSearchBodyText] = useState<string>(() => createDefaultSearchBody());
  const [searchJsonError, setSearchJsonError] = useState<string | null>(null);
  const [bookingIdInput, setBookingIdInput] = useState<string>('');
  const [isExecuting, setIsExecuting] = useState<
    'search' | 'view' | 'octo_products' | 'octo_availability' | 'octo_hold' | 'octo_confirm' | 'octo_cancel' | null
  >(null);
  const [lastResult, setLastResult] = useState<BokunCallResult | null>(null);
  const [copiedResponse, setCopiedResponse] = useState(false);

  // Bókun OCTO API (/octo/v1) token + test controls
  const [octoTokenInput, setOctoTokenInput] = useState('');
  const [showOctoToken, setShowOctoToken] = useState(false);
  const [isSavingOctoToken, setIsSavingOctoToken] = useState(false);
  const [octoError, setOctoError] = useState<string | null>(null);
  const [octoProductId, setOctoProductId] = useState('');
  const [octoOptionId, setOctoOptionId] = useState('');
  const [octoDateStart, setOctoDateStart] = useState(() => formatUtcDateOnly(new Date()));
  const [octoDateEnd, setOctoDateEnd] = useState(() =>
    formatUtcDateOnly(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))
  );
  const [octoBookingUuid, setOctoBookingUuid] = useState('');

  const checkServerAuthStatus = async (tokenOverride?: string | null) => {
    setAuthLoading(true);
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
      setAuthError('Could not verify Super Admin status with backend server.');
    } finally {
      setAuthLoading(false);
    }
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
      if (res.status === 401 || res.status === 403) {
        setCredentialStatus(null);
        return;
      }
      const data = await res.json();
      if (res.ok && data?.ok) {
        const nextBaseUrl: BokunBaseUrl | undefined =
          data.baseUrl === 'https://api.bokuntest.com'
            ? 'https://api.bokuntest.com'
            : data.baseUrl === 'https://api.bokun.io'
            ? 'https://api.bokun.io'
            : undefined;
        const nextConfigured = Boolean(data.configured);
        setCredentialStatus({
          configured: nextConfigured,
          source: data.source || 'none',
          accessKeyPreview: data.accessKeyPreview || null,
          hasSecretKey: Boolean(data.hasSecretKey),
          octoConfigured: Boolean(data.octoConfigured),
          octoSource: data.octoSource || 'none',
          octoTokenPreview: data.octoTokenPreview || null,
          baseUrl: nextBaseUrl
        });
        if (nextBaseUrl) {
          setBaseUrl(nextBaseUrl);
        }
        setShowCredentialForm(!nextConfigured || Boolean(data.needsCredentials));
      }
    } catch {
      // Ignore transient status fetch failure
    }
  };

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    void checkServerAuthStatus();
  }, [serverAdminToken, currentUser?.role]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'super_admin') return;
    if (serverAdminToken && authStatus?.sessionActive) {
      void fetchCredentialStatus(serverAdminToken);
    } else {
      setCredentialStatus(null);
      setAccessKeyInput('');
      setSecretKeyInput('');
      setShowAccessKey(false);
      setShowSecretKey(false);
      setCredentialError(null);
    }
  }, [serverAdminToken, authStatus?.sessionActive, currentUser?.role]);

  // Extract numeric booking IDs from a read-only search response for quick inspection
  const discoveredBookingIds = useMemo(() => {
    if (!lastResult || lastResult.method !== 'POST' || !lastResult.body || typeof lastResult.body !== 'object') {
      return [];
    }
    const obj = lastResult.body as Record<string, unknown>;
    const list = Array.isArray(obj.items)
      ? obj.items
      : Array.isArray(obj.results)
      ? obj.results
      : [];
    const ids: Array<{ id: string; code?: string }> = [];
    for (const item of list) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const rawId = rec.id;
        if (typeof rawId === 'number' && Number.isInteger(rawId) && rawId > 0) {
          ids.push({
            id: String(rawId),
            code: typeof rec.confirmationCode === 'string' ? rec.confirmationCode : undefined
          });
        }
      }
      if (ids.length >= 12) break;
    }
    return ids;
  }, [lastResult]);

  const formattedResponseText = useMemo(() => {
    if (!lastResult) return '';
    if (typeof lastResult.body === 'string') return lastResult.body;
    try {
      return JSON.stringify(lastResult.body, null, 2);
    } catch {
      return String(lastResult.body);
    }
  }, [lastResult]);

  const statusToneClass = useMemo(() => {
    if (!lastResult) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (lastResult.httpStatus >= 200 && lastResult.httpStatus < 300) {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
    if (lastResult.httpStatus >= 400 && lastResult.httpStatus < 500) {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    return 'bg-rose-50 text-rose-800 border-rose-200';
  }, [lastResult]);

  // Strictly visible only to signed-in Super Admin
  if (!currentUser || currentUser.role !== 'super_admin') {
    return (
      <div className="bg-white border border-rose-200 rounded-[12px] p-8 text-center max-w-lg mx-auto my-8 space-y-2">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <h1 className="text-lg font-bold text-slate-900">Super Admin Access Required</h1>
        <p className="text-xs text-slate-600">
          This Bókun API test console is restricted strictly to signed-in Super Administrators.
        </p>
      </div>
    );
  }

  const handleSetupServerPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (authPassword.length < 8) {
      setAuthError('Server Super Admin passcode must be at least 8 characters.');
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
        body: JSON.stringify({
          email: currentUser.email,
          password: authPassword
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Could not claim server Super Admin passcode.');
        return;
      }
      setServerAdminToken(data.token);
      setAuthPassword('');
      setAuthConfirmPassword('');
      notifySuccess('Server Super Admin session authorized.');
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error while setting up Super Admin session.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleVerifyServerSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authPassword) {
      setAuthError('Please enter the server Super Admin passcode.');
      return;
    }

    setIsAuthenticating(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUser.email,
          password: authPassword
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Invalid Super Admin passcode.');
        return;
      }
      setServerAdminToken(data.token);
      setAuthPassword('');
      notifySuccess('Super Admin server session verified.');
      await checkServerAuthStatus(data.token);
    } catch {
      setAuthError('Network error verifying Super Admin session.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLockServerSession = async () => {
    if (serverAdminToken) {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${serverAdminToken}` }
      }).catch(() => {});
    }
    setServerAdminToken(null);
    setCredentialStatus(null);
    setAccessKeyInput('');
    setSecretKeyInput('');
    setShowAccessKey(false);
    setShowSecretKey(false);
    setCredentialError(null);
    setLastResult(null);
    notifyInfo('Super Admin server session locked.');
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

    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }

    setIsSavingCredentials(true);
    try {
      const res = await fetch('/api/bokun/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({
          accessKey: trimmedAccess,
          secretKey: trimmedSecret,
          baseUrl
        })
      });
      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }

      if (!res.ok || !data?.ok) {
        setCredentialError(data?.error || 'Could not save Bókun credentials on server.');
        return;
      }

      setCredentialStatus({
        configured: Boolean(data.configured),
        source: data.source || 'portal',
        accessKeyPreview: data.accessKeyPreview || null,
        hasSecretKey: Boolean(data.hasSecretKey),
        baseUrl: data.baseUrl || baseUrl
      });
      // Immediately clear raw credentials from browser memory after server storage
      setAccessKeyInput('');
      setSecretKeyInput('');
      setShowAccessKey(false);
      setShowSecretKey(false);
      setShowCredentialForm(false);
      void refreshOtaCredentialStatus(serverAdminToken);
      notifySuccess('Bókun credentials stored in portal vault and synced with OTA Channel APIs.');
    } catch {
      setCredentialError('Network error while saving Bókun credentials.');
    } finally {
      setIsSavingCredentials(false);
    }
  };

  const handleClearCredentials = async () => {
    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }

    setCredentialError(null);
    setIsSavingCredentials(true);
    try {
      const res = await fetch('/api/bokun/credentials', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${serverAdminToken}`
        }
      });
      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }

      if (!res.ok || !data?.ok) {
        setCredentialError(data?.error || 'Could not clear saved Bókun credentials.');
        return;
      }

      const nextConfigured = Boolean(data.configured);
      setCredentialStatus({
        configured: nextConfigured,
        source: data.source || 'none',
        accessKeyPreview: data.accessKeyPreview || null,
        hasSecretKey: Boolean(data.hasSecretKey),
        baseUrl: data.baseUrl
      });
      setShowCredentialForm(!nextConfigured);
      setAccessKeyInput('');
      setSecretKeyInput('');
      setShowAccessKey(false);
      setShowSecretKey(false);
      void refreshOtaCredentialStatus(serverAdminToken);
      notifyInfo(
        nextConfigured
          ? 'Stored portal credentials cleared; falling back to server environment keys.'
          : 'Stored Bókun credentials cleared.'
      );
    } catch {
      setCredentialError('Network error while clearing Bókun credentials.');
    } finally {
      setIsSavingCredentials(false);
    }
  };

  const handleSearchBookings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchJsonError(null);

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(searchBodyText);
    } catch (err: any) {
      setSearchJsonError(err?.message || 'Invalid JSON syntax.');
      return;
    }

    if (!parsedPayload || typeof parsedPayload !== 'object' || Array.isArray(parsedPayload)) {
      setSearchJsonError('Search payload must be a valid JSON object.');
      return;
    }

    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }

    setIsExecuting('search');
    try {
      const res = await fetch('/api/bokun/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({
          baseUrl,
          body: parsedPayload
        })
      });
      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        setLastResult({
          httpStatus: res.status,
          httpStatusText: res.statusText || 'Unauthorized',
          method: 'POST',
          baseUrl,
          path: '/booking.json/booking-search',
          body: data,
          error: data?.error
        });
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }

      if (!res.ok) {
        setLastResult({
          httpStatus: res.status,
          httpStatusText: res.statusText || 'Error',
          method: 'POST',
          baseUrl,
          path: '/booking.json/booking-search',
          body: data,
          error: data?.error
        });
        if (res.status === 503) {
          setShowCredentialForm(true);
          setCredentialError(data?.error || 'Bókun credentials are missing or invalid.');
        }
        return;
      }

      if (data.upstreamStatus === 401 || data.upstreamStatus === 403) {
        setShowCredentialForm(true);
        setCredentialError(
          `Bókun rejected stored credentials (HTTP ${data.upstreamStatus}). Update keys below.`
        );
      }

      setLastResult({
        httpStatus: data.upstreamStatus,
        httpStatusText: data.upstreamStatusText || '',
        method: 'POST',
        baseUrl: data.baseUrl,
        path: data.path,
        bokunDate: data.bokunDate,
        durationMs: data.durationMs,
        contentType: data.contentType,
        body: data.body
      });
    } catch (err: any) {
      setLastResult({
        httpStatus: 0,
        httpStatusText: 'Network Error',
        method: 'POST',
        baseUrl,
        path: '/booking.json/booking-search',
        body: { error: err?.message || 'Failed to reach server proxy.' },
        error: err?.message
      });
    } finally {
      setIsExecuting(null);
    }
  };

  const handleViewBooking = async (e: React.FormEvent, idOverride?: string) => {
    e.preventDefault();
    const targetId = (idOverride ?? bookingIdInput).trim();
    if (!/^\d+$/.test(targetId)) {
      notifyError('Enter a numeric Bókun booking ID (digits only).');
      return;
    }

    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }

    if (idOverride) {
      setBookingIdInput(targetId);
    }

    setIsExecuting('view');
    try {
      const qs = new URLSearchParams({ baseUrl });
      const res = await fetch(`/api/bokun/booking/${encodeURIComponent(targetId)}?${qs.toString()}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${serverAdminToken}`
        }
      });
      const data = await res.json();

      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        setLastResult({
          httpStatus: res.status,
          httpStatusText: res.statusText || 'Unauthorized',
          method: 'GET',
          baseUrl,
          path: `/booking.json/booking/${targetId}`,
          body: data,
          error: data?.error
        });
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }

      if (!res.ok) {
        setLastResult({
          httpStatus: res.status,
          httpStatusText: res.statusText || 'Error',
          method: 'GET',
          baseUrl,
          path: `/booking.json/booking/${targetId}`,
          body: data,
          error: data?.error
        });
        if (res.status === 503) {
          setShowCredentialForm(true);
          setCredentialError(data?.error || 'Bókun credentials are missing or invalid.');
        }
        return;
      }

      if (data.upstreamStatus === 401 || data.upstreamStatus === 403) {
        setShowCredentialForm(true);
        setCredentialError(
          `Bókun rejected stored credentials (HTTP ${data.upstreamStatus}). Update keys below.`
        );
      }

      setLastResult({
        httpStatus: data.upstreamStatus,
        httpStatusText: data.upstreamStatusText || '',
        method: 'GET',
        baseUrl: data.baseUrl,
        path: data.path,
        bokunDate: data.bokunDate,
        durationMs: data.durationMs,
        contentType: data.contentType,
        body: data.body
      });
    } catch (err: any) {
      setLastResult({
        httpStatus: 0,
        httpStatusText: 'Network Error',
        method: 'GET',
        baseUrl,
        path: `/booking.json/booking/${targetId}`,
        body: { error: err?.message || 'Failed to reach server proxy.' },
        error: err?.message
      });
    } finally {
      setIsExecuting(null);
    }
  };

  const handleSaveOctoToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setOctoError(null);
    const trimmed = octoTokenInput.trim();
    if (trimmed.length < 8) {
      setOctoError('Enter a valid Bókun OCTO Bearer token (at least 8 characters).');
      return;
    }
    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }
    setIsSavingOctoToken(true);
    try {
      const res = await fetch('/api/bokun/octo/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({ octoToken: trimmed, baseUrl })
      });
      const data = await res.json();
      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }
      if (!res.ok || !data?.ok) {
        setOctoError(data?.error || 'Could not save OCTO token.');
        return;
      }
      setCredentialStatus((prev) => ({
        configured: prev?.configured ?? false,
        source: prev?.source ?? 'none',
        accessKeyPreview: prev?.accessKeyPreview ?? null,
        hasSecretKey: prev?.hasSecretKey ?? false,
        baseUrl: data.baseUrl || baseUrl,
        octoConfigured: true,
        octoSource: data.source || 'portal',
        octoTokenPreview: data.tokenPreview || null
      }));
      setOctoTokenInput('');
      setShowOctoToken(false);
      void refreshOtaCredentialStatus(serverAdminToken);
      notifySuccess('Bókun OCTO token stored encrypted in the server portal vault.');
    } catch {
      setOctoError('Network error while saving OCTO token.');
    } finally {
      setIsSavingOctoToken(false);
    }
  };

  const handleClearOctoToken = async () => {
    if (!serverAdminToken) return;
    setOctoError(null);
    setIsSavingOctoToken(true);
    try {
      const res = await fetch('/api/bokun/octo/credentials', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${serverAdminToken}` }
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setOctoError(data?.error || 'Could not clear OCTO token.');
        return;
      }
      setCredentialStatus((prev) => ({
        configured: prev?.configured ?? false,
        source: prev?.source ?? 'none',
        accessKeyPreview: prev?.accessKeyPreview ?? null,
        hasSecretKey: prev?.hasSecretKey ?? false,
        baseUrl: data.baseUrl || baseUrl,
        octoConfigured: Boolean(data.configured),
        octoSource: data.source || 'none',
        octoTokenPreview: data.tokenPreview || null
      }));
      void refreshOtaCredentialStatus(serverAdminToken);
      notifyInfo(
        data.configured
          ? 'Portal OCTO token cleared; falling back to server environment token.'
          : 'Stored OCTO token cleared.'
      );
    } catch {
      setOctoError('Network error clearing OCTO token.');
    } finally {
      setIsSavingOctoToken(false);
    }
  };

  const runOctoAction = async (
    action: 'octo_products' | 'octo_availability' | 'octo_confirm' | 'octo_cancel',
    endpoint: string,
    payload: Record<string, unknown>,
    methodLabel: 'GET' | 'POST',
    displayPath: string
  ) => {
    if (!serverAdminToken) {
      notifyError('Server Super Admin authentication required.');
      return;
    }
    setOctoError(null);
    setIsExecuting(action);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify({ baseUrl, ...payload })
      });
      const data = await res.json();
      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        notifyError(data?.error || 'Server authorization rejected.');
        return;
      }
      if (!res.ok) {
        setLastResult({
          httpStatus: res.status,
          httpStatusText: res.statusText || 'Error',
          method: methodLabel,
          baseUrl,
          path: displayPath,
          body: data,
          error: data?.error
        });
        if (res.status === 503) setOctoError(data?.error || 'Configure your OCTO token first.');
        return;
      }
      setLastResult({
        httpStatus: data.upstreamStatus,
        httpStatusText: data.upstreamStatusText || '',
        method: data.method || methodLabel,
        baseUrl: data.baseUrl,
        path: data.path,
        durationMs: data.durationMs,
        contentType: data.contentType,
        body: data.body
      });
      if (action === 'octo_products' && Array.isArray(data.body) && data.body[0]?.id && !octoProductId) {
        setOctoProductId(String(data.body[0].id));
        const firstOpt = data.body[0]?.options?.[0]?.id;
        if (firstOpt && !octoOptionId) setOctoOptionId(String(firstOpt));
      }
    } catch (err: any) {
      setLastResult({
        httpStatus: 0,
        httpStatusText: 'Network Error',
        method: methodLabel,
        baseUrl,
        path: displayPath,
        body: { error: err?.message || 'Failed to reach OCTO proxy endpoint.' },
        error: err?.message
      });
    } finally {
      setIsExecuting(null);
    }
  };

  const handleCopyResponse = () => {
    if (!formattedResponseText) return;
    navigator.clipboard?.writeText(formattedResponseText);
    setCopiedResponse(true);
    notifyInfo('Response copied to clipboard.');
    setTimeout(() => setCopiedResponse(false), 2000);
  };

  const isServerAuthorized = Boolean(serverAdminToken && authStatus?.sessionActive);

  return (
    <div className="space-y-5 font-sans">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-[#00388f]">Super Admin Only</span>
            <span aria-hidden="true">·</span>
            <span>Read-Only Server Proxy</span>
            <span aria-hidden="true">·</span>
            <span>HMAC-SHA1 Signed</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Bókun API test
          </h1>
          <p className="text-xs text-slate-600">
            Executes signed read-only requests on the server using your saved session credentials or server environment keys. Credentials never remain in the browser or appear in logs, and no booking data is saved.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-[8px] border border-slate-200 bg-[#f8fafc] text-xs text-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#00388f]" />
            <span>
              {isServerAuthorized ? 'Server Session Verified' : 'Server Verification Required'}
            </span>
          </div>
          {isServerAuthorized && (
            <button
              type="button"
              onClick={handleLockServerSession}
              className="min-h-[40px] px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              Lock Session
            </button>
          )}
        </div>
      </div>

      {/* Server-Side Super Admin Authentication Gate */}
      {authLoading && !authStatus ? (
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 text-xs text-slate-600">
          Checking server Super Admin authorization status...
        </div>
      ) : !isServerAuthorized ? (
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 max-w-xl space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[8px] bg-[#eef3fb] border border-[#00388f]/20 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-[#00388f]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {authStatus?.source === 'unclaimed'
                  ? 'Set Server Super Admin Passcode'
                  : 'Verify Server Super Admin Session'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {authStatus?.source === 'unclaimed'
                  ? 'Create a one-time server passcode (minimum 8 characters) to authorize Super Admin access to Bókun test endpoints. You can also set SUPER_ADMIN_PASSWORD in Secrets.'
                  : `Enter your server Super Admin passcode for ${
                      authStatus?.expectedEmail || currentUser.email
                    } to authorize Bókun API requests.`}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
              {authError}
            </div>
          )}

          {authStatus?.source === 'unclaimed' ? (
            <form onSubmit={handleSetupServerPasscode} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Server Super Admin Passcode *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm Passcode *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={authConfirmPassword}
                  onChange={(e) => setAuthConfirmPassword(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>
              <button
                type="submit"
                disabled={isAuthenticating}
                className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {isAuthenticating ? 'Authorizing...' : 'Set Passcode & Unlock'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyServerSession} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Server Super Admin Passcode *
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Enter server passcode"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>
              <button
                type="submit"
                disabled={isAuthenticating}
                className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {isAuthenticating ? 'Verifying...' : 'Verify & Unlock Bókun API test'}
              </button>
            </form>
          )}
        </div>
      ) : (
        <>
          {/* Write-Only Bókun Credentials Card (collapsed when working portal keys exist) */}
          <form
            onSubmit={handleSaveCredentials}
            autoComplete="off"
            className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[8px] bg-[#eef3fb] border border-[#00388f]/20 flex items-center justify-center shrink-0">
                  <KeyRound className="w-4 h-4 text-[#00388f]" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Bókun API Credentials</h2>
                  <p className="text-[11px] text-slate-500">
                    Stored encrypted in the server portal vault &amp; synced with OTA Channel APIs.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className={`px-3 py-1.5 rounded-[6px] border text-xs font-semibold whitespace-nowrap ${
                    credentialStatus?.source === 'portal' || credentialStatus?.source === 'session'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : credentialStatus?.source === 'env'
                      ? 'bg-[#eef3fb] border-[#00388f]/20 text-[#00388f]'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  {credentialStatus?.source === 'portal'
                    ? `Stored in Portal Vault (${credentialStatus.accessKeyPreview})`
                    : credentialStatus?.source === 'session'
                    ? `Saved in Server Session (${credentialStatus.accessKeyPreview})`
                    : credentialStatus?.source === 'env'
                    ? `Using Server Environment (${credentialStatus.accessKeyPreview})`
                    : 'Not Configured — Enter Keys Below'}
                </div>

                {credentialStatus?.configured && (
                  <button
                    type="button"
                    onClick={() => setShowCredentialForm((prev) => !prev)}
                    className="px-3 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    {showCredentialForm ? 'Hide Keys Form' : 'Update Credentials'}
                  </button>
                )}
              </div>
            </div>

            {showCredentialForm && (
              <div className="pt-3 border-t border-slate-100 space-y-4">
                {credentialError && (
                  <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                    {credentialError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="bokun-access-key"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Bókun Access Key
                    </label>
                    <div className="relative">
                      <input
                        id="bokun-access-key"
                        type={showAccessKey ? 'text' : 'password'}
                        autoComplete="off"
                        value={accessKeyInput}
                        onChange={(e) => setAccessKeyInput(e.target.value)}
                        placeholder={
                          credentialStatus?.accessKeyPreview
                            ? `Replace current (${credentialStatus.accessKeyPreview})`
                            : 'Enter Bókun Access Key'
                        }
                        className="w-full pl-3 pr-9 py-2.5 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAccessKey((prev) => !prev)}
                        aria-label={showAccessKey ? 'Hide access key' : 'Show access key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showAccessKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="bokun-secret-key"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Bókun Secret Key
                    </label>
                    <div className="relative">
                      <input
                        id="bokun-secret-key"
                        type={showSecretKey ? 'text' : 'password'}
                        autoComplete="off"
                        value={secretKeyInput}
                        onChange={(e) => setSecretKeyInput(e.target.value)}
                        placeholder={
                          credentialStatus?.hasSecretKey
                            ? 'Enter new Secret Key to replace saved key'
                            : 'Enter Bókun Secret Key'
                        }
                        className="w-full pl-3 pr-9 py-2.5 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecretKey((prev) => !prev)}
                        aria-label={showSecretKey ? 'Hide secret key' : 'Show secret key'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showSecretKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-slate-500">
                    Keys are encrypted on the server, cleared from the browser immediately on save, never stored in browser storage, and never logged.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(credentialStatus?.source === 'portal' || credentialStatus?.source === 'session') && (
                      <button
                        type="button"
                        disabled={isSavingCredentials}
                        onClick={handleClearCredentials}
                        className="min-h-[38px] px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                        Clear Saved
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSavingCredentials || !accessKeyInput.trim() || !secretKeyInput.trim()}
                      className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSavingCredentials ? 'Saving...' : 'Save Credentials'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </form>

          {/* Base URL Selection + Signing Spec */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5 space-y-1.5">
              <label
                htmlFor="bokun-base-url"
                className="block text-xs font-semibold text-slate-700"
              >
                Bókun Base URL
              </label>
              <div className="relative">
                <Server className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="bokun-base-url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value as BokunBaseUrl)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-[8px] border border-slate-200 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                >
                  {BOKUN_ENVIRONMENTS.map((env) => (
                    <option key={env.value} value={env.value}>
                      {env.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-600 space-y-0.5">
              <p className="font-semibold text-slate-800">
                Server Signing Headers Applied Per Request
              </p>
              <p className="font-mono text-[11px] text-slate-600 break-all">
                X-Bokun-Date (UTC yyyy-MM-dd HH:mm:ss) · X-Bokun-AccessKey · X-Bokun-Signature = Base64(HMAC-SHA1(secret, date + accessKey + METHOD + path))
              </p>
            </div>
          </div>

          {/* Read-Only Endpoint Actions: Search Bookings + View Booking */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Search Bookings: POST /booking.json/booking-search */}
            <form
              onSubmit={handleSearchBookings}
              className="lg:col-span-7 bg-white border border-slate-200 rounded-[12px] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Search bookings</h2>
                  <p className="text-[11px] font-mono text-slate-500">
                    POST /booking.json/booking-search
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchBodyText(createDefaultSearchBody());
                    setSearchJsonError(null);
                  }}
                  className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset 30-Day Default
                </button>
              </div>

              <div>
                <label
                  htmlFor="bokun-search-json"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Editable JSON Request Body
                </label>
                <textarea
                  id="bokun-search-json"
                  rows={9}
                  value={searchBodyText}
                  onChange={(e) => {
                    setSearchBodyText(e.target.value);
                    if (searchJsonError) setSearchJsonError(null);
                  }}
                  spellCheck={false}
                  className="w-full p-3 rounded-[8px] border border-slate-200 bg-[#f8fafc] focus:bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
                {searchJsonError && (
                  <p className="mt-1 text-xs font-medium text-rose-700">{searchJsonError}</p>
                )}
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="submit"
                  disabled={isExecuting !== null}
                  className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4" />
                  {isExecuting === 'search' ? 'Searching Bókun...' : 'Search bookings'}
                </button>
              </div>
            </form>

            {/* View Booking: GET /booking.json/booking/{numeric id} */}
            <form
              onSubmit={(e) => handleViewBooking(e)}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-[12px] p-5 space-y-3"
            >
              <div className="pb-3 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-900">View booking</h2>
                <p className="text-[11px] font-mono text-slate-500">
                  GET /booking.json/booking/{'{numeric id}'}
                </p>
              </div>

              <div>
                <label
                  htmlFor="bokun-booking-id"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Booking ID (numeric)
                </label>
                <input
                  id="bokun-booking-id"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  value={bookingIdInput}
                  onChange={(e) => setBookingIdInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="e.g. 4829104"
                  className="w-full px-3 py-2.5 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Accepts positive numeric booking IDs only. Read-only GET lookup.
                </p>
              </div>

              {discoveredBookingIds.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <span className="block text-[11px] font-semibold text-slate-600">
                    Booking IDs from last search (click to inspect):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {discoveredBookingIds.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        disabled={isExecuting !== null}
                        onClick={(e) => handleViewBooking(e, entry.id)}
                        className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-[#f8fafc] hover:border-[#00388f] hover:text-[#00388f] font-mono text-[11px] font-semibold text-slate-800 cursor-pointer"
                      >
                        #{entry.id}
                        {entry.code ? ` · ${entry.code}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end pt-1">
                <button
                  type="submit"
                  disabled={isExecuting !== null || !bookingIdInput.trim()}
                  className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Eye className="w-4 h-4" />
                  {isExecuting === 'view' ? 'Fetching Booking...' : 'View booking'}
                </button>
              </div>
            </form>
          </div>

          {/* Bókun OCTO API (/octo/v1) Bearer Token & Live Availability Panel */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Bókun OCTO API (/octo/v1)</h2>
                <p className="text-[11px] text-slate-500">
                  Uses your write-only OCTO Bearer token stored in the server portal vault for live availability, products, confirmations, and cancellations.
                </p>
              </div>
              <div
                className={`px-3 py-1.5 rounded-[6px] border text-xs font-semibold whitespace-nowrap ${
                  credentialStatus?.octoConfigured
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-800'
                }`}
              >
                {credentialStatus?.octoSource === 'portal'
                  ? `OCTO Vault (${credentialStatus.octoTokenPreview})`
                  : credentialStatus?.octoSource === 'env'
                  ? `OCTO Env (${credentialStatus.octoTokenPreview})`
                  : 'OCTO Token Not Set'}
              </div>
            </div>

            {octoError && (
              <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                {octoError}
              </div>
            )}

            <form onSubmit={handleSaveOctoToken} autoComplete="off" className="flex flex-col md:flex-row gap-3 items-stretch md:items-end">
              <div className="flex-1 space-y-1">
                <label htmlFor="bokun-octo-token" className="block text-xs font-semibold text-slate-700">
                  OCTO Bearer Token
                </label>
                <div className="relative">
                  <input
                    id="bokun-octo-token"
                    type={showOctoToken ? 'text' : 'password'}
                    autoComplete="off"
                    value={octoTokenInput}
                    onChange={(e) => setOctoTokenInput(e.target.value)}
                    placeholder={
                      credentialStatus?.octoTokenPreview
                        ? `Replace stored token (${credentialStatus.octoTokenPreview})`
                        : 'Paste your Bókun OCTO token key'
                    }
                    className="w-full pl-3 pr-9 py-2.5 rounded-[8px] border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOctoToken((prev) => !prev)}
                    aria-label={showOctoToken ? 'Hide OCTO token' : 'Show OCTO token'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showOctoToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {credentialStatus?.octoSource === 'portal' && (
                  <button
                    type="button"
                    disabled={isSavingOctoToken}
                    onClick={handleClearOctoToken}
                    className="min-h-[38px] px-3 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    Clear Token
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSavingOctoToken || !octoTokenInput.trim()}
                  className="min-h-[38px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingOctoToken ? 'Saving...' : 'Save OCTO Token'}
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-100">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    value={octoProductId}
                    onChange={(e) => setOctoProductId(e.target.value)}
                    placeholder="Product ID"
                    className="px-2.5 py-2 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="text"
                    value={octoOptionId}
                    onChange={(e) => setOctoOptionId(e.target.value)}
                    placeholder="Option ID (opt)"
                    className="px-2.5 py-2 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="date"
                    value={octoDateStart}
                    onChange={(e) => setOctoDateStart(e.target.value)}
                    className="px-2.5 py-2 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="date"
                    value={octoDateEnd}
                    onChange={(e) => setOctoDateEnd(e.target.value)}
                    className="px-2.5 py-2 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isExecuting !== null}
                    onClick={() =>
                      void runOctoAction('octo_products', '/api/bokun/octo/products', {}, 'GET', '/octo/v1/products')
                    }
                    className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] border border-[#00388f]/30 bg-[#eef3fb] hover:bg-blue-100 disabled:opacity-50 text-xs font-semibold text-[#00388f] cursor-pointer whitespace-nowrap"
                  >
                    {isExecuting === 'octo_products' ? 'Loading...' : 'List OCTO Products'}
                  </button>
                  <button
                    type="button"
                    disabled={isExecuting !== null || !octoProductId.trim()}
                    onClick={() =>
                      void runOctoAction(
                        'octo_availability',
                        '/api/bokun/octo/availability',
                        {
                          productId: octoProductId.trim(),
                          optionId: octoOptionId.trim() || undefined,
                          localDateStart: octoDateStart,
                          localDateEnd: octoDateEnd
                        },
                        'POST',
                        '/octo/v1/availability'
                      )
                    }
                    className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] disabled:opacity-50 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    {isExecuting === 'octo_availability' ? 'Checking...' : 'Check Availability'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <input
                  type="text"
                  value={octoBookingUuid}
                  onChange={(e) => setOctoBookingUuid(e.target.value)}
                  placeholder="OCTO Booking UUID (for confirm/cancel)"
                  className="w-full px-2.5 py-2 rounded-[8px] border border-slate-200 font-mono text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={isExecuting !== null || !octoBookingUuid.trim()}
                    onClick={() => {
                      const uuid = octoBookingUuid.trim();
                      void runOctoAction(
                        'octo_confirm',
                        `/api/bokun/octo/bookings/${encodeURIComponent(uuid)}/confirm`,
                        {},
                        'POST',
                        `/octo/v1/bookings/${uuid}/confirm`
                      );
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-xs font-semibold text-emerald-800 cursor-pointer whitespace-nowrap"
                  >
                    {isExecuting === 'octo_confirm' ? 'Confirming...' : 'Confirm Booking'}
                  </button>
                  <button
                    type="button"
                    disabled={isExecuting !== null || !octoBookingUuid.trim()}
                    onClick={() => {
                      const uuid = octoBookingUuid.trim();
                      void runOctoAction(
                        'octo_cancel',
                        `/api/bokun/octo/bookings/${encodeURIComponent(uuid)}/cancel`,
                        {},
                        'POST',
                        `/octo/v1/bookings/${uuid}/cancel`
                      );
                    }}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-[8px] border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 text-xs font-semibold text-rose-800 cursor-pointer whitespace-nowrap"
                  >
                    {isExecuting === 'octo_cancel' ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* HTTP Status & Read-Only Response Panel */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-sm font-bold text-slate-900">HTTP Response</h2>
                {lastResult && (
                  <>
                    <span
                      className={`px-2.5 py-1 rounded-[6px] border font-mono text-xs font-bold tabular-nums ${statusToneClass}`}
                    >
                      HTTP {lastResult.httpStatus || 'ERR'} {lastResult.httpStatusText}
                    </span>
                    <span className="font-mono text-xs text-slate-600">
                      {lastResult.method} {lastResult.baseUrl}
                      {lastResult.path}
                    </span>
                  </>
                )}
              </div>

              {lastResult && (
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500">
                  {lastResult.bokunDate && <span>UTC: {lastResult.bokunDate}</span>}
                  {typeof lastResult.durationMs === 'number' && (
                    <span className="tabular-nums">{lastResult.durationMs} ms</span>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyResponse}
                    className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-sans text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    {copiedResponse ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            {!lastResult ? (
              <div className="py-10 px-4 rounded-[8px] border border-dashed border-slate-200 bg-[#f8fafc] text-center space-y-1">
                <p className="text-xs font-semibold text-slate-700">
                  No Bókun API call executed yet
                </p>
                <p className="text-[11px] text-slate-500">
                  Choose https://api.bokun.io or https://api.bokuntest.com and click &quot;Search bookings&quot; or &quot;View booking&quot; to inspect the live HTTP status and response payload.
                </p>
              </div>
            ) : (
              <pre className="w-full max-h-[520px] overflow-auto p-4 rounded-[8px] border border-slate-200 bg-[#f8fafc] font-mono text-xs text-slate-900 whitespace-pre-wrap break-words leading-relaxed">
                {formattedResponseText || '(Empty response body)'}
              </pre>
            )}
          </div>
        </>
      )}
    </div>
  );
};
