# Первые шаги для начинающих программистов

_Примечание_: [Скрипты](../basic/scripts.md) и стратегии из этого руководства не обязательно оптимальны и не охватывают все возможности игры.
Руководство поможет тем, кто едва знаком с программированием, освоиться в Bitburner на ранних этапах игры.

Если в игре вы пока теряетесь, особенно когда дело доходит до написания кода и скриптов, это руководство для вас!

## Введение

Bitburner — инкрементальная ролевая игра в стиле киберпанк.
По мере прохождения вы будете повышать [характеристики](../basic/stats.md), зарабатывать деньги и на практике совершенствовать свои навыки программирования.
Когда вы выполните определённые условия, вас начнут приглашать в игровые [фракции](../basic/factions.md).
Вступая во [фракции](../basic/factions.md) и работая на них, вы открываете доступ к различным [аугментациям](../basic/augmentations.md).
Их можно купить и «установить», получив постоянный бонус к [характеристикам](../basic/stats.md) и другим способностям. Работа на фракции и установка аугментаций — основа продвижения в Bitburner.

В игре есть лаконичный открытый сюжет, а достичь своих целей можно разными путями.
Это руководство лишь знакомит вас с Bitburner, поэтому мы не будем раскрывать все возможности игры и сюжет целиком.

## Первые шаги

Будем считать, что при первом запуске игры вы прошли вводное обучение.
Во время обучения вы создали [скрипт](../basic/scripts.md) с именем `n00dles.js` и запустили его на сервере `n00dles`.
Теперь остановим этот [скрипт](../basic/scripts.md). Есть два способа:

- Откройте терминал и введите `kill n00dles.js`
- Откройте страницу `Active Scripts` (Alt + s) и нажмите кнопку `Kill Script` для `n00dles.js`.

Если вы пропустили вводное обучение, пропустите и этот шаг.
Вместо этого откройте страницу `Hacknet Nodes` (Alt + h) и купите [узел Hacknet](../basic/hacknet_nodes.md), чтобы начать получать пассивный доход.

## Пишем первый скрипт

Сейчас мы автоматизируем [взлом](../basic/hacking.md). Универсальный [скрипт](../basic/scripts.md) пригодится в начале игры (а при желании и до самого конца). Обычно его называют «early hack template» (шаблон для взлома на раннем этапе), или EHT.

Прежде чем писать [скрипт](../basic/scripts.md), познакомьтесь со следующими понятиями:

- `hacking`
- `security`
- `hack`
- `grow`
- `weaken`
- `brutessh`
- `nuke`

Вкратце, у каждого [сервера](../basic/servers.md) есть уровень защиты, от которого зависит сложность взлома.
Также у каждого [сервера](../basic/servers.md) есть текущая и максимально возможная сумма денег.
При [взломе](../basic/hacking.md) [сервера](../basic/servers.md) вы крадёте определённый процент денег с этого [сервера](../basic/servers.md).
Функция `hack()` позволяет взломать [сервер](../basic/servers.md).
Функция `grow()` увеличивает сумму денег на [сервере](../basic/servers.md).
Функция `weaken()` снижает уровень защиты [сервера](../basic/servers.md).

Теперь перейдём к созданию [скрипта](../basic/scripts.md).
Вернитесь на домашний компьютер и создайте [скрипт](../basic/scripts.md) с именем `early-hack-template.js`. Для этого откройте [терминал](../basic/terminal.md) и введите две команды:

```text
$ home
$ nano early-hack-template.js
```

Откроется редактор [скриптов](../basic/scripts.md), в котором можно писать код и создавать [скрипты](../basic/scripts.md).

Введите в редакторе [скриптов](../basic/scripts.md) следующий код:

```js
/** @param {NS} ns */
export async function main(ns) {
  // Defines the "target server", which is the server
  // that we're going to hack. In this case, it's "n00dles"
  const target = "n00dles";

  // Defines how much money a server should have before we hack it
  // In this case, it is set to the maximum amount of money.
  const moneyThresh = ns.getServerMaxMoney(target);

  // Defines the minimum security level the target server can
  // have. If the target's security level is higher than this,
  // we'll weaken it before doing anything else
  const securityThresh = ns.getServerMinSecurityLevel(target);

  // If we have the BruteSSH.exe program, use it to open the SSH Port
  // on the target server
  if (ns.fileExists("BruteSSH.exe", "home")) {
    ns.brutessh(target);
  }

  // Get root access to target server
  ns.nuke(target);

  // Infinite loop that continously hacks/grows/weakens the target server
  while (true) {
    if (ns.getServerSecurityLevel(target) > securityThresh) {
      // If the server's security level is above our threshold, weaken it
      await ns.weaken(target);
    } else if (ns.getServerMoneyAvailable(target) < moneyThresh) {
      // If the server's money is less than our threshold, grow it
      await ns.grow(target);
    } else {
      // Otherwise, hack it
      await ns.hack(target);
    }
  }
}
```

В этом [скрипте](../basic/scripts.md) есть поясняющие комментарии, но давайте всё же разберём его по шагам.

```js
const target = "n00dles";
```

Первая команда задаёт строку с именем целевого [сервера](../basic/servers.md).
Это [сервер](../basic/servers.md), который мы собираемся [взломать](../basic/hacking.md).
Пока укажем `"n00dles"`, поскольку это единственный [сервер](../basic/servers.md), для которого достаточно уровня взлома `1`.
Если хотите [взломать](../basic/hacking.md) другой [сервер](../basic/servers.md), просто запишите в эту переменную имя нужного [сервера](../basic/servers.md).

