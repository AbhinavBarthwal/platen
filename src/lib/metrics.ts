/**
 * Privacy-first local aggregate metrics.
 * Never logs keystrokes, note text, titles, or personal identifiers.
 * Never sends data over the network.
 */

const METRICS_KEY = 'platen:metrics';

export interface PlatenMetrics {
  visitDates: string[];
  sessionsStarted: number;
  sessions50PlusChars: number;
  exportsCompleted: number;
  lastTimeToFirstKeystrokeMs: number | null;
}

const DEFAULT_METRICS: PlatenMetrics = {
  visitDates: [],
  sessionsStarted: 0,
  sessions50PlusChars: 0,
  exportsCompleted: 0,
  lastTimeToFirstKeystrokeMs: null,
};

function readMetrics(): PlatenMetrics {
  try {
    const raw = localStorage.getItem(METRICS_KEY);
    if (!raw) return { ...DEFAULT_METRICS };
    const parsed = JSON.parse(raw) as Partial<PlatenMetrics>;
    return {
      visitDates: Array.isArray(parsed.visitDates) ? parsed.visitDates : [],
      sessionsStarted:
        typeof parsed.sessionsStarted === 'number' ? parsed.sessionsStarted : 0,
      sessions50PlusChars:
        typeof parsed.sessions50PlusChars === 'number'
          ? parsed.sessions50PlusChars
          : 0,
      exportsCompleted:
        typeof parsed.exportsCompleted === 'number'
          ? parsed.exportsCompleted
          : 0,
      lastTimeToFirstKeystrokeMs:
        typeof parsed.lastTimeToFirstKeystrokeMs === 'number'
          ? parsed.lastTimeToFirstKeystrokeMs
          : null,
    };
  } catch {
    return { ...DEFAULT_METRICS };
  }
}

function writeMetrics(m: PlatenMetrics): void {
  try {
    localStorage.setItem(METRICS_KEY, JSON.stringify(m));
  } catch {
    /* Ignore storage errors. */
  }
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function recordSessionVisit(): void {
  const m = readMetrics();
  const today = todayIsoDate();
  const cutoff = new Date(Date.now() - 7 * 86400 * 1000)
    .toISOString()
    .slice(0, 10);
  const recentDates = m.visitDates.filter((d) => d >= cutoff);
  if (!recentDates.includes(today)) {
    recentDates.push(today);
  }
  writeMetrics({
    ...m,
    visitDates: recentDates,
    sessionsStarted: m.sessionsStarted + 1,
  });
}

export function recordFirstKeystrokeLatency(ms: number): void {
  const m = readMetrics();
  writeMetrics({
    ...m,
    lastTimeToFirstKeystrokeMs: Math.max(0, Math.round(ms)),
  });
}

export function recordSessionReached50Chars(): void {
  const m = readMetrics();
  writeMetrics({
    ...m,
    sessions50PlusChars: m.sessions50PlusChars + 1,
  });
}

export function recordExportCompleted(): void {
  const m = readMetrics();
  writeMetrics({
    ...m,
    exportsCompleted: m.exportsCompleted + 1,
  });
}
