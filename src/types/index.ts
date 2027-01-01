export type UserRole = 'super_admin' | 'b2b_partner' | 'staff' | 'b2c_customer';
export type OTAChannel = string;

export type StaffDepartment =
  | 'reservations'
  | 'check_in'
  | 'table_allocation'
  | 'guest_support'
  | 'inventory'
  | 'hospitality'
  | 'tours'
  | 'finance'
  | 'all';

export type ModuleKey =
  | 'dashboard'
  | 'b2c_storefront'
  | 'categories_products'
  | 'experience_categories'
  | 'packages_pricing'
  | 'holiday_homes'
  | 'inventory'
  | 'ota_channels'
  | 'b2b_approvals'
  | 'reservations'
  | 'developer_apis'
  | 'payment_gateway'
  | 'revenue_analytics'
  | 'audit_logs'
  | 'white_label'
  | 'user_management'
  | 'events_management'
  | 'on_page_seo_cms'
  | 'product_embed_generator'
  | 'accounts_finance'
  | 'whatsapp_crm'
  | 'table_management'
  | 'bokun_api_test';

export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: UserRole;
  department?: StaffDepartment;
  allowedModules: ModuleKey[];
  b2bPartnerId?: string;
  avatar?: string;
  active: boolean;
  passwordHash?: string;
  passwordSalt?: string;
  passwordUpdatedAt?: string;
  passwordUpdatedBy?: string;
}

export type ExperienceCategoryType =
  | 'Attractions & Theme Parks'
  | 'Cruises & Yachts'
  | 'Tours & Sightseeing'
  | 'Desert & Adventure'
  | 'Water Sports & Marine'
  | 'Holiday Stays & Villas'
  | 'Combos & Passes'
  | string;

export interface GuestAgePolicy {
  adultAgeRange: string; // e.g. "12+ yrs"
  childAgeRange: string; // e.g. "3–11 yrs"
  infantAgeRange: string; // e.g. "0–2 yrs"
  adultCompulsory: boolean; // Require at least minAdults adult(s) per booking
  minAdults?: number; // Minimum adults when adultCompulsory is true (default 1)
  allowChild?: boolean; // Permit child bookings (default true)
  allowInfant?: boolean; // Permit infant bookings (default true)
  policyNote?: string; // Custom note displayed in storefront & checkout
}

export interface ExperienceCategory {
  id: string; // e.g. "cat-dinner-cruise"
  name: string; // e.g. "Dinner Cruise"
  slug: string; // e.g. "dinner-cruise"
  categoryType?: ExperienceCategoryType; // e.g. "Attractions & Theme Parks" or custom type
  itemLabel?: 'Product' | 'Attraction' | 'Tour' | 'Experience' | string;
  defaultLocation?: string;
  defaultDuration?: string;
  agePolicy?: GuestAgePolicy;
  description: string;
  thumbnail: string; // image URL
  tagline: string;
  badgeText?: string;
  featuredOnHome: boolean; // Control to display selected categories on homepage
  active: boolean;
  sortOrder: number;
}

export type ProductCategory =
  | 'Sunset Cruise'
  | 'Dinner Cruise'
  | 'Yacht Tours'
  | 'City Tours'
  | 'Desert Safari'
  | 'Jetski Hourly Yacht'
  | 'Holiday Homes'
  | string;

export interface PackageTier {
  id: string;
  name: 'Standard' | 'Silver' | 'Gold' | string;
  deck?: 'AC Main Deck' | 'Open Air Upper Deck' | string;
  pricing: {
    adult: number; // in AED
    kid: number;   // in AED (3-11 yrs)
    infant: number; // in AED (0-2 yrs)
  };
  b2bDiscountPercent: number; // standard wholesale discount
  minOccupancy: number;
  maxOccupancy: number;
  inclusions: string[];
  exclusions: string[];
}

export interface CityTourTransferOption {
  type: 'sharing' | 'private_suv' | 'private_luxury_van';
  name: string;
  surchargeAED: number;
}

export interface HolidayHomeRoom {
  id: string;
  name: string;
  propertyType: 'Apartment' | 'Penthouse' | 'Villa' | 'Hotel Room';
  location: string;
  bedrooms: number;
  bathrooms: number;
  maxAdults: number;
  maxKids: number;
  nightlyRateAED: number;
  cleaningFeeAED: number;
  securityDepositAED: number;
  amenities: string[];
  availabilityStatus: 'Available' | 'Booked' | 'Maintenance';
  images: string[];
  dtcmPermitNumber?: string;
  smartLockCode?: string;
  sizeSqFt?: number;
  floor?: string;
  view?: string;
  googleMapsUrl?: string;
  cleaningDurationHours?: number;
}