```js
const moneyThresh = ns.getServerMaxMoney(target);
```

Вторая команда задаёт число — минимальную сумму на целевом [сервере](../basic/servers.md), при которой наш [скрипт](../basic/scripts.md) начнёт [взлом](../basic/hacking.md).
Если денег на целевом [сервере](../basic/servers.md) меньше, наш [скрипт](../basic/scripts.md) вызовет `grow()` для этого [сервера](../basic/servers.md) вместо [взлома](../basic/hacking.md).
Порог равен максимальной сумме, которая может находиться на [сервере](../basic/servers.md).
Функция `getServerMaxMoney()` позволяет узнать эту сумму.

```js
const securityThresh = ns.getServerMinSecurityLevel(target);
```

Третья команда задаёт число — минимально возможный уровень защиты целевого [сервера](../basic/servers.md).
Если уровень защиты целевого [сервера](../basic/servers.md) выше, наш [скрипт](../basic/scripts.md) первым делом вызовет `weaken()` для этого сервера.

```js
if (ns.fileExists("BruteSSH.exe", "home")) {
  ns.brutessh(target);
}

ns.nuke(target);
```

Этот участок кода даёт права root на целевом [сервере](../basic/servers.md).
Они необходимы для [взлома](../basic/hacking.md).

```js
while (true) {
  if (ns.getServerSecurityLevel(target) > securityThresh) {
    // If the server's security level is above our threshold, weaken it
    await ns.weaken(target);
  } else if (ns.getServerMoneyAvailable(target) < moneyThresh) {
    // Otherwise, if the server's money is less than our threshold, grow it
    await ns.grow(target);
  } else {
    // Otherwise, hack it
    await ns.hack(target);
  }
}
```

Перед нами основная часть [скрипта](../basic/scripts.md).
Она определяет логику [скрипта](../basic/scripts.md) и выполняет операции [взлома](../basic/hacking.md).
Конструкция `while (true)` создаёт бесконечный цикл, который будет повторять алгоритм [взлома](../basic/hacking.md), пока мы не остановим [скрипт](../basic/scripts.md).

Для `hack()` / `grow()` / `weaken()` нужно ключевое слово await, поскольку в отличие от остальных команд они выполняются не мгновенно.
Если забыть await, вы получите исключение с сообщением о попытке выполнить несколько действий одновременно. Код сразу перейдёт к следующей инструкции, не дожидаясь завершения операции.
Также важно, что await можно использовать только в функциях с пометкой `async` (обратите внимание, что у `main()` стоит пометка `async`).

## Запускаем скрипты

Пора запустить автоматический [взлом](../basic/hacking.md), чтобы наш [скрипт](../basic/scripts.md) начал приносить деньги и опыт.
На домашнем компьютере всего 8 ГБ [оперативной памяти](../basic/ram.md), и позже она понадобится для другой задачи.
Поэтому воспользуемся [оперативной памятью](../basic/ram.md) на других машинах.

Откройте `Terminal` и введите команду:

```text
$ scan-analyze 2
```

Вы увидите подробные сведения о некоторых [серверах](../basic/servers.md) сети.

**_Сеть генерируется случайным образом, поэтому у каждого игрока она своя._**

Вот что я увидел, когда писал это руководство:

```text
[home ~]> scan-analyze 2
┕ home
    ┃   Root Access: YES, Required hacking skill: 1
    ┃   Number of open ports required to NUKE: 5
    ┃   RAM: 8.00GB
    ┣ n00dles
    ┃ ┃   Root Access: YES, Required hacking skill: 1
    ┃ ┃   Number of open ports required to NUKE: 0
    ┃ ┃   RAM: 4.00GB
    ┃ ┕ nectar-net
    ┃       Root Access: NO, Required hacking skill: 20
    ┃       Number of open ports required to NUKE: 0
    ┃       RAM: 16.00GB
    ┣ foodnstuff
    ┃ ┃   Root Access: NO, Required hacking skill: 1
    ┃ ┃   Number of open ports required to NUKE: 0
    ┃ ┃   RAM: 16.00GB
    ┃ ┕ zer0
    ┃       Root Access: NO, Required hacking skill: 75
    ┃       Number of open ports required to NUKE: 1
    ┃       RAM: 32.00GB
    ┣ sigma-cosmetics
    ┃ ┃   Root Access: NO, Required hacking skill: 5
    ┃ ┃   Number of open ports required to NUKE: 0
    ┃ ┃   RAM: 16.00GB
    ┃ ┕ max-hardware
    ┃       Root Access: NO, Required hacking skill: 80
    ┃       Number of open ports required to NUKE: 1
    ┃       RAM: 32.00GB
    ┣ joesguns
    ┃     Root Access: NO, Required hacking skill: 10
    ┃     Number of open ports required to NUKE: 0
    ┃     RAM: 16.00GB
    ┣ hong-fang-tea
    ┃     Root Access: NO, Required hacking skill: 30
    ┃     Number of open ports required to NUKE: 0
    ┃     RAM: 16.00GB
    ┣ harakiri-sushi
    ┃     Root Access: NO, Required hacking skill: 40
    ┃     Number of open ports required to NUKE: 0
    ┃     RAM: 16.00GB
    ┕ iron-gym
    ┃   Root Access: NO, Required hacking skill: 100
    ┃   Number of open ports required to NUKE: 1
    ┃   RAM: 32.00GB
    ┕ CSEC
            Root Access: NO, Required hacking skill: 55
            Number of open ports required to NUKE: 1
            RAM: 8.00GB
```

