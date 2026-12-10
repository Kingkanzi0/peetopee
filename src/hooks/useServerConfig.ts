/** Server settings the trading screens need (payment window, name check, alerts). Loaded once. */
import { useEffect, useState } from 'react'
import { apiConfig, type ServerConfig } from '../auth/ptpApi'

let cached: ServerConfig | null = null
let loading: Promise<ServerConfig | null> | null = null

function load() {
  loading ??= apiConfig().then(c => (cached = c)).catch(() => { loading = null; return null })
  return loading
}

export function useServerConfig() {
  const [cfg, setCfg] = useState<ServerConfig | null>(cached)
  useEffect(() => {
    if (cached) return
    let alive = true
    void load().then(c => { if (alive && c) setCfg(c) })
    return () => { alive = false }
  }, [])
  return cfg
}

/** Minutes a trader has to pay after an order is placed. */
export function usePaymentWindowMin() {
  return useServerConfig()?.paymentWindowMin ?? 15
}
