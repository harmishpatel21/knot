-- ============================================================
-- Knot v0.1 — Initial Schema
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- ENUMS (stored as text with CHECK constraints for portability)
-- ============================================================

-- ============================================================
-- THEMES
-- ============================================================
CREATE TABLE themes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key           text UNIQUE NOT NULL,
  display_name  text NOT NULL,
  token_set     jsonb NOT NULL
);

-- Seed default themes
INSERT INTO themes (key, display_name, token_set) VALUES
('default', 'Default', '{
  "colors": {"primary":"#6C4AB6","primaryFg":"#FFFFFF","background":"#0E0A1F","surface":"#1A1430","surfaceAlt":"#241D3F","accent":"#FFD166","text":"#F0EBF8","textMuted":"#9985BC","border":"#2E2550"},
  "font": {"heading":"Space Grotesk","body":"Inter"},
  "icons": {"taskComplete":"✨","chatSend":"🚀","nudge":"👀","roomExpiring":"⏳"},
  "illustrations": {"emptyChat":"/themes/default/empty-chat.svg","emptyTasks":"/themes/default/empty-tasks.svg","roomHeader":"/themes/default/header-bg.svg"}
}'::jsonb),
('galaxy', 'Galaxy', '{
  "colors": {"primary":"#A855F7","primaryFg":"#FFFFFF","background":"#050412","surface":"#0D0B24","surfaceAlt":"#151038","accent":"#38BDF8","text":"#EDE9FE","textMuted":"#8B7CF8","border":"#1E1A4B"},
  "font": {"heading":"Space Grotesk","body":"Inter"},
  "icons": {"taskComplete":"🌟","chatSend":"🛸","nudge":"🔭","roomExpiring":"🌌"},
  "illustrations": {"emptyChat":"/themes/galaxy/empty-chat.svg","emptyTasks":"/themes/galaxy/empty-tasks.svg","roomHeader":"/themes/galaxy/header-bg.svg"}
}'::jsonb),
('botanical', 'Botanical', '{
  "colors": {"primary":"#16A34A","primaryFg":"#FFFFFF","background":"#0A1A0E","surface":"#112016","surfaceAlt":"#1A3020","accent":"#FDE68A","text":"#ECFDF5","textMuted":"#6EE7B7","border":"#1E4A28"},
  "font": {"heading":"Space Grotesk","body":"Inter"},
  "icons": {"taskComplete":"🌿","chatSend":"🌱","nudge":"🌸","roomExpiring":"🍃"},
  "illustrations": {"emptyChat":"/themes/botanical/empty-chat.svg","emptyTasks":"/themes/botanical/empty-tasks.svg","roomHeader":"/themes/botanical/header-bg.svg"}
}'::jsonb),
('retro_arcade', 'Retro Arcade', '{
  "colors": {"primary":"#F59E0B","primaryFg":"#000000","background":"#0A0A0A","surface":"#111111","surfaceAlt":"#1A1A1A","accent":"#10B981","text":"#FFFFFF","textMuted":"#9CA3AF","border":"#2A2A2A"},
  "font": {"heading":"Space Grotesk","body":"Inter"},
  "icons": {"taskComplete":"🎮","chatSend":"👾","nudge":"📢","roomExpiring":"⚡"},
  "illustrations": {"emptyChat":"/themes/retro_arcade/empty-chat.svg","emptyTasks":"/themes/retro_arcade/empty-tasks.svg","roomHeader":"/themes/retro_arcade/header-bg.svg"}
}'::jsonb);

-- ============================================================
-- USERS (mirrors Supabase Auth users table)
-- ============================================================
CREATE TABLE users (
  id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  text NOT NULL,
  avatar_url    text,
  email         text NOT NULL UNIQUE,
  created_at    timestamptz DEFAULT now(),
  deleted_at    timestamptz
);

-- Auto-create user row when someone signs up via Supabase Auth
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, display_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROOMS
-- ============================================================
CREATE TABLE rooms (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  theme_id          uuid NOT NULL REFERENCES themes(id),
  owner_id          uuid NOT NULL REFERENCES users(id),
  lifespan_type     text NOT NULL CHECK (lifespan_type IN ('1_day','1_week','1_month','1_year','permanent','custom')),
  expires_at        timestamptz,
  status            text NOT NULL DEFAULT 'active' CHECK (status IN ('active','expiring_soon','expired','deleted')),
  member_limit      int,
  anyone_can_invite boolean NOT NULL DEFAULT true,
  created_at        timestamptz DEFAULT now()
);

CREATE INDEX ON rooms (expires_at, status);

-- ============================================================
-- ROOM MEMBERS
-- ============================================================
CREATE TABLE room_members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        text NOT NULL DEFAULT 'member' CHECK (role IN ('owner','member')),
  joined_at   timestamptz DEFAULT now(),
  invited_by  uuid REFERENCES users(id),
  UNIQUE(room_id, user_id)
);

CREATE INDEX ON room_members (user_id);
CREATE INDEX ON room_members (room_id);

