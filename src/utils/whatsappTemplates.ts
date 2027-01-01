import {
  DirectWhatsAppRecipient,
  Reservation,
  WhatsAppAudienceCohort,
  WhatsAppDispatchUiOptions,
  WhatsAppHeaderType,
  WhatsAppTemplate,
  WhatsAppTemplateButton,
  WhatsAppVariableKey
} from '../types';

export interface ResolvedWhatsAppContent {
  headerType: WhatsAppHeaderType;
  header: string;
  headerMediaUrl?: string;
  body: string;
  footer: string;
  buttons: WhatsAppTemplateButton[];
}

export const WHATSAPP_VARIABLE_META: {
  key: WhatsAppVariableKey;
  label: string;
  sample: string;
}[] = [
  { key: 'guest_name', label: 'Guest Name', sample: 'Oliver Queen' },
  { key: 'product_title', label: 'Experience / Tour', sample: 'Dubai Marina Luxury Sunset Catamaran Cruise' },
  { key: 'date', label: 'Booking Date', sample: '2026-11-23' },
  { key: 'time_slot', label: 'Time Slot', sample: '17:00 – 19:00' },
  { key: 'booking_id', label: 'Booking Ref ID', sample: '#FH-CEL-85001' },
  { key: 'pickup_location', label: 'Pickup / Boarding', sample: 'W Dubai The Palm (Lobby)' },
  { key: 'package_deck', label: 'Package & Deck', sample: 'Silver Package · Upper Deck' },
  { key: 'total_guests', label: 'Total Guests', sample: '2 Guests (2A)' },
  { key: 'due_amount', label: 'Due / Net AED', sample: 'Paid Online (AED 0 due)' }
];

export const COHORT_OPTIONS: {
  key: WhatsAppAudienceCohort;
  label: string;
  description: string;
}[] = [
  {
    key: 'all_active',
    label: 'All Active Bookings',
    description: 'Every confirmed, checked-in, or completed guest on the manifest'
  },
  {
    key: 'not_checked_in',
    label: 'Not Checked In (Boarding Reminder)',
    description: 'Guests awaiting check-in for departure'
  },
  {
    key: 'pickup_service',
    label: 'Hotel Pickup & Transfer Guests',
    description: 'Guests scheduled for chauffeur pickup/drop-off'
  },
  {
    key: 'checked_in',
    label: 'Checked In Guests (Onboard Upsell)',
    description: 'Already checked-in parties ideal for VIP deck & photo add-ons'
  },
  {
    key: 'standard_main_deck',
    label: 'Standard / Main Deck (VIP Upgrade)',
    description: 'Guests booked on Standard/Main Deck eligible for Gold/Upper Deck upgrades'
  },
  {
    key: 'no_show',
    label: 'No Show Recovery',
    description: 'Guests marked No Show for complimentary reschedule follow-ups'
  },
  {
    key: 'cancelled',
    label: 'Cancelled (Win-Back Promo)',
    description: 'Cancelled bookings eligible for future return discount codes'
  }
];

export function formatReservationVariable(
  reservation: Reservation,
  key: WhatsAppVariableKey
): string {
  switch (key) {
    case 'guest_name':
      return reservation.customer.name || 'Valued Guest';
    case 'product_title':
      return reservation.productTitle || 'Celeste Dubai Experience';
    case 'date':
      return reservation.date || '-';
    case 'time_slot':
      return reservation.timeSlot || '-';
    case 'booking_id':
      return `#${reservation.id}`;
    case 'pickup_location':
      return reservation.customer.hotelPickup &&
        !reservation.customer.hotelPickup.toLowerCase().includes('direct')
        ? reservation.customer.hotelPickup
        : 'Dubai Harbour Marina · Slip 14 Gate 1';
    case 'package_deck': {
      const deckLabel = reservation.deck ? ` (${reservation.deck})` : '';
      return `${reservation.packageName}${deckLabel}`;
    }
    case 'total_guests': {
      const parts = [`${reservation.pax.adult}A`];
      if (reservation.pax.kid > 0) parts.push(`${reservation.pax.kid}C`);
      if (reservation.pax.infant > 0) parts.push(`${reservation.pax.infant}I`);
      return `${reservation.totalGuests} Guest${reservation.totalGuests === 1 ? '' : 's'} (${parts.join(', ')})`;
    }
    case 'due_amount':
      return reservation.paymentStatus === 'Cash at Dock'
        ? `AED ${reservation.financials.netAmountAED.toFixed(2)} due onboard`
        : `Paid (${reservation.paymentStatus})`;
    default:
      return '-';
  }
}

