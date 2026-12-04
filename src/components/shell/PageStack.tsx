import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, type Location } from 'react-router-dom';
import styles from './PageStack.module.css';

export type PagePhase = 'idle' | 'enter-push' | 'exit-push' | 'enter-pop' | 'exit-pop';

const PhaseContext = createContext<PagePhase>('idle');

/** Where this screen is in an iOS-style push / pop slide. */
export function usePagePhase(): PagePhase {
  return useContext(PhaseContext);
}

export const PAGE_SLIDE_MS = 440;

function depthOf(path: string): number {
  if (path.startsWith('/write')) return 1;
  if (path === '/' || path.startsWith('/studio')) return 0;
  return -1;
}

interface Item {
  key: string;
  loc: Location;
  phase: PagePhase;
}

/**
 * Keeps the outgoing screen alive while the incoming one slides over it,
 * like UINavigationController. Tabs swap instantly.
 */
export function PageStack({ render }: { render: (loc: Location) => ReactNode }) {
  const location = useLocation();
  const [items, setItems] = useState<Item[]>([
    { key: location.key, loc: location, phase: 'idle' },
  ]);
  const lastPath = useRef(location.pathname);
  const lastKey = useRef(location.key);

  useLayoutEffect(() => {
    if (location.key === lastKey.current) return;
    lastKey.current = location.key;
    const from = depthOf(lastPath.current);
    const to = depthOf(location.pathname);
    lastPath.current = location.pathname;
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduce || from < 0 || to < 0 || from === to) {
      setItems([{ key: location.key, loc: location, phase: 'idle' }]);
      return;
    }
    const push = to > from;
    setItems((prev) => {
      const top = prev[prev.length - 1];
      return [
        { ...top, phase: push ? 'exit-push' : 'exit-pop' },
        { key: location.key, loc: location, phase: push ? 'enter-push' : 'enter-pop' },
      ];
    });
    const t = window.setTimeout(() => {
      setItems((prev) => {
        const top = prev[prev.length - 1];
        return top.key === location.key ? [{ ...top, phase: 'idle' }] : prev;
      });
    }, PAGE_SLIDE_MS + 40);
    return () => window.clearTimeout(t);
  }, [location]);

  return (
    <div
      className={styles.stack}
      onScroll={(e) => {
        // Never let focus-scrolling shove the whole machine off screen.
        const el = e.currentTarget;
        if (el.scrollTop || el.scrollLeft) el.scrollTo(0, 0);
      }}
    >
      {items.map((item) => (
        <div
          key={item.key}
          className={[styles.layer, styles[item.phase.replace('-', '_')] ?? ''].join(' ')}
          aria-hidden={item.phase.startsWith('exit') ? true : undefined}
          inert={item.phase.startsWith('exit') ? true : undefined}
        >
          <PhaseContext.Provider value={item.phase}>{render(item.loc)}</PhaseContext.Provider>
        </div>
      ))}
    </div>
  );
}
