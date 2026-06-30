import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { computeExpiresAt } from '../utils/lifespan'
import type { LifespanType } from '@/types/database'

interface CreateRoomInput {
  name: string
  themeId: string
  lifespanType: LifespanType
  customExpiresAt?: Date
}

export function useCreateRoom() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ name, themeId, lifespanType, customExpiresAt }: CreateRoomInput) => {
      const expiresAt = computeExpiresAt(lifespanType, customExpiresAt)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)('create_room', {
        p_name: name,
        p_theme_id: themeId,
        p_lifespan_type: lifespanType,
        p_expires_at: expiresAt?.toISOString() ?? null,
      })

      if (error) throw error
      return data as string // returns the room uuid
    },
    onSuccess: () => {
      // Invalidate so dashboard re-fetches the updated room list
      queryClient.invalidateQueries({ queryKey: ['my-rooms'] })
    },
  })
}
