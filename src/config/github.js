/**
 * Central configuration for the GitHub storage integration.
 * All values come from Vite env vars so nothing is hard-coded.
 * Add a .env.local (see .env.example) to enable the integration.
 */

export const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN
export const REPO_OWNER   = import.meta.env.VITE_GITHUB_REPO_OWNER
export const REPO_NAME    = import.meta.env.VITE_GITHUB_REPO_NAME

export const FILE_PATHS = {
  expenses:     'data/expenses.json',
  smartButtons: 'data/smart_buttons.json',
  meta:         'data/meta.json',
}

/** Returns true when all three required env vars are present. */
export const isConfigured = () =>
  Boolean(GITHUB_TOKEN && REPO_OWNER && REPO_NAME)
