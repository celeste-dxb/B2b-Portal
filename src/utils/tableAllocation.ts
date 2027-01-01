import {
  CruiseTripSlot,
  DeckFloor,
  DeckSide,
  PackageTierAffinity,
  Reservation,
  StaffDepartment,
  TableAllocation,
  TableShape,
  TravelProduct,
  TripScheduleKey,
  User,
  UserRole,
  VesselTable
} from '../types';

export const CRUISE_TRIPS: CruiseTripSlot[] = [
  {
    key: 'brunch',
    label: 'Brunch Trip',
    timeRange: '12:30 PM – 02:00 PM',
    shortTime: '12:30 PM - 02:00 PM'
  },
  {
    key: 'sunset',
    label: 'Sunset Trip',
    timeRange: '05:00 PM – 06:30 PM',
    shortTime: '05:00 PM - 06:30 PM'
  },
  {
    key: 'dinner',
    label: 'Dinner Trip',
    timeRange: '08:30 PM – 10:30 PM',
    shortTime: '08:30 PM - 10:30 PM'
  }
];

export const DECK_CAPACITY_SPECS: Record<
  DeckFloor,
  {
    maxTotalPax: number;
    maxPerSidePax: number;
    leftLabel: string;
    rightLabel: string;
    centerFeature: string;
    frontFeature: string;
  }
> = {
  'Main Deck': {
    maxTotalPax: 85,
    maxPerSidePax: 42,
    leftLabel: 'Left Seating Side (42 Pax)',
    rightLabel: 'Right Seating Side (42 Pax)',
    centerFeature: 'Center International Buffet Row',
    frontFeature: 'Front Tanoura Dance & Live Performance Stage'
  },
  'Upper Deck': {
    maxTotalPax: 110,
    maxPerSidePax: 55,
    leftLabel: 'Left Seating Side (55 Pax)',
    rightLabel: 'Right Seating Side (55 Pax)',
    centerFeature: 'Center Open-Air Buffet Row',
    frontFeature: 'Front Open-Air Tanoura Dance & Performance Stage'
  }
};

export const ALLOWED_CHAIR_PRESETS = [2, 4, 6, 8] as const;
export const MAX_CHAIRS_PER_TABLE = 8;
export const MAX_PAX_PER_SIDE_ROW = 8;

export const DECK_ROW_COUNT: Record<DeckFloor, number> = {
  'Main Deck': 6,
  'Upper Deck': 7
};

export const getRowAnchorY = (deck: DeckFloor, rowNumber: number): number => {
  const clampedRow = Math.max(1, Math.min(8, Math.round(rowNumber)));
  if (deck === 'Main Deck') {
    // 6 spacious rows across Main Deck (20% .. 87.5%)
    return Math.min(91, Math.round((20 + (clampedRow - 1) * 13.5) * 10) / 10);
  }
  // 7 rows across Upper Deck (19% .. 91%)
  return Math.min(91, Math.round((19 + (clampedRow - 1) * 12) * 10) / 10);
};

export const resolveTableRow = (
  table: Pick<VesselTable, 'deck' | 'rowNumber' | 'y'>
): number => {
  if (typeof table.rowNumber === 'number' && !Number.isNaN(table.rowNumber) && table.rowNumber >= 1) {
    return Math.min(8, Math.round(table.rowNumber));
  }
  const rowCount = DECK_ROW_COUNT[table.deck];
  let closestRow = 1;
  let closestDist = Infinity;
  for (let r = 1; r <= rowCount; r += 1) {
    const dist = Math.abs((table.y || 20) - getRowAnchorY(table.deck, r));
    if (dist < closestDist) {
      closestDist = dist;
      closestRow = r;
    }
  }
  return closestRow;
};

export const getRowConfiguredChairs = (
  tables: VesselTable[],
  deck: DeckFloor,
  side: DeckSide,
  rowNumber: number,
  excludeTableId?: string
): number =>
  tables
    .filter(
      (t) =>
        t.id !== excludeTableId &&
        t.deck === deck &&
        resolveTableSide(t) === side &&
        resolveTableRow(t) === rowNumber
    )
    .reduce((sum, t) => sum + t.chairs, 0);

