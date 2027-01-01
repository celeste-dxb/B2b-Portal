import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Home,
  Clock,
  DollarSign,
  Utensils,
  Ship,
  Users,
  Search,
  Filter,
  Eye,
  EyeOff,
  Layers,
  ArrowRight,
  ExternalLink,
  Gift,
  Briefcase,
  Check,
  Tag
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { EventPackage, EventCategory, EventFoodOption } from '../../types';

const PRESET_EVENT_IMAGES = [
  { label: 'Birthday Celebrations', url: '/src/assets/images/dubai_dinner_cruise_hero_1795530688384.jpg' },
  { label: 'Wedding & Romance', url: '/src/assets/images/dubai_megayacht_charter_hero_1795530688536.jpg' },
  { label: 'Family Banquet', url: '/src/assets/images/tour_sunset_catamaran_1793364670852.jpg' },
  { label: 'Product Launch & PR', url: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg' },
  { label: 'Executive Boardroom', url: '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg' },
  { label: 'Awards Gala Dinner', url: '/src/assets/images/tour_whale_watching_zodiac_1793364672760.jpg' },
  { label: 'Corporate Luncheon', url: '/src/assets/images/tour_sea_kayak_caves_1793364673423.jpg' },
  { label: 'Luxury Megayacht', url: '/src/assets/images/tour_ebike_alpine_trail_1793364673474.jpg' }
];

export const EventsManagementView: React.FC = () => {
  const {
    eventCategories,
    addEventCategory,
    updateEventCategory,
    deleteEventCategory,
    toggleEventCategoryFeaturedOnHome,
    eventPackages,
    addEventPackage,
    updateEventPackage,
    deleteEventPackage,
    toggleEventPackageStatus,
    toggleEventPackageFeaturedOnHome,
    toggleEventPackageActive
  } = useCeleste();
  const { notifySuccess, notifyWarning, confirm } = useNotification();

  const [activeTab, setActiveTab] = useState<'packages' | 'categories'>('packages');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Package Modal State
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<EventPackage | null>(null);

  // Package Form Fields
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgCategoryId, setPkgCategoryId] = useState('');
  const [pkgTagline, setPkgTagline] = useState('');
  const [pkgDescription, setPkgDescription] = useState('');
  const [pkgImage, setPkgImage] = useState(PRESET_EVENT_IMAGES[0].url);
  const [pkgCapacity, setPkgCapacity] = useState('20 to 100 Guests');
  const [pkgVessel, setPkgVessel] = useState('Lotus Twin-Deck Catamaran');
  const [pkgHoursOperating, setPkgHoursOperating] = useState<number>(3);
  const [pkgCostPerHour, setPkgCostPerHour] = useState<number>(1500);
  const [pkgStartingPrice, setPkgStartingPrice] = useState<number>(4500);
  const [pkgFoodOption, setPkgFoodOption] = useState<EventFoodOption>('both_options');
  const [pkgFoodDetails, setPkgFoodDetails] = useState('Copthorne 5-Star International Buffet included (Halal certified)');
  const [pkgPriceWithFood, setPkgPriceWithFood] = useState<number>(4500);
  const [pkgPriceWithoutFood, setPkgPriceWithoutFood] = useState<number>(3500);
  const [pkgBadge, setPkgBadge] = useState('Popular');
  const [pkgInclusionsText, setPkgInclusionsText] = useState('');
  const [pkgOccasionsText, setPkgOccasionsText] = useState('');
  const [pkgFeaturedOnHome, setPkgFeaturedOnHome] = useState(true);
  const [pkgStatus, setPkgStatus] = useState<'available' | 'sold_out'>('available');

  // Category Modal State
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<EventCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catBadgeText, setCatBadgeText] = useState('Featured');
  const [catFeaturedOnHome, setCatFeaturedOnHome] = useState(true);

  // Filtered packages
  const filteredPackages = useMemo(() => {
    return eventPackages.filter((pkg) => {
      const matchesSearch =
        pkg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.vessel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pkg.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory =
        categoryFilter === 'all' ||
        pkg.categoryId === categoryFilter ||
        pkg.category.toLowerCase() === categoryFilter.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [eventPackages, searchQuery, categoryFilter]);

  const handleOpenAddPackage = () => {
    setEditingPackage(null);
    setPkgTitle('');
    setPkgCategoryId(eventCategories[0]?.id || 'evcat-family');
    setPkgTagline('');
    setPkgDescription('');
    setPkgImage(PRESET_EVENT_IMAGES[0].url);
    setPkgCapacity('20 to 100 Guests');
    setPkgVessel('Lotus Twin-Deck Catamaran');
    setPkgHoursOperating(3);
    setPkgCostPerHour(1500);
    setPkgStartingPrice(4500);
    setPkgFoodOption('both_options');
    setPkgFoodDetails('Copthorne 5-Star International Buffet included (Halal certified)');
    setPkgPriceWithFood(4500);
    setPkgPriceWithoutFood(3500);
    setPkgBadge('Featured Package');
    setPkgInclusionsText('Multi-tier custom celebration cake\nProfessional sound system with Bluetooth\n5-Star Copthorne Hotel international buffet\nThemed balloon styling & ambient lighting\nUnlimited mocktails, soft beverages & water');
    setPkgOccasionsText('Milestone Birthdays, Jubilees, Anniversaries, Corporate Mixers');
    setPkgFeaturedOnHome(true);
    setPkgStatus('available');
    setIsPackageModalOpen(true);
  };

  const handleOpenEditPackage = (pkg: EventPackage) => {
    setEditingPackage(pkg);
    setPkgTitle(pkg.title);
    setPkgCategoryId(pkg.categoryId || eventCategories[0]?.id || '');
    setPkgTagline(pkg.tagline);
    setPkgDescription(pkg.description);
    setPkgImage(pkg.image);
    setPkgCapacity(pkg.capacity);
    setPkgVessel(pkg.vessel);
    setPkgHoursOperating(pkg.hoursOperating || 3);
    setPkgCostPerHour(pkg.costPerHourAED || 1500);
    setPkgStartingPrice(pkg.startingPriceAED || 4500);
    setPkgFoodOption(pkg.foodOption || 'both_options');
    setPkgFoodDetails(pkg.foodDetails || '');
    setPkgPriceWithFood(pkg.priceWithFoodAED || pkg.startingPriceAED || 4500);
    setPkgPriceWithoutFood(pkg.priceWithoutFoodAED || Math.round((pkg.startingPriceAED || 4500) * 0.8));
    setPkgBadge(pkg.badge || '');
    setPkgInclusionsText((pkg.inclusions || []).join('\n'));
    setPkgOccasionsText((pkg.recommendedOccasions || []).join(', '));
    setPkgFeaturedOnHome(pkg.featuredOnHome);
    setPkgStatus(pkg.status);
    setIsPackageModalOpen(true);
  };

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgTitle.trim()) return;

    const matchedCat = eventCategories.find((c) => c.id === pkgCategoryId) || eventCategories[0];
    const categoryName = matchedCat ? matchedCat.name : 'Family Celebrations';

    const inclusions = pkgInclusionsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const recommendedOccasions = pkgOccasionsText
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const calculatedBase = pkgStartingPrice || (pkgHoursOperating * pkgCostPerHour);

    if (editingPackage) {
      updateEventPackage(editingPackage.id, {
        title: pkgTitle.trim(),
        categoryId: pkgCategoryId,
        category: categoryName,
        tagline: pkgTagline.trim(),
        description: pkgDescription.trim(),
        image: pkgImage.trim(),
        capacity: pkgCapacity.trim(),
        vessel: pkgVessel.trim(),
        hoursOperating: Number(pkgHoursOperating) || 3,
        costPerHourAED: Number(pkgCostPerHour) || 1500,
        startingPriceAED: Number(calculatedBase) || 4500,
        foodOption: pkgFoodOption,
        foodDetails: pkgFoodDetails.trim(),
        priceWithFoodAED: Number(pkgPriceWithFood) || Number(calculatedBase),
        priceWithoutFoodAED: Number(pkgPriceWithoutFood) || Math.round(Number(calculatedBase) * 0.8),
        badge: pkgBadge.trim() || undefined,
        inclusions: inclusions.length > 0 ? inclusions : ['Private Yacht Charter', 'Professional Crew', 'Safety Equipment'],
        recommendedOccasions: recommendedOccasions.length > 0 ? recommendedOccasions : ['Private Events'],
        featuredOnHome: pkgFeaturedOnHome,
        status: pkgStatus
      });
    } else {
      addEventPackage({
        title: pkgTitle.trim(),
        categoryId: pkgCategoryId,
        category: categoryName,
        tagline: pkgTagline.trim(),
        description: pkgDescription.trim(),
        image: pkgImage.trim(),
        capacity: pkgCapacity.trim(),
        vessel: pkgVessel.trim(),
        hoursOperating: Number(pkgHoursOperating) || 3,
        costPerHourAED: Number(pkgCostPerHour) || 1500,
        startingPriceAED: Number(calculatedBase) || 4500,
        foodOption: pkgFoodOption,
        foodDetails: pkgFoodDetails.trim(),
        priceWithFoodAED: Number(pkgPriceWithFood) || Number(calculatedBase),
        priceWithoutFoodAED: Number(pkgPriceWithoutFood) || Math.round(Number(calculatedBase) * 0.8),
        badge: pkgBadge.trim() || undefined,
        inclusions: inclusions.length > 0 ? inclusions : ['Private Yacht Charter', 'Professional Crew', 'Safety Equipment'],
        recommendedOccasions: recommendedOccasions.length > 0 ? recommendedOccasions : ['Private Events'],
        status: pkgStatus,
        active: true,
        featuredOnHome: pkgFeaturedOnHome
      });
    }

    setIsPackageModalOpen(false);
    notifySuccess(editingPackage ? `Updated event package "${pkgTitle.trim()}".` : `Created event package "${pkgTitle.trim()}".`);
  };

  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatDescription('');
    setCatBadgeText('Exclusive');
    setCatFeaturedOnHome(true);
    setIsCategoryModalOpen(true);
  };

  const handleOpenEditCategory = (cat: EventCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatDescription(cat.description);
    setCatBadgeText(cat.badgeText || '');
    setCatFeaturedOnHome(cat.featuredOnHome);
    setIsCategoryModalOpen(true);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;

    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (editingCategory) {
      updateEventCategory(editingCategory.id, {
        name: catName.trim(),
        slug,
        description: catDescription.trim(),
        badgeText: catBadgeText.trim() || undefined,
        featuredOnHome: catFeaturedOnHome
      });
    } else {
      addEventCategory({
        name: catName.trim(),
        slug,
        description: catDescription.trim(),
        badgeText: catBadgeText.trim() || undefined,
        featuredOnHome: catFeaturedOnHome,
        active: true,
        sortOrder: eventCategories.length + 1
      });
    }

    setIsCategoryModalOpen(false);
    notifySuccess(editingCategory ? `Updated event category "${catName.trim()}".` : `Created event category "${catName.trim()}".`);
  };

  const homeFeaturedCount = eventPackages.filter((p) => p.featuredOnHome && p.active).length;

  return (
    <div className="space-y-6">
      {/* 1. Header Bar */}
      <div className="bg-white p-6 rounded-[12px] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider font-semibold text-[#00388f]">
            Private Charters & Celebration Packages
          </p>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900 mt-0.5">
            Events & Celebrations Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure event packages, categories, operating hours, hourly charter rates, and catering policies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === 'packages' ? (
            <button
              type="button"
              onClick={handleOpenAddPackage}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
              <span>Create Event Package</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenAddCategory}
              className="flex items-center gap-1.5 px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
              <span>Add Event Category</span>
            </button>
          )}

          <a
            href="#/events"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-slate-200 hover:bg-[#f4f5f8] text-slate-700 font-semibold text-xs transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
            <span>View Public Events Page</span>
          </a>
        </div>
      </div>

      {/* 2. KPI Metrics Bar */}
      <div className="bg-white border border-slate-200 rounded-[12px] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Event Packages</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">{eventPackages.length}</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-medium text-slate-500">Active Categories</p>
          <p className="text-xl font-bold font-mono tabular-nums text-[#00388f] mt-0.5">{eventCategories.filter((c) => c.active).length}</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-medium text-slate-500">Featured on Home</p>
          <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">{homeFeaturedCount} Packages</p>
        </div>

        <div className="p-4">
          <p className="text-[11px] font-medium text-slate-500">Food & Catering</p>
          <p className="text-base font-bold text-emerald-700 mt-1">With / Without Food</p>
        </div>
      </div>

      {/* 3. Segmented Navigation Tabs */}
      <div className="bg-[#f4f5f8] rounded-[8px] border border-slate-200 p-1 inline-flex items-center gap-1 max-w-full overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('packages')}
          className={`py-1.5 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'packages'
              ? 'bg-[#00388f] text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
          }`}
        >
          <Gift className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Event Packages & Products ({eventPackages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`py-1.5 px-3.5 rounded-[6px] text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'categories'
              ? 'bg-[#00388f] text-white'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white'
          }`}
        >
          <Layers className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Event Categories ({eventCategories.length})</span>
        </button>
      </div>

      {/* TAB 1: EVENT PACKAGES & PRODUCTS */}
      {activeTab === 'packages' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-[12px] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type="text"
                  placeholder="Search package, vessel, category..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs outline-none focus:border-[#00388f] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <Filter className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#00388f]"
                >
                  <option value="all">All Categories ({eventPackages.length})</option>
                  {eventCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-slate-500 font-medium font-mono tabular-nums text-[11px]">
              Showing {filteredPackages.length} of {eventPackages.length} packages
            </div>
          </div>

          {filteredPackages.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-[12px] p-10 text-center space-y-3">
              <Gift className="w-9 h-9 text-slate-300 mx-auto" strokeWidth={1.75} />
              <div>
                <h3 className="text-sm font-bold text-slate-900">No Matching Event Packages</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try clearing your search or category filter, or create a new event package.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer"
              >
                <span>Reset Filters</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPackages.map((pkg) => {
              const isAvailable = pkg.status === 'available';

              return (
                <div
                  key={pkg.id}
                  className={`bg-white rounded-[12px] overflow-hidden border transition-colors duration-200 flex flex-col justify-between ${
                    isAvailable ? 'border-slate-200 hover:border-[#00388f]/40' : 'border-rose-200 bg-slate-50/50'
                  }`}
                >
                  <div>
                    {/* Clean Image Header without dark text overlay */}
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                      <img
                        src={pkg.image}
                        alt={pkg.title}
                        className={`w-full h-full object-cover transition-transform duration-500 ease-out filter brightness-[1.03] ${
                          !isAvailable ? 'grayscale contrast-125 opacity-75' : ''
                        }`}
                      />

                      {/* Top Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-1 text-[11px] font-bold rounded-[6px] bg-white text-slate-900 border border-slate-200">
                          {pkg.badge || 'VIP Event'}
                        </span>
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-[6px] bg-[#00388f] text-white">
                          {pkg.category}
                        </span>
                      </div>

                      {/* Top Right Action Buttons */}
                      <div className="absolute top-3 right-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditPackage(pkg)}
                          className="p-1.5 bg-white hover:bg-slate-50 text-slate-700 rounded-[8px] border border-slate-200 transition-colors hover:text-[#00388f] cursor-pointer"
                          title="Edit Event Package"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete event package?',
                              message: `Remove "${pkg.title}" from the events catalog?`,
                              confirmLabel: 'Delete',
                              severity: 'error'
                            });
                            if (!ok) return;
                            deleteEventPackage(pkg.id);
                            notifyWarning(`Deleted event package "${pkg.title}".`);
                          }}
                          className="p-1.5 bg-white hover:bg-rose-600 hover:text-white text-slate-600 rounded-[8px] border border-slate-200 transition-colors cursor-pointer"
                          title="Delete Event Package"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Content Section cleanly below image */}
                    <div className="p-5 space-y-3.5">
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#00388f] font-bold mb-1">
                          <span>{pkg.capacity}</span>
                          <span>{pkg.vessel}</span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900 leading-snug">
                          {pkg.title}
                        </h3>

                        <p className="text-xs text-slate-500 mt-0.5 font-medium">
                          {pkg.tagline}
                        </p>

                        <p className="text-xs text-slate-600 mt-2 leading-relaxed line-clamp-2">
                          {pkg.description}
                        </p>
                      </div>

                      {/* Operating Hours & Rate per Hour Specs */}
                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-2.5 rounded-[8px] border border-slate-100 font-mono">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#00388f] shrink-0" />
                          <div>
                            <span className="text-[11px] text-slate-400 block font-sans uppercase font-bold">Hours Operating</span>
                            <span className="font-bold text-slate-800">{pkg.hoursOperating} Hours</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <div>
                            <span className="text-[11px] text-slate-400 block font-sans uppercase font-bold">Cost per Hour</span>
                            <span className="font-bold text-slate-800">AED {pkg.costPerHourAED?.toLocaleString()}/hr</span>
                          </div>
                        </div>
                      </div>

                      {/* Food & Catering Policy Block */}
                      <div className="p-2.5 rounded-[8px] border text-xs bg-blue-50/40 border-blue-100 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#00388f] flex items-center gap-1 text-[11px]">
                            <Utensils className="w-3 h-3 text-[#00388f]" />
                            {pkg.foodOption === 'with_food'
                              ? 'Catering Included'
                              : pkg.foodOption === 'without_food'
                              ? 'Without Food (Dry Charter)'
                              : 'Both Options Available'}
                          </span>
                        </div>

                        {pkg.foodDetails && (
                          <p className="text-[11px] text-slate-600 line-clamp-1 italic">
                            {pkg.foodDetails}
                          </p>
                        )}

                        {pkg.foodOption === 'both_options' && (
                          <div className="flex items-center justify-between pt-1 border-t border-blue-100 text-[11px] font-mono">
                            <span className="text-slate-600">Without: AED {pkg.priceWithoutFoodAED}</span>
                            <span className="text-emerald-700 font-bold">With Food: AED {pkg.priceWithFoodAED}</span>
                          </div>
                        )}
                      </div>

                      {/* Inclusions summary */}
                      <div className="space-y-1 text-xs">
                        <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block">
                          Included ({pkg.inclusions.length}):
                        </span>
                        <div className="space-y-1">
                          {pkg.inclusions.slice(0, 3).map((inc, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                              <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="truncate">{inc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer: Pricing, Home Switch, and Availability Switch */}
                  <div className="p-5 pt-0 mt-auto border-t border-slate-100">
                    <div className="pt-3 flex items-baseline justify-between mb-3">
                      <div>
                        <span className="text-[11px] uppercase font-semibold text-slate-400 block">Total Package Cost</span>
                        <span className="text-lg font-bold tabular-nums text-slate-900 font-mono">
                          AED {pkg.startingPriceAED?.toLocaleString()}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleEventPackageStatus(pkg.id)}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-[8px] transition-all cursor-pointer flex items-center gap-1 ${
                          isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isAvailable ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        <span>{isAvailable ? 'AVAILABLE' : 'SOLD OUT'}</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="text-slate-500 font-medium">Homepage Section:</span>
                      <button
                        type="button"
                        onClick={() => toggleEventPackageFeaturedOnHome(pkg.id)}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-xs font-semibold transition-all cursor-pointer ${
                          pkg.featuredOnHome
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {pkg.featuredOnHome ? (
                          <>
                            <Home className="w-3 h-3 text-amber-600" />
                            <span>Shown on Home</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3 text-slate-400" />
                            <span>Catalog Only</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: EVENT CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {eventCategories.map((cat) => {
              const matchedPackages = eventPackages.filter(
                (p) => p.categoryId === cat.id || p.category.toLowerCase() === cat.name.toLowerCase()
              );

              return (
                <div
                  key={cat.id}
                  className="bg-white rounded-[12px] border border-slate-200 p-5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#00388f] font-mono">
                        /{cat.slug}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditCategory(cat)}
                          className="p-1 text-slate-500 hover:text-[#00388f] rounded hover:bg-slate-100 cursor-pointer"
                          title="Edit Category"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete event category?',
                              message: `Delete "${cat.name}" category? Linked packages will keep their data.`,
                              confirmLabel: 'Delete',
                              severity: 'error'
                            });
                            if (!ok) return;
                            deleteEventCategory(cat.id);
                            notifyWarning(`Deleted category "${cat.name}".`);
                          }}
                          className="p-1 text-slate-500 hover:text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-slate-900">{cat.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{cat.description}</p>

                    <div className="bg-slate-50 rounded-[8px] p-2.5 border border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Linked Event Packages:</span>
                      <span className="font-bold text-[#00388f] font-mono">{matchedPackages.length} Packages</span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500">Homepage Filter:</span>
                    <button
                      type="button"
                      onClick={() => toggleEventCategoryFeaturedOnHome(cat.id)}
                      className={`px-3 py-1 rounded-[8px] text-xs font-semibold cursor-pointer transition-all ${
                        cat.featuredOnHome
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {cat.featuredOnHome ? 'Featured on Home' : 'Catalog Only'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL 1: Create / Edit Event Package */}
      {isPackageModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6">
          <div className="relative bg-white border border-slate-200 text-slate-800 w-full max-w-2xl rounded-[12px] p-6 sm:p-8 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                  Event Product Editor
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingPackage ? 'Edit Event Package' : 'Create New Event Package / Product'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsPackageModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="mt-5 space-y-4 text-xs">
              {/* Row 1: Title & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Event Package Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Luxury Birthday & Jubilee Parties"
                    value={pkgTitle}
                    onChange={(e) => setPkgTitle(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f] focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Event Category *
                  </label>
                  <select
                    value={pkgCategoryId}
                    onChange={(e) => setPkgCategoryId(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f] cursor-pointer"
                  >
                    {eventCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Tagline & Vessel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Catchy Tagline *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Starlight celebrations along Dubai Marina"
                    value={pkgTagline}
                    onChange={(e) => setPkgTagline(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Assigned Vessel / Fleet *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Lotus Twin-Deck Catamaran"
                    value={pkgVessel}
                    onChange={(e) => setPkgVessel(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              {/* Row 3: Capacity & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Guest Capacity *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 10 to 150 Guests"
                    value={pkgCapacity}
                    onChange={(e) => setPkgCapacity(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                    Promo Badge
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Popular for Birthdays, Brand Prestige"
                    value={pkgBadge}
                    onChange={(e) => setPkgBadge(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              {/* Row 4: HOURS OPERATING & COST PER HOUR BREAKDOWN */}
              <div className="p-4 rounded-[8px] bg-slate-50 border border-slate-200/90 space-y-3">
                <span className="text-[11px] font-bold text-[#00388f] uppercase tracking-wider block">
                  Operating Hours & Cost Engine
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Operating Hours (Duration) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={1}
                        max={24}
                        required
                        value={pkgHoursOperating}
                        onChange={(e) => {
                          const hrs = Number(e.target.value);
                          setPkgHoursOperating(hrs);
                          setPkgStartingPrice(hrs * pkgCostPerHour);
                        }}
                        className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#00388f]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">Hours</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Cost Per Hour (AED) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={100}
                        step={50}
                        required
                        value={pkgCostPerHour}
                        onChange={(e) => {
                          const rate = Number(e.target.value);
                          setPkgCostPerHour(rate);
                          setPkgStartingPrice(pkgHoursOperating * rate);
                        }}
                        className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#00388f]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">AED/hr</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Total Package Base Cost *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min={500}
                        step={100}
                        required
                        value={pkgStartingPrice}
                        onChange={(e) => setPkgStartingPrice(Number(e.target.value))}
                        className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-mono font-bold text-[#00388f] outline-none focus:border-[#00388f]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">AED</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 5: FOOD & CATERING POLICY (WITH FOOD OR WITHOUT FOOD) */}
              <div className="p-4 rounded-[8px] bg-blue-50/40 border border-blue-200/80 space-y-3">
                <span className="text-[11px] font-bold text-[#00388f] uppercase tracking-wider block">
                  Food & Catering Policy Options
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Food Inclusion Mode *
                    </label>
                    <select
                      value={pkgFoodOption}
                      onChange={(e) => setPkgFoodOption(e.target.value as EventFoodOption)}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="both_options">Both Available (With or Without Food)</option>
                      <option value="with_food">With Food Included Only</option>
                      <option value="without_food">Without Food (Dry Charter Only)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Price With Food (AED)
                    </label>
                    <input
                      type="number"
                      value={pkgPriceWithFood}
                      onChange={(e) => setPkgPriceWithFood(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold text-[11px] mb-1">
                      Price Without Food (AED)
                    </label>
                    <input
                      type="number"
                      value={pkgPriceWithoutFood}
                      onChange={(e) => setPkgPriceWithoutFood(Number(e.target.value))}
                      className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs font-mono font-bold text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-[11px] mb-1">
                    Food & Dining Details / Menu Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Copthorne 5-Star International Buffet included (Halal certified)"
                    value={pkgFoodDetails}
                    onChange={(e) => setPkgFoodDetails(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              {/* Row 6: Description */}
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                  Package Description *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Describe the atmosphere, itinerary, and event highlights..."
                  value={pkgDescription}
                  onChange={(e) => setPkgDescription(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f] resize-none"
                />
              </div>

              {/* Row 7: Inclusions & Occasions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Inclusions (One item per line)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Multi-tier celebration cake&#10;5-Star international buffet&#10;DJ sound system setup"
                    value={pkgInclusionsText}
                    onChange={(e) => setPkgInclusionsText(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f] font-mono resize-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1">
                    Recommended Occasions (Comma separated)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Milestone Birthdays, Sweet 16, Family Dinners"
                    value={pkgOccasionsText}
                    onChange={(e) => setPkgOccasionsText(e.target.value)}
                    className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f] resize-none"
                  />
                </div>
              </div>

              {/* Row 8: Image & Presets */}
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1">
                  Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={pkgImage}
                  onChange={(e) => setPkgImage(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRESET_EVENT_IMAGES.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setPkgImage(p.url)}
                      className={`text-[11px] px-2 py-1 rounded-md border cursor-pointer transition-all ${
                        pkgImage === p.url
                          ? 'bg-[#00388f] text-white border-[#00388f] font-bold'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 9: Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <label className="flex items-center gap-2 cursor-pointer p-3 rounded-[8px] border border-slate-200 hover:bg-slate-50 transition-all">
                  <input
                    type="checkbox"
                    checked={pkgFeaturedOnHome}
                    onChange={(e) => setPkgFeaturedOnHome(e.target.checked)}
                    className="w-4 h-4 text-[#00388f] rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Featured on Homepage</span>
                    <span className="text-[11px] text-slate-500">Show this package on the home page events section</span>
                  </div>
                </label>

                <label className="flex items-center gap-2 cursor-pointer p-3 rounded-[8px] border border-slate-200 hover:bg-slate-50 transition-all">
                  <input
                    type="checkbox"
                    checked={pkgStatus === 'available'}
                    onChange={(e) => setPkgStatus(e.target.checked ? 'available' : 'sold_out')}
                    className="w-4 h-4 text-[#00388f] rounded"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Available for Booking</span>
                    <span className="text-[11px] text-slate-500">Uncheck to mark as SOLD OUT</span>
                  </div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPackageModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#00388f] hover:bg-[#002a6e] !text-white font-bold text-xs rounded-[8px] transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-white" />
                  <span className="text-white">{editingPackage ? 'Save Package Changes' : 'Create Event Package'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Create / Edit Event Category */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6">
          <div className="relative bg-white border border-slate-200 text-slate-800 w-full max-w-lg rounded-[12px] p-6 sm:p-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
                  Category Configuration
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCategory ? 'Edit Event Category' : 'Create New Event Category'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Private Yacht Charters"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 font-semibold outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe the types of celebrations or functions in this category..."
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-[#00388f] resize-none"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold uppercase tracking-wider text-[11px] mb-1.5">
                  Badge Text (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Exclusive, Popular, Brand Prestige"
                  value={catBadgeText}
                  onChange={(e) => setCatBadgeText(e.target.value)}
                  className="w-full bg-[#f8fafc] border border-slate-300 rounded-[8px] px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-[#00388f]"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer p-3 rounded-[8px] border border-slate-200 hover:bg-slate-50 transition-all">
                <input
                  type="checkbox"
                  checked={catFeaturedOnHome}
                  onChange={(e) => setCatFeaturedOnHome(e.target.checked)}
                  className="w-4 h-4 text-[#00388f] rounded"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 block">Featured on Homepage</span>
                  <span className="text-[11px] text-slate-500">Allow this category to appear in the homepage events section</span>
                </div>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#00388f] hover:bg-[#002a6e] !text-white font-bold text-xs rounded-[8px] transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 text-white" />
                  <span className="text-white">{editingCategory ? 'Save Category' : 'Create Category'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
