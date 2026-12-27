'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';

export type SalesPoint = { label: string; value: number };

export interface LedMatrixSalesProps {
  data: SalesPoint[];
  title?: string;
  caption?: string;
  /** Change versus the previous period, in percent. */
  delta?: number;
  deltaLabel?: string;
  /** Visual tone for delta pill (defaults to teal for positive, amber for negative). */
  deltaTone?: 'teal' | 'amber';
  /** Prefix displayed in tooltip odometer (e.g. "+" for revenue, "-" for expenses). */
  valuePrefix?: string;
  /** Dot rows in the board. */
  rows?: number;
  /** Formats money in the header and tooltip. */
  format?: (n: number) => string;
  /** LED accent colour (use Teal or Terminal Amber). */
  accent?: string;
  /** Optional header controls rendered beside the title block (e.g. Revenue / Expenses toggle). */
  headerRight?: React.ReactNode;
  /** Optional summary footer rendered below the axis labels. */
  footer?: React.ReactNode;
  className?: string;
}

export function levels(values: number[], rows: number) {
  const max = Math.max(0, ...values);
  if (max <= 0 || rows <= 0) return values.map(() => 0);
  return values.map((v) => (v <= 0 ? 0 : Math.max(1, Math.round((v / max) * rows))));
}

export function clampIndex(i: number, n: number) {
  return n <= 0 ? -1 : Math.min(n - 1, Math.max(0, i));
}

export function dollars(n: number) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

const SPRING =
  'linear(0,0.009,0.035 2.1%,0.141,0.281 6.7%,0.723 12.9%,0.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,0.991,0.977 51%,0.974 53.8%,0.975 57.1%,0.997 69.8%,1.003 76.9%,1)';

