import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  Calendar,
  Users,
  Download
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { TravelProduct } from '../../types';
import { resolveGuestAgePolicy } from '../../utils/agePolicy';
import {
  FromDateToDateBar,
  isIsoDateInRange,
  normalizeDateRange
} from '../common/FromDateToDateBar';

interface B2BPortalViewProps {
  onOpenNewReservationWithProduct: (product: TravelProduct) => void;
}

export const B2BPortalView: React.FC<B2BPortalViewProps> = ({
  onOpenNewReservationWithProduct
}) => {
  const { currentPartner, products, reservations, customPrices, experienceCategories } = useCeleste();
  const { notifySuccess } = useNotification();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  if (!currentPartner) return null;

  const partnerReservations = useMemo(() => {
    return reservations
      .filter((r) => r.b2bAgentId === currentPartner.id)
      .filter((r) => isIsoDateInRange(r.date, fromDate, toDate));
  }, [reservations, currentPartner.id, fromDate, toDate]);

  const handleExportPartnerCsv = () => {
    const headers = ['Booking Ref', 'Experience', 'Package Tier', 'Travel Date', 'Time Slot', 'Lead Guest', 'Adults', 'Kids', 'Infants', 'Net Payable AED', 'Status'];
    const esc = (v: string | undefined) => `"${(v || '').replace(/"/g, '""')}"`;
    const rows = partnerReservations.map((r) => [
      esc(r.id),
      esc(r.productTitle),
      esc(r.packageName),
      esc(r.date),
      esc(r.timeSlot),
      esc(r.customer.name),
      r.pax.adult,
      r.pax.kid,
      r.pax.infant,
      r.financials.netAmountAED.toFixed(2),
      esc(r.manifestStatus)
    ]);
    const { from, to } = normalizeDateRange(fromDate, toDate);
    const slug = from || to ? `${from || 'start'}_to_${to || 'end'}` : 'all-dates';
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste-b2b-bookings-${slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Exported ${partnerReservations.length} agency booking(s) to CSV.`);
  };

  const availableCredit = currentPartner.creditLimit - currentPartner.usedCredit;
  const activeProducts = products.filter((p) => p.active !== false);

  const tierFallbackDiscount =
    currentPartner.commissionTier === 'Platinum 25%'
      ? 25
      : currentPartner.commissionTier === 'Gold 20%'
      ? 20
      : 15;

  return (
    <div className="space-y-6">
      {/* Partner Banner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[#0047b3] font-mono text-[11px] uppercase tracking-wider font-bold">
                Contracted B2B Wholesale Portal
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-700 font-mono text-xs flex items-center gap-1 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>KYC Verified Partner</span>
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {currentPartner.companyName}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Trade License: <span className="font-mono text-slate-800">{currentPartner.tradeLicenseNo}</span> · TRN: <span className="font-mono text-slate-800">{currentPartner.vatTrn}</span>
            </p>
          </div>

          {/* Credit & Wallet Badges */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-right font-mono">
              <span className="text-[10px] text-slate-500 uppercase block">Available Credit</span>
              <span className="text-lg font-bold text-[#0047b3] tabular-nums">
                AED {availableCredit.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-400 block">
                Total Line: AED {currentPartner.creditLimit.toLocaleString()}
              </span>
            </div>

            <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 text-right font-mono">
              <span className="text-[10px] text-slate-500 uppercase block">Prepaid Wallet</span>
              <span className="text-lg font-bold text-[#0047b3] tabular-nums">
                AED {currentPartner.walletBalance.toLocaleString()}
              </span>
              <span className="text-[10px] text-slate-500 block">Tier: {currentPartner.commissionTier}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contracted Wholesale Products Catalog with Net Rates */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Contracted Excursions & B2B Wholesale Net Rates
            </h2>
            <p className="text-xs text-slate-500">
              Rates shown reflect your contracted {currentPartner.commissionTier} rates and custom partner overrides. Bookings debit directly against your credit line.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeProducts.map((product) => {
            const agePolicy = resolveGuestAgePolicy(product, experienceCategories);

            return (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between space-y-4 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="bg-blue-50 text-[#0047b3] font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded border border-blue-200">
                        {product.category}
                      </span>
                      {product.isSoldOut && (
                        <span className="bg-rose-50 text-rose-700 font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded border border-rose-200">
                          Sold Out
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono text-slate-500">{product.duration}</span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 mb-1">
                    {product.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {product.shortDescription}
                  </p>

                  {/* Resolved Guest Age & Adult Compulsory Policy */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#0047b3]" />
                      Adult {agePolicy.adultAgeRange}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border ${
                        agePolicy.adultCompulsory
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      {agePolicy.adultCompulsory
                        ? `Min ${agePolicy.minAdults} Adult Required`
                        : 'Adults Optional'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      {agePolicy.allowChild ? `Child ${agePolicy.childAgeRange}` : 'No Children'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                      {agePolicy.allowInfant ? `Infant ${agePolicy.infantAgeRange}` : 'No Infants'}
                    </span>
                  </div>
                </div>

                {/* Wholesale Pricing Matrix */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-xs font-mono">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    B2B Net Rates by Package Tier
                  </span>
                  <div className="space-y-1.5">
                    {product.packages.map((pkg) => {
                      const customOverride = customPrices.find(
                        (cp) =>
                          cp.partnerId === currentPartner.id &&
                          cp.productId === product.id &&
                          cp.packageId === pkg.id
                      );
                      const effectiveDiscount = Math.max(pkg.b2bDiscountPercent || 0, tierFallbackDiscount);
                      const netAdult = customOverride
                        ? customOverride.customAdultRateAED
                        : Math.round(pkg.pricing.adult * (1 - effectiveDiscount / 100));
                      const netKid = customOverride
                        ? customOverride.customKidRateAED
                        : Math.round(pkg.pricing.kid * (1 - effectiveDiscount / 100));

                      return (
                        <div
                          key={pkg.id}
                          className="flex items-center justify-between p-2 rounded bg-white border border-slate-200"
                        >
                          <div>
                            <span className="font-bold text-slate-900 block">{pkg.name}</span>
                            <span className="text-[10px] text-[#0047b3] font-semibold">
                              {customOverride ? 'Contracted Custom Rate' : `${effectiveDiscount}% B2B Discount`}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-bold text-emerald-700 block tabular-nums">
                              Net: AED {netAdult} / Adult
                            </span>
                            <span className="text-[10px] text-slate-500 tabular-nums">
                              Kid: AED {netKid} (Public: AED {pkg.pricing.adult})
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <span className="text-xs text-slate-500">
                    {product.isSoldOut ? 'Temporarily Unavailable' : 'Instant API Confirmation'}
                  </span>
                  <button
                    type="button"
                    disabled={product.isSoldOut}
                    onClick={() => onOpenNewReservationWithProduct(product)}
                    className={`px-4 py-2 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-xs ${
                      product.isSoldOut
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'text-white bg-[#0047b3] hover:bg-[#003b99] cursor-pointer'
                    }`}
                  >
                    <span>{product.isSoldOut ? 'Sold Out' : 'Book for Agency Client'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Partner Agency Reservation History */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Agency Bookings ({partnerReservations.length})
            </h2>
            <p className="text-xs text-slate-500">
              Confirmed reservations billed against your contracted {currentPartner.companyName} B2B account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FromDateToDateBar
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onClear={() => {
                setFromDate('');
                setToDate('');
              }}
            />
            <button
              type="button"
              onClick={handleExportPartnerCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {partnerReservations.length === 0 ? (
          <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
            No B2B reservations issued for this partner account yet. Select any excursion above to book for your agency client.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2.5 pr-3">Reference</th>
                  <th className="py-2.5 pr-3">Experience & Tier</th>
                  <th className="py-2.5 pr-3">Travel Date</th>
                  <th className="py-2.5 pr-3">Lead Guest & Pax</th>
                  <th className="py-2.5 pr-3 text-right">Net Payable</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {partnerReservations.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-mono font-bold text-[#0047b3]">{r.id}</td>
                    <td className="py-3 pr-3">
                      <span className="font-semibold text-slate-900 block">{r.productTitle}</span>
                      <span className="text-[11px] text-slate-500">{r.packageName}</span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-700">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        {r.date}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-700">
                      <span className="font-medium block">{r.customer.name}</span>
                      <span className="text-[11px] text-slate-500">
                        {r.pax.adult}A{r.pax.kid > 0 ? ` · ${r.pax.kid}C` : ''}{r.pax.infant > 0 ? ` · ${r.pax.infant}I` : ''}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      AED {r.financials.netAmountAED.toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          r.manifestStatus === 'Cancelled'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : r.manifestStatus === 'No Show'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {r.manifestStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
