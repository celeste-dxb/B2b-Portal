import React, { useState, useMemo } from 'react';
import {
  Home,
  Users,
  DollarSign,
  MapPin,
  Sparkles,
  Plus,
  CheckCircle2,
  Bed,
  Bath,
  Shield,
  X,
  Calendar,
  Clock,
  Search,
  Filter,
  Key,
  Wifi,
  Phone,
  Mail,
  Printer,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  QrCode,
  Tag,
  Building,
  Upload,
  Image as ImageIcon,
  Check,
  Plane,
  Car,
  Coffee,
  RotateCcw,
  CheckCheck,
  Layers,
  LayoutGrid,
  List,
  Edit3,
  Trash2,
  Download
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';
import { HolidayHomeRoom, HolidayHomeBooking } from '../../types';
import { FromDateToDateBar, normalizeDateRange } from '../common/FromDateToDateBar';

export const HolidayHomesView: React.FC = () => {
  const {
    holidayHomes,
    addHolidayHome,
    updateHolidayHome,
    deleteHolidayHome,
    holidayHomeBookings,
    createHolidayHomeBooking,
    updateHolidayHomeBookingStatus,
    updateHolidayHomeDepositStatus,
    deleteHolidayHomeBooking,
    currentUser,
    whiteLabel
  } = useCeleste();
  const { notifySuccess, notifyWarning, confirm } = useNotification();

  // Active Sub-Tab: 'bookings' (Reservations System), 'timeline' (Occupancy Schedule), 'inventory' (Properties Catalog)
  const [activeTab, setActiveTab] = useState<'bookings' | 'timeline' | 'inventory'>('bookings');

  // Filter & Search states for bookings
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Confirmed' | 'Checked In' | 'Checked Out' | 'Cancelled'>('All');
  const [propertyTypeFilter, setPropertyTypeFilter] = useState<string>('All');
  const [channelFilter, setChannelFilter] = useState<string>('All');
  const [fromStayDate, setFromStayDate] = useState<string>('');
  const [toStayDate, setToStayDate] = useState<string>('');
  const [bookingLayout, setBookingLayout] = useState<'cards' | 'table'>('cards');

  // Inventory Filter
  const [inventoryTypeFilter, setInventoryTypeFilter] = useState<string>('All');

  // Modals
  const [isNewBookingModalOpen, setIsNewBookingModalOpen] = useState(false);
  const [preselectedPropertyId, setPreselectedPropertyId] = useState<string>('');
  const [viewingVoucher, setViewingVoucher] = useState<HolidayHomeBooking | null>(null);
  const [isResidenceModalOpen, setIsResidenceModalOpen] = useState(false);
  const [residenceToEdit, setResidenceToEdit] = useState<HolidayHomeRoom | null>(null);
  const [inspectingBooking, setInspectingBooking] = useState<HolidayHomeBooking | null>(null);
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [depositAction, setDepositAction] = useState<'Refunded' | 'Deducted'>('Refunded');
  const [bookingFormError, setBookingFormError] = useState<string | null>(null);

  // ================= FORM STATE: NEW BOOKING =================
  const [bookingPropId, setBookingPropId] = useState<string>(holidayHomes[0]?.id || '');
  const [checkInDate, setCheckInDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [checkOutDate, setCheckOutDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split('T')[0];
  });
  const [guestAdults, setGuestAdults] = useState<number>(2);
  const [guestKids, setGuestKids] = useState<number>(0);
  const [guestInfants, setGuestInfants] = useState<number>(0);
  const [guestName, setGuestName] = useState<string>('');
  const [guestEmail, setGuestEmail] = useState<string>('');
  const [guestPhone, setGuestPhone] = useState<string>('+971 50 ');
  const [passportOrEid, setPassportOrEid] = useState<string>('');
  const [nationality, setNationality] = useState<string>('International');
  const [flightNumber, setFlightNumber] = useState<string>('');
  const [estimatedArrival, setEstimatedArrival] = useState<string>('15:00');
  const [specialRequests, setSpecialRequests] = useState<string>('');
  const [bookingChannel, setBookingChannel] = useState<HolidayHomeBooking['channel']>('Direct Guest');
  const [paymentStatus, setPaymentStatus] = useState<HolidayHomeBooking['paymentStatus']>('Paid Online');
  const [customDiscountAED, setCustomDiscountAED] = useState<number>(0);

  // Add-ons
  const [addAirportTransfer, setAddAirportTransfer] = useState(false);
  const [addDailyHousekeeping, setAddDailyHousekeeping] = useState(false);
  const [addPrivateChef, setAddPrivateChef] = useState(false);
  const [addYachtCharter, setAddYachtCharter] = useState(false);

  // Selected Property for Booking Modal
  const selectedBookingProperty = useMemo(() => {
    return holidayHomes.find((h) => h.id === bookingPropId) || holidayHomes[0];
  }, [holidayHomes, bookingPropId]);

  // Duration in Nights calculation
  const computedNights = useMemo(() => {
    if (!checkInDate || !checkOutDate) return 1;
    const dIn = new Date(checkInDate).getTime();
    const dOut = new Date(checkOutDate).getTime();
    const diff = Math.round((dOut - dIn) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [checkInDate, checkOutDate]);

  // Financial computation for new booking
  const bookingPricing = useMemo(() => {
    if (!selectedBookingProperty) {
      return { roomSubtotal: 0, cleaningFee: 0, tourismDirham: 0, deposit: 0, addOnsTotal: 0, netTotal: 0 };
    }
    const roomSubtotal = computedNights * selectedBookingProperty.nightlyRateAED;
    const cleaningFee = selectedBookingProperty.cleaningFeeAED;
    // DTCM Tourism Dirham Fee: typically 15 AED per bedroom per night for luxury holiday homes
    const tourismDirham = computedNights * (selectedBookingProperty.bedrooms * 15);
    const deposit = selectedBookingProperty.securityDepositAED;

    let addOnsTotal = 0;
    if (addAirportTransfer) addOnsTotal += 350;
    if (addDailyHousekeeping) addOnsTotal += computedNights * 120;
    if (addPrivateChef) addOnsTotal += 850;
    if (addYachtCharter) addOnsTotal += 1500;

    const grossBeforeDiscount = roomSubtotal + cleaningFee + tourismDirham + deposit + addOnsTotal;
    const netTotal = Math.max(0, grossBeforeDiscount - customDiscountAED);

    return {
      roomSubtotal,
      cleaningFee,
      tourismDirham,
      deposit,
      addOnsTotal,
      netTotal
    };
  }, [
    selectedBookingProperty,
    computedNights,
    addAirportTransfer,
    addDailyHousekeeping,
    addPrivateChef,
    addYachtCharter,
    customDiscountAED
  ]);

  // ================= FORM STATE: RESIDENCE CREATION / EDITING =================
  const [resName, setResName] = useState('');
  const [resType, setResType] = useState<HolidayHomeRoom['propertyType']>('Penthouse');
  const [resLocation, setResLocation] = useState('Palm Jumeirah, Dubai');
  const [resBedrooms, setResBedrooms] = useState(3);
  const [resBathrooms, setResBathrooms] = useState(3);
  const [resMaxAdults, setResMaxAdults] = useState(6);
  const [resMaxKids, setResMaxKids] = useState(2);
  const [resNightlyRate, setResNightlyRate] = useState(2400);
  const [resCleaningFee, setResCleaningFee] = useState(350);
  const [resSecurityDeposit, setResSecurityDeposit] = useState(2000);
  const [resDtcmPermit, setResDtcmPermit] = useState('DTCM-PALM-77491');
  const [resSmartLock, setResSmartLock] = useState('4491#');
  const [resSizeSqFt, setResSizeSqFt] = useState(2400);
  const [resFloor, setResFloor] = useState('Level 18');
  const [resView, setResView] = useState('Sea View');
  const [resAmenities, setResAmenities] = useState('Private infinity plunge pool, Burj Khalifa view, Miele designer kitchen, 24/7 Butler');
  const [resCoverImage, setResCoverImage] = useState('/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg');
  const [resGallery, setResGallery] = useState<string[]>([
    '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
    '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
  ]);

  // KPI Calculations
  const activeStaysCount = holidayHomeBookings.filter((b) => b.bookingStatus === 'Checked In').length;
  const confirmedArrivalsCount = holidayHomeBookings.filter((b) => b.bookingStatus === 'Confirmed').length;
  const totalHospitalityRevenue = holidayHomeBookings.reduce((sum, b) => sum + (b.financials.netPaidAED || 0), 0);
  const totalOccupancyPercent = holidayHomes.length > 0 ? Math.round((activeStaysCount / holidayHomes.length) * 100) : 0;

  // Normalized Stay Date Bounds
  const normalizedStayBounds = useMemo(
    () => normalizeDateRange(fromStayDate, toStayDate),
    [fromStayDate, toStayDate]
  );

  // Filtered Bookings Roster (filters stays overlapping [fromStayDate, toStayDate])
  const filteredBookings = useMemo(() => {
    return holidayHomeBookings.filter((b) => {
      if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
      if (propertyTypeFilter !== 'All' && b.propertyType !== propertyTypeFilter) return false;
      if (channelFilter !== 'All' && b.channel !== channelFilter) return false;
      if (normalizedStayBounds.from && b.checkOutDate < normalizedStayBounds.from) return false;
      if (normalizedStayBounds.to && b.checkInDate > normalizedStayBounds.to) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const mId = b.id.toLowerCase().includes(q);
        const mOta = b.otaBookingRef?.toLowerCase().includes(q);
        const mGuest = b.guestDetails.name.toLowerCase().includes(q);
        const mProp = b.propertyName.toLowerCase().includes(q);
        const mPermit = b.dtcmPermitNumber.toLowerCase().includes(q);
        return mId || mOta || mGuest || mProp || mPermit;
      }
      return true;
    });
  }, [holidayHomeBookings, statusFilter, propertyTypeFilter, channelFilter, normalizedStayBounds, searchQuery]);

  const handleExportHolidayBookingsCsv = () => {
    const headers = [
      'Booking ID',
      'OTA Ref',
      'Channel',
      'Property',
      'Type',
      'DTCM Permit',
      'Guest Name',
      'Phone',
      'Check-In',
      'Check-Out',
      'Nights',
      'Adults',
      'Kids',
      'Net Paid AED',
      'Security Deposit AED',
      'Status'
    ];
    const esc = (v: string | undefined) => `"${(v || '').replace(/"/g, '""')}"`;
    const rows = filteredBookings.map((b) => [
      esc(b.id),
      esc(b.otaBookingRef),
      esc(b.channel),
      esc(b.propertyName),
      esc(b.propertyType),
      esc(b.dtcmPermitNumber),
      esc(b.guestDetails.name),
      esc(b.guestDetails.phone),
      esc(b.checkInDate),
      esc(b.checkOutDate),
      b.nights,
      b.guests.adults,
      b.guests.kids,
      b.financials.netPaidAED.toFixed(2),
      b.financials.securityDepositAED.toFixed(2),
      esc(b.bookingStatus)
    ]);

    const slug =
      normalizedStayBounds.from || normalizedStayBounds.to
        ? `${normalizedStayBounds.from || 'start'}_to_${normalizedStayBounds.to || 'end'}`
        : 'all-stays';
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste-holiday-homes-${slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Exported ${filteredBookings.length} holiday home stay(s) to CSV.`);
  };

  // Filtered Residences
  const filteredResidences = useMemo(() => {
    return holidayHomes.filter((h) => {
      if (inventoryTypeFilter !== 'All' && h.propertyType !== inventoryTypeFilter) return false;
      return true;
    });
  }, [holidayHomes, inventoryTypeFilter]);

  // Handlers for Residence creation & editing
  const openCreateResidence = () => {
    setResidenceToEdit(null);
    setResName('');
    setResType('Penthouse');
    setResLocation('Palm Jumeirah, Crescent West, Dubai');
    setResBedrooms(3);
    setResBathrooms(3);
    setResMaxAdults(6);
    setResMaxKids(2);
    setResNightlyRate(2500);
    setResCleaningFee(350);
    setResSecurityDeposit(2000);
    setResDtcmPermit(`DTCM-DXB-${Math.floor(10000 + Math.random() * 90000)}`);
    setResSmartLock(`${Math.floor(1000 + Math.random() * 9000)}#`);
    setResSizeSqFt(2200);
    setResFloor('Penthouse Level');
    setResView('Arabian Gulf Panoramic Horizon');
    setResAmenities('Private infinity plunge pool, Full sea view, Fully equipped designer kitchen, High-speed WiFi');
    setResCoverImage('/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg');
    setResGallery([
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
    ]);
    setIsResidenceModalOpen(true);
  };

  const openEditResidence = (home: HolidayHomeRoom) => {
    setResidenceToEdit(home);
    setResName(home.name);
    setResType(home.propertyType);
    setResLocation(home.location);
    setResBedrooms(home.bedrooms);
    setResBathrooms(home.bathrooms);
    setResMaxAdults(home.maxAdults);
    setResMaxKids(home.maxKids);
    setResNightlyRate(home.nightlyRateAED);
    setResCleaningFee(home.cleaningFeeAED);
    setResSecurityDeposit(home.securityDepositAED);
    setResDtcmPermit(home.dtcmPermitNumber || 'DTCM-PALM-77491');
    setResSmartLock(home.smartLockCode || '4491#');
    setResSizeSqFt(home.sizeSqFt || 2200);
    setResFloor(home.floor || 'Level 18');
    setResView(home.view || 'Skyline & Water View');
    setResAmenities(home.amenities.join(', '));
    setResCoverImage(home.images[0] || '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg');
    setResGallery(home.images.length > 0 ? home.images : ['/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg']);
    setIsResidenceModalOpen(true);
  };

  const handleSaveResidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resName.trim()) return;

    const finalGallery = resGallery.length > 0 ? resGallery : [resCoverImage];

    if (residenceToEdit) {
      updateHolidayHome({
        ...residenceToEdit,
        name: resName.trim(),
        propertyType: resType,
        location: resLocation.trim(),
        bedrooms: resBedrooms,
        bathrooms: resBathrooms,
        maxAdults: resMaxAdults,
        maxKids: resMaxKids,
        nightlyRateAED: resNightlyRate,
        cleaningFeeAED: resCleaningFee,
        securityDepositAED: resSecurityDeposit,
        dtcmPermitNumber: resDtcmPermit,
        smartLockCode: resSmartLock,
        sizeSqFt: resSizeSqFt,
        floor: resFloor,
        view: resView,
        amenities: resAmenities.split(',').map((s) => s.trim()).filter(Boolean),
        images: finalGallery
      });
    } else {
      addHolidayHome({
        id: `hh-${Date.now()}`,
        name: resName.trim(),
        propertyType: resType,
        location: resLocation.trim(),
        bedrooms: resBedrooms,
        bathrooms: resBathrooms,
        maxAdults: resMaxAdults,
        maxKids: resMaxKids,
        nightlyRateAED: resNightlyRate,
        cleaningFeeAED: resCleaningFee,
        securityDepositAED: resSecurityDeposit,
        dtcmPermitNumber: resDtcmPermit,
        smartLockCode: resSmartLock,
        sizeSqFt: resSizeSqFt,
        floor: resFloor,
        view: resView,
        amenities: resAmenities.split(',').map((s) => s.trim()).filter(Boolean),
        availabilityStatus: 'Available',
        images: finalGallery
      });
    }

    setIsResidenceModalOpen(false);
    notifySuccess(residenceToEdit ? `Updated residence "${resName.trim()}".` : `Added residence "${resName.trim()}".`);
  };

  // Image Upload Handlers for Residence
  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setResCoverImage(dataUrl);
        setResGallery((prev) => (prev.includes(dataUrl) ? prev : [dataUrl, ...prev]));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          setResGallery((prev) => (prev.includes(dataUrl) ? prev : [...prev, dataUrl]));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // Open booking modal preselected with property
  const handleOpenBookingModalForProperty = (propId: string) => {
    setBookingPropId(propId);
    setPreselectedPropertyId(propId);
    setBookingFormError(null);
    setIsNewBookingModalOpen(true);
  };

  // Submit New Booking
  const handleCreateBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingProperty || !guestName.trim()) {
      setBookingFormError('Guest name and valid residence selection are required.');
      return;
    }
    setBookingFormError(null);

    const newBooking = createHolidayHomeBooking({
      propertyId: selectedBookingProperty.id,
      propertyName: selectedBookingProperty.name,
      propertyType: selectedBookingProperty.propertyType,
      location: selectedBookingProperty.location,
      checkInDate,
      checkOutDate,
      nights: computedNights,
      guests: {
        adults: guestAdults,
        kids: guestKids,
        infants: guestInfants
      },
      guestDetails: {
        name: guestName.trim(),
        email: guestEmail || 'guest@celesteholidays.com',
        phone: guestPhone || '+971 50 123 4567',
        passportOrEid: passportOrEid || 'DXB-GUEST-001',
        nationality,
        flightNumber: flightNumber || undefined,
        estimatedArrivalTime: estimatedArrival,
        specialRequests
      },
      financials: {
        nightlyRateAED: selectedBookingProperty.nightlyRateAED,
        roomSubtotalAED: bookingPricing.roomSubtotal,
        cleaningFeeAED: bookingPricing.cleaningFee,
        tourismDirhamFeeAED: bookingPricing.tourismDirham,
        securityDepositAED: bookingPricing.deposit,
        discountAED: customDiscountAED,
        grossTotalAED: bookingPricing.netTotal,
        netPaidAED: bookingPricing.netTotal
      },
      addOns: {
        airportTransfer: addAirportTransfer,
        transferCostAED: addAirportTransfer ? 350 : 0,
        dailyHousekeeping: addDailyHousekeeping,
        housekeepingCostAED: addDailyHousekeeping ? computedNights * 120 : 0,
        privateChef: addPrivateChef,
        yachtCharterBundle: addYachtCharter
      },
      channel: bookingChannel,
      paymentStatus,
      depositStatus: 'Pre-Authorized',
      bookingStatus: 'Confirmed',
      smartLockCode: selectedBookingProperty.smartLockCode || '4410#',
      dtcmPermitNumber: selectedBookingProperty.dtcmPermitNumber || 'DTCM-PALM-77491'
    });

    setIsNewBookingModalOpen(false);
    setViewingVoucher(newBooking);
    notifySuccess(`Confirmed stay ${newBooking.id} for ${newBooking.guestDetails.name}.`);
  };

  // Execute Check-Out / Inspection
  const handleExecuteCheckOut = () => {
    if (!inspectingBooking) return;
    updateHolidayHomeBookingStatus(inspectingBooking.id, 'Checked Out', inspectionNotes);
    updateHolidayHomeDepositStatus(inspectingBooking.id, depositAction);
    notifySuccess(`Checked out ${inspectingBooking.guestDetails.name} · Deposit ${depositAction}.`);
    setInspectingBooking(null);
    setInspectionNotes('');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* ================= 1. HEADER & KPI DASHBOARD ================= */}
      <div className="bg-white border border-slate-200 p-6 rounded-[12px]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#00388f]">
              Hospitality & Short-Term Leasing · DTCM Licensed Operator
            </p>
            <h1 className="text-2xl font-bold font-display tracking-tight text-slate-900 mt-1">
              Holiday Homes & Rooms Reservation System
            </h1>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl">
              Dedicated short-term rental management and room booking engine for luxury beachfront penthouses, Palm Jumeirah villas, serviced suites, and 5-star Armani residences.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setPreselectedPropertyId(holidayHomes[0]?.id || '');
                setIsNewBookingModalOpen(true);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
              <span>New Room Booking</span>
            </button>

            {currentUser?.role === 'super_admin' && (
              <button
                type="button"
                onClick={openCreateResidence}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-[#f4f5f8] border border-slate-200 hover:border-[#00388f]/40 hover:text-[#00388f] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Building className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Add Residence / Suite</span>
              </button>
            )}
          </div>
        </div>

        {/* KPI Metric Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] bg-[#f4f5f8]/60 mt-5">
          <div className="p-3.5">
            <span className="text-[11px] font-medium text-slate-500 block">Occupied Active Stays</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#00388f] font-mono tabular-nums">{activeStaysCount}</span>
              <span className="text-[11px] text-slate-500 font-mono">Live In-House</span>
            </div>
          </div>

          <div className="p-3.5">
            <span className="text-[11px] font-medium text-slate-500 block">Confirmed Arrivals</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#00388f] font-mono tabular-nums">{confirmedArrivalsCount}</span>
              <span className="text-[11px] text-slate-500 font-mono">Upcoming</span>
            </div>
          </div>

          <div className="p-3.5">
            <span className="text-[11px] font-medium text-slate-500 block">Managed Residences</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-slate-900 font-mono tabular-nums">{holidayHomes.length}</span>
              <span className="text-[11px] text-slate-500 font-mono">Suites & Villas</span>
            </div>
          </div>

          <div className="p-3.5">
            <span className="text-[11px] font-medium text-slate-500 block">Occupancy Rate</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-xl font-bold text-[#00388f] font-mono tabular-nums">{totalOccupancyPercent}%</span>
              <span className="text-[11px] text-slate-500 font-mono">Monthly Rate</span>
            </div>
          </div>

          <div className="p-3.5 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-medium text-slate-500 block">Hospitality Revenue</span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-bold text-[#00388f] font-mono tabular-nums">AED {totalHospitalityRevenue.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 2. SUB-NAVIGATION TABS ================= */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'bookings'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Reservations Roster</span>
            <span className={`px-1.5 py-0.5 rounded-[6px] text-[11px] font-mono tabular-nums ${
              activeTab === 'bookings' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}>
              {holidayHomeBookings.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('timeline')}
            className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'timeline'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Stay Schedule & Occupancy</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inventory')}
            className={`px-3.5 py-1.5 rounded-[6px] text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'inventory'
                ? 'bg-[#00388f] text-white'
                : 'text-slate-700 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <Home className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Residences & Suites Catalog</span>
            <span className={`px-1.5 py-0.5 rounded-[6px] text-[11px] font-mono tabular-nums ${
              activeTab === 'inventory' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'
            }`}>
              {holidayHomes.length}
            </span>
          </button>
        </div>

        {activeTab === 'bookings' && (
          <div className="flex items-center gap-1 bg-[#f4f5f8] p-1 rounded-[8px] border border-slate-200">
            <button
              type="button"
              onClick={() => setBookingLayout('cards')}
              className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                bookingLayout === 'cards' ? 'bg-[#00388f] text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setBookingLayout('table')}
              className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                bookingLayout === 'table' ? 'bg-[#00388f] text-white' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        )}
      </div>

      {/* ================= 3. TAB 1: RESERVATIONS ROSTER ================= */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 rounded-[12px] border border-slate-200 flex flex-col gap-3 text-xs">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3">
              {/* Search Input */}
              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search guest, booking ref, permit..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[8px] pl-9 pr-3 py-2 text-slate-900 outline-none focus:border-[#00388f] text-xs"
                />
              </div>

              {/* Filter Selects */}
              <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto scrollbar-none">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-800 outline-none cursor-pointer font-semibold text-xs focus:border-[#00388f]"
                >
                  <option value="All">All Booking Statuses</option>
                  <option value="Checked In">Checked In (Live)</option>
                  <option value="Confirmed">Confirmed (Upcoming)</option>
                  <option value="Checked Out">Completed / Checked Out</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                <select
                  value={propertyTypeFilter}
                  onChange={(e) => setPropertyTypeFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-800 outline-none cursor-pointer font-semibold text-xs focus:border-[#00388f]"
                >
                  <option value="All">All Residence Types</option>
                  <option value="Penthouse">Penthouses</option>
                  <option value="Apartment">Apartments</option>
                  <option value="Villa">Villas</option>
                  <option value="Hotel Room">Hotel Suites</option>
                </select>

                <select
                  value={channelFilter}
                  onChange={(e) => setChannelFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-800 outline-none cursor-pointer font-semibold text-xs focus:border-[#00388f]"
                >
                  <option value="All">All Booking Channels</option>
                  <option value="Direct Guest">Direct Guest</option>
                  <option value="Airbnb">Airbnb Luxe</option>
                  <option value="Booking.com">Booking.com</option>
                  <option value="VRBO">VRBO</option>
                  <option value="B2B Wholesale">B2B Travel Agent</option>
                </select>
              </div>
            </div>

            {/* Stay Dates From -> To + Export */}
            <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Stay Dates:</span>
                <FromDateToDateBar
                  compact
                  fromDate={fromStayDate}
                  toDate={toStayDate}
                  onFromDateChange={setFromStayDate}
                  onToDateChange={setToStayDate}
                  onClear={() => {
                    setFromStayDate('');
                    setToStayDate('');
                  }}
                />
              </div>

              <button
                type="button"
                onClick={handleExportHolidayBookingsCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                <span>Export Stays CSV ({filteredBookings.length})</span>
              </button>
            </div>
          </div>

          {/* Bookings Display */}
          {filteredBookings.length === 0 ? (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-[12px] p-6 space-y-3">
              <Home className="w-10 h-10 text-slate-400 mx-auto" strokeWidth={1.75} />
              <div>
                <h3 className="text-base font-bold text-slate-900">No Holiday Home Bookings Found</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No reservations match the selected search or filter criteria. Clear filters or create a direct reservation.
                </p>
              </div>
              {(searchQuery || statusFilter !== 'All' || propertyTypeFilter !== 'All' || channelFilter !== 'All' || fromStayDate || toStayDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('All');
                    setPropertyTypeFilter('All');
                    setChannelFilter('All');
                    setFromStayDate('');
                    setToStayDate('');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>
          ) : bookingLayout === 'cards' ? (
            /* Cards View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBookings.map((res) => {
                const isLive = res.bookingStatus === 'Checked In';
                const isConfirmed = res.bookingStatus === 'Confirmed';
                const isDone = res.bookingStatus === 'Checked Out';

                return (
                  <div
                    key={res.id}
                    className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4 hover:border-[#00388f]/50 transition-colors"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-xs text-[#00388f] bg-blue-50 px-2 py-0.5 rounded-[6px] border border-blue-100">{res.id}</span>
                          {res.otaBookingRef && (
                            <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-mono bg-[#f4f5f8] border border-slate-200 text-slate-600">
                              OTA: {res.otaBookingRef}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                            {res.channel}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 mt-1.5 leading-snug">{res.propertyName}</h3>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>{res.location}</span>
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <span
                          className={`px-2.5 py-1 rounded-[6px] text-[11px] font-mono font-semibold border inline-flex items-center gap-1 ${
                            isLive
                              ? 'bg-blue-50 text-[#00388f] border-blue-200'
                              : isConfirmed
                              ? 'bg-slate-100 text-slate-800 border-slate-200'
                              : isDone
                              ? 'bg-slate-50 text-slate-500 border-slate-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {res.bookingStatus}
                        </span>
                        <span className="text-[11px] text-slate-500 block font-mono mt-1">
                          Permit: {res.dtcmPermitNumber}
                        </span>
                      </div>
                    </div>

                    {/* Dates Banner */}
                    <div className="border-t border-b border-slate-200 py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[11px] text-slate-500 uppercase font-mono block">Check-in</span>
                        <span className="font-bold text-slate-900 font-mono tabular-nums">{res.checkInDate}</span>
                        <span className="text-[11px] text-slate-500 block font-mono">From 15:00</span>
                      </div>
                      <div className="text-center px-3 py-1.5 rounded-[8px] bg-[#f4f5f8] border border-slate-200">
                        <span className="text-xs font-bold text-[#00388f] font-mono tabular-nums block">{res.nights} Nights</span>
                        <span className="text-[11px] text-slate-500 font-mono">Duration</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-500 uppercase font-mono block">Check-out</span>
                        <span className="font-bold text-slate-900 font-mono tabular-nums">{res.checkOutDate}</span>
                        <span className="text-[11px] text-slate-500 block font-mono">Until 11:00</span>
                      </div>
                    </div>

                    {/* Guest & Key Info */}
                    <div className="grid grid-cols-2 divide-x divide-slate-200 text-xs">
                      <div className="pr-3 space-y-1">
                        <span className="text-[11px] text-slate-500 uppercase font-mono block">Guest Roster</span>
                        <span className="font-bold text-slate-900 block truncate">{res.guestDetails.name}</span>
                        <span className="text-[11px] font-mono text-slate-600 block">{res.guestDetails.phone}</span>
                        <span className="text-[11px] text-slate-500">
                          {res.guests.adults} Adults · {res.guests.kids} Kids ({res.guestDetails.nationality || 'Guest'})
                        </span>
                      </div>

                      <div className="pl-3 space-y-1">
                        <span className="text-[11px] text-slate-500 uppercase font-mono block">Smart Lock & Security</span>
                        <div className="flex items-center gap-1.5 font-mono text-[#00388f] font-bold">
                          <Key className="w-3.5 h-3.5 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>PIN: {res.smartLockCode || '4410#'}</span>
                        </div>
                        <span className="text-[11px] text-slate-700 block font-mono tabular-nums">
                          Deposit: AED {res.financials.securityDepositAED} ({res.depositStatus})
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate font-mono tabular-nums">
                          Paid: AED {res.financials.netPaidAED.toLocaleString()} ({res.paymentStatus})
                        </span>
                      </div>
                    </div>

                    {/* Add-on Badges */}
                    {res.addOns && (res.addOns.airportTransfer || res.addOns.dailyHousekeeping || res.addOns.privateChef) && (
                      <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-medium pt-1">
                        {res.addOns.airportTransfer && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-blue-50 text-[#00388f] border border-blue-200 flex items-center gap-1">
                            <Car className="w-3 h-3" strokeWidth={1.75} /> Airport Transfer
                          </span>
                        )}
                        {res.addOns.dailyHousekeeping && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-blue-50 text-[#00388f] border border-blue-200 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" strokeWidth={1.75} /> Daily Housekeeping
                          </span>
                        )}
                        {res.addOns.privateChef && (
                          <span className="px-2 py-0.5 rounded-[6px] bg-blue-50 text-[#00388f] border border-blue-200 flex items-center gap-1">
                            <Coffee className="w-3 h-3" strokeWidth={1.75} /> Private Chef
                          </span>
                        )}
                      </div>
                    )}

                    {/* Actions Toolbar */}
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isConfirmed && (
                          <button
                            type="button"
                            onClick={() => {
                              updateHolidayHomeBookingStatus(res.id, 'Checked In');
                              notifySuccess(`Checked in ${res.guestDetails.name} · PIN ${res.smartLockCode || '4410#'} active.`);
                            }}
                            className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Key className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Check In & Issue PIN</span>
                          </button>
                        )}

                        {isLive && (
                          <button
                            type="button"
                            onClick={() => {
                              setInspectingBooking(res);
                              setInspectionNotes('');
                              setDepositAction('Refunded');
                            }}
                            className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                            <span>Check Out & Release Deposit</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setViewingVoucher(res)}
                          className="px-3 py-1.5 rounded-[8px] bg-white hover:bg-[#f4f5f8] text-slate-700 border border-slate-200 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                          <span>Stay Voucher</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Cancel stay booking?',
                            message: `Cancel booking ${res.id} for ${res.guestDetails.name} (${res.propertyName})?`,
                            confirmLabel: 'Cancel stay',
                            cancelLabel: 'Keep stay',
                            severity: 'error'
                          });
                          if (!ok) return;
                          deleteHolidayHomeBooking(res.id);
                          notifyWarning(`Stay booking ${res.id} removed.`);
                        }}
                        className="p-1.5 rounded-[8px] text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Cancel Stay"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Table View */
            <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#f4f5f8] border-b border-slate-200 text-slate-600 uppercase font-mono text-[11px] tracking-wider">
                      <th className="py-3 px-3">Booking ID</th>
                      <th className="py-3 px-3">Guest</th>
                      <th className="py-3 px-3">Property</th>
                      <th className="py-3 px-3">Check-in / Out</th>
                      <th className="py-3 px-3">Nights</th>
                      <th className="py-3 px-3">Smart PIN</th>
                      <th className="py-3 px-3">Total Paid</th>
                      <th className="py-3 px-3">Deposit</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredBookings.map((res) => (
                      <tr key={res.id} className="hover:bg-[#f4f5f8]/60 transition-colors">
                        <td className="py-3 px-3 font-mono">
                          <span className="font-bold text-[#00388f] block">{res.id}</span>
                          <span className="text-[11px] text-slate-500">{res.channel}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-slate-900 block">{res.guestDetails.name}</span>
                          <span className="text-[11px] font-mono text-slate-500">{res.guestDetails.phone}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-slate-900 block line-clamp-1 max-w-[180px]">
                            {res.propertyName}
                          </span>
                          <span className="text-[11px] text-[#00388f] font-mono">{res.propertyType}</span>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[11px]">
                          <span className="text-slate-900 font-semibold block">{res.checkInDate}</span>
                          <span className="text-slate-500 block">{res.checkOutDate}</span>
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums font-bold text-slate-900">
                          {res.nights} N
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-[#00388f]">
                          {res.smartLockCode || '4410#'}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                          AED {res.financials.netPaidAED.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-[11px] whitespace-nowrap">
                          <span className="text-slate-800 font-bold">AED {res.financials.securityDepositAED}</span>
                          <span className="text-[11px] text-slate-500 block font-mono">({res.depositStatus})</span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-semibold border whitespace-nowrap ${
                              res.bookingStatus === 'Checked In'
                                ? 'bg-blue-50 text-[#00388f] border-blue-200'
                                : res.bookingStatus === 'Confirmed'
                                ? 'bg-slate-100 text-slate-800 border-slate-200'
                                : 'bg-slate-50 text-slate-500 border-slate-200'
                            }`}
                          >
                            {res.bookingStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setViewingVoucher(res)}
                            className="p-1.5 rounded-[8px] bg-white hover:bg-[#f4f5f8] text-[#00388f] border border-slate-200 transition-colors cursor-pointer mr-1"
                            title="Digital Stay Voucher"
                          >
                            <Printer className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= 4. TAB 2: STAY TIMELINE & OCCUPANCY ================= */}
      {activeTab === 'timeline' && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-6 space-y-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#00388f] font-semibold">
              Occupancy Matrix & Housekeeping Turnaround
            </p>
            <h2 className="text-xl font-display font-bold tracking-tight text-slate-900 mt-1">
              Live Residence Occupancy Schedule
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Live timeline of in-house guests, key handovers, and upcoming check-ins across the Dubai portfolio.
            </p>
          </div>

          <div className="space-y-4">
            {holidayHomes.map((home) => {
              const activeBooking = holidayHomeBookings.find(
                (b) => b.propertyId === home.id && (b.bookingStatus === 'Checked In' || b.bookingStatus === 'Confirmed')
              );

              return (
                <div key={home.id} className="bg-[#f4f5f8]/60 p-4 rounded-[12px] border border-slate-200 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-[8px] overflow-hidden bg-white border border-slate-200 shrink-0">
                        <img
                          src={home.images[0] || '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'}
                          alt={home.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{home.name}</h4>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {home.bedrooms} BR · {home.bathrooms} BA · {home.location} · DTCM: {home.dtcmPermitNumber || 'Permit Approved'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="font-mono tabular-nums text-xs font-bold text-[#00388f]">
                        AED {home.nightlyRateAED} / Night
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenBookingModalForProperty(home.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Book Dates</span>
                      </button>
                    </div>
                  </div>

                  {/* Active stay banner or Available indicator */}
                  {activeBooking ? (
                    <div
                      onClick={() => setViewingVoucher(activeBooking)}
                      className={`p-3 rounded-[8px] border flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer transition-colors hover:border-[#00388f] ${
                        activeBooking.bookingStatus === 'Checked In'
                          ? 'bg-blue-50 border-blue-200 text-[#00388f]'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Key className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                        <div>
                          <span className="font-bold text-xs text-slate-900 block">
                            Guest: {activeBooking.guestDetails.name} ({activeBooking.guestDetails.nationality || 'Guest'})
                          </span>
                          <span className="text-[11px] text-slate-600 font-mono tabular-nums">
                            {activeBooking.checkInDate} to {activeBooking.checkOutDate} ({activeBooking.nights} Nights) · Smart PIN: {activeBooking.smartLockCode}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-mono shrink-0">
                        <span className="px-2 py-0.5 rounded-[6px] bg-white font-semibold border border-current text-[11px]">
                          {activeBooking.bookingStatus.toUpperCase()}
                        </span>
                        <span className="text-slate-900 font-bold tabular-nums">
                          AED {activeBooking.financials.netPaidAED.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-[8px] bg-white border border-slate-200 text-slate-600 text-xs flex items-center justify-between gap-2 flex-wrap">
                      <span className="flex items-center gap-2 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                        <span>Vacant & Sanitized · Ready for Instant Check-in</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        Keys in Smart Lockbox ({home.smartLockCode || '4410#'})
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= 5. TAB 3: RESIDENCES & SUITES CATALOG ================= */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* Header Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 p-4 rounded-[12px]">
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
              {['All', 'Penthouse', 'Apartment', 'Villa', 'Hotel Room'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setInventoryTypeFilter(type)}
                  className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    inventoryTypeFilter === type
                      ? 'bg-[#00388f] text-white'
                      : 'bg-[#f4f5f8] text-slate-600 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  {type === 'All' ? 'All Portfolio' : type}
                </button>
              ))}
            </div>

            {currentUser?.role === 'super_admin' && (
              <button
                type="button"
                onClick={openCreateResidence}
                className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold rounded-[8px] flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                <span>Add Residence</span>
              </button>
            )}
          </div>

          {filteredResidences.length === 0 ? (
            <div className="text-center py-12 bg-white border border-slate-200 rounded-[12px] p-6 space-y-3">
              <Building className="w-10 h-10 text-slate-400 mx-auto" strokeWidth={1.75} />
              <div>
                <h3 className="text-base font-bold text-slate-900">No Residences Match Filter</h3>
                <p className="text-xs text-slate-500 mt-1">
                  No holiday homes found under category "{inventoryTypeFilter}".
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInventoryTypeFilter('All')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Show All Portfolio</span>
              </button>
            </div>
          ) : (
            /* Properties Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredResidences.map((room) => {
                const isOccupied = room.availabilityStatus === 'Booked';

                return (
                  <div
                    key={room.id}
                    className="bg-white border border-slate-200 rounded-[12px] overflow-hidden hover:border-[#00388f]/50 flex flex-col justify-between transition-colors"
                  >
                    {/* Photo Container */}
                    <div className="relative aspect-[16/9] w-full bg-slate-100 overflow-hidden border-b border-slate-200">
                      <img
                        src={room.images[0] || '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'}
                        alt={room.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/65 via-transparent to-transparent" />

                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className="bg-white/95 text-[#00388f] font-mono text-[11px] uppercase font-bold px-2.5 py-0.5 rounded-[6px] border border-blue-200">
                          {room.propertyType}
                        </span>
                        <span
                          className={`text-[11px] font-mono px-2.5 py-0.5 rounded-[6px] border font-semibold ${
                            isOccupied
                              ? 'bg-[#fff8e6] text-[#5f3b07] border-[#fde2a4]'
                              : 'bg-[#00388f] text-white border-[#00388f]'
                          }`}
                        >
                          {room.availabilityStatus}
                        </span>
                      </div>

                      <div className="absolute top-3 right-3 flex items-center gap-1">
                        {currentUser?.role === 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => openEditResidence(room)}
                            className="p-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 transition-colors cursor-pointer"
                            title="Edit Residence"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between">
                        <div>
                          <h3 className="text-base font-bold text-white">{room.name}</h3>
                          <p className="text-xs text-slate-200 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-blue-200 shrink-0" strokeWidth={1.75} />
                            <span>{room.location}</span>
                          </p>
                        </div>
                        <div className="text-right font-mono bg-white/95 px-2.5 py-1 rounded-[8px] border border-slate-200">
                          <span className="text-[11px] text-slate-500 block uppercase font-mono">From</span>
                          <span className="text-base font-bold text-[#00388f] tabular-nums">
                            AED {room.nightlyRateAED}
                          </span>
                          <span className="text-[11px] text-slate-500 block font-mono">/ night</span>
                        </div>
                      </div>
                    </div>

                    {/* Body Content */}
                    <div className="p-5 space-y-4 text-xs">
                      {/* Specs Matrix */}
                      <div className="grid grid-cols-4 divide-x divide-slate-200 border border-slate-200 rounded-[8px] bg-[#f4f5f8]/60 text-center font-mono">
                        <div className="py-2.5 px-1">
                          <span className="text-[11px] text-slate-500 block">Bedrooms</span>
                          <span className="font-bold text-slate-900 text-xs tabular-nums">{room.bedrooms} BR</span>
                        </div>
                        <div className="py-2.5 px-1">
                          <span className="text-[11px] text-slate-500 block">Baths</span>
                          <span className="font-bold text-slate-900 text-xs tabular-nums">{room.bathrooms} BA</span>
                        </div>
                        <div className="py-2.5 px-1">
                          <span className="text-[11px] text-slate-500 block">Max Adults</span>
                          <span className="font-bold text-slate-900 text-xs tabular-nums">{room.maxAdults} Guests</span>
                        </div>
                        <div className="py-2.5 px-1">
                          <span className="text-[11px] text-slate-500 block">DTCM</span>
                          <span className="font-bold text-[#00388f] text-[11px] truncate block" title={room.dtcmPermitNumber}>
                            {room.dtcmPermitNumber ? 'Verified' : 'Approved'}
                          </span>
                        </div>
                      </div>

                      {/* Amenities List */}
                      <div>
                        <span className="text-[11px] uppercase font-mono tracking-wider text-slate-500 block mb-1.5 font-semibold">
                          Property Highlights & Luxuries
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {room.amenities.map((am, i) => (
                            <span
                              key={i}
                              className="bg-[#f4f5f8] text-slate-700 px-2.5 py-1 rounded-[6px] text-[11px] border border-slate-200"
                            >
                              {am}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="pt-3 flex items-center justify-between border-t border-slate-200 text-[11px] text-slate-500">
                        <div className="font-mono tabular-nums">
                          <span className="block">Cleaning: AED {room.cleaningFeeAED}</span>
                          <span className="block">Deposit: AED {room.securityDepositAED}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenBookingModalForProperty(room.id)}
                            className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors cursor-pointer"
                          >
                            Book Stay Now
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL 1: NEW ROOM BOOKING RESERVATION ================= */}
      {isNewBookingModalOpen && selectedBookingProperty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl overflow-hidden max-h-[94vh] flex flex-col font-sans">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-white flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase font-mono tracking-wider bg-blue-50 text-[#00388f] border border-blue-200">
                    Hospitality Reservation Engine
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    DTCM Compliant Short-Term Stay
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mt-1">
                  Book Holiday Home / Suite: {selectedBookingProperty.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNewBookingModalOpen(false)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleCreateBooking} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs">
              {/* Step 1: Select Residence */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>1. Selected Residence / Suite</span>
                </label>
                <select
                  value={bookingPropId}
                  onChange={(e) => setBookingPropId(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer"
                >
                  {holidayHomes.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} — {h.propertyType} ({h.bedrooms} BR) — AED {h.nightlyRateAED}/night
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 2: Stay Dates & Duration */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>2. Stay Dates & Nights Duration</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-[12px] border border-slate-200">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Check-in Date *</label>
                    <input
                      type="date"
                      required
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-xs outline-none focus:border-[#00388f]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Check-out Date *</label>
                    <input
                      type="date"
                      required
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-xs outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>
                <div className="text-right text-[11px] font-mono text-[#00388f] font-bold">
                  Duration: {computedNights} Nights Stay
                </div>
              </div>

              {/* Step 3: Guests Count */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>3. Guest Numbers</span>
                </label>
                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-[12px] border border-slate-200">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Adults (12+)</label>
                    <input
                      type="number"
                      min={1}
                      max={selectedBookingProperty.maxAdults}
                      value={guestAdults}
                      onChange={(e) => setGuestAdults(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 font-mono text-center outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Kids (2-11)</label>
                    <input
                      type="number"
                      min={0}
                      max={selectedBookingProperty.maxKids}
                      value={guestKids}
                      onChange={(e) => setGuestKids(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 font-mono text-center outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Infants (0-2)</label>
                    <input
                      type="number"
                      min={0}
                      value={guestInfants}
                      onChange={(e) => setGuestInfants(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 font-mono text-center outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Step 4: Lead Guest Details & Passport/ID */}
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>4. Lead Guest Contact & KYC</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Guest Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. David Miller"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold outline-none focus:border-[#00388f]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">WhatsApp / Phone *</label>
                    <input
                      type="text"
                      required
                      placeholder="+971 50 123 4567"
                      value={guestPhone}
                      onChange={(e) => setGuestPhone(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono outline-none focus:border-[#00388f]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="guest@domain.com"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Passport or Emirates ID No *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 784-1988-1234567-1 or P-9941028"
                      value={passportOrEid}
                      onChange={(e) => setPassportOrEid(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Nationality</label>
                    <input
                      type="text"
                      placeholder="e.g. British, Swiss, Emirati"
                      value={nationality}
                      onChange={(e) => setNationality(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Flight Number (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. EK 002"
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Estimated Arrival Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 15:30"
                      value={estimatedArrival}
                      onChange={(e) => setEstimatedArrival(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 font-mono outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Step 5: Luxury Add-ons */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>5. Concierge & Hospitality Add-ons</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 cursor-pointer hover:border-[#00388f]">
                    <input
                      type="checkbox"
                      checked={addAirportTransfer}
                      onChange={(e) => setAddAirportTransfer(e.target.checked)}
                      className="rounded accent-[#00388f] w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">VIP Airport Chauffeur (+AED 350)</span>
                      <span className="text-[11px] text-slate-500">Mercedes V-Class or Lexus sedan pickup</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 cursor-pointer hover:border-[#00388f]">
                    <input
                      type="checkbox"
                      checked={addDailyHousekeeping}
                      onChange={(e) => setAddDailyHousekeeping(e.target.checked)}
                      className="rounded accent-[#00388f] w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">Daily Housekeeping (+AED 120/night)</span>
                      <span className="text-[11px] text-slate-500">Towel & linen refresh, kitchen tidy</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 cursor-pointer hover:border-[#00388f]">
                    <input
                      type="checkbox"
                      checked={addPrivateChef}
                      onChange={(e) => setAddPrivateChef(e.target.checked)}
                      className="rounded accent-[#00388f] w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">Private Chef In-Suite (+AED 850)</span>
                      <span className="text-[11px] text-slate-500">Gourmet multi-course dinner preparation</span>
                    </div>
                  </label>

                  <label className="flex items-center gap-2 p-2.5 rounded-[8px] bg-slate-50 border border-slate-200 cursor-pointer hover:border-[#00388f]">
                    <input
                      type="checkbox"
                      checked={addYachtCharter}
                      onChange={(e) => setAddYachtCharter(e.target.checked)}
                      className="rounded accent-[#00388f] w-4 h-4 cursor-pointer"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">Sunset Yacht Cruise Bundle (+AED 1,500)</span>
                      <span className="text-[11px] text-slate-500">2-hour private yacht cruise for guests</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Step 6: Channel & Payment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Booking Channel</label>
                  <select
                    value={bookingChannel}
                    onChange={(e) => setBookingChannel(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold outline-none cursor-pointer"
                  >
                    <option value="Direct Guest">Direct Guest (Website / Walk-in)</option>
                    <option value="Airbnb">Airbnb Luxe</option>
                    <option value="Booking.com">Booking.com</option>
                    <option value="VRBO">VRBO</option>
                    <option value="B2B Wholesale">B2B Travel Wholesaler</option>
                    <option value="Direct Walk-in">Direct Walk-in / Phone</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 block mb-1 font-semibold">Payment Method</label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold outline-none cursor-pointer"
                  >
                    <option value="Paid Online">Paid Online (Stripe UAE / Credit Card)</option>
                    <option value="Deposit Paid (Balance at Check-in)">Deposit Paid (Balance at Check-in)</option>
                    <option value="B2B Credit Line">B2B Agent Credit Line</option>
                    <option value="Cash / Bank Transfer">Cash / Bank Transfer on Arrival</option>
                  </select>
                </div>
              </div>

              {/* Live Financial Breakdown */}
              <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-2 font-mono text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Room Rate ({computedNights} Nights × AED {selectedBookingProperty.nightlyRateAED}):</span>
                  <span className="text-slate-900 font-bold">AED {bookingPricing.roomSubtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>One-Time Professional Cleaning Fee:</span>
                  <span className="text-slate-900 font-bold">AED {bookingPricing.cleaningFee}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>DTCM Tourism Dirham Fee ({selectedBookingProperty.bedrooms} BR × AED 15 × {computedNights} N):</span>
                  <span className="text-slate-900 font-semibold">AED {bookingPricing.tourismDirham}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Refundable Security Deposit (Hold):</span>
                  <span className="text-slate-900 font-semibold">AED {bookingPricing.deposit}</span>
                </div>
                {bookingPricing.addOnsTotal > 0 && (
                  <div className="flex justify-between text-[#00388f]">
                    <span>Selected Hospitality Add-ons:</span>
                    <span className="font-bold">+AED {bookingPricing.addOnsTotal}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-slate-600">
                  <span>Courtesy Discount (Manual Waiver):</span>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-400">-AED</span>
                    <input
                      type="number"
                      min={0}
                      value={customDiscountAED}
                      onChange={(e) => setCustomDiscountAED(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-20 bg-white border border-slate-200 rounded-[8px] px-2 py-0.5 text-right text-slate-900 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex justify-between text-base font-bold text-[#00388f]">
                  <span>Total Due & Confirmed:</span>
                  <span>AED {bookingPricing.netTotal.toLocaleString()}</span>
                </div>
              </div>

              {bookingFormError && (
                <MuiAlert severity="error" dense onClose={() => setBookingFormError(null)}>
                  {bookingFormError}
                </MuiAlert>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewBookingModalOpen(false)}
                  className="px-4 py-2.5 rounded-[8px] text-slate-600 hover:text-slate-900 bg-white border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Confirm Stay & Issue Smart PIN</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: DIGITAL STAY VOUCHER & KEY PASS ================= */}
      {viewingVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00388f]" />
                  <span>DTCM Registered Holiday Home Vacation Pass</span>
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">Stay Confirmation & Key Code</h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingVoucher(null)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-3 text-xs">
              <div className="flex justify-between items-start pb-2 border-b border-slate-200">
                <div>
                  <span className="text-[11px] text-slate-400 uppercase font-mono block">Booking Ref</span>
                  <span className="font-mono text-base font-bold text-[#00388f]">{viewingVoucher.id}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 uppercase font-mono block">Permit</span>
                  <span className="font-mono text-xs text-slate-800 font-bold">{viewingVoucher.dtcmPermitNumber}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-500">Residence:</span>
                  <span className="font-bold text-slate-900 text-right max-w-[240px] truncate">{viewingVoucher.propertyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Address / Location:</span>
                  <span className="text-slate-700 text-right max-w-[240px] truncate">{viewingVoucher.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Guest Name:</span>
                  <span className="font-bold text-slate-900">{viewingVoucher.guestDetails.name}</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-500">Check-in:</span>
                  <span className="text-slate-900 font-bold">{viewingVoucher.checkInDate} (15:00)</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-500">Check-out:</span>
                  <span className="text-slate-900 font-bold">{viewingVoucher.checkOutDate} (11:00)</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-500">Total Nights:</span>
                  <span className="text-slate-900 font-bold">{viewingVoucher.nights} Nights</span>
                </div>
                <div className="flex justify-between font-mono">
                  <span className="text-slate-500">Total Paid:</span>
                  <span className="font-bold text-[#00388f]">AED {viewingVoucher.financials.netPaidAED.toLocaleString()}</span>
                </div>
              </div>

              {/* Smart Lock Key Card */}
              <div className="bg-blue-50 p-3.5 rounded-[8px] border border-blue-200 text-center space-y-1">
                <span className="text-[11px] text-[#00388f] font-mono uppercase font-bold tracking-wider block flex items-center justify-center gap-1">
                  <Key className="w-3.5 h-3.5 text-[#00388f]" /> Smart Keyless Entry Code
                </span>
                <span className="text-2xl font-bold font-mono text-[#00388f] tracking-widest block">
                  {viewingVoucher.smartLockCode || '4410#'}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Press PIN followed by '#' on the front door keypad for instant entry.
                </span>
              </div>

              {/* QR Code Scan */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-500 uppercase font-mono block">Building Pass QR</span>
                  <span className="text-[11px] font-mono text-slate-600">Gate security validation</span>
                </div>
                <QrCode className="w-10 h-10 text-[#00388f]" />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Guest Pass</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: ADD / EDIT RESIDENCE ================= */}
      {isResidenceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-3xl overflow-hidden max-h-[94vh] flex flex-col font-sans">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-white flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                  Portfolio Inventory Management
                </span>
                <h3 className="text-lg font-bold text-slate-900">
                  {residenceToEdit ? `Edit: ${residenceToEdit.name}` : 'Add New Holiday Home Residence'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsResidenceModalOpen(false)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveResidence} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-slate-800 block mb-1">Residence Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Celeste Royal Palm Penthouse (3BR)"
                    value={resName}
                    onChange={(e) => setResName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Property Category *</label>
                  <select
                    value={resType}
                    onChange={(e) => setResType(e.target.value as any)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold outline-none focus:border-[#00388f] cursor-pointer"
                  >
                    <option value="Penthouse">Penthouse</option>
                    <option value="Apartment">Apartment</option>
                    <option value="Villa">Villa</option>
                    <option value="Hotel Room">Hotel Suite</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Location / Area *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Palm Jumeirah, Crescent West, Dubai"
                    value={resLocation}
                    onChange={(e) => setResLocation(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Bedrooms</label>
                  <input
                    type="number"
                    min={1}
                    value={resBedrooms}
                    onChange={(e) => setResBedrooms(parseInt(e.target.value) || 1)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Bathrooms</label>
                  <input
                    type="number"
                    min={1}
                    value={resBathrooms}
                    onChange={(e) => setResBathrooms(parseInt(e.target.value) || 1)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Nightly Rate (AED) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={resNightlyRate}
                    onChange={(e) => setResNightlyRate(parseInt(e.target.value) || 100)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-[#00388f] font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Cleaning Fee (AED)</label>
                  <input
                    type="number"
                    min={0}
                    value={resCleaningFee}
                    onChange={(e) => setResCleaningFee(parseInt(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Security Deposit (AED)</label>
                  <input
                    type="number"
                    min={0}
                    value={resSecurityDeposit}
                    onChange={(e) => setResSecurityDeposit(parseInt(e.target.value) || 0)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">DTCM Permit Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="DTCM-PALM-77491"
                    value={resDtcmPermit}
                    onChange={(e) => setResDtcmPermit(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Smart Keypad Lock PIN</label>
                  <input
                    type="text"
                    placeholder="4410#"
                    value={resSmartLock}
                    onChange={(e) => setResSmartLock(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-[#00388f] font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">Size (Sq Ft)</label>
                  <input
                    type="number"
                    value={resSizeSqFt}
                    onChange={(e) => setResSizeSqFt(parseInt(e.target.value) || 1000)}
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono"
                  />
                </div>
              </div>

              {/* Photo Uploading Section */}
              <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#00388f]" />
                    <span>Residence Photos (Cover & Gallery)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs cursor-pointer flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      <span>Upload Cover</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                    <label className="px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs cursor-pointer flex items-center gap-1">
                      <Upload className="w-3 h-3 text-[#00388f]" />
                      <span>Upload Gallery</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleGalleryUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Previews */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {resGallery.map((img, idx) => (
                    <div key={idx} className="relative aspect-video rounded-[8px] overflow-hidden border border-slate-200 bg-white group">
                      <img src={img} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                      {img === resCoverImage && (
                        <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#00388f] text-white font-bold text-[11px] font-mono">
                          COVER
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => setResCoverImage(img)}
                          className="px-2 py-1 rounded bg-[#00388f] text-white text-[11px] font-bold"
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          onClick={() => setResGallery((prev) => prev.filter((_, i) => i !== idx))}
                          className="px-2 py-1 rounded bg-rose-600 text-white text-[11px] font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">Amenities (Comma separated)</label>
                <textarea
                  rows={2}
                  value={resAmenities}
                  onChange={(e) => setResAmenities(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsResidenceModalOpen(false)}
                  className="px-4 py-2.5 rounded-[8px] text-slate-600 hover:text-slate-900 bg-white border border-slate-200 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs cursor-pointer"
                >
                  Save Residence
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: CHECKOUT & DEPOSIT INSPECTION ================= */}
      {inspectingBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-md overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold tracking-wider block">
                  Departure & Security Inspection
                </span>
                <h3 className="text-base font-bold text-slate-900">Check Out: {inspectingBooking.guestDetails.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingBooking(null)}
                className="p-1.5 rounded-[8px] text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-[8px] border border-slate-200 space-y-1 font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Residence:</span>
                  <span className="text-slate-900 font-bold">{inspectingBooking.propertyName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Security Deposit Held:</span>
                  <span className="text-slate-900 font-bold">AED {inspectingBooking.financials.securityDepositAED}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 block">Security Deposit Disposition</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDepositAction('Refunded')}
                    className={`py-2 px-3 rounded-[8px] border text-center font-bold transition cursor-pointer ${
                      depositAction === 'Refunded'
                        ? 'bg-blue-50 text-[#00388f] border-[#00388f]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    ✓ 100% Full Refund
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepositAction('Deducted')}
                    className={`py-2 px-3 rounded-[8px] border text-center font-bold transition cursor-pointer ${
                      depositAction === 'Deducted'
                        ? 'bg-rose-50 text-rose-700 border-rose-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Damage / Deduction
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 block">Housekeeping & Inspection Notes</label>
                <textarea
                  rows={3}
                  placeholder="e.g. Residence inspected by housekeeping team. All linens in place, mini-bar verified."
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setInspectingBooking(null)}
                  className="px-4 py-2 rounded-[8px] text-slate-600 hover:text-slate-900 bg-white border border-slate-200 cursor-pointer font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteCheckOut}
                  className="px-5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold cursor-pointer"
                >
                  Complete Check-Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