const CSS = [
  /* Light mode frosted glass surface aligned with Reditus Labs */
  '.lms-root{--lms-accent:#0F766E;--lms-dot-off:#d6e3e2;--lms-guide:rgba(15,118,110,.32);position:relative;width:100%;border-radius:24px;padding:24px 26px 20px;color:#111e22;',
  'background:radial-gradient(110% 85% at 100% 0%,color-mix(in oklab,var(--lms-accent) 13%,transparent),transparent 58%),linear-gradient(145deg,rgba(255,255,255,.82),rgba(241,247,246,.68));',
  'backdrop-filter:blur(22px) saturate(140%);-webkit-backdrop-filter:blur(22px) saturate(140%);',
  'border:1px solid rgba(255,255,255,.88);box-shadow:0 18px 42px -24px rgba(17,44,48,.18),0 1px 0 rgba(255,255,255,.9) inset;',
  'overflow:hidden;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;height:100%;transition:background .25s ease,border-color .25s ease,color .25s ease}',
  '.lms-root[data-tone="amber"]{--lms-accent:#D97706;--lms-dot-off:#e7e1d7;--lms-guide:rgba(180,83,9,.32)}',

  /* Dark mode obsidian-teal surface */
  '.dark .lms-root{--lms-accent:#2A9D8F;--lms-dot-off:#1d3034;--lms-guide:rgba(220,245,242,.45);color:#edf5f4;',
  'background:radial-gradient(120% 90% at 100% 0%,color-mix(in oklab,var(--lms-accent) 24%,transparent),transparent 58%),radial-gradient(85% 65% at 0% 100%,#0f2226,transparent 72%),linear-gradient(180deg,#0f1a1d,#080f11);',
  'border-color:rgba(173,222,216,.1);box-shadow:0 1px 0 rgba(214,242,238,.09) inset,0 24px 50px -24px rgba(5,16,18,.6),0 10px 22px -14px rgba(5,16,18,.45)}',
  '.dark .lms-root[data-tone="amber"]{--lms-accent:#F6B95E;--lms-dot-off:#2c2519;--lms-guide:rgba(255,232,190,.42)}',

  /* Header layout */
  '.lms-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap}',
  '.lms-head-left{display:flex;flex-direction:column;gap:12px;min-width:0}',
  '.lms-id{display:flex;align-items:center;gap:12px}',
  '.lms-title{font-size:18px;font-weight:600;letter-spacing:-.02em;color:#111e22}',
  '.dark .lms-title{color:#f3faf9}',
  '.lms-cap{font-size:12.5px;color:#52686e;margin-top:2px}',
  '.dark .lms-cap{color:rgba(218,236,234,.58)}',
  '.lms-sum{text-align:right;margin-left:auto}',
  '.lms-big{font:600 clamp(26px,2.8vw,38px)/1 ui-monospace,"SF Mono","JetBrains Mono",monospace;letter-spacing:-.04em;display:flex;justify-content:flex-end;font-variant-numeric:tabular-nums;color:#111e22}',
  '.dark .lms-big{color:#f7fcfb}',
  '.lms-delta{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:#5e7379}',
  '.dark .lms-delta{color:rgba(218,236,234,.56)}',
  '.lms-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:999px;font-weight:600;font-variant-numeric:tabular-nums;font-size:11.5px}',
  '.lms-teal{background:#E6F4F2;color:#0F766E;box-shadow:0 0 0 1px rgba(15,118,110,.14) inset}',
  '.dark .lms-teal{background:rgba(42,157,143,.18);color:#65dfd1;box-shadow:0 0 0 1px rgba(69,209,194,.28) inset}',
  '.lms-amber{background:#FEF3DF;color:#B45309;box-shadow:0 0 0 1px rgba(180,83,9,.16) inset}',
  '.dark .lms-amber{background:rgba(217,119,6,.2);color:#f6b95e;box-shadow:0 0 0 1px rgba(246,185,94,.28) inset}',

  /* Rolling odometer */
  '.lms-roll{display:inline-flex;overflow:hidden;height:1em;line-height:1}',
  '.lms-strip{display:flex;flex-direction:column;align-self:flex-start;transition:transform .7s ' + SPRING + '}',
  '.lms-strip>span{height:1em;display:block;text-align:center}',

  /* LED Dot Matrix plot (crisp circular aspect ratio) */
  '.lms-plot-outer{margin-top:22px;flex:1;display:flex;align-items:center;justify-content:center;min-height:170px}',
  '.lms-plot{position:relative;width:100%;outline:none;border-radius:14px}',
  '.lms-plot:focus-visible{box-shadow:0 0 0 2px var(--lms-accent)}',
  '.lms-svg{display:block;width:100%;height:auto;overflow:visible}',
  '.lms-dot{fill:var(--lms-dot-off);transition:fill .42s ease,opacity .28s ease;transition-delay:calc(var(--c)*14ms + var(--r)*18ms)}',
  '.lms-on .lms-lit{fill:color-mix(in oklab,var(--lms-accent) 78%,var(--lms-dot-off))}',
  '.lms-on .lms-top{fill:var(--lms-accent)}',
  '.dark .lms-on .lms-lit{fill:color-mix(in oklab,var(--lms-accent) 82%,#1d3034)}',
  '.dark .lms-on .lms-top{fill:color-mix(in oklab,var(--lms-accent) 52%,#f4fbfa)}',
  '.lms-col{transition:opacity .26s ease}',
  '.lms-hot .lms-col{opacity:.28}',
  '.lms-hot .lms-col.lms-near{opacity:.6}',
  '.lms-hot .lms-col.lms-act{opacity:1}',
  '.lms-hot .lms-col .lms-dot{transition-delay:0s}',
  '.lms-act .lms-lit{fill:var(--lms-accent)}',
  '.lms-act .lms-top{fill:color-mix(in oklab,var(--lms-accent) 78%,#071516)}',
  '.dark .lms-act .lms-lit{fill:color-mix(in oklab,var(--lms-accent) 46%,#f4fbfa)}',
  '.dark .lms-act .lms-top{fill:#ffffff}',

  /* Guide line & floating tooltip */
  '.lms-guide{position:absolute;top:0;bottom:0;width:1px;margin-left:-.5px;pointer-events:none;opacity:0;',
  'background:linear-gradient(180deg,transparent,var(--lms-guide) 30%,transparent);transition:left .42s ' + SPRING + ',opacity .2s}',
  '.lms-tip{position:absolute;z-index:2;pointer-events:none;transform:translate(14px,-50%) scale(.9);transform-origin:0 50%;opacity:0;',
  'transition:left .42s ' + SPRING + ',top .42s ' + SPRING + ',opacity .2s,transform .32s ' + SPRING + ';',
  'background:linear-gradient(180deg,#132528,#0d1b1e);color:#f3faf9;border-radius:12px;padding:7px 11px 8px;white-space:nowrap;',
  'box-shadow:0 12px 26px -10px rgba(8,25,28,.45),0 0 0 1px rgba(255,255,255,.1) inset}',
  '.dark .lms-tip{background:linear-gradient(180deg,#f9fdfc,#e6f0ee);color:#0f2023;',
  'box-shadow:0 1px 0 #fff inset,0 10px 24px -8px rgba(0,0,0,.62),0 0 0 1px rgba(15,32,35,.08)}',
  '.lms-hot .lms-tip,.lms-hot .lms-guide{opacity:1}',
  '.lms-hot .lms-tip{transform:translate(14px,-50%) scale(1)}',
  '.lms-tip.lms-flipx{transform:translate(calc(-100% - 14px),-50%) scale(.9);transform-origin:100% 50%}',
  '.lms-hot .lms-tip.lms-flipx{transform:translate(calc(-100% - 14px),-50%) scale(1)}',
  '.lms-tip-d{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#8bb4b6;font-weight:600}',
  '.dark .lms-tip-d{color:#4a676c}',
  '.lms-tip-v{font:700 14.5px/1 ui-monospace,"SF Mono","JetBrains Mono",monospace;margin-top:4px;display:flex;font-variant-numeric:tabular-nums}',
  '.lms-hit{fill:transparent;cursor:crosshair}',
  '.lms-axis{display:flex;justify-content:space-between;margin-top:10px;font-size:11px;color:#62787e;font-variant-numeric:tabular-nums}',
  '.dark .lms-axis{color:rgba(218,236,234,.42)}',
  '.lms-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
  '@media (max-width:560px){.lms-root{padding:18px 16px 14px;border-radius:20px}.lms-sum{text-align:left;margin-left:0}.lms-big{justify-content:flex-start}}',
  '@media (prefers-reduced-motion:reduce){.lms-dot,.lms-strip,.lms-tip,.lms-guide{transition:none!important}}',
].join('');

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

