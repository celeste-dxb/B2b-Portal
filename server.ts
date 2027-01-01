import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import crypto from 'crypto';
import QRCode from 'qrcode';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket
} from '@whiskeysockets/baileys';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const isProduction = process.env.NODE_ENV === 'production';

// In development within AI Studio, Nginx proxies port 8080 -> 3000, so the server must bind to port 3000.
// In Cloud Run production deployment, Cloud Run routes directly to process.env.PORT (typically 8080).
function resolvePort(): number {
  const portArgIndex = process.argv.indexOf('--port');
  if (portArgIndex !== -1 && process.argv[portArgIndex + 1]) {
    return parseInt(process.argv[portArgIndex + 1], 10);
  }
  if (!isProduction) {
    return parseInt(process.env.DEFAULT_APP_PORT || '3000', 10);
  }
  return parseInt(process.env.PORT || '3000', 10);
}

const PORT = resolvePort();

app.use(express.json({ limit: '10mb' }));

// Initialize GoogleGenAI SDK on server-side
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

// AI Product Generation Endpoint
app.post('/api/ai/generate-product', async (req: Request, res: Response) => {
  try {
    const { category, prompt, customNotes } = req.body;

    if (!aiClient) {
      // Fallback with realistic, high-grade Dubai luxury DMC product structure
      return res.json({
        success: true,
        data: generateMockProductData(category, prompt, customNotes),
        isFallback: true
      });
    }

    const systemPrompt = `You are an elite luxury travel destination management specialist and product architect for "Celeste Holidays LLC", Dubai, UAE.
Generate a structured JSON product configuration for a luxury Dubai experience.
Categories include: Sunset Cruise, Dinner Cruise with packages, Yacht Tours, City Tours (Dubai), or Holiday Homes.
Ensure pricing is realistic for Dubai in AED (United Arab Emirates Dirham).
For Dinner Cruise or Yacht Tours, ALWAYS include 3 packages: Standard, Silver, and Gold with distinct Adult, Kid (3-11), and Infant (0-2) pricing and inclusions.
For City Tours, provide Half-Day and Full-Day with Sharing and Private Transfer vehicle options.

Respond STRICTLY with valid JSON without any markdown formatting or backticks:
{
  "title": "string",
  "shortDescription": "string",
  "fullOverview": "string",
  "location": "string (e.g. Dubai Marina Yacht Club, Pier 7, Palm Jumeirah)",
  "duration": "string",
  "highlights": ["string", "string", "string", "string"],
  "packages": [
    {
      "name": "Standard | Silver | Gold",
      "adultPrice": number,
      "kidPrice": number,
      "infantPrice": number,
      "inclusions": ["string", "string"],
      "exclusions": ["string"]
    }
  ],
  "itinerary": [
    { "time": "string", "title": "string", "description": "string" }
  ],
  "whatToBring": ["string", "string"],
  "cancellationPolicy": "string"
}`;

    const userPrompt = `Category: ${category}. Product Idea / Keywords: ${prompt}. Additional notes: ${customNotes || 'None'}.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json'
      }
    });

    const text = response.text || '{}';
    const parsed = JSON.parse(text);
    return res.json({ success: true, data: parsed, isFallback: false });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    // Graceful fallback so product creation never breaks
    const fallback = generateMockProductData(req.body.category, req.body.prompt, req.body.customNotes);
    return res.json({ success: true, data: fallback, isFallback: true, error: error.message });
  }
});

// AI Multi-Turn Chatbot Endpoint
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    const systemInstruction = `You are the Celeste AI Luxury Maritime Concierge for "Celeste Holidays LLC", based at Dubai Harbour Marina (Slip 14, Gate 1), UAE.
Your role is to assist guests, international tourists, corporate clients, and B2B travel agents with:
1. Experiences & Cruises:
   - Lotus Catamaran Luxury Dinner Cruise (Daily 20:00–22:30; 5-star Copthorne Hotel buffet, AC panoramic salon & open sky deck, live Tanoura & saxophonist).
   - Sunset Twilight Catamaran Cruise (Daily 17:00–19:00; golden hour views of Ain Dubai, JBR & Burj Al Arab).
   - Private Yacht Charters (52ft, 64ft Sunseeker, 85ft Mega-catamaran; hourly & full-day with captain, crew, BBQ grill, sound system).
   - Luxury Waterfront Holiday Suites (Palm Jumeirah villas & Dubai Marina waterfront apartments).
2. Packages & Transparent Pricing:
   - Standard: 195 AED / adult, 125 AED / kid.
   - Silver: 285 AED / adult, 180 AED / kid (priority seating & premium menu).
   - Gold VIP: 395 AED / adult, 240 AED / kid (top-deck lounge, lobster & wagyu, souvenir photo).
   - Infants (0-2 years): Free of charge with certified life jackets provided.
3. Logistics & Boarding:
   - Location: Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE.
   - Free parking at Marina Gate 1 parking structure. Easy RTA Taxi / Uber drop-off.
   - Arrival recommended 20-30 minutes before departure. Digital QR boarding passes accepted on smartphones.
4. Food & Dietary:
   - 100% Halal certified executive kitchen in partnership with 5-star Copthorne Hotel.
   - Extensive vegetarian, vegan, and Jain options available. Unlimited soft drinks & juices included.
5. Policies:
   - 100% Free cancellation or date change up to 24 hours prior to departure.
   - DMCA & DET licensed fleet with SOLAS safety compliance.

Keep your tone warm, sophisticated, welcoming, and concise. Use clear formatting and bullet points where helpful.`;

    if (!aiClient) {
      const fallbackReply = generateFallbackChatResponse(message);
      return res.json({
        reply: fallbackReply,
        isFallback: true,
        model: 'gemini-3.8-flash'
      });
    }

    // Format multi-turn conversation history for @google/genai
    const formattedContents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(history) && history.length > 0) {
      for (const turn of history) {
        if (turn.text && (turn.role === 'user' || turn.role === 'model')) {
          formattedContents.push({
            role: turn.role,
            parts: [{ text: turn.text }]
          });
        }
      }
    }

    // Append the current user message
    formattedContents.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: formattedContents,
      config: {
        systemInstruction
      }
    });

    const reply = response.text || 'I am delighted to assist you with your Celeste Holidays reservation. How may I further help your voyage?';

    return res.json({
      reply,
      isFallback: false,
      model: 'gemini-3.8-flash'
    });
  } catch (error: any) {
    console.error('Gemini Chat Error:', error);
    const fallbackReply = generateFallbackChatResponse(req.body?.message || '');
    return res.json({
      reply: fallbackReply,
      isFallback: true,
      error: error.message,
      model: 'gemini-3.8-flash'
    });
  }
});

function generateFallbackChatResponse(query: string): string {
  const q = (query || '').toLowerCase();

  if (q.includes('dinner') || q.includes('food') || q.includes('buffet') || q.includes('menu')) {
    return `Welcome to Celeste Holidays! Our **5-Star Luxury Catamaran Dinner Cruise** departs daily at 20:00 from Dubai Harbour Slip 14.

**Culinary & Experience Highlights:**
• 5-Star International Buffet curated in partnership with Copthorne Hotel executive chefs.
• 100% Halal certified meats, live grill stations, fresh salads, pasta, and Arabian desserts.
• Dedicated Vegetarian & Jain meal options.
• Climate-controlled glass salon (AC Main Deck) and open-air 360° Sky Deck.
• Live cultural Tanoura dance show and resident violinist.

**Packages:**
• **Standard:** 195 AED (Adult) / 125 AED (Kid)
• **Silver:** 285 AED (Adult) / 180 AED (Kid) — Panoramic window seating & mocktails
• **Gold VIP:** 395 AED (Adult) / 240 AED (Kid) — Top-deck VIP lounge & lobster cuts
• **Infants (0-2):** Free

Would you like help selecting a date or reserving your seats?`;
  }

  if (q.includes('sunset') || q.includes('afternoon') || q.includes('time')) {
    return `Our **Sunset Catamaran Cruise** sails daily from **17:00 to 19:00**, catching Dubai's golden hour over Ain Dubai, JBR, and Bluewaters Island.

**Key Details:**
• Starting from **160 AED** per adult.
• Includes chilled welcome mocktails, mineral water, and light gourmet canapés.
• Boarding at Slip 14, Gate 1, Dubai Harbour Marina at 16:35.
• Full 24-hour free cancellation policy.

Would you like to book a sunset cruise for today or an upcoming date?`;
  }

  if (q.includes('yacht') || q.includes('charter') || q.includes('private')) {
    return `Celeste Holidays operates an exclusive fleet of private motor yachts and catamarans:
• **52ft Luxury Sport Cruiser** — up to 15 guests (from 850 AED/hr)
• **64ft Sunseeker Manhattan** — up to 20 guests with flybridge BBQ (from 1,150 AED/hr)
• **85ft Mega Twin-Hull Catamaran** — up to 150 guests for weddings & corporate galas

All charters include licensed Master Captain, crew, fuel, ice, sound system, and safety equipment. What date and guest count do you have in mind?`;
  }

  if (q.includes('parking') || q.includes('where') || q.includes('location') || q.includes('slip') || q.includes('harbour')) {
    return `**Boarding & Marina Location:**
• **Berth:** Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE.
• **Directions:** Located next to Dubai Harbour Cruise Terminal, directly accessible via King Salman Bin Abdulaziz Al Saud St.
• **Parking:** Complimentary self-parking & valet available at Gate 1 parking structure.
• **Public Transport & Taxis:** Careem, Uber, and RTA Taxis drop off directly at the Gate 1 boardwalk gangway.

Please arrive 20 to 30 minutes before your departure time with your digital QR boarding pass on your mobile phone!`;
  }

  if (q.includes('cancel') || q.includes('refund')) {
    return `We offer a **100% Free Cancellation Guarantee**:
• You may cancel or reschedule your reservation free of charge up to **24 hours** before scheduled departure.
• If marine authorities issue weather restrictions, you receive an immediate full refund or complimentary reschedule.
• You can manage your bookings anytime via the **My Bookings** button or directly with me!`;
  }

  return `Hello! I am your **Celeste AI Luxury Concierge**. I can assist you with:
• **Catamaran Dinner & Sunset Cruises** (timings, packages, 5-star Copthorne menus)
• **Private Yacht Charters** (hourly pricing, capacities, bespoke routes)
• **Holiday Home Suites** (Palm Jumeirah & Marina waterfront rentals)
• **Boarding Details** (Slip 14 Gate 1 Dubai Harbour, parking, directions)
• **B2B Travel Agent Rates & Contracting**

How may I assist you with your Dubai experience today?`;
}

function generateMockProductData(category: string, promptText: string = '', notes: string = '') {
  if (category === 'Dinner Cruise') {
    return {
      title: 'Dubai Marina Luxury 5-Star Lotus Dinner Cruise',
      shortDescription: 'Sail through the glittering waters of Dubai Marina and JBR aboard a multi-deck glass megayacht featuring live gourmet international buffet, Tanoura dance, and Ain Dubai panoramas.',
      fullOverview: 'Experience the pinnacle of Arabian hospitality aboard Dubai’s most prestigious mega dinner cruise. Savor freshly prepared international cuisines from live barbecue and sushi stations while gliding beneath illuminated architectural marvels.',
      location: 'Dubai Marina, Pier 7 Promenade Berth',
      duration: '2.5 Hours',
      highlights: [
        'Multi-deck superyacht with open-air lounge and climate-controlled luxury dining salon',
        'International 5-star buffet curated by executive chefs with sushi, roasts, and Arabic sweets',
        'Live cultural Tanoura dance show, saxophonist, and violin performances',
        'Spectacular skyline vistas of Dubai Marina, Blue Waters Island, and Ain Dubai'
      ],
      packages: [
        {
          name: 'Standard Package',
          adultPrice: 195,
          kidPrice: 125,
          infantPrice: 0,
          inclusions: ['Lower deck reserved dining table', 'Full 5-star international buffet', 'Unlimited soft drinks, juices, and mineral water'],
          exclusions: ['Upper VIP open-air deck access', 'Alcoholic cocktails']
        },
        {
          name: 'Silver Package',
          adultPrice: 285,
          kidPrice: 180,
          infantPrice: 0,
          inclusions: ['Middle deck premium panoramic window seating', 'Gourmet buffet + live seafood grill station', 'Welcome non-alcoholic sparkling cider', 'Unlimited specialty mocktails and fresh juices'],
          exclusions: ['Private butler service']
        },
        {
          name: 'Gold VIP Package',
          adultPrice: 395,
          kidPrice: 240,
          infantPrice: 0,
          inclusions: ['Top-deck VIP sky lounge with open-air 360° views', 'Priority red carpet boarding', 'Live cooking station + Royal lobster and wagyu cuts', 'Complimentary professional souvenir photograph', 'Reserved lounge sofa'],
          exclusions: []
        }
      ],
      itinerary: [
        { time: '19:30', title: 'Red Carpet Boarding & Welcome Refreshments', description: 'Arrive at Dubai Marina Pier 7 berth, meet the concierge, enjoy Arabic coffee and dates.' },
        { time: '20:15', title: 'Cast Off & Marina Skyline Cruise', description: 'Cruise past illuminated towers of Dubai Marina into the tranquil lagoon of Ain Dubai.' },
        { time: '20:45', title: 'Buffet Opening & Live Entertainment', description: 'Chefs open the international buffet while live acoustic violin and Tanoura dancers perform.' },
        { time: '22:30', title: 'Scenic Return Docking', description: 'Glide back to Pier 7 with night reflections on the water.' }
      ],
      whatToBring: ['Smart casual evening attire', 'Valid passport or Emirates ID for boarding manifest', 'Camera for night skyline photography'],
      cancellationPolicy: 'Free cancellation up to 24 hours prior to cruise departure. 100% refund in adverse marine weather.'
    };
  }

  if (category === 'Yacht Tours') {
    return {
      title: '64ft Sunseeker Luxury Private Yacht Charter',
      shortDescription: 'Private VIP yacht cruise past Burj Al Arab, Atlantis The Palm, and Dubai Marina with captain, crew, BBQ grill, and sound system.',
      fullOverview: 'Charter the prestigious 64ft Sunseeker Manhattan. Featuring three lavish en-suite staterooms, expansive teak sunbathing flybridge, and Bluetooth surround sound system for unforgettable private gatherings.',
      location: 'Dubai Marina Yacht Club, Gate 3',
      duration: '3.0 Hours',
      highlights: [
        'Licensed USCG & Dubai Maritime Authority Master Captain with 2 professional deckhands',
        'Cruise route: Dubai Marina Canal, JBR, Blue Waters, Burj Al Arab, and Atlantis Palm lagoon',
        'Electric flybridge BBQ grill ready for your steaks, seafood, and marinades',
        'Complimentary ice, drinking water, soft drinks, towels, and safety equipment'
      ],
      packages: [
        {
          name: 'Standard Charter',
          adultPrice: 850,
          kidPrice: 850,
          infantPrice: 0,
          inclusions: ['Full yacht charter for up to 15 guests (hourly basis)', 'Mineral water, ice & soft drinks', 'Fuel & professional crew'],
          exclusions: ['Catering & chef service', 'Water sports gear']
        },
        {
          name: 'Silver Package (Cruise & BBQ)',
          adultPrice: 1150,
          kidPrice: 1150,
          infantPrice: 0,
          inclusions: ['Yacht charter for up to 20 guests', 'Crew-prepared live onboard BBQ service', 'Fresh fruit platters and chilled mocktails'],
          exclusions: ['Seabob jet']
        },
        {
          name: 'Gold VIP Yacht Experience',
          adultPrice: 1650,
          kidPrice: 1650,
          infantPrice: 0,
          inclusions: ['Exclusive full day charter for up to 22 guests', 'Gourmet live chef on board with lobster & mixed grill', 'Seabob underwater scooter & inflatable slide', 'GoPro 4K drone videography of your cruise'],
          exclusions: []
        }
      ],
      itinerary: [
        { time: 'Departure', title: 'Cast off from Marina Yacht Club', description: 'Briefing by captain, sail through the Marina canyon.' },
        { time: 'Hour 1', title: 'Ain Dubai & JBR Beach Anchorage', description: 'Anchor near JBR for photos and swimming in warm Arabian Gulf waters.' },
        { time: 'Hour 2', title: 'Atlantis The Palm & Burj Al Arab Run', description: 'Full throttle cruise to the iconic 7-star Burj Al Arab sail.' },
        { time: 'Hour 3', title: 'Sunset Return Cruise', description: 'Relax on flybridge sunbeds with chilled beverages.' }
      ],
      whatToBring: ['Swimwear & sun protection', 'Original passport or Emirates ID', 'Music playlist for Bluetooth sound system'],
      cancellationPolicy: 'Full refund up to 48 hours before charter departure.'
    };
  }

  // Default City Tour
  return {
    title: 'Dubai Highlights & Modern Marvels Discovery Tour',
    shortDescription: 'Comprehensive guided city tour covering Old Dubai, the Gold Souk, Dubai Frame, Palm Jumeirah, and Burj Khalifa photo stop with sharing or private VIP transfer.',
    fullOverview: 'Discover the transformation of Dubai from a historic pearl-diving trading post to a futuristic global metropolis. Led by certified licensed DTCM tour guides with comfortable air-conditioned vehicles.',
    location: 'Pickup from any Dubai, Sharjah, or Ajman hotel',
    duration: '5.0 Hours (Half-Day) or 8.0 Hours (Full-Day)',
    highlights: [
      'Authentic abra wooden water taxi ride across Dubai Creek to Spice & Gold Souks',
      'Exterior photo stop at the Royal Palace of Zabeel and Dubai Frame',
      'Scenic monorail or drive along Palm Jumeirah to Atlantis The Palm',
      'Knowledgeable English, German, Russian, or Arabic licensed guide'
    ],
    packages: [
      {
        name: 'Standard Sharing Transfer',
        adultPrice: 140,
        kidPrice: 95,
        infantPrice: 0,
        inclusions: ['Shared AC luxury coach pickup and drop-off', 'English-speaking DTCM guide', 'Abra boat tickets across Dubai Creek', 'Mineral water on coach'],
        exclusions: ['Burj Khalifa At The Top entry ticket', 'Lunch']
      },
      {
        name: 'Silver Private SUV Transfer',
        adultPrice: 260,
        kidPrice: 175,
        infantPrice: 0,
        inclusions: ['Private Lexus / GMC Yukon SUV exclusively for your party', 'Dedicated private tour guide', 'Flexible itinerary and photo stops', 'Arabic sweets tasting'],
        exclusions: ['Monument entrance fees']
      },
      {
        name: 'Gold VIP Discovery & Burj Khalifa',
        adultPrice: 480,
        kidPrice: 360,
        infantPrice: 0,
        inclusions: ['Private Mercedes V-Class or S-Class transport', 'Skip-the-line Burj Khalifa Levels 124 & 125 At The Top entry', 'Gourmet 3-course lunch at Armani Hotel Dubai', 'All entry fees and abra tickets'],
        exclusions: []
      }
    ],
    itinerary: [
      { time: '09:00', title: 'Hotel Pickup', description: 'Air-conditioned vehicle arrives at your hotel lobby.' },
      { time: '09:45', title: 'Bastakiya Heritage Quarter & Abra Ride', description: 'Walk through wind-tower historic lanes and cross Dubai Creek on traditional boat.' },
      { time: '11:00', title: 'Gold & Spice Souks Exploration', description: 'Browse thousands of glittering gold displays and fragrant saffron stalls.' },
      { time: '12:30', title: 'Palm Jumeirah & Burj Al Arab', description: 'Drive onto the crescent of the Palm with photo stop facing the Burj Al Arab.' }
    ],
    whatToBring: ['Comfortable walking shoes', 'Modest clothing for traditional quarters', 'Sun hat and sunglasses'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to tour departure.'
  };
}

// Legacy /api/ota/sync delegates to real credential-checked pull handler (defined below after requireSuperAdmin)

// -------------------------------------------------------------
// WHATSAPP BUSINESS CLOUD API (META GRAPH API) PROXY ROUTES
// -------------------------------------------------------------
function sanitizeGraphSegment(value: string | undefined, fallback = ''): string {
  const cleaned = (value || '').trim();
  if (!cleaned) return fallback;
  return /^[a-zA-Z0-9._-]+$/.test(cleaned) ? cleaned : fallback;
}

function getWhatsAppServerConfig() {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = sanitizeGraphSegment(process.env.WHATSAPP_PHONE_NUMBER_ID);
  const wabaId = sanitizeGraphSegment(process.env.WHATSAPP_BUSINESS_ACCOUNT_ID);
  const graphVersion = sanitizeGraphSegment(process.env.WHATSAPP_GRAPH_API_VERSION, 'v21.0');
  const isLiveConfigured = Boolean(accessToken && phoneNumberId);

  return {
    accessToken,
    phoneNumberId,
    wabaId,
    graphVersion,
    isLiveConfigured
  };
}

function normalizeWhatsAppPhone(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  let digits = raw.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('00')) digits = digits.slice(2);
  // Normalize local UAE 05xxxxxxxx -> 9715xxxxxxxx
  if (digits.startsWith('05') && digits.length === 10) {
    digits = '971' + digits.slice(1);
  }
  digits = digits.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

function maskId(id: string): string | undefined {
  if (!id) return undefined;
  if (id.length <= 6) return '***' + id.slice(-2);
  return `${id.slice(0, 3)}••••${id.slice(-4)}`;
}

// -------------------------------------------------------------
// MULTI-ACCOUNT WHATSAPP & WHATSAPP BUSINESS QR SESSIONS (BAILEYS MULTI-DEVICE)
// -------------------------------------------------------------
type WhatsAppQrState = 'disconnected' | 'connecting' | 'qr_ready' | 'connected' | 'error';

interface LinkedWhatsAppAccount {
  phone: string;
  displayName: string;
  jid: string;
  connectedAt: string;
}

interface BaileysSessionState {
  accountId: string;
  socket: WASocket | null;
  qrStatus: WhatsAppQrState;
  qrDataUrl: string | null;
  qrGeneratedAt: string | null;
  lastQrError: string | null;
  linkedAccount: LinkedWhatsAppAccount | null;
  reconnectAttempts: number;
}

const DEFAULT_WA_ACCOUNT_ID = 'wa-acc-concierge';
const WA_SESSIONS_ROOT = path.resolve(__dirname, '.wa-auth-sessions');
const LEGACY_WA_AUTH_DIR = path.resolve(__dirname, '.wa-auth-session');

function validateAccountId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^[a-zA-Z0-9_-]{2,48}$/.test(trimmed)) return null;
  return trimmed;
}

function getAccountAuthDir(accountId: string): string {
  const validId = validateAccountId(accountId);
  if (!validId) {
    throw new Error('Invalid WhatsApp account identifier.');
  }
  const resolved = path.resolve(WA_SESSIONS_ROOT, validId);
  if (!resolved.startsWith(WA_SESSIONS_ROOT + path.sep)) {
    throw new Error('WhatsApp session path escapes root boundary.');
  }
  return resolved;
}

interface SilentWaLogger {
  level: string;
  child: (obj: Record<string, unknown>) => SilentWaLogger;
  trace: (obj: unknown, msg?: string) => void;
  debug: (obj: unknown, msg?: string) => void;
  info: (obj: unknown, msg?: string) => void;
  warn: (obj: unknown, msg?: string) => void;
  error: (obj: unknown, msg?: string) => void;
}

const silentWaLogger: SilentWaLogger = {
  level: 'silent',
  child: () => silentWaLogger,
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {}
};

const waSessions = new Map<string, BaileysSessionState>();

function getOrCreateSessionState(accountId: string): BaileysSessionState {
  const validId = validateAccountId(accountId) || DEFAULT_WA_ACCOUNT_ID;
  let state = waSessions.get(validId);
  if (!state) {
    state = {
      accountId: validId,
      socket: null,
      qrStatus: 'disconnected',
      qrDataUrl: null,
      qrGeneratedAt: null,
      lastQrError: null,
      linkedAccount: null,
      reconnectAttempts: 0
    };
    waSessions.set(validId, state);
  }
  return state;
}

interface InboundWhatsAppRecord {
  id: string;
  accountId: string;
  fromPhone: string;
  senderName: string;
  text: string;
  timestamp: string;
  receivedAtMs: number;
}

const recentInboundWhatsAppMessages: InboundWhatsAppRecord[] = [];

function clearWhatsAppAuthDir(accountId: string) {
  try {
    const authDir = getAccountAuthDir(accountId);
    if (fs.existsSync(authDir)) {
      fs.rmSync(authDir, { recursive: true, force: true });
    }
  } catch (err) {
    console.error(`Failed to clear WhatsApp auth directory for ${accountId}:`, err);
  }
}

async function resolveWaVersionSafe(): Promise<[number, number, number]> {
  try {
    const result = await Promise.race([
      fetchLatestBaileysVersion(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Version lookup timeout')), 5000)
      )
    ]);
    return result.version;
  } catch {
    return [2, 3000, 1025195395];
  }
}

async function startWhatsAppQrSession(accountId: string, isReconnect = false): Promise<void> {
  const validId = validateAccountId(accountId);
  if (!validId) return;

  const session = getOrCreateSessionState(validId);
  if (session.socket) {
    try {
      session.socket.end(undefined);
    } catch {
      // Ignore cleanup errors on stale socket
    }
    session.socket = null;
  }

  if (!isReconnect) {
    session.reconnectAttempts = 0;
  }

  session.qrStatus = 'connecting';
  session.qrDataUrl = null;
  session.lastQrError = null;

  try {
    fs.mkdirSync(WA_SESSIONS_ROOT, { recursive: true });
    const authDir = getAccountAuthDir(validId);
    fs.mkdirSync(authDir, { recursive: true });

    const { state, saveCreds } = await useMultiFileAuthState(authDir);
    const version = await resolveWaVersionSafe();

    const sock = makeWASocket({
      version,
      logger: silentWaLogger,
      auth: state,
      browser: [`Celeste CRM (${validId})`, 'Chrome', '1.0.0'],
      markOnlineOnConnect: false,
      syncFullHistory: false,
      connectTimeoutMs: 25000,
      qrTimeout: 45000
    });

    session.socket = sock;
    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
      if (sock !== session.socket) return;
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          session.qrDataUrl = await QRCode.toDataURL(qr, {
            width: 320,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' }
          });
          session.qrGeneratedAt = new Date().toISOString();
          session.qrStatus = 'qr_ready';
          session.lastQrError = null;
        } catch (err: any) {
          session.lastQrError = err?.message || 'Failed to render QR code image.';
        }
      }

      if (connection === 'open') {
        session.reconnectAttempts = 0;
        session.qrDataUrl = null;
        session.qrGeneratedAt = null;
        session.lastQrError = null;
        session.qrStatus = 'connected';
        const rawJid = sock.user?.id || '';
        const phoneDigits = rawJid.split(':')[0].split('@')[0].replace(/\D/g, '');
        session.linkedAccount = {
          phone: phoneDigits ? `+${phoneDigits}` : 'WhatsApp Account',
          displayName: sock.user?.name || `Linked Device (${validId})`,
          jid: rawJid,
          connectedAt: new Date().toISOString()
        };
      }

      if (connection === 'close') {
        const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
        const errMessage = (lastDisconnect?.error as Error)?.message || '';

        if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
          session.socket = null;
          session.linkedAccount = null;
          session.qrDataUrl = null;
          session.qrGeneratedAt = null;
          session.qrStatus = 'disconnected';
          clearWhatsAppAuthDir(validId);
          session.lastQrError = 'Device logged out from WhatsApp. Scan a new QR code to reconnect.';
          return;
        }

        const hasSavedCreds = fs.existsSync(path.join(authDir, 'creds.json'));
        if (
          (statusCode === DisconnectReason.restartRequired || statusCode === 515 || hasSavedCreds) &&
          session.reconnectAttempts < 3
        ) {
          session.reconnectAttempts += 1;
          setTimeout(() => {
            if (sock === session.socket || session.socket === null) {
              void startWhatsAppQrSession(validId, true);
            }
          }, 1200);
          return;
        }

        session.socket = null;
        session.linkedAccount = null;
        session.qrDataUrl = null;
        session.qrStatus = 'error';
        session.lastQrError =
          errMessage ||
          'Could not connect to WhatsApp Web servers. Click Refresh QR Code to try again.';
      }
    });

    sock.ev.on('messages.upsert', ({ messages }) => {
      if (sock !== session.socket || !Array.isArray(messages)) return;
      for (const msg of messages) {
        if (!msg?.message || msg.key?.fromMe) continue;
        const remoteJid = msg.key?.remoteJid || '';
        if (!remoteJid || remoteJid.endsWith('@g.us') || remoteJid === 'status@broadcast') continue;

        const body =
          msg.message.conversation ||
          msg.message.extendedTextMessage?.text ||
          msg.message.imageMessage?.caption ||
          msg.message.videoMessage?.caption ||
          '';
        if (!body.trim()) continue;

        const rawDigits = remoteJid.split(':')[0].split('@')[0].replace(/\D/g, '');
        if (!rawDigits) continue;
        const now = new Date();
        const record: InboundWhatsAppRecord = {
          id: msg.key.id || `wa-in-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          accountId: validId,
          fromPhone: `+${rawDigits}`,
          senderName: (msg.pushName || '').trim() || `+${rawDigits}`,
          text: body.trim(),
          timestamp: `${now.toISOString().split('T')[0]} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
          receivedAtMs: Date.now()
        };
        if (!recentInboundWhatsAppMessages.some((m) => m.id === record.id)) {
          recentInboundWhatsAppMessages.unshift(record);
          if (recentInboundWhatsAppMessages.length > 200) {
            recentInboundWhatsAppMessages.length = 200;
          }
        }
      }
    });
  } catch (err: any) {
    session.socket = null;
    session.qrDataUrl = null;
    session.qrStatus = 'error';
    session.lastQrError = err?.message || 'Failed to initialize WhatsApp QR session.';
  }
}

async function disconnectWhatsAppQrSession(accountId: string): Promise<void> {
  const validId = validateAccountId(accountId);
  if (!validId) return;

  const session = getOrCreateSessionState(validId);
  const current = session.socket;
  session.socket = null;
  session.qrStatus = 'disconnected';
  session.qrDataUrl = null;
  session.qrGeneratedAt = null;
  session.linkedAccount = null;
  session.lastQrError = null;
  session.reconnectAttempts = 0;

  if (current) {
    try {
      await current.logout();
    } catch {
      try {
        current.end(undefined);
      } catch {
        // Ignore close errors
      }
    }
  }
  clearWhatsAppAuthDir(validId);
}

function getFirstConnectedQrSession(): BaileysSessionState | null {
  for (const session of waSessions.values()) {
    if (session.qrStatus === 'connected' && session.socket) {
      return session;
    }
  }
  return null;
}

function resolveActiveSocketForAccount(accountId?: string): BaileysSessionState | null {
  const validId = validateAccountId(accountId);
  if (validId) {
    const exact = waSessions.get(validId);
    if (exact && exact.qrStatus === 'connected' && exact.socket) {
      return exact;
    }
    return null;
  }
  return getFirstConnectedQrSession();
}

function getEffectiveWhatsAppMode(accountId?: string): 'live_api' | 'qr_linked' | 'crm_sandbox' {
  const activeQr = resolveActiveSocketForAccount(accountId);
  if (activeQr) return 'qr_linked';
  const cfg = getWhatsAppServerConfig();
  if (cfg.isLiveConfigured) return 'live_api';
  if (!accountId && getFirstConnectedQrSession()) return 'qr_linked';
  return 'crm_sandbox';
}

function buildAccountStatusPayload(accountId: string) {
  const cfg = getWhatsAppServerConfig();
  const validId = validateAccountId(accountId) || DEFAULT_WA_ACCOUNT_ID;
  const session = waSessions.get(validId);
  const isQrConnected = Boolean(session && session.qrStatus === 'connected' && session.socket);
  const isDefaultCloud = validId === DEFAULT_WA_ACCOUNT_ID && cfg.isLiveConfigured;
  const mode: 'live_api' | 'qr_linked' | 'crm_sandbox' = isQrConnected
    ? 'qr_linked'
    : isDefaultCloud
    ? 'live_api'
    : 'crm_sandbox';

  return {
    accountId: validId,
    connected: isQrConnected || isDefaultCloud,
    mode,
    qrStatus: session?.qrStatus || 'disconnected',
    qrDataUrl: session?.qrDataUrl || null,
    qrGeneratedAt: session?.qrGeneratedAt || null,
    linkedAccount: session?.linkedAccount
      ? {
          phone: session.linkedAccount.phone,
          displayName: session.linkedAccount.displayName,
          connectedAt: session.linkedAccount.connectedAt
        }
      : null,
    lastQrError: session?.lastQrError || null
  };
}

function buildStatusPayload(requestedAccountId?: string) {
  const cfg = getWhatsAppServerConfig();
  const validRequested = validateAccountId(requestedAccountId);
  const targetSession = validRequested
    ? waSessions.get(validRequested)
    : getFirstConnectedQrSession() || waSessions.get(DEFAULT_WA_ACCOUNT_ID);
  const effectiveId = targetSession?.accountId || validRequested || DEFAULT_WA_ACCOUNT_ID;
  const qrConnected = Boolean(
    targetSession && targetSession.qrStatus === 'connected' && targetSession.socket
  );
  const mode = getEffectiveWhatsAppMode(validRequested || undefined);

  return {
    accountId: effectiveId,
    connected: cfg.isLiveConfigured || qrConnected || Boolean(getFirstConnectedQrSession()),
    mode,
    graphVersion: cfg.graphVersion,
    phoneNumberIdMasked: maskId(cfg.phoneNumberId),
    wabaConfigured: Boolean(cfg.wabaId),
    qrStatus: targetSession?.qrStatus || 'disconnected',
    qrDataUrl: targetSession?.qrDataUrl || null,
    qrGeneratedAt: targetSession?.qrGeneratedAt || null,
    linkedAccount: targetSession?.linkedAccount
      ? {
          phone: targetSession.linkedAccount.phone,
          displayName: targetSession.linkedAccount.displayName,
          connectedAt: targetSession.linkedAccount.connectedAt
        }
      : null,
    lastQrError: targetSession?.lastQrError || null
  };
}

// Multi-account WhatsApp & WhatsApp Business listing
app.get('/api/whatsapp/accounts', (_req: Request, res: Response) => {
  const cfg = getWhatsAppServerConfig();
  const accountIds = new Set<string>([DEFAULT_WA_ACCOUNT_ID]);
  for (const id of waSessions.keys()) {
    accountIds.add(id);
  }

  const sessions = Array.from(accountIds).map((id) => buildAccountStatusPayload(id));
  return res.json({
    success: true,
    cloudApi: {
      configured: cfg.isLiveConfigured,
      graphVersion: cfg.graphVersion,
      phoneNumberIdMasked: maskId(cfg.phoneNumberId) || null,
      wabaConfigured: Boolean(cfg.wabaId)
    },
    sessions
  });
});

app.post('/api/whatsapp/accounts/:accountId/qr/connect', async (req: Request, res: Response) => {
  const accountId = validateAccountId(req.params.accountId);
  if (!accountId) {
    return res.status(400).json({
      success: false,
      error: 'Invalid WhatsApp accountId. Use 2–48 letters, numbers, hyphens, or underscores.'
    });
  }

  const resetSession = Boolean(req.body?.resetSession);
  if (resetSession) {
    await disconnectWhatsAppQrSession(accountId);
  }

  void startWhatsAppQrSession(accountId, false);
  const session = getOrCreateSessionState(accountId);
  for (let i = 0; i < 12; i += 1) {
    if (
      session.qrStatus === 'qr_ready' ||
      session.qrStatus === 'connected' ||
      session.qrStatus === 'error'
    ) {
      break;
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  return res.json({
    success: session.qrStatus !== 'error',
    ...buildAccountStatusPayload(accountId)
  });
});

app.post('/api/whatsapp/accounts/:accountId/qr/disconnect', async (req: Request, res: Response) => {
  const accountId = validateAccountId(req.params.accountId);
  if (!accountId) {
    return res.status(400).json({
      success: false,
      error: 'Invalid WhatsApp accountId.'
    });
  }
  await disconnectWhatsAppQrSession(accountId);
  return res.json({
    success: true,
    ...buildAccountStatusPayload(accountId)
  });
});

app.delete('/api/whatsapp/accounts/:accountId', async (req: Request, res: Response) => {
  const accountId = validateAccountId(req.params.accountId);
  if (!accountId) {
    return res.status(400).json({
      success: false,
      error: 'Invalid WhatsApp accountId.'
    });
  }
  await disconnectWhatsAppQrSession(accountId);
  waSessions.delete(accountId);
  return res.json({ success: true, accountId });
});

// Connection status (never leaks tokens or auth keys to client)
app.get('/api/whatsapp/status', (req: Request, res: Response) => {
  const requestedId =
    typeof req.query.accountId === 'string' ? req.query.accountId : undefined;
  return res.json(buildStatusPayload(requestedId));
});

// QR Code Device Linking endpoints (delegating to multi-session map)
app.get('/api/whatsapp/qr/status', (req: Request, res: Response) => {
  const requestedId =
    typeof req.query.accountId === 'string' ? req.query.accountId : undefined;
  return res.json(buildStatusPayload(requestedId));
});

app.post('/api/whatsapp/qr/connect', async (req: Request, res: Response) => {
  const requestedId = validateAccountId(req.body?.accountId) || DEFAULT_WA_ACCOUNT_ID;
  const resetSession = Boolean(req.body?.resetSession);
  if (resetSession) {
    await disconnectWhatsAppQrSession(requestedId);
  }

  void startWhatsAppQrSession(requestedId, false);
  const session = getOrCreateSessionState(requestedId);
  for (let i = 0; i < 12; i += 1) {
    if (
      session.qrStatus === 'qr_ready' ||
      session.qrStatus === 'connected' ||
      session.qrStatus === 'error'
    ) {
      break;
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  return res.json({
    success: session.qrStatus !== 'error',
    ...buildStatusPayload(requestedId)
  });
});

app.post('/api/whatsapp/qr/disconnect', async (req: Request, res: Response) => {
  const requestedId = validateAccountId(req.body?.accountId) || DEFAULT_WA_ACCOUNT_ID;
  await disconnectWhatsAppQrSession(requestedId);
  return res.json({
    success: true,
    ...buildStatusPayload(requestedId)
  });
});

// Sync / list Meta WhatsApp Business templates
app.get('/api/whatsapp/templates', async (_req: Request, res: Response) => {
  const cfg = getWhatsAppServerConfig();
  if (!cfg.isLiveConfigured || !cfg.wabaId) {
    return res.json({
      success: true,
      mode: 'crm_sandbox',
      syncedAt: new Date().toISOString(),
      templates: [],
      message: 'WhatsApp Business CRM operating in sandbox mode (configure WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, and WHATSAPP_BUSINESS_ACCOUNT_ID on server for live Meta sync).'
    });
  }

  try {
    const endpoint = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.wabaId}/message_templates?limit=50`;
    const metaRes = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    const payload = (await metaRes.json()) as any;
    if (!metaRes.ok) {
      return res.status(metaRes.status).json({
        success: false,
        mode: 'live_api',
        error: payload?.error?.message || 'Failed to fetch Meta message templates.'
      });
    }

    return res.json({
      success: true,
      mode: 'live_api',
      syncedAt: new Date().toISOString(),
      templates: Array.isArray(payload?.data) ? payload.data : []
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      mode: 'live_api',
      error: err?.message || 'Network error contacting Meta Graph API.'
    });
  }
});

