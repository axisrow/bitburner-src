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
      [/^Currently accumulated (\d+) donations\.$/u,(_,n)=>'Всего донаций: '+n+' шт.'],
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
      [/^You\s+(?:are\s+)?currently\s+studying\s+(.+)$/u,(_,a)=>'Вы сейчас '+(ru.get(a)||a)],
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
  // These short fragments are not standalone dictionary keys. Match the actual
  // source sibling layout instead, keeping user-provided filenames and values.
  const textIs = (node, ...values) => node?.nodeType===3 && values.includes(node.nodeValue);
  const tagIs = (node, tag) => node?.nodeType===1 && node.tagName===tag;
  function transContext(node){
    const parent=node.parentElement;
    const container=parent.tagName==='STRONG'?parent.parentElement:parent;
    if(!container?.childNodes||!['P','DIV'].includes(container.tagName)||container.closest(exclude))return false;
    const children=Array.from(container.childNodes);
    for(let i=0;i+2<children.length;i++){
      const [before,strong,after]=children.slice(i,i+3);
      if(!tagIs(strong,'STRONG')||strong.childNodes.length!==1)continue;
      const emphasis=strong.childNodes[0];
      if(![before,emphasis,after].includes(node))continue;
      if(textIs(before,'This will ','Это ') && textIs(emphasis,'overwrite','перезапишет') &&
         textIs(after,' your current game. Back it up first!',' текущую игру. Сначала сделайте резервную копию!')){
        if(before.nodeValue!=='Это ')before.nodeValue='Это ';
        if(emphasis.nodeValue!=='перезапишет')emphasis.nodeValue='перезапишет';
        if(after.nodeValue!==' текущую игру. Сначала сделайте резервную копию!')after.nodeValue=' текущую игру. Сначала сделайте резервную копию!';
        return true;
      }
      if(textIs(before,'Importing a new game will ','Импорт новой игры ') &&
         textIs(emphasis,'completely wipe','полностью стереть','полностью удалит') &&
         textIs(after,' the current data!',' текущие данные!')){
        if(before.nodeValue!=='Импорт новой игры ')before.nodeValue='Импорт новой игры ';
        if(emphasis.nodeValue!=='полностью удалит')emphasis.nodeValue='полностью удалит';
        if(after.nodeValue!==' текущие данные!')after.nodeValue=' текущие данные!';
        return true;
      }
    }
    // AutoexecInput renders a Typography inside a MUI tooltip, with the
    // parsed command as its own text node. Translate only the suffix, never
    // the command, even when it happens to equal a dictionary label.
    if(parent.tagName==='P' && parent.closest('.MuiTooltip-tooltip') && children.every(n=>n.nodeType===3)){
      const suffixes=[
        ['" is invalid for a script name (maybe missing suffix?)','" — недопустимое имя скрипта (возможно, отсутствует расширение?)'],
        [' does not exist!',' не существует!'],
        [' has errors!',' содержит ошибки!'],
      ];
      for(const [en,ru] of suffixes){
        const quoted=en.startsWith('"');
        const suffix=children[children.length-1];
        const shape=quoted?children.length===3&&textIs(children[0],'"'):children.length===2;
        if(shape && textIs(suffix,en,ru)){
          if(suffix.nodeValue===en)suffix.nodeValue=ru;
          return true;
        }
      }
    }
    // PurchaseServerModal renders capacity as text, Money as a span, and
    // the question mark separately. The short "of RAM for" is unsafe globally.
    if(parent.tagName==='P' && (children.length===5||children.length===6)){
      const [before,ram,after]=children;
      const price=children[children.length-2],question=children[children.length-1];
      const hasWhitespace=children.length===6;
      if(textIs(before,'Would you like to purchase a new cloud server with ','Купить новый облачный сервер с ') &&
         ram.nodeType===3 && textIs(after,' of RAM for',' of RAM for ',' RAM за',' RAM за ') &&
         (!hasWhitespace||textIs(children[3],' ')) && tagIs(price,'SPAN') && textIs(question,'?') &&
         [before,ram,after,question].includes(node)){
        if(before.nodeValue!=='Купить новый облачный сервер с ')before.nodeValue='Купить новый облачный сервер с ';
        const tail=hasWhitespace?' RAM за':' RAM за ';
        if(after.nodeValue!==tail)after.nodeValue=tail;
        return true;
      }
    }
    return false;
  }
  const wrapLabels=new Map([
    ['off',['Off','Выкл.']], ['on',['On','Вкл.']], ['bounded',['Bounded','Ограниченный']]
  ]);
  function isWordWrapSelect(display){
    const wrapper=display?.parentElement;
    const label=wrapper?.previousElementSibling;
    return Boolean(display?.matches?.('.MuiSelect-select[role=combobox]') && label?.matches('p.MuiTypography-root') &&
      ['Word wrap:',translate('Word wrap:')].includes(label.textContent.trim()) &&
      wrapper.querySelector('input.MuiSelect-nativeInput'));
  }
  function transP2Context(node){
    const parent=node.parentElement;
    // OptionsModal's Select has a label next to its input. MUI's portal menu
    // identifies its owning Select via aria-controls. Never translate bare
    // "On"/"Off", or change the option values used by the editor.
    let pair;
    if(isWordWrapSelect(parent)){
      pair=wrapLabels.get(parent.parentElement.querySelector('input.MuiSelect-nativeInput').value);
    }else if(parent.matches?.('li.MuiMenuItem-root[role=option]')){
      const list=parent.parentElement;
      if(list?.matches('[role=listbox]') && list.id &&
         Array.from(list.children).map(e=>e.getAttribute('data-value')).join(',')==='off,on,bounded,wordWrapColumn' &&
         Array.from(list.ownerDocument.querySelectorAll('.MuiSelect-select[role=combobox]')).some(e=>
           e.getAttribute('aria-controls')===list.id && isWordWrapSelect(e))){
        pair=wrapLabels.get(parent.getAttribute('data-value'));
      }
    }
    if(pair && textIs(node,...pair)){
      if(node.nodeValue===pair[0])node.nodeValue=pair[1];
      return true;
    }
    // Corporation sentences render in plain <Typography> (a <p>), not the
    // dialog span: "<corp> has <n> of <m> divisions." and
    // "Purchasing <amt> of <mat> will cost <money>."
    if(parent.tagName==='P' && parent.childNodes.length===6){
      const [a,b,c,d,e,f]=parent.childNodes;
      if(b?.nodeType===3 && textIs(b,' has ',': ') && c?.nodeType===3 && textIs(d,' of ',' из ') &&
         f?.nodeType===3 && textIs(f,' divisions.',' департаментов.') && [b,d,f].includes(node)){
        if(b.nodeValue===' has ')b.nodeValue=': ';
        if(d.nodeValue===' of ')d.nodeValue=' из ';
        if(f.nodeValue===' divisions.')f.nodeValue=' департаментов.';
        return true;
      }
      if(textIs(a,'Purchasing ','Покупка ') && b?.nodeType===3 && textIs(c,' of ',' ед. ') &&
         d?.nodeType===3 && textIs(e,' will cost ',' будет стоить ') && tagIs(f,'SPAN') &&
         [a,c,e].includes(node)){
        if(a.nodeValue==='Purchasing ')a.nodeValue='Покупка ';
        if(c.nodeValue===' of ')c.nodeValue=' ед. ';
        if(e.nodeValue===' will cost ')e.nodeValue=' будет стоить ';
        return true;
      }
    }
    // WorkInProgress class/gym header: "You are currently <b><activity></b>."
    // Activity phrases are dictionary predicates; the lead node is not a key.
    if(parent.tagName==='P' && parent.childNodes.length===2){
      const [a,b]=parent.childNodes;
      const wpEN=['studying Computer Science','taking a Data Structures course','taking a Leadership course','taking a Management course','taking a Networks course','taking an Algorithms course','training your agility at a gym','training your defense at a gym','training your dexterity at a gym','training your strength at a gym'];
      const wpRU=['изучаете Computer Science','проходите курс структур данных','проходите курс лидерства','проходите курс менеджмента','проходите курс сетей','проходите курс алгоритмов','тренируете проворство в спортзале','тренируете защиту в спортзале','тренируете ловкость в спортзале','тренируете силу в спортзале'];
      if(textIs(a,'You are currently ','Вы сейчас ') && tagIs(b,'B') && b.childNodes.length===1 &&
         (wpEN.includes(b.firstChild?.nodeValue)||wpRU.includes(b.firstChild?.nodeValue)) && node===a){
        if(a.nodeValue==='You are currently ')a.nodeValue='Вы сейчас ';
        return true;
      }
    }
    // Sleeve covenant: "Purchase an additional Sleeve. … You can purchase
    // a total of <n> from <faction>." — the lead text is a dictionary key
    // and may already be translated by it; only "from" needs the shape.
    if(parent.tagName==='P' && parent.childNodes.length===5){
      const [a,b,c,d,e]=parent.childNodes;
      const covEN='Purchase an additional Sleeve. These Duplicate Sleeves are permanent (they persist through BitNodes). You can purchase a total of';
      const covRU=ru.get(covEN)||ru.get(covEN+' ');
      if(a?.nodeType===3 && (compact(a.nodeValue)===covEN||a.nodeValue===covRU) && b?.nodeType===3 &&
         textIs(c,' from ',' у ') && d?.nodeType===3 && textIs(e,'.') && [a,c].includes(node)){
        if(compact(a.nodeValue)===covEN)a.nodeValue=(covRU||a.nodeValue)+' ';
        if(c.nodeValue===' from ')c.nodeValue=' у ';
        return true;
      }
    }
    // SellDivisionModal: "Sold <division> for <money>, you now have space
    // for <n> more divisions." — dialogBoxCreate receives a whole
    // <Typography> (a <p>) nested in AlertManager's span, so the nodes'
    // parent is that p; division name is bold, money a span.
    if(parent.tagName==='P' && parent.childNodes.length===8){
      const [a,b,c,d,e,f,g,h]=parent.childNodes;
      if(textIs(a,'Sold ','Продано ') && tagIs(b,'B') && textIs(c,' for ',' за ') && tagIs(d,'SPAN') &&
         textIs(e,', you now have space for',', теперь есть место для') && textIs(f,' ') &&
         g?.nodeType===3 && textIs(h,' more divisions.',' больше департаментов.') &&
         [a,c,e,h].includes(node)){
        if(a.nodeValue==='Sold ')a.nodeValue='Продано ';
        if(c.nodeValue===' for ')c.nodeValue=' за ';
        if(e.nodeValue===', you now have space for')e.nodeValue=', теперь есть место для';
        if(h.nodeValue===' more divisions.')h.nodeValue=' больше департаментов.';
        return true;
      }
    }
    // Infiltration victory headline (MUI variant="h5") — member and
    // non-member variants; rep and faction values stay untouched.
    if(parent.tagName==='H5'){
      const k=parent.childNodes;
      const tradeRU='можете обменять найденные вами секретные сведения на деньги или репутацию.';
      if(k.length===9 && textIs(k[0],'You','Вы') && textIs(k[1],' ') &&
         textIs(k[2],'have gained ','получили ') && k[3]?.nodeType===3 &&
         textIs(k[4],' rep for ',' репутации за ') && k[5]?.nodeType===3 && textIs(k[6],' and',' и ') &&
         textIs(k[7],' ') && textIs(k[8],'can trade the confidential information you found for money or reputation.',tradeRU) &&
         [k[0],k[2],k[4],k[6],k[8]].includes(node)){
        if(k[0].nodeValue==='You')k[0].nodeValue='Вы';
        if(k[2].nodeValue==='have gained ')k[2].nodeValue='получили ';
        if(k[4].nodeValue===' rep for ')k[4].nodeValue=' репутации за ';
        if(k[6].nodeValue===' and')k[6].nodeValue=' и';
        if(k[8].nodeValue.startsWith('can trade'))k[8].nodeValue=tradeRU;
        return true;
      }
      if(k.length===3 && textIs(k[0],'You','Вы') && textIs(k[1],' ') &&
         textIs(k[2],'can trade the confidential information you found for money or reputation.',tradeRU) &&
         [k[0],k[2]].includes(node)){
        if(k[0].nodeValue==='You')k[0].nodeValue='Вы';
        if(k[2].nodeValue.startsWith('can trade'))k[2].nodeValue=tradeRU;
        return true;
      }
    }
    // Tutorial reading-list items: "The <link> contains <tail>." — the
    // article is dropped so the localized link text leads the sentence.
    if(parent.tagName==='LI' && parent.childNodes.length===3){
      const [a,b,c]=parent.childNodes;
      if(a?.nodeType===3 && a.nodeValue==='The ' && b?.nodeType===1 &&
         c?.nodeType===3 && c.nodeValue.startsWith(' contains ') && node===a){
        a.nodeValue='';
        return true;
      }
    }
    // AlertManager renders the exact ClassWork/FactionWork JSX fragments in
    // one Typography span. Match every adjacent row or the complete faction
    // prefix/value/reputation shape; standalone fragments aren't translated.
    if(!parent.matches?.('span.MuiTypography-root') || !parent.childNodes)return false;
    const children=Array.from(parent.childNodes);
    // ClassWork finish dialog: "After <activity> for <time>, you spent a
    // total of <money>." — activity phrases are dictionary predicates
    // ("Вы сейчас …") elsewhere, so this dialog is translated as a whole
    // shape with past-tense verbs instead.
    const cwPhrases=new Map([
      ['studying Computer Science','изучали Computer Science'],
      ['taking a Data Structures course','проходили курс структур данных'],
      ['taking a Networks course','проходили курс сетей'],
      ['taking an Algorithms course','проходили курс алгоритмов'],
      ['taking a Management course','проходили курс менеджмента'],
      ['taking a Leadership course','проходили курс лидерства'],
      ['training your strength at a gym','тренировали силу в спортзале'],
      ['training your defense at a gym','тренировали защиту в спортзале'],
      ['training your dexterity at a gym','тренировали ловкость в спортзале'],
      ['training your agility at a gym','тренировали проворство в спортзале']
    ]);
    if(children.length>=12){
      const c=children;
      const phrase=c[1]?.nodeValue;
      const phraseOk=cwPhrases.has(phrase)||[...cwPhrases.values()].includes(phrase);
      if(textIs(c[0],'After ','Вы ') && phraseOk && textIs(c[2],' for',' в течение') && textIs(c[3],' ') &&
         c[4]?.nodeType===3 && textIs(c[5],', ') && tagIs(c[6],'BR') &&
         textIs(c[7],'you spent a total of ','потратив всего ') && tagIs(c[8],'SPAN') && textIs(c[9],'. ') &&
         tagIs(c[10],'BR') && tagIs(c[11],'BR') && [c[0],c[1],c[2],c[7]].includes(node)){
        if(c[0].nodeValue==='After ')c[0].nodeValue='Вы ';
        const past=cwPhrases.get(phrase);
        if(past)c[1].nodeValue=past;
        if(c[2].nodeValue===' for')c[2].nodeValue=' в течение';
        if(c[7].nodeValue==='you spent a total of ')c[7].nodeValue='потратив всего ';
        return true;
      }
    }
    // Stock market dialogs (BuyingAndSelling): buy / sell / short shapes.
    // Connector fragments ("for", "of") are not safe as global keys, so each
    // sentence is matched as a whole; shares, symbols and money stay as-is.
    const stockTail=(g,h,i2,j)=>{
      if(textIs(g,'. Paid','. Заплачено') && textIs(h,' ') && tagIs(i2,'SPAN') &&
         textIs(j,' in commission fees.',' комиссии.')){
        if(g.nodeValue==='. Paid')g.nodeValue='. Заплачено';
        if(j.nodeValue===' in commission fees.')j.nodeValue=' комиссии.';
        return true;
      }
      return false;
    };
    if(children.length===10){
      const [a,b,c,d,e,f,g,h,i2,j]=children;
      if(textIs(a,'Bought ','Куплено ') && b?.nodeType===3 && textIs(c,' shares of ',' акций ') && d?.nodeType===3 &&
         textIs(e,' for ',' за ') && tagIs(f,'SPAN') && [a,c,e,g,j].includes(node) &&
         stockTail(g,h,i2,j)){
        if(a.nodeValue==='Bought ')a.nodeValue='Куплено ';
        if(c.nodeValue===' shares of ')c.nodeValue=' акций ';
        if(e.nodeValue===' for ')e.nodeValue=' за ';
        return true;
      }
    }
    // Short buy renders as 9 nodes: ".\n Paid" is one text node here.
    if(children.length===9){
      const [a,b,c,d,e,f,g,h,i2]=children;
      if(textIs(a,'Bought a short position of ','Открыта короткая позиция на ') && b?.nodeType===3 &&
         textIs(c,' shares of ',' акций ') && d?.nodeType===3 && textIs(e,' for ',' за ') && tagIs(f,'SPAN') &&
         textIs(g,'. Paid ','. Заплачено ') && tagIs(h,'SPAN') &&
         textIs(i2,' in commission fees.',' комиссии.') && [a,c,e,g,i2].includes(node)){
        if(a.nodeValue==='Bought a short position of ')a.nodeValue='Открыта короткая позиция на ';
        if(c.nodeValue===' shares of ')c.nodeValue=' акций ';
        if(e.nodeValue===' for ')e.nodeValue=' за ';
        if(g.nodeValue==='. Paid ')g.nodeValue='. Заплачено ';
        if(i2.nodeValue===' in commission fees.')i2.nodeValue=' комиссии.';
        return true;
      }
    }
    // Short sell renders as 6 nodes: no {" "} spacer and no trailing period.
    if(children.length===6){
      const [a,b,c,d,e,f]=children;
      if(textIs(a,'Sold your short position of ','Продана короткая позиция на ') && b?.nodeType===3 &&
         textIs(c,' shares of ',' акций ') && d?.nodeType===3 &&
         textIs(e,'. After commissions, you gained a total of ','. После комиссий вы получили всего ') &&
         tagIs(f,'SPAN') && [a,c,e].includes(node)){
        if(a.nodeValue==='Sold your short position of ')a.nodeValue='Продана короткая позиция на ';
        if(c.nodeValue===' shares of ')c.nodeValue=' акций ';
        if(e.nodeValue==='. After commissions, you gained a total of ')e.nodeValue='. После комиссий вы получили всего ';
        return true;
      }
    }
    if(children.length===8){
      const [a,b,c,d,e,f,g,h]=children;
      const headA=textIs(a,'Sold ','Продано ')?'Продано ':
        textIs(a,'Sold your short position of ','Продана короткая позиция на ')?'Продана короткая позиция на ':null;
      if(headA && b?.nodeType===3 && textIs(c,' shares of ',' акций ') && d?.nodeType===3 &&
         textIs(e,'. After commissions, you gained a total of','. После комиссий вы получили всего') &&
         textIs(f,' ') && tagIs(g,'SPAN') && textIs(h,'.') && [a,c,e].includes(node)){
        if(a.nodeValue!=='Продано ' && a.nodeValue!=='Продана короткая позиция на ')a.nodeValue=headA;
        if(c.nodeValue===' shares of ')c.nodeValue=' акций ';
        if(e.nodeValue==='. After commissions, you gained a total of')e.nodeValue='. После комиссий вы получили всего';
        return true;
      }
    }
    const expPairs=[
      [' hacking exp ',' опыта взлома '],
      [' strength exp ',' опыта силы '], [' defense exp ',' опыта защиты '],
      [' dexterity exp ',' опыта ловкости '], [' agility exp ',' опыта проворства '],
      [' charisma exp',' опыта харизмы']
    ];
    const rows=children.slice(-18);
    const header=children[children.length-20], headerBreak=children[children.length-19];
    if(rows.length===18 && textIs(header,'You earned a total of: ','Всего заработано: ') && tagIs(headerBreak,'BR') &&
       expPairs.every((p,i)=>rows[3*i].nodeType===3 && textIs(rows[3*i+1],...p) && tagIs(rows[3*i+2],'BR'))){
      if(node===header && node.nodeValue==='You earned a total of: '){node.nodeValue='Всего заработано: ';return true;}
      for(let i=0;i<expPairs.length;i++){
        if(node===rows[3*i+1]){
          if(node.nodeValue===expPairs[i][0])node.nodeValue=expPairs[i][1];
          return true;
        }
      }
    }
    if(children.length===7 && textIs(children[0],'You worked for ','Вы работали на фракцию ') &&
       children[1].nodeType===3 && textIs(children[2],'.') && tagIs(children[3],'BR') &&
       textIs(children[4],'They now have a total of ','Теперь у нее в сумме ') &&
       tagIs(children[5],'SPAN') && textIs(children[6],' reputation.',' репутации.') &&
       (node===children[0]||node===children[1]||node===children[4]||node===children[6])){
      if(node===children[0]&&node.nodeValue==='You worked for ')node.nodeValue='Вы работали на фракцию ';
      if(node===children[4]&&node.nodeValue==='They now have a total of ')node.nodeValue='Теперь у нее в сумме ';
      if(node===children[6]&&node.nodeValue===' reputation.')node.nodeValue=' репутации.';
      return true;
    }
    return false;
  }
  function transNode(node){
    if(node.nodeType!==3||!node.parentElement||node.parentElement.closest(exclude))return;
    if(transP2Context(node)||transContext(node))return;
    const a=node.nodeValue,b=translate(a);
    if(a!==b)node.nodeValue=b;
  }
  function transPlaceholder(node){
    if(!node.matches(placeholderSelector)||node.closest(protectedPlaceholderContext))return;
    const placeholder=node.getAttribute('placeholder');
    if(gamePlaceholders.has(placeholder)||(placeholder==='Search for server'&&node.matches('input.MuiAutocomplete-input'))){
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
