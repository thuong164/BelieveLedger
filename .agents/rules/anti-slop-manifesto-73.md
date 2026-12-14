---
trigger: always_on
description: "The Anti-Slop Manifesto: 73 Rules for Unique Design (Sailop Research 2026). Mandatory design rules separating AI default output from intentional craft."
---

# The Anti-Slop Manifesto: 73 Rules for Unique Design

> Source: Sailop Research 2026 (The Anti-Slop Manifesto).
> All 73 rules follow a strict contrast: **NEVER** (the statistical AI default) vs **ALWAYS** (the intentional human-grade alternative).

---

## 1. Color Rules (12 Rules)

1. **Rule 01 (Hue Band Exclusion)**: **NEVER** use a primary hue between 200 and 290 deg (the blue-indigo-violet band that yields `#3b82f6` / `bg-blue-600` / `indigo-600`). **ALWAYS** choose a primary hue outside this band (warm amber, ochre, terra cotta, emerald, moss, burgundy, plum, bronze).
2. **Rule 02 (Off-White Backgrounds)**: **NEVER** ship pure `#ffffff` as a page canvas background. **ALWAYS** tint the off-white (`#f5f0eb` warm, `#f8f9fa` neutral-cool, `#eef2f1` mineral).
3. **Rule 03 (Off-Black Text)**: **NEVER** set primary body or title text to pure `#000000`. **ALWAYS** use an off-black calibrated to the palette (`#1c1714` warm slate, `#141820` deep midnight, `#0f172a` navy black).
4. **Rule 04 (Design Tokens Over Raw Tailwind)**: **NEVER** use Tailwind default color scale values raw in components (`text-gray-500`, `bg-slate-900`). **ALWAYS** define custom semantic tokens (`--color-fg`, `--color-bg-surface`, `--color-accent`) that map to the project brand.
5. **Rule 05 (Three-Level Muted Hierarchy)**: **NEVER** give all secondary or muted text the same opacity. **ALWAYS** provide at least 3 distinct hierarchy levels: `fg` (primary), `fg-muted` (subtitles/labels), `fg-faint` (metadata/hints).
6. **Rule 06 (Soft Accent Tints)**: **NEVER** leave an accent color without a soft variant. **ALWAYS** define `accent-soft` as the accent color at 8-12% opacity for subtle badges, table highlight rows, and focus rings.
7. **Rule 07 (Multi-Hue Palettes)**: **NEVER** build the entire color palette from a single hue ramp. **ALWAYS** pair with a complementary or split-complementary secondary accent.
8. **Rule 08 (Brand-Shifted Neutrals)**: **NEVER** use neutral grays (`gray-50` to `gray-900`) unshifted. **ALWAYS** tint neutral grays slightly toward your base hue so borders and backgrounds feel organic to the brand.
9. **Rule 09 (Custom Text Selection)**: **NEVER** skip `::selection` styling. **ALWAYS** declare a custom selection background in your brand accent with legible contrast.
10. **Rule 10 (Separated Border Semantics)**: **NEVER** reuse muted text color as a border color. **ALWAYS** maintain distinct `border-subtle` (table dividers) and `border-strong` (card frames, inputs) tokens.
11. **Rule 11 (HSL/OKLCH Lightness Intent)**: **NEVER** reason in raw random hex codes. **ALWAYS** think in HSL or OKLCH and convert, keeping saturation and perceived lightness intentional.
12. **Rule 12 (Contrast Ratios)**: **NEVER** ignore accessibility contrast. **ALWAYS** hold a minimum of 4.5:1 for body copy and 3.0:1 for large display titles.

---

## 2. Typography Rules (11 Rules)

