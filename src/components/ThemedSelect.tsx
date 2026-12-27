import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface ThemedSelectOption<T extends string = string> {
  value: T;
  label: string;
  sublabel?: string;
  dotColor?: string;
  disabled?: boolean;
}

type SelectVariant = 'field' | 'pill' | 'ghost';

interface ThemedSelectProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  options: ThemedSelectOption<T>[];
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  variant?: SelectVariant;
  className?: string;
  triggerClassName?: string;
  menuMinWidth?: number;
  align?: 'left' | 'right';
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  openUp: boolean;
  maxHeight: number;
}

const MENU_MAX_H = 260;
const MENU_GAP = 6;
const VIEWPORT_PAD = 10;

function computeMenuCoords(
  anchorEl: HTMLElement,
  minWidth: number,
  align: 'left' | 'right',
  itemCount: number
): MenuCoords {
  const rect = anchorEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(Math.max(rect.width, minWidth), vw - VIEWPORT_PAD * 2);
  const estimatedH = Math.min(MENU_MAX_H, Math.max(48, itemCount * 38 + 16));

  const spaceBelow = vh - rect.bottom - MENU_GAP - VIEWPORT_PAD;
  const spaceAbove = rect.top - MENU_GAP - VIEWPORT_PAD;
  const openUp = spaceBelow < Math.min(estimatedH, 160) && spaceAbove > spaceBelow;

  const availableH = Math.max(120, Math.min(MENU_MAX_H, openUp ? spaceAbove : spaceBelow));
  const top = openUp
    ? Math.max(VIEWPORT_PAD, rect.top - MENU_GAP)
    : Math.min(vh - VIEWPORT_PAD, rect.bottom + MENU_GAP);

  let left = align === 'right' ? rect.right - width : rect.left;
  left = Math.max(VIEWPORT_PAD, Math.min(left, vw - width - VIEWPORT_PAD));

  return { top, left, width, openUp, maxHeight: availableH };
}

export function ThemedSelect<T extends string = string>({
  value,
  onChange,
  options,
  placeholder = 'Select...',
  ariaLabel,
  id,
  disabled = false,
  variant = 'field',
  className = '',
  triggerClassName = '',
  menuMinWidth = 0,
  align = 'left',
}: ThemedSelectProps<T>) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );

  const selected = useMemo(
    () => options.find((o) => o.value === value) || null,
    [options, value]
  );

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const minW = menuMinWidth || (variant === 'pill' ? 156 : variant === 'ghost' ? 152 : triggerRef.current.getBoundingClientRect().width);
    setCoords(computeMenuCoords(triggerRef.current, minW, align, options.length));
  }, [align, menuMinWidth, options.length, variant]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    setActiveIndex(idx >= 0 ? idx : Math.max(0, options.findIndex((o) => !o.disabled)));

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open, options, updatePosition, value]);

  useEffect(() => {
    if (!open || !menuRef.current) return;
    const el = menuRef.current.querySelector<HTMLElement>(`[data-option-index="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const moveActive = (delta: number) => {
    if (!options.length) return;
    let next = activeIndex;
    for (let i = 0; i < options.length; i++) {
      next = (next + delta + options.length) % options.length;
      if (!options[next].disabled) {
        setActiveIndex(next);
        break;
      }
    }
  };

  const commitOption = (opt: ThemedSelectOption<T>) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else moveActive(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) setOpen(true);
      else moveActive(-1);
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      const first = options.findIndex((o) => !o.disabled);
      if (first >= 0) setActiveIndex(first);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      for (let i = options.length - 1; i >= 0; i--) {
        if (!options[i].disabled) {
          setActiveIndex(i);
          break;
        }
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (options[activeIndex]) commitOption(options[activeIndex]);
    } else if (e.key === 'Tab' && open) {
      setOpen(false);
    }
  };

  const baseTrigger =
    variant === 'pill'
      ? 'inline-flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border border-transparent transition-all duration-150 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/60'
      : variant === 'ghost'
        ? 'inline-flex items-center justify-between gap-1.5 w-full bg-transparent text-[13.5px] font-semibold text-[#111e22] dark:text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/50 rounded-lg py-0.5'
        : 'inline-flex items-center justify-between gap-2 w-full h-9 px-3 rounded-xl bg-white/90 dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] font-medium text-[#111e22] dark:text-white hover:border-[#0F766E]/45 dark:hover:border-[#45D1C2]/45 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/50';

  const openRing =
    open && variant === 'field'
      ? 'border-[#0F766E] dark:border-[#45D1C2] ring-2 ring-[#0F766E]/20 dark:ring-[#45D1C2]/20'
      : '';

  return (
    <div className={`relative ${variant === 'pill' ? 'inline-block' : 'w-full'} ${className}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((v) => !v)}
        onKeyDown={handleKeyDown}
        className={`${baseTrigger} ${openRing} ${disabled ? 'opacity-55 cursor-not-allowed' : ''} ${triggerClassName}`}
      >
        <span className="truncate text-left flex-1 min-w-0">
          {selected ? selected.label : <span className="text-[#788d93] dark:text-[#8ea5aa]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${variant === 'pill' ? 'opacity-75' : 'text-[#5b7177] dark:text-[#9ab0b5]'}`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 9999,
            }}
            className="overflow-y-auto reditus-scroll rounded-2xl bg-white/96 dark:bg-[#132127]/96 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_44px_-12px_rgba(14,34,40,0.24)] dark:shadow-[0_22px_52px_-12px_rgba(0,0,0,0.7)] p-1.5"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={`${opt.value}-${idx}`}
                  type="button"
                  role="option"
                  data-option-index={idx}
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onMouseEnter={() => !opt.disabled && setActiveIndex(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitOption(opt)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-colors duration-100 cursor-pointer ${
                    opt.disabled
                      ? 'opacity-45 cursor-not-allowed'
                      : isSelected
                        ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2]'
                        : isActive
                          ? 'bg-black/[0.045] text-[#111e22] dark:bg-white/[0.08] dark:text-white'
                          : 'text-[#283c42] dark:text-[#d0dee1]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 flex-1">
                    {opt.dotColor && (
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: opt.dotColor }}
                      />
                    )}
                    <span className="flex flex-col min-w-0 flex-1">
                      <span className={`text-[13px] truncate ${isSelected ? 'font-semibold' : 'font-medium'}`}>
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span
                          className={`text-[11px] truncate tabular-nums ${
                            isSelected
                              ? 'text-[#0F766E]/80 dark:text-[#45D1C2]/80'
                              : 'text-[#657b81] dark:text-[#92aab0]'
                          }`}
                        >
                          {opt.sublabel}
                        </span>
                      )}
                    </span>
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#0F766E] dark:text-[#45D1C2]" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

