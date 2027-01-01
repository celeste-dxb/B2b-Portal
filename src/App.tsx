import React, { useState, useEffect } from 'react';
import { CelesteProvider, useCeleste } from './context/CelesteContext';
import { NotificationProvider } from './context/NotificationContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/views/DashboardView';
import { ProductsView } from './components/views/ProductsView';
import { HolidayHomesView } from './components/views/HolidayHomesView';
import { InventoryView } from './components/views/InventoryView';
import { ReservationsView } from './components/views/ReservationsView';
import { OTAChannelsView } from './components/views/OTAChannelsView';
import { B2BPartnersView } from './components/views/B2BPartnersView';
import { UserManagementView } from './components/views/UserManagementView';
import { B2BPortalView } from './components/views/B2BPortalView';
import { B2CStorefrontView } from './components/views/B2CStorefrontView';
import { PaymentGatewayView } from './components/views/PaymentGatewayView';
import { DeveloperApiHubView } from './components/views/DeveloperApiHubView';
import { RevenueAnalyticsView } from './components/views/RevenueAnalyticsView';
import { AuditLogsView } from './components/views/AuditLogsView';
import { WhiteLabelSettingsView } from './components/views/WhiteLabelSettingsView';
import { CreateProductModal } from './components/modals/CreateProductModal';
import { NewReservationModal } from './components/modals/NewReservationModal';
import { DocumentViewerModal } from './components/modals/DocumentViewerModal';

// Dedicated Standalone URL Views
import { AdminLoginView } from './components/views/auth/AdminLoginView';
import { StaffLoginView } from './components/views/auth/StaffLoginView';
import { B2BLoginView } from './components/views/auth/B2BLoginView';
import { B2BRegisterView } from './components/views/auth/B2BRegisterView';
import { CustomerLoginView } from './components/views/auth/CustomerLoginView';
import { CustomerRegisterView } from './components/views/auth/CustomerRegisterView';
import { CustomerBookingsPortalView } from './components/views/portal/CustomerBookingsPortalView';
import { ProductDetailsPageView } from './components/views/ProductDetailsPageView';
import { HolidayPackageDetailsPageView } from './components/views/HolidayPackageDetailsPageView';
import { ExperienceCategoriesView } from './components/views/ExperienceCategoriesView';
import { EventsManagementView } from './components/views/EventsManagementView';
import { OnPageSeoCmsView } from './components/views/OnPageSeoCmsView';
import { ProductEmbedGeneratorView } from './components/views/ProductEmbedGeneratorView';
import { AccountsFinanceView } from './components/views/AccountsFinanceView';
import { WhatsAppCRMView } from './components/views/WhatsAppCRMView';
import { TableManagementView } from './components/views/TableManagementView';
import { BokunApiTestView } from './components/views/BokunApiTestView';

import { TravelProduct, B2BPartner } from './types';
import { MaterialGeminiChatbot } from './components/common/MaterialGeminiChatbot';
import { ADMIN_MODULE_META } from './utils/adminNavigation';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ChevronRight } from 'lucide-react';

