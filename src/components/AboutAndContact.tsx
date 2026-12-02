import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Eye, Mail, MapPin, MessageCircle, Send, Phone, Shuffle } from 'lucide-react'
import { InstagramIcon } from './Icons'
import { buildWhatsAppLink, assetUrl } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import { formatPrice } from './ShopSection'
import { getArtworkImages, type Artwork, type BagProduct, type SiteConfig } from '../types'

interface AboutAndContactProps {
  config: SiteConfig
  artworks: Artwork[]
  products: BagProduct[]
  previewOverrides?: Record<string, string>
  onSelectArtwork: (artwork: Artwork) => void
  onSelectProduct: (product: BagProduct) => void
}

type ShowcaseCandidate =
  | {
      key: string
      kind: 'artwork'
      item: Artwork
      title: string
      category: string
      image: string
      text: string
      price?: number
    }
  | {
      key: string
      kind: 'product'
      item: BagProduct
      title: string
      category: string
      image: string
      text: string
      price?: number
    }

export function AboutAndContact({
  config,
  artworks,
  products,
  previewOverrides,
  onSelectArtwork,
  onSelectProduct,
}: AboutAndContactProps) {
  const [name, setName] = useState('')
  const [topic, setTopic] = useState('Özel Karakalem Portre')
  const [note, setNote] = useState('')

  const candidates = useMemo<ShowcaseCandidate[]>(() => {
    const all: ShowcaseCandidate[] = [
      ...artworks.map((art): ShowcaseCandidate => ({
        key: `art:${art.id}`,
        kind: 'artwork',
        item: art,
        title: art.title,
        category: art.category,
        image: getArtworkImages(art)[0] || '',
        text: art.story?.trim() || [art.medium, art.paper, art.dimensions].filter(Boolean).join(' • '),
        price: art.price,
      })),
      ...products.map((prod): ShowcaseCandidate => ({
        key: `prod:${prod.id}`,
        kind: 'product',
        item: prod,
        title: prod.name,
        category: prod.category,
        image: prod.images?.[0] || '',
        text:
          prod.description?.trim() ||
          [prod.material, prod.colorNote, prod.dimensions].filter(Boolean).join(' • '),
        price: prod.price,
      })),
    ].filter((c) => Boolean(c.image))

    const withStory = all.filter((c) => {
      if (c.kind === 'artwork') return Boolean(c.item.story?.trim())
      return Boolean(c.item.description?.trim())
    })

    return withStory.length > 0 ? withStory : all
  }, [artworks, products])

  const [selectedKey, setSelectedKey] = useState<string>(() => {
    if (candidates.length === 0) return ''
    return candidates[Math.floor(Math.random() * candidates.length)].key
  })

  useEffect(() => {
    if (candidates.length === 0) {
      setSelectedKey('')
      return
    }
    if (!candidates.some((c) => c.key === selectedKey)) {
      setSelectedKey(candidates[Math.floor(Math.random() * candidates.length)].key)
    }
  }, [candidates, selectedKey])

  const featured = candidates.find((c) => c.key === selectedKey) || candidates[0]

  const pickAnother = () => {
    if (candidates.length <= 1) return
    const others = candidates.filter((c) => c.key !== featured?.key)
    const next = others[Math.floor(Math.random() * others.length)]
    if (next) setSelectedKey(next.key)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    trackEvent('whatsapp_click', { source: 'contact_form', item_category: topic })
    const text = `Merhaba, ben ${name || 'ziyaretçi'}. Konu: ${topic}. ${note}`
    window.open(
      buildWhatsAppLink(text, config.whatsappNumber),
      '_blank',
      'noopener,noreferrer'
    )
  }

  const showAbout = config.showAbout !== false

  return (
    <>
      {showAbout && (
        <section id="hakkimda" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            {featured ? (
              <>
                <div className="lg:col-span-5">
                  <button
                    type="button"
                    onClick={() =>
                      featured.kind === 'artwork'
                        ? onSelectArtwork(featured.item)
                        : onSelectProduct(featured.item)
                    }
                    className="group block w-full overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm transition-transform duration-300 hover:-translate-y-1"
                  >
                    <img
                      src={assetUrl(featured.image, previewOverrides)}
                      alt={featured.title}
                      className="aspect-[4/4] w-full rounded-xl bg-[#F5F2EC] object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>
                </div>

                <div className="lg:col-span-7">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
                    03 / Hikâye &amp; Süreç • {featured.category}
                  </span>
                  <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1C1B1A] sm:text-4xl">
                      {featured.title}
                    </h2>
                    {featured.price != null && featured.price > 0 && (
                      <span className="rounded-xl bg-[#F3EFE9] px-3 py-1 text-lg font-semibold text-[#1C1B1A]">
                        {formatPrice(featured.price)}
                      </span>
                    )}
                  </div>

                  {featured.text && (
                    <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-stone-600 sm:text-base">
                      {featured.text}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        featured.kind === 'artwork'
                          ? onSelectArtwork(featured.item)
                          : onSelectProduct(featured.item)
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-5 py-2.5 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C] sm:text-sm"
                    >
                      <Eye className="h-4 w-4" />
                      Ürünü İncele
                    </button>
                    {candidates.length > 1 && (
                      <button
                        type="button"
                        onClick={pickAnother}
                        className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-[#8B5E3C] hover:text-[#8B5E3C] sm:text-sm"
                      >
                        <Shuffle className="h-3.5 w-3.5" />
                        Başka Çalışma Göster
                      </button>
                    )}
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
              </>
            ) : (
              <div className="mx-auto max-w-3xl lg:col-span-12">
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
              </div>
            )}
          </div>
        </section>
      )}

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
                onClick={() => trackEvent('instagram_click', { source: 'contact_section' })}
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
