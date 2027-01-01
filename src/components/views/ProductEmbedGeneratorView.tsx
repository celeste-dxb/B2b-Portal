import React, { useState, useMemo } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { TravelProduct, HolidayPackageCombo } from '../../types';
import {
  Code,
  Share2,
  Copy,
  Check,
  Download,
  ExternalLink,
  Laptop,
  Tablet,
  Smartphone,
  Eye,
  Sliders,
  Filter,
  Search,
  CheckSquare,
  Square,
  Layers,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Star,
  Clock,
  MapPin,
  Anchor,
  Users,
  MessageSquare,
  DollarSign,
  Info,
  ChevronRight,
  FileCode,
  HelpCircle
} from 'lucide-react';

type TargetPlatform = 'wordpress' | 'react' | 'html_css' | 'javascript' | 'json';
type WidgetLayout = 'cards' | 'list' | 'carousel' | 'compact' | 'table';
type WidgetTheme = 'light' | 'dark' | 'brand';
type CurrencyCode = 'AED' | 'USD' | 'EUR' | 'GBP';
type CtaActionType = 'booking_engine' | 'instant_modal' | 'whatsapp';

const CURRENCY_RATES: Record<CurrencyCode, { symbol: string; rate: number; label: string }> = {
  AED: { symbol: 'AED', rate: 1, label: 'UAE Dirham (AED)' },
  USD: { symbol: '$', rate: 0.272, label: 'US Dollar (USD)' },
  EUR: { symbol: '€', rate: 0.252, label: 'Euro (EUR)' },
  GBP: { symbol: '£', rate: 0.215, label: 'British Pound (GBP)' }
};

