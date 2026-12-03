import {
  DEFAULT_PAGE_SETTINGS,
  type Page,
  type PageSettings,
} from '../types/page';

const DB_NAME = 'platen-db';
const DB_VERSION = 1;
const STORE_NAME = 'pages';
const ACTIVE_PAGE_KEY = 'platen:active-page-id';
const FALLBACK_PAGES_KEY = 'platen:pages-fallback';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `page-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createPageRecord(overrides?: {
  title?: string;
  text?: string;
  settings?: Partial<PageSettings>;
}): Page {
  const now = Date.now();
  return {
    id: generateId(),
    title: overrides?.title?.trim() || 'Untitled page',
    text: overrides?.text ?? '',
    createdAt: now,
    updatedAt: now,
    settings: {
      ...DEFAULT_PAGE_SETTINGS,
      ...overrides?.settings,
    },
  };
}

export function normalizePageRecord(raw: Partial<Page>): Page {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : generateId(),
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim()
        : 'Untitled page',
    text: typeof raw.text === 'string' ? raw.text : '',
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    settings: {
      ...DEFAULT_PAGE_SETTINGS,
      ...(raw.settings ?? {}),
    },
  };
}

export function derivePageDisplayTitle(page: Page): string {
  if (page.title && page.title !== 'Untitled page') {
    return page.title;
  }
  const firstLine = page.text
    .split('\n')
    .map((line) => line.replace(/\u0336/g, '').trim())
    .find((line) => line.length > 0);
  if (!firstLine) {
    return 'Untitled page';
  }
  return firstLine.length > 42 ? `${firstLine.slice(0, 42)}…` : firstLine;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readFallbackPages(): Page[] {
  try {
    const raw = localStorage.getItem(FALLBACK_PAGES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizePageRecord(item));
  } catch {
    return [];
  }
}

function writeFallbackPages(pages: Page[]): void {
  try {
    localStorage.setItem(FALLBACK_PAGES_KEY, JSON.stringify(pages));
  } catch {
    /* Ignore quota/private-mode storage failure. */
  }
}

export function readSyncCachedPages(): Page[] {
  const cached = readFallbackPages();
  cached.sort((a, b) => b.updatedAt - a.updatedAt);
  return cached;
}

export function writeSyncCachedPages(pages: Page[]): void {
  writeFallbackPages(pages);
}

export async function loadAllPages(): Promise<Page[]> {
  const db = await openDb();
  if (!db) {
    const fallback = readFallbackPages();
    fallback.sort((a, b) => b.updatedAt - a.updatedAt);
    return fallback;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result)
          ? req.result.map((p) => normalizePageRecord(p))
          : [];
        items.sort((a, b) => b.updatedAt - a.updatedAt);
        db.close();
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        const fallback = readFallbackPages();
        fallback.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(fallback);
      };
    } catch {
      db.close();
      resolve(readFallbackPages());
    }
  });
}

export async function savePageRecord(page: Page): Promise<void> {
  const normalized = normalizePageRecord(page);
  const db = await openDb();
  if (!db) {
    const existing = readFallbackPages().filter((p) => p.id !== normalized.id);
    writeFallbackPages([normalized, ...existing]);
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(normalized);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        const existing = readFallbackPages().filter(
          (p) => p.id !== normalized.id
        );
        writeFallbackPages([normalized, ...existing]);
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function deletePageRecord(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    writeFallbackPages(readFallbackPages().filter((p) => p.id !== id));
    return;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function getStoredActivePageId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_PAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredActivePageId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_PAGE_KEY, id);
  } catch {
    /* Ignore storage errors. */
  }
}
