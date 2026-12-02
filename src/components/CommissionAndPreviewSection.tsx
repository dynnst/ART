import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  Flame,
  MessageCircle,
  PackageCheck,
  Pencil,
  Sparkles,
  Upload,
} from 'lucide-react'
import { buildWhatsAppLink } from '../data/siteConfig'
import { processImageForWeb } from '../utils/imageProcessor'
import { trackEvent } from '../utils/analytics'
import type { SiteConfig } from '../types'

interface CommissionAndPreviewSectionProps {
  config: SiteConfig
}

type PreviewStyle = 'charcoal' | 'pyrography' | 'original'

function renderStyledPreview(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  style: PreviewStyle
) {
  const maxSide = 680
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
  const width = Math.max(1, Math.round(img.naturalWidth * scale))
  const height = Math.max(1, Math.round(img.naturalHeight * scale))

  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.drawImage(img, 0, 0, width, height)
  if (style === 'original') return

  const imageData = ctx.getImageData(0, 0, width, height)
  const src = imageData.data
  const total = width * height
  const gray = new Uint8ClampedArray(total)

  for (let i = 0; i < total; i++) {
    const idx = i * 4
    gray[i] = Math.round(0.299 * src[idx] + 0.587 * src[idx + 1] + 0.114 * src[idx + 2])
  }

  // Fast separable 2-pass blur on inverted grayscale for Color-Dodge sketch effect
  const radius = 5
  const horiz = new Float32Array(total)
  const blurred = new Float32Array(total)

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width
    for (let x = 0; x < width; x++) {
      let sum = 0
      let count = 0
      for (let dx = -radius; dx <= radius; dx++) {
        const nx = x + dx
        if (nx >= 0 && nx < width) {
          sum += 255 - gray[rowOffset + nx]
          count++
        }
      }
      horiz[rowOffset + x] = sum / count
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0
      let count = 0
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = y + dy
        if (ny >= 0 && ny < height) {
          sum += horiz[ny * width + x]
          count++
        }
      }
      blurred[y * width + x] = sum / count
    }
  }

  for (let i = 0; i < total; i++) {
    const base = gray[i]
    const blend = blurred[i]
    const dodged = blend >= 254 ? 255 : Math.min(255, (base * 255) / Math.max(1, 255 - blend))
    // Blend 75% sketch lines + 25% tonal shading for natural hand-drawn depth
    const tone = Math.min(255, Math.max(0, dodged * 0.78 + base * 0.22))
    const idx = i * 4

    if (style === 'charcoal') {
      // Warm ivory paper tint + deep charcoal shadows
      const norm = Math.pow(tone / 255, 1.15)
      src[idx] = Math.round(28 + norm * (248 - 28))
      src[idx + 1] = Math.round(26 + norm * (244 - 26))
      src[idx + 2] = Math.round(24 + norm * (236 - 24))
    } else {
      // Pyrography: warm birch/poplar wood (#E8C89E) to burnt umber (#2C170D)
      const x = i % width
      const grain = Math.sin(x * 0.08) * 4 + Math.sin(x * 0.025) * 3
      const norm = Math.pow(Math.min(1, Math.max(0, (tone + grain) / 255)), 1.2)
      src[idx] = Math.round(44 + norm * (234 - 44))
      src[idx + 1] = Math.round(23 + norm * (201 - 23))
      src[idx + 2] = Math.round(13 + norm * (158 - 13))
    }
  }

  ctx.putImageData(imageData, 0, 0)
}

