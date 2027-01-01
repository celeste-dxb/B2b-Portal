import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard,
  Compass,
  Home,
  Package,
  CalendarCheck2,
  Globe2,
  FileCheck2,
  Users2,
  Sparkles,
  ShieldCheck,
  Briefcase,
  TrendingUp,
  CreditCard,
  Code,
  FileText,
  Palette,
  Store,
  Layers,
  DollarSign,
  Search,
  Share2,
  X,
  ChevronRight,
  Calculator,
  MessageSquare,
  Armchair
} from 'lucide-react';
import { useCeleste } from '../context/CelesteContext';
import { ModuleKey } from '../types';

interface SidebarProps {
  onNavigate?: (route: string) => void;
}

interface MenuItem {
  key: ModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeColor?: string;
  category: 'overview' | 'operations' | 'catalog' | 'marketing' | 'system';
  superAdminOnly?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ onNavigate }) => {
  const {
    currentUser,
    activeModule,
    setActiveModule,
    b2bPartners,
    inventory,
    holidayHomeBookings,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
  } = useCeleste();

  const [searchQuery, setSearchQuery] = useState('');

  if (!currentUser) return null;

  const pendingB2B = b2bPartners.filter((p) => p.status === 'pending').length;
  const lowStockCount = inventory.filter((i) => i.status !== 'Optimal').length;
  const activeHomeStays = holidayHomeBookings.filter((b) => b.bookingStatus === 'Checked In').length;

  const allMenuItems: MenuItem[] = [
    // 1. Overview
    { key: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard, category: 'overview' },
    { key: 'b2c_storefront', label: 'Guest Storefront (B2C)', icon: Store, category: 'overview' },

    // 2. Operations & Bookings
    { key: 'reservations', label: 'Reservations Manifest', icon: CalendarCheck2, category: 'operations' },
    { key: 'table_management', label: 'Table & Deck Management', icon: Armchair, category: 'operations' },
    { key: 'b2b_approvals', label: 'B2B Partner KYC', icon: FileCheck2, badge: pendingB2B, badgeColor: 'bg-rose-600', category: 'operations' },
    { key: 'inventory', label: 'Cruise & Yacht Supplies', icon: Package, badge: lowStockCount, badgeColor: 'bg-amber-600', category: 'operations' },
    { key: 'accounts_finance', label: 'Accounts & Finance', icon: Calculator, category: 'operations' },
    { key: 'revenue_analytics', label: 'Revenue & Margins', icon: TrendingUp, category: 'operations' },

    // 3. Catalog & Experiences
    { key: 'categories_products', label: 'Products & Packages', icon: Compass, category: 'catalog' },
    { key: 'packages_pricing', label: 'Seasonal Rates & Combos', icon: DollarSign, category: 'catalog' },
    { key: 'events_management', label: 'Events & Celebrations', icon: Sparkles, category: 'catalog' },
    { key: 'holiday_homes', label: 'Holiday Homes & Rooms', icon: Home, badge: activeHomeStays > 0 ? activeHomeStays : undefined, badgeColor: 'bg-emerald-600', category: 'catalog' },
    { key: 'experience_categories', label: 'Experience Categories', icon: Layers, category: 'catalog' },

    // 4. Marketing & Growth
    { key: 'whatsapp_crm', label: 'WhatsApp Business CRM', icon: MessageSquare, category: 'marketing' },
    { key: 'on_page_seo_cms', label: 'On-Page SEO & CMS Pages', icon: Search, category: 'marketing' },
    { key: 'product_embed_generator', label: 'Widget & Embed Generator', icon: Share2, category: 'marketing' },
    { key: 'ota_channels', label: 'OTA Channel APIs', icon: Globe2, category: 'marketing' },
    { key: 'bokun_api_test', label: 'Bókun API test', icon: ShieldCheck, category: 'marketing', superAdminOnly: true },
    { key: 'developer_apis', label: 'Developer Partner APIs', icon: Code, category: 'marketing' },

    // 5. System & Settings
    { key: 'white_label', label: 'White-Label Branding', icon: Palette, category: 'system' },
    { key: 'payment_gateway', label: 'Payment Gateways & Keys', icon: CreditCard, category: 'system' },
    { key: 'user_management', label: 'Staff & Module RBAC', icon: Users2, category: 'system' },
    { key: 'audit_logs', label: 'Backend System Logs', icon: FileText, category: 'system' }
  ];

  // Filter based on allowed modules for current user (or super admin gets all; superAdminOnly strictly gated)
  const accessibleItems =
    currentUser.role === 'super_admin'
      ? allMenuItems
      : allMenuItems.filter(
          (item) => !item.superAdminOnly && currentUser.allowedModules.includes(item.key)
        );

  // Filter by search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return accessibleItems;
    const q = searchQuery.toLowerCase().trim();
    return accessibleItems.filter(
      (item) => item.label.toLowerCase().includes(q) || item.key.toLowerCase().includes(q)
    );
  }, [accessibleItems, searchQuery]);

  const handleSelectModule = (key: ModuleKey) => {
    setActiveModule(key);
    setIsMobileSidebarOpen(false);
    if (key === 'b2c_storefront' && onNavigate) {
      onNavigate('storefront');
    }
  };

  const sections: { id: MenuItem['category']; title: string }[] = [
    { id: 'overview', title: 'Overview' },
    { id: 'operations', title: 'Operations & Bookings' },
    { id: 'catalog', title: 'Catalog & Experiences' },
    { id: 'marketing', title: 'Marketing & Channels' },
    { id: 'system', title: 'System & Settings' }
  ];

  const renderSidebarBody = (isMobile: boolean = false) => (
    <div className="flex flex-col h-full text-slate-700 bg-white">
      {/* Workspace Identity Header */}
      <div className="px-4 py-3.5 border-b flex items-center justify-between border-slate-200 bg-slate-50/70">
        <div>
          <span className="text-[11px] font-mono tracking-wider uppercase font-semibold block text-[#00388f]">
            Workspace Portal
          </span>
          <div className="flex items-center gap-1.5 mt-0.5">
            {currentUser.role === 'super_admin' && (
              <span className="text-xs font-bold font-display flex items-center gap-1.5 text-slate-900">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                <span>Super Admin Console</span>
              </span>
            )}
            {currentUser.role === 'b2b_partner' && (
              <span className="text-xs font-bold font-display flex items-center gap-1.5 text-slate-900">
                <Briefcase className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                <span>B2B Wholesaler Network</span>
              </span>
            )}
            {currentUser.role === 'staff' && (
              <span className="text-xs font-bold font-display flex items-center gap-1.5 text-slate-900">
                <Users2 className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                <span>Staff: {currentUser.department?.toUpperCase()}</span>
              </span>
            )}
          </div>
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="p-1.5 rounded-[8px] transition cursor-pointer text-slate-400 hover:text-slate-700 hover:bg-slate-200"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Real-time Search / Filter Input */}
      <div className="px-3 pt-3 pb-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" strokeWidth={1.75} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search modules..."
            className="w-full bg-[#f4f5f8] focus:bg-white border border-slate-200 rounded-[8px] pl-8 pr-7 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f] transition-colors font-normal"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear module search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      {/* Structured Categorized Navigation List */}
      <nav className="p-3 space-y-5 flex-1 overflow-y-auto text-xs" aria-label="Admin modules">
        {searchQuery.trim() ? (
          <div className="space-y-1">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-2 block mb-1.5">
              Search Results ({filteredItems.length})
            </span>
            {filteredItems.length === 0 ? (
              <div className="p-4 text-center text-slate-500 text-xs">
                No modules match &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectModule(item.key)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-xs transition-colors duration-150 ease-out text-left cursor-pointer group ${
                      isActive
                        ? 'bg-[#00388f] text-white font-semibold'
                        : 'text-slate-700 font-medium hover:text-slate-900 hover:bg-[#f4f5f8]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-[#00388f]'}`} />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-[6px] tabular-nums ${
                          isActive
                            ? 'bg-white text-[#00388f]'
                            : 'bg-[#f4f5f8] text-slate-700 border border-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          sections.map((sec) => {
            const itemsInSec = filteredItems.filter((i) => i.category === sec.id);
            if (itemsInSec.length === 0) return null;

            return (
              <div key={sec.id} className="space-y-1">
                <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {sec.title}
                </div>

                <div className="space-y-0.5">
                  {itemsInSec.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModule === item.key;

                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleSelectModule(item.key)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-[8px] text-xs transition-colors duration-150 ease-out text-left cursor-pointer group ${
                          isActive
                            ? 'bg-[#00388f] text-white font-semibold'
                            : 'text-slate-700 font-medium hover:text-slate-900 hover:bg-[#f4f5f8]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500 group-hover:text-[#00388f]'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>

                        {item.badge !== undefined && item.badge > 0 && (
                          <span
                            className={`text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded-[6px] tabular-nums ${
                              isActive
                                ? 'bg-white text-[#00388f]'
                                : 'bg-[#f4f5f8] text-slate-700 border border-slate-200'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* 1. Permanent Sticky Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 border-r flex-col shrink-0 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] bg-white border-slate-200">
        {renderSidebarBody(false)}
      </aside>

      {/* 2. Responsive Mobile & Tablet Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45 transition-opacity duration-200"
            onClick={() => setIsMobileSidebarOpen(false)}
            aria-hidden="true"
          />

          <aside
            className="fixed inset-y-0 left-0 w-72 max-w-[85vw] border-r flex flex-col z-50 animate-slideRight bg-white border-slate-200"
            style={{ animationDuration: '200ms' }}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}
    </>
  );
};
