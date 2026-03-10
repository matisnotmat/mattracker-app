# GitHub Personal Access Token — Setup Guide

Follow these steps exactly to create the token MatTracker needs to read and write
data files in your GitHub repository.

---

## Steps

### 1. Open the token creation page
Go to:
**github.com → your avatar (top-right) → Settings → Developer Settings →
Personal Access Tokens → Tokens (classic) → Generate new token (classic)**

Direct link: https://github.com/settings/tokens/new

---

### 2. Fill in the form

| Field | Value |
|---|---|
| **Note** | `mattracker-app` |
| **Expiration** | No expiration *(see tradeoff note below)* or 1 year |
| **Scopes** | ☑ `repo` (the top-level checkbox — this grants full repo read/write) |

> **Expiration tradeoff:**
> - *No expiration* — convenient but the token never auto-rotates. Treat it like a password.
> - *1 year* — safer; you'll need to regenerate and update your `.env.local` when it expires.

Only check `repo`. Leave everything else unchecked.

---

### 3. Generate and copy the token

Click **Generate token**. GitHub shows the token **once only**.
Copy it immediately — you cannot view it again after leaving the page.

---

### 4. Add it to your local environment

Open (or create) `.env.local` in the root of the expense-tracker project and add:

```
GITHUB_TOKEN=ghp_yourTokenHere
REPO_OWNER=your-github-username
REPO_NAME=your-repo-name
```

---

### 5. Add it to GitHub Actions secrets (for CI use)

In your GitHub repo:
**Settings → Secrets and variables → Actions → New repository secret**

| Field | Value |
|---|---|
| **Name** | `GITHUB_TOKEN_WRITE` |
| **Secret** | paste the token |

> Note: GitHub already injects a read-only `GITHUB_TOKEN` secret automatically into
> Actions. The `GITHUB_TOKEN_WRITE` secret you create here is the one with write
> access, used only when the Action needs to commit data back to the repo.

---

## Security rules

- **Never commit `.env.local`** — it contains your token in plain text.
  The `.gitignore` already excludes it (see below).
- This token has **write access to your entire repository**. Treat it like a password.
- If you suspect it was exposed, go to GitHub → Settings → Developer Settings →
  Personal Access Tokens, find `mattracker-app`, and click **Regenerate** or **Delete**.

### Confirm .gitignore is correct

Your `.gitignore` should contain:

```
.env
.env.local
*-service-account.json
```

Run `git status` before any commit — if `.env.local` appears as an untracked file,
something is wrong with your `.gitignore`.
