interface BrandLogoProps {
  className?: string;
}

/**
 * Bespoke miniature keepsake mark: a corked glass jar holding two softly
 * glowing paper chits, a golden sparkle, and a tiny lavender butterfly.
 */
export function BrandLogo({ className = 'w-8 h-8' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ltk-glass" x1="12" y1="16" x2="34" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff9ec" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#f5e6c4" stopOpacity="0.58" />
          <stop offset="100%" stopColor="#e1d6f0" stopOpacity="0.52" />
        </linearGradient>
        <linearGradient id="ltk-cork" x1="18" y1="9" x2="29" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d8b07b" />
          <stop offset="100%" stopColor="#b0844e" />
        </linearGradient>
      </defs>

      {/* Soft warm halo behind jar */}
      <circle cx="22.5" cy="28" r="14" fill="#f3dca1" fillOpacity="0.22" />

      {/* Cork stopper */}
      <rect x="17.5" y="9.5" width="10" height="5.5" rx="2" fill="url(#ltk-cork)" stroke="#8e6536" strokeWidth="1" />

      {/* Glass neck & rounded lip */}
      <path
        d="M15.5 16.2C15.5 15.1 16.4 14.5 17.5 14.5H27.5C28.6 14.5 29.5 15.1 29.5 16.2C29.5 17.1 28.8 17.7 28 17.9V19.6C32.4 20.8 34.5 24.4 34.5 29.8V35.2C34.5 39.2 31.3 42.5 27.2 42.5H17.8C13.7 42.5 10.5 39.2 10.5 35.2V29.8C10.5 24.4 12.6 20.8 17 19.6V17.9C16.2 17.7 15.5 17.1 15.5 16.2Z"
        fill="url(#ltk-glass)"
        stroke="#8c6d3f"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />

      {/* Twine ribbon around jar neck */}
      <path
        d="M16.4 18.6C19.5 19.4 25.5 19.4 28.6 18.6"
        stroke="#b0893b"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Folded warm gold gratitude chit inside */}
      <rect
        x="14.5"
        y="30.2"
        width="10.2"
        height="7.6"
        rx="1.6"
        transform="rotate(-10 14.5 30.2)"
        fill="#f7e2a8"
        stroke="#b88c3c"
        strokeWidth="1.05"
      />

      {/* Folded soft lavender reflection chit inside */}
      <rect
        x="21.4"
        y="28.6"
        width="9.4"
        height="7.8"
        rx="1.6"
        transform="rotate(14 21.4 28.6)"
        fill="#dfd3f0"
        stroke="#7b689b"
        strokeWidth="1.05"
      />

      {/* Little heart dot glow inside jar */}
      <circle cx="22.5" cy="25.5" r="1.4" fill="#d9aa4e" fillOpacity="0.85" />

      {/* Delicate glass reflection highlight */}
      <path
        d="M14.2 26.8C13.6 28.4 13.6 31.8 13.9 34.4"
        stroke="#FFFFFF"
        strokeOpacity="0.82"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Tiny 4-point golden sparkle near top-left */}
      <path
        d="M9 12.2L9.8 14.4L12 15.2L9.8 16L9 18.2L8.2 16L6 15.2L8.2 14.4L9 12.2Z"
        fill="#d9aa4e"
      />
      <circle cx="11.6" cy="10.2" r="1" fill="#e5be69" />

      {/* Dainty lavender butterfly fluttering off top-right */}
      <g transform="translate(36.2 12.8) rotate(16)">
        {/* Left & right upper wings */}
        <path
          d="M0 0C-1.8 -3.6 -6.2 -4.8 -6.6 -1.5C-6.8 0.6 -3.5 1.9 0 0.8Z"
          fill="#a992cf"
        />
        <path
          d="M0 0C1.8 -3.6 6.2 -4.8 6.6 -1.5C6.8 0.6 3.5 1.9 0 0.8Z"
          fill="#9880c2"
        />
        {/* Lower wings */}
        <path
          d="M0 1.1C-1.9 1.6 -4.6 3.4 -3.2 4.8C-2 5.9 -0.5 4.2 0 2.1Z"
          fill="#c4b2e0"
        />
        <path
          d="M0 1.1C1.9 1.6 4.6 3.4 3.2 4.8C2 5.9 0.5 4.2 0 2.1Z"
          fill="#b6a2d6"
        />
        {/* Tiny body */}
        <ellipse cx="0" cy="1.2" rx="0.65" ry="2.2" fill="#5c4c78" />
      </g>
    </svg>
  );
}
