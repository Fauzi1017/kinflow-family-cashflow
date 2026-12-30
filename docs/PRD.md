# KinFlow — Family Cashflow & Notes App
## Product Requirements Document (PRD)

**Version:** 1.0  
**Date:** December 29, 2026  
**Target Platforms:** Web (PWA), Native iOS (Xcode / Capacitor), Native Android (Android Studio / Capacitor), Foldable & Dual-Screen Devices (Samsung Galaxy Z Fold, Pixel Fold, Microsoft Surface Duo), Google AI Studio compatible  
**Backend:** Supabase (PostgreSQL, Auth, Realtime, Row Level Security)  
**Visual Style:** Liquid Glass / Frosted Glassmorphism ("Glasses Style") with Signature Royal Blue (`#2563EB`) Hero Accent  

---

## 1. Product Vision & Problem Statement

Families routinely manage shared household expenses, monthly bills, groceries, kids' needs, and financial reminders across fragmented chats, spreadsheets, and single-user finance apps. Most personal finance apps lack:
1. **Shared multi-member visibility** (who spent what, on which family account, and why).
2. **Contextual cashflow notes** (shared reminders, upcoming bill notes, grocery budgets, and receipts linked to cashflow).
3. **Adaptive large-screen & foldable ergonomics** (wasted or stretched layouts on Galaxy Z Fold and Surface Duo).

**KinFlow** solves this by uniting a clean, glanceable **Family Cashflow Tracker** with **Shared Financial Notes**, real-time **Supabase cloud synchronization**, a luminous **Frosted Glass UI**, and **hinge-aware responsive layouts** across phones, foldables, dual-screen devices, and desktop.

---

## 2. Target Personas

| Persona | Role | Primary Goals | Key Workflows |
| :--- | :--- | :--- | :--- |
| **Household Admin (Dad / Mom)** | `admin` / `parent` | Track total family balance, monthly cashflow health, credit card spend, and category budgets. | Dashboard check-in, budget monitoring, comparison analytics, Supabase/household setup. |
| **Partner / Co-Manager** | `parent` | Log daily family expenses quickly with context notes; check remaining grocery & home budgets. | Quick `+` transaction entry, checking/pinning Family Notes, filtering transactions by date. |
| **Teen / Family Member** | `member` / `kid` | Log personal allowance spending or add wish-list/school expense notes for parents. | Fast expense logging under `Kids` / `Sport`, viewing personal allowance notes. |

---

## 3. Core Feature Requirements

### P0 — Core Launch Features (Implemented in v1.0)
1. **Multi-Account Dashboard (Home / Wallet View)**
   - Account switcher (`Family Main`, `Joint Savings`, `Credit Card`, `Cash Wallet`) + quick search.
   - **Royal-Blue Frosted Glass Hero Card** with signature side ticket-notches: current account balance, monthly net delta (`+$2,775`), and secondary account strip (`Credit Card`).
   - **Interactive Spending Area Chart** with date-range stepping (`< Feb 01 - 28 >`), interactive data point callout, and `Week | Month | Year | All` segmented control.
   - **Cash Flow Summary Card**: total monthly Income, Expenses, and Net Total.
   - **Budgets Preview & Pinned Family Notes Strip** for instant household awareness.
2. **Transactions Ledger & Daily Cashflow Log**
   - Grouped by date with signature floating Date Header Card (`05 Tuesday February` + daily net cashflow).
   - Color-coded category icon badges, timestamps, family member avatar/tag, attached cashflow note preview, and tap-to-inspect/edit/delete.
   - Filter by search query, family member, account, or type (All / Income / Expense).
3. **Category Summary & Breakdown**
   - Interactive Donut/Ring chart with centered total amount and category legend.
   - Ranked category summary cards showing transaction count and total spend per category.
4. **Comparison & Analytics**
   - **Income vs. Expenses Comparison Chart** (multi-month smooth dual-spline line chart with interactive month callout).
   - **Pie Chart Categories** with instant `Income` / `Expenses` switcher.
   - **Family Member Spend Breakdown** showing each household member's contribution.
5. **Family Budgets**
   - Overall **Budgets Summary Card** with circular progress ring (`65%`, `$1,430 from $2,000`, `$670 Remaining`).
   - Per-category budget progress bars (`Shopping`, `Food & Drink`, `Trips`, `Health & Beauty`, `Sport`, `Kids`, etc.) with inline limit editing and over-budget warning indicators.
6. **Family Cashflow Notes (Shared Memos & Bill Reminders)**
   - Dedicated shared note board categorized by `Bill`, `Grocery`, `Reminder`, `Goal`, and `General`.
   - Support pinning, due dates, estimated amounts, completion checkboxes, and **1-tap "Convert Note to Transaction"**.
7. **Quick Add Modal (`+` Center Glass FAB)**
   - Native `<dialog>` modal supporting **Expense**, **Income**, and **Family Note**.
   - **Smart Natural-Language Quick Parse** (e.g., `"Mom spent 85 on Food & Drink for Sunday family lunch"`): works offline via deterministic parser and upgrades with **Gemini API (`gemini-2.5-flash`)** when configured.
