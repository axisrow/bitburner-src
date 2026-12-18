#!/usr/bin/env python3
"""Verify the Russian API pilot against the live generated English pages."""

import importlib.util
import re
import unittest
from pathlib import Path


spec = importlib.util.spec_from_file_location("api_pilot", Path(__file__).with_name("merge-api-pilot.py"))
api_pilot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(api_pilot)


class ApiPilotTests(unittest.TestCase):
    def test_real_pages(self):
        unknown = "nsDoc/bitburner.ns.scan.md"
        known = "nsDoc/bitburner.ns.hack.md"
        base = {unknown: "untouched", "en/getting-started.md": "also untouched", known: "superseded"}
        rendered = api_pilot.with_api_pilot(base)
        self.assertEqual(len(rendered), 5)
        self.assertEqual(rendered[unknown], base[unknown])
        self.assertEqual(rendered["en/getting-started.md"], base["en/getting-started.md"])
        self.assertEqual(base[known], "superseded")

        for method in ("hack", "grow", "weaken"):
            with self.subTest(method=method):
                filename = f"bitburner.ns.{method}.md"
                source = (api_pilot.MARKDOWN / filename).read_text(encoding="utf-8")
                result = rendered[f"nsDoc/{filename}"]
                self.assertEqual(api_pilot.FENCE.findall(source), api_pilot.FENCE.findall(result))
                self.assertEqual(api_pilot.LINK.findall(source), api_pilot.LINK.findall(result))
                self.assertEqual(re.findall(r"^</?\w+(?:></?\w+)*>$", source, re.M),
                                 re.findall(r"^</?\w+(?:></?\w+)*>$", result, re.M))
                for line in (f"## NS.{method}() method", "Promise&lt;number&gt;", "host", "opts", "string"):
                    self.assertIn(line, result.splitlines())
                for anchor, text in (("parameters", "Параметры"), ("remarks", "Примечания"), ("example", "Пример")):
                    self.assertIn(f'<h2 id="{anchor}">{text}</h2>', result)
                self.assertNotRegex(result, r"RAM cost|\(Optional\)|\*\*Returns:\*\*")
                self.assertRegex(result, r"[А-Яа-я]")

    def test_drift_fails_closed(self):
        with self.assertRaisesRegex(ValueError, "expected one occurrence"):
            api_pilot.translate("changed\n", {}, {"old": "new"}, "test")
        with self.assertRaisesRegex(ValueError, "modified a link"):
            api_pilot.translate("[old](a.md)\n", {}, {"[old](a.md)": "[new](b.md)"}, "test")


if __name__ == "__main__":
    unittest.main()
