import {describe,it,expect} from 'vitest'
import {authCopy,authT} from './auth-copy'

describe('account access translations',()=>{
  it('provides four nonempty, uncorrupted strings for every auth key',()=>{
    for (const translations of Object.values(authCopy)) {
      expect(translations).toHaveLength(4)
      for(const value of translations) {
        expect(value.trim()).not.toBe('')
        expect(value).not.toMatch(/\?{2,}|\uFFFD/)
      }
      expect(translations[3]).toMatch(/\p{Script=Arabic}/u)
    }
  })
  it('uses natural Kiswahili and no fallback for common auth copy',()=>{
    expect(authT('sw','password')).toBe('Nywila')
    expect(authT('sw','spamFolder')).toContain('barua taka')
    expect(authT('fr','signIn')).toBe('Se connecter')
    expect(authT('ar','signIn')).toBe('تسجيل الدخول')
  })
})
