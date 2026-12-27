import { describe, expect, it } from 'vitest'
import { categoryLabel, zoneLabel } from './category-label'
import { marketplaceCopy, hasMarketplaceTranslation } from './marketplace-copy'

describe('marketplace language', () => {
  it('translates browsing, checkout and messaging choices in four locales', () => {
    expect(marketplaceCopy('sw','Your bag','Kikapu chako')).toBe('Kikapu chako')
    expect(marketplaceCopy('en','Your bag','Kikapu chako')).toBe('Your bag')
    expect(marketplaceCopy('fr','Cash on delivery','Lipa ukipokea')).toBe('Paiement à la livraison')
    expect(marketplaceCopy('ar','Send message','Tuma ujumbe')).toMatch(/[\u0600-\u06FF]/)
    expect(marketplaceCopy('fr','Results for “{q}”','Matokeo ya “{q}”',{q:'Viatu'})).toBe('Résultats pour « Viatu »')
    expect(hasMarketplaceTranslation('Checkout one store at a time')).toBe(true)
  })
  it('localizes known categories and delivery zones without translating merchant data', () => {
    const category = {slug:'fashion',name_sw:'Mavazi na Mitindo',name_en:'Fashion'}
    expect(categoryLabel(category,'sw')).toBe('Mavazi na Mitindo')
    expect(categoryLabel(category,'fr')).toBe('Mode et vêtements')
    expect(categoryLabel(category,'ar')).toBe('الأزياء والملابس')
    expect(zoneLabel({zone:'north_zanzibar',name_sw:'Kaskazini Unguja',name_en:'North Zanzibar'},'ar')).toBe('شمال أونغوجا')
    expect(categoryLabel({slug:'custom',name_en:'Custom category'},'fr')).toBe('Custom category')
  })
})
