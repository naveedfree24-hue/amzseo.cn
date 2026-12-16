export type AnalyticsEventName =
  | 'page_view'
  | 'analyze_click'
  | 'audit_started'
  | 'audit_completed'
  | 'report_download'
  | 'report_shared'
  | 'signup'
  | 'return_audit';

export interface FunnelMetricsSnapshot {
  counts: Record<AnalyticsEventName, number>;
  lastUpdatedAt: string | null;
}

const STORAGE_KEY = 'naviseo_local_funnel_v1';

const DEFAULT_COUNTS: Record<AnalyticsEventName, number> = {
  page_view: 0,
  analyze_click: 0,
  audit_started: 0,
  audit_completed: 0,
  report_download: 0,
  report_shared: 0,
  signup: 0,
  return_audit: 0,
};

export function getLocalFunnelMetrics(): FunnelMetricsSnapshot {
  if (typeof window === 'undefined') {
    return { counts: { ...DEFAULT_COUNTS }, lastUpdatedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { counts: { ...DEFAULT_COUNTS }, lastUpdatedAt: null };
    const parsed = JSON.parse(raw) as Partial<FunnelMetricsSnapshot>;
    return {
      counts: { ...DEFAULT_COUNTS, ...(parsed.counts ?? {}) },
      lastUpdatedAt: typeof parsed.lastUpdatedAt === 'string' ? parsed.lastUpdatedAt : null,
    };
  } catch {
    return { counts: { ...DEFAULT_COUNTS }, lastUpdatedAt: null };
  }
}

export function trackAnalyticsEvent(event: AnalyticsEventName): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalFunnelMetrics();
    const next: FunnelMetricsSnapshot = {
      counts: {
        ...current.counts,
        [event]: (current.counts[event] ?? 0) + 1,
      },
      lastUpdatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    const win = window as unknown as {
      gtag?: (cmd: string, name: string, params?: Record<string, unknown>) => void;
    };
    if (typeof win.gtag === 'function') {
      win.gtag('event', event, { transport_type: 'beacon' });
    }
  } catch {
    // Ignore storage quota or tracking blockers cleanly
  }
}

export function resetLocalFunnelMetrics(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
