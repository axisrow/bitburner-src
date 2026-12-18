const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");

const read = (file) => readFileSync(join(__dirname, file), "utf8");
const merged = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], "utf8")) : {};
Object.assign(merged, JSON.parse(read("ui.json")));
const runtime = read("ui-runtime.js");
const hook = "  if(document.readyState";
assert.equal(runtime.split(hook).length, 2);
const document = {
  readyState: "loading",
  addEventListener() {},
  createTreeWalker() { return { nextNode() { return false; } }; },
};
const scope = { document, NodeFilter: { SHOW_TEXT: 4 } };
vm.runInNewContext(
  "const ru = new Map(Object.entries(" + JSON.stringify(merged) + "));\n" +
    runtime.replace(hook, "  globalThis.test={scan,translate};\n" + hook),
  scope,
);
const { scan, translate } = scope.test;

const upstream = (file) => read("../../src/" + file);
assert.match(upstream("Faction/ui/AugmentationsPage.tsx"), /placeholder="Filter augmentations"/);
assert.match(upstream("Faction/ui/DonateOption.tsx"), /placeholder=\{"Donation amount"\}/);
assert.match(upstream("Faction/ui/FactionsRoot.tsx"), /\} Augmentations left/);
assert.match(upstream("Terminal/ui/TerminalInput.tsx"), /Possible autocomplete candidates:/);
assert.match(upstream("Augmentation/ui/PurchasableAugmentations.tsx"), /props\.owned \? "Owned" : "Buy"/);
assert.match(upstream("ui/React/LogBoxManager.tsx"), /"Expand" : "Minimize"/);

for (const [en, ru] of Object.entries({
  "Augments": "Аугментации",
  "Back": "Назад",
  "Cancel": "Отмена",
  "donate": "Пожертвовать",
  "Owned": "Куплено",
  "Share": "Поделиться",
  "Expand": "Развернуть",
  "Minimize": "Свернуть",
  "Possible autocomplete candidates:": "Варианты автодополнения:",
  "No Augmentations left": "Аугментаций не осталось",
  "24 Augmentations left": "Осталось аугментаций: 24",
  "Augments.js": "Augments.js",
  "Missing 1 pre-requisite(s)": "Не выполнено требований: 1",
  "Missing 5 pre-requisite(s)": "Не выполнено требований: 5",
  "1.000k rep": "1.000k реп.",
  "Effects:\n+10.00% exp for all skills\nExample untouched": "Эффекты:\n+10.00% к опыту по всем навыкам\nExample untouched",
  ". Augmentations are powerful upgrades that will enhance your abilities.": ". Аугментации улучшают ваши способности.",
})) {
  assert.equal(translate(en), ru);
  assert.equal(translate(ru), ru);
}

function field(placeholder, { mui = true, context } = {}) {
  const attributes = new Map([["placeholder", placeholder], ["value", "Owned.js"]]);
  return {
    nodeType: 1,
    isConnected: true,
    value: "Owned.js",
    matches(selector) {
      return selector === "input.MuiInputBase-input[placeholder]" && mui && attributes.has("placeholder");
    },
    closest(list) {
      return list.split(",").some((selector) => ["input", context].includes(selector)) ? this : null;
    },
    getAttribute(key) { return attributes.get(key); },
    setAttribute(key, value) { attributes.set(key, value); },
  };
}
const filter = field("Filter augmentations");
const donate = field("Donation amount");
const unrelated = field("Owned");
const nonMui = field("Filter augmentations", { mui: false });
const terminal = field("Filter augmentations", { context: "#terminal-input" });
const editor = field("Donation amount", { context: ".monaco-editor" });
const container = {
  nodeType: 1,
  isConnected: true,
  matches: () => false,
  closest: () => null,
  hasAttribute: () => false,
  querySelectorAll: (selector) =>
    [filter, donate, unrelated, nonMui, terminal, editor].filter((node) => node.matches(selector)),
};
scan(container);
assert.equal(filter.getAttribute("placeholder"), "Поиск аугментаций");
assert.equal(donate.getAttribute("placeholder"), "Сумма пожертвования");
assert.equal(unrelated.getAttribute("placeholder"), "Owned");
assert.equal(nonMui.getAttribute("placeholder"), "Filter augmentations");
assert.equal(terminal.getAttribute("placeholder"), "Filter augmentations");
assert.equal(editor.getAttribute("placeholder"), "Donation amount");
for (const input of [filter, donate, unrelated, nonMui, terminal, editor]) {
  assert.equal(input.value, "Owned.js");
  assert.equal(input.getAttribute("value"), "Owned.js");
}
filter.setAttribute("placeholder", "Filter augmentations");
scan(filter);
assert.equal(filter.getAttribute("placeholder"), "Поиск аугментаций");
for (const selector of ["#terminal", "[data-script-log]", ".monaco-editor"]) {
  const node = {
    nodeType: 3,
    nodeValue: "24 Augmentations left",
    parentElement: { closest: (list) => list.split(",").includes(selector) },
  };
  scan(node);
  assert.equal(node.nodeValue, "24 Augmentations left");
}
console.log("PASS: verified source labels, translated control UI, and preserved terminal, script output, editor and input values.");
