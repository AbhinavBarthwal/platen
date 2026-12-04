import { useEffect, useState } from 'react';

export interface ScreenMetrics {
  /** Visible height (shrinks when a software keyboard opens). */
  vh: number;
  /** Visible viewport scroll offset (iOS pans the layout viewport). */
  offsetTop: number;
  /** Layout width. */
  vw: number;
  /** Tallest height seen at this width — the screen without a keyboard. */
  fullH: number;
}

function read(prevFull: number, prevW: number): ScreenMetrics {
  const vv = typeof window !== 'undefined' ? window.visualViewport : null;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 393;
  const ih = typeof window !== 'undefined' ? window.innerHeight : 852;
  const vh = vv ? vv.height : ih;
  const full = vw === prevW ? Math.max(prevFull, ih) : ih;
  return {
    vh: Math.round(vh),
    offsetTop: vv ? Math.max(0, Math.round(vv.offsetTop)) : 0,
    vw,
    fullH: Math.round(full),
  };
}

/** Viewport metrics that stay correct while mobile keyboards open and close. */
export function useScreenMetrics(): ScreenMetrics {
  const [m, setM] = useState<ScreenMetrics>(() => read(0, -1));

  useEffect(() => {
    let raf = 0;
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setM((prev) => {
          const next = read(prev.fullH, prev.vw);
          return next.vh === prev.vh &&
            next.vw === prev.vw &&
            next.fullH === prev.fullH &&
            next.offsetTop === prev.offsetTop
            ? prev
            : next;
        });
      });
    };
    const vv = window.visualViewport;
    window.addEventListener('resize', sync);
    vv?.addEventListener('resize', sync);
    vv?.addEventListener('scroll', sync);
    sync();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sync);
      vv?.removeEventListener('resize', sync);
      vv?.removeEventListener('scroll', sync);
    };
  }, []);

  return m;
}

export interface MachineGeometry {
  /** Width of the sheet / machine column in px. */
  machineW: number;
  /** Type size on the sheet in px. */
  typeSize: number;
  /** Characters per line. 20 on a phone, like the app; more on big screens. */
  cols: number;
  /** How far the platen rod reaches past the paper on each side. */
  overhang: number;
  /** True when the sheet no longer fills the screen width. */
  wide: boolean;
}

/**
 * Scales the machine from phone to desktop. On a phone the sheet is the full
 * width with a 20-column line exactly like the app; on tablets and desktops
 * the sheet grows (up to 760px), the type grows a little, and the line gets
 * more columns so the margins stay in proportion.
 */
export function machineGeometry(vw: number, size: 'S' | 'M' | 'L'): MachineGeometry {
  const wide = vw > 620;
  const machineW = wide ? Math.round(Math.min(760, Math.max(560, vw * 0.56))) : vw;
  const base = Math.min(21, Math.max(15, machineW * 0.0435));
  const k = size === 'S' ? 0.9 : size === 'L' ? 1.12 : 1;
  const typeSize = Math.round(base * k * 10) / 10;
  const cell = typeSize * 0.6;
  const cols = Math.max(20, Math.min(44, Math.floor((machineW * 0.54) / cell)));
  const overhang = wide ? Math.min(36, Math.round((vw - machineW) / 2 - 8)) : 0;
  return { machineW, typeSize, cols, overhang: Math.max(0, overhang), wide };
}

/** Type size for the sheet, scaled with the machine width like the app. */
export function typeSizeFor(vw: number, size: 'S' | 'M' | 'L'): number {
  return machineGeometry(vw, size).typeSize;
}
