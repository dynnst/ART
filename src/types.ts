export interface Artwork {
  id: string
  title: string
  category: string
  year: string
  dimensions: string
  medium: string
  paper: string
  price?: number
  image: string
  images?: string[]
  story: string
  availableForCommission?: boolean
}

export function getArtworkImages(artwork: Artwork): string[] {
  if (artwork.images && artwork.images.length > 0) {
    return artwork.images
  }
  return artwork.image ? [artwork.image] : []
}

export type StockStatus = 'Stokta' | 'Sipariş Üzerine' | 'Satıldı'

export interface BagProduct {
  id: string
  name: string
  category: string
  price: number
  status: StockStatus
  material: string
  dimensions: string
  colorNote: string
  care: string
  images: string[]
  description: string
}

export interface SiteConfig {
  brandName: string
  tagline: string
  heroTitle: string
  heroDescription: string
  aboutTitle: string
  aboutParagraphs: string[]
  aboutImage?: string
  showAbout?: boolean
  whatsappNumber: string
  phoneDisplay: string
  instagramHandle: string
  email: string
  location: string
}

