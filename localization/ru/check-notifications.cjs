const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const s=fs.readFileSync(process.argv[2],'utf8').replace("  if(document.readyState", "  globalThis.test={translate,transNode};\n  if(document.readyState");
const scope={document:{readyState:'loading',addEventListener(){}}};
vm.runInNewContext(s,scope);
const {translate,transNode}=scope.test;
const cases=[
 ['Offline for 1 minute 31 seconds. While you were offline:','Вне игры: 1 мин 31 сек. Пока вас не было:'],
 ['1 minute 31 seconds','1 мин 31 сек'],
 ['. While you were offline:','. Пока вас не было:'],
 ['$13.757','$13.757'],
 ['$275.400','$275.400'],
 ['0.000','0.000'],
 ['BruteSSH.exe','BruteSSH.exe']
];
for (const [a,b] of cases)assert.equal(translate(a),b,a);
for(const a of ['Offline for ','Your scripts generated ','Your Hacknet Nodes generated ','You gained ',' reputation divided amongst your factions'])assert.match(translate(a),/[А-Яа-я]/u,a);
const excluded={nodeType:3,nodeValue:'Offline for ',parentElement:{closest:()=>true}};
transNode(excluded);assert.equal(excluded.nodeValue,'Offline for ');
console.log('PASS: offline modal 12 strings, numbers, file name, editor exclusion.');
