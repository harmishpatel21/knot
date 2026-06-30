import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { ThemePicker } from '@/features/rooms/components/ThemePicker'
import { LifespanPicker } from '@/features/rooms/components/LifespanPicker'
import { useCreateRoom } from '@/features/rooms/hooks/useCreateRoom'
import { useThemes } from '@/features/rooms/hooks/useThemes'
import type { LifespanType } from '@/types/database'

const schema = z.object({
  name: z.string().min(1, 'Give your room a name').max(60),
})

type FormData = z.infer<typeof schema>

export function NewRoom() {
  const navigate = useNavigate()
  const { data: themes } = useThemes()
  const createRoom = useCreateRoom()

  const [themeId, setThemeId] = useState<string>('')
  const [lifespanType, setLifespanType] = useState<LifespanType>('1_month')

  // Set default theme once loaded
  if (themes && !themeId) {
    const defaultTheme = themes.find((t) => t.key === 'default') ?? themes[0]
    if (defaultTheme) setThemeId(defaultTheme.id)
  }

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    if (!themeId) return
    try {
      const roomId = await createRoom.mutateAsync({
        name: data.name,
        themeId,
        lifespanType,
      })
      navigate(`/room/${roomId}`)
    } catch (err) {
      // error displayed via mutation.error
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] mb-6"
      >
        <ArrowLeft size={16} />
        Back
      </Link>

      <h1 className="text-2xl font-bold mb-1">Create a room</h1>
      <p className="text-[var(--color-text-muted)] text-sm mb-8">
        A shared space for you and whoever you invite.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
        <Card>
          <div className="flex flex-col gap-6">
            <Input
              id="name"
              label="Room name"
              placeholder="e.g. Our 30-Day Gym Challenge"
              autoFocus
              {...register('name')}
              error={errors.name?.message}
            />

            <LifespanPicker value={lifespanType} onChange={setLifespanType} />

            <ThemePicker value={themeId} onChange={setThemeId} />
          </div>
        </Card>

        {createRoom.error && (
          <p className="text-sm text-red-400 text-center">
            Something went wrong — try again?
          </p>
        )}

        <div className="flex gap-3 justify-end">
          <Link to="/dashboard">
            <Button type="button" variant="ghost">Cancel</Button>
          </Link>
          <Button
            type="submit"
            loading={createRoom.isPending}
            disabled={!themeId}
          >
            Create room
          </Button>
        </div>
      </form>
    </div>
  )
}
