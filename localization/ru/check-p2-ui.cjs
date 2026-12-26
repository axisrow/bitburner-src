// Confirmed P2 source fixtures. The game itself and real save files are never loaded.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const ts=require('typescript');
const {JSDOM}=require('jsdom');
const React=require('react');
const load=file=>fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8');
const dict=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):load('localization/ru/ui.json');
const runtime=load('localization/ru/ui-runtime.js');
const hook='  if(document.readyState';
assert.equal(runtime.split(hook).length,2);
const dom=new JSDOM('<!doctype html><body><main></main></body>',{runScripts:'outside-only',pretendToBeVisual:true});
global.window=dom.window; global.document=dom.window.document;
global.navigator=dom.window.navigator; global.HTMLElement=dom.window.HTMLElement;
global.DocumentFragment=dom.window.DocumentFragment;
dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({top:1,left:1,bottom:21,right:201,width:200,height:20,x:1,y:1});
const originalMessageChannel=global.MessageChannel;global.MessageChannel=undefined;
const ReactDOM=require('react-dom');global.MessageChannel=originalMessageChannel;
const {Typography,Select,MenuItem,TextField,Autocomplete}=require('@mui/material');
const root=document.querySelector('main');
const failures=[];
function check(actual,expected,label){if(actual!==expected)failures.push({label,actual,expected});}
dom.window.eval('const ru = new Map(Object.entries('+dict+'));\n'+runtime.replace(hook,'  globalThis.test={scan,translate};\n  return;\n'+hook));
const {scan,translate}=dom.window.test;
const compact=s=>s.replace(/\s+/gu,' ').trim();
const compile=(jsx,vars={})=>{
  const result=ts.transpileModule('const fixture = ('+jsx+');',{
    compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}
  });
  assert.equal(result.diagnostics?.length||0,0);
  return vm.runInNewContext(result.outputText+'\nfixture;',{React,Typography,Select,MenuItem,TextField,Autocomplete,...vars});
};
function render(jsx,vars={}) {
  ReactDOM.unmountComponentAtNode(root);
  ReactDOM.render(compile(jsx,vars),root);
}
function checkStable(label){
  const before=root.textContent;
  const observer=new dom.window.MutationObserver(()=>{});
  observer.observe(document.body,{subtree:true,characterData:true,childList:true,attributes:true});
  scan(document.body);
  check(root.textContent,before,label+' repeat text');
  check(observer.takeRecords().length,0,label+' repeat writes');
  observer.disconnect();
}
const longCases={
  'The Hacknet is a global, decentralized network of machines. It is used by hackers around the world to perform cyberattacks without the fear of being traced.':'Hacknet — глобальная децентрализованная сеть компьютеров. Хакеры по всему миру используют ее для кибератак, не опасаясь отслеживания.',
  "Here you can purchase Hacknet Nodes, specialized machines that can connect and contribute their resoures to the Hacknet network. They allow you to take a small percentage of profits from hacks performed on the network. Essentially, you are renting out your Nodes' computing power.":'Здесь можно купить узлы Hacknet — специализированные компьютеры, которые подключаются к сети Hacknet и предоставляют ей свои ресурсы. Вы получаете небольшую долю дохода от взломов в сети, фактически сдавая вычислительную мощность своих узлов в аренду.',
  "Hacknet Nodes passively earn you money, even when you're offline. You can upgrade Hacknet Nodes to increase their earnings.":'Узлы Hacknet приносят пассивный доход, даже когда вы не в игре. Улучшайте узлы Hacknet, чтобы повысить их доходность.',
  'Here you can purchase Hacknet Servers, an upgraded version of the Hacknet Node. Hacknet Servers perform computations and operations on the network, earning you hashes. Hashes can be spent on a variety of upgrades.':'Здесь можно купить серверы Hacknet — улучшенную версию узлов Hacknet. Серверы Hacknet выполняют вычисления и операции в сети, принося вам хеши. Хеши можно потратить на различные улучшения.',
  'Hacknet Servers can be used to run scripts, just like regular servers. However, running scripts on a Hacknet Server reduces its hash rate by the percentage of its RAM you use.':'На серверах Hacknet можно запускать скрипты, как и на обычных серверах. Однако скорость получения хешей на сервере Hacknet снижается на долю занятой оперативной памяти.',
};
const hacknet=compact(load('src/Hacknet/ui/GeneralInfo.tsx'));
for(const [en,ru] of Object.entries(longCases)){
  assert(hacknet.includes(en),en+' changed in source');
  check(translate(en),ru,en);
  check(translate(en.replace(/ /g,' \n ')),ru,en+' whitespace');
  check(translate(ru),ru,en+' repeat lookup');
}
const editor=load('src/ScriptEditor/ui/OptionsModal.tsx');
assert(editor.includes('Edit custom theme'));
check(translate('Edit custom theme'),'Изменить свою тему','editor theme');
const wordWrap=editor.match(/<div style=\{\{ display: "flex", alignItems: "center" \}\}>\s*<Typography marginRight=\{"auto"\}>Word wrap:[\s\S]*?<\/div>/)[0];
const labels={off:'Выкл.',on:'Вкл.',bounded:'Ограниченный'};
const offscreenSelect=props=>React.createElement(Select,{...props,open:true,MenuProps:{transitionDuration:0}});
for(const [value,localized] of Object.entries(labels)){
  const props={options:{wordWrap:value},onOptionChange(){}};
  render(wordWrap,{props});
  const display=root.querySelector('.MuiSelect-select[role=combobox]');
  const input=root.querySelector('input.MuiSelect-nativeInput');
  assert(display&&input,'source Select DOM changed');
  scan(root);
  check(display.textContent,localized,'selected '+value);
  check(input.value,value,'unchanged value '+value);
  check(root.querySelector('p.MuiTypography-root').textContent,'Перенос строк: ','word wrap label');
  checkStable('selected '+value);
}
let selectedChange;
render(wordWrap,{props:{options:{wordWrap:'off'},onOptionChange:(key,value)=>{selectedChange=[key,value];}},Select:offscreenSelect});
const list=document.querySelector('[role=listbox]');
assert(list,'open MUI menu not found');
const options=Array.from(list.querySelectorAll('[role=option]'));
assert.deepEqual(options.map(x=>x.getAttribute('data-value')),['off','on','bounded','wordWrapColumn']);
scan(document.body);
for(const option of options.slice(0,3))check(option.textContent,labels[option.getAttribute('data-value')],'menu '+option.getAttribute('data-value'));
checkStable('word wrap menu');
options[1].click();
check(JSON.stringify(selectedChange),JSON.stringify(['wordWrap','on']),'localized menu emits original option value');
render('<Select value="on"><MenuItem value="off">Off</MenuItem><MenuItem value="on">On</MenuItem></Select>');
scan(root);check(root.querySelector('.MuiSelect-select').textContent,'On','unrelated selector untouched');
const unrelated=wordWrap.replace('Word wrap:','Other option:');
render(unrelated,{props:{options:{wordWrap:'off'},onOptionChange(){}},Select:offscreenSelect});
scan(document.body);
check(document.querySelector('[role=listbox] [data-value=on]').textContent,'On','unrelated menu untouched');
for(const str of ['Off','On','Bounded','strength exp','defense exp','dexterity exp','agility exp','charisma exp','You worked for'])check(translate(str),str,'global untouched '+str);
const dark=load('src/DarkNet/ui/NetworkDisplayWrapper.tsx');
const search=load('src/ui/AutoCompleteSearchBox.tsx');
assert(dark.includes('placeholder="Search for server"'));
assert(search.includes('placeholder={placeholder}'));
render('<Autocomplete freeSolo options={[]} inputValue="test-server" renderInput={params=><TextField {...params} placeholder="Search for server"/>}/>');
const field=root.querySelector('input.MuiInputBase-input');
assert(field);
scan(root);check(field.placeholder,'Поиск сервера','DarkNet placeholder');check(field.value,'test-server','DarkNet query preserved');
checkStable('DarkNet placeholder');
render('<div className="monaco-editor"><input className="MuiInputBase-input MuiAutocomplete-input" placeholder="Search for server" defaultValue="test-server"/></div>');
scan(root);check(root.querySelector('input').placeholder,'Search for server','excluded placeholder');
render('<TextField placeholder="Search for server" defaultValue="test-server"/>');
scan(root);check(root.querySelector('input').placeholder,'Search for server','unrelated field with matching placeholder');
const classFragment=load('src/Work/ClassWork.tsx').match(/dialogBoxCreate\(\s*(<>[\s\S]*?<\/>),/)[1];
const alertManager=load('src/ui/React/AlertManager.tsx');
assert(alertManager.includes('<Typography component={"span"}>{alertMessage}</Typography>'));
const Money=({money})=>React.createElement('span',null,'$'+money);
const expNames=['силы','защиты','ловкости','проворства','харизмы'];
const expKeys=['strExp','defExp','dexExp','agiExp','chaExp'];
const earnings={money:-300,hackExp:'1.2k',strExp:'2.3k',defExp:'4.567',dexExp:'0',agiExp:'2.00m',chaExp:'8.1k'};
render('<Typography component="span">'+classFragment+'</Typography>',{
  getClass:()=>({youAreCurrently:'training your strength at a gym'}),cyclesWorked:15,CONSTANTS:{MilliPerCycle:200},
  earnings,convertTimeMsToTimeElapsedString:()=>'3 seconds',formatExp:x=>x,Money,
});
const initialClass=root.querySelector('.MuiTypography-root');
assert(initialClass);
scan(root);
for(let i=0;i<5;i++){
  const name=expNames[i],value=earnings[expKeys[i]];
  check(initialClass.textContent.includes(value+' опыта '+name),true,'class '+name);
}
check(initialClass.textContent.includes('Всего заработано: '),true,'class header');
check(initialClass.textContent.includes('1.2k опыта взлома'),true,'class hacking row');
check(initialClass.textContent.startsWith('Вы тренировали силу в спортзале в течение 3 сек, потратив всего $300.'),true,'class head sentence');
checkStable('class dialog');
const stockSrc=load('src/StockMarket/BuyingAndSelling.tsx');
const stockFrags=[];
for(const m of stockSrc.matchAll(/dialogBoxCreate\(\s*(<>[\s\S]*?<\/>)\s*,?\s*\);/gu))stockFrags.push(m[1]);
const stockCases=[
  ['Bought {formatShares(shares)} shares of','Куплено 10.000 акций ECP за $1.000k. Заплачено $100.000k комиссии.'],
  ['Sold {formatShares(shares)} shares of','Продано 10.000 акций ECP. После комиссий вы получили всего $5.000k.'],
  ['Bought a short position of','Открыта короткая позиция на 10.000 акций ECP за $1.000k. Заплачено $100.000k комиссии.'],
  ['Sold your short position of','Продана короткая позиция на 10.000 акций ECP. После комиссий вы получили всего $900.000k'],
];
for(const [marker,expected] of stockCases){
  const frag=stockFrags.find(x=>x.includes(marker));
  assert(frag,marker+' dialog fragment changed in source');
  render('<Typography component="span">'+frag+'</Typography>',{
    formatShares:()=>'10.000',shares:10000,stock:{symbol:'ECP'},
    StockMarketConstants:{StockMarketCommission:'100.000k'},
    totalPrice:'1.000k',gains:'5.000k',totalGain:'900.000k',Money,
  });
  scan(root);
  const stockEl=root.querySelector('.MuiTypography-root');
  check(stockEl.textContent,expected,'stock '+marker);
  checkStable('stock '+marker);
}
const wipSrc=load('src/ui/WorkInProgressRoot.tsx');
const wipFrag=wipSrc.match(/You are currently <b>\{classWork\.getClass\(\)\.youAreCurrently\}<\/b>/);
assert(wipFrag,'WorkInProgress header changed in source');
render('<Typography variant="h6">'+wipFrag[0]+'</Typography>',{classWork:{getClass:()=>({youAreCurrently:'training your strength at a gym'})}});
scan(root);
const wipEl=root.querySelector('h6');
assert(wipEl,'WorkInProgress h6 not rendered');
check(wipEl.textContent,'Вы сейчас тренируете силу в спортзале','WorkInProgress header');
checkStable('WorkInProgress header');
const sellDivSrc=load('src/Corporation/ui/modals/SellDivisionModal.tsx');
const sellDivFrag=sellDivSrc.match(/dialogBoxCreate\(\s*(<Typography>[\s\S]*?<\/Typography>)\s*,?\s*\);/);
assert(sellDivFrag,'SellDivision dialog fragment changed in source');
render('<div>'+sellDivFrag[1]+'</div>',{
  divisionToSell:{name:'Div'},soldPrice:'1.000b',
  corp:{maxDivisions:3,divisions:{size:2}},Money,
});
scan(root);
const sellDivEl=root.querySelector('div p.MuiTypography-root')||root.querySelector('p.MuiTypography-root');
assert(sellDivEl,'SellDivision typography not rendered');
check(sellDivEl.textContent,'Продано Div за $1.000b, теперь есть место на 1 деп. больше.','sell division dialog');
checkStable('sell division dialog');
const factionFragment=load('src/Work/FactionWork.tsx').match(/dialogBoxCreate\(\s*(<>[\s\S]*?<\/>),/)[1];
const Reputation=({reputation})=>React.createElement('span',null,reputation);
for(const name of ['CyberSec','Strength','Tian Di Hui']){
  render('<Typography component="span">'+factionFragment+'</Typography>',{getFaction:()=>({name,playerReputation:'10.3k'}),Reputation});
  scan(root);const span=root.querySelector('.MuiTypography-root');
  check(span.textContent.startsWith('Вы работали на фракцию '+name+'.'),true,'faction '+name);
  check(span.textContent.includes('Теперь у нее в сумме 10.3k репутации.'),true,'faction total');
  check(span.querySelector('span').textContent,'10.3k','faction reputation preserved');
  checkStable('faction '+name);
}
ReactDOM.unmountComponentAtNode(root);
dom.window.close();
assert.deepEqual(failures,[],'confirmed P2 UI gaps or overbroad translation');
console.log('PASS: 16 P2 source-backed nodes, MUI selected/open-menu/placeholder DOM, five class stats, faction names, protected contexts and repeat writes.');
