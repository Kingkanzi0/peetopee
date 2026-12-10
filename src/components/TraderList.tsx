import { Star, ShieldCheck, ShieldAlert, ArrowLeft, Zap, BadgePlus } from 'lucide-react'
import { CountryDef, TraderProfile, formatRate, traderRating, IS_ESCROW_V2 } from '../contracts/peetopee'
import { Amount, usdcDecimalsFor } from '../onchain-money'
import { ARC_TESTNET_CHAIN_ID } from '../contracts/peetopee'
import { useMarketTraders, traderName, lastSeenText, type MarketTrader } from '../hooks/useMarketTraders'

interface Props {
  country: CountryDef
  onBack: () => void
  onSelectTrader: (trader: TraderProfile) => void
}

function Avatar({ t }: { t: MarketTrader }) {
  const url = t.card?.avatarUrl
  const letters = (t.card?.ptpId?.slice(1, 3) ?? t.profile.traderAddr.slice(2, 4)).toUpperCase()
  return (
    <div className="relative shrink-0">
      {url
        ? <img src={url} alt="" className="size-10 rounded-xl object-cover" />
        : <div className="flex size-10 items-center justify-center rounded-xl text-white text-sm font-bold" style={{ background: 'var(--accent)' }}>{letters}</div>}
      <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full"
        style={{ background: t.online ? '#16a34a' : '#9ca3af', border: '2px solid var(--surface-strong)' }} />
    </div>
  )
}

function TraderCard({ t, minBond, onSelect }: { t: MarketTrader; minBond: bigint; onSelect: (p: TraderProfile) => void }) {
  const p = t.profile
  const bonded = !IS_ESCROW_V2 || (p.bond ?? 0n) >= minBond
  const verified = !!t.card?.verified
  const rating = traderRating(p)
  const dec = usdcDecimalsFor(ARC_TESTNET_CHAIN_ID)
  const minFmt = Amount.fromRaw(p.minOrderUsdc, dec).toFixed(0)
  const maxFmt = Amount.fromRaw(p.maxOrderUsdc, dec).toFixed(0)

  return (
    <button
      onClick={() => t.ready && onSelect(p)}
      disabled={!t.ready}
      className="w-full rounded-2xl p-4 text-left transition-all hover:scale-[1.01] active:scale-[0.99] disabled:hover:scale-100 disabled:opacity-60"
      style={{ background: 'var(--surface-strong)', border: '1px solid var(--border)' }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar t={t} />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate" style={{ color: 'var(--ink)' }}>{traderName(t)}</div>
            <div className="text-xs mt-0.5" style={{ color: t.online ? '#16a34a' : 'var(--subtle)' }}>{lastSeenText(t.card)}</div>
            <div className="flex items-center gap-1 mt-0.5">
              {verified ? (
                <>
                  <ShieldCheck className="size-3" style={{ color: bonded ? 'var(--success)' : 'var(--subtle)' }} />
                  <span className="text-xs" style={{ color: bonded ? 'var(--success)' : 'var(--subtle)' }}>
                    {bonded
                      ? `ID verified${IS_ESCROW_V2 ? ` · ${(Number(p.bond ?? 0n) / 1e6).toLocaleString()} USDC deposit` : ''}`
                      : "ID verified · no deposit yet, can't trade"}
                  </span>
                </>
              ) : (
                <>
                  <ShieldAlert className="size-3" style={{ color: 'var(--subtle)' }} />
                  <span className="text-xs" style={{ color: 'var(--subtle)' }}>Not ID-verified · can't trade yet</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="display text-base font-bold tabular-nums" style={{ color: 'var(--accent)' }}>{formatRate(p.exchangeRate, p.currencyCode)}</div>
          <div className="text-xs" style={{ color: 'var(--muted)' }}>per USDC</div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(s => (
            <Star key={s} className="size-3" fill={rating >= s ? 'var(--accent)' : 'none'} stroke="var(--accent)" />
          ))}
          <span className="ml-1 text-xs tabular-nums" style={{ color: 'var(--muted)' }}>{rating > 0 ? rating.toFixed(1) : 'New'}</span>
        </div>
        <div className="flex items-center gap-1">
          <Zap className="size-3" style={{ color: 'var(--muted)' }} />
          <span className="text-xs" style={{ color: 'var(--muted)' }}>{p.completedTrades.toString()} trades</span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between rounded-xl px-3 py-2" style={{ background: 'var(--surface-muted)' }}>
        <span className="text-xs" style={{ color: 'var(--subtle)' }}>Limits</span>
        <span className="mono text-xs tabular-nums font-medium" style={{ color: 'var(--ink-2)' }}>${minFmt} – ${maxFmt} USDC</span>
      </div>

      {p.paymentMethods.trim() && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {p.paymentMethods.split(',').map(m => m.trim()).filter(Boolean).map(m => (
            <span key={m} className="rounded-lg px-2 py-0.5 text-xs" style={{ background: 'var(--surface-muted)', color: 'var(--muted)' }}>{m}</span>
          ))}
        </div>
      )}
    </button>
  )
}

export function TraderList({ country, onBack, onSelectTrader }: Props) {
  const { byCountry, loading, minBond } = useMarketTraders([country.code])
  const traders = byCountry[country.code] ?? []

  return (
    <div className="mx-auto max-w-lg px-4 py-4">
      <button onClick={onBack} className="mb-4 flex items-center gap-1.5 text-sm" style={{ color: 'var(--muted)' }}>
        <ArrowLeft className="size-4" />
        Change country
      </button>

      <div className="mb-4 flex items-center gap-2">
        <span className="text-2xl">{country.flag}</span>
        <div>
          <h2 className="display text-xl font-bold" style={{ color: 'var(--ink)' }}>{country.name}</h2>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>Local traders accepting USDC for {country.currency}. Online traders are shown first.</p>
        </div>
      </div>

      {loading && traders.length === 0 && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-28 rounded-2xl animate-pulse" style={{ background: 'var(--surface-muted)' }} />)}
        </div>
      )}

      {!loading && traders.length === 0 && (
        <div className="py-12 text-center rounded-2xl space-y-4" style={{ background: 'var(--surface-muted)' }}>
          <div className="flex justify-center">
            <div className="flex size-14 items-center justify-center rounded-2xl" style={{ background: 'var(--surface-strong)' }}>
              <BadgePlus className="size-7" style={{ color: 'var(--accent)' }} />
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>No active traders in {country.name} yet.</p>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Be the first to offer {country.currency} here and start earning.</p>
          </div>
          <p className="text-xs" style={{ color: 'var(--subtle)' }}>Want to be a trader? Use the Trader tab below.</p>
        </div>
      )}

      <div className="space-y-3">
        {traders.map(t => <TraderCard key={t.profile.traderAddr} t={t} minBond={minBond} onSelect={onSelectTrader} />)}
      </div>
    </div>
  )
}
