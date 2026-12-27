import { describe, it, expect } from 'vitest'
import { en } from './en'
import { sw } from './sw'
import { ar } from './ar'
import { fr } from './fr'

/**
 * i18n parity guard.
 *
 * All four locale dictionaries (en/sw/ar/fr) must expose the SAME set of
 * leaf keys. A key added to one locale but not another silently falls back
 * to `translations.en[key]` (via `t()`), masking missing translations for
 * Swahili/Arabic/French speakers. This test fails on any discrepancy so the
 * drift is caught at CI time instead of in production.
 */
function collectLeafKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return collectLeafKeys(value as Record<string, unknown>, path)
    }
    return [path]
  })
}

describe('i18n dictionaries are in sync across locales', () => {
  const locales = [
    { name: 'sw', dict: sw },
    { name: 'ar', dict: ar },
    { name: 'fr', dict: fr },
  ]

  const enKeys = collectLeafKeys(en)

  for (const { name, dict } of locales) {
    it(`${name} has exactly the same keys as en`, () => {
      const keys = collectLeafKeys(dict)
      expect(keys.sort()).toEqual(enKeys.sort())
    })
  }
})


describe('translation values are readable and preserve interpolation tokens', () => {
  const entries = Object.entries(en) as [keyof typeof en, string][]
  const dictionaries = [
    ['en', en],
    ['sw', sw],
    ['ar', ar],
    ['fr', fr],
  ] as const
  const placeholders = (value: string) => (value.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g) ?? []).sort()

  for (const [name, dict] of dictionaries) {
    it(`${name} has no empty or visibly corrupted translations`, () => {
      const corrupted = Object.entries(dict).filter(([, text]) =>
        text.trim() === '' || text.trim() === '?' || /\?{2,}|\uFFFD|Ã[\u0080-\u00BF]|Â[\u0080-\u00BF]/u.test(text),
      )
      expect(corrupted).toEqual([])
    })

    it(`${name} retains every English interpolation token`, () => {
      const missing = entries.filter(([key, text]) =>
        JSON.stringify(placeholders(dict[key])) !== JSON.stringify(placeholders(text)),
      ).map(([key]) => key)
      expect(missing).toEqual([])
    })
  }

  it('uses readable Arabic for text formerly replaced by question marks', () => {
    expect(ar.settings).toBe('الإعدادات')
    expect(ar.deliveryHistory).toBe('سجل التوصيل')
    expect(ar.typeMessage).toBe('اكتب رسالة...')
    expect(ar.minutes).toBe('د')
    expect(ar.accountPendingVerificationDesc).toMatch(/[\u0600-\u06FF]/u)
  })

  it('keeps corrected French spelling and Tanzanian Kiswahili in critical UI labels', () => {
    expect(fr.settings).toBe('Paramètres')
    expect(fr.tripCompleted).toContain('succès')
    expect(fr.updateStatus).toContain('à jour')
    expect(sw.videoRequirements).toContain('Hadi MB 50')
    expect(sw.walletHint).toContain('kamisheni')
    expect(sw.language).toBe('Lugha')
    expect(sw.languageRegion).toBe('Lugha na eneo')
  })

  it('describes the same delivery fee rule in each language', () => {
    expect(en.freeShippingNote).not.toContain('5,000')
    expect(fr.freeShippingNote).not.toContain('5 000')
    expect(ar.freeShippingNote).not.toContain('5000')
    expect(sw.freeShippingNote).toContain('kabla ya kuthibitisha agizo')
  })
})
