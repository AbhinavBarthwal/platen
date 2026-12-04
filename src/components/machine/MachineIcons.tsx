import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;

const line: P = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function BackIcon(props: P) {
  return (
    <svg {...line} {...props}>
      <path d="M19.5 12H5" />
      <path d="M10.5 6.5 5 12l5.5 5.5" />
    </svg>
  );
}

export function ShareIcon(props: P) {
  return (
    <svg {...line} {...props}>
      <path d="M12 14.5V3.8" />
      <path d="M8.3 7.3 12 3.6l3.7 3.7" />
      <path d="M8.5 10H6.8A1.8 1.8 0 0 0 5 11.8v6.9a1.8 1.8 0 0 0 1.8 1.8h10.4a1.8 1.8 0 0 0 1.8-1.8v-6.9a1.8 1.8 0 0 0-1.8-1.8h-1.7" />
    </svg>
  );
}

export function ChevronIcon(props: P) {
  return (
    <svg {...line} {...props}>
      <path d="m9.5 6.5 5.5 5.5-5.5 5.5" />
    </svg>
  );
}

/** The BOX: a little typewriter seen from the front (filled). */
export function TrayIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.3} {...props}>
      <path d="M7 9.2V6.6c0-.6.5-1.1 1.1-1.1h7.8c.6 0 1.1.5 1.1 1.1v2.6" fill="none" />
      <path d="M8.6 7.4h6.8" />
      <path
        d="M3.6 11.2c0-1.1.9-2 2-2h12.8c1.1 0 2 .9 2 2v6.1c0 .9-.7 1.6-1.6 1.6H5.2c-.9 0-1.6-.7-1.6-1.6z"
        fill="currentColor"
      />
      <path d="M6.4 12.6h1.3M9.4 12.6h1.3M12.4 12.6h1.3M15.4 12.6h1.3M7.9 15.3h8.2" stroke="var(--icon-cut, #fff)" strokeWidth={1.1} />
    </svg>
  );
}

export function FlowerIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.25} {...props}>
      <circle cx="12" cy="7.6" r="1.25" />
      <path d="M12 6.3c-.3-1.5.3-2.7 1.4-2.7s1.4 1.5.3 2.6" />
      <path d="M13.3 7c1.3-.9 2.7-.6 3 .4.3 1.1-1 1.8-2.6 1.4" />
      <path d="M13 8.8c1 1.1.9 2.5-.1 2.9-1 .3-1.8-.8-1.6-2.3" />
      <path d="M11 8.8c-1.2.9-2.6.6-2.9-.4-.3-1.1 1-1.8 2.6-1.4" />
      <path d="M10.7 7c-1.1-1-1-2.4 0-2.8 1-.4 1.9.6 1.6 2.1" />
      <path d="M12 11.5v9" />
      <path d="M12 16.2c1.6-.2 2.9-1.3 3.4-2.9-1.6.1-3 1.1-3.4 2.9z" />
      <path d="M12 18c-1.5-.1-2.7-1.1-3.2-2.6 1.5 0 2.8 1 3.2 2.6z" />
    </svg>
  );
}

export function PageIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.5} {...props}>
      <path d="M7.2 3.6h7.3l3.3 3.4v12.3c0 .6-.5 1.1-1.1 1.1H7.2c-.6 0-1.1-.5-1.1-1.1V4.7c0-.6.5-1.1 1.1-1.1z" />
      <path d="M14.3 3.8v3.4h3.3" />
    </svg>
  );
}

export function FindIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.4} {...props}>
      <circle cx="10.6" cy="10.6" r="6.4" />
      <path d="m15.3 15.3 4.6 4.6" />
      <circle cx="10.6" cy="8.4" r="1.15" />
      <circle cx="8.5" cy="11.7" r="1.15" />
      <circle cx="12.7" cy="11.7" r="1.15" />
    </svg>
  );
}

export function LampIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.35} {...props}>
      <path d="M7.5 20.4h6" />
      <path d="M10.5 20.4v-1.2" />
      <path d="M10.5 19.2 7.6 12.4l5.3-4.2" />
      <circle cx="7.6" cy="12.4" r="0.9" />
      <path d="m12.2 5.2 4.7-1.6 2.2 5.6-4.8 1.2z" />
      <path d="M15.6 10.6c.5 1 .2 1.8-.6 2" />
    </svg>
  );
}

/** Ink dot: a little ribbon spool, filled. */
export function InkIcon(props: P) {
  return (
    <svg {...line} {...props}>
      <circle cx="12" cy="12" r="6.2" fill="currentColor" stroke="none" />
      <path d="M9.4 14.4 14.6 9.2" stroke="var(--icon-cut, #fff)" strokeWidth={1.4} />
    </svg>
  );
}

export function PlusIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.1} {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </svg>
  );
}

export function StopwatchIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.4} {...props}>
      <circle cx="12" cy="13.2" r="7" />
      <path d="M12 13.2 14.6 10.6" />
      <path d="M10.3 3.6h3.4" />
      <path d="M12 3.6v2.6" />
    </svg>
  );
}

export function CloseIcon(props: P) {
  return (
    <svg {...line} strokeWidth={1.4} {...props}>
      <path d="m7 7 10 10M17 7 7 17" />
    </svg>
  );
}
