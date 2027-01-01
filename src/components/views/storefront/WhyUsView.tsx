import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Sparkles,
  Award,
  Clock,
  MapPin,
  Utensils,
  Ticket,
  Headphones,
  Compass
} from 'lucide-react';

interface WhyUsViewProps {
  onNavigateToExperiences: () => void;
  onNavigateToContact: () => void;
}

export const WhyUsView: React.FC<WhyUsViewProps> = ({
  onNavigateToExperiences,
  onNavigateToContact
}) => {
  return (
    <div className="bg-white text-slate-800 animate-fadeIn">
      {/* Header Banner */}
      <section className="bg-slate-50 border-b border-slate-200 py-14 sm:py-20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-blue-50 border border-blue-200 text-[#0047b3] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#0047b3]" />
            <span>The Celeste Advantage</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-800 leading-tight">
            Why Choose Celeste Cruise & Holidays?
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            We built Celeste because Dubai's marina excursions deserved better than cramped wooden boats, stale buffets, and hidden fees. Here is how we do things differently.
          </p>
        </div>
      </section>

      {/* 6 Key Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Pillar 1 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <Utensils className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">1. 5-Star Hotel Catering</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Prepared fresh daily in partnership with Copthorne Hotel Dubai Marina. Complete vegetarian, Jain, and non-veg live culinary stations with strict temperature control.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <Compass className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">2. Twin-Hull Wave Stability</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Modern catamaran hydrodynamics prevent the rolling sea motion of traditional single-hull boats. Enjoy a calm, smooth cruise free of motion sickness.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">3. Prime Dubai Harbour Berths</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Board at Marina Gate 1, Slip 14. Enjoy direct valet drop-off and wide pedestrian boardwalks without navigating crowded creek alleys or chaotic boarding docks.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <Award className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">4. 100% Transparent Pricing</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              No surprise docking taxes, service fees, or beverage markups. All 5% UAE VAT and marine permits are included in our upfront ticket price.
            </p>
          </div>

          {/* Pillar 5 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <Ticket className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">5. Instant Digital Pass & Boarding</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Instant digital QR pass issued to your phone upon booking. Scan directly at the marina gangway without waiting in ticket redemption queues.
            </p>
          </div>

          {/* Pillar 6 */}
          <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 hover:border-blue-200 transition space-y-3">
            <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
              <Headphones className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-800">6. Dedicated 24/7 Concierge</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Direct access to our multilingual Dubai reservations desk via WhatsApp and phone. Receive immediate assistance with table requests, transfers, or special celebrations.
            </p>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="bg-slate-50 border-t border-slate-200 py-16 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-800">
              The Celeste Standard vs Standard Tour Operators
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-normal">
              See how our luxury catamaran dining compares to traditional alternatives.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#f0f4f9] border-b border-blue-100 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-4">Feature / Experience</th>
                    <th className="p-4 text-[#0047b3] bg-blue-50/80 font-extrabold">Celeste Luxury Catamaran</th>
                    <th className="p-4 text-slate-500">Generic Wooden Dhow</th>
                    <th className="p-4 text-slate-500">Commercial Speedboat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-50/70 text-slate-700">
                  <tr>
                    <td className="p-4 font-semibold">Vessel Hydrodynamics & Stability</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> Twin-Hull (No Motion Sickness)
                    </td>
                    <td className="p-4 text-slate-500">Single-hull wooden rolling</td>
                    <td className="p-4 text-slate-500">Rough wave pounding</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold">Catering Standard & Source</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> 5-Star Copthorne Hotel Chefs
                    </td>
                    <td className="p-4 text-slate-500">Generic commissary chafing pans</td>
                    <td className="p-4 text-slate-500">Snack boxes or none</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold">Indoor Climate-Controlled Deck</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> Full AC Panoramic Glass Salon
                    </td>
                    <td className="p-4 text-slate-500">Limited AC or open only</td>
                    <td className="p-4 text-slate-500">None (Open to heat & spray)</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold">Boarding Dock Location</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> Dubai Harbour Marina Gate 1
                    </td>
                    <td className="p-4 text-slate-500">Deira / Creek crowded piers</td>
                    <td className="p-4 text-slate-500">Various beach ramps</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold">Digital Boarding & Booking</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> Instant QR Code Pass
                    </td>
                    <td className="p-4 text-slate-500">Paper voucher queues</td>
                    <td className="p-4 text-slate-500">Manual wristbands</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold">Cancellation Policy</td>
                    <td className="p-4 bg-blue-50/40 text-[#0047b3] font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#0047b3]" /> Free Cancellation (Up to 24h)
                    </td>
                    <td className="p-4 text-slate-500">Strict non-refundable</td>
                    <td className="p-4 text-slate-500">Non-refundable</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-6 text-center">
            <button
              type="button"
              onClick={onNavigateToExperiences}
              className="px-8 py-3.5 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide transition cursor-pointer"
            >
              Experience the Difference — Book Now
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