export function extractPlaceholderIndices(text: string): number[] {
  const matches = text.match(/\{\{(\d+)\}\}/g) || [];
  const nums = matches
    .map((m) => parseInt(m.replace(/[{}]/g, ''), 10))
    .filter((n) => Number.isFinite(n) && n >= 1);
  return Array.from(new Set(nums)).sort((a, b) => a - b);
}

export function getTemplateBodyParameters(
  template: WhatsAppTemplate,
  reservation: Reservation
): string[] {
  const indices = extractPlaceholderIndices(template.bodyText);
  if (indices.length === 0) return [];
  const maxIndex = Math.max(...indices);
  const params: string[] = [];
  for (let i = 1; i <= maxIndex; i += 1) {
    const varKey = template.variableOrder[i - 1] || 'guest_name';
    params.push(formatReservationVariable(reservation, varKey));
  }
  return params;
}

function applyUiOptionsToResolved(
  template: WhatsAppTemplate,
  replacePlaceholders: (raw: string) => string,
  uiOptions?: WhatsAppDispatchUiOptions
): ResolvedWhatsAppContent {
  const baseHeaderType: WhatsAppHeaderType =
    template.headerType || (template.headerText?.trim() ? 'TEXT' : 'NONE');
  const includeHeader = uiOptions ? uiOptions.includeHeader : true;
  const effectiveHeaderType: WhatsAppHeaderType = !includeHeader
    ? 'NONE'
    : uiOptions?.headerTypeOverride ?? baseHeaderType;

  const rawHeaderText =
    uiOptions?.headerTextOverride !== undefined
      ? uiOptions.headerTextOverride
      : template.headerText || '';
  const resolvedHeader =
    includeHeader && effectiveHeaderType === 'TEXT' && rawHeaderText.trim()
      ? replacePlaceholders(rawHeaderText.trim())
      : '';

  const resolvedMediaUrl =
    includeHeader &&
    (effectiveHeaderType === 'IMAGE' ||
      effectiveHeaderType === 'DOCUMENT' ||
      effectiveHeaderType === 'VIDEO')
      ? (uiOptions?.headerMediaUrlOverride !== undefined
          ? uiOptions.headerMediaUrlOverride
          : template.headerMediaUrl || ''
        ).trim() || undefined
      : undefined;

  const includeFooter = uiOptions ? uiOptions.includeFooter : true;
  const rawFooter =
    uiOptions?.footerTextOverride !== undefined
      ? uiOptions.footerTextOverride
      : template.footerText || '';
  let resolvedFooter = includeFooter ? rawFooter.trim() : '';
  if (uiOptions?.appendOptOutNotice) {
    const optOut = 'Reply STOP to opt out';
    if (!resolvedFooter.toLowerCase().includes('stop')) {
      resolvedFooter = resolvedFooter ? `${resolvedFooter} · ${optOut}` : optOut;
    }
  }

  const includeButtons = uiOptions ? uiOptions.includeButtons : true;
  const rawButtons =
    uiOptions?.buttonsOverride !== undefined ? uiOptions.buttonsOverride : template.buttons || [];
  const resolvedButtons = includeButtons
    ? rawButtons.filter((b) => Boolean(b.text && b.text.trim()))
    : [];

  return {
    headerType: effectiveHeaderType,
    header: resolvedHeader,
    headerMediaUrl: resolvedMediaUrl,
    body: replacePlaceholders(template.bodyText),
    footer: resolvedFooter,
    buttons: resolvedButtons
  };
}

export function resolveTemplateText(
  template: WhatsAppTemplate,
  reservation?: Reservation,
  uiOptions?: WhatsAppDispatchUiOptions
): ResolvedWhatsAppContent {
  const replacePlaceholders = (raw: string): string =>
    raw.replace(/\{\{(\d+)\}\}/g, (_, numStr) => {
      const idx = parseInt(numStr, 10) - 1;
      const varKey = template.variableOrder[idx] || 'guest_name';
      if (reservation) {
        return formatReservationVariable(reservation, varKey);
      }
      return WHATSAPP_VARIABLE_META.find((m) => m.key === varKey)?.sample || `[Var ${numStr}]`;
    });

  return applyUiOptionsToResolved(template, replacePlaceholders, uiOptions);
}