/** Digits roll on vertical strips; anything that isn't a digit sits still. */
function Rolling({ text }: { text: string }) {
  return (
    <span aria-hidden="true" style={{ display: 'inline-flex' }}>
      {text.split('').map((ch, i) => {
        const d = ch.charCodeAt(0) - 48;
        if (d < 0 || d > 9) return <span key={i + ch}>{ch}</span>;
        return (
          <span key={i} className="lms-roll">
            <span className="lms-strip" style={{ transform: 'translateY(' + -d + 'em)' }}>
              {'0123456789'.split('').map((n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

export default function LedMatrixSales({
  data,
  title = 'Revenue',
  caption = 'Daily inflow, last 30 days',
  delta = 12.4,
  deltaLabel = 'vs previous period',
  deltaTone,
  valuePrefix = '+',
  rows = 10,
  format = dollars,
  accent,
  headerRight,
  footer,
  className = '',
}: LedMatrixSalesProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const glowId = useId().replace(/:/g, '');
  const reduced = useReducedMotion();
  const [on, setOn] = useState(false);
  const [active, setActive] = useState(-1);

  const n = data.length;
  const lv = useMemo(() => levels(data.map((d) => d.value), rows), [data, rows]);
  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0), [data]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const W = Math.max(n, 1) * 10;
  const H = rows * 10;
  const shownTotal = on ? format(total) : format(total).replace(/[0-9]/g, '0');
  const a = active >= 0 ? data[active] : null;
  const peak = active >= 0 ? lv[active] : 0;
  const tone = deltaTone ?? (delta >= 0 ? 'teal' : 'amber');

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      setActive((i) =>
        clampIndex(
          (i < 0 ? (e.key === 'ArrowRight' ? -1 : n) : i) + (e.key === 'ArrowRight' ? 1 : -1),
          n,
        ),
      );
    } else if (e.key === 'Escape') {
      setActive(-1);
    }
  };

  return (
    <div
      ref={root}
      data-tone={tone}
      className={'lms-root ' + (on ? 'lms-on ' : '') + (active >= 0 ? 'lms-hot ' : '') + className}
      style={accent ? { ['--lms-accent' as string]: accent } : undefined}
    >
      <style>{CSS}</style>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id={`lms-glow-${glowId}`} x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="1.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>

      <div>
        <div className="lms-head">
          <div className="lms-head-left">
            <div className="lms-id">
              <div>
                <div className="lms-title">{title}</div>
                <div className="lms-cap">{caption}</div>
              </div>
            </div>
            {headerRight && <div>{headerRight}</div>}
          </div>

          <div className="lms-sum">
            <div className="lms-big">
              <span className="lms-sr">{format(total)}</span>
              <Rolling text={shownTotal} />
            </div>
            <div className="lms-delta">
              <span className={'lms-pill ' + (tone === 'amber' ? 'lms-amber' : 'lms-teal')}>
                {delta >= 0 ? (
                  <TrendingUp className="w-3 h-3" strokeWidth={2.6} />
                ) : (
                  <TrendingDown className="w-3 h-3" strokeWidth={2.6} />
                )}
                {(delta >= 0 ? '+' : '') + delta.toFixed(1) + '%'}
              </span>
              <span>{deltaLabel}</span>
            </div>
          </div>
        </div>

        <div className="lms-plot-outer">
          <div
            className="lms-plot"
            tabIndex={0}
            role="img"
            aria-label={title + ': ' + data.map((d) => d.label + ' ' + format(d.value)).join(', ')}
            onKeyDown={onKey}
            onPointerLeave={() => setActive(-1)}
            onBlur={() => setActive(-1)}
          >
            <svg className="lms-svg" viewBox={'0 0 ' + W + ' ' + H} aria-hidden="true">
              {lv.map((level, c) => {
                const isAct = c === active;
                const cls =
                  'lms-col' +
                  (isAct ? ' lms-act' : Math.abs(c - active) === 1 && active >= 0 ? ' lms-near' : '');
                return (
                  <g key={c} className={cls}>
                    {Array.from({ length: rows }, (_, r) => {
                      const fromBottom = rows - 1 - r;
                      const lit = fromBottom < level;
                      const top = lit && fromBottom === level - 1;
                      return (
                        <circle
                          key={r}
                          cx={c * 10 + 5}
                          cy={r * 10 + 5}
                          r={3}
                          className={'lms-dot' + (lit ? ' lms-lit' : '') + (top ? ' lms-top' : '')}
                          style={{
                            ['--c' as string]: reduced ? 0 : c,
                            ['--r' as string]: reduced ? 0 : fromBottom,
                            filter: isAct && lit ? `url(#lms-glow-${glowId})` : undefined,
                          }}
                        />
                      );
                    })}
                    <rect
                      className="lms-hit"
                      x={c * 10}
                      y={0}
                      width={10}
                      height={H}
                      onPointerEnter={() => setActive(c)}
                      onPointerDown={() => setActive(c)}
                    />
                  </g>
                );
              })}
            </svg>
            <div
              className="lms-guide"
              style={{ left: ((Math.max(active, 0) + 0.5) / Math.max(n, 1)) * 100 + '%' }}
            />
            <div
              className={'lms-tip' + (active > n * 0.66 ? ' lms-flipx' : '')}
              aria-live="polite"
              style={{
                left: ((Math.max(active, 0) + 0.5) / Math.max(n, 1)) * 100 + '%',
                top: 'clamp(26px,' + ((1 - peak / rows) * 100 + 50 / rows) + '%,calc(100% - 26px))',
              }}
            >
              <div className="lms-tip-d">{a ? a.label : ''}</div>
              <div className="lms-tip-v">
                <span className="lms-sr">{a ? valuePrefix + format(a.value) : ''}</span>
                <Rolling text={valuePrefix + format(a ? a.value : 0)} />
              </div>
            </div>
          </div>
        </div>

        <div className="lms-axis" aria-hidden="true">
          <span>{data[0]?.label}</span>
          <span>{data[Math.floor(n / 2)]?.label}</span>
          <span>{data[n - 1]?.label}</span>
        </div>
      </div>

      {footer && <div className="mt-4 pt-3.5 border-t border-black/[0.07] dark:border-white/[0.08]">{footer}</div>}
    </div>
  );
}
