import type { Tables } from '@/types/database'
import type { ThemeTokens } from '@/lib/theme'

export interface RoomWithTheme extends Tables<'rooms'> {
  themes: Tables<'themes'> & { token_set: ThemeTokens }
}

export interface RoomMemberWithUser extends Tables<'room_members'> {
  users: Pick<Tables<'users'>, 'id' | 'display_name' | 'avatar_url'>
}

export interface InvitePreview {
  room_id: string
  room_name: string
  theme_key: string
  theme_name: string
  theme_tokens: ThemeTokens
  owner_name: string
  member_count: number
  expires_at: string | null
  status: string
}
