'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Package, MapPin, CreditCard, CheckCircle, Loader2, Phone } from 'lucide-react'
import { useCartStore, useLangStore, selectCartSubtotal } from '@/store'
import { PAYMENT_METHODS, toPaymentProvider } from '@/utils'
import { formatTZS } from '@/utils'
import { t, type Language } from '@/i18n/translations'
import type { DeliveryZone } from '@/types'
import toast from 'react-hot-toast'
import { PaymentStepperCompact } from '@/components/checkout/PaymentStepper'
import { DeliveryZoneAutoDetect } from '@/components/checkout/DeliveryZoneAutoDetect'
import { getDefaultDeliveryZones } from '@/lib/deliveryZones'
import { PremiumCard } from '@/components/ui/PremiumCard'
import { PremiumCardHeader } from '@/components/ui/PremiumCard'
import { GlassInput, GlassSelect } from '@/components/ui/GlassInput'
import { PremiumButton } from '@/components/ui/PremiumButton'

function makeSchema(lang: Language) {
  return z.object({
    delivery_name: z.string().min(2, t('nameRequired', lang)),
    delivery_phone: z.string().min(10, t('phoneRequired', lang)),
    delivery_zone: z.string().min(1, t('selectZoneRequired', lang)),
    delivery_address: z.string().min(5, t('addressRequired', lang)),
    payment_method: z.string().min(1, t('paymentMethodRequired', lang)),
    payment_reference: z.string().optional(),
    notes: z.string().optional(),
  })
}

type FormData = z.infer<ReturnType<typeof makeSchema>>

type CheckoutStep = 'delivery' | 'payment' | 'confirm'