13. **Rule 13 (No Generic Grotesque Defaults)**: **NEVER** ship Inter, Roboto, `system-ui`, or bare `sans-serif` as the primary brand font. **ALWAYS** name an intentional typeface with personality (e.g., Plus Jakarta Sans, Outfit, Cabinet Grotesk, General Sans, Fraunces, Bitter, Newsreader).
14. **Rule 14 (Display + Body Pairing)**: **NEVER** use a single font family for every level from H1 to footnote. **ALWAYS** pair an editorial display face (serif or expressive grotesque) with a clean, high-legibility body face.
15. **Rule 15 (Level Weight Variation)**: **NEVER** set every heading level to bold weight `700`. **ALWAYS** vary font weight purposefully by level (e.g., `800` for H1, `700` for H2, `600` for H3, `500` for subtitles).
16. **Rule 16 (Negative Display Tracking)**: **NEVER** leave large display headlines at default character tracking. **ALWAYS** apply tight negative letter-spacing (`-0.02em` to `-0.04em`) on titles above 32px.
17. **Rule 17 (Differential Line Height)**: **NEVER** apply a uniform line-height across the application. **ALWAYS** keep headlines tight (`1.1` to `1.2`) and body text comfortably loose (`1.5` to `1.7`).
18. **Rule 18 (Headline Text Wrap Balance)**: **NEVER** skip `text-wrap: balance` on headings. **ALWAYS** apply `text-wrap: balance` to eliminate single-word orphan lines.
19. **Rule 19 (Body Text Wrap Pretty)**: **NEVER** skip `text-wrap: pretty` on paragraph bodies. **ALWAYS** include `text-wrap: pretty` to prevent awkward ragging at line ends.
20. **Rule 20 (Fluid Type Scale)**: **NEVER** rely on rigid desktop-only font sizes. **ALWAYS** define a responsive fluid scale using `clamp()` (e.g., `clamp(1.75rem, 4vw, 2.75rem)`).
21. **Rule 21 (Dedicated Monospace Token)**: **NEVER** let financial figures, codes, or timestamps fallback to OS default monospace. **ALWAYS** define a dedicated tabular monospace font token (e.g., JetBrains Mono, Space Mono, Fira Code) with `tabular-nums`.
22. **Rule 22 (Preconnect Font CDN)**: **NEVER** load web fonts without `<link rel="preconnect">`. **ALWAYS** preconnect to the font host domain to avoid layout shifts.
23. **Rule 23 (Strict Family Budget)**: **NEVER** load more than 3 font families into the bundle. **ALWAYS** cap font budget at: display + body + monospace.

---

## 3. Layout Rules (10 Rules)

24. **Rule 24 (Break 3-Equal-Card Grid)**: **NEVER** default to `grid-template-columns: repeat(3, 1fr)`. **ALWAYS** use asymmetric ratios (`5fr 3fr`, `3fr 5fr`, `2fr 1fr`) or staggered bento grids.
25. **Rule 25 (Asymmetric Section Alignment)**: **NEVER** center-align every section container and headline. **ALWAYS** introduce left-aligned, off-center, or sidebar-anchored layouts.
26. **Rule 26 (Custom Container Widths)**: **NEVER** use Tailwind's `max-w-7xl` (1280px) on every single page block. **ALWAYS** vary container widths intentionally (e.g., 980px for readouts, 1140px for dashboards, full-bleed with gutter for data tables).
27. **Rule 27 (Relationship-Driven Gaps)**: **NEVER** use a single universal `gap-6` or `gap-8` on every flex/grid. **ALWAYS** tighten gaps for closely related items and expand for distinct concepts.
28. **Rule 28 (Distinct Hero Breathing Room)**: **NEVER** give the hero header the same vertical padding as standard body sections. **ALWAYS** allocate distinctive vertical space (`120px` to `160px` top padding) for the lead landmark.
29. **Rule 29 (Multi-Tier Section Spacing)**: **NEVER** repeat one uniform section padding throughout a page (`py-20` on every section). **ALWAYS** define at least three rhythm tiers (`section-compact`, `section-standard`, `section-expansive`).
30. **Rule 30 (Template Sequence Breaking)**: **NEVER** follow the predictable AI sequence: hero -> 3 feature cards -> pricing -> footer. **ALWAYS** break expectations with live data consoles, metric readouts, or process timelines.
31. **Rule 31 (Intentional Mobile Collapse)**: **NEVER** let multi-column grids squeeze horizontally on small viewports. **ALWAYS** define clear mobile breakpoints that reorganize into single-column or horizontal-swipe views.
32. **Rule 32 (Asymmetric Column Splits)**: **NEVER** give every twin column block a 50/50 split. **ALWAYS** ship at least one 7:5 or 5:7 ratio block.
33. **Rule 33 (Container Query Adaptation)**: **NEVER** resize reusable widgets purely against global viewport media queries. **ALWAYS** use `@container` queries for cards and modules placed in flexible sidebars or split panes.

---

## 4. Animation Rules (10 Rules)

