import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  auth,
  googleProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  FirebaseUser
} from '../firebase';
import {
  checkIsFirebaseAdmin,
  deleteProductFromFirestore,
  ensureBootstrapAdminRecord,
  isBokunImportedProduct,
  isBokunImportedReservation,
  loadCatalogAndManifestFromFirestore,
  purgeNonBokunFromFirestore,
  saveProductsAndReservationsToFirestore
} from '../services/firestoreSync';
import {
  User,
  UserRole,
  ModuleKey,
  TravelProduct,
  HolidayHomeRoom,
  HolidayHomeBooking,
  InventoryItem,
  B2BPartner,
  Reservation,
  OTAIntegration,
  OtaHandshakeLogEntry,
  PaymentGatewayConfig,
  PartnerApiKey,
  CustomPartnerPriceOverride,
  AuditLog,
  WhiteLabelConfig,
  ExperienceCategory,
  GuestAgePolicy,
  PackageTier,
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
  AccountingTransactionStatus,
  AccountingPaymentMethod,
  AccountingInvoice,
  ChartOfAccount,
  JournalEntry,
  JournalEntryLine,
  WhatsAppTemplate,
  WhatsAppDispatchLog,
  WhatsAppDailyCampaignRule,
  WhatsAppVariableKey,
  WhatsAppDispatchUiOptions,
  CrmLeadPlatform,
  CrmLeadStage,
  CrmLead,
  CrmConversationStatus,
  CrmConversation,
  CrmMessage,
  CrmSaleStage,
  CrmSaleDeal,
  CrmAutoReplyRule,
  CrmPlatformConnection,
  WhatsAppAccountType,
  WhatsAppConnectionMethod,
  WhatsAppLinkedAccountProfile,
  DeckFloor,
  VesselTable,
  TableAllocation,
  DeckBlueprintReference,
  TripScheduleKey,
  BokunNormalizedProduct,
  BokunNormalizedBooking,
  BokunDynamicImportResult
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_B2B_PARTNERS,
  INITIAL_PRODUCTS,
  INITIAL_HOLIDAY_HOMES,
  INITIAL_HOLIDAY_HOME_BOOKINGS,
  INITIAL_INVENTORY,
  INITIAL_RESERVATIONS,
  INITIAL_WHITE_LABEL,
  INITIAL_OTA_INTEGRATIONS,
  INITIAL_PAYMENT_GATEWAYS,
  INITIAL_PARTNER_API_KEYS,
  INITIAL_CUSTOM_PRICES,
  INITIAL_AUDIT_LOGS,
  INITIAL_CATEGORIES,
  INITIAL_EXPERIENCE_CATEGORIES,
  DEFAULT_CATEGORY_TYPES,
  INITIAL_SEASONAL_RULES,
  INITIAL_HOLIDAY_PACKAGES,
  INITIAL_EVENT_CATEGORIES,
  INITIAL_EVENT_PACKAGES,
  INITIAL_PAGE_SEO_SETTINGS,
  INITIAL_HEADER_NAVIGATION,
  INITIAL_ANNOUNCEMENT_BANNER,
  INITIAL_HERO_SLIDES,
  INITIAL_CMS_PAGES,
  INITIAL_WEBSITE_CONTACT,
  INITIAL_ACCOUNTING_TRANSACTIONS,
  INITIAL_ACCOUNTING_INVOICES,
  INITIAL_CHART_OF_ACCOUNTS,
  INITIAL_JOURNAL_ENTRIES,
  INITIAL_WHATSAPP_TEMPLATES,
  INITIAL_WHATSAPP_RULES,
  INITIAL_WHATSAPP_LOGS
} from '../data/mockCelesteData';
import {
  INITIAL_CRM_PLATFORMS,
  INITIAL_CRM_LEADS,
  INITIAL_CRM_CONVERSATIONS,
  INITIAL_CRM_SALES,
  INITIAL_CRM_AUTO_REPLIES,
  INITIAL_WHATSAPP_ACCOUNTS
} from '../data/mockCrmData';
import {
  INITIAL_VESSEL_TABLES,
  INITIAL_TABLE_ALLOCATIONS
} from '../data/mockTableData';
import {
  AutoAllocateResult,
  computeAutoTableAllocations,
  DECK_CAPACITY_SPECS,
  getRowConfiguredChairs,
  getShapeForChairs,
  isReadOnlyManifestUser,
  MAX_CHAIRS_PER_TABLE,
  MAX_PAX_PER_SIDE_ROW,
  resolveReservationDeck,
  resolveTableRow,
  resolveTableSide,
  resolveTripKeyFromTimeSlot
} from '../utils/tableAllocation';
import { normalizeGuestAgePolicy } from '../utils/agePolicy';
import {
  filterManifestByCohort,
  formatResolvedWhatsAppText,
  getTemplateBodyParameters,
  getTemplateBodyParametersWithVars,
  resolveTemplateText,
  resolveTemplateWithCustomVars,
  slugifyWhatsAppTemplateName
} from '../utils/whatsappTemplates';
import {
  hashPassword,
  verifyPassword,
  normalizeUsername,
  validateUsername,
  validatePasswordStrength
} from '../utils/passwordCrypto';

export interface EffectivePriceCalculation {
  adult: number;
  kid: number;
  infant: number;
  originalAdult: number;
  originalKid: number;
  originalInfant: number;
  isModified: boolean;
  appliedRule?: SeasonalPriceRule;
  isAvailable: boolean;
  unavailabilityReason?: string;
}

export type WhatsAppQrStatus = 'disconnected' | 'connecting' | 'qr_ready' | 'connected' | 'error';

export interface WhatsAppLinkedAccount {
  phone: string;
  displayName: string;
  connectedAt: string;
}

export interface WhatsAppApiStatus {
  connected: boolean;
  mode: 'live_api' | 'qr_linked' | 'crm_sandbox';
  graphVersion: string;
  phoneNumberIdMasked: string | null;
  wabaConfigured: boolean;
  qrStatus: WhatsAppQrStatus;
  qrDataUrl: string | null;
  qrGeneratedAt: string | null;
  linkedAccount: WhatsAppLinkedAccount | null;
  lastQrError: string | null;
}

interface CelesteContextType {
  currentUser: User | null;
  activeRole: UserRole;
  isAccountant: boolean;
  currentPartner: B2BPartner | null;
  activeModule: ModuleKey;
  setActiveModule: (module: ModuleKey) => void;
  loginAs: (role: UserRole, userEmail?: string, stayOnCurrentModule?: boolean) => void;
  authenticateWithCredentials: (
    role: UserRole,
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; user?: User; error?: string }>;
  serverAdminToken: string | null;
  setServerAdminToken: (token: string | null) => void;
  logout: () => void;

  // Firebase Auth & Firestore Cloud Persistence
  firebaseAuthReady: boolean;
  firebaseUser: FirebaseUser | null;
  isFirebaseAdmin: boolean;
  isSavingToDb: boolean;
  lastDbSyncAt: string | null;
  dbSyncError: string | null;
  signInWithFirebaseGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signOutFirebase: () => Promise<void>;
  syncCatalogAndManifestToFirestore: (
    overrideProducts?: TravelProduct[],
    overrideReservations?: Reservation[]
  ) => Promise<{
    ok: boolean;
    savedProductsCount: number;
    savedReservationsCount: number;
    error?: string;
  }>;

  // Theme & Responsiveness
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  isMobileSidebarOpen: boolean;
  setIsMobileSidebarOpen: (open: boolean) => void;

  // White Label Theming
  whiteLabel: WhiteLabelConfig;
  updateWhiteLabel: (config: Partial<WhiteLabelConfig>) => void;

  // Experience Categories Taxonomy & Homepage Controls
  categoryTypes: string[];
  addCategoryType: (typeName: string) => void;
  experienceCategories: ExperienceCategory[];
  addExperienceCategory: (cat: Omit<ExperienceCategory, 'id'>) => ExperienceCategory;
  updateExperienceCategory: (
    id: string,
    updates: Partial<ExperienceCategory>,
    applyAgePolicyToProducts?: boolean
  ) => void;
  deleteExperienceCategory: (id: string) => void;
  toggleCategoryFeaturedOnHome: (id: string) => void;

  // Categories & Taxonomy (string array alias)
  categories: string[];
  addCategory: (
    name: string,
    options?: {
      categoryType?: string;
      itemLabel?: string;
      tagline?: string;
      description?: string;
      thumbnail?: string;
      featuredOnHome?: boolean;
      defaultLocation?: string;
      defaultDuration?: string;
      agePolicy?: GuestAgePolicy;
    }
  ) => void;
  updateCategory: (oldName: string, newName: string) => void;
  deleteCategory: (name: string) => void;

  // Products & Catalog
  products: TravelProduct[];
  addProduct: (product: TravelProduct) => void;
  updateProduct: (product: TravelProduct) => void;
  deleteProduct: (id: string) => void;

  // Product Availability & Intake Controls
  toggleProductSoldOut: (id: string, isSoldOut?: boolean) => void;
  toggleProductBookingIntake: (id: string, intake: { day?: boolean; week?: boolean; month?: boolean }) => void;
  updateProductAvailability: (id: string, updates: Partial<TravelProduct>) => void;
  bulkUpdateCategoryAvailability: (category: string, updates: Partial<TravelProduct>) => void;

  // Seasonal & Date-Driven Pricing Engine
  seasonalPriceRules: SeasonalPriceRule[];
  addSeasonalPriceRule: (rule: Omit<SeasonalPriceRule, 'id' | 'createdAt'>) => SeasonalPriceRule;
  updateSeasonalPriceRule: (id: string, updates: Partial<SeasonalPriceRule>) => void;
  deleteSeasonalPriceRule: (id: string) => void;
  toggleSeasonalPriceRule: (id: string) => void;

  // Holiday Packages & Combos
  holidayPackages: HolidayPackageCombo[];
  addHolidayPackage: (pkg: Omit<HolidayPackageCombo, 'id' | 'createdAt'>) => HolidayPackageCombo;
  updateHolidayPackage: (id: string, updates: Partial<HolidayPackageCombo>) => void;
  deleteHolidayPackage: (id: string) => void;
  toggleHolidayPackageStatus: (id: string, status?: 'available' | 'sold_out') => void;
  toggleHolidayPackageActive: (id: string) => void;

  // Events Management (Event Categories & Packages/Products)
  eventCategories: EventCategory[];
  addEventCategory: (category: Omit<EventCategory, 'id'>) => EventCategory;
  updateEventCategory: (id: string, updates: Partial<EventCategory>) => void;
  deleteEventCategory: (id: string) => void;
  toggleEventCategoryFeaturedOnHome: (id: string) => void;

  eventPackages: EventPackage[];
  addEventPackage: (pkg: Omit<EventPackage, 'id' | 'createdAt'>) => EventPackage;
  updateEventPackage: (id: string, updates: Partial<EventPackage>) => void;
  deleteEventPackage: (id: string) => void;
  toggleEventPackageStatus: (id: string, status?: 'available' | 'sold_out') => void;
  toggleEventPackageFeaturedOnHome: (id: string) => void;
  toggleEventPackageActive: (id: string) => void;

  // On-Page SEO & CMS Website Builder
  pageSeoSettings: Record<string, PageSeoSettings>;
  updatePageSeo: (pageId: string, updates: Partial<PageSeoSettings>) => void;
  productSeoSettings: Record<string, PageSeoSettings>;
  updateProductSeo: (productId: string, updates: Partial<PageSeoSettings>) => void;
  getProductSeo: (productId: string) => PageSeoSettings;
  headerNavigation: HeaderNavigationItem[];
  updateHeaderNavigation: (items: HeaderNavigationItem[]) => void;
  announcementBanner: AnnouncementBannerConfig;
  updateAnnouncementBanner: (banner: Partial<AnnouncementBannerConfig>) => void;
  heroSlides: HeroSlideConfig[];
  updateHeroSlides: (slides: HeroSlideConfig[]) => void;
  cmsPages: CmsPage[];
  createCmsPage: (page: Omit<CmsPage, 'id' | 'createdAt' | 'updatedAt'>) => CmsPage;
  updateCmsPage: (id: string, updates: Partial<CmsPage>) => void;
  deleteCmsPage: (id: string) => void;
  cmsContact: CmsWebsiteContact;
  updateCmsContact: (contact: Partial<CmsWebsiteContact>) => void;
  addSectionToPage: (pageId: string, section: Omit<CmsPageSection, 'id'>) => CmsPageSection;
  updatePageSection: (pageId: string, sectionId: string, updates: Partial<CmsPageSection>) => void;
  deletePageSection: (pageId: string, sectionId: string) => void;
  reorderPageSections: (pageId: string, sectionIds: string[]) => void;
  generateSitemapXml: () => string;
  generateRobotsTxt: () => string;

  // Effective Pricing & Availability Calculation Engine
  calculateEffectivePrice: (
    product: TravelProduct,
    packageTier: PackageTier | undefined,
    travelDate?: string
  ) => EffectivePriceCalculation;

  // Holiday Homes & Rooms Reservations
  holidayHomes: HolidayHomeRoom[];
  addHolidayHome: (room: HolidayHomeRoom) => void;
  updateHolidayHome: (room: HolidayHomeRoom) => void;
  deleteHolidayHome: (id: string) => void;
  holidayHomeBookings: HolidayHomeBooking[];
  createHolidayHomeBooking: (booking: Omit<HolidayHomeBooking, 'id' | 'bookedAt'>) => HolidayHomeBooking;
  updateHolidayHomeBookingStatus: (id: string, status: HolidayHomeBooking['bookingStatus'], inspectionNotes?: string) => void;
  updateHolidayHomeDepositStatus: (id: string, depositStatus: HolidayHomeBooking['depositStatus']) => void;
  deleteHolidayHomeBooking: (id: string) => void;

  // Inventory
  inventory: InventoryItem[];
  adjustStock: (id: string, changeOrTotal: number, isAbsolute?: boolean) => void;
  addInventoryItem: (item: InventoryItem) => void;

  // B2B Partners & KYC
  b2bPartners: B2BPartner[];
  registerB2BPartner: (partner: Omit<B2BPartner, 'id' | 'status' | 'registeredAt' | 'usedCredit' | 'walletBalance'>) => B2BPartner;
  updatePartnerStatus: (
    id: string,
    status: 'approved' | 'rejected',
    creditLimit?: number,
    commissionTier?: B2BPartner['commissionTier']
  ) => void;
  verifyPartnerDocument: (partnerId: string, docKey: keyof B2BPartner['documents']) => void;

  // Custom B2B Partner Pricing Overrides
  customPrices: CustomPartnerPriceOverride[];
  setPartnerCustomPrice: (price: Omit<CustomPartnerPriceOverride, 'id'>) => void;
  removePartnerCustomPrice: (id: string) => void;

  // Reservations & Manifest
  reservations: Reservation[];
  createReservation: (data: Omit<Reservation, 'id' | 'createdAt' | 'barcode'>) => Reservation;
  updateReservation: (id: string, updates: Partial<Reservation>) => boolean;
  toggleManifestCheckIn: (id: string) => void;
  setManifestStatus: (id: string, status: Reservation['manifestStatus']) => void;
  cancelReservation: (id: string) => void;
  addProductReview: (
    productId: string,
    review: { author: string; rating: number; title: string; comment: string; travelDate: string; userRole?: string }
  ) => void;
  importBokunProductsAndBookings: (params: {
    pulledProducts: BokunNormalizedProduct[];
    pulledBookings: BokunNormalizedBooking[];
    productMappingOverrides?: Record<string, string>;
  }) => BokunDynamicImportResult;
  importBokunProductsAndBookingsToDb: (params: {
    pulledProducts: BokunNormalizedProduct[];
    pulledBookings: BokunNormalizedBooking[];
    productMappingOverrides?: Record<string, string>;
  }) => Promise<BokunDynamicImportResult>;
  purgeNonBokunData: () => Promise<{
    deletedProductsCount: number;
    deletedReservationsCount: number;
    deletedFromFirestore: boolean;
    error?: string;
  }>;

  // OTA Integrations & Sync
  otaIntegrations: OTAIntegration[];
  otaHandshakeLogs: OtaHandshakeLogEntry[];
  otaChannelsRequiringCredentials: OTAIntegration[];
  lastOtaAutoSyncAt: string | null;
  refreshOtaCredentialStatus: (tokenOverride?: string | null) => Promise<void>;
  saveOtaPortalCredentials: (
    channelId: string,
    payload: {
      name?: string;
      partnerName?: string;
      endpoint?: string;
      productsPath?: string;
      bookingsPath?: string;
      apiKey?: string;
      secretKey?: string;
      octoToken?: string;
      webhookSecret?: string;
      supplierId?: string;
      environment?: 'Production' | 'Sandbox';
      commissionRate?: string;
      syncFrequency?: OTAIntegration['syncFrequency'];
      autoSyncEnabled?: boolean;
      status?: OTAIntegration['status'];
    }
  ) => Promise<{ ok: boolean; error?: string }>;
  pullSingleOtaChannelFromServer: (channelId: string) => Promise<{
    ok: boolean;
    needsCredentials: boolean;
    statusCode: number;
    latencyMs: number;
    addedProductsCount: number;
    addedBookingsCount: number;
    updatedProductsCount: number;
    updatedBookingsCount: number;
    productsCount: number;
    bookingsCount: number;
    error?: string;
  }>;
  addOTAIntegration: (integration: Omit<OTAIntegration, 'id' | 'createdAt'>) => OTAIntegration;
  updateOTAIntegration: (integration: OTAIntegration) => void;
  deleteOTAIntegration: (id: string) => void;
  syncOTAChannels: () => Promise<{
    addedCount: number;
    addedProductsCount?: number;
    status: string;
    failedChannels?: Array<{
      channelId: string;
      channelName: string;
      needsCredentials: boolean;
      statusCode?: number;
      error?: string;
    }>;
  }>;
  isSyncingOTA: boolean;

  // Payment Gateways
  paymentGateways: PaymentGatewayConfig[];
  updatePaymentGateway: (gateway: PaymentGatewayConfig) => void;

  // Developer APIs & Open Keys
  partnerApiKeys: PartnerApiKey[];
  generateApiKey: (data: { partnerId: string; partnerName: string; keyName: string; permissions: PartnerApiKey['permissions']; rateLimitPerMin: number }) => PartnerApiKey;
  revokeApiKey: (id: string) => void;

  // Audit Logs
  auditLogs: AuditLog[];
  addAuditLog: (entry: Omit<AuditLog, 'id' | 'timestamp' | 'ipAddress'>) => void;

  // Users & RBAC
  users: User[];
  addUser: (user: User, initialPassword?: string) => Promise<{ ok: boolean; error?: string }>;
  updateUser: (id: string, updates: Partial<User>) => { ok: boolean; error?: string };
  updateUserCredentials: (
    id: string,
    payload: { username?: string; email?: string; password?: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleUserStatus: (id: string) => void;
  updateUserPermissions: (id: string, modules: ModuleKey[]) => void;

  // AI Generator
  isGeneratingAI: boolean;
  generateProductWithAI: (category: string, promptText: string, notes?: string) => Promise<any>;

  // In-House Accounts & Finance
  accountingTransactions: AccountingTransaction[];
  addAccountingTransaction: (tx: Omit<AccountingTransaction, 'id' | 'refNo'>) => AccountingTransaction;
  correctAccountingTransaction: (
    id: string,
    updates: Partial<Omit<AccountingTransaction, 'id' | 'refNo'>>,
    reason: string
  ) => { ok: boolean; error?: string };
  updateAccountingTransactionStatus: (id: string, status: AccountingTransactionStatus) => boolean;
  toggleTransactionReconciled: (id: string) => { ok: boolean; error?: string };
  deleteAccountingTransaction: (id: string) => boolean;
  accountingInvoices: AccountingInvoice[];
  addAccountingInvoice: (inv: Omit<AccountingInvoice, 'id' | 'invoiceNumber'>) => AccountingInvoice;
  correctAccountingInvoice: (
    id: string,
    updates: Partial<Omit<AccountingInvoice, 'id' | 'invoiceNumber'>>,
    reason: string
  ) => { ok: boolean; error?: string };
  markAccountingInvoicePaid: (id: string, paymentMethod?: AccountingPaymentMethod) => boolean;
  recordInvoicePayment: (
    id: string,
    amountAED: number,
    paymentMethod: AccountingPaymentMethod,
    paymentDate?: string
  ) => { ok: boolean; error?: string };
  deleteAccountingInvoice: (id: string) => boolean;

  // Professional Accounting: Chart of Accounts, Journal Entries & Period Lock
  chartOfAccounts: ChartOfAccount[];
  addChartOfAccount: (
    account: Omit<ChartOfAccount, 'id'>
  ) => { ok: boolean; error?: string; account?: ChartOfAccount };
  toggleChartOfAccountActive: (id: string) => { ok: boolean; error?: string };
  journalEntries: JournalEntry[];
  postJournalEntry: (entry: {
    date: string;
    memo: string;
    reference?: string;
    lines: Omit<JournalEntryLine, 'id'>[];
  }) => { ok: boolean; error?: string; voucher?: JournalEntry };
  reverseJournalEntry: (id: string, reason: string) => { ok: boolean; error?: string };
  booksClosedThrough: string;
  updateBooksClosedThrough: (dateStr: string) => { ok: boolean; error?: string };

  // WhatsApp Business CRM & Daily Manifest Messaging
  whatsappStatus: WhatsAppApiStatus;
  whatsappAccounts: WhatsAppLinkedAccountProfile[];
  refreshWhatsAppStatus: () => Promise<WhatsAppApiStatus | null>;
  refreshWhatsAppAccounts: () => Promise<WhatsAppLinkedAccountProfile[] | null>;
  startWhatsAppQrConnect: (resetSession?: boolean) => Promise<{ ok: boolean; status?: WhatsAppApiStatus; error?: string }>;
  disconnectWhatsAppQr: () => Promise<{ ok: boolean; error?: string }>;
  addWhatsAppAccount: (input: {
    label: string;
    accountType: WhatsAppAccountType;
    connectionMethod: WhatsAppConnectionMethod;
    phoneNumber: string;
    displayName: string;
    assignedAgentName: string;
    routedLeadChannels?: CrmLeadPlatform[];
    isDefault?: boolean;
  }) => WhatsAppLinkedAccountProfile;
  updateWhatsAppAccount: (accountId: string, updates: Partial<WhatsAppLinkedAccountProfile>) => void;
  removeWhatsAppAccount: (accountId: string) => Promise<{ ok: boolean; error?: string }>;
  setDefaultWhatsAppAccount: (accountId: string) => void;
  connectWhatsAppAccountQr: (
    accountId: string,
    resetSession?: boolean
  ) => Promise<{ ok: boolean; status?: string; error?: string }>;
  disconnectWhatsAppAccountQr: (accountId: string) => Promise<{ ok: boolean; error?: string }>;
  whatsappTemplates: WhatsAppTemplate[];
  createWhatsAppTemplate: (
    tpl: Omit<WhatsAppTemplate, 'id' | 'createdAt' | 'updatedAt' | 'sentCount' | 'status' | 'metaTemplateId'>
  ) => Promise<{ ok: boolean; template?: WhatsAppTemplate; mode?: string; error?: string }>;
  updateWhatsAppTemplate: (id: string, updates: Partial<WhatsAppTemplate>) => void;
  deleteWhatsAppTemplate: (id: string) => void;
  syncWhatsAppTemplatesFromApi: () => Promise<{ ok: boolean; syncedCount: number; mode: string; error?: string }>;
  whatsappDispatchLogs: WhatsAppDispatchLog[];
  sendWhatsAppToReservations: (
    templateId: string,
    targetReservations: Reservation[],
    uiOptions?: WhatsAppDispatchUiOptions,
    accountId?: string
  ) => Promise<{ ok: boolean; sentCount: number; failedCount: number; mode: string; error?: string }>;
  sendWhatsAppToCustomNumbers: (
    templateId: string,
    recipients: { phone: string; guestName?: string }[],
    variableOverrides?: Partial<Record<WhatsAppVariableKey, string>>,
    uiOptions?: WhatsAppDispatchUiOptions,
    accountId?: string
  ) => Promise<{
    ok: boolean;
    sentCount: number;
    failedCount: number;
    mode: string;
    error?: string;
    results?: Array<{ phone: string; guestName: string; ok: boolean; error?: string; wamid?: string }>;
  }>;
  updateWhatsAppLogStatus: (id: string, status: WhatsAppDispatchLog['status']) => void;
  whatsappDailyRules: WhatsAppDailyCampaignRule[];
  updateWhatsAppDailyRule: (id: string, updates: Partial<WhatsAppDailyCampaignRule>) => void;
  runWhatsAppDailyRule: (
    ruleId: string,
    targetDateIso: string
  ) => Promise<{ ok: boolean; sentCount: number; skippedCount: number; failedCount: number; error?: string }>;

  // Omnichannel CRM Suite (Conversations, Leads, Sales, Catalog, Auto Replies, Platforms)
  crmLeads: CrmLead[];
  createCrmLead: (lead: Omit<CrmLead, 'id' | 'createdAt' | 'lastActivityAt'>) => CrmLead;
  updateCrmLead: (id: string, updates: Partial<CrmLead>) => void;
  deleteCrmLead: (id: string) => void;
  moveCrmLeadStage: (id: string, stage: CrmLeadStage) => void;
  convertCrmLeadToSale: (
    leadId: string,
    options?: {
      productId?: string;
      packageName?: string;
      travelDate?: string;
      paxCount?: number;
      amountAED?: number;
      discountAED?: number;
      markAsWonBooking?: boolean;
      paymentMethod?: string;
    }
  ) => { ok: boolean; deal?: CrmSaleDeal; reservationId?: string; error?: string };

  crmConversations: CrmConversation[];
  sendCrmConversationMessage: (
    conversationId: string,
    text: string,
    options?: {
      attachmentProductId?: string;
      attachmentProductTitle?: string;
      templateName?: string;
      accountId?: string;
    }
  ) => Promise<{ ok: boolean; mode?: string; error?: string }>;
  addCrmInternalNote: (conversationId: string, noteText: string) => void;
  updateCrmConversationStatus: (conversationId: string, status: CrmConversationStatus) => void;
  assignCrmConversation: (conversationId: string, staffName: string) => void;
  assignConversationWhatsAppAccount: (conversationId: string, whatsappAccountId: string) => void;
  markCrmConversationRead: (conversationId: string) => void;
  simulateInboundCrmMessage: (
    conversationId: string,
    inboundText: string
  ) => { autoReplyTriggered?: CrmAutoReplyRule | null };
  startConversationFromLead: (leadId: string, initialMessage?: string) => CrmConversation | null;

  crmSales: CrmSaleDeal[];
  createCrmSale: (
    sale: Omit<CrmSaleDeal, 'id' | 'dealCode' | 'createdAt' | 'netAmountAED'>
  ) => CrmSaleDeal;
  updateCrmSaleStage: (
    id: string,
    stage: CrmSaleStage,
    paymentMethod?: string,
    createBookingIfWon?: boolean
  ) => { ok: boolean; reservationId?: string };

  crmAutoReplies: CrmAutoReplyRule[];
  createCrmAutoReply: (
    rule: Omit<CrmAutoReplyRule, 'id' | 'triggerCount'>
  ) => CrmAutoReplyRule;
  updateCrmAutoReply: (id: string, updates: Partial<CrmAutoReplyRule>) => void;
  deleteCrmAutoReply: (id: string) => void;
  evaluateAutoReplyForText: (
    platform: CrmLeadPlatform,
    messageText: string,
    recordHit?: boolean
  ) => CrmAutoReplyRule | null;

  crmPlatforms: CrmPlatformConnection[];
  connectCrmPlatform: (
    platform: CrmLeadPlatform,
    updates?: Partial<CrmPlatformConnection>
  ) => void;
  disconnectCrmPlatform: (platform: CrmLeadPlatform) => void;
  updateCrmPlatform: (platform: CrmLeadPlatform, updates: Partial<CrmPlatformConnection>) => void;
  captureWebhookLead: (payload: {
    platform: CrmLeadPlatform;
    name: string;
    phone: string;
    email?: string;
    campaignName?: string;
    message?: string;
    estimatedValueAED?: number;
    paxCount?: number;
    productId?: string;
    productTitle?: string;
    whatsappAccountId?: string;
  }) => Promise<{ ok: boolean; lead?: CrmLead; conversation?: CrmConversation; autoReplied?: boolean; error?: string }>;

  crmCatalogSyncedIds: string[];
  toggleCrmCatalogSync: (productId: string) => void;

  // Table & Deck Floor Plan Management
  vesselTables: VesselTable[];
  tableAllocations: TableAllocation[];
  deckBlueprints: Partial<Record<DeckFloor, DeckBlueprintReference>>;
  setDeckBlueprint: (
    deck: DeckFloor,
    blueprint: DeckBlueprintReference | null
  ) => { ok: boolean; error?: string };
  updateDeckBlueprintOpacity: (deck: DeckFloor, opacity: number) => void;
  addVesselTable: (
    table: Omit<VesselTable, 'id'>
  ) => { ok: boolean; table?: VesselTable; error?: string };
  updateVesselTable: (
    id: string,
    updates: Partial<VesselTable>
  ) => { ok: boolean; error?: string };
  deleteVesselTable: (id: string) => { ok: boolean; error?: string };
  resetDefaultDeckLayout: (deck?: DeckFloor) => { ok: boolean; error?: string };
  allocateReservationToTable: (params: {
    reservationId: string;
    tableId: string;
    seatsAllocated?: number;
    notes?: string;
    replaceExistingForReservation?: boolean;
  }) => { ok: boolean; allocation?: TableAllocation; error?: string };
  removeTableAllocation: (allocationId: string) => void;
  unassignReservationTables: (reservationId: string, date?: string) => void;
  clearDateTableAllocations: (
    date: string,
    options?: { deck?: DeckFloor | 'ALL'; autoOnly?: boolean; tripKey?: TripScheduleKey | 'ALL' }
  ) => number;
  autoAllocateTablesForDate: (options: {
    date: string;
    tripFilter?: TripScheduleKey | 'ALL';
    deckFilter?: DeckFloor | 'ALL';
    preserveManualOnly?: boolean;
  }) => AutoAllocateResult;

  // Reset
  resetAllData: () => void;
}

const STORAGE_KEY = 'celeste_holidays_portal_v9';
const BOKUN_ONLY_CLEANUP_KEY = `${STORAGE_KEY}_bokun_only_v1`;
const BOKUN_ONLY_DB_CLEANUP_KEY = `${STORAGE_KEY}_bokun_only_db_v1`;

let uniqueIdSequence = 0;
const generateUniqueId = (prefix: string): string => {
  uniqueIdSequence += 1;
  return `${prefix}-${Date.now()}-${uniqueIdSequence}-${Math.random().toString(36).slice(2, 6)}`;
};

const sanitizeUniqueTransactions = (items: unknown): AccountingTransaction[] => {
  if (!Array.isArray(items)) return INITIAL_ACCOUNTING_TRANSACTIONS;
  const seenIds = new Set<string>();
  const seenFingerprints = new Set<string>();
  const cleaned: AccountingTransaction[] = [];

  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const tx = raw as AccountingTransaction;
    const fingerprint = `${tx.date}|${tx.type}|${tx.partyName}|${tx.description}|${tx.totalAED}`;

    // Skip exact twin copies created if a sync collided with identical booking details
    if (seenIds.has(tx.id) && seenFingerprints.has(fingerprint)) {
      continue;
    }

    const safeId = !tx.id || seenIds.has(tx.id) ? generateUniqueId('acc-tx') : tx.id;
    seenIds.add(safeId);
    seenFingerprints.add(fingerprint);
    cleaned.push(safeId === tx.id ? tx : { ...tx, id: safeId });
  }
  return cleaned;
};

const sanitizeUniqueById = <T extends { id: string }>(
  items: unknown,
  prefix: string,
  fallback: T[]
): T[] => {
  if (!Array.isArray(items)) return fallback;
  const seen = new Set<string>();
  return items
    .filter((item): item is T => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const safeId = !item.id || seen.has(item.id) ? generateUniqueId(prefix) : item.id;
      seen.add(safeId);
      return safeId === item.id ? item : { ...item, id: safeId };
    });
};

const CelesteContext = createContext<CelesteContextType | undefined>(undefined);

