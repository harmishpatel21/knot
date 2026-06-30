import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function useJoinRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (code: string): Promise<string> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)('join_room_via_invite', { p_code: code })
      if (error) throw error
      return data as string // returns room uuid
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-rooms'] })
    },
  })
}
