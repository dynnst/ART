import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import artworksJson from '../data/artworks.json'
import productsJson from '../data/products.json'
import siteConfigJson from '../data/siteConfig.json'
import { assetUrl } from '../data/siteConfig'
import {
  getArtworkImages,
  type Artwork,
  type BagProduct,
  type SiteConfig,
  type StockStatus,
} from '../types'
import type { StorefrontPayload } from '../App'
import {
  buildImagePaths,
  commitBatchToGitHub,
  fetchJsonFromGitHub,
  verifyGitHubToken,
  type BatchCommitEntry,
} from '../utils/githubApi'
import { processImageForWeb } from '../utils/imageProcessor'
import {
  AiApiKeyError,
  BACKGROUND_PRESET_OPTIONS,
  enhanceImageBackgroundWithAi,
  generateCatalogDetailsFromImage,
  type BackgroundStylePreset,
} from '../utils/aiAssist'
import { MultiImageUploader, type ImageDraft } from './MultiImageUploader'

interface AdminPanelProps {
  onClose: () => void
  onDataUpdate: (payload: StorefrontPayload) => void
  previewOverrides?: Record<string, string>
}

type AdminTab = 'artworks' | 'products' | 'settings'

const TOKEN_STORAGE_KEY = 'art_admin_github_token'
const TAB_STORAGE_KEY = 'art_admin_active_tab'
const GEMINI_KEY_STORAGE_KEY = 'art_admin_gemini_key'

function collectImagePaths(
  artList: Artwork[],
  bagList: BagProduct[],
  aboutImage?: string
): string[] {
  const paths = new Set<string>()
  for (const art of artList) {
    for (const img of getArtworkImages(art)) {
      if (img?.startsWith('/images/')) paths.add(img)
    }
  }
  for (const bag of bagList) {
    for (const img of bag.images || []) {
      if (img?.startsWith('/images/')) paths.add(img)
    }
  }
  if (aboutImage?.startsWith('/images/')) {
    paths.add(aboutImage)
  }
  return Array.from(paths)
}

function toImageDrafts(
  paths: string[],
  pendingFilesByUrl: Record<string, File>
): ImageDraft[] {
  return paths.map((src, idx) => ({
    id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    src,
    file: pendingFilesByUrl[src],
  }))
}

function promoteCover(list: ImageDraft[], id: string): ImageDraft[] {
  const target = list.find((item) => item.id === id)
  if (!target) return list
  return [target, ...list.filter((item) => item.id !== id)]
}

