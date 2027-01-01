import {
  User,
  B2BPartner,
  TravelProduct,
  HolidayHomeRoom,
  HolidayHomeBooking,
  InventoryItem,
  Reservation,
  OTAIntegration,
  PaymentGatewayConfig,
  PartnerApiKey,
  CustomPartnerPriceOverride,
  AuditLog,
  WhiteLabelConfig,
  ExperienceCategory,
  GuestAgePolicy,
  SeasonalPriceRule,
  HolidayPackageCombo,
  EventCategory,
  EventPackage,
  PageSeoSettings,
  HeaderNavigationItem,
  AnnouncementBannerConfig,
  HeroSlideConfig,
  CmsPageSection,
  CmsPage,
  CmsWebsiteContact,
  AccountingTransaction,
  AccountingInvoice,
  ChartOfAccount,
  JournalEntry,
  WhatsAppTemplate,
  WhatsAppDispatchLog,
  WhatsAppDailyCampaignRule
} from '../types';
import dubaiDinnerHeroImg from '../assets/images/dubai_dinner_cruise_hero_1795530688384.jpg';
import dubaiMegayachtHeroImg from '../assets/images/dubai_megayacht_charter_hero_1795530688536.jpg';
import sunsetCatamaranImg from '../assets/images/tour_sunset_catamaran_1793364670852.jpg';
import yachtMarinaImg from '../assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
import downtownSkylineImg from '../assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

const shiftRelativeLocalDate = (offsetDays: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const INITIAL_WHITE_LABEL: WhiteLabelConfig = {
  portalName: 'Celeste Holidays LLC',
  legalEntityName: 'Celeste Holidays Destination Management LLC',
  tagline: 'Luxury Catamaran Cruises, Megayachts & Dubai Excursions',
  logoUrl: '',
  logoTextSize: 'xl',
  logoTextColor: '#0047b3',
  primaryColor: '#0047b3', // Celeste Royal Blue
  accentColor: '#0047b3',  // Celeste Royal Blue
  frontendBgColor: '#ffffff', // Pure Crisp White
  frontendFontColor: '#0f172a', // Slate 900
  frontendHeadingColor: '#0047b3', // Celeste Royal Blue
  adminBgColor: '#f8fafc', // Clean White/Slate
  adminFontColor: '#0f172a', // Slate 900
  adminHeadingColor: '#0047b3', // Celeste Royal Blue
  fontSizeScale: 'normal',
  currency: 'AED',
  supportPhone: '+971 55 932 3853',
  supportEmail: 'reservations@celestecruise.com',
  headOfficeAddress: 'Dubai Harbour Marina, Dubai, UAE',
  tradeLicenseDisplay: 'DTCM License DET-884920 · Dubai Harbour',
  trnDisplay: 'FTA TRN: 100492817200003'
};

export const DEFAULT_CATEGORY_TYPES: string[] = [
  'Cruises & Yachts',
  'Attractions & Theme Parks',
  'Tours & Sightseeing',
  'Desert & Adventure',
  'Water Sports & Marine',
  'Holiday Stays & Villas',
  'Combos & Passes'
];

export const DEFAULT_GUEST_AGE_POLICY: GuestAgePolicy = {
  adultAgeRange: '12+ yrs',
  childAgeRange: '3–11 yrs',
  infantAgeRange: '0–2 yrs',
  adultCompulsory: true,
  minAdults: 1,
  allowChild: true,
  allowInfant: true,
  policyNote: 'At least 1 adult (12+ yrs) is required per booking.'
};

export const INITIAL_EXPERIENCE_CATEGORIES: ExperienceCategory[] = [
  {
    id: 'cat-dinner-cruise',
    name: 'Dinner Cruise',
    slug: 'dinner-cruise',
    categoryType: 'Cruises & Yachts',
    itemLabel: 'Product',
    defaultLocation: 'Dubai Marina Yacht Club Pier 7',
    defaultDuration: '2.5 Hours',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'At least 1 paying adult (12+ yrs) must accompany children and infants on board.'
    },
    description: '5-star international buffet dinner cruise with live Tanura folk dance, saxophone melodies, and starlight views of Dubai Marina & Ain Dubai.',
    thumbnail: dubaiDinnerHeroImg,
    tagline: '5-Star Copthorne Hotel Dining & Live Shows',
    badgeText: 'Most Popular',
    featuredOnHome: true,
    active: true,
    sortOrder: 1
  },
  {
    id: 'cat-sunset-cruise',
    name: 'Sunset Cruise',
    slug: 'sunset-cruise',
    categoryType: 'Cruises & Yachts',
    itemLabel: 'Product',
    defaultLocation: 'Dubai Harbour Marina Gate 2',
    defaultDuration: '2 Hours',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'At least 1 adult (12+ yrs) is required per booking.'
    },
    description: 'Sail through the golden hour twilight along Bluewaters Island, Ain Dubai, and JBR with chilled mocktails and artisan canapés.',
    thumbnail: sunsetCatamaranImg,
    tagline: 'Dubai’s #1 Rated Golden Hour Experience',
    badgeText: 'Scenic Sunset',
    featuredOnHome: true,
    active: true,
    sortOrder: 2
  },
  {
    id: 'cat-yacht-tours',
    name: 'Yacht Tours',
    slug: 'yacht-tours',
    categoryType: 'Cruises & Yachts',
    itemLabel: 'Product',
    defaultLocation: 'Dubai Harbour Superyacht Pier',
    defaultDuration: '3 Hours',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'Charter bookings require at least 1 responsible adult (12+ yrs).'
    },
    description: 'Exclusive private luxury motor yachts and catamarans with licensed captain, crew, live BBQ grill, and custom routes past Atlantis and Burj Al Arab.',
    thumbnail: dubaiMegayachtHeroImg,
    tagline: 'Private VIP Yacht Charters at Dubai Harbour',
    badgeText: 'VIP Exclusive',
    featuredOnHome: true,
    active: true,
    sortOrder: 3
  },
  {
    id: 'cat-holiday-homes',
    name: 'Holiday Homes',
    slug: 'holiday-homes',
    categoryType: 'Holiday Stays & Villas',
    itemLabel: 'Product',
    defaultLocation: 'Palm Jumeirah Crescent, Dubai',
    defaultDuration: 'Per Night',
    agePolicy: {
      adultAgeRange: '18+ yrs',
      childAgeRange: '3–17 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'At least 1 adult (18+ yrs) required at check-in with valid Emirates ID or Passport.'
    },
    description: 'Curated DTCM-certified waterfront sky penthouses and luxury beachfront villas on Palm Jumeirah with private plunge pools and concierge.',
    thumbnail: yachtMarinaImg,
    tagline: 'Waterfront Penthouses & Villas on Palm Jumeirah',
    badgeText: 'Luxury Stays',
    featuredOnHome: true,
    active: true,
    sortOrder: 4
  },
  {
    id: 'cat-city-tours',
    name: 'City Tours',
    slug: 'city-tours',
    categoryType: 'Tours & Sightseeing',
    itemLabel: 'Attraction',
    defaultLocation: 'Downtown Dubai & Burj Khalifa District',
    defaultDuration: '4 Hours',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'At least 1 adult (12+ yrs) is required for guided city tour bookings.'
    },
    description: 'Comprehensive guided tours of Dubai covering Burj Khalifa, Old Dubai gold and spice souks, the Dubai Frame, and Palm Jumeirah.',
    thumbnail: downtownSkylineImg,
    tagline: 'Heritage Souks & Modern Architectural Marvels',
    badgeText: 'Guided Tour',
    featuredOnHome: false,
    active: true,
    sortOrder: 5
  },
  {
    id: 'cat-desert-safari',
    name: 'Desert Safari',
    slug: 'desert-safari',
    categoryType: 'Desert & Adventure',
    itemLabel: 'Attraction',
    defaultLocation: 'Lahbab Red Dunes Conservation Reserve',
    defaultDuration: '6 Hours',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: false,
      policyNote: 'At least 1 adult (12+ yrs) required. Infants under 3 yrs are not permitted on dune bashing vehicles.'
    },
    description: 'Red sand dune bashing, sunset photo stop, camel riding, sandboarding, and authentic Bedouin desert camp with live BBQ buffet.',
    thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=900&auto=format&fit=crop&q=80',
    tagline: 'Arabian Dunes & Starlit Bedouin Camp',
    badgeText: 'Desert Adventure',
    featuredOnHome: false,
    active: true,
    sortOrder: 6
  },
  {
    id: 'cat-jetski-hourly',
    name: 'Jetski Hourly Yacht',
    slug: 'jetski-hourly-yacht',
    categoryType: 'Water Sports & Marine',
    itemLabel: 'Attraction',
    defaultLocation: 'Umm Suqeim Fishing Harbour',
    defaultDuration: '60 Minutes',
    agePolicy: {
      adultAgeRange: '16+ yrs',
      childAgeRange: '8–15 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: false,
      policyNote: 'Minimum 1 adult (16+ yrs) required to operate watercraft; infants are not permitted.'
    },
    description: 'High-speed Yamaha jetski rentals and hourly sport boat rentals around Burj Al Arab and Dubai Harbour with certified instructors.',
    thumbnail: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=900&auto=format&fit=crop&q=80',
    tagline: 'Adrenaline Water Sports & Jetski Runs',
    badgeText: 'Thrill Seekers',
    featuredOnHome: false,
    active: true,
    sortOrder: 7
  },
  {
    id: 'cat-holiday-packages',
    name: 'Holiday Packages',
    slug: 'holiday-packages',
    categoryType: 'Combos & Passes',
    itemLabel: 'Product',
    defaultLocation: 'Dubai Marina & Downtown Hub',
    defaultDuration: '2 Days / Multi-Pass',
    agePolicy: {
      adultAgeRange: '12+ yrs',
      childAgeRange: '3–11 yrs',
      infantAgeRange: '0–2 yrs',
      adultCompulsory: true,
      minAdults: 1,
      allowChild: true,
      allowInfant: true,
      policyNote: 'At least 1 adult (12+ yrs) is required per multi-day holiday package booking.'
    },
    description: 'All-inclusive multi-day holiday packages and combo passes bundling luxury dinner cruises, sunset catamarans, desert safaris, and city tours with up to 35% savings.',
    thumbnail: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&auto=format&fit=crop&q=80',
    tagline: 'Multi-Activity Combo Passes & Vacation Bundles',
    badgeText: 'Best Value',
    featuredOnHome: true,
    active: true,
    sortOrder: 8
  }
];

export const INITIAL_CATEGORIES: string[] = INITIAL_EXPERIENCE_CATEGORIES.map((c) => c.name);

export const INITIAL_SEASONAL_RULES: SeasonalPriceRule[] = [
  {
    id: 'rule-summer-saver',
    name: '☀️ Dubai Summer Sunshine Saver (June – Sept)',
    targetType: 'all',
    ruleType: 'seasonal_months',
    months: [6, 7, 8, 9], // June, July, August, September
    years: [2024, 2025, 2026, 2027, 2028, 2029],
    adjustmentType: 'percentage',
    adjustmentPercentage: -20, // 20% off summer promo
    labelBadge: '☀️ Summer Saver · 20% Off',
    active: true,
    createdAt: '2026-05-01'
  },
  {
    id: 'rule-winter-peak',
    name: '❄️ Winter High Season & Golden Sunset Peak (Nov – March)',
    targetType: 'all',
    ruleType: 'seasonal_months',
    months: [11, 12, 1, 2, 3], // Nov, Dec, Jan, Feb, March
    years: [2024, 2025, 2026, 2027, 2028, 2029],
    adjustmentType: 'percentage',
    adjustmentPercentage: 25, // 25% peak premium
    labelBadge: '❄️ Winter Peak Season · +25%',
    active: true,
    createdAt: '2026-10-01'
  },
  {
    id: 'rule-nye-gala',
    name: '🎆 New Year Eve Midnight Fireworks Gala (Dec 31)',
    targetType: 'category',
    targetCategory: 'Dinner Cruise',
    ruleType: 'specific_dates',
    specificDates: ['2025-12-31', '2026-12-31', '2027-12-31', '2028-12-31'],
    adjustmentType: 'fixed_override',
    fixedAdultPrice: 650,
    fixedKidPrice: 420,
    fixedInfantPrice: 0,
    labelBadge: '🎆 NYE Starlight Fireworks Gala Rate',
    active: true,
    createdAt: '2026-11-01'
  },
  {
    id: 'rule-uae-national-day',
    name: '🇦🇪 UAE National Day Holiday Special (Dec 01 – Dec 03)',
    targetType: 'category',
    targetCategory: 'Sunset Cruise',
    ruleType: 'date_range',
    startDate: '2026-12-01',
    endDate: '2026-12-03',
    adjustmentType: 'percentage',
    adjustmentPercentage: -15,
    labelBadge: '🇦🇪 National Day Celebration · 15% Off',
    active: true,
    createdAt: '2026-11-15'
  }
];

export const INITIAL_HOLIDAY_PACKAGES: HolidayPackageCombo[] = [
  {
    id: 'pkg-combo-sea-desert-city',
    title: 'Dubai Ultimate 3-in-1 Grand Holiday Package',
    slug: 'dubai-ultimate-3-in-1-grand-holiday-package',
    tagline: 'Luxury Dinner Cruise + Desert Safari 4x4 + Dubai Modern City Tour',
    description: 'Experience the crown jewels of Dubai in one seamless combo pass. Indulge in our 5-star Copthorne Hotel buffet catamaran dinner cruise, conquer the Lahbab red dunes with sunset BBQ, and explore iconic landmarks including Burj Al Arab, Dubai Frame, and Old Souks.',
    heroImage: downtownSkylineImg,
    gallery: [
      dubaiDinnerHeroImg,
      yachtMarinaImg,
      downtownSkylineImg
    ],
    category: 'Combo Holiday Packages',
    duration: '3 Days Flexible Multi-Day Pass',
    includedProductIds: ['prod-dinner-5star', 'prod-sunset-marina'],
    packageTierName: 'Standard',
    individualTotalAED: 680,
    comboPriceAED: 489,
    savingsAED: 191,
    pricing: {
      adult: 489,
      kid: 320,
      infant: 0
    },
    individualPricing: {
      adult: 680,
      kid: 440,
      infant: 0
    },
    agePolicies: {
      adultPolicy: 'Adults (12+ years): Full access to Copthorne Hotel buffet, reserved sunset deck seating, and live performances.',
      kidPolicy: 'Kids (3–11 years): Discounted package rate of AED 320 (individual: AED 440). Includes kid-friendly dining and dedicated life vests.',
      infantPolicy: 'Infants (0–2 years): 100% Free / Complimentary on all catamaran and cruise activities with adult supervision.'
    },
    itinerarySummary: [
      {
        day: 'Day 1 / Evening',
        title: 'Dubai Marina Luxury Dinner Catamaran Cruise',
        description: '2-hour Copthorne 5-star international buffet, live Tanura folk dance, and panoramic nighttime skyline views.',
        activityId: 'prod-dinner-5star'
      },
      {
        day: 'Day 2 / Golden Hour',
        title: 'Sunset Catamaran Cruise along Ain Dubai & JBR',
        description: 'Golden hour sailing past Bluewaters Island with artisan canapés, chilled mocktails, and chillout music.',
        activityId: 'prod-sunset-marina'
      }
    ],
    status: 'available',
    active: true,
    featured: true,
    highlights: [
      '5-Star Copthorne Hotel International Buffet Dinner Cruise with live Tanura performance',
      'Golden hour Sunset Catamaran cruise with Ain Dubai & Bluewaters views',
      'Free VIP shared hotel pick-up & drop-off included across Dubai Harbour & Marina',
      'Instant digital boarding passes with flexible booking reschedule up to 24h prior'
    ],
    inclusions: [
      'Luxury Catamaran Dinner Cruise admission with AC main deck or open-air sky deck',
      'Sunset Cruise pass with chilled tropical mocktails & artisan pastries',
      'Unlimited soft drinks, mineral water, coffee & tea',
      'Full DTCM tourism insurance coverage & professional master captain guide'
    ],
    termsAndConditions: 'Tours can be booked on the same day or spread across 7 days from the initial departure date. 100% refund available up to 24 hours prior to first activity.',
    badge: '🏆 Best Value · Save 28%',
    createdAt: '2026-06-01'
  },
  {
    id: 'pkg-combo-vip-romantic-duo',
    title: 'VIP Romantic Sea & Twilight Duo Holiday Package',
    slug: 'vip-romantic-sea-twilight-duo',
    tagline: 'Golden Hour Sunset Catamaran + Private Starlight Champagne Lounge Cruise',
    description: 'Designed exclusively for couples, anniversaries, and honeymooners. Soak in the crimson twilight over Palm Jumeirah followed by a candlelit international dinner cruise with saxophone serenades and private table seating.',
    heroImage: sunsetCatamaranImg,
    gallery: [
      dubaiDinnerHeroImg,
      sunsetCatamaranImg
    ],
    category: 'Combo Holiday Packages',
    duration: 'Full Evening Double Cruise (17:00 – 22:30)',
    includedProductIds: ['prod-sunset-marina', 'prod-dinner-5star'],
    packageTierName: 'Silver',
    individualTotalAED: 590,
    comboPriceAED: 410,
    savingsAED: 180,
    pricing: {
      adult: 410,
      kid: 270,
      infant: 0
    },
    individualPricing: {
      adult: 590,
      kid: 390,
      infant: 0
    },
    agePolicies: {
      adultPolicy: 'Adults (12+ years): Full romantic evening program, guaranteed window table, and sparkling toast.',
      kidPolicy: 'Kids (3–11 years): Discounted rate of AED 270 (individual: AED 390). Special child mocktails and desserts included.',
      infantPolicy: 'Infants (0–2 years): 100% Free / Complimentary with stroller space available.'
    },
    itinerarySummary: [
      {
        day: '17:00 – 19:00',
        title: 'Golden Hour Sunset Catamaran Cruise',
        description: 'Cruising past Bluewaters, Ain Dubai, and JBR with chilled drinks and artisan pastries.',
        activityId: 'prod-sunset-marina'
      },
      {
        day: '20:30 – 22:30',
        title: 'Private Starlight Dinner Catamaran Cruise',
        description: 'Copthorne Hotel 5-star live buffet, romantic saxophone melodies, and starlight cruising.',
        activityId: 'prod-dinner-5star'
      }
    ],
    status: 'available',
    active: true,
    featured: true,
    highlights: [
      'Guaranteed private window/bow table seating for couples',
      'Gourmet Copthorne 5-star live carving stations & dessert buffet',
      'Saxophone romantic melodies and mesmerizing Tanura show',
      'Complimentary celebration cake on anniversaries and birthdays'
    ],
    inclusions: [
      'Sunset Catamaran cruise (2 hours) + Dinner Catamaran cruise (2 hours)',
      'Gourmet international buffet & canapés',
      'Unlimited chilled beverages & mocktails',
      'Commemorative printed digital souvenir photo'
    ],
    termsAndConditions: 'Couples must present digital voucher at boarding slip 14 Dubai Harbour. Cake requests require 12 hours advance note.',
    badge: '💍 Couple Favorite · Save 30%',
    createdAt: '2026-06-15'
  },
  {
    id: 'pkg-combo-watersports-thrill',
    title: 'Adrenaline Watersports & High-Speed Yacht Mega Pass',
    slug: 'adrenaline-watersports-yacht-mega-pass',
    tagline: 'Yamaha 1800cc Jetski Tour (Burj Al Arab) + Hourly Private Sport Yacht Run',
    description: 'For thrill seekers and corporate groups! Power across the Arabian Gulf on high-performance Yamaha jetskis with certified stunt guides, then relax on a 50ft private sport yacht with music sound system and swimming stops.',
    heroImage: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1000&auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=900&auto=format&fit=crop&q=80'
    ],
    category: 'Combo Holiday Packages',
    duration: '3.5 Hours Total Thrill Adventure',
    includedProductIds: ['prod-sunset-marina'],
    packageTierName: 'Standard',
    individualTotalAED: 750,
    comboPriceAED: 549,
    savingsAED: 201,
    pricing: {
      adult: 549,
      kid: 390,
      infant: 0
    },
    individualPricing: {
      adult: 750,
      kid: 520,
      infant: 0
    },
    agePolicies: {
      adultPolicy: 'Adults (16+ years for Jet Ski drive): Full 60-min Yamaha 1800cc jet ski run plus private sport yacht cruise.',
      kidPolicy: 'Kids (5–15 years): Passenger ride only behind certified instructor or guardian. Life vest mandatory.',
      infantPolicy: 'Infants (0–2 years): Not permitted on high-speed jetski tours for marine safety reasons.'
    },
    itinerarySummary: [
      {
        day: 'Activity 1',
        title: 'Yamaha 1800cc Adrenaline Jetski Run',
        description: '60 minutes of open water riding in front of Burj Al Arab with certified stunt guides.',
        activityId: 'prod-jetski-burj'
      },
      {
        day: 'Activity 2',
        title: '50ft Private Sport Yacht Chillout & Swim',
        description: 'Cruising through Dubai Harbour with sound system, ice chest, and swimming stops.',
        activityId: 'prod-sunset-marina'
      }
    ],
    status: 'sold_out', // Initially sold out to demonstrate Sold Out handling & toggle!
    active: true,
    featured: false,
    highlights: [
      '60-minute adrenaline Yamaha jetski excursion right in front of Burj Al Arab',
      'Certified marine life guard instructor & high-speed chase boat support',
      'Full wet suit, life jacket, and GoPro 4K recording footage included',
      'Luxury yacht relax cruise post-ride with ice chest & Bluetooth speakers'
    ],
    inclusions: [
      'Yamaha 1800cc Jet Ski fuel and equipment',
      'Waterproof phone pouches & marine lockers',
      'Bottled ice water & electrolyte energy drinks'
    ],
    termsAndConditions: 'Drivers must be 16+ with valid passport or Emirates ID. Currently sold out due to private high-season yacht charters.',
    badge: '⚡ High Demand · Sold Out',
    createdAt: '2026-07-01'
  }
];

