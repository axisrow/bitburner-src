(() => {
  "use strict";
  const exclude='script,style,noscript,textarea,input,pre,code,kbd,samp,[contenteditable=true],.monaco-editor,.ace_editor,[role=textbox],#terminal';
  const compact = s => s.replace(/\s+/gu,' ').trim();
  const normalized = new Map([...ru].filter(([a])=>a.length>=12&&/\s/u.test(a)).map(([a,b])=>[compact(a),b]));
  const known = new Set(ru.values());
  const fixed = s => /^(?:[\w./-]+\.(?:js|jsx|ts|tsx|exe|script|lit|txt|msg|json|cct|md)|(?:[\w-]+\/)+[\w.-]+|ns(?:\.[\w]+)+\(?.*)$/u.test(s);
  const ruDuration = s => s.replace(/(\d+) (days?|hours?|minutes?|seconds?)/gu, (_,n,u) => n + ' ' + ({d:'дн.',h:'ч',m:'мин',s:'сек'})[u[0]]);
  function translate(s) {
    if(!s || !/[A-Z]/i.test(s))return s;
    const [,l,body,r]=/^(\s*)([\s\S]*?)(\s*)$/u.exec(s);
    if(!body || known.has(body) || fixed(body))return s;
    if(body==='. While you were offline:') return l+'. Пока вас не было:'+r;
    if(/^(?:\d+ (?:days?|hours?|minutes?|seconds?))(?: \d+ (?:days?|hours?|minutes?|seconds?))*$/.test(body))return l+ruDuration(body)+r;
    const exact=ru.get(body) ?? normalized.get(compact(body));
    if(exact)return l+exact+r;
    const patterns=[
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
  function scan(node){
    if(node.nodeType===3){transNode(node);return;}
    if(node.nodeType!==1||!node.isConnected||node.closest(exclude))return;
    for(const e of [node,...node.querySelectorAll('[title],[aria-label],[alt]')]){
      if(e.closest(exclude))continue;
      for(const k of ['title','aria-label','alt'])if(e.hasAttribute(k)){const a=e.getAttribute(k),b=translate(a);if(a!==b)e.setAttribute(k,b);}
    }
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    while(walker.nextNode())transNode(walker.currentNode);
  }
  function start(){
    const root=document.body;if(!root)return;
    const pending=new Set();let timer=null;
    const obs=new MutationObserver(records=>{
      for(const r of records){if(r.type==='characterData')pending.add(r.target);else for(const a of r.addedNodes)pending.add(a);}
      if(timer===null&&pending.size) timer=requestAnimationFrame(()=>{
        timer=null;const nodes=[...pending];pending.clear();
        for(const n of nodes)scan(n);
      });
    });
    scan(root);obs.observe(root,{childList:true,subtree:true,characterData:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