export interface HolidayHomeBooking {
  id: string; // e.g. "HH-CEL-8102"
  otaBookingRef?: string; // e.g. "ABNB-99120", "BCOM-44120"
  propertyId: string;
  propertyName: string;
  propertyType: 'Apartment' | 'Penthouse' | 'Villa' | 'Hotel Room';
  location: string;
  checkInDate: string;  // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  nights: number;
  guests: {
    adults: number;
    kids: number;
    infants: number;
  };
  guestDetails: {
    name: string;
    email: string;
    phone: string;
    passportOrEid?: string;
    nationality?: string;
    flightNumber?: string;
    estimatedArrivalTime?: string;
    specialRequests?: string;
  };
  financials: {
    nightlyRateAED: number;
    roomSubtotalAED: number;
    cleaningFeeAED: number;
    tourismDirhamFeeAED: number;
    securityDepositAED: number;
    discountAED: number;
    grossTotalAED: number;
    netPaidAED: number;
  };
  addOns?: {
    airportTransfer?: boolean;
    transferCostAED?: number;
    dailyHousekeeping?: boolean;
    housekeepingCostAED?: number;
    privateChef?: boolean;
    yachtCharterBundle?: boolean;
  };
  channel: 'Direct Guest' | 'Airbnb' | 'Booking.com' | 'VRBO' | 'B2B Wholesale' | 'Direct Walk-in';
  paymentStatus: 'Paid Online' | 'Deposit Paid (Balance at Check-in)' | 'B2B Credit Line' | 'Cash / Bank Transfer';
  depositStatus: 'Pre-Authorized' | 'Collected' | 'Refunded' | 'Deducted';
  bookingStatus: 'Confirmed' | 'Checked In' | 'Checked Out' | 'Cancelled';
  smartLockCode?: string;
  dtcmPermitNumber: string;
  bookedAt: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  inspectionNotes?: string;
}

export interface MeetingPoint {
  name: string;
  address: string;
  lat: number;
  lng: number;
  placeId?: string;
  landmark?: string;
  instructions?: string;
  arrivalInstructions?: string;
  googleMapsUrl?: string;
}

export interface ItineraryStop {
  id?: string;
  time: string;           // e.g. "09:00 AM" or "17:00 – 18:30"
  duration?: string;       // e.g. "45 mins" or "1.5 hours"
  title: string;           // e.g. "Welcome & Red Carpet Boarding"
  description: string;     // e.g. "Meet captain at slip 14, receive chilled juices"
  locationName?: string;   // e.g. "Dubai Marina Pier 7"
  lat?: number;
  lng?: number;
}

export interface ProductReview {
  id: string;
  productId?: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  author?: string; // alias for userName
  rating: number; // 1 to 5
  title: string;
  comment: string;
  createdAt?: string;
  date?: string; // alias for createdAt
  verifiedBooking?: boolean;
  verifiedBookingId?: string;
  packagePurchased?: string;
  travelDate?: string;
  userRole?: string;
  helpfulCount?: number;
}

export interface TravelProduct {
  id: string;
  category: ProductCategory;
  categoryType?: ExperienceCategoryType;
  listingType?: 'Product' | 'Attraction' | 'Tour' | 'Experience';
  title: string;
  shortDescription: string;
  fullOverview: string;
  location: string;
  duration: string;
  agePolicy?: GuestAgePolicy;
  meetingPoint?: MeetingPoint;
  heroImage: string;
  gallery: string[];
  packages: PackageTier[];
  transferOptions?: CityTourTransferOption[];
  highlights: string[];
  itinerary: ItineraryStop[];
  whatToBring: string[];
  cancellationPolicy: string;
  featured: boolean;
  active: boolean;
  isSoldOut?: boolean;
  bookingActiveDay?: boolean;   // Quick intake switch for today/daily bookings
  bookingActiveWeek?: boolean;  // Intake switch for this week's bookings
  bookingActiveMonth?: boolean; // Intake switch for this month's bookings
  availabilityStartDate?: string; // YYYY-MM-DD
  availabilityEndDate?: string;   // YYYY-MM-DD
  horizonYears?: number; // e.g. 1 to 5 years (e.g. 2024 to 2029)
  blackoutDates?: string[]; // Specific dates unavailable
  rating?: number;
  reviewCount?: number;
  reviews?: ProductReview[];
  bokunProductId?: string;
}

export interface SeasonalPriceRule {
  id: string;
  name: string; // e.g. "Summer Season Saver", "Winter Peak Season", "NYE Gala Starlight"
  targetType: 'all' | 'category' | 'product';
  targetCategory?: string;
  targetProductId?: string;
  ruleType: 'seasonal_months' | 'date_range' | 'specific_dates';
  months?: number[]; // [6, 7, 8, 9] for summer, [11, 12, 1, 2, 3] for winter
  years?: number[]; // [2024, 2025, 2026, 2027, 2028, 2029, 2030] or empty for all years
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  specificDates?: string[]; // e.g. ["2025-12-31", "2026-12-31"]
  adjustmentType: 'percentage' | 'fixed_override';
  adjustmentPercentage?: number; // e.g. -20 for 20% off summer, +25 for peak winter
  fixedAdultPrice?: number;
  fixedKidPrice?: number;
  fixedInfantPrice?: number;
  labelBadge?: string; // e.g. "Summer Saver · 20% Off", "Winter Peak · +25%"
  active: boolean;
  createdAt?: string;
}

