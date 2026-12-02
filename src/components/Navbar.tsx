import { useState } from 'react'
import { Menu, X, MessageCircle } from 'lucide-react'
import { InstagramIcon } from './Icons'
import { buildWhatsAppLink } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import type { SiteConfig } from '../types'

interface NavbarProps {
  config: SiteConfig
  hasShopProducts?: boolean
}

export function Navbar({ config, hasShopProducts = true }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const navLinks = [
    { href: '#karakalem', label: 'Eserler & El İşleri' },
    ...(hasShopProducts ? [{ href: '#cantalar', label: 'Mağaza' }] : []),
    { href: '#onizleme', label: 'Ön İzleme' },
    ...(config.showAbout !== false ? [{ href: '#hakkimda', label: 'Hikâye & Süreç' }] : []),
    { href: '#iletisim', label: 'İletişim' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <a href="#" className="group flex flex-col">
          <span className="font-display text-2xl font-semibold tracking-tight text-[#1C1B1A] sm:text-3xl">
            {config.brandName}
          </span>
          <span className="text-[11px] uppercase tracking-[0.2em] text-stone-500">
            Atölye &amp; Galeri
          </span>
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-stone-700 transition-colors hover:text-[#8B5E3C]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href={`https://instagram.com/${config.instagramHandle}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram"
            onClick={() => trackEvent('instagram_click', { source: 'navbar' })}
            className="rounded-full p-2 text-stone-600 transition-colors hover:bg-stone-200/60 hover:text-[#1C1B1A]"
          >
            <InstagramIcon className="h-4 w-4" />
          </a>
          <a
            href={buildWhatsAppLink(
              'Merhaba, çalışmalarınız ve ürünleriniz hakkında bilgi almak istiyorum.',
              config.whatsappNumber
            )}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackEvent('whatsapp_click', { source: 'navbar' })}
            className="inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-4 py-2 text-xs font-medium tracking-wide text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            İletişim
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Menüyü aç/kapat"
          className="rounded-lg p-2 text-stone-700 hover:bg-stone-200/60 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-stone-200 bg-[#FAF8F5] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-200/50"
              >
                {link.label}
              </a>
            ))}
            <a
              href={buildWhatsAppLink(
                'Merhaba, çalışmalarınız ve ürünleriniz hakkında bilgi almak istiyorum.',
                config.whatsappNumber
              )}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent('whatsapp_click', { source: 'navbar_mobile' })}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#1C1B1A] px-4 py-2.5 text-sm font-medium text-[#FAF8F5]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp ile İletişim
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
