import React, { FC } from 'react';

// Nila Brand Color Palette Constants
export const NILA_COLORS = {
  purpleLight: '#A78BFA', // violet-400
  purpleMain: '#8B5CF6',  // violet-500
  purpleDark: '#7C3AED',  // violet-600
  indigoMain: '#6366F1',  // indigo-500
  indigoDark: '#4338CA',  // indigo-700
  deepViolet: '#3730A3',  // indigo-800
  nightViolet: '#1E1B4B', // indigo-950
  bgSoft: '#F5F3FF',      // violet-50
  borderSoft: '#DDD6FE',  // violet-200
};

// 4-Point Nila Spark Icon
export const NilaSpark: FC<{ className?: string; size?: number; fill?: string }> = ({
  className = '',
  size = 18,
  fill = 'currentColor',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      d="M12 2C12.4 7.2 16.8 11.6 22 12C16.8 12.4 12.4 16.8 12 22C11.6 16.8 7.2 12.4 2 12C7.2 11.6 11.6 7.2 12 2Z"
      fill={fill}
    />
  </svg>
);

// Nila 'n✦' Symbol
export interface NilaMarkProps {
  size?: number;
  className?: string;
  variant?: 'gradient' | 'white' | 'dark' | 'indigo';
  animated?: boolean;
}

export const NilaMark: FC<NilaMarkProps> = ({
  size = 32,
  className = '',
  variant = 'gradient',
  animated = false,
}) => {
  const gradientId = React.useId();

  const getFills = () => {
    switch (variant) {
      case 'white':
        return { n: '#FFFFFF', spark: '#FFFFFF' };
      case 'dark':
        return { n: '#1E1B4B', spark: '#7C3AED' };
      case 'indigo':
        return { n: '#4338CA', spark: '#8B5CF6' };
      case 'gradient':
      default:
        return { n: `url(#${gradientId})`, spark: `url(#${gradientId}-spark)` };
    }
  };

  const fills = getFills();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${animated ? 'group' : ''}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="20" y1="20" x2="80" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="50%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id={`${gradientId}-spark`} x1="65" y1="10" x2="95" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>

      {/* Modern Lowercase 'n' with rounded terminal curves */}
      <g className={animated ? 'transition-transform duration-300 group-hover:scale-[1.02]' : ''}>
        {/* Left vertical stem */}
        <rect x="22" y="36" width="13.5" height="46" rx="6.75" fill={fills.n} />

        {/* Smooth curving arch and right leg with friendly outward flick at baseline */}
        <path
          d="M32 50 C 32 37, 44 32, 57 32 C 70 32, 74 41, 74 53 L 74 69 C 74 76, 79 81, 85 81 C 88 81, 89.5 79.5, 89.5 76.5 C 89.5 83.5, 82 86, 75 86 C 64 86, 60.5 78, 60.5 69 L 60.5 53 C 60.5 45, 57 43, 50 43 C 41 43, 35 48, 35 57 L 35 76 C 35 80, 31 82, 28 82 L 28 82 C 24 82, 22 79, 22 75 L 22 50 Z"
          fill={fills.n}
        />
      </g>

      {/* 4-Point Nila Sparkle at upper-right */}
      <path
        d="M80 12 C 80.8 19.2, 86.8 25.2, 94 26 C 86.8 26.8, 80.8 32.8, 80 40 C 79.2 32.8, 73.2 26.8, 66 26 C 73.2 25.2, 79.2 19.2, 80 12 Z"
        fill={fills.spark}
        className={animated ? 'animate-pulse origin-[80px_26px]' : ''}
      />
    </svg>
  );
};

// Full Nila Brand Lockup (Symbol + Typography)
export interface NilaLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'custom';
  customMarkSize?: number;
  showTagline?: boolean;
  taglineText?: string;
  variant?: 'light' | 'dark' | 'white';
  className?: string;
  animated?: boolean;
}

export const NilaLogo: FC<NilaLogoProps> = ({
  size = 'md',
  customMarkSize,
  showTagline = false,
  taglineText = 'Learning that clicks.',
  variant = 'light',
  className = '',
  animated = false,
}) => {
  const getDimensions = () => {
    switch (size) {
      case 'sm':
        return { mark: 24, text: 'text-lg', tag: 'text-[9px]' };
      case 'lg':
        return { mark: 40, text: 'text-2xl sm:text-3xl', tag: 'text-xs' };
      case 'xl':
        return { mark: 56, text: 'text-4xl sm:text-5xl', tag: 'text-sm' };
      case 'md':
      default:
        return { mark: 32, text: 'text-xl sm:text-2xl', tag: 'text-[11px]' };
    }
  };

  const dim = getDimensions();
  const markSize = customMarkSize || dim.mark;

  const textColor =
    variant === 'white'
      ? 'text-white'
      : 'bg-gradient-to-br from-violet-500 via-indigo-500 to-indigo-700 bg-clip-text text-transparent';

  const taglineColor =
    variant === 'white'
      ? 'text-indigo-200'
      : 'text-gray-500';

  return (
    <div className={`inline-flex items-center gap-0 select-none ${className}`} aria-label="Nila">
      <NilaMark
        size={markSize}
        variant={variant === 'white' ? 'white' : 'gradient'}
        animated={animated}
      />
      <div className="flex flex-col -ml-0.5">
        <span className={`font-black tracking-tight leading-none ${dim.text} ${textColor}`}>
          ila
        </span>
        {showTagline && (
          <span className={`font-medium tracking-tight mt-0.5 ${dim.tag} ${taglineColor}`}>
            {taglineText}
          </span>
        )}
      </div>
    </div>
  );
};

// Official Nila Avatar (For Tutor, Chatbot, and Profile)
export interface NilaAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'solid-purple' | 'soft-purple' | 'white-card';
  isPulse?: boolean;
  className?: string;
}

export const NilaAvatar: FC<NilaAvatarProps> = ({
  size = 'md',
  variant = 'solid-purple',
  isPulse = false,
  className = '',
}) => {
  const sizeMap = {
    xs: { container: 'w-6 h-6', mark: 16 },
    sm: { container: 'w-7 h-7', mark: 18 },
    md: { container: 'w-9 h-9', mark: 22 },
    lg: { container: 'w-12 h-12', mark: 30 },
    xl: { container: 'w-16 h-16', mark: 40 },
  };

  const { container, mark } = sizeMap[size];

  const variantStyles = {
    'solid-purple': 'bg-gradient-to-br from-[#7C3AED] via-[#6366F1] to-[#4338CA] text-white shadow-sm',
    'soft-purple': 'bg-[#F5F3FF] border border-[#DDD6FE] text-[#6D28D9]',
    'white-card': 'bg-white border border-gray-200 shadow-xs',
  };

  const markVariant = variant === 'solid-purple' ? 'white' : 'gradient';

  return (
    <div
      className={`rounded-full flex items-center justify-center relative flex-shrink-0 transition-transform ${container} ${variantStyles[variant]} ${className}`}
    >
      <NilaMark size={mark} variant={markVariant} />
      {isPulse && (
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-violet-400 animate-ping" />
      )}
    </div>
  );
};

// Official Nila App Icon (Squircle / Rounded Square)
export const NilaAppIcon: FC<{ size?: number; rounded?: boolean; className?: string }> = ({
  size = 64,
  rounded = false,
  className = '',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative flex items-center justify-center bg-white border border-gray-100 shadow-md ${
        rounded ? 'rounded-full' : 'rounded-2xl'
      } ${className}`}
    >
      <NilaMark size={Math.round(size * 0.72)} variant="gradient" />
    </div>
  );
};
