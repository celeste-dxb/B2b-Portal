import React, { useState } from 'react';
import { Briefcase, Lock, Mail, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';

interface B2BLoginViewProps {
  onNavigate: (route: string) => void;
}

export const B2BLoginView: React.FC<B2BLoginViewProps> = ({ onNavigate }) => {
  const { authenticateWithCredentials, whiteLabel } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const [email, setEmail] = useState('agent@emiratesvoyages.com');
  const [password, setPassword] = useState('partner2026!');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const result = await authenticateWithCredentials('b2b_partner', email, password);
    if (!result.ok) {
      setErrorMsg(result.error || 'Invalid B2B partner credentials.');
      return;
    }
    notifySuccess('Signed in to B2B Partner Portal.', 'Authorized');
    onNavigate('admin');
  };

  const handleFillApproved = () => {
    setEmail('agent@emiratesvoyages.com');
    setPassword('partner2026!');
    setErrorMsg(null);
    notifyInfo('Approved B2B agent credentials autofilled.', 'Autofilled');
  };

  const handleFillPending = () => {
    setEmail('booking@gulfescape.ae');
    setPassword('partner2026!');
    setErrorMsg(null);
    notifyInfo('Pending review agent credentials autofilled.', 'Autofilled');
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 relative font-sans">
      {/* URL Banner indicator */}
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/login/b2b</code>
      </div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[12px] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
            Wholesale Travel Agency Access
          </span>
          <h1 className="text-2xl font-bold text-slate-900">B2B Partner Portal</h1>
          <p className="text-xs text-slate-500">
            Log in to book net wholesale rates, manage credit line quotas, and issue instant client tickets.
          </p>
        </div>

        {/* Demo Accounts */}
        <div className="space-y-2">
          <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 block font-bold">
            Quick Demo Accounts:
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleFillApproved}
              className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 hover:border-[#0047b3] text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[#0047b3] font-bold text-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approved Agent</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">Emirates Voyages</p>
            </button>

            <button
              type="button"
              onClick={handleFillPending}
              className="p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 hover:border-amber-500 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs">
                <span>Pending Review</span>
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">Gulf Escape Travel</p>
            </button>
          </div>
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
              Agency Username or Email
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Account Password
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

          <button
            type="submit"
            className="w-full py-3 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-[8px] text-xs tracking-wide uppercase transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Sign In to B2B Wholesaler Engine</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Register CTA */}
        <div className="p-4 rounded-[8px] bg-slate-50 border border-slate-200 text-center space-y-2">
          <span className="text-xs text-slate-700 block font-semibold">Not registered as a B2B partner yet?</span>
          <p className="text-[11px] text-slate-500">
            Register your travel agency, receive wholesale rates up to 25% off, and access direct booking APIs.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('register/b2b')}
            className="w-full py-2 bg-white hover:bg-slate-100 text-[#0047b3] font-semibold rounded-[8px] text-xs transition border border-blue-200 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Go to B2B Partner Registration Form</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Back Link */}
        <div className="text-center pt-2">
          <button
            onClick={() => onNavigate('storefront')}
            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {whiteLabel.portalName || 'Celeste Holidays'} Website</span>
          </button>
        </div>
      </div>
    </div>
  );
};
