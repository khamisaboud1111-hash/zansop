'use client'

import { useState, useEffect } from 'react'
import { Globe, MapPin } from 'lucide-react'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher'
import { useLangStore } from '@/store'
import { t, type Language } from '@/i18n/translations'
import { useUser } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/utils'
import toast from 'react-hot-toast'

const regions = [
  { code: 'tz', name: 'Tanzania', currency: 'TZS', timezone: 'Africa/Dar_es_Salaam' },
  { code: 'ke', name: 'Kenya', currency: 'KES', timezone: 'Africa/Nairobi' },
  { code: 'ug', name: 'Uganda', currency: 'UGX', timezone: 'Africa/Kampala' },
  { code: 'rw', name: 'Rwanda', currency: 'RWF', timezone: 'Africa/Kigali' },
  { code: 'bi', name: 'Burundi', currency: 'BIF', timezone: 'Africa/Bujumbura' }
]

export function LanguageRegionPreferences() {
  const { profile } = useUser()
  const lang = useLangStore(s => s.lang)
  const [region, setRegion] = useState<string>('tz')
  const [loading, setLoading] = useState(true)

  // The browser's selected language is the canonical locale across every
  // route. Old account preferences must never override a newer header choice.
  const profileId = profile?.id
  useEffect(() => {
    let cancelled = false
    async function loadPreferences() {
      if (!profileId) { setLoading(false); return }
      setLoading(true)
      try {
        const { data, error } = await createClient()
          .from('user_preferences')
          .select('region')
          .eq('user_id', profileId)
          .maybeSingle()
        if (error) throw error
        if (!cancelled && data?.region && regions.some(item => item.code === data.region)) setRegion(data.region)
      } catch {
        // Region settings remain usable if older accounts lack a preferences row.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadPreferences()
    return () => { cancelled = true }
  }, [profileId])

  const handleLanguageChange = async (languageCode: Language) => {
    if (profileId) {
      try {
        const { error } = await createClient()
          .from('user_preferences')
          .upsert({
            user_id: profileId,
            language: languageCode,
            region,
            updated_at: new Date().toISOString()
          })
        if (error) throw error
        toast.success(t('languageUpdated', languageCode))
      } catch {
        // The browser locale is already saved: only the account copy failed.
        toast.error(t('languageUpdateFailed', languageCode))
      }
    }
  }

  const handleRegionChange = async (regionCode: string) => {
    setRegion(regionCode)
    if (profile) {
      try {
        const supabase = createClient()
        const { error } = await supabase
          .from('user_preferences')
          .upsert({
            user_id: profile.id,
            language: lang,
            region: regionCode,
            updated_at: new Date().toISOString()
          })
        if (error) throw error
        toast.success(t('regionUpdated', lang))
      } catch (error) {
        toast.error(t('regionUpdateFailed', lang))
      }
    }
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-ink-900 rounded-2xl shadow-sm border border-ink-100 dark:border-ink-800 overflow-hidden">
        <div className="px-4 py-4 border-b border-ink-100 dark:border-ink-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
              <Globe className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">{t('languageRegion', lang)}</h3>
              <p className="text-sm text-muted-foreground">{t('manageLanguageRegion', lang)}</p>
            </div>
          </div>
        </div>
        <div className="px-4 py-4 space-y-4">
          <div className="animate-pulse space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted" />
              <div className="flex-1">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded mt-1" />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted" />
              <div className="flex-1">
                <div className="h-4 w-3/4 bg-muted rounded" />
                <div className="h-3 w-1/2 bg-muted rounded mt-1" />
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-ink-900 rounded-2xl shadow-sm border border-ink-100 dark:border-ink-800 overflow-hidden">
      <div className="px-4 py-4 border-b border-ink-100 dark:border-ink-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center">
            <Globe className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{t('languageRegion', lang)}</h3>
            <p className="text-sm text-muted-foreground">{t('manageLanguageRegion', lang)}</p>
          </div>
        </div>
      </div>
      <div className="divide-y divide-ink-100 dark:divide-ink-800">
        {/* Language Selection */}
        <div className="px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Globe className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h4 className="font-medium text-foreground">{t('language', lang)}</h4>
              <p className="text-sm text-muted-foreground">{t('selectPreferredLanguage', lang)}</p>
            </div>
          </div>
          <LanguageSwitcher className="max-w-xs" align="start" onChange={handleLanguageChange} />
        </div>

        {/* Region Selection */}
        <div className="px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h4 className="font-medium text-foreground">{t('region', lang)}</h4>
              <p className="text-sm text-muted-foreground">{t('selectYourRegion', lang)}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {regions.map((regionItem) => (
              <button
                key={regionItem.code}
                onClick={() => handleRegionChange(regionItem.code)}
                className={cn(
                  'relative p-3 rounded-xl border-2 transition-all text-start',
                  region === regionItem.code
                    ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 shadow-lg shadow-emerald-500/10'
                    : 'border-ink-100 dark:border-ink-800 hover:border-green-300 hover:bg-ink-50 dark:hover:bg-ink-800/50'
                )}
              >
                {region === regionItem.code && (
                  <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                  </div>
                )}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{regionItem.name}</p>
                    <p className="text-xs text-muted-foreground">{regionItem.currency} · {regionItem.timezone.replace('_', ' ')}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
