'use client'

import { riderCopy, riderT, payoutName, riderErrorKey, riderTransaction } from '@/i18n/rider-copy'

import { useEffect, useMemo, useState, useRef } from 'react'
import { Wallet as WalletIcon, TrendingUp, ArrowUpRight, ArrowDownRight, Clock, Banknote, ChevronRight } from 'lucide-react'
import { useUser } from '@/hooks/useUser'
import { createClient } from '@/lib/supabase/client'
import { PageLoader, EmptyState } from '@/components/ui'
import { formatTZS, formatDate } from '@/utils'
import toast from 'react-hot-toast'
import { useLangStore } from '@/store'

interface Transaction {
  id: string
  type: 'earning' | 'withdrawal' | 'bonus'
  amount: number
  description: string
  created_at: string
  delivery_id?: string
}

interface WithdrawalRequest {
  id: string
  amount: number
  status: 'pending' | 'approved' | 'rejected'
  method: string
  account_number: string
  created_at: string
}

export default function RiderWalletPage() {
  const supabase = useMemo(() => createClient(), [])
  const { profile, loading: userLoading } = useUser()
  const lang = useLangStore((s) => s.lang)
  const [balance, setBalance] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([])
  const [payoutMethod, setPayoutMethod] = useState('')
  const [payoutAccountNumber, setPayoutAccountNumber] = useState('')
  const [loading, setLoading] = useState(true)
  const [historyWarning,setHistoryWarning]=useState(false)
  const [loadError, setLoadError] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [showWithdrawForm, setShowWithdrawForm] = useState(false)
  const withdrawRequest = useRef<{amount:number;id:string}|null>(null)

  useEffect(() => {
    if (!profile) return
    async function load() {
      setLoading(true)
      setLoadError(false)
      try {
      const [profileRes, transRes, withdrawalRes] = await Promise.all([
        supabase.from('rider_profiles').select('wallet_balance, payout_method, payout_account_number').eq('id', profile!.id).single(),
        supabase.from('rider_transactions').select('*').eq('rider_id', profile!.id).order('created_at', { ascending: false }).limit(100),
        supabase.from('rider_withdrawals').select('*').eq('rider_id', profile!.id).order('created_at', { ascending: false }).limit(20),
      ])
      if (profileRes.error || transRes.error || withdrawalRes.error || !profileRes.data) { setLoadError(true); setLoading(false); return }
      if (profileRes.data) {
        setBalance(profileRes.data.wallet_balance || 0)
        setPayoutMethod(profileRes.data.payout_method || '')
        setPayoutAccountNumber(profileRes.data.payout_account_number || '')
      }
      setTransactions((transRes.data ?? []) as Transaction[])
      setWithdrawals((withdrawalRes.data ?? []) as WithdrawalRequest[])
      } catch { setLoadError(true) } finally { setLoading(false) }
    }
    load()
  }, [profile, supabase])

  const stats = useMemo(() => {
    const earned = transactions.filter(txn => txn.type === 'earning').reduce((s, txn) => s + txn.amount, 0)
    const withdrawn = transactions.filter(txn => txn.type === 'withdrawal').reduce((s, txn) => s + Math.abs(txn.amount), 0)
    const pending = withdrawals.filter(w => w.status === 'pending').reduce((s, w) => s + w.amount, 0)
    return { earned, withdrawn, pending }
  }, [transactions, withdrawals])

  async function handleWithdraw() {
    const amount = Number(withdrawAmount)
    if (!Number.isInteger(amount) || amount < 1000 || amount > balance) {
      toast.error(riderCopy(lang,'Invalid amount or insufficient balance'))
      return
    }
    if (withdrawing) return
    const storageKey = 'wallet-request-' + profile?.id
    try {
      if (!withdrawRequest.current) { const saved = sessionStorage.getItem(storageKey); if (saved) withdrawRequest.current = JSON.parse(saved) }
    } catch { /* session storage may be blocked */ }
    if (!withdrawRequest.current || withdrawRequest.current.amount !== amount) {
      withdrawRequest.current = {amount,id:crypto.randomUUID()}
      try { sessionStorage.setItem(storageKey, JSON.stringify(withdrawRequest.current)) } catch {}
    }
    setWithdrawing(true)
    try {
      // The server takes the money out of the balance and records the
      // request. Doing it from here left the balance untouched, so the
      // same money could be asked for again and again.
      const res = await fetch('/api/rider/wallet/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount, request_id: withdrawRequest.current.id,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(riderCopy(lang,riderErrorKey(res.status,json.error,'Could not submit withdrawal request')))
        return
      }
      withdrawRequest.current = null
      try { sessionStorage.removeItem(storageKey) } catch {}
      if (typeof json.balance === 'number') setBalance(json.balance)
      toast.success(riderCopy(lang,'Withdrawal request submitted'))
      setWithdrawAmount('')
      setShowWithdrawForm(false)
      try {
      const [{ data: txns,error:txnError }, { data,error:withdrawalError }] = await Promise.all([
        supabase.from('rider_transactions').select('*').eq('rider_id', profile!.id).order('created_at', { ascending: false }).limit(50),
        supabase.from('rider_withdrawals').select('*').eq('rider_id', profile!.id).order('created_at', { ascending: false }).limit(20),
      ])
      if(txnError||withdrawalError) setHistoryWarning(true)
      else {setHistoryWarning(false);setTransactions((txns ?? []) as Transaction[]);setWithdrawals((data ?? []) as WithdrawalRequest[])}
      } catch { setHistoryWarning(true) }
    } catch {
      toast.error(riderCopy(lang,'Could not submit withdrawal request'))
    } finally {
      setWithdrawing(false)
    }
  }

  if (userLoading || loading) return <PageLoader />
  if (loadError) return <div role="alert" className="p-6 text-white"><p>{riderCopy(lang,'Unable to load wallet.')}</p><button className="mt-4 py-3 px-5 bg-white text-black rounded-xl" onClick={() => window.location.reload()}>{riderT('retry',lang)}</button></div>

  return (
    <div className="min-h-screen bg-black">
      <header className="sticky top-0 z-40 bg-black/80 backdrop-blur-xl border-b border-neutral-800">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <h1 className="font-display font-black text-2xl text-white">{riderT('riderWallet',lang)}</h1>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-4 space-y-4">
        {historyWarning && <p role="status" className="text-sm p-3 bg-neutral-800 text-amber-300 rounded-xl">{riderCopy(lang,'Withdrawal was submitted, but history could not refresh.')}</p>}
        <div className="bg-neutral-900 border border-neutral-700 rounded-2xl p-6 text-white">
          <p className="text-sm text-white/70 mb-1">{riderT('walletBalance',lang)}</p>
          <p className="font-display font-black text-4xl mb-4">{formatTZS(balance,lang)}</p>
          <button onClick={() => setShowWithdrawForm(!showWithdrawForm)} aria-expanded={showWithdrawForm} disabled={balance < 1000 || !payoutAccountNumber} className="bg-white text-black hover:bg-neutral-200 rounded-xl py-2.5 px-4 text-sm font-semibold flex items-center gap-2 transition-colors">
            <ArrowUpRight className="w-4 h-4" /> {riderT('withdraw',lang)}
          </button>
        </div>

        {showWithdrawForm && (
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <h3 className="font-semibold text-white mb-3">{riderT('withdraw',lang)}</h3>
            <p className="text-sm text-neutral-300 mb-3">{riderT('withdraw',lang)} · {payoutName(payoutMethod)} · •••• {payoutAccountNumber.slice(-4)}</p>
            <div className="flex gap-2">
              <input
                type="number" aria-label={riderCopy(lang,'Amount (TZS)')} inputMode="numeric" step={1}
                value={withdrawAmount}
                onChange={e => setWithdrawAmount(e.target.value)}
                placeholder={riderCopy(lang,'Amount (TZS)')}
                className="bg-neutral-800 border border-neutral-700 rounded-xl px-4 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-brand-500 flex-1 min-w-0"
                min={1000}
                max={balance}
              />
              <button onClick={handleWithdraw} disabled={withdrawing || !withdrawAmount} className="bg-white text-black font-semibold px-6 py-3 rounded-full text-sm hover:bg-neutral-200 transition-colors disabled:opacity-60">
                {riderCopy(lang,withdrawing ? 'Submitting…' : 'Submit')}
              </button>
            </div>
            <p className="text-xs text-neutral-500 mt-2">{riderCopy(lang,'Minimum amount is TZS 1,000')}</p>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-xs text-neutral-500">{riderT('totalEarnings',lang)}</span>
            </div>
            <p className="font-display font-bold text-lg text-white">{formatTZS(stats.earned,lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <ArrowUpRight className="w-4 h-4 text-brand-400" />
              <span className="text-xs text-neutral-500">{riderT('withdrawn',lang)}</span>
            </div>
            <p className="font-display font-bold text-lg text-white">{formatTZS(stats.withdrawn,lang)}</p>
          </div>
          <div className="bg-neutral-900 rounded-2xl border border-neutral-800 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span className="text-xs text-neutral-500">{riderT('pending',lang)}</span>
            </div>
            <p className="font-display font-bold text-lg text-white">{formatTZS(stats.pending,lang)}</p>
          </div>
        </div>

        {withdrawals.length > 0 && (
          <div>
            <h2 className="font-semibold text-white mb-3">{riderT('withdrawalRequests',lang)}</h2>
            <div className="space-y-2">
              {withdrawals.map(w => (
                <div key={w.id} className="bg-neutral-900 rounded-xl border border-neutral-800 p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-white">{formatTZS(w.amount,lang)}</p>
                    <p className="text-xs text-neutral-500">{formatDate(w.created_at,lang)}</p>
                  </div>
                  <span className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full ${
                    w.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400'
                    : w.status === 'rejected' ? 'bg-red-500/20 text-red-400'
                    : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {riderCopy(lang,w.status === 'approved' ? 'Approved' : w.status === 'rejected' ? 'Rejected' : 'Pending')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="font-semibold text-white mb-3">{riderT('transactionHistory',lang)}</h2>
          {transactions.length === 0 ? (
            <EmptyState icon={<Banknote className="w-10 h-10" />} title={riderCopy(lang,'No transactions')} description={riderCopy(lang,'Your earnings will appear here')} />
          ) : (
            <div className="space-y-1">
              {transactions.map(tr => (
                <div key={tr.id} className="flex items-center gap-3 py-3 border-b border-neutral-800 last:border-0">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                    tr.type === 'earning' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {tr.type === 'earning' ? <ArrowDownRight className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white truncate" title={tr.description}>{riderTransaction(lang,tr.type,tr.description)}</p>
                    <p className="text-xs text-neutral-500">{formatDate(tr.created_at,lang)}</p>
                  </div>
                  <span className={`font-display font-bold text-sm ${tr.type === 'earning' ? 'text-emerald-400' : 'text-neutral-400'}`}>
                    {tr.type === 'earning' ? '+' : '-'}{formatTZS(Math.abs(tr.amount),lang)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

