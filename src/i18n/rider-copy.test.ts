import { describe, expect, it } from 'vitest'
import { riderCopy, riderT, riderErrorKey } from './rider-copy'

describe('rider copy by selected locale',()=>{
  it('uses real Arabic text even for previously corrupted legacy keys',()=>{
    expect(riderT('deliveryHistory','ar')).toBe('سجل التوصيل')
    expect(riderT('walletBalance','ar')).toBe('رصيد المحفظة')
    expect(riderT('accountPendingVerificationDesc','ar')).not.toContain('?')
  })
  it('translates action, payment and interpolated upload messages',()=>{
    expect(riderCopy('sw','Confirm handover')).toBe('Thibitisha kukabidhi bidhaa')
    expect(riderCopy('fr','Already paid · No cash due')).toBe('Déjà payé · Aucun montant à encaisser')
    expect(riderCopy('ar','File must be under {size} MB',{size:8})).toContain('8')
    expect(riderCopy('en','Remove {label}',{label:'License'})).toBe('Remove License')
  })
  it('maps recognized server errors to actionable localized messages',()=>{
    const key=riderErrorKey(400,'Set a valid mobile money account first','Could not submit withdrawal request')
    expect(riderCopy('sw',key)).toBe('Weka akaunti sahihi ya pesa kwa simu kwanza')
    expect(riderErrorKey(401,'raw backend message','Could not submit application')).toBe('Sign in again to continue.')
  })
})
