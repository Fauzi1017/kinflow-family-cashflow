# KinFlow — Family Cashflow & Notes App

A **Liquid Glass (Glassmorphism)** Family Cashflow & Shared Notes app built with **React 19 + TypeScript + Vite + Capacitor (Android Studio & Xcode) + Supabase Realtime + Google AI Studio (Gemini 2.5 Flash)**, engineered with **Foldable & Dual-Screen (Galaxy Z Fold & Microsoft Surface Duo)** responsive layouts.

## Key Features
- **Reference-Faithful Liquid Glass UI**: Royal-Blue frosted glass Hero Balance Card with ticket-notch accents, translucent frosted cards, specular glass highlights, and Light Frosted / Dark Smoked Glass themes.
- **Complete Family Cashflow Suite**:
  - **Overview Dashboard**: Multi-account switcher, interactive area spending chart (`Week | Month | Year | All`), Cash Flow summary, Family Budget ring, and Pinned Family Notes.
  - **Transactions Ledger**: Curved Royal-Blue Glass header, floating date headers, search, family member filter, and per-entry cashflow notes.
  - **Category Summary & Analytics**: Interactive Donut Ring chart, Income vs. Expenses Comparison spline chart, and per-member family activity.
  - **Budgets & Family Notes Hub**: Circular budget progress ring, per-category progress bars with editable caps, shared Family Cashflow Notes board with **1-tap Convert to Expense**, and Categories manager.
  - **Quick-Add `+` Glass FAB**: Native `<dialog>` modal with Smart Natural-Language Note Parsing (works offline & upgrades with Gemini 2.5 Flash).
- **Foldable & Surface Duo Ready**: Standard CSS Viewport Segments (`horizontal-viewport-segments: 2`, `vertical-viewport-segments: 2`), hinge-aware split grid, container queries, and a live Device Posture preview bar (`Phone | Z Fold | Surface Duo | Desktop`).
- **Supabase Backend**: Full schema (`supabase/schema.sql`) with Row Level Security (RLS), balance sync triggers, Realtime channels, and sample seed data (`supabase/seed.sql`).
- **Native iOS (Xcode) & Android (Android Studio)**: Pre-generated Capacitor projects under `android/` and `ios/`.

## Quick Start
```bash
npm install
npm run dev          # Local web preview
npm run build        # Production web bundle -> dist/
npm run cap:sync     # Build + sync web assets into android/ and ios/
npm run cap:android  # Open in Android Studio
npm run cap:ios      # Open in Xcode (macOS)
```

## Documentation
- [Product Requirements Document (PRD)](./docs/PRD.md)
- [User Flows, Foldable Architecture & Supabase ERD](./docs/USER_FLOWS.md)
- [Liquid Glass Design System & Foldable Spec](./docs/DESIGN_SYSTEM.md)
- [Google AI Studio, Supabase & Native IDE Guide](./docs/GOOGLE_AI_STUDIO_GUIDE.md)
