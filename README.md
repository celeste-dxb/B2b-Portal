# Celeste Holidays LLC — B2B & Super Admin Travel Portal

Official operations platform, B2B partner portal, and direct booking storefront for [Celeste Cruises](https://celestecruise.com) (Celeste Holidays Destination Management LLC, Dubai Marina, UAE).

Built for managing Dubai catamaran cruises (**Brunch 12:30 PM – 02:00 PM**, **Sunset 05:00 PM – 06:30 PM**, **Dinner 08:30 PM – 10:30 PM**), private yacht charters, city tours, desert safaris, holiday homes, table allocations, B2B agency accounts, and multi-channel OTA connectivity from a unified dashboard.

> **Official Website:** [https://celestecruise.com](https://celestecruise.com)

---

## Key Features

- **Unified Reservations Manifest** — Consolidates direct, walk-in, B2B, and OTA bookings under unified trip tabs (`All Trips`, `Brunch`, `Sunset`, and `Dinner`) with guest counts, deck tiers, check-in status, and Firestore persistence.
- **Deck & Table Allocation** — Interactive floor-plan table management across decks with hover/touch guest name visibility for staff and Super Admins.
- **OTA Channel APIs & Encrypted Credential Vault** — Server-side AES-256-GCM encrypted credential vault supporting **Bókun**, **GetYourGuide**, **Viator**, **Klook**, **Trip.com**, **Expedia**, and custom portals. Includes background auto-sync, inbound webhooks (`/api/ota/webhook/:channelKey`), and failure-only credential prompting.
- **Bókun REST & OCTO API (`/octo/v1`) Integration** —
  - Signed HMAC-SHA1 read-only REST proxy (`/activity.json/search`, `/booking.json/booking-search`, `/booking.json/booking/{id}`) for pulling products and bookings into the catalog and manifest.
  - Bearer-authenticated **OCTO API** proxy (`/api/bokun/octo/*`) for live `/octo/v1/products`, `/octo/v1/availability`, `/octo/v1/bookings`, confirmations, and cancellations against `https://api.bokun.io` or `https://api.bokuntest.com`.
- **B2C Storefront & Legal Policies** — Multi-page storefront with dynamic product pages, holiday packages, FAQs, Contact, and dedicated **Privacy Policy** (`#/privacy-policy`), **Terms & Conditions** (`#/terms-and-conditions`), and **Return & Refund Policy** (`#/return-policy`) pages linked to [celestecruise.com](https://celestecruise.com).
- **B2B Partner Portal & KYC** — Agency registration, document verification viewer, credit/wholesale rate tiers, and custom embed widget generator.
- **Operations & Finance** — Inventory controls, accounts & finance ledger, revenue analytics, audit logs, WhatsApp CRM integration, and role-based access control.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express (`server.ts` mounting Vite middlewares in development)
- **Database & Auth:** Firebase Firestore & Firebase Authentication
- **Security:** AES-256-GCM encrypted server-side credential vault under `.data/` (gitignored), server-verified Super Admin sessions (`Authorization: Bearer`), allowlisted outbound Bókun hosts, and SSRF-checked HTTPS URL validation for custom OTA endpoints.

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in the server-side secrets you need (never commit `.env` or `.data/`):

```env
SUPER_ADMIN_PASSWORD=
BOKUN_ACCESS_KEY=
BOKUN_SECRET_KEY=
BOKUN_OCTO_TOKEN=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_BUSINESS_ACCOUNT_ID=
```

*(Bókun REST keys, Bókun OCTO Bearer tokens, and other OTA portal credentials can also be entered directly inside **OTA Channel APIs** or **Bókun API test** after unlocking the Super Admin server session.)*

### 3. Run Locally

```bash
npm run dev
```

The server listens on port `3000`.

### 4. Type-Check & Build

```bash
npm run lint
npm run build
```

---

## Repository & GitHub About Suggestion

If you publish documentation or a public companion repo for this project on GitHub:

- **Website (About section):** `https://celestecruise.com`
- **Suggested About Description:** *Operations platform, B2B travel partner portal, and Bókun REST/OCTO integration docs for Celeste Cruises in Dubai Marina.*

---

## Links & Support

- **Website:** [https://celestecruise.com](https://celestecruise.com)
- **Reservations & Support:** `reservations@celestecruise.com`
- **Location:** Dubai Harbour / Dubai Marina, United Arab Emirates

© 2026–2027 Celeste Holidays Destination Management LLC. All rights reserved.
