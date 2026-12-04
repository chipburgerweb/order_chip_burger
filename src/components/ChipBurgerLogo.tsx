interface ChipBurgerLogoProps {
  /** Compact horizontal-friendly sizing for header/navbar vs stacked hero/admin sizes */
  size?: 'nav' | 'hero' | 'admin' | 'footer';
  /** When placed on dark maroon surfaces (e.g. footer), wraps the untouched original logo in a clean warm-cream card so original colors stay 100% preserved and visible */
  onDarkSurface?: boolean;
  className?: string;
}

const SIZE_DIMENSIONS: Record<NonNullable<ChipBurgerLogoProps['size']>, { width: string; height: string }> = {
  nav: { width: 'w-[126px] sm:w-[144px]', height: 'h-auto' },
  hero: { width: 'w-[170px] sm:w-[205px]', height: 'h-auto' },
  admin: { width: 'w-[164px]', height: 'h-auto' },
  footer: { width: 'w-[146px]', height: 'h-auto' },
};

/**
 * Custom transparent SVG replicating the official "Chip Burger — premium taste" brand mark:
 * - Maroon (#7A1C1C) domed top bun with 7 white sesame dots
 * - Dark chocolate-maroon (#581414) wavy ribbon underneath
 * - Bold script/serif "Chip Burger" lettering (#581414)
 * - Elongated maroon pill (#7A1C1C) containing white "premium taste"
 * Background outside the mark is strictly transparent, and brand colors are never inverted.
 */
export function ChipBurgerLogo({
  size = 'nav',
  onDarkSurface = false,
  className = '',
}: ChipBurgerLogoProps) {
  const dim = SIZE_DIMENSIONS[size];

  const svgMark = (
    <svg
      viewBox="0 0 320 232"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Chip Burger — premium taste"
      className={`${dim.width} ${dim.height} block shrink-0 select-none overflow-visible`}
    >
      {/* Top Bun Dome (#7A1C1C) */}
      <path
        d="M42 97 C42 36, 102 10, 160 10 C218 10, 278 36, 278 97 C278 105, 271 109, 262 109 L58 109 C49 109, 42 105, 42 97 Z"
        fill="#7A1C1C"
      />

      {/* 7 White Sesame Seeds positioned like the official mark */}
      <circle cx="92" cy="74" r="5.5" fill="#FFFFFF" />
      <circle cx="136" cy="43" r="4.4" fill="#FFFFFF" />
      <circle cx="136" cy="65" r="4.8" fill="#FFFFFF" />
      <circle cx="169" cy="28" r="4.5" fill="#FFFFFF" />
      <circle cx="161" cy="54" r="6.6" fill="#FFFFFF" />
      <circle cx="204" cy="48" r="7.6" fill="#FFFFFF" />
      <circle cx="201" cy="83" r="5.8" fill="#FFFFFF" />

      {/* Wavy Dark Chocolate-Maroon Ribbon (#581414) */}
      <path
        d="M34 118 C27 118, 22 126, 25 135 C28 144, 38 146, 48 139 C61 130, 74 130, 88 138 C105 148, 121 146, 136 137 C150 129, 166 129, 180 138 C196 148, 214 147, 230 138 C244 130, 258 131, 271 140 C282 147, 293 144, 296 134 C298 125, 292 118, 283 118 L34 118 Z"
        fill="#581414"
      />

      {/* Bold Serif-Script Wordmark: Chip Burger (#581414) */}
      <text
        x="160"
        y="184"
        textAnchor="middle"
        fill="#581414"
        fontSize="49"
        fontWeight="700"
        style={{
          fontFamily: "'Lobster', 'Playfair Display', Georgia, serif",
          letterSpacing: '-0.01em',
        }}
      >
        Chip Burger
      </text>

      {/* Pill Badge (#7A1C1C) with White "premium taste" */}
      <rect x="33" y="196" width="254" height="31" rx="15.5" fill="#7A1C1C" />
      <text
        x="160"
        y="217"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="18.5"
        fontWeight="600"
        style={{
          fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
          letterSpacing: '0.07em',
        }}
      >
        premium taste
      </text>
    </svg>
  );

  if (onDarkSurface) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-[#FAF6F0] px-3.5 py-2 shadow-sm border border-[#D49A2A]/35 ${className}`}
      >
        {svgMark}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center bg-transparent ${className}`}>
      {svgMark}
    </span>
  );
}
