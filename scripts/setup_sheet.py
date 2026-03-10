"""
setup_sheet.py
--------------
One-time setup script. Creates or verifies the three required tabs in the
MatTracker Google Sheet and adds header rows if they are missing.

Safe to re-run: does NOT overwrite any existing data rows.

Credentials are read from (in priority order):
  1. A local file named  service_account.json  (easiest for local testing)
  2. The env var         GOOGLE_SERVICE_ACCOUNT_JSON  (used by GitHub Actions)

Spreadsheet ID is read from:
  VITE_SPREADSHEET_ID  or  SPREADSHEET_ID  environment variables,
  OR falls back to the hard-coded value below.

Usage:
    pip install -r scripts/requirements.txt
    python scripts/setup_sheet.py
"""

import json
import os
import sys

import gspread
from dotenv import load_dotenv
from google.oauth2.service_account import Credentials

load_dotenv(".env.local")
load_dotenv(".env")

# ── Hard-coded fallback (your spreadsheet) ────────────────────────────────────
DEFAULT_SPREADSHEET_ID = "1awdgBNOYS2W94iNnXk11pZgOABSsfS5WoPpPejm2_CI"

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.readonly",
]

# ── Expected structure ────────────────────────────────────────────────────────
TABS = {
    "Expenses":     ["id", "date", "item", "category", "price", "notes", "runId", "source"],
    "SmartButtons": ["id", "label", "color", "price", "category", "usageCount"],
    "Meta":         ["last_synced"],
}


# ── Credential helpers ────────────────────────────────────────────────────────

def load_credentials() -> Credentials:
    """
    Try service_account.json first (local dev), then GOOGLE_SERVICE_ACCOUNT_JSON
    env var (CI / GitHub Actions).
    """
    local_file = "service_account.json"

    if os.path.exists(local_file):
        print(f"  Loading credentials from {local_file}")
        with open(local_file, encoding="utf-8") as f:
            info = json.load(f)
        return Credentials.from_service_account_info(info, scopes=SCOPES)

    raw = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")
    if raw:
        print("  Loading credentials from GOOGLE_SERVICE_ACCOUNT_JSON env var")
        try:
            info = json.loads(raw)
        except json.JSONDecodeError as e:
            sys.exit(f"ERROR: GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON: {e}")
        return Credentials.from_service_account_info(info, scopes=SCOPES)

    sys.exit(
        "ERROR: No credentials found.\n"
        "Either:\n"
        "  • Place your service account JSON key file at: service_account.json\n"
        "  • Or set GOOGLE_SERVICE_ACCOUNT_JSON in .env.local"
    )


def get_spreadsheet_id() -> str:
    sid = (
        os.environ.get("VITE_SPREADSHEET_ID")
        or os.environ.get("SPREADSHEET_ID")
        or DEFAULT_SPREADSHEET_ID
    )
    return sid.strip()


# ── Sheet helpers ─────────────────────────────────────────────────────────────

def ensure_tab(sh, tab_name: str):
    """Return worksheet named `tab_name`, creating it if it doesn't exist."""
    existing = {ws.title for ws in sh.worksheets()}
    if tab_name not in existing:
        ws = sh.add_worksheet(title=tab_name, rows=1000, cols=26)
        print(f"  [OK] Created tab: {tab_name}")
        return ws, True   # (worksheet, just_created)
    return sh.worksheet(tab_name), False


def ensure_header(ws, expected_headers: list):
    """
    Add the header row if row 1 is empty.
    Does NOT touch any row below row 1.
    """
    first_row = ws.row_values(1)
    if first_row:
        # Headers already present — verify they match
        if first_row == expected_headers:
            print(f"    Headers already correct.")
        else:
            print(f"    WARNING: Row 1 content differs from expected.")
            print(f"      Expected: {expected_headers}")
            print(f"      Found:    {first_row}")
            print(f"    Skipping — not overwriting existing content.")
        return

    ws.update([expected_headers], "A1")
    print(f"    Added headers: {expected_headers}")


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    print("\nSetting up MatTracker Google Sheet tabs...\n")

    creds = load_credentials()
    spreadsheet_id = get_spreadsheet_id()
    print(f"  Spreadsheet ID: {spreadsheet_id}\n")

    try:
        gc = gspread.authorize(creds)
    except Exception as e:
        sys.exit(
            f"ERROR: Could not authorize with Google.\n"
            f"Make sure the Google Sheets API is enabled in your Cloud project.\n"
            f"Details: {e}"
        )

    try:
        sh = gc.open_by_key(spreadsheet_id)
    except gspread.exceptions.SpreadsheetNotFound:
        sa_email = "your-service-account@project.iam.gserviceaccount.com"
        try:
            info = json.loads(os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "{}"))
            sa_email = info.get("client_email", sa_email)
        except Exception:
            pass
        sys.exit(
            f"ERROR: Spreadsheet not found (ID: {spreadsheet_id}).\n"
            f"Make sure you have shared the sheet with the service account:\n"
            f"  {sa_email}\n"
            f"Share → Editor → Uncheck 'Notify people' → Share."
        )
    except Exception as e:
        sys.exit(f"ERROR: Could not open spreadsheet.\nDetails: {e}")

    print(f"  Connected to: \"{sh.title}\"\n")

    for tab_name, headers in TABS.items():
        print(f"  [{tab_name}]")
        ws, created = ensure_tab(sh, tab_name)
        if not created:
            print(f"    Tab already exists.")
        ensure_header(ws, headers)

        # Report current row count (excluding header)
        all_rows = ws.get_all_values()
        data_rows = len(all_rows) - 1 if len(all_rows) > 0 else 0
        print(f"    Data rows: {max(0, data_rows)}\n")

    print("  Setup complete. Your sheet is ready for the MatTracker sync.\n")

    # Print the service account email so the user knows what to share with
    try:
        raw = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON", "")
        if not raw and os.path.exists("service_account.json"):
            with open("service_account.json") as f:
                raw = f.read()
        info = json.loads(raw)
        email = info.get("client_email", "")
        if email:
            print(f"  Service account email (share your sheet with this):")
            print(f"    {email}\n")
    except Exception:
        pass


if __name__ == "__main__":
    main()
