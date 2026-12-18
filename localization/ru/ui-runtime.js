(() => {
  "use strict";
  const exclude='script,style,noscript,textarea,input,pre,code,kbd,samp,[contenteditable=true],.monaco-editor,.ace_editor,[role=textbox],#terminal,[data-script-log]';
  const protectedPlaceholderContext='script,style,noscript,textarea,pre,code,kbd,samp,[contenteditable=true],.monaco-editor,.ace_editor,[role=textbox],#terminal,#terminal-input,[data-script-log]';
  const placeholderSelector='input.MuiInputBase-input[placeholder]';
  const gamePlaceholders=new Set(['Filter augmentations','Donation amount']);
  const compact = s => s.replace(/\s+/gu,' ').trim();
  const normalized = new Map([...ru].filter(([a])=>a.length>=12&&/\s/u.test(a)).map(([a,b])=>[compact(a),b]));
  const known = new Set(ru.values());
  const fixed = s => /^(?:[\w./-]+\.(?:js|jsx|ts|tsx|exe|script|lit|txt|msg|json|cct|md)|(?:[\w-]+\/)+[\w.-]+|ns(?:\.[\w]+)+\(?.*)$/u.test(s);
  const ruDuration = s => s.replace(/(\d+) (days?|hours?|minutes?|seconds?)/gu, (_,n,u) => n + ' ' + ({d:'дн.',h:'ч',m:'мин',s:'сек'})[u[0]]);
  const augmentationEffects = new Map([
    ["all skills", "ко всем навыкам"],
    ["hacking skill", "к навыку взлома"],
    ["combat skills", "к боевым навыкам"],
    ["strength skill", "к силе"],
    ["defense skill", "к защите"],
    ["dexterity skill", "к ловкости"],
    ["agility skill", "к проворству"],
    ["charisma skill", "к харизме"],
    ["exp for all skills", "к опыту по всем навыкам"],
    ["hacking exp", "к опыту взлома"],
    ["combat exp", "к боевому опыту"],
    ["strength exp", "к опыту силы"],
    ["defense exp", "к опыту защиты"],
    ["dexterity exp", "к опыту ловкости"],
    ["agility exp", "к опыту проворства"],
    ["charisma exp", "к опыту харизмы"],
    ["faster hack(), grow(), and weaken()", "к скорости hack(), grow() и weaken()"],
    ["hack() success chance", "к шансу успеха hack()"],
    ["hack() power", "к сумме, получаемой через hack()"],
    ["grow() power", "к приросту денег через grow()"],
    ["reputation from factions and companies", "к репутации во фракциях и компаниях"],
    ["reputation from factions", "к репутации во фракциях"],
    ["reputation from companies", "к репутации в компаниях"],
    ["crime money", "к доходу от преступлений"],
    ["crime success rate", "к шансу успеха преступлений"],
    ["work money", "к заработку на работе"],
    ["hacknet production", "к доходу Hacknet"],
    ["hacknet purchase cost", "к стоимости покупки узла Hacknet"],
    ["hacknet level upgrade cost", "к стоимости повышения уровня узла Hacknet"],
    ["hacknet RAM upgrade cost", "к стоимости расширения памяти узла Hacknet"],
    ["hacknet core upgrade cost", "к стоимости добавления ядер узла Hacknet"],
    ["Bladeburner Max Stamina", "к максимальной выносливости в Bladeburner"],
    ["Bladeburner Stamina gain", "к восстановлению выносливости в Bladeburner"],
    ["Bladeburner Field Analysis effectiveness", "к эффективности полевого анализа в Bladeburner"],
    ["Bladeburner action success chance", "к шансу успеха действий в Bladeburner"]
  ]);
  function translateAugmentationEffect(line) {
    const stat = /^([+-][+-]?[\d.,]+%) (.+)$/u.exec(line);
    if (stat && augmentationEffects.has(stat[2])) {
      const pct = stat[1].replace(/^(?:\+-|-\+)/u, '-').replace(/^--/u, '+').replace(/^\+\+/u, '+');
      return pct + ' ' + augmentationEffects.get(stat[2]);
    }
    const money = /^Start with (\d+(?:\.\d+)?) after installing Augmentations\.$/u.exec(line);
    if (money) return 'Стартовый баланс после установки аугментаций: $' + money[1] + '.';
    const programs = /^Start with ((?:[\w.-]+\.exe)(?: and [\w.-]+\.exe)*) after installing Augmentations\.$/u.exec(line);
    if (programs) return 'Программы после установки аугментаций: ' + programs[1].replace(/ and /gu, ', ') + '.';
    return line;
  }
  function translate(s) {
    if(!s || !/[A-Z]/i.test(s))return s;
    const [,l,body,r]=/^(\s*)([\s\S]*?)(\s*)$/u.exec(s);
    if(!body || known.has(body) || fixed(body))return s;
    if(body==='. While you were offline:') return l+'. Пока вас не было:'+r;
    if(/^(?:\d+ (?:days?|hours?|minutes?|seconds?))(?: \d+ (?:days?|hours?|minutes?|seconds?))*$/.test(body))return l+ruDuration(body)+r;
    const exact=ru.get(body) ?? normalized.get(compact(body));
    if(exact)return l+exact+r;
    if (body.startsWith('Effects:\n')) {
      const stats = body.split('\n').slice(1).map(translateAugmentationEffect);
      return l + 'Эффекты:\n' + stats.join('\n') + r;
    }
    const patterns=[
      [/^You've finished creating ([\w.-]+)!\nThe new program can be found on your home computer\.$/u,(_,name)=>'Вы создали '+name+'!\nПрограмма доступна на домашнем компьютере.'],
      [/^This special augmentation can be leveled up infinitely\. Each level of this augmentation increases MOST multipliers by 1% \(\+([\d.,]+)%\), stacking multiplicatively\.$/u,(_,bonus)=>'Эту аугментацию можно улучшать бесконечно. Каждый уровень повышает большинство множителей на 1% (бонус: '+bonus+'%). Эффекты уровней перемножаются.'],
      [/^You slowly drift to sleep as scientists put you under in order to install the following Augmentations:\n([\s\S]+?)\n\nYou wake up in your home\.\.\. you feel different\.\.\.$/u,(_,list)=>'Вы засыпаете под наркозом. Учёные устанавливают аугментации:\n'+list+'\n\nВы просыпаетесь дома и чувствуете перемены.'],
      [/^You can't purchase augmentations from '([^']+)' because you aren't a member\.$/u,(_,faction)=>'Для покупки аугментаций нужно вступить во фракцию «'+faction+'».'],
      [/^Faction '([^']+)' does not have the '([^']+)' augmentation\.$/u,(_,faction,aug)=>'Фракция «'+faction+'» не продаёт аугментацию «'+aug+'».'],
      [/^You already (purchased|installed) the '([^']+)' augmentation\.$/u,(_,verb,aug)=>'Вы уже '+(verb==='purchased'?'купили':'установили')+' аугментацию «'+aug+'».'],
      [/^You must first purchase or install (.+) before you can purchase this one\.$/u,(_,names)=>'Сначала купите или установите необходимые аугментации: '+names.replace(/,(?!\s)/gu, ', ')+'.'],
      [/^You don't have enough (money|faction reputation) to purchase (.+)\.$/u,(_,what,aug)=>'Для покупки «'+aug+'» не хватает '+(what==='money'?'денег':'репутации во фракции')+'.'],
      [/^Missing (\d+) pre-requisite\(s\)$/u,(_,n)=>'Не выполнено требований: '+n],
      [/^([\d.,]+[kmbt]?) rep$/iu,(_,n)=>n+' реп.'],
      [/^You purchased (.+?)\. Its enhancements will not take effect until they are installed\.\s+To install your augmentations, go to the 'Augmentations' tab on the left-hand navigation menu\.\s+Purchasing additional augmentations will now be more expensive\.$/u,(_,name)=>'Вы купили «'+(ru.get(name)||name)+'». Улучшения вступят в силу после установки. Для установки откройте «Аугментации» в меню слева. Следующие аугментации будут стоить дороже.'],
      [/^Displaying scripts (\d+)[-–](\d+) of (\d+)$/u,(_,from,to,total)=>'Скрипты '+from+'–'+to+' из '+total],
      [/^(\d+)[-–](\d+) of (\d+)$/u,(_,from,to,total)=>from+'–'+to+' из '+total],
      [/^(└\s*)?Args:(.*)$/u,(_,prefix='',args)=>prefix+'Аргументы:'+args],
      [/^([\d.,]+[kmbt]?) hacking exp( \/ sec)?$/iu,(_,exp,rate)=>exp+' опыта взлома'+(rate?' / сек':'')],
      [/^Recent Errors \((\d+)\)$/u,(_,n)=>(ru.get('Recent Errors')||'Последние ошибки')+' ('+n+')'],
      [/^(\d+) Augmentations left$/u,(_,n)=>'Осталось аугментаций: '+n],
      [/^Unlocked Achievement:\s*["“](.+?)["”]$/u,(_,a)=>'Открыто достижение: «'+(ru.get(a)||a)+'»'],
      [/^You\s+(?:are\s+)?currently\s+studying\s+(.+)$/u,(_,a)=>'Вы изучаете: '+(ru.get(a)||a)],
      [/^You['’]ve finished creating ([\w.-]+)!$/u,(_,a)=>'Вы создали '+a+'!'],
      [/^This message was saved as\s*(.*?)\s*onto your home computer\.$/u,(_,a)=>'Сообщение сохранено на домашнем компьютере: '+a+'.'],
      [/^Acquired\s*\((\d+\/\d+),\s*(\d+\/\d+) for Steam\)$/u,(_,a,b)=>'Получено ('+a+', в Steam '+b+')'],
      [/^(Locked|Unavailable|Secret)\s*\((\d+) remaining,\s*(\d+) for Steam\)$/u,(_,n,a,b)=>(ru.get(n)||({Locked:'Закрыто',Unavailable:'Недоступно',Secret:'Секретные'})[n])+' (осталось '+a+', в Steam '+b+')'],
      [/^Offline for (.+?)(\s*\.\s*While you were offline:)?$/u,(_,a,b)=>'Вне игры: '+ruDuration(a)+(b?'. Пока вас не было:':'')],
      [/^([A-Za-z][A-Za-z ]*?)([:!?])$/u,(_,a,b)=>(ru.get(a)||a)+b],
    ];
    for(const [re,sub] of patterns) if(re.test(body))return l+body.replace(re,sub)+r;
    return s;
  }
  function transNode(node){
    if(node.nodeType!==3||!node.parentElement||node.parentElement.closest(exclude))return;
    const a=node.nodeValue,b=translate(a);
    if(a!==b)node.nodeValue=b;
  }
  function transPlaceholder(node){
    if(!node.matches(placeholderSelector)||node.closest(protectedPlaceholderContext))return;
    const placeholder=node.getAttribute('placeholder');
    if(gamePlaceholders.has(placeholder)){
      const localized=ru.get(placeholder);
      if(localized&&localized!==placeholder)node.setAttribute('placeholder',localized);
    }
  }
  function scan(node){
    if(node.nodeType===3){transNode(node);return;}
    if(node.nodeType!==1||!node.isConnected)return;
    transPlaceholder(node);
    if(node.closest(exclude))return;
    for(const input of node.querySelectorAll(placeholderSelector))transPlaceholder(input);
    for(const e of [node,...node.querySelectorAll('[title],[aria-label],[alt]')]){
      if(e.closest(exclude))continue;
      for(const k of ['title','aria-label','alt'])if(e.hasAttribute(k)){const a=e.getAttribute(k),b=translate(a);if(a!==b)e.setAttribute(k,b);}
    }
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())transNode(walker.currentNode);
  }
  function start(){
    const root=document.body;if(!root)return;
    document.documentElement.lang='ru';
    const pending=new Set();let timer=null;
    const obs=new MutationObserver(records=>{
      for(const r of records){if(r.type==='characterData'||r.type==='attributes')pending.add(r.target);else for(const a of r.addedNodes)pending.add(a);}
      if(timer===null&&pending.size) timer=requestAnimationFrame(()=>{
        timer=null;const nodes=[...pending];pending.clear();
        for(const n of nodes)scan(n);
      });
    });
    scan(root);obs.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder']});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
