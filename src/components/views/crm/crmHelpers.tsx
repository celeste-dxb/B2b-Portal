import React from 'react';
import {
  MessageSquare,
  Globe,
  Instagram,
  Facebook,
  Search,
  Video
} from 'lucide-react';
import { CrmLeadPlatform } from '../../../types';
import { CRM_PLATFORM_META } from '../../../data/mockCrmData';

export const formatAed = (value: number): string =>
  `AED ${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })}`;

export const PlatformIcon: React.FC<{
  platform: CrmLeadPlatform;
  className?: string;
}> = ({ platform, className = 'w-3.5 h-3.5' }) => {
  switch (platform) {
    case 'whatsapp':
      return <MessageSquare className={className} style={{ color: CRM_PLATFORM_META.whatsapp.accentHex }} />;
    case 'facebook':
      return <Facebook className={className} style={{ color: CRM_PLATFORM_META.facebook.accentHex }} />;
    case 'instagram':
      return <Instagram className={className} style={{ color: CRM_PLATFORM_META.instagram.accentHex }} />;
    case 'google':
      return <Search className={className} style={{ color: CRM_PLATFORM_META.google.accentHex }} />;
    case 'tiktok':
      return <Video className={className} style={{ color: CRM_PLATFORM_META.tiktok.accentHex }} />;
    case 'website':
    default:
      return <Globe className={className} style={{ color: CRM_PLATFORM_META.website.accentHex }} />;
  }
};

export const PlatformLabel: React.FC<{
  platform: CrmLeadPlatform;
  short?: boolean;
}> = ({ platform, short = false }) => {
  const meta = CRM_PLATFORM_META[platform];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      <PlatformIcon platform={platform} className="w-3.5 h-3.5 shrink-0" />
      <span>{short ? meta.shortLabel : meta.label}</span>
    </span>
  );
};
