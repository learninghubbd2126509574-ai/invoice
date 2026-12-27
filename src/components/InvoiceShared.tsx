import React from "react";

/**
 * Shared Unity Earning Brand Emblem (tight backing circle so it never leaves a white halo on dark bars)
 */
export const UnityEarningEmblem: React.FC<{ className?: string }> = ({
  className = "w-16 h-16",
}) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ueNavyRing" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#164B8A" />
        <stop offset="100%" stopColor="#0B2548" />
      </linearGradient>
      <linearGradient id="ueLeafLeft" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#2ECC71" />
        <stop offset="100%" stopColor="#1E8449" />
      </linearGradient>
      <linearGradient id="ueLeafRight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#68D391" />
        <stop offset="100%" stopColor="#27AE60" />
      </linearGradient>
    </defs>

    <circle cx="48" cy="48" r="42.5" fill="#F4F9FD" />
    <path
      d="M 68 10 A 43 43 0 1 0 88 63 A 39 39 0 1 1 68 10 Z"
      fill="url(#ueNavyRing)"
    />
    <path
      d="M 68 10 A 43 43 0 0 1 88 63 A 40 40 0 0 0 65 13 Z"
      fill="#7FB3D5"
      opacity="0.65"
    />
    <path
      d="M 46.5 78 C 25 72 19 51 24 33 C 34 38 43 51 46.5 78 Z"
      fill="url(#ueLeafLeft)"
    />
    <path
      d="M 49.5 78 C 71 72 77 51 72 33 C 62 38 53 51 49.5 78 Z"
      fill="url(#ueLeafRight)"
    />
    <circle cx="48" cy="27" r="6.8" fill="#13457D" />
    <path
      d="M 30 35 C 39 42 57 42 66 35 C 59 46 53 56 48 75 C 43 56 37 46 30 35 Z"
      fill="#0F3460"
    />
  </svg>
);

/**
 * Compact Facebook-style scalloped blue verified checkmark badge
 */
export const ScallopedVerifiedBadge: React.FC<{ className?: string }> = ({
  className = "w-3.5 h-3.5 shrink-0",
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M20.08 8.65 Q25 12 20.08 15.35 Q21.19 21.19 15.35 20.08 Q12 25 8.65 20.08 Q2.81 21.19 3.92 15.35 Q-1 12 3.92 8.65 Q2.81 2.81 8.65 3.92 Q12 -1 15.35 3.92 Q21.19 2.81 20.08 8.65 Z"
      fill="#1877F2"
    />
    <path
      d="M8.3 12.2 L10.8 14.7 L15.8 9.4"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Straight horizontal executive fountain-pen signature (Jihadul Islam)
 */
export const AdminSignatureSvg: React.FC<{
  className?: string;
  gradientId?: string;
}> = ({
  className = "w-[148px] h-[40px] -mb-0.5 select-none overflow-visible",
  gradientId = "adminSigInk",
}) => (
  <svg
    viewBox="0 0 236 64"
    className={className}
    fill="none"
    aria-label="Jihadul Islam Signature"
  >
    <defs>
      <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#082458" />
        <stop offset="55%" stopColor="#103E8A" />
        <stop offset="100%" stopColor="#0A2D6B" />
      </linearGradient>
    </defs>

    <g>
      <path
        d="M 16 20 C 24 13, 40 11, 42 16 C 43 21, 33 41, 25 54 C 20 61, 12 59, 13 52 C 14 45, 25 40, 41 38 C 44 35, 46 31, 47 30 C 46 34, 46 38, 49 38 C 53 31, 57 16, 59 13 C 60 12, 57 25, 55 38 C 58 32, 61 29, 63 32 C 64 35, 63 37, 65 38 C 68 32, 71 29, 73 31 C 71 35, 68 38, 70 38 C 72 38, 74 34, 75 31 C 74 35, 74 38, 76 38 C 79 32, 82 29, 84 31 C 82 35, 79 38, 81 38 C 84 34, 87 17, 89 13 C 90 12, 87 26, 85 38 C 87 38, 89 34, 91 31 C 90 35, 90 38, 92 38 C 94 38, 96 34, 97 31 C 96 35, 96 38, 99 38 C 102 32, 106 17, 108 13 C 109 12, 105 26, 103 38 C 104 39, 108 38, 112 36"
        stroke={`url(#${gradientId})`}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 42 16 C 40 24, 32 41, 25 54"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.92"
      />
      <path
        d="M 59 13 C 58 21, 56 30, 55 38 M 89 13 C 88 21, 86 30, 85 38 M 108 13 C 106 21, 104 30, 103 38"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.15"
        strokeLinecap="round"
        opacity="0.88"
      />
      <circle cx="47.5" cy="23" r="1.25" fill="#0B3375" />
      <path
        d="M 118 21 C 123 14, 135 12, 138 16 C 139 19, 132 29, 125 39 C 121 43, 116 42, 118 38 C 120 35, 128 36, 134 37 C 138 34, 141 30, 142 29 C 143 32, 146 35, 143 38 C 141 39, 137 38, 138 36 C 140 35, 145 36, 148 35 C 152 27, 156 15, 158 13 C 159 12, 156 25, 153 38 C 156 32, 160 30, 162 32 C 160 36, 156 38, 158 38 C 160 38, 163 34, 165 31 C 164 34, 164 37, 166 38 C 169 31, 172 30, 173 37 C 176 31, 179 30, 180 37 C 183 31, 186 31, 187 36 C 189 38, 204 37, 228 37"
        stroke={`url(#${gradientId})`}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 138 16 C 135 23, 130 31, 125 39 M 158 13 C 157 21, 155 29, 153 38"
        stroke={`url(#${gradientId})`}
        strokeWidth="2.25"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path
        d="M 34 48 Q 128 47.5, 222 48"
        stroke="#124596"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.82"
      />
    </g>
  </svg>
);

/**
 * Subtle centered watermark using the official Unity Earning circular emblem.
 * Cropped to a clean circle (hiding corner background) and rendered softly behind invoice rows.
 */
export const InvoiceSecurityWatermark: React.FC<{
  companyName?: string;
  idPrefix?: string;
}> = ({ companyName = "Unity Earning" }) => {
  return (
    <div
      className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0 flex items-center justify-center"
      aria-hidden="true"
    >
      <div className="w-[410px] h-[410px] rounded-full overflow-hidden flex items-center justify-center opacity-[0.045]">
        <img
          src="/assets/aistudio/WhatsApp_Image_2026-12-28_at_12.03.32_AM_13b4ca8d.jpeg"
          alt={`${companyName} watermark`}
          className="w-full h-full object-cover scale-[1.015] block"
          draggable={false}
        />
      </div>
    </div>
  );
};

