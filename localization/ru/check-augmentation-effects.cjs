const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");
const load = (file) => fs.readFileSync(path.resolve(__dirname, "../..", file), "utf8");
const fromGame = load("src/Augmentation/Augmentation.ts");
const base = process.argv[2];
assert(base, "Pass the merged ru-ui.js path");
const runtime = fs.readFileSync(base, "utf8").replace("  if(document.readyState", "  globalThis.test={translate,translateAugmentationEffect,transNode};\n  if(document.readyState");
const scope = { document: { readyState: "loading", addEventListener() {} } };
vm.runInNewContext(runtime, scope);
const { translate, translateAugmentationEffect, transNode } = scope.test;
const suffixes = [...fromGame.matchAll(/(?:h|desc) \+= `\\n[+-]\$\{f\(.+?\)\} (.+?)`/gu)].map((m) => m[1]);
assert.equal(suffixes.length, 35);
for (const suffix of suffixes) {
  const source = "+12.30% " + suffix;
  assert.match(translateAugmentationEffect(source), /^\+12\.30% [а-я]/iu, suffix);
}
const cases = new Map([
  ["Effects:\n+10.00% exp for all skills\n-20.00% hacknet purchase cost\nStart with 1000000 after installing Augmentations.", "Эффекты:\n+10.00% к опыту по всем навыкам\n-20.00% к стоимости покупки узла Hacknet\nСтартовый баланс после установки аугментаций: $1000000."],
  ["Effects:\n+-5.0% all skills\n+3.00% faster hack(), grow(), and weaken()\nStart with BruteSSH.exe and FTPCrack.exe after installing Augmentations.", "Эффекты:\n-5.0% ко всем навыкам\n+3.00% к скорости hack(), grow() и weaken()\nПрограммы после установки аугментаций: BruteSSH.exe, FTPCrack.exe."],
  ["You don't have enough money to purchase Neurotrainer I.", "Для покупки «Neurotrainer I» не хватает денег."],
  ["You don't have enough faction reputation to purchase Neurotrainer I.", "Для покупки «Neurotrainer I» не хватает репутации во фракции."],
  ["You must first purchase or install Alpha,Beta before you can purchase this one.", "Сначала купите или установите необходимые аугментации: Alpha, Beta."],
  ["You already installed the 'Neurotrainer I' augmentation.", "Вы уже установили аугментацию «Neurotrainer I»."],
  ["You have not purchased any Augmentations to install!", "Нет купленных аугментаций для установки!"],
  ["You slowly drift to sleep as scientists put you under in order to install the following Augmentations:\nNeurotrainer I\nNeuroFlux Governor - 2\n\nYou wake up in your home... you feel different...", "Вы засыпаете под наркозом. Учёные устанавливают аугментации:\nNeurotrainer I\nNeuroFlux Governor - 2\n\nВы просыпаетесь дома и чувствуете перемены."],
  ["This special augmentation can be leveled up infinitely. Each level of this augmentation increases MOST multipliers by 1% (+0.123456%), stacking multiplicatively.", "Эту аугментацию можно улучшать бесконечно. Каждый уровень повышает большинство множителей на 1% (бонус: 0.123456%). Эффекты уровней перемножаются."],
  ["unknown +10.00% all skills", "unknown +10.00% all skills"],
  ["Effects:\ncustom line", "Эффекты:\ncustom line"],
]);
for (const [en, ru] of cases) assert.equal(translate(en), ru, en);
const raw = load("src/Augmentation/Augmentations.ts");
const syntax = ts.createSourceFile("Augmentations.ts", raw, ts.ScriptTarget.Latest, true);
let authored = 0;
function constant(n) {
  if (ts.isStringLiteralLike(n)) return n.text;
  if (!ts.isBinaryExpression(n) || n.operatorToken.kind !== ts.SyntaxKind.PlusToken) return undefined;
  const a = constant(n.left), b = constant(n.right);
  return a === undefined || b === undefined ? undefined : a + b;
}
function visit(n) {
  if (ts.isPropertyAssignment(n) && n.name.getText(syntax) === "stats") {
    const text = constant(n.initializer);
    if (text) { assert.match(translate(text), /[а-я]/iu, text); ++authored; }
  }
  ts.forEachChild(n, visit);
}
visit(syntax);
assert.equal(authored, 24);
const same = { nodeType: 3, nodeValue: cases.keys().next().value, parentElement: { closest: () => true } };
transNode(same);
assert.equal(same.nodeValue, cases.keys().next().value);
console.log(`PASS: ${suffixes.length} effect templates; ${authored} existing/new static effects; ${cases.size} exact cases; excluded user output remains untouched.`);