export const INITIAL_OTA_INTEGRATIONS: OTAIntegration[] = [
  {
    id: 'ota-bokun',
    name: 'Bokun',
    partnerName: 'Bókun Channel Distribution Engine',
    description: 'TripAdvisor subsidiary marketplace syncing products & bookings via signed Bókun REST API and live webhooks.',
    endpoint: 'https://api.bokun.io',
    productsPath: '/activity.json/search',
    bookingsPath: '/booking.json/booking-search',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '15%',
    status: 'Operational',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/bokun',
    createdAt: '2026-08-15'
  },
  {
    id: 'ota-gyg',
    name: 'GetYourGuide',
    partnerName: 'GetYourGuide Supplier Connectivity v3',
    description: 'Automated two-way availability, product pull, and booking webhook synchronization.',
    endpoint: 'https://api.getyourguide.com/v3/supplier',
    productsPath: '/products',
    bookingsPath: '/bookings',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '20%',
    status: 'Operational',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/gyg',
    createdAt: '2026-06-12'
  },
  {
    id: 'ota-viator',
    name: 'Viator',
    partnerName: 'Viator / TripAdvisor Connectivity Hub',
    description: 'Direct supplier connection for automated product updates and calendar slot reservations.',
    endpoint: 'https://supplier-api.viator.com/partner/v1',
    productsPath: '/products',
    bookingsPath: '/bookings',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '22%',
    status: 'Operational',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/viator',
    createdAt: '2026-05-20'
  },
  {
    id: 'ota-klook',
    name: 'Klook',
    partnerName: 'Klook Experience Connect API',
    description: 'Live inventory broadcast, product sync, and order voucher redemption for international travelers.',
    endpoint: 'https://merchant-api.klook.com/v2',
    productsPath: '/products',
    bookingsPath: '/orders',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '18%',
    status: 'Operational',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/klook',
    createdAt: '2026-07-04'
  },
  {
    id: 'ota-tripcom',
    name: 'Trip.com',
    partnerName: 'Trip.com Activities Supplier API',
    description: 'Real-time product & reservation synchronization for Trip.com global travelers and vouchers.',
    endpoint: 'https://api.trip.com/activities/supplier/v1',
    productsPath: '/products',
    bookingsPath: '/orders',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '18%',
    status: 'Operational',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/tripcom',
    createdAt: '2026-09-10'
  },
  {
    id: 'ota-expedia',
    name: 'Expedia Local Expert',
    partnerName: 'Expedia Activity Marketplace',
    description: 'Worldwide packaged travel integration with automated booking pulls and transfer pass-through.',
    endpoint: 'https://api.expediapartnersolutions.com/activities/v1',
    productsPath: '/products',
    bookingsPath: '/bookings',
    apiKey: '',
    secretKey: '',
    webhookSecret: '',
    supplierId: 'CEL-DXB-9842',
    commissionRate: '20%',
    status: 'Operational',
    syncFrequency: 'Hourly',
    autoSyncEnabled: true,
    latencyMs: 0,
    isCustom: false,
    credentialsConfigured: false,
    credentialSource: 'none',
    needsCredentials: false,
    webhookPath: '/api/ota/webhook/expedia',
    createdAt: '2026-09-01'
  }
];

export const INITIAL_PAYMENT_GATEWAYS: PaymentGatewayConfig[] = [
  {
    id: 'gw-stripe',
    provider: 'Stripe UAE',
    merchantId: 'acct_1OuDXBDM994821',
    publicKey: 'pk_live_51OuDXBDM99482199248201',
    secretKey: 'sk_live_••••••••••••••••••••••••••••49a1',
    webhookSecret: 'whsec_stripe_payment_success',
    currency: 'AED',
    surchargePercent: 0,
    testMode: false,
    active: true,
    settlementAccount: 'Emirates NBD Corporate IBAN (AED)'
  },
  {
    id: 'gw-network',
    provider: 'Network International',
    merchantId: 'NI-DXB-MERCHANT-884920',
    publicKey: 'ni_pub_live_7749102837',
    secretKey: 'ni_sec_••••••••••••••••••••••••••••11b2',
    webhookSecret: 'whsec_ni_webhook_ipn',
    currency: 'AED',
    surchargePercent: 1.5,
    testMode: false,
    active: false,
    settlementAccount: 'Mashreq Bank IBAN (AED)'
  },
  {
    id: 'gw-telr',
    provider: 'Telr',
    merchantId: 'TELR-STORE-24910',
    publicKey: 'telr_auth_live_9941',
    secretKey: 'telr_sec_••••••••••••••••••••••••••••77c3',
    webhookSecret: 'whsec_telr_ipn_secure',
    currency: 'AED',
    surchargePercent: 0,
    testMode: true,
    active: false,
    settlementAccount: 'ADCB Corporate IBAN'
  }
];

export const INITIAL_PARTNER_API_KEYS: PartnerApiKey[] = [
  {
    id: 'key-emirates-voyages',
    partnerId: 'b2b-emirates-voyages',
    partnerName: 'Emirates Voyages DWC-LLC',
    keyName: 'Production GDS Connect Key',
    keyPrefix: 'celeste_live_emrvoy',
    tokenSecret: 'celeste_sec_89f02931bc47a88201994e',
    permissions: ['read_availability', 'create_bookings', 'cancel_bookings', 'webhooks'],
    rateLimitPerMin: 120,
    createdAt: '2026-09-18',
    lastUsedAt: '2026-10-30 11:05',
    status: 'Active'
  },
  {
    id: 'key-royal-arabian',
    partnerId: 'b2b-royal-arabian',
    partnerName: 'Royal Arabian Destination Management',
    keyName: 'Wholesale Booking API v1',
    keyPrefix: 'celeste_live_rylarb',
    tokenSecret: 'celeste_sec_44820176ef991023bc7712',
    permissions: ['read_availability', 'create_bookings'],
    rateLimitPerMin: 100,
    createdAt: '2026-08-10',
    lastUsedAt: '2026-10-29 16:40',
    status: 'Active'
  }
];

export const INITIAL_CUSTOM_PRICES: CustomPartnerPriceOverride[] = [
  {
    id: 'cov-1',
    partnerId: 'b2b-emirates-voyages',
    productId: 'prod-dinner-lotus',
    packageId: 'pkg-lotus-gold',
    customAdultRateAED: 310, // Special negotiated VIP rate (Standard is 395)
    customKidRateAED: 190,
    customInfantRateAED: 0,
    effectiveDate: '2026-10-01',
    notes: 'Volume agreement: Minimum 50 VIP covers per month.'
  },
  {
    id: 'cov-2',
    partnerId: 'b2b-emirates-voyages',
    productId: 'prod-yacht-64ft',
    packageId: 'pkg-yacht-gold',
    customAdultRateAED: 1350, // Special rate (Standard is 1650)
    customKidRateAED: 1350,
    customInfantRateAED: 0,
    effectiveDate: '2026-10-01',
    notes: 'Exclusive partnership charter discount.'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-1094',
    timestamp: '2026-10-30 12:15:40',
    userEmail: 'admin@celesteholidays.com',
    userName: 'Hamdan Al Maktoum',
    role: 'super_admin',
    action: 'OTA_WEBHOOK_SYNC',
    module: 'OTA Channels',
    details: 'Triggered automated two-way synchronization across GetYourGuide, Klook, and Viator API webhooks. 3 reservations mapped.',
    ipAddress: '194.170.82.11',
    severity: 'info'
  },
  {
    id: 'log-1093',
    timestamp: '2026-10-30 11:05:12',
    userEmail: 'agent@emiratesvoyages.com',
    userName: 'Tariq Mansoor',
    role: 'b2b_partner',
    action: 'RESERVATION_CREATED',
    module: 'Reservations',
    details: 'Created B2B charter reservation CEL-94818 for Sheikh Mansoor Family VIP (64ft Sunseeker Yacht). Deducted AED 3,960 from B2B credit line.',
    ipAddress: '86.98.140.22',
    severity: 'info'
  },
  {
    id: 'log-1092',
    timestamp: '2026-10-30 09:30:04',
    userEmail: 'admin@celesteholidays.com',
    userName: 'Hamdan Al Maktoum',
    role: 'super_admin',
    action: 'CUSTOM_PRICING_ASSIGNED',
    module: 'B2B Partner Pricing',
    details: 'Assigned custom negotiated rate sheet for Emirates Voyages DWC-LLC: Lotus Gold VIP = AED 310 / pax.',
    ipAddress: '194.170.82.11',
    severity: 'info'
  },
  {
    id: 'log-1091',
    timestamp: '2026-10-29 17:45:20',
    userEmail: 'admin@celesteholidays.com',
    userName: 'Hamdan Al Maktoum',
    role: 'super_admin',
    action: 'PAYMENT_GATEWAY_CONFIGURED',
    module: 'Payment Gateways',
    details: 'Updated Stripe UAE production API keys and webhook signing secret. Verified AED currency settlement.',
    ipAddress: '194.170.82.11',
    severity: 'info'
  },
  {
    id: 'log-1090',
    timestamp: '2026-10-29 14:10:00',
    userEmail: 'booking@gulfescape.ae',
    userName: 'Aisha Al Suwaidi',
    role: 'b2b_partner',
    action: 'B2B_REGISTRATION_SUBMITTED',
    module: 'B2B KYC',
    details: 'Submitted B2B registration application with Trade License (DED-940122-DXB) and signed online contracting agreement.',
    ipAddress: '94.200.74.55',
    severity: 'warning'
  }
];

export const INITIAL_USERS: User[] = [
  {
    id: 'user-superadmin',
    name: 'Super Admin',
    username: 'superadmin',
    email: 'admin@celesteholidays.com',
    role: 'super_admin',
    allowedModules: [
      'dashboard',
      'b2c_storefront',
      'experience_categories',
      'categories_products',
      'packages_pricing',
      'events_management',
      'holiday_homes',
      'inventory',
      'ota_channels',
      'b2b_approvals',
      'reservations',
      'developer_apis',
      'product_embed_generator',
      'payment_gateway',
      'revenue_analytics',
      'accounts_finance',
      'on_page_seo_cms',
      'audit_logs',
      'white_label',
      'user_management',
      'whatsapp_crm',
      'table_management'
    ],
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    active: true
  },
  {
    id: 'user-b2b-approved',
    name: 'Tariq Mansoor',
    username: 'tariq.emirates',
    email: 'agent@emiratesvoyages.com',
    role: 'b2b_partner',
    allowedModules: ['dashboard', 'categories_products', 'packages_pricing', 'reservations', 'developer_apis'],
    b2bPartnerId: 'b2b-emirates-voyages',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    active: true
  },
  {
    id: 'user-b2b-pending',
    name: 'Aisha Al Suwaidi',
    username: 'aisha.gulfescape',
    email: 'booking@gulfescape.ae',
    role: 'b2b_partner',
    allowedModules: ['dashboard'],
    b2bPartnerId: 'b2b-gulf-escape',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
    active: true
  },
  {
    id: 'user-staff-reservations',
    name: 'Kareem Farouq',
    username: 'kareem.res',
    email: 'reservations@celesteholidays.com',
    role: 'staff',
    department: 'reservations',
    allowedModules: ['dashboard', 'reservations', 'table_management', 'ota_channels', 'whatsapp_crm'],
    active: true
  },
  {
    id: 'user-staff-checkin',
    name: 'Layla Al Mansoor',
    username: 'layla.checkin',
    email: 'checkin@celesteholidays.com',
    role: 'staff',
    department: 'check_in',
    allowedModules: ['dashboard', 'reservations'],
    active: true
  },
  {
    id: 'user-staff-table-allocation',
    name: 'Zainab Al-Kuwari',
    username: 'zainab.tables',
    email: 'tables@celesteholidays.com',
    role: 'staff',
    department: 'table_allocation',
    allowedModules: ['dashboard', 'reservations', 'table_management'],
    active: true
  },
  {
    id: 'user-staff-guest-support',
    name: 'Tariq Al-Hashimi',
    username: 'tariq.support',
    email: 'support@celesteholidays.com',
    role: 'staff',
    department: 'guest_support',
    allowedModules: ['dashboard', 'reservations', 'table_management', 'whatsapp_crm'],
    active: true
  },
  {
    id: 'user-staff-inventory',
    name: 'Rajesh Varma',
    username: 'rajesh.fleet',
    email: 'fleet@celesteholidays.com',
    role: 'staff',
    department: 'inventory',
    allowedModules: ['dashboard', 'inventory'],
    active: true
  },
  {
    id: 'user-staff-hospitality',
    name: 'Svetlana Ivanova',
    username: 'svetlana.stays',
    email: 'holidayhomes@celesteholidays.com',
    role: 'staff',
    department: 'hospitality',
    allowedModules: ['dashboard', 'holiday_homes'],
    active: true
  },
  {
    id: 'user-staff-tours',
    name: 'Omar Sherif',
    username: 'omar.tours',
    email: 'tours@celesteholidays.com',
    role: 'staff',
    department: 'tours',
    allowedModules: ['dashboard', 'categories_products', 'packages_pricing'],
    active: true
  },
  {
    id: 'user-staff-finance',
    name: 'Nadia Al Mansoori',
    username: 'nadia.finance',
    email: 'finance@celesteholidays.com',
    role: 'staff',
    department: 'finance',
    allowedModules: ['dashboard', 'accounts_finance', 'revenue_analytics', 'reservations'],
    active: true
  },
  {
    id: 'user-b2c-sarah',
    name: 'Sarah Jenkins',
    username: 'sarah.jenkins',
    email: 'sarah.jenkins@gmail.com',
    role: 'b2c_customer',
    allowedModules: ['b2c_storefront'],
    active: true
  }
];

