# Reditus OS — UI Theme & Design System Guide

> **How to use this file in a new app:**
> Drop this file into the root of any React + Vite + Tailwind CSS v4 project (or paste it into your coding assistant prompt) and say:
> *"Restyle the entire app to match `DESIGN_SYSTEM.md` exactly. Keep the target app's own brand name, domain data, routes, and features—replace only the visual theme, layout shell, typography, colors, surfaces, components, scrollbars, effects, charts, and motion."*

---

## 1. Visual Identity & Core Rules

**Aesthetic:** Luminous **frosted glassmorphism** floating over an atmospheric **seafoam-teal and warm apricot-coral silk ribbon backdrop**, paired with a nocturnal **Obsidian midnight** dark mode (`html.dark`).

### Core Design Principles
1. **Signature Color Discipline:**
   - **Primary Action (Coral):** `#E8663A` (hover `#D5582E`) — `rounded-full` primary CTA buttons, unread notification dot, and key spotlight accents.
   - **Brand Accent (Teal):** `#0F766E` / `#2A9D8F` light, `#45D1C2` / `#5EEAD4` dark — active sidebar pills, active tabs, toggles, focus rings, positive/paid/approved states.
   - **Warning / Attention (Amber):** `#B45309` / `#D97706` light, `#F6B95E` dark — pending approvals, partial payments, Watch tiers, caution indicators.
   - **Danger / Critical (Red):** `#C83E2B` (text `#B83B28`, tint `#FEF2F0` / `#FFF5F2`, border `#F3CBC1`; dark text `#F88373`, tint `rgba(200,62,43,0.22)`) — overdue invoices, rejected expenses, at-risk churn alerts, destructive/reset buttons.
   - **Neutral Inks:** `#171B1E` / `#18181B` primary, `#3F3F46` / `#52525B` secondary, `#647178` / `#71717A` muted (`#EEF3F5`, `#B4C3CB`, `#93A6B0` in dark mode).
2. **Layered Glass Depth (max 2 nested levels):**
   - Layer 0: Fixed `<SilkBackground />` (ambient gradient + blurred blooms + flowing SVG silk ribbons).
   - Layer 1: `.glass-panel` — major panels, collapsible sidebar, unified KPI strip (`rounded-[20px]`–`rounded-[22px]`).
   - Layer 1 (soft): `.glass-panel-soft` — lighter secondary sections (`rounded-[18px]`).
   - Layer 2: `.glass-inner` — nested tables, inner cards, subtle rows (`rounded-[12px]`–`rounded-[20px]`).
   - Controls: `.glass-pill` — circular header utility buttons, secondary pill buttons, close buttons.
   - Legacy aliases `.glass-surface`, `.glass-subcard`, and `.glass-pill-nav` map identically to `.glass-panel`, `.glass-inner`, and `.glass-pill` for compatibility.
