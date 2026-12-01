import configData from './siteConfig.json'
import type { SiteConfig } from '../types'

export const siteConfig: SiteConfig = configData

export function buildWhatsAppLink(
  message: string,
  whatsappNumber: string = siteConfig.whatsappNumber
): string {
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
}

export function assetUrl(path: string, previewOverrides?: Record<string, string>): string {
  if (!path) return path
  if (previewOverrides && previewOverrides[path]) return previewOverrides[path]
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('blob:') ||
    path.startsWith('data:')
  ) {
    return path
  }
  const clean = path.startsWith('/') ? path.slice(1) : path
  return `${import.meta.env.BASE_URL}${clean}`
}
