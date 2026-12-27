import React, { useState, useEffect } from 'react';
import { Lightbulb, ArrowUpRight } from 'lucide-react';
import { INSIGHTS_DATA, NavTab } from '../data/financeData';

interface InsightsCardProps {
  onNavigate: (tab: NavTab) => void;
}

export const InsightsCard: React.FC<InsightsCardProps> = ({ onNavigate }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % INSIGHTS_DATA.length);
    }, 6800);
    return () => clearInterval(timer);
  }, []);

  const current = INSIGHTS_DATA[index];

  return (
    <section
      aria-label="Financial Insights"
      className="insight-gradient relative rounded-[24px] p-5 lg:p-6 flex flex-col justify-between overflow-hidden h-full min-h-[268px] text-white"
    >
      {/* Delicate translucent curved arc lines matching screenshot */}
      <svg
        viewBox="0 0 360 280"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
        aria-hidden="true"
      >
        <circle cx="34" cy="112" r="106" stroke="white" strokeOpacity="0.65" strokeWidth="1.2" />
        <circle cx="290" cy="40" r="134" stroke="white" strokeOpacity="0.38" strokeWidth="1.1" />
        <path
          d="M-20 205C70 155 170 235 370 120"
          stroke="white"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <path
          d="M-10 40C95 85 170 15 380 80"
          stroke="white"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </svg>

      {/* Top Row: Insights Badge + Arrow Button */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/22 border border-white/30 backdrop-blur-md text-[12.5px] font-medium text-white">
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Business insights</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(current.targetTab)}
          title={current.actionLabel}
          aria-label={current.actionLabel}
          className="w-9 h-9 rounded-full bg-white/22 border border-white/30 backdrop-blur-md flex items-center justify-center text-white hover:bg-white/35 transition-colors cursor-pointer"
        >
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main Message & Carousel Pagination */}
      <div className="relative z-10 mt-auto pt-12">
        <div className="flex items-end justify-between gap-4 mb-5">
          <p
            key={current.id}
            className="text-[clamp(1.125rem,1.35vw,1.5rem)] font-medium leading-[1.35] tracking-[-0.015em] text-white max-w-[34ch]"
          >
            {current.message}
          </p>
          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % INSIGHTS_DATA.length)}
            title="Next insight"
            aria-label="Next insight"
            className="w-2.5 h-2.5 rounded-full bg-white shrink-0 mb-2 hover:scale-125 transition-transform cursor-pointer"
          />
        </div>

        {/* 4 Segmented Indicator Bars */}
        <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="Insights slides">
          {INSIGHTS_DATA.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={idx === index}
              aria-label={`Show insight ${idx + 1}`}
              onClick={() => setIndex(idx)}
              className={`h-[3.5px] rounded-full transition-opacity cursor-pointer ${
                idx === index ? 'bg-white opacity-100' : 'bg-white/45 opacity-75 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
