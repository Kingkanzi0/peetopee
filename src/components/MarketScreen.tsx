import { useState } from 'react'
import { Search, ChevronRight, Building2, AtSign, Smartphone } from 'lucide-react'
import { COUNTRIES, CountryDef, formatRate } from '../contracts/peetopee'
import { useMarketTraders } from '../hooks/useMarketTraders'

const ALL_CODES = COUNTRIES.map(c => c.code)

interface MarketScreenProps {
  /** Opens the list of real traders in that country. */
  onSelectCountry?: (country: CountryDef) => void
  /** Main actions shown at the top of the home screen. */
  onPayBank?: () => void
  onSendById?: () => void
  /** Airtime, data, electricity, TV from the naira account (shown when it's on). */
  onPayBills?: () => void
}

export function MarketScreen({ onSelectCountry, onPayBank, onSendById, onPayBills }: MarketScreenProps) {
  const [query, setQuery] = useState('')
  const { byCountry, loading } = useMarketTraders(ALL_CODES)

  const filteredCountries = COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(query.toLowerCase()) ||
    c.currency.toLowerCase().includes(query.toLowerCase())
  ).map(c => ({ country: c, ready: (byCountry[c.code] ?? []).filter(t => t.ready) }))
    // Countries where you can trade right now come first.
    .sort((x, y) => Number(y.ready.length > 0) - Number(x.ready.length > 0))

  // Country selection
  return (
    <div className="max-w-lg mx-auto px-4 pt-4 pb-8">
      {(onPayBank || onSendById) && (
        <div className="grid grid-cols-2 gap-3 mb-6">
          {onPayBank && (
            <button onClick={onPayBank}
              className="rounded-2xl p-4 text-left transition-all active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, #0f2557 0%, #1d4ed8 100%)' }}>
              <Building2 className="size-6 text-white mb-3" />
              <div className="text-sm font-bold text-white">Send to bank</div>
              <div className="text-xs text-white/70 mt-0.5">USDC in, naira out — a verified trader pays OPay, UBA, any bank</div>
            </button>
          )}
          {onSendById && (
            <button onClick={onSendById}
              className="rounded-2xl p-4 text-left transition-all active:scale-[0.98]"
              style={{ background: 'var(--surface-strong)', border: '1.5px solid var(--border)' }}>
              <AtSign className="size-6 mb-3" style={{ color: 'var(--accent)' }} />
              <div className="text-sm font-bold" style={{ color: 'var(--ink)' }}>Send to a Peetopee ID</div>
              <div className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>Instant USDC to any @handle</div>
            </button>
          )}
          {!onPayBills && (
            <div className="col-span-2 rounded-2xl px-4 py-3.5 flex items-center gap-3 opacity-70"
              style={{ background: 'var(--surface-muted)', border: '1.5px dashed var(--border)' }}>
              <Smartphone className="size-5 shrink-0" style={{ color: '#d97706' }} />
              <div className="flex-1">
                <div className="text-sm font-bold" style={{ color: 'var(--ink)' }}>Naira account & Pay bills</div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>Coming soon</div>
              </div>
              <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: 'rgba(5,150,105,0.12)', color: '#059669' }}>SOON</span>
            </div>
          )}
          {onPayBills && (
            <button onClick={onPayBills}
              className="col-span-2 rounded-2xl px-4 py-3.5 text-left flex items-center gap-3 transition-all active:scale-[0.98]"
              style={{ background: 'var(--surface-strong)', border: '1.5px solid var(--border)' }}>
              <Smartphone className="size-5 shrink-0" style={{ color: '#d97706' }} />
              <div className="flex-1">
                <div className="text-sm font-bold" style={{ color: 'var(--ink)' }}>Pay bills</div>
                <div className="text-xs" style={{ color: 'var(--muted)' }}>Airtime, data, electricity, TV — from your naira account</div>
              </div>
            </button>
          )}
        </div>
      )}

      <div className="mb-5">
        <h1 className="text-xl font-bold mb-0.5" style={{ color: 'var(--ink)', fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>
          Or sell USDC in a country
        </h1>
        <p className="text-sm" style={{ color: 'var(--muted)' }}>
          Real, ID-verified traders with a deposit locked in escrow. Pick a country to see their rates.
        </p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4" style={{ color: 'var(--subtle)' }} />
        <input
          type="text"
          placeholder="Search country or currency..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          className="w-full rounded-2xl pl-10 pr-4 py-3 text-sm outline-none"
          style={{ background: 'var(--surface-muted)', border: '1.5px solid var(--border)', color: 'var(--ink)', fontSize: 16 }}
        />
      </div>

      <div className="space-y-2">
        {filteredCountries.map(({ country, ready }) => {
          const bestRate = ready.length > 0 ? ready.reduce((m, t) => t.profile.exchangeRate > m ? t.profile.exchangeRate : m, 0n) : null
          const online = ready.filter(t => t.online).length
          return (
            <button
              key={country.code}
              onClick={() => onSelectCountry?.(country)}
              className="w-full rounded-2xl px-4 py-3.5 text-left flex items-center gap-3 transition-all active:scale-[0.99]"
              style={{ background: 'var(--surface-strong)', border: '1.5px solid var(--border)' }}
            >
              <img
                src={`https://flagcdn.com/w40/${country.code.toLowerCase()}.png`}
                srcSet={`https://flagcdn.com/w80/${country.code.toLowerCase()}.png 2x`}
                alt={country.name}
                width={32} height={24}
                className="rounded-sm object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm" style={{ color: 'var(--ink)' }}>{country.name}</div>
                <div className="text-xs mt-0.5 flex items-center gap-2" style={{ color: 'var(--muted)' }}>
                  <span>{country.currency} · {country.currencySymbol}</span>
                  {ready.length > 0 && (
                    <span className="flex items-center gap-1">
                      <span className={`size-1.5 rounded-full inline-block ${online > 0 ? 'bg-green-500' : 'bg-gray-400'}`} />
                      {ready.length} trader{ready.length > 1 ? 's' : ''}{online > 0 ? ` · ${online} online` : ''}
                    </span>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                {bestRate !== null ? (
                  <>
                    <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                      {formatRate(bestRate, country.currency)}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--subtle)' }}>per USDC</div>
                  </>
                ) : (
                  <span className="text-xs" style={{ color: 'var(--subtle)' }}>{loading ? '…' : 'No traders yet'}</span>
                )}
              </div>
              <ChevronRight className="size-4 shrink-0" style={{ color: 'var(--subtle)' }} />
            </button>
          )
        })}
      </div>
    </div>
  )
}
