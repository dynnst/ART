import artworksJson from './artworks.json'
import type { Artwork } from '../types'

export const artworks: Artwork[] = artworksJson.items

// Adminin eklediği kategoriler + eserlerde kullanılan benzersiz kategoriler
export const artworkCategories: string[] = Array.from(
  new Set([...artworksJson.categories, ...artworks.map((a) => a.category)])
)
