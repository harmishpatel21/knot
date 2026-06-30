-- ============================================================
-- Knot v0.2 — Room creation and join RPCs
-- These run as SECURITY DEFINER so RLS is bypassed internally,
-- but we manually validate auth.uid() at each step.
-- ============================================================

-- Create a room atomically: room + owner membership + default invite
CREATE OR REPLACE FUNCTION create_room(
  p_name         text,
  p_theme_id     uuid,
  p_lifespan_type text,
  p_expires_at   timestamptz DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_room_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO rooms (name, theme_id, owner_id, lifespan_type, expires_at)
  VALUES (p_name, p_theme_id, auth.uid(), p_lifespan_type, p_expires_at)
  RETURNING id INTO v_room_id;

  INSERT INTO room_members (room_id, user_id, role)
  VALUES (v_room_id, auth.uid(), 'owner');

  -- Default invite: valid for 7 days, unlimited uses
  INSERT INTO invites (room_id, created_by, expires_at)
  VALUES (v_room_id, auth.uid(), now() + interval '7 days');

  RETURN v_room_id;
END;
$$;

-- Join a room via invite code — idempotent (returns room_id if already a member)
CREATE OR REPLACE FUNCTION join_room_via_invite(p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_invite   invites%ROWTYPE;
  v_room     rooms%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT * INTO v_invite
  FROM invites
  WHERE code = p_code
    AND expires_at > now()
    AND (max_uses IS NULL OR uses_count < max_uses);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired invite code';
  END IF;

  SELECT * INTO v_room
  FROM rooms
  WHERE id = v_invite.room_id AND status != 'deleted';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room is no longer available';
  END IF;

  -- Already a member — just return the room id (idempotent)
  IF EXISTS (
    SELECT 1 FROM room_members
    WHERE room_id = v_room.id AND user_id = auth.uid()
  ) THEN
    RETURN v_room.id;
  END IF;

  -- Check member limit
  IF v_room.member_limit IS NOT NULL THEN
    IF (SELECT COUNT(*) FROM room_members WHERE room_id = v_room.id) >= v_room.member_limit THEN
      RAISE EXCEPTION 'Room is full';
    END IF;
  END IF;

  INSERT INTO room_members (room_id, user_id, role, invited_by)
  VALUES (v_room.id, auth.uid(), 'member', v_invite.created_by);

  UPDATE invites SET uses_count = uses_count + 1 WHERE id = v_invite.id;

  RETURN v_room.id;
END;
$$;

-- Fetch room preview for invite code (no membership required)
-- Used on the /join/:code page before the user decides to join
CREATE OR REPLACE FUNCTION get_invite_preview(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_invite invites%ROWTYPE;
  v_room   rooms%ROWTYPE;
  v_theme  themes%ROWTYPE;
  v_owner  users%ROWTYPE;
  v_count  int;
BEGIN
  SELECT * INTO v_invite
  FROM invites
  WHERE code = p_code
    AND expires_at > now()
    AND (max_uses IS NULL OR uses_count < max_uses);

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or expired invite code';
  END IF;

  SELECT * INTO v_room FROM rooms WHERE id = v_invite.room_id AND status != 'deleted';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Room is no longer available';
  END IF;

  SELECT * INTO v_theme FROM themes WHERE id = v_room.theme_id;
  SELECT * INTO v_owner FROM users WHERE id = v_room.owner_id;
  SELECT COUNT(*) INTO v_count FROM room_members WHERE room_id = v_room.id;

  RETURN jsonb_build_object(
    'room_id',      v_room.id,
    'room_name',    v_room.name,
    'theme_key',    v_theme.key,
    'theme_name',   v_theme.display_name,
    'theme_tokens', v_theme.token_set,
    'owner_name',   v_owner.display_name,
    'member_count', v_count,
    'expires_at',   v_room.expires_at,
    'status',       v_room.status
  );
END;
$$;
