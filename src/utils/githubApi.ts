const OWNER = 'dynnst'
const REPO = 'ART'
const BRANCH = 'main'
const API_BASE = `https://api.github.com/repos/${OWNER}/${REPO}`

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

export function buildImagePaths(file: File): {
  fileName: string
  repoPath: string
  publicPath: string
} {
  const safeName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-')
  const fileName = `${Date.now()}-${safeName}`
  return {
    fileName,
    repoPath: `public/images/${fileName}`,
    publicPath: `/images/${fileName}`,
  }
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

export type BatchCommitEntry =
  | { path: string; kind: 'json'; data: unknown }
  | { path: string; kind: 'file'; file: File }
  | { path: string; kind: 'delete' }

async function createBlobSha(
  token: string,
  content: string,
  encoding: 'utf-8' | 'base64'
): Promise<string> {
  const blob = (await githubFetch(`${API_BASE}/git/blobs`, token, {
    method: 'POST',
    body: JSON.stringify({ content, encoding }),
  })) as { sha: string }
  return blob.sha
}

/**
 * Publishes all image uploads, JSON updates, and optional deletions
 * in a single atomic Git commit so GitHub Pages runs only one build.
 */
export async function commitBatchToGitHub(
  token: string,
  entries: BatchCommitEntry[],
  commitMessage: string
): Promise<void> {
  const preparedBlobs: Array<{ path: string; sha: string }> = []
  const deletePaths: string[] = []

  for (const entry of entries) {
    if (entry.kind === 'delete') {
      deletePaths.push(entry.path)
      continue
    }
    if (entry.kind === 'json') {
      const jsonText = JSON.stringify(entry.data, null, 2) + '\n'
      const sha = await createBlobSha(token, jsonText, 'utf-8')
      preparedBlobs.push({ path: entry.path, sha })
      continue
    }
    const buffer = await entry.file.arrayBuffer()
    const base64Content = arrayBufferToBase64(buffer)
    const sha = await createBlobSha(token, base64Content, 'base64')
    preparedBlobs.push({ path: entry.path, sha })
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const refData = (await githubFetch(
      `${API_BASE}/git/ref/heads/${BRANCH}`,
      token
    )) as { object: { sha: string } }
    const latestCommitSha = refData.object.sha

    const commitData = (await githubFetch(
      `${API_BASE}/git/commits/${latestCommitSha}`,
      token
    )) as { tree: { sha: string } }
    const baseTreeSha = commitData.tree.sha

    let existingPaths: Set<string> | null = null
    if (deletePaths.length > 0) {
      const treeData = (await githubFetch(
        `${API_BASE}/git/trees/${baseTreeSha}?recursive=1`,
        token
      )) as { tree: Array<{ path: string }> }
      existingPaths = new Set(treeData.tree.map((item) => item.path))
    }

    const treeEntries: Array<{
      path: string
      mode: '100644'
      type: 'blob'
      sha: string | null
    }> = preparedBlobs.map((item) => ({
      path: item.path,
      mode: '100644',
      type: 'blob',
      sha: item.sha,
    }))

    if (existingPaths) {
      for (const delPath of deletePaths) {
        if (existingPaths.has(delPath)) {
          treeEntries.push({
            path: delPath,
            mode: '100644',
            type: 'blob',
            sha: null,
          })
        }
      }
    }

    const newTree = (await githubFetch(`${API_BASE}/git/trees`, token, {
      method: 'POST',
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    })) as { sha: string }

    const newCommit = (await githubFetch(`${API_BASE}/git/commits`, token, {
      method: 'POST',
      body: JSON.stringify({
        message: commitMessage,
        tree: newTree.sha,
        parents: [latestCommitSha],
      }),
    })) as { sha: string }

    try {
      await githubFetch(`${API_BASE}/git/refs/heads/${BRANCH}`, token, {
        method: 'PATCH',
        body: JSON.stringify({ sha: newCommit.sha }),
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