// Create / submit a WhatsApp Business Message Template
app.post('/api/whatsapp/templates', async (req: Request, res: Response) => {
  const {
    name,
    category,
    language,
    headerType,
    headerText,
    headerMediaUrl,
    bodyText,
    footerText,
    buttons
  } = req.body || {};

  if (typeof name !== 'string' || !/^[a-z0-9_]{3,64}$/.test(name.trim())) {
    return res.status(400).json({
      success: false,
      error: 'Template name must be 3–64 lowercase letters, numbers, or underscores.'
    });
  }

  const normalizedCategory = category === 'UTILITY' ? 'UTILITY' : 'MARKETING';
  if (typeof bodyText !== 'string' || bodyText.trim().length < 5) {
    return res.status(400).json({
      success: false,
      error: 'Template body text is required (minimum 5 characters).'
    });
  }

  const normalizedLanguage =
    typeof language === 'string' && /^[a-z]{2}(_[A-Z]{2})?$/.test(language.trim())
      ? language.trim()
      : 'en_US';

  const cfg = getWhatsAppServerConfig();
  if (!cfg.isLiveConfigured || !cfg.wabaId) {
    return res.json({
      success: true,
      mode: 'crm_sandbox',
      status: 'APPROVED',
      metaTemplateId: `wa_tpl_${crypto.randomBytes(6).toString('hex')}`,
      submittedAt: new Date().toISOString()
    });
  }

  try {
    const components: any[] = [];
    const normalizedHeaderType =
      headerType === 'IMAGE' || headerType === 'DOCUMENT' || headerType === 'VIDEO'
        ? headerType
        : headerType === 'NONE'
        ? 'NONE'
        : 'TEXT';

    if (normalizedHeaderType === 'TEXT' && typeof headerText === 'string' && headerText.trim()) {
      components.push({
        type: 'HEADER',
        format: 'TEXT',
        text: headerText.trim()
      });
    } else if (
      (normalizedHeaderType === 'IMAGE' ||
        normalizedHeaderType === 'DOCUMENT' ||
        normalizedHeaderType === 'VIDEO') &&
      typeof headerMediaUrl === 'string' &&
      headerMediaUrl.trim()
    ) {
      components.push({
        type: 'HEADER',
        format: normalizedHeaderType,
        example: { header_handle: [headerMediaUrl.trim()] }
      });
    }
    components.push({
      type: 'BODY',
      text: bodyText.trim()
    });
    if (typeof footerText === 'string' && footerText.trim()) {
      components.push({
        type: 'FOOTER',
        text: footerText.trim()
      });
    }
    if (Array.isArray(buttons) && buttons.length > 0) {
      components.push({
        type: 'BUTTONS',
        buttons: buttons.slice(0, 3).map((b: any) => {
          if (b?.type === 'URL' && typeof b?.url === 'string') {
            return { type: 'URL', text: String(b.text || 'View'), url: b.url };
          }
          if (b?.type === 'PHONE_NUMBER' && typeof b?.phoneNumber === 'string') {
            return {
              type: 'PHONE_NUMBER',
              text: String(b.text || 'Call Us'),
              phone_number: b.phoneNumber
            };
          }
          return { type: 'QUICK_REPLY', text: String(b?.text || 'Reply') };
        })
      });
    }

    const endpoint = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.wabaId}/message_templates`;
    const metaRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: name.trim(),
        category: normalizedCategory,
        language: normalizedLanguage,
        components
      })
    });
    const payload = (await metaRes.json()) as any;
    if (!metaRes.ok) {
      return res.status(metaRes.status).json({
        success: false,
        mode: 'live_api',
        error: payload?.error?.message || 'Meta Graph API rejected template submission.'
      });
    }

    return res.json({
      success: true,
      mode: 'live_api',
      status: payload?.status || 'PENDING',
      metaTemplateId: payload?.id || `wa_tpl_${crypto.randomBytes(6).toString('hex')}`,
      submittedAt: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      mode: 'live_api',
      error: err?.message || 'Failed to submit template to Meta Graph API.'
    });
  }
});

async function dispatchSingleWhatsAppTemplate(params: {
  accountId?: string;
  toPhone: string;
  templateName: string;
  languageCode: string;
  bodyParameters: string[];
  headerParameters?: string[];
  headerType?: string;
  headerMediaUrl?: string;
  renderedText?: string;
}) {
  const normalizedPhone = normalizeWhatsAppPhone(params.toPhone);
  if (!normalizedPhone) {
    return {
      ok: false,
      phone: params.toPhone,
      error: 'Invalid or missing E.164 WhatsApp phone number.'
    };
  }

  const targetAccountId = validateAccountId(params.accountId) || undefined;
  const activeQrSession = resolveActiveSocketForAccount(targetAccountId);
  const cfg = getWhatsAppServerConfig();

  // Prefer explicit QR-linked socket for the chosen account (works for both personal & secondary Business accounts)
  if (activeQrSession?.socket) {
    try {
      const messageText =
        (params.renderedText || '').trim() ||
        params.bodyParameters.filter(Boolean).join(' · ') ||
        `Celeste Holidays notification (${params.templateName})`;

      const candidateJid = `${normalizedPhone}@s.whatsapp.net`;
      const waCheck = await activeQrSession.socket.onWhatsApp(candidateJid);
      const targetJid = waCheck?.[0]?.jid || candidateJid;
      if (Array.isArray(waCheck) && waCheck.length > 0 && !waCheck[0].exists) {
        return {
          ok: false,
          accountId: activeQrSession.accountId,
          mode: 'qr_linked' as const,
          phone: `+${normalizedPhone}`,
          error: `Phone +${normalizedPhone} is not registered on WhatsApp.`
        };
      }

      let sentMsg: any;
      const cleanMediaUrl = (params.headerMediaUrl || '').trim();
      if (
        params.headerType === 'IMAGE' &&
        cleanMediaUrl &&
        /^https?:\/\//i.test(cleanMediaUrl)
      ) {
        try {
          sentMsg = await activeQrSession.socket.sendMessage(targetJid, {
            image: { url: cleanMediaUrl },
            caption: messageText
          });
        } catch {
          sentMsg = await activeQrSession.socket.sendMessage(targetJid, { text: messageText });
        }
      } else {
        sentMsg = await activeQrSession.socket.sendMessage(targetJid, { text: messageText });
      }
      return {
        ok: true,
        accountId: activeQrSession.accountId,
        mode: 'qr_linked' as const,
        phone: `+${normalizedPhone}`,
        wamid:
          sentMsg?.key?.id ||
          `wamid.QR${normalizedPhone}.${crypto.randomBytes(6).toString('hex')}`,
        status: 'sent' as const
      };
    } catch (err: any) {
      return {
        ok: false,
        accountId: activeQrSession.accountId,
        mode: 'qr_linked' as const,
        phone: `+${normalizedPhone}`,
        error: err?.message || 'Failed to deliver via linked WhatsApp device.'
      };
    }
  }

  if (!cfg.isLiveConfigured) {
    return {
      ok: true,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'crm_sandbox' as const,
      phone: `+${normalizedPhone}`,
      wamid: `wamid.HBgM${normalizedPhone}.${crypto.randomBytes(8).toString('hex')}`,
      status: 'sent' as const
    };
  }

  const components: any[] = [];
  if (
    params.headerType === 'IMAGE' &&
    params.headerMediaUrl &&
    /^https?:\/\//i.test(params.headerMediaUrl.trim())
  ) {
    components.push({
      type: 'header',
      parameters: [{ type: 'image', image: { link: params.headerMediaUrl.trim() } }]
    });
  } else if (
    params.headerType === 'DOCUMENT' &&
    params.headerMediaUrl &&
    /^https?:\/\//i.test(params.headerMediaUrl.trim())
  ) {
    components.push({
      type: 'header',
      parameters: [{ type: 'document', document: { link: params.headerMediaUrl.trim() } }]
    });
  } else if (Array.isArray(params.headerParameters) && params.headerParameters.length > 0) {
    components.push({
      type: 'header',
      parameters: params.headerParameters.map((text) => ({ type: 'text', text: String(text) }))
    });
  }
  if (Array.isArray(params.bodyParameters) && params.bodyParameters.length > 0) {
    components.push({
      type: 'body',
      parameters: params.bodyParameters.map((text) => ({ type: 'text', text: String(text || '-') }))
    });
  }

  try {
    const endpoint = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;
    const metaRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'template',
        template: {
          name: params.templateName,
          language: { code: params.languageCode || 'en_US' },
          ...(components.length > 0 ? { components } : {})
        }
      })
    });
    const payload = (await metaRes.json()) as any;
    if (!metaRes.ok) {
      return {
        ok: false,
        accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
        mode: 'live_api' as const,
        phone: `+${normalizedPhone}`,
        error: payload?.error?.message || 'Meta WhatsApp API delivery error.'
      };
    }

    const wamid =
      payload?.messages?.[0]?.id ||
      `wamid.HBgM${normalizedPhone}.${crypto.randomBytes(6).toString('hex')}`;
    return {
      ok: true,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'live_api' as const,
      phone: `+${normalizedPhone}`,
      wamid,
      status: 'sent' as const
    };
  } catch (err: any) {
    return {
      ok: false,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'live_api' as const,
      phone: `+${normalizedPhone}`,
      error: err?.message || 'Network error calling WhatsApp Cloud API.'
    };
  }
}

// Send single WhatsApp template message
app.post('/api/whatsapp/send', async (req: Request, res: Response) => {
  const {
    accountId,
    toPhone,
    templateName,
    languageCode,
    bodyParameters,
    headerParameters,
    headerType,
    headerMediaUrl,
    renderedText
  } = req.body || {};

  if (typeof templateName !== 'string' || !templateName.trim()) {
    return res.status(400).json({ success: false, error: 'templateName is required.' });
  }
  if (typeof toPhone !== 'string' || !toPhone.trim()) {
    return res.status(400).json({ success: false, error: 'toPhone is required.' });
  }

  const outcome = await dispatchSingleWhatsAppTemplate({
    accountId: validateAccountId(accountId) || undefined,
    toPhone,
    templateName: templateName.trim(),
    languageCode: typeof languageCode === 'string' && languageCode.trim() ? languageCode.trim() : 'en_US',
    bodyParameters: Array.isArray(bodyParameters) ? bodyParameters.map(String) : [],
    headerParameters: Array.isArray(headerParameters) ? headerParameters.map(String) : [],
    headerType: typeof headerType === 'string' ? headerType : undefined,
    headerMediaUrl: typeof headerMediaUrl === 'string' ? headerMediaUrl : undefined,
    renderedText: typeof renderedText === 'string' ? renderedText : undefined
  });

  if (!outcome.ok) {
    return res.status(400).json({ success: false, ...outcome });
  }
  return res.json({ success: true, ...outcome });
});

// Send daily batch WhatsApp template messages to booking guests from the manifest
app.post('/api/whatsapp/send-batch', async (req: Request, res: Response) => {
  const { accountId, templateName, languageCode, recipients } = req.body || {};
  const validAccountId = validateAccountId(accountId) || undefined;

  if (typeof templateName !== 'string' || !templateName.trim()) {
    return res.status(400).json({ success: false, error: 'templateName is required.' });
  }
  if (!Array.isArray(recipients) || recipients.length === 0) {
    return res.status(400).json({ success: false, error: 'At least one recipient is required.' });
  }
  if (recipients.length > 250) {
    return res.status(400).json({ success: false, error: 'Maximum 250 guests per batch dispatch.' });
  }

  const results = [];
  for (const item of recipients) {
    const outcome = await dispatchSingleWhatsAppTemplate({
      accountId: validAccountId,
      toPhone: String(item?.toPhone || ''),
      templateName: templateName.trim(),
      languageCode: typeof languageCode === 'string' && languageCode.trim() ? languageCode.trim() : 'en_US',
      bodyParameters: Array.isArray(item?.bodyParameters) ? item.bodyParameters.map(String) : [],
      headerParameters: Array.isArray(item?.headerParameters) ? item.headerParameters.map(String) : [],
      headerType: typeof item?.headerType === 'string' ? item.headerType : undefined,
      headerMediaUrl: typeof item?.headerMediaUrl === 'string' ? item.headerMediaUrl : undefined,
      renderedText: typeof item?.renderedText === 'string' ? item.renderedText : undefined
    });
    results.push({
      reservationId: String(item?.reservationId || ''),
      guestName: String(item?.guestName || ''),
      ...outcome
    });
  }

  const sentCount = results.filter((r) => r.ok).length;
  const failedCount = results.length - sentCount;

  return res.json({
    success: sentCount > 0,
    accountId: validAccountId || DEFAULT_WA_ACCOUNT_ID,
    mode: getEffectiveWhatsAppMode(validAccountId),
    sentCount,
    failedCount,
    dispatchedAt: new Date().toISOString(),
    results
  });
});

// Poll recent inbound WhatsApp messages across all linked WhatsApp / Business QR accounts
app.get('/api/whatsapp/inbox', (req: Request, res: Response) => {
  const sinceMs = Number(req.query.since || 0);
  const filterAccountId =
    typeof req.query.accountId === 'string' ? validateAccountId(req.query.accountId) : null;

  let messages = Number.isFinite(sinceMs) && sinceMs > 0
    ? recentInboundWhatsAppMessages.filter((m) => m.receivedAtMs > sinceMs)
    : recentInboundWhatsAppMessages;

  if (filterAccountId) {
    messages = messages.filter((m) => m.accountId === filterAccountId);
  }

  return res.json({
    success: true,
    mode: getEffectiveWhatsAppMode(filterAccountId || undefined),
    messages
  });
});

// Send freeform conversational WhatsApp message (Conversations inbox & catalog cards)
app.post('/api/whatsapp/send-text', async (req: Request, res: Response) => {
  const { accountId, toPhone, text } = req.body || {};
  if (typeof toPhone !== 'string' || !toPhone.trim()) {
    return res.status(400).json({ success: false, error: 'toPhone is required.' });
  }
  if (typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ success: false, error: 'Message text is required.' });
  }

  const normalizedPhone = normalizeWhatsAppPhone(toPhone);
  if (!normalizedPhone) {
    return res.status(400).json({
      success: false,
      error: 'Invalid or missing E.164 WhatsApp phone number.'
    });
  }

  const targetAccountId = validateAccountId(accountId) || undefined;
  const activeQrSession = resolveActiveSocketForAccount(targetAccountId);
  const cfg = getWhatsAppServerConfig();

  if (activeQrSession?.socket) {
    try {
      const candidateJid = `${normalizedPhone}@s.whatsapp.net`;
      const waCheck = await activeQrSession.socket.onWhatsApp(candidateJid);
      const targetJid = waCheck?.[0]?.jid || candidateJid;
      if (Array.isArray(waCheck) && waCheck.length > 0 && !waCheck[0].exists) {
        return res.status(400).json({
          success: false,
          accountId: activeQrSession.accountId,
          mode: 'qr_linked',
          phone: `+${normalizedPhone}`,
          error: `Phone +${normalizedPhone} is not registered on WhatsApp.`
        });
      }
      const sentMsg = await activeQrSession.socket.sendMessage(targetJid, { text: text.trim() });
      return res.json({
        success: true,
        accountId: activeQrSession.accountId,
        mode: 'qr_linked',
        phone: `+${normalizedPhone}`,
        wamid:
          sentMsg?.key?.id ||
          `wamid.QR${normalizedPhone}.${crypto.randomBytes(6).toString('hex')}`,
        status: 'sent'
      });
    } catch (err: any) {
      return res.status(502).json({
        success: false,
        accountId: activeQrSession.accountId,
        mode: 'qr_linked',
        phone: `+${normalizedPhone}`,
        error: err?.message || 'Failed to send via QR-linked WhatsApp device.'
      });
    }
  }

  if (!cfg.isLiveConfigured) {
    return res.json({
      success: true,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'crm_sandbox',
      phone: `+${normalizedPhone}`,
      wamid: `wamid.HBgM${normalizedPhone}.${crypto.randomBytes(8).toString('hex')}`,
      status: 'sent'
    });
  }

  try {
    const endpoint = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;
    const metaRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: normalizedPhone,
        type: 'text',
        text: { body: text.trim() }
      })
    });
    const payload = (await metaRes.json()) as any;
    if (!metaRes.ok) {
      return res.status(metaRes.status).json({
        success: false,
        accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
        mode: 'live_api',
        phone: `+${normalizedPhone}`,
        error: payload?.error?.message || 'Meta Cloud API rejected text reply.'
      });
    }
    return res.json({
      success: true,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'live_api',
      phone: `+${normalizedPhone}`,
      wamid: payload?.messages?.[0]?.id || `wamid.HBgM${normalizedPhone}.${crypto.randomBytes(6).toString('hex')}`,
      status: 'sent'
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      accountId: targetAccountId || DEFAULT_WA_ACCOUNT_ID,
      mode: 'live_api',
      phone: `+${normalizedPhone}`,
      error: err?.message || 'Network error calling WhatsApp Cloud API.'
    });
  }
});

// Omnichannel CRM Webhook Verification & Lead Capture (Meta / Facebook / Instagram / Google / TikTok / Website)
app.get('/api/crm/webhooks/:platform', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const configuredToken = (process.env.CRM_WEBHOOK_VERIFY_TOKEN || 'celeste_crm_verify').trim();

  if (mode === 'subscribe' && typeof challenge === 'string') {
    if (token === configuredToken) {
      return res.status(200).send(challenge);
    }
    return res.status(403).json({ success: false, error: 'Invalid webhook verify token.' });
  }

  return res.json({
    success: true,
    platform: String(req.params.platform || 'unknown').toLowerCase(),
    webhookEndpoint: `/api/crm/webhooks/${String(req.params.platform || 'unknown').toLowerCase()}`,
    ready: true
  });
});

app.post('/api/crm/webhooks/:platform', (req: Request, res: Response) => {
  const rawPlatform = String(req.params.platform || 'website').toLowerCase();
  const allowedPlatforms = ['whatsapp', 'facebook', 'instagram', 'google', 'tiktok', 'website'];
  const platform = allowedPlatforms.includes(rawPlatform) ? rawPlatform : 'website';

  const body = req.body || {};
  const leadName = String(body.name || body.fullName || 'Inbound Guest').trim();
  const rawPhone = String(body.phone || '+971501234567').trim();
  const normalizedPhone = normalizeWhatsAppPhone(rawPhone);
  const email = typeof body.email === 'string' ? body.email.trim() : undefined;
  const campaignName =
    typeof body.campaignName === 'string' && body.campaignName.trim()
      ? body.campaignName.trim()
      : `${platform.charAt(0).toUpperCase() + platform.slice(1)} Lead Capture`;
  const messageText =
    typeof body.message === 'string' && body.message.trim()
      ? body.message.trim()
      : `Hi, I submitted an inquiry via ${campaignName}. Please share yacht & cruise availability.`;

  const now = new Date();
  return res.json({
    success: true,
    ingestedAt: now.toISOString(),
    lead: {
      id: `lead-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      platform,
      name: leadName,
      phone: normalizedPhone ? `+${normalizedPhone}` : rawPhone,
      email,
      campaignName,
      messageText,
      estimatedValueAED: Number(body.estimatedValueAED) > 0 ? Number(body.estimatedValueAED) : 1850,
      paxCount: Number(body.paxCount) > 0 ? Number(body.paxCount) : 4,
      interestedProductId: typeof body.productId === 'string' ? body.productId : undefined,
      interestedProductTitle: typeof body.productTitle === 'string' ? body.productTitle : undefined
    }
  });
});

