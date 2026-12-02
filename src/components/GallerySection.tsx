import { useEffect, useState } from 'react'
import { Eye, Images, MessageCircle, Search, ZoomIn } from 'lucide-react'
import { assetUrl, buildWhatsAppLink } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import { formatPrice } from './ShopSection'
import { getArtworkImages, type Artwork, type SiteConfig } from '../types'

interface GallerySectionProps {
  artworks: Artwork[]
  categories: string[]
  config: SiteConfig
  previewOverrides?: Record<string, string>
  onSelectArtwork: (artwork: Artwork) => void
}

export function GallerySection({
  artworks,
  categories: rawCategories,
  config,
  previewOverrides,
  onSelectArtwork,
}: GallerySectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Tümü')
  const [searchQuery, setSearchQuery] = useState('')

  const categories = ['Tümü', ...rawCategories]

  useEffect(() => {
    if (activeCategory !== 'Tümü' && !rawCategories.includes(activeCategory)) {
      setActiveCategory('Tümü')
    }
  }, [activeCategory, rawCategories])

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase('tr-TR')
  const filtered = artworks.filter((item) => {
    const matchesCat = activeCategory === 'Tümü' || item.category === activeCategory
    if (!matchesCat) return false
    if (!normalizedQuery) return true
    const haystack = [item.title, item.category, item.medium, item.paper, item.story]
      .join(' ')
      .toLocaleLowerCase('tr-TR')
    return haystack.includes(normalizedQuery)
  })

  return (
    <section id="karakalem" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
            01 / Dijital Sergi &amp; Atölye
          </span>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C1B1A] sm:text-4xl">
            Karakalem &amp; El Sanatları
          </h2>
          <p className="mt-2 max-w-xl text-sm text-stone-600 sm:text-base">
            Her esere tıklayarak dokuyu %400’e kadar yakınlaştırabilir, ölçülere ve sipariş seçeneklerine ulaşabilirsiniz.
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 lg:items-end">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Eser, teknik veya kategori ara..."
              className="w-full rounded-full border border-stone-300 bg-white py-2 pl-9 pr-4 text-xs text-stone-800 placeholder:text-stone-400 focus:border-[#8B5E3C] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const isActive = activeCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat)
                    trackEvent('filter_category', { section: 'gallery', category: cat })
                  }}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all sm:text-sm ${
                    isActive
                      ? 'bg-[#1C1B1A] text-[#FAF8F5]'
                      : 'border border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
            <span className="ml-1 text-xs text-stone-500">({filtered.length})</span>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white/60 p-10 text-center text-sm text-stone-500">
          Bu kategoride henüz çalışma bulunmuyor.
        </div>
      ) : (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((art) => {
            const artImages = getArtworkImages(art)
            const coverImage = artImages[0] || ''
            const hasPrice = art.price != null && art.price > 0
            return (
              <article
                key={art.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectArtwork(art)}
                  className="flex w-full flex-1 cursor-pointer flex-col text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5E3C]"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F5F2EC]">
                    <img
                      src={assetUrl(coverImage, previewOverrides)}
                      alt={art.title}
                      loading="lazy"
                      className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    {art.availableForCommission && (
                      <span className="absolute left-3 top-3 rounded-full border border-stone-200/90 bg-white/90 px-2.5 py-0.5 text-[10px] font-medium text-stone-700 backdrop-blur-sm">
                        Özel Sipariş
                      </span>
                    )}
                    {artImages.length > 1 && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                        <Images className="h-3 w-3" />
                        {artImages.length}
                      </span>
                    )}
                    <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/55 via-black/10 to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <div className="flex w-full items-center justify-between text-white">
                        <span className="text-xs font-medium">{art.dimensions}</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs backdrop-blur-sm">
                          <ZoomIn className="h-3.5 w-3.5" />
                          İncele
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-[#8B5E3C]">
                        {art.category}
                      </span>
                      <span className="text-xs text-stone-400">{art.year}</span>
                    </div>
                    <div className="mt-1 flex items-start justify-between gap-2">
                      <h3 className="font-display line-clamp-2 text-xl font-semibold text-[#1C1B1A]">
                        {art.title}
                      </h3>
                      {hasPrice && (
                        <span className="shrink-0 rounded-lg bg-[#FAF8F5] px-2 py-0.5 text-sm font-semibold text-[#1C1B1A]">
                          {formatPrice(art.price!)}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600">
                      {art.medium}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 border-t border-stone-100 px-4 py-3">
                  <button
                    type="button"
                    onClick={() => onSelectArtwork(art)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#1C1B1A] hover:text-[#1C1B1A]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Detaylar
                  </button>
                  <a
                    href={buildWhatsAppLink(
                      hasPrice
                        ? `Merhaba, "${art.title}" (${formatPrice(art.price!)}) çalışmasını satın almak istiyorum.`
                        : `Merhaba, "${art.title}" çalışması hakkında bilgi almak istiyorum.`,
                      config.whatsappNumber
                    )}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() =>
                      trackEvent('whatsapp_click', {
                        source: 'gallery_card',
                        item_name: art.title,
                        item_category: art.category,
                        price: art.price,
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1C1B1A] px-3 py-2 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    {hasPrice ? 'Satın Al' : 'Bilgi Al'}
                  </a>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
