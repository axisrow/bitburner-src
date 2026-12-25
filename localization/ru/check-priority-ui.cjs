const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = file => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');
const dictionary = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : load('localization/ru/ui.json');
const runtime = load('localization/ru/ui-runtime.js');
const hook = '  if(document.readyState';
assert.equal(runtime.split(hook).length, 2);
const scope = {document: {readyState:'loading', addEventListener(){}}};
vm.runInNewContext('const ru = new Map(Object.entries('+dictionary+'));\n' + runtime.replace(hook,'  globalThis.test={translate,transNode};\n'+hook), scope);
const {translate,transNode} = scope.test;
const compact = s=>s.replace(/\s+/gu,' ').trim();
const cases = {
  'Augmentation/ui/InstalledAugmentations.tsx': {
    'Sorts the Augmentations alphabetically': 'Сортирует аугментации по алфавиту',
    'Sort Alphabetically': 'По алфавиту',
    'Sort by Time of Acquisition': 'По времени получения',
  },
  'GameOptions/ui/GameOptionsSidebar.tsx': {
    'This setting is only used in the Steam app. If this setting is enabled, the game will automatically sync your unlocked Steam achievements to Steam Cloud.': 'Эта настройка действует только в приложении Steam. Если она включена, игра автоматически синхронизирует полученные достижения со Steam Cloud.',
    'Forcefully kill all active running scripts, in case there is a bug or some unexpected issue with the game. After using this, save the game and then reload the page. This is different than normal kill in that normal kill will tell the script to shut down while force kill just removes the references to it (and it should crash on its own). This will not remove the files on your computer, just forcefully kill all running instances of all scripts.': 'Принудительно остановить все запущенные скрипты при ошибке или непредвиденном сбое игры. После этого сохраните игру и перезагрузите страницу. При обычной остановке скрипту передается команда завершения, а принудительная остановка просто удаляет ссылки на него (он должен завершиться аварийно). Файлы на компьютере не удаляются, принудительно завершаются только все запущенные экземпляры скриптов.',
    'If your save file is extremely big you can use this button to view a map of all the files on every server. Be careful: there might be spoilers.': 'Если файл сохранения очень большой, этой кнопкой можно открыть карту всех файлов на всех серверах. Осторожно: возможны спойлеры.',
  },
  'Locations/ui/CoresButton.tsx': {
    '"Cores increase the effectiveness of grow(), weaken(), and share() on a server"': '«Ядра повышают эффективность grow(), weaken() и share() на сервере»',
  },
  'Locations/ui/RamButton.tsx': {
    '"More RAM means more scripts on \'home\'"': '«Больше RAM — больше скриптов на home»',
  },
  'ScriptEditor/ui/Tab.tsx': {
    'This file is on a non-home server. You will lose all files on non-home servers when they are deleted or recreated (install augmentations, soft reset, deleted by NS APIs, etc.).': 'Этот файл находится не на home. Все файлы на других серверах будут потеряны при удалении или пересоздании этих серверов (установка аугментаций, мягкий сброс, удаление через API NS и т. п.).',
    'Overwrite editor content with saved file content': 'Заменить содержимое редактора сохраненным содержимым файла',
  },
  'ui/CharacterStats.tsx': {
    Karma: 'Карма', Strength: 'Сила', Defense: 'Защита', Dexterity: 'Ловкость', Agility: 'Проворство', Charisma: 'Харизма',
    'When there is a dim number next to a multiplier, that means that the multiplier in question is being affected by BitNode multipliers.': 'Если рядом с множителем показано бледное число, на этот множитель влияют множители BitNode.',
    'The dim number is the raw multiplier, and the undimmed number is the effective multiplier, as dictated by the BitNode.': 'Бледное число — исходный множитель, обычное число — фактический множитель с учетом BitNode.',
    Salary: 'Зарплата',
    'Bladeburner Field Analysis Effectiveness': 'Эффективность полевого анализа Bladeburner',
    'IPvGO Node Power Bonus': 'Бонус силы узлов IPvGO',
  },
};
const failures=[];
let writes=0;
function check(actual,expected,label) {if(actual!==expected) failures.push({label,actual,expected});}
function element(tag, parts, tooltip=false, excluded=false) {
  const parent={nodeType:1,tagName:tag.toUpperCase(),childNodes:[], closest(selector){return excluded|| (selector==='.MuiTooltip-tooltip' && tooltip);}};
  for(const part of parts) {
    const child=typeof part==='string'?{nodeType:3}:part;
    if(typeof part==='string'){let value=part;Object.defineProperty(child,'nodeValue',{get(){return value;},set(v){writes++;value=v;}});}
    child.parentElement=parent;
    parent.childNodes.push(child);
  }
  Object.defineProperty(parent,'textContent',{get(){return parent.childNodes.map(n=>n.nodeType===3?n.nodeValue:n.textContent).join('');}});
  return parent;
}
function scan(root) {
  for(const n of root.childNodes){if(n.nodeType===3)transNode(n);else scan(n);}
}
function checkTree(tree,expected,label) {
  scan(tree);check(tree.textContent,expected,label);
  const before=writes;
  scan(tree);check(tree.textContent,expected,label+' repeated');
  check(writes,before,label+' no repeated writes');
}
let staticCount=0;
for(const [file, entries] of Object.entries(cases)){
  const source=compact(load('src/'+file));
  for(const [en,ru] of Object.entries(entries)){
    assert(source.includes(en),file+': source no longer contains '+en);
    checkTree(element('p',[en]),ru,en);
    check(translate(en),ru,en+' lookup');
    if(en.includes(' ')) check(translate(en.replace(/ /g,' \n ')),ru,en+' whitespace');
    check(translate(ru),ru,en+' idempotence');
    staticCount++;
  }
}
const options=compact(load('src/GameOptions/ui/GameOptionsSidebar.tsx'));
assert(options.includes('This will <strong>overwrite</strong> your current game. Back it up first!'));
assert(options.includes('Importing a new game will <strong>completely wipe</strong> the current data!'));
checkTree(element('p',['Import your game from a text file.',element('br',[]),'This will ',element('strong',['overwrite']),' your current game. Back it up first!']),
  (translate('Import your game from a text file.'))+'Это перезапишет текущую игру. Сначала сделайте резервную копию!', 'import tooltip');