const MainPortalLayout: React.FC = () => {
  const {
    currentUser,
    activeModule,
    setActiveModule,
    activeRole,
    whiteLabel,
    theme
  } = useCeleste();

  // Hash-based separate URL routing
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.hash.replace(/^#\/?/, '') || 'storefront';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const raw = window.location.hash.replace(/^#\/?/, '') || 'storefront';
      setCurrentRoute(raw);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (path: string) => {
    const clean = path.replace(/^#\/?/, '');
    window.location.hash = `#/${clean}`;
    setCurrentRoute(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Modals state for admin operations
  const [isCreateProductModalOpen, setIsCreateProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<TravelProduct | null>(null);
  const [initialCategoryForCreate, setInitialCategoryForCreate] = useState<string | undefined>(undefined);
  const [isNewReservationModalOpen, setIsNewReservationModalOpen] = useState(false);
  const [selectedProductForReservation, setSelectedProductForReservation] = useState<TravelProduct | undefined>(undefined);
  const [selectedPartnerForKYC, setSelectedPartnerForKYC] = useState<B2BPartner | null>(null);

  const openCreateProduct = (categoryName?: string) => {
    setProductToEdit(null);
    setInitialCategoryForCreate(categoryName);
    setIsCreateProductModalOpen(true);
  };

  const handleOpenReservationWithProduct = (product: TravelProduct) => {
    setSelectedProductForReservation(product);
    setIsNewReservationModalOpen(true);
  };

  const handleOpenDocumentViewer = (partner: B2BPartner) => {
    setSelectedPartnerForKYC(partner);
  };

  // Dynamic Theme Styling applied based on whiteLabel settings
  const fontSizeClass =
    whiteLabel.fontSizeScale === 'compact'
      ? 'text-sm'
      : whiteLabel.fontSizeScale === 'spacious'
      ? 'text-base'
      : 'text-sm';

  // 1. DEDICATED AUTH & REGISTRATION ROUTES (Separate URLs, No Tabs)
  if (currentRoute === 'login/admin') {
    return <AdminLoginView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'login/staff') {
    return <StaffLoginView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'login/b2b') {
    return <B2BLoginView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'register/b2b') {
    return <B2BRegisterView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'login/user') {
    return <CustomerLoginView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'register/user') {
    return <CustomerRegisterView onNavigate={navigateTo} />;
  }

  if (currentRoute === 'user/portal') {
    return <CustomerBookingsPortalView onNavigate={navigateTo} />;
  }

  // 2. DEDICATED PRODUCT DETAILS PAGE (when route starts with 'product/')
  if (currentRoute.startsWith('product/')) {
    const prodId = currentRoute.replace(/^product\//, '');
    return (
      <div
        className={`min-h-screen font-sans selection:bg-[#0047b3] selection:text-white animate-fadeIn ${fontSizeClass} bg-white text-slate-900`}
      >
        <ProductDetailsPageView
          productId={prodId}
          onNavigate={navigateTo}
        />
      </div>
    );
  }

  // 2b. DEDICATED HOLIDAY PACKAGE DETAILS PAGE (when route starts with 'package/' or 'holiday-package/')
  if (currentRoute.startsWith('package/') || currentRoute.startsWith('holiday-package/')) {
    const pkgId = currentRoute.replace(/^(package|holiday-package)\//, '');
    return (
      <div
        className={`min-h-screen font-sans selection:bg-[#0047b3] selection:text-white animate-fadeIn ${fontSizeClass} bg-white text-slate-900`}
      >
        <HolidayPackageDetailsPageView
          packageId={pkgId}
          onNavigate={navigateTo}
        />
      </div>
    );
  }

  // 3. B2C STOREFRONT WEBSITE & PUBLIC PAGES (about, why-us, contact, faqs, experiences, storefront)
  const isStorefrontRoute =
    currentRoute === '' ||
    currentRoute === 'storefront' ||
    currentRoute === 'experiences' ||
    currentRoute === 'events' ||
    currentRoute === 'about' ||
    currentRoute === 'why-us' ||
    currentRoute === 'contact' ||
    currentRoute === 'faqs' ||
    currentRoute === 'privacy-policy' ||
    currentRoute === 'terms-and-conditions' ||
    currentRoute === 'return-policy' ||
    currentRoute.startsWith('page/');

  if (
    (activeModule === 'b2c_storefront' || isStorefrontRoute) &&
    currentRoute !== 'admin' &&
    !currentRoute.startsWith('admin/')
  ) {
    return (
      <div
        className={`min-h-screen font-sans selection:bg-[#0047b3] selection:text-white animate-fadeIn ${fontSizeClass} bg-white text-slate-900`}
      >
        <B2CStorefrontView
          initialRoute={currentRoute}
          onOpenAdminPortal={() => {
            setActiveModule('dashboard');
            navigateTo('admin');
          }}
          onOpenLogin={() => navigateTo('login/b2b')}
          onOpenRegisterB2B={() => navigateTo('register/b2b')}
          onOpenCustomerLogin={() => navigateTo('login/user')}
          onOpenCustomerPortal={() => navigateTo('user/portal')}
          onNavigate={navigateTo}
        />
      </div>
    );
  }

  // 3. BACKEND OPERATIONS & SUPER ADMIN PANEL
  if (!currentUser) {
    return <AdminLoginView onNavigate={navigateTo} />;
  }

  const canAccessActiveModule =
    currentUser.role === 'super_admin' ||
    (activeModule !== 'bokun_api_test' && currentUser.allowedModules.includes(activeModule));
  const effectiveModule = canAccessActiveModule
    ? activeModule
    : currentUser.allowedModules[0] || 'dashboard';

  const effectiveMeta = ADMIN_MODULE_META[effectiveModule] || ADMIN_MODULE_META.dashboard;

  return (
    <div
      className={`min-h-screen flex flex-col font-sans selection:bg-[#00388f] selection:text-white bg-[#f4f5f8] text-slate-900 ${fontSizeClass}`}
    >
      <Navbar onNavigate={navigateTo} />

      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <Sidebar onNavigate={navigateTo} />

        {/* Main Content Viewport */}
        <main
          className="flex-1 overflow-y-auto p-4 sm:p-6 min-w-0 bg-[#f4f5f8]"
          style={
            whiteLabel.adminBgColor && whiteLabel.adminBgColor !== '#f8fafc'
              ? { backgroundColor: whiteLabel.adminBgColor }
              : undefined
          }
        >
          <div
            className={
              effectiveModule === 'table_management' ? 'w-full' : 'max-w-7xl mx-auto'
            }
          >
            {/* Compact Mobile/Tablet Breadcrumb Strip */}
            <nav
              aria-label="Breadcrumb"
              className="xl:hidden mb-4 flex items-center gap-1.5 text-xs text-slate-500 overflow-x-auto whitespace-nowrap pb-1"
            >
              <button
                type="button"
                onClick={() => setActiveModule('dashboard')}
                className="font-medium hover:text-[#00388f] cursor-pointer"
              >
                Console
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{effectiveMeta.sectionTitle}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-900">{effectiveMeta.label}</span>
            </nav>
            {/* If logged in as B2B partner and in catalog mode, show custom B2B wholesale rates */}
            {activeRole === 'b2b_partner' && effectiveModule === 'categories_products' ? (
              <B2BPortalView
                onOpenNewReservationWithProduct={handleOpenReservationWithProduct}
              />
            ) : (
              <>
                {effectiveModule === 'dashboard' && (
                  <DashboardView
                    onOpenCreateProduct={() => openCreateProduct()}
                    onOpenNewReservation={() => {
                      setSelectedProductForReservation(undefined);
                      setIsNewReservationModalOpen(true);
                    }}
                  />
                )}

                {effectiveModule === 'categories_products' && (
                  <ProductsView
                    initialTab="catalog"
                    onOpenCreateProduct={(catName) => openCreateProduct(catName)}
                    onOpenEditProduct={(prod) => {
                      setInitialCategoryForCreate(undefined);
                      setProductToEdit(prod);
                      setIsCreateProductModalOpen(true);
                    }}
                    onOpenNewReservationWithProduct={handleOpenReservationWithProduct}
                  />
                )}

                {effectiveModule === 'packages_pricing' && (
                  <ProductsView
                    initialTab="seasonal_pricing"
                    onOpenCreateProduct={(catName) => openCreateProduct(catName)}
                    onOpenEditProduct={(prod) => {
                      setInitialCategoryForCreate(undefined);
                      setProductToEdit(prod);
                      setIsCreateProductModalOpen(true);
                    }}
                    onOpenNewReservationWithProduct={handleOpenReservationWithProduct}
                  />
                )}

                {effectiveModule === 'experience_categories' && (
                  <ExperienceCategoriesView
                    onOpenCreateProduct={(catName) => openCreateProduct(catName)}
                  />
                )}

                {effectiveModule === 'events_management' && <EventsManagementView />}

                {effectiveModule === 'holiday_homes' && <HolidayHomesView />}

                {effectiveModule === 'inventory' && <InventoryView />}

                {effectiveModule === 'reservations' && (
                  <ReservationsView
                    onOpenNewReservation={() => {
                      setSelectedProductForReservation(undefined);
                      setIsNewReservationModalOpen(true);
                    }}
                  />
                )}

                {effectiveModule === 'table_management' && <TableManagementView />}

                {effectiveModule === 'accounts_finance' && <AccountsFinanceView />}

                {effectiveModule === 'whatsapp_crm' && <WhatsAppCRMView />}

                {effectiveModule === 'revenue_analytics' && <RevenueAnalyticsView />}

                {effectiveModule === 'ota_channels' && <OTAChannelsView />}

                {effectiveModule === 'bokun_api_test' && currentUser.role === 'super_admin' && (
                  <BokunApiTestView />
                )}

                {effectiveModule === 'developer_apis' && <DeveloperApiHubView />}
                {effectiveModule === 'product_embed_generator' && <ProductEmbedGeneratorView />}

                {effectiveModule === 'payment_gateway' && <PaymentGatewayView />}

                {effectiveModule === 'b2b_approvals' && (
                  <B2BPartnersView
                    onOpenDocumentViewer={handleOpenDocumentViewer}
                    onOpenRegisterB2BModal={() => navigateTo('register/b2b')}
                  />
                )}

                {effectiveModule === 'audit_logs' && <AuditLogsView />}

                {effectiveModule === 'white_label' && <WhiteLabelSettingsView />}

                {effectiveModule === 'on_page_seo_cms' && <OnPageSeoCmsView />}

                {effectiveModule === 'user_management' && <UserManagementView />}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Global Modals */}
      <CreateProductModal
        isOpen={isCreateProductModalOpen}
        productToEdit={productToEdit}
        initialCategory={initialCategoryForCreate}
        onClose={() => {
          setIsCreateProductModalOpen(false);
          setProductToEdit(null);
          setInitialCategoryForCreate(undefined);
        }}
      />

      <NewReservationModal
        isOpen={isNewReservationModalOpen}
        onClose={() => setIsNewReservationModalOpen(false)}
        preselectedProduct={selectedProductForReservation}
      />

      <DocumentViewerModal
        partner={selectedPartnerForKYC}
        isOpen={!!selectedPartnerForKYC}
        onClose={() => setSelectedPartnerForKYC(null)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <CelesteProvider>
        <NotificationProvider>
          <MainPortalLayout />
          <MaterialGeminiChatbot />
        </NotificationProvider>
      </CelesteProvider>
    </ErrorBoundary>
  );
}
