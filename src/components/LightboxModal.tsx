import { useEffect, useState } from 'react'
import {
  X,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { getArtworkImages, type Artwork, type SiteConfig } from '../types'
import { buildWhatsAppLink, assetUrl } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import { formatPrice } from './ShopSection'
import { ZoomableImage } from './ZoomableImage'

interface LightboxModalProps {
  artwork: Artwork | null
  artworks: Artwork[]
  config: SiteConfig
  previewOverrides?: Record<string, string>
  onClose: () => void
  onNavigate: (artwork: Artwork) => void
}

export function LightboxModal({
  artwork,
  artworks,
  config,
  previewOverrides,
  onClose,
  onNavigate,
}: LightboxModalProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [focusMode, setFocusMode] = useState(false)

  useEffect(() => {
    setActiveImageIndex(0)
  }, [artwork?.id])

  useEffect(() => {
    if (!artwork) {
      setFocusMode(false)
    }
  }, [artwork])

  useEffect(() => {
    if (!artwork) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') {
        const idx = artworks.findIndex((a) => a.id === artwork.id)
        const next = artworks[(idx + 1) % artworks.length]
        if (next) onNavigate(next)
      }
      if (e.key === 'ArrowLeft') {
        const idx = artworks.findIndex((a) => a.id === artwork.id)
        const prev = artworks[(idx - 1 + artworks.length) % artworks.length]
        if (prev) onNavigate(prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [artwork, artworks, onClose, onNavigate])

  if (!artwork) return null

  const currentIndex = artworks.findIndex((a) => a.id === artwork.id)
  const prevArt = artworks[(currentIndex - 1 + artworks.length) % artworks.length]
  const nextArt = artworks[(currentIndex + 1) % artworks.length]
  const images = getArtworkImages(artwork)
  const currentImg = images[activeImageIndex] || images[0] || ''

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-y-auto rounded-2xl border border-white/10 bg-[#FAF8F5] shadow-2xl lg:grid lg:grid-cols-12 lg:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="absolute right-3 top-3 z-30 rounded-full bg-white/90 p-2 text-stone-700 shadow-sm transition-colors hover:bg-white hover:text-black"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Image viewport with multi-level zoom & dark gallery backdrop */}
        <div
          className={`relative flex shrink-0 flex-col items-center justify-center overflow-hidden bg-[#0B0A0A] p-4 lg:max-h-[92vh] lg:min-h-[560px] ${
            focusMode ? 'lg:col-span-12' : 'lg:col-span-8'
          }`}
        >
          <button
            type="button"
            onClick={() => setFocusMode((prev) => !prev)}
            title={focusMode ? 'Detayları Göster' : 'Sadece Görsel (Geniş Görünüm)'}
            className="absolute left-3 top-3 z-20 hidden items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-[11px] font-medium text-stone-200 backdrop-blur-md transition-colors hover:bg-black/90 hover:text-white lg:inline-flex"
          >
            {focusMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Detayları Göster
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                Geniş Görünüm
              </>
            )}
          </button>

          <div className="relative flex h-[48vh] w-full items-center justify-center sm:h-[56vh] lg:h-[74vh]">
            <ZoomableImage
              src={assetUrl(currentImg, previewOverrides)}
              alt={artwork.title}
            />
          </div>

          {images.length > 1 && (
            <div className="z-20 mt-3 flex max-w-full gap-2 overflow-x-auto px-2 py-1">
              {images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    activeImageIndex === idx
                      ? 'border-[#C89B7B] opacity-100'
                      : 'border-transparent opacity-60 hover:opacity-90'
                  }`}
                >
                  <img
                    src={assetUrl(img, previewOverrides)}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {artworks.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onNavigate(prevArt)}
                aria-label="Önceki çalışma"
                className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-black/65 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/90"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate(nextArt)}
                aria-label="Sonraki çalışma"
                className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/15 bg-black/65 p-2 text-white backdrop-blur-sm transition-colors hover:bg-black/90"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Artwork details */}
        {!focusMode && (
          <div className="flex min-h-0 flex-col justify-between p-6 lg:col-span-4 lg:max-h-[92vh] lg:overflow-y-auto lg:p-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
              {artwork.category} • {artwork.year}
            </span>
            <h3 className="font-display mt-2 text-3xl font-semibold text-[#1C1B1A]">
              {artwork.title}
            </h3>
            {artwork.price != null && artwork.price > 0 && (
              <div className="mt-2 text-2xl font-bold text-[#1C1B1A]">
                {formatPrice(artwork.price)}
              </div>
            )}
            {artwork.story && (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                {artwork.story}
              </p>
            )}

            <dl className="mt-6 space-y-3 border-t border-stone-200 pt-5 text-sm">
              {artwork.dimensions && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-stone-400">Boyut</dt>
                  <dd className="font-medium text-stone-800">{artwork.dimensions}</dd>
                </div>
              )}
              {artwork.medium && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-stone-400">Teknik / İşçilik</dt>
                  <dd className="font-medium text-stone-800">{artwork.medium}</dd>
                </div>
              )}
              {artwork.paper && (
                <div>
                  <dt className="text-xs uppercase tracking-wider text-stone-400">Malzeme / Zemin</dt>
                  <dd className="font-medium text-stone-800">{artwork.paper}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="mt-8 border-t border-stone-200 pt-5">
            <a
              href={buildWhatsAppLink(
                `Merhaba, "${artwork.title}"${
                  artwork.price != null && artwork.price > 0
                    ? ` (${formatPrice(artwork.price)})`
                    : artwork.dimensions
                      ? ` (${artwork.dimensions})`
                      : ''
                } adlı çalışmanız hakkında bilgi almak istiyorum.`,
                config.whatsappNumber
              )}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent('whatsapp_click', {
                  source: 'lightbox_modal',
                  item_name: artwork.title,
                  item_category: artwork.category,
                  price: artwork.price,
                })
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B1A] px-5 py-3 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C]"
            >
              <MessageCircle className="h-4 w-4" />
              {artwork.price != null && artwork.price > 0
                ? 'WhatsApp ile Satın Al / Sipariş Ver'
                : artwork.availableForCommission
                  ? 'Benzer Çalışma / Özel Sipariş Talep Et'
                  : 'Çalışma Hakkında WhatsApp’tan Sor'}
            </a>
          </div>
        </div>
        )}
      </div>
    </div>
  )
}
