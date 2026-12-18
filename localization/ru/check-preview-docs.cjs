const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { stripTypeScriptTypes } = require("node:module");

const script = fs.readFileSync("src/Documentation/root.ts", "utf8")
  .split("export const resolvePage = ")[1].split("\n\nexport const getPage")[0];
const catalog = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const fakeEnglish = {
  "en/changelog-v0.md": "English changelog",
  "en/changelog-v2.md": "English fallback",
  "nsDoc/bitburner.ns.hack.md": "English hack",
};
const browser = {
  console,
  AllPages: fakeEnglish,
  navigator: { language: "en-US" },
  document: { documentElement: { lang: "ru" } },
  bitburnerRussianDocs: catalog,
};
const resolve = vm.runInNewContext(stripTypeScriptTypes("const resolve = " + script + "\nresolve"), browser);
const hack = "nsDoc/bitburner.ns.hack.md";
assert.deepEqual(Object.keys(catalog).filter((k) => /^nsDoc\/bitburner\.ns\.(hack|grow|weaken)\.md$/.test(k)).sort(),
  ["nsDoc/bitburner.ns.grow.md", hack, "nsDoc/bitburner.ns.weaken.md"]);
assert.equal(resolve(hack).pageContent, catalog[hack]);
assert.equal(resolve(hack).pageName, hack);
assert.equal(resolve("changelog-v0.md").pageContent, catalog["en/changelog-v0.md"]);
assert.equal(resolve("changelog-v2.md").pageContent, fakeEnglish["en/changelog-v2.md"]);
browser.document.documentElement.lang = "en";
assert.equal(resolve(hack).pageContent, fakeEnglish[hack]);
console.log("PASS: localized guide and API resolve in Russian preview; English fallback and page paths preserved.");