// -------------------------------------------------------------
// SERVER-ENFORCED SUPER ADMIN AUTH & READ-ONLY BÓKUN API TEST
// -------------------------------------------------------------
const ADMIN_SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');
const ADMIN_TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
let claimedSuperAdminCredential: { email: string; salt: string; hashHex: string } | null = null;
const revokedAdminJtis = new Set<string>();

function getConfiguredAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL || 'admin@celesteholidays.com').trim().toLowerCase();
}

function getConfiguredAdminPasscode(): string {
  return (process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '').trim();
}

function verifyConstantTimeString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyScryptPassword(password: string, cred: { salt: string; hashHex: string }): boolean {
  const derived = crypto.scryptSync(password, cred.salt, 64);
  const expected = Buffer.from(cred.hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

interface AdminTokenPayload {
  jti: string;
  sub: string;
  role: 'super_admin';
  iat: number;
  exp: number;
}

function issueSuperAdminToken(email: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const expiresAt = now + ADMIN_TOKEN_TTL_MS;
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload: AdminTokenPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    sub: email,
    role: 'super_admin',
    iat: now,
    exp: expiresAt
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signatureB64 = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${headerB64}.${payloadB64}`, 'utf8')
    .digest('base64url');
  return { token: `${headerB64}.${payloadB64}.${signatureB64}`, expiresAt };
}

function verifySuperAdminBearerToken(authHeader: string | undefined): AdminTokenPayload | null {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = /^Bearer\s+([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/.exec(authHeader.trim());
  if (!match) return null;
  const parts = match[1].split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, signatureB64] = parts;

  const expectedSigB64 = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${headerB64}.${payloadB64}`, 'utf8')
    .digest('base64url');

  const sigBuf = Buffer.from(signatureB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as AdminTokenPayload;
    if (
      !parsed ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.sub !== 'string' ||
      parsed.role !== 'super_admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      revokedAdminJtis.has(parsed.jti)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function requireSuperAdmin(req: Request, res: Response, next: express.NextFunction) {
  const session = verifySuperAdminBearerToken(req.headers.authorization);
  if (!session) {
    return res.status(401).json({
      ok: false,
      error: 'Super Admin authentication required on the server.'
    });
  }
  if (session.role !== 'super_admin') {
    return res.status(403).json({
      ok: false,
      error: 'Forbidden: Super Admin privileges required.'
    });
  }
  (req as Request & { adminSession?: AdminTokenPayload }).adminSession = session;
  return next();
}

app.get('/api/admin/auth/status', (req: Request, res: Response) => {
  const envPass = getConfiguredAdminPasscode();
  const source: 'env' | 'claimed' | 'unclaimed' = envPass
    ? 'env'
    : claimedSuperAdminCredential
    ? 'claimed'
    : 'unclaimed';
  const session = verifySuperAdminBearerToken(req.headers.authorization);
  return res.json({
    ok: true,
    configured: source !== 'unclaimed',
    source,
    sessionActive: Boolean(session),
    email: session ? session.sub : undefined,
    expectedEmail: getConfiguredAdminEmail()
  });
});

app.post('/api/admin/auth/setup', (req: Request, res: Response) => {
  const envPass = getConfiguredAdminPasscode();
  if (envPass || claimedSuperAdminCredential) {
    return res.status(409).json({
      ok: false,
      error: 'Super Admin server passcode is already configured.'
    });
  }

  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
  const rawEmail =
    typeof req.body?.email === 'string' && req.body.email.trim()
      ? req.body.email.trim().toLowerCase()
      : getConfiguredAdminEmail();

  if (rawPassword.length < 8 || rawPassword.length > 128) {
    return res.status(400).json({
      ok: false,
      error: 'Passcode must be between 8 and 128 characters.'
    });
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(rawPassword, salt, 64).toString('hex');
  claimedSuperAdminCredential = {
    email: rawEmail,
    salt,
    hashHex
  };

  const issued = issueSuperAdminToken(rawEmail);
  return res.status(201).json({
    ok: true,
    token: issued.token,
    expiresAt: issued.expiresAt,
    email: rawEmail,
    role: 'super_admin'
  });
});

app.post('/api/admin/auth/login', (req: Request, res: Response) => {
  const rawIdentifier =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!rawPassword) {
    return res.status(400).json({
      ok: false,
      error: 'Password is required.'
    });
  }

  const envPass = getConfiguredAdminPasscode();
  const expectedEmail = envPass
    ? getConfiguredAdminEmail()
    : claimedSuperAdminCredential?.email || getConfiguredAdminEmail();

  if (!envPass && !claimedSuperAdminCredential) {
    return res.status(428).json({
      ok: false,
      error: 'First-run Super Admin server password setup is required.'
    });
  }

  if (
    rawIdentifier &&
    rawIdentifier !== expectedEmail &&
    rawIdentifier !== 'superadmin' &&
    rawIdentifier !== 'super_admin'
  ) {
    return res.status(401).json({
      ok: false,
      error: 'Invalid Super Admin credentials.'
    });
  }

  const isValid = envPass
    ? verifyConstantTimeString(rawPassword, envPass)
    : claimedSuperAdminCredential
    ? verifyScryptPassword(rawPassword, claimedSuperAdminCredential)
    : false;

  if (!isValid) {
    return res.status(401).json({
      ok: false,
      error: 'Invalid Super Admin credentials.'
    });
  }

  const issued = issueSuperAdminToken(expectedEmail);
  return res.json({
    ok: true,
    token: issued.token,
    expiresAt: issued.expiresAt,
    email: expectedEmail,
    role: 'super_admin'
  });
});

app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
  const session = verifySuperAdminBearerToken(req.headers.authorization);
  if (session) {
    revokedAdminJtis.add(session.jti);
  }
  return res.json({ ok: true });
});

// Strict Bókun Host Allowlist (no other hosts allowed)
const ALLOWED_BOKUN_BASE_URLS = new Set([
  'https://api.bokun.io',
  'https://api.bokuntest.com'
]);

function resolveAllowedBokunBaseUrl(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== 'https:' ||
      parsed.username !== '' ||
      parsed.password !== '' ||
      (parsed.pathname !== '' && parsed.pathname !== '/') ||
      parsed.search !== '' ||
      parsed.hash !== '' ||
      !ALLOWED_BOKUN_BASE_URLS.has(parsed.origin)
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function formatBokunUtcDate(d: Date = new Date()): string {
  const yyyy = d.getUTCFullYear();
  const MM = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const HH = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}-${MM}-${dd} ${HH}:${mm}:${ss}`;
}

function buildBokunSignature(params: {
  secretKey: string;
  date: string;
  accessKey: string;
  method: 'GET' | 'POST';
  requestPath: string;
}): string {
  const stringToSign = `${params.date}${params.accessKey}${params.method}${params.requestPath}`;
  return crypto
    .createHmac('sha1', params.secretKey)
    .update(stringToSign, 'utf8')
    .digest('base64');
}

// ---------------------------------------------------------------------------
// PERSISTENT AES-256-GCM OTA & BÓKUN CREDENTIAL VAULT
// ---------------------------------------------------------------------------
interface StoredOtaCredential {
  channelId: string;
  name: string;
  partnerName?: string;
  baseUrl: string;
  productsPath?: string;
  bookingsPath?: string;
  apiKey: string;
  secretKey: string;
  octoToken?: string;
  webhookSecret: string;
  supplierId: string;
  environment: 'Production' | 'Sandbox';
  commissionRate: string;
  syncFrequency: 'Real-time Webhook' | 'Every 5 Mins' | 'Hourly' | 'Manual';
  autoSyncEnabled: boolean;
  syncIntervalSec: number;
  status: 'Operational' | 'Syncing' | 'Degraded' | 'Paused';
  lastSyncAt?: string;
  lastPullStatus?: 'Success' | 'Failed' | 'Pending';
  lastPullCount?: number;
  lastProductsCount?: number;
  lastBookingsCount?: number;
  lastError?: string;
  needsCredentials?: boolean;
  latencyMs?: number;
  updatedAt: string;
}

const OTA_VAULT_DIR = path.resolve(__dirname, '.data');
const OTA_VAULT_FILE = path.resolve(OTA_VAULT_DIR, 'ota-credentials.enc.json');
const OTA_VAULT_KEY_FILE = path.resolve(OTA_VAULT_DIR, '.vault.key');

const DEFAULT_VAULT_CHANNELS: Array<Omit<StoredOtaCredential, 'apiKey' | 'secretKey' | 'webhookSecret' | 'updatedAt'>> = [
  {
    channelId: 'ota-bokun',
    name: 'Bokun',
    partnerName: 'Bókun Channel Distribution Engine',
    baseUrl: 'https://api.bokun.io',
    productsPath: '/activity.json/search',
    bookingsPath: '/booking.json/booking-search',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '15%',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    syncIntervalSec: 45,
    status: 'Operational',
    latencyMs: 0
  },
  {
    channelId: 'ota-gyg',
    name: 'GetYourGuide',
    partnerName: 'GetYourGuide Supplier Connectivity v3',
    baseUrl: 'https://api.getyourguide.com/v3/supplier',
    productsPath: '/products',
    bookingsPath: '/bookings',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '20%',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    syncIntervalSec: 60,
    status: 'Operational',
    latencyMs: 0
  },
  {
    channelId: 'ota-viator',
    name: 'Viator',
    partnerName: 'Viator / TripAdvisor Connectivity Hub',
    baseUrl: 'https://supplier-api.viator.com/partner/v1',
    productsPath: '/products',
    bookingsPath: '/bookings',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '22%',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    syncIntervalSec: 60,
    status: 'Operational',
    latencyMs: 0
  },
  {
    channelId: 'ota-klook',
    name: 'Klook',
    partnerName: 'Klook Experience Connect API',
    baseUrl: 'https://merchant-api.klook.com/v2',
    productsPath: '/products',
    bookingsPath: '/orders',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '18%',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    syncIntervalSec: 60,
    status: 'Operational',
    latencyMs: 0
  },
  {
    channelId: 'ota-tripcom',
    name: 'Trip.com',
    partnerName: 'Trip.com Activities Supplier API',
    baseUrl: 'https://api.trip.com/activities/supplier/v1',
    productsPath: '/products',
    bookingsPath: '/orders',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '18%',
    syncFrequency: 'Real-time Webhook',
    autoSyncEnabled: true,
    syncIntervalSec: 60,
    status: 'Operational',
    latencyMs: 0
  },
  {
    channelId: 'ota-expedia',
    name: 'Expedia Local Expert',
    partnerName: 'Expedia Activity Marketplace',
    baseUrl: 'https://api.expediapartnersolutions.com/activities/v1',
    productsPath: '/products',
    bookingsPath: '/bookings',
    supplierId: 'CEL-DXB-9842',
    environment: 'Production',
    commissionRate: '20%',
    syncFrequency: 'Hourly',
    autoSyncEnabled: true,
    syncIntervalSec: 300,
    status: 'Operational',
    latencyMs: 0
  }
];

function isConfinedVaultPath(targetPath: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved.startsWith(OTA_VAULT_DIR + path.sep);
}

function getOrCreateVaultCipherKey(): Buffer {
  const envSecret = (process.env.OTA_VAULT_SECRET || process.env.SESSION_SECRET || '').trim();
  if (envSecret) {
    return crypto.scryptSync(envSecret, 'celeste-ota-vault-v1', 32);
  }
  fs.mkdirSync(OTA_VAULT_DIR, { recursive: true });
  if (isConfinedVaultPath(OTA_VAULT_KEY_FILE) && fs.existsSync(OTA_VAULT_KEY_FILE)) {
    try {
      const hex = fs.readFileSync(OTA_VAULT_KEY_FILE, 'utf8').trim();
      if (/^[0-9a-f]{64}$/i.test(hex)) {
        return Buffer.from(hex, 'hex');
      }
    } catch {
      // Regenerate below if unreadable
    }
  }
  const freshKey = crypto.randomBytes(32);
  if (isConfinedVaultPath(OTA_VAULT_KEY_FILE)) {
    fs.writeFileSync(OTA_VAULT_KEY_FILE, freshKey.toString('hex'), { encoding: 'utf8', mode: 0o600 });
  }
  return freshKey;
}

const otaVault = new Map<string, StoredOtaCredential>();

// Server-side in-memory Bókun credentials synced with encrypted disk vault; fallback to process.env
let sessionBokunCredentials: { accessKey: string; secretKey: string } | null = null;

function maskBokunAccessKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 4) return '••••';
  return `••••${trimmed.slice(-4)}`;
}

function isMaskedPreviewInput(val: string): boolean {
  const trimmed = val.trim();
  return !trimmed || /^•+/.test(trimmed) || trimmed.includes('••••');
}

function saveOtaVaultToDisk(): void {
  try {
    fs.mkdirSync(OTA_VAULT_DIR, { recursive: true });
    if (!isConfinedVaultPath(OTA_VAULT_FILE)) return;
    const key = getOrCreateVaultCipherKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const serialized = JSON.stringify(Array.from(otaVault.values()));
    const ciphertext = Buffer.concat([cipher.update(serialized, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const envelope = JSON.stringify({
      v: 1,
      iv: iv.toString('base64'),
      tag: authTag.toString('base64'),
      data: ciphertext.toString('base64')
    });
    fs.writeFileSync(OTA_VAULT_FILE, envelope, { encoding: 'utf8', mode: 0o600 });
  } catch (err) {
    console.error('Failed to persist OTA credential vault:', err);
  }
}

function loadOtaVaultFromDisk(): void {
  // Seed defaults first without secrets
  const nowIso = new Date().toISOString();
  for (const def of DEFAULT_VAULT_CHANNELS) {
    otaVault.set(def.channelId, {
      ...def,
      apiKey: '',
      secretKey: '',
      webhookSecret: '',
      updatedAt: nowIso
    });
  }

  try {
    if (!isConfinedVaultPath(OTA_VAULT_FILE) || !fs.existsSync(OTA_VAULT_FILE)) {
      return;
    }
    const raw = fs.readFileSync(OTA_VAULT_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.iv !== 'string' || typeof parsed.tag !== 'string' || typeof parsed.data !== 'string') {
      return;
    }
    const key = getOrCreateVaultCipherKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parsed.iv, 'base64'));
    decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(parsed.data, 'base64')),
      decipher.final()
    ]).toString('utf8');
    const entries = JSON.parse(decrypted);
    if (Array.isArray(entries)) {
      for (const item of entries) {
        if (item && typeof item.channelId === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(item.channelId)) {
          const prev = otaVault.get(item.channelId);
          otaVault.set(item.channelId, {
            ...(prev || {}),
            ...item,
            apiKey: typeof item.apiKey === 'string' ? item.apiKey : '',
            secretKey: typeof item.secretKey === 'string' ? item.secretKey : '',
            octoToken: typeof item.octoToken === 'string' ? item.octoToken : '',
            webhookSecret: typeof item.webhookSecret === 'string' ? item.webhookSecret : ''
          });
        }
      }
    }
    const bokunEntry = otaVault.get('ota-bokun');
    if (bokunEntry?.apiKey && bokunEntry?.secretKey) {
      sessionBokunCredentials = {
        accessKey: bokunEntry.apiKey,
        secretKey: bokunEntry.secretKey
      };
    }
  } catch (err) {
    console.error('Failed to decrypt OTA credential vault:', err);
  }
}

loadOtaVaultFromDisk();

function getEffectiveBokunCredentials(): {
  accessKey: string;
  secretKey: string;
  source: 'portal' | 'env' | 'none';
} {
  const vaultBokun = otaVault.get('ota-bokun');
  if (vaultBokun?.apiKey && vaultBokun?.secretKey) {
    return {
      accessKey: vaultBokun.apiKey,
      secretKey: vaultBokun.secretKey,
      source: 'portal'
    };
  }
  if (sessionBokunCredentials?.accessKey && sessionBokunCredentials?.secretKey) {
    return {
      accessKey: sessionBokunCredentials.accessKey,
      secretKey: sessionBokunCredentials.secretKey,
      source: 'portal'
    };
  }
  const envAccess = (process.env.BOKUN_ACCESS_KEY || '').trim();
  const envSecret = (process.env.BOKUN_SECRET_KEY || '').trim();
  if (envAccess && envSecret) {
    return {
      accessKey: envAccess,
      secretKey: envSecret,
      source: 'env'
    };
  }
  return { accessKey: '', secretKey: '', source: 'none' };
}

function getEffectiveBokunOctoToken(): {
  token: string;
  source: 'portal' | 'env' | 'none';
} {
  const vaultBokun = otaVault.get('ota-bokun');
  if (vaultBokun?.octoToken && vaultBokun.octoToken.trim()) {
    return { token: vaultBokun.octoToken.trim(), source: 'portal' };
  }
  const envToken = (process.env.BOKUN_OCTO_TOKEN || '').trim();
  if (envToken) {
    return { token: envToken, source: 'env' };
  }
  return { token: '', source: 'none' };
}

function getEffectiveBokunBaseUrl(): string {
  const vaultBokun = otaVault.get('ota-bokun');
  return resolveAllowedBokunBaseUrl(vaultBokun?.baseUrl) || 'https://api.bokun.io';
}

app.get('/api/bokun/credentials/status', requireSuperAdmin, (_req: Request, res: Response) => {
  const creds = getEffectiveBokunCredentials();
  const octo = getEffectiveBokunOctoToken();
  const vaultBokun = otaVault.get('ota-bokun');
  return res.json({
    ok: true,
    configured: creds.source !== 'none',
    source: creds.source,
    accessKeyPreview: creds.accessKey ? maskBokunAccessKey(creds.accessKey) : null,
    hasSecretKey: Boolean(creds.secretKey),
    octoConfigured: octo.source !== 'none',
    octoSource: octo.source,
    octoTokenPreview: octo.token ? maskBokunAccessKey(octo.token) : null,
    baseUrl: getEffectiveBokunBaseUrl(),
    needsCredentials: Boolean(vaultBokun?.needsCredentials)
  });
});

app.post('/api/bokun/credentials', requireSuperAdmin, (req: Request, res: Response) => {
  const accessKey = typeof req.body?.accessKey === 'string' ? req.body.accessKey.trim() : '';
  const secretKey = typeof req.body?.secretKey === 'string' ? req.body.secretKey.trim() : '';
  const requestedBaseUrl = req.body?.baseUrl
    ? resolveAllowedBokunBaseUrl(req.body.baseUrl)
    : getEffectiveBokunBaseUrl();

  if (req.body?.baseUrl && !requestedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  if (!accessKey || !secretKey) {
    return res.status(400).json({
      ok: false,
      error: 'Both Bókun Access Key and Secret Key are required.'
    });
  }

  if (accessKey.length > 512 || secretKey.length > 512) {
    return res.status(400).json({
      ok: false,
      error: 'Credential length exceeds maximum allowed size.'
    });
  }

  sessionBokunCredentials = { accessKey, secretKey };
  const prev = otaVault.get('ota-bokun');
  const nextBaseUrl = requestedBaseUrl || prev?.baseUrl || 'https://api.bokun.io';
  otaVault.set('ota-bokun', {
    ...(prev || {
      channelId: 'ota-bokun',
      name: 'Bokun',
      partnerName: 'Bókun Channel Distribution Engine',
      supplierId: 'CEL-DXB-9842',
      commissionRate: '15%',
      syncFrequency: 'Real-time Webhook',
      webhookSecret: '',
      autoSyncEnabled: true,
      syncIntervalSec: 45,
      status: 'Operational'
    }),
    baseUrl: nextBaseUrl,
    environment: nextBaseUrl === 'https://api.bokuntest.com' ? 'Sandbox' : 'Production',
    apiKey: accessKey,
    secretKey,
    needsCredentials: false,
    lastError: undefined,
    updatedAt: new Date().toISOString()
  });
  saveOtaVaultToDisk();

  return res.json({
    ok: true,
    configured: true,
    source: 'portal',
    accessKeyPreview: maskBokunAccessKey(accessKey),
    hasSecretKey: true,
    baseUrl: nextBaseUrl
  });
});

app.delete('/api/bokun/credentials', requireSuperAdmin, (_req: Request, res: Response) => {
  sessionBokunCredentials = null;
  const prev = otaVault.get('ota-bokun');
  if (prev) {
    otaVault.set('ota-bokun', {
      ...prev,
      apiKey: '',
      secretKey: '',
      updatedAt: new Date().toISOString()
    });
    saveOtaVaultToDisk();
  }
  const creds = getEffectiveBokunCredentials();
  return res.json({
    ok: true,
    configured: creds.source !== 'none',
    source: creds.source,
    accessKeyPreview: creds.accessKey ? maskBokunAccessKey(creds.accessKey) : null,
    hasSecretKey: Boolean(creds.secretKey),
    baseUrl: getEffectiveBokunBaseUrl()
  });
});

// ---------------------------------------------------------------------------
// BÓKUN OCTO API (/octo/v1) — BEARER TOKEN VAULT & RESELLER PROXY ROUTES
// ---------------------------------------------------------------------------
const OCTO_DEFAULT_CAPABILITIES = 'octo/pricing,octo/pickups,octo/offers';

async function callBokunOctoEndpoint(params: {
  baseUrl: string;
  method: 'GET' | 'POST' | 'PATCH';
  requestPath: string;
  bodyObj?: Record<string, unknown>;
  capabilities?: string;
}) {
  const octo = getEffectiveBokunOctoToken();
  if (!octo.token) {
    return {
      ok: false as const,
      httpErrorStatus: 503,
      error: 'Bókun OCTO token is not configured. Save your OCTO token in the portal vault or set BOKUN_OCTO_TOKEN on the server.'
    };
  }

  const startedAt = Date.now();
  const targetUrl = `${params.baseUrl}${params.requestPath}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${octo.token}`,
    Accept: 'application/json',
    'Octo-Capabilities': params.capabilities || OCTO_DEFAULT_CAPABILITIES
  };
  if (params.method !== 'GET') {
    headers['Content-Type'] = 'application/json;charset=UTF-8';
  }

  const upstreamRes = await fetch(targetUrl, {
    method: params.method,
    headers,
    body: params.method !== 'GET' ? JSON.stringify(params.bodyObj || {}) : undefined,
    signal: AbortSignal.timeout(20000)
  });

  const durationMs = Date.now() - startedAt;
  const rawText = await upstreamRes.text();
  let parsedBody: unknown = rawText;
  try {
    parsedBody = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsedBody = rawText;
  }

  return {
    ok: true as const,
    upstreamStatus: upstreamRes.status,
    upstreamStatusText: upstreamRes.statusText,
    method: params.method,
    baseUrl: params.baseUrl,
    path: params.requestPath,
    durationMs,
    contentType: upstreamRes.headers.get('content-type') || 'application/json',
    body: parsedBody
  };
}

app.get('/api/bokun/octo/credentials/status', requireSuperAdmin, (_req: Request, res: Response) => {
  const octo = getEffectiveBokunOctoToken();
  return res.json({
    ok: true,
    configured: octo.source !== 'none',
    source: octo.source,
    tokenPreview: octo.token ? maskBokunAccessKey(octo.token) : null,
    baseUrl: getEffectiveBokunBaseUrl()
  });
});

app.post('/api/bokun/octo/credentials', requireSuperAdmin, (req: Request, res: Response) => {
  const rawToken = typeof req.body?.octoToken === 'string' ? req.body.octoToken.trim() : '';
  const requestedBaseUrl = req.body?.baseUrl
    ? resolveAllowedBokunBaseUrl(req.body.baseUrl)
    : getEffectiveBokunBaseUrl();

  if (req.body?.baseUrl && !requestedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  if (!rawToken || rawToken.length < 8) {
    return res.status(400).json({
      ok: false,
      error: 'A valid Bókun OCTO Bearer token is required (at least 8 characters).'
    });
  }

  if (rawToken.length > 2048 || /\s/.test(rawToken)) {
    return res.status(400).json({
      ok: false,
      error: 'OCTO token format is invalid or exceeds maximum length.'
    });
  }

  const prev = otaVault.get('ota-bokun');
  const nextBaseUrl = requestedBaseUrl || prev?.baseUrl || 'https://api.bokun.io';
  otaVault.set('ota-bokun', {
    ...(prev || {
      channelId: 'ota-bokun',
      name: 'Bokun',
      partnerName: 'Bókun Channel Distribution Engine',
      supplierId: 'CEL-DXB-9842',
      commissionRate: '15%',
      syncFrequency: 'Real-time Webhook',
      apiKey: '',
      secretKey: '',
      webhookSecret: '',
      autoSyncEnabled: true,
      syncIntervalSec: 45,
      status: 'Operational'
    }),
    baseUrl: nextBaseUrl,
    environment: nextBaseUrl === 'https://api.bokuntest.com' ? 'Sandbox' : 'Production',
    octoToken: rawToken,
    updatedAt: new Date().toISOString()
  });
  saveOtaVaultToDisk();

  return res.json({
    ok: true,
    configured: true,
    source: 'portal',
    tokenPreview: maskBokunAccessKey(rawToken),
    baseUrl: nextBaseUrl
  });
});

app.delete('/api/bokun/octo/credentials', requireSuperAdmin, (_req: Request, res: Response) => {
  const prev = otaVault.get('ota-bokun');
  if (prev) {
    otaVault.set('ota-bokun', {
      ...prev,
      octoToken: '',
      updatedAt: new Date().toISOString()
    });
    saveOtaVaultToDisk();
  }
  const octo = getEffectiveBokunOctoToken();
  return res.json({
    ok: true,
    configured: octo.source !== 'none',
    source: octo.source,
    tokenPreview: octo.token ? maskBokunAccessKey(octo.token) : null,
    baseUrl: getEffectiveBokunBaseUrl()
  });
});

app.post('/api/bokun/octo/products', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl || getEffectiveBokunBaseUrl());
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  try {
    const result = await callBokunOctoEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'GET',
      requestPath: '/octo/v1/products'
    });
    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to connect to Bókun OCTO products endpoint.'
    });
  }
});

app.post('/api/bokun/octo/availability', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl || getEffectiveBokunBaseUrl());
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
  const optionId = typeof req.body?.optionId === 'string' ? req.body.optionId.trim() : '';
  const localDateStart = typeof req.body?.localDateStart === 'string' ? req.body.localDateStart.trim() : '';
  const localDateEnd = typeof req.body?.localDateEnd === 'string' ? req.body.localDateEnd.trim() : '';

  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(productId)) {
    return res.status(400).json({ ok: false, error: 'A valid OCTO productId is required.' });
  }
  if (!isValidIsoDateOnly(localDateStart) || !isValidIsoDateOnly(localDateEnd)) {
    return res.status(400).json({ ok: false, error: 'localDateStart and localDateEnd must use YYYY-MM-DD format.' });
  }

  const payload: Record<string, unknown> = {
    productId,
    localDateStart,
    localDateEnd
  };
  if (optionId && /^[a-zA-Z0-9_-]{1,80}$/.test(optionId)) {
    payload.optionId = optionId;
  }
  if (Array.isArray(req.body?.units)) {
    payload.units = req.body.units;
  }

  try {
    const result = await callBokunOctoEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'POST',
      requestPath: '/octo/v1/availability',
      bodyObj: payload
    });
    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to connect to Bókun OCTO availability endpoint.'
    });
  }
});

app.post('/api/bokun/octo/bookings', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl || getEffectiveBokunBaseUrl());
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const bookingPayload = req.body?.body;
  if (!bookingPayload || typeof bookingPayload !== 'object' || Array.isArray(bookingPayload)) {
    return res.status(400).json({ ok: false, error: 'Booking body must be a valid JSON object.' });
  }

  try {
    const result = await callBokunOctoEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'POST',
      requestPath: '/octo/v1/bookings',
      bodyObj: bookingPayload as Record<string, unknown>
    });
    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to create Bókun OCTO booking hold.'
    });
  }
});

app.post('/api/bokun/octo/bookings/:uuid/confirm', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl || getEffectiveBokunBaseUrl());
  const uuid = String(req.params.uuid || '').trim();
  if (!allowedBaseUrl) {
    return res.status(400).json({ ok: false, error: 'Invalid Bókun base URL.' });
  }
  if (!/^[a-zA-Z0-9_-]{6,80}$/.test(uuid)) {
    return res.status(400).json({ ok: false, error: 'Invalid OCTO booking UUID.' });
  }

  try {
    const bodyObj =
      req.body?.body && typeof req.body.body === 'object' && !Array.isArray(req.body.body)
        ? (req.body.body as Record<string, unknown>)
        : {};
    const result = await callBokunOctoEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'POST',
      requestPath: `/octo/v1/bookings/${encodeURIComponent(uuid)}/confirm`,
      bodyObj
    });
    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to confirm Bókun OCTO booking.'
    });
  }
});

app.post('/api/bokun/octo/bookings/:uuid/cancel', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl || getEffectiveBokunBaseUrl());
  const uuid = String(req.params.uuid || '').trim();
  if (!allowedBaseUrl) {
    return res.status(400).json({ ok: false, error: 'Invalid Bókun base URL.' });
  }
  if (!/^[a-zA-Z0-9_-]{6,80}$/.test(uuid)) {
    return res.status(400).json({ ok: false, error: 'Invalid OCTO booking UUID.' });
  }

  try {
    const bodyObj =
      req.body?.body && typeof req.body.body === 'object' && !Array.isArray(req.body.body)
        ? (req.body.body as Record<string, unknown>)
        : {};
    const result = await callBokunOctoEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'POST',
      requestPath: `/octo/v1/bookings/${encodeURIComponent(uuid)}/cancel`,
      bodyObj
    });
    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to cancel Bókun OCTO booking.'
    });
  }
});

async function callBokunReadOnlyEndpoint(params: {
  baseUrl: string;
  method: 'GET' | 'POST';
  requestPath: string;
  bodyObj?: Record<string, unknown>;
}) {
  const { accessKey, secretKey } = getEffectiveBokunCredentials();
  if (!accessKey || !secretKey) {
    return {
      ok: false as const,
      httpErrorStatus: 503,
      error: 'Bókun Access Key and Secret Key are not configured. Save credentials above or set BOKUN_ACCESS_KEY and BOKUN_SECRET_KEY on the server.'
    };
  }

  const bokunDate = formatBokunUtcDate();
  const signature = buildBokunSignature({
    secretKey,
    date: bokunDate,
    accessKey,
    method: params.method,
    requestPath: params.requestPath
  });

  const startedAt = Date.now();
  const targetUrl = `${params.baseUrl}${params.requestPath}`;

  const upstreamRes = await fetch(targetUrl, {
    method: params.method,
    headers: {
      'X-Bokun-Date': bokunDate,
      'X-Bokun-AccessKey': accessKey,
      'X-Bokun-Signature': signature,
      'Content-Type': 'application/json;charset=UTF-8',
      Accept: 'application/json'
    },
    body: params.method === 'POST' ? JSON.stringify(params.bodyObj || {}) : undefined,
    signal: AbortSignal.timeout(20000)
  });

  const durationMs = Date.now() - startedAt;
  const rawText = await upstreamRes.text();
  let parsedBody: unknown = rawText;
  try {
    parsedBody = rawText ? JSON.parse(rawText) : null;
  } catch {
    parsedBody = rawText;
  }

  return {
    ok: true as const,
    upstreamStatus: upstreamRes.status,
    upstreamStatusText: upstreamRes.statusText,
    method: params.method,
    baseUrl: params.baseUrl,
    path: params.requestPath,
    bokunDate,
    durationMs,
    contentType: upstreamRes.headers.get('content-type') || 'application/json',
    body: parsedBody
  };
}

// Read-only Bókun Search Bookings: POST /booking.json/booking-search
app.post('/api/bokun/search', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl);
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const payload = req.body?.body;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return res.status(400).json({
      ok: false,
      error: 'Request body must be a valid JSON object.'
    });
  }

  try {
    const result = await callBokunReadOnlyEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'POST',
      requestPath: '/booking.json/booking-search',
      bodyObj: payload as Record<string, unknown>
    });

    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to connect to Bókun API endpoint.'
    });
  }
});

// Read-only Bókun View Booking: GET /booking.json/booking/{numeric id}
app.get('/api/bokun/booking/:id', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.query.baseUrl);
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const rawId = String(req.params.id || '').trim();
  if (!/^\d+$/.test(rawId)) {
    return res.status(400).json({
      ok: false,
      error: 'Booking ID must be a positive numeric integer.'
    });
  }

  try {
    const result = await callBokunReadOnlyEndpoint({
      baseUrl: allowedBaseUrl,
      method: 'GET',
      requestPath: `/booking.json/booking/${rawId}`
    });

    if (!result.ok) {
      return res.status(result.httpErrorStatus).json({ ok: false, error: result.error });
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to connect to Bókun API endpoint.'
    });
  }
});

// ---------------------------------------------------------------------------
// BÓKUN DYNAMIC PULL & NORMALIZATION (Super Admin Only)
// ---------------------------------------------------------------------------

function sanitizeSafeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Ignore invalid URL
  }
  return undefined;
}

function stripHtmlPlainText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidIsoDateOnly(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  return Number.isFinite(Date.parse(`${trimmed}T00:00:00Z`));
}

function extractIsoDateOnly(raw: unknown, fallback?: string): string {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const d = new Date(raw > 1e12 ? raw : raw * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) {
      return new Date(parsed).toISOString().slice(0, 10);
    }
  }
  return fallback || new Date().toISOString().slice(0, 10);
}

function inferProductCategoryFromTitle(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('sunset')) return 'Sunset Cruise';
  if (lower.includes('dinner') || lower.includes('lotus') || lower.includes('dhow')) {
    return 'Dinner Cruise';
  }
  if (lower.includes('yacht') || lower.includes('catamaran') || lower.includes('boat')) {
    return 'Yacht Tours';
  }
  if (lower.includes('desert') || lower.includes('safari') || lower.includes('dune')) {
    return 'Desert Safari';
  }
  if (lower.includes('jetski') || lower.includes('jet ski')) {
    return 'Jetski Hourly Yacht';
  }
  if (lower.includes('city') || lower.includes('burj') || lower.includes('tour')) {
    return 'City Tours';
  }
  return 'Bókun Tours';
}

function inferDeckFromPackageText(text: string): 'Main Deck' | 'Upper Deck' | undefined {
  const lower = text.toLowerCase();
  if (
    lower.includes('upper') ||
    lower.includes('open air') ||
    lower.includes('open-air') ||
    lower.includes('sky deck') ||
    lower.includes('vip') ||
    lower.includes('gold')
  ) {
    return 'Upper Deck';
  }
  if (
    lower.includes('main deck') ||
    lower.includes('lower deck') ||
    lower.includes('indoor') ||
    lower.includes('standard') ||
    lower.includes('silver')
  ) {
    return 'Main Deck';
  }
  return undefined;
}

function mapBokunBookingStatusToManifest(
  rawStatus: unknown
): 'Confirmed' | 'Checked In' | 'No Show' | 'Completed' | 'Cancelled' {
  const status = String(rawStatus || 'CONFIRMED').trim().toUpperCase();
  if (status === 'CANCELLED' || status === 'CANCELED' || status === 'ABORTED' || status === 'REJECTED') {
    return 'Cancelled';
  }
  if (status === 'NO_SHOW' || status === 'NOSHOW') {
    return 'No Show';
  }
  if (status === 'ARRIVED' || status === 'CHECKED_IN') {
    return 'Checked In';
  }
  if (status === 'COMPLETED' || status === 'FINISHED') {
    return 'Completed';
  }
  return 'Confirmed';
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let idx = 0;
  const runners = Array.from({ length: Math.min(limit, Math.max(1, items.length)) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current]);
    }
  });
  await Promise.all(runners);
  return results;
}

function normalizeBokunActivityItem(item: Record<string, any>) {
  const bokunId = String(item.id ?? item.activityId ?? item.productId ?? '').trim();
  const title = stripHtmlPlainText(item.title || item.name) || `Bókun Experience #${bokunId || 'New'}`;
  const shortDescription =
    stripHtmlPlainText(item.excerpt || item.summary) ||
    stripHtmlPlainText(item.description).slice(0, 180) ||
    `${title} imported via Bókun API.`;
  const fullOverview =
    stripHtmlPlainText(item.description || item.summary || item.excerpt) || shortDescription;

  const googlePlace = item.googlePlace && typeof item.googlePlace === 'object' ? item.googlePlace : {};
  const locationCode = item.locationCode && typeof item.locationCode === 'object' ? item.locationCode : {};
  const location =
    stripHtmlPlainText(
      locationCode.name || googlePlace.city || googlePlace.name || item.city || item.locationName
    ) || 'Dubai, UAE';

  const durationText = stripHtmlPlainText(item.durationText);
  let duration = durationText;
  if (!duration) {
    const days = Number(item.durationDays) || 0;
    const hours = Number(item.durationHours) || 0;
    const mins = Number(item.durationMinutes) || 0;
    const parts: string[] = [];
    if (days > 0) parts.push(`${days} Day${days > 1 ? 's' : ''}`);
    if (hours > 0) parts.push(`${hours} Hour${hours > 1 ? 's' : ''}`);
    if (mins > 0) parts.push(`${mins} Mins`);
    duration = parts.join(' ') || '2 Hours';
  }

  const currency =
    typeof item.currency === 'string' && item.currency.trim()
      ? item.currency.trim().toUpperCase()
      : 'AED';

  const rawPricingCategories = Array.isArray(item.pricingCategories) ? item.pricingCategories : [];
  let defaultAdultPrice = Number(item.nextDefaultPrice ?? item.price ?? 0) || 0;
  let defaultChildPrice = 0;
  let defaultInfantPrice = 0;

  for (const cat of rawPricingCategories) {
    if (!cat || typeof cat !== 'object') continue;
    const catTitle = String(cat.title || cat.ticketCategory || '').toLowerCase();
    const catPrice = Number(cat.defaultPrice ?? cat.price ?? 0) || 0;
    if (catTitle.includes('infant') || catTitle.includes('baby')) {
      if (catPrice > 0) defaultInfantPrice = catPrice;
    } else if (catTitle.includes('child') || catTitle.includes('kid') || catTitle.includes('youth')) {
      if (catPrice > 0) defaultChildPrice = catPrice;
    } else if (defaultAdultPrice === 0 && catPrice > 0) {
      defaultAdultPrice = catPrice;
    }
  }

  if (defaultAdultPrice > 0 && defaultChildPrice === 0) {
    defaultChildPrice = Math.round(defaultAdultPrice * 0.75);
  }

  const rawRates = Array.isArray(item.rates) ? item.rates : [];
  const packages =
    rawRates.length > 0
      ? rawRates.slice(0, 10).map((rate: any, index: number) => {
          const rTitle = stripHtmlPlainText(rate?.title) || `Tier ${index + 1}`;
          const ratePrice =
            Number(rate?.defaultPrice ?? rate?.price ?? defaultAdultPrice) || defaultAdultPrice;
          return {
            id: `bokun-rate-${bokunId}-${String(rate?.id ?? index + 1)}`,
            name: rTitle,
            deck: inferDeckFromPackageText(rTitle),
            pricing: {
              adult: Math.round(ratePrice),
              kid: Math.round(defaultChildPrice || ratePrice * 0.75),
              infant: Math.round(defaultInfantPrice)
            }
          };
        })
      : [
          {
            id: `bokun-rate-${bokunId}-standard`,
            name: 'Standard',
            deck: undefined,
            pricing: {
              adult: Math.round(defaultAdultPrice),
              kid: Math.round(defaultChildPrice),
              infant: Math.round(defaultInfantPrice)
            }
          }
        ];

  const rawStartTimes = Array.isArray(item.startTimes) ? item.startTimes : [];
  const startTimes: string[] = rawStartTimes
    .map((st: any) => {
      if (typeof st === 'string') return st.trim();
      if (st && typeof st === 'object') {
        if (typeof st.label === 'string' && st.label.trim()) return st.label.trim();
        if (st.hour !== undefined && st.minute !== undefined) {
          return `${String(st.hour).padStart(2, '0')}:${String(st.minute).padStart(2, '0')}`;
        }
        if (typeof st.time === 'string') return st.time.trim();
      }
      return '';
    })
    .filter(Boolean);

  const keyPhoto = item.keyPhoto && typeof item.keyPhoto === 'object' ? item.keyPhoto : {};
  const derivedPhoto = Array.isArray(keyPhoto.derived) ? keyPhoto.derived[0] : null;
  const photosArr = Array.isArray(item.photos) ? item.photos : [];
  const firstPhoto = photosArr[0] && typeof photosArr[0] === 'object' ? photosArr[0] : {};
  const imageUrl =
    sanitizeSafeHttpUrl(keyPhoto.originalUrl) ||
    sanitizeSafeHttpUrl(derivedPhoto?.url) ||
    sanitizeSafeHttpUrl(firstPhoto.originalUrl) ||
    sanitizeSafeHttpUrl(firstPhoto.url);

  const gallery = photosArr
    .slice(0, 6)
    .map((p: any) => sanitizeSafeHttpUrl(p?.originalUrl || p?.url))
    .filter((u: string | undefined): u is string => Boolean(u));

  return {
    bokunProductId: bokunId,
    externalId: typeof item.externalId === 'string' ? item.externalId.trim() : undefined,
    title,
    shortDescription,
    fullOverview,
    category: inferProductCategoryFromTitle(title),
    location,
    duration,
    currency,
    defaultAdultPrice: Math.round(defaultAdultPrice),
    defaultChildPrice: Math.round(defaultChildPrice),
    defaultInfantPrice: Math.round(defaultInfantPrice),
    packages,
    startTimes,
    imageUrl,
    gallery,
    active: item.published !== false && item.archived !== true
  };
}

function extractPaxFromBokunLine(line: Record<string, any>, fallbackFields?: Record<string, any>) {
  let adult = 0;
  let kid = 0;
  let infant = 0;

  const pricingCategoryBookings = Array.isArray(line.pricingCategoryBookings)
    ? line.pricingCategoryBookings
    : [];

  for (const pcb of pricingCategoryBookings) {
    if (!pcb || typeof pcb !== 'object') continue;
    const qty = Math.max(
      0,
      Number(pcb.bookedParticipants ?? pcb.quantity ?? pcb.count ?? 1) || 0
    );
    const label = String(
      pcb.pricingCategoryTitle ||
        pcb.pricingCategory?.title ||
        pcb.pricingCategory?.ticketCategory ||
        ''
    ).toLowerCase();
    if (label.includes('infant') || label.includes('baby')) {
      infant += qty;
    } else if (label.includes('child') || label.includes('kid') || label.includes('youth')) {
      kid += qty;
    } else {
      adult += qty;
    }
  }

  if (adult + kid + infant === 0 && Array.isArray(line.passengers)) {
    for (const paxItem of line.passengers) {
      if (!paxItem || typeof paxItem !== 'object') continue;
      const label = String(
        paxItem.pricingCategory?.title || paxItem.pricingCategory?.ticketCategory || ''
      ).toLowerCase();
      if (label.includes('infant') || label.includes('baby')) {
        infant += 1;
      } else if (label.includes('child') || label.includes('kid') || label.includes('youth')) {
        kid += 1;
      } else {
        adult += 1;
      }
    }
  }

  if (adult + kid + infant === 0) {
    const rawTotal =
      Number(
        line.totalParticipants ??
          line.participantCount ??
          line.quantity ??
          fallbackFields?.totalParticipants ??
          1
      ) || 1;
    adult = Math.max(1, Math.round(rawTotal));
  }

  return {
    adult,
    kid,
    infant,
    totalGuests: Math.max(1, adult + kid + infant)
  };
}

function normalizeBokunBookingRecord(record: Record<string, any>) {
  const masterId = String(record.id ?? '').trim();
  const confirmationCode =
    stripHtmlPlainText(record.confirmationCode || record.externalBookingReference) ||
    (masterId ? `BOK-${masterId}` : `BOK-${Date.now()}`);

  const fields = record.fields && typeof record.fields === 'object' ? record.fields : {};
  const customerObj =
    record.customer && typeof record.customer === 'object'
      ? record.customer
      : fields.customer && typeof fields.customer === 'object'
      ? fields.customer
      : {};

  const firstName = stripHtmlPlainText(customerObj.firstName);
  const lastName = stripHtmlPlainText(customerObj.lastName);
  const customerName =
    stripHtmlPlainText(`${firstName} ${lastName}`) ||
    stripHtmlPlainText(customerObj.name || fields.customerName) ||
    'Bókun Guest';
  const customerEmail =
    stripHtmlPlainText(customerObj.email || fields.customerEmail) || 'guest@bokun-import.local';
  const customerPhone =
    stripHtmlPlainText(
      customerObj.phoneNumber || customerObj.phone || fields.customerPhoneNumber
    ) || 'N/A';

  const sellerObj =
    record.seller && typeof record.seller === 'object'
      ? record.seller
      : record.channel && typeof record.channel === 'object'
      ? record.channel
      : fields.seller && typeof fields.seller === 'object'
      ? fields.seller
      : {};
  const sellerTitle = stripHtmlPlainText(
    sellerObj.title || sellerObj.name || record.channelTitle || record.saleChannel
  );
  const channel = sellerTitle ? `Bókun · ${sellerTitle}` : 'Bókun API';

  const createdAt = extractIsoDateOnly(
    record.creationDate || record.bookingDate || fields.creationDate
  );

  const activityLines: Record<string, any>[] = [];
  if (Array.isArray(record.activityBookings) && record.activityBookings.length > 0) {
    activityLines.push(...record.activityBookings);
  } else if (Array.isArray(record.productBookings) && record.productBookings.length > 0) {
    for (const pb of record.productBookings) {
      if (pb && typeof pb === 'object') {
        if (pb.activityBookings && typeof pb.activityBookings === 'object' && !Array.isArray(pb.activityBookings)) {
          activityLines.push({ ...pb, ...pb.activityBookings, id: pb.id ?? pb.activityBookings.id });
        } else {
          activityLines.push(pb);
        }
      }
    }
  } else {
    activityLines.push({
      id: masterId,
      activityId: fields.productId || record.productId || '',
      activityTitle: fields.productTitle || record.productTitle || 'Bókun Reservation',
      date: fields.startDate || record.startDate || createdAt,
      startTime: fields.startTime || record.startTime || 'TBD',
      rateTitle: fields.rateTitle || record.rateTitle || 'Standard Package',
      totalPrice: fields.totalPrice ?? record.totalPrice ?? record.totalPaid ?? 0,
      status: record.status || fields.status || 'CONFIRMED',
      pickupPlace: fields.pickupPlace,
      dropoffPlace: fields.dropoffPlace,
      notes: fields.notes
    });
  }

  return activityLines.map((line, idx) => {
    const lineId = String(line.id ?? `${idx + 1}`).trim();
    const bokunBookingId = masterId ? `${masterId}-${lineId}` : lineId;
    const lineConfirmationCode =
      stripHtmlPlainText(line.productConfirmationCode) || confirmationCode;

    const activityObj =
      line.activity && typeof line.activity === 'object'
        ? line.activity
        : line.product && typeof line.product === 'object'
        ? line.product
        : {};
    const bokunProductId = String(
      line.activityId ?? line.productId ?? activityObj.id ?? ''
    ).trim();
    const productTitle =
      stripHtmlPlainText(
        line.activityTitle || line.productName || line.productTitle || activityObj.title
      ) || `Bókun Experience${bokunProductId ? ` #${bokunProductId}` : ''}`;

    const rateObj = line.rate && typeof line.rate === 'object' ? line.rate : {};
    const packageName =
      stripHtmlPlainText(line.rateTitle || rateObj.title || line.title) || 'Standard Package';

    const date = extractIsoDateOnly(
      line.date || line.startDate || line.startDateTime || record.startDate,
      createdAt
    );
    const rawTime = stripHtmlPlainText(
      line.startTime ||
        line.startingTime ||
        line.startTimeLabel ||
        (typeof line.startDateTime === 'string' && line.startDateTime.includes('T')
          ? line.startDateTime.split('T')[1]?.slice(0, 5)
          : '')
    );
    const timeSlot = rawTime || 'TBD';

    const pax = extractPaxFromBokunLine(line, fields);
    const currency =
      stripHtmlPlainText(line.currency || record.currency).toUpperCase() || 'AED';

    const grossAmount =
      Number(
        line.totalPrice ??
          line.price ??
          (activityLines.length === 1 ? record.totalPrice ?? record.totalPaid : 0) ??
          0
      ) || 0;
    const commissionAmount = Number(line.commission ?? record.commission ?? 0) || 0;
    const netAmount = Math.max(
      0,
      Number(line.sellerNet ?? line.netPrice ?? grossAmount - commissionAmount) || 0
    );

    const manifestStatus = mapBokunBookingStatusToManifest(line.status || record.status);
    const paymentStatus: 'Paid Online' | 'B2B Credit Line' | 'Cash at Dock' | 'Refunded' =
      manifestStatus === 'Cancelled'
        ? 'Refunded'
        : String(record.paymentType || '').toUpperCase().includes('INVOICE')
        ? 'B2B Credit Line'
        : Number(record.totalDue ?? 0) > 0 && Number(record.totalPaid ?? 0) === 0
        ? 'Cash at Dock'
        : 'Paid Online';

    const pickupPlace =
      stripHtmlPlainText(
        line.pickupPlace?.title ||
          line.pickupPlace?.name ||
          line.pickupLocation ||
          fields.pickupPlace?.title
      ) || undefined;
    const dropoffPlace =
      stripHtmlPlainText(
        line.dropoffPlace?.title ||
          line.dropoffPlace?.name ||
          line.dropoffLocation ||
          fields.dropoffPlace?.title
      ) || undefined;
    const specialRequests =
      stripHtmlPlainText(line.notes || line.customerNotes || record.notes) || undefined;

    return {
      bokunBookingId,
      masterBookingId: masterId || lineId,
      confirmationCode: lineConfirmationCode,
      externalBookingReference: stripHtmlPlainText(record.externalBookingReference) || undefined,
      bokunProductId,
      productTitle,
      packageName,
      deck: inferDeckFromPackageText(`${packageName} ${productTitle}`),
      date,
      timeSlot,
      pax: {
        adult: pax.adult,
        kid: pax.kid,
        infant: pax.infant
      },
      totalGuests: pax.totalGuests,
      customer: {
        name: customerName,
        email: customerEmail,
        phone: customerPhone,
        hotelPickup: pickupPlace,
        hotelDropoff: dropoffPlace,
        specialRequests
      },
      channel,
      currency,
      totalPrice: Math.round(grossAmount * 100) / 100,
      netPrice: Math.round(netAmount * 100) / 100,
      commissionAmount: Math.round(commissionAmount * 100) / 100,
      paymentStatus,
      manifestStatus,
      createdAt
    };
  });
}

async function executeBokunProductPull(params: {
  baseUrl: string;
  page: number;
  pageSize: number;
  pullAll: boolean;
  textFilter?: string;
  includeDetails: boolean;
}) {
  const { baseUrl, page, pageSize, pullAll, textFilter, includeDetails } = params;
  const maxPages = pullAll ? 20 : 1;
  const maxItems = 1000;

  const collectedRaw: any[] = [];
  const seenIds = new Set<string>();
  let totalHits = 0;
  let lastUpstreamStatus = 200;
  let pagesFetched = 0;

  for (let offset = 0; offset < maxPages; offset += 1) {
    const currentPage = page + offset;
    const searchPayload: Record<string, unknown> = {
      page: currentPage,
      pageSize,
      ...(textFilter ? { textFilter } : {})
    };

    const searchRes = await callBokunReadOnlyEndpoint({
      baseUrl,
      method: 'POST',
      requestPath: '/activity.json/search',
      bodyObj: searchPayload
    });

    if (!searchRes.ok) {
      return { ok: false as const, statusCode: searchRes.httpErrorStatus, error: searchRes.error };
    }

    if (searchRes.upstreamStatus < 200 || searchRes.upstreamStatus >= 300) {
      return {
        ok: false as const,
        statusCode: 502,
        upstreamStatus: searchRes.upstreamStatus,
        upstreamStatusText: searchRes.upstreamStatusText,
        error: `Bókun product search returned HTTP ${searchRes.upstreamStatus} ${searchRes.upstreamStatusText}`.trim(),
        body: searchRes.body
      };
    }

    lastUpstreamStatus = searchRes.upstreamStatus;
    pagesFetched += 1;

    const bodyObj =
      searchRes.body && typeof searchRes.body === 'object'
        ? (searchRes.body as Record<string, any>)
        : {};
    const rawItems: any[] = Array.isArray(bodyObj.items)
      ? bodyObj.items
      : Array.isArray(bodyObj.results)
      ? bodyObj.results
      : Array.isArray(searchRes.body)
      ? (searchRes.body as any[])
      : [];

    if (offset === 0) {
      totalHits = Number(bodyObj.totalHits ?? bodyObj.total ?? rawItems.length) || rawItems.length;
    }

    for (const item of rawItems) {
      if (!item || typeof item !== 'object') continue;
      const key = String(item.id ?? '');
      if (key && seenIds.has(key)) continue;
      if (key) seenIds.add(key);
      collectedRaw.push(item);
      if (collectedRaw.length >= maxItems) break;
    }

    if (!pullAll || rawItems.length === 0 || rawItems.length < pageSize || collectedRaw.length >= maxItems) {
      break;
    }
    if (totalHits > 0 && collectedRaw.length >= totalHits) {
      break;
    }
  }

  const detailBudget = Math.min(200, collectedRaw.length);
  const headForHydration = collectedRaw.slice(0, detailBudget);
  const tailRaw = collectedRaw.slice(detailBudget);

  const hydratedHead = await runWithConcurrency(headForHydration, 5, async (item) => {
    const numericId = String(item.id ?? '').trim();
    const needsRates =
      includeDetails &&
      /^\d+$/.test(numericId) &&
      (!Array.isArray(item.rates) || item.rates.length === 0 || !Array.isArray(item.startTimes));
    if (!needsRates) return item;

    try {
      const detailRes = await callBokunReadOnlyEndpoint({
        baseUrl,
        method: 'GET',
        requestPath: `/activity.json/${numericId}`
      });
      if (
        detailRes.ok &&
        detailRes.upstreamStatus >= 200 &&
        detailRes.upstreamStatus < 300 &&
        detailRes.body &&
        typeof detailRes.body === 'object'
      ) {
        return { ...item, ...(detailRes.body as Record<string, any>) };
      }
    } catch {
      // Fallback to search summary if single product detail fails
    }
    return item;
  });

  const normalizedProducts = [...hydratedHead, ...tailRaw]
    .filter((it) => it && typeof it === 'object')
    .map((it) => normalizeBokunActivityItem(it as Record<string, any>));

  return {
    ok: true as const,
    upstreamStatus: lastUpstreamStatus,
    baseUrl,
    page,
    pageSize,
    pagesFetched,
    pullAll,
    total: Math.max(totalHits, normalizedProducts.length),
    products: normalizedProducts
  };
}

async function executeBokunBookingPull(params: {
  baseUrl: string;
  page: number;
  pageSize: number;
  pullAll: boolean;
  dateRangeType: 'travel' | 'creation';
  from?: string;
  to?: string;
  filterProductId?: string;
  statuses?: string[];
  enrichDetails: boolean;
}) {
  const {
    baseUrl,
    page,
    pageSize,
    pullAll,
    dateRangeType,
    from,
    to,
    filterProductId,
    statuses,
    enrichDetails
  } = params;

  const maxPages = pullAll ? 20 : 1;
  const maxRecords = 1000;

  const collectedRaw: any[] = [];
  const seenIds = new Set<string>();
  let totalHits = 0;
  let lastUpstreamStatus = 200;
  let pagesFetched = 0;

  for (let offset = 0; offset < maxPages; offset += 1) {
    const currentPage = page + offset;
    const searchPayload: Record<string, unknown> = {
      page: currentPage,
      pageSize
    };

    if (from || to) {
      const rangeObj: Record<string, string> = {};
      if (from) rangeObj.from = from;
      if (to) rangeObj.to = to;
      if (dateRangeType === 'travel') {
        searchPayload.startDateRange = rangeObj;
      } else {
        searchPayload.creationDateRange = rangeObj;
      }
    }

    if (filterProductId) {
      searchPayload.productIds = [Number(filterProductId)];
    }
    if (statuses && statuses.length > 0) {
      searchPayload.bookingStatuses = statuses;
    }

    const searchRes = await callBokunReadOnlyEndpoint({
      baseUrl,
      method: 'POST',
      requestPath: '/booking.json/booking-search',
      bodyObj: searchPayload
    });

    if (!searchRes.ok) {
      return { ok: false as const, statusCode: searchRes.httpErrorStatus, error: searchRes.error };
    }

    if (searchRes.upstreamStatus < 200 || searchRes.upstreamStatus >= 300) {
      return {
        ok: false as const,
        statusCode: 502,
        upstreamStatus: searchRes.upstreamStatus,
        upstreamStatusText: searchRes.upstreamStatusText,
        error: `Bókun booking search returned HTTP ${searchRes.upstreamStatus} ${searchRes.upstreamStatusText}`.trim(),
        body: searchRes.body
      };
    }

    lastUpstreamStatus = searchRes.upstreamStatus;
    pagesFetched += 1;

    const bodyObj =
      searchRes.body && typeof searchRes.body === 'object'
        ? (searchRes.body as Record<string, any>)
        : {};
    const rawItems: any[] = Array.isArray(bodyObj.items)
      ? bodyObj.items
      : Array.isArray(bodyObj.results)
      ? bodyObj.results
      : Array.isArray(searchRes.body)
      ? (searchRes.body as any[])
      : [];

    if (offset === 0) {
      totalHits = Number(bodyObj.totalHits ?? bodyObj.total ?? rawItems.length) || rawItems.length;
    }

    for (const item of rawItems) {
      if (!item || typeof item !== 'object') continue;
      const key = String(item.id ?? '');
      if (key && seenIds.has(key)) continue;
      if (key) seenIds.add(key);
      collectedRaw.push(item);
      if (collectedRaw.length >= maxRecords) break;
    }

    if (!pullAll || rawItems.length === 0 || rawItems.length < pageSize || collectedRaw.length >= maxRecords) {
      break;
    }
    if (totalHits > 0 && collectedRaw.length >= totalHits) {
      break;
    }
  }

  const detailBudget = Math.min(200, collectedRaw.length);
  const headForHydration = collectedRaw.slice(0, detailBudget);
  const tailRaw = collectedRaw.slice(detailBudget);

  const hydratedHead = await runWithConcurrency(headForHydration, 5, async (item) => {
    const numericId = String(item.id ?? '').trim();
    const hasLineItems =
      (Array.isArray(item.activityBookings) && item.activityBookings.length > 0) ||
      (Array.isArray(item.productBookings) && item.productBookings.length > 0);
    const hasCustomer = Boolean(item.customer && (item.customer.email || item.customer.firstName));

    if (enrichDetails && /^\d+$/.test(numericId) && (!hasLineItems || !hasCustomer)) {
      try {
        const detailRes = await callBokunReadOnlyEndpoint({
          baseUrl,
          method: 'GET',
          requestPath: `/booking.json/booking/${numericId}`
        });
        if (
          detailRes.ok &&
          detailRes.upstreamStatus >= 200 &&
          detailRes.upstreamStatus < 300 &&
          detailRes.body &&
          typeof detailRes.body === 'object'
        ) {
          return { ...item, ...(detailRes.body as Record<string, any>) };
        }
      } catch {
        // Fall back to search summary record
      }
    }
    return item;
  });

  let normalizedBookings = [...hydratedHead, ...tailRaw]
    .filter((rec) => rec && typeof rec === 'object')
    .flatMap((rec) => normalizeBokunBookingRecord(rec as Record<string, any>));

  if (filterProductId) {
    normalizedBookings = normalizedBookings.filter(
      (b) => !b.bokunProductId || b.bokunProductId === filterProductId
    );
  }

  return {
    ok: true as const,
    upstreamStatus: lastUpstreamStatus,
    baseUrl,
    page,
    pageSize,
    pagesFetched,
    pullAll,
    total: Math.max(totalHits, normalizedBookings.length),
    bookings: normalizedBookings
  };
}

function parseBookingFilterParams(body: any) {
  const page = Math.min(50, Math.max(1, Number(body?.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Number(body?.pageSize) || 50));
  const pullAll = body?.pullAll === true;
  const dateRangeType: 'travel' | 'creation' = body?.dateRangeType === 'travel' ? 'travel' : 'creation';
  const from = isValidIsoDateOnly(body?.from) ? body.from.trim() : undefined;
  const to = isValidIsoDateOnly(body?.to) ? body.to.trim() : undefined;
  const filterProductId =
    typeof body?.productId === 'string' && /^\d+$/.test(body.productId.trim())
      ? body.productId.trim()
      : undefined;
  const enrichDetails = body?.enrichDetails !== false;

  const allowedStatuses = new Set([
    'CONFIRMED',
    'ARRIVED',
    'CHECKED_IN',
    'NO_SHOW',
    'CANCELLED',
    'COMPLETED'
  ]);
  const statuses = Array.isArray(body?.statuses)
    ? body.statuses
        .map((s: unknown) => String(s || '').trim().toUpperCase())
        .filter((s: string) => allowedStatuses.has(s))
    : undefined;

  return {
    page,
    pageSize,
    pullAll,
    dateRangeType,
    from,
    to,
    filterProductId,
    enrichDetails,
    statuses
  };
}

// Dynamic Bókun Pull: Products (POST /activity.json/search + optional pagination & detail hydration)
app.post('/api/bokun/pull/products', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl);
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const page = Math.min(50, Math.max(1, Number(req.body?.page) || 1));
  const pageSize = Math.min(100, Math.max(1, Number(req.body?.pageSize) || 50));
  const pullAll = req.body?.pullAll === true;
  const textFilter =
    typeof req.body?.textFilter === 'string' && req.body.textFilter.trim()
      ? req.body.textFilter.trim().slice(0, 120)
      : undefined;
  const includeDetails = req.body?.includeDetails !== false;

  try {
    const result = await executeBokunProductPull({
      baseUrl: allowedBaseUrl,
      page,
      pageSize,
      pullAll,
      textFilter,
      includeDetails
    });
    if (!result.ok) {
      return res.status(result.statusCode).json(result);
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to pull products from Bókun API.'
    });
  }
});

