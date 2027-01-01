import React, { useState, useMemo } from 'react';
import {
  Users,
  Clock,
  Briefcase,
  Gift,
  CheckCircle2,
  ArrowRight,
  Phone,
  Mail,
  Send,
  Ship,
  X,
  Sparkles,
  Calendar,
  Building2,
  FileCheck,
  ChevronRight,
  ChevronDown,
  Check,
  UtensilsCrossed,
  DollarSign,
  AlertCircle,
  MapPin,
  ShieldCheck,
  Award,
  Volume2,
  Tv,
  Navigation,
  Star,
  Compass,
  HelpCircle,
  Info,
  Calculator
} from 'lucide-react';
import { StorefrontBreadcrumb } from '../common/StorefrontBreadcrumb';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { EventPackage, EventCategory } from '../../types';

interface EventsViewProps {
  onNavigateToContact?: () => void;
  onNavigateToExperiences?: () => void;
}

export const EventsView: React.FC<EventsViewProps> = ({ onNavigateToContact, onNavigateToExperiences }) => {
  const { whiteLabel, eventCategories, eventPackages } = useCeleste();
  const { notifySuccess } = useNotification();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [inquiryModalOpen, setInquiryModalOpen] = useState(false);
  const [selectedEventPackage, setSelectedEventPackage] = useState<EventPackage | null>(null);

  // Form State
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [companyOrFamily, setCompanyOrFamily] = useState('');
  const [eventType, setEventType] = useState('Birthday Celebration');
  const [eventDate, setEventDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [guestCount, setGuestCount] = useState('30');
  const [foodPreference, setFoodPreference] = useState<'with_food' | 'without_food' | 'custom'>('with_food');
  const [cateringStyle, setCateringStyle] = useState('5-Star International Buffet');
  const [specialRequests, setSpecialRequests] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Interactive Calculator State
  const [calcGuests, setCalcGuests] = useState(30);
  const [calcHours, setCalcHours] = useState(3);
  const [calcFoodOption, setCalcFoodOption] = useState<'with_food' | 'without_food' | 'bbq'>('with_food');
  const [calcEventType, setCalcEventType] = useState('corporate');

  // FAQ Accordion State (all can be expanded or single expanded)
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Active categories from admin
  const activeCategories = eventCategories.filter((c) => c.active);

  // Filter packages based on active status and selected category
  const filteredEvents = eventPackages
    .filter((pkg) => pkg.active)
    .filter((pkg) => {
      if (selectedFilter === 'all') return true;
      return pkg.category === selectedFilter;
    });

  const handleOpenInquiry = (pkg?: EventPackage) => {
    setSelectedEventPackage(pkg || null);
    if (pkg) {
      setEventType(pkg.title);
      if (pkg.foodOption === 'without_food') {
        setFoodPreference('without_food');
      } else {
        setFoodPreference('with_food');
      }
    }
    setIsSubmitted(false);
    setInquiryModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    notifySuccess('Our event team will contact you within 2 hours.', 'Proposal Request Submitted');
  };

  const getCategoryName = (categoryId: string) => {
    const cat = eventCategories.find((c) => c.id === categoryId);
    return cat ? cat.name : categoryId.toUpperCase();
  };

  // Interactive Calculator Pricing Estimation
  const calculatedEstimate = useMemo(() => {
    // Base yacht charter hourly rate based on guest capacity
    let hourlyYachtRate = 1800; // up to 30 pax
    if (calcGuests > 30 && calcGuests <= 60) hourlyYachtRate = 3200;
    else if (calcGuests > 60 && calcGuests <= 120) hourlyYachtRate = 5800;
    else if (calcGuests > 120) hourlyYachtRate = 8500;

    const yachtCost = hourlyYachtRate * calcHours;

    let foodCostPerPerson = 0;
    if (calcFoodOption === 'with_food') {
      foodCostPerPerson = 120; // 5-Star Copthorne Buffet
    } else if (calcFoodOption === 'bbq') {
      foodCostPerPerson = 160; // Live Charcoal BBQ & Seafood
    } else {
      foodCostPerPerson = 0; // Without food
    }

    const foodCost = foodCostPerPerson * calcGuests;
    const dtcmPermitsAndCrew = 750; // standard permit and service fee
    const subtotal = yachtCost + foodCost + dtcmPermitsAndCrew;
    const vat = Math.round(subtotal * 0.05);
    const total = subtotal + vat;
    const perPerson = Math.round(total / Math.max(calcGuests, 1));

    return {
      hourlyYachtRate,
      yachtCost,
      foodCost,
      foodCostPerPerson,
      dtcmPermitsAndCrew,
      vat,
      total,
      perPerson
    };
  }, [calcGuests, calcHours, calcFoodOption]);

  const handleApplyEstimateToInquiry = () => {
    const eventNameMap: Record<string, string> = {
      corporate: 'Corporate Yacht Charter & Gala',
      birthday: 'Luxury Birthday Party at Sea',
      wedding: 'Yacht Wedding Reception',
      family: 'Private Family Milestone Gathering'
    };
    setEventType(eventNameMap[calcEventType] || 'Custom Yacht Event');
    setGuestCount(`${calcGuests} Guests`);
    setFoodPreference(calcFoodOption === 'without_food' ? 'without_food' : 'with_food');
    if (calcFoodOption === 'bbq') {
      setCateringStyle('Live Charcoal BBQ & Seafood');
    } else if (calcFoodOption === 'with_food') {
      setCateringStyle('5-Star International Buffet');
    }
    setSpecialRequests(`Calculated Estimate: ${calcHours} hours charter for ${calcGuests} guests. Estimated budget AED ${calculatedEstimate.total.toLocaleString()}. Food option: ${calcFoodOption}.`);
    setSelectedEventPackage(null);
    setIsSubmitted(false);
    setInquiryModalOpen(true);
  };

  const faqItems = [
    {
      q: 'What is included in private yacht event charters with Celeste Holidays?',
      a: 'All event packages include private vessel charter, certified captain and marine crew, marine fuel for standard cruise itineraries (Dubai Harbour, Marina Canal, JBR, Ain Dubai, Burj Al Arab), fresh ice, premium drinking water, Bluetooth sound system, DTCM event permits, coast guard clearance, and passenger insurance. Packages can be booked with or without 5-star Copthorne Hotel catering.'
    },
    {
      q: 'Can we book yacht charters with food or without food?',
      a: 'Yes, we provide 100% transparent pricing for both options. You can select "With Food" to enjoy luxury 5-star Copthorne Hotel catering—ranging from international buffets and live charcoal BBQ grilling to silver-service plated courses—or select "Without Food (Cruising Only)" to enjoy full access to our yacht amenities, kitchenettes, and cooling facilities while paying only the base hourly charter fee.'
    },
    {
      q: 'How are Dubai Tourism (DTCM) event permits and passenger manifests handled?',
      a: 'Our dedicated event coordination desk manages all DTCM event licensing and UAE Coast Guard clearance protocols on your behalf. Event organizers only need to submit a passenger name list and copies of Emirates IDs or international passports 24 hours prior to departure. We ensure complete legal and maritime compliance for corporate and private gatherings.'
    },
    {
      q: 'What are the minimum operating hours for private yacht events?',
      a: 'The standard minimum operating duration for private events is 2 hours for sunset and skyline cruises, and 3 to 4 hours for complete dining receptions, birthday parties, and corporate galas. Extended charters of 5 to 8 hours are available for full-day team offsites, product launches, and mega-yacht buyouts.'
    },
    {
      q: 'Where do event charters depart and what are the parking arrangements?',
      a: 'All Celeste Holidays event charters depart directly from Dubai Harbour Marina, Gate 1, Berth Slip 14 (GPS: 25.0934° N, 55.1432° E). Dubai Harbour offers complimentary valet and underground parking for your guests, direct step-free boarding ramps, and VIP drop-off zones directly in front of Slip 14.'
    },
    {
      q: 'Can we bring custom DJ equipment, audiovisual setups, and brand decorations?',
      a: 'Absolutely. Our vessels are equipped with built-in Bose surround sound, wireless microphones, and HDMI/AirPlay presentation displays. For customized galas, clients are welcome to bring branded backdrops, balloon installations, live saxophonists, and professional DJs. Our ground team provides 60 minutes of complimentary setup time before guest boarding.'
    }
  ];

  return (
    <div className="bg-[#f4f5f8] min-h-screen text-slate-900 font-sans selection:bg-[#00388f] selection:text-white">
      {/* 1. SEMANTIC BREADCRUMBS */}
      <StorefrontBreadcrumb
        className="bg-white"
        items={[
          { label: 'Home', onClick: onNavigateToExperiences },
          { label: 'Experiences & Charters', onClick: onNavigateToExperiences },
          { label: 'Private Celebrations & Events' },
        ]}
      />

      {/* 2. HERO HEADER */}
      <section className="bg-white border-b border-slate-200 py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Compass className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Private Charters</span>
              <span className="text-slate-300">·</span>
              <span>Bespoke Maritime Events</span>
              <span className="text-slate-300">·</span>
              <span>Dubai Harbour Marina Slip 14</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-[1.15]">
              Luxury Yacht & Catamaran Event Charters in Dubai Marina
            </h1>

            <p className="text-sm text-slate-600 font-normal leading-relaxed">
              Host family milestones and corporate functions aboard our luxury fleet. From birthday parties and anniversary dinners to brand product launches and executive galas—every package includes transparent hourly operating rates, catering options with or without 5-star food, audiovisual systems, and dedicated event coordination.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleOpenInquiry()}
                className="px-4 py-2.5 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Plan Custom Event</span>
              </button>

              <a
                href="#event-cost-calculator"
                className="px-4 py-2.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-800 font-semibold text-xs transition-colors duration-200 ease-out flex items-center gap-2 cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Instant Cost Estimator</span>
              </a>

              <a
                href={`tel:${whiteLabel.supportPhone || '+971559323853'}`}
                className="px-4 py-2.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-800 font-semibold text-xs transition-colors duration-200 ease-out flex items-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Call Event Desk: {whiteLabel.supportPhone || '+971 55 932 3853'}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SEGMENTED CATEGORY CONTROLS: Outer 12px - p-1 (4px) = Inner 8px */}
      <section className="bg-white border-b border-slate-200 sticky top-16 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-1 p-1 bg-[#f4f5f8] rounded-[12px] border border-slate-200 overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap ${
                selectedFilter === 'all'
                  ? 'bg-white text-[#00388f] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              All Events ({eventPackages.filter((p) => p.active).length})
            </button>
            {activeCategories.map((cat) => {
              const count = eventPackages.filter((p) => p.active && p.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    selectedFilter === cat.id
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span className="text-[11px] text-slate-400">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="text-slate-600 font-medium hidden sm:flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <span>DTCM permits, audiovisual, catering & crew included</span>
          </div>
        </div>
      </section>

      {/* 4. EVENT PACKAGES GRID (Outer 24px - Padding 16px = Inner 8px; no cards inside cards) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEvents.map((evt) => {
            const isSoldOut = evt.status === 'sold_out';

            return (
              <div
                key={evt.id}
                className={`bg-white rounded-[24px] p-4 border border-slate-200 hover:border-[#00388f] transition-colors duration-200 ease-out flex flex-col justify-between ${
                  isSoldOut ? 'opacity-80' : ''
                }`}
              >
                <div className="space-y-4">
                  {/* Clean Image Header: Outer 24px - p-4 (16px) = Inner 8px */}
                  <div className="relative h-48 w-full overflow-hidden rounded-[8px] bg-[#f4f5f8]">
                    <img
                      src={evt.image}
                      alt={evt.title}
                      className="w-full h-full object-cover"
                    />
                    {isSoldOut && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-[8px] text-[11px] font-semibold bg-rose-700 text-white">
                        Sold Out
                      </span>
                    )}
                  </div>

                  {/* Card Content separated by 1px dividers (no nested cards) */}
                  <div className="divide-y divide-slate-200">
                    <div className="pb-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono text-[#00388f] font-semibold">
                        <span>{evt.capacity}</span>
                        <span className="text-slate-500 font-sans font-normal">
                          {getCategoryName(evt.category)}
                        </span>
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {evt.title}
                      </h3>

                      <p className="text-xs text-slate-500">{evt.tagline}</p>

                      <p className="text-xs text-slate-600 pt-1 leading-relaxed line-clamp-3">
                        {evt.description}
                      </p>
                    </div>

                    {/* Operational Specs Row (1px divider between columns) */}
                    <div className="py-3 grid grid-cols-2 divide-x divide-slate-200 text-xs">
                      <div className="pr-3 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <Clock className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Operating Hours</span>
                        </div>
                        <p className="text-slate-900 font-semibold font-mono">
                          {evt.hoursOperating} Hours
                        </p>
                      </div>

                      <div className="pl-3 space-y-0.5">
                        <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                          <DollarSign className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                          <span>Hourly Rate</span>
                        </div>
                        <p className="text-slate-900 font-semibold font-mono">
                          AED {evt.costPerHourAED.toLocaleString()}/hr
                        </p>
                      </div>
                    </div>

                    {/* Food Option & Catering Row */}
                    <div className="py-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                          <UtensilsCrossed className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                          <span>Catering Policy</span>
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#f4f5f8] text-slate-800 border border-slate-200">
                          {evt.foodOption === 'with_food'
                            ? 'Food Included'
                            : evt.foodOption === 'without_food'
                            ? 'Without Food'
                            : 'With / Without Food'}
                        </span>
                      </div>

                      {evt.foodDetails && (
                        <p className="text-[11px] text-slate-600 leading-snug">{evt.foodDetails}</p>
                      )}

                      {evt.foodOption === 'both_options' && (
                        <div className="pt-1 flex items-center justify-between text-[11px] font-mono text-slate-700">
                          <span>
                            With Food:{' '}
                            <strong className="text-[#00388f]">
                              AED {(evt.priceWithFoodAED || evt.startingPriceAED).toLocaleString()}
                            </strong>
                          </span>
                          <span>
                            Without:{' '}
                            <strong className="text-slate-900">
                              AED{' '}
                              {(
                                evt.priceWithoutFoodAED || Math.round(evt.startingPriceAED * 0.75)
                              ).toLocaleString()}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Assigned Fleet */}
                    <div className="py-3 flex items-center gap-2.5 text-xs">
                      <Ship className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                      <div className="space-y-0.5">
                        <span className="text-[11px] text-slate-500 block">Assigned Fleet</span>
                        <span className="font-semibold text-slate-900 block">{evt.vessel}</span>
                      </div>
                    </div>

                    {/* Inclusions Checklist */}
                    <div className="py-3 space-y-2">
                      <span className="text-[11px] font-semibold text-slate-700 block">
                        Package Inclusions
                      </span>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {evt.inclusions.slice(0, 5).map((inc, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check
                              className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5"
                              strokeWidth={1.75}
                            />
                            <span className="leading-snug">{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Recommended Occasions */}
                    {evt.recommendedOccasions && evt.recommendedOccasions.length > 0 && (
                      <div className="pt-3 space-y-1">
                        <span className="text-[11px] text-slate-500 block">Recommended For</span>
                        <p className="text-xs text-slate-700 font-medium">
                          {evt.recommendedOccasions.join(' · ')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer: Starting Price & Action Button */}
                <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[11px] text-slate-500 block">
                      Starting ({evt.hoursOperating} hrs)
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-lg font-semibold text-slate-900 font-mono">
                        AED {evt.startingPriceAED.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSoldOut}
                    onClick={() => handleOpenInquiry(evt)}
                    className={`px-3.5 py-2 rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out flex items-center gap-1.5 ${
                      isSoldOut
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-[#00388f] hover:bg-[#002a6e] text-white cursor-pointer'
                    }`}
                  >
                    <span>{isSoldOut ? 'Sold Out' : 'Inquire'}</span>
                    {!isSoldOut && <ArrowRight className="w-4 h-4 text-white" strokeWidth={1.75} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. INTERACTIVE EVENT COST & DURATION ESTIMATOR */}
      <section id="event-cost-calculator" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 scroll-mt-24">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200 space-y-6">
          <div className="max-w-3xl space-y-1 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Calculator className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Pricing Estimator</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Interactive Yacht Event Charter Cost & Duration Estimator
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Calculate an instant budget estimate for your Dubai Harbour event based on guest count, charter hours, and culinary preferences.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Calculator Controls */}
            <div className="lg:col-span-7 space-y-5">
              {/* Event Type */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  1. Event Purpose & Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'corporate', label: 'Corporate Gala' },
                    { id: 'birthday', label: 'Birthday Party' },
                    { id: 'wedding', label: 'Yacht Wedding' },
                    { id: 'family', label: 'Family Reunion' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCalcEventType(t.id)}
                      className={`p-2.5 rounded-[8px] border text-xs font-semibold text-center transition-colors duration-150 ease-out cursor-pointer ${
                        calcEventType === t.id
                          ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Guest Count Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    2. Expected Passenger Count
                  </label>
                  <span className="text-sm font-semibold text-[#00388f] font-mono">
                    {calcGuests} Guests
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="150"
                  step="5"
                  value={calcGuests}
                  onChange={(e) => setCalcGuests(parseInt(e.target.value, 10))}
                  className="w-full accent-[#00388f] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono">
                  <span>10 Pax</span>
                  <span>50 Pax</span>
                  <span>100 Pax</span>
                  <span>150 Pax</span>
                </div>
              </div>

              {/* Charter Duration */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    3. Charter Duration (Operating Hours)
                  </label>
                  <span className="text-sm font-semibold text-[#00388f] font-mono">
                    {calcHours} Hours
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[2, 3, 4, 6].map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setCalcHours(hrs)}
                      className={`py-2 rounded-[8px] border text-xs font-semibold transition-colors duration-150 ease-out cursor-pointer ${
                        calcHours === hrs
                          ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f]'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-[#f4f5f8]'
                      }`}
                    >
                      {hrs} Hours
                    </button>
                  ))}
                </div>
              </div>

              {/* Catering Preference */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  4. Catering & Hospitality Format
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalcFoodOption('with_food')}
                    className={`p-3 rounded-[8px] border text-left transition-colors duration-150 ease-out cursor-pointer space-y-0.5 ${
                      calcFoodOption === 'with_food'
                        ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-[#f4f5f8]'
                    }`}
                  >
                    <span className="text-xs font-semibold block">5-Star Copthorne Buffet</span>
                    <span className="text-[11px] text-slate-500 block">AED 120 / person</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCalcFoodOption('bbq')}
                    className={`p-3 rounded-[8px] border text-left transition-colors duration-150 ease-out cursor-pointer space-y-0.5 ${
                      calcFoodOption === 'bbq'
                        ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-[#f4f5f8]'
                    }`}
                  >
                    <span className="text-xs font-semibold block">Live Charcoal BBQ</span>
                    <span className="text-[11px] text-slate-500 block">AED 160 / person</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCalcFoodOption('without_food')}
                    className={`p-3 rounded-[8px] border text-left transition-colors duration-150 ease-out cursor-pointer space-y-0.5 ${
                      calcFoodOption === 'without_food'
                        ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f]'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-[#f4f5f8]'
                    }`}
                  >
                    <span className="text-xs font-semibold block">Without Food</span>
                    <span className="text-[11px] text-slate-500 block">Cruising only (AED 0)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Live Calculation Output Panel (Flat neutral #f4f5f8 surface inside 24px card, 8px radius, 1px dividers) */}
            <div className="lg:col-span-5 bg-[#f4f5f8] border border-slate-200 text-slate-900 p-5 rounded-[8px] divide-y divide-slate-200">
              <div className="pb-4 space-y-1">
                <span className="text-[11px] font-semibold text-[#00388f] block">
                  Estimated Charter Investment
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-semibold font-mono text-slate-900">
                    AED {calculatedEstimate.total.toLocaleString()}
                  </span>
                  <span className="text-xs text-slate-500">incl. 5% VAT</span>
                </div>
                <div className="text-xs text-slate-600">
                  Approx.{' '}
                  <strong className="text-slate-900 font-mono">
                    AED {calculatedEstimate.perPerson.toLocaleString()}
                  </strong>{' '}
                  per guest for {calcGuests} attendees
                </div>
              </div>

              <div className="py-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>
                    Vessel Charter ({calcHours} hrs @ AED{' '}
                    {calculatedEstimate.hourlyYachtRate.toLocaleString()}/hr)
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    AED {calculatedEstimate.yachtCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>
                    Catering (
                    {calcFoodOption === 'without_food'
                      ? 'None'
                      : `${calcGuests} pax @ AED ${calculatedEstimate.foodCostPerPerson}`}
                    )
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    AED {calculatedEstimate.foodCost.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>DTCM Permits & Marine Crew</span>
                  <span className="font-mono font-semibold text-slate-900">
                    AED {calculatedEstimate.dtcmPermitsAndCrew.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>UAE VAT (5%)</span>
                  <span className="font-mono font-semibold text-slate-900">
                    AED {calculatedEstimate.vat.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="pt-4 space-y-3">
                <div className="text-[11px] space-y-1 text-slate-600">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                    <span>Turnkey Inclusions Guaranteed</span>
                  </div>
                  <p className="leading-snug">
                    Captain & crew, soft drinks, ice, fuel on Marina/JBR route, sound system, and Dubai Harbour Slip 14 departure.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleApplyEstimateToInquiry}
                  className="w-full py-2.5 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Request Proposal for this Estimate</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. TURNKEY INCLUSIONS & CATERING (One surface separated by 1px dividers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200 space-y-6">
          <div className="max-w-3xl space-y-1 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Award className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Culinary Excellence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Turnkey Yacht Event Inclusions & 5-Star Copthorne Hotel Catering
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every maritime gathering with Celeste Holidays is catered in direct partnership with Copthorne Hotel Dubai. All menus are 100% Halal certified and served with silver-service hospitality on board.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="pb-4 md:pb-0 md:pr-6 space-y-2.5">
              <UtensilsCrossed className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-slate-900">5-Star International Buffet</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Multi-course spread featuring Mediterranean mezzes, saffron rice, grilled hammour fillet, butter chicken, roasted beef medallions, and handcrafted desserts.
              </p>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#00388f]">
                <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Halal, Vegetarian, Vegan & Jain options available</span>
              </div>
            </div>

            <div className="py-4 md:py-0 md:px-6 space-y-2.5">
              <Sparkles className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-slate-900">Live Charcoal BBQ on Flybridge</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Private onboard chef grilling Australian lamb chops, jumbo tiger prawns, shish tawook skewers, and spiced halloumi against the Dubai Marina skyline.
              </p>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#00388f]">
                <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Live chef & butler service included</span>
              </div>
            </div>

            <div className="pt-4 md:pt-0 md:pl-6 space-y-2.5">
              <Ship className="w-5 h-5 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="text-sm font-semibold text-slate-900">Without Food (Cruising Only)</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Book private yacht charters on an hourly cruising basis with unlimited chilled water, soft beverages, fresh ice, and complete galley access.
              </p>
              <div className="pt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#00388f]">
                <Check className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                <span>Transparent hourly rate with zero hidden costs</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. DUBAI HARBOUR LOGISTICS GUIDE (One surface separated by 1px divider) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200">
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 items-start">
            <div className="pb-6 lg:pb-0 lg:pr-8 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
                <MapPin className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Marina Boarding Hub</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                Dubai Harbour Marina Slip 14 Boarding & Logistics Guide
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Celeste Holidays berths exclusively at <strong>Dubai Harbour Marina, Gate 1, Berth Slip 14</strong>, situated between Bluewaters Island and Palm Jumeirah.
              </p>

              <div className="space-y-2.5 text-xs text-slate-700 pt-1">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <strong>Valet Parking & VIP Drop-off:</strong> Dedicated valet kiosk at Dubai Harbour Gate 1 directly in front of the marina walkway.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <strong>DTCM Passenger Manifest Compliance:</strong> Seamless submission of Emirates IDs or Passports ensures 100% Coast Guard compliance.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <strong>Step-Free Gangway Access:</strong> Wide hydraulic boarding ramps accessible for elder guests and wheelchair passengers.
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <div>
                    <strong>Cruising Route Highlights:</strong> Dubai Marina Canal, JBR Beach, Ain Dubai, Atlantis The Palm, and Burj Al Arab.
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 lg:pt-0 lg:pl-8 space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Navigation className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Arrival & Boarding Protocol</span>
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Please ask guests to arrive at <strong>Gate 1, Slip 14</strong> fifteen (15) minutes prior to scheduled departure. Our event liaison will verify the manifest and escort everyone aboard.
                </p>
              </div>

              <div className="bg-[#f4f5f8] px-4 rounded-[8px] border border-slate-200 divide-y divide-slate-200 text-xs">
                <div className="py-2.5 flex justify-between text-slate-600">
                  <span>Marina Location</span>
                  <span className="font-semibold text-slate-900">Dubai Harbour, Gate 1</span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600">
                  <span>Berth Slip</span>
                  <span className="font-semibold text-[#00388f]">Slip 14 (Red Carpet Ramp)</span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600">
                  <span>GPS Coordinates</span>
                  <span className="font-mono font-semibold text-slate-900">25.0934° N, 55.1432° E</span>
                </div>
                <div className="py-2.5 flex justify-between text-slate-600">
                  <span>Event Desk Contact</span>
                  <span className="font-semibold text-slate-900">
                    {whiteLabel.supportPhone || '+971 55 932 3853'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-600">
                <ShieldCheck className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                <span>Certified by Dubai Maritime City Authority (DMCA) & DTCM.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FREQUENTLY ASKED QUESTIONS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200 space-y-4">
          <div className="max-w-3xl space-y-1 pb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <HelpCircle className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Event FAQ</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Frequently Asked Questions About Yacht Events in Dubai
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Answers to common questions regarding private charters, catering inclusions, DTCM event permits, and music systems.
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-t border-slate-200">
            {faqItems.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left gap-4 font-semibold text-sm text-slate-900 hover:text-[#00388f] transition-colors duration-150 ease-out cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ease-out ${
                        isOpen ? 'rotate-180 text-[#00388f]' : ''
                      }`}
                      strokeWidth={1.75}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">{item.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. CLIENT REVIEWS & TRUST SIGNALS (One surface separated by 1px dividers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200 space-y-6">
          <div className="max-w-3xl space-y-1 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Star className="w-4 h-4 text-[#00388f] fill-[#00388f]" strokeWidth={1.75} />
              <span>Client Experiences</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
              Trusted by Leading Corporations & Private Celebrants
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {[
              {
                name: 'Tariq Al Hashemi',
                role: 'VP Corporate Relations, Tech Innovators MENA',
                text: '“We hosted our 85-guest annual corporate awards gala aboard the luxury catamaran. The Copthorne catering was flawless, the presentation screens worked seamlessly, and departure from Slip 14 was effortless.”',
                rating: 5,
                occasion: 'Corporate Gala (85 Guests)'
              },
              {
                name: 'Elena Rostova',
                role: 'Private Celebrant, Dubai Marina',
                text: '“Organized my husband’s 40th birthday with the Live Charcoal BBQ package. The chef was wonderful, the sunset view by Burj Al Arab was unforgettable, and the staff took care of every single guest.”',
                rating: 5,
                occasion: '40th Birthday Charter (35 Guests)'
              },
              {
                name: 'Marcus & Chloe Vance',
                role: 'Wedding Reception, Palm Jumeirah',
                text: '“Having our wedding reception on the sea was the best decision we made. Transparent hourly rates, step-free boarding for my grandparents, and outstanding hospitality from start to finish.”',
                rating: 5,
                occasion: 'Yacht Wedding (60 Guests)'
              }
            ].map((rev, i) => (
              <div
                key={i}
                className="py-4 first:pt-0 last:pb-0 md:py-0 md:px-6 md:first:pl-0 md:last:pr-0 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    {[...Array(rev.rating)].map((_, r) => (
                      <Star
                        key={r}
                        className="w-4 h-4 text-[#00388f] fill-[#00388f]"
                        strokeWidth={1.75}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.text}</p>
                </div>
                <div className="pt-2 space-y-0.5">
                  <span className="font-semibold text-slate-900 text-xs block">{rev.name}</span>
                  <span className="text-[11px] text-slate-500 block">{rev.role}</span>
                  <span className="text-[11px] font-semibold text-[#00388f] block">
                    {rev.occasion}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. TURNKEY HOSPITALITY CALLOUT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
        <div className="bg-white rounded-[24px] p-4 sm:p-6 border border-slate-200 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Sparkles className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Full-Service Maritime Event Production</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
              Need a Custom Yacht Charter or Megayacht Buyout?
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Our dedicated corporate and private event producers handle every detail: DTCM event permits, floral installations, red carpet arrival at Dubai Harbour Berth 14, audiovisual stages, and catering with or without food packages.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => handleOpenInquiry()}
              className="w-full sm:w-auto px-4 py-2.5 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer"
            >
              Request Custom Event Proposal
            </button>
            <a
              href={`mailto:${whiteLabel.supportEmail || 'events@celesteholidays.ae'}`}
              className="w-full sm:w-auto px-4 py-2.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-800 font-semibold text-xs transition-colors duration-200 ease-out text-center"
            >
              Email Event Specialist
            </a>
          </div>
        </div>
      </section>

      {/* 11. INQUIRY / RFP PROPOSAL MODAL (Outer 24px - p-4 = Inner 8px) */}
      {inquiryModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-xl rounded-[12px] m3-elevation-3 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-4">
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-[#00388f] block">
                  Bespoke Event Inquiries
                </span>
                <h3 className="text-base font-semibold text-slate-900">
                  {selectedEventPackage
                    ? `Inquire: ${selectedEventPackage.title}`
                    : 'Plan a Private or Corporate Event'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInquiryModalOpen(false)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer p-1.5 rounded-[8px] hover:bg-[#f4f5f8] transition-colors duration-150 ease-out"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            {isSubmitted ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-[8px] bg-[#f4f5f8] text-[#00388f] flex items-center justify-center mx-auto border border-slate-200">
                  <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} />
                </div>
                <h4 className="text-lg font-semibold text-slate-900">Proposal Request Received</h4>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you, <strong>{clientName || 'Valued Guest'}</strong>. Our event management team has received your inquiry for <strong>{eventType}</strong> on <strong>{eventDate}</strong> ({guestCount} guests). Food policy selected: <strong>{foodPreference === 'with_food' ? '5-Star Catering Included' : foodPreference === 'without_food' ? 'Without Food (Cruising Only)' : 'Custom Catering Consultation'}</strong>. We will contact you at <strong>{clientEmail}</strong> within 2 hours.
                </p>
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setInquiryModalOpen(false)}
                    className="px-5 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs cursor-pointer transition-colors duration-200 ease-out"
                  >
                    Close Window
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
                {selectedEventPackage && (
                  <div className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-3 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-semibold text-[#00388f] block">
                        Selected Package
                      </span>
                      <span className="font-semibold text-slate-900 text-xs block">
                        {selectedEventPackage.title}
                      </span>
                      <span className="text-[11px] text-slate-500 block">
                        {selectedEventPackage.hoursOperating} Hours Operating · AED{' '}
                        {selectedEventPackage.costPerHourAED.toLocaleString()}/hr
                      </span>
                    </div>
                    <div className="text-right space-y-0.5">
                      <span className="text-[11px] text-slate-500 block">Starting Cost</span>
                      <span className="font-mono font-semibold text-slate-900 text-sm block">
                        AED {selectedEventPackage.startingPriceAED.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sarah Jenkins"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Company or Family Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Emirates Tech LLC"
                      value={companyOrFamily}
                      onChange={(e) => setCompanyOrFamily(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="sarah@example.com"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+971 50 123 4567"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Occasion / Type
                    </label>
                    <select
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="Birthday Celebration">Birthday Party</option>
                      <option value="Anniversary & Proposal">Anniversary / Proposal</option>
                      <option value="Yacht Wedding Reception">Yacht Wedding</option>
                      <option value="Family Reunion Gathering">Family Reunion</option>
                      <option value="Corporate Product Launch">Corporate Product Launch</option>
                      <option value="Executive Boardroom Meeting">Executive Meeting</option>
                      <option value="Annual Awards Gala Dinner">Annual Awards Gala</option>
                      <option value="Corporate Business Lunch">Business Lunch</option>
                      <option value="Other Custom Event">Custom Yacht Charter</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Expected Guests
                    </label>
                    <select
                      value={guestCount}
                      onChange={(e) => setGuestCount(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="10 - 25">10 - 25 Guests</option>
                      <option value="25 - 50">25 - 50 Guests</option>
                      <option value="50 - 100">50 - 100 Guests</option>
                      <option value="100 - 200">100 - 200 Guests</option>
                      <option value="200+">200+ Megayacht Buyout</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-semibold text-[11px]">
                    Food & Catering Option *
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <label
                      className={`p-2.5 rounded-[8px] border flex items-center gap-2 cursor-pointer transition-colors duration-150 ease-out ${
                        foodPreference === 'with_food'
                          ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="foodPref"
                        checked={foodPreference === 'with_food'}
                        onChange={() => setFoodPreference('with_food')}
                        className="accent-[#00388f]"
                      />
                      <span>With Food (5-Star Catering)</span>
                    </label>

                    <label
                      className={`p-2.5 rounded-[8px] border flex items-center gap-2 cursor-pointer transition-colors duration-150 ease-out ${
                        foodPreference === 'without_food'
                          ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="foodPref"
                        checked={foodPreference === 'without_food'}
                        onChange={() => setFoodPreference('without_food')}
                        className="accent-[#00388f]"
                      />
                      <span>Without Food</span>
                    </label>

                    <label
                      className={`p-2.5 rounded-[8px] border flex items-center gap-2 cursor-pointer transition-colors duration-150 ease-out ${
                        foodPreference === 'custom'
                          ? 'border-[#00388f] bg-[#f4f5f8] text-[#00388f] font-semibold'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="foodPref"
                        checked={foodPreference === 'custom'}
                        onChange={() => setFoodPreference('custom')}
                        className="accent-[#00388f]"
                      />
                      <span>Custom Catering</span>
                    </label>
                  </div>
                </div>

                {foodPreference !== 'without_food' && (
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Catering & Hospitality Style
                    </label>
                    <select
                      value={cateringStyle}
                      onChange={(e) => setCateringStyle(e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="5-Star International Buffet">
                        Copthorne 5-Star International Buffet (Halal Certified)
                      </option>
                      <option value="Live Charcoal BBQ & Seafood">
                        Live Charcoal BBQ & Seafood Skewers
                      </option>
                      <option value="Silver Plated Fine Dining">
                        Silver Plated 4-Course Fine Dining
                      </option>
                      <option value="Artisan Canapes & Cocktail Bites">
                        Artisan Canapés & Cocktail Bites
                      </option>
                      <option value="Coffee, Tea & Fresh Pastries">
                        Executive Coffee, Tea & Fresh Pastries
                      </option>
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-slate-700 font-semibold text-[11px]">
                    Special Requests, Audio-Visual, or Decor Needs
                  </label>
                  <textarea
                    rows={2}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="e.g. DJ sound system, 4K LED presentation screen, custom backdrop..."
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white resize-none transition-colors duration-150 ease-out"
                  />
                </div>

                <div className="pt-3 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setInquiryModalOpen(false)}
                    className="min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-[8px] cursor-pointer transition-colors duration-150 ease-out"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4 text-white" strokeWidth={1.75} />
                    <span>Submit Proposal Request</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