checkTree(element('div',['Importing a new game will ',element('strong',['completely wipe']),' the current data!',element('br',[])]),
  'Импорт новой игры полностью удалит текущие данные!', 'import confirmation');
const auto=compact(load('src/GameOptions/ui/AutoexecInput.tsx'));
assert(auto.includes('"{cmd}" is invalid for a script name (maybe missing suffix?)'));
assert(auto.includes('{cmd} does not exist!'));
assert(auto.includes('{cmd} has errors!'));
for(const cmd of ['main.js','scripts/main.js','Strength']){
  checkTree(element('p',['"',cmd,'" is invalid for a script name (maybe missing suffix?)'],true),
    '"'+cmd+'" — недопустимое имя скрипта (возможно, отсутствует расширение?)','script invalid '+cmd);
  checkTree(element('p',[cmd,' does not exist!'],true),cmd+' не существует!','script missing '+cmd);
  checkTree(element('p',[cmd,' has errors!'],true),cmd+' содержит ошибки!','script errors '+cmd);
}
const purchase=compact(load('src/Locations/ui/PurchaseServerModal.tsx'));
assert(purchase.includes('Would you like to purchase a new cloud server with {formatRam(props.ram)} of RAM for{" "} <Money money={props.cost} forPurchase={true} />?'));
for(const [ram,money] of [['8.00GB','$100.000k'],['1.00TB','$25.25b']]){
  checkTree(element('p',['Would you like to purchase a new cloud server with ',ram,' of RAM for',' ',element('span',[money]),'?']),
    'Купить новый облачный сервер с '+ram+' RAM за '+money+'?','purchase '+ram);
}
for(const en of ['This will','overwrite','the current data!','does not exist!','has errors!','of RAM for','script.js','250','ns.grow()']){
  checkTree(element('p',[en]),en,'unrelated '+en);
}
checkTree(element('p',['This will ',element('strong',['overwrite']),' your current game. Back it up first!'],false,true),
  'This will overwrite your current game. Back it up first!','excluded context');
assert.deepEqual(failures,[],'priority UI gaps or overbroad translation');
console.log('PASS: '+staticCount+' exact source-backed strings, 10 contextual gaps, dynamic names/prices, protected negatives and repeated scans.');
