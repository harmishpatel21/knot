import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { RoomMemberWithUser } from '../types'

export function useRoomMembers(roomId: string | undefined) {
  return useQuery({
    queryKey: ['room-members', roomId],
    queryFn: async (): Promise<RoomMemberWithUser[]> => {
      const { data, error } = await supabase
        .from('room_members')
        .select('*, users(id, display_name, avatar_url)')
        .eq('room_id', roomId!)
        .order('joined_at')
      if (error) throw error
      return data as unknown as RoomMemberWithUser[]
    },
    enabled: !!roomId,
  })
}