-- ============================================================
-- INVITES
-- ============================================================
CREATE TABLE invites (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  code        text UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(12), 'base64url'),
  created_by  uuid NOT NULL REFERENCES users(id),
  expires_at  timestamptz NOT NULL,
  max_uses    int,
  uses_count  int NOT NULL DEFAULT 0,
  created_at  timestamptz DEFAULT now()
);

-- ============================================================
-- MESSAGES
-- ============================================================
CREATE TABLE messages (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  sender_id   uuid NOT NULL REFERENCES users(id),
  content     text,
  media_id    uuid,  -- FK added after media table is created
  created_at  timestamptz DEFAULT now(),
  edited_at   timestamptz,
  deleted_at  timestamptz
);

CREATE INDEX ON messages (room_id, created_at);

-- ============================================================
-- NOTES
-- ============================================================
CREATE TABLE notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  created_by  uuid NOT NULL REFERENCES users(id),
  title       text NOT NULL,
  body        text,
  type        text NOT NULL DEFAULT 'freeform' CHECK (type IN ('freeform','checklist')),
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

CREATE TABLE note_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id     uuid NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  content     text NOT NULL,
  is_checked  boolean NOT NULL DEFAULT false,
  checked_by  uuid REFERENCES users(id),
  position    int NOT NULL,
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE note_comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id     uuid NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id),
  content     text NOT NULL,
  created_at  timestamptz DEFAULT now()
);

-- ============================================================
-- TASKS
-- ============================================================
CREATE TABLE tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id     uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  assignee_id uuid REFERENCES users(id),
  created_by  uuid NOT NULL REFERENCES users(id),
  due_at      timestamptz,
  recurrence  text NOT NULL DEFAULT 'none' CHECK (recurrence IN ('none','daily','weekly')),
  source      text NOT NULL DEFAULT 'custom' CHECK (source IN ('suggested','custom')),
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE task_instances (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id         uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  room_id         uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  scheduled_for   date NOT NULL,
  completed_at    timestamptz,
  completed_by    uuid REFERENCES users(id),
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','missed'))
);

CREATE INDEX ON task_instances (room_id, scheduled_for, status);

CREATE TABLE task_comments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_instance_id  uuid NOT NULL REFERENCES task_instances(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES users(id),
  content           text NOT NULL,
  created_at        timestamptz DEFAULT now()
);

CREATE TABLE nudges (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_instance_id  uuid NOT NULL REFERENCES task_instances(id) ON DELETE CASCADE,
  sent_by           uuid NOT NULL REFERENCES users(id),
  sent_to           uuid NOT NULL REFERENCES users(id),
  sent_at           timestamptz DEFAULT now()
);

CREATE INDEX ON nudges (task_instance_id, sent_at);

-- ============================================================
-- ROOM SCORES (written by Edge Functions, not clients)
-- ============================================================
CREATE TABLE room_scores (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id          uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date             date NOT NULL,
  tasks_assigned   int NOT NULL DEFAULT 0,
  tasks_completed  int NOT NULL DEFAULT 0,
  points           int NOT NULL DEFAULT 0,
  UNIQUE(room_id, user_id, date)
);

-- ============================================================
-- MEDIA
-- ============================================================
CREATE TABLE media (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id       uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  uploaded_by   uuid NOT NULL REFERENCES users(id),
  storage_path  text NOT NULL,
  view_mode     text NOT NULL CHECK (view_mode IN ('keep','view_once')),
  viewed_at     timestamptz,
  is_deleted    boolean NOT NULL DEFAULT false,
  created_at    timestamptz DEFAULT now()
);

-- Add FK from messages to media now that media table exists
ALTER TABLE messages ADD CONSTRAINT messages_media_id_fkey
  FOREIGN KEY (media_id) REFERENCES media(id) ON DELETE SET NULL;

