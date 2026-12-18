const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const source = fs.readFileSync(process.argv[2], "utf8");
const hooks = "  if(document.readyState";
assert.equal(source.split(hooks).length, 2);
const scope = { document: { readyState: "loading", addEventListener() {} } };
vm.runInNewContext(source.replace(hooks, "  globalThis.test={translate,transNode};\n" + hooks), scope);
const { translate, transNode } = scope.test;

// Fixtures reproduce separate text nodes from the v3.0.2 screen and report.
for (const [en, ru] of Object.entries({
  "Str\u00a0": "Сил\u00a0",
  "Def\u00a0": "Защ\u00a0",
  "Dex\u00a0": "Лов\u00a0",
  "Agi\u00a0": "Пров\u00a0",
  "Cha\u00a0": "Хар\u00a0",
  "Int\u00a0": "Инт\u00a0",
  " hashes": " хешей",
  "This program cracks open FTP ports by exploiting weak credentials": "Игровая программа открывает порты FTP, используя слабые учетные данные",
  "This virus opens up HTTP ports by exploiting web servers' vulnerabilities": "Игровой вирус открывает порты HTTP, используя уязвимости веб-серверов",
  "This virus opens SQL ports by injecting malicious code into databases": "Игровой вирус открывает порты SQL, внедряя вредоносный код в базы данных",
})) {
  const node = { nodeType: 3, nodeValue: en, parentElement: { closest: () => false } };
  transNode(node);
  assert.equal(node.nodeValue, ru);
  transNode(node);
  assert.equal(node.nodeValue, ru, "translating the same node twice must do nothing");
}
for (const name of ["FTPCrack.exe", "HTTPWorm.exe", "SQLInject.exe", "ns.getPlayer()", "250"]) {
  assert.equal(translate(name), name);
}
const editor = { nodeType: 3, nodeValue: "Str", parentElement: { closest: () => true } };
transNode(editor);
assert.equal(editor.nodeValue, "Str");
console.log("PASS: 10 UI gaps, repeated rendering, names and numeric/editor preservation.");
for (const [en, ru] of Object.entries({
  "Complete hacking contracts for your faction. Your effectiveness, which determines how much reputation you gain for this faction, is based completely on your hacking skill. You will gain hacking exp.": "Выполняйте контракты по взлому для своей фракции. Прирост репутации зависит только от навыка взлома. За контракты вы получаете опыт взлома.",
  "Carry out field missions for your faction. Your effectiveness, which determines how much reputation you gain for this faction, is based on all of your stats equally. You will gain exp for all stats.": "Выполняйте полевые задания для своей фракции. Все характеристики одинаково влияют на прирост репутации. За задания вы получаете опыт по всем характеристикам.",
  "Serve in a security detail for your faction. Your effectiveness, which determines how much reputation you gain for this faction, is based on your combat stats and your hacking skill. You will gain exp for all combat stats and hacking.": "Выполняйте задания по охране для своей фракции. Прирост репутации зависит от боевых характеристик и навыка взлома. Вы получаете боевой опыт и опыт взлома.",
  "Throughout the game you may receive invitations from factions. There are many different factions, and each faction has different criteria for determining its potential members. Joining a faction and furthering its cause is crucial to progressing in the game and unlocking endgame content.": "По ходу игры вы можете получать приглашения от фракций. У каждой свои требования к новым участникам. Вступайте во фракции и помогайте им, чтобы продвигаться по игре и открыть поздние этапы.",
  "This page displays a list of all of your scripts that are currently running across every machine. It also provides information about each script's production. The scripts are categorized by the hostnames of the servers on which they are running.": "Здесь показаны все запущенные скрипты и результаты их работы. Скрипты сгруппированы по именам серверов, на которых они выполняются.",
  "NeuroFlux Governor - Level": "NeuroFlux Governor — уровень",
  "Entropy Virus - Level": "Вирус энтропии — уровень"
})) {
  assert.equal(translate(en), ru);
  assert.equal(translate(en.replace(/ /g, " \n ")), ru);
}
assert.equal(translate("Recent Errors (12)"), "Последние ошибки (12)");
assert.equal(translate("Recent Errors (0)"), "Последние ошибки (0)");
assert.equal(translate("Recent Errors"), "Последние ошибки");
assert.equal(translate("Recent Errors (n/a)"), "Recent Errors (n/a)");
assert.equal(translate("412"), "412");
console.log("PASS: 7 source-verified strings plus the error counter, whitespace and numeric preservation.");

