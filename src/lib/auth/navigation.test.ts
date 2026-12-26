import { describe, expect, it } from 'vitest'
import { accountDestination, isSignupRole, normalizePhone, onboardingHref, safeReturnPath, signupCallbackUrl } from './navigation'

describe('auth navigation',()=>{
  it('preserves checkout return query and role across login/signup and email link',()=>{
    const path='/checkout?seller=cc0'
    expect(new URL(onboardingHref('signup',{redirect:path,role:'seller'}),'https://example.com').searchParams.get('redirect')).toBe(path)
    expect(new URL(signupCallbackUrl('https://example.com',path)).searchParams.get('next')).toBe(path)
    expect(accountDestination('buyer',path)).toBe(path)
  })
  it.each(['https://example.org','//example.org','/\\example.org','/%5cexample.org','/%2fexample.org','/api/auth/callback','/login','/onboarding','/foo/../register','/\n/foo'])('rejects unsafe or looping target %s',path=>expect(safeReturnPath(path)).toBeUndefined())
  it('defaults to authenticated role and never treats user metadata as admin',()=>{
    expect(isSignupRole('admin')).toBe(false)
    expect(accountDestination('buyer','/admin/dashboard')).toBe('/')
    expect(accountDestination('rider','/seller/dashboard')).toBe('/rider/dashboard')
    expect(accountDestination('seller',undefined,true)).toBe('/seller/settings?onboarding=true')
    expect(accountDestination('rider',undefined,true)).toBe('/rider/apply')
    expect(accountDestination('admin')).toBe('/admin/dashboard')
  })
  it('normalizes common Tanzanian phone formats and rejects arbitrary text',()=>{
    expect(normalizePhone('0777 000 000')).toBe('+255777000000')
    expect(normalizePhone('255777000000')).toBe('+255777000000')
    expect(normalizePhone('+255777000000')).toBe('+255777000000')
    expect(normalizePhone('aaaaaaaaaa')).toBeNull()
    expect(normalizePhone('123')).toBeNull()
  })
})
