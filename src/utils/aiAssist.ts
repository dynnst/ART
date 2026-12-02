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

      if (!isModelIssue && !isTransientCapacityIssue) {
        throw toFriendlyTurkishError(parsed)
      }
    }
  }

  throw toFriendlyTurkishError(
    lastParsedError || { message: 'Yapay zekâ yanıt üretemedi.' }
  )
}
