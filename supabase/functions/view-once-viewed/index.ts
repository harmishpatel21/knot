// Called by the client when a view-once photo is opened.
// Verifies the viewer is a room member, marks viewed, deletes the storage object.
// Returns the signed URL for the image (single use — client shows it after this 200).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  )

  // Authenticate the caller
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!jwt) return new Response('Unauthorized', { status: 401 })

  const { data: { user }, error: authErr } = await supabase.auth.getUser(jwt)
  if (authErr || !user) return new Response('Unauthorized', { status: 401 })

  const { media_id } = await req.json() as { media_id: string }

  // Fetch the media record
  const { data: media, error: fetchErr } = await supabase
    .from('media')
    .select('*, rooms!inner(id)')
    .eq('id', media_id)
    .eq('view_mode', 'view_once')
    .eq('is_deleted', false)
    .single()

  if (fetchErr || !media) {
    return new Response('Not found or already viewed', { status: 404 })
  }

  // Verify caller is a room member
  const { data: membership } = await supabase
    .from('room_members')
    .select('id')
    .eq('room_id', media.room_id)
    .eq('user_id', user.id)
    .single()

  if (!membership) return new Response('Forbidden', { status: 403 })

  // Generate signed URL before deletion (30 second window — enough to display)
  const { data: signedData } = await supabase.storage
    .from('view-once')
    .createSignedUrl(media.storage_path, 30)

  // Mark as viewed + deleted in DB
  await supabase
    .from('media')
    .update({ viewed_at: new Date().toISOString(), is_deleted: true })
    .eq('id', media_id)

  // Delete from storage
  await supabase.storage.from('view-once').remove([media.storage_path])

  return new Response(
    JSON.stringify({ url: signedData?.signedUrl }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
