import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Armchair,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Lock,
  Move,
  Music2,
  Pencil,
  Plus,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Utensils,
  Wand2,
  X
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  DeckFloor,
  DeckSide,
  PackageTierAffinity,
  Reservation,
  TableAllocation,
  TableShape,
  TripScheduleKey,
  VesselTable
} from '../../types';
import {
  ALLOWED_CHAIR_PRESETS,
  CRUISE_TRIPS,
  DECK_CAPACITY_SPECS,
  DECK_ROW_COUNT,
  getRowAnchorY,
  getRowConfiguredChairs,
  getShapeForChairs,
  getStaffRoleDisplayLabel,
  getTripSpec,
  isReservationSeatable,
  MAX_CHAIRS_PER_TABLE,
  MAX_PAX_PER_SIDE_ROW,
  resolveReservationDeck,
  resolveReservationPackageTier,
  resolveTableRow,
  resolveTableSide,
  resolveTripKeyFromTimeSlot
} from '../../utils/tableAllocation';

const getTodayLocalDate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

interface TableEditorState {
  mode: 'create' | 'edit';
  id?: string;
  code: string;
  label: string;
  deck: DeckFloor;
  side: DeckSide;
  rowNumber: number;
  chairs: number;
  shape: TableShape;
  zone: string;
  tierPreference: PackageTierAffinity;
  x: number;
  y: number;
  rotation: number;
  active: boolean;
  notes: string;
}

interface ChairPosition {
  leftPct: number;
  topPct: number;
  angleDeg: number;
}

/**
 * Chairs strictly placed along 2 opposite sides only:
 * - Horizontal (rotation 0): Top edge & Bottom edge
 * - Vertical (rotation 90): Left edge & Right edge
 */
const getChairPositions = (
  chairs: number,
  _shape: TableShape,
  rotation: number
): ChairPosition[] => {
  const count = Math.max(1, Math.min(MAX_CHAIRS_PER_TABLE, chairs));
  const positions: ChairPosition[] = [];
  const vertical = rotation === 90;

  const sideACount = Math.ceil(count / 2);
  const sideBCount = count - sideACount;

  const computeEdgeOffset = (idx: number, totalOnEdge: number): number => {
    if (totalOnEdge <= 1) return 50;
    const pad = totalOnEdge === 2 ? 28 : totalOnEdge === 3 ? 20 : 14;
    return pad + (idx / (totalOnEdge - 1)) * (100 - pad * 2);
  };

  for (let i = 0; i < sideACount; i += 1) {
    const along = computeEdgeOffset(i, sideACount);
    positions.push(
      vertical
        ? { leftPct: -11, topPct: along, angleDeg: 90 }
        : { leftPct: along, topPct: -12, angleDeg: 180 }
    );
  }

  for (let i = 0; i < sideBCount; i += 1) {
    const along = computeEdgeOffset(i, sideBCount);
    positions.push(
      vertical
        ? { leftPct: 111, topPct: along, angleDeg: 270 }
        : { leftPct: along, topPct: 112, angleDeg: 0 }
    );
  }

  return positions;
};

const getTableBoxSize = (table: VesselTable): { width: number; height: number } => {
  const rotated = (table.rotation || 0) === 90;
  const effectiveShape = getShapeForChairs(table.chairs);
  if (effectiveShape === 'square') {
    return { width: 74, height: 74 };
  }
  const baseW = table.chairs <= 4 ? 98 : table.chairs <= 6 ? 124 : 148;
  const baseH = 62;
  return rotated ? { width: baseH, height: baseW } : { width: baseW, height: baseH };
};

const tierBadgeClass = (tier: PackageTierAffinity | 'Standard' | 'Silver' | 'Gold'): string => {
  if (tier === 'Gold') return 'bg-amber-50 text-amber-800 border-amber-300';
  if (tier === 'Silver') return 'bg-slate-100 text-slate-800 border-slate-300';
  if (tier === 'Standard') return 'bg-sky-50 text-sky-800 border-sky-200';
  return 'bg-slate-50 text-slate-600 border-slate-200';
};

