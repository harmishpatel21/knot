import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export function useRoomInvite(roomId: string | undefined) {
  return useQuery({
    queryKey: ['room-invite', roomId],
    queryFn: async (): Promise<Tables<'invites'> | null> => {
      const { data, error } = await supabase
        .from('invites')
        .select('*')
        .eq('room_id', roomId!)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!roomId,
  })
}
