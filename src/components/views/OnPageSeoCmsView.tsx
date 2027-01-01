import React, { useState } from 'react';
import {
  Search,
  Globe,
  Sliders,
  Layout,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Eye,
  FileCode,
  Share2,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Smartphone,
  Monitor,
  AlertTriangle,
  CheckCircle2,
  Info,
  Copy,
  Layers,
  Image as ImageIcon,
  Menu,
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  HelpCircle,
  Megaphone,
  CreditCard,
  ChevronRight,
  ShieldCheck,
  Maximize2,
  Star
} from 'lucide-react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  PageSeoSettings,
  HeaderNavigationItem,
  AnnouncementBannerConfig,
  HeroSlideConfig,
  CmsPage,
  CmsPageSection,
  CmsSectionType,
  CmsWebsiteContact
} from '../../types';
import { DynamicMetaTagsModule } from './seo/DynamicMetaTagsModule';

export const OnPageSeoCmsView: React.FC = () => {
  const {
    pageSeoSettings,
    updatePageSeo,
    headerNavigation,
    updateHeaderNavigation,
    announcementBanner,
    updateAnnouncementBanner,
    heroSlides,
    updateHeroSlides,
    cmsPages,
    createCmsPage,
    updateCmsPage,
    deleteCmsPage,
    cmsContact,
    updateCmsContact,
    addSectionToPage,
    updatePageSection,
    deletePageSection,
    reorderPageSections,
    generateSitemapXml,
    generateRobotsTxt
  } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();

  // Active top-level tab: 'dynamic_meta_tags' | 'seo_engine' | 'webpages' | 'sections_customizer' | 'sitemap_robots'
  const [activeTab, setActiveTab] = useState<'dynamic_meta_tags' | 'seo_engine' | 'webpages' | 'sections_customizer' | 'sitemap_robots'>('dynamic_meta_tags');

  // Currently selected page for SEO editing
  const pageKeys = Object.keys(pageSeoSettings);
  const [selectedPageId, setSelectedPageId] = useState<string>('home');
  const currentSeo = pageSeoSettings[selectedPageId] || pageSeoSettings['home'];

  // SERP preview mode: 'desktop' | 'mobile'
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');

  // State for Create Webpage Modal
  const [isCreatePageModalOpen, setIsCreatePageModalOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageShowInNav, setNewPageShowInNav] = useState(true);
  const [newPageNavLabel, setNewPageNavLabel] = useState('');

  // State for Managing Page Sections
  const [selectedPageForSections, setSelectedPageForSections] = useState<CmsPage | null>(null);
  const [isAddSectionModalOpen, setIsAddSectionModalOpen] = useState(false);
  const [newSectionType, setNewSectionType] = useState<CmsSectionType>('cards_grid');
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [editingSection, setEditingSection] = useState<{ pageId: string; section: CmsPageSection } | null>(null);

  // State for Navigation Editor
  const [isAddNavLinkModalOpen, setIsAddNavLinkModalOpen] = useState(false);
  const [newNavLabel, setNewNavLabel] = useState('');
  const [newNavRoute, setNewNavRoute] = useState('');
  const [newNavBadge, setNewNavBadge] = useState('');

  // State for Slide Editor
  const [editingSlide, setEditingSlide] = useState<HeroSlideConfig | null>(null);
  const [isAddSlideModalOpen, setIsAddSlideModalOpen] = useState(false);

  // Temporary copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    notifyInfo('Copied to clipboard.', 'Copied');
    setTimeout(() => setCopiedKey(null), 2500);
  };

  // SEO Field Handler
  const handleSeoChange = (field: keyof PageSeoSettings, val: any) => {
    updatePageSeo(selectedPageId, { [field]: val });
  };

  // Add Focus Keyword
  const [newKeywordInput, setNewKeywordInput] = useState('');
  const handleAddKeyword = () => {
    if (!newKeywordInput.trim()) return;
    const current = currentSeo?.focusKeywords || [];
    if (!current.includes(newKeywordInput.trim())) {
      handleSeoChange('focusKeywords', [...current, newKeywordInput.trim()]);
    }
    setNewKeywordInput('');
  };

  const handleRemoveKeyword = (kw: string) => {
    const current = currentSeo?.focusKeywords || [];
    handleSeoChange('focusKeywords', current.filter((k) => k !== kw));
  };

  // Helper for schema generation template
  const handleGeneratePresetSchema = (type: PageSeoSettings['schemaType']) => {
    let schemaObj: any = {};
    const domain = 'https://celesteholidays.ae';
    const pageUrl = currentSeo?.slug === '/' ? domain : `${domain}${currentSeo?.slug}`;

    if (type === 'TravelAgency') {
      schemaObj = {
        "@context": "https://schema.org",
        "@type": "TravelAgency",
        "name": "Celeste Holidays LLC",
        "url": domain,
        "telephone": cmsContact.supportPhone,
        "email": cmsContact.supportEmail,
        "description": currentSeo?.metaDescription || "Luxury maritime tours and yacht charters in Dubai.",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": cmsContact.berthLocation,
          "addressLocality": "Dubai",
          "addressCountry": "AE"
        }
      };
    } else if (type === 'TouristAttraction') {
      schemaObj = {
        "@context": "https://schema.org",
        "@type": "TouristAttraction",
        "name": currentSeo?.pageTitle || "Dubai Marina Cruise",
        "description": currentSeo?.metaDescription,
        "url": pageUrl
      };
    } else if (type === 'Event') {
      schemaObj = {
        "@context": "https://schema.org",
        "@type": "Event",
        "name": currentSeo?.pageTitle || "Private Yacht Celebration",
        "location": {
          "@type": "Place",
          "name": "Dubai Harbour Marina Slip 14",
          "address": "Dubai, UAE"
        },
        "organizer": {
          "@type": "Organization",
          "name": "Celeste Holidays Destination Management"
        }
      };
    } else if (type === 'FAQPage') {
      schemaObj = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Where is the boarding gate for Celeste Cruises?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Boarding takes place at Slip 14, Marina Gate 1, Dubai Harbour Marina, Dubai, UAE."
            }
          }
        ]
      };
    } else {
      schemaObj = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": currentSeo?.pageTitle,
        "url": pageUrl,
        "description": currentSeo?.metaDescription
      };
    }

    handleSeoChange('schemaType', type);
    handleSeoChange('schemaJson', JSON.stringify(schemaObj, null, 2));
  };

  // Create Webpage
  const handleCreatePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim() || !newPageSlug.trim()) return;

    createCmsPage({
      title: newPageTitle.trim(),
      slug: newPageSlug.trim(),
      isCustom: true,
      active: true,
      showInNav: newPageShowInNav,
      navLabel: newPageNavLabel.trim() || newPageTitle.trim(),
      seo: {
        pageId: `page-${newPageSlug.trim()}`,
        pageTitle: newPageTitle.trim(),
        slug: `/page/${newPageSlug.trim()}`,
        metaTitle: `${newPageTitle.trim()} | Celeste Holidays Dubai`,
        metaDescription: `Explore ${newPageTitle.trim()} with Celeste Holidays Dubai. Bespoke yacht experiences and 5-star service.`,
        focusKeywords: [newPageTitle.toLowerCase()],
        canonicalUrl: `https://celesteholidays.ae/page/${newPageSlug.trim()}`,
        robotsDirectives: 'index, follow',
        ogTitle: `${newPageTitle.trim()} | Celeste Holidays Dubai`,
        ogDescription: `Explore ${newPageTitle.trim()} with Celeste Holidays Dubai.`,
        ogImage: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        ogType: 'website',
        twitterCard: 'summary_large_image',
        twitterTitle: `${newPageTitle.trim()} | Celeste Holidays Dubai`,
        twitterDescription: `Explore ${newPageTitle.trim()} with Celeste Holidays Dubai.`,
        twitterImage: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        schemaType: 'WebPage',
        schemaJson: JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", "name": newPageTitle.trim() }, null, 2),
        h1Tag: newPageTitle.trim(),
        breadcrumbs: [{ label: 'Home', url: '/' }, { label: newPageTitle.trim(), url: `/page/${newPageSlug.trim()}` }],
        sitemapPriority: 0.8,
        sitemapChangeFreq: 'weekly',
        seoScore: 85,
        auditFindings: [{ type: 'good', message: 'SEO baseline generated.' }],
        updatedAt: new Date().toISOString().split('T')[0]
      },
      sections: [
        {
          id: `sec-${Date.now()}-1`,
          type: 'hero',
          title: 'Hero Banner',
          active: true,
          sortOrder: 1,
          config: {
            headline: newPageTitle.trim(),
            description: 'Custom luxury maritime experience curated exclusively by Celeste Holidays.',
            imageUrl: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
            ctaPrimaryText: 'Inquire Now',
            ctaPrimaryRoute: 'contact'
          }
        }
      ]
    });

    notifySuccess(`Page "${newPageTitle.trim()}" created.`, 'Website Page Added');
    setIsCreatePageModalOpen(false);
    setNewPageTitle('');
    setNewPageSlug('');
    setNewPageNavLabel('');
  };

  // Add Section to Selected Page
  const handleAddSectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPageForSections || !newSectionTitle.trim()) return;

    let initialConfig: any = {};
    if (newSectionType === 'hero') {
      initialConfig = {
        headline: newSectionTitle,
        description: 'Bespoke maritime luxury in Dubai Harbour.',
        imageUrl: '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        ctaPrimaryText: 'Learn More',
        ctaPrimaryRoute: 'experiences'
      };
    } else if (newSectionType === 'cards_grid') {
      initialConfig = {
        cards: [
          {
            id: 'c1',
            title: '5-Star Hospitality',
            description: 'Curated international dining and dedicated maritime crew.',
            badge: 'Feature'
          },
          {
            id: 'c2',
            title: 'Direct Pier Boarding',
            description: 'Convenient Slip 14 berth at Dubai Harbour Gate 1.',
            badge: 'Location'
          }
        ]
      };
    } else if (newSectionType === 'faq_accordion') {
      initialConfig = {
        faqs: [
          { question: 'What is included in the package?', answer: 'All safety equipment, crew, and refreshments are included.' }
        ]
      };
    } else if (newSectionType === 'contact_details') {
      initialConfig = {
        contactPhone: cmsContact.supportPhone,
        contactEmail: cmsContact.supportEmail,
        whatsappNumber: cmsContact.whatsappNumber,
        addressText: cmsContact.berthLocation
      };
    }

    addSectionToPage(selectedPageForSections.id, {
      type: newSectionType,
      title: newSectionTitle.trim(),
      active: true,
      sortOrder: selectedPageForSections.sections.length + 1,
      config: initialConfig
    });

    notifySuccess(`Section "${newSectionTitle.trim()}" added.`, 'Page Section Added');
    setIsAddSectionModalOpen(false);
    setNewSectionTitle('');
  };

  // Move Section Up/Down
  const handleMoveSection = (pageId: string, index: number, direction: 'up' | 'down') => {
    const page = cmsPages.find((p) => p.id === pageId);
    if (!page) return;
    const sections = [...page.sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const temp = sections[index];
    sections[index] = sections[targetIndex];
    sections[targetIndex] = temp;

    reorderPageSections(pageId, sections.map((s) => s.id));
  };

  // Add Navigation Item
  const handleAddNavSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNavLabel.trim() || !newNavRoute.trim()) return;

    const newItem: HeaderNavigationItem = {
      id: `nav-${Date.now()}`,
      label: newNavLabel.trim(),
      route: newNavRoute.trim(),
      badgeText: newNavBadge.trim() || undefined,
      visible: true,
      sortOrder: headerNavigation.length + 1
    };

    updateHeaderNavigation([...headerNavigation, newItem]);
    notifySuccess(`Navigation link "${newNavLabel.trim()}" added.`, 'Header Menu Updated');
    setIsAddNavLinkModalOpen(false);
    setNewNavLabel('');
    setNewNavRoute('');
    setNewNavBadge('');
  };

  // Move Nav Item
  const handleMoveNavItem = (index: number, direction: 'up' | 'down') => {
    const items = [...headerNavigation];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;

    const temp = items[index];
    items[index] = items[targetIndex];
    items[targetIndex] = temp;

    updateHeaderNavigation(items.map((it, idx) => ({ ...it, sortOrder: idx + 1 })));
  };

  return (
    <div className="space-y-6 pb-12 font-sans selection:bg-[#00388f] selection:text-white">
      {/* 1. HEADER & KPI SUMMARY SURFACE (Outer 24px, Padding 16px -> Inner 8px; 1px dividers) */}
      <section className="bg-white rounded-[12px] p-4 border border-slate-200 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
              <Search className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Search Engine Optimization & Storefront CMS</span>
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              On-Page SEO Engine & Website Page Builder
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              Manage dynamic meta-tags, Schema.org JSON-LD, canonical rules, page sections, header navigation, hero slides, and contact details.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCreatePageModalOpen(true)}
              className="px-4 py-2.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
              <span>Create Webpage</span>
            </button>
            <a
              href="#/storefront"
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 font-semibold text-xs transition-colors duration-200 ease-out flex items-center gap-2 cursor-pointer"
            >
              <ExternalLink className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Live Storefront</span>
            </a>
          </div>
        </div>

        {/* 4 Summary Metrics separated by 1px dividers (No cards inside cards) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 pt-4 border-t border-slate-200 text-xs">
          <div className="py-2 lg:pr-4 space-y-0.5">
            <span className="text-[11px] font-medium text-slate-500 block">
              Avg. On-Page SEO Score
            </span>
            <span className="text-xl font-bold text-[#00388f] font-mono block">
              {Math.round(
                Object.values(pageSeoSettings).reduce((acc, curr) => acc + (curr.seoScore || 85), 0) /
                  Math.max(1, Object.keys(pageSeoSettings).length)
              )}%
            </span>
            <span className="text-[11px] text-slate-500 block">Across indexed pages</span>
          </div>

          <div className="py-2 lg:px-4 space-y-0.5">
            <span className="text-[11px] font-medium text-slate-500 block">
              Monitored Pages
            </span>
            <span className="text-xl font-bold text-slate-900 font-mono block">
              {Object.keys(pageSeoSettings).length}
            </span>
            <span className="text-[11px] text-slate-500 block">{cmsPages.length} custom CMS pages</span>
          </div>

          <div className="py-2 lg:px-4 space-y-0.5">
            <span className="text-[11px] font-medium text-slate-500 block">
              Header Navigation
            </span>
            <span className="text-xl font-bold text-slate-900 font-mono block">
              {headerNavigation.filter((n) => n.visible).length} / {headerNavigation.length}
            </span>
            <span className="text-[11px] text-slate-500 block">Visible menu links</span>
          </div>

          <div className="py-2 lg:pl-4 space-y-0.5">
            <span className="text-[11px] font-medium text-slate-500 block">
              Announcement Bar
            </span>
            <span className="text-xl font-bold text-[#00388f] font-mono block">
              {announcementBanner.enabled ? 'Enabled' : 'Disabled'}
            </span>
            <span className="text-[11px] text-slate-500 block">Storefront top notice</span>
          </div>
        </div>
      </section>

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('dynamic_meta_tags')}
          className={`px-3.5 py-2.5 font-semibold rounded-t-[8px] transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'dynamic_meta_tags'
              ? 'bg-white border-t-2 border-t-[#00388f] border-x border-slate-200 text-[#00388f]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Share2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>Dynamic Meta-Tags (Products & Pages)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('seo_engine')}
          className={`px-3.5 py-2.5 font-semibold rounded-t-[8px] transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'seo_engine'
              ? 'bg-white border-t-2 border-t-[#00388f] border-x border-slate-200 text-[#00388f]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Search className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>On-Page SEO & SERP Simulator</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('webpages')}
          className={`px-3.5 py-2.5 font-semibold rounded-t-[8px] transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'webpages'
              ? 'bg-white border-t-2 border-t-[#00388f] border-x border-slate-200 text-[#00388f]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Layers className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>Webpages & Section Builder ({cmsPages.length + 7})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sections_customizer')}
          className={`px-3.5 py-2.5 font-semibold rounded-t-[8px] transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'sections_customizer'
              ? 'bg-white border-t-2 border-t-[#00388f] border-x border-slate-200 text-[#00388f]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <Sliders className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>Sections Customizer</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sitemap_robots')}
          className={`px-3.5 py-2.5 font-semibold rounded-t-[8px] transition-colors duration-150 ease-out cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'sitemap_robots'
              ? 'bg-white border-t-2 border-t-[#00388f] border-x border-slate-200 text-[#00388f]'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          <FileCode className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>XML Sitemap & Robots.txt</span>
        </button>
      </div>

      {/* 2.5 TAB: DYNAMIC META-TAGS (PRODUCTS & PAGES) */}
      {activeTab === 'dynamic_meta_tags' && (
        <DynamicMetaTagsModule />
      )}

      {/* 3. TAB 1: ON-PAGE SEO & SERP SIMULATOR */}
      {activeTab === 'seo_engine' && (
        <div className="space-y-6">
          {/* Page Selector Bar */}
          <div className="bg-white rounded-[12px] p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-slate-700 text-xs">Target Webpage:</span>
              <select
                value={selectedPageId}
                onChange={(e) => setSelectedPageId(e.target.value)}
                className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-semibold text-slate-900 text-xs outline-none focus:border-[#00388f] cursor-pointer"
              >
                {pageKeys.map((k) => {
                  const p = pageSeoSettings[k];
                  return (
                    <option key={k} value={k}>
                      {p?.pageTitle || k} ({p?.slug})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex items-center gap-2 text-slate-500 font-medium">
              <span className="text-[11px]">URL Path:</span>
              <code className="bg-[#f4f5f8] text-[#00388f] px-2 py-0.5 rounded-[4px] text-[11px] font-mono font-semibold">
                {currentSeo?.slug}
              </code>
              <span className="text-slate-300">|</span>
              <span className="text-[11px] text-[#00388f] font-semibold">
                Health Score: {currentSeo?.seoScore || 85}/100
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Unified Form Controls Surface (7 cols, 1px dividers) */}
            <div className="lg:col-span-7 bg-white rounded-[12px] p-4 border border-slate-200 divide-y divide-slate-200 text-xs">
              {/* Section 1: Primary Meta Title & Description */}
              <div className="pb-5 space-y-4">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Search Snippet & Meta Tags
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Standard search engine title, meta description, and primary H1 tag
                  </p>
                </div>

                {/* Meta Title */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 text-[11px]">
                      Meta Title *
                    </label>
                    <span className="text-[11px] font-mono text-slate-500">
                      {(currentSeo?.metaTitle || '').length} / 60 chars
                    </span>
                  </div>
                  <input
                    type="text"
                    value={currentSeo?.metaTitle || ''}
                    onChange={(e) => handleSeoChange('metaTitle', e.target.value)}
                    placeholder="e.g. Dubai Marina Dinner Cruise | Celeste Holidays"
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                  />
                </div>

                {/* Meta Description */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-700 text-[11px]">
                      Meta Description *
                    </label>
                    <span className="text-[11px] font-mono text-slate-500">
                      {(currentSeo?.metaDescription || '').length} / 160 chars
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={currentSeo?.metaDescription || ''}
                    onChange={(e) => handleSeoChange('metaDescription', e.target.value)}
                    placeholder="Compelling 1-2 sentence description summarizing experience, pricing, and 5-star catering..."
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white resize-none leading-relaxed transition-colors duration-150 ease-out"
                  />
                </div>

                {/* Primary H1 Tag & Robots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 text-[11px]">
                      Primary H1 Heading
                    </label>
                    <input
                      type="text"
                      value={currentSeo?.h1Tag || ''}
                      onChange={(e) => handleSeoChange('h1Tag', e.target.value)}
                      placeholder="e.g. Luxury Catamaran Cruises in Dubai"
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 text-[11px]">
                      Robots Directive
                    </label>
                    <select
                      value={currentSeo?.robotsDirectives || 'index, follow'}
                      onChange={(e) => handleSeoChange('robotsDirectives', e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="index, follow">index, follow (Recommended)</option>
                      <option value="noindex, follow">noindex, follow (Hidden from SERP)</option>
                      <option value="index, nofollow">index, nofollow</option>
                      <option value="noindex, nofollow">noindex, nofollow</option>
                    </select>
                  </div>
                </div>

                {/* Canonical URL */}
                <div className="space-y-1">
                  <label className="block font-semibold text-slate-700 text-[11px]">
                    Canonical URL (Self-Referencing)
                  </label>
                  <input
                    type="url"
                    value={currentSeo?.canonicalUrl || ''}
                    onChange={(e) => handleSeoChange('canonicalUrl', e.target.value)}
                    placeholder="https://celesteholidays.ae/..."
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                  />
                </div>

                {/* Focus Keywords Tracker */}
                <div className="space-y-2">
                  <label className="block font-semibold text-slate-700 text-[11px]">
                    Focus Target Keywords
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newKeywordInput}
                      onChange={(e) => setNewKeywordInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
                      placeholder="Add high-intent query (e.g. Dubai Marina dinner cruise)"
                      className="flex-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                    <button
                      type="button"
                      onClick={handleAddKeyword}
                      className="px-3.5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] text-xs cursor-pointer transition-colors duration-200 ease-out"
                    >
                      Add Keyword
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(currentSeo?.focusKeywords || []).map((kw, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 bg-[#f4f5f8] text-slate-800 border border-slate-200 px-2.5 py-1 rounded-[8px] text-xs font-medium"
                      >
                        <span>{kw}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveKeyword(kw)}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer transition-colors duration-150 ease-out"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </span>
                    ))}
                    {(currentSeo?.focusKeywords || []).length === 0 && (
                      <span className="text-[11px] text-slate-500">No keywords tracked yet</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 2: OpenGraph & Social Cards */}
              <div className="py-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      OpenGraph & Social Share Cards
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Visual presentation when shared on WhatsApp, Facebook, LinkedIn & X
                    </p>
                  </div>
                  <Share2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 text-[11px]">
                      Social Card Image URL
                    </label>
                    <input
                      type="url"
                      value={currentSeo?.ogImage || ''}
                      onChange={(e) => handleSeoChange('ogImage', e.target.value)}
                      placeholder="/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg"
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block font-semibold text-slate-700 text-[11px]">
                      Twitter Card Format
                    </label>
                    <select
                      value={currentSeo?.twitterCard || 'summary_large_image'}
                      onChange={(e) => handleSeoChange('twitterCard', e.target.value)}
                      className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                    >
                      <option value="summary_large_image">summary_large_image (Large Hero Card)</option>
                      <option value="summary">summary (Compact Square Thumbnail)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Section 3: Schema.org JSON-LD Structured Data */}
              <div className="pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Schema.org JSON-LD Structured Data
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Rich snippets for Google Search (TravelAgency, TouristAttraction, Event, FAQPage)
                    </p>
                  </div>
                  <FileCode className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Generate Schema Preset:
                  </span>
                  {(['TravelAgency', 'TouristAttraction', 'Event', 'FAQPage'] as const).map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleGeneratePresetSchema(preset)}
                        className="px-2.5 py-1 rounded-[8px] border border-slate-200 bg-[#f4f5f8] hover:bg-slate-200 font-semibold text-slate-800 text-[11px] cursor-pointer transition-colors duration-150 ease-out"
                      >
                        {preset}
                      </button>
                    )
                  )}
                </div>

                <textarea
                  rows={8}
                  value={currentSeo?.schemaJson || ''}
                  onChange={(e) => handleSeoChange('schemaJson', e.target.value)}
                  className="w-full bg-slate-900 text-slate-100 font-mono text-[11px] rounded-[8px] p-3 outline-none border border-slate-800 leading-relaxed"
                />
              </div>
            </div>

            {/* Right Column: Unified SERP Previews & Audit Findings Surface (5 cols) */}
            <div className="lg:col-span-5 bg-white rounded-[12px] p-4 border border-slate-200 divide-y divide-slate-200">
              {/* Google SERP Preview */}
              <div className="pb-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                    <h3 className="text-sm font-semibold text-slate-900">Google SERP Simulator</h3>
                  </div>

                  <div className="flex items-center gap-1 bg-[#f4f5f8] p-1 rounded-[12px] border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSerpDevice('desktop')}
                      className={`p-1 rounded-[8px] cursor-pointer transition-colors duration-150 ease-out ${
                        serpDevice === 'desktop' ? 'bg-white text-[#00388f]' : 'text-slate-500'
                      }`}
                      title="Desktop Search Preview"
                    >
                      <Monitor className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSerpDevice('mobile')}
                      className={`p-1 rounded-[8px] cursor-pointer transition-colors duration-150 ease-out ${
                        serpDevice === 'mobile' ? 'bg-white text-[#00388f]' : 'text-slate-500'
                      }`}
                      title="Mobile Search Preview"
                    >
                      <Smartphone className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                <div
                  className={`p-3 bg-[#f4f5f8] rounded-[8px] space-y-1.5 ${
                    serpDevice === 'mobile' ? 'max-w-[340px]' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 text-[11px] text-slate-600">
                    <Globe className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                    <span className="truncate font-mono">
                      celesteholidays.ae{currentSeo?.slug === '/' ? '' : currentSeo?.slug}
                    </span>
                  </div>

                  <h4 className="text-sm font-medium text-[#00388f] leading-snug line-clamp-2">
                    {currentSeo?.metaTitle || 'Celeste Holidays Dubai – Luxury Cruises & Yacht Charters'}
                  </h4>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {currentSeo?.metaDescription ||
                      'Book 5-star Dubai Marina dinner cruises, private yacht charters, and curated excursions with Copthorne Hotel catering.'}
                  </p>

                  <div className="pt-1 flex items-center gap-2 text-[11px] text-slate-600">
                    <div className="flex items-center gap-0.5 text-[#00388f]">
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                    </div>
                    <span>4.9 (428 reviews)</span>
                    <span>·</span>
                    <span>AED 125 - 15,000</span>
                  </div>
                </div>

                <div className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>
                    Keep titles under 60 characters and descriptions between 120–160 characters to avoid truncation.
                  </span>
                </div>
              </div>

              {/* Social Card Preview */}
              <div className="py-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                    <span>Social Share Card Preview</span>
                  </h3>
                  <span className="text-[11px] text-slate-500">OpenGraph / X</span>
                </div>

                <div className="rounded-[8px] overflow-hidden border border-slate-200 bg-[#f4f5f8]">
                  <div className="h-36 w-full overflow-hidden bg-slate-200">
                    <img
                      src={
                        currentSeo?.ogImage ||
                        '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
                      }
                      alt="OpenGraph Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 border-t border-slate-200 space-y-0.5">
                    <span className="text-[11px] uppercase font-mono text-slate-500 block">
                      celesteholidays.ae
                    </span>
                    <h5 className="font-semibold text-slate-900 text-xs line-clamp-1">
                      {currentSeo?.ogTitle || currentSeo?.metaTitle}
                    </h5>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {currentSeo?.ogDescription || currentSeo?.metaDescription}
                    </p>
                  </div>
                </div>
              </div>

              {/* On-Page SEO Checklist & Health Findings */}
              <div className="pt-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                    <h3 className="text-sm font-semibold text-slate-900">
                      On-Page SEO Audit Findings
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#00388f]">
                    {currentSeo?.seoScore || 85}/100
                  </span>
                </div>

                <div className="divide-y divide-slate-200 text-xs">
                  {(currentSeo?.auditFindings || []).map((finding, idx) => (
                    <div key={idx} className="py-2.5 flex items-start gap-2.5 text-[11px]">
                      {finding.type === 'good' && (
                        <CheckCircle2
                          className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5"
                          strokeWidth={1.75}
                        />
                      )}
                      {finding.type === 'warning' && (
                        <AlertTriangle
                          className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                          strokeWidth={1.75}
                        />
                      )}
                      {finding.type === 'info' && (
                        <Info
                          className="w-4 h-4 text-slate-500 shrink-0 mt-0.5"
                          strokeWidth={1.75}
                        />
                      )}
                      <span className="leading-snug text-slate-700">{finding.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. TAB 2: WEBPAGES & CMS PAGE BUILDER */}
      {activeTab === 'webpages' && (
        <div className="space-y-6">
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900">
                  Front-End Webpages & Custom Landing Pages
                </h3>
                <p className="text-xs text-slate-500">
                  Manage core website pages and create brand-new landing pages with customizable sections
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsCreatePageModalOpen(true)}
                className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Create New Page</span>
              </button>
            </div>

            {/* Pages Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#f4f5f8] border-y border-slate-200 text-[11px] font-semibold text-slate-600">
                    <th className="py-3 px-4">Page Title & URL Slug</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">SEO Score</th>
                    <th className="py-3 px-4">Sections</th>
                    <th className="py-3 px-4">In Main Nav</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-medium text-slate-700">
                  {[
                    { id: 'home', title: 'Home Storefront', slug: '/', type: 'Core Page', sections: 'Full Storefront' },
                    { id: 'experiences', title: 'Experiences & Tours', slug: '/experiences', type: 'Core Page', sections: 'Catalog & Decks' },
                    { id: 'events', title: 'Events & Celebrations', slug: '/events', type: 'Core Page', sections: 'Private Charters' },
                    { id: 'about', title: 'About Us', slug: '/about', type: 'Core Page', sections: 'Fleet & Story' },
                    { id: 'why-us', title: 'Why Choose Us', slug: '/why-us', type: 'Core Page', sections: 'Guarantees' },
                    { id: 'contact', title: 'Contact & Pier Location', slug: '/contact', type: 'Core Page', sections: 'Dubai Harbour Slip 14' },
                    { id: 'faqs', title: 'Frequently Asked Questions', slug: '/faqs', type: 'Core Page', sections: 'Accordion FAQs' }
                  ].map((p) => {
                    const seo = pageSeoSettings[p.id];
                    return (
                      <tr key={p.id} className="hover:bg-[#f4f5f8]/60 transition-colors duration-150 ease-out">
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">{p.title}</span>
                          <span className="text-[11px] text-slate-500 font-mono">{p.slug}</span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{p.type}</td>
                        <td className="py-3 px-4">
                          <span className="font-mono font-semibold text-[#00388f]">
                            {seo?.seoScore || 90}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-600">{p.sections}</td>
                        <td className="py-3 px-4">
                          <span className="text-slate-800 font-semibold flex items-center gap-1 text-[11px]">
                            <Check className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                            <span>Active</span>
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-[#f4f5f8] text-slate-800 border border-slate-200">
                            Published
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPageId(p.id);
                              setActiveTab('seo_engine');
                            }}
                            className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-[#00388f] font-semibold text-xs cursor-pointer transition-colors duration-150 ease-out"
                          >
                            Edit SEO & SERP
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {cmsPages.map((page) => (
                    <tr key={page.id} className="hover:bg-[#f4f5f8]/60 transition-colors duration-150 ease-out">
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-900 block">{page.title}</span>
                        <span className="text-[11px] text-[#00388f] font-mono">/page/{page.slug}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">Custom Webpage</td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-[#00388f]">
                          {page.seo?.seoScore || 85}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-900 font-semibold">
                        {page.sections.length} Sections
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => updateCmsPage(page.id, { showInNav: !page.showInNav })}
                          className={`px-2.5 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer border transition-colors duration-150 ease-out ${
                            page.showInNav
                              ? 'bg-[#f4f5f8] border-[#00388f] text-[#00388f]'
                              : 'bg-white border-slate-200 text-slate-500'
                          }`}
                        >
                          {page.showInNav ? 'Visible' : 'Hidden'}
                        </button>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => updateCmsPage(page.id, { active: !page.active })}
                          className={`px-2.5 py-0.5 rounded-[4px] text-[11px] font-semibold cursor-pointer border transition-colors duration-150 ease-out ${
                            page.active
                              ? 'bg-[#f4f5f8] border-slate-200 text-slate-900'
                              : 'bg-amber-50 border-amber-200 text-amber-800'
                          }`}
                        >
                          {page.active ? 'Published' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedPageForSections(page)}
                          className="px-2.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-[11px] cursor-pointer transition-colors duration-150 ease-out"
                        >
                          Edit Sections ({page.sections.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPageId(page.id);
                            setActiveTab('seo_engine');
                          }}
                          className="px-2.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 font-semibold text-[11px] cursor-pointer transition-colors duration-150 ease-out"
                        >
                          SEO
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCmsPage(page.id)}
                          className="p-1.5 rounded-[8px] text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors duration-150 ease-out"
                          title="Delete Page"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {selectedPageForSections && (
            <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-[#00388f] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-[#00388f] block">
                    Page Sections Customizer
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">
                    Custom Sections for: {selectedPageForSections.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddSectionModalOpen(true)}
                    className="px-3.5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs rounded-[8px] flex items-center gap-1.5 cursor-pointer transition-colors duration-200 ease-out"
                  >
                    <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                    <span>Add New Section</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPageForSections(null)}
                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-[8px] hover:bg-[#f4f5f8] cursor-pointer transition-colors duration-150 ease-out"
                  >
                    <X className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-[8px]">
                {selectedPageForSections.sections.map((section, idx) => (
                  <div
                    key={section.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-[4px] bg-[#f4f5f8] border border-slate-200 text-slate-700 font-semibold flex items-center justify-center text-[11px] font-mono">
                        {idx + 1}
                      </span>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 text-sm">
                            {section.title}
                          </span>
                          <span className="text-[11px] font-mono text-[#00388f]">
                            ({section.type})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {section.type === 'hero' &&
                            `Hero headline: "${section.config.headline || section.title}"`}
                          {section.type === 'cards_grid' &&
                            `${section.config.cards?.length || 0} card features configured`}
                          {section.type === 'contact_details' &&
                            `Pier location: ${section.config.addressText || cmsContact.berthLocation}`}
                          {section.type === 'faq_accordion' &&
                            `${section.config.faqs?.length || 0} questions configured`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSection(selectedPageForSections.id, idx, 'up')}
                        className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] disabled:opacity-40 cursor-pointer transition-colors duration-150 ease-out"
                        title="Move Up"
                      >
                        <ArrowUp className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selectedPageForSections.sections.length - 1}
                        onClick={() => handleMoveSection(selectedPageForSections.id, idx, 'down')}
                        className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] disabled:opacity-40 cursor-pointer transition-colors duration-150 ease-out"
                        title="Move Down"
                      >
                        <ArrowDown className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePageSection(selectedPageForSections.id, section.id)}
                        className="p-1.5 rounded-[8px] text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors duration-150 ease-out"
                        title="Remove Section"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                ))}

                {selectedPageForSections.sections.length === 0 && (
                  <div className="p-6 text-center text-slate-500 bg-[#f4f5f8]">
                    No sections added yet. Click &quot;Add New Section&quot; above to begin.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. TAB 3: SECTIONS CUSTOMIZER */}
      {activeTab === 'sections_customizer' && (
        <div className="space-y-6">
          {/* Sub-Section 1: Header Navigation Menu */}
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Menu className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Header Navigation Menu Links</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Reorder menu links, add new custom links, and toggle visibility
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddNavLinkModalOpen(true)}
                className="px-3.5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs rounded-[8px] flex items-center gap-1.5 cursor-pointer transition-colors duration-200 ease-out"
              >
                <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Add Navigation Link</span>
              </button>
            </div>

            <div className="divide-y divide-slate-200">
              {headerNavigation.map((item, idx) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400 font-mono text-[11px] w-5">#{idx + 1}</span>
                    <div className="space-y-0.5">
                      <span className="font-semibold text-slate-900 text-sm block">{item.label}</span>
                      <span className="text-[11px] text-slate-500 block font-mono">
                        Route: {item.route}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const updated = headerNavigation.map((it) =>
                          it.id === item.id ? { ...it, visible: !it.visible } : it
                        );
                        updateHeaderNavigation(updated);
                      }}
                      className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold cursor-pointer border transition-colors duration-150 ease-out ${
                        item.visible
                          ? 'bg-[#f4f5f8] border-[#00388f] text-[#00388f]'
                          : 'bg-white border-slate-200 text-slate-500'
                      }`}
                    >
                      {item.visible ? 'Visible' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveNavItem(idx, 'up')}
                      className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] disabled:opacity-40 cursor-pointer transition-colors duration-150 ease-out"
                    >
                      <ArrowUp className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === headerNavigation.length - 1}
                      onClick={() => handleMoveNavItem(idx, 'down')}
                      className="p-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] disabled:opacity-40 cursor-pointer transition-colors duration-150 ease-out"
                    >
                      <ArrowDown className="w-4 h-4 text-slate-600" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sub-Section 2: Top Announcement Banner */}
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Storefront Top Announcement Banner</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Display special promotion alerts or seasonal announcements
                </p>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={announcementBanner.enabled}
                  onChange={(e) => updateAnnouncementBanner({ enabled: e.target.checked })}
                  className="rounded accent-[#00388f]"
                />
                <span>Banner Active</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="md:col-span-2 space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Banner Text Announcement
                </label>
                <input
                  type="text"
                  value={announcementBanner.text}
                  onChange={(e) => updateAnnouncementBanner({ text: e.target.value })}
                  placeholder="e.g. Save 15% with promo code CELESTE2026..."
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">Label Text</label>
                <input
                  type="text"
                  value={announcementBanner.badge}
                  onChange={(e) => updateAnnouncementBanner({ badge: e.target.value })}
                  placeholder="e.g. Special Offer"
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  CTA Button Text & Target Route
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={announcementBanner.linkText}
                    onChange={(e) => updateAnnouncementBanner({ linkText: e.target.value })}
                    placeholder="Book Direct"
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f]"
                  />
                  <input
                    type="text"
                    value={announcementBanner.linkRoute}
                    onChange={(e) => updateAnnouncementBanner({ linkRoute: e.target.value })}
                    placeholder="experiences"
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-1 space-y-1">
              <span className="text-[11px] font-semibold text-slate-500 block">Live Preview</span>
              <div
                className="py-2.5 px-4 rounded-[8px] flex items-center justify-between text-xs font-semibold"
                style={{
                  backgroundColor: '#00388f',
                  color: '#ffffff'
                }}
              >
                <div className="flex items-center gap-2 truncate">
                  {announcementBanner.badge && (
                    <span className="opacity-85">[{announcementBanner.badge}]</span>
                  )}
                  <span className="truncate">{announcementBanner.text}</span>
                </div>
                <span className="underline ml-3 whitespace-nowrap">
                  {announcementBanner.linkText} →
                </span>
              </div>
            </div>
          </div>

          {/* Sub-Section 3: Hero Slider Slides */}
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Front-End Hero Slider Carousel</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Customize the home page carousel imagery, headlines, and descriptions
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddSlideModalOpen(true)}
                className="px-3.5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold text-xs rounded-[8px] flex items-center gap-1.5 cursor-pointer transition-colors duration-200 ease-out"
              >
                <Plus className="w-4 h-4 text-white" strokeWidth={1.75} />
                <span>Add New Slide</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 border border-slate-200 rounded-[8px]">
              {heroSlides.map((slide, idx) => (
                <div key={slide.id} className="p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-3">
                    <div className="h-36 w-full overflow-hidden rounded-[8px] bg-[#f4f5f8] relative">
                      <img
                        src={slide.image}
                        alt={slide.title}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-white text-slate-900">
                        Slide #{idx + 1}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <span className="text-[11px] font-semibold text-[#00388f] block truncate">
                        {slide.badge}
                      </span>
                      <h4 className="font-semibold text-slate-900 text-sm leading-snug line-clamp-1">
                        {slide.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {slide.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setEditingSlide(slide)}
                      className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-[#00388f] font-semibold text-xs cursor-pointer transition-colors duration-150 ease-out"
                    >
                      Edit Slide Content
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateHeroSlides(heroSlides.filter((s) => s.id !== slide.id));
                      }}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-[8px] cursor-pointer transition-colors duration-150 ease-out"
                      title="Delete Slide"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sub-Section 4: Pier & Contact Location Details */}
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="border-b border-slate-200 pb-3 space-y-0.5">
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                <span>Dubai Harbour Pier & Global Contact Details</span>
              </h3>
              <p className="text-xs text-slate-500">
                Synchronized across the front-end contact page, footer, and Schema.org LocalBusiness data
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Support Telephone
                </label>
                <input
                  type="text"
                  value={cmsContact.supportPhone}
                  onChange={(e) => updateCmsContact({ supportPhone: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Reservations Email
                </label>
                <input
                  type="email"
                  value={cmsContact.supportEmail}
                  onChange={(e) => updateCmsContact({ supportEmail: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  WhatsApp Hotline
                </label>
                <input
                  type="text"
                  value={cmsContact.whatsappNumber}
                  onChange={(e) => updateCmsContact({ whatsappNumber: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Marina Berth Address (Dubai Harbour Gate 1)
                </label>
                <input
                  type="text"
                  value={cmsContact.berthLocation}
                  onChange={(e) => updateCmsContact({ berthLocation: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Operating Hours
                </label>
                <input
                  type="text"
                  value={cmsContact.openingHours}
                  onChange={(e) => updateCmsContact({ openingHours: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB 4: SITEMAP & ROBOTS.TXT */}
      {activeTab === 'sitemap_robots' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Dynamic XML Sitemap</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Standard protocol for Google Search Console and Bing Webmaster indexing
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(generateSitemapXml(), 'sitemap')}
                className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] font-semibold text-xs text-[#00388f] cursor-pointer flex items-center gap-1.5 transition-colors duration-150 ease-out"
              >
                {copiedKey === 'sitemap' ? (
                  <Check className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.75} />
                )}
                <span>{copiedKey === 'sitemap' ? 'Copied XML' : 'Copy Sitemap'}</span>
              </button>
            </div>

            <textarea
              readOnly
              rows={16}
              value={generateSitemapXml()}
              className="w-full bg-slate-900 text-slate-100 font-mono text-[11px] rounded-[8px] p-3 outline-none border border-slate-800 leading-relaxed select-all"
            />
          </div>

          <div className="bg-white rounded-[12px] p-4 sm:p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="space-y-0.5">
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                  <span>Robots.txt Crawl Directives</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Instructs crawlers on allowed public routes and protects backend directories
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(generateRobotsTxt(), 'robots')}
                className="px-3 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] font-semibold text-xs text-[#00388f] cursor-pointer flex items-center gap-1.5 transition-colors duration-150 ease-out"
              >
                {copiedKey === 'robots' ? (
                  <Check className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.75} />
                )}
                <span>{copiedKey === 'robots' ? 'Copied Robots' : 'Copy Robots.txt'}</span>
              </button>
            </div>

            <textarea
              readOnly
              rows={16}
              value={generateRobotsTxt()}
              className="w-full bg-slate-900 text-slate-100 font-mono text-[11px] rounded-[8px] p-3 outline-none border border-slate-800 leading-relaxed select-all"
            />
          </div>
        </div>
      )}

      {/* MODAL: CREATE NEW WEBPAGE */}
      {isCreatePageModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-slate-200 max-w-md w-full p-4 sm:p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Create New Website Page</h3>
              <button
                type="button"
                onClick={() => setIsCreatePageModalOpen(false)}
                className="text-slate-400 hover:text-slate-900 cursor-pointer p-1 rounded-[8px] hover:bg-[#f4f5f8]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreatePageSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Page Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Yacht Charters & Island Transfers"
                  value={newPageTitle}
                  onChange={(e) => {
                    setNewPageTitle(e.target.value);
                    if (!newPageSlug) {
                      setNewPageSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/(^-|-$)/g, '')
                      );
                    }
                  }}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  URL Slug (/page/*) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="vip-yacht-charters"
                  value={newPageSlug}
                  onChange={(e) => setNewPageSlug(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={newPageShowInNav}
                    onChange={(e) => setNewPageShowInNav(e.target.checked)}
                    className="rounded accent-[#00388f]"
                  />
                  <span>Show in Top Header Navigation Menu</span>
                </label>

                {newPageShowInNav && (
                  <input
                    type="text"
                    placeholder="Short Nav Label (e.g. VIP Yachts)"
                    value={newPageNavLabel}
                    onChange={(e) => setNewPageNavLabel(e.target.value)}
                    className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f]"
                  />
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatePageModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] cursor-pointer transition-colors duration-200 ease-out"
                >
                  Create Page
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD SECTION TO CUSTOM PAGE */}
      {isAddSectionModalOpen && selectedPageForSections && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-slate-200 max-w-md w-full p-4 sm:p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Add Section to {selectedPageForSections.title}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddSectionModalOpen(false)}
                className="text-slate-400 hover:text-slate-900 cursor-pointer p-1 rounded-[8px] hover:bg-[#f4f5f8]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleAddSectionSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Section Type *
                </label>
                <select
                  value={newSectionType}
                  onChange={(e) => setNewSectionType(e.target.value as CmsSectionType)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] cursor-pointer"
                >
                  <option value="hero">Hero Banner (Headline, Image, CTA)</option>
                  <option value="cards_grid">Cards Grid (Features, Services, Fleet)</option>
                  <option value="contact_details">Contact & Pier Details (Dubai Harbour)</option>
                  <option value="faq_accordion">FAQ Accordion (Expandable Q&A)</option>
                  <option value="banners">Promotional Banner Callout</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Section Headline / Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Luxury Fleet Highlights & Inclusions"
                  value={newSectionTitle}
                  onChange={(e) => setNewSectionTitle(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddSectionModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] cursor-pointer transition-colors duration-200 ease-out"
                >
                  Add Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD NAVIGATION LINK */}
      {isAddNavLinkModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-slate-200 max-w-md w-full p-4 sm:p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Add Header Navigation Link</h3>
              <button
                type="button"
                onClick={() => setIsAddNavLinkModalOpen(false)}
                className="text-slate-400 hover:text-slate-900 cursor-pointer p-1 rounded-[8px] hover:bg-[#f4f5f8]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleAddNavSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Menu Label *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Charters"
                  value={newNavLabel}
                  onChange={(e) => setNewNavLabel(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Target Route / URL *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. experiences, events, or page/private-yacht-charters"
                  value={newNavRoute}
                  onChange={(e) => setNewNavRoute(e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddNavLinkModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] cursor-pointer transition-colors duration-200 ease-out"
                >
                  Save Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT HERO SLIDE */}
      {editingSlide && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-slate-200 max-w-xl w-full p-4 sm:p-6 text-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Edit Hero Slide: {editingSlide.title}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSlide(null)}
                className="text-slate-400 hover:text-slate-900 cursor-pointer p-1 rounded-[8px] hover:bg-[#f4f5f8]"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Headline Title *
                </label>
                <input
                  type="text"
                  value={editingSlide.title}
                  onChange={(e) => setEditingSlide({ ...editingSlide, title: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">Subtitle</label>
                <input
                  type="text"
                  value={editingSlide.subtitle}
                  onChange={(e) => setEditingSlide({ ...editingSlide, subtitle: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Top Label Text
                </label>
                <input
                  type="text"
                  value={editingSlide.badge}
                  onChange={(e) => setEditingSlide({ ...editingSlide, badge: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Slide Description
                </label>
                <textarea
                  rows={3}
                  value={editingSlide.description}
                  onChange={(e) => setEditingSlide({ ...editingSlide, description: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#00388f] focus:bg-white resize-none leading-relaxed transition-colors duration-150 ease-out"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-slate-700 text-[11px]">
                  Background High-Res Image URL
                </label>
                <input
                  type="url"
                  value={editingSlide.image}
                  onChange={(e) => setEditingSlide({ ...editingSlide, image: e.target.value })}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 font-mono outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-150 ease-out"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingSlide(null)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = heroSlides.map((s) =>
                      s.id === editingSlide.id ? editingSlide : s
                    );
                    updateHeroSlides(updated);
                    notifySuccess(`Hero slide "${editingSlide.title}" saved.`, 'Hero Slider Updated');
                    setEditingSlide(null);
                  }}
                  className="px-4 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] cursor-pointer transition-colors duration-200 ease-out"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
