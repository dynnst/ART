const OWNER = 'dynnst'
const REPO = 'ART'
const BRANCH = 'main'
const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}`

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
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

async function githubFetch(url: string, token: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}))
    const message = (errBody as { message?: string }).message || `HTTP ${res.status}`
    const error = new Error(message) as Error & { status?: number }
    error.status = res.status
    throw error
  }

  return res.json()
}

export async function verifyGitHubToken(token: string): Promise<string> {
  const repoData = (await githubFetch(API_BASE, token)) as {
    permissions?: { push?: boolean }
    owner?: { login?: string }
  }
  if (!repoData.permissions?.push) {
    throw new Error('Bu anahtarın dynnst/ART reposuna yazma (push) yetkisi yok.')
  }
  return repoData.owner?.login || OWNER
}

export async function uploadImageToGitHub(token: string, file: File): Promise<string> {
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-')
  const fileName = `${Date.now()}-${safeName}`
  const repoPath = `public/images/${fileName}`

  const buffer = await file.arrayBuffer()
  const base64Content = arrayBufferToBase64(buffer)

  await githubFetch(`${API_BASE}/contents/${repoPath}`, token, {
    method: 'PUT',
    body: JSON.stringify({
      message: `media: upload ${fileName}`,
      content: base64Content,
      branch: BRANCH,
    }),
  })

  return `/images/${fileName}`
}

function base64ToUtf8(base64: string): string {
  const binary = atob(base64.replace(/\n/g, ''))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export async function fetchJsonFromGitHub<T>(token: string, repoPath: string): Promise<T> {
  const data = (await githubFetch(
    `${API_BASE}/contents/${repoPath}?ref=${BRANCH}`,
    token
  )) as { content: string }
  return JSON.parse(base64ToUtf8(data.content)) as T
}

export async function commitJsonFile(
  token: string,
  repoPath: string,
  data: unknown,
  commitMessage: string
): Promise<void> {
  const jsonText = JSON.stringify(data, null, 2) + '\n'
  const base64Content = utf8ToBase64(jsonText)

  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = (await githubFetch(
      `${API_BASE}/contents/${repoPath}?ref=${BRANCH}`,
      token
    )) as { sha: string }

    try {
      await githubFetch(`${API_BASE}/contents/${repoPath}`, token, {
        method: 'PUT',
        body: JSON.stringify({
          message: commitMessage,
          content: base64Content,
          sha: existing.sha,
          branch: BRANCH,
        }),
      })
      return
    } catch (err) {
      const status = (err as { status?: number }).status
      const isConflict = status === 409 || status === 422
      if (isConflict && attempt < 2) {
        await new Promise((r) => setTimeout(r, 400))
        continue
      }
      throw err
    }
  }
}
