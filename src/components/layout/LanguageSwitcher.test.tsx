import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { StoresProvider, useLangStore } from '@/store'
import LanguageSwitcher from './LanguageSwitcher'

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))

function LocaleProbe() {
  const lang = useLangStore(state => state.lang)
  return <output data-testid="current-language">{lang}</output>
}

describe('shared language switcher', () => {
  beforeEach(() => {
    refresh.mockClear()
    document.cookie = 'lang=; path=/; max-age=0'
    document.documentElement.lang = 'sw-TZ'
    document.documentElement.dir = 'ltr'
  })
  afterEach(cleanup)

  it('selects a locale through keyboard-accessible radio items and refreshes server output', async () => {
    render(
      <StoresProvider initialLang="sw">
        <LanguageSwitcher variant="icon" />
        <LocaleProbe />
      </StoresProvider>
    )
    const trigger = screen.getByRole('button', { name: /Kiswahili/ })
    expect(trigger).toHaveTextContent('sw')
    expect(trigger.querySelector('[data-language-flag=sw]')).not.toBeNull()
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(await screen.findByRole('menuitemradio', { name: 'Kiswahili' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Français' })).toBeInTheDocument()
    const arabic = screen.getByRole('menuitemradio', { name: 'العربية' })
    fireEvent.click(arabic)
    expect(screen.getByTestId('current-language')).toHaveTextContent('ar')
    expect(screen.getByRole('button', { name: /العربية/ })).toHaveTextContent('ar')
    expect(screen.getByRole('button',{name:/العربية/}).querySelector('[data-language-flag=ar]')).not.toBeNull()
    expect(document.documentElement.lang).toBe('ar')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.cookie).toContain('lang=ar')
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('returns to Tanzanian Kiswahili through the same control in other roles', async () => {
    const onChange = vi.fn()
    render(
      <StoresProvider initialLang="en">
        <LanguageSwitcher side="top" onChange={onChange} />
        <LocaleProbe />
      </StoresProvider>
    )
    fireEvent.keyDown(screen.getByRole('button', { name: /English/ }), { key: 'ArrowDown' })
    fireEvent.click(await screen.findByRole('menuitemradio', { name: 'Kiswahili' }))
    expect(screen.getByTestId('current-language')).toHaveTextContent('sw')
    expect(document.documentElement.lang).toBe('sw-TZ')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.cookie).toContain('lang=sw')
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('sw')
  })
})
