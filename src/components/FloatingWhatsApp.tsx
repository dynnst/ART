import { MessageCircle } from 'lucide-react'
import { buildWhatsAppLink } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import type { SiteConfig } from '../types'

interface FloatingWhatsAppProps {
  config: SiteConfig
  hidden?: boolean
}

export function FloatingWhatsApp({ config, hidden = false }: FloatingWhatsAppProps) {
  if (hidden) return null

  return (
    <a
      href={buildWhatsAppLink(
        'Merhaba, çalışmalarınız ve özel siparişler hakkında bilgi almak istiyorum.',
        config.whatsappNumber
      )}
      target="_blank"
      rel="noreferrer"
      aria-label="WhatsApp ile hızlı iletişim"
      onClick={() => trackEvent('whatsapp_click', { source: 'floating_button' })}
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-4 py-3 text-xs font-medium text-[#FAF8F5] shadow-lg ring-1 ring-white/15 transition-all hover:-translate-y-0.5 hover:bg-[#8B5E3C] sm:px-5 sm:text-sm"
    >
      <MessageCircle className="h-4 w-4 text-[#C89B7B]" />
      <span>WhatsApp Sipariş</span>
    </a>
  )
}
