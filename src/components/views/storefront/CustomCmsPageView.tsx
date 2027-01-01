import React, { useState } from 'react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { MuiAlert } from '../../common/MuiAlert';
import { StorefrontBreadcrumb } from '../../common/StorefrontBreadcrumb';
import {
  MapPin,
  Phone,
  Mail,
  MessageSquare,
  Clock,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Anchor,
  Calendar,
  Send,
  HelpCircle,
  AlertCircle
} from 'lucide-react';

interface CustomCmsPageViewProps {
  pageSlug: string;
  onNavigateToExperiences: () => void;
  onNavigateToContact: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const CustomCmsPageView: React.FC<CustomCmsPageViewProps> = ({
  pageSlug,
  onNavigateToExperiences,
  onNavigateToContact,
  onNavigateTab
}) => {
  const { cmsPages, cmsContact, whiteLabel } = useCeleste();
  const { notifySuccess } = useNotification();
  const page = cmsPages.find((p) => p.slug === pageSlug);

  // FAQ open item tracker
  const [openFaqIndices, setOpenFaqIndices] = useState<Record<string, number | null>>({});

  // Inquiry form state
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    guests: '2',
    notes: ''
  });

  const toggleFaq = (sectionId: string, idx: number) => {
    setOpenFaqIndices((prev) => ({
      ...prev,
      [sectionId]: prev[sectionId] === idx ? null : idx
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitted(true);
    notifySuccess('Our Dubai Harbour concierge will contact you within 15 minutes.', 'Inquiry Received');
    setTimeout(() => {
      setFormSubmitted(false);
      setFormData({ name: '', email: '', phone: '', date: '', guests: '2', notes: '' });
    }, 4500);
  };

  if (!page) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center animate-fadeIn">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Page Not Found</h1>
        <p className="text-slate-600 mb-6 text-sm">
          The requested page <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-800">/{pageSlug}</span> has not been published or has been moved by administrator.
        </p>
        <button
          type="button"
          onClick={onNavigateToExperiences}
          className="px-6 py-2.5 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-sm transition inline-flex items-center gap-2 cursor-pointer"
        >
          <span>Explore All Experiences</span>
          <ArrowRight className="w-4 h-4 text-white" />
        </button>
      </div>
    );
  }

  const enabledSections = [...page.sections]
    .filter((s) => s.active)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="min-h-screen bg-white text-slate-900 animate-fadeIn">
      {/* Breadcrumb Trail */}
      <StorefrontBreadcrumb
        items={[
          {
            label: 'Home',
            onClick: () =>
              onNavigateTab ? onNavigateTab('home') : (window.location.hash = '#/storefront'),
          },
          { label: page.title },
        ]}
      />

      {/* Render Sections in configured order */}
      <div className="space-y-12 pb-16">
        {enabledSections.map((section) => {
          const cfg = section.config || {};

          switch (section.type) {
            case 'hero': {
              return (
                <section
                  key={section.id}
                  className="relative overflow-hidden bg-slate-900 text-white min-h-[380px] sm:min-h-[460px] flex items-center"
                >
                  {/* Background image & gradient overlay */}
                  <div className="absolute inset-0 z-0">
                    <img
                      src={cfg.imageUrl || 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1600&q=80'}
                      alt={cfg.headline || page.title}
                      className="w-full h-full object-cover object-center opacity-40"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-900/80 to-transparent" />
                  </div>

                  <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
                    <div className="max-w-2xl space-y-4">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[6px] bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-semibold">
                        <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                        <span>{page.title}</span>
                      </div>
                      <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                        {cfg.headline || section.title || page.title}
                      </h1>
                      {(cfg.description || section.subtitle) && (
                        <p className="text-base sm:text-lg text-slate-200 font-normal leading-relaxed">
                          {cfg.description || section.subtitle}
                        </p>
                      )}
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (cfg.ctaPrimaryRoute && onNavigateTab) {
                              onNavigateTab(cfg.ctaPrimaryRoute);
                            } else {
                              onNavigateToExperiences();
                            }
                          }}
                          className="px-6 py-3 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs transition flex items-center gap-2 cursor-pointer"
                        >
                          <span>{cfg.ctaPrimaryText || 'Explore Packages'}</span>
                          <ArrowRight className="w-4 h-4 text-white" />
                        </button>
                        <button
                          type="button"
                          onClick={onNavigateToContact}
                          className="px-5 py-3 rounded-[8px] bg-slate-900/75 hover:bg-slate-800 border border-white/25 text-white font-semibold text-xs transition cursor-pointer"
                        >
                          {cfg.ctaSecondaryText || 'Contact Concierge'}
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              );
            }

            case 'cards_grid': {
              const cards: Array<any> = Array.isArray(cfg.cards) ? cfg.cards : [];
              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                  <div className="text-center max-w-2xl mx-auto mb-8">
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                      {section.title || 'Featured Fleet & Options'}
                    </h2>
                    {section.subtitle && <p className="text-slate-600 text-sm mt-1">{section.subtitle}</p>}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {cards.map((card, cIdx) => (
                      <div
                        key={card.id || cIdx}
                        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col group"
                      >
                        {card.imageUrl && (
                          <div className="h-48 overflow-hidden relative bg-slate-100">
                            <img
                              src={card.imageUrl}
                              alt={card.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            {card.badge && (
                              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#0047b3] text-white shadow-xs">
                                {card.badge}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0047b3] transition">
                              {card.title}
                            </h3>
                            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                              {card.description}
                            </p>
                          </div>
                          <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => {
                                if (card.linkUrl && onNavigateTab) {
                                  onNavigateTab(card.linkUrl.replace(/^\/?#?\/?/, ''));
                                } else {
                                  onNavigateToExperiences();
                                }
                              }}
                              className="text-xs font-bold text-[#0047b3] hover:text-[#003b99] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <span>{card.ctaText || 'Learn More'}</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }

            case 'contact_details': {
              return (
                <section key={section.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                  <div className="bg-gradient-to-br from-blue-900 to-slate-900 text-white rounded-[12px] border border-slate-800 p-6 sm:p-10 overflow-hidden relative">
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                      <div className="lg:col-span-7 space-y-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-[11px] font-semibold border border-blue-400/30">
                          <Anchor className="w-3.5 h-3.5" />
                          <span>Direct Berth & Pier Concierge</span>
                        </span>
                        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                          {section.title || 'Dubai Harbour Marina Berth Slip 14'}
                        </h2>
                        <p className="text-slate-300 text-sm leading-relaxed">
                          {section.subtitle || 'Visit our physical boarding gate at Dubai Harbour Marina or connect directly with our operations dispatch team.'}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs">
                          <div className="flex items-start gap-2.5 bg-white/10 rounded-xl p-3 border border-white/15">
                            <MapPin className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-white block">Boarding Location</span>
                              <span className="text-slate-300">
                                {cmsContact?.berthLocation || 'Gate 1, Slip 14, Dubai Harbour Marina, Dubai, UAE'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5 bg-white/10 rounded-xl p-3 border border-white/15">
                            <Phone className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-white block">Telephone Hotline</span>
                              <a
                                href={`tel:${cmsContact?.supportPhone || '+971559323853'}`}
                                className="text-blue-300 hover:text-white transition font-mono"
                              >
                                {cmsContact?.supportPhone || '+971 55 932 3853'}
                              </a>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5 bg-white/10 rounded-xl p-3 border border-white/15">
                            <Mail className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-white block">Concierge Email</span>
                              <a
                                href={`mailto:${cmsContact?.supportEmail || 'charters@celesteholidays.ae'}`}
                                className="text-blue-300 hover:text-white transition font-mono"
                              >
                                {cmsContact?.supportEmail || 'charters@celesteholidays.ae'}
                              </a>
                            </div>
                          </div>

                          <div className="flex items-start gap-2.5 bg-white/10 rounded-xl p-3 border border-white/15">
                            <Clock className="w-4 h-4 text-blue-300 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-bold text-white block">Operations Hours</span>
                              <span className="text-slate-300">
                                {cmsContact?.openingHours || '08:00 – 23:00 Daily GST'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5 flex flex-col gap-3">
                        <a
                          href={`https://wa.me/${(cmsContact?.whatsappNumber || cmsContact?.supportPhone || '+971559323853').replace(/\D/g, '')}?text=Hello%20Celeste%20Holidays%2C%20I%20would%20like%20to%20inquire%20about%20booking`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Chat on WhatsApp ({cmsContact?.whatsappNumber || '+971 55 932 3853'})</span>
                        </a>
                        <button
                          type="button"
                          onClick={onNavigateToExperiences}
                          className="w-full py-3 px-5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                        >
                          <span>Browse Available Experiences</span>
                          <ArrowRight className="w-4 h-4 text-slate-700" />
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              );
            }

            case 'faq_accordion': {
              const items: Array<{ question: string; answer: string }> = Array.isArray(cfg.faqs) ? cfg.faqs : [];
              const activeIdx = openFaqIndices[section.id] ?? 0;
              return (
                <section key={section.id} className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                  <div className="text-center mb-8">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0047b3] text-xs font-bold border border-blue-200">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Clear Answers</span>
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
                      {section.title || 'Frequently Asked Questions'}
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {items.map((item, idx) => {
                      const isOpen = activeIdx === idx;
                      return (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFaq(section.id, idx)}
                            className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm text-slate-900 hover:text-[#0047b3] transition cursor-pointer"
                          >
                            <span>{item.question}</span>
                            <ChevronDown
                              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                                isOpen ? 'rotate-180 text-[#0047b3]' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3 animate-fadeIn">
                              {item.answer}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            }

            case 'content_rich': {
              return (
                <section key={section.id} className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
                  <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 sm:p-10">
                    {section.title && (
                      <h2 className="text-2xl font-bold text-slate-900 mb-4 tracking-tight">
                        {section.title}
                      </h2>
                    )}
                    <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-line">
                      {cfg.htmlContent || cfg.description || ''}
                    </div>
                  </div>
                </section>
              );
            }

            case 'form_builder': {
              return (
                <section key={section.id} className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                    <div className="mb-6">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                        {section.title || 'Send Charter & Reservation Inquiry'}
                      </h2>
                      {section.subtitle && <p className="text-xs text-slate-600 mt-1">{section.subtitle}</p>}
                    </div>

                    {formSubmitted ? (
                      <MuiAlert severity="success" title="Inquiry Received Successfully" dense>
                        Our Dubai Harbour concierge will contact you within 15 minutes with customized quotes and berth availability.
                      </MuiAlert>
                    ) : (
                      <form onSubmit={handleFormSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Full Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={formData.name}
                              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                              placeholder="e.g. Captain James Smith"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#0047b3] outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Email Address *
                            </label>
                            <input
                              type="email"
                              required
                              value={formData.email}
                              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                              placeholder="james@example.com"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#0047b3] outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Phone / WhatsApp *
                            </label>
                            <input
                              type="tel"
                              required
                              value={formData.phone}
                              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                              placeholder="+971 55 932 3853"
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#0047b3] outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                              Preferred Date
                            </label>
                            <input
                              type="date"
                              value={formData.date}
                              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#0047b3] outline-hidden"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Special Inquiries or Catering Requests
                          </label>
                          <textarea
                            rows={3}
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Tell us about your event, number of guests, catering requirements..."
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#0047b3] outline-hidden resize-none"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Send className="w-4 h-4 text-white" />
                          <span>Submit Inquiry to Concierge</span>
                        </button>
                      </form>
                    )}
                  </div>
                </section>
              );
            }

            default:
              return null;
          }
        })}
      </div>
    </div>
  );
};
