import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BrandLogo } from './BrandLogo'

describe('Zanshop brand lockup', () => {
  it('renders an accessible, linked, animated bag and wordmark when requested', () => {
    const { container } = render(<BrandLogo href="/" animated />)
    expect(screen.getByRole('link', { name: 'Zanshop home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('img', { name: 'Zanshop' })).toHaveAttribute('viewBox', '0 0 302 64')
    expect(container.querySelectorAll('.brand-wordmark path')).toHaveLength(7)
    expect(container.querySelector('.brand-handle')).not.toBeNull()
    expect(container.querySelector('.brand-z')).toBeNull()
    const rotatingBag = container.querySelector('.brand-bag-turn')
    expect(rotatingBag?.querySelector('.brand-icon-bg')).not.toBeNull()
    expect(rotatingBag?.querySelector('.brand-handle')).not.toBeNull()
    expect(rotatingBag?.querySelector('.brand-wordmark')).toBeNull()
  })
  it('isolates the glass gradient IDs when two animated brand marks coexist', () => {
    const { container } = render(<><BrandLogo animated/><BrandLogo animated/></>)
    const paints = [...container.querySelectorAll('linearGradient')].map(gradient => gradient.id)
    expect(paints).toHaveLength(8)
    expect(new Set(paints).size).toBe(paints.length)
    for (const rect of container.querySelectorAll('.brand-icon-bg > path:first-child')) {
      expect(paints).toContain(rect.getAttribute('fill')?.slice(5, -1))
    }
  })
  it('keeps the ordinary logo static off the landing pages', () => {
    const { container } = render(<BrandLogo href="/" />)
    expect(container.querySelector('.brand-arrival')).toBeNull()
    expect(container.querySelector('img[src="/zanshop-light.svg"]')).not.toBeNull()
  })
})
