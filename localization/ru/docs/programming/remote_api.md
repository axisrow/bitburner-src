# Удалённый API

Bitburner может подключаться к серверу WebSocket, который затем сможет читать и записывать данные Bitburner через API. Чаще всего эту возможность используют для синхронизации файлов между Bitburner и внешней системой. С помощью инструмента для удалённого API вы можете писать скрипты в любом текстовом редакторе и синхронизировать их с Bitburner.

Достаточно двух действий:

- Запустите инструмент для работы с удалённым API.
- В Bitburner откройте Options -> Remote API. Задайте «hostname» и «port», затем нажмите «Connect».

## Инструменты сообщества

Все эти инструменты поддерживают синхронизацию скриптов с Bitburner. Некоторые также позволяют преобразовать TypeScript/JSX в JavaScript.
В самой Bitburner уже есть поддержка TypeScript/JSX.

Ссылки:

- [typescript-template](https://github.com/bitburner-official/typescript-template): шаблон для синхронизации файлов TypeScript/JavaScript на вашем компьютере с игрой.
- [viteburner](https://github.com/Tanimodori/viteburner): фоновые инструменты для Bitburner на базе Vite. Поддерживают преобразование скриптов, синхронизацию файлов, мониторинг оперативной памяти и многое другое!
- [bb-external-editor](https://github.com/shyguy1412/bb-external-editor): преобразует и собирает скрипты с помощью esbuild. Без дополнительной настройки поддерживает JS, TS, React и импорт из любых совместимых с браузером библиотек npm.
- [BitburnerGoFilesync](https://github.com/CTNOriginals/BitburnerGoFilesync): самостоятельная утилита командной строки в виде исполняемого файла. Не требует настройки и сторонних библиотек. Задумана как предельно простой инструмент, которым можно пользоваться сразу.
- [Расширение VS Code Bitburner File Sync Plugin](https://github.com/ficocelliguy/bitburner-file-sync-plugin): синхронизирует локальные файлы скриптов с Bitburner.

У `typescript-template` и `BitburnerGoFilesync` намеренно оставлен небольшой набор настроек и функций ради простоты использования.
У `viteburner`, `bb-external-editor` и `VS Code Extension: Bitburner File Sync Plugin` больше возможностей и могут быть более гибкие настройки для отдельных задач.

## Устранение неполадок

- Попробуйте обновить и перезапустить инструмент. Сообщения об ошибках в терминале помогут понять, что пошло не так.
- При выключении компьютера или переходе в спящий режим соединение между Bitburner и инструментом закрывается. Нужно подключиться заново.
- Некоторые внешние программы и расширения браузера могут мешать подключению. Например, отдельные антивирусы и блокировщики рекламы могут блокировать соединение WebSocket.
- Некоторые инструменты поддерживают функцию зеркалирования (обычно её называют «mirroring»). Перед использованием внимательно прочитайте инструкцию. Функция позволяет синхронизировать файлы в обе стороны, но при неверной настройке может перезаписать скрипты и другие файлы _на вашем компьютере_.
- Если нужна дополнительная помощь, напишите нам в канале [external-editors](https://discord.com/channels/415207508303544321/923428435618058311).

## Принцип работы

![remote-file-api-sequence-diagram.svg](../../../images/remote-file-api-sequence-diagram.svg)

## Спецификация API

### Общие сведения

Все методы API используют формат запросов и ответов, похожий на протокол JSON RPC 2.0.

Неизвестные параметры запросов игнорируются.

Постраничный вывод не поддерживается.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": string,
  "params": any
}
```

Ответ при успехе:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": any
}
```

Ответ при ошибке:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "error": string
}
```

### Список методов API

#### pushFile

Создаёт или обновляет файл.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "pushFile",
  "params": {
    "filename": string,
    "content": string,
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": "OK"
}
```

#### getFile

Считывает файл и его содержимое.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getFile",
  "params": {
    "filename": string,
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": string
}
```

#### getFileMetadata

Считывает метаданные файла.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getFileMetadata",
  "params": {
    "filename": string,
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": {
    "filename": string,
    "size": number,
    "atime": number,
    "btime": number,
    "mtime": number
  }
}
```

#### deleteFile

Удаляет файл.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "deleteFile",
  "params": {
    "filename": string,
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": "OK"
}
```

#### getFileNames

Возвращает имена всех файлов на сервере.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getFileNames",
  "params": {
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": string[]
}
```

#### getAllFiles

Возвращает содержимое всех файлов на сервере.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getAllFiles",
  "params": {
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": {
    "filename": string,
    "content": string
  }[]
}
```

#### getAllFileMetadata

Возвращает содержимое всех файлов на сервере.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getAllFileMetadata",
  "params": {
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": {
    "filename": string,
    "size": number,
    "atime": number,
    "btime": number,
    "mtime": number
  }[]
}
```

#### calculateRam

Вычисляет расход игровой оперативной памяти скриптом.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "calculateRam",
  "params": {
    "filename": string,
    "server": string
  }
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": number
}
```

#### getDefinitionFile

Возвращает файл определений API Netscript.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getDefinitionFile"
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": string
}
```

#### getSaveFile

Возвращает данные сохранения.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getSaveFile"
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": {
    "identifier": string,
    "binary": boolean,
    "save": string
  }
}
```

#### getAllServers

Возвращает все серверы.

Запрос:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "method": "getAllServers"
}
```

Ответ:

```text
{
  "jsonrpc": "2.0",
  "id": number,
  "result": {
    "hostname": string,
    "hasAdminRights": boolean,
    "purchasedByPlayer": boolean
  }[]
}
```
