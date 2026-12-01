import { useCallback, useEffect, useState } from 'react'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { GallerySection } from './components/GallerySection'
import { ShopSection } from './components/ShopSection'
import { AboutAndContact } from './components/AboutAndContact'
import { Footer } from './components/Footer'
import { LightboxModal } from './components/LightboxModal'
import { ProductModal } from './components/ProductModal'
import { AdminPanel } from './components/AdminPanel'
import {
  artworks as initialArtworks,
  artworkCategories as initialArtworkCategories,
} from './data/artworks'
import {
  products as initialProducts,
  productCategories as initialProductCategories,
} from './data/products'
import { siteConfig as initialSiteConfig } from './data/siteConfig'
import type { Artwork, BagProduct, SiteConfig } from './types'

export interface StorefrontPayload {
  artworks: Artwork[]
  artworkCategories: string[]
  products: BagProduct[]
  productCategories: string[]
  config: SiteConfig
  previewOverrides?: Record<string, string>
}

export function App() {
  const [artworks, setArtworks] = useState<Artwork[]>(initialArtworks)
  const [artworkCategories, setArtworkCategories] = useState<string[]>(initialArtworkCategories)
  const [products, setProducts] = useState<BagProduct[]>(initialProducts)
  const [productCategories, setProductCategories] = useState<string[]>(initialProductCategories)
  const [config, setConfig] = useState<SiteConfig>(initialSiteConfig)
  const [previewOverrides, setPreviewOverrides] = useState<Record<string, string>>({})

  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<BagProduct | null>(null)
  const [showAdmin, setShowAdmin] = useState<boolean>(
    () => window.location.hash === '#admin'
  )

  useEffect(() => {
    const onHashChange = () => {
      setShowAdmin(window.location.hash === '#admin')
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const handleDataUpdate = useCallback((payload: StorefrontPayload) => {
    setArtworks(payload.artworks)
    setArtworkCategories(
      Array.from(new Set([...payload.artworkCategories, ...payload.artworks.map((a) => a.category)]))
    )
    setProducts(payload.products)
    setProductCategories(
      Array.from(new Set([...payload.productCategories, ...payload.products.map((p) => p.category)]))
    )
    setConfig(payload.config)
    if (payload.previewOverrides) {
      setPreviewOverrides((prev) => ({ ...prev, ...payload.previewOverrides }))
    }
  }, [])

  const openAdmin = () => {
    window.location.hash = '#admin'
    setShowAdmin(true)
    window.scrollTo(0, 0)
  }

  const closeAdmin = () => {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setShowAdmin(false)
  }

  if (showAdmin) {
    return (
      <AdminPanel
        onClose={closeAdmin}
        onDataUpdate={handleDataUpdate}
        previewOverrides={previewOverrides}
      />
    )
  }

  const featuredArtwork =
    artworks.find((a) => /portre|eskiz|natürmort/i.test(a.category)) || artworks[0]
  const secondaryArtwork =
    products.length === 0
      ? artworks.find((a) => a.id !== featuredArtwork?.id)
      : undefined
  const aboutShowcaseImage =
    config.aboutImage || artworks[0]?.image || products[0]?.images?.[0]
  const aboutShowcaseTitle = config.aboutImage
    ? config.aboutTitle
    : artworks[0]?.title || products[0]?.name

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B1A]">
      <Navbar config={config} />
      <main>
        <Hero
          config={config}
          featuredArtwork={featuredArtwork}
          secondaryArtwork={secondaryArtwork}
          featuredProduct={products[0]}
          previewOverrides={previewOverrides}
        />
        <GallerySection
          artworks={artworks}
          categories={artworkCategories}
          config={config}
          previewOverrides={previewOverrides}
          onSelectArtwork={setSelectedArtwork}
        />
        <ShopSection
          products={products}
          categories={productCategories}
          config={config}
          previewOverrides={previewOverrides}
          onSelectProduct={setSelectedProduct}
        />
        <AboutAndContact
          config={config}
          showcaseImage={aboutShowcaseImage}
          showcaseTitle={aboutShowcaseTitle}
          previewOverrides={previewOverrides}
        />
      </main>
      <Footer config={config} onOpenAdmin={openAdmin} />

      <LightboxModal
        artwork={selectedArtwork}
        artworks={artworks}
        config={config}
        previewOverrides={previewOverrides}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={setSelectedArtwork}
      />

      <ProductModal
        product={selectedProduct}
        config={config}
        previewOverrides={previewOverrides}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}

export default App
