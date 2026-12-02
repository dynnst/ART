export interface AiProductSuggestion {
  title: string
  category: string
  dimensions: string
  medium: string
  material: string
  story: string
  care?: string
  colorNote?: string
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode(...slice)
  }
  return btoa(binary)
}

async function resolveImageAsBase64(
  source: File | string
): Promise<{ data: string; mimeType: string }> {
  if (typeof source !== 'string') {
    const buffer = await source.arrayBuffer()
    return {
      data: arrayBufferToBase64(buffer),
      mimeType: source.type || 'image/jpeg',
    }
  }

  const res = await fetch(source)
  if (!res.ok) {
    throw new Error('Görsel okunamadı; lütfen fotoğrafı tekrar seçin.')
  }
  const blob = await res.blob()
  const buffer = await blob.arrayBuffer()
  return {
    data: arrayBufferToBase64(buffer),
    mimeType: blob.type || 'image/jpeg',
  }
}

const suggestionSchema = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Çalışma veya ürün için çekici, SEO uyumlu Türkçe başlık.',
    },
    category: {
      type: 'string',
      description: 'Verilen mevcut kategorilerden en uygun olanı.',
    },
    dimensions: {
      type: 'string',
      description: 'Tahmini veya standart ölçü önerisi (örn. 35 × 50 cm veya 100 × 100 cm).',
    },
    medium: {
      type: 'string',
      description: 'Yapım tekniği ve el işçiliği detayı (Türkçe).',
    },
    material: {
      type: 'string',
      description: 'Kullanılan kâğıt, ahşap, ip, kumaş veya çerçeve malzemesi (Türkçe).',
    },
    story: {
      type: 'string',
      description:
        'Müşteriyi satın almaya veya özel sipariş vermeye teşvik eden, samimi ve profesyonel 2 kısa paragraflık Türkçe açıklama.',
    },
    colorNote: {
      type: 'string',
      description: 'Ürün renk ve ton bilgisi (Türkçe).',
    },
    care: {
      type: 'string',
      description: 'Bakım veya koruma önerisi (Türkçe).',
    },
  },
  required: ['title', 'category', 'dimensions', 'medium', 'material', 'story'],
}

/**
 * Analyzes an artwork or handmade product image using Gemini 3.8 Flash
 * and generates structured Turkish catalog fields for AdminPanel.
 */
export async function generateCatalogDetailsFromImage(params: {
  apiKey: string
  imageSource: File | string
  categories: string[]
  mode: 'artwork' | 'product'
}): Promise<AiProductSuggestion> {
  const { apiKey, imageSource, categories, mode } = params
  const { data, mimeType } = await resolveImageAsBase64(imageSource)

  const prompt = `Sen "Kömür & İlmek" adlı el sanatları ve görsel sanatlar atölyesinin sanat küratörü ve e-ticaret içerik uzmanısın.
Atölyede karakalem portreler, ahşap yakma (pirografi) tablolar, geleneksel iğne oyası/tığ oyası yazmalar, el çizimi bez çantalar ve el örgüsü çantalar üretiliyor.

Eklenen fotoğrafı incele ve ${
    mode === 'product' ? 'mağaza ürünü' : 'sanat eseri / el işi'
  } için satış odaklı, doğal, abartısız ve SEO uyumlu Türkçe bilgiler üret.
Mevcut kategoriler: ${categories.join(', ')}.
"category" alanında mümkünse bu listedeki en uygun kategoriyi birebir seç.`

  const { GoogleGenAI } = await import('@google/genai')
  const client = new GoogleGenAI({ apiKey })

  const interaction = await client.interactions.create({
    model: 'gemini-3.8-flash',
    store: false,
    input: [
      { type: 'text', text: prompt },
      { type: 'image', data, mime_type: mimeType },
    ],
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: suggestionSchema,
    },
  })

  const rawText = interaction.output_text?.trim()
  if (!rawText) {
    throw new Error('Yapay zekâ boş yanıt döndürdü. Lütfen tekrar deneyin.')
  }

  return JSON.parse(rawText) as AiProductSuggestion
}
