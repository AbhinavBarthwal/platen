import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createPageRecord,
  deletePageRecord,
  getStoredActivePageId,
  loadAllPages,
  readSyncCachedPages,
  savePageRecord,
  setStoredActivePageId,
  writeSyncCachedPages,
} from '../lib/storage';
import type { Page, PageSettings } from '../types/page';

const AUTOSAVE_DELAY_MS = 500;

function initSyncState(): { pages: Page[]; activeId: string } {
  const cached = readSyncCachedPages();
  if (cached.length > 0) {
    const savedActive = getStoredActivePageId();
    const target =
      (savedActive && cached.find((p) => p.id === savedActive)) || cached[0];
    return { pages: cached, activeId: target.id };
  }
  const fresh = createPageRecord();
  setStoredActivePageId(fresh.id);
  return { pages: [fresh], activeId: fresh.id };
}

export function usePages() {
  const initialRef = useRef<{ pages: Page[]; activeId: string } | null>(null);
  if (!initialRef.current) {
    initialRef.current = initSyncState();
  }

  const [pages, setPages] = useState<Page[]>(initialRef.current.pages);
  const [activeId, setActiveId] = useState<string>(initialRef.current.activeId);

  const pendingSaveRef = useRef<Page | null>(null);
  const timerRef = useRef<number | null>(null);
  const hasLocalEditsRef = useRef(false);

  const flushPendingSave = useCallback(async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const pageToSave = pendingSaveRef.current;
    if (pageToSave) {
      pendingSaveRef.current = null;
      await savePageRecord(pageToSave);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function hydrateFromIdb() {
      const loaded = await loadAllPages();
      if (cancelled || hasLocalEditsRef.current) return;
      if (loaded.length > 0) {
        const savedActive = getStoredActivePageId();
        const target =
          (savedActive && loaded.find((p) => p.id === savedActive)) || loaded[0];
        setStoredActivePageId(target.id);
        writeSyncCachedPages(loaded);
        setPages(loaded);
        setActiveId(target.id);
      } else {
        // Persist the initial starter page cleanly into IndexedDB.
        const starter = initialRef.current?.pages[0];
        if (starter) {
          await savePageRecord(starter);
          writeSyncCachedPages([starter]);
        }
      }
    }
    void hydrateFromIdb();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onUnload = () => {
      if (pendingSaveRef.current) {
        void savePageRecord(pendingSaveRef.current);
      }
    };
    window.addEventListener('pagehide', onUnload);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('pagehide', onUnload);
      window.removeEventListener('beforeunload', onUnload);
      void flushPendingSave();
    };
  }, [flushPendingSave]);

  const scheduleAutosave = useCallback((updatedPage: Page) => {
    pendingSaveRef.current = updatedPage;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      const toSave = pendingSaveRef.current;
      pendingSaveRef.current = null;
      if (toSave) {
        void savePageRecord(toSave);
      }
    }, AUTOSAVE_DELAY_MS);
  }, []);

  const activePage =
    pages.find((p) => p.id === activeId) ?? pages[0] ?? createPageRecord();

  const updateActiveText = useCallback(
    (nextText: string) => {
      hasLocalEditsRef.current = true;
      const now = Date.now();
      setPages((prev) => {
        const current = prev.find((p) => p.id === activeId) ?? prev[0];
        if (!current) return prev;
        const updated: Page = { ...current, text: nextText, updatedAt: now };
        const nextList = prev.map((p) => (p.id === current.id ? updated : p));
        writeSyncCachedPages(nextList);
        scheduleAutosave(updated);
        return nextList;
      });
    },
    [activeId, scheduleAutosave]
  );

  const updateActiveSettings = useCallback(
    (patch: Partial<PageSettings>) => {
      hasLocalEditsRef.current = true;
      const now = Date.now();
      setPages((prev) => {
        const current = prev.find((p) => p.id === activeId) ?? prev[0];
        if (!current) return prev;
        const updated: Page = {
          ...current,
          updatedAt: now,
          settings: { ...current.settings, ...patch },
        };
        const nextList = prev.map((p) => (p.id === current.id ? updated : p));
        writeSyncCachedPages(nextList);
        void savePageRecord(updated);
        return nextList;
      });
    },
    [activeId]
  );

  const createPage = useCallback(
    async (overrides?: { title?: string; text?: string }) => {
      hasLocalEditsRef.current = true;
      await flushPendingSave();
      const baseSettings = activePage?.settings;
      const fresh = createPageRecord({
        title: overrides?.title,
        text: overrides?.text,
        settings: baseSettings,
      });
      await savePageRecord(fresh);
      setStoredActivePageId(fresh.id);
      setPages((prev) => {
        const nextList = [fresh, ...prev];
        writeSyncCachedPages(nextList);
        return nextList;
      });
      setActiveId(fresh.id);
      return fresh;
    },
    [activePage?.settings, flushPendingSave]
  );

  const selectPage = useCallback(
    async (id: string) => {
      hasLocalEditsRef.current = true;
      await flushPendingSave();
      setStoredActivePageId(id);
      setActiveId(id);
    },
    [flushPendingSave]
  );

  const renamePage = useCallback(async (id: string, nextTitle: string) => {
    hasLocalEditsRef.current = true;
    const trimmed = nextTitle.trim() || 'Untitled page';
    const now = Date.now();
    let updatedTarget: Page | null = null;
    setPages((prev) => {
      const nextList = prev.map((p) => {
        if (p.id === id) {
          updatedTarget = { ...p, title: trimmed, updatedAt: now };
          return updatedTarget;
        }
        return p;
      });
      writeSyncCachedPages(nextList);
      return nextList;
    });
    if (updatedTarget) {
      await savePageRecord(updatedTarget);
    }
  }, []);

  const deletePage = useCallback(
    async (id: string) => {
      hasLocalEditsRef.current = true;
      await flushPendingSave();
      await deletePageRecord(id);

      const remaining = pages.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const fresh = createPageRecord({ settings: activePage?.settings });
        await savePageRecord(fresh);
        setStoredActivePageId(fresh.id);
        writeSyncCachedPages([fresh]);
        setPages([fresh]);
        setActiveId(fresh.id);
        return fresh.id;
      }

      writeSyncCachedPages(remaining);
      setPages(remaining);
      if (activeId === id) {
        setStoredActivePageId(remaining[0].id);
        setActiveId(remaining[0].id);
      }
      return remaining[0].id;
    },
    [activeId, activePage?.settings, flushPendingSave, pages]
  );

  return {
    pages,
    activePage,
    ready: true,
    updateActiveText,
    updateActiveSettings,
    createPage,
    selectPage,
    renamePage,
    deletePage,
    flushPendingSave,
  };
}
