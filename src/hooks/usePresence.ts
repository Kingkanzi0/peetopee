/**
 * While a registered trader has Peetopee open, tell the server every minute so sellers
 * see them as "Online now" and "Send to bank" matches them first.
 */
import { useEffect } from 'react'
import { useReadContract } from 'wagmi'
import { apiPresence } from '../auth/ptpApi'
import { ARC_TESTNET_CHAIN_ID, PEETOPEE_ESCROW, type TraderProfile } from '../contracts/peetopee'

const PING_MS = 60_000

export function usePresence(fundsAddress?: string) {
  const { data } = useReadContract({
    ...PEETOPEE_ESCROW,
    functionName: 'getTraderProfile',
    args: fundsAddress ? [fundsAddress as `0x${string}`] : undefined,
    chainId: ARC_TESTNET_CHAIN_ID,
    query: { enabled: !!fundsAddress, refetchInterval: 5 * 60_000 },
  })
  const isTrader = !!(data as TraderProfile | undefined)?.isActive

  useEffect(() => {
    if (!isTrader) return
    const ping = () => { if (document.visibilityState === 'visible') apiPresence().catch(() => { /* try again next minute */ }) }
    ping()
    const t = setInterval(ping, PING_MS)
    document.addEventListener('visibilitychange', ping)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ping) }
  }, [isTrader])

  return isTrader
}
