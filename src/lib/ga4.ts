import { isAnalyticsPermitted, onAnalyticsStop } from './analytics'

const GA4_ID = 'G-FDE9P268SZ'

type AnalyticsWindow = Window & {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  __ascGa4Loaded?: boolean
  [key: string]: unknown
}

let stopRegistered = false

function disable() {
  if (typeof window === 'undefined') return
  ;(window as unknown as AnalyticsWindow)[`ga-disable-${GA4_ID}`] = true
}

export function initializeGa4(
  checkPermitted: () => boolean = isAnalyticsPermitted,
  registerStop: (cb: () => void) => void = onAnalyticsStop,
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false
  if (!stopRegistered) {
    stopRegistered = true
    registerStop(disable)
  }
  const win = window as unknown as AnalyticsWindow
  if (!checkPermitted() || navigator.webdriver === true) {
    disable()
    return false
  }
  if (win.__ascGa4Loaded) return true
  win.__ascGa4Loaded = true
  win[`ga-disable-${GA4_ID}`] = false

  win.dataLayer = win.dataLayer || []
  win.gtag =
    win.gtag ||
    function gtag() {
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer?.push(arguments)
    }
  win.gtag('js', new Date())
  win.gtag('config', GA4_ID, {
    page_location: `${window.location.origin}/`,
  })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`
  document.head.appendChild(script)
  return true
}
