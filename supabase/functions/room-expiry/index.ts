// Runs hourly via Supabase cron scheduler.
// Transitions room statuses: active → expiring_soon → expired
// Sends push notifications on state transitions.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const EXPIRING_SOON_HOURS = Number(Deno.env.get('EXPIRING_SOON_HOURS') ?? '24')

Deno.serve(async (req) => {
  // Verify the request is from the Supabase cron scheduler
  const authHeader = req.headers.get('Authorization')
  if (authHeader !== `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  const now = new Date()
  const expiringSoonCutoff = new Date(now.getTime() + EXPIRING_SOON_HOURS * 60 * 60 * 1000)

  // Transition active → expiring_soon
  const { data: expiringSoon, error: err1 } = await supabase
    .from('rooms')
    .update({ status: 'expiring_soon' })
    .eq('status', 'active')
    .lte('expires_at', expiringSoonCutoff.toISOString())
    .gt('expires_at', now.toISOString())
    .select('id, name')

  if (err1) console.error('expiring_soon transition error:', err1)

  // Transition expiring_soon → expired
  const { data: expired, error: err2 } = await supabase
    .from('rooms')
    .update({ status: 'expired' })
    .in('status', ['active', 'expiring_soon'])
    .lte('expires_at', now.toISOString())
    .select('id, name')

  if (err2) console.error('expired transition error:', err2)

  return new Response(
    JSON.stringify({
      expiringSoon: expiringSoon?.length ?? 0,
      expired: expired?.length ?? 0,
    }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
