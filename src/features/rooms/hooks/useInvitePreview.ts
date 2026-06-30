import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { InvitePreview } from '../types'

export function useInvitePreview(code: string | undefined) {
  return useQuery({
    queryKey: ['invite-preview', code],
    queryFn: async (): Promise<InvitePreview> => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)('get_invite_preview', { p_code: code! })
      if (error) throw error
      return data as InvitePreview
    },
    enabled: !!code,
    retry: false, // don't retry on invalid code — show error immediately
  })
}
