import React from 'react';

interface StoreDeskLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverted' | 'icon-box';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

export const StoreDeskIcon: React.FC<{
  className?: string;
  colorClass?: string;
}> = ({ className = 'w-8 h-8', colorClass = 'text-[#2563EB] dark:text-[#60A5FA]' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} ${colorClass} shrink-0`}
    aria-hidden="true"
  >
    {/* Top Scalloped Store Awning (3 clean arches) */}
    <path
      d="M12.2 6.5C10.5 6.5 9.1 7.6 8.5 9.2L5.5 16.8C5.2 20.1 8.1 22.8 11.7 22.8C14.1 22.8 16.3 21.5 17.5 19.6C18.7 21.5 21.2 22.8 24 22.8C26.8 22.8 29.3 21.5 30.5 19.6C31.7 21.5 33.9 22.8 36.3 22.8C39.9 22.8 42.8 20.1 42.5 16.8L39.5 9.2C38.9 7.6 37.5 6.5 35.8 6.5H12.2Z"
      fill="currentColor"
    />
    {/* Storefront Base with Window + Doorway Cutout */}
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M9.5 24.8H38.5V36.8C38.5 39.7 36.2 42 33.3 42H14.7C11.8 42 9.5 39.7 9.5 36.8V24.8ZM15 28.4C14.3 28.4 13.8 28.9 13.8 29.6V33.6C13.8 34.3 14.3 34.8 15 34.8H20.4C21.1 34.8 21.6 34.3 21.6 33.6V29.6C21.6 28.9 21.1 28.4 20.4 28.4H15ZM26.6 28.4C25.9 28.4 25.4 28.9 25.4 29.6V37.6H34.2V29.6C34.2 28.9 33.7 28.4 33 28.4H26.6Z"
      fill="currentColor"
    />
  </svg>
);

export const StoreDeskLogo: React.FC<StoreDeskLogoProps> = ({
  size = 'md',
  variant = 'icon-box',
  showWordmark = true,
  showTagline = false,
  className = '',
}) => {
  const iconWrapSize =
    size === 'sm' ? 'w-8 h-8 rounded-xl' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const innerSvgSize =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-7 h-7' : 'w-5.5 h-5.5';
  const wordmarkSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      {variant === 'icon-box' ? (
        <div
          className={`${iconWrapSize} bg-[#2563EB] text-white flex items-center justify-center shadow-sm shrink-0`}
        >
          <StoreDeskIcon className={innerSvgSize} colorClass="text-white" />
        </div>
      ) : (
        <StoreDeskIcon
          className={size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7'}
          colorClass={variant === 'inverted' ? 'text-white' : 'text-[#2563EB] dark:text-[#60A5FA]'}
        />
      )}

      {showWordmark && (
        <div className="min-w-0">
          <div className={`font-sans font-extrabold tracking-tight leading-none ${wordmarkSize}`}>
            <span className={variant === 'inverted' ? 'text-white' : 'text-[#0F172A] dark:text-white'}>
              Store
            </span>
            <span
              className={
                variant === 'inverted' ? 'text-[#93C5FD]' : 'text-[#2563EB] dark:text-[#60A5FA]'
              }
            >
              Desk
            </span>
          </div>
          {showTagline && (
            <div
              className={`text-[11px] font-medium truncate mt-0.5 ${
                variant === 'inverted' ? 'text-blue-100/85' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Your entire store, one desk.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
