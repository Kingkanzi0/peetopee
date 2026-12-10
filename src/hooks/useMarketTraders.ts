/**
 * Real traders, read from the escrow contract, with their public card from the server
 * (ID check, @handle, photo, online now). Used by the Market, the trader list and
 * "Send to bank" so all three show the same people.
 */
import { useEffect, useMemo, useState } from 'react'
import { useReadContract, useReadContracts } from 'wagmi'
import type { Abi } from 'viem'
import { apiTraderCards, type TraderCard } from '../auth/ptpApi'
import { ARC_TESTNET_CHAIN_ID, IS_ESCROW_V2, PEETOPEE_ESCROW, type TraderProfile } from '../contracts/peetopee'

// The ABI is imported from JSON, so its types are loose; reads are typed by hand below.
const ESCROW = { address: PEETOPEE_ESCROW.address, abi: PEETOPEE_ESCROW.abi as Abi }

export interface MarketTrader {
  profile: TraderProfile
  card: TraderCard | null
  /** Active, ID-verified and (V2) has the minimum deposit: can take orders. */
  ready: boolean
  online: boolean
}

const CARDS_REFRESH_MS = 60_000

export function useMarketTraders(countryCodes: string[]) {
  const codesKey = countryCodes.join(',')

  const { data: lists, isLoading: loadingLists } = useReadContracts({
    contracts: countryCodes.map(code => ({
      ...ESCROW,
      functionName: 'getTradersByCountry',
      args: [code],
      chainId: ARC_TESTNET_CHAIN_ID,
    })),
    query: { enabled: countryCodes.length > 0, refetchInterval: 60_000 },
  })

  // One trader can be listed under several countries (the contract keeps old ones); read each once.
  const addrs = useMemo(() => {
    const all = new Set<string>()
    for (const r of lists ?? []) for (const a of (r.result as string[] | undefined) ?? []) all.add(a.toLowerCase())
    return [...all].sort()
  }, [lists])
  const addrKey = addrs.join(',')

  const { data: profiles, isLoading: loadingProfiles } = useReadContracts({
    contracts: addrs.map(a => ({
      ...ESCROW,
      functionName: 'getTraderProfile',
      args: [a as `0x${string}`],
      chainId: ARC_TESTNET_CHAIN_ID,
    })),
    query: { enabled: addrs.length > 0, refetchInterval: 60_000 },
  })

  const { data: minBondRaw } = useReadContract({
    ...PEETOPEE_ESCROW, functionName: 'minTraderBond', chainId: ARC_TESTNET_CHAIN_ID, query: { enabled: IS_ESCROW_V2 },
  })
  const minBond = (minBondRaw as bigint | undefined) ?? 0n

  const [loadedCards, setCards] = useState<Record<string, TraderCard> | null>(null)
  const cards = useMemo(() => (addrKey ? loadedCards : {}), [addrKey, loadedCards])
  useEffect(() => {
    if (!addrKey) return
    let alive = true
    const load = () => apiTraderCards(addrKey.split(','))
      .then(c => { if (alive) setCards(c) })
      .catch(() => { if (alive) setCards(prev => prev ?? {}) })
    void load()
    const t = setInterval(load, CARDS_REFRESH_MS)
    return () => { alive = false; clearInterval(t) }
  }, [addrKey])

  const byCountry = useMemo(() => {
    const out: Record<string, MarketTrader[]> = {}
    for (const code of codesKey ? codesKey.split(',') : []) out[code] = []
    for (const r of profiles ?? []) {
      const p = r.result as TraderProfile | undefined
      if (!p || !p.isActive || !(p.countryCode in out)) continue
      const card = cards?.[p.traderAddr.toLowerCase()] ?? null
      const bonded = !IS_ESCROW_V2 || (p.bond ?? 0n) >= minBond
      out[p.countryCode].push({ profile: p, card, ready: !!card?.verified && bonded, online: !!card?.online })
    }
    // Online first, then best rate (more local currency per USDC for the seller).
    for (const list of Object.values(out)) list.sort((a, b) =>
      Number(b.ready) - Number(a.ready) || Number(b.online) - Number(a.online)
      || (b.profile.exchangeRate > a.profile.exchangeRate ? 1 : b.profile.exchangeRate < a.profile.exchangeRate ? -1 : 0))
    return out
  }, [profiles, cards, minBond, codesKey])

  const loading = loadingLists || (addrs.length > 0 && (loadingProfiles || cards === null))
  return { byCountry, loading, minBond }
}

/** "@ada" / "Ada" / "0x12…ab" — whichever is known. */
export function traderName(t: MarketTrader) {
  return t.card?.ptpId ?? t.card?.displayName ?? `${t.profile.traderAddr.slice(0, 6)}…${t.profile.traderAddr.slice(-4)}`
}

export function lastSeenText(card: TraderCard | null) {
  if (!card) return ''
  if (card.online) return 'Online now'
  if (!card.lastSeen) return 'Offline'
  const min = Math.max(1, Math.round((Date.now() - card.lastSeen) / 60_000))
  if (min < 60) return `Seen ${min} min ago`
  const h = Math.round(min / 60)
  return h < 24 ? `Seen ${h}h ago` : `Seen ${Math.round(h / 24)}d ago`
}
