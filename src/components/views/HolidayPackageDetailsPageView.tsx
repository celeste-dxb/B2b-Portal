import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Users,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Lock,
  ArrowRight,
  MapPin,
  X,
  QrCode,
  Phone,
  Check,
  Award,
  Ship,
  Home,
  AlertCircle,
  Printer,
  Share2,
  Heart,
  Info
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { HolidayPackageCombo, Reservation, TravelProduct } from '../../types';
import { StorefrontHeader } from '../common/StorefrontHeader';
import { StorefrontBreadcrumb } from '../common/StorefrontBreadcrumb';
import { MuiAlert } from '../common/MuiAlert';
import { usePageSeo } from '../../utils/usePageSeo';
import { PageSeoSettings } from '../../types';
import downtownSkylineImg from '../../assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

interface HolidayPackageDetailsPageViewProps {
  packageId: string;
  onNavigate: (path: string) => void;
}

export const HolidayPackageDetailsPageView: React.FC<HolidayPackageDetailsPageViewProps> = ({
  packageId,
  onNavigate
}) => {
  const {
    holidayPackages,
    products,
    createReservation,
    currentUser,
    whiteLabel
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyError } = useNotification();

  // Find holiday package combo
  const pkg = useMemo<HolidayPackageCombo | null>(() => {
    return (
      holidayPackages.find(
        (p) =>
          p.id === packageId ||
          p.slug === packageId ||
          p.id.toLowerCase() === (packageId || '').toLowerCase()
      ) ||
      holidayPackages[0] ||
      null
    );
  }, [holidayPackages, packageId]);

  // Synchronize dynamic meta-tags into document head
  const comboSeo = useMemo<PageSeoSettings | null>(() => {
    if (!pkg) return null;
    const title = `${pkg.title} | Luxury Dubai Holiday Combo`;
    const desc = pkg.description || `Stay in luxury holiday homes and cruise Dubai Marina with 5-star hospitality. Book direct from AED ${pkg.comboPriceAED}.`;
    return {
      pageId: `combo-${pkg.id}`,
      pageTitle: pkg.title,
      slug: `/holiday-package/${pkg.id}`,
      metaTitle: title,
      metaDescription: desc,
      focusKeywords: [pkg.title.toLowerCase(), 'dubai holiday combo', 'yacht and stay dubai'],
      canonicalUrl: `https://celesteholidays.ae/holiday-package/${pkg.id}`,
      robotsDirectives: 'index, follow',
      ogTitle: title,
      ogDescription: desc,
      ogImage: pkg.heroImage || downtownSkylineImg,
      ogType: 'product',
      twitterCard: 'summary_large_image',
      twitterTitle: title,
      twitterDescription: desc,
      twitterImage: pkg.heroImage || downtownSkylineImg,
      schemaType: 'TouristAttraction',
      schemaJson: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        "name": pkg.title,
        "description": desc,
        "offers": {
          "@type": "Offer",
          "price": pkg.comboPriceAED,
          "priceCurrency": "AED"
        }
      }, null, 2),
      h1Tag: pkg.title,
      breadcrumbs: [{ label: 'Home', url: '/' }, { label: 'Packages', url: '/experiences' }],
      sitemapPriority: 0.8,
      sitemapChangeFreq: 'weekly',
      seoScore: 90,
      auditFindings: [],
      updatedAt: new Date().toISOString().split('T')[0]
    };
  }, [pkg]);

  usePageSeo(comboSeo);

  // Gallery state
  const galleryImages = useMemo(() => {
    if (!pkg) return [];
    const list = pkg.heroImage ? [pkg.heroImage] : [];
    if (pkg.gallery && pkg.gallery.length > 0) {
      pkg.gallery.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [pkg]);

  const [activeImage, setActiveImage] = useState<string>(() => pkg?.heroImage || '');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isCopiedShare, setIsCopiedShare] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (pkg?.heroImage) {
      setActiveImage(pkg.heroImage);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pkg]);

  // Linked products detail
  const bundledProducts = useMemo<TravelProduct[]>(() => {
    if (!pkg || !pkg.includedProductIds) return [];
    return pkg.includedProductIds
      .map((id) => products.find((p) => p.id === id))
      .filter((p): p is TravelProduct => p !== undefined);
  }, [pkg, products]);

  // Booking Form State
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [infants, setInfants] = useState(0);
  const [transferType, setTransferType] = useState('sharing');
  const [guestName, setGuestName] = useState(currentUser?.name || '');
  const [guestEmail, setGuestEmail] = useState(currentUser?.email || '');
  const [guestPhone, setGuestPhone] = useState('+971 50 123 4567');
  const [hotelPickup, setHotelPickup] = useState('');
  const [specialRequests] = useState('');
  const [completedBooking, setCompletedBooking] = useState<Reservation | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Pricing calculations
  const adultRate = pkg?.pricing?.adult || pkg?.comboPriceAED || 489;
  const kidRate = pkg?.pricing?.kid || Math.round(adultRate * 0.65);
  const infantRate = pkg?.pricing?.infant || 0;

  const adultIndividualTotal = pkg?.individualPricing?.adult || pkg?.individualTotalAED || 680;
  const kidIndividualTotal = pkg?.individualPricing?.kid || Math.round(adultIndividualTotal * 0.65);

  const transferSurcharge = transferType === 'private' ? 250 : 0;
  const totalAmount = adults * adultRate + kids * kidRate + infants * infantRate + transferSurcharge;
  const standardTotalAmount =
    adults * adultIndividualTotal + kids * kidIndividualTotal + transferSurcharge;
  const totalSavings = Math.max(0, standardTotalAmount - totalAmount);

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setIsCopiedShare(true);
      notifyInfo('Holiday package URL copied to clipboard.', 'Pass Link Copied');
      setTimeout(() => setIsCopiedShare(false), 2500);
    }
  };

  const handleBookPackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkg) return;

    if (!guestName.trim() || !guestEmail.trim()) {
      const msg = 'Please provide your name and email address for voucher delivery.';
      setBookingError(msg);
      notifyError(msg, 'Missing Guest Details');
      return;
    }
    setBookingError(null);

    setIsProcessing(true);

    setTimeout(() => {
      const bookingId = `CEL-PKG-${Math.floor(100000 + Math.random() * 900000)}`;
      const newReservation: Reservation = {
        id: bookingId,
        otaBookingRef: `WEB-COMBO-${Math.floor(10000 + Math.random() * 90000)}`,
        channel: 'Direct B2C Storefront',
        productId: bundledProducts[0]?.id || 'prod-combo-pass',
        productTitle: pkg.title,
        packageId: 'tier-combo-pass',
        packageName: 'All-Inclusive Combo Pass',
        date: bookingDate,
        timeSlot: 'Flexible Multi-Day Pass',
        pax: { adult: adults, kid: kids, infant: infants },
        totalGuests: adults + kids + infants,
        transferType: transferType === 'private' ? 'Private VIP Van' : 'Complimentary Shared Transfer',
        customer: {
          name: guestName,
          email: guestEmail,
          phone: guestPhone,
          hotelPickup: hotelPickup.trim() || 'Dubai Marina Meeting Point',
          specialRequests: specialRequests.trim() || 'Holiday Package Multi-Day Pass Voucher'
        },
        financials: {
          grossAmountAED: totalAmount,
          b2bDiscountAED: 0,
          commissionAED: 0,
          netAmountAED: totalAmount
        },
        paymentStatus: 'Paid Online',
        paymentGatewayUsed: 'Stripe Direct Gateway',
        manifestStatus: 'Confirmed',
        createdAt: new Date().toISOString(),
        barcode: `BAR-${Date.now()}`
      };

      createReservation(newReservation);
      setCompletedBooking(newReservation);
      setIsProcessing(false);
      notifySuccess(`Combo pass ${bookingId} confirmed and voucher issued.`, 'Package Booked');
    }, 700);
  };

  if (!pkg) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="w-12 h-12 text-slate-400 mb-3" />
        <h2 className="text-xl font-bold text-slate-800">Holiday Package Not Found</h2>
        <p className="text-sm text-slate-500 mt-1 mb-4">
          The requested holiday combo package could not be retrieved.
        </p>
        <button
          onClick={() => onNavigate('experiences')}
          className="px-5 py-2.5 bg-[#0047b3] !text-white rounded-xl font-semibold shadow-xs hover:bg-blue-700"
        >
          Return to Experiences
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-800 flex flex-col selection:bg-[#0047b3] selection:text-white">
      {/* 1. Static Brand Header */}
      <StorefrontHeader
        activeNavTab="experiences"
        onNavigateTab={(tab) => onNavigate(tab)}
        onOpenLogin={() => onNavigate('login/b2b')}
        onOpenCustomerLogin={() => onNavigate('login/user')}
        onOpenCustomerPortal={() => onNavigate('user/portal')}
        onOpenRegisterB2B={() => onNavigate('register/b2b')}
        onOpenAdminPortal={() => onNavigate('admin')}
      />

      {/* 2. Breadcrumbs & Header Bar */}
      <StorefrontBreadcrumb
        className="bg-white"
        backLabel="All Experiences"
        onBack={() => onNavigate('experiences')}
        items={[
          { label: 'Home', onClick: () => onNavigate('storefront') },
          { label: 'Experiences', onClick: () => onNavigate('experiences') },
          { label: 'Holiday Packages', onClick: () => onNavigate('experiences') },
          { label: pkg.title },
        ]}
        rightSlot={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-all font-medium text-xs cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isCopiedShare ? 'Link Copied!' : 'Share Pass'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSaved(!isSaved)}
              className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all font-medium text-xs cursor-pointer ${
                isSaved
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Wishlist'}</span>
            </button>
          </div>
        }
      />

      {/* 3. Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 8 COLS: Detailed Content */}
          <div className="lg:col-span-8 space-y-8">
            {/* Package Hero & Gallery */}
            <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-2xs p-4 sm:p-6">
              {/* Badges & Title */}
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="px-3 py-1 text-xs font-bold rounded-md bg-amber-500 text-white shadow-xs">
                  {pkg.badge || '🏆 Best Value Combo'}
                </span>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-blue-50 text-[#0047b3] border border-blue-200">
                  Holiday Packages
                </span>
                <span className="px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Instant Pass Confirmation
                </span>
                <span className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 text-slate-600 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {pkg.duration}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
                {pkg.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 font-medium mt-1.5 leading-relaxed">
                {pkg.tagline}
              </p>

              {/* High-Res Hero Gallery */}
              <div className="mt-6 space-y-3">
                <div
                  className="relative h-72 sm:h-96 w-full rounded-xl overflow-hidden bg-slate-900 group cursor-pointer"
                  onClick={() => setIsLightboxOpen(true)}
                >
                  <img
                    src={activeImage}
                    alt={pkg.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white text-xs">
                    <span className="bg-slate-900/75 px-3 py-1.5 rounded-[8px] font-medium">
                      Click to expand full resolution gallery
                    </span>
                    <span className="bg-[#0047b3] px-3 py-1.5 rounded-lg font-bold">
                      Guaranteed Savings: AED {pkg.savingsAED || totalSavings}
                    </span>
                  </div>
                </div>

                {/* Thumbnails row */}
                {galleryImages.length > 1 && (
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {galleryImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActiveImage(img)}
                        className={`relative w-20 h-16 sm:w-24 sm:h-18 rounded-lg overflow-hidden flex-shrink-0 border-2 transition-all ${
                          activeImage === img
                            ? 'border-[#0047b3] scale-102 shadow-xs'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Value Highlight Banner */}
              <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-blue-50/90 to-indigo-50/90 border border-blue-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#0047b3] text-white flex items-center justify-center font-bold flex-shrink-0 shadow-xs">
                    <Award className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      All-Inclusive Package Discount
                    </h4>
                    <p className="text-xs text-slate-600">
                      Individual booking price: <span className="line-through text-slate-400 font-mono">AED {pkg.individualTotalAED}</span>. You pay only{' '}
                      <span className="font-bold text-[#0047b3] font-mono">AED {pkg.comboPriceAED}</span> per adult.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold shadow-xs">
                    Save {Math.round(((pkg.savingsAED || 190) / (pkg.individualTotalAED || 680)) * 100)}% Instantly
                  </span>
                </div>
              </div>
            </div>

            {/* Comprehensive Pricing & Age Policies */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0047b3] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Transparent Pricing & Age Policy Breakdown
                  </h2>
                  <p className="text-xs text-slate-500">
                    Standard rates, child age criteria, and complimentary infant policy for bundled attractions.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Adult Policy */}
                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-[#0047b3] text-white">
                        Adult Pass
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">Age 12+ Years</span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-2xl font-black text-[#0047b3] font-mono">
                        AED {pkg.pricing?.adult || pkg.comboPriceAED}
                      </span>
                      <span className="text-xs text-slate-400 line-through font-mono">
                        AED {pkg.individualPricing?.adult || pkg.individualTotalAED}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {pkg.agePolicies?.adultPolicy ||
                        'Full access to all included activities, 5-star hotel buffet, VIP boarding passes, and reserved deck seating.'}
                    </p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-blue-100 text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Includes All Activities & Meals</span>
                  </div>
                </div>

                {/* 2. Kid Policy */}
                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500 text-white">
                        Kid Pass
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">Age 3–11 Years</span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-2xl font-black text-amber-600 font-mono">
                        AED {pkg.pricing?.kid || Math.round(pkg.comboPriceAED * 0.65)}
                      </span>
                      <span className="text-xs text-slate-400 line-through font-mono">
                        AED {pkg.individualPricing?.kid || Math.round((pkg.individualTotalAED || 680) * 0.65)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {pkg.agePolicies?.kidPolicy ||
                        'Special discounted junior package rate. Includes kid-friendly dining options, fitted safety vests, and interactive entertainment.'}
                    </p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-amber-100 text-[11px] font-bold text-amber-800 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Child Friendly & Safe</span>
                  </div>
                </div>

                {/* 3. Infant Policy */}
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-600 text-white">
                        Infant Pass
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">Age 0–2 Years</span>
                    </div>
                    <div className="flex items-baseline gap-2 mt-2">
                      <span className="text-2xl font-black text-emerald-600 font-mono">
                        FREE (AED 0)
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                      {pkg.agePolicies?.infantPolicy ||
                        '100% complimentary admission for babies and toddlers. Must be accompanied by a paying adult pass holder.'}
                    </p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-emerald-100 text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>Complimentary / 0 AED</span>
                  </div>
                </div>
              </div>

              {/* Policy Notes */}
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-600">
                <Info className="w-4 h-4 text-[#0047b3] flex-shrink-0 mt-0.5" />
                <p>
                  <strong>Age Verification Notice:</strong> Children and infants may be requested to present valid Emirates ID or Passport upon boarding. Activities can be undertaken consecutively or scheduled across separate dates within the 7-day validity window.
                </p>
              </div>
            </div>

            {/* Included Activities & Attractions Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0047b3] flex items-center justify-center">
                    <Ship className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      Bundled Attractions Included in This Package
                    </h2>
                    <p className="text-xs text-slate-500">
                      You receive full admission to all {bundledProducts.length || 2} premium experiences.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#0047b3] bg-blue-50 px-2.5 py-1 rounded-md">
                  {bundledProducts.length || 2} Attractions Included
                </span>
              </div>

              <div className="space-y-4">
                {bundledProducts.map((item, index) => {
                  const defaultPkg = item.packages?.[0];
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 p-4 hover:border-[#0047b3]/40 transition-all bg-white flex flex-col sm:flex-row gap-4 items-start"
                    >
                      <div className="w-full sm:w-44 h-32 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0 relative">
                        <img
                          src={item.heroImage || item.gallery?.[0]}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[6px] bg-slate-900/75 text-white text-[10px] font-bold">
                          Attraction {index + 1}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-[#0047b3] uppercase tracking-wider">
                              {item.category}
                            </span>
                            <span className="text-xs text-slate-500 font-mono">
                              Regular: <span className="line-through">AED {defaultPkg?.pricing.adult || 250}</span>
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                            {item.shortDescription || item.fullOverview}
                          </p>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-3 text-slate-600">
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              {item.duration || '2 Hours'}
                            </span>
                            <span className="flex items-center gap-1 font-medium">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {item.location || 'Dubai Marina'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                              100% Included in Combo
                            </span>
                            <button
                              type="button"
                              onClick={() => onNavigate(`product/${item.id}`)}
                              className="text-xs font-semibold text-[#0047b3] hover:underline flex items-center gap-0.5"
                            >
                              <span>Details</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Flexible Itinerary / Schedule */}
            {pkg.itinerarySummary && pkg.itinerarySummary.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0047b3] flex items-center justify-center">
                    <Calendar className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-800">
                      Suggested Flexible Itinerary
                    </h2>
                    <p className="text-xs text-slate-500">
                      Choose to enjoy activities on the same day or spread across multiple days at your leisure.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  {pkg.itinerarySummary.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#0047b3] text-white flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-slate-900">{step.title}</h4>
                          <span className="text-[11px] font-mono text-[#0047b3] font-semibold">
                            {step.day}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{step.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inclusions & Highlights */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    What&apos;s Included & Highlights
                  </h2>
                  <p className="text-xs text-slate-500">Everything provided with your Celeste combo pass.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Combo Inclusions
                  </h3>
                  <div className="space-y-2">
                    {(pkg.inclusions || [
                      'Luxury Catamaran Dinner Cruise admission with 5-star international buffet',
                      'Golden Hour Sunset Cruise pass with refreshments',
                      'Unlimited soft drinks, mineral water, tea & artisan coffee',
                      'Tanura dance and live ambient music performance',
                      'Official DTCM maritime insurance coverage & licensed captain'
                    ]).map((inc, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{inc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Highlights & Perks
                  </h3>
                  <div className="space-y-2">
                    {(pkg.highlights || [
                      'Copthorne Hotel International 5-star buffet',
                      'Ain Dubai & Dubai Marina skyline panoramas',
                      'Instant digital passes sent directly to WhatsApp & email',
                      '24-hour hassle-free reschedule policy'
                    ]).map((h, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                        <Sparkles className="w-4 h-4 text-[#0047b3] flex-shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Terms */}
              {pkg.termsAndConditions && (
                <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                  <strong>Terms & Validity:</strong> {pkg.termsAndConditions}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT 4 COLS: Sticky FareHarbour-style Booking Widget */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-md p-5 sm:p-6">
              {completedBooking ? (
                /* Success State */
                <div className="text-center py-4 space-y-4 animate-fadeIn">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Combo Pass Confirmed!
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Your digital holiday package voucher is issued and ready.
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-left space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Booking Ref:</span>
                      <span className="font-bold text-[#0047b3]">{completedBooking.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Guest:</span>
                      <span className="font-bold text-slate-800">{completedBooking.customer.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Start Date:</span>
                      <span className="font-bold text-slate-800">{completedBooking.date}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Pass Holders:</span>
                      <span className="font-bold text-slate-800">
                        {completedBooking.pax.adult} Adults
                        {completedBooking.pax.kid > 0 ? `, ${completedBooking.pax.kid} Kids` : ''}
                        {completedBooking.pax.infant > 0 ? `, ${completedBooking.pax.infant} Infants` : ''}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                      <span className="font-sans font-bold text-slate-700">Total Paid:</span>
                      <span className="font-bold text-emerald-600 font-mono">
                        AED {completedBooking.financials.grossAmountAED}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-blue-50 rounded-xl border border-blue-100 flex items-center gap-3 text-left">
                    <QrCode className="w-10 h-10 text-[#0047b3] flex-shrink-0" />
                    <div className="text-[11px] text-slate-600">
                      <p className="font-bold text-slate-900">Digital Mobile Boarding Pass</p>
                      <p>Show QR code at the pier or activity check-in desk.</p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="w-full py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Pass & Receipt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('experiences')}
                      className="w-full py-2.5 rounded-xl bg-[#0047b3] hover:bg-blue-700 !text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span className="text-white">Explore More Experiences</span>
                      <ArrowRight className="w-4 h-4 text-white" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Interactive Booking Form */
                <form onSubmit={handleBookPackage} className="space-y-4">
                  <div>
                    <span className="text-[11px] uppercase font-bold tracking-wider text-slate-400">
                      All-Inclusive Combo Pricing
                    </span>
                    <div className="flex items-baseline justify-between mt-1">
                      <div>
                        <span className="text-3xl font-black text-[#0047b3] font-mono">
                          AED {pkg.comboPriceAED}
                        </span>
                        <span className="text-xs text-slate-500 font-medium ml-1">/ adult</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-400 line-through font-mono">
                          AED {pkg.individualTotalAED}
                        </span>
                        <span className="block text-[11px] font-bold text-emerald-600">
                          Save AED {pkg.savingsAED}
                        </span>
                      </div>
                    </div>
                  </div>

                  <hr className="border-slate-100" />

                  {/* 1. Date Selector */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Select First Activity Date *</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Remaining activities can be enjoyed within 7 days.
                    </p>
                  </div>

                  {/* 2. Guest Quantities Stepper */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Pass Holders & Quantity</span>
                    </label>

                    {/* Adults Stepper */}
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">Adults (12+ yrs)</p>
                        <p className="text-[11px] text-[#0047b3] font-mono font-bold">
                          AED {adultRate} each
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm w-6 text-center font-mono tabular-nums">{adults}</span>
                        <button
                          type="button"
                          onClick={() => setAdults((prev) => prev + 1)}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Kids Stepper */}
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">Kids (3–11 yrs)</p>
                        <p className="text-[11px] text-amber-600 font-mono font-bold">
                          AED {kidRate} each
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setKids((prev) => Math.max(0, prev - 1))}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm w-6 text-center font-mono tabular-nums">{kids}</span>
                        <button
                          type="button"
                          onClick={() => setKids((prev) => prev + 1)}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Infants Stepper */}
                    <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">Infants (0–2 yrs)</p>
                        <p className="text-[11px] text-emerald-600 font-mono font-bold">
                          FREE (0 AED)
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setInfants((prev) => Math.max(0, prev - 1))}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          -
                        </button>
                        <span className="font-bold text-sm w-6 text-center font-mono tabular-nums">{infants}</span>
                        <button
                          type="button"
                          onClick={() => setInfants((prev) => prev + 1)}
                          className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-bold flex items-center justify-center hover:bg-slate-100 transition-all text-sm cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 3. Hotel Transfers */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                      Hotel Pick-Up & Drop-off Transfer
                    </label>
                    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTransferType('sharing')}
                        className={`p-2.5 min-h-[44px] rounded-lg border text-left transition-all cursor-pointer ${
                          transferType === 'sharing'
                            ? 'border-[#0047b3] bg-blue-50/50 text-[#0047b3]'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <p className="text-xs font-bold">Shared Transfer</p>
                        <p className="text-[10px] text-emerald-600 font-semibold">Complimentary</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferType('private')}
                        className={`p-2.5 min-h-[44px] rounded-lg border text-left transition-all cursor-pointer ${
                          transferType === 'private'
                            ? 'border-[#0047b3] bg-blue-50/50 text-[#0047b3]'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <p className="text-xs font-bold">Private VIP Van</p>
                        <p className="text-[10px] text-slate-500 font-semibold">+AED 250</p>
                      </button>
                    </div>
                  </div>

                  {/* 4. Guest Details */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                      Lead Guest Details
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Full Name *"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email Address for Voucher Delivery *"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="tel"
                      placeholder="WhatsApp Mobile (+971 ...)"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="text"
                      placeholder="Hotel Name / Room for Pick-Up (Optional)"
                      value={hotelPickup}
                      onChange={(e) => setHotelPickup(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* 5. Live Price Summary */}
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1.5 font-mono">
                    <div className="flex justify-between text-slate-600">
                      <span>{adults} × Adult Pass:</span>
                      <span>AED {adults * adultRate}</span>
                    </div>
                    {kids > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>{kids} × Kid Pass:</span>
                        <span>AED {kids * kidRate}</span>
                      </div>
                    )}
                    {infants > 0 && (
                      <div className="flex justify-between text-emerald-600 font-medium">
                        <span>{infants} × Infant:</span>
                        <span>FREE (0 AED)</span>
                      </div>
                    )}
                    {transferType === 'private' && (
                      <div className="flex justify-between text-slate-600">
                        <span>Private VIP Transfer:</span>
                        <span>AED 250</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline font-sans">
                      <div>
                        <span className="font-extrabold text-slate-900 text-sm">Total Amount:</span>
                        <p className="text-[11px] text-emerald-600 font-bold">
                          Includes All Taxes & Inclusions
                        </p>
                      </div>
                      <span className="text-xl font-black text-[#0047b3] font-mono">
                        AED {totalAmount}
                      </span>
                    </div>
                  </div>

                  {bookingError && (
                    <MuiAlert severity="error" dense onClose={() => setBookingError(null)}>
                      {bookingError}
                    </MuiAlert>
                  )}

                  {/* 6. Submit Button */}
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-3.5 bg-[#0047b3] hover:bg-blue-700 !text-white rounded-xl font-bold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    <Lock className="w-4 h-4 text-white" />
                    <span className="text-white">
                      {isProcessing ? 'Generating Combo Passes...' : `Instant Book Pass · AED ${totalAmount}`}
                    </span>
                  </button>

                  <div className="flex items-center justify-center gap-4 text-[11px] text-slate-400 font-medium pt-1">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      256-Bit SSL Secure
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      Free 24h Cancel
                    </span>
                  </div>
                </form>
              )}
            </div>

            {/* Need Assistance Card */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs text-xs space-y-2">
              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0047b3]" />
                <span>Dedicated Holiday Pass Concierge</span>
              </p>
              <p className="text-slate-500">
                Custom party sizes, corporate buyout, or private yacht upgrades? Our concierge is available 24/7.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[#0047b3] font-bold">
                <a href={`tel:${whiteLabel.supportPhone || '+97143999999'}`} className="hover:underline whitespace-nowrap">
                  {whiteLabel.supportPhone || '+971 4 399 9999'}
                </a>
                <span className="text-slate-300">·</span>
                <a href={`mailto:${whiteLabel.supportEmail || 'vip@celesteholidays.ae'}`} className="hover:underline font-sans text-xs break-all">
                  {whiteLabel.supportEmail || 'vip@celesteholidays.ae'}
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Lightbox Modal */}
      {isLightboxOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/85 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-[8px] bg-white/20 text-white flex items-center justify-center hover:bg-white/35 transition-all cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-4xl max-h-[85vh] w-full rounded-[12px] overflow-hidden m3-elevation-3">
            <img src={activeImage} alt={pkg.title} className="w-full h-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
};
