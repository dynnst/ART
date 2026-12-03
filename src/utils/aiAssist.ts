import { processImageForWeb } from './imageProcessor'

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

export type BackgroundStylePreset =
  | 'auto'
  | 'minimal-studio'
  | 'warm-atelier'
  | 'gallery-wall'

export const BACKGROUND_PRESET_OPTIONS: {
  id: BackgroundStylePreset
  label: string
  description: string
}[] = [
  {
    id: 'auto',
    label: 'Ürüne Uygun',
    description: 'Eserin veya ürünün türüne göre en yakışan stüdyo arka planı',
  },
  {
    id: 'minimal-studio',
    label: 'Minimal Stüdyo',
    description: 'Sade krem-beyaz stüdyo fonu ve yumuşak doğal gölge',
  },
  {
    id: 'warm-atelier',
    label: 'Sıcak Atölye',
    description: 'Doğal ahşap / keten doku ve yumuşak gün ışığı',
  },
  {
    id: 'gallery-wall',
    label: 'Galeri Duvarı',
    description: 'Minimalist sergi duvarı veya şık teşhir zemini',
  },
]

export class AiApiKeyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiApiKeyError'
  }
}

interface ParsedGeminiError {
  statusCode?: number
  apiStatus?: string
  reason?: string
  message: string
}

function normalizeImageMimeType(rawType: string): string {
  const clean = rawType.split(';')[0].trim().toLowerCase()
  if (clean === 'image/jpg') return 'image/jpeg'
  if (
    clean === 'image/jpeg' ||
    clean === 'image/png' ||
    clean === 'image/webp' ||
    clean === 'image/gif'
  ) {
    return clean
  }
  return 'image/jpeg'
}

function extractGeminiError(err: unknown): ParsedGeminiError {
  const errObj = (err && typeof err === 'object' ? err : {}) as {
    statusCode?: number
    status?: number
    body?: string
    error?: unknown
    message?: string
  }

  const statusCode =
    typeof errObj.statusCode === 'number'
      ? errObj.statusCode
      : typeof errObj.status === 'number'
        ? errObj.status
        : undefined

  let payload: Record<string, any> | undefined
  if (typeof errObj.body === 'string' && errObj.body.trim()) {
    try {
      const parsed = JSON.parse(errObj.body)
      const first = Array.isArray(parsed) ? parsed[0] : parsed
      payload = first?.error && typeof first.error === 'object' ? first.error : first
    } catch {
      return { statusCode, message: errObj.body.trim() }
    }
  } else if (errObj.error && typeof errObj.error === 'object') {
    const e = errObj.error as Record<string, any>
    payload = e.error && typeof e.error === 'object' ? e.error : e
  }

  if (payload) {
    const details = Array.isArray(payload.details) ? payload.details : []
    const reasonDetail = details.find(
      (d: any) => d && typeof d.reason === 'string'
    )
    const message =
      typeof payload.message === 'string' && payload.message.trim()
        ? payload.message.trim()
        : errObj.message || 'Bilinmeyen Gemini API hatası.'
    return {
      statusCode: typeof payload.code === 'number' ? payload.code : statusCode,
      apiStatus: typeof payload.status === 'string' ? payload.status : undefined,
      reason: reasonDetail?.reason,
      message,
    }
  }

  const fallbackMsg =
    err instanceof Error ? err.message : 'Bilinmeyen Gemini API hatası.'
  return { statusCode, message: fallbackMsg }
}

function toFriendlyTurkishError(parsed: ParsedGeminiError): Error {
  const msgLower = parsed.message.toLowerCase()
  if (
    parsed.reason === 'API_KEY_INVALID' ||
    msgLower.includes('api key not valid') ||
    msgLower.includes('api_key_invalid')
  ) {
    return new AiApiKeyError(
      'Geçersiz Gemini API anahtarı. Lütfen Google AI Studio (aistudio.google.com/apikey) üzerinden aldığınız "AIza..." ile başlayan anahtarı boşluk bırakmadan tekrar kaydedin.'
    )
  }

  if (
    parsed.statusCode === 429 ||
    parsed.apiStatus === 'RESOURCE_EXHAUSTED' ||
    msgLower.includes('quota') ||
    msgLower.includes('rate limit')
  ) {
    return new Error(
      `Gemini API istek sınırı geçici olarak doldu. Bir dakika bekleyip tekrar deneyin. (${parsed.message})`
    )
  }

  if (
    parsed.statusCode === 503 ||
    parsed.statusCode === 502 ||
    parsed.statusCode === 504 ||
    parsed.apiStatus === 'UNAVAILABLE' ||
    msgLower.includes('high demand') ||
    msgLower.includes('overloaded')
  ) {
    return new Error(
      `Gemini sunucularında şu an geçici yoğunluk var. Lütfen birkaç saniye sonra tekrar deneyin. (${parsed.message})`
    )
  }

  if (parsed.statusCode === 403 || parsed.apiStatus === 'PERMISSION_DENIED') {
    return new AiApiKeyError(
      `Gemini API anahtarında yetki veya alan adı kısıtlaması var: ${parsed.message}`
    )
  }

  const prefix = parsed.statusCode ? `[${parsed.statusCode}] ` : ''
  return new Error(`${prefix}${parsed.message}`)
}