export function CommissionAndPreviewSection({ config }: CommissionAndPreviewSectionProps) {
  const [style, setStyle] = useState<PreviewStyle>('charcoal')
  const [sourceUrl, setSourceUrl] = useState<string>('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const loadedImgRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    }
  }, [sourceUrl])

  useEffect(() => {
    if (!loadedImgRef.current || !canvasRef.current) return
    renderStyledPreview(loadedImgRef.current, canvasRef.current, style)
  }, [style, sourceUrl])

  const handleFileChange = async (file: File | null) => {
    if (!file) return
    setError('')
    setProcessing(true)
    try {
      const processed = await processImageForWeb(file)
      const url = URL.createObjectURL(processed)
      const img = new Image()
      img.onload = () => {
        loadedImgRef.current = img
        setSourceUrl(url)
        if (canvasRef.current) {
          renderStyledPreview(img, canvasRef.current, style)
        }
        trackEvent('portrait_preview_used', { style })
        setProcessing(false)
      }
      img.onerror = () => {
        URL.revokeObjectURL(url)
        setError('Fotoğraf açılamadı. Lütfen farklı bir fotoğraf deneyin.')
        setProcessing(false)
      }
      img.src = url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fotoğraf işlenemedi.')
      setProcessing(false)
    }
  }

  const steps = [
    {
      icon: Camera,
      title: '1. Fotoğraf veya Renk Seçimi',
      desc: 'Portre/ahşap yakma için fotoğrafınızı, yazma veya çanta için beğendiğiniz renkleri WhatsApp’tan paylaşın.',
    },
    {
      icon: CheckCircle2,
      title: '2. El İşçiliği & Ön Onay',
      desc: 'Tamamen elde hazırlanan çalışmanız tamamlandığında detaylı fotoğraflarını görüp onaylayın.',
    },
    {
      icon: PackageCheck,
      title: '3. Özenli Paket & Kargo',
      desc: 'Koruyucu fiksatif ve darbe emici özel paketlemeyle Türkiye’nin her yerine güvenle teslim edilsin.',
    },
  ]

  const styleLabel =
    style === 'charcoal'
      ? 'Karakalem Portre'
      : style === 'pyrography'
        ? 'Ahşap Yakma (Pirografi)'
        : 'Özel Sipariş'

  return (
    <section
      id="onizleme"
      className="border-t border-stone-200/80 bg-[#F3EFE9]/60 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* 3-Step Trust & Commission Strip */}
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((step) => {
            const Icon = step.icon
            return (
              <div
                key={step.title}
                className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-xs"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display mt-4 text-xl font-semibold text-[#1C1B1A]">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600 sm:text-sm">
                  {step.desc}
                </p>
              </div>
            )
          })}
        </div>

        {/* Interactive Browser-Side Portrait & Pyrography Preview Studio */}
        <div className="mt-10 grid items-center gap-8 rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:grid-cols-12 lg:p-10">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#8B5E3C]">
              <Sparkles className="h-3.5 w-3.5" />
              Ücretsiz Ön İzleme Stüdyosu
            </span>
            <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#1C1B1A] sm:text-4xl">
              Fotoğrafınız Eserde Nasıl Durur?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Özel sipariş vermeden önce fotoğrafınızın <strong>karakalem çizim</strong> veya{' '}
              <strong>ahşap yakma (pirografi)</strong> tonlarında nasıl görüneceğini anında test edin.
              Fotoğrafınız sunucuya yüklenmez, yalnızca cihazınızda önizlenir.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setStyle('charcoal')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                  style === 'charcoal'
                    ? 'bg-[#1C1B1A] text-white'
                    : 'border border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                Karakalem Eskiz
              </button>
              <button
                type="button"
                onClick={() => setStyle('pyrography')}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all ${
                  style === 'pyrography'
                    ? 'bg-[#8B5E3C] text-white'
                    : 'border border-stone-300 bg-white text-stone-700 hover:border-stone-400'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Ahşap Yakma
              </button>
              {sourceUrl && (
                <button
                  type="button"
                  onClick={() => setStyle('original')}
                  className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
                    style === 'original'
                      ? 'bg-stone-700 text-white'
                      : 'border border-stone-300 bg-white text-stone-600 hover:border-stone-400'
                  }`}
                >
                  Orijinal
                </button>
              )}
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1C1B1A] px-5 py-2.5 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C] sm:text-sm">
                <Upload className="h-4 w-4" />
                {processing
                  ? 'Hazırlanıyor...'
                  : sourceUrl
                    ? 'Başka Fotoğraf Dene'
                    : 'Fotoğraf Yükle ve Gör'}
                <input
                  type="file"
                  accept="image/*,.heic,.heif"
                  className="hidden"
                  onChange={(e) => {
                    handleFileChange(e.target.files?.[0] || null)
                    e.target.value = ''
                  }}
                />
              </label>

              <a
                href={buildWhatsAppLink(
                  `Merhaba, fotoğrafım için "${styleLabel}" özel siparişi hakkında bilgi almak istiyorum.`,
                  config.whatsappNumber
                )}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  trackEvent('whatsapp_click', {
                    source: 'preview_studio',
                    item_category: styleLabel,
                  })
                }
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-medium text-[#1C1B1A] transition-colors hover:border-[#8B5E3C] hover:text-[#8B5E3C] sm:text-sm"
              >
                <MessageCircle className="h-4 w-4" />
                Bu Stilde Sipariş Ver
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-stone-200 bg-[#F5F2EC] p-3">
              {sourceUrl ? (
                <canvas
                  ref={canvasRef}
                  className="max-h-full max-w-full rounded-xl object-contain shadow-sm"
                />
              ) : (
                <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white/70 p-6 text-center transition-colors hover:border-[#8B5E3C]">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C]">
                    <Camera className="h-6 w-6" />
                  </div>
                  <span className="font-display mt-3 text-xl font-semibold text-[#1C1B1A]">
                    Fotoğrafınızı Buraya Seçin
                  </span>
                  <span className="mt-1 max-w-xs text-xs text-stone-500">
                    Portre, aile fotoğrafı veya evcil hayvan fotoğrafınızı seçip karakalem ve ahşap yakma etkisini anında görün.
                  </span>
                  <input
                    type="file"
                    accept="image/*,.heic,.heif"
                    className="hidden"
                    onChange={(e) => {
                      handleFileChange(e.target.files?.[0] || null)
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