Обратите внимание на следующие серверы:

- `sigma-cosmetics`
- `joesguns`
- `nectar-net`
- `hong-fang-tea`
- `harakiri-sushi`
- `foodnstuff`

На каждом из них по 16 ГБ [оперативной памяти](../basic/ram.md).
Кроме того, ни на одном из этих серверов для NUKE не нужны открытые порты.
Иными словами, на всех этих серверах мы можем получить права root и запустить [скрипты](../basic/scripts.md).

Сначала выясним, сколько потоков можно выделить на [взлом](../basic/hacking.md) нашим [скриптом](../basic/scripts.md).
(Подробнее о многопоточности читайте на странице о [скриптах](../basic/scripts.md).)

Наш [скрипт](../basic/scripts.md) занимает 2,6 ГБ [оперативной памяти](../basic/ram.md).
Чтобы проверить это, откройте `Terminal` и введите команду:

```text
$ mem early-hack-template.js
```

Значит, на сервере с 16 ГБ памяти можно запустить 6 потоков.
Теперь для запуска [скриптов](../basic/scripts.md) на всех этих серверах нужно сделать следующее:

1. Командой `scp` скопируйте наш [скрипт](../basic/scripts.md) на каждый сервер.
2. Командой `connect` подключитесь к серверу.
3. Командой `run` запустите программу `NUKE.exe` и получите права root.
4. Ещё раз используйте команду `run`, чтобы запустить наш [скрипт](../basic/scripts.md).
5. Повторите шаги 2–4 для каждого сервера.

Вот какие команды я ввёл в `Terminal` по порядку:

```text
$ home
$ scp early-hack-template.js n00dles
$ scp early-hack-template.js sigma-cosmetics
$ scp early-hack-template.js joesguns
$ scp early-hack-template.js nectar-net
$ scp early-hack-template.js hong-fang-tea
$ scp early-hack-template.js harakiri-sushi
$ scp early-hack-template.js foodnstuff
$ connect n00dles
$ run NUKE.exe
$ run early-hack-template.js -t 1
$ home
$ connect sigma-cosmetics
$ run NUKE.exe
$ run early-hack-template.js -t 6
$ home
$ connect joesguns
$ run NUKE.exe
$ run early-hack-template.js -t 6
$ home
$ connect hong-fang-tea
$ run NUKE.exe
$ run early-hack-template.js -t 6
$ home
$ connect harakiri-sushi
$ run NUKE.exe
$ run early-hack-template.js -t 6
$ home
$ connect n00dles
$ connect nectar-net
$ run NUKE.exe
$ run early-hack-template.js -t 6
$ home
$ connect foodnstuff
$ run NUKE.exe
$ run early-hack-template.js -t 6
```

Если во время ввода команды в терминале нажать клавишу `Tab`, терминал попробует дополнить команду автоматически.
Например, если ввести `scp ea` и нажать `Tab`, оставшаяся часть имени [скрипта](../basic/scripts.md) должна подставиться автоматически.
Это работает для большинства команд в игре!

Команда `home` подключает вас к домашнему компьютеру. При запуске [скриптов](../basic/scripts.md) командой `run early-hack-template.js -t 6` параметр `-t 6` указывает, что [скрипт](../basic/scripts.md) нужно запустить в 6 потоков.

Обратите внимание, что `nectar-net` — [сервер](../basic/servers.md), который напрямую не связан с домашним компьютером.
Поэтому подключиться к нему прямо из дома нельзя. Придётся найти его в сети.
Результаты выполненной ранее команды `scan-analyze 2` покажут, где он находится.
В моём случае подключиться удалось по пути `n00dles` -> `nectar-net`.
У вас путь, скорее всего, будет другим.

После выполнения всех этих команд в `Terminal` наши [скрипты](../basic/scripts.md) уже работают.
Со временем они будут приносить деньги и опыт взлома.
Пока прирост будет совсем небольшим, но он ускорится, когда мы повысим навык взлома и запустим больше [скриптов](../basic/scripts.md).

## Повышаем уровень взлома

Есть много [серверов](../basic/servers.md) помимо `n00dles`, которые можно взломать, но для них нужен более высокий уровень взлома.
Поэтому стоит повысить этот уровень.
Так мы сможем взламывать больше [серверов](../basic/servers.md), а заодно повысим эффективность [взлома](../basic/hacking.md) нашей текущей цели `n00dles`.

Проще всего развить навык взлома в Rothman University.
Откройте вкладку `City` (Alt + w) в меню навигации слева.
Rothman University должен быть обозначен буквой «U» в правой нижней части карты.
Нажмите «U», чтобы попасть туда.

В Rothman University вы увидите на экране несколько вариантов.
Каждый из них описывает один из доступных курсов.
Нажмите первую кнопку с надписью `Study Computer Science (free)`.

Вы начнёте учиться и получать опыт взлома.
Во время учёбы остальные действия в игре недоступны, пока вы не нажмёте `Stop taking course` или `Do something else simultaneously`.

Сейчас наша цель — 10-й уровень взлома.
Для этого нужно примерно 174 очка опыта взлома.
Текущее количество опыта взлома можно проверить на вкладке `Stats` (Alt + c) в меню навигации слева.
Учёба в Rothman University приносит 1 очко опыта в секунду, поэтому понадобится 174 секунды, то есть около 3 минут.
Пока можно заняться своими делами!

