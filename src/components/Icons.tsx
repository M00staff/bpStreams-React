import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = { viewBox: '0 0 24 24', fill: 'currentColor', 'aria-hidden': true } as const;

export const PlayIcon = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.1-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
  </svg>
);

export const PauseIcon = (p: IconProps) => (
  <svg {...base} {...p}>
    <rect x="6" y="4.5" width="4" height="15" rx="1" />
    <rect x="14" y="4.5" width="4" height="15" rx="1" />
  </svg>
);

export const NextIcon = (p: IconProps) => (
  <svg {...base} {...p}>
    <path d="M5 6.27v11.46a1 1 0 0 0 1.53.85L15 13.3V17a1 1 0 0 0 2 0V7a1 1 0 0 0-2 0v3.7L6.53 5.42A1 1 0 0 0 5 6.27Z" />
  </svg>
);

export const PrevIcon = (p: IconProps) => (
  <svg {...base} {...p} style={{ transform: 'scaleX(-1)' }}>
    <path d="M5 6.27v11.46a1 1 0 0 0 1.53.85L15 13.3V17a1 1 0 0 0 2 0V7a1 1 0 0 0-2 0v3.7L6.53 5.42A1 1 0 0 0 5 6.27Z" />
  </svg>
);

export const ChevronLeftIcon = (p: IconProps) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth={2} {...p}>
    <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ExternalIcon = (p: IconProps) => (
  <svg {...base} fill="none" stroke="currentColor" strokeWidth={2} {...p}>
    <path
      d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Animated equalizer bars for the track that is playing. */
export const EqualizerIcon = ({ playing }: { playing: boolean }) => (
  <span className="inline-flex h-4 w-4 items-end gap-[2px]" aria-hidden>
    {[0, 1, 2].map((i) => (
      <span
        key={i}
        className={`w-[3px] rounded-sm bg-current ${playing ? 'animate-eq' : 'h-1.5'}`}
        style={playing ? { animationDelay: `${i * 0.18}s` } : undefined}
      />
    ))}
  </span>
);
