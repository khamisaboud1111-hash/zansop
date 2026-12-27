import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import WelcomePage from './page'

const { language } = vi.hoisted(() => ({ language: { value: 'sw' } }))
vi.mock('@/store', () => ({ useLangStore: (select: (s: { lang: string }) => unknown) => select({ lang: language.value }) }))
vi.mock('@/components/layout/LanguageSwitcher', () => ({ default: () => null }))

describe('welcome account access', () => {
  it('shows the brand and direct account choices in Kiswahili', () => {
    render(<WelcomePage />)
    const logo = screen.getByRole('img', { name: 'Zanshop' })
    expect(logo).toBeVisible()
    expect(logo).toHaveAttribute('viewBox', '0 0 236 154')
    expect(logo.querySelectorAll('.brand-wordmark path')).toHaveLength(7)
    expect(screen.getByRole('link', { name: 'Ingia' })).toHaveAttribute('href', '/onboarding?mode=signin')
    expect(screen.getByRole('link', { name: 'Fungua akaunti' })).toHaveAttribute('href', '/onboarding?mode=signup')
    expect(screen.getByRole('link', { name: 'Vinjari bila akaunti' })).toHaveAttribute('href', '/?browse=1')
  })

  it('supports the English account choices', () => {
    language.value = 'en'
    render(<WelcomePage />)
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/onboarding?mode=signin')
    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/onboarding?mode=signup')
  })
})
