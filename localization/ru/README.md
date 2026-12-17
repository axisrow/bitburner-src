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