8. **Categories Manager**
   - Segmented `Expenses` / `Income` view with customizable vivid category tiles (`Home`, `Food & Drink`, `Shopping`, `Trips`, `Transport`, `Health & Beauty`, `Sport`, `Kids`, plus custom user categories).
9. **Supabase Cloud Sync & Offline Resilience**
   - Full PostgreSQL schema with Row Level Security (RLS), balance triggers, and Realtime WebSocket subscriptions.
   - In-app **Supabase Connection Settings** (URL + Anon Key) + `.env` support, with automatic local persistence fallback when offline or in Demo Mode.

### P1 — Post-Launch Enhancements
- Receipt photo OCR upload to Supabase Storage + Gemini Vision extraction.
- Recurring bill auto-posting via Supabase Edge Functions (`pg_cron`).
- Push notifications for budget threshold alerts (`>= 80%`) via Capacitor Push Notifications.
- Multi-currency exchange rate auto-conversion for family trips.

---

## 4. Device & Form-Factor Matrix (Foldable & Dual-Screen Spec)

| Form Factor / Posture | Viewport / CSS Detection | Layout Behavior |
| :--- | :--- | :--- |
| **Compact Phone / Fold Cover Screen** | `< 600px` single segment | Single-pane vertical stack; floating frosted glass bottom dock with center `+` FAB; `44px` minimum touch targets; safe-area insets respected. |
| **Galaxy Z Fold / Pixel Fold (Unfolded)** | `600px–1024px` or `(horizontal-viewport-segments: 2)` | Adaptive **Dual-Pane Companion Layout**: Left pane displays Hero Balance / List / Navigation; Right pane displays live Charts, Category Summary, Budgets, or Family Notes simultaneously. |
| **Microsoft Surface Duo (Dual-Screen)** | `(horizontal-viewport-segments: 2)` with physical hinge | **Hinge-Aware Split Grid** using `env(viewport-segment-width 0 0)` and `env(viewport-segment-left 1 0)`. Zero cards, charts, or dialogs cross the center hinge seam! |
| **Tabletop / Flex Mode (Half-Folded)** | `(vertical-viewport-segments: 2)` | Top screen displays non-interactive visualizations (Balance Card, Area/Donut/Comparison Charts); Bottom screen hosts scrollable Transaction Lists, Note Input, and Navigation controls. |
| **Desktop / Tablet Landscape** | `> 1024px` | 3-zone Liquid Glass Workspace: Left Glass Navigation Rail, Center Primary Canvas, Right Live Family Notes & Quick Activity Sidebar. |

---

## 5. Visual Design Direction ("Glasses Style")

- **Aesthetic**: Airy **Liquid / Frosted Glassmorphism** faithfully anchored to the reference palette:
  - **Primary Royal Blue**: `#2563EB` → `#1D4ED8` luminous gradient.
  - **Category Spectrum**: Emerald (`#10B981`), Coral Red (`#EF4444`), Cobalt (`#2563EB`), Violet (`#8B5CF6`), Amber (`#F59E0B`), Forest (`#22C55E`), Sky (`#38BDF8`), Charcoal (`#1E293B`).
  - **Light Frosted Glass (Default)**: Ambient pastel sky-cobalt mesh canvas with translucent frosted cards (`rgba(255,255,255,0.68)`, `backdrop-filter: blur(22px) saturate(180%)`), specular `1px` top/left rim highlights (`rgba(255,255,255,0.82)`), and soft diffused shadows.
  - **Dark Smoked Glass (Toggleable)**: Deep midnight navy ambient canvas with smoked translucent glass panels (`rgba(15,23,42,0.62)`) and subtle ice-blue specular borders.
- **Accessibility**: Minimum `4.5:1` text contrast over frosted surfaces, `prefers-reduced-transparency` opaque fallback, `prefers-reduced-motion` support, semantic `<dialog>` modals, and WCAG `44x44px` coarse-pointer targets.

---

## 6. Technical Architecture

- **Frontend Framework**: React 19 + TypeScript + Vite 6 + Vanilla CSS Custom Properties & Container Queries.
- **Native Mobile Bridge**: **Capacitor 6** (`@capacitor/android` for Android Studio, `@capacitor/ios` for Xcode) with Haptics, Status Bar, Keyboard, Preferences, and Edge-to-Edge Safe Areas.
- **Database & Realtime**: **Supabase** (`@supabase/supabase-js`) with PostgreSQL RLS and Realtime channels.
- **AI Enhancement (Google AI Studio Ready)**: `@google/genai` integration for natural-language cashflow note parsing and monthly family financial summaries.

---

## 7. Success Metrics (KPIs)

- **Time-to-Log**: `< 5 seconds` to record a family expense or cashflow note.
- **Fold Transition Continuity**: `0` lost form state or clipped elements during fold/unfold/rotation events.
- **Cross-Device Sync Latency**: `< 1 second` real-time propagation across family members' devices via Supabase Realtime.
- **Lighthouse / Core Web Vitals**: Performance `>= 90`, Accessibility `>= 95`, CLS `< 0.05`.