## Редактируем скрипт взлома

Теперь у нас 10-й уровень взлома, и нам по силам `joesguns` — [сервер](../basic/servers.md), к которому мы перейдём дальше.
Этот [сервер](../basic/servers.md) принесёт чуть больше денег, чем `n00dles`.
Поэтому перенастроим [взлом](../basic/hacking.md). Теперь наш [скрипт](../basic/scripts.md) будет нацелен на `joesguns` вместо `n00dles`.

Откройте `Terminal`. Чтобы изменить [взлом](../basic/hacking.md), откройте [скрипт](../basic/scripts.md) для редактирования командой:

```text
$ home
$ nano early-hack-template.js
```

В начале [скрипта](../basic/scripts.md) присвойте переменной `target` значение `"joesguns"`:

```js
const target = "joesguns";
```

Это **НЕ** повлияет на уже запущенные экземпляры [скрипта](../basic/scripts.md).
Изменение коснётся только тех экземпляров [скрипта](../basic/scripts.md), которые вы запустите с этого момента.

## Создаём скрипт для доступа к облачным серверам

Теперь создадим [скрипт](../basic/scripts.md), который будет автоматически покупать доступ к дополнительным облачным [серверам](../basic/servers.md).
На этих облачных [серверах](../basic/servers.md) мы запустим много [скриптов](../basic/scripts.md).
Поначалу работа этого [скрипта](../basic/scripts.md) обойдётся дорого, ведь за каждый облачный [сервер](../basic/servers.md) нужно платить, но со временем расходы окупятся.

Для написания этого [скрипта](../basic/scripts.md) познакомьтесь со следующими функциями. Часть из них входит в [облачный API](../../../../../markdown/bitburner.cloud.md):

- `cloud.purchaseServer()`
- `cloud.getServerCost()`
- `cloud.getServerLimit()`
- `cloud.getRamLimit()`
- `getServerMoneyAvailable()`
- `scp()`
- `exec()`

Чтобы создать [скрипт](../basic/scripts.md), откройте `Terminal` и введите:

```text
$ home
$ nano purchase-server-8gb.js
```

Вставьте в редактор [скриптов](../basic/scripts.md) следующий код:

```js
/** @param {NS} ns */
export async function main(ns) {
  // How much RAM each cloud server will have. In this case, it'll be 8GB.
  const ram = 8;

  // Iterator we'll use for our loop
  let i = ns.cloud.getServerNames().length;

  // Continuously try to purchase cloud servers until we've reached the maximum
  // amount of servers
  while (i < ns.cloud.getServerLimit()) {
    // Check if we have enough money to purchase access to a server
    if (ns.getServerMoneyAvailable("home") > ns.cloud.getServerCost(ram)) {
      // If we have enough money, then:
      //  1. Purchase the server
      //  2. Copy our hacking script onto the newly purchased cloud server
      //  3. Run our hacking script on the newly purchased cloud server with 3 threads
      //  4. Increment our iterator to indicate that we've bought a new server
      const hostname = ns.cloud.purchaseServer("cloud-server-" + i, ram);
      ns.scp("early-hack-template.js", hostname);
      ns.exec("early-hack-template.js", hostname, 3);
      ++i;
    }
    // Make the script wait for a second before looping again.
    // Removing this line will cause an infinite loop and crash the game.
    await ns.sleep(1000);
  }
}
```

В цикле while код покупает максимально возможное количество облачных [серверов](../basic/servers.md) с помощью функции `purchaseServer()`.
На каждом [сервере](../basic/servers.md) будет 8 ГБ [оперативной памяти](../basic/ram.md), как задано в переменной `ram`.
Обратите внимание, что [скрипт](../basic/scripts.md) узнаёт, сколько у вас сейчас денег, с помощью команды `getServerMoneyAvailable("home")`.
Затем он проверяет, хватит ли их на покупку облачного [сервера](../basic/servers.md).

При каждой покупке облачного [сервера](../basic/servers.md) скрипт с помощью функции `scp()` копирует наш [скрипт](../basic/scripts.md) на новый [сервер](../basic/servers.md), а затем с помощью функции `exec()` запускает его на этом облачном [сервере](../basic/servers.md).

Чтобы запустить этот [скрипт](../basic/scripts.md), откройте `Terminal` и введите:

```text
$ run purchase-server-8gb.js
```

Скрипт будет работать, пока не купит максимально возможное количество облачных [серверов](../basic/servers.md).
В итоге у вас появится целая группа новых [серверов](../basic/servers.md). Все они будут выполнять [взлом](../basic/hacking.md) с помощью [скриптов](../basic/scripts.md), а их общей целью станет `joesguns` — уже знакомый нам [сервер](../basic/servers.md)!

Мы направляем так много [скриптов](../basic/scripts.md) на взлом `joesguns`, поскольку это эффективнее, чем распределять их по другим [серверам](../basic/servers.md).
В начале игры у нас слишком мало [оперативной памяти](../basic/ram.md) для эффективного взлома нескольких целей сразу. Если распылять ресурсы, дело пойдёт медленно.
А вот позднее обязательно попробуйте!