34. **Rule 34 (Explicit Transition Properties)**: **NEVER** write `transition: all` or `transition-all`. **ALWAYS** name properties explicitly (`transition: transform 180ms ease, opacity 180ms ease`).
35. **Rule 35 (Custom Cubic-Bezier Curves)**: **NEVER** use default browser `ease-in-out` on interactive controls. **ALWAYS** employ tuned cubic-bezier curves (e.g., `cubic-bezier(0.22, 1, 0.36, 1)` for smooth decelerated entrance).
36. **Rule 36 (Scaled Duration Hierarchy)**: **NEVER** assign a single animation duration to all components. **ALWAYS** scale durations: micro-interactions (hover/active: 120-180ms), medium states (dialogs/drawers: 240-320ms), macro page transitions (400-600ms).
37. **Rule 37 (Mandatory Reduced Motion)**: **NEVER** omit `@media (prefers-reduced-motion: reduce)`. **ALWAYS** disable large translations and scale effects for users requesting reduced motion.
38. **Rule 38 (Loading-Only Pulsing)**: **NEVER** attach `animate-pulse`, `animate-bounce`, or `animate-spin` to static cards, prices, or CTAs. **ALWAYS** restrict pulsing animations strictly to active loading skeletons and pending network requests.
39. **Rule 39 (Context-Matched Timing)**: **NEVER** apply a generic `duration-300` indiscriminately. **ALWAYS** tune timing to the user physical action (140ms button press, 250ms dropdown reveal).
40. **Rule 40 (Split Enter/Exit Easing)**: **NEVER** use the identical easing curve for appearance and disappearance. **ALWAYS** enter with a gentle deceleration curve and exit with an accelerated curve.
41. **Rule 41 (Hardware-Accelerated Properties)**: **NEVER** animate layout geometry (`width`, `height`, `top`, `left`, `margin`). **ALWAYS** animate composited properties (`transform`, `opacity`, `clip-path`).
42. **Rule 42 (Transitions for Simple States)**: **NEVER** instantiate heavy `@keyframes` for basic hover or focus transitions. **ALWAYS** use clean CSS transitions for interactive feedback.
43. **Rule 43 (Animation Fill Mode)**: **NEVER** let an animated entrance snap back to origin on completion. **ALWAYS** set `animation-fill-mode: forwards` or `both` when final state must persist.

---

## 5. Component Rules (10 Rules)

44. **Rule 44 (Differentiated Corner Radii)**: **NEVER** apply a uniform `rounded-lg` (8px) or `rounded-2xl` (16px) to every element. **ALWAYS** vary border-radii hierarchically (e.g., buttons 4-6px, cards 8-10px, modals 14-16px).
45. **Rule 45 (Borders Over Heavy Shadows)**: **NEVER** stamp identical muddy `shadow-md` / `shadow-lg` on every white card. **ALWAYS** use subtle borders (`1px solid var(--border-subtle)`) with micro-elevation for depth.
46. **Rule 46 (Meaningful Button Hierarchy)**: **NEVER** give primary, secondary, and tertiary buttons nearly identical visual weights. **ALWAYS** ensure stark visual distance (filled primary, outlined secondary, subtle ghost).
47. **Rule 47 (Purposeful Iconography)**: **NEVER** drop an unconsidered generic Lucide icon into every feature card corner. **ALWAYS** include an icon only when it adds semantic meaning, or omit in favor of typography.
48. **Rule 48 (Content-Shaped Card Containers)**: **NEVER** force diverse business entities into a clone card container. **ALWAYS** allow card layout, density, and height to reflect the underlying domain data.
49. **Rule 49 (Frequency-Scaled Controls)**: **NEVER** size high-frequency action buttons the same as rare destructive actions. **ALWAYS** scale size, position, and hit-area by operational frequency.
50. **Rule 50 (Restrained Backdrop Blur)**: **NEVER** spray `backdrop-blur-md` on every card and popup. **ALWAYS** weigh solid, crisp-bordered surfaces before reaching for blur effects.
51. **Rule 51 (Content-Driven List Heights)**: **NEVER** enforce a fixed pixel height on list items containing dynamic copy. **ALWAYS** allow content to dictate height with standardized vertical padding.
52. **Rule 52 (Differentiated Hover Responses)**: **NEVER** apply identical hover behavior everywhere. **ALWAYS** vary feedback (subtle lift on cards, color shift on links, border glow on inputs).
53. **Rule 53 (Action-Specific Call to Action)**: **NEVER** repeat "Get Started" across every single section. **ALWAYS** provide context-aware CTAs ("Tra cứu hồ sơ", "Xem chi tiết chỉ số", "Tải báo cáo kiểm toán").

