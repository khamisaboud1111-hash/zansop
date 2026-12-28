'use client'
import Link from 'next/link'
import { cn } from '@/utils'
import { AnimatedBrandLogo } from './AnimatedBrandLogo'
interface BrandLogoProps {
  variant?: 'mark' | 'wordmark' | 'full'
  href?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
  animated?: boolean
}
export function BrandLogo({ variant = 'wordmark', href, size = 'md', className, animated = false }: BrandLogoProps) {
  const height = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-11' : 'h-[30px] sm:h-[34px]'
  const content =
    variant === 'mark' ? (
      <img src="/zanshop-bag.svg" alt="Zanshop" className={cn('w-auto', height)} />
    ) : animated ? (
      <AnimatedBrandLogo className={height} />
    ) : (
      <>
        <img src="/zanshop-light.svg" alt="Zanshop" className={cn('w-auto dark:hidden', height)} />
        <img src="/zanshop-dark.svg" alt="Zanshop" className={cn('hidden w-auto dark:block', height)} />
      </>
    )
  const classes = cn('inline-flex min-w-fit items-center gap-2.5', className)
  return href ? (
    <Link href={href} aria-label="Zanshop home" className={classes}>
      {content}
    </Link>
  ) : (
    <span aria-label="Zanshop" className={classes}>
      {content}
    </span>
  )
}