Покупка даже одного облачного [сервера](../basic/servers.md) обходится довольно дорого, а покупка максимального количества облачных [серверов](../basic/servers.md) — тем более.
На момент написания руководства нашему [скрипту](../basic/scripts.md) нужно \$11 млн для покупки всех [серверов](../basic/servers.md) с 8 ГБ памяти.
Чтобы ускорить процесс, поищем дополнительные способы заработка!
О них и пойдёт речь в следующем разделе.

## Дополнительные источники дохода

Помимо [скриптов](../basic/scripts.md) и [взлома](../basic/hacking.md), в игре есть и другие способы заработать.

## Узлы Hacknet

Если вы прошли вводное обучение, то уже знакомы с этим способом заработка — [узлами Hacknet](../basic/hacknet_nodes.md).
Как только накопите достаточно денег, можно начать улучшать [узлы Hacknet](../basic/hacknet_nodes.md), чтобы увеличить пассивный доход.
Это совершенно необязательно.
Каждое улучшение [узла Hacknet](../basic/hacknet_nodes.md) окупается не сразу, поэтому вкладывать в них деньги не всегда выгодно.

Тем не менее [узлы Hacknet](../basic/hacknet_nodes.md) хорошо приносят деньги в начале игры, хотя позже их эффективность снижается.
Если решите покупать и улучшать [узлы Hacknet](../basic/hacknet_nodes.md), советую пока только повышать их уровень.
Расширение [оперативной памяти](../basic/ram.md) и добавление ядер я бы отложил на потом.

## Преступления

Сейчас лучший источник дохода — [преступления](../basic/crimes.md).
Они позволяют и неплохо заработать, и повысить уровень взлома.
Чтобы совершать [преступления](../basic/crimes.md), откройте вкладку `City` (Alt + w).
Затем нажмите ссылку `The Slums`.

В трущобах можно попытаться совершить разные [преступления](../basic/crimes.md). В случае успеха каждое из них приносит деньги и определённые виды опыта.
Подробнее см. в разделе [Преступления](../basic/crimes.md).

Попытки совершить преступление не всегда успешны.
Если [преступление](../basic/crimes.md) не удастся, ничего страшного не произойдёт, но вы не получите денег и заработаете меньше опыта.
Чем выше ваши характеристики, тем больше шансов успешно совершить [преступление](../basic/crimes.md).

Сейчас лучший вариант — `Rob Store`. Это [преступление](../basic/crimes.md)
занимает 60 секунд, приносит \$400 тыс. в случае успеха и даёт опыт взлома (что сейчас особенно важно).

Ещё один вариант — `Shoplift`. Это [преступление](../basic/crimes.md)
занимает 2 секунды и в случае успеха приносит \$15 тыс.
Это [преступление](../basic/crimes.md) немного проще и выгоднее, чем `Rob Store`, но не даёт опыта взлома.

## Работа в компании

Если вы не хотите совершать [преступления](../basic/crimes.md), есть другой вариант — работа в [компании](../basic/companies.md).
Это гораздо менее прибыльно, чем [преступления](../basic/crimes.md), зато в [компании](../basic/companies.md) вы заработаете [репутацию](../basic/reputation.md).

Откройте вкладку `City` в меню навигации слева и перейдите в `Joe's Guns`.
В `Joe's Guns` вы увидите пункт `Apply to be an Employee`.
Нажмите его, чтобы устроиться на работу.
Появится новый пункт с надписью `Work`.
Нажмите его, чтобы приступить к работе.
Работа в `Joe's Guns` приносит \$110 в секунду и немного опыта по всем характеристикам, кроме взлома.

Работа в [компании](../basic/companies.md), как и совершение [преступлений](../basic/crimes.md), проходит полностью автоматически.
Можно сосредоточиться на работе, параллельно заниматься чем-то ещё или переключаться между этими режимами.
Пока вы сосредоточены на работе, остальные действия в игре недоступны.
Если вы параллельно занимаетесь чем-то ещё, [репутация](../basic/reputation.md) растёт медленнее.
Прервать работу можно в любой момент.

Достигнув 75-го уровня взлома, вы сможете посетить `Carmichael Security` в городе и устроиться там разработчиком.
На этой работе больше платят, и она даёт опыт взлома.

На вкладке `City` есть ещё много компаний с более высокой оплатой и дополнительными игровыми возможностями.
Изучайте их в своё удовольствие!

## После покупки новых облачных серверов

Когда вы заработаете в общей сложности \$11 млн, автоматическая покупка облачных [серверов](../basic/servers.md) должна завершиться и [скрипт](../basic/scripts.md) остановится.
На домашнем компьютере освободится немного [оперативной памяти](../basic/ram.md).
Пустим эту [оперативную память](../basic/ram.md) в дело, чтобы она не простаивала.
Откройте `Terminal` и введите следующие команды:

```text
$ home
$ run early-hack-template.js -t 3
```

## Достигаем 50-го уровня взлома

На 50-м уровне взлома открываются две важные игровые возможности.

## Создаём первую программу BruteSSH.exe

В меню навигации слева вы заметите вкладку `Create Program` (Alt + p) с красным значком уведомления.
Он означает, что вам доступно создание программ.
Откройте вкладку, чтобы увидеть список всех программ, которые сейчас можно создать.
Наведите указатель на программу, чтобы увидеть краткое описание её назначения.
Чтобы начать создание программы, просто нажмите на неё.

Сейчас нам нужна программа `BruteSSH.exe`.
Она открывает порты SSH на [серверах](../basic/servers.md).
Так мы сможем взломать больше [серверов](../basic/servers.md), ведь на многих игровых [серверах](../basic/servers.md) нужно открыть определённое число портов, чтобы `NUKE.exe` могла получить права root.

