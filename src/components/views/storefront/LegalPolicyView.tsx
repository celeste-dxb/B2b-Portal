import React from 'react';
import {
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';

export type LegalPolicyType = 'privacy-policy' | 'terms-and-conditions' | 'return-policy';

interface LegalPolicyViewProps {
  policyType: LegalPolicyType;
  onSelectPolicy: (policy: LegalPolicyType) => void;
  onNavigateToContact: () => void;
}

const OFFICIAL_WEBSITE_URL = 'https://celestecruise.com';

const POLICY_TABS: Array<{ id: LegalPolicyType; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'privacy-policy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'terms-and-conditions', label: 'Terms & Conditions', icon: FileText },
  { id: 'return-policy', label: 'Return & Refund Policy', icon: RotateCcw }
];

const WebsiteLink: React.FC<{ label?: string; className?: string }> = ({
  label = 'https://celestecruise.com',
  className = ''
}) => (
  <a
    href={OFFICIAL_WEBSITE_URL}
    target="_blank"
    rel="noopener noreferrer"
    className={`text-[#0047b3] hover:text-[#00388f] underline underline-offset-2 font-medium inline-flex items-center gap-1 ${className}`}
  >
    <span>{label}</span>
    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
  </a>
);

export const LegalPolicyView: React.FC<LegalPolicyViewProps> = ({
  policyType,
  onSelectPolicy,
  onNavigateToContact
}) => {
  const { whiteLabel } = useCeleste();
  const legalName = whiteLabel.legalEntityName || 'Celeste Holidays Destination Management LLC';
  const supportEmail = whiteLabel.supportEmail || 'reservations@celestecruise.com';
  const supportPhone = whiteLabel.supportPhone || '+971 4 399 8812';
  const headOffice = whiteLabel.headOfficeAddress || 'Level 28, Marina Plaza, Dubai Marina, UAE';
  const tradeLicense = whiteLabel.tradeLicenseDisplay || 'DET Commercial License: 884920-DXB';
  const trnDisplay = whiteLabel.trnDisplay || 'UAE FTA TRN: 100492817200003';

  const headingMeta: Record<LegalPolicyType, { title: string; subtitle: string; updated: string }> = {
    'privacy-policy': {
      title: 'Privacy Policy',
      subtitle:
        'How we collect, use, protect, and store your personal information across our booking portal and official cruise website.',
      updated: 'Last updated: January 1, 2027'
    },
    'terms-and-conditions': {
      title: 'Terms & Conditions',
      subtitle:
        'Governing terms for reservations, boarding requirements, pricing, safety protocols, and portal access.',
      updated: 'Last updated: January 1, 2027'
    },
    'return-policy': {
      title: 'Return & Refund Policy',
      subtitle:
        'Cancellation windows, rescheduling flexibility, weather advisories, and refund timelines for cruises and experiences.',
      updated: 'Last updated: January 1, 2027'
    }
  };

  const currentMeta = headingMeta[policyType];

  return (
    <div className="bg-white text-slate-800 animate-fadeIn">
      {/* Header */}
      <section className="bg-[#f8fafc] border-b border-slate-200 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0047b3]">
              Legal &amp; Guest Policies · {currentMeta.updated}
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {currentMeta.title}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
              {currentMeta.subtitle}{' '}
              Official website: <WebsiteLink label="celestecruise.com" />.
            </p>
          </div>

          {/* Policy Navigation Tabs */}
          <div className="flex flex-wrap gap-2 pt-2">
            {POLICY_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === policyType;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectPolicy(tab.id)}
                  className={`px-4 py-2 rounded-[8px] border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                    isActive
                      ? 'bg-[#0047b3] text-white border-[#0047b3]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#0047b3] hover:text-[#0047b3]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8 space-y-8 text-sm text-slate-700 leading-relaxed">
            {policyType === 'privacy-policy' && (
              <>
                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">1. Who We Are</h2>
                  <p>
                    This Privacy Policy applies to bookings, inquiries, and partner services operated by{' '}
                    <strong className="text-slate-900">{legalName}</strong> through this reservations portal
                    and our official website at <WebsiteLink />.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">2. Information We Collect</h2>
                  <p>
                    When you reserve a cruise, yacht charter, or holiday package via this portal or{' '}
                    <WebsiteLink label="celestecruise.com" />, we may collect:
                  </p>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                    <li>Guest name, email address, phone/WhatsApp number, and nationality.</li>
                    <li>Booking details including trip timing, passenger counts, and special requests.</li>
                    <li>
                      Emirates ID or passport details strictly when required for Dubai Coast Guard
                      passenger manifests and maritime clearance.
                    </li>
                    <li>
                      Payment confirmation references processed via PCI-compliant payment providers
                      (full card numbers are never stored on our servers).
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">3. How We Use Your Data</h2>
                  <p>
                    We use collected data solely to confirm reservations, issue boarding passes and QR
                    tickets, coordinate table allocations and dietary requests, send departure updates,
                    comply with UAE maritime and tax regulations, and provide guest support.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">4. Data Sharing &amp; Protection</h2>
                  <p>
                    We do not sell guest personal data. Information is shared only with authorized
                    vessel operations staff, licensed third-party booking partners (such as Bókun,
                    GetYourGuide, Viator, Klook, or Trip.com when you book through them), payment
                    processors, or UAE authorities as required by law.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">5. Your Privacy Rights</h2>
                  <p>
                    You may request access, correction, or deletion of your personal records (subject
                    to statutory retention requirements) by contacting us at{' '}
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-[#0047b3] hover:text-[#00388f] underline underline-offset-2 font-medium"
                    >
                      {supportEmail}
                    </a>{' '}
                    or visiting <WebsiteLink /> for additional contact details.
                  </p>
                </div>
              </>
            )}

            {policyType === 'terms-and-conditions' && (
              <>
                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
                  <p>
                    By accessing this portal, placing a reservation, or browsing our official website{' '}
                    <WebsiteLink />, you agree to these Terms &amp; Conditions established by{' '}
                    <strong className="text-slate-900">{legalName}</strong>.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">2. Reservations &amp; Confirmation</h2>
                  <p>
                    All bookings are subject to live vessel capacity and departure schedules. A
                    reservation is confirmed once payment is authorized (or approved under an active
                    B2B partner credit line) and a confirmation reference is issued. Trip timings are
                    listed on each booking voucher and on <WebsiteLink label="celestecruise.com" />.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">3. Boarding, Check-In &amp; ID</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                    <li>Guests must arrive at the designated Dubai Harbour berth 30 minutes prior to departure.</li>
                    <li>
                      Valid original photo identification (Emirates ID or passport) may be required for
                      Coast Guard clearance before boarding.
                    </li>
                    <li>
                      Vessels depart strictly on schedule; missed departures due to late arrival are
                      treated as no-shows.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">4. Guest Conduct &amp; Safety</h2>
                  <p>
                    Guests must follow all instructions from the captain and crew at all times. We
                    reserve the right to refuse boarding or disembark any guest whose behavior
                    compromises vessel safety or the comfort of other passengers.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">5. Pricing, Taxes &amp; Updates</h2>
                  <p>
                    Prices displayed in AED include applicable UAE VAT unless stated otherwise. For
                    current cruise itineraries, departure schedules, and published terms, please also
                    refer to <WebsiteLink />. These terms are governed by the laws of the United Arab
                    Emirates.
                  </p>
                </div>
              </>
            )}

            {policyType === 'return-policy' && (
              <>
                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">1. Overview</h2>
                  <p>
                    Because our cruises, yacht charters, and excursions are time-sensitive scheduled
                    experiences, refunds and cancellations are governed by the Return &amp; Refund
                    Policy of <strong className="text-slate-900">{legalName}</strong> as published on
                    this portal and at <WebsiteLink />.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">2. Standard Cancellation Windows</h2>
                  <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                    <li>
                      <strong className="text-slate-900">More than 24 hours before departure:</strong>{' '}
                      100% full refund or complimentary date reschedule for standard shared cruises.
                    </li>
                    <li>
                      <strong className="text-slate-900">Private yacht charters:</strong> Full refund
                      when cancelled at least 48 hours prior to scheduled departure.
                    </li>
                    <li>
                      <strong className="text-slate-900">Less than 24 hours / No-Show:</strong>{' '}
                      Bookings cancelled within 24 hours of departure (or missed departures) are
                      non-refundable unless specified differently on your product voucher.
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">3. Weather &amp; Maritime Advisories</h2>
                  <p>
                    If a departure is cancelled due to adverse weather, UAE Coast Guard restrictions,
                    or vessel maintenance, guests may choose either an immediate reschedule to another
                    available trip date or a 100% full refund.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">4. Third-Party OTA Bookings</h2>
                  <p>
                    Reservations booked via GetYourGuide, Viator, Klook, Trip.com, Expedia, or Bókun
                    partners are refunded directly through the originating booking platform according
                    to that booking’s cancellation terms.
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-lg font-bold text-slate-900">5. Refund Processing Timeline</h2>
                  <p>
                    Approved refunds are returned to the original payment method within 5 to 10
                    business days depending on your issuing bank. To request a cancellation or
                    reschedule, contact us at{' '}
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-[#0047b3] hover:text-[#00388f] underline underline-offset-2 font-medium"
                    >
                      {supportEmail}
                    </a>{' '}
                    or manage your booking via <WebsiteLink label="celestecruise.com" />.
                  </p>
                </div>
              </>
            )}
          </article>

          {/* Sidebar Card */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-[#f8fafc] border border-slate-200 rounded-[12px] p-5 space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">Official Website</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Visit our official Celeste Cruises website for live cruise schedules, fleet info,
                  and guest inquiries.
                </p>
              </div>
              <a
                href={OFFICIAL_WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[40px] px-4 py-2 rounded-[8px] bg-[#0047b3] hover:bg-[#00388f] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition"
              >
                <span>Visit celestecruise.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>

            <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-3 text-xs text-slate-600">
              <h3 className="text-sm font-bold text-slate-900">Legal &amp; Support Contact</h3>
              <p className="font-semibold text-slate-800">{legalName}</p>
              <div className="space-y-2">
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#0047b3] shrink-0 mt-0.5" />
                  <span>{headOffice}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#0047b3] shrink-0" />
                  <span>{supportPhone}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#0047b3] shrink-0" />
                  <a
                    href={`mailto:${supportEmail}`}
                    className="text-[#0047b3] hover:underline"
                  >
                    {supportEmail}
                  </a>
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 font-mono text-[10px] text-slate-500 space-y-1">
                <div>{tradeLicense}</div>
                <div>{trnDisplay}</div>
              </div>
              <button
                type="button"
                onClick={onNavigateToContact}
                className="w-full mt-2 px-3 py-2 rounded-[8px] border border-slate-200 bg-[#f8fafc] hover:border-[#0047b3] hover:text-[#0047b3] text-xs font-semibold text-slate-700 transition cursor-pointer"
              >
                Contact Concierge Desk
              </button>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
};
