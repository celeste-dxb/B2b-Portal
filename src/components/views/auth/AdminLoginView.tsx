import React, { useState } from 'react';
import { Shield, Lock, Mail, ArrowLeft, KeyRound } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';

interface AdminLoginViewProps {
  onNavigate: (route: string) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onNavigate }) => {
  const { authenticateWithCredentials, whiteLabel } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const [email, setEmail] = useState('admin@celesteholidays.com');
  const [password, setPassword] = useState('celeste2026!');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await authenticateWithCredentials('super_admin', email, password);
      if (!result.ok) {
        setErrorMsg(result.error || 'Invalid Super Admin credentials.');
        return;
      }
      notifySuccess('Signed in to Super Admin Console.', 'Authorized');
      onNavigate('admin');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@celesteholidays.com');
    setPassword('celeste2026!');
    setErrorMsg(null);
    notifyInfo('Demo Super Admin credentials autofilled.', 'Autofilled');
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 relative font-sans">
      {/* URL Banner indicator */}
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/login/admin</code>
      </div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[12px] p-8 space-y-6">
        {/* Top Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
            Executive Security Clearance
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Super Admin Console</h1>
          <p className="text-xs text-slate-500">
            Full enterprise administrative access to {whiteLabel.portalName || 'Celeste Holidays LLC'} operations, catalog, and finances.
          </p>
        </div>

        {/* Demo Credentials Quick Fill */}
        <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-[8px] flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-[#0047b3] block">Super Admin Demo Account</span>
            <span className="text-[11px] text-slate-600 font-mono">admin@celesteholidays.com</span>
          </div>
          <button
            type="button"
            onClick={handleFillDemo}
            className="px-3 py-1.5 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-[8px] text-xs transition cursor-pointer"
          >
            Autofill
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Username or Corporate Email
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin or admin@celesteholidays.com"
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Master Password
            </label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-[#0047b3] focus:ring-0"
              />
              <span>Remember 30 days</span>
            </label>
            <span className="text-[#0047b3] text-xs font-semibold">2FA Enforced</span>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[#0047b3] hover:bg-[#003b99] disabled:opacity-60 text-white font-semibold rounded-[8px] text-xs tracking-wide uppercase transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{isSubmitting ? 'Verifying...' : 'Authorize & Access Admin Console'}</span>
          </button>
        </form>

        {/* Alternate Portals Links */}
        <div className="pt-4 border-t border-slate-100 space-y-2 text-center text-xs">
          <span className="text-slate-400 text-[11px] block">Looking for other portals?</span>
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-600">
            <button
              onClick={() => onNavigate('login/staff')}
              className="hover:text-[#0047b3] transition cursor-pointer"
            >
              Staff Login
            </button>
            <span className="text-slate-300">•</span>
            <button
              onClick={() => onNavigate('login/b2b')}
              className="hover:text-[#0047b3] transition cursor-pointer"
            >
              B2B Partner Login
            </button>
            <span className="text-slate-300">•</span>
            <button
              onClick={() => onNavigate('login/user')}
              className="hover:text-[#0047b3] transition cursor-pointer"
            >
              Customer Login
            </button>
          </div>
        </div>

        {/* Back to Home Website */}
        <div className="pt-2 text-center">
          <button
            onClick={() => onNavigate('storefront')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to {whiteLabel.portalName || 'Celeste Holidays'} Website</span>
          </button>
        </div>
      </div>
    </div>
  );
};
