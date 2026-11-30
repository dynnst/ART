import { siteConfig } from '../data/siteConfig'

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#141312] py-6 text-center text-xs text-stone-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
        <span>
          © {new Date().getFullYear()} {siteConfig.brandName}. Tüm hakları saklıdır.
        </span>
        <span>Karakalem Çalışmalar &amp; El İşi Örme Çantalar</span>
      </div>
    </footer>
  )
}