// Dynamic Bókun Pull: Bookings (POST /booking.json/booking-search + optional pagination & detail hydration)
app.post('/api/bokun/pull/bookings', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl);
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const filters = parseBookingFilterParams(req.body);

  try {
    const result = await executeBokunBookingPull({
      baseUrl: allowedBaseUrl,
      ...filters
    });
    if (!result.ok) {
      return res.status(result.statusCode).json(result);
    }
    return res.json(result);
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to pull bookings from Bókun API.'
    });
  }
});

// Dynamic Bókun Pull All: Fetches all products and all bookings across all pages in one request
app.post('/api/bokun/pull/all', requireSuperAdmin, async (req: Request, res: Response) => {
  const allowedBaseUrl = resolveAllowedBokunBaseUrl(req.body?.baseUrl);
  if (!allowedBaseUrl) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid Bókun base URL. Only https://api.bokun.io or https://api.bokuntest.com are allowed.'
    });
  }

  const textFilter =
    typeof req.body?.textFilter === 'string' && req.body.textFilter.trim()
      ? req.body.textFilter.trim().slice(0, 120)
      : undefined;
  const bookingFilters = parseBookingFilterParams({
    ...req.body,
    page: 1,
    pageSize: Math.min(100, Math.max(20, Number(req.body?.pageSize) || 50)),
    pullAll: true
  });

  try {
    const [prodResult, bookResult] = await Promise.all([
      executeBokunProductPull({
        baseUrl: allowedBaseUrl,
        page: 1,
        pageSize: bookingFilters.pageSize,
        pullAll: true,
        textFilter,
        includeDetails: req.body?.includeDetails !== false
      }),
      executeBokunBookingPull({
        baseUrl: allowedBaseUrl,
        ...bookingFilters,
        pullAll: true
      })
    ]);

    if (!prodResult.ok) {
      return res.status(prodResult.statusCode).json(prodResult);
    }
    if (!bookResult.ok) {
      return res.status(bookResult.statusCode).json(bookResult);
    }

    return res.json({
      ok: true,
      baseUrl: allowedBaseUrl,
      totalProducts: prodResult.total,
      totalBookings: bookResult.total,
      productsPagesFetched: prodResult.pagesFetched,
      bookingsPagesFetched: bookResult.pagesFetched,
      products: prodResult.products,
      bookings: bookResult.bookings
    });
  } catch (err: any) {
    return res.status(502).json({
      ok: false,
      error: err?.message || 'Failed to pull full catalog and bookings from Bókun API.'
    });
  }
});