Создание программы можно прервать в любой момент. Прогресс сохранится, и позже вы сможете продолжить с того же места.
На создание `BruteSSH.exe` уходит около 10 минут.

## Необязательный шаг — создание AutoLink.exe

На странице `Create Programs` вы увидите ещё одну доступную программу — `AutoLink.exe`.
Если вы готовы подождать ещё 10–15 минут, советую её создать.
Она заметно упрощает подключение к другим [серверам](../basic/servers.md), хотя пройти игру можно и без неё.

## Вступаем в первую фракцию CyberSec

Вскоре после достижения 50-го уровня взлома вы должны были получить такое сообщение:

```text
Message received from unknown sender:

We've been watching you. Your skills are very impressive. But you're wasting your talents.
If you join us, you can put your skills to good use and change the world for the better.
If you join us, we can unlock your full potential.

But first, you must pass our test. Find and install the backdoor on our server.

-CyberSec

This message was saved as csec-test.msg onto your home computer.
```

Если оно не пришло или вы случайно его закрыли, ничего страшного!
Сообщения сохраняются на домашнем компьютере.
Чтобы прочитать сообщение, введите в `Terminal` следующие команды:

```text
$ home
$ cat csec-test.msg
```

Это сообщение — часть основной цепочки заданий игры.
Его отправила `CyberSec` — [фракция](../basic/factions.md), которая предлагает вам пройти испытание.
Испытание простое. Найдите их [сервер](../basic/servers.md), взломайте его и установите бэкдор через `Terminal`.
Их [сервер](../basic/servers.md) называется `CSEC`.
Как и раньше, воспользуемся командой терминала `scan-analyze`:

```text
$ home
$ scan-analyze 2
```

Вы увидите участок сети со всеми [серверами](../basic/servers.md), от которых ваш домашний компьютер отделяет не более двух переходов.
Помните, что сеть генерируется случайным образом и у каждого она своя.
Вот нужный фрагмент моего вывода `scan-analyze`:

```text
┕ home
    ┃   Root Access: YES, Required hacking skill: 1
    ┃   Number of open ports required to NUKE: 5
    ┃   RAM: 8.00GB
    ┣ harakiri-sushi
    ┃     Root Access: NO, Required hacking skill: 40
    ┃     Number of open ports required to NUKE: 0
    ┃     RAM: 16.00GB
    ┕ iron-gym
    ┃   Root Access: NO, Required hacking skill: 100
    ┃   Number of open ports required to NUKE: 1
    ┃   RAM: 32.00GB
    ┕ CSEC
                Root Access: NO, Required hacking skill: 55
            Number of open ports required to NUKE: 1
            RAM: 8.00GB
```

Из него видно, что к `CSEC` можно добраться через `iron-gym`:

```text
$ connect iron-gym
$ connect CSEC
```

Если вы уже создали программу `AutoLink.exe`, подключиться к `CSEC` можно проще.
В результатах `scan-analyze` имена всех [серверов](../basic/servers.md) выделены белым и подчёркнуты.
Чтобы подключиться к [серверу](../basic/servers.md), достаточно нажать на его имя.
Просто нажмите `CSEC`!

Обязательно проверьте, какой навык взлома требуется для `CSEC`. У этого [сервера](../basic/servers.md)
требуемый уровень выбирается случайным образом в диапазоне от 51 до 60.
Хотя сообщение от CSEC приходит уже на 50-м уровне взлома, пройти испытание можно только тогда, когда навыка хватит для установки бэкдора на их [сервере](../basic/servers.md).

Подключившись к `CSEC`, вы сможете установить на этом [сервере](../basic/servers.md) бэкдор.
Чтобы получить права root на этом [сервере](../basic/servers.md), нужен один открытый порт.
Откроем порт SSH с помощью созданной ранее программы `BruteSSH.exe`.
В `Terminal` введите:

```text
$ run BruteSSH.exe
$ run NUKE.exe
$ backdoor
```

Вскоре после успешной установки бэкдора вы должны получить приглашение во [фракцию](../basic/factions.md) от `CyberSec`.
Примите его.
Если случайно отклоните приглашение, ничего страшного.
Откройте вкладку `Factions` (Alt + f). Там должна быть возможность принять приглашение.

Поздравляю!
Вы только что вступили в свою первую [фракцию](../basic/factions.md).
Пока делать что-либо в этой [фракции](../basic/factions.md) не нужно. Вернёмся к ней позже.

## Используем дополнительные серверы для взлома Joesguns

С программой `BruteSSH` вы сможете получить права root ещё на нескольких [серверах](../basic/servers.md).
На этих [серверах](../basic/servers.md) больше [оперативной памяти](../basic/ram.md) для запуска [скриптов](../basic/scripts.md).
Используем [оперативную память](../basic/ram.md) этих [серверов](../basic/servers.md), чтобы запустить ещё больше [скриптов](../basic/scripts.md), нацеленных на `joesguns`.

## Копируем скрипты

Вот [серверы](../basic/servers.md), на которых мы запустим наши [скрипты](../basic/scripts.md):

- `neo-net`
- `zer0`
- `max-hardware`
- `iron-gym`

На каждом из этих [серверов](../basic/servers.md) по 32 ГБ [оперативной памяти](../basic/ram.md).
Чтобы убедиться в этом, откройте `Terminal` и выполните команду `scan-analyze 3`.
Чтобы автоматизировать [взлом](../basic/hacking.md), скопируйте [скрипты](../basic/scripts.md) на эти [серверы](../basic/servers.md). Для этого откройте `Terminal` и выполните:

