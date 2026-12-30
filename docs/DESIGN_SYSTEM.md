# KinFlow — Liquid Glass Design System & Foldable Spec

## 1. Visual Language ("Glasses Style" + Reference Fidelity)

KinFlow blends the exact visual hierarchy of the reference finance UI with **Frosted Liquid Glassmorphism**:

### Color Tokens
| Token | Light Glass Value | Dark Smoked Glass Value | Usage |
| :--- | :--- | :--- | :--- |
| `--brand-primary` | `#2563EB` | `#3B82F6` | Hero Balance Card, active pills, `+` FAB, primary headers |
| `--brand-deep` | `#1D4ED8` | `#1E40AF` | Gradient depth & hover elevation |
| `--glass-surface` | `rgba(255, 255, 255, 0.72)` | `rgba(17, 25, 48, 0.66)` | Primary cards, lists, modals |
| `--glass-surface-strong` | `rgba(255, 255, 255, 0.86)` | `rgba(22, 33, 62, 0.82)` | Bottom dock, floating date cards, popovers |
| `--glass-border` | `rgba(255, 255, 255, 0.80)` | `rgba(148, 179, 255, 0.18)` | Specular glass rim highlight |
| `--income-green` | `#16A34A` | `#4ADE80` | Income values, remaining budget badges, positive trend |
| `--expense-red` | `#EF4444` | `#FB7185` | Expenses, negative net totals, over-budget alerts |

### Category Badge Palette (Matching Reference UI)
- **Home**: `#10B981` (Emerald)
- **Food & Drink**: `#EA580C` / `#EF4444` (Warm Coral Red)
- **Shopping**: `#2563EB` (Cobalt Blue)
- **Trips**: `#9333EA` (Vivid Purple)
- **Transport**: `#F59E0B` (Amber Gold)
- **Health & Beauty**: `#22C55E` (Fresh Green)
- **Sport**: `#38BDF8` (Sky Cyan)
- **Kids**: `#1E293B` (Slate Ink / Deep Charcoal)

### Glass Recipe
```css
.glass-card {
  background: var(--glass-surface);
  backdrop-filter: blur(22px) saturate(180%);
  -webkit-backdrop-filter: blur(22px) saturate(180%);
  border: 1px solid var(--glass-border);
  box-shadow:
    0 12px 32px -8px var(--glass-shadow),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
  border-radius: 24px;
}
```

### Accessibility Fallbacks
- `@media (prefers-reduced-transparency: reduce)` automatically elevates surface opacity to `0.97` so glass blur never reduces readability.
- `@media (pointer: coarse)` enforces `44px × 44px` minimum interactive hit targets (WCAG 2.5.5).
- Dynamic viewport sizing (`100dvh`) and `env(safe-area-inset-*)` prevent clipping behind iOS Dynamic Island, Home Indicator, and Android gesture bars.

---

## 2. Foldable & Dual-Screen CSS Architecture

### Standard CSS Viewport Segments (Surface Duo & Foldables)
```css
/* Side-by-side dual screens (Surface Duo / Unfolded Fold) */
@media (horizontal-viewport-segments: 2) {
  .fold-shell {
    display: grid;
    grid-template-columns: env(viewport-segment-width 0 0) 1fr;
    column-gap: calc(env(viewport-segment-left 1 0) - env(viewport-segment-right 0 0));
  }
}

/* Top-and-bottom tabletop / flex mode */
@media (vertical-viewport-segments: 2) {
  .fold-shell {
    display: grid;
    grid-template-rows: env(viewport-segment-height 0 0) 1fr;
    row-gap: calc(env(viewport-segment-top 1 0) - env(viewport-segment-bottom 0 0));
  }
}
```

### Android Manifest Configuration (Included in `android/`)
- `android:resizeableActivity="true"`
- `android:configChanges="orientation|keyboardHidden|keyboard|screenSize|locale|smallestScreenSize|screenLayout|uiMode|navigation"`
This guarantees seamless fold/unfold transitions on Galaxy Z Fold and Surface Duo without recreating the WebView activity or dropping unsaved cashflow notes.
