const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = file => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');
const source = load('src/Augmentation/ui/AugmentationsRoot.tsx');
const runtime = load('localization/ru/ui-runtime.js');
const dictionary = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : load('localization/ru/ui.json');
const hook = '  if(document.readyState';
assert.equal(runtime.split(hook).length, 2);
const scope = {document: {readyState:'loading', addEventListener(){}}};
vm.runInNewContext('const ru = new Map(Object.entries('+dictionary+'));\n' + runtime.replace(hook,'  globalThis.test={translate,transNode};\n'+hook), scope);
const {translate,transNode} = scope.test;
const compact = s=>s.replace(/\s+/gu,' ').trim();
const title = /<Typography variant="h5">(Bitburner blood donation community program)<\/Typography>/.exec(source)[1];
const paragraph = compact(/<Typography>\s*(The blood donation program[\s\S]*?)<\/Typography>/.exec(source)[1]);
const count = /<Typography>(Currently accumulated )\{CONSTANTS\.Donations\}( donations\.)<\/Typography>/.exec(source);
const power = /(The power of )\{AugmentationName\.NeuroFluxGovernor\}([\s\S]*?)<Link onClick=\{openBloodDonation\}>(here)<\/Link>/.exec(source);
const failures=[];
function check(en, expected){const actual=translate(en);if(actual!==expected)failures.push({en,expected,actual}); assert.equal(translate(actual),actual,'second scan stable');}
const translatedParagraph = 'Программа донорства крови действует с 1 апреля 2022 года. Чтобы участвовать, сдайте кровь, плазму или тромбоциты в местной организации и сделайте фотографию для подтверждения (скройте личные данные). Затем отправьте подтверждение hydroflame в Reddit или Discord.';
check(title,'Программа донорства крови сообщества Bitburner');
check(paragraph,translatedParagraph);
check(paragraph.replace(/ /g,' \n '),translatedParagraph);
function fragments(parts){return parts.map(text=>{const n={nodeType:3,nodeValue:text,parentElement:{closest:()=>false}};transNode(n);transNode(n);return n.nodeValue;}).join('');}
for(const n of [0,1,2,262,12345]) {
  const expected='Всего донаций: '+n+' шт.';
  const mixed=fragments([count[1],String(n),count[2]]);
  if(mixed!==expected) failures.push({case:'split count',n,expected,actual:mixed});
  check(count[1]+n+count[2],expected);
}
const expectedPower='Эффект NeuroFlux Governor растет благодаря реальному донорству крови игроками. Подробнее здесь';
const splitPower=fragments([power[1],'NeuroFlux Governor',' '+compact(power[2])+' ',power[3]]);
if(splitPower!==expectedPower)failures.push({case:'split power',expected:expectedPower,actual:splitPower});
check('The power of NeuroFlux Governor '+compact(power[2])+' here',expectedPower);
assert.equal(translate('NeuroFlux Governor'),'NeuroFlux Governor');
const excluded={nodeType:3,nodeValue:paragraph,parentElement:{closest:()=>true}};
transNode(excluded);assert.equal(excluded.nodeValue,paragraph);
assert.deepEqual(failures,[],'the screenshot must be fully translated except proper names');
console.log('PASS: donation screen from TSX, 5 dynamic counts, split and joined text, idempotency, protected output.');