---

## 6. Structure Rules (10 Rules)

54. **Rule 54 (Semantic HTML Landmarks)**: **NEVER** assemble layouts using nested `<div>` tags exclusively. **ALWAYS** use semantic elements (`<main>`, `<article>`, `<section>`, `<nav>`, `<aside>`, `<header>`, `<footer>`).
55. **Rule 55 (Hierarchy-Matched Nesting)**: **NEVER** flatten complex component groups into a single monolithic flat level. **ALWAYS** nest elements to match domain relationship.
56. **Rule 56 (Strict Heading Level Continuity)**: **NEVER** skip heading levels (e.g., jumping from `<h1>` directly to `<h3>`). **ALWAYS** maintain sequential hierarchy for screen readers and SEO.
57. **Rule 57 (Intent-Driven Class Naming)**: **NEVER** name classes or components based on transient visual style (`.blue-btn`, `.big-card`). **ALWAYS** name by domain role (`.cta-submit`, `.metric-card`, `.audit-badge`).
58. **Rule 58 (Separation of Concerns)**: **NEVER** intermix inline CSS styling, markup, and raw business logic into unreadable soup. **ALWAYS** keep components modular with clear state and style boundaries.
59. **Rule 59 (Informative Image Alt Attributes)**: **NEVER** omit `alt` attributes or write lazy placeholders (`alt="image"`). **ALWAYS** provide meaningful descriptive text, or `alt=""` for purely decorative graphics.
60. **Rule 60 (Unique Route Metadata)**: **NEVER** duplicate a single generic meta description across all routes. **ALWAYS** generate route-specific titles and summaries.
61. **Rule 61 (Social Share Card Metadata)**: **NEVER** forget Open Graph (`og:*`) and Twitter card tags. **ALWAYS** provide preview image, title, and site name for proper social integration.
62. **Rule 62 (Canonical URLs)**: **NEVER** omit canonical link tags on primary landing and documentation pages. **ALWAYS** declare `<link rel="canonical">`.
63. **Rule 63 (Accurate Descriptive Page Titles)**: **NEVER** use boilerplate `<title>` tags like "Home" or "Dashboard". **ALWAYS** provide informative titles formatted as "[Page Name] - [Portal Name] | [Product]".

---

## 7. Spacing Rules (10 Rules)

64. **Rule 64 (Off-Grid Rhythm)**: **NEVER** restrict all spacing exclusively to rigid 4px/8px multiples (`p-4`, `p-8`, `p-12`). **ALWAYS** incorporate deliberate off-grid values (5px, 14px, 18px, 22px) to introduce organic cadence.
65. **Rule 65 (Multi-Tier Section Paddings)**: **NEVER** use a single repeated vertical padding on all pages. **ALWAYS** establish distinct tiers for headers, feature zones, and footers.
66. **Rule 66 (Density-Calibrated Gaps)**: **NEVER** reuse the same grid gap across all modules. **ALWAYS** scale grid and flex gaps based on content density (compact for tabular metrics, spacious for editorial).
67. **Rule 67 (Intentional Micro-Padding)**: **NEVER** default to `p-4` (16px) for compact tags and badges. **ALWAYS** employ precise micro-padding (`6px 12px`, `8px 14px`).
68. **Rule 68 (Hero Vertical Distinction)**: **NEVER** match hero vertical margins to standard content sections. **ALWAYS** provide noticeably greater breathing room around the hero.
69. **Rule 69 (Constrained Auto-Centering)**: **NEVER** use `margin: 0 auto` without a calibrated `max-width`. **ALWAYS** bind centering to an explicit, intentional maximum readable width.
70. **Rule 70 (Micro-Alignment Spacing)**: **NEVER** omit fine optical adjustments (2-5px offsets) on icons paired with typography. **ALWAYS** align icons optically to cap-height.
71. **Rule 71 (Differentiated Text Spacing)**: **NEVER** impose an identical bottom margin on paragraphs, captions, and blockquotes. **ALWAYS** vary vertical distance according to content relationship.
72. **Rule 72 (Context-Calibrated Units)**: **NEVER** express all dimensions in a single unit. **ALWAYS** use `px` for sharp borders, `rem` for accessible type and layout, `ch` for line measure.
73. **Rule 73 (Generous Whitespace Expenditure)**: **NEVER** starve a layout of empty space to cram widgets above the fold. **ALWAYS** expend whitespace purposefully to allow the interface to breathe.
