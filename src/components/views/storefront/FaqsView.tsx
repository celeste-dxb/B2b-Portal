import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  ChevronDown,
  Search,
  CheckCircle2,
  Phone,
  MessageSquare,
  Sparkles
} from 'lucide-react';

interface FaqsViewProps {
  onNavigateToExperiences: () => void;
  onNavigateToContact: () => void;
}

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const FAQ_DATA: FaqItem[] = [
  {
    id: 'f1',
    category: 'Boarding & Arrival',
    question: 'What time should I arrive before departure?',
    answer: 'We recommend arriving 20 to 30 minutes prior to your scheduled cruise time. This allows comfortable time for parking, ticket scanning at our Dubai Harbour Gate 1 berth slip 14, and welcome drinks.'
  },
  {
    id: 'f2',
    category: 'Boarding & Arrival',
    question: 'Where is the exact boarding location at Dubai Harbour Marina?',
    answer: 'Our vessel is berthed at Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE. There is dedicated valet and self-parking at Gate 1, and direct drop-off access for RTA Taxis, Uber, and Careem.'
  },
  {
    id: 'f3',
    category: 'Boarding & Arrival',
    question: 'Do I need to print my tickets?',
    answer: 'No physical printing is required. Simply present the digital confirmation barcode or QR code on your mobile phone or Apple Wallet upon gangway boarding.'
  },
  {
    id: 'f4',
    category: 'Dining & Food',
    question: 'Is all food served on board 100% Halal certified?',
    answer: 'Yes, 100% of meats, poultry, and ingredients served on Celeste cruises are prepared in partnership with Copthorne Hotel Dubai Marina executive kitchens under strict UAE Halal standards.'
  },
  {
    id: 'f5',
    category: 'Dining & Food',
    question: 'Are vegetarian, vegan, and Jain options available?',
    answer: 'Yes. Our international buffet features extensive vegetarian sections including fresh Mediterranean salads, warm lentil soups, paneer curries, steamed basmati rice, pasta, and fresh fruits. Jain meals can be arranged upon 24 hours advance notice.'
  },
  {
    id: 'f6',
    category: 'Dining & Food',
    question: 'Are beverages included in the ticket price?',
    answer: 'Yes. All packages include unlimited chilled soft drinks, mineral water, welcome juices, and hot tea/coffee throughout the entire duration of the cruise.'
  },
  {
    id: 'f7',
    category: 'Dress Code & Comfort',
    question: 'What is the recommended dress code?',
    answer: 'Smart casual or elegant resort attire is recommended. While evening breezes are comfortable on the open upper sky deck, the main salon is fully air-conditioned. We advise flat comfortable footwear on the gangway.'
  },
  {
    id: 'f8',
    category: 'Dress Code & Comfort',
    question: 'Will I experience sea sickness on the cruise?',
    answer: 'Unlike single-hull boats, Celeste is a wide twin-hull catamaran engineered specifically for hydro-stability. Cruising takes place inside the calm sheltered waters of Dubai Marina and along the coast with minimal wave roll.'
  },
  {
    id: 'f9',
    category: 'Children & Family',
    question: 'Are infants and young children allowed on board?',
    answer: 'Yes, children of all ages are welcome. Infants under 3 years old join free of charge with certified infant life jackets provided on board. Strollers can be folded and stored in the salon foyer.'
  },
  {
    id: 'f10',
    category: 'Children & Family',
    question: 'What entertainment is provided for families?',
    answer: 'Our 2-hour dinner cruise features live cultural Tanura dance and Darbuka drumming performances, along with ambient background music and stunning night illumination of Ain Dubai.'
  },
  {
    id: 'f11',
    category: 'Cancellations & Policies',
    question: 'What is your cancellation and refund policy?',
    answer: 'We provide 100% free cancellation or date rescheduling up to 24 hours prior to departure. Simply click "My Bookings" in the header or contact our concierge team.'
  },
  {
    id: 'f12',
    category: 'Cancellations & Policies',
    question: 'What happens in case of rough weather or Coast Guard advisories?',
    answer: 'Guest safety is our highest priority. If Dubai Maritime City Authority restricts open-sea routing due to high winds, we cruise along the sheltered inner Marina canals, or offer you a complimentary reschedule or full refund.'
  },
  {
    id: 'f13',
    category: 'Private Charters',
    question: 'Can I charter the entire catamaran or yacht for private events?',
    answer: 'Yes, our 85ft twin-hull catamaran and luxury motor yachts are available for private charters for birthdays, weddings, corporate launches, and VIP celebrations. Custom menus, DJ sound setups, and bespoke routes are available.'
  }
];

