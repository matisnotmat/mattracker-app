# MatTracker — GitHub + Google Sheets Setup

Follow these steps once to connect the app to GitHub storage and the optional
Google Sheets sync. After setup, every expense you log is committed to your
GitHub repo as JSON and mirrored to a Google Sheet automatically.

---

## Step 1 — Create (or choose) a GitHub repo

1. Go to **github.com → New repository**.
2. Name it anything (e.g. `mattracker-data`). It can be **private**.
3. Tick **"Add a README"** so the repo isn't empty — you need at least one commit.
4. Click **Create repository**.
5. Go to **Settings → Actions → General** and make sure *"Allow all actions"* is
   selected (the default). This is required for the sync workflow.

---

## Step 2 — Create a GitHub Personal Access Token

1. Go to **github.com → your avatar → Settings → Developer settings →
   Personal access tokens → Tokens (classic) → Generate new token (classic)**.
2. **Note:** `mattracker-app`
3. **Expiration:** No expiration (or 1 year — rotate when it expires).
4. **Scopes:** tick only **`repo`** (full control of private repositories).
5. Click **Generate token** and **copy it immediately** — you won't see it again.

> Keep this token secret. Anyone with it can read and write your repo.

---

## Step 3 — Create the data/ folder in the repo

Run the init script (requires Python 3.9+ and the env vars from step 4):

```bash
cd expense-tracker          # project root
pip install -r scripts/requirements.txt

# Set env vars temporarily (or add them to .env.local first)
export GITHUB_TOKEN=ghp_your_token
export REPO_OWNER=your-username
export REPO_NAME=mattracker-data

python scripts/init_github_repo.py
```

This creates three files committed in a single commit:
- `data/expenses.json`     → `[]`
- `data/smart_buttons.json`→ `[]`
- `data/meta.json`         → `{ "migrated": false, "last_synced": null }`

---

## Step 4 — Add .env.local

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
VITE_GITHUB_TOKEN=ghp_your_token_here
VITE_GITHUB_REPO_OWNER=your-github-username
VITE_GITHUB_REPO_NAME=mattracker-data
```

`.env.local` is already in `.gitignore`. Never commit it.

---

## Step 5 — Set up Google Sheets sync (optional)

Skip this step if you only want GitHub storage without the spreadsheet.

### 5a — Google Cloud service account

1. Go to **console.cloud.google.com → New project** → name it `mattracker`.
2. Go to **APIs & Services → Library** → search **Google Sheets API** → **Enable**.
3. Go to **IAM & Admin → Service Accounts → + Create Service Account**.
   - Name: `mattracker-sync` → **Create and Continue**
   - Role: **Editor** → **Continue → Done**
4. Click the service account → **Keys → Add Key → Create new key → JSON** → download.
5. Note the **email address** shown (format: `name@project.iam.gserviceaccount.com`).

### 5b — Google Sheet

1. Go to **sheets.google.com → + Blank spreadsheet**.
2. Name it: **MatTracker Data**.
3. Create three tabs named **exactly**: `Expenses`, `SmartButtons`, `Meta`.
4. Add header rows:
   - **Expenses row 1:** `id | date | item | category | price | notes | runId | source`
   - **SmartButtons row 1:** `id | label | color | price | category | usageCount`
   - **Meta row 1:** `last_synced`
5. **Share** the sheet with the service account email (Editor access, uncheck "Notify").
6. Copy the **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_HERE/edit`

### 5c — GitHub Actions secrets

In your **data repo** (not the app repo) → **Settings → Secrets and variables →
Actions → New repository secret**:

| Secret name                  | Value                                      |
|------------------------------|--------------------------------------------|
| `GOOGLE_SERVICE_ACCOUNT_JSON`| Paste the entire contents of the JSON key  |
| `SPREADSHEET_ID`             | Your spreadsheet ID                        |

> Tip: Collapse the JSON to a single line before pasting:
> ```bash
> python -c "import json,sys; print(json.dumps(json.load(open(sys.argv[1]))))" key.json
> ```

### 5d — Verify the connection locally (optional)

```bash
# Add to .env.local:
# VITE_SPREADSHEET_ID=your_id
# GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account",...}

python scripts/verify_sheets_connection.py
```

---

## Step 6 — Start the app

```bash
npm run dev
```

On first load the app fetches from GitHub. If you have existing data in
localStorage a **yellow banner** appears offering to migrate it to GitHub — click
**Migrate to GitHub** to copy your data and clear localStorage.

The **cloud icon** in the bottom-right corner of the nav shows sync status:
- Spinning → write in progress
- Red cloud-off → last write failed (hover for details)
- Faint cloud → synced

---

## Step 7 — Test the GitHub Action manually

After data is in the repo, trigger the sync manually:

1. Go to your GitHub repo → **Actions** tab.
2. Select **"Sync expenses to Google Sheets"**.
3. Click **Run workflow → Run workflow**.
4. Watch the logs — the script prints how many rows it wrote to each tab.

From that point on, every time the app commits updated JSON files to `main`,
the Action runs automatically and keeps the Google Sheet in sync.

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| App shows "Loading from GitHub…" forever | `VITE_GITHUB_TOKEN` is wrong or missing |
| Sync icon stays red | 401 → bad token; 409 → SHA conflict (refresh the page); 422 → token lacks `repo` scope |
| Action fails with "Spreadsheet not found" | Sheet not shared with the service account email |
| Action fails with "API not enabled" | Sheets API not enabled in Google Cloud project |
| Migration banner doesn't appear | GitHub files aren't empty, or `meta.migrated` is already `true` |
