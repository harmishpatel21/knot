import { addDays, addWeeks, addMonths, addYears } from 'date-fns'
import type { LifespanType } from '@/types/database'

export interface LifespanOption {
  type: LifespanType
  label: string
  shortLabel: string
}

export const LIFESPAN_OPTIONS: LifespanOption[] = [
  { type: '1_day',    label: '1 day',     shortLabel: '1d' },
  { type: '1_week',   label: '1 week',    shortLabel: '1w' },
  { type: '1_month',  label: '1 month',   shortLabel: '1mo' },
  { type: '1_year',   label: '1 year',    shortLabel: '1yr' },
  { type: 'permanent',label: 'Permanent', shortLabel: '∞' },
]

export function computeExpiresAt(lifespanType: LifespanType, customDate?: Date): Date | null {
  const from = new Date()
  switch (lifespanType) {
    case '1_day':    return addDays(from, 1)
    case '1_week':   return addWeeks(from, 1)
    case '1_month':  return addMonths(from, 1)
    case '1_year':   return addYears(from, 1)
    case 'permanent': return null
    case 'custom':   return customDate ?? null
  }
}
