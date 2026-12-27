import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { StoresProvider, useLangStore } from '@/store'
import { LanguageRegionPreferences } from './LanguageRegionPreferences'

const { select, profile } = vi.hoisted(() => ({
  select: vi.fn(),
  profile: { id: 'account-test' },
}))
vi.mock('@/hooks/useUser', () => ({ useUser: () => ({ profile }) }))
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: () => ({
      select: (columns: string) => {
        select(columns)
        // A legacy preference row may contain a stale locale. It must be ignored.
        return { eq: () => ({ maybeSingle: async () => ({ data: { language: 'fr', region: 'tz' }, error: null }) }) }
      },
    }),
  }),
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

function LocaleProbe() {
  const lang = useLangStore(state => state.lang)
  return <output data-testid="current-language">{lang}</output>
}

describe('language settings do not reset the browser locale', () => {
  it('loads the regional setting without replacing the currently selected language', async () => {
    render(<StoresProvider initialLang="sw"><LanguageRegionPreferences /><LocaleProbe /></StoresProvider>)
    expect(await screen.findByRole('button', { name: /Kiswahili/ })).toBeInTheDocument()
    expect(screen.getByTestId('current-language')).toHaveTextContent('sw')
    expect(select).toHaveBeenCalledWith('region')
  })
})
