# Русские тексты для Bitburner 3.0.2

Снимок собственных переводов для коммита `5b36fe243bf74d3b667a9224f3a8579e61b24f28`:
3183 точных строк интерфейса и 11 страниц документации.
В пилот API входят страницы `hack`, `grow` и `weaken`.

- `ui.json` — соответствие точных английских строк русским.
- `ui-runtime.js` — исходник экспериментального слоя интерфейса. Он не подключен к штатной сборке игры.
- `docs/` — переведенные руководства с путями относительно
  `src/Documentation/doc/en/`. Кодовые блоки сохранены из оригиналов версии 3.0.2.
- `manifest.json` — перечень перенесенных материалов и базовая ревизия.

Здесь нет готового установщика или измененных файлов Steam. Сторонний
[русификатор memasevich](https://github.com/memasevich/Bitburner_ru),
который использовался в локальном предпросмотре, не включен. Это не полный перевод.

Проверка строк уведомлений без запуска игры (команды из корня репозитория):

```sh
tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT
node -e 'console.log("const ru = new Map(Object.entries(" + JSON.stringify(require("./localization/ru/ui.json")) + "));"); process.stdout.write(require("node:fs").readFileSync("localization/ru/ui-runtime.js", "utf8"));' > "$tmp"
node --check < "$tmp"
node localization/ru/check-notifications.cjs "$tmp"
```

## Подключить оригинальный русификатор локально

Скачайте [Bitburner-RU v0.2.5 от memasevich](https://raw.githubusercontent.com/memasevich/Bitburner_ru/dd97c663c61a2c723d09ae765b425be4aa21d094/downloads/Bitburner-RU-v0.2.5.zip).
Точная ревизия и SHA-256 закреплены в `memasevich.json`.
Запустите из корня репозитория (Python 3.9 или новее):

```sh
work=$(mktemp -d)
python3 -I -B localization/ru/merge-memasevich.py \
  "$HOME/Downloads/Bitburner-RU-v0.2.5.zip" "$work/merged"
node localization/ru/check-notifications.cjs "$work/merged/ru-ui.js"
node localization/ru/check-augmentation-effects.cjs "$work/merged/ru-ui.js"
node localization/ru/check-donation-screen.cjs "$work/merged/ui.json"
node localization/ru/check-priority-ui.cjs "$work/merged/ui.json"
# После npm ci: React 17 + jsdom, реальная форма DOM-фрагментов из TSX.
node localization/ru/check-priority-dom.cjs "$work/merged/ui.json"
node localization/ru/check-p2-ui.cjs "$work/merged/ui.json"
python3 -I -B localization/ru/merge-api-pilot.py \
  "$work/merged/docs.json" "$work/merged/docs-with-api.json"
```

Сборщик проверит контрольную сумму ZIP, прочитает только словарь интерфейса,
документацию и метаданные версии. Ни установщик, ни код из архива не запускаются.
При совпадении ключей приоритет у переводов этой ветки.

В новом каталоге появятся `ru-ui.js` для локального предпросмотра, словари
`ui.json` и `docs.json`, а также отчет `coverage.json`. Для несовместимых
страниц используйте английские оригиналы: они перечислены в `skipped_docs`.
Сборщик не устанавливает перевод в Steam и не меняет сохранения.
Не коммитьте получившиеся файлы: они включают тексты автора русификатора.

## Журнал встроенных операций

В исходной сборке локализуются только встроенные записи о запуске операций,
пополнении, выплатах и защите. Перевод включен с русским слоем интерфейса
или при выборе числовой локали `ru`. API, консоль и строки скриптов сохраняют
исходный текст. Для этой доработки нужен новый пакет игры из исходников;
одного файла `ru-ui.js` для установленной сборки недостаточно.

Проверка без установки: `node localization/ru/check-script-log.cjs`
(Node.js 24+).

## Предпросмотр в отдельной сборке

После `npm run build:dev` из корня положите сгенерированный `ru-ui.js` в
`.app/` и создайте отдельный скрипт документации:

```sh
cp "$work/merged/ru-ui.js" .app/ru-ui.js
{ printf 'globalThis.bitburnerRussianDocs = '; cat "$work/merged/docs-with-api.json"; printf ';\n'; } > .app/ru-docs.js
sed 's@</head>@<script defer src="./ru-docs.js"></script><script defer src="./ru-ui.js"></script></head>@'   .app/index.html > .app/ru-preview.html
python3 -m http.server 18845 --bind 127.0.0.1 --directory .app
```

Русский предпросмотр доступен на `http://127.0.0.1:18845/ru-preview.html`.
Без русского слоя документация работает как раньше; непереведенные страницы
открываются на английском. Предпросмотр не переносит сохранение из Steam.

## Сборка из ветки для теста Electron

Из корня репозитория после `npm ci` (Node.js 24+ и Python 3).
Используется закрепленный оригинальный словарь, приложенный автором к выпуску;
не запускайте установщик из него. Выходные файлы в Git не добавляются.

```sh
work=$(mktemp -d)
input="$HOME/Downloads/Bitburner-RU-v0.2.5.zip"
python3 -IB localization/ru/merge-memasevich.py "$input" "$work/translations"
python3 -IB localization/ru/merge-api-pilot.py "$work/translations/docs.json" "$work/translations/docs-with-api.json"
node localization/ru/build-renderer.cjs "$work/build/dist"
python3 localization/ru/stage-renderer.py "$work/build" "$work/translations" "$work/renderer"
```

В `renderer/` лежат только файлы игрового интерфейса и их контрольные суммы.
Для отдельного предпросмотра поднимите HTTP-сервер из этой папки.
Это не установщик Steam: на macOS совместимость исходного ASAR, его
контрольную сумму, подпись приложения и запуск проверяют отдельно.
