import React, { useState, useMemo } from 'react';
import {
  Search,
  Globe,
  Share2,
  Check,
  Copy,
  ExternalLink,
  RotateCcw,
  Compass,
  Image as ImageIcon,
  Tag,
  Monitor,
  Smartphone,
  Eye,
  Link2,
  Bot,
  MessageSquare,
  Star,
  SlidersHorizontal
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { PageSeoSettings } from '../../../types';

export const DynamicMetaTagsModule: React.FC = () => {
  const {
    products,
    productSeoSettings,
    updateProductSeo,
    getProductSeo,
    pageSeoSettings,
    updatePageSeo,
    cmsPages
  } = useCeleste();

  const { notifySuccess, notifyInfo, confirm } = useNotification();
  const [scope, setScope] = useState<'products' | 'pages'>('products');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => products[0]?.id || 'prod-sunset-marina'
  );
  const [selectedPageId, setSelectedPageId] = useState<string>('home');
  const [previewTab, setPreviewTab] = useState<'google' | 'facebook' | 'twitter' | 'code'>('google');
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [isCopied, setIsCopied] = useState(false);

  const availablePages = useMemo(() => {
    const staticPages = [
      { id: 'home', title: 'Home / Main Storefront', slug: '/' },
      { id: 'experiences', title: 'Experiences & Catalog', slug: '/experiences' },
      { id: 'events', title: 'Private Celebrations & Events', slug: '/events' },
      { id: 'holiday-homes', title: 'Holiday Homes & Hotel Rooms', slug: '/holiday-homes' },
      { id: 'about', title: 'About Us / Heritage', slug: '/about' },
      { id: 'why-us', title: 'Why Choose Celeste', slug: '/why-us' },
      { id: 'contact', title: 'Contact & Berth Slip 14', slug: '/contact' },
      { id: 'faqs', title: 'Guest FAQs & Help Center', slug: '/faqs' }
    ];

    const dynamicPages = cmsPages.map((p) => ({
      id: `page-${p.slug}`,
      title: p.title,
      slug: `/page/${p.slug}`
    }));

    return [...staticPages, ...dynamicPages];
  }, [cmsPages]);

  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase().trim();
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return availablePages;
    const q = searchQuery.toLowerCase().trim();
    return availablePages.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }, [availablePages, searchQuery]);

  const currentProduct = products.find((p) => p.id === selectedProductId) || products[0];
  const activeSeo: PageSeoSettings = useMemo(() => {
    if (scope === 'products') {
      return getProductSeo(currentProduct?.id || selectedProductId);
    }
    return pageSeoSettings[selectedPageId] || pageSeoSettings['home'];
  }, [scope, selectedProductId, currentProduct, getProductSeo, productSeoSettings, pageSeoSettings, selectedPageId]);

  const handleUpdate = (field: keyof PageSeoSettings, val: unknown) => {
    if (scope === 'products') {
      if (currentProduct) {
        updateProductSeo(currentProduct.id, { [field]: val });
      }
    } else {
      updatePageSeo(selectedPageId, { [field]: val });
    }
  };

  const resolveTokens = (str: string): string => {
    if (!str) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://celesteholidays.ae';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : 'celesteholidays.ae';
    const slug = activeSeo.slug || '';
    return str
      .replace(/\{origin\}/g, origin)
      .replace(/\{domain\}/g, hostname)
      .replace(/\{slug\}/g, slug.startsWith('/') ? slug : `/${slug}`)
      .replace(/\{id\}/g, scope === 'products' ? currentProduct?.id || '' : selectedPageId)
      .replace(/\{product_title\}/g, activeSeo.pageTitle)
      .replace(/\{page_title\}/g, activeSeo.pageTitle);
  };

  const handleInsertToken = (
    token: string,
    targetField: 'canonicalUrl' | 'metaTitle' | 'metaDescription' | 'ogTitle'
  ) => {
    const currentVal = (activeSeo[targetField] as string) || '';
    handleUpdate(targetField, `${currentVal} ${token}`.trim());
  };

  const applyRecommendedSeo = () => {
    if (scope === 'products' && currentProduct) {
      const lowestPrice = currentProduct.packages?.[0]?.pricing?.adult || 150;
      const domain = 'https://celesteholidays.ae';
      const canonical = `${domain}/product/${currentProduct.id}`;
      const title = `${currentProduct.title} | Luxury Yacht Tour Dubai Marina`;
      const description = currentProduct.shortDescription
        ? currentProduct.shortDescription.slice(0, 155)
        : `Book the ${currentProduct.title} in Dubai. Luxury yacht charter with 5-star service, certified crew, and transparent pricing from AED ${lowestPrice}.`;

      updateProductSeo(currentProduct.id, {
        canonicalUrl: canonical,
        robotsDirectives: 'index, follow',
        metaTitle: title,
        metaDescription: description,
        ogTitle: title,
        ogDescription: description,
        ogImage:
          currentProduct.heroImage ||
          '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        ogType: 'product',
        twitterCard: 'summary_large_image',
        twitterTitle: title,
        twitterDescription: description,
        twitterImage:
          currentProduct.heroImage ||
          '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
        focusKeywords: [
          currentProduct.title.toLowerCase(),
          currentProduct.category.toLowerCase(),
          'dubai yacht tour',
          'dubai marina cruise'
        ]
      });
    } else {
      const pageInfo = availablePages.find((p) => p.id === selectedPageId);
      const title = `${pageInfo?.title || selectedPageId} | Celeste Holidays Dubai`;
      const desc = `Explore ${pageInfo?.title || selectedPageId} with Celeste Holidays Dubai. Bespoke luxury yacht charters, dinner cruises, and 5-star maritime events.`;
      const canonical = `https://celesteholidays.ae${pageInfo?.slug || '/'}`;

      updatePageSeo(selectedPageId, {
        canonicalUrl: canonical,
        robotsDirectives: 'index, follow',
        metaTitle: title,
        metaDescription: desc,
        ogTitle: title,
        ogDescription: desc,
        ogType: 'website',
        twitterCard: 'summary_large_image',
        twitterTitle: title,
        twitterDescription: desc
      });
    }
  };

  const handleAutoOptimize = () => {
    applyRecommendedSeo();
    notifySuccess('Recommended meta, OpenGraph, and Twitter tags applied.', 'SEO Auto-Filled');
  };

  const handleResetDefault = async () => {
    const ok = await confirm({
      title: 'Reset dynamic SEO tags?',
      message: 'Restore recommended canonical, OpenGraph, and Twitter meta tags for this entity?',
      confirmLabel: 'Reset Tags',
      cancelLabel: 'Keep Current',
      severity: 'warning'
    });
    if (ok) {
      applyRecommendedSeo();
      notifyInfo('Tags reset to recommended defaults.', 'SEO Tags Reset');
    }
  };

  const generatedHeadCode = useMemo(() => {
    const resolvedCanonical = resolveTokens(activeSeo.canonicalUrl || 'https://celesteholidays.ae');
    const resolvedTitle = resolveTokens(activeSeo.metaTitle || activeSeo.pageTitle);
    const resolvedDesc = resolveTokens(activeSeo.metaDescription || '');
    const resolvedRobots = activeSeo.robotsDirectives || 'index, follow';
    const ogImg = activeSeo.ogImage || '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg';
    const twCard = activeSeo.twitterCard || 'summary_large_image';
    const twImg = activeSeo.twitterImage || ogImg;
    const keywords = (activeSeo.focusKeywords || []).join(', ');

    return `<!-- Dynamic Meta-Tags for "${activeSeo.pageTitle}" -->
<title>${resolvedTitle}</title>
<link rel="canonical" href="${resolvedCanonical}" />
<meta name="description" content="${resolvedDesc}" />
<meta name="robots" content="${resolvedRobots}" />
${keywords ? `<meta name="keywords" content="${keywords}" />\n` : ''}<meta property="og:title" content="${resolveTokens(activeSeo.ogTitle || resolvedTitle)}" />
<meta property="og:description" content="${resolveTokens(activeSeo.ogDescription || resolvedDesc)}" />
<meta property="og:type" content="${activeSeo.ogType || (scope === 'products' ? 'product' : 'website')}" />
<meta property="og:url" content="${resolvedCanonical}" />
<meta property="og:image" content="${ogImg}" />
<meta property="og:site_name" content="Celeste Holidays Dubai" />
<meta name="twitter:card" content="${twCard}" />
<meta name="twitter:title" content="${resolveTokens(activeSeo.twitterTitle || resolvedTitle)}" />
<meta name="twitter:description" content="${resolveTokens(activeSeo.twitterDescription || resolvedDesc)}" />
<meta name="twitter:image" content="${twImg}" />
${
  activeSeo.schemaJson
    ? `<script type="application/ld+json">
${activeSeo.schemaJson}
</script>`
    : ''
}`.trim();
  }, [activeSeo, scope]);

  const handleCopyHeadCode = () => {
    navigator.clipboard.writeText(generatedHeadCode);
    setIsCopied(true);
    notifyInfo('Dynamic <head> HTML snippet copied to clipboard.', 'Head Markup Copied');
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-6 text-xs text-slate-900">
      {/* SECTION 1: Scope & Target Selector Surface (Outer 24px - Padding 16px = Inner 8px) */}
      <section className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-4">
        {/* Top Row: Title + Primary Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#00388f] font-semibold">
              <SlidersHorizontal className="w-4 h-4 shrink-0" strokeWidth={1.75} />
              <span>Dynamic Head Meta-Tag Engine</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
              Canonical, Robots, OpenGraph & Twitter Cards
            </h2>
            <p className="text-xs text-slate-600 max-w-2xl">
              Configure dynamic document head tags per product or page. Updates apply immediately to the live DOM head.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAutoOptimize}
              className="px-3.5 py-2 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] transition-colors duration-200 ease-out flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={1.75} />
              <span>Auto-Fill Recommended</span>
            </button>

            <button
              type="button"
              onClick={handleResetDefault}
              className="p-2 border border-slate-200 bg-white hover:bg-[#f4f5f8] text-slate-700 rounded-[8px] transition-colors duration-200 ease-out cursor-pointer"
              title="Reset to default"
            >
              <RotateCcw className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Scope Switcher + Search Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Segmented Control: Outer 12px - p-1 (4px) = Inner 8px */}
          <div className="inline-flex items-center p-1 bg-[#f4f5f8] rounded-[12px] border border-slate-200">
            <button
              type="button"
              onClick={() => setScope('products')}
              className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors duration-200 ease-out cursor-pointer flex items-center gap-2 ${
                scope === 'products'
                  ? 'bg-white text-[#00388f] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Compass className="w-4 h-4" strokeWidth={1.75} />
              <span>Products ({products.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setScope('pages')}
              className={`px-3 py-1.5 rounded-[8px] font-semibold transition-colors duration-200 ease-out cursor-pointer flex items-center gap-2 ${
                scope === 'pages'
                  ? 'bg-white text-[#00388f] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Globe className="w-4 h-4" strokeWidth={1.75} />
              <span>Pages ({availablePages.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search
                className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Filter ${scope}...`}
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
              />
            </div>

            <a
              href={scope === 'products' ? `#/product/${currentProduct?.id}` : `#${activeSeo.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 font-semibold text-[#00388f] hover:underline shrink-0"
            >
              <span>Open Live Route</span>
              <ExternalLink className="w-4 h-4" strokeWidth={1.75} />
            </a>
          </div>
        </div>

        {/* Item Selector Strip (Dividers, no nested card borders) */}
        <div className="pt-3 border-t border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <Tag className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <span className="font-semibold text-slate-700">
              Target {scope === 'products' ? 'Product' : 'Page'}:
            </span>
          </div>

          <div className="flex items-stretch divide-x divide-slate-200 overflow-x-auto border border-slate-200 rounded-[8px] bg-[#f4f5f8]">
            {scope === 'products'
              ? filteredProducts.map((p) => {
                  const isSelected = p.id === (currentProduct?.id || selectedProductId);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedProductId(p.id)}
                      className={`px-3 py-2 text-left transition-colors duration-200 ease-out shrink-0 cursor-pointer flex items-center gap-2.5 min-w-[200px] max-w-[240px] ${
                        isSelected
                          ? 'bg-white text-[#00388f]'
                          : 'bg-transparent text-slate-700 hover:bg-white/60'
                      }`}
                    >
                      <img
                        src={p.heroImage}
                        alt={p.title}
                        className="w-7 h-7 rounded-[4px] object-cover shrink-0 bg-slate-200"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <span className="font-semibold text-xs truncate block text-slate-900">
                          {p.title}
                        </span>
                        <span className="text-[11px] text-slate-500 block truncate">
                          {p.category}
                        </span>
                      </div>
                    </button>
                  );
                })
              : filteredPages.map((page) => {
                  const isSelected = page.id === selectedPageId;
                  return (
                    <button
                      key={page.id}
                      type="button"
                      onClick={() => setSelectedPageId(page.id)}
                      className={`px-3.5 py-2 text-left transition-colors duration-200 ease-out shrink-0 cursor-pointer flex items-center gap-2 ${
                        isSelected
                          ? 'bg-white text-[#00388f]'
                          : 'bg-transparent text-slate-700 hover:bg-white/60'
                      }`}
                    >
                      <Globe
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#00388f]' : 'text-slate-400'
                        }`}
                        strokeWidth={1.75}
                      />
                      <div className="space-y-0.5">
                        <span className="font-semibold text-xs text-slate-900 block whitespace-nowrap">
                          {page.title}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          {page.slug}
                        </span>
                      </div>
                    </button>
                  );
                })}
          </div>
        </div>
      </section>

      {/* SECTION 2: Two-Column Workspace (24px gap) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Single Unified Meta-Tag Configuration Surface (Divided by 1px lines) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-[12px] p-4 divide-y divide-slate-200">
          {/* 1. Canonical URL Tag */}
          <div className="pb-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <Link2 className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="space-y-0.5">
                <h3 className="font-semibold text-sm text-slate-900">
                  1. Canonical URL (&lt;link rel=&quot;canonical&quot;&gt;)
                </h3>
                <p className="text-xs text-slate-500">
                  Designates the authoritative URL for search crawlers to prevent duplicate indexing.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700">
                Canonical Target URL
              </label>
              <input
                type="text"
                value={activeSeo.canonicalUrl}
                onChange={(e) => handleUpdate('canonicalUrl', e.target.value)}
                placeholder="https://celesteholidays.ae/product/{id}"
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-slate-500">Insert dynamic token:</span>
              {['{origin}', '{slug}', '{id}', '{domain}'].map((token) => (
                <button
                  key={token}
                  type="button"
                  onClick={() => handleInsertToken(token, 'canonicalUrl')}
                  className="px-2 py-1 rounded-[8px] bg-[#f4f5f8] hover:bg-slate-200 text-slate-800 border border-slate-200 text-[11px] font-mono cursor-pointer transition-colors duration-150 ease-out"
                >
                  +{token}
                </button>
              ))}
            </div>

            <div className="bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 font-mono text-[11px] text-slate-800 overflow-x-auto">
              &lt;link rel=&quot;canonical&quot; href=&quot;{resolveTokens(activeSeo.canonicalUrl || '')}&quot; /&gt;
            </div>
          </div>

          {/* 2. Robots Directives */}
          <div className="py-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <Bot className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="space-y-0.5">
                <h3 className="font-semibold text-sm text-slate-900">
                  2. Robots Directives (&lt;meta name=&quot;robots&quot;&gt;)
                </h3>
                <p className="text-xs text-slate-500">
                  Controls whether search engine bots index the page and follow outbound links.
                </p>
              </div>
            </div>

            {/* Single unified list with 1px dividers (no cards inside cards) */}
            <div className="border border-slate-200 rounded-[8px] divide-y divide-slate-200 overflow-hidden">
              {[
                {
                  val: 'index, follow',
                  label: 'index, follow',
                  desc: 'Allow indexing and link crawling'
                },
                {
                  val: 'noindex, follow',
                  label: 'noindex, follow',
                  desc: 'Exclude from search results, follow internal links'
                },
                {
                  val: 'index, nofollow',
                  label: 'index, nofollow',
                  desc: 'Index page in search, do not follow links'
                },
                {
                  val: 'noindex, nofollow',
                  label: 'noindex, nofollow',
                  desc: 'Exclude page and links from all search crawlers'
                },
                {
                  val: 'index, follow, max-snippet:-1, max-image-preview:large',
                  label: 'index, follow, max-image-preview:large',
                  desc: 'Enable full text snippets and large image previews'
                }
              ].map((opt) => {
                const isSelected = activeSeo.robotsDirectives === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => handleUpdate('robotsDirectives', opt.val)}
                    className={`w-full px-3 py-2.5 text-left transition-colors duration-150 ease-out cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-[#f4f5f8]' : 'bg-white hover:bg-[#f4f5f8]/60'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <span
                        className={`font-mono text-xs font-semibold block ${
                          isSelected ? 'text-[#00388f]' : 'text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </span>
                      <span className="text-[11px] text-slate-500 block">{opt.desc}</span>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700">
                Custom Robots Directive Value
              </label>
              <input
                type="text"
                value={activeSeo.robotsDirectives}
                onChange={(e) => handleUpdate('robotsDirectives', e.target.value)}
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
              />
            </div>
          </div>

          {/* 3. OpenGraph Social Sharing Card */}
          <div className="py-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <ImageIcon className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="space-y-0.5">
                <h3 className="font-semibold text-sm text-slate-900">
                  3. OpenGraph Social Tags (og:image, og:title, og:description)
                </h3>
                <p className="text-xs text-slate-500">
                  Controls rich link previews on Facebook, LinkedIn, WhatsApp, and Slack.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700">
                OpenGraph Image URL (og:image)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={activeSeo.ogImage}
                  onChange={(e) => handleUpdate('ogImage', e.target.value)}
                  placeholder="/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg"
                  className="flex-1 bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
                />
                {scope === 'products' && currentProduct && (
                  <button
                    type="button"
                    onClick={() => handleUpdate('ogImage', currentProduct.heroImage)}
                    className="px-3 py-2 bg-[#f4f5f8] hover:bg-slate-200 border border-slate-200 rounded-[8px] font-semibold text-slate-800 text-xs shrink-0 cursor-pointer transition-colors duration-150 ease-out"
                  >
                    Use Hero Photo
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <div className="w-24 h-14 rounded-[8px] overflow-hidden bg-[#f4f5f8] shrink-0 border border-slate-200">
                <img
                  src={activeSeo.ogImage}
                  alt="og:image preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              </div>
              <div className="space-y-0.5 text-[11px] text-slate-600">
                <span className="font-semibold text-slate-900 block">
                  Target ratio: 1200 x 630 px (1.91:1)
                </span>
                <span className="block text-slate-500">
                  Prevents aspect-ratio cropping when shared on mobile messaging apps.
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-slate-700">
                  OpenGraph Title (og:title)
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {(activeSeo.ogTitle || '').length} / 70
                </span>
              </div>
              <input
                type="text"
                value={activeSeo.ogTitle}
                onChange={(e) => handleUpdate('ogTitle', e.target.value)}
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-slate-700">
                  OpenGraph Description (og:description)
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {(activeSeo.ogDescription || '').length} / 160
                </span>
              </div>
              <textarea
                rows={2}
                value={activeSeo.ogDescription}
                onChange={(e) => handleUpdate('ogDescription', e.target.value)}
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white resize-none transition-colors duration-200 ease-out"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  OpenGraph Type (og:type)
                </label>
                <select
                  value={activeSeo.ogType}
                  onChange={(e) => handleUpdate('ogType', e.target.value)}
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#00388f]"
                >
                  <option value="product">product</option>
                  <option value="website">website</option>
                  <option value="article">article</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Site Name (og:site_name)
                </label>
                <input
                  type="text"
                  disabled
                  value="Celeste Holidays Dubai"
                  className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs text-slate-500 cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* 4. Twitter / X Card Meta */}
          <div className="pt-5 space-y-3">
            <div className="flex items-start gap-2.5">
              <MessageSquare className="w-4 h-4 text-[#00388f] shrink-0 mt-0.5" strokeWidth={1.75} />
              <div className="space-y-0.5">
                <h3 className="font-semibold text-sm text-slate-900">
                  4. Twitter / X Card Meta (twitter:card, twitter:image)
                </h3>
                <p className="text-xs text-slate-500">
                  Defines the visual summary card layout when shared on X (Twitter).
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-slate-700">
                Card Format (twitter:card)
              </label>
              <div className="border border-slate-200 rounded-[8px] divide-y divide-slate-200 overflow-hidden">
                {[
                  {
                    id: 'summary_large_image',
                    title: 'summary_large_image',
                    desc: 'Full-width image preview above title and description'
                  },
                  {
                    id: 'summary',
                    title: 'summary',
                    desc: 'Compact square thumbnail beside title and description'
                  }
                ].map((opt) => {
                  const isSelected = activeSeo.twitterCard === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleUpdate('twitterCard', opt.id)}
                      className={`w-full px-3 py-2.5 text-left transition-colors duration-150 ease-out cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected ? 'bg-[#f4f5f8]' : 'bg-white hover:bg-[#f4f5f8]/60'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span
                          className={`font-mono text-xs font-semibold block ${
                            isSelected ? 'text-[#00388f]' : 'text-slate-900'
                          }`}
                        >
                          {opt.title}
                        </span>
                        <span className="text-[11px] text-slate-500 block">{opt.desc}</span>
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#00388f] shrink-0" strokeWidth={1.75} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-[11px] font-semibold text-slate-700">
                  Twitter Image URL (twitter:image)
                </label>
                <button
                  type="button"
                  onClick={() => handleUpdate('twitterImage', activeSeo.ogImage)}
                  className="text-[11px] text-[#00388f] font-semibold hover:underline cursor-pointer"
                >
                  Match og:image
                </button>
              </div>
              <input
                type="text"
                value={activeSeo.twitterImage || activeSeo.ogImage}
                onChange={(e) => handleUpdate('twitterImage', e.target.value)}
                className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors duration-200 ease-out"
              />
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Unified Live Preview & Head Inspector Surface (Outer 24px - Padding 16px = Inner 8px) */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-[12px] p-4 space-y-5 lg:sticky lg:top-20">
          {/* Header & Platform Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <h3 className="font-semibold text-sm text-slate-900">Live Preview</h3>
            </div>

            <div className="inline-flex items-center p-1 bg-[#f4f5f8] rounded-[12px] border border-slate-200 text-[11px]">
              {(['google', 'facebook', 'twitter', 'code'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPreviewTab(tab)}
                  className={`px-2.5 py-1 rounded-[8px] font-semibold transition-colors duration-150 ease-out cursor-pointer ${
                    previewTab === tab
                      ? 'bg-[#00388f] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'google'
                    ? 'Google'
                    : tab === 'facebook'
                    ? 'OpenGraph'
                    : tab === 'twitter'
                    ? 'Twitter'
                    : '<head>'}
                </button>
              ))}
            </div>
          </div>

          {/* Preview Body */}
          <div>
            {previewTab === 'google' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Search Engine Snippet</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setSerpDevice('desktop')}
                      className={`p-1 rounded-[8px] transition-colors duration-150 ease-out cursor-pointer ${
                        serpDevice === 'desktop'
                          ? 'bg-[#f4f5f8] text-[#00388f]'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                      aria-label="Desktop preview"
                    >
                      <Monitor className="w-4 h-4" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSerpDevice('mobile')}
                      className={`p-1 rounded-[8px] transition-colors duration-150 ease-out cursor-pointer ${
                        serpDevice === 'mobile'
                          ? 'bg-[#f4f5f8] text-[#00388f]'
                          : 'text-slate-400 hover:text-slate-700'
                      }`}
                      aria-label="Mobile preview"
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
                      celesteholidays.ae{activeSeo.slug === '/' ? '' : activeSeo.slug}
                    </span>
                  </div>

                  <h4 className="text-sm font-medium text-[#00388f] leading-snug line-clamp-1">
                    {resolveTokens(activeSeo.metaTitle || activeSeo.pageTitle)}
                  </h4>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {resolveTokens(
                      activeSeo.metaDescription || 'Experience luxury Dubai Marina yacht charters.'
                    )}
                  </p>

                  <div className="pt-1 flex items-center gap-2 text-[11px] text-slate-600">
                    <div className="flex items-center gap-0.5 text-[#00388f]">
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                      <Star className="w-3.5 h-3.5 fill-[#00388f]" strokeWidth={1.75} />
                    </div>
                    <span>4.9 (48) · AED 165+</span>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'facebook' && (
              <div className="space-y-2">
                <span className="text-[11px] text-slate-500 block">
                  OpenGraph Share Card
                </span>
                <div className="border border-slate-200 rounded-[8px] overflow-hidden bg-[#f4f5f8]">
                  <div className="h-44 w-full bg-slate-200 overflow-hidden">
                    <img
                      src={activeSeo.ogImage}
                      alt="OG Card"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="p-3 border-t border-slate-200 space-y-0.5">
                    <span className="text-[11px] uppercase font-mono text-slate-500 block">
                      celesteholidays.ae
                    </span>
                    <h5 className="font-semibold text-xs text-slate-900 line-clamp-1">
                      {resolveTokens(activeSeo.ogTitle || activeSeo.metaTitle)}
                    </h5>
                    <p className="text-[11px] text-slate-600 line-clamp-2">
                      {resolveTokens(activeSeo.ogDescription || activeSeo.metaDescription)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'twitter' && (
              <div className="space-y-2">
                <span className="text-[11px] text-slate-500 block">
                  Twitter / X Card ({activeSeo.twitterCard || 'summary_large_image'})
                </span>
                <div className="border border-slate-200 rounded-[8px] overflow-hidden bg-slate-900 text-white">
                  <div className="h-44 w-full bg-slate-800 overflow-hidden">
                    <img
                      src={activeSeo.twitterImage || activeSeo.ogImage}
                      alt="Twitter Card"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-0.5">
                    <h5 className="font-semibold text-xs text-white line-clamp-1">
                      {resolveTokens(activeSeo.twitterTitle || activeSeo.metaTitle)}
                    </h5>
                    <p className="text-[11px] text-slate-300 line-clamp-2">
                      {resolveTokens(activeSeo.twitterDescription || activeSeo.metaDescription)}
                    </p>
                    <span className="text-[11px] font-mono text-slate-400 block pt-0.5">
                      celesteholidays.ae
                    </span>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'code' && (
              <pre className="bg-slate-900 text-slate-100 p-3 rounded-[8px] font-mono text-[11px] overflow-x-auto max-h-72 leading-relaxed whitespace-pre-wrap">
                {generatedHeadCode}
              </pre>
            )}
          </div>

          {/* Synchronized Status Table (1px dividers inside the same surface) */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h4 className="font-semibold text-xs text-slate-900 flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
              <span>Head Integration Summary</span>
            </h4>

            <div className="divide-y divide-slate-200 text-[11px]">
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500">Target Entity</span>
                <span className="font-semibold text-slate-900 font-mono truncate">
                  {scope === 'products' ? currentProduct?.id : selectedPageId}
                </span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500">Canonical Status</span>
                <span className="font-mono text-[#00388f] font-semibold">Synchronized</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500">Robots Directive</span>
                <span className="font-mono text-slate-900">{activeSeo.robotsDirectives}</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-2">
                <span className="text-slate-500">Twitter Format</span>
                <span className="font-mono text-slate-900">{activeSeo.twitterCard}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyHeadCode}
              className="w-full py-2.5 bg-[#00388f] hover:bg-[#002a6e] text-white rounded-[8px] font-semibold text-xs transition-colors duration-200 ease-out cursor-pointer flex items-center justify-center gap-2"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-white" strokeWidth={1.75} />
              ) : (
                <Copy className="w-4 h-4 text-white" strokeWidth={1.75} />
              )}
              <span>{isCopied ? 'Copied <head> Markup' : 'Copy Full <head> Markup'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
