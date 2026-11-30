import { useState } from 'react'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { GallerySection } from './components/GallerySection'
import { ShopSection } from './components/ShopSection'
import { AboutAndContact } from './components/AboutAndContact'
import { Footer } from './components/Footer'
import { LightboxModal } from './components/LightboxModal'
import { ProductModal } from './components/ProductModal'
import { artworks } from './data/artworks'
import type { Artwork, BagProduct } from './types'

export function App() {
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null)
  const [selectedProduct, setSelectedProduct] = useState<BagProduct | null>(null)

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B1A]">
      <Navbar />
      <main>
        <Hero />
        <GallerySection onSelectArtwork={setSelectedArtwork} />
        <ShopSection onSelectProduct={setSelectedProduct} />
        <AboutAndContact />
      </main>
      <Footer />

      <LightboxModal
        artwork={selectedArtwork}
        artworks={artworks}
        onClose={() => setSelectedArtwork(null)}
        onNavigate={setSelectedArtwork}
      />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  )
}

export default App
