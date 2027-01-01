import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

interface StorefrontBreadcrumbProps {
  items: BreadcrumbItem[];
  backLabel?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  variant?: 'light' | 'dark';
}

export const StorefrontBreadcrumb: React.FC<StorefrontBreadcrumbProps> = ({
  items,
  backLabel,
  onBack,
  rightSlot,
  className = '',
  containerClassName = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3',
  variant = 'light',
}) => {
  const isDark = variant === 'dark';

  const barSurface = isDark
    ? 'bg-slate-950/90 border-b border-white/10 text-slate-300'
    : 'bg-slate-50 border-b border-slate-200 text-slate-600';

  const backButtonStyle = isDark
    ? 'text-amber-400 hover:text-amber-300'
    : 'text-blue-600 hover:text-blue-800';

  const linkStyle = isDark
    ? 'text-slate-300 hover:text-white'
    : 'text-slate-500 hover:text-blue-600';

  const dividerStyle = isDark ? 'text-slate-700' : 'text-slate-300';
  const chevronStyle = isDark ? 'text-slate-500' : 'text-slate-400';
  const activeStyle = isDark ? 'text-white' : 'text-slate-900';

  return (
    <div className={`${barSurface} ${className}`}>
      <div
        className={`${containerClassName} flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between`}
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 min-w-0 w-full sm:flex-1">
          {onBack && backLabel && (
            <>
              <button
                type="button"
                onClick={onBack}
                className={`inline-flex items-center gap-1 min-h-[36px] py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${backButtonStyle}`}
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>{backLabel}</span>
              </button>
              <span className={`hidden sm:inline shrink-0 ${dividerStyle}`} aria-hidden="true">
                |
              </span>
            </>
          )}

          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap sm:flex-nowrap gap-x-1.5 gap-y-1 text-xs min-w-0 max-w-full"
          >
            <ol className="flex items-center flex-wrap sm:flex-nowrap gap-x-1.5 gap-y-1 min-w-0 max-w-full">
              {items.map((item, idx) => {
                const isLast = idx === items.length - 1;
                return (
                  <li
                    key={`${item.label}-${idx}`}
                    className={`flex items-center gap-1.5 ${isLast ? 'min-w-0 max-w-full' : 'shrink-0'}`}
                  >
                    {idx > 0 && (
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${chevronStyle}`}
                        aria-hidden="true"
                      />
                    )}
                    {isLast || !item.onClick ? (
                      <span
                        className={`font-semibold truncate block max-w-[200px] min-[420px]:max-w-[280px] sm:max-w-[340px] lg:max-w-[440px] ${activeStyle}`}
                        aria-current={isLast ? 'page' : undefined}
                        title={item.label}
                      >
                        {item.label}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={item.onClick}
                        className={`inline-flex items-center min-h-[32px] py-0.5 font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${linkStyle}`}
                      >
                        {item.label}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>

        {rightSlot && (
          <div className="flex items-center flex-wrap gap-2 shrink-0 w-full sm:w-auto justify-between sm:justify-end">
            {rightSlot}
          </div>
        )}
      </div>
    </div>
  );
};