export interface HolidayPackageCombo {
  id: string;
  title: string;
  slug: string;
  tagline: string;
  description: string;
  heroImage: string;
  gallery: string[];
  category: string;
  duration: string;
  includedProductIds: string[]; // references TravelProduct.id
  packageTierName?: string;
  individualTotalAED: number;
  comboPriceAED: number;
  savingsAED: number;
  pricing?: {
    adult: number;
    kid: number; // 3-11 yrs
    infant: number; // 0-2 yrs
  };
  individualPricing?: {
    adult: number;
    kid: number;
    infant: number;
  };
  agePolicies?: {
    adultPolicy?: string;
    kidPolicy?: string;
    infantPolicy?: string;
  };
  itinerarySummary?: {
    day: string;
    title: string;
    description: string;
    activityId?: string;
  }[];
  status: 'available' | 'sold_out';
  active: boolean;
  featured: boolean;
  highlights: string[];
  inclusions: string[];
  termsAndConditions?: string;
  badge?: string; // e.g. "Best Value · Save 35%", "Top Seller"
  createdAt?: string;
}

export interface EventCategory {
  id: string; // e.g. "evcat-family", "evcat-corporate"
  name: string; // e.g. "Family Celebrations", "Corporate Functions"
  slug: string; // e.g. "family-celebrations"
  description: string;
  badgeText?: string;
  featuredOnHome: boolean;
  active: boolean;
  sortOrder: number;
}

export type EventFoodOption = 'with_food' | 'without_food' | 'both_options';

export interface EventPackage {
  id: string;
  categoryId: string;
  category: string;
  title: string;
  tagline: string;
  description: string;
  image: string;
  gallery?: string[];
  capacity: string;
  vessel: string;
  hoursOperating: number;
  costPerHourAED: number;
  startingPriceAED: number;
  foodOption: EventFoodOption;
  foodDetails?: string;
  priceWithFoodAED?: number;
  priceWithoutFoodAED?: number;
  badge?: string;
  inclusions: string[];
  recommendedOccasions: string[];
  status: 'available' | 'sold_out';
  active: boolean;
  featuredOnHome: boolean;
  createdAt?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category:
    | 'Beverages'
    | 'Catering & Snacks'
    | 'Safety & Marine Gear'
    | 'Disposables & Cleaning'
    | 'Vessel Fuel & LPG';
  assignedVesselOrBase:
    | 'All Vessels'
    | 'Lotus Dinner Megayacht'
    | '64ft Sunseeker Yacht'
    | '88ft Superyacht'
    | 'Central Marina Store';
  currentStock: number;
  minThreshold: number;
  unit: 'Cartons' | 'Units' | 'Bottles' | 'Packs';
  costPerUnitAED: number;
  lastRestocked: string;
  status: 'Optimal' | 'Low Stock' | 'Critical';
}

export interface B2BDocument {
  fileName: string;
  fileSize: string;
  fileFormat: 'pdf' | 'jpeg' | 'png';
  uploadedAt: string;
  verified: boolean;
  docType: 'Trade License' | 'Bank Statement' | 'VAT TRN Certificate' | 'Signatory Emirates ID';
}

export interface OnlineContractAgreement {
  signedBy: string;
  designation: string;
  companyName: string;
  signedAt: string;
  ipAddress: string;
  termsAccepted: boolean;
  contractVersion: string;
  signatureText: string;
}

// Custom pricing overrides assigned specifically by Admin to an individual B2B partner
export interface CustomPartnerPriceOverride {
  id: string;
  partnerId: string;
  productId: string;
  packageId: string;
  customAdultRateAED: number;
  customKidRateAED: number;
  customInfantRateAED: number;
  effectiveDate: string;
  notes?: string;
}

export interface B2BPartner {
  id: string;
  companyName: string;
  tradeLicenseNo: string;
  vatTrn: string;
  country: string;
  contactPerson: string;
  email: string;
  phone: string;
  status: 'pending' | 'approved' | 'rejected';
  commissionTier: 'Standard 10%' | 'Silver 15%' | 'Gold 20%' | 'Platinum 25%';
  creditLimit: number; // in AED
  usedCredit: number; // in AED
  walletBalance: number; // in AED
  registeredAt: string;
  documents: {
    tradeLicense: B2BDocument;
    bankStatement: B2BDocument;
    vatCertificate: B2BDocument;
    signatoryEmiratesId: B2BDocument;
  };
  contractAgreement?: OnlineContractAgreement;
  notes?: string;
}