export const TableManagementView: React.FC = () => {
  const {
    currentUser,
    products,
    reservations,
    vesselTables,
    tableAllocations,
    deckBlueprints,
    setDeckBlueprint,
    updateDeckBlueprintOpacity,
    addVesselTable,
    updateVesselTable,
    deleteVesselTable,
    resetDefaultDeckLayout,
    allocateReservationToTable,
    removeTableAllocation,
    unassignReservationTables,
    clearDateTableAllocations,
    autoAllocateTablesForDate
  } = useCeleste();

  const { notify } = useNotification();
  const isSuperAdmin = currentUser?.role === 'super_admin';

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  // Active workspace controls
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayLocalDate());
  const [selectedTripKey, setSelectedTripKey] = useState<TripScheduleKey>('dinner');
  const [selectedDeck, setSelectedDeck] = useState<DeckFloor>('Main Deck');
  const [workspaceMode, setWorkspaceMode] = useState<'allocate' | 'layout'>('allocate');
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [showBlueprintUnderlay, setShowBlueprintUnderlay] = useState<boolean>(true);
  const [blueprintSplitPreview, setBlueprintSplitPreview] = useState<boolean>(false);

  // Selection, hover/touch preview & drag state
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);
  const [draggingTableId, setDraggingTableId] = useState<string | null>(null);
  const [draggedReservationId, setDraggedReservationId] = useState<string | null>(null);
  const [hoverDropTableId, setHoverDropTableId] = useState<string | null>(null);
  const [hoveredTableId, setHoveredTableId] = useState<string | null>(null);
  const [touchedTableId, setTouchedTableId] = useState<string | null>(null);
  const didDragMoveRef = useRef(false);
  const dragBlockedMsgRef = useRef<string | null>(null);
  const lastTouchAtRef = useRef<number>(0);
  const touchHandledRef = useRef<{ tableId: string; ts: number }>({ tableId: '', ts: 0 });
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const blueprintInputRef = useRef<HTMLInputElement | null>(null);

  // Reservation sidebar filters
  const [queueTab, setQueueTab] = useState<'unassigned' | 'assigned' | 'all'>('unassigned');
  const [queueSearch, setQueueSearch] = useState<string>('');
  const [queueTierFilter, setQueueTierFilter] = useState<'ALL' | 'Standard' | 'Silver' | 'Gold'>('ALL');
  const [queueDeckFilter, setQueueDeckFilter] = useState<'ALL' | DeckFloor>('ALL');

  // Confirmation & modal states
  const [confirmClearStep, setConfirmClearStep] = useState<'none' | 'auto' | 'all' | 'reset_layout'>('none');
  const [tableModal, setTableModal] = useState<TableEditorState | null>(null);
  const [lastAutoSummary, setLastAutoSummary] = useState<{
    tripLabel: string;
    allocated: number;
    splits: number;
    unallocated: Array<{ reservationId: string; guestName: string; reason: string }>;
  } | null>(null);

  useEffect(() => {
    if (!isSuperAdmin && workspaceMode === 'layout') {
      setWorkspaceMode('allocate');
    }
  }, [isSuperAdmin, workspaceMode]);

  useEffect(() => {
    setHoveredTableId(null);
    setTouchedTableId(null);
  }, [selectedDate, selectedTripKey, selectedDeck, workspaceMode]);

  useEffect(() => {
    if (!touchedTableId) return;
    const handleOutsideTouch = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-vessel-table-id]')) {
        setTouchedTableId(null);
      }
    };
    window.addEventListener('pointerdown', handleOutsideTouch);
    return () => window.removeEventListener('pointerdown', handleOutsideTouch);
  }, [touchedTableId]);

  const activeTripSpec = useMemo(() => getTripSpec(selectedTripKey), [selectedTripKey]);
  const activeDeckSpec = useMemo(() => DECK_CAPACITY_SPECS[selectedDeck], [selectedDeck]);
  const activeBlueprint = deckBlueprints[selectedDeck] || null;

  // Quick date chips from actual reservations
  const availableBookingDates = useMemo(() => {
    const counts = new Map<string, number>();
    reservations.forEach((r) => {
      if (isReservationSeatable(r, productMap)) {
        counts.set(r.date, (counts.get(r.date) || 0) + 1);
      }
    });
    const today = getTodayLocalDate();
    if (!counts.has(today)) counts.set(today, 0);
    return Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(0, 6);
  }, [reservations, productMap]);

  // All seatable reservations on selected date
  const seatableDateReservations = useMemo(
    () =>
      reservations.filter(
        (r) => r.date === selectedDate && isReservationSeatable(r, productMap)
      ),
    [reservations, selectedDate, productMap]
  );

  // Per-trip party counts for the selected date
  const tripBookingCounts = useMemo(() => {
    const map: Record<TripScheduleKey, number> = { brunch: 0, sunset: 0, dinner: 0 };
    seatableDateReservations.forEach((r) => {
      const k = resolveTripKeyFromTimeSlot(r.timeSlot, r.productTitle);
      map[k] += 1;
    });
    return map;
  }, [seatableDateReservations]);

  // Reservations strictly for the ACTIVE trip (Brunch, Sunset, or Dinner)
  const tripReservations = useMemo(
    () =>
      seatableDateReservations.filter(
        (r) => resolveTripKeyFromTimeSlot(r.timeSlot, r.productTitle) === selectedTripKey
      ),
    [seatableDateReservations, selectedTripKey]
  );

  const reservationMap = useMemo(
    () => new Map(reservations.map((r) => [r.id, r])),
    [reservations]
  );

  // Allocations isolated strictly to (selectedDate + selectedTripKey)
  const tripAllocations = useMemo(() => {
    return tableAllocations.filter((a) => {
      if (a.date !== selectedDate) return false;
      const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
      if (aTrip !== selectedTripKey) return false;
      const res = reservationMap.get(a.reservationId);
      if (!res || res.manifestStatus === 'Cancelled' || res.manifestStatus === 'No Show') {
        return false;
      }
      return true;
    });
  }, [tableAllocations, selectedDate, selectedTripKey, reservationMap]);

  const allocationsByReservation = useMemo(() => {
    const map = new Map<string, TableAllocation[]>();
    tripAllocations.forEach((a) => {
      const list = map.get(a.reservationId) || [];
      list.push(a);
      map.set(a.reservationId, list);
    });
    return map;
  }, [tripAllocations]);

  const allocationsByTable = useMemo(() => {
    const map = new Map<string, TableAllocation[]>();
    tripAllocations.forEach((a) => {
      const list = map.get(a.tableId) || [];
      list.push(a);
      map.set(a.tableId, list);
    });
    return map;
  }, [tripAllocations]);

  const tableMap = useMemo(
    () => new Map(vesselTables.map((t) => [t.id, t])),
    [vesselTables]
  );

  const deckTables = useMemo(
    () =>
      vesselTables
        .filter((t) => t.deck === selectedDeck)
        .sort((a, b) => a.code.localeCompare(b.code)),
    [vesselTables, selectedDeck]
  );

  // Per-row stats on Left & Right wings for the active deck and trip
  const deckRowStats = useMemo(() => {
    const totalRows = Math.max(
      DECK_ROW_COUNT[selectedDeck],
      ...deckTables.map((t) => resolveTableRow(t))
    );
    const rows: Array<{
      rowNumber: number;
      yPct: number;
      leftChairs: number;
      rightChairs: number;
      leftSeated: number;
      rightSeated: number;
    }> = [];

    for (let r = 1; r <= totalRows; r += 1) {
      const leftInRow = deckTables.filter(
        (t) => resolveTableSide(t) === 'left' && resolveTableRow(t) === r
      );
      const rightInRow = deckTables.filter(
        (t) => resolveTableSide(t) === 'right' && resolveTableRow(t) === r
      );

      let leftSeated = 0;
      let rightSeated = 0;
      leftInRow.forEach((t) => {
        const allocs = allocationsByTable.get(t.id) || [];
        leftSeated += allocs.reduce((s, a) => s + a.seatsAllocated, 0);
      });
      rightInRow.forEach((t) => {
        const allocs = allocationsByTable.get(t.id) || [];
        rightSeated += allocs.reduce((s, a) => s + a.seatsAllocated, 0);
      });

      rows.push({
        rowNumber: r,
        yPct: getRowAnchorY(selectedDeck, r),
        leftChairs: leftInRow.reduce((s, t) => s + t.chairs, 0),
        rightChairs: rightInRow.reduce((s, t) => s + t.chairs, 0),
        leftSeated,
        rightSeated
      });
    }
    return rows;
  }, [selectedDeck, deckTables, allocationsByTable]);

  // Left/Right side and Deck capacity metrics for current date + trip
  const metrics = useMemo(() => {
    const activeDeckTables = vesselTables.filter((t) => t.deck === selectedDeck && t.active);
    const leftTables = activeDeckTables.filter((t) => resolveTableSide(t) === 'left');
    const rightTables = activeDeckTables.filter((t) => resolveTableSide(t) === 'right');

    const leftConfiguredChairs = leftTables.reduce((s, t) => s + t.chairs, 0);
    const rightConfiguredChairs = rightTables.reduce((s, t) => s + t.chairs, 0);
    const totalConfiguredChairs = leftConfiguredChairs + rightConfiguredChairs;

    const deckAllocs = tripAllocations.filter((a) => a.deck === selectedDeck);
    const occupiedOnDeckIds = new Set(deckAllocs.map((a) => a.tableId));

    let leftSeatedPax = 0;
    let rightSeatedPax = 0;
    deckAllocs.forEach((a) => {
      const tbl = tableMap.get(a.tableId);
      if (tbl && resolveTableSide(tbl) === 'left') {
        leftSeatedPax += a.seatsAllocated;
      } else {
        rightSeatedPax += a.seatsAllocated;
      }
    });

    const totalSeatedOnDeck = leftSeatedPax + rightSeatedPax;
    const unassignedReservations = tripReservations.filter(
      (r) => !allocationsByReservation.has(r.id)
    );
    const assignedReservations = tripReservations.filter((r) =>
      allocationsByReservation.has(r.id)
    );

    const totalParties = tripReservations.length;
    const assignedPct =
      totalParties > 0 ? Math.round((assignedReservations.length / totalParties) * 100) : 100;

    return {
      deckTableCount: activeDeckTables.length,
      leftConfiguredChairs,
      rightConfiguredChairs,
      totalConfiguredChairs,
      leftSeatedPax,
      rightSeatedPax,
      totalSeatedOnDeck,
      occupiedDeckTables: occupiedOnDeckIds.size,
      freeDeckTables: Math.max(0, activeDeckTables.length - occupiedOnDeckIds.size),
      unassignedCount: unassignedReservations.length,
      assignedCount: assignedReservations.length,
      totalParties,
      assignedPct
    };
  }, [vesselTables, selectedDeck, tripAllocations, tripReservations, allocationsByReservation, tableMap]);

  // Filtered reservation queue
  const filteredQueueReservations = useMemo(() => {
    const search = queueSearch.trim().toLowerCase();
    return tripReservations
      .filter((res) => {
        const isAssigned = allocationsByReservation.has(res.id);
        if (queueTab === 'unassigned' && isAssigned) return false;
        if (queueTab === 'assigned' && !isAssigned) return false;
        const deck = resolveReservationDeck(res, productMap);
        if (queueDeckFilter !== 'ALL' && deck !== queueDeckFilter) return false;
        const tier = resolveReservationPackageTier(res, productMap);
        if (queueTierFilter !== 'ALL' && tier !== queueTierFilter) return false;
        if (search) {
          const hay = `${res.id} ${res.customer.name} ${res.packageName} ${res.productTitle} ${res.otaBookingRef || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aAssigned = allocationsByReservation.has(a.id) ? 1 : 0;
        const bAssigned = allocationsByReservation.has(b.id) ? 1 : 0;
        if (aAssigned !== bAssigned) return aAssigned - bAssigned;
        return b.totalGuests - a.totalGuests;
      });
  }, [
    tripReservations,
    allocationsByReservation,
    queueTab,
    queueDeckFilter,
    queueTierFilter,
    queueSearch,
    productMap
  ]);

  const selectedReservation = useMemo(
    () => (selectedReservationId ? reservationMap.get(selectedReservationId) || null : null),
    [selectedReservationId, reservationMap]
  );

  const selectedReservationDeck = useMemo(
    () =>
      selectedReservation ? resolveReservationDeck(selectedReservation, productMap) : null,
    [selectedReservation, productMap]
  );

  const selectedReservationTier = useMemo(
    () =>
      selectedReservation ? resolveReservationPackageTier(selectedReservation, productMap) : null,
    [selectedReservation, productMap]
  );

  const selectedTable = useMemo(
    () => (selectedTableId ? tableMap.get(selectedTableId) || null : null),
    [selectedTableId, tableMap]
  );

  const handleSelectReservationToSeat = (res: Reservation) => {
    if (selectedReservationId === res.id) {
      setSelectedReservationId(null);
      return;
    }
    setSelectedReservationId(res.id);
    setSelectedTableId(null);
    setTouchedTableId(null);
    const resDeck = resolveReservationDeck(res, productMap);
    if (resDeck === 'Main Deck' || resDeck === 'Upper Deck') {
      setSelectedDeck(resDeck);
    }
    if (workspaceMode === 'layout') {
      setWorkspaceMode('allocate');
    }
    setTimeout(() => {
      canvasRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleSeatReservationAtTable = (resId: string, table: VesselTable) => {
    const res = reservationMap.get(resId);
    if (!res) return;

    const result = allocateReservationToTable({
      reservationId: resId,
      tableId: table.id,
      seatsAllocated: res.totalGuests,
      replaceExistingForReservation: true
    });

    if (!result.ok) {
      notify(result.error || 'Could not assign table.', 'error');
      return;
    }

    const resDeck = resolveReservationDeck(res, productMap);
    const crossDeckNote =
      resDeck !== 'N/A' && resDeck !== table.deck
        ? ` (Cross-deck override from ${resDeck} to ${table.deck})`
        : '';

    notify(
      `Seated ${res.customer.name} (${res.totalGuests} pax) at ${table.code} for ${activeTripSpec.label}${crossDeckNote}.`,
      'success'
    );
    setSelectedReservationId(null);
    setSelectedTableId(table.id);
  };

  // Pointer drag rearrangement on floor plan (Super Admin only)
  useEffect(() => {
    if (!draggingTableId || !isSuperAdmin || workspaceMode !== 'layout') return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = canvasRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      let pctX = ((e.clientX - rect.left) / rect.width) * 100;
      let pctY = ((e.clientY - rect.top) / rect.height) * 100;
      if (snapToGrid) {
        pctX = Math.round(pctX / 2) * 2;
        pctY = Math.round(pctY / 2) * 2;
      } else {
        pctX = Math.round(pctX * 10) / 10;
        pctY = Math.round(pctY * 10) / 10;
      }

      pctX = Math.max(8, Math.min(92, pctX));
      pctY = Math.max(16, Math.min(91, pctY));
      const nextSide: DeckSide = pctX <= 50 ? 'left' : 'right';
      const targetTable = tableMap.get(draggingTableId);
      const nextRow = resolveTableRow({
        deck: targetTable?.deck || selectedDeck,
        y: pctY
      });
      const snappedY = snapToGrid
        ? getRowAnchorY(targetTable?.deck || selectedDeck, nextRow)
        : pctY;

      didDragMoveRef.current = true;
      const res = updateVesselTable(draggingTableId, {
        x: pctX,
        y: snappedY,
        side: nextSide,
        rowNumber: nextRow
      });
      if (!res.ok) {
        dragBlockedMsgRef.current = res.error || 'Row capacity limit reached (max 8 pax per row).';
      } else {
        dragBlockedMsgRef.current = null;
      }
    };

    const handlePointerUp = () => {
      if (dragBlockedMsgRef.current) {
        notify(dragBlockedMsgRef.current, 'warning');
        dragBlockedMsgRef.current = null;
      }
      setDraggingTableId(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingTableId, isSuperAdmin, workspaceMode, snapToGrid, updateVesselTable, tableMap, selectedDeck, notify]);

  // Handle PDF or Image Floor Plan Upload (Super Admin)
  const handleBlueprintUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isSuperAdmin) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
      notify('Please upload a valid PDF or image file (PNG, JPG, WEBP, SVG).', 'error');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      notify('File exceeds 8 MB limit. Please upload a smaller floor plan file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        notify('Could not read uploaded floor plan file.', 'error');
        return;
      }
      const res = setDeckBlueprint(selectedDeck, {
        deck: selectedDeck,
        fileName: file.name,
        mimeType: isPdf ? 'application/pdf' : file.type || 'image/png',
        dataUrl,
        opacity: 0.35,
        uploadedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
        uploadedBy: currentUser?.name || 'Super Admin'
      });
      if (res.ok) {
        setShowBlueprintUnderlay(true);
        setWorkspaceMode('layout');
        notify(
          `Loaded "${file.name}" behind ${selectedDeck}. Drag tables or click Add Table to match the layout.`,
          'success'
        );
      } else {
        notify(res.error || 'Upload rejected.', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  // Open Create Table Modal (automatically picks a row with remaining <= 8 capacity)
  const openCreateTableModal = (preferredSide: DeckSide = 'left', presetChairs = 4) => {
    if (!isSuperAdmin) return;
    const clampedPreset = Math.max(2, Math.min(MAX_CHAIRS_PER_TABLE, presetChairs));
    const maxRows = Math.max(DECK_ROW_COUNT[selectedDeck], 7);
    let chosenSide: DeckSide = preferredSide;
    let chosenRow = 1;
    let foundOpenRow = false;

    for (const candidateSide of [
      preferredSide,
      preferredSide === 'left' ? ('right' as DeckSide) : ('left' as DeckSide)
    ]) {
      for (let r = 1; r <= maxRows; r += 1) {
        const used = getRowConfiguredChairs(vesselTables, selectedDeck, candidateSide, r);
        if (used + clampedPreset <= MAX_PAX_PER_SIDE_ROW) {
          chosenSide = candidateSide;
          chosenRow = r;
          foundOpenRow = true;
          break;
        }
      }
      if (foundOpenRow) break;
    }

    if (!foundOpenRow) {
      chosenRow = Math.min(8, maxRows + 1);
    }

    const deckPrefix = selectedDeck === 'Main Deck' ? 'MD' : 'UD';
    const sideChar = chosenSide === 'left' ? 'L' : 'R';
    const prefix = `${deckPrefix}-${sideChar}`;
    const existingNums = vesselTables
      .filter((t) => t.code.startsWith(prefix))
      .map((t) => parseInt(t.code.replace(prefix, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const nextNum = (existingNums.length > 0 ? Math.max(...existingNums) : 0) + 1;

    const usedInChosenRow = getRowConfiguredChairs(vesselTables, selectedDeck, chosenSide, chosenRow);
    const defaultX =
      chosenSide === 'left'
        ? clampedPreset === 8
          ? 22
          : usedInChosenRow === 0
          ? 14
          : 31
        : clampedPreset === 8
        ? 78
        : usedInChosenRow === 0
        ? 69
        : 86;

    setTableModal({
      mode: 'create',
      code: `${prefix}${nextNum}`,
      label: `${chosenSide === 'left' ? 'Port' : 'Starboard'} Row ${chosenRow} ${clampedPreset}-Pax`,
      deck: selectedDeck,
      side: chosenSide,
      rowNumber: chosenRow,
      chairs: clampedPreset,
      shape: getShapeForChairs(clampedPreset),
      zone: `Row ${chosenRow} · ${chosenSide === 'left' ? 'Left Wing' : 'Right Wing'}`,
      tierPreference: selectedDeck === 'Upper Deck' ? 'Gold' : 'Silver',
      x: defaultX,
      y: getRowAnchorY(selectedDeck, chosenRow),
      rotation: 0,
      active: true,
      notes: ''
    });
  };

  const openEditTableModal = (tbl: VesselTable) => {
    if (!isSuperAdmin) return;
    const safeChairs = Math.min(MAX_CHAIRS_PER_TABLE, tbl.chairs);
    setTableModal({
      mode: 'edit',
      id: tbl.id,
      code: tbl.code,
      label: tbl.label,
      deck: tbl.deck,
      side: resolveTableSide(tbl),
      rowNumber: resolveTableRow(tbl),
      chairs: safeChairs,
      shape: getShapeForChairs(safeChairs),
      zone: tbl.zone,
      tierPreference: tbl.tierPreference,
      x: tbl.x,
      y: tbl.y,
      rotation: tbl.rotation || 0,
      active: tbl.active,
      notes: tbl.notes || ''
    });
  };

  const handleSaveTableModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tableModal || !isSuperAdmin) return;

    const alignedX =
      tableModal.side === 'left' ? Math.min(35, tableModal.x) : Math.max(65, tableModal.x);
    const alignedY = getRowAnchorY(tableModal.deck, tableModal.rowNumber);

    if (tableModal.mode === 'create') {
      const res = addVesselTable({
        code: tableModal.code,
        label: tableModal.label,
        deck: tableModal.deck,
        side: tableModal.side,
        rowNumber: tableModal.rowNumber,
        chairs: tableModal.chairs,
        shape: tableModal.shape,
        zone: tableModal.zone,
        tierPreference: tableModal.tierPreference,
        x: alignedX,
        y: alignedY,
        rotation: tableModal.rotation,
        active: tableModal.active,
        notes: tableModal.notes
      });
      if (!res.ok) {
        notify(res.error || 'Could not create table.', 'error');
        return;
      }
      if (res.table) {
        setSelectedDeck(res.table.deck);
        setSelectedTableId(res.table.id);
      }
      notify(
        `Created table ${tableModal.code.toUpperCase()} (${tableModal.chairs}-pax, ${tableModal.side} side · Row ${tableModal.rowNumber}).`,
        'success'
      );
      setTableModal(null);
      return;
    }

    if (tableModal.id) {
      const res = updateVesselTable(tableModal.id, {
        code: tableModal.code,
        label: tableModal.label,
        deck: tableModal.deck,
        side: tableModal.side,
        rowNumber: tableModal.rowNumber,
        chairs: tableModal.chairs,
        shape: tableModal.shape,
        zone: tableModal.zone,
        tierPreference: tableModal.tierPreference,
        x: alignedX,
        y: alignedY,
        rotation: tableModal.rotation,
        active: tableModal.active,
        notes: tableModal.notes
      });
      if (!res.ok) {
        notify(res.error || 'Could not update table.', 'error');
        return;
      }
      setSelectedDeck(tableModal.deck);
      notify(`Updated ${tableModal.code.toUpperCase()}.`, 'success');
      setTableModal(null);
    }
  };

  const handleRunAutoAllocate = (rebalanceAuto: boolean) => {
    const res = autoAllocateTablesForDate({
      date: selectedDate,
      tripFilter: selectedTripKey,
      deckFilter: 'ALL',
      preserveManualOnly: rebalanceAuto
    });

    setLastAutoSummary({
      tripLabel: `${activeTripSpec.label} (${activeTripSpec.timeRange})`,
      allocated: res.allocatedReservationCount,
      splits: res.multiTableSplitCount,
      unallocated: res.unallocated.map((u) => ({
        reservationId: u.reservationId,
        guestName: u.guestName,
        reason: u.reason
      }))
    });

    if (res.allocatedReservationCount > 0) {
      notify(
        `Auto-allocated ${res.allocatedReservationCount} booking(s) for ${activeTripSpec.label} across Main & Upper Deck.`,
        'success'
      );
    } else if (res.unallocated.length > 0) {
      notify(
        `No new allocations placed for ${activeTripSpec.label} (${res.unallocated.length} exceeded capacity).`,
        'warning'
      );
    } else {
      notify(
        `All active reservations for ${activeTripSpec.label} already have table assignments.`,
        'info'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Hidden File Input for PDF/Image Blueprint Upload */}
      <input
        ref={blueprintInputRef}
        type="file"
        accept="image/*,.pdf,application/pdf"
        onChange={handleBlueprintUpload}
        className="hidden"
      />

      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Table &amp; Deck Floor Plan Management
            </h1>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] border text-[11px] font-semibold ${
                isSuperAdmin
                  ? 'bg-[#eef3fb] border-[#00388f]/20 text-[#00388f]'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              {isSuperAdmin ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Super Admin · Layout Designer &amp; Allocation
                </>
              ) : (
                <>
                  <Users className="w-3.5 h-3.5" />
                  {getStaffRoleDisplayLabel(currentUser?.department)} · Guest Table Allocation
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Main Deck (85 pax max · 42/side) &amp; Upper Deck (110 pax max · 55/side) with max 8 chairs per table, max 8 pax per row on each side, 2-side chair seating (2-pax Square, 4/6/8-pax Rectangular), center buffet, and front Tanoura stage.
          </p>
        </div>

        {/* Mode & Primary Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin ? (
            <div className="inline-flex bg-[#f4f5f8] border border-slate-200 rounded-[8px] p-1">
              <button
                type="button"
                onClick={() => setWorkspaceMode('allocate')}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  workspaceMode === 'allocate'
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Armchair className="w-3.5 h-3.5" />
                Allocate Guests
              </button>
              <button
                type="button"
                onClick={() => {
                  setWorkspaceMode('layout');
                  setSelectedReservationId(null);
                }}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  workspaceMode === 'layout'
                    ? 'bg-white text-[#00388f] border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Move className="w-3.5 h-3.5" />
                Edit Layout
              </button>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[8px] bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              Layout Editing: Super Admin Only
            </div>
          )}

          {isSuperAdmin && (
            <>
              <button
                type="button"
                onClick={() => blueprintInputRef.current?.click()}
                className="min-h-[40px] px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4 text-[#00388f]" />
                Upload PDF / Image Plan
              </button>

              <button
                type="button"
                onClick={() => openCreateTableModal('left', 4)}
                className="min-h-[40px] px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4 text-[#00388f]" />
                Add Table
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => handleRunAutoAllocate(false)}
            className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Wand2 className="w-4 h-4" />
            Auto-Allocate {activeTripSpec.label}
          </button>
        </div>
      </div>

      {/* Trip Selector Tabs: Brunch (12:30-2:00 PM), Sunset (5:00-6:30 PM), Dinner (8:30-10:30 PM) */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1">
            {CRUISE_TRIPS.map((trip) => {
              const isSelected = selectedTripKey === trip.key;
              const partyCount = tripBookingCounts[trip.key];
              const tripSeated = tableAllocations
                .filter((a) => {
                  const aTrip = a.tripKey || resolveTripKeyFromTimeSlot(a.timeSlot);
                  const res = reservationMap.get(a.reservationId);
                  return (
                    a.date === selectedDate &&
                    aTrip === trip.key &&
                    res &&
                    res.manifestStatus !== 'Cancelled' &&
                    res.manifestStatus !== 'No Show'
                  );
                })
                .reduce((s, a) => s + a.seatsAllocated, 0);

              return (
                <button
                  key={trip.key}
                  type="button"
                  onClick={() => {
                    setSelectedTripKey(trip.key);
                    setSelectedReservationId(null);
                    setSelectedTableId(null);
                    setLastAutoSummary(null);
                  }}
                  className={`p-3 rounded-[10px] border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#00388f] border-[#00388f] text-white'
                      : 'bg-[#f8fafc] border-slate-200 text-slate-800 hover:border-[#00388f]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{trip.label}</span>
                    <span
                      className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded-[4px] ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      {partyCount} Bookings · {tripSeated} Pax Seated
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-xs font-mono ${
                      isSelected ? 'text-blue-100' : 'text-slate-500'
                    }`}
                  >
                    {trip.timeRange}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setLastAutoSummary(null);
                }}
                className="bg-transparent text-xs font-semibold font-mono text-slate-900 focus:outline-none"
                aria-label="Sailing Date"
              />
            </div>

            <button
              type="button"
              onClick={() => handleRunAutoAllocate(true)}
              className="min-h-[38px] px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
              title="Keep manual pins and re-balance auto seats for this trip"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#00388f]" />
              Re-Balance Auto
            </button>

            {confirmClearStep === 'none' ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClearStep('auto')}
                  className="min-h-[38px] px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Clear Auto
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearStep('all')}
                  className="min-h-[38px] px-3 py-1.5 rounded-[8px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-medium text-rose-700 cursor-pointer"
                >
                  Clear Trip
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 rounded-[8px] px-2.5 py-1">
                <span className="text-[11px] font-semibold text-amber-900">
                  {confirmClearStep === 'auto'
                    ? `Clear auto seats (${activeTripSpec.label})?`
                    : confirmClearStep === 'all'
                    ? `Clear all seats (${activeTripSpec.label})?`
                    : `Reset ${selectedDeck} layout?`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmClearStep === 'reset_layout') {
                      const res = resetDefaultDeckLayout(selectedDeck);
                      if (res.ok) notify(`Restored default ${selectedDeck} layout.`, 'info');
                    } else {
                      const count = clearDateTableAllocations(selectedDate, {
                        autoOnly: confirmClearStep === 'auto',
                        tripKey: selectedTripKey
                      });
                      notify(
                        `Cleared ${count} assignment(s) for ${activeTripSpec.label}.`,
                        'info'
                      );
                    }
                    setConfirmClearStep('none');
                  }}
                  className="px-2 py-1 rounded-[4px] bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearStep('none')}
                  className="px-2 py-1 rounded-[4px] bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Deck Switcher + Quick Sailing Date Chips */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {(['Main Deck', 'Upper Deck'] as DeckFloor[]).map((deck) => {
              const isSelected = selectedDeck === deck;
              const spec = DECK_CAPACITY_SPECS[deck];
              const deckSeated = tripAllocations
                .filter((a) => a.deck === deck)
                .reduce((s, a) => s + a.seatsAllocated, 0);
              return (
                <button
                  key={deck}
                  type="button"
                  onClick={() => {
                    setSelectedDeck(deck);
                    setSelectedTableId(null);
                  }}
                  className={`min-h-[40px] px-4 py-2 rounded-[8px] border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-[#f4f5f8]'
                  }`}
                >
                  <Compass className="w-4 h-4" />
                  <span>{deck}</span>
                  <span
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded-[4px] ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {deckSeated}/{spec.maxTotalPax} Pax ({spec.maxPerSidePax}/side)
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 mr-1">Dates:</span>
            {availableBookingDates.map(([dateVal, count]) => {
              const isToday = dateVal === getTodayLocalDate();
              const isActive = dateVal === selectedDate;
              return (
                <button
                  key={dateVal}
                  type="button"
                  onClick={() => {
                    setSelectedDate(dateVal);
                    setLastAutoSummary(null);
                  }}
                  className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#eef3fb] border-[#00388f] text-[#00388f]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {isToday ? `Today (${dateVal})` : dateVal} · {count}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Wing & Deck Capacity KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-[12px] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {selectedDeck} Cap
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.totalSeatedOnDeck} / {activeDeckSpec.maxTotalPax}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {metrics.totalConfiguredChairs} chairs configured ({metrics.deckTableCount} tables)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[12px] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Left Seating Wing
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.leftSeatedPax} / {activeDeckSpec.maxPerSidePax}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {metrics.leftConfiguredChairs} chairs on Left side
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[12px] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Right Seating Wing
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {metrics.rightSeatedPax} / {activeDeckSpec.maxPerSidePax}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {metrics.rightConfiguredChairs} chairs on Right side
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[12px] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Unassigned ({activeTripSpec.label})
          </p>
          <p
            className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
              metrics.unassignedCount > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {metrics.unassignedCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            of {metrics.totalParties} bookings on this trip
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-[12px] p-4 col-span-2 lg:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Trip Coverage
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#00388f]">
            {metrics.assignedPct}%
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {metrics.freeDeckTables} open tables on {selectedDeck}
          </p>
        </div>
      </div>

      {/* Uploaded PDF / Image Floor Plan Controls Strip (when active on current deck) */}
      {activeBlueprint && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-2.5 py-1 rounded-[4px] bg-[#eef3fb] text-[#00388f] font-semibold inline-flex items-center gap-1.5">
              {activeBlueprint.mimeType === 'application/pdf' ? (
                <FileText className="w-3.5 h-3.5" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5" />
              )}
              Uploaded Blueprint: {activeBlueprint.fileName}
            </span>
            <span className="text-slate-500">
              Uploaded by {activeBlueprint.uploadedBy} ({activeBlueprint.uploadedAt})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isSuperAdmin && (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700">
                <span>Opacity</span>
                <input
                  type="range"
                  min={10}
                  max={90}
                  value={Math.round(activeBlueprint.opacity * 100)}
                  onChange={(e) =>
                    updateDeckBlueprintOpacity(selectedDeck, Number(e.target.value) / 100)
                  }
                  className="w-24 accent-[#00388f]"
                />
                <span className="font-mono text-[11px] w-8">
                  {Math.round(activeBlueprint.opacity * 100)}%
                </span>
              </label>
            )}

            <button
              type="button"
              onClick={() => setShowBlueprintUnderlay((v) => !v)}
              className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              {showBlueprintUnderlay ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  Hide Underlay
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Show Underlay
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setBlueprintSplitPreview((v) => !v)}
              className={`px-2.5 py-1.5 rounded-[6px] border text-xs font-semibold cursor-pointer ${
                blueprintSplitPreview
                  ? 'bg-[#eef3fb] border-[#00388f] text-[#00388f]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {blueprintSplitPreview ? 'Close Side Preview' : 'Side-by-Side Preview'}
            </button>

            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  setDeckBlueprint(selectedDeck, null);
                  setBlueprintSplitPreview(false);
                  notify(`Removed floor plan blueprint for ${selectedDeck}.`, 'info');
                }}
                className="px-2.5 py-1.5 rounded-[6px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
              >
                Remove Plan
              </button>
            )}
          </div>
        </div>
      )}

      {/* Optional Side-by-Side Reference Preview for PDF/Image */}
      {activeBlueprint && blueprintSplitPreview && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Reference Floor Plan Preview · {activeBlueprint.fileName}
            </h3>
            <button
              type="button"
              onClick={() => setBlueprintSplitPreview(false)}
              className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="h-[340px] rounded-[8px] border border-slate-200 bg-slate-50 overflow-hidden">
            {activeBlueprint.mimeType === 'application/pdf' ? (
              <iframe
                src={activeBlueprint.dataUrl}
                title={`Floor Plan PDF - ${activeBlueprint.fileName}`}
                className="w-full h-full border-0"
              />
            ) : (
              <img
                src={activeBlueprint.dataUrl}
                alt={activeBlueprint.fileName}
                className="w-full h-full object-contain"
              />
            )}
          </div>
        </div>
      )}

      {/* Auto-Allocation Report Banner */}
      {lastAutoSummary && (
        <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {lastAutoSummary.tripLabel}: Auto-allocated {lastAutoSummary.allocated} booking(s)
                {lastAutoSummary.splits > 0
                  ? ` (${lastAutoSummary.splits} large group split across adjacent tables)`
                  : ''}
              </span>
            </div>
            {lastAutoSummary.unallocated.length > 0 && (
              <div className="mt-1 space-y-1 pl-6">
                {lastAutoSummary.unallocated.map((item) => (
                  <p key={item.reservationId} className="text-xs text-amber-800 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>
                      <strong>{item.guestName}</strong> ({item.reservationId}): {item.reason}
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLastAutoSummary(null)}
            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer self-start"
            aria-label="Dismiss summary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Seating Selection Helper Banner */}
      {selectedReservation && workspaceMode === 'allocate' && (
        <div className="bg-[#eef3fb] border border-[#00388f]/30 rounded-[12px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-900">
            <Armchair className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold text-[#00388f]">
                Seating Party ({activeTripSpec.label}): {selectedReservation.customer.name}
              </span>{' '}
              <span className="font-mono font-semibold">
                ({selectedReservation.totalGuests} Pax)
              </span>{' '}
              · <span>{selectedReservation.packageName}</span> ·{' '}
              <span className="font-semibold">
                Target: {selectedReservationDeck} ({selectedReservationTier} Tier)
              </span>{' '}
              — click any available table with {selectedReservation.totalGuests}+ chairs on the left or right wing.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSelectedReservationId(null)}
            className="px-3 py-1.5 rounded-[6px] bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            Cancel Selection
          </button>
        </div>
      )}

      {/* Full-Width Workspace: Full-Width Deck Floor Plan + Full-Width Reservation Allocation Queue */}
      <div className="space-y-5 w-full">
        {/* FULL-WIDTH: Interactive Vessel Deck Floor Plan Canvas */}
        <div className="w-full space-y-4">
          <div className="w-full bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-3">
            {/* Floor Plan Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {selectedDeck} · {activeTripSpec.label} ({activeTripSpec.timeRange})
                </h2>
                <p className="text-[11px] text-slate-500">
                  {workspaceMode === 'layout' && isSuperAdmin
                    ? 'Edit Mode: Drag tables onto Left or Right rows (max 8 chairs per table & max 8 chairs/pax per row on each side).'
                    : 'Left & Right rows (max 8 pax/row per side) flank the Center Buffet and face the Front Tanoura Stage. Hover or tap an allocated table to view guest name.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {workspaceMode === 'layout' && isSuperAdmin && (
                  <>
                    <div className="flex items-center gap-1 bg-[#f4f5f8] border border-slate-200 rounded-[6px] p-1">
                      <span className="text-[11px] font-semibold text-slate-600 px-1.5">
                        Quick Add:
                      </span>
                      {ALLOWED_CHAIR_PRESETS.map((pax) => (
                        <button
                          key={pax}
                          type="button"
                          onClick={() => openCreateTableModal('left', pax)}
                          className="px-2 py-1 rounded-[4px] bg-white border border-slate-200 hover:border-[#00388f] text-[11px] font-mono font-bold text-slate-800 cursor-pointer"
                          title={`Create ${pax}-pax table`}
                        >
                          +{pax}P
                        </button>
                      ))}
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-slate-50">
                      <input
                        type="checkbox"
                        checked={snapToGrid}
                        onChange={(e) => setSnapToGrid(e.target.checked)}
                        className="rounded border-slate-300 text-[#00388f]"
                      />
                      Snap Grid
                    </label>

                    <button
                      type="button"
                      onClick={() => setConfirmClearStep('reset_layout')}
                      className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                    >
                      Restore Default
                    </button>
                  </>
                )}

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-white border border-slate-400 inline-block" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-[#eef3fb] border border-[#00388f] inline-block" />
                    Assigned
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-emerald-100 border border-emerald-600 inline-block" />
                    Checked In
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Vessel Blueprint Floor Plan Canvas */}
            <div className="overflow-x-auto pb-1 w-full">
              <div
                ref={canvasRef}
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) {
                    setTouchedTableId(null);
                  }
                }}
                className="relative w-full min-w-[780px] h-[780px] rounded-[12px] border border-slate-200 bg-[#f8fafc] select-none overflow-hidden"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)',
                  backgroundSize: '24px 24px'
                }}
              >
                {/* Uploaded PDF or Image Floor Plan Underlay */}
                {activeBlueprint && showBlueprintUnderlay && (
                  <div
                    className="absolute inset-0 pointer-events-none z-0"
                    style={{ opacity: activeBlueprint.opacity }}
                  >
                    {activeBlueprint.mimeType === 'application/pdf' ? (
                      <iframe
                        src={`${activeBlueprint.dataUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                        title={`Underlay Blueprint ${activeBlueprint.fileName}`}
                        className="w-full h-full border-0 pointer-events-none"
                      />
                    ) : (
                      <img
                        src={activeBlueprint.dataUrl}
                        alt={activeBlueprint.fileName}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    )}
                  </div>
                )}

                {/* FRONT (TOP): Tanoura Dance & Live Performance Stage */}
                <div
                  className="absolute left-4 right-4 top-2.5 h-[56px] rounded-[10px] border-2 border-amber-300 bg-amber-50/90 flex items-center justify-between px-5 pointer-events-none z-[1]"
                >
                  <span className="text-[11px] font-mono font-semibold text-amber-800 uppercase">
                    Bow / Front
                  </span>
                  <div className="flex items-center gap-2 text-amber-900">
                    <Music2 className="w-4 h-4 text-amber-700" />
                    <span className="text-xs font-bold uppercase tracking-wider">
                      {activeDeckSpec.frontFeature}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-amber-800 uppercase">
                    All Tables Face Stage
                  </span>
                </div>

                {/* LEFT WING HEADER LABEL */}
                <div
                  className="absolute left-3 top-[68px] w-[36%] px-3 py-1 rounded-[6px] bg-white/90 border border-slate-200 flex items-center justify-between pointer-events-none z-[1]"
                >
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Left Seating Side
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-[#00388f]">
                    {metrics.leftSeatedPax}/{activeDeckSpec.maxPerSidePax} Pax ({metrics.leftConfiguredChairs}C)
                  </span>
                </div>

                {/* RIGHT WING HEADER LABEL */}
                <div
                  className="absolute right-3 top-[68px] w-[36%] px-3 py-1 rounded-[6px] bg-white/90 border border-slate-200 flex items-center justify-between pointer-events-none z-[1]"
                >
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                    Right Seating Side
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-[#00388f]">
                    {metrics.rightSeatedPax}/{activeDeckSpec.maxPerSidePax} Pax ({metrics.rightConfiguredChairs}C)
                  </span>
                </div>

                {/* CENTER BUFFET ROW */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 top-[76px] bottom-4 w-[15%] min-w-[106px] rounded-[10px] border-2 border-dashed border-slate-300 bg-white/90 flex flex-col items-center justify-between py-6 px-2 text-center pointer-events-none z-[1]"
                >
                  <span className="text-[11px] font-mono font-semibold text-slate-500 uppercase">
                    Center Aisle
                  </span>
                  <div className="space-y-2">
                    <div className="w-8 h-8 rounded-[8px] bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto">
                      <Utensils className="w-4 h-4 text-[#00388f]" />
                    </div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-800 leading-snug">
                      {activeDeckSpec.centerFeature}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      5-Star Hot Mains, Live Carving &amp; Salad Stations
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Walkway Access
                  </span>
                </div>

                {/* ROW GUIDES & MAX-8-PAX PER ROW INDICATORS (LEFT & RIGHT WINGS) */}
                {deckRowStats.map((rowStat) => (
                  <React.Fragment key={rowStat.rowNumber}>
                    {/* Left Wing Row Indicator */}
                    <div
                      style={{ top: `${rowStat.yPct}%` }}
                      className="absolute left-1.5 -translate-y-1/2 pointer-events-none z-[1] flex items-center gap-1"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-bold ${
                          rowStat.leftSeated >= MAX_PAX_PER_SIDE_ROW
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white/95 border-slate-200 text-slate-500'
                        }`}
                        title={`Left Wing Row ${rowStat.rowNumber}: ${rowStat.leftSeated} pax seated / ${rowStat.leftChairs} chairs (max 8/row)`}
                      >
                        R{rowStat.rowNumber} · {rowStat.leftChairs}/{MAX_PAX_PER_SIDE_ROW}
                      </span>
                    </div>

                    {/* Right Wing Row Indicator */}
                    <div
                      style={{ top: `${rowStat.yPct}%` }}
                      className="absolute right-1.5 -translate-y-1/2 pointer-events-none z-[1] flex items-center gap-1"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded-[4px] border font-mono text-[10px] font-bold ${
                          rowStat.rightSeated >= MAX_PAX_PER_SIDE_ROW
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white/95 border-slate-200 text-slate-500'
                        }`}
                        title={`Right Wing Row ${rowStat.rowNumber}: ${rowStat.rightSeated} pax seated / ${rowStat.rightChairs} chairs (max 8/row)`}
                      >
                        R{rowStat.rowNumber} · {rowStat.rightChairs}/{MAX_PAX_PER_SIDE_ROW}
                      </span>
                    </div>
                  </React.Fragment>
                ))}

                {/* Rendered Tables (2-Pax Square / 4,6,8-Pax Rectangle · Chairs on 2 Opposite Sides) */}
                {deckTables.map((table) => {
                  const effectiveShape = getShapeForChairs(table.chairs);
                  const box = getTableBoxSize(table);
                  const chairPositions = getChairPositions(
                    table.chairs,
                    effectiveShape,
                    table.rotation || 0
                  );
                  const tblAllocations = allocationsByTable.get(table.id) || [];
                  const primaryAlloc = tblAllocations[0] || null;
                  const primaryGuest = primaryAlloc
                    ? reservationMap.get(primaryAlloc.reservationId) || null
                    : null;
                  const isOccupied = tblAllocations.length > 0;
                  const isCheckedIn = tblAllocations.some(
                    (a) => reservationMap.get(a.reservationId)?.manifestStatus === 'Checked In'
                  );
                  const isSelected = selectedTableId === table.id;
                  const isDragging = draggingTableId === table.id;

                  const fitsSelectedParty =
                    selectedReservation &&
                    table.active &&
                    table.chairs >= selectedReservation.totalGuests &&
                    !isOccupied;
                  const isPackageTierMatch =
                    fitsSelectedParty &&
                    selectedReservationTier &&
                    (table.tierPreference === selectedReservationTier ||
                      table.tierPreference === 'any');

                  let tableSurfaceClass = 'bg-white border-slate-300 text-slate-900 hover:border-[#00388f]';
                  if (!table.active) {
                    tableSurfaceClass =
                      'bg-slate-100 border-dashed border-slate-300 text-slate-400 opacity-75';
                  } else if (isCheckedIn) {
                    tableSurfaceClass = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  } else if (isOccupied) {
                    tableSurfaceClass = 'bg-[#eef3fb] border-[#00388f] text-slate-900';
                  } else if (isPackageTierMatch) {
                    tableSurfaceClass =
                      'bg-amber-50/80 border-amber-500 ring-2 ring-amber-400/50 text-slate-900';
                  } else if (fitsSelectedParty) {
                    tableSurfaceClass =
                      'bg-white border-[#00388f] ring-2 ring-[#00388f]/25 text-slate-900';
                  }

                  const shapeRadiusClass = 'rounded-[8px]';

                  const showGuestPopover =
                    isOccupied &&
                    primaryGuest !== null &&
                    !isDragging &&
                    (hoveredTableId === table.id || touchedTableId === table.id);

                  const popoverVerticalClass =
                    table.y < 32 ? 'top-full mt-3' : 'bottom-full mb-3';
                  const popoverHorizontalClass =
                    table.x < 18
                      ? 'left-0'
                      : table.x > 82
                      ? 'right-0'
                      : 'left-1/2 -translate-x-1/2';

                  return (
                    <div
                      key={table.id}
                      data-vessel-table-id={table.id}
                      style={{
                        left: `${table.x}%`,
                        top: `${table.y}%`,
                        width: `${box.width}px`,
                        height: `${box.height}px`,
                        transform: 'translate(-50%, -50%)'
                      }}
                      className={`absolute transition-shadow ${
                        showGuestPopover
                          ? 'z-50'
                          : isDragging
                          ? 'z-40 scale-[1.03]'
                          : isSelected
                          ? 'z-20'
                          : 'z-10'
                      }`}
                      onMouseEnter={() => {
                        if (Date.now() - lastTouchAtRef.current < 700) return;
                        if (isOccupied) {
                          setHoveredTableId(table.id);
                        }
                      }}
                      onMouseLeave={() => {
                        if (Date.now() - lastTouchAtRef.current < 700) return;
                        setHoveredTableId((curr) => (curr === table.id ? null : curr));
                      }}
                      onTouchStart={() => {
                        lastTouchAtRef.current = Date.now();
                        if (workspaceMode === 'layout' && isSuperAdmin) return;
                        if (!selectedReservation) {
                          if (isOccupied) {
                            const now = Date.now();
                            if (
                              touchHandledRef.current.tableId === table.id &&
                              now - touchHandledRef.current.ts < 250
                            ) {
                              return;
                            }
                            touchHandledRef.current = { tableId: table.id, ts: now };
                            setTouchedTableId((curr) => (curr === table.id ? null : table.id));
                          } else {
                            setTouchedTableId(null);
                          }
                        }
                      }}
                      onPointerDown={(e) => {
                        if (workspaceMode === 'layout' && isSuperAdmin) {
                          e.stopPropagation();
                          didDragMoveRef.current = false;
                          setDraggingTableId(table.id);
                          setSelectedTableId(table.id);
                          return;
                        }
                        if (e.pointerType !== 'mouse') {
                          lastTouchAtRef.current = Date.now();
                          if (!selectedReservation) {
                            if (isOccupied) {
                              const now = Date.now();
                              if (
                                touchHandledRef.current.tableId === table.id &&
                                now - touchHandledRef.current.ts < 250
                              ) {
                                return;
                              }
                              touchHandledRef.current = { tableId: table.id, ts: now };
                              setTouchedTableId((curr) => (curr === table.id ? null : table.id));
                            } else {
                              setTouchedTableId(null);
                            }
                          }
                        }
                      }}
                      onDragOver={(e) => {
                        if (workspaceMode === 'allocate' && draggedReservationId && table.active) {
                          e.preventDefault();
                          setHoverDropTableId(table.id);
                        }
                      }}
                      onDragLeave={() => {
                        if (hoverDropTableId === table.id) setHoverDropTableId(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setHoverDropTableId(null);
                        const droppedResId =
                          e.dataTransfer.getData('text/plain') || draggedReservationId;
                        if (workspaceMode === 'allocate' && droppedResId) {
                          handleSeatReservationAtTable(droppedResId, table);
                          setDraggedReservationId(null);
                        }
                      }}
                      onClick={() => {
                        if (didDragMoveRef.current) {
                          didDragMoveRef.current = false;
                          return;
                        }
                        if (
                          workspaceMode === 'allocate' &&
                          selectedReservation &&
                          table.active
                        ) {
                          handleSeatReservationAtTable(selectedReservation.id, table);
                          setTouchedTableId(null);
                          return;
                        }
                        setSelectedTableId(table.id);
                      }}
                    >
                      {/* Dynamically Rendered Perimeter Chairs */}
                      {chairPositions.map((pos, idx) => {
                        const chairFilled =
                          isOccupied && primaryAlloc && idx < primaryAlloc.seatsAllocated;
                        return (
                          <span
                            key={idx}
                            aria-hidden="true"
                            style={{
                              left: `${pos.leftPct}%`,
                              top: `${pos.topPct}%`,
                              transform: `translate(-50%, -50%) rotate(${pos.angleDeg}deg)`
                            }}
                            className={`absolute w-3.5 h-2.5 rounded-t-[3px] border pointer-events-none ${
                              !table.active
                                ? 'bg-slate-200 border-slate-300'
                                : chairFilled
                                ? isCheckedIn
                                  ? 'bg-emerald-600 border-emerald-700'
                                  : 'bg-[#00388f] border-[#002a6e]'
                                : 'bg-white border-slate-400'
                            }`}
                          />
                        );
                      })}

                      {/* Tabletop Surface */}
                      <div
                        role="button"
                        tabIndex={0}
                        aria-label={
                          isOccupied && primaryGuest
                            ? `Table ${table.code}, assigned to ${primaryGuest.customer.name}`
                            : `Table ${table.code}, ${table.chairs} chairs`
                        }
                        onFocus={() => {
                          if (isOccupied) setHoveredTableId(table.id);
                        }}
                        onBlur={() => {
                          setHoveredTableId((curr) => (curr === table.id ? null : curr));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (
                              workspaceMode === 'allocate' &&
                              selectedReservation &&
                              table.active
                            ) {
                              handleSeatReservationAtTable(selectedReservation.id, table);
                            } else {
                              setSelectedTableId(table.id);
                            }
                          }
                        }}
                        className={`w-full h-full border-2 ${shapeRadiusClass} ${tableSurfaceClass} ${
                          isSelected ? 'ring-2 ring-offset-1 ring-[#00388f]' : ''
                        } ${
                          hoverDropTableId === table.id
                            ? 'ring-2 ring-emerald-500 border-emerald-600 bg-emerald-50/80'
                            : ''
                        } ${
                          workspaceMode === 'layout' && isSuperAdmin
                            ? 'cursor-grab active:cursor-grabbing'
                            : 'cursor-pointer'
                        } flex flex-col items-center justify-center px-1.5 py-0.5 text-center shadow-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00388f]`}
                      >
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[11px] font-bold tracking-tight">
                            {table.code}
                          </span>
                          <span className="text-[11px] font-mono text-slate-500">
                            · {table.chairs}P
                          </span>
                        </div>

                        {isOccupied && primaryGuest ? (
                          <div className="w-full leading-tight">
                            <p className="text-[11px] font-semibold truncate px-0.5 text-slate-900">
                              {primaryGuest.customer.name.split(' ')[0]}
                              {tblAllocations.length > 1 ? ` +${tblAllocations.length - 1}` : ''}
                            </p>
                            <p className="text-[11px] font-mono text-slate-600">
                              {primaryAlloc.seatsAllocated}/{table.chairs} ·{' '}
                              {primaryAlloc.assignmentMode === 'auto' ? 'Auto' : 'Pin'}
                            </p>
                          </div>
                        ) : (
                          <span
                            className={`mt-0.5 px-1.5 py-0 rounded-[3px] border text-[11px] font-semibold leading-tight ${tierBadgeClass(
                              table.tierPreference
                            )}`}
                          >
                            {table.tierPreference === 'any' ? 'Any' : table.tierPreference}
                          </span>
                        )}
                      </div>

                      {/* Guest Name Popover on Desktop Hover or Touch Tap */}
                      {showGuestPopover && (
                        <div
                          role="tooltip"
                          className={`absolute ${popoverVerticalClass} ${popoverHorizontalClass} z-50 min-w-[215px] max-w-[280px] rounded-[8px] bg-white text-slate-900 border-2 border-[#00388f] shadow-xl px-3 py-2.5 text-left pointer-events-none`}
                        >
                          <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-slate-200">
                            <span className="font-mono text-[11px] font-bold text-[#00388f] tracking-wide">
                              {table.code} · {table.chairs}P
                            </span>
                            <span className="text-[11px] font-medium text-slate-600">
                              {table.deck}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {tblAllocations.map((alloc) => {
                              const gRes = reservationMap.get(alloc.reservationId);
                              if (!gRes) return null;
                              return (
                                <div key={alloc.id} className="leading-snug">
                                  <p className="text-xs font-bold text-slate-900">
                                    {gRes.customer.name}
                                  </p>
                                  <p className="text-[11px] text-slate-700">
                                    {alloc.seatsAllocated} Pax · {gRes.packageName}
                                  </p>
                                  <p className="text-[11px] font-mono text-slate-600">
                                    {gRes.manifestStatus} ·{' '}
                                    {alloc.assignmentMode === 'auto' ? 'Auto-Matched' : 'Manual Pin'}
                                  </p>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Table Inspector Panel */}
          {selectedTable && (
            <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-[4px] bg-[#eef3fb] border border-[#00388f]/20 font-mono text-xs font-bold text-[#00388f]">
                    {selectedTable.code}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{selectedTable.label}</h3>
                  <span
                    className={`px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${tierBadgeClass(
                      selectedTable.tierPreference
                    )}`}
                  >
                    {selectedTable.tierPreference === 'any'
                      ? 'Any Package Tier'
                      : `${selectedTable.tierPreference} Preferred`}
                  </span>
                  <span className="text-xs text-slate-600 font-mono">
                    {selectedTable.chairs}-Pax ·{' '}
                    {resolveTableSide(selectedTable) === 'left' ? 'Left Wing' : 'Right Wing'} · Row{' '}
                    {resolveTableRow(selectedTable)} ({getRowConfiguredChairs(
                      vesselTables,
                      selectedTable.deck,
                      resolveTableSide(selectedTable),
                      resolveTableRow(selectedTable)
                    )}
                    /{MAX_PAX_PER_SIDE_ROW} row chairs) ·{' '}
                    {getShapeForChairs(selectedTable.chairs) === 'square' ? 'Square' : 'Rectangular'}{' '}
                    (2-Side Seating)
                  </span>
                </div>

                {isSuperAdmin && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center border border-slate-200 rounded-[6px] bg-slate-50 p-0.5">
                      {ALLOWED_CHAIR_PRESETS.map((pax) => (
                        <button
                          key={pax}
                          type="button"
                          onClick={() => {
                            const res = updateVesselTable(selectedTable.id, {
                              chairs: pax,
                              shape: getShapeForChairs(pax)
                            });
                            if (!res.ok) {
                              notify(res.error || 'Row capacity limit reached (max 8 per row).', 'error');
                            }
                          }}
                          className={`px-2 py-1 rounded-[4px] text-[11px] font-mono font-bold cursor-pointer ${
                            selectedTable.chairs === pax
                              ? 'bg-[#00388f] text-white'
                              : 'text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {pax}P
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateVesselTable(selectedTable.id, {
                          rotation: selectedTable.rotation === 90 ? 0 : 90
                        })
                      }
                      className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Rotate (2-Side)
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditTableModal(selectedTable)}
                      className="px-2.5 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#00388f]" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const res = deleteVesselTable(selectedTable.id);
                        if (res.ok) {
                          notify(`Deleted table ${selectedTable.code}.`, 'info');
                          setSelectedTableId(null);
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-[6px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                )}
              </div>

              {(() => {
                const tblAllocs = allocationsByTable.get(selectedTable.id) || [];
                if (tblAllocs.length === 0) {
                  return (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-[8px] p-3">
                      <span>
                        Table <strong>{selectedTable.code}</strong> is open for{' '}
                        <strong>{activeTripSpec.label}</strong> ({activeTripSpec.timeRange}) on{' '}
                        <span className="font-mono">{selectedDate}</span>.
                      </span>
                      {selectedReservation && selectedTable.active && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSeatReservationAtTable(selectedReservation.id, selectedTable)
                          }
                          className="px-3 py-1.5 rounded-[6px] bg-[#00388f] text-white text-xs font-semibold cursor-pointer shrink-0"
                        >
                          Seat {selectedReservation.customer.name} Here
                        </button>
                      )}
                    </div>
                  );
                }

                return (
                  <div className="space-y-2">
                    {tblAllocs.map((alloc) => {
                      const guestRes = reservationMap.get(alloc.reservationId);
                      if (!guestRes) return null;
                      return (
                        <div
                          key={alloc.id}
                          className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 rounded-[8px] border border-slate-200 bg-[#f8fafc]"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">
                                {guestRes.customer.name}
                              </span>
                              <span className="font-mono text-[11px] text-slate-600 bg-white px-2 py-0.5 rounded-[4px] border border-slate-200">
                                {guestRes.id}
                              </span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-[4px] bg-[#eef3fb] text-[#00388f]">
                                {alloc.seatsAllocated} Seated ({guestRes.pax.adult}A ·{' '}
                                {guestRes.pax.kid}C)
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-[4px] bg-white border border-slate-200 text-slate-700">
                                {alloc.assignmentMode === 'auto' ? 'Auto-Matched' : 'Manual Pin'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600">
                              {guestRes.customer.phone} · {guestRes.packageName} ·{' '}
                              {activeTripSpec.label} ({guestRes.timeSlot}) · {guestRes.manifestStatus}
                            </p>
                            {guestRes.customer.specialRequests && (
                              <p className="text-xs text-amber-800">
                                Request: {guestRes.customer.specialRequests}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSelectReservationToSeat(guestRes)}
                              className="px-3 py-1.5 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1 cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5 text-[#00388f]" />
                              Move Table
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                removeTableAllocation(alloc.id);
                                notify(
                                  `Unassigned ${guestRes.customer.name} from ${selectedTable.code}.`,
                                  'info'
                                );
                              }}
                              className="px-3 py-1.5 rounded-[6px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 cursor-pointer"
                            >
                              Unassign
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* FULL-WIDTH: Guest Reservations Allocation Queue (Scoped to Active Trip) */}
        <div className="w-full bg-white border border-slate-200 rounded-[12px] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {activeTripSpec.label} Guest Queue
                </h2>
                <p className="text-[11px] text-slate-500">{activeTripSpec.timeRange}</p>
              </div>
              <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-[4px] bg-slate-100 text-slate-700">
                {tripReservations.length} Parties
              </span>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-2.5 flex-wrap">
              {/* Queue Tabs */}
              <div className="inline-grid grid-cols-3 gap-1 bg-[#f4f5f8] p-1 rounded-[8px] border border-slate-200">
                {[
                  { key: 'unassigned' as const, label: `Unassigned (${metrics.unassignedCount})` },
                  { key: 'assigned' as const, label: `Seated (${metrics.assignedCount})` },
                  { key: 'all' as const, label: `All (${metrics.totalParties})` }
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setQueueTab(tab.key)}
                    className={`py-1.5 px-3 rounded-[6px] text-[11px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      queueTab === tab.key
                        ? 'bg-white text-[#00388f] border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search & Package Filters */}
              <div className="relative min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queueSearch}
                  onChange={(e) => setQueueSearch(e.target.value)}
                  placeholder="Search guest, #booking ID, package..."
                  className="w-full pl-8 pr-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <select
                value={queueDeckFilter}
                onChange={(e) => setQueueDeckFilter(e.target.value as 'ALL' | DeckFloor)}
                className="px-2.5 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#00388f]"
                aria-label="Filter queue by deck"
              >
                <option value="ALL">All Decks</option>
                <option value="Main Deck">Main Deck (85 Pax)</option>
                <option value="Upper Deck">Upper Deck (110 Pax)</option>
              </select>

              <select
                value={queueTierFilter}
                onChange={(e) =>
                  setQueueTierFilter(e.target.value as 'ALL' | 'Standard' | 'Silver' | 'Gold')
                }
                className="px-2.5 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:border-[#00388f]"
                aria-label="Filter queue by package tier"
              >
                <option value="ALL">All Package Tiers</option>
                <option value="Gold">Gold Tier</option>
                <option value="Silver">Silver Tier</option>
                <option value="Standard">Standard Tier</option>
              </select>
            </div>
          </div>

          {/* Reservation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pr-0.5">
            {filteredQueueReservations.length === 0 ? (
              <div className="md:col-span-2 xl:col-span-3 text-center py-10 px-4 border border-dashed border-slate-200 rounded-[8px] bg-slate-50">
                <p className="text-xs font-semibold text-slate-700">
                  No {queueTab === 'all' ? '' : queueTab} bookings on {activeTripSpec.label}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Switch trip tabs (Brunch / Sunset / Dinner) or date above to view other departures.
                </p>
              </div>
            ) : (
              filteredQueueReservations.map((res) => {
                const resDeck = resolveReservationDeck(res, productMap);
                const resTier = resolveReservationPackageTier(res, productMap);
                const assignedAllocs = allocationsByReservation.get(res.id) || [];
                const isSelectedForSeating = selectedReservationId === res.id;
                const assignedTableCodes = assignedAllocs
                  .map((a) => tableMap.get(a.tableId)?.code || a.tableId)
                  .join(' + ');

                return (
                  <div
                    key={res.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', res.id);
                      setDraggedReservationId(res.id);
                      if (resDeck === 'Main Deck' || resDeck === 'Upper Deck') {
                        setSelectedDeck(resDeck);
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedReservationId(null);
                      setHoverDropTableId(null);
                    }}
                    className={`p-3 rounded-[10px] border transition-colors ${
                      isSelectedForSeating
                        ? 'bg-[#eef3fb] border-[#00388f]'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {res.customer.name}
                        </p>
                        <p className="text-[11px] font-mono text-slate-500">
                          {res.id} · {res.timeSlot}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-bold px-2 py-0.5 rounded-[4px] bg-slate-100 text-slate-900">
                        {res.totalGuests} Pax
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-[4px] border text-[11px] font-semibold ${tierBadgeClass(
                          resTier
                        )}`}
                      >
                        {resTier}
                      </span>
                      <span className="px-2 py-0.5 rounded-[4px] border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700">
                        {resDeck}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-[4px] text-[11px] font-semibold ${
                          res.manifestStatus === 'Checked In'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {res.manifestStatus}
                      </span>
                    </div>

                    <p className="mt-1.5 text-[11px] text-slate-600 truncate">
                      {res.customer.phone} · {res.packageName}
                    </p>
                    {res.customer.specialRequests && (
                      <p className="mt-1 text-[11px] text-amber-800 line-clamp-2">
                        Request: {res.customer.specialRequests}
                      </p>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      {assignedAllocs.length > 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const firstTbl = tableMap.get(assignedAllocs[0].tableId);
                              if (firstTbl) {
                                setSelectedDeck(firstTbl.deck);
                                setSelectedTableId(firstTbl.id);
                              }
                            }}
                            className="text-xs font-mono font-bold text-[#00388f] hover:underline cursor-pointer"
                          >
                            Table {assignedTableCodes}
                          </button>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSelectReservationToSeat(res)}
                              className="px-2.5 py-1 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              Move
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                unassignReservationTables(res.id, selectedDate);
                                notify(`Removed table assignment for ${res.customer.name}.`, 'info');
                              }}
                              className="px-2.5 py-1 rounded-[6px] border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] font-semibold text-amber-700">
                            Needs Table
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSelectReservationToSeat(res)}
                            className={`px-3 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer transition-colors ${
                              isSelectedForSeating
                                ? 'bg-[#002a6e] text-white'
                                : 'bg-[#00388f] hover:bg-[#002a6e] text-white'
                            }`}
                          >
                            {isSelectedForSeating ? 'Click a Table…' : 'Assign Table'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Super Admin Table Create / Edit Modal */}
      {tableModal && isSuperAdmin && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-[12px] w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {tableModal.mode === 'create'
                    ? 'Create Deck Table'
                    : `Edit Table · ${tableModal.code}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Chairs placed on 2 opposite sides · 2-Pax creates Square, 4/6/8-Pax creates Rectangular.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTableModal(null)}
                className="p-1.5 rounded-[6px] text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTableModal} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Table Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={tableModal.code}
                    onChange={(e) =>
                      setTableModal({ ...tableModal, code: e.target.value.toUpperCase() })
                    }
                    placeholder="e.g. MD-L9"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Table Name / Label *
                  </label>
                  <input
                    type="text"
                    required
                    value={tableModal.label}
                    onChange={(e) => setTableModal({ ...tableModal, label: e.target.value })}
                    placeholder="e.g. Left Window 4-Pax"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deck Level
                  </label>
                  <select
                    value={tableModal.deck}
                    onChange={(e) => {
                      const nextDeck = e.target.value as DeckFloor;
                      const maxR = Math.max(DECK_ROW_COUNT[nextDeck], 7);
                      const nextRow = Math.min(maxR, tableModal.rowNumber);
                      setTableModal({
                        ...tableModal,
                        deck: nextDeck,
                        rowNumber: nextRow,
                        y: getRowAnchorY(nextDeck, nextRow)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Main Deck">Main Deck (85 Pax · 42/Side)</option>
                    <option value="Upper Deck">Upper Deck (110 Pax · 55/Side)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Deck Side Wing
                  </label>
                  <select
                    value={tableModal.side}
                    onChange={(e) => {
                      const nextSide = e.target.value as DeckSide;
                      setTableModal({
                        ...tableModal,
                        side: nextSide,
                        x: nextSide === 'left' ? 22 : 78
                      });
                    }}
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="left">Left Side (Port Wing)</option>
                    <option value="right">Right Side (Starboard Wing)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seating Row (Max {MAX_PAX_PER_SIDE_ROW} Pax / Row)
                  </label>
                  <select
                    value={tableModal.rowNumber}
                    onChange={(e) => {
                      const nextRow = Number(e.target.value) || 1;
                      setTableModal({
                        ...tableModal,
                        rowNumber: nextRow,
                        y: getRowAnchorY(tableModal.deck, nextRow)
                      });
                    }}
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#00388f]"
                  >
                    {Array.from(
                      { length: Math.max(DECK_ROW_COUNT[tableModal.deck], 8) },
                      (_, idx) => idx + 1
                    ).map((r) => {
                      const usedInRow = getRowConfiguredChairs(
                        vesselTables,
                        tableModal.deck,
                        tableModal.side,
                        r,
                        tableModal.id
                      );
                      const remaining = Math.max(0, MAX_PAX_PER_SIDE_ROW - usedInRow);
                      return (
                        <option key={r} value={r}>
                          Row {r} ({usedInRow}/{MAX_PAX_PER_SIDE_ROW} chairs · {remaining} free)
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Auto Table Shape &amp; Seating
                  </label>
                  <div className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs font-semibold text-[#00388f] bg-[#f8fafc]">
                    {getShapeForChairs(tableModal.chairs) === 'square'
                      ? 'Square (2-Pax · 2 Sides)'
                      : `Rectangular (${tableModal.chairs}-Pax · 2 Sides)`}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  {(() => {
                    const usedOtherInRow = getRowConfiguredChairs(
                      vesselTables,
                      tableModal.deck,
                      tableModal.side,
                      tableModal.rowNumber,
                      tableModal.id
                    );
                    const remainingForTable = Math.max(
                      0,
                      MAX_PAX_PER_SIDE_ROW - usedOtherInRow
                    );
                    return (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <label className="block text-xs font-semibold text-slate-700">
                            Chair Capacity (Max {MAX_CHAIRS_PER_TABLE}/Table · 2 = Square · 4, 6, 8 = Rectangular) *
                          </label>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              tableModal.chairs > remainingForTable
                                ? 'text-rose-600'
                                : 'text-slate-500'
                            }`}
                          >
                            Row {tableModal.rowNumber} free: {remainingForTable}/{MAX_PAX_PER_SIDE_ROW}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {ALLOWED_CHAIR_PRESETS.map((pax) => (
                            <button
                              key={pax}
                              type="button"
                              onClick={() =>
                                setTableModal({
                                  ...tableModal,
                                  chairs: pax,
                                  shape: getShapeForChairs(pax)
                                })
                              }
                              className={`px-3.5 py-2 rounded-[8px] border text-xs font-mono font-bold cursor-pointer transition-colors ${
                                tableModal.chairs === pax
                                  ? 'bg-[#00388f] border-[#00388f] text-white'
                                  : pax > remainingForTable
                                  ? 'bg-slate-50 border-slate-200 text-slate-400'
                                  : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                              }`}
                            >
                              {pax}-Pax ({pax === 2 ? 'Square' : 'Rect'})
                            </button>
                          ))}
                          <div className="flex items-center gap-1.5 ml-auto">
                            <span className="text-[11px] text-slate-500">Custom (1-8):</span>
                            <input
                              type="number"
                              min={1}
                              max={MAX_CHAIRS_PER_TABLE}
                              required
                              value={tableModal.chairs}
                              onChange={(e) => {
                                const nextChairs = Math.max(
                                  1,
                                  Math.min(MAX_CHAIRS_PER_TABLE, Number(e.target.value) || 2)
                                );
                                setTableModal({
                                  ...tableModal,
                                  chairs: nextChairs,
                                  shape: getShapeForChairs(nextChairs)
                                });
                              }}
                              className="w-20 px-2.5 py-1.5 rounded-[8px] border border-slate-200 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f]"
                            />
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Package Tier Affinity
                  </label>
                  <select
                    value={tableModal.tierPreference}
                    onChange={(e) =>
                      setTableModal({
                        ...tableModal,
                        tierPreference: e.target.value as PackageTierAffinity
                      })
                    }
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#00388f]"
                  >
                    <option value="Standard">Standard Package</option>
                    <option value="Silver">Silver VIP Package</option>
                    <option value="Gold">Gold VIP Champagne</option>
                    <option value="any">Any Package (Flexible)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Floor Zone
                  </label>
                  <input
                    type="text"
                    value={tableModal.zone}
                    onChange={(e) => setTableModal({ ...tableModal, zone: e.target.value })}
                    placeholder="e.g. Left Window, Right Buffet Aisle"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Orientation
                  </label>
                  <select
                    value={tableModal.rotation}
                    onChange={(e) =>
                      setTableModal({ ...tableModal, rotation: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 bg-white focus:outline-none focus:border-[#00388f]"
                  >
                    <option value={0}>Horizontal (0°)</option>
                    <option value={90}>Vertical (90°)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Operational Notes (Optional)
                </label>
                <input
                  type="text"
                  value={tableModal.notes}
                  onChange={(e) => setTableModal({ ...tableModal, notes: e.target.value })}
                  placeholder="e.g. Direct Tanoura stage view, near buffet aisle"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-[#00388f]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tableModal.active}
                  onChange={(e) => setTableModal({ ...tableModal, active: e.target.checked })}
                  className="rounded border-slate-300 text-[#00388f]"
                />
                Table is active &amp; open for guest seating
              </label>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setTableModal(null)}
                  className="min-h-[40px] px-4 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer"
                >
                  {tableModal.mode === 'create' ? 'Create Table' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