-- ============================================================
-- PUSH & NOTIFICATION PREFERENCES
-- ============================================================
CREATE TABLE push_subscriptions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint    text NOT NULL,
  keys        jsonb NOT NULL,
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE notification_preferences (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id             uuid REFERENCES rooms(id) ON DELETE CASCADE,
  chat_notifications  text NOT NULL DEFAULT 'smart' CHECK (chat_notifications IN ('all','smart','none')),
  task_nudges         boolean NOT NULL DEFAULT true,
  room_expiry         boolean NOT NULL DEFAULT true,
  UNIQUE(user_id, room_id)
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE note_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE nudges ENABLE ROW LEVEL SECURITY;
ALTER TABLE room_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE themes ENABLE ROW LEVEL SECURITY;

-- Helper: is the current user a member of a given room?
CREATE OR REPLACE FUNCTION is_room_member(p_room_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM room_members
    WHERE room_id = p_room_id AND user_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: is the current user the owner of a given room?
CREATE OR REPLACE FUNCTION is_room_owner(p_room_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM rooms
    WHERE id = p_room_id AND owner_id = auth.uid()
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- themes: public read, no client writes
CREATE POLICY "themes_select" ON themes FOR SELECT USING (true);

-- users: any authenticated user can read (for display names within shared rooms)
CREATE POLICY "users_select" ON users FOR SELECT TO authenticated USING (true);
CREATE POLICY "users_update_own" ON users FOR UPDATE USING (id = auth.uid());

-- rooms
CREATE POLICY "rooms_select" ON rooms FOR SELECT USING (is_room_member(id));
CREATE POLICY "rooms_insert" ON rooms FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "rooms_update" ON rooms FOR UPDATE USING (is_room_owner(id));
CREATE POLICY "rooms_delete" ON rooms FOR DELETE USING (is_room_owner(id));

-- room_members
CREATE POLICY "room_members_select" ON room_members FOR SELECT USING (is_room_member(room_id));
CREATE POLICY "room_members_insert" ON room_members FOR INSERT WITH CHECK (
  -- joining yourself via invite is allowed; owner adding members is allowed via server functions
  user_id = auth.uid() OR is_room_owner(room_id)
);
CREATE POLICY "room_members_delete" ON room_members FOR DELETE USING (
  user_id = auth.uid() OR is_room_owner(room_id)
);

-- invites
CREATE POLICY "invites_select" ON invites FOR SELECT TO authenticated USING (true);
CREATE POLICY "invites_insert" ON invites FOR INSERT WITH CHECK (
  is_room_member(room_id) AND (
    is_room_owner(room_id) OR
    (SELECT anyone_can_invite FROM rooms WHERE id = room_id)
  )
);
CREATE POLICY "invites_delete" ON invites FOR DELETE USING (
  created_by = auth.uid() OR is_room_owner(room_id)
);

-- messages
CREATE POLICY "messages_select" ON messages FOR SELECT USING (is_room_member(room_id));
CREATE POLICY "messages_insert" ON messages FOR INSERT WITH CHECK (
  is_room_member(room_id) AND sender_id = auth.uid()
);
CREATE POLICY "messages_update" ON messages FOR UPDATE USING (sender_id = auth.uid());

-- notes
CREATE POLICY "notes_select" ON notes FOR SELECT USING (is_room_member(room_id));
CREATE POLICY "notes_insert" ON notes FOR INSERT WITH CHECK (is_room_member(room_id) AND created_by = auth.uid());
CREATE POLICY "notes_update" ON notes FOR UPDATE USING (is_room_member(room_id));
CREATE POLICY "notes_delete" ON notes FOR DELETE USING (created_by = auth.uid() OR is_room_owner(room_id));

-- note_items
CREATE POLICY "note_items_all" ON note_items FOR ALL USING (
  EXISTS (SELECT 1 FROM notes WHERE id = note_id AND is_room_member(room_id))
);

-- note_comments
CREATE POLICY "note_comments_select" ON note_comments FOR SELECT USING (
  EXISTS (SELECT 1 FROM notes WHERE id = note_id AND is_room_member(room_id))
);
CREATE POLICY "note_comments_insert" ON note_comments FOR INSERT WITH CHECK (
  user_id = auth.uid() AND
  EXISTS (SELECT 1 FROM notes WHERE id = note_id AND is_room_member(room_id))
);

-- tasks
CREATE POLICY "tasks_select" ON tasks FOR SELECT USING (is_room_member(room_id));
CREATE POLICY "tasks_insert" ON tasks FOR INSERT WITH CHECK (is_room_member(room_id) AND created_by = auth.uid());
CREATE POLICY "tasks_update" ON tasks FOR UPDATE USING (is_room_member(room_id));

-- task_instances
CREATE POLICY "task_instances_select" ON task_instances FOR SELECT USING (is_room_member(room_id));
CREATE POLICY "task_instances_update" ON task_instances FOR UPDATE USING (is_room_member(room_id));

-- task_comments
CREATE POLICY "task_comments_select" ON task_comments FOR SELECT USING (
  EXISTS (SELECT 1 FROM task_instances ti WHERE ti.id = task_instance_id AND is_room_member(ti.room_id))
);
CREATE POLICY "task_comments_insert" ON task_comments FOR INSERT WITH CHECK (
  user_id = auth.uid() AND
  EXISTS (SELECT 1 FROM task_instances ti WHERE ti.id = task_instance_id AND is_room_member(ti.room_id))
);

-- nudges: rate limit enforced in Edge Function; clients can't insert directly
CREATE POLICY "nudges_select" ON nudges FOR SELECT USING (
  EXISTS (SELECT 1 FROM task_instances ti WHERE ti.id = task_instance_id AND is_room_member(ti.room_id))
);

-- room_scores: read-only from clients
CREATE POLICY "room_scores_select" ON room_scores FOR SELECT USING (is_room_member(room_id));

-- media
CREATE POLICY "media_select" ON media FOR SELECT USING (is_room_member(room_id) AND NOT is_deleted);
CREATE POLICY "media_insert" ON media FOR INSERT WITH CHECK (is_room_member(room_id) AND uploaded_by = auth.uid());
CREATE POLICY "media_update_own" ON media FOR UPDATE USING (uploaded_by = auth.uid());

-- push_subscriptions: users manage their own only
CREATE POLICY "push_subscriptions_own" ON push_subscriptions FOR ALL USING (user_id = auth.uid());

-- notification_preferences: users manage their own only
CREATE POLICY "notification_preferences_own" ON notification_preferences FOR ALL USING (user_id = auth.uid());