export const INITIAL_B2B_PARTNERS: B2BPartner[] = [
  {
    id: 'b2b-emirates-voyages',
    companyName: 'Emirates Voyages DWC-LLC',
    tradeLicenseNo: 'DED-884920-DXB',
    vatTrn: '100492817200003',
    country: 'United Arab Emirates',
    contactPerson: 'Tariq Mansoor',
    email: 'agent@emiratesvoyages.com',
    phone: '+971 4 399 8812',
    status: 'approved',
    commissionTier: 'Gold 20%',
    creditLimit: 50000,
    usedCredit: 12400,
    walletBalance: 18400,
    registeredAt: '2026-09-14',
    documents: {
      tradeLicense: {
        fileName: 'Emirates_Voyages_DED_License_2026.pdf',
        fileSize: '2.4 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-09-14',
        verified: true,
        docType: 'Trade License'
      },
      bankStatement: {
        fileName: 'ENBD_Corporate_Account_IBAN_Letter.pdf',
        fileSize: '1.1 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-09-14',
        verified: true,
        docType: 'Bank Statement'
      },
      vatCertificate: {
        fileName: 'FTA_TRN_Certificate_EmiratesVoyages.pdf',
        fileSize: '840 KB',
        fileFormat: 'pdf',
        uploadedAt: '2026-09-14',
        verified: true,
        docType: 'VAT TRN Certificate'
      },
      signatoryEmiratesId: {
        fileName: 'Tariq_Mansoor_EID_Front_Back.jpeg',
        fileSize: '1.8 MB',
        fileFormat: 'jpeg',
        uploadedAt: '2026-09-14',
        verified: true,
        docType: 'Signatory Emirates ID'
      }
    },
    contractAgreement: {
      signedBy: 'Tariq Mansoor',
      designation: 'Managing Director',
      companyName: 'Emirates Voyages DWC-LLC',
      signedAt: '2026-09-14 14:22:10',
      ipAddress: '86.98.140.22',
      termsAccepted: true,
      contractVersion: 'Celeste-B2B-Distribution-v2026.1',
      signatureText: 'Tariq Mansoor (Digital)'
    },
    notes: 'Premium inbound travel agency specializing in European and GCC VIP travelers.'
  },
  {
    id: 'b2b-gulf-escape',
    companyName: 'Gulf Escape Travel Agency LLC',
    tradeLicenseNo: 'DED-940122-DXB',
    vatTrn: '100827361900003',
    country: 'United Arab Emirates',
    contactPerson: 'Aisha Al Suwaidi',
    email: 'booking@gulfescape.ae',
    phone: '+971 4 288 7761',
    status: 'pending',
    commissionTier: 'Silver 15%',
    creditLimit: 25000,
    usedCredit: 0,
    walletBalance: 5000,
    registeredAt: '2026-10-28',
    documents: {
      tradeLicense: {
        fileName: 'Gulf_Escape_Trade_License_Tourism.pdf',
        fileSize: '3.1 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-10-28',
        verified: false,
        docType: 'Trade License'
      },
      bankStatement: {
        fileName: 'Mashreq_Bank_Statement_Oct2026.pdf',
        fileSize: '1.9 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-10-28',
        verified: false,
        docType: 'Bank Statement'
      },
      vatCertificate: {
        fileName: 'FTA_VAT_Registration_GulfEscape.png',
        fileSize: '760 KB',
        fileFormat: 'png',
        uploadedAt: '2026-10-28',
        verified: false,
        docType: 'VAT TRN Certificate'
      },
      signatoryEmiratesId: {
        fileName: 'Aisha_Suwaidi_Emirates_ID.jpeg',
        fileSize: '1.2 MB',
        fileFormat: 'jpeg',
        uploadedAt: '2026-10-28',
        verified: false,
        docType: 'Signatory Emirates ID'
      }
    },
    contractAgreement: {
      signedBy: 'Aisha Al Suwaidi',
      designation: 'General Manager',
      companyName: 'Gulf Escape Travel Agency LLC',
      signedAt: '2026-10-28 11:15:30',
      ipAddress: '94.200.74.55',
      termsAccepted: true,
      contractVersion: 'Celeste-B2B-Distribution-v2026.1',
      signatureText: 'Aisha Al Suwaidi (Digital)'
    },
    notes: 'Submitted for verification. Needs Super Admin review of Tourism DED license & VAT TRN.'
  },
  {
    id: 'b2b-royal-arabian',
    companyName: 'Royal Arabian Destination Management',
    tradeLicenseNo: 'SHJ-119284-TOU',
    vatTrn: '100384729100003',
    country: 'United Arab Emirates',
    contactPerson: 'Fahad Al Nuaimi',
    email: 'operations@royalarabian.com',
    phone: '+971 6 522 9900',
    status: 'approved',
    commissionTier: 'Platinum 25%',
    creditLimit: 100000,
    usedCredit: 41200,
    walletBalance: 35000,
    registeredAt: '2026-08-01',
    documents: {
      tradeLicense: {
        fileName: 'Royal_Arabian_License.pdf',
        fileSize: '2.8 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-08-01',
        verified: true,
        docType: 'Trade License'
      },
      bankStatement: {
        fileName: 'ADCB_Corporate_Statement.pdf',
        fileSize: '1.4 MB',
        fileFormat: 'pdf',
        uploadedAt: '2026-08-01',
        verified: true,
        docType: 'Bank Statement'
      },
      vatCertificate: {
        fileName: 'Royal_Arabian_VAT.png',
        fileSize: '650 KB',
        fileFormat: 'png',
        uploadedAt: '2026-08-01',
        verified: true,
        docType: 'VAT TRN Certificate'
      },
      signatoryEmiratesId: {
        fileName: 'Fahad_Nuaimi_EID.jpeg',
        fileSize: '1.5 MB',
        fileFormat: 'jpeg',
        uploadedAt: '2026-08-01',
        verified: true,
        docType: 'Signatory Emirates ID'
      }
    }
  }
];

export { INITIAL_PRODUCTS } from './mockProductsData';

export const INITIAL_HOLIDAY_HOMES: HolidayHomeRoom[] = [
  {
    id: 'hh-palm-penthouse',
    name: 'Celeste Royal Palm Penthouse (3BR)',
    propertyType: 'Penthouse',
    location: 'Palm Jumeirah, Crescent West, Dubai',
    bedrooms: 3,
    bathrooms: 4,
    maxAdults: 6,
    maxKids: 3,
    nightlyRateAED: 2850,
    cleaningFeeAED: 350,
    securityDepositAED: 2000,
    dtcmPermitNumber: 'DTCM-PALM-77491',
    smartLockCode: '8841#',
    sizeSqFt: 3450,
    floor: 'Penthouse Level 28',
    view: 'Arabian Gulf & Atlantis Royal Horizon',
    googleMapsUrl: 'https://maps.google.com/?q=25.1312,55.1172',
    amenities: [
      'Private infinity plunge pool',
      'Full Arabian Gulf & Atlantis skyline panorama',
      'Fully equipped Miele designer kitchen',
      'Private beach access & sun loungers',
      '24/7 VIP Concierge & Valet parking',
      'High-speed 1Gbps WiFi & Apple TV'
    ],
    availabilityStatus: 'Booked',
    images: [
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
    ]
  },
  {
    id: 'hh-downtown-skyview',
    name: 'Downtown Sky View Luxury Residence (2BR)',
    propertyType: 'Apartment',
    location: 'Downtown Dubai, Boulevard Point, Dubai',
    bedrooms: 2,
    bathrooms: 2,
    maxAdults: 4,
    maxKids: 2,
    nightlyRateAED: 1650,
    cleaningFeeAED: 250,
    securityDepositAED: 1500,
    dtcmPermitNumber: 'DTCM-DWTN-91204',
    smartLockCode: '5209#',
    sizeSqFt: 1850,
    floor: 'High Floor (Level 42)',
    view: 'Direct Burj Khalifa & Dubai Fountain View',
    googleMapsUrl: 'https://maps.google.com/?q=25.1972,55.2744',
    amenities: [
      'Unobstructed direct Burj Khalifa & Fountain views',
      'Direct indoor air-conditioned bridge to Dubai Mall',
      'Rooftop infinity swimming pool & gym',
      'Italian marble bathrooms with soaking tub',
      'Smart home automation system'
    ],
    availabilityStatus: 'Available',
    images: [
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
    ]
  },
  {
    id: 'hh-marina-studio',
    name: 'Marina Promenade Waterfront Studio',
    propertyType: 'Apartment',
    location: 'Dubai Marina Walk, Marina Gate 1',
    bedrooms: 1,
    bathrooms: 1,
    maxAdults: 2,
    maxKids: 1,
    nightlyRateAED: 680,
    cleaningFeeAED: 180,
    securityDepositAED: 800,
    dtcmPermitNumber: 'DTCM-MAR-33108',
    smartLockCode: '1942#',
    sizeSqFt: 780,
    floor: 'Level 14',
    view: 'Yacht Marina Waterfront Canal',
    googleMapsUrl: 'https://maps.google.com/?q=25.0782,55.1412',
    amenities: [
      'Marina canal view balcony',
      'Walk to JBR The Beach (5 minutes)',
      'Shared Olympic swimming pool',
      'Fully equipped kitchen with Nespresso machine'
    ],
    availabilityStatus: 'Available',
    images: [
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
    ]
  },
  {
    id: 'hh-armani-fountain',
    name: 'Armani Hotel Dubai Fountain Suite',
    propertyType: 'Hotel Room',
    location: 'Burj Khalifa, Levels 9–16, Downtown Dubai',
    bedrooms: 1,
    bathrooms: 1.5,
    maxAdults: 3,
    maxKids: 1,
    nightlyRateAED: 3400,
    cleaningFeeAED: 0,
    securityDepositAED: 2000,
    dtcmPermitNumber: 'DTCM-ARM-10022',
    smartLockCode: 'Keycard Handover at Concierge',
    sizeSqFt: 1250,
    floor: 'Level 12',
    view: 'Burj Khalifa Lake & Fountains',
    googleMapsUrl: 'https://maps.google.com/?q=25.1972,55.2744',
    amenities: [
      'Inside Burj Khalifa tower',
      'Personal Lifestyle Manager (Butler)',
      'Armani/SPA complimentary access',
      'Front-row views of Dubai Musical Fountains'
    ],
    availabilityStatus: 'Booked',
    images: [
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
    ]
  },
  {
    id: 'hh-palm-villa',
    name: 'Signature Frond Beachfront Villa (5BR)',
    propertyType: 'Villa',
    location: 'Palm Jumeirah, Frond N, Private Beachfront',
    bedrooms: 5,
    bathrooms: 6,
    maxAdults: 10,
    maxKids: 4,
    nightlyRateAED: 6500,
    cleaningFeeAED: 750,
    securityDepositAED: 5000,
    dtcmPermitNumber: 'DTCM-VIL-99412',
    smartLockCode: '7419#',
    sizeSqFt: 7200,
    floor: 'G + 2 Independent Villa',
    view: 'Private White Sand Beach & Sea Horizon',
    googleMapsUrl: 'https://maps.google.com/?q=25.1200,55.1250',
    amenities: [
      'Direct private beachfront with crystal-clear waters',
      'Private temperature-controlled Olympic swimming pool',
      'Outdoor BBQ lounge & sunset dining gazebo',
      'Live-in Maid & Chauffeur quarters',
      'Bose surround-sound entertainment lounge'
    ],
    availabilityStatus: 'Available',
    images: [
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
    ]
  }
];

export const INITIAL_HOLIDAY_HOME_BOOKINGS: HolidayHomeBooking[] = [
  {
    id: 'HH-CEL-8101',
    otaBookingRef: 'ABNB-99410',
    propertyId: 'hh-palm-penthouse',
    propertyName: 'Celeste Royal Palm Penthouse (3BR)',
    propertyType: 'Penthouse',
    location: 'Palm Jumeirah, Crescent West, Dubai',
    checkInDate: '2026-10-30',
    checkOutDate: '2026-11-04',
    nights: 5,
    guests: { adults: 4, kids: 2, infants: 0 },
    guestDetails: {
      name: 'Lord Alistair Sterling',
      email: 'a.sterling@mayfair-holdings.co.uk',
      phone: '+44 7911 123456',
      passportOrEid: 'UK-P78912440',
      nationality: 'British',
      flightNumber: 'EK 002 (LHR -> DXB)',
      estimatedArrivalTime: '15:30',
      specialRequests: 'Chilled Moët champagne on arrival, high chair for child.'
    },
    financials: {
      nightlyRateAED: 2850,
      roomSubtotalAED: 14250,
      cleaningFeeAED: 350,
      tourismDirhamFeeAED: 300,
      securityDepositAED: 2000,
      discountAED: 0,
      grossTotalAED: 16900,
      netPaidAED: 16900
    },
    addOns: {
      airportTransfer: true,
      transferCostAED: 350,
      dailyHousekeeping: true,
      housekeepingCostAED: 600,
      privateChef: true,
      yachtCharterBundle: true
    },
    channel: 'Airbnb',
    paymentStatus: 'Paid Online',
    depositStatus: 'Pre-Authorized',
    bookingStatus: 'Checked In',
    smartLockCode: '8841#',
    dtcmPermitNumber: 'DTCM-PALM-77491',
    bookedAt: '2026-10-15 14:20',
    checkedInAt: '2026-10-30 16:15',
    inspectionNotes: 'Pre-arrival inspection completed. All AC zones set to 21°C.'
  },
  {
    id: 'HH-CEL-8102',
    otaBookingRef: 'BCOM-44102',
    propertyId: 'hh-downtown-skyview',
    propertyName: 'Downtown Sky View Luxury Residence (2BR)',
    propertyType: 'Apartment',
    location: 'Downtown Dubai, Boulevard Point, Dubai',
    checkInDate: '2026-11-03',
    checkOutDate: '2026-11-07',
    nights: 4,
    guests: { adults: 2, kids: 0, infants: 0 },
    guestDetails: {
      name: 'Dr. Elena Rostova',
      email: 'elena.rostova@geneva-clinic.ch',
      phone: '+41 78 980 1122',
      passportOrEid: 'CH-X8491021',
      nationality: 'Swiss',
      flightNumber: 'LX 242 (ZRH -> DXB)',
      estimatedArrivalTime: '19:45',
      specialRequests: 'Allergenic pillow set, late check-in assistance.'
    },
    financials: {
      nightlyRateAED: 1650,
      roomSubtotalAED: 6600,
      cleaningFeeAED: 250,
      tourismDirhamFeeAED: 160,
      securityDepositAED: 1500,
      discountAED: 300,
      grossTotalAED: 8210,
      netPaidAED: 8210
    },
    addOns: {
      airportTransfer: true,
      transferCostAED: 250
    },
    channel: 'Booking.com',
    paymentStatus: 'Paid Online',
    depositStatus: 'Pre-Authorized',
    bookingStatus: 'Confirmed',
    smartLockCode: '5209#',
    dtcmPermitNumber: 'DTCM-DWTN-91204',
    bookedAt: '2026-10-22 11:05'
  },
  {
    id: 'HH-CEL-8103',
    otaBookingRef: 'DIR-77419',
    propertyId: 'hh-armani-fountain',
    propertyName: 'Armani Hotel Dubai Fountain Suite',
    propertyType: 'Hotel Room',
    location: 'Burj Khalifa, Levels 9–16, Downtown Dubai',
    checkInDate: '2026-10-29',
    checkOutDate: '2026-11-02',
    nights: 4,
    guests: { adults: 2, kids: 1, infants: 0 },
    guestDetails: {
      name: 'Tariq Mansoor Al-Husseini',
      email: 'tariq@gulfcapital.sa',
      phone: '+966 50 123 9988',
      passportOrEid: 'SA-99418290',
      nationality: 'Saudi Arabian',
      flightNumber: 'SV 554 (RUH -> DXB)',
      estimatedArrivalTime: '14:00',
      specialRequests: 'Fountain view level preference, corporate billing invoice.'
    },
    financials: {
      nightlyRateAED: 3400,
      roomSubtotalAED: 13600,
      cleaningFeeAED: 0,
      tourismDirhamFeeAED: 120,
      securityDepositAED: 2000,
      discountAED: 0,
      grossTotalAED: 15720,
      netPaidAED: 15720
    },
    channel: 'B2B Wholesale',
    paymentStatus: 'B2B Credit Line',
    depositStatus: 'Collected',
    bookingStatus: 'Checked In',
    smartLockCode: 'Keycard Handover at Concierge',
    dtcmPermitNumber: 'DTCM-ARM-10022',
    bookedAt: '2026-10-20 09:30',
    checkedInAt: '2026-10-29 14:30'
  },
  {
    id: 'HH-CEL-8104',
    otaBookingRef: 'VRBO-88124',
    propertyId: 'hh-marina-studio',
    propertyName: 'Marina Promenade Waterfront Studio',
    propertyType: 'Apartment',
    location: 'Dubai Marina Walk, Marina Gate 1',
    checkInDate: '2026-10-24',
    checkOutDate: '2026-10-28',
    nights: 4,
    guests: { adults: 2, kids: 0, infants: 0 },
    guestDetails: {
      name: 'Lucas & Mia Van Dijk',
      email: 'lucas.vandijk@amsterdam.nl',
      phone: '+31 6 5544 3322',
      passportOrEid: 'NL-10928419',
      nationality: 'Dutch',
      specialRequests: 'Quiet high floor.'
    },
    financials: {
      nightlyRateAED: 680,
      roomSubtotalAED: 2720,
      cleaningFeeAED: 180,
      tourismDirhamFeeAED: 80,
      securityDepositAED: 800,
      discountAED: 0,
      grossTotalAED: 3780,
      netPaidAED: 3780
    },
    channel: 'VRBO',
    paymentStatus: 'Paid Online',
    depositStatus: 'Refunded',
    bookingStatus: 'Checked Out',
    smartLockCode: '1942#',
    dtcmPermitNumber: 'DTCM-MAR-33108',
    bookedAt: '2026-10-10 18:00',
    checkedInAt: '2026-10-24 15:00',
    checkedOutAt: '2026-10-28 11:00',
    inspectionNotes: 'Apartment left in excellent condition. Full security deposit refunded.'
  }
];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-water-500',
    name: 'Masafi Mineral Water 500ml',
    category: 'Beverages',
    assignedVesselOrBase: 'All Vessels',
    currentStock: 140,
    minThreshold: 40,
    unit: 'Cartons',
    costPerUnitAED: 24,
    lastRestocked: '2026-10-28',
    status: 'Optimal'
  },
  {
    id: 'inv-cola-cans',
    name: 'Coca-Cola & Coke Zero Cans 330ml',
    category: 'Beverages',
    assignedVesselOrBase: 'All Vessels',
    currentStock: 85,
    minThreshold: 30,
    unit: 'Cartons',
    costPerUnitAED: 48,
    lastRestocked: '2026-10-29',
    status: 'Optimal'
  },
  {
    id: 'inv-juice-fresh',
    name: 'Fresh Orange & Tropical Juices 1L',
    category: 'Beverages',
    assignedVesselOrBase: 'Lotus Dinner Megayacht',
    currentStock: 18,
    minThreshold: 25,
    unit: 'Cartons',
    costPerUnitAED: 52,
    lastRestocked: '2026-10-27',
    status: 'Low Stock'
  },
  {
    id: 'inv-sparkling-cider',
    name: 'Gold Ducal Non-Alcoholic Sparkling Wine',
    category: 'Beverages',
    assignedVesselOrBase: '64ft Sunseeker Yacht',
    currentStock: 32,
    minThreshold: 15,
    unit: 'Bottles',
    costPerUnitAED: 65,
    lastRestocked: '2026-10-25',
    status: 'Optimal'
  },
  {
    id: 'inv-bbq-meat',
    name: 'Pre-Marinated Shish Tawook & Beef Kofta Packs',
    category: 'Catering & Snacks',
    assignedVesselOrBase: '64ft Sunseeker Yacht',
    currentStock: 12,
    minThreshold: 10,
    unit: 'Packs',
    costPerUnitAED: 180,
    lastRestocked: '2026-10-30',
    status: 'Optimal'
  },
  {
    id: 'inv-arabic-sweets',
    name: 'Gourmet Baklava & Date Gift Boxes',
    category: 'Catering & Snacks',
    assignedVesselOrBase: 'Lotus Dinner Megayacht',
    currentStock: 9,
    minThreshold: 15,
    unit: 'Packs',
    costPerUnitAED: 75,
    lastRestocked: '2026-10-24',
    status: 'Low Stock'
  },
  {
    id: 'inv-lifejacket-adult',
    name: 'SOLAS Approved Adult Marine Life Jackets',
    category: 'Safety & Marine Gear',
    assignedVesselOrBase: 'All Vessels',
    currentStock: 120,
    minThreshold: 100,
    unit: 'Units',
    costPerUnitAED: 110,
    lastRestocked: '2026-10-15',
    status: 'Optimal'
  },
  {
    id: 'inv-lifejacket-infant',
    name: 'SOLAS Approved Infant & Child Life Jackets',
    category: 'Safety & Marine Gear',
    assignedVesselOrBase: 'All Vessels',
    currentStock: 35,
    minThreshold: 30,
    unit: 'Units',
    costPerUnitAED: 95,
    lastRestocked: '2026-10-15',
    status: 'Optimal'
  },
  {
    id: 'inv-fuel-diesel',
    name: 'Marine Diesel Fuel Reserve (1000L tank)',
    category: 'Vessel Fuel & LPG',
    assignedVesselOrBase: 'Central Marina Store',
    currentStock: 4200,
    minThreshold: 2000,
    unit: 'Units',
    costPerUnitAED: 3.4,
    lastRestocked: '2026-10-29',
    status: 'Optimal'
  }
];

