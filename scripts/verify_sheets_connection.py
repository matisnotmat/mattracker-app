"""
verify_sheets_connection.py
---------------------------
Confirms the service account can reach the MatTracker Google Sheet and read
all three required tabs (Expenses, SmartButtons, Meta).

Credentials are read from (in priority order):
  1. A local file named  service_account.json
  2. The env var         GOOGLE_SERVICE_ACCOUNT_JSON

Usage:
    pip install -r scripts/requirements.txt
    python scripts/verify_sheets_connection.py
"""

import json
import os
import sys

import gspread
from dotenv import load_dotenv
from google.oauth2.service_account import Credentials

load_dotenv(".env.local")
load_dotenv(".env")

DEFAULT_SPREADSHEET_ID = "1awdgBNOYS2W94iNnXk11pZgOABSsfS5WoPpPejm2_CI"

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.readonly",
]

REQUIRED_TABS = {"Expenses", "SmartButtons", "Meta"}


# ── Credential helpers ────────────────────────────────────────────────────────

def load_credentials() -> tuple:
    """Returns (Credentials, client_email)."""
    local_file = "service_account.json"

    if os.path.exists(local_file):
        with open(local_file, encoding="utf-8") as f:
            info = json.load(f)
        return Credentials.from_service_account_info(info, scopes=SCOPES), info.get("client_email", "")

    raw = os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")
    if raw:
        try:
            info = json.loads(raw)
        except json.JSONDecodeError as e:
            sys.exit(
                f"ERROR: GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON.\n"
                f"Details: {e}\n"
                f"Tip: collapse the JSON to a single line before pasting into .env.local:\n"
                f"  python -c \"import json,sys; print(json.dumps(json.load(open(sys.argv[1]))))\" key.json"
            )
        return Credentials.from_service_account_info(info, scopes=SCOPES), info.get("client_email", "")

    sys.exit(
        "ERROR: No service account credentials found.\n"
        "Either:\n"
        "  • Place your downloaded JSON key file at: service_account.json\n"
        "  • Or add to .env.local:\n"
        "      GOOGLE_SERVICE_ACCOUNT_JSON={\"type\":\"service_account\",...}"
    )


def get_spreadsheet_id() -> str:
    sid = (
        os.environ.get("VITE_SPREADSHEET_ID")
        or os.environ.get("SPREADSHEET_ID")
        or DEFAULT_SPREADSHEET_ID
    )
    return sid.strip()


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    print("\nVerifying Google Sheets connection...\n")

    creds, sa_email = load_credentials()
    spreadsheet_id  = get_spreadsheet_id()

    print(f"  Spreadsheet ID : {spreadsheet_id}")
    if sa_email:
        print(f"  Service account: {sa_email}")
    print()

    # Authorize
    try:
        gc = gspread.authorize(creds)
    except Exception as e:
        sys.exit(
            f"ERROR: Could not authorize with Google.\n"
            f"Likely cause: Google Sheets API is not enabled for your project.\n"
            f"Fix: console.cloud.google.com → APIs & Services → Library → "
            f"Google Sheets API → Enable\n"
            f"Details: {e}"
        )

    # Open spreadsheet
    try:
        sh = gc.open_by_key(spreadsheet_id)
    except gspread.exceptions.SpreadsheetNotFound:
        sys.exit(
            f"ERROR: Spreadsheet not found.\n"
            f"Likely causes:\n"
            f"  1. SPREADSHEET_ID is wrong — check the URL:\n"
            f"       https://docs.google.com/spreadsheets/d/<ID>/edit\n"
            f"       Your ID: {spreadsheet_id}\n"
            f"  2. Sheet not shared with the service account.\n"
            f"       Fix: open the sheet → Share → paste this email → Editor:\n"
            f"       {sa_email or 'your-service-account@project.iam.gserviceaccount.com'}"
        )
    except gspread.exceptions.APIError as e:
        status = getattr(e, 'response', None)
        code   = status.status_code if status else "?"
        if code == 403:
            sys.exit(
                f"ERROR: 403 Forbidden — service account does not have access.\n"
                f"Fix: open the sheet → Share → paste this email → Editor:\n"
                f"  {sa_email or 'your-service-account@project.iam.gserviceaccount.com'}"
            )
        elif code == 404:
            sys.exit(
                f"ERROR: 404 Not Found — spreadsheet ID is incorrect.\n"
                f"Your ID: {spreadsheet_id}\n"
                f"Check VITE_SPREADSHEET_ID in .env.local."
            )
        else:
            sys.exit(f"ERROR: Google Sheets API error {code}.\nDetails: {e}")
    except Exception as e:
        sys.exit(f"ERROR: Unexpected error opening spreadsheet.\nDetails: {e}")

    print(f"  [OK] Connected to MatTracker Data")
    print(f"    Title: \"{sh.title}\"")

    # Check tabs
    existing = {ws.title for ws in sh.worksheets()}
    missing  = REQUIRED_TABS - existing

    if missing:
        print(f"\n  [!!] Missing required tab(s): {sorted(missing)}")
        print(  "    Run:  python scripts/setup_sheet.py  to create them.")
        sys.exit(1)

    print(f"\n  Tabs:")
    for tab_name in sorted(REQUIRED_TABS):
        ws        = sh.worksheet(tab_name)
        all_rows  = ws.get_all_values()
        row_count = len(all_rows)
        data_rows = max(0, row_count - 1)
        header    = all_rows[0] if row_count > 0 else []
        print(f"    [OK] {tab_name:<14} {data_rows} data row(s)   headers: {header}")

    print(f"\n  [OK] All checks passed — sheet is ready for MatTracker sync.\n")


if __name__ == "__main__":
    main()
