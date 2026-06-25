// Rate-limited nudge sender. Max 1 nudge per task_instance per NUDGE_RATE_LIMIT_HOURS.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RATE_LIMIT_HOURS = Number(Deno.env.get('NUDGE_RATE_LIMIT_HOURS') ?? '4')

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return new Response('Unauthorized', { status: 401 })

  const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt)
  if (authErr || !user) return new Response('Unauthorized', { status: 401 })

  const { task_instance_id } = await req.json() as { task_instance_id: string }

  // Fetch the instance to confirm membership and get assignee
  const { data: instance, error: instanceErr } = await supabase
    .from('task_instances')
    .select('*, tasks!inner(assignee_id, title, room_id)')
    .eq('id', task_instance_id)
    .single()

  if (instanceErr || !instance) return new Response('Not found', { status: 404 })

  const roomId: string = (instance as any).tasks.room_id

  // Verify sender is a room member
  const { data: membership } = await supabase
    .from('room_members')
    .select('id')
    .eq('room_id', roomId)
    .eq('user_id', user.id)
    .single()

  if (!membership) return new Response('Forbidden', { status: 403 })

  // Rate limit check: any nudge on this task_instance in the last N hours?
  const cutoff = new Date(Date.now() - RATE_LIMIT_HOURS * 60 * 60 * 1000).toISOString()
  const { data: recentNudges } = await supabase
    .from('nudges')
    .select('id')
    .eq('task_instance_id', task_instance_id)
    .gte('sent_at', cutoff)

  if (recentNudges && recentNudges.length > 0) {
    return new Response(
      JSON.stringify({ error: `You can only nudge once every ${RATE_LIMIT_HOURS} hours` }),
      { status: 429, headers: { 'Content-Type': 'application/json' } },
    )
  }

  const assigneeId: string | null = (instance as any).tasks.assignee_id

  // Insert nudge record
  await supabase.from('nudges').insert({
    task_instance_id,
    sent_by: user.id,
    sent_to: assigneeId ?? user.id,
  })

  // TODO: send push notification via Web Push API
  // Placeholder until push_subscriptions are in place

  return new Response(JSON.stringify({ ok: true }), { headers: { 'Content-Type': 'application/json' } })
})
