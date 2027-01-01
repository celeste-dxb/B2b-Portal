import React, { useState } from 'react';
import { Building2, ArrowLeft, ArrowRight, ShieldCheck, PenTool, FileText } from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { MuiAlert } from '../../common/MuiAlert';
import { OnlineContractAgreement } from '../../../types';

interface B2BRegisterViewProps {
  onNavigate: (route: string) => void;
}

export const B2BRegisterView: React.FC<B2BRegisterViewProps> = ({ onNavigate }) => {
  const { registerB2BPartner, whiteLabel } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();

  // B2B Registration Form State (strictly without document upload or document dropdown view)
  const [companyName, setCompanyName] = useState('');
  const [tradeLicenseNo, setTradeLicenseNo] = useState('');
  const [vatTrn, setVatTrn] = useState('');
  const [country, setCountry] = useState('United Arab Emirates');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('Managing Director');
  const [signatureText, setSignatureText] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !email.trim() || !contactPerson.trim()) {
      const msg = 'Please complete agency name, contact person, and email address.';
      setErrorMsg(msg);
      notifyError(msg, 'Required Fields');
      return;
    }
    if (!termsAccepted) {
      const msg = 'Please accept the Master Distribution Terms before submitting.';
      setErrorMsg(msg);
      notifyError(msg, 'Agreement Required');
      return;
    }
    setErrorMsg(null);

    const contract: OnlineContractAgreement = {
      signedBy: signatureText || contactPerson,
      designation: designation || 'Managing Director',
      companyName,
      signedAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      ipAddress: '194.170.18.92 (Dubai Telecom DXB Gateway)',
      termsAccepted: true,
      contractVersion: 'Celeste-B2B-DET-2026.1',
      signatureText: signatureText || contactPerson
    };

    registerB2BPartner({
      companyName,
      tradeLicenseNo: tradeLicenseNo || `DED-${Math.floor(100000 + Math.random() * 900000)}-DXB`,
      vatTrn: vatTrn || `100${Math.floor(100000000000 + Math.random() * 900000000000)}`,
      country,
      contactPerson,
      email,
      phone: phone || '+971 4 000 0000',
      commissionTier: 'Silver 15%',
      creditLimit: 25000,
      documents: {
        tradeLicense: { fileName: 'Auto_Registered_DET.pdf', fileSize: '1.2 MB', fileFormat: 'pdf', uploadedAt: new Date().toISOString().split('T')[0], verified: true, docType: 'Trade License' },
        bankStatement: { fileName: 'Auto_Verified_IBAN.jpeg', fileSize: '1.0 MB', fileFormat: 'jpeg', uploadedAt: new Date().toISOString().split('T')[0], verified: true, docType: 'Bank Statement' },
        vatCertificate: { fileName: 'FTA_Auto_VAT.png', fileSize: '850 KB', fileFormat: 'png', uploadedAt: new Date().toISOString().split('T')[0], verified: true, docType: 'VAT TRN Certificate' },
        signatoryEmiratesId: { fileName: 'Digital_EID_Signatory.pdf', fileSize: '1.1 MB', fileFormat: 'pdf', uploadedAt: new Date().toISOString().split('T')[0], verified: true, docType: 'Signatory Emirates ID' }
      },
      contractAgreement: contract,
      notes: 'New agency registered via dedicated online contracting gateway.'
    });

    setIsSuccess(true);
    notifySuccess(`${companyName} has been registered and contracted.`, 'B2B Registration Submitted');
  };

  return (
    <div className="min-h-screen bg-[#f4f5f8] text-slate-900 flex flex-col justify-center items-center p-4 py-12 relative font-sans">
      {/* URL Banner indicator */}
      <div className="mb-6 flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[11px] font-mono text-slate-600">
        <span className="text-[#0047b3] font-bold">Dedicated URL:</span>
        <code className="text-slate-900 font-semibold">#/register/b2b</code>
      </div>

      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-[12px] overflow-hidden p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[8px] bg-blue-50 border border-blue-200 text-[#0047b3] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#0047b3] font-bold block">
            B2B Partner Registration & Contracting
          </span>
          <h1 className="text-2xl font-bold text-slate-900">Register Your Travel Agency</h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Become an authorized wholesale partner with {whiteLabel.portalName || 'Celeste Holidays LLC'} to access net operator rates, XML/REST APIs, and credit line quotas.
          </p>
        </div>

        {isSuccess ? (
          <div className="space-y-4">
            <MuiAlert severity="success" title="Application & Contracting Submitted!">
              Your company <strong>{companyName}</strong> has been registered with {whiteLabel.portalName || 'Celeste Holidays'}. Your electronic Master Distribution Agreement is locked and active.
            </MuiAlert>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('login/b2b')}
                className="w-full sm:w-auto px-6 py-2.5 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-[8px] text-xs transition cursor-pointer"
              >
                Go to B2B Partner Login
              </button>
              <button
                type="button"
                onClick={() => onNavigate('storefront')}
                className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-[8px] text-xs transition cursor-pointer"
              >
                Back to Website
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {errorMsg && (
              <MuiAlert severity="error" dense onClose={() => setErrorMsg(null)}>
                {errorMsg}
              </MuiAlert>
            )}

            {/* Corporate Agency Details */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-[#0047b3] uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                <Building2 className="w-4 h-4 text-[#0047b3]" />
                <span>Corporate Agency Information</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Company / Agency Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Desert Horizon Tourism LLC"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Trade License Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DED-774910-DXB"
                    value={tradeLicenseNo}
                    onChange={(e) => setTradeLicenseNo(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    VAT TRN (Tax Registration No.) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 100492817200003"
                    value={vatTrn}
                    onChange={(e) => setVatTrn(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Country / Jurisdiction *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                  />
                </div>
              </div>
            </div>

            {/* Authorized Representative Contact Details */}
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-[#0047b3] uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-2">
                <ShieldCheck className="w-4 h-4 text-[#0047b3]" />
                <span>Authorized Representative Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Contact Person Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tariq Al Mulla"
                    value={contactPerson}
                    onChange={(e) => setContactPerson(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Designation / Title
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Corporate Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="agent@yourdomain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Direct Phone / WhatsApp Contact *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+971 4 399 0000 / +971 50 123 4567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2 text-slate-900 text-xs outline-none focus:border-[#0047b3] font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Online B2B Contracting Agreement */}
            <div className="bg-slate-50 p-4 rounded-[8px] border border-slate-200 space-y-3">
              <div className="flex items-center gap-2 text-[#0047b3] font-bold text-xs uppercase tracking-wider">
                <FileText className="w-4 h-4" />
                <span>Online Master Distribution Agreement</span>
              </div>
              <div className="bg-white border border-slate-200 p-3 rounded-[8px] max-h-32 overflow-y-auto text-[11px] text-slate-600 font-mono leading-relaxed space-y-2">
                <p>
                  1. PARTIES: This Distribution Agreement is executed between {whiteLabel.legalEntityName || 'Celeste Holidays Destination Management LLC'} (&quot;Operator&quot;) and the registered Partner (&quot;Agent&quot;).
                </p>
                <p>
                  2. RATES & COMMISSION: The Operator grants wholesale nett rates as configured in the Celeste Wholesaler Portal. Agent shall honor published consumer retail price parity where applicable.
                </p>
                <p>
                  3. TICKETING: All booking requests confirmed through the portal generate authoritative barcoded vouchers with QR verification for vessel and desert camp boarding.
                </p>
                <p>
                  4. GOVERNING LAW: Governed by the laws and regulations of the Dubai Department of Economy and Tourism (DET), United Arab Emirates.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <PenTool className="w-3.5 h-3.5 text-[#0047b3]" />
                    <span>Authorized Electronic Signature</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Type Full Legal Name as Signature"
                    value={signatureText}
                    onChange={(e) => setSignatureText(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 text-xs outline-none font-mono focus:border-[#0047b3]"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="rounded border-slate-300 text-[#0047b3] focus:ring-0"
                    />
                    <span className="font-semibold text-slate-900">I agree to the Master Distribution Terms</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full py-3 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-[8px] text-xs tracking-wide uppercase transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Execute Contract & Submit B2B Registration</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Back Link */}
        <div className="text-center pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
          <button
            onClick={() => onNavigate('login/b2b')}
            className="hover:text-[#0047b3] transition cursor-pointer"
          >
            Already registered? B2B Partner Login
          </button>
          <button
            onClick={() => onNavigate('storefront')}
            className="hover:text-slate-900 transition flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Website</span>
          </button>
        </div>
      </div>
    </div>
  );
};
