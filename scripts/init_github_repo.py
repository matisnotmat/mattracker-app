"""
init_github_repo.py
-------------------
Initializes the data/ folder in your GitHub repo with the three JSON files
needed by MatTracker. Safe to re-run: skips files that already exist.

Usage:
    pip install -r requirements.txt
    python scripts/init_github_repo.py
"""

import base64
import json
import os
import sys

import requests
from dotenv import load_dotenv

load_dotenv(".env.local")
load_dotenv(".env")

GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN")
REPO_OWNER   = os.environ.get("REPO_OWNER")
REPO_NAME    = os.environ.get("REPO_NAME")

MISSING = [k for k, v in {
    "GITHUB_TOKEN": GITHUB_TOKEN,
    "REPO_OWNER":   REPO_OWNER,
    "REPO_NAME":    REPO_NAME,
}.items() if not v]

if MISSING:
    sys.exit(f"ERROR: Missing environment variables: {', '.join(MISSING)}\n"
             f"Set them in .env.local or export them before running this script.")

API_BASE = "https://api.github.com"
HEADERS  = {
    "Authorization": f"token {GITHUB_TOKEN}",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}

FILES = {
    "data/expenses.json":     json.dumps([], indent=2),
    "data/smart_buttons.json": json.dumps([], indent=2),
    "data/meta.json":         json.dumps(
        {"migrated": False, "last_synced": None}, indent=2
    ),
}

COMMIT_MESSAGE = "chore: initialize data files"


def file_exists(path: str) -> bool:
    url = f"{API_BASE}/repos/{REPO_OWNER}/{REPO_NAME}/contents/{path}"
    r = requests.get(url, headers=HEADERS)
    return r.status_code == 200


def create_file(path: str, content: str) -> str:
    url = f"{API_BASE}/repos/{REPO_OWNER}/{REPO_NAME}/contents/{path}"
    encoded = base64.b64encode(content.encode()).decode()
    payload = {
        "message": COMMIT_MESSAGE,
        "content": encoded,
    }
    r = requests.put(url, headers=HEADERS, json=payload)
    if r.status_code not in (200, 201):
        sys.exit(
            f"ERROR: Failed to create {path}\n"
            f"Status: {r.status_code}\n"
            f"Response: {r.text}"
        )
    html_url = r.json()["content"]["html_url"]
    return html_url


def main():
    print(f"\nInitializing data files in {REPO_OWNER}/{REPO_NAME} ...\n")

    created = []
    skipped = []

    for path, content in FILES.items():
        if file_exists(path):
            print(f"  SKIP  {path}  (already exists — not overwriting)")
            skipped.append(path)
        else:
            html_url = create_file(path, content)
            print(f"  OK    {path}")
            print(f"        {html_url}")
            created.append((path, html_url))

    print()
    if created:
        print(f"Created {len(created)} file(s).")
    if skipped:
        print(f"Skipped {len(skipped)} file(s) that already existed.")

    if not created and skipped:
        print("\nNothing to do — all files already exist in the repo.")
    else:
        print("\nDone. Your repo is ready for the MatTracker sync integration.")


if __name__ == "__main__":
    main()
