import { ModuleKey } from '../types';

export type AdminCategory = 'overview' | 'operations' | 'catalog' | 'marketing' | 'system';

export interface AdminModuleMeta {
  key: ModuleKey;
  label: string;
  sectionTitle: string;
  category: AdminCategory;
}

export const ADMIN_MODULE_META: Record<ModuleKey, AdminModuleMeta> = {
  dashboard: {
    key: 'dashboard',
    label: 'Executive Dashboard',
    sectionTitle: 'Overview',
    category: 'overview'
  },
  b2c_storefront: {
    key: 'b2c_storefront',
    label: 'Guest Storefront (B2C)',
    sectionTitle: 'Overview',
    category: 'overview'
  },
  reservations: {
    key: 'reservations',
    label: 'Reservations Manifest',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  table_management: {
    key: 'table_management',
    label: 'Table & Deck Management',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  b2b_approvals: {
    key: 'b2b_approvals',
    label: 'B2B Partner KYC',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  inventory: {
    key: 'inventory',
    label: 'Cruise & Yacht Supplies',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  accounts_finance: {
    key: 'accounts_finance',
    label: 'Accounts & Finance',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  revenue_analytics: {
    key: 'revenue_analytics',
    label: 'Revenue & Margins',
    sectionTitle: 'Operations & Bookings',
    category: 'operations'
  },
  categories_products: {
    key: 'categories_products',
    label: 'Products & Packages',
    sectionTitle: 'Catalog & Experiences',
    category: 'catalog'
  },
  packages_pricing: {
    key: 'packages_pricing',
    label: 'Seasonal Rates & Combos',
    sectionTitle: 'Catalog & Experiences',
    category: 'catalog'
  },
  events_management: {
    key: 'events_management',
    label: 'Events & Celebrations',
    sectionTitle: 'Catalog & Experiences',
    category: 'catalog'
  },
  holiday_homes: {
    key: 'holiday_homes',
    label: 'Holiday Homes & Rooms',
    sectionTitle: 'Catalog & Experiences',
    category: 'catalog'
  },
  experience_categories: {
    key: 'experience_categories',
    label: 'Experience Categories',
    sectionTitle: 'Catalog & Experiences',
    category: 'catalog'
  },
  whatsapp_crm: {
    key: 'whatsapp_crm',
    label: 'WhatsApp Business CRM',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  on_page_seo_cms: {
    key: 'on_page_seo_cms',
    label: 'On-Page SEO & CMS Pages',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  product_embed_generator: {
    key: 'product_embed_generator',
    label: 'Widget & Embed Generator',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  ota_channels: {
    key: 'ota_channels',
    label: 'OTA Channel APIs',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  developer_apis: {
    key: 'developer_apis',
    label: 'Developer Partner APIs',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  bokun_api_test: {
    key: 'bokun_api_test',
    label: 'Bókun API test',
    sectionTitle: 'Marketing & Channels',
    category: 'marketing'
  },
  white_label: {
    key: 'white_label',
    label: 'White-Label Branding',
    sectionTitle: 'System & Settings',
    category: 'system'
  },
  payment_gateway: {
    key: 'payment_gateway',
    label: 'Payment Gateways & Keys',
    sectionTitle: 'System & Settings',
    category: 'system'
  },
  user_management: {
    key: 'user_management',
    label: 'Staff & Module RBAC',
    sectionTitle: 'System & Settings',
    category: 'system'
  },
  audit_logs: {
    key: 'audit_logs',
    label: 'Backend System Logs',
    sectionTitle: 'System & Settings',
    category: 'system'
  }
};
