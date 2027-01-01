import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
  Timestamp
} from 'firebase/firestore';
import { db, FirebaseUser, handleFirestoreError, OperationType } from '../firebase';
import { PackageTier, Reservation, TravelProduct } from '../types';

export const BOOTSTRAP_ADMIN_EMAIL = 'owais.mohd11@gmail.com';
const DEFAULT_HERO_FALLBACK = '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

const VALID_PAYMENT_STATUSES: Reservation['paymentStatus'][] = [
  'Paid Online',
  'B2B Credit Line',
  'Cash at Dock',
  'Refunded'
];

const VALID_MANIFEST_STATUSES: Reservation['manifestStatus'][] = [
  'Confirmed',
  'Checked In',
  'No Show',
  'Completed',
  'Cancelled'
];

export function sanitizeFirestoreId(raw: string | undefined, fallbackPrefix: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const base = cleaned || `${fallbackPrefix}-${Date.now()}`;
  return base.slice(0, 128);
}

function normalizeIsoDateStrict(raw: string | undefined): string {
  const val = String(raw || '').trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const parsed = new Date(String(raw || ''));
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : String(val ?? '').trim();
  const effective = str || fallback;
  return effective.slice(0, maxLen);
}

function sanitizePackageTiers(packages: PackageTier[] | undefined): Array<Record<string, unknown>> {
  const list = Array.isArray(packages) ? packages.slice(0, 20) : [];
  return list.map((pkg, idx) => {
    const out: Record<string, unknown> = {
      id: clampStr(pkg.id, 128, `pkg-${idx + 1}`),
      name: clampStr(pkg.name, 160, 'Standard'),
      pricing: {
        adult: Math.max(0, Number(pkg.pricing?.adult) || 0),
        kid: Math.max(0, Number(pkg.pricing?.kid) || 0),
        infant: Math.max(0, Number(pkg.pricing?.infant) || 0)
      },
      b2bDiscountPercent: Math.max(0, Math.min(100, Number(pkg.b2bDiscountPercent) || 0)),
      minOccupancy: Math.max(1, Number(pkg.minOccupancy) || 1),
      maxOccupancy: Math.max(1, Number(pkg.maxOccupancy) || 50),
      inclusions: Array.isArray(pkg.inclusions)
        ? pkg.inclusions.slice(0, 12).map((s) => clampStr(s, 200)).filter(Boolean)
        : [],
      exclusions: Array.isArray(pkg.exclusions)
        ? pkg.exclusions.slice(0, 12).map((s) => clampStr(s, 200)).filter(Boolean)
        : []
    };
    if (pkg.deck && String(pkg.deck).trim()) {
      out.deck = clampStr(pkg.deck, 60);
    }
    return out;
  });
}

function toFirestoreProductFields(product: TravelProduct) {
  const id = sanitizeFirestoreId(product.id, 'prod');
  const gallery = (Array.isArray(product.gallery) ? product.gallery : [])
    .map((u) => clampStr(u, 1000))
    .filter(Boolean)
    .slice(0, 10);
  const highlights = (Array.isArray(product.highlights) ? product.highlights : [])
    .map((h) => clampStr(h, 240))
    .filter(Boolean)
    .slice(0, 20);
  const whatToBring = (Array.isArray(product.whatToBring) ? product.whatToBring : [])
    .map((w) => clampStr(w, 240))
    .filter(Boolean)
    .slice(0, 20);

  const mutableFields: Record<string, unknown> = {
    category: clampStr(product.category, 100, 'General'),
    title: clampStr(product.title, 240, 'Untitled Experience'),
    shortDescription: clampStr(product.shortDescription, 600, ''),
    fullOverview: clampStr(product.fullOverview, 4000, ''),
    location: clampStr(product.location, 200, 'Dubai, UAE'),
    duration: clampStr(product.duration, 100, '2 Hours'),
    heroImage: clampStr(product.heroImage, 1000, DEFAULT_HERO_FALLBACK),
    gallery,
    packages: sanitizePackageTiers(product.packages),
    highlights,
    whatToBring,
    cancellationPolicy: clampStr(
      product.cancellationPolicy,
      1000,
      'Standard operator cancellation policy applies.'
    ),
    featured: Boolean(product.featured),
    active: product.active !== false
  };

  if (product.bokunProductId && String(product.bokunProductId).trim()) {
    mutableFields.bokunProductId = clampStr(product.bokunProductId, 64);
  }
  if (product.categoryType && String(product.categoryType).trim()) {
    mutableFields.categoryType = clampStr(product.categoryType, 100);
  }
  if (product.listingType && String(product.listingType).trim()) {
    mutableFields.listingType = clampStr(product.listingType, 40);
  }

  return { id, mutableFields };
}

