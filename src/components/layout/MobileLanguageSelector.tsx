'use client'

import LanguageSwitcher from './LanguageSwitcher'

export default function MobileLanguageSelector() {
  return (
    <div className="lg:hidden fixed inset-x-0 top-0 z-40 bg-card/95 backdrop-blur-sm border-b border-border">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-4">
        <LanguageSwitcher />
      </div>
    </div>
  )
}