export interface OTAIntegration {
  id: string;
  name: string;
  partnerName: string;
  description: string;
  endpoint: string;
  productsPath?: string;
  bookingsPath?: string;
  apiKey: string;
  secretKey: string;
  webhookSecret: string;
  commissionRate: string;
  status: 'Operational' | 'Syncing' | 'Degraded' | 'Paused';
  syncFrequency: 'Real-time Webhook' | 'Every 5 Mins' | 'Hourly' | 'Manual';
  latencyMs: number;
  isCustom: boolean;
  createdAt: string;
  environment?: 'Production' | 'Sandbox';
  supplierId?: string;
  lastSyncAt?: string;
  lastPullStatus?: 'Success' | 'Failed' | 'Pending';
  lastPullCount?: number;
  lastProductsCount?: number;
  lastBookingsCount?: number;
  credentialsConfigured?: boolean;
  credentialSource?: 'portal' | 'env' | 'none';
  needsCredentials?: boolean;
  autoSyncEnabled?: boolean;
  lastError?: string;
  webhookPath?: string;
  octoConfigured?: boolean;
  octoSource?: 'portal' | 'env' | 'none';
  octoTokenPreview?: string | null;
}

export interface OtaHandshakeLogEntry {
  id: string;
  channelId: string;
  channelName: string;
  trigger: 'auto' | 'webhook' | 'manual';
  statusCode: number;
  ok: boolean;
  productsPulled: number;
  bookingsPulled: number;
  needsCredentials: boolean;
  latencyMs: number;
  message: string;
  timestamp: string;
}

export interface PaymentGatewayConfig {
  id: string;
  provider: 'Stripe UAE' | 'Network International' | 'Telr' | 'Checkout.com' | 'PayTabs';
  merchantId: string;
  publicKey: string;
  secretKey: string;
  webhookSecret: string;
  currency: string;
  surchargePercent: number;
  testMode: boolean;
  active: boolean;
  settlementAccount: string;
}

export interface PartnerApiKey {
  id: string;
  partnerId: string;
  partnerName: string;
  keyName: string;
  keyPrefix: string;
  tokenSecret: string;
  permissions: ('read_availability' | 'create_bookings' | 'cancel_bookings' | 'webhooks')[];
  rateLimitPerMin: number;
  createdAt: string;
  lastUsedAt?: string;
  status: 'Active' | 'Revoked';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userEmail: string;
  userName: string;
  role: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface WhiteLabelConfig {
  portalName: string;
  legalEntityName: string;
  tagline: string;
  logoUrl?: string;
  logoTextSize: 'sm' | 'base' | 'lg' | 'xl' | '2xl';
  logoTextColor: string;
  primaryColor: string; // e.g. '#d4af37'
  accentColor: string;  // e.g. '#0891b2'
  frontendBgColor: string;
  frontendFontColor: string;
  frontendHeadingColor: string;
  adminBgColor: string;
  adminFontColor: string;
  adminHeadingColor: string;
  fontSizeScale: 'compact' | 'normal' | 'spacious';
  currency: string;     // 'AED'
  supportPhone: string;
  supportEmail: string;
  headOfficeAddress: string;
  tradeLicenseDisplay: string;
  trnDisplay: string;
}

export interface Reservation {
  id: string; // e.g. "CEL-84910"
  otaBookingRef?: string; // e.g. "GYG-28491"
  channel: string;
  productId: string;
  productTitle: string;
  packageId?: string;
  packageName: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  pax: { adult: number; kid: number; infant: number };
  totalGuests: number;
  transferType?: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    hotelPickup?: string;
    hotelDropoff?: string;
    roomNumber?: string;
    specialRequests?: string;
  };
  b2bAgentId?: string;
  financials: {
    grossAmountAED: number;
    b2bDiscountAED: number;
    commissionAED: number;
    netAmountAED: number;
  };
  paymentStatus: 'Paid Online' | 'B2B Credit Line' | 'Cash at Dock' | 'Refunded';
  paymentGatewayUsed?: string;
  manifestStatus: 'Confirmed' | 'Checked In' | 'No Show' | 'Completed' | 'Cancelled';
  checkedInAt?: string;
  statusReportedAt?: string;
  createdAt: string;
  barcode: string;
  isCustomManualPrice?: boolean;
  manualDiscountAED?: number;
  customDiscountReason?: string;
  deck?: string;
  bokunBookingId?: string;
  bokunProductId?: string;
}

// ----------------------------------------------------
// ON-PAGE SEO & CMS WEBSITE BUILDER INTERFACES
// ----------------------------------------------------