export const ProductEmbedGeneratorView: React.FC = () => {
  const { products, holidayPackages, categories, experienceCategories, whiteLabel } = useCeleste();
  const { notifyInfo, notifySuccess } = useNotification();

  // Helper getters for TravelProduct schema
  const getProductPricing = (p: TravelProduct) => {
    const pkg = p.packages?.[0];
    return {
      adult: pkg?.pricing?.adult ?? 150,
      kid: pkg?.pricing?.kid ?? 0,
      infant: pkg?.pricing?.infant ?? 0
    };
  };

  const getProductInclusions = (p: TravelProduct): string[] => {
    if (p.packages?.[0]?.inclusions && p.packages[0].inclusions.length > 0) {
      return p.packages[0].inclusions;
    }
    return p.highlights || [];
  };

  const getProductImage = (p: TravelProduct): string => {
    return p.heroImage || (p.gallery && p.gallery[0]) || '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg';
  };

  // 1. Product Selection State
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(() => {
    // Default to first 3 products
    return products.slice(0, 3).map((p) => p.id);
  });
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 2. Widget Customization State
  const [targetPlatform, setTargetPlatform] = useState<TargetPlatform>('wordpress');
  const [widgetLayout, setWidgetLayout] = useState<WidgetLayout>('cards');
  const [widgetTheme, setWidgetTheme] = useState<WidgetTheme>('light');
  const [columns, setColumns] = useState<number>(3);
  const [currency, setCurrency] = useState<CurrencyCode>('AED');
  const [ctaAction, setCtaAction] = useState<CtaActionType>('booking_engine');
  const [affiliateTag, setAffiliateTag] = useState<string>('partner_portal_01');
  const [showInclusions, setShowInclusions] = useState<boolean>(true);
  const [showPricingBreakdown, setShowPricingBreakdown] = useState<boolean>(true);
  const [showBerthBadge, setShowBerthBadge] = useState<boolean>(true);
  const [showRatings, setShowRatings] = useState<boolean>(true);

  // 3. UI State
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [simulatedCtaUrl, setSimulatedCtaUrl] = useState<string | null>(null);
  const [copiedSimulatedUrl, setCopiedSimulatedUrl] = useState<boolean>(false);

  // Filtered available products
  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      const matchCat = categoryFilter === 'All' || prod.category === categoryFilter;
      const matchQuery =
        searchQuery.trim() === '' ||
        prod.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        prod.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (prod.location && prod.location.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchCat && matchQuery;
    });
  }, [products, categoryFilter, searchQuery]);

  // Selected products list
  const selectedProducts = useMemo(() => {
    return products.filter((p) => selectedProductIds.includes(p.id));
  }, [products, selectedProductIds]);

  // Toggle single product selection
  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((pId) => pId !== id) : [...prev, id]
    );
  };

  // Select all filtered products
  const selectAllFiltered = () => {
    const ids = filteredProducts.map((p) => p.id);
    setSelectedProductIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  // Deselect all
  const deselectAll = () => {
    setSelectedProductIds([]);
  };

  // Select entire category
  const selectEntireCategory = (catName: string) => {
    const catProductIds = products.filter((p) => p.category === catName).map((p) => p.id);
    setSelectedProductIds((prev) => Array.from(new Set([...prev, ...catProductIds])));
  };

  // Convert AED price to selected currency
  const formatPrice = (aedAmount: number): string => {
    const rateInfo = CURRENCY_RATES[currency];
    const converted = Math.round(aedAmount * rateInfo.rate);
    if (currency === 'AED') {
      return `${converted} AED`;
    }
    return `${rateInfo.symbol}${converted}`;
  };

  // Generate tracking destination URL for a product
  const getProductCtaUrl = (product: TravelProduct): string => {
    const domain = 'https://celesteholidays.ae';
    const tag = affiliateTag.trim() || 'direct_embed';
    if (ctaAction === 'whatsapp') {
      return `https://wa.me/971559323853?text=${encodeURIComponent(
        `Hello Celeste Concierge, I would like to book ${product.title} (Ref: ${tag})`
      )}`;
    }
    return `${domain}/#/experiences?prod=${encodeURIComponent(product.id)}&ref=${encodeURIComponent(
      tag
    )}&utm_source=partner_widget&utm_medium=embed_${widgetLayout}&utm_campaign=product_syndication`;
  };

  // ----------------------------------------------------
  // CODE GENERATOR LOGIC
  // ----------------------------------------------------
  const generatedCode = useMemo(() => {
    if (selectedProducts.length === 0) {
      return '// Please select at least one product above to generate code.';
    }

    const brandColor = '#0047b3';
    const currentRate = CURRENCY_RATES[currency];

    // 1. JSON Feed / API Payload Format
    if (targetPlatform === 'json') {
      const payload = {
        syndicationFeed: {
          organization: whiteLabel.portalName || 'Celeste Holidays LLC',
          berth: 'Gate 1, Slip 14, Dubai Harbour Marina, Dubai, UAE',
          hotline: '+971 55 932 3853',
          currency,
          generatedAt: new Date().toISOString(),
          partnerTrackingCode: affiliateTag.trim() || 'standard_embed',
          totalProducts: selectedProducts.length,
          products: selectedProducts.map((p) => {
            const pricing = getProductPricing(p);
            return {
              id: p.id,
              title: p.title,
              category: p.category,
              featuredImage: getProductImage(p),
              gallery: p.gallery || [],
              duration: p.duration,
              departurePoint: 'Gate 1, Slip 14, Dubai Harbour Marina',
              pricing: {
                currency,
                adult: Math.round(pricing.adult * currentRate.rate),
                child: Math.round(pricing.kid * currentRate.rate),
                infant: Math.round(pricing.infant * currentRate.rate)
              },
              inclusions: getProductInclusions(p),
              rating: p.rating || 4.9,
              totalReviews: p.reviewCount || 1420,
              directBookingUrl: getProductCtaUrl(p),
              instantConfirmation: true
            };
          })
        }
      };
      return JSON.stringify(payload, null, 2);
    }

    // 2. React / Next.js Component Format
    if (targetPlatform === 'react') {
      return `// ========================================================
// Celeste Product Showcase Component for React & Next.js
// Platform: React 18+ / Next.js 14+ / Vite / Remix
// Styling: Tailwind CSS
// ========================================================

import React from 'react';

interface ProductItem {
  id: string;
  title: string;
  category: string;
  image: string;
  duration: string;
  price: string;
  priceNum: number;
  childPrice: string;
  inclusions: string[];
  bookingUrl: string;
}

const CELESTE_PRODUCTS: ProductItem[] = ${JSON.stringify(
        selectedProducts.map((p) => {
          const pricing = getProductPricing(p);
          return {
            id: p.id,
            title: p.title,
            category: p.category,
            image: getProductImage(p),
            duration: p.duration || '2 Hours',
            price: formatPrice(pricing.adult),
            priceNum: Math.round(pricing.adult * currentRate.rate),
            childPrice: formatPrice(pricing.kid),
            inclusions: getProductInclusions(p).slice(0, 4),
            bookingUrl: getProductCtaUrl(p)
          };
        }),
        null,
        2
      )};

export const CelesteProductShowcase: React.FC = () => {
  return (
    <section className="w-full py-8 px-4 font-sans ${
      widgetTheme === 'dark' ? 'bg-[#0b1329] text-white' : 'bg-white text-slate-900'
    }">
      <div className="max-w-7xl mx-auto">
        {/* Header Badge */}
        <div className="flex items-center justify-between mb-6 pb-3 border-b ${
          widgetTheme === 'dark' ? 'border-slate-800' : 'border-slate-200'
        }">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0047b3]">
              Official Celeste Cruising Partner
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight mt-0.5">
              Featured Dubai Marina Cruises & Charters
            </h2>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-blue-50 text-[#0047b3] border border-blue-200 hidden sm:inline-block">
            Dubai Harbour Berth Slip 14
          </span>
        </div>

        {/* Layout: ${widgetLayout.toUpperCase()} */}
        <div className="${
          widgetLayout === 'cards'
            ? `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns} gap-6`
            : widgetLayout === 'list'
            ? 'space-y-4'
            : widgetLayout === 'carousel'
            ? 'flex gap-6 overflow-x-auto pb-4 snap-x'
            : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
        }">
          {CELESTE_PRODUCTS.map((prod) => (
            <div
              key={prod.id}
              className="${
                widgetTheme === 'dark'
                  ? 'bg-slate-900 border-slate-800'
                  : 'bg-white border-slate-200'
              } border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex ${
                widgetLayout === 'list' ? 'flex-col sm:flex-row' : 'flex-col'
              }"
            >
              <div className="relative ${
                widgetLayout === 'list' ? 'sm:w-64 h-48 sm:h-auto' : 'h-48'
              } overflow-hidden shrink-0">
                <img
                  src={prod.image}
                  alt={prod.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#0047b3] text-white shadow-xs">
                  {prod.category}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold tracking-tight mb-1.5">{prod.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
                    <span>⏱ {prod.duration}</span>
                    <span>📍 Slip 14, Dubai Harbour</span>
                  </div>
                  ${
                    showInclusions
                      ? `{prod.inclusions.length > 0 && (
                    <ul className="text-xs space-y-1 mb-4 text-slate-600">
                      {prod.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-center gap-1.5">
                          <span className="text-[#0047b3]">✓</span> {inc}
                        </li>
                      ))}
                    </ul>
                  )}`
                      : ''
                  }
                </div>

                <div className="pt-3 border-t ${
                  widgetTheme === 'dark' ? 'border-slate-800' : 'border-slate-100'
                } flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-slate-400 block">From</span>
                    <span className="text-lg font-black text-[#0047b3]">{prod.price}</span>
                  </div>
                  <a
                    href={prod.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-[#0047b3] hover:bg-[#003b99] text-white text-xs font-bold transition shadow-xs inline-flex items-center gap-1"
                  >
                    <span>Book Direct</span>
                    <span>→</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CelesteProductShowcase;`;
    }

    // 3. JavaScript SDK / Embed Script Format
    if (targetPlatform === 'javascript') {
      const itemsJson = JSON.stringify(
        selectedProducts.map((p) => {
          const pricing = getProductPricing(p);
          return {
            id: p.id,
            title: p.title,
            category: p.category,
            image: getProductImage(p),
            duration: p.duration || '2 Hours',
            price: formatPrice(pricing.adult),
            childPrice: formatPrice(pricing.kid),
            inclusions: getProductInclusions(p).slice(0, 3),
            bookingUrl: getProductCtaUrl(p)
          };
        })
      );

      return `<!-- ======================================================== -->
<!-- Celeste Interactive JavaScript Widget (Any External Server) -->
<!-- Drop this snippet anywhere inside your HTML body -->
<!-- ======================================================== -->

<!-- 1. Widget Mount Point -->
<div id="celeste-widget-container"></div>

<!-- 2. Self-Mounting Widget Script -->
<script>
(function() {
  var config = {
    containerId: 'celeste-widget-container',
    theme: '${widgetTheme}',
    layout: '${widgetLayout}',
    brandColor: '${brandColor}',
    partnerCode: '${affiliateTag}',
    products: ${itemsJson}
  };

  function renderWidget() {
    var container = document.getElementById(config.containerId);
    if (!container) return;

    var isDark = config.theme === 'dark';
    var bg = isDark ? '#0b1329' : '#ffffff';
    var cardBg = isDark ? '#1e293b' : '#ffffff';
    var text = isDark ? '#f8fafc' : '#0f172a';
    var subtext = isDark ? '#94a3b8' : '#64748b';
    var border = isDark ? '#334155' : '#e2e8f0';

    var html = '<div style="font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; background:' + bg + '; color:' + text + '; padding: 20px 0;">' +
      '<div style="max-width: 1200px; margin: 0 auto; padding: 0 16px;">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px; border-bottom: 1px solid ' + border + '; padding-bottom: 12px;">' +
        '<div>' +
          '<div style="color:' + config.brandColor + '; font-size: 11px; font-weight: 700; text-transform: uppercase;">Direct Cruise Reservations</div>' +
          '<h3 style="margin: 4px 0 0; font-size: 20px; font-weight: 800;">Dubai Marina Cruises & Luxury Charters</h3>' +
        '</div>' +
        '<span style="background:rgba(0,71,179,0.1); color:' + config.brandColor + '; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px;">Slip 14 Dubai Harbour</span>' +
      '</div>' +
      '<div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;">';

    config.products.forEach(function(item) {
      html += '<div style="background:' + cardBg + '; border: 1px solid ' + border + '; border-radius: 16px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08); display: flex; flex-direction: column;">' +
        '<div style="position: relative; height: 180px; overflow: hidden;">' +
          '<img src="' + item.image + '" alt="' + item.title + '" style="width: 100%; height: 100%; object-fit: cover;" />' +
          '<span style="position: absolute; top: 10px; left: 10px; background:' + config.brandColor + '; color:#fff; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px;">' + item.category + '</span>' +
        '</div>' +
        '<div style="padding: 16px; flex: 1; display: flex; flex-direction: column; justify-content: space-between;">' +
          '<div>' +
            '<h4 style="margin: 0 0 6px; font-size: 15px; font-weight: 700; line-height: 1.3;">' + item.title + '</h4>' +
            '<div style="font-size: 12px; color:' + subtext + '; margin-bottom: 12px;">⏱ ' + item.duration + ' · 📍 Dubai Harbour Marina</div>' +
            ${
              showInclusions
                ? `(item.inclusions && item.inclusions.length ? '<div style="font-size: 11px; color:' + subtext + '; margin-bottom: 14px;">' + item.inclusions.map(function(inc){ return '<div>✓ ' + inc + '</div>'; }).join('') + '</div>' : '') +`
                : `'' +`
            }
          '</div>' +
          '<div style="border-top: 1px solid ' + border + '; padding-top: 12px; display: flex; justify-content: space-between; align-items: center;">' +
            '<div>' +
              '<span style="font-size: 9px; text-transform: uppercase; color:' + subtext + '; display: block;">From</span>' +
              '<strong style="font-size: 18px; color:' + config.brandColor + ';">' + item.price + '</strong>' +
            '</div>' +
            '<a href="' + item.bookingUrl + '" target="_blank" rel="noopener noreferrer" style="background:' + config.brandColor + '; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 700; padding: 8px 16px; border-radius: 10px; display: inline-block;">Book Now →</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    });

    html += '</div></div></div>';
    container.innerHTML = html;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderWidget);
  } else {
    renderWidget();
  }
})();
</script>`;
    }

    // 4. Plain HTML / CSS / WordPress Gutenberg Block Format
    const isDark = widgetTheme === 'dark';
    const bg = isDark ? '#0b1329' : '#ffffff';
    const cardBg = isDark ? '#1e293b' : '#ffffff';
    const text = isDark ? '#f8fafc' : '#0f172a';
    const subtext = isDark ? '#94a3b8' : '#64748b';
    const border = isDark ? '#334155' : '#e2e8f0';

    return `<!-- ======================================================== -->
<!-- Celeste Holidays - Clean Embed HTML for WordPress / Webflow / Any Site -->
<!-- Paste into WordPress "Custom HTML" Block or page template -->
<!-- ======================================================== -->

<div class="celeste-syndication-widget" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: ${bg}; color: ${text}; padding: 24px 16px; border-radius: 20px; box-sizing: border-box; width: 100%;">
  <div style="max-width: 1200px; margin: 0 auto;">
    <!-- Widget Header -->
    <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid ${border};">
      <div>
        <span style="display: inline-block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${brandColor}; margin-bottom: 4px;">
          Direct Partner Reservations · Dubai Harbour Slip 14
        </span>
        <h2 style="margin: 0; font-size: 24px; font-weight: 800; color: ${text}; line-height: 1.2;">
          Dubai Marina Luxury Dinner Cruises & Charters
        </h2>
      </div>
      <div style="margin-top: 8px;">
        <span style="font-size: 11px; font-weight: 600; background-color: rgba(0, 71, 179, 0.08); color: ${brandColor}; padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(0, 71, 179, 0.2);">
          Instant Boarding Confirmation
        </span>
      </div>
    </div>

    <!-- Product Layout: ${widgetLayout.toUpperCase()} -->
    <div style="${
      widgetLayout === 'cards'
        ? `display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px;`
        : widgetLayout === 'list'
        ? `display: flex; flex-direction: column; gap: 16px;`
        : widgetLayout === 'carousel'
        ? `display: flex; gap: 20px; overflow-x: auto; padding-bottom: 16px; scroll-snap-type: x mandatory;`
        : `display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px;`
    }">
      ${selectedProducts
        .map((prod) => {
          const pricing = getProductPricing(prod);
          const inclusions = getProductInclusions(prod);
          const image = getProductImage(prod);
          return `
      <div style="background-color: ${cardBg}; border: 1px solid ${border}; border-radius: 16px; overflow: hidden; box-shadow: 0 2px 6px rgba(0,0,0,0.06); display: flex; ${
            widgetLayout === 'list' ? 'flex-direction: row; flex-wrap: wrap;' : 'flex-direction: column;'
          } transition: transform 0.2s, box-shadow 0.2s;">
        <!-- Thumbnail -->
        <div style="position: relative; ${
          widgetLayout === 'list' ? 'width: 240px; min-height: 180px;' : 'width: 100%; height: 200px;'
        } overflow: hidden; background-color: #f1f5f9;">
          <img src="${image}" alt="${
            prod.title
          }" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
          <span style="position: absolute; top: 12px; left: 12px; background-color: ${brandColor}; color: #ffffff; font-size: 10px; font-weight: 700; padding: 4px 10px; border-radius: 999px; text-transform: uppercase;">
            ${prod.category}
          </span>
          ${
            showRatings
              ? `<span style="position: absolute; bottom: 12px; left: 12px; background-color: rgba(0,0,0,0.7); backdrop-filter: blur(4px); color: #ffffff; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px;">
            ★ 4.9 (1.4k+ reviews)
          </span>`
              : ''
          }
        </div>

        <!-- Body -->
        <div style="padding: 20px; flex: 1; display: flex; flex-direction: column; justify-content: space-between;">
          <div>
            <h3 style="margin: 0 0 8px; font-size: 16px; font-weight: 800; color: ${text}; line-height: 1.3;">
              ${prod.title}
            </h3>
            <div style="display: flex; gap: 12px; font-size: 12px; color: ${subtext}; margin-bottom: 12px;">
              <span>⏱ ${prod.duration || '2 Hours'} Duration</span>
              ${
                showBerthBadge
                  ? `<span>📍 Slip 14 Dubai Harbour</span>`
                  : ''
              }
            </div>
            ${
              showInclusions && inclusions.length > 0
                ? `<ul style="margin: 0 0 16px; padding: 0; list-style: none; font-size: 12px; color: ${subtext}; line-height: 1.6;">
              ${inclusions
                .slice(0, 3)
                .map(
                  (inc: string) =>
                    `<li style="display: flex; align-items: center; gap: 6px;"><span style="color: ${brandColor}; font-weight: 700;">✓</span> ${inc}</li>`
                )
                .join('')}
            </ul>`
                : ''
            }
          </div>

          <!-- Pricing & CTA -->
          <div style="border-top: 1px solid ${border}; padding-top: 16px; display: flex; justify-content: space-between; align-items: center;">
            <div>
              <span style="font-size: 10px; text-transform: uppercase; font-weight: 700; color: ${subtext}; display: block;">Adult Rate</span>
              <span style="font-size: 20px; font-weight: 900; color: ${brandColor};">${formatPrice(
            pricing.adult
          )}</span>
              ${
                showPricingBreakdown && pricing.kid > 0
                  ? `<span style="font-size: 11px; color: ${subtext}; display: block;">Child: ${formatPrice(
                      pricing.kid
                    )}</span>`
                  : ''
              }
            </div>
            <a href="${getProductCtaUrl(prod)}" target="_blank" rel="noopener noreferrer" style="background-color: ${brandColor}; color: #ffffff; text-decoration: none; font-size: 12px; font-weight: 800; padding: 10px 18px; border-radius: 12px; display: inline-flex; align-items: center; gap: 6px; box-shadow: 0 2px 4px rgba(0, 71, 179, 0.25);">
              <span>Book Direct</span>
              <span>→</span>
            </a>
          </div>
        </div>
      </div>`;
        })
        .join('')}
    </div>

    <!-- Footer Note -->
    <div style="margin-top: 20px; text-align: center; font-size: 11px; color: ${subtext};">
      Powered by Celeste Cruise Reservations API · Berth Gate 1, Slip 14 Dubai Harbour Marina
    </div>
  </div>
</div>`;
  }, [
    selectedProducts,
    targetPlatform,
    widgetLayout,
    widgetTheme,
    columns,
    currency,
    ctaAction,
    affiliateTag,
    showInclusions,
    showPricingBreakdown,
    showBerthBadge,
    showRatings,
    whiteLabel.portalName
  ]);

  // Copy to clipboard
  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setCopiedCode(true);
    notifyInfo(`Copied ${targetPlatform.toUpperCase()} embed snippet to clipboard.`);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  // Download code as file
  const handleDownloadFile = () => {
    let extension = 'html';
    let mimeType = 'text/html';
    if (targetPlatform === 'json') {
      extension = 'json';
      mimeType = 'application/json';
    } else if (targetPlatform === 'react') {
      extension = 'tsx';
      mimeType = 'text/typescript';
    } else if (targetPlatform === 'javascript') {
      extension = 'js';
      mimeType = 'application/javascript';
    }

    const blob = new Blob([generatedCode], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `celeste_product_widget_${widgetLayout}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
    notifySuccess(`Downloaded celeste_product_widget_${widgetLayout}.${extension}`);
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-800">
      {/* 1. Header Zone */}
      <div className="bg-white rounded-[12px] p-5 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00388f] mb-1">
            Multi-Platform Widget & Code Generator · WordPress · React · HTML · JSON
          </p>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Product Syndication & Embed Generator
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
            Select products or entire categories to generate embeddable HTML, React components, JavaScript widgets, or JSON API feeds to display on partner websites, travel blogs, hotel concierge portals, or affiliate domains hosted on external servers.
          </p>
        </div>

        {/* Quick action badges */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          <div className="bg-[#f4f5f8] border border-slate-200 rounded-[12px] px-4 py-2.5 text-right">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              Selected Products
            </span>
            <span className="text-xl font-bold font-mono tabular-nums text-[#00388f]">
              {selectedProducts.length} <span className="text-xs font-normal text-slate-500">/ {products.length}</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Main Grid: Product Selector (Left) & Code/Preview Customizer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 Cols): Product Selection & Category Filters */}
        <div className="lg:col-span-5 bg-white rounded-[12px] border border-slate-200 p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">1. Select Products or Categories</h2>
              <p className="text-xs text-slate-500">Pick single or multiple items to embed</p>
            </div>
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={selectAllFiltered}
                className="px-2.5 py-1 rounded-[8px] text-xs font-semibold bg-blue-50 text-[#00388f] hover:bg-blue-100 transition-colors cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={deselectAll}
                className="px-2.5 py-1 rounded-[8px] text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products by title or category..."
                className="w-full pl-9 pr-3.5 py-2 rounded-[8px] border border-slate-200 text-xs focus:ring-2 focus:ring-[#00388f] outline-hidden"
              />
            </div>

            {/* Category Quick Selector Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === 'All'
                    ? 'bg-[#00388f] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories ({products.length})
              </button>
              {categories.map((catName) => {
                const count = products.filter((p) => p.category === catName).length;
                const active = categoryFilter === catName;
                return (
                  <button
                    key={catName}
                    type="button"
                    onClick={() => setCategoryFilter(catName)}
                    className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00388f] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {catName} ({count})
                  </button>
                );
              })}
            </div>

            {/* Quick Bulk Select Button for Current Category */}
            {categoryFilter !== 'All' && (
              <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-[8px] p-2.5 text-xs">
                <span className="font-semibold text-blue-900 text-[11px]">
                  Want all {categoryFilter} products?
                </span>
                <button
                  type="button"
                  onClick={() => selectEntireCategory(categoryFilter)}
                  className="px-2.5 py-1 rounded-[8px] bg-[#00388f] text-white text-[11px] font-bold hover:bg-[#002a6e] transition-colors cursor-pointer"
                >
                  Add Whole Category
                </button>
              </div>
            )}
          </div>

          {/* Product Items List with Checkboxes */}
          <div className="max-h-[520px] overflow-y-auto space-y-2 pr-1 divide-y divide-slate-100">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                No products match "{searchQuery}"
              </div>
            ) : (
              filteredProducts.map((prod) => {
                const isSelected = selectedProductIds.includes(prod.id);
                const pricing = getProductPricing(prod);
                const image = getProductImage(prod);
                return (
                  <div
                    key={prod.id}
                    onClick={() => toggleProduct(prod.id)}
                    className={`p-3 rounded-[12px] border transition-colors cursor-pointer flex items-center gap-3 ${
                      isSelected
                        ? 'bg-blue-50/70 border-[#00388f]'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {/* Checkbox */}
                    <div className="shrink-0 text-[#00388f]">
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-[#00388f]" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </div>

                    {/* Thumbnail */}
                    <img
                      src={image}
                      alt={prod.title}
                      className="w-14 h-14 rounded-[8px] object-cover shrink-0 border border-slate-200"
                    />

                    {/* Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded-[4px] text-[11px] font-bold bg-slate-100 text-slate-700">
                          {prod.category}
                        </span>
                        {prod.active ? (
                          <span className="text-[11px] font-bold text-emerald-600">Active</span>
                        ) : (
                          <span className="text-[11px] font-bold text-slate-400">Inactive</span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-slate-900 truncate mt-0.5">
                        {prod.title}
                      </h3>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span>{prod.duration || '2 Hours'} duration</span>
                        <strong className="text-[#00388f] font-bold font-mono tabular-nums">
                          {formatPrice(pricing.adult)}
                        </strong>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column (7 Cols): Customization Controls + Live Preview / Code Output */}
        <div className="lg:col-span-7 space-y-6">
          {/* 2. Format & Configuration Toolbar */}
          <div className="bg-white rounded-[12px] border border-slate-200 p-5 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">2. Widget & Platform Configuration</h2>
                <p className="text-xs text-slate-500">Configure target format, layout, and tracking</p>
              </div>
              <span className="px-2.5 py-1 rounded-[6px] text-xs font-bold font-mono tabular-nums bg-blue-50 text-[#00388f]">
                {selectedProducts.length} items ready
              </span>
            </div>

            {/* Target Platform Tabs */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wider">
                Target Platform / Framework
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { id: 'wordpress', label: 'WordPress', badge: 'HTML / Shortcode' },
                  { id: 'react', label: 'React / Next.js', badge: 'TypeScript' },
                  { id: 'html_css', label: 'Plain HTML/CSS', badge: 'Zero Deps' },
                  { id: 'javascript', label: 'JavaScript SDK', badge: '<script>' },
                  { id: 'json', label: 'JSON REST API', badge: 'Raw Feed' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTargetPlatform(item.id as TargetPlatform)}
                    className={`p-2.5 rounded-[8px] border text-left transition-colors cursor-pointer flex flex-col justify-between ${
                      targetPlatform === item.id
                        ? 'bg-blue-50 border-[#00388f] ring-1 ring-[#00388f]'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span
                      className={`text-xs font-bold block truncate ${
                        targetPlatform === item.id ? 'text-[#00388f]' : 'text-slate-900'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono mt-1">{item.badge}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Layout & Style Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              {/* Display Layout */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Display Layout
                </label>
                <select
                  value={widgetLayout}
                  onChange={(e) => setWidgetLayout(e.target.value as WidgetLayout)}
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-[#00388f] outline-hidden bg-white"
                >
                  <option value="cards">Card Grid (Multi-Column)</option>
                  <option value="list">Horizontal List View</option>
                  <option value="carousel">Interactive Carousel</option>
                  <option value="compact">Compact Sidebar Widget</option>
                  <option value="table">Pricing & Ticket Matrix</option>
                </select>
              </div>

              {/* Theme */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Widget Theme
                </label>
                <select
                  value={widgetTheme}
                  onChange={(e) => setWidgetTheme(e.target.value as WidgetTheme)}
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-[#00388f] outline-hidden bg-white"
                >
                  <option value="light">Light Theme (Clean White)</option>
                  <option value="dark">Dark Theme (Navy Dark)</option>
                  <option value="brand">Brand Celeste Blue Accent</option>
                </select>
              </div>

              {/* Currency */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Display Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-[#00388f] outline-hidden bg-white"
                >
                  <option value="AED">AED - UAE Dirham</option>
                  <option value="USD">USD - US Dollar ($)</option>
                  <option value="EUR">EUR - Euro (€)</option>
                  <option value="GBP">GBP - British Pound (£)</option>
                </select>
              </div>
            </div>

            {/* Tracking and Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Affiliate Tag */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Partner / Affiliate Referral Code
                </label>
                <input
                  type="text"
                  value={affiliateTag}
                  onChange={(e) => setAffiliateTag(e.target.value)}
                  placeholder="e.g. partner_dubai_concierge"
                  className="w-full px-3.5 py-2 rounded-[8px] border border-slate-300 text-xs font-mono focus:ring-2 focus:ring-[#00388f] outline-hidden"
                />
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Automatically appends &ref={affiliateTag} to all product booking links
                </span>
              </div>

              {/* CTA Action */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  CTA Button Destination
                </label>
                <select
                  value={ctaAction}
                  onChange={(e) => setCtaAction(e.target.value as CtaActionType)}
                  className="w-full px-3 py-2 rounded-[8px] border border-slate-300 text-xs font-medium focus:ring-2 focus:ring-[#00388f] outline-hidden bg-white"
                >
                  <option value="booking_engine">Direct to Celeste Booking Engine</option>
                  <option value="instant_modal">FareHarbour Instant Checkout</option>
                  <option value="whatsapp">Direct WhatsApp Concierge Dispatch</option>
                </select>
                <span className="text-[11px] text-slate-500 mt-0.5 block">
                  Where visitor goes when clicking "Book Direct"
                </span>
              </div>
            </div>

            {/* Checkbox Feature Toggles */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-4 text-xs font-medium text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showInclusions}
                  onChange={(e) => setShowInclusions(e.target.checked)}
                  className="rounded text-[#00388f] focus:ring-[#00388f]"
                />
                <span>Include Key Inclusions Checkmarks</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPricingBreakdown}
                  onChange={(e) => setShowPricingBreakdown(e.target.checked)}
                  className="rounded text-[#00388f] focus:ring-[#00388f]"
                />
                <span>Show Child / Infant Pricing Breakdown</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showBerthBadge}
                  onChange={(e) => setShowBerthBadge(e.target.checked)}
                  className="rounded text-[#00388f] focus:ring-[#00388f]"
                />
                <span>Show Dubai Harbour Berth Slip 14 Badge</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showRatings}
                  onChange={(e) => setShowRatings(e.target.checked)}
                  className="rounded text-[#00388f] focus:ring-[#00388f]"
                />
                <span>Show 4.9★ Reviews Badge</span>
              </label>
            </div>
          </div>

          {/* 3. Preview & Generated Code Workspace */}
          <div className="bg-white rounded-[12px] border border-slate-200 overflow-hidden">
            {/* Top Workspace Tab Bar */}
            <div className="p-4 bg-[#f4f5f8] border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`px-4 py-2 rounded-[8px] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'preview'
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Live Interactive Preview</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('code')}
                  className={`px-4 py-2 rounded-[8px] text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activeTab === 'code'
                      ? 'bg-white text-[#00388f] border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileCode className="w-3.5 h-3.5" />
                  <span>Generated Code Inspector</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {activeTab === 'preview' ? (
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-[8px] p-1 text-slate-600">
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('desktop')}
                      className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                        previewDevice === 'desktop' ? 'bg-blue-50 text-[#00388f]' : 'hover:bg-slate-100'
                      }`}
                      title="Desktop View (100%)"
                    >
                      <Laptop className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('tablet')}
                      className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                        previewDevice === 'tablet' ? 'bg-blue-50 text-[#00388f]' : 'hover:bg-slate-100'
                      }`}
                      title="Tablet View (768px)"
                    >
                      <Tablet className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewDevice('mobile')}
                      className={`p-1.5 rounded-[6px] transition-colors cursor-pointer ${
                        previewDevice === 'mobile' ? 'bg-blue-50 text-[#00388f]' : 'hover:bg-slate-100'
                      }`}
                      title="Mobile View (375px)"
                    >
                      <Smartphone className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="px-3.5 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-white" />
                          <span>Copied to Clipboard!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-white" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadFile}
                      className="px-3.5 py-2 rounded-[8px] bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download File</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Content Body */}
            {activeTab === 'preview' ? (
              <div className="p-4 sm:p-6 bg-slate-100/70 overflow-x-auto min-h-[460px] flex justify-center items-start">
                <div
                  className={`transition-all duration-300 bg-white rounded-[12px] border border-slate-200 overflow-hidden ${
                    previewDevice === 'desktop'
                      ? 'w-full'
                      : previewDevice === 'tablet'
                      ? 'w-[768px]'
                      : 'w-[375px]'
                  }`}
                >
                  {/* Embedded Widget Interactive Preview */}
                  <div
                    className={`p-6 ${
                      widgetTheme === 'dark'
                        ? 'bg-[#0b1329] text-white'
                        : 'bg-white text-slate-900'
                    }`}
                  >
                    {/* Header of widget */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#00388f] block">
                          Direct Partner Reservations · Dubai Harbour Marina
                        </span>
                        <h3 className="text-xl font-bold font-display tracking-tight mt-0.5">
                          Dubai Marina Cruises & Luxury Charters
                        </h3>
                      </div>
                      {showBerthBadge && (
                        <span className="text-xs font-mono px-3 py-1 rounded-[6px] bg-blue-50 text-[#00388f] border border-blue-200 font-bold">
                          Slip 14 Gate 1
                        </span>
                      )}
                    </div>

                    {/* Products Grid based on chosen layout */}
                    {selectedProducts.length === 0 ? (
                      <div className="py-12 text-center text-slate-400 text-xs">
                        Select at least one product on the left to see the widget preview.
                      </div>
                    ) : widgetLayout === 'cards' ? (
                      <div
                        className={`grid gap-6 ${
                          previewDevice === 'mobile'
                            ? 'grid-cols-1'
                            : previewDevice === 'tablet'
                            ? 'grid-cols-2'
                            : columns === 4
                            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                            : columns === 2
                            ? 'grid-cols-1 sm:grid-cols-2'
                            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        }`}
                      >
                        {selectedProducts.map((prod) => {
                          const pricing = getProductPricing(prod);
                          const inclusions = getProductInclusions(prod);
                          const image = getProductImage(prod);
                          return (
                            <div
                              key={prod.id}
                              className={`rounded-[12px] border overflow-hidden transition-colors flex flex-col justify-between ${
                                widgetTheme === 'dark'
                                  ? 'bg-slate-900 border-slate-800 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <div className="relative h-44 overflow-hidden">
                                <img
                                  src={image}
                                  alt={prod.title}
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-[6px] text-[11px] font-bold bg-[#00388f] text-white">
                                  {prod.category}
                                </span>
                                {showRatings && (
                                  <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-[6px] text-[11px] font-bold bg-slate-800/90 text-white">
                                    ★ 4.9 (1.4k+)
                                  </span>
                                )}
                              </div>

                              <div className="p-4 flex-1 flex flex-col justify-between">
                                <div>
                                  <h4 className="text-sm font-bold tracking-tight mb-1">{prod.title}</h4>
                                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-2">
                                    <span>{prod.duration || '2 Hours'}</span>
                                    <span>•</span>
                                    <span>Slip 14 Dubai Harbour</span>
                                  </div>
                                  {showInclusions && (
                                    <ul className="text-[11px] text-slate-600 space-y-1 mb-3">
                                      {inclusions.slice(0, 3).map((inc, i) => (
                                        <li key={i} className="flex items-center gap-1.5 truncate">
                                          <span className="text-[#00388f] font-bold">✓</span>
                                          <span className="truncate">{inc}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                  <div>
                                    <span className="text-[11px] uppercase font-bold text-slate-400 block">
                                      From
                                    </span>
                                    <span className="text-base font-bold font-mono tabular-nums text-[#00388f]">
                                      {formatPrice(pricing.adult)}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setSimulatedCtaUrl(getProductCtaUrl(prod))}
                                    className="px-3 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>Book Now</span>
                                    <ArrowRight className="w-3.5 h-3.5 text-white" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : widgetLayout === 'list' ? (
                      <div className="space-y-4">
                        {selectedProducts.map((prod) => {
                          const pricing = getProductPricing(prod);
                          const inclusions = getProductInclusions(prod);
                          const image = getProductImage(prod);
                          return (
                            <div
                              key={prod.id}
                              className={`rounded-[12px] border p-4 flex flex-col sm:flex-row gap-4 items-center justify-between ${
                                widgetTheme === 'dark'
                                  ? 'bg-slate-900 border-slate-800 text-white'
                                  : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <img
                                src={image}
                                alt={prod.title}
                                className="w-full sm:w-36 h-28 rounded-[8px] object-cover shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="text-[11px] font-bold text-[#00388f] uppercase">
                                  {prod.category}
                                </span>
                                <h4 className="text-base font-bold tracking-tight">{prod.title}</h4>
                                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                  {prod.shortDescription || prod.fullOverview}
                                </p>
                                {showInclusions && (
                                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-600 mt-2">
                                    {inclusions.slice(0, 3).map((inc, i) => (
                                      <span key={i} className="bg-slate-100 px-2 py-0.5 rounded-[4px] text-slate-700">
                                        ✓ {inc}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <div className="text-right sm:border-l border-slate-100 sm:pl-4 shrink-0 flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto">
                                <div>
                                  <span className="text-[11px] text-slate-400 uppercase font-semibold block">
                                    Adult Rate
                                  </span>
                                  <span className="text-lg font-bold font-mono tabular-nums text-[#00388f]">
                                    {formatPrice(pricing.adult)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setSimulatedCtaUrl(getProductCtaUrl(prod))}
                                  className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold transition-colors cursor-pointer"
                                >
                                  Book Direct →
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : widgetLayout === 'carousel' ? (
                      <div className="flex gap-4 overflow-x-auto pb-4 scroll-smooth">
                        {selectedProducts.map((prod) => {
                          const pricing = getProductPricing(prod);
                          const image = getProductImage(prod);
                          return (
                            <div
                              key={prod.id}
                              className={`w-72 shrink-0 rounded-[12px] border overflow-hidden ${
                                widgetTheme === 'dark'
                                  ? 'bg-slate-900 border-slate-800'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <img
                                src={image}
                                alt={prod.title}
                                className="w-full h-36 object-cover"
                              />
                              <div className="p-4">
                                <span className="text-[11px] font-bold text-[#00388f] uppercase">
                                  {prod.category}
                                </span>
                                <h4 className="text-sm font-bold truncate mt-0.5">{prod.title}</h4>
                                <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
                                  <span className="text-base font-bold font-mono tabular-nums text-[#00388f]">
                                    {formatPrice(pricing.adult)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSimulatedCtaUrl(getProductCtaUrl(prod))}
                                    className="px-3 py-1 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold"
                                  >
                                    Book
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Table / Matrix layout */
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-[#f4f5f8] text-slate-700 uppercase text-[11px] font-bold border-b border-slate-200">
                            <tr>
                              <th className="py-2.5 px-3">Experience</th>
                              <th className="py-2.5 px-3">Duration</th>
                              <th className="py-2.5 px-3">Adult Rate</th>
                              <th className="py-2.5 px-3">Child Rate</th>
                              <th className="py-2.5 px-3">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {selectedProducts.map((prod) => {
                              const pricing = getProductPricing(prod);
                              const image = getProductImage(prod);
                              return (
                                <tr key={prod.id} className="hover:bg-slate-50/50">
                                  <td className="py-3 px-3 font-bold text-slate-900 flex items-center gap-2">
                                    <img
                                      src={image}
                                      alt=""
                                      className="w-8 h-8 rounded-[6px] object-cover"
                                    />
                                    <span>{prod.title}</span>
                                  </td>
                                  <td className="py-3 px-3 text-slate-500">{prod.duration || '2 Hours'}</td>
                                  <td className="py-3 px-3 font-bold font-mono tabular-nums text-[#00388f]">
                                    {formatPrice(pricing.adult)}
                                  </td>
                                  <td className="py-3 px-3 text-slate-600 font-mono tabular-nums">
                                    {formatPrice(pricing.kid)}
                                  </td>
                                  <td className="py-3 px-3">
                                    <button
                                      type="button"
                                      onClick={() => setSimulatedCtaUrl(getProductCtaUrl(prod))}
                                      className="px-3 py-1 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white font-bold text-xs"
                                    >
                                      Reserve
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Code Inspector Tab */
              <div className="p-4 sm:p-6 bg-slate-900 text-slate-100 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-slate-800">
                  <span className="font-mono">
                    Format: {targetPlatform.toUpperCase()} · Layout: {widgetLayout} · Currency: {currency}
                  </span>
                  <span>{generatedCode.split('\n').length} lines of code</span>
                </div>

                <div className="relative">
                  <pre className="font-mono text-xs leading-relaxed overflow-x-auto p-4 bg-slate-950 rounded-[12px] border border-slate-800 max-h-[500px] text-emerald-400">
                    <code>{generatedCode}</code>
                  </pre>
                </div>

                {/* Integration Guide Box */}
                <div className="bg-slate-800/80 rounded-[12px] p-4 border border-slate-700 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-blue-400 font-bold">
                    <HelpCircle className="w-4 h-4" />
                    <span>How to install on {targetPlatform === 'wordpress' ? 'WordPress' : targetPlatform === 'react' ? 'React / Next.js' : 'your external host website'}</span>
                  </div>
                  {targetPlatform === 'wordpress' && (
                    <ol className="list-decimal list-inside space-y-1 text-slate-300">
                      <li>Log in to your WordPress Admin dashboard and open any Page or Post.</li>
                      <li>Click the "+" block inserter and add a <strong>Custom HTML</strong> block (or Elementor "HTML" widget).</li>
                      <li>Paste the code above into the HTML block and click <strong>Update / Publish</strong>.</li>
                      <li>The luxury widget will immediately render with images, prices, and your affiliate referral link!</li>
                    </ol>
                  )}
                  {targetPlatform === 'react' && (
                    <ol className="list-decimal list-inside space-y-1 text-slate-300">
                      <li>Save the code as <code className="text-amber-300">CelesteProductShowcase.tsx</code> in your components folder.</li>
                      <li>Import it in your page: <code className="text-amber-300">import CelesteProductShowcase from './CelesteProductShowcase';</code></li>
                      <li>Include <code className="text-amber-300">&lt;CelesteProductShowcase /&gt;</code> in your JSX.</li>
                    </ol>
                  )}
                  {targetPlatform === 'html_css' && (
                    <p className="text-slate-300">
                      Copy the self-contained HTML block above and paste it anywhere inside your HTML document. It contains embedded styles and works across static servers, Shopify, Webflow, Squarespace, and Wix.
                    </p>
                  )}
                  {targetPlatform === 'javascript' && (
                    <p className="text-slate-300">
                      Place the snippet right before your closing <code className="text-amber-300">&lt;/body&gt;</code> tag on any HTML page. The script automatically mounts the interactive widget into the specified container ID.
                    </p>
                  )}
                  {targetPlatform === 'json' && (
                    <p className="text-slate-300">
                      Use this JSON structure as a live feed or REST API payload for headless WordPress, mobile applications, or Jamstack builds.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Simulated Destination URL Modal */}
      {simulatedCtaUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] max-w-lg w-full p-6 border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-[#00388f] font-bold text-sm">
                <ExternalLink className="w-4 h-4" />
                <span>Simulated Referral Booking Link</span>
              </div>
              <button
                type="button"
                onClick={() => setSimulatedCtaUrl(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              When a visitor on the partner website clicks "Book Direct", they will be forwarded to this URL with your referral tracking parameters:
            </p>

            <div className="p-3 rounded-[8px] bg-slate-50 border border-slate-200 font-mono text-xs text-slate-800 break-all">
              {simulatedCtaUrl}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(simulatedCtaUrl);
                  setCopiedSimulatedUrl(true);
                  notifyInfo('Referral booking URL copied.');
                  setTimeout(() => setCopiedSimulatedUrl(false), 2000);
                }}
                className="px-4 py-2 rounded-[8px] border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer flex items-center gap-1.5"
              >
                {copiedSimulatedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSimulatedUrl ? 'URL Copied!' : 'Copy URL'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSimulatedCtaUrl(null)}
                className="px-4 py-2 rounded-[8px] bg-[#00388f] hover:bg-[#002a6e] text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
