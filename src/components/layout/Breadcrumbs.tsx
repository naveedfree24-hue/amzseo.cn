import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 mb-5">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-[#1D4ED8] dark:hover:text-blue-400 hover:underline font-medium">
                {item.label}
              </Link>
            ) : (
              <span className="text-slate-900 dark:text-slate-100 font-semibold truncate max-w-[260px] sm:max-w-md">{item.label}</span>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function buildBreadcrumbJsonLd(
  origin: string,
  items: Array<{ name: string; path?: string }>
): Record<string, unknown> {
  const cleanOrigin = origin.replace(/\/$/, '');
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => {
      const normalizedPath =
        item.path === '/en' || item.path === '/en/' ? '/' : item.path;
      return {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        ...(normalizedPath ? { item: `${cleanOrigin}${normalizedPath}` } : {}),
      };
    }),
  };
}
