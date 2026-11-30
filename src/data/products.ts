import type { BagProduct } from '../types'

// Yeni el işi ürün / örme çanta eklemek için:
// 1. Ürün fotoğrafını public/images/ klasörüne koyun.
// 2. Aşağıdaki listeye yeni bir obje ekleyin.
export const products: BagProduct[] = [
  {
    id: 'bag-1',
    name: 'Doğal Rafya Tote Çanta',
    category: 'Omuz & Plaj Çantası',
    price: 1450,
    status: 'Stokta',
    material: '%100 Doğal kâğıt rafya ip, pamuklu iç astar',
    dimensions: '38 × 34 × 12 cm (Askı boyu: 28 cm)',
    colorNote: 'Ham Bej / Doğal Saman',
    care: 'Nemli bezle silerek temizleyiniz, doğrudan güneş altında kurutmayınız.',
    images: ['/images/bag-raffia.jpg'],
    description:
      'Günlük kullanım ve yaz kombinleri için hafif ama formunu koruyan sıkı örgü tekniğiyle elde örüldü. İçerisinde küçük eşyalar için cepli pamuk astar bulunur.',
  },
  {
    id: 'bag-2',
    name: 'Kiremit Makrome Omuz Çantası',
    category: 'Omuz Çantası',
    price: 1280,
    status: 'Stokta',
    material: '3 mm taranmış pamuk makrome ipi, doğal ahşap halka',
    dimensions: '28 × 24 × 8 cm',
    colorNote: 'Sıcak Kiremit / Terracotta',
    care: 'Elde soğuk suda nazikçe yıkayıp sererek kurutunuz.',
    images: ['/images/bag-terracotta.jpg'],
    description:
      'Kalın dokulu pamuk ipi ve el yapımı ahşap halka detayıyla dört mevsim kullanılabilen, bohem ve zarif tasarımlı omuz çantası.',
  },
  {
    id: 'bag-3',
    name: 'Kömür & Krem Damalı Çapraz Çanta',
    category: 'Çapraz Çanta',
    price: 1150,
    status: 'Sipariş Üzerine',
    material: 'Merserize koton ip, el örmesi burgu askı, mıknatıslı çıtçıt',
    dimensions: '22 × 18 × 7 cm (Askı: 110 cm)',
    colorNote: 'Kömür Siyahı & Krem (İsteğe göre renk değişebilir)',
    care: '30°C hassas yıkama veya elde yıkama önerilir.',
    images: ['/images/bag-charcoal.jpg'],
    description:
      'Modern damalı deseniyle öne çıkan kompakt çapraz çanta. Sipariş üzerine 5–7 iş günü içinde istediğiniz renk kombinasyonuyla hazırlanır.',
  },
]