function toFirestoreReservationFields(reservation: Reservation, fallbackOwnerUid: string) {
  const id = sanitizeFirestoreId(reservation.id, 'CEL-BOK');
  const paxAdult = Math.max(0, Math.min(500, Math.round(Number(reservation.pax?.adult) || 0)));
  const paxKid = Math.max(0, Math.min(500, Math.round(Number(reservation.pax?.kid) || 0)));
  const paxInfant = Math.max(0, Math.min(500, Math.round(Number(reservation.pax?.infant) || 0)));
  const computedTotal = paxAdult + paxKid + paxInfant;
  const totalGuests = Math.max(
    1,
    Math.min(1500, Math.round(Number(reservation.totalGuests) || computedTotal || 1))
  );

  const paymentStatus: Reservation['paymentStatus'] = VALID_PAYMENT_STATUSES.includes(
    reservation.paymentStatus
  )
    ? reservation.paymentStatus
    : 'Paid Online';

  const manifestStatus: Reservation['manifestStatus'] = VALID_MANIFEST_STATUSES.includes(
    reservation.manifestStatus
  )
    ? reservation.manifestStatus
    : 'Confirmed';

  const mutableFields: Record<string, unknown> = {
    channel: clampStr(reservation.channel, 120, 'Bókun API'),
    productId: sanitizeFirestoreId(reservation.productId, 'prod'),
    productTitle: clampStr(reservation.productTitle, 240, 'Celeste Experience'),
    packageName: clampStr(reservation.packageName, 160, 'Standard Package'),
    date: normalizeIsoDateStrict(reservation.date),
    timeSlot: clampStr(reservation.timeSlot, 60, 'TBD'),
    paxAdult,
    paxKid,
    paxInfant,
    totalGuests,
    customerName: clampStr(reservation.customer?.name, 200, 'Guest'),
    customerEmail: clampStr(reservation.customer?.email, 200, ''),
    customerPhone: clampStr(reservation.customer?.phone, 80, 'N/A'),
    grossAmountAED: Math.max(0, Number(reservation.financials?.grossAmountAED) || 0),
    b2bDiscountAED: Math.max(0, Number(reservation.financials?.b2bDiscountAED) || 0),
    commissionAED: Math.max(0, Number(reservation.financials?.commissionAED) || 0),
    netAmountAED: Math.max(0, Number(reservation.financials?.netAmountAED) || 0),
    paymentStatus,
    manifestStatus,
    barcode: clampStr(reservation.barcode, 120, `BOK-${id}`),
    bookingCreatedDate: clampStr(
      reservation.createdAt,
      40,
      new Date().toISOString().slice(0, 10)
    )
  };

  if (reservation.otaBookingRef && String(reservation.otaBookingRef).trim()) {
    mutableFields.otaBookingRef = clampStr(reservation.otaBookingRef, 120);
  }
  if (reservation.bokunBookingId && String(reservation.bokunBookingId).trim()) {
    mutableFields.bokunBookingId = clampStr(reservation.bokunBookingId, 120);
  }
  if (reservation.bokunProductId && String(reservation.bokunProductId).trim()) {
    mutableFields.bokunProductId = clampStr(reservation.bokunProductId, 64);
  }
  if (reservation.packageId && String(reservation.packageId).trim()) {
    mutableFields.packageId = clampStr(reservation.packageId, 128);
  }
  if (reservation.deck && String(reservation.deck).trim()) {
    mutableFields.deck = clampStr(reservation.deck, 60);
  }
  if (reservation.customer?.hotelPickup && String(reservation.customer.hotelPickup).trim()) {
    mutableFields.hotelPickup = clampStr(reservation.customer.hotelPickup, 240);
  }
  if (reservation.customer?.hotelDropoff && String(reservation.customer.hotelDropoff).trim()) {
    mutableFields.hotelDropoff = clampStr(reservation.customer.hotelDropoff, 240);
  }
  if (reservation.customer?.specialRequests && String(reservation.customer.specialRequests).trim()) {
    mutableFields.specialRequests = clampStr(reservation.customer.specialRequests, 1000);
  }

  return {
    id,
    ownerUid: clampStr(fallbackOwnerUid, 128),
    mutableFields
  };
}