export const INITIAL_RESERVATIONS: Reservation[] = [
  // Past / Historical Reservation
  {
    id: 'CEL-94101',
    otaBookingRef: 'GYG-771920',
    channel: 'GetYourGuide',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Standard Package',
    date: '2026-10-20',
    timeSlot: '17:00 – 19:00',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Oliver Queen',
      email: 'oliver.q@starcity.com',
      phone: '+1 202 555 0199',
      hotelPickup: 'W Dubai The Palm'
    },
    financials: {
      grossAmountAED: 330,
      b2bDiscountAED: 0,
      commissionAED: 66,
      netAmountAED: 264
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Completed',
    checkedInAt: '16:45',
    createdAt: '2026-10-18 10:20',
    barcode: 'CEL-BARCODE-94101'
  },

  // ==========================================
  // TODAY'S LIVE DEPARTURES (2026-10-31)
  // ==========================================
  {
    id: 'FH-CEL-84910',
    otaBookingRef: 'GYG-884102',
    channel: 'GetYourGuide',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Silver VIP Package',
    date: '2026-10-31',
    timeSlot: '20:00 – 22:30',
    pax: { adult: 4, kid: 1, infant: 0 },
    totalGuests: 5,
    customer: {
      name: 'Maximilian Krause',
      email: 'm.krause@berlin-travel.de',
      phone: '+49 170 5558192',
      hotelPickup: 'Rixos Premium Dubai JBR',
      specialRequests: 'Window table for wedding anniversary.'
    },
    financials: {
      grossAmountAED: 1250,
      b2bDiscountAED: 0,
      commissionAED: 250,
      netAmountAED: 1000
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Checked In',
    checkedInAt: '19:42',
    createdAt: '2026-10-31 08:14',
    barcode: 'FH-BARCODE-84910'
  },
  {
    id: 'FH-CEL-84912',
    channel: 'B2C Direct Storefront',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Gold VIP Champagne Deck',
    date: '2026-10-31',
    timeSlot: '20:00 – 22:30',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Sophie Laurent',
      email: 'sophie.laurent@paris.fr',
      phone: '+33 6 12 34 56 78',
      hotelPickup: 'One&Only Royal Mirage'
    },
    financials: {
      grossAmountAED: 790,
      b2bDiscountAED: 0,
      commissionAED: 0,
      netAmountAED: 790
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Checked In',
    checkedInAt: '19:50',
    createdAt: '2026-10-31 11:20',
    barcode: 'FH-BARCODE-84912'
  },
  {
    id: 'FH-CEL-84915',
    otaBookingRef: 'KLK-902148',
    channel: 'Klook',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Standard Sunset Package',
    date: '2026-10-31',
    timeSlot: '17:00 – 19:00',
    pax: { adult: 2, kid: 2, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Kenji Takahashi',
      email: 'kenji.t@tokyo-voyage.jp',
      phone: '+81 90 1234 5678',
      hotelPickup: 'JW Marriott Marquis Dubai',
      specialRequests: 'Trampoline nets preference.'
    },
    financials: {
      grossAmountAED: 550,
      b2bDiscountAED: 0,
      commissionAED: 99,
      netAmountAED: 451
    },
    paymentStatus: 'Paid Online',
    manifestStatus: 'Checked In',
    checkedInAt: '16:38',
    createdAt: '2026-10-31 09:15',
    barcode: 'FH-BARCODE-84915'
  },
  {
    id: 'FH-CEL-84916',
    otaBookingRef: 'VTR-881920',
    channel: 'Viator',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Silver Sunset VIP Package',
    date: '2026-10-31',
    timeSlot: '17:00 – 19:00',
    pax: { adult: 4, kid: 0, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Elena Rostova',
      email: 'elena.rostova@moscow.ru',
      phone: '+7 916 555 0192',
      hotelPickup: 'Address Beach Resort JBR'
    },
    financials: {
      grossAmountAED: 980,
      b2bDiscountAED: 0,
      commissionAED: 215.6,
      netAmountAED: 764.4
    },
    paymentStatus: 'Paid Online',
    manifestStatus: 'Confirmed',
    createdAt: '2026-10-31 10:45',
    barcode: 'FH-BARCODE-84916'
  },
  {
    id: 'FH-CEL-84920',
    channel: 'Direct B2B',
    b2bAgentId: 'b2b-emirates-voyages',
    productId: 'prod-yacht-sunseeker',
    productTitle: '64ft Sunseeker Manhattan Private Luxury Yacht Charter',
    packageName: 'Gold VIP Luxury Package',
    date: '2026-10-31',
    timeSlot: '16:00 – 19:00',
    pax: { adult: 8, kid: 2, infant: 1 },
    totalGuests: 11,
    customer: {
      name: 'Sheikh Mansoor Family VIP',
      email: 'agent@emiratesvoyages.com',
      phone: '+971 50 888 9911',
      hotelPickup: 'Burj Al Arab Suite 24',
      specialRequests: 'Live seafood BBQ chef & mocktail bartender on board.'
    },
    financials: {
      grossAmountAED: 4950,
      b2bDiscountAED: 990,
      commissionAED: 990,
      netAmountAED: 3960
    },
    paymentStatus: 'B2B Credit Line',
    manifestStatus: 'Confirmed',
    createdAt: '2026-10-31 09:30',
    barcode: 'FH-BARCODE-84920'
  },
  {
    id: 'FH-CEL-84925',
    otaBookingRef: 'GYG-993812',
    channel: 'GetYourGuide',
    productId: 'prod-safari-lahbab',
    productTitle: 'Lahbab Red Dunes VIP Desert Safari & Starlit BBQ Camp',
    packageName: 'Silver VIP Red Dunes Safari',
    date: '2026-10-31',
    timeSlot: '14:30 – 21:00',
    pax: { adult: 6, kid: 2, infant: 0 },
    totalGuests: 8,
    customer: {
      name: 'Carlos Mendoza',
      email: 'carlos.mendoza@madrid.es',
      phone: '+34 600 123 456',
      hotelPickup: 'Armani Hotel Dubai, Burj Khalifa',
      specialRequests: '2 high-power quad bikes upgrade.'
    },
    financials: {
      grossAmountAED: 1800,
      b2bDiscountAED: 0,
      commissionAED: 360,
      netAmountAED: 1440
    },
    paymentStatus: 'Paid Online',
    manifestStatus: 'Checked In',
    checkedInAt: '14:15',
    createdAt: '2026-10-31 07:45',
    barcode: 'FH-BARCODE-84925'
  },
  {
    id: 'FH-CEL-84928',
    channel: 'Celeste Direct',
    productId: 'prod-jetski-burj',
    productTitle: 'Burj Al Arab Hourly Jetski Safari & Luxury Yacht Experience',
    packageName: 'Standard 60-Minute Jetski Tour',
    date: '2026-10-31',
    timeSlot: '11:00 – 12:00',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Liam O’Connor',
      email: 'liam.oconnor@dublin.ie',
      phone: '+353 87 123 4567',
      hotelPickup: 'Direct Berth - Dubai Harbour Marina'
    },
    financials: {
      grossAmountAED: 700,
      b2bDiscountAED: 0,
      commissionAED: 0,
      netAmountAED: 700
    },
    paymentStatus: 'Cash at Dock',
    manifestStatus: 'Completed',
    checkedInAt: '10:45',
    createdAt: '2026-10-31 08:30',
    barcode: 'FH-BARCODE-84928'
  },
  {
    id: 'FH-CEL-84930',
    channel: 'Direct B2B',
    b2bAgentId: 'b2b-royal-arabian',
    productId: 'prod-city-dubai',
    productTitle: 'Dubai Highlights Half-Day Tour (Sharing & Private Transfers)',
    packageName: 'Private Luxury Van Tour',
    date: '2026-10-31',
    timeSlot: '09:00 – 13:00',
    pax: { adult: 5, kid: 1, infant: 0 },
    totalGuests: 6,
    customer: {
      name: 'Al Nuaimi Delegation',
      email: 'operations@royalarabian.com',
      phone: '+971 6 522 9900',
      hotelPickup: 'Atlantis The Palm'
    },
    financials: {
      grossAmountAED: 1850,
      b2bDiscountAED: 462.5,
      commissionAED: 462.5,
      netAmountAED: 1387.5
    },
    isCustomManualPrice: true,
    paymentStatus: 'B2B Credit Line',
    manifestStatus: 'Checked In',
    checkedInAt: '08:45',
    createdAt: '2026-10-31 08:00',
    barcode: 'FH-BARCODE-84930'
  },

  // ==========================================
  // TODAY & UPCOMING DEPARTURES (CURRENT / FUTURE EDITABLE)
  // ==========================================
  {
    id: 'FH-CEL-85001',
    otaBookingRef: 'GYG-910283',
    channel: 'GetYourGuide',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Gold VIP Package',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 6, kid: 0, infant: 0 },
    totalGuests: 6,
    customer: {
      name: 'Alexander Wright',
      email: 'alex.wright@sydney.com.au',
      phone: '+61 400 123 456',
      hotelPickup: 'Hilton Dubai Jumeirah'
    },
    financials: {
      grossAmountAED: 2370,
      b2bDiscountAED: 0,
      commissionAED: 474,
      netAmountAED: 1896
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(-1)} 06:12`,
    barcode: 'FH-BARCODE-85001'
  },
  {
    id: 'FH-CEL-85004',
    channel: 'Direct B2B',
    b2bAgentId: 'b2b-emirates-voyages',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Gold Sunset Champagne Lounge',
    date: shiftRelativeLocalDate(2),
    timeSlot: '17:00 – 19:00',
    pax: { adult: 10, kid: 0, infant: 0 },
    totalGuests: 10,
    customer: {
      name: 'Emirates VIP Corporate Group',
      email: 'agent@emiratesvoyages.com',
      phone: '+971 50 123 9988',
      hotelPickup: 'The Ritz-Carlton Dubai JBR'
    },
    financials: {
      grossAmountAED: 3400,
      b2bDiscountAED: 850,
      commissionAED: 850,
      netAmountAED: 2550
    },
    paymentStatus: 'B2B Credit Line',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 09:00`,
    barcode: 'FH-BARCODE-85004'
  },
  {
    id: 'FH-CEL-95201',
    channel: 'B2C Direct Storefront',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Gold VIP Package',
    date: shiftRelativeLocalDate(5),
    timeSlot: '20:00 – 22:30',
    pax: { adult: 4, kid: 2, infant: 0 },
    totalGuests: 6,
    customer: {
      name: 'Lady Charlotte Windsor',
      email: 'charlotte.windsor@london-invest.co.uk',
      phone: '+44 20 7946 0991',
      hotelPickup: 'Bulgari Resort Dubai'
    },
    financials: {
      grossAmountAED: 2060,
      b2bDiscountAED: 0,
      commissionAED: 0,
      netAmountAED: 2060
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(-2)} 18:00`,
    barcode: 'CEL-BARCODE-95201'
  },
  {
    id: 'FH-CEL-85021',
    otaBookingRef: 'GYG-910301',
    channel: 'GetYourGuide',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus Yacht Brunch & Tanoura Cruise',
    packageName: 'Silver Brunch Pack (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '12:30 PM – 02:00 PM',
    pax: { adult: 4, kid: 0, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Oliver & Sarah Bennett',
      email: 'oliver.bennett@london-tech.co.uk',
      phone: '+44 7700 900412',
      hotelPickup: 'Hilton Dubai The Walk',
      specialRequests: 'Near buffet & stage view.'
    },
    financials: {
      grossAmountAED: 920,
      b2bDiscountAED: 0,
      commissionAED: 184,
      netAmountAED: 736
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Checked In',
    checkedInAt: '12:10',
    createdAt: `${shiftRelativeLocalDate(-1)} 09:15`,
    barcode: 'FH-BARCODE-85021'
  },
  {
    id: 'FH-CEL-85022',
    channel: 'B2C Direct Storefront',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus Yacht Brunch & Tanoura Cruise',
    packageName: 'Gold VIP Brunch (Open Air Upper Deck)',
    deck: 'Upper Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '12:30 PM – 02:00 PM',
    pax: { adult: 4, kid: 2, infant: 0 },
    totalGuests: 6,
    customer: {
      name: 'Khalid Al-Maktoum Guests',
      email: 'concierge@jumeirah-hosts.ae',
      phone: '+971 50 441 8892',
      hotelPickup: 'Direct Berth - Pier 7',
      specialRequests: 'VIP front Tanoura stage seating on Upper Deck.'
    },
    financials: {
      grossAmountAED: 1890,
      b2bDiscountAED: 0,
      commissionAED: 0,
      netAmountAED: 1890
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 08:20`,
    barcode: 'FH-BARCODE-85022'
  },
  {
    id: 'FH-CEL-85023',
    otaBookingRef: 'KLK-910344',
    channel: 'Klook',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus Yacht Brunch & Tanoura Cruise',
    packageName: 'Standard Brunch (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '12:30 PM – 02:00 PM',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Mei-Ling Zhou',
      email: 'meiling.z@singapore.sg',
      phone: '+65 9123 7781',
      hotelPickup: 'Palace Downtown'
    },
    financials: {
      grossAmountAED: 410,
      b2bDiscountAED: 0,
      commissionAED: 73.8,
      netAmountAED: 336.2
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 09:05`,
    barcode: 'FH-BARCODE-85023'
  },
  {
    id: 'FH-CEL-85016',
    otaBookingRef: 'GYG-910688',
    channel: 'GetYourGuide',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Silver Sunset VIP (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '05:00 PM – 06:30 PM',
    pax: { adult: 4, kid: 0, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Hannah Lindqvist',
      email: 'hannah.l@stockholm.se',
      phone: '+46 70 412 8801',
      hotelPickup: 'Le Royal Meridien Beach Resort'
    },
    financials: {
      grossAmountAED: 980,
      b2bDiscountAED: 0,
      commissionAED: 196,
      netAmountAED: 784
    },
    paymentStatus: 'Paid Online',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 09:50`,
    barcode: 'FH-BARCODE-85016'
  },
  {
    id: 'FH-CEL-85024',
    otaBookingRef: 'VTR-910715',
    channel: 'Viator',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Gold Sunset Champagne (Open Air Upper Deck)',
    deck: 'Upper Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '05:00 PM – 06:30 PM',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Matteo & Giulia Conti',
      email: 'matteo.conti@roma.it',
      phone: '+39 348 772 9901',
      hotelPickup: 'Ritz-Carlton JBR',
      specialRequests: 'Sunset couple rail seating.'
    },
    financials: {
      grossAmountAED: 750,
      b2bDiscountAED: 0,
      commissionAED: 165,
      netAmountAED: 585
    },
    paymentStatus: 'Paid Online',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 10:12`,
    barcode: 'FH-BARCODE-85024'
  },
  {
    id: 'FH-CEL-85025',
    channel: 'Direct B2B',
    b2bAgentId: 'b2b-emirates-voyages',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Silver Sunset Lounge (Open Air Upper Deck)',
    deck: 'Upper Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '05:00 PM – 06:30 PM',
    pax: { adult: 6, kid: 0, infant: 0 },
    totalGuests: 6,
    customer: {
      name: 'Nordic Incentives Delegation',
      email: 'agent@emiratesvoyages.com',
      phone: '+971 50 321 6640',
      hotelPickup: 'Atlantis The Royal'
    },
    financials: {
      grossAmountAED: 1650,
      b2bDiscountAED: 330,
      commissionAED: 330,
      netAmountAED: 1320
    },
    paymentStatus: 'B2B Credit Line',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 11:40`,
    barcode: 'FH-BARCODE-85025'
  },
  {
    id: 'FH-CEL-85011',
    otaBookingRef: 'GYG-910412',
    channel: 'GetYourGuide',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Standard Package (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Daniela Rossi',
      email: 'd.rossi@milano-design.it',
      phone: '+39 340 882 1104',
      hotelPickup: 'Address Marina Hotel',
      specialRequests: 'Vegetarian buffet options requested.'
    },
    financials: {
      grossAmountAED: 590,
      b2bDiscountAED: 0,
      commissionAED: 118,
      netAmountAED: 472
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Checked In',
    checkedInAt: '20:05',
    createdAt: `${shiftRelativeLocalDate(-1)} 14:20`,
    barcode: 'FH-BARCODE-85011'
  },
  {
    id: 'FH-CEL-85012',
    otaBookingRef: 'VTR-910455',
    channel: 'Viator',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Silver VIP Package (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 4, kid: 0, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Harish & Priya Kapoor',
      email: 'harish.kapoor@mumbai-ventures.in',
      phone: '+91 98201 44512',
      hotelPickup: 'Grosvenor House Dubai',
      specialRequests: 'Window seating near Tanoura stage view.'
    },
    financials: {
      grossAmountAED: 1160,
      b2bDiscountAED: 0,
      commissionAED: 232,
      netAmountAED: 928
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(-1)} 16:40`,
    barcode: 'FH-BARCODE-85012'
  },
  {
    id: 'FH-CEL-85013',
    channel: 'Direct B2B',
    b2bAgentId: 'b2b-emirates-voyages',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Gold Pack (AC Main Deck)',
    deck: 'Main Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 6, kid: 2, infant: 0 },
    totalGuests: 8,
    customer: {
      name: 'Al-Hashimi Family Group',
      email: 'agent@emiratesvoyages.com',
      phone: '+971 55 782 1020',
      hotelPickup: 'Jumeirah Beach Hotel',
      specialRequests: 'All seated together at one 8-pax table near stage.'
    },
    financials: {
      grossAmountAED: 2100,
      b2bDiscountAED: 420,
      commissionAED: 420,
      netAmountAED: 1680
    },
    paymentStatus: 'B2B Credit Line',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 08:45`,
    barcode: 'FH-BARCODE-85013'
  },
  {
    id: 'FH-CEL-85014',
    otaBookingRef: 'KLK-910502',
    channel: 'Klook',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Silver Sky Lounge (Open Air Upper Deck)',
    deck: 'Upper Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 3, kid: 1, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Claire & Lucas Bernard',
      email: 'c.bernard@lyon-mail.fr',
      phone: '+33 6 44 19 88 20',
      hotelPickup: 'Sofitel Dubai JBR'
    },
    financials: {
      grossAmountAED: 1280,
      b2bDiscountAED: 0,
      commissionAED: 230,
      netAmountAED: 1050
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Checked In',
    checkedInAt: '20:10',
    createdAt: `${shiftRelativeLocalDate(0)} 10:15`,
    barcode: 'FH-BARCODE-85014'
  },
  {
    id: 'FH-CEL-85015',
    channel: 'B2C Direct Storefront',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Gold VIP Champagne Deck (Open Air Upper Deck)',
    deck: 'Upper Deck',
    date: shiftRelativeLocalDate(0),
    timeSlot: '08:30 PM – 10:30 PM',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Amira & Zayd Al-Mansoor',
      email: 'zayd.mansoor@difc.ae',
      phone: '+971 50 912 3340',
      hotelPickup: 'Direct Berth - Dubai Harbour',
      specialRequests: 'Proposal anniversary flowers & rail table.'
    },
    financials: {
      grossAmountAED: 790,
      b2bDiscountAED: 0,
      commissionAED: 0,
      netAmountAED: 790
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Confirmed',
    createdAt: `${shiftRelativeLocalDate(0)} 11:10`,
    barcode: 'FH-BARCODE-85015'
  },
  {
    id: 'FH-CEL-84935',
    otaBookingRef: 'GYG-912044',
    channel: 'GetYourGuide',
    productId: 'prod-dinner-lotus',
    productTitle: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    packageName: 'Standard Package',
    date: '2026-10-31',
    timeSlot: '20:00 – 22:30',
    pax: { adult: 2, kid: 0, infant: 0 },
    totalGuests: 2,
    customer: {
      name: 'Marcus Vance',
      email: 'm.vance@zurich-mail.ch',
      phone: '+41 79 412 8821',
      hotelPickup: 'Atlantis The Palm'
    },
    financials: {
      grossAmountAED: 590,
      b2bDiscountAED: 0,
      commissionAED: 118,
      netAmountAED: 472
    },
    paymentStatus: 'Paid Online',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'No Show',
    statusReportedAt: '20:15',
    createdAt: '2026-10-30 14:22',
    barcode: 'FH-BARCODE-84935'
  },
  {
    id: 'FH-CEL-84938',
    otaBookingRef: 'VTR-885401',
    channel: 'Viator',
    productId: 'prod-sunset-marina',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    packageName: 'Gold VIP Champagne Deck',
    date: '2026-10-31',
    timeSlot: '17:00 – 19:00',
    pax: { adult: 3, kid: 1, infant: 0 },
    totalGuests: 4,
    customer: {
      name: 'Nadia Al-Kuwari',
      email: 'nadia.kuwari@doha-group.qa',
      phone: '+974 5512 4409',
      hotelPickup: 'Four Seasons Resort Jumeirah'
    },
    financials: {
      grossAmountAED: 1180,
      b2bDiscountAED: 0,
      commissionAED: 236,
      netAmountAED: 944
    },
    paymentStatus: 'Refunded',
    paymentGatewayUsed: 'Stripe UAE',
    manifestStatus: 'Cancelled',
    statusReportedAt: '13:40',
    createdAt: '2026-10-29 19:05',
    barcode: 'FH-BARCODE-84938'
  }
];

