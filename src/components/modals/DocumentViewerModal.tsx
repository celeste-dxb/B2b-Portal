import React, { useState, useEffect } from 'react';
import {
  X,
  FileCheck2,
  ShieldCheck,
  Check,
  Ban,
  Building2,
  FileText,
  CreditCard,
  Percent,
  AlertTriangle,
  Download,
  Tag,
  PenTool,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  Eye
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { B2BPartner, CustomPartnerPriceOverride } from '../../types';

interface DocumentViewerModalProps {
  partner: B2BPartner | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DocumentViewerModal: React.FC<DocumentViewerModalProps> = ({
  partner,
  isOpen,
  onClose
}) => {
  const {
    updatePartnerStatus,
    verifyPartnerDocument,
    customPrices,
    setPartnerCustomPrice,
    removePartnerCustomPrice,
    products
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyWarning, confirm } = useNotification();

  const [activeMainTab, setActiveMainTab] = useState<'kyc' | 'contract' | 'custom_prices'>('kyc');
  const [creditLimitInput, setCreditLimitInput] = useState<number>(partner?.creditLimit || 25000);
  const [commissionTierInput, setCommissionTierInput] = useState<B2BPartner['commissionTier']>(
    partner?.commissionTier || 'Silver 15%'
  );
  const [activeDocTab, setActiveDocTab] = useState<keyof B2BPartner['documents']>('tradeLicense');

  // Custom price override input state
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const targetProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const [selectedPackageId, setSelectedPackageId] = useState<string>(targetProduct?.packages[0]?.id || '');
  const targetPackage = targetProduct?.packages.find((pkg) => pkg.id === selectedPackageId) || targetProduct?.packages[0];

  const [customAdultRate, setCustomAdultRate] = useState<number>(targetPackage?.pricing.adult || 150);
  const [customKidRate, setCustomKidRate] = useState<number>(targetPackage?.pricing.kid || 90);
  const [customInfantRate, setCustomInfantRate] = useState<number>(0);
  const [customNotes, setCustomNotes] = useState<string>('Contracted VIP Net Wholesaler Rate');

  // Sync form inputs whenever a different partner is opened
  useEffect(() => {
    if (isOpen && partner) {
      setCreditLimitInput(partner.creditLimit || 25000);
      setCommissionTierInput(partner.commissionTier || 'Silver 15%');
      setActiveMainTab('kyc');
    }
  }, [partner?.id, isOpen]);

  // Keep selected package & rate defaults aligned when product changes
  useEffect(() => {
    if (!targetProduct) return;
    const matchedPkg =
      targetProduct.packages.find((pkg) => pkg.id === selectedPackageId) || targetProduct.packages[0];
    if (matchedPkg) {
      if (matchedPkg.id !== selectedPackageId) {
        setSelectedPackageId(matchedPkg.id);
      }
      setCustomAdultRate(matchedPkg.pricing.adult);
      setCustomKidRate(matchedPkg.pricing.kid);
      setCustomInfantRate(matchedPkg.pricing.infant || 0);
    }
  }, [selectedProductId, selectedPackageId, targetProduct?.id]);

  if (!isOpen || !partner) return null;

  const currentDoc = partner.documents[activeDocTab];

  const handleApprove = () => {
    updatePartnerStatus(partner.id, 'approved', creditLimitInput, commissionTierInput);
    notifySuccess(
      'Partner approved',
      `${partner.companyName} approved with AED ${creditLimitInput.toLocaleString()} credit limit.`
    );
    onClose();
  };

  const handleRejectPartner = async () => {
    const ok = await confirm({
      title: 'Reject B2B Partner?',
      message: `Reject ${partner.companyName} onboarding and revoke wholesale portal access?`,
      confirmLabel: 'Reject Partner',
      cancelLabel: 'Keep Pending',
      severity: 'error'
    });
    if (!ok) return;
    updatePartnerStatus(partner.id, 'rejected');
    notifyWarning('Partner rejected', `${partner.companyName} onboarding marked as rejected.`);
    onClose();
  };

  const handleVerifyCurrentDoc = () => {
    verifyPartnerDocument(partner.id, activeDocTab);
    notifySuccess('Document verified', `${currentDoc.docType} verified by compliance.`);
  };

  const partnerOverrides = customPrices.filter((cp) => cp.partnerId === partner.id);

  const handleAddCustomPrice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProduct || !targetPackage) return;

    setPartnerCustomPrice({
      partnerId: partner.id,
      productId: targetProduct.id,
      packageId: targetPackage.id,
      customAdultRateAED: customAdultRate,
      customKidRateAED: customKidRate,
      customInfantRateAED: customInfantRate,
      effectiveDate: new Date().toISOString().split('T')[0],
      notes: customNotes
    });
    notifySuccess('Custom tariff saved', `Net override saved for ${targetProduct.title} (${targetPackage.name}).`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-4xl rounded-[12px] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[8px] bg-blue-50 text-[#00388f] border border-blue-200 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5 text-[#00388f]" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                Partner Compliance, Contracting & Tariff Assignment
              </span>
              <h2 className="font-display text-lg font-bold text-slate-900 tracking-tight">
                {partner.companyName}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-[8px] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Tab Bar */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-slate-50/60 text-xs">
          <button
            onClick={() => setActiveMainTab('kyc')}
            className={`pb-3 px-3 font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeMainTab === 'kyc'
                ? 'border-[#00388f] text-[#00388f]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>KYC Documents & Verification</span>
          </button>

          <button
            onClick={() => setActiveMainTab('contract')}
            className={`pb-3 px-3 font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeMainTab === 'contract'
                ? 'border-[#00388f] text-[#00388f]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-4 h-4" />
            <span>Online Contracting Agreement</span>
          </button>

          <button
            onClick={() => setActiveMainTab('custom_prices')}
            className={`pb-3 px-3 font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeMainTab === 'custom_prices'
                ? 'border-[#00388f] text-[#00388f]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Custom Product Rates ({partnerOverrides.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6 flex-1 text-xs">
          {/* TAB 1: KYC DOCUMENTS */}
          {activeMainTab === 'kyc' && (
            <div className="space-y-6">
              {/* Agency Compliance Overview Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-mono block">Trade License</span>
                  <span className="font-mono font-bold text-slate-900 text-xs">{partner.tradeLicenseNo}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-mono block">VAT TRN No.</span>
                  <span className="font-mono font-bold text-[#00388f] text-xs">{partner.vatTrn}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-mono block">Contact Officer</span>
                  <span className="font-semibold text-slate-900 text-xs">{partner.contactPerson}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-mono block">Status</span>
                  <span
                    className={`font-mono font-bold text-xs capitalize ${
                      partner.status === 'approved'
                        ? 'text-emerald-700'
                        : partner.status === 'rejected'
                        ? 'text-rose-600'
                        : 'text-[#00388f]'
                    }`}
                  >
                    {partner.status}
                  </span>
                </div>
              </div>

              {/* Document Selection Tabs */}
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
                  {(
                    [
                      { key: 'tradeLicense', label: '1. Trade License (PDF/PNG)' },
                      { key: 'bankStatement', label: '2. Bank Account IBAN Letter' },
                      { key: 'vatCertificate', label: '3. FTA VAT TRN Certificate' },
                      { key: 'signatoryEmiratesId', label: '4. Signatory Emirates ID' }
                    ] as const
                  ).map((item) => {
                    const doc = partner.documents[item.key];
                    const isSelected = activeDocTab === item.key;

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setActiveDocTab(item.key)}
                        className={`px-3 py-2 rounded-[8px] font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#00388f] text-white'
                            : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                        }`}
                      >
                        <span>{item.label}</span>
                        {doc.verified ? (
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-emerald-600 text-white text-[11px] font-mono">
                            Verified
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-amber-100 text-amber-800 text-[11px] font-mono">
                            Pending
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Document Preview Canvas */}
                <div className="bg-[#f4f5f8] rounded-[12px] border border-slate-200 p-6 text-center space-y-4">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200 text-left">
                    <div>
                      <span className="font-bold text-sm text-slate-900 block">{currentDoc.docType}</span>
                      <span className="text-slate-500 font-mono text-[11px]">
                        File: {currentDoc.fileName} · Format: <span className="uppercase text-[#00388f] font-bold">{currentDoc.fileFormat || 'PDF'}</span> · Size: {currentDoc.fileSize} · Uploaded: {currentDoc.uploadedAt}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {currentDoc.verified ? (
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 rounded-[6px] font-semibold flex items-center gap-1.5 font-mono text-xs">
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                          <span>Verified by Compliance</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleVerifyCurrentDoc}
                          className="px-3.5 py-1.5 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark Document Verified</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Document Graphic Frame */}
                  <div className="bg-white border border-slate-200 rounded-[12px] p-8 max-w-xl mx-auto text-left relative overflow-hidden">
                    <div className="absolute right-4 top-4 border-2 border-emerald-500/50 text-emerald-700 font-mono uppercase font-bold px-3 py-1 rounded-[6px] rotate-12 text-xs pointer-events-none">
                      {currentDoc.verified ? 'OFFICIALLY VERIFIED' : 'PENDING AUDIT'}
                    </div>

                    <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-3">
                      <FileText className="w-6 h-6 text-[#00388f]" />
                      <div>
                        <p className="font-bold text-slate-900 text-sm">
                          Regulatory Authority Filing: {currentDoc.docType}
                        </p>
                        <p className="text-[11px] text-slate-400 uppercase tracking-widest font-mono">
                          Encrypted Attachment: {currentDoc.fileName} ({currentDoc.fileFormat?.toUpperCase() || 'PDF'})
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-[11px] font-mono text-slate-700">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Commercial Entity:</span>
                        <span className="font-bold text-slate-900">{partner.companyName}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Registered TRN / License:</span>
                        <span className="font-bold text-[#00388f]">{partner.tradeLicenseNo}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Authorized Manager:</span>
                        <span className="font-bold text-slate-900">{partner.contactPerson}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500">Document Type / Ext:</span>
                        <span className="text-[#00388f] font-bold uppercase">{currentDoc.fileFormat || 'pdf'} Document File</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Super Admin Approval Controls: Credit Limit & Commission Tier */}
              <div className="bg-[#f4f5f8] p-5 rounded-[12px] border border-slate-200 space-y-4">
                <h4 className="font-semibold text-sm text-slate-900">
                  Commercial Contract Assignment & Approval Parameters
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Assigned Credit Line Limit (AED)
                    </label>
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-sm">
                      <span className="text-slate-500 font-bold">AED</span>
                      <input
                        type="number"
                        step={5000}
                        value={creditLimitInput}
                        onChange={(e) => setCreditLimitInput(Number(e.target.value))}
                        className="w-full bg-transparent outline-none font-bold text-[#00388f]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">
                      Wholesale Default Commission Tier
                    </label>
                    <select
                      value={commissionTierInput}
                      onChange={(e) => setCommissionTierInput(e.target.value as any)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono font-semibold outline-none"
                    >
                      <option value="Standard 10%">Standard Tier (10% Discount)</option>
                      <option value="Silver 15%">Silver Tier (15% Discount)</option>
                      <option value="Gold 20%">Gold Tier (20% Discount)</option>
                      <option value="Platinum 25%">Platinum Tier (25% Discount)</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SIGNED DISTRIBUTION AGREEMENT */}
          {activeMainTab === 'contract' && (
            <div className="space-y-5">
              <div className="bg-[#f4f5f8] border border-slate-200 rounded-[12px] p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[11px] uppercase font-bold text-[#00388f] tracking-wider">Legal Document</span>
                    <h3 className="text-base font-bold text-slate-900">B2B Tourism Distribution Agreement</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-[6px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-xs font-semibold">
                    Executed & Legally Binding
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono text-slate-700 bg-white p-3 rounded-[8px] border border-slate-200">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Signatory:</span>
                    <span className="font-bold text-slate-900">{partner.contractAgreement?.signedBy || partner.contactPerson}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Designation:</span>
                    <span className="text-slate-600">{partner.contractAgreement?.designation || 'Director of Operations'}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Signed Timestamp:</span>
                    <span className="text-[#00388f]">{partner.contractAgreement?.signedAt || partner.registeredAt}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Audit IP Hash:</span>
                    <span className="text-emerald-700">{partner.contractAgreement?.ipAddress || '194.170.18.92 (Dubai)'}</span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-[12px] border border-slate-200 text-[11px] text-slate-700 space-y-2 leading-relaxed max-h-60 overflow-y-auto">
                  <p className="font-semibold text-slate-900">Summary of Terms & Conditions:</p>
                  <p>1. <strong>Wholesale Appointment:</strong> Celeste Holidays LLC grants the B2B Partner non-exclusive rights to market and resell luxury marine charters, yacht excursions, and holiday home suites at agreed wholesale net tariffs.</p>
                  <p>2. <strong>Financial Settlement & Credit:</strong> The Partner agrees to settle all reservations made via the B2B Credit Line within the approved credit limit and 30-day billing cycle. Failure to settle on due date revokes booking privileges.</p>
                  <p>3. <strong>Regulatory Compliance:</strong> Both parties maintain active compliance with DTCM (Dubai Department of Economy & Tourism) and UAE FTA VAT tax regulations.</p>
                  <p>4. <strong>Manifest & Guest Safety:</strong> All guest details, passport copies (for open sea border patrols), and dietary requests must be updated 4 hours prior to vessel departure.</p>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">Electronic Signature:</span>
                    <span className="font-serif italic font-bold text-base text-[#00388f]">
                      /{partner.contractAgreement?.signatureText || partner.contactPerson}/
                    </span>
                  </div>
                  <span className="text-slate-400 font-mono text-[11px]">
                    Contract Ver: {partner.contractAgreement?.contractVersion || 'v2026.1'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CUSTOM PRODUCT RATES */}
          {activeMainTab === 'custom_prices' && (
            <div className="space-y-6">
              <div className="bg-[#f4f5f8] border border-slate-200 rounded-[12px] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Assign Custom Product Rate Override</h3>
                    <p className="text-slate-500 text-[11px]">
                      Override standard commission tier pricing with custom contracted net tariffs for {partner.companyName}.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddCustomPrice} className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Select Product</label>
                      <select
                        value={selectedProductId}
                        onChange={(e) => {
                          setSelectedProductId(e.target.value);
                          const prod = products.find((p) => p.id === e.target.value);
                          if (prod && prod.packages[0]) {
                            setSelectedPackageId(prod.packages[0].id);
                            setCustomAdultRate(prod.packages[0].pricing.adult);
                            setCustomKidRate(prod.packages[0].pricing.kid);
                          }
                        }}
                        className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-slate-900 outline-none focus:border-[#00388f]"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            [{p.category}] {p.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-700 font-semibold mb-1">Package Tier</label>
                      <select
                        value={selectedPackageId}
                        onChange={(e) => {
                          setSelectedPackageId(e.target.value);
                          const pkg = targetProduct?.packages.find((p) => p.id === e.target.value);
                          if (pkg) {
                            setCustomAdultRate(pkg.pricing.adult);
                            setCustomKidRate(pkg.pricing.kid);
                          }
                        }}
                        className="w-full bg-white border border-slate-200 rounded-[8px] p-2 text-[#00388f] font-semibold outline-none focus:border-[#00388f]"
                      >
                        {targetProduct?.packages.map((pkg) => (
                          <option key={pkg.id} value={pkg.id}>
                            {pkg.name} (Standard Retail: Adult AED {pkg.pricing.adult})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 bg-white p-3 rounded-[12px] border border-slate-200">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Custom Adult Net (AED)</label>
                      <input
                        type="number"
                        min="0"
                        value={customAdultRate}
                        onChange={(e) => setCustomAdultRate(parseFloat(e.target.value) || 0)}
                        className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-2 text-[#00388f] font-bold font-mono focus:border-[#00388f] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Custom Kid Net (AED)</label>
                      <input
                        type="number"
                        min="0"
                        value={customKidRate}
                        onChange={(e) => setCustomKidRate(parseFloat(e.target.value) || 0)}
                        className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-2 text-slate-800 font-bold font-mono focus:border-[#00388f] outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Custom Infant Net (AED)</label>
                      <input
                        type="number"
                        min="0"
                        value={customInfantRate}
                        onChange={(e) => setCustomInfantRate(parseFloat(e.target.value) || 0)}
                        className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-2 text-slate-800 font-bold font-mono focus:border-[#00388f] outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <input
                      type="text"
                      placeholder="Pricing notes (e.g. Q4 High Season Contract Rate)"
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      className="bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 w-2/3 text-xs outline-none focus:border-[#00388f]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save Custom Tariff</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Active Custom Pricing List for This Partner */}
              <div className="space-y-3">
                <h4 className="font-semibold text-slate-700 text-xs uppercase tracking-wider">
                  Active Price Overrides for {partner.companyName} ({partnerOverrides.length})
                </h4>

                {partnerOverrides.length === 0 ? (
                  <p className="text-slate-500 italic">
                    No custom pricing overrides assigned. Partner currently receives default {partner.commissionTier} discount.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {partnerOverrides.map((override) => {
                      const prod = products.find((p) => p.id === override.productId);
                      const pkg = prod?.packages.find((p) => p.id === override.packageId);

                      return (
                        <div
                          key={override.id}
                          className="bg-white border border-slate-200 rounded-[12px] p-3.5 flex items-center justify-between"
                        >
                          <div>
                            <span className="font-semibold text-slate-900 block">{prod?.title || override.productId}</span>
                            <span className="text-[#00388f] font-mono text-[11px] font-medium">
                              {pkg?.name || override.packageId} · Adult: AED {override.customAdultRateAED} · Kid: AED {override.customKidRateAED}
                            </span>
                            {override.notes && (
                              <span className="text-[11px] text-slate-500 block">{override.notes}</span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              removePartnerCustomPrice(override.id);
                              notifyInfo('Tariff override removed', 'Partner reverted to default commission tier.');
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-[8px] hover:bg-slate-50 transition cursor-pointer"
                            title="Remove Override"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Footer for Super Admin */}
          <div className="pt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200">
            <button
              type="button"
              onClick={handleRejectPartner}
              className="px-4 py-2 text-rose-600 hover:bg-rose-50 rounded-[8px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Ban className="w-4 h-4" />
              <span>Reject Partner</span>
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                onClick={handleApprove}
                className="px-6 py-2.5 text-xs font-bold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Approve Partner & Update Contract</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
