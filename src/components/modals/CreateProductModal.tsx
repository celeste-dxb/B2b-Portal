import React, { useState, useEffect } from 'react';
import {
  X,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Compass,
  ArrowRight,
  Loader2,
  DollarSign,
  Tag,
  MapPin,
  Clock,
  ExternalLink,
  ChevronDown,
  Navigation,
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  Users
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { TravelProduct, PackageTier, CityTourTransferOption, MeetingPoint, ItineraryStop, GuestAgePolicy } from '../../types';
import { DEFAULT_GUEST_AGE_POLICY, normalizeGuestAgePolicy } from '../../utils/agePolicy';
import { GoogleMapsPlaceSearch } from '../common/GoogleMapsPlaceSearch';
import { useNotification } from '../../context/NotificationContext';
import { MuiAlert } from '../common/MuiAlert';

interface CreateProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  productToEdit?: TravelProduct | null;
  initialCategory?: string;
}

const DEFAULT_PACKAGES: PackageTier[] = [
  {
    id: 'pkg-1',
    name: 'Standard Package',
    pricing: { adult: 195, kid: 125, infant: 0 },
    b2bDiscountPercent: 15,
    minOccupancy: 1,
    maxOccupancy: 60,
    inclusions: ['Lower deck reserved dining table', 'Full 5-star international buffet', 'Unlimited soft drinks & water'],
    exclusions: ['Upper VIP open-air deck access', 'Alcoholic cocktails']
  },
  {
    id: 'pkg-2',
    name: 'Silver Package',
    pricing: { adult: 285, kid: 180, infant: 0 },
    b2bDiscountPercent: 20,
    minOccupancy: 1,
    maxOccupancy: 45,
    inclusions: ['Middle deck panoramic window seating', 'Gourmet buffet + live seafood grill', 'Welcome sparkling cocktail', 'Unlimited fresh juices'],
    exclusions: ['Private butler service']
  },
  {
    id: 'pkg-3',
    name: 'Gold VIP Package',
    pricing: { adult: 395, kid: 240, infant: 0 },
    b2bDiscountPercent: 25,
    minOccupancy: 1,
    maxOccupancy: 25,
    inclusions: ['Top-deck VIP sky lounge with 360° views', 'Priority red carpet boarding', 'Live cooking + lobster & wagyu cuts', 'Complimentary souvenir photo in leather frame'],
    exclusions: []
  }
];

const DEFAULT_ITINERARY: ItineraryStop[] = [
  {
    time: '17:00 (30 mins)',
    duration: '30 mins',
    title: 'Marina Check-in & Red Carpet Welcome',
    description: 'Meet captain and hospitality crew at Pier 7 slip 14. Boarding cocktail served.',
    locationName: 'Dubai Marina Pier 7'
  },
  {
    time: '17:30 (1 hour)',
    duration: '1 hour',
    title: 'Marina Canal to JBR Open Waters',
    description: 'Sail through the futuristic Dubai Marina canal into the Arabian Gulf with skyline views.',
    locationName: 'Dubai Marina & JBR Beach'
  },
  {
    time: '18:30 (45 mins)',
    duration: '45 mins',
    title: 'Ain Dubai Golden Hour & Photos',
    description: 'Anchor in front of Ain Dubai Ferris Wheel for prime golden hour photo opportunities.',
    locationName: 'Ain Dubai Bluewaters Island'
  },
  {
    time: '19:15 (30 mins)',
    duration: '30 mins',
    title: 'Twilight Scenic Return',
    description: 'Glide back to Pier 7 amidst illuminated Dubai Marina towers and disembarkation.',
    locationName: 'Dubai Marina Pier 7'
  }
];

