import React, { useState, useMemo } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';
import { ExperienceCategory, GuestAgePolicy } from '../../types';
import { DEFAULT_GUEST_AGE_POLICY, normalizeGuestAgePolicy } from '../../utils/agePolicy';
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Home,
  CheckCircle2,
  EyeOff,
  Package,
  Upload,
  Tag,
  MapPin,
  Clock,
  ShieldCheck,
  Search,
  Users,
  X
} from 'lucide-react';

interface ExperienceCategoriesViewProps {
  onOpenCreateProduct?: (categoryName?: string) => void;
}

const PRESET_THUMBNAILS = [
  {
    label: 'Marina Yachts',
    url: '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
  },
  {
    label: 'Downtown Skyline',
    url: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
  },
  {
    label: 'Dinner Cruise',
    url: '/src/assets/images/dubai_dinner_cruise_hero_1795530688384.jpg'
  },
  {
    label: 'Desert Safari',
    url: '/src/assets/images/tour_ebike_alpine_trail_1793364673474.jpg'
  },
  {
    label: 'Luxury Resort',
    url: '/src/assets/images/dubai_megayacht_charter_hero_1795530688536.jpg'
  },
  {
    label: 'City Landmarks',
    url: '/src/assets/images/tour_sunset_catamaran_1793364670852.jpg'
  }
];

const FALLBACK_IMAGE = '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';