export interface PageSeoSettings {
  pageId: string; // e.g. 'home', 'experiences', 'events', 'about', 'why-us', 'contact', 'faqs', or custom page slug
  pageTitle: string;
  slug: string; // e.g. '/', '/experiences', '/events', '/page/yacht-charters'
  metaTitle: string;
  metaDescription: string;
  focusKeywords: string[];
  canonicalUrl: string;
  robotsDirectives: 'index, follow' | 'noindex, follow' | 'index, nofollow' | 'noindex, nofollow' | string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: 'website' | 'article' | 'product';
  twitterCard: 'summary' | 'summary_large_image';
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  schemaType: 'TravelAgency' | 'TouristAttraction' | 'Event' | 'LodgingBusiness' | 'FAQPage' | 'BreadcrumbList' | 'WebPage' | string;
  schemaJson: string; // Raw Schema.org JSON-LD string
  h1Tag: string;
  h2Tags?: string[];
  breadcrumbs: { label: string; url: string }[];
  sitemapPriority: number; // 0.1 to 1.0
  sitemapChangeFreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  seoScore: number; // 0 - 100
  auditFindings: {
    type: 'good' | 'warning' | 'info';
    message: string;
  }[];
  updatedAt: string;
  isCustomized?: boolean;
  customMetaTags?: { name?: string; property?: string; content: string }[];
}

export interface HeaderNavigationItem {
  id: string;
  label: string;
  route: string; // 'storefront' | 'experiences' | 'events' | 'about' | 'why-us' | 'contact' | 'faqs' | custom slug
  visible: boolean;
  sortOrder: number;
  badgeText?: string;
  isExternal?: boolean;
  targetBlank?: boolean;
}

export interface AnnouncementBannerConfig {
  enabled: boolean;
  text: string;
  badge: string;
  linkText: string;
  linkRoute: string;
  bgColor: string;
  textColor: string;
  dismissible: boolean;
}

export interface HeroSlideConfig {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  image: string;
  ctaText: string;
  ctaRoute: string;
  active: boolean;
  sortOrder: number;
  category?: string;
  highlights: { title: string; detail: string }[];
}

export type CmsSectionType =
  | 'hero'
  | 'slider'
  | 'banners'
  | 'cards_grid'
  | 'contact_details'
  | 'form_builder'
  | 'faq_accordion'
  | 'content_rich'
  | 'breadcrumbs';

export interface CmsPageSection {
  id: string;
  type: CmsSectionType;
  title: string;
  subtitle?: string;
  badge?: string;
  active: boolean;
  sortOrder: number;
  config: {
    // For Hero / Banner
    headline?: string;
    description?: string;
    imageUrl?: string;
    ctaPrimaryText?: string;
    ctaPrimaryRoute?: string;
    ctaSecondaryText?: string;
    ctaSecondaryRoute?: string;
    // For Cards Grid
    cards?: {
      id: string;
      title: string;
      description: string;
      iconName?: string;
      imageUrl?: string;
      badge?: string;
      linkUrl?: string;
    }[];
    // For Form Builder
    formTitle?: string;
    formDescription?: string;
    submitButtonText?: string;
    fields?: {
      id: string;
      label: string;
      type: 'text' | 'email' | 'phone' | 'date' | 'select' | 'textarea';
      placeholder?: string;
      required: boolean;
      options?: string[];
    }[];
    // For FAQ Accordion
    faqs?: {
      question: string;
      answer: string;
    }[];
    // For Content Rich
    htmlContent?: string;
    // For Contact Details
    contactPhone?: string;
    contactEmail?: string;
    whatsappNumber?: string;
    addressText?: string;
    mapLocationText?: string;
    workingHours?: string;
  };
}

export interface CmsPage {
  id: string;
  title: string;
  slug: string; // e.g. 'yacht-charters', 'vip-concierge', 'safari-tours'
  isCustom: boolean; // false for native pages (home, experiences, etc.), true for admin-created pages
  active: boolean;
  showInNav: boolean;
  navLabel?: string;
  seo: PageSeoSettings;
  sections: CmsPageSection[];
  createdAt: string;
  updatedAt: string;
}

export interface CmsWebsiteContact {
  companyName: string;
  supportPhone: string;
  supportEmail: string;
  whatsappNumber: string;
  berthLocation: string;
  officeAddress: string;
  openingHours: string;
  emergencyHotline: string;
  googleMapsEmbedUrl?: string;
}

// -------------------------------------------------------------
// IN-HOUSE ACCOUNTS, BOOKKEEPING & FINANCE MODULE TYPES
// -------------------------------------------------------------
export type AccountingTransactionType = 'sale' | 'purchase' | 'receipt' | 'payment';
export type AccountingPaymentMethod = 'Bank Transfer' | 'Card / Gateway' | 'Cash' | 'Cheque' | 'B2B Credit';
export type AccountingTransactionStatus = 'Cleared' | 'Pending' | 'Cancelled';

export interface AccountingCorrectionRecord {
  correctedAt: string;
  correctedBy: string;
  reason: string;
  previousSummary: string;
}

export interface AccountingTransaction {
  id: string;
  refNo: string; // e.g. TXN-2026-1042
  date: string;  // YYYY-MM-DD
  type: AccountingTransactionType;
  category: string; // e.g. Cruise Sales, Catering Purchase, Berth Lease, B2B Settlement
  accountCode?: string; // Linked Chart of Accounts code e.g. '4010'
  partyName: string; // Customer, B2B Agency, or Supplier/Vendor name
  description: string;
  paymentMethod: AccountingPaymentMethod;
  subtotalAED: number;
  vatAED: number;
  totalAED: number;
  status: AccountingTransactionStatus;
  reconciled?: boolean;
  reconciledAt?: string;
  reconciledBy?: string;
  linkedInvoiceId?: string;
  notes?: string;
  createdBy: string;
  lastCorrectedAt?: string;
  lastCorrectedBy?: string;
  lastCorrectionReason?: string;
  correctionHistory?: AccountingCorrectionRecord[];
}