export const getShapeForChairs = (chairs: number): TableShape =>
  chairs <= 2 ? 'square' : 'rectangle';

export const isFinancialRestrictedUser = (user?: User | null): boolean =>
  Boolean(
    user &&
      user.role === 'staff' &&
      (user.department === 'table_allocation' || user.department === 'guest_support')
  );

export const isReadOnlyManifestUser = (user?: User | null): boolean =>
  Boolean(user && user.role === 'staff' && user.department === 'table_allocation');

export const getStaffRoleDisplayLabel = (department?: StaffDepartment): string => {
  switch (department) {
    case 'check_in':
      return 'Check-In Staff';
    case 'table_allocation':
      return 'Table Allocation Staff';
    case 'guest_support':
      return 'Guest Support Staff';
    case 'reservations':
      return 'Reservations & Manifest Staff';
    case 'inventory':
      return 'Fleet & Supplies Inventory Staff';
    case 'hospitality':
      return 'Holiday Homes & Rooms Staff';
    case 'tours':
      return 'City Tours & Excursions Staff';
    case 'finance':
      return 'Finance & Accounts Staff';
    case 'all':
      return 'Cross-Department Operations';
    default:
      return 'Operations Staff';
  }
};

export const parseTimeSlotStartMinutes = (timeSlot?: string): number | null => {
  if (!timeSlot) return null;
  const trimmed = timeSlot.trim().toLowerCase();
  if (!trimmed || trimmed === 'tbd') return null;

  const match = trimmed.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2] || '0');
  const meridiem = match[3];

  if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour > 23 || minute > 59) {
    return null;
  }

  if (meridiem === 'pm' && hour < 12) {
    hour += 12;
  } else if (meridiem === 'am' && hour === 12) {
    hour = 0;
  } else if (!meridiem) {
    // Handle shorthand 12-hour strings like "05:00 - 06:30" or "08:30 - 10:30"
    if (hour >= 1 && hour <= 9) {
      const hasMorningCue =
        trimmed.includes('morning') || /\b(9|10|11)\s*am\b/.test(trimmed);
      if (!hasMorningCue) {
        hour += 12;
      }
    }
  }

  return hour * 60 + minute;
};

export const resolveTripKeyFromTimeSlot = (
  timeSlot?: string,
  productTitle?: string,
  packageName?: string
): TripScheduleKey => {
  const startMinutes = parseTimeSlotStartMinutes(timeSlot);
  if (startMinutes !== null) {
    // Brunch window: 11:00 AM (660) – 03:30 PM (930) [covers 12:30 PM – 02:00 PM]
    if (startMinutes >= 660 && startMinutes <= 930) {
      return 'brunch';
    }
    // Sunset window: 03:31 PM (931) – 07:30 PM (1170) [covers 05:00 PM – 06:30 PM]
    if (startMinutes > 930 && startMinutes <= 1170) {
      return 'sunset';
    }
    // Dinner window: 07:31 PM (1171) – Midnight [covers 08:30 PM – 10:30 PM]
    if (startMinutes > 1170) {
      return 'dinner';
    }
  }

  const raw = `${timeSlot || ''} ${productTitle || ''} ${packageName || ''}`.toLowerCase();

  if (
    raw.includes('12:30') ||
    raw.includes('12:00') ||
    raw.includes('02:00 pm') ||
    raw.includes('2:00 pm') ||
    raw.includes('14:00') ||
    raw.includes('brunch') ||
    raw.includes('lunch') ||
    raw.includes('midday')
  ) {
    return 'brunch';
  }

  if (
    raw.includes('05:00') ||
    raw.includes('5:00 pm') ||
    raw.includes('17:00') ||
    raw.includes('06:30 pm') ||
    raw.includes('6:30 pm') ||
    raw.includes('18:30') ||
    raw.includes('16:00') ||
    raw.includes('sunset') ||
    raw.includes('twilight') ||
    raw.includes('golden hour')
  ) {
    return 'sunset';
  }

  return 'dinner';
};