export const CreateProductModal: React.FC<CreateProductModalProps> = ({
  isOpen,
  onClose,
  productToEdit,
  initialCategory
}) => {
  const {
    categories,
    experienceCategories,
    categoryTypes,
    addCategory,
    addProduct,
    updateProduct,
    generateProductWithAI,
    isGeneratingAI
  } = useCeleste();
  const { notifySuccess, notifyError } = useNotification();

  const isEditMode = Boolean(productToEdit);

  // Category & Listing Type
  const [category, setCategory] = useState<string>(initialCategory || categories[0] || 'Dinner Cruise');
  const [listingType, setListingType] = useState<'Product' | 'Attraction' | 'Tour' | 'Experience'>('Product');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [customCategoryType, setCustomCategoryType] = useState<string>(categoryTypes[1] || categoryTypes[0] || 'Attractions & Theme Parks');
  const [isNewTypeInline, setIsNewTypeInline] = useState(false);
  const [customTypeText, setCustomTypeText] = useState('');
  const [isAddingCustomCategory, setIsAddingCustomCategory] = useState(false);

  // AI Prompt Helper
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiNotes, setAiNotes] = useState('');
  const [aiGeneratedNotice, setAiGeneratedNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullOverview, setFullOverview] = useState('');
  const [location, setLocation] = useState('Dubai Marina Yacht Club Pier 7');
  const [duration, setDuration] = useState('2.5 Hours');
  const [heroImage, setHeroImage] = useState('/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg');
  const [gallery, setGallery] = useState<string[]>([
    '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
    '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
  ]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [highlightsInput, setHighlightsInput] = useState('5-Star International Buffet\nLive Tanoura Dance & Saxophone\nPanoramic Ain Dubai Views\nUSCG & DMA Certified Captain');
  const [whatToBringInput, setWhatToBringInput] = useState('Smart casual dress code\nOriginal Passport or Emirates ID\nCamera');
  const [cancellationPolicy, setCancellationPolicy] = useState('Free cancellation up to 24 hours prior to departure.');

  // Google Maps Meeting Point
  const [meetingPoint, setMeetingPoint] = useState<MeetingPoint>({
    name: 'Dubai Marina Yacht Club Pier 7',
    address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
    lat: 25.0782,
    lng: 55.1412,
    landmark: 'Behind Dubai Marina Mall, beside Pier 7 dining tower',
    instructions: 'Arrive 20 minutes prior to departure. Master captain will escort you from slip 14.',
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
  });

  // Itinerary Stops
  const [itinerary, setItinerary] = useState<ItineraryStop[]>(DEFAULT_ITINERARY);

  // Packages (Standard, Silver, Gold with Adult, Kid, Infant pricing)
  const [packages, setPackages] = useState<PackageTier[]>(DEFAULT_PACKAGES);

  // Inclusion & Exclusion temporary inputs for packages
  const [newInclusionInputs, setNewInclusionInputs] = useState<Record<number, string>>({});
  const [newExclusionInputs, setNewExclusionInputs] = useState<Record<number, string>>({});

  // Guest Age Policy State
  const [adultAgeRange, setAdultAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.adultAgeRange);
  const [childAgeRange, setChildAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.childAgeRange);
  const [infantAgeRange, setInfantAgeRange] = useState(DEFAULT_GUEST_AGE_POLICY.infantAgeRange);
  const [adultCompulsory, setAdultCompulsory] = useState(true);
  const [minAdults, setMinAdults] = useState(1);
  const [allowChild, setAllowChild] = useState(true);
  const [allowInfant, setAllowInfant] = useState(true);
  const [policyNote, setPolicyNote] = useState(DEFAULT_GUEST_AGE_POLICY.policyNote || '');
  const [customCategoryAdultCompulsory, setCustomCategoryAdultCompulsory] = useState(true);

  // Transfer options for City Tours
  const [transferOptions, setTransferOptions] = useState<CityTourTransferOption[]>([
    { type: 'sharing', name: 'Shared AC Coach Transfer', surchargeAED: 0 },
    { type: 'private_suv', name: 'Private GMC Yukon SUV (Up to 6 guests)', surchargeAED: 350 },
    { type: 'private_luxury_van', name: 'VIP Mercedes V-Class Van (Up to 7 guests)', surchargeAED: 650 }
  ]);

  // Sync state when opening or when productToEdit changes
  useEffect(() => {
    if (isOpen) {
      if (productToEdit) {
        setTitle(productToEdit.title || '');
        const prodCat = productToEdit.category || categories[0] || 'Dinner Cruise';
        setCategory(prodCat);
        const expCat = experienceCategories.find((c) => c.name.toLowerCase() === prodCat.toLowerCase());
        setListingType(
          productToEdit.listingType ||
            ((expCat?.itemLabel as 'Product' | 'Attraction' | 'Tour' | 'Experience') || 'Product')
        );
        setShortDescription(productToEdit.shortDescription || '');
        setFullOverview(productToEdit.fullOverview || '');
        setLocation(productToEdit.location || 'Dubai Marina Yacht Club Pier 7');
        setDuration(productToEdit.duration || '2.5 Hours');
        const initialHero = productToEdit.heroImage || '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
        setHeroImage(initialHero);
        if (productToEdit.gallery && productToEdit.gallery.length > 0) {
          setGallery(productToEdit.gallery);
        } else {
          setGallery([initialHero, '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg']);
        }
        setHighlightsInput(productToEdit.highlights?.join('\n') || '');
        setWhatToBringInput(productToEdit.whatToBring?.join('\n') || '');
        setCancellationPolicy(productToEdit.cancellationPolicy || 'Free cancellation up to 24 hours prior to departure.');
        setPackages(productToEdit.packages && productToEdit.packages.length > 0 ? productToEdit.packages : DEFAULT_PACKAGES);
        if (productToEdit.itinerary && productToEdit.itinerary.length > 0) {
          setItinerary(productToEdit.itinerary);
        } else {
          setItinerary(DEFAULT_ITINERARY);
        }
        if (productToEdit.meetingPoint) {
          setMeetingPoint(productToEdit.meetingPoint);
        }
        if (productToEdit.transferOptions) {
          setTransferOptions(productToEdit.transferOptions);
        }
        const resolvedPol = normalizeGuestAgePolicy(productToEdit.agePolicy || expCat?.agePolicy);
        setAdultAgeRange(resolvedPol.adultAgeRange);
        setChildAgeRange(resolvedPol.childAgeRange);
        setInfantAgeRange(resolvedPol.infantAgeRange);
        setAdultCompulsory(resolvedPol.adultCompulsory);
        setMinAdults(resolvedPol.minAdults ?? (resolvedPol.adultCompulsory ? 1 : 0));
        setAllowChild(resolvedPol.allowChild ?? true);
        setAllowInfant(resolvedPol.allowInfant ?? true);
        setPolicyNote(resolvedPol.policyNote || '');
      } else {
        // Reset to initial state for create mode
        const startCat = initialCategory || categories[0] || 'Dinner Cruise';
        const expCat = experienceCategories.find((c) => c.name.toLowerCase() === startCat.toLowerCase());
        const resolvedPol = normalizeGuestAgePolicy(expCat?.agePolicy);
        setTitle('');
        setCategory(startCat);
        setListingType(
          (expCat?.itemLabel as 'Product' | 'Attraction' | 'Tour' | 'Experience') || 'Product'
        );
        setShortDescription('');
        setFullOverview('');
        setLocation(expCat?.defaultLocation || 'Dubai Marina Yacht Club Pier 7');
        setDuration(expCat?.defaultDuration || '2.5 Hours');
        setAdultAgeRange(resolvedPol.adultAgeRange);
        setChildAgeRange(resolvedPol.childAgeRange);
        setInfantAgeRange(resolvedPol.infantAgeRange);
        setAdultCompulsory(resolvedPol.adultCompulsory);
        setMinAdults(resolvedPol.minAdults ?? (resolvedPol.adultCompulsory ? 1 : 0));
        setAllowChild(resolvedPol.allowChild ?? true);
        setAllowInfant(resolvedPol.allowInfant ?? true);
        setPolicyNote(resolvedPol.policyNote || '');
        const defaultHero = '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
        setHeroImage(defaultHero);
        setGallery([
          defaultHero,
          '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
        ]);
        setHighlightsInput('5-Star International Buffet\nLive Tanoura Dance & Saxophone\nPanoramic Ain Dubai Views\nUSCG & DMA Certified Captain');
        setWhatToBringInput('Smart casual dress code\nOriginal Passport or Emirates ID\nCamera');
        setCancellationPolicy('Free cancellation up to 24 hours prior to departure.');
        setPackages(DEFAULT_PACKAGES);
        setItinerary(DEFAULT_ITINERARY);
        setMeetingPoint({
          name: expCat?.defaultLocation || 'Dubai Marina Yacht Club Pier 7',
          address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
          lat: 25.0782,
          lng: 55.1412,
          landmark: 'Behind Dubai Marina Mall, beside Pier 7 dining tower',
          instructions: 'Arrive 20 minutes prior to departure. Master captain will escort you from slip 14.',
          googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
        });
      }
      setNewGalleryUrl('');
      setAiGeneratedNotice(false);
      setIsAddingCustomCategory(false);
      setCustomCategoryInput('');
      setIsNewTypeInline(false);
      setCustomTypeText('');
      setCustomCategoryAdultCompulsory(true);
    }
  }, [isOpen, productToEdit, initialCategory]);

  if (!isOpen) return null;

  const selectedExpCategory = experienceCategories.find(
    (c) => c.name.toLowerCase() === category.toLowerCase()
  );

  const applyPolicyFields = (pol: GuestAgePolicy) => {
    const normalized = normalizeGuestAgePolicy(pol);
    setAdultAgeRange(normalized.adultAgeRange);
    setChildAgeRange(normalized.childAgeRange);
    setInfantAgeRange(normalized.infantAgeRange);
    setAdultCompulsory(normalized.adultCompulsory);
    setMinAdults(normalized.minAdults ?? (normalized.adultCompulsory ? 1 : 0));
    setAllowChild(normalized.allowChild ?? true);
    setAllowInfant(normalized.allowInfant ?? true);
    setPolicyNote(normalized.policyNote || '');
  };

  const handleSelectCategory = (catName: string) => {
    setCategory(catName);
    const expCat = experienceCategories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
    if (!isEditMode && expCat) {
      if (expCat.itemLabel && ['Product', 'Attraction', 'Tour', 'Experience'].includes(expCat.itemLabel)) {
        setListingType(expCat.itemLabel as 'Product' | 'Attraction' | 'Tour' | 'Experience');
      }
      if (expCat.defaultLocation) setLocation(expCat.defaultLocation);
      if (expCat.defaultDuration) setDuration(expCat.defaultDuration);
      if (expCat.agePolicy) applyPolicyFields(expCat.agePolicy);
    }
  };

  const handleAddNewCategory = () => {
    const trimmed = customCategoryInput.trim();
    if (!trimmed) return;
    const chosenType = isNewTypeInline && customTypeText.trim()
      ? customTypeText.trim()
      : customCategoryType.trim() || 'Attractions & Theme Parks';
    const catAgePolicy = normalizeGuestAgePolicy({
      adultAgeRange,
      childAgeRange,
      infantAgeRange,
      adultCompulsory: customCategoryAdultCompulsory,
      minAdults: customCategoryAdultCompulsory ? Math.max(1, minAdults || 1) : 0,
      allowChild,
      allowInfant,
      policyNote
    });
    addCategory(trimmed, {
      categoryType: chosenType,
      itemLabel: listingType,
      defaultLocation: location,
      defaultDuration: duration,
      agePolicy: catAgePolicy,
      featuredOnHome: true
    });
    setCategory(trimmed);
    setAdultCompulsory(customCategoryAdultCompulsory);
    if (customCategoryAdultCompulsory && minAdults < 1) setMinAdults(1);
    setCustomCategoryInput('');
    setCustomTypeText('');
    setIsNewTypeInline(false);
    setIsAddingCustomCategory(false);
    notifySuccess('Category created', `Category "${trimmed}" added and selected.`);
  };

  const handleGenerateAI = async () => {
    const promptToSend = aiPrompt.trim() || `${category} experience in Dubai with Standard, Silver, and Gold package options`;
    const result = await generateProductWithAI(category, promptToSend, aiNotes);
    if (result) {
      if (result.title) setTitle(result.title);
      if (result.shortDescription) setShortDescription(result.shortDescription);
      if (result.fullOverview) setFullOverview(result.fullOverview);
      if (result.location) setLocation(result.location);
      if (result.duration) setDuration(result.duration);
      if (result.highlights) setHighlightsInput(result.highlights.join('\n'));
      if (result.whatToBring) setWhatToBringInput(result.whatToBring.join('\n'));
      if (result.cancellationPolicy) setCancellationPolicy(result.cancellationPolicy);

      if (result.packages && Array.isArray(result.packages) && result.packages.length > 0) {
        setPackages(
          result.packages.map((p: any, idx: number) => ({
            id: `pkg-${Date.now()}-${idx}`,
            name: p.name || `Package ${idx + 1}`,
            pricing: {
              adult: Number(p.adultPrice) || 200,
              kid: Number(p.kidPrice) || 120,
              infant: Number(p.infantPrice) || 0
            },
            b2bDiscountPercent: 15 + idx * 5,
            minOccupancy: 1,
            maxOccupancy: 50,
            inclusions: p.inclusions || ['Tour experience', 'Chilled refreshments'],
            exclusions: p.exclusions || []
          }))
        );
      }
      setAiGeneratedNotice(true);
      notifySuccess('AI draft ready', 'Product details and tiered packages generated.');
    }
  };

  const handleAddItineraryStop = () => {
    const newStop: ItineraryStop = {
      id: `stop-${Date.now()}`,
      time: 'New Stop (30 mins)',
      duration: '30 mins',
      title: 'New Activity / Sightseeing Stop',
      description: 'Explore scenic Dubai landmark and capture photos.',
      locationName: location || 'Dubai Waterfront'
    };
    setItinerary([...itinerary, newStop]);
  };

  const handleRemoveItineraryStop = (index: number) => {
    if (itinerary.length <= 1) return;
    setItinerary(itinerary.filter((_, i) => i !== index));
  };

  const handleAddInclusion = (pkgIdx: number) => {
    const text = newInclusionInputs[pkgIdx]?.trim();
    if (!text) return;
    const copy = [...packages];
    copy[pkgIdx].inclusions = [...copy[pkgIdx].inclusions, text];
    setPackages(copy);
    setNewInclusionInputs({ ...newInclusionInputs, [pkgIdx]: '' });
  };

  const handleRemoveInclusion = (pkgIdx: number, incIdx: number) => {
    const copy = [...packages];
    copy[pkgIdx].inclusions = copy[pkgIdx].inclusions.filter((_, i) => i !== incIdx);
    setPackages(copy);
  };

  const handleAddExclusion = (pkgIdx: number) => {
    const text = newExclusionInputs[pkgIdx]?.trim();
    if (!text) return;
    const copy = [...packages];
    copy[pkgIdx].exclusions = [...copy[pkgIdx].exclusions, text];
    setPackages(copy);
    setNewExclusionInputs({ ...newExclusionInputs, [pkgIdx]: '' });
  };

  const handleRemoveExclusion = (pkgIdx: number, excIdx: number) => {
    const copy = [...packages];
    copy[pkgIdx].exclusions = copy[pkgIdx].exclusions.filter((_, i) => i !== excIdx);
    setPackages(copy);
  };

  // Image Upload Handlers (FileReader data URL conversion)
  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setHeroImage(dataUrl);
        setGallery((prev) => {
          if (prev.includes(dataUrl)) return prev;
          return [dataUrl, ...prev];
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          setGallery((prev) => {
            if (prev.includes(dataUrl)) return prev;
            return [...prev, dataUrl];
          });
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleAddGalleryUrl = () => {
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    if (!gallery.includes(trimmed)) {
      setGallery((prev) => [...prev, trimmed]);
    }
    setNewGalleryUrl('');
  };

  const handleRemoveGalleryImage = (indexToRemove: number) => {
    const removedItem = gallery[indexToRemove];
    const newGallery = gallery.filter((_, idx) => idx !== indexToRemove);
    setGallery(newGallery);
    if (heroImage === removedItem && newGallery.length > 0) {
      setHeroImage(newGallery[0]);
    }
  };

  const handleSetCover = (imgUrl: string) => {
    setHeroImage(imgUrl);
    if (!gallery.includes(imgUrl)) {
      setGallery((prev) => [imgUrl, ...prev]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Product title is required.');
      notifyError('Missing required title', 'Please enter a title before saving.');
      return;
    }
    setFormError(null);

    const selectedCategoryFinal = category.trim() || 'General';
    const matchedCat = experienceCategories.find(
      (c) => c.name.toLowerCase() === selectedCategoryFinal.toLowerCase()
    );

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

    if (!categories.some((c) => c.toLowerCase() === selectedCategoryFinal.toLowerCase())) {
      addCategory(selectedCategoryFinal, {
        categoryType: matchedCat?.categoryType || 'Attractions & Theme Parks',
        itemLabel: listingType,
        defaultLocation: location.trim(),
        defaultDuration: duration.trim(),
        agePolicy: builtAgePolicy,
        featuredOnHome: true
      });
    }

    const finalGallery = gallery.length > 0 ? gallery : [heroImage];

    if (isEditMode && productToEdit) {
      const updatedProd: TravelProduct = {
        ...productToEdit,
        category: selectedCategoryFinal,
        categoryType: matchedCat?.categoryType || productToEdit.categoryType || 'Attractions & Theme Parks',
        listingType,
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        fullOverview: fullOverview.trim(),
        location: location.trim(),
        duration: duration.trim(),
        agePolicy: builtAgePolicy,
        meetingPoint,
        heroImage,
        gallery: finalGallery,
        packages,
        transferOptions: selectedCategoryFinal === 'City Tours' ? transferOptions : productToEdit.transferOptions,
        highlights: highlightsInput.split('\n').map((h) => h.trim()).filter(Boolean),
        itinerary,
        whatToBring: whatToBringInput.split('\n').map((w) => w.trim()).filter(Boolean),
        cancellationPolicy
      };
      updateProduct(updatedProd);
    } else {
      const newProd: TravelProduct = {
        id: `prod-${Date.now()}`,
        category: selectedCategoryFinal,
        categoryType: matchedCat?.categoryType || 'Attractions & Theme Parks',
        listingType,
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        fullOverview: fullOverview.trim(),
        location: location.trim(),
        duration: duration.trim(),
        agePolicy: builtAgePolicy,
        meetingPoint,
        heroImage,
        gallery: finalGallery,
        packages,
        transferOptions: selectedCategoryFinal === 'City Tours' ? transferOptions : undefined,
        highlights: highlightsInput.split('\n').map((h) => h.trim()).filter(Boolean),
        itinerary,
        whatToBring: whatToBringInput.split('\n').map((w) => w.trim()).filter(Boolean),
        cancellationPolicy,
        featured: true,
        active: true,
        rating: 4.9,
        reviewCount: 12
      };
      addProduct(newProd);
    }

    notifySuccess(
      isEditMode ? 'Catalog item updated' : 'Catalog item published',
      isEditMode ? `"${title.trim()}" changes saved.` : `"${title.trim()}" added to the catalog.`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
      <div className="relative bg-white border border-slate-200 text-slate-900 w-full max-w-4xl rounded-[12px] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 bg-white flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#00388f] font-bold block">
              Super Admin Catalog Management
            </span>
            <h2 className="text-xl font-bold font-display tracking-tight text-slate-900">
              {isEditMode ? `Edit ${listingType}: ${productToEdit?.title}` : 'Create New Product or Attraction'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-[8px] hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 sm:p-6 space-y-6 flex-1 text-xs">
          {/* AI Generator Ribbon */}
          <div className="bg-blue-50/70 border border-blue-200 p-4 rounded-[12px] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-[8px] bg-blue-100 text-[#00388f] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#00388f]" />
                </div>
                <div>
                  <span className="font-bold text-sm text-[#00388f] block">
                    Celeste AI Product Architect (Gemini 3.8 Flash)
                  </span>
                  <span className="text-[11px] text-slate-600">
                    Instantly draft professional luxury copy, itineraries, and tiered packages (Standard, Silver, Gold).
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isGeneratingAI}
                onClick={handleGenerateAI}
                className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] flex items-center gap-1.5 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {isGeneratingAI ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Generating with AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Generate Details with AI</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] text-slate-700 font-semibold mb-1">
                  Product Keywords or Focus
                </label>
                <input
                  type="text"
                  placeholder="e.g. Desert Safari, Jetski Hourly Yacht, Sunset Megayacht"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 placeholder-slate-400 outline-none focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-700 font-semibold mb-1">
                  Special Notes / Inclusions
                </label>
                <input
                  type="text"
                  placeholder="e.g. Dune bashing, BBQ dinner, Sea-Doo 300HP, Burj Al Arab backdrop"
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 placeholder-slate-400 outline-none focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f]"
                />
              </div>
            </div>

            {aiGeneratedNotice && (
              <MuiAlert severity="success" dense onClose={() => setAiGeneratedNotice(false)}>
                Product details and packages generated successfully. Review and adjust any field below.
              </MuiAlert>
            )}
          </div>

          {/* Listing Type + Dynamic Category Selector */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="block font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
                  Listing Classification & Category *
                </label>
                {selectedExpCategory?.categoryType && (
                  <span className="text-[11px] text-slate-500">
                    Category Type: <strong className="text-[#00388f]">{selectedExpCategory.categoryType}</strong>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex items-center p-0.5 rounded-[8px] bg-slate-100 border border-slate-200">
                  {(['Product', 'Attraction', 'Tour', 'Experience'] as const).map((lt) => (
                    <button
                      key={lt}
                      type="button"
                      onClick={() => setListingType(lt)}
                      className={`px-2.5 py-1 rounded-[6px] text-[11px] font-semibold cursor-pointer transition-colors ${
                        listingType === lt
                          ? 'bg-white text-[#00388f]'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddingCustomCategory(!isAddingCustomCategory)}
                  className="text-[11px] text-[#00388f] hover:underline font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Category</span>
                </button>
              </div>
            </div>

            {isAddingCustomCategory && (
              <div className="p-3.5 bg-[#f4f5f8] border border-slate-200 rounded-[12px] space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-semibold text-slate-700">Category Type</label>
                      <button
                        type="button"
                        onClick={() => setIsNewTypeInline((v) => !v)}
                        className="text-[11px] font-semibold text-[#00388f] hover:underline cursor-pointer"
                      >
                        {isNewTypeInline ? 'Choose Existing' : '+ New Type'}
                      </button>
                    </div>
                    {isNewTypeInline ? (
                      <input
                        type="text"
                        placeholder="e.g. Theme Parks & Indoor Attractions"
                        value={customTypeText}
                        onChange={(e) => setCustomTypeText(e.target.value)}
                        className="w-full bg-white border border-[#00388f] px-3 py-1.5 rounded-[8px] text-slate-900 text-xs outline-none"
                      />
                    ) : (
                      <select
                        value={customCategoryType}
                        onChange={(e) => setCustomCategoryType(e.target.value)}
                        className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-slate-900 text-xs outline-none focus:border-[#00388f]"
                      >
                        {categoryTypes.map((ct) => (
                          <option key={ct} value={ct}>
                            {ct}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      New Category Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Theme Parks, Helicopter Tours, Museums..."
                      value={customCategoryInput}
                      onChange={(e) => setCustomCategoryInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewCategory();
                        }
                      }}
                      className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-slate-900 text-xs outline-none focus:border-[#00388f]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customCategoryAdultCompulsory}
                      onChange={(e) => setCustomCategoryAdultCompulsory(e.target.checked)}
                      className="accent-[#00388f]"
                    />
                    <span>Make Adults Compulsory for this Category</span>
                  </label>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomCategory(false)}
                      className="px-3 py-1.5 text-slate-500 hover:text-slate-800 cursor-pointer text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddNewCategory}
                      className="px-3.5 py-1.5 bg-[#00388f] text-white font-semibold rounded-[8px] text-xs hover:bg-[#002a6e] cursor-pointer"
                    >
                      Create Category & Select
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleSelectCategory(cat)}
                  className={`px-3 py-1.5 rounded-[8px] border text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                    category === cat
                      ? 'bg-[#00388f] border-[#00388f] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Tag className="w-3 h-3" />
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">{listingType} Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dubai Marina Luxury 5-Star Lotus Dinner Cruise or Ferrari World Pass"
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-semibold text-sm outline-none focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">Short Description (Summary)</label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief high-impact marketing teaser for clients and OTA partners"
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f]"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Duration / Operating Hours *</label>
              <input
                type="text"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 2.5 Hours (20:00 – 22:30)"
                className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none font-mono focus:border-[#00388f] focus:ring-1 focus:ring-[#00388f]"
              />
            </div>
          </div>

          {/* ================= PRODUCT IMAGES & MEDIA (COVER & SLIDER GALLERY) ================= */}
          <div className="bg-[#f4f5f8] p-4 sm:p-5 rounded-[12px] border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#00388f]" />
                  <span>Product Visual Media (Cover Thumbnail & Slider Gallery)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Upload cover and gallery images from your computer or provide image URLs. Uploaded images immediately display on storefronts and booking cards.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Cover</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                </label>
                <label className="px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 text-[#00388f] border border-blue-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Gallery (+Multiple)</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Cover Image Spotlight & URL Input */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-3.5 rounded-[12px] border border-slate-200">
              {/* Cover Preview */}
              <div className="md:col-span-1 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-[#00388f] uppercase font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-[#00388f]" />
                    <span>Primary Cover Image</span>
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">Main Thumbnail</span>
                </div>
                <div className="relative aspect-video rounded-[12px] overflow-hidden border border-blue-200 bg-slate-50 flex items-center justify-center group">
                  {heroImage ? (
                    <img
                      src={heroImage}
                      alt="Cover Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-3 text-slate-400">
                      <ImageIcon className="w-8 h-8 mx-auto mb-1 opacity-50" />
                      <span className="text-xs">No Cover Image</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2">
                    <label className="px-2.5 py-1 rounded-[8px] bg-white text-slate-900 font-semibold text-[11px] cursor-pointer hover:bg-slate-100 transition-colors">
                      Replace Cover
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleCoverUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Cover URL & Presets */}
              <div className="md:col-span-2 space-y-3 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Cover Image URL / Web Link</label>
                  <input
                    type="text"
                    value={heroImage}
                    onChange={(e) => {
                      setHeroImage(e.target.value);
                      if (e.target.value && !gallery.includes(e.target.value)) {
                        setGallery((prev) => [e.target.value, ...prev]);
                      }
                    }}
                    placeholder="https://... or upload using the button above"
                    className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 font-mono text-xs outline-none focus:border-[#00388f]"
                  />
                  <p className="text-[11px] text-slate-500">
                    Direct image link or local upload. This image appears on the catalogue cards, search results, and header banner.
                  </p>
                </div>

                {/* Quick 1-Click Presets */}
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-500 font-mono uppercase tracking-wider block">
                    Quick High-Res Dubai Presets:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSetCover('/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg')}
                      className="px-2.5 py-1 rounded-[8px] bg-slate-50 hover:bg-blue-50 hover:text-[#00388f] border border-slate-200 text-[11px] text-slate-700 cursor-pointer font-medium"
                    >
                      Marina Catamaran
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCover('/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg')}
                      className="px-2.5 py-1 rounded-[8px] bg-slate-50 hover:bg-blue-50 hover:text-[#00388f] border border-slate-200 text-[11px] text-slate-700 cursor-pointer font-medium"
                    >
                      Downtown Skyline
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCover('/src/assets/images/tour_sunset_catamaran_1793364670852.jpg')}
                      className="px-2.5 py-1 rounded-[8px] bg-slate-50 hover:bg-blue-50 hover:text-[#00388f] border border-slate-200 text-[11px] text-slate-700 cursor-pointer font-medium"
                    >
                      Ain Dubai Sunset
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetCover('/src/assets/images/dubai_dinner_cruise_hero_1795530688384.jpg')}
                      className="px-2.5 py-1 rounded-[8px] bg-slate-50 hover:bg-blue-50 hover:text-[#00388f] border border-slate-200 text-[11px] text-slate-700 cursor-pointer font-medium"
                    >
                      Evening Dinner Cruise
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Gallery / Slider Images Manager */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">
                    Gallery & Carousel Slider Photos
                  </span>
                  <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-mono bg-blue-50 text-[#00388f] border border-blue-200">
                    {gallery.length} Images in Carousel
                  </span>
                </div>
                <label className="text-xs text-[#00388f] hover:underline font-semibold flex items-center gap-1 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add from Computer</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Add by URL Input */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newGalleryUrl}
                  onChange={(e) => setNewGalleryUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddGalleryUrl();
                    }
                  }}
                  placeholder="Paste additional image URL here (https://...)"
                  className="flex-1 bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] font-mono"
                />
                <button
                  type="button"
                  onClick={handleAddGalleryUrl}
                  className="px-3.5 py-2 rounded-[8px] bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs transition-colors cursor-pointer shrink-0"
                >
                  Add URL
                </button>
              </div>

              {/* Gallery Thumbnails Grid */}
              {gallery.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 pt-1">
                  {gallery.map((imgUrl, idx) => {
                    const isCover = imgUrl === heroImage;
                    return (
                      <div
                        key={`${imgUrl}-${idx}`}
                        className={`relative group rounded-[12px] overflow-hidden aspect-video border bg-white transition-colors ${
                          isCover ? 'border-[#00388f] ring-2 ring-blue-200' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img
                          src={imgUrl}
                          alt={`Gallery ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />

                        {isCover && (
                          <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded-[4px] bg-[#00388f] text-white font-bold text-[11px] font-mono tracking-wider">
                            COVER
                          </div>
                        )}

                        {/* Hover Overlay Controls */}
                        <div className="absolute inset-0 bg-slate-900/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-1 text-center">
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => handleSetCover(imgUrl)}
                              className="px-2 py-1 rounded-[6px] bg-[#00388f] hover:bg-[#002a6e] text-white text-[11px] font-bold cursor-pointer transition-colors w-full"
                            >
                              Set Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveGalleryImage(idx)}
                            className="px-2 py-1 rounded-[6px] bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer transition-colors w-full flex items-center justify-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 border border-dashed border-slate-300 rounded-[12px] bg-white">
                  <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-600">No gallery images added yet.</p>
                  <p className="text-[11px] text-slate-400">Upload multiple photos from your device or paste web links.</p>
                </div>
              )}
            </div>
          </div>

          {/* GOOGLE MAPS ACTIVITY LOCATION & MEETING POINT */}
          <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#00388f]" />
                  <span>Google Maps Location & Meeting Point</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Search activity location through Google Maps and pin the exact boarding / departure GPS coordinates.
                </p>
              </div>
            </div>

            {/* Google Maps Search Bar Component */}
            <GoogleMapsPlaceSearch
              label="Search Activity Location (Google Maps Places)"
              initialValue={location}
              onSelectPlace={(place) => {
                setLocation(place.name);
                setMeetingPoint({
                  name: place.name,
                  address: place.address,
                  lat: place.lat,
                  lng: place.lng,
                  googleMapsUrl: place.googleMapsUrl,
                  landmark: meetingPoint.landmark || place.address,
                  instructions: meetingPoint.instructions || 'Please arrive 20 minutes prior to departure.'
                });
              }}
            />

            {/* Meeting Point Details Panel */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 bg-white p-3.5 rounded-[12px] border border-slate-200">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Meeting Point Landmark / Desk
                </label>
                <input
                  type="text"
                  value={meetingPoint.landmark || ''}
                  onChange={(e) => setMeetingPoint({ ...meetingPoint, landmark: e.target.value })}
                  placeholder="e.g. Marina Pier 7 Valet Desk or Gate B Welcome Counter"
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 text-xs outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  GPS Coordinates & Maps Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${meetingPoint.lat.toFixed(4)}, ${meetingPoint.lng.toFixed(4)}`}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-600 font-mono text-xs"
                  />
                  {meetingPoint.googleMapsUrl && (
                    <a
                      href={meetingPoint.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-[#00388f] border border-blue-200 rounded-[8px] text-xs font-semibold flex items-center gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Maps</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Arrival & Boarding Instructions for Guests & Vouchers
                </label>
                <input
                  type="text"
                  value={meetingPoint.instructions || ''}
                  onChange={(e) => setMeetingPoint({ ...meetingPoint, instructions: e.target.value })}
                  placeholder="e.g. Present your QR voucher to the master captain at slip 14. Free parking available at Pier 7."
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-1.5 text-slate-900 text-xs outline-none focus:border-[#00388f]"
                />
              </div>
            </div>
          </div>

          {/* INTERACTIVE ITINERARY BUILDER */}
          <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#00388f]" />
                  <span>Tour Itinerary Stops & Duration Breakdown</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Define time duration, stop title, location, and description for the customer itinerary.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddItineraryStop}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-[8px] font-semibold text-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Add Stop</span>
              </button>
            </div>

            <div className="space-y-3">
              {itinerary.map((stop, idx) => (
                <div
                  key={stop.id || idx}
                  className="bg-white border border-slate-200 rounded-[12px] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1">
                      <span className="w-5 h-5 rounded-[6px] bg-blue-100 text-[#00388f] font-mono font-bold flex items-center justify-center text-[11px] shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={stop.time}
                        onChange={(e) => {
                          const copy = [...itinerary];
                          copy[idx].time = e.target.value;
                          setItinerary(copy);
                        }}
                        placeholder="Time / Duration (e.g. 17:00 (45 mins))"
                        className="w-44 bg-white border border-slate-200 px-2.5 py-1 rounded-[6px] text-[#00388f] font-mono text-xs font-semibold focus:border-[#00388f] outline-none"
                      />
                      <input
                        type="text"
                        value={stop.title}
                        onChange={(e) => {
                          const copy = [...itinerary];
                          copy[idx].title = e.target.value;
                          setItinerary(copy);
                        }}
                        placeholder="Stop Title (e.g. Ain Dubai Golden Hour Photos)"
                        className="flex-1 bg-white border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-900 text-xs font-semibold focus:border-[#00388f] outline-none"
                      />
                    </div>

                    {itinerary.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItineraryStop(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <input
                        type="text"
                        value={stop.locationName || ''}
                        onChange={(e) => {
                          const copy = [...itinerary];
                          copy[idx].locationName = e.target.value;
                          setItinerary(copy);
                        }}
                        placeholder="Location Name (e.g. Bluewaters Island / Pier 7)"
                        className="w-full bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-800 text-xs focus:border-[#00388f] outline-none"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={stop.description}
                        onChange={(e) => {
                          const copy = [...itinerary];
                          copy[idx].description = e.target.value;
                          setItinerary(copy);
                        }}
                        placeholder="Brief description of what happens at this stop"
                        className="w-full bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-600 text-xs focus:border-[#00388f] outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* GUEST AGE POLICY & COMPULSORY ADULT RULE */}
          <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Adult, Child & Infant Age Policy</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure age brackets for this {listingType.toLowerCase()} and choose whether an adult is compulsory when booking.
                </p>
              </div>
              {selectedExpCategory?.agePolicy && (
                <button
                  type="button"
                  onClick={() => applyPolicyFields(selectedExpCategory.agePolicy!)}
                  className="px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-100 border border-slate-200 text-[#00388f] font-semibold text-[11px] cursor-pointer whitespace-nowrap"
                >
                  Sync Category Policy ({selectedExpCategory.name})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Adult Age Policy *
                </label>
                <input
                  type="text"
                  value={adultAgeRange}
                  onChange={(e) => setAdultAgeRange(e.target.value)}
                  placeholder="e.g. 12+ yrs"
                  className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700">Child Age Policy</label>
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
                  className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-700">Infant Age Policy</label>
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
                  className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center pt-1">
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
                    Make Adults Compulsory on Booking
                  </span>
                  <span className="text-[11px] text-slate-500">
                    When enabled, customers must book at least {Math.max(1, minAdults)} adult ticket ({adultAgeRange}).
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
                  className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-xs font-mono tabular-nums text-slate-900 outline-none focus:border-[#00388f] disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Policy Note for Booking Page & E-Tickets
              </label>
              <input
                type="text"
                value={policyNote}
                onChange={(e) => setPolicyNote(e.target.value)}
                placeholder="e.g. At least 1 adult (12+ yrs) is required per booking."
                className="w-full bg-white border border-slate-200 px-3 py-1.5 rounded-[8px] text-xs text-slate-900 outline-none focus:border-[#00388f]"
              />
            </div>
          </div>

          {/* PACKAGE TIERS: Standard, Silver, Gold with Adult, Kid, Infant Pricing & INCLUSIONS / EXCLUSIONS */}
          <div className="bg-[#f4f5f8] p-4 rounded-[12px] border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-slate-900">
                  Package Tiers & Inclusions / Exclusions
                </h3>
                <p className="text-[11px] text-slate-500">
                  Configure packages (Standard, Silver, Gold, VIP) with distinct rates, inclusions, and exclusions.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const newPkg: PackageTier = {
                    id: `pkg-${Date.now()}`,
                    name: 'Custom Package Tier',
                    pricing: { adult: 250, kid: 150, infant: 0 },
                    b2bDiscountPercent: 15,
                    minOccupancy: 1,
                    maxOccupancy: 30,
                    inclusions: ['Included activity', 'Chilled beverages'],
                    exclusions: ['Personal gratuities']
                  };
                  setPackages([...packages, newPkg]);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 rounded-[8px] font-semibold cursor-pointer text-xs"
              >
                <Plus className="w-3.5 h-3.5 text-[#00388f]" />
                <span>Add Package Tier</span>
              </button>
            </div>

            <div className="space-y-4">
              {packages.map((pkg, idx) => (
                <div
                  key={pkg.id || idx}
                  className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-[6px] bg-blue-100 text-[#00388f] font-mono font-bold flex items-center justify-center text-[11px]">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={pkg.name}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].name = e.target.value;
                          setPackages(copy);
                        }}
                        className="bg-white border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-900 font-semibold text-xs focus:border-[#00388f] outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">
                        B2B Agent Discount:
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={pkg.b2bDiscountPercent}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].b2bDiscountPercent = Number(e.target.value);
                          setPackages(copy);
                        }}
                        className="w-14 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-[6px] text-[#00388f] font-mono text-center font-bold"
                      />
                      <span className="text-slate-500">%</span>

                      {packages.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setPackages(packages.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-rose-600 ml-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pricing Inputs */}
                  <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-[8px] border border-slate-200">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Adult Rate ({adultAgeRange}) (AED) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={pkg.pricing.adult}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].pricing.adult = Number(e.target.value);
                          setPackages(copy);
                        }}
                        className="w-full bg-white border border-slate-200 px-2.5 py-1.5 rounded-[6px] text-slate-900 font-mono font-bold text-sm focus:border-[#00388f] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Child Rate ({allowChild ? childAgeRange : 'Disabled'}) (AED)
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!allowChild}
                        value={pkg.pricing.kid}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].pricing.kid = Number(e.target.value);
                          setPackages(copy);
                        }}
                        className="w-full bg-white border border-slate-200 px-2.5 py-1.5 rounded-[6px] text-slate-900 font-mono font-bold text-sm focus:border-[#00388f] outline-none disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Infant Rate ({allowInfant ? infantAgeRange : 'Disabled'}) (AED)
                      </label>
                      <input
                        type="number"
                        min={0}
                        disabled={!allowInfant}
                        value={pkg.pricing.infant}
                        onChange={(e) => {
                          const copy = [...packages];
                          copy[idx].pricing.infant = Number(e.target.value);
                          setPackages(copy);
                        }}
                        className="w-full bg-white border border-slate-200 px-2.5 py-1.5 rounded-[6px] text-slate-900 font-mono font-bold text-sm focus:border-[#00388f] outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {/* Inclusions Chips & Input */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] text-emerald-700 uppercase tracking-wider font-bold">
                      Inclusions for {pkg.name}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {pkg.inclusions.map((inc, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]"
                        >
                          <span>✓ {inc}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveInclusion(idx, i)}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add new inclusion (e.g. VIP Upper Deck, Live BBQ Grill)..."
                        value={newInclusionInputs[idx] || ''}
                        onChange={(e) => setNewInclusionInputs({ ...newInclusionInputs, [idx]: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddInclusion(idx);
                          }
                        }}
                        className="flex-1 bg-white border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-900 text-xs focus:border-[#00388f] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddInclusion(idx)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-[6px] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Exclusions Chips & Input */}
                  <div className="space-y-1.5 pt-1">
                    <label className="block text-[11px] text-slate-600 uppercase tracking-wider font-bold">
                      Exclusions for {pkg.name}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {pkg.exclusions.map((exc, i) => (
                        <span
                          key={i}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-slate-100 border border-slate-200 text-slate-700 text-[11px]"
                        >
                          <span>✕ {exc}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveExclusion(idx, i)}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add new exclusion (e.g. Hotel pickup, Alcoholic cocktails)..."
                        value={newExclusionInputs[idx] || ''}
                        onChange={(e) => setNewExclusionInputs({ ...newExclusionInputs, [idx]: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddExclusion(idx);
                          }
                        }}
                        className="flex-1 bg-white border border-slate-200 px-2.5 py-1 rounded-[6px] text-slate-900 text-xs focus:border-[#00388f] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddExclusion(idx)}
                        className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-[6px] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detailed Overview */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Full Detailed Tour Overview</label>
            <textarea
              rows={3}
              value={fullOverview}
              onChange={(e) => setFullOverview(e.target.value)}
              placeholder="Comprehensive luxury description of the voyage or tour..."
              className="w-full bg-white border border-slate-200 rounded-[8px] p-3 text-slate-900 outline-none leading-relaxed focus:border-[#00388f]"
            />
          </div>

          {/* Cancellation Policy */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Cancellation Policy</label>
            <input
              type="text"
              value={cancellationPolicy}
              onChange={(e) => setCancellationPolicy(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 outline-none focus:border-[#00388f]"
            />
          </div>

          {formError && (
            <MuiAlert severity="error" dense onClose={() => setFormError(null)}>
              {formError}
            </MuiAlert>
          )}

          {/* Sticky Modal Action Bar */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-500 hover:text-slate-800 font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-6 py-2.5 text-xs font-bold text-white bg-[#00388f] hover:bg-[#002a6e] rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isEditMode ? `Save & Update ${listingType}` : `Publish ${listingType} to Catalog`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