function fromFirestoreProductDoc(data: Record<string, any>): TravelProduct {
  const hero = typeof data.heroImage === 'string' && data.heroImage ? data.heroImage : DEFAULT_HERO_FALLBACK;
  const packages: PackageTier[] = Array.isArray(data.packages)
    ? data.packages.map((p: any, idx: number) => ({
        id: String(p?.id || `pkg-${idx + 1}`),
        name: String(p?.name || 'Standard'),
        deck: p?.deck ? String(p.deck) : undefined,
        pricing: {
          adult: Number(p?.pricing?.adult) || 0,
          kid: Number(p?.pricing?.kid) || 0,
          infant: Number(p?.pricing?.infant) || 0
        },
        b2bDiscountPercent: Number(p?.b2bDiscountPercent) || 10,
        minOccupancy: Number(p?.minOccupancy) || 1,
        maxOccupancy: Number(p?.maxOccupancy) || 50,
        inclusions: Array.isArray(p?.inclusions) ? p.inclusions.map(String) : [],
        exclusions: Array.isArray(p?.exclusions) ? p.exclusions.map(String) : []
      }))
    : [];

  return {
    id: String(data.id),
    bokunProductId: data.bokunProductId ? String(data.bokunProductId) : undefined,
    category: String(data.category || 'Bókun Tours'),
    categoryType: data.categoryType ? String(data.categoryType) : undefined,
    listingType: data.listingType as TravelProduct['listingType'],
    title: String(data.title || 'Untitled'),
    shortDescription: String(data.shortDescription || ''),
    fullOverview: String(data.fullOverview || ''),
    location: String(data.location || 'Dubai, UAE'),
    duration: String(data.duration || '2 Hours'),
    heroImage: hero,
    gallery: Array.isArray(data.gallery) && data.gallery.length > 0 ? data.gallery.map(String) : [hero],
    packages,
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    itinerary: [],
    whatToBring: Array.isArray(data.whatToBring) ? data.whatToBring.map(String) : [],
    cancellationPolicy: String(
      data.cancellationPolicy || 'Standard operator cancellation policy applies.'
    ),
    featured: Boolean(data.featured),
    active: data.active !== false
  };
}