export const INITIAL_EVENT_CATEGORIES: EventCategory[] = [
  {
    id: 'evcat-family',
    name: 'Family & Social Celebrations',
    slug: 'family-celebrations',
    description: 'Milestone birthdays, wedding anniversaries, engagements, and multi-generational family reunions with custom catering.',
    badgeText: 'Family & Social',
    featuredOnHome: true,
    active: true,
    sortOrder: 1
  },
  {
    id: 'evcat-corporate',
    name: 'Corporate & Business Functions',
    slug: 'corporate-functions',
    description: 'Executive boardrooms, product unveilings, client networking luncheons, and annual corporate gala dinners.',
    badgeText: 'Corporate & MICE',
    featuredOnHome: true,
    active: true,
    sortOrder: 2
  },
  {
    id: 'evcat-weddings',
    name: 'Yacht Weddings & Proposals',
    slug: 'weddings-proposals',
    description: 'Bespoke red carpet arrivals, romantic sunset ceremonies, rose petal pathways, and silver-plated reception dining.',
    badgeText: 'Weddings & Romance',
    featuredOnHome: true,
    active: true,
    sortOrder: 3
  },
  {
    id: 'evcat-vip-charter',
    name: 'VIP Private Yacht Charters',
    slug: 'vip-private-charters',
    description: 'Exclusive private catamaran and megayacht hire with captain, certified crew, custom cruising itineraries, and flexible catering.',
    badgeText: 'Private Buyouts',
    featuredOnHome: true,
    active: true,
    sortOrder: 4
  }
];

