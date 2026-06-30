import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/database'

export function useThemes() {
  return useQuery({
    queryKey: ['themes'],
    queryFn: async (): Promise<Tables<'themes'>[]> => {
      const { data, error } = await supabase.from('themes').select('*').order('key')
      if (error) throw error
      return data
    },
    staleTime: Infinity, // themes change only via migrations
  })
}
