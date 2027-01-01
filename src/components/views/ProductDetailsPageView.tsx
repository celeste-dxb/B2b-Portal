import React, { useState, useEffect, useMemo } from 'react';
import {
  Compass,
  Calendar,
  Users,
  Clock,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
  Star,
  Sparkles,
  CreditCard,
  Lock,
  ArrowRight,
  MapPin,
  X,
  FileCheck,
  QrCode,
  Phone,
  Mail,
  Search,
  Filter,
  Check,
  Award,
  Anchor,
  Ship,
  Sun,
  Moon,
  Home,
  MessageSquare,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  Info,
  Tag,
  Ticket,
  Printer,
  Share2,
  Heart,
  Car,
  ChevronLeft,
  AlertCircle
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { TravelProduct, PackageTier, Reservation } from '../../types';
import { FareHarbourCalendarPicker } from '../common/FareHarbourCalendarPicker';
import { StorefrontHeader } from '../common/StorefrontHeader';
import { StorefrontBreadcrumb } from '../common/StorefrontBreadcrumb';
import { MuiAlert } from '../common/MuiAlert';
import { usePageSeo } from '../../utils/usePageSeo';
import { resolveGuestAgePolicy } from '../../utils/agePolicy';

interface ProductDetailsPageViewProps {
  productId: string;
  onNavigate: (path: string) => void;
}

export const ProductDetailsPageView: React.FC<ProductDetailsPageViewProps> = ({
  productId,
  onNavigate
}) => {
  const {
    products,
    categories,
    experienceCategories,
    createReservation,
    currentUser,
    currentPartner,
    whiteLabel,
    addProductReview,
    calculateEffectivePrice,
    holidayPackages,
    theme,
    getProductSeo,
    productSeoSettings
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyError } = useNotification();

  // Find product by id (or match case-insensitively)
  const product = useMemo(() => {
    return (
      products.find(
        (p) =>
          p.id === productId ||
          p.id.toLowerCase() === (productId || '').toLowerCase()
      ) ||
      products.find((p) => p.title.toLowerCase().replace(/\s+/g, '-') === productId) ||
      null
    );
  }, [products, productId]);

  // Synchronize dynamic meta-tags (canonical, robots, og:image, twitter:card) into document head
  const currentProductSeo = useMemo(() => {
    if (!product) return null;
    return getProductSeo(product.id);
  }, [product, getProductSeo, productSeoSettings]);

  usePageSeo(currentProductSeo);

  // Gallery state
  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = product.heroImage ? [product.heroImage] : [];
    if (product.gallery && product.gallery.length > 0) {
      product.gallery.forEach((img) => {
        if (img && !list.includes(img)) list.push(img);
      });
    }
    return list;
  }, [product]);

  const [activeImage, setActiveImage] = useState<string>(() => product?.heroImage || '');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (product?.heroImage) {
      setActiveImage(product.heroImage);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product]);

  // Selected package tier & Deck filtering
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [selectedDeckFilter, setSelectedDeckFilter] = useState<string>('All');
  const [widgetDeckFilter, setWidgetDeckFilter] = useState<string>('All');

  // Detect if product has multiple deck options (e.g. Sunset or Dinner Cruises)
  const hasDecks = useMemo(() => {
    return product?.packages?.some((p) => !!p.deck) ?? false;
  }, [product]);

  useEffect(() => {
    if (product && product.packages && product.packages.length > 0) {
      setSelectedPackageId(product.packages[0].id);
      if (product.packages[0].deck) {
        setWidgetDeckFilter(product.packages[0].deck);
      }
    }
  }, [product]);

  const activePackage = useMemo<PackageTier | undefined>(() => {
    if (!product || !product.packages) return undefined;
    return (
      product.packages.find((p) => p.id === selectedPackageId) ||
      product.packages[0]
    );
  }, [product, selectedPackageId]);

  // Packages filtered for comparison view
  const displayedPackages = useMemo(() => {
    if (!product || !product.packages) return [];
    if (!hasDecks || selectedDeckFilter === 'All') return product.packages;
    return product.packages.filter((p) => p.deck === selectedDeckFilter);
  }, [product, hasDecks, selectedDeckFilter]);

  // Packages filtered for widget selection
  const widgetPackages = useMemo(() => {
    if (!product || !product.packages) return [];
    if (!hasDecks || widgetDeckFilter === 'All') return product.packages;
    return product.packages.filter((p) => p.deck === widgetDeckFilter);
  }, [product, hasDecks, widgetDeckFilter]);

  // Resolved Adult, Child, Infant Age Policy & Compulsory Adult Rule
  const agePolicy = useMemo(
    () => resolveGuestAgePolicy(product, experienceCategories),
    [product, experienceCategories]
  );
  const minAdults = agePolicy.adultCompulsory ? Math.max(1, agePolicy.minAdults || 1) : 0;

  // Booking Widget Inputs
  const [bookingDate, setBookingDate] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [timeSlot, setTimeSlot] = useState<string>('17:00 – 19:00 (Sunset Golden Hour)');
  const [adults, setAdults] = useState<number>(Math.max(2, minAdults));
  const [kids, setKids] = useState<number>(0);
  const [infants, setInfants] = useState<number>(0);
  const [transferType, setTransferType] = useState<string>('self');
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Enforce age policy & compulsory adult constraints when product or policy updates
  useEffect(() => {
    setBookingError(null);
    const nextKids = agePolicy.allowChild === false ? 0 : kids;
    const nextInfants = agePolicy.allowInfant === false ? 0 : infants;
    let nextAdults = Math.max(minAdults, adults);

    if (nextAdults + nextKids + nextInfants === 0) {
      if (minAdults > 0) {
        nextAdults = minAdults;
      } else if (agePolicy.allowChild !== false) {
        setKids(1);
      } else {
        nextAdults = 1;
      }
    }

    if (nextKids !== kids) setKids(nextKids);
    if (nextInfants !== infants) setInfants(nextInfants);
    if (nextAdults !== adults) setAdults(nextAdults);
  }, [product?.id, minAdults, agePolicy.allowChild, agePolicy.allowInfant]);

  // Checkout modal
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [guestName, setGuestName] = useState<string>(currentUser?.name || '');
  const [guestEmail, setGuestEmail] = useState<string>(currentUser?.email || '');
  const [guestPhone, setGuestPhone] = useState<string>('+971 50 123 4567');
  const [hotelPickup, setHotelPickup] = useState<string>('');
  const [hotelDropoff, setHotelDropoff] = useState<string>('');
  const [roomNumber, setRoomNumber] = useState<string>('');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [isBookingSuccess, setIsBookingSuccess] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);

  // Review submission
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTitle, setReviewTitle] = useState<string>('');
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewAuthor, setReviewAuthor] = useState<string>(currentUser?.name || '');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  // Effective seasonal pricing and live availability calculation
  const effectivePricing = useMemo(() => {
    if (!product || !activePackage) return null;
    return calculateEffectivePrice(product, activePackage, bookingDate);
  }, [product, activePackage, bookingDate, calculateEffectivePrice]);

  const adultPrice = effectivePricing ? effectivePricing.adult : (activePackage?.pricing.adult || 0);
  const kidPrice = effectivePricing ? effectivePricing.kid : (activePackage?.pricing.kid || 0);
  const infantPrice = effectivePricing ? effectivePricing.infant : (activePackage?.pricing.infant || 0);
  const adultSubtotal = adults * adultPrice;
  const kidSubtotal = kids * kidPrice;
  const infantSubtotal = infants * infantPrice;

  const isSoldOutOrUnavailable = !effectivePricing?.isAvailable || !!product?.isSoldOut;
  const unavailabilityReason = effectivePricing?.unavailabilityReason || (product?.isSoldOut ? 'This attraction is marked as SOLD OUT by management.' : undefined);

  // Check if this product is part of a complete holiday package combo
  const parentHolidayPackage = useMemo(() => {
    if (!product) return null;
    return holidayPackages.find((pkg) => pkg.active && pkg.includedProductIds.includes(product.id));
  }, [holidayPackages, product]);

  const transferSurcharge = useMemo(() => {
    if (transferType === 'shared') return (adults + kids) * 50;
    if (transferType === 'vip_private') return 180;
    return 0;
  }, [transferType, adults, kids]);

  const totalAmountAED = adultSubtotal + kidSubtotal + infantSubtotal + transferSurcharge;
  const vatAmountAED = Math.round(totalAmountAED * 0.05);

  // Related tours in same category
  const relatedTours = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 3);
  }, [products, product]);

  // Handle Share
  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    notifyInfo('Experience URL copied to clipboard.', 'Link Copied');
  };

  // Submit Booking
  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !activePackage) return;

    if (agePolicy.adultCompulsory && adults < minAdults) {
      const msg = `At least ${minAdults} adult${minAdults > 1 ? 's' : ''} (${agePolicy.adultAgeRange}) required for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy Validation');
      return;
    }
    if (agePolicy.allowChild === false && kids > 0) {
      const msg = `Children (${agePolicy.childAgeRange}) are not permitted for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy Validation');
      return;
    }
    if (agePolicy.allowInfant === false && infants > 0) {
      const msg = `Infants (${agePolicy.infantAgeRange}) are not permitted for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy Validation');
      return;
    }
    if (adults + kids + infants < 1) {
      const msg = 'Please select at least 1 guest to continue.';
      setBookingError(msg);
      notifyError(msg, 'Guest Policy Validation');
      return;
    }
    setBookingError(null);

    const newRes = createReservation({
      productId: product.id,
      productTitle: product.title,
      packageId: activePackage.id,
      packageName: activePackage.name,
      channel: currentUser?.role === 'b2b_partner' ? 'Direct B2B' : 'Direct Customer',
      b2bAgentId: currentPartner?.id,
      date: bookingDate,
      timeSlot: timeSlot.split(' ')[0],
      pax: { adult: adults, kid: kids, infant: infants },
      totalGuests: adults + kids + infants,
      transferType: transferType !== 'self' ? (transferType === 'shared' ? 'Shared Transfer' : 'Private VIP Chauffeur') : undefined,
      customer: {
        name: guestName,
        email: guestEmail,
        phone: guestPhone,
        hotelPickup: transferType !== 'self' ? hotelPickup : undefined,
        hotelDropoff: transferType !== 'self' ? (hotelDropoff || hotelPickup) : undefined,
        roomNumber: transferType !== 'self' && roomNumber ? roomNumber : undefined,
        specialRequests: specialRequests || undefined
      },
      financials: {
        grossAmountAED: totalAmountAED,
        b2bDiscountAED: 0,
        commissionAED: 0,
        netAmountAED: totalAmountAED
      },
      manifestStatus: 'Confirmed',
      paymentStatus: 'Paid Online',
      deck: activePackage.deck
    });

    setConfirmedReservation(newRes);
    setIsBookingSuccess(true);
    notifySuccess(`Reservation ${newRes.id} confirmed and e-ticket issued.`, 'Booking Confirmed');
  };

  // Submit Review
  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;

    addProductReview(product.id, {
      author: reviewAuthor || 'Verified Traveler',
      rating: reviewRating,
      title: reviewTitle || 'Exceptional experience in Dubai!',
      comment: reviewComment || 'Highly recommend this tour! Flawless service from start to finish.',
      travelDate: new Date().toISOString().split('T')[0],
      userRole: currentUser?.role || 'Guest'
    });

    setReviewSubmitted(true);
    notifySuccess('Your verified review has been posted.', 'Review Published');
    setTimeout(() => {
      setIsReviewModalOpen(false);
      setReviewSubmitted(false);
      setReviewTitle('');
      setReviewComment('');
    }, 1500);
  };

  // If product not found
  if (!product) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-4 font-sans">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#0047b3]">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 font-display">Experience Not Found</h2>
        <p className="text-sm text-slate-500 max-w-md">
          The excursion or yacht charter you are looking for may have been moved or updated.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="px-5 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs transition cursor-pointer"
        >
          ← Return to All Experiences
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-[#0047b3] selection:text-white">
      {/* 1. STATIC STOREFRONT HEADER (CONSISTENT THROUGHOUT FRONTEND) */}
      <StorefrontHeader
        activeNavTab="experiences"
        onNavigateTab={(tab) => {
          if (tab === 'experiences') onNavigate('experiences');
          else if (tab === 'home') onNavigate('storefront');
          else onNavigate(tab);
        }}
        onOpenLogin={() => onNavigate('login/b2b')}
        onOpenRegisterB2B={() => onNavigate('register/b2b')}
        onOpenCustomerLogin={() => onNavigate('login/user')}
        onOpenCustomerPortal={() => onNavigate('user/portal')}
        onOpenAdminPortal={() => onNavigate('admin')}
      />

      {/* 2. BREADCRUMBS & CONCIERGE BAR */}
      <StorefrontBreadcrumb
        className="bg-white"
        backLabel="All Experiences"
        onBack={() => onNavigate('experiences')}
        items={[
          { label: 'Home', onClick: () => onNavigate('storefront') },
          { label: 'Experiences', onClick: () => onNavigate('experiences') },
          { label: product.title },
        ]}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden md:inline-flex px-2.5 py-1 rounded-[6px] text-[10px] font-bold font-mono bg-blue-50 text-[#0047b3] border border-blue-200 items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>DTCM License: DET-774910-DXB</span>
            </span>
            <span className="hidden md:inline-flex px-2.5 py-1 rounded-[6px] text-[10px] font-bold font-mono bg-slate-100 text-slate-700 border border-slate-200 items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#0047b3]" />
              <span>Instant E-Ticket</span>
            </span>

            <button
              type="button"
              onClick={handleShare}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center p-2 rounded-[8px] bg-slate-50 hover:bg-blue-50/50 text-slate-700 border border-slate-200 transition cursor-pointer"
              title="Share Link"
              aria-label="Share Experience"
            >
              <Share2 className="w-3.5 h-3.5 text-[#0047b3]" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = !isSaved;
                setIsSaved(next);
                notifyInfo(next ? 'Added to your saved wishlist.' : 'Removed from wishlist.', 'Wishlist');
              }}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center p-2 rounded-[8px] bg-slate-50 hover:bg-blue-50/50 border border-slate-200 transition cursor-pointer ${
                isSaved ? 'text-rose-500 fill-rose-500' : 'text-slate-600'
              }`}
              title="Save to Wishlist"
              aria-label="Save to Wishlist"
            >
              <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('booking-card');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <Ticket className="w-3.5 h-3.5 text-white shrink-0" />
              <span className="text-white">Book Package</span>
            </button>
          </div>
        }
      />

      {/* 3. HERO SHOWCASE & INTERACTIVE IMAGE GALLERY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Title & Quick Metadata */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-[#0047b3] border border-blue-200 font-mono">
              {product.category}
            </span>
            {product.isSoldOut && (
              <span className="px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300 font-mono flex items-center gap-1">
                <span>🔴 SOLD OUT</span>
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#0047b3] text-white flex items-center gap-1 shadow-2xs">
              <Star className="w-3.5 h-3.5 fill-white" />
              <span>{product.rating || 4.9}</span>
              <span className="text-[10px] font-normal text-blue-100">({product.reviewCount || 180}+ verified reviews)</span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#0047b3]" />
              <span>{product.location}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-slate-800 font-display tracking-tight leading-tight">
            {product.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-4xl font-normal leading-relaxed">
            {product.shortDescription}
          </p>
        </div>

        {/* Gallery Matrix: Big Hero Image + Interactive Thumbnails */}
        <div className="space-y-3">
          <div
            onClick={() => setIsLightboxOpen(true)}
            className="relative h-[300px] sm:h-[460px] lg:h-[540px] rounded-2xl sm:rounded-3xl overflow-hidden bg-slate-100 border border-slate-200 shadow-sm cursor-pointer group"
          >
            {Boolean(activeImage || product.heroImage) && (
              <img
                src={activeImage || product.heroImage}
                alt={product.title}
                className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700 filter brightness-105 contrast-102 saturate-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-black/10" />

            <div className="hidden sm:flex absolute top-4 right-4 px-3.5 py-1.5 rounded-[8px] bg-slate-900/75 text-white text-xs font-semibold items-center gap-1.5 border border-white/20">
              <Search className="w-3.5 h-3.5 text-white" />
              <span>Click to view full photo</span>
            </div>

            <div className="absolute bottom-3 left-3 right-3 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs">
              <div className="flex flex-wrap items-center gap-2 text-white">
                <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-[8px] bg-slate-900/80 flex items-center gap-1.5 border border-white/10">
                  <Clock className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>Duration: {product.duration}</span>
                </span>
                <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-[8px] bg-slate-900/80 flex items-center gap-1.5 border border-white/10">
                  <MapPin className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span className="truncate max-w-[180px] sm:max-w-none">{product.meetingPoint?.name || 'Dubai Marina Promenade'}</span>
                </span>
                <span className="hidden sm:flex px-3 py-1.5 rounded-[8px] bg-slate-900/80 items-center gap-1.5 border border-white/10">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Free Cancellation up to 24h</span>
                </span>
              </div>
            </div>
          </div>

          {/* Gallery Thumbnails Carousel */}
          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2.5 pt-1">
              {galleryImages.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`relative h-20 rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                    activeImage === img
                      ? 'border-[#0047b3] ring-2 ring-blue-100 scale-102'
                      : 'border-slate-200 opacity-80 hover:opacity-100 hover:border-slate-300'
                  }`}
                >
                  {Boolean(img) && (
                    <img
                      src={img}
                      alt={`${product.title} preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. MAIN CONTENT GRID (LEFT: COMPREHENSIVE DETAILS, RIGHT: STICKY BOOKING CARD) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* ================= LEFT COLUMN (DETAILS) ================= */}
          <div className="lg:col-span-8 space-y-12">
            {/* Highlights Grid */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs">
              <h3 className="text-lg font-bold text-slate-900 font-display uppercase tracking-wide flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0047b3]" />
                <span>Experience Highlights</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                {product.highlights.map((h, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0047b3] shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-medium">{h}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Comprehensive Overview */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-slate-900 font-display tracking-tight flex items-center gap-2">
                <span>About This Experience</span>
              </h3>
              <div className="text-slate-600 text-sm sm:text-base leading-relaxed space-y-3 font-normal">
                <p>{product.fullOverview}</p>
                <p>
                  Operated directly by Celeste Holidays LLC’s DTCM-certified fleet. All voyages adhere strictly to Dubai Maritime City Authority safety regulations, life-jacket muster drills, and international hospitality standards.
                </p>
              </div>
            </div>

            {/* Package Tiers Comparison with Deck Options */}
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="text-[#0047b3] font-bold text-xs uppercase tracking-wider font-mono">
                    Select Your Deck & Tier
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 font-display mt-0.5">
                    Available Packages & Inclusions
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Choose your preferred deck seating and package tier (Standard, Silver, or Gold VIP) with transparent Adult, Kid, and Infant rates.
                  </p>
                </div>

                {/* Deck Filter Tabs (For Sunset & Dinner Cruises) */}
                {hasDecks && (
                  <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl self-start sm:self-auto text-xs font-semibold shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setSelectedDeckFilter('All')}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        selectedDeckFilter === 'All'
                          ? 'bg-[#0047b3] text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      All Decks ({product.packages.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDeckFilter('AC Main Deck')}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                        selectedDeckFilter === 'AC Main Deck'
                          ? 'bg-[#0047b3] text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-[#0047b3]'
                      }`}
                    >
                      <span>❄️ AC Main Deck</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedDeckFilter('Open Air Upper Deck')}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                        selectedDeckFilter === 'Open Air Upper Deck'
                          ? 'bg-[#0047b3] text-white font-bold shadow-xs'
                          : 'text-slate-600 hover:text-[#0047b3]'
                      }`}
                    >
                      <span>✨ Upper Deck</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {displayedPackages.map((pkg) => {
                  const isSelected = selectedPackageId === pkg.id;

                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`rounded-2xl p-5 border transition-all duration-300 flex flex-col justify-between cursor-pointer bg-white ${
                        isSelected
                          ? 'border-[#0047b3] shadow-md ring-2 ring-blue-100'
                          : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase font-mono tracking-wider inline-block ${
                              isSelected
                                ? 'bg-[#0047b3] text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}>
                              {pkg.name}
                            </span>
                            {pkg.deck && (
                              <div className="mt-1.5">
                                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                                  pkg.deck === 'AC Main Deck'
                                    ? 'bg-blue-50 text-[#0047b3] border-blue-200'
                                    : 'bg-slate-50 text-slate-700 border-slate-200'
                                }`}>
                                  {pkg.deck === 'AC Main Deck' ? '❄️ Climate-Controlled AC Deck' : '✨ Panoramic Open-Air Upper Deck'}
                                </span>
                              </div>
                            )}
                          </div>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#0047b3] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          )}
                        </div>

                        <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1">
                          <div className="flex items-baseline justify-between">
                            <span className="text-xs text-slate-500 font-medium">Adult ({agePolicy.adultAgeRange}):</span>
                            <span className="text-xl font-bold text-[#0047b3] font-mono tabular-nums">
                              AED {pkg.pricing.adult}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-slate-700 border-t border-slate-200 pt-1">
                            <span className="text-slate-500">Child ({agePolicy.childAgeRange}):</span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {agePolicy.allowChild === false ? 'Not Permitted' : `AED ${pkg.pricing.kid}`}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-slate-700">
                            <span className="text-slate-500">Infant ({agePolicy.infantAgeRange}):</span>
                            <span className="font-mono font-semibold text-slate-900 tabular-nums">
                              {agePolicy.allowInfant === false
                                ? 'Not Permitted'
                                : pkg.pricing.infant === 0
                                  ? 'Complimentary'
                                  : `AED ${pkg.pricing.infant}`}
                            </span>
                          </div>
                        </div>

                        {/* Inclusions list */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-200 text-xs">
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block font-bold">
                            Package Inclusions:
                          </span>
                          {pkg.inclusions.map((inc, idx) => (
                            <div key={idx} className="flex items-start gap-1.5 text-slate-700 text-[11px]">
                              <Check className="w-3.5 h-3.5 text-[#0047b3] shrink-0 mt-0.5" />
                              <span>{inc}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 mt-4 border-t border-slate-200">
                        <button
                          type="button"
                          className={`w-full py-2.5 rounded-xl text-xs font-bold transition ${
                            isSelected
                              ? 'bg-[#0047b3] hover:bg-[#003b99] text-white shadow-xs'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {isSelected ? '✓ Selected Package Tier' : 'Select This Tier'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step-by-Step Itinerary */}
            {product.itinerary && product.itinerary.length > 0 && (
              <div className="space-y-5">
                <div>
                  <span className="text-[#0047b3] font-bold text-xs uppercase tracking-wider font-mono">
                    Activity Schedule
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 font-display mt-0.5">
                    Step-by-Step Detailed Itinerary
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Carefully planned timings to ensure you capture the finest golden hour lighting, landmarks, and skyline views.
                  </p>
                </div>

                <div className="relative border-l-2 border-slate-200 ml-4 pl-6 space-y-6">
                  {product.itinerary.map((step, idx) => (
                    <div key={idx} className="relative group">
                      {/* Timeline Node */}
                      <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-white border-2 border-[#0047b3] flex items-center justify-center group-hover:scale-125 transition-transform shadow-2xs">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#0047b3]" />
                      </div>

                      <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-2 shadow-2xs hover:border-[#0047b3] transition">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">{step.title}</h4>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-50 text-[#0047b3] border border-blue-200">
                            {step.time}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-normal leading-relaxed">
                          {step.description}
                        </p>
                        {step.locationName && (
                          <div className="text-[11px] text-[#0047b3] flex items-center gap-1 font-mono pt-1">
                            <MapPin className="w-3 h-3" />
                            <span>{step.locationName}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inclusions & Exclusions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Inclusions */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-xs">
                <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0047b3]" />
                  <span>What's Included</span>
                </h4>
                <div className="space-y-2 text-xs text-slate-700 pt-1">
                  {activePackage?.inclusions.map((item, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#0047b3] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </div>
                  ))}
                  <div className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0047b3] shrink-0 mt-0.5" />
                    <span>Certified master captain and licensed onboard hospitality crew</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0047b3] shrink-0 mt-0.5" />
                    <span>Comprehensive marine insurance coverage and Coast Guard safety gear</span>
                  </div>
                </div>
              </div>

              {/* Exclusions */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-3 shadow-xs">
                <h4 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                  <X className="w-4 h-4 text-slate-400" />
                  <span>What's Excluded</span>
                </h4>
                <div className="space-y-2 text-xs text-slate-600 pt-1">
                  {activePackage?.exclusions && activePackage.exclusions.length > 0 ? (
                    activePackage.exclusions.map((item, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <X className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-slate-400 italic">None specified for this tier</div>
                  )}
                  <div className="flex items-start gap-2">
                    <X className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>Hotel pickup / drop-off (available as an optional booking add-on)</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <X className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>Personal discretionary gratuities for the vessel crew</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Meeting Point & Google Maps Integration */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[#0047b3] font-bold text-xs uppercase tracking-wider font-mono">
                    Departure & Meeting Location
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 font-display mt-0.5 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-[#0047b3]" />
                    <span>{product.meetingPoint?.name || 'Dubai Marina Promenade'}</span>
                  </h3>
                </div>

                <a
                  href={product.meetingPoint?.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(product.meetingPoint?.address || 'Dubai Marina')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0047b3] border border-slate-200 text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-2xs"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Address details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-mono block">Exact Pier Address:</span>
                  <span className="text-slate-800 font-semibold">{product.meetingPoint?.address || 'Dubai Marina Promenade, Dubai, UAE'}</span>
                </div>
                {product.meetingPoint?.landmark && (
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-mono block">Nearby Landmark:</span>
                    <span className="text-slate-600">{product.meetingPoint.landmark}</span>
                  </div>
                )}
              </div>

              {/* Arrival instructions */}
              {product.meetingPoint?.instructions && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-[#0047b3] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-bold text-slate-900 block">Arrival Instructions</span>
                    <p className="font-normal text-slate-600">{product.meetingPoint.instructions}</p>
                  </div>
                </div>
              )}

              {/* Embedded Visual Map Preview */}
              <div className="relative h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <iframe
                  title="Google Maps Location"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  allowFullScreen
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(product.meetingPoint?.address || 'Dubai Marina Pier 7')}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                />
              </div>
            </div>

            {/* What to Bring & Vessel Policies */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-xs">
              <h3 className="text-base font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0047b3]" />
                <span>Important Information & Vessel Policies</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                <div className="space-y-1.5">
                  <span className="font-bold text-slate-900 block">What to Bring:</span>
                  <ul className="space-y-1 text-slate-600">
                    {product.whatToBring.map((item, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#0047b3]" />
                        <span>{item}</span>
                      </li>
                    ))}
                    <li className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0047b3]" />
                      <span>Smart casual or resort chic attire (barefoot policy on yacht interiors)</span>
                    </li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <span className="font-bold text-slate-900 block">Cancellation &amp; Refund Policy:</span>
                  <p className="text-slate-600 font-normal leading-relaxed">
                    {product.cancellationPolicy} In the event of adverse weather or Coast Guard marine advisories, guests may reschedule to any alternate departure date or receive a 100% full refund immediately. Review our full{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('return-policy')}
                      className="text-[#0047b3] hover:underline font-medium cursor-pointer"
                    >
                      Return &amp; Refund Policy
                    </button>{' '}
                    or visit{' '}
                    <a
                      href="https://celestecruise.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0047b3] hover:underline font-medium"
                    >
                      https://celestecruise.com
                    </a>
                    .
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">Guest Age & Adult Requirement Policy</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    agePolicy.adultCompulsory
                      ? 'bg-blue-50 text-[#0047b3] border border-blue-200'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                  }`}>
                    {agePolicy.adultCompulsory
                      ? `Adults Compulsory (Min ${minAdults})`
                      : 'Adults Optional'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div>
                    <span className="text-[11px] text-slate-500 block">Adult</span>
                    <span className="font-semibold text-slate-900 tabular-nums">{agePolicy.adultAgeRange}</span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Child</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {agePolicy.allowChild === false ? `Not permitted (${agePolicy.childAgeRange})` : agePolicy.childAgeRange}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block">Infant</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {agePolicy.allowInfant === false ? `Not permitted (${agePolicy.infantAgeRange})` : agePolicy.infantAgeRange}
                    </span>
                  </div>
                </div>
                {agePolicy.policyNote && (
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                    {agePolicy.policyNote}
                  </p>
                )}
              </div>
            </div>

            {/* Customer Reviews Section */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <span className="text-[#0047b3] font-bold text-xs uppercase tracking-wider font-mono">
                    Guest Feedback
                  </span>
                  <h3 className="text-xl font-bold text-slate-900 font-display mt-0.5 flex items-center gap-2">
                    <Star className="w-5 h-5 text-[#0047b3] fill-[#0047b3]" />
                    <span>Verified Guest Reviews ({product.reviews?.length || 0})</span>
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition cursor-pointer self-start sm:self-auto shadow-xs"
                >
                  + Write a Review
                </button>
              </div>

              {/* Reviews List */}
              {product.reviews && product.reviews.length > 0 ? (
                <div className="space-y-4">
                  {product.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-[#0047b3] font-bold text-xs flex items-center justify-center font-mono">
                            {(rev.userName || rev.author || 'Guest').slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">{rev.userName || rev.author || 'Verified Traveler'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{rev.createdAt || rev.date || 'Recent Visit'}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-[#0047b3]">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-[#0047b3]" />
                          ))}
                        </div>
                      </div>

                      <h5 className="font-bold text-slate-900 text-xs">{rev.title}</h5>
                      <p className="text-xs text-slate-600 font-normal leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-xs text-slate-400">
                  Be the first to leave a verified review for this excursion!
                </div>
              )}
            </div>
          </div>

          {/* ================= RIGHT COLUMN (STICKY FAREHARBOUR BOOKING CARD) ================= */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <div
              id="booking-card"
              className="bg-white border border-slate-200 rounded-[12px] p-6 m3-elevation-1 space-y-5"
            >
              {/* Card Header */}
              <div className="border-b border-slate-200 pb-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold block">
                      Starting From
                    </span>
                    <div className="text-3xl font-bold text-[#0047b3] font-mono">
                      AED {activePackage?.pricing.adult || 0}
                      <span className="text-xs text-slate-500 font-normal"> / Adult</span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-[6px] text-[10px] font-bold font-mono bg-blue-50 text-[#0047b3] border border-blue-200">
                    Live Seats Available
                  </span>
                </div>
              </div>

              {/* Package Selection with Deck Toggle */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                  <span>1. Ticket Deck & Package</span>
                  <span className="text-[10px] text-[#0047b3] font-mono font-semibold">
                    {activePackage?.name}
                  </span>
                </label>

                {/* Deck Selector Tabs if Cruise has multiple decks */}
                {hasDecks && (
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-50 border border-slate-200 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setWidgetDeckFilter('AC Main Deck');
                        const firstAc = product.packages.find((p) => p.deck === 'AC Main Deck');
                        if (firstAc) setSelectedPackageId(firstAc.id);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-center text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                        widgetDeckFilter === 'AC Main Deck'
                          ? 'bg-[#0047b3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>❄️ AC Main Deck</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWidgetDeckFilter('Open Air Upper Deck');
                        const firstUpper = product.packages.find((p) => p.deck === 'Open Air Upper Deck');
                        if (firstUpper) setSelectedPackageId(firstUpper.id);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-center text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                        widgetDeckFilter === 'Open Air Upper Deck'
                          ? 'bg-[#0047b3] text-white shadow-xs font-bold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <span>✨ Upper Deck</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 min-[400px]:grid-cols-3 gap-1.5">
                  {widgetPackages.map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`min-h-[44px] py-2 px-2 rounded-xl text-center text-xs font-bold transition cursor-pointer border ${
                        selectedPackageId === pkg.id
                          ? 'bg-[#0047b3] text-white border-[#0047b3] shadow-xs font-bold'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="truncate">{pkg.name.replace(/\s*\(.*\)/, '')}</div>
                      <div className="text-[10px] font-mono opacity-90 mt-0.5">{pkg.pricing.adult} AED</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Departure Date Selector (FareHarbour Calendar Popup) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>2. Select Departure Date</span>
                </label>
                {/* Custom FareHarbour calendar popover with month & year dropdowns */}
                <FareHarbourCalendarPicker
                  selectedDate={bookingDate}
                  onSelectDate={setBookingDate}
                  className="w-full"
                />
              </div>

              {/* Departure Slot Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>3. Departure Time Slot</span>
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 outline-none cursor-pointer hover:border-slate-300 focus:border-[#0047b3] transition"
                >
                  <option value="10:00 – 12:00 (Morning Calm Cruise)">10:00 – 12:00 (Morning Calm Cruise / 14 spots left)</option>
                  <option value="14:30 – 16:30 (Afternoon Breeze)">14:30 – 16:30 (Afternoon Breeze / 9 spots left)</option>
                  <option value="17:00 – 19:00 (Sunset Golden Hour)">17:00 – 19:00 (Sunset Golden Hour / Prime Departure)</option>
                  <option value="20:00 – 22:30 (Night Starlight Dinner)">20:00 – 22:30 (Night Starlight Dinner / 18 spots left)</option>
                </select>
              </div>

              {/* Passenger Quantity Counters */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#0047b3]" />
                    <span>4. Passenger Quantities</span>
                  </label>
                  <span className="text-[10px] font-mono font-semibold text-[#0047b3]">
                    {agePolicy.adultCompulsory ? `Min ${minAdults} Adult${minAdults > 1 ? 's' : ''} Required` : 'Adults Optional'}
                  </span>
                </div>

                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2.5">
                  {/* Adults */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block">
                        Adults ({agePolicy.adultAgeRange})
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                        AED {adultPrice} each{agePolicy.adultCompulsory ? ` · Min ${minAdults}` : ' · Optional'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={adults <= (kids + infants > 0 ? minAdults : Math.max(1, minAdults))}
                        onClick={() => {
                          setBookingError(null);
                          const floor = kids + infants > 0 ? minAdults : Math.max(1, minAdults);
                          setAdults(Math.max(floor, adults - 1));
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-slate-900 font-mono tabular-nums">{adults}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingError(null);
                          setAdults(adults + 1);
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Kids */}
                  <div className={`flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200 ${agePolicy.allowChild === false ? 'opacity-60' : ''}`}>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block">
                        Children ({agePolicy.childAgeRange})
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                        {agePolicy.allowChild === false ? 'Not permitted for this category' : `AED ${kidPrice} each`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={agePolicy.allowChild === false || kids <= (adults + infants === 0 ? 1 : 0)}
                        onClick={() => {
                          setBookingError(null);
                          const floor = adults + infants === 0 ? 1 : 0;
                          setKids(Math.max(floor, kids - 1));
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-slate-900 font-mono tabular-nums">{kids}</span>
                      <button
                        type="button"
                        disabled={agePolicy.allowChild === false}
                        onClick={() => {
                          setBookingError(null);
                          setKids(kids + 1);
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Infants */}
                  <div className={`flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200 ${agePolicy.allowInfant === false ? 'opacity-60' : ''}`}>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block">
                        Infants ({agePolicy.infantAgeRange})
                      </span>
                      <span className="text-[10px] text-[#0047b3] font-mono font-semibold tabular-nums">
                        {agePolicy.allowInfant === false
                          ? 'Not permitted for this category'
                          : infantPrice === 0
                            ? 'Complimentary'
                            : `AED ${infantPrice} each`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={agePolicy.allowInfant === false || infants <= (adults + kids === 0 ? 1 : 0)}
                        onClick={() => {
                          setBookingError(null);
                          const floor = adults + kids === 0 ? 1 : 0;
                          setInfants(Math.max(floor, infants - 1));
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-slate-900 font-mono tabular-nums">{infants}</span>
                      <button
                        type="button"
                        disabled={agePolicy.allowInfant === false}
                        onClick={() => {
                          setBookingError(null);
                          setInfants(infants + 1);
                        }}
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer flex items-center justify-center shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {agePolicy.policyNote && (
                    <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#0047b3] shrink-0 mt-0.5" />
                      <span>{agePolicy.policyNote}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Transfer Add-On */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>5. Hotel Transfer Option</span>
                </label>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setTransferType('self')}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                      transferType === 'self'
                        ? 'bg-blue-50 border-[#0047b3] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>Direct Marina Arrival (Self Pier Walk)</span>
                    <span className="font-mono text-[#0047b3] font-bold">AED 0</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferType('shared')}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                      transferType === 'shared'
                        ? 'bg-blue-50 border-[#0047b3] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>Shared Coach Hotel Transfer</span>
                    <span className="font-mono text-[#0047b3] font-bold">+AED 50 / Pax</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTransferType('vip_private')}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                      transferType === 'vip_private'
                        ? 'bg-blue-50 border-[#0047b3] text-slate-900'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    <span>VIP Luxury Chauffeur (Lexus / Mercedes)</span>
                    <span className="font-mono text-[#0047b3] font-bold">+AED 180 Total</span>
                  </button>
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs">
                {adults > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{adults}x Adult ({agePolicy.adultAgeRange}):</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">AED {adultSubtotal}</span>
                  </div>
                )}
                {kids > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{kids}x Child ({agePolicy.childAgeRange}):</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">AED {kidSubtotal}</span>
                  </div>
                )}
                {infants > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>{infants}x Infant ({agePolicy.infantAgeRange}):</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {infantSubtotal === 0 ? 'Complimentary' : `AED ${infantSubtotal}`}
                    </span>
                  </div>
                )}
                {transferSurcharge > 0 && (
                  <div className="flex justify-between text-[#0047b3]">
                    <span>Hotel Transfer Service:</span>
                    <span className="font-mono font-bold">AED {transferSurcharge}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400 text-[11px]">
                  <span>5% UAE VAT:</span>
                  <span className="font-mono">Included in Total</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-xs">
                    Total Amount Due:
                  </span>
                  <div className="text-2xl font-bold text-[#0047b3] font-mono">
                    AED {totalAmountAED}
                  </div>
                </div>

                {/* Seasonal Pricing Rule Badge */}
                {effectivePricing?.isModified && effectivePricing.appliedRule && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs flex items-center gap-2">
                    <span className="text-base">☀️</span>
                    <div>
                      <span className="font-bold text-slate-800 block">
                        {effectivePricing.appliedRule.labelBadge || effectivePricing.appliedRule.name}
                      </span>
                      <span className="text-[10px] text-slate-600">
                        Seasonal rate calculated for {bookingDate}
                      </span>
                    </div>
                  </div>
                )}

                {/* Parent Holiday Package Combo Upsell */}
                {parentHolidayPackage && (
                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-purple-900">
                      <Sparkles className="w-3.5 h-3.5 text-purple-700" />
                      <span>Also Available as Part of a Holiday Package!</span>
                    </div>
                    <p className="text-[11px] text-purple-800">
                      Bundle with other attractions in <strong>"{parentHolidayPackage.title}"</strong> for only AED {parentHolidayPackage.comboPriceAED} (Save AED {parentHolidayPackage.savingsAED})!
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('experiences')}
                      className="text-[11px] font-bold text-[#0047b3] hover:underline flex items-center gap-1 pt-0.5 cursor-pointer"
                    >
                      <span>Explore Holiday Combo Deals</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {/* Sold Out / Unavailable Notice */}
                {isSoldOutOrUnavailable && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-rose-800 block">Currently Sold Out / Unavailable</span>
                      <p className="text-[11px] text-rose-700 mt-0.5">{unavailabilityReason}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Instant Book CTA */}
              <button
                type="button"
                disabled={isSoldOutOrUnavailable}
                onClick={() => setIsCheckoutModalOpen(true)}
                className={`w-full py-4 rounded-full font-bold text-sm tracking-wide shadow-sm transition-all flex items-center justify-center gap-2 ${
                  isSoldOutOrUnavailable
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                    : 'bg-[#0047b3] hover:bg-[#003b99] text-white cursor-pointer hover:shadow-md active:scale-[0.98]'
                }`}
              >
                <Ticket className="w-4 h-4" />
                <span>{isSoldOutOrUnavailable ? 'Sold Out / Booking Unavailable' : 'Instant Book & Receive E-Ticket'}</span>
              </button>

              {/* Trust Badges */}
              <div className="pt-2 space-y-2 text-[11px] text-slate-500 border-t border-slate-200">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-[#0047b3] shrink-0" />
                  <span>256-Bit SSL Encrypted & PCI DSS Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0047b3] shrink-0" />
                  <span>Instant FareHarbour Barcode & QR Boarding Pass</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0047b3] shrink-0" />
                  <span>Free Cancellation up to 24 hours in advance</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 5. RELATED EXPERIENCES (YOU MAY ALSO LIKE) */}
        {relatedTours.length > 0 && (
          <div className="mt-20 pt-12 border-t border-slate-200 space-y-6">
            <div>
              <span className="text-[#0047b3] font-bold text-xs uppercase tracking-wider font-mono">
                Explore More
              </span>
              <h3 className="text-2xl font-bold text-slate-900 font-display mt-0.5">
                Similar Experiences You May Enjoy
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedTours.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onNavigate(`product/${item.id}`)}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:border-[#0047b3] transition-all duration-300 flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    <div className="relative h-48 overflow-hidden bg-slate-100">
                      {Boolean(item.heroImage) && (
                        <img
                          src={item.heroImage}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-white/90 text-[#0047b3] border border-blue-200">
                        {item.category}
                      </span>
                    </div>

                    <div className="p-5 space-y-2">
                      <h4 className="font-bold text-slate-900 group-hover:text-[#0047b3] transition-colors line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {item.shortDescription}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 pt-0 border-t border-slate-100 mt-auto flex items-center justify-between pt-3">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase">From</span>
                      <span className="text-lg font-bold text-[#0047b3] font-mono">
                        AED {item.packages[0]?.pricing.adult || 0}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#0047b3] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* ================= MODAL 1: CHECKOUT & TICKET ISSUANCE ================= */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-xl overflow-hidden m3-elevation-3 p-4 sm:p-7 space-y-4 sm:space-y-5 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-[#0047b3] uppercase font-bold tracking-wider block">
                  FareHarbour Checkout Engine
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {isBookingSuccess ? 'Booking Confirmed & Ticket Issued' : 'Complete Your Reservation'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCheckoutModalOpen(false);
                  setIsBookingSuccess(false);
                }}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 cursor-pointer shrink-0"
                aria-label="Close checkout dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isBookingSuccess && confirmedReservation ? (
              /* CONFIRMED E-TICKET PASS VIEW */
              <div className="overflow-y-auto space-y-4">
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center space-y-1">
                  <CheckCircle2 className="w-10 h-10 text-[#0047b3] mx-auto" />
                  <h4 className="text-base font-bold text-slate-900">Thank You, {guestName}!</h4>
                  <p className="text-xs text-slate-600">
                    Your reservation has been confirmed with Celeste Holidays. Your digital boarding pass is ready below.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Booking Reference</span>
                      <span className="text-base sm:text-lg font-black text-[#0047b3] font-mono break-all">{confirmedReservation.id}</span>
                    </div>
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-slate-500 block uppercase font-mono">Departure</span>
                      <span className="text-xs font-bold text-slate-900 font-mono">{confirmedReservation.date}</span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-700">
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Excursion:</span>
                      <span className="font-bold text-slate-900 sm:text-right break-words min-w-0">{product.title}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Tier:</span>
                      <span className="text-[#0047b3] font-semibold">{activePackage?.name}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Slot:</span>
                      <span className="font-mono text-slate-800">{timeSlot}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Party:</span>
                      <span className="font-bold text-slate-900">
                        {[
                          adults > 0 ? `${adults} Adults` : null,
                          kids > 0 ? `${kids} Children` : null,
                          infants > 0 ? `${infants} Infants` : null
                        ].filter(Boolean).join(', ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Meeting Point:</span>
                      <span className="text-slate-800 font-medium">{product.meetingPoint?.name || 'Dubai Marina Berth'}</span>
                    </div>
                    {confirmedReservation.customer.hotelPickup && (
                      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                        <span className="text-slate-500 shrink-0">Pickup Location:</span>
                        <span className="text-[#0047b3] font-semibold break-words">{confirmedReservation.customer.hotelPickup}</span>
                      </div>
                    )}
                    {confirmedReservation.customer.hotelDropoff && (
                      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                        <span className="text-slate-500 shrink-0">Drop-Off Location:</span>
                        <span className="text-slate-800 font-semibold break-words">{confirmedReservation.customer.hotelDropoff}</span>
                      </div>
                    )}
                    {confirmedReservation.customer.roomNumber && (
                      <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                        <span className="text-slate-500 shrink-0">Room / Suite #:</span>
                        <span className="text-slate-800 font-mono">{confirmedReservation.customer.roomNumber}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5">
                      <span className="text-slate-500 shrink-0">Paid Total:</span>
                      <span className="font-bold text-[#0047b3] font-mono">AED {totalAmountAED}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-500 uppercase font-mono block">Barcode Scan Pass</span>
                      <span className="text-[11px] font-mono text-slate-700 break-all">{confirmedReservation.barcode}</span>
                    </div>
                    <QrCode className="w-12 h-12 text-[#0047b3] shrink-0" />
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#0047b3]" />
                    <span>Print E-Ticket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCheckoutModalOpen(false);
                      setIsBookingSuccess(false);
                      onNavigate('user/portal');
                    }}
                    className="min-h-[42px] px-5 py-2 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-md transition cursor-pointer"
                  >
                    View in Customer Portal
                  </button>
                </div>
              </div>
            ) : (
              /* GUEST CHECKOUT FORM */
              <form onSubmit={handleConfirmBooking} className="overflow-y-auto space-y-4">
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="text-slate-500 block text-[10px]">SELECTED EXPERIENCE</span>
                    <span className="font-bold text-slate-900 truncate block">{product.title}</span>
                    <span className="text-[#0047b3] font-mono">{activePackage?.name} · {bookingDate}</span>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <span className="text-slate-500 block text-[10px]">TOTAL DUE</span>
                    <span className="text-base font-black text-[#0047b3] font-mono">AED {totalAmountAED}</span>
                  </div>
                </div>

                {bookingError && (
                  <MuiAlert severity="error" dense onClose={() => setBookingError(null)}>
                    {bookingError}
                  </MuiAlert>
                )}

                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Lead Passenger Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alexander Wright"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3] focus:ring-1 focus:ring-[#0047b3]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">Email (for E-Ticket) *</label>
                      <input
                        type="email"
                        required
                        placeholder="guest@example.com"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3] focus:ring-1 focus:ring-[#0047b3]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">WhatsApp / Phone *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+971 50 123 4567"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-[#0047b3] focus:ring-1 focus:ring-[#0047b3]"
                      />
                    </div>
                  </div>

                  {transferType !== 'self' && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                          <Car className="w-3.5 h-3.5 text-[#0047b3]" />
                          <span>{transferType === 'shared' ? 'Shared Coach Transfer Logistics' : 'Private VIP Chauffeur Logistics'}</span>
                        </span>
                        <span className="text-[10px] text-slate-500 font-mono">Dubai Coverage</span>
                      </div>

                      {/* Pickup Location */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                          <span>Pickup Location / Hotel Name *</span>
                          <span className="text-[10px] text-slate-500 font-normal">Lobby or Concierge</span>
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Atlantis The Palm, Main Lobby Concierge"
                          value={hotelPickup}
                          onChange={(e) => setHotelPickup(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                        />
                      </div>

                      {/* Dropoff Location */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">
                            Drop-Off Location *
                          </label>
                          <button
                            type="button"
                            onClick={() => setHotelDropoff(hotelPickup || 'Same as Pickup Hotel')}
                            className="text-[10px] text-[#0047b3] hover:underline font-mono font-semibold cursor-pointer"
                          >
                            Same as Pickup
                          </button>
                        </div>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Atlantis The Palm or Dubai Mall (if different)"
                          value={hotelDropoff}
                          onChange={(e) => setHotelDropoff(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                        />
                      </div>

                      {/* Room Number Optional */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-700">
                          Room / Suite Number <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Suite 1204"
                          value={roomNumber}
                          onChange={(e) => setRoomNumber(e.target.value)}
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Special Requests / Dietary Notes</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Vegetarian buffet request, birthday celebration..."
                      value={specialRequests}
                      onChange={(e) => setSpecialRequests(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-sm tracking-wide shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Authorize & Confirm Booking (AED {totalAmountAED})</span>
                  </button>
                  <p className="text-[10px] text-center text-slate-500 mt-2 font-light">
                    By confirming, you agree to Celeste Holidays LLC{' '}
                    <a
                      href="#/terms-and-conditions"
                      className="text-[#0047b3] hover:underline font-medium"
                    >
                      Terms &amp; Conditions
                    </a>
                    ,{' '}
                    <a
                      href="#/privacy-policy"
                      className="text-[#0047b3] hover:underline font-medium"
                    >
                      Privacy Policy
                    </a>
                    , and{' '}
                    <a
                      href="#/return-policy"
                      className="text-[#0047b3] hover:underline font-medium"
                    >
                      Return Policy
                    </a>{' '}
                    (<a
                      href="https://celestecruise.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0047b3] hover:underline font-medium"
                    >
                      celestecruise.com
                    </a>
                    ).
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 2: WRITE A VERIFIED REVIEW ================= */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden m3-elevation-3 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-[#0047b3] uppercase font-bold tracking-wider block">
                  Guest Verification
                </span>
                <h3 className="text-lg font-bold text-slate-900">Review This Experience</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsReviewModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reviewSubmitted ? (
              <div className="text-center py-8 space-y-2">
                <CheckCircle2 className="w-12 h-12 text-[#0047b3] mx-auto" />
                <h4 className="font-bold text-slate-900 text-base">Review Submitted!</h4>
                <p className="text-xs text-slate-600">
                  Thank you for your valuable feedback. It helps other travelers make the best choice.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Your Overall Rating</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-1 cursor-pointer transition hover:scale-110"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            star <= reviewRating
                              ? 'text-[#0047b3] fill-[#0047b3]'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-mono text-[#0047b3] font-bold ml-2">
                      {reviewRating} of 5 Stars
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Your Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. David Miller"
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Review Headline *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Unforgettable sunset sail, 10/10 service!"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Detailed Feedback *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Share your feedback about the boat, crew, food, and views..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide shadow transition cursor-pointer"
                  >
                    Post Verified Review
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 3: FULLSCREEN PHOTO LIGHTBOX ================= */}
      {isLightboxOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/85 animate-fadeIn">
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-6 right-6 p-2 rounded-[8px] bg-white text-slate-700 hover:bg-slate-100 cursor-pointer m3-elevation-2"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="max-w-5xl max-h-[85vh] overflow-hidden rounded-[12px] bg-white p-2 m3-elevation-3">
            {Boolean(activeImage || product.heroImage) && (
              <img
                src={activeImage || product.heroImage}
                alt={product.title}
                className="w-full h-full object-contain max-h-[80vh] rounded-[8px]"
              />
            )}
          </div>
        </div>
      )}

      {/* 6. LUXURY FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-10 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center md:text-left">
            <div className="font-bold text-slate-900 text-sm">
              {whiteLabel.portalName || 'Celeste Holidays LLC'}
            </div>
            <p className="text-[11px] text-slate-500">
              Department of Economy and Tourism (DET) License: <span className="text-[#0047b3] font-mono">DET-774910-DXB</span> · UAE FTA TRN: 100492817200003
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-4 text-xs">
            <a
              href="https://celestecruise.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#00388f] transition text-[#0047b3] font-semibold inline-flex items-center gap-1"
            >
              <span>celestecruise.com</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </a>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('privacy-policy')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              Privacy Policy
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('terms-and-conditions')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              Terms &amp; Conditions
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('return-policy')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              Return Policy
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              Storefront
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('login/b2b')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              B2B Partner Portal
            </button>
            <span className="text-slate-300">·</span>
            <button
              type="button"
              onClick={() => onNavigate('login/admin')}
              className="hover:text-[#0047b3] transition cursor-pointer text-slate-600 font-medium"
            >
              Operations Console
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Booking Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 p-3 px-4 flex items-center justify-between shadow-lg">
        <div>
          <span className="text-[10px] text-slate-500 uppercase font-mono block">From (Adult)</span>
          <div className="text-xl font-bold text-[#0047b3] font-mono">
            AED {activePackage?.pricing.adult || 0}
            <span className="text-[10px] text-slate-500 font-normal ml-1">/ person</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('booking-card');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="px-5 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5 active:scale-95 transition"
        >
          <Ticket className="w-4 h-4" />
          <span>Book Tickets</span>
        </button>
      </div>
    </div>
  );
};
