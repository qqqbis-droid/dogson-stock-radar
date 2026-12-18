#!/usr/bin/env python3
"""Publish only the quarantined public quote report, never canonical market data."""
import base64
import json
import os
import subprocess
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

def api(args, payload=None):
    return subprocess.run(["gh", "api", *args], input=payload, text=True, capture_output=True, timeout=20)

def main():
    source = Path(os.environ.get("RUNNER_TEMP", ".")) / "dogson_intraday_recovery.json"
    if not source.is_file():
        print("No recovery report generated in this job"); return
    raw = source.read_bytes()
    report = json.loads(raw)
    today = datetime.now(ZoneInfo("Asia/Taipei")).date().isoformat()
    if not (os.environ.get("GITHUB_REF") == "refs/heads/main" and
            report.get("schema") == 1 and report.get("actionable") is False and
            report.get("trade_date") == today and report.get("run_id") == os.environ.get("GITHUB_RUN_ID") and
            report.get("commit") == os.environ.get("GITHUB_SHA")):
        raise SystemExit("Refusing inconsistent recovery report")
    quotes = report.get("quotes")
    if not isinstance(quotes, list) or any(q.get("trade_date") != today or q.get("source") != "TWSE MIS matched trade" for q in quotes):
        raise SystemExit("Refusing mixed-date or unverified recovery quotes")
    endpoint = f"repos/{os.environ['GITHUB_REPOSITORY']}/contents/docs/data/intraday_recovery.json"
    encoded = base64.b64encode(raw).decode("ascii")
    # Update only this small report via Contents API; no canonical files or
    # manifest/Pages deployment. GitHub token is the existing workflow token.
    for _ in range(2):
        old = api([endpoint + "?ref=main"])
        body = {"message": "chore(data): publish read-only intraday recovery report [skip ci]",
                "content": encoded, "branch": "main"}
        if old.returncode == 0:
            obj = json.loads(old.stdout)
            body["sha"] = obj["sha"]
            # Do not overwrite a report from a newer attempt.
            try:
                existing = json.loads(base64.b64decode(obj["content"]))
                if existing.get("reported_at", "") > report.get("reported_at", ""):
                    print("Newer report already stored"); return
            except Exception:
                pass
        elif "404" not in (old.stderr + old.stdout):
            raise SystemExit("Could not read existing recovery report")
        res = api(["--method", "PUT", endpoint, "--input", "-"], json.dumps(body))
        if res.returncode == 0:
            print("RECOVERY_REPORT_PUBLISHED", report["trade_date"], report["official_snapshot_rows"], len(quotes))
            return
        if "409" not in (res.stderr + res.stdout):
            raise SystemExit("Could not publish recovery report: " + res.stderr[:200])
    raise SystemExit("Recovery report publication conflict")
if __name__ == "__main__":
    main()
