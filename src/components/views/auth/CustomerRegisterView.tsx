import React, { useState } from 'react';
import { User, Lock, Mail, Phone, ArrowLeft, ArrowRight, Compass } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { MuiAlert } from '../../common/MuiAlert';

interface CustomerRegisterViewProps {
  onNavigate: (route: string) => void;
}

export const CustomerRegisterView: React.FC<CustomerRegisterViewProps> = ({ onNavigate }) => {
  const { addUser, loginAs, whiteLabel } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState('United Kingdom');
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password.trim()) {
      const msg = 'Please fill in your name, email address, and password.';
      setErrorMsg(msg);
      notifyError(msg, 'Required Fields');
      return;
    }
    setErrorMsg(null);

    const newUser = {
      id: `user-customer-${Date.now()}`,
      name: name.trim(),
      username: email.trim().split('@')[0]?.toLowerCase() || `guest${Date.now()}`,
      email: email.trim(),
      role: 'b2c_customer' as const,
      allowedModules: ['b2c_storefront'] as any,
      active: true
    };

    const result = await addUser(newUser, password);
    if (!result.ok) {
      const msg = result.error || 'Unable to register account.';
      setErrorMsg(msg);
      notifyError(msg, 'Registration Error');
      return;
    }
    loginAs('b2c_customer', email);
    setIsSuccess(true);
    notifySuccess(`Welcome ${name.trim()}! Guest account created.`, 'Account Created');
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 py-12 relative font-sans">
      {/* URL Banner indicator */}
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/register/user</code>
      </div>

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-[12px] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Compass className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
            Guest Membership
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Create Guest Account</h1>
          <p className="text-xs text-slate-500">
            Sign up to manage reservations, download mobile PDF tickets, modify bookings, and write tour reviews.
          </p>
        </div>

        {isSuccess ? (
          <div className="space-y-4">
            <MuiAlert severity="success" title={`Welcome, ${name}!`}>
              Your guest account has been created. You can now manage your tour reservations and download boarding passes.
            </MuiAlert>
            <button
              type="button"
              onClick={() => onNavigate('user/portal')}
              className="w-full py-2.5 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-[8px] text-xs transition cursor-pointer"
            >
              Go to My Bookings Portal
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <MuiAlert severity="error" dense onClose={() => setErrorMsg(null)}>
                {errorMsg}
              </MuiAlert>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Full Name *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Sarah Jenkins"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Email Address *
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="sarah.jenkins@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Mobile / WhatsApp
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    placeholder="+971 50 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-9 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                  />
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Residence Country
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2.5 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                >
                  <option value="United Arab Emirates">UAE</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                  <option value="Germany">Germany</option>
                  <option value="India">India</option>
                  <option value="Saudi Arabia">Saudi Arabia</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••••••"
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
              <span>Create Account & Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="text-center pt-2 space-y-2">
          <p className="text-xs text-slate-500">
            Already have an account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('login/user')}
              className="text-[#0047b3] font-bold hover:underline cursor-pointer"
            >
              Sign In Here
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
