import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  Users,
  Briefcase,
  Globe2,
  FileCheck2,
  Plus,
  RefreshCw,
  CalendarCheck2,
  Search,
  Share2,
  Calculator,
  ArrowUpRight,
  Compass,
  MessageSquare,
  Building2
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { ModuleKey } from '../../types';
import {
  DashboardDateRangePicker,
  DateRangeSelection,
  formatLocalIsoDate,
  resolveDateRangePreset
} from '../common/DashboardDateRangePicker';
import {
  getStaffRoleDisplayLabel,
  isFinancialRestrictedUser,
  isReadOnlyManifestUser
} from '../../utils/tableAllocation';

interface DashboardViewProps {
  onOpenCreateProduct: () => void;
  onOpenNewReservation: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenCreateProduct,
  onOpenNewReservation
}) => {
  const {
    reservations,
    holidayHomeBookings,
    products,
    b2bPartners,
    accountingTransactions,
    otaIntegrations,
    inventory,
    setActiveModule,
    currentUser,
    currentPartner,
    syncOTAChannels,
    isSyncingOTA
  } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const hideFinancials = isFinancialRestrictedUser(currentUser);
  const isReadOnlyManifest = isReadOnlyManifestUser(currentUser);

  const canAccess = (moduleKey: ModuleKey) =>
    currentUser?.role === 'super_admin' || Boolean(currentUser?.allowedModules.includes(moduleKey));

  const [dateRange, setDateRange] = useState<DateRangeSelection>(() =>
    resolveDateRangePreset('30d')
  );

  const quickStats = useMemo(() => {
    const now = new Date();
    const todayLocalIso = formatLocalIsoDate(now);
    const currentMonthKey = todayLocalIso.slice(0, 7);
    const currentMonthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const isInSelectedRange = (dateLike?: string): boolean => {
      if (!dateLike) return false;
      const day = dateLike.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
      return day >= dateRange.startDate && day <= dateRange.endDate;
    };

    const activeReservations = reservations.filter(
      (r) => r.manifestStatus !== 'Cancelled' && r.paymentStatus !== 'Refunded'
    );

    const periodReservations = activeReservations
      .filter((r) => isInSelectedRange(r.date) || isInSelectedRange(r.createdAt))
      .sort((a, b) => b.date.localeCompare(a.date));

    const periodHomeBookings = holidayHomeBookings.filter(
      (b) =>
        b.bookingStatus !== 'Cancelled' &&
        (isInSelectedRange(b.checkInDate) || isInSelectedRange(b.bookedAt))
    );

    const periodBookingsCount = periodReservations.length + periodHomeBookings.length;
    const periodGuests =
      periodReservations.reduce((sum, r) => sum + r.totalGuests, 0) +
      periodHomeBookings.reduce(
        (sum, b) => sum + b.guests.adults + b.guests.kids + b.guests.infants,
        0
      );

    const periodCompletedCount = periodReservations.filter(
      (r) => r.manifestStatus === 'Checked In' || r.manifestStatus === 'Completed'
    ).length;

    const totalGuestsAll = activeReservations.reduce((sum, r) => sum + r.totalGuests, 0);

    const syncedRecordIds = new Set<string>();
    let periodLedgerSalesAED = 0;
    let periodLedgerPurchasesAED = 0;
    let periodLedgerReceiptsAED = 0;
    let periodLedgerPaymentsAED = 0;
    let monthlyLedgerSalesAED = 0;

    accountingTransactions.forEach((tx) => {
      if (tx.status === 'Cancelled') return;
      if (isInSelectedRange(tx.date)) {
        if (tx.type === 'sale') periodLedgerSalesAED += tx.totalAED;
        else if (tx.type === 'purchase') periodLedgerPurchasesAED += tx.totalAED;
        else if (tx.type === 'receipt') periodLedgerReceiptsAED += tx.totalAED;
        else if (tx.type === 'payment') periodLedgerPaymentsAED += tx.totalAED;
      }
      if (tx.type === 'sale' && tx.date.startsWith(currentMonthKey)) {
        monthlyLedgerSalesAED += tx.totalAED;
      }
      reservations.forEach((r) => {
        if (tx.description.includes(r.id)) syncedRecordIds.add(r.id);
      });
      holidayHomeBookings.forEach((b) => {
        if (tx.description.includes(b.id)) syncedRecordIds.add(b.id);
      });
    });

    const periodUnsyncedResRevenueAED = periodReservations
      .filter((r) => !syncedRecordIds.has(r.id))
      .reduce((sum, r) => sum + r.financials.netAmountAED, 0);

    const periodUnsyncedHomeRevenueAED = periodHomeBookings
      .filter((b) => !syncedRecordIds.has(b.id))
      .reduce((sum, b) => sum + (b.financials.netPaidAED || b.financials.grossTotalAED), 0);

    const periodRevenueAED =
      periodLedgerSalesAED + periodUnsyncedResRevenueAED + periodUnsyncedHomeRevenueAED;

    const monthlyUnsyncedResRevenueAED = activeReservations
      .filter(
        (r) =>
          !syncedRecordIds.has(r.id) &&
          (r.date.startsWith(currentMonthKey) || r.createdAt.startsWith(currentMonthKey))
      )
      .reduce((sum, r) => sum + r.financials.netAmountAED, 0);

    const monthlyRevenueAED = monthlyLedgerSalesAED + monthlyUnsyncedResRevenueAED;

    const avgBookingAED =
      periodBookingsCount > 0 ? Math.round(periodRevenueAED / periodBookingsCount) : 0;

    const channelSplit = {
      b2c: periodReservations.filter((r) => r.channel.toLowerCase().includes('b2c')).length,
      b2b: periodReservations.filter((r) => Boolean(r.b2bAgentId) || r.channel.toLowerCase().includes('b2b')).length,
      ota: periodReservations.filter(
        (r) =>
          !r.channel.toLowerCase().includes('b2c') &&
          !r.b2bAgentId &&
          !r.channel.toLowerCase().includes('b2b')
      ).length
    };

    const pendingPartners = b2bPartners.filter((p) => p.status === 'pending');
    const approvedPartnersCount = b2bPartners.filter((p) => p.status === 'approved').length;
    const partnersRegisteredInRange = b2bPartners.filter((p) =>
      isInSelectedRange(p.registeredAt)
    ).length;
    const lowStockItems = inventory.filter((i) => i.status !== 'Optimal');

    return {
      todayLocalIso,
      currentMonthLabel,
      periodReservations,
      periodHomeBookings,
      periodBookingsCount,
      periodGuests,
      periodCompletedCount,
      activeReservationsCount: activeReservations.length,
      totalGuestsAll,
      periodRevenueAED,
      periodLedgerPurchasesAED,
      periodNetCashFlowAED: periodLedgerReceiptsAED - periodLedgerPaymentsAED,
      monthlyRevenueAED,
      avgBookingAED,
      channelSplit,
      pendingPartners,
      approvedPartnersCount,
      partnersRegisteredInRange,
      lowStockItems
    };
  }, [
    reservations,
    holidayHomeBookings,
    accountingTransactions,
    b2bPartners,
    inventory,
    dateRange.startDate,
    dateRange.endDate
  ]);

  return (
    <div className="space-y-5 font-sans pb-10">
      {/* 1. Header Banner Surface */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-slate-500 text-xs font-medium block">
              Dubai Harbour Marina · Slip 14 Gate 1
            </span>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight">
              Welcome back, {currentUser?.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              {currentUser?.role === 'super_admin'
                ? 'Central management for luxury cruises, private yacht charters, B2B wholesale partners, and on-page SEO.'
                : currentUser?.role === 'b2b_partner'
                ? `B2B Wholesaler Portal (${currentPartner?.companyName}). Access contracted net rates and manage client reservations.`
                : `Staff Operations Console: ${getStaffRoleDisplayLabel(currentUser?.department)}${
                    hideFinancials ? ' (Guest Details Only)' : ''
                  }.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {currentUser?.role === 'super_admin' && (
              <button
                type="button"
                onClick={onOpenCreateProduct}
                className="px-4 py-2 text-xs font-medium text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Create Product</span>
              </button>
            )}

            {!isReadOnlyManifest && (
              <button
                type="button"
                onClick={onOpenNewReservation}
                className="px-4 py-2 text-xs font-medium text-[#00388f] bg-white hover:bg-[#e8f0fe] border border-[#00388f] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>New Reservation</span>
              </button>
            )}

            {currentUser?.role === 'super_admin' && (
              <button
                type="button"
                disabled={isSyncingOTA}
                onClick={async () => {
                  const res = await syncOTAChannels();
                  if (res.addedCount > 0) {
                    notifySuccess(`OTA channels synced: ${res.addedCount} new reservations imported.`);
                  } else {
                    notifyInfo(res.status || 'All OTA channels are up to date.');
                  }
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-[#00388f] ${isSyncingOTA ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                <span>{isSyncingOTA ? 'Syncing...' : 'Sync OTAs'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. Quick Stats Cards & Date Range Picker */}
      <section aria-labelledby="quick-stats-heading" className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-0.5">
          <div className="space-y-0.5">
            <h2 id="quick-stats-heading" className="text-sm font-display font-bold text-slate-900">
              Quick Stats
            </h2>
            <span className="text-xs text-slate-500 block">
              Showing real-time metrics for {dateRange.label} ({dateRange.startDate} to {dateRange.endDate})
            </span>
          </div>

          <DashboardDateRangePicker value={dateRange} onChange={setDateRange} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Bookings (Filtered by Timeframe) */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  {dateRange.preset === 'today' ? 'Total Bookings Today' : `Total Bookings (${dateRange.label})`}
                </span>
                <CalendarCheck2 className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {quickStats.periodBookingsCount}
              </div>
              <p className="text-xs text-slate-500">
                {quickStats.periodReservations.length} tours · {quickStats.periodHomeBookings.length} stays ·{' '}
                {quickStats.activeReservationsCount} total active
              </p>
            </div>
            {canAccess('reservations') && (
              <button
                type="button"
                onClick={() => setActiveModule('reservations')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline w-fit cursor-pointer"
              >
                <span>Open manifest</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Card 2: Pending B2B Approvals */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">Pending B2B Approvals</span>
                <FileCheck2
                  className={`w-4 h-4 shrink-0 ${
                    quickStats.pendingPartners.length > 0 ? 'text-amber-600' : 'text-[#00388f]'
                  }`}
                  strokeWidth={1.75}
                />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {quickStats.pendingPartners.length}
              </div>
              <p className="text-xs text-slate-500">
                {quickStats.partnersRegisteredInRange} new in timeframe · {quickStats.approvedPartnersCount} approved
              </p>
            </div>
            {canAccess('b2b_approvals') && (
              <button
                type="button"
                onClick={() => setActiveModule('b2b_approvals')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline w-fit cursor-pointer"
              >
                <span>
                  {quickStats.pendingPartners.length > 0 ? 'Review KYC queue' : 'Manage partners'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>

          {/* Card 3: Revenue (Hidden for Table Allocation / Guest Support roles -> Table Plan shortcut) */}
          {hideFinancials ? (
            <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">
                    Deck Capacity &amp; Seating
                  </span>
                  <Compass className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                </div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  195 Seats
                </div>
                <p className="text-xs text-slate-500">
                  Main Deck (85 pax) · Upper Deck (110 pax) · Live floor plan
                </p>
              </div>
              {canAccess('table_management') && (
                <button
                  type="button"
                  onClick={() => setActiveModule('table_management')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline w-fit cursor-pointer"
                >
                  <span>Open table layout</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600">
                    {dateRange.preset === '30d'
                      ? 'Revenue (Last 30 Days)'
                      : dateRange.preset === 'today'
                      ? 'Revenue Today'
                      : dateRange.preset === '7d'
                      ? 'Revenue (Last 7 Days)'
                      : 'Revenue (Custom Range)'}
                  </span>
                  <TrendingUp className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                </div>
                <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  AED {quickStats.periodRevenueAED.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <p className="text-xs text-slate-500">
                  Monthly Revenue: AED{' '}
                  {quickStats.monthlyRevenueAED.toLocaleString(undefined, { maximumFractionDigits: 0 })} · Avg. AED{' '}
                  {quickStats.avgBookingAED.toLocaleString()}
                </p>
              </div>
              {canAccess('accounts_finance') && (
                <button
                  type="button"
                  onClick={() => setActiveModule('accounts_finance')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline w-fit cursor-pointer"
                >
                  <span>View accounts</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}

          {/* Card 4: Guests Served & Fulfillment */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">
                  Guests Served ({dateRange.preset === 'custom' ? 'Range' : dateRange.label})
                </span>
                <Users className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
              </div>
              <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {quickStats.periodGuests}
              </div>
              <p className="text-xs text-slate-500">
                {quickStats.periodCompletedCount} checked in · {products.length} tours ·{' '}
                {quickStats.lowStockItems.length > 0
                  ? `${quickStats.lowStockItems.length} low stock`
                  : 'supplies nominal'}
              </p>
            </div>
            {(canAccess('inventory') || canAccess('categories_products')) && (
              <button
                type="button"
                onClick={() =>
                  setActiveModule(
                    quickStats.lowStockItems.length > 0 && canAccess('inventory')
                      ? 'inventory'
                      : 'categories_products'
                  )
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline w-fit cursor-pointer"
              >
                <span>
                  {quickStats.lowStockItems.length > 0 ? 'Inspect low stock' : 'Manage products'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>

        {/* Period Performance Breakdown Surface */}
        {!hideFinancials && (
          <div className="bg-white border border-slate-200 rounded-[12px] p-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200 text-xs">
              <div className="pt-2 sm:pt-0 lg:pr-4 space-y-0.5">
                <span className="text-slate-500 block">Operating Purchases ({dateRange.label})</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums text-sm block">
                  AED {quickStats.periodLedgerPurchasesAED.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="pt-2 sm:pt-0 lg:px-4 space-y-0.5">
                <span className="text-slate-500 block">Net Operating Margin</span>
                <span
                  className={`font-mono font-semibold tabular-nums text-sm block ${
                    quickStats.periodRevenueAED - quickStats.periodLedgerPurchasesAED >= 0
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  AED{' '}
                  {(quickStats.periodRevenueAED - quickStats.periodLedgerPurchasesAED).toLocaleString(undefined, {
                    maximumFractionDigits: 0
                  })}
                </span>
              </div>

              <div className="pt-2 lg:pt-0 lg:px-4 space-y-0.5">
                <span className="text-slate-500 block">Net Cash Flow (Receipts − Payouts)</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums text-sm block">
                  AED {quickStats.periodNetCashFlowAED.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="pt-2 lg:pt-0 lg:pl-4 space-y-0.5">
                <span className="text-slate-500 block">Channel Mix ({dateRange.label})</span>
                <span className="font-mono font-semibold text-[#00388f] tabular-nums text-sm block">
                  B2C {quickStats.channelSplit.b2c} · OTA {quickStats.channelSplit.ota} · B2B{' '}
                  {quickStats.channelSplit.b2b}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 3. Quick Operations Launchpad (Single Surface, hairline cell grid) */}
      {(() => {
        const quickItems = [
          { module: 'reservations' as const, icon: CalendarCheck2, title: 'Reservations', desc: 'Manifest & Boarding' },
          { module: 'whatsapp_crm' as const, icon: MessageSquare, title: 'WhatsApp CRM', desc: 'Omnichannel Inbox' },
          { module: 'holiday_homes' as const, icon: Building2, title: 'Holiday Homes', desc: 'Residences & Stays' },
          { module: 'accounts_finance' as const, icon: Calculator, title: 'Accounts & Finance', desc: 'Ledger & Invoices' },
          { module: 'events_management' as const, icon: Briefcase, title: 'Event Packages', desc: 'Charters & Catering' },
          { module: 'categories_products' as const, icon: Compass, title: 'Products & Rates', desc: 'Tours & Combos' },
          { module: 'on_page_seo_cms' as const, icon: Search, title: 'SEO & CMS Pages', desc: 'Dynamic Meta-Tags' },
          { module: 'product_embed_generator' as const, icon: Share2, title: 'Widget Generator', desc: 'Embed HTML / JSON' }
        ].filter(
          (item) =>
            currentUser?.role === 'super_admin' ||
            currentUser?.allowedModules.includes(item.module)
        );
        if (quickItems.length === 0) return null;
        return (
          <section className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-3">
            <div className="space-y-0.5 pb-2 border-b border-slate-200">
              <h3 className="font-display font-bold text-sm text-slate-900">Quick Operations</h3>
              <p className="text-xs text-slate-500">Direct links to your authorized operational modules</p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-[8px] overflow-hidden">
              {quickItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.module}
                    type="button"
                    onClick={() => setActiveModule(item.module)}
                    className="bg-white p-3.5 text-left transition-colors duration-150 ease-out hover:bg-[#f4f5f8] cursor-pointer space-y-1.5"
                  >
                    <Icon className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
                    <span className="font-semibold text-xs text-slate-900 block">{item.title}</span>
                    <span className="text-[11px] text-slate-500 block">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* 4. Two Column Section: OTA Channels & B2B Partner Queue (24px gap) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Surface: OTA Channels Status */}
        <section className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="font-display font-bold text-sm text-slate-900">Connected OTA Channels</h3>
            </div>
            {(currentUser?.role === 'super_admin' ||
              currentUser?.allowedModules.includes('ota_channels')) && (
              <button
                type="button"
                onClick={() => setActiveModule('ota_channels')}
                className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
              >
                Manage
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-200 text-xs">
            {otaIntegrations.slice(0, 4).map((ota) => {
              const otaBookings = quickStats.periodReservations.filter(
                (r) => r.channel === ota.name
              );
              const otaRevenueAED = otaBookings.reduce(
                (sum, r) => sum + r.financials.netAmountAED,
                0
              );
              return (
                <div key={ota.id} className="py-2.5 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-slate-900 block">{ota.name}</span>
                    <span className="text-[11px] text-slate-500 block">
                      {ota.syncFrequency} · {ota.latencyMs}ms
                    </span>
                  </div>
                  <div className="text-right space-y-0.5">
                    <span className="text-xs font-semibold text-[#00388f] block">{ota.status}</span>
                    <span className="text-[11px] text-slate-500 font-mono tabular-nums block">
                      {hideFinancials
                        ? `${otaBookings.length} bookings`
                        : `${otaBookings.length} bookings · AED ${otaRevenueAED.toLocaleString()}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Surface: B2B Partner Verification Queue */}
        <section className="lg:col-span-2 bg-white border border-slate-200 rounded-[12px] p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="font-display font-bold text-sm text-slate-900">B2B Partner Verification Queue</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('b2b_approvals')}
              className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-slate-200">
            {b2bPartners.map((partner) => {
              const partnerBookings = quickStats.periodReservations.filter(
                (r) =>
                  r.b2bAgentId === partner.id ||
                  r.channel.toLowerCase().includes(partner.companyName.toLowerCase())
              );
              const partnerRangeAED = partnerBookings.reduce(
                (sum, r) => sum + r.financials.netAmountAED,
                0
              );
              return (
                <div
                  key={partner.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 text-xs sm:text-sm">
                        {partner.companyName}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] bg-[#f4f5f8] text-slate-700 border border-slate-200">
                        {partner.status === 'pending' ? 'KYC Pending' : partner.status}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px]">
                      License: {partner.tradeLicenseNo} · {partnerBookings.length} bookings
                      {!hideFinancials && ` (AED ${partnerRangeAED.toLocaleString()})`} in range
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {!hideFinancials && (
                      <div className="text-right space-y-0.5">
                        <span className="text-[11px] text-slate-500 block">
                          Credit Line
                        </span>
                        <span className="font-semibold text-slate-900 font-mono tabular-nums block">
                          AED {partner.creditLimit.toLocaleString()}
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveModule('b2b_approvals')}
                      className="px-3 py-1.5 bg-white hover:bg-[#f4f5f8] border border-slate-200 text-[#00388f] rounded-[8px] font-semibold text-xs transition-colors duration-150 ease-out cursor-pointer"
                    >
                      Inspect KYC
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 5. Recent Reservations Table Surface (Filtered by Timeframe) */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <div className="space-y-0.5">
            <h3 className="font-display font-bold text-sm text-slate-900">
              Reservations & Manifest Entries ({dateRange.label})
            </h3>
            <p className="text-xs text-slate-500">
              Showing {Math.min(5, quickStats.periodReservations.length)} of{' '}
              {quickStats.periodReservations.length} bookings between {dateRange.startDate} and{' '}
              {dateRange.endDate}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModule('reservations')}
            className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
          >
            Full Manifest
          </button>
        </div>

        {quickStats.periodReservations.length === 0 ? (
          <div className="border border-slate-200 rounded-[8px] bg-[#f4f5f8] p-6 text-center space-y-2.5">
            <p className="text-xs font-medium text-slate-700">
              No tour reservations found for {dateRange.label} ({dateRange.startDate} to {dateRange.endDate}).
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {dateRange.preset !== '30d' && (
                <button
                  type="button"
                  onClick={() => setDateRange(resolveDateRangePreset('30d'))}
                  className="px-3 py-1.5 text-xs font-semibold text-[#00388f] bg-white border border-slate-200 hover:bg-slate-50 rounded-[8px] cursor-pointer"
                >
                  View Last 30 Days
                </button>
              )}
              {!isReadOnlyManifest && (
                <button
                  type="button"
                  onClick={onOpenNewReservation}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] cursor-pointer"
                >
                  Create New Reservation
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-[8px]">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#f4f5f8] border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                  <th className="py-2.5 px-3">Booking ID</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Channel</th>
                  <th className="py-2.5 px-3">Passenger</th>
                  <th className="py-2.5 px-3">Tour / Package</th>
                  <th className="py-2.5 px-3 text-center">Guests</th>
                  {!hideFinancials && <th className="py-2.5 px-3">Net Amount</th>}
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {quickStats.periodReservations.slice(0, 5).map((res) => (
                  <tr key={res.id} className="hover:bg-[#f4f5f8]/60 transition-colors duration-150 ease-out">
                    <td className="py-2.5 px-3 font-semibold text-[#00388f] font-mono">{res.id}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 tabular-nums">{res.date}</td>
                    <td className="py-2.5 px-3 text-slate-600">{res.channel}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-medium text-slate-900 block">{res.customer.name}</span>
                      <span className="text-[11px] text-slate-500">{res.customer.phone}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-medium text-slate-900 block truncate max-w-[200px]">
                        {res.productTitle}
                      </span>
                      <span className="text-[11px] text-slate-500">{res.packageName}</span>
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono tabular-nums">
                      <span className="font-semibold text-slate-900">{res.totalGuests}</span>
                      <span className="text-[11px] text-slate-500 block">
                        {res.pax.adult}A · {res.pax.kid}K
                      </span>
                    </td>
                    {!hideFinancials && (
                      <td className="py-2.5 px-3 font-semibold text-slate-900 font-mono tabular-nums">
                        AED {res.financials.netAmountAED.toFixed(2)}
                      </td>
                    )}
                    <td className="py-2.5 px-3">
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-[6px] border border-slate-200 bg-[#f4f5f8] text-slate-700">
                        {res.manifestStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
