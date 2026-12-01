import { useState, type FormEvent } from 'react'
import { Mail, MapPin, MessageCircle, Send, Phone, Palette } from 'lucide-react'
import { InstagramIcon } from './Icons'
import { buildWhatsAppLink, assetUrl } from '../data/siteConfig'
import type { SiteConfig } from '../types'

interface AboutAndContactProps {
  config: SiteConfig
  showcaseImage?: string
  showcaseTitle?: string
  previewOverrides?: Record<string, string>
}

export function AboutAndContact({
  config,
  showcaseImage,
  showcaseTitle,
  previewOverrides,
}: AboutAndContactProps) {
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('Özel Karakalem Portre')
  const [note, setNote] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const text = `Merhaba, ben ${name || 'ziyaretçi'}. Konu: ${topic}. ${note}`
    window.open(
      buildWhatsAppLink(text, config.whatsappNumber),
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (
    <>
      <section id="hakkimda" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm">
              {showcaseImage ? (
                <img
                  src={assetUrl(showcaseImage, previewOverrides)}
                  alt={showcaseTitle || 'Atölye çalışması'}
                  className="aspect-[4/4] w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex aspect-[4/4] w-full flex-col items-center justify-center rounded-xl bg-stone-100 p-8 text-center">
                  <Palette className="h-10 w-10 text-[#8B5E3C]/60" />
                  <p className="font-display mt-3 text-xl font-medium text-stone-700">
                    {config.brandName}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">{config.tagline}</p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
              03 / Hikâye &amp; Süreç
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C1B1A] sm:text-4xl">
              {config.aboutTitle}
            </h2>
            <div className="mt-5 space-y-4 text-sm leading-relaxed text-stone-600 sm:text-base">
              {config.aboutParagraphs
                .filter((p) => p.trim())
                .map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-stone-200 pt-6">
              <div>
                <div className="font-display text-2xl font-semibold text-[#1C1B1A]">%100</div>
                <div className="text-xs text-stone-500">El Emeği Üretim</div>
              </div>
              <div>
                <div className="font-display text-2xl font-semibold text-[#1C1B1A]">Özgün</div>
                <div className="text-xs text-stone-500">Kişiye Özel Tasarım</div>
              </div>
              <div>
                <div className="font-display text-2xl font-semibold text-[#1C1B1A]">Zanaat</div>
                <div className="text-xs text-stone-500">Karakalem, Oya &amp; Örgü</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="iletisim"
        className="border-t border-stone-200/80 bg-[#1C1B1A] py-16 text-[#FAF8F5] md:py-24"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C89B7B]">
              04 / İletişim &amp; Özel Sipariş
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold sm:text-4xl">
              Birlikte Üretelim
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-300">
              Özel portre siparişi, beğendiğiniz bir karakalem çalışma veya istediğiniz renkte örme çanta için mesaj gönderebilirsiniz.
            </p>

            <div className="mt-8 space-y-4 text-sm text-stone-300">
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-[#C89B7B]" />
                <span>{config.location}</span>
              </div>
              <a
                href={`tel:+${config.whatsappNumber}`}
                className="flex items-center gap-3 hover:text-white"
              >
                <Phone className="h-4 w-4 text-[#C89B7B]" />
                <span>{config.phoneDisplay}</span>
              </a>
              <a
                href={`mailto:${config.email}`}
                className="flex items-center gap-3 hover:text-white"
              >
                <Mail className="h-4 w-4 text-[#C89B7B]" />
                <span>{config.email}</span>
              </a>
              <a
                href={`https://instagram.com/${config.instagramHandle}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 hover:text-white"
              >
                <InstagramIcon className="h-4 w-4 text-[#C89B7B]" />
                <span>@{config.instagramHandle}</span>
              </a>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm lg:col-span-7 lg:p-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  Adınız Soyadınız
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Örn. Ayşe Yılmaz"
                  className="w-full rounded-xl border border-white/15 bg-black/25 px-4 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#C89B7B] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-300">
                  Konu
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#252321] px-4 py-2.5 text-sm text-white focus:border-[#C89B7B] focus:outline-none"
                >
                  <option value="Özel Karakalem Portre">Özel Karakalem Portre</option>
                  <option value="Örme Çanta Siparişi">Örme Çanta Siparişi</option>
                  <option value="Mevcut Eser Hakkında Bilgi">Mevcut Eser Hakkında Bilgi</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-medium text-stone-300">
                Mesajınız / İstediğiniz Detaylar
              </label>
              <textarea
                rows={4}
                required
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Boyut, renk tercihi veya teslimat zamanı gibi detayları paylaşabilirsiniz..."
                className="w-full rounded-xl border border-white/15 bg-black/25 px-4 py-2.5 text-sm text-white placeholder:text-stone-500 focus:border-[#C89B7B] focus:outline-none"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-400">
                <MessageCircle className="h-3.5 w-3.5" />
                Form doğrudan WhatsApp mesajı olarak açılır.
              </span>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-[#C89B7B] px-6 py-2.5 text-sm font-medium text-[#1C1B1A] transition-colors hover:bg-[#d8af91]"
              >
                <Send className="h-4 w-4" />
                Mesaj Gönder
              </button>
            </div>
          </form>
        </div>
      </section>
    </>
  )
}
