import React, { useState } from 'react';
import {
  FileCheck2,
  Plus
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { B2BPartner } from '../../types';

interface B2BPartnersViewProps {
  onOpenDocumentViewer: (partner: B2BPartner) => void;
  onOpenRegisterB2BModal: () => void;
}

export const B2BPartnersView: React.FC<B2BPartnersViewProps> = ({
  onOpenDocumentViewer,
  onOpenRegisterB2BModal
}) => {
  const { b2bPartners, updatePartnerStatus, currentUser } = useCeleste();
  const { notifySuccess } = useNotification();

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = b2bPartners.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        p.companyName.toLowerCase().includes(q) ||
        p.tradeLicenseNo.toLowerCase().includes(q) ||
        p.contactPerson.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = b2bPartners.filter((p) => p.status === 'pending').length;

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 p-5 rounded-[12px]">
        <div>
          <span className="text-xs font-semibold text-[#00388f] block mb-1">
            Partner Network & Compliance
          </span>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight">
            B2B Partner Verification & KYC Audit
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review uploaded Trade Licenses, Bank statements, and FTA VAT certificates. Approved partners unlock B2B wholesale rates, credit lines, and direct booking portals.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRegisterB2BModal}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={1.75} />
          <span>Register New Agency</span>
        </button>
      </div>

      {/* Filter Ribbon */}
      <div className="bg-white border border-slate-200 p-3.5 rounded-[12px] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-[#00388f] text-white'
                : 'bg-[#f4f5f8] text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            All Agencies ({b2bPartners.length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('pending')}
            className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              statusFilter === 'pending'
                ? 'bg-[#00388f] text-white'
                : 'bg-[#f4f5f8] text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            <span>Pending KYC Review</span>
            {pendingCount > 0 && (
              <span className="bg-amber-600 text-white font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-[6px] font-bold leading-none">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('approved')}
            className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors cursor-pointer ${
              statusFilter === 'approved'
                ? 'bg-[#00388f] text-white'
                : 'bg-[#f4f5f8] text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            Approved ({b2bPartners.filter((p) => p.status === 'approved').length})
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('rejected')}
            className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors cursor-pointer ${
              statusFilter === 'rejected'
                ? 'bg-rose-700 text-white'
                : 'bg-[#f4f5f8] text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            Rejected
          </button>
        </div>

        <div className="w-full sm:w-64">
          <input
            type="text"
            placeholder="Search company, license, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#f4f5f8] border border-slate-200 px-3 py-1.5 rounded-[8px] text-slate-900 outline-none placeholder-slate-400 text-xs focus:border-[#00388f] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Partners List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-[12px] py-12 px-4 text-center space-y-3">
            <FileCheck2 className="w-6 h-6 text-slate-400 mx-auto" strokeWidth={1.75} />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">No agencies match the selected filters</p>
              <p className="text-xs text-slate-500">
                Clear the status filter or search query to inspect all B2B agency records.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setSearchTerm('');
              }}
              className="px-3.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-[#00388f] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filtered.map((partner) => {
            return (
              <div
                key={partner.id}
                className="bg-white border border-slate-200 rounded-[12px] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                {/* Partner Details */}
                <div className="space-y-3 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-display font-bold text-slate-900">{partner.companyName}</h3>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 rounded-[6px] border capitalize ${
                        partner.status === 'approved'
                          ? 'bg-[#edf7ed] text-[#1e4620] border-[#cce8cd]'
                          : partner.status === 'rejected'
                          ? 'bg-[#fdeded] text-[#5f2120] border-[#f8c4c4]'
                          : 'bg-[#fff8e6] text-[#5f3b07] border-[#fde2a4]'
                      }`}
                    >
                      {partner.status}
                    </span>
                    <span className="bg-[#e8f0fe] border border-[#c2d7fa] text-[#00388f] text-[11px] px-2 py-0.5 rounded-[6px] font-medium">
                      Tier: {partner.commissionTier}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-500 font-mono">
                    <div>
                      <span className="text-[11px] font-sans text-slate-500 block">Trade License</span>
                      <span className="text-slate-900 font-semibold">{partner.tradeLicenseNo}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-sans text-slate-500 block">VAT TRN</span>
                      <span className="text-slate-900 font-semibold">{partner.vatTrn}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-sans text-slate-500 block">Authorized Contact</span>
                      <span className="text-slate-900 font-sans font-semibold">{partner.contactPerson}</span>
                    </div>
                    <div>
                      <span className="text-[11px] font-sans text-slate-500 block">Email / Contact</span>
                      <span className="text-slate-700 font-sans truncate block">{partner.email}</span>
                    </div>
                  </div>

                  {/* Uploaded Documents Hairline Strip */}
                  <div className="border-t border-slate-200 pt-3 flex flex-wrap items-center gap-4 text-xs">
                    <span className="text-slate-500 font-semibold text-[11px]">
                      Uploaded KYC Files:
                    </span>

                    <span
                      className={`flex items-center gap-1 font-medium ${
                        partner.documents.tradeLicense.verified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {partner.documents.tradeLicense.verified ? '✓' : '○'} Trade License
                    </span>

                    <span
                      className={`flex items-center gap-1 font-medium ${
                        partner.documents.bankStatement.verified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {partner.documents.bankStatement.verified ? '✓' : '○'} Bank IBAN Letter
                    </span>

                    <span
                      className={`flex items-center gap-1 font-medium ${
                        partner.documents.vatCertificate.verified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {partner.documents.vatCertificate.verified ? '✓' : '○'} VAT TRN Cert
                    </span>

                    <span
                      className={`flex items-center gap-1 font-medium ${
                        partner.documents.signatoryEmiratesId.verified ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {partner.documents.signatoryEmiratesId.verified ? '✓' : '○'} Signatory EID
                    </span>
                  </div>
                </div>

                {/* Financial Limits & Super Admin Audit Actions */}
                <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-200">
                  <div className="text-left lg:text-right font-mono tabular-nums text-xs">
                    <span className="text-[11px] font-sans text-slate-500 block">Credit Facility</span>
                    <span className="text-base font-bold text-[#00388f]">
                      AED {partner.creditLimit.toLocaleString()}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      Used: AED {partner.usedCredit.toLocaleString()} · Wallet: AED {partner.walletBalance.toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDocumentViewer(partner)}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Inspect KYC Documents</span>
                    </button>

                    {currentUser?.role === 'super_admin' && partner.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => {
                          updatePartnerStatus(partner.id, 'approved', 50000, 'Gold 20%');
                          notifySuccess(`Approved ${partner.companyName} with Gold 20% credit line.`);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-white bg-[#2e7d32] hover:bg-[#1e4620] rounded-[8px] transition-colors cursor-pointer"
                      >
                        Quick Approve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