export function formatResolvedWhatsAppText(resolved: ResolvedWhatsAppContent): string {
  const parts: string[] = [];
  if (resolved.headerType === 'TEXT' && resolved.header) {
    parts.push(`*${resolved.header}*`);
  } else if (
    resolved.headerType !== 'NONE' &&
    resolved.headerMediaUrl &&
    resolved.headerType !== 'IMAGE'
  ) {
    parts.push(`[${resolved.headerType}] ${resolved.headerMediaUrl}`);
  }
  if (resolved.body) {
    parts.push(resolved.body);
  }
  if (resolved.footer) {
    parts.push(`_${resolved.footer}_`);
  }
  if (resolved.buttons.length > 0) {
    const btnLines = resolved.buttons.map((b) => {
      if (b.type === 'URL' && b.url) return `• ${b.text}: ${b.url}`;
      if (b.type === 'PHONE_NUMBER' && b.phoneNumber) return `• ${b.text}: ${b.phoneNumber}`;
      return `• [${b.text}]`;
    });
    parts.push(btnLines.join('\n'));
  }
  return parts.join('\n\n');
}

export function filterManifestByCohort(
  reservations: Reservation[],
  cohort: WhatsAppAudienceCohort
): Reservation[] {
  switch (cohort) {
    case 'all_active':
      return reservations.filter((r) => r.manifestStatus !== 'Cancelled');
    case 'not_checked_in':
      return reservations.filter((r) => r.manifestStatus === 'Confirmed');
    case 'pickup_service':
      return reservations.filter((r) => {
        const pickup = (r.customer.hotelPickup || '').trim().toLowerCase();
        return (
          r.manifestStatus !== 'Cancelled' &&
          Boolean(pickup) &&
          !pickup.includes('direct') &&
          !pickup.includes('self')
        );
      });
    case 'checked_in':
      return reservations.filter(
        (r) => r.manifestStatus === 'Checked In' || r.manifestStatus === 'Completed'
      );
    case 'standard_main_deck':
      return reservations.filter((r) => {
        if (r.manifestStatus === 'Cancelled' || r.manifestStatus === 'No Show') return false;
        const pkg = (r.packageName || '').toLowerCase();
        const deck = (r.deck || '').toLowerCase();
        return pkg.includes('standard') || deck.includes('main');
      });
    case 'no_show':
      return reservations.filter((r) => r.manifestStatus === 'No Show');
    case 'cancelled':
      return reservations.filter((r) => r.manifestStatus === 'Cancelled');
    default:
      return reservations;
  }
}

export function slugifyWhatsAppTemplateName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

export function normalizeDirectWhatsAppNumber(raw: string): {
  normalized: string | null;
  isValid: boolean;
  reason?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { normalized: null, isValid: false, reason: 'Empty number' };
  }

  let digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Normalize local UAE 05xxxxxxxx -> 9715xxxxxxxx
  if (digits.startsWith('05') && digits.length === 10) {
    digits = '971' + digits.slice(1);
  }
  digits = digits.replace(/\D/g, '');

  if (digits.length < 8) {
    return { normalized: null, isValid: false, reason: 'Too short (min 8 digits with country code)' };
  }
  if (digits.length > 15) {
    return { normalized: null, isValid: false, reason: 'Too long (max 15 digits in E.164 format)' };
  }
  return { normalized: `+${digits}`, isValid: true };
}

function countDigits(value: string): number {
  return value.replace(/\D/g, '').length;
}

