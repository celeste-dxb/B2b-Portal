import React, { useMemo, useState } from 'react';
import { Users, Lock, UserCheck, ArrowLeft, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { User } from '../../../types';
import { getStaffRoleDisplayLabel } from '../../../utils/tableAllocation';

interface StaffLoginViewProps {
  onNavigate: (route: string) => void;
}

export const StaffLoginView: React.FC<StaffLoginViewProps> = ({ onNavigate }) => {
  const { users, authenticateWithCredentials, whiteLabel } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();

  const staffMembers = useMemo(
    () => users.filter((u) => u.role === 'staff'),
    [users]
  );

  const initialStaff = staffMembers[0];
  const [selectedStaffId, setSelectedStaffId] = useState<string>(initialStaff?.id || '');
  const [identifier, setIdentifier] = useState<string>(
    initialStaff?.username || initialStaff?.email || 'kareem.res'
  );
  const [password, setPassword] = useState<string>(
    initialStaff?.passwordHash ? '' : 'staff2026!'
  );
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedStaff = useMemo(
    () => staffMembers.find((s) => s.id === selectedStaffId),
    [staffMembers, selectedStaffId]
  );

  const handleSelectStaff = (staff: User) => {
    setSelectedStaffId(staff.id);
    setIdentifier(staff.username || staff.email);
    setPassword(staff.passwordHash ? '' : 'staff2026!');
    setErrorMsg(null);
    notifyInfo(
      staff.passwordHash
        ? `${staff.name} (@${staff.username || staff.email}) selected — enter custom password.`
        : `${staff.name} (@${staff.username || staff.email}) selected.`,
      'Staff Selected'
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const result = await authenticateWithCredentials('staff', identifier, password);
      if (!result.ok || !result.user) {
        setErrorMsg(result.error || 'Invalid staff credentials.');
        return;
      }
      notifySuccess(
        `Signed in as ${result.user.name} (${(result.user.department || 'staff').toUpperCase()}).`,
        'Staff Authorized'
      );
      onNavigate('admin');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 relative font-sans">
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/login/staff</code>
      </div>

      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-[12px] p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-semibold text-[#0047b3] block">
            Departmental Staff Portal
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Staff Operational Access</h1>
          <p className="text-xs text-slate-500">
            Sign in using your assigned portal username or work email at{' '}
            {whiteLabel.portalName || 'Celeste Holidays LLC'}.
          </p>
        </div>

        {/* Live Staff Profiles */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700">
            Select Staff Account
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-0.5">
            {staffMembers.map((staff) => {
              const isSelected = selectedStaffId === staff.id;
              return (
                <button
                  key={staff.id}
                  type="button"
                  onClick={() => handleSelectStaff(staff)}
                  className={`p-2.5 rounded-[8px] border text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 border-[#0047b3] text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-slate-900 truncate">{staff.name}</span>
                    <span className="text-[10px] font-mono text-[#0047b3] shrink-0">
                      {getStaffRoleDisplayLabel(staff.department).replace(' Staff', '')}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5 truncate">
                    @{staff.username || staff.email.split('@')[0]} · {staff.email}
                  </p>
                  {!staff.active && (
                    <span className="text-[10px] text-rose-700 font-semibold block mt-0.5">
                      Deactivated
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {errorMsg && (
            <div className="p-3 rounded-[8px] bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Username or Work Email
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. kareem.res or reservations@celesteholidays.com"
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
              />
              <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700">Password</label>
              {selectedStaff?.passwordHash && (
                <span className="text-[11px] text-[#0047b3] font-medium">
                  Custom Admin-set password active
                </span>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  selectedStaff?.passwordHash ? 'Enter updated staff password' : 'Enter password'
                }
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 pl-10 pr-10 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[#0047b3] hover:bg-[#003b99] disabled:opacity-60 text-white font-semibold rounded-[8px] text-xs tracking-wide transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{isSubmitting ? 'Verifying Credentials...' : 'Sign In to Staff Portal'}</span>
          </button>
        </form>

        {/* Quick Nav Links */}
        <div className="pt-4 border-t border-slate-100 space-y-2 text-center text-xs">
          <div className="flex flex-wrap items-center justify-center gap-3 text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('login/admin')}
              className="hover:text-[#0047b3] transition cursor-pointer"
            >
              Super Admin Login
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
              onClick={() => onNavigate('login/b2b')}
              className="hover:text-[#0047b3] transition cursor-pointer"
            >
              B2B Partner Login
            </button>
            <span className="text-slate-300">•</span>
            <button
              type="button"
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
            type="button"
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