export const FaqsView: React.FC<FaqsViewProps> = ({
  onNavigateToExperiences,
  onNavigateToContact
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openFaqId, setOpenFaqId] = useState<string | null>('f1');

  const categories = ['All', 'Boarding & Arrival', 'Dining & Food', 'Dress Code & Comfort', 'Children & Family', 'Cancellations & Policies', 'Private Charters'];

  const filteredFaqs = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchSearch =
        searchQuery.trim() === '' ||
        item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.answer.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="bg-white text-slate-800 animate-fadeIn">
      {/* Header */}
      <section className="bg-[#f8fafc] border-b border-slate-200 py-14 sm:py-20 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[6px] bg-white border border-slate-200 text-[#0047b3] text-xs font-semibold">
            <HelpCircle className="w-3.5 h-3.5 text-[#0047b3]" />
            <span>Frequently Asked Questions</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-800 leading-tight">
            Everything You Need to Know
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
            Find immediate answers regarding boarding times, dietary options, vessel stability, infant policies, and easy cancellation.
          </p>

          {/* Search box */}
          <div className="max-w-md mx-auto pt-3 relative">
            <Search className="w-4 h-4 text-[#0047b3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search questions (e.g. halal, parking, infants, cancellation)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-[8px] pl-10 pr-4 py-3 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0047b3]"
            />
          </div>
        </div>
      </section>

      {/* Main Accordion Grid */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-8">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-[8px] text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#0047b3] text-white font-bold'
                  : 'bg-white hover:bg-blue-50/60 text-slate-700 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Accordion Items */}
        <div className="space-y-4">
          {filteredFaqs.length === 0 ? (
            <div className="p-8 text-center bg-[#f8fafc] border border-slate-200 rounded-[12px] space-y-2">
              <p className="text-sm font-semibold text-slate-700">No questions found matching your search.</p>
              <p className="text-xs text-slate-500">Contact our concierge desk directly for instant assistance.</p>
              <button
                type="button"
                onClick={onNavigateToContact}
                className="mt-2 px-5 py-2.5 rounded-[8px] bg-[#0047b3] text-white text-xs font-bold hover:bg-[#003b99] transition cursor-pointer"
              >
                Contact Concierge
              </button>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="border border-slate-200 rounded-[12px] overflow-hidden bg-white transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50 transition"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-[#0047b3] uppercase tracking-wider block">
                        {faq.category}
                      </span>
                      <span className="text-sm font-bold text-slate-800 block leading-snug">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#0047b3] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-5 sm:px-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-fadeIn">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Still Have Questions CTA */}
        <div className="p-6 sm:p-8 rounded-[12px] bg-[#f8fafc] border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-base font-bold text-slate-800">Still have questions?</h3>
            <p className="text-xs text-slate-600">
              Our Dubai reservations team is available on WhatsApp and phone daily.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onNavigateToContact}
              className="px-6 py-2.5 rounded-[8px] bg-white text-[#0047b3] border border-[#0047b3] font-bold text-xs hover:bg-blue-50/50 transition cursor-pointer"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={onNavigateToExperiences}
              className="px-6 py-2.5 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition cursor-pointer"
            >
              Book an Experience
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
