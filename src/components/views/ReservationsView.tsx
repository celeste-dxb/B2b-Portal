import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  CalendarCheck2,
  Search,
  Printer,
  Download,
  Plus,
  Clock,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Users,
  QrCode,
  X,
  ShieldCheck,
  Layers,
  BarChart3,
  CalendarDays,
  LayoutGrid,
  Table2,
  Car,
  Phone,
  Mail,
  CheckCheck,
  RotateCcw,
  Copy,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
  Columns3,
  Check,
  SlidersHorizontal,
  Pencil,
  Lock,
  FileSpreadsheet,
  MessageSquare,
  Send,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { Reservation, TravelProduct, TripScheduleKey, WhatsAppAudienceCohort } from '../../types';
import { BokunSyncModal } from '../common/BokunSyncModal';
import { isBokunImportedReservation } from '../../services/firestoreSync';
import {
  COHORT_OPTIONS,
  filterManifestByCohort,
  resolveTemplateText
} from '../../utils/whatsappTemplates';
import { FareHarbourCalendarPicker } from '../common/FareHarbourCalendarPicker';
import {
  FromDateToDateBar,
  isIsoDateInRange,
  normalizeDateRange
} from '../common/FromDateToDateBar';
import { formatLocalIsoDate, shiftLocalIsoDays } from '../common/DashboardDateRangePicker';
import {
  CRUISE_TRIPS,
  getStaffRoleDisplayLabel,
  getTripSpec,
  isFinancialRestrictedUser,
  isReadOnlyManifestUser,
  resolveTripKeyFromTimeSlot
} from '../../utils/tableAllocation';

interface ReservationsViewProps {
  onOpenNewReservation: () => void;
}

type SortField =
  | 'date_time'
  | 'name'
  | 'package'
  | 'deck'
  | 'pickup_drop'
  | 'status'
  | 'guests'
  | 'amount';

type SortDirection = 'asc' | 'desc';
type DeckFilterValue = 'all' | 'main_deck' | 'upper_deck';
type ManifestQuickFilter = 'all' | 'pending' | 'checked_in' | 'no_show' | 'cancelled' | 'pickup';

const resolveReservationDeck = (
  res: Reservation,
  productMap: Map<string, TravelProduct>
): 'Main Deck' | 'Upper Deck' | 'N/A' => {
  const classifyDeckText = (raw?: string): 'Main Deck' | 'Upper Deck' | null => {
    if (!raw) return null;
    const text = raw.toLowerCase();
    if (
      text.includes('upper') ||
      text.includes('open air') ||
      text.includes('open-air') ||
      text.includes('sky deck') ||
      text.includes('sky lounge') ||
      text.includes('champagne')
    ) {
      return 'Upper Deck';
    }
    if (
      text.includes('main deck') ||
      text.includes('ac main') ||
      text.includes('lower deck') ||
      text.includes('indoor')
    ) {
      return 'Main Deck';
    }
    return null;
  };

  // 1. Explicit deck on reservation
  const directDeck = classifyDeckText(res.deck);
  if (directDeck) return directDeck;

  // 2. Linked product package tier deck definition
  const product = productMap.get(res.productId);
  if (product) {
    const matchedPkg = product.packages.find(
      (pkg) =>
        (res.packageId && pkg.id === res.packageId) ||
        pkg.name.toLowerCase() === res.packageName.toLowerCase()
    );
    const catalogDeck = classifyDeckText(matchedPkg?.deck);
    if (catalogDeck) return catalogDeck;
  }

  // 3. Fallback keyword matching from packageName & tour type
  const pkgDeck = classifyDeckText(res.packageName);
  if (pkgDeck) return pkgDeck;

  const tourAndPkg = `${res.productTitle} ${res.packageName}`.toLowerCase();
  const isCruiseOrYacht =
    tourAndPkg.includes('cruise') ||
    tourAndPkg.includes('yacht') ||
    tourAndPkg.includes('lotus') ||
    tourAndPkg.includes('catamaran') ||
    tourAndPkg.includes('dhow');

  if (isCruiseOrYacht) {
    const pkgLower = res.packageName.toLowerCase();
    if (pkgLower.includes('gold') || pkgLower.includes('vip sky') || pkgLower.includes('lounge')) {
      return 'Upper Deck';
    }
    if (pkgLower.includes('standard') || pkgLower.includes('silver')) {
      return 'Main Deck';
    }
  }

  return 'N/A';
};

const isHotelTransferBooking = (res: Reservation): boolean => {
  const pickup = (res.customer.hotelPickup || '').trim().toLowerCase();
  const dropoff = (res.customer.hotelDropoff || '').trim().toLowerCase();
  const hasPickup = Boolean(pickup) && !pickup.includes('direct berth') && !pickup.includes('direct pier');
  const hasDropoff = Boolean(dropoff) && !dropoff.includes('direct berth') && !dropoff.includes('direct pier');
  return hasPickup || hasDropoff;
};

const getPickAndDropSortKey = (res: Reservation): string => {
  const hasTransfer = isHotelTransferBooking(res);
  if (!hasTransfer) return 'zzz_direct_pier';
  const pickup = (res.customer.hotelPickup || '').trim().toLowerCase();
  const dropoff = (res.customer.hotelDropoff || '').trim().toLowerCase();
  return `aaa_${pickup}_${dropoff}`;
};