interface ThemedComboboxProps {
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export const ThemedCombobox: React.FC<ThemedComboboxProps> = ({
  value,
  onChange,
  suggestions,
  placeholder,
  required,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    const unique = Array.from(new Set(suggestions.filter(Boolean)));
    if (!q) return unique;
    const matches = unique.filter((s) => s.toLowerCase().includes(q));
    return matches.length > 0 ? matches : unique;
  }, [suggestions, value]);

  const updatePosition = useCallback(() => {
    if (!inputRef.current) return;
    setCoords(
      computeMenuCoords(
        inputRef.current,
        inputRef.current.getBoundingClientRect().width,
        'left',
        filtered.length
      )
    );
  }, [filtered.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (inputRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      updatePosition();
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) setOpen(true);
      else setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' && open && filtered[activeIndex]) {
      e.preventDefault();
      onChange(filtered[activeIndex]);
      setOpen(false);
    } else if (e.key === 'Escape' && open) {
      setOpen(false);
    }
  };

  return (
    <div className="relative w-full">
      <input
        ref={inputRef}
        type="text"
        required={required}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setActiveIndex(0);
          if (filtered.length > 0) setOpen(true);
        }}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        className={`w-full h-9 pl-3 pr-8 rounded-xl bg-white/90 dark:bg-[#1b2b32] border border-black/10 dark:border-white/15 text-[13px] text-[#111e22] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#0F766E]/45 focus:border-[#0F766E] dark:focus:border-[#45D1C2] transition-all ${className}`}
      />
      {suggestions.length > 0 && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle suggestions"
          onClick={() => {
            setOpen((v) => !v);
            inputRef.current?.focus();
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-[#5b7177] dark:text-[#9ab0b5] hover:text-[#0F766E] dark:hover:text-[#45D1C2] cursor-pointer"
        >
          <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {open &&
        coords &&
        filtered.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width,
              maxHeight: coords.maxHeight,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 9999,
            }}
            className="overflow-y-auto reditus-scroll rounded-2xl bg-white/96 dark:bg-[#132127]/96 backdrop-blur-2xl border border-black/[0.08] dark:border-white/[0.12] shadow-[0_18px_44px_-12px_rgba(14,34,40,0.24)] dark:shadow-[0_22px_52px_-12px_rgba(0,0,0,0.7)] p-1.5"
          >
            {filtered.map((item, idx) => {
              const isSelected = item.toLowerCase() === value.trim().toLowerCase();
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(item);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-[13px] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F766E]/25 dark:text-[#45D1C2] font-semibold'
                      : isActive
                        ? 'bg-black/[0.045] text-[#111e22] dark:bg-white/[0.08] dark:text-white font-medium'
                        : 'text-[#283c42] dark:text-[#d0dee1] font-medium'
                  }`}
                >
                  <span className="truncate">{item}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0 text-[#0F766E] dark:text-[#45D1C2]" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
};