// ---------------------------------------------------------------------------
// MULTI-OTA CREDENTIAL VAULT, SSRF-SAFE LIVE PULLS, WEBHOOKS & AUTO-SYNC WORKER
// ---------------------------------------------------------------------------

function isPrivateOrReservedIpAddress(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (clean === '::1' || clean === '::' || clean.startsWith('fe80:') || clean.startsWith('fc') || clean.startsWith('fd')) {
    return true;
  }
  const v4Mapped = clean.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  const ipv4 = v4Mapped ? v4Mapped[1] : clean;
  if (net.isIPv4(ipv4)) {
    const parts = ipv4.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  return net.isIP(clean) === 6 ? true : false;
}

async function validateSafeExternalHttpsUrlAsync(rawUrl: unknown): Promise<{ ok: true; url: URL } | { ok: false; error: string }> {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Endpoint URL is required.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { ok: false, error: 'Invalid endpoint URL format.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS portal endpoints are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Embedded URL credentials are not permitted.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    isPrivateOrReservedIpAddress(host)
  ) {
    return { ok: false, error: 'Private, loopback, or local hostnames are blocked.' };
  }

  // Allowlist exact Bókun hosts directly without requiring DNS pre-resolution
  if (ALLOWED_BOKUN_BASE_URLS.has(parsed.origin)) {
    return { ok: true, url: parsed };
  }

  try {
    const resolved = await dns.lookup(host, { all: true });
    for (const addr of resolved) {
      if (isPrivateOrReservedIpAddress(addr.address)) {
        return { ok: false, error: 'Endpoint resolves to a private or reserved network address.' };
      }
    }
  } catch {
    // Allow fetch to surface clean upstream connectivity/DNS error to caller
  }

  return { ok: true, url: parsed };
}

function sanitizeSafeRelativePath(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^https?:/i.test(trimmed) || trimmed.includes('..') || /\s/.test(trimmed)) {
    return fallback;
  }
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function resolveChannelIdFromSlug(rawKey: string): string {
  const clean = String(rawKey || '').trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!clean) return '';
  const aliasMap: Record<string, string> = {
    bokun: 'ota-bokun',
    'ota-bokun': 'ota-bokun',
    gyg: 'ota-gyg',
    getyourguide: 'ota-gyg',
    'ota-gyg': 'ota-gyg',
    viator: 'ota-viator',
    'ota-viator': 'ota-viator',
    klook: 'ota-klook',
    'ota-klook': 'ota-klook',
    tripcom: 'ota-tripcom',
    'trip.com': 'ota-tripcom',
    trip: 'ota-tripcom',
    'ota-tripcom': 'ota-tripcom',
    expedia: 'ota-expedia',
    'ota-expedia': 'ota-expedia'
  };
  if (aliasMap[clean]) return aliasMap[clean];
  if (otaVault.has(clean)) return clean;
  for (const entry of otaVault.values()) {
    if (entry.name.toLowerCase().replace(/[^a-z0-9]/g, '') === clean.replace(/[^a-z0-9]/g, '')) {
      return entry.channelId;
    }
  }
  return clean;
}

