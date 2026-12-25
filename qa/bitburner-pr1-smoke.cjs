// Isolated Linux QA harness: normal vs documented overlay preview, no Steam save.
const { chromium } = require(process.env.BB_PLAYWRIGHT);
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const out = path.resolve("qa-evidence");
const origin = "http://127.0.0.1:18845";
const results = [];
async function main() {
  const browser = await chromium.launch({headless:true});
  async function fresh() {
    const context = await browser.newContext({viewport:{width:1440,height:1000},locale:"en-US"});
    await context.route("**/*",route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    return {context,page};
  }
  async function see(locator,label) {
    await locator.waitFor({state:"visible"});
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    assert(box && box.width > 0 && box.height > 0, label + ": no rendered bounds");
    const text = await locator.innerText();
    results.push({label,text,visible:true,box});
    console.log("PASS:",label,JSON.stringify(text.slice(0,200)));
    return locator;
  }
  async function nav(page,text) {
    const loc=page.getByRole("button",{name:text,exact:true}).first();
    await loc.click();
  }
  async function shot(page,name) {
    await page.screenshot({path:path.join(out,name+".png"),animations:"disabled",fullPage:false});
    fs.writeFileSync(path.join(out,name+".txt"),await page.locator("body").innerText());
  }
  async function boot(page,localized) {
    await page.goto(origin+(localized?"/ru-preview.html":"/index.html"),{waitUntil:"domcontentloaded"});
    await page.getByText("Bitburner v3.0.2",{exact:true}).first().waitFor();
    await page.waitForFunction(()=>!!globalThis.Bitburner?.Player);
    const skip=page.getByRole("button",{name:localized?/выйти из обучения|пропустить/i:/exit tutorial|skip tutorial|skip/i}).first();
    if (await skip.isVisible()) await skip.click();
    assert.equal(await page.evaluate(()=>!!globalThis.bitburnerRussianDocs),localized);
    assert.equal(await page.evaluate(()=>document.documentElement.lang==="ru"),localized);
    // Same user-visible collapse in both languages: the floating overview otherwise covers text in both versions.
    const expanded=page.locator('button[aria-label="expand or collapse character overview"] svg[data-testid="KeyboardArrowUpIcon"]');
    if(await expanded.isVisible()) {
      await expanded.click();
      await page.locator('button[aria-label="expand or collapse character overview"] svg[data-testid="KeyboardArrowDownIcon"]').waitFor({state:"visible"});
    }
  }
  const en = await fresh();
  const ru = await fresh();
  const errors=[];
  ru.page.on("pageerror",error=>errors.push(String(error)));
  try {
    await boot(en.page,false);
    await nav(en.page,"Hacknet");
    await see(en.page.locator("p").filter({hasText:"The Hacknet is a global, decentralized network of machines."}).first(),"normal index English control");
    await shot(en.page,"00-normal-hacknet");
    await boot(ru.page,true);
    await nav(ru.page,"Hacknet");
    await see(ru.page.locator("p").filter({hasText:"Hacknet — глобальная децентрализованная сеть компьютеров."}).first(),"translated Hacknet heading paragraph");
    await see(ru.page.locator("p").filter({hasText:"Здесь можно купить узлы Hacknet"}).first(),"translated Hacknet purchase paragraph");
    await see(ru.page.locator("p").filter({hasText:"Узлы Hacknet приносят пассивный доход"}).first(),"translated Hacknet passive-income paragraph");
    assert.equal(await ru.page.locator("body").innerText().then(s=>s.includes("The Hacknet is a global, decentralized network of machines.")),false);
    await shot(ru.page,"01-ru-hacknet");
    await nav(ru.page,"Характеристики");
    for (const [label,word] of [["karma","Карма"],["strength","Сила"],["defense","Защита"],["dexterity","Ловкость"],["agility","Проворство"],["charisma","Харизма"]]) {
      await see(ru.page.getByText(word,{exact:true}).first(),"translated stat "+label);
    }
    await shot(ru.page,"02-ru-stats");
    // Only the fresh browser game's synthetic state, not disk or an imported save.
    await ru.page.evaluate(()=>Bitburner.Player.augmentations.push({name:"NeuroFlux Governor",level:1}));
    await nav(ru.page,"Аугментации");
    // MUI Tooltips set accessible names to their tooltip descriptions; assert the actual visible button labels.
    const sortName=ru.page.locator("button").filter({hasText:/^По алфавиту$/});
    const sortTime=ru.page.locator("button").filter({hasText:/^По времени получения$/});
    await see(sortName,"augmentation sort by name");
    await see(sortTime,"augmentation sort by acquisition");
    await sortName.click();
    await sortTime.click();
    await ru.page.mouse.move(10,980);
    const neuro = ru.page.locator("p").filter({hasText:"Эффект NeuroFlux Governor растет благодаря реальному донорству крови игроками."}).first();
    await see(neuro,"translated split NeuroFlux notice");
    await shot(ru.page,"03-ru-augmentations");
    await neuro.locator("a").filter({hasText:/^здесь$/}).click();
    await see(ru.page.getByText("Программа донорства крови сообщества Bitburner",{exact:true}),"donation dialog title");
    await see(ru.page.locator("p").filter({hasText:"Программа донорства крови действует с 1 апреля 2022 года."}).first(),"donation dialog paragraph");
    const count=await see(ru.page.getByText(/Всего донаций:\s*\d+\s*шт\./).first(),"donation count and preserved number");
    assert.match(await count.innerText(),/Всего донаций:\s*\d+\s*шт\./);
    await shot(ru.page,"04-ru-donation");
    await ru.page.locator('.MuiModal-root:visible button:has(svg[data-testid="CloseIcon"])').first().click();
    // Test actual Monaco settings screen (no editing or executing a script).
    await nav(ru.page,"Терминал");
    const terminal=ru.page.locator("#terminal-input");
    await terminal.fill("nano qa-pr1-acceptance.js");
    await terminal.press("Enter");
    await ru.page.locator("button").filter({hasText:/^Настройки$/}).first().click();
    await see(ru.page.getByRole("button",{name:"Изменить свою тему",exact:true}),"editor custom theme button");
    const row=ru.page.locator("p").filter({hasText:/^(Перенос строк:|Word wrap:)\s*$/}).locator("..");
    const combo=row.locator(".MuiSelect-select[role=combobox]");
    const native=row.locator("input.MuiSelect-nativeInput");
    await combo.click();
    for(const [key,value] of [["off","Выкл."],["on","Вкл."],["bounded","Ограниченный"]]){
      const option=ru.page.locator('[role="option"][data-value="'+key+'"]');
      await see(option,"word wrap menu "+key);
      assert.equal((await option.innerText()).trim(),value);
    }
    await shot(ru.page,"05-ru-editor-word-wrap");
    await ru.page.locator('[role="option"][data-value="on"]').click();
    await ru.page.waitForFunction(()=>Array.from(document.querySelectorAll('input.MuiSelect-nativeInput')).some(e=>e.value==='on'));
    assert.equal(await native.inputValue(),"on");
    assert.equal((await combo.innerText()).trim(),"Вкл.");
    console.log("PASS: localized menu selection kept underlying value on");
    await shot(ru.page,"06-ru-editor-selected");
    assert.deepEqual(errors,[],"uncaught browser errors");
    console.log("PASS: exact-source Linux English control + live overlay DOM and UI interactions");
  } catch(error) {
    await shot(ru.page,"failure").catch(()=>{});
    throw error;
  } finally {
    fs.writeFileSync(path.join(out,"dom-assertions.json"),JSON.stringify({results,errors},null,2));
    await en.context.close();
    await ru.context.close();
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
