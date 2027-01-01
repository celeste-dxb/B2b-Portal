import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Calendar,
  Clock,
  Users,
  DollarSign,
  Check,
  Building2,
  MapPin,
  Tag,
  Search,
  Sparkles,
  CreditCard,
  ShieldCheck,
  QrCode,
  ArrowRight,
  Info,
  Car
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { TravelProduct, PackageTier, OTAChannel } from '../../types';
import { FareHarbourCalendarPicker } from '../common/FareHarbourCalendarPicker';
import { resolveGuestAgePolicy } from '../../utils/agePolicy';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';

interface NewReservationModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedProduct?: TravelProduct;
}

export const NewReservationModal: React.FC<NewReservationModalProps> = ({
  isOpen,
  onClose,
  preselectedProduct
}) => {
  const {
    products,
    categories,
    experienceCategories,
    createReservation,
    b2bPartners,
    currentUser,
    customPrices,
    whiteLabel
  } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();

  // Search & Filter within 30 catalog products
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [productSearch, setProductSearch] = useState<string>('');

  const [selectedProductId, setSelectedProductId] = useState<string>(
    preselectedProduct?.id || products[0]?.id || ''
  );

  useEffect(() => {
    if (preselectedProduct) {
      setSelectedProductId(preselectedProduct.id);
    }
  }, [preselectedProduct]);

  const activeProduct = useMemo(() => {
    return products.find((p) => p.id === selectedProductId) || products[0];
  }, [products, selectedProductId]);

  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    activeProduct?.packages[0]?.id || ''
  );

  useEffect(() => {
    if (activeProduct?.packages && activeProduct.packages.length > 0) {
      setSelectedPackageId(activeProduct.packages[0].id);
    }
  }, [activeProduct]);

  const activePackage = useMemo(() => {
    return activeProduct?.packages.find((p) => p.id === selectedPackageId) || activeProduct?.packages[0];
  }, [activeProduct, selectedPackageId]);

  const agePolicy = useMemo(
    () => resolveGuestAgePolicy(activeProduct, experienceCategories),
    [activeProduct, experienceCategories]
  );
  const minAdults = agePolicy.adultCompulsory ? Math.max(1, agePolicy.minAdults || 1) : 0;

  // Date and Time departure
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState<string>('05:00 PM – 06:30 PM');

  // Passenger ticket counts
  const [paxAdults, setPaxAdults] = useState<number>(Math.max(2, minAdults));
  const [paxKids, setPaxKids] = useState<number>(0);
  const [paxInfants, setPaxInfants] = useState<number>(0);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setFormError(null);
    const nextKids = agePolicy.allowChild === false ? 0 : paxKids;
    const nextInfants = agePolicy.allowInfant === false ? 0 : paxInfants;
    let nextAdults = Math.max(minAdults, paxAdults);

    if (nextAdults + nextKids + nextInfants === 0) {
      if (minAdults > 0) {
        nextAdults = minAdults;
      } else if (agePolicy.allowChild !== false) {
        setPaxKids(1);
      } else {
        nextAdults = 1;
      }
    }

    if (nextKids !== paxKids) setPaxKids(nextKids);
    if (nextInfants !== paxInfants) setPaxInfants(nextInfants);
    if (nextAdults !== paxAdults) setPaxAdults(nextAdults);
  }, [activeProduct?.id, minAdults, agePolicy.allowChild, agePolicy.allowInfant]);

  // Customer Contact & Transfer Logistics
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [transferType, setTransferType] = useState<'none' | 'sharing' | 'private'>('none');
  const [hotelPickup, setHotelPickup] = useState('');
  const [hotelDropoff, setHotelDropoff] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  // Channel & B2B
  const [channel, setChannel] = useState<string>(
    currentUser?.role === 'b2b_partner' ? 'Direct B2B' : 'Celeste Direct'
  );
  const [selectedB2BId, setSelectedB2BId] = useState<string>(
    currentUser?.b2bPartnerId || b2bPartners[0]?.id || ''
  );
  const [paymentStatus, setPaymentStatus] = useState<'Paid Online' | 'B2B Credit Line' | 'Cash at Dock'>(
    currentUser?.role === 'b2b_partner' ? 'B2B Credit Line' : 'Paid Online'
  );

  // Custom booking amount entry & discount options (FareHarbour Feature)
  const [isCustomPriceEnabled, setIsCustomPriceEnabled] = useState<boolean>(false);
  const [discountMode, setDiscountMode] = useState<'percent' | 'fixed' | 'override'>('percent');
  const [discountPercent, setDiscountPercent] = useState<number>(10);
  const [discountFixedAED, setDiscountFixedAED] = useState<number>(50);
  const [customOverrideAmountAED, setCustomOverrideAmountAED] = useState<number>(0);
  const [discountReason, setDiscountReason] = useState<string>('VIP Special Courtesy');

  // Filtered products list for the selector
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategoryFilter !== 'All' && p.category !== selectedCategoryFilter) return false;
      if (productSearch.trim()) {
        const q = productSearch.toLowerCase();
        return p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [products, selectedCategoryFilter, productSearch]);

  // Check for assigned custom partner price override
  const partnerCustomOverride = customPrices.find(
    (cp) => cp.partnerId === selectedB2BId && cp.productId === selectedProductId && cp.packageId === selectedPackageId
  );

  if (!isOpen || !activeProduct || !activePackage) return null;

  // Calculation in AED
  const adultRate = partnerCustomOverride ? partnerCustomOverride.customAdultRateAED : activePackage.pricing.adult;
  const kidRate = partnerCustomOverride ? partnerCustomOverride.customKidRateAED : activePackage.pricing.kid;
  const infantRate = partnerCustomOverride ? partnerCustomOverride.customInfantRateAED : activePackage.pricing.infant;

  const transferFee = transferType === 'sharing' ? (paxAdults + paxKids) * 50 : transferType === 'private' ? 180 : 0;

  const calculatedTourGross = paxAdults * adultRate + paxKids * kidRate + paxInfants * infantRate;
  const calculatedBaseGross = calculatedTourGross + transferFee;

  const isB2B = channel === 'Direct B2B';
  const discountRate = isB2B && !partnerCustomOverride ? (activePackage.b2bDiscountPercent || 15) / 100 : 0;
  const calculatedB2bDiscountAED = Math.round(calculatedTourGross * discountRate);
  const calculatedStandardNet = calculatedBaseGross - calculatedB2bDiscountAED;

  // Compute final net and applied discount
  let appliedDiscountAED = 0;
  let finalNet = calculatedStandardNet;

  if (isCustomPriceEnabled) {
    if (discountMode === 'percent') {
      appliedDiscountAED = Math.round(calculatedBaseGross * (discountPercent / 100));
      finalNet = Math.max(0, calculatedBaseGross - appliedDiscountAED);
    } else if (discountMode === 'fixed') {
      appliedDiscountAED = Math.min(calculatedBaseGross, discountFixedAED);
      finalNet = Math.max(0, calculatedBaseGross - appliedDiscountAED);
    } else if (discountMode === 'override') {
      finalNet = Math.max(0, customOverrideAmountAED);
      appliedDiscountAED = Math.max(0, calculatedBaseGross - finalNet);
    }
  }

  const finalGross = calculatedBaseGross;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      const msg = 'Passenger name is required.';
      setFormError(msg);
      notifyError('Missing passenger name', msg);
      return;
    }
    if (agePolicy.adultCompulsory && paxAdults < minAdults) {
      const msg = `At least ${minAdults} adult${minAdults > 1 ? 's' : ''} (${agePolicy.adultAgeRange}) required for this product/category.`;
      setFormError(msg);
      notifyError('Guest policy validation', msg);
      return;
    }
    if (agePolicy.allowChild === false && paxKids > 0) {
      const msg = `Children (${agePolicy.childAgeRange}) are not permitted for this product/category.`;
      setFormError(msg);
      notifyError('Guest policy validation', msg);
      return;
    }
    if (agePolicy.allowInfant === false && paxInfants > 0) {
      const msg = `Infants (${agePolicy.infantAgeRange}) are not permitted for this product/category.`;
      setFormError(msg);
      notifyError('Guest policy validation', msg);
      return;
    }
    if (paxAdults + paxKids + paxInfants < 1) {
      const msg = 'Please select at least 1 passenger.';
      setFormError(msg);
      notifyError('Missing guests', msg);
      return;
    }
    setFormError(null);

    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const customId = `FH-CEL-${randomDigits}`;

    createReservation({
      channel,
      productId: activeProduct.id,
      productTitle: activeProduct.title,
      packageId: activePackage.id,
      packageName: activePackage.name,
      date,
      timeSlot,
      pax: { adult: paxAdults, kid: paxKids, infant: paxInfants },
      totalGuests: paxAdults + paxKids + paxInfants,
      transferType: transferType !== 'none' ? (transferType === 'sharing' ? 'Shared Transfer' : 'Private VIP Chauffeur') : undefined,
      customer: {
        name: customerName,
        email: customerEmail || 'guest@celesteholidays.com',
        phone: customerPhone || '+971 50 123 4567',
        hotelPickup: transferType !== 'none' ? (hotelPickup || 'Hotel Lobby') : 'Direct Marina Berth Check-In',
        hotelDropoff: transferType !== 'none' ? (hotelDropoff || hotelPickup || 'Hotel Lobby') : undefined,
        roomNumber: transferType !== 'none' && roomNumber ? roomNumber : undefined,
        specialRequests
      },
      b2bAgentId: isB2B ? selectedB2BId : undefined,
      financials: {
        grossAmountAED: finalGross,
        b2bDiscountAED: isB2B && !isCustomPriceEnabled ? calculatedB2bDiscountAED : 0,
        commissionAED: Math.round(finalNet * 0.15),
        netAmountAED: finalNet
      },
      paymentStatus,
      paymentGatewayUsed: paymentStatus === 'Paid Online' ? 'Stripe UAE' : undefined,
      manifestStatus: 'Confirmed',
      isCustomManualPrice: isCustomPriceEnabled,
      manualDiscountAED: isCustomPriceEnabled ? appliedDiscountAED : undefined,
      customDiscountReason: isCustomPriceEnabled ? discountReason : undefined,
      deck: activePackage.deck
    });

    notifySuccess(
      'Reservation dispatched',
      `Booking created for ${customerName.trim()} (${activeProduct.title}) on ${date}.`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl overflow-hidden max-h-[94vh] flex flex-col font-sans">
        {/* FareHarbour Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-bold uppercase font-mono tracking-wider bg-blue-50 text-[#00388f] border border-blue-200">
                FareHarbour Quick Book
              </span>
              <span className="text-[11px] text-slate-500 font-mono">
                Celeste Operations Engine
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display mt-0.5 tracking-tight">
              New Reservation &amp; Manifest Dispatch
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-[#f4f5f8] border border-slate-200 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700 flex-1">
          {/* Step 1: Select Tour / Experience from the Catalog Products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-[6px] bg-[#00388f] text-white flex items-center justify-center text-[11px] font-bold font-mono">1</span>
                <span>Select Tour / Vessel Item ({products.length} Products in Catalog)</span>
              </label>
            </div>

            {/* Category filter pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {['All', ...categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat)}
                  className={`px-3 py-1 rounded-[8px] text-[11px] font-bold whitespace-nowrap transition cursor-pointer ${
                    selectedCategoryFilter === cat
                      ? 'bg-[#00388f] text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Search and Dropdown */}
            <div className="relative">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-[8px] px-4 py-2 text-slate-900 font-medium outline-none focus:border-[#00388f] cursor-pointer"
              >
                {filteredProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.category}] {p.title} — from AED {p.packages[0]?.pricing.adult || 0}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Product Card Banner */}
            {activeProduct && (
              <div className="bg-[#f4f5f8] border border-slate-200 p-3.5 rounded-[12px] flex items-center gap-3">
                {Boolean(activeProduct.heroImage) && (
                  <img
                    src={activeProduct.heroImage}
                    alt={activeProduct.title}
                    className="w-16 h-12 object-cover rounded-[8px] shrink-0 border border-slate-200"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] text-[#00388f] font-bold uppercase font-mono">{activeProduct.category}</span>
                  <h4 className="font-bold text-slate-900 text-xs truncate">{activeProduct.title}</h4>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                    <span>Duration: {activeProduct.duration}</span>
                    <span>·</span>
                    <span>Berth: {activeProduct.location}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Date & Departure Time Slot with Live Capacity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-[6px] bg-[#00388f] text-white flex items-center justify-center text-[11px] font-bold font-mono">2</span>
                <span>Departure Date (Calendar Popup)</span>
              </label>
              <FareHarbourCalendarPicker
                selectedDate={date}
                onSelectDate={setDate}
                className="w-full"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#00388f]" />
                <span>Departure Slot</span>
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-[8px] px-3.5 py-2 text-slate-900 font-mono text-xs focus:border-[#00388f] outline-none cursor-pointer"
              >
                <option value="12:30 PM – 02:00 PM">12:30 PM – 02:00 PM (Brunch Trip)</option>
                <option value="05:00 PM – 06:30 PM">05:00 PM – 06:30 PM (Sunset Trip)</option>
                <option value="08:30 PM – 10:30 PM">08:30 PM – 10:30 PM (Dinner Trip)</option>
              </select>
            </div>
          </div>

          {/* Step 3: Package Tier & Tiered Passenger Counts */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <span className="w-5 h-5 rounded-[6px] bg-[#00388f] text-white flex items-center justify-center text-[11px] font-bold font-mono">3</span>
                <span>Ticket Tier &amp; Passenger Quantities</span>
              </label>
              <span className="text-[11px] font-mono font-semibold text-[#00388f]">
                {agePolicy.adultCompulsory ? `Adults Compulsory (Min ${minAdults})` : 'Adults Optional'}
              </span>
            </div>

            {/* Package selector with deck badges */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {activeProduct.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`p-3 rounded-[12px] border cursor-pointer transition ${
                    selectedPackageId === pkg.id
                      ? 'bg-blue-50/60 border-[#00388f]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    {pkg.deck && (
                      <span className="px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                        {pkg.deck}
                      </span>
                    )}
                  </div>
                  <div className="font-bold text-slate-900 text-xs leading-snug">{pkg.name}</div>
                  <div className="text-[#00388f] font-mono font-bold mt-1 text-xs tabular-nums">
                    AED {pkg.pricing.adult} / Adult ({agePolicy.adultAgeRange})
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    Child ({agePolicy.childAgeRange}): {agePolicy.allowChild === false ? 'N/A' : `AED ${pkg.pricing.kid}`} · Infant ({agePolicy.infantAgeRange}):{' '}
                    {agePolicy.allowInfant === false ? 'N/A' : pkg.pricing.infant === 0 ? 'Free' : `AED ${pkg.pricing.infant}`}
                  </div>
                </div>
              ))}
            </div>

            {/* Ticket Counter Controls */}
            <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Adults */}
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-700 block font-semibold">
                    Adults ({agePolicy.adultAgeRange})
                  </span>
                  <div className="flex items-center justify-between bg-white border border-slate-200 rounded-[8px] p-1.5">
                    <button
                      type="button"
                      disabled={paxAdults <= (paxKids + paxInfants > 0 ? minAdults : Math.max(1, minAdults))}
                      onClick={() => {
                        setFormError(null);
                        const floor = paxKids + paxInfants > 0 ? minAdults : Math.max(1, minAdults);
                        setPaxAdults(Math.max(floor, paxAdults - 1));
                      }}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{paxAdults}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError(null);
                        setPaxAdults(paxAdults + 1);
                      }}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[11px] font-mono text-[#00388f] block text-center font-bold tabular-nums">
                    AED {adultRate * paxAdults}{agePolicy.adultCompulsory ? ` · Min ${minAdults}` : ' · Optional'}
                  </span>
                </div>

                {/* Kids */}
                <div className={`space-y-1 ${agePolicy.allowChild === false ? 'opacity-60' : ''}`}>
                  <span className="text-[11px] text-slate-700 block font-semibold">
                    Children ({agePolicy.childAgeRange})
                  </span>
                  <div className="flex items-center justify-between bg-white border border-slate-200 rounded-[8px] p-1.5">
                    <button
                      type="button"
                      disabled={agePolicy.allowChild === false || paxKids <= (paxAdults + paxInfants === 0 ? 1 : 0)}
                      onClick={() => {
                        setFormError(null);
                        const floor = paxAdults + paxInfants === 0 ? 1 : 0;
                        setPaxKids(Math.max(floor, paxKids - 1));
                      }}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{paxKids}</span>
                    <button
                      type="button"
                      disabled={agePolicy.allowChild === false}
                      onClick={() => {
                        setFormError(null);
                        setPaxKids(paxKids + 1);
                      }}
                      className="w-9 h-9 sm:w-7 sm:h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[11px] font-mono text-[#00388f] block text-center font-bold tabular-nums">
                    {agePolicy.allowChild === false ? 'Not permitted' : `AED ${kidRate * paxKids}`}
                  </span>
                </div>

                {/* Infants */}
                <div className={`space-y-1 ${agePolicy.allowInfant === false ? 'opacity-60' : ''}`}>
                  <span className="text-[11px] text-slate-700 block font-semibold">
                    Infants ({agePolicy.infantAgeRange})
                  </span>
                  <div className="flex items-center justify-between bg-white border border-slate-200 rounded-[8px] p-1.5">
                    <button
                      type="button"
                      disabled={agePolicy.allowInfant === false || paxInfants <= (paxAdults + paxKids === 0 ? 1 : 0)}
                      onClick={() => {
                        setFormError(null);
                        const floor = paxAdults + paxKids === 0 ? 1 : 0;
                        setPaxInfants(Math.max(floor, paxInfants - 1));
                      }}
                      className="w-7 h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      -
                    </button>
                    <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">{paxInfants}</span>
                    <button
                      type="button"
                      disabled={agePolicy.allowInfant === false}
                      onClick={() => {
                        setFormError(null);
                        setPaxInfants(paxInfants + 1);
                      }}
                      className="w-7 h-7 rounded-[6px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-700 block text-center font-bold tabular-nums">
                    {agePolicy.allowInfant === false
                      ? 'Not permitted'
                      : infantRate * paxInfants === 0
                        ? 'Free'
                        : `AED ${infantRate * paxInfants}`}
                  </span>
                </div>
              </div>

              {agePolicy.policyNote && (
                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
                  <span>{agePolicy.policyNote}</span>
                </div>
              )}
            </div>
          </div>

          {/* Step 4: FareHarbour Custom Questions & Passenger Info */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <span className="w-5 h-5 rounded-[6px] bg-[#00388f] text-white flex items-center justify-center text-[11px] font-bold font-mono">4</span>
              <span>Passenger Information &amp; FareHarbour Custom Fields</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-slate-600 block mb-1 font-bold">Lead Passenger Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Maximilian Krause"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none focus:border-[#00388f]"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-600 block mb-1 font-bold">Email Address</label>
                <input
                  type="email"
                  placeholder="guest@domain.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-600 block mb-1 font-bold">Mobile / WhatsApp</label>
                <input
                  type="text"
                  placeholder="+971 50 123 4567"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none focus:border-[#00388f]"
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <label className="text-[11px] text-slate-600 uppercase font-mono block font-bold">
                Transfer Logistics Option
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTransferType('none')}
                  className={`p-2.5 rounded-[8px] border text-left transition cursor-pointer ${
                    transferType === 'none'
                      ? 'bg-blue-50 border-[#00388f] text-[#00388f]'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs">Direct Berth Arrival</div>
                  <div className="text-[11px] text-slate-500 font-mono">No Transfer (AED 0)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTransferType('sharing')}
                  className={`p-2.5 rounded-[8px] border text-left transition cursor-pointer ${
                    transferType === 'sharing'
                      ? 'bg-blue-50 border-[#00388f] text-[#00388f]'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center justify-between">
                    <span>Shared Transfer</span>
                    <span className="text-[#00388f] font-mono text-[11px] font-bold">+50/pax</span>
                  </div>
                  <div className="text-[11px] text-slate-500">AC Coach / Hotel Shuttle</div>
                </button>

                <button
                  type="button"
                  onClick={() => setTransferType('private')}
                  className={`p-2.5 rounded-[8px] border text-left transition cursor-pointer ${
                    transferType === 'private'
                      ? 'bg-blue-50 border-[#00388f] text-[#00388f]'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center justify-between">
                    <span>Private Chauffeur</span>
                    <span className="text-[#00388f] font-mono text-[11px] font-bold">+180 AED</span>
                  </div>
                  <div className="text-[11px] text-slate-500">Exclusive VIP Luxury Car</div>
                </button>
              </div>
            </div>

            {/* Conditional Pickup & Drop-Off Inputs */}
            {transferType !== 'none' && (
              <div className="p-3.5 rounded-[12px] bg-[#f4f5f8] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <Car className="w-3.5 h-3.5 text-[#00388f]" />
                    <span>Hotel Pickup &amp; Drop-Off Locations</span>
                  </span>
                  <span className="text-[11px] text-[#00388f] font-mono font-bold">
                    Transfer Surcharge: +AED {transferFee}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-700 font-bold block mb-1">
                      Pickup Location / Hotel Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Address Beach Resort JBR, Main Lobby"
                      value={hotelPickup}
                      onChange={(e) => setHotelPickup(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] text-slate-700 font-bold">
                        Drop-Off Location *
                      </label>
                      <button
                        type="button"
                        onClick={() => setHotelDropoff(hotelPickup || 'Same as Pickup Hotel')}
                        className="text-[11px] text-[#00388f] hover:underline font-mono font-semibold cursor-pointer"
                      >
                        Same as Pickup
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Address Beach Resort JBR or Dubai Mall"
                      value={hotelDropoff}
                      onChange={(e) => setHotelDropoff(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 text-xs outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] text-slate-600 font-bold block mb-1">
                    Room / Suite Number (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Room 1408"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 text-xs outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-[11px] text-slate-600 block mb-1 font-bold">Special Occasion / Dietary Notes</label>
              <input
                type="text"
                placeholder="e.g. Anniversary window table, vegetarian meal"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none focus:border-[#00388f]"
              />
            </div>
          </div>

          {/* Step 5: Tender, Booking Channel & Manual Booking Amount Override */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <span className="w-5 h-5 rounded-[6px] bg-[#00388f] text-white flex items-center justify-center text-[11px] font-bold font-mono">5</span>
              <span>Tender / Payment &amp; Channel</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-600 block mb-1 font-bold">Booking Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none cursor-pointer"
                >
                  <option value="Celeste Direct">Celeste Direct (Direct / Phone)</option>
                  <option value="Walk-In">Walk-In (Pier Kiosk / Desk)</option>
                  <option value="B2C Direct Storefront">B2C Direct Storefront</option>
                  <option value="Direct B2B">B2B Wholesale Travel Agency</option>
                  <option value="GetYourGuide">GetYourGuide (OTA Webhook)</option>
                  <option value="Viator">Viator / TripAdvisor</option>
                  <option value="Klook">Klook Marketplace</option>
                  <option value="Bokun">Bokun Distribution</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-600 block mb-1 font-bold">Payment / Tender Method</label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-medium outline-none cursor-pointer"
                >
                  <option value="Paid Online">Credit Card (Stripe UAE Terminal)</option>
                  <option value="B2B Credit Line">B2B Agency Credit Line (Net Terms)</option>
                  <option value="Cash at Dock">Cash on Arrival (Dock Kiosk)</option>
                </select>
              </div>
            </div>

            {/* Customized Price & Discount Manager */}
            <div className="p-4 rounded-[12px] bg-[#f4f5f8] border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-slate-900 font-bold text-xs select-none">
                  <input
                    type="checkbox"
                    checked={isCustomPriceEnabled}
                    onChange={(e) => {
                      setIsCustomPriceEnabled(e.target.checked);
                      if (e.target.checked && customOverrideAmountAED === 0) {
                        setCustomOverrideAmountAED(calculatedStandardNet);
                      }
                    }}
                    className="w-4 h-4 rounded border-slate-300 text-[#00388f] focus:ring-0 cursor-pointer"
                  />
                  <span>Apply Customized Price or Discount to this Booking</span>
                </label>
                <span className="text-[11px] text-[#00388f] font-mono font-semibold self-start sm:self-auto">
                  FareHarbour Custom Tender
                </span>
              </div>

              {isCustomPriceEnabled && (
                <div className="pt-2 border-t border-slate-200 space-y-3 animate-fadeIn">
                  {/* Mode Selector Tabs */}
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-white rounded-[8px] border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setDiscountMode('percent')}
                      className={`py-1.5 px-2 rounded-[6px] font-bold transition cursor-pointer text-center ${
                        discountMode === 'percent'
                          ? 'bg-[#00388f] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Percentage (%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountMode('fixed')}
                      className={`py-1.5 px-2 rounded-[6px] font-bold transition cursor-pointer text-center ${
                        discountMode === 'fixed'
                          ? 'bg-[#00388f] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Fixed AED Off
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountMode('override')}
                      className={`py-1.5 px-2 rounded-[6px] font-bold transition cursor-pointer text-center ${
                        discountMode === 'override'
                          ? 'bg-[#00388f] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Exact Net Override
                    </button>
                  </div>

                  {/* Mode Specific Inputs */}
                  {discountMode === 'percent' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Discount Percentage:</span>
                        <span className="font-mono font-bold text-[#00388f]">{discountPercent}% Off</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[5, 10, 15, 20, 25, 30].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDiscountPercent(pct)}
                            className={`px-2.5 py-1 rounded-[8px] text-xs font-mono font-bold transition cursor-pointer border ${
                              discountPercent === pct
                                ? 'bg-[#00388f] text-white border-[#00388f]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                        <div className="flex items-center gap-1 ml-auto">
                          <input
                            type="number"
                            min="1"
                            max="99"
                            value={discountPercent}
                            onChange={(e) => setDiscountPercent(Math.max(1, Math.min(99, parseInt(e.target.value) || 0)))}
                            className="w-16 bg-white border border-slate-300 rounded-[8px] px-2 py-1 text-xs text-slate-900 font-mono text-center focus:border-[#00388f] outline-none"
                          />
                          <span className="text-xs text-slate-500 font-mono">%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {discountMode === 'fixed' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Deduct Fixed Amount:</span>
                        <span className="font-mono font-bold text-[#00388f]">-AED {discountFixedAED}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {[25, 50, 100, 150, 200].map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => setDiscountFixedAED(amt)}
                            className={`px-3 py-1 rounded-[8px] text-xs font-mono font-bold transition cursor-pointer border ${
                              discountFixedAED === amt
                                ? 'bg-[#00388f] text-white border-[#00388f]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            AED {amt}
                          </button>
                        ))}
                        <div className="flex items-center gap-1.5 ml-auto">
                          <input
                            type="number"
                            min="1"
                            value={discountFixedAED}
                            onChange={(e) => setDiscountFixedAED(parseFloat(e.target.value) || 0)}
                            className="w-24 bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs text-slate-900 font-mono text-center focus:border-[#00388f] outline-none"
                          />
                          <span className="text-xs text-slate-500 font-mono">AED</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {discountMode === 'override' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">Agreed Direct Net Amount:</span>
                        <span className="font-mono font-bold text-[#00388f]">AED {customOverrideAmountAED}</span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={customOverrideAmountAED}
                          onChange={(e) => setCustomOverrideAmountAED(parseFloat(e.target.value) || 0)}
                          className="w-full bg-white border border-[#00388f] rounded-[8px] px-3.5 py-2 text-[#00388f] font-mono font-bold text-sm focus:outline-none"
                          placeholder="0.00"
                          required
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500 font-bold">
                          AED NET
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Reason / Courtesy Note */}
                  <div className="space-y-1">
                    <label className="text-[11px] text-slate-600 font-mono uppercase tracking-wider block font-bold">
                      Discount Reason / Courtesy Note
                    </label>
                    <select
                      value={discountReason}
                      onChange={(e) => setDiscountReason(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-800 outline-none cursor-pointer"
                    >
                      <option value="VIP Special Courtesy">VIP Special Courtesy</option>
                      <option value="Direct Walk-in Pier Offer">Direct Walk-in Pier Offer</option>
                      <option value="Family & Friends Discount">Family & Friends Discount</option>
                      <option value="Management Discretionary Waiver">Management Discretionary Waiver</option>
                      <option value="Promotional Campaign Rate">Promotional Campaign Rate</option>
                      <option value="Custom Group Negotiation">Custom Group Negotiation</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Live Pricing Summary */}
            <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-2 font-mono text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Standard Calculated Total:</span>
                <span className="text-slate-900 font-bold">AED {calculatedBaseGross.toFixed(2)}</span>
              </div>

              {isB2B && !isCustomPriceEnabled && !partnerCustomOverride && (
                <div className="flex justify-between text-[#00388f]">
                  <span>B2B Contract Wholesale Discount:</span>
                  <span>-AED {calculatedB2bDiscountAED.toFixed(2)}</span>
                </div>
              )}

              {isCustomPriceEnabled && (
                <div className="flex justify-between text-emerald-700 bg-emerald-50 p-2 rounded-[8px] border border-emerald-200">
                  <span className="flex items-center gap-1 font-semibold">
                    <span>Applied Manual Discount ({discountReason}):</span>
                  </span>
                  <span className="font-bold">-AED {appliedDiscountAED.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between text-base font-bold text-[#00388f] pt-2 border-t border-slate-200">
                <span>Final Recorded Net Total:</span>
                <span className="tabular-nums">AED {finalNet.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {formError && (
            <MuiAlert severity="error" dense onClose={() => setFormError(null)}>
              {formError}
            </MuiAlert>
          )}

          {/* Modal Footer Controls */}
          <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-[8px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 sm:px-6 py-2.5 font-bold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>Confirm &amp; Dispatch to Manifest</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