export const ExperienceCategoriesView: React.FC<ExperienceCategoriesViewProps> = ({
  onOpenCreateProduct
}) => {
  const {
    currentUser,
    categoryTypes,
    addCategoryType,
    experienceCategories,
    addExperienceCategory,
    updateExperienceCategory,
    deleteExperienceCategory,
    toggleCategoryFeaturedOnHome,
    products,
    holidayPackages,
    setActiveModule,
    loginAs
  } = useCeleste();

  const isSuperAdmin = currentUser?.role === 'super_admin';
  const { notifySuccess, confirm } = useNotification();

  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Create New Category Type Inline Modal/Bar
  const [isAddingTypeOnly, setIsAddingTypeOnly] = useState(false);
  const [newStandaloneType, setNewStandaloneType] = useState('');

  // Create / Edit Category Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ExperienceCategory | null>(null);

  // Category Form State
  const [name, setName] = useState('');
  const [categoryType, setCategoryType] = useState<string>(categoryTypes[0] || 'Attractions & Theme Parks');
  const [isCreatingNewType, setIsCreatingNewType] = useState(false);
  const [customTypeInput, setCustomTypeInput] = useState('');
  const [itemLabel, setItemLabel] = useState<'Attraction' | 'Product' | 'Tour' | 'Experience'>('Attraction');
  const [defaultLocation, setDefaultLocation] = useState('Dubai');
  const [defaultDuration, setDefaultDuration] = useState('2 Hours');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnail, setThumbnail] = useState(PRESET_THUMBNAILS[0].url);
  const [badgeText, setBadgeText] = useState('');
  const [featuredOnHome, setFeaturedOnHome] = useState(true);
  const [active, setActive] = useState(true);
  const [adultAgeRange, setAdultAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.adultAgeRange);
  const [childAgeRange, setChildAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.childAgeRange);
  const [infantAgeRange, setInfantAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.infantAgeRange);
  const [adultCompulsory, setAdultCompulsory] = useState(true);
  const [minAdults, setMinAdults] = useState(1);
  const [allowChild, setAllowChild] = useState(true);
  const [allowInfant, setAllowInfant] = useState(true);
  const [policyNote, setPolicyNote] = useState(DEFAULT_GUEST_AGE_POLICY.policyNote || '');
  const [applyAgePolicyToProducts, setApplyAgePolicyToProducts] = useState(true);

  const notify = (msg: string) => {
    notifySuccess(msg);
  };

  // Unique category types derived from configured types + existing categories
  const allTypes = useMemo(() => {
    const set = new Set<string>(categoryTypes);
    experienceCategories.forEach((c) => {
      if (c.categoryType) set.add(c.categoryType);
    });
    return Array.from(set);
  }, [categoryTypes, experienceCategories]);

  const filteredCategories = useMemo(() => {
    return experienceCategories.filter((cat) => {
      const matchesType =
        selectedTypeFilter === 'All' || (cat.categoryType || 'Uncategorized') === selectedTypeFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesSearch =
        !q ||
        cat.name.toLowerCase().includes(q) ||
        (cat.categoryType || '').toLowerCase().includes(q) ||
        cat.tagline.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [experienceCategories, selectedTypeFilter, searchTerm]);

  const handleAddStandaloneType = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStandaloneType.trim();
    if (!trimmed) return;
    addCategoryType(trimmed);
    setSelectedTypeFilter(trimmed);
    setNewStandaloneType('');
    setIsAddingTypeOnly(false);
    notify(`Category type "${trimmed}" added. You can now create categories under it.`);
  };

  const handleOpenAdd = (preselectedType?: string) => {
    if (!isSuperAdmin) return;
    setEditingCategory(null);
    setName('');
    setCategoryType(
      preselectedType && preselectedType !== 'All'
        ? preselectedType
        : allTypes[1] || allTypes[0] || 'Attractions & Theme Parks'
    );
    setIsCreatingNewType(false);
    setCustomTypeInput('');
    setItemLabel('Attraction');
    setDefaultLocation('Dubai');
    setDefaultDuration('2 Hours');
    setTagline('');
    setDescription('');
    setThumbnail(PRESET_THUMBNAILS[1].url);
    setBadgeText('');
    setFeaturedOnHome(true);
    setActive(true);
    setAdultAgeRange(DEFAULT_GUEST_AGE_POLICY.adultAgeRange);
    setChildAgeRange(DEFAULT_GUEST_AGE_POLICY.childAgeRange);
    setInfantAgeRange(DEFAULT_GUEST_AGE_POLICY.infantAgeRange);
    setAdultCompulsory(true);
    setMinAdults(1);
    setAllowChild(true);
    setAllowInfant(true);
    setPolicyNote(DEFAULT_GUEST_AGE_POLICY.policyNote || '');
    setApplyAgePolicyToProducts(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: ExperienceCategory) => {
    if (!isSuperAdmin) return;
    const pol = normalizeGuestAgePolicy(category.agePolicy);
    setEditingCategory(category);
    setName(category.name);
    setCategoryType(category.categoryType || 'Attractions & Theme Parks');
    setIsCreatingNewType(false);
    setCustomTypeInput('');
    setItemLabel((category.itemLabel as 'Attraction' | 'Product' | 'Tour' | 'Experience') || 'Attraction');
    setDefaultLocation(category.defaultLocation || 'Dubai');
    setDefaultDuration(category.defaultDuration || '2 Hours');
    setTagline(category.tagline);
    setDescription(category.description);
    setThumbnail(category.thumbnail);
    setBadgeText(category.badgeText || '');
    setFeaturedOnHome(category.featuredOnHome);
    setActive(category.active);
    setAdultAgeRange(pol.adultAgeRange);
    setChildAgeRange(pol.childAgeRange);
    setInfantAgeRange(pol.infantAgeRange);
    setAdultCompulsory(pol.adultCompulsory);
    setMinAdults(pol.minAdults ?? (pol.adultCompulsory ? 1 : 0));
    setAllowChild(pol.allowChild ?? true);
    setAllowInfant(pol.allowInfant ?? true);
    setPolicyNote(pol.policyNote || '');
    setApplyAgePolicyToProducts(true);
    setIsModalOpen(true);
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) setThumbnail(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const saveCategoryInternal = (): ExperienceCategory | null => {
    const trimmedName = name.trim();
    if (!trimmedName) return null;

    const finalType = isCreatingNewType && customTypeInput.trim()
      ? customTypeInput.trim()
      : categoryType.trim() || 'Attractions & Theme Parks';

    if (finalType) {
      addCategoryType(finalType);
    }

    const builtAgePolicy: GuestAgePolicy = normalizeGuestAgePolicy({
      adultAgeRange,
      childAgeRange,
      infantAgeRange,
      adultCompulsory,
      minAdults: adultCompulsory ? Math.max(1, minAdults) : 0,
      allowChild,
      allowInfant,
      policyNote
    });

    const slug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    if (editingCategory) {
      updateExperienceCategory(
        editingCategory.id,
        {
          name: trimmedName,
          slug,
          categoryType: finalType,
          itemLabel,
          defaultLocation: defaultLocation.trim() || 'Dubai',
          defaultDuration: defaultDuration.trim() || '2 Hours',
          agePolicy: builtAgePolicy,
          tagline: tagline.trim(),
          description: description.trim(),
          thumbnail: thumbnail.trim() || FALLBACK_IMAGE,
          badgeText: badgeText.trim() || undefined,
          featuredOnHome,
          active
        },
        applyAgePolicyToProducts
      );
      notify(`Updated category "${trimmedName}" (${finalType}).`);
      return { ...editingCategory, name: trimmedName, categoryType: finalType, agePolicy: builtAgePolicy };
    }

    const created = addExperienceCategory({
      name: trimmedName,
      slug,
      categoryType: finalType,
      itemLabel,
      defaultLocation: defaultLocation.trim() || 'Dubai',
      defaultDuration: defaultDuration.trim() || '2 Hours',
      agePolicy: builtAgePolicy,
      tagline: tagline.trim(),
      description: description.trim(),
      thumbnail: thumbnail.trim() || FALLBACK_IMAGE,
      badgeText: badgeText.trim() || undefined,
      featuredOnHome,
      active,
      sortOrder: experienceCategories.length + 1
    });
    notify(`Created "${created.name}" under "${finalType}".`);
    return created;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = saveCategoryInternal();
    if (saved) setIsModalOpen(false);
  };

  const handleSaveAndCreateListing = () => {
    if (!name.trim() || !tagline.trim() || !description.trim()) return;
    const saved = saveCategoryInternal();
    if (saved) {
      setIsModalOpen(false);
      if (onOpenCreateProduct) {
        onOpenCreateProduct(saved.name);
      }
    }
  };

  const featuredCount = experienceCategories.filter((c) => c.featuredOnHome && c.active).length;

  return (
    <div className="space-y-5 pb-16">
      {/* Non-Super-Admin Restriction Notice */}
      {!isSuperAdmin && (
        <MuiAlert
          severity="info"
          title="Super Admin Authorization Required for Category Taxonomy Changes"
          action={
            <button
              type="button"
              onClick={() => loginAs('super_admin', 'admin@celesteholidays.com', true)}
              className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-medium cursor-pointer whitespace-nowrap transition-colors"
            >
              Switch to Super Admin
            </button>
          }
        >
          Only the Super Admin can create new category types, modify categories, or launch new products and attractions under them.
        </MuiAlert>
      )}

      {/* Header Surface */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
              Categories & Experience Taxonomy
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Create new category types and categories, then publish products and attractions directly inside any category.
            </p>
          </div>

          {isSuperAdmin && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsAddingTypeOnly((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors duration-150"
              >
                <Tag className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>New Category Type</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModule('categories_products')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap transition-colors duration-150"
              >
                <Package className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>View Products Catalog</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAdd(selectedTypeFilter)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors duration-150"
              >
                <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Create Category</span>
              </button>
            </div>
          )}
        </div>

        {/* Inline New Category Type Creator */}
        {isAddingTypeOnly && isSuperAdmin && (
          <form
            onSubmit={handleAddStandaloneType}
            className="p-4 rounded-[12px] bg-[#f4f5f8] border border-slate-200 flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex-1">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                New Category Type Name
              </label>
              <input
                type="text"
                required
                value={newStandaloneType}
                onChange={(e) => setNewStandaloneType(e.target.value)}
                placeholder="e.g. Theme Parks & Indoor Attractions, Sky & Helicopter Tours, Cultural Museums"
                className="w-full px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-xs text-slate-900 outline-none focus:border-[#00388f]"
              />
            </div>
            <div className="flex items-center gap-2 sm:pt-5">
              <button
                type="submit"
                className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Save Type
              </button>
              <button
                type="button"
                onClick={() => setIsAddingTypeOnly(false)}
                className="px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* KPI Strip (Single surface with 1px dividers) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 border border-slate-200 rounded-[12px] bg-[#f4f5f8]/60">
          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-500 block">Category Types</span>
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">
              {allTypes.length}
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-500 block">Active Categories</span>
            <span className="text-xl font-bold font-mono tabular-nums text-[#00388f] mt-0.5 block">
              {experienceCategories.filter((c) => c.active).length} / {experienceCategories.length}
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-500 block">Featured on Home</span>
            <span className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">
              {featuredCount}
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-medium text-slate-500 block">Products & Attractions</span>
            <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5 block">
              {products.length}
            </span>
          </div>
        </div>

        {/* Category Type Filter & Search Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedTypeFilter('All')}
              className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                selectedTypeFilter === 'All'
                  ? 'bg-[#00388f] text-white border-[#00388f]'
                  : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              All Types ({experienceCategories.length})
            </button>
            {allTypes.map((t) => {
              const count = experienceCategories.filter((c) => c.categoryType === t).length;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSelectedTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors duration-150 ${
                    selectedTypeFilter === t
                      ? 'bg-[#00388f] text-white border-[#00388f]'
                      : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {t} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search categories or types..."
              className="w-full pl-8 pr-3 py-1.5 rounded-[8px] border border-slate-200 bg-[#f4f5f8] text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white"
            />
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      {filteredCategories.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-[12px] p-10 text-center space-y-3">
          <Layers className="w-8 h-8 text-slate-400 mx-auto" strokeWidth={1.75} />
          <p className="text-sm font-semibold text-slate-900">
            No categories found under "{selectedTypeFilter}"
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Create a category under this type so you can begin adding products and attractions to your storefront and booking channels.
          </p>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => handleOpenAdd(selectedTypeFilter)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              <span>Create Category in {selectedTypeFilter}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredCategories.map((category) => {
            const isHolidayCat =
              category.slug === 'holiday-packages' ||
              category.name.toLowerCase().includes('holiday package');
            const matchingProducts = products.filter(
              (p) =>
                p.category.toLowerCase() === category.name.toLowerCase()
            );
            const linkedCombos = isHolidayCat ? holidayPackages : [];

            return (
              <article
                key={category.id}
                className={`bg-white rounded-[12px] overflow-hidden border border-slate-200 flex flex-col justify-between transition-colors duration-150 ${
                  category.active ? '' : 'opacity-70'
                }`}
              >
                {/* Clean Image Header */}
                <div className="relative h-44 w-full overflow-hidden bg-slate-100 border-b border-slate-200">
                  <img
                    src={category.thumbnail || FALLBACK_IMAGE}
                    alt={category.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />

                  {isSuperAdmin && (
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(category)}
                        className="p-2 bg-white/95 hover:bg-white text-slate-700 hover:text-[#00388f] rounded-[8px] border border-slate-200 cursor-pointer transition-colors duration-150"
                        title="Edit category"
                      >
                        <Edit2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: `Delete "${category.name}"?`,
                            message:
                              'This removes the category from taxonomy management. Existing products keep their stored fields.',
                            confirmLabel: 'Delete Category',
                            severity: 'error'
                          });
                          if (ok) {
                            deleteExperienceCategory(category.id);
                            notify(`Category "${category.name}" deleted.`);
                          }
                        }}
                        className="p-2 bg-white hover:bg-rose-600 hover:text-white text-slate-600 rounded-[8px] border border-slate-200 cursor-pointer transition-colors duration-150"
                        title="Delete category"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    {/* Quiet unboxed metadata line */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-semibold text-[#00388f]">
                        {category.categoryType || 'General Category'} · {category.itemLabel || 'Attraction'}
                      </span>
                      <span className="font-mono">/{category.slug}</span>
                    </div>

                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {category.name}
                    </h2>

                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {category.tagline || category.description}
                    </p>

                    {(category.defaultLocation || category.defaultDuration) && (
                      <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                        {category.defaultLocation && (
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                            <span className="truncate">{category.defaultLocation}</span>
                          </span>
                        )}
                        {category.defaultDuration && (
                          <span className="flex items-center gap-1 shrink-0">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={1.75} />
                            <span>{category.defaultDuration}</span>
                          </span>
                        )}
                      </div>
                    )}

                    {/* Guest Age Policy & Compulsory Adult Toggle */}
                    {(() => {
                      const pol = normalizeGuestAgePolicy(category.agePolicy);
                      return (
                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                          <div className="text-slate-600 min-w-0 truncate">
                            <span className="font-semibold text-slate-800">Ages:</span>{' '}
                            <span>A {pol.adultAgeRange}</span>
                            <span> · </span>
                            <span>C {pol.allowChild !== false ? pol.childAgeRange : 'None'}</span>
                            <span> · </span>
                            <span>I {pol.allowInfant !== false ? pol.infantAgeRange : 'None'}</span>
                          </div>
                          {isSuperAdmin ? (
                            <button
                              type="button"
                              onClick={() => {
                                const nextCompulsory = !pol.adultCompulsory;
                                const nextPolicy: GuestAgePolicy = {
                                  ...pol,
                                  adultCompulsory: nextCompulsory,
                                  minAdults: nextCompulsory ? Math.max(1, pol.minAdults || 1) : 0,
                                  policyNote: nextCompulsory
                                    ? `Minimum ${Math.max(1, pol.minAdults || 1)} adult (${pol.adultAgeRange}) required per booking.`
                                    : `Adults optional (${pol.adultAgeRange}); independent guest booking allowed.`
                                };
                                updateExperienceCategory(category.id, { agePolicy: nextPolicy }, true);
                                notify(
                                  `${category.name}: Adults ${nextCompulsory ? 'compulsory' : 'optional'} updated.`
                                );
                              }}
                              className={`px-2 py-0.5 rounded-[6px] border text-[11px] font-semibold shrink-0 cursor-pointer transition-colors ${
                                pol.adultCompulsory
                                  ? 'bg-[#00388f]/10 text-[#00388f] border-[#00388f]/30 hover:bg-[#00388f]/15'
                                  : 'bg-[#f4f5f8] text-slate-600 border-slate-200 hover:border-slate-300'
                              }`}
                              title="Click to toggle whether at least 1 adult is compulsory in this category"
                            >
                              {pol.adultCompulsory ? `Adults Compulsory (${pol.minAdults || 1}+)` : 'Adults Optional'}
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#00388f] shrink-0">
                              {pol.adultCompulsory ? 'Adults Compulsory' : 'Adults Optional'}
                            </span>
                          )}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Linked Products & Attractions List (1px divider, no card-in-card) */}
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                      <span>
                        {isHolidayCat
                          ? `Holiday Combos (${linkedCombos.length})`
                          : `Products & Attractions (${matchingProducts.length})`}
                      </span>
                      {isSuperAdmin && !isHolidayCat && onOpenCreateProduct && (
                        <button
                          type="button"
                          onClick={() => onOpenCreateProduct(category.name)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#00388f] hover:underline cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Add {category.itemLabel || 'Attraction'}</span>
                        </button>
                      )}
                    </div>

                    {isHolidayCat && linkedCombos.length > 0 ? (
                      <div className="divide-y divide-slate-100 max-h-28 overflow-y-auto">
                        {linkedCombos.map((combo) => (
                          <div key={combo.id} className="py-1.5 flex items-center justify-between text-xs">
                            <span className="truncate text-slate-700">{combo.title}</span>
                            <span className="font-mono tabular-nums font-semibold text-[#00388f] ml-2 shrink-0">
                              AED {combo.comboPriceAED}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : matchingProducts.length > 0 ? (
                      <div className="divide-y divide-slate-100 max-h-28 overflow-y-auto">
                        {matchingProducts.map((prod) => (
                          <div key={prod.id} className="py-1.5 flex items-center justify-between text-xs">
                            <div className="min-w-0 pr-2">
                              <span className="truncate font-medium text-slate-800 block">
                                {prod.title}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums font-semibold text-[#00388f] shrink-0">
                              AED {prod.packages[0]?.pricing.adult || 0}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400 py-1">
                        No products or attractions created under this category yet.
                      </p>
                    )}
                  </div>

                  {/* Footer Controls */}
                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={!isSuperAdmin}
                      onClick={() => toggleCategoryFeaturedOnHome(category.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold border transition-colors duration-150 ${
                        category.featuredOnHome
                          ? 'bg-[#f4f5f8] text-slate-900 border-slate-300'
                          : 'bg-white text-slate-500 border-slate-200'
                      } ${isSuperAdmin ? 'cursor-pointer hover:border-[#00388f]' : 'opacity-60 cursor-not-allowed'}`}
                    >
                      {category.featuredOnHome ? (
                        <>
                          <Home className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                          <span>Featured on Home</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-slate-400" strokeWidth={1.75} />
                          <span>Catalog Only</span>
                        </>
                      )}
                    </button>

                    {isSuperAdmin && onOpenCreateProduct && (
                      <button
                        type="button"
                        onClick={() => onOpenCreateProduct(category.name)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors duration-150"
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>New {category.itemLabel || 'Attraction'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal: Create / Edit Category & Category Type */}
      {isModalOpen && isSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 overflow-y-auto">
          <div className="bg-white rounded-[12px] max-w-2xl w-full p-6 border border-slate-200 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingCategory ? `Edit Category: ${editingCategory.name}` : 'Create New Category & Type'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assign an existing or custom Category Type so new products and attractions inherit its structure.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-[8px] hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
              {/* Category Type & Listing Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-semibold text-slate-700">Category Type *</label>
                    <button
                      type="button"
                      onClick={() => setIsCreatingNewType((v) => !v)}
                      className="text-[11px] font-semibold text-[#00388f] hover:underline cursor-pointer"
                    >
                      {isCreatingNewType ? 'Choose Existing Type' : '+ Create New Type'}
                    </button>
                  </div>

                  {isCreatingNewType ? (
                    <input
                      type="text"
                      required
                      value={customTypeInput}
                      onChange={(e) => setCustomTypeInput(e.target.value)}
                      placeholder="e.g. Theme Parks & Indoor Attractions"
                      className="w-full px-3 py-2 rounded-[8px] border border-[#00388f] bg-white text-slate-900 outline-none"
                    />
                  ) : (
                    <select
                      value={categoryType}
                      onChange={(e) => setCategoryType(e.target.value)}
                      className="w-full px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f]"
                    >
                      {allTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Default Item Classification *
                  </label>
                  <select
                    value={itemLabel}
                    onChange={(e) =>
                      setItemLabel(e.target.value as 'Attraction' | 'Product' | 'Tour' | 'Experience')
                    }
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f]"
                  >
                    <option value="Attraction">Attraction (Tickets, Parks, Landmarks)</option>
                    <option value="Product">Product (Cruises, Charters, Packages)</option>
                    <option value="Tour">Tour (City, Cultural, Guided)</option>
                    <option value="Experience">Experience (VIP & Lifestyle)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Theme Parks & Waterparks, Sky & Helicopter Tours, Cultural Museums"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-sm font-medium text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Venue / Location</label>
                  <input
                    type="text"
                    value={defaultLocation}
                    onChange={(e) => setDefaultLocation(e.target.value)}
                    placeholder="e.g. Yas Island / Downtown Dubai"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Default Duration</label>
                  <input
                    type="text"
                    value={defaultDuration}
                    onChange={(e) => setDefaultDuration(e.target.value)}
                    placeholder="e.g. Full Day Pass / 45 Minutes"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>

              {/* Guest Age Policy & Compulsory Adult Rule */}
              <div className="p-4 rounded-[12px] bg-[#f4f5f8] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                    <div>
                      <span className="font-semibold text-slate-900 block">
                        Adult, Child & Infant Age Policy
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Define age brackets and whether an adult is compulsory when booking this category.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Adult Age Bracket *
                    </label>
                    <input
                      type="text"
                      value={adultAgeRange}
                      onChange={(e) => setAdultAgeRange(e.target.value)}
                      placeholder="e.g. 12+ yrs"
                      className="w-full px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-700">Child Age Bracket</label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={allowChild}
                          onChange={(e) => setAllowChild(e.target.checked)}
                          className="accent-[#00388f]"
                        />
                        <span>Allowed</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      disabled={!allowChild}
                      value={childAgeRange}
                      onChange={(e) => setChildAgeRange(e.target.value)}
                      placeholder="e.g. 3–11 yrs"
                      className="w-full px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-700">Infant Age Bracket</label>
                      <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={allowInfant}
                          onChange={(e) => setAllowInfant(e.target.checked)}
                          className="accent-[#00388f]"
                        />
                        <span>Allowed</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      disabled={!allowInfant}
                      value={infantAgeRange}
                      onChange={(e) => setInfantAgeRange(e.target.value)}
                      placeholder="e.g. 0–2 yrs"
                      className="w-full px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <label className="sm:col-span-2 flex items-start gap-2.5 cursor-pointer bg-white p-2.5 rounded-[8px] border border-slate-200">
                    <input
                      type="checkbox"
                      checked={adultCompulsory}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setAdultCompulsory(checked);
                        if (checked && minAdults < 1) setMinAdults(1);
                      }}
                      className="w-4 h-4 accent-[#00388f] mt-0.5"
                    />
                    <div>
                      <span className="font-semibold text-slate-900 block">
                        Make Adults Compulsory for Bookings
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Require at least {Math.max(1, minAdults)} adult ticket when booking under this category.
                      </span>
                    </div>
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Minimum Adults Required
                    </label>
                    <input
                      type="number"
                      min={adultCompulsory ? 1 : 0}
                      max={20}
                      disabled={!adultCompulsory}
                      value={adultCompulsory ? Math.max(1, minAdults) : 0}
                      onChange={(e) => setMinAdults(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white font-mono tabular-nums text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Age Policy Note (Displayed to Guests)
                  </label>
                  <input
                    type="text"
                    value={policyNote}
                    onChange={(e) => setPolicyNote(e.target.value)}
                    placeholder="e.g. At least 1 paying adult (12+ yrs) must accompany children and infants."
                    className="w-full px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>

                {editingCategory && (
                  <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={applyAgePolicyToProducts}
                      onChange={(e) => setApplyAgePolicyToProducts(e.target.checked)}
                      className="accent-[#00388f]"
                    />
                    <span>Apply updated age policy to existing products in this category</span>
                  </label>
                )}
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tagline *</label>
                <input
                  type="text"
                  required
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Skip-the-Line Tickets to Dubai & Abu Dhabi Iconic Attractions"
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Category Description *</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the products and attractions grouped in this category..."
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-slate-900 outline-none focus:border-[#00388f] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Badge Text (Optional)
                  </label>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="e.g. Top Attractions"
                    className="w-full px-3 py-2 rounded-[8px] border border-slate-200 text-slate-900 outline-none focus:border-[#00388f]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Upload Thumbnail Image
                  </label>
                  <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-[8px] border border-slate-200 bg-[#f4f5f8] hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#00388f]" strokeWidth={1.75} />
                    <span>Upload from Computer</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Thumbnail Image URL *</label>
                <input
                  type="text"
                  required
                  value={thumbnail}
                  onChange={(e) => setThumbnail(e.target.value)}
                  placeholder="/src/assets/images/... or https://..."
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-200 font-mono text-slate-900 outline-none focus:border-[#00388f]"
                />

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PRESET_THUMBNAILS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setThumbnail(preset.url)}
                      className={`px-2.5 py-1 rounded-[8px] border text-[11px] font-medium cursor-pointer transition-colors ${
                        thumbnail === preset.url
                          ? 'bg-[#00388f] text-white border-[#00388f]'
                          : 'bg-[#f4f5f8] text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {thumbnail && (
                  <div className="mt-3 relative h-24 rounded-[12px] overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={thumbnail}
                      alt="Category preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-[12px] border border-slate-200 hover:bg-[#f4f5f8]">
                  <input
                    type="checkbox"
                    checked={featuredOnHome}
                    onChange={(e) => setFeaturedOnHome(e.target.checked)}
                    className="w-4 h-4 accent-[#00388f]"
                  />
                  <div>
                    <span className="font-semibold text-slate-900 block">Featured on Homepage</span>
                    <span className="text-[11px] text-slate-500">Show category card on storefront home</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-[12px] border border-slate-200 hover:bg-[#f4f5f8]">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 accent-[#00388f]"
                  />
                  <div>
                    <span className="font-semibold text-slate-900 block">Active Category</span>
                    <span className="text-[11px] text-slate-500">Available for product & attraction creation</span>
                  </div>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-[8px] border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                {onOpenCreateProduct && (
                  <button
                    type="button"
                    onClick={handleSaveAndCreateListing}
                    className="px-4 py-2 rounded-[8px] border border-[#00388f] text-[#00388f] hover:bg-blue-50 font-semibold cursor-pointer"
                  >
                    Save & Add {itemLabel}
                  </button>
                )}
                <button
                  type="submit"
                  className="px-5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold cursor-pointer"
                >
                  {editingCategory ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