export const ReservationsView: React.FC<ReservationsViewProps> = ({ onOpenNewReservation }) => {
  const {
    reservations,
    products,
    updateReservation,
    calculateEffectivePrice,
    toggleManifestCheckIn,
    setManifestStatus,
    cancelReservation,
    whatsappTemplates,
    whatsappDispatchLogs,
    whatsappStatus,
    sendWhatsAppToReservations,
    setActiveModule,
    vesselTables,
    tableAllocations,
    currentUser,
    currentPartner,
    purgeNonBokunData
  } = useCeleste();
  const { notifySuccess, notifyInfo, notifyWarning, notifyError, confirm } = useNotification();
  const [isPurgingNonBokun, setIsPurgingNonBokun] = useState(false);

  const nonBokunBookingsCount = useMemo(
    () => reservations.filter((r) => !isBokunImportedReservation(r)).length,
    [reservations]
  );

  const handlePurgeNonBokun = async () => {
    const ok = await confirm({
      title: 'Delete all non-Bókun products & bookings?',
      message:
        'Remove all products and bookings not imported through the Bókun API from the catalog, manifest, and database?',
      confirmLabel: 'Delete Non-Bókun',
      severity: 'error'
    });
    if (!ok) return;
    setIsPurgingNonBokun(true);
    try {
      const res = await purgeNonBokunData();
      if (res.error) {
        notifyError(res.error);
      } else {
        notifySuccess(
          `Removed ${res.deletedProductsCount} non-Bókun product(s) and ${res.deletedReservationsCount} non-Bókun booking(s).`
        );
      }
    } finally {
      setIsPurgingNonBokun(false);
    }
  };
  const hideFinancials = isFinancialRestrictedUser(currentUser);
  const isReadOnlyManifest = isReadOnlyManifestUser(currentUser);
  const canUseWhatsApp =
    currentUser?.role === 'super_admin' ||
    Boolean(currentUser?.allowedModules.includes('whatsapp_crm'));
  const canUseTableManagement =
    currentUser?.role === 'super_admin' ||
    Boolean(currentUser?.allowedModules.includes('table_management'));

  // Default to 'manifest' right after the date filters, and 'table' as the default manifest layout
  const [viewMode, setViewMode] = useState<'manifest' | 'grid' | 'week' | 'forecast'>('manifest');
  const [manifestLayout, setManifestLayout] = useState<'table' | 'cards'>('table');

  // Date Filter State: default to From–To range showing all recorded dates so bookings are immediately visible,
  // while keeping Single Day and quick presets (Today, Next 7D, Last 30D, All Dates) one click away.
  const [dateFilterMode, setDateFilterMode] = useState<'single' | 'range'>('range');
  const [selectedDate, setSelectedDate] = useState<string>(() => formatLocalIsoDate(new Date()));
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Search, Filter & Sort States
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTripFilter, setSelectedTripFilter] = useState<'all' | TripScheduleKey>('all');
  const [selectedProductFilter, setSelectedProductFilter] = useState<string>('all');
  const [packageFilter, setPackageFilter] = useState<string>('all');
  const [deckFilter, setDeckFilter] = useState<DeckFilterValue>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [manifestQuickFilter, setManifestQuickFilter] = useState<ManifestQuickFilter>('all');
  const [sortField, setSortField] = useState<SortField>('date_time');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  // Modals & FareHarbor Table Controls
  const [viewingVoucher, setViewingVoucher] = useState<Reservation | null>(null);
  const [isPrintSheetOpen, setIsPrintSheetOpen] = useState(false);
  const [isStatusReportOpen, setIsStatusReportOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [amendForm, setAmendForm] = useState<{
    name: string;
    phone: string;
    email: string;
    roomNumber: string;
    date: string;
    timeSlot: string;
    packageId: string;
    packageName: string;
    deck: 'Main Deck' | 'Upper Deck' | 'N/A';
    adult: number;
    kid: number;
    infant: number;
    hotelPickup: string;
    hotelDropoff: string;
    specialRequests: string;
    paymentStatus: Reservation['paymentStatus'];
    netAmountAED: number;
    recalculateFare: boolean;
  } | null>(null);
  const [expandedRowIds, setExpandedRowIds] = useState<Record<string, boolean>>({});
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [isColumnsMenuOpen, setIsColumnsMenuOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    id: true,
    pickupDrop: true,
    notes: true,
    due: true
  });
  const columnsMenuRef = useRef<HTMLDivElement>(null);

  // WhatsApp Business CRM Dispatch Modal State
  const [whatsappModalMode, setWhatsappModalMode] = useState<'closed' | 'single' | 'bulk'>('closed');
  const [whatsappSingleTarget, setWhatsappSingleTarget] = useState<Reservation | null>(null);
  const [whatsappCohortFilter, setWhatsappCohortFilter] = useState<
    'current_manifest' | WhatsAppAudienceCohort
  >('current_manifest');
  const [whatsappTemplateId, setWhatsappTemplateId] = useState<string>(
    () => whatsappTemplates[0]?.id || ''
  );
  const [isDispatchingWhatsApp, setIsDispatchingWhatsApp] = useState(false);
  const [isBokunSyncOpen, setIsBokunSyncOpen] = useState(false);

  const sentWhatsAppBookingIds = useMemo(() => {
    const set = new Set<string>();
    whatsappDispatchLogs.forEach((l) => {
      if (l.status !== 'Failed') set.add(l.reservationId);
    });
    return set;
  }, [whatsappDispatchLogs]);

  const activeWhatsAppTemplate = useMemo(
    () => whatsappTemplates.find((t) => t.id === whatsappTemplateId) || whatsappTemplates[0] || null,
    [whatsappTemplates, whatsappTemplateId]
  );

  const openSingleWhatsAppModal = (res: Reservation) => {
    setWhatsappSingleTarget(res);
    if (res.manifestStatus === 'No Show') {
      const noShowTpl = whatsappTemplates.find((t) => t.recommendedCohort === 'no_show');
      if (noShowTpl) setWhatsappTemplateId(noShowTpl.id);
    } else if (isHotelTransferBooking(res)) {
      const pickupTpl = whatsappTemplates.find((t) => t.recommendedCohort === 'pickup_service');
      if (pickupTpl) setWhatsappTemplateId(pickupTpl.id);
    } else if (whatsappTemplates[0]) {
      setWhatsappTemplateId(whatsappTemplates[0].id);
    }
    setWhatsappModalMode('single');
  };

  const openBulkWhatsAppModal = () => {
    setWhatsappSingleTarget(null);
    setWhatsappCohortFilter('current_manifest');
    if (!whatsappTemplateId && whatsappTemplates[0]) {
      setWhatsappTemplateId(whatsappTemplates[0].id);
    }
    setWhatsappModalMode('bulk');
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        columnsMenuRef.current &&
        !columnsMenuRef.current.contains(event.target as Node)
      ) {
        setIsColumnsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const isB2BUser = currentUser?.role === 'b2b_partner' && currentPartner;

  const productMap = useMemo(() => {
    const map = new Map<string, TravelProduct>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  // Unique Package options drawn from bookings + catalog products (filtered by trip/tour if selected)
  const packageOptions = useMemo(() => {
    const set = new Set<string>();
    reservations.forEach((r) => {
      const matchesTrip =
        selectedTripFilter === 'all' ||
        resolveTripKeyFromTimeSlot(r.timeSlot, r.productTitle, r.packageName) === selectedTripFilter;
      if (matchesTrip && (selectedProductFilter === 'all' || r.productId === selectedProductFilter)) {
        if (r.packageName?.trim()) set.add(r.packageName.trim());
      }
    });
    products.forEach((p) => {
      if (selectedProductFilter === 'all' || p.id === selectedProductFilter) {
        p.packages.forEach((pkg) => {
          if (pkg.name?.trim()) set.add(pkg.name.trim());
        });
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [reservations, products, selectedTripFilter, selectedProductFilter]);

  // Unique Channel options drawn dynamically + standard OTA / Direct / Walk-In channels
  const channelOptions = useMemo(() => {
    const set = new Set<string>([
      'Bókun API',
      'GetYourGuide',
      'Viator',
      'Klook',
      'Direct Customer',
      'B2C Direct Storefront',
      'Celeste Direct',
      'Walk-In',
      'Direct B2B'
    ]);
    reservations.forEach((r) => {
      if (r.channel?.trim()) set.add(r.channel.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [reservations]);

  // Date Navigator Helpers
  const shiftDate = (days: number) => {
    const current = new Date(`${selectedDate}T12:00:00`);
    current.setDate(current.getDate() + days);
    setSelectedDate(formatLocalIsoDate(current));
  };

  const jumpToToday = () => {
    const today = formatLocalIsoDate(new Date());
    setSelectedDate(today);
    setDateFilterMode('single');
  };

  const applyRangePreset = (preset: 'today' | 'next7' | 'last30' | 'all') => {
    const now = new Date();
    const today = formatLocalIsoDate(now);
    setDateFilterMode('range');
    if (preset === 'today') {
      setFromDate(today);
      setToDate(today);
    } else if (preset === 'next7') {
      setFromDate(today);
      setToDate(shiftLocalIsoDays(now, 6));
    } else if (preset === 'last30') {
      setFromDate(shiftLocalIsoDays(now, -29));
      setToDate(today);
    } else {
      setFromDate('');
      setToDate('');
    }
  };

  const normalizedBounds = useMemo(
    () => normalizeDateRange(fromDate, toDate),
    [fromDate, toDate]
  );

  const formattedSelectedDate = useMemo(() => {
    if (dateFilterMode === 'range') {
      if (!normalizedBounds.from && !normalizedBounds.to) return 'All Recorded Dates';
      if (normalizedBounds.from && normalizedBounds.to) {
        return `${normalizedBounds.from} to ${normalizedBounds.to}`;
      }
      if (normalizedBounds.from) return `From ${normalizedBounds.from}`;
      return `Through ${normalizedBounds.to}`;
    }
    const d = new Date(`${selectedDate}T12:00:00`);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }, [dateFilterMode, normalizedBounds, selectedDate]);

  const activeDateSlug = useMemo(() => {
    if (dateFilterMode === 'single') return selectedDate;
    if (!normalizedBounds.from && !normalizedBounds.to) return 'all-dates';
    return `${normalizedBounds.from || 'start'}_to_${normalizedBounds.to || 'end'}`;
  }, [dateFilterMode, normalizedBounds, selectedDate]);

  const isTodaySelected =
    dateFilterMode === 'single' && selectedDate === formatLocalIsoDate(new Date());

  // 1. Base role + date-range filtered reservations (used for counts & quick status tabs)
  const dateScopedReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (isB2BUser && r.b2bAgentId !== currentPartner.id) return false;
      if (dateFilterMode === 'single') {
        return r.date === selectedDate;
      }
      return isIsoDateInRange(r.date, normalizedBounds.from, normalizedBounds.to);
    });
  }, [reservations, isB2BUser, currentPartner, dateFilterMode, selectedDate, normalizedBounds]);

  // Unified Trip Schedule Tabs: Combine all Bókun, GYG, Klook, Viator, OTA, Direct & Walk-In bookings into Brunch, Sunset & Dinner
  const tripTabData = useMemo(() => {
    const buckets: Record<
      TripScheduleKey,
      { bookingsCount: number; paxCount: number; checkedInCount: number }
    > = {
      brunch: { bookingsCount: 0, paxCount: 0, checkedInCount: 0 },
      sunset: { bookingsCount: 0, paxCount: 0, checkedInCount: 0 },
      dinner: { bookingsCount: 0, paxCount: 0, checkedInCount: 0 }
    };

    let totalPax = 0;
    dateScopedReservations.forEach((r) => {
      totalPax += r.totalGuests;
      const tripKey = resolveTripKeyFromTimeSlot(r.timeSlot, r.productTitle, r.packageName);
      buckets[tripKey].bookingsCount += 1;
      buckets[tripKey].paxCount += r.totalGuests;
      if (r.manifestStatus === 'Checked In' || r.manifestStatus === 'Completed') {
        buckets[tripKey].checkedInCount += 1;
      }
    });

    const tabs = CRUISE_TRIPS.map((trip) => ({
      key: trip.key,
      label: trip.label.replace(' Trip', ''),
      fullLabel: trip.label,
      timeRange: trip.timeRange,
      ...buckets[trip.key]
    }));

    return {
      totalBookings: dateScopedReservations.length,
      totalPax,
      tabs
    };
  }, [dateScopedReservations]);

  // 2. Apply Search, Trip, Tour, Package, Deck, and Channel filters (before Quick Status tab)
  const filteredReservations = useMemo(() => {
    return dateScopedReservations.filter((r) => {
      if (selectedTripFilter !== 'all') {
        const tripKey = resolveTripKeyFromTimeSlot(r.timeSlot, r.productTitle, r.packageName);
        if (tripKey !== selectedTripFilter) return false;
      }
      if (selectedProductFilter !== 'all' && r.productId !== selectedProductFilter) return false;
      if (channelFilter !== 'all' && r.channel !== channelFilter) return false;

      // Package Filter (supports tier groups + exact package names)
      if (packageFilter !== 'all') {
        const pkgLower = (r.packageName || '').toLowerCase();
        if (packageFilter === 'tier:standard') {
          if (!pkgLower.includes('standard')) return false;
        } else if (packageFilter === 'tier:silver') {
          if (!pkgLower.includes('silver')) return false;
        } else if (packageFilter === 'tier:gold') {
          if (!pkgLower.includes('gold') && !pkgLower.includes('vip') && !pkgLower.includes('royal')) return false;
        } else if (pkgLower !== packageFilter.toLowerCase()) {
          return false;
        }
      }

      // Deck Filter (Main Deck vs Upper Deck)
      if (deckFilter !== 'all') {
        const resolvedDeck = resolveReservationDeck(r, productMap);
        if (deckFilter === 'main_deck' && resolvedDeck !== 'Main Deck') return false;
        if (deckFilter === 'upper_deck' && resolvedDeck !== 'Upper Deck') return false;
      }

      // Search across passenger, ref, OTA ref, phone, tour, package, pickup, drop-off
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const fields = [
          r.customer.name,
          r.id,
          r.otaBookingRef || '',
          r.customer.phone,
          r.productTitle,
          r.packageName,
          r.channel || '',
          r.customer.hotelPickup || '',
          r.customer.hotelDropoff || ''
        ];
        if (!fields.some((f) => f.toLowerCase().includes(q))) return false;
      }

      return true;
    });
  }, [
    dateScopedReservations,
    selectedTripFilter,
    selectedProductFilter,
    channelFilter,
    packageFilter,
    deckFilter,
    searchTerm,
    productMap
  ]);

  // 3. Apply Quick Status Filter & Sorting for Manifest Table / Cards
  const manifestReservations = useMemo(() => {
    const quickFiltered = filteredReservations.filter((r) => {
      if (manifestQuickFilter === 'checked_in') return r.manifestStatus === 'Checked In';
      if (manifestQuickFilter === 'no_show') return r.manifestStatus === 'No Show';
      if (manifestQuickFilter === 'cancelled') return r.manifestStatus === 'Cancelled';
      if (manifestQuickFilter === 'pending') return r.manifestStatus === 'Confirmed';
      if (manifestQuickFilter === 'pickup') return isHotelTransferBooking(r);
      return true;
    });

    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...quickFiltered].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name':
          cmp = a.customer.name.localeCompare(b.customer.name);
          break;
        case 'package':
          cmp = a.packageName.localeCompare(b.packageName);
          if (cmp === 0) cmp = a.productTitle.localeCompare(b.productTitle);
          break;
        case 'deck': {
          const deckA = resolveReservationDeck(a, productMap);
          const deckB = resolveReservationDeck(b, productMap);
          cmp = deckA.localeCompare(deckB);
          if (cmp === 0) cmp = a.packageName.localeCompare(b.packageName);
          break;
        }
        case 'pickup_drop':
          cmp = getPickAndDropSortKey(a).localeCompare(getPickAndDropSortKey(b));
          break;
        case 'status':
          cmp = a.manifestStatus.localeCompare(b.manifestStatus);
          break;
        case 'guests':
          cmp = a.totalGuests - b.totalGuests;
          break;
        case 'amount':
          cmp = hideFinancials
            ? a.date.localeCompare(b.date)
            : a.financials.netAmountAED - b.financials.netAmountAED;
          break;
        case 'date_time':
        default: {
          const dCmp = a.date.localeCompare(b.date);
          cmp = dCmp !== 0 ? dCmp : a.timeSlot.localeCompare(b.timeSlot);
          break;
        }
      }
      if (cmp === 0) {
        return a.id.localeCompare(b.id) * dir;
      }
      return cmp * dir;
    });
  }, [filteredReservations, manifestQuickFilter, sortField, sortDirection, productMap]);

  const whatsappModalRecipients = useMemo(() => {
    if (whatsappModalMode === 'single' && whatsappSingleTarget) {
      return [whatsappSingleTarget];
    }
    if (whatsappCohortFilter === 'current_manifest') {
      return manifestReservations.filter((r) => r.manifestStatus !== 'Cancelled');
    }
    return filterManifestByCohort(manifestReservations, whatsappCohortFilter);
  }, [whatsappModalMode, whatsappSingleTarget, whatsappCohortFilter, manifestReservations]);

  const handleDispatchWhatsAppFromManifest = async () => {
    if (!activeWhatsAppTemplate) {
      notifyWarning('Please select a WhatsApp Business template.');
      return;
    }
    if (whatsappModalRecipients.length === 0) {
      notifyWarning('No matching guests in this manifest audience.');
      return;
    }
    setIsDispatchingWhatsApp(true);
    const res = await sendWhatsAppToReservations(
      activeWhatsAppTemplate.id,
      whatsappModalRecipients
    );
    setIsDispatchingWhatsApp(false);

    if (!res.ok && res.sentCount === 0) {
      notifyError(res.error || 'WhatsApp dispatch failed.');
      return;
    }
    notifySuccess(
      `Sent "${activeWhatsAppTemplate.displayName}" via WhatsApp Business API to ${res.sentCount} guest${
        res.sentCount === 1 ? '' : 's'
      }.`
    );
    setWhatsappModalMode('closed');
    setWhatsappSingleTarget(null);
  };

  // Comprehensive Status Report breakdown across filteredReservations
  const statusReportSummary = useMemo(() => {
    const bucket = () => ({ count: 0, pax: 0, netAED: 0 });
    const checkedIn = bucket();
    const noShow = bucket();
    const cancelled = bucket();
    const pending = bucket();
    const completed = bucket();
    let totalPaxAll = 0;
    let activeNetAED = 0;

    filteredReservations.forEach((r) => {
      totalPaxAll += r.totalGuests;
      if (r.manifestStatus !== 'Cancelled') {
        activeNetAED += r.financials.netAmountAED;
      }
      const target =
        r.manifestStatus === 'Checked In'
          ? checkedIn
          : r.manifestStatus === 'No Show'
          ? noShow
          : r.manifestStatus === 'Cancelled'
          ? cancelled
          : r.manifestStatus === 'Completed'
          ? completed
          : pending;
      target.count += 1;
      target.pax += r.totalGuests;
      target.netAED += r.financials.netAmountAED;
    });

    return {
      totalBookings: filteredReservations.length,
      totalPaxAll,
      activeNetAED,
      checkedIn,
      noShow,
      cancelled,
      pending,
      completed
    };
  }, [filteredReservations]);

  // Summary metrics aligned with current displayed manifest
  const totalGuestsCount = manifestReservations.reduce((sum, r) => sum + r.totalGuests, 0);
  const checkedInCount = statusReportSummary.checkedIn.count;
  const noShowCount = statusReportSummary.noShow.count;
  const cancelledCount = statusReportSummary.cancelled.count;
  const pendingCount = statusReportSummary.pending.count;
  const boardedGuests = statusReportSummary.checkedIn.pax;
  const boardingPercentage =
    statusReportSummary.totalPaxAll > 0
      ? Math.round((boardedGuests / statusReportSummary.totalPaxAll) * 100)
      : 0;
  const hotelPickupCount = filteredReservations.filter((r) => isHotelTransferBooking(r)).length;

  // FareHarbor Row-0 Totals Summary across current manifest rows
  const manifestTotals = useMemo(() => {
    let adults = 0;
    let children = 0;
    let infants = 0;
    let checkedInPax = 0;
    let notCheckedInPax = 0;
    let noShowPax = 0;
    let cancelledPax = 0;
    let totalDueAED = 0;
    let totalNetAED = 0;
    let transferCount = 0;

    manifestReservations.forEach((r) => {
      adults += r.pax.adult;
      children += r.pax.kid;
      infants += r.pax.infant;

      if (r.manifestStatus === 'Checked In' || r.manifestStatus === 'Completed') {
        checkedInPax += r.totalGuests;
      } else if (r.manifestStatus === 'Confirmed') {
        notCheckedInPax += r.totalGuests;
      } else if (r.manifestStatus === 'No Show') {
        noShowPax += r.totalGuests;
      } else if (r.manifestStatus === 'Cancelled') {
        cancelledPax += r.totalGuests;
      }

      if (r.manifestStatus !== 'Cancelled') {
        totalNetAED += r.financials.netAmountAED;
        if (r.paymentStatus === 'Cash at Dock') {
          totalDueAED += r.financials.netAmountAED;
        }
      }

      if (isHotelTransferBooking(r)) {
        transferCount += 1;
      }
    });

    return {
      adults,
      children,
      infants,
      checkedInPax,
      notCheckedInPax,
      noShowPax,
      cancelledPax,
      totalDueAED,
      totalNetAED,
      transferCount
    };
  }, [manifestReservations]);

  const allRowsExpanded =
    manifestReservations.length > 0 &&
    manifestReservations.every((r) => Boolean(expandedRowIds[r.id]));

  const toggleRowExpanded = (id: string) => {
    setExpandedRowIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleAllRowsExpanded = () => {
    if (allRowsExpanded) {
      setExpandedRowIds({});
    } else {
      const next: Record<string, boolean> = {};
      manifestReservations.forEach((r) => {
        next[r.id] = true;
      });
      setExpandedRowIds(next);
    }
  };

  const activeSecondaryFiltersCount =
    (packageFilter !== 'all' ? 1 : 0) +
    (deckFilter !== 'all' ? 1 : 0) +
    (channelFilter !== 'all' ? 1 : 0) +
    (sortField !== 'date_time' || sortDirection !== 'asc' ? 1 : 0);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    selectedTripFilter !== 'all' ||
    selectedProductFilter !== 'all' ||
    packageFilter !== 'all' ||
    deckFilter !== 'all' ||
    channelFilter !== 'all' ||
    manifestQuickFilter !== 'all';

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedTripFilter('all');
    setSelectedProductFilter('all');
    setPackageFilter('all');
    setDeckFilter('all');
    setChannelFilter('all');
    setManifestQuickFilter('all');
  };

  const handleColumnSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />;
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
    );
  };

  // Booking counts by date for calendar indicator dots
  const bookingCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    reservations.forEach((r) => {
      if (r.date) {
        counts[r.date] = (counts[r.date] || 0) + 1;
      }
    });
    return counts;
  }, [reservations]);

  // Bulk & Individual Manifest Status Reporting Handlers
  const handleCheckInAll = () => {
    if (isReadOnlyManifest) {
      notifyWarning('Table Allocation Staff have read-only access to the guest manifest.');
      return;
    }
    let checked = 0;
    manifestReservations.forEach((r) => {
      if (r.manifestStatus === 'Confirmed') {
        toggleManifestCheckIn(r.id);
        checked += 1;
      }
    });
    if (checked > 0) {
      notifySuccess(`Checked in ${checked} passenger party${checked > 1 ? 's' : ''} (${formattedSelectedDate}).`);
    }
  };

  const handleResetCheckInAll = () => {
    if (isReadOnlyManifest) {
      notifyWarning('Table Allocation Staff have read-only access to the guest manifest.');
      return;
    }
    let resetCount = 0;
    manifestReservations.forEach((r) => {
      if (r.manifestStatus === 'Checked In') {
        toggleManifestCheckIn(r.id);
        resetCount += 1;
      }
    });
    if (resetCount > 0) {
      notifyInfo(`Reset check-in status for ${resetCount} booking${resetCount > 1 ? 's' : ''}.`);
    }
  };

  const getStatusSelectClasses = (status: Reservation['manifestStatus']): string => {
    switch (status) {
      case 'Checked In':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:border-emerald-400';
      case 'No Show':
        return 'bg-amber-50 text-amber-800 border-amber-300 hover:border-amber-400';
      case 'Cancelled':
        return 'bg-rose-50 text-rose-800 border-rose-300 hover:border-rose-400';
      case 'Completed':
        return 'bg-blue-50 text-[#00388f] border-blue-200 hover:border-blue-300';
      case 'Confirmed':
      default:
        return 'bg-white text-slate-800 border-slate-300 hover:border-[#00388f]';
    }
  };

  const handleStatusChange = async (
    res: Reservation,
    nextStatus: Reservation['manifestStatus']
  ) => {
    if (isReadOnlyManifest) {
      notifyWarning('Table Allocation Staff cannot modify manifest attendance status.');
      return;
    }
    if (nextStatus === res.manifestStatus) return;

    if (nextStatus === 'Cancelled') {
      const ok = await confirm({
        title: 'Cancel reservation?',
        message: `Mark booking ${res.id} for ${res.customer.name} (${res.productTitle}) as Cancelled?`,
        confirmLabel: 'Mark Cancelled',
        cancelLabel: 'Keep booking',
        severity: 'error'
      });
      if (!ok) return;
      cancelReservation(res.id);
      notifyWarning(`Reservation ${res.id} marked as Cancelled.`);
      return;
    }

    setManifestStatus(res.id, nextStatus);
    if (nextStatus === 'Checked In' || nextStatus === 'Completed') {
      notifySuccess(`${res.customer.name} (${res.id}) marked as ${nextStatus}.`);
    } else if (nextStatus === 'No Show') {
      notifyWarning(`${res.customer.name} (${res.id}) reported as No Show.`);
    } else {
      notifyInfo(`${res.customer.name} (${res.id}) status updated to ${nextStatus}.`);
    }
  };

  // Business Rule: Only current (today) or future departures may be amended. Past/backdated bookings are locked.
  const todayIso = formatLocalIsoDate(new Date());
  const isReservationEditable = (res: Reservation): boolean =>
    !isReadOnlyManifest && (res.date || '').slice(0, 10) >= todayIso;

  const openAmendmentModal = (res: Reservation) => {
    if (isReadOnlyManifest) {
      notifyWarning('Table Allocation Staff cannot amend reservations.');
      return;
    }
    if (!isReservationEditable(res)) {
      notifyWarning(
        `Booking ${res.id} (${res.date}) is a past departure and cannot be amended.`
      );
      return;
    }

    const linkedProduct = productMap.get(res.productId);
    const matchedPkg = linkedProduct?.packages.find(
      (p) =>
        (res.packageId && p.id === res.packageId) ||
        p.name.toLowerCase() === res.packageName.toLowerCase()
    );
    const resolvedDeck = resolveReservationDeck(res, productMap);

    setEditingReservation(res);
    setAmendForm({
      name: res.customer.name,
      phone: res.customer.phone,
      email: res.customer.email,
      roomNumber: res.customer.roomNumber || '',
      date: res.date,
      timeSlot: res.timeSlot,
      packageId: matchedPkg?.id || res.packageId || '',
      packageName: matchedPkg?.name || res.packageName,
      deck: resolvedDeck,
      adult: res.pax.adult,
      kid: res.pax.kid,
      infant: res.pax.infant,
      hotelPickup: res.customer.hotelPickup || '',
      hotelDropoff: res.customer.hotelDropoff || '',
      specialRequests: res.customer.specialRequests || '',
      paymentStatus: res.paymentStatus,
      netAmountAED: res.financials.netAmountAED,
      recalculateFare: false
    });
  };

  const computeAmendedFareBreakdown = () => {
    if (!editingReservation || !amendForm) {
      return { grossAED: 0, discountAED: 0, commissionAED: 0, netAED: 0 };
    }

    const linkedProduct = productMap.get(editingReservation.productId);
    const selectedPkg = linkedProduct?.packages.find(
      (p) =>
        (amendForm.packageId && p.id === amendForm.packageId) ||
        p.name.toLowerCase() === amendForm.packageName.toLowerCase()
    );

    if (amendForm.recalculateFare && linkedProduct && selectedPkg) {
      const eff = calculateEffectivePrice(linkedProduct, selectedPkg, amendForm.date);
      const grossAED = Math.round(
        eff.adult * amendForm.adult + eff.kid * amendForm.kid + eff.infant * amendForm.infant
      );
      const b2bDiscountRate =
        editingReservation.channel === 'Direct B2B' && selectedPkg.b2bDiscountPercent > 0
          ? selectedPkg.b2bDiscountPercent / 100
          : 0;
      const discountAED = Math.round(grossAED * b2bDiscountRate);
      const origGross = editingReservation.financials.grossAmountAED;
      const commissionRatio =
        origGross > 0 ? editingReservation.financials.commissionAED / origGross : 0;
      const commissionAED = Math.round(grossAED * commissionRatio);
      const netAED = Math.max(0, grossAED - discountAED - commissionAED);
      return { grossAED, discountAED, commissionAED, netAED };
    }

    const manualNet = Math.max(0, Number(amendForm.netAmountAED) || 0);
    return {
      grossAED: Math.max(manualNet, editingReservation.financials.grossAmountAED),
      discountAED: editingReservation.financials.b2bDiscountAED,
      commissionAED: editingReservation.financials.commissionAED,
      netAED: manualNet
    };
  };

  const handleSaveAmendment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReservation || !amendForm || isReadOnlyManifest) return;

    if (!isReservationEditable(editingReservation)) {
      notifyError('Past or backdated reservations cannot be amended.');
      setEditingReservation(null);
      setAmendForm(null);
      return;
    }

    if (!amendForm.date || amendForm.date.slice(0, 10) < todayIso) {
      notifyError(`Departure date cannot be backdated before ${todayIso}.`);
      return;
    }

    if (!amendForm.name.trim() || !amendForm.phone.trim()) {
      notifyError('Passenger name and contact phone are required.');
      return;
    }

    const totalGuests = amendForm.adult + amendForm.kid + amendForm.infant;
    if (totalGuests <= 0) {
      notifyError('Reservation must include at least 1 passenger.');
      return;
    }

    const linkedProduct = productMap.get(editingReservation.productId);
    const minAdultsRequired = linkedProduct?.agePolicy?.adultCompulsory
      ? linkedProduct.agePolicy.minAdults || 1
      : 0;
    if (minAdultsRequired > 0 && amendForm.adult < minAdultsRequired) {
      notifyError(
        `This excursion requires at least ${minAdultsRequired} adult passenger${
          minAdultsRequired > 1 ? 's' : ''
        }.`
      );
      return;
    }

    const fare = computeAmendedFareBreakdown();
    const ok = updateReservation(editingReservation.id, {
      date: amendForm.date,
      timeSlot: amendForm.timeSlot.trim() || editingReservation.timeSlot,
      packageId: amendForm.packageId || editingReservation.packageId,
      packageName: amendForm.packageName.trim() || editingReservation.packageName,
      deck: amendForm.deck === 'N/A' ? undefined : amendForm.deck,
      pax: {
        adult: amendForm.adult,
        kid: amendForm.kid,
        infant: amendForm.infant
      },
      totalGuests,
      customer: {
        ...editingReservation.customer,
        name: amendForm.name.trim(),
        phone: amendForm.phone.trim(),
        email: amendForm.email.trim(),
        roomNumber: amendForm.roomNumber.trim() || undefined,
        hotelPickup: amendForm.hotelPickup.trim() || undefined,
        hotelDropoff: amendForm.hotelDropoff.trim() || undefined,
        specialRequests: amendForm.specialRequests.trim() || undefined
      },
      paymentStatus: hideFinancials ? editingReservation.paymentStatus : amendForm.paymentStatus,
      financials: hideFinancials
        ? editingReservation.financials
        : {
            grossAmountAED: fare.grossAED,
            b2bDiscountAED: fare.discountAED,
            commissionAED: fare.commissionAED,
            netAmountAED: fare.netAED
          },
      isCustomManualPrice: hideFinancials
        ? editingReservation.isCustomManualPrice
        : !amendForm.recalculateFare && fare.netAED !== editingReservation.financials.netAmountAED
        ? true
        : editingReservation.isCustomManualPrice
    });

    if (!ok) {
      notifyError('Amendment blocked: only current or future bookings can be modified.');
      return;
    }

    notifySuccess(
      `Amended reservation ${editingReservation.id} for ${amendForm.name.trim()} (${amendForm.date}).`
    );
    setEditingReservation(null);
    setAmendForm(null);
  };

  const copyBookingId = (id: string) => {
    navigator.clipboard?.writeText(id);
    notifyInfo(`Booking reference ${id} copied to clipboard.`);
  };

  // Daily Departures Grid grouping
  const departuresGrouped = useMemo(() => {
    const map = new Map<
      string,
      {
        product: TravelProduct;
        timeSlot: string;
        capacity: number;
        bookings: Reservation[];
        totalPax: number;
        totalRevenue: number;
      }
    >();

    filteredReservations.forEach((r) => {
      const prod =
        productMap.get(r.productId) ||
        ({
          id: r.productId,
          title: r.productTitle,
          category: 'Excursion',
          duration: '2 Hours',
          location: 'Dubai Marina',
          packages: []
        } as unknown as TravelProduct);

      const key = `${r.productId}-${r.timeSlot}`;
      if (!map.has(key)) {
        const capacity = prod.packages?.[0]?.maxOccupancy || 35;
        map.set(key, {
          product: prod,
          timeSlot: r.timeSlot,
          capacity,
          bookings: [],
          totalPax: 0,
          totalRevenue: 0
        });
      }

      const item = map.get(key)!;
      item.bookings.push(r);
      item.totalPax += r.totalGuests;
      item.totalRevenue += r.financials.netAmountAED;
    });

    products.slice(0, 8).forEach((p) => {
      const defaultSlots = ['12:30 PM – 02:00 PM', '05:00 PM – 06:30 PM', '08:30 PM – 10:30 PM'];
      const slot = defaultSlots[p.title.length % defaultSlots.length];
      const key = `${p.id}-${slot}`;
      if (!map.has(key)) {
        const capacity = p.packages?.[0]?.maxOccupancy || 30;
        map.set(key, {
          product: p,
          timeSlot: slot,
          capacity,
          bookings: [],
          totalPax: 0,
          totalRevenue: 0
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
  }, [filteredReservations, products, productMap]);

  // 7-Day Week Calendar computation
  const weekDays = useMemo(() => {
    const list: Array<{
      date: string;
      dayName: string;
      formatted: string;
      isToday: boolean;
      isSelected: boolean;
      reservationsCount: number;
      guestsCount: number;
      revenueAED: number;
    }> = [];

    const base = new Date(`${selectedDate}T12:00:00`);
    const dayOfWeek = base.getDay();
    const distanceToMonday = (dayOfWeek + 6) % 7;
    const monday = new Date(base);
    monday.setDate(base.getDate() - distanceToMonday);
    const todayStr = formatLocalIsoDate(new Date());

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dStr = formatLocalIsoDate(d);
      const dayBookings = reservations.filter((r) => r.date === dStr);
      const totalGuests = dayBookings.reduce((sum, r) => sum + r.totalGuests, 0);
      const revenue = dayBookings.reduce((sum, r) => sum + r.financials.netAmountAED, 0);

      list.push({
        date: dStr,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        formatted: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        isToday: dStr === todayStr,
        isSelected: dStr === selectedDate,
        reservationsCount: dayBookings.length,
        guestsCount: totalGuests,
        revenueAED: revenue
      });
    }

    return list;
  }, [selectedDate, reservations]);

  // CSV Manifest Export (respects active filters & sort order, includes No Show / Cancelled / Checked In statuses)
  const handleExportCSV = () => {
    const exportList = manifestReservations;
    const headers = hideFinancials
      ? 'Booking ID,OTA Ref,Channel,Passenger Name,Phone,Email,Tour Item,Package Tier,Deck,Date,Time Slot,Adults,Kids,Infants,Total Guests,Manifest Status,Reported Time,Pickup Location,Drop-Off Location\n'
      : 'Booking ID,OTA Ref,Channel,Passenger Name,Phone,Email,Tour Item,Package Tier,Deck,Date,Time Slot,Adults,Kids,Infants,Total Guests,Net AED,Custom Price,Manifest Status,Reported Time,Pickup Location,Drop-Off Location\n';
    const esc = (val: string | undefined) => `"${(val || '').replace(/"/g, '""')}"`;
    const rows = exportList
      .map((r) => {
        const deck = resolveReservationDeck(r, productMap);
        const dropOff =
          r.customer.hotelDropoff ||
          (isHotelTransferBooking(r) ? r.customer.hotelPickup : 'Direct Pier');
        const reportedAt = r.statusReportedAt || r.checkedInAt || '';
        if (hideFinancials) {
          return `${esc(r.id)},${esc(r.otaBookingRef)},${esc(r.channel)},${esc(r.customer.name)},${esc(r.customer.phone)},${esc(r.customer.email)},${esc(r.productTitle)},${esc(r.packageName)},${esc(deck)},${esc(r.date)},${esc(r.timeSlot)},${r.pax.adult},${r.pax.kid},${r.pax.infant},${r.totalGuests},${esc(r.manifestStatus)},${esc(reportedAt)},${esc(r.customer.hotelPickup || 'Direct Pier')},${esc(dropOff)}`;
        }
        return `${esc(r.id)},${esc(r.otaBookingRef)},${esc(r.channel)},${esc(r.customer.name)},${esc(r.customer.phone)},${esc(r.customer.email)},${esc(r.productTitle)},${esc(r.packageName)},${esc(deck)},${esc(r.date)},${esc(r.timeSlot)},${r.pax.adult},${r.pax.kid},${r.pax.infant},${r.totalGuests},${r.financials.netAmountAED},${esc(r.isCustomManualPrice ? 'YES' : 'NO')},${esc(r.manifestStatus)},${esc(reportedAt)},${esc(r.customer.hotelPickup || 'Direct Pier')},${esc(dropOff)}`;
      })
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const statusSlug = manifestQuickFilter === 'all' ? 'manifest' : manifestQuickFilter;
    link.setAttribute('download', `celeste-${statusSlug}-${activeDateSlug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(
      `Exported ${exportList.length} manifest record${exportList.length === 1 ? '' : 's'} (${formattedSelectedDate}).`
    );
  };

  // Dedicated Status Summary CSV Export (No Show, Cancelled, Checked In breakdown + detail)
  const handleExportStatusSummaryCSV = () => {
    const esc = (val: string | undefined) => `"${(val || '').replace(/"/g, '""')}"`;
    const summaryHeaders = hideFinancials
      ? 'Status Category,Bookings Count,Total Passengers\n'
      : 'Status Category,Bookings Count,Total Passengers,Net Value AED\n';
    const summaryRows = hideFinancials
      ? [
          `Checked In,${statusReportSummary.checkedIn.count},${statusReportSummary.checkedIn.pax}`,
          `No Show,${statusReportSummary.noShow.count},${statusReportSummary.noShow.pax}`,
          `Cancelled,${statusReportSummary.cancelled.count},${statusReportSummary.cancelled.pax}`,
          `Confirmed (Pending),${statusReportSummary.pending.count},${statusReportSummary.pending.pax}`,
          `Completed,${statusReportSummary.completed.count},${statusReportSummary.completed.pax}`
        ].join('\n')
      : [
          `Checked In,${statusReportSummary.checkedIn.count},${statusReportSummary.checkedIn.pax},${statusReportSummary.checkedIn.netAED}`,
          `No Show,${statusReportSummary.noShow.count},${statusReportSummary.noShow.pax},${statusReportSummary.noShow.netAED}`,
          `Cancelled,${statusReportSummary.cancelled.count},${statusReportSummary.cancelled.pax},${statusReportSummary.cancelled.netAED}`,
          `Confirmed (Pending),${statusReportSummary.pending.count},${statusReportSummary.pending.pax},${statusReportSummary.pending.netAED}`,
          `Completed,${statusReportSummary.completed.count},${statusReportSummary.completed.pax},${statusReportSummary.completed.netAED}`
        ].join('\n');

    const detailHeaders = hideFinancials
      ? '\n\nBooking ID,Passenger Name,Phone,Tour,Package,Deck,Date,Time Slot,Guests,Manifest Status,Reported Time,Pickup,Drop-Off\n'
      : '\n\nBooking ID,Passenger Name,Phone,Tour,Package,Deck,Date,Time Slot,Guests,Net AED,Manifest Status,Reported Time,Pickup,Drop-Off\n';
    const detailRows = filteredReservations
      .map((r) => {
        const deck = resolveReservationDeck(r, productMap);
        const dropOff =
          r.customer.hotelDropoff ||
          (isHotelTransferBooking(r) ? r.customer.hotelPickup : 'Direct Pier');
        if (hideFinancials) {
          return `${esc(r.id)},${esc(r.customer.name)},${esc(r.customer.phone)},${esc(r.productTitle)},${esc(r.packageName)},${esc(deck)},${esc(r.date)},${esc(r.timeSlot)},${r.totalGuests},${esc(r.manifestStatus)},${esc(r.statusReportedAt || r.checkedInAt || '')},${esc(r.customer.hotelPickup || 'Direct Pier')},${esc(dropOff)}`;
        }
        return `${esc(r.id)},${esc(r.customer.name)},${esc(r.customer.phone)},${esc(r.productTitle)},${esc(r.packageName)},${esc(deck)},${esc(r.date)},${esc(r.timeSlot)},${r.totalGuests},${r.financials.netAmountAED},${esc(r.manifestStatus)},${esc(r.statusReportedAt || r.checkedInAt || '')},${esc(r.customer.hotelPickup || 'Direct Pier')},${esc(dropOff)}`;
      })
      .join('\n');

    const blob = new Blob([summaryHeaders + summaryRows + detailHeaders + detailRows], {
      type: 'text/csv;charset=utf-8;'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste-status-report-${activeDateSlug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Downloaded No Show, Cancelled & Checked In report (${formattedSelectedDate}).`);
  };

  return (
    <div className="space-y-4 animate-fadeIn font-sans">
      {/* 1. COMPACT PAGE HEADER */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-[#00388f] uppercase tracking-wider">
              Reservations &amp; Manifest
            </span>
            {currentUser?.role === 'staff' && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#eef3fb] border border-[#00388f]/20 text-[#00388f]">
                {getStaffRoleDisplayLabel(currentUser.department)}
                {isReadOnlyManifest
                  ? ' · Read-Only Guest Manifest (Amounts Hidden)'
                  : hideFinancials
                  ? ' · Guest Details View Only'
                  : ''}
              </span>
            )}
          </div>
          <h1 className="text-lg sm:text-2xl font-bold text-slate-900 tracking-tight">
            Passenger Manifest
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          {currentUser?.role === 'super_admin' && (
            <>
              <button
                type="button"
                onClick={() => setIsBokunSyncOpen(true)}
                className="px-3 py-2 min-h-[40px] text-xs font-semibold text-[#00388f] bg-[#eef3fb] hover:bg-blue-100 rounded-[8px] transition-colors border border-[#00388f]/25 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Pull Bókun</span>
              </button>

              {nonBokunBookingsCount > 0 && (
                <button
                  type="button"
                  disabled={isPurgingNonBokun}
                  onClick={handlePurgeNonBokun}
                  className="px-3 py-2 min-h-[40px] text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-[8px] transition-colors border border-rose-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                  <span>
                    {isPurgingNonBokun
                      ? 'Deleting...'
                      : `Delete Non-Bókun (${nonBokunBookingsCount})`}
                  </span>
                </button>
              )}
            </>
          )}

          {canUseTableManagement && (
            <button
              type="button"
              onClick={() => setActiveModule('table_management')}
              className="px-3 py-2 min-h-[40px] text-xs font-semibold text-[#00388f] bg-[#eef3fb] hover:bg-blue-100 rounded-[8px] transition-colors border border-[#00388f]/25 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5 text-[#00388f]" />
              <span>Deck Table Plan</span>
            </button>
          )}

          {canUseWhatsApp && (
            <button
              type="button"
              onClick={() => setActiveModule('whatsapp_crm')}
              className="px-3 py-2 min-h-[40px] text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-[8px] transition-colors border border-emerald-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
              <span>WhatsApp CRM</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsStatusReportOpen(true)}
            className="px-3 py-2 min-h-[40px] text-xs font-semibold text-[#00388f] bg-[#e8f0fe] hover:bg-blue-100 rounded-[8px] transition-colors border border-[#00388f]/25 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Status Report</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 rounded-[8px] transition-colors border border-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPrintSheetOpen(true)}
            className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 rounded-[8px] transition-colors border border-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-slate-500" />
            <span>Print</span>
          </button>

          {!isReadOnlyManifest && (
            <button
              type="button"
              onClick={onOpenNewReservation}
              className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002d73] rounded-[8px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Book</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. DATES FILTERS & VIEW SWITCHER (MANIFEST FOLLOWS DIRECTLY BELOW) */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          {/* Date Mode + Range / Single Date Controls */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div
              role="group"
              aria-label="Date filter mode"
              className="inline-flex items-center p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] gap-1 text-xs shrink-0"
            >
              <button
                type="button"
                onClick={() => setDateFilterMode('range')}
                className={`px-3 py-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  dateFilterMode === 'range'
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                From – To Dates
              </button>
              <button
                type="button"
                onClick={() => setDateFilterMode('single')}
                className={`px-3 py-1.5 rounded-[6px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  dateFilterMode === 'single'
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                Single Day
              </button>
            </div>

            {dateFilterMode === 'single' ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => shiftDate(-1)}
                  className="p-2 min-h-[38px] rounded-[8px] bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 transition cursor-pointer"
                  title="Previous Day"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <FareHarbourCalendarPicker
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  bookingCountsByDate={bookingCountsByDate}
                />

                <button
                  type="button"
                  onClick={() => shiftDate(1)}
                  className="p-2 min-h-[38px] rounded-[8px] bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 transition cursor-pointer"
                  title="Next Day"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {!isTodaySelected && (
                  <button
                    type="button"
                    onClick={jumpToToday}
                    className="px-3 py-1.5 min-h-[38px] rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 border border-[#00388f]/25 text-[#00388f] text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    Today
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <FromDateToDateBar
                  fromDate={fromDate}
                  toDate={toDate}
                  onFromDateChange={setFromDate}
                  onToDateChange={setToDate}
                  onClear={() => applyRangePreset('all')}
                />
                <div className="flex flex-wrap items-center gap-1 text-xs">
                  <button
                    type="button"
                    onClick={() => applyRangePreset('all')}
                    className={`px-2.5 py-1.5 rounded-[6px] border font-medium cursor-pointer whitespace-nowrap ${
                      !fromDate && !toDate
                        ? 'bg-[#e8f0fe] border-[#00388f]/30 text-[#00388f]'
                        : 'border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700'
                    }`}
                  >
                    All Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRangePreset('today')}
                    className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRangePreset('next7')}
                    className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                  >
                    Next 7D
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRangePreset('last30')}
                    className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 font-medium cursor-pointer whitespace-nowrap"
                  >
                    Last 30D
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* View Switcher Tabs (Manifest First & Default) */}
          <div className="flex items-center bg-[#f4f5f8] p-1 rounded-[8px] border border-slate-200 text-xs overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('manifest')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                viewMode === 'manifest'
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarCheck2 className="w-3.5 h-3.5" />
              <span>Manifest ({manifestReservations.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-medium transition cursor-pointer whitespace-nowrap ${
                viewMode === 'grid'
                  ? 'bg-[#00388f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Daily Grid</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-medium transition cursor-pointer whitespace-nowrap ${
                viewMode === 'week'
                  ? 'bg-[#00388f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>7-Day Week</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('forecast')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-medium transition cursor-pointer whitespace-nowrap ${
                viewMode === 'forecast'
                  ? 'bg-[#00388f] text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Channels</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. MANIFEST SECTION — PLACED DIRECTLY AFTER THE DATES FILTERS */}
      {viewMode === 'manifest' && (
        <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
          {/* Unified Cruise Trip Schedule Tabs (Brunch · Sunset · Dinner across all OTAs, Bókun & Direct) */}
          <div className="border-b border-slate-200 bg-white">
            <div
              role="tablist"
              aria-label="Filter manifest by cruise trip timing"
              className="flex items-stretch overflow-x-auto px-2 sm:px-4 gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedTripFilter === 'all'}
                onClick={() => {
                  setSelectedTripFilter('all');
                  setSelectedProductFilter('all');
                  setPackageFilter('all');
                }}
                className={`px-3.5 py-2.5 text-xs whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
                  selectedTripFilter === 'all'
                    ? 'border-[#00388f] text-[#00388f] bg-blue-50/40 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="text-left">
                  <div>All Trips</div>
                  <div className="text-[11px] font-mono text-slate-400 font-normal">
                    All OTAs &amp; Direct
                  </div>
                </div>
                <span
                  className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono tabular-nums ${
                    selectedTripFilter === 'all'
                      ? 'bg-[#00388f] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {tripTabData.totalBookings}
                </span>
                {tripTabData.totalPax > 0 && (
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    ({tripTabData.totalPax} pax)
                  </span>
                )}
              </button>

              {tripTabData.tabs.map((tab) => {
                const isActive = selectedTripFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setSelectedTripFilter(tab.key);
                      setSelectedProductFilter('all');
                      setPackageFilter('all');
                    }}
                    title={`${tab.fullLabel} (${tab.timeRange}) — ${tab.bookingsCount} booking${tab.bookingsCount === 1 ? '' : 's'}, ${tab.paxCount} pax`}
                    className={`px-3.5 py-2.5 text-xs whitespace-nowrap inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer shrink-0 ${
                      isActive
                        ? 'border-[#00388f] text-[#00388f] bg-blue-50/40 font-semibold'
                        : tab.bookingsCount === 0
                        ? 'border-transparent text-slate-400 hover:text-slate-700 hover:bg-slate-50 font-medium'
                        : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    <div className="text-left">
                      <div>{tab.label}</div>
                      <div
                        className={`text-[10px] font-mono font-normal ${
                          isActive ? 'text-[#00388f]/80' : 'text-slate-400'
                        }`}
                      >
                        {tab.timeRange}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono tabular-nums ${
                        isActive
                          ? 'bg-[#00388f] text-white'
                          : tab.bookingsCount > 0
                          ? 'bg-slate-100 text-slate-800'
                          : 'bg-slate-100/70 text-slate-400'
                      }`}
                    >
                      {tab.bookingsCount}
                    </span>
                    {tab.paxCount > 0 && (
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        ({tab.paxCount} pax)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clean Departure Summary & Desktop Layout Bar */}
          <div className="bg-[#f8f7f4] border-b border-slate-200 px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {selectedTripFilter !== 'all'
                    ? `${getTripSpec(selectedTripFilter).label} · ${getTripSpec(selectedTripFilter).timeRange}`
                    : selectedProductFilter !== 'all'
                    ? productMap.get(selectedProductFilter)?.title || 'Selected Excursion'
                    : 'All Scheduled Trips (Brunch · Sunset · Dinner)'}
                </h2>
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  · {formattedSelectedDate}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs">
                <span className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold font-mono tabular-nums">
                  {statusReportSummary.totalPaxAll} booked
                </span>
                <span className="text-slate-600 font-mono tabular-nums">
                  {checkedInCount} checked in ({boardingPercentage}%)
                </span>
                {noShowCount > 0 && (
                  <span className="text-amber-700 font-semibold font-mono tabular-nums">
                    {noShowCount} no show
                  </span>
                )}
                {cancelledCount > 0 && (
                  <span className="text-rose-700 font-semibold font-mono tabular-nums">
                    {cancelledCount} cancelled
                  </span>
                )}
                {!hideFinancials && (
                  <span className="text-slate-700 font-semibold font-mono tabular-nums">
                    Net AED {statusReportSummary.activeNetAED.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {manifestReservations.length > 0 && canUseWhatsApp && (
                <button
                  type="button"
                  onClick={openBulkWhatsAppModal}
                  className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Send WhatsApp ({manifestReservations.length})</span>
                </button>
              )}

              {/* Bulk Check-In / Reset (Hidden for Table Allocation read-only role) */}
              {!isReadOnlyManifest && (
                pendingCount > 0 ? (
                  <button
                    type="button"
                    onClick={handleCheckInAll}
                    className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-blue-50 hover:bg-blue-100 text-[#00388f] border border-blue-200 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Check In All ({pendingCount})</span>
                  </button>
                ) : manifestReservations.length > 0 ? (
                  <button
                    type="button"
                    onClick={handleResetCheckInAll}
                    className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-medium transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                ) : null
              )}

              {isReadOnlyManifest && (
                <span className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white border border-slate-200 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Read-Only Manifest</span>
                </span>
              )}

              {/* FareHarbor Columns Selector (Desktop Table) */}
              {manifestLayout === 'table' && (
                <div className="relative hidden md:block" ref={columnsMenuRef}>
                  <button
                    type="button"
                    onClick={() => setIsColumnsMenuOpen((o) => !o)}
                    className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Columns3 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Columns</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </button>

                  {isColumnsMenuOpen && (
                    <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-[8px] z-30 p-2 space-y-1">
                      <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Manifest Columns
                      </div>
                      {(
                        [
                          { key: 'id', label: 'Booking ID & Date/Slot' },
                          { key: 'pickupDrop', label: 'Pickup and Drop-off Service' },
                          { key: 'notes', label: 'Channel, Deck & Notes' },
                          ...(!hideFinancials
                            ? [{ key: 'due' as const, label: 'Due / Net Amount' }]
                            : [])
                        ] as Array<{ key: keyof typeof visibleColumns; label: string }>
                      ).map((col) => {
                        const active = visibleColumns[col.key];
                        return (
                          <button
                            key={col.key}
                            type="button"
                            onClick={() =>
                              setVisibleColumns((prev) => ({
                                ...prev,
                                [col.key]: !prev[col.key]
                              }))
                            }
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[6px] text-xs text-slate-700 hover:bg-slate-50 cursor-pointer text-left"
                          >
                            <span>{col.label}</span>
                            <span
                              className={`w-4 h-4 rounded-[4px] border flex items-center justify-center ${
                                active
                                  ? 'bg-[#00388f] border-[#00388f] text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {active && <Check className="w-3 h-3" />}
                            </span>
                          </button>
                        );
                      })}
                      <div className="pt-1 mt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleColumns({
                              id: true,
                              pickupDrop: true,
                              notes: true,
                              due: true
                            })
                          }
                          className="w-full text-left px-2.5 py-1 text-[11px] font-semibold text-[#00388f] hover:bg-blue-50 rounded-[6px] cursor-pointer"
                        >
                          Show All Columns
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Table (Default) vs Cards Switcher on Tablet/Desktop */}
              <div className="hidden md:inline-flex items-center bg-white p-1 rounded-[8px] border border-slate-200 shrink-0">
                <button
                  type="button"
                  onClick={() => setManifestLayout('table')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestLayout === 'table'
                      ? 'bg-[#00388f] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Table2 className="w-3.5 h-3.5" />
                  <span>Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManifestLayout('cards')}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestLayout === 'cards'
                      ? 'bg-[#00388f] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Cards</span>
                </button>
              </div>
            </div>
          </div>

          {/* Simplified Device-Responsive Search, Filters & Status Bar */}
          <div className="p-3 sm:p-4 border-b border-slate-200 space-y-2.5">
            {/* Search + Mobile Filters Toggle */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search guest, #ID, phone, package, pickup..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search manifest bookings"
                  className="w-full min-h-[40px] bg-white border border-slate-300 rounded-[8px] pl-9 pr-8 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f]"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowFiltersPanel((prev) => !prev)}
                className={`md:hidden min-h-[40px] px-3 py-2 rounded-[8px] border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  showFiltersPanel || activeSecondaryFiltersCount > 0
                    ? 'bg-[#e8f0fe] border-[#00388f]/30 text-[#00388f]'
                    : 'bg-white border-slate-300 text-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeSecondaryFiltersCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-[6px] bg-[#00388f] text-white text-[11px] font-mono leading-none">
                    {activeSecondaryFiltersCount}
                  </span>
                )}
              </button>
            </div>

            {/* Package, Deck, Channel & Sort Controls (Always visible on md+, collapsible on mobile) */}
            <div
              className={`${
                showFiltersPanel ? 'grid' : 'hidden md:grid'
              } grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2`}
            >
              {/* Package Filter */}
              <select
                value={packageFilter}
                onChange={(e) => setPackageFilter(e.target.value)}
                aria-label="Filter by package"
                className="w-full min-w-0 min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-800 outline-none cursor-pointer focus:border-[#00388f]"
              >
                <option value="all">All Packages</option>
                <optgroup label="Package Tiers">
                  <option value="tier:standard">Standard Packages</option>
                  <option value="tier:silver">Silver Packages</option>
                  <option value="tier:gold">Gold / VIP Packages</option>
                </optgroup>
                {packageOptions.length > 0 && (
                  <optgroup label="Specific Packages">
                    {packageOptions.map((pkgName) => (
                      <option key={pkgName} value={pkgName}>
                        {pkgName}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {/* Deck Filter: Main Deck vs Upper Deck */}
              <select
                value={deckFilter}
                onChange={(e) => setDeckFilter(e.target.value as DeckFilterValue)}
                aria-label="Filter by deck"
                className="w-full min-w-0 min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-800 outline-none cursor-pointer focus:border-[#00388f]"
              >
                <option value="all">All Decks</option>
                <option value="main_deck">Main Deck (AC)</option>
                <option value="upper_deck">Upper Deck (Open Air)</option>
              </select>

              {/* Channel Filter */}
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                aria-label="Filter by booking channel"
                className="w-full min-w-0 min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-800 outline-none cursor-pointer focus:border-[#00388f]"
              >
                <option value="all">All Channels</option>
                {channelOptions.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>

              {/* Sort Selector + Direction */}
              <div className="flex items-center gap-1.5 min-w-0">
                <select
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as SortField)}
                  aria-label="Sort manifest by"
                  className="flex-1 min-w-0 min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs text-slate-800 font-medium outline-none cursor-pointer focus:border-[#00388f]"
                >
                  <option value="date_time">Sort: Date &amp; Time</option>
                  <option value="name">Sort: Guest Name</option>
                  <option value="package">Sort: Package</option>
                  <option value="deck">Sort: Deck</option>
                  <option value="pickup_drop">Sort: Pick &amp; Drop</option>
                  <option value="status">Sort: Status</option>
                  <option value="guests">Sort: Guests</option>
                  {!hideFinancials && <option value="amount">Sort: Due / Net</option>}
                </select>

                <button
                  type="button"
                  onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  title={`Currently ${sortDirection === 'asc' ? 'Ascending' : 'Descending'} — click to reverse`}
                >
                  {sortDirection === 'asc' ? (
                    <>
                      <ArrowUp className="w-3.5 h-3.5 text-[#00388f]" />
                      <span>Asc</span>
                    </>
                  ) : (
                    <>
                      <ArrowDown className="w-3.5 h-3.5 text-[#00388f]" />
                      <span>Desc</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Status Filter Chips */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] gap-1 text-xs overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('all')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'all'
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  All ({filteredReservations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('pending')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'pending'
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Not Checked In ({pendingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('checked_in')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'checked_in'
                      ? 'bg-white text-emerald-700 border border-emerald-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Checked In ({checkedInCount})
                </button>
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('no_show')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'no_show'
                      ? 'bg-white text-amber-700 border border-amber-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  No Show ({noShowCount})
                </button>
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('cancelled')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'cancelled'
                      ? 'bg-white text-rose-700 border border-rose-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Cancelled ({cancelledCount})
                </button>
                <button
                  type="button"
                  onClick={() => setManifestQuickFilter('pickup')}
                  className={`px-2.5 py-1 rounded-[6px] font-semibold transition cursor-pointer whitespace-nowrap ${
                    manifestQuickFilter === 'pickup'
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Pick &amp; Drop ({hotelPickupCount})
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-2.5 py-1.5 rounded-[8px] text-xs font-semibold text-[#00388f] hover:bg-blue-50 border border-blue-200 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Empty State OR Table View (Default) OR Cards View */}
          {manifestReservations.length === 0 ? (
            <div className="text-center py-14 px-4 space-y-3 bg-slate-50/50">
              <div className="w-12 h-12 rounded-[10px] bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto text-[#00388f]">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {reservations.length === 0
                    ? 'No Bókun bookings imported yet'
                    : 'No bookings match the current manifest filters'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                  {reservations.length === 0
                    ? 'All non-Bókun bookings have been removed. Pull bookings from your Bókun API account to populate the manifest.'
                    : `Showing ${formattedSelectedDate}. Adjust the date range, package, deck, or search query to view reservations.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-3.5 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 transition cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
                {dateFilterMode === 'single' && reservations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => applyRangePreset('all')}
                    className="px-3.5 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-[#00388f] text-xs font-semibold border border-blue-200 transition cursor-pointer"
                  >
                    Show All Dates
                  </button>
                )}
                {currentUser?.role === 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => setIsBokunSyncOpen(true)}
                    className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Pull Bókun Bookings</span>
                  </button>
                )}
                {!isReadOnlyManifest && (
                  <button
                    type="button"
                    onClick={onOpenNewReservation}
                    className={`px-4 py-2 rounded-[8px] text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                      currentUser?.role === 'super_admin'
                        ? 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                        : 'bg-[#00388f] hover:bg-[#002d73] text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>New Reservation</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* AUTOMATIC ZERO-OVERFLOW MOBILE MANIFEST LIST (< 768px) */}
              <div className="md:hidden divide-y divide-slate-200">
                {manifestReservations.map((res) => {
                  const isCheckedIn = res.manifestStatus === 'Checked In';
                  const isNoShow = res.manifestStatus === 'No Show';
                  const isCancelled = res.manifestStatus === 'Cancelled';
                  const isDueOnBoard = res.paymentStatus === 'Cash at Dock' && !isCancelled;
                  const resolvedDeck = resolveReservationDeck(res, productMap);
                  const hasTransfer = isHotelTransferBooking(res);

                  return (
                    <div
                      key={res.id}
                      className={`p-3.5 space-y-2.5 ${
                        isCheckedIn
                          ? 'bg-emerald-50/35'
                          : isNoShow
                          ? 'bg-amber-50/35'
                          : isCancelled
                          ? 'bg-rose-50/30 opacity-85'
                          : 'bg-white'
                      }`}
                    >
                      {/* Header Row: Guest Name + Due/Paid */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-sm leading-snug">
                            {res.customer.name}{' '}
                            <span className="text-xs font-semibold text-slate-600">
                              ({res.packageName})
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                            <span className="text-[#00388f] font-semibold">#{res.id}</span>
                            <span>{res.customer.phone}</span>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          {hideFinancials ? (
                            <span className="inline-block bg-slate-100 text-slate-700 border border-slate-200 font-mono font-bold text-[11px] px-2 py-0.5 rounded-[4px] tabular-nums">
                              {res.totalGuests} Pax
                            </span>
                          ) : isCancelled ? (
                            <span className="text-xs font-mono font-semibold text-rose-700 line-through">
                              AED {res.financials.netAmountAED.toFixed(0)}
                            </span>
                          ) : isDueOnBoard ? (
                            <span className="inline-block bg-[#dc2626] text-white font-mono font-bold text-[11px] px-2 py-0.5 rounded-[4px] tabular-nums">
                              AED {res.financials.netAmountAED.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                              AED {res.financials.netAmountAED.toFixed(0)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Details Row */}
                      <div className="text-xs text-slate-700 space-y-1">
                        {selectedProductFilter === 'all' && (
                          <div className="font-semibold text-slate-800 truncate">
                            {res.productTitle}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono text-slate-600 tabular-nums">
                          <span>
                            {res.date} · {res.timeSlot}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-slate-800">
                            {res.pax.adult}A
                            {res.pax.kid > 0 ? ` · ${res.pax.kid}C` : ''}
                            {res.pax.infant > 0 ? ` · ${res.pax.infant}I` : ''}
                          </span>
                          {resolvedDeck !== 'N/A' && (
                            <>
                              <span>·</span>
                              <span className="font-sans font-semibold text-[#00388f]">
                                {resolvedDeck}
                              </span>
                            </>
                          )}
                        </div>

                        {hasTransfer && (
                          <div className="text-[11px] text-slate-600 flex items-start gap-1.5 pt-0.5">
                            <Car className="w-3.5 h-3.5 text-[#00388f] shrink-0 mt-0.5" />
                            <span className="truncate">
                              Pick: {res.customer.hotelPickup || '—'}
                              {res.customer.hotelDropoff
                                ? ` → Drop: ${res.customer.hotelDropoff}`
                                : ''}
                            </span>
                          </div>
                        )}

                        {res.customer.specialRequests && (
                          <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-[4px] px-2 py-1">
                            {res.customer.specialRequests}
                          </div>
                        )}
                      </div>

                      {/* Touch-Friendly Status (Read-Only Badge for Table Allocation) & Actions */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {isReadOnlyManifest ? (
                          <div
                            className={`flex-1 min-h-[42px] px-3 py-2 rounded-[8px] border text-xs font-semibold inline-flex items-center ${getStatusSelectClasses(
                              res.manifestStatus
                            )}`}
                          >
                            {res.manifestStatus === 'Confirmed' ? 'Not checked in' : res.manifestStatus}
                          </div>
                        ) : (
                          <div className="relative w-full min-[420px]:w-auto min-[420px]:flex-1 min-w-0">
                            <select
                              value={res.manifestStatus}
                              onChange={(e) =>
                                handleStatusChange(
                                  res,
                                  e.target.value as Reservation['manifestStatus']
                                )
                              }
                              aria-label={`Manifest status for ${res.customer.name}`}
                              className={`w-full min-h-[42px] appearance-none pl-3 pr-8 py-2 rounded-[8px] border text-xs font-semibold outline-none cursor-pointer transition-colors ${getStatusSelectClasses(
                                res.manifestStatus
                              )}`}
                            >
                              <option value="Confirmed">Not checked in</option>
                              <option value="Checked In">Checked In</option>
                              <option value="No Show">No Show</option>
                              <option value="Cancelled">Cancelled</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <ChevronDown className="w-4 h-4 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-current opacity-70" />
                          </div>
                        )}

                        {!isReadOnlyManifest && (
                          isReservationEditable(res) ? (
                            <button
                              type="button"
                              onClick={() => openAmendmentModal(res)}
                              className="min-h-[42px] px-3 py-2 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#00388f]/25 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 shrink-0"
                              title="Amend current or future booking"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          ) : (
                            <span
                              className="min-h-[42px] px-2.5 py-2 rounded-[8px] bg-slate-100 text-slate-400 border border-slate-200 text-[11px] font-medium inline-flex items-center gap-1 shrink-0"
                              title="Past booking locked — cannot amend"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Past</span>
                            </span>
                          )
                        )}

                        {canUseWhatsApp && (
                          <button
                            type="button"
                            onClick={() => openSingleWhatsAppModal(res)}
                            className={`min-h-[42px] min-w-[42px] p-2 rounded-[8px] border transition cursor-pointer inline-flex items-center justify-center shrink-0 ${
                              sentWhatsAppBookingIds.has(res.id)
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-white hover:bg-emerald-50 text-emerald-700 border-slate-200'
                            }`}
                            title="Send WhatsApp template message"
                            aria-label={`Send WhatsApp to ${res.customer.name}`}
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setViewingVoucher(res)}
                          className="min-h-[42px] min-w-[42px] p-2 rounded-[8px] bg-white hover:bg-slate-50 text-[#00388f] border border-slate-200 transition cursor-pointer inline-flex items-center justify-center shrink-0"
                          title="Open Digital Boarding Pass"
                          aria-label={`Open boarding pass for ${res.customer.name}`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* DESKTOP & TABLET VIEW (>= 768px): TABLE DEFAULT OR OPTIONAL CARDS */}
              <div className="hidden md:block">
                {manifestLayout === 'table' ? (
                  /* DEFAULT FAREHARBOR-STYLE MANIFEST TABLE VIEW */
                  <div className="w-full overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-[11px] font-semibold text-slate-600">
                    {/* Expand/Collapse Caret Column */}
                    <th className="py-2.5 pl-3 pr-1 w-8">
                      <button
                        type="button"
                        onClick={toggleAllRowsExpanded}
                        className="p-1 rounded-[4px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title={allRowsExpanded ? 'Collapse all rows' : 'Expand all rows'}
                        aria-label={allRowsExpanded ? 'Collapse all rows' : 'Expand all rows'}
                      >
                        {allRowsExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </th>

                    {visibleColumns.id && (
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleColumnSort('date_time')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>ID</span>
                          {renderSortIcon('date_time')}
                        </button>
                      </th>
                    )}

                    <th className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('name')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                      >
                        <span>Contact</span>
                        {renderSortIcon('name')}
                      </button>
                    </th>

                    <th className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('guests')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer tabular-nums"
                      >
                        <span>{totalGuestsCount} total</span>
                        {renderSortIcon('guests')}
                      </button>
                    </th>

                    <th className="py-2.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleColumnSort('status')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer tabular-nums"
                      >
                        <span>{manifestTotals.checkedInPax} checked in</span>
                        {renderSortIcon('status')}
                      </button>
                    </th>

                    {visibleColumns.pickupDrop && (
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleColumnSort('pickup_drop')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Pickup and Drop-off Service</span>
                          {renderSortIcon('pickup_drop')}
                        </button>
                      </th>
                    )}

                    {visibleColumns.notes && (
                      <th className="py-2.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleColumnSort('package')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                        >
                          <span>Channel, Deck &amp; Notes</span>
                          {renderSortIcon('package')}
                        </button>
                      </th>
                    )}

                    {visibleColumns.due && !hideFinancials && (
                      <th className="py-2.5 px-2.5 whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => handleColumnSort('amount')}
                          className="inline-flex items-center justify-end gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                        >
                          <span>Due / Net</span>
                          {renderSortIcon('amount')}
                        </button>
                      </th>
                    )}

                    <th className="py-2.5 pl-2 pr-3 whitespace-nowrap text-right w-24">
                      <span>Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {/* FareHarbor Row-0 Totals Summary Strip */}
                  <tr className="bg-slate-50/90 border-b-2 border-slate-200 text-xs font-semibold text-slate-800 tabular-nums">
                    <td className="py-2.5 pl-3 pr-1 text-slate-400">
                      <span className="inline-block w-3.5" />
                    </td>
                    {visibleColumns.id && (
                      <td className="py-2.5 px-2.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                        TOTALS
                      </td>
                    )}
                    <td className="py-2.5 px-2.5 whitespace-nowrap">
                      {manifestReservations.length} booking{manifestReservations.length === 1 ? '' : 's'}
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap leading-snug">
                      <div>{manifestTotals.adults} Adults</div>
                      {manifestTotals.children > 0 && <div>{manifestTotals.children} Children</div>}
                      {manifestTotals.infants > 0 && <div>{manifestTotals.infants} Infants</div>}
                    </td>
                    <td className="py-2.5 px-2.5 whitespace-nowrap leading-snug text-slate-700">
                      <div>{manifestTotals.notCheckedInPax} not checked in</div>
                      {manifestTotals.noShowPax > 0 && (
                        <div className="text-[11px] text-amber-700">
                          {manifestTotals.noShowPax} no show
                        </div>
                      )}
                      {manifestTotals.cancelledPax > 0 && (
                        <div className="text-[11px] text-rose-700">
                          {manifestTotals.cancelledPax} cancelled
                        </div>
                      )}
                    </td>
                    {visibleColumns.pickupDrop && (
                      <td className="py-2.5 px-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                        {manifestTotals.transferCount > 0
                          ? `${manifestTotals.transferCount} hotel transfer${manifestTotals.transferCount === 1 ? '' : 's'}`
                          : 'Direct Pier only'}
                      </td>
                    )}
                    {visibleColumns.notes && (
                      <td className="py-2.5 px-2.5 text-[11px] text-slate-500">
                        {hideFinancials
                          ? `Guest Manifest · ${manifestTotals.adults + manifestTotals.children + manifestTotals.infants} Total Pax`
                          : `Active Net: AED ${manifestTotals.totalNetAED.toLocaleString()}`}
                      </td>
                    )}
                    {visibleColumns.due && !hideFinancials && (
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {manifestTotals.totalDueAED > 0 ? (
                          <div className="inline-flex flex-col items-end gap-0.5">
                            <span className="inline-block bg-[#dc2626] text-white font-mono font-bold text-[11px] px-2 py-0.5 rounded-[4px] tabular-nums">
                              AED{' '}
                              {manifestTotals.totalDueAED.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                              })}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              Due on board
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono font-bold text-slate-800">
                            AED {manifestTotals.totalNetAED.toLocaleString()}
                          </span>
                        )}
                      </td>
                    )}
                    <td className="py-2.5 pl-2 pr-3" />
                  </tr>

                  {manifestReservations.map((res) => {
                    const isCheckedIn = res.manifestStatus === 'Checked In';
                    const isNoShow = res.manifestStatus === 'No Show';
                    const isCancelled = res.manifestStatus === 'Cancelled';
                    const isDueOnBoard = res.paymentStatus === 'Cash at Dock' && !isCancelled;
                    const isEditable = isReservationEditable(res);
                    const resolvedDeck = resolveReservationDeck(res, productMap);
                    const hasTransfer = isHotelTransferBooking(res);
                    const timestamp = res.statusReportedAt || res.checkedInAt;
                    const isExpanded = Boolean(expandedRowIds[res.id]);

                    const channelUpper = res.channel.toUpperCase();
                    const deckSuffix =
                      resolvedDeck !== 'N/A' ? ` - ${resolvedDeck.toUpperCase()}` : '';
                    const otaPart = res.otaBookingRef ? ` - ${res.otaBookingRef.toUpperCase()}` : '';
                    const operationalNoteLine = `${channelUpper}${otaPart}${deckSuffix}`;
                    const resTableCodes = tableAllocations
                      .filter((a) => a.reservationId === res.id && a.date === res.date)
                      .map((a) => vesselTables.find((t) => t.id === a.tableId)?.code)
                      .filter(Boolean);

                    const visibleColCount =
                      4 +
                      (visibleColumns.id ? 1 : 0) +
                      (visibleColumns.pickupDrop ? 1 : 0) +
                      (visibleColumns.notes ? 1 : 0) +
                      (visibleColumns.due && !hideFinancials ? 1 : 0);

                    return (
                      <React.Fragment key={res.id}>
                        <tr
                          className={`transition-colors hover:bg-slate-50/90 ${
                            isCheckedIn
                              ? 'bg-emerald-50/35'
                              : isNoShow
                              ? 'bg-amber-50/35'
                              : isCancelled
                              ? 'bg-rose-50/30 opacity-80'
                              : 'bg-white'
                          }`}
                        >
                          {/* Expand Caret */}
                          <td className="py-2.5 pl-3 pr-1 align-top">
                            <button
                              type="button"
                              onClick={() => toggleRowExpanded(res.id)}
                              className="p-1 rounded-[4px] text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                              aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                              title={isExpanded ? 'Collapse details' : 'Expand booking details'}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-[#00388f]" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>

                          {/* #ID + Date/Slot */}
                          {visibleColumns.id && (
                            <td className="py-2.5 px-2.5 align-top whitespace-nowrap">
                              <div className="flex items-center gap-1 font-mono text-xs text-slate-700 font-medium">
                                <span>#{res.id}</span>
                                <button
                                  type="button"
                                  onClick={() => copyBookingId(res.id)}
                                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                                  title="Copy booking ID"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums flex items-center gap-1">
                                <span>
                                  {res.date} · {res.timeSlot}
                                </span>
                                {isEditable && (
                                  <span className="px-1.5 py-0.5 rounded-[6px] bg-blue-50 text-[#00388f] text-[11px] font-sans font-semibold">
                                    {res.date === todayIso ? 'Today' : 'Upcoming'}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Contact: Name (PACKAGE) + Phone */}
                          <td className="py-2.5 px-2.5 align-top max-w-[200px]">
                            <button
                              type="button"
                              onClick={() => toggleRowExpanded(res.id)}
                              className="text-left font-bold text-slate-900 hover:text-[#00388f] text-xs cursor-pointer leading-snug break-words"
                            >
                              {res.customer.name}{' '}
                              <span className="font-semibold text-slate-700">
                                ({res.packageName.toUpperCase()})
                              </span>
                            </button>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums flex items-center gap-1.5">
                              <span>{res.customer.phone}</span>
                              {sentWhatsAppBookingIds.has(res.id) && (
                                <span className="font-sans font-semibold text-emerald-700 text-[11px]">
                                  · WA Sent
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Pax Breakdown (Adults / Children / Infants) */}
                          <td className="py-2.5 px-2.5 whitespace-nowrap align-top tabular-nums leading-snug text-slate-800 font-medium">
                            {res.pax.adult > 0 && (
                              <div>
                                {res.pax.adult} {res.pax.adult === 1 ? 'Adult' : 'Adults'}
                              </div>
                            )}
                            {res.pax.kid > 0 && (
                              <div>
                                {res.pax.kid} {res.pax.kid === 1 ? 'Child' : 'Children'}
                              </div>
                            )}
                            {res.pax.infant > 0 && (
                              <div>
                                {res.pax.infant} {res.pax.infant === 1 ? 'Infant' : 'Infants'}
                              </div>
                            )}
                          </td>

                          {/* FareHarbor Manifest Status (Read-Only Badge for Table Allocation) */}
                          <td className="py-2.5 px-2.5 whitespace-nowrap align-top">
                            {isReadOnlyManifest ? (
                              <span
                                className={`inline-flex items-center min-h-[32px] px-2.5 py-1 rounded-[6px] border text-xs font-semibold ${getStatusSelectClasses(
                                  res.manifestStatus
                                )}`}
                              >
                                {res.manifestStatus === 'Confirmed'
                                  ? 'Not checked in'
                                  : res.manifestStatus}
                              </span>
                            ) : (
                              <div className="relative inline-block">
                                <select
                                  value={res.manifestStatus}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      res,
                                      e.target.value as Reservation['manifestStatus']
                                    )
                                  }
                                  aria-label={`Manifest status for ${res.customer.name}`}
                                  className={`min-h-[34px] appearance-none pl-2.5 pr-7 py-1 rounded-[6px] border text-xs font-semibold outline-none cursor-pointer transition-colors ${getStatusSelectClasses(
                                    res.manifestStatus
                                  )}`}
                                >
                                  <option value="Confirmed">Not checked in</option>
                                  <option value="Checked In">Checked In</option>
                                  <option value="No Show">No Show</option>
                                  <option value="Cancelled">Cancelled</option>
                                  <option value="Completed">Completed</option>
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-current opacity-70" />
                              </div>
                            )}
                            {timestamp && (
                              <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                                {timestamp}
                              </div>
                            )}
                          </td>

                          {/* Pickup and Drop-off Service */}
                          {visibleColumns.pickupDrop && (
                            <td className="py-2.5 px-2.5 align-top max-w-[180px]">
                              {hasTransfer ? (
                                <div className="space-y-0.5 text-[11px]">
                                  <div
                                    className="text-slate-800 font-medium truncate"
                                    title={res.customer.hotelPickup}
                                  >
                                    <span className="font-mono font-bold text-[#00388f] uppercase mr-1">
                                      Pick:
                                    </span>
                                    {res.customer.hotelPickup || '—'}
                                  </div>
                                  <div
                                    className="text-slate-600 truncate"
                                    title={res.customer.hotelDropoff || res.customer.hotelPickup}
                                  >
                                    <span className="font-mono font-semibold text-slate-400 uppercase mr-1">
                                      Drop:
                                    </span>
                                    {res.customer.hotelDropoff || res.customer.hotelPickup || '—'}
                                  </div>
                                  {res.customer.roomNumber && (
                                    <div className="text-[11px] text-slate-500 font-mono">
                                      Rm #{res.customer.roomNumber}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-mono">
                                  Direct Pier
                                </span>
                              )}
                            </td>
                          )}

                          {/* Channel, Deck & Notes (FareHarbor operational format) */}
                          {visibleColumns.notes && (
                            <td className="py-2.5 px-2.5 align-top max-w-[230px]">
                              <div className="font-semibold text-slate-800 leading-snug break-words">
                                {operationalNoteLine}
                              </div>
                              {selectedProductFilter === 'all' && (
                                <div className="text-[11px] text-slate-500 truncate mt-0.5" title={res.productTitle}>
                                  {res.productTitle}
                                </div>
                              )}
                              {resolvedDeck !== 'N/A' && !isCancelled && !isNoShow && (
                                <div className="mt-1 flex items-center gap-1.5">
                                  {resTableCodes.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => setActiveModule('table_management')}
                                      className="px-1.5 py-0.5 rounded-[4px] bg-[#eef3fb] border border-[#00388f]/20 text-[#00388f] font-mono text-[11px] font-semibold hover:bg-[#dfe9f8] cursor-pointer"
                                    >
                                      Table: {resTableCodes.join(' + ')}
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setActiveModule('table_management')}
                                      className="px-1.5 py-0.5 rounded-[4px] bg-slate-100 border border-slate-200 text-slate-600 text-[11px] font-medium hover:text-[#00388f] cursor-pointer"
                                    >
                                      Seat Table →
                                    </button>
                                  )}
                                </div>
                              )}
                              {res.customer.specialRequests && (
                                <div className="text-[11px] text-amber-800 bg-amber-50/70 border border-amber-200/80 rounded-[4px] px-1.5 py-0.5 mt-1 leading-snug">
                                  {res.customer.specialRequests}
                                </div>
                              )}
                            </td>
                          )}

                          {/* Due / Net Amount */}
                          {visibleColumns.due && !hideFinancials && (
                            <td className="py-2.5 px-2.5 text-right whitespace-nowrap align-top">
                              {isCancelled ? (
                                <div className="inline-flex flex-col items-end">
                                  <span className="text-[11px] font-semibold text-rose-700 line-through font-mono tabular-nums">
                                    AED {res.financials.netAmountAED.toFixed(2)}
                                  </span>
                                  <span className="text-[11px] text-rose-600">Cancelled</span>
                                </div>
                              ) : isDueOnBoard ? (
                                <div className="inline-flex flex-col items-end">
                                  <span className="inline-block bg-[#dc2626] text-white font-mono font-bold text-[11px] px-2 py-1 rounded-[4px] tabular-nums">
                                    AED {res.financials.netAmountAED.toFixed(2)}
                                  </span>
                                  <span className="text-[11px] text-rose-700 font-medium mt-0.5">
                                    Cash at Dock
                                  </span>
                                </div>
                              ) : (
                                <div className="inline-flex flex-col items-end">
                                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                                    AED {res.financials.netAmountAED.toFixed(2)}
                                  </span>
                                  <span className="text-[11px] text-emerald-700 font-medium mt-0.5">
                                    {res.paymentStatus === 'B2B Credit Line'
                                      ? 'B2B Credit'
                                      : 'Paid Online'}
                                    {res.isCustomManualPrice ? ' · Custom' : ''}
                                  </span>
                                </div>
                              )}
                            </td>
                          )}

                          {/* Right Actions: Edit (Hidden for Table Allocation read-only) + Boarding Pass */}
                          <td className="py-2.5 pl-1.5 pr-3 text-right whitespace-nowrap align-top">
                            <div className="inline-flex items-center gap-1">
                              {!isReadOnlyManifest && (
                                isEditable ? (
                                  <button
                                    type="button"
                                    onClick={() => openAmendmentModal(res)}
                                    className="p-1.5 rounded-[6px] bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#00388f]/25 transition cursor-pointer inline-flex items-center justify-center"
                                    title="Amend current or future booking"
                                    aria-label={`Amend booking ${res.id}`}
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <span
                                    className="p-1.5 rounded-[6px] bg-slate-100 text-slate-400 border border-slate-200 inline-flex items-center justify-center"
                                    title="Past booking — amendments locked"
                                    aria-label={`Booking ${res.id} is in the past and locked`}
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </span>
                                )
                              )}

                              {canUseWhatsApp && (
                                <button
                                  type="button"
                                  onClick={() => openSingleWhatsAppModal(res)}
                                  className={`p-1.5 rounded-[6px] border transition cursor-pointer inline-flex items-center justify-center ${
                                    sentWhatsAppBookingIds.has(res.id)
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                      : 'bg-white hover:bg-emerald-50 text-emerald-700 border-slate-200'
                                  }`}
                                  title="Send WhatsApp template to guest"
                                  aria-label={`Send WhatsApp to ${res.customer.name}`}
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setViewingVoucher(res)}
                                className="p-1.5 rounded-[6px] bg-white hover:bg-slate-100 text-slate-700 hover:text-[#00388f] border border-slate-200 transition cursor-pointer inline-flex items-center justify-center"
                                title="Open Digital Boarding Pass & Details"
                                aria-label={`Open booking details for ${res.customer.name}`}
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expanded Inline Row Detail Drawer */}
                        {isExpanded && (
                          <tr className="bg-slate-50/75 border-b border-slate-200">
                            <td colSpan={visibleColCount} className="px-6 py-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                    Excursion &amp; Departure
                                  </span>
                                  <div className="font-semibold text-slate-900 mt-0.5">
                                    {res.productTitle}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                                    {res.date} · {res.timeSlot}
                                  </div>
                                </div>

                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                    Passenger Contact
                                  </span>
                                  <div className="text-slate-800 mt-0.5 truncate">
                                    {res.customer.email}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-600 mt-0.5">
                                    {res.customer.phone}
                                    {res.customer.roomNumber
                                      ? ` · Room #${res.customer.roomNumber}`
                                      : ''}
                                  </div>
                                </div>

                                <div>
                                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                                    {hideFinancials ? 'Table & Guest Notes' : 'Settlement & Notes'}
                                  </span>
                                  {hideFinancials ? (
                                    <div className="text-slate-800 font-medium mt-0.5">
                                      {resTableCodes.length > 0
                                        ? `Assigned Table: ${resTableCodes.join(' + ')}`
                                        : 'Pending table assignment'}
                                    </div>
                                  ) : (
                                    <div className="text-slate-800 font-medium mt-0.5">
                                      {res.paymentStatus}
                                      {res.paymentGatewayUsed
                                        ? ` (${res.paymentGatewayUsed})`
                                        : ''}
                                    </div>
                                  )}
                                  <div className="text-[11px] text-slate-600 mt-0.5">
                                    {res.customer.specialRequests || 'No dietary or special notes'}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center sm:justify-end gap-2">
                                  {!isReadOnlyManifest && (
                                    isEditable ? (
                                      <button
                                        type="button"
                                        onClick={() => openAmendmentModal(res)}
                                        className="px-3 py-1.5 rounded-[6px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                        <span>Edit Booking</span>
                                      </button>
                                    ) : (
                                      <span className="px-2.5 py-1.5 rounded-[6px] bg-slate-100 border border-slate-200 text-slate-500 text-[11px] font-semibold inline-flex items-center gap-1.5">
                                        <Lock className="w-3 h-3" />
                                        <span>Past · Locked</span>
                                      </span>
                                    )
                                  )}

                                  {canUseWhatsApp && (
                                    <button
                                      type="button"
                                      onClick={() => openSingleWhatsAppModal(res)}
                                      className="px-3 py-1.5 rounded-[6px] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                    >
                                      <MessageSquare className="w-3.5 h-3.5" />
                                      <span>WhatsApp</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setViewingVoucher(res)}
                                    className="px-3 py-1.5 rounded-[6px] bg-white hover:bg-slate-50 border border-slate-300 text-[#00388f] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                  >
                                    <QrCode className="w-3.5 h-3.5" />
                                    <span>Boarding Pass</span>
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* OPTIONAL CARDS VIEW */
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {manifestReservations.map((res) => {
                const isCheckedIn = res.manifestStatus === 'Checked In';
                const isNoShow = res.manifestStatus === 'No Show';
                const isCancelled = res.manifestStatus === 'Cancelled';
                const resolvedDeck = resolveReservationDeck(res, productMap);
                const hasTransfer = isHotelTransferBooking(res);

                return (
                  <div
                    key={res.id}
                    className={`rounded-[12px] p-4 border flex flex-col justify-between bg-white transition-colors ${
                      isCheckedIn
                        ? 'border-emerald-300'
                        : isNoShow
                        ? 'border-amber-300'
                        : isCancelled
                        ? 'border-rose-200 opacity-85'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-sm truncate">
                            {res.customer.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 mt-0.5">
                            <span className="text-[#00388f] font-semibold">{res.id}</span>
                            <span>·</span>
                            <span>{res.channel}</span>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-[6px] text-[11px] font-semibold shrink-0 border ${
                            isCheckedIn
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isNoShow
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : isCancelled
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {res.manifestStatus}
                        </span>
                      </div>

                      {/* Tour, Package & Deck */}
                      <div className="space-y-0.5 text-xs">
                        <div className="font-semibold text-slate-900 line-clamp-1">
                          {res.productTitle}
                        </div>
                        <div className="text-slate-600 flex flex-wrap items-center gap-1.5">
                          <span>{res.packageName}</span>
                          {resolvedDeck !== 'N/A' && (
                            <>
                              <span className="text-slate-300">·</span>
                              <span className="font-semibold text-[#00388f]">{resolvedDeck}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Date, Pax & Net / Due */}
                      <div className="flex items-center justify-between text-xs py-2 border-y border-slate-100 font-mono tabular-nums">
                        <span className="text-slate-800 font-semibold">
                          {res.date} · {res.timeSlot}
                        </span>
                        <span className="text-slate-600">{res.totalGuests} Pax</span>
                        {!hideFinancials &&
                          (res.paymentStatus === 'Cash at Dock' && !isCancelled ? (
                            <span className="bg-[#dc2626] text-white font-bold px-2 py-0.5 rounded-[4px] text-[11px]">
                              AED {res.financials.netAmountAED.toFixed(2)}
                            </span>
                          ) : (
                            <span className="font-bold text-[#00388f]">
                              AED {res.financials.netAmountAED.toLocaleString()}
                            </span>
                          ))}
                      </div>

                      {/* Pick & Drop + Phone */}
                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-start gap-1.5 text-slate-700">
                          <Car className="w-3.5 h-3.5 text-[#00388f] shrink-0 mt-0.5" />
                          {hasTransfer ? (
                            <div className="min-w-0">
                              <div className="truncate">
                                <span className="font-mono font-bold text-[#00388f] mr-1">PICK:</span>
                                {res.customer.hotelPickup || '—'}
                              </div>
                              <div className="truncate text-slate-500">
                                <span className="font-mono font-semibold mr-1">DROP:</span>
                                {res.customer.hotelDropoff || res.customer.hotelPickup || '—'}
                              </div>
                            </div>
                          ) : (
                            <span className="font-mono text-slate-400">Direct Pier</span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-slate-500 font-mono pt-1">
                          <span className="flex items-center gap-1 truncate">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            {res.customer.phone}
                          </span>
                          <span className="flex items-center gap-1 truncate max-w-[140px]">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            {res.customer.email}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Status (Read-Only for Table Allocation) & Boarding Pass */}
                    <div className="pt-3 border-t border-slate-100 mt-3 flex items-center gap-2">
                      {isReadOnlyManifest ? (
                        <div
                          className={`flex-1 min-h-[38px] px-3 py-1.5 rounded-[8px] border text-xs font-semibold inline-flex items-center ${getStatusSelectClasses(
                            res.manifestStatus
                          )}`}
                        >
                          {res.manifestStatus === 'Confirmed'
                            ? 'Not checked in'
                            : res.manifestStatus}
                        </div>
                      ) : (
                        <div className="relative flex-1 min-w-0">
                          <select
                            value={res.manifestStatus}
                            onChange={(e) =>
                              handleStatusChange(
                                res,
                                e.target.value as Reservation['manifestStatus']
                              )
                            }
                            aria-label={`Manifest status for ${res.customer.name}`}
                            className={`w-full min-h-[38px] appearance-none pl-3 pr-8 py-1.5 rounded-[8px] border text-xs font-semibold outline-none cursor-pointer transition-colors ${getStatusSelectClasses(
                              res.manifestStatus
                            )}`}
                          >
                            <option value="Confirmed">Not checked in</option>
                            <option value="Checked In">Checked In</option>
                            <option value="No Show">No Show</option>
                            <option value="Cancelled">Cancelled</option>
                            <option value="Completed">Completed</option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-current opacity-70" />
                        </div>
                      )}

                      {!isReadOnlyManifest && (
                        isReservationEditable(res) ? (
                          <button
                            type="button"
                            onClick={() => openAmendmentModal(res)}
                            className="px-2.5 min-h-[38px] rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#00388f]/25 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1 shrink-0"
                            title="Amend current or future booking"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                        ) : (
                          <span
                            className="p-2 min-h-[38px] min-w-[38px] rounded-[8px] bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-center shrink-0"
                            title="Past booking locked — cannot amend"
                          >
                            <Lock className="w-3.5 h-3.5" />
                          </span>
                        )
                      )}

                      {canUseWhatsApp && (
                        <button
                          type="button"
                          onClick={() => openSingleWhatsAppModal(res)}
                          className={`p-2 min-h-[38px] min-w-[38px] rounded-[8px] border transition cursor-pointer flex items-center justify-center shrink-0 ${
                            sentWhatsAppBookingIds.has(res.id)
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-white hover:bg-emerald-50 text-emerald-700 border-slate-200'
                          }`}
                          title="Send WhatsApp template to guest"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setViewingVoucher(res)}
                        className="p-2 min-h-[38px] min-w-[38px] rounded-[8px] bg-white hover:bg-slate-50 text-[#00388f] border border-slate-200 transition cursor-pointer flex items-center justify-center shrink-0"
                        title="Open Digital Boarding Pass"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* 4. DAILY GRID (SCHEDULE / TIMELINE VIEW) */}
      {viewMode === 'grid' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#00388f]" />
              <span>Daily Departures &amp; Live Capacity ({departuresGrouped.length} Slots)</span>
            </h2>
            <span className="text-xs text-slate-500">
              Schedule seat inventory for {formattedSelectedDate}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departuresGrouped.map((dep, idx) => {
              const spotsLeft = Math.max(0, dep.capacity - dep.totalPax);
              const occupancyPercent = Math.min(100, Math.round((dep.totalPax / dep.capacity) * 100));
              const isSoldOut = spotsLeft === 0;
              const isAlmostFull = spotsLeft > 0 && spotsLeft <= 5;

              return (
                <div
                  key={`${dep.product.id}-${dep.timeSlot}-${idx}`}
                  className={`bg-white border rounded-[12px] p-5 flex flex-col justify-between transition-colors hover:border-[#00388f] ${
                    isSoldOut
                      ? 'border-rose-300 bg-rose-50/20'
                      : isAlmostFull
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold font-mono text-[#00388f]">
                        <Clock className="w-3.5 h-3.5" /> {dep.timeSlot}
                      </span>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        {dep.product.category}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-1">
                        {dep.product.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#00388f] shrink-0" />
                        <span className="truncate">{dep.product.location || 'Dubai Marina Promenade'}</span>
                      </p>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-[8px] border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                        <span className="text-slate-600 font-semibold">
                          Capacity: <span className="text-slate-900 font-bold">{dep.totalPax}</span> / {dep.capacity}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            isSoldOut
                              ? 'text-rose-700'
                              : isAlmostFull
                              ? 'text-amber-700'
                              : 'text-[#00388f]'
                          }`}
                        >
                          {isSoldOut ? 'Sold Out' : `${spotsLeft} spots left`}
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-[4px] bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            isSoldOut
                              ? 'bg-rose-500'
                              : isAlmostFull
                              ? 'bg-amber-500'
                              : 'bg-[#00388f]'
                          }`}
                          style={{ width: `${occupancyPercent}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-0.5 tabular-nums">
                        <span>{dep.bookings.length} Booked Parties</span>
                        {!hideFinancials && (
                          <span className="font-mono font-bold text-[#00388f]">
                            AED {dep.totalRevenue.toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTripFilter(
                          resolveTripKeyFromTimeSlot(dep.timeSlot, dep.product.title)
                        );
                        setSelectedProductFilter('all');
                        setViewMode('manifest');
                      }}
                      className="flex-1 py-2 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-[#00388f] text-xs font-semibold transition cursor-pointer text-center"
                    >
                      Manifest ({dep.bookings.length})
                    </button>

                    {!isReadOnlyManifest && (
                      <button
                        type="button"
                        disabled={isSoldOut}
                        onClick={onOpenNewReservation}
                        className="flex-1 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] disabled:opacity-40 text-white text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Quick Book</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. 7-DAY WEEKLY CALENDAR */}
      {viewMode === 'week' && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#00388f]" />
              <span>7-Day Operational Calendar</span>
            </h2>
            <span className="text-xs text-slate-500">
              Select a day to inspect its manifest
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {weekDays.map((d) => (
              <button
                type="button"
                key={d.date}
                onClick={() => {
                  setSelectedDate(d.date);
                  setDateFilterMode('single');
                  setViewMode('manifest');
                }}
                className={`p-4 rounded-[10px] border text-left transition cursor-pointer flex flex-col justify-between ${
                  d.isSelected
                    ? 'bg-blue-50/60 border-[#00388f]'
                    : d.isToday
                    ? 'bg-white border-emerald-500'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-slate-500 uppercase font-mono">{d.dayName}</span>
                    {d.isToday && (
                      <span className="text-[11px] font-bold text-emerald-700">Today</span>
                    )}
                  </div>
                  <div className="text-base font-bold text-slate-900">{d.formatted}</div>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-3 space-y-0.5 text-xs tabular-nums">
                  <div className="font-mono text-[#00388f] font-bold">
                    {d.reservationsCount} Bookings
                  </div>
                  <div className="text-[11px] text-slate-500">{d.guestsCount} Guests</div>
                  {!hideFinancials && (
                    <div className="font-mono font-bold text-slate-800 text-[11px] pt-0.5">
                      AED {d.revenueAED.toLocaleString()}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. CHANNELS & FORECAST */}
      {viewMode === 'forecast' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1">
            <span>
              Channel distribution for <strong className="text-slate-800">{formattedSelectedDate}</strong>
            </span>
            <span className="font-mono font-semibold text-[#00388f] tabular-nums">
              {filteredReservations.length} Bookings
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 p-5 rounded-[12px] space-y-2">
              <span className="text-xs text-slate-500 font-mono uppercase">GetYourGuide Direct Sync</span>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                {filteredReservations.filter((r) => r.channel === 'GetYourGuide').length} Bookings
              </div>
              <p className="text-[11px] text-slate-500">Two-way API webhook active with automated barcode creation.</p>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-[12px] space-y-2">
              <span className="text-xs text-slate-500 font-mono uppercase">Viator &amp; TripAdvisor Sync</span>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                {filteredReservations.filter((r) => r.channel === 'Viator').length} Bookings
              </div>
              <p className="text-[11px] text-slate-500">Real-time availability connection and instant ticketing confirmation.</p>
            </div>

            <div className="bg-white border border-slate-200 p-5 rounded-[12px] space-y-2">
              <span className="text-xs text-slate-500 font-mono uppercase">Direct B2B &amp; Wholesale Credit</span>
              <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                {filteredReservations.filter((r) => r.channel === 'Direct B2B').length} Bookings
              </div>
              <p className="text-[11px] text-slate-500">Contracted wholesale net rates deducted from live agency credit lines.</p>
            </div>
          </div>
        </div>
      )}

      {/* 7. DIGITAL BOARDING PASS MODAL */}
      {viewingVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden space-y-4 p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold block">
                  Digital Boarding Pass
                </span>
                <h3 className="text-lg font-bold text-slate-900">{viewingVoucher.productTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingVoucher(null)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-[10px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase block">Booking Reference</span>
                  <span className="font-mono text-base font-bold text-[#00388f]">{viewingVoucher.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 uppercase block">Status</span>
                  <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {viewingVoucher.manifestStatus}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-700">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Lead Passenger:</span>
                  <span className="font-bold text-slate-900">{viewingVoucher.customer.name}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Contact Phone:</span>
                  <span className="font-mono text-slate-700">{viewingVoucher.customer.phone}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Departure Date:</span>
                  <span className="font-bold text-slate-900 font-mono">
                    {viewingVoucher.date} ({viewingVoucher.timeSlot})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Party Count:</span>
                  <span className="font-bold text-slate-900">
                    {viewingVoucher.totalGuests} Guests ({viewingVoucher.pax.adult} Adults, {viewingVoucher.pax.kid} Kids)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Package &amp; Deck:</span>
                  <span className="text-[#00388f] font-semibold text-right">
                    {viewingVoucher.packageName}
                    {resolveReservationDeck(viewingVoucher, productMap) !== 'N/A'
                      ? ` · ${resolveReservationDeck(viewingVoucher, productMap)}`
                      : ''}
                  </span>
                </div>
                {!hideFinancials && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Net Amount:</span>
                    <span className="font-bold text-[#00388f] font-mono">
                      AED {viewingVoucher.financials.netAmountAED.toLocaleString()}
                    </span>
                  </div>
                )}
                {viewingVoucher.customer.hotelPickup && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Pickup Location:</span>
                    <span className="text-slate-800 font-medium text-right">{viewingVoucher.customer.hotelPickup}</span>
                  </div>
                )}
                {viewingVoucher.customer.hotelDropoff && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Drop-Off Location:</span>
                    <span className="text-slate-800 font-medium text-right">{viewingVoucher.customer.hotelDropoff}</span>
                  </div>
                )}
                {viewingVoucher.customer.roomNumber && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Room / Suite #:</span>
                    <span className="text-slate-700 font-mono">{viewingVoucher.customer.roomNumber}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase block">Check-in Scan Code</span>
                  <span className="font-mono text-[11px] text-slate-600">{viewingVoucher.barcode}</span>
                </div>
                <QrCode className="w-12 h-12 text-[#00388f]" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {!isReadOnlyManifest && (
                isReservationEditable(viewingVoucher) ? (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingVoucher;
                      setViewingVoucher(null);
                      openAmendmentModal(target);
                    }}
                    className="px-4 py-2 rounded-[8px] bg-[#e8f0fe] hover:bg-blue-100 text-[#00388f] border border-[#00388f]/25 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit Booking</span>
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-[8px] bg-slate-100 border border-slate-200 text-slate-500 text-xs font-medium inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Past booking locked</span>
                  </span>
                )
              )}

              {canUseWhatsApp && (
                <button
                  type="button"
                  onClick={() => {
                    const target = viewingVoucher;
                    setViewingVoucher(null);
                    openSingleWhatsAppModal(target);
                  }}
                  className="px-4 py-2 rounded-[8px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Guest</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Boarding Pass</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. CAPTAIN'S MANIFEST PRINT SHEET */}
      {isPrintSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-4xl overflow-hidden p-4 sm:p-6 space-y-4 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
                  <span className="truncate">Official Vessel &amp; Passenger Manifest · DET</span>
                </span>
                <h3 className="text-base sm:text-xl font-bold text-slate-900 truncate">
                  Captain's Dispatch Manifest — {formattedSelectedDate}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPrintSheetOpen(false)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 cursor-pointer transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 text-xs bg-slate-50 p-4 rounded-[10px] border border-slate-200">
              <div className="bg-white p-4 rounded-[8px] border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-slate-700">
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    Celeste Holidays LLC — Dubai Marine &amp; Tourism Operations
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    DET Tourism License: <span className="text-[#00388f] font-bold">DET-774910-DXB</span> · FTA TRN: 100492817200003
                  </div>
                </div>
                <div className="sm:text-right text-[11px] font-mono">
                  <div className="text-slate-500">
                    Manifest Dates: <span className="text-slate-900 font-bold">{formattedSelectedDate}</span>
                  </div>
                  <div className="text-emerald-700 font-bold">UAE Coast Guard Clearance: APPROVED</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-[11px] font-mono bg-white p-3 rounded-[8px] border border-slate-200">
                <div>
                  <span className="text-slate-500 block uppercase">Total Manifest:</span>
                  <span className="text-slate-900 font-bold">
                    {manifestReservations.length} ({totalGuestsCount} Pax)
                  </span>
                </div>
                <div>
                  <span className="text-emerald-700 block uppercase">Checked In:</span>
                  <span className="text-emerald-700 font-bold">
                    {statusReportSummary.checkedIn.count} ({statusReportSummary.checkedIn.pax} Pax)
                  </span>
                </div>
                <div>
                  <span className="text-amber-700 block uppercase">No Show:</span>
                  <span className="text-amber-700 font-bold">
                    {statusReportSummary.noShow.count} ({statusReportSummary.noShow.pax} Pax)
                  </span>
                </div>
                <div>
                  <span className="text-rose-700 block uppercase">Cancelled:</span>
                  <span className="text-rose-700 font-bold">
                    {statusReportSummary.cancelled.count} ({statusReportSummary.cancelled.pax} Pax)
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Pending:</span>
                  <span className="text-[#00388f] font-bold">
                    {statusReportSummary.pending.count} ({statusReportSummary.pending.pax} Pax)
                  </span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left bg-white rounded-[8px] border border-slate-200 overflow-hidden">
                  <thead>
                    <tr className="text-slate-600 text-[11px] border-b border-slate-200 font-mono uppercase tracking-wider bg-slate-50">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Booking ID</th>
                      <th className="py-2.5 px-3">Lead Passenger &amp; Mobile</th>
                      <th className="py-2.5 px-3">Tour, Package &amp; Deck</th>
                      <th className="py-2.5 px-3">Pax</th>
                      <th className="py-2.5 px-3">Pick &amp; Drop</th>
                      <th className="py-2.5 px-3">Status / Signature</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {manifestReservations.map((r, i) => {
                      const deck = resolveReservationDeck(r, productMap);
                      const hasTransfer = isHotelTransferBooking(r);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 text-slate-500 font-mono">{i + 1}</td>
                          <td className="py-2.5 px-3 font-mono text-[#00388f] font-bold">{r.id}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{r.customer.name}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{r.customer.phone}</div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="text-slate-800 font-medium line-clamp-1">{r.productTitle}</div>
                            <div className="text-[11px] text-slate-600">
                              {r.packageName}
                              {deck !== 'N/A' ? ` · ${deck}` : ''}
                            </div>
                            <div className="text-[11px] text-[#00388f] font-mono">
                              {r.date} · {r.timeSlot}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono whitespace-nowrap">
                            <span className="font-bold text-slate-900">{r.totalGuests} Pax</span>
                            <span className="text-[11px] text-slate-500 block">
                              ({r.pax.adult}A / {r.pax.kid}K / {r.pax.infant}I)
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-700">
                            {hasTransfer ? (
                              <div className="space-y-0.5">
                                <div className="text-[#00388f] font-medium">
                                  <span className="text-[11px] uppercase font-mono mr-1 font-bold">P:</span>
                                  {r.customer.hotelPickup || '—'}
                                </div>
                                <div className="text-slate-600 font-medium">
                                  <span className="text-[11px] uppercase font-mono mr-1">D:</span>
                                  {r.customer.hotelDropoff || r.customer.hotelPickup || '—'}
                                </div>
                              </div>
                            ) : (
                              <span className="text-slate-500 font-mono">Direct Pier</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 w-36">
                            {r.manifestStatus === 'Checked In' ? (
                              <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Checked In
                              </span>
                            ) : r.manifestStatus === 'No Show' ? (
                              <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                No Show
                              </span>
                            ) : r.manifestStatus === 'Cancelled' ? (
                              <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                                Cancelled
                              </span>
                            ) : r.manifestStatus === 'Completed' ? (
                              <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-blue-50 text-[#00388f] border border-blue-200">
                                Completed
                              </span>
                            ) : (
                              <div className="border-b border-dashed border-slate-300 h-6 flex items-end">
                                <span className="text-[11px] text-slate-500 font-mono">Sign on board</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] text-slate-600">
                <div className="space-y-1">
                  <span className="font-bold text-slate-900">Safety &amp; Life Jacket Muster Verification</span>
                  <p className="text-[11px] text-slate-500">
                    All passenger safety equipment, approved life vests, and emergency beacons inspected prior to vessel departure.
                  </p>
                </div>
                <div className="flex justify-between items-end border-b border-dashed border-slate-300 pb-1">
                  <span>Duty Captain Signature: _________________________</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    Time: {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500 font-mono">
                Official Marine Dispatch Roster
              </span>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  type="button"
                  onClick={() => setIsPrintSheetOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] px-5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold text-xs flex items-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Official Manifest</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 9. MANIFEST STATUS REPORT MODAL (CHECKED IN · NO SHOW · CANCELLED) */}
      {isStatusReportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl overflow-hidden p-4 sm:p-6 space-y-4 max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold block truncate">
                  Manifest Attendance &amp; Cancellation Report
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  No Show, Cancelled &amp; Checked In Report — {formattedSelectedDate}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsStatusReportOpen(false)}
                className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 text-xs">
              {/* Summary Breakdown Table */}
              <div className="border border-slate-200 rounded-[10px] overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                      <th className="py-2.5 px-4">Status Category</th>
                      <th className="py-2.5 px-4 text-right">Bookings</th>
                      <th className="py-2.5 px-4 text-right">Passengers</th>
                      <th className="py-2.5 px-4 text-right">Share %</th>
                      {!hideFinancials && <th className="py-2.5 px-4 text-right">Net AED</th>}
                      <th className="py-2.5 px-4 text-right">Filter Manifest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {[
                      {
                        label: 'Checked In',
                        key: 'checked_in' as ManifestQuickFilter,
                        data: statusReportSummary.checkedIn,
                        colorClass: 'text-emerald-700 font-semibold'
                      },
                      {
                        label: 'No Show',
                        key: 'no_show' as ManifestQuickFilter,
                        data: statusReportSummary.noShow,
                        colorClass: 'text-amber-700 font-semibold'
                      },
                      {
                        label: 'Cancelled',
                        key: 'cancelled' as ManifestQuickFilter,
                        data: statusReportSummary.cancelled,
                        colorClass: 'text-rose-700 font-semibold'
                      },
                      {
                        label: 'Confirmed (Pending)',
                        key: 'pending' as ManifestQuickFilter,
                        data: statusReportSummary.pending,
                        colorClass: 'text-slate-800 font-semibold'
                      },
                      ...(statusReportSummary.completed.count > 0
                        ? [
                            {
                              label: 'Completed',
                              key: 'all' as ManifestQuickFilter,
                              data: statusReportSummary.completed,
                              colorClass: 'text-[#00388f] font-semibold'
                            }
                          ]
                        : [])
                    ].map((row) => {
                      const share =
                        statusReportSummary.totalBookings > 0
                          ? Math.round((row.data.count / statusReportSummary.totalBookings) * 100)
                          : 0;
                      return (
                        <tr key={row.label} className="hover:bg-slate-50">
                          <td className={`py-3 px-4 ${row.colorClass}`}>{row.label}</td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {row.data.count}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-700">
                            {row.data.pax}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-600">
                            {share}%
                          </td>
                          {!hideFinancials && (
                            <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900">
                              AED {row.data.netAED.toLocaleString()}
                            </td>
                          )}
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setManifestQuickFilter(row.key);
                                setViewMode('manifest');
                                setIsStatusReportOpen(false);
                              }}
                              className="px-2.5 py-1 rounded-[6px] text-[11px] font-semibold text-[#00388f] hover:bg-blue-50 border border-blue-200 cursor-pointer"
                            >
                              View Rows
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t border-slate-200 font-bold text-slate-900 tabular-nums">
                      <td className="py-2.5 px-4">Total (Filtered Scope)</td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        {statusReportSummary.totalBookings}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">
                        {statusReportSummary.totalPaxAll}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono">100%</td>
                      {!hideFinancials && (
                        <td className="py-2.5 px-4 text-right font-mono text-[#00388f]">
                          AED {statusReportSummary.activeNetAED.toLocaleString()} active
                        </td>
                      )}
                      <td className="py-2.5 px-4" />
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Reported Exceptions List (No Show & Cancelled Highlights) */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Reported Exceptions (No Show &amp; Cancelled)
                </div>
                {filteredReservations.filter(
                  (r) => r.manifestStatus === 'No Show' || r.manifestStatus === 'Cancelled'
                ).length === 0 ? (
                  <div className="p-4 rounded-[8px] border border-slate-200 bg-slate-50 text-slate-500 text-center">
                    No bookings reported as No Show or Cancelled for the active filters.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-[10px] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-600">
                          <th className="py-2 px-3">Ref</th>
                          <th className="py-2 px-3">Passenger</th>
                          <th className="py-2 px-3">Tour &amp; Package</th>
                          <th className="py-2 px-3">Date &amp; Slot</th>
                          <th className="py-2 px-3 text-right">Pax</th>
                          <th className="py-2 px-3">Reported Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredReservations
                          .filter(
                            (r) =>
                              r.manifestStatus === 'No Show' || r.manifestStatus === 'Cancelled'
                          )
                          .map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50">
                              <td className="py-2 px-3 font-mono font-semibold text-[#00388f]">
                                {r.id}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-900">
                                {r.customer.name}
                              </td>
                              <td className="py-2 px-3 text-slate-600 max-w-[220px] truncate">
                                {r.productTitle} · {r.packageName}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-700 whitespace-nowrap tabular-nums">
                                {r.date} · {r.timeSlot}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums">
                                {r.totalGuests}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-[6px] text-[11px] font-semibold border ${
                                    r.manifestStatus === 'No Show'
                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                  }`}
                                >
                                  {r.manifestStatus}
                                  {r.statusReportedAt ? ` · ${r.statusReportedAt}` : ''}
                                </span>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsStatusReportOpen(false)}
                className="px-4 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs border border-slate-200 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleExportStatusSummaryCSV}
                className="px-4 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-[#00388f] font-semibold text-xs border border-blue-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Report CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Report</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. AMEND CURRENT / FUTURE BOOKING MODAL */}
      {!isReadOnlyManifest && editingReservation && amendForm && (() => {
        const linkedProduct = productMap.get(editingReservation.productId);
        const packageChoices = linkedProduct?.packages || [];
        const farePreview = computeAmendedFareBreakdown();
        const amendedTotalPax = amendForm.adult + amendForm.kid + amendForm.infant;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
            <form
              onSubmit={handleSaveAmendment}
              className="bg-white border border-slate-200 rounded-[12px] w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              {/* Modal Header */}
              <div className="px-5 py-4 border-b border-slate-200 bg-[#f8f7f4] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-bold text-[#00388f] uppercase tracking-wider">
                    Amend Booking · #{editingReservation.id}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                    {editingReservation.productTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingReservation(null);
                    setAmendForm(null);
                  }}
                  className="p-2 rounded-[8px] text-slate-400 hover:text-slate-700 bg-white border border-slate-200 cursor-pointer shrink-0"
                  aria-label="Close amendment dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-5 overflow-y-auto space-y-5 text-xs">
                {/* Rule Reminder */}
                <div className="px-3 py-2 rounded-[8px] bg-blue-50/70 border border-blue-200 text-[#00388f] text-[11px] font-medium">
                  Only current ({todayIso}) or future departures can be amended. Departure dates cannot be backdated.
                </div>

                {/* Departure Schedule, Package & Deck */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Departure &amp; Package
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Departure Date *</span>
                      <input
                        type="date"
                        min={todayIso}
                        required
                        value={amendForm.date}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, date: e.target.value } : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>

                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Time Slot *</span>
                      <input
                        type="text"
                        required
                        list="celeste-amend-slots"
                        value={amendForm.timeSlot}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, timeSlot: e.target.value } : prev
                          )
                        }
                        placeholder="e.g. 20:00 – 22:30"
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                      <datalist id="celeste-amend-slots">
                        <option value="12:30 PM – 02:00 PM" />
                        <option value="05:00 PM – 06:30 PM" />
                        <option value="08:30 PM – 10:30 PM" />
                      </datalist>
                    </label>

                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Package Tier</span>
                      {packageChoices.length > 0 ? (
                        <select
                          value={amendForm.packageId || amendForm.packageName}
                          onChange={(e) => {
                            const matched = packageChoices.find(
                              (p) => p.id === e.target.value || p.name === e.target.value
                            );
                            if (matched) {
                              const nextDeck: 'Main Deck' | 'Upper Deck' | 'N/A' = matched.deck
                                ?.toLowerCase()
                                .includes('upper')
                                ? 'Upper Deck'
                                : matched.deck?.toLowerCase().includes('main')
                                ? 'Main Deck'
                                : amendForm.deck;
                              setAmendForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      packageId: matched.id,
                                      packageName: matched.name,
                                      deck: nextDeck
                                    }
                                  : prev
                              );
                            }
                          }}
                          className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                        >
                          {packageChoices.map((pkg) => (
                            <option key={pkg.id} value={pkg.id}>
                              {hideFinancials
                                ? pkg.name
                                : `${pkg.name} (AED ${pkg.pricing.adult}A / ${pkg.pricing.kid}C)`}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={amendForm.packageName}
                          onChange={(e) =>
                            setAmendForm((prev) =>
                              prev ? { ...prev, packageName: e.target.value } : prev
                            )
                          }
                          className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                        />
                      )}
                    </label>

                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Deck Assignment</span>
                      <select
                        value={amendForm.deck}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  deck: e.target.value as 'Main Deck' | 'Upper Deck' | 'N/A'
                                }
                              : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      >
                        <option value="Main Deck">Main Deck (AC)</option>
                        <option value="Upper Deck">Upper Deck (Open Air)</option>
                        <option value="N/A">Not Applicable</option>
                      </select>
                    </label>
                  </div>
                </div>

                {/* Passenger Counts */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Passenger Party ({amendedTotalPax} Total Guests)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Adults</span>
                      <input
                        type="number"
                        min={linkedProduct?.agePolicy?.adultCompulsory ? linkedProduct.agePolicy.minAdults || 1 : 0}
                        value={amendForm.adult}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev
                              ? { ...prev, adult: Math.max(0, parseInt(e.target.value || '0', 10)) }
                              : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Children</span>
                      <input
                        type="number"
                        min={0}
                        value={amendForm.kid}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev
                              ? { ...prev, kid: Math.max(0, parseInt(e.target.value || '0', 10)) }
                              : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Infants</span>
                      <input
                        type="number"
                        min={0}
                        value={amendForm.infant}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev
                              ? { ...prev, infant: Math.max(0, parseInt(e.target.value || '0', 10)) }
                              : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                  </div>
                </div>

                {/* Lead Contact */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Lead Passenger Contact
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Lead Name *</span>
                      <input
                        type="text"
                        required
                        value={amendForm.name}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, name: e.target.value } : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Mobile Phone *</span>
                      <input
                        type="text"
                        required
                        value={amendForm.phone}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, phone: e.target.value } : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Email</span>
                      <input
                        type="email"
                        value={amendForm.email}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, email: e.target.value } : prev
                          )
                        }
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Room / Suite #</span>
                      <input
                        type="text"
                        value={amendForm.roomNumber}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, roomNumber: e.target.value } : prev
                          )
                        }
                        placeholder="Optional"
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                  </div>
                </div>

                {/* Pickup / Drop-Off & Notes */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Pickup, Drop-off &amp; Dietary Notes
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Pickup Location</span>
                      <input
                        type="text"
                        value={amendForm.hotelPickup}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, hotelPickup: e.target.value } : prev
                          )
                        }
                        placeholder="Leave blank for Direct Pier"
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="font-semibold text-slate-700">Drop-Off Location</span>
                      <input
                        type="text"
                        value={amendForm.hotelDropoff}
                        onChange={(e) =>
                          setAmendForm((prev) =>
                            prev ? { ...prev, hotelDropoff: e.target.value } : prev
                          )
                        }
                        placeholder="Same as pickup or Direct Pier"
                        className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                      />
                    </label>
                  </div>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-slate-700">Special / Dietary Requirements</span>
                    <textarea
                      rows={2}
                      value={amendForm.specialRequests}
                      onChange={(e) =>
                        setAmendForm((prev) =>
                          prev ? { ...prev, specialRequests: e.target.value } : prev
                        )
                      }
                      placeholder="Cake celebration, vegetarian meal, wheelchair access..."
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 focus:outline-none focus:border-[#00388f]"
                    />
                  </label>
                </div>

                {/* Settlement & Fare Recalculation (Hidden for Table Allocation / Guest Support staff) */}
                {!hideFinancials && (
                  <div className="p-3.5 rounded-[10px] bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Settlement &amp; Amended Net Rate
                      </span>
                      {packageChoices.length > 0 && (
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={amendForm.recalculateFare}
                            onChange={(e) =>
                              setAmendForm((prev) =>
                                prev ? { ...prev, recalculateFare: e.target.checked } : prev
                              )
                            }
                            className="rounded border-slate-300 text-[#00388f]"
                          />
                          <span>Recalculate fare from selected package &amp; pax</span>
                        </label>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1 block">
                        <span className="font-semibold text-slate-700">Payment Status</span>
                        <select
                          value={amendForm.paymentStatus}
                          onChange={(e) =>
                            setAmendForm((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    paymentStatus: e.target.value as Reservation['paymentStatus']
                                  }
                                : prev
                            )
                          }
                          className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-slate-900 focus:outline-none focus:border-[#00388f]"
                        >
                          <option value="Paid Online">Paid Online</option>
                          <option value="Cash at Dock">Cash at Dock (Due onboard)</option>
                          <option value="B2B Credit Line">B2B Credit Line</option>
                          <option value="Refunded">Refunded</option>
                        </select>
                      </label>

                      <label className="space-y-1 block">
                        <span className="font-semibold text-slate-700">Net Amount (AED)</span>
                        {amendForm.recalculateFare ? (
                          <div className="min-h-[38px] px-3 py-2 rounded-[8px] bg-white border border-slate-200 font-mono font-bold text-[#00388f] flex items-center justify-between">
                            <span>AED {farePreview.netAED.toFixed(2)}</span>
                            <span className="text-[11px] text-slate-500 font-normal">
                              Auto-calculated
                            </span>
                          </div>
                        ) : (
                          <input
                            type="number"
                            min={0}
                            step="0.01"
                            value={amendForm.netAmountAED}
                            onChange={(e) =>
                              setAmendForm((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      netAmountAED: Math.max(0, parseFloat(e.target.value || '0'))
                                    }
                                  : prev
                              )
                            }
                            className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 font-mono font-bold text-slate-900 focus:outline-none focus:border-[#00388f]"
                          />
                        )}
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingReservation(null);
                    setAmendForm(null);
                  }}
                  className="px-4 py-2 min-h-[38px] rounded-[8px] bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 min-h-[38px] rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Amendment</span>
                </button>
              </div>
            </form>
          </div>
        );
      })()}
      {/* 11. WHATSAPP BUSINESS CRM MANIFEST DISPATCH MODAL */}
      {whatsappModalMode !== 'closed' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {whatsappModalMode === 'single' && whatsappSingleTarget
                    ? `WhatsApp Guest · ${whatsappSingleTarget.customer.name}`
                    : `Daily Manifest WhatsApp Dispatch`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {whatsappStatus.mode === 'live_api'
                    ? 'Connected to live Meta WhatsApp Business Cloud API'
                    : whatsappStatus.mode === 'qr_linked'
                    ? `Connected via QR Linked Device (${whatsappStatus.linkedAccount?.phone || 'WhatsApp Business'})`
                    : 'Running in CRM Sandbox · Scan QR in WhatsApp CRM to link a live phone'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setWhatsappModalMode('closed');
                  setWhatsappSingleTarget(null);
                }}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close WhatsApp dispatch modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {whatsappModalMode === 'bulk' ? (
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 block">
                    Target Manifest Cohort ({formattedSelectedDate})
                  </label>
                  <select
                    value={whatsappCohortFilter}
                    onChange={(e) =>
                      setWhatsappCohortFilter(
                        e.target.value as 'current_manifest' | WhatsAppAudienceCohort
                      )
                    }
                    className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-medium text-slate-900"
                  >
                    <option value="current_manifest">
                      Current Filtered Manifest ({manifestReservations.filter((r) => r.manifestStatus !== 'Cancelled').length} active guests)
                    </option>
                    {COHORT_OPTIONS.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label} ({filterManifestByCohort(manifestReservations, c.key).length})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                whatsappSingleTarget && (
                  <div className="bg-slate-50 border border-slate-200 rounded-[8px] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        {whatsappSingleTarget.customer.name} · #{whatsappSingleTarget.id}
                      </div>
                      <div className="text-slate-600 mt-0.5">
                        {whatsappSingleTarget.productTitle} ({whatsappSingleTarget.date} · {whatsappSingleTarget.timeSlot})
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-[#00388f]">
                      {whatsappSingleTarget.customer.phone}
                    </span>
                  </div>
                )
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">
                    WhatsApp Marketing / Utility Template
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setWhatsappModalMode('closed');
                      setActiveModule('whatsapp_crm');
                    }}
                    className="text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
                  >
                    Manage Templates in CRM
                  </button>
                </div>
                <select
                  value={activeWhatsAppTemplate?.id || ''}
                  onChange={(e) => setWhatsappTemplateId(e.target.value)}
                  className="w-full min-h-[38px] bg-white border border-slate-300 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-slate-900"
                >
                  {whatsappTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      [{tpl.category}] {tpl.displayName} ({tpl.name})
                    </option>
                  ))}
                </select>
              </div>

              {activeWhatsAppTemplate && (
                <div className="bg-[#efeae2] border border-slate-200 rounded-[10px] p-4 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-600">
                    Message Preview ({whatsappModalRecipients[0]?.customer.name || 'Sample Guest'})
                  </div>
                  <div className="bg-white rounded-[10px] border border-slate-200 p-3.5 space-y-2 text-xs text-slate-800">
                    {(() => {
                      const preview = resolveTemplateText(
                        activeWhatsAppTemplate,
                        whatsappModalRecipients[0] || whatsappSingleTarget || undefined
                      );
                      return (
                        <>
                          {preview.header && (
                            <div className="font-bold text-slate-900">{preview.header}</div>
                          )}
                          <div className="whitespace-pre-wrap leading-relaxed">{preview.body}</div>
                          {preview.footer && (
                            <div className="text-[11px] text-slate-500 pt-1">{preview.footer}</div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-600 font-medium tabular-nums">
                {whatsappModalRecipients.length} recipient
                {whatsappModalRecipients.length === 1 ? '' : 's'} queued
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWhatsappModalMode('closed');
                    setWhatsappSingleTarget(null);
                  }}
                  className="px-4 py-2 rounded-[8px] bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs border border-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDispatchWhatsAppFromManifest}
                  disabled={
                    isDispatchingWhatsApp ||
                    whatsappModalRecipients.length === 0 ||
                    !activeWhatsAppTemplate
                  }
                  className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isDispatchingWhatsApp
                      ? 'Dispatching...'
                      : `Send WhatsApp (${whatsappModalRecipients.length})`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <BokunSyncModal
        isOpen={isBokunSyncOpen}
        onClose={() => setIsBokunSyncOpen(false)}
        defaultTab="bookings"
      />
    </div>
  );
};
