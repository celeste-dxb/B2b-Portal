import React, { useState } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import { WhiteLabelConfig } from '../../types';
import {
  Palette,
  Image as ImageIcon,
  Save,
  RotateCcw,
  Building2,
  FileBadge,
  Eye,
  Type,
  Monitor,
  ShieldCheck
} from 'lucide-react';
import { INITIAL_WHITE_LABEL } from '../../data/mockCelesteData';

export const WhiteLabelSettingsView: React.FC = () => {
  const { whiteLabel, updateWhiteLabel } = useCeleste();
  const { notifySuccess, notifyInfo } = useNotification();
  const [form, setForm] = useState<WhiteLabelConfig>({ ...whiteLabel });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateWhiteLabel(form);
    notifySuccess('Theming preferences saved and applied across storefront and console.');
  };

  const handleResetDefaults = () => {
    setForm({ ...INITIAL_WHITE_LABEL });
    updateWhiteLabel(INITIAL_WHITE_LABEL);
    notifyInfo('Branding restored to default Celeste Holidays configuration.');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[12px] bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#00388f]">
            <Palette className="w-4 h-4 text-[#00388f]" />
            <span>White-Label & Custom Theming Engine</span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 mt-1 tracking-tight">Portal Theming & Identity Settings</h1>
          <p className="text-xs text-slate-500 mt-1">
            Customize branding, logo text size and color, font sizes, and complete background/font/heading color palettes for both the Frontend Website and Backend Admin Console.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-xs font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset to Defaults</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Form Controls */}
        <form onSubmit={handleSave} className="lg:col-span-2 space-y-6 bg-white border border-slate-200 rounded-[12px] p-5">
          {/* Section 1: Logo & Brand Naming */}
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#00388f]" />
              <span>Brand Identity, Logo & Typographic Sizing</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Portal Display Name
                </label>
                <input
                  type="text"
                  value={form.portalName}
                  onChange={(e) => setForm({ ...form, portalName: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f] font-bold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Legal Entity Name
                </label>
                <input
                  type="text"
                  value={form.legalEntityName}
                  onChange={(e) => setForm({ ...form, legalEntityName: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f]"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Portal Tagline / Slogan
                </label>
                <input
                  type="text"
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f]"
                />
              </div>

              {/* Logo URL */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>Custom Logo Image URL</span>
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                </label>
                <input
                  type="url"
                  placeholder="https://yourcompany.com/logo.png (or leave blank to use custom text logo)"
                  value={form.logoUrl || ''}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f] font-mono"
                />
              </div>

              {/* Logo Text Size & Logo Text Color */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Logo Text Size
                </label>
                <select
                  value={form.logoTextSize || 'xl'}
                  onChange={(e) => setForm({ ...form, logoTextSize: e.target.value as any })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3.5 py-2.5 text-slate-900 text-xs focus:outline-none focus:border-[#00388f] font-semibold"
                >
                  <option value="sm">Small (text-sm)</option>
                  <option value="base">Medium (text-base)</option>
                  <option value="lg">Large (text-lg)</option>
                  <option value="xl">Extra Large (text-xl)</option>
                  <option value="2xl">2X Large (text-2xl)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Logo Text Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.logoTextColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, logoTextColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.logoTextColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, logoTextColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Frontend Website Theming */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#00388f]" />
              <span>Frontend Consumer Website Theming</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Website Background
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.frontendBgColor || '#ffffff'}
                    onChange={(e) => setForm({ ...form, frontendBgColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.frontendBgColor || '#ffffff'}
                    onChange={(e) => setForm({ ...form, frontendBgColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Website Headings
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.frontendHeadingColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, frontendHeadingColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.frontendHeadingColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, frontendHeadingColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Website Body Text
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.frontendFontColor || '#0f172a'}
                    onChange={(e) => setForm({ ...form, frontendFontColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.frontendFontColor || '#0f172a'}
                    onChange={(e) => setForm({ ...form, frontendFontColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Backend Admin Panel Theming */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00388f]" />
              <span>Backend Admin Panel Theming</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admin Background
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.adminBgColor || '#f4f5f8'}
                    onChange={(e) => setForm({ ...form, adminBgColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.adminBgColor || '#f4f5f8'}
                    onChange={(e) => setForm({ ...form, adminBgColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admin Headings
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.adminHeadingColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, adminHeadingColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.adminHeadingColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, adminHeadingColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Admin Body Text
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.adminFontColor || '#0f172a'}
                    onChange={(e) => setForm({ ...form, adminFontColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.adminFontColor || '#0f172a'}
                    onChange={(e) => setForm({ ...form, adminFontColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Brand Accent & Font Scaling */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Type className="w-4 h-4 text-[#00388f]" />
              <span>Brand Accents & Font Scaling</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Primary Royal Blue
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.primaryColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.primaryColor || '#00388f'}
                    onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Secondary Accent
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.accentColor || '#002a6e'}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    className="w-9 h-9 rounded-[8px] cursor-pointer bg-white border border-slate-200"
                  />
                  <input
                    type="text"
                    value={form.accentColor || '#002a6e'}
                    onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                    className="flex-1 bg-white border border-slate-200 rounded-[8px] px-2.5 py-1.5 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Font Size Scaling
                </label>
                <select
                  value={form.fontSizeScale || 'normal'}
                  onChange={(e) => setForm({ ...form, fontSizeScale: e.target.value as any })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-semibold focus:border-[#00388f] outline-none"
                >
                  <option value="compact">Compact (High Information Density)</option>
                  <option value="normal">Standard (Balanced Default)</option>
                  <option value="spacious">Spacious (Accessible Large Type)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 5: Legal & DTCM Footer Credentials */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileBadge className="w-4 h-4 text-[#00388f]" />
              <span>Contact & Regulatory Credentials</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Support Telephone
                </label>
                <input
                  type="text"
                  value={form.supportPhone}
                  onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Support Email
                </label>
                <input
                  type="email"
                  value={form.supportEmail}
                  onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  DET License Number Display
                </label>
                <input
                  type="text"
                  value={form.tradeLicenseDisplay}
                  onChange={(e) => setForm({ ...form, tradeLicenseDisplay: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  FTA VAT TRN Display
                </label>
                <input
                  type="text"
                  value={form.trnDisplay}
                  onChange={(e) => setForm({ ...form, trnDisplay: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-[8px] px-3 py-2 text-slate-900 text-xs font-mono focus:border-[#00388f] outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 bg-[#00388f] hover:bg-[#002a6e] text-white font-semibold rounded-[8px] text-xs uppercase tracking-wider transition flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Apply & Publish Theming Settings</span>
            </button>
          </div>
        </form>

        {/* Live Preview Column */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#00388f] flex items-center gap-1.5">
              <Eye className="w-4 h-4" />
              <span>Live Theme Visualizer</span>
            </h3>

            {/* Frontend Preview Card */}
            <div
              className="rounded-[12px] p-4 border border-slate-200 space-y-3 transition-colors bg-white"
            >
              <span className="text-[11px] uppercase font-mono tracking-widest text-slate-400 block font-bold">
                Frontend Website Card Preview
              </span>

              <div className="flex items-center gap-2.5">
                <div
                  className="w-8 h-8 rounded-[8px] flex items-center justify-center font-bold text-xs bg-[#00388f] text-white"
                >
                  CH
                </div>
                <div>
                  <span
                    className={`font-bold uppercase tracking-wider block leading-tight ${
                      form.logoTextSize === 'sm'
                        ? 'text-xs'
                        : form.logoTextSize === 'lg'
                        ? 'text-lg'
                        : form.logoTextSize === '2xl'
                        ? 'text-xl'
                        : 'text-sm'
                    }`}
                    style={{ color: form.logoTextColor || '#00388f' }}
                  >
                    {form.portalName || 'Celeste Holidays'}
                  </span>
                  <span className="text-[11px] text-slate-400 block">{form.tagline}</span>
                </div>
              </div>

              <h4
                className="text-sm font-bold text-slate-900"
              >
                Lotus 5-Star Dinner Megayacht Cruise
              </h4>
              <p className="text-xs text-slate-600 line-clamp-2">
                Panoramic night cruise past Ain Dubai with 5-star international buffet and live entertainment.
              </p>

              <button
                type="button"
                className="w-full py-2 rounded-[8px] text-xs font-bold text-white transition bg-[#00388f] hover:bg-[#002a6e] cursor-pointer"
              >
                Book Experience (AED 285)
              </button>
            </div>

            {/* Backend Admin Preview Card */}
            <div
              className="rounded-[12px] p-4 border border-slate-200 space-y-3 transition-colors bg-[#f4f5f8]"
            >
              <span className="text-[11px] uppercase font-mono tracking-widest text-slate-500 block font-bold">
                Backend Admin Panel Card Preview
              </span>

              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-bold uppercase tracking-wider font-mono text-slate-900"
                >
                  Product Catalog Metrics
                </span>
                <span
                  className="px-2 py-0.5 rounded-[6px] text-[11px] font-bold font-mono bg-blue-50 text-[#00388f] border border-blue-200"
                >
                  30 Products Active
                </span>
              </div>

              <p className="text-xs text-slate-600">
                Occupancy tracking and B2B wholesale pricing across Sunset, Dinner, Yacht, and Safari excursions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
