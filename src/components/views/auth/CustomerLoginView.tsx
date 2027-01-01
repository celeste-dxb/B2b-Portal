import React, { useState } from 'react';
import { Lock, Mail, ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';

interface CustomerLoginViewProps {
  onNavigate: (route: string) => void;
}

export const CustomerLoginView: React.FC<CustomerLoginViewProps> = ({ onNavigate }) => {
  const { authenticateWithCredentials, whiteLabel } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const [email, setEmail] = useState('sarah.jenkins@gmail.com');
  const [password, setPassword] = useState('customer2026!');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const result = await authenticateWithCredentials('b2c_customer', email, password);
    if (!result.ok) {
      setErrorMsg(result.error || 'Invalid email/username or password.');
      return;
    }
    notifySuccess('Signed in to Guest Portal.', 'Welcome Back');
    onNavigate('user/portal');
  };

  const handleFillDemo = () => {
    setEmail('sarah.jenkins@gmail.com');
    setPassword('customer2026!');
    setErrorMsg(null);
    notifyInfo('Demo guest credentials autofilled.', 'Autofilled');
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 relative font-sans">
      {/* URL Banner indicator */}
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/login/user</code>
      </div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[12px] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
            Guest & Client Account
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Guest Sign In</h1>
          <p className="text-xs text-slate-500">
            Access your bookings, modify departure dates, download PDF tickets, and share tour reviews.
          </p>
        </div>

        {/* Demo Account Filler */}
        <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-[8px] flex items-center justify-between text-xs">
          <div>
            <span className="font-bold text-[#0047b3] block">Demo Guest Account</span>
            <span className="text-[11px] text-slate-600 font-mono">sarah.jenkins@gmail.com</span>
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
              Username or Email Address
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
              Password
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
            <span>Sign In to Guest Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* New Guest Register */}
        <div className="text-center pt-2 space-y-2">
          <p className="text-xs text-slate-500">
            Don&apos;t have an account yet?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register/user')}
              className="text-[#0047b3] font-bold hover:underline cursor-pointer"
            >
              Create Guest Account
            </button>
          </p>

          <div>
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
    </div>
  );
};
