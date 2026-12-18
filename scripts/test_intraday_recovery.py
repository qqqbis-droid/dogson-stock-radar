#!/usr/bin/env python3
"""Offline recovery tests: no market traffic; stale/invalid prices excluded."""
import importlib.util
import json
import sys
import tempfile
import types
import unittest
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo
from unittest.mock import patch

MODULE = Path(__file__).with_name("bridge_intraday_fast.py")
bd = types.ModuleType("build_data")
NOW = datetime(2026, 12, 18, 10, 45, tzinfo=ZoneInfo("Asia/Taipei"))
bd.now_tw = lambda: NOW
with patch.dict(sys.modules, {"build_data": bd, "requests": types.ModuleType("requests")}):
    spec = importlib.util.spec_from_file_location("fast_recovery_test", MODULE)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)

class Recovery(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.recs = [{"code": str(i), "market": "上市"} for i in range(1000, 1400)]
        self.rows = [{"code": r["code"], "name": "Fixture"} for r in self.recs]
        self.addCleanup(patch.stopall)
        patch.object(m, "RECOVERY_FILE", Path(self.tmp.name) / "report.json").start()
        patch.object(m, "SNAP_FILE", Path(self.tmp.name) / "snapshot.json").start()
        patch.object(m.time, "sleep", lambda _: None).start()
    def test_degraded_report_non_actionable_and_exact_date(self):
        def fetch(part, stamp, salt):
            if salt % 1000 != 0:
                raise TimeoutError("fixture timeout")
            return [{"c": p["code"], "d": "20261218", "z": "50", "t": "10:45:00", "y": "49"} for p in part]
        with patch.object(m, "_fetch_batch", fetch):
            with self.assertRaisesRegex(SystemExit, "coverage too low"):
                m._fast_quotes(self.recs, self.rows)
        obj = json.loads(m.RECOVERY_FILE.read_text())
        self.assertIs(obj["actionable"], False)
        self.assertEqual(obj["trade_date"], "2026-12-18")
        self.assertLess(obj["official_snapshot_rows"], obj["minimum_snapshot_rows"])
        self.assertEqual(len(obj["quotes"]), obj["matched_trade_rows"])
        self.assertTrue(all(q["trade_date"] == obj["trade_date"] and q["price"] == 50 for q in obj["quotes"]))
    def test_previous_day_and_no_match_never_displayed(self):
        def fetch(part, stamp, salt):
            return [{"c": p["code"], "d": "20261217", "z": "50", "t": "13:30:00"} for p in part]
        with patch.object(m, "_fetch_batch", fetch):
            with self.assertRaises(SystemExit):
                m._fast_quotes(self.recs, self.rows)
        obj = json.loads(m.RECOVERY_FILE.read_text())
        self.assertEqual(obj["official_snapshot_rows"], 0)
        self.assertEqual(obj["quotes"], [])
    def test_report_failure_does_not_break_canonical_quote_sampler(self):
        def fetch(part, stamp, salt):
            return [{"c":p["code"], "d":"20261218", "z":"50", "t":"10:45:00", "y":"49"} for p in part]
        with patch.object(m, "_fetch_batch", fetch), patch.object(m, "_write_recovery_report", side_effect=OSError("fixture")):
            out = m._fast_quotes(self.recs, self.rows)
        self.assertEqual(len(out), len(self.recs))
        self.assertTrue(all(q["snapshot_time"] == "10:45:00" for q in out.values()))
if __name__ == "__main__":
    unittest.main()