export const CelesteProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme state ('dark' | 'light') - Defaults to crisp light mode
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_theme`);
      if (saved === 'light') return 'light';
    } catch {}
    return 'light';
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_theme`, theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {
      console.error(e);
    }
  }, [theme]);

  const setTheme = (newTheme: 'dark' | 'light') => {
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Load initial data from localStorage if present
  const [whiteLabel, setWhiteLabel] = useState<WhiteLabelConfig>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_whitelabel`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          parsed.primaryColor === '#d4af37' ||
          parsed.primaryColor === '#f58220' ||
          parsed.frontendBgColor === '#020617' ||
          parsed.adminBgColor === '#090e1a'
        ) {
          return {
            ...parsed,
            ...INITIAL_WHITE_LABEL,
            primaryColor: '#0047b3',
            accentColor: '#0047b3',
            frontendBgColor: '#ffffff',
            frontendFontColor: '#0f172a',
            frontendHeadingColor: '#0047b3',
            adminBgColor: '#f8fafc',
            adminFontColor: '#0f172a',
            adminHeadingColor: '#0047b3'
          };
        }
        return parsed;
      }
    } catch {}
    return INITIAL_WHITE_LABEL;
  });

  const [users, setUsers] = useState<User[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_users`);
      if (saved) {
        const parsed: User[] = JSON.parse(saved);
        const mapped: User[] = parsed.map((u: User) => {
          const preset = INITIAL_USERS.find((init) => init.id === u.id);
          const resolvedUsername =
            u.username || preset?.username || (u.email ? u.email.split('@')[0].toLowerCase() : undefined);
          if (u.role !== 'super_admin') {
            let staffModules = [...u.allowedModules];
            if (u.id === 'user-staff-reservations') {
              if (!staffModules.includes('whatsapp_crm')) {
                staffModules.push('whatsapp_crm' as ModuleKey);
              }
              if (!staffModules.includes('table_management')) {
                staffModules.push('table_management' as ModuleKey);
              }
            }
            return {
              ...u,
              username: resolvedUsername,
              allowedModules: staffModules
            };
          }
          let nextModules: ModuleKey[] = u.allowedModules.includes('accounts_finance')
            ? u.allowedModules
            : [...u.allowedModules, 'accounts_finance' as ModuleKey];
          if (!nextModules.includes('whatsapp_crm')) {
            nextModules = [...nextModules, 'whatsapp_crm' as ModuleKey];
          }
          if (!nextModules.includes('table_management')) {
            nextModules = [...nextModules, 'table_management' as ModuleKey];
          }
          return {
            ...u,
            username: resolvedUsername,
            name: 'Super Admin',
            allowedModules: nextModules
          };
        });
        const requiredSeedIds = [
          'user-staff-finance',
          'user-staff-checkin',
          'user-staff-table-allocation',
          'user-staff-guest-support',
          'user-b2c-sarah'
        ];
        requiredSeedIds.forEach((seedId) => {
          const seedUser = INITIAL_USERS.find((u) => u.id === seedId);
          if (
            seedUser &&
            !mapped.some(
              (u) => u.id === seedUser.id || u.email.toLowerCase() === seedUser.email.toLowerCase()
            )
          ) {
            mapped.push(seedUser);
          }
        });
        return mapped;
      }
    } catch {}
    return INITIAL_USERS;
  });

  const [b2bPartners, setB2bPartners] = useState<B2BPartner[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_partners`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_B2B_PARTNERS;
  });

  const [categoryTypes, setCategoryTypes] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_category_types`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_CATEGORY_TYPES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_category_types`, JSON.stringify(categoryTypes));
    } catch {}
  }, [categoryTypes]);

  const [experienceCategories, setExperienceCategories] = useState<ExperienceCategory[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_experience_categories`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const withPolicies = parsed.map((c: ExperienceCategory) => {
            if (c.agePolicy) return { ...c, agePolicy: normalizeGuestAgePolicy(c.agePolicy) };
            const preset = INITIAL_EXPERIENCE_CATEGORIES.find(
              (init) => init.id === c.id || init.name.toLowerCase() === c.name.toLowerCase()
            );
            return {
              ...c,
              agePolicy: preset?.agePolicy ? { ...preset.agePolicy } : normalizeGuestAgePolicy(null)
            };
          });
          const repaired = withPolicies.map((c: ExperienceCategory) => {
            if (!c.thumbnail || c.thumbnail.includes('photo-1544620347')) {
              const preset = INITIAL_EXPERIENCE_CATEGORIES.find(
                (init) => init.id === c.id || init.name.toLowerCase() === c.name.toLowerCase()
              );
              if (preset?.thumbnail) {
                return { ...c, thumbnail: preset.thumbnail };
              }
            }
            return c;
          });
          const hasHolidayPackages = repaired.some(
            (c: ExperienceCategory) => c.name === 'Holiday Packages' || c.id === 'cat-holiday-packages'
          );
          if (!hasHolidayPackages) {
            const hpCat = INITIAL_EXPERIENCE_CATEGORIES.find((c) => c.id === 'cat-holiday-packages');
            if (hpCat) return [...repaired, hpCat];
          }
          return repaired;
        }
      }
    } catch {}
    return INITIAL_EXPERIENCE_CATEGORIES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_experience_categories`, JSON.stringify(experienceCategories));
    } catch {}
  }, [experienceCategories]);

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_categories`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (!parsed.includes('Holiday Packages')) {
            return [...parsed, 'Holiday Packages'];
          }
          return parsed;
        }
      }
    } catch {}
    return INITIAL_CATEGORIES;
  });

  const [products, setProducts] = useState<TravelProduct[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_products`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const alreadyCleaned = localStorage.getItem(BOKUN_ONLY_CLEANUP_KEY) === 'done';
          const source = alreadyCleaned ? parsed : parsed.filter(isBokunImportedProduct);
          return source.map((p: TravelProduct) => {
            if (p.heroImage && p.heroImage.includes('photo-1544620347')) {
              const preset = INITIAL_PRODUCTS.find((init) => init.id === p.id);
              if (preset) return { ...p, heroImage: preset.heroImage };
            }
            return p;
          });
        }
      }
    } catch {}
    return [];
  });

  const [seasonalPriceRules, setSeasonalPriceRules] = useState<SeasonalPriceRule[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_seasonal_rules`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_SEASONAL_RULES;
  });

  const [holidayPackages, setHolidayPackages] = useState<HolidayPackageCombo[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_holiday_packages`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_HOLIDAY_PACKAGES;
  });

  const [eventCategories, setEventCategories] = useState<EventCategory[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_event_categories`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_EVENT_CATEGORIES;
  });

  const [eventPackages, setEventPackages] = useState<EventPackage[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_event_packages`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_EVENT_PACKAGES;
  });

  // On-Page SEO & CMS State Hooks
  const [pageSeoSettings, setPageSeoSettings] = useState<Record<string, PageSeoSettings>>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_page_seo`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_PAGE_SEO_SETTINGS;
  });

  const [productSeoSettings, setProductSeoSettings] = useState<Record<string, PageSeoSettings>>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_product_seo`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  const [headerNavigation, setHeaderNavigation] = useState<HeaderNavigationItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_header_nav`);
      if (saved) {
        const parsed = JSON.parse(saved) as HeaderNavigationItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const singleWordMap: Record<string, string> = {
            'Experiences & Tours': 'Experiences',
            'Events & Celebrations': 'Events',
            'About Us': 'About',
            'Why Celeste': 'Advantage',
            'Contact & Pier': 'Contact'
          };
          return parsed.map((item) => ({
            ...item,
            label: singleWordMap[item.label] || item.label,
            badgeText:
              item.badgeText === 'Daily' || item.badgeText === 'VIP' ? undefined : item.badgeText
          }));
        }
      }
    } catch {}
    return INITIAL_HEADER_NAVIGATION;
  });

  const [announcementBanner, setAnnouncementBanner] = useState<AnnouncementBannerConfig>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_announcement_banner`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_ANNOUNCEMENT_BANNER;
  });

  const [heroSlides, setHeroSlides] = useState<HeroSlideConfig[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_hero_slides`);
      if (saved) {
        const parsed = JSON.parse(saved) as HeroSlideConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((slide) => {
            const preset = INITIAL_HERO_SLIDES.find((s) => s.id === slide.id);
            const hasStaleDefaultUrl =
              !slide.image ||
              slide.image.includes('photo-1544620347') ||
              (preset && slide.image.includes('images.unsplash.com'));
            return {
              ...slide,
              category: slide.category || preset?.category || 'Dinner Cruise',
              image: hasStaleDefaultUrl && preset ? preset.image : slide.image,
              badge: (slide.badge || '').replace(/^[✨🌅👑]\s*/, '')
            };
          });
        }
      }
    } catch {}
    return INITIAL_HERO_SLIDES;
  });

  const [cmsPages, setCmsPages] = useState<CmsPage[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_cms_pages`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_CMS_PAGES;
  });

  const [cmsContact, setCmsContact] = useState<CmsWebsiteContact>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_cms_contact`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_WEBSITE_CONTACT;
  });

  const [holidayHomes, setHolidayHomes] = useState<HolidayHomeRoom[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_holidayhomes`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_HOLIDAY_HOMES;
  });

  const [holidayHomeBookings, setHolidayHomeBookings] = useState<HolidayHomeBooking[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_hh_bookings`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_HOLIDAY_HOME_BOOKINGS;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_inventory`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_INVENTORY;
  });

  const [reservations, setReservations] = useState<Reservation[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_reservations`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const alreadyCleaned = localStorage.getItem(BOKUN_ONLY_CLEANUP_KEY) === 'done';
          return alreadyCleaned ? parsed : parsed.filter(isBokunImportedReservation);
        }
      }
    } catch {}
    return [];
  });

  const LEGACY_SEED_SECRET_TOKENS = new Set([
    'gyg_live_8f93a102bc4e89',
    'klk_live_44901ba87e22',
    'vtr_live_992144ba0012',
    'bkn_live_7718920ab411',
    'exp_live_22991044ba99',
    'whsec_gyg_live_sync_2026',
    'whsec_klook_feed_dxb',
    'whsec_viator_prod_sync',
    'whsec_bokun_live_v2',
    'whsec_expedia_webhook'
  ]);

  const maskSecretForBrowser = (val: string | undefined): string => {
    const clean = String(val || '').trim();
    if (!clean || LEGACY_SEED_SECRET_TOKENS.has(clean)) return '';
    if (clean.includes('••••') || clean.startsWith('••')) return clean;
    return clean.length <= 4 ? '••••' : `••••${clean.slice(-4)}`;
  };

  const [otaIntegrations, setOtaIntegrations] = useState<OTAIntegration[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_ota_integrations`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const sanitized: OTAIntegration[] = parsed.map((item: OTAIntegration) => {
            const isLegacyBokunUrl = item.id === 'ota-bokun' && item.endpoint?.includes('bokun.io/api/v2');
            const def = INITIAL_OTA_INTEGRATIONS.find((d) => d.id === item.id);
            return {
              ...(def || {}),
              ...item,
              endpoint: isLegacyBokunUrl ? 'https://api.bokun.io' : item.endpoint || def?.endpoint || '',
              apiKey: maskSecretForBrowser(item.apiKey),
              secretKey: '',
              webhookSecret: ''
            };
          });
          // Merge any newly introduced core portals such as Trip.com
          for (const def of INITIAL_OTA_INTEGRATIONS) {
            if (!sanitized.some((s) => s.id === def.id)) {
              sanitized.push(def);
            }
          }
          return sanitized;
        }
      }
    } catch {}
    return INITIAL_OTA_INTEGRATIONS;
  });

  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_payment_gateways`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_PAYMENT_GATEWAYS;
  });

  const [partnerApiKeys, setPartnerApiKeys] = useState<PartnerApiKey[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_partner_api_keys`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_PARTNER_API_KEYS;
  });

  const [customPrices, setCustomPrices] = useState<CustomPartnerPriceOverride[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_custom_prices`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_CUSTOM_PRICES;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_audit_logs`);
      if (saved) return sanitizeUniqueById<AuditLog>(JSON.parse(saved), 'log', INITIAL_AUDIT_LOGS);
    } catch {}
    return INITIAL_AUDIT_LOGS;
  });

  const [accountingTransactions, setAccountingTransactions] = useState<AccountingTransaction[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_acc_transactions`);
      if (saved) return sanitizeUniqueTransactions(JSON.parse(saved));
    } catch {}
    return INITIAL_ACCOUNTING_TRANSACTIONS;
  });

  const [accountingInvoices, setAccountingInvoices] = useState<AccountingInvoice[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_acc_invoices`);
      if (saved) {
        return sanitizeUniqueById<AccountingInvoice>(
          JSON.parse(saved),
          'inv',
          INITIAL_ACCOUNTING_INVOICES
        );
      }
    } catch {}
    return INITIAL_ACCOUNTING_INVOICES;
  });

  const [chartOfAccounts, setChartOfAccounts] = useState<ChartOfAccount[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_chart_of_accounts`);
      if (saved) {
        return sanitizeUniqueById<ChartOfAccount>(
          JSON.parse(saved),
          'coa',
          INITIAL_CHART_OF_ACCOUNTS
        );
      }
    } catch {}
    return INITIAL_CHART_OF_ACCOUNTS;
  });

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_journal_entries`);
      if (saved) {
        return sanitizeUniqueById<JournalEntry>(
          JSON.parse(saved),
          'jv',
          INITIAL_JOURNAL_ENTRIES
        );
      }
    } catch {}
    return INITIAL_JOURNAL_ENTRIES;
  });

  const [booksClosedThrough, setBooksClosedThrough] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_books_closed_through`);
      if (saved !== null) return saved;
    } catch {}
    return '2026-09-30';
  });

  // WhatsApp Business CRM State
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppApiStatus>({
    connected: false,
    mode: 'crm_sandbox',
    graphVersion: 'v21.0',
    phoneNumberIdMasked: null,
    wabaConfigured: false,
    qrStatus: 'disconnected',
    qrDataUrl: null,
    qrGeneratedAt: null,
    linkedAccount: null,
    lastQrError: null
  });

  const [whatsappAccounts, setWhatsappAccounts] = useState<WhatsAppLinkedAccountProfile[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_whatsapp_accounts`);
      if (saved) {
        const parsed = sanitizeUniqueById<WhatsAppLinkedAccountProfile>(
          JSON.parse(saved),
          'wa-acc',
          INITIAL_WHATSAPP_ACCOUNTS
        );
        if (parsed.length > 0) return parsed;
      }
    } catch {}
    return INITIAL_WHATSAPP_ACCOUNTS;
  });

  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_whatsapp_templates`);
      if (saved) {
        return sanitizeUniqueById<WhatsAppTemplate>(
          JSON.parse(saved),
          'wa-tpl',
          INITIAL_WHATSAPP_TEMPLATES
        );
      }
    } catch {}
    return INITIAL_WHATSAPP_TEMPLATES;
  });

  const [whatsappDispatchLogs, setWhatsappDispatchLogs] = useState<WhatsAppDispatchLog[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_whatsapp_logs`);
      if (saved) {
        return sanitizeUniqueById<WhatsAppDispatchLog>(
          JSON.parse(saved),
          'wa-log',
          INITIAL_WHATSAPP_LOGS
        );
      }
    } catch {}
    return INITIAL_WHATSAPP_LOGS;
  });

  const [whatsappDailyRules, setWhatsappDailyRules] = useState<WhatsAppDailyCampaignRule[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_whatsapp_rules`);
      if (saved) {
        return sanitizeUniqueById<WhatsAppDailyCampaignRule>(
          JSON.parse(saved),
          'wa-rule',
          INITIAL_WHATSAPP_RULES
        );
      }
    } catch {}
    return INITIAL_WHATSAPP_RULES;
  });

  // Omnichannel CRM Suite State
  const [crmLeads, setCrmLeads] = useState<CrmLead[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_leads`);
      if (saved) return sanitizeUniqueById<CrmLead>(JSON.parse(saved), 'lead', INITIAL_CRM_LEADS);
    } catch {}
    return INITIAL_CRM_LEADS;
  });

  const [crmConversations, setCrmConversations] = useState<CrmConversation[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_conversations`);
      if (saved) {
        return sanitizeUniqueById<CrmConversation>(
          JSON.parse(saved),
          'conv',
          INITIAL_CRM_CONVERSATIONS
        );
      }
    } catch {}
    return INITIAL_CRM_CONVERSATIONS;
  });

  const [crmSales, setCrmSales] = useState<CrmSaleDeal[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_sales`);
      if (saved) return sanitizeUniqueById<CrmSaleDeal>(JSON.parse(saved), 'sale', INITIAL_CRM_SALES);
    } catch {}
    return INITIAL_CRM_SALES;
  });

  const [crmAutoReplies, setCrmAutoReplies] = useState<CrmAutoReplyRule[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_auto_replies`);
      if (saved) {
        return sanitizeUniqueById<CrmAutoReplyRule>(
          JSON.parse(saved),
          'ar',
          INITIAL_CRM_AUTO_REPLIES
        );
      }
    } catch {}
    return INITIAL_CRM_AUTO_REPLIES;
  });

  const [crmPlatforms, setCrmPlatforms] = useState<CrmPlatformConnection[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_platforms`);
      if (saved) {
        return sanitizeUniqueById<CrmPlatformConnection>(
          JSON.parse(saved),
          'plat',
          INITIAL_CRM_PLATFORMS
        );
      }
    } catch {}
    return INITIAL_CRM_PLATFORMS;
  });

  const [crmCatalogSyncedIds, setCrmCatalogSyncedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_crm_catalog_synced`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const alreadyCleaned = localStorage.getItem(BOKUN_ONLY_CLEANUP_KEY) === 'done';
          const ids = parsed.map(String);
          return alreadyCleaned ? ids : ids.filter((id) => id.startsWith('bokun-prod-'));
        }
      }
    } catch {}
    return [];
  });

  const [vesselTables, setVesselTables] = useState<VesselTable[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_vessel_tables`);
      if (saved) {
        const rawParsed = JSON.parse(saved);
        if (Array.isArray(rawParsed) && rawParsed.length > 0) {
          // Upgrade prior seeds (without explicit rowNumber or >8-pax rows) to strict 8-pax/row layout
          const isLegacyOrPreRowSeed =
            rawParsed.every(
              (t: any) =>
                typeof t?.id === 'string' &&
                (t.id.startsWith('tbl-md-0') ||
                  t.id.startsWith('tbl-md-1') ||
                  t.id.startsWith('tbl-ud-0') ||
                  t.id.startsWith('tbl-ud-1'))
            ) || rawParsed.every((t: any) => typeof t?.rowNumber !== 'number');
          if (isLegacyOrPreRowSeed) {
            return INITIAL_VESSEL_TABLES;
          }
          const sanitized = sanitizeUniqueById<VesselTable>(
            rawParsed.map((t: any) => {
              const chairsCount = Math.max(
                1,
                Math.min(MAX_CHAIRS_PER_TABLE, Math.round(Number(t?.chairs) || 2))
              );
              const deck: DeckFloor = t?.deck === 'Upper Deck' ? 'Upper Deck' : 'Main Deck';
              return {
                ...t,
                deck,
                chairs: chairsCount,
                shape: getShapeForChairs(chairsCount),
                side: t?.side || (Number(t?.x) <= 50 ? 'left' : 'right'),
                rowNumber: resolveTableRow({
                  deck,
                  rowNumber: t?.rowNumber,
                  y: Number(t?.y) || 20
                })
              };
            }),
            'tbl',
            INITIAL_VESSEL_TABLES
          );
          if (sanitized.length > 0) return sanitized;
        }
      }
    } catch {}
    return INITIAL_VESSEL_TABLES;
  });

  const [tableAllocations, setTableAllocations] = useState<TableAllocation[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_table_allocations`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const alreadyCleaned = localStorage.getItem(BOKUN_ONLY_CLEANUP_KEY) === 'done';
          const cleaned = alreadyCleaned
            ? parsed
            : parsed.filter(
                (a: any) =>
                  typeof a?.reservationId === 'string' && a.reservationId.startsWith('CEL-BOK-')
              );
          return sanitizeUniqueById<TableAllocation>(cleaned, 'tbl-alloc', []);
        }
      }
    } catch {}
    return [];
  });

  const [deckBlueprints, setDeckBlueprints] = useState<
    Partial<Record<DeckFloor, DeckBlueprintReference>>
  >(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_deck_blueprints`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  });

  const mapServerStatus = (data: any): WhatsAppApiStatus => ({
    connected: Boolean(data?.connected),
    mode:
      data?.mode === 'live_api'
        ? 'live_api'
        : data?.mode === 'qr_linked'
        ? 'qr_linked'
        : 'crm_sandbox',
    graphVersion: data?.graphVersion || 'v21.0',
    phoneNumberIdMasked: data?.phoneNumberIdMasked || null,
    wabaConfigured: Boolean(data?.wabaConfigured),
    qrStatus: data?.qrStatus || 'disconnected',
    qrDataUrl: data?.qrDataUrl || null,
    qrGeneratedAt: data?.qrGeneratedAt || null,
    linkedAccount: data?.linkedAccount || null,
    lastQrError: data?.lastQrError || null
  });

  const mergeServerSessionsIntoAccounts = (
    prev: WhatsAppLinkedAccountProfile[],
    sessions: Array<{
      accountId: string;
      connected: boolean;
      mode: string;
      qrStatus: WhatsAppQrStatus;
      qrDataUrl: string | null;
      qrGeneratedAt: string | null;
      linkedAccount: WhatsAppLinkedAccount | null;
      lastQrError: string | null;
    }>,
    cloudConfigured: boolean
  ): WhatsAppLinkedAccountProfile[] => {
    const sessionMap = new Map(sessions.map((s) => [s.accountId, s]));
    const updated = prev.map((acc) => {
      const live = sessionMap.get(acc.id);
      if (live) {
        const nextStatus: WhatsAppQrStatus =
          live.qrStatus ||
          (live.connected
            ? 'connected'
            : cloudConfigured && acc.connectionMethod === 'cloud_api'
            ? 'connected'
            : acc.status);
        const nextMode: WhatsAppLinkedAccountProfile['mode'] =
          nextStatus === 'connected'
            ? acc.connectionMethod === 'cloud_api' && cloudConfigured
              ? 'live_api'
              : 'qr_linked'
            : cloudConfigured && acc.connectionMethod === 'cloud_api'
            ? 'live_api'
            : 'crm_sandbox';
        return {
          ...acc,
          status: nextStatus,
          mode: nextMode,
          qrDataUrl: live.qrDataUrl || null,
          qrGeneratedAt: live.qrGeneratedAt || null,
          lastQrError: live.lastQrError || null,
          phoneNumber: live.linkedAccount?.phone || acc.phoneNumber,
          displayName: live.linkedAccount?.displayName || acc.displayName,
          connectedAt: live.linkedAccount?.connectedAt || acc.connectedAt
        };
      }
      if (cloudConfigured && acc.connectionMethod === 'cloud_api') {
        return { ...acc, status: 'connected' as const, mode: 'live_api' as const };
      }
      return acc;
    });

    for (const live of sessions) {
      if (!updated.some((a) => a.id === live.accountId)) {
        const liveStatus: WhatsAppQrStatus =
          live.qrStatus || (live.connected ? 'connected' : 'disconnected');
        updated.push({
          id: live.accountId,
          label: live.linkedAccount?.displayName || live.accountId,
          accountType: 'whatsapp_business',
          connectionMethod: 'qr_device',
          phoneNumber: live.linkedAccount?.phone || 'Pending QR Scan',
          displayName: live.linkedAccount?.displayName || 'WhatsApp Device',
          status: liveStatus,
          mode: liveStatus === 'connected' ? 'qr_linked' : 'crm_sandbox',
          qrDataUrl: live.qrDataUrl || null,
          qrGeneratedAt: live.qrGeneratedAt || null,
          lastQrError: live.lastQrError || null,
          connectedAt: live.linkedAccount?.connectedAt,
          isDefault: false,
          assignedAgentName: currentUser?.name || 'Kareem Farouq',
          routedLeadChannels: ['whatsapp']
        });
      }
    }

    return updated;
  };

  const refreshWhatsAppAccounts = async (): Promise<WhatsAppLinkedAccountProfile[] | null> => {
    try {
      const res = await fetch('/api/whatsapp/accounts');
      if (!res.ok) return null;
      const data = await res.json();
      const serverSessions = Array.isArray(data?.sessions) ? data.sessions : [];
      const cloudConfigured = Boolean(data?.cloudApi?.configured);
      let nextAccounts: WhatsAppLinkedAccountProfile[] = [];
      setWhatsappAccounts((prev) => {
        nextAccounts = mergeServerSessionsIntoAccounts(prev, serverSessions, cloudConfigured);
        return nextAccounts;
      });
      return nextAccounts;
    } catch {
      return null;
    }
  };

  const refreshWhatsAppStatus = async (): Promise<WhatsAppApiStatus | null> => {
    try {
      const defaultAcc = whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
      const query = defaultAcc ? `?accountId=${encodeURIComponent(defaultAcc.id)}` : '';
      const res = await fetch(`/api/whatsapp/status${query}`);
      if (res.ok) {
        const data = await res.json();
        const mapped = mapServerStatus(data);
        setWhatsappStatus(mapped);
        void refreshWhatsAppAccounts();
        return mapped;
      }
    } catch {
      // Keep current fallback status when status route is unavailable
    }
    return null;
  };

  const connectWhatsAppAccountQr = async (
    accountId: string,
    resetSession = false
  ): Promise<{ ok: boolean; status?: string; error?: string }> => {
    try {
      setWhatsappAccounts((prev) =>
        prev.map((a) =>
          a.id === accountId ? { ...a, status: 'connecting', lastQrError: null } : a
        )
      );
      const res = await fetch(
        `/api/whatsapp/accounts/${encodeURIComponent(accountId)}/qr/connect`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resetSession })
        }
      );
      const data = await res.json();
      const nextStatus: WhatsAppQrStatus = data?.qrStatus || 'disconnected';
      setWhatsappAccounts((prev) =>
        prev.map((a) =>
          a.id === accountId
            ? {
                ...a,
                connectionMethod: 'qr_device',
                status: nextStatus,
                mode: nextStatus === 'connected' ? 'qr_linked' : 'crm_sandbox',
                qrDataUrl: data?.qrDataUrl || null,
                qrGeneratedAt: data?.qrGeneratedAt || null,
                lastQrError: data?.lastQrError || data?.error || null,
                phoneNumber: data?.linkedAccount?.phone || a.phoneNumber,
                displayName: data?.linkedAccount?.displayName || a.displayName,
                connectedAt: data?.linkedAccount?.connectedAt || a.connectedAt
              }
            : a
        )
      );
      if (whatsappAccounts.find((a) => a.id === accountId)?.isDefault) {
        setWhatsappStatus(mapServerStatus(data));
      }
      if (!res.ok || nextStatus === 'error') {
        return {
          ok: false,
          status: nextStatus,
          error: data?.lastQrError || data?.error || 'Unable to generate WhatsApp QR code.'
        };
      }
      return { ok: true, status: nextStatus };
    } catch (err: any) {
      const msg = err?.message || 'Network error starting WhatsApp QR session.';
      setWhatsappAccounts((prev) =>
        prev.map((a) => (a.id === accountId ? { ...a, status: 'error', lastQrError: msg } : a))
      );
      return { ok: false, error: msg };
    }
  };

  const disconnectWhatsAppAccountQr = async (
    accountId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(
        `/api/whatsapp/accounts/${encodeURIComponent(accountId)}/qr/disconnect`,
        { method: 'POST' }
      );
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data?.error || 'Failed to disconnect account session.' };
      }
      setWhatsappAccounts((prev) =>
        prev.map((a) =>
          a.id === accountId
            ? {
                ...a,
                status: 'disconnected',
                mode: 'crm_sandbox',
                qrDataUrl: null,
                qrGeneratedAt: null,
                lastQrError: null
              }
            : a
        )
      );
      const targetAcc = whatsappAccounts.find((a) => a.id === accountId);
      if (targetAcc?.isDefault) {
        setWhatsappStatus(mapServerStatus(data));
      }
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'WhatsApp Account Disconnected',
        module: 'WhatsApp Business CRM',
        details: `Unlinked QR Web session for ${targetAcc?.label || accountId} (${targetAcc?.phoneNumber || ''})`,
        severity: 'warning'
      });
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Failed to disconnect WhatsApp session.' };
    }
  };

  const addWhatsAppAccount = (input: {
    label: string;
    accountType: WhatsAppAccountType;
    connectionMethod: WhatsAppConnectionMethod;
    phoneNumber: string;
    displayName: string;
    assignedAgentName: string;
    routedLeadChannels?: CrmLeadPlatform[];
    isDefault?: boolean;
  }): WhatsAppLinkedAccountProfile => {
    const slugBase = input.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 20);
    const id = `wa-acc-${slugBase || 'line'}-${Math.random().toString(36).slice(2, 6)}`;
    const makeDefault = Boolean(input.isDefault) || whatsappAccounts.length === 0;
    const isLiveCloud = input.connectionMethod === 'cloud_api' && whatsappStatus.wabaConfigured;
    const created: WhatsAppLinkedAccountProfile = {
      id,
      label: input.label.trim() || 'New WhatsApp Line',
      accountType: input.accountType,
      connectionMethod: input.connectionMethod,
      phoneNumber: input.phoneNumber.trim() || 'Pending QR Pair',
      displayName: input.displayName.trim() || input.label.trim() || 'Celeste Holidays',
      status: isLiveCloud ? 'connected' : 'disconnected',
      mode: isLiveCloud ? 'live_api' : 'crm_sandbox',
      qrDataUrl: null,
      qrGeneratedAt: null,
      lastQrError: null,
      isDefault: makeDefault,
      assignedAgentName: input.assignedAgentName || currentUser?.name || 'Kareem Farouq',
      routedLeadChannels: input.routedLeadChannels && input.routedLeadChannels.length > 0 ? input.routedLeadChannels : ['whatsapp']
    };
    setWhatsappAccounts((prev) => {
      const base = makeDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [...base, created];
    });
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'WhatsApp Account Added',
      module: 'WhatsApp Business CRM',
      details: `Registered ${created.accountType === 'whatsapp_business' ? 'WhatsApp Business' : 'Standard WhatsApp'} line "${created.label}" (${created.phoneNumber})`,
      severity: 'info'
    });
    return created;
  };

  const updateWhatsAppAccount = (
    accountId: string,
    updates: Partial<WhatsAppLinkedAccountProfile>
  ) => {
    setWhatsappAccounts((prev) =>
      prev.map((a) => {
        if (a.id === accountId) {
          return { ...a, ...updates };
        }
        return updates.isDefault ? { ...a, isDefault: false } : a;
      })
    );
  };

  const setDefaultWhatsAppAccount = (accountId: string) => {
    setWhatsappAccounts((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === accountId }))
    );
  };

  const removeWhatsAppAccount = async (
    accountId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (whatsappAccounts.length <= 1) {
      return { ok: false, error: 'At least one WhatsApp account must remain configured.' };
    }
    try {
      await fetch(`/api/whatsapp/accounts/${encodeURIComponent(accountId)}`, {
        method: 'DELETE'
      });
    } catch {
      // Non-fatal if session did not exist on server yet
    }
    const target = whatsappAccounts.find((a) => a.id === accountId);
    const remaining = whatsappAccounts.filter((a) => a.id !== accountId);
    const fallbackId = remaining.find((a) => a.isDefault)?.id || remaining[0]?.id;
    const normalizedRemaining = remaining.map((a, idx) => ({
      ...a,
      isDefault: fallbackId ? a.id === fallbackId : idx === 0
    }));
    setWhatsappAccounts(normalizedRemaining);

    if (fallbackId) {
      const fallbackAcc = normalizedRemaining.find((a) => a.id === fallbackId);
      setCrmPlatforms((prev) =>
        prev.map((p) =>
          p.routedWhatsAppAccountId === accountId
            ? { ...p, routedWhatsAppAccountId: fallbackAcc?.id }
            : p
        )
      );
    }

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'WhatsApp Account Removed',
      module: 'WhatsApp Business CRM',
      details: `Removed WhatsApp account "${target?.label || accountId}"`,
      severity: 'warning'
    });
    return { ok: true };
  };

  const startWhatsAppQrConnect = async (resetSession = false) => {
    const defaultAcc = whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
    if (defaultAcc) {
      const res = await connectWhatsAppAccountQr(defaultAcc.id, resetSession);
      const latestStatus = await refreshWhatsAppStatus();
      return {
        ok: res.ok,
        status: latestStatus || whatsappStatus,
        error: res.error
      };
    }
    try {
      setWhatsappStatus((prev) => ({
        ...prev,
        qrStatus: 'connecting',
        lastQrError: null
      }));
      const res = await fetch('/api/whatsapp/qr/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetSession })
      });
      const data = await res.json();
      const mapped = mapServerStatus(data);
      setWhatsappStatus(mapped);
      if (!res.ok || mapped.qrStatus === 'error') {
        return {
          ok: false,
          status: mapped,
          error: mapped.lastQrError || 'Unable to generate WhatsApp QR code.'
        };
      }
      return { ok: true, status: mapped };
    } catch (err: any) {
      const msg = err?.message || 'Network error starting WhatsApp QR session.';
      setWhatsappStatus((prev) => ({
        ...prev,
        qrStatus: 'error',
        lastQrError: msg
      }));
      return { ok: false, error: msg };
    }
  };

  const disconnectWhatsAppQr = async () => {
    const defaultAcc = whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
    if (defaultAcc) {
      return disconnectWhatsAppAccountQr(defaultAcc.id);
    }
    try {
      const res = await fetch('/api/whatsapp/qr/disconnect', { method: 'POST' });
      const data = await res.json();
      const mapped = mapServerStatus(data);
      setWhatsappStatus(mapped);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Failed to disconnect WhatsApp Business session.' };
    }
  };

  useEffect(() => {
    void refreshWhatsAppStatus();
    void refreshWhatsAppAccounts();
  }, []);

  const hasPendingQrAccounts = whatsappAccounts.some(
    (a) => a.status === 'connecting' || a.status === 'qr_ready'
  );

  useEffect(() => {
    if (
      whatsappStatus.qrStatus !== 'connecting' &&
      whatsappStatus.qrStatus !== 'qr_ready' &&
      !hasPendingQrAccounts
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      void refreshWhatsAppStatus();
      void refreshWhatsAppAccounts();
    }, 2500);
    return () => window.clearInterval(timer);
  }, [whatsappStatus.qrStatus, hasPendingQrAccounts]);

  const hasConnectedQrAccounts =
    whatsappStatus.qrStatus === 'connected' ||
    whatsappAccounts.some((a) => a.connectionMethod === 'qr_device' && a.status === 'connected');

  // Poll real inbound WhatsApp messages across all QR-linked Business & Personal accounts
  useEffect(() => {
    if (!hasConnectedQrAccounts) return;
    let active = true;
    const pollInbox = async () => {
      try {
        const res = await fetch('/api/whatsapp/inbox');
        if (!res.ok || !active) return;
        const data = await res.json();
        const incoming: Array<{
          id: string;
          accountId?: string;
          fromPhone: string;
          senderName: string;
          text: string;
          timestamp: string;
        }> = Array.isArray(data?.messages) ? data.messages : [];
        if (incoming.length === 0) return;

        setCrmConversations((prev) => {
          let next = [...prev];
          for (const rec of incoming) {
            const existsInAny = next.some((c) => c.messages.some((m) => m.id === rec.id));
            if (existsInAny) continue;

            const receivingAcc =
              whatsappAccounts.find((a) => a.id === rec.accountId) ||
              whatsappAccounts.find((a) => a.isDefault) ||
              whatsappAccounts[0];
            const digits = rec.fromPhone.replace(/\D/g, '');
            const convIdx = next.findIndex(
              (c) =>
                c.phone.replace(/\D/g, '') === digits &&
                (!rec.accountId || !c.whatsappAccountId || c.whatsappAccountId === rec.accountId)
            );
            const newMsg: CrmMessage = {
              id: rec.id,
              conversationId:
                convIdx >= 0
                  ? next[convIdx].id
                  : `conv-wa-${receivingAcc?.id || 'default'}-${digits}`,
              direction: 'inbound',
              senderName: rec.senderName || rec.fromPhone,
              text: rec.text,
              platform: 'whatsapp',
              whatsappAccountId: receivingAcc?.id,
              whatsappAccountLabel: receivingAcc?.label,
              status: 'received',
              timestamp: rec.timestamp
            };

            if (convIdx >= 0) {
              const target = next[convIdx];
              const updated: CrmConversation = {
                ...target,
                whatsappAccountId: target.whatsappAccountId || receivingAcc?.id,
                whatsappAccountLabel: target.whatsappAccountLabel || receivingAcc?.label,
                status: 'open',
                unreadCount: target.unreadCount + 1,
                lastMessagePreview: rec.text,
                lastMessageAt: rec.timestamp,
                messages: [...target.messages, newMsg]
              };
              next = [updated, ...next.filter((_, idx) => idx !== convIdx)];
            } else {
              const created: CrmConversation = {
                id: `conv-wa-${receivingAcc?.id || 'default'}-${digits}`,
                contactName: rec.senderName || rec.fromPhone,
                contactHandle: rec.fromPhone,
                phone: rec.fromPhone,
                platform: 'whatsapp',
                whatsappAccountId: receivingAcc?.id,
                whatsappAccountLabel: receivingAcc?.label,
                status: 'open',
                unreadCount: 1,
                assignedStaffName:
                  receivingAcc?.assignedAgentName || currentUser?.name || 'Kareem Farouq',
                campaignSource: receivingAcc
                  ? `WhatsApp Inbound · ${receivingAcc.label}`
                  : 'WhatsApp Inbound Direct',
                lastMessagePreview: rec.text,
                lastMessageAt: rec.timestamp,
                messages: [newMsg]
              };
              next = [created, ...next];
            }
          }
          return next;
        });
      } catch {
        // Ignore transient polling errors
      }
    };

    void pollInbox();
    const timer = window.setInterval(() => {
      void pollInbox();
    }, 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [hasConnectedQrAccounts, whatsappAccounts]);

  // Default logged in as Super Admin so the user immediately experiences the dashboard
  const [currentUser, setCurrentUser] = useState<User | null>(INITIAL_USERS[0]);
  const [activeRole, setActiveRole] = useState<UserRole>('super_admin');
  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [serverAdminToken, setServerAdminToken] = useState<string | null>(null);
  const [isSyncingOTA, setIsSyncingOTA] = useState(false);
  const [otaHandshakeLogs, setOtaHandshakeLogs] = useState<OtaHandshakeLogEntry[]>([]);
  const [lastOtaAutoSyncAt, setLastOtaAutoSyncAt] = useState<string | null>(null);
  const autoSyncRevisionRef = useRef<number>(0);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  // Firebase Auth & Firestore Cloud Persistence State
  const [firebaseAuthReady, setFirebaseAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [isSavingToDb, setIsSavingToDb] = useState(false);
  const [lastDbSyncAt, setLastDbSyncAt] = useState<string | null>(null);
  const [dbSyncError, setDbSyncError] = useState<string | null>(null);
  const existingProductIdsRef = useRef<Set<string>>(new Set());
  const existingReservationIdsRef = useRef<Set<string>>(new Set());
  const initialLoadPromiseRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(BOKUN_ONLY_CLEANUP_KEY) !== 'done') {
        setProducts((prev) => prev.filter(isBokunImportedProduct));
        setReservations((prev) => prev.filter(isBokunImportedReservation));
        setTableAllocations((prev) =>
          prev.filter((a) => String(a.reservationId || '').startsWith('CEL-BOK-'))
        );
        setCrmCatalogSyncedIds((prev) =>
          prev.filter((id) => String(id).startsWith('bokun-prod-'))
        );
        localStorage.setItem(BOKUN_ONLY_CLEANUP_KEY, 'done');
      }
    } catch {}
  }, []);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!isMounted) return;
      setFirebaseUser(fbUser);
      setFirebaseAuthReady(true);

      const loadTask = (async () => {
        try {
          const adminFlag = await checkIsFirebaseAdmin(fbUser);
          if (!isMounted) return;
          setIsFirebaseAdmin(adminFlag);

          if (fbUser) {
            await ensureBootstrapAdminRecord(fbUser).catch(() => {});
          }

          const needsDbPurge =
            adminFlag &&
            Boolean(fbUser?.emailVerified) &&
            localStorage.getItem(BOKUN_ONLY_DB_CLEANUP_KEY) !== 'done';

          if (needsDbPurge) {
            const purgeRes = await purgeNonBokunFromFirestore();
            if (!isMounted) return;
            try {
              localStorage.setItem(BOKUN_ONLY_DB_CLEANUP_KEY, 'done');
            } catch {}
            if (purgeRes.deletedProductsCount > 0 || purgeRes.deletedReservationsCount > 0) {
              setLastDbSyncAt(new Date().toISOString());
            }
          }

          const loaded = await loadCatalogAndManifestFromFirestore(fbUser);
          if (!isMounted) return;

          const cleanLoadedProducts = loaded.products.filter(isBokunImportedProduct);
          const cleanLoadedReservations = loaded.reservations.filter(isBokunImportedReservation);
          const cleanProductIds = new Set(cleanLoadedProducts.map((p) => p.id));
          const cleanReservationIds = new Set(cleanLoadedReservations.map((r) => r.id));

          existingProductIdsRef.current = cleanProductIds;
          existingReservationIdsRef.current = cleanReservationIds;

          if (cleanLoadedProducts.length > 0) {
            setProducts((prev) => {
              const prevById = new Map(prev.map((item) => [item.id, item]));
              const mergedFirestore = cleanLoadedProducts.map((fp) => {
                const localMatch = prevById.get(fp.id);
                if (!localMatch) return fp;
                return {
                  ...localMatch,
                  ...fp,
                  itinerary: localMatch.itinerary || fp.itinerary,
                  reviews: localMatch.reviews,
                  meetingPoint: localMatch.meetingPoint,
                  transferOptions: localMatch.transferOptions,
                  agePolicy: localMatch.agePolicy
                };
              });
              const seen = new Set(mergedFirestore.map((item) => item.id));
              const remainingLocal = prev.filter((item) => !seen.has(item.id));
              return [...mergedFirestore, ...remainingLocal];
            });

            setCategories((prevCats) => {
              const nextCats = [...prevCats];
              for (const fp of cleanLoadedProducts) {
                if (
                  fp.category &&
                  !nextCats.some((c) => c.toLowerCase() === fp.category.toLowerCase())
                ) {
                  nextCats.push(fp.category);
                }
              }
              return nextCats;
            });
          }

          if (fbUser && fbUser.emailVerified && cleanLoadedReservations.length > 0) {
            setReservations((prev) => {
              const seenIds = new Set(cleanLoadedReservations.map((r) => r.id));
              const seenBokunIds = new Set(
                cleanLoadedReservations.map((r) => r.bokunBookingId).filter(Boolean)
              );
              const remainingLocal = prev.filter(
                (r) =>
                  !seenIds.has(r.id) &&
                  !(r.bokunBookingId && seenBokunIds.has(r.bokunBookingId))
              );
              return [...cleanLoadedReservations, ...remainingLocal];
            });
          }

          if (cleanLoadedProducts.length > 0 || cleanLoadedReservations.length > 0) {
            setLastDbSyncAt(new Date().toISOString());
            setDbSyncError(null);
          }
        } catch (err: any) {
          if (!isMounted) return;
          setDbSyncError(err?.message || 'Could not load cloud catalog/manifest from database.');
        }
      })();

      initialLoadPromiseRef.current = loadTask;
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const signInWithFirebaseGoogle = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      setDbSyncError(null);
      const cred = await signInWithPopup(auth, googleProvider);
      const adminFlag = await checkIsFirebaseAdmin(cred.user);
      setIsFirebaseAdmin(adminFlag);
      if (cred.user.emailVerified) {
        await ensureBootstrapAdminRecord(cred.user).catch(() => {});
      }
      return { ok: true };
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in cancelled or failed.';
      setDbSyncError(msg);
      return { ok: false, error: msg };
    }
  };

  const signOutFirebase = async (): Promise<void> => {
    await signOut(auth);
    setIsFirebaseAdmin(false);
  };

  const syncCatalogAndManifestToFirestore = async (
    overrideProducts?: TravelProduct[],
    overrideReservations?: Reservation[]
  ): Promise<{
    ok: boolean;
    savedProductsCount: number;
    savedReservationsCount: number;
    error?: string;
  }> => {
    const activeFbUser = auth.currentUser;
    if (!activeFbUser || !activeFbUser.emailVerified) {
      const msg = 'Connect a verified Google account to store products and bookings in the database.';
      setDbSyncError(msg);
      return { ok: false, savedProductsCount: 0, savedReservationsCount: 0, error: msg };
    }

    if (initialLoadPromiseRef.current) {
      await initialLoadPromiseRef.current.catch(() => {});
    }

    const adminFlag = await checkIsFirebaseAdmin(activeFbUser);
    const prodsToWrite = adminFlag ? overrideProducts ?? products : [];
    const resToWrite = overrideReservations ?? reservations;

    setIsSavingToDb(true);
    setDbSyncError(null);
    try {
      const saved = await saveProductsAndReservationsToFirestore({
        products: prodsToWrite,
        reservations: resToWrite,
        existingProductIds: existingProductIdsRef.current,
        existingReservationIds: existingReservationIdsRef.current,
        ownerUid: activeFbUser.uid
      });
      saved.updatedProductIds.forEach((id) => existingProductIdsRef.current.add(id));
      saved.updatedReservationIds.forEach((id) => existingReservationIdsRef.current.add(id));
      setLastDbSyncAt(new Date().toISOString());
      return {
        ok: true,
        savedProductsCount: saved.savedProductsCount,
        savedReservationsCount: saved.savedReservationsCount
      };
    } catch (err: any) {
      const msg = err?.message || 'Failed to persist records to Firestore database.';
      setDbSyncError(msg);
      return { ok: false, savedProductsCount: 0, savedReservationsCount: 0, error: msg };
    } finally {
      setIsSavingToDb(false);
    }
  };

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_whitelabel`, JSON.stringify(whiteLabel));
      localStorage.setItem(`${STORAGE_KEY}_users`, JSON.stringify(users));
      localStorage.setItem(`${STORAGE_KEY}_partners`, JSON.stringify(b2bPartners));
      localStorage.setItem(`${STORAGE_KEY}_categories`, JSON.stringify(categories));
      localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(products));
      localStorage.setItem(`${STORAGE_KEY}_holidayhomes`, JSON.stringify(holidayHomes));
      localStorage.setItem(`${STORAGE_KEY}_hh_bookings`, JSON.stringify(holidayHomeBookings));
      localStorage.setItem(`${STORAGE_KEY}_inventory`, JSON.stringify(inventory));
      localStorage.setItem(`${STORAGE_KEY}_reservations`, JSON.stringify(reservations));
      const sanitizedOtaForStorage = otaIntegrations.map((item) => ({
        ...item,
        apiKey: maskSecretForBrowser(item.apiKey),
        secretKey: '',
        webhookSecret: ''
      }));
      localStorage.setItem(`${STORAGE_KEY}_ota_integrations`, JSON.stringify(sanitizedOtaForStorage));
      localStorage.setItem(`${STORAGE_KEY}_payment_gateways`, JSON.stringify(paymentGateways));
      localStorage.setItem(`${STORAGE_KEY}_partner_api_keys`, JSON.stringify(partnerApiKeys));
      localStorage.setItem(`${STORAGE_KEY}_custom_prices`, JSON.stringify(customPrices));
      localStorage.setItem(`${STORAGE_KEY}_audit_logs`, JSON.stringify(auditLogs));
      localStorage.setItem(`${STORAGE_KEY}_seasonal_rules`, JSON.stringify(seasonalPriceRules));
      localStorage.setItem(`${STORAGE_KEY}_holiday_packages`, JSON.stringify(holidayPackages));
      localStorage.setItem(`${STORAGE_KEY}_event_categories`, JSON.stringify(eventCategories));
      localStorage.setItem(`${STORAGE_KEY}_event_packages`, JSON.stringify(eventPackages));
      localStorage.setItem(`${STORAGE_KEY}_page_seo`, JSON.stringify(pageSeoSettings));
      localStorage.setItem(`${STORAGE_KEY}_product_seo`, JSON.stringify(productSeoSettings));
      localStorage.setItem(`${STORAGE_KEY}_header_nav`, JSON.stringify(headerNavigation));
      localStorage.setItem(`${STORAGE_KEY}_announcement_banner`, JSON.stringify(announcementBanner));
      localStorage.setItem(`${STORAGE_KEY}_hero_slides`, JSON.stringify(heroSlides));
      localStorage.setItem(`${STORAGE_KEY}_cms_pages`, JSON.stringify(cmsPages));
      localStorage.setItem(`${STORAGE_KEY}_cms_contact`, JSON.stringify(cmsContact));
      localStorage.setItem(`${STORAGE_KEY}_acc_transactions`, JSON.stringify(accountingTransactions));
      localStorage.setItem(`${STORAGE_KEY}_acc_invoices`, JSON.stringify(accountingInvoices));
      localStorage.setItem(`${STORAGE_KEY}_chart_of_accounts`, JSON.stringify(chartOfAccounts));
      localStorage.setItem(`${STORAGE_KEY}_journal_entries`, JSON.stringify(journalEntries));
      localStorage.setItem(`${STORAGE_KEY}_books_closed_through`, booksClosedThrough);
      localStorage.setItem(`${STORAGE_KEY}_whatsapp_templates`, JSON.stringify(whatsappTemplates));
      localStorage.setItem(`${STORAGE_KEY}_whatsapp_logs`, JSON.stringify(whatsappDispatchLogs));
      localStorage.setItem(`${STORAGE_KEY}_whatsapp_rules`, JSON.stringify(whatsappDailyRules));
      localStorage.setItem(`${STORAGE_KEY}_whatsapp_accounts`, JSON.stringify(whatsappAccounts));
      localStorage.setItem(`${STORAGE_KEY}_crm_leads`, JSON.stringify(crmLeads));
      localStorage.setItem(`${STORAGE_KEY}_crm_conversations`, JSON.stringify(crmConversations));
      localStorage.setItem(`${STORAGE_KEY}_crm_sales`, JSON.stringify(crmSales));
      localStorage.setItem(`${STORAGE_KEY}_crm_auto_replies`, JSON.stringify(crmAutoReplies));
      localStorage.setItem(`${STORAGE_KEY}_crm_platforms`, JSON.stringify(crmPlatforms));
      localStorage.setItem(`${STORAGE_KEY}_crm_catalog_synced`, JSON.stringify(crmCatalogSyncedIds));
      localStorage.setItem(`${STORAGE_KEY}_vessel_tables`, JSON.stringify(vesselTables));
      localStorage.setItem(`${STORAGE_KEY}_table_allocations`, JSON.stringify(tableAllocations));
      try {
        localStorage.setItem(`${STORAGE_KEY}_deck_blueprints`, JSON.stringify(deckBlueprints));
      } catch {
        // Large uploaded PDF/images remain active in session state even if exceeding quota
      }
    } catch (e) {
      console.error(e);
    }
  }, [
    whiteLabel,
    users,
    b2bPartners,
    categories,
    products,
    holidayHomes,
    holidayHomeBookings,
    inventory,
    reservations,
    otaIntegrations,
    paymentGateways,
    partnerApiKeys,
    customPrices,
    auditLogs,
    seasonalPriceRules,
    holidayPackages,
    eventCategories,
    eventPackages,
    pageSeoSettings,
    productSeoSettings,
    headerNavigation,
    announcementBanner,
    heroSlides,
    cmsPages,
    cmsContact,
    accountingTransactions,
    accountingInvoices,
    chartOfAccounts,
    journalEntries,
    booksClosedThrough,
    whatsappTemplates,
    whatsappDispatchLogs,
    whatsappDailyRules,
    whatsappAccounts,
    crmLeads,
    crmConversations,
    crmSales,
    crmAutoReplies,
    crmPlatforms,
    crmCatalogSyncedIds,
    vesselTables,
    tableAllocations,
    deckBlueprints
  ]);

  // Find partner for current B2B user
  const currentPartner =
    currentUser?.role === 'b2b_partner' && currentUser.b2bPartnerId
      ? b2bPartners.find((p) => p.id === currentUser.b2bPartnerId) || null
      : null;

  // Helper for adding audit log
  const addAuditLog = (entry: Omit<AuditLog, 'id' | 'timestamp' | 'ipAddress'>) => {
    const now = new Date();
    const timestamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
    const newLog: AuditLog = {
      ...entry,
      id: generateUniqueId('log'),
      timestamp,
      ipAddress: '194.170.18.92' // Dubai Telecom IP
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  const isAccountant = Boolean(
    currentUser &&
      (currentUser.department === 'finance' ||
        currentUser.email.toLowerCase() === 'finance@celesteholidays.com')
  );

  const DEFAULT_DEMO_PASSWORDS: Record<UserRole, string> = {
    super_admin: 'celeste2026!',
    staff: 'staff2026!',
    b2b_partner: 'partner2026!',
    b2c_customer: 'customer2026!'
  };

  const revokeServerAdminSession = (tokenToRevoke: string | null) => {
    if (!tokenToRevoke) return;
    void fetch('/api/admin/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenToRevoke}` }
    }).catch(() => {});
  };

  const applyAuthenticatedSession = (matchedUser: User, stayOnCurrentModule?: boolean) => {
    if (matchedUser.role !== 'super_admin' && serverAdminToken) {
      revokeServerAdminSession(serverAdminToken);
      setServerAdminToken(null);
    }
    setCurrentUser(matchedUser);
    setActiveRole(matchedUser.role);
    const isAllowedCurrent =
      matchedUser.role === 'super_admin' ||
      (activeModule !== 'bokun_api_test' && matchedUser.allowedModules.includes(activeModule));
    if (!stayOnCurrentModule || !isAllowedCurrent) {
      const defaultModule: ModuleKey =
        matchedUser.role === 'b2c_customer'
          ? 'b2c_storefront'
          : matchedUser.allowedModules.includes('dashboard')
          ? 'dashboard'
          : matchedUser.allowedModules[0] || 'dashboard';
      setActiveModule(defaultModule);
    }

    addAuditLog({
      userEmail: matchedUser.email,
      userName: matchedUser.name,
      role: matchedUser.role,
      action: 'User Authentication',
      module: 'Security & Auth',
      details: `Successfully authenticated into session (${matchedUser.username || matchedUser.email}, role: ${matchedUser.role})`,
      severity: 'info'
    });
  };

  const loginAs = (role: UserRole, userEmail?: string, stayOnCurrentModule?: boolean) => {
    let matchedUser: User | undefined;
    if (userEmail) {
      const normalized = userEmail.trim().toLowerCase();
      matchedUser = users.find(
        (u) =>
          u.email.toLowerCase() === normalized ||
          (u.username && u.username.toLowerCase() === normalized)
      );
    } else {
      matchedUser = users.find((u) => u.role === role && u.active);
    }

    if (!matchedUser && role === 'b2c_customer' && userEmail) {
      const cleanEmail = userEmail.trim();
      const displayName = cleanEmail.split('@')[0]?.replace(/[._-]+/g, ' ') || 'Guest Traveler';
      const formattedName = displayName.replace(/\b\w/g, (ch) => ch.toUpperCase());
      matchedUser = {
        id: `user-customer-${Date.now()}`,
        name: formattedName,
        username: normalizeUsername(cleanEmail.split('@')[0] || 'guest'),
        email: cleanEmail,
        role: 'b2c_customer',
        allowedModules: ['b2c_storefront'],
        active: true
      };
      setUsers((prev) => [...prev, matchedUser!]);
    }

    if (matchedUser) {
      applyAuthenticatedSession(matchedUser, stayOnCurrentModule);
    }
  };

  const authenticateWithCredentials = async (
    role: UserRole,
    identifier: string,
    password: string
  ): Promise<{ ok: boolean; user?: User; error?: string }> => {
    const cleanId = identifier.trim().toLowerCase();
    if (!cleanId || !password) {
      return { ok: false, error: 'Please enter both username/email and password.' };
    }

    const matchedUser = users.find(
      (u) =>
        u.role === role &&
        (u.email.toLowerCase() === cleanId || (u.username && u.username.toLowerCase() === cleanId))
    );

    if (!matchedUser) {
      addAuditLog({
        userEmail: cleanId,
        userName: 'Unknown Sign-In',
        role,
        action: 'Failed Authentication Attempt',
        module: 'Security & Auth',
        details: `No ${role} account matched identifier "${cleanId}"`,
        severity: 'warning'
      });
      return { ok: false, error: 'Invalid username/email or password.' };
    }

    if (!matchedUser.active) {
      addAuditLog({
        userEmail: matchedUser.email,
        userName: matchedUser.name,
        role: matchedUser.role,
        action: 'Blocked Disabled Account Sign-In',
        module: 'Security & Auth',
        details: `Sign-in rejected because account ${matchedUser.email} is deactivated`,
        severity: 'warning'
      });
      return { ok: false, error: 'This account is currently deactivated. Contact Super Admin.' };
    }

    let passwordValid = false;
    if (matchedUser.passwordHash && matchedUser.passwordSalt) {
      passwordValid = await verifyPassword(
        password,
        matchedUser.passwordSalt,
        matchedUser.passwordHash
      );
    } else {
      passwordValid = password === DEFAULT_DEMO_PASSWORDS[matchedUser.role];
    }

    if (!passwordValid) {
      addAuditLog({
        userEmail: matchedUser.email,
        userName: matchedUser.name,
        role: matchedUser.role,
        action: 'Failed Authentication Attempt',
        module: 'Security & Auth',
        details: `Invalid password entered for ${matchedUser.username || matchedUser.email}`,
        severity: 'warning'
      });
      return { ok: false, error: 'Invalid username/email or password.' };
    }

    if (matchedUser.role === 'super_admin') {
      try {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: matchedUser.email, password })
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data?.token === 'string') {
            setServerAdminToken(data.token);
          }
        }
      } catch {
        // Admin server session can still be verified/claimed on server-protected views
      }
    }

    applyAuthenticatedSession(matchedUser);
    return { ok: true, user: matchedUser };
  };

  const logout = () => {
    if (serverAdminToken) {
      revokeServerAdminSession(serverAdminToken);
      setServerAdminToken(null);
    }
    if (currentUser) {
      addAuditLog({
        userEmail: currentUser.email,
        userName: currentUser.name,
        role: currentUser.role,
        action: 'User Logout',
        module: 'Security & Auth',
        details: `Session ended for ${currentUser.name}`,
        severity: 'info'
      });
    }
    setCurrentUser(null);
  };

  // White label updates
  const updateWhiteLabel = (config: Partial<WhiteLabelConfig>) => {
    setWhiteLabel((prev) => {
      const updated = { ...prev, ...config };
      return updated;
    });
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'White Label Updated',
      module: 'Branding & Theme',
      details: `Updated brand config: ${Object.keys(config).join(', ')}`,
      severity: 'info'
    });
  };

  const addCategoryType = (typeName: string) => {
    const trimmed = typeName.trim();
    if (!trimmed) return;
    setCategoryTypes((prev) =>
      prev.some((t) => t.toLowerCase() === trimmed.toLowerCase()) ? prev : [...prev, trimmed]
    );
  };

  // Categories
  const addCategory = (
    name: string,
    options?: {
      categoryType?: string;
      itemLabel?: string;
      tagline?: string;
      description?: string;
      thumbnail?: string;
      featuredOnHome?: boolean;
      defaultLocation?: string;
      defaultDuration?: string;
      agePolicy?: GuestAgePolicy;
    }
  ) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (options?.categoryType?.trim()) {
      addCategoryType(options.categoryType.trim());
    }
    setCategories((prev) =>
      prev.some((c) => c.toLowerCase() === trimmed.toLowerCase()) ? prev : [...prev, trimmed]
    );
    setExperienceCategories((prev) => {
      if (prev.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) return prev;
      const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const newExpCat: ExperienceCategory = {
        id: `cat-${Date.now()}`,
        name: trimmed,
        slug: slug || `cat-${Date.now()}`,
        categoryType: options?.categoryType?.trim() || 'Attractions & Theme Parks',
        itemLabel: options?.itemLabel || 'Attraction',
        defaultLocation: options?.defaultLocation || 'Dubai',
        defaultDuration: options?.defaultDuration || '2 Hours',
        agePolicy: normalizeGuestAgePolicy(options?.agePolicy),
        tagline: options?.tagline || `Curated ${trimmed} products and attractions`,
        description:
          options?.description ||
          `Dedicated collection of ${trimmed} experiences, tickets, and bespoke packages.`,
        thumbnail:
          options?.thumbnail || '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        featuredOnHome: options?.featuredOnHome ?? true,
        active: true,
        sortOrder: prev.length + 1
      };
      return [...prev, newExpCat];
    });
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Created',
      module: 'Product Catalog',
      details: `Created new category: "${trimmed}"${options?.categoryType ? ` (Type: ${options.categoryType})` : ''}`,
      severity: 'info'
    });
  };

  const updateCategory = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) return;
    const nextSlug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    setCategories((prev) => prev.map((c) => (c === oldName ? trimmed : c)));
    setExperienceCategories((prev) =>
      prev.map((c) =>
        c.name.toLowerCase() === oldName.toLowerCase() ? { ...c, name: trimmed, slug: nextSlug || c.slug } : c
      )
    );
    // Keep products category updated
    setProducts((prev) =>
      prev.map((p) => (p.category === oldName ? { ...p, category: trimmed } : p))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Updated',
      module: 'Product Catalog',
      details: `Renamed category from "${oldName}" to "${trimmed}"`,
      severity: 'info'
    });
  };

  const deleteCategory = (name: string) => {
    setCategories((prev) => prev.filter((c) => c !== name));
    setExperienceCategories((prev) =>
      prev.filter((c) => c.name.toLowerCase() !== name.toLowerCase())
    );
    setProducts((prev) =>
      prev.map((p) => (p.category === name ? { ...p, category: 'General' } : p))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Deleted',
      module: 'Product Catalog',
      details: `Deleted category "${name}" (associated products reallocated to General)`,
      severity: 'warning'
    });
  };

  // Experience Categories with Thumbnails & Homepage Display Control
  const addExperienceCategory = (catData: Omit<ExperienceCategory, 'id'>): ExperienceCategory => {
    const trimmedName = catData.name.trim();
    const existing = experienceCategories.find(
      (c) => c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (existing) {
      return existing;
    }
    if (catData.categoryType?.trim()) {
      addCategoryType(catData.categoryType.trim());
    }
    const slug =
      catData.slug ||
      trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newCat: ExperienceCategory = {
      ...catData,
      name: trimmedName,
      categoryType: catData.categoryType?.trim() || 'Attractions & Theme Parks',
      itemLabel: catData.itemLabel || 'Attraction',
      agePolicy: normalizeGuestAgePolicy(catData.agePolicy),
      id: `cat-${Date.now()}`,
      slug,
      sortOrder: catData.sortOrder || experienceCategories.length + 1
    };
    setExperienceCategories((prev) => [...prev, newCat]);
    setCategories((prev) =>
      prev.some((c) => c.toLowerCase() === newCat.name.toLowerCase()) ? prev : [...prev, newCat.name]
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Created',
      module: 'Experience Categories',
      details: `Created new experience category: "${newCat.name}" (Type: ${newCat.categoryType}, Featured on Home: ${newCat.featuredOnHome ? 'Yes' : 'No'})`,
      severity: 'info'
    });
    return newCat;
  };

  const updateExperienceCategory = (
    id: string,
    updates: Partial<ExperienceCategory>,
    applyAgePolicyToProducts?: boolean
  ) => {
    if (updates.categoryType?.trim()) {
      addCategoryType(updates.categoryType.trim());
    }
    const normalizedUpdates: Partial<ExperienceCategory> = updates.agePolicy
      ? { ...updates, agePolicy: normalizeGuestAgePolicy(updates.agePolicy) }
      : updates;

    setExperienceCategories((prev) => {
      const target = prev.find((c) => c.id === id);
      if (!target) return prev;
      const oldName = target.name;
      const nextName = normalizedUpdates.name || oldName;
      const updated = prev.map((c) => (c.id === id ? { ...c, ...normalizedUpdates } : c));

      if (normalizedUpdates.name && normalizedUpdates.name !== oldName) {
        setCategories((cats) => cats.map((cat) => (cat === oldName ? nextName : cat)));
      }

      if ((normalizedUpdates.name && normalizedUpdates.name !== oldName) || (applyAgePolicyToProducts && normalizedUpdates.agePolicy)) {
        setProducts((prods) =>
          prods.map((p) => {
            if (p.category.toLowerCase() !== oldName.toLowerCase()) return p;
            return {
              ...p,
              category: nextName,
              ...(applyAgePolicyToProducts && normalizedUpdates.agePolicy
                ? { agePolicy: { ...normalizedUpdates.agePolicy } }
                : {})
            };
          })
        );
      }
      return updated;
    });

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Updated',
      module: 'Experience Categories',
      details: `Updated category ID ${id}: ${Object.keys(updates).join(', ')}`,
      severity: 'info'
    });
  };

  const deleteExperienceCategory = (id: string) => {
    const target = experienceCategories.find((c) => c.id === id);
    if (!target) return;
    const catName = target.name;

    setExperienceCategories((prev) => prev.filter((c) => c.id !== id));
    setCategories((prev) => prev.filter((c) => c !== catName));
    setProducts((prev) =>
      prev.map((p) => (p.category === catName ? { ...p, category: 'General' } : p))
    );

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Category Deleted',
      module: 'Experience Categories',
      details: `Deleted category "${catName}" (products reallocated to General)`,
      severity: 'warning'
    });
  };

  const toggleCategoryFeaturedOnHome = (id: string) => {
    setExperienceCategories((prev) => {
      return prev.map((c) => {
        if (c.id === id) {
          const nextVal = !c.featuredOnHome;
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Homepage Visibility Changed',
            module: 'Experience Categories',
            details: `Category "${c.name}" featured on homepage set to: ${nextVal ? 'ENABLED' : 'DISABLED'}`,
            severity: 'info'
          });
          return { ...c, featuredOnHome: nextVal };
        }
        return c;
      });
    });
  };

  // Products
  const addProduct = (p: TravelProduct) => {
    setProducts((prev) => [p, ...prev]);
    if (auth.currentUser?.emailVerified && isFirebaseAdmin) {
      void syncCatalogAndManifestToFirestore([p], []);
    }
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Product Created',
      module: 'Product Catalog',
      details: `Created new excursion/tour: "${p.title}" under ${p.category}`,
      severity: 'info'
    });
  };

  const updateProduct = (p: TravelProduct) => {
    setProducts((prev) => prev.map((item) => (item.id === p.id ? p : item)));
    if (auth.currentUser?.emailVerified && isFirebaseAdmin) {
      void syncCatalogAndManifestToFirestore([p], []);
    }
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Product Updated',
      module: 'Product Catalog',
      details: `Modified pricing and itineraries for: "${p.title}"`,
      severity: 'info'
    });
  };

  const deleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((item) => item.id !== id));
    if (auth.currentUser?.emailVerified && isFirebaseAdmin && existingProductIdsRef.current.has(id)) {
      existingProductIdsRef.current.delete(id);
      void deleteProductFromFirestore(id).catch((err) => {
        setDbSyncError(err?.message || 'Failed to delete product from Firestore.');
      });
    }
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Product Deleted',
      module: 'Product Catalog',
      details: `Removed product ID: ${id} (${target?.title || 'Unknown'})`,
      severity: 'warning'
    });
  };

  // Product Availability & Intake Controls
  const toggleProductSoldOut = (id: string, isSoldOut?: boolean) => {
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextVal = isSoldOut !== undefined ? isSoldOut : !item.isSoldOut;
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Product Availability Status',
            module: 'Product Catalog',
            details: `Marked "${item.title}" as: ${nextVal ? 'SOLD OUT' : 'AVAILABLE'}`,
            severity: nextVal ? 'warning' : 'info'
          });
          return { ...item, isSoldOut: nextVal };
        }
        return item;
      })
    );
  };

  const toggleProductBookingIntake = (id: string, intake: { day?: boolean; week?: boolean; month?: boolean }) => {
    setProducts((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const updated = {
            ...item,
            ...(intake.day !== undefined ? { bookingActiveDay: intake.day } : {}),
            ...(intake.week !== undefined ? { bookingActiveWeek: intake.week } : {}),
            ...(intake.month !== undefined ? { bookingActiveMonth: intake.month } : {})
          };
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Booking Intake Toggled',
            module: 'Product Catalog',
            details: `Updated intake windows for "${item.title}": Day=${updated.bookingActiveDay ?? true}, Week=${updated.bookingActiveWeek ?? true}, Month=${updated.bookingActiveMonth ?? true}`,
            severity: 'info'
          });
          return updated;
        }
        return item;
      })
    );
  };

  const updateProductAvailability = (id: string, updates: Partial<TravelProduct>) => {
    setProducts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Availability Horizon Updated',
      module: 'Product Catalog',
      details: `Updated availability parameters for product ID ${id}: ${Object.keys(updates).join(', ')}`,
      severity: 'info'
    });
  };

  const bulkUpdateCategoryAvailability = (category: string, updates: Partial<TravelProduct>) => {
    setProducts((prev) =>
      prev.map((item) => {
        if (category === 'All' || item.category.toLowerCase() === category.toLowerCase()) {
          return { ...item, ...updates };
        }
        return item;
      })
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Bulk Availability Updated',
      module: 'Product Catalog',
      details: `Applied bulk availability settings to category "${category}": ${Object.keys(updates).join(', ')}`,
      severity: 'info'
    });
  };

  // Seasonal & Date-Driven Pricing Engine
  const addSeasonalPriceRule = (ruleData: Omit<SeasonalPriceRule, 'id' | 'createdAt'>): SeasonalPriceRule => {
    const newRule: SeasonalPriceRule = {
      ...ruleData,
      id: `rule-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setSeasonalPriceRules((prev) => [newRule, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Seasonal Price Rule Created',
      module: 'Pricing & Packages',
      details: `Created rule: "${newRule.name}" (${newRule.adjustmentType === 'percentage' ? `${newRule.adjustmentPercentage}%` : 'Fixed Override'})`,
      severity: 'info'
    });
    return newRule;
  };

  const updateSeasonalPriceRule = (id: string, updates: Partial<SeasonalPriceRule>) => {
    setSeasonalPriceRules((prev) =>
      prev.map((rule) => (rule.id === id ? { ...rule, ...updates } : rule))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Seasonal Price Rule Updated',
      module: 'Pricing & Packages',
      details: `Modified seasonal price rule ID ${id}`,
      severity: 'info'
    });
  };

  const deleteSeasonalPriceRule = (id: string) => {
    const target = seasonalPriceRules.find((r) => r.id === id);
    setSeasonalPriceRules((prev) => prev.filter((r) => r.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Seasonal Price Rule Deleted',
      module: 'Pricing & Packages',
      details: `Deleted rule: "${target?.name || id}"`,
      severity: 'warning'
    });
  };

  const toggleSeasonalPriceRule = (id: string) => {
    setSeasonalPriceRules((prev) =>
      prev.map((rule) => {
        if (rule.id === id) {
          const nextVal = !rule.active;
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Seasonal Price Rule Toggled',
            module: 'Pricing & Packages',
            details: `Rule "${rule.name}" is now: ${nextVal ? 'ACTIVE' : 'PAUSED'}`,
            severity: 'info'
          });
          return { ...rule, active: nextVal };
        }
        return rule;
      })
    );
  };

  // Holiday Packages & Combos
  const addHolidayPackage = (pkgData: Omit<HolidayPackageCombo, 'id' | 'createdAt'>): HolidayPackageCombo => {
    const slug = pkgData.slug || pkgData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newPkg: HolidayPackageCombo = {
      ...pkgData,
      id: `pkg-${Date.now()}`,
      slug,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setHolidayPackages((prev) => [newPkg, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Package Created',
      module: 'Holiday Packages & Combos',
      details: `Created combo holiday package: "${newPkg.title}" (${newPkg.includedProductIds.length} attractions bundled, Price: AED ${newPkg.comboPriceAED})`,
      severity: 'info'
    });
    return newPkg;
  };

  const updateHolidayPackage = (id: string, updates: Partial<HolidayPackageCombo>) => {
    setHolidayPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, ...updates } : pkg))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Package Updated',
      module: 'Holiday Packages & Combos',
      details: `Updated package ID ${id}: ${Object.keys(updates).join(', ')}`,
      severity: 'info'
    });
  };

  const deleteHolidayPackage = (id: string) => {
    const target = holidayPackages.find((p) => p.id === id);
    setHolidayPackages((prev) => prev.filter((p) => p.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Package Deleted',
      module: 'Holiday Packages & Combos',
      details: `Removed package: "${target?.title || id}"`,
      severity: 'warning'
    });
  };

  const toggleHolidayPackageStatus = (id: string, status?: 'available' | 'sold_out') => {
    setHolidayPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id === id) {
          const nextStatus = status || (pkg.status === 'available' ? 'sold_out' : 'available');
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Holiday Package Status Toggled',
            module: 'Holiday Packages & Combos',
            details: `Package "${pkg.title}" status changed to: ${nextStatus.toUpperCase()}`,
            severity: nextStatus === 'sold_out' ? 'warning' : 'info'
          });
          return { ...pkg, status: nextStatus };
        }
        return pkg;
      })
    );
  };

  const toggleHolidayPackageActive = (id: string) => {
    setHolidayPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, active: !pkg.active } : pkg))
    );
  };

  // Event Categories
  const addEventCategory = (catData: Omit<EventCategory, 'id'>): EventCategory => {
    const slug = catData.slug || catData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newCat: EventCategory = {
      ...catData,
      id: `evcat-${Date.now()}`,
      slug,
      sortOrder: catData.sortOrder || eventCategories.length + 1
    };
    setEventCategories((prev) => [...prev, newCat]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Category Created',
      module: 'Events & Celebrations',
      details: `Created new event category: "${newCat.name}"`,
      severity: 'info'
    });
    return newCat;
  };

  const updateEventCategory = (id: string, updates: Partial<EventCategory>) => {
    setEventCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Category Updated',
      module: 'Events & Celebrations',
      details: `Updated event category ID ${id}`,
      severity: 'info'
    });
  };

  const deleteEventCategory = (id: string) => {
    const target = eventCategories.find((c) => c.id === id);
    setEventCategories((prev) => prev.filter((c) => c.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Category Deleted',
      module: 'Events & Celebrations',
      details: `Deleted event category: "${target?.name || id}"`,
      severity: 'warning'
    });
  };

  const toggleEventCategoryFeaturedOnHome = (id: string) => {
    setEventCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, featuredOnHome: !c.featuredOnHome } : c))
    );
  };

  // Event Packages / Products
  const addEventPackage = (pkgData: Omit<EventPackage, 'id' | 'createdAt'>): EventPackage => {
    const newPkg: EventPackage = {
      ...pkgData,
      id: `event-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setEventPackages((prev) => [newPkg, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Package Created',
      module: 'Events & Celebrations',
      details: `Created event product/package: "${newPkg.title}" (${newPkg.hoursOperating} hrs, Price: AED ${newPkg.startingPriceAED})`,
      severity: 'info'
    });
    return newPkg;
  };

  const updateEventPackage = (id: string, updates: Partial<EventPackage>) => {
    setEventPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Package Updated',
      module: 'Events & Celebrations',
      details: `Updated event package ID ${id}`,
      severity: 'info'
    });
  };

  const deleteEventPackage = (id: string) => {
    const target = eventPackages.find((p) => p.id === id);
    setEventPackages((prev) => prev.filter((p) => p.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Event Package Deleted',
      module: 'Events & Celebrations',
      details: `Removed event package: "${target?.title || id}"`,
      severity: 'warning'
    });
  };

  const toggleEventPackageStatus = (id: string, status?: 'available' | 'sold_out') => {
    setEventPackages((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const nextStatus = status || (p.status === 'available' ? 'sold_out' : 'available');
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Event Package Status Toggled',
            module: 'Events & Celebrations',
            details: `Package "${p.title}" availability set to: ${nextStatus.toUpperCase()}`,
            severity: nextStatus === 'sold_out' ? 'warning' : 'info'
          });
          return { ...p, status: nextStatus };
        }
        return p;
      })
    );
  };

  const toggleEventPackageFeaturedOnHome = (id: string) => {
    setEventPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, featuredOnHome: !p.featuredOnHome } : p))
    );
  };

  const toggleEventPackageActive = (id: string) => {
    setEventPackages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p))
    );
  };

  // ----------------------------------------------------------------
  // ON-PAGE SEO & CMS HELPER FUNCTIONS
  // ----------------------------------------------------------------
  const calculateSeoScoreAndAudit = (settings: Partial<PageSeoSettings>): { score: number; findings: { type: 'good' | 'warning' | 'info'; message: string }[] } => {
    let score = 0;
    const findings: { type: 'good' | 'warning' | 'info'; message: string }[] = [];

    const title = (settings.metaTitle || '').trim();
    if (title.length >= 30 && title.length <= 60) {
      score += 20;
      findings.push({ type: 'good', message: `Title length is optimal (${title.length} characters: recommended 30-60).` });
    } else if (title.length > 0 && title.length < 30) {
      score += 10;
      findings.push({ type: 'warning', message: `Title is too short (${title.length} chars). Aim for 30-60 characters for high SERP click-through rate.` });
    } else if (title.length > 60) {
      score += 10;
      findings.push({ type: 'warning', message: `Title is too long (${title.length} chars). Search engines will truncate past ~60 characters.` });
    } else {
      findings.push({ type: 'warning', message: 'Meta title is missing. Required for indexing and rankings.' });
    }

    const desc = (settings.metaDescription || '').trim();
    if (desc.length >= 120 && desc.length <= 160) {
      score += 20;
      findings.push({ type: 'good', message: `Meta description length is ideal (${desc.length} characters: recommended 120-160).` });
    } else if (desc.length > 0 && desc.length < 120) {
      score += 12;
      findings.push({ type: 'info', message: `Meta description is concise (${desc.length} chars). Consider expanding to 120-160 for rich snippets.` });
    } else if (desc.length > 160) {
      score += 10;
      findings.push({ type: 'warning', message: `Meta description exceeds 160 characters (${desc.length} chars). Excess text will be truncated.` });
    } else {
      findings.push({ type: 'warning', message: 'Meta description is missing.' });
    }

    const keywords = settings.focusKeywords || [];
    if (keywords.length > 0) {
      score += 15;
      findings.push({ type: 'good', message: `${keywords.length} focus keywords specified.` });

      // Check if primary keyword is present in title or description
      const primary = keywords[0].toLowerCase();
      if (title.toLowerCase().includes(primary)) {
        score += 10;
        findings.push({ type: 'good', message: `Primary keyword "${keywords[0]}" found in Meta Title.` });
      } else {
        findings.push({ type: 'info', message: `Consider including primary keyword "${keywords[0]}" in the Meta Title.` });
      }

      if (desc.toLowerCase().includes(primary)) {
        score += 5;
        findings.push({ type: 'good', message: `Primary keyword "${keywords[0]}" found in Meta Description.` });
      }
    } else {
      findings.push({ type: 'warning', message: 'No focus keywords configured for search query tracking.' });
    }

    if (settings.canonicalUrl && settings.canonicalUrl.startsWith('http')) {
      score += 10;
      findings.push({ type: 'good', message: 'Self-referencing Canonical URL correctly configured.' });
    } else {
      findings.push({ type: 'warning', message: 'Canonical URL is missing or invalid.' });
    }

    if (settings.h1Tag && settings.h1Tag.trim().length > 5) {
      score += 10;
      findings.push({ type: 'good', message: `H1 heading tag configured: "${settings.h1Tag}".` });
    } else {
      findings.push({ type: 'warning', message: 'Primary H1 heading tag is missing.' });
    }

    if (settings.schemaJson && settings.schemaJson.trim().length > 10) {
      try {
        JSON.parse(settings.schemaJson);
        score += 10;
        findings.push({ type: 'good', message: `Valid Schema.org ${settings.schemaType || 'Structured'} JSON-LD present.` });
      } catch {
        findings.push({ type: 'warning', message: 'Schema.org JSON-LD contains invalid JSON syntax.' });
      }
    }

    return { score: Math.min(100, Math.max(0, score)), findings };
  };

  const updatePageSeo = (pageId: string, updates: Partial<PageSeoSettings>) => {
    setPageSeoSettings((prev) => {
      const current = prev[pageId] || INITIAL_PAGE_SEO_SETTINGS[pageId] || {
        pageId,
        pageTitle: updates.pageTitle || pageId,
        slug: updates.slug || `/${pageId}`,
        metaTitle: updates.metaTitle || '',
        metaDescription: updates.metaDescription || '',
        focusKeywords: [],
        canonicalUrl: `https://celesteholidays.ae/${pageId === 'home' ? '' : pageId}`,
        robotsDirectives: 'index, follow',
        ogTitle: '',
        ogDescription: '',
        ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c',
        ogType: 'website',
        twitterCard: 'summary_large_image',
        twitterTitle: '',
        twitterDescription: '',
        twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c',
        schemaType: 'WebPage',
        schemaJson: '{}',
        h1Tag: '',
        breadcrumbs: [{ label: 'Home', url: '/' }],
        sitemapPriority: 0.8,
        sitemapChangeFreq: 'weekly',
        seoScore: 70,
        auditFindings: [],
        updatedAt: new Date().toISOString().split('T')[0]
      };

      const merged = { ...current, ...updates, updatedAt: new Date().toISOString().split('T')[0] };
      const { score, findings } = calculateSeoScoreAndAudit(merged);
      merged.seoScore = score;
      merged.auditFindings = findings;

      return {
        ...prev,
        [pageId]: merged
      };
    });

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'On-Page SEO Updated',
      module: 'On-Page SEO & CMS',
      details: `Updated meta tags, keywords, and SERP settings for page: ${pageId}`,
      severity: 'info'
    });
  };

  const buildProductDefaultSeo = (product: TravelProduct): PageSeoSettings => {
    const lowestPrice = product.packages?.[0]?.pricing?.adult || 150;
    const domain = 'https://celesteholidays.ae';
    const canonical = `${domain}/product/${product.id}`;
    const title = `${product.title} | Luxury Yacht Charters Dubai`;
    const description = product.shortDescription
      ? product.shortDescription.slice(0, 155)
      : `Experience the ${product.title} from Dubai Marina. Luxury yacht charter with 5-star service, certified crew, and transparent pricing. Book direct from AED ${lowestPrice}.`;

    const schemaJson = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      "name": product.title,
      "image": product.heroImage,
      "description": description,
      "sku": product.id,
      "brand": {
        "@type": "Brand",
        "name": "Celeste Holidays LLC"
      },
      "offers": {
        "@type": "Offer",
        "url": canonical,
        "priceCurrency": "AED",
        "price": lowestPrice,
        "availability": product.isSoldOut ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
        "seller": {
          "@type": "Organization",
          "name": "Celeste Holidays Dubai"
        }
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": product.rating || "4.9",
        "reviewCount": product.reviewCount || "48"
      }
    }, null, 2);

    return {
      pageId: `product-${product.id}`,
      pageTitle: product.title,
      slug: `/product/${product.id}`,
      metaTitle: title,
      metaDescription: description,
      focusKeywords: [
        product.title.toLowerCase(),
        product.category.toLowerCase(),
        'dubai yacht tour',
        'dubai marina cruise'
      ],
      canonicalUrl: canonical,
      robotsDirectives: 'index, follow',
      ogTitle: title,
      ogDescription: description,
      ogImage: product.heroImage || 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200',
      ogType: 'product',
      twitterCard: 'summary_large_image',
      twitterTitle: title,
      twitterDescription: description,
      twitterImage: product.heroImage || 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200',
      schemaType: 'TouristAttraction',
      schemaJson: schemaJson,
      h1Tag: product.title,
      h2Tags: [
        'Experience Highlights & Inclusions',
        'Cruise Route & Boarding Point',
        'Transparent Package Tiers & Rates',
        'Verified Guest Reviews'
      ],
      breadcrumbs: [
        { label: 'Home', url: '/' },
        { label: 'Experiences', url: '/experiences' },
        { label: product.title, url: `/product/${product.id}` }
      ],
      sitemapPriority: 0.9,
      sitemapChangeFreq: 'weekly',
      seoScore: 92,
      auditFindings: [
        { type: 'good', message: 'Optimized dynamic product title and meta description generated.' },
        { type: 'good', message: 'High-resolution OpenGraph and Twitter card image linked.' },
        { type: 'good', message: 'Schema.org Product & TouristAttraction JSON-LD structured data valid.' }
      ],
      updatedAt: new Date().toISOString().split('T')[0]
    };
  };

  const getProductSeo = (productId: string): PageSeoSettings => {
    if (productSeoSettings[productId]) {
      return productSeoSettings[productId];
    }
    const prod = products.find((p) => p.id === productId || p.id.toLowerCase() === productId.toLowerCase());
    if (prod) {
      return buildProductDefaultSeo(prod);
    }
    return {
      pageId: `product-${productId}`,
      pageTitle: productId,
      slug: `/product/${productId}`,
      metaTitle: `${productId} | Celeste Holidays Dubai`,
      metaDescription: `Discover luxury yacht experiences in Dubai Marina with Celeste Holidays.`,
      focusKeywords: ['dubai yacht tour'],
      canonicalUrl: `https://celesteholidays.ae/product/${productId}`,
      robotsDirectives: 'index, follow',
      ogTitle: `${productId} | Celeste Holidays Dubai`,
      ogDescription: `Discover luxury yacht experiences in Dubai Marina.`,
      ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200',
      ogType: 'product',
      twitterCard: 'summary_large_image',
      twitterTitle: `${productId} | Celeste Holidays Dubai`,
      twitterDescription: `Discover luxury yacht experiences in Dubai Marina.`,
      twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200',
      schemaType: 'TouristAttraction',
      schemaJson: '{}',
      h1Tag: productId,
      breadcrumbs: [{ label: 'Home', url: '/' }],
      sitemapPriority: 0.8,
      sitemapChangeFreq: 'weekly',
      seoScore: 85,
      auditFindings: [],
      updatedAt: new Date().toISOString().split('T')[0]
    };
  };

  const updateProductSeo = (productId: string, updates: Partial<PageSeoSettings>) => {
    setProductSeoSettings((prev) => {
      const current = prev[productId] || getProductSeo(productId);
      const merged = {
        ...current,
        ...updates,
        isCustomized: true,
        updatedAt: new Date().toISOString().split('T')[0]
      };
      const { score, findings } = calculateSeoScoreAndAudit(merged);
      merged.seoScore = score;
      merged.auditFindings = findings;
      return {
        ...prev,
        [productId]: merged
      };
    });

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Product Dynamic Meta-Tags Updated',
      module: 'On-Page SEO & CMS',
      details: `Updated canonical, robots, og:image, and twitter:card meta-tags for product: ${productId}`,
      severity: 'info'
    });
  };

  const updateHeaderNavigation = (items: HeaderNavigationItem[]) => {
    setHeaderNavigation(items);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Header Navigation Updated',
      module: 'On-Page SEO & CMS',
      details: `Reordered and updated ${items.length} header navigation menu links`,
      severity: 'info'
    });
  };

  const updateAnnouncementBanner = (bannerUpdates: Partial<AnnouncementBannerConfig>) => {
    setAnnouncementBanner((prev) => ({ ...prev, ...bannerUpdates }));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Announcement Banner Updated',
      module: 'On-Page SEO & CMS',
      details: `Updated storefront announcement banner (Enabled: ${bannerUpdates.enabled ?? announcementBanner.enabled})`,
      severity: 'info'
    });
  };

  const updateHeroSlides = (slides: HeroSlideConfig[]) => {
    setHeroSlides(slides);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Hero Slider Updated',
      module: 'On-Page SEO & CMS',
      details: `Updated ${slides.length} storefront hero slides, imagery, and headline copy`,
      severity: 'info'
    });
  };

  const createCmsPage = (pageData: Omit<CmsPage, 'id' | 'createdAt' | 'updatedAt'>): CmsPage => {
    const pageId = `page-${Date.now()}`;
    const slug = pageData.slug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const today = new Date().toISOString().split('T')[0];

    const defaultSeo: PageSeoSettings = {
      pageId,
      pageTitle: pageData.title,
      slug: `/page/${slug}`,
      metaTitle: `${pageData.title} | Celeste Holidays Dubai`,
      metaDescription: `Discover ${pageData.title} with Celeste Holidays Dubai. Luxury cruises, 5-star hospitality, and best direct rate guarantees.`,
      focusKeywords: [pageData.title.toLowerCase(), 'Dubai luxury experiences', 'Celeste Holidays'],
      canonicalUrl: `https://celesteholidays.ae/page/${slug}`,
      robotsDirectives: 'index, follow',
      ogTitle: `${pageData.title} | Celeste Holidays Dubai`,
      ogDescription: `Discover ${pageData.title} with Celeste Holidays Dubai.`,
      ogImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
      ogType: 'website',
      twitterCard: 'summary_large_image',
      twitterTitle: `${pageData.title} | Celeste Holidays Dubai`,
      twitterDescription: `Discover ${pageData.title} with Celeste Holidays Dubai.`,
      twitterImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1200&auto=format&fit=crop&q=80',
      schemaType: 'WebPage',
      schemaJson: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": pageData.title,
        "url": `https://celesteholidays.ae/page/${slug}`
      }, null, 2),
      h1Tag: pageData.title,
      breadcrumbs: [
        { label: 'Home', url: '/' },
        { label: pageData.title, url: `/page/${slug}` }
      ],
      sitemapPriority: 0.8,
      sitemapChangeFreq: 'weekly',
      seoScore: 88,
      auditFindings: [
        { type: 'good', message: 'Initial on-page SEO generated automatically for custom webpage.' }
      ],
      updatedAt: today
    };

    const newPage: CmsPage = {
      ...pageData,
      id: pageId,
      slug,
      isCustom: true,
      seo: pageData.seo || defaultSeo,
      sections: pageData.sections || [
        {
          id: `sec-${Date.now()}-1`,
          type: 'hero',
          title: 'Hero Banner',
          active: true,
          sortOrder: 1,
          config: {
            headline: pageData.title,
            description: 'Explore signature Dubai luxury experiences with bespoke hospitality, gourmet catering, and seamless booking.',
            imageUrl: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=1600&auto=format&fit=crop&q=80',
            ctaPrimaryText: 'Inquire Now',
            ctaPrimaryRoute: 'contact'
          }
        }
      ],
      createdAt: today,
      updatedAt: today
    };

    setCmsPages((prev) => [...prev, newPage]);

    // Also register in pageSeoSettings
    setPageSeoSettings((prev) => ({
      ...prev,
      [pageId]: newPage.seo
    }));

    // If showInNav is true, also add to headerNavigation
    if (newPage.showInNav) {
      setHeaderNavigation((prev) => [
        ...prev,
        {
          id: `nav-${newPage.id}`,
          label: newPage.navLabel || newPage.title,
          route: `page/${newPage.slug}`,
          visible: true,
          sortOrder: prev.length + 1
        }
      ]);
    }

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Webpage Created',
      module: 'On-Page SEO & CMS',
      details: `Created new webpage: "${newPage.title}" (slug: /page/${newPage.slug})`,
      severity: 'info'
    });

    return newPage;
  };

  const updateCmsPage = (id: string, updates: Partial<CmsPage>) => {
    setCmsPages((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const updated = { ...p, ...updates, updatedAt: new Date().toISOString().split('T')[0] };
          if (updates.seo) {
            setPageSeoSettings((seoPrev) => ({
              ...seoPrev,
              [id]: updates.seo!
            }));
          }
          return updated;
        }
        return p;
      })
    );

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Webpage Updated',
      module: 'On-Page SEO & CMS',
      details: `Updated webpage ID: ${id}`,
      severity: 'info'
    });
  };

  const deleteCmsPage = (id: string) => {
    const target = cmsPages.find((p) => p.id === id);
    setCmsPages((prev) => prev.filter((p) => p.id !== id));
    setPageSeoSettings((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    setHeaderNavigation((prev) => prev.filter((item) => item.id !== `nav-${id}`));

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Webpage Deleted',
      module: 'On-Page SEO & CMS',
      details: `Deleted custom webpage: "${target?.title || id}"`,
      severity: 'warning'
    });
  };

  const updateCmsContact = (contactUpdates: Partial<CmsWebsiteContact>) => {
    setCmsContact((prev) => ({ ...prev, ...contactUpdates }));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Contact Details Updated',
      module: 'On-Page SEO & CMS',
      details: 'Updated global office contact, phone hotlines, and Dubai Harbour berth locations',
      severity: 'info'
    });
  };

  const addSectionToPage = (pageId: string, sectionData: Omit<CmsPageSection, 'id'>): CmsPageSection => {
    const newSection: CmsPageSection = {
      ...sectionData,
      id: `sec-${Date.now()}`
    };

    setCmsPages((prev) =>
      prev.map((page) => {
        if (page.id === pageId) {
          return {
            ...page,
            sections: [...page.sections, newSection],
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return page;
      })
    );

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Page Section Added',
      module: 'On-Page SEO & CMS',
      details: `Added new section "${newSection.title}" (${newSection.type}) to page ${pageId}`,
      severity: 'info'
    });

    return newSection;
  };

  const updatePageSection = (pageId: string, sectionId: string, updates: Partial<CmsPageSection>) => {
    setCmsPages((prev) =>
      prev.map((page) => {
        if (page.id === pageId) {
          return {
            ...page,
            sections: page.sections.map((sec) => (sec.id === sectionId ? { ...sec, ...updates } : sec)),
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return page;
      })
    );
  };

  const deletePageSection = (pageId: string, sectionId: string) => {
    setCmsPages((prev) =>
      prev.map((page) => {
        if (page.id === pageId) {
          return {
            ...page,
            sections: page.sections.filter((sec) => sec.id !== sectionId),
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return page;
      })
    );
  };

  const reorderPageSections = (pageId: string, sectionIds: string[]) => {
    setCmsPages((prev) =>
      prev.map((page) => {
        if (page.id === pageId) {
          const map = new Map(page.sections.map((s) => [s.id, s]));
          const reordered: CmsPageSection[] = [];
          sectionIds.forEach((sid, idx) => {
            const sec = map.get(sid);
            if (sec) {
              reordered.push({ ...sec, sortOrder: idx + 1 });
            }
          });
          return {
            ...page,
            sections: reordered,
            updatedAt: new Date().toISOString().split('T')[0]
          };
        }
        return page;
      })
    );
  };

  const generateSitemapXml = (): string => {
    const domain = 'https://celesteholidays.ae';
    const pages = Object.values(pageSeoSettings);

    const urlsXml = pages
      .map((p) => {
        const fullUrl = p.slug === '/' ? domain : `${domain}${p.slug}`;
        return `  <url>
    <loc>${fullUrl}</loc>
    <lastmod>${p.updatedAt || '2026-11-10'}</lastmod>
    <changefreq>${p.sitemapChangeFreq || 'weekly'}</changefreq>
    <priority>${(p.sitemapPriority || 0.8).toFixed(1)}</priority>
  </url>`;
      })
      .join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`;
  };

  const generateRobotsTxt = (): string => {
    return `# Robots.txt for Celeste Holidays Destination Management LLC
User-agent: *
Allow: /
Allow: /experiences
Allow: /events
Allow: /about
Allow: /why-us
Allow: /contact
Allow: /faqs
Allow: /page/
Disallow: /admin
Disallow: /api/
Disallow: /user/portal
Disallow: /login/

Sitemap: https://celesteholidays.ae/sitemap.xml
`;
  };

  // Effective Pricing & Availability Engine
  const calculateEffectivePrice = (
    product: TravelProduct,
    packageTier: PackageTier | undefined,
    travelDate?: string
  ): EffectivePriceCalculation => {
    const originalAdult = packageTier?.pricing.adult || 0;
    const originalKid = packageTier?.pricing.kid || 0;
    const originalInfant = packageTier?.pricing.infant || 0;

    let isAvailable = true;
    let unavailabilityReason: string | undefined;

    // Check Sold Out
    if (product.isSoldOut) {
      isAvailable = false;
      unavailabilityReason = 'This attraction is currently marked as SOLD OUT by management.';
    }

    const targetDate = travelDate || new Date().toISOString().split('T')[0];
    const todayStr = new Date().toISOString().split('T')[0];

    // Check intake rules
    if (isAvailable) {
      // Day intake
      if (targetDate === todayStr && product.bookingActiveDay === false) {
        isAvailable = false;
        unavailabilityReason = 'Same-day instant bookings are currently closed for this attraction.';
      }

      // Week intake
      const dateDiffDays = Math.ceil((new Date(targetDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24));
      if (dateDiffDays >= 0 && dateDiffDays <= 7 && product.bookingActiveWeek === false) {
        isAvailable = false;
        unavailabilityReason = 'Bookings for this current week are temporarily closed.';
      }

      // Month intake
      if (dateDiffDays >= 0 && dateDiffDays <= 30 && product.bookingActiveMonth === false) {
        isAvailable = false;
        unavailabilityReason = 'Bookings for this month are temporarily paused.';
      }

      // Date Range Horizon
      if (product.availabilityStartDate && targetDate < product.availabilityStartDate) {
        isAvailable = false;
        unavailabilityReason = `Bookings open starting from ${product.availabilityStartDate}.`;
      }
      if (product.availabilityEndDate && targetDate > product.availabilityEndDate) {
        isAvailable = false;
        unavailabilityReason = `Booking horizon ended on ${product.availabilityEndDate}. Management can expand horizon.`;
      }

      // Blackout dates
      if (product.blackoutDates && product.blackoutDates.includes(targetDate)) {
        isAvailable = false;
        unavailabilityReason = 'Selected date is marked as an operational blackout date.';
      }
    }

    // Match Seasonal Price Rules
    let matchedRule: SeasonalPriceRule | undefined;

    if (seasonalPriceRules && seasonalPriceRules.length > 0) {
      const activeRules = seasonalPriceRules.filter((r) => r.active);
      const d = new Date(targetDate);
      const month = d.getMonth() + 1; // 1 to 12
      const year = d.getFullYear();

      for (const rule of activeRules) {
        // Target match check
        const targetMatches =
          rule.targetType === 'all' ||
          (rule.targetType === 'product' && rule.targetProductId === product.id) ||
          (rule.targetType === 'category' &&
            rule.targetCategory &&
            (product.category.toLowerCase() === rule.targetCategory.toLowerCase() ||
             product.category.toLowerCase().includes(rule.targetCategory.toLowerCase())));

        if (!targetMatches) continue;

        // Timing match check
        let timingMatches = false;
        if (rule.ruleType === 'specific_dates') {
          timingMatches = !!(rule.specificDates && rule.specificDates.includes(targetDate));
        } else if (rule.ruleType === 'date_range') {
          timingMatches = !!(
            rule.startDate &&
            rule.endDate &&
            targetDate >= rule.startDate &&
            targetDate <= rule.endDate
          );
        } else if (rule.ruleType === 'seasonal_months') {
          const yearOk = !rule.years || rule.years.length === 0 || rule.years.includes(year);
          const monthOk = !rule.months || rule.months.length === 0 || rule.months.includes(month);
          timingMatches = yearOk && monthOk;
        }

        if (timingMatches) {
          // If product-specific, it has highest priority
          if (rule.targetType === 'product') {
            matchedRule = rule;
            break;
          }
          // If specific_dates or date_range, priority over broad seasonal
          if (rule.ruleType === 'specific_dates' || rule.ruleType === 'date_range') {
            matchedRule = rule;
            break;
          }
          if (!matchedRule) {
            matchedRule = rule;
          }
        }
      }
    }

    if (matchedRule) {
      if (matchedRule.adjustmentType === 'percentage') {
        const pct = matchedRule.adjustmentPercentage || 0;
        const adult = Math.max(0, Math.round(originalAdult * (1 + pct / 100)));
        const kid = Math.max(0, Math.round(originalKid * (1 + pct / 100)));
        const infant = originalInfant > 0 ? Math.max(0, Math.round(originalInfant * (1 + pct / 100))) : 0;
        return {
          adult,
          kid,
          infant,
          originalAdult,
          originalKid,
          originalInfant,
          isModified: pct !== 0,
          appliedRule: matchedRule,
          isAvailable,
          unavailabilityReason
        };
      } else if (matchedRule.adjustmentType === 'fixed_override') {
        const adult = matchedRule.fixedAdultPrice !== undefined ? matchedRule.fixedAdultPrice : originalAdult;
        const kid = matchedRule.fixedKidPrice !== undefined ? matchedRule.fixedKidPrice : originalKid;
        const infant = matchedRule.fixedInfantPrice !== undefined ? matchedRule.fixedInfantPrice : originalInfant;
        return {
          adult,
          kid,
          infant,
          originalAdult,
          originalKid,
          originalInfant,
          isModified: adult !== originalAdult || kid !== originalKid,
          appliedRule: matchedRule,
          isAvailable,
          unavailabilityReason
        };
      }
    }

    return {
      adult: originalAdult,
      kid: originalKid,
      infant: originalInfant,
      originalAdult,
      originalKid,
      originalInfant,
      isModified: false,
      isAvailable,
      unavailabilityReason
    };
  };

  // Holiday Homes & Rooms Operations
  const addHolidayHome = (room: HolidayHomeRoom) => {
    setHolidayHomes((prev) => [room, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Home Added',
      module: 'Holiday Homes & Rooms',
      details: `Added holiday home suite: "${room.name}" in ${room.location}`,
      severity: 'info'
    });
  };

  const updateHolidayHome = (room: HolidayHomeRoom) => {
    setHolidayHomes((prev) => prev.map((item) => (item.id === room.id ? room : item)));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Home Updated',
      module: 'Holiday Homes & Rooms',
      details: `Updated rates/status for "${room.name}"`,
      severity: 'info'
    });
  };

  const deleteHolidayHome = (id: string) => {
    const target = holidayHomes.find((h) => h.id === id);
    setHolidayHomes((prev) => prev.filter((h) => h.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Home Removed',
      module: 'Holiday Homes & Rooms',
      details: `Removed residence: "${target?.name || id}"`,
      severity: 'warning'
    });
  };

  const createHolidayHomeBooking = (bookingData: Omit<HolidayHomeBooking, 'id' | 'bookedAt'>): HolidayHomeBooking => {
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    const newBooking: HolidayHomeBooking = {
      ...bookingData,
      id: `HH-CEL-${randomDigits}`,
      bookedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };

    setHolidayHomeBookings((prev) => [newBooking, ...prev]);

    // Update property availability if currently checked in
    if (newBooking.bookingStatus === 'Checked In') {
      setHolidayHomes((prev) =>
        prev.map((h) => (h.id === newBooking.propertyId ? { ...h, availabilityStatus: 'Booked' } : h))
      );
    }

    addAuditLog({
      userEmail: currentUser?.email || 'guest@celesteholidays.com',
      userName: currentUser?.name || bookingData.guestDetails.name,
      role: currentUser?.role || 'staff',
      action: 'Holiday Home Reservation Created',
      module: 'Holiday Homes & Rooms',
      details: `Created stay booking ${newBooking.id} for "${bookingData.propertyName}" (${bookingData.nights} nights, ${bookingData.guestDetails.name})`,
      severity: 'info'
    });

    return newBooking;
  };

  const updateHolidayHomeBookingStatus = (id: string, status: HolidayHomeBooking['bookingStatus'], inspectionNotes?: string) => {
    setHolidayHomeBookings((prev) =>
      prev.map((b) => {
        if (b.id === id) {
          const updated: HolidayHomeBooking = {
            ...b,
            bookingStatus: status,
            inspectionNotes: inspectionNotes !== undefined ? inspectionNotes : b.inspectionNotes
          };
          if (status === 'Checked In' && !b.checkedInAt) {
            updated.checkedInAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
          }
          if (status === 'Checked Out' && !b.checkedOutAt) {
            updated.checkedOutAt = new Date().toISOString().replace('T', ' ').substring(0, 16);
          }
          return updated;
        }
        return b;
      })
    );

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Home Stay Status Updated',
      module: 'Holiday Homes & Rooms',
      details: `Updated booking ${id} status to ${status}`,
      severity: 'info'
    });
  };

  const updateHolidayHomeDepositStatus = (id: string, depositStatus: HolidayHomeBooking['depositStatus']) => {
    setHolidayHomeBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, depositStatus } : b))
    );
  };

  const deleteHolidayHomeBooking = (id: string) => {
    setHolidayHomeBookings((prev) => prev.filter((b) => b.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Holiday Home Booking Cancelled/Deleted',
      module: 'Holiday Homes & Rooms',
      details: `Deleted booking ${id}`,
      severity: 'warning'
    });
  };

  // Inventory
  const adjustStock = (id: string, changeOrTotal: number, isAbsolute: boolean = false) => {
    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = isAbsolute ? changeOrTotal : Math.max(0, item.currentStock + changeOrTotal);
          let status: InventoryItem['status'] = 'Optimal';
          if (newQty <= 0) {
            status = 'Critical';
          } else if (newQty <= item.minThreshold) {
            status = 'Low Stock';
          }
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'Inventory Stock Adjusted',
            module: 'Inventory',
            details: `Adjusted "${item.name}" stock to ${newQty} ${item.unit} (${item.assignedVesselOrBase})`,
            severity: status === 'Critical' ? 'critical' : status === 'Low Stock' ? 'warning' : 'info'
          });
          return {
            ...item,
            currentStock: newQty,
            status,
            lastRestocked: new Date().toISOString().split('T')[0]
          };
        }
        return item;
      })
    );
  };

  const addInventoryItem = (item: InventoryItem) => {
    setInventory((prev) => [item, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Inventory Item Added',
      module: 'Inventory',
      details: `Added new SKU "${item.name}" for ${item.assignedVesselOrBase}`,
      severity: 'info'
    });
  };

  // B2B Partner Verification & KYC
  const registerB2BPartner = (
    partner: Omit<B2BPartner, 'id' | 'status' | 'registeredAt' | 'usedCredit' | 'walletBalance'>
  ): B2BPartner => {
    const id = `b2b-${Date.now().toString().slice(-6)}`;
    const newPartner: B2BPartner = {
      ...partner,
      id,
      status: 'pending',
      usedCredit: 0,
      walletBalance: 0,
      registeredAt: new Date().toISOString().split('T')[0]
    };

    setB2bPartners((prev) => [newPartner, ...prev]);

    // Also create matching user in the system
    const newB2BUser: User = {
      id: `user-${id}`,
      name: partner.contactPerson,
      email: partner.email,
      role: 'b2b_partner',
      allowedModules: ['dashboard'],
      b2bPartnerId: id,
      active: true
    };
    setUsers((prev) => [...prev, newB2BUser]);

    addAuditLog({
      userEmail: partner.email,
      userName: partner.contactPerson,
      role: 'b2b_partner',
      action: 'B2B Registration Submitted',
      module: 'B2B Partner KYC',
      details: `New wholesale agency registered: "${partner.companyName}" with Trade License ${partner.tradeLicenseNo} and signed distribution agreement`,
      severity: 'info'
    });

    return newPartner;
  };

  const updatePartnerStatus = (
    id: string,
    status: 'approved' | 'rejected',
    creditLimit?: number,
    commissionTier?: B2BPartner['commissionTier']
  ) => {
    const target = b2bPartners.find((p) => p.id === id);
    setB2bPartners((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            status,
            creditLimit: creditLimit !== undefined ? creditLimit : p.creditLimit,
            commissionTier: commissionTier || p.commissionTier
          };
        }
        return p;
      })
    );

    if (status === 'approved') {
      setUsers((prev) =>
        prev.map((u) => {
          if (u.b2bPartnerId === id) {
            return {
              ...u,
              allowedModules: ['dashboard', 'categories_products', 'packages_pricing', 'reservations']
            };
          }
          return u;
        })
      );
    }

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: `B2B Partner ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      module: 'B2B Partner KYC',
      details: `Partner ${target?.companyName || id} set to ${status}. Credit limit AED ${creditLimit || target?.creditLimit || 0}`,
      severity: status === 'approved' ? 'info' : 'warning'
    });
  };

  const verifyPartnerDocument = (partnerId: string, docKey: keyof B2BPartner['documents']) => {
    setB2bPartners((prev) =>
      prev.map((p) => {
        if (p.id === partnerId) {
          return {
            ...p,
            documents: {
              ...p.documents,
              [docKey]: {
                ...p.documents[docKey],
                verified: true
              }
            }
          };
        }
        return p;
      })
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'KYC Document Verified',
      module: 'Compliance',
      details: `Document "${docKey}" verified for partner ID ${partnerId}`,
      severity: 'info'
    });
  };

  // Custom B2B Partner Pricing Overrides
  const setPartnerCustomPrice = (price: Omit<CustomPartnerPriceOverride, 'id'>) => {
    const newOverride: CustomPartnerPriceOverride = {
      ...price,
      id: `cp-${Date.now()}`
    };
    setCustomPrices((prev) => [
      newOverride,
      ...prev.filter(
        (p) => !(p.partnerId === price.partnerId && p.productId === price.productId && p.packageId === price.packageId)
      )
    ]);
    const partner = b2bPartners.find((p) => p.id === price.partnerId);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Custom B2B Price Assigned',
      module: 'Wholesale Pricing',
      details: `Assigned custom rate AED ${price.customAdultRateAED} (Adult) for ${partner?.companyName || price.partnerId} on product ${price.productId}`,
      severity: 'info'
    });
  };

  const removePartnerCustomPrice = (id: string) => {
    setCustomPrices((prev) => prev.filter((p) => p.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Custom B2B Price Removed',
      module: 'Wholesale Pricing',
      details: `Removed price override ID ${id}, reverted to tier discount`,
      severity: 'info'
    });
  };

  // Reservations & Manifest
  const createReservation = (data: Omit<Reservation, 'id' | 'createdAt' | 'barcode'>): Reservation => {
    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const newId = `CEL-${randomDigits}`;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];

    const newRes: Reservation = {
      ...data,
      id: newId,
      createdAt: `${dateStr} ${timeStr}`,
      barcode: `CEL-BARCODE-${randomDigits}`
    };

    setReservations((prev) => [newRes, ...prev]);
    if (auth.currentUser?.emailVerified) {
      void syncCatalogAndManifestToFirestore([], [newRes]);
    }

    // If booked via B2B Credit Line, update partner used credit
    if (data.paymentStatus === 'B2B Credit Line' && data.b2bAgentId) {
      setB2bPartners((prev) =>
        prev.map((p) => {
          if (p.id === data.b2bAgentId) {
            return {
              ...p,
              usedCredit: p.usedCredit + data.financials.netAmountAED
            };
          }
          return p;
        })
      );
    }

    addAuditLog({
      userEmail: currentUser?.email || data.customer.email,
      userName: currentUser?.name || data.customer.name,
      role: currentUser?.role || 'b2c_customer',
      action: 'Reservation Created',
      module: 'Reservations',
      details: `Booking ${newId} created for "${data.productTitle}" (${data.packageName}) - AED ${data.financials.grossAmountAED} (Channel: ${data.channel})`,
      severity: 'info'
    });

    return newRes;
  };

  const toggleManifestCheckIn = (id: string) => {
    if (isReadOnlyManifestUser(currentUser)) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let updatedItem: Reservation | null = null;

    setReservations((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const nextStatus = r.manifestStatus === 'Checked In' ? 'Confirmed' : 'Checked In';
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: nextStatus === 'Checked In' ? 'Manifest Check-In' : 'Manifest Reverted',
            module: 'Dock Operations',
            details: `Guest ${r.customer.name} marked as ${nextStatus} for ${r.productTitle} at ${timeStr}`,
            severity: 'info'
          });
          updatedItem = {
            ...r,
            manifestStatus: nextStatus,
            checkedInAt: nextStatus === 'Checked In' ? timeStr : undefined,
            statusReportedAt: timeStr
          };
          return updatedItem;
        }
        return r;
      })
    );
    if (updatedItem && auth.currentUser?.emailVerified && isFirebaseAdmin) {
      void syncCatalogAndManifestToFirestore([], [updatedItem]);
    }
  };

  const setManifestStatus = (id: string, nextStatus: Reservation['manifestStatus']) => {
    if (isReadOnlyManifestUser(currentUser)) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const target = reservations.find((r) => r.id === id);
    let updatedItem: Reservation | null = null;

    setReservations((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        updatedItem = {
          ...r,
          manifestStatus: nextStatus,
          checkedInAt: nextStatus === 'Checked In' ? timeStr : undefined,
          statusReportedAt: timeStr,
          paymentStatus:
            nextStatus === 'Cancelled'
              ? 'Refunded'
              : r.paymentStatus === 'Refunded'
              ? 'Paid Online'
              : r.paymentStatus
        };
        return updatedItem;
      })
    );

    if (updatedItem && auth.currentUser?.emailVerified && isFirebaseAdmin) {
      void syncCatalogAndManifestToFirestore([], [updatedItem]);
    }

    if (target) {
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: `Manifest Status: ${nextStatus}`,
        module: 'Dock Operations',
        details: `Booking ${id} (${target.customer.name} · ${target.productTitle}) marked as ${nextStatus} at ${timeStr}.`,
        severity: nextStatus === 'Cancelled' || nextStatus === 'No Show' ? 'warning' : 'info'
      });
    }
  };

  const updateReservation = (id: string, updates: Partial<Reservation>): boolean => {
    if (isReadOnlyManifestUser(currentUser)) {
      addAuditLog({
        userEmail: currentUser?.email || 'tables@celesteholidays.com',
        userName: currentUser?.name || 'Table Allocation Staff',
        role: currentUser?.role || 'staff',
        action: 'Blocked Read-Only Manifest Edit',
        module: 'Reservations',
        details: `Blocked reservation amendment attempt on ${id} by Table Allocation Staff (view-only role).`,
        severity: 'warning'
      });
      return false;
    }
    const existing = reservations.find((r) => r.id === id);
    if (!existing) return false;

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    // Business Rule: Past or backdated bookings cannot be amended
    if ((existing.date || '').slice(0, 10) < todayIso) {
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Staff',
        role: currentUser?.role || 'staff',
        action: 'Blocked Past Booking Amendment',
        module: 'Reservations',
        details: `Blocked amendment attempt on past reservation ${id} (${existing.date}).`,
        severity: 'warning'
      });
      return false;
    }

    if (updates.date && updates.date.slice(0, 10) < todayIso) {
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Staff',
        role: currentUser?.role || 'staff',
        action: 'Blocked Backdated Amendment',
        module: 'Reservations',
        details: `Blocked backdating reservation ${id} to past date ${updates.date}.`,
        severity: 'warning'
      });
      return false;
    }

    // Adjust B2B credit line delta if netAmountAED changed on a B2B Credit Line booking
    const nextNet = updates.financials?.netAmountAED ?? existing.financials.netAmountAED;
    const netDelta = nextNet - existing.financials.netAmountAED;
    if (
      netDelta !== 0 &&
      existing.b2bAgentId &&
      (updates.paymentStatus ?? existing.paymentStatus) === 'B2B Credit Line'
    ) {
      setB2bPartners((prev) =>
        prev.map((p) =>
          p.id === existing.b2bAgentId
            ? { ...p, usedCredit: Math.max(0, p.usedCredit + netDelta) }
            : p
        )
      );
    }

    const mergedReservation = { ...existing, ...updates };
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? mergedReservation : r))
    );
    if (auth.currentUser?.emailVerified && isFirebaseAdmin) {
      void syncCatalogAndManifestToFirestore([], [mergedReservation]);
    }

    const amendedSummary = [
      updates.date && updates.date !== existing.date ? `Date: ${existing.date} -> ${updates.date}` : null,
      updates.timeSlot && updates.timeSlot !== existing.timeSlot
        ? `Slot: ${updates.timeSlot}`
        : null,
      updates.packageName && updates.packageName !== existing.packageName
        ? `Package: ${updates.packageName}`
        : null,
      typeof updates.totalGuests === 'number' && updates.totalGuests !== existing.totalGuests
        ? `Pax: ${existing.totalGuests} -> ${updates.totalGuests}`
        : null,
      updates.financials && updates.financials.netAmountAED !== existing.financials.netAmountAED
        ? `Net AED: ${existing.financials.netAmountAED} -> ${updates.financials.netAmountAED}`
        : null
    ]
      .filter(Boolean)
      .join(' · ');

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Reservation Amended',
      module: 'Reservations',
      details: `Reservation ${id} (${existing.customer.name}) amended.${amendedSummary ? ` ${amendedSummary}` : ''}`,
      severity: 'info'
    });

    return true;
  };

  const addProductReview = (
    productId: string,
    review: { author: string; rating: number; title: string; comment: string; travelDate: string; userRole?: string }
  ) => {
    const newRev = {
      id: `rev-${Date.now()}`,
      author: review.author,
      rating: review.rating,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      title: review.title,
      comment: review.comment,
      verifiedBooking: true,
      travelDate: review.travelDate,
      userRole: review.userRole || 'Verified Traveler'
    };

    setProducts((prev) =>
      prev.map((prod) => {
        if (prod.id === productId) {
          const currentReviews = prod.reviews || [];
          const updatedReviews = [newRev, ...currentReviews];
          const newAvgRating =
            Math.round(
              (updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length) * 10
            ) / 10;
          return {
            ...prod,
            reviews: updatedReviews,
            rating: newAvgRating,
            reviewCount: updatedReviews.length
          };
        }
        return prod;
      })
    );

    addAuditLog({
      userEmail: currentUser?.email || 'customer@celesteholidays.com',
      userName: currentUser?.name || review.author,
      role: currentUser?.role || 'b2c_customer',
      action: 'Product Review Submitted',
      module: 'Customer Reviews',
      details: `Submitted ${review.rating}-star review for product ID: ${productId} ("${review.title}")`,
      severity: 'info'
    });
  };

  const cancelReservation = (id: string) => {
    if (isReadOnlyManifestUser(currentUser)) return;
    const target = reservations.find((r) => r.id === id);
    let updatedCancelled: Reservation | null = null;
    setReservations((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        updatedCancelled = { ...r, manifestStatus: 'Cancelled', paymentStatus: 'Refunded' };
        return updatedCancelled;
      })
    );
    if (updatedCancelled && auth.currentUser?.emailVerified) {
      void syncCatalogAndManifestToFirestore([], [updatedCancelled]);
    }
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Reservation Cancelled',
      module: 'Reservations',
      details: `Reservation ${id} (${target?.customer.name}) cancelled and marked for refund`,
      severity: 'warning'
    });
  };

  const applySafeChannelsFromServer = (serverChannels: any[]) => {
    if (!Array.isArray(serverChannels) || serverChannels.length === 0) return;
    setOtaIntegrations((prev) => {
      const next = [...prev];
      for (const sc of serverChannels) {
        if (!sc || typeof sc.channelId !== 'string') continue;
        const idx = next.findIndex((item) => item.id === sc.channelId);
        const mappedFields: Partial<OTAIntegration> = {
          endpoint: sc.baseUrl || next[idx]?.endpoint || '',
          productsPath: sc.productsPath || next[idx]?.productsPath,
          bookingsPath: sc.bookingsPath || next[idx]?.bookingsPath,
          apiKey: sc.apiKeyPreview || '',
          secretKey: '',
          webhookSecret: '',
          supplierId: sc.supplierId || next[idx]?.supplierId || 'CEL-DXB-9842',
          environment: sc.environment || next[idx]?.environment || 'Production',
          commissionRate: sc.commissionRate || next[idx]?.commissionRate || '20%',
          syncFrequency: sc.syncFrequency || next[idx]?.syncFrequency || 'Real-time Webhook',
          autoSyncEnabled: sc.autoSyncEnabled !== undefined ? Boolean(sc.autoSyncEnabled) : true,
          status: sc.status || next[idx]?.status || 'Operational',
          lastSyncAt: sc.lastSyncAt || next[idx]?.lastSyncAt,
          lastPullStatus: sc.lastPullStatus,
          lastPullCount: sc.lastPullCount ?? 0,
          lastProductsCount: sc.lastProductsCount ?? 0,
          lastBookingsCount: sc.lastBookingsCount ?? 0,
          credentialsConfigured: Boolean(sc.configured),
          credentialSource: sc.source || 'none',
          needsCredentials: Boolean(sc.needsCredentials),
          lastError: sc.lastError,
          latencyMs: typeof sc.latencyMs === 'number' ? sc.latencyMs : next[idx]?.latencyMs || 0,
          webhookPath: sc.webhookPath || next[idx]?.webhookPath,
          octoConfigured: sc.octoConfigured !== undefined ? Boolean(sc.octoConfigured) : next[idx]?.octoConfigured,
          octoSource: sc.octoSource || next[idx]?.octoSource,
          octoTokenPreview: sc.octoTokenPreview !== undefined ? sc.octoTokenPreview : next[idx]?.octoTokenPreview
        };
        if (idx >= 0) {
          next[idx] = { ...next[idx], ...mappedFields };
        } else {
          next.push({
            id: sc.channelId,
            name: sc.name || sc.channelId,
            partnerName: sc.partnerName || `${sc.name || sc.channelId} Supplier Connect`,
            description: `Automated reservation and product synchronization for ${sc.name || sc.channelId}.`,
            endpoint: sc.baseUrl || '',
            apiKey: sc.apiKeyPreview || '',
            secretKey: '',
            webhookSecret: '',
            commissionRate: sc.commissionRate || '20%',
            status: sc.status || 'Operational',
            syncFrequency: sc.syncFrequency || 'Real-time Webhook',
            latencyMs: sc.latencyMs || 0,
            isCustom: true,
            createdAt: new Date().toISOString().split('T')[0],
            ...mappedFields
          });
        }
      }
      return next;
    });
  };

  const refreshOtaCredentialStatus = async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride !== undefined ? tokenOverride : serverAdminToken;
    if (!activeToken) return;
    try {
      const res = await fetch('/api/ota/credentials/status', {
        headers: { Authorization: `Bearer ${activeToken}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        if (Array.isArray(data.channels)) applySafeChannelsFromServer(data.channels);
        if (Array.isArray(data.logs)) setOtaHandshakeLogs(data.logs);
        if (data.lastAutoPullAt) setLastOtaAutoSyncAt(data.lastAutoPullAt);
      }
    } catch {
      // Ignore transient status fetch failure
    }
  };

  const saveOtaPortalCredentials = async (
    channelId: string,
    payload: {
      name?: string;
      partnerName?: string;
      endpoint?: string;
      productsPath?: string;
      bookingsPath?: string;
      apiKey?: string;
      secretKey?: string;
      octoToken?: string;
      webhookSecret?: string;
      supplierId?: string;
      environment?: 'Production' | 'Sandbox';
      commissionRate?: string;
      syncFrequency?: OTAIntegration['syncFrequency'];
      autoSyncEnabled?: boolean;
      status?: OTAIntegration['status'];
    }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!serverAdminToken) {
      return { ok: false, error: 'Verify Super Admin server session before storing API credentials.' };
    }
    try {
      const res = await fetch(`/api/ota/credentials/${encodeURIComponent(channelId)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        setServerAdminToken(null);
        return { ok: false, error: data?.error || 'Server Super Admin authorization expired.' };
      }
      if (!res.ok || !data?.ok) {
        return { ok: false, error: data?.error || 'Failed to store portal API credentials.' };
      }
      if (data.channel) {
        applySafeChannelsFromServer([data.channel]);
      }
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'OTA Credentials Stored in Portal Vault',
        module: 'OTA Channel Manager',
        details: `Stored encrypted API credentials for ${data.channel?.name || channelId}`,
        severity: 'info'
      });
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error storing portal credentials.' };
    }
  };

  const pullSingleOtaChannelFromServer = async (channelId: string) => {
    if (!serverAdminToken) {
      return {
        ok: false,
        needsCredentials: false,
        statusCode: 401,
        latencyMs: 0,
        addedProductsCount: 0,
        addedBookingsCount: 0,
        updatedProductsCount: 0,
        updatedBookingsCount: 0,
        productsCount: 0,
        bookingsCount: 0,
        error: 'Verify Super Admin server session to pull from portal APIs.'
      };
    }

    const res = await fetch(`/api/ota/pull/${encodeURIComponent(channelId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serverAdminToken}`
      },
      body: JSON.stringify({})
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 401 && data?.error?.includes('Super Admin')) {
      setServerAdminToken(null);
    }

    if (data.channel) {
      applySafeChannelsFromServer([data.channel]);
    }
    void refreshOtaCredentialStatus(serverAdminToken);

    const pulledProducts = Array.isArray(data.products) ? data.products : [];
    const pulledBookings = Array.isArray(data.bookings) ? data.bookings : [];

    let importRes: BokunDynamicImportResult = {
      addedProductsCount: 0,
      updatedProductsCount: 0,
      addedBookingsCount: 0,
      updatedBookingsCount: 0,
      savedToFirestore: true
    };

    if (data.ok && (pulledProducts.length > 0 || pulledBookings.length > 0)) {
      importRes = await importBokunProductsAndBookingsToDb({
        pulledProducts,
        pulledBookings
      });
    }

    return {
      ok: Boolean(data.ok),
      needsCredentials: Boolean(data.needsCredentials),
      statusCode: Number(data.statusCode || res.status || 500),
      latencyMs: Number(data.latencyMs || 0),
      addedProductsCount: importRes.addedProductsCount,
      addedBookingsCount: importRes.addedBookingsCount,
      updatedProductsCount: importRes.updatedProductsCount,
      updatedBookingsCount: importRes.updatedBookingsCount,
      productsCount: pulledProducts.length,
      bookingsCount: pulledBookings.length,
      error: data.error
    };
  };

  // OTA Integrations
  const addOTAIntegration = (integration: Omit<OTAIntegration, 'id' | 'createdAt'>): OTAIntegration => {
    const id = `ota-${integration.name.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
    const newIntegration: OTAIntegration = {
      ...integration,
      apiKey: maskSecretForBrowser(integration.apiKey),
      secretKey: '',
      webhookSecret: '',
      id,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setOtaIntegrations((prev) => [newIntegration, ...prev]);

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'New OTA Portal Connected',
      module: 'OTA Channel Manager',
      details: `Connected API credentials for OTA: "${integration.name}" (${integration.endpoint})`,
      severity: 'info'
    });

    return newIntegration;
  };

  const updateOTAIntegration = (integration: OTAIntegration) => {
    const safeIntegration: OTAIntegration = {
      ...integration,
      apiKey: maskSecretForBrowser(integration.apiKey),
      secretKey: '',
      webhookSecret: ''
    };
    setOtaIntegrations((prev) => prev.map((item) => (item.id === integration.id ? safeIntegration : item)));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'OTA Integration Updated',
      module: 'OTA Channel Manager',
      details: `Updated API endpoints/settings for ${integration.name}`,
      severity: 'info'
    });
  };

  const deleteOTAIntegration = (id: string) => {
    const target = otaIntegrations.find((item) => item.id === id);
    setOtaIntegrations((prev) => prev.filter((item) => item.id !== id));
    if (serverAdminToken) {
      void fetch(`/api/ota/credentials/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${serverAdminToken}` }
      }).catch(() => {});
    }
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'OTA Integration Removed',
      module: 'OTA Channel Manager',
      details: `Disconnected API credentials for ${target?.name || id}`,
      severity: 'warning'
    });
  };

  const syncOTAChannels = async () => {
    if (!serverAdminToken) {
      return {
        addedCount: 0,
        addedProductsCount: 0,
        status: 'Verify Super Admin server session before triggering live pull sync.',
        failedChannels: []
      };
    }

    setIsSyncingOTA(true);
    try {
      const response = await fetch('/api/ota/pull-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverAdminToken}`
        }
      });
      if (response.status === 401 || response.status === 403) {
        setServerAdminToken(null);
        setIsSyncingOTA(false);
        return {
          addedCount: 0,
          addedProductsCount: 0,
          status: 'Server Super Admin session expired.',
          failedChannels: []
        };
      }
      const data = await response.json();
      if (Array.isArray(data.channels)) {
        applySafeChannelsFromServer(data.channels);
      }
      if (typeof data.revision === 'number') {
        autoSyncRevisionRef.current = Math.max(autoSyncRevisionRef.current, data.revision);
      }

      const pulledProducts = Array.isArray(data.products) ? data.products : [];
      const pulledBookings = Array.isArray(data.bookings) ? data.bookings : [];

      let addedBookingsCount = 0;
      let addedProductsCount = 0;

      if (pulledProducts.length > 0 || pulledBookings.length > 0) {
        const mergeRes = await importBokunProductsAndBookingsToDb({
          pulledProducts,
          pulledBookings
        });
        addedBookingsCount = mergeRes.addedBookingsCount;
        addedProductsCount = mergeRes.addedProductsCount;
      }

      void refreshOtaCredentialStatus(serverAdminToken);
      setIsSyncingOTA(false);

      return {
        addedCount: addedBookingsCount,
        addedProductsCount,
        status:
          data.failedChannels && data.failedChannels.length > 0
            ? `${data.failedChannels.length} portal(s) require credentials or verification`
            : 'Synced successfully',
        failedChannels: Array.isArray(data.failedChannels) ? data.failedChannels : []
      };
    } catch (e) {
      console.error('OTA sync error:', e);
    }
    setIsSyncingOTA(false);
    return { addedCount: 0, addedProductsCount: 0, status: 'Network error during pull sync', failedChannels: [] };
  };

  const computeBokunImportMerge = (params: {
    pulledProducts: BokunNormalizedProduct[];
    pulledBookings: BokunNormalizedBooking[];
    productMappingOverrides?: Record<string, string>;
  }) => {
    const { pulledProducts, pulledBookings, productMappingOverrides = {} } = params;
    const defaultHeroFallback =
      INITIAL_PRODUCTS[0]?.heroImage ||
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

    let addedProductsCount = 0;
    let updatedProductsCount = 0;
    let addedBookingsCount = 0;
    let updatedBookingsCount = 0;

    // 1. Resolve and upsert pulled Bókun products dynamically
    const nextProducts = [...products];
    const bokunToLocalProductMap = new Map<string, TravelProduct>();
    const touchedProductsMap = new Map<string, TravelProduct>();
    const touchedReservationsMap = new Map<string, Reservation>();

    const normalizeTitleKey = (t: string) =>
      t
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();

    const ensureCategoryExists = (categoryName: string) => {
      const cat = categoryName.trim();
      if (!cat) return;
      if (!categories.some((c) => c.toLowerCase() === cat.toLowerCase())) {
        addCategory(cat, {
          categoryType: 'Tours & Sightseeing',
          itemLabel: 'Experience',
          featuredOnHome: false
        });
      }
    };

    const toPackageTiers = (bp: BokunNormalizedProduct): PackageTier[] =>
      (bp.packages || []).map((pkg, idx) => ({
        id: pkg.id || `bokun-pkg-${bp.bokunProductId}-${idx + 1}`,
        name: pkg.name || 'Standard',
        deck: pkg.deck,
        pricing: {
          adult: Math.max(0, Number(pkg.pricing?.adult) || bp.defaultAdultPrice || 0),
          kid: Math.max(0, Number(pkg.pricing?.kid) || bp.defaultChildPrice || 0),
          infant: Math.max(0, Number(pkg.pricing?.infant) || bp.defaultInfantPrice || 0)
        },
        b2bDiscountPercent: 10,
        minOccupancy: 1,
        maxOccupancy: 50,
        inclusions: ['Synced from Bókun catalog'],
        exclusions: []
      }));

    for (const bp of pulledProducts) {
      const bokunId = (bp.bokunProductId || '').trim();
      const overrideLocalId = bokunId ? productMappingOverrides[bokunId] : undefined;

      if (overrideLocalId && overrideLocalId !== '__create_new__') {
        const idx = nextProducts.findIndex((p) => p.id === overrideLocalId);
        if (idx >= 0) {
          const updated: TravelProduct = {
            ...nextProducts[idx],
            ...(bokunId && !nextProducts[idx].bokunProductId ? { bokunProductId: bokunId } : {})
          };
          nextProducts[idx] = updated;
          if (bokunId) bokunToLocalProductMap.set(bokunId, updated);
          touchedProductsMap.set(updated.id, updated);
          continue;
        }
      }

      const existingIdx = nextProducts.findIndex(
        (p) =>
          (bokunId && p.bokunProductId === bokunId) ||
          (bokunId && p.id === `bokun-prod-${bokunId}`) ||
          normalizeTitleKey(p.title) === normalizeTitleKey(bp.title)
      );

      if (existingIdx >= 0) {
        const existing = nextProducts[existingIdx];
        const convertedPackages = toPackageTiers(bp);
        const merged: TravelProduct = {
          ...existing,
          bokunProductId: bokunId || existing.bokunProductId,
          title: bp.title || existing.title,
          shortDescription: bp.shortDescription || existing.shortDescription,
          fullOverview: bp.fullOverview || existing.fullOverview,
          location: bp.location || existing.location,
          duration: bp.duration || existing.duration,
          packages:
            convertedPackages.length > 0 && !existing.id.startsWith('prod-')
              ? convertedPackages
              : existing.packages,
          heroImage: bp.imageUrl || existing.heroImage,
          active: bp.active
        };
        const hasProdChanged =
          existing.title !== merged.title ||
          existing.shortDescription !== merged.shortDescription ||
          existing.location !== merged.location ||
          existing.duration !== merged.duration ||
          existing.active !== merged.active ||
          existing.heroImage !== merged.heroImage ||
          JSON.stringify(existing.packages) !== JSON.stringify(merged.packages);

        if (bokunId) bokunToLocalProductMap.set(bokunId, merged);
        if (hasProdChanged) {
          nextProducts[existingIdx] = merged;
          touchedProductsMap.set(merged.id, merged);
          updatedProductsCount += 1;
        }
      } else {
        const catName = bp.category || 'Bókun Tours';
        ensureCategoryExists(catName);
        const createdProduct: TravelProduct = {
          id: bokunId ? `bokun-prod-${bokunId}` : `bokun-prod-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          bokunProductId: bokunId || undefined,
          category: catName,
          categoryType: 'Tours & Sightseeing',
          listingType: 'Experience',
          title: bp.title,
          shortDescription: bp.shortDescription,
          fullOverview: bp.fullOverview,
          location: bp.location || 'Dubai, UAE',
          duration: bp.duration || '2 Hours',
          heroImage: bp.imageUrl || defaultHeroFallback,
          gallery: bp.gallery && bp.gallery.length > 0 ? bp.gallery : [bp.imageUrl || defaultHeroFallback],
          packages: toPackageTiers(bp),
          highlights: ['Imported dynamically from Bókun'],
          itinerary: [],
          whatToBring: ['Booking Confirmation / Voucher'],
          cancellationPolicy: 'Standard operator cancellation policy applies.',
          featured: false,
          active: bp.active
        };
        nextProducts.unshift(createdProduct);
        if (bokunId) bokunToLocalProductMap.set(bokunId, createdProduct);
        touchedProductsMap.set(createdProduct.id, createdProduct);
        addedProductsCount += 1;
      }
    }

    // 2. Ensure any booking whose Bókun product wasn't explicitly pulled still resolves cleanly
    const resolveLocalProductForBooking = (bb: BokunNormalizedBooking): TravelProduct | null => {
      const bokunId = (bb.bokunProductId || '').trim();
      const overrideId = bokunId ? productMappingOverrides[bokunId] : undefined;
      if (overrideId && overrideId !== '__create_new__') {
        const found = nextProducts.find((p) => p.id === overrideId);
        if (found) return found;
      }
      if (bokunId && bokunToLocalProductMap.has(bokunId)) {
        return bokunToLocalProductMap.get(bokunId)!;
      }
      const existing = nextProducts.find(
        (p) =>
          (bokunId && (p.bokunProductId === bokunId || p.id === `bokun-prod-${bokunId}`)) ||
          normalizeTitleKey(p.title) === normalizeTitleKey(bb.productTitle)
      );
      if (existing) return existing;

      // Dynamically create a catalog entry from the booking's product metadata so manifest tabs/filters work
      const inferredCategory =
        bb.productTitle.toLowerCase().includes('sunset')
          ? 'Sunset Cruise'
          : bb.productTitle.toLowerCase().includes('dinner')
          ? 'Dinner Cruise'
          : bb.productTitle.toLowerCase().includes('yacht')
          ? 'Yacht Tours'
          : 'Bókun Tours';
      ensureCategoryExists(inferredCategory);

      const dynamicProduct: TravelProduct = {
        id: bokunId
          ? `bokun-prod-${bokunId}`
          : `bokun-prod-${normalizeTitleKey(bb.productTitle).replace(/\s+/g, '-').slice(0, 32) || Date.now()}`,
        bokunProductId: bokunId || undefined,
        category: inferredCategory,
        categoryType: 'Tours & Sightseeing',
        listingType: 'Experience',
        title: bb.productTitle,
        shortDescription: `${bb.productTitle} (auto-created from Bókun reservation sync).`,
        fullOverview: `${bb.productTitle} imported dynamically into Celeste Holidays catalog from Bókun bookings.`,
        location: 'Dubai, UAE',
        duration: '2 Hours',
        heroImage: defaultHeroFallback,
        gallery: [defaultHeroFallback],
        packages: [
          {
            id: `bokun-pkg-${bokunId || 'dyn'}-std`,
            name: bb.packageName || 'Standard Package',
            deck: bb.deck,
            pricing: {
              adult: bb.totalGuests > 0 ? Math.round(bb.totalPrice / bb.totalGuests) : Math.round(bb.totalPrice),
              kid: 0,
              infant: 0
            },
            b2bDiscountPercent: 10,
            minOccupancy: 1,
            maxOccupancy: 50,
            inclusions: ['Imported via Bókun API'],
            exclusions: []
          }
        ],
        highlights: ['Auto-synced from Bókun'],
        itinerary: [],
        whatToBring: ['Booking Confirmation'],
        cancellationPolicy: 'Standard operator policy applies.',
        featured: false,
        active: true
      };
      nextProducts.unshift(dynamicProduct);
      if (bokunId) bokunToLocalProductMap.set(bokunId, dynamicProduct);
      touchedProductsMap.set(dynamicProduct.id, dynamicProduct);
      addedProductsCount += 1;
      return dynamicProduct;
    };

    // 3. Upsert pulled Bókun bookings into Reservations Manifest (idempotent by bokunBookingId / confirmationCode)
    const nextReservations = [...reservations];
    const usedIds = new Set(nextReservations.map((r) => r.id));

    const makeUniqueBookingId = (bb: BokunNormalizedBooking): string => {
      const cleanRef = (bb.bokunBookingId || bb.masterBookingId || '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .slice(-10);
      let candidate = cleanRef ? `CEL-BOK-${cleanRef}` : `CEL-BOK-${Math.floor(10000 + Math.random() * 90000)}`;
      let counter = 2;
      while (usedIds.has(candidate)) {
        candidate = `CEL-BOK-${cleanRef || 'IMP'}-${counter++}`;
      }
      usedIds.add(candidate);
      return candidate;
    };

    for (const bb of pulledBookings) {
      const linkedProduct = resolveLocalProductForBooking(bb);
      const matchedPackage = linkedProduct?.packages.find(
        (pkg) => pkg.name.toLowerCase() === (bb.packageName || '').toLowerCase()
      );
      const resolvedDeck =
        bb.deck ||
        (matchedPackage?.deck?.toLowerCase().includes('upper')
          ? 'Upper Deck'
          : matchedPackage?.deck?.toLowerCase().includes('main')
          ? 'Main Deck'
          : undefined);

      const existingIdx = nextReservations.findIndex(
        (r) =>
          (bb.bokunBookingId && r.bokunBookingId === bb.bokunBookingId) ||
          (bb.confirmationCode &&
            r.otaBookingRef === bb.confirmationCode &&
            r.date === bb.date &&
            normalizeTitleKey(r.productTitle) === normalizeTitleKey(bb.productTitle))
      );

      if (existingIdx >= 0) {
        const existing = nextReservations[existingIdx];
        const mergedRes: Reservation = {
          ...existing,
          bokunBookingId: bb.bokunBookingId || existing.bokunBookingId,
          bokunProductId: bb.bokunProductId || existing.bokunProductId,
          otaBookingRef: bb.confirmationCode || existing.otaBookingRef,
          channel: bb.channel || existing.channel,
          productId: linkedProduct?.id || existing.productId,
          productTitle: linkedProduct?.title || bb.productTitle || existing.productTitle,
          packageId: matchedPackage?.id || existing.packageId,
          packageName: matchedPackage?.name || bb.packageName || existing.packageName,
          deck: resolvedDeck || existing.deck,
          date: bb.date || existing.date,
          timeSlot: bb.timeSlot || existing.timeSlot,
          pax: bb.pax,
          totalGuests: bb.totalGuests,
          customer: {
            ...existing.customer,
            name: bb.customer.name || existing.customer.name,
            email: bb.customer.email || existing.customer.email,
            phone: bb.customer.phone || existing.customer.phone,
            hotelPickup: bb.customer.hotelPickup || existing.customer.hotelPickup,
            hotelDropoff: bb.customer.hotelDropoff || existing.customer.hotelDropoff,
            specialRequests: bb.customer.specialRequests || existing.customer.specialRequests
          },
          financials: {
            grossAmountAED: bb.totalPrice,
            b2bDiscountAED: existing.financials.b2bDiscountAED,
            commissionAED: bb.commissionAmount,
            netAmountAED: bb.netPrice
          },
          paymentStatus: bb.paymentStatus,
          manifestStatus: bb.manifestStatus
        };
        const hasResChanged =
          existing.channel !== mergedRes.channel ||
          existing.productId !== mergedRes.productId ||
          existing.productTitle !== mergedRes.productTitle ||
          existing.packageName !== mergedRes.packageName ||
          existing.date !== mergedRes.date ||
          existing.timeSlot !== mergedRes.timeSlot ||
          existing.totalGuests !== mergedRes.totalGuests ||
          existing.manifestStatus !== mergedRes.manifestStatus ||
          existing.financials.grossAmountAED !== mergedRes.financials.grossAmountAED ||
          existing.financials.netAmountAED !== mergedRes.financials.netAmountAED ||
          existing.customer.name !== mergedRes.customer.name ||
          existing.customer.email !== mergedRes.customer.email ||
          existing.customer.phone !== mergedRes.customer.phone;

        if (hasResChanged) {
          nextReservations[existingIdx] = mergedRes;
          touchedReservationsMap.set(mergedRes.id, mergedRes);
          updatedBookingsCount += 1;
        }
      } else {
        const newReservation: Reservation = {
          id: makeUniqueBookingId(bb),
          otaBookingRef: bb.confirmationCode,
          bokunBookingId: bb.bokunBookingId,
          bokunProductId: bb.bokunProductId,
          channel: bb.channel || 'Bókun API',
          productId: linkedProduct?.id || `bokun-prod-${bb.bokunProductId || 'generic'}`,
          productTitle: linkedProduct?.title || bb.productTitle,
          packageId: matchedPackage?.id,
          packageName: matchedPackage?.name || bb.packageName || 'Standard Package',
          deck: resolvedDeck,
          date: bb.date,
          timeSlot: bb.timeSlot || 'TBD',
          pax: bb.pax,
          totalGuests: bb.totalGuests,
          customer: {
            name: bb.customer.name,
            email: bb.customer.email,
            phone: bb.customer.phone,
            hotelPickup: bb.customer.hotelPickup,
            hotelDropoff: bb.customer.hotelDropoff,
            specialRequests: bb.customer.specialRequests
          },
          financials: {
            grossAmountAED: bb.totalPrice,
            b2bDiscountAED: 0,
            commissionAED: bb.commissionAmount,
            netAmountAED: bb.netPrice
          },
          paymentStatus: bb.paymentStatus,
          manifestStatus: bb.manifestStatus,
          createdAt: bb.createdAt || new Date().toISOString().slice(0, 10),
          barcode: `BOK-${bb.confirmationCode}`
        };
        nextReservations.unshift(newReservation);
        touchedReservationsMap.set(newReservation.id, newReservation);
        addedBookingsCount += 1;
      }
    }

    if (addedProductsCount > 0 || updatedProductsCount > 0) {
      setProducts(nextProducts);
    }
    if (addedBookingsCount > 0 || updatedBookingsCount > 0) {
      setReservations(nextReservations);
    }

    if (
      addedProductsCount > 0 ||
      updatedProductsCount > 0 ||
      addedBookingsCount > 0 ||
      updatedBookingsCount > 0
    ) {
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'OTA / Bókun Dynamic Sync',
        module: 'Reservations',
        details: `Portal sync: +${addedProductsCount} / ~${updatedProductsCount} products, +${addedBookingsCount} / ~${updatedBookingsCount} bookings synced into manifest.`,
        severity: 'info'
      });
    }

    return {
      summary: {
        addedProductsCount,
        updatedProductsCount,
        addedBookingsCount,
        updatedBookingsCount
      },
      touchedProducts: Array.from(touchedProductsMap.values()),
      touchedReservations: Array.from(touchedReservationsMap.values())
    };
  };

  const importBokunProductsAndBookings = (params: {
    pulledProducts: BokunNormalizedProduct[];
    pulledBookings: BokunNormalizedBooking[];
    productMappingOverrides?: Record<string, string>;
  }): BokunDynamicImportResult => {
    const { summary, touchedProducts, touchedReservations } = computeBokunImportMerge(params);
    if (
      auth.currentUser?.emailVerified &&
      isFirebaseAdmin &&
      (touchedProducts.length > 0 || touchedReservations.length > 0)
    ) {
      void syncCatalogAndManifestToFirestore(touchedProducts, touchedReservations);
    }
    return summary;
  };

  const importBokunProductsAndBookingsToDb = async (params: {
    pulledProducts: BokunNormalizedProduct[];
    pulledBookings: BokunNormalizedBooking[];
    productMappingOverrides?: Record<string, string>;
  }): Promise<BokunDynamicImportResult> => {
    const { summary, touchedProducts, touchedReservations } = computeBokunImportMerge(params);
    if (touchedProducts.length === 0 && touchedReservations.length === 0) {
      return { ...summary, savedToFirestore: true };
    }
    const syncRes = await syncCatalogAndManifestToFirestore(touchedProducts, touchedReservations);
    return {
      ...summary,
      savedToFirestore: syncRes.ok,
      firestoreError: syncRes.error
    };
  };

  // Automatic Background Sync Polling: receives new products & bookings pulled by server worker or webhooks
  useEffect(() => {
    if (currentUser?.role !== 'super_admin' || !serverAdminToken) return;
    let active = true;

    const pollAutoSyncState = async () => {
      try {
        const res = await fetch(
          `/api/ota/auto-sync/state?sinceRevision=${encodeURIComponent(String(autoSyncRevisionRef.current))}`,
          { headers: { Authorization: `Bearer ${serverAdminToken}` } }
        );
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active || !data?.ok) return;

        if (Array.isArray(data.channels)) applySafeChannelsFromServer(data.channels);
        if (Array.isArray(data.logs)) setOtaHandshakeLogs(data.logs);
        if (data.lastAutoPullAt) setLastOtaAutoSyncAt(data.lastAutoPullAt);

        const nextRev = Number(data.revision) || 0;
        const pendingProds = Array.isArray(data.pendingProducts) ? data.pendingProducts : [];
        const pendingBooks = Array.isArray(data.pendingBookings) ? data.pendingBookings : [];

        if (nextRev > autoSyncRevisionRef.current) {
          autoSyncRevisionRef.current = nextRev;
        }
        if (pendingProds.length > 0 || pendingBooks.length > 0) {
          await importBokunProductsAndBookingsToDb({
            pulledProducts: pendingProds,
            pulledBookings: pendingBooks
          });
        }
      } catch {
        // Ignore transient polling failures
      }
    };

    void pollAutoSyncState();
    const timer = window.setInterval(() => {
      void pollAutoSyncState();
    }, 15000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [currentUser?.role, serverAdminToken]);

  const purgeNonBokunData = async (): Promise<{
    deletedProductsCount: number;
    deletedReservationsCount: number;
    deletedFromFirestore: boolean;
    error?: string;
  }> => {
    const keptProducts = products.filter(isBokunImportedProduct);
    const removedProducts = products.filter((p) => !isBokunImportedProduct(p));
    const keptReservations = reservations.filter(isBokunImportedReservation);
    const removedReservations = reservations.filter((r) => !isBokunImportedReservation(r));

    const keptProdIds = new Set(keptProducts.map((p) => p.id));
    const keptResIds = new Set(keptReservations.map((r) => r.id));

    setProducts(keptProducts);
    setReservations(keptReservations);
    setTableAllocations((prev) => prev.filter((a) => keptResIds.has(a.reservationId)));
    setCrmCatalogSyncedIds((prev) => prev.filter((id) => keptProdIds.has(id)));

    removedProducts.forEach((p) => existingProductIdsRef.current.delete(p.id));
    removedReservations.forEach((r) => existingReservationIdsRef.current.delete(r.id));

    try {
      localStorage.setItem(BOKUN_ONLY_CLEANUP_KEY, 'done');
    } catch {}

    let deletedFromFirestore = false;
    let dbDeletedProducts = 0;
    let dbDeletedReservations = 0;
    let error: string | undefined;

    if (auth.currentUser?.emailVerified && isFirebaseAdmin) {
      setIsSavingToDb(true);
      setDbSyncError(null);
      try {
        const dbRes = await purgeNonBokunFromFirestore();
        dbDeletedProducts = dbRes.deletedProductsCount;
        dbDeletedReservations = dbRes.deletedReservationsCount;
        dbRes.deletedProductIds.forEach((id) => existingProductIdsRef.current.delete(id));
        dbRes.deletedReservationIds.forEach((id) => existingReservationIdsRef.current.delete(id));
        deletedFromFirestore = true;
        setLastDbSyncAt(new Date().toISOString());
        try {
          localStorage.setItem(BOKUN_ONLY_DB_CLEANUP_KEY, 'done');
        } catch {}
      } catch (err: any) {
        const errMsg: string = err?.message || 'Failed to delete non-Bókun items from Firestore.';
        error = errMsg;
        setDbSyncError(errMsg);
      } finally {
        setIsSavingToDb(false);
      }
    }

    const totalProdDeleted = Math.max(removedProducts.length, dbDeletedProducts);
    const totalResDeleted = Math.max(removedReservations.length, dbDeletedReservations);

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'PURGE_NON_BOKUN_DATA',
      module: 'Bókun API & Manifest',
      details: `Deleted ${totalProdDeleted} non-Bókun product(s) and ${totalResDeleted} non-Bókun booking(s)${
        deletedFromFirestore ? ' (local + Firestore database)' : ' (local catalog & manifest)'
      }`,
      severity: 'warning'
    });

    return {
      deletedProductsCount: totalProdDeleted,
      deletedReservationsCount: totalResDeleted,
      deletedFromFirestore,
      error
    };
  };

  // Payment Gateways
  const updatePaymentGateway = (gateway: PaymentGatewayConfig) => {
    setPaymentGateways((prev) => prev.map((g) => (g.id === gateway.id ? gateway : g)));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Payment Gateway Modified',
      module: 'Finance & Payments',
      details: `Updated ${gateway.provider} credentials (Active: ${gateway.active}, TestMode: ${gateway.testMode}, Surcharge: ${gateway.surchargePercent}%)`,
      severity: 'info'
    });
  };

  // Developer APIs
  const generateApiKey = (data: {
    partnerId: string;
    partnerName: string;
    keyName: string;
    permissions: PartnerApiKey['permissions'];
    rateLimitPerMin: number;
  }): PartnerApiKey => {
    const slug = data.partnerName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
    const randomHex = Math.random().toString(16).substring(2, 10) + Math.random().toString(16).substring(2, 10);
    const newKey: PartnerApiKey = {
      id: `key-${Date.now()}`,
      partnerId: data.partnerId,
      partnerName: data.partnerName,
      keyName: data.keyName,
      keyPrefix: `celeste_live_${slug}`,
      tokenSecret: `celeste_sec_${randomHex}`,
      permissions: data.permissions,
      rateLimitPerMin: data.rateLimitPerMin,
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Active'
    };
    setPartnerApiKeys((prev) => [newKey, ...prev]);

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Partner API Key Provisioned',
      module: 'Developer APIs',
      details: `Generated direct booking API key for "${data.partnerName}" (${data.keyName})`,
      severity: 'info'
    });

    return newKey;
  };

  const revokeApiKey = (id: string) => {
    setPartnerApiKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, status: 'Revoked' } : k))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'API Key Revoked',
      module: 'Developer APIs',
      details: `Revoked key access token ID ${id}`,
      severity: 'critical'
    });
  };

  // User Management
  const addUser = async (
    newUser: User,
    initialPassword?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (newUser.role !== 'b2c_customer' && currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can create portal staff or partner accounts.' };
    }

    const cleanEmail = newUser.email.trim().toLowerCase();
    const rawUsername = newUser.username || cleanEmail.split('@')[0] || '';
    const cleanUsername = normalizeUsername(rawUsername);

    const usernameError = validateUsername(cleanUsername);
    if (usernameError) return { ok: false, error: usernameError };

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: `Work email "${cleanEmail}" is already assigned to another user.` };
    }
    if (users.some((u) => (u.username || '').toLowerCase() === cleanUsername)) {
      return { ok: false, error: `Username "${cleanUsername}" is already taken.` };
    }

    let passwordFields: Partial<User> = {};
    if (initialPassword && initialPassword.trim().length > 0) {
      const pwError = validatePasswordStrength(initialPassword);
      if (pwError) return { ok: false, error: pwError };
      const { hash, salt } = await hashPassword(initialPassword);
      passwordFields = {
        passwordHash: hash,
        passwordSalt: salt,
        passwordUpdatedAt: new Date().toISOString().split('T')[0],
        passwordUpdatedBy: currentUser?.name || 'Super Admin'
      };
    }

    const userRecord: User = {
      ...newUser,
      email: cleanEmail,
      username: cleanUsername,
      ...passwordFields
    };

    setUsers((prev) => [...prev, userRecord]);
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'User Created',
      module: 'User Management',
      details: `Added user ${userRecord.name} (@${userRecord.username}, ${userRecord.email}) with role: ${userRecord.role}`,
      severity: 'info'
    });
    return { ok: true };
  };

  const toggleUserStatus = (id: string) => {
    if (currentUser?.role !== 'super_admin') return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          const nextActive = !u.active;
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: nextActive ? 'User Activated' : 'User Suspended',
            module: 'User Management',
            details: `User ${u.name} (@${u.username || u.email}) status changed to ${nextActive ? 'Active' : 'Suspended'}`,
            severity: 'warning'
          });
          return { ...u, active: nextActive };
        }
        return u;
      })
    );
  };

  const updateUser = (id: string, updates: Partial<User>): { ok: boolean; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin may edit portal user accounts.' };
    }

    const existing = users.find((u) => u.id === id);
    if (!existing) {
      return { ok: false, error: 'User account not found.' };
    }

    const nextEmail = updates.email ? updates.email.trim().toLowerCase() : existing.email;
    const nextUsername =
      updates.username !== undefined
        ? normalizeUsername(updates.username)
        : existing.username;

    if (nextUsername !== undefined) {
      const usernameErr = validateUsername(nextUsername);
      if (usernameErr) return { ok: false, error: usernameErr };
      if (
        users.some(
          (u) => u.id !== id && (u.username || '').toLowerCase() === nextUsername.toLowerCase()
        )
      ) {
        return { ok: false, error: `Username "${nextUsername}" is already used by another user.` };
      }
    }

    if (users.some((u) => u.id !== id && u.email.toLowerCase() === nextEmail)) {
      return { ok: false, error: `Email "${nextEmail}" is already used by another user.` };
    }

    const sanitizedUpdates: Partial<User> = {
      ...updates,
      email: nextEmail,
      ...(nextUsername !== undefined ? { username: nextUsername } : {})
    };

    const updatedUser: User = { ...existing, ...sanitizedUpdates };
    setUsers((prev) => prev.map((u) => (u.id === id ? updatedUser : u)));

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Staff Member Profile & Access Updated',
      module: 'User Management',
      details: `Updated details for ${updatedUser.name} (@${updatedUser.username || '-'}, ${updatedUser.email}, Role: ${updatedUser.role})`,
      severity: 'info'
    });

    if (currentUser?.id === id) {
      setCurrentUser(updatedUser);
    }
    return { ok: true };
  };

  const updateUserCredentials = async (
    id: string,
    payload: { username?: string; email?: string; password?: string }
  ): Promise<{ ok: boolean; error?: string }> => {
    if (currentUser?.role !== 'super_admin') {
      addAuditLog({
        userEmail: currentUser?.email || 'unknown',
        userName: currentUser?.name || 'Unauthorized User',
        role: currentUser?.role || 'staff',
        action: 'Blocked Credential Modification',
        module: 'User Management',
        details: `Non-admin attempted credential change on user ID ${id}`,
        severity: 'critical'
      });
      return { ok: false, error: 'Only Super Admin can change staff usernames or passwords.' };
    }

    const target = users.find((u) => u.id === id);
    if (!target) {
      return { ok: false, error: 'Staff member record not found.' };
    }

    const nextUsername =
      payload.username !== undefined ? normalizeUsername(payload.username) : target.username || '';
    const nextEmail = payload.email !== undefined ? payload.email.trim().toLowerCase() : target.email;

    const usernameError = validateUsername(nextUsername);
    if (usernameError) return { ok: false, error: usernameError };

    if (!nextEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      return { ok: false, error: 'Please enter a valid work email address.' };
    }

    if (
      users.some(
        (u) => u.id !== id && (u.username || '').toLowerCase() === nextUsername.toLowerCase()
      )
    ) {
      return { ok: false, error: `Username "${nextUsername}" is already assigned to another staff member.` };
    }

    if (users.some((u) => u.id !== id && u.email.toLowerCase() === nextEmail)) {
      return { ok: false, error: `Email "${nextEmail}" is already assigned to another staff member.` };
    }

    const changedParts: string[] = [];
    if (nextUsername !== (target.username || '').toLowerCase()) changedParts.push('username');
    if (nextEmail !== target.email.toLowerCase()) changedParts.push('work email');

    let nextHash = target.passwordHash;
    let nextSalt = target.passwordSalt;
    let nextUpdatedAt = target.passwordUpdatedAt;
    let nextUpdatedBy = target.passwordUpdatedBy;

    if (payload.password && payload.password.length > 0) {
      const pwError = validatePasswordStrength(payload.password);
      if (pwError) return { ok: false, error: pwError };

      const hashed = await hashPassword(payload.password);
      nextHash = hashed.hash;
      nextSalt = hashed.salt;
      nextUpdatedAt = new Date().toISOString().split('T')[0];
      nextUpdatedBy = currentUser?.name || 'Super Admin';
      changedParts.push('password rotated');
    }

    if (changedParts.length === 0) {
      return { ok: false, error: 'No credential changes were entered.' };
    }

    const updatedUser: User = {
      ...target,
      username: nextUsername,
      email: nextEmail,
      passwordHash: nextHash,
      passwordSalt: nextSalt,
      passwordUpdatedAt: nextUpdatedAt,
      passwordUpdatedBy: nextUpdatedBy
    };

    setUsers((prev) => prev.map((u) => (u.id === id ? updatedUser : u)));
    if (currentUser?.id === id) {
      setCurrentUser(updatedUser);
    }

    // Security safeguard: log only changed field names, never credential values/passwords
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'Staff Login Credentials Updated',
      module: 'User Management',
      details: `Updated ${changedParts.join(', ')} for ${target.name} (@${nextUsername})`,
      severity: 'warning'
    });

    return { ok: true };
  };

  const updateUserPermissions = (id: string, modules: ModuleKey[]) => {
    if (currentUser?.role !== 'super_admin') return;
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === id) {
          addAuditLog({
            userEmail: currentUser?.email || 'admin@celesteholidays.com',
            userName: currentUser?.name || 'Super Admin',
            role: currentUser?.role || 'super_admin',
            action: 'User Permissions Updated',
            module: 'User Management',
            details: `Updated assigned modules for ${u.name}: [${modules.join(', ')}]`,
            severity: 'info'
          });
          return { ...u, allowedModules: modules };
        }
        return u;
      })
    );
  };

  // AI Generation with Gemini API
  const generateProductWithAI = async (category: string, promptText: string, notes?: string) => {
    setIsGeneratingAI(true);
    try {
      const response = await fetch('/api/ai/generate-product', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, prompt: promptText, customNotes: notes })
      });
      const result = await response.json();
      setIsGeneratingAI(false);
      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'AI Product Generation',
        module: 'AI Assistant',
        details: `Generated AI itinerary and tier packaging for category: ${category}`,
        severity: 'info'
      });
      return result.data;
    } catch (err) {
      console.error(err);
      setIsGeneratingAI(false);
      return null;
    }
  };

  // -------------------------------------------------------------
  // IN-HOUSE ACCOUNTS & FINANCE CRUD ACTIONS
  // -------------------------------------------------------------
  const addAccountingTransaction = (
    tx: Omit<AccountingTransaction, 'id' | 'refNo'>
  ): AccountingTransaction => {
    const num = Math.floor(1150 + Math.random() * 8800);
    const created: AccountingTransaction = {
      ...tx,
      id: generateUniqueId('acc-tx'),
      refNo: `TXN-2026-${num}-${uniqueIdSequence}`
    };
    setAccountingTransactions((prev) => [created, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: currentUser?.name || 'Accountant',
      role: currentUser?.role || 'staff',
      action: `ACCOUNTING_${tx.type.toUpperCase()}_LOGGED`,
      module: 'Accounts & Finance',
      details: `${created.refNo} · ${tx.partyName} · AED ${tx.totalAED.toLocaleString()}`,
      severity: 'info'
    });
    return created;
  };

  const isDateInClosedPeriod = (dateStr: string): boolean => {
    if (!booksClosedThrough || !dateStr) return false;
    return dateStr <= booksClosedThrough;
  };

  const correctAccountingTransaction = (
    id: string,
    updates: Partial<Omit<AccountingTransaction, 'id' | 'refNo'>>,
    reason: string
  ): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return {
        ok: false,
        error: 'Only the In-House Accountant can apply corrections or modify accounting records.'
      };
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      return { ok: false, error: 'Please provide a reason for the accounting correction.' };
    }
    const existing = accountingTransactions.find((tx) => tx.id === id);
    if (!existing) {
      return { ok: false, error: 'Accounting transaction not found.' };
    }
    if (isDateInClosedPeriod(existing.date) || (updates.date && isDateInClosedPeriod(updates.date))) {
      return {
        ok: false,
        error: `Period locked through ${booksClosedThrough}. Unlock the accounting period first to amend this entry.`
      };
    }

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const correctorName = currentUser?.name || 'In-House Accountant';
    const previousSummary = `${existing.date} · ${existing.type.toUpperCase()} · ${existing.partyName} · AED ${existing.totalAED.toLocaleString()} · ${existing.status}`;

    const historyEntry = {
      correctedAt: nowStamp,
      correctedBy: correctorName,
      reason: cleanReason,
      previousSummary
    };

    setAccountingTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              ...updates,
              lastCorrectedAt: nowStamp,
              lastCorrectedBy: correctorName,
              lastCorrectionReason: cleanReason,
              correctionHistory: [historyEntry, ...(tx.correctionHistory || [])]
            }
          : tx
      )
    );

    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: correctorName,
      role: currentUser?.role || 'staff',
      action: 'ACCOUNTING_TRANSACTION_CORRECTED',
      module: 'Accounts & Finance',
      details: `${existing.refNo} corrected (${cleanReason}) · Prior: [${previousSummary}]`,
      severity: 'warning'
    });

    return { ok: true };
  };

  const updateAccountingTransactionStatus = (
    id: string,
    status: AccountingTransactionStatus
  ): boolean => {
    if (!isAccountant) return false;
    const existing = accountingTransactions.find((tx) => tx.id === id);
    if (!existing || isDateInClosedPeriod(existing.date)) return false;

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const correctorName = currentUser?.name || 'In-House Accountant';

    setAccountingTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              status,
              lastCorrectedAt: nowStamp,
              lastCorrectedBy: correctorName,
              lastCorrectionReason: `Status changed from ${existing.status} to ${status}`
            }
          : tx
      )
    );
    return true;
  };

  const toggleTransactionReconciled = (id: string): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can reconcile bank & cash entries.' };
    }
    const existing = accountingTransactions.find((tx) => tx.id === id);
    if (!existing) return { ok: false, error: 'Transaction not found.' };
    if (isDateInClosedPeriod(existing.date)) {
      return { ok: false, error: `Period locked through ${booksClosedThrough}.` };
    }
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const nextVal = !existing.reconciled;
    setAccountingTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              reconciled: nextVal,
              reconciledAt: nextVal ? nowStamp : undefined,
              reconciledBy: nextVal ? currentUser?.name || 'In-House Accountant' : undefined
            }
          : tx
      )
    );
    return { ok: true };
  };

  const deleteAccountingTransaction = (id: string): boolean => {
    if (!isAccountant) return false;
    const existing = accountingTransactions.find((tx) => tx.id === id);
    if (existing && isDateInClosedPeriod(existing.date)) return false;
    setAccountingTransactions((prev) => prev.filter((tx) => tx.id !== id));
    if (existing) {
      addAuditLog({
        userEmail: currentUser?.email || 'finance@celesteholidays.com',
        userName: currentUser?.name || 'In-House Accountant',
        role: currentUser?.role || 'staff',
        action: 'ACCOUNTING_TRANSACTION_REMOVED',
        module: 'Accounts & Finance',
        details: `Removed ${existing.refNo} · ${existing.partyName} · AED ${existing.totalAED.toLocaleString()}`,
        severity: 'warning'
      });
    }
    return true;
  };

  const addAccountingInvoice = (
    inv: Omit<AccountingInvoice, 'id' | 'invoiceNumber'>
  ): AccountingInvoice => {
    const seq = Math.floor(820 + Math.random() * 900);
    const prefix =
      inv.type === 'sales_invoice' ? 'INV' : inv.type === 'credit_note' ? 'CN' : 'BILL';
    const created: AccountingInvoice = {
      ...inv,
      id: generateUniqueId(prefix.toLowerCase()),
      invoiceNumber: `${prefix}-2026-0${seq}`
    };
    setAccountingInvoices((prev) => [created, ...prev]);

    // Also record matching ledger entry when not a Draft
    if (inv.status !== 'Draft' && inv.type !== 'credit_note') {
      addAccountingTransaction({
        date: inv.issueDate,
        type: inv.type === 'sales_invoice' ? 'sale' : 'purchase',
        category: inv.category,
        partyName: inv.partyName,
        description: `${created.invoiceNumber}: ${inv.items[0]?.description || inv.category}`,
        paymentMethod: inv.status === 'Paid' ? 'Bank Transfer' : 'B2B Credit',
        subtotalAED: inv.subtotalAED,
        vatAED: inv.vatAED,
        totalAED: inv.totalAED,
        status: inv.status === 'Paid' ? 'Cleared' : 'Pending',
        linkedInvoiceId: created.id,
        createdBy: currentUser?.name || 'In-House Accountant'
      });
    }
    return created;
  };

  const correctAccountingInvoice = (
    id: string,
    updates: Partial<Omit<AccountingInvoice, 'id' | 'invoiceNumber'>>,
    reason: string
  ): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return {
        ok: false,
        error: 'Only the In-House Accountant can edit or correct invoices and supplier bills.'
      };
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      return { ok: false, error: 'Please provide a reason for the invoice correction.' };
    }
    const existing = accountingInvoices.find((inv) => inv.id === id);
    if (!existing) {
      return { ok: false, error: 'Invoice or bill record not found.' };
    }
    if (
      isDateInClosedPeriod(existing.issueDate) ||
      (updates.issueDate && isDateInClosedPeriod(updates.issueDate))
    ) {
      return {
        ok: false,
        error: `Period locked through ${booksClosedThrough}. Unlock the period first to amend this invoice.`
      };
    }

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const correctorName = currentUser?.name || 'In-House Accountant';
    const previousSummary = `${existing.issueDate} · ${existing.partyName} · AED ${existing.totalAED.toLocaleString()} · ${existing.status}`;

    const historyEntry = {
      correctedAt: nowStamp,
      correctedBy: correctorName,
      reason: cleanReason,
      previousSummary
    };

    setAccountingInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id
          ? {
              ...inv,
              ...updates,
              lastCorrectedAt: nowStamp,
              lastCorrectedBy: correctorName,
              lastCorrectionReason: cleanReason,
              correctionHistory: [historyEntry, ...(inv.correctionHistory || [])]
            }
          : inv
      )
    );

    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: correctorName,
      role: currentUser?.role || 'staff',
      action: 'ACCOUNTING_INVOICE_CORRECTED',
      module: 'Accounts & Finance',
      details: `${existing.invoiceNumber} corrected (${cleanReason}) · Prior: [${previousSummary}]`,
      severity: 'warning'
    });

    return { ok: true };
  };

  const recordInvoicePayment = (
    id: string,
    amountAED: number,
    paymentMethod: AccountingPaymentMethod = 'Bank Transfer',
    paymentDate?: string
  ): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can record invoice settlements.' };
    }
    const target = accountingInvoices.find((i) => i.id === id);
    if (!target) return { ok: false, error: 'Invoice not found.' };
    if (target.status === 'Paid' || target.status === 'Void') {
      return { ok: false, error: 'Invoice is already settled or voided.' };
    }
    const remaining = Math.max(0, Math.round((target.totalAED - target.paidAmountAED) * 100) / 100);
    if (isNaN(amountAED) || amountAED <= 0) {
      return { ok: false, error: 'Payment amount must be greater than zero.' };
    }
    const appliedAmount = Math.min(remaining, Math.round(amountAED * 100) / 100);
    const nextPaid = Math.round((target.paidAmountAED + appliedAmount) * 100) / 100;
    const nextStatus = nextPaid >= target.totalAED ? 'Paid' : 'Partially Paid';
    const settleDate = paymentDate || new Date().toISOString().split('T')[0];

    if (isDateInClosedPeriod(settleDate)) {
      return { ok: false, error: `Settlement date is inside closed period (${booksClosedThrough}).` };
    }

    setAccountingInvoices((prev) =>
      prev.map((inv) =>
        inv.id === id ? { ...inv, paidAmountAED: nextPaid, status: nextStatus } : inv
      )
    );

    addAccountingTransaction({
      date: settleDate,
      type: target.type === 'sales_invoice' ? 'receipt' : 'payment',
      category:
        target.type === 'sales_invoice' ? 'Invoice Receipt Settlement' : 'Vendor Bill Payment',
      partyName: target.partyName,
      description: `${nextStatus === 'Paid' ? 'Full' : 'Partial'} settlement for ${target.invoiceNumber}`,
      paymentMethod,
      subtotalAED: appliedAmount,
      vatAED: 0,
      totalAED: appliedAmount,
      status: 'Cleared',
      linkedInvoiceId: target.id,
      createdBy: currentUser?.name || 'In-House Accountant'
    });

    return { ok: true };
  };

  const markAccountingInvoicePaid = (
    id: string,
    paymentMethod: AccountingPaymentMethod = 'Bank Transfer'
  ): boolean => {
    const target = accountingInvoices.find((i) => i.id === id);
    if (!target) return false;
    const remaining = Math.max(0, target.totalAED - target.paidAmountAED);
    if (remaining <= 0) return false;
    const res = recordInvoicePayment(id, remaining, paymentMethod);
    return res.ok;
  };

  const deleteAccountingInvoice = (id: string): boolean => {
    if (!isAccountant) return false;
    const existing = accountingInvoices.find((i) => i.id === id);
    if (existing && isDateInClosedPeriod(existing.issueDate)) return false;
    setAccountingInvoices((prev) => prev.filter((inv) => inv.id !== id));
    if (existing) {
      addAuditLog({
        userEmail: currentUser?.email || 'finance@celesteholidays.com',
        userName: currentUser?.name || 'In-House Accountant',
        role: currentUser?.role || 'staff',
        action: 'ACCOUNTING_INVOICE_REMOVED',
        module: 'Accounts & Finance',
        details: `Removed ${existing.invoiceNumber} · ${existing.partyName} · AED ${existing.totalAED.toLocaleString()}`,
        severity: 'warning'
      });
    }
    return true;
  };

  const addChartOfAccount = (
    account: Omit<ChartOfAccount, 'id'>
  ): { ok: boolean; error?: string; account?: ChartOfAccount } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can add accounts to the Chart of Accounts.' };
    }
    const cleanCode = account.code.trim();
    const cleanName = account.name.trim();
    if (!cleanCode || !cleanName) {
      return { ok: false, error: 'Account code and name are required.' };
    }
    if (chartOfAccounts.some((a) => a.code === cleanCode)) {
      return { ok: false, error: `Account code ${cleanCode} already exists.` };
    }
    const created: ChartOfAccount = {
      ...account,
      id: generateUniqueId('coa'),
      code: cleanCode,
      name: cleanName
    };
    setChartOfAccounts((prev) =>
      [...prev, created].sort((a, b) => a.code.localeCompare(b.code))
    );
    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: currentUser?.name || 'In-House Accountant',
      role: currentUser?.role || 'staff',
      action: 'COA_ACCOUNT_ADDED',
      module: 'Accounts & Finance',
      details: `Added ledger account ${created.code} · ${created.name} (${created.accountClass})`,
      severity: 'info'
    });
    return { ok: true, account: created };
  };

  const toggleChartOfAccountActive = (id: string): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can modify Chart of Accounts.' };
    }
    const target = chartOfAccounts.find((a) => a.id === id);
    if (!target) return { ok: false, error: 'Account not found.' };
    if (target.isSystem) {
      return { ok: false, error: 'Core system control accounts cannot be deactivated.' };
    }
    setChartOfAccounts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
    return { ok: true };
  };

  const postJournalEntry = (entry: {
    date: string;
    memo: string;
    reference?: string;
    lines: Omit<JournalEntryLine, 'id'>[];
  }): { ok: boolean; error?: string; voucher?: JournalEntry } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can post double-entry journal vouchers.' };
    }
    if (isDateInClosedPeriod(entry.date)) {
      return {
        ok: false,
        error: `Accounting books are locked through ${booksClosedThrough}. Choose a date after ${booksClosedThrough} or unlock the period.`
      };
    }
    if (!entry.memo.trim() || entry.lines.length < 2) {
      return { ok: false, error: 'Journal entry requires a memo and at least 2 balanced lines.' };
    }
    const totalDebit = Math.round(entry.lines.reduce((s, l) => s + (l.debitAED || 0), 0) * 100) / 100;
    const totalCredit = Math.round(entry.lines.reduce((s, l) => s + (l.creditAED || 0), 0) * 100) / 100;
    if (totalDebit <= 0 || Math.abs(totalDebit - totalCredit) > 0.01) {
      return {
        ok: false,
        error: `Journal entry is unbalanced (Debits: AED ${totalDebit.toLocaleString()} vs Credits: AED ${totalCredit.toLocaleString()}).`
      };
    }

    const seq = 1000 + journalEntries.length + uniqueIdSequence;
    const voucher: JournalEntry = {
      id: generateUniqueId('jv'),
      voucherNo: `JV-2026-${seq}`,
      date: entry.date,
      memo: entry.memo.trim(),
      reference: entry.reference?.trim() || undefined,
      lines: entry.lines.map((l) => ({ ...l, id: generateUniqueId('jvl') })),
      totalDebitAED: totalDebit,
      totalCreditAED: totalCredit,
      status: 'Posted',
      createdBy: currentUser?.name || 'In-House Accountant',
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ')
    };

    setJournalEntries((prev) => [voucher, ...prev]);
    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: currentUser?.name || 'In-House Accountant',
      role: currentUser?.role || 'staff',
      action: 'JOURNAL_ENTRY_POSTED',
      module: 'Accounts & Finance',
      details: `${voucher.voucherNo} · ${voucher.memo} · Balanced AED ${totalDebit.toLocaleString()}`,
      severity: 'info'
    });
    return { ok: true, voucher };
  };

  const reverseJournalEntry = (id: string, reason: string): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can reverse posted journal entries.' };
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      return { ok: false, error: 'Please specify a reason for reversing the journal voucher.' };
    }
    const target = journalEntries.find((j) => j.id === id);
    if (!target || target.status === 'Reversed') {
      return { ok: false, error: 'Journal entry not found or already reversed.' };
    }
    if (isDateInClosedPeriod(target.date)) {
      return { ok: false, error: `Period locked through ${booksClosedThrough}.` };
    }
    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setJournalEntries((prev) =>
      prev.map((j) =>
        j.id === id
          ? {
              ...j,
              status: 'Reversed',
              reversedAt: nowStamp,
              reversedBy: currentUser?.name || 'In-House Accountant',
              reversalReason: cleanReason
            }
          : j
      )
    );
    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: currentUser?.name || 'In-House Accountant',
      role: currentUser?.role || 'staff',
      action: 'JOURNAL_ENTRY_REVERSED',
      module: 'Accounts & Finance',
      details: `${target.voucherNo} reversed (${cleanReason})`,
      severity: 'warning'
    });
    return { ok: true };
  };

  const updateBooksClosedThrough = (dateStr: string): { ok: boolean; error?: string } => {
    if (!isAccountant) {
      return { ok: false, error: 'Only the In-House Accountant can lock or unlock accounting periods.' };
    }
    setBooksClosedThrough(dateStr);
    addAuditLog({
      userEmail: currentUser?.email || 'finance@celesteholidays.com',
      userName: currentUser?.name || 'In-House Accountant',
      role: currentUser?.role || 'staff',
      action: dateStr ? 'ACCOUNTING_PERIOD_CLOSED' : 'ACCOUNTING_PERIOD_UNLOCKED',
      module: 'Accounts & Finance',
      details: dateStr ? `Books closed/locked through ${dateStr}` : 'Accounting period lock cleared',
      severity: 'warning'
    });
    return { ok: true };
  };

  const resetAllData = () => {
    setWhiteLabel(INITIAL_WHITE_LABEL);
    setUsers(INITIAL_USERS);
    setB2bPartners(INITIAL_B2B_PARTNERS);
    setCategories(INITIAL_CATEGORIES);
    setExperienceCategories(INITIAL_EXPERIENCE_CATEGORIES);
    setCategoryTypes(DEFAULT_CATEGORY_TYPES);
    setProducts([]);
    setHolidayHomes(INITIAL_HOLIDAY_HOMES);
    setInventory(INITIAL_INVENTORY);
    setReservations([]);
    setOtaIntegrations(INITIAL_OTA_INTEGRATIONS);
    setPaymentGateways(INITIAL_PAYMENT_GATEWAYS);
    setPartnerApiKeys(INITIAL_PARTNER_API_KEYS);
    setCustomPrices(INITIAL_CUSTOM_PRICES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setAccountingTransactions(INITIAL_ACCOUNTING_TRANSACTIONS);
    setAccountingInvoices(INITIAL_ACCOUNTING_INVOICES);
    setChartOfAccounts(INITIAL_CHART_OF_ACCOUNTS);
    setJournalEntries(INITIAL_JOURNAL_ENTRIES);
    setBooksClosedThrough('2026-09-30');
    setWhatsappTemplates(INITIAL_WHATSAPP_TEMPLATES);
    setWhatsappDailyRules(INITIAL_WHATSAPP_RULES);
    setWhatsappDispatchLogs(INITIAL_WHATSAPP_LOGS);
    setWhatsappAccounts(INITIAL_WHATSAPP_ACCOUNTS);
    setCrmLeads(INITIAL_CRM_LEADS);
    setCrmConversations(INITIAL_CRM_CONVERSATIONS);
    setCrmSales(INITIAL_CRM_SALES);
    setCrmAutoReplies(INITIAL_CRM_AUTO_REPLIES);
    setCrmPlatforms(INITIAL_CRM_PLATFORMS);
    setCrmCatalogSyncedIds([]);
    setVesselTables(INITIAL_VESSEL_TABLES);
    setTableAllocations([]);
    setDeckBlueprints({});
    setCurrentUser(INITIAL_USERS[0]);
    setActiveRole('super_admin');
    setActiveModule('dashboard');

    localStorage.removeItem(`${STORAGE_KEY}_whitelabel`);
    localStorage.removeItem(`${STORAGE_KEY}_users`);
    localStorage.removeItem(`${STORAGE_KEY}_partners`);
    localStorage.removeItem(`${STORAGE_KEY}_categories`);
    localStorage.removeItem(`${STORAGE_KEY}_experience_categories`);
    localStorage.removeItem(`${STORAGE_KEY}_category_types`);
    localStorage.removeItem(`${STORAGE_KEY}_products`);
    localStorage.removeItem(`${STORAGE_KEY}_holidayhomes`);
    localStorage.removeItem(`${STORAGE_KEY}_inventory`);
    localStorage.removeItem(`${STORAGE_KEY}_reservations`);
    localStorage.removeItem(`${STORAGE_KEY}_ota_integrations`);
    localStorage.removeItem(`${STORAGE_KEY}_payment_gateways`);
    localStorage.removeItem(`${STORAGE_KEY}_partner_api_keys`);
    localStorage.removeItem(`${STORAGE_KEY}_custom_prices`);
    localStorage.removeItem(`${STORAGE_KEY}_audit_logs`);
    localStorage.removeItem(`${STORAGE_KEY}_seasonal_rules`);
    localStorage.removeItem(`${STORAGE_KEY}_holiday_packages`);
    localStorage.removeItem(`${STORAGE_KEY}_acc_transactions`);
    localStorage.removeItem(`${STORAGE_KEY}_acc_invoices`);
    localStorage.removeItem(`${STORAGE_KEY}_chart_of_accounts`);
    localStorage.removeItem(`${STORAGE_KEY}_journal_entries`);
    localStorage.removeItem(`${STORAGE_KEY}_books_closed_through`);
    localStorage.removeItem(`${STORAGE_KEY}_whatsapp_templates`);
    localStorage.removeItem(`${STORAGE_KEY}_whatsapp_logs`);
    localStorage.removeItem(`${STORAGE_KEY}_whatsapp_rules`);
    localStorage.removeItem(`${STORAGE_KEY}_whatsapp_accounts`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_leads`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_conversations`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_sales`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_auto_replies`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_platforms`);
    localStorage.removeItem(`${STORAGE_KEY}_crm_catalog_synced`);
    localStorage.removeItem(`${STORAGE_KEY}_vessel_tables`);
    localStorage.removeItem(`${STORAGE_KEY}_table_allocations`);
    localStorage.removeItem(`${STORAGE_KEY}_deck_blueprints`);
    try {
      localStorage.setItem(BOKUN_ONLY_CLEANUP_KEY, 'done');
    } catch {}
  };

  // -------------------------------------------------------------
  // WHATSAPP BUSINESS CRM ACTIONS (META GRAPH API + MANIFEST)
  // -------------------------------------------------------------
  const createWhatsAppTemplate = async (
    tpl: Omit<WhatsAppTemplate, 'id' | 'createdAt' | 'updatedAt' | 'sentCount' | 'status' | 'metaTemplateId'>
  ) => {
    const cleanName = slugifyWhatsAppTemplateName(tpl.name || tpl.displayName);
    if (!cleanName || cleanName.length < 3) {
      return { ok: false, error: 'Template identifier must be at least 3 characters (letters, numbers, underscores).' };
    }
    if (whatsappTemplates.some((existing) => existing.name === cleanName)) {
      return { ok: false, error: `Template identifier "${cleanName}" already exists.` };
    }

    try {
      const response = await fetch('/api/whatsapp/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          category: tpl.category,
          language: tpl.language,
          headerType: tpl.headerType || (tpl.headerText?.trim() ? 'TEXT' : 'NONE'),
          headerText: tpl.headerText,
          headerMediaUrl: tpl.headerMediaUrl,
          bodyText: tpl.bodyText,
          footerText: tpl.footerText,
          buttons: tpl.buttons
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return { ok: false, error: data.error || 'WhatsApp Business API rejected template.' };
      }

      const today = new Date().toISOString().split('T')[0];
      const created: WhatsAppTemplate = {
        ...tpl,
        id: generateUniqueId('wa-tpl'),
        name: cleanName,
        status: data.status === 'PENDING' ? 'PENDING' : 'APPROVED',
        metaTemplateId: data.metaTemplateId,
        createdAt: today,
        updatedAt: today,
        sentCount: 0
      };
      setWhatsappTemplates((prev) => [created, ...prev]);

      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'WhatsApp Template Registered',
        module: 'WhatsApp Business CRM',
        details: `Created ${created.category} template "${created.displayName}" (${created.name}) via ${data.mode}`,
        severity: 'info'
      });

      return { ok: true, template: created, mode: data.mode };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Network error saving template.' };
    }
  };

  const updateWhatsAppTemplate = (id: string, updates: Partial<WhatsAppTemplate>) => {
    const today = new Date().toISOString().split('T')[0];
    setWhatsappTemplates((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates, updatedAt: today } : t))
    );
  };

  const deleteWhatsAppTemplate = (id: string) => {
    setWhatsappTemplates((prev) => prev.filter((t) => t.id !== id));
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'WhatsApp Template Removed',
      module: 'WhatsApp Business CRM',
      details: `Removed template ID ${id} from CRM library`,
      severity: 'warning'
    });
  };

  const syncWhatsAppTemplatesFromApi = async () => {
    try {
      const response = await fetch('/api/whatsapp/templates');
      const data = await response.json();
      if (!response.ok || !data.success) {
        return {
          ok: false,
          syncedCount: 0,
          mode: data.mode || 'crm_sandbox',
          error: data.error || 'Failed to sync Meta templates.'
        };
      }

      const metaList = Array.isArray(data.templates) ? data.templates : [];
      if (metaList.length > 0) {
        const today = new Date().toISOString().split('T')[0];
        setWhatsappTemplates((prev) => {
          const existingNames = new Set(prev.map((p) => p.name));
          const additions: WhatsAppTemplate[] = [];
          metaList.forEach((m: any) => {
            if (!m?.name || existingNames.has(m.name)) return;
            const bodyComp = Array.isArray(m.components)
              ? m.components.find((c: any) => c.type === 'BODY')
              : null;
            const headerComp = Array.isArray(m.components)
              ? m.components.find((c: any) => c.type === 'HEADER')
              : null;
            const footerComp = Array.isArray(m.components)
              ? m.components.find((c: any) => c.type === 'FOOTER')
              : null;
            additions.push({
              id: generateUniqueId('wa-tpl'),
              name: m.name,
              displayName: String(m.name).replace(/_/g, ' ').replace(/\b\w/g, (ch: string) => ch.toUpperCase()),
              category: m.category === 'UTILITY' ? 'UTILITY' : 'MARKETING',
              language: m.language || 'en_US',
              status: m.status === 'REJECTED' ? 'REJECTED' : m.status === 'PENDING' ? 'PENDING' : 'APPROVED',
              headerText: headerComp?.text || '',
              bodyText: bodyComp?.text || 'Hello {{1}}, your booking {{2}} is confirmed.',
              footerText: footerComp?.text || '',
              variableOrder: ['guest_name', 'product_title', 'date', 'time_slot', 'booking_id'],
              buttons: [],
              metaTemplateId: m.id,
              recommendedCohort: 'all_active',
              createdAt: today,
              updatedAt: today,
              sentCount: 0
            });
          });
          return [...additions, ...prev];
        });
      }

      return {
        ok: true,
        syncedCount: metaList.length,
        mode: data.mode || 'crm_sandbox'
      };
    } catch (err: any) {
      return {
        ok: false,
        syncedCount: 0,
        mode: whatsappStatus.mode,
        error: err?.message || 'Unable to reach Meta template sync endpoint.'
      };
    }
  };

  const resolveSendingWhatsAppAccount = (
    requestedAccountId?: string
  ): WhatsAppLinkedAccountProfile | undefined => {
    if (requestedAccountId) {
      const exact = whatsappAccounts.find((a) => a.id === requestedAccountId);
      if (exact) return exact;
    }
    return whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
  };

  const sendWhatsAppToReservations = async (
    templateId: string,
    targetReservations: Reservation[],
    uiOptions?: WhatsAppDispatchUiOptions,
    accountId?: string
  ) => {
    const template = whatsappTemplates.find((t) => t.id === templateId);
    if (!template) {
      return { ok: false, sentCount: 0, failedCount: 0, mode: whatsappStatus.mode, error: 'Selected template was not found.' };
    }
    if (targetReservations.length === 0) {
      return { ok: false, sentCount: 0, failedCount: 0, mode: whatsappStatus.mode, error: 'No booking guests selected.' };
    }

    const sendingAccount = resolveSendingWhatsAppAccount(accountId);
    const recipientsPayload = targetReservations.map((res) => {
      const resolved = resolveTemplateText(template, res, uiOptions);
      const effectiveHeaderText =
        uiOptions?.headerTextOverride !== undefined
          ? uiOptions.headerTextOverride
          : template.headerText || '';
      return {
        reservationId: res.id,
        guestName: res.customer.name,
        toPhone: res.customer.phone,
        bodyParameters: getTemplateBodyParameters(template, res),
        headerParameters:
          resolved.headerType === 'TEXT' &&
          effectiveHeaderText &&
          effectiveHeaderText.includes('{{1}}')
            ? [res.customer.name]
            : [],
        headerType: resolved.headerType,
        headerMediaUrl: resolved.headerMediaUrl,
        renderedText: formatResolvedWhatsAppText(resolved)
      };
    });

    try {
      const response = await fetch('/api/whatsapp/send-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountId: sendingAccount?.id,
          templateName: template.name,
          languageCode: template.language || 'en_US',
          recipients: recipientsPayload
        })
      });
      const data = await response.json();

      const now = new Date();
      const stamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      const newLogs: WhatsAppDispatchLog[] = [];
      const resultList = Array.isArray(data.results) ? data.results : [];

      targetReservations.forEach((res, idx) => {
        const outcome = resultList[idx];
        const resolved = resolveTemplateText(template, res, uiOptions);
        const rawMode = outcome?.mode || data.mode || whatsappStatus.mode;
        const resolvedMode: WhatsAppDispatchLog['mode'] =
          rawMode === 'live_api'
            ? 'live_api'
            : rawMode === 'qr_linked'
            ? 'qr_linked'
            : 'crm_sandbox';
        newLogs.push({
          id: generateUniqueId('wa-log'),
          reservationId: res.id,
          guestName: res.customer.name,
          phone: outcome?.phone || res.customer.phone,
          productTitle: res.productTitle,
          bookingDate: res.date,
          templateId: template.id,
          templateName: template.name,
          templateDisplayName: template.displayName,
          category: template.category,
          renderedMessage: formatResolvedWhatsAppText(resolved),
          wamid: outcome?.wamid || `failed_${res.id}`,
          mode: resolvedMode,
          status: outcome?.ok ? 'Sent' : 'Failed',
          errorMessage: outcome?.error,
          dispatchedAt: stamp,
          dispatchedBy: currentUser?.name || 'Super Admin',
          whatsappAccountId: sendingAccount?.id,
          whatsappAccountLabel: sendingAccount?.label
        });
      });

      const sentCount = Number(data.sentCount || newLogs.filter((l) => l.status === 'Sent').length);
      const failedCount = Number(data.failedCount || newLogs.filter((l) => l.status === 'Failed').length);

      setWhatsappDispatchLogs((prev) => [...newLogs, ...prev]);
      if (sentCount > 0) {
        setWhatsappTemplates((prev) =>
          prev.map((t) =>
            t.id === template.id ? { ...t, sentCount: t.sentCount + sentCount } : t
          )
        );
      }

      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'WhatsApp Daily Manifest Dispatch',
        module: 'WhatsApp Business CRM',
        details: `Sent "${template.displayName}" (${template.category}) via ${sendingAccount?.label || 'Default WhatsApp'} to ${sentCount} guest${sentCount === 1 ? '' : 's'} (${failedCount} failed)`,
        severity: failedCount > 0 && sentCount === 0 ? 'warning' : 'info'
      });

      return {
        ok: sentCount > 0,
        sentCount,
        failedCount,
        mode: data.mode || whatsappStatus.mode,
        error: data.error
      };
    } catch (err: any) {
      return {
        ok: false,
        sentCount: 0,
        failedCount: targetReservations.length,
        mode: whatsappStatus.mode,
        error: err?.message || 'Network error dispatching WhatsApp messages.'
      };
    }
  };

  const sendWhatsAppToCustomNumbers = async (
    templateId: string,
    recipients: { phone: string; guestName?: string }[],
    variableOverrides?: Partial<Record<WhatsAppVariableKey, string>>,
    uiOptions?: WhatsAppDispatchUiOptions,
    accountId?: string
  ) => {
    const template = whatsappTemplates.find((t) => t.id === templateId);
    if (!template) {
      return {
        ok: false,
        sentCount: 0,
        failedCount: 0,
        mode: whatsappStatus.mode,
        error: 'Selected template was not found.'
      };
    }
    if (!Array.isArray(recipients) || recipients.length === 0) {
      return {
        ok: false,
        sentCount: 0,
        failedCount: 0,
        mode: whatsappStatus.mode,
        error: 'Insert at least one valid WhatsApp phone number.'
      };
    }

    const sendingAccount = resolveSendingWhatsAppAccount(accountId);
    const now = new Date();
    const stamp = `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
    const todayDate = now.toISOString().split('T')[0];

    const newLogs: WhatsAppDispatchLog[] = [];
    const perRecipientResults: Array<{
      phone: string;
      guestName: string;
      ok: boolean;
      error?: string;
      wamid?: string;
    }> = [];
    let totalSent = 0;
    let totalFailed = 0;
    let effectiveMode = whatsappStatus.mode;
    let lastError: string | undefined;

    // Chunk at 200 recipients per request to respect server batch limits
    const CHUNK_SIZE = 200;
    try {
      for (let offset = 0; offset < recipients.length; offset += CHUNK_SIZE) {
        const slice = recipients.slice(offset, offset + CHUNK_SIZE);
        const batchPayload = slice.map((item, idx) => {
          const effectiveName =
            (item.guestName || '').trim() ||
            (variableOverrides?.guest_name || '').trim() ||
            'Valued Guest';
          const mergedVars: Partial<Record<WhatsAppVariableKey, string>> = {
            ...variableOverrides,
            guest_name: effectiveName
          };
          const resolved = resolveTemplateWithCustomVars(template, mergedVars, uiOptions);
          const effectiveHeaderText =
            uiOptions?.headerTextOverride !== undefined
              ? uiOptions.headerTextOverride
              : template.headerText || '';
          return {
            reservationId: `DIRECT-${offset + idx + 1}`,
            guestName: effectiveName,
            toPhone: item.phone,
            bodyParameters: getTemplateBodyParametersWithVars(template, mergedVars),
            headerParameters:
              resolved.headerType === 'TEXT' &&
              effectiveHeaderText &&
              effectiveHeaderText.includes('{{1}}')
                ? [effectiveName]
                : [],
            headerType: resolved.headerType,
            headerMediaUrl: resolved.headerMediaUrl,
            renderedText: formatResolvedWhatsAppText(resolved)
          };
        });

        const response = await fetch('/api/whatsapp/send-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountId: sendingAccount?.id,
            templateName: template.name,
            languageCode: template.language || 'en_US',
            recipients: batchPayload
          })
        });
        const data = await response.json();
        if (data.mode) effectiveMode = data.mode;
        if (!response.ok && data.error) {
          lastError = data.error;
        }

        const resultList = Array.isArray(data.results) ? data.results : [];
        slice.forEach((item, idx) => {
          const outcome = resultList[idx];
          const effectiveName =
            (item.guestName || '').trim() ||
            (variableOverrides?.guest_name || '').trim() ||
            'Valued Guest';
          const mergedVars: Partial<Record<WhatsAppVariableKey, string>> = {
            ...variableOverrides,
            guest_name: effectiveName
          };
          const resolved = resolveTemplateWithCustomVars(template, mergedVars, uiOptions);
          const rawMode = outcome?.mode || data.mode || whatsappStatus.mode;
          const resolvedMode: WhatsAppDispatchLog['mode'] =
            rawMode === 'live_api'
              ? 'live_api'
              : rawMode === 'qr_linked'
              ? 'qr_linked'
              : 'crm_sandbox';
          const isOk = Boolean(outcome?.ok);
          if (isOk) totalSent += 1;
          else totalFailed += 1;

          const phoneOut = outcome?.phone || item.phone;
          perRecipientResults.push({
            phone: phoneOut,
            guestName: effectiveName,
            ok: isOk,
            error: outcome?.error || (!response.ok ? data.error : undefined),
            wamid: outcome?.wamid
          });

          newLogs.push({
            id: generateUniqueId('wa-log'),
            reservationId: 'DIRECT',
            guestName: item.guestName?.trim() || 'Direct Contact',
            phone: phoneOut,
            productTitle: (variableOverrides?.product_title || '').trim() || 'Direct CRM Dispatch',
            bookingDate: (variableOverrides?.date || '').trim() || todayDate,
            templateId: template.id,
            templateName: template.name,
            templateDisplayName: template.displayName,
            category: template.category,
            renderedMessage: formatResolvedWhatsAppText(resolved),
            wamid: outcome?.wamid || `failed_${phoneOut}`,
            mode: resolvedMode,
            status: isOk ? 'Sent' : 'Failed',
            errorMessage: outcome?.error || (!response.ok ? data.error : undefined),
            dispatchedAt: stamp,
            dispatchedBy: currentUser?.name || 'Super Admin',
            whatsappAccountId: sendingAccount?.id,
            whatsappAccountLabel: sendingAccount?.label
          });
        });
      }

      setWhatsappDispatchLogs((prev) => [...newLogs, ...prev]);
      if (totalSent > 0) {
        setWhatsappTemplates((prev) =>
          prev.map((t) =>
            t.id === template.id ? { ...t, sentCount: t.sentCount + totalSent } : t
          )
        );
      }

      addAuditLog({
        userEmail: currentUser?.email || 'admin@celesteholidays.com',
        userName: currentUser?.name || 'Super Admin',
        role: currentUser?.role || 'super_admin',
        action: 'WhatsApp Direct Number Dispatch',
        module: 'WhatsApp Business CRM',
        details: `Sent "${template.displayName}" via ${sendingAccount?.label || 'Default WhatsApp'} to ${totalSent} direct number${
          totalSent === 1 ? '' : 's'
        } (${totalFailed} failed)`,
        severity: totalFailed > 0 && totalSent === 0 ? 'warning' : 'info'
      });

      return {
        ok: totalSent > 0,
        sentCount: totalSent,
        failedCount: totalFailed,
        mode: effectiveMode,
        error: lastError,
        results: perRecipientResults
      };
    } catch (err: any) {
      return {
        ok: false,
        sentCount: totalSent,
        failedCount: recipients.length - totalSent,
        mode: effectiveMode,
        error: err?.message || 'Network error dispatching WhatsApp messages.'
      };
    }
  };

  const updateWhatsAppLogStatus = (id: string, status: WhatsAppDispatchLog['status']) => {
    setWhatsappDispatchLogs((prev) =>
      prev.map((log) => (log.id === id ? { ...log, status } : log))
    );
  };

  const updateWhatsAppDailyRule = (
    id: string,
    updates: Partial<WhatsAppDailyCampaignRule>
  ) => {
    setWhatsappDailyRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const runWhatsAppDailyRule = async (ruleId: string, targetDateIso: string) => {
    const rule = whatsappDailyRules.find((r) => r.id === ruleId);
    if (!rule) {
      return { ok: false, sentCount: 0, skippedCount: 0, failedCount: 0, error: 'Automation rule not found.' };
    }

    const dateBookings = reservations.filter((r) => r.date === targetDateIso);
    const cohortGuests = filterManifestByCohort(dateBookings, rule.cohort);
    if (cohortGuests.length === 0) {
      return {
        ok: false,
        sentCount: 0,
        skippedCount: 0,
        failedCount: 0,
        error: `No manifest guests matched "${rule.name}" on ${targetDateIso}.`
      };
    }

    // Deduplicate against logs already sent today for the exact same booking + template
    const alreadySentKeys = new Set(
      whatsappDispatchLogs
        .filter((l) => l.status !== 'Failed' && l.templateId === rule.templateId)
        .map((l) => `${l.reservationId}::${l.dispatchedAt.slice(0, 10)}`)
    );
    const todayPrefix = new Date().toISOString().split('T')[0];
    const pendingRecipients = cohortGuests.filter(
      (r) => !alreadySentKeys.has(`${r.id}::${todayPrefix}`)
    );
    const skippedCount = cohortGuests.length - pendingRecipients.length;

    if (pendingRecipients.length === 0) {
      return {
        ok: true,
        sentCount: 0,
        skippedCount,
        failedCount: 0,
        error: `All ${skippedCount} eligible guests on ${targetDateIso} already received this template today.`
      };
    }

    const res = await sendWhatsAppToReservations(rule.templateId, pendingRecipients);
    if (res.sentCount > 0) {
      updateWhatsAppDailyRule(rule.id, {
        lastRunDate: targetDateIso,
        lastSentCount: res.sentCount
      });
    }
    return {
      ok: res.ok,
      sentCount: res.sentCount,
      skippedCount,
      failedCount: res.failedCount,
      error: res.error
    };
  };

  // -------------------------------------------------------------
  // OMNICHANNEL CRM ACTIONS (CONVERSATIONS, LEADS, SALES, REPLIES, PLATFORMS)
  // -------------------------------------------------------------
  const nowCrmStamp = (): string => {
    const now = new Date();
    return `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
  };

  const evaluateAutoReplyForText = (
    platform: CrmLeadPlatform,
    messageText: string,
    recordHit = false
  ): CrmAutoReplyRule | null => {
    const normalized = messageText.trim().toLowerCase();
    if (!normalized) return null;

    const match = crmAutoReplies.find((rule) => {
      if (!rule.enabled) return false;
      if (!rule.platforms.includes(platform)) return false;
      if (rule.keywords.length === 0) return rule.triggerType === 'greeting';
      return rule.keywords.some((kw) => {
        const cleanKw = kw.trim().toLowerCase();
        if (!cleanKw) return false;
        return rule.matchMode === 'exact' ? normalized === cleanKw : normalized.includes(cleanKw);
      });
    });

    if (match && recordHit) {
      const stamp = nowCrmStamp();
      setCrmAutoReplies((prev) =>
        prev.map((r) =>
          r.id === match.id
            ? { ...r, triggerCount: r.triggerCount + 1, lastTriggeredAt: stamp }
            : r
        )
      );
    }
    return match || null;
  };

  const createCrmLead = (lead: Omit<CrmLead, 'id' | 'createdAt' | 'lastActivityAt'>): CrmLead => {
    const stamp = nowCrmStamp();
    const platformConn = crmPlatforms.find((p) => p.platform === lead.platform);
    const routedAcc = resolveSendingWhatsAppAccount(
      lead.whatsappAccountId || platformConn?.routedWhatsAppAccountId
    );
    const created: CrmLead = {
      ...lead,
      whatsappAccountId: lead.whatsappAccountId || routedAcc?.id,
      whatsappAccountLabel: lead.whatsappAccountLabel || routedAcc?.label,
      id: generateUniqueId('lead'),
      createdAt: stamp,
      lastActivityAt: stamp
    };
    setCrmLeads((prev) => [created, ...prev]);
    setCrmPlatforms((prev) =>
      prev.map((p) =>
        p.platform === created.platform
          ? { ...p, leadsCapturedCount: p.leadsCapturedCount + 1, lastSyncAt: stamp }
          : p
      )
    );
    return created;
  };

  const updateCrmLead = (id: string, updates: Partial<CrmLead>) => {
    const stamp = nowCrmStamp();
    setCrmLeads((prev) =>
      prev.map((lead) =>
        lead.id === id ? { ...lead, ...updates, lastActivityAt: stamp } : lead
      )
    );
  };

  const deleteCrmLead = (id: string) => {
    setCrmLeads((prev) => prev.filter((l) => l.id !== id));
  };

  const moveCrmLeadStage = (id: string, stage: CrmLeadStage) => {
    const stamp = nowCrmStamp();
    setCrmLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, stage, lastActivityAt: stamp } : l))
    );
  };

  const createCrmSale = (
    sale: Omit<CrmSaleDeal, 'id' | 'dealCode' | 'createdAt' | 'netAmountAED'>
  ): CrmSaleDeal => {
    const stamp = nowCrmStamp();
    const platformConn = crmPlatforms.find((p) => p.platform === sale.platform);
    const routedAcc = resolveSendingWhatsAppAccount(
      sale.whatsappAccountId || platformConn?.routedWhatsAppAccountId
    );
    const netAmountAED = Math.max(0, Number(sale.amountAED || 0) - Number(sale.discountAED || 0));
    const dealCode = `CRM-DL-${Math.floor(1000 + Math.random() * 9000)}`;
    const created: CrmSaleDeal = {
      ...sale,
      whatsappAccountId: sale.whatsappAccountId || routedAcc?.id,
      whatsappAccountLabel: sale.whatsappAccountLabel || routedAcc?.label,
      id: generateUniqueId('sale'),
      dealCode,
      netAmountAED,
      createdAt: stamp,
      closedAt: sale.stage === 'won' ? stamp : undefined
    };
    setCrmSales((prev) => [created, ...prev]);
    return created;
  };

  const updateCrmSaleStage = (
    id: string,
    stage: CrmSaleStage,
    paymentMethod?: string,
    createBookingIfWon = false
  ): { ok: boolean; reservationId?: string } => {
    const target = crmSales.find((s) => s.id === id);
    if (!target) return { ok: false };

    const stamp = nowCrmStamp();
    let createdReservationId = target.reservationId;

    if (stage === 'won' && createBookingIfWon && !target.reservationId) {
      const paxAdult = Math.max(1, target.paxCount || 2);
      const bookingRes = createReservation({
        channel: 'CRM Concierge Direct',
        productId: target.productId,
        productTitle: target.productTitle,
        packageName: target.packageName,
        date: target.travelDate || new Date().toISOString().split('T')[0],
        timeSlot: '17:00 – 19:00',
        pax: { adult: paxAdult, kid: 0, infant: 0 },
        totalGuests: paxAdult,
        manifestStatus: 'Confirmed',
        customer: {
          name: target.customerName,
          email: target.email || 'guest@celesteholidays.com',
          phone: target.phone,
          specialRequests: `Converted from ${target.dealCode} (${target.platform.toUpperCase()})`
        },
        financials: {
          grossAmountAED: target.amountAED,
          b2bDiscountAED: target.discountAED,
          commissionAED: 0,
          netAmountAED: target.netAmountAED
        },
        paymentStatus: 'Paid Online',
        paymentGatewayUsed: paymentMethod || target.paymentMethod || 'Stripe Payment Link'
      });
      createdReservationId = bookingRes.id;
    }

    setCrmSales((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              stage,
              paymentMethod: paymentMethod || s.paymentMethod,
              reservationId: createdReservationId,
              closedAt: stage === 'won' ? stamp : s.closedAt
            }
          : s
      )
    );

    if (target.leadId && (stage === 'won' || stage === 'lost')) {
      setCrmLeads((prev) =>
        prev.map((l) =>
          l.id === target.leadId
            ? {
                ...l,
                stage: stage === 'won' ? 'won' : 'lost',
                convertedReservationId: createdReservationId || l.convertedReservationId,
                lastActivityAt: stamp
              }
            : l
        )
      );
    }

    return { ok: true, reservationId: createdReservationId };
  };

  const convertCrmLeadToSale = (
    leadId: string,
    options?: {
      productId?: string;
      packageName?: string;
      travelDate?: string;
      paxCount?: number;
      amountAED?: number;
      discountAED?: number;
      markAsWonBooking?: boolean;
      paymentMethod?: string;
    }
  ) => {
    const lead = crmLeads.find((l) => l.id === leadId);
    if (!lead) {
      return { ok: false, error: 'Lead not found.' };
    }
    const product =
      products.find((p) => p.id === (options?.productId || lead.interestedProductId)) ||
      products[0];
    if (!product) {
      return { ok: false, error: 'No catalog experience available to attach.' };
    }

    const travelDate = options?.travelDate || lead.preferredDate || new Date().toISOString().split('T')[0];
    const paxCount = Math.max(1, Number(options?.paxCount || lead.paxCount || 2));
    const amountAED = Math.max(0, Number(options?.amountAED ?? (lead.estimatedValueAED || 1500)));
    const discountAED = Math.max(0, Number(options?.discountAED || 0));
    const netAmountAED = Math.max(0, amountAED - discountAED);
    const packageName = options?.packageName || lead.interestedPackageName || product.packages[0]?.name || 'Standard VIP';
    const markWon = Boolean(options?.markAsWonBooking);

    let reservationId: string | undefined;
    if (markWon) {
      const bookingRes = createReservation({
        channel: 'CRM Concierge Direct',
        productId: product.id,
        productTitle: product.title,
        packageName,
        date: travelDate,
        timeSlot: '17:00 – 19:00',
        pax: { adult: paxCount, kid: 0, infant: 0 },
        totalGuests: paxCount,
        manifestStatus: 'Confirmed',
        customer: {
          name: lead.name,
          email: lead.email || 'guest@celesteholidays.com',
          phone: lead.phone,
          specialRequests: `Converted from ${lead.platform.toUpperCase()} CRM lead`
        },
        financials: {
          grossAmountAED: amountAED,
          b2bDiscountAED: discountAED,
          commissionAED: 0,
          netAmountAED
        },
        paymentStatus: 'Paid Online',
        paymentGatewayUsed: options?.paymentMethod || 'Stripe Payment Link'
      });
      reservationId = bookingRes.id;
    }

    const linkedConv = crmConversations.find((c) => c.leadId === lead.id);
    const attributedAcc = resolveSendingWhatsAppAccount(
      linkedConv?.whatsappAccountId || lead.whatsappAccountId
    );
    const deal = createCrmSale({
      leadId: lead.id,
      conversationId: linkedConv?.id,
      customerName: lead.name,
      phone: lead.phone,
      email: lead.email,
      platform: lead.platform,
      whatsappAccountId: attributedAcc?.id,
      whatsappAccountLabel: attributedAcc?.label,
      productId: product.id,
      productTitle: product.title,
      packageName,
      travelDate,
      paxCount,
      amountAED,
      discountAED,
      stage: markWon ? 'won' : 'proposal',
      paymentMethod: options?.paymentMethod || (markWon ? 'Stripe Payment Link' : 'Pending Quote'),
      reservationId,
      closedBy: currentUser?.name || lead.assignedStaffName || 'Super Admin'
    });

    const stamp = nowCrmStamp();
    setCrmLeads((prev) =>
      prev.map((l) =>
        l.id === lead.id
          ? {
              ...l,
              stage: markWon ? 'won' : 'quote_sent',
              convertedReservationId: reservationId || l.convertedReservationId,
              lastActivityAt: stamp
            }
          : l
      )
    );

    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: markWon ? 'CRM Lead Converted to Booking' : 'CRM Sales Proposal Created',
      module: 'WhatsApp Business CRM',
      details: `${lead.name} (${lead.platform}) · ${deal.dealCode} · AED ${netAmountAED}${
        reservationId ? ` · Booking #${reservationId}` : ''
      }`,
      severity: 'info'
    });

    return { ok: true, deal, reservationId };
  };

  const sendCrmConversationMessage = async (
    conversationId: string,
    text: string,
    options?: {
      attachmentProductId?: string;
      attachmentProductTitle?: string;
      templateName?: string;
      accountId?: string;
    }
  ): Promise<{ ok: boolean; mode?: string; error?: string }> => {
    const cleanText = text.trim();
    if (!cleanText) return { ok: false, error: 'Message cannot be empty.' };

    const conv = crmConversations.find((c) => c.id === conversationId);
    if (!conv) return { ok: false, error: 'Conversation not found.' };

    const platformConn = crmPlatforms.find((p) => p.platform === conv.platform);
    const sendingAccount = resolveSendingWhatsAppAccount(
      options?.accountId || conv.whatsappAccountId || platformConn?.routedWhatsAppAccountId
    );
    let effectiveMode = whatsappStatus.mode;
    let sendStatus: CrmMessage['status'] = 'sent';

    if (conv.platform === 'whatsapp' && conv.phone) {
      try {
        const res = await fetch('/api/whatsapp/send-text', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountId: sendingAccount?.id,
            toPhone: conv.phone,
            text: cleanText
          })
        });
        const data = await res.json();
        if (data?.mode) effectiveMode = data.mode;
        if (!res.ok || !data?.success) {
          sendStatus = 'failed';
          return { ok: false, mode: effectiveMode, error: data?.error || 'WhatsApp dispatch failed.' };
        }
      } catch (err: any) {
        return { ok: false, error: err?.message || 'Network error sending reply.' };
      }
    }

    const stamp = nowCrmStamp();
    const msg: CrmMessage = {
      id: generateUniqueId('msg'),
      conversationId: conv.id,
      direction: 'outbound',
      senderName: currentUser?.name || 'Super Admin',
      text: cleanText,
      platform: conv.platform,
      whatsappAccountId: sendingAccount?.id,
      whatsappAccountLabel: sendingAccount?.label,
      attachmentProductId: options?.attachmentProductId,
      attachmentProductTitle: options?.attachmentProductTitle,
      templateName: options?.templateName,
      status: sendStatus,
      timestamp: stamp
    };

    setCrmConversations((prev) => {
      const updated = prev.map((c) =>
        c.id === conv.id
          ? {
              ...c,
              whatsappAccountId: sendingAccount?.id || c.whatsappAccountId,
              whatsappAccountLabel: sendingAccount?.label || c.whatsappAccountLabel,
              unreadCount: 0,
              status: c.status === 'resolved' ? ('open' as const) : c.status,
              lastMessagePreview: cleanText,
              lastMessageAt: stamp,
              messages: [...c.messages, msg]
            }
          : c
      );
      const item = updated.find((c) => c.id === conv.id);
      return item ? [item, ...updated.filter((c) => c.id !== conv.id)] : updated;
    });

    if (conv.leadId) {
      setCrmLeads((prev) =>
        prev.map((l) =>
          l.id === conv.leadId && l.stage === 'new'
            ? { ...l, stage: 'contacted', lastActivityAt: stamp }
            : l.id === conv.leadId
            ? { ...l, lastActivityAt: stamp }
            : l
        )
      );
    }

    return { ok: true, mode: effectiveMode };
  };

  const addCrmInternalNote = (conversationId: string, noteText: string) => {
    const clean = noteText.trim();
    if (!clean) return;
    const stamp = nowCrmStamp();
    setCrmConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              messages: [
                ...c.messages,
                {
                  id: generateUniqueId('note'),
                  conversationId,
                  direction: 'note',
                  senderName: currentUser?.name || 'Super Admin',
                  text: `Internal Note: ${clean}`,
                  platform: c.platform,
                  status: 'read',
                  timestamp: stamp
                }
              ]
            }
          : c
      )
    );
  };

  const updateCrmConversationStatus = (conversationId: string, status: CrmConversationStatus) => {
    setCrmConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, status, unreadCount: status === 'resolved' ? 0 : c.unreadCount }
          : c
      )
    );
  };

  const assignCrmConversation = (conversationId: string, staffName: string) => {
    setCrmConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, assignedStaffName: staffName } : c))
    );
  };

  const assignConversationWhatsAppAccount = (
    conversationId: string,
    whatsappAccountId: string
  ) => {
    const acc = resolveSendingWhatsAppAccount(whatsappAccountId);
    if (!acc) return;
    const targetConv = crmConversations.find((c) => c.id === conversationId);
    setCrmConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, whatsappAccountId: acc.id, whatsappAccountLabel: acc.label }
          : c
      )
    );
    if (targetConv?.leadId) {
      setCrmLeads((prev) =>
        prev.map((l) =>
          l.id === targetConv.leadId
            ? { ...l, whatsappAccountId: acc.id, whatsappAccountLabel: acc.label }
            : l
        )
      );
      setCrmSales((prev) =>
        prev.map((s) =>
          s.leadId === targetConv.leadId
            ? { ...s, whatsappAccountId: acc.id, whatsappAccountLabel: acc.label }
            : s
        )
      );
    }
  };

  const markCrmConversationRead = (conversationId: string) => {
    setCrmConversations((prev) =>
      prev.map((c) => (c.id === conversationId && c.unreadCount > 0 ? { ...c, unreadCount: 0 } : c))
    );
  };

  const simulateInboundCrmMessage = (conversationId: string, inboundText: string) => {
    const clean = inboundText.trim();
    if (!clean) return { autoReplyTriggered: null };
    const conv = crmConversations.find((c) => c.id === conversationId);
    if (!conv) return { autoReplyTriggered: null };

    const stamp = nowCrmStamp();
    const inboundMsg: CrmMessage = {
      id: generateUniqueId('msg'),
      conversationId,
      direction: 'inbound',
      senderName: conv.contactName,
      text: clean,
      platform: conv.platform,
      status: 'received',
      timestamp: stamp
    };

    const matchedRule = evaluateAutoReplyForText(conv.platform, clean, true);
    const messagesToAdd: CrmMessage[] = [inboundMsg];
    if (matchedRule) {
      messagesToAdd.push({
        id: generateUniqueId('msg'),
        conversationId,
        direction: 'outbound',
        senderName: `Auto Reply · ${matchedRule.name}`,
        text: matchedRule.replyText,
        platform: conv.platform,
        status: 'sent',
        timestamp: stamp
      });
    }

    const latestPreview = messagesToAdd[messagesToAdd.length - 1].text;
    setCrmConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              status: 'open',
              unreadCount: matchedRule ? c.unreadCount : c.unreadCount + 1,
              lastMessagePreview: latestPreview,
              lastMessageAt: stamp,
              messages: [...c.messages, ...messagesToAdd]
            }
          : c
      )
    );

    return { autoReplyTriggered: matchedRule };
  };

  const startConversationFromLead = (
    leadId: string,
    initialMessage?: string
  ): CrmConversation | null => {
    const lead = crmLeads.find((l) => l.id === leadId);
    if (!lead) return null;

    const existing = crmConversations.find(
      (c) => c.leadId === lead.id || (lead.phone && c.phone === lead.phone)
    );
    if (existing) {
      if (initialMessage?.trim()) {
        void sendCrmConversationMessage(existing.id, initialMessage.trim());
      }
      return existing;
    }

    const stamp = nowCrmStamp();
    const attributedAcc = resolveSendingWhatsAppAccount(lead.whatsappAccountId);
    const preview =
      initialMessage?.trim() ||
      `Started concierge follow-up for ${lead.interestedProductTitle || 'Celeste Holidays'}`;
    const created: CrmConversation = {
      id: generateUniqueId('conv'),
      leadId: lead.id,
      contactName: lead.name,
      contactHandle: lead.phone || lead.email || lead.name,
      phone: lead.phone,
      platform: lead.platform,
      whatsappAccountId: attributedAcc?.id,
      whatsappAccountLabel: attributedAcc?.label,
      status: 'open',
      unreadCount: 0,
      assignedStaffName: lead.assignedStaffName || currentUser?.name || 'Kareem Farouq',
      linkedProductId: lead.interestedProductId,
      linkedProductTitle: lead.interestedProductTitle,
      campaignSource: lead.campaignName || `${lead.platform.toUpperCase()} Lead`,
      lastMessagePreview: preview,
      lastMessageAt: stamp,
      messages: [
        {
          id: generateUniqueId('msg'),
          conversationId: '',
          direction: initialMessage?.trim() ? 'outbound' : 'note',
          senderName: currentUser?.name || 'Super Admin',
          text: preview,
          platform: lead.platform,
          whatsappAccountId: attributedAcc?.id,
          whatsappAccountLabel: attributedAcc?.label,
          status: 'sent',
          timestamp: stamp
        }
      ]
    };
    created.messages[0].conversationId = created.id;
    setCrmConversations((prev) => [created, ...prev]);
    return created;
  };

  const createCrmAutoReply = (
    rule: Omit<CrmAutoReplyRule, 'id' | 'triggerCount'>
  ): CrmAutoReplyRule => {
    const created: CrmAutoReplyRule = {
      ...rule,
      id: generateUniqueId('ar'),
      triggerCount: 0
    };
    setCrmAutoReplies((prev) => [created, ...prev]);
    return created;
  };

  const updateCrmAutoReply = (id: string, updates: Partial<CrmAutoReplyRule>) => {
    setCrmAutoReplies((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates } : r))
    );
  };

  const deleteCrmAutoReply = (id: string) => {
    setCrmAutoReplies((prev) => prev.filter((r) => r.id !== id));
  };

  const connectCrmPlatform = (
    platform: CrmLeadPlatform,
    updates?: Partial<CrmPlatformConnection>
  ) => {
    const stamp = nowCrmStamp();
    setCrmPlatforms((prev) =>
      prev.map((p) =>
        p.platform === platform
          ? {
              ...p,
              ...updates,
              connected: true,
              syncStatus: 'connected',
              lastSyncAt: stamp
            }
          : p
      )
    );
    addAuditLog({
      userEmail: currentUser?.email || 'admin@celesteholidays.com',
      userName: currentUser?.name || 'Super Admin',
      role: currentUser?.role || 'super_admin',
      action: 'CRM Lead Channel Connected',
      module: 'WhatsApp Business CRM',
      details: `Connected ${platform.toUpperCase()} lead capture webhook into omnichannel CRM`,
      severity: 'info'
    });
  };

  const disconnectCrmPlatform = (platform: CrmLeadPlatform) => {
    setCrmPlatforms((prev) =>
      prev.map((p) =>
        p.platform === platform
          ? { ...p, connected: false, syncStatus: 'disconnected' }
          : p
      )
    );
  };

  const updateCrmPlatform = (
    platform: CrmLeadPlatform,
    updates: Partial<CrmPlatformConnection>
  ) => {
    setCrmPlatforms((prev) =>
      prev.map((p) => (p.platform === platform ? { ...p, ...updates } : p))
    );
  };

  const captureWebhookLead = async (payload: {
    platform: CrmLeadPlatform;
    name: string;
    phone: string;
    email?: string;
    campaignName?: string;
    message?: string;
    estimatedValueAED?: number;
    paxCount?: number;
    productId?: string;
    productTitle?: string;
    whatsappAccountId?: string;
  }) => {
    try {
      const res = await fetch(`/api/crm/webhooks/${payload.platform}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data?.success || !data?.lead) {
        return { ok: false, error: data?.error || 'Webhook ingestion failed.' };
      }

      const norm = data.lead;
      const platformConn = crmPlatforms.find((p) => p.platform === payload.platform);
      const routedAccount = resolveSendingWhatsAppAccount(
        payload.whatsappAccountId || platformConn?.routedWhatsAppAccountId
      );
      const assignee =
        platformConn?.autoAssignTo || routedAccount?.assignedAgentName || 'Kareem Farouq';
      const defaultProduct =
        products.find((p) => p.id === (norm.interestedProductId || payload.productId)) || products[0];

      const lead = createCrmLead({
        name: norm.name,
        phone: norm.phone,
        email: norm.email,
        platform: payload.platform,
        whatsappAccountId: routedAccount?.id,
        whatsappAccountLabel: routedAccount?.label,
        campaignName: norm.campaignName,
        stage: 'new',
        priority: Number(norm.estimatedValueAED || 0) >= 3000 ? 'hot' : 'warm',
        estimatedValueAED: Number(norm.estimatedValueAED || 1850),
        paxCount: Number(norm.paxCount || 4),
        preferredDate: new Date().toISOString().split('T')[0],
        interestedProductId: defaultProduct?.id,
        interestedProductTitle: norm.interestedProductTitle || defaultProduct?.title,
        assignedStaffName: assignee,
        notes: norm.messageText,
        tags: [`${payload.platform.toUpperCase()} Webhook`]
      });

      const stamp = nowCrmStamp();
      const matchedAutoReply = platformConn?.autoWelcomeEnabled
        ? evaluateAutoReplyForText(payload.platform, norm.messageText, true)
        : null;

      const convId = generateUniqueId('conv');
      const messages: CrmMessage[] = [
        {
          id: generateUniqueId('msg'),
          conversationId: convId,
          direction: 'inbound',
          senderName: norm.name,
          text: norm.messageText,
          platform: payload.platform,
          whatsappAccountId: routedAccount?.id,
          whatsappAccountLabel: routedAccount?.label,
          status: 'received',
          timestamp: stamp
        }
      ];

      if (matchedAutoReply) {
        messages.push({
          id: generateUniqueId('msg'),
          conversationId: convId,
          direction: 'outbound',
          senderName: `Auto Reply · ${matchedAutoReply.name}`,
          text: matchedAutoReply.replyText,
          platform: payload.platform,
          whatsappAccountId: routedAccount?.id,
          whatsappAccountLabel: routedAccount?.label,
          status: 'sent',
          timestamp: stamp
        });
      }

      const conversation: CrmConversation = {
        id: convId,
        leadId: lead.id,
        contactName: lead.name,
        contactHandle: lead.phone,
        phone: lead.phone,
        platform: payload.platform,
        whatsappAccountId: routedAccount?.id,
        whatsappAccountLabel: routedAccount?.label,
        status: 'open',
        unreadCount: matchedAutoReply ? 0 : 1,
        assignedStaffName: assignee,
        linkedProductId: lead.interestedProductId,
        linkedProductTitle: lead.interestedProductTitle,
        campaignSource: lead.campaignName,
        lastMessagePreview: messages[messages.length - 1].text,
        lastMessageAt: stamp,
        messages
      };

      setCrmConversations((prev) => [conversation, ...prev]);
      return {
        ok: true,
        lead,
        conversation,
        autoReplied: Boolean(matchedAutoReply)
      };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Failed to invoke webhook endpoint.' };
    }
  };

  const toggleCrmCatalogSync = (productId: string) => {
    setCrmCatalogSyncedIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  // -------------------------------------------------------------
  // TABLE & DECK FLOOR PLAN MANAGEMENT ACTIONS
  // -------------------------------------------------------------
  const setDeckBlueprint = (
    deck: DeckFloor,
    blueprint: DeckBlueprintReference | null
  ): { ok: boolean; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can upload or remove deck floor plans.' };
    }
    setDeckBlueprints((prev) => {
      const next = { ...prev };
      if (!blueprint) {
        delete next[deck];
      } else {
        next[deck] = blueprint;
      }
      return next;
    });
    addAuditLog({
      userEmail: currentUser.email,
      userName: currentUser.name,
      role: currentUser.role,
      action: blueprint ? 'Uploaded Deck Floor Plan Blueprint' : 'Removed Deck Blueprint',
      module: 'Table Management',
      details: blueprint
        ? `Uploaded ${blueprint.fileName} (${blueprint.mimeType}) as floor reference for ${deck}`
        : `Cleared uploaded floor plan reference for ${deck}`,
      severity: 'info'
    });
    return { ok: true };
  };

  const updateDeckBlueprintOpacity = (deck: DeckFloor, opacity: number) => {
    if (currentUser?.role !== 'super_admin') return;
    setDeckBlueprints((prev) => {
      const existing = prev[deck];
      if (!existing) return prev;
      return {
        ...prev,
        [deck]: { ...existing, opacity: Math.max(0.1, Math.min(1, opacity)) }
      };
    });
  };

  const addVesselTable = (
    table: Omit<VesselTable, 'id'>
  ): { ok: boolean; table?: VesselTable; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can create or edit deck table layouts.' };
    }
    const cleanCode = table.code.trim().toUpperCase();
    if (!cleanCode) {
      return { ok: false, error: 'Table code is required (e.g. MD-L9 or UD-R11).' };
    }
    if (vesselTables.some((t) => t.code.toUpperCase() === cleanCode)) {
      return { ok: false, error: `Table code "${cleanCode}" already exists.` };
    }
    const rawChairs = Math.round(Number(table.chairs) || 2);
    if (rawChairs > MAX_CHAIRS_PER_TABLE) {
      return {
        ok: false,
        error: `Each table can have a maximum of ${MAX_CHAIRS_PER_TABLE} chairs.`
      };
    }
    const safeChairs = Math.max(1, Math.min(MAX_CHAIRS_PER_TABLE, rawChairs));
    const safeX = Math.max(8, Math.min(92, Number(table.x) || 22));
    const safeY = Math.max(16, Math.min(91, Number(table.y) || 20));
    const resolvedSide = table.side || (safeX <= 50 ? 'left' : 'right');
    const resolvedRow = resolveTableRow({
      deck: table.deck,
      rowNumber: table.rowNumber,
      y: safeY
    });

    const rowUsedChairs = getRowConfiguredChairs(
      vesselTables,
      table.deck,
      resolvedSide,
      resolvedRow
    );
    if (rowUsedChairs + safeChairs > MAX_PAX_PER_SIDE_ROW) {
      return {
        ok: false,
        error: `Row ${resolvedRow} on the ${resolvedSide === 'left' ? 'Left' : 'Right'} side of ${table.deck} already has ${rowUsedChairs} chairs (maximum ${MAX_PAX_PER_SIDE_ROW} pax per row). Choose fewer chairs or another row.`
      };
    }

    const resolvedShape = getShapeForChairs(safeChairs);

    const created: VesselTable = {
      ...table,
      id: generateUniqueId('tbl'),
      code: cleanCode,
      label: table.label.trim() || `${cleanCode} Table`,
      side: resolvedSide,
      rowNumber: resolvedRow,
      chairs: safeChairs,
      shape: resolvedShape,
      x: safeX,
      y: safeY
    };
    setVesselTables((prev) => [...prev, created]);
    addAuditLog({
      userEmail: currentUser.email,
      userName: currentUser.name,
      role: currentUser.role,
      action: 'Created Deck Table',
      module: 'Table Management',
      details: `Added ${created.code} (${created.chairs} chairs, ${created.shape}, ${created.side} side Row ${resolvedRow}, ${created.tierPreference}) on ${created.deck}`,
      severity: 'info'
    });
    return { ok: true, table: created };
  };

  const updateVesselTable = (
    id: string,
    updates: Partial<VesselTable>
  ): { ok: boolean; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can modify deck table layouts.' };
    }
    const existing = vesselTables.find((t) => t.id === id);
    if (!existing) {
      return { ok: false, error: 'Table not found.' };
    }
    if (updates.code) {
      const nextCode = updates.code.trim().toUpperCase();
      if (vesselTables.some((t) => t.id !== id && t.code.toUpperCase() === nextCode)) {
        return { ok: false, error: `Table code "${nextCode}" is already used.` };
      }
      updates = { ...updates, code: nextCode };
    }
    if (typeof updates.chairs === 'number') {
      const rawChairs = Math.round(updates.chairs);
      if (rawChairs > MAX_CHAIRS_PER_TABLE) {
        return {
          ok: false,
          error: `Each table can have a maximum of ${MAX_CHAIRS_PER_TABLE} chairs.`
        };
      }
      const safeChairs = Math.max(1, Math.min(MAX_CHAIRS_PER_TABLE, rawChairs));
      updates = {
        ...updates,
        chairs: safeChairs,
        shape: getShapeForChairs(safeChairs)
      };
    } else if (updates.shape) {
      updates = {
        ...updates,
        shape: getShapeForChairs(existing.chairs)
      };
    }
    if (typeof updates.x === 'number') {
      const clampedX = Math.max(8, Math.min(92, updates.x));
      updates = {
        ...updates,
        x: clampedX,
        side: updates.side || (clampedX <= 50 ? 'left' : 'right')
      };
    }
    if (typeof updates.y === 'number') {
      updates = { ...updates, y: Math.max(16, Math.min(91, updates.y)) };
    }

    const nextDeck = updates.deck || existing.deck;
    const nextX = typeof updates.x === 'number' ? updates.x : existing.x;
    const nextY = typeof updates.y === 'number' ? updates.y : existing.y;
    const nextSide = updates.side || (nextX <= 50 ? 'left' : 'right');
    const nextChairs = typeof updates.chairs === 'number' ? updates.chairs : existing.chairs;
    const nextRow = resolveTableRow({
      deck: nextDeck,
      rowNumber:
        typeof updates.rowNumber === 'number'
          ? updates.rowNumber
          : typeof updates.y === 'number' && updates.rowNumber === undefined
          ? undefined
          : existing.rowNumber,
      y: nextY
    });

    const rowUsedChairs = getRowConfiguredChairs(
      vesselTables,
      nextDeck,
      nextSide,
      nextRow,
      id
    );
    if (rowUsedChairs + nextChairs > MAX_PAX_PER_SIDE_ROW) {
      return {
        ok: false,
        error: `Row ${nextRow} on the ${nextSide === 'left' ? 'Left' : 'Right'} side is capped at ${MAX_PAX_PER_SIDE_ROW} chairs/pax (${rowUsedChairs} already in row).`
      };
    }

    updates = {
      ...updates,
      rowNumber: nextRow
    };

    setVesselTables((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    return { ok: true };
  };

  const deleteVesselTable = (id: string): { ok: boolean; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can delete tables from the floor plan.' };
    }
    const target = vesselTables.find((t) => t.id === id);
    if (!target) return { ok: false, error: 'Table not found.' };

    setVesselTables((prev) => prev.filter((t) => t.id !== id));
    setTableAllocations((prev) => prev.filter((a) => a.tableId !== id));
    addAuditLog({
      userEmail: currentUser.email,
      userName: currentUser.name,
      role: currentUser.role,
      action: 'Deleted Deck Table',
      module: 'Table Management',
      details: `Removed table ${target.code} (${target.deck}, ${target.chairs} chairs) and cleared its active allocations`,
      severity: 'warning'
    });
    return { ok: true };
  };

  const resetDefaultDeckLayout = (deck?: DeckFloor): { ok: boolean; error?: string } => {
    if (currentUser?.role !== 'super_admin') {
      return { ok: false, error: 'Only Super Admin can reset deck floor layouts.' };
    }
    if (!deck) {
      setVesselTables(INITIAL_VESSEL_TABLES);
    } else {
      const otherDeckTables = vesselTables.filter((t) => t.deck !== deck);
      const defaultDeckTables = INITIAL_VESSEL_TABLES.filter((t) => t.deck === deck);
      setVesselTables([...otherDeckTables, ...defaultDeckTables]);
    }
    addAuditLog({
      userEmail: currentUser.email,
      userName: currentUser.name,
      role: currentUser.role,
      action: 'Reset Deck Floor Layout',
      module: 'Table Management',
      details: deck ? `Restored default table layout for ${deck}` : 'Restored default Main & Upper Deck layouts',
      severity: 'info'
    });
    return { ok: true };
  };

  const canAllocateTables = (): boolean =>
    Boolean(
      currentUser &&
        (currentUser.role === 'super_admin' ||
          currentUser.allowedModules.includes('table_management'))
    );

  const allocateReservationToTable = (params: {
    reservationId: string;
    tableId: string;
    seatsAllocated?: number;
    notes?: string;
    replaceExistingForReservation?: boolean;
  }): { ok: boolean; allocation?: TableAllocation; error?: string } => {
    if (!canAllocateTables()) {
      return { ok: false, error: 'You do not have permission to allocate guest tables.' };
    }
    const res = reservations.find((r) => r.id === params.reservationId);
    if (!res) return { ok: false, error: 'Reservation not found.' };
    if (res.manifestStatus === 'Cancelled' || res.manifestStatus === 'No Show') {
      return { ok: false, error: `Cannot seat a ${res.manifestStatus} reservation.` };
    }
    const table = vesselTables.find((t) => t.id === params.tableId);
    if (!table) return { ok: false, error: 'Target table not found.' };
    if (!table.active) {
      return { ok: false, error: `Table ${table.code} is currently marked inactive / out of service.` };
    }

    const tripKey = resolveTripKeyFromTimeSlot(res.timeSlot, res.productTitle);
    const seatsRequested = params.seatsAllocated ?? res.totalGuests;
    if (seatsRequested > table.chairs && params.replaceExistingForReservation !== false) {
      return {
        ok: false,
        error: `Party of ${seatsRequested} exceeds ${table.code}'s ${table.chairs} chairs. Choose a larger table or split across multiple tables.`
      };
    }

    // Check conflict within the SAME trip (Brunch vs Sunset vs Dinner are isolated)
    const conflicting = tableAllocations.find((a) => {
      const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
      return (
        a.date === res.date &&
        aTrip === tripKey &&
        a.tableId === table.id &&
        a.reservationId !== res.id
      );
    });
    if (conflicting) {
      const otherGuest = reservations.find((r) => r.id === conflicting.reservationId);
      return {
        ok: false,
        error: `${table.code} is already assigned to ${otherGuest?.customer.name || conflicting.reservationId} on this trip (${res.timeSlot}).`
      };
    }

    // Check deck maximum pax cap (Main Deck 85 pax / Upper Deck 110 pax)
    const spec = DECK_CAPACITY_SPECS[table.deck];
    const currentDeckPax = tableAllocations
      .filter((a) => {
        const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
        return (
          a.date === res.date &&
          aTrip === tripKey &&
          a.deck === table.deck &&
          a.reservationId !== res.id
        );
      })
      .reduce((sum, a) => sum + a.seatsAllocated, 0);

    if (currentDeckPax + seatsRequested > spec.maxTotalPax) {
      return {
        ok: false,
        error: `Assigning ${seatsRequested} pax would exceed ${table.deck}'s ${spec.maxTotalPax}-pax limit for this trip.`
      };
    }

    // Check left/right side guidance (42 Main / 55 Upper)
    const targetSide = resolveTableSide(table);
    const currentSidePax = tableAllocations
      .filter((a) => {
        const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
        const aTbl = vesselTables.find((t) => t.id === a.tableId);
        return (
          a.date === res.date &&
          aTrip === tripKey &&
          a.deck === table.deck &&
          aTbl &&
          resolveTableSide(aTbl) === targetSide &&
          a.reservationId !== res.id
        );
      })
      .reduce((sum, a) => sum + a.seatsAllocated, 0);

    if (currentSidePax + seatsRequested > spec.maxPerSidePax) {
      return {
        ok: false,
        error: `${targetSide === 'left' ? 'Left' : 'Right'} seating wing on ${table.deck} is capped at ${spec.maxPerSidePax} pax (${currentSidePax} already seated). Try the opposite side.`
      };
    }

    // Check per-row per-side max 8 pax rule
    const targetRow = resolveTableRow(table);
    const currentRowPax = tableAllocations
      .filter((a) => {
        const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
        const aTbl = vesselTables.find((t) => t.id === a.tableId);
        if (!aTbl) return false;
        if (params.replaceExistingForReservation !== false && a.reservationId === res.id) {
          return false;
        }
        return (
          a.date === res.date &&
          aTrip === tripKey &&
          a.deck === table.deck &&
          resolveTableSide(aTbl) === targetSide &&
          resolveTableRow(aTbl) === targetRow &&
          !(a.reservationId === res.id && a.tableId === table.id)
        );
      })
      .reduce((sum, a) => sum + a.seatsAllocated, 0);

    const seatsToPlace = Math.min(seatsRequested, table.chairs);
    if (currentRowPax + seatsToPlace > MAX_PAX_PER_SIDE_ROW) {
      return {
        ok: false,
        error: `Row ${targetRow} on ${targetSide === 'left' ? 'Left' : 'Right'} side is capped at ${MAX_PAX_PER_SIDE_ROW} pax (${currentRowPax} already seated). Choose another row.`
      };
    }

    const created: TableAllocation = {
      id: generateUniqueId('tbl-alloc'),
      reservationId: res.id,
      date: res.date,
      productId: res.productId,
      tripKey,
      timeSlot: res.timeSlot,
      deck: table.deck,
      tableId: table.id,
      seatsAllocated: Math.min(seatsRequested, table.chairs),
      assignmentMode: 'manual',
      assignedBy: currentUser?.name || 'Staff',
      assignedByRole: currentUser?.role || 'staff',
      assignedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      notes: params.notes
    };

    setTableAllocations((prev) => {
      const filtered =
        params.replaceExistingForReservation !== false
          ? prev.filter((a) => !(a.reservationId === res.id && a.date === res.date))
          : prev.filter(
              (a) =>
                !(a.reservationId === res.id && a.date === res.date && a.tableId === table.id)
            );
      return [...filtered, created];
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const resDeck = resolveReservationDeck(res, productMap);
    addAuditLog({
      userEmail: currentUser?.email || 'staff@celesteholidays.com',
      userName: currentUser?.name || 'Staff',
      role: currentUser?.role || 'staff',
      action: 'Allocated Guest Table',
      module: 'Table Management',
      details: `Seated ${res.customer.name} (${res.totalGuests} pax, ${res.packageName} / ${resDeck}) at ${table.code} (${table.deck}) for ${res.date} ${res.timeSlot}`,
      severity: 'info'
    });
    return { ok: true, allocation: created };
  };

  const removeTableAllocation = (allocationId: string) => {
    if (!canAllocateTables()) return;
    setTableAllocations((prev) => prev.filter((a) => a.id !== allocationId));
  };

  const unassignReservationTables = (reservationId: string, date?: string) => {
    if (!canAllocateTables()) return;
    setTableAllocations((prev) =>
      prev.filter((a) => !(a.reservationId === reservationId && (!date || a.date === date)))
    );
  };

  const clearDateTableAllocations = (
    date: string,
    options?: { deck?: DeckFloor | 'ALL'; autoOnly?: boolean; tripKey?: TripScheduleKey | 'ALL' }
  ): number => {
    if (!canAllocateTables()) return 0;
    let removedCount = 0;
    setTableAllocations((prev) =>
      prev.filter((a) => {
        if (a.date !== date) return true;
        if (options?.deck && options.deck !== 'ALL' && a.deck !== options.deck) return true;
        const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
        if (options?.tripKey && options.tripKey !== 'ALL' && aTrip !== options.tripKey) {
          return true;
        }
        if (options?.autoOnly && a.assignmentMode !== 'auto') return true;
        removedCount += 1;
        return false;
      })
    );
    return removedCount;
  };

  const autoAllocateTablesForDate = (options: {
    date: string;
    tripFilter?: TripScheduleKey | 'ALL';
    deckFilter?: DeckFloor | 'ALL';
    preserveManualOnly?: boolean;
  }): AutoAllocateResult => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const result = computeAutoTableAllocations({
      date: options.date,
      reservations,
      tables: vesselTables,
      existingAllocations: tableAllocations,
      productMap,
      tripFilter: options.tripFilter,
      deckFilter: options.deckFilter,
      preserveManualOnly: options.preserveManualOnly,
      assignedBy: currentUser?.name || 'Staff',
      assignedByRole: currentUser?.role || 'staff'
    });

    if (canAllocateTables()) {
      setTableAllocations(result.nextAllocations);
      addAuditLog({
        userEmail: currentUser?.email || 'staff@celesteholidays.com',
        userName: currentUser?.name || 'Staff',
        role: currentUser?.role || 'staff',
        action: 'Auto-Allocated Deck Tables',
        module: 'Table Management',
        details: `Auto-seated ${result.allocatedReservationCount} booking(s) on ${options.date} (${options.tripFilter || 'ALL'} trip, ${result.unallocated.length} unallocated)`,
        severity: 'info'
      });
    }
    return result;
  };

  return (
    <CelesteContext.Provider
      value={{
        currentUser,
        activeRole,
        isAccountant,
        currentPartner,
        activeModule,
        setActiveModule,
        theme,
        setTheme,
        toggleTheme,
        isMobileSidebarOpen,
        setIsMobileSidebarOpen,
        loginAs,
        authenticateWithCredentials,
        serverAdminToken,
        setServerAdminToken,
        logout,
        whiteLabel,
        updateWhiteLabel,
        categoryTypes,
        addCategoryType,
        experienceCategories,
        addExperienceCategory,
        updateExperienceCategory,
        deleteExperienceCategory,
        toggleCategoryFeaturedOnHome,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductSoldOut,
        toggleProductBookingIntake,
        updateProductAvailability,
        bulkUpdateCategoryAvailability,
        seasonalPriceRules,
        addSeasonalPriceRule,
        updateSeasonalPriceRule,
        deleteSeasonalPriceRule,
        toggleSeasonalPriceRule,
        holidayPackages,
        addHolidayPackage,
        updateHolidayPackage,
        deleteHolidayPackage,
        toggleHolidayPackageStatus,
        toggleHolidayPackageActive,
        eventCategories,
        addEventCategory,
        updateEventCategory,
        deleteEventCategory,
        toggleEventCategoryFeaturedOnHome,
        eventPackages,
        addEventPackage,
        updateEventPackage,
        deleteEventPackage,
        toggleEventPackageStatus,
        toggleEventPackageFeaturedOnHome,
        toggleEventPackageActive,
        pageSeoSettings,
        updatePageSeo,
        productSeoSettings,
        updateProductSeo,
        getProductSeo,
        headerNavigation,
        updateHeaderNavigation,
        announcementBanner,
        updateAnnouncementBanner,
        heroSlides,
        updateHeroSlides,
        cmsPages,
        createCmsPage,
        updateCmsPage,
        deleteCmsPage,
        cmsContact,
        updateCmsContact,
        addSectionToPage,
        updatePageSection,
        deletePageSection,
        reorderPageSections,
        generateSitemapXml,
        generateRobotsTxt,
        calculateEffectivePrice,
        holidayHomes,
        addHolidayHome,
        updateHolidayHome,
        deleteHolidayHome,
        holidayHomeBookings,
        createHolidayHomeBooking,
        updateHolidayHomeBookingStatus,
        updateHolidayHomeDepositStatus,
        deleteHolidayHomeBooking,
        inventory,
        adjustStock,
        addInventoryItem,
        b2bPartners,
        registerB2BPartner,
        updatePartnerStatus,
        verifyPartnerDocument,
        customPrices,
        setPartnerCustomPrice,
        removePartnerCustomPrice,
        reservations,
        createReservation,
        updateReservation,
        toggleManifestCheckIn,
        setManifestStatus,
        cancelReservation,
        addProductReview,
        importBokunProductsAndBookings,
        importBokunProductsAndBookingsToDb,
        purgeNonBokunData,
        firebaseAuthReady,
        firebaseUser,
        isFirebaseAdmin,
        isSavingToDb,
        lastDbSyncAt,
        dbSyncError,
        signInWithFirebaseGoogle,
        signOutFirebase,
        syncCatalogAndManifestToFirestore,
        otaIntegrations,
        otaHandshakeLogs,
        otaChannelsRequiringCredentials: otaIntegrations.filter((c) => Boolean(c.needsCredentials)),
        lastOtaAutoSyncAt,
        refreshOtaCredentialStatus,
        saveOtaPortalCredentials,
        pullSingleOtaChannelFromServer,
        addOTAIntegration,
        updateOTAIntegration,
        deleteOTAIntegration,
        syncOTAChannels,
        isSyncingOTA,
        paymentGateways,
        updatePaymentGateway,
        partnerApiKeys,
        generateApiKey,
        revokeApiKey,
        auditLogs,
        addAuditLog,
        users,
        addUser,
        updateUser,
        updateUserCredentials,
        toggleUserStatus,
        updateUserPermissions,
        generateProductWithAI,
        isGeneratingAI,
        accountingTransactions,
        addAccountingTransaction,
        correctAccountingTransaction,
        updateAccountingTransactionStatus,
        toggleTransactionReconciled,
        deleteAccountingTransaction,
        accountingInvoices,
        addAccountingInvoice,
        correctAccountingInvoice,
        markAccountingInvoicePaid,
        recordInvoicePayment,
        deleteAccountingInvoice,
        chartOfAccounts,
        addChartOfAccount,
        toggleChartOfAccountActive,
        journalEntries,
        postJournalEntry,
        reverseJournalEntry,
        booksClosedThrough,
        updateBooksClosedThrough,
        whatsappStatus,
        whatsappAccounts,
        refreshWhatsAppStatus,
        refreshWhatsAppAccounts,
        startWhatsAppQrConnect,
        disconnectWhatsAppQr,
        addWhatsAppAccount,
        updateWhatsAppAccount,
        removeWhatsAppAccount,
        setDefaultWhatsAppAccount,
        connectWhatsAppAccountQr,
        disconnectWhatsAppAccountQr,
        whatsappTemplates,
        createWhatsAppTemplate,
        updateWhatsAppTemplate,
        deleteWhatsAppTemplate,
        syncWhatsAppTemplatesFromApi,
        whatsappDispatchLogs,
        sendWhatsAppToReservations,
        sendWhatsAppToCustomNumbers,
        updateWhatsAppLogStatus,
        whatsappDailyRules,
        updateWhatsAppDailyRule,
        runWhatsAppDailyRule,
        crmLeads,
        createCrmLead,
        updateCrmLead,
        deleteCrmLead,
        moveCrmLeadStage,
        convertCrmLeadToSale,
        crmConversations,
        sendCrmConversationMessage,
        addCrmInternalNote,
        updateCrmConversationStatus,
        assignCrmConversation,
        assignConversationWhatsAppAccount,
        markCrmConversationRead,
        simulateInboundCrmMessage,
        startConversationFromLead,
        crmSales,
        createCrmSale,
        updateCrmSaleStage,
        crmAutoReplies,
        createCrmAutoReply,
        updateCrmAutoReply,
        deleteCrmAutoReply,
        evaluateAutoReplyForText,
        crmPlatforms,
        connectCrmPlatform,
        disconnectCrmPlatform,
        updateCrmPlatform,
        captureWebhookLead,
        crmCatalogSyncedIds,
        toggleCrmCatalogSync,
        vesselTables,
        tableAllocations,
        deckBlueprints,
        setDeckBlueprint,
        updateDeckBlueprintOpacity,
        addVesselTable,
        updateVesselTable,
        deleteVesselTable,
        resetDefaultDeckLayout,
        allocateReservationToTable,
        removeTableAllocation,
        unassignReservationTables,
        clearDateTableAllocations,
        autoAllocateTablesForDate,
        resetAllData
      }}
    >
      {children}
    </CelesteContext.Provider>
  );
};

export const useCeleste = (): CelesteContextType => {
  const context = useContext(CelesteContext);
  if (!context) {
    throw new Error('useCeleste must be used within a CelesteProvider');
  }
  return context;
};
