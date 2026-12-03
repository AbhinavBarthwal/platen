import type { SVGProps } from 'react';
import type { ThemeMode } from '../../types/page';

type IconProps = SVGProps<SVGSVGElement>;

const baseProps: IconProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ExportShareIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M12 15V4" />
      <path d="M8 8l4-4 4 4" />
      <path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
    </svg>
  );
}

/* 1. Sound: mechanical speaker cone with dual acoustic arcs */
export function SoundIcon({ muted = false, ...props }: IconProps & { muted?: boolean }) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M4.5 9.5h3.2l4.3-3.8v12.6L7.7 14.5H4.5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" />
      {muted ? (
        <>
          <path d="M16 9.5l4 5" />
          <path d="M20 9.5l-4 5" />
        </>
      ) : (
        <>
          <path d="M15.5 9.2a4.2 4.2 0 0 1 0 5.6" />
          <path d="M18.3 6.8a7.4 7.4 0 0 1 0 10.4" />
        </>
      )}
    </svg>
  );
}

/* 2. Prompts/ideas: crisp spark / card prompt symbol */
export function PromptsIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M12 3.5l1.7 4.8L18.5 10l-4.8 1.7L12 16.5l-1.7-4.8L5.5 10l4.8-1.7L12 3.5z" />
      <path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" />
    </svg>
  );
}

/* 3. Pages: layered sheets with rounded top corner silhouette */
export function PagesIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M7 6.5V5a2 2 0 0 1 2-2h7.5L20 6.5V16a2 2 0 0 1-2 2h-1.5" />
      <rect x="4" y="7" width="12.5" height="14" rx="2" />
      <path d="M7.5 11.5h5.5" />
      <path d="M7.5 15h4" />
    </svg>
  );
}

/* 4. Find: magnifier over typed line */
export function FindIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="10.5" cy="10.5" r="5.75" />
      <path d="M15 15l4.75 4.75" />
      <path d="M8.5 10.5h4" />
    </svg>
  );
}

/* 5. Style: typewriter ribbon / paper swatch & nib */
export function StyleIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="8" cy="15.5" r="3" />
      <circle cx="16" cy="15.5" r="3" />
      <path d="M8 12.5V8.5a4 4 0 0 1 8 0v4" />
      <path d="M11 15.5h2" />
    </svg>
  );
}

/* 6. Theme: desk lamp / sun-moon toggle */
export function ThemeIcon({ theme, ...props }: IconProps & { theme: ThemeMode }) {
  if (theme === 'night') {
    return (
      <svg {...baseProps} {...props}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 3.5v2" />
        <path d="M12 18.5v2" />
        <path d="M3.5 12h2" />
        <path d="M18.5 12h2" />
        <path d="M6 6l1.4 1.4" />
        <path d="M16.6 16.6L18 18" />
        <path d="M18 6l-1.4 1.4" />
        <path d="M7.4 16.6L6 18" />
      </svg>
    );
  }
  return (
    <svg {...baseProps} {...props}>
      <path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7z" />
    </svg>
  );
}

export function CarriageTGlyph(props: IconProps) {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M3.5 3.5h9" />
      <path d="M8 3.5v9.5" />
      <path d="M6 13h4" />
    </svg>
  );
}
