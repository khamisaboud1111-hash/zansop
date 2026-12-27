'use client'

import { riderCopy, riderT, payoutName } from '@/i18n/rider-copy'

import { useEffect, useMemo, useState } from 'react'
import { User, Phone, Mail, Star, Package, MapPin, Shield, LogOut, ChevronRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PageLoader } from '@/components/ui'
import { formatTZS } from '@/utils'
import toast from 'react-hot-toast'
import { useLangStore } from '@/store'

interface RiderProfile {
  id: string
  is_verified: boolean
  is_online: boolean
  account_status: string
  wallet_balance: number
  rating_average: number
  total_ratings: number
  total_deliveries: number
  payout_method?: string
  payout_account_number?: string
  vehicle_type?: string
  zone?: string
  created_at: string
}

export default function RiderProfilePage() {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const { profile, loading: userLoading } = useUser()
  const lang = useLangStore((s) => s.lang)
  const [riderProfile, setRiderProfile] = useState<RiderProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [editField, setEditField] = useState<string | null>(null)
  const [fieldValue, setFieldValue] = useState('')

  useEffect(() => {
    if (!profile) return
    async function load() {
      setLoading(true)
      setLoadError(false)
      try {
        const { data, error } = await supabase.from('rider_profiles').select('*').eq('id', profile!.id).single()
        if (error || !data) throw error
        setRiderProfile(data)
        setName(profile!.full_name ?? '')
      } catch { setLoadError(true) } finally { setLoading(false) }
    }
    load()
  }, [profile, supabase])

  function startEdit(field: string, current: string) {
    setEditField(field)
    setFieldValue(current)
  }

  function cancelEdit() {
    setEditField(null)
    setFieldValue('')
  }

  async function saveField() {
    if (!editField || !profile) return
    setSaving(true)
    const value = fieldValue.trim()
    if ((editField === 'full_name' && (value.length < 3 || value.length > 120)) ||
        (editField === 'payout_account_number' && !/^(\+?255|0)[67]\d{8}$/.test(value)) ||
        (editField === 'payout_method' && !['mpesa','tigo_pesa','airtel_money','halopesa'].includes(value))) {
      setSaving(false); toast.error(riderCopy(lang,'Please enter valid information')); return
    }
    try {
      const {data,error}=await supabase.from(editField === 'full_name' ? 'profiles' : 'rider_profiles').update({[editField]:value}).eq('id',profile.id).select('id').maybeSingle()
      if(error || !data) throw new Error('Profile update failed')
      if (editField === 'full_name') setName(value)
      else setRiderProfile((prev) => prev ? { ...prev, [editField]: value } : prev)
      setEditField(null)
      toast.success(riderCopy(lang,'Saved'))
    } catch {
      toast.error(riderCopy(lang,'Could not save changes'))
    } finally {
      setSaving(false)
    }
  }

  async function handleSignOut() {
    try {
      const {error}=await supabase.auth.signOut()
      if(error) throw error
      router.push('/')
    } catch {
      toast.error(riderCopy(lang,'Could not sign out. Try again.'))
    }
  }

  if (userLoading || loading) return <PageLoader />
  if (loadError) return <div role="alert" className="p-6 text-white"><p>{riderCopy(lang,'Unable to load rider profile.')}</p><button className="mt-4 py-3 px-5 bg-white text-black rounded-xl" onClick={() => window.location.reload()}>{riderT('retry',lang)}</button></div>

  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-neutral-800">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <h1 className="font-display font-black text-2xl text-white">{riderT('profile',lang)}</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-6 text-center">
          <div className="w-20 h-20 rounded-full bg-neutral-800 flex items-center justify-center mx-auto mb-3">
            <span className="text-3xl font-bold text-white">{name.charAt(0).toUpperCase() || 'D'}</span>
          </div>
          <h2 className="font-display font-bold text-lg text-white">{name}</h2>
          <p className="text-sm text-neutral-500">{profile?.email}</p>
          {riderProfile?.is_verified && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 bg-emerald-500/20 px-3 py-1 rounded-full mt-2">
              <Shield className="w-3 h-3" /> {riderT('verifiedRider',lang)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4 text-center">
            <Package className="w-5 h-5 text-brand-400 mx-auto mb-1" />
            <p className="font-display font-bold text-lg text-white">{riderProfile?.total_deliveries || 0}</p>
            <p className="text-[10px] text-neutral-500">{riderT('totalDeliveries',lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4 text-center">
            <Star className="w-5 h-5 text-amber-400 mx-auto mb-1" />
            <p className="font-display font-bold text-lg text-white">{Number(riderProfile?.rating_average || 0).toFixed(1)}</p>
            <p className="text-[10px] text-neutral-500">{riderT('rating',lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4 text-center">
            <MapPin className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
            <p className="font-display font-bold text-lg text-white">{formatTZS(riderProfile?.wallet_balance || 0,lang)}</p>
            <p className="text-[10px] text-neutral-500">{riderT('riderWallet',lang)}</p>
          </div>
        </div>

        <div className="bg-neutral-900 rounded-2xl border border-neutral-800 overflow-hidden">
          <ProfileRow
            icon={<User className="w-5 h-5 text-neutral-400" />}
            label={riderCopy(lang,'Name')}
            value={name || '—'}
            editing={editField === 'full_name'}
            editValue={fieldValue}
            onEditValue={setFieldValue}
            onStartEdit={() => startEdit('full_name', name)}
            onSave={saveField}
            onCancel={cancelEdit}
            saving={saving}
          />
          <ProfileRow
            icon={<Phone className="w-5 h-5 text-neutral-400" />}
            label={riderCopy(lang,'Payout number')}
            value={riderProfile?.payout_account_number || '—'}
            editing={editField === 'payout_account_number'}
            editValue={fieldValue}
            onEditValue={setFieldValue}
            onStartEdit={() => startEdit('payout_account_number', riderProfile?.payout_account_number ?? '')}
            onSave={saveField}
            onCancel={cancelEdit}
            saving={saving}
          />
          <ProfileRow
            icon={<Mail className="w-5 h-5 text-neutral-400" />}
            label={riderCopy(lang,'Email address')}
            readOnly
            value={profile?.email || '—'}
            editing={false}
            editValue=""
            onEditValue={() => {}}
            onStartEdit={() => {}}
            onSave={() => {}}
            onCancel={() => {}}
            saving={false}
          />
          <ProfileRow
            icon={<MapPin className="w-5 h-5 text-neutral-400" />}
            label={riderCopy(lang,'Payout method')}
            options={['mpesa','tigo_pesa','airtel_money','halopesa']}
            value={riderProfile?.payout_method === 'mpesa' ? 'M-Pesa' : riderProfile?.payout_method === 'tigo_pesa' ? 'Tigo Pesa' : riderProfile?.payout_method === 'airtel_money' ? 'Airtel Money' : riderProfile?.payout_method === 'halopesa' ? 'Halopesa' : '—'}
            editing={editField === 'payout_method'}
            editValue={fieldValue}
            onEditValue={setFieldValue}
            onStartEdit={() => startEdit('payout_method', riderProfile?.payout_method ?? '')}
            onSave={saveField}
            onCancel={cancelEdit}
            saving={saving}
          />
        </div>

        <button onClick={handleSignOut} className="w-full bg-neutral-900 border border-neutral-800 text-red-400 font-semibold py-3 rounded-full text-sm inline-flex items-center justify-center gap-2 hover:bg-red-500/10 transition-colors">
          <LogOut className="w-4 h-4" /> {riderT('logout',lang)}
        </button>
      </div>
    </div>
  )
}

function ProfileRow({ icon, label, value, editing, editValue, onEditValue, onStartEdit, onSave, onCancel, saving, readOnly, options }: {
  icon: React.ReactNode; label: string; value: string; editing: boolean; editValue: string
  onEditValue: (v: string) => void; onStartEdit: () => void; onSave: () => void
  onCancel: () => void; saving: boolean; readOnly?: boolean; options?: string[]
}) {
  const lang = useLangStore(s=>s.lang)
  if (editing) {
    return (
      <div className="px-4 py-3 bg-brand-500/10 border-b border-neutral-800">
        <p className="text-[11px] font-semibold text-brand-400 uppercase tracking-wider mb-2">{label}</p>
        {options ? <select aria-label={label} value={editValue} onChange={e => onEditValue(e.target.value)} className="bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white w-full"><option value="">{riderCopy(lang,'Select')}</option>{options.map(option => <option key={option} value={option}>{payoutName(option)}</option>)}</select> : <input aria-label={label} value={editValue} onChange={e => onEditValue(e.target.value)} className="bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand-500 w-full" autoFocus />}
        <div className="flex gap-2 mt-2">
          <button onClick={onSave} disabled={saving} className="text-xs font-semibold text-brand-400 bg-brand-500/20 px-4 min-h-11 rounded-lg hover:bg-brand-500/30">
            {riderCopy(lang,saving ? 'Saving…' : 'Save')}
          </button>
          <button onClick={onCancel} className="text-xs font-semibold text-neutral-500 bg-neutral-800 px-4 min-h-11 rounded-lg hover:bg-neutral-700">{riderCopy(lang,'Cancel')}</button>
        </div>
      </div>
    )
  }
  const Row = readOnly ? 'div' : 'button'
  return (
    <Row onClick={readOnly ? undefined : onStartEdit} className="w-full flex items-center gap-3 px-4 py-3.5 hover:bg-neutral-800 transition-colors text-left border-b border-neutral-800 last:border-0">
      <div className="w-8 h-8 rounded-xl bg-neutral-800 flex items-center justify-center flex-shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-medium text-white truncate">{value}</p>
      </div>
      {!readOnly && <ChevronRight className="w-4 h-4 text-neutral-600 flex-shrink-0" />}
    </Row>
  )
}