function getChannelWebhookSlug(channel: StoredOtaCredential): string {
  if (channel.channelId === 'ota-bokun') return 'bokun';
  if (channel.channelId === 'ota-gyg') return 'gyg';
  if (channel.channelId === 'ota-viator') return 'viator';
  if (channel.channelId === 'ota-klook') return 'klook';
  if (channel.channelId === 'ota-tripcom') return 'tripcom';
  if (channel.channelId === 'ota-expedia') return 'expedia';
  return channel.channelId;
}

function toSafeChannelStatusDto(entry: StoredOtaCredential) {
  const isBokun = entry.channelId === 'ota-bokun';
  const bokunCreds = isBokun ? getEffectiveBokunCredentials() : null;
  const configured = isBokun
    ? bokunCreds!.source !== 'none'
    : Boolean(entry.apiKey || entry.secretKey);
  const source: 'portal' | 'env' | 'none' = isBokun
    ? bokunCreds!.source
    : configured
    ? 'portal'
    : 'none';
  const previewKey = isBokun ? bokunCreds!.accessKey : entry.apiKey;

  return {
    channelId: entry.channelId,
    name: entry.name,
    partnerName: entry.partnerName || `${entry.name} Supplier Connect`,
    baseUrl: entry.baseUrl,
    productsPath: entry.productsPath || '/products',
    bookingsPath: entry.bookingsPath || '/bookings',
    configured,
    source,
    apiKeyPreview: previewKey ? maskBokunAccessKey(previewKey) : null,
    hasSecretKey: isBokun ? Boolean(bokunCreds!.secretKey) : Boolean(entry.secretKey),
    hasWebhookSecret: Boolean(entry.webhookSecret),
    octoConfigured: isBokun ? getEffectiveBokunOctoToken().source !== 'none' : undefined,
    octoSource: isBokun ? getEffectiveBokunOctoToken().source : undefined,
    octoTokenPreview: isBokun
      ? getEffectiveBokunOctoToken().token
        ? maskBokunAccessKey(getEffectiveBokunOctoToken().token)
        : null
      : undefined,
    supplierId: entry.supplierId,
    environment: entry.environment,
    commissionRate: entry.commissionRate,
    syncFrequency: entry.syncFrequency,
    autoSyncEnabled: entry.autoSyncEnabled,
    syncIntervalSec: entry.syncIntervalSec,
    status: entry.status,
    lastSyncAt: entry.lastSyncAt,
    lastPullStatus: entry.lastPullStatus || (configured ? 'Pending' : undefined),
    lastPullCount: entry.lastPullCount ?? 0,
    lastProductsCount: entry.lastProductsCount ?? 0,
    lastBookingsCount: entry.lastBookingsCount ?? 0,
    lastError: entry.lastError,
    needsCredentials: Boolean(entry.needsCredentials),
    latencyMs: entry.latencyMs ?? 0,
    webhookPath: `/api/ota/webhook/${getChannelWebhookSlug(entry)}`,
    updatedAt: entry.updatedAt
  };
}