export const INITIAL_EVENT_PACKAGES: EventPackage[] = [
  {
    id: 'event-birthdays',
    categoryId: 'evcat-family',
    category: 'Family & Social Celebrations',
    title: 'Luxury Birthday & Jubilee Parties',
    tagline: 'Starlight celebrations along Dubai Marina & Ain Dubai',
    description: 'Celebrate milestone birthdays in signature style. Sail past Dubai Marina skyline with custom cake presentation, professional sound systems, bespoke decor, and a 5-star international buffet prepared by Copthorne Hotel chefs.',
    image: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=900&auto=format&fit=crop&q=80',
    capacity: '10 to 150 Guests',
    vessel: 'Private Twin-Deck Catamaran or Luxury Yacht',
    hoursOperating: 3,
    costPerHourAED: 1500,
    startingPriceAED: 4500,
    foodOption: 'both_options',
    foodDetails: 'Copthorne 5-Star International Buffet included (Halal certified)',
    priceWithFoodAED: 4500,
    priceWithoutFoodAED: 3500,
    badge: 'Popular for Birthdays',
    inclusions: [
      'Multi-tier custom celebration cake with candle ceremony',
      'Professional sound system with Bluetooth & DJ setup',
      '5-Star Copthorne Hotel international buffet dinner',
      'Themed balloon styling and ambient mood lighting',
      'Unlimited mocktails, soft beverages, juices & water'
    ],
    recommendedOccasions: ['Sweet 16 & 21st Milestones', '40th & 50th Jubilees', 'Kids Sailor Parties', 'Private Gatherings'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-01'
  },
  {
    id: 'event-anniversaries',
    categoryId: 'evcat-family',
    category: 'Family & Social Celebrations',
    title: 'Anniversaries, Proposals & Weddings',
    tagline: 'Romantic sunset voyages & waterfront wedding receptions',
    description: 'Toast eternal milestones against the golden sunset of the Arabian Gulf. Includes red-carpet boarding at Dubai Harbour, fresh floral styling, fine silver dining service, and personalized romantic music.',
    image: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=900&auto=format&fit=crop&q=80',
    capacity: '2 to 120 Guests',
    vessel: 'Lotus Megayacht or VIP Catamaran',
    hoursOperating: 4,
    costPerHourAED: 1300,
    startingPriceAED: 5200,
    foodOption: 'both_options',
    foodDetails: 'Gourmet 4-course silver-plated dinner with non-alcoholic sparkling toast',
    priceWithFoodAED: 5200,
    priceWithoutFoodAED: 4000,
    badge: 'Romance & Weddings',
    inclusions: [
      'Red carpet VIP pier arrival at Dubai Harbour Slip 14',
      'Fresh floral centerpieces and rose petal pathway',
      'Gourmet silver-plated multi-course dinner',
      'Acoustic violin or saxophone solo melodies',
      'Complimentary sparkling non-alcoholic toast'
    ],
    recommendedOccasions: ['Silver & Golden Anniversaries', 'Intimate Marriage Proposals', 'Waterfront Wedding Receptions'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-05'
  },
  {
    id: 'event-family-reunion',
    categoryId: 'evcat-family',
    category: 'Family & Social Celebrations',
    title: 'Family Reunions & Social Banquets',
    tagline: 'Multi-generational gatherings with kid-friendly decks',
    description: 'Bring extended families together for a memorable day or evening on the water. Features climate-controlled indoor salons, open-air sun decks, child-safe railings, and warm Arabic hospitality.',
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=900&auto=format&fit=crop&q=80',
    capacity: '20 to 200 Guests',
    vessel: 'Lotus Twin-Deck Catamaran',
    hoursOperating: 4,
    costPerHourAED: 1700,
    startingPriceAED: 6800,
    foodOption: 'with_food',
    foodDetails: 'Copthorne 5-Star family feast with live carvery & unlimited mocktails',
    priceWithFoodAED: 6800,
    priceWithoutFoodAED: 5200,
    badge: 'Family Reunions',
    inclusions: [
      'Spacious indoor AC dining salon & shaded sky deck',
      'Copthorne 5-Star family buffet with live carving station',
      'Unlimited chilled mocktails, sodas, and Karak chai',
      'Upper deck panoramic family photo session',
      'Full maritime safety briefing & certified crew'
    ],
    recommendedOccasions: ['Eid Celebrations', 'Graduation Banquets', 'Global Family Gatherings'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-10'
  },
  {
    id: 'event-product-launch',
    categoryId: 'evcat-corporate',
    category: 'Corporate & Business Functions',
    title: 'Exclusive Product Launches & PR Showcases',
    tagline: 'Unveil your brand with high-impact maritime media presence',
    description: 'Host automotive, luxury, tech, or fashion unveilings in the heart of Dubai Harbour. Command audience attention with ultra-HD outdoor displays, branded hull lighting, and bespoke media hospitality.',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=900&auto=format&fit=crop&q=80',
    capacity: '30 to 250 Guests',
    vessel: 'Lotus Megayacht Flagship',
    hoursOperating: 5,
    costPerHourAED: 2500,
    startingPriceAED: 12500,
    foodOption: 'both_options',
    foodDetails: 'Artisan canapés & molecular mocktail bar with VIP white-glove service',
    priceWithFoodAED: 12500,
    priceWithoutFoodAED: 9500,
    badge: 'Brand Launches',
    inclusions: [
      'Ultra-HD LED video wall and wireless microphones',
      'Custom corporate branding on vessel banners & digital screens',
      'High-speed satellite Starlink Wi-Fi for live streaming',
      'Artisan canapés and molecular mocktail bar',
      'Dedicated on-site AV and lighting sound engineer'
    ],
    recommendedOccasions: ['Automotive Unveilings', 'Tech Product Keynotes', 'Fashion Showcases', 'Press Conferences'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-15'
  },
  {
    id: 'event-corporate-meetings',
    categoryId: 'evcat-corporate',
    category: 'Corporate & Business Functions',
    title: 'Executive Boardroom & Off-Site Strategy Meetings',
    tagline: 'Inspire leadership thinking away from conventional boardrooms',
    description: 'Conduct confidential executive summits, quarterly board meetings, and strategy retreats inside quiet luxury salons equipped with presentation screens, Starlink Wi-Fi, and private chef catering.',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=900&auto=format&fit=crop&q=80',
    capacity: '10 to 45 Executives',
    vessel: 'Signature VIP Yacht Salon Deck',
    hoursOperating: 4,
    costPerHourAED: 1475,
    startingPriceAED: 5900,
    foodOption: 'both_options',
    foodDetails: 'Executive business plated lunch, all-day continuous espresso, pastries & fruits',
    priceWithFoodAED: 5900,
    priceWithoutFoodAED: 4500,
    badge: 'Boardrooms & Retreats',
    inclusions: [
      '65" Presentation display with Apple AirPlay & HDMI',
      'All-day continuous espresso, tea, pastries and fresh fruit',
      'High-speed Wi-Fi for uninterrupted video conferencing',
      'Private chef 3-course plated executive business lunch',
      'Executive stationery, note pads, and laser pointers'
    ],
    recommendedOccasions: ['Executive Board Meetings', 'Investor Briefings', 'Annual Strategy Retreats'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-20'
  },
  {
    id: 'event-awards-gala',
    categoryId: 'evcat-corporate',
    category: 'Corporate & Business Functions',
    title: 'Annual Awards Functions & Gala Dinners',
    tagline: 'Recognize top performers under the illuminated Dubai skyline',
    description: 'Honor team achievements with an unforgettable gala night on the water. Featuring an elevated presentation stage, podium setup, royal carvery banquet, and nighttime cruising past Ain Dubai.',
    image: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900&auto=format&fit=crop&q=80',
    capacity: '40 to 220 Guests',
    vessel: 'Lotus Grand Megayacht',
    hoursOperating: 5,
    costPerHourAED: 2800,
    startingPriceAED: 14000,
    foodOption: 'with_food',
    foodDetails: 'Copthorne 5-Star Royal Carvery International Banquet with dessert station',
    priceWithFoodAED: 14000,
    priceWithoutFoodAED: 11000,
    badge: 'Awards & Galas',
    inclusions: [
      'Elevated stage with branded backdrop & spotlight system',
      'Professional master of ceremonies (MC) audio console',
      'Copthorne 5-Star royal international carvery buffet',
      'Red carpet step-and-repeat arrival photo wall',
      'Dedicated event coordinator and run-of-show manager'
    ],
    recommendedOccasions: ['Annual Company Awards', 'Partner Recognition Galas', 'Year-End Gala Celebrations'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-06-25'
  },
  {
    id: 'event-business-lunch',
    categoryId: 'evcat-corporate',
    category: 'Corporate & Business Functions',
    title: 'Corporate Lunches & Client Networking Mixers',
    tagline: 'Build lasting relationships over midday coastal waters',
    description: 'Welcome international delegates and valued partners for daytime networking cruises. Enjoy fresh charcoal grill specialties, panoramic sea views, and relaxed luxury conversation spaces.',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900&auto=format&fit=crop&q=80',
    capacity: '15 to 80 Guests',
    vessel: 'Catamaran Daylight Cruiser',
    hoursOperating: 3,
    costPerHourAED: 1600,
    startingPriceAED: 4800,
    foodOption: 'both_options',
    foodDetails: 'Live charcoal grills, seafood skewers, fresh Mediterranean salads & tropical mocktails',
    priceWithFoodAED: 4800,
    priceWithoutFoodAED: 3600,
    badge: 'Client Networking',
    inclusions: [
      'Live charcoal grills and Copthorne 5-star fresh salads',
      'Comfortable shaded lounge seating with open breeze',
      'Complimentary valet parking at Dubai Harbour Slip 14',
      'Chilled tropical fruit mocktails and artisan beverages',
      'Curated acoustic background lounge music'
    ],
    recommendedOccasions: ['Client Appreciation Luncheons', 'Chamber of Commerce Mixers', 'Deal Signing Ceremonies'],
    status: 'available',
    active: true,
    featuredOnHome: true,
    createdAt: '2026-07-01'
  }
];

// -------------------------------------------------------------
// INITIAL ON-PAGE SEO SETTINGS FOR ALL PAGES
// -------------------------------------------------------------
export const INITIAL_PAGE_SEO_SETTINGS: Record<string, PageSeoSettings> = {
  home: {
    pageId: 'home',
    pageTitle: 'Home / Front-End Storefront',
    slug: '/',
    metaTitle: 'Celeste Holidays Dubai – Luxury Cruises & Yacht Charters',
    metaDescription: 'Book 5-star Dubai Marina dinner cruises, private yacht charters, and curated excursions with Copthorne Hotel catering. Best direct rates guaranteed.',
    focusKeywords: [
      'Dubai dinner cruise',
      'luxury yacht rental Dubai',
      'Celeste Holidays Dubai',
      'Dubai Marina catamaran cruise',
      'Dubai Harbour Slip 14 yacht charter',
      'Copthorne dinner cruise Dubai',
      'sunset cruise Ain Dubai'
    ],
    canonicalUrl: 'https://celesteholidays.ae/',
    robotsDirectives: 'index, follow',
    ogTitle: 'Celeste Holidays Dubai – Luxury Cruises & Yacht Charters',
    ogDescription: 'Experience iconic Dubai Marina dinner cruises, sunset catamarans, and private yacht buyouts with 5-star dining.',
    ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Celeste Holidays Dubai – Luxury Cruises & Yacht Charters',
    twitterDescription: '5-star dinner cruises, private yacht charters, and holiday home suites in Dubai Marina.',
    twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    schemaType: 'TravelAgency',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "TravelAgency",
          "name": "Celeste Holidays LLC",
          "url": "https://celesteholidays.ae",
          "logo": "https://celesteholidays.ae/logo.png",
          "image": "https://images.unsplash.com/photo-1512453979798-5ea266f8880c",
          "description": "DTCM-certified maritime tour operator in Dubai Harbour Marina offering 5-star Copthorne buffet dinner cruises, golden hour sunset catamaran sails, private yacht charters, and waterfront holiday suites.",
          "telephone": "+971 55 932 3853",
          "email": "reservations@celestecruise.com",
          "priceRange": "AED 125 - AED 15000",
          "address": {
            "@type": "PostalAddress",
            "streetAddress": "Dubai Harbour Marina, Gate 1, Berth Slip 14",
            "addressLocality": "Dubai",
            "addressRegion": "Dubai",
            "addressCountry": "AE"
          },
          "geo": {
            "@type": "GeoCoordinates",
            "latitude": "25.0934",
            "longitude": "55.1432"
          },
          "openingHoursSpecification": [
            {
              "@type": "OpeningHoursSpecification",
              "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
              "opens": "08:00",
              "closes": "23:00"
            }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is included in the Dubai Marina Luxury Dinner Cruise?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Every Celeste Holidays Dubai Marina Dinner Cruise includes a 2-hour twilight voyage past Ain Dubai and JBR, a 100% Halal 5-star international buffet catered by Copthorne Hotel Dubai, unlimited soft beverages and chilled juices, live Tanura folk dance and Darbuka entertainment, and choice of AC Main Deck or 360-degree Upper Sky Deck seating."
              }
            },
            {
              "@type": "Question",
              "name": "Where do Celeste Holidays cruises and private yachts depart from?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "All scheduled catamaran dinner cruises, sunset sails, and private yacht charters depart from Dubai Harbour Marina, Gate 1, Berth Slip 14 (GPS: 25.0934° N, 55.1432° E), located between Bluewaters Island and Palm Jumeirah with dedicated valet parking and step-free boarding ramps."
              }
            },
            {
              "@type": "Question",
              "name": "Are Halal, vegetarian, vegan, and Jain meal options available onboard?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. All onboard menus are prepared in our Copthorne Hotel partner kitchen and are 100% Halal certified, featuring dedicated live stations and clearly labeled vegetarian, vegan, gluten-friendly, and pre-requested Jain dishes."
              }
            },
            {
              "@type": "Question",
              "name": "Can I charter a private yacht with or without food?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Celeste Holidays offers flexible hourly private yacht and catamaran charters either on a cruising-only basis (without food, including ice, water, and soft drinks) or as turnkey event packages with 5-star Copthorne buffet or live flybridge charcoal BBQ catering."
              }
            },
            {
              "@type": "Question",
              "name": "Which Dubai landmarks does the cruise route cover?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Our signature maritime route navigates through the illuminated Dubai Marina Canal, past Jumeirah Beach Residence (JBR), Bluewaters Island, and Ain Dubai, extending toward Palm Jumeirah, Atlantis The Palm, and Burj Al Arab on sunset and extended yacht charters."
              }
            },
            {
              "@type": "Question",
              "name": "What is the cancellation and child pricing policy?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Scheduled dinner and sunset cruises include free cancellation or date rescheduling up to 24 hours prior to departure. Infants under 3 sail complimentary, and children aged 3 to 11 qualify for discounted kid rates."
              }
            }
          ]
        }
      ]
    }, null, 2),
    h1Tag: 'Dubai Marina Luxury Dinner Cruise',
    h2Tags: [
      'Featured Experience Categories',
      'Featured Holiday Packages & Multi-Pass Combos',
      'Private Celebrations & Corporate Events',
      'Complete Guide to Dubai Marina Cruises, Yacht Charters & Holiday Suites',
      'Onboard Decks & Dining Options Compared',
      'Dubai Harbour Marina Gate 1, Berth Slip 14 Boarding & Route Guide',
      'Why Choose Celeste Holidays',
      'Frequently Asked Questions About Dubai Cruises & Yacht Charters',
      'Loved By Over 40,000 Luxury Travelers'
    ],
    breadcrumbs: [
      { label: 'Home', url: '/' }
    ],
    sitemapPriority: 1.0,
    sitemapChangeFreq: 'daily',
    seoScore: 98,
    auditFindings: [
      { type: 'good', message: 'Meta title length is 57 characters (optimal: 30-60).' },
      { type: 'good', message: 'Meta description length is 150 characters (optimal: 120-160).' },
      { type: 'good', message: 'Schema.org TravelAgency & FAQPage @graph JSON-LD structured data detected.' },
      { type: 'good', message: 'Long-form editorial guide, deck comparison, NAP berth details, and FAQ accordion live on homepage.' },
      { type: 'good', message: 'Single primary H1 enforced across hero slider with semantic H2/H3 hierarchy.' }
    ],
    updatedAt: '2026-11-17'
  },
  experiences: {
    pageId: 'experiences',
    pageTitle: 'Experiences & Tours Catalog',
    slug: '/experiences',
    metaTitle: 'Dubai Cruise Tours & Yacht Experiences | Celeste Holidays',
    metaDescription: 'Browse luxury sunset catamarans, 5-star dinner cruises, desert safaris, and private yacht charters in Dubai. Instant confirmation & best direct rates.',
    focusKeywords: ['Dubai cruise experiences', 'Dubai boat tours', 'sunset cruise Dubai Marina', 'Dubai holiday packages'],
    canonicalUrl: 'https://celesteholidays.ae/experiences',
    robotsDirectives: 'index, follow',
    ogTitle: 'Dubai Cruise Tours & Yacht Experiences | Celeste Holidays',
    ogDescription: 'Browse luxury sunset cruises, dinner catamarans, and yacht tours in Dubai Marina.',
    ogImage: dubaiDinnerHeroImg,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Dubai Cruise Tours & Yacht Experiences | Celeste Holidays',
    twitterDescription: 'Instant booking for Dubai dinner cruises, catamarans, and yacht charters.',
    twitterImage: dubaiDinnerHeroImg,
    schemaType: 'TouristAttraction',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "TouristAttraction",
      "name": "Celeste Dubai Marina Catamaran & Yacht Excursions",
      "description": "Daily scheduled catamaran dinner cruises, golden hour sunset voyages, and private yacht charters.",
      "url": "https://celesteholidays.ae/experiences",
      "touristType": ["Families", "Couples", "Corporate Groups"]
    }, null, 2),
    h1Tag: 'Premier Maritime & Dubai Tour Experiences',
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'Experiences', url: '/experiences' }
    ],
    sitemapPriority: 0.9,
    sitemapChangeFreq: 'daily',
    seoScore: 92,
    auditFindings: [
      { type: 'good', message: 'Primary H1 tag matches page topic and focus keywords.' },
      { type: 'good', message: 'OpenGraph image is high-resolution (1200x800).' },
      { type: 'good', message: 'Breadcrumb trail mapped to Schema.org standards.' }
    ],
    updatedAt: '2026-11-10'
  },
  events: {
    pageId: 'events',
    pageTitle: 'Private Events & Yacht Celebrations',
    slug: '/events',
    metaTitle: 'Yacht Event Charters Dubai | Luxury Celebrations & Corporate Galas',
    metaDescription: 'Plan private birthday parties, luxury yacht weddings, and corporate product launches in Dubai Harbour Marina. Transparent hourly rates with Copthorne 5-star catering.',
    focusKeywords: [
      'yacht event Dubai',
      'yacht birthday party Dubai',
      'corporate yacht charter Dubai',
      'yacht wedding reception Dubai',
      'luxury catamaran event Dubai',
      'Dubai Harbour marina event venue'
    ],
    canonicalUrl: 'https://celesteholidays.ae/events',
    robotsDirectives: 'index, follow',
    ogTitle: 'Yacht Event Charters Dubai | Luxury Celebrations & Corporate Galas',
    ogDescription: 'Custom private celebrations & corporate galas aboard luxury catamarans and yachts at Dubai Harbour Slip 14.',
    ogImage: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=1200&auto=format&fit=crop&q=80',
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Yacht Event Charters Dubai | Luxury Celebrations & Corporate Galas',
    twitterDescription: 'Turnkey event delivery: DTCM permits, Copthorne 5-star catering, audio-visual stage, and professional crew.',
    twitterImage: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=1200&auto=format&fit=crop&q=80',
    schemaType: 'Event',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Event",
          "name": "Celeste Bespoke Yacht Celebrations & Corporate Events Dubai",
          "description": "Turnkey private yacht charters for birthday parties, weddings, corporate launches, and awards galas with 5-star Copthorne catering.",
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "eventStatus": "https://schema.org/EventScheduled",
          "location": {
            "@type": "Place",
            "name": "Dubai Harbour Marina Slip 14 Gate 1",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Marina Gate 1, Slip 14, Dubai Harbour",
              "addressLocality": "Dubai",
              "addressCountry": "AE"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": "25.0877",
              "longitude": "55.1415"
            }
          },
          "organizer": {
            "@type": "Organization",
            "name": "Celeste Holidays LLC",
            "url": "https://celesteholidays.ae",
            "telephone": "+971 55 932 3853"
          },
          "offers": {
            "@type": "Offer",
            "priceCurrency": "AED",
            "price": "650",
            "url": "https://celesteholidays.ae/#/events",
            "availability": "https://schema.org/InStock"
          }
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "How many guests can your yachts and catamarans accommodate for private events in Dubai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Our fleet accommodates intimate gatherings from 10 guests up to 200+ guests aboard our signature twin-hull catamarans and megayachts at Dubai Harbour Slip 14."
              }
            },
            {
              "@type": "Question",
              "name": "Can we book an event charter without food and bring our own catering?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes! Every event package has transparent options: with 5-star Copthorne Hotel catering or cruising-only (without food) where you can arrange self-catering with prior approval."
              }
            },
            {
              "@type": "Question",
              "name": "What DTCM permits and maritime approvals are required for yacht celebrations?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Celeste Holidays handles all DTCM event permits, Dubai Coastguard maritime clearances, and professional crew licensing as part of our turnkey service."
              }
            }
          ]
        }
      ]
    }, null, 2),
    h1Tag: 'Luxury Yacht & Catamaran Event Charters in Dubai Marina',
    h2Tags: [
      'Turnkey Maritime Event Packages & Curated Occasions',
      '5-Star Culinary Inclusions by Copthorne Hotel Dubai',
      'Transparent Hourly Operating Rates & Food Policies',
      'Dubai Harbour Marina Slip 14 Boarding & Logistics Guide',
      'Audiovisual Technology & Custom Event Production',
      'Frequently Asked Questions: Yacht Events & Private Charters'
    ],
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'Events & Celebrations', url: '/events' }
    ],
    sitemapPriority: 0.9,
    sitemapChangeFreq: 'weekly',
    seoScore: 98,
    auditFindings: [
      { type: 'good', message: 'Meta title length is 66 characters, keyword optimized.' },
      { type: 'good', message: 'Combined Event and FAQPage Schema.org structured data implemented.' },
      { type: 'good', message: 'H1 and all 6 H2 semantic headings mapped to high-intent search queries.' },
      { type: 'good', message: 'Canonical URL and social share cards verified.' }
    ],
    updatedAt: '2026-11-12'
  },
  about: {
    pageId: 'about',
    pageTitle: 'About Us / Brand Story',
    slug: '/about',
    metaTitle: 'About Celeste Holidays – Dubai Maritime Hospitality Leaders',
    metaDescription: 'Learn about Celeste Holidays LLC, our premier catamaran fleet, partnerships with Copthorne Hotel, and dedication to luxury hospitality in Dubai Harbour.',
    focusKeywords: ['About Celeste Holidays', 'Dubai yacht operators', 'Dubai Harbour marina company'],
    canonicalUrl: 'https://celesteholidays.ae/about',
    robotsDirectives: 'index, follow',
    ogTitle: 'About Celeste Holidays – Dubai Maritime Hospitality Leaders',
    ogDescription: 'Discover our journey, twin-hull catamarans, and 5-star culinary maritime standards.',
    ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'About Celeste Holidays – Dubai Maritime Hospitality Leaders',
    twitterDescription: 'Discover our luxury fleet, DTCM licensing, and corporate credentials.',
    twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    schemaType: 'TravelAgency',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "AboutPage",
      "mainEntity": {
        "@type": "Organization",
        "name": "Celeste Holidays LLC",
        "foundingLocation": "Dubai, UAE"
      }
    }, null, 2),
    h1Tag: 'About Celeste Holidays LLC',
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'About Us', url: '/about' }
    ],
    sitemapPriority: 0.7,
    sitemapChangeFreq: 'monthly',
    seoScore: 90,
    auditFindings: [
      { type: 'good', message: 'Solid keyword coverage with strong local Dubai context.' }
    ],
    updatedAt: '2026-11-10'
  },
  'why-us': {
    pageId: 'why-us',
    pageTitle: 'Why Choose Celeste',
    slug: '/why-us',
    metaTitle: 'Why Choose Celeste Holidays – Direct Rates & 5★ Service',
    metaDescription: 'Discover why travelers and corporate planners choose Celeste: guaranteed best rates, 5-star Copthorne catering, modern fleet, and 100% free cancellation.',
    focusKeywords: ['Why choose Celeste Holidays', 'best Dubai cruise company', 'Dubai yacht safety standards'],
    canonicalUrl: 'https://celesteholidays.ae/why-us',
    robotsDirectives: 'index, follow',
    ogTitle: 'Why Choose Celeste Holidays – Direct Rates & 5★ Service',
    ogDescription: 'Zero booking fees, 5-star catering, and certified maritime captains.',
    ogImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=1200&auto=format&fit=crop&q=80',
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Why Choose Celeste Holidays – Direct Rates & 5★ Service',
    twitterDescription: 'Direct booking perks, licensed DTCM guides, and spotless safety record.',
    twitterImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=1200&auto=format&fit=crop&q=80',
    schemaType: 'WebPage',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": "Why Choose Celeste Holidays LLC"
    }, null, 2),
    h1Tag: 'Why Celeste Holidays is Dubai’s Premier Choice',
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'Why Choose Us', url: '/why-us' }
    ],
    sitemapPriority: 0.7,
    sitemapChangeFreq: 'monthly',
    seoScore: 91,
    auditFindings: [
      { type: 'good', message: 'Clear call-to-actions and trust signals included.' }
    ],
    updatedAt: '2026-11-10'
  },
  contact: {
    pageId: 'contact',
    pageTitle: 'Contact & Boarding Location',
    slug: '/contact',
    metaTitle: 'Contact Celeste Holidays – Dubai Harbour Slip 14 Office',
    metaDescription: 'Get in touch with Celeste Holidays. Boarding at Dubai Harbour Marina Slip 14 Gate 1. Call +971 55 932 3853 or chat on WhatsApp for reservations.',
    focusKeywords: ['contact Celeste Holidays', 'Dubai Harbour Marina Slip 14', 'Celeste Cruise phone number', 'yacht booking office Dubai'],
    canonicalUrl: 'https://celesteholidays.ae/contact',
    robotsDirectives: 'index, follow',
    ogTitle: 'Contact Celeste Holidays – Dubai Harbour Slip 14 Office',
    ogDescription: 'Boarding directions, customer concierge hotline, and WhatsApp booking desk.',
    ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Contact Celeste Holidays – Dubai Harbour Slip 14 Office',
    twitterDescription: 'Find boarding gate, directions, and telephone hotline for immediate support.',
    twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
    schemaType: 'TravelAgency',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "ContactPage",
      "mainEntity": {
        "@type": "LocalBusiness",
        "name": "Celeste Holidays Boarding Gate",
        "telephone": "+971 55 932 3853",
        "email": "reservations@celestecruise.com",
        "address": "Dubai Harbour Marina Slip 14 Gate 1, Dubai, UAE"
      }
    }, null, 2),
    h1Tag: 'Contact & Dubai Harbour Boarding Information',
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'Contact Us', url: '/contact' }
    ],
    sitemapPriority: 0.8,
    sitemapChangeFreq: 'monthly',
    seoScore: 95,
    auditFindings: [
      { type: 'good', message: 'Local schema with NAP (Name, Address, Phone) correctly synchronized.' }
    ],
    updatedAt: '2026-11-10'
  },
  faqs: {
    pageId: 'faqs',
    pageTitle: 'Frequently Asked Questions (FAQ)',
    slug: '/faqs',
    metaTitle: 'Frequently Asked Questions | Celeste Holidays Dubai',
    metaDescription: 'Find answers on Dubai cruise boarding, 5-star halal dining, dress codes, weather policies, infant safety, and free 24-hour cancellation rules.',
    focusKeywords: ['Dubai cruise FAQs', 'dinner cruise dress code Dubai', 'Dubai yacht boarding times', 'Celeste cancellation policy'],
    canonicalUrl: 'https://celesteholidays.ae/faqs',
    robotsDirectives: 'index, follow',
    ogTitle: 'Frequently Asked Questions | Celeste Holidays Dubai',
    ogDescription: 'Got questions? Read all answers on Dubai Marina dinner cruises and yacht tours.',
    ogImage: dubaiDinnerHeroImg,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    twitterTitle: 'Frequently Asked Questions | Celeste Holidays Dubai',
    twitterDescription: 'Everything you need to know before stepping aboard our luxury catamarans.',
    twitterImage: dubaiDinnerHeroImg,
    schemaType: 'FAQPage',
    schemaJson: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "Where is the boarding location for the Celeste Dinner Cruise?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Boarding takes place at Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE. We recommend arriving 20-30 minutes prior to departure."
          }
        },
        {
          "@type": "Question",
          "name": "Is the buffet food 100% Halal certified?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes, all meals are prepared in partnership with executive chefs at the 5-star Copthorne Hotel and are strictly 100% Halal certified with extensive vegetarian and Jain options."
          }
        },
        {
          "@type": "Question",
          "name": "What is the cancellation policy?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "We provide a 100% free cancellation guarantee up to 24 hours prior to cruise departure. If weather conditions prevent sailing, full refunds or flexible reschedules are provided immediately."
          }
        }
      ]
    }, null, 2),
    h1Tag: 'Frequently Asked Questions',
    breadcrumbs: [
      { label: 'Home', url: '/' },
      { label: 'FAQs', url: '/faqs' }
    ],
    sitemapPriority: 0.7,
    sitemapChangeFreq: 'monthly',
    seoScore: 98,
    auditFindings: [
      { type: 'good', message: 'Rich Schema.org FAQPage JSON-LD enabled for rich search engine result snippets.' }
    ],
    updatedAt: '2026-11-10'
  }
};

// -------------------------------------------------------------
// INITIAL HEADER NAVIGATION MENU ITEMS (ADMIN CONFIGURABLE)
// -------------------------------------------------------------
export const INITIAL_HEADER_NAVIGATION: HeaderNavigationItem[] = [
  { id: 'nav-home', label: 'Home', route: 'storefront', visible: true, sortOrder: 1 },
  { id: 'nav-experiences', label: 'Experiences', route: 'experiences', visible: true, sortOrder: 2 },
  { id: 'nav-events', label: 'Events', route: 'events', visible: true, sortOrder: 3 },
  { id: 'nav-about', label: 'About', route: 'about', visible: true, sortOrder: 4 },
  { id: 'nav-why-us', label: 'Advantage', route: 'why-us', visible: true, sortOrder: 5 },
  { id: 'nav-contact', label: 'Contact', route: 'contact', visible: true, sortOrder: 6 },
  { id: 'nav-faqs', label: 'FAQs', route: 'faqs', visible: true, sortOrder: 7 }
];

// -------------------------------------------------------------
// INITIAL TOP ANNOUNCEMENT BANNER
// -------------------------------------------------------------
export const INITIAL_ANNOUNCEMENT_BANNER: AnnouncementBannerConfig = {
  enabled: true,
  text: '✨ Early Sunset & Starlight Cruise Offer: Save 15% with promo code CELESTE2026 on all online direct bookings!',
  badge: 'Special Offer',
  linkText: 'Book Direct & Save',
  linkRoute: 'experiences',
  bgColor: '#0047b3',
  textColor: '#ffffff',
  dismissible: true
};

