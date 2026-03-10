# Vercel Deployment Setup

MatTracker deploys automatically to Vercel on every push to `main`.
Follow these steps once to connect the project.

---

## Step 1 — Create a free Vercel account

Go to https://vercel.com and sign up with your GitHub account.
No credit card required. The Hobby (free) plan is permanent.

---

## Step 2 — Install Vercel CLI

```bash
npm i -g vercel
```

Verify: `vercel --version`

---

## Step 3 — Link the project

In the project root (`expense-tracker/`):

```bash
vercel link
```

Answer the prompts:
- **Set up and deploy?** → Yes
- **Which scope?** → your Vercel account
- **Link to existing project?** → No (create new)
- **Project name?** → `mattracker` (or anything you like)
- **In which directory?** → `.` (current directory)

This creates a `.vercel/project.json` file locally.

---

## Step 4 — Get your Vercel token

1. Go to: https://vercel.com/account/tokens
2. Click **Create Token**
3. Name: `mattracker-deploy`
4. Scope: **Full Account**
5. Copy the token — you won't see it again

---

## Step 5 — Get org and project IDs

After running `vercel link`, open `.vercel/project.json`:

```json
{
  "orgId":     "team_xxxxxxxxxxxx",
  "projectId": "prj_xxxxxxxxxxxx"
}
```

Copy both values.

---

## Step 6 — Add GitHub Actions secrets

In your **app repo** (the one with the source code) →
Settings → Secrets and variables → Actions → New repository secret:

| Name               | Value                          |
|--------------------|-------------------------------|
| `VERCEL_TOKEN`     | token from Step 4              |
| `VERCEL_ORG_ID`    | `orgId` from project.json      |
| `VERCEL_PROJECT_ID`| `projectId` from project.json  |
| `VITE_GITHUB_TOKEN`| your GitHub PAT (ghp_...)      |
| `VITE_GITHUB_REPO_OWNER` | `matisnotmat`            |
| `VITE_GITHUB_REPO_NAME`  | `Expense-Tracker2`       |
| `VITE_SPREADSHEET_ID`    | `1awdgBNOYS2W94iNnXk11pZgOABSsfS5WoPpPejm2_CI` |
| `VITE_APP_PIN`     | your chosen 4-digit PIN        |

---

## Step 7 — Set environment variables in Vercel dashboard

Go to: https://vercel.com/dashboard → your project →
**Settings → Environment Variables**

Add all `VITE_` variables with their values (same as above).
Set environment to **Production + Preview + Development**.

This is required because Vite bakes env vars into the bundle at build time.

---

## Step 8 — First deploy

Push any commit to `main` — the GitHub Action will build and deploy automatically.

Or trigger manually:
1. Go to your GitHub repo → **Actions** tab
2. Select **Deploy to Vercel**
3. Click **Run workflow**

The commit will get a comment with the live URL once deployment succeeds.

---

## Step 9 — Share with family

1. Copy the Vercel URL (e.g. `https://mattracker.vercel.app`)
2. Share the URL + the 4-digit PIN with family members
3. On iPhone: open in Safari → Share → Add to Home Screen
4. On Android: open in Chrome → menu → Add to Home Screen

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Build fails with "missing env var" | Add all `VITE_` secrets to GitHub Actions secrets |
| App loads but shows blank after PIN | VITE_APP_PIN env var not set in Vercel dashboard |
| Sync icon always red on Vercel | VITE_GITHUB_TOKEN not set in Vercel env vars |
| 404 on page refresh | vercel.json rewrite rule not applied — redeploy |
