import type { StickerKind } from '@/src/types';

export function ScrapbookStickerIcon({
  kind,
  className = 'w-9 h-9',
}: {
  kind: StickerKind;
  className?: string;
}) {
  switch (kind) {
    case 'sparkle':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M24 4 L27.5 18.5 L42 22 L27.5 25.5 L24 40 L20.5 25.5 L6 22 L20.5 18.5 Z"
            fill="#ecc972"
            stroke="#b0893b"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="37" cy="11" r="2.2" fill="#f7e2a6" />
          <circle cx="11" cy="36" r="1.6" fill="#d9b157" />
        </svg>
      );
    case 'lavender':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 42 C24 30 23 20 25 8" stroke="#6f8069" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="21" cy="13" rx="3.2" ry="2.2" transform="rotate(-24 21 13)" fill="#9e8abf" />
          <ellipse cx="28" cy="16" rx="3.2" ry="2.2" transform="rotate(24 28 16)" fill="#b3a1d1" />
          <ellipse cx="20" cy="21" rx="3.4" ry="2.3" transform="rotate(-22 20 21)" fill="#8e79b2" />
          <ellipse cx="28" cy="25" rx="3.4" ry="2.3" transform="rotate(22 28 25)" fill="#aa97ca" />
          <ellipse cx="25" cy="9" rx="2.6" ry="3.2" fill="#c3b4de" />
          <path d="M24 36 C19 33 17 30 16 27" stroke="#6f8069" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M24 38 C29 35 31 32 32 29" stroke="#6f8069" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M24 23 C19 10 8 8 9 19 C9.6 24 16 26 24 25 Z"
            fill="#c3b1e1"
            stroke="#786399"
            strokeWidth="1.1"
          />
          <path
            d="M24 23 C29 10 40 8 39 19 C38.4 24 32 26 24 25 Z"
            fill="#b7a3d8"
            stroke="#786399"
            strokeWidth="1.1"
          />
          <path
            d="M24 25 C17 26 12 31 15 36 C18 39 22 33 24 27 Z"
            fill="#d9cdef"
            stroke="#786399"
            strokeWidth="1"
          />
          <path
            d="M24 25 C31 26 36 31 33 36 C30 39 26 33 24 27 Z"
            fill="#cfc0e8"
            stroke="#786399"
            strokeWidth="1"
          />
          <line x1="24" y1="18" x2="24" y2="33" stroke="#5b4a78" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M23 18 Q20 13 18 12" stroke="#5b4a78" strokeWidth="1" strokeLinecap="round" />
          <path d="M25 18 Q28 13 30 12" stroke="#5b4a78" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    case 'heart-seal':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#8f3d39" stroke="#6d2825" strokeWidth="1.4" />
          <circle cx="24" cy="24" r="13.5" stroke="#dca79e" strokeOpacity="0.5" strokeWidth="1" />
          <path
            d="M24 31 C24 31 15.5 25.5 15.5 20.5 C15.5 17.8 17.8 16 20 16 C21.8 16 23.2 17 24 18.4 C24.8 17 26.2 16 28 16 C30.2 16 32.5 17.8 32.5 20.5 C32.5 25.5 24 31 24 31 Z"
            fill="#f5dfd9"
          />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M31 10 C22 10 15 17 15 26 C15 35 22 41 31 41 C26 39 22.5 34 22.5 27.5 C22.5 20 27 14 33 11.5 Z"
            fill="#dfd4f0"
            stroke="#7d6aa1"
            strokeWidth="1.2"
          />
          <circle cx="34" cy="21" r="2" fill="#e6c470" />
        </svg>
      );
    case 'leaf':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M11 37 C11 20 23 11 38 10 C37 25 28 37 11 37 Z"
            fill="#a7bda0"
            stroke="#5b7056"
            strokeWidth="1.2"
          />
          <path d="M11 37 C19 29 27 21 37 11" stroke="#5b7056" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M21 27 L20 20" stroke="#5b7056" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M27 21 L32 22" stroke="#5b7056" strokeWidth="0.9" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="9.5" fill="#f3d27d" stroke="#b58b38" strokeWidth="1.2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="24"
              y1="6"
              x2="24"
              y2="11"
              stroke="#c49a45"
              strokeWidth="1.6"
              strokeLinecap="round"
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
        </svg>
      );
    case 'bow':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M24 22 C16 12 6 16 11 24 C14 28 20 24 24 22 Z"
            fill="#e5bfc5"
            stroke="#9f6870"
            strokeWidth="1.2"
          />
          <path
            d="M24 22 C32 12 42 16 37 24 C34 28 28 24 24 22 Z"
            fill="#dfb2b9"
            stroke="#9f6870"
            strokeWidth="1.2"
          />
          <path d="M22 24 C19 31 15 36 12 40" stroke="#9f6870" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 24 C29 31 33 36 36 40" stroke="#9f6870" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="22.5" r="3.4" fill="#c98e97" stroke="#8a555d" strokeWidth="1" />
        </svg>
      );
    case 'stamp':
      return (
        <svg viewBox="0 0 56 44" className={className} fill="none" aria-hidden="true">
          <rect
            x="3"
            y="3"
            width="50"
            height="38"
            rx="3"
            fill="#faf4e8"
            stroke="#b0893b"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <rect x="7" y="7" width="42" height="30" rx="1.5" stroke="#b0893b" strokeOpacity="0.45" strokeWidth="1" />
          <text
            x="28"
            y="21"
            textAnchor="middle"
            fontFamily="Cormorant Garamond, Georgia, serif"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="1.2"
            fill="#8c6721"
          >
            KEPT
          </text>
          <text
            x="28"
            y="31"
            textAnchor="middle"
            fontFamily="DM Sans, sans-serif"
            fontSize="6.5"
            letterSpacing="1"
            fill="#7a6d5e"
          >
            2027
          </text>
        </svg>
      );
    case 'daisy':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="24"
              cy="12"
              rx="4.2"
              ry="7.5"
              fill="#fffdf8"
              stroke="#d9cdbc"
              strokeWidth="0.9"
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx="24" cy="24" r="6" fill="#f0c85f" stroke="#be912e" strokeWidth="1" />
        </svg>
      );
    case 'teacup':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M18 15 Q16 11 19 8" stroke="#c3b4a2" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M25 14 Q23 10 26 7" stroke="#c3b4a2" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M11 20 H32 V29 C32 34.5 27.5 37 21.5 37 C15.5 37 11 34.5 11 29 Z"
            fill="#f7efe4"
            stroke="#8d7864"
            strokeWidth="1.4"
          />
          <path d="M32 22 C37 22 37 30 31.5 30" stroke="#8d7864" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="21.5" cy="39" rx="13" ry="2.6" fill="#e6d9c7" stroke="#8d7864" strokeWidth="1" />
          <circle cx="21.5" cy="28" r="2.2" fill="#cfa857" opacity="0.55" />
        </svg>
      );
    case 'coffee':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M16 17 L18 39 H30 L32 17 Z" fill="#efe2d0" stroke="#7d644d" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M17 25 H31 L30.3 32 H17.7 Z" fill="#b48a62" opacity="0.65" />
          <rect x="14" y="13" width="20" height="4.5" rx="2" fill="#fffaf3" stroke="#7d644d" strokeWidth="1.3" />
          <path d="M21 10 Q23 7 21 5" stroke="#bfa993" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M6 14 Q15 11 24 15 V37 Q15 33 6 36 Z" fill="#faf3e6" stroke="#8a7459" strokeWidth="1.3" />
          <path d="M42 14 Q33 11 24 15 V37 Q33 33 42 36 Z" fill="#f3e8d6" stroke="#8a7459" strokeWidth="1.3" />
          <line x1="11" y1="21" x2="19" y2="21.5" stroke="#b9a894" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="11" y1="26" x2="19" y2="26.5" stroke="#b9a894" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="29" y1="21.5" x2="37" y2="21" stroke="#b9a894" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="29" y1="26.5" x2="37" y2="26" stroke="#b9a894" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M19 33 V14 L36 10 V29" stroke="#74648f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="15" cy="34" rx="5" ry="3.6" transform="rotate(-14 15 34)" fill="#b9a6d8" stroke="#6d5c8a" strokeWidth="1.2" />
          <ellipse cx="32" cy="30" rx="5" ry="3.6" transform="rotate(-14 32 30)" fill="#b9a6d8" stroke="#6d5c8a" strokeWidth="1.2" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M16 15 L19 11 H29 L32 15 Z" fill="#dfd5c7" stroke="#6b5e50" strokeWidth="1.3" />
          <rect x="8" y="15" width="32" height="22" rx="4" fill="#f5efe6" stroke="#6b5e50" strokeWidth="1.4" />
          <circle cx="24" cy="26" r="7" fill="#c9d4d8" stroke="#6b5e50" strokeWidth="1.3" />
          <circle cx="24" cy="26" r="3.5" fill="#5e6970" />
          <circle cx="34" cy="20" r="1.8" fill="#d6ad54" />
        </svg>
      );
    case 'envelope':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="7" y="13" width="34" height="24" rx="3" fill="#faf3e6" stroke="#a68a64" strokeWidth="1.4" />
          <path d="M8 14 L24 27 L40 14" stroke="#a68a64" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="24" cy="25" r="3.6" fill="#9e4742" />
        </svg>
      );
    case 'cloud':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path
            d="M14 33 H35 C39.5 33 42 29.8 42 26.2 C42 22.8 39.2 20.1 35.8 20 C34.5 14.5 29.5 11.5 24.4 13 C20.4 14.2 18 17.4 17.4 20.7 C13.2 20.8 9.8 23.5 9.8 27.3 C9.8 30.8 11.5 33 14 33 Z"
            fill="#eef2f7"
            stroke="#9fb0c4"
            strokeWidth="1.3"
          />
        </svg>
      );
    case 'rainbow':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M8 33 A16 16 0 0 1 40 33" stroke="#dfa5ac" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12.5 33 A11.5 11.5 0 0 1 35.5 33" stroke="#edd084" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M17 33 A7 7 0 0 1 31 33" stroke="#9eb598" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M21.5 33 A2.5 2.5 0 0 1 26.5 33" stroke="#b9a6d8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'stars':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M18 10 L20 16 L26 18 L20 20 L18 26 L16 20 L10 18 L16 16 Z" fill="#efd07a" stroke="#b88f34" strokeWidth="1" />
          <path d="M33 22 L34.5 26.5 L39 28 L34.5 29.5 L33 34 L31.5 29.5 L27 28 L31.5 26.5 Z" fill="#d0c1e8" stroke="#7d6aa1" strokeWidth="1" />
          <circle cx="29" cy="12" r="2" fill="#f3d98d" />
          <circle cx="15" cy="34" r="1.8" fill="#dfd4f0" />
        </svg>
      );
    case 'paperplane':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M8 23 L40 10 L30 37 L22 27 Z" fill="#f5efe6" stroke="#857463" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M40 10 L22 27 L24 35" stroke="#857463" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );
  }
}