// -------------------------------------------------------------
// INITIAL HERO SLIDER CONFIGURATION
// -------------------------------------------------------------
export const INITIAL_HERO_SLIDES: HeroSlideConfig[] = [
  {
    id: 'dinner-cruise',
    title: 'Dubai Marina Luxury Dinner Cruise',
    subtitle: 'Glide Past Ain Dubai & JBR on Our Signature Twin-Hull Catamaran',
    badge: '5-Star Copthorne Dining · Live Tanura Folk Dance · Starlight Skyline',
    description: 'Step aboard Celeste Cruise for an enchanting maritime evening under the illuminated Dubai Marina skyline. Indulge in an international 5-star buffet prepared by the Copthorne Hotel, live Tanura dance, acoustic rhythms, and unlimited chilled refreshments from our panoramic salon or breezy open sky deck.',
    image: dubaiDinnerHeroImg,
    ctaText: 'Reserve Dinner Cruise',
    ctaRoute: 'experiences',
    category: 'Dinner Cruise',
    active: true,
    sortOrder: 1,
    highlights: [
      { title: 'Dinner Buffet', detail: 'Copthorne Hotel 5-Star Cuisine' },
      { title: '2 Hours Cruise', detail: 'Dubai Marina, JBR & Ain Dubai' },
      { title: 'Live Entertainment', detail: 'Tanura Dance & Darbuka Shows' },
      { title: 'Dining Choices', detail: '100% Halal Veg & Non-Veg Menus' },
      { title: 'Unlimited Drinks', detail: 'Chilled Juices & Soft Refreshments' },
      { title: 'Instant Confirmation', detail: 'Digital Boarding Pass via QR' }
    ]
  },
  {
    id: 'sunset-cruise',
    title: 'Golden Hour Sunset Catamaran Cruise',
    subtitle: 'Bask in Warm Sunset Glows Along Dubai Harbour & Bluewaters Lagoon',
    badge: 'Golden Hour Panoramas · Chilled Artisan Mocktails · Coastal Breeze',
    description: 'Experience magical coastal sunsets as the Arabian sun dips below the Bluewaters skyline. Sip handcrafted mocktails, savor fresh canapés, and capture unobstructed 360-degree photos of Ain Dubai and Palm Jumeirah during the most breathtaking hour of the day.',
    image: sunsetCatamaranImg,
    ctaText: 'Explore Sunset Cruise',
    ctaRoute: 'experiences',
    category: 'Sunset Cruise',
    active: true,
    sortOrder: 2,
    highlights: [
      { title: 'Golden Hour Timing', detail: 'Daily 17:00 – 19:00 Departure' },
      { title: 'Welcome Drinks', detail: 'Artisan Mocktails & Refreshments' },
      { title: 'Photogenic Views', detail: 'Burj Al Arab & Ain Dubai Vistas' },
      { title: 'Comfortable Decks', detail: 'Open Flybridge & Shaded Salons' },
      { title: 'Artisan Canapés', detail: 'Savory Mezze & Seasonal Pastries' },
      { title: 'Twin-Hull Stability', detail: 'Wave-Steady Coastal Cruising' }
    ]
  },
  {
    id: 'private-charters',
    title: 'Exclusive VIP Megayacht & Private Charters',
    subtitle: 'Bespoke Charters for Birthdays, Corporate Galas & Milestone Celebrations',
    badge: 'Private Twin-Deck Fleet · Custom Gourmet Catering · Red Carpet Boarding',
    description: 'Celebrate milestone anniversaries, executive corporate retreats, or romantic celebrations on private waters. Our luxury vessels feature custom international catering, professional sound systems, DJ setups, and dedicated captain and crew.',
    image: dubaiMegayachtHeroImg,
    ctaText: 'Plan Private Event',
    ctaRoute: 'events',
    category: 'Yacht Tours',
    active: true,
    sortOrder: 3,
    highlights: [
      { title: 'Flexible Duration', detail: '2 to 8 Hours Private Charter' },
      { title: 'Capacity Range', detail: '10 to 250 Guests Fleet Options' },
      { title: 'Audio & Visual', detail: 'Integrated Bluetooth Sound & Mic' },
      { title: 'DTCM Licensed', detail: 'Full Maritime SOLAS Compliance' },
      { title: 'Live BBQ Grill', detail: 'Chef-Manned Flybridge Catering' },
      { title: 'Dedicated Crew', detail: 'Licensed Captain & VIP Hosts' }
    ]
  }
];

// -------------------------------------------------------------
// INITIAL CMS CUSTOM WEBPAGES
// -------------------------------------------------------------
export const INITIAL_CMS_PAGES: CmsPage[] = [
  {
    id: 'page-yacht-charters',
    title: 'Private Yacht Charters & Catamaran Buyouts',
    slug: 'private-yacht-charters',
    isCustom: true,
    active: true,
    showInNav: true,
    navLabel: 'Yacht Charters',
    seo: {
      pageId: 'page-yacht-charters',
      pageTitle: 'Private Yacht Charters & Catamaran Buyouts',
      slug: '/page/private-yacht-charters',
      metaTitle: 'Private Yacht Charters Dubai – Catamarans & Megayachts',
      metaDescription: 'Charter luxury 52ft to 85ft yachts and twin-deck catamarans in Dubai Harbour. Hourly rates from AED 850/hr with certified captain and crew.',
      focusKeywords: ['private yacht charter Dubai', 'catamaran rental Dubai Marina', 'megayacht buyout Dubai'],
      canonicalUrl: 'https://celesteholidays.ae/page/private-yacht-charters',
      robotsDirectives: 'index, follow',
      ogTitle: 'Private Yacht Charters Dubai – Catamarans & Megayachts',
      ogDescription: 'Luxury private yacht and catamaran charters with captain, crew, and sound system.',
      ogImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=1200&auto=format&fit=crop&q=80',
      ogType: 'website',
      twitterCard: 'summary_large_image',
      twitterTitle: 'Private Yacht Charters Dubai – Catamarans & Megayachts',
      twitterDescription: 'Hourly and full-day private charters in Dubai Harbour Slip 14.',
      twitterImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=1200&auto=format&fit=crop&q=80',
      schemaType: 'TouristAttraction',
      schemaJson: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "TouristAttraction",
        "name": "Private Yacht Charters Dubai by Celeste Holidays"
      }, null, 2),
      h1Tag: 'Private Luxury Yacht & Catamaran Charters in Dubai',
      breadcrumbs: [
        { label: 'Home', url: '/' },
        { label: 'Private Yacht Charters', url: '/page/private-yacht-charters' }
      ],
      sitemapPriority: 0.8,
      sitemapChangeFreq: 'weekly',
      seoScore: 93,
      auditFindings: [
        { type: 'good', message: 'Comprehensive on-page SEO targeting high-intent yacht charter queries.' }
      ],
      updatedAt: '2026-11-10'
    },
    sections: [
      {
        id: 'sec-hero-yacht',
        type: 'hero',
        title: 'Hero Section',
        active: true,
        sortOrder: 1,
        config: {
          headline: 'Experience Dubai Waters Exclusively with Private Fleet Charters',
          description: 'Step into unparalleled luxury aboard our private motor yachts and catamarans. Hourly charter rates starting from AED 850/hr including fuel, ice, soft beverages, sound systems, and certified crew.',
          imageUrl: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=1600&auto=format&fit=crop&q=80',
          ctaPrimaryText: 'Request Charter Quote',
          ctaPrimaryRoute: 'contact',
          ctaSecondaryText: 'Explore Fleet',
          ctaSecondaryRoute: 'experiences'
        }
      },
      {
        id: 'sec-cards-fleet',
        type: 'cards_grid',
        title: 'Fleet Categories',
        active: true,
        sortOrder: 2,
        config: {
          cards: [
            {
              id: 'c1',
              title: '52ft Luxury Sport Yacht',
              description: 'Accommodates up to 15 guests with shaded flybridge, forward sunbed cushions, and bluetooth sound.',
              imageUrl: yachtMarinaImg,
              badge: 'From AED 850/hr'
            },
            {
              id: 'c2',
              title: '64ft Sunseeker Manhattan',
              description: 'Tri-cabin luxury layout with spacious flybridge BBQ grill, swim platform, and master stateroom.',
              imageUrl: dubaiMegayachtHeroImg,
              badge: 'From AED 1,150/hr'
            },
            {
              id: 'c3',
              title: '85ft Twin-Deck Megayacht',
              description: 'Flagship celebration vessel for up to 150 guests with international buffet salon and dance deck.',
              imageUrl: dubaiDinnerHeroImg,
              badge: 'From AED 2,400/hr'
            }
          ]
        }
      },
      {
        id: 'sec-contact-details',
        type: 'contact_details',
        title: 'Charter Concierge Desk',
        active: true,
        sortOrder: 3,
        config: {
          contactPhone: '+971 55 932 3853',
          contactEmail: 'charters@celesteholidays.ae',
          whatsappNumber: '+971 55 932 3853',
          addressText: 'Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE',
          workingHours: 'Open 24/7 for Private Charter Bookings'
        }
      }
    ],
    createdAt: '2026-11-01',
    updatedAt: '2026-11-10'
  }
];

// -------------------------------------------------------------
// INITIAL WEBSITE CONTACT & PIER DETAILS
// -------------------------------------------------------------
export const INITIAL_WEBSITE_CONTACT: CmsWebsiteContact = {
  companyName: 'Celeste Holidays Destination Management LLC',
  supportPhone: '+971 55 932 3853',
  supportEmail: 'reservations@celestecruise.com',
  whatsappNumber: '+971 55 932 3853',
  berthLocation: 'Slip 14, Marina Gate 1, Dubai Harbour Marina',
  officeAddress: 'Slip 14, Gate 1, Dubai Harbour Marina, Dubai, United Arab Emirates',
  openingHours: 'Daily 08:00 AM – 11:00 PM (Gulf Standard Time)',
  emergencyHotline: '+971 50 123 4567',
  googleMapsEmbedUrl: 'https://maps.google.com/?q=Dubai+Harbour+Marina'
};

// -------------------------------------------------------------
// INITIAL ACCOUNTS & FINANCE TRANSACTIONS & INVOICES (AED)
// Dates centered around Nov 2026 (Daily 2026-11-17, Weekly Nov 11-17, Monthly Nov & Oct 2026)
// -------------------------------------------------------------
export const INITIAL_ACCOUNTING_TRANSACTIONS: AccountingTransaction[] = [
  {
    id: 'acc-tx-1001',
    refNo: 'TXN-2026-1148',
    date: '2026-11-17',
    type: 'sale',
    category: 'Cruise Ticket Sales',
    partyName: 'Direct Storefront Guests (14 Pax)',
    description: 'Lotus Megayacht Dinner Cruise · Starlight 20:00 Slot (Upper Sky Deck)',
    paymentMethod: 'Card / Gateway',
    subtotalAED: 4800,
    vatAED: 240,
    totalAED: 5040,
    status: 'Cleared',
    linkedInvoiceId: 'inv-2026-0815',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1002',
    refNo: 'TXN-2026-1147',
    date: '2026-11-17',
    type: 'purchase',
    category: 'Hotel Catering Supply',
    partyName: 'Copthorne Hotel Dubai Marina',
    description: 'Daily 5-Star Halal Dinner Buffet & Live Station Catering Batch #Nov17',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 2200,
    vatAED: 110,
    totalAED: 2310,
    status: 'Cleared',
    linkedInvoiceId: 'bill-2026-0312',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1003',
    refNo: 'TXN-2026-1146',
    date: '2026-11-17',
    type: 'receipt',
    category: 'B2B Partner Settlement',
    partyName: 'Emirates Voyages DWC-LLC',
    description: 'Part settlement of November wholesale cruise credit ledger',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 12000,
    vatAED: 0,
    totalAED: 12000,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1004',
    refNo: 'TXN-2026-1145',
    date: '2026-11-16',
    type: 'payment',
    category: 'Marine Fuel & Diesel',
    partyName: 'ENOC Marine Bunkering Dubai',
    description: 'Catamaran & 64ft Sunseeker marine diesel refuel at Dubai Harbour',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 3400,
    vatAED: 170,
    totalAED: 3570,
    status: 'Cleared',
    linkedInvoiceId: 'bill-2026-0311',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1005',
    refNo: 'TXN-2026-1144',
    date: '2026-11-15',
    type: 'sale',
    category: 'Private Yacht Charter',
    partyName: 'Nexus Tech MENA Corporate',
    description: '4-Hour Private Catamaran Product Launch Charter (85 Guests + BBQ)',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 18500,
    vatAED: 925,
    totalAED: 19425,
    status: 'Cleared',
    linkedInvoiceId: 'inv-2026-0814',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1006',
    refNo: 'TXN-2026-1143',
    date: '2026-11-14',
    type: 'receipt',
    category: 'OTA Channel Payout',
    partyName: 'Viator / TripAdvisor Experiences',
    description: 'Weekly net payout batch for Sunset & Dinner Cruise bookings',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 14650,
    vatAED: 0,
    totalAED: 14650,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1007',
    refNo: 'TXN-2026-1142',
    date: '2026-11-12',
    type: 'payment',
    category: 'Entertainment & Crew',
    partyName: 'Al-Noor Cultural Artists LLC',
    description: 'Weekly Tanura Folk Dancers & Darbuka percussionist contract payout',
    paymentMethod: 'Cash',
    subtotalAED: 2800,
    vatAED: 0,
    totalAED: 2800,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1008',
    refNo: 'TXN-2026-1141',
    date: '2026-11-08',
    type: 'purchase',
    category: 'Marina Berth & Docking',
    partyName: 'Dubai Harbour Marina Authority',
    description: 'Monthly Berth Slip 14 Gate 1 commercial mooring & shore power',
    paymentMethod: 'Cheque',
    subtotalAED: 9500,
    vatAED: 475,
    totalAED: 9975,
    status: 'Pending',
    linkedInvoiceId: 'bill-2026-0310',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1009',
    refNo: 'TXN-2026-1140',
    date: '2026-11-04',
    type: 'sale',
    category: 'Holiday Home Suites',
    partyName: 'Tariq Mansoor Al-Husseini',
    description: '4-Night Armani Fountain Suite corporate stay + Tourism Dirham',
    paymentMethod: 'B2B Credit',
    subtotalAED: 14970,
    vatAED: 750,
    totalAED: 15720,
    status: 'Pending',
    linkedInvoiceId: 'inv-2026-0813',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1010',
    refNo: 'TXN-2026-1098',
    date: '2026-10-28',
    type: 'payment',
    category: 'Staff Payroll & Crew',
    partyName: 'Marine Crew & Concierge Payroll',
    description: 'October 2026 salaried captains, stewards & office accounting payroll',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 34500,
    vatAED: 0,
    totalAED: 34500,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1011',
    refNo: 'TXN-2026-0942',
    date: '2026-09-19',
    type: 'sale',
    category: 'Sunset Catamaran',
    partyName: 'GetYourGuide Global Payout',
    description: 'September Sunset & Cruise Charter wholesale allotment settlement',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 22400,
    vatAED: 1120,
    totalAED: 23520,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1012',
    refNo: 'TXN-2026-0915',
    date: '2026-09-06',
    type: 'purchase',
    category: 'Vessel Maintenance',
    partyName: 'Gulf Craft Marine Services LLC',
    description: 'Annual hull antifouling & engine overhaul service for 64ft yacht',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 11200,
    vatAED: 560,
    totalAED: 11760,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  },
  {
    id: 'acc-tx-1013',
    refNo: 'TXN-2025-1890',
    date: '2025-12-31',
    type: 'sale',
    category: 'Private Yacht Charter',
    partyName: 'New Year Eve Fireworks VIP Charter',
    description: 'Year-End NYE 2025 Marina & Palm Fireworks Exclusive Charter',
    paymentMethod: 'Bank Transfer',
    subtotalAED: 42000,
    vatAED: 2100,
    totalAED: 44100,
    status: 'Cleared',
    createdBy: 'Nadia Al Mansoori'
  }
];

export const INITIAL_ACCOUNTING_INVOICES: AccountingInvoice[] = [
  {
    id: 'inv-2026-0815',
    invoiceNumber: 'INV-2026-0815',
    type: 'sales_invoice',
    issueDate: '2026-11-17',
    dueDate: '2026-11-17',
    partyName: 'Direct Storefront Guests (Batch #Nov17)',
    partyEmail: 'reservations@celestecruise.com',
    category: 'Cruise Ticket Sales',
    items: [
      { description: 'Lotus Megayacht Dinner Cruise - Upper Deck (10 Adults)', qty: 10, unitPriceAED: 360 },
      { description: 'Lotus Megayacht Dinner Cruise - Main Deck (4 Adults)', qty: 4, unitPriceAED: 300 }
    ],
    subtotalAED: 4800,
    vatAED: 240,
    totalAED: 5040,
    paidAmountAED: 5040,
    status: 'Paid',
    notes: 'Settled via Stripe UAE 3D Secure online checkout.'
  },
  {
    id: 'inv-2026-0814',
    invoiceNumber: 'INV-2026-0814',
    type: 'sales_invoice',
    issueDate: '2026-11-15',
    dueDate: '2026-11-22',
    partyName: 'Nexus Tech MENA Corporate',
    partyEmail: 'events@nexustech.ae',
    trn: '100518294000003',
    category: 'Private Yacht Charter',
    items: [
      { description: '4-Hour Catamaran Charter (Dubai Harbour Slip 14)', qty: 4, unitPriceAED: 3000 },
      { description: 'Copthorne 5-Star Gala Buffet & Live BBQ (85 Guests)', qty: 1, unitPriceAED: 6500 }
    ],
    subtotalAED: 18500,
    vatAED: 925,
    totalAED: 19425,
    paidAmountAED: 19425,
    status: 'Paid',
    notes: 'Corporate VAT Tax Invoice settled via ENBD Bank Transfer.'
  },
  {
    id: 'inv-2026-0813',
    invoiceNumber: 'INV-2026-0813',
    type: 'sales_invoice',
    issueDate: '2026-11-04',
    dueDate: '2026-11-19',
    partyName: 'Emirates Voyages DWC-LLC (Re: Tariq Al-Husseini)',
    partyEmail: 'accounts@emiratesvoyages.com',
    trn: '100492817200003',
    category: 'Holiday Home Suites',
    items: [
      { description: 'Armani Hotel Fountain Suite (4 Nights B2B Wholesale)', qty: 4, unitPriceAED: 3400 },
      { description: 'Tourism Dirham & Service Charge', qty: 1, unitPriceAED: 1370 }
    ],
    subtotalAED: 14970,
    vatAED: 750,
    totalAED: 15720,
    paidAmountAED: 0,
    status: 'Pending',
    notes: 'Net-15 B2B credit facility invoice due 19 Nov 2026.'
  },
  {
    id: 'bill-2026-0312',
    invoiceNumber: 'BILL-2026-0312',
    type: 'purchase_bill',
    issueDate: '2026-11-17',
    dueDate: '2026-11-17',
    partyName: 'Copthorne Hotel Dubai Marina',
    partyEmail: 'billing@copthorne-dubai.ae',
    trn: '100239104800003',
    category: 'Hotel Catering Supply',
    items: [
      { description: '5-Star Halal Buffet Preparation & Chafing Setup (Nov 17)', qty: 1, unitPriceAED: 2200 }
    ],
    subtotalAED: 2200,
    vatAED: 110,
    totalAED: 2310,
    paidAmountAED: 2310,
    status: 'Paid',
    notes: 'Daily catering contract batch paid.'
  },
  {
    id: 'bill-2026-0310',
    invoiceNumber: 'BILL-2026-0310',
    type: 'purchase_bill',
    issueDate: '2026-11-08',
    dueDate: '2026-11-15',
    partyName: 'Dubai Harbour Marina Authority',
    partyEmail: 'billing@dubaiharbour.ae',
    trn: '100119044200003',
    category: 'Marina Berth & Docking',
    items: [
      { description: 'Berth Slip 14 Gate 1 Monthly Commercial Lease (Nov 2026)', qty: 1, unitPriceAED: 9500 }
    ],
    subtotalAED: 9500,
    vatAED: 475,
    totalAED: 9975,
    paidAmountAED: 0,
    status: 'Overdue',
    notes: 'Awaiting cheque clearance / bank release for November berth lease.'
  }
];

