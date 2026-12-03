import { Star, Upload, Wand2, X } from 'lucide-react'
import { assetUrl } from '../data/siteConfig'

export interface ImageDraft {
  id: string
  src: string
  file?: File
}

interface MultiImageUploaderProps {
  images: ImageDraft[]
  processing: boolean
  previewOverrides?: Record<string, string>
  label?: string
  onAddFiles: (files: FileList) => void
  onRemove: (id: string) => void
  onSetCover: (id: string) => void
  onAiBackground?: (id: string) => void
  aiEditingImageId?: string | null
}

/**
 * Reusable multi-image uploader supporting multiple file selection,
 * cover photo selection, AI background studio cleanup, and individual removal.
 */
export function MultiImageUploader({
  images,
  processing,
  previewOverrides,
  label = 'Fotoğraflar *',
  onAddFiles,
  onRemove,
  onSetCover,
  onAiBackground,
  aiEditingImageId,
}: MultiImageUploaderProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-stone-700">{label}</span>
        {images.length > 0 && (
          <span className="text-[11px] text-stone-500">
            {images.length} fotoğraf eklendi
          </span>
        )}
      </div>

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((img, index) => (
            <div
              key={img.id}
              className="group relative aspect-square overflow-hidden rounded-xl border border-stone-200 bg-stone-100"
            >
              <img
                src={assetUrl(img.src, previewOverrides)}
                alt=""
                className="h-full w-full object-cover"
              />

              {index === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#8B5E3C] px-2 py-0.5 text-[10px] font-medium text-white shadow-sm">
                  Kapak
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onSetCover(img.id)}
                  title="Kapak fotoğrafı yap"
                  className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white transition-colors hover:bg-[#8B5E3C]"
                >
                  <Star className="h-2.5 w-2.5" />
                  Kapak
                </button>
              )}

              <button
                type="button"
                onClick={() => onRemove(img.id)}
                aria-label="Fotoğrafı kaldır"
                className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1 text-white transition-colors hover:bg-red-600"
              >
                <X className="h-3 w-3" />
              </button>

              {onAiBackground && (
                <button
                  type="button"
                  disabled={Boolean(aiEditingImageId)}
                  onClick={() => onAiBackground(img.id)}
                  title="Bu fotoğrafın arka planını yapay zekâ ile düzenle"
                  className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-[#1C1B1A]/85 px-2 py-0.5 text-[10px] font-medium text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-[#8B5E3C] disabled:opacity-60"
                >
                  <Wand2 className="h-2.5 w-2.5" />
                  {aiEditingImageId === img.id ? 'Düzenleniyor...' : 'Arka Plan'}
                </button>
              )}

              {aiEditingImageId === img.id && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45 px-2 text-center text-[11px] font-medium text-white backdrop-blur-[1px]">
                  Arka plan yenileniyor...
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-stone-300 bg-[#FAF8F5] px-4 py-3 text-xs font-medium text-stone-700 transition-colors hover:border-[#8B5E3C]">
        <Upload className="h-4 w-4 text-[#8B5E3C]" />
        {processing
          ? 'Fotoğraflar hazırlanıyor (HEIC / boyut)...'
          : images.length > 0
            ? 'Daha Fazla Fotoğraf Ekle'
            : 'Fotoğraf Seç (Birden Fazla Seçebilirsiniz) *'}
        <input
          type="file"
          multiple
          accept="image/*,.heic,.heif"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onAddFiles(e.target.files)
            }
            e.target.value = ''
          }}
        />
      </label>
    </div>
  )
}
