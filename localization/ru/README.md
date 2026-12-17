# Русские тексты для Bitburner 3.0.2

Снимок собственных переводов для коммита `5b36fe243bf74d3b667a9224f3a8579e61b24f28`:
87 строк интерфейса и 11 страниц документации.
Отдельные переводы API на этой ветке не добавлены.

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
```

Сборщик проверит контрольную сумму ZIP, прочитает только словарь интерфейса,
документацию и метаданные версии. Ни установщик, ни код из архива не запускаются.
При совпадении ключей приоритет у переводов этой ветки.

В новом каталоге появятся `ru-ui.js` для локального предпросмотра, словари
`ui.json` и `docs.json`, а также отчет `coverage.json`. Для несовместимых
страниц используйте английские оригиналы: они перечислены в `skipped_docs`.
Сборщик не устанавливает перевод в Steam и не меняет сохранения.
Не коммитьте получившиеся файлы: они включают тексты автора русификатора.
