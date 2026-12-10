/**
 * Notifications — in-app toasts plus phone/desktop notifications.
 *
 * System notifications go through the service worker (public/sw.js) because
 * Android Chrome doesn't allow `new Notification()` from a page. Alerts when the
 * app is closed (new orders, chat, trade updates) come by Web Push: the browser's
 * push subscription is registered with the server (`/push/subscribe`).
 */
import { toast } from 'sonner'
import { apiPushKey, apiPushSubscribe, getSessionToken } from '../auth/ptpApi'

const PREF_KEY = 'ptp_notify_enabled'
let swReg: Promise<ServiceWorkerRegistration | null> | null = null

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export type NotifyStatus = 'on' | 'off' | 'blocked' | 'unsupported'

export function notifyStatus(): NotifyStatus {
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  if (Notification.permission !== 'granted') return 'off'
  try { return localStorage.getItem(PREF_KEY) === '0' ? 'off' : 'on' } catch { return 'on' }
}

function registerSw(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null)
  swReg ??= navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null)
  return swReg
}

/** Ask for permission (must be called from a tap) and switch notifications on. */
export async function enableNotifications(): Promise<NotifyStatus> {
  if (!notificationsSupported()) return 'unsupported'
  const result = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
  if (result !== 'granted') return result === 'denied' ? 'blocked' : 'off'
  try { localStorage.setItem(PREF_KEY, '1') } catch { /* ignore */ }
  await registerSw()
  void subscribePush()
  return 'on'
}

function urlB64ToBytes(b64: string) {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, c => c.charCodeAt(0))
}

/**
 * Register this browser for alerts while Peetopee is closed. Safe to call often:
 * the browser keeps one subscription and the server keeps one row per subscription.
 */
export async function subscribePush(): Promise<boolean> {
  try {
    if (notifyStatus() !== 'on' || !getSessionToken() || !('PushManager' in window)) return false
    const reg = await registerSw()
    if (!reg) return false
    const key = await apiPushKey()
    if (!key) return false
    let sub = await reg.pushManager.getSubscription()
    // A subscription made with an older server key can't receive our pushes.
    const current = sub?.options.applicationServerKey
    if (sub && current && btoa(String.fromCharCode(...new Uint8Array(current))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') !== key) {
      await sub.unsubscribe()
      sub = null
    }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(key) })
    await apiPushSubscribe(sub.toJSON())
    return true
  } catch {
    return false
  }
}

export function disableNotifications() {
  try { localStorage.setItem(PREF_KEY, '0') } catch { /* ignore */ }
}

/** Register the service worker on start if notifications are already allowed. */
export function initNotifications() {
  if (notifyStatus() === 'on') { void registerSw(); void subscribePush() }
}

/** In-app toast always; a system notification too when switched on. */
export async function notify(title: string, body: string, tag: string) {
  toast(title, { description: body })
  if (notifyStatus() !== 'on') return
  const options = { body, tag, icon: '/icon-192.png', badge: '/icon-192.png' }
  try {
    const reg = await registerSw()
    if (reg) { await reg.showNotification(title, options); return }
    new Notification(title, options)
  } catch { /* the toast already showed it */ }
}
