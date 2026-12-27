import { describe, expect, it } from 'vitest'
import { t } from './translations'

describe('Tanzanian Kiswahili terminology', () => {
  it('uses clear, consistent buyer and rider labels', () => {
    expect(t('chatHere','sw')).toBe('Tuma ujumbe kwa muuzaji')
    expect(t('wishlist','sw')).toBe('Bidhaa zilizohifadhiwa')
    expect(t('deliveryAccepted','sw')).toBe('Umekubali safari!')
    expect(t('allTime','sw')).toBe('Tangu mwanzo')
    expect(t('sellerHelp','sw')).toBe('Msaada kwa wauzaji')
    expect(t('password','sw')).toBe('Nywila')
    expect(t('confirmPassword','sw')).toBe('Thibitisha nywila')
    expect(t('chatHere','en')).toBe('Chat here')
  })
})
