"""
sync_to_sheets.py
-----------------
Reads data/expenses.json and data/smart_buttons.json from the checked-out
repository and writes them to a Google Sheet via a service account.

Tabs written:
  Expenses     — id | date | item | category | price | notes | runId | source
  SmartButtons — id | label | color | price | category | usageCount
  Meta         — last_synced timestamp in A1

The date column in Expenses is formatted as YYYY-MM-DD for readability.

Environment variables (set via GitHub Action secrets or .env.local):
  GOOGLE_SERVICE_ACCOUNT_JSON  — full JSON of the service-account key file
  SPREADSHEET_ID               — the ID from the Google Sheet URL
"""

import json
import os
import sys
from datetime import datetime, timezone

import gspread
from dotenv import load_dotenv
from google.oauth2.service_account import Credentials

load_dotenv(".env.local")
load_dotenv(".env")

# ── Config ────────────────────────────────────────────────────────────────────

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive.readonly",
]

EXPENSE_HEADERS    = ["id", "date", "item", "category", "price", "notes", "runId", "source"]
SB_HEADERS         = ["id", "label", "color", "price", "category", "usageCount"]

EXPENSES_FILE      = "data/expenses.json"
SMART_BUTTONS_FILE = "data/smart_buttons.json"


# ── Helpers ───────────────────────────────────────────────────────────────────

def require_env(name: str) -> str:
    value = os.environ.get(name)
    if not value:
        sys.exit(
            f"ERROR: {name} is not set.\n"
            f"Add it to .env.local or configure it as a GitHub Actions secret."
        )
    return value


def read_json(path: str):
    if not os.path.exists(path):
        sys.exit(
            f"ERROR: {path} not found.\n"
            f"Run scripts/init_github_repo.py to create the data/ files first."
        )
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def format_date(iso_str: str) -> str:
    """Convert ISO 8601 string to YYYY-MM-DD.  Returns original on failure."""
    if not iso_str:
        return ""
    try:
        return iso_str[:10]          # "2026-03-09T12:00:00.000Z" → "2026-03-09"
    except Exception:
        return iso_str


def ensure_tab(spreadsheet, name: str):
    """Return the worksheet named `name`, creating it if it doesn't exist."""
    titles = {ws.title for ws in spreadsheet.worksheets()}
    if name not in titles:
        spreadsheet.add_worksheet(title=name, rows=1000, cols=26)
        print(f"  Created tab: {name}")
    return spreadsheet.worksheet(name)


def overwrite_tab(ws, headers: list, rows: list):
    """Clear and rewrite a worksheet with a header row + data rows."""
    ws.clear()
    all_rows = [headers]
    for item in rows:
        all_rows.append([str(item.get(h, "") or "") for h in headers])
    if all_rows:
        ws.update(all_rows, "A1")


# ── Main ──────────────────────────────────────────────────────────────────────

def main():
    print("\nSyncing MatTracker data to Google Sheets…\n")

    # Auth
    sa_json = require_env("GOOGLE_SERVICE_ACCOUNT_JSON")
    spreadsheet_id = require_env("SPREADSHEET_ID")

    try:
        info  = json.loads(sa_json)
    except json.JSONDecodeError as e:
        sys.exit(f"ERROR: GOOGLE_SERVICE_ACCOUNT_JSON is not valid JSON: {e}")

    creds = Credentials.from_service_account_info(info, scopes=SCOPES)

    try:
        gc = gspread.authorize(creds)
        sh = gc.open_by_key(spreadsheet_id)
    except gspread.exceptions.SpreadsheetNotFound:
        sys.exit(
            "ERROR: Spreadsheet not found.\n"
            "Check SPREADSHEET_ID and that the sheet is shared with the service account email."
        )
    except Exception as e:
        sys.exit(f"ERROR: Could not connect to Google Sheets: {e}")

    print(f"  Connected: \"{sh.title}\"")

    # Read source data
    expenses      = read_json(EXPENSES_FILE)
    smart_buttons = read_json(SMART_BUTTONS_FILE)

    # Format dates in expenses
    for exp in expenses:
        exp["date"] = format_date(exp.get("date", ""))

    # Write Expenses tab
    ws_exp = ensure_tab(sh, "Expenses")
    overwrite_tab(ws_exp, EXPENSE_HEADERS, expenses)
    print(f"  Expenses:     {len(expenses)} row(s) written")

    # Write SmartButtons tab
    ws_sb = ensure_tab(sh, "SmartButtons")
    overwrite_tab(ws_sb, SB_HEADERS, smart_buttons)
    print(f"  SmartButtons: {len(smart_buttons)} row(s) written")

    # Write Meta tab — just a last-synced timestamp in A1
    ws_meta = ensure_tab(sh, "Meta")
    ws_meta.clear()
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    ws_meta.update([["last_synced"], [now]], "A1")
    print(f"  Meta:         last_synced = {now}")

    print(f"\n  Sync complete.\n")


if __name__ == "__main__":
    main()
