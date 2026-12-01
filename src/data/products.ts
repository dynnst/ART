import productsJson from './products.json'
import type { BagProduct } from '../types'

export const products: BagProduct[] = productsJson.items as BagProduct[]

// Adminin eklediği çanta kategorileri + ürünlerde kullanılan benzersiz kategoriler
export const productCategories: string[] = Array.from(
  new Set([...productsJson.categories, ...products.map((p) => p.category)])
)
