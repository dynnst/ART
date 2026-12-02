declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

/**
 * Sends a Google Analytics 4 event, skipping admin sessions.
 */
export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean | undefined>
): void {
  if (typeof window === 'undefined') return
  if (window.location.hash === '#admin') return
  if (typeof window.gtag !== 'function') return

  const cleanParams: Record<string, string | number | boolean> = {}
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value
      }
    }
  }

  window.gtag('event', eventName, cleanParams)
}
