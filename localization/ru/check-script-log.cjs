const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { stripTypeScriptTypes } = require("node:module");

const read = (file) => fs.readFileSync(path.join(__dirname, "../..", file), "utf8");
const exportedClass = (file, name) => {
  const marker = "export class " + name;
  return read(file).split(marker)[1]?.replace(/^/, "class " + name);
};
const terminalLines = [];
const scope = vm.createContext({
  Settings: { MaxLogCapacity: 50, TimestampsFormat: "" },
  RamCostConstants: { Base: 1.6 },
  GetServer: () => ({ scripts: new Map([["default.js", {}]]) }),
  formatTime: () => "20:04:05",
  Terminal: { print: (line) => terminalLines.push(line), printRaw: (line) => terminalLines.push(line) },
  makeSerializable: (_, ctor, options) => Object.keys(new ctor()).filter((key) => !options.removedKeys.includes(key)),
  Generic_toJSON: (_, data, keys) => Object.fromEntries(keys.map((key) => [key, data[key]])),
});
const load = (source) => {
  assert(source, "source fixture could not locate the entry point");
  vm.runInContext(stripTypeScriptTypes(source), scope);
};

load(exportedClass("src/Script/RunningScript.ts", "RunningScript"));
load(exportedClass("src/Netscript/WorkerScript.ts", "WorkerScript"));
load(read("src/ui/React/translateBuiltinScriptLog.ts").replace("export function", "function"));
const api = read("src/NetscriptFunctions.ts").split("  getScriptLogs: ")[1]?.split("\n  clearLog: ")[0];
assert(api?.includes("return runningScriptObj.logs.map((x) => String(x));"));
const apiBody = api.slice(0, api.indexOf("\n  },") + 4);
load("const getScriptLogs = " + apiBody);
const declarations = vm.runInContext("({ RunningScript, WorkerScript, translateBuiltinScriptLog, getScriptLogs })", scope);
const { RunningScript, WorkerScript, translateBuiltinScriptLog, getScriptLogs } = declarations;
const log = new RunningScript();
const worker = new WorkerScript(log, 1);
const ready = (i, russian = true) => translateBuiltinScriptLog(log.logs[i], log.isBuiltInLog(i), russian);
const rawApiLogs = () => [...getScriptLogs({}, 1)];
scope.helpers = { scriptIdentifier: () => 1, getRunningScript: () => log };

const grow = "Available money on 'harakiri-sushi' grown by 4.142499%. Gained 239.250 hacking exp (t=29).";
worker.log("grow", () => grow);
worker.print("grow: " + grow);
assert.equal(ready(0), "grow: Запас денег на «harakiri-sushi» вырос на 4.142499%. Получено опыта взлома: 239.250 (t=29).");
assert.equal(ready(1), "grow: " + grow);
assert.equal(ready(0, false), "grow: " + grow);
assert.deepEqual(rawApiLogs(), ["grow: " + grow, "grow: " + grow]);
log.displayLog();
assert.deepEqual(terminalLines, rawApiLogs());
assert(!Object.keys(log.jsonReplacer()).some((key) => /logs/i.test(key)));

scope.Settings.TimestampsFormat = "HH:mm:ss";
worker.log("weaken", () => "Executing on 'harakiri-sushi' in 1 minute 34.787 seconds (t=29)");
assert.equal(ready(2), "[20:04:05] weaken: Операция на «harakiri-sushi» завершится через 1 мин 34.787 сек (t=29)");
assert.equal(rawApiLogs()[2], "[20:04:05] weaken: Executing on 'harakiri-sushi' in 1 minute 34.787 seconds (t=29)");
scope.Settings.TimestampsFormat = "";

for (const [prefix, original, expected] of [
  ["weaken", "'harakiri-sushi' security level weakened to 5. Gained 239.250 hacking exp (t=29)", "Защита «harakiri-sushi» снижена до 5. Получено опыта взлома: 239.250 (t=29)"],
  ["hack", "Successfully hacked 'harakiri-sushi' for $46.013k and 239.250 exp (t=29)", "С «harakiri-sushi» получено $46.013k. Опыт: 239.250 (t=29)"],
  ["getServerSecurityLevel", "returned 5.116 for 'harakiri-sushi'", "Результат для 'harakiri-sushi': 5.116"],
  ["getServerMinSecurityLevel", "returned 5.000 for harakiri-sushi", "Результат для harakiri-sushi: 5.000"],
  ["getServerMoneyAvailable", "returned $496.401k for 'harakiri-sushi'", "Результат для 'harakiri-sushi': $496.401k"],
  ["getServerMaxMoney", "returned $100.000m for 'harakiri-sushi'", "Результат для 'harakiri-sushi': $100.000m"],
  ["getServerMoneyAvailable", "returned player's money: $50.039m", "Деньги игрока: $50.039m"],
  ["weaken", "Unhandled template", "Unhandled template"],
]) {
  worker.log(prefix, () => original);
  assert.equal(ready(log.logs.length - 1), prefix + ": " + expected);
}

for (const name of ["sleep", "asleep"]) {
  const line = "Sleeping for 2 minutes 1.500 seconds.";
  worker.log(name, () => line);
  assert.equal(ready(log.logs.length - 1), name + ": Ожидание: 2 мин 1.500 сек.");
  assert.equal(ready(log.logs.length - 1, false), name + ": " + line);
  worker.print(name + ": " + line);
  assert.equal(ready(log.logs.length - 1), name + ": " + line);
  assert.equal(rawApiLogs().at(-2), name + ": " + line);
}

log.clearLog();
scope.Settings.MaxLogCapacity = 1;
worker.log("grow", () => grow);
worker.print("grow: " + grow);
worker.log("grow", () => grow);
assert.equal(log.logs.length, 2); // Keep the existing capacity semantics.
assert.equal(log.isBuiltInLog(0), false);
assert.equal(log.isBuiltInLog(1), true);
log.clearLog();
assert.equal(log.isBuiltInLog(1), false);
assert.deepEqual(rawApiLogs(), []);
worker.print("grow: " + grow);
assert.equal(ready(0), "grow: " + grow);

const renderer = read("src/ui/React/LogBoxManager.tsx");
assert.match(renderer, /data-script-log/);
assert.match(renderer, /translateBuiltinScriptLog\(\s*line,\s*script\.isBuiltInLog\(i\),\s*document\.documentElement\.lang === "ru" \|\| Settings\.Locale === "ru",/);
assert.match(read("localization/ru/ui-runtime.js"), /\[data-script-log\]/);
console.log("PASS: built-in vs identical user log, Russian gate, raw API/terminal, timestamps, eight log templates, trim/clear, and native tail wiring.");
