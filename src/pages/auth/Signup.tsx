import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'

const schema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters').max(40),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormData = z.infer<typeof schema>

export function Signup() {
  const [searchParams] = useSearchParams()
  const nextUrl = searchParams.get('next') ?? '/dashboard'
  const [serverError, setServerError] = useState<string | null>(null)
  const [verifyEmail, setVerifyEmail] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setServerError(null)
    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: { display_name: data.displayName },
      },
    })
    if (error) {
      setServerError(error.message)
      return
    }
    setVerifyEmail(true)
  }

  if (verifyEmail) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm text-center">
          <div className="text-5xl mb-4">✉️</div>
          <h1 className="text-2xl font-bold mb-2">Check your email</h1>
          <p className="text-[var(--color-text-muted)]">
            We sent a verification link. Click it to activate your account, then{' '}
            <Link to={`/login?next=${encodeURIComponent(nextUrl)}`} className="text-[var(--color-accent)] hover:underline">
              sign in
            </Link>
            .
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Create your account</h1>
          <p className="text-[var(--color-text-muted)]">Start your first room in seconds</p>
        </div>

        <Card>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              id="displayName"
              type="text"
              label="Your name"
              placeholder="How you'll appear to others"
              autoComplete="name"
              {...register('displayName')}
              error={errors.displayName?.message}
            />
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="you@example.com"
              autoComplete="email"
              {...register('email')}
              error={errors.email?.message}
            />
            <Input
              id="password"
              type="password"
              label="Password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              {...register('password')}
              error={errors.password?.message}
            />

            {serverError && (
              <p className="text-sm text-red-400 text-center">{serverError}</p>
            )}

            <Button type="submit" loading={isSubmitting} className="w-full mt-2">
              Create account
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-[var(--color-text-muted)] mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-[var(--color-accent)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
