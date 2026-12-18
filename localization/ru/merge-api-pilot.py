#!/usr/bin/env python3
"""Overlay the three Russian API pilot pages on an existing docs.json."""

import argparse
import json
from pathlib import Path
import re
import sys


HERE = Path(__file__).resolve().parent
MARKDOWN = HERE.parents[1] / "markdown"
FENCE = re.compile(r"(?ms)^```[^\n]*\n.*?^```(?=\n|\Z)")
LINK = re.compile(r"\[[^\]\n]+\]\([^)\n]+\)")


def translate(source, shared, page, key):
    lines = source.splitlines(keepends=True)
    words = [line.rstrip("\r\n") for line in lines]
    for original in page:
        if words.count(original) != 1:
            raise ValueError(f"{key}: expected one occurrence of {original!r}")
    replacements = shared | page
    result = "".join(replacements.get(word, word) + line[len(word):] for word, line in zip(words, lines))
    if FENCE.findall(source) != FENCE.findall(result) or LINK.findall(source) != LINK.findall(result):
        raise ValueError(f"{key}: localization modified a link or code block")
    return result


def with_api_pilot(docs):
    data = json.loads((HERE / "api-pilot.json").read_text(encoding="utf-8"))
    pages = {
        key: translate(
            (MARKDOWN / key.removeprefix("nsDoc/")).read_text(encoding="utf-8"),
            data["shared"],
            page,
            key,
        )
        for key, page in data["pages"].items()
    }
    return docs | pages


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="Existing localization docs.json")
    parser.add_argument("output", type=Path, help="New docs.json path; existing files are not overwritten")
    args = parser.parse_args()
    try:
        docs = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(docs, dict) or not all(isinstance(value, str) for value in docs.values()):
            raise ValueError("Expected a mapping from documentation paths to Markdown strings")
        updated = with_api_pilot(docs)
        with args.output.open("x", encoding="utf-8") as out:
            json.dump(updated, out, ensure_ascii=False, indent=2)
            out.write("\n")
    except (OSError, ValueError) as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
