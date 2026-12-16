import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuditResult, UserProfile } from '../types/seo.ts';

interface AnonymousHistoryEntry {
  id: string;
  targetUrl: string;
  finalUrl: string;
  overallScore: number;
  auditedAt: string;
  audit: AuditResult;
}

interface AppContextValue {
  authToken: string | null;
  user: UserProfile | null;
  setAuthSession: (token: string | null, user: UserProfile | null) => void;
  logout: () => Promise<void>;
  activeAudit: AuditResult | null;
  setActiveAudit: (audit: AuditResult | null) => void;
  anonymousHistory: AnonymousHistoryEntry[];
  saveAnonymousAudit: (audit: AuditResult) => void;
  deleteAnonymousAudit: (id: string) => void;
}

const ANON_HISTORY_KEY = 'seo_inspector_anon_history_v1';

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  // Auth token kept strictly in React memory (never persisted in localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeAudit, setActiveAudit] = useState<AuditResult | null>(null);
  const [anonymousHistory, setAnonymousHistory] = useState<AnonymousHistoryEntry[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(ANON_HISTORY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validEntries = parsed.slice(0, 12);
          setAnonymousHistory(validEntries);
          if (validEntries[0]?.audit) {
            setActiveAudit(validEntries[0].audit);
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setAuthSession = useCallback((token: string | null, nextUser: UserProfile | null) => {
    setAuthToken(token);
    setUser(nextUser);
  }, []);

  const logout = useCallback(async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
    setAuthToken(null);
    setUser(null);
  }, [authToken]);

  const saveAnonymousAudit = useCallback((audit: AuditResult) => {
    setActiveAudit(audit);
    setAnonymousHistory((prev) => {
      const entry: AnonymousHistoryEntry = {
        id: audit.id,
        targetUrl: audit.targetUrl,
        finalUrl: audit.finalUrl,
        overallScore: audit.overallScore,
        auditedAt: audit.auditedAt,
        audit,
      };
      const next = [entry, ...prev.filter((item) => item.id !== audit.id)].slice(0, 10);
      try {
        localStorage.setItem(ANON_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  const deleteAnonymousAudit = useCallback((id: string) => {
    setAnonymousHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(ANON_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  return (
    <AppContext.Provider
      value={{
        authToken,
        user,
        setAuthSession,
        logout,
        activeAudit,
        setActiveAudit,
        anonymousHistory,
        saveAnonymousAudit,
        deleteAnonymousAudit,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used inside AppProvider');
  return ctx;
}
