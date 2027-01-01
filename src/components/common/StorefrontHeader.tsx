import React, { useState } from 'react';
import {
  Sparkles,
  Phone,
  Ticket,
  Briefcase,
  ChevronDown,
  Menu,
  X,
  Compass,
  Gift,
  Info,
  Award,
  Mail,
  HelpCircle,
  Building2,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';

export interface StorefrontHeaderProps {
  activeNavTab?: string;
  onNavigateTab: (tab: string) => void;
  onOpenLogin?: () => void;
  onOpenCustomerLogin?: () => void;
  onOpenCustomerPortal?: () => void;
  onOpenRegisterB2B?: () => void;
  onOpenAdminPortal?: () => void;
}

export const StorefrontHeader: React.FC<StorefrontHeaderProps> = ({
  activeNavTab = 'home',
  onNavigateTab,
  onOpenLogin,
  onOpenCustomerLogin,
  onOpenCustomerPortal,
  onOpenRegisterB2B,
  onOpenAdminPortal
}) => {
  const { whiteLabel, headerNavigation, announcementBanner, cmsContact } = useCeleste();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signInDropdownOpen, setSignInDropdownOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const handleNavClick = (tabOrRoute: string) => {
    // If route is 'storefront', route to 'home'
    const cleanRoute = tabOrRoute === 'storefront' ? 'home' : tabOrRoute;
    onNavigateTab(cleanRoute);
    setMobileMenuOpen(false);
  };

  const isTabActive = (route: string) => {
    const clean = route === 'storefront' ? 'home' : route;
    return activeNavTab === clean || (activeNavTab === 'home' && clean === 'home');
  };

  return (
    <>
      {/* 1. TOP UTILITY / ANNOUNCEMENT BANNER */}
      {announcementBanner.enabled && !bannerDismissed ? (
        <div
          className="text-white text-xs py-2 px-4 sm:px-8 border-b border-blue-900/30 transition-all flex items-center justify-between gap-3 shadow-xs"
          style={{ backgroundColor: announcementBanner.bgColor || '#0047b3', color: announcementBanner.textColor || '#ffffff' }}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 truncate">
              {announcementBanner.badge && (
                <span className="bg-white/20 text-white px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0">
                  {announcementBanner.badge}
                </span>
              )}
              <span className="font-medium text-white/95 text-[11px] sm:text-xs truncate">
                {announcementBanner.text}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {announcementBanner.linkText && (
                <button
                  type="button"
                  onClick={() => handleNavClick(announcementBanner.linkRoute || 'experiences')}
                  className="text-white font-bold underline hover:text-blue-100 text-[11px] sm:text-xs cursor-pointer"
                >
                  {announcementBanner.linkText} →
                </button>
              )}
              {announcementBanner.dismissible && (
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="text-white/80 hover:text-white p-0.5 rounded cursor-pointer"
                  title="Dismiss banner"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#0047b3] text-white text-xs py-2 px-3 sm:px-8 border-b border-blue-900/30">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2 text-[11px] sm:text-xs min-w-0 flex-1">
              <span className="font-medium text-white/95 truncate block">
                {cmsContact.berthLocation || 'Dubai Harbour Marina, Slip 14 Gate 1, Dubai, UAE'}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11px] sm:text-xs font-medium shrink-0">
              <a
                href={`tel:${cmsContact.supportPhone || '+971559323853'}`}
                className="text-white hover:text-blue-100 transition whitespace-nowrap"
              >
                <span className="hidden min-[380px]:inline">Call: </span>
                {cmsContact.supportPhone || '+971 55 932 3853'}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 2. MAIN CONSUMER HEADER */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Brand Name */}
          <div
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer min-w-0"
            onClick={() => handleNavClick('home')}
          >
            {Boolean(whiteLabel.logoUrl && whiteLabel.logoUrl.trim()) ? (
              <img
                src={whiteLabel.logoUrl}
                alt={whiteLabel.portalName || 'Celeste Holidays'}
                className="h-9 object-contain shrink-0"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="w-9 h-9 rounded-[8px] bg-[#0047b3] flex items-center justify-center text-white font-bold text-sm shrink-0">
                CH
              </div>
            )}
            <div className="min-w-0">
              <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#0047b3] block leading-tight font-display truncate">
                {whiteLabel.portalName || 'Celeste Holidays'}
              </span>
              <span className="text-[11px] font-medium text-slate-600 block truncate">
                Dubai Marina & Harbour
              </span>
            </div>
          </div>

          {/* Dynamic Navigation Links (Admin CMS Configurable) */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold text-slate-700">
            {headerNavigation
              .filter((item) => item.visible)
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((item) => {
                const active = isTabActive(item.route);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className={`transition-colors cursor-pointer py-1.5 flex items-center gap-1.5 whitespace-nowrap border-b-2 ${
                      active
                        ? 'text-[#0047b3] font-bold border-[#0047b3]'
                        : 'border-transparent text-slate-700 hover:text-[#0047b3]'
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}
          </nav>

          {/* Right Action Zone */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Direct Guest Booking Tracking */}
            <button
              type="button"
              onClick={() => {
                if (onOpenCustomerPortal) {
                  onOpenCustomerPortal();
                } else {
                  window.location.hash = '#/user/portal';
                }
              }}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer border bg-white hover:bg-[#e8f0fe] text-slate-800 hover:text-[#0047b3] border-slate-300 whitespace-nowrap"
              title="My Bookings & Digital Tickets"
            >
              <Ticket className="w-4 h-4 text-[#0047b3]" />
              <span>Bookings</span>
            </button>

            {/* Travel Agency Wholesaler Link */}
            <button
              type="button"
              onClick={() => {
                if (onOpenLogin) {
                  onOpenLogin();
                } else {
                  window.location.hash = '#/login/b2b';
                }
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer border bg-white hover:bg-[#e8f0fe] text-slate-800 hover:text-[#0047b3] border-slate-300 whitespace-nowrap"
              title="B2B Travel Agent Portal"
            >
              <Briefcase className="w-4 h-4 text-[#0047b3]" />
              <span>Partners</span>
            </button>

            {/* Login Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSignInDropdownOpen(!signInDropdownOpen)}
                className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2 min-h-[40px] rounded-[8px] text-[13px] font-semibold transition-colors cursor-pointer border bg-[#0047b3] hover:bg-[#003b99] text-white border-[#0047b3] whitespace-nowrap shadow-xs"
              >
                <span className="text-white">Login</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-white transition-transform ${
                    signInDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {signInDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white border border-slate-200 rounded-[12px] m3-elevation-2 p-2 z-50 text-xs animate-fadeIn"
                  onMouseLeave={() => setSignInDropdownOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100">
                    <span className="text-[11px] font-medium text-slate-500 block">
                      Choose Your Portal
                    </span>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSignInDropdownOpen(false);
                        if (onOpenCustomerLogin) onOpenCustomerLogin();
                        else window.location.hash = '#/login/user';
                      }}
                      className="w-full p-2.5 rounded-[8px] hover:bg-[#f4f5f8] text-left transition flex flex-col cursor-pointer"
                    >
                      <span className="font-medium text-slate-900">Guest Sign In</span>
                      <span className="text-[11px] text-slate-500">
                        View bookings, dates & PDF tickets
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignInDropdownOpen(false);
                        if (onOpenLogin) onOpenLogin();
                        else window.location.hash = '#/login/b2b';
                      }}
                      className="w-full p-2.5 rounded-xl hover:bg-blue-50/70 text-left transition flex flex-col cursor-pointer"
                    >
                      <span className="font-semibold text-slate-900">
                        B2B Travel Agent Portal
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Wholesale rates & credit line
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignInDropdownOpen(false);
                        if (onOpenRegisterB2B) onOpenRegisterB2B();
                        else window.location.hash = '#/register/b2b';
                      }}
                      className="w-full p-2.5 rounded-xl hover:bg-blue-50/70 text-left transition flex flex-col cursor-pointer"
                    >
                      <span className="font-semibold text-[#0047b3]">
                        + Apply for B2B Agency Account
                      </span>
                      <span className="text-[11px] text-slate-500">
                        DTCM registration & wholesale access
                      </span>
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => {
                        setSignInDropdownOpen(false);
                        if (onOpenAdminPortal) onOpenAdminPortal();
                        else window.location.hash = '#/login/admin';
                      }}
                      className="w-full p-2 rounded-xl text-left text-slate-600 hover:text-[#0047b3] hover:bg-slate-50 transition flex items-center justify-between cursor-pointer font-medium"
                    >
                      <span>Operations / Admin Console</span>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0047b3]" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-lg animate-fadeIn text-xs">
            <div className="grid grid-cols-2 gap-2 font-semibold">
              {headerNavigation
                .filter((item) => item.visible)
                .sort((a, b) => a.sortOrder - b.sortOrder)
                .map((item) => {
                  const active =
                    activeNavTab === item.route ||
                    (item.route === 'experiences' && activeNavTab === 'product') ||
                    (item.route === 'home' && activeNavTab === '');
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.route)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        active
                          ? 'bg-blue-50 border-[#0047b3] text-[#0047b3] font-bold shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:text-[#0047b3]'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenCustomerPortal) onOpenCustomerPortal();
                  else window.location.hash = '#/user/portal';
                }}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-slate-800 font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#0047b3]" />
                  <span>My Bookings & QR Boarding Passes</span>
                </span>
                <span className="text-[10px] text-slate-400">Guest</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenLogin) onOpenLogin();
                  else window.location.hash = '#/login/b2b';
                }}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-slate-800 font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#0047b3]" />
                  <span>B2B Travel Agent Portal</span>
                </span>
                <span className="text-[10px] text-slate-400">Wholesale</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenRegisterB2B) onOpenRegisterB2B();
                  else window.location.hash = '#/register/b2b';
                }}
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-slate-800 font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#0047b3]" />
                  <span>Register Travel Agency</span>
                </span>
                <span className="text-[10px] text-slate-400">Apply</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (onOpenAdminPortal) onOpenAdminPortal();
                  else window.location.hash = '#/login/admin';
                }}
                className="w-full p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-left text-[#0047b3] font-semibold flex items-center justify-between cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0047b3]" />
                  <span>Operations & Admin Console</span>
                </span>
                <span className="text-[10px] text-[#0047b3] font-mono">Staff</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
};
