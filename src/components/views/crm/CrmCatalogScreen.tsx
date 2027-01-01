import React, { useMemo, useState } from 'react';
import {
  Search,
  Send,
  Copy,
  CheckCircle2,
  Ship,
  ExternalLink
} from 'lucide-react';
import { useCeleste } from '../../../context/CelesteContext';
import { useNotification } from '../../../context/NotificationContext';
import { TravelProduct } from '../../../types';
import { formatAed } from './crmHelpers';

interface CrmCatalogScreenProps {
  onSendProductToChat: (product: TravelProduct) => void;
  onSendProductDirect: (product: TravelProduct) => void;
}

export const CrmCatalogScreen: React.FC<CrmCatalogScreenProps> = ({
  onSendProductToChat,
  onSendProductDirect
}) => {
  const { products, crmCatalogSyncedIds, toggleCrmCatalogSync, setActiveModule } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [syncFilter, setSyncFilter] = useState<'all' | 'synced'>('all');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['ALL', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (syncFilter === 'synced' && !crmCatalogSyncedIds.includes(p.id)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [products, categoryFilter, syncFilter, crmCatalogSyncedIds, searchQuery]);

  const handleCopyDeepLink = async (product: TravelProduct) => {
    const url = `${window.location.origin}/?experience=${encodeURIComponent(product.id)}`;
    try {
      await navigator.clipboard.writeText(url);
      notifySuccess(`Copied WhatsApp Catalog share link for "${product.title}".`);
    } catch {
      notifyInfo(`Share link: ${url}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[230px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search yacht, dinner cruise, location..."
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px] text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-[#00388f]"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter catalog by category"
            className="min-h-[36px] bg-white border border-slate-300 rounded-[8px] px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'ALL' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center p-0.5 bg-[#f4f5f8] border border-slate-200 rounded-[8px]">
            <button
              type="button"
              onClick={() => setSyncFilter('all')}
              className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer ${
                syncFilter === 'all' ? 'bg-white text-[#00388f] border border-slate-200' : 'text-slate-600'
              }`}
            >
              All ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setSyncFilter('synced')}
              className={`px-2.5 py-1 rounded-[6px] text-xs font-semibold cursor-pointer ${
                syncFilter === 'synced'
                  ? 'bg-white text-[#00388f] border border-slate-200'
                  : 'text-slate-600'
              }`}
            >
              WhatsApp Synced ({crmCatalogSyncedIds.length})
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveModule('categories_products')}
          className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Edit Master Products</span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>

      {/* Product Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredProducts.map((product) => {
          const isSynced = crmCatalogSyncedIds.includes(product.id);
          const minPrice = Math.min(...product.packages.map((pk) => pk.pricing.adult));
          const maxPrice = Math.max(...product.packages.map((pk) => pk.pricing.adult));
          const imgSrc = product.gallery?.[0] || product.heroImage;
          const imgBroken = Boolean(failedImages[product.id]) || !imgSrc;

          return (
            <div
              key={product.id}
              className="bg-white border border-slate-200 rounded-[12px] overflow-hidden flex flex-col"
            >
              <div className="h-44 bg-slate-100 relative overflow-hidden">
                {!imgBroken ? (
                  <img
                    src={imgSrc}
                    alt={product.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#f4f5f8] text-slate-500 p-4 text-center">
                    <Ship className="w-8 h-8 text-[#00388f] mb-1.5" />
                    <span className="text-xs font-semibold text-slate-700">{product.category}</span>
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>{product.category} · {product.duration}</span>
                    <button
                      type="button"
                      onClick={() => {
                        toggleCrmCatalogSync(product.id);
                        notifyInfo(
                          isSynced
                            ? `Removed "${product.title}" from WhatsApp Business Catalog.`
                            : `Synced "${product.title}" to WhatsApp Business Catalog.`
                        );
                      }}
                      className={`font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        isSynced ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isSynced ? 'WA Catalog Active' : 'Enable Sync'}</span>
                    </button>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {product.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-2">{product.shortDescription}</p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {product.packages.length} Tiers · {product.location}
                    </span>
                    <span className="font-mono font-bold text-[#00388f] tabular-nums">
                      {minPrice === maxPrice
                        ? formatAed(minPrice)
                        : `${formatAed(minPrice)} – ${formatAed(maxPrice)}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSendProductToChat(product)}
                      className="col-span-2 min-h-[34px] px-2.5 py-1.5 rounded-[8px] bg-[#00388f] hover:bg-[#002d73] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send in Chat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCopyDeepLink(product)}
                      className="min-h-[34px] px-2 py-1.5 rounded-[8px] bg-white hover:bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-1 cursor-pointer"
                      title="Copy WhatsApp Catalog link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Link</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSendProductDirect(product)}
                    className="w-full py-1.5 rounded-[8px] bg-[#f4f5f8] hover:bg-slate-200/70 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Broadcast to Direct Numbers
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
