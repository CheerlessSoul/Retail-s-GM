import React from 'react';

interface StoreDeskLogoProps {
  size?: number;
  className?: string;
}

/**
 * Vector Storefront Awning + Counter Desk emblem matching the Store desk brand artwork.
 */
export const StoreDeskLogo: React.FC<StoreDeskLogoProps> = ({ size = 40, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sdEmeraldGrad" x1="10" y1="8" x2="58" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1A9255" />
        <stop offset="55%" stopColor="#27B86B" />
        <stop offset="100%" stopColor="#4ED68A" />
      </linearGradient>
      <linearGradient id="sdMintPanel" x1="14" y1="26" x2="36" y2="50" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#BCEFD2" />
        <stop offset="100%" stopColor="#6CD79B" />
      </linearGradient>
    </defs>

    {/* Storefront Interior Window & Doorway */}
    <rect x="12" y="25" width="38" height="27" fill="url(#sdMintPanel)" fillOpacity="0.45" />
    <rect x="15" y="28" width="10" height="24" rx="1" fill="#F0FDF5" />
    <rect x="29" y="28" width="18" height="10" rx="1" fill="#D5F6E3" />

    {/* Store Structure Pillars & Base */}
    <path
      d="M8 52H26.5M12 25V52M50 25V37"
      stroke="#0B4236"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Scalloped Striped Awning */}
    <rect x="10" y="6" width="44" height="4.5" rx="2.2" fill="#0B4236" />
    <path
      d="M11 10.5H53L58.5 22.5C58.5 26 55.6 28.5 52 28.5C49 28.5 46.7 26.6 46 24.3C45.3 26.6 43 28.5 40 28.5C37 28.5 34.7 26.6 34 24.3C33.3 26.6 31 28.5 28 28.5C25 28.5 22.7 26.6 22 24.3C21.3 26.6 19 28.5 16 28.5C12.4 28.5 9.5 26 9.5 22.5L11 10.5Z"
      fill="url(#sdEmeraldGrad)"
      stroke="#0B4236"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Alternating Cream-Mint Scallop Stripes */}
    <path d="M18.5 11.7H25.2L24.2 26.5C22.4 26.5 20.8 25.5 19.8 23.8L18.5 11.7Z" fill="#ECFDF3" />
    <path d="M31.2 11.7H37.8L37 26.5C35.2 26.5 33.6 25.5 32.6 23.8L31.2 11.7Z" fill="#ECFDF3" />
    <path d="M43.8 11.7H50.4L51 26.5C49.2 26.5 47.6 25.5 46.6 23.8L43.8 11.7Z" fill="#ECFDF3" />

    {/* Front Billing Counter / Desk */}
    <rect
      x="26.5"
      y="37"
      width="32"
      height="4.8"
      rx="1.8"
      fill="#0B4236"
    />
    <rect
      x="29.5"
      y="41.8"
      width="26"
      height="11.2"
      fill="url(#sdEmeraldGrad)"
      stroke="#0B4236"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Counter Drawer Cutout Detail */}
    <path
      d="M42.5 41.8V46.5C42.5 47.3 43.2 48 44 48H55.5"
      stroke="#ECFDF3"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    {/* Counter Legs */}
    <path
      d="M29.5 42V57M55.5 42V57"
      stroke="#0B4236"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  </svg>
);

interface StoreDeskWordmarkProps {
  tone?: 'auto' | 'light-bg' | 'dark-bg';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StoreDeskWordmark: React.FC<StoreDeskWordmarkProps> = ({
  tone = 'auto',
  size = 'md',
  className = '',
}) => {
  const textSize =
    size === 'lg' ? 'text-xl sm:text-2xl' : size === 'sm' ? 'text-sm' : 'text-base sm:text-lg';

  const storeColor =
    tone === 'dark-bg'
      ? 'text-white'
      : tone === 'light-bg'
      ? 'text-[#0B4236]'
      : 'text-[#0B4236] dark:text-white';

  const deskColor =
    tone === 'dark-bg'
      ? 'text-[#4CE08A]'
      : tone === 'light-bg'
      ? 'text-[#22A861]'
      : 'text-[#22A861] dark:text-[#4CE08A]';

  return (
    <span className={`font-display font-extrabold tracking-tight leading-none ${textSize} ${className}`}>
      <span className={storeColor}>Store </span>
      <span className={deskColor}>desk</span>
    </span>
  );
};
