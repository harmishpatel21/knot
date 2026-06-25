# Project Spec: Knot — Time-Boxed Shared Rooms for Couples & Friends

> Working name — referred to as **Knot** throughout (as in "a little knot of time you share with someone").

---

## 1. Product Concept

**One-line pitch:** A shared space for two people or a small group that exists for a chosen amount of time — chat, shared notes, daily tasks with a shared score, and disappearing photos — themed however they want.

**Why this is interesting:**
- Most chat/task apps are *permanent and generic*. This one is *temporary and personal*. The countdown is a feature — it creates urgency and intentionality.
- Themes make each room feel like *a thing the couple/group made together*, not a generic SaaS tool.
- The "score" mechanic on shared tasks turns chores/habits into a light cooperative game.

**Primary use cases:**
1. A couple creates a permanent or long-lived room as their shared home base (chat + shared lists + tasks).
2. A couple or friend group creates a short-lived room for a specific goal ("30-Day Gym Challenge", "Trip to Goa planning", "No-sugar August").
3. A group of friends creates an ephemeral room for an event that auto-archives after.

**Explicitly out of scope for v1:**
- Video/voice calls
- Public discovery / non-invite room joining
- Payments / billing logic (data model is designed to support it later)
- AI-based task recommendations (activity is logged for later; no recommendation engine in v1)
- Screenshot prevention (unreliable cross-platform; don't promise it in copy)

---

## 2. Core Features (v1)

### 2.1 Rooms
- Create a room: name, theme, lifespan (`1_day`, `1_week`, `1_month`, `1_year`, `permanent`, `custom`), optional member limit.
- `expires_at` is calculated from `created_at` + lifespan (null for permanent).
- Invite via shareable link/code — invitee sees a room preview before installing the app.
- Room states: `active` → `expiring_soon` (last 24h) → `expired` (read-only) → `deleted` (hard delete after user confirms).
- Owner can: extend lifespan, change theme, remove members, manually archive early.
- **Default**: any member can invite others (owner can restrict this in room settings).

### 2.2 Chat
- Real-time text chat per room.
- Soft-delete messages (user can delete their own; `deleted_at` is set, content is blanked).
- Nice-to-have but not v1 blockers: typing indicators, read receipts, emoji reactions.

### 2.3 Notes
- Freeform text notes and checklist notes (grocery list, packing list, etc.) within a room.
- Checklist items are checkable but not scored — distinct from Tasks.
- Comment thread per note.

### 2.4 Tasks & Scoring
- Task fields: title, assignee (self / another member / "anyone"), due date/time, recurrence (`none`, `daily`, `weekly`).
- Starter task library suggested at room creation (gym 1hr, walk 30min, cook, clean, laundry, read 20 pages, meditate). Selectable as quick-add.
- `task_instances` table: one row per occurrence, even for recurring tasks.
- Scoring (v1): +1 point per completed task instance. Streak bonus: +1 point per day after a 7-day streak (configurable via `SCORING_CONFIG` in Edge Function). Formula lives in one place — easy to change.
- "Nudge" action on a task → push notification to the assignee. Rate limit: **max 1 nudge per task instance per 4 hours** (enforced server-side in Edge Function, not just UI).
- Daily roll-up written to `room_scores` by scheduled job (not live-queried from raw tasks).
- Task history view: calendar and list per member and per room.

### 2.5 Photo Sharing
- **View-once**: file is deleted from storage server-side immediately after the first verified "viewed" event. Client cannot self-report; deletion is triggered by an authenticated Edge Function.
- **Keep**: stored normally, purged when the room itself is purged.

### 2.6 Themes
- Theme controls: color palette, icon/emoji set, decorative illustration assets.
- v1 themes: `default`, `galaxy`, `botanical`, `retro_arcade`.
- **No licensed IP** (no Marvel, Disney, etc.) — original or license-free art only.
- Implemented as a swappable JSON token set (see §4.4). Adding a theme = inserting a DB row + adding static assets. No component code changes.

---

## 3. Architecture

### 3.1 Stack Decision: Supabase + React SPA

**Backend:** Supabase (Postgres + Auth + Realtime + Storage + Edge Functions)
**Frontend:** React 18 + TypeScript + Vite + Tailwind CSS
**PWA:** `vite-plugin-pwa` from day one
**State:** TanStack Query v5 (server state) + Supabase Realtime subscriptions + Zustand (local UI state)
**Router:** React Router v6
**Mobile (later):** Capacitor wrap of the same codebase — no React Native rewrite

Rationale: Supabase removes the need to build WebSocket plumbing, auth, file storage, and row-level security from scratch. The Postgres schema is fully portable if we outgrow Supabase and migrate to a self-hosted Go backend later.

### 3.2 Key Packages

```
@supabase/supabase-js     – DB, Auth, Realtime, Storage client
@tanstack/react-query     – server state, caching, background refetch
zustand                   – local UI state (modals, theme overrides, etc.)
react-router-dom          – client-side routing
tailwindcss               – utility-first styling
vite-plugin-pwa           – service worker + manifest
date-fns                  – date math (room countdowns, due dates)
react-hook-form + zod     – forms + validation
lucide-react              – icon set (MIT)
```

### 3.3 Supabase Project Structure

- **Auth**: email/password + Google OAuth. Email confirmation required.
- **Storage buckets**:
  - `room-media` — "keep" photos, scoped per room. Public read requires room membership (via signed URLs, not public bucket).
  - `view-once` — ephemeral photos; Edge Function deletes the storage object after first verified view.
- **Realtime**: Postgres Changes (new messages, task updates) + Broadcast (typing indicators, presence).
- **Edge Functions**:
  - `room-expiry` — hourly cron: transitions room statuses, sends expiring_soon notifications.
  - `daily-rollup` — runs at midnight UTC: generates `task_instances` for tomorrow's recurring tasks, computes `room_scores` for yesterday, fires streak notifications.
  - `view-once-viewed` — authenticated endpoint: marks media viewed, deletes storage object, returns 200 (client shows image only after 200).
  - `nudge` — authenticated endpoint: rate-check + insert nudge row + send push notification.

### 3.4 Deployment

- **Frontend**: Vercel (free tier sufficient for v1). Connect GitHub repo, auto-deploy on push to `main`.
- **Supabase**: Supabase cloud (free tier sufficient for v1 — upgrade when >500MB DB or >2GB storage).
- **Environment variables** (see §9 for full list).

---

## 4. Data Model (Postgres)

```sql
-- Core identity
users
  id              uuid PK (managed by Supabase Auth)
  display_name    text NOT NULL
  avatar_url      text
  email           text NOT NULL UNIQUE
  created_at      timestamptz DEFAULT now()
  deleted_at      timestamptz  -- soft delete for GDPR; hard purge after 30 days

themes
  id              uuid PK
  key             text UNIQUE NOT NULL   -- 'default','galaxy','botanical','retro_arcade'
  display_name    text NOT NULL
  token_set       jsonb NOT NULL         -- see §4.4

rooms
  id              uuid PK
  name            text NOT NULL
  theme_id        uuid FK → themes.id
  owner_id        uuid FK → users.id
  lifespan_type   text NOT NULL   -- '1_day'|'1_week'|'1_month'|'1_year'|'permanent'|'custom'
  expires_at      timestamptz             -- null = permanent
  status          text DEFAULT 'active'  -- 'active'|'expiring_soon'|'expired'|'deleted'
  member_limit    int
  anyone_can_invite bool DEFAULT true
  created_at      timestamptz DEFAULT now()

room_members
  id              uuid PK
  room_id         uuid FK → rooms.id
  user_id         uuid FK → users.id
  role            text DEFAULT 'member'  -- 'owner'|'member'
  joined_at       timestamptz DEFAULT now()
  invited_by      uuid FK → users.id
  UNIQUE(room_id, user_id)

invites
  id              uuid PK
  room_id         uuid FK → rooms.id
  code            text UNIQUE NOT NULL   -- cryptographically random, not sequential
  created_by      uuid FK → users.id
  expires_at      timestamptz NOT NULL
  max_uses        int                    -- null = unlimited
  uses_count      int DEFAULT 0
  created_at      timestamptz DEFAULT now()

messages
  id              uuid PK
  room_id         uuid FK → rooms.id
  sender_id       uuid FK → users.id
  content         text                   -- null if media-only
  media_id        uuid FK → media.id
  created_at      timestamptz DEFAULT now()
  edited_at       timestamptz
  deleted_at      timestamptz            -- soft delete; content blanked on deletion

notes
  id              uuid PK
  room_id         uuid FK → rooms.id
  created_by      uuid FK → users.id
  title           text NOT NULL
  body            text                   -- for freeform notes
  type            text NOT NULL          -- 'freeform'|'checklist'
  created_at      timestamptz DEFAULT now()
  updated_at      timestamptz DEFAULT now()

note_items
  id              uuid PK
  note_id         uuid FK → notes.id
  content         text NOT NULL
  is_checked      bool DEFAULT false
  checked_by      uuid FK → users.id
  position        int NOT NULL
  created_at      timestamptz DEFAULT now()

note_comments
  id              uuid PK
  note_id         uuid FK → notes.id
  user_id         uuid FK → users.id
  content         text NOT NULL
  created_at      timestamptz DEFAULT now()

tasks
  id              uuid PK
  room_id         uuid FK → rooms.id
  title           text NOT NULL
  description     text
  assignee_id     uuid FK → users.id     -- null = "anyone"
  created_by      uuid FK → users.id
  due_at          timestamptz
  recurrence      text DEFAULT 'none'    -- 'none'|'daily'|'weekly'
  source          text DEFAULT 'custom'  -- 'suggested'|'custom'
  is_active       bool DEFAULT true      -- soft delete
  created_at      timestamptz DEFAULT now()

task_instances
  id              uuid PK
  task_id         uuid FK → tasks.id
  room_id         uuid FK → rooms.id     -- denormalized for faster queries
  scheduled_for   date NOT NULL
  completed_at    timestamptz
  completed_by    uuid FK → users.id
  status          text DEFAULT 'pending' -- 'pending'|'completed'|'missed'

task_comments
  id              uuid PK
  task_instance_id uuid FK → task_instances.id
  user_id         uuid FK → users.id
  content         text NOT NULL
  created_at      timestamptz DEFAULT now()

nudges
  id              uuid PK
  task_instance_id uuid FK → task_instances.id
  sent_by         uuid FK → users.id
  sent_to         uuid FK → users.id
  sent_at         timestamptz DEFAULT now()

room_scores
  id              uuid PK
  room_id         uuid FK → rooms.id
  user_id         uuid FK → users.id
  date            date NOT NULL
  tasks_assigned  int DEFAULT 0
  tasks_completed int DEFAULT 0
  points          int DEFAULT 0
  UNIQUE(room_id, user_id, date)

media
  id              uuid PK
  room_id         uuid FK → rooms.id
  uploaded_by     uuid FK → users.id
  storage_path    text NOT NULL
  view_mode       text NOT NULL          -- 'keep'|'view_once'
  viewed_at       timestamptz            -- first (and only) view timestamp for view_once
  is_deleted      bool DEFAULT false
  created_at      timestamptz DEFAULT now()

push_subscriptions
  id              uuid PK
  user_id         uuid FK → users.id
  endpoint        text NOT NULL
  keys            jsonb NOT NULL         -- {p256dh, auth}
  created_at      timestamptz DEFAULT now()

notification_preferences
  id              uuid PK
  user_id         uuid FK → users.id
  room_id         uuid FK → rooms.id    -- null = global default
  chat_notifications text DEFAULT 'smart' -- 'all'|'smart'|'none'
  task_nudges     bool DEFAULT true
  room_expiry     bool DEFAULT true
  UNIQUE(user_id, room_id)
```

**Required indexes:**
```sql
CREATE INDEX ON rooms (expires_at, status);          -- expiry sweep job
CREATE INDEX ON room_members (user_id);               -- "my rooms" query
CREATE INDEX ON task_instances (room_id, scheduled_for, status);  -- daily roll-up
CREATE INDEX ON messages (room_id, created_at);       -- chat pagination
CREATE INDEX ON nudges (task_instance_id, sent_at);   -- rate limit check
```

### 4.4 Theme Token Schema

```json
{
  "colors": {
    "primary": "#6C4AB6",
    "primaryFg": "#FFFFFF",
    "background": "#0E0A1F",
    "surface": "#1A1430",
    "surfaceAlt": "#241D3F",
    "accent": "#FFD166",
    "text": "#F0EBF8",
    "textMuted": "#9985BC",
    "border": "#2E2550"
  },
  "font": {
    "heading": "Space Grotesk",
    "body": "Inter"
  },
  "icons": {
    "taskComplete": "✨",
    "chatSend": "🚀",
    "nudge": "👀",
    "roomExpiring": "⏳"
  },
  "illustrations": {
    "emptyChat": "/themes/galaxy/empty-chat.svg",
    "emptyTasks": "/themes/galaxy/empty-tasks.svg",
    "roomHeader": "/themes/galaxy/header-bg.svg"
  }
}
```

Frontend applies these as CSS custom properties at the `.room-theme` root. Adding a theme = insert a row + add SVG assets. No component changes.

---

## 5. Row Level Security (RLS) Policies

These must exist before any frontend feature is built. Every table must be covered.

```
users: users can read any user row (for display names in rooms they share), update only their own row.
rooms: SELECT — only if user is in room_members for that room_id. INSERT — any authenticated user. UPDATE/DELETE — only owner.
room_members: SELECT — only members of the same room. INSERT — authenticated user (join via invite). DELETE — owner can remove anyone; member can remove themselves.
invites: SELECT — any authenticated user (to validate a code). INSERT — room members (if anyone_can_invite) or owner only. DELETE — room owner or invite creator.
messages: SELECT/INSERT/UPDATE/DELETE — room members only.
notes, note_items, note_comments: room members only.
tasks, task_instances, task_comments, nudges: room members only.
room_scores: room members only (SELECT); no direct INSERT/UPDATE from client — written only by Edge Functions.
media: room members only for SELECT; uploader for DELETE.
push_subscriptions: user can only read/write their own rows.
notification_preferences: user can only read/write their own rows.
```

---

## 6. Milestone Build Order

Each milestone is independently demoable and deployable.

| Version | Milestone | Key Deliverables |
|---------|-----------|-----------------|
| v0.1 | Foundation | Vite + React + TS + Tailwind scaffold, Supabase project, Auth (sign up / log in / log out), protected routes, empty dashboard |
| v0.2 | Rooms Core | Create room, invite flow (generate code/link, join via code), room list/dashboard, expiry countdown UI, `room-expiry` Edge Function |
| v0.3 | Chat | Real-time text messaging, chat history with pagination, soft-delete messages |
| v0.4 | Notes | Freeform + checklist notes, note comments |
| v0.5 | Tasks & Scoring | Task CRUD, starter task library, recurring task instance generation, `daily-rollup` Edge Function, score display, nudge with rate limiting |
| v0.6 | Media | Photo upload (keep + view-once), `view-once-viewed` Edge Function, media gallery in room |
| v0.7 | Themes | Theme token system, 4 launch themes, theme switcher |
| v0.8 | Notifications & Polish | Web push (PWA), empty states, copy pass (warm tone), accessibility pass |
| v0.9 | Mobile Wrap | Capacitor build for App Store / Play Store |

---

## 7. Default Decisions (Open Questions Resolved)

These were open questions in the original spec. Defaults can be overridden later.

| Question | Default Decision |
|----------|-----------------|
| Who can invite new members? | Any member (owner can toggle to owner-only in room settings) |
| Chat searchable before expiry? | No search in v1 — too much complexity for too little v1 value |
| Chat exportable? | Not in v1; plan export as a v0.8 or post-v1 feature |
| Monetization model | Free: up to 3 rooms, 1 theme. Paid: unlimited rooms, all themes, unlimited media. Design is billing-ready but billing is not built. |
| Nudge rate limit | 1 nudge per task instance per 4 hours, enforced server-side |
| Expiring soon window | 24 hours before expiry |
| Data retention grace period | 30 days after `expired`, then hard purge. Communicated clearly in UI. |
| Streak bonus threshold | 7-day streak → +1 bonus point per day onwards. Config lives in `SCORING_CONFIG` env var in Edge Functions. |
| Starter task library | Gym 1hr, Walk 30min, Cook a meal, Clean/tidy, Do laundry, Read 20 pages, Meditate 10min, Drink 8 glasses of water |
| GDPR / account deletion | Soft-delete user row (`deleted_at` set), anonymize PII, hard purge after 30 days |

---

## 8. Development Environment Setup

### Prerequisites
- Node.js 20+
- npm 10+
- Supabase CLI (`npm install -g supabase`)
- A Supabase project (cloud or local via `supabase start`)

### Local development
```bash
# Clone repo, install deps
npm install

# Copy env template
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from your Supabase project dashboard

# Run dev server
npm run dev

# Run Supabase Edge Functions locally
supabase functions serve

# Apply migrations to local Supabase
supabase db reset   # re-applies all migrations
```

### Project structure
```
knot/
├── src/
│   ├── components/
│   │   ├── ui/          # reusable UI primitives (Button, Input, Modal, etc.)
│   │   └── layout/      # shell, nav, room layout wrappers
│   ├── features/        # one folder per domain (auth, rooms, chat, tasks, notes, media)
│   │   └── rooms/
│   │       ├── components/
│   │       ├── hooks/
│   │       └── types.ts
│   ├── hooks/           # shared hooks
│   ├── lib/
│   │   ├── supabase.ts  # typed Supabase client
│   │   └── theme.ts     # token → CSS variable mapper
│   ├── pages/           # route-level components
│   ├── types/           # shared TypeScript types and DB types
│   └── styles/
│       └── index.css
├── supabase/
│   ├── migrations/      # SQL migration files (numbered)
│   └── functions/       # Edge Functions (Deno)
├── public/
│   └── themes/          # static SVG illustration assets per theme
├── .env.example
├── vite.config.ts
└── tailwind.config.ts
```

---

## 9. Environment Variables

```
# Frontend (prefix VITE_ to expose to browser)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# Edge Functions (set in Supabase dashboard → Edge Functions → Secrets)
SUPABASE_SERVICE_ROLE_KEY=   # for admin operations in Edge Functions
SUPABASE_URL=
VAPID_PUBLIC_KEY=             # Web Push
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:...
SCORING_CONFIG={"streakThreshold":7,"streakBonus":1}
NUDGE_RATE_LIMIT_HOURS=4
EXPIRING_SOON_HOURS=24
DATA_RETENTION_GRACE_DAYS=30
```

---

## 10. Testing Strategy

- **Unit tests**: Vitest + React Testing Library for components and hooks. Run with `npm test`.
- **What to test in v1**: auth flow, scoring logic (Edge Function logic extracted to pure functions), theme token mapping, invite code validation, nudge rate limit logic.
- **What NOT to test in v1**: Supabase integration (use real Supabase in dev, not mocks — mocking it has historically masked real bugs).
- **E2E**: not in v1 scope.

---

## 11. Tone & UX Writing Guide

This app handles personal/relationship content. Every user-facing string should be **warm, not clinical**.

| Instead of... | Use... |
|---------------|--------|
| "Data retained per policy" | "Your room's memories are safe for 30 more days" |
| "Error: operation failed" | "Something went wrong — try again?" |
| "Room expired" | "This room has ended — here are your memories" |
| "No messages" | "Nothing yet — say hi 👋" |
| "Task incomplete" | "Not done yet" |

Error messages should never blame the user. Empty states should invite action. Expiry notifications should feel like a gentle reminder, not a deadline.
