import React, { useEffect, useState } from 'react';
import { BrandWordmark } from './BrandMark';

interface LandingIntroProps {
  onComplete?: () => void;
}

/**
 * Brief, refined brand reveal curtain that plays smoothly on initial load.
 * Automatically skipped when prefers-reduced-motion is enabled and can be dismissed instantly.
 */
export const LandingIntro: React.FC<LandingIntroProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'done'>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'done';
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') {
      onComplete?.();
      return;
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        setPhase((prev) => (prev === 'visible' ? 'exiting' : prev));
      }
    };
    window.addEventListener('keydown', handleKey);

    const timer =
      phase === 'visible'
        ? window.setTimeout(() => setPhase('exiting'), 740)
        : window.setTimeout(() => setPhase('done'), 480);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [onComplete, phase]);

  if (phase === 'done') return null;

  return (
    <div
      role="presentation"
      onClick={() => setPhase('exiting')}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#ebf2f2] dark:bg-[#0d1619] select-none print:hidden ${
        phase === 'exiting' ? 'rl-intro-exit' : ''
      }`}
    >
      {/* Ambient silk teal glow */}
      <div
        aria-hidden="true"
        className="rl-intro-glow pointer-events-none absolute top-1/2 left-1/2 w-[520px] h-[520px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(15,118,110,0.18) 0%, rgba(69,209,194,0.08) 42%, transparent 72%)',
        }}
      />

      {/* Centered brand lockup + subtle progress sweep */}
      <div className="relative z-10 flex flex-col items-center gap-5 px-6">
        <div className="rl-intro-mark">
          <BrandWordmark className="h-[46px] sm:h-[54px] w-auto" />
        </div>

        <div className="w-40 h-[2px] rounded-full bg-black/[0.08] dark:bg-white/[0.1] overflow-hidden">
          <div className="rl-intro-line h-full w-full rounded-full bg-gradient-to-r from-[#0F766E] via-[#2A9D8F] to-[#45D1C2]" />
        </div>
      </div>
    </div>
  );
};