export default function CheckoutPage() {
  const router = useRouter()
  const { lang } = useLangStore()
  const items = useCartStore((s) => s.items)
  const clearCart = useCartStore((s) => s.clearCart)
  const removeItem = useCartStore((s) => s.removeItem)
  const updateQuantity = useCartStore((s) => s.updateQuantity)
  const subtotal = useCartStore(selectCartSubtotal)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<string | null>(null)

  const [step, setStep] = useState<CheckoutStep>('delivery')
  const [orderId, setOrderId] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed' | null>(null)

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(makeSchema(lang)),
    defaultValues: { payment_method: 'cod' },
  })

  const selectedZone = watch('delivery_zone') as string
  const paymentMethod = watch('payment_method') as string
  const fallbackZones = getDefaultDeliveryZones()
  const deliveryFee = selectedZone ? fallbackZones.find((z) => z.zone === selectedZone)?.fee ?? 0 : 0
  const total = subtotal + deliveryFee

  const pollPaymentStatusRef = useRef<((orderId: string) => Promise<void>) | null>(null)

  const pollPaymentStatus = useCallback(async (orderId: string) => {
    if (!polling) return
    try {
      const res = await fetch(`/api/orders/${orderId}`)
      const json = await res.json()
      if (json.data?.payment_confirmed) {
        setPaymentStatus('success')
        setStep('confirm')
        setPolling(false)
        setSuccess(orderId)
        toast.success(t('paymentConfirmed', lang) ?? 'Malipo yamehakikishwa!')
      } else if (json.data?.status === 'cancelled') {
        setPaymentStatus('failed')
        setStep('payment')
        setPolling(false)
        toast.error(t('paymentCancelled', lang) ?? 'Malipo yamekataliwa.')
      } else {
        setTimeout(() => pollPaymentStatusRef.current?.(orderId), 5000)
      }
    } catch {
      setTimeout(() => pollPaymentStatusRef.current?.(orderId), 10000)
    }
  }, [polling, lang])

  useEffect(() => {
    pollPaymentStatusRef.current = pollPaymentStatus
  }, [pollPaymentStatus])

  const formatPhone = (value: string) => {
    let v = value.replace(/\D/g, '')
    if (v.startsWith('0')) v = '255' + v.slice(1)
    if (!v.startsWith('255')) v = '255' + v
    return v
  }

  const onSubmit = useCallback(
    async (data: FormData) => {
      if (items.length === 0) return
      setSubmitting(true)
      try {
        const orderPayload = {
          items: items.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
          delivery_zone: data.delivery_zone,
          delivery_address: data.delivery_address,
          delivery_name: data.delivery_name,
          delivery_phone: formatPhone(data.delivery_phone),
          payment_method: data.payment_method,
          payment_reference: data.payment_reference || null,
          notes: data.notes || null,
        }

        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload),
        })
        const json = await res.json()

        if (!res.ok) {
          toast.error(`${t('error', lang)}: ${json.error ?? 'Unknown'}`)
          setSubmitting(false)
          return
        }

        const order = json.data
        setOrderId(order.id)
        setSubmitting(false)

        const provider = toPaymentProvider(data.payment_method)

        if (provider === 'cash_on_delivery') {
          setStep('confirm')
          setPaymentStatus('success')
          setPolling(false)
          setSuccess(order.id)
          clearCart()
          return
        }

        setStep('payment')
        setPaymentStatus('pending')
        setPolling(true)

        const payRes = await fetch('/api/payments/mobile-money', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: order.id,
            phone_number: data.delivery_phone,
            provider,
          }),
        })
        const payJson = await payRes.json()

        if (payRes.ok && payJson.checkout_url) {
          window.location.href = payJson.checkout_url
          return
        }
        if (payRes.ok && payJson.reference) {
          pollPaymentStatus(order.id)
          return
        }

        toast.error(t('paymentInitError', lang))
        setStep('delivery')
        setPolling(false)
      } catch {
        toast.error(t('networkError', lang))
        setStep('delivery')
        setPolling(false)
        setSubmitting(false)
      }
    },
    [items, lang, clearCart, pollPaymentStatus, t]
  )

  if (success && step === 'confirm') {
    return (
      <div className="page-container py-16 text-center">
        <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
        <h1 className="font-display font-black text-2xl text-ink-900 mb-2">
          {t('orderPlaced', lang) ?? 'Order Placed'} 🎉
        </h1>
        <p className="text-ink-500 text-sm mb-8">
          {paymentStatus === 'success'
            ? lang === 'sw'
              ? 'Agizo lako limepokea na malipo yamehakikishwa.'
              : 'Your order has been received and payment confirmed.'
            : lang === 'sw'
            ? 'Asante kwa agizo lako. Tutakupigia simu kuthibitisha malipo.'
            : 'Thanks for your order. We will call to confirm payment.'}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row justify-center">
          <PremiumButton
            variant="primary"
            fullWidth={false}
            size="lg"
            onClick={() => router.push(`/orders/${success}`)}
          >
            {t('trackOrder', lang) ?? 'Track Order'}
          </PremiumButton>
          <PremiumButton
            variant="secondary"
            fullWidth={false}
            size="lg"
            onClick={() => router.push('/')}
          >
            {t('continueShopping', lang) ?? 'Continue Shopping'}
          </PremiumButton>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="page-container py-16 text-center">
        <Package className="w-12 h-12 text-ink-300 mx-auto mb-4" />
        <h2 className="font-semibold text-ink-700 mb-2">
          {t('emptyCart', lang) ?? 'Your cart is empty'}
        </h2>
        <PremiumButton variant="primary" size="lg" onClick={() => router.push('/')}>
          {t('startShopping', lang) ?? 'Start Shopping'}
        </PremiumButton>
      </div>
    )
  }

  return (
    <main className="pb-24 sm:pb-8 min-h-screen">
      <div className="page-container py-4 sm:py-6">
        <h1 className="font-display font-black text-2xl text-ink-900 mb-6">
          {t('checkout', lang) ?? 'Checkout'}
        </h1>

        <div className="mb-8">
          <PaymentStepperCompact
            currentStep={
              step === 'delivery'
                ? 'payment'
                : step === 'payment' && paymentStatus === 'pending'
                ? 'processing'
                : step === 'confirm'
                ? 'confirmed'
                : ('payment' as const)
            }
            lang={lang}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            {step === 'delivery' && (
              <PremiumCard padding="md" hover={false}>
                <PremiumCardHeader
                  title={t('deliveryDetails', lang) ?? 'Delivery Details'}
                  subtitle={t('deliverySubtitle', lang) ?? 'Tell us where to deliver your order'}
                />
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <GlassInput
                      label={t('fullName', lang) ?? 'Full Name'}
                      error={errors.delivery_name?.message}
                      leftIcon={<Phone className="w-4 h-4" />}
                      {...register('delivery_name')}
                      placeholder={t('yourName', lang) ?? 'John Doe'}
                      required
                    />
                    <GlassInput
                      label={t('phone', lang) ?? 'Phone'}
                      error={errors.delivery_phone?.message}
                      leftIcon={<Phone className="w-4 h-4" />}
                      {...register('delivery_phone')}
                      placeholder="255777000000"
                      inputMode="tel"
                      required
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-white/80 mb-0">
                        {t('selectZone', lang) ?? 'Delivery Zone'}
                      </label>
                      <DeliveryZoneAutoDetect
                        currentZone={selectedZone}
                        onDetected={(zone) =>
                          setValue('delivery_zone', zone, { shouldValidate: true })
                        }
                      />
                    </div>
                    <GlassSelect
                      label=""
                      error={errors.delivery_zone?.message}
                      {...register('delivery_zone')}
                      required
                    >
                      <option value="">{t('chooseZone', lang) ?? 'Choose a zone'}</option>
                      {fallbackZones.map((zone) => (
                        <option key={zone.zone} value={zone.zone}>
                          {lang === 'sw' ? zone.name_sw : zone.name_en} — {formatTZS(zone.fee, lang)} ({zone.estimated_days} {t('days', lang)})
                        </option>
                      ))}
                    </GlassSelect>
                    {errors.delivery_zone && (
                      <p className="mt-1 text-xs text-rose-200">{errors.delivery_zone.message}</p>
                    )}
                  </div>
                  <GlassInput
                    label={t('deliveryAddress', lang) ?? 'Delivery Address'}
                    error={errors.delivery_address?.message}
                    {...register('delivery_address')}
                    placeholder={t('addressPlaceholder', lang) ?? 'Street, building, area'}
                    required
                  />
                  <PremiumButton
                    type="submit"
                    variant="primary"
                    fullWidth
                    size="lg"
                    loading={submitting && step === 'delivery'}
                    disabled={submitting}
                  >
                    {t('continueToPayment', lang) ?? 'Continue to Payment'}
                  </PremiumButton>
                </form>
              </PremiumCard>
            )}

            {step === 'payment' && (
              <PremiumCard padding="md" hover={false}>
                <PremiumCardHeader
                  title={t('paymentMethod', lang) ?? 'Payment Method'}
                  subtitle={t('paymentSubtitle', lang) ?? 'Choose how you would like to pay'}
                />
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    {PAYMENT_METHODS.map((pm) => {
                      const current = paymentMethod === pm.id
                      return (
                        <label
                          key={pm.id}
                          className={
                            current
                              ? 'flex items-center gap-2 p-3 rounded-xl border-2 border-brand-500 bg-brand-50 dark:bg-brand-500/10 cursor-pointer transition-colors'
                              : 'flex items-center gap-2 p-3 rounded-xl border-2 border-white/20 bg-white/5 hover:bg-white/10 dark:hover:bg-white/10 cursor-pointer transition-colors'
                          }
                        >
                          <input
                            {...register('payment_method')}
                            type="radio"
                            value={pm.id}
                            className="sr-only"
                            required
                          />
                          <span className="text-lg">{pm.icon}</span>
                          <span className="font-semibold text-sm text-white">
                            {pm.label}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  <GlassInput
                    label={t('paymentReference', lang) ?? 'Payment Reference (MPESA code)'}
                    hint={t('paymentReferenceHint', lang) ?? 'Enter the reference code you received'}
                    {...register('payment_reference')}
                    placeholder={t('paymentReferencePlaceholder', lang)}
                    leftIcon={<Phone className="w-4 h-4" />}
                  />
                  <GlassInput
                    label={t('additionalNotes', lang) ?? 'Additional Notes'}
                    hint={t('notesHint', lang) ?? 'Any special delivery instructions?'}
                    {...register('notes')}
                    placeholder={t('notesPlaceholder', lang)}
                  />
                  <PremiumButton
                    type="submit"
                    variant="primary"
                    fullWidth
                    size="lg"
                    loading={submitting && step === 'payment'}
                    disabled={submitting || polling}
                  >
                    {paymentStatus === 'pending' && polling
                      ? t('confirmingPayment', lang) ?? 'Confirming payment…'
                      : t('placeOrder', lang) ?? 'Place Order'}
                  </PremiumButton>
                  <p className="text-xs text-ink-400 text-center mt-3">
                    {t('callToConfirmPayment', lang) ?? 'We will call to confirm your payment.'}
                  </p>
                </form>
              </PremiumCard>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <PremiumCard padding="sm" hover={false}>
                <PremiumCardHeader
                  title={t('orderSummary', lang) ?? 'Order Summary'}
                  className="mb-4"
                />
                <div className="space-y-3 text-sm mb-6">
                  <div className="flex justify-between text-ink-400">
                    <span>{t('items', lang) ?? 'Items'}</span>
                    <span>{items.reduce((s, i) => s + i.quantity, 0)}</span>
                  </div>
                  {items.map(({ product, quantity }) => (
                    <div key={product.id} className="flex items-center justify-between gap-3 mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-ink-700 dark:text-ink-300 truncate">
                          {product.name}
                        </p>
                        <p className="text-[10px] text-ink-500 dark:text-ink-500">
                          {quantity} × {formatTZS(product.price)}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-ink-700 dark:text-ink-300">
                        {formatTZS(product.price * quantity)}
                      </span>
                    </div>
                  ))}
                  <div className="border-t border-white/20 pt-3 mt-3">
                    <div className="flex justify-between text-ink-700 dark:text-ink-300 mb-1">
                      <span>{t('subtotal', lang) ?? 'Subtotal'}</span>
                      <span>{formatTZS(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-ink-700 dark:text-ink-300 mb-1">
                      <span>{t('deliveryFee', lang) ?? 'Delivery Fee'}</span>
                      <span>{deliveryFee > 0 ? formatTZS(deliveryFee) : '—'}</span>
                    </div>
                    <div className="flex justify-between font-bold text-base text-ink-900 dark:text-white pt-2 border-t border-white/10">
                      <span>{t('total', lang) ?? 'Total'}</span>
                      <span>{formatTZS(total)}</span>
                    </div>
                  </div>
                </div>
                <PremiumButton
                  onClick={() => {
                    if (step === 'delivery') setStep('payment')
                  }}
                  variant="primary"
                  fullWidth
                  size="lg"
                  disabled={step === 'delivery' && submitting}
                >
                  {step === 'delivery'
                    ? t('continueToPayment', lang) ?? 'Continue to Payment'
                    : t('reviewOrder', lang) ?? 'Review Order'}
                </PremiumButton>
                {step === 'confirm' && (
                  <p className="text-xs text-ink-500 mt-3 text-center">
                    {t('placeOrderToConfirm', lang) ?? 'Review your order before confirming payment.'}
                  </p>
                )}
              </PremiumCard>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/20 bg-ink-950/90 backdrop-blur-2xl p-4 safe-bottom">
        <PremiumCard padding="none" hover={false} className="border-none bg-transparent shadow-none">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-ink-400">{t('total', lang) ?? 'Total'}</span>
              <span className="font-bold text-white">{formatTZS(total)}</span>
            </div>
            <PremiumButton
              onClick={() => {
                if (step === 'delivery') setStep('payment')
              }}
              variant="primary"
              fullWidth
              size="lg"
            >
              {step === 'delivery'
                ? t('continueToPayment', lang) ?? 'Continue to Payment'
                : t('reviewOrder', lang) ?? 'Review Order'}
            </PremiumButton>
          </div>
        </PremiumCard>
      </div>
    </main>
  )
}
