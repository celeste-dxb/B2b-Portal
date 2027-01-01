import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Download,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  Star,
  QrCode,
  ArrowLeft,
  Printer,
  ShieldCheck,
  LogOut
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { MuiAlert } from '../../common/MuiAlert';
import { Reservation, ProductReview } from '../../../types';

interface CustomerBookingsPortalViewProps {
  onNavigate: (route: string) => void;
}

const B2C_CHANNEL_MATCHES = new Set([
  'Direct B2C',
  'Direct B2C Storefront',
  'B2C Direct Storefront',
  'Direct Customer Storefront'
]);

export const CustomerBookingsPortalView: React.FC<CustomerBookingsPortalViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    reservations,
    products,
    updateReservation,
    cancelReservation,
    addProductReview,
    logout,
    whiteLabel
  } = useCeleste();
  const { notifySuccess, notifyInfo, confirm } = useNotification();

  // Active user's bookings (including B2C direct demo bookings when using default guest persona)
  const userEmail = currentUser?.email?.toLowerCase() || 'sarah.jenkins@gmail.com';
  const isDefaultDemoGuest = userEmail === 'sarah.jenkins@gmail.com';
  const userBookings = reservations.filter((r) => {
    const emailMatch = r.customer.email.toLowerCase() === userEmail;
    if (emailMatch) return true;
    if (isDefaultDemoGuest) {
      return (
        r.customer.name.toLowerCase().includes('sarah') ||
        B2C_CHANNEL_MATCHES.has(r.channel)
      );
    }
    return false;
  });

  // States
  const [activeTab, setActiveTab] = useState<'bookings' | 'reviews'>('bookings');
  const [selectedBookingForPrint, setSelectedBookingForPrint] = useState<Reservation | null>(null);
  const [editingBooking, setEditingBooking] = useState<Reservation | null>(null);
  const [reviewModalProduct, setReviewModalProduct] = useState<{ id: string; title: string; bookingId?: string } | null>(null);

  // Edit Booking Form State
  const [editDate, setEditDate] = useState('');
  const [editTimeSlot, setEditTimeSlot] = useState('');
  const [editAdults, setEditAdults] = useState(2);
  const [editKids, setEditKids] = useState(0);
  const [editInfants, setEditInfants] = useState(0);
  const [editPickup, setEditPickup] = useState('');
  const [editRequests, setEditRequests] = useState('');
  const [editFeedback, setEditFeedback] = useState<string | null>(null);

  // Review Form State
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittedReviews, setSubmittedReviews] = useState<ProductReview[]>([
    {
      id: 'rev-1',
      productId: 'prod-dinner-lotus',
      userId: 'user-1',
      userName: 'Sarah Jenkins',
      userEmail: 'sarah.jenkins@gmail.com',
      rating: 5,
      title: 'Unbelievable 5-star experience on the Lotus Megayacht!',
      comment: 'From the red carpet reception at Pier 7 to the live saxophone and wagyu steak cuts, everything was flawless. The Ain Dubai night views were stunning.',
      createdAt: '2026-10-25',
      verifiedBookingId: 'CEL-84910',
      packagePurchased: 'Gold VIP Package'
    },
    {
      id: 'rev-2',
      productId: 'prod-sunset-marina',
      userId: 'user-1',
      userName: 'Sarah Jenkins',
      userEmail: 'sarah.jenkins@gmail.com',
      rating: 5,
      title: 'Spectacular sunset catamaran sail with relaxing beats',
      comment: 'Chilled hibiscus drinks, very friendly captain, and great photos right in front of JBR beach.',
      createdAt: '2026-10-18',
      verifiedBookingId: 'CEL-71044',
      packagePurchased: 'Silver Sunset Package'
    }
  ]);

  const handleOpenEdit = (b: Reservation) => {
    setEditingBooking(b);
    setEditDate(b.date);
    setEditTimeSlot(b.timeSlot);
    setEditAdults(b.pax.adult);
    setEditKids(b.pax.kid);
    setEditInfants(b.pax.infant);
    setEditPickup(b.customer.hotelPickup || '');
    setEditRequests(b.customer.specialRequests || '');
    setEditFeedback(null);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    updateReservation(editingBooking.id, {
      date: editDate,
      timeSlot: editTimeSlot,
      pax: {
        adult: editAdults,
        kid: editKids,
        infant: editInfants
      },
      totalGuests: editAdults + editKids + editInfants,
      customer: {
        ...editingBooking.customer,
        hotelPickup: editPickup,
        specialRequests: editRequests
      }
    });

    setEditFeedback('Reservation date & details successfully updated. Boarding manifest synced.');
    notifySuccess('Reservation date & details synced to boarding manifest.', 'Booking Updated');
    setTimeout(() => {
      setEditFeedback(null);
      setEditingBooking(null);
    }, 1500);
  };

  const handleCancelClick = async (b: Reservation) => {
    const confirmed = await confirm({
      title: `Cancel Reservation ${b.id}?`,
      message: `Are you sure you want to cancel ${b.productTitle} on ${b.date}? Free cancellation terms apply and any refund is processed to your original payment method.`,
      confirmLabel: 'Confirm Cancellation',
      cancelLabel: 'Keep Booking',
      severity: 'error'
    });
    if (!confirmed) return;
    cancelReservation(b.id);
    notifyInfo(`Reservation ${b.id} has been cancelled.`, 'Reservation Cancelled');
  };

  const handleOpenReview = (productId: string, productTitle: string, bookingId?: string) => {
    setReviewModalProduct({ id: productId, title: productTitle, bookingId });
    setReviewRating(5);
    setReviewTitle('');
    setReviewComment('');
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalProduct || !reviewComment.trim()) return;

    const today = new Date().toISOString().split('T')[0];
    const authorName = currentUser?.name || 'Sarah Jenkins';
    const cleanTitle = reviewTitle.trim() || 'Exceptional Dubai Experience';
    const cleanComment = reviewComment.trim();

    const newRev: ProductReview = {
      id: `rev-${Date.now()}`,
      productId: reviewModalProduct.id,
      userId: currentUser?.id || 'guest-1',
      userName: authorName,
      userEmail: currentUser?.email || 'sarah.jenkins@gmail.com',
      rating: reviewRating,
      title: cleanTitle,
      comment: cleanComment,
      createdAt: today,
      verifiedBookingId: reviewModalProduct.bookingId
    };

    if (products.some((p) => p.id === reviewModalProduct.id)) {
      addProductReview(reviewModalProduct.id, {
        author: authorName,
        rating: reviewRating,
        title: cleanTitle,
        comment: cleanComment,
        travelDate: today,
        userRole: 'Verified Guest'
      });
    }

    setSubmittedReviews([newRev, ...submittedReviews]);
    notifySuccess('Your verified tour review has been published.', 'Review Published');
    setReviewModalProduct(null);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer shrink-0"
              title="Back to Storefront"
              aria-label="Back to Storefront"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <span className="font-bold text-xs sm:text-sm text-slate-900 block truncate">
                {whiteLabel.portalName || 'Celeste Holidays'} Client Portal
              </span>
              <span className="text-[10px] font-mono text-[#0047b3] block truncate">
                {currentUser?.name || 'Sarah Jenkins'} ({userEmail})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('storefront')}
              className="min-h-[40px] px-3 sm:px-4 py-2 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold text-xs transition cursor-pointer shadow-xs whitespace-nowrap"
            >
              <span className="sm:hidden">+ Book</span>
              <span className="hidden sm:inline">+ Book New Tour</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                onNavigate('login/user');
              }}
              className="min-h-[40px] px-2.5 sm:px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              title="Switch Customer Account or Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Switch Account</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2.5 sm:gap-3 border-b border-slate-200 pb-3 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'bookings'
                ? 'bg-[#0047b3] text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>My Bookings & Tickets ({userBookings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'reviews'
                ? 'bg-[#0047b3] text-white shadow-xs'
                : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
            }`}
          >
            <Star className="w-3.5 h-3.5 shrink-0" />
            <span>My Tour Reviews ({submittedReviews.length})</span>
          </button>
        </div>

        {/* Tab 1: Bookings List */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            {userBookings.length === 0 ? (
              <div className="p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-xs">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 mb-1">No Active Bookings Found</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                  You have not booked any tours or cruises yet. Explore our luxury fleet and reserve with instant ticket issuance.
                </p>
                <button
                  onClick={() => onNavigate('storefront')}
                  className="px-5 py-2.5 bg-[#0047b3] text-white font-semibold text-xs rounded-xl hover:bg-[#003b99] cursor-pointer shadow-xs"
                >
                  Explore Experiences Storefront
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {userBookings.map((b) => {
                  const isCancelled = b.manifestStatus === 'Cancelled';
                  return (
                    <div
                      key={b.id}
                      className={`p-5 rounded-2xl border transition bg-white shadow-xs ${
                        isCancelled
                          ? 'border-slate-200 opacity-70'
                          : 'border-slate-200 hover:border-slate-300'
                      } flex flex-col md:flex-row md:items-center justify-between gap-4`}
                    >
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0047b3] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                            {b.id}
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            isCancelled
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}>
                            {b.manifestStatus}
                          </span>
                          <span className="text-slate-500 text-xs font-medium">
                            {b.packageName}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900">
                          {b.productTitle}
                        </h3>

                        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                          <span className="flex items-center gap-1.5 font-mono text-[#0047b3] font-semibold">
                            <Calendar className="w-3.5 h-3.5 text-[#0047b3]" />
                            {b.date}
                          </span>
                          <span className="flex items-center gap-1.5 font-mono text-slate-600">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {b.timeSlot}
                          </span>
                          <span className="flex items-center gap-1.5 text-slate-600">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {b.totalGuests} Guests ({b.pax.adult} Adults, {b.pax.kid} Kids{b.pax.infant > 0 ? `, ${b.pax.infant} Infants` : ''})
                          </span>
                          <span className="font-mono font-bold text-slate-900">
                            Total: AED {b.financials.netAmountAED || b.financials.grossAmountAED}
                          </span>
                        </div>

                        {b.customer.hotelPickup && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#0047b3] shrink-0" />
                            <span>Pickup: {b.customer.hotelPickup}</span>
                          </p>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
                        {/* Download PDF Voucher */}
                        <button
                          type="button"
                          onClick={() => setSelectedBookingForPrint(b)}
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-slate-200 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#0047b3] shrink-0" />
                          <span className="truncate">PDF Voucher</span>
                        </button>

                        {!isCancelled && (
                          <>
                            {/* Modify Booking */}
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(b)}
                              className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-slate-200 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <span className="truncate">Modify</span>
                            </button>

                            {/* Cancel Booking */}
                            <button
                              type="button"
                              onClick={() => handleCancelClick(b)}
                              className="min-h-[42px] px-3 py-2 rounded-[8px] bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-rose-200 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Cancel</span>
                            </button>
                          </>
                        )}

                        {/* Add Review */}
                        <button
                          type="button"
                          onClick={() => handleOpenReview(b.productId, b.productTitle, b.id)}
                          className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0047b3] text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-blue-200 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5 text-[#0047b3] shrink-0" />
                          <span>Add Review</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Reviews List */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Your Verified Tour Reviews</h2>
                <p className="text-xs text-slate-500">Share your experiences and help fellow luxury travelers choose the best tours.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {submittedReviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-4 h-4 ${
                            star <= rev.rating ? 'text-[#0047b3] fill-[#0047b3]' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">{rev.createdAt}</span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-sm">{rev.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="flex items-center gap-1 text-emerald-700">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verified Booking: {rev.verifiedBookingId}
                    </span>
                    {rev.packagePurchased && (
                      <span className="text-slate-500 font-mono">{rev.packagePurchased}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modify Booking Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 text-slate-900 w-full max-w-lg rounded-[12px] m3-elevation-3 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-[#0047b3] uppercase tracking-widest block font-bold">
                  Modify Reservation
                </span>
                <h3 className="text-base font-bold text-slate-900">{editingBooking.productTitle}</h3>
              </div>
              <button onClick={() => setEditingBooking(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {editFeedback && (
              <MuiAlert severity="success" dense onClose={() => setEditFeedback(null)}>
                {editFeedback}
              </MuiAlert>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">New Date</label>
                  <input
                    type="date"
                    required
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:border-[#0047b3] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Time Slot</label>
                  <input
                    type="text"
                    required
                    value={editTimeSlot}
                    onChange={(e) => setEditTimeSlot(e.target.value)}
                    className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:border-[#0047b3] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Adults (12+)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={editAdults}
                    onChange={(e) => setEditAdults(Number(e.target.value))}
                    className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:border-[#0047b3] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Kids (3–11)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={editKids}
                    onChange={(e) => setEditKids(Number(e.target.value))}
                    className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:border-[#0047b3] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Infants (0–2)</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={editInfants}
                    onChange={(e) => setEditInfants(Number(e.target.value))}
                    className="w-full min-h-[42px] bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 font-mono focus:border-[#0047b3] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Hotel Pickup Address</label>
                <input
                  type="text"
                  placeholder="e.g. Address Beach Resort, JBR"
                  value={editPickup}
                  onChange={(e) => setEditPickup(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:border-[#0047b3] outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Special Requests / Dietary</label>
                <textarea
                  rows={2}
                  value={editRequests}
                  onChange={(e) => setEditRequests(e.target.value)}
                  placeholder="e.g. Vegetarian meal preferences, anniversary greeting..."
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:border-[#0047b3] outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBooking(null)}
                  className="px-4 py-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-xl cursor-pointer shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {reviewModalProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 text-slate-900 w-full max-w-md rounded-[12px] m3-elevation-3 p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-mono text-[#0047b3] uppercase tracking-widest block font-bold">
                  Write a Tour Review
                </span>
                <h3 className="text-base font-bold text-slate-900">{reviewModalProduct.title}</h3>
              </div>
              <button onClick={() => setReviewModalProduct(null)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1.5">Rating (1 to 5 Stars)</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 text-[#0047b3] hover:scale-110 transition cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating ? 'fill-[#0047b3] text-[#0047b3]' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-slate-600 font-bold ml-2">{reviewRating} / 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Review Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Spectacular sunset and incredible service!"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:border-[#0047b3] outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Detailed Feedback</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Share details about the boat condition, crew friendliness, food quality, views..."
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-900 focus:border-[#0047b3] outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalProduct(null)}
                  className="px-4 py-2 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#0047b3] hover:bg-[#003b99] text-white font-semibold rounded-xl cursor-pointer shadow-xs"
                >
                  Publish Verified Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Boarding Pass / Ticket Printable Modal */}
      {selectedBookingForPrint && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white text-slate-900 w-full max-w-xl rounded-[12px] m3-elevation-3 overflow-hidden p-4 sm:p-8 space-y-5 sm:space-y-6 border border-slate-200 my-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#0047b3] text-white font-black flex items-center justify-center text-lg shrink-0">
                  CH
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold uppercase tracking-wider text-slate-900 truncate">
                    {whiteLabel.portalName || 'Celeste Holidays'}
                  </h2>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block font-bold truncate">
                    Official Boarding Pass & Voucher
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[38px] px-3 py-1.5 bg-[#0047b3] hover:bg-[#003b99] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBookingForPrint(null)}
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center text-slate-400 hover:text-slate-800 rounded-lg border border-slate-200 cursor-pointer"
                  aria-label="Close boarding pass"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Ticket Content */}
            <div className="space-y-4 text-xs">
              <div className="p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">
                    Booking Reference
                  </span>
                  <span className="text-lg sm:text-xl font-mono font-bold text-[#0047b3] break-all">
                    {selectedBookingForPrint.id}
                  </span>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-mono uppercase text-slate-500 font-bold block">
                    Manifest Status
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 inline-block">
                    {selectedBookingForPrint.manifestStatus}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Experience</span>
                <h3 className="text-base font-bold text-slate-900">{selectedBookingForPrint.productTitle}</h3>
                <span className="text-slate-600 font-medium">{selectedBookingForPrint.packageName}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 border-t border-b border-slate-200 py-3 font-mono">
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-sans">Departure Date</span>
                  <span className="font-bold text-sm text-slate-900">{selectedBookingForPrint.date}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-sans">Time Slot</span>
                  <span className="font-bold text-sm text-slate-900">{selectedBookingForPrint.timeSlot}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-sans">Guests</span>
                  <span className="font-bold text-sm text-slate-900">
                    {selectedBookingForPrint.totalGuests} ({selectedBookingForPrint.pax.adult} Adults, {selectedBookingForPrint.pax.kid} Kids)
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-sans">Total Paid</span>
                  <span className="font-bold text-sm text-slate-900">
                    AED {selectedBookingForPrint.financials.netAmountAED || selectedBookingForPrint.financials.grossAmountAED}
                  </span>
                </div>
              </div>

              {/* Guest & Meeting Point */}
              <div className="space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Lead Guest</span>
                <p className="font-bold text-slate-900 break-words">
                  {selectedBookingForPrint.customer.name} ({selectedBookingForPrint.customer.phone})
                </p>
                <p className="text-slate-600 break-all">{selectedBookingForPrint.customer.email}</p>
              </div>

              <div className="p-3 bg-blue-50/50 border border-blue-200 rounded-xl space-y-1">
                <span className="text-[10px] font-bold uppercase text-[#0047b3] block">
                  Meeting Point & Boarding Location
                </span>
                <p className="font-semibold text-slate-900">Dubai Marina Yacht Club, Pier 7 (Dock Slip 14)</p>
                <p className="text-[11px] text-slate-600">
                  Please arrive 20 minutes prior to departure. Present this digital ticket or QR code to the vessel master captain.
                </p>
              </div>

              {/* Barcode / QR Simulation */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 text-[10px] font-mono text-slate-500">
                <div className="space-y-1 min-w-0 flex-1 overflow-hidden">
                  <span>VOUCHER BARCODE:</span>
                  <div className="tracking-wider sm:tracking-widest font-bold text-xs text-slate-900 truncate">
                    ||| | ||||| || |||||| | {selectedBookingForPrint.barcode}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <QrCode className="w-8 h-8 text-slate-900" />
                  <span className="text-[9px]">SCAN ONBOARD</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
