import { describe, expect, it } from 'vitest'
import { sellerCopy, sellerText } from './seller-copy'

describe('seller locale copy', () => {
  it('renders order and inventory counts without changing identifiers', () => {
    expect(sellerCopy('fr', '{0} matching products', 'Bidhaa {0}', [12])).toBe('12 produits correspondants')
    expect(sellerCopy('ar', 'Actions for {0}', 'Vitendo vya {0}', ['Viatu'])).toBe('إجراءات Viatu')
  })
  it('uses Tanzanian Kiswahili and translates legacy settings labels', () => {
    expect(sellerCopy('sw', 'Create store', 'Unda Duka')).toBe('Fungua duka')
    expect(sellerText('sw', 'Geolocation haijaungwa')).toBe('Kifaa hakisaidii kutambua eneo')
    expect(sellerText('fr', 'Saa za Kazi')).toBe('Horaires d’ouverture')
    expect(sellerText('ar', 'Maeneo ya Usafirishaji')).toBe('مناطق التوصيل')
  })
})
