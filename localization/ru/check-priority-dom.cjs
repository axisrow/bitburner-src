// React 17 client-render test of exact TSX snippets with minimal visual
// component stubs. No game state, storage, network, or destructive callbacks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const {JSDOM}=require('jsdom');
const React=require('react');
const load = file => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');
const dict = process.argv[2] ? fs.readFileSync(process.argv[2], 'utf8') : load('localization/ru/ui.json');
const runtime=load('localization/ru/ui-runtime.js');
const hook='  if(document.readyState';
assert.equal(runtime.split(hook).length,2);
const dom=new JSDOM('<!doctype html><body><main></main></body>',{runScripts:'outside-only',pretendToBeVisual:true});
global.window=dom.window;
global.document=dom.window.document;
global.navigator=dom.window.navigator;
// Use scheduler's timer fallback in Node; native MessageChannel would keep the test process alive.
const originalMessageChannel=global.MessageChannel;
global.MessageChannel=undefined;
const ReactDOM=require('react-dom');
global.MessageChannel=originalMessageChannel;
const root=document.querySelector('main');
const Typography=({component='p',children})=>React.createElement(component,null,children);
const Money=({money})=>React.createElement('span',null,money);
const formatRam=ram=>ram;
const failures=[];
function check(actual,expected,label) {if(actual!==expected) failures.push({label,actual,expected});}
dom.window.eval('const ru = new Map(Object.entries('+dict+'));\n'+runtime.replace(hook,'  globalThis.test={scan,translate};\n  return;\n'+hook));
const {scan,translate}=dom.window.test;
const compile=(jsx,vars={})=>{
  const result=ts.transpileModule('const fixture = ('+jsx+');', {
    compilerOptions:{jsx:ts.JsxEmit.React,target:ts.ScriptTarget.ES2020}
  });
  assert.equal(result.diagnostics?.length||0,0);
  return vm.runInNewContext(result.outputText+'\nfixture;', {React,Typography,Money,formatRam,...vars});
};
function fixture(jsx,vars,expected,label,tooltip=false) {
  ReactDOM.unmountComponentAtNode(root);
  root.className=tooltip?'MuiTooltip-tooltip':'';
  ReactDOM.render(compile(jsx,vars),root);
  const observer=new dom.window.MutationObserver(()=>{});
  observer.observe(root,{childList:true,subtree:true,characterData:true});
  scan(root);check(root.textContent,expected,label);
  observer.takeRecords();
  scan(root);check(root.textContent,expected,label+' repeats');
  check(observer.takeRecords().length,0,label+' repeat mutations');
  observer.disconnect();
}
const options=load('src/GameOptions/ui/GameOptionsSidebar.tsx');
const importTooltip=options.match(/<Typography>\s*Import your game from a text file\.[\s\S]*?<\/Typography>/)[0];
fixture(importTooltip,{},translate('Import your game from a text file.')+'Это перезапишет текущую игру. Сначала сделайте резервную копию!','import tooltip',true);
const confirmation=options.match(/Importing a new game will <strong>completely wipe<\/strong> the current data!/)[0];
fixture('<Typography component="div">'+confirmation+'</Typography>',{},'Импорт новой игры полностью удалит текущие данные!','import warning');
const auto=load('src/GameOptions/ui/AutoexecInput.tsx');
const validations=Array.from(auto.matchAll(/<Typography>([^<]*\{cmd\}[^<]*)<\/Typography>/g)).map(m=>m[0]).slice(0,3);
assert.equal(validations.length,3);
for(const cmd of ['main.js','scripts/main.js','Strength']){
  fixture(validations[0],{cmd},'"'+cmd+'" — недопустимое имя скрипта (возможно, отсутствует расширение?)','invalid '+cmd,true);
  fixture(validations[1],{cmd},cmd+' не существует!','missing '+cmd,true);
  fixture(validations[2],{cmd},cmd+' содержит ошибки!','errors '+cmd,true);
}
const purchase=load('src/Locations/ui/PurchaseServerModal.tsx').match(/<Typography>\s*Would you like to purchase a new cloud server[\s\S]*?<\/Typography>/)[0];
for(const [ram,money] of [['8.00GB','$100.000k'],['1.00TB','$25.25b']]){
  fixture(purchase,{props:{ram,cost:money}},'Купить новый облачный сервер с '+ram+' RAM за '+money+'?','purchase '+ram);
}
// React changes only the dynamic value on rerender; translated suffix must
// survive while the new value remains untouched, even if it is a dictionary key.
ReactDOM.unmountComponentAtNode(root);
root.className='MuiTooltip-tooltip';
ReactDOM.render(compile(validations[2],{cmd:'main.js'}),root);scan(root);
ReactDOM.render(compile(validations[2],{cmd:'Strength'}),root);scan(root);
check(root.textContent,'Strength содержит ошибки!','dynamic rerender');
ReactDOM.unmountComponentAtNode(root);
dom.window.close();
assert.deepEqual(failures,[],'React-rendered source snippets');
console.log('PASS: React '+React.version+' client-rendered TSX snippets (13 contextual variants), dynamic rerender, no repeat DOM mutations.');
