/**
 * githubApi.js
 * Thin wrapper around the GitHub Contents API for reading and writing the
 * three data JSON files stored in data/ of the configured repository.
 *
 * All config is pulled from Vite env vars (VITE_GITHUB_TOKEN, VITE_REPO_OWNER,
 * VITE_REPO_NAME) so nothing is hard-coded. If any var is missing the helpers
 * return early without throwing, keeping the app fully functional offline.
 */

const BASE = 'https://api.github.com'

function cfg() {
  return {
    token: import.meta.env.VITE_GITHUB_TOKEN,
    owner: import.meta.env.VITE_REPO_OWNER,
    repo:  import.meta.env.VITE_REPO_NAME,
  }
}

function headers() {
  return {
    Authorization: `token ${cfg().token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  }
}

/** Returns true only when all three env vars are present. */
export function isConfigured() {
  const { token, owner, repo } = cfg()
  return !!(token && owner && repo)
}

/**
 * Read a JSON file from the repo.
 * @returns {{ content: any, sha: string }}
 */
export async function readFile(path) {
  const { owner, repo } = cfg()
  const res = await fetch(`${BASE}/repos/${owner}/${repo}/contents/${path}`, {
    headers: headers(),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`GitHub read "${path}" failed ${res.status}: ${err.message || ''}`)
  }
  const data = await res.json()
  // GitHub returns content as base64 with line-breaks — strip them before decoding
  const raw = atob(data.content.replace(/\n/g, ''))
  // Handle non-ASCII chars that survive base64 round-trip
  const decoded = decodeURIComponent(
    raw.split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
  )
  return { content: JSON.parse(decoded), sha: data.sha }
}

/**
 * Write (create or update) a JSON file in the repo.
 * @param {string}  path    e.g. "data/expenses.json"
 * @param {any}     content value to serialise
 * @param {string|null} sha current SHA (null when creating for the first time)
 * @param {string}  message commit message
 * @returns {string} the new SHA of the file
 */
export async function writeFile(path, content, sha, message) {
  const { owner, repo } = cfg()
  const json = JSON.stringify(content, null, 2)
  // Encode to base64 safely (handles Unicode)
  const encoded = btoa(
    encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode(parseInt(p1, 16))
    )
  )
  const body = { message, content: encoded, ...(sha ? { sha } : {}) }
  const res = await fetch(`${BASE}/repos/${owner}/${repo}/contents/${path}`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`GitHub write "${path}" failed ${res.status}: ${err.message || ''}`)
  }
  const data = await res.json()
  return data.content.sha
}
