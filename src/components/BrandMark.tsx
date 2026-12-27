import React from 'react';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Reditus Labs high-resolution transparent logo mark.
 * Uses dedicated crisp dark and pure-white RGBA PNGs so no blend hacks are needed.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = 'w-8 h-8',
  inverted = false,
}) => (
  <span
    className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
  >
    {inverted ? (
      <img
        src="/assets/reditus-logo-white.png"
        alt="Reditus Labs logo"
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain"
      />
    ) : (
      <>
        <img
          src="/assets/reditus-logo-hd.png"
          alt="Reditus Labs logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain dark:hidden"
        />
        <img
          src="/assets/reditus-logo-white.png"
          alt="Reditus Labs logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain hidden dark:block"
        />
      </>
    )}
  </span>
);

interface BrandWordmarkProps {
  className?: string;
}

/**
 * ReditusLabs high-resolution transparent full lockup (mark + wordmark).
 * Derived from the uploaded brand artwork with clean alpha extraction at 4x resolution.
 */
export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  className = 'h-10 w-auto',
}) => (
  <span className="relative inline-flex items-center shrink-0 select-none">
    <img
      src="/assets/reditus-wordmark-dark.png"
      alt="ReditusLabs"
      referrerPolicy="no-referrer"
      className={`object-contain dark:hidden ${className}`}
    />
    <img
      src="/assets/reditus-wordmark-light.png"
      alt="ReditusLabs"
      referrerPolicy="no-referrer"
      className={`object-contain hidden dark:block ${className}`}
    />
  </span>
);

export const UserAvatar: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    title="Rahul Balaskandan — Reditus Labs"
    className="w-10 h-10 rounded-full overflow-hidden border-2 border-white/85 dark:border-white/20 shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2b6f75] transition-transform duration-150 hover:scale-[1.04] cursor-pointer"
  >
    <div className="w-full h-full bg-gradient-to-br from-[#23777e] via-[#5fa7ab] to-[#f2a07a] flex items-center justify-center text-white font-semibold text-sm tracking-tight select-none">
      RB
    </div>
  </button>
);
