import React, { useState, useMemo, useEffect } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { TravelProduct, PackageTier, HolidayHomeRoom, HolidayPackageCombo } from '../../types';
import {
  Compass,
  Calendar,
  Users,
  Clock,
  ShieldCheck,
  Package,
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
  ChevronLeft,
  Info,
  Tag,
  Ticket,
  Menu,
  Briefcase,
  Building2,
  ArrowUpRight,
  Layers,
  Gift,
  UtensilsCrossed,
  Navigation
} from 'lucide-react';
import yachtMarinaImg from '../../assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
import downtownSkylineImg from '../../assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';
import sunsetCatamaranImg from '../../assets/images/tour_sunset_catamaran_1793364670852.jpg';
import dubaiDinnerHeroImg from '../../assets/images/dubai_dinner_cruise_hero_1795530688384.jpg';
import dubaiMegayachtHeroImg from '../../assets/images/dubai_megayacht_charter_hero_1795530688536.jpg';
import { FareHarbourCalendarPicker } from '../common/FareHarbourCalendarPicker';
import { StorefrontBreadcrumb } from '../common/StorefrontBreadcrumb';
import { AboutUsView } from './storefront/AboutUsView';
import { WhyUsView } from './storefront/WhyUsView';
import { ContactView } from './storefront/ContactView';
import { FaqsView } from './storefront/FaqsView';
import { LegalPolicyView, LegalPolicyType } from './storefront/LegalPolicyView';
import { EventsView } from './EventsView';
import { StorefrontHeader } from '../common/StorefrontHeader';
import { usePageSeo } from '../../utils/usePageSeo';
import { CustomCmsPageView } from './storefront/CustomCmsPageView';
import { resolveGuestAgePolicy } from '../../utils/agePolicy';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';

interface B2CStorefrontViewProps {
  initialRoute?: string;
  onOpenAdminPortal?: () => void;
  onOpenLogin?: () => void;
  onOpenRegisterB2B?: () => void;
  onOpenCustomerLogin?: () => void;
  onOpenCustomerPortal?: () => void;
  onNavigate?: (path: string) => void;
}