export function AdminPanel({
  onClose,
  onDataUpdate,
  previewOverrides,
}: AdminPanelProps) {
  const [token, setToken] = useState<string>(
    () => localStorage.getItem(TOKEN_STORAGE_KEY) || ''
  )
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
  )
  const [tokenInput, setTokenInput] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [syncing, setSyncing] = useState(false)

  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    const saved = localStorage.getItem(TAB_STORAGE_KEY)
    if (saved === 'artworks' || saved === 'products' || saved === 'settings') {
      return saved
    }
    return 'artworks'
  })

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab)
    localStorage.setItem(TAB_STORAGE_KEY, tab)
  }

  // Draft data state
  const [artCategories, setArtCategories] = useState<string[]>(artworksJson.categories)
  const [artItems, setArtItems] = useState<Artwork[]>(artworksJson.items)

  const [bagCategories, setBagCategories] = useState<string[]>(productsJson.categories)
  const [bagItems, setBagItems] = useState<BagProduct[]>(
    productsJson.items as BagProduct[]
  )

  const [config, setConfig] = useState<SiteConfig>(siteConfigJson)
  const [knownRepoImages, setKnownRepoImages] = useState<string[]>(() =>
    collectImagePaths(
      artworksJson.items,
      productsJson.items as BagProduct[],
      siteConfigJson.aboutImage
    )
  )
  const [aboutImageProcessing, setAboutImageProcessing] = useState(false)

  // Maps local blob: URL -> processed File waiting to be published
  const [pendingFilesByUrl, setPendingFilesByUrl] = useState<Record<string, File>>({})
  const createdBlobUrlsRef = useRef<Set<string>>(new Set())
  const handedOffUrlsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    return () => {
      for (const url of createdBlobUrlsRef.current) {
        if (!handedOffUrlsRef.current.has(url)) {
          URL.revokeObjectURL(url)
        }
      }
    }
  }, [])

  // Category inputs
  const [newArtCat, setNewArtCat] = useState('')
  const [newBagCat, setNewBagCat] = useState('')

  // Tab 1 form (Gallery & Crafts)
  const [editingArtId, setEditingArtId] = useState<string | null>(null)
  const [artTitle, setArtTitle] = useState('')
  const [artCategory, setArtCategory] = useState(artworksJson.categories[0] || 'Portre')
  const [artYear, setArtYear] = useState(String(new Date().getFullYear()))
  const [artDimensions, setArtDimensions] = useState('')
  const [artMedium, setArtMedium] = useState('')
  const [artPaper, setArtPaper] = useState('')
  const [artPrice, setArtPrice] = useState('')
  const [artStory, setArtStory] = useState('')
  const [artCommission, setArtCommission] = useState(true)
  const [artImages, setArtImages] = useState<ImageDraft[]>([])
  const [artImageProcessing, setArtImageProcessing] = useState(false)

  // Tab 2 form (Store Products)
  const [editingBagId, setEditingBagId] = useState<string | null>(null)
  const [bagName, setBagName] = useState('')
  const [bagCategory, setBagCategory] = useState(
    productsJson.categories[0] || 'Omuz Çantası'
  )
  const [bagPrice, setBagPrice] = useState('')
  const [bagStatus, setBagStatus] = useState<StockStatus>('Stokta')
  const [bagMaterial, setBagMaterial] = useState('')
  const [bagDimensions, setBagDimensions] = useState('')
  const [bagColor, setBagColor] = useState('')
  const [bagCare, setBagCare] = useState('')
  const [bagDesc, setBagDesc] = useState('')
  const [bagImages, setBagImages] = useState<ImageDraft[]>([])
  const [bagImageProcessing, setBagImageProcessing] = useState(false)

  // Feedback & AI assistant state
  const [geminiKey, setGeminiKey] = useState<string>(() =>
    (localStorage.getItem(GEMINI_KEY_STORAGE_KEY) || '').trim()
  )
  const [geminiKeyInput, setGeminiKeyInput] = useState('')
  const [showGeminiSetup, setShowGeminiSetup] = useState(false)
  const [aiGenerating, setAiGenerating] = useState(false)
  const [bgPreset, setBgPreset] = useState<BackgroundStylePreset>('auto')
  const [bgCustomNote, setBgCustomNote] = useState('')
  const [aiBgEditingId, setAiBgEditingId] = useState<string | null>(null)
  const [bgUndoState, setBgUndoState] = useState<{
    mode: 'artwork' | 'product'
    draftId: string
    previousDraft: ImageDraft
  } | null>(null)
  const [formError, setFormError] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [publishStatus, setPublishStatus] = useState('')
  const [publishError, setPublishError] = useState('')

  const saveGeminiKey = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      localStorage.removeItem(GEMINI_KEY_STORAGE_KEY)
      setGeminiKey('')
      return
    }
    localStorage.setItem(GEMINI_KEY_STORAGE_KEY, trimmed)
    setGeminiKey(trimmed)
    setGeminiKeyInput('')
    setShowGeminiSetup(false)
  }

  const handleAiFill = async (mode: 'artwork' | 'product') => {
    const targetImages = mode === 'artwork' ? artImages : bagImages
    if (targetImages.length === 0) {
      setFormError('Yapay zekânın analiz etmesi için önce en az 1 fotoğraf ekleyin.')
      return
    }
    if (!geminiKey) {
      setShowGeminiSetup(true)
      return
    }

    setFormError('')
    setAiGenerating(true)
    try {
      const cover = targetImages[0]
      const categories = mode === 'artwork' ? artCategories : bagCategories
      const suggestion = await generateCatalogDetailsFromImage({
        apiKey: geminiKey,
        imageSource: cover.file || assetUrl(cover.src, previewOverrides),
        categories,
        mode,
      })

      if (mode === 'artwork') {
        if (suggestion.title) setArtTitle(suggestion.title)
        if (suggestion.category && artCategories.includes(suggestion.category)) {
          setArtCategory(suggestion.category)
        }
        if (suggestion.dimensions) setArtDimensions(suggestion.dimensions)
        if (suggestion.medium) setArtMedium(suggestion.medium)
        if (suggestion.material) setArtPaper(suggestion.material)
        if (suggestion.story) setArtStory(suggestion.story)
      } else {
        if (suggestion.title) setBagName(suggestion.title)
        if (suggestion.category && bagCategories.includes(suggestion.category)) {
          setBagCategory(suggestion.category)
        }
        if (suggestion.dimensions) setBagDimensions(suggestion.dimensions)
        if (suggestion.material) setBagMaterial(suggestion.material)
        if (suggestion.colorNote) setBagColor(suggestion.colorNote)
        if (suggestion.care) setBagCare(suggestion.care)
        if (suggestion.story) setBagDesc(suggestion.story)
      }
    } catch (err) {
      if (err instanceof AiApiKeyError) {
        setShowGeminiSetup(true)
      }
      setFormError(
        err instanceof Error
          ? `Yapay Zekâ Hatası: ${err.message}`
          : 'Yapay zekâ içerik üretirken bir hata oluştu.'
      )
    } finally {
      setAiGenerating(false)
    }
  }

  const handleAiBackground = async (
    mode: 'artwork' | 'product',
    targetDraftId?: string
  ) => {
    const targetImages = mode === 'artwork' ? artImages : bagImages
    if (targetImages.length === 0) {
      setFormError('Arka planı düzenlemek için önce en az 1 fotoğraf ekleyin.')
      return
    }
    if (!geminiKey) {
      setShowGeminiSetup(true)
      return
    }

    const targetDraft =
      (targetDraftId && targetImages.find((img) => img.id === targetDraftId)) ||
      targetImages[0]
    if (!targetDraft) return

    setFormError('')
    setAiBgEditingId(targetDraft.id)
    try {
      const enhancedFile = await enhanceImageBackgroundWithAi({
        apiKey: geminiKey,
        imageSource: targetDraft.file || assetUrl(targetDraft.src, previewOverrides),
        mode,
        category: mode === 'artwork' ? artCategory : bagCategory,
        title: (mode === 'artwork' ? artTitle : bagName).trim() || undefined,
        stylePreset: bgPreset,
        customInstruction: bgCustomNote,
      })

      const newBlobUrl = URL.createObjectURL(enhancedFile)
      createdBlobUrlsRef.current.add(newBlobUrl)

      setBgUndoState({
        mode,
        draftId: targetDraft.id,
        previousDraft: targetDraft,
      })

      const updatedDraft: ImageDraft = {
        id: targetDraft.id,
        src: newBlobUrl,
        file: enhancedFile,
      }

      if (mode === 'artwork') {
        setArtImages((prev) =>
          prev.map((img) => (img.id === targetDraft.id ? updatedDraft : img))
        )
      } else {
        setBagImages((prev) =>
          prev.map((img) => (img.id === targetDraft.id ? updatedDraft : img))
        )
      }
    } catch (err) {
      if (err instanceof AiApiKeyError) {
        setShowGeminiSetup(true)
      }
      setFormError(
        err instanceof Error
          ? `Yapay Zekâ Arka Plan Hatası: ${err.message}`
          : 'Arka plan düzenlenirken bir hata oluştu.'
      )
    } finally {
      setAiBgEditingId(null)
    }
  }

  const handleUndoAiBackground = () => {
    if (!bgUndoState) return
    const { mode, draftId, previousDraft } = bgUndoState
    if (mode === 'artwork') {
      setArtImages((prev) =>
        prev.map((img) => (img.id === draftId ? previousDraft : img))
      )
    } else {
      setBagImages((prev) =>
        prev.map((img) => (img.id === draftId ? previousDraft : img))
      )
    }
    setBgUndoState(null)
  }

  const renderAiControls = (mode: 'artwork' | 'product', disabled: boolean) => (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={aiGenerating || Boolean(aiBgEditingId) || disabled}
        onClick={() => handleAiFill(mode)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#8B5E3C]/40 bg-[#8B5E3C]/10 py-2 text-xs font-semibold text-[#734C30] transition-colors hover:bg-[#8B5E3C]/20 disabled:opacity-50"
      >
        <Sparkles className="h-3.5 w-3.5" />
        {aiGenerating
          ? 'Yapay Zekâ Açıklama Hazırlıyor...'
          : 'Yapay Zekâ ile Fotoğraftan Doldur'}
      </button>

      <div className="space-y-2 rounded-xl border border-stone-200 bg-[#FAF8F5] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800">
            <Wand2 className="h-3.5 w-3.5 text-[#8B5E3C]" />
            Stüdyo Arka Plan Düzenleyici (AI)
          </span>
          <span className="text-[10px] text-stone-500">Ürünü korur</span>
        </div>
        <p className="text-[11px] leading-relaxed text-stone-500">
          Kötü veya kalabalık arka planı temizler, eserinize yakışan temiz stüdyo fonu
          oluşturur. Her fotoğrafın sağ altındaki <strong>Arka Plan</strong>{' '}
          butonundan da çalıştırabilirsiniz.
        </p>

        <div className="flex flex-wrap gap-1.5">
          {BACKGROUND_PRESET_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBgPreset(opt.id)}
              title={opt.description}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                bgPreset === opt.id
                  ? 'bg-[#1C1B1A] text-white'
                  : 'border border-stone-200 bg-white text-stone-600 hover:border-[#8B5E3C]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={bgCustomNote}
          onChange={(e) => setBgCustomNote(e.target.value)}
          placeholder='İsteğe bağlı not (örn. "arkadaki eşyaları kaldır, keten zemin yap")'
          className="w-full rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700 placeholder:text-stone-400 focus:border-[#8B5E3C] focus:outline-none"
        />

        <button
          type="button"
          disabled={aiGenerating || Boolean(aiBgEditingId) || disabled}
          onClick={() => handleAiBackground(mode)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B1A] py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B5E3C] disabled:opacity-50"
        >
          <Wand2 className="h-3.5 w-3.5" />
          {aiBgEditingId
            ? 'Arka Plan Yenileniyor (10-20 sn)...'
            : 'Kapak Arka Planını Düzenle'}
        </button>

        {bgUndoState?.mode === mode && (
          <button
            type="button"
            onClick={handleUndoAiBackground}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-white py-1.5 text-[11px] font-medium text-stone-700 transition-colors hover:bg-stone-100"
          >
            <RotateCcw className="h-3 w-3" />
            Geri Al (Orijinal Fotoğrafa Dön)
          </button>
        )}
      </div>

      {geminiKey && !showGeminiSetup && (
        <div className="text-right">
          <button
            type="button"
            onClick={() => setShowGeminiSetup(true)}
            className="text-[11px] text-stone-400 underline hover:text-stone-600"
          >
            API anahtarını değiştir
          </button>
        </div>
      )}

      {showGeminiSetup && (
        <div className="space-y-2 rounded-xl border border-stone-200 bg-[#FAF8F5] p-3 text-xs">
          <p className="text-stone-600">
            Tek seferlik ücretsiz{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#8B5E3C] underline"
            >
              Google AI Studio Gemini API Anahtarı
            </a>{' '}
            girin (yalnızca tarayıcınızda saklanır):
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={geminiKeyInput}
              onChange={(e) => setGeminiKeyInput(e.target.value)}
              placeholder="AIza..."
              className="flex-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => saveGeminiKey(geminiKeyInput)}
              className="rounded-lg bg-[#8B5E3C] px-3 py-1.5 text-xs font-medium text-white"
            >
              Kaydet
            </button>
          </div>
        </div>
      )}
    </div>
  )

  // Always load latest data directly from GitHub when authenticated
  useEffect(() => {
    if (!isAuthenticated || !token) return
    let cancelled = false

    const syncFromGitHub = async () => {
      setSyncing(true)
      try {
        const [freshArt, freshProd, freshCfg] = await Promise.all([
          fetchJsonFromGitHub<{ categories: string[]; items: Artwork[] }>(
            token,
            'src/data/artworks.json'
          ),
          fetchJsonFromGitHub<{ categories: string[]; items: BagProduct[] }>(
            token,
            'src/data/products.json'
          ),
          fetchJsonFromGitHub<SiteConfig>(token, 'src/data/siteConfig.json'),
        ])
        if (cancelled) return
        setArtCategories(freshArt.categories)
        setArtItems(freshArt.items)
        setBagCategories(freshProd.categories)
        setBagItems(freshProd.items)
        setConfig(freshCfg)
        setKnownRepoImages(
          collectImagePaths(freshArt.items, freshProd.items, freshCfg.aboutImage)
        )
        onDataUpdate({
          artworks: freshArt.items,
          artworkCategories: freshArt.categories,
          products: freshProd.items,
          productCategories: freshProd.categories,
          config: freshCfg,
        })
      } catch {
        // Fallback to bundled JSON silently if offline
      } finally {
        if (!cancelled) setSyncing(false)
      }
    }

    syncFromGitHub()
    return () => {
      cancelled = true
    }
  }, [isAuthenticated, token, onDataUpdate])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = tokenInput.trim()
    if (!trimmed) return
    setAuthLoading(true)
    setAuthError('')
    try {
      await verifyGitHubToken(trimmed)
      localStorage.setItem(TOKEN_STORAGE_KEY, trimmed)
      setToken(trimmed)
      setIsAuthenticated(true)
      setTokenInput('')
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Anahtar doğrulanamadı. Lütfen kontrol edin.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken('')
    setIsAuthenticated(false)
  }

  const processAndAppendImages = async (
    fileList: FileList,
    setProcessing: (v: boolean) => void,
    setImages: React.Dispatch<React.SetStateAction<ImageDraft[]>>
  ) => {
    setFormError('')
    setProcessing(true)
    try {
      const files = Array.from(fileList)
      const processedDrafts: ImageDraft[] = []
      for (const raw of files) {
        const processed = await processImageForWeb(raw)
        const blobUrl = URL.createObjectURL(processed)
        createdBlobUrlsRef.current.add(blobUrl)
        processedDrafts.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          src: blobUrl,
          file: processed,
        })
      }
      setImages((prev) => [...prev, ...processedDrafts])
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Görsel işlenirken bir hata oluştu.'
      )
    } finally {
      setProcessing(false)
    }
  }

  const handleAddArtCategory = () => {
    const val = newArtCat.trim()
    if (!val || artCategories.includes(val)) return
    setArtCategories([...artCategories, val])
    setNewArtCat('')
  }

  const handleDeleteArtCategory = (cat: string) => {
    const usedCount = artItems.filter((item) => item.category === cat).length
    if (usedCount > 0) {
      const ok = window.confirm(
        `"${cat}" kategorisinde ${usedCount} çalışma bulunuyor. Kategoriyi silerseniz bu çalışmalar sitede yine kendi kategorisiyle görünmeye devam eder. Devam edilsin mi?`
      )
      if (!ok) return
    }
    const next = artCategories.filter((c) => c !== cat)
    setArtCategories(next)
    if (artCategory === cat) {
      setArtCategory(next[0] || '')
    }
  }

  const handleAddBagCategory = () => {
    const val = newBagCat.trim()
    if (!val || bagCategories.includes(val)) return
    setBagCategories([...bagCategories, val])
    setNewBagCat('')
  }

  const handleDeleteBagCategory = (cat: string) => {
    const usedCount = bagItems.filter((item) => item.category === cat).length
    if (usedCount > 0) {
      const ok = window.confirm(
        `"${cat}" kategorisinde ${usedCount} ürün bulunuyor. Kategoriyi silerseniz bu ürünler sitede yine kendi kategorisiyle görünmeye devam eder. Devam edilsin mi?`
      )
      if (!ok) return
    }
    const next = bagCategories.filter((c) => c !== cat)
    setBagCategories(next)
    if (bagCategory === cat) {
      setBagCategory(next[0] || '')
    }
  }

  const resetArtForm = () => {
    setEditingArtId(null)
    setArtTitle('')
    setArtCategory(artCategories[0] || 'Portre')
    setArtYear(String(new Date().getFullYear()))
    setArtDimensions('')
    setArtMedium('')
    setArtPaper('')
    setArtPrice('')
    setArtStory('')
    setArtCommission(true)
    setArtImages([])
    setBgUndoState(null)
    setFormError('')
  }

  const startEditArtwork = (item: Artwork) => {
    setEditingArtId(item.id)
    setArtTitle(item.title)
    setArtCategory(item.category)
    setArtYear(item.year)
    setArtDimensions(item.dimensions)
    setArtMedium(item.medium)
    setArtPaper(item.paper)
    setArtPrice(item.price != null && item.price > 0 ? String(item.price) : '')
    setArtStory(item.story)
    setArtCommission(Boolean(item.availableForCommission))
    setArtImages(toImageDrafts(getArtworkImages(item), pendingFilesByUrl))
    setBgUndoState(null)
    setFormError('')
  }

  const handleSaveArtwork = (e: FormEvent) => {
    e.preventDefault()
    if (!artTitle.trim() || artImageProcessing) return
    if (artImages.length === 0) {
      setFormError('Lütfen en az 1 fotoğraf ekleyin.')
      return
    }

    const newFiles: Record<string, File> = {}
    for (const draft of artImages) {
      if (draft.file) newFiles[draft.src] = draft.file
    }
    if (Object.keys(newFiles).length > 0) {
      setPendingFilesByUrl((prev) => ({ ...prev, ...newFiles }))
    }

    const imagePaths = artImages.map((d) => d.src)
    const parsedPrice = Number(artPrice)
    const normalizedPrice =
      Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : undefined

    const payload: Artwork = {
      id: editingArtId || `art-${Date.now()}`,
      title: artTitle.trim(),
      category: artCategory,
      year: artYear.trim() || String(new Date().getFullYear()),
      dimensions: artDimensions.trim(),
      medium: artMedium.trim(),
      paper: artPaper.trim(),
      ...(normalizedPrice !== undefined ? { price: normalizedPrice } : {}),
      image: imagePaths[0],
      images: imagePaths,
      story: artStory.trim(),
      availableForCommission: artCommission,
    }

    if (editingArtId) {
      setArtItems(artItems.map((a) => (a.id === editingArtId ? payload : a)))
    } else {
      setArtItems([payload, ...artItems])
    }
    resetArtForm()
  }

  const resetBagForm = () => {
    setEditingBagId(null)
    setBagName('')
    setBagCategory(bagCategories[0] || 'Omuz Çantası')
    setBagPrice('')
    setBagStatus('Stokta')
    setBagMaterial('')
    setBagDimensions('')
    setBagColor('')
    setBagCare('')
    setBagDesc('')
    setBagImages([])
    setBgUndoState(null)
    setFormError('')
  }

  const startEditProduct = (item: BagProduct) => {
    setEditingBagId(item.id)
    setBagName(item.name)
    setBagCategory(item.category)
    setBagPrice(String(item.price))
    setBagStatus(item.status)
    setBagMaterial(item.material)
    setBagDimensions(item.dimensions)
    setBagColor(item.colorNote)
    setBagCare(item.care)
    setBagDesc(item.description)
    setBagImages(toImageDrafts(item.images || [], pendingFilesByUrl))
    setBgUndoState(null)
    setFormError('')
  }

  const handleSaveProduct = (e: FormEvent) => {
    e.preventDefault()
    if (!bagName.trim() || bagImageProcessing) return
    if (bagImages.length === 0) {
      setFormError('Lütfen en az 1 ürün fotoğrafı ekleyin.')
      return
    }

    const newFiles: Record<string, File> = {}
    for (const draft of bagImages) {
      if (draft.file) newFiles[draft.src] = draft.file
    }
    if (Object.keys(newFiles).length > 0) {
      setPendingFilesByUrl((prev) => ({ ...prev, ...newFiles }))
    }

    const payload: BagProduct = {
      id: editingBagId || `bag-${Date.now()}`,
      name: bagName.trim(),
      category: bagCategory,
      price: Number(bagPrice) || 0,
      status: bagStatus,
      material: bagMaterial.trim(),
      dimensions: bagDimensions.trim(),
      colorNote: bagColor.trim(),
      care: bagCare.trim(),
      images: bagImages.map((d) => d.src),
      description: bagDesc.trim(),
    }

    if (editingBagId) {
      setBagItems(bagItems.map((b) => (b.id === editingBagId ? payload : b)))
    } else {
      setBagItems([payload, ...bagItems])
    }
    resetBagForm()
  }

  const handlePublishAll = async () => {
    setPublishing(true)
    setPublishError('')
    setPublishStatus('Görseller ve veriler GitHub’a hazırlanıyor...')

    try {
      const entries: BatchCommitEntry[] = []
      const uploadedOverrides: Record<string, string> = {}
      const resolvedBlobMap: Record<string, string> = {}

      const resolveImagePath = (src: string): string => {
        if (resolvedBlobMap[src]) return resolvedBlobMap[src]
        const pendingFile = pendingFilesByUrl[src]
        if (!pendingFile) return src
        const { repoPath, publicPath } = buildImagePaths(pendingFile)
        entries.push({ path: repoPath, kind: 'file', file: pendingFile })
        resolvedBlobMap[src] = publicPath
        handedOffUrlsRef.current.add(src)
        uploadedOverrides[publicPath] = src
        return publicPath
      }

      const finalArtItems: Artwork[] = artItems.map((item) => {
        const resolvedList = getArtworkImages(item).map(resolveImagePath)
        return {
          ...item,
          image: resolvedList[0] || '',
          images: resolvedList,
        }
      })

      const finalBagItems: BagProduct[] = bagItems.map((item) => ({
        ...item,
        images: (item.images || []).map(resolveImagePath),
      }))

      const resolvedAboutImage = config.aboutImage
        ? resolveImagePath(config.aboutImage)
        : ''

      const referencedImages = new Set(
        collectImagePaths(finalArtItems, finalBagItems, resolvedAboutImage)
      )
      for (const oldImg of knownRepoImages) {
        if (!referencedImages.has(oldImg)) {
          entries.push({ path: `public${oldImg}`, kind: 'delete' })
        }
      }

      const sanitizedConfig: SiteConfig = {
        ...config,
        aboutImage: resolvedAboutImage,
        aboutParagraphs: config.aboutParagraphs.map((p) => p.trim()).filter(Boolean),
      }

      entries.push(
        {
          path: 'src/data/artworks.json',
          kind: 'json',
          data: { categories: artCategories, items: finalArtItems },
        },
        {
          path: 'src/data/products.json',
          kind: 'json',
          data: { categories: bagCategories, items: finalBagItems },
        },
        {
          path: 'src/data/siteConfig.json',
          kind: 'json',
          data: sanitizedConfig,
        }
      )

      setPublishStatus('Tek commit ile GitHub’a yayınlanıyor...')
      await commitBatchToGitHub(token, entries, 'admin: publish atelier updates')

      setConfig(sanitizedConfig)
      setArtItems(finalArtItems)
      setBagItems(finalBagItems)
      setKnownRepoImages(Array.from(referencedImages))
      setPendingFilesByUrl({})

      onDataUpdate({
        artworks: finalArtItems,
        artworkCategories: artCategories,
        products: finalBagItems,
        productCategories: bagCategories,
        config: sanitizedConfig,
        previewOverrides: uploadedOverrides,
      })

      setPublishStatus(
        'Başarıyla yayınlandı! Site önizlemesi güncellendi; canlı GitHub Pages sürümü ~35–45 saniye içinde yenilenecektir.'
      )
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? `Hata: ${err.message}`
          : 'Yayınlama sırasında bir hata oluştu.'
      )
      setPublishStatus('')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1C1B1A]">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 px-3.5 py-1.5 text-xs font-medium text-stone-700 hover:border-[#1C1B1A] hover:text-[#1C1B1A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Siteye Dön
            </button>
            <h1 className="font-display text-xl font-semibold sm:text-2xl">
              Atölye Yönetim Paneli
            </h1>
            {syncing && (
              <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Senkronize ediliyor...
              </span>
            )}
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-2">
              <a
                href="https://analytics.google.com/analytics/web/#/a418210394p566874081/realtime/overview"
                target="_blank"
                rel="noreferrer"
                title="Ziyaretçi ve Tıklama İstatistikleri (Google Analytics)"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#8B5E3C] hover:text-[#8B5E3C] sm:text-sm"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">İstatistikler</span>
              </a>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublishAll}
                className="inline-flex items-center gap-2 rounded-full bg-[#1C1B1A] px-4 py-2 text-xs font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C] disabled:opacity-60 sm:text-sm"
              >
                <Save className="h-4 w-4" />
                {publishing ? 'Yayınlanıyor...' : 'Değişiklikleri Yayınla'}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Çıkış Yap"
                className="rounded-full border border-stone-300 p-2 text-stone-600 hover:bg-stone-100"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {!isAuthenticated ? (
          <div className="mx-auto mt-8 max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#8B5E3C]/10 text-[#8B5E3C]">
              <KeyRound className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold">Yönetici Girişi</h2>
            <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
              Başka bir siteye gitmeden doğrudan buradan içerik ekleyebilmek için GitHub
              hesabınızdan tek seferlik bir <strong>Erişim Anahtarı (Token)</strong> girmeniz
              yeterlidir. Anahtar yalnızca kendi tarayıcınızda saklanır.
            </p>

            <a
              href="https://github.com/settings/tokens/new?scopes=repo&description=ART-Admin"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#8B5E3C] underline underline-offset-4 hover:text-[#1C1B1A]"
            >
              1. GitHub&apos;dan hızlıca Token oluştur (repo yetkili)
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-stone-700">
                  GitHub Token
                </label>
                <input
                  type="password"
                  required
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="ghp_... veya github_pat_..."
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:border-[#8B5E3C] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-full bg-[#1C1B1A] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#8B5E3C] disabled:opacity-60"
              >
                {authLoading ? 'Doğrulanıyor...' : 'Giriş Yap'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-6">
            {publishStatus && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{publishStatus}</span>
              </div>
            )}
            {publishError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {publishError}
              </div>
            )}
            {formError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                {formError}
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
              <button
                type="button"
                onClick={() => {
                  selectTab('artworks')
                  setFormError('')
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium sm:text-sm ${
                  activeTab === 'artworks'
                    ? 'bg-[#1C1B1A] text-white'
                    : 'border border-stone-200 bg-white text-stone-700'
                }`}
              >
                <Palette className="h-4 w-4" />
                Sergi &amp; El Sanatları ({artItems.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  selectTab('products')
                  setFormError('')
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium sm:text-sm ${
                  activeTab === 'products'
                    ? 'bg-[#1C1B1A] text-white'
                    : 'border border-stone-200 bg-white text-stone-700'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                Mağaza Ürünleri ({bagItems.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  selectTab('settings')
                  setFormError('')
                }}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium sm:text-sm ${
                  activeTab === 'settings'
                    ? 'bg-[#1C1B1A] text-white'
                    : 'border border-stone-200 bg-white text-stone-700'
                }`}
              >
                <Settings className="h-4 w-4" />
                Site &amp; İletişim Ayarları
              </button>
            </div>

            {/* TAB 1: GALLERY & CRAFTS */}
            {activeTab === 'artworks' && (
              <div className="space-y-6">
                <p className="rounded-xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-600">
                  Buraya eklediğiniz eserler ve el işleri (karakalem, iğne oyası, yazma vb.) ana sayfadaki{' '}
                  <strong className="text-[#1C1B1A]">01 / Dijital Sergi</strong> bölümünde listelenir; isterseniz fiyat da ekleyebilirsiniz.
                </p>

                <div className="grid gap-8 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <h3 className="font-display text-xl font-semibold">
                        Sergi &amp; El İşi Kategorileri
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {artCategories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-1 text-xs font-medium"
                          >
                            {cat}
                            <button
                              type="button"
                              onClick={() => handleDeleteArtCategory(cat)}
                              className="text-stone-400 hover:text-red-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={newArtCat}
                          onChange={(e) => setNewArtCat(e.target.value)}
                          placeholder="Yeni kategori adı..."
                          className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-[#8B5E3C] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddArtCategory}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#8B5E3C] px-3 py-2 text-xs font-medium text-white hover:bg-[#734C30]"
                        >
                          <Plus className="h-3.5 w-3.5" /> Ekle
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={handleSaveArtwork}
                      className="space-y-3.5 rounded-2xl border border-stone-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-xl font-semibold">
                          {editingArtId ? 'Çalışmayı Düzenle' : 'Yeni Çalışma / El İşi Ekle'}
                        </h3>
                        {editingArtId && (
                          <button
                            type="button"
                            onClick={resetArtForm}
                            className="text-xs font-medium text-stone-500 hover:text-stone-800"
                          >
                            Vazgeç
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Başlık *
                        </label>
                        <input
                          type="text"
                          required
                          value={artTitle}
                          onChange={(e) => setArtTitle(e.target.value)}
                          placeholder="Örn. Bahar Esintisi Yazma veya Portre Çizimi"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Kategori
                          </label>
                          <select
                            value={artCategory}
                            onChange={(e) => setArtCategory(e.target.value)}
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          >
                            {artCategories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Yıl
                          </label>
                          <input
                            type="text"
                            value={artYear}
                            onChange={(e) => setArtYear(e.target.value)}
                            placeholder="Örn. 2026"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Boyut / Ölçü
                          </label>
                          <input
                            type="text"
                            value={artDimensions}
                            onChange={(e) => setArtDimensions(e.target.value)}
                            placeholder="Örn. 100 × 100 cm"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Fiyat ₺ (İsteğe Bağlı)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={artPrice}
                            onChange={(e) => setArtPrice(e.target.value)}
                            placeholder="Örn. 1250"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Yapım Tekniği / İşçilik
                        </label>
                        <input
                          type="text"
                          value={artMedium}
                          onChange={(e) => setArtMedium(e.target.value)}
                          placeholder="Örn. El işçiliği tığ oyası veya kömür kalem"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Kullanılan Malzeme / Zemin
                        </label>
                        <input
                          type="text"
                          value={artPaper}
                          onChange={(e) => setArtPaper(e.target.value)}
                          placeholder="Örn. Pamuklu yazma & oya ipi veya 300 gr kâğıt"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Açıklama / Hikâye
                        </label>
                        <textarea
                          rows={3}
                          value={artStory}
                          onChange={(e) => setArtStory(e.target.value)}
                          placeholder="Çalışma veya ürün hakkında kısa not..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <label className="flex items-center gap-2 text-xs text-stone-700">
                        <input
                          type="checkbox"
                          checked={artCommission}
                          onChange={(e) => setArtCommission(e.target.checked)}
                        />
                        Benzer özel sipariş alınıyor
                      </label>

                      <MultiImageUploader
                        images={artImages}
                        processing={artImageProcessing}
                        previewOverrides={previewOverrides}
                        label="Fotoğraflar (Çoklu Seçim) *"
                        onAddFiles={(files) =>
                          processAndAppendImages(files, setArtImageProcessing, setArtImages)
                        }
                        onRemove={(id) =>
                          setArtImages((prev) => prev.filter((img) => img.id !== id))
                        }
                        onSetCover={(id) => setArtImages((prev) => promoteCover(prev, id))}
                        onAiBackground={(id) => handleAiBackground('artwork', id)}
                        aiEditingImageId={aiBgEditingId}
                      />

                      {renderAiControls('artwork', artImageProcessing || artImages.length === 0)}

                      <button
                        type="submit"
                        disabled={artImageProcessing || Boolean(aiBgEditingId)}
                        className="w-full rounded-full bg-[#1C1B1A] py-2.5 text-sm font-medium text-white hover:bg-[#8B5E3C] disabled:opacity-60"
                      >
                        {editingArtId ? 'Değişikliği Güncelle' : 'Listeye Ekle'}
                      </button>
                    </form>
                  </div>

                  {/* Artwork List */}
                  <div className="space-y-3 lg:col-span-7">
                    <h3 className="font-display text-xl font-semibold">
                      Mevcut Çalışmalar ({artItems.length})
                    </h3>
                    {artItems.map((item) => {
                      const imgs = getArtworkImages(item)
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-3 ${
                            editingArtId === item.id ? 'border-[#8B5E3C]' : 'border-stone-200'
                          }`}
                        >
                          <img
                            src={assetUrl(imgs[0] || '', previewOverrides)}
                            alt={item.title}
                            className="h-20 w-16 shrink-0 rounded-lg bg-stone-100 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-medium uppercase text-[#8B5E3C]">
                              {item.category} • {item.year}
                              {imgs.length > 1 ? ` • ${imgs.length} fotoğraf` : ''}
                            </span>
                            <h4 className="font-display truncate text-lg font-semibold">
                              {item.title}
                            </h4>
                            <p className="truncate text-xs text-stone-500">
                              {[item.dimensions, item.medium].filter(Boolean).join(' — ')}
                            </p>
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <input
                                type="number"
                                min="0"
                                placeholder="Fiyat"
                                value={item.price ?? ''}
                                onChange={(e) => {
                                  const raw = e.target.value
                                  const val = Number(raw)
                                  setArtItems(
                                    artItems.map((a) =>
                                      a.id === item.id
                                        ? {
                                            ...a,
                                            price:
                                              raw && Number.isFinite(val) && val > 0
                                                ? val
                                                : undefined,
                                          }
                                        : a
                                    )
                                  )
                                }}
                                className="w-24 rounded-lg border border-stone-300 px-2 py-1 text-xs font-semibold"
                              />
                              <span className="text-xs text-stone-500">₺</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditArtwork(item)}
                              title="Düzenle"
                              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-[#1C1B1A]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  !window.confirm(
                                    `"${item.title}" çalışmasını silmek istiyor musunuz?`
                                  )
                                ) {
                                  return
                                }
                                if (editingArtId === item.id) resetArtForm()
                                setArtItems(artItems.filter((a) => a.id !== item.id))
                              }}
                              title="Sil"
                              className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: STORE PRODUCTS */}
            {activeTab === 'products' && (
              <div className="space-y-6">
                <p className="rounded-xl border border-stone-200/90 bg-white px-4 py-2.5 text-xs text-stone-600">
                  Buraya eklediğiniz ürünler ana sayfadaki{' '}
                  <strong className="text-[#1C1B1A]">02 / El İşi Koleksiyon</strong> mağaza vitrininde fiyat, stok durumu ve çoklu fotoğraf galerisiyle listelenir.
                </p>

                <div className="grid gap-8 lg:grid-cols-12">
                  <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-2xl border border-stone-200 bg-white p-5">
                      <h3 className="font-display text-xl font-semibold">
                        Ürün Kategorileri
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {bagCategories.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAF8F5] px-3 py-1 text-xs font-medium"
                          >
                            {cat}
                            <button
                              type="button"
                              onClick={() => handleDeleteBagCategory(cat)}
                              className="text-stone-400 hover:text-red-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={newBagCat}
                          onChange={(e) => setNewBagCat(e.target.value)}
                          placeholder="Yeni ürün kategorisi..."
                          className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs focus:border-[#8B5E3C] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddBagCategory}
                          className="inline-flex items-center gap-1 rounded-xl bg-[#8B5E3C] px-3 py-2 text-xs font-medium text-white hover:bg-[#734C30]"
                        >
                          <Plus className="h-3.5 w-3.5" /> Ekle
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={handleSaveProduct}
                      className="space-y-3.5 rounded-2xl border border-stone-200 bg-white p-5"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-xl font-semibold">
                          {editingBagId ? 'Ürünü Düzenle' : 'Yeni Mağaza Ürünü Ekle'}
                        </h3>
                        {editingBagId && (
                          <button
                            type="button"
                            onClick={resetBagForm}
                            className="text-xs font-medium text-stone-500 hover:text-stone-800"
                          >
                            Vazgeç
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Ürün Adı *
                        </label>
                        <input
                          type="text"
                          required
                          value={bagName}
                          onChange={(e) => setBagName(e.target.value)}
                          placeholder="Örn. El Örmesi Makrome Çanta"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Kategori
                          </label>
                          <select
                            value={bagCategory}
                            onChange={(e) => setBagCategory(e.target.value)}
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          >
                            {bagCategories.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Fiyat (₺) *
                          </label>
                          <input
                            type="number"
                            required
                            min="0"
                            value={bagPrice}
                            onChange={(e) => setBagPrice(e.target.value)}
                            placeholder="Örn. 1250"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Stok Durumu
                        </label>
                        <select
                          value={bagStatus}
                          onChange={(e) => setBagStatus(e.target.value as StockStatus)}
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        >
                          <option value="Stokta">Stokta</option>
                          <option value="Sipariş Üzerine">Sipariş Üzerine</option>
                          <option value="Satıldı">Satıldı</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Malzeme / İp Türü
                        </label>
                        <input
                          type="text"
                          value={bagMaterial}
                          onChange={(e) => setBagMaterial(e.target.value)}
                          placeholder="Örn. Pamuk makrome, rafya, oya ipi..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Ölçüler
                          </label>
                          <input
                            type="text"
                            value={bagDimensions}
                            onChange={(e) => setBagDimensions(e.target.value)}
                            placeholder="Örn. 30 × 28 × 10 cm"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-stone-600">
                            Renk / Desen
                          </label>
                          <input
                            type="text"
                            value={bagColor}
                            onChange={(e) => setBagColor(e.target.value)}
                            placeholder="Örn. Doğal Bej / Turuncu"
                            className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Bakım Talimatı
                        </label>
                        <input
                          type="text"
                          value={bagCare}
                          onChange={(e) => setBagCare(e.target.value)}
                          placeholder="Örn. Elde soğuk suda nazikçe yıkayınız"
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-stone-600">
                          Ürün Açıklaması
                        </label>
                        <textarea
                          rows={3}
                          value={bagDesc}
                          onChange={(e) => setBagDesc(e.target.value)}
                          placeholder="Ürün detayları ve hikâyesi..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                        />
                      </div>

                      <MultiImageUploader
                        images={bagImages}
                        processing={bagImageProcessing}
                        previewOverrides={previewOverrides}
                        label="Ürün Fotoğrafları (Çoklu Seçim) *"
                        onAddFiles={(files) =>
                          processAndAppendImages(files, setBagImageProcessing, setBagImages)
                        }
                        onRemove={(id) =>
                          setBagImages((prev) => prev.filter((img) => img.id !== id))
                        }
                        onSetCover={(id) => setBagImages((prev) => promoteCover(prev, id))}
                        onAiBackground={(id) => handleAiBackground('product', id)}
                        aiEditingImageId={aiBgEditingId}
                      />

                      {renderAiControls('product', bagImageProcessing || bagImages.length === 0)}

                      <button
                        type="submit"
                        disabled={bagImageProcessing || Boolean(aiBgEditingId)}
                        className="w-full rounded-full bg-[#1C1B1A] py-2.5 text-sm font-medium text-white hover:bg-[#8B5E3C] disabled:opacity-60"
                      >
                        {editingBagId ? 'Ürünü Güncelle' : 'Ürünü Listeye Ekle'}
                      </button>
                    </form>
                  </div>

                  {/* Products list */}
                  <div className="space-y-3 lg:col-span-7">
                    <h3 className="font-display text-xl font-semibold">
                      Mevcut Ürünler ({bagItems.length})
                    </h3>
                    {bagItems.map((item) => (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center gap-4 rounded-2xl border bg-white p-3 ${
                          editingBagId === item.id ? 'border-[#8B5E3C]' : 'border-stone-200'
                        }`}
                      >
                        <img
                          src={assetUrl(item.images?.[0] || '', previewOverrides)}
                          alt={item.name}
                          className="h-20 w-20 shrink-0 rounded-lg bg-stone-100 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="text-[11px] font-medium uppercase text-[#8B5E3C]">
                            {item.category}
                            {item.images?.length > 1
                              ? ` • ${item.images.length} fotoğraf`
                              : ''}
                          </span>
                          <h4 className="font-display truncate text-lg font-semibold">
                            {item.name}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              value={item.price}
                              onChange={(e) =>
                                setBagItems(
                                  bagItems.map((b) =>
                                    b.id === item.id
                                      ? { ...b, price: Number(e.target.value) || 0 }
                                      : b
                                  )
                                )
                              }
                              className="w-24 rounded-lg border border-stone-300 px-2 py-1 text-xs font-semibold"
                            />
                            <span className="text-xs text-stone-500">₺</span>
                            <select
                              value={item.status}
                              onChange={(e) =>
                                setBagItems(
                                  bagItems.map((b) =>
                                    b.id === item.id
                                      ? { ...b, status: e.target.value as StockStatus }
                                      : b
                                  )
                                )
                              }
                              className="rounded-lg border border-stone-300 px-2 py-1 text-xs"
                            >
                              <option value="Stokta">Stokta</option>
                              <option value="Sipariş Üzerine">Sipariş Üzerine</option>
                              <option value="Satıldı">Satıldı</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditProduct(item)}
                            title="Düzenle"
                            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-[#1C1B1A]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                !window.confirm(
                                  `"${item.name}" ürününü silmek istiyor musunuz?`
                                )
                              ) {
                                return
                              }
                              if (editingBagId === item.id) resetBagForm()
                              setBagItems(bagItems.filter((b) => b.id !== item.id))
                            }}
                            title="Sil"
                            className="rounded-lg p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SETTINGS */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl space-y-4 rounded-2xl border border-stone-200 bg-white p-6">
                <h3 className="font-display text-2xl font-semibold">
                  Site &amp; İletişim Bilgileri
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Marka Adı
                    </label>
                    <input
                      type="text"
                      value={config.brandName}
                      onChange={(e) =>
                        setConfig({ ...config, brandName: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Konum / Adres
                    </label>
                    <input
                      type="text"
                      value={config.location}
                      onChange={(e) =>
                        setConfig({ ...config, location: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      WhatsApp (905xxxxxxxxx)
                    </label>
                    <input
                      type="text"
                      value={config.whatsappNumber}
                      onChange={(e) =>
                        setConfig({ ...config, whatsappNumber: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Görünen Telefon
                    </label>
                    <input
                      type="text"
                      value={config.phoneDisplay}
                      onChange={(e) =>
                        setConfig({ ...config, phoneDisplay: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Instagram Kullanıcı Adı
                    </label>
                    <input
                      type="text"
                      value={config.instagramHandle}
                      onChange={(e) =>
                        setConfig({ ...config, instagramHandle: e.target.value })
                      }
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      E-posta
                    </label>
                    <input
                      type="email"
                      value={config.email}
                      onChange={(e) => setConfig({ ...config, email: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Alt Başlık (Tagline)
                  </label>
                  <input
                    type="text"
                    value={config.tagline}
                    onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Ana Başlık
                  </label>
                  <input
                    type="text"
                    value={config.heroTitle}
                    onChange={(e) => setConfig({ ...config, heroTitle: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    Ana Açıklama
                  </label>
                  <textarea
                    rows={3}
                    value={config.heroDescription}
                    onChange={(e) =>
                      setConfig({ ...config, heroDescription: e.target.value })
                    }
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-4 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="block text-xs font-semibold uppercase tracking-wider text-[#8B5E3C]">
                        03 / Hikâye &amp; Süreç Bölümü
                      </span>
                      <span className="text-[11px] text-stone-500">
                        Ürün/çalışma ekli olduğunda bu alanda rastgele bir ürününüz kendi açıklamasıyla öne çıkar; ürün yoksa aşağıdaki yedek metin gösterilir.
                      </span>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
                      <input
                        type="checkbox"
                        checked={config.showAbout !== false}
                        onChange={(e) =>
                          setConfig({ ...config, showAbout: e.target.checked })
                        }
                      />
                      Ana sayfada göster
                    </label>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Hikâye &amp; Süreç Başlığı
                    </label>
                    <input
                      type="text"
                      value={config.aboutTitle}
                      onChange={(e) => setConfig({ ...config, aboutTitle: e.target.value })}
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-600">
                      Hikâye &amp; Süreç Yazısı (Paragrafları boş satırla ayırın)
                    </label>
                    <textarea
                      rows={5}
                      value={config.aboutParagraphs.join('\n\n')}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          aboutParagraphs: e.target.value.split('\n\n'),
                        })
                      }
                      className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="block text-xs font-medium text-stone-700">
                          Hikâye &amp; Süreç Fotoğrafı
                        </span>
                        <span className="text-[11px] text-stone-500">
                          {config.aboutImage
                            ? 'Yüklediğiniz özel fotoğraf gösteriliyor'
                            : 'Fotoğraf yüklenmezse yalnızca metin bölümü gösterilir'}
                        </span>
                      </div>
                      {config.aboutImage && (
                        <button
                          type="button"
                          onClick={() => setConfig({ ...config, aboutImage: '' })}
                          className="text-xs font-medium text-stone-500 hover:text-red-600"
                        >
                          Fotoğrafı Kaldır
                        </button>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      {config.aboutImage && (
                        <img
                          src={assetUrl(config.aboutImage, previewOverrides)}
                          alt="Hikâye ve Süreç önizleme"
                          className="h-20 w-20 rounded-xl border border-stone-200 bg-white object-cover"
                        />
                      )}
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-stone-300 bg-white px-4 py-2.5 text-xs font-medium text-stone-700 hover:border-[#8B5E3C]">
                        <Upload className="h-4 w-4 text-[#8B5E3C]" />
                        {aboutImageProcessing
                          ? 'Fotoğraf hazırlanıyor...'
                          : config.aboutImage
                            ? 'Fotoğrafı Değiştir'
                            : 'Özel Fotoğraf Yükle'}
                        <input
                          type="file"
                          accept="image/*,.heic,.heif"
                          className="hidden"
                          onChange={async (e) => {
                            const raw = e.target.files?.[0]
                            e.target.value = ''
                            if (!raw) return
                            setFormError('')
                            setAboutImageProcessing(true)
                            try {
                              const processed = await processImageForWeb(raw)
                              const blobUrl = URL.createObjectURL(processed)
                              createdBlobUrlsRef.current.add(blobUrl)
                              setPendingFilesByUrl((prev) => ({
                                ...prev,
                                [blobUrl]: processed,
                              }))
                              setConfig((prev) => ({ ...prev, aboutImage: blobUrl }))
                            } catch (err) {
                              setFormError(
                                err instanceof Error
                                  ? err.message
                                  : 'Fotoğraf işlenemedi.'
                              )
                            } finally {
                              setAboutImageProcessing(false)
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    disabled={publishing || aboutImageProcessing}
                    onClick={handlePublishAll}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1B1A] py-3 text-sm font-medium text-[#FAF8F5] transition-colors hover:bg-[#8B5E3C] disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {publishing ? 'Yayınlanıyor...' : 'Ayarları Kaydet ve Yayınla'}
                  </button>
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#8B5E3C]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Yapay Zekâ İçerik Asistanı (Gemini)
                    </span>
                    {geminiKey && (
                      <button
                        type="button"
                        onClick={() => saveGeminiKey('')}
                        className="text-xs font-medium text-stone-500 hover:text-red-600"
                      >
                        Anahtarı Kaldır
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Fotoğraf yüklediğinizde başlık, teknik, malzeme ve satış metnini otomatik doldurmak için{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#8B5E3C] underline"
                    >
                      Google AI Studio
                    </a>
                    &apos;dan alacağınız ücretsiz anahtarı girebilirsiniz (yalnızca bu tarayıcıda saklanır).
                  </p>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="password"
                      value={geminiKeyInput}
                      onChange={(e) => setGeminiKeyInput(e.target.value)}
                      placeholder={geminiKey ? 'Kayıtlı anahtar mevcut (değiştirmek için yazın)' : 'AIza...'}
                      className="flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => saveGeminiKey(geminiKeyInput)}
                      className="rounded-xl bg-[#1C1B1A] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B5E3C]"
                    >
                      Kaydet
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[#8B5E3C]">
                    İstatistik &amp; Google Arama Araçları
                  </span>
                  <p className="mt-1 text-xs text-stone-600">
                    Canlı ziyaretçi sayılarını, ürün/WhatsApp tıklamalarını ve Google arama görünürlüğünü buradan takip edebilirsiniz.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <a
                      href="https://analytics.google.com/analytics/web/#/a418210394p566874081/realtime/overview"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#8B5E3C] hover:text-[#8B5E3C]"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Google Analytics (İstatistikler)
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://search.google.com/search-console"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition-colors hover:border-[#8B5E3C] hover:text-[#8B5E3C]"
                    >
                      <Search className="h-3.5 w-3.5" />
                      Google Search Console
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
