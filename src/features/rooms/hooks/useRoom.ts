import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { RoomWithTheme } from '../types'

export function useRoom(roomId: string | undefined) {
  return useQuery({
    queryKey: ['room', roomId],
    queryFn: async (): Promise<RoomWithTheme> => {
      const { data, error } = await supabase
        .from('rooms')
        .select('*, themes(*)')
        .eq('id', roomId!)
        .single()
      if (error) throw error
      return data as unknown as RoomWithTheme
    },
    enabled: !!roomId,
  })
}
