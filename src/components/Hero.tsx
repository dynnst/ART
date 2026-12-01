import { ArrowDownRight, Palette, ShoppingBag } from 'lucide-react'
import { siteConfig, assetUrl } from '../data/siteConfig'

export function Hero() {
  return (
    <section className="paper-texture relative overflow-hidden border-b border-stone-200/80">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-stone-300/80 bg-white/70 px-3.5 py-1 text-xs font-medium tracking-wide text-stone-700">
            <span className="h-1.5 w-1.5 rounded-full bg-[#8B5E3C]" />
            El Yapımı &amp; Özgün Çalışmalar
          </div>

          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight text-[#1C1B1A] sm:text-5xl lg:text-6xl">
            {siteConfig.heroTitle}
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-stone-600 sm:text-lg">
            {siteConfig.heroDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#karakalem"
              className="inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-6 py-3 text-sm font-medium text-[#FAF8F5] transition-all hover:bg-[#8B5E3C]"
            >
              <Palette className="h-4 w-4" />
              Karakalem Galerisi
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href="#cantalar"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-6 py-3 text-sm font-medium text-[#1C1B1A] transition-all hover:border-[#8B5E3C] hover:text-[#8B5E3C]"
            >
              <ShoppingBag className="h-4 w-4" />
              Örme Çantaları Keşfet
            </a>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:col-span-6">
          <a
            href="#karakalem"
            className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-stone-100">
              <img
                src={assetUrl('/images/drawing-portrait.jpg')}
                alt="Karakalem portre çalışması"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between px-1 pb-1">
              <span className="font-display text-lg font-medium text-[#1C1B1A]">Karakalem</span>
              <span className="text-xs text-stone-500">Sergi &amp; Arşiv</span>
            </div>
          </a>

          <a
            href="#cantalar"
            className="group relative mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-sm transition-transform duration-300 hover:-translate-y-1"
          >
            <div className="aspect-[3/4] overflow-hidden rounded-xl bg-stone-100">
              <img
                src={assetUrl('/images/bag-raffia.jpg')}
                alt="El örmesi rafya çanta"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between px-1 pb-1">
              <span className="font-display text-lg font-medium text-[#1C1B1A]">Örme Çanta</span>
              <span className="text-xs font-medium text-[#8B5E3C]">1.450 ₺</span>
            </div>
          </a>
        </div>
      </div>
    </section>
  )
}