3. **Typography (3-font stack):**
   - **Body & UI:** `Poppins` (fallback `Outfit`, system sans)
   - **Headings & Display (`.font-display`, `h1`–`h4`):** `Outfit` (fallback `Poppins`)
   - **Metrics, IDs, Currency & Tables (`.font-mono-num`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums`
4. **Shape Language:**
   - `rounded-full` for primary/secondary/danger buttons, sidebar nav items, filter tabs, toggles, avatars, and header search bar.
   - `rounded-[20px]`–`rounded-[22px]` for panels, sidebars, modals, and drawers.
   - `rounded-[10px]`–`rounded-[12px]` for form inputs, segmented controls, and alert banners.
5. **No native `<select>` or `<datalist>`:** Always use portal-rendered `ThemedSelect` / `ThemedCombobox` with frosted glass styling, keyboard navigation, and viewport clamping.
6. **Automatic dark-mode utility remapping:** `html.dark` automatically remaps un-paired light utilities (`.bg-white:not([class*="dark:bg-"])`, tinted status surfaces, charcoal buttons → teal, dark inks, and hairline borders) while respecting explicit `dark:*` overrides.
7. **Reduced motion compliance:** Gate intro curtains and disable continuous conic beam, pearlescent rotation, and micro-motion animations under `@media (prefers-reduced-motion: reduce)`.

---

## 2. Color Palette & Token Reference

### Light Mode (Default)
| Role | Hex / Value | Usage |
| :--- | :--- | :--- |
| Primary Ink | `#171B1E` / `#18181B` | Page titles, headings, primary labels |
| Secondary Ink | `#3F3F46` / `#52525B` | Body copy, form labels, secondary actions |
| Muted Ink | `#647178` / `#71717A` | Hints, metadata, table headers, captions |
| Placeholder Ink | `#8E98A0` | Input placeholders |
| Primary CTA (Coral) | `#E8663A` (hover `#D5582E`) | Primary `rounded-full` action buttons, Net profit badge, unread dot |
| Brand Accent (Teal) | `#0F766E` (hover `#0D655E`) | Active nav pill, selected tabs, toggles, focus rings, positive/paid states |
| Secondary Teal | `#2A9D8F` | Secondary chart series, links, info icons |
| Teal Tint Surface | `#E6F4F2` / `#EAF4F3` | Paid/approved/active status pills |
| Warning / Caution (Amber) | `#B45309` / `#D97706` | Pending, partially paid, Watch tier, caution badges |
| Warning Tint Surface | `#FEF3DF` / `#FEF7EB` | Warning/pending callouts & pills |
| Danger / Critical (Red) | `#C83E2B` (text `#B83B28`) | Overdue, rejected, At Risk churn alerts, reset/destructive buttons |
| Danger Tint Surface | `#FEF2F0` / `#FFF5F2` (border `#F3CBC1`) | Error banners, overdue/rejected pills, danger buttons |
| Fallback Body BG | `#F4F6F5` | Base canvas before backdrop mounts |

### Dark Mode (`html.dark` — Obsidian)
| Role | Hex / Value | Usage |
| :--- | :--- | :--- |
| Base Background | `#080D10` | `html` / `body` canvas |
| `.glass-panel` | `rgba(17, 25, 31, 0.78)` | Primary cards, sidebar, modals, drawers |
| `.glass-panel-soft` | `rgba(15, 22, 27, 0.68)` | Secondary containers |
| `.glass-inner` | `rgba(22, 32, 39, 0.54)` | Nested cards, table containers |
| `.glass-pill` | `rgba(25, 36, 43, 0.88)` | Circular utility buttons, secondary pill buttons |
| Primary Text | `#EEF3F5` | Headings & primary values |
| Secondary Text | `#B4C3CB` | Body copy & labels |
| Muted Text | `#93A6B0` | Metadata, hints, captions |
| Luminous Teal | `#45D1C2` / `#5EEAD4` | High-contrast teal text & active icons |
| Luminous Danger Red | `#F88373` (tint `rgba(200,62,43,0.22)`) | Overdue, rejected, At Risk alerts |
| Luminous Warning Amber | `#F6B95E` (tint `rgba(180,83,9,0.22)`) | Pending, Watch tier, warnings |
| Scrollbar Thumb | `#2C3B44` (hover `#3D515D`) | Dark sleek capsule scrollbars |

### Workspace Background Themes (`UiThemeMode`)
1. `reditus-silk` (**Default Light**): Seafoam-teal (`#BEE3E0` → `#D9EEEC`) → pearlescent mist (`#EFEFED`) → warm apricot-coral (`#FBE6D5` → `#F8CFAF`), 4 blurred radial blooms, 8 translucent SVG silk ribbons & specular highlights.
2. `reditus-dark` (**Obsidian Dark**): Deep obsidian gradient (`#061216` → `#0A181E` → `#0E151B` → `#191418` → `#1E1512`) with deep ocean-teal and burnt-apricot glowing silk ribbons. Activates `html.dark`.
3. `neutral-surface` (**Flat Light**): Solid `#EEF3F2`.
4. `crisp-pearl` (**Subtle Daylight**): `linear-gradient(145deg, #F6F9F8 0%, #EFF4F3 52%, #F8F6F2 100%)`.

---

## 3. Typography & `index.html` Setup

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link
  href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Outfit:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap"
  rel="stylesheet"
/>
```

```html
<body class="bg-[#F4F6F5] text-[#18181B] antialiased selection:bg-[#0F766E]/15 selection:text-[#18181B]">
```

### Type Scale
| Element | Classes |
| :--- | :--- |
| Desktop Page Heading | `font-display text-[20px] xl:text-[22px] font-semibold tracking-[-0.02em] leading-snug` |
| Mobile Page Heading | `font-display text-[24px] font-semibold tracking-[-0.025em] leading-tight` |
| Section Card Title | `font-display text-[18px]–[20px] font-semibold tracking-[-0.02em]` |
| Primary KPI Value | `font-mono-num text-[clamp(1.35rem,1.8vw,2rem)] font-medium tracking-[-0.03em] leading-none` |
| Sidebar Group Label | `text-[10.5px] font-semibold uppercase tracking-[0.06em]` |
| Sidebar Nav Item | `text-[13px] font-medium` |
| Buttons | `text-[12px]–[13px] font-medium` (`whitespace-nowrap`) |
| Body / Table Cell | `text-[13px]` (Poppins) |
| Helper / Meta / IDs | `text-[11.5px]–[12px]` (use `.font-mono-num` for numbers/dates/IDs) |

---

## 4. Global Stylesheet Architecture (`src/index.css`)

Requires Tailwind CSS v4 with `@custom-variant dark (&:where(.dark, .dark *));`:

```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

@layer base {
  :root {
    font-family: 'Poppins', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #171B1E;
    color-scheme: light;
    --font-sans: 'Poppins', 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-display: 'Outfit', 'Poppins', sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, monospace;
  }

  h1, h2, h3, h4 {
    font-family: 'Outfit', 'Poppins', sans-serif;
  }

  body {
    margin: 0;
    min-height: 100vh;
    background-color: #F4F6F5;
    color: #171B1E;
  }

  .dark body {
    background-color: #080D10;
    color: #EEF3F5;
  }
}

/* Typography utilities */
.font-display { font-family: 'Outfit', 'Poppins', sans-serif; }
.font-mono-num { font-family: 'JetBrains Mono', ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.tabular-nums { font-variant-numeric: tabular-nums; }

/* Frosted glass surface tokens (plus legacy aliases) */
.glass-panel, .glass-surface {
  background: rgba(255, 255, 255, 0.56);
  backdrop-filter: blur(22px) saturate(140%);
  -webkit-backdrop-filter: blur(22px) saturate(140%);
  border: 1px solid rgba(255, 255, 255, 0.72);
  box-shadow: 0 8px 30px -8px rgba(24, 58, 68, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.glass-panel-soft {
  background: rgba(255, 255, 255, 0.44);
  backdrop-filter: blur(20px) saturate(135%);
  -webkit-backdrop-filter: blur(20px) saturate(135%);
  border: 1px solid rgba(255, 255, 255, 0.66);
  box-shadow: 0 8px 28px -8px rgba(24, 58, 68, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.55);
}

.glass-inner, .glass-subcard {
  background: rgba(255, 255, 255, 0.42);
  border: 1px solid rgba(23, 27, 30, 0.055);
}

.glass-pill, .glass-pill-nav {
  background: rgba(255, 255, 255, 0.76);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(255, 255, 255, 0.85);
  box-shadow: 0 2px 10px -2px rgba(24, 50, 60, 0.05);
}

/* Signature Teal Insight Card */
.insight-gradient {
  background:
    radial-gradient(circle at 86% 14%, rgba(162, 232, 232, 0.44) 0%, rgba(162, 232, 232, 0) 50%),
    linear-gradient(135deg, #166068 0%, #24848c 52%, #59b4b8 100%);
  box-shadow: 0 18px 34px -18px rgba(24, 114, 122, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.42);
}

/* Dark glass overrides */
html.dark .glass-panel, html.dark .glass-surface {
  background: rgba(17, 25, 31, 0.78);
  border-color: rgba(255, 255, 255, 0.09);
  box-shadow: 0 12px 34px -10px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
}
html.dark .glass-panel-soft {
  background: rgba(15, 22, 27, 0.68);
  border-color: rgba(255, 255, 255, 0.08);
}
html.dark .glass-inner, html.dark .glass-subcard {
  background: rgba(22, 32, 39, 0.54);
  border-color: rgba(255, 255, 255, 0.07);
}
html.dark .glass-pill, html.dark .glass-pill-nav {
  background: rgba(25, 36, 43, 0.88);
  border-color: rgba(255, 255, 255, 0.11);
}
```

### Sleek Capsule Scrollbars
- Global scrollbars: `10px` (`8px` inside scrollable children), `rounded-full` thumb `#CDD5DA` (dark `#2C3B44`), hover `#B5C0C7` (dark `#3D515D`).
- `.reditus-scroll`: `6px` slim transparent-track scrollbar, teal hover tint (`rgba(15,118,110,0.45)`).
- `.no-scrollbar`: hides scrollbars cleanly while keeping scroll functional.

### Automatic `html.dark` Utility Remapping
Scoped with `:not([class*="dark:..."])` so bare Tailwind light utilities automatically adapt in dark mode without overriding explicit `dark:*` classes:
- `.bg-white`, `.bg-white/95`–`40` → `rgba(20, 29, 36, 0.9)`
- Soft mint/slate fills (`#F6F9F9`, `#EEF3F2`, `#F8FAFA`, etc.) → `#162128` (hover `#1D2B34`)
- Tinted status fills: Teal → `rgba(15,118,110,0.24)`, Red → `rgba(200,62,43,0.22)`, Amber → `rgba(180,83,9,0.22)`
- Charcoal buttons (`#171B1E`, `#18181B`) → `#0F766E`
- Light inks (`#171B1E` / `#3F3F46` / `#647178`) → `#EEF3F5` / `#B4C3CB` / `#93A6B0`
- Accent texts: Teal → `#45D1C2`, Red → `#F88373`, Amber → `#F6B95E`
- Light hairline borders (`border-white/*`, `#DFE7E6`, `#E2E8F0`, etc.) → `rgba(255,255,255,0.1)`

---

## 5. Signature Animated Effects

### Effect 1: Rotating Teal-to-Coral Conic Beam Border
Used on:
- **Desktop header search trigger** (`Search workspace…`)
- **Global Search modal input**
- **Intelligence chat composer dock**

```tsx
<div className="chatbox-beam-shell relative rounded-full">
  <div aria-hidden="true" className="chatbox-beam-glow pointer-events-none absolute -inset-0.5 rounded-full" />
  <div className="relative flex items-center gap-2.5 rounded-full bg-white/82 dark:bg-[#142028]/88 backdrop-blur-md px-4 h-10">
    <div aria-hidden="true" className="chatbox-beam-border pointer-events-none absolute inset-0 rounded-full" />
    {/* Content with relative z-10 */}
  </div>
</div>
```

Driven by `@property --chatbox-beam-angle` rotating `0deg → 360deg` over `6.5s linear infinite` with teal (`#0F766E`, `#2FA19B`) → warm apricot/coral (`#F7B786`, `#F28C56`). Glow opacity boosts on `:focus-within`. Disabled under `prefers-reduced-motion: reduce`.

### Effect 2: Pearlescent Rotating Silk Button
CSS classes `.ordyne-newchat-btn`, `.ordyne-newchat-gradient`, and `.ordyne-newchat-rim` (plus `html.dark` variants) provide a soft rotating pearlescent teal-to-peach conic fill framed by a glossy white specular rim.

```tsx
<button type="button" className="ordyne-newchat-btn h-10 px-4 rounded-full inline-flex items-center justify-center gap-2 text-[13px] font-medium text-[#171B1E] dark:text-[#EEF3F5] cursor-pointer">
  <span aria-hidden="true" className="ordyne-newchat-gradient" />
  <span aria-hidden="true" className="ordyne-newchat-rim absolute inset-0 rounded-full pointer-events-none" />
  <Plus className="relative z-10 w-4 h-4 text-[#0F766E] dark:text-[#45D1C2]" />
  <span className="relative z-10">New chat</span>
</button>
```

> **Usage rule:** Reserved for the Intelligence `"New chat"` action. Keep the main workspace sidebar header clean (brand wordmark + collapse button only — no extra quick-action button in the sidebar).

### Micro-Motion Classes
`.live-dot-pulse`, `.live-dot-blink`, `.insight-fade-in`, `.thinking-dot-1/2/3`, `.ordyne-logo-spin`, plus page transition keyframes `.rl-intro-*`, `.rl-sidebar-enter`, `.rl-header-enter`, `.rl-stagger`, `.rl-page-enter`.

---

## 6. App Layout Shell & Navigation

```tsx
<div className="relative min-h-screen w-full transition-colors duration-200 flex flex-col">
  <LandingIntro />
  <SilkBackground theme={darkMode ? 'reditus-dark' : themeMode} />
  <div className="relative z-10 w-full flex-1 px-4 sm:px-6 lg:px-6 xl:px-8 2xl:px-10 py-4 lg:py-5 flex items-start">
    <GroupedNavBar ... />
    <div className="flex-1 min-w-0 flex flex-col gap-4 lg:gap-5">
      <header className="rl-header-enter flex items-center justify-between gap-3 shrink-0 print:hidden">
        {/* Left: mobile menu toggle / desktop reopen button / page heading + subtitle */}
        {/* Right: conic-beam search bar (desktop), circular .glass-pill search (mobile), Notifications (Coral dot), Dark/Light toggle, User Avatar */}
      </header>
      <main key={activeTab} className="rl-page-enter flex-1 flex flex-col gap-4 lg:gap-5 min-h-0">
        {children}
      </main>
    </div>
  </div>
</div>
```

### Collapsible Grouped Sidebar (`GroupedNavBar`)
- **Desktop:** `sticky top-5 self-start w-[252px] xl:w-[260px] glass-panel rounded-[22px] max-h-[calc(100vh-2.5rem)] flex flex-col overflow-hidden`.
- **Pinned top header:** Brand wordmark + circular `.glass-pill` collapse button (`border-b border-white/70 dark:border-white/[0.08]`) — clean single-row layout without a sidebar CTA button.
- **Nav items:** `rounded-full text-[13px] font-medium px-3 py-2`.
  - Active: `bg-[#0F766E] text-white shadow-[0_6px_16px_-6px_rgba(15,118,110,0.55)]`
  - Inactive: `text-[#3F3F46] dark:text-[#B4C3CB] hover:bg-white/75 dark:hover:bg-white/[0.06]`
- **Mobile drawer (`lg:hidden`):** `bg-[#18181B]/25 dark:bg-black/50 backdrop-blur-[4px]` overlay + `glass-panel rounded-r-[22px]` sheet (`w-[300px] max-w-[88vw]`).

---

## 7. Component Blueprints

### Buttons (All `rounded-full` Pills)
- **Primary CTA (Coral):** `h-9 px-4 rounded-full bg-[#E8663A] hover:bg-[#D5582E] shadow-[0_6px_18px_-4px_rgba(232,102,58,0.45)] text-white text-[12.5px]–[13px] font-medium whitespace-nowrap cursor-pointer transition-colors`
- **Secondary (Glass Pill):** `h-9 px-4 rounded-full glass-pill text-[#3F3F46] dark:text-[#EEF3F5] hover:bg-white hover:text-[#171B1E] text-[12.5px] font-medium cursor-pointer transition-colors`
- **Teal (Active / Tab / Positive):** `bg-[#0F766E] hover:bg-[#0D655E] text-white rounded-full`
- **Danger (Outline / Reject / Reset):** `h-9 px-4 rounded-full border border-[#C83E2B]/25 bg-[#FEF2F0]/90 hover:bg-[#FEF2F0] dark:bg-[rgba(200,62,43,0.22)] text-[#C83E2B] dark:text-[#F88373] text-[12.5px] font-medium cursor-pointer transition-colors`
- **Danger (Solid Confirm):** `h-9 px-4 rounded-full bg-[#C83E2B] hover:bg-[#a93323] text-white text-[12.5px] font-medium cursor-pointer transition-colors`

### Unified 4-Column KPI Strip
Single `.glass-panel rounded-[22px]` container divided by hairline rules:
- Icon badges: `#0F766E` (Balance), `#2A9D8F` (Revenue), `#B45309` (Expenses), `#E8663A` (Net profit).
- Values rendered with `font-mono-num text-[clamp(1.35rem,1.8vw,2rem)] font-medium tracking-[-0.03em]`.

### Semantic Status Pills
| State | Classes |
| :--- | :--- |
| Paid / Approved / Healthy / Active | `bg-[#E6F4F2] text-[#0F766E] dark:bg-[#0F3130] dark:text-[#45D1C2]` |
| Sent / Proposal / Info | `bg-[#EBF4F4] text-[#247f86] dark:bg-[#162C30] dark:text-[#7ccfd5]` |
| Pending / Partially paid / Watch | `bg-[#FEF3DF] text-[#B45309] dark:bg-[#2E200C] dark:text-[#F6B95E]` |
| Overdue / Rejected / At Risk | `bg-[#FEF2F0] text-[#B83B28] border border-[#F3CBC1] dark:bg-[rgba(200,62,43,0.22)] dark:text-[#F88373] dark:border-[#C83E2B]/30` |
| Draft / Neutral | `bg-[#eceeef] text-[#272c30] dark:bg-[#1e2022] dark:text-[#eef0f2]` |

### Modals & Drawers
- Backdrop: `fixed inset-0 z-40/50 bg-[#18181B]/20 dark:bg-black/55 backdrop-blur-[4px]`
- Panel: `glass-panel rounded-[22px] shadow-2xl` (put `overflow-y-auto reditus-scroll` without trailing `overflow-hidden` on scrollable modals).

### Data Tables & Dropdowns
- Wrap inner table blocks in `.glass-inner rounded-[20px] p-5` with headers/search/filters outside `overflow-x-auto reditus-scroll`.
- Use portal-rendered `ThemedSelect` / `ThemedCombobox` with `bg-white/96 dark:bg-[#132127]/96 backdrop-blur-2xl rounded-2xl`.

---

## 8. Quick Checklist for Applying to a New App

- [ ] Load `Poppins` (400–700), `Outfit` (400–700), and `JetBrains Mono` (400–500) in `index.html`.
- [ ] Configure Tailwind CSS v4 with `@custom-variant dark (&:where(.dark, .dark *));`, `.glass-panel` / `.glass-panel-soft` / `.glass-inner` / `.glass-pill`, capsule scrollbars, and automatic `html.dark` utility remapping.
- [ ] Mount `<SilkBackground />` fixed behind the `relative z-10` shell with all 4 theme modes (`reditus-silk`, `neutral-surface`, `crisp-pearl`, `reditus-dark`).
- [ ] Use `.font-display` (`Outfit`) on headings, `Poppins` on body/UI, and `.font-mono-num` (`JetBrains Mono` + `tabular-nums`) on metrics and IDs.
- [ ] Use **Coral (`#E8663A`) `rounded-full`** for primary CTAs, **Teal (`#0F766E` / `#45D1C2`)** for active nav/tabs/positive states, **Amber (`#B45309` / `#F6B95E`)** for warnings/pending, and **Red (`#C83E2B` / `#F88373`)** for overdue/rejected/at-risk/destructive actions.
- [ ] Add `.chatbox-beam-shell` rotating conic beam borders to the header search bar, global search modal input, and chat composer.
- [ ] Reserve `.ordyne-newchat-btn` pearlescent rotating button for the chat `"New chat"` control (keep the main workspace sidebar header clean without a quick-action button).
- [ ] Respect `prefers-reduced-motion` on every continuous animation.
