/**
 * src/services/github.js
 *
 * Low-level wrapper around the GitHub Contents API.
 * Tracks the SHA of each file so updates work without an extra GET.
 *
 * Public API:
 *   readExpenses()              → Promise<expense[]>
 *   writeExpenses(expenses[])   → Promise<void>
 *   readSmartButtons()          → Promise<button[]>
 *   writeSmartButtons(buttons[])→ Promise<void>
 *   readMeta()                  → Promise<{migrated, last_synced}>
 *   writeMeta(meta)             → Promise<void>
 */

import {
  GITHUB_TOKEN,
  REPO_OWNER,
  REPO_NAME,
  FILE_PATHS,
  isConfigured,
} from '../config/github'

export { isConfigured }

const API_BASE = 'https://api.github.com'

// Current SHA per file — populated on first read, updated after every write.
// Required by the GitHub API to update existing files.
const _sha = {
  expenses:     null,
  smartButtons: null,
  meta:         null,
}

// ── Encoding helpers ──────────────────────────────────────────────────────────

/** UTF-8–safe base64 encode */
function b64Encode(str) {
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
  )
}

/** UTF-8–safe base64 decode */
function b64Decode(b64) {
  return decodeURIComponent(
    atob(b64.replace(/\n/g, ''))
      .split('')
      .map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  )
}

// ── HTTP helpers ──────────────────────────────────────────────────────────────

function buildHeaders() {
  return {
    Authorization:          `Bearer ${GITHUB_TOKEN}`,
    Accept:                 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type':         'application/json',
  }
}

function fileUrl(fileKey) {
  return `${API_BASE}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${FILE_PATHS[fileKey]}`
}

// ── Core read / write ─────────────────────────────────────────────────────────

/**
 * Read one JSON file from the repo.
 * Returns { content, sha } where content is the parsed JS value.
 * Returns { content: null, sha: null } when the file does not exist.
 */
async function readFile(fileKey) {
  const res = await fetch(fileUrl(fileKey), { headers: buildHeaders() })

  if (res.status === 404) return { content: null, sha: null }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(
      `GitHub read "${FILE_PATHS[fileKey]}" failed ${res.status}: ${err.message || ''}`
    )
  }

  const data  = await res.json()
  const value = JSON.parse(b64Decode(data.content))
  _sha[fileKey] = data.sha
  return { content: value, sha: data.sha }
}

/**
 * Write (create or update) one JSON file in the repo.
 * Uses the stored SHA automatically; pass null to force a create.
 */
async function writeFile(fileKey, content, commitMessage) {
  const body = {
    message: commitMessage,
    content: b64Encode(JSON.stringify(content, null, 2)),
    ...(_sha[fileKey] ? { sha: _sha[fileKey] } : {}),
  }

  const res = await fetch(fileUrl(fileKey), {
    method:  'PUT',
    headers: buildHeaders(),
    body:    JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(
      `GitHub write "${FILE_PATHS[fileKey]}" failed ${res.status}: ${err.message || ''}`
    )
  }

  const data = await res.json()
  _sha[fileKey] = data.content.sha
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function readExpenses() {
  const { content } = await readFile('expenses')
  return Array.isArray(content) ? content : []
}

export async function writeExpenses(expenses) {
  await writeFile(
    'expenses',
    expenses,
    `sync: update expenses (${expenses.length} item${expenses.length !== 1 ? 's' : ''})`
  )
}

export async function readSmartButtons() {
  const { content } = await readFile('smartButtons')
  return Array.isArray(content) ? content : []
}

export async function writeSmartButtons(buttons) {
  await writeFile('smartButtons', buttons, 'sync: update smart buttons')
}

export async function readMeta() {
  const { content } = await readFile('meta')
  return content && typeof content === 'object'
    ? content
    : { migrated: false, last_synced: null }
}

export async function writeMeta(meta) {
  await writeFile('meta', meta, 'sync: update meta')
}
