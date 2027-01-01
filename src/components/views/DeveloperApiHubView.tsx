import React, { useState } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { PartnerApiKey } from '../../types';
import {
  Code,
  Key,
  Copy,
  Check,
  Plus,
  Terminal,
  BookOpen,
  Send,
  X
} from 'lucide-react';

export const DeveloperApiHubView: React.FC = () => {
  const { partnerApiKeys, generateApiKey, revokeApiKey, b2bPartners } = useCeleste();
  const { notifySuccess, notifyInfo, notifyWarning, confirm } = useNotification();
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // New key form
  const [selectedPartnerId, setSelectedPartnerId] = useState(b2bPartners[0]?.id || '');
  const [keyName, setKeyName] = useState('');
  const [rateLimit, setRateLimit] = useState(120);
  const [permissions, setPermissions] = useState<PartnerApiKey['permissions']>([
    'read_availability',
    'create_bookings'
  ]);

  // API Tester Sandbox state
  const [sandboxEndpoint, setSandboxEndpoint] = useState<'availability' | 'create_booking'>('availability');
  const [sandboxResponse, setSandboxResponse] = useState<string | null>(null);
  const [isLoadingSandbox, setIsLoadingSandbox] = useState(false);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKeyId(id);
    notifyInfo('Bearer secret token copied to clipboard.');
    setTimeout(() => setCopiedKeyId(null), 2000);
  };

  const handleCreateKey = (e: React.FormEvent) => {
    e.preventDefault();
    const partner = b2bPartners.find((p) => p.id === selectedPartnerId);
    if (!partner || !keyName) return;

    generateApiKey({
      partnerId: partner.id,
      partnerName: partner.companyName,
      keyName,
      permissions,
      rateLimitPerMin: rateLimit
    });

    notifySuccess(`Provisioned API key "${keyName}" for ${partner.companyName}.`);
    setModalOpen(false);
    setKeyName('');
  };

  const togglePermission = (perm: PartnerApiKey['permissions'][number]) => {
    if (permissions.includes(perm)) {
      setPermissions(permissions.filter((p) => p !== perm));
    } else {
      setPermissions([...permissions, perm]);
    }
  };

  const runSandboxTest = () => {
    setIsLoadingSandbox(true);
    setSandboxResponse(null);

    setTimeout(() => {
      setIsLoadingSandbox(false);
      if (sandboxEndpoint === 'availability') {
        setSandboxResponse(
          JSON.stringify(
            {
              status: 'success',
              timestamp: new Date().toISOString(),
              partner_rate_tier: 'Silver 15% Wholesale Net',
              product: {
                id: 'prod-sunset-lotus',
                title: 'Dubai Marina Sunset Luxury Yacht Cruise',
                date: '2026-11-04',
                available_capacity: 48,
                slots: [
                  {
                    time: '17:00 – 19:00',
                    occupancy_status: 'Available',
                    tiers: {
                      Standard: { retail_aed: 180, wholesale_net_aed: 153 },
                      Silver: { retail_aed: 240, wholesale_net_aed: 204 },
                      Gold: { retail_aed: 320, wholesale_net_aed: 272 }
                    }
                  }
                ]
              }
            },
            null,
            2
          )
        );
      } else {
        setSandboxResponse(
          JSON.stringify(
            {
              status: 'confirmed',
              booking_reference: 'CEL-' + Math.floor(10000 + Math.random() * 90000),
              partner_reference: 'EXT-OTA-99214',
              voucher_barcode: 'CEL-BARCODE-' + Math.floor(10000 + Math.random() * 90000),
              settlement: 'B2B Credit Line Deducted',
              total_net_aed: 408.0,
              manifest_status: 'Confirmed'
            },
            null,
            2
          )
        );
      }
    }, 600);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[12px] bg-white border border-slate-200">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00388f] mb-1">
            Developer Platform & Connectivity
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Celeste Partner Open APIs</h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate and distribute live REST API credentials for external OTAs and B2B tour operators to book directly into the Celeste engine.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Generate Partner API Key
        </button>
      </div>

      {/* Provisioned Keys Table */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-[#00388f]" />
            <h2 className="font-bold text-slate-900 text-sm">Active Partner API Access Keys</h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {partnerApiKeys.length} Provisioned Keys
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[11px] border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Partner Agency</th>
                <th className="py-3 px-4">Key Label & Prefix</th>
                <th className="py-3 px-4">Bearer Secret Token</th>
                <th className="py-3 px-4">Scope Permissions</th>
                <th className="py-3 px-4">Rate Limit</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {partnerApiKeys.map((key) => {
                const isRevoked = key.status === 'Revoked';
                return (
                  <tr key={key.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{key.partnerName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">ID: {key.partnerId}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-semibold">{key.keyName}</div>
                      <code className="text-[11px] text-[#00388f] font-mono bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-semibold">
                        {key.keyPrefix}_***
                      </code>
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-600">
                          {key.tokenSecret.slice(0, 16)}••••
                        </span>
                        <button
                          onClick={() => handleCopy(key.id, key.tokenSecret)}
                          className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title="Copy Full Token"
                        >
                          {copiedKeyId === key.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {key.permissions.map((p) => (
                          <span
                            key={p}
                            className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200"
                          >
                            {p.replace('_', ' ')}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-600">
                      {key.rateLimitPerMin} req/min
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-[6px] text-[11px] font-medium border ${
                          isRevoked
                            ? 'bg-[#fdeded] text-[#5f2120] border-[#f8c4c4]'
                            : 'bg-[#edf7ed] text-[#1e4620] border-[#cce8cd]'
                        }`}
                      >
                        {key.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {!isRevoked && (
                        <button
                          onClick={async () => {
                            const ok = await confirm({
                              title: `Revoke API Key "${key.keyName}"?`,
                              message: `External calls from ${key.partnerName} using this token will immediately fail with 401 Unauthorized.`,
                              confirmLabel: 'Revoke Key',
                              severity: 'error'
                            });
                            if (ok) {
                              revokeApiKey(key.id);
                              notifyWarning(`Revoked API key "${key.keyName}".`);
                            }
                          }}
                          className="text-rose-600 hover:text-rose-800 text-[11px] font-medium hover:underline cursor-pointer"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* API Documentation & Interactive Sandbox Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Documentation Snippets */}
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#00388f]" />
            <h2 className="font-bold text-slate-900 text-base">API Integration Reference</h2>
          </div>
          <p className="text-xs text-slate-500">
            External portals can query real-time capacity and inject instant reservations using our standard OpenAPI 3.1 endpoints.
          </p>

          <div className="space-y-3 pt-2 text-xs">
            <div>
              <span className="text-[11px] text-[#00388f] font-mono font-bold uppercase">1. Check Live Availability</span>
              <div className="mt-1 bg-slate-50 border border-slate-200 rounded-[8px] p-3 font-mono text-[11px] text-slate-800 overflow-x-auto">
                <span className="text-emerald-700 font-bold">GET</span> https://api.celesteholidays.com/v1/availability?date=2026-11-04<br />
                <span className="text-slate-500">Authorization:</span> Bearer celeste_sec_••••••••••••
              </div>
            </div>

            <div>
              <span className="text-[11px] text-[#00388f] font-mono font-bold uppercase">2. Create Automated Booking</span>
              <div className="mt-1 bg-slate-50 border border-slate-200 rounded-[8px] p-3 font-mono text-[11px] text-slate-800 overflow-x-auto">
                <span className="text-[#00388f] font-bold">POST</span> https://api.celesteholidays.com/v1/reservations<br />
                <span className="text-slate-500">Headers:</span> Content-Type: application/json<br />
                <span className="text-slate-600">&#123; "product_id": "prod-sunset-lotus", "pax": &#123; "adult": 2 &#125;, "date": "2026-11-04" &#125;</span>
              </div>
            </div>
          </div>
        </div>

        {/* Live Sandbox Tester */}
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#00388f]" />
                <h2 className="font-bold text-slate-900 text-base">Live API Sandbox Tester</h2>
              </div>
              <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono font-semibold">
                Environment: Mock Stage
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={() => setSandboxEndpoint('availability')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition cursor-pointer ${
                  sandboxEndpoint === 'availability'
                    ? 'bg-[#00388f] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                GET Availability
              </button>
              <button
                onClick={() => setSandboxEndpoint('create_booking')}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition cursor-pointer ${
                  sandboxEndpoint === 'create_booking'
                    ? 'bg-[#00388f] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                POST Reservation
              </button>
              <button
                onClick={runSandboxTest}
                disabled={isLoadingSandbox}
                className="ml-auto flex items-center gap-1.5 px-4 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs transition cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {isLoadingSandbox ? 'Executing...' : 'Send Call'}
              </button>
            </div>

            {/* Sandbox Response Terminal */}
            <div className="mt-4 bg-slate-50 border border-slate-200 rounded-[8px] p-4 font-mono text-[11px] text-slate-800 min-h-[190px] max-h-[220px] overflow-y-auto">
              {sandboxResponse ? (
                <pre>{sandboxResponse}</pre>
              ) : (
                <div className="text-slate-400 flex items-center justify-center h-32">
                  Click 'Send Call' to execute live mock payload.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* New Key Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 animate-fadeIn">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-[12px] p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-[#00388f]" />
                <h3 className="font-bold text-slate-900 text-base">Generate Partner API Key</h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateKey} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Assign to Approved B2B Partner
                </label>
                <select
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 outline-none focus:border-[#00388f]"
                  required
                >
                  {b2bPartners.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.companyName} ({p.country}) - {p.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Key Description / Application Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Booking Engine Production v2"
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 outline-none focus:border-[#00388f]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Rate Limit (Requests / Min)
                </label>
                <input
                  type="number"
                  min="30"
                  max="600"
                  value={rateLimit}
                  onChange={(e) => setRateLimit(parseInt(e.target.value) || 60)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono tabular-nums outline-none focus:border-[#00388f]"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Allowed Scopes
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['read_availability', 'create_bookings', 'cancel_bookings', 'webhooks'] as const).map(
                    (scope) => (
                      <label
                        key={scope}
                        className={`p-2.5 rounded-[8px] border flex items-center gap-2 cursor-pointer transition ${
                          permissions.includes(scope)
                            ? 'bg-blue-50 border-blue-200 text-[#00388f]'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={permissions.includes(scope)}
                          onChange={() => togglePermission(scope)}
                          className="rounded border-slate-300 text-[#00388f] focus:ring-0"
                        />
                        <span className="font-mono text-[11px] font-medium">{scope}</span>
                      </label>
                    )
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-[8px] text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold transition cursor-pointer"
                >
                  Provision API Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