function formatCreatedAtValue(val: unknown): string {
  if (typeof val === 'string' && val.trim()) return val;
  if (val instanceof Timestamp) {
    return val.toDate().toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function fromFirestoreReservationDoc(data: Record<string, any>): Reservation {
  return {
    id: String(data.id),
    otaBookingRef: data.otaBookingRef ? String(data.otaBookingRef) : undefined,
    bokunBookingId: data.bokunBookingId ? String(data.bokunBookingId) : undefined,
    bokunProductId: data.bokunProductId ? String(data.bokunProductId) : undefined,
    channel: String(data.channel || 'Bókun API'),
    productId: String(data.productId || 'bokun-prod-generic'),
    productTitle: String(data.productTitle || 'Celeste Experience'),
    packageId: data.packageId ? String(data.packageId) : undefined,
    packageName: String(data.packageName || 'Standard Package'),
    deck: data.deck ? String(data.deck) : undefined,
    date: String(data.date || new Date().toISOString().slice(0, 10)),
    timeSlot: String(data.timeSlot || 'TBD'),
    pax: {
      adult: Number(data.paxAdult) || 0,
      kid: Number(data.paxKid) || 0,
      infant: Number(data.paxInfant) || 0
    },
    totalGuests: Math.max(1, Number(data.totalGuests) || 1),
    customer: {
      name: String(data.customerName || 'Guest'),
      email: String(data.customerEmail || ''),
      phone: String(data.customerPhone || 'N/A'),
      hotelPickup: data.hotelPickup ? String(data.hotelPickup) : undefined,
      hotelDropoff: data.hotelDropoff ? String(data.hotelDropoff) : undefined,
      specialRequests: data.specialRequests ? String(data.specialRequests) : undefined
    },
    financials: {
      grossAmountAED: Number(data.grossAmountAED) || 0,
      b2bDiscountAED: Number(data.b2bDiscountAED) || 0,
      commissionAED: Number(data.commissionAED) || 0,
      netAmountAED: Number(data.netAmountAED) || 0
    },
    paymentStatus: (data.paymentStatus || 'Paid Online') as Reservation['paymentStatus'],
    manifestStatus: (data.manifestStatus || 'Confirmed') as Reservation['manifestStatus'],
    createdAt: formatCreatedAtValue(data.bookingCreatedDate || data.createdAt),
    barcode: String(data.barcode || `BOK-${data.id}`)
  };
}

export async function checkIsFirebaseAdmin(fbUser: FirebaseUser | null): Promise<boolean> {
  if (!fbUser || !fbUser.emailVerified) return false;
  if (fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) return true;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function ensureBootstrapAdminRecord(fbUser: FirebaseUser): Promise<void> {
  if (!fbUser.emailVerified || fbUser.email?.toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL) return;
  const adminRef = doc(db, 'admins', fbUser.uid);
  try {
    const existing = await getDoc(adminRef);
    const batch = writeBatch(db);
    if (existing.exists()) {
      batch.update(adminRef, {
        email: clampStr(fbUser.email, 160),
        updatedAt: serverTimestamp()
      });
    } else {
      batch.set(adminRef, {
        uid: fbUser.uid,
        email: clampStr(fbUser.email, 160),
        role: 'super_admin',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `admins/${fbUser.uid}`);
  }
}

export async function loadCatalogAndManifestFromFirestore(fbUser: FirebaseUser | null): Promise<{
  products: TravelProduct[];
  reservations: Reservation[];
  existingProductIds: Set<string>;
  existingReservationIds: Set<string>;
  isFirebaseAdmin: boolean;
}> {
  const isFirebaseAdmin = await checkIsFirebaseAdmin(fbUser);

  const loadedProducts: TravelProduct[] = [];
  const existingProductIds = new Set<string>();

  try {
    const prodQuery = isFirebaseAdmin
      ? query(collection(db, 'products'), limit(300))
      : query(collection(db, 'products'), where('active', '==', true), limit(200));
    const prodSnap = await getDocs(prodQuery);
    prodSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data && typeof data === 'object') {
        const mapped = fromFirestoreProductDoc({ ...data, id: data.id || docSnap.id });
        loadedProducts.push(mapped);
        existingProductIds.add(mapped.id);
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }

  const loadedReservations: Reservation[] = [];
  const existingReservationIds = new Set<string>();

  if (fbUser && fbUser.emailVerified) {
    try {
      const resQuery = isFirebaseAdmin
        ? query(collection(db, 'reservations'), limit(500))
        : query(
            collection(db, 'reservations'),
            where('ownerUid', '==', fbUser.uid),
            limit(200)
          );
      const resSnap = await getDocs(resQuery);
      resSnap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data && typeof data === 'object') {
          const mapped = fromFirestoreReservationDoc({ ...data, id: data.id || docSnap.id });
          loadedReservations.push(mapped);
          existingReservationIds.add(mapped.id);
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'reservations');
    }
  }

  return {
    products: loadedProducts,
    reservations: loadedReservations,
    existingProductIds,
    existingReservationIds,
    isFirebaseAdmin
  };
}

export async function saveProductsAndReservationsToFirestore(params: {
  products: TravelProduct[];
  reservations: Reservation[];
  existingProductIds: Set<string>;
  existingReservationIds: Set<string>;
  ownerUid: string;
}): Promise<{
  savedProductsCount: number;
  savedReservationsCount: number;
  updatedProductIds: string[];
  updatedReservationIds: string[];
}> {
  const { products, reservations, existingProductIds, existingReservationIds, ownerUid } = params;

  type BatchOp = {
    collectionName: 'products' | 'reservations';
    docId: string;
    isUpdate: boolean;
    payload: Record<string, unknown>;
  };

  const ops: BatchOp[] = [];
  const updatedProductIds: string[] = [];
  const updatedReservationIds: string[] = [];

  for (const prod of products) {
    const { id, mutableFields } = toFirestoreProductFields(prod);
    const isExisting = existingProductIds.has(id);
    if (isExisting) {
      ops.push({
        collectionName: 'products',
        docId: id,
        isUpdate: true,
        payload: {
          ...mutableFields,
          updatedAt: serverTimestamp()
        }
      });
    } else {
      ops.push({
        collectionName: 'products',
        docId: id,
        isUpdate: false,
        payload: {
          id,
          ...mutableFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }
      });
    }
    updatedProductIds.push(id);
  }

  for (const resItem of reservations) {
    const { id, ownerUid: cleanOwner, mutableFields } = toFirestoreReservationFields(
      resItem,
      ownerUid
    );
    const isExisting = existingReservationIds.has(id);
    if (isExisting) {
      ops.push({
        collectionName: 'reservations',
        docId: id,
        isUpdate: true,
        payload: {
          ...mutableFields,
          updatedAt: serverTimestamp()
        }
      });
    } else {
      ops.push({
        collectionName: 'reservations',
        docId: id,
        isUpdate: false,
        payload: {
          id,
          ownerUid: cleanOwner,
          ...mutableFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        }
      });
    }
    updatedReservationIds.push(id);
  }

  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      const ref = doc(db, op.collectionName, op.docId);
      if (op.isUpdate) {
        batch.update(ref, op.payload);
      } else {
        batch.set(ref, op.payload);
      }
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products_and_reservations_batch');
    }
  }

  return {
    savedProductsCount: updatedProductIds.length,
    savedReservationsCount: updatedReservationIds.length,
    updatedProductIds,
    updatedReservationIds
  };
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const cleanId = sanitizeFirestoreId(productId, 'prod');
  try {
    await deleteDoc(doc(db, 'products', cleanId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${cleanId}`);
  }
}

export function isBokunImportedProduct(
  p: Pick<TravelProduct, 'id' | 'bokunProductId'>
): boolean {
  if (p.bokunProductId && String(p.bokunProductId).trim().length > 0) return true;
  return String(p.id || '').startsWith('bokun-prod-');
}

export function isBokunImportedReservation(
  r: Pick<Reservation, 'id' | 'bokunBookingId' | 'barcode' | 'channel'>
): boolean {
  if (r.bokunBookingId && String(r.bokunBookingId).trim().length > 0) return true;
  const id = String(r.id || '');
  if (id.startsWith('CEL-BOK-')) return true;
  if (r.barcode && String(r.barcode).startsWith('BOK-')) return true;
  const ch = String(r.channel || '').toLowerCase();
  return ch.includes('bokun') || ch.includes('bókun');
}

export async function purgeNonBokunFromFirestore(): Promise<{
  deletedProductsCount: number;
  deletedReservationsCount: number;
  deletedProductIds: string[];
  deletedReservationIds: string[];
}> {
  const deletedProductIds: string[] = [];
  const deletedReservationIds: string[] = [];

  try {
    const prodSnap = await getDocs(query(collection(db, 'products'), limit(500)));
    prodSnap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      const candidate = {
        id: String(data.id || docSnap.id),
        bokunProductId: data.bokunProductId ? String(data.bokunProductId) : undefined
      };
      if (!isBokunImportedProduct(candidate)) {
        deletedProductIds.push(docSnap.id);
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }

  try {
    const resSnap = await getDocs(query(collection(db, 'reservations'), limit(500)));
    resSnap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      const candidate = {
        id: String(data.id || docSnap.id),
        bokunBookingId: data.bokunBookingId ? String(data.bokunBookingId) : undefined,
        barcode: data.barcode ? String(data.barcode) : '',
        channel: data.channel ? String(data.channel) : ''
      };
      if (!isBokunImportedReservation(candidate)) {
        deletedReservationIds.push(docSnap.id);
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reservations');
  }

  const deleteTargets: Array<{ col: 'products' | 'reservations'; id: string }> = [
    ...deletedProductIds.map((id) => ({ col: 'products' as const, id })),
    ...deletedReservationIds.map((id) => ({ col: 'reservations' as const, id }))
  ];

  const CHUNK_SIZE = 350;
  for (let i = 0; i < deleteTargets.length; i += CHUNK_SIZE) {
    const chunk = deleteTargets.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const target of chunk) {
      batch.delete(doc(db, target.col, target.id));
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'purge_non_bokun_batch');
    }
  }

  return {
    deletedProductsCount: deletedProductIds.length,
    deletedReservationsCount: deletedReservationIds.length,
    deletedProductIds,
    deletedReservationIds
  };
}


