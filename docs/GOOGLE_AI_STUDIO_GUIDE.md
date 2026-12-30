# Using KinFlow in Google AI Studio & Native IDEs (Xcode / Android Studio)

## 1. Opening or Building KinFlow in Google AI Studio

KinFlow uses the exact stack supported by **Google AI Studio Build Mode** (React 19 + TypeScript + Vite + `@google/genai` + `@supabase/supabase-js`).

### Option A — Import Project Directly
1. Push `/home/antigravity/kinflow-family-cashflow` to a GitHub repository or zip the project files (`index.html`, `package.json`, `src/`, `supabase/`).
2. Open [Google AI Studio](https://aistudio.google.com) → **Build**.
3. Import from GitHub or upload the workspace files.
4. Add your environment variables in AI Studio Secrets / `.env.local`:
   - `VITE_SUPABASE_URL` — your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase `anon` public key
   - `VITE_GEMINI_API_KEY` — (optional) your Google AI Studio Gemini API key to activate Gemini 2.5 Flash natural-language cashflow note parsing and family spending insights.

### Option B — Copy-Paste Prompt for Google AI Studio Build
If you want to regenerate or iterate on KinFlow inside Google AI Studio from scratch, paste this exact prompt:

> Build **KinFlow**, a Family Cashflow & Notes web app using React, TypeScript, `@supabase/supabase-js`, and `@google/genai` (`gemini-2.5-flash`).
> - **Visual Design**: Luminous Frosted Glassmorphism ("Liquid Glass") with a vibrant Royal Blue (`#2563EB`) hero balance card featuring side ticket-notches, soft ambient sky-blue mesh background, Light & Dark Smoked Glass toggle, and vivid category icon tiles (Home emerald, Food & Drink coral, Shopping cobalt, Trips purple, Transport amber, Health & Beauty green, Sport cyan, Kids slate).
> - **Screens**: (1) Overview Dashboard with Account Switcher, Royal Blue Balance Card + Other Accounts, interactive Area Trend Chart (`Week | Month | Year | All`), Cash Flow summary (Income/Expenses/Total), Budgets preview, and Pinned Family Notes; (2) View Transactions grouped by floating Date Header Cards with family member tags & notes; (3) Category Summary Donut Chart with ranked breakdown; (4) Analytics Comparison Chart (Income vs Expenses dual spline + Pie Chart Categories + Member Breakdown); (5) Budgets (circular summary ring + per-category progress bars), Family Notes Board (with 1-tap convert to transaction), Categories Manager, and Supabase/Family Settings; (6) Centered `+` Glass FAB opening a native `<dialog>` Quick-Add modal with Gemini natural-language cashflow note parsing.
> - **Responsive & Foldable**: Use `@container` queries and CSS Viewport Segments (`horizontal-viewport-segments: 2`, `vertical-viewport-segments: 2`) for seamless adaptation across Phone, Samsung Galaxy Z Fold (dual-pane unfolded), Microsoft Surface Duo (hinge-aware split), and Desktop, plus an interactive Device Posture switcher for previewing.
> - **Backend**: Connect to Supabase (`households`, `household_members`, `accounts`, `categories`, `transactions`, `budgets`, `family_notes`) with Realtime sync and instant offline localStorage fallback when credentials aren't set yet.

---

## 2. Connecting Your Supabase Project (Live Auth + Per-Member Accounts)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and run `supabase/schema.sql`.
   - Creates all 7 tables with Row Level Security (`households`, `household_members`, `accounts` with `owner_member_id`, `categories`, `transactions`, `budgets`, `family_notes`), automatic balance triggers, Realtime publication, and 3 atomic RPC functions:
     - `create_family_household(...)` — creates the family household, admin member, shared `Family Main Account`, admin personal wallet, and default categories.
     - `join_family_household(...)` — lets another family member sign up with their own email, join using the 8-character Family Invite Code, and auto-creates their personal wallet.
     - `add_family_member_with_account(...)` — lets parents add any family member (e.g. Mom, Dad, Leo, Maya) and immediately create their personal account wallet.
3. (Optional) In Supabase **Authentication → Providers → Email**, disable "Confirm email" during local testing for instant sign-up/login.
4. Copy your **Project URL** and **Anon Key** from **Project Settings → API**:
   - Either put `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`, **OR**
   - Open KinFlow → **Connect Supabase** (top bar or **Accounts → Connect Supabase DB**):
     - **Step 1 (Connect DB)**: Paste your Project URL & Anon Key and test.
     - **Step 2 (Member Auth)**: Register or Sign In with email & password.
     - **Step 3 (Family Sync)**: Click **Create New Family** (get your Family Invite Code) or **Join with Invite Code** so every family member gets their own synced account wallet!

---

## 3. Running Natively in Android Studio & Xcode

### Android Studio (Android Phones, Samsung Galaxy Z Fold, Pixel Fold, Surface Duo)
```bash
npm install
npm run build
npx cap sync android
npx cap open android
```
- Or open `/home/antigravity/kinflow-family-cashflow/android` directly in **Android Studio**.
- Test foldable postures using Android Studio's **Resizable / Foldable (7.6" Fold-in / 8" Fold-out)** AVD emulator.

### Xcode (iPhone & iPad)
```bash
npm install
npm run build
npx cap sync ios
npx cap open ios
```
- On macOS, run `cd ios/App && pod install` (or let `npx cap sync ios` run CocoaPods), then open `ios/App/App.xcworkspace` (or `App.xcodeproj`) in **Xcode**.
- Set your Apple Development Team under **Signing & Capabilities** and run on iPhone Simulator or a physical iPhone.