export const B2CStorefrontView: React.FC<B2CStorefrontViewProps> = ({
  initialRoute,
  onOpenAdminPortal,
  onOpenLogin,
  onOpenRegisterB2B,
  onOpenCustomerLogin,
  onOpenCustomerPortal,
  onNavigate
}) => {
  const {
    products,
    holidayHomes,
    createReservation,
    paymentGateways,
    whiteLabel,
    setActiveModule,
    categories: dynamicCategories,
    experienceCategories,
    holidayPackages,
    seasonalPriceRules,
    eventCategories,
    eventPackages,
    calculateEffectivePrice,
    theme,
    toggleTheme,
    pageSeoSettings,
    headerNavigation,
    announcementBanner,
    heroSlides: cmsHeroSlides,
    cmsPages,
    cmsContact
  } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();

  // Combo Package Booking Modal State
  const [selectedComboForBooking, setSelectedComboForBooking] = useState<HolidayPackageCombo | null>(null);
  const [comboBookingDate, setComboBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [comboAdults, setComboAdults] = useState(2);
  const [comboKids, setComboKids] = useState(0);
  const [comboGuestName, setComboGuestName] = useState('');
  const [comboGuestEmail, setComboGuestEmail] = useState('');
  const [comboGuestPhone, setComboGuestPhone] = useState('');
  const [comboConfirmedReservation, setComboConfirmedReservation] = useState<any | null>(null);
  const [comboFormError, setComboFormError] = useState<string | null>(null);

  // Mobile menu drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signInDropdownOpen, setSignInDropdownOpen] = useState(false);
  const [experiencesDropdownOpen, setExperiencesDropdownOpen] = useState(false);

  // Active Multi-Page Storefront Tab (supports core pages and dynamic /page/:slug CMS pages)
  const [activeNavTab, setActiveNavTab] = useState<string>(() => {
    if (initialRoute) {
      if (initialRoute === 'storefront' || initialRoute === '') return 'home';
      return initialRoute;
    }
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace(/^#\/?/, '');
      if (hash) {
        return hash === 'storefront' ? 'home' : hash;
      }
    }
    return 'home';
  });

  useEffect(() => {
    if (initialRoute) {
      if (initialRoute === '' || initialRoute === 'storefront') {
        setActiveNavTab('home');
      } else {
        setActiveNavTab(initialRoute);
      }
    }
  }, [initialRoute]);

  // Compute current page on-page SEO settings dynamically from CMS configuration
  const currentSeo = useMemo(() => {
    if (activeNavTab.startsWith('page/')) {
      const slug = activeNavTab.replace(/^page\//, '');
      const found = cmsPages?.find((p) => p.slug === slug);
      if (found?.seo) return found.seo;
    }
    const directFound = cmsPages?.find((p) => p.slug === activeNavTab);
    if (directFound?.seo) return directFound.seo;

    return (
      pageSeoSettings?.[activeNavTab] ||
      pageSeoSettings?.['home'] || {
        pageId: 'home',
        title: `${whiteLabel.portalName || 'Celeste Holidays'} | Dubai Marina Luxury Dinner Cruises & Yacht Charters`,
        metaDescription:
          'Book direct with Celeste Cruises Dubai. Luxury twin-hull catamaran dinner cruises, sunset yacht charters, DTCM beachfront holiday suites in Dubai Marina.',
        canonicalUrl: 'https://celesteholidays.ae/',
        robots: 'index, follow',
        ogTitle: `${whiteLabel.portalName || 'Celeste Holidays'} | Dubai Marina Luxury Dinner Cruises`,
        ogDescription: '5-star Copthorne dining, live Tanura show, starlight cruising past Ain Dubai.',
        twitterCard: 'summary_large_image',
        breadcrumbs: [{ label: 'Home', url: '/' }]
      }
    );
  }, [activeNavTab, cmsPages, pageSeoSettings, whiteLabel.portalName]);

  // Dynamically inject title, meta description, OpenGraph, Twitter card, Canonical, and Schema.org JSON-LD
  usePageSeo(currentSeo);

  const navigateTab = (tab: string) => {
    const cleanTab = tab === 'storefront' ? 'home' : tab;
    setActiveNavTab(cleanTab);
    setMobileMenuOpen(false);
    setExperiencesDropdownOpen(false);
    if (onNavigate) {
      onNavigate(cleanTab === 'home' ? 'storefront' : cleanTab);
    } else {
      window.location.hash = `#/${cleanTab === 'home' ? 'storefront' : cleanTab}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Hero Slider state
  const [heroActiveSlide, setHeroActiveSlide] = useState(0);
  const [isHoveringSlider, setIsHoveringSlider] = useState(false);

  // Full-width booking bar states docked at bottom of hero slider
  const [bookingFormExperience, setBookingFormExperience] = useState('Dinner Cruise');
  const [bookingFormDate, setBookingFormDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [bookingFormTime, setBookingFormTime] = useState('20:00 – 22:00 (Dinner Starlight)');
  const [bookingFormGuests, setBookingFormGuests] = useState('2');

  const heroSlides = useMemo(() => {
    if (cmsHeroSlides && cmsHeroSlides.length > 0) {
      return cmsHeroSlides.map((s) => ({
        id: s.id,
        badge: (s.badge || '').replace(/^[✨🌅👑]\s*/, ''),
        title: s.title,
        subtitle: s.subtitle,
        description: s.description,
        image: s.image || dubaiDinnerHeroImg,
        highlights: s.highlights || [],
        category: s.category || 'Dinner Cruise',
        ctaText: s.ctaText || 'Book Now'
      }));
    }
    return [
      {
        id: 'dinner-cruise',
        badge: '5-Star Copthorne Dining · Live Tanura Folk Dance · Starlight Skyline',
        title: 'Dubai Marina Luxury Dinner Cruise',
        subtitle: 'Glide Past Ain Dubai & JBR on Our Signature Twin-Hull Catamaran',
        description: 'Step aboard Celeste Cruise for an enchanting maritime evening under the illuminated Dubai Marina skyline. Indulge in an international 5-star buffet prepared by the Copthorne Hotel, live Tanura dance, acoustic rhythms, and unlimited chilled refreshments from our panoramic salon or breezy open sky deck.',
        image: dubaiDinnerHeroImg,
        highlights: [
          { title: 'Dinner Buffet', detail: 'Copthorne Hotel 5-Star Cuisine' },
          { title: '2 Hours Cruise', detail: 'Dubai Marina, JBR & Ain Dubai' },
          { title: 'Live Entertainment', detail: 'Tanura Dance & Darbuka Shows' },
          { title: 'Dining Choices', detail: '100% Halal Veg & Non-Veg Menus' },
          { title: 'Unlimited Drinks', detail: 'Chilled Juices & Soft Refreshments' },
          { title: 'Instant Confirmation', detail: 'Digital Boarding Pass via QR' }
        ],
        category: 'Dinner Cruise',
        ctaText: 'Reserve Dinner Cruise'
      },
      {
        id: 'sunset-cruise',
        badge: 'Golden Hour Panoramas · Chilled Artisan Mocktails · Ain Dubai',
        title: 'Sunset Twilight Catamaran Voyage',
        subtitle: 'Spectacular Golden Hour Reflections Over Ain Dubai & Bluewaters',
        description: 'Sail into the magical Arabian Gulf twilight. Unwind on our expansive open-air sky deck while soaking in panoramic golden-hour views of Bluewaters Island, JBR, and Dubai Marina. Savor handcrafted mocktails, artisan savory canapés, and relaxing ambient lounge melodies.',
        image: sunsetCatamaranImg,
        highlights: [
          { title: 'Golden Hour Views', detail: 'Unobstructed Ain Dubai Panoramas' },
          { title: 'Chilled Drinks', detail: 'Unlimited Mocktails & Welcome Juices' },
          { title: 'Sky Lounge Deck', detail: '360° Open Air Observation Deck' },
          { title: 'Gourmet Mezze', detail: 'Tropical Canapés & Fruit Platters' },
          { title: 'Prime Photo Stops', detail: 'Scenic Angles for Golden Hour Photos' },
          { title: 'Twin-Hull Stability', detail: 'Ultra Smooth & Wave-Steady Cruising' }
        ],
        category: 'Sunset Cruise',
        ctaText: 'Book Sunset Cruise'
      },
      {
        id: 'private-charter',
        badge: 'Dedicated Licensed Captain · Live BBQ Grill · High-Fidelity Audio',
        title: 'Private Yacht & Catamaran Charters',
        subtitle: 'VIP Bespoke Cruising from Dubai Harbour Marina Berth Slip 14',
        description: 'Charter your exclusive private vessel for milestone birthdays, romantic sunset proposals, or high-level corporate hosting. Navigate customized routes through the Dubai Marina canyon, Palm Jumeirah lagoons, and anchor facing the 7-star Burj Al Arab with dedicated crew and live BBQ catering.',
        image: dubaiMegayachtHeroImg,
        highlights: [
          { title: 'Private Captain', detail: 'Licensed Captain & Hospitality Crew' },
          { title: 'Custom Route', detail: 'Marina, Palm Jumeirah & Burj Al Arab' },
          { title: 'Sunbed Lounge', detail: 'Flybridge Sunpads & Forward Trampoline' },
          { title: 'Surround Sound', detail: 'High-Fidelity Bluetooth Sound System' },
          { title: 'Bespoke Catering', detail: 'Live Grills & VIP Seafood Platters' },
          { title: 'Flexible Timing', detail: 'Hourly & Full-Day Charter Options' }
        ],
        category: 'Yacht Tours',
        ctaText: 'Charter Private Yacht'
      },
      {
        id: 'holiday-suites',
        badge: 'Private Infinity Plunge Pool · DTCM Certified · 24/7 VIP Concierge',
        title: 'Signature Waterfront Luxury Suites',
        subtitle: 'Penthouses & Beachfront Residences on Palm Jumeirah',
        description: 'Immerse yourself in Dubai’s most prestigious waterfront enclaves. Handpicked collection of DTCM-certified luxury sky penthouses and beachfront villas featuring private infinity plunge pools, designer kitchens, 24/7 VIP concierge services, and steps to Dubai Harbour marina berths.',
        image: downtownSkylineImg,
        highlights: [
          { title: 'Sea Panoramas', detail: 'Full Arabian Gulf & Skyline Vistas' },
          { title: 'DTCM Licensed', detail: '100% Certified Dubai Holiday Homes' },
          { title: '24/7 Concierge', detail: 'Airport Chauffeur & Daily Housekeeping' },
          { title: 'Private Pools', detail: 'Infinity Plunge Pools & Wide Balconies' },
          { title: 'Miele Kitchens', detail: 'Fully Appointed Designer Living Spaces' },
          { title: 'Prime Berth Access', detail: 'Walking Distance to Dubai Harbour Slip 14' }
        ],
        category: 'Holiday Homes',
        ctaText: 'Explore Holiday Suites'
      }
    ];
  }, [cmsHeroSlides]);

  // Auto-advance slider
  useEffect(() => {
    if (isHoveringSlider || activeNavTab !== 'home') return;
    const timer = setInterval(() => {
      setHeroActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isHoveringSlider, activeNavTab, heroSlides.length]);

  const handleFullWidthBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingFormExperience === 'Holiday Homes') {
      navigateTab('experiences');
      setSelectedCategory('Holiday Homes');
      setTimeout(() => {
        document.getElementById('experiences-grid')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    const matching = products.find(
      (p) => p.active && (p.category === bookingFormExperience || p.category.toLowerCase().includes(bookingFormExperience.toLowerCase()))
    ) || products[0];

    if (matching) {
      if (onNavigate) {
        onNavigate(`product/${matching.id}`);
      } else {
        openBooking(matching);
      }
    }
  };

  // Navigation & Category states
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<TravelProduct | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Search Bar Widget state on Hero
  const [heroSearchCategory, setHeroSearchCategory] = useState('All');
  const [heroSearchDate, setHeroSearchDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [heroSearchGuests, setHeroSearchGuests] = useState('2');

  // Booking Flow states
  const [selectedPackage, setSelectedPackage] = useState<PackageTier | null>(null);
  const [bookingDate, setBookingDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split('T')[0];
  });
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [infants, setInfants] = useState(0);
  const [transferType, setTransferType] = useState('sharing');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [hotelPickup, setHotelPickup] = useState('');
  const [hotelDropoff, setHotelDropoff] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentStep, setPaymentStep] = useState<'details' | 'checkout' | 'success'>('details');
  const [completedBooking, setCompletedBooking] = useState<any>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const selectedAgePolicy = useMemo(
    () => resolveGuestAgePolicy(selectedProduct, experienceCategories),
    [selectedProduct, experienceCategories]
  );
  const selectedMinAdults = selectedAgePolicy.adultCompulsory
    ? Math.max(1, selectedAgePolicy.minAdults || 1)
    : 0;

  useEffect(() => {
    if (!selectedProduct) return;
    setBookingError(null);
    const nextKids = selectedAgePolicy.allowChild === false ? 0 : kids;
    const nextInfants = selectedAgePolicy.allowInfant === false ? 0 : infants;
    let nextAdults = Math.max(selectedMinAdults, adults);

    if (nextAdults + nextKids + nextInfants === 0) {
      if (selectedMinAdults > 0) {
        nextAdults = selectedMinAdults;
      } else if (selectedAgePolicy.allowChild !== false) {
        setKids(1);
      } else {
        nextAdults = 1;
      }
    }

    if (nextKids !== kids) setKids(nextKids);
    if (nextInfants !== infants) setInfants(nextInfants);
    if (nextAdults !== adults) setAdults(nextAdults);
  }, [selectedProduct?.id, selectedMinAdults, selectedAgePolicy.allowChild, selectedAgePolicy.allowInfant]);

  // VIP Charter inquiry form state
  const [charterInquirySent, setCharterInquirySent] = useState(false);
  const [charterName, setCharterName] = useState('');
  const [charterEmail, setCharterEmail] = useState('');
  const [charterPhone, setCharterPhone] = useState('');
  const [charterNotes, setCharterNotes] = useState('');
  const [openHomeFaqIndex, setOpenHomeFaqIndex] = useState<number | null>(0);

  const homeFaqItems = [
    {
      q: 'What is included in the Dubai Marina Luxury Dinner Cruise?',
      a: 'Every Celeste Holidays Dubai Marina Dinner Cruise includes a 2-hour starlight voyage past JBR, Bluewaters Island, and Ain Dubai, a 100% Halal 5-star international buffet catered by Copthorne Hotel Dubai, unlimited soft beverages and chilled juices, live Tanura folk dance and Darbuka entertainment, and your choice of climate-controlled Panorama Main Deck or 360-degree Upper Open Sky Deck seating.'
    },
    {
      q: 'Where do Celeste Holidays cruises and private yachts depart from?',
      a: 'All scheduled catamaran dinner cruises, sunset twilight sails, and private yacht charters depart from Dubai Harbour Marina, Gate 1, Berth Slip 14 (GPS: 25.0934° N, 55.1432° E), located between Bluewaters Island and Palm Jumeirah with dedicated valet parking and step-free boarding ramps.'
    },
    {
      q: 'Are Halal, vegetarian, vegan, and Jain meal options available onboard?',
      a: 'Yes. All gourmet buffets and live BBQ grills are prepared in our Copthorne Hotel partner kitchen and are 100% Halal certified, with clearly labeled vegetarian, vegan, gluten-friendly, and pre-requested Jain dishes prepared safely for every guest.'
    },
    {
      q: 'Can I charter a private yacht with or without food?',
      a: 'Yes. You can reserve private yachts and luxury catamarans on a flexible hourly cruising-only basis (without food, including ice, chilled water, and soft beverages) or upgrade to a turnkey event charter featuring a 5-star Copthorne buffet or live charcoal BBQ on the flybridge.'
    },
    {
      q: 'Which Dubai landmarks does the cruise route cover?',
      a: 'Our signature maritime itinerary sails through the illuminated Dubai Marina Canal, alongside Jumeirah Beach Residence (JBR), Bluewaters Island, and Ain Dubai, extending toward Palm Jumeirah, Atlantis The Palm, and Burj Al Arab on golden-hour sunset and extended private yacht charters.'
    },
    {
      q: 'What is the cancellation policy, dress code, and child pricing?',
      a: 'Scheduled dinner and sunset cruises offer free 100% cancellation or date rescheduling up to 24 hours before departure. Smart-casual attire is recommended for evening cruises. Infants under 3 years sail complimentary, while children aged 3 to 11 receive discounted kid fares.'
    }
  ];

  const activeGateway = paymentGateways.find((g) => g.active) || paymentGateways[0];

  const getCategoryIcon = (catName: string) => {
    switch (catName.toLowerCase()) {
      case 'sunset cruise':
        return Sun;
      case 'dinner cruise':
        return Moon;
      case 'yacht tours':
        return Anchor;
      case 'city tours':
        return Ship;
      case 'desert safari':
        return Compass;
      case 'jetski hourly yacht':
        return Sparkles;
      default:
        return Tag;
    }
  };

  const categories = useMemo(() => {
    const list: Array<{ id: string; label: string; icon: any }> = [
      { id: 'All', label: 'All Experiences', icon: Compass }
    ];
    const seen = new Set<string>(['all']);
    dynamicCategories.forEach((cat) => {
      const normalized = cat.trim().toLowerCase();
      if (!normalized || seen.has(normalized)) return;
      const meta = experienceCategories.find((ec) => ec.name.trim().toLowerCase() === normalized);
      if (meta && !meta.active) return;
      seen.add(normalized);
      list.push({
        id: cat,
        label: normalized === 'holiday homes' ? 'Luxury Suites & Villas' : cat,
        icon: getCategoryIcon(cat)
      });
    });
    if (!seen.has('holiday homes')) {
      list.push({ id: 'Holiday Homes', label: 'Luxury Suites & Villas', icon: Home });
    }
    return list;
  }, [dynamicCategories, experienceCategories]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchDesc = p.shortDescription.toLowerCase().includes(q);
        const matchLoc = p.location.toLowerCase().includes(q);
        return matchTitle || matchDesc || matchLoc;
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery]);

  const openProductDetails = (product: TravelProduct) => {
    if (onNavigate) {
      onNavigate(`product/${product.id}`);
      return;
    }
    const policy = resolveGuestAgePolicy(product, experienceCategories);
    const minA = policy.adultCompulsory ? Math.max(1, policy.minAdults || 1) : 0;
    setBookingError(null);
    setSelectedProduct(product);
    setSelectedPackage(product.packages[0] || null);
    setAdults((prev) => Math.max(minA, prev || minA || 1));
    if (policy.allowChild === false) setKids(0);
    if (policy.allowInfant === false) setInfants(0);
    setDetailsModalOpen(true);
  };

  const openBooking = (product: TravelProduct, preselectedPkg?: PackageTier) => {
    if (onNavigate) {
      onNavigate(`product/${product.id}`);
      return;
    }
    const policy = resolveGuestAgePolicy(product, experienceCategories);
    const minA = policy.adultCompulsory ? Math.max(1, policy.minAdults || 1) : 0;
    setBookingError(null);
    setSelectedProduct(product);
    setSelectedPackage(preselectedPkg || product.packages[0] || null);
    setAdults((prev) => Math.max(minA, prev || minA || 1));
    if (policy.allowChild === false) setKids(0);
    if (policy.allowInfant === false) setInfants(0);
    setDetailsModalOpen(false);
    setBookingModalOpen(true);
    setPaymentStep('details');
    setCompletedBooking(null);
  };

  const calculateTotal = (): { subtotal: number; surcharge: number; total: number } => {
    if (!selectedPackage) return { subtotal: 0, surcharge: 0, total: 0 };
    const base =
      adults * selectedPackage.pricing.adult +
      kids * selectedPackage.pricing.kid +
      infants * selectedPackage.pricing.infant;

    let transferFee = 0;
    if (selectedProduct?.transferOptions && transferType !== 'sharing') {
      const opt = selectedProduct.transferOptions.find((t) => t.type === transferType);
      if (opt) transferFee = opt.surchargeAED;
    }

    const surcharge = activeGateway ? (base + transferFee) * (activeGateway.surchargePercent / 100) : 0;
    return {
      subtotal: base + transferFee,
      surcharge,
      total: Math.round(base + transferFee + surcharge)
    };
  };

  const validateSelectedGuestPolicy = (): boolean => {
    if (selectedAgePolicy.adultCompulsory && adults < selectedMinAdults) {
      const msg = `At least ${selectedMinAdults} adult${selectedMinAdults > 1 ? 's' : ''} (${selectedAgePolicy.adultAgeRange}) required for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy');
      return false;
    }
    if (selectedAgePolicy.allowChild === false && kids > 0) {
      const msg = `Children (${selectedAgePolicy.childAgeRange}) are not permitted for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy');
      return false;
    }
    if (selectedAgePolicy.allowInfant === false && infants > 0) {
      const msg = `Infants (${selectedAgePolicy.infantAgeRange}) are not permitted for this experience.`;
      setBookingError(msg);
      notifyError(msg, 'Guest Policy');
      return false;
    }
    if (adults + kids + infants < 1) {
      const msg = 'Please select at least 1 guest to proceed.';
      setBookingError(msg);
      notifyError(msg, 'Guest Policy');
      return false;
    }
    setBookingError(null);
    return true;
  };

  const handleConfirmAndPay = () => {
    if (!selectedProduct || !selectedPackage) return;
    if (!validateSelectedGuestPolicy()) return;
    setIsProcessingPayment(true);

    setTimeout(() => {
      const cost = calculateTotal();
      const res = createReservation({
        channel: 'B2C Direct Storefront',
        productId: selectedProduct.id,
        productTitle: selectedProduct.title,
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        date: bookingDate,
        timeSlot: '17:30 – 19:30',
        pax: { adult: adults, kid: kids, infant: infants },
        totalGuests: adults + kids + infants,
        transferType: selectedProduct.transferOptions ? transferType : undefined,
        customer: {
          name: guestName || 'VIP Guest',
          email: guestEmail || 'guest@celesteholidays.com',
          phone: guestPhone || '+971 50 123 4567',
          hotelPickup: hotelPickup || 'Direct Marina Berth Check-In',
          hotelDropoff: hotelDropoff || hotelPickup || undefined,
          specialRequests
        },
        financials: {
          grossAmountAED: cost.total,
          b2bDiscountAED: 0,
          commissionAED: 0,
          netAmountAED: cost.total
        },
        paymentStatus: 'Paid Online',
        paymentGatewayUsed: activeGateway?.provider || 'Stripe UAE',
        manifestStatus: 'Confirmed'
      });

      setIsProcessingPayment(false);
      setCompletedBooking(res);
      setPaymentStep('success');
      notifySuccess(`Reservation ${res.id} confirmed and digital pass issued.`, 'Booking Confirmed');
    }, 1200);
  };

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearchCategory !== 'All') {
      setSelectedCategory(heroSearchCategory);
    }
    const elem = document.getElementById('experiences-grid');
    if (elem) {
      elem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCharterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCharterInquirySent(true);
    notifySuccess('Our private charter director will contact you via WhatsApp within 15 minutes.', 'Charter Proposal Requested');
    setTimeout(() => {
      setCharterInquirySent(false);
      setCharterName('');
      setCharterEmail('');
      setCharterPhone('');
      setCharterNotes('');
    }, 5000);
  };

  return (
    <div className={`min-h-screen overflow-x-clip font-sans selection:bg-[#0047b3] selection:text-white ${
      theme === 'dark' ? 'bg-[#080d16] text-slate-100' : 'bg-[#f8fafc] text-slate-900'
    }`}>
      {/* 1. UNIFIED DYNAMIC STOREFRONT HEADER WITH CMS BANNER & NAVIGATION */}
      <StorefrontHeader
        activeNavTab={activeNavTab}
        onNavigateTab={navigateTab}
        onOpenLogin={onOpenLogin}
        onOpenCustomerLogin={onOpenCustomerLogin}
        onOpenCustomerPortal={onOpenCustomerPortal}
        onOpenRegisterB2B={onOpenRegisterB2B}
        onOpenAdminPortal={onOpenAdminPortal}
      />


      {/* 3. MULTI-PAGE VIEW ROUTING */}
      {activeNavTab === 'events' && (
        <EventsView
          onNavigateToExperiences={() => navigateTab('experiences')}
          onNavigateToContact={() => navigateTab('contact')}
        />
      )}

      {(activeNavTab === 'about' ||
        activeNavTab === 'why-us' ||
        activeNavTab === 'contact' ||
        activeNavTab === 'faqs' ||
        activeNavTab === 'privacy-policy' ||
        activeNavTab === 'terms-and-conditions' ||
        activeNavTab === 'return-policy') && (
        <StorefrontBreadcrumb
          className="bg-white"
          backLabel="Home"
          onBack={() => navigateTab('home')}
          items={[
            { label: 'Home', onClick: () => navigateTab('home') },
            {
              label:
                activeNavTab === 'about'
                  ? 'About Us'
                  : activeNavTab === 'why-us'
                    ? 'Why Choose Celeste'
                    : activeNavTab === 'contact'
                      ? 'Contact Concierge'
                      : activeNavTab === 'privacy-policy'
                        ? 'Privacy Policy'
                        : activeNavTab === 'terms-and-conditions'
                          ? 'Terms & Conditions'
                          : activeNavTab === 'return-policy'
                            ? 'Return & Refund Policy'
                            : 'Frequently Asked Questions',
            },
          ]}
        />
      )}

      {activeNavTab === 'about' && (
        <AboutUsView
          onNavigateToExperiences={() => navigateTab('experiences')}
          onNavigateToContact={() => navigateTab('contact')}
        />
      )}

      {activeNavTab === 'why-us' && (
        <WhyUsView
          onNavigateToExperiences={() => navigateTab('experiences')}
          onNavigateToContact={() => navigateTab('contact')}
        />
      )}

      {activeNavTab === 'contact' && (
        <ContactView
          onNavigateToExperiences={() => navigateTab('experiences')}
        />
      )}

      {activeNavTab === 'faqs' && (
        <FaqsView
          onNavigateToExperiences={() => navigateTab('experiences')}
          onNavigateToContact={() => navigateTab('contact')}
        />
      )}

      {(activeNavTab === 'privacy-policy' ||
        activeNavTab === 'terms-and-conditions' ||
        activeNavTab === 'return-policy') && (
        <LegalPolicyView
          policyType={activeNavTab as LegalPolicyType}
          onSelectPolicy={(policy) => navigateTab(policy)}
          onNavigateToContact={() => navigateTab('contact')}
        />
      )}

      {/* 3.5. DYNAMIC CMS WEBPAGE RENDERING (Custom Admin-Created Pages) */}
      {(activeNavTab.startsWith('page/') || cmsPages.some((p) => p.slug === activeNavTab)) && (
        <CustomCmsPageView
          pageSlug={activeNavTab.replace(/^page\//, '')}
          onNavigateToExperiences={() => navigateTab('experiences')}
          onNavigateToContact={() => navigateTab('contact')}
          onNavigateTab={navigateTab}
        />
      )}

      {/* 4. HOME & EXPERIENCES VIEWS */}
      {(activeNavTab === 'home' || activeNavTab === 'experiences') && (
        <>
          {/* HERO SLIDER (ACTIVE ON HOME) */}
          {activeNavTab === 'home' && (
            <div
              className="hero-banner dark-surface relative overflow-hidden bg-[#04132b]"
              onMouseEnter={() => setIsHoveringSlider(true)}
              onMouseLeave={() => setIsHoveringSlider(false)}
            >
              {/* Slides Container */}
              <div className="relative min-h-[540px] sm:min-h-[620px]">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === heroActiveSlide;
                  return (
                    <div
                      key={slide.id}
                      className={`transition-opacity duration-1000 ease-in-out ${
                        isActive
                          ? 'relative opacity-100 z-10'
                          : 'absolute inset-0 opacity-0 z-0 pointer-events-none'
                      }`}
                    >
                      {/* Full-bleed photography with crisp directional contrast scrim */}
                      <img
                        src={slide.image}
                        alt={`${slide.title} – ${slide.subtitle} | Celeste Holidays Dubai Marina`}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = dubaiDinnerHeroImg;
                        }}
                        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01] transition-transform duration-7000 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#031229]/95 via-[#051a3a]/82 to-[#04132b]/30" />
                      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#031229]/75 to-transparent pointer-events-none" />

                      {/* Slide Content */}
                      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-22 sm:py-24 flex flex-col justify-center text-left min-h-[540px] sm:min-h-[620px]">
                        <div className="max-w-3xl space-y-4 sm:space-y-5">
                          {/* Clean Unboxed Editorial Metadata & Trust Line (Zero-Pill Discipline) */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] font-medium text-sky-200">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                              <Star className="w-3.5 h-3.5 text-sky-300 fill-sky-300" />
                              4.8 / 5 Guest Verified
                            </span>
                            <span className="text-white/35">·</span>
                            <span className="font-mono text-[11px] uppercase tracking-wider text-sky-200">
                              {slide.category}
                            </span>
                            {Boolean((slide as any).badge) && (
                              <>
                                <span className="hidden sm:inline text-white/35">·</span>
                                <span className="text-slate-200/90">
                                  {(slide as any).badge}
                                </span>
                              </>
                            )}
                          </div>

                          {/* Headline: Strictly one H1 on active slide for semantic SEO hierarchy */}
                          <div className="space-y-2">
                            {isActive ? (
                              <h1 className="font-display text-3xl min-[400px]:text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-[-0.025em] leading-[1.08] text-balance">
                                {slide.title}
                              </h1>
                            ) : (
                              <h2 className="font-display text-3xl min-[400px]:text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-white tracking-[-0.025em] leading-[1.08] text-balance">
                                {slide.title}
                              </h2>
                            )}
                            <p className="font-display text-base min-[400px]:text-lg sm:text-xl lg:text-2xl font-semibold text-sky-200 leading-snug">
                              {slide.subtitle}
                            </p>
                          </div>

                          {/* Description */}
                          <p className="text-sm sm:text-base text-slate-100/95 font-normal leading-relaxed max-w-2xl">
                            {slide.description}
                          </p>

                          {/* 6 Experience Features on High-Contrast Dark Frosted Cards */}
                          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 pt-1">
                            {slide.highlights.map((h, i) => (
                              <div
                                key={i}
                                className="px-3.5 py-2.5 rounded-xl bg-[#041736]/80 backdrop-blur-md border border-white/15 text-left"
                              >
                                <div className="font-display font-semibold text-white text-xs sm:text-[13px] leading-tight">
                                  {h.title}
                                </div>
                                <div className="text-[11px] sm:text-xs text-sky-200/90 mt-0.5 leading-snug">
                                  {h.detail}
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Hero CTAs - High contrast crisp action buttons */}
                          <div className="pt-2 sm:pt-3 flex flex-col min-[420px]:flex-row flex-wrap items-stretch min-[420px]:items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCategory(slide.category);
                                document.getElementById('experiences-grid')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              className="min-h-[46px] px-6 py-3 rounded-lg bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold text-sm tracking-wide transition-colors cursor-pointer text-center shadow-lg shadow-blue-950/30"
                            >
                              {slide.ctaText}
                            </button>

                            <button
                              type="button"
                              onClick={() => navigateTab('experiences')}
                              className="min-h-[46px] px-6 py-3 rounded-lg bg-white/14 hover:bg-white/24 backdrop-blur-md border border-white/40 text-white font-semibold text-sm tracking-wide transition-colors cursor-pointer text-center"
                            >
                              Explore All Experiences
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Slider Controls (Desktop / Tablet Sides) */}
              <button
                type="button"
                onClick={() => setHeroActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
                className="hidden md:flex absolute left-4 lg:left-7 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#0047b3] border border-white/50 shadow-md items-center justify-center transition-colors cursor-pointer"
                aria-label="Previous Slide"
              >
                <ChevronLeft className="w-5 h-5 text-[#0047b3]" />
              </button>

              <button
                type="button"
                onClick={() => setHeroActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                className="hidden md:flex absolute right-4 lg:right-7 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#0047b3] border border-white/50 shadow-md items-center justify-center transition-colors cursor-pointer"
                aria-label="Next Slide"
              >
                <ChevronRight className="w-5 h-5 text-[#0047b3]" />
              </button>

              {/* Slide Indicators / Dots + Compact Mobile Prev/Next */}
              <div className="absolute bottom-5 sm:bottom-16 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setHeroActiveSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
                  className="md:hidden w-8 h-8 rounded-full bg-[#041736]/80 border border-white/30 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Previous Slide"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2">
                  {heroSlides.map((_, dotIdx) => (
                    <button
                      key={dotIdx}
                      type="button"
                      onClick={() => setHeroActiveSlide(dotIdx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        dotIdx === heroActiveSlide
                          ? 'w-8 bg-white shadow-md'
                          : 'w-2.5 bg-white/45 hover:bg-white/75'
                      }`}
                      aria-label={`Go to slide ${dotIdx + 1}`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroActiveSlide((prev) => (prev + 1) % heroSlides.length)}
                  className="md:hidden w-8 h-8 rounded-full bg-[#041736]/80 border border-white/30 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Next Slide"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 5. FULL-WIDTH BOOKING SECTION DOCKED AT BOTTOM OF HERO SLIDER */}
          {activeNavTab === 'home' && (
            <div className="relative z-30 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mt-4 sm:-mt-10 lg:-mt-12 mb-10">
              <form
                onSubmit={handleFullWidthBookingSubmit}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 lg:p-7 text-slate-900 shadow-lg shadow-slate-900/5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row items-stretch lg:items-center gap-3.5 sm:gap-4">
                  {/* 1. Experience selector */}
                  <div className="sm:col-span-2 lg:flex-1 min-w-0">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Compass className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Experience</span>
                    </label>
                    <select
                      value={bookingFormExperience}
                      onChange={(e) => setBookingFormExperience(e.target.value)}
                      className="w-full min-h-[46px] bg-[#f8fafc] rounded-xl border border-slate-300 focus:border-[#0047b3] focus:ring-2 focus:ring-[#0047b3]/20 px-3.5 sm:px-4 py-2.5 text-[13px] text-slate-900 font-semibold focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="Dinner Cruise">Dinner Cruise Dubai (Lotus Catamaran)</option>
                      <option value="Sunset Cruise">Sunset Catamaran Cruise</option>
                      <option value="Yacht Tours">Private Yacht & Catamaran Charter</option>
                      <option value="City Tours">Dubai Wonders City Excursion</option>
                      <option value="Holiday Homes">Waterfront Holiday Suites</option>
                    </select>
                  </div>

                  {/* 2. Date */}
                  <div className="w-full lg:w-44 xl:w-48">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Date</span>
                    </label>
                    <input
                      type="date"
                      value={bookingFormDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setBookingFormDate(e.target.value)}
                      className="w-full min-h-[46px] bg-[#f8fafc] rounded-xl border border-slate-300 focus:border-[#0047b3] focus:ring-2 focus:ring-[#0047b3]/20 px-3.5 sm:px-4 py-2.5 text-[13px] text-slate-900 font-semibold focus:outline-none transition-all cursor-pointer"
                    />
                  </div>

                  {/* 3. Departure Time */}
                  <div className="w-full lg:w-48 xl:w-52">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Departure Slot</span>
                    </label>
                    <select
                      value={bookingFormTime}
                      onChange={(e) => setBookingFormTime(e.target.value)}
                      className="w-full min-h-[46px] bg-[#f8fafc] rounded-xl border border-slate-300 focus:border-[#0047b3] focus:ring-2 focus:ring-[#0047b3]/20 px-3.5 sm:px-4 py-2.5 text-[13px] text-slate-900 font-semibold focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="17:00 – 19:00">17:00 – 19:00 (Sunset Golden Hour)</option>
                      <option value="20:00 – 22:00">20:00 – 22:00 (Dinner Starlight)</option>
                      <option value="10:00 – 12:00">10:00 – 12:00 (Morning Cruise)</option>
                      <option value="14:30 – 16:30">14:30 – 16:30 (Afternoon Breeze)</option>
                    </select>
                  </div>

                  {/* 4. Guests */}
                  <div className="w-full lg:w-36 xl:w-40">
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>Guests</span>
                    </label>
                    <select
                      value={bookingFormGuests}
                      onChange={(e) => setBookingFormGuests(e.target.value)}
                      className="w-full min-h-[46px] bg-[#f8fafc] rounded-xl border border-slate-300 focus:border-[#0047b3] focus:ring-2 focus:ring-[#0047b3]/20 px-3.5 sm:px-4 py-2.5 text-[13px] text-slate-900 font-semibold focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="1">1 Passenger</option>
                      <option value="2">2 Passengers (Couple)</option>
                      <option value="3">3 Passengers</option>
                      <option value="4">4 Passengers (Family)</option>
                      <option value="5">5 Passengers</option>
                      <option value="6+">6+ Passengers (Group)</option>
                    </select>
                  </div>

                  {/* 5. Check Availability & Book CTA */}
                  <div className="sm:col-span-2 lg:col-span-1 w-full lg:w-auto lg:self-end">
                    <button
                      type="submit"
                      className="w-full lg:w-auto px-6 xl:px-7 py-3 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold text-[13px] tracking-wide shadow-sm hover:shadow-md active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[46px] whitespace-nowrap"
                    >
                      <span className="text-white">Check Availability & Book</span>
                      <ArrowRight className="w-4 h-4 text-white shrink-0" />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* FEATURED EXPERIENCE CATEGORIES (CONTROLLED BY SUPER ADMIN ON HOMEPAGE) */}
          {activeNavTab === 'home' && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5 mb-8">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Layers className="w-4 h-4 text-[#0047b3]" />
                    <span className="text-[#0047b3] font-semibold text-xs uppercase tracking-[0.08em] font-mono">
                      Curated Dubai Highlights
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
                    Featured Experience Categories
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                    Select from handpicked nautical and excursion categories. Click any category card to open its full experience page with packages and booking options.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTab('experiences')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#e8f0fe] border border-slate-300 text-xs font-bold text-[#0047b3] shadow-2xs hover:shadow-xs transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>Explore All Categories</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Homepage Category Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {experienceCategories
                  .filter((cat) => cat.active && cat.featuredOnHome)
                  .map((cat) => {
                    const matchingProducts = products.filter(
                      (p) =>
                        p.active &&
                        (p.category.toLowerCase() === cat.name.toLowerCase() ||
                          p.title.toLowerCase().includes(cat.name.toLowerCase()) ||
                          cat.name.toLowerCase().includes(p.category.toLowerCase()))
                    );
                    const relatedCount = matchingProducts.length;
                    const allPrices = matchingProducts
                      .flatMap((p) => p.packages.map((pkg) => pkg.pricing.adult))
                      .filter((price) => price > 0);
                    const lowestPrice = allPrices.length > 0 ? Math.min(...allPrices) : null;

                    return (
                      <div
                        key={cat.id}
                        onClick={() => {
                          if (cat.slug === 'holiday-packages' || cat.name.toLowerCase().includes('holiday package')) {
                            if (onNavigate && holidayPackages.length > 0) {
                              onNavigate(`package/${holidayPackages[0].id}`);
                              return;
                            }
                          }
                          setSelectedCategory(cat.name);
                          navigateTab('experiences');
                          setTimeout(() => {
                            document.getElementById('experiences-grid')?.scrollIntoView({ behavior: 'smooth' });
                          }, 80);
                        }}
                        className="group bg-white rounded-xl overflow-hidden border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-[#0047b3]/40 transition-all duration-300 cursor-pointer flex flex-col justify-between"
                      >
                        {/* Thumbnail with badge */}
                        <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                          <img
                            src={cat.thumbnail}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = yachtMarinaImg;
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out filter brightness-[1.03]"
                          />
                          {cat.badgeText && (
                            <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold rounded-[6px] bg-white text-slate-900 border border-slate-200">
                              {cat.badgeText}
                            </span>
                          )}

                          <div className="absolute top-3 right-3 w-7 h-7 rounded-[8px] bg-white border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-[#0047b3] group-hover:text-white group-hover:border-[#0047b3] transition-colors">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </div>
                        </div>

                        {/* Title and details displayed below image */}
                        <div className="p-4 bg-white flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#0047b3] font-bold mb-1">
                              <span>
                                {relatedCount > 0
                                  ? `${relatedCount} ${cat.itemLabel || 'Listing'}${relatedCount > 1 ? 's' : ''}`
                                  : cat.itemLabel || 'Curated'}
                              </span>
                              <span className="text-slate-400 font-normal truncate">
                                {cat.categoryType || 'Curated Collection'}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0047b3] transition-colors leading-snug">
                              {cat.name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                              {cat.tagline || cat.description || 'Curated hospitality and leisure experience.'}
                            </p>
                          </div>

                          {/* Card Footer */}
                          <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                            <span className="text-slate-600 font-medium">
                              {lowestPrice !== null ? (
                                <>
                                  From <span className="font-bold text-[#0047b3] font-mono">AED {lowestPrice}</span>
                                </>
                              ) : (
                                <span className="font-semibold text-slate-500">New Collection</span>
                              )}
                            </span>
                            <span className="text-[#0047b3] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                              <span>View {cat.itemLabel ? `${cat.itemLabel}s` : 'Experiences'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          )}

          {/* HOLIDAY PACKAGES & COMBO PASSES (HOMEPAGE) */}
          {activeNavTab === 'home' && holidayPackages.filter((p) => p.active).length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200/80">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5 mb-10">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Package className="w-4 h-4 text-[#0047b3]" />
                    <span className="text-[#0047b3] font-semibold text-xs uppercase tracking-[0.08em] font-mono">
                      Bundled Savings · Complete Vacation Passes
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-display tracking-tight">
                    Featured Holiday Packages & Multi-Pass Combos
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                    Choose between booking an individual activity or unlock maximum savings with our all-inclusive combo holiday packages.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTab('experiences')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs transition-all whitespace-nowrap cursor-pointer active:scale-95"
                >
                  <span className="text-white">Explore All Attractions</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Holiday Packages Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {holidayPackages
                  .filter((p) => p.active)
                  .map((combo) => {
                    const isAvailable = combo.status === 'available';

                    return (
                      <div
                        key={combo.id}
                        onClick={() => {
                          if (onNavigate) {
                            onNavigate(`package/${combo.id}`);
                          } else {
                            setSelectedComboForBooking(combo);
                            setComboConfirmedReservation(null);
                          }
                        }}
                        className={`bg-white rounded-2xl overflow-hidden border transition-all duration-300 flex flex-col justify-between shadow-2xs hover:shadow-lg cursor-pointer ${
                          isAvailable ? 'border-slate-200/90 hover:border-[#0047b3]/40' : 'border-rose-200/90 bg-slate-50/40'
                        }`}
                      >
                        <div>
                          {/* Thumbnail with overlay badges */}
                          <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                            <img
                              src={combo.heroImage}
                              alt={combo.title}
                              className={`w-full h-full object-cover transition-transform duration-500 hover:scale-105 ${
                                !isAvailable ? 'grayscale contrast-125 opacity-75' : ''
                              }`}
                            />

                            {/* Status badge: Available vs Sold Out */}
                            <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                              <span
                                className={`px-2.5 py-1 text-[10px] font-bold rounded-[6px] uppercase tracking-wider flex items-center gap-1 ${
                                  isAvailable
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-rose-600 text-white'
                                }`}
                              >
                                {isAvailable ? 'Available' : 'Sold Out'}
                              </span>

                              {combo.badge && (
                                <span className="px-2.5 py-0.5 rounded-[6px] text-[10px] font-bold bg-amber-400 text-slate-900">
                                  {combo.badge}
                                </span>
                              )}
                            </div>

                            <span className="absolute top-3 right-3 px-2.5 py-1 text-[11px] font-bold rounded-[6px] bg-white text-slate-800 border border-slate-200">
                              {combo.duration}
                            </span>
                          </div>

                          {/* Body */}
                          <div className="p-5 space-y-3">
                            <div>
                              <span className="text-[10px] font-mono font-bold text-[#0047b3] uppercase tracking-wider block mb-1">
                                {combo.category} · {combo.includedProductIds.length} Attractions Bundled
                              </span>
                              <h3 className="text-base font-bold text-slate-900 leading-snug">
                                {combo.title}
                              </h3>
                              <p className="text-xs text-slate-500 italic mt-0.5">
                                {combo.tagline}
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-2">
                                {combo.description}
                              </p>
                            </div>

                            {/* Included Attractions preview chips */}
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                              <span className="text-[10px] font-bold text-slate-600 uppercase font-mono block">
                                Included in this Holiday Package:
                              </span>
                              <div className="space-y-1">
                                {combo.includedProductIds.map((pId) => {
                                  const p = products.find((prod) => prod.id === pId);
                                  if (!p) return null;
                                  return (
                                    <div
                                      key={pId}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openProductDetails(p);
                                      }}
                                      className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-white border border-slate-200/80 hover:border-[#0047b3] cursor-pointer group"
                                      title="Click to view or book this individual attraction"
                                    >
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="text-[#0047b3] font-bold">✓</span>
                                        <span className="font-semibold text-slate-800 group-hover:text-[#0047b3] truncate">
                                          {p.title}
                                        </span>
                                      </div>
                                      <span className="text-[10px] text-slate-400 font-mono shrink-0 ml-1">
                                        Indiv: AED {p.packages[0]?.pricing.adult || 0}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Pricing & CTA */}
                        <div className="p-5 pt-0 mt-auto">
                          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                            <div>
                              <div className="flex items-baseline gap-2">
                                <span className="text-xl font-bold text-[#0047b3] font-mono">
                                  AED {combo.comboPriceAED}
                                </span>
                                {combo.individualTotalAED > combo.comboPriceAED && (
                                  <span className="text-xs text-slate-400 line-through font-mono">
                                    AED {combo.individualTotalAED}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] font-bold text-emerald-700 block">
                                Save AED {combo.savingsAED} with this combo!
                              </span>
                            </div>

                            {isAvailable ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (onNavigate) {
                                    onNavigate(`package/${combo.id}`);
                                  } else {
                                    setSelectedComboForBooking(combo);
                                    setComboConfirmedReservation(null);
                                  }
                                }}
                                className="px-5 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] !text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                              >
                                <span className="text-white">View Details & Book</span>
                                <ArrowRight className="w-3.5 h-3.5 text-white" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => navigateTab('experiences')}
                                className="px-4 py-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 font-semibold text-xs transition-all"
                              >
                                <span>Sold Out · View Tours</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </section>
          )}

          {/* EVENTS SHOWCASE SECTION (HOMEPAGE) */}
          {activeNavTab === 'home' && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200/80">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5 mb-10">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Gift className="w-4 h-4 text-[#0047b3]" />
                    <span className="text-[#0047b3] font-semibold text-xs uppercase tracking-[0.08em] font-mono">
                      Special Milestones & Corporate Hosting
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-display tracking-tight">
                    Private Celebrations & Corporate Events
                  </h2>
                  <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
                    Charter our premier catamarans and megayachts for milestone birthdays, romantic anniversaries, corporate product launches, executive boardrooms, and gala dinners.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTab('events')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs hover:shadow-md transition-all whitespace-nowrap cursor-pointer active:scale-95"
                >
                  <span className="text-white">View All Event Packages</span>
                  <ArrowRight className="w-4 h-4 text-white" />
                </button>
              </div>

              {/* Dynamic Admin-Curated Event Packages & Categories */}
              {(() => {
                const featuredEvents = eventPackages.filter((p) => p.active && p.featuredOnHome);
                const displayEvents = featuredEvents.length > 0 ? featuredEvents : eventPackages.filter((p) => p.active).slice(0, 4);

                if (displayEvents.length === 0) {
                  return (
                    <div className="bg-white rounded-xl p-8 text-center border border-slate-200">
                      <p className="text-slate-500 text-sm">No featured event packages currently available.</p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {displayEvents.map((evt) => {
                      const categoryObj = eventCategories.find((c) => c.id === evt.category);
                      const catName = categoryObj ? categoryObj.name : evt.category.toUpperCase();
                      const isSoldOut = evt.status === 'sold_out';

                      return (
                        <div
                          key={evt.id}
                          className="bg-white rounded-xl overflow-hidden border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-[#0047b3]/40 transition-all flex flex-col justify-between group"
                        >
                          <div>
                            {/* Card Image Header */}
                            <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                              <img
                                src={evt.image}
                                alt={evt.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out filter brightness-[1.03]"
                              />
                              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                                <span className="px-2.5 py-1 rounded-[6px] text-[11px] font-bold bg-white text-slate-900 border border-slate-200">
                                  {evt.badge || catName}
                                </span>
                                {isSoldOut ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white shadow-xs uppercase tracking-wider">
                                    Sold Out
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#0047b3] text-white shadow-xs uppercase tracking-wider">
                                    Available
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Card Body - Content BELOW Image */}
                            <div className="p-5 space-y-3.5">
                              <div>
                                <div className="flex items-center justify-between text-[11px] font-mono text-[#0047b3] font-bold mb-1">
                                  <span>{evt.capacity}</span>
                                  <span className="text-slate-400 font-normal">Dubai Harbour Slip 14</span>
                                </div>

                                <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0047b3] transition-colors leading-snug">
                                  {evt.title}
                                </h3>

                                <p className="text-xs text-slate-500 mt-0.5 font-medium line-clamp-1">
                                  {evt.tagline}
                                </p>

                                <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-2">
                                  {evt.description}
                                </p>
                              </div>

                              {/* Operating Hours & Hourly Rate */}
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="bg-blue-50/70 border border-blue-100 rounded-lg p-2">
                                  <span className="text-[10px] uppercase font-bold text-[#0047b3] block">Duration</span>
                                  <span className="font-extrabold text-slate-800 text-xs font-mono">
                                    {evt.hoursOperating} Hours
                                  </span>
                                </div>
                                <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-2">
                                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Rate / Hour</span>
                                  <span className="font-extrabold text-slate-900 text-xs font-mono">
                                    AED {evt.costPerHourAED.toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              {/* Food Policy */}
                              <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-[11px] flex items-center justify-between">
                                <span className="font-semibold text-slate-700">Food & Catering</span>
                                {evt.foodOption === 'with_food' && (
                                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                                    5★ Food Included
                                  </span>
                                )}
                                {evt.foodOption === 'without_food' && (
                                  <span className="font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded text-[10px]">
                                    Without Food
                                  </span>
                                )}
                                {evt.foodOption === 'both_options' && (
                                  <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-[10px]">
                                    With / Without Food
                                  </span>
                                )}
                              </div>

                              {/* Key Inclusions Preview */}
                              <div className="space-y-1">
                                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                                  Top Inclusions
                                </span>
                                <ul className="space-y-1 text-xs text-slate-600">
                                  {evt.inclusions.slice(0, 3).map((inc, i) => (
                                    <li key={i} className="flex items-start gap-1.5 line-clamp-1">
                                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                      <span className="text-[11px] truncate">{inc}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>

                          {/* Footer: Rate & Inquire */}
                          <div className="p-5 pt-0 border-t border-slate-100 mt-auto">
                            <div className="pt-3.5 flex items-center justify-between">
                              <div>
                                <span className="text-[10px] uppercase font-semibold text-slate-400 block">
                                  Package Starting
                                </span>
                                <span className="text-base font-black text-slate-900 font-mono">
                                  AED {evt.startingPriceAED.toLocaleString()}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => navigateTab('events')}
                                className="px-3.5 py-2 bg-[#0047b3] hover:bg-blue-700 !text-white rounded-xl font-bold text-xs tracking-wider shadow-xs hover:shadow transition-all flex items-center gap-1 cursor-pointer active:scale-95"
                              >
                                <span className="text-white">View Details</span>
                                <ArrowRight className="w-3.5 h-3.5 text-white" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </section>
          )}

          {/* ABOUT THE WEBSITE SECTION (HOMEPAGE) */}
          {activeNavTab === 'home' && (
            <section className="bg-white py-16 border-t border-slate-200/80">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                  {/* Left Column: Story & Narrative */}
                  <div className="space-y-5">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-blue-50 text-[#0047b3] text-xs font-bold border border-blue-200/80">
                      <Compass className="w-3.5 h-3.5 text-[#0047b3]" />
                      <span>About Celeste Holidays LLC · Dubai</span>
                    </div>

                    <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 font-display tracking-tight leading-tight">
                      Setting the Benchmark for Dubai Nautical Hospitality & Excursions
                    </h2>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      Welcome to <strong className="text-slate-900">Celeste Holidays</strong>, Dubai’s premier maritime excursion and holiday living platform. Headquartered at Dubai Harbour Marina (Slip 14 Gate 1), we curate world-class nautical journeys, megayacht dining experiences, and handpicked luxury waterfront residences for discerning international travelers and local guests.
                    </p>

                    <p className="text-sm text-slate-700 leading-relaxed">
                      From our signature 5-star Lotus megayacht dinner cruises with Copthorne culinary dining to golden hour catamaran sails past Ain Dubai and the Palm Jumeirah skyline, every itinerary is designed for safety, elegance, and effortless booking.
                    </p>

                    <div className="grid grid-cols-3 gap-4 pt-2 text-center">
                      <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200">
                        <span className="text-2xl font-extrabold text-[#0047b3] font-mono tabular-nums block">150K+</span>
                        <span className="text-xs text-slate-600 font-semibold mt-0.5 block">Guests Hosted</span>
                      </div>
                      <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200">
                        <span className="text-2xl font-extrabold text-[#0047b3] font-mono tabular-nums block">4.9/5</span>
                        <span className="text-xs text-slate-600 font-semibold mt-0.5 block">Verified Rating</span>
                      </div>
                      <div className="bg-[#f8fafc] p-4 rounded-2xl border border-slate-200">
                        <span className="text-2xl font-extrabold text-[#0047b3] font-mono tabular-nums block">100%</span>
                        <span className="text-xs text-slate-600 font-semibold mt-0.5 block">DTCM Licensed</span>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => navigateTab('about')}
                        className="px-6 py-3 rounded-lg bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold text-sm transition-all active:scale-95 cursor-pointer"
                      >
                        <span className="text-white">Learn More About Us</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTab('contact')}
                        className="px-6 py-3 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-all cursor-pointer"
                      >
                        Contact Our Concierge
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Visual Showcase */}
                  <div className="relative">
                    <div className="dark-surface relative rounded-2xl overflow-hidden border border-slate-200 bg-[#04132b] shadow-md">
                      <img
                        src={yachtMarinaImg}
                        alt="Celeste Dubai Yacht Fleet at Dubai Harbour Marina"
                        className="w-full h-[400px] object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#031229]/90 via-[#031229]/25 to-transparent" />
                      <div className="absolute bottom-6 left-6 right-6 text-white space-y-1.5">
                        <span className="text-xs font-mono uppercase tracking-wider font-semibold text-sky-300 block">
                          Dubai Harbour Berth Slip 14 Gate 1
                        </span>
                        <h3 className="text-xl font-bold font-display text-white">Lotus Megayacht & Catamaran Fleet</h3>
                        <p className="text-sm text-slate-200">Daily scheduled departures for sunset voyages & starlight dinner cruises</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* WHY CHOOSE US SECTION (HOMEPAGE) */}
          {activeNavTab === 'home' && (
            <section className="bg-[#f8fafc] py-16 border-t border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-blue-50 text-[#0047b3] text-xs font-bold border border-blue-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#0047b3]" />
                    <span>The Celeste Standard of Excellence</span>
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-black text-slate-800 font-display">
                    Why Choose Celeste Holidays
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    We combine transparent pricing, 5-star hotel catering, prime berth accessibility, and instant digital ticketing for an unrivaled Dubai nautical experience.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Pillar 1 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <Award className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">100% Halal Copthorne 5-Star Dining</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      All gourmet buffets and live grills are prepared by Copthorne Hotel executive chefs with strict Halal certification and international safety standards.
                    </p>
                  </div>

                  {/* Pillar 2 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <MapPin className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">Prime Dubai Harbour Slip 14 Berth</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Direct boarding at Dubai Harbour Gate 1 with complimentary valet parking, air-conditioned check-in lounges, and direct ramp access.
                    </p>
                  </div>

                  {/* Pillar 3 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <ShieldCheck className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">DTCM Certified & Fully Insured Fleet</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      All vessels hold active commercial permits from Dubai Department of Economy and Tourism (DET) with comprehensive passenger liability insurance.
                    </p>
                  </div>

                  {/* Pillar 4 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <QrCode className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">Instant QR Code Digital Boarding Pass</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Book online and receive digital boarding passes with Apple Wallet compatibility, PDF invoices, and live departure location map pins.
                    </p>
                  </div>

                  {/* Pillar 5 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <CreditCard className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">Transparent Pricing & Zero Hidden Fees</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Clear tier pricing with all 5% UAE VAT, docking fees, and live entertainment inclusions displayed up-front before checkout.
                    </p>
                  </div>

                  {/* Pillar 6 */}
                  <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                    <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                      <Clock className="w-6 h-6 text-[#0047b3]" />
                    </div>
                    <h3 className="text-base font-bold text-slate-800">Free 24-Hour Cancellation Policy</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Plans change. Enjoy full 100% refunds or seamless date changes up to 24 hours prior to departure time with no penalty.
                    </p>
                  </div>
                </div>

                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => navigateTab('why-us')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-xs font-bold text-[#0047b3] shadow-xs cursor-pointer active:scale-95"
                  >
                    <span>Read Full Why Us Standards & Safety Protocols</span>
                    <ArrowRight className="w-4 h-4 text-[#0047b3]" />
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* ON-PAGE SEO EDITORIAL GUIDE, DECK ARCHITECTURE, BERTH LOGISTICS & FAQ (HOMEPAGE) */}
          {activeNavTab === 'home' && (
            <div className="bg-[#f4f5f8] py-12 border-t border-slate-200 space-y-6">
              {/* 1. Complete Guide to Dubai Marina Cruises & Yacht Charters */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-200 space-y-6">
                  <div className="max-w-4xl space-y-2 pb-5 border-b border-slate-200">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
                      <Compass className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                      <span>Maritime Destination Guide · Dubai Harbour & Marina</span>
                    </div>
                    <h2 className="text-xl sm:text-3xl font-semibold text-slate-900 tracking-tight leading-snug">
                      Complete Guide to Dubai Marina Cruises, Yacht Charters & Holiday Suites
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Operating directly from <strong>Dubai Harbour Marina (Gate 1, Berth Slip 14)</strong>, Celeste Holidays connects residents and international travelers with vessel-owned maritime excursions, private superyacht charters, and DTCM-licensed waterfront residences—all backed by direct operator pricing in AED.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                    <article className="pb-6 lg:pb-0 lg:pr-8 space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <Moon className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>5-Star Dubai Marina Dinner Cruises & Live Cultural Entertainment</span>
                        </h3>
                        <p>
                          Our signature evening voyage aboard the Lotus Megayacht and modern twin-hull catamarans pairs uninterrupted views of <strong>Ain Dubai</strong>, <strong>Bluewaters Island</strong>, and <strong>Jumeirah Beach Residence (JBR)</strong> with a 100% Halal international buffet freshly prepared by <strong>Copthorne Hotel Dubai</strong> executive chefs. Guests enjoy live spinning Tanura folk performances, acoustic lounge sets, and climate-controlled lower salons or open-air starlight decks.
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <Sun className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>Golden Hour Sunset Catamaran Sails</span>
                        </h3>
                        <p>
                          Departing daily at 17:00, our sunset twilight sail is engineered for wave-steady panoramic photography as the Arabian Gulf sky turns amber behind Palm Jumeirah. Families, couples, and photography enthusiasts unwind across wide bow trampolines and shaded flybridge lounges with artisan savory canapés and handcrafted chilled mocktails.
                        </p>
                      </div>
                    </article>

                    <article className="pt-6 lg:pt-0 lg:pl-8 space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <Anchor className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>Private Yacht Charters & Corporate Event Buyouts (With or Without Food)</span>
                        </h3>
                        <p>
                          Whether organizing a 15-guest sunset proposal, a 60-guest birthday celebration, or a 180-guest corporate product launch, Celeste Holidays offers transparent hourly charter pricing with flexible catering options—book cruising-only yacht rentals (without food) or full-service event packages featuring live charcoal flybridge BBQ grills and audiovisual setups.
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>DTCM-Certified Holiday Homes & Multi-Attraction Combo Passes</span>
                        </h3>
                        <p>
                          Pair your evening cruise with curated waterfront apartments on Palm Jumeirah and Dubai Marina, or save up to 25% by bundling your <strong>Dubai Marina Dinner Cruise</strong> with a Premium Red Dunes Desert Safari and Burj Khalifa city tour through our instant-confirmation combo passes.
                        </p>
                      </div>

                      <div className="pt-3 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => navigateTab('experiences')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer"
                        >
                          <span className="text-white">Browse All Cruises & Tours</span>
                          <ArrowRight className="w-3.5 h-3.5 text-white" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigateTab('events')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#f4f5f8] hover:bg-slate-200/80 border border-slate-200 text-slate-900 text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer"
                        >
                          <span>Explore Private Yacht Event Packages</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                        </button>
                      </div>
                    </article>
                  </div>
                </div>
              </section>

              {/* 2. Onboard Decks & Culinary Packages Compared */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-200 space-y-6">
                  <div className="max-w-3xl space-y-1.5 pb-4 border-b border-slate-200">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
                      <UtensilsCrossed className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                      <span>Culinary & Seating Architecture</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                      Onboard Decks & Dining Options Compared
                    </h2>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Every Celeste Holidays cruise vessel features distinct seating tiers and Copthorne Hotel 5-star Halal dining setups tailored to family comfort, panoramic sightseeing, or private hosting.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    <div className="pb-5 md:pb-0 md:pr-6 space-y-2.5">
                      <Ship className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
                      <h3 className="text-sm font-semibold text-slate-900">AC Panorama Main Deck</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Floor-to-ceiling tempered glass windows inside a climate-controlled dining salon—ideal for families, seniors, and direct buffet access during summer or breezy evenings.
                      </p>
                      <div className="pt-1 space-y-1.5 text-[11px] text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Direct access to 5-star Copthorne buffet line</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Close-up stage view for live Tanura performance</span>
                        </div>
                      </div>
                    </div>

                    <div className="py-5 md:py-0 md:px-6 space-y-2.5">
                      <Sun className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
                      <h3 className="text-sm font-semibold text-slate-900">360° Upper Open Sky Deck</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Elevated open-air observation lounge with unobstructed 360-degree skyline lines toward Ain Dubai, JBR high-rises, and Dubai Harbour Marina lights.
                      </p>
                      <div className="pt-1 space-y-1.5 text-[11px] text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Reserved upper-deck table & table-side drinks service</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Prime unobstructed photography angles past Ain Dubai</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-5 md:pt-0 md:pl-6 space-y-2.5">
                      <Award className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
                      <h3 className="text-sm font-semibold text-slate-900">Private Event & BBQ Charters</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Full-vessel exclusive buyouts from 2 to 200 guests with custom departure slots, choice of cruising-only hourly rates or live charcoal BBQ grilling onboard.
                      </p>
                      <div className="pt-1 space-y-1.5 text-[11px] text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>With food (5-star buffet / BBQ) or without food rates</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Halal, Vegetarian, Vegan & custom Jain menus available</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 3. Dubai Harbour Marina Gate 1 Berth Slip 14 Boarding & Route Guide */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-200">
                  <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 items-start">
                    <div className="pb-6 lg:pb-0 lg:pr-8 space-y-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
                        <MapPin className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <span>Verified Departure Pier · Local Port Guide</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                        Dubai Harbour Marina Gate 1, Berth Slip 14 Boarding & Route Guide
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Skip congested traffic along JBR Walk—our fleet departs directly from <strong>Dubai Harbour Marina, Gate 1, Berth Slip 14</strong>, positioned right at the mouth of the Arabian Gulf between Palm Jumeirah and Bluewaters Island.
                      </p>

                      <div className="space-y-2.5 text-xs text-slate-700 pt-1">
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                          <div>
                            <strong>Valet Parking & Taxi Drop-Off:</strong> Direct Uber/Careem drop-off and valet kiosk at Dubai Harbour Gate 1 with step-free wide gangway access to Slip 14.
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                          <div>
                            <strong>Iconic Sightseeing Corridor:</strong> Smooth twin-hull navigation past Dubai Marina Canal towers, JBR Beachfront, Ain Dubai Ferris Wheel, and Palm Jumeirah crescent.
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                          <div>
                            <strong>DTCM & DMCA Maritime Safety:</strong> All commercial hulls are inspected by Dubai Maritime City Authority with lifejackets, Coast Guard manifest registration, and insured crew.
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-6 lg:pt-0 lg:pl-8 space-y-4">
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                          <Navigation className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>Harbour Coordinates & Daily Departure Schedule</span>
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Arrive 15–20 minutes prior to your selected departure slot with your QR digital boarding pass ready for instant dock check-in.
                        </p>
                      </div>

                      <div className="bg-[#f4f5f8] px-4 rounded-[8px] border border-slate-200 divide-y divide-slate-200 text-xs">
                        <div className="py-2.5 flex justify-between text-slate-600">
                          <span>Primary Pier Address</span>
                          <span className="font-semibold text-slate-900">Dubai Harbour, Gate 1, Slip 14</span>
                        </div>
                        <div className="py-2.5 flex justify-between text-slate-600">
                          <span>GPS Coordinates</span>
                          <span className="font-mono font-semibold text-slate-900">25.0934° N, 55.1432° E</span>
                        </div>
                        <div className="py-2.5 flex justify-between text-slate-600">
                          <span>Sunset Cruise Boarding</span>
                          <span className="font-semibold text-[#00388f]">16:45 (Sails 17:00 – 19:00)</span>
                        </div>
                        <div className="py-2.5 flex justify-between text-slate-600">
                          <span>Dinner Cruise Boarding</span>
                          <span className="font-semibold text-[#00388f]">19:45 (Sails 20:00 – 22:00)</span>
                        </div>
                        <div className="py-2.5 flex justify-between text-slate-600">
                          <span>Reservations Desk</span>
                          <span className="font-semibold text-slate-900">
                            {whiteLabel.supportPhone || '+971 55 932 3853'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Licensed by DET (884920-DXB) & Dubai Maritime Authority</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => navigateTab('contact')}
                          className="text-[#00388f] font-semibold hover:underline cursor-pointer"
                        >
                          View Pier Directions & Contact
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* 4. Homepage Frequently Asked Questions (Matching FAQPage Schema.org) */}
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-white rounded-[24px] p-6 sm:p-8 border border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
                    <div className="max-w-3xl space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
                        <HelpCircle className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <span>Traveler Answers</span>
                      </div>
                      <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                        Frequently Asked Questions About Dubai Cruises & Yacht Charters
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Key information on 5-star Copthorne catering, Dubai Harbour Slip 14 boarding, private charter pricing, and 24-hour free cancellation.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTab('faqs')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#f4f5f8] hover:bg-slate-200/80 border border-slate-200 text-xs font-semibold text-[#00388f] transition-colors duration-150 ease-out whitespace-nowrap cursor-pointer"
                    >
                      <span>View All FAQs</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-200 border-t border-slate-200">
                    {homeFaqItems.map((item, idx) => {
                      const isOpen = openHomeFaqIndex === idx;
                      return (
                        <div key={idx} className="py-3.5">
                          <button
                            type="button"
                            onClick={() => setOpenHomeFaqIndex(isOpen ? null : idx)}
                            className="w-full flex items-center justify-between text-left gap-4 font-semibold text-sm text-slate-900 hover:text-[#00388f] transition-colors duration-150 ease-out cursor-pointer"
                            aria-expanded={isOpen}
                          >
                            <span>{item.q}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                                isOpen ? 'rotate-180 text-[#00388f]' : ''
                              }`}
                              strokeWidth={1.75}
                            />
                          </button>
                          {isOpen && (
                            <p className="mt-2.5 text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-4xl">
                              {item.a}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          )}

      {/* DEDICATED EXPERIENCES PAGE HERO HEADER */}
      {activeNavTab === 'experiences' && (
        <>
          <StorefrontBreadcrumb
            className="bg-white"
            backLabel="Home"
            onBack={() => navigateTab('home')}
            items={[
              { label: 'Home', onClick: () => navigateTab('home') },
              { label: 'Experiences' },
            ]}
          />
          <div className="bg-gradient-to-b from-[#eef4ff] to-white border-b border-blue-100 py-8 sm:py-14">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e8f0fe] text-[#0047b3] text-xs font-bold border border-blue-200">
                <Compass className="w-3.5 h-3.5 text-[#0047b3]" />
                <span>Celeste Luxury Maritime & Excursion Portfolio</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black text-slate-800 tracking-tight font-display">
                All Dubai Luxury Experiences
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Choose from our premier fleet of 5-star dinner cruises, golden hour sunset catamaran voyages, private yacht charters, and waterfront holiday villas. Click any experience card below to open its dedicated page with packages, inclusions, transparent pricing, and instant booking options.
              </p>

              {/* Feature Highlights */}
              <div className="pt-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700">
                <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-slate-200 shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>100% Halal Copthorne 5-Star Dining</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-slate-200 shadow-2xs">
                  <MapPin className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>Dubai Harbour Berth Slip 14 Gate 1</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-slate-200 shadow-2xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>Free 24h Cancellation</span>
                </div>
                <div className="flex items-center gap-2 bg-white px-3.5 py-2 rounded-full border border-slate-200 shadow-2xs">
                  <QrCode className="w-3.5 h-3.5 text-[#0047b3]" />
                  <span>Instant QR Boarding Pass</span>
                </div>
              </div>
            </div>
            </div>
          </div>
        </>
      )}

      {/* ALL CATEGORY CARDS SECTION ON EXPERIENCES PAGE */}
      {activeNavTab === 'experiences' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4">
          <div className="border-b border-slate-200 pb-4 mb-6">
            <span className="text-[#0047b3] font-bold text-xs uppercase tracking-widest font-mono">
              Category Directory
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 font-display mt-0.5">
              Select an Experience Category
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Click any category card to view its dedicated experience page with packages, inclusions, and live booking calendar.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {experienceCategories
              .filter((cat) => cat.active)
              .map((cat) => {
                const matchingProducts = products.filter(
                  (p) =>
                    p.active &&
                    (p.category.toLowerCase() === cat.name.toLowerCase() ||
                      p.title.toLowerCase().includes(cat.name.toLowerCase()) ||
                      cat.name.toLowerCase().includes(p.category.toLowerCase()))
                );
                const relatedCount = matchingProducts.length;
                const allPrices = matchingProducts
                  .flatMap((p) => p.packages.map((pkg) => pkg.pricing.adult))
                  .filter((price) => price > 0);
                const lowestPrice = allPrices.length > 0 ? Math.min(...allPrices) : null;

                return (
                  <div
                    key={cat.id}
                    onClick={() => {
                      if (cat.slug === 'holiday-packages' || cat.name.toLowerCase().includes('holiday package')) {
                        if (onNavigate && holidayPackages.length > 0) {
                          onNavigate(`package/${holidayPackages[0].id}`);
                          return;
                        }
                      }
                      setSelectedCategory(cat.name);
                      document.getElementById('experiences-grid')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group bg-white rounded-xl overflow-hidden border border-slate-200/90 shadow-2xs hover:shadow-md hover:border-[#0047b3]/40 transition-all duration-300 cursor-pointer flex flex-col justify-between"
                  >
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                      <img
                        src={cat.thumbnail}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = yachtMarinaImg;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out filter brightness-[1.03]"
                      />
                      {cat.badgeText && (
                        <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-bold rounded-[6px] bg-white text-slate-900 border border-slate-200">
                          {cat.badgeText}
                        </span>
                      )}

                      <div className="absolute top-3 right-3 w-7 h-7 rounded-[8px] bg-white border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-[#0047b3] group-hover:text-white group-hover:border-[#0047b3] transition-colors">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    <div className="p-4 bg-white flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#0047b3] font-bold mb-1">
                          <span>
                            {relatedCount > 0
                              ? `${relatedCount} ${cat.itemLabel || 'Listing'}${relatedCount > 1 ? 's' : ''}`
                              : cat.itemLabel || 'Portfolio'}
                          </span>
                          <span className="text-slate-400 font-normal truncate">
                            {cat.categoryType || 'Curated Collection'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0047b3] transition-colors leading-snug">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                          {cat.tagline || cat.description || 'Curated excursions, attractions, and private charters.'}
                        </p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">
                          {lowestPrice !== null ? (
                            <>
                              From <span className="font-bold text-[#0047b3] font-mono">AED {lowestPrice}</span>
                            </>
                          ) : (
                            <span className="font-semibold text-slate-500">New Collection</span>
                          )}
                        </span>
                        <span className="text-[#0047b3] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                          <span>View {cat.itemLabel ? `${cat.itemLabel}s` : 'Packages'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* 4. CATEGORY SELECTOR & SEARCH BAR (ONLY ON EXPERIENCES PAGE - PRODUCTS REMOVED FROM HOME) */}
      {activeNavTab === 'experiences' && (
        <>
        <section id="experiences-grid" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <span className="text-[#0047b3] font-bold text-xs uppercase tracking-widest font-mono">
              Curated Dubai Collections
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-800 font-display mt-1">
              Handcrafted Experiences & Tours
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select your preferred experience to view luxury packages, transparent tier pricing, and instant live availability.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search excursions, cruise, yacht..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#f8fafc] rounded-full pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 border border-slate-300 focus:border-[#0047b3] focus:ring-2 focus:ring-[#0047b3]/20 focus:outline-none transition-all shadow-2xs"
            />
          </div>
        </div>

        {/* Category Pills (Material Design 3 Filter Chips) */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            const count = cat.id === 'All'
              ? products.filter((p) => p.active).length
              : cat.id === 'Holiday Homes'
              ? holidayHomes.length
              : products.filter((p) => p.active && p.category === cat.id).length;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer active:scale-95 ${
                  isSelected
                    ? 'bg-[#0047b3] text-white font-bold shadow-xs border border-[#0047b3]'
                    : 'bg-white text-slate-700 hover:text-[#0047b3] hover:bg-slate-50 border border-slate-300/80 shadow-2xs'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-[#0047b3]'}`} />
                <span>{cat.label}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700 font-bold'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. EXPERIENCES CATALOG GRID (CLEAN WHITE CARDS & ROYAL BLUE ACCENTS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {selectedCategory === 'Holiday Homes' ? (
          // Holiday Homes showcase
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {holidayHomes.map((home) => (
              <div
                key={home.id}
                className="bg-white border border-slate-200 rounded-[12px] overflow-hidden hover:border-[#0047b3]/50 transition-colors flex flex-col justify-between group"
              >
                <div>
                  {/* Clean Property Photo - Bright & Clear */}
                  <div className="relative h-56 overflow-hidden bg-slate-100">
                    <img
                      src={home.images[0] || downtownSkylineImg}
                      alt={home.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-[1.05] contrast-[1.02] saturate-105"
                    />
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0047b3] uppercase tracking-wider text-[11px]">
                        {home.propertyType}
                      </span>
                      <span className="text-slate-500 text-xs flex items-center gap-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[140px]">{home.location}</span>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-800 group-hover:text-[#0047b3] transition-colors leading-snug">
                      {home.name}
                    </h3>

                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{home.bedrooms} Bedrooms</span>
                      <span>·</span>
                      <span>{home.bathrooms} Baths</span>
                      <span>·</span>
                      <span>Up to {home.maxAdults} Guests</span>
                    </div>

                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {home.amenities.slice(0, 3).map((a, i) => (
                        <span key={i} className="text-[10px] text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          {a}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-5 pt-0 border-t border-slate-100 mt-auto">
                  <div className="flex items-center justify-between pt-4">
                    <div>
                      <span className="text-[10px] text-slate-400 uppercase font-medium block">Nightly Rate</span>
                      <div className="text-xl font-bold text-[#0047b3] tabular-nums">
                        AED {home.nightlyRateAED} <span className="text-xs text-slate-500 font-normal">/ night</span>
                      </div>
                    </div>
                    <a
                      href={`tel:${whiteLabel.supportPhone}`}
                      className="px-6 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs hover:shadow active:scale-95 transition cursor-pointer"
                    >
                      Inquire Suite
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Marine & Excursions Grid
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const startingPrice = product.packages.length > 0
                ? Math.min(...product.packages.map((p) => p.pricing.adult))
                : 0;
              const hasCruiseDecks = product.packages.some((p) => !!p.deck);

              return (
                <div
                  key={product.id}
                  onClick={() => openProductDetails(product)}
                  className="bg-white border border-slate-200 rounded-[12px] overflow-hidden hover:border-[#0047b3]/50 transition-colors flex flex-col justify-between group cursor-pointer"
                >
                  <div>
                    {/* Clean Tour Image - Brightened & Clear */}
                    <div className="relative h-56 overflow-hidden bg-slate-100">
                      <img
                        src={product.heroImage}
                        alt={product.title}
                        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 filter brightness-[1.05] contrast-[1.02] saturate-105 ${
                          product.isSoldOut ? 'grayscale contrast-125 opacity-70' : ''
                        }`}
                        loading="lazy"
                      />
                      {product.isSoldOut && (
                        <div className="absolute top-3 left-3 px-2.5 py-1 bg-rose-600 text-white rounded-[6px] text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                          <span>SOLD OUT</span>
                        </div>
                      )}
                    </div>

                    {/* Content Details Below Image with Crisp Typography */}
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0047b3] uppercase tracking-wider text-[11px]">
                          {product.category}
                        </span>
                        <span className="text-slate-500 text-xs flex items-center gap-1 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{product.duration}</span>
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-800 group-hover:text-[#0047b3] transition-colors leading-snug">
                        {product.title}
                      </h3>

                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-normal">
                        {product.shortDescription}
                      </p>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{product.location}</span>
                      </div>

                      {/* AC Main Deck / Upper Deck tag if cruise */}
                      {hasCruiseDecks && (
                        <div className="pt-0.5">
                          <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#0047b3] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                            <span>AC Main Deck & Upper Open Deck</span>
                          </div>
                        </div>
                      )}

                      {/* Package Tiers Preview Chips */}
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {product.packages.slice(0, 3).map((pkg) => (
                          <span
                            key={pkg.id}
                            className="text-[10px] font-medium bg-slate-50 text-slate-700 px-2 py-0.5 rounded border border-slate-200"
                          >
                            {pkg.name.replace(/\s*\(.*\)/, '')}: AED {pkg.pricing.adult}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pricing & CTA Footer */}
                  <div className="p-5 pt-0 border-t border-slate-100 mt-auto">
                    <div className="flex items-center justify-between pt-4">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider font-medium block">
                          From (Adult)
                        </span>
                        <div className="text-xl font-bold text-[#0047b3] tabular-nums">
                          AED {startingPrice} <span className="text-xs text-slate-500 font-normal">/ person</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {product.isSoldOut ? (
                          <button
                            type="button"
                            disabled
                            className="px-5 py-2.5 rounded-full bg-slate-100 text-slate-400 font-bold text-xs cursor-not-allowed border border-slate-200"
                          >
                            Sold Out
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openProductDetails(product);
                            }}
                            className="px-6 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs hover:shadow active:scale-[0.98] transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <span className="text-white">View Packages & Book</span>
                            <ArrowRight className="w-3.5 h-3.5 text-white" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-3">
                <Compass className="w-8 h-8 text-slate-300 mx-auto" strokeWidth={1.75} />
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-slate-800">
                    No experiences listed under &ldquo;{selectedCategory}&rdquo; yet
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    New products and attractions for this category will appear here as soon as they are published.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition-all cursor-pointer"
                >
                  <span>View All Experiences</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      </>
      )}
      {activeNavTab === 'experiences' && (
        <section id="why-celeste" className="bg-white border-y border-slate-200 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-[#0047b3] font-bold text-xs uppercase tracking-widest font-mono">
                The Celeste Standard
              </span>
              <h2 className="text-3xl font-black text-slate-800 font-display">
                Why Book Directly With Celeste Holidays
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                We own and operate premier marine vessels and luxury Dubai excursions, guaranteeing top-tier safety, transparent pricing, and 5-star service.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                  <ShieldCheck className="w-6 h-6 text-[#0047b3]" />
                </div>
                <h3 className="font-bold text-slate-800 text-base">DTCM Licensed Fleet</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Full compliance with Dubai Department of Economy & Tourism regulations, marine coast guard permits, and passenger liability insurance.
                </p>
              </div>

              <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                  <Award className="w-6 h-6 text-[#0047b3]" />
                </div>
                <h3 className="font-bold text-slate-800 text-base">Direct Operator Rates</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  No third-party marketplace surcharges or hidden desk fees. What you see is the true direct operator price in AED.
                </p>
              </div>

              <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                  <Clock className="w-6 h-6 text-[#0047b3]" />
                </div>
                <h3 className="font-bold text-slate-800 text-base">Flexible 24h Cancellation</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Plans change — cancel or reschedule any standard scheduled cruise up to 24 hours prior with 100% money-back guarantee.
                </p>
              </div>

              <div className="bg-white p-6 rounded-[12px] border border-slate-200 hover:border-[#0047b3]/40 transition-colors space-y-3">
                <div className="w-11 h-11 rounded-[8px] bg-blue-50 border border-blue-100 text-[#0047b3] flex items-center justify-center font-bold">
                  <MessageSquare className="w-6 h-6 text-[#0047b3]" />
                </div>
                <h3 className="font-bold text-slate-800 text-base">24/7 Dedicated Concierge</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Our hospitality crew assists with dietary needs, yacht boarding berths, private hotel transfers, and celebration setups.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. VERIFIED GUEST TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-[#0047b3] font-bold text-xs uppercase tracking-widest font-mono">
            Guest Testimonials
          </span>
          <h2 className="text-3xl font-black text-slate-900 font-display">
            Loved By Over 40,000 Luxury Travelers
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-[12px] p-6 space-y-4">
            <div className="flex items-center gap-1 text-[#0047b3]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#0047b3]" />
              ))}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed italic">
              "The Lotus Megayacht dinner cruise was the highlight of our Dubai trip. The views of Ain Dubai and the food stations were top tier. Instant QR boarding pass worked seamlessly at Marina Berth 7."
            </p>
            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Alexander von Berg</span>
              <span className="text-slate-500 font-mono">Frankfurt, Germany</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-1 text-[#0047b3]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#0047b3]" />
              ))}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed italic">
              "Chartered the 64ft Sunseeker for my partner's birthday. The captain and crew were attentive, provided cold drinks and fresh towels, and took gorgeous sunset photos near Burj Al Arab."
            </p>
            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Sophie Kensington</span>
              <span className="text-slate-500 font-mono">London, UK</span>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-1 text-[#0047b3]">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#0047b3]" />
              ))}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed italic">
              "Our full day Dubai city tour with private luxury van transfer was impeccably arranged. The tour leader had deep historical knowledge and arranged skip-the-line Burj Khalifa entry."
            </p>
            <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Tariq & Reem Al Qasimi</span>
              <span className="text-slate-500 font-mono">Abu Dhabi, UAE</span>
            </div>
          </div>
        </div>
      </section>

      {/* 8. BESPOKE YACHT CHARTER & EVENT INQUIRY BANNER */}
      {activeNavTab === 'home' && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="relative rounded-[12px] overflow-hidden bg-white border border-slate-200 p-8 sm:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-blue-50 text-[#0047b3] text-xs font-bold uppercase tracking-wide border border-blue-200">
                  <Anchor className="w-3.5 h-3.5" />
                  <span>Private Charter & Corporate Delegations</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-black text-slate-900 font-display">
                  Planning A Private Yacht Event Or VIP Excursion?
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
                  Our maritime concierge arranges bespoke itineraries, customized onboard gourmet dining, live DJs, and luxury private transfers for groups from 2 to 200 guests.
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-[#0047b3] pt-2">
                  <span>✓ Custom Yacht Branding</span>
                  <span>✓ Gourmet Live BBQ</span>
                  <span>✓ Water Toys & Jetskis</span>
                </div>
              </div>

              <form onSubmit={handleCharterSubmit} className="bg-[#f8fafc] border border-slate-200 p-6 rounded-[12px] space-y-3">
                <h3 className="font-bold text-slate-900 text-sm">Request Bespoke Charter Proposal</h3>
                {charterInquirySent ? (
                  <MuiAlert severity="success" title="Proposal Request Received" dense>
                    Thank you! Our private charter director will contact you via WhatsApp within 15 minutes.
                  </MuiAlert>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <input
                        type="text"
                        placeholder="Your Name"
                        required
                        value={charterName}
                        onChange={(e) => setCharterName(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-[#0047b3]"
                      />
                      <input
                        type="tel"
                        placeholder="Phone / WhatsApp (+971 ...)"
                        required
                        value={charterPhone}
                        onChange={(e) => setCharterPhone(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono focus:outline-none focus:border-[#0047b3]"
                      />
                    </div>
                    <input
                      type="email"
                      placeholder="Corporate / Personal Email"
                      required
                      value={charterEmail}
                      onChange={(e) => setCharterEmail(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                    />
                    <textarea
                      placeholder="Event details: date, guest count, preferences..."
                      rows={2}
                      value={charterNotes}
                      onChange={(e) => setCharterNotes(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#0047b3]"
                    />
                    <button
                      type="submit"
                      className="w-full py-3 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-md transition cursor-pointer active:scale-95"
                    >
                      <span className="text-white font-bold">Submit Private Charter Request</span>
                    </button>
                  </>
                )}
              </form>
            </div>
          </div>
        </section>
      )}

      </>
      )}

      {/* 9. LUXURY CONSUMER FOOTER */}
      <footer className="bg-white border-t border-slate-200 text-slate-600 text-xs py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Col 1: Identity */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm bg-[#0047b3]"
                >
                  <Compass className="w-4 h-4 text-white" />
                </div>
                <span className="font-extrabold text-[#0047b3] text-base tracking-wider uppercase font-display">
                  {whiteLabel.portalName || 'Celeste Holidays LLC'}
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-relaxed">
                {whiteLabel.tagline || 'Dubai Marina premier luxury marine excursions, sunset yacht tours, 5-star megayacht dinners, and curated emirate discovery.'}
              </p>
              <div className="text-[10px] font-mono text-slate-500 space-y-1">
                <div>{whiteLabel.tradeLicenseDisplay || 'DET Commercial License: 884920-DXB'}</div>
                <div>{whiteLabel.trnDisplay || 'UAE FTA TRN: 100492817200003'}</div>
              </div>
              <a
                href="https://celestecruise.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0047b3] hover:text-[#00388f] underline underline-offset-2 pt-1"
              >
                <span>https://celestecruise.com</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>

            {/* Col 2: Experiences */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-[#0047b3]">
                Signature Excursions
              </h4>
              <ul className="space-y-2 text-[11px] text-slate-600">
                <li><button onClick={() => setSelectedCategory('Sunset Cruise')} className="hover:text-[#0047b3] transition cursor-pointer">Dubai Marina Sunset Cruise</button></li>
                <li><button onClick={() => setSelectedCategory('Dinner Cruise')} className="hover:text-[#0047b3] transition cursor-pointer">5-Star Lotus Dinner Megayacht</button></li>
                <li><button onClick={() => setSelectedCategory('Yacht Tours')} className="hover:text-[#0047b3] transition cursor-pointer">64ft Sunseeker Private Yacht</button></li>
                <li><button onClick={() => setSelectedCategory('City Tours')} className="hover:text-[#0047b3] transition cursor-pointer">Dubai Wonders & Burj Khalifa Tour</button></li>
                <li><button onClick={() => setSelectedCategory('Holiday Homes')} className="hover:text-[#0047b3] transition cursor-pointer">Luxury Waterfront Holiday Suites</button></li>
              </ul>
            </div>

            {/* Col 3: Head Office & Concierge */}
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-[#0047b3]">
                Contact & Dock Berth
              </h4>
              <div className="space-y-2 text-[11px] text-slate-600">
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#0047b3] shrink-0 mt-0.5" />
                  <span>{whiteLabel.headOfficeAddress || 'Level 28, Marina Plaza, Dubai Marina, UAE'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0047b3] shrink-0" />
                  <span>{whiteLabel.supportPhone || '+971 4 399 8812'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#0047b3] shrink-0" />
                  <span>{whiteLabel.supportEmail || 'reservations@celesteholidays.com'}</span>
                </p>
              </div>
            </div>

            {/* Col 4: Corporate & Dedicated Portals */}
            <div className="space-y-3">
              <h4 className="font-bold text-[#0047b3] text-xs uppercase tracking-wider">
                User Portals
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Dedicated portals for guests, travel partners, operations crews, and management.
              </p>
              <ul className="space-y-2 text-[11px]">
                <li>
                  <a
                    href="#/user/portal"
                    className="text-slate-600 hover:text-[#0047b3] font-medium transition flex items-center justify-between"
                  >
                    <span>Guest Bookings & Digital Tickets</span>
                    <span className="text-[10px] text-slate-400">Guest</span>
                  </a>
                </li>
                <li>
                  <a
                    href="#/login/b2b"
                    className="text-slate-600 hover:text-[#0047b3] font-medium transition flex items-center justify-between"
                  >
                    <span>B2B Travel Partner Portal</span>
                    <span className="text-[10px] text-slate-400">Wholesale</span>
                  </a>
                </li>
                <li>
                  <a
                    href="#/register/b2b"
                    className="text-slate-600 hover:text-[#0047b3] font-medium transition flex items-center justify-between"
                  >
                    <span>Travel Agency Registration</span>
                    <span className="text-[10px] text-slate-400">Apply</span>
                  </a>
                </li>
                <li>
                  <a
                    href="#/login/staff"
                    className="text-slate-600 hover:text-[#0047b3] font-medium transition flex items-center justify-between"
                  >
                    <span>Operations & Crew Login</span>
                    <span className="text-[10px] text-slate-400">Staff</span>
                  </a>
                </li>
                <li>
                  <a
                    href="#/login/admin"
                    className="text-[#0047b3] hover:text-[#003b99] font-bold transition flex items-center justify-between"
                  >
                    <span>Administration Console</span>
                    <span className="text-[10px] text-[#0047b3] font-semibold">Admin</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar & Accepted Cards */}
          <div className="pt-8 border-t border-slate-200 flex flex-col gap-4 text-[11px] text-slate-500">
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 font-medium">
                <a
                  href="https://celestecruise.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0047b3] hover:text-[#00388f] hover:underline inline-flex items-center gap-1"
                >
                  <span>celestecruise.com</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <span className="text-slate-300">·</span>
                <a
                  href="#/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTab('privacy-policy');
                  }}
                  className="text-slate-600 hover:text-[#0047b3] transition"
                >
                  Privacy Policy
                </a>
                <span className="text-slate-300">·</span>
                <a
                  href="#/terms-and-conditions"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTab('terms-and-conditions');
                  }}
                  className="text-slate-600 hover:text-[#0047b3] transition"
                >
                  Terms &amp; Conditions
                </a>
                <span className="text-slate-300">·</span>
                <a
                  href="#/return-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTab('return-policy');
                  }}
                  className="text-slate-600 hover:text-[#0047b3] transition"
                >
                  Return Policy
                </a>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-slate-500">
                <span className="flex items-center gap-1 font-mono text-[9px] text-[#0047b3]">
                  <Lock className="w-3 h-3 text-[#0047b3]" /> 256-Bit SSL Encrypted
                </span>
                <span>·</span>
                <span>Visa</span>
                <span>·</span>
                <span>MasterCard</span>
                <span>·</span>
                <span>Apple Pay</span>
                <span>·</span>
                <span>Stripe UAE</span>
              </div>
            </div>

            <div className="text-[10px] text-center sm:text-left text-slate-500">
              © 2026 {whiteLabel.legalEntityName || 'Celeste Holidays LLC'}. All rights reserved. Registered under DTCM Dubai Maritime Authority. Official Website:{' '}
              <a
                href="https://celestecruise.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0047b3] hover:underline font-medium"
              >
                https://celestecruise.com
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* 10. PRODUCT DETAILS & ITINERARY MODAL */}
      {detailsModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl overflow-hidden m3-elevation-3 flex flex-col max-h-[90vh] text-slate-900">
            <div className="relative h-64 sm:h-72 bg-slate-100 shrink-0">
              {Boolean(selectedProduct.heroImage) && (
                <img
                  src={selectedProduct.heroImage}
                  alt={selectedProduct.title}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-black/30" />
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/80 hover:bg-white text-slate-800 transition cursor-pointer shadow-md"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-6 right-6">
                <span className="px-3 py-1 rounded-lg text-xs font-bold bg-[#0047b3] text-white uppercase tracking-wide">
                  {selectedProduct.category}
                </span>
                <h2 className="text-2xl font-black text-white mt-2 font-display">
                  {selectedProduct.title}
                </h2>
                <div className="flex items-center gap-4 text-xs text-slate-200 mt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-200" /> {selectedProduct.duration}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-200" /> {selectedProduct.location}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-600 flex-1">
              <div>
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider mb-2">Overview</h3>
                <p className="leading-relaxed text-slate-700">{selectedProduct.fullOverview}</p>
                <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span>
                    Age Policy: Adult ({selectedAgePolicy.adultAgeRange}) · Child (
                    {selectedAgePolicy.allowChild === false ? 'Not permitted' : selectedAgePolicy.childAgeRange}) · Infant (
                    {selectedAgePolicy.allowInfant === false ? 'Not permitted' : selectedAgePolicy.infantAgeRange})
                  </span>
                  <span className="font-semibold text-[#0047b3]">
                    {selectedAgePolicy.adultCompulsory
                      ? `Adults Compulsory (Min ${selectedMinAdults})`
                      : 'Adults Optional'}
                  </span>
                </div>
              </div>

              {/* Package Comparison Grid */}
              <div className="space-y-3">
                <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Available Packages & Inclusions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {selectedProduct.packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-slate-900 text-sm">{pkg.name}</h4>
                          <span className="text-[10px] text-[#0047b3] font-mono font-bold">Tier</span>
                        </div>
                        <div className="text-xl font-extrabold text-[#0047b3] tabular-nums mt-1">
                          {pkg.pricing.adult} <span className="text-xs text-slate-500 font-normal">AED / Adult ({selectedAgePolicy.adultAgeRange})</span>
                        </div>
                        <span className="text-[10px] text-slate-500 block">
                          Child ({selectedAgePolicy.childAgeRange}):{' '}
                          {selectedAgePolicy.allowChild === false ? 'Not permitted' : `${pkg.pricing.kid} AED`} · Infant ({selectedAgePolicy.infantAgeRange}):{' '}
                          {selectedAgePolicy.allowInfant === false
                            ? 'Not permitted'
                            : pkg.pricing.infant === 0
                              ? 'Free'
                              : `${pkg.pricing.infant} AED`}
                        </span>
                        <div className="pt-3 border-t border-slate-200 space-y-1">
                          {pkg.inclusions.map((inc, i) => (
                            <div key={i} className="text-[10px] text-slate-600 flex items-start gap-1.5">
                              <Check className="w-3 h-3 text-[#0047b3] shrink-0 mt-0.5" />
                              <span>{inc}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openBooking(selectedProduct, pkg)}
                        className="w-full py-2 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs transition cursor-pointer"
                      >
                        Select & Book {pkg.name}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Itinerary Timeline */}
              {selectedProduct.itinerary && selectedProduct.itinerary.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">Detailed Cruise / Tour Itinerary</h3>
                  <div className="space-y-3 border-l-2 border-blue-200 pl-4 ml-2">
                    {selectedProduct.itinerary.map((step, i) => (
                      <div key={i} className="relative space-y-1">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0047b3] absolute -left-[21px] top-1" />
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[#0047b3] font-bold text-[11px]">{step.time}</span>
                          <span className="font-bold text-slate-900 text-xs">{step.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">{step.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Google Maps Meeting Point & Arrival */}
              {selectedProduct.meetingPoint && (
                <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#0047b3]" />
                      <span>Verified Meeting Point & Boarding Berth</span>
                    </h3>
                    {selectedProduct.meetingPoint.googleMapsUrl && (
                      <a
                        href={selectedProduct.meetingPoint.googleMapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#0047b3] font-bold text-[11px] transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open in Google Maps</span>
                      </a>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase">Pier / Location</span>
                      <span className="font-bold text-slate-900">{selectedProduct.meetingPoint.name}</span>
                      <span className="text-slate-600 block text-[11px] mt-0.5">{selectedProduct.meetingPoint.address}</span>
                    </div>

                    {selectedProduct.meetingPoint.landmark && (
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase">Key Landmark</span>
                        <span className="text-slate-700 font-medium">{selectedProduct.meetingPoint.landmark}</span>
                        {selectedProduct.meetingPoint.lat && (
                          <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                            GPS: {selectedProduct.meetingPoint.lat}, {selectedProduct.meetingPoint.lng}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {selectedProduct.meetingPoint.arrivalInstructions && (
                    <div className="p-2.5 bg-white border border-slate-200 rounded-xl text-[11px] text-slate-600 flex items-start gap-2">
                      <Info className="w-4 h-4 text-[#0047b3] shrink-0 mt-0.5" />
                      <span>{selectedProduct.meetingPoint.arrivalInstructions}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Verified Guest Reviews Section */}
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                      <Star className="w-4 h-4 text-[#0047b3] fill-[#0047b3]" />
                      <span>Verified Guest Reviews ({selectedProduct.reviews?.length || 0})</span>
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Average Rating: {selectedProduct.rating || 4.9} / 5.0 from verified booking passes
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setDetailsModalOpen(false);
                      if (onOpenCustomerPortal) {
                        onOpenCustomerPortal();
                      } else {
                        window.location.hash = '#/user/portal';
                      }
                    }}
                    className="text-xs text-[#0047b3] hover:underline font-semibold cursor-pointer"
                  >
                    Write / Manage Reviews
                  </button>
                </div>

                <div className="space-y-2.5">
                  {(selectedProduct.reviews || []).slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{rev.author}</span>
                          {rev.verifiedBooking && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 border border-blue-200 text-[#0047b3]">
                              Verified Guest
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`w-3 h-3 ${
                                idx < rev.rating
                                  ? 'text-[#0047b3] fill-[#0047b3]'
                                  : 'text-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="font-semibold text-slate-800 text-xs">{rev.title}</div>
                      <p className="text-slate-600 text-[11px] leading-relaxed">{rev.comment}</p>
                      <span className="text-[10px] text-slate-400 font-mono block">{rev.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Instant digital voucher with QR boarding pass issued upon payment.
              </span>
              <button
                type="button"
                onClick={() => openBooking(selectedProduct)}
                className="px-6 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-xs transition cursor-pointer"
              >
                Book This Experience
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. INSTANT BOOKING & SECURE GATEWAY CHECKOUT MODAL */}
      {bookingModalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 animate-fadeIn">
          <div className="relative w-full max-w-2xl bg-white border border-slate-200 rounded-[12px] m3-elevation-3 overflow-hidden max-h-[92vh] flex flex-col text-slate-900">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              <div className="min-w-0">
                <span className="text-[10px] uppercase font-bold text-[#0047b3] tracking-wider block">Direct Reservation Desk</span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 line-clamp-1">{selectedProduct.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setBookingModalOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 cursor-pointer shrink-0"
                aria-label="Close reservation dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6 flex-1 text-xs">
              {paymentStep === 'details' && (
                <>
                  {/* Select Package Tier */}
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      1. Select Experience Tier
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {selectedProduct.packages.map((pkg) => (
                        <div
                          key={pkg.id}
                          onClick={() => setSelectedPackage(pkg)}
                          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                            selectedPackage?.id === pkg.id
                              ? 'bg-blue-50/70 border-[#0047b3] shadow-xs'
                              : 'bg-white border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 text-sm">{pkg.name}</span>
                            {selectedPackage?.id === pkg.id && (
                              <CheckCircle2 className="w-4 h-4 text-[#0047b3]" />
                            )}
                          </div>
                          <div className="mt-2 text-[#0047b3] font-extrabold text-base tabular-nums">
                            {pkg.pricing.adult} <span className="text-[11px] font-normal text-slate-500">AED ({selectedAgePolicy.adultAgeRange})</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-1">
                            Child ({selectedAgePolicy.childAgeRange}):{' '}
                            {selectedAgePolicy.allowChild === false ? 'Not permitted' : `${pkg.pricing.kid} AED`} · Infant ({selectedAgePolicy.infantAgeRange}):{' '}
                            {selectedAgePolicy.allowInfant === false
                              ? 'Not permitted'
                              : pkg.pricing.infant === 0
                                ? 'Free'
                                : `${pkg.pricing.infant} AED`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Date & Guests */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                        2. Excursion Date (Calendar Picker)
                      </label>
                      <FareHarbourCalendarPicker
                        selectedDate={bookingDate}
                        onSelectDate={setBookingDate}
                        className="w-full"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                          3. Guests Count
                        </label>
                        <span className="text-[10px] font-semibold text-[#0047b3]">
                          {selectedAgePolicy.adultCompulsory
                            ? `Min ${selectedMinAdults} Adult${selectedMinAdults > 1 ? 's' : ''}`
                            : 'Adults Optional'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-2">
                        <div className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex min-[420px]:block items-center justify-between">
                          <span className="text-[10px] text-slate-500 block truncate">
                            Adults ({selectedAgePolicy.adultAgeRange})
                          </span>
                          <div className="flex items-center justify-between gap-2 min-[420px]:mt-1">
                            <button
                              type="button"
                              disabled={adults <= (kids + infants > 0 ? selectedMinAdults : Math.max(1, selectedMinAdults))}
                              onClick={() => {
                                setBookingError(null);
                                const floor = kids + infants > 0 ? selectedMinAdults : Math.max(1, selectedMinAdults);
                                setAdults(Math.max(floor, adults - 1));
                              }}
                              className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              -
                            </button>
                            <span className="font-bold text-slate-900 tabular-nums">{adults}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setBookingError(null);
                                setAdults(adults + 1);
                              }}
                              className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <div className={`bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex min-[420px]:block items-center justify-between ${selectedAgePolicy.allowChild === false ? 'opacity-60' : ''}`}>
                          <span className="text-[10px] text-slate-500 block truncate">
                            Child ({selectedAgePolicy.childAgeRange})
                          </span>
                          {selectedAgePolicy.allowChild === false ? (
                            <span className="text-[10px] font-semibold text-slate-500 block min-[420px]:mt-1.5">Not permitted</span>
                          ) : (
                            <div className="flex items-center justify-between gap-2 min-[420px]:mt-1">
                              <button
                                type="button"
                                disabled={kids <= (adults + infants === 0 ? 1 : 0)}
                                onClick={() => {
                                  setBookingError(null);
                                  const floor = adults + infants === 0 ? 1 : 0;
                                  setKids(Math.max(floor, kids - 1));
                                }}
                                className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                -
                              </button>
                              <span className="font-bold text-slate-900 tabular-nums">{kids}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingError(null);
                                  setKids(kids + 1);
                                }}
                                className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>

                        <div className={`bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 flex min-[420px]:block items-center justify-between ${selectedAgePolicy.allowInfant === false ? 'opacity-60' : ''}`}>
                          <span className="text-[10px] text-slate-500 block truncate">
                            Infant ({selectedAgePolicy.infantAgeRange})
                          </span>
                          {selectedAgePolicy.allowInfant === false ? (
                            <span className="text-[10px] font-semibold text-slate-500 block min-[420px]:mt-1.5">Not permitted</span>
                          ) : (
                            <div className="flex items-center justify-between gap-2 min-[420px]:mt-1">
                              <button
                                type="button"
                                disabled={infants <= (adults + kids === 0 ? 1 : 0)}
                                onClick={() => {
                                  setBookingError(null);
                                  const floor = adults + kids === 0 ? 1 : 0;
                                  setInfants(Math.max(floor, infants - 1));
                                }}
                                className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                -
                              </button>
                              <span className="font-bold text-slate-900 tabular-nums">{infants}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingError(null);
                                  setInfants(infants + 1);
                                }}
                                className="w-8 h-8 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-[#0047b3] flex items-center justify-center font-bold cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      {selectedAgePolicy.policyNote && (
                        <p className="text-[10px] text-slate-500 mt-2 leading-relaxed">
                          {selectedAgePolicy.policyNote}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Transfer option if applicable */}
                  {selectedProduct.transferOptions && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
                        Optional Transfer Preference
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {selectedProduct.transferOptions.map((opt) => (
                          <div
                            key={opt.type}
                            onClick={() => setTransferType(opt.type)}
                            className={`p-3 rounded-xl border text-xs cursor-pointer transition ${
                              transferType === opt.type
                                ? 'bg-blue-50 border-[#0047b3] text-[#0047b3]'
                                : 'bg-slate-50 border-slate-200 text-slate-600'
                            }`}
                          >
                            <div className="font-bold text-slate-900">{opt.name}</div>
                            <div className="text-[#0047b3] font-semibold tabular-nums mt-1">
                              +{opt.surchargeAED} AED
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Lead Guest Contact Details */}
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      4. Lead Guest & Boarding Pass Details
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Full Passenger Name"
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#0047b3]"
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email for E-Ticket Pass"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#0047b3]"
                        required
                      />
                      <input
                        type="tel"
                        placeholder="WhatsApp Contact (+971 ...)"
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#0047b3] font-mono"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Pickup Hotel / Location (e.g. Atlantis The Palm)"
                        value={hotelPickup}
                        onChange={(e) => setHotelPickup(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#0047b3]"
                      />
                      <input
                        type="text"
                        placeholder="Drop-off Location (e.g. Atlantis or Dubai Mall)"
                        value={hotelDropoff}
                        onChange={(e) => setHotelDropoff(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#0047b3]"
                      />
                    </div>
                  </div>
                </>
              )}

              {paymentStep === 'checkout' && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-slate-600">
                      <span className="shrink-0">Experience:</span>
                      <span className="font-semibold text-slate-900 sm:text-right break-words">{selectedProduct.title}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-slate-600">
                      <span className="shrink-0">Selected Tier:</span>
                      <span className="font-semibold text-[#0047b3]">{selectedPackage?.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-slate-600">
                      <span className="shrink-0">Departure Date:</span>
                      <span className="font-semibold text-slate-900 sm:text-right">
                        {bookingDate} (
                        {[
                          adults > 0 ? `${adults} Adults` : null,
                          kids > 0 ? `${kids} Children` : null,
                          infants > 0 ? `${infants} Infants` : null
                        ].filter(Boolean).join(', ')}
                        )
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-xs text-slate-600">
                      <span className="shrink-0">Lead Passenger:</span>
                      <span className="font-semibold text-slate-900 break-words">{guestName || 'VIP Guest'}</span>
                    </div>
                    <div className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-slate-900">Total Amount Due</span>
                      <span className="text-xl sm:text-2xl font-black text-[#0047b3] tabular-nums">
                        {calculateTotal().total} AED
                      </span>
                    </div>
                  </div>

                  {/* Payment Gateway Box */}
                  <div className="border border-blue-200 bg-blue-50/40 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-[#0047b3]" />
                        <span className="font-bold text-slate-900 text-sm">
                          {activeGateway?.provider || 'Stripe UAE'} Gateway
                        </span>
                      </div>
                      <span className="text-[10px] bg-blue-100 text-[#0047b3] px-2.5 py-0.5 rounded font-mono font-bold">
                        Merchant: {activeGateway?.merchantId.slice(0, 14)}...
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] text-slate-600 block mb-1">Card Number (Simulated Secure Sandbox)</label>
                        <input
                          type="text"
                          readOnly
                          value="•••• •••• •••• 4242"
                          className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 font-mono text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] text-slate-600 block mb-1">Expiry</label>
                          <input
                            type="text"
                            readOnly
                            value="12 / 28"
                            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 font-mono text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-600 block mb-1">CVC</label>
                          <input
                            type="text"
                            readOnly
                            value="•••"
                            className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-slate-900 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5 pt-1">
                      <ShieldCheck className="w-4 h-4 text-[#0047b3]" /> 256-Bit Encrypted 3D Secure · Instant Boarding Confirmation
                    </div>
                  </div>
                </div>
              )}

              {paymentStep === 'success' && completedBooking && (
                <div className="text-center py-6 space-y-5 animate-fadeIn">
                  <div className="w-16 h-16 rounded-full bg-blue-100 text-[#0047b3] mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-900 font-display">Booking Confirmed & Boarding Pass Issued</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Your booking pass has been issued and synced with the Celeste Operations Manifest at Dubai Marina.
                    </p>
                  </div>

                  {/* Digital Boarding Pass */}
                  <div className="max-w-md mx-auto bg-white border border-blue-300 rounded-2xl p-6 text-left space-y-4 shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <div className="text-xs font-bold text-[#0047b3]">{whiteLabel.portalName || 'Celeste Holidays LLC'}</div>
                        <div className="text-[10px] text-slate-500">Electronic Boarding Pass</div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] text-slate-500">Reservation Ref</span>
                        <div className="font-mono text-sm font-extrabold text-slate-900">{completedBooking.id}</div>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="text-slate-900 font-bold">{completedBooking.productTitle}</div>
                      <div className="text-slate-600 text-[11px]">{completedBooking.packageName} · {completedBooking.date}</div>
                      <div className="text-slate-600 text-[11px]">Passenger: {completedBooking.customer.name} ({completedBooking.totalGuests} Guests)</div>
                      <div className="text-[#0047b3] font-bold tabular-nums">Amount Paid: {completedBooking.financials.grossAmountAED} AED</div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                      <div className="font-mono text-[10px] text-slate-500">{completedBooking.barcode}</div>
                      <QrCode className="w-10 h-10 text-[#0047b3]" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {bookingError && paymentStep !== 'success' && (
              <div className="mx-6 mb-3">
                <MuiAlert severity="error" dense onClose={() => setBookingError(null)}>
                  {bookingError}
                </MuiAlert>
              </div>
            )}

            {/* Modal Footer Controls */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {paymentStep === 'details' && (
                <>
                  <div className="text-left flex items-center justify-between sm:block">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Estimated Total</span>
                    <span className="text-xl font-extrabold text-[#0047b3] tabular-nums">
                      {calculateTotal().total} AED
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (validateSelectedGuestPolicy()) {
                        setPaymentStep('checkout');
                      }
                    }}
                    className="min-h-[44px] flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide shadow-xs transition-all cursor-pointer"
                  >
                    Proceed to Payment <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              )}

              {paymentStep === 'checkout' && (
                <>
                  <button
                    type="button"
                    onClick={() => setPaymentStep('details')}
                    className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition cursor-pointer"
                  >
                    Back to Details
                  </button>
                  <button
                    type="button"
                    disabled={isProcessingPayment}
                    onClick={handleConfirmAndPay}
                    className="min-h-[44px] flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isProcessingPayment ? (
                      'Processing 3D Secure...'
                    ) : (
                      <>Pay {calculateTotal().total} AED Now</>
                    )}
                  </button>
                </>
              )}

              {paymentStep === 'success' && (
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className="w-full min-h-[44px] py-3 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition cursor-pointer"
                >
                  Done & Close Boarding Pass
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMBO PACKAGE BOOKING MODAL */}
      {selectedComboForBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-[12px] max-w-xl w-full border border-slate-200 m3-elevation-3 p-4 sm:p-8 space-y-5 sm:space-y-6 animate-scaleUp my-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                  Combo Holiday Package Checkout
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  {selectedComboForBooking.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedComboForBooking.duration} · {selectedComboForBooking.includedProductIds.length} Attractions Bundled
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedComboForBooking(null);
                  setComboConfirmedReservation(null);
                  setComboFormError(null);
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {comboConfirmedReservation ? (
              /* Success / Boarding Pass Screen */
              <div className="space-y-5 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-900">
                    Combo Package Booking Confirmed!
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Your complete holiday package vouchers and digital pass have been generated.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left space-y-2 text-xs">
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Booking Reference:</span>
                    <span className="font-mono font-bold text-slate-900">{comboConfirmedReservation.id}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">First Activity Date:</span>
                    <span className="font-mono font-bold text-slate-900">{comboBookingDate}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Guests:</span>
                    <span className="font-bold text-slate-900">{comboAdults} Adult(s){comboKids > 0 ? `, ${comboKids} Kid(s)` : ''}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Total Paid:</span>
                    <span className="font-mono font-bold text-[#0047b3] text-sm">
                      AED {comboConfirmedReservation.financials.grossAmountAED}
                    </span>
                  </div>
                  <div className="pt-1">
                    <span className="text-slate-500 text-[11px] block">Bundled Experiences:</span>
                    <ul className="mt-1 space-y-1">
                      {selectedComboForBooking.includedProductIds.map((pId) => {
                        const p = products.find((prod) => prod.id === pId);
                        return (
                          <li key={pId} className="flex items-center gap-1.5 font-semibold text-slate-800 text-[11px]">
                            <span className="text-[#0047b3]">✓</span>
                            <span>{p?.title || pId}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedComboForBooking(null);
                    setComboConfirmedReservation(null);
                    setComboFormError(null);
                  }}
                  className="w-full py-3 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition shadow-xs cursor-pointer"
                >
                  Close & View Experiences
                </button>
              </div>
            ) : (
              /* Checkout Form */
              (() => {
                const comboAdultRate = selectedComboForBooking.pricing?.adult ?? selectedComboForBooking.comboPriceAED;
                const comboKidRate = selectedComboForBooking.pricing?.kid ?? Math.round(comboAdultRate * 0.7);
                const comboComputedTotal = comboAdultRate * comboAdults + comboKidRate * comboKids;

                return (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!comboGuestName.trim() || !comboGuestEmail.trim()) {
                    const msg = 'Please enter guest full name and email address.';
                    setComboFormError(msg);
                    notifyError(msg, 'Required Fields');
                    return;
                  }
                  setComboFormError(null);

                  const firstProduct = products.find((p) => p.id === selectedComboForBooking.includedProductIds[0]) || products[0];

                  const res = createReservation({
                    productId: firstProduct.id,
                    productTitle: `[HOLIDAY COMBO] ${selectedComboForBooking.title}`,
                    packageName: `${selectedComboForBooking.title} Bundle Pass`,
                    channel: 'Direct Customer Storefront',
                    date: comboBookingDate,
                    timeSlot: '17:00 (Multi-Tour Schedule)',
                    pax: { adult: comboAdults, kid: comboKids, infant: 0 },
                    totalGuests: comboAdults + comboKids,
                    customer: {
                      name: comboGuestName.trim(),
                      email: comboGuestEmail.trim(),
                      phone: comboGuestPhone.trim() || '+971 50 000 0000',
                      specialRequests: `Combo Pass containing: ${selectedComboForBooking.includedProductIds.join(', ')}`
                    },
                    financials: {
                      grossAmountAED: comboComputedTotal,
                      b2bDiscountAED: 0,
                      commissionAED: 0,
                      netAmountAED: comboComputedTotal
                    },
                    manifestStatus: 'Confirmed',
                    paymentStatus: 'Paid Online'
                  });

                  setComboConfirmedReservation(res);
                  notifySuccess(`Combo reservation ${res.id} confirmed.`, 'Holiday Package Confirmed');
                }}
                className="space-y-4 text-xs"
              >
                {comboFormError && (
                  <MuiAlert severity="error" dense onClose={() => setComboFormError(null)}>
                    {comboFormError}
                  </MuiAlert>
                )}

                {/* Date and Guests */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      First Activity Date
                    </label>
                    <input
                      type="date"
                      required
                      value={comboBookingDate}
                      onChange={(e) => setComboBookingDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Adults (12+ yrs)
                    </label>
                    <select
                      value={comboAdults}
                      onChange={(e) => setComboAdults(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} Adult(s) · AED {comboAdultRate * n}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Kids (3–11 yrs)
                    </label>
                    <select
                      value={comboKids}
                      onChange={(e) => setComboKids(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                    >
                      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} Kid(s){n > 0 ? ` · AED ${comboKidRate * n}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Lead Guest Info */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="font-bold text-slate-800 block">Lead Guest Contact Details</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Full Name"
                      value={comboGuestName}
                      onChange={(e) => setComboGuestName(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email Address"
                      value={comboGuestEmail}
                      onChange={(e) => setComboGuestEmail(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3]"
                    />
                    <input
                      type="tel"
                      placeholder="Phone (+971 ...)"
                      value={comboGuestPhone}
                      onChange={(e) => setComboGuestPhone(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 outline-none focus:border-[#0047b3] font-mono"
                    />
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="bg-purple-50/60 rounded-2xl p-4 border border-purple-100 space-y-1.5">
                  <div className="flex justify-between font-medium text-slate-600">
                    <span>Combo Rate ({comboAdults} Adult):</span>
                    <span className="font-mono">AED {comboAdultRate * comboAdults}</span>
                  </div>
                  {comboKids > 0 && (
                    <div className="flex justify-between font-medium text-slate-600">
                      <span>Combo Rate ({comboKids} Kid):</span>
                      <span className="font-mono">AED {comboKidRate * comboKids}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Total Bundle Savings:</span>
                    <span className="font-mono">Save AED {selectedComboForBooking.savingsAED * comboAdults}</span>
                  </div>
                  <div className="pt-2 border-t border-purple-200/60 flex justify-between items-baseline">
                    <span className="font-bold text-slate-900">Total Amount:</span>
                    <span className="text-xl font-black text-[#0047b3] font-mono">
                      AED {comboComputedTotal}
                    </span>
                  </div>
                </div>

                {/* Submit */}
                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedComboForBooking(null);
                      setComboFormError(null);
                    }}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-full bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                  >
                    <span className="text-white">Confirm & Complete Booking</span>
                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                  </button>
                </div>
              </form>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* 12. FLOATING QUICK ACCESS BADGE TO JUMP BACK TO OPERATIONS CONSOLE */}
      <div className="fixed bottom-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-40">
        <button
          type="button"
          onClick={onOpenAdminPortal || (() => setActiveModule('dashboard'))}
          className="min-h-[40px] flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-[#0047b3] font-bold text-xs shadow-lg transition-all hover:scale-105 cursor-pointer"
          title="Switch to Operations & Super Admin Portal"
        >
          <ShieldCheck className="w-4 h-4 text-[#0047b3] shrink-0" />
          <span className="sm:hidden">Console</span>
          <span className="hidden sm:inline">Operations Console</span>
        </button>
      </div>
    </div>
  );
};
