# KinFlow — User Flows, System Architecture & Database ERD

This document maps out every critical user journey, foldable/dual-screen layout state machine, Supabase realtime sync flow, and database schema relationship.

---

## 1. End-to-End Application Navigation & User Flow

```mermaid
flowchart TD
    A["App Launch (Web / iOS / Android)"] --> B{"Supabase Connected?"}
    B -- "Yes (Live Cloud)" --> C["Load Household & Realtime Subscriptions"]
    B -- "No (Instant Demo / Offline)" --> D["Load Local Family Demo Workspace"]
    C --> E["Home / Overview Dashboard"]
    D --> E

    E --> F["Account Switcher Modal"]
    E --> G["View Transactions Screen"]
    E --> H["Category Summary (Donut)"]
    E --> I["Analytics & Comparison Charts"]
    E --> J["Budgets, Notes & Family Hub"]
    E --> K["Center + Glass FAB (Add Modal)"]

    K --> K1["Log Expense"]
    K --> K2["Log Income"]
    K --> K3["Create Family Note"]
    K --> K4["AI Quick-Parse Natural Language"]
    K4 --> K1
    K4 --> K2

    J --> J1["Budgets Progress & Limits"]
    J --> J2["Family Cashflow Notes Board"]
    J --> J3["Categories (Expenses / Income)"]
    J --> J4["Family Members & Supabase Config"]
    J2 -- "1-Tap Convert to Expense" --> K1
```

---

## 2. Quick-Add Transaction & AI Cashflow Note Flow

```mermaid
sequenceDiagram
    actor Member as Family Member (Mom / Dad)
    participant UI as KinFlow Glass UI
    participant AI as Smart Parser / Gemini API
    participant Store as Local State + Offline Queue
    participant SB as Supabase PostgreSQL & Realtime
    actor Partner as Other Family Devices

    Member->>UI: Tap center "+" Glass FAB
    UI-->>Member: Open native <dialog> modal
    opt Natural Language Note Input
        Member->>UI: Type "Bought groceries at Ranch Market $84.50"
        UI->>AI: Parse text (Gemini 2.5 Flash or local rules)
        AI-->>UI: { type: "expense", amount: 84.50, category: "Food & Drink", note: "Ranch Market groceries" }
    end
    Member->>UI: Confirm Member, Account, Category & Save
    UI->>Store: Optimistic UI update + Haptic feedback
    Store->>SB: INSERT into transactions (trigger updates account balance)
    SB-->>Partner: Realtime broadcast (postgres_changes)
    Partner-->>Partner: Live dashboard balance, chart & budget bar update
```

---

## 3. Foldable & Dual-Screen Posture Adaptation Flow (Galaxy Z Fold & Surface Duo)

```mermaid
flowchart LR
    D["Device Viewport & Window Segments"] --> P1{"horizontal-viewport-segments: 2?"}
    P1 -- "Yes (Surface Duo / Fold Dual)" --> L1["Hinge-Aware Dual-Pane Grid\nLeft Pane: env(viewport-segment-width 0 0)\nHinge Gap: Auto-cleared\nRight Pane: env(viewport-segment-width 1 0)"]
    P1 -- "No" --> P2{"vertical-viewport-segments: 2?"}
    P2 -- "Yes (Tabletop / Flex Mode)" --> L2["Top Pane: Balance Card & Interactive Charts\nBottom Pane: Controls, Transactions & Notes"]
    P2 -- "No" --> P3{"Viewport Width"}
    P3 -- "< 600px (Phone / Fold Cover)" --> L3["Compact Mobile Layout\nSingle Column + Floating Bottom Glass Dock"]
    P3 -- "600px - 1024px (Fold Unfolded / Tablet)" --> L4["Master-Detail 2-Column Glass Split\nLeft: Nav + Overview/List\nRight: Live Context Panel"]
    P3 -- "> 1024px (Desktop)" --> L5["3-Zone Liquid Glass Workspace\nLeft Rail + Main Canvas + Right Family Notes"]
```

---

## 4. Supabase Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    HOUSEHOLDS ||--o{ HOUSEHOLD_MEMBERS : has
    HOUSEHOLDS ||--o{ ACCOUNTS : owns
    HOUSEHOLDS ||--o{ CATEGORIES : defines
    HOUSEHOLDS ||--o{ TRANSACTIONS : records
    HOUSEHOLDS ||--o{ BUDGETS : sets
    HOUSEHOLDS ||--o{ FAMILY_NOTES : shares

    ACCOUNTS ||--o{ TRANSACTIONS : affects
    CATEGORIES ||--o{ TRANSACTIONS : classifies
    CATEGORIES ||--o{ BUDGETS : budgeted_by
    HOUSEHOLD_MEMBERS ||--o{ TRANSACTIONS : logged_by
    HOUSEHOLD_MEMBERS ||--o{ FAMILY_NOTES : authored_by

    HOUSEHOLDS {
        uuid id PK
        text name
        text currency
        text invite_code
        timestamptz created_at
    }
    HOUSEHOLD_MEMBERS {
        uuid id PK
        uuid household_id FK
        uuid user_id
        text display_name
        text role
        text avatar_emoji
        text avatar_color
        numeric monthly_allowance
    }
    ACCOUNTS {
        uuid id PK
        uuid household_id FK
        text name
        text account_type
        numeric balance
        boolean is_primary
        text accent_color
    }
    CATEGORIES {
        uuid id PK
        uuid household_id FK
        text name
        text type
        text icon
        text color
        int sort_order
    }
    TRANSACTIONS {
        uuid id PK
        uuid household_id FK
        uuid account_id FK
        uuid category_id FK
        uuid member_id FK
        text type
        numeric amount
        text title
        text note
        timestamptz occurred_at
        boolean is_recurring
    }
    BUDGETS {
        uuid id PK
        uuid household_id FK
        uuid category_id FK
        text month_key
        numeric limit_amount
        int alert_threshold_pct
    }
    FAMILY_NOTES {
        uuid id PK
        uuid household_id FK
        uuid author_member_id FK
        text title
        text body
        text note_type
        numeric linked_amount
        date due_date
        boolean is_pinned
        boolean is_completed
    }
```

---

## 5. Native Mobile Build Flow (Xcode & Android Studio)

```mermaid
flowchart LR
    SRC["React + Vite + TS Source\n(src/)"] --> BUILD["npm run build\n-> dist/"]
    BUILD --> SYNC["npx cap sync"]
    SYNC --> AND["android/\nOpen in Android Studio\nRun on Pixel / Galaxy Z Fold / Duo"]
    SYNC --> IOS["ios/App/App.xcodeproj\nOpen in Xcode (macOS)\nRun on iPhone / iPad Simulator & Device"]
    BUILD --> WEB["Web Preview / PWA / Google AI Studio"]
```
