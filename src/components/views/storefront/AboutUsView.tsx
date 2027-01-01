import React from 'react';
import {
  Compass,
  Award,
  ShieldCheck,
  Users,
  Anchor,
  Clock,
  CheckCircle2,
  Ship,
  Sparkles,
  ArrowRight,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import yachtMarinaImg from '../../../assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
import downtownSkylineImg from '../../../assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

interface AboutUsViewProps {
  onNavigateToExperiences: () => void;
  onNavigateToContact: () => void;
}

export const AboutUsView: React.FC<AboutUsViewProps> = ({
  onNavigateToExperiences,
  onNavigateToContact
}) => {
  return (
    <div className="bg-white text-slate-800 animate-fadeIn">
      {/* Hero Header */}
      <section className="bg-[#f8fafc] border-b border-slate-200 py-14 sm:py-20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[#0047b3] text-xs font-semibold">
            <Compass className="w-3.5 h-3.5 text-[#0047b3]" />
            <span>ESTD 2023 · Dubai Harbour Marina</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-800 leading-tight">
            About Celeste Cruises & Holidays
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            Dubai's premier luxury maritime and experiential hospitality brand. We specialize in modern catamaran dinner cruises, sunset twilight voyages, bespoke private yacht charters, and curated waterfront holiday suites across the Arabian Gulf.
          </p>
        </div>
      </section>

      {/* Stats Counter Bar */}
      <section className="border-b border-slate-200 bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-5 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0047b3] font-mono">120K+</div>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Happy Voyagers</div>
            </div>
            <div className="p-5 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0047b3] font-mono">4.8 / 5</div>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Verified Reviews</div>
            </div>
            <div className="p-5 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0047b3] font-mono">100%</div>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Safety Record</div>
            </div>
            <div className="p-5 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-1">
              <div className="text-3xl sm:text-4xl font-extrabold text-[#0047b3] font-mono">15+</div>
              <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Years Crew Experience</div>
            </div>
          </div>
        </div>
      </section>

      {/* The Story & Mission */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#0047b3] font-mono">
                Our Heritage & Vision
              </span>
              <h2 className="text-2xl sm:text-4xl font-bold text-slate-800 tracking-tight leading-tight">
                Redefining Dubai Marine Hospitality with Modern Elegance
              </h2>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Founded with a mission to elevate Dubai water excursions beyond traditional wooden dhows, Celeste Holidays combines architectural maritime design, 5-star hotel catering partnerships, and uncompromising safety.
            </p>

            <p className="text-sm text-slate-600 leading-relaxed font-normal">
              Operating directly from Dubai Harbour Marina, our purpose-built twin-hull catamarans provide superior stability, whisper-quiet cruising, climate-controlled glass salons, and 360-degree open-air observation decks with panoramic vistas of Ain Dubai, JBR, and Bluewaters Island.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0047b3] shrink-0 mt-0.5" />
                <span className="text-xs text-slate-700 font-medium">
                  <strong>Licensed & Certified:</strong> Regulated by the Dubai Maritime City Authority (DMCA) and Department of Economy and Tourism (DET).
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0047b3] shrink-0 mt-0.5" />
                <span className="text-xs text-slate-700 font-medium">
                  <strong>Culinary Excellence:</strong> International buffet crafted daily in partnership with 5-star hotel executive chefs (Copthorne Hotel).
                </span>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0047b3] shrink-0 mt-0.5" />
                <span className="text-xs text-slate-700 font-medium">
                  <strong>Prime Harbour Berth:</strong> Effortless boarding at Slip 14, Dubai Harbour Gate 1 with valet parking and direct taxi drop-off.
                </span>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={onNavigateToExperiences}
                className="px-6 py-3 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs tracking-wide transition cursor-pointer"
              >
                Browse Our Experiences
              </button>
              <button
                type="button"
                onClick={onNavigateToContact}
                className="px-6 py-3 rounded-[8px] bg-white hover:bg-blue-50/50 text-[#0047b3] border border-[#0047b3] font-bold text-xs tracking-wide transition cursor-pointer"
              >
                Contact Concierge
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="aspect-[4/3] rounded-[12px] overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={downtownSkylineImg}
                alt="Dubai Harbour Skyline with Celeste Fleet"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white p-5 rounded-[12px] border border-slate-200 m3-elevation-2 hidden sm:block max-w-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-[8px] bg-[#0047b3] flex items-center justify-center text-white">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">100% Insured Fleet</div>
                  <div className="text-[11px] text-slate-500">SOLAS safety certified vessels</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fleet & Vessels Specifications */}
      <section className="bg-white border-t border-slate-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0047b3] font-mono">
              The Celeste Maritime Fleet
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-800">
              Engineered for Smooth Cruising & Unmatched Comfort
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-normal">
              Unlike traditional single-hull boats that sway uncomfortably, our twin-hull catamarans provide superior stability, ample space, and dual climate-controlled zones.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
                <Ship className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">AC Panoramic Main Salon</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Floor-to-ceiling tinted UV glass windows with full climate control. Enjoy your international buffet in complete comfort regardless of outdoor temperatures.
              </p>
            </div>

            <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
                <Anchor className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">Open-Air 360° Sky Deck</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Unobstructed views of Ain Dubai, Bluewaters Island, and Dubai Marina. Relax on forward beanbag lounges, sunbeds, and capture postcard-worthy photos.
              </p>
            </div>

            <div className="p-6 rounded-[12px] bg-[#f8fafc] border border-slate-200 space-y-3">
              <div className="w-10 h-10 rounded-[8px] bg-white text-[#0047b3] border border-slate-200 flex items-center justify-center font-bold">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-800">5-Star Copthorne Catering</h3>
              <p className="text-xs text-slate-600 leading-relaxed font-normal">
                Prepared by hotel executive chefs featuring Arabian grills, Mediterranean salads, Asian delicacies, live pasta stations, and handcrafted desserts.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
