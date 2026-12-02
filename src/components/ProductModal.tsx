import { useEffect, useState } from 'react'
import { X, MessageCircle, CheckCircle2, ShoppingBag } from 'lucide-react'
import { InstagramIcon } from './Icons'
import type { BagProduct, SiteConfig } from '../types'
import { buildWhatsAppLink, assetUrl } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import { formatPrice } from './ShopSection'
import { ZoomableImage } from './ZoomableImage'

interface ProductModalProps {
  product: BagProduct | null
  config: SiteConfig
  previewOverrides?: Record<string, string>
  onClose: () => void
}

export function ProductModal({
  product,
  config,
  previewOverrides,
  onClose,
}: ProductModalProps) {
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    setActiveImage(0)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [product, onClose])

  if (!product) return null

  const currentImg = product.images?.[activeImage] ?? product.images?.[0]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-y-auto rounded-2xl border border-white/10 bg-[#FAF8F5] shadow-2xl md:grid md:grid-cols-12 md:overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="absolute right-3 top-3 z-30 rounded-full bg-white/90 p-2 text-stone-700 shadow-sm hover:bg-white hover:text-black"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Product image */}
        <div className="flex shrink-0 flex-col bg-[#0B0A0A] p-4 md:col-span-6 md:max-h-[92vh]">
          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#0B0A0A]">
            {currentImg ? (
              <ZoomableImage
                src={assetUrl(currentImg, previewOverrides)}
                alt={product.name}
              />
            ) : (
              <ShoppingBag className="h-10 w-10 text-stone-500" />
            )}
          </div>

          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                    activeImage === idx ? 'border-[#8B5E3C]' : 'border-transparent opacity-70'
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
        </div>

        {/* Product info */}
        <div className="flex min-h-0 flex-col justify-between p-6 md:col-span-6 md:max-h-[92vh] md:overflow-y-auto md:p-8">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                {product.status}
              </span>
            </div>

            <h3 className="font-display mt-2 text-3xl font-semibold text-[#1C1B1A]">
              {product.name}
            </h3>

            <div className="mt-3 text-2xl font-bold text-[#1C1B1A]">
              {formatPrice(product.price)}
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-stone-600">
              {product.description}
            </p>

            <dl className="mt-6 space-y-3 border-t border-stone-200 pt-4 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-400">Malzeme</dt>
                <dd className="font-medium text-stone-800">{product.material}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-400">Ölçüler</dt>
                <dd className="font-medium text-stone-800">{product.dimensions}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-400">Renk</dt>
                <dd className="font-medium text-stone-800">{product.colorNote}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-stone-400">Bakım</dt>
                <dd className="text-xs leading-relaxed text-stone-600">{product.care}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex flex-col gap-2.5 border-t border-stone-200 pt-5">
            <a
              href={buildWhatsAppLink(
                `Merhaba, "${product.name}" (${formatPrice(product.price)}) ürününü sipariş vermek istiyorum.`,
                config.whatsappNumber
              )}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent('whatsapp_click', {
                  source: 'product_modal',
                  item_name: product.name,
                  item_category: product.category,
                  price: product.price,
                })
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B1A] px-5 py-3 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp ile Sipariş Ver
            </a>
            <a
              href={`https://instagram.com/${config.instagramHandle}`}
              target="_blank"
              rel="noreferrer"
              onClick={() =>
                trackEvent('instagram_click', {
                  source: 'product_modal',
                  item_name: product.name,
                })
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-medium text-stone-700 transition-colors hover:border-stone-500"
            >
              <InstagramIcon className="h-4 w-4" />
              Instagram üzerinden yaz
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
