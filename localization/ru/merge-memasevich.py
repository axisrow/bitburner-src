#!/usr/bin/env python3
"""Build a local-only translation overlay from the pinned Memasevich ZIP."""

import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import sys
import zipfile


HERE = Path(__file__).resolve().parent
REPO = HERE.parents[1]
PIN = HERE / "memasevich.json"
ENTRY = re.compile(
    r'^\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*,?\s*$',
    re.MULTILINE,
)
FENCE = re.compile(r"(?ms)^([ ]{0,3})(`{3,}|~{3,})([^\r\n]*)\r?\n.*?^\1\2[ \t]*(?=\r?$)")
UNSAFE = re.compile(
    r"XQKEEP\d+XQ|\[KEEP_RU_\d+\]|<\s*/?\s*(script|iframe|embed|object)\b|javascript:|data:text/html",
    re.IGNORECASE,
)


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def dump(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def literals(text, start, end):
    section = text.split(start, 1)
    if len(section) != 2 or end not in section[1]:
        raise ValueError(f"Unknown archive format: {start}")
    body = section[1].split(end, 1)[0]
    # The pinned UI map has repeated keys; match JavaScript's last value wins.
    return {json.loads(k): json.loads(v) for k, v in ENTRY.findall(body)}


def read_member(z, suffix):
    matches = [
        i for i in z.infolist()
        if i.filename.replace("\\", "/") == f"ru-files/dist/{suffix}"
    ]
    if len(matches) != 1 or matches[0].file_size > 2_500_000:
        raise ValueError(f"Unexpected archive member: {suffix}")
    # Read a known entry as text. Never extract paths or execute the JavaScript.
    return z.read(matches[0]).decode("utf-8-sig")


def original_path(key):
    rel = PurePosixPath(key)
    if rel.is_absolute() or ".." in rel.parts or rel.suffix != ".md":
        return None
    if rel.parts[0] == "en":
        return REPO / "src/Documentation/doc" / str(rel)
    if rel.parts[0] == "nsDoc":
        return REPO / "markdown" / str(PurePosixPath(*rel.parts[1:]))
    return None


def restore_v0_changelog_fences(docs):
    # Normalize only the four indented examples in the pinned archive's v0.21.0.
    key = "en/changelog-v0.md"
    if key not in docs:
        return
    commands = [f"{verb} foodnstuff.script {arg}" for verb in ("run", "kill") for arg in (1, 2)]
    blocks = [m[0] for m in FENCE.finditer(original_path(key).read_text(encoding="utf-8"))]
    if blocks != [f"```text\n{command}\n```" for command in commands]:
        return
    text = docs[key].replace("\r\n", "\n")
    section = re.search(r"(?ms)^## v0\.21\.0\n.*?(?=^## |\Z)", text)
    if section is None:
        return
    lines = re.compile(r"(?m)^ {2,4}(" + "|".join(map(re.escape, commands)) + r")$")
    if lines.findall(section[0]) != commands:
        return
    by_command = dict(zip(commands, blocks))
    docs[key] = text[: section.start()] + lines.sub(lambda m: by_command[m[1]], section[0]) + text[section.end() :]


def ready_docs(docs):
    accepted, skipped = {}, {}
    for key, text in sorted(docs.items()):
        source = original_path(key)
        if source is None or not source.is_file():
            skipped[key] = "English original not found"
            continue
        if UNSAFE.search(text):
            skipped[key] = "unresolved template or unsafe markup"
            continue
        if key == "en/changelog.md" and "v3.0.2" not in text:
            skipped[key] = "changelog predates the game version"
            continue
        text = text.replace("\r\n", "\n")
        original = source.read_text(encoding="utf-8")
        code = [m[0] for m in FENCE.finditer(original)]
        if len(code) != sum(1 for _ in FENCE.finditer(text)):
            skipped[key] = "code block count differs from the original"
            continue
        blocks = iter(code)
        accepted[key] = FENCE.sub(lambda _: next(blocks), text)
    return accepted, skipped


def merge(archive, output):
    output = output.resolve()
    if output.is_relative_to(REPO) or output.exists():
        raise ValueError("Choose a new output directory outside this repository")
    pin = load_json(PIN)
    if archive.stat().st_size != pin["archive_bytes"]:
        raise ValueError("Archive size does not match the pinned original")
    raw = archive.read_bytes()
    if hashlib.sha256(raw).hexdigest() != pin["sha256"]:
        raise ValueError("Archive SHA-256 does not match the pinned original")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        version = json.loads(read_member(z, "version.json"))
        if version["version"] != pin["version"]:
            raise ValueError("Unexpected version in archive")
        ui = literals(read_member(z, "ru-translation.js"), "const translations = Object.freeze({", "\n  });")
        docs = literals(read_member(z, "ru-documentation.js"), "var ruDocs = {", "\n};")
    if len(ui) != pin["source_ui_pairs"] or len(docs) != pin["source_doc_entries"]:
        raise ValueError("Pinned archive dictionaries were not parsed completely")
    restore_v0_changelog_fences(docs)

    own = load_json(HERE / "manifest.json")
    own_ui = load_json(HERE / "ui.json")
    ui.update(own_ui)
    for key in own["guides"]:
        docs[key] = (HERE / "docs" / key.removeprefix("en/")).read_text(encoding="utf-8")
    documentation, skipped = ready_docs(docs)
    if not set(own["guides"]).issubset(documentation):
        raise ValueError("A local translation failed validation")
    stats = {
        "game_base": own["base"],
        "external_source": pin,
        "ui_pairs": len(ui),
        "guides": sum(key.startswith("en/") for key in documentation),
        "api_pages": sum(key.startswith("nsDoc/") for key in documentation),
        "skipped_docs": skipped,
    }
    output.mkdir()
    dump(output / "ui.json", ui)
    dump(output / "docs.json", documentation)
    dump(output / "coverage.json", stats)
    runtime = (HERE / "ui-runtime.js").read_text(encoding="utf-8")
    dictionary = json.dumps(list(ui.items()), ensure_ascii=True)
    (output / "ru-ui.js").write_text(f"const ru = new Map({dictionary});\n{runtime}", encoding="utf-8")
    print(json.dumps(stats, ensure_ascii=False, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="Local copy of the pinned ZIP")
    parser.add_argument("output", type=Path, help="New directory outside the repository")
    args = parser.parse_args()
    try:
        merge(args.archive, args.output)
    except (OSError, ValueError, zipfile.BadZipFile) as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
