import { useEffect, useState } from 'react'
import { ShoppingBag, MessageCircle, Eye, Images } from 'lucide-react'
import { buildWhatsAppLink, assetUrl } from '../data/siteConfig'
import { trackEvent } from '../utils/analytics'
import type { BagProduct, SiteConfig, StockStatus } from '../types'

interface ShopSectionProps {
  products: BagProduct[]
  categories: string[]
  config: SiteConfig
  previewOverrides?: Record<string, string>
  onSelectProduct: (product: BagProduct) => void
}

const statusFilters: ('Tümü' | StockStatus)[] = ['Tümü', 'Stokta', 'Sipariş Üzerine', 'Satıldı']

const statusBadgeStyle: Record<StockStatus, string> = {
  Stokta: 'bg-emerald-900/10 text-emerald-900 border-emerald-900/20',
  'Sipariş Üzerine': 'bg-amber-900/10 text-amber-900 border-amber-900/20',
  Satıldı: 'bg-stone-200 text-stone-600 border-stone-300',
}

export function formatPrice(price: number): string {
  return `${price.toLocaleString('tr-TR')} ₺`
}

export function ShopSection({
  products,
  categories: rawCategories,
  config,
  previewOverrides,
  onSelectProduct,
}: ShopSectionProps) {
  const [filter, setFilter] = useState<'Tümü' | StockStatus>('Tümü')
  const [activeCategory, setActiveCategory] = useState<string>('Tümü')

  const categories = ['Tümü', ...rawCategories]

  useEffect(() => {
    if (activeCategory !== 'Tümü' && !rawCategories.includes(activeCategory)) {
      setActiveCategory('Tümü')
    }
  }, [activeCategory, rawCategories])

  if (products.length === 0) {
    return null
  }

  const filtered = products.filter((item) => {
    const matchStatus = filter === 'Tümü' || item.status === filter
    const matchCategory = activeCategory === 'Tümü' || item.category === activeCategory
    return matchStatus && matchCategory
  })

  return (
    <section
      id="cantalar"
      className="border-y border-stone-200/80 bg-[#F3EFE9]/60 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
              02 / El İşi Koleksiyon
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C1B1A] sm:text-4xl">
              El Örmesi Çantalar
            </h2>
            <p className="mt-2 max-w-xl text-sm text-stone-600 sm:text-base">
              Tamamı elde örülen, sınırlı sayıda üretilen çantalar. Stoktaki ürünler hemen kargolanır; sipariş üzerine olanlar istediğiniz renkte hazırlanabilir.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 md:items-end">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const isActive = activeCategory === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-[#8B5E3C] text-white'
                        : 'border border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {cat}
                  </button>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((st) => {
                const isActive = filter === st
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilter(st)}
                    className={`rounded-full px-3.5 py-1 text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-[#1C1B1A] text-[#FAF8F5]'
                        : 'border border-stone-300 bg-white text-stone-600 hover:border-stone-400'
                    }`}
                  >
                    {st}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white/60 p-10 text-center text-sm text-stone-500">
            Seçili filtreye uygun ürün bulunmuyor.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((product) => {
              const coverImg = product.images?.[0]
              return (
                <article
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="relative aspect-[4/4] w-full cursor-pointer overflow-hidden bg-[#F5F2EC] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5E3C]"
                  >
                    {coverImg ? (
                      <img
                        src={assetUrl(coverImg, previewOverrides)}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ShoppingBag className="h-8 w-8 text-stone-300" />
                      </div>
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full border px-3 py-1 text-[11px] font-medium backdrop-blur-sm ${
                        statusBadgeStyle[product.status]
                      }`}
                    >
                      {product.status}
                    </span>
                    {product.images.length > 1 && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                        <Images className="h-3 w-3" />
                        {product.images.length}
                      </span>
                    )}
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                            {product.category}
                          </span>
                          <h3 className="font-display mt-0.5 text-xl font-semibold text-[#1C1B1A]">
                            <button
                              type="button"
                              onClick={() => onSelectProduct(product)}
                              className="cursor-pointer text-left hover:text-[#8B5E3C]"
                            >
                              {product.name}
                            </button>
                          </h3>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#FAF8F5] px-2.5 py-1 text-base font-semibold text-[#1C1B1A]">
                          {formatPrice(product.price)}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-stone-600">
                        {product.description}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-2 border-t border-stone-100 pt-4">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-stone-300 px-3 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#1C1B1A] hover:text-[#1C1B1A]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detaylar
                      </button>
                      <a
                        href={buildWhatsAppLink(
                          `Merhaba, "${product.name}" (${formatPrice(product.price)}) ürününü sipariş vermek istiyorum.`,
                          config.whatsappNumber
                        )}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() =>
                          trackEvent('whatsapp_click', {
                            source: 'shop_card',
                            item_name: product.name,
                            item_category: product.category,
                            price: product.price,
                          })
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1C1B1A] px-3 py-2 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Sipariş Ver
                      </a>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C]">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-display text-xl font-semibold text-[#1C1B1A]">
                Özel Renk veya Ölçü mü İstiyorsunuz?
              </h4>
              <p className="text-xs text-stone-600 sm:text-sm">
                Sevdiğiniz bir çanta modelini istediğiniz ip rengi ve askı boyuyla size özel örebilirim.
              </p>
            </div>
          </div>
          <a
            href={buildWhatsAppLink(
              'Merhaba, özel renk/ölçü örme çanta siparişi hakkında görüşmek istiyorum.',
              config.whatsappNumber
            )}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 rounded-full bg-[#8B5E3C] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#734C30]"
          >
            Özel Sipariş Sor
          </a>
        </div>
      </div>
    </section>
  )
}