export const INITIAL_CHART_OF_ACCOUNTS: ChartOfAccount[] = [
  // ASSETS (1000-1999)
  { id: 'coa-1010', code: '1010', name: 'Petty Cash & Dock Counter', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 12000, active: true, isSystem: true, description: 'On-site cash float at Dubai Harbour Slip 14' },
  { id: 'coa-1020', code: '1020', name: 'ENBD Corporate Bank (AED)', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 185000, active: true, isSystem: true, description: 'Primary operating corporate bank account' },
  { id: 'coa-1030', code: '1030', name: 'Card & OTA Gateway Clearing', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 18500, active: true, isSystem: true, description: 'Stripe UAE / Viator / GYG unsettled payouts' },
  { id: 'coa-1100', code: '1100', name: 'Accounts Receivable (B2B)', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 0, active: true, isSystem: true, description: 'Unpaid customer & travel agency credit invoices' },
  { id: 'coa-1200', code: '1200', name: 'Prepaid Insurance & Marina Permits', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 24000, active: true, description: 'Annual DTCM & marine hull prepayments' },
  { id: 'coa-1500', code: '1500', name: 'Marine Vessels & Yacht Equipment', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 420000, active: true, description: 'Owned catamarans, tenders & catering fixtures' },

  // LIABILITIES (2000-2999)
  { id: 'coa-2010', code: '2010', name: 'Accounts Payable (Vendors)', accountClass: 'Liability', normalBalance: 'Credit', openingBalanceAED: 0, active: true, isSystem: true, description: 'Unpaid supplier & marina vendor bills' },
  { id: 'coa-2100', code: '2100', name: 'Output VAT Payable (UAE 5%)', accountClass: 'Liability', normalBalance: 'Credit', openingBalanceAED: 0, active: true, isSystem: true, description: 'FTA 5% VAT collected on taxable sales' },
  { id: 'coa-2110', code: '2110', name: 'Input VAT Recoverable (UAE 5%)', accountClass: 'Asset', normalBalance: 'Debit', openingBalanceAED: 0, active: true, isSystem: true, description: 'Recoverable 5% VAT paid on supplier bills' },
  { id: 'coa-2200', code: '2200', name: 'Guest Advance Deposits', accountClass: 'Liability', normalBalance: 'Credit', openingBalanceAED: 14500, active: true, description: 'Advance deposits for upcoming private charters' },

  // EQUITY (3000-3999)
  { id: 'coa-3010', code: '3010', name: 'Owner Share Capital', accountClass: 'Equity', normalBalance: 'Credit', openingBalanceAED: 500000, active: true, isSystem: true, description: 'Registered LLC paid-up share capital' },
  { id: 'coa-3100', code: '3100', name: 'Retained Earnings', accountClass: 'Equity', normalBalance: 'Credit', openingBalanceAED: 145000, active: true, isSystem: true, description: 'Prior fiscal period accumulated earnings' },

  // REVENUE (4000-4999)
  { id: 'coa-4010', code: '4010', name: 'Cruise Ticket Sales', accountClass: 'Revenue', normalBalance: 'Credit', openingBalanceAED: 0, active: true, description: 'Dinner cruise & sightseeing ticket revenue' },
  { id: 'coa-4020', code: '4020', name: 'Private Yacht Charter', accountClass: 'Revenue', normalBalance: 'Credit', openingBalanceAED: 0, active: true, description: 'Corporate & VIP private yacht charters' },
  { id: 'coa-4030', code: '4030', name: 'Sunset Catamaran', accountClass: 'Revenue', normalBalance: 'Credit', openingBalanceAED: 0, active: true, description: 'Sunset sailing & OTA wholesale allotments' },
  { id: 'coa-4040', code: '4040', name: 'Holiday Home Suites', accountClass: 'Revenue', normalBalance: 'Credit', openingBalanceAED: 0, active: true, description: 'DTCM holiday home stays & penthouse suites' },
  { id: 'coa-4050', code: '4050', name: 'Combo & Tour Packages', accountClass: 'Revenue', normalBalance: 'Credit', openingBalanceAED: 0, active: true, description: 'Bundled excursions & city tours' },

  // EXPENSES & COGS (5000-6999)
  { id: 'coa-5010', code: '5010', name: 'Hotel Catering Supply', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: '5-star onboard dining & beverage catering' },
  { id: 'coa-5020', code: '5020', name: 'Marine Fuel & Diesel', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'ENOC marine bunkering & vessel fuel' },
  { id: 'coa-5030', code: '5030', name: 'Marina Berth & Docking', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'Dubai Harbour mooring & shore power fees' },
  { id: 'coa-5040', code: '5040', name: 'Vessel Maintenance', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'Hull service, dry dock & mechanical repairs' },
  { id: 'coa-6010', code: '6010', name: 'Staff Payroll & Crew', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'Captains, marine crew & back-office payroll' },
  { id: 'coa-6020', code: '6020', name: 'Entertainment & Crew', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'Live performers, Tanura artists & musicians' },
  { id: 'coa-6030', code: '6030', name: 'Office, Admin & Depreciation', accountClass: 'Expense', normalBalance: 'Debit', openingBalanceAED: 0, active: true, description: 'General administrative & non-cash adjustments' }
];

export const INITIAL_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'jv-1001',
    voucherNo: 'JV-2026-0001',
    date: '2026-11-01',
    memo: 'Monthly amortization of annual DTCM & Marine Hull Insurance prepayment',
    reference: 'INS-NOV-2026',
    lines: [
      { id: 'jvl-1', accountCode: '6030', accountName: 'Office, Admin & Depreciation', accountClass: 'Expense', debitAED: 2000, creditAED: 0, memo: 'November 1/12th insurance amortization' },
      { id: 'jvl-2', accountCode: '1200', accountName: 'Prepaid Insurance & Marina Permits', accountClass: 'Asset', debitAED: 0, creditAED: 2000, memo: 'Reduce prepaid asset balance' }
    ],
    totalDebitAED: 2000,
    totalCreditAED: 2000,
    status: 'Posted',
    createdBy: 'Nadia Al Mansoori',
    createdAt: '2026-11-01 09:30'
  },
  {
    id: 'jv-1002',
    voucherNo: 'JV-2026-0002',
    date: '2026-11-10',
    memo: 'Transfer settled Stripe UAE gateway batch into ENBD Corporate Bank',
    reference: 'STRP-BATCH-441',
    lines: [
      { id: 'jvl-3', accountCode: '1020', accountName: 'ENBD Corporate Bank (AED)', accountClass: 'Asset', debitAED: 14500, creditAED: 0, memo: 'Bank deposit cleared' },
      { id: 'jvl-4', accountCode: '1030', accountName: 'Card & OTA Gateway Clearing', accountClass: 'Asset', debitAED: 0, creditAED: 14500, memo: 'Clear Stripe clearing receivable' }
    ],
    totalDebitAED: 14500,
    totalCreditAED: 14500,
    status: 'Posted',
    createdBy: 'Nadia Al Mansoori',
    createdAt: '2026-11-10 14:15'
  }
];

export const INITIAL_WHATSAPP_TEMPLATES: WhatsAppTemplate[] = [
  {
    id: 'wa-tpl-boarding-reminder',
    name: 'celeste_daily_boarding_reminder',
    displayName: 'Daily Departure & Boarding Reminder',
    category: 'UTILITY',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'Boarding Pass & Departure Reminder · {{1}}',
    bodyText:
      'Hello {{1}}, your {{2}} is confirmed for {{3}} at {{4}} ({{5}}). Please arrive 25 minutes early at {{6}}. Party: {{7}}. Balance: {{8}}.',
    footerText: 'Celeste Holidays LLC · Dubai Harbour Slip 14 Gate 1',
    variableOrder: [
      'guest_name',
      'product_title',
      'date',
      'time_slot',
      'booking_id',
      'pickup_location',
      'total_guests',
      'due_amount'
    ],
    buttons: [
      { type: 'QUICK_REPLY', text: 'On my way' },
      { type: 'QUICK_REPLY', text: 'Need Directions' }
    ],
    metaTemplateId: 'meta_tpl_904218',
    recommendedCohort: 'not_checked_in',
    createdAt: '2026-11-01',
    updatedAt: '2026-11-15',
    sentCount: 142
  },
  {
    id: 'wa-tpl-pickup-dispatch',
    name: 'celeste_pickup_driver_dispatch',
    displayName: 'Hotel Pickup & Chauffeur Alert',
    category: 'UTILITY',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'Chauffeur Dispatch · {{1}}',
    bodyText:
      'Dear {{1}}, our transfer vehicle is scheduled for {{2}} pickup from {{3}} on {{4}} ({{5}}). Booking Ref: {{6}}. Please be ready at the main hotel lobby 10 mins prior.',
    footerText: 'Celeste Fleet Concierge · +971 55 932 3853',
    variableOrder: [
      'guest_name',
      'product_title',
      'pickup_location',
      'date',
      'time_slot',
      'booking_id'
    ],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Ready in Lobby' },
      { type: 'QUICK_REPLY', text: 'Call Driver' }
    ],
    metaTemplateId: 'meta_tpl_904219',
    recommendedCohort: 'pickup_service',
    createdAt: '2026-11-02',
    updatedAt: '2026-11-16',
    sentCount: 89
  },
  {
    id: 'wa-tpl-vip-upgrade',
    name: 'celeste_vip_deck_upgrade_offer',
    displayName: 'Gold VIP & Upper Sky Deck Upgrade',
    category: 'MARKETING',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'Exclusive VIP Deck Upgrade Offer',
    bodyText:
      'Hi {{1}}! Enhance your {{2}} on {{3}} at {{4}}. Upgrade from {{5}} to our Open-Air Upper Sky Deck & Gold VIP Seafood Grill for just AED 95/guest (40% off pier price). Reply UPGRADE to reserve seats for {{6}}.',
    footerText: 'Limited upper-deck lounge tables · Reply STOP to opt out',
    variableOrder: [
      'guest_name',
      'product_title',
      'date',
      'time_slot',
      'package_deck',
      'total_guests'
    ],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Upgrade to VIP' },
      { type: 'QUICK_REPLY', text: 'Keep Current Deck' }
    ],
    metaTemplateId: 'meta_tpl_904220',
    recommendedCohort: 'standard_main_deck',
    createdAt: '2026-11-05',
    updatedAt: '2026-11-18',
    sentCount: 64
  },
  {
    id: 'wa-tpl-celebration-addon',
    name: 'celeste_celebration_cake_addon',
    displayName: 'Birthday & Celebration Table Add-On',
    category: 'MARKETING',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'Make Your Dubai Voyage Unforgettable',
    bodyText:
      'Hello {{1}}, celebrating a birthday or anniversary on {{2}} ({{3}})? Pre-order a chilled non-alcoholic sparkling bottle, floral table setup & artisan cake for AED 140 ready at boarding ({{4}}).',
    footerText: 'Celeste Concierge · Reply STOP to unsubscribe',
    variableOrder: ['guest_name', 'product_title', 'date', 'booking_id'],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Add Celebration Cake' },
      { type: 'QUICK_REPLY', text: 'View Packages' }
    ],
    metaTemplateId: 'meta_tpl_904221',
    recommendedCohort: 'all_active',
    createdAt: '2026-11-06',
    updatedAt: '2026-11-18',
    sentCount: 41
  },
  {
    id: 'wa-tpl-private-yacht-promo',
    name: 'celeste_private_yacht_combo_promo',
    displayName: '20% Off Private Yacht & Desert Safari Promo',
    category: 'MARKETING',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'VIP Guest Privilege · 20% Off Next Booking',
    bodyText:
      'Thank you for choosing Celeste Holidays, {{1}}! As a confirmed guest ({{2}}), enjoy 20% off our 64ft Sunseeker Private Yacht Charter or Red Dunes VIP Safari this week. Quote {{3}} with our concierge.',
    footerText: 'Valid 14 days · Reply STOP to opt out',
    variableOrder: ['guest_name', 'product_title', 'booking_id'],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Claim 20% Offer' },
      { type: 'QUICK_REPLY', text: 'See Yacht Fleet' }
    ],
    metaTemplateId: 'meta_tpl_904222',
    recommendedCohort: 'checked_in',
    createdAt: '2026-11-08',
    updatedAt: '2026-11-19',
    sentCount: 53
  },
  {
    id: 'wa-tpl-noshow-recovery',
    name: 'celeste_noshow_reschedule_care',
    displayName: 'No-Show Rebooking & Guest Care',
    category: 'MARKETING',
    language: 'en_US',
    status: 'APPROVED',
    headerText: 'We Missed You at Boarding · {{1}}',
    bodyText:
      'Hi {{1}}, we noticed your party missed {{2}} on {{3}} ({{4}}). Our team can transfer booking {{5}} to tomorrow or any date within 7 days at zero penalty. Reply to confirm your new sailing time.',
    footerText: 'Celeste Guest Relations · Reply STOP to opt out',
    variableOrder: ['guest_name', 'product_title', 'date', 'time_slot', 'booking_id'],
    buttons: [
      { type: 'QUICK_REPLY', text: 'Reschedule Tomorrow' },
      { type: 'QUICK_REPLY', text: 'Speak to Agent' }
    ],
    metaTemplateId: 'meta_tpl_904223',
    recommendedCohort: 'no_show',
    createdAt: '2026-11-10',
    updatedAt: '2026-11-20',
    sentCount: 19
  }
];

export const INITIAL_WHATSAPP_RULES: WhatsAppDailyCampaignRule[] = [
  {
    id: 'wa-rule-morning-boarding',
    name: 'Morning Manifest Boarding Reminders',
    description: 'Sends berth gate, arrival time, and onboard balance to all active guests departing today.',
    scheduleTime: '08:30 AM GST',
    cohort: 'not_checked_in',
    templateId: 'wa-tpl-boarding-reminder',
    enabled: true,
    lastRunDate: shiftRelativeLocalDate(-1),
    lastSentCount: 14
  },
  {
    id: 'wa-rule-pickup-dispatch',
    name: 'Hotel Pickup Chauffeur Confirmation',
    description: 'Confirms hotel lobby pickup window and transfer vehicle for all manifest pickup guests.',
    scheduleTime: '11:00 AM GST',
    cohort: 'pickup_service',
    templateId: 'wa-tpl-pickup-dispatch',
    enabled: true,
    lastRunDate: shiftRelativeLocalDate(-1),
    lastSentCount: 9
  },
  {
    id: 'wa-rule-vip-upsell',
    name: 'Pre-Departure Upper Deck & Gold VIP Upsell',
    description: 'Promotes discounted Upper Sky Deck & VIP Lobster upgrade to Standard/Main Deck guests.',
    scheduleTime: '01:30 PM GST',
    cohort: 'standard_main_deck',
    templateId: 'wa-tpl-vip-upgrade',
    enabled: true,
    lastRunDate: shiftRelativeLocalDate(-1),
    lastSentCount: 6
  },
  {
    id: 'wa-rule-post-cruise-promo',
    name: 'Post-Check-In 20% Yacht & Safari Marketing',
    description: 'Sends repeat-guest 20% privilege voucher to checked-in and completed manifest guests.',
    scheduleTime: '09:30 PM GST',
    cohort: 'checked_in',
    templateId: 'wa-tpl-private-yacht-promo',
    enabled: false,
    lastRunDate: shiftRelativeLocalDate(-2),
    lastSentCount: 11
  }
];

export const INITIAL_WHATSAPP_LOGS: WhatsAppDispatchLog[] = [
  {
    id: 'wa-log-1001',
    reservationId: 'FH-CEL-85001',
    guestName: 'Elena Rostova',
    phone: '+971504421980',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    bookingDate: shiftRelativeLocalDate(0),
    templateId: 'wa-tpl-boarding-reminder',
    templateName: 'celeste_daily_boarding_reminder',
    templateDisplayName: 'Daily Departure & Boarding Reminder',
    category: 'UTILITY',
    renderedMessage:
      'Hello Elena Rostova, your Dubai Marina Luxury Sunset Catamaran Cruise is confirmed for today at 17:00 – 19:00 (#FH-CEL-85001). Please arrive 25 minutes early at Dubai Harbour Marina · Slip 14 Gate 1.',
    wamid: 'wamid.HBgMOTcxNTA0NDIxOTgw.a18c4d',
    mode: 'crm_sandbox',
    status: 'Read',
    dispatchedAt: `${shiftRelativeLocalDate(0)} 08:30`,
    dispatchedBy: 'Daily Cadence · Super Admin'
  },
  {
    id: 'wa-log-1002',
    reservationId: 'CEL-94101',
    guestName: 'Oliver Queen',
    phone: '+12025550199',
    productTitle: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    bookingDate: '2026-10-20',
    templateId: 'wa-tpl-private-yacht-promo',
    templateName: 'celeste_private_yacht_combo_promo',
    templateDisplayName: '20% Off Private Yacht & Desert Safari Promo',
    category: 'MARKETING',
    renderedMessage:
      'Thank you for choosing Celeste Holidays, Oliver Queen! As a confirmed guest (Dubai Marina Luxury Sunset Catamaran Cruise), enjoy 20% off our 64ft Sunseeker Private Yacht Charter or Red Dunes VIP Safari this week.',
    wamid: 'wamid.HBgMMTIwMjU1NTAxOTk.b77e90',
    mode: 'crm_sandbox',
    status: 'Delivered',
    dispatchedAt: `${shiftRelativeLocalDate(-1)} 21:30`,
    dispatchedBy: 'Kareem Farouq'
  }
];