export type AccountingInvoiceType = 'sales_invoice' | 'purchase_bill' | 'credit_note';
export type AccountingInvoiceStatus = 'Paid' | 'Partially Paid' | 'Pending' | 'Overdue' | 'Draft' | 'Void';

export interface AccountingInvoiceItem {
  description: string;
  qty: number;
  unitPriceAED: number;
}

export interface AccountingInvoice {
  id: string;
  invoiceNumber: string; // e.g. INV-2026-0812 or BILL-2026-0309
  type: AccountingInvoiceType;
  issueDate: string; // YYYY-MM-DD
  dueDate: string;   // YYYY-MM-DD
  partyName: string;
  partyEmail?: string;
  trn?: string; // UAE Tax Registration Number
  category: string;
  items: AccountingInvoiceItem[];
  subtotalAED: number;
  vatAED: number;
  totalAED: number;
  paidAmountAED: number;
  status: AccountingInvoiceStatus;
  notes?: string;
  lastCorrectedAt?: string;
  lastCorrectedBy?: string;
  lastCorrectionReason?: string;
  correctionHistory?: AccountingCorrectionRecord[];
}

export type AccountClass = 'Asset' | 'Liability' | 'Equity' | 'Revenue' | 'Expense';

export interface ChartOfAccount {
  id: string;
  code: string; // e.g. '1020'
  name: string;
  accountClass: AccountClass;
  normalBalance: 'Debit' | 'Credit';
  openingBalanceAED: number;
  active: boolean;
  isSystem?: boolean;
  description?: string;
}

export interface JournalEntryLine {
  id: string;
  accountCode: string;
  accountName: string;
  accountClass: AccountClass;
  debitAED: number;
  creditAED: number;
  memo?: string;
}

export interface JournalEntry {
  id: string;
  voucherNo: string; // e.g. JV-2026-0001
  date: string; // YYYY-MM-DD
  memo: string;
  reference?: string;
  lines: JournalEntryLine[];
  totalDebitAED: number;
  totalCreditAED: number;
  status: 'Posted' | 'Reversed';
  createdBy: string;
  createdAt: string;
  reversedAt?: string;
  reversedBy?: string;
  reversalReason?: string;
}

export type WhatsAppTemplateCategory = 'MARKETING' | 'UTILITY';
export type WhatsAppTemplateStatus = 'APPROVED' | 'PENDING' | 'REJECTED' | 'DRAFT';

export type WhatsAppVariableKey =
  | 'guest_name'
  | 'product_title'
  | 'date'
  | 'time_slot'
  | 'booking_id'
  | 'pickup_location'
  | 'package_deck'
  | 'total_guests'
  | 'due_amount';

export type WhatsAppHeaderType = 'NONE' | 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'VIDEO';

export interface WhatsAppTemplateButton {
  type: 'QUICK_REPLY' | 'URL' | 'PHONE_NUMBER';
  text: string;
  url?: string;
  phoneNumber?: string;
}

export interface WhatsAppTemplate {
  id: string;
  name: string; // Meta template identifier (lowercase_snake_case)
  displayName: string;
  category: WhatsAppTemplateCategory;
  language: string; // e.g. en_US, ar, en
  status: WhatsAppTemplateStatus;
  headerType?: WhatsAppHeaderType;
  headerText?: string;
  headerMediaUrl?: string;
  bodyText: string; // Uses {{1}}, {{2}}... placeholders mapped via variableOrder
  footerText?: string;
  variableOrder: WhatsAppVariableKey[];
  buttons: WhatsAppTemplateButton[];
  metaTemplateId?: string;
  recommendedCohort:
    | 'all_active'
    | 'not_checked_in'
    | 'pickup_service'
    | 'checked_in'
    | 'no_show'
    | 'cancelled'
    | 'standard_main_deck';
  createdAt: string;
  updatedAt: string;
  sentCount: number;
}

export type WhatsAppAudienceCohort = WhatsAppTemplate['recommendedCohort'];

export interface WhatsAppDispatchUiOptions {
  includeHeader: boolean;
  headerTypeOverride?: WhatsAppHeaderType;
  headerTextOverride?: string;
  headerMediaUrlOverride?: string;
  includeFooter: boolean;
  footerTextOverride?: string;
  appendOptOutNotice?: boolean;
  includeButtons: boolean;
  buttonsOverride?: WhatsAppTemplateButton[];
}