export function parseBulkWhatsAppNumbers(input: string): DirectWhatsAppRecipient[] {
  const lines = input.split(/[\r\n;]+/);
  const parsed: DirectWhatsAppRecipient[] = [];
  const seenNormalized = new Set<string>();

  const pushEntry = (rawPhone: string, guestName?: string) => {
    const cleanRaw = rawPhone.trim();
    if (!cleanRaw) return;
    const norm = normalizeDirectWhatsAppNumber(cleanRaw);
    const cleanName = guestName?.trim() ? guestName.trim() : undefined;

    if (norm.isValid && norm.normalized) {
      if (seenNormalized.has(norm.normalized)) return;
      seenNormalized.add(norm.normalized);
      parsed.push({
        id: `dir-${norm.normalized}`,
        phone: norm.normalized,
        rawInput: cleanRaw,
        guestName: cleanName,
        isValid: true
      });
    } else {
      const invalidKey = `invalid:${cleanRaw}`;
      if (seenNormalized.has(invalidKey)) return;
      seenNormalized.add(invalidKey);
      parsed.push({
        id: `dir-invalid-${parsed.length}-${cleanRaw.slice(0, 12)}`,
        phone: cleanRaw,
        rawInput: cleanRaw,
        guestName: cleanName,
        isValid: false,
        validationError: norm.reason || 'Invalid phone number'
      });
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Support pipe or tab separated "Phone | Name" or "Name | Phone"
    if (line.includes('|') || line.includes('\t')) {
      const cols = line.split(/[|\t]+/).map((c) => c.trim()).filter(Boolean);
      if (cols.length >= 2) {
        const phoneCol = countDigits(cols[0]) >= countDigits(cols[1]) ? cols[0] : cols[1];
        const nameCol = phoneCol === cols[0] ? cols[1] : cols[0];
        pushEntry(phoneCol, nameCol);
        continue;
      }
    }

    // Support comma-separated multiple numbers OR "Phone, Name"
    if (line.includes(',')) {
      const parts = line.split(',').map((p) => p.trim()).filter(Boolean);
      if (parts.length === 2) {
        const d0 = countDigits(parts[0]);
        const d1 = countDigits(parts[1]);
        const p0HasLetters = /[a-zA-Z]/.test(parts[0]);
        const p1HasLetters = /[a-zA-Z]/.test(parts[1]);
        if (d0 >= 7 && d1 < 5 && p1HasLetters) {
          pushEntry(parts[0], parts[1]);
          continue;
        }
        if (d1 >= 7 && d0 < 5 && p0HasLetters) {
          pushEntry(parts[1], parts[0]);
          continue;
        }
      }
      parts.forEach((part) => pushEntry(part));
      continue;
    }

    // Support "Name <+971501234567>" or "+971501234567 (Ahmed)"
    const angleMatch = line.match(/^(.+?)\s*<([^>]+)>$/);
    if (angleMatch) {
      pushEntry(angleMatch[2], angleMatch[1]);
      continue;
    }
    const parenMatch = line.match(/^([+\d\s().-]+)\s+\(([^)]+)\)$/);
    if (parenMatch && countDigits(parenMatch[1]) >= 7) {
      pushEntry(parenMatch[1], parenMatch[2]);
      continue;
    }

    pushEntry(line);
  }

  return parsed;
}

export function getCustomVariableValue(
  key: WhatsAppVariableKey,
  overrides?: Partial<Record<WhatsAppVariableKey, string>>
): string {
  const custom = overrides?.[key]?.trim();
  if (custom) return custom;
  switch (key) {
    case 'guest_name':
      return 'Valued Guest';
    case 'product_title':
      return 'Celeste Holidays Dubai Experience';
    case 'date':
      return new Date().toISOString().split('T')[0];
    case 'time_slot':
      return '17:00 – 19:00';
    case 'booking_id':
      return '#CEL-DIRECT';
    case 'pickup_location':
      return 'Dubai Harbour Marina · Slip 14 Gate 1';
    case 'package_deck':
      return 'VIP Package';
    case 'total_guests':
      return '2 Guests';
    case 'due_amount':
      return 'Available on request';
    default:
      return '-';
  }
}

export function getTemplateBodyParametersWithVars(
  template: WhatsAppTemplate,
  overrides?: Partial<Record<WhatsAppVariableKey, string>>
): string[] {
  const indices = extractPlaceholderIndices(template.bodyText);
  if (indices.length === 0) return [];
  const maxIndex = Math.max(...indices);
  const params: string[] = [];
  for (let i = 1; i <= maxIndex; i += 1) {
    const varKey = template.variableOrder[i - 1] || 'guest_name';
    params.push(getCustomVariableValue(varKey, overrides));
  }
  return params;
}

export function resolveTemplateWithCustomVars(
  template: WhatsAppTemplate,
  overrides?: Partial<Record<WhatsAppVariableKey, string>>,
  uiOptions?: WhatsAppDispatchUiOptions
): ResolvedWhatsAppContent {
  const replacePlaceholders = (raw: string): string =>
    raw.replace(/\{\{(\d+)\}\}/g, (_, numStr) => {
      const idx = parseInt(numStr, 10) - 1;
      const varKey = template.variableOrder[idx] || 'guest_name';
      return getCustomVariableValue(varKey, overrides);
    });

  return applyUiOptionsToResolved(template, replacePlaceholders, uiOptions);
}