function isRetryableModelError(parsed: ParsedGeminiError): boolean {
  const lowerMsg = parsed.message.toLowerCase()
  const isModelIssue =
    (parsed.statusCode === 400 || parsed.statusCode === 404) &&
    (lowerMsg.includes('model') ||
      lowerMsg.includes('not found') ||
      lowerMsg.includes('not supported')) &&
    parsed.reason !== 'API_KEY_INVALID'

  const isTransientCapacityIssue =
    parsed.statusCode === 503 ||
    parsed.statusCode === 502 ||
    parsed.statusCode === 504 ||
    parsed.statusCode === 500 ||
    parsed.statusCode === 429 ||
    parsed.apiStatus === 'UNAVAILABLE' ||
    parsed.apiStatus === 'RESOURCE_EXHAUSTED' ||
    lowerMsg.includes('high demand') ||
    lowerMsg.includes('overloaded') ||
    lowerMsg.includes('try again')

  return isModelIssue || isTransientCapacityIssue
}

async function base64ToWebFile(
  base64: string,
  mimeType: string,
  filenamePrefix: string
): Promise<File> {
  const cleanMime = normalizeImageMimeType(mimeType || 'image/png')
  const ext = cleanMime.includes('png') ? 'png' : 'jpg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: cleanMime })
  const rawFile = new File([blob], `${filenamePrefix}-${Date.now()}.${ext}`, {
    type: cleanMime,
  })
  return processImageForWeb(rawFile)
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
      mimeType: normalizeImageMimeType(source.type || 'image/jpeg'),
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
    mimeType: normalizeImageMimeType(blob.type || 'image/jpeg'),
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
 * Analyzes an artwork or handmade product image using Gemini Interactions API
 * and generates structured Turkish catalog fields for AdminPanel.
 */
export async function generateCatalogDetailsFromImage(params: {
  apiKey: string
  imageSource: File | string
  categories: string[]
  mode: 'artwork' | 'product'
}): Promise<AiProductSuggestion> {
  const cleanKey = params.apiKey.trim()
  if (!cleanKey) {
    throw new AiApiKeyError('Lütfen geçerli bir Gemini API anahtarı girin.')
  }

  const { imageSource, categories, mode } = params
  const { data, mimeType } = await resolveImageAsBase64(imageSource)

  const prompt = `Sen "Kömür & İlmek" adlı el sanatları ve görsel sanatlar atölyesinin sanat küratörü ve e-ticaret içerik uzmanısın.
Atölyede karakalem portreler, ahşap yakma (pirografi) tablolar, geleneksel iğne oyası/tığ oyası yazmalar, el çizimi bez çantalar ve el örgüsü çantalar üretiliyor.

Eklenen fotoğrafı incele ve ${
    mode === 'product' ? 'mağaza ürünü' : 'sanat eseri / el işi'
  } için satış odaklı, doğal, abartısız ve SEO uyumlu Türkçe bilgiler üret.
Mevcut kategoriler: ${categories.join(', ')}.
"category" alanında mümkünse bu listedeki en uygun kategoriyi birebir seç.`

  const { GoogleGenAI } = await import('@google/genai')
  const client = new GoogleGenAI({ apiKey: cleanKey, apiVersion: 'v1beta' })

  const candidateModels = [
    'gemini-4-hydrogen',
    'gemini-3.8-flash',
    'gemini-3.5-flash-lite',
    'gemini-4-neon',
  ]

  let lastParsedError: ParsedGeminiError | undefined
  for (const model of candidateModels) {
    try {
      const interaction = await client.interactions.create({
        api_version: 'v1beta',
        model,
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
    } catch (err) {
      const parsed = extractGeminiError(err)
      lastParsedError = parsed

      if (!isRetryableModelError(parsed)) {
        throw toFriendlyTurkishError(parsed)
      }
    }
  }

  throw toFriendlyTurkishError(
    lastParsedError || { message: 'Yapay zekâ yanıt üretemedi.' }
  )
}

function buildBackgroundPrompt(params: {
  mode: 'artwork' | 'product'
  category?: string
  title?: string
  stylePreset: BackgroundStylePreset
  customInstruction?: string
}): string {
  const { mode, category, title, stylePreset, customInstruction } = params
  const catLower = (category || '').toLowerCase()

  let autoScene =
    'a clean, warm minimalist artisan studio background with soft cream-ivory tones, gentle natural daylight, and realistic soft shadows'

  if (stylePreset === 'minimal-studio') {
    autoScene =
      'a crisp, clean, warm off-white and alabaster seamless photography studio backdrop (#FAF8F5) with subtle, natural studio lighting and soft shadows under the item'
  } else if (stylePreset === 'warm-atelier') {
    autoScene =
      'a warm artisan workshop table made of natural light oak wood with subtle natural linen fabric nearby, bathed in soft morning window sunlight and shallow background depth'
  } else if (stylePreset === 'gallery-wall') {
    autoScene =
      'an elegant sunlit fine-art gallery wall or minimalist museum plaster pedestal with soft natural daylight and refined warm neutral tones'
  } else if (
    catLower.includes('oya') ||
    catLower.includes('yazma') ||
    catLower.includes('tığ') ||
    catLower.includes('iğne')
  ) {
    autoScene =
      'a neatly styled natural ivory and warm beige linen cloth surface with gentle sunlit folds, highlighting the delicate handmade lace embroidery cleanly without clutter'
  } else if (
    catLower.includes('çanta') ||
    catLower.includes('örgü') ||
    catLower.includes('bez') ||
    mode === 'product'
  ) {
    autoScene =
      'a refined Scandinavian boutique display surface in warm stone and cream plaster with soft natural sunlight and minimalist clean background framing the bag professionally'
  } else if (
    catLower.includes('karakalem') ||
    catLower.includes('portre') ||
    catLower.includes('yakma') ||
    catLower.includes('ahşap')
  ) {
    autoScene =
      'a clean minimalist fine-art studio setup on a warm cream matte background or refined light oak surface with even museum-grade daylight and soft natural shadow'
  }

  const contextHint = [
    category ? `Product category: "${category}".` : '',
    title ? `Title: "${title}".` : '',
    customInstruction?.trim()
      ? `Specific user request: "${customInstruction.trim()}".`
      : '',
  ]
    .filter(Boolean)
    .join(' ')

  return `You are a professional fine-art and e-commerce product retoucher.
Inspect the uploaded photograph of a handmade craft or visual artwork.

STRICT RULES:
1. Keep the main handmade artwork or product 100% faithful and untouched in its exact shape, proportions, drawing strokes, charcoal shading, wood-burning texture, lace knots, brushstrokes, stitches, colors, and fine details. Do NOT redraw, distort, crop off, or alter the subject itself.
2. Completely remove any distracting, inappropriate, messy, cluttered, or unsightly background elements (such as hands holding the item, messy tables, floors, clutter, random furniture, wires, harsh glare, or busy patterns).
3. Replace ONLY the surrounding background with ${autoScene}.
4. Match perspective, scale, edge blending, and soft natural contact shadows so the product looks naturally photographed in that clean environment.
${contextHint}`
}

/**
 * Uses Gemini Nano Banana image editing to remove distracting/inappropriate
 * backgrounds and generate a clean product-appropriate studio scene while
 * preserving the handmade artwork/product faithfully.
 */
export async function enhanceImageBackgroundWithAi(params: {
  apiKey: string
  imageSource: File | string
  mode: 'artwork' | 'product'
  category?: string
  title?: string
  stylePreset: BackgroundStylePreset
  customInstruction?: string
}): Promise<File> {
  const cleanKey = params.apiKey.trim()
  if (!cleanKey) {
    throw new AiApiKeyError('Lütfen geçerli bir Gemini API anahtarı girin.')
  }

  const { data, mimeType } = await resolveImageAsBase64(params.imageSource)
  const prompt = buildBackgroundPrompt(params)

  const { GoogleGenAI } = await import('@google/genai')
  const client = new GoogleGenAI({ apiKey: cleanKey, apiVersion: 'v1beta' })

  const candidateImageModels = [
    'gemini-nano-banana-2.1',
    'gemini-3.1-flash-image',
    'gemini-3.1-flash-lite-image',
  ]

  let lastParsedError: ParsedGeminiError | undefined
  for (const model of candidateImageModels) {
    try {
      const interaction = await client.interactions.create({
        api_version: 'v1beta',
        model,
        store: false,
        input: [
          { type: 'text', text: prompt },
          { type: 'image', data, mime_type: mimeType },
        ],
      })

      const directImage = interaction.output_image
      const outData = directImage?.data
      const outMime = directImage?.mime_type || 'image/png'

      if (!outData) {
        const note = interaction.output_text?.trim()
        throw new Error(
          note
            ? `Yapay zekâ görsel üretemedi: ${note}`
            : 'Yapay zekâ görsel çıktısı oluşturamadı. Lütfen başka bir açı veya not ile tekrar deneyin.'
        )
      }

      return await base64ToWebFile(outData, outMime, 'ai-studio')
    } catch (err) {
      const parsed = extractGeminiError(err)
      lastParsedError = parsed

      if (!isRetryableModelError(parsed)) {
        throw toFriendlyTurkishError(parsed)
      }
    }
  }

  throw toFriendlyTurkishError(
    lastParsedError || {
      message: 'Görsel arka plan düzenleme yanıtı alınamadı.',
    }
  )
}
