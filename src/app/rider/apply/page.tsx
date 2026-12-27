'use client'

import { riderCopy, riderT, riderErrorKey, payoutName, type RiderCopyKey } from '@/i18n/rider-copy'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { PageLoader } from '@/components/ui'
import RiderDocumentUploader from '@/components/rider/RiderDocumentUploader'
import { useLangStore } from '@/store'

interface FormState {
  full_name: string
  phone_number: string
  national_id: string
  driving_license: string
  motorcycle_registration: string
  emergency_contact: string
  payout_method: 'mpesa' | 'tigo_pesa' | 'airtel_money' | 'halopesa'
  payout_account_number: string
  selfie_url: string
  license_scan_url: string
}

const STEPS = [
  { key: 'personal', label: 'Personal Info' },
  { key: 'documents', label: 'Documents' },
  { key: 'payout', label: 'Payout' },
  { key: 'review', label: 'Review' },
] as const

export default function RiderApplyPage() {
  const router = useRouter()
  const { profile, loading } = useUser()
  const lang = useLangStore((s) => s.lang)
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [validationError, setValidationError] = useState<RiderCopyKey | null>(null)
  const [form, setForm] = useState<FormState>({
    full_name: '',
    phone_number: '',
    national_id: '',
    driving_license: '',
    motorcycle_registration: '',
    emergency_contact: '',
    payout_method: 'mpesa',
    payout_account_number: '',
    selfie_url: '',
    license_scan_url: '',
  })

  if (loading) return <PageLoader />

  if (!profile) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <p className="text-neutral-300 mb-4">{riderCopy(lang,'Please sign in before applying as a rider.')}</p>
          <button onClick={() => router.push('/login?redirect=/rider/apply')} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm hover:bg-neutral-200 transition-colors">{riderCopy(lang,'Sign in')}</button>
        </div>
      </div>
    )
  }

  if (profile.role === 'seller' || profile.role === 'admin') return <div className="min-h-screen bg-black flex items-center justify-center p-4"><div className="rounded-2xl bg-neutral-900 border border-neutral-800 p-6 max-w-sm text-white"><h1 className="text-xl font-bold mb-2">{riderT('joinAsRider',lang)}</h1><p className="text-neutral-300">{riderCopy(lang,'Use a separate buyer account to apply as a rider.')}</p><Link href="/" className="inline-flex mt-4 items-center min-h-11 px-5 bg-white text-black font-semibold rounded-xl">{riderCopy(lang,'Back to shop')}</Link></div></div>

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }))
  }

  function updatePhone(
    key: 'phone_number' | 'emergency_contact' | 'payout_account_number',
    value: string
  ) {
    update(key, value.replace(/[\s-]/g, '') as FormState[typeof key])
  }

  const phonePattern = /^(\+?255|0)[67]\d{8}$/

  function cleanPhone(v: string) {
    return v.trim().replace(/[\s-]/g, '')
  }

  function validateStep(): RiderCopyKey | null {
    if (step === 0) {
      if (form.full_name.trim().length < 3) return 'Full name is required'
      if (!phonePattern.test(cleanPhone(form.phone_number))) return 'Invalid phone number'
      if (!phonePattern.test(cleanPhone(form.emergency_contact))) return 'Invalid emergency contact number'
    }

    if (step === 1) {
      if (form.national_id.trim().length < 5) return 'ID number is required'
      if (form.driving_license.trim().length < 3) return 'License number is required'
      if (form.motorcycle_registration.trim().length < 3) return 'Motorcycle registration is required'
      if (!form.selfie_url) return 'Selfie is required'
      if (!form.license_scan_url) return 'License image is required'
    }

    if (step === 2) {
      if (!phonePattern.test(cleanPhone(form.payout_account_number))) {
        return 'Invalid payout account number'
      }
    }

    return null
  }

  function next() {
    const err = validateStep()
    if (err) {
      setValidationError(err)
      return
    }
    setValidationError(null)
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  function back() {
    setValidationError(null)
    setStep((s) => Math.max(s - 1, 0))
  }

  async function submit() {
    if (submitting) return
    setValidationError(null)
    setSubmitting(true)
    try {
      const res = await fetch('/api/rider/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const json = await res.json().catch(()=>({}))
        setValidationError(riderErrorKey(res.status,json.error,'Could not submit application'))
        setSubmitting(false)
        return
      }
      setSubmitted(true)
      setSubmitting(false)
    } catch {
      setValidationError('Network error. Try again.')
      setSubmitting(false)
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="bg-neutral-900 rounded-2xl p-8 text-center max-w-sm border border-neutral-800">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/20 flex items-center justify-center mb-5">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h1 className="font-display font-bold text-2xl text-white mb-2">{riderCopy(lang,'Application received!')}</h1>
          <p className="text-neutral-400 text-sm mb-6">
            {riderCopy(lang,'Thank you for joining Zanshop as a rider. An administrator will review your documents. You will be notified once verified.')}
          </p>
          <button onClick={() => window.location.assign('/rider/dashboard')} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm hover:bg-neutral-200 transition-colors">{riderCopy(lang,'Open dashboard')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-neutral-800">
        <div className="max-w-lg mx-auto px-4 py-4">
          <Link href="/" className="text-sm text-neutral-300 min-h-11 inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4"/>{riderCopy(lang,'Back to shop')}</Link>
          <h1 className="font-display font-bold text-xl text-white text-center">{riderT('joinAsRider',lang)}</h1>
          <p className="text-sm text-neutral-500 text-center mt-1">{riderCopy(lang,'Earn income by delivering goods in Zanzibar')}</p>
          <div className="flex items-center justify-center gap-2 mt-4">
            {STEPS.map((s, i) => (
              <div key={s.key} aria-current={i===step ? "step" : undefined} className="flex items-center">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  i < step ? 'bg-emerald-500 text-white'
                  : i === step ? 'bg-brand-500 text-white'
                  : 'bg-neutral-800 text-neutral-500'
                }`}>
                  {i < step ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`w-8 h-0.5 mx-1 ${i < step ? 'bg-emerald-400' : 'bg-neutral-800'}`} />
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-[11px] font-semibold text-neutral-500 uppercase tracking-wider mt-2">
            {riderCopy(lang,STEPS[step].label)} · {step+1}/{STEPS.length}
          </p>
        </div>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4">
        {/* Validation Error Alert */}
        {validationError && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/50 bg-red-950 p-4 text-sm text-white">{riderCopy(lang,validationError)}</div>
        )}

        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4 space-y-3">
          {step === 0 && (
            <>
              <FormInput label={riderCopy(lang,'Full name')} value={form.full_name} onChange={(v) => update('full_name', v)} placeholder="Juma Hassan Ali" />
              <FormInput label={riderCopy(lang,'Phone number')} value={form.phone_number} onChange={(v) => updatePhone('phone_number', v)} placeholder="0712 345 678" />
              <FormInput label={riderCopy(lang,'Emergency contact')} value={form.emergency_contact} onChange={(v) => updatePhone('emergency_contact', v)} placeholder={riderCopy(lang,'Family or friend’s number')} hint={riderCopy(lang,'We will contact them only in an emergency')} />
            </>
          )}
          {step === 1 && (
            <>
              <FormInput label={riderCopy(lang,'ID number')} value={form.national_id} onChange={(v) => update('national_id', v)} />
              <FormInput label={riderCopy(lang,'License number')} value={form.driving_license} onChange={(v) => update('driving_license', v)} />
              <FormInput label={riderCopy(lang,'Motorcycle registration number')} value={form.motorcycle_registration} onChange={(v) => update('motorcycle_registration', v)} placeholder="T123 ABC" />
              <div className="grid grid-cols-2 gap-3 pt-1">
                <RiderDocumentUploader userId={profile.id} docType="selfie" value={form.selfie_url} onChange={(path) => update('selfie_url', path)} label={riderCopy(lang,'Selfie')} />
                <RiderDocumentUploader userId={profile.id} docType="license" value={form.license_scan_url} onChange={(path) => update('license_scan_url', path)} label={riderCopy(lang,'License')} />
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <div>
                <label htmlFor="rider-payout-method" className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-1.5 block">{riderCopy(lang,'Payout method')}</label>
                <select id="rider-payout-method" value={form.payout_method} onChange={(e) => update('payout_method', e.target.value as FormState['payout_method'])} className="bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-500 w-full">
                  <option value="mpesa">M-Pesa</option>
                  <option value="tigo_pesa">Tigo Pesa</option>
                  <option value="airtel_money">Airtel Money</option>
                  <option value="halopesa">Halopesa</option>
                </select>
              </div>
              <FormInput label={riderCopy(lang,'Account number')} value={form.payout_account_number} onChange={(v) => updatePhone('payout_account_number', v)} placeholder="0712 345 678" hint={riderCopy(lang,'Your earnings will be sent here')} />
            </>
          )}
          {step === 3 && (
            <div className="space-y-3 text-sm">
              <ReviewRow label={riderCopy(lang,'Name')} value={form.full_name} />
              <ReviewRow label={riderCopy(lang,'Phone')} value={form.phone_number} />
              <ReviewRow label={riderCopy(lang,'ID')} value={form.national_id} />
              <ReviewRow label={riderCopy(lang,'License')} value={form.driving_license} />
              <ReviewRow label={riderCopy(lang,'Motorcycle')} value={form.motorcycle_registration} />
              <ReviewRow label={riderCopy(lang,'Payout')} value={`${payoutName(form.payout_method)} — ${form.payout_account_number}`} />
              <p className="text-xs text-neutral-500 pt-2">
                {riderCopy(lang,'By submitting, you agree that an administrator will verify your documents before you start receiving deliveries.')}
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-4 sticky bottom-0 py-4 bg-black/95">
          {step > 0 && (
            <button onClick={back} disabled={submitting} className="bg-neutral-800 text-neutral-300 font-semibold flex-1 min-h-12 rounded-xl text-sm inline-flex items-center justify-center gap-2 hover:bg-neutral-700 transition-colors disabled:opacity-60">
              <ChevronLeft className="w-4 h-4" /> {riderCopy(lang,'Back')}
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button onClick={next} className="bg-white text-black font-semibold flex-1 min-h-12 rounded-xl text-sm inline-flex items-center justify-center gap-2 hover:bg-neutral-200 transition-colors">
              {riderCopy(lang,'Continue')} <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button onClick={submit} disabled={submitting} className="bg-white text-black font-semibold flex-1 min-h-12 rounded-xl text-sm inline-flex items-center justify-center gap-2 hover:bg-neutral-200 transition-colors disabled:opacity-60">
              {riderCopy(lang,submitting ? 'Submitting…' : 'Submit application')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function FormInput({ label, value, onChange, placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string
}) {
  return (
    <div>
      <label className="text-sm font-medium text-neutral-300 mb-1.5 block">{label}<input aria-label={label} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="block mt-1 bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-brand-500 w-full" /></label>
      {hint && <p className="text-[10px] text-neutral-600 mt-1">{hint}</p>}
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-neutral-800 pb-2">
      <span className="text-neutral-500">{label}</span>
      <span className="font-medium text-white text-right">{value || '—'}</span>
    </div>
  )
}

