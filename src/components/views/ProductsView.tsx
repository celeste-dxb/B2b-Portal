import React, { useState, useMemo } from 'react';
import {
  Compass,
  Sparkles,
  Plus,
  Trash2,
  Edit2,
  DollarSign,
  Users,
  Clock,
  MapPin,
  Check,
  Tag,
  Settings2,
  X,
  AlertTriangle,
  Layers,
  ChevronRight,
  Calendar,
  Sun,
  Snowflake,
  ShieldCheck,
  Package,
  Sliders,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Percent,
  ArrowRight,
  ExternalLink,
  Flame,
  Share2,
  Info,
  RefreshCw
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';
import { BokunSyncModal } from '../common/BokunSyncModal';
import { isBokunImportedProduct } from '../../services/firestoreSync';
import { TravelProduct, SeasonalPriceRule, HolidayPackageCombo } from '../../types';
import { DEFAULT_GUEST_AGE_POLICY, normalizeGuestAgePolicy, resolveGuestAgePolicy } from '../../utils/agePolicy';

interface ProductsViewProps {
  initialTab?: 'catalog' | 'seasonal_pricing' | 'availability_horizon' | 'holiday_combos';
  onOpenCreateProduct: (categoryName?: string) => void;
  onOpenEditProduct: (product: TravelProduct) => void;
  onOpenNewReservationWithProduct: (product: TravelProduct) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  initialTab = 'catalog',
  onOpenCreateProduct,
  onOpenEditProduct,
  onOpenNewReservationWithProduct
}) => {
  const {
    products,
    deleteProduct,
    currentUser,
    categories,
    categoryTypes,
    experienceCategories,
    addCategoryType,
    addCategory,
    updateCategory,
    deleteCategory,
    updateExperienceCategory,
    seasonalPriceRules,
    addSeasonalPriceRule,
    updateSeasonalPriceRule,
    deleteSeasonalPriceRule,
    toggleSeasonalPriceRule,
    holidayPackages,
    addHolidayPackage,
    updateHolidayPackage,
    deleteHolidayPackage,
    toggleHolidayPackageStatus,
    toggleProductSoldOut,
    toggleProductBookingIntake,
    updateProductAvailability,
    bulkUpdateCategoryAvailability,
    calculateEffectivePrice,
    setActiveModule,
    purgeNonBokunData
  } = useCeleste();
  const { notifySuccess, notifyWarning, notifyError, confirm } = useNotification();

  // Active Top Tab
  const [activeTab, setActiveTab] = useState<'catalog' | 'seasonal_pricing' | 'availability_horizon' | 'holiday_combos'>(initialTab);
  const [isBokunSyncOpen, setIsBokunSyncOpen] = useState(false);
  const [isPurgingNonBokun, setIsPurgingNonBokun] = useState(false);

  const nonBokunProductsCount = useMemo(
    () => products.filter((p) => !isBokunImportedProduct(p)).length,
    [products]
  );

  const handlePurgeNonBokun = async () => {
    const ok = await confirm({
      title: 'Delete all non-Bókun products & bookings?',
      message:
        'Remove all products and bookings that were not imported through the Bókun API from the admin catalog, manifest, and database?',
      confirmLabel: 'Delete Non-Bókun',
      severity: 'error'
    });
    if (!ok) return;
    setIsPurgingNonBokun(true);
    try {
      const res = await purgeNonBokunData();
      if (res.error) {
        notifyError(res.error);
      } else {
        notifySuccess(
          `Removed ${res.deletedProductsCount} non-Bókun product(s) and ${res.deletedReservationsCount} non-Bókun booking(s).`
        );
      }
    } finally {
      setIsPurgingNonBokun(false);
    }
  };

  // Catalog Filter & Search
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Category Manager Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCatInput, setNewCatInput] = useState('');
  const [newCatType, setNewCatType] = useState<string>(categoryTypes[0] || 'Attractions & Theme Parks');
  const [newCatAdultAge, setNewCatAdultAge] = useState(DEFAULT_GUEST_AGE_POLICY.adultAgeRange);
  const [newCatChildAge, setNewCatChildAge] = useState(DEFAULT_GUEST_AGE_POLICY.childAgeRange);
  const [newCatInfantAge, setNewCatInfantAge] = useState(DEFAULT_GUEST_AGE_POLICY.infantAgeRange);
  const [newCatAdultCompulsory, setNewCatAdultCompulsory] = useState(true);
  const [isAddingInlineType, setIsAddingInlineType] = useState(false);
  const [inlineTypeInput, setInlineTypeInput] = useState('');
  const [editingCategoryName, setEditingCategoryName] = useState<string | null>(null);
  const [editCatInput, setEditCatInput] = useState('');
  const [categoryFeedback, setCategoryFeedback] = useState<string | null>(null);
  const [comboErrorMsg, setComboErrorMsg] = useState<string | null>(null);

  // Seasonal Rule Modal State
  const [isSeasonalRuleModalOpen, setIsSeasonalRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<SeasonalPriceRule | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleTargetType, setRuleTargetType] = useState<'all' | 'category' | 'product'>('all');
  const [ruleTargetCategory, setRuleTargetCategory] = useState<string>(categories[0] || 'Dinner Cruise');
  const [ruleTargetProductId, setRuleTargetProductId] = useState<string>(products[0]?.id || '');
  const [ruleType, setRuleType] = useState<'seasonal_months' | 'date_range' | 'specific_dates'>('seasonal_months');
  const [ruleMonths, setRuleMonths] = useState<number[]>([6, 7, 8, 9]); // Summer default
  const [ruleYears, setRuleYears] = useState<number[]>([2024, 2025, 2026, 2027, 2028, 2029]);
  const [ruleStartDate, setRuleStartDate] = useState('');
  const [ruleEndDate, setRuleEndDate] = useState('');
  const [ruleSpecificDateInput, setRuleSpecificDateInput] = useState('');
  const [ruleSpecificDates, setRuleSpecificDates] = useState<string[]>([]);
  const [ruleAdjustmentType, setRuleAdjustmentType] = useState<'percentage' | 'fixed_override'>('percentage');
  const [ruleAdjustmentPercentage, setRuleAdjustmentPercentage] = useState<number>(-20);
  const [ruleFixedAdult, setRuleFixedAdult] = useState<number>(150);
  const [ruleFixedKid, setRuleFixedKid] = useState<number>(100);
  const [ruleFixedInfant, setRuleFixedInfant] = useState<number>(0);
  const [ruleLabelBadge, setRuleLabelBadge] = useState('Summer Sunshine Saver · 20% Off');

  // Interactive Live Price Simulator State
  const [simProductId, setSimProductId] = useState<string>(products[0]?.id || '');
  const [simDate, setSimDate] = useState<string>(() => {
    const d = new Date();
    d.setMonth(6); // July (summer)
    d.setDate(15);
    return d.toISOString().split('T')[0];
  });

  // Holiday Package Combo Builder Modal State
  const [isComboModalOpen, setIsComboModalOpen] = useState(false);
  const [editingCombo, setEditingCombo] = useState<HolidayPackageCombo | null>(null);
  const [comboTitle, setComboTitle] = useState('');
  const [comboTagline, setComboTagline] = useState('');
  const [comboDescription, setComboDescription] = useState('');
  const [comboDuration, setComboDuration] = useState('2 Days / 1 Night Combo Pass');
  const [comboCategory, setComboCategory] = useState('Combo Holiday Packages');
  const [comboHeroImage, setComboHeroImage] = useState('/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg');
  const [comboSelectedProductIds, setComboSelectedProductIds] = useState<string[]>([]);
  const [comboPriceAED, setComboPriceAED] = useState<number>(450);
  const [comboStatus, setComboStatus] = useState<'available' | 'sold_out'>('available');
  const [comboBadge, setComboBadge] = useState('Best Value · Save 30%');
  const [comboHighlightsInput, setComboHighlightsInput] = useState('5-Star Hotel Buffet Dinner Cruise\nSunset Golden Hour Catamaran\nComplimentary VIP Pick-up');
  const [comboInclusionsInput, setComboInclusionsInput] = useState('All admissions & activity tickets\nUnlimited chilled mocktails\nFull insurance coverage');
  const [comboTermsInput, setComboTermsInput] = useState('Activities can be taken on same day or spread over 7 days.');

  // Availability Horizon Bulk Controls State
  const [bulkCategory, setBulkCategory] = useState<string>('All');
  const [bulkStartYear, setBulkStartYear] = useState('2024');
  const [bulkEndYear, setBulkEndYear] = useState('2029');

  const showFeedback = (msg: string) => {
    notifySuccess(msg);
  };

  // Filtered Products for Catalog & Availability
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesSearch =
        p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.location.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchTerm]);

  // Categories helper
  const handleCreateCategory = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategoryFeedback(`Category "${trimmed}" already exists.`);
      return;
    }
    const finalType = isAddingInlineType && inlineTypeInput.trim() ? inlineTypeInput.trim() : newCatType;
    if (finalType) {
      addCategoryType(finalType);
    }
    addCategory(trimmed, {
      categoryType: finalType || 'Experiences & Activities',
      agePolicy: normalizeGuestAgePolicy({
        adultAgeRange: newCatAdultAge,
        childAgeRange: newCatChildAge,
        infantAgeRange: newCatInfantAge,
        adultCompulsory: newCatAdultCompulsory,
        minAdults: newCatAdultCompulsory ? 1 : 0
      })
    });
    setNewCatInput('');
    setInlineTypeInput('');
    setIsAddingInlineType(false);
    if (finalType) setNewCatType(finalType);
    setCategoryFeedback(`Category "${trimmed}" added under "${finalType || 'Experiences & Activities'}".`);
    setTimeout(() => setCategoryFeedback(null), 3000);
  };

  const handleSaveRename = (oldName: string) => {
    const trimmed = editCatInput.trim();
    if (trimmed && trimmed !== oldName) {
      updateCategory(oldName, trimmed);
      if (selectedCategory === oldName) setSelectedCategory(trimmed);
      setCategoryFeedback(`Category renamed to "${trimmed}".`);
      setTimeout(() => setCategoryFeedback(null), 3000);
    }
    setEditingCategoryName(null);
  };

  // Seasonal Rule Open Editor
  const openNewSeasonalRule = () => {
    setEditingRule(null);
    setRuleName('Dubai Summer Sunshine Saver (June – Sept)');
    setRuleTargetType('all');
    setRuleTargetCategory(categories[0] || 'Dinner Cruise');
    setRuleTargetProductId(products[0]?.id || '');
    setRuleType('seasonal_months');
    setRuleMonths([6, 7, 8, 9]);
    setRuleYears([2024, 2025, 2026, 2027, 2028, 2029]);
    setRuleStartDate('');
    setRuleEndDate('');
    setRuleSpecificDates([]);
    setRuleAdjustmentType('percentage');
    setRuleAdjustmentPercentage(-20);
    setRuleFixedAdult(150);
    setRuleFixedKid(100);
    setRuleFixedInfant(0);
    setRuleLabelBadge('Summer Saver · 20% Off');
    setIsSeasonalRuleModalOpen(true);
  };

  const openEditSeasonalRule = (rule: SeasonalPriceRule) => {
    setEditingRule(rule);
    setRuleName(rule.name);
    setRuleTargetType(rule.targetType);
    setRuleTargetCategory(rule.targetCategory || categories[0] || 'Dinner Cruise');
    setRuleTargetProductId(rule.targetProductId || products[0]?.id || '');
    setRuleType(rule.ruleType);
    setRuleMonths(rule.months || [6, 7, 8, 9]);
    setRuleYears(rule.years || [2024, 2025, 2026, 2027, 2028, 2029]);
    setRuleStartDate(rule.startDate || '');
    setRuleEndDate(rule.endDate || '');
    setRuleSpecificDates(rule.specificDates || []);
    setRuleAdjustmentType(rule.adjustmentType);
    setRuleAdjustmentPercentage(rule.adjustmentPercentage || 0);
    setRuleFixedAdult(rule.fixedAdultPrice || 150);
    setRuleFixedKid(rule.fixedKidPrice || 100);
    setRuleFixedInfant(rule.fixedInfantPrice || 0);
    setRuleLabelBadge(rule.labelBadge || '');
    setIsSeasonalRuleModalOpen(true);
  };

  const handleSaveSeasonalRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim()) return;

    const payload = {
      name: ruleName.trim(),
      targetType: ruleTargetType,
      targetCategory: ruleTargetType === 'category' ? ruleTargetCategory : undefined,
      targetProductId: ruleTargetType === 'product' ? ruleTargetProductId : undefined,
      ruleType,
      months: ruleType === 'seasonal_months' ? ruleMonths : undefined,
      years: ruleType === 'seasonal_months' ? ruleYears : undefined,
      startDate: ruleType === 'date_range' ? ruleStartDate : undefined,
      endDate: ruleType === 'date_range' ? ruleEndDate : undefined,
      specificDates: ruleType === 'specific_dates' ? ruleSpecificDates : undefined,
      adjustmentType: ruleAdjustmentType,
      adjustmentPercentage: ruleAdjustmentType === 'percentage' ? Number(ruleAdjustmentPercentage) : undefined,
      fixedAdultPrice: ruleAdjustmentType === 'fixed_override' ? Number(ruleFixedAdult) : undefined,
      fixedKidPrice: ruleAdjustmentType === 'fixed_override' ? Number(ruleFixedKid) : undefined,
      fixedInfantPrice: ruleAdjustmentType === 'fixed_override' ? Number(ruleFixedInfant) : undefined,
      labelBadge: ruleLabelBadge.trim() || undefined,
      active: true
    };

    if (editingRule) {
      updateSeasonalPriceRule(editingRule.id, payload);
      showFeedback(`Seasonal Rule "${payload.name}" updated successfully.`);
    } else {
      addSeasonalPriceRule(payload);
      showFeedback(`Seasonal Rule "${payload.name}" created successfully.`);
    }
    setIsSeasonalRuleModalOpen(false);
  };

  // Combo Builder Open Editor
  const openNewComboModal = () => {
    setEditingCombo(null);
    setComboTitle('Dubai Sea & Sky Grand Holiday Package');
    setComboTagline('Luxury Dinner Cruise + Sunset Golden Catamaran Excursion');
    setComboDescription('Bundle our highest rated experiences in one seamless holiday pass. Book either individual activities or this complete package at significant discount.');
    setComboDuration('2 Days / 1 Night Combo Pass');
    setComboCategory('Combo Holiday Packages');
    setComboHeroImage('/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg');
    // Select first 2 products
    const initialIds = products.slice(0, 2).map((p) => p.id);
    setComboSelectedProductIds(initialIds);

    const initialSum = products
      .filter((p) => initialIds.includes(p.id))
      .reduce((sum, p) => sum + (p.packages[0]?.pricing.adult || 0), 0);
    setComboPriceAED(Math.round(initialSum * 0.75)); // 25% savings default
    setComboStatus('available');
    setComboBadge('Best Value · Save 25%');
    setComboHighlightsInput('Luxury 5-Star Buffet Catamaran Dinner Cruise\nGolden Hour Sunset Cruise past Ain Dubai\nFree VIP shared hotel pick-up & drop-off');
    setComboInclusionsInput('All cruise tickets and reserved seating\nInternational gourmet buffet & mocktails\nFull DTCM passenger insurance');
    setComboTermsInput('Valid for 7 days from first booking date. Reschedule free up to 24 hours.');
    setComboErrorMsg(null);
    setIsComboModalOpen(true);
  };

  const openEditComboModal = (combo: HolidayPackageCombo) => {
    setEditingCombo(combo);
    setComboTitle(combo.title);
    setComboTagline(combo.tagline);
    setComboDescription(combo.description);
    setComboDuration(combo.duration);
    setComboCategory(combo.category);
    setComboHeroImage(combo.heroImage);
    setComboSelectedProductIds(combo.includedProductIds);
    setComboPriceAED(combo.comboPriceAED);
    setComboStatus(combo.status);
    setComboBadge(combo.badge || '');
    setComboHighlightsInput(combo.highlights?.join('\n') || '');
    setComboInclusionsInput(combo.inclusions?.join('\n') || '');
    setComboTermsInput(combo.termsAndConditions || '');
    setIsComboModalOpen(true);
  };

  // Combo individual total price calculator
  const comboIndividualSum = useMemo(() => {
    return products
      .filter((p) => comboSelectedProductIds.includes(p.id))
      .reduce((sum, p) => sum + (p.packages[0]?.pricing.adult || 0), 0);
  }, [products, comboSelectedProductIds]);

  const comboSavings = Math.max(0, comboIndividualSum - comboPriceAED);
  const comboSavingsPercent = comboIndividualSum > 0 ? Math.round((comboSavings / comboIndividualSum) * 100) : 0;

  const handleSaveCombo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comboTitle.trim() || comboSelectedProductIds.length === 0) {
      setComboErrorMsg('Please enter a package title and select at least one attraction/activity.');
      return;
    }
    setComboErrorMsg(null);

    const payload = {
      title: comboTitle.trim(),
      slug: comboTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      tagline: comboTagline.trim(),
      description: comboDescription.trim(),
      heroImage: comboHeroImage,
      gallery: [comboHeroImage],
      category: comboCategory,
      duration: comboDuration,
      includedProductIds: comboSelectedProductIds,
      packageTierName: 'Standard',
      individualTotalAED: comboIndividualSum,
      comboPriceAED: Number(comboPriceAED),
      savingsAED: comboSavings,
      status: comboStatus,
      active: true,
      featured: true,
      highlights: comboHighlightsInput.split('\n').map((s) => s.trim()).filter(Boolean),
      inclusions: comboInclusionsInput.split('\n').map((s) => s.trim()).filter(Boolean),
      termsAndConditions: comboTermsInput.trim(),
      badge: comboBadge.trim() || `Save ${comboSavingsPercent}%`
    };

    if (editingCombo) {
      updateHolidayPackage(editingCombo.id, payload);
      showFeedback(`Holiday Package "${payload.title}" updated successfully.`);
    } else {
      addHolidayPackage(payload);
      showFeedback(`Holiday Package "${payload.title}" created successfully.`);
    }
    setIsComboModalOpen(false);
  };

  // Live Simulator calculation
  const simProduct = products.find((p) => p.id === simProductId) || products[0];
  const simEffective = simProduct ? calculateEffectivePrice(simProduct, simProduct.packages[0], simDate) : null;

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header & Navigation Banner */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00388f] mb-1">
              Catalog Operations · {products.length} Attractions · {seasonalPriceRules.length} Seasonal Rules · {holidayPackages.length} Combos
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Products, Seasonal Pricing & Holiday Combos
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Configure date/seasonal rates, toggle daily/weekly/monthly intake, expand multi-year availability, and bundle holiday packages.
            </p>
          </div>

          {currentUser?.role === 'super_admin' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsBokunSyncOpen(true)}
                className="px-3.5 py-2 text-xs font-semibold text-[#00388f] bg-[#eef3fb] hover:bg-blue-100 border border-[#00388f]/25 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Pull Bókun</span>
              </button>

              {nonBokunProductsCount > 0 && (
                <button
                  type="button"
                  disabled={isPurgingNonBokun}
                  onClick={handlePurgeNonBokun}
                  className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-700" />
                  <span>
                    {isPurgingNonBokun ? 'Deleting...' : `Delete Non-Bókun (${nonBokunProductsCount})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(true)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Categories ({categories.length})</span>
              </button>

              <button
                type="button"
                onClick={openNewSeasonalRule}
                className="px-3.5 py-2 text-xs font-semibold text-[#00388f] bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Seasonal Rule</span>
              </button>

              <button
                type="button"
                onClick={openNewComboModal}
                className="px-3.5 py-2 text-xs font-semibold text-[#00388f] bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Package className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Holiday Combo</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModule('product_embed_generator')}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Generate WordPress, React, HTML, or JSON widget code for external websites"
              >
                <Share2 className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Embed & Export Code</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenCreateProduct(selectedCategory !== 'All' ? selectedCategory : undefined)}
                className="px-4 py-2 text-xs font-bold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-white" strokeWidth={1.75} />
                <span>New Product / Attraction</span>
              </button>
            </div>
          )}
        </div>

        {/* 4 Feature Tabs */}
        <div className="pt-4 overflow-x-auto">
          <div className="inline-flex items-center gap-1 p-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`px-3.5 py-2 rounded-[6px] font-semibold transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Catalog & Experiences</span>
              <span className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono tabular-nums ${activeTab === 'catalog' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {products.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('seasonal_pricing')}
              className={`px-3.5 py-2 rounded-[6px] font-semibold transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'seasonal_pricing'
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Seasonal & Date Pricing</span>
              <span className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono tabular-nums ${activeTab === 'seasonal_pricing' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {seasonalPriceRules.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('availability_horizon')}
              className={`px-3.5 py-2 rounded-[6px] font-semibold transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'availability_horizon'
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Booking Intake & Horizon</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('holiday_combos')}
              className={`px-3.5 py-2 rounded-[6px] font-semibold transition-colors flex items-center gap-2 shrink-0 cursor-pointer ${
                activeTab === 'holiday_combos'
                  ? 'bg-[#00388f] text-white'
                  : 'text-slate-600 hover:bg-white hover:text-slate-900'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Holiday Packages & Combos</span>
              <span className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-mono tabular-nums ${activeTab === 'holiday_combos' ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>
                {holidayPackages.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: CATALOG & EXPERIENCES (with Sold Out & Intake badges) */}
      {/* ======================================================== */}
      {activeTab === 'catalog' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Filter and Search Bar */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-white border border-slate-200 p-3 rounded-[12px] text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className={`px-3 py-1.5 rounded-[8px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  selectedCategory === 'All'
                    ? 'bg-[#00388f] text-white font-bold'
                    : 'bg-white text-slate-700 hover:text-[#00388f] border border-slate-200'
                }`}
              >
                <span>All Catalog</span>
                <span className="text-[11px] opacity-80 font-mono">({products.length})</span>
              </button>

              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-[8px] font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                      selectedCategory === cat
                        ? 'bg-[#00388f] text-white font-bold'
                        : 'bg-white text-slate-700 hover:text-[#00388f] border border-slate-200'
                    }`}
                  >
                    <span>{cat}</span>
                    <span className="text-[11px] opacity-80 font-mono">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="w-full md:w-64">
              <input
                type="text"
                placeholder="Search tours, yachts, packages..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-[8px] text-slate-900 outline-none placeholder-slate-400 text-xs focus:border-[#00388f]"
              />
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const lowestPrice = Math.min(...product.packages.map((pkg) => pkg.pricing.adult));
              const isSoldOut = !!product.isSoldOut;

              return (
                <div
                  key={product.id}
                  className={`bg-white rounded-[12px] overflow-hidden border transition-colors flex flex-col justify-between ${
                    isSoldOut ? 'border-rose-300 ring-1 ring-rose-200/50' : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  {/* Hero Image Container */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <img
                      src={product.heroImage}
                      alt={product.title}
                      className={`w-full h-full object-cover ${
                        isSoldOut ? 'grayscale contrast-125 opacity-75' : ''
                      }`}
                    />

                    {/* Available / Sold Out Status Badge (Top-Left) */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                      <button
                        type="button"
                        onClick={() => {
                          toggleProductSoldOut(product.id);
                          showFeedback(`"${product.title}" marked as ${isSoldOut ? 'AVAILABLE' : 'SOLD OUT'}`);
                        }}
                        className={`px-3 py-1 text-[11px] font-bold rounded-[8px] flex items-center gap-1.5 cursor-pointer transition-colors ${
                          isSoldOut
                            ? 'bg-rose-600 text-white hover:bg-rose-700'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                        title="Click to toggle Available vs Sold Out"
                      >
                        {isSoldOut ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            <span>SOLD OUT (Click to open)</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>AVAILABLE FOR BOOKING</span>
                          </>
                        )}
                      </button>

                      {/* Horizon Duration Badge */}
                      <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-mono font-medium bg-slate-800/90 text-white">
                        Horizon: {product.availabilityStartDate || '2024'} – {product.availabilityEndDate || '2029 (5 Yrs)'}
                      </span>
                    </div>

                    {/* Day / Week / Month Intake Badges (Top-Right) */}
                    <div className="absolute top-3 right-3 flex items-center gap-1 bg-white px-2 py-1 rounded-[8px] border border-slate-200">
                      <span className="text-[11px] font-bold text-slate-500 uppercase font-mono mr-1">
                        Intake:
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          toggleProductBookingIntake(product.id, {
                            day: product.bookingActiveDay === false ? true : false
                          })
                        }
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-all ${
                          product.bookingActiveDay !== false
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 text-slate-400 line-through'
                        }`}
                        title="Day Intake: Today's Bookings"
                      >
                        Day
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleProductBookingIntake(product.id, {
                            week: product.bookingActiveWeek === false ? true : false
                          })
                        }
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-all ${
                          product.bookingActiveWeek !== false
                            ? 'bg-blue-100 text-[#00388f] border border-blue-300'
                            : 'bg-slate-100 text-slate-400 line-through'
                        }`}
                        title="Week Intake: This Week's Bookings"
                      >
                        Week
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleProductBookingIntake(product.id, {
                            month: product.bookingActiveMonth === false ? true : false
                          })
                        }
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold transition-all ${
                          product.bookingActiveMonth !== false
                            ? 'bg-purple-100 text-purple-800 border border-purple-300'
                            : 'bg-slate-100 text-slate-400 line-through'
                        }`}
                        title="Month Intake: This Month's Bookings"
                      >
                        Month
                      </button>
                    </div>

                    {/* Action buttons (Bottom-Right overlay) */}
                    {currentUser?.role === 'super_admin' && (
                      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenEditProduct(product)}
                          className="p-1.5 bg-white/95 hover:bg-[#00388f] text-slate-700 hover:text-white rounded-[8px] transition-colors border border-slate-200 cursor-pointer"
                          title="Edit Product Details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete product?',
                              message: `Permanently delete "${product.title}" from the catalog?`,
                              confirmLabel: 'Delete',
                              severity: 'error'
                            });
                            if (!ok) return;
                            deleteProduct(product.id);
                            notifyWarning(`Deleted product "${product.title}".`);
                          }}
                          className="p-1.5 bg-white hover:bg-rose-600 text-slate-700 hover:text-white rounded-[8px] transition-colors border border-slate-200 cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Product Body */}
                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-semibold text-[#00388f] uppercase tracking-wider text-[11px] truncate">
                            {product.category}
                          </span>
                          {product.listingType && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold shrink-0">
                              {product.listingType}
                            </span>
                          )}
                        </div>
                        <span className="text-slate-500 text-xs flex items-center gap-1 font-medium shrink-0">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{product.duration}</span>
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {product.title}
                      </h3>

                      <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1 mb-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{product.location}</span>
                      </div>

                      <p className="text-slate-600 text-xs leading-relaxed line-clamp-2 font-normal">
                        {product.shortDescription}
                      </p>

                      {(() => {
                        const pol = resolveGuestAgePolicy(product, experienceCategories);
                        return (
                          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                            <span className="truncate">
                              A {pol.adultAgeRange} · C {pol.allowChild !== false ? pol.childAgeRange : 'None'} · I {pol.allowInfant !== false ? pol.infantAgeRange : 'None'}
                            </span>
                            <span
                              className={`font-semibold shrink-0 ${
                                pol.adultCompulsory ? 'text-[#00388f]' : 'text-slate-500'
                              }`}
                            >
                              {pol.adultCompulsory ? `Adults Compulsory (${pol.minAdults || 1}+)` : 'Adults Optional'}
                            </span>
                          </div>
                        );
                      })()}

                      {/* Package Tiers Preview */}
                      <div className="mt-3 bg-slate-50 p-2.5 rounded-[8px] border border-slate-200 text-[11px] space-y-1">
                        <div className="flex items-center justify-between font-mono font-bold text-slate-700">
                          <span>{product.packages.length} Configured Tier(s)</span>
                          <span className="text-slate-500">Base Rates</span>
                        </div>
                        {product.packages.slice(0, 2).map((pkg) => (
                          <div key={pkg.id} className="flex items-center justify-between text-slate-600 font-mono text-[11px]">
                            <span className="truncate">{pkg.name}</span>
                            <span className="font-bold text-slate-900">AED {pkg.pricing.adult}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Actions */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-slate-400 block font-mono uppercase">Adult from</span>
                        <span className="font-bold text-base text-[#00388f]">AED {lowestPrice}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('availability_horizon');
                            setSelectedCategory(product.category);
                          }}
                          className="px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-[8px] transition-colors flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3 text-slate-600" />
                          <span>Horizon</span>
                        </button>

                        <button
                          type="button"
                          disabled={isSoldOut}
                          onClick={() => onOpenNewReservationWithProduct(product)}
                          className={`px-4 py-2 text-xs font-bold rounded-[8px] transition-colors flex items-center gap-1.5 ${
                            isSoldOut
                              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              : 'bg-[#00388f] hover:bg-[#002a6e] text-white'
                          }`}
                        >
                          <span>{isSoldOut ? 'Sold Out' : 'Book Ticket'}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredProducts.length === 0 && (
              <div className="col-span-full bg-white border border-slate-200 rounded-[12px] p-10 text-center space-y-3">
                <Compass className="w-8 h-8 text-slate-300 mx-auto" strokeWidth={1.75} />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    {products.length === 0
                      ? 'No Bókun products imported yet'
                      : selectedCategory === 'All'
                      ? 'No matching products or attractions'
                      : `No products or attractions under "${selectedCategory}" yet`}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {products.length === 0
                      ? 'All non-Bókun sample products have been removed. Pull your live catalog from the Bókun API to populate experiences.'
                      : selectedCategory === 'All'
                      ? 'Try clearing your search filter or pull updates from Bókun.'
                      : 'Add or pull products under this category, or reset filters.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  {(selectedCategory !== 'All' || searchTerm.trim() !== '') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('All');
                        setSearchTerm('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                  {currentUser?.role === 'super_admin' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsBokunSyncOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold rounded-[8px] transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>Pull Products from Bókun</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenCreateProduct(selectedCategory !== 'All' ? selectedCategory : undefined)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>
                          {selectedCategory === 'All'
                            ? 'New Product / Attraction'
                            : `Add to ${selectedCategory}`}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: SEASONAL & DATE PRICING ENGINE */}
      {/* ======================================================== */}
      {activeTab === 'seasonal_pricing' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Quick stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Active Seasonal Rules
                </span>
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1 block">
                  {seasonalPriceRules.filter((r) => r.active).length} / {seasonalPriceRules.length}
                </span>
              </div>
              <div className="w-10 h-10 rounded-[8px] bg-blue-50 text-[#00388f] flex items-center justify-center font-bold">
                <Calendar className="w-5 h-5 text-[#00388f]" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Summer / Winter Seasons
                </span>
                <span className="text-2xl font-bold text-amber-600 font-mono tabular-nums mt-1 block">
                  Summer -20% · Winter +25%
                </span>
              </div>
              <div className="w-10 h-10 rounded-[8px] bg-amber-50 text-amber-600 flex items-center justify-center">
                <Sun className="w-5 h-5 text-amber-600" />
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Multi-Year Coverage
                </span>
                <span className="text-2xl font-bold text-emerald-600 font-mono tabular-nums mt-1 block">
                  2024 – 2030 (7 Yrs)
                </span>
              </div>
              <div className="w-10 h-10 rounded-[8px] bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </div>

          {/* Interactive Live Price Simulator & Tester */}
          <div className="bg-[#00388f] text-white rounded-[12px] border border-[#002a6e] p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/15 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
                    Live Seasonal Price Simulator & Rule Inspector
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold tracking-tight">
                  Test How Dates & Seasons Impact Passenger Rates
                </h3>
                <p className="text-xs text-blue-100 mt-0.5">
                  Pick any attraction and calendar date to test how summer discounts, winter peaks, and specific holiday gala rules calculate automatically.
                </p>
              </div>

              <button
                type="button"
                onClick={openNewSeasonalRule}
                className="px-4 py-2 rounded-[8px] font-bold text-xs bg-white text-[#00388f] hover:bg-blue-50 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#00388f]" />
                <span>Create Seasonal Rule</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 items-center">
              <div>
                <label className="text-[11px] font-bold text-blue-200 uppercase tracking-wider block mb-1">
                  Select Excursion / Attraction
                </label>
                <select
                  value={simProductId}
                  onChange={(e) => setSimProductId(e.target.value)}
                  className="w-full bg-white/10 border border-white/25 rounded-[8px] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="text-slate-900">
                      {p.category}: {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-blue-200 uppercase tracking-wider block mb-1">
                  Select Travel Date (Year / Month / Day)
                </label>
                <input
                  type="date"
                  value={simDate}
                  onChange={(e) => setSimDate(e.target.value)}
                  className="w-full bg-white/10 border border-white/25 rounded-[8px] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-white"
                />
              </div>

              <div className="bg-white/15 rounded-[8px] p-3 border border-white/25">
                <span className="text-[11px] text-blue-200 font-bold uppercase block">
                  Effective Calculated Rate (Adult)
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold font-mono tabular-nums text-white">
                    AED {simEffective?.adult}
                  </span>
                  {simEffective?.isModified && (
                    <span className="text-xs text-blue-200 line-through font-mono">
                      AED {simEffective.originalAdult}
                    </span>
                  )}
                  {simEffective?.appliedRule && (
                    <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-bold bg-amber-400 text-slate-900">
                      {simEffective.appliedRule.labelBadge || simEffective.appliedRule.name}
                    </span>
                  )}
                </div>
                {!simEffective?.isModified && (
                  <span className="text-[11px] text-blue-200 font-medium">
                    Standard base pricing (No active rule matched for this date)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Rules List Grid */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Configured Seasonal & Date Rules ({seasonalPriceRules.length})
              </h3>
              <span className="text-xs text-slate-500">
                Sorted by priority (Product Specific &gt; Category &gt; Global All)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {seasonalPriceRules.map((rule) => {
                const isActive = rule.active;

                return (
                  <div
                    key={rule.id}
                    className={`bg-white rounded-[12px] border p-5 space-y-3 transition-colors ${
                      isActive ? 'border-slate-200 hover:border-blue-300' : 'border-slate-200 opacity-60 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${
                              rule.adjustmentType === 'percentage'
                                ? (rule.adjustmentPercentage || 0) > 0
                                  ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-purple-100 text-purple-800 border border-purple-200'
                            }`}
                          >
                            {rule.adjustmentType === 'percentage'
                              ? `${(rule.adjustmentPercentage || 0) > 0 ? '+' : ''}${rule.adjustmentPercentage}% Adjustment`
                              : `Fixed Override: AED ${rule.fixedAdultPrice}`}
                          </span>

                          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 text-slate-700">
                            Target: {rule.targetType.toUpperCase()}
                            {rule.targetType === 'category' && ` (${rule.targetCategory})`}
                            {rule.targetType === 'product' && ` (${products.find((p) => p.id === rule.targetProductId)?.title || rule.targetProductId})`}
                          </span>
                        </div>

                        <h4 className="text-base font-bold text-slate-900">
                          {rule.name}
                        </h4>
                      </div>

                      {/* Active Toggle Switch */}
                      <button
                        type="button"
                        onClick={() => toggleSeasonalPriceRule(rule.id)}
                        className={`px-3 py-1 text-xs font-bold rounded-[8px] transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                        }`}
                      >
                        {isActive ? 'Active' : 'Paused'}
                      </button>
                    </div>

                    {/* Rule Timing Criteria */}
                    <div className="bg-slate-50 rounded-[12px] p-3 border border-slate-200 text-xs space-y-1.5">
                      {rule.ruleType === 'seasonal_months' && (
                        <div>
                          <span className="font-semibold text-slate-700 block">
                            Applicable Months:
                          </span>
                          <span className="text-slate-600 font-mono text-[11px]">
                            {rule.months?.map((m) => ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]).join(', ')}
                          </span>
                          <span className="text-slate-500 font-mono text-[11px] block mt-0.5">
                            Years: {rule.years && rule.years.length > 0 ? rule.years.join(', ') : 'All Years'}
                          </span>
                        </div>
                      )}

                      {rule.ruleType === 'date_range' && (
                        <div>
                          <span className="font-semibold text-slate-700 block">Date Range:</span>
                          <span className="text-slate-600 font-mono text-[11px]">
                            {rule.startDate} to {rule.endDate}
                          </span>
                        </div>
                      )}

                      {rule.ruleType === 'specific_dates' && (
                        <div>
                          <span className="font-semibold text-slate-700 block">Specific Dates:</span>
                          <span className="text-slate-600 font-mono text-[11px]">
                            {rule.specificDates?.join(', ')}
                          </span>
                        </div>
                      )}

                      {rule.labelBadge && (
                        <div className="pt-1 border-t border-slate-200 flex items-center gap-1.5">
                          <span className="text-[11px] text-slate-400 font-bold uppercase">Storefront Badge:</span>
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-white border border-slate-300 text-slate-800">
                            {rule.labelBadge}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEditSeasonalRule(rule)}
                        className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#00388f] bg-white hover:bg-slate-50 border border-slate-200 rounded-[8px] transition-colors flex items-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit Rule</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete pricing rule?',
                            message: `Remove seasonal pricing rule "${rule.name}"?`,
                            confirmLabel: 'Delete rule',
                            severity: 'error'
                          });
                          if (!ok) return;
                          deleteSeasonalPriceRule(rule.id);
                          notifyWarning(`Deleted seasonal rule "${rule.name}".`);
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-rose-600 hover:text-white hover:bg-rose-600 bg-white border border-rose-200 rounded-[8px] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: BOOKING INTAKE & MULTI-YEAR AVAILABILITY HORIZON */}
      {/* ======================================================== */}
      {activeTab === 'availability_horizon' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Information & Bulk Category Controls */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#00388f]" />
                <span>Super Admin Booking Intake & Horizon Duration Controls</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Turn product bookings active or inactive for today (Day), this week (Week), and this month (Month). Expand product availability start and end dates up to years (e.g. 2024 to 2029/2030).
              </p>
            </div>

            {/* Bulk Category Operations */}
            <div className="bg-[#f4f5f8] rounded-[12px] p-4 border border-slate-200">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                Bulk Category Operations
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                >
                  <option value="All">All Categories ({products.length} Products)</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      Category: {c}
                    </option>
                  ))}
                </select>

                {/* Bulk Intake On */}
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateCategoryAvailability(bulkCategory, {
                      bookingActiveDay: true,
                      bookingActiveWeek: true,
                      bookingActiveMonth: true
                    });
                    showFeedback(`Intake for ${bulkCategory} set to ACTIVE for Day, Week & Month.`);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-[8px] transition-colors"
                >
                  ✓ Enable All Intake (Day/Week/Month)
                </button>

                {/* Bulk Pause Day */}
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateCategoryAvailability(bulkCategory, {
                      bookingActiveDay: false
                    });
                    showFeedback(`Same-day bookings paused for ${bulkCategory}.`);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-[8px] transition-colors"
                >
                  Pause Same-Day Only
                </button>

                {/* Bulk Available */}
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateCategoryAvailability(bulkCategory, { isSoldOut: false });
                    showFeedback(`All products in ${bulkCategory} marked as AVAILABLE.`);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-[#00388f] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-[8px] transition-colors"
                >
                  Mark Category Available
                </button>

                {/* Bulk Sold Out */}
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateCategoryAvailability(bulkCategory, { isSoldOut: true });
                    showFeedback(`All products in ${bulkCategory} marked as SOLD OUT.`);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-[8px] transition-colors"
                >
                  Mark Category Sold Out
                </button>

                {/* Expand Horizon to 5 Years */}
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateCategoryAvailability(bulkCategory, {
                      availabilityStartDate: '2024-01-01',
                      availabilityEndDate: '2029-12-31',
                      horizonYears: 5
                    });
                    showFeedback(`Availability for ${bulkCategory} expanded to 5 Years (until Dec 2029).`);
                  }}
                  className="px-3.5 py-2 text-xs font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-[8px] transition-colors flex items-center gap-1"
                >
                  <Calendar className="w-3.5 h-3.5 text-purple-700" />
                  <span>Expand Horizon to 5 Years (2024–2029)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Product Availability Table */}
          <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Individual Product Availability & Intake Matrix ({filteredProducts.length})
              </span>
              <span className="text-xs text-slate-500 font-mono">
                Click switches to update live instantly
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Product / Attraction</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-center">Status (Available / Sold Out)</th>
                    <th className="py-3 px-4 text-center">Take Day Bookings</th>
                    <th className="py-3 px-4 text-center">Take Week Bookings</th>
                    <th className="py-3 px-4 text-center">Take Month Bookings</th>
                    <th className="py-3 px-4">Availability Horizon (Years)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProducts.map((p) => {
                    const isSoldOut = !!p.isSoldOut;

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.heroImage}
                              alt=""
                              className="w-10 h-10 rounded-[8px] object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <span className="font-bold text-slate-900 block truncate max-w-xs">
                                {p.title}
                              </span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                ID: {p.id}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-semibold text-[#00388f]">
                          {p.category}
                        </td>

                        {/* Sold Out vs Available Toggle */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              toggleProductSoldOut(p.id);
                              showFeedback(`"${p.title}" marked as ${isSoldOut ? 'AVAILABLE' : 'SOLD OUT'}`);
                            }}
                            className={`px-3 py-1.5 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
                              isSoldOut
                                ? 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                            }`}
                          >
                            {isSoldOut ? 'SOLD OUT' : 'AVAILABLE'}
                          </button>
                        </td>

                        {/* Day Intake */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              toggleProductBookingIntake(p.id, {
                                day: p.bookingActiveDay === false ? true : false
                              })
                            }
                            className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                              p.bookingActiveDay !== false
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                : 'bg-slate-100 text-slate-400 line-through'
                            }`}
                          >
                            {p.bookingActiveDay !== false ? 'Active Today' : 'Paused Today'}
                          </button>
                        </td>

                        {/* Week Intake */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              toggleProductBookingIntake(p.id, {
                                week: p.bookingActiveWeek === false ? true : false
                              })
                            }
                            className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                              p.bookingActiveWeek !== false
                                ? 'bg-blue-50 text-[#00388f] border border-blue-200 hover:bg-blue-100'
                                : 'bg-slate-100 text-slate-400 line-through'
                            }`}
                          >
                            {p.bookingActiveWeek !== false ? 'Active Week' : 'Paused Week'}
                          </button>
                        </td>

                        {/* Month Intake */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              toggleProductBookingIntake(p.id, {
                                month: p.bookingActiveMonth === false ? true : false
                              })
                            }
                            className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
                              p.bookingActiveMonth !== false
                                ? 'bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100'
                              : 'bg-slate-100 text-slate-400 line-through'
                            }`}
                          >
                            {p.bookingActiveMonth !== false ? 'Active Month' : 'Paused Month'}
                          </button>
                        </td>

                        {/* Horizon Duration */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 font-mono text-[11px]">
                            <select
                              value={p.horizonYears || 5}
                              onChange={(e) => {
                                const years = Number(e.target.value);
                                const endYear = 2024 + years;
                                updateProductAvailability(p.id, {
                                  horizonYears: years,
                                  availabilityStartDate: p.availabilityStartDate || '2024-01-01',
                                  availabilityEndDate: `${endYear}-12-31`
                                });
                                showFeedback(`Horizon for "${p.title}" set to ${years} Years (until Dec ${endYear})`);
                              }}
                              className="bg-slate-100 border border-slate-300 rounded px-2 py-1 text-slate-800 text-xs font-semibold"
                            >
                              <option value={1}>1 Year (2025)</option>
                              <option value={2}>2 Years (2026)</option>
                              <option value={3}>3 Years (2027)</option>
                              <option value={5}>5 Years (2029)</option>
                              <option value={6}>6 Years (2030)</option>
                            </select>
                            <span className="text-slate-500 text-[11px]">
                              Until {p.availabilityEndDate || '2029-12-31'}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 4: HOLIDAY PACKAGES & COMBOS BUILDER */}
      {/* ======================================================== */}
      {activeTab === 'holiday_combos' && (
        <div className="space-y-6 animate-fadeIn">
          {/* Header & Description */}
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 rounded text-[11px] font-bold uppercase bg-purple-50 text-purple-700 border border-purple-200">
                  Combo Holiday Packages
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500">
                  Bundle individual activities or complete multi-day holiday packages
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                Combo Packages & Complete Holiday Bundles
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
                Super Admin can create holiday package bundles by selecting particular products from experience categories. Users can book either an individual activity/attraction or a complete holiday package with bundled savings.
              </p>
            </div>

            <button
              type="button"
              onClick={openNewComboModal}
              className="px-4 py-2.5 rounded-[8px] font-bold text-xs bg-[#00388f] text-white hover:bg-[#002a6e] transition-all flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Create Holiday Package Combo</span>
            </button>
          </div>

          {/* Holiday Packages Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {holidayPackages.map((combo) => {
              const isAvailable = combo.status === 'available';

              return (
                <div
                  key={combo.id}
                  className={`bg-white rounded-[12px] overflow-hidden border transition-colors flex flex-col justify-between ${
                    isAvailable ? 'border-slate-200 hover:border-blue-300' : 'border-rose-300 ring-1 ring-rose-200/50'
                  }`}
                >
                  <div>
                    {/* Hero Thumbnail with Badges */}
                    <div className="relative h-56 w-full overflow-hidden bg-slate-100">
                      <img
                        src={combo.heroImage}
                        alt={combo.title}
                        className={`w-full h-full object-cover ${
                          !isAvailable ? 'grayscale contrast-125 opacity-80' : ''
                        }`}
                      />

                      <div className="absolute top-3 left-3 flex flex-col gap-1.5 items-start">
                        {/* Status Toggle Switch */}
                        <button
                          type="button"
                          onClick={() => {
                            toggleHolidayPackageStatus(combo.id);
                            showFeedback(`"${combo.title}" is now ${isAvailable ? 'SOLD OUT' : 'AVAILABLE'}`);
                          }}
                          className={`px-3 py-1 text-xs font-bold rounded-[8px] cursor-pointer transition-colors flex items-center gap-1.5 ${
                            isAvailable
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-rose-600 text-white hover:bg-rose-700'
                          }`}
                        >
                          {isAvailable ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                              <span>AVAILABLE</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5 text-white" />
                              <span>SOLD OUT</span>
                            </>
                          )}
                        </button>

                        {combo.badge && (
                          <span className="px-2.5 py-0.5 rounded-[6px] text-[11px] font-bold bg-amber-400 text-slate-900">
                            {combo.badge}
                          </span>
                        )}
                      </div>

                      <div className="absolute top-3 right-3 bg-white px-3 py-1 rounded-[8px] border border-slate-200 text-xs font-bold text-slate-800">
                        {combo.duration}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 space-y-4">
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                          <span className="font-semibold text-[#00388f] uppercase tracking-wider text-[11px]">
                            {combo.category}
                          </span>
                          <span className="font-mono text-slate-400">
                            {combo.includedProductIds.length} Attractions Included
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-slate-900 leading-snug">
                          {combo.title}
                        </h3>
                        <p className="text-xs text-slate-500 italic mt-0.5">
                          {combo.tagline}
                        </p>
                        <p className="text-xs text-slate-600 leading-relaxed mt-2 line-clamp-2">
                          {combo.description}
                        </p>
                      </div>

                      {/* Bundled Attractions Chips */}
                      <div className="bg-slate-50 p-3.5 rounded-[12px] border border-slate-200 space-y-2">
                        <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block font-mono">
                          Included Experiences in this Package:
                        </span>
                        <div className="space-y-1.5">
                          {combo.includedProductIds.map((pId) => {
                            const p = products.find((prod) => prod.id === pId);
                            if (!p) return null;

                            return (
                              <div
                                key={pId}
                                className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-[8px] border border-slate-200 text-xs"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="text-[#00388f] font-bold">✓</span>
                                  <span className="font-semibold text-slate-800">{p.title}</span>
                                </div>
                                <span className="font-mono text-slate-500 text-[11px]">
                                  (Indiv: AED {p.packages[0]?.pricing.adult || 0})
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Highlights */}
                      <div className="space-y-1 text-xs text-slate-600">
                        {combo.highlights?.slice(0, 3).map((hl, i) => (
                          <div key={i} className="flex items-start gap-1.5">
                            <span className="text-[#00388f] font-bold text-xs">•</span>
                            <span className="text-[11px]">{hl}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Pricing Bar & Action Buttons */}
                  <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold tabular-nums text-[#00388f] font-mono">
                          AED {combo.comboPriceAED}
                        </span>
                        {combo.individualTotalAED > combo.comboPriceAED && (
                          <span className="text-xs text-slate-400 line-through font-mono">
                            AED {combo.individualTotalAED}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-emerald-700 font-bold block">
                        Saves AED {combo.savingsAED} compared to individual tickets!
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={`#/package/${combo.id}`}
                        className="px-3 py-2 text-xs font-semibold !text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1"
                        title="View live storefront package page"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-white" />
                        <span className="text-white">Preview Page</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => openEditComboModal(combo)}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-[#00388f] bg-white border border-slate-200 rounded-[8px] transition-colors flex items-center gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete holiday package?',
                            message: `Remove holiday combo "${combo.title}"?`,
                            confirmLabel: 'Delete package',
                            severity: 'error'
                          });
                          if (!ok) return;
                          deleteHolidayPackage(combo.id);
                          notifyWarning(`Deleted holiday package "${combo.title}".`);
                        }}
                        className="px-3 py-2 text-xs font-semibold text-rose-600 hover:text-white hover:bg-rose-600 bg-white border border-rose-200 rounded-[8px] transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CATEGORY MANAGER */}
      {/* ======================================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[12px] max-w-xl w-full border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Manage Categories & Category Types</h3>
                <p className="text-xs text-slate-500">Create category types, organize catalog categories, and add products directly</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsCategoryModalOpen(false);
                    setActiveModule('experience_categories');
                  }}
                  className="px-2.5 py-1.5 rounded-[8px] text-[11px] font-semibold text-[#00388f] bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors cursor-pointer"
                >
                  Full Category Studio
                </button>
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {categoryFeedback && (
              <MuiAlert severity="info" dense onClose={() => setCategoryFeedback(null)}>
                {categoryFeedback}
              </MuiAlert>
            )}

            <form onSubmit={handleCreateCategory} className="space-y-2.5 bg-[#f4f5f8] border border-slate-200 rounded-[12px] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Category Type
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingInlineType((v) => !v)}
                  className="text-[11px] font-semibold text-[#00388f] hover:underline cursor-pointer"
                >
                  {isAddingInlineType ? 'Select Existing Type' : '+ New Type'}
                </button>
              </div>

              {isAddingInlineType ? (
                <input
                  type="text"
                  placeholder="New Category Type (e.g. Water Parks & Marine)"
                  value={inlineTypeInput}
                  onChange={(e) => setInlineTypeInput(e.target.value)}
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f]"
                />
              ) : (
                <select
                  value={newCatType}
                  onChange={(e) => setNewCatType(e.target.value)}
                  className="w-full bg-white border border-slate-200 px-3 py-2 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f]"
                >
                  {categoryTypes.map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </select>
              )}

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={newCatAdultAge}
                  onChange={(e) => setNewCatAdultAge(e.target.value)}
                  placeholder="Adult (12+ yrs)"
                  aria-label="Adult age range"
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-[8px] text-[11px] text-slate-900 outline-none focus:border-[#00388f]"
                />
                <input
                  type="text"
                  value={newCatChildAge}
                  onChange={(e) => setNewCatChildAge(e.target.value)}
                  placeholder="Child (3–11 yrs)"
                  aria-label="Child age range"
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-[8px] text-[11px] text-slate-900 outline-none focus:border-[#00388f]"
                />
                <input
                  type="text"
                  value={newCatInfantAge}
                  onChange={(e) => setNewCatInfantAge(e.target.value)}
                  placeholder="Infant (0–2 yrs)"
                  aria-label="Infant age range"
                  className="bg-white border border-slate-200 px-2.5 py-1.5 rounded-[8px] text-[11px] text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCatAdultCompulsory}
                  onChange={(e) => setNewCatAdultCompulsory(e.target.checked)}
                  className="accent-[#00388f]"
                />
                <span>Make Adults Compulsory in this Category</span>
              </label>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Category Name (e.g. Helicopter Tours)"
                  value={newCatInput}
                  onChange={(e) => setNewCatInput(e.target.value)}
                  className="flex-1 bg-white border border-slate-200 px-3 py-2 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-bold rounded-[8px] text-xs transition-colors shrink-0 cursor-pointer"
                >
                  Add Category
                </button>
              </div>
            </form>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-[12px]">
              {categories.map((cat) => {
                const count = products.filter((p) => p.category === cat).length;
                const catMeta = experienceCategories.find((ec) => ec.name.toLowerCase() === cat.toLowerCase());
                const catPolicy = normalizeGuestAgePolicy(catMeta?.agePolicy);
                const isEditing = editingCategoryName === cat;

                return (
                  <div key={cat} className="p-3 flex items-center justify-between gap-2 hover:bg-slate-50 text-xs">
                    {isEditing ? (
                      <div className="flex items-center gap-2 flex-1 mr-2">
                        <input
                          type="text"
                          value={editCatInput}
                          onChange={(e) => setEditCatInput(e.target.value)}
                          className="bg-white border border-[#00388f] px-2 py-1 rounded text-xs text-slate-900 w-full outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(cat)}
                          className="px-2 py-1 bg-emerald-600 text-white rounded text-[11px] font-bold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategoryName(null)}
                          className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">{cat}</span>
                          {catMeta?.categoryType && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-medium">
                              {catMeta.categoryType}
                            </span>
                          )}
                        </div>
                        <div className="text-slate-400 text-[11px] font-mono">
                          {count} {catMeta?.itemLabel ? `${catMeta.itemLabel.toLowerCase()}s` : 'items'} · A {catPolicy.adultAgeRange} / C {catPolicy.childAgeRange} / I {catPolicy.infantAgeRange}
                        </div>
                      </div>
                    )}

                    {!isEditing && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {catMeta && (
                          <button
                            type="button"
                            onClick={() => {
                              const nextCompulsory = !catPolicy.adultCompulsory;
                              updateExperienceCategory(
                                catMeta.id,
                                {
                                  agePolicy: {
                                    ...catPolicy,
                                    adultCompulsory: nextCompulsory,
                                    minAdults: nextCompulsory ? Math.max(1, catPolicy.minAdults || 1) : 0
                                  }
                                },
                                true
                              );
                            }}
                            className={`px-2 py-1 text-[11px] font-semibold rounded-md border cursor-pointer transition-colors ${
                              catPolicy.adultCompulsory
                                ? 'bg-blue-50 text-[#00388f] border-blue-200 hover:bg-blue-100'
                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                            }`}
                            title="Toggle whether adults are compulsory for bookings in this category"
                          >
                            {catPolicy.adultCompulsory ? 'Adults Compulsory' : 'Adults Optional'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setIsCategoryModalOpen(false);
                            onOpenCreateProduct(cat);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#00388f] bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer flex items-center gap-1"
                          title={`Add ${catMeta?.itemLabel || 'Item'} under ${cat}`}
                        >
                          <Plus className="w-3 h-3" strokeWidth={1.75} />
                          <span>Add Item</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategoryName(cat);
                            setEditCatInput(cat);
                          }}
                          className="p-1 text-slate-400 hover:text-[#00388f] rounded"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete category?',
                              message: `Delete "${cat}" category? Products in this category will remain untouched.`,
                              confirmLabel: 'Delete',
                              severity: 'error'
                            });
                            if (!ok) return;
                            deleteCategory(cat);
                            notifyWarning(`Deleted category "${cat}".`);
                          }}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: SEASONAL PRICING RULE BUILDER */}
      {/* ======================================================== */}
      {isSeasonalRuleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[12px] max-w-2xl w-full border border-slate-200 p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingRule ? 'Edit Seasonal Price Rule' : 'Create Seasonal & Date-Driven Price Rule'}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure summer pricing, winter pricing, multi-year rules, and specific holiday rates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSeasonalRuleModalOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSeasonalRule} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Rule Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Summer Sunshine Saver (June - Sept)"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              {/* Target Scope */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Application Scope</label>
                  <select
                    value={ruleTargetType}
                    onChange={(e: any) => setRuleTargetType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                  >
                    <option value="all">Global (All Categories & Products)</option>
                    <option value="category">Specific Category</option>
                    <option value="product">Specific Product</option>
                  </select>
                </div>

                {ruleTargetType === 'category' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Select Target Category</label>
                    <select
                      value={ruleTargetCategory}
                      onChange={(e) => setRuleTargetCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                {ruleTargetType === 'product' && (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Select Target Product</label>
                    <select
                      value={ruleTargetProductId}
                      onChange={(e) => setRuleTargetProductId(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>{p.category}: {p.title}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Rule Timing Type */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">Rule Timing Criteria</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setRuleType('seasonal_months')}
                    className={`py-2 px-3 rounded-[8px] font-bold border transition-all ${
                      ruleType === 'seasonal_months'
                        ? 'bg-[#00388f] text-white border-[#00388f]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Seasonal Months & Years
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuleType('date_range')}
                    className={`py-2 px-3 rounded-[8px] font-bold border transition-all ${
                      ruleType === 'date_range'
                        ? 'bg-[#00388f] text-white border-[#00388f]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Start Date to End Date
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuleType('specific_dates')}
                    className={`py-2 px-3 rounded-[8px] font-bold border transition-all ${
                      ruleType === 'specific_dates'
                        ? 'bg-[#00388f] text-white border-[#00388f]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    Specific Gala / Holiday Dates
                  </button>
                </div>
              </div>

              {/* Timing Controls according to ruleType */}
              {ruleType === 'seasonal_months' && (
                <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800">Select Applicable Months</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRuleMonths([6, 7, 8, 9])}
                        className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800"
                      >
                        Summer Preset (Jun-Sep)
                      </button>
                      <button
                        type="button"
                        onClick={() => setRuleMonths([11, 12, 1, 2, 3])}
                        className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-[#00388f]"
                      >
                        Winter Preset (Nov-Mar)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
                    {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((mName, i) => {
                      const mNum = i + 1;
                      const isSel = ruleMonths.includes(mNum);
                      return (
                        <button
                          key={mNum}
                          type="button"
                          onClick={() => {
                            if (isSel) {
                              setRuleMonths(ruleMonths.filter((m) => m !== mNum));
                            } else {
                              setRuleMonths([...ruleMonths, mNum]);
                            }
                          }}
                          className={`py-1.5 rounded-[8px] font-mono font-bold text-xs transition-colors ${
                            isSel ? 'bg-[#00388f] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {mName}
                        </button>
                      );
                    })}
                  </div>

                  {/* Multi-Year Selection */}
                  <div className="pt-2 border-t border-slate-200">
                    <span className="font-bold text-slate-800 block mb-1">Applicable Calendar Years:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => {
                        const isYrSel = ruleYears.includes(yr);
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              if (isYrSel) {
                                setRuleYears(ruleYears.filter((y) => y !== yr));
                              } else {
                                setRuleYears([...ruleYears, yr]);
                              }
                            }}
                            className={`px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
                              isYrSel ? 'bg-[#00388f] text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {yr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {ruleType === 'date_range' && (
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-[8px] border border-slate-200">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Start Date</label>
                    <input
                      type="date"
                      required
                      value={ruleStartDate}
                      onChange={(e) => setRuleStartDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">End Date</label>
                    <input
                      type="date"
                      required
                      value={ruleEndDate}
                      onChange={(e) => setRuleEndDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {ruleType === 'specific_dates' && (
                <div className="bg-slate-50 p-4 rounded-[8px] border border-slate-200 space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="date"
                      value={ruleSpecificDateInput}
                      onChange={(e) => setRuleSpecificDateInput(e.target.value)}
                      className="bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (ruleSpecificDateInput && !ruleSpecificDates.includes(ruleSpecificDateInput)) {
                          setRuleSpecificDates([...ruleSpecificDates, ruleSpecificDateInput]);
                          setRuleSpecificDateInput('');
                        }
                      }}
                      className="px-3 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-bold rounded-[8px] cursor-pointer"
                    >
                      Add Date
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ruleSpecificDates.map((dt) => (
                      <span key={dt} className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-800 font-mono text-[11px] flex items-center gap-1">
                        {dt}
                        <button
                          type="button"
                          onClick={() => setRuleSpecificDates(ruleSpecificDates.filter((d) => d !== dt))}
                          className="text-rose-500 font-bold ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Adjustment Calculation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Pricing Adjustment Mode</label>
                  <select
                    value={ruleAdjustmentType}
                    onChange={(e: any) => setRuleAdjustmentType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                  >
                    <option value="percentage">Percentage Markup / Discount (%)</option>
                    <option value="fixed_override">Fixed Override Rate (AED)</option>
                  </select>
                </div>

                {ruleAdjustmentType === 'percentage' ? (
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Adjustment Percentage (Negative for discount, Positive for peak)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="1"
                        value={ruleAdjustmentPercentage}
                        onChange={(e) => setRuleAdjustmentPercentage(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none font-mono font-bold"
                      />
                      <span className="font-bold font-mono text-slate-600">%</span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-[11px]">Adult (AED)</label>
                      <input
                        type="number"
                        value={ruleFixedAdult}
                        onChange={(e) => setRuleFixedAdult(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-2 py-2 text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-[11px]">Kid (AED)</label>
                      <input
                        type="number"
                        value={ruleFixedKid}
                        onChange={(e) => setRuleFixedKid(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-2 py-2 text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1 text-[11px]">Infant (AED)</label>
                      <input
                        type="number"
                        value={ruleFixedInfant}
                        onChange={(e) => setRuleFixedInfant(Number(e.target.value))}
                        className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-2 py-2 text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Storefront Badge Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. Summer Sunshine Saver · 20% Off"
                  value={ruleLabelBadge}
                  onChange={(e) => setRuleLabelBadge(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSeasonalRuleModalOpen(false)}
                  className="px-4 py-2 rounded-[8px] text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-bold rounded-[8px] transition-all"
                >
                  {editingRule ? 'Save Changes' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: COMBO HOLIDAY PACKAGE BUILDER */}
      {/* ======================================================== */}
      {isComboModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-[12px] max-w-3xl w-full border border-slate-200 p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingCombo ? 'Edit Holiday Package Combo' : 'Create Complete Holiday Package Combo'}
                </h3>
                <p className="text-xs text-slate-500">
                  Bundle attractions from categories into complete holiday passes sold on the frontend website.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComboModalOpen(false)}
                className="p-1 rounded-[8px] text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCombo} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Package Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dubai Sea & Sky Grand Holiday Package"
                    value={comboTitle}
                    onChange={(e) => setComboTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tagline</label>
                  <input
                    type="text"
                    placeholder="e.g. Luxury Dinner Cruise + Desert Safari 4x4"
                    value={comboTagline}
                    onChange={(e) => setComboTagline(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={comboDescription}
                  onChange={(e) => setComboDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duration Tag</label>
                  <input
                    type="text"
                    value={comboDuration}
                    onChange={(e) => setComboDuration(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Hero Image URL</label>
                  <input
                    type="url"
                    value={comboHeroImage}
                    onChange={(e) => setComboHeroImage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Availability Status</label>
                  <select
                    value={comboStatus}
                    onChange={(e: any) => setComboStatus(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                  >
                    <option value="available">Available for Booking</option>
                    <option value="sold_out">Sold Out</option>
                  </select>
                </div>
              </div>

              {/* Included Attractions Multi-Select Matrix */}
              <div className="bg-slate-50 p-4 rounded-[12px] border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 uppercase tracking-wider block font-mono">
                    Select Attractions / Activities to Include ({comboSelectedProductIds.length} Selected)
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    Individual Total Sum: <strong className="text-slate-900">AED {comboIndividualSum}</strong>
                  </span>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y divide-slate-200 bg-white rounded-[12px] border border-slate-200">
                  {products.map((p) => {
                    const isSelected = comboSelectedProductIds.includes(p.id);
                    const adultPrice = p.packages[0]?.pricing.adult || 0;

                    return (
                      <label
                        key={p.id}
                        className="p-2.5 flex items-center justify-between hover:bg-slate-50 cursor-pointer text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setComboSelectedProductIds([...comboSelectedProductIds, p.id]);
                              } else {
                                setComboSelectedProductIds(comboSelectedProductIds.filter((id) => id !== p.id));
                              }
                            }}
                            className="rounded text-[#00388f] focus:ring-[#00388f] w-4 h-4"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block">{p.title}</span>
                            <span className="text-[11px] text-[#00388f] font-semibold">{p.category}</span>
                          </div>
                        </div>

                        <span className="font-mono text-slate-700 font-bold">
                          AED {adultPrice}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Combo Pricing & Calculated Savings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-blue-50/50 p-4 rounded-[12px] border border-blue-100">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    Combo Package Deal Price (AED)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={comboPriceAED}
                    onChange={(e) => setComboPriceAED(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-slate-900 font-mono font-bold text-base outline-none focus:border-[#00388f]"
                  />
                </div>

                <div className="flex flex-col justify-center">
                  <span className="text-[11px] font-bold text-slate-500 uppercase font-mono">
                    Customer Savings Calculation
                  </span>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-lg font-bold tabular-nums text-emerald-700 font-mono">
                      Save AED {comboSavings} ({comboSavingsPercent}%)
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      vs AED {comboIndividualSum}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Highlights (One per line)</label>
                  <textarea
                    rows={3}
                    value={comboHighlightsInput}
                    onChange={(e) => setComboHighlightsInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Inclusions (One per line)</label>
                  <textarea
                    rows={3}
                    value={comboInclusionsInput}
                    onChange={(e) => setComboInclusionsInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none"
                  />
                </div>
              </div>

              {comboErrorMsg && (
                <MuiAlert severity="error" dense onClose={() => setComboErrorMsg(null)}>
                  {comboErrorMsg}
                </MuiAlert>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsComboModalOpen(false)}
                  className="px-4 py-2 rounded-[8px] text-slate-600 hover:bg-slate-100 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-bold rounded-[8px] transition-all"
                >
                  {editingCombo ? 'Save Package Changes' : 'Create Holiday Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BokunSyncModal
        isOpen={isBokunSyncOpen}
        onClose={() => setIsBokunSyncOpen(false)}
        defaultTab="products"
      />
    </div>
  );
};