const purchase = (name) =>
  "You purchased " + name + ". Its enhancements will not take effect until they are installed. " +
  "To install your augmentations, go to the 'Augmentations' tab on the left-hand navigation menu. " +
  "Purchasing additional augmentations will now be more expensive.";
const purchasePrefix = (name) => "Вы купили «" + name + "». Улучшения вступят в силу после установки. " +
  "Для установки откройте «Аугментации» в меню слева. Следующие аугментации будут стоить дороже.";
for (const [en, ru] of [
  [purchase("Neurotrainer I"), purchasePrefix("Neurotrainer I")],
  [purchase("Cranial Signal Processors - Gen I").replace("installed. To", "installed.\n To"), purchasePrefix("Cranial Signal Processors - Gen I")],
  ["Displaying scripts 1-3 of 3", "Скрипты 1–3 из 3"],
  ["Displaying scripts 11-20 of 23", "Скрипты 11–20 из 23"],
  ["1-1 of 1", "1–1 из 1"],
  ["LOG", "Журнал"],
  ["└ Args: ", "└ Аргументы: "],
  ["└ Args: [\"harakiri-sushi\"]", "└ Аргументы: [\"harakiri-sushi\"]"],
  ["\u00a0239.250 hacking exp", "\u00a0239.250 опыта взлома"],
  ["4.582k hacking exp / sec", "4.582k опыта взлома / сек"],
  ["[\"harakiri-sushi\"]", "[\"harakiri-sushi\"]"],
  ["bn1-four-income.js", "bn1-four-income.js"],
  ["ns.grow('harakiri-sushi')", "ns.grow('harakiri-sushi')"],
]) {
  assert.equal(translate(en), ru);
  assert.equal(translate(ru), ru);
}
console.log("PASS: 13 cases for the purchase dialog and Active Scripts screen.");

for (const [en, ru] of Object.entries({
  "This page displays any programs that you are able to create. Writing the code for a program takes time, which can vary based on how complex the program is. If you are working on creating a program you can cancel at any time. Your progress will be saved and you can continue later.": "Здесь показаны программы, которые вы можете создать. Время разработки зависит от сложности программы. Работу можно прервать в любой момент: прогресс сохранится, и вы сможете продолжить позже.",
  "You are currently working on coding ": "Вы пишете программу ",
  "You've finished creating DeepscanV1.exe!\nThe new program can be found on your home computer.": "Вы создали DeepscanV1.exe!\nПрограмма доступна на домашнем компьютере.",
  "DeepscanV1.exe": "DeepscanV1.exe",
  "As your reputation with this faction rises, you will unlock augmentations, which you can purchase to enhance your abilities.": "Повышайте репутацию, чтобы открыть и купить аугментации, улучшающие ваши способности.",
  "Joining this Faction will prevent you from joining its": "После вступления вы не сможете присоединиться к ее",
  "enemies until you next install augmentations.": "противникам до следующей установки аугментаций.",
  "Invalid reconnection delay": "Недопустимый интервал переподключения",
  "Diagnose Files": "Диагностика файлов",
  "Credits": "Авторы",
})) {
  assert.equal(translate(en), ru);
  assert.equal(translate(ru), ru);
}
console.log("PASS: 10 program, faction and settings cases, including unchanged program filename.");
