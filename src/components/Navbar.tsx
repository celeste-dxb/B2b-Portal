import React, { useState } from 'react';
import {
  Compass,
  Shield,
  Briefcase,
  Users,
  LogOut,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Building2,
  FileCheck,
  Store,
  LayoutDashboard,
  User,
  Ticket,
  ChevronRight,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  MapPin,
  Phone,
  Bell,
  Package,
  Calculator,
  CalendarCheck2
} from 'lucide-react';
import { useCeleste } from '../context/CelesteContext';
import { useNotification } from '../context/NotificationContext';
import { ModuleKey } from '../types';
import { ADMIN_MODULE_META } from '../utils/adminNavigation';
import { getStaffRoleDisplayLabel, isFinancialRestrictedUser } from '../utils/tableAllocation';

interface NavbarProps {
  onNavigate?: (route: string) => void;
  onOpenLoginModal?: () => void;
  onOpenRegisterB2BModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate = (route: string) => { window.location.hash = `#/${route}`; }
}) => {
  const {
    currentUser,
    activeRole,
    currentPartner,
    activeModule,
    setActiveModule,
    loginAs,
    logout,
    resetAllData,
    b2bPartners,
    inventory,
    accountingInvoices,
    reservations,
    whiteLabel,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
  } = useCeleste();

  const { confirm, notifySuccess, notifyInfo } = useNotification();

  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [isDemoSwitcherOpen, setIsDemoSwitcherOpen] = useState(false);
  const [isAuthMenuOpen, setIsAuthMenuOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<string[]>([]);

  const pendingB2B = b2bPartners.filter((p) => p.status === 'pending');
  const pendingB2BCount = pendingB2B.length;

  const canAccess = (mod: ModuleKey) =>
    currentUser?.role === 'super_admin' || Boolean(currentUser?.allowedModules.includes(mod));

  const portalAlerts = [
    ...(canAccess('b2b_approvals')
      ? pendingB2B.map((p) => ({
          id: `kyc-${p.id}`,
          module: 'b2b_approvals' as ModuleKey,
          title: `Pending KYC: ${p.companyName}`,
          subtitle: `License ${p.tradeLicenseNo} awaiting verification`,
          severity: 'warning' as const,
          Icon: FileCheck
        }))
      : []),
    ...(canAccess('inventory')
      ? inventory
          .filter((i) => i.status !== 'Optimal')
          .map((i) => ({
            id: `inv-${i.id}`,
            module: 'inventory' as ModuleKey,
            title: `Low Stock: ${i.name}`,
            subtitle: `${i.currentStock} ${i.unit} remaining (${i.status})`,
            severity: i.status === 'Critical' ? ('error' as const) : ('warning' as const),
            Icon: Package
          }))
      : []),
    ...(canAccess('accounts_finance')
      ? accountingInvoices
          .filter((inv) => inv.status === 'Overdue')
          .map((inv) => ({
            id: `inv-od-${inv.id}`,
            module: 'accounts_finance' as ModuleKey,
            title: `Overdue Invoice ${inv.invoiceNumber}`,
            subtitle: `${inv.partyName} · AED ${(inv.totalAED - inv.paidAmountAED).toLocaleString()} balance`,
            severity: 'error' as const,
            Icon: Calculator
          }))
      : []),
    ...(canAccess('reservations') && !isFinancialRestrictedUser(currentUser)
      ? reservations
          .filter((r) => r.paymentStatus === 'Cash at Dock' && r.manifestStatus !== 'Cancelled')
          .slice(0, 4)
          .map((r) => ({
            id: `res-${r.id}`,
            module: 'reservations' as ModuleKey,
            title: `Dock Payment Due: ${r.customer.name}`,
            subtitle: `${r.productTitle} · ${r.date}`,
            severity: 'info' as const,
            Icon: CalendarCheck2
          }))
      : [])
  ];

  const unreadAlertsCount = portalAlerts.filter((a) => !acknowledgedAlertIds.includes(a.id)).length;
  const currentMeta = ADMIN_MODULE_META[activeModule] || ADMIN_MODULE_META.dashboard;

  return (
    <header className="sticky top-0 z-40 border-b bg-white text-slate-900 border-slate-200">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Left Zone: Brand + Contextual Module Breadcrumb */}
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveModule('dashboard');
                onNavigate('admin');
              }}
              className="flex items-center gap-2.5 cursor-pointer text-left shrink-0"
            >
              {Boolean(whiteLabel.logoUrl && whiteLabel.logoUrl.trim()) ? (
                <img
                  src={whiteLabel.logoUrl}
                  alt="Logo"
                  className="h-8 object-contain rounded-[8px]"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-8 h-8 rounded-[8px] flex items-center justify-center text-white bg-[#00388f] shrink-0">
                  <Compass className="w-4 h-4 text-white" strokeWidth={1.75} />
                </div>
              )}
              <div className="min-w-0">
                <span className="font-bold tracking-tight font-display truncate max-w-[140px] sm:max-w-[200px] text-[#00388f] block text-base leading-tight">
                  {whiteLabel.portalName || 'Celeste Holidays'}
                </span>
                <span className="text-[11px] font-medium text-slate-500 hidden sm:block leading-tight">
                  Operations Console
                </span>
              </div>
            </button>

            {currentUser && (
              <nav
                aria-label="Admin breadcrumb"
                className="hidden xl:flex items-center gap-1.5 pl-4 border-l border-slate-200 text-xs min-w-0"
              >
                <button
                  type="button"
                  onClick={() => setActiveModule('dashboard')}
                  className="text-slate-500 hover:text-[#00388f] font-medium cursor-pointer transition-colors whitespace-nowrap"
                >
                  Console
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-500 whitespace-nowrap">{currentMeta.sectionTitle}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-semibold text-slate-900 truncate">{currentMeta.label}</span>
              </nav>
            )}
          </div>

          {/* Right Header Actions: Storefront + Portal Alerts + Compact Role Switcher + User Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveModule('b2c_storefront');
                onNavigate('storefront');
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 cursor-pointer whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
              <span>Storefront</span>
              <ExternalLink className="w-3 h-3 text-slate-400" strokeWidth={1.75} />
            </button>
            {/* Material UI Notification Center Bell */}
            {currentUser && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsNotificationsOpen(!isNotificationsOpen);
                    setIsDemoSwitcherOpen(false);
                    setIsRoleDropdownOpen(false);
                  }}
                  aria-label="Portal alerts and notifications"
                  className="relative p-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer transition-colors"
                >
                  <Bell className="w-4 h-4 text-slate-700" strokeWidth={1.75} />
                  {unreadAlertsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-[6px] bg-[#00388f] text-white text-[11px] font-medium flex items-center justify-center tabular-nums">
                      {unreadAlertsCount}
                    </span>
                  )}
                </button>

                {isNotificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-[12px] z-50 overflow-hidden text-xs animate-fadeIn">
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="font-medium text-sm text-slate-900 block">
                          Notifications
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {portalAlerts.length === 0
                            ? 'All operational queues clear'
                            : `${unreadAlertsCount} unread · ${portalAlerts.length} active items`}
                        </span>
                      </div>
                      {unreadAlertsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setAcknowledgedAlertIds(portalAlerts.map((a) => a.id));
                            notifyInfo('All alerts marked as read.');
                          }}
                          className="text-[11px] font-medium text-[#00388f] hover:bg-[#e8f0fe] px-2 py-1 rounded-[6px] transition-colors cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {portalAlerts.length === 0 ? (
                        <div className="px-4 py-8 text-center text-slate-500">
                          No active portal alerts at this moment.
                        </div>
                      ) : (
                        portalAlerts.map((alert) => {
                          const Icon = alert.Icon;
                          const isRead = acknowledgedAlertIds.includes(alert.id);
                          return (
                            <button
                              key={alert.id}
                              type="button"
                              onClick={() => {
                                if (!isRead) {
                                  setAcknowledgedAlertIds((prev) => [...prev, alert.id]);
                                }
                                setActiveModule(alert.module);
                                onNavigate('admin');
                                setIsNotificationsOpen(false);
                              }}
                              className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer hover:bg-slate-50 ${
                                isRead ? 'opacity-65' : 'bg-white'
                              }`}
                            >
                              <div
                                className={`w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0 mt-0.5 ${
                                  alert.severity === 'error'
                                    ? 'bg-[#fdeded] text-[#d32f2f]'
                                    : alert.severity === 'warning'
                                    ? 'bg-[#fff8e6] text-[#ed6c02]'
                                    : 'bg-[#e8f0fe] text-[#00388f]'
                                }`}
                              >
                                <Icon className="w-4 h-4" strokeWidth={1.75} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-slate-900 truncate">{alert.title}</p>
                                <p className="text-[11px] text-slate-500 mt-0.5">{alert.subtitle}</p>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Compact Role Switcher Popover */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setIsDemoSwitcherOpen(!isDemoSwitcherOpen);
                  setIsRoleDropdownOpen(false);
                  setIsNotificationsOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer transition-colors"
              >
                {activeRole === 'super_admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00388f]" />
                ) : activeRole === 'b2b_partner' ? (
                  <Briefcase className="w-3.5 h-3.5 text-[#00388f]" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-[#00388f]" />
                )}
                <span>
                  Role:{' '}
                  <strong className="text-slate-900">
                    {activeRole === 'super_admin'
                      ? 'Super Admin'
                      : activeRole === 'b2b_partner'
                      ? 'B2B Partner'
                      : getStaffRoleDisplayLabel(currentUser?.department)}
                  </strong>
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isDemoSwitcherOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-[12px] p-2 z-50 text-xs divide-y divide-slate-200">
                  <div className="px-3 py-2 space-y-0.5">
                    <span className="font-medium text-slate-900 block text-xs">Switch Perspective</span>
                    <span className="text-[11px] text-slate-500 block">
                      Test different user permissions &amp; workflows
                    </span>
                  </div>

                  <div className="pt-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        loginAs('super_admin', 'admin@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        activeRole === 'super_admin'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">Super Administrator</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Full control over all modules
                          </span>
                        </div>
                      </div>
                      {pendingB2BCount > 0 && (
                        <span className="text-[11px] bg-rose-700 text-white px-2 py-0.5 rounded-[4px] font-mono font-semibold">
                          {pendingB2BCount} KYC
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('staff', 'checkin@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        currentUser?.department === 'check_in'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">Check-In Staff</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Layla Al Mansoor · Dock Check-In &amp; QR Boarding
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('staff', 'tables@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        currentUser?.department === 'table_allocation'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">Table Allocation Staff</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Zainab Al-Kuwari · Seating (No Financials)
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('staff', 'support@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        currentUser?.department === 'guest_support'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">Guest Support Staff</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Tariq Al-Hashimi · Guest Care &amp; Tables (No Amounts)
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('staff', 'reservations@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        currentUser?.department === 'reservations'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">Reservations Lead</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Kareem Farouq · Manifest &amp; Seating
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('staff', 'finance@celesteholidays.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        currentUser?.department === 'finance'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">In-House Accountant</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Nadia Al Mansoori · Finance &amp; Corrections
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('b2b_partner', 'agent@emiratesvoyages.com');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        activeRole === 'b2b_partner' && currentPartner?.status === 'approved'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Briefcase className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">B2B Partner (Approved)</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Emirates Voyages LLC · Wholesale Rates
                          </span>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        loginAs('b2b_partner', 'booking@gulfescape.ae');
                        setIsDemoSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer ${
                        activeRole === 'b2b_partner' && currentPartner?.status === 'pending'
                          ? 'bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileCheck className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
                        <div className="space-y-0.5">
                          <span className="block font-semibold">B2B Partner (Pending KYC)</span>
                          <span className="text-[11px] text-slate-500 font-normal block">
                            Gulf Escape · Trade License Pending
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Sidebar Modules Drawer Trigger */}
            {activeModule !== 'b2c_storefront' && (
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
                className="lg:hidden p-2 rounded-[8px] border cursor-pointer flex items-center gap-1.5 text-xs font-semibold bg-white hover:bg-[#f4f5f8] border-slate-200 text-[#00388f] transition-colors duration-150 ease-out"
                aria-label="Toggle modules drawer"
                title="Modules menu"
              >
                <Menu className="w-4 h-4" strokeWidth={1.75} />
                <span className="hidden sm:inline text-xs font-semibold">Modules</span>
              </button>
            )}

            {/* User Profile Menu */}
            {currentUser ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setIsRoleDropdownOpen(!isRoleDropdownOpen);
                    setIsDemoSwitcherOpen(false);
                    setIsNotificationsOpen(false);
                  }}
                  className="flex items-center gap-2 border rounded-[8px] pl-1.5 pr-3 py-1 text-left transition-colors duration-150 ease-out cursor-pointer bg-white hover:bg-[#f4f5f8] border-slate-200 text-slate-900"
                >
                  <div className="w-7 h-7 rounded-[6px] flex items-center justify-center font-semibold text-white text-xs bg-[#00388f]">
                    {currentUser.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="hidden sm:block text-xs">
                    <span className="font-semibold block leading-tight truncate max-w-[120px] text-slate-900">
                      {currentUser.name}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-slate-400" strokeWidth={1.75} />
                </button>

                {isRoleDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 border rounded-[12px] p-2 z-50 text-xs bg-white border-slate-200 text-slate-800 divide-y divide-slate-200">
                    <div className="p-2.5 space-y-0.5">
                      <p className="font-semibold text-slate-900">{currentUser.name}</p>
                      <p className="text-slate-500 font-mono text-[11px] truncate">
                        {currentUser.email}
                      </p>
                      {currentPartner && (
                        <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] space-y-0.5">
                          <span className="text-slate-500 block">
                            Agency: {currentPartner.companyName}
                          </span>
                          <span className="text-[#00388f] font-mono font-semibold block">
                            Tier: {currentPartner.commissionTier} · Credit: AED{' '}
                            {currentPartner.creditLimit.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="py-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsRoleDropdownOpen(false);
                          setActiveModule('b2c_storefront');
                          onNavigate('storefront');
                        }}
                        className="w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-2 cursor-pointer text-slate-700 hover:bg-[#f4f5f8]"
                      >
                        <Store className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <span>View Customer Storefront</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsRoleDropdownOpen(false);
                          onNavigate('user/portal');
                        }}
                        className="w-full text-left px-3 py-2 rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-2 cursor-pointer text-slate-700 hover:bg-[#f4f5f8]"
                      >
                        <Ticket className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                        <span>Guest Bookings & Passes</span>
                      </button>
                    </div>

                    <div className="pt-1 space-y-1">
                      <button
                        type="button"
                        onClick={async () => {
                          setIsRoleDropdownOpen(false);
                          const accepted = await confirm({
                            title: 'Reset portal data?',
                            message:
                              'This restores all products, bookings, accounts, and partner records back to initial defaults.',
                            confirmLabel: 'Reset Data',
                            severity: 'warning'
                          });
                          if (accepted) {
                            resetAllData();
                            notifySuccess('Portal demo data restored to defaults.');
                          }
                        }}
                        className="w-full text-left px-3 py-2 text-slate-600 hover:text-slate-900 hover:bg-[#f4f5f8] rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-2 cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4 text-slate-500" strokeWidth={1.75} />
                        <span>Reset Demo Data</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setIsRoleDropdownOpen(false);
                          onNavigate('login/admin');
                        }}
                        className="w-full text-left px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-[8px] transition-colors duration-150 ease-out flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" strokeWidth={1.75} />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsAuthMenuOpen(!isAuthMenuOpen)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors duration-200 ease-out flex items-center gap-2 cursor-pointer"
                >
                  <Shield className="w-4 h-4" strokeWidth={1.75} />
                  <span>Portals & Login</span>
                  <ChevronDown className="w-4 h-4 text-white" strokeWidth={1.75} />
                </button>

                {isAuthMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-[12px] p-2 z-50 text-xs divide-y divide-slate-200">
                    <div className="px-3 py-2 space-y-0.5">
                      <span className="font-semibold text-[#00388f] block">
                        Dedicated Access Portals
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        Select portal destination
                      </span>
                    </div>

                    <div className="pt-1 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAuthMenuOpen(false);
                          onNavigate('login/admin');
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:text-[#00388f] hover:bg-[#f4f5f8] rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <Shield className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} /> Super Admin Login
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">#/login/admin</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAuthMenuOpen(false);
                          onNavigate('login/b2b');
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:text-[#00388f] hover:bg-[#f4f5f8] rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <Briefcase className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} /> B2B Partner Login
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">#/login/b2b</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAuthMenuOpen(false);
                          onNavigate('register/b2b');
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:text-[#00388f] hover:bg-[#f4f5f8] rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <Building2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} /> B2B Agency Register
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">#/register/b2b</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsAuthMenuOpen(false);
                          onNavigate('login/staff');
                        }}
                        className="w-full text-left px-3 py-2 text-slate-700 hover:text-[#00388f] hover:bg-[#f4f5f8] rounded-[8px] transition-colors duration-150 ease-out flex items-center justify-between cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} /> Staff & Module Login
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">#/login/staff</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Mobile Navigation Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              className="md:hidden p-2 rounded-[8px] bg-white border border-slate-200 text-[#00388f] hover:bg-[#f4f5f8] cursor-pointer transition-colors duration-150 ease-out"
              aria-label="Toggle mobile menu"
            >
              {isMobileNavOpen ? (
                <X className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isMobileNavOpen && (
          <div className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setActiveModule('b2c_storefront');
                  onNavigate('storefront');
                  setIsMobileNavOpen(false);
                }}
                className="p-2.5 rounded-[8px] border text-center font-semibold transition-colors duration-150 ease-out flex items-center justify-center gap-1.5 cursor-pointer bg-[#f4f5f8] text-slate-800 border-slate-200 hover:bg-slate-200"
              >
                <Store className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>B2C Storefront</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveModule('dashboard');
                  onNavigate('admin');
                  setIsMobileNavOpen(false);
                }}
                className="p-2.5 rounded-[8px] border text-center font-semibold transition-colors duration-150 ease-out flex items-center justify-center gap-1.5 cursor-pointer bg-[#00388f] text-white border-[#00388f]"
              >
                <LayoutDashboard className="w-4 h-4" strokeWidth={1.75} />
                <span>Operations Portal</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