export const getTripSpec = (tripKey: TripScheduleKey): CruiseTripSlot =>
  CRUISE_TRIPS.find((t) => t.key === tripKey) || CRUISE_TRIPS[2];

export const resolveTableSide = (table: Pick<VesselTable, 'side' | 'x'>): DeckSide => {
  if (table.side === 'left' || table.side === 'right') return table.side;
  return table.x <= 50 ? 'left' : 'right';
};

export const classifyDeckText = (raw?: string): DeckFloor | null => {
  if (!raw) return null;
  const text = raw.toLowerCase();
  if (
    text.includes('upper') ||
    text.includes('open air') ||
    text.includes('open-air') ||
    text.includes('sky deck') ||
    text.includes('sky lounge') ||
    text.includes('champagne')
  ) {
    return 'Upper Deck';
  }
  if (
    text.includes('main deck') ||
    text.includes('ac main') ||
    text.includes('lower deck') ||
    text.includes('indoor')
  ) {
    return 'Main Deck';
  }
  return null;
};

export const resolveReservationDeck = (
  res: Reservation,
  productMap: Map<string, TravelProduct>
): DeckFloor | 'N/A' => {
  const directDeck = classifyDeckText(res.deck);
  if (directDeck) return directDeck;

  const product = productMap.get(res.productId);
  if (product) {
    const matchedPkg = product.packages.find(
      (pkg) =>
        (res.packageId && pkg.id === res.packageId) ||
        pkg.name.toLowerCase() === res.packageName.toLowerCase()
    );
    const catalogDeck = classifyDeckText(matchedPkg?.deck);
    if (catalogDeck) return catalogDeck;
  }

  const pkgDeck = classifyDeckText(res.packageName);
  if (pkgDeck) return pkgDeck;

  const tourAndPkg = `${res.productTitle} ${res.packageName}`.toLowerCase();
  const isCruiseOrYacht =
    tourAndPkg.includes('cruise') ||
    tourAndPkg.includes('yacht') ||
    tourAndPkg.includes('lotus') ||
    tourAndPkg.includes('catamaran') ||
    tourAndPkg.includes('dhow') ||
    tourAndPkg.includes('brunch');

  if (isCruiseOrYacht) {
    const pkgLower = res.packageName.toLowerCase();
    if (pkgLower.includes('gold') || pkgLower.includes('vip sky') || pkgLower.includes('lounge')) {
      return 'Upper Deck';
    }
    if (pkgLower.includes('standard') || pkgLower.includes('silver')) {
      return 'Main Deck';
    }
  }

  return 'N/A';
};

export const resolveReservationPackageTier = (
  res: Reservation,
  productMap: Map<string, TravelProduct>
): Exclude<PackageTierAffinity, 'any'> => {
  const product = productMap.get(res.productId);
  const matchedPkg = product?.packages.find(
    (pkg) =>
      (res.packageId && pkg.id === res.packageId) ||
      pkg.name.toLowerCase() === res.packageName.toLowerCase()
  );

  const combined = `${res.packageName} ${matchedPkg?.name || ''}`.toLowerCase();
  if (
    combined.includes('gold') ||
    combined.includes('champagne') ||
    combined.includes('lobster') ||
    combined.includes('royal') ||
    combined.includes('cabana')
  ) {
    return 'Gold';
  }
  if (combined.includes('silver') || combined.includes('window') || combined.includes('vip')) {
    return 'Silver';
  }
  return 'Standard';
};

export const isReservationSeatable = (
  res: Reservation,
  productMap: Map<string, TravelProduct>
): boolean => {
  if (res.manifestStatus === 'Cancelled' || res.manifestStatus === 'No Show') return false;
  const deck = resolveReservationDeck(res, productMap);
  return deck === 'Main Deck' || deck === 'Upper Deck';
};

