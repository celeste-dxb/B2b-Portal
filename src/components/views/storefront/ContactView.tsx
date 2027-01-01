import React, { useState } from 'react';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Send,
  MessageSquare,
  ShieldCheck,
  Calendar,
  Users
} from 'lucide-react';
import { useNotification } from '../../../context/NotificationContext';
import { MuiAlert } from '../../common/MuiAlert';

interface ContactViewProps {
  onNavigateToExperiences: () => void;
}

export const ContactView: React.FC<ContactViewProps> = ({
  onNavigateToExperiences
}) => {
  const { notifySuccess } = useNotification();
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    experience: 'Dinner Cruise Dubai',
    preferredDate: '',
    guestCount: '2',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
    notifySuccess('Our concierge will contact you within 15 minutes.', 'Inquiry Sent');
  };

  return (
    <div className="bg-white text-slate-800 animate-fadeIn">
      {/* Header */}
      <section className="bg-slate-50 border-b border-slate-200 py-14 sm:py-20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-blue-50 border border-blue-200 text-[#0047b3] text-xs font-semibold">
            <MessageSquare className="w-3.5 h-3.5 text-[#0047b3]" />
            <span>24/7 Dubai Concierge Desk</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-800 leading-tight">
            Contact Celeste Holidays
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            Have questions about private charters, dinner cruises, table reservations, or corporate events? Our dedicated reservations team is available around the clock.
          </p>
        </div>
      </section>

      {/* Main Contact Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left: Contact Form */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-[12px] p-6 sm:p-10 space-y-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0047b3] font-mono">
                Direct Inquiry
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-800 mt-1">
                Send an Inquiry or Private Charter Request
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Fill in your details and our concierge will contact you within 15 minutes.
              </p>
            </div>

            {formSubmitted ? (
              <div className="space-y-4 animate-fadeIn">
                <MuiAlert severity="success" title="Inquiry Sent Successfully">
                  Thank you, <strong>{formData.name || 'Valued Guest'}</strong>. Our reservations desk has received your request for <strong>{formData.experience}</strong>. We will contact you via WhatsApp or phone at <strong>{formData.phone || formData.email}</strong> promptly.
                </MuiAlert>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFormSubmitted(false);
                      setFormData({
                        name: '',
                        email: '',
                        phone: '',
                        experience: 'Dinner Cruise Dubai',
                        preferredDate: '',
                        guestCount: '2',
                        message: ''
                      });
                    }}
                    className="px-5 py-2.5 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 font-bold text-xs hover:bg-blue-50/50 transition cursor-pointer"
                  >
                    Send Another Message
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateToExperiences}
                    className="px-5 py-2.5 rounded-[8px] bg-[#0047b3] text-white font-bold text-xs hover:bg-[#003b99] transition cursor-pointer"
                  >
                    Browse Experiences
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alexander Vance"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="alexander@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+971 50 123 4567"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Experience of Interest
                    </label>
                    <select
                      value={formData.experience}
                      onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    >
                      <option value="Dinner Cruise Dubai">Dinner Cruise Dubai (Catamaran)</option>
                      <option value="Sunset Catamaran Cruise">Sunset Catamaran Cruise</option>
                      <option value="Private VIP Yacht Charter">Private VIP Yacht Charter</option>
                      <option value="Corporate / Group Event">Corporate / Group Private Event</option>
                      <option value="Luxury Holiday Suite Rental">Luxury Waterfront Holiday Suites</option>
                      <option value="General Inquiry">General Inquiries</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Preferred Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={formData.preferredDate}
                      onChange={(e) => setFormData({ ...formData, preferredDate: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Estimated Guests
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="150"
                      value={formData.guestCount}
                      onChange={(e) => setFormData({ ...formData, guestCount: e.target.value })}
                      className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Your Message / Specific Requests
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Tell us about special dietary needs, celebrations (birthdays, anniversaries), or bespoke charter routes..."
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    className="w-full bg-[#f8fafc] border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#0047b3]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Inquiry & Request Callback</span>
                </button>
              </form>
            )}
          </div>

          {/* Right: Contact Information & Berth Location */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#f8fafc] border border-slate-200 rounded-[12px] p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0047b3] font-mono">
                  Marina Berth & Head Office
                </span>
                <h3 className="text-lg font-bold text-slate-800 mt-1">
                  Dubai Harbour Location
                </h3>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100/60 text-[#0047b3] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">Boarding Pier Berth:</span>
                    <span className="text-slate-600 block mt-0.5">
                      Berth Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-1">
                      (Opposite Barasti Beach / Next to Dubai Harbour Cruise Terminal)
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100/60 text-[#0047b3] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">Direct Concierge Lines:</span>
                    <a href="tel:+971559323853" className="text-[#0047b3] font-semibold hover:underline block mt-0.5">
                      +971 55 932 3853 (Reservations & WhatsApp)
                    </a>
                    <a href="tel:+97143998812" className="text-slate-600 hover:underline block mt-0.5">
                      +971 4 399 8812 (Head Office)
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100/60 text-[#0047b3] flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">Email Inquiries:</span>
                    <a href="mailto:reservations@celesteholidays.com" className="text-[#0047b3] hover:underline block mt-0.5">
                      reservations@celesteholidays.com
                    </a>
                    <a href="mailto:charters@celesteholidays.com" className="text-slate-600 hover:underline block mt-0.5">
                      charters@celesteholidays.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100/60 text-[#0047b3] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 block">Operating Hours:</span>
                    <span className="text-slate-600 block mt-0.5">
                      Concierge Desk: 08:00 AM – 11:30 PM (Daily)
                    </span>
                    <span className="text-slate-600 block mt-0.5">
                      Vessel Departures: 10:00 AM, 17:00 PM, 20:00 PM
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <a
                  href="https://wa.me/971559323853?text=Hi%20Celeste%20Cruises,%20I%20would%20like%20to%20inquire%20about%20booking"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-[8px] bg-white hover:bg-blue-50/50 text-[#0047b3] border border-[#0047b3] font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Chat with Concierge on WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Parking & Directions Notice */}
            <div className="p-5 rounded-[12px] bg-white border border-slate-200 space-y-2 text-xs">
              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0047b3]" />
                <span>Directions & Free Marina Parking</span>
              </div>
              <p className="text-slate-600 leading-relaxed font-normal">
                Complimentary parking is available directly at Dubai Harbour Marina Gate 1 parking structure. RTA taxis and Careem/Uber can drop you off directly in front of Slip 14 boardwalk.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
