'use client'

import { useRef, type ReactNode } from 'react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { cn } from '@/utils'
import { useAdminCopy } from '@/i18n/admin-copy'

export function AdminPage({ title, description, action, children }: {
  title: string; description: string; action?: ReactNode; children: ReactNode
}) {
  return <section className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-7 sm:py-7 lg:px-9 lg:py-8">
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      {action}
    </header>
    {children}
  </section>
}

export function AdminFilter<T extends string>({ value, options, onChange, label }: {
  value: T; options: ReadonlyArray<{ value: T; label: string }>; onChange: (value: T) => void; label?: string
}) {
  const { c: copy } = useAdminCopy()
  return <div role="group" aria-label={label ?? copy("Chuja kwa hali")} className="mb-5 flex flex-wrap gap-1 rounded-xl border border-border bg-muted/60 p-1.5 sm:w-fit">
    {options.map(option => <button type="button" key={option.value} aria-pressed={option.value === value}
      onClick={() => onChange(option.value)}
      className={cn('min-h-11 px-3.5 py-2 text-sm font-semibold rounded-lg whitespace-nowrap motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        option.value === value ? 'bg-card text-foreground shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground')}>
      {option.label}
    </button>)}
  </div>
}

export function AdminListLoading() {
  const { c: copy } = useAdminCopy()
  return <div role="status" aria-label={copy("Inapakia")} className="space-y-3" aria-live="polite">
    {[0,1,2].map(row=><div key={row} className="h-[76px] rounded-xl border border-border bg-muted/50 motion-safe:animate-pulse" />)}
  </div>
}

export function AdminLoadError({ message, retry }: { message: string; retry: () => void }) {
  const { c: copy } = useAdminCopy()
  return <div role="alert" className="my-4 flex flex-wrap items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
    <div className="flex-1"><p className="font-semibold">{copy("Imeshindikana kupakia")}</p><p className="mt-1 text-sm">{message}</p></div>
    <button onClick={retry} type="button" className="btn-secondary min-h-11 gap-2 px-3 text-sm"><RefreshCw className="size-4" aria-hidden /> {copy("Jaribu tena")}</button>
  </div>
}

/**
 * Keep the selected row anchored; put consequential actions in their own
 * focused surface. Escape and Cancel restore focus when the operation isn't busy.
 */
export function AdminConfirm({ open, onClose, onConfirm, title, description, confirmLabel, busy = false, danger = false, disabled = false, children }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string;
  confirmLabel?: string; busy?: boolean; danger?: boolean; disabled?: boolean; children?: ReactNode
}) {
  const { c: copy } = useAdminCopy()
  const opener = useRef<HTMLElement | null>(null)
  return <Dialog open={open} onOpenChange={next => { if (!next && !busy) onClose() }}>
    <DialogContent
      onOpenAutoFocus={() => { opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null }}
      onCloseAutoFocus={event => { event.preventDefault(); opener.current?.focus() }}
      onEscapeKeyDown={event => { if (busy) event.preventDefault() }}
      onPointerDownOutside={event => { if (busy) event.preventDefault() }}
      className="z-[60] max-h-[85dvh] w-[calc(100%_-_2rem)] overflow-auto rounded-2xl bg-card p-5 text-foreground motion-reduce:animate-none sm:max-w-md"
    >
      <div className="pe-6">
        <DialogTitle className="text-xl leading-tight">{title}</DialogTitle>
        <DialogDescription className="mt-2 leading-relaxed">{description}</DialogDescription>
      </div>
      {children}
      <div className="grid grid-cols-2 gap-2 pt-2">
        <button type="button" onClick={onClose} disabled={busy} className="btn-secondary min-h-11 justify-center">{copy("Ghairi")}</button>
        <button type="button" onClick={onConfirm} disabled={busy || disabled} className={cn(danger ? 'btn-danger' : 'btn-primary', 'min-h-11 justify-center gap-2')}>
          {busy && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
          {busy ? copy("Inahifadhi…") : confirmLabel ?? copy("Thibitisha")}
        </button>
      </div>
    </DialogContent>
  </Dialog>
}

/** PostgREST can successfully return zero affected rows after RLS or stale-state checks. */
export function requireAdminUpdate(result: { data: ({ id: string } & Record<string, unknown>) | null; error: { message: string } | null }, expected?: Record<string, unknown>) {
  if (result.error) throw new Error(result.error.message)
  if (!result.data?.id || (expected && Object.entries(expected).some(([key,value])=>result.data?.[key] !== value))) throw new Error('Rekodi haikubadilishwa. Onyesha ukurasa upya na ujaribu tena.')
}