export interface AutoAllocateInput {
  date: string;
  reservations: Reservation[];
  tables: VesselTable[];
  existingAllocations: TableAllocation[];
  productMap: Map<string, TravelProduct>;
  tripFilter?: TripScheduleKey | 'ALL';
  deckFilter?: DeckFloor | 'ALL';
  preserveManualOnly?: boolean;
  assignedBy: string;
  assignedByRole: UserRole;
}

export interface AutoAllocateResult {
  nextAllocations: TableAllocation[];
  createdAllocations: TableAllocation[];
  allocatedReservationCount: number;
  multiTableSplitCount: number;
  preservedCount: number;
  unallocated: Array<{
    reservationId: string;
    guestName: string;
    guests: number;
    deck: DeckFloor;
    tripKey: TripScheduleKey;
    tier: Exclude<PackageTierAffinity, 'any'>;
    reason: string;
  }>;
}

const TIER_PRIORITY: Record<Exclude<PackageTierAffinity, 'any'>, number> = {
  Gold: 3,
  Silver: 2,
  Standard: 1
};

export const computeAutoTableAllocations = ({
  date,
  reservations,
  tables,
  existingAllocations,
  productMap,
  tripFilter = 'ALL',
  deckFilter = 'ALL',
  preserveManualOnly = false,
  assignedBy,
  assignedByRole
}: AutoAllocateInput): AutoAllocateResult => {
  const activeTables = tables.filter((t) => t.active);

  const resolveAllocTrip = (a: TableAllocation): TripScheduleKey =>
    a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);

  // Preserve allocations outside target scope or manually pinned allocations
  const preservedAllocations = existingAllocations.filter((alloc) => {
    if (alloc.date !== date) return true;
    const allocTrip = resolveAllocTrip(alloc);
    const matchesTrip = tripFilter === 'ALL' || allocTrip === tripFilter;
    const matchesDeck = deckFilter === 'ALL' || alloc.deck === deckFilter;
    if (preserveManualOnly && matchesTrip && matchesDeck && alloc.assignmentMode === 'auto') {
      return false;
    }
    return true;
  });

  const alreadyAllocatedReservationIds = new Set<string>(
    preservedAllocations.filter((a) => a.date === date).map((a) => a.reservationId)
  );

  // Occupied tables isolated per (tableId :: tripKey)
  const occupiedKeys = new Set<string>(
    preservedAllocations
      .filter((a) => a.date === date)
      .map((a) => `${a.tableId}::${resolveAllocTrip(a)}`)
  );

  // Track seated pax per (deck :: tripKey), (deck :: side :: tripKey), and (deck :: side :: row :: tripKey)
  const deckSeatedPax = new Map<string, number>();
  const sideSeatedPax = new Map<string, number>();
  const rowSeatedPax = new Map<string, number>();
  const tableLookup = new Map(tables.map((t) => [t.id, t]));

  for (const alloc of preservedAllocations) {
    if (alloc.date !== date) continue;
    const trip = resolveAllocTrip(alloc);
    const dKey = `${alloc.deck}::${trip}`;
    deckSeatedPax.set(dKey, (deckSeatedPax.get(dKey) || 0) + alloc.seatsAllocated);
    const tbl = tableLookup.get(alloc.tableId);
    if (tbl) {
      const side = resolveTableSide(tbl);
      const row = resolveTableRow(tbl);
      const sKey = `${alloc.deck}::${side}::${trip}`;
      const rKey = `${alloc.deck}::${side}::${row}::${trip}`;
      sideSeatedPax.set(sKey, (sideSeatedPax.get(sKey) || 0) + alloc.seatsAllocated);
      rowSeatedPax.set(rKey, (rowSeatedPax.get(rKey) || 0) + alloc.seatsAllocated);
    }
  }

  // Eligible unassigned reservations on target date & trip
  const candidates = reservations
    .filter((res) => {
      if (res.date !== date) return false;
      if (alreadyAllocatedReservationIds.has(res.id)) return false;
      if (res.manifestStatus === 'Cancelled' || res.manifestStatus === 'No Show') return false;
      const tripKey = resolveTripKeyFromTimeSlot(res.timeSlot, res.productTitle);
      if (tripFilter !== 'ALL' && tripKey !== tripFilter) return false;
      const deck = resolveReservationDeck(res, productMap);
      if (deck === 'N/A') return false;
      if (deckFilter !== 'ALL' && deck !== deckFilter) return false;
      return res.totalGuests > 0;
    })
    .map((res) => ({
      res,
      deck: resolveReservationDeck(res, productMap) as DeckFloor,
      tripKey: resolveTripKeyFromTimeSlot(res.timeSlot, res.productTitle),
      tier: resolveReservationPackageTier(res, productMap)
    }))
    .sort((a, b) => {
      const tierDiff = TIER_PRIORITY[b.tier] - TIER_PRIORITY[a.tier];
      if (tierDiff !== 0) return tierDiff;
      return b.res.totalGuests - a.res.totalGuests;
    });

  const createdAllocations: TableAllocation[] = [];
  const unallocated: AutoAllocateResult['unallocated'] = [];
  let allocatedReservationCount = 0;
  let multiTableSplitCount = 0;

  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');

  const pickBestSingleTable = (
    pool: VesselTable[],
    partySize: number,
    deck: DeckFloor,
    tripKey: TripScheduleKey
  ): VesselTable | null => {
    const spec = DECK_CAPACITY_SPECS[deck];
    const leftUsed = sideSeatedPax.get(`${deck}::left::${tripKey}`) || 0;
    const rightUsed = sideSeatedPax.get(`${deck}::right::${tripKey}`) || 0;

    // Strictly enforce <= 8 pax per row on each side AND per-side pax cap (42 Main / 55 Upper)
    const fitting = pool
      .filter((t) => {
        if (t.chairs < partySize || partySize > MAX_CHAIRS_PER_TABLE) return false;
        const side = resolveTableSide(t);
        const row = resolveTableRow(t);
        const sideUsed = side === 'left' ? leftUsed : rightUsed;
        const rowUsed = rowSeatedPax.get(`${deck}::${side}::${row}::${tripKey}`) || 0;
        return (
          sideUsed + partySize <= spec.maxPerSidePax &&
          rowUsed + partySize <= MAX_PAX_PER_SIDE_ROW
        );
      })
      .sort((a, b) => {
        const wasteA = a.chairs - partySize;
        const wasteB = b.chairs - partySize;
        if (wasteA !== wasteB) return wasteA - wasteB;
        const sideA = resolveTableSide(a);
        const sideB = resolveTableSide(b);
        const sideLoadA = sideA === 'left' ? leftUsed : rightUsed;
        const sideLoadB = sideB === 'left' ? leftUsed : rightUsed;
        if (sideLoadA !== sideLoadB) return sideLoadA - sideLoadB;
        return a.code.localeCompare(b.code);
      });

    return fitting[0] || null;
  };

  for (const item of candidates) {
    const { res, deck, tripKey, tier } = item;
    const spec = DECK_CAPACITY_SPECS[deck];
    const currentDeckPax = deckSeatedPax.get(`${deck}::${tripKey}`) || 0;

    if (currentDeckPax + res.totalGuests > spec.maxTotalPax) {
      unallocated.push({
        reservationId: res.id,
        guestName: res.customer.name,
        guests: res.totalGuests,
        deck,
        tripKey,
        tier,
        reason: `${deck} rated cap (${spec.maxTotalPax} pax) reached for ${getTripSpec(tripKey).label}`
      });
      continue;
    }

    const freeTablesOnDeck = activeTables.filter(
      (t) => t.deck === deck && !occupiedKeys.has(`${t.id}::${tripKey}`)
    );

    if (freeTablesOnDeck.length === 0) {
      unallocated.push({
        reservationId: res.id,
        guestName: res.customer.name,
        guests: res.totalGuests,
        deck,
        tripKey,
        tier,
        reason: `No free tables left on ${deck} for ${getTripSpec(tripKey).label}`
      });
      continue;
    }

    const tierMatchedTables = freeTablesOnDeck.filter((t) => t.tierPreference === tier);
    const flexibleTables = freeTablesOnDeck.filter((t) => t.tierPreference === 'any');
    const otherTierTables = freeTablesOnDeck.filter(
      (t) => t.tierPreference !== tier && t.tierPreference !== 'any'
    );

    const selectedSingle =
      pickBestSingleTable(tierMatchedTables, res.totalGuests, deck, tripKey) ||
      pickBestSingleTable(flexibleTables, res.totalGuests, deck, tripKey) ||
      pickBestSingleTable(otherTierTables, res.totalGuests, deck, tripKey);

    if (selectedSingle) {
      occupiedKeys.add(`${selectedSingle.id}::${tripKey}`);
      const side = resolveTableSide(selectedSingle);
      const row = resolveTableRow(selectedSingle);
      deckSeatedPax.set(`${deck}::${tripKey}`, currentDeckPax + res.totalGuests);
      sideSeatedPax.set(
        `${deck}::${side}::${tripKey}`,
        (sideSeatedPax.get(`${deck}::${side}::${tripKey}`) || 0) + res.totalGuests
      );
      rowSeatedPax.set(
        `${deck}::${side}::${row}::${tripKey}`,
        (rowSeatedPax.get(`${deck}::${side}::${row}::${tripKey}`) || 0) + res.totalGuests
      );
      createdAllocations.push({
        id: `tbl-alloc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        reservationId: res.id,
        date,
        productId: res.productId,
        tripKey,
        timeSlot: res.timeSlot,
        deck,
        tableId: selectedSingle.id,
        seatsAllocated: res.totalGuests,
        assignmentMode: 'auto',
        assignedBy,
        assignedByRole,
        assignedAt: nowStr,
        notes: `Auto-matched (${getTripSpec(tripKey).label} · ${tier} -> ${selectedSingle.code})`
      });
      allocatedReservationCount += 1;
      continue;
    }

    // Large party (> 8 pax) split across adjacent rows/tables while keeping <= 8 pax per row & side cap
    const totalFreeChairs = freeTablesOnDeck.reduce((sum, t) => sum + t.chairs, 0);
    if (totalFreeChairs < res.totalGuests) {
      unallocated.push({
        reservationId: res.id,
        guestName: res.customer.name,
        guests: res.totalGuests,
        deck,
        tripKey,
        tier,
        reason: `Party of ${res.totalGuests} exceeds remaining ${totalFreeChairs} chairs on ${deck}`
      });
      continue;
    }

    const rankedSeedPool = [
      ...tierMatchedTables.sort((a, b) => b.chairs - a.chairs),
      ...flexibleTables.sort((a, b) => b.chairs - a.chairs),
      ...otherTierTables.sort((a, b) => b.chairs - a.chairs)
    ];

    // Pick valid anchor whose row and side have remaining headroom
    const anchor = rankedSeedPool.find((t) => {
      const s = resolveTableSide(t);
      const r = resolveTableRow(t);
      const sUsed = sideSeatedPax.get(`${deck}::${s}::${tripKey}`) || 0;
      const rUsed = rowSeatedPax.get(`${deck}::${s}::${r}::${tripKey}`) || 0;
      return sUsed < spec.maxPerSidePax && rUsed < MAX_PAX_PER_SIDE_ROW;
    });

    if (!anchor) {
      unallocated.push({
        reservationId: res.id,
        guestName: res.customer.name,
        guests: res.totalGuests,
        deck,
        tripKey,
        tier,
        reason: `No row capacity remaining (max 8 pax/row) on ${deck}`
      });
      continue;
    }

    const anchorSide = resolveTableSide(anchor);
    const remainingPool = rankedSeedPool
      .filter((t) => t.id !== anchor.id)
      .sort((a, b) => {
        const sameSideA = resolveTableSide(a) === anchorSide ? 0 : 1;
        const sameSideB = resolveTableSide(b) === anchorSide ? 0 : 1;
        if (sameSideA !== sameSideB) return sameSideA - sameSideB;
        const tierScoreA = a.tierPreference === tier ? 0 : a.tierPreference === 'any' ? 1 : 2;
        const tierScoreB = b.tierPreference === tier ? 0 : b.tierPreference === 'any' ? 1 : 2;
        if (tierScoreA !== tierScoreB) return tierScoreA - tierScoreB;
        const distA = Math.hypot(a.x - anchor.x, a.y - anchor.y);
        const distB = Math.hypot(b.x - anchor.x, b.y - anchor.y);
        return distA - distB;
      });

    const chosenAssignments: Array<{ table: VesselTable; seats: number }> = [];
    const tempSideUsed = new Map<string, number>();
    const tempRowUsed = new Map<string, number>();
    let remainingToSeat = res.totalGuests;

    for (const candidateTable of [anchor, ...remainingPool]) {
      if (remainingToSeat <= 0) break;
      const tSide = resolveTableSide(candidateTable);
      const tRow = resolveTableRow(candidateTable);
      const sKey = `${deck}::${tSide}::${tripKey}`;
      const rKey = `${deck}::${tSide}::${tRow}::${tripKey}`;
      const curSide = (sideSeatedPax.get(sKey) || 0) + (tempSideUsed.get(sKey) || 0);
      const curRow = (rowSeatedPax.get(rKey) || 0) + (tempRowUsed.get(rKey) || 0);
      const maxForTable = Math.min(
        candidateTable.chairs,
        spec.maxPerSidePax - curSide,
        MAX_PAX_PER_SIDE_ROW - curRow,
        remainingToSeat
      );
      if (maxForTable <= 0) continue;

      chosenAssignments.push({ table: candidateTable, seats: maxForTable });
      tempSideUsed.set(sKey, (tempSideUsed.get(sKey) || 0) + maxForTable);
      tempRowUsed.set(rKey, (tempRowUsed.get(rKey) || 0) + maxForTable);
      remainingToSeat -= maxForTable;
    }

    if (remainingToSeat > 0) {
      unallocated.push({
        reservationId: res.id,
        guestName: res.customer.name,
        guests: res.totalGuests,
        deck,
        tripKey,
        tier,
        reason: `Unable to fit ${res.totalGuests} pax within 8-pax/row & wing caps on ${deck}`
      });
      continue;
    }

    deckSeatedPax.set(`${deck}::${tripKey}`, currentDeckPax + res.totalGuests);
    for (const { table: tbl, seats: seatsHere } of chosenAssignments) {
      occupiedKeys.add(`${tbl.id}::${tripKey}`);
      const tblSide = resolveTableSide(tbl);
      const tblRow = resolveTableRow(tbl);
      sideSeatedPax.set(
        `${deck}::${tblSide}::${tripKey}`,
        (sideSeatedPax.get(`${deck}::${tblSide}::${tripKey}`) || 0) + seatsHere
      );
      rowSeatedPax.set(
        `${deck}::${tblSide}::${tblRow}::${tripKey}`,
        (rowSeatedPax.get(`${deck}::${tblSide}::${tblRow}::${tripKey}`) || 0) + seatsHere
      );
      createdAllocations.push({
        id: `tbl-alloc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        reservationId: res.id,
        date,
        productId: res.productId,
        tripKey,
        timeSlot: res.timeSlot,
        deck,
        tableId: tbl.id,
        seatsAllocated: seatsHere,
        assignmentMode: 'auto',
        assignedBy,
        assignedByRole,
        assignedAt: nowStr,
        notes: `Grouped split (${chosenAssignments.map((c) => c.table.code).join(' + ')})`
      });
    }
    allocatedReservationCount += 1;
    multiTableSplitCount += 1;
  }

  return {
    nextAllocations: [...preservedAllocations, ...createdAllocations],
    createdAllocations,
    allocatedReservationCount,
    multiTableSplitCount,
    preservedCount: preservedAllocations.filter((a) => a.date === date).length,
    unallocated
  };
};
