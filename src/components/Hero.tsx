import { ArrowDownRight, Palette, ShoppingBag, Sparkles } from 'lucide-react'
import { assetUrl } from '../data/siteConfig'
import { formatPrice } from './ShopSection'
import type { Artwork, BagProduct, SiteConfig } from '../types'

interface HeroProps {
  config: SiteConfig
  featuredArtwork?: Artwork
  secondaryArtwork?: Artwork
  featuredProduct?: BagProduct
  hasShopProducts?: boolean
  previewOverrides?: Record<string, string>
}

export function Hero({
  config,
  featuredArtwork,
  secondaryArtwork,
  featuredProduct,
  hasShopProducts = false,
  previewOverrides,
}: HeroProps) {
  const productImg = featuredProduct?.images?.[0]
  const rightHref = featuredProduct ? '#cantalar' : '#karakalem'
  const rightImg = productImg || secondaryArtwork?.image
  const rightAlt = featuredProduct?.name || secondaryArtwork?.title || 'El işi çalışma'
  const rightTitle = featuredProduct?.name || secondaryArtwork?.title || 'El İşi Ürün'
  const rightSubtitle = featuredProduct
    ? formatPrice(featuredProduct.price)
    : secondaryArtwork?.price != null && secondaryArtwork.price > 0
      ? formatPrice(secondaryArtwork.price)
      : secondaryArtwork?.category || ''

  return (
    <section className="paper-texture relative overflow-hidden border-b border-stone-200/80">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-stone-300/80 bg-white/70 px-3.5 py-1 text-xs font-medium tracking-wide text-stone-700">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8B5E3C]" />
            El Yapımı &amp; Özgün Çalışmalar
          </div>

          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#1C1B1A] sm:text-5xl lg:text-6xl">
            {config.heroTitle}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
            {config.heroDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#karakalem"
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-6 py-3 text-sm font-medium text-[#FAF8F5] transition-all hover:bg-[#8B5E3C]"
            >
              <Palette className="h-4 w-4" />
              Eserleri İncele
              <ArrowDownRight className="h-4 w-4" />
            </a>
            {hasShopProducts ? (
              <a
                href="#cantalar"
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-medium text-[#1C1B1A] transition-all hover:border-[#8B5E3C] hover:text-[#8B5E3C]"
              >
                <ShoppingBag className="h-4 w-4" />
                Mağaza Ürünlerini Keşfet
              </a>
            ) : (
              <a
                href="#onizleme"
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-medium text-[#1C1B1A] transition-all hover:border-[#8B5E3C] hover:text-[#8B5E3C]"
              >
                <Sparkles className="h-4 w-4 text-[#8B5E3C]" />
                Fotoğrafını Önizle
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <a
            href="#karakalem"
            className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-[#F5F2EC]">
              {featuredArtwork?.image ? (
                <img
                  src={assetUrl(featuredArtwork.image, previewOverrides)}
                  alt={featuredArtwork.title}
                  className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <Palette className="h-8 w-8 text-stone-300" />
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 px-1 pb-1">
              <span className="font-display truncate text-lg font-medium text-[#1C1B1A]">
                {featuredArtwork ? featuredArtwork.title : 'Karakalem & Sergi'}
              </span>
              <span className="shrink-0 text-xs font-medium text-[#8B5E3C]">
                {featuredArtwork?.price != null && featuredArtwork.price > 0
                  ? formatPrice(featuredArtwork.price)
                  : featuredArtwork
                    ? featuredArtwork.category
                    : 'Sergi & Arşiv'}
              </span>
            </div>
          </a>

          <a
            href={rightHref}
            className="group relative mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-[#F5F2EC]">
              {rightImg ? (
                <img
                  src={assetUrl(rightImg, previewOverrides)}
                  alt={rightAlt}
                  className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <ShoppingBag className="h-8 w-8 text-stone-300" />
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 px-1 pb-1">
              <span className="font-display truncate text-lg font-medium text-[#1C1B1A]">
                {rightTitle}
              </span>
              {rightSubtitle && (
                <span className="shrink-0 text-xs font-medium text-[#8B5E3C]">
                  {rightSubtitle}
                </span>
              )}
            </div>
          </a>
        </div>
      </div>
    </section>
  )
}