interface OtaAutoSyncDeltaItem {
  revision: number;
  sourceChannelId: string;
  sourceChannelName: string;
  trigger: 'auto' | 'webhook' | 'manual';
  receivedAt: string;
  products: any[];
  bookings: any[];
}

interface OtaHandshakeLog {
  id: string;
  channelId: string;
  channelName: string;
  trigger: 'auto' | 'webhook' | 'manual';
  statusCode: number;
  ok: boolean;
  productsPulled: number;
  bookingsPulled: number;
  needsCredentials: boolean;
  latencyMs: number;
  message: string;
  timestamp: string;
}

let otaAutoSyncRevision = 0;
let otaAutoSyncLastRunAt: string | null = null;
let otaAutoSyncInFlight = false;
const otaDeltaQueue: OtaAutoSyncDeltaItem[] = [];
const knownProductDigests = new Map<string, string>();
const knownBookingDigests = new Map<string, string>();
const otaHandshakeLogs: OtaHandshakeLog[] = [];
const lastChannelAutoAttemptAt = new Map<string, number>();

function recordHandshakeLog(entry: Omit<OtaHandshakeLog, 'id' | 'timestamp'>) {
  otaHandshakeLogs.unshift({
    ...entry,
    id: `hs-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    timestamp: new Date().toISOString()
  });
  if (otaHandshakeLogs.length > 60) {
    otaHandshakeLogs.length = 60;
  }
}

function enqueueDeltaIfChanged(params: {
  channelId: string;
  channelName: string;
  trigger: 'auto' | 'webhook' | 'manual';
  products: any[];
  bookings: any[];
  forceEnqueueAll?: boolean;
}) {
  const newOrChangedProducts: any[] = [];
  const newOrChangedBookings: any[] = [];

  for (const prod of params.products) {
    const key = `${params.channelId}::${String(prod?.bokunProductId || prod?.externalId || prod?.title || '')}`;
    const digest = crypto.createHash('sha256').update(JSON.stringify(prod)).digest('hex');
    if (params.forceEnqueueAll || knownProductDigests.get(key) !== digest) {
      knownProductDigests.set(key, digest);
      newOrChangedProducts.push(prod);
    }
  }

  for (const booking of params.bookings) {
    const key = `${params.channelId}::${String(booking?.bokunBookingId || booking?.confirmationCode || '')}::${String(booking?.date || '')}`;
    const digest = crypto.createHash('sha256').update(JSON.stringify(booking)).digest('hex');
    if (params.forceEnqueueAll || knownBookingDigests.get(key) !== digest) {
      knownBookingDigests.set(key, digest);
      newOrChangedBookings.push(booking);
    }
  }

  if (newOrChangedProducts.length > 0 || newOrChangedBookings.length > 0) {
    otaAutoSyncRevision += 1;
    otaDeltaQueue.push({
      revision: otaAutoSyncRevision,
      sourceChannelId: params.channelId,
      sourceChannelName: params.channelName,
      trigger: params.trigger,
      receivedAt: new Date().toISOString(),
      products: newOrChangedProducts,
      bookings: newOrChangedBookings
    });
    if (otaDeltaQueue.length > 40) {
      otaDeltaQueue.shift();
    }
  }

  return {
    deltaProductsCount: newOrChangedProducts.length,
    deltaBookingsCount: newOrChangedBookings.length
  };
}

function normalizeGenericOtaProduct(item: Record<string, any>, channelName: string, idx: number) {
  const extId = String(
    item.bokunProductId || item.productId || item.activityId || item.id || `${channelName.toLowerCase()}-${idx + 1}`
  ).trim();
  const title =
    stripHtmlPlainText(item.title || item.name || item.productTitle || item.tourTitle) ||
    `${channelName} Experience #${extId}`;
  const priceAdult = Math.max(
    0,
    Math.round(Number(item.defaultAdultPrice ?? item.adultPrice ?? item.price ?? item.retailPrice ?? 0) || 0)
  );
  const priceKid = Math.max(
    0,
    Math.round(Number(item.defaultChildPrice ?? item.childPrice ?? item.kidPrice ?? priceAdult * 0.75) || 0)
  );
  return {
    bokunProductId: extId,
    externalId: extId,
    title,
    shortDescription:
      stripHtmlPlainText(item.shortDescription || item.summary || item.excerpt) ||
      `${title} synced from ${channelName}.`,
    fullOverview:
      stripHtmlPlainText(item.fullOverview || item.description) || `${title} imported from ${channelName} API.`,
    category: stripHtmlPlainText(item.category) || inferProductCategoryFromTitle(title),
    location: stripHtmlPlainText(item.location || item.city) || 'Dubai, UAE',
    duration: stripHtmlPlainText(item.duration) || '2 Hours',
    currency: typeof item.currency === 'string' && item.currency.trim() ? item.currency.trim().toUpperCase() : 'AED',
    defaultAdultPrice: priceAdult,
    defaultChildPrice: priceKid,
    defaultInfantPrice: 0,
    packages: Array.isArray(item.packages) && item.packages.length > 0
      ? item.packages
      : [
          {
            id: `${channelName.toLowerCase().replace(/[^a-z0-9]/g, '')}-pkg-${extId}`,
            name: stripHtmlPlainText(item.packageName || 'Standard') || 'Standard',
            deck: inferDeckFromPackageText(`${title} ${item.packageName || ''}`),
            pricing: { adult: priceAdult, kid: priceKid, infant: 0 }
          }
        ],
    startTimes: Array.isArray(item.startTimes) ? item.startTimes : [],
    imageUrl: sanitizeSafeHttpUrl(item.imageUrl || item.heroImage || item.image),
    gallery: Array.isArray(item.gallery)
      ? item.gallery.map((g: unknown) => sanitizeSafeHttpUrl(g)).filter(Boolean)
      : [],
    active: item.active !== false && item.status !== 'archived'
  };
}

function normalizeGenericOtaBooking(item: Record<string, any>, channelName: string, idx: number) {
  const ref = String(
    item.bokunBookingId ||
      item.confirmationCode ||
      item.bookingRef ||
      item.otaBookingRef ||
      item.reference ||
      item.orderId ||
      item.id ||
      `${channelName.slice(0, 3).toUpperCase()}-${Date.now()}-${idx + 1}`
  ).trim();
  const productTitle =
    stripHtmlPlainText(item.productTitle || item.tourTitle || item.activityTitle || item.title) ||
    `${channelName} Experience`;
  const packageName =
    stripHtmlPlainText(item.packageName || item.optionTitle || item.rateTitle || item.package) || 'Standard Package';
  const guestObj = item.customer && typeof item.customer === 'object' ? item.customer : {};
  const guestName =
    stripHtmlPlainText(item.guestName || guestObj.name || `${guestObj.firstName || ''} ${guestObj.lastName || ''}`) ||
    `${channelName} Guest`;
  const guestEmail =
    stripHtmlPlainText(item.guestEmail || guestObj.email) || `guest@${channelName.toLowerCase().replace(/[^a-z0-9]/g, '')}.ota`;
  const guestPhone = stripHtmlPlainText(item.guestPhone || guestObj.phone || guestObj.phoneNumber) || 'N/A';

  const rawPax = item.pax && typeof item.pax === 'object' ? item.pax : {};
  const adult = Math.max(0, Number(rawPax.adult ?? item.adults ?? item.adultCount ?? item.participants ?? 1) || 0);
  const kid = Math.max(0, Number(rawPax.kid ?? item.children ?? item.childCount ?? 0) || 0);
  const infant = Math.max(0, Number(rawPax.infant ?? item.infants ?? 0) || 0);
  const normalizedAdult = adult + kid + infant === 0 ? 1 : adult;

  const gross = Math.max(0, Math.round(Number(item.totalPrice ?? item.grossAmountAED ?? item.amount ?? 0) || 0));
  const net = Math.max(0, Math.round(Number(item.netPrice ?? item.netAmountAED ?? item.netPayout ?? gross) || 0));

  return {
    bokunBookingId: ref,
    masterBookingId: ref,
    confirmationCode: ref,
    bokunProductId: item.productId ? String(item.productId) : undefined,
    productTitle,
    packageName,
    deck: inferDeckFromPackageText(`${productTitle} ${packageName} ${item.deck || ''}`),
    channel: channelName,
    date: extractIsoDateOnly(item.date || item.travelDate || item.departureDate || item.startDate),
    timeSlot: stripHtmlPlainText(item.timeSlot || item.startTime || item.departureTime) || 'TBD',
    pax: { adult: normalizedAdult, kid, infant },
    totalGuests: Math.max(1, normalizedAdult + kid + infant),
    customer: {
      name: guestName,
      email: guestEmail,
      phone: guestPhone,
      hotelPickup: stripHtmlPlainText(item.hotelPickup || guestObj.hotelPickup) || undefined,
      hotelDropoff: stripHtmlPlainText(item.hotelDropoff || guestObj.hotelDropoff) || undefined,
      specialRequests: stripHtmlPlainText(item.specialRequests || item.notes) || undefined
    },
    totalPrice: gross,
    commissionAmount: Math.max(0, gross - net),
    netPrice: net,
    currency: typeof item.currency === 'string' && item.currency.trim() ? item.currency.trim().toUpperCase() : 'AED',
    paymentStatus: 'Paid Online' as const,
    manifestStatus: mapBokunBookingStatusToManifest(item.status || item.manifestStatus),
    createdAt: extractIsoDateOnly(item.createdAt || item.creationDate)
  };
}

function extractPayloadArray(data: any, keys: string[]): any[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  for (const k of keys) {
    if (Array.isArray(data[k])) return data[k];
  }
  if (data.data && typeof data.data === 'object') {
    if (Array.isArray(data.data)) return data.data;
    for (const k of keys) {
      if (Array.isArray(data.data[k])) return data.data[k];
    }
  }
  return [];
}

async function pullSingleOtaChannel(
  channelId: string,
  opts: {
    trigger?: 'auto' | 'webhook' | 'manual';
    from?: string;
    to?: string;
    dateRangeType?: 'travel' | 'creation';
  } = {}
): Promise<{
  ok: boolean;
  channelId: string;
  channelName: string;
  needsCredentials: boolean;
  statusCode: number;
  latencyMs: number;
  products: any[];
  bookings: any[];
  error?: string;
}> {
  const trigger = opts.trigger || 'manual';
  const entry = otaVault.get(channelId);
  const channelName = entry?.name || channelId;
  const startedAt = Date.now();

  if (!entry) {
    return {
      ok: false,
      channelId,
      channelName,
      needsCredentials: true,
      statusCode: 404,
      latencyMs: 0,
      products: [],
      bookings: [],
      error: `Channel ${channelId} is not registered in the portal vault.`
    };
  }

  // Dedicated real signed Bókun REST integration
  if (channelId === 'ota-bokun') {
    const creds = getEffectiveBokunCredentials();
    const bokunBaseUrl = getEffectiveBokunBaseUrl();

    if (creds.source === 'none') {
      entry.lastPullStatus = 'Failed';
      entry.needsCredentials = true;
      entry.lastError = 'Bókun API credentials are not stored yet. Enter Access Key and Secret Key to pull products and bookings.';
      saveOtaVaultToDisk();
      recordHandshakeLog({
        channelId,
        channelName,
        trigger,
        statusCode: 503,
        ok: false,
        productsPulled: 0,
        bookingsPulled: 0,
        needsCredentials: true,
        latencyMs: 0,
        message: entry.lastError
      });
      return {
        ok: false,
        channelId,
        channelName,
        needsCredentials: true,
        statusCode: 503,
        latencyMs: 0,
        products: [],
        bookings: [],
        error: entry.lastError
      };
    }

    try {
      const defaultFrom =
        opts.from ||
        new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const defaultTo = opts.to || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      const [prodResult, bookResult] = await Promise.all([
        executeBokunProductPull({
          baseUrl: bokunBaseUrl,
          page: 1,
          pageSize: 50,
          pullAll: true,
          includeDetails: true
        }),
        executeBokunBookingPull({
          baseUrl: bokunBaseUrl,
          page: 1,
          pageSize: 50,
          pullAll: true,
          dateRangeType: opts.dateRangeType || 'creation',
          from: opts.from !== undefined ? opts.from : trigger === 'auto' ? defaultFrom : undefined,
          to: opts.to !== undefined ? opts.to : trigger === 'auto' ? defaultTo : undefined,
          enrichDetails: true
        })
      ]);

      const latencyMs = Date.now() - startedAt;

      if (!prodResult.ok || !bookResult.ok) {
        const failed = !prodResult.ok ? prodResult : bookResult;
        const upstream = (failed as any).upstreamStatus || (failed as any).statusCode || 502;
        const authFailed = upstream === 401 || upstream === 403 || (failed as any).statusCode === 503;
        const errMsg = (failed as any).error || `Bókun pull failed (HTTP ${upstream}).`;

        entry.lastPullStatus = 'Failed';
        entry.needsCredentials = authFailed;
        entry.lastError = errMsg;
        entry.latencyMs = latencyMs;
        if (authFailed) entry.status = 'Degraded';
        saveOtaVaultToDisk();

        recordHandshakeLog({
          channelId,
          channelName,
          trigger,
          statusCode: upstream,
          ok: false,
          productsPulled: 0,
          bookingsPulled: 0,
          needsCredentials: authFailed,
          latencyMs,
          message: errMsg
        });

        return {
          ok: false,
          channelId,
          channelName,
          needsCredentials: authFailed,
          statusCode: upstream,
          latencyMs,
          products: [],
          bookings: [],
          error: errMsg
        };
      }

      const products = prodResult.products || [];
      const bookings = bookResult.bookings || [];
      entry.status = 'Operational';
      entry.lastSyncAt = new Date().toISOString();
      entry.lastPullStatus = 'Success';
      entry.lastPullCount = bookings.length;
      entry.lastProductsCount = products.length;
      entry.lastBookingsCount = bookings.length;
      entry.needsCredentials = false;
      entry.lastError = undefined;
      entry.latencyMs = latencyMs;
      saveOtaVaultToDisk();

      enqueueDeltaIfChanged({
        channelId,
        channelName,
        trigger,
        products,
        bookings
      });

      recordHandshakeLog({
        channelId,
        channelName,
        trigger,
        statusCode: 200,
        ok: true,
        productsPulled: products.length,
        bookingsPulled: bookings.length,
        needsCredentials: false,
        latencyMs,
        message: `Pulled ${products.length} products and ${bookings.length} bookings from ${bokunBaseUrl}`
      });

      return {
        ok: true,
        channelId,
        channelName,
        needsCredentials: false,
        statusCode: 200,
        latencyMs,
        products,
        bookings
      };
    } catch (err: any) {
      const latencyMs = Date.now() - startedAt;
      const errMsg = err?.message || 'Network error connecting to Bókun REST API.';
      entry.lastPullStatus = 'Failed';
      entry.lastError = errMsg;
      entry.latencyMs = latencyMs;
      saveOtaVaultToDisk();
      recordHandshakeLog({
        channelId,
        channelName,
        trigger,
        statusCode: 502,
        ok: false,
        productsPulled: 0,
        bookingsPulled: 0,
        needsCredentials: false,
        latencyMs,
        message: errMsg
      });
      return {
        ok: false,
        channelId,
        channelName,
        needsCredentials: false,
        statusCode: 502,
        latencyMs,
        products: [],
        bookings: [],
        error: errMsg
      };
    }
  }

  // External OTA Portals (GetYourGuide, Viator, Klook, Trip.com, Expedia, Custom)
  if (!entry.apiKey && !entry.secretKey) {
    const errMsg = `No API credentials stored for ${entry.name}. Provide API credentials to pull products & bookings.`;
    entry.lastPullStatus = 'Failed';
    entry.needsCredentials = true;
    entry.lastError = errMsg;
    saveOtaVaultToDisk();
    recordHandshakeLog({
      channelId,
      channelName: entry.name,
      trigger,
      statusCode: 401,
      ok: false,
      productsPulled: 0,
      bookingsPulled: 0,
      needsCredentials: true,
      latencyMs: 0,
      message: errMsg
    });
    return {
      ok: false,
      channelId,
      channelName: entry.name,
      needsCredentials: true,
      statusCode: 401,
      latencyMs: 0,
      products: [],
      bookings: [],
      error: errMsg
    };
  }

  const urlCheck = await validateSafeExternalHttpsUrlAsync(entry.baseUrl);
  if (!urlCheck.ok) {
    entry.lastPullStatus = 'Failed';
    entry.needsCredentials = true;
    entry.lastError = urlCheck.error;
    saveOtaVaultToDisk();
    return {
      ok: false,
      channelId,
      channelName: entry.name,
      needsCredentials: true,
      statusCode: 400,
      latencyMs: 0,
      products: [],
      bookings: [],
      error: urlCheck.error
    };
  }

  const baseRoot = urlCheck.url.toString().replace(/\/+$/, '');
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'X-Supplier-ID': entry.supplierId || 'CEL-DXB-9842'
  };
  if (entry.apiKey) {
    headers['Authorization'] = `Bearer ${entry.apiKey}`;
    headers['X-API-Key'] = entry.apiKey;
  }
  if (entry.secretKey) {
    headers['X-API-Secret'] = entry.secretKey;
  }

  try {
    const bookingsEndpoint = entry.bookingsPath
      ? `${baseRoot}${sanitizeSafeRelativePath(entry.bookingsPath, '/bookings')}`
      : baseRoot;
    const productsEndpoint = entry.productsPath
      ? `${baseRoot}${sanitizeSafeRelativePath(entry.productsPath, '/products')}`
      : baseRoot;

    const [bookRes, prodRes] = await Promise.all([
      fetch(bookingsEndpoint, { method: 'GET', headers, signal: AbortSignal.timeout(12000) }),
      productsEndpoint !== bookingsEndpoint
        ? fetch(productsEndpoint, { method: 'GET', headers, signal: AbortSignal.timeout(12000) })
        : Promise.resolve(null)
    ]);

    const latencyMs = Date.now() - startedAt;

    if (!bookRes.ok) {
      const authOrConfigMissing = bookRes.status === 401 || bookRes.status === 403 || bookRes.status === 404;
      const errMsg = `${entry.name} pull endpoint returned HTTP ${bookRes.status} ${bookRes.statusText || ''}. ${
        authOrConfigMissing ? 'Verify API key, supplier ID, or portal endpoint URL.' : ''
      }`.trim();

      entry.lastPullStatus = 'Failed';
      entry.needsCredentials = authOrConfigMissing;
      entry.lastError = errMsg;
      entry.latencyMs = latencyMs;
      if (authOrConfigMissing) entry.status = 'Degraded';
      saveOtaVaultToDisk();

      recordHandshakeLog({
        channelId,
        channelName: entry.name,
        trigger,
        statusCode: bookRes.status,
        ok: false,
        productsPulled: 0,
        bookingsPulled: 0,
        needsCredentials: authOrConfigMissing,
        latencyMs,
        message: errMsg
      });

      return {
        ok: false,
        channelId,
        channelName: entry.name,
        needsCredentials: authOrConfigMissing,
        statusCode: bookRes.status,
        latencyMs,
        products: [],
        bookings: [],
        error: errMsg
      };
    }

    const bookJson = await bookRes.json().catch(() => null);
    const prodJson = prodRes && prodRes.ok ? await prodRes.json().catch(() => null) : null;

    const rawBookings = extractPayloadArray(bookJson, ['bookings', 'reservations', 'orders', 'items', 'results']);
    const rawProducts = extractPayloadArray(prodJson || bookJson, ['products', 'activities', 'tours', 'catalog']);

    const normalizedProducts = rawProducts
      .filter((it) => it && typeof it === 'object')
      .map((it, idx) => normalizeGenericOtaProduct(it as Record<string, any>, entry.name, idx));
    const normalizedBookings = rawBookings
      .filter((it) => it && typeof it === 'object')
      .map((it, idx) => normalizeGenericOtaBooking(it as Record<string, any>, entry.name, idx));

    entry.status = 'Operational';
    entry.lastSyncAt = new Date().toISOString();
    entry.lastPullStatus = 'Success';
    entry.lastPullCount = normalizedBookings.length;
    entry.lastProductsCount = normalizedProducts.length;
    entry.lastBookingsCount = normalizedBookings.length;
    entry.needsCredentials = false;
    entry.lastError = undefined;
    entry.latencyMs = latencyMs;
    saveOtaVaultToDisk();

    enqueueDeltaIfChanged({
      channelId,
      channelName: entry.name,
      trigger,
      products: normalizedProducts,
      bookings: normalizedBookings
    });

    recordHandshakeLog({
      channelId,
      channelName: entry.name,
      trigger,
      statusCode: bookRes.status,
      ok: true,
      productsPulled: normalizedProducts.length,
      bookingsPulled: normalizedBookings.length,
      needsCredentials: false,
      latencyMs,
      message: `Pulled ${normalizedProducts.length} products and ${normalizedBookings.length} bookings from ${entry.name}`
    });

    return {
      ok: true,
      channelId,
      channelName: entry.name,
      needsCredentials: false,
      statusCode: bookRes.status,
      latencyMs,
      products: normalizedProducts,
      bookings: normalizedBookings
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startedAt;
    const errMsg = `${entry.name} API unreachable: ${err?.message || 'Connection failed'}. Check stored endpoint or API credentials.`;
    entry.lastPullStatus = 'Failed';
    entry.needsCredentials = true;
    entry.lastError = errMsg;
    entry.latencyMs = latencyMs;
    entry.status = 'Degraded';
    saveOtaVaultToDisk();

    recordHandshakeLog({
      channelId,
      channelName: entry.name,
      trigger,
      statusCode: 502,
      ok: false,
      productsPulled: 0,
      bookingsPulled: 0,
      needsCredentials: true,
      latencyMs,
      message: errMsg
    });

    return {
      ok: false,
      channelId,
      channelName: entry.name,
      needsCredentials: true,
      statusCode: 502,
      latencyMs,
      products: [],
      bookings: [],
      error: errMsg
    };
  }
}

async function pullAllEnabledOtaChannels(trigger: 'auto' | 'manual' = 'manual') {
  const results: Array<Awaited<ReturnType<typeof pullSingleOtaChannel>>> = [];
  const aggregatedProducts: any[] = [];
  const aggregatedBookings: any[] = [];

  for (const entry of otaVault.values()) {
    if (entry.status === 'Paused') continue;
    if (trigger === 'auto' && entry.autoSyncEnabled === false) continue;

    // On automatic background ticks, only hit portals that already have credentials configured
    // (or Bókun if configured in vault/env), avoiding spamming unconfigured external URLs
    const isBokun = entry.channelId === 'ota-bokun';
    const hasCreds = isBokun
      ? getEffectiveBokunCredentials().source !== 'none'
      : Boolean(entry.apiKey || entry.secretKey);

    if (trigger === 'auto') {
      if (!hasCreds) continue;
      const lastAttempt = lastChannelAutoAttemptAt.get(entry.channelId) || 0;
      const intervalMs = Math.max(30, entry.syncIntervalSec || 60) * 1000;
      if (Date.now() - lastAttempt < intervalMs) continue;
      lastChannelAutoAttemptAt.set(entry.channelId, Date.now());
    }

    const r = await pullSingleOtaChannel(entry.channelId, { trigger });
    results.push(r);
    if (r.ok) {
      aggregatedProducts.push(...r.products);
      aggregatedBookings.push(...r.bookings);
    }
  }

  return {
    results,
    products: aggregatedProducts,
    bookings: aggregatedBookings,
    failedChannels: results
      .filter((r) => !r.ok)
      .map((r) => ({
        channelId: r.channelId,
        channelName: r.channelName,
        needsCredentials: r.needsCredentials,
        statusCode: r.statusCode,
        error: r.error
      }))
  };
}

// Get masked credential & sync status for all OTA portals
app.get('/api/ota/credentials/status', requireSuperAdmin, (_req: Request, res: Response) => {
  const channels = Array.from(otaVault.values()).map(toSafeChannelStatusDto);
  return res.json({
    ok: true,
    channels,
    revision: otaAutoSyncRevision,
    lastAutoPullAt: otaAutoSyncLastRunAt,
    logs: otaHandshakeLogs.slice(0, 30)
  });
});

// Store / update credentials for a portal (syncs Bókun cleanly into effective Bókun vault + session)
app.post('/api/ota/credentials/:channelId', requireSuperAdmin, async (req: Request, res: Response) => {
  const channelId = String(req.params.channelId || '').trim();
  if (!/^[a-zA-Z0-9_-]{2,64}$/.test(channelId)) {
    return res.status(400).json({ ok: false, error: 'Invalid OTA channel identifier.' });
  }

  const prev = otaVault.get(channelId);
  const rawName = typeof req.body?.name === 'string' && req.body.name.trim()
    ? req.body.name.trim().slice(0, 80)
    : prev?.name || channelId;
  const isBokun = channelId === 'ota-bokun' || rawName.toLowerCase() === 'bokun';

  let validatedBaseUrl = prev?.baseUrl || (isBokun ? 'https://api.bokun.io' : '');
  const incomingEndpoint =
    typeof req.body?.endpoint === 'string'
      ? req.body.endpoint.trim()
      : typeof req.body?.baseUrl === 'string'
      ? req.body.baseUrl.trim()
      : '';

  if (incomingEndpoint) {
    if (isBokun) {
      const bokunUrl = resolveAllowedBokunBaseUrl(incomingEndpoint);
      if (!bokunUrl) {
        return res.status(400).json({
          ok: false,
          error: 'For Bókun, endpoint must be https://api.bokun.io or https://api.bokuntest.com.'
        });
      }
      validatedBaseUrl = bokunUrl;
    } else {
      const urlCheck = await validateSafeExternalHttpsUrlAsync(incomingEndpoint);
      if (!urlCheck.ok) {
        return res.status(400).json({ ok: false, error: urlCheck.error });
      }
      validatedBaseUrl = urlCheck.url.toString().replace(/\/+$/, '');
    }
  } else if (!validatedBaseUrl) {
    return res.status(400).json({ ok: false, error: 'HTTPS endpoint URL is required.' });
  }

  const incomingApiKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim() : '';
  const incomingSecretKey = typeof req.body?.secretKey === 'string' ? req.body.secretKey.trim() : '';
  const incomingOctoToken = typeof req.body?.octoToken === 'string' ? req.body.octoToken.trim() : '';
  const incomingWebhookSecret = typeof req.body?.webhookSecret === 'string' ? req.body.webhookSecret.trim() : '';

  const nextApiKey = !isMaskedPreviewInput(incomingApiKey) ? incomingApiKey : prev?.apiKey || '';
  const nextSecretKey = !isMaskedPreviewInput(incomingSecretKey) ? incomingSecretKey : prev?.secretKey || '';
  const nextOctoToken =
    isBokun && incomingOctoToken && !isMaskedPreviewInput(incomingOctoToken)
      ? incomingOctoToken
      : prev?.octoToken || '';
  const nextWebhookSecret = !isMaskedPreviewInput(incomingWebhookSecret)
    ? incomingWebhookSecret
    : prev?.webhookSecret || '';

  const nextEntry: StoredOtaCredential = {
    channelId,
    name: rawName,
    partnerName:
      typeof req.body?.partnerName === 'string' && req.body.partnerName.trim()
        ? req.body.partnerName.trim().slice(0, 120)
        : prev?.partnerName || `${rawName} Supplier Connect`,
    baseUrl: validatedBaseUrl,
    productsPath: sanitizeSafeRelativePath(req.body?.productsPath, prev?.productsPath || '/products'),
    bookingsPath: sanitizeSafeRelativePath(req.body?.bookingsPath, prev?.bookingsPath || '/bookings'),
    apiKey: nextApiKey,
    secretKey: nextSecretKey,
    octoToken: nextOctoToken,
    webhookSecret: nextWebhookSecret,
    supplierId:
      typeof req.body?.supplierId === 'string' && req.body.supplierId.trim()
        ? req.body.supplierId.trim().slice(0, 64)
        : prev?.supplierId || 'CEL-DXB-9842',
    environment:
      req.body?.environment === 'Sandbox' || validatedBaseUrl === 'https://api.bokuntest.com'
        ? 'Sandbox'
        : 'Production',
    commissionRate:
      typeof req.body?.commissionRate === 'string' && req.body.commissionRate.trim()
        ? req.body.commissionRate.trim().slice(0, 16)
        : prev?.commissionRate || '20%',
    syncFrequency:
      req.body?.syncFrequency === 'Every 5 Mins' ||
      req.body?.syncFrequency === 'Hourly' ||
      req.body?.syncFrequency === 'Manual'
        ? req.body.syncFrequency
        : 'Real-time Webhook',
    autoSyncEnabled: req.body?.autoSyncEnabled !== undefined ? Boolean(req.body.autoSyncEnabled) : (prev?.autoSyncEnabled ?? true),
    syncIntervalSec: Math.min(3600, Math.max(30, Number(req.body?.syncIntervalSec) || prev?.syncIntervalSec || 60)),
    status:
      req.body?.status === 'Paused' || req.body?.status === 'Degraded' || req.body?.status === 'Syncing'
        ? req.body.status
        : 'Operational',
    lastSyncAt: prev?.lastSyncAt,
    lastPullStatus: prev?.lastPullStatus,
    lastPullCount: prev?.lastPullCount,
    lastProductsCount: prev?.lastProductsCount,
    lastBookingsCount: prev?.lastBookingsCount,
    lastError: undefined,
    needsCredentials: false,
    latencyMs: prev?.latencyMs ?? 0,
    updatedAt: new Date().toISOString()
  };

  otaVault.set(channelId, nextEntry);
  if (isBokun && nextApiKey && nextSecretKey) {
    sessionBokunCredentials = { accessKey: nextApiKey, secretKey: nextSecretKey };
  }
  saveOtaVaultToDisk();

  return res.json({
    ok: true,
    channel: toSafeChannelStatusDto(nextEntry)
  });
});

// Remove stored credentials for a portal
app.delete('/api/ota/credentials/:channelId', requireSuperAdmin, (req: Request, res: Response) => {
  const channelId = String(req.params.channelId || '').trim();
  const prev = otaVault.get(channelId);
  if (!prev) {
    return res.status(404).json({ ok: false, error: 'Channel not found.' });
  }
  if (channelId === 'ota-bokun') {
    sessionBokunCredentials = null;
  }
  const isDefault = DEFAULT_VAULT_CHANNELS.some((d) => d.channelId === channelId);
  if (isDefault) {
    otaVault.set(channelId, {
      ...prev,
      apiKey: '',
      secretKey: '',
      webhookSecret: '',
      lastError: undefined,
      needsCredentials: false,
      updatedAt: new Date().toISOString()
    });
  } else {
    otaVault.delete(channelId);
  }
  saveOtaVaultToDisk();
  return res.json({ ok: true, channelId });
});

// Pull products & bookings for a specific portal (returns needsCredentials: true if auth fails/missing)
app.post('/api/ota/pull/:channelId', requireSuperAdmin, async (req: Request, res: Response) => {
  const channelId = resolveChannelIdFromSlug(req.params.channelId);
  const result = await pullSingleOtaChannel(channelId, {
    trigger: 'manual',
    from: isValidIsoDateOnly(req.body?.from) ? req.body.from : undefined,
    to: isValidIsoDateOnly(req.body?.to) ? req.body.to : undefined,
    dateRangeType: req.body?.dateRangeType === 'travel' ? 'travel' : 'creation'
  });

  const entry = otaVault.get(channelId);
  return res.status(result.ok ? 200 : result.statusCode || 502).json({
    ...result,
    channel: entry ? toSafeChannelStatusDto(entry) : undefined
  });
});

// Pull across all enabled portals in the vault
app.post('/api/ota/pull-all', requireSuperAdmin, async (_req: Request, res: Response) => {
  const summary = await pullAllEnabledOtaChannels('manual');
  return res.json({
    ok: true,
    syncedAt: new Date().toISOString(),
    revision: otaAutoSyncRevision,
    products: summary.products,
    bookings: summary.bookings,
    results: summary.results.map((r) => ({
      channelId: r.channelId,
      channelName: r.channelName,
      ok: r.ok,
      needsCredentials: r.needsCredentials,
      statusCode: r.statusCode,
      latencyMs: r.latencyMs,
      productsCount: r.products.length,
      bookingsCount: r.bookings.length,
      error: r.error
    })),
    failedChannels: summary.failedChannels,
    channels: Array.from(otaVault.values()).map(toSafeChannelStatusDto)
  });
});

// Real /api/ota/sync handler (Super Admin protected; replaces old static mock endpoint)
app.post('/api/ota/sync', requireSuperAdmin, async (_req: Request, res: Response) => {
  const summary = await pullAllEnabledOtaChannels('manual');
  return res.json({
    success: true,
    syncedAt: new Date().toISOString(),
    channelsConnected: otaVault.size,
    newBookingsFetched: summary.bookings.length,
    newProductsFetched: summary.products.length,
    products: summary.products,
    bookings: summary.bookings,
    failedChannels: summary.failedChannels,
    channels: Array.from(otaVault.values()).map(toSafeChannelStatusDto)
  });
});

// Incremental Auto-Sync State for Super Admin Dashboard Polling
app.get('/api/ota/auto-sync/state', requireSuperAdmin, (req: Request, res: Response) => {
  const sinceRevision = Math.max(0, Number(req.query.sinceRevision) || 0);
  const deltas = otaDeltaQueue.filter((d) => d.revision > sinceRevision);
  const pendingProducts = deltas.flatMap((d) => d.products);
  const pendingBookings = deltas.flatMap((d) => d.bookings);
  const channels = Array.from(otaVault.values()).map(toSafeChannelStatusDto);
  const failedChannels = channels
    .filter((c) => c.needsCredentials)
    .map((c) => ({
      channelId: c.channelId,
      channelName: c.name,
      error: c.lastError || `Credentials required to pull from ${c.name}.`,
      needsCredentials: true
    }));

  return res.json({
    ok: true,
    revision: otaAutoSyncRevision,
    lastAutoPullAt: otaAutoSyncLastRunAt,
    isPulling: otaAutoSyncInFlight,
    pendingProducts,
    pendingBookings,
    deltasCount: deltas.length,
    channels,
    failedChannels,
    logs: otaHandshakeLogs.slice(0, 30)
  });
});

// Live Webhook Verification & Intake (supports Bókun, GYG, Viator, Klook, Trip.com, Expedia, custom OTAs)
app.get('/api/ota/webhook/:channelKey', (req: Request, res: Response) => {
  const channelId = resolveChannelIdFromSlug(req.params.channelKey);
  const entry = otaVault.get(channelId);
  const challenge = typeof req.query.challenge === 'string' ? req.query.challenge : undefined;
  if (challenge) {
    return res.status(200).send(challenge);
  }
  return res.json({
    ok: true,
    channelId: channelId || req.params.channelKey,
    channelName: entry?.name || req.params.channelKey,
    ready: true
  });
});

app.post('/api/ota/webhook/:channelKey', (req: Request, res: Response) => {
  const channelId = resolveChannelIdFromSlug(req.params.channelKey);
  const entry = otaVault.get(channelId);
  const channelName = entry?.name || req.params.channelKey;

  // Verify webhook secret when configured on that portal
  if (entry?.webhookSecret) {
    const headerSecret = String(req.headers['x-webhook-secret'] || '').trim();
    const headerSig256 = String(req.headers['x-hub-signature-256'] || '').trim();
    let authorized = false;

    if (headerSecret && verifyConstantTimeString(headerSecret, entry.webhookSecret)) {
      authorized = true;
    } else if (headerSig256) {
      const expectedSig =
        'sha256=' +
        crypto
          .createHmac('sha256', entry.webhookSecret)
          .update(JSON.stringify(req.body || {}), 'utf8')
          .digest('hex');
      if (verifyConstantTimeString(headerSig256, expectedSig)) {
        authorized = true;
      }
    }

    if (!authorized) {
      recordHandshakeLog({
        channelId: channelId || req.params.channelKey,
        channelName,
        trigger: 'webhook',
        statusCode: 401,
        ok: false,
        productsPulled: 0,
        bookingsPulled: 0,
        needsCredentials: false,
        latencyMs: 0,
        message: 'Rejected inbound webhook due to invalid webhook secret/signature.'
      });
      return res.status(401).json({ ok: false, error: 'Invalid webhook signature.' });
    }
  }

  const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, any>) : {};
  const inlineProducts = extractPayloadArray(body, ['products', 'activities']).map((p, idx) =>
    normalizeGenericOtaProduct(p, channelName, idx)
  );
  const inlineBookings = extractPayloadArray(body, ['bookings', 'reservations', 'orders']).map((b, idx) =>
    normalizeGenericOtaBooking(b, channelName, idx)
  );

  // Support single-event payloads (e.g. { event: 'booking.created', booking: {...} })
  if (inlineProducts.length === 0 && body.product && typeof body.product === 'object') {
    inlineProducts.push(normalizeGenericOtaProduct(body.product, channelName, 0));
  }
  if (inlineBookings.length === 0 && body.booking && typeof body.booking === 'object') {
    inlineBookings.push(normalizeGenericOtaBooking(body.booking, channelName, 0));
  }

  if (inlineProducts.length > 0 || inlineBookings.length > 0) {
    enqueueDeltaIfChanged({
      channelId: channelId || req.params.channelKey,
      channelName,
      trigger: 'webhook',
      products: inlineProducts,
      bookings: inlineBookings
    });
  }

  recordHandshakeLog({
    channelId: channelId || req.params.channelKey,
    channelName,
    trigger: 'webhook',
    statusCode: 200,
    ok: true,
    productsPulled: inlineProducts.length,
    bookingsPulled: inlineBookings.length,
    needsCredentials: false,
    latencyMs: 1,
    message: `Webhook notification received from ${channelName}; queueing live pull.`
  });

  // Trigger an immediate live pull in background when portal exists in vault
  if (entry) {
    void pullSingleOtaChannel(entry.channelId, { trigger: 'webhook' });
  }

  return res.json({
    ok: true,
    receivedAt: new Date().toISOString(),
    channelId: channelId || req.params.channelKey,
    queuedInlineProducts: inlineProducts.length,
    queuedInlineBookings: inlineBookings.length
  });
});

async function runOtaAutoSyncTick() {
  if (otaAutoSyncInFlight) return;
  otaAutoSyncInFlight = true;
  try {
    await pullAllEnabledOtaChannels('auto');
    otaAutoSyncLastRunAt = new Date().toISOString();
  } catch (err) {
    console.error('OTA auto-sync worker error:', err);
  } finally {
    otaAutoSyncInFlight = false;
  }
}

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Celeste Holidays Server running on port ${PORT}`);
    // Initial OTA/Bókun auto-pull on server boot + continuous background sync every 45s
    setTimeout(() => {
      void runOtaAutoSyncTick();
    }, 3500);
    setInterval(() => {
      void runOtaAutoSyncTick();
    }, 45000);

    try {
      fs.mkdirSync(WA_SESSIONS_ROOT, { recursive: true });
      // Migrate legacy single-session auth folder if present
      if (fs.existsSync(path.join(LEGACY_WA_AUTH_DIR, 'creds.json'))) {
        const defaultDir = getAccountAuthDir(DEFAULT_WA_ACCOUNT_ID);
        if (!fs.existsSync(path.join(defaultDir, 'creds.json'))) {
          fs.cpSync(LEGACY_WA_AUTH_DIR, defaultDir, { recursive: true });
        }
      }
      const entries = fs.readdirSync(WA_SESSIONS_ROOT, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const validId = validateAccountId(entry.name);
        if (!validId) continue;
        const dir = getAccountAuthDir(validId);
        if (fs.existsSync(path.join(dir, 'creds.json'))) {
          void startWhatsAppQrSession(validId, true);
        }
      }
    } catch (err) {
      console.error('Failed to auto-resume WhatsApp multi-account sessions:', err);
    }
  });
}

startServer();