export interface WhatsAppCrmUiSettings {
  density: 'comfortable' | 'compact';
  showKpiStrip: boolean;
  showLivePreview: boolean;
  previewTheme: 'whatsapp_light' | 'whatsapp_dark';
  defaultHeaderText: string;
  defaultFooterText: string;
  appendOptOutByDefault: boolean;
}

export type WhatsAppAccountType = 'whatsapp_business' | 'whatsapp_personal';
export type WhatsAppConnectionMethod = 'qr_device' | 'cloud_api';

export interface WhatsAppLinkedAccountProfile {
  id: string;
  label: string;
  accountType: WhatsAppAccountType;
  connectionMethod: WhatsAppConnectionMethod;
  phoneNumber: string;
  displayName: string;
  status: 'connected' | 'qr_ready' | 'connecting' | 'disconnected' | 'error';
  mode: 'qr_linked' | 'live_api' | 'crm_sandbox';
  qrDataUrl?: string | null;
  qrGeneratedAt?: string | null;
  lastQrError?: string | null;
  phoneNumberIdMasked?: string | null;
  wabaId?: string | null;
  assignedAgentName: string;
  routedLeadChannels: CrmLeadPlatform[];
  isDefault: boolean;
  connectedAt?: string | null;
}

export interface WhatsAppDispatchLog {
  id: string;
  reservationId: string;
  guestName: string;
  phone: string;
  productTitle: string;
  bookingDate: string;
  templateId: string;
  templateName: string;
  templateDisplayName: string;
  category: WhatsAppTemplateCategory;
  renderedMessage: string;
  wamid: string;
  mode: 'live_api' | 'qr_linked' | 'crm_sandbox';
  status: 'Sent' | 'Delivered' | 'Read' | 'Failed';
  errorMessage?: string;
  whatsappAccountId?: string;
  whatsappAccountLabel?: string;
  dispatchedAt: string;
  dispatchedBy: string;
}

export interface WhatsAppDailyCampaignRule {
  id: string;
  name: string;
  description: string;
  scheduleTime: string; // e.g. '08:30 AM GST'
  cohort: WhatsAppAudienceCohort;
  templateId: string;
  enabled: boolean;
  lastRunDate?: string;
  lastSentCount?: number;
}

export interface DirectWhatsAppRecipient {
  id: string;
  phone: string;
  rawInput: string;
  guestName?: string;
  isValid: boolean;
  validationError?: string;
}

// -------------------------------------------------------------
// OMNICHANNEL WHATSAPP BUSINESS CRM TYPES
// -------------------------------------------------------------
export type CrmLeadPlatform =
  | 'whatsapp'
  | 'facebook'
  | 'instagram'
  | 'google'
  | 'tiktok'
  | 'website';

export type CrmLeadStage =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'quote_sent'
  | 'won'
  | 'lost';

export type CrmLeadPriority = 'hot' | 'warm' | 'cold';

export interface CrmLead {
  id: string;
  name: string;
  phone: string;
  email?: string;
  platform: CrmLeadPlatform;
  whatsappAccountId?: string;
  whatsappAccountLabel?: string;
  campaignName?: string;
  adSetName?: string;
  stage: CrmLeadStage;
  priority: CrmLeadPriority;
  estimatedValueAED: number;
  paxCount: number;
  preferredDate?: string;
  interestedProductId?: string;
  interestedProductTitle?: string;
  interestedPackageName?: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  notes: string;
  tags: string[];
  createdAt: string;
  lastActivityAt: string;
  convertedReservationId?: string;
}

export type CrmMessageDirection = 'inbound' | 'outbound' | 'note';
export type CrmMessageStatus = 'sent' | 'delivered' | 'read' | 'received' | 'failed';

export interface CrmMessage {
  id: string;
  conversationId: string;
  direction: CrmMessageDirection;
  senderName: string;
  text: string;
  platform: CrmLeadPlatform;
  whatsappAccountId?: string;
  whatsappAccountLabel?: string;
  attachmentProductId?: string;
  attachmentProductTitle?: string;
  templateName?: string;
  status: CrmMessageStatus;
  timestamp: string;
}

export type CrmConversationStatus = 'open' | 'pending' | 'resolved';

export interface CrmConversation {
  id: string;
  leadId?: string;
  contactName: string;
  contactHandle: string;
  phone: string;
  platform: CrmLeadPlatform;
  whatsappAccountId?: string;
  whatsappAccountLabel?: string;
  status: CrmConversationStatus;
  unreadCount: number;
  assignedStaffName?: string;
  linkedProductId?: string;
  linkedProductTitle?: string;
  campaignSource?: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  messages: CrmMessage[];
}

export type CrmSaleStage = 'proposal' | 'payment_pending' | 'won' | 'lost';

export interface CrmSaleDeal {
  id: string;
  dealCode: string;
  leadId?: string;
  conversationId?: string;
  customerName: string;
  phone: string;
  email?: string;
  platform: CrmLeadPlatform;
  whatsappAccountId?: string;
  whatsappAccountLabel?: string;
  productId: string;
  productTitle: string;
  packageName: string;
  travelDate: string;
  paxCount: number;
  amountAED: number;
  discountAED: number;
  netAmountAED: number;
  stage: CrmSaleStage;
  paymentMethod?: string;
  reservationId?: string;
  closedBy: string;
  createdAt: string;
  closedAt?: string;
}

