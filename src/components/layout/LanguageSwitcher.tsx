'use client'

import { useRouter } from 'next/navigation'
import { ChevronDown, Check } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/utils'
import { useLangStore } from '@/store'
import { t, type Language } from '@/i18n/translations'

export const LANGUAGE_OPTIONS: { code: Language; label: string; tag: string }[] = [
  { code: 'sw', label: 'Kiswahili', tag: 'sw-TZ' },
  { code: 'en', label: 'English', tag: 'en' },
  { code: 'ar', label: 'العربية', tag: 'ar' },
  { code: 'fr', label: 'Français', tag: 'fr' },
]

// Country flags are visual cues for the four offered locales; the accessible
// name remains the language rather than a country.
function LanguageFlag({code}:{code:Language}) {
  if (code==='ar') return <span aria-hidden="true" data-language-flag={code} className="grid h-[15px] w-[22px] shrink-0 place-items-center overflow-hidden rounded-[3px] bg-[#006C35] text-[16px] leading-none">🇸🇦</span>
  return <svg aria-hidden="true" data-language-flag={code} viewBox="0 0 60 40" className="h-[15px] w-[22px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/10 dark:ring-white/20">
    {code==='sw'?<>
      <path fill="#1EB53A" d="M0 0H60V40H0Z"/><path fill="#00A3DD" d="M60 0V40H0Z"/>
      <path stroke="#FCD116" strokeWidth="19" d="M-4 43L64 -3"/><path stroke="#000" strokeWidth="13" d="M-4 43L64 -3"/>
    </>:code==='fr'?<>
      <path fill="#0055A4" d="M0 0H20V40H0Z"/><path fill="#fff" d="M20 0H40V40H20Z"/><path fill="#EF4135" d="M40 0H60V40H40Z"/>
    </>:<>
      <path fill="#012169" d="M0 0H60V40H0Z"/><path stroke="#fff" strokeWidth="9" d="M0 0L60 40M60 0L0 40"/><path stroke="#C8102E" strokeWidth="4" d="M0 0L60 40M60 0L0 40"/>
      <path stroke="#fff" strokeWidth="13" d="M30 0V40M0 20H60"/><path stroke="#C8102E" strokeWidth="8" d="M30 0V40M0 20H60"/>
    </>}
  </svg>
}

/**
 * Persist the same locale to the site-wide store and cookie, then invalidate
 * cached Server Component output. No full reload or navigation is needed.
 */
export function useSelectLanguage() {
  const lang = useLangStore(s => s.lang)
  const setLang = useLangStore(s => s.setLang)
  const router = useRouter()
  return (language: Language) => {
    if (lang === language) return
    setLang(language)
    router.refresh()
  }
}

interface LanguageSwitcherProps {
  variant?: 'pill' | 'icon'
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  inverse?: boolean
  className?: string
  onChange?: (language: Language) => void
}

export default function LanguageSwitcher({
  variant = 'pill', side = 'bottom', align = 'end', inverse = false, className, onChange,
}: LanguageSwitcherProps) {
  const lang = useLangStore(s => s.lang)
  const selectLanguage = useSelectLanguage()
  const current = LANGUAGE_OPTIONS.find(option => option.code === lang) ?? LANGUAGE_OPTIONS[0]

  return (
    <div className={cn('relative', className)}>
      <DropdownMenu.Root dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <DropdownMenu.Trigger
          type="button"
          aria-label={`${t('changeLanguage', lang)}: ${current.label}`}
          title={t('changeLanguage', lang)}
          className={cn(
            'group inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand-500 data-[state=open]:ring-2 data-[state=open]:ring-brand-500/30',
            inverse ? 'text-white hover:bg-white/10' : 'text-foreground hover:bg-muted',
            variant === 'pill' && 'w-full gap-2.5 border border-border px-3 justify-between',
            variant === 'pill' && inverse && 'border-white/20'
          )}
        >
          <LanguageFlag code={current.code} />
          <span className={cn('shrink-0 text-[11px] font-bold uppercase tracking-wide leading-none', variant === 'pill' && 'flex-1 text-sm font-semibold normal-case tracking-normal text-start')} lang={current.tag}>
            {variant === 'icon' ? current.code : current.label}
          </span>
          {variant === 'pill' && <ChevronDown aria-hidden className="size-4 shrink-0 text-current opacity-70 motion-safe:transition-transform group-data-[state=open]:rotate-180"/>}
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            side={side}
            sideOffset={8}
            align={align}
            collisionPadding={12}
            className="z-[80] min-w-[208px] max-w-[calc(100vw_-_24px)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-2xl border border-border bg-popover text-popover-foreground p-1.5 shadow-xl outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:zoom-in-95"
          >
            <DropdownMenu.Label className="px-3 py-2 text-xs font-medium text-muted-foreground">
              {t('changeLanguage', lang)}
            </DropdownMenu.Label>
            <DropdownMenu.RadioGroup
              value={lang}
              onValueChange={(value) => {
                const language = LANGUAGE_OPTIONS.find(option => option.code === value)?.code
                if (language && language !== lang) {
                  selectLanguage(language)
                  onChange?.(language)
                }
              }}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <DropdownMenu.RadioItem
                  key={option.code}
                  value={option.code}
                  textValue={option.label}
                  className="flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm outline-none data-[highlighted]:bg-muted data-[state=checked]:bg-brand-50 data-[state=checked]:text-brand-700 dark:data-[state=checked]:bg-brand-900/30 dark:data-[state=checked]:text-brand-200"
                >
                  <LanguageFlag code={option.code} />
                  <span className="min-w-0 flex-1 font-medium" lang={option.tag} dir={option.code === 'ar' ? 'rtl' : 'ltr'}>{option.label}</span>
                  <span className="grid size-5 shrink-0 place-items-center">
                    <DropdownMenu.ItemIndicator><Check aria-hidden className="size-4" strokeWidth={2.5}/></DropdownMenu.ItemIndicator>
                  </span>
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}
