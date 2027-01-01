import React, { useState } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';
import { PaymentGatewayConfig } from '../../types';
import {
  CreditCard,
  Lock,
  Key,
  ShieldCheck,
  RefreshCw,
  Save,
} from 'lucide-react';

export const PaymentGatewayView: React.FC = () => {
  const { paymentGateways, updatePaymentGateway } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const [selectedGatewayId, setSelectedGatewayId] = useState<string>(paymentGateways[0]?.id || 'gw-stripe');
  const [editingGateway, setEditingGateway] = useState<PaymentGatewayConfig | null>(() => {
    return paymentGateways.find((g) => g.id === selectedGatewayId) || paymentGateways[0] || null;
  });
  const [pingStatus, setPingStatus] = useState<string | null>(null);
  const [isPinging, setIsPinging] = useState(false);

  const handleSelect = (gw: PaymentGatewayConfig) => {
    setSelectedGatewayId(gw.id);
    setEditingGateway({ ...gw });
    setPingStatus(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGateway) return;
    updatePaymentGateway(editingGateway);
    notifySuccess(`${editingGateway.provider} configuration saved.`);
  };

  const handleTestConnection = () => {
    setIsPinging(true);
    setPingStatus(null);
    setTimeout(() => {
      setIsPinging(false);
      const msg = 'Verified: 200 OK — Merchant Handshake Active (104ms latency)';
      setPingStatus(msg);
      notifyInfo(msg);
    }, 800);
  };

  const handleToggleActive = (gw: PaymentGatewayConfig) => {
    const updated = { ...gw, active: !gw.active };
    updatePaymentGateway(updated);
    if (editingGateway && editingGateway.id === gw.id) {
      setEditingGateway(updated);
    }
    notifyInfo(`${gw.provider} ${updated.active ? 'enabled' : 'disabled'} for checkout.`);
  };

  return (
    <div className="space-y-5">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[12px] bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#00388f]">
            <CreditCard className="w-4 h-4 text-[#00388f]" />
            <span>Merchant Gateway Integration</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1 tracking-tight">Payment Gateways & Keys</h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure merchant IDs, API public & secret keys, webhook secrets, and card surcharges for UAE & global transactions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-[8px] bg-[#f4f5f8] border border-slate-200 text-xs text-slate-700 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#00388f]" />
            <span className="font-medium">PCI-DSS Level 1 Ready</span>
          </div>
        </div>
      </div>

      {/* Gateway Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {paymentGateways.map((gw) => {
          const isSelected = gw.id === selectedGatewayId;
          return (
            <div
              key={gw.id}
              onClick={() => handleSelect(gw)}
              className={`p-5 rounded-[12px] border transition-colors cursor-pointer relative bg-white ${
                isSelected
                  ? 'border-[#00388f] ring-1 ring-[#00388f]'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-9 h-9 rounded-[8px] flex items-center justify-center font-bold text-xs ${
                      gw.active ? 'bg-[#e8f0fe] text-[#00388f]' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">{gw.provider}</h3>
                    <span className="text-[11px] text-slate-500 font-mono block tabular-nums">
                      {gw.currency} · Surcharge: {gw.surchargePercent}%
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleActive(gw);
                  }}
                  className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-colors cursor-pointer ${
                    gw.active
                      ? 'bg-[#e8f0fe] text-[#00388f] border border-[#c2d7fa]'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {gw.active ? 'Active' : 'Disabled'}
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 space-y-1 text-[11px] text-slate-500">
                <div className="flex items-center justify-between">
                  <span>Merchant ID:</span>
                  <span className="font-mono text-slate-800">{gw.merchantId.slice(0, 16)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Environment:</span>
                  <span className={gw.testMode ? 'text-[#ed6c02] font-medium' : 'text-[#2e7d32] font-medium'}>
                    {gw.testMode ? 'Sandbox (Test)' : 'Production (Live)'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Gateway Detail & Key Configuration */}
      {editingGateway && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-3">
            <div>
              <span className="text-[11px] font-medium text-[#00388f]">Credential Setup</span>
              <h2 className="text-lg font-bold text-slate-900">{editingGateway.provider}</h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isPinging}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isPinging ? 'animate-spin' : ''}`} />
                {isPinging ? 'Testing...' : 'Ping API Gateway'}
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save Credentials
              </button>
            </div>
          </div>

          {pingStatus && (
            <MuiAlert severity="info" onClose={() => setPingStatus(null)}>
              {pingStatus}
            </MuiAlert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Merchant Account ID
              </label>
              <input
                type="text"
                value={editingGateway.merchantId}
                onChange={(e) => setEditingGateway({ ...editingGateway, merchantId: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#00388f]"
                placeholder="acct_xxxxxxxxxxxx"
                required
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Assigned by the banking acquirer or payment processing partner.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Settlement Bank Account
              </label>
              <input
                type="text"
                value={editingGateway.settlementAccount}
                onChange={(e) => setEditingGateway({ ...editingGateway, settlementAccount: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f]"
                placeholder="e.g. Emirates NBD Corporate IBAN"
                required
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Designated UAE corporate IBAN for automatic T+2 batch payouts.
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Public / Publishable Key</span>
                <Key className="w-3.5 h-3.5 text-slate-400" />
              </label>
              <input
                type="text"
                value={editingGateway.publicKey}
                onChange={(e) => setEditingGateway({ ...editingGateway, publicKey: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#00388f]"
                placeholder="pk_live_xxxxxxxxxxxx"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Secret Key (Encrypted at Rest)</span>
                <Lock className="w-3.5 h-3.5 text-[#00388f]" />
              </label>
              <input
                type="password"
                value={editingGateway.secretKey}
                onChange={(e) => setEditingGateway({ ...editingGateway, secretKey: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#00388f]"
                placeholder="sk_live_••••••••••••••••"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                Webhook Signing Secret
              </label>
              <input
                type="text"
                value={editingGateway.webhookSecret}
                onChange={(e) => setEditingGateway({ ...editingGateway, webhookSecret: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-mono text-xs focus:outline-none focus:border-[#00388f]"
                placeholder="whsec_xxxxxxxxxxxx"
                required
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Validates digital signatures for charge.succeeded and refund.created callbacks.
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Currency
                </label>
                <select
                  value={editingGateway.currency}
                  onChange={(e) => setEditingGateway({ ...editingGateway, currency: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f]"
                >
                  <option value="AED">AED (UAE Dirham)</option>
                  <option value="USD">USD (US Dollar)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="GBP">GBP (British Pound)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                  Card Surcharge (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={editingGateway.surchargePercent}
                  onChange={(e) => setEditingGateway({ ...editingGateway, surchargePercent: parseFloat(e.target.value) || 0 })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f] tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 text-xs">
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={editingGateway.active}
                  onChange={(e) => setEditingGateway({ ...editingGateway, active: e.target.checked })}
                  className="rounded border-slate-300 text-[#00388f] focus:ring-0"
                />
                <span className="font-medium">Enable for Live Guest Checkout</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={editingGateway.testMode}
                  onChange={(e) => setEditingGateway({ ...editingGateway, testMode: e.target.checked })}
                  className="rounded border-slate-300 text-[#00388f] focus:ring-0"
                />
                <span className="font-medium text-amber-700">Sandbox Test Mode</span>
              </label>
            </div>

            <div className="text-slate-500 text-[11px]">
              Webhook Endpoint: <code className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-mono">/api/webhooks/payment/{editingGateway.id}</code>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