export type CrmAutoReplyTriggerType =
  | 'keyword'
  | 'greeting'
  | 'away'
  | 'story_mention'
  | 'lead_form';

export interface CrmAutoReplyRule {
  id: string;
  name: string;
  triggerType: CrmAutoReplyTriggerType;
  platforms: CrmLeadPlatform[];
  keywords: string[];
  matchMode: 'contains' | 'exact';
  replyText: string;
  linkedTemplateId?: string;
  delaySeconds: number;
  enabled: boolean;
  triggerCount: number;
  lastTriggeredAt?: string;
}

export interface CrmPlatformConnection {
  id: string;
  platform: CrmLeadPlatform;
  displayName: string;
  channelTypeLabel: string;
  accountHandle: string;
  accountId: string;
  routedWhatsAppAccountId?: string;
  connected: boolean;
  syncStatus: 'connected' | 'attention' | 'disconnected';
  webhookUrl: string;
  verifyTokenMasked: string;
  autoAssignTo: string;
  autoWelcomeEnabled: boolean;
  leadsCapturedCount: number;
  adSpendAED: number;
  lastSyncAt: string;
}

// ----------------------------------------------------
// TABLE & DECK FLOOR PLAN MANAGEMENT INTERFACES
// ----------------------------------------------------

export type DeckFloor = 'Main Deck' | 'Upper Deck';
export type DeckSide = 'left' | 'right';
export type TableShape = 'square' | 'rectangle';
export type PackageTierAffinity = 'any' | 'Standard' | 'Silver' | 'Gold';
export type TripScheduleKey = 'brunch' | 'sunset' | 'dinner';

export interface CruiseTripSlot {
  key: TripScheduleKey;
  label: string;
  timeRange: string;
  shortTime: string;
}

export interface DeckBlueprintReference {
  deck: DeckFloor;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  opacity: number;
  uploadedAt: string;
  uploadedBy: string;
}

export interface VesselTable {
  id: string;
  code: string;
  label: string;
  deck: DeckFloor;
  side?: DeckSide;
  rowNumber?: number;
  chairs: number;
  shape: TableShape;
  zone: string;
  tierPreference: PackageTierAffinity;
  x: number;
  y: number;
  rotation?: number;
  active: boolean;
  notes?: string;
}

export interface TableAllocation {
  id: string;
  reservationId: string;
  date: string;
  productId: string;
  tripKey?: TripScheduleKey;
  timeSlot: string;
  deck: DeckFloor;
  tableId: string;
  seatsAllocated: number;
  assignmentMode: 'manual' | 'auto';
  assignedBy: string;
  assignedByRole: UserRole;
  assignedAt: string;
  notes?: string;
}

// ----------------------------------------------------
// BÓKUN API DYNAMIC PULL & MANIFEST IMPORT INTERFACES
// ----------------------------------------------------

export type BokunBaseUrl = 'https://api.bokun.io' | 'https://api.bokuntest.com';

export interface BokunNormalizedProductPackage {
  id: string;
  name: string;
  deck?: 'Main Deck' | 'Upper Deck';
  pricing: {
    adult: number;
    kid: number;
    infant: number;
  };
}

export interface BokunNormalizedProduct {
  bokunProductId: string;
  externalId?: string;
  title: string;
  shortDescription: string;
  fullOverview: string;
  category: string;
  location: string;
  duration: string;
  currency: string;
  defaultAdultPrice: number;
  defaultChildPrice: number;
  defaultInfantPrice: number;
  packages: BokunNormalizedProductPackage[];
  startTimes: string[];
  imageUrl?: string;
  gallery?: string[];
  active: boolean;
}

export interface BokunNormalizedBooking {
  bokunBookingId: string;
  masterBookingId: string;
  confirmationCode: string;
  externalBookingReference?: string;
  bokunProductId: string;
  productTitle: string;
  packageName: string;
  deck?: 'Main Deck' | 'Upper Deck';
  date: string;
  timeSlot: string;
  pax: {
    adult: number;
    kid: number;
    infant: number;
  };
  totalGuests: number;
  customer: {
    name: string;
    email: string;
    phone: string;
    hotelPickup?: string;
    hotelDropoff?: string;
    specialRequests?: string;
  };
  channel: string;
  currency: string;
  totalPrice: number;
  netPrice: number;
  commissionAmount: number;
  paymentStatus: Reservation['paymentStatus'];
  manifestStatus: Reservation['manifestStatus'];
  createdAt: string;
}

export interface BokunDynamicImportResult {
  addedProductsCount: number;
  updatedProductsCount: number;
  addedBookingsCount: number;
  updatedBookingsCount: number;
  savedToFirestore?: boolean;
  firestoreError?: string;
}