```text
$ home
$ scp early-hack-template.js neo-net
$ scp early-hack-template.js zer0
$ scp early-hack-template.js max-hardware
$ scp early-hack-template.js iron-gym
```

Поскольку на каждом из этих [серверов](../basic/servers.md) по 32 ГБ [оперативной памяти](../basic/ram.md), мы можем запустить скрипт для [взлома](../basic/hacking.md) в 12 потоков на каждом [сервере](../basic/servers.md).
Вы уже знаете, как подключаться к [серверам](../basic/servers.md).
Найдите каждый из указанных выше [серверов](../basic/servers.md) и подключитесь к нему, используя в `scan-analyze 3` команду `Terminal`.
Затем в `Terminal` выполните следующую команду для запуска скрипта [взлома](../basic/hacking.md) в 12 потоков:

```text
$ run early-hack-template.js -t 12
```

Помните, что с программой `AutoLink` для подключения достаточно нажать имя [сервера](../basic/servers.md) в результатах `scan-analyze`.

## Получаем доход от скриптов и зарабатываем репутацию в CyberSec

Теперь придётся подождать.
Пройдёт некоторое время, прежде чем ваши [скрипты](../basic/scripts.md) начнут приносить деньги.
Помните, что большинство ваших [скриптов](../basic/scripts.md) нацелено на `joesguns`.
Сначала им понадобится время, чтобы с помощью `grow()` и `weaken()` довести показатели [сервера](../basic/servers.md) до нужных значений, и только потом начнётся [взлом](../basic/hacking.md).
Зато после этого [скрипты](../basic/scripts.md) будут приносить очень хороший доход.

Для ориентира, примерно через два часа после запуска первого [скрипта](../basic/scripts.md) мои [скрипты](../basic/scripts.md) приносили \$20 тыс. в секунду и заработали в общей сложности \$70 млн.
(Эти показатели можно посмотреть на вкладке `Active Scripts`.)

Ещё через 15 минут доход вырос до \$25 тыс. в секунду, а [скрипты](../basic/scripts.md) заработали ещё \$55 млн.

Ваш результат зависит от того, как быстро вы зарабатывали на [преступлениях](../basic/crimes.md), [работе](../basic/companies.md) и [узлах Hacknet](../basic/hacknet_nodes.md), но эти цифры помогут оценить возможный доход от [скриптов](../basic/scripts.md).

А пока займёмся репутацией в `CyberSec` — нашей первой [фракции](../basic/factions.md).
Откройте вкладку `Factions` (Alt + f) в меню навигации слева и выберите `CyberSec`.
В середине страницы должна быть кнопка `Hacking Contracts`.
Нажмите её, чтобы получать [репутацию](../basic/reputation.md) в `CyberSec`. Работа на эту [фракцию](../basic/factions.md) также даст немного опыта взлома.
Чем выше ваш уровень взлома, тем больше [репутации](../basic/reputation.md) вы получите.
Работая на [фракцию](../basic/factions.md), можно полностью сосредоточиться на работе и зарабатывать [репутацию](../basic/reputation.md) с максимальной скоростью.
Можно и параллельно заниматься другими делами, но тогда [репутация](../basic/reputation.md) будет расти немного медленнее, пока вы снова не сосредоточитесь.
Прервать работу на [фракцию](../basic/factions.md) можно в любой момент без потери уже заработанной [репутации](../basic/reputation.md).

## Покупаем улучшения и аугментации

Как я уже упоминал, за 1–2 часа я заработал больше \$200 млн.
Пора потратить все эти деньги на постоянные улучшения, которые помогут продвинуться дальше!

## Увеличиваем оперативную память домашнего компьютера

Сейчас важнее всего увеличить объём [оперативной памяти](../basic/ram.md) домашнего компьютера.
Так вы сможете запускать больше [скриптов](../basic/scripts.md).

Чтобы расширить [оперативную память](../basic/ram.md), откройте вкладку `City` и посетите компанию `Alpha Enterprises`.
Там будет кнопка с надписью `Upgrade 'home' RAM (8.00GB -> 16.00GB) - $1.010m`.
Нажмите её, чтобы увеличить объём [оперативной памяти](../basic/ram.md).

Рекомендую довести объём [оперативной памяти](../basic/ram.md) домашнего компьютера **как минимум** до 128 ГБ.
Если получится больше, ещё лучше.

## Покупаем первые аугментации

Набрав около 1000 очков [репутации](../basic/reputation.md) в `CyberSec`, вы сможете купить у этой [фракции](../basic/factions.md) первую [аугментацию](../basic/augmentations.md).

Для этого откройте вкладку `Factions` в меню навигации слева (Alt + f) и выберите `CyberSec`.
Ближе к низу страницы есть кнопка с надписью `Purchase Augmentations`.
Она откроет страницу со всеми [аугментациями](../basic/augmentations.md), которые предлагает `CyberSec`.
Некоторые из них пока могут быть заблокированы.
Чтобы открыть их, нужно заработать больше [репутации](../basic/reputation.md) в `CyberSec`.

[Аугментации](../basic/augmentations.md) дают постоянные улучшения в виде множителей.
В начале игры множители невелики, поэтому эффект слабый.
Однако множители [аугментаций](../basic/augmentations.md) **перемножаются между собой**, поэтому по мере установки новых [аугментаций](../basic/augmentations.md) суммарный эффект значительно усиливается.

