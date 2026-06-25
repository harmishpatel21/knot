import type { Json } from '@/types/database'

interface ThemeColors {
  primary: string
  primaryFg: string
  background: string
  surface: string
  surfaceAlt: string
  accent: string
  text: string
  textMuted: string
  border: string
}

interface ThemeFont {
  heading: string
  body: string
}

interface ThemeIcons {
  taskComplete: string
  chatSend: string
  nudge: string
  roomExpiring: string
}

interface ThemeIllustrations {
  emptyChat: string
  emptyTasks: string
  roomHeader: string
}

export interface ThemeTokens {
  colors: ThemeColors
  font: ThemeFont
  icons: ThemeIcons
  illustrations: ThemeIllustrations
}

export const DEFAULT_THEME: ThemeTokens = {
  colors: {
    primary: '#6C4AB6',
    primaryFg: '#FFFFFF',
    background: '#0E0A1F',
    surface: '#1A1430',
    surfaceAlt: '#241D3F',
    accent: '#FFD166',
    text: '#F0EBF8',
    textMuted: '#9985BC',
    border: '#2E2550',
  },
  font: {
    heading: 'Space Grotesk',
    body: 'Inter',
  },
  icons: {
    taskComplete: '✨',
    chatSend: '🚀',
    nudge: '👀',
    roomExpiring: '⏳',
  },
  illustrations: {
    emptyChat: '/themes/default/empty-chat.svg',
    emptyTasks: '/themes/default/empty-tasks.svg',
    roomHeader: '/themes/default/header-bg.svg',
  },
}

export function applyTheme(tokenSet: Json, element: HTMLElement = document.documentElement) {
  const tokens = tokenSet as unknown as ThemeTokens
  const { colors, font } = tokens

  element.style.setProperty('--color-primary', colors.primary)
  element.style.setProperty('--color-primary-fg', colors.primaryFg)
  element.style.setProperty('--color-bg', colors.background)
  element.style.setProperty('--color-surface', colors.surface)
  element.style.setProperty('--color-surface-alt', colors.surfaceAlt)
  element.style.setProperty('--color-accent', colors.accent)
  element.style.setProperty('--color-text', colors.text)
  element.style.setProperty('--color-text-muted', colors.textMuted)
  element.style.setProperty('--color-border', colors.border)
  element.style.setProperty('--font-heading', font.heading)
  element.style.setProperty('--font-body', font.body)
}

export function resetTheme(element: HTMLElement = document.documentElement) {
  applyTheme(DEFAULT_THEME as unknown as Json, element)
}

// Narrows Json to ThemeTokens after DB fetch
export function parseTokenSet(raw: Json): ThemeTokens {
  return raw as unknown as ThemeTokens
}
