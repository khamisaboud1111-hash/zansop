import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrandLogo } from './BrandLogo'

describe('Zanshop brand lockup', () => {
  it('renders an accessible, linked, animated dhow and wordmark when requested', () => {
    const { container } = render(<BrandLogo href="/" animated />)
    expect(screen.getByRole('link', { name: 'Zanshop home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('img', { name: 'Zanshop' })).toHaveAttribute('viewBox', '0 0 302 64')
    expect(container.querySelectorAll('.brand-wordmark path')).toHaveLength(7)
    expect(container.querySelector('.brand-sun')).not.toBeNull()
  })
  it('keeps the ordinary logo static off the landing pages', () => {
    const { container } = render(<BrandLogo href="/" />)
    expect(container.querySelector('.brand-arrival')).toBeNull()
    expect(container.querySelector('img[src="/zanshop-light.svg"]')).not.toBeNull()
  })
})
