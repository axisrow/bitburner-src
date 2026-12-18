from pathlib import Path
import hashlib, json, re, shutil, sys

build, translations, output = (Path(s).resolve() for s in sys.argv[1:])
assert not output.exists(), f"Destination already exists: {output}"
html = (build / 'index.html').read_text(encoding='utf-8')
tags = list(re.finditer(r'<script\b[^>]*\bsrc="(?:\./)?(dist/[^"]+)"[^>]*></script>', html))
assert tags and any('main.bundle.js' in t[1] for t in tags)
for t in tags:
    rel = Path(t[1])
    assert not rel.is_absolute() and '..' not in rel.parts and (build / rel).is_file()
assert not any((build / 'dist' / name).exists() for name in ('ru-ui.js', 'ru-docs.js'))
output.mkdir()
shutil.copytree(build / 'dist', output / 'dist')
pos = tags[0].start()
html = html[:pos] + '<script defer src="./dist/ru-docs.js"></script><script defer src="./dist/ru-ui.js"></script>' + html[pos:]
(output / 'index.html').write_text(html, encoding='utf-8')
shutil.copyfile(translations / 'ru-ui.js', output / 'dist' / 'ru-ui.js')
docs = json.loads((translations / 'docs-with-api.json').read_text(encoding='utf-8'))
(output / 'dist' / 'ru-docs.js').write_text('globalThis.bitburnerRussianDocs = ' + json.dumps(docs, ensure_ascii=False) + ';\n', encoding='utf-8')
files = {
    f.relative_to(output).as_posix(): hashlib.file_digest(f.open('rb'), 'sha256').hexdigest()
    for f in sorted(output.rglob('*')) if f.is_file()
}
(output / 'renderer-manifest.json').write_text(json.dumps({
    'version': '3.0.2', 'source_revision': '5b36fe243bf74d3b667a9224f3a8579e61b24f28',
    'kind': 'renderer-only-not-an-installer', 'sha256': files
}, indent=2)+'\n', encoding='utf-8')
print(f"Staged {len(files)} hashed renderer files.")
