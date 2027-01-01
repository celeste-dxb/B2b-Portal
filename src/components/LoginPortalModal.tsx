import React, { useState } from 'react';
import {
  X,
  Shield,
  Briefcase,
  Users,
  Building2,
  Lock,
  Mail,
  FileUp,
  Sparkles,
  ArrowRight,
  PenTool,
  FileText,
  Upload
} from 'lucide-react';
import { useCeleste } from '../context/CelesteContext';
import { useNotification } from '../context/NotificationContext';
import { MuiAlert } from './common/MuiAlert';
import { UserRole, StaffDepartment, OnlineContractAgreement } from '../types';

interface LoginPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'super_admin' | 'b2b_partner' | 'staff' | 'register_b2b';
}

export const LoginPortalModal: React.FC<LoginPortalModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'super_admin'
}) => {
  const { users, authenticateWithCredentials, registerB2BPartner, b2bPartners, whiteLabel } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();

  const [activeTab, setActiveTab] = useState<'super_admin' | 'b2b_partner' | 'staff' | 'register_b2b'>(initialTab);

  // Form states
  const [email, setEmail] = useState('admin@celesteholidays.com');
  const [password, setPassword] = useState('celeste2026!');
  const [selectedStaffDept, setSelectedStaffDept] = useState<StaffDepartment>('reservations');
  const [loginError, setLoginError] = useState<string | null>(null);

  // B2B Registration Form state
  const [b2bCompanyName, setB2bCompanyName] = useState('');
  const [b2bTradeLicenseNo, setB2bTradeLicenseNo] = useState('');
  const [b2bVatTrn, setB2bVatTrn] = useState('');
  const [b2bCountry, setB2bCountry] = useState('United Arab Emirates');
  const [b2bContactPerson, setB2bContactPerson] = useState('');
  const [b2bEmail, setB2bEmail] = useState('');
  const [b2bPhone, setB2bPhone] = useState('');
  const [regSuccessMsg, setRegSuccessMsg] = useState('');
  const [regErrorMsg, setRegErrorMsg] = useState<string | null>(null);

  // Multi-format file upload states (JPEG, PNG, PDF) (Requirement 8)
  const [tradeLicenseDoc, setTradeLicenseDoc] = useState({ name: 'Trade_License_DET_Dubai.pdf', format: 'pdf' as const, size: '2.4 MB' });
  const [bankDoc, setBankDoc] = useState({ name: 'Corporate_IBAN_Letter.jpeg', format: 'jpeg' as const, size: '1.8 MB' });
  const [vatDoc, setVatDoc] = useState({ name: 'FTA_TRN_Certificate.png', format: 'png' as const, size: '940 KB' });
  const [eidDoc, setEidDoc] = useState({ name: 'Signatory_Emirates_ID_Front_Back.pdf', format: 'pdf' as const, size: '1.5 MB' });

  // Online Contracting Module State (Requirement 9)
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [signatureText, setSignatureText] = useState('');
  const [designation, setDesignation] = useState('Managing Director');

  if (!isOpen) return null;

  const staffUsers = users.filter((u) => u.role === 'staff');

  // Quick preset autofills
  const fillSuperAdmin = () => {
    setEmail('admin@celesteholidays.com');
    setPassword('celeste2026!');
    setLoginError(null);
  };

  const fillApprovedB2B = () => {
    setEmail('agent@emiratesvoyages.com');
    setPassword('partner2026!');
    setLoginError(null);
  };

  const fillPendingB2B = () => {
    setEmail('booking@gulfescape.ae');
    setPassword('partner2026!');
    setLoginError(null);
  };

  const fillStaff = (dept: StaffDepartment) => {
    setSelectedStaffDept(dept);
    const liveStaff = staffUsers.find((u) => u.department === dept);
    if (liveStaff) {
      setEmail(liveStaff.username || liveStaff.email);
      setPassword(liveStaff.passwordHash ? '' : 'staff2026!');
    } else {
      setEmail(`${dept}@celesteholidays.com`);
      setPassword('staff2026!');
    }
    setLoginError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const targetRole: UserRole =
      activeTab === 'super_admin'
        ? 'super_admin'
        : activeTab === 'b2b_partner'
        ? 'b2b_partner'
        : 'staff';

    const result = await authenticateWithCredentials(targetRole, email, password);
    if (!result.ok || !result.user) {
      const msg = result.error || 'Invalid username/email or password.';
      setLoginError(msg);
      notifyError('Authentication failed', msg);
      return;
    }

    notifySuccess('Signed in', `Signed in as ${result.user.name} (@${result.user.username || result.user.email}).`);
    onClose();
  };

  const handleRegisterB2B = (e: React.FormEvent) => {
    e.preventDefault();
    if (!b2bCompanyName || !b2bEmail || !b2bContactPerson) {
      const msg = 'Please fill out all required agency information.';
      setRegErrorMsg(msg);
      notifyError('Incomplete form', msg);
      return;
    }

    if (!termsAccepted) {
      const msg = 'Please accept the online B2B contracting agreement to proceed with registration.';
      setRegErrorMsg(msg);
      notifyError('Agreement required', msg);
      return;
    }
    setRegErrorMsg(null);

    const contract: OnlineContractAgreement = {
      signedBy: signatureText || b2bContactPerson,
      designation: designation || 'Managing Director',
      companyName: b2bCompanyName,
      signedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      ipAddress: '194.170.18.92 (Dubai DXB Gateway)',
      termsAccepted: true,
      contractVersion: 'Celeste-B2B-DET-2026.1',
      signatureText: signatureText || b2bContactPerson
    };

    const newPartner = registerB2BPartner({
      companyName: b2bCompanyName,
      tradeLicenseNo: b2bTradeLicenseNo || `DED-${Math.floor(100000 + Math.random() * 900000)}-DXB`,
      vatTrn: b2bVatTrn || `100${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      country: b2bCountry,
      contactPerson: b2bContactPerson,
      email: b2bEmail,
      phone: b2bPhone || '+971 4 000 0000',
      commissionTier: 'Silver 15%',
      creditLimit: 25000,
      documents: {
        tradeLicense: {
          fileName: tradeLicenseDoc.name,
          fileSize: tradeLicenseDoc.size,
          fileFormat: tradeLicenseDoc.format,
          uploadedAt: new Date().toISOString().split('T')[0],
          verified: false,
          docType: 'Trade License'
        },
        bankStatement: {
          fileName: bankDoc.name,
          fileSize: bankDoc.size,
          fileFormat: bankDoc.format,
          uploadedAt: new Date().toISOString().split('T')[0],
          verified: false,
          docType: 'Bank Statement'
        },
        vatCertificate: {
          fileName: vatDoc.name,
          fileSize: vatDoc.size,
          fileFormat: vatDoc.format,
          uploadedAt: new Date().toISOString().split('T')[0],
          verified: false,
          docType: 'VAT TRN Certificate'
        },
        signatoryEmiratesId: {
          fileName: eidDoc.name,
          fileSize: eidDoc.size,
          fileFormat: eidDoc.format,
          uploadedAt: new Date().toISOString().split('T')[0],
          verified: false,
          docType: 'Signatory Emirates ID'
        }
      },
      contractAgreement: contract,
      notes: 'New agency registered via portal with signed B2B Contracting Agreement and KYC documents.'
    });

    const successCopy = `Registration & Contracting Agreement for "${b2bCompanyName}" submitted successfully! Celeste Holidays Super Admin will inspect your uploaded Trade License, VAT certificate, and execute your credit facility. You can also sign in to test the session.`;
    setRegSuccessMsg(successCopy);
    notifySuccess('B2B application submitted', `Contracting agreement submitted for "${b2bCompanyName}".`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative bg-white border border-slate-200 text-slate-800 w-full max-w-2xl rounded-[12px] m3-elevation-3 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
              {whiteLabel.portalName || 'Celeste Holidays LLC'} Security Access
            </span>
            <h2 className="text-xl font-bold font-display text-slate-900">
              Authentication & B2B Contracting Gateway
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigator */}
        <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('super_admin')}
            className={`py-3 px-2 font-bold flex flex-col items-center gap-1 border-b-2 transition-all cursor-pointer ${
              activeTab === 'super_admin'
                ? 'border-[#0047b3] text-[#0047b3] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Shield className="w-4 h-4 text-[#0047b3]" />
            <span className="text-[11px]">Super Admin</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('b2b_partner')}
            className={`py-3 px-2 font-bold flex flex-col items-center gap-1 border-b-2 transition-all cursor-pointer ${
              activeTab === 'b2b_partner'
                ? 'border-[#0047b3] text-[#0047b3] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4 text-[#0047b3]" />
            <span className="text-[11px]">B2B Partner</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`py-3 px-2 font-bold flex flex-col items-center gap-1 border-b-2 transition-all cursor-pointer ${
              activeTab === 'staff'
                ? 'border-[#0047b3] text-[#0047b3] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4 text-[#0047b3]" />
            <span className="text-[11px]">Staff / Modules</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('register_b2b')}
            className={`py-3 px-2 font-bold flex flex-col items-center gap-1 border-b-2 transition-all cursor-pointer ${
              activeTab === 'register_b2b'
                ? 'border-[#0047b3] text-[#0047b3] bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4 text-[#0047b3]" />
            <span className="text-[11px]">B2B Registration</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 text-xs flex-1">
          {/* TAB 1: Super Admin Login */}
          {activeTab === 'super_admin' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-blue-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#0047b3]" />
                  <span>Super Admin Master Control</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Full administrative permissions to configure products, manage inventory, audit KYC documents, assign custom wholesale rates, and oversee all OTA channels.
                </p>
              </div>

              {/* Demo Credentials Pill */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 uppercase font-mono block">Demo Super Admin Credentials</span>
                  <span className="font-mono text-slate-900 font-semibold">admin@celesteholidays.com / celeste2026!</span>
                </div>
                <button
                  type="button"
                  onClick={fillSuperAdmin}
                  className="px-2.5 py-1 text-[11px] font-bold text-white bg-[#0047b3] hover:bg-[#003b99] rounded-lg transition-colors cursor-pointer"
                >
                  Autofill Demo
                </button>
              </div>

              {loginError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Username or Email Address</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Password</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Lock className="w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-xs font-bold text-white bg-[#0047b3] hover:bg-[#003b99] rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter Super Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* TAB 2: B2B Partner Login */}
          {activeTab === 'b2b_partner' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-blue-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#0047b3]" />
                  <span>Registered B2B Partner Portal</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Access contracted wholesale net pricing, book excursions directly on credit line facility, and view agent vouchers.
                </p>
              </div>

              {/* Demo Quick Select Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={fillApprovedB2B}
                  className="bg-white border border-slate-300 p-2.5 rounded-xl text-left hover:border-[#0047b3] transition-colors cursor-pointer shadow-sm"
                >
                  <span className="font-bold text-[#0047b3] block">Emirates Voyages (Approved)</span>
                  <span className="text-[10px] text-slate-500 font-mono">agent@emiratesvoyages.com</span>
                </button>

                <button
                  type="button"
                  onClick={fillPendingB2B}
                  className="bg-white border border-slate-300 p-2.5 rounded-xl text-left hover:border-[#0047b3] transition-colors cursor-pointer shadow-sm"
                >
                  <span className="font-bold text-slate-800 block">Gulf Escape (Pending KYC)</span>
                  <span className="text-[10px] text-slate-500 font-mono">booking@gulfescape.ae</span>
                </button>
              </div>

              {loginError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Agency Username or Email</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Password</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Lock className="w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-xs font-bold text-white bg-[#0047b3] hover:bg-[#003b99] rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Enter B2B Agent Portal</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('register_b2b')}
                  className="text-[#0047b3] hover:underline cursor-pointer font-medium"
                >
                  Not registered yet? Register New Agency & Sign Agreement →
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Staff & Sub-Users Login */}
          {activeTab === 'staff' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-blue-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#0047b3]" />
                  <span>Staff & Department Sub-Users (Role-Based Access)</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Each departmental user has restricted module access configured by the Super Admin.
                </p>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Select Staff Profile</label>
                <div className="grid grid-cols-2 gap-2">
                  {staffUsers.map((staff) => (
                    <button
                      key={staff.id}
                      type="button"
                      onClick={() => {
                        setSelectedStaffDept((staff.department || 'reservations') as StaffDepartment);
                        setEmail(staff.username || staff.email);
                        setPassword(staff.passwordHash ? '' : 'staff2026!');
                        setLoginError(null);
                      }}
                      className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        email.toLowerCase() === (staff.username || '').toLowerCase() ||
                        email.toLowerCase() === staff.email.toLowerCase()
                          ? 'bg-blue-50 border-[#0047b3] text-[#0047b3]'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      <span className="font-bold block text-xs truncate">{staff.name}</span>
                      <span className="text-[10px] font-mono text-slate-500 truncate block">
                        @{staff.username || staff.email.split('@')[0]} · {staff.department || 'staff'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {loginError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-bold mb-1">Staff Username or Email</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Mail className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. kareem.res or reservations@celesteholidays.com"
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Password</label>
                <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus-within:border-[#0047b3]">
                  <Lock className="w-4 h-4 text-slate-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent outline-none font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-xs font-bold text-white bg-[#0047b3] hover:bg-[#003b99] rounded-lg transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Login to Department Console</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* TAB 4: B2B Partner Registration + Multi-Format Uploads + Contracting Module */}
          {activeTab === 'register_b2b' && (
            <form onSubmit={handleRegisterB2B} className="space-y-5">
              <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-blue-900">
                <p className="font-bold flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#0047b3]" />
                  <span>B2B Partner Registration, KYC & Contracting Module</span>
                </p>
                <p className="text-[11px] text-slate-600 mt-1">
                  Upload corporate verification documents in JPEG, PNG, or PDF format, and execute your online Master Distribution Agreement with electronic signature.
                </p>
              </div>

              {regSuccessMsg && (
                <MuiAlert severity="success" title="Application & Agreement Submitted" dense onClose={() => setRegSuccessMsg('')}>
                  {regSuccessMsg}
                </MuiAlert>
              )}

              {/* Agency Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Company / Agency Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Desert Horizon Tourism LLC"
                    value={b2bCompanyName}
                    onChange={(e) => setB2bCompanyName(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Trade License Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DED-774910-DXB"
                    value={b2bTradeLicenseNo}
                    onChange={(e) => setB2bTradeLicenseNo(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none font-mono focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">VAT TRN (Tax Registration No.) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 100492817200003"
                    value={b2bVatTrn}
                    onChange={(e) => setB2bVatTrn(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none font-mono focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Country / Jurisdiction *</label>
                  <input
                    type="text"
                    required
                    value={b2bCountry}
                    onChange={(e) => setB2bCountry(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Authorized Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rashed Al Mulla"
                    value={b2bContactPerson}
                    onChange={(e) => {
                      setB2bContactPerson(e.target.value);
                      if (!signatureText) setSignatureText(e.target.value);
                    }}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Corporate Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="agency@domain.com"
                    value={b2bEmail}
                    onChange={(e) => setB2bEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 outline-none font-mono focus:border-[#0047b3]"
                  />
                </div>
              </div>

              {/* Requirement 8: Multi-format Document Uploads (JPEG, PNG, PDF) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 block text-xs">
                    KYC Document Verification (Supports JPEG, PNG & PDF)
                  </span>
                  <span className="text-[10px] text-[#0047b3] font-mono font-medium">Max 15MB each</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  {/* Trade License */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">1. Commercial Trade License</span>
                      <select
                        value={tradeLicenseDoc.format}
                        onChange={(e) => setTradeLicenseDoc({ ...tradeLicenseDoc, format: e.target.value as any })}
                        className="bg-white text-[#0047b3] uppercase font-mono text-[10px] px-1.5 py-0.5 rounded border border-slate-300 font-bold"
                      >
                        <option value="pdf">PDF</option>
                        <option value="jpeg">JPEG</option>
                        <option value="png">PNG</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
                      <span className="truncate">{tradeLicenseDoc.name}</span>
                      <span className="text-[#0047b3] font-semibold">{tradeLicenseDoc.size}</span>
                    </div>
                  </div>

                  {/* Bank Account */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">2. Bank IBAN Letter</span>
                      <select
                        value={bankDoc.format}
                        onChange={(e) => setBankDoc({ ...bankDoc, format: e.target.value as any })}
                        className="bg-white text-[#0047b3] uppercase font-mono text-[10px] px-1.5 py-0.5 rounded border border-slate-300 font-bold"
                      >
                        <option value="jpeg">JPEG</option>
                        <option value="png">PNG</option>
                        <option value="pdf">PDF</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
                      <span className="truncate">{bankDoc.name}</span>
                      <span className="text-[#0047b3] font-semibold">{bankDoc.size}</span>
                    </div>
                  </div>

                  {/* VAT Cert */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">3. FTA VAT Certificate</span>
                      <select
                        value={vatDoc.format}
                        onChange={(e) => setVatDoc({ ...vatDoc, format: e.target.value as any })}
                        className="bg-white text-[#0047b3] uppercase font-mono text-[10px] px-1.5 py-0.5 rounded border border-slate-300 font-bold"
                      >
                        <option value="png">PNG</option>
                        <option value="pdf">PDF</option>
                        <option value="jpeg">JPEG</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
                      <span className="truncate">{vatDoc.name}</span>
                      <span className="text-[#0047b3] font-semibold">{vatDoc.size}</span>
                    </div>
                  </div>

                  {/* Signatory EID */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">4. Signatory Emirates ID</span>
                      <select
                        value={eidDoc.format}
                        onChange={(e) => setEidDoc({ ...eidDoc, format: e.target.value as any })}
                        className="bg-white text-[#0047b3] uppercase font-mono text-[10px] px-1.5 py-0.5 rounded border border-slate-300 font-bold"
                      >
                        <option value="pdf">PDF</option>
                        <option value="jpeg">JPEG</option>
                        <option value="png">PNG</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
                      <span className="truncate">{eidDoc.name}</span>
                      <span className="text-[#0047b3] font-semibold">{eidDoc.size}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Requirement 9: Online Contracting Module & Electronic Signature */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-[#0047b3] font-bold">
                  <PenTool className="w-4 h-4" />
                  <span>Online B2B Contracting Form & Master Distribution Agreement</span>
                </div>

                <div className="h-28 overflow-y-auto bg-white p-3 rounded-lg border border-slate-200 text-[11px] text-slate-600 leading-relaxed space-y-1 font-mono">
                  <p><strong>Article 1 — Agency Scope:</strong> {whiteLabel.legalEntityName || 'Celeste Holidays LLC'} grants the Registered B2B Agency non-exclusive distribution rights for luxury yacht cruises, safari excursions, and holiday suites in Dubai, UAE.</p>
                  <p><strong>Article 2 — Payment Terms & Credit Facility:</strong> Net wholesale rates are subject to 30-day settlement terms under the approved credit limit. Overdue invoices accrue 1.5% monthly late charges.</p>
                  <p><strong>Article 3 — Cancellation & Manifest Policies:</strong> Standard group bookings must be finalized 48 hours prior to vessel departure with exact guest manifest and dietary preferences.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Electronic Signature (Type Full Name) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. /Rashed Al Mulla/"
                      value={signatureText}
                      onChange={(e) => setSignatureText(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-[#0047b3] font-serif italic text-sm focus:border-[#0047b3]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">
                      Signatory Designation *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Managing Director"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-slate-900 focus:border-[#0047b3]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2 pt-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#0047b3] focus:ring-[#0047b3]"
                  />
                  <span className="text-[11px]">
                    I confirm that I am legally authorized to execute this agreement on behalf of <strong>{b2bCompanyName || 'our agency'}</strong>, and agree to the electronic contracting terms under UAE Federal Decree Law No. 46 of 2021 on Electronic Transactions.
                  </span>
                </label>
              </div>

              {regErrorMsg && (
                <MuiAlert severity="error" dense onClose={() => setRegErrorMsg(null)}>
                  {regErrorMsg}
                </MuiAlert>
              )}

              <button
                type="submit"
                className="w-full py-3 text-xs font-bold text-white bg-[#0047b3] hover:bg-[#003b99] rounded-xl transition-colors shadow flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Execute Agreement & Submit Application</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
