# Google Sheet + Service Account — Setup Guide

Complete all three parts in order before running `verify_sheets_connection.py`.

---

## Part A — Google Cloud Service Account

### 1. Create a project
Go to: https://console.cloud.google.com/

Click the project selector (top bar) → **New Project**
- **Project name:** `mattracker`
- Click **Create**

Make sure the new project is selected in the project selector before continuing.

---

### 2. Enable the Google Sheets API
Go to: **APIs & Services → Library**

Search for `Google Sheets API` → click it → click **Enable**

---

### 3. Create a service account
Go to: **IAM & Admin → Service Accounts → + Create Service Account**

| Field | Value |
|---|---|
| **Service account name** | `mattracker-sync` |
| **Service account ID** | auto-filled — leave it |
| **Description** | MatTracker data sync (optional) |

Click **Create and Continue**.

On the next screen — **Grant this service account access to project**:
- Role: **Editor**

Click **Continue** → **Done**.

---

### 4. Download the JSON key
In the service accounts list, click `mattracker-sync`.

Go to the **Keys** tab → **Add Key → Create new key → JSON** → **Create**.

A `.json` file downloads automatically. **Save it somewhere safe** — you will paste
its contents as a GitHub secret in Part C.

---

### 5. Note the service account email
Still on the service account page, copy the **Email** field.
It looks like: `mattracker-sync@mattracker-XXXXX.iam.gserviceaccount.com`

You will need this in Part B to share the spreadsheet.

---

## Part B — Google Sheet

### 1. Create the spreadsheet
Go to: https://sheets.google.com

Click **+** (Blank spreadsheet).
Name it: **MatTracker Data**

---

### 2. Create three tabs
At the bottom of the sheet, rename `Sheet1` to `Expenses`.
Click **+** to add two more tabs named exactly `SmartButtons` and `Meta`.

Tab names are case-sensitive. They must be exactly:
- `Expenses`
- `SmartButtons`
- `Meta`

---

### 3. Add header rows

**Expenses** (row 1, one value per column):
```
id | date | item | category | price | notes | runId | source
```

**SmartButtons** (row 1):
```
id | label | color | price | category | usageCount
```

**Meta** (row 1):
```
last_synced
```

---

### 4. Share the sheet with the service account
Click **Share** (top-right corner of the sheet).

Paste the service account email from Part A step 5.
Set access to **Editor**.
Uncheck "Notify people" (the service account has no inbox).
Click **Share**.

---

### 5. Copy the Spreadsheet ID
Look at the URL in your browser:
```
https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_HERE/edit#gid=0
```

Copy the long string between `/d/` and `/edit`. That is your Spreadsheet ID.

---

### 6. Add to environment files

Add to `.env.local`:
```
VITE_SPREADSHEET_ID=your_spreadsheet_id_here
```

Add to GitHub repo secrets (**Settings → Secrets and variables → Actions → New secret**):
| Name | Value |
|---|---|
| `SPREADSHEET_ID` | your spreadsheet ID |

---

## Part C — GitHub Action Secret (service account JSON)

### 1. Add the JSON key as a GitHub secret
In your GitHub repo:
**Settings → Secrets and variables → Actions → New repository secret**

| Field | Value |
|---|---|
| **Name** | `GOOGLE_SERVICE_ACCOUNT_JSON` |
| **Secret** | Paste the **entire contents** of the downloaded `.json` key file |

The JSON will be a single large object starting with `{"type":"service_account",...}`.
Paste it exactly as-is — no extra quoting needed in the GitHub UI.

---

### 2. (Local testing only) Add to .env.local
To run `verify_sheets_connection.py` locally, add the JSON **as a single line**:

```
GOOGLE_SERVICE_ACCOUNT_JSON={"type":"service_account","project_id":"..."}
```

Because `.env` files don't support multi-line values, collapse the JSON to one line
before pasting. Use a tool like https://www.text-fixer.com/tools/remove-line-breaks.php
or run: `python -c "import json,sys; print(json.dumps(json.load(open(sys.argv[1]))))" your-key-file.json`

---

## Verify the connection

Once all three parts are done:

```bash
cd expense-tracker
pip install -r scripts/requirements.txt
python scripts/verify_sheets_connection.py
```

Expected output:
```
  Connected to: "MatTracker Data"
  Tabs found:   ['Expenses', 'Meta', 'SmartButtons']
  ...
  Connected to "MatTracker Data" — all checks passed.
```

If you see an error, the script will print the likely cause and what to fix.

---

## Share Sheet with Service Account

Before the scripts can read or write your sheet, you must grant the service
account access.

1. Open your Google Sheet:
   `https://docs.google.com/spreadsheets/d/1awdgBNOYS2W94iNnXk11pZgOABSsfS5WoPpPejm2_CI/edit`

2. Click the **Share** button (top-right corner).

3. In the "Add people and groups" field, paste your service account email.
   Format: `mattracker-sync@YOUR-PROJECT-ID.iam.gserviceaccount.com`
   > Not sure what it is? Run `python scripts/setup_sheet.py` — it prints the
   > email at the end of its output.

4. Set the role to **Editor**.

5. **Uncheck** "Notify people" (the service account has no inbox).

6. Click **Share**.

---

## Adding Secrets to GitHub

These secrets let the GitHub Action write to your Google Sheet automatically
whenever expenses are updated.

1. Go to your GitHub repository (the one that holds the `data/` files).

2. Click **Settings → Secrets and variables → Actions**.

3. Click **New repository secret** and add the first secret:
   - **Name:** `SPREADSHEET_ID`
   - **Value:** `1awdgBNOYS2W94iNnXk11pZgOABSsfS5WoPpPejm2_CI`
   - Click **Add secret**.

4. Click **New repository secret** again for the second secret:
   - **Name:** `GOOGLE_SERVICE_ACCOUNT_JSON`
   - **Value:** Open the `.json` key file you downloaded in Step 1 in a text
     editor, select **all**, copy, and paste the entire contents.
     It starts with `{"type": "service_account", ...}`.
   - Click **Add secret**.

> **Tip — if the GitHub UI rejects multi-line JSON, collapse it first:**
> ```bash
> python -c "import json,sys; print(json.dumps(json.load(open(sys.argv[1]))))" your-key-file.json
> ```
> Paste the single-line output as the secret value.
