const MAX_DIMENSION = 1600
const MAX_PASSTHROUGH_BYTES = 450 * 1024

function isHeicFile(file: File): boolean {
  const type = file.type.toLowerCase()
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    /\.(heic|heif)$/i.test(file.name)
  )
}

function replaceExtensionWithJpg(filename: string): string {
  const base = filename.replace(/\.[^.]+$/, '')
  return `${base || 'image'}.jpg`
}

function loadImageElement(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Görsel tarayıcıda açılamadı. Lütfen JPG veya PNG formatında yükleyin.'))
    }
    img.src = url
  })
}

/**
 * Converts HEIC/HEIF photos to JPEG and resizes/compresses large images
 * so they render across all browsers and load quickly.
 */
export async function processImageForWeb(file: File): Promise<File> {
  let workingBlob: Blob = file
  let wasHeic = false

  if (isHeicFile(file)) {
    wasHeic = true
    const heic2any = (await import('heic2any')).default
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.9,
    })
    workingBlob = Array.isArray(converted) ? converted[0] : converted
  }

  const img = await loadImageElement(workingBlob)
  const { naturalWidth: width, naturalHeight: height } = img

  const needsResize = width > MAX_DIMENSION || height > MAX_DIMENSION
  const needsCompress = wasHeic || workingBlob.size > MAX_PASSTHROUGH_BYTES

  if (!needsResize && !needsCompress) {
    return file
  }

  const scale = needsResize ? MAX_DIMENSION / Math.max(width, height) : 1
  const targetW = Math.max(1, Math.round(width * scale))
  const targetH = Math.max(1, Math.round(height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return new File([workingBlob], replaceExtensionWithJpg(file.name), {
      type: 'image/jpeg',
    })
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, targetW, targetH)
  ctx.drawImage(img, 0, 0, targetW, targetH)

  const jpegBlob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Görsel dönüştürülemedi.'))),
      'image/jpeg',
      0.85
    )
  })

  return new File([jpegBlob], replaceExtensionWithJpg(file.name), {
    type: 'image/jpeg',
  })
}
