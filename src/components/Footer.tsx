import { Lock } from 'lucide-react'
import { siteConfig } from '../data/siteConfig'

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#141312] py-6 text-center text-xs text-stone-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
        <span>
          © {new Date().getFullYear()} {siteConfig.brandName}. Tüm hakları saklıdır.
        </span>

        <div className="flex items-center gap-4">
          <span>Karakalem Çalışmalar &amp; El İşi Örme Çantalar</span>
          <a
            href="https://pagescms.org"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-[11px] font-medium text-stone-300 transition-colors hover:border-[#C89B7B] hover:text-white"
          >
            <Lock className="h-3 w-3" />
            Admin Girişi
          </a>
        </div>
      </div>
    </footer>
  )
}