Поэтому в начале игры советую вкладывать больше денег в расширение [оперативной памяти](../basic/ram.md) домашнего компьютера, чем в [аугментации](../basic/augmentations.md).
Когда [оперативной памяти](../basic/ram.md) хватит для одновременного запуска множества [скриптов](../basic/scripts.md), вы сможете зарабатывать гораздо больше денег и позже купить все эти [аугментации](../basic/augmentations.md).

Сейчас рекомендую купить хотя бы `Neurotrainer I` — [аугментацию](../basic/augmentations.md) от `CyberSec`.
Если останутся деньги, советую также купить `BitWire` и несколько уровней `NeuroFlux Governor` (`NFG`) из списка [аугментаций](../basic/augmentations.md).
Учтите, что после каждой покупки [аугментации](../basic/augmentations.md) **цена следующей возрастает на 90%**, поэтому сначала покупайте самую дорогую [аугментацию](../basic/augmentations.md).
Не волнуйтесь, как только вы решите установить [аугментации](../basic/augmentations.md), цены вернутся к исходным значениям.

## Что дальше

На этом пошаговая часть руководства заканчивается!
Продолжайте исследовать возможности игры.
Многие из них мы даже не упомянули в этом руководстве, а по мере прохождения откроется ещё больше!

Загляните также в документацию API и посмотрите, что с его помощью можно сделать.
По-моему, самое интересное в игре — писать [скрипты](../basic/scripts.md) для выполнения и автоматизации самых разных задач!

Вот несколько идей, чем заняться в ближайшее время.

## Установка аугментаций и сброс прогресса

Купленные [аугментации](../basic/augmentations.md) начнут действовать только после установки.
Установка [аугментаций](../basic/augmentations.md) — это игровая механика «мягкого сброса», или «престижа».

Чтобы установить [аугментации](../basic/augmentations.md), откройте вкладку `Augmentations` (Alt + a) в меню навигации слева.
Вы увидите список всех купленных [аугментаций](../basic/augmentations.md).
Под ним будет кнопка с надписью `Install Augmentations`.
Будьте осторожны, отменить это действие после нажатия кнопки можно только загрузкой более раннего сохранения.

## Автоматизируем запуск скриптов

При каждой установке [аугментаций](../basic/augmentations.md) все ваши [скрипты](../basic/scripts.md) останавливаются, и их приходится запускать заново.
Делать это вручную после каждой установки [аугментаций](../basic/augmentations.md) утомительно, поэтому стоит написать [скрипт](../basic/scripts.md), который автоматизирует процесс.
Вот простой пример [скрипта](../basic/scripts.md) автозапуска.
Смело меняйте его под свои нужды.

```js
/** @param {NS} ns */
export async function main(ns) {
  // Array of all servers that don't need any ports opened
  // to gain root access. These have 16 GB of RAM
  const servers0Port = ["sigma-cosmetics", "joesguns", "nectar-net", "hong-fang-tea", "harakiri-sushi"];

  // Array of all servers that only need 1 port opened
  // to gain root access. These have 32 GB of RAM
  const servers1Port = ["neo-net", "zer0", "max-hardware", "iron-gym"];

  // Copy our scripts onto each server that requires 0 ports
  // to gain root access. Then use nuke() to gain admin access and
  // run the scripts.
  for (let i = 0; i < servers0Port.length; ++i) {
    const serv = servers0Port[i];

    ns.scp("early-hack-template.js", serv);
    ns.nuke(serv);
    ns.exec("early-hack-template.js", serv, 6);
  }

  // Wait until we acquire the "BruteSSH.exe" program
  while (!ns.fileExists("BruteSSH.exe")) {
    await ns.sleep(60000);
  }

  // Copy our scripts onto each server that requires 1 port
  // to gain root access. Then use brutessh() and nuke()
  // to gain admin access and run the scripts.
  for (let i = 0; i < servers1Port.length; ++i) {
    const serv = servers1Port[i];

    ns.scp("early-hack-template.js", serv);
    ns.brutessh(serv);
    ns.nuke(serv);
    ns.exec("early-hack-template.js", serv, 12);
  }
}
```

## Советы на разные случаи

- В начале игры выгоднее тратить деньги на расширение [оперативной памяти](../basic/ram.md) и покупку новых облачных [серверов](../basic/servers.md), чем на [аугментации](../basic/augmentations.md)
- Чем больше денег на [сервере](../basic/servers.md), тем эффективнее функции `hack()` и `grow()`.
  Обе функции работают с процентами, а не с фиксированными суммами.
  `hack()` крадёт долю всех доступных на [сервере](../basic/servers.md) денег, а `grow()` увеличивает сумму на [сервере](../basic/servers.md) на X%.
- Сумма денег на [сервере](../basic/servers.md) ограничена.
  У каждого [сервера](../basic/servers.md) свой предел.
  Функция `getServerMaxMoney()` позволяет узнать эту максимальную сумму.
- На этом этапе игры боевые характеристики (сила, защита и другие) гораздо менее полезны, чем навык взлома.
  Не тратьте слишком много времени и денег на получение боевого опыта.
- Обычно для взлома стоит выбирать [сервер](../basic/servers.md) с наибольшим значением отношения `MaxMoney / MinimumSecurityLevel` при условии, что его показатель `RequiredHackingLevel` ниже половины вашего уровня взлома.
