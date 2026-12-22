// Полный интерфейс GiftPanda. Не подключай к своему HTML, если оставляешь своё оформление.
(function () {
  'use strict';
  const {COINS_PER_GRAM, START_BALANCE, MARKET_DATE, rarity, cases, giftCatalog, telegramGifts, pricedAssets, coinsForAsset, marketGift, weighted, getCase, priceOfGift, openCaseWithCoins, exchangeGiftForCoins} = window.GiftPanda;
  const WITHDRAW_USERNAME = '';
  const STORAGE_KEY = 'giftpanda-market-demo-v2';
  const DEFAULT_CASE = 'elf';
  const $ = id => document.getElementById(id);
  const fmt = new Intl.NumberFormat('uk-UA',{maximumFractionDigits:2}).format;
  const chance = points => `${fmt(points/100)}%`;
  const coinIcon = '<span class="gram-coin" aria-hidden="true"><svg viewBox="0 0 18 18"><path d="M4 5.2h10L9 14 4 5.2Zm5 0V14" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  const coins = n => `<span class="coin-amount">${coinIcon} ${fmt(n)}<span class="sr"> ігрових монет</span></span>`;
  function giftArt(x,description=''){return `<img class="preview-art" src="${giftCatalog[x.asset].img}" alt="${h(description)}" draggable="false">`;}
  const giftName = x => giftCatalog[x.asset].name;
  const giftStory = x => giftCatalog[x.asset].story || '';
  function floor(x,link=true){const d=giftCatalog[x.asset];if(!d.floorGram)return '<span class="market-price festival-mark">Ігровий подарунок</span>';const label=`≈ ${fmt(d.floorGram)} GRAM`;return link?`<a class="market-price" href="${d.market}" target="_blank" rel="noopener noreferrer" data-external title="Найдешевша пропозиція в колекції · Getgems">${label}</a>`:`<span class="market-price">${label}</span>`;}
  function originalLink(x,short=false){const url=giftCatalog[x.asset].original;return url?`<a class="link original-gift" href="${url}" target="_blank" rel="noopener noreferrer" data-external>${short?'Оригінал ↗':'Оригінал у Telegram ↗'}</a>`:'';}
  const fresh = () => ({balance:START_BALANCE,gifts:[]});
  function load(){
    try{
      const s=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(s && Number.isSafeInteger(s.balance) && s.balance>=0 && Array.isArray(s.gifts)){
        const gifts=s.gifts.filter(x=>x && typeof x.id==='string' && Number.isInteger(x.asset) && !!giftCatalog[x.asset] && Number.isInteger(x.tier) && x.tier>=0 && x.tier<rarity.length);
        return {balance:s.balance,gifts:gifts.map(x=>({...marketGift(x.asset,x.tier),id:x.id}))};
      }
    }catch(e){} return fresh();
  }
  let state=load(), tab='cases', caseId=DEFAULT_CASE, lootMode='telegram', caseScreen=false, catalogScroll=0, classicOpen=false, upgradeId=null, targetIndex=0, contractIds=[], busy=false, toastTimer;
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify({balance:state.balance,gifts:state.gifts.map(({id,asset,tier})=>({id,asset,tier}))}));}catch(e){}}
  function h(text){return String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function uid(){return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+Math.random().toString(36).slice(2);}
  function addGift(gift){const item={...gift,id:uid()};state.gifts.unshift(item);return item;}
  function feedback(kind='light'){try{const hap=window.Telegram?.WebApp?.HapticFeedback;if(kind==='success'||kind==='error')hap?.notificationOccurred(kind);else hap?.impactOccurred(kind);}catch(e){}}
  function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2600);}
  function updateHeader(){ $('balance').textContent=fmt(state.balance);$('balance-coin').innerHTML=coinIcon;$('balance').parentElement.parentElement.title=`Ігровий баланс · ${fmt(state.balance/COINS_PER_GRAM)} GRAM у демо`; $('bag-count').textContent=state.gifts.length;document.querySelectorAll('.nav [data-tab]').forEach(x=>{x.classList.toggle('active',x.dataset.tab===tab);if(x.dataset.tab===tab)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});}
  function activeCase(){const c=cases.find(c=>c.id===caseId);return lootMode==='fantasy'&&c.fantasy?c.fantasy:c;}
  function tile(gift){return `<div class="tile" data-asset="${gift.asset}" style="--tint:${rarity[gift.tier].tint}">${giftArt(gift)}<span>${h(giftName(gift))}</span></div>`;}

  // Векторні обкладинки: працюють офлайн, без сторонніх картинок.
  function caseArt(c){
    if(c.cover!==undefined)return `<div class="festival-scene">${giftArt({asset:c.cover})}</div>`;
    if(c.season==='snow')return `<svg class="season-art" viewBox="0 0 160 85" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ice-face" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#b9ecff"/><stop offset=".40" stop-color="#5ab2e4"/><stop offset="1" stop-color="#315399"/></linearGradient>
        <linearGradient id="ice-side" x2="1" y2="1"><stop stop-color="#60bde9"/><stop offset="1" stop-color="#263b73"/></linearGradient>
        <linearGradient id="ice-lid" x2="0" y2="1"><stop stop-color="#edfaff"/><stop offset=".6" stop-color="#9be6ff"/><stop offset="1" stop-color="#5b9dd5"/></linearGradient>
        <linearGradient id="ice-strap" x2="0" y2="1"><stop stop-color="#effcff"/><stop offset="1" stop-color="#8bcbe6"/></linearGradient>
      </defs>
      <ellipse cx="80" cy="79" rx="48" ry="4" fill="#040d22" opacity=".55"/>
      <g fill="none" stroke="#c2f4ff" stroke-width="1.6" stroke-linecap="round" opacity=".9"><path d="M22 30v14m-6-10 12 6m-12 0 12-6M132 20v12m-5-9 10 6m-10 0 10-6M143 52v9m-4-7 8 5m-8 0 8-5"/></g>
      <path d="M37 39l17-10 68 4-17 13v30l-68-5z" fill="url(#ice-face)" stroke="#a7eaff" stroke-width="1.2"/>
      <path d="M105 46l17-13v31l-17 12z" fill="url(#ice-side)" stroke="#82d6ff" stroke-width="1.2"/>
      <path d="M33 31l17-12 76 5-17 13v10L33 41z" fill="url(#ice-lid)" stroke="#ddfaff" stroke-width="1.2"/>
      <path d="M109 37l17-13v11l-17 12z" fill="#5aafdc" stroke="#a1e5ff" stroke-width="1.1"/>
      <path d="M35 32l74 5 17-13M41 65l64 5 15-10" fill="none" stroke="#e1faff" stroke-width="2" opacity=".75"/>
      <path d="M45 31l10-8 8 .5-11 8v41l-7-.5zm47 3 12-9 8 .5-13 9v41l-7-.5z" fill="url(#ice-strap)" stroke="#d7f6ff" stroke-width=".6"/>
      <path d="M68 43l9-5 9 2 4 11-5 12-11 4-8-7-2-9z" fill="#214f8a" stroke="#e0fbff" stroke-width="1.4"/>
      <path d="M77 43v18m-8-14 16 10m-16 0 16-10m-11-2 3 3 3-3m-3 13-3-3m3 3 3-3" fill="none" stroke="#e2faff" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M33 31q9-5 17-12 9 2 13 0t17 2 16 1l30 2-17 13-10-1-3 5-6-5-11-1-4 4-5-5-15-1-4 4-6-5z" fill="#f2fcff" opacity=".94"/>
      <path d="M78 11v9m-4.5-4.5h9" stroke="#e7fbff" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;
    if(c.season==='santa')return `<svg class="season-art" viewBox="0 0 160 85" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="red-face" x2="1" y2="1"><stop stop-color="#fe7473"/><stop offset=".45" stop-color="#c83347"/><stop offset="1" stop-color="#741e3b"/></linearGradient>
        <linearGradient id="red-side" x2="1" y2="1"><stop stop-color="#b42c40"/><stop offset="1" stop-color="#571b31"/></linearGradient>
        <linearGradient id="red-lid" x2="0" y2="1"><stop stop-color="#fa9691"/><stop offset="1" stop-color="#bf2d43"/></linearGradient>
        <linearGradient id="gold-wrap" x2="1" y2="1"><stop stop-color="#fff5b5"/><stop offset=".45" stop-color="#ffc75c"/><stop offset="1" stop-color="#cf8738"/></linearGradient>
      </defs>
      <ellipse cx="80" cy="79" rx="49" ry="4" fill="#1f0614" opacity=".55"/>
      <g fill="#fbe8b9"><path d="M21 27l2 5 5 2-5 2-2 5-2-5-5-2 5-2zm114 13 2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><circle cx="30" cy="57" r="1.6"/><circle cx="128" cy="18" r="1.4"/></g>
      <path d="M37 39l17-10 68 4-17 13v30l-68-5z" fill="url(#red-face)" stroke="#ff9691" stroke-width="1.1"/>
      <path d="M105 46l17-13v31l-17 12z" fill="url(#red-side)" stroke="#df6575" stroke-width="1.1"/>
      <path d="M33 31l17-12 76 5-17 13v10L33 41z" fill="url(#red-lid)" stroke="#ffb0a7" stroke-width="1.2"/>
      <path d="M109 37l17-13v11l-17 12z" fill="#a2263c" stroke="#df6575" stroke-width="1.2"/>
      <path d="M68 33l16-12 12 1-15 12v40l-13-1zm37 18 17-13v8l-17 13z" fill="url(#gold-wrap)"/>
      <path d="M35 32l74 5 17-13M41 65l64 5 15-10" fill="none" stroke="#ffd8aa" stroke-width="1.2" opacity=".65"/>
      <path d="M77 25C47 22 51 3 66 8c9 3 11 11 12 16C84 5 105 3 106 14c1 12-16 13-28 11z" fill="#27aa83" stroke="#9be4bb" stroke-width="1.3"/>
      <path d="M77 25c-13 2-17 8-15 13l-12-5c7-8 15-10 26-9m4 0c13 3 18 10 19 16l-12-3-8-10" fill="#167e64" stroke="#7cce9f" stroke-width="1"/>
      <ellipse cx="78" cy="24" rx="6" ry="5" fill="url(#gold-wrap)" stroke="#fff0aa" stroke-width=".7"/>
      <path d="M84 48l3 5 6 1-4 4 1 6-6-3-5 3 1-6-4-4 6-1z" fill="#fff0b0" stroke="#a75d37" stroke-width=".7"/>
      <g fill="#4abe86" stroke="#a2e5ad" stroke-width=".7"><path d="M40 43q-12-8-16 2 11-1 16 5-12-1-10 10 8-6 14-7z"/></g><g fill="#ffb15e"><circle cx="41" cy="48" r="2.5"/><circle cx="44" cy="52" r="2.5"/><circle cx="39" cy="53" r="2.3"/></g>
    </svg>`;
    return giftArt({asset:c.art});
  }
  const caseTheme = c => c.theme ? `--season-highlight:${c.theme[0]};--season-border:${c.theme[0]}65;--season-bg:${c.theme[1]};--season-button:${c.theme[2]};--glow:${c.glow};` : '';
  const caseScenes = {
    starter: ['#dac2ff','#331e4f','#6b40b5','ПЕРШИЙ КЕЙС','Почни колекцію зі знайомих подарунків Telegram.','✧'],
    neon: ['#a7f7ff','#132e56','#2066a1','НЕОНОВА СЕРІЯ','Яскраві подарунки з неонової вітрини.','⚡'],
    panda: ['#b2f6d2','#174237','#267b64','ВИБІР ПАНДИ','Добірка подарунків із колекції GiftPanda.','❋'],
    royal: ['#ffe2a1','#493126','#955818','КОРОЛІВСЬКИЙ СЕЙФ','Рідкісні призи під золотим замком.','♛'],
    snow: ['#a9eeff','#1a3e61','#2a659e','КРИЖАНА СЕРІЯ','Зимова добірка під крижаною кришкою.','❄'],
    santa: ['#ffd9a3','#56263c','#a1384e','МІШОК САНТИ','Святкові подарунки, дзвіночки й сюрпризи.','✦'],
    elf: ['#ffd4ae','#493037','#9c4947','ІМБИР І КАРАМЕЛЬ','Подарунки просто з майстерні ельфів.','✶'],
    pandagift: ['#b3f5c2','#194237','#23765b','ПАНДА-СЕРІЯ','Зазирни під ялинку: панда вже сховала подарунки.','❋'],
    aurora: ['#a9faee','#22385b','#4a57a7','ПІВНІЧНЕ СЯЙВО','Зимові подарунки під хвилями полярного сяйва.','✧'],
    midnight: ['#ffeab1','#4b2b61','#8b4386','КОНФЕТІ І ЗОЛОТО','Опівнічна добірка з блискучими рідкісними призами.','✹']
  };
  const sceneTheme = c => {
    const [accent,ink,mid] = caseScenes[c.id];
    return `--case-light:${accent};--case-ink:${ink};--case-mid:${mid};--case-glow:${accent}4d;`;
  };
  function caseCard(x){return `<button type="button" class="case ${x.season?'case-season '+x.season:''} ${x.theme?'custom-season':''}" data-case="${x.id}" style="--glow:${x.glow};${caseTheme(x)}"><span class="case-tag">${x.tag}</span><div class="case-art">${caseArt(x)}</div><div class="case-foot"><span class="case-name">${x.name}</span><span class="price">${coins(x.price)}</span></div></button>`;}
  function renderCases(){
    const featured=cases.filter(x=>x.theme),winter=cases.filter(x=>x.season&&!x.theme),classic=cases.filter(x=>!x.season);
    return `
    <div class="hero"><div class="eyebrow">GIFT PANDA · DEMO</div><h1>Відкрий удачу!</h1><p>Обери кейс, щоб переглянути подарунки й запустити рулетку.</p><div class="hero-art" aria-hidden="true">🎁</div></div>
    <div class="market-lead"><span>${telegramGifts.length} подарунків Telegram · ціни Getgems від ${MARKET_DATE}</span><button data-tab="market">Ринок ↗</button></div>
    <div class="section-title winter-title"><div><div class="eyebrow">ЗИМОВА КОЛЕКЦІЯ</div><h2>Новорічні кейси</h2></div><small>${featured.length+winter.length} кейсів</small></div>
    <div class="cases-grid festival-grid">${[...featured,...winter].map(caseCard).join('')}</div>
    <details class="classic-cases" ${classicOpen?'open':''}><summary>Класичні кейси · ${classic.length}</summary><div class="cases-grid">${classic.map(caseCard).join('')}</div></details>`;
  }
  function renderCaseRoom(){
    const base=cases.find(x=>x.id===caseId), c=activeCase(), [, , ,label,description,symbol]=caseScenes[c.id];
    const affordable=state.balance>=c.price;
    return `<article class="case-room" data-room="${c.id}" id="case-panel" style="${sceneTheme(c)}" aria-labelledby="case-title">
      <button class="room-back" type="button" data-action="case-back">← Усі кейси</button>
      <div class="case-marquee" id="case-marquee">
        <div class="case-banner" aria-hidden="true"><i></i><i></i><i></i><span>${symbol}</span></div>
        <div class="case-intro"><div class="eyebrow">${label}</div><h1 id="case-title" tabindex="-1">${h(c.name)}</h1><p>${description}</p></div>
        <div class="case-display" id="case-display" aria-hidden="true">${caseArt(c)}</div>
      </div>
      <div class="case-deck">
        <div class="deck-title"><span>РУЛЕТКА</span><span>${c.gifts.length} подарунків у наборі</span></div>
        ${base.fantasy?`<div class="loot-toggle" role="group" aria-label="Набір подарунків"><button type="button" data-loot="telegram" aria-pressed="${c.priceBased}">Подарунки Telegram</button><button type="button" data-loot="fantasy" aria-pressed="${!c.priceBased}">Авторські подарунки</button></div>`:''}
        <div class="roulette" id="roulette" aria-hidden="true"><div class="needle"></div><div class="track" id="track">${[...c.gifts,...c.gifts].map(tile).join('')}</div></div>
        <button class="primary case-open" type="button" data-action="open" ${affordable?'':'disabled'}>${c.priceBased?`Відкрити · ${coins(c.price)}`:'Відкрити безкоштовно'}</button>
        <div class="notice" id="roll-notice" role="status">${affordable?'Один кейс — один подарунок.':'Недостатньо монет. Обери дешевший кейс або обміняй подарунок.'}</div>
      </div>
      <details class="odds room-odds" open><summary>Подарунки, ціни та шанси</summary><div class="odds-list">${c.gifts.map((x,i)=>`<div class="odds-row">${giftArt(x)}<div class="gift-info"><b>${h(giftName(x))}</b>${giftStory(x)?`<span class="gift-story">${h(giftStory(x))}</span>`:`${floor(x)}${originalLink(x,true)}`}</div><span class="value">${x.value?coins(x.value):'—'}</span><span class="chance">${chance(c.weights[i])}</span></div>`).join('')}</div>
      <p class="hint">${c.priceBased?`Чим вища мінімальна ціна колекції на Getgems, тим менший шанс у цьому кейсі. 100 монет за 1 GRAM. Ціна кейсу — середня вартість призів з урахуванням шансів. Знімок від ${MARKET_DATE}, не ціни в реальному часі.`:'Авторські подарунки не мають ринкової ціни і не обмінюються на монети.'} Шанси разом 100%.</p></details>
    </article>`;
  }
  function selectCase(id){
    if(!getCase(id))return;
    catalogScroll=window.scrollY;classicOpen=Boolean(document.querySelector('.classic-cases')?.open);
    caseId=id;caseScreen=true;lootMode='telegram';render();window.scrollTo(0,0);
    $('case-title').focus({preventScroll:true});feedback('light');
  }
  function closeCaseRoom(){
    if(!caseScreen)return;
    caseScreen=false;render();window.scrollTo(0,catalogScroll);
    document.querySelector(`[data-case="${caseId}"]`)?.focus({preventScroll:true});
  }
  function giftCard(x,mode,selected=false){const r=rarity[x.tier], exchangeable=x.value>0;let content=`<div class="gift-icon">${giftArt(x)}</div><div class="gift-name">${h(giftName(x))}</div><div class="gift-rarity">${r.name}</div><div class="gift-value">${exchangeable?coins(x.value):'Без ринкової ціни'}</div>${floor(x,mode==='inventory')}${giftStory(x)?`<p class="gift-story">${h(giftStory(x))}</p>`:''}`;const style=`--tint:${r.tint};--glow:${r.glow}`;return mode==='inventory'?`<div class="gift" style="${style}">${content}${exchangeable?`<button class="secondary" data-sell="${h(x.id)}">Обміняти на монети</button>`:''}</div>`:`<button class="gift pick ${selected?'selected':''}" style="${style}" data-${mode}="${h(x.id)}" aria-pressed="${selected}">${content}</button>`;}
  function empty(){return `<div class="empty"><b>🎁</b><p>Тут поки немає подарунків. Відкрий кейс, щоб почати.</p><button class="secondary" data-tab="cases">До кейсів</button></div>`;}
  function renderInventory(){let total=state.gifts.reduce((a,x)=>a+x.value,0);return `<div class="page-head"><h1>Інвентар</h1><p>Твоя колекція демоподарунків</p></div><section class="panel"><div class="stats"><div><div class="muted">Колекція в ігрових монетах</div><strong>${coins(total)}</strong></div><div class="muted">${state.gifts.length} шт.</div></div><button class="primary" data-action="withdraw">Вивести подарунки ↗</button><p class="hint">Кнопка для зв’язку. Реального виводу немає.</p></section><div class="gift-grid">${state.gifts.map(x=>giftCard(x,'inventory')).join('')}</div>${state.gifts.length?'':`<section class="panel">${empty()}</section>`}`;}
  function upgradesFor(source){
    if(!source || !source.value)return [];
    const candidates=pricedAssets.filter(asset=>coinsForAsset(asset)>source.value);
    const indices=[...new Set([0,Math.floor(candidates.length/2),candidates.length-1])];
    return indices.filter(i=>candidates[i]!==undefined).map(i=>{
      const target=marketGift(candidates[i],i===candidates.length-1?4:Math.min(source.tier+1,4));
      const points=Math.floor(9000*source.value/target.value);
      return {target,points};
    }).filter(x=>x.points>=1);
  }
  function renderUpgrade(){
    const tradable=state.gifts.filter(x=>x.value>0),source=tradable.find(x=>x.id===upgradeId), options=upgradesFor(source), option=options[targetIndex];
    return `<div class="page-head"><h1>Апгрейдер</h1><p>Обміняй один подарунок на шанс отримати дорожчий.</p></div><section class="panel"><div class="stats"><div><div class="muted">Твій шанс успіху</div><strong>${option?chance(option.points):'—'}</strong></div><span class="muted">${source?(option?'За цінами Getgems':'Немає дорожчого подарунка'):'Обери подарунок'}</span></div><div class="meter"><div style="width:${option?option.points/100:0}%"></div></div><div class="option-list">${options.map(({target,points},i)=>`<button data-target="${i}" class="option ${i===targetIndex?'selected':''}" aria-pressed="${i===targetIndex}"><span>${h(giftName(target))} · ${chance(points)}</span><strong>${coins(target.value)}</strong></button>`).join('')}</div><button class="primary" data-action="upgrade" ${option?'':'disabled'}>Покращити подарунок</button><p class="hint">Шанс: 90% × вартість твого подарунка ÷ вартість нового. Якщо не пощастить, обраний подарунок зникне.</p></section><div class="section-title"><h3>Подарунки з ціною Getgems</h3></div>${tradable.length?`<div class="gift-grid">${tradable.map(x=>giftCard(x,'upgrade',x.id===upgradeId)).join('')}</div>`:`<section class="panel"><p class="muted">Немає подарунків із ринковою ціною. Відкрий кейс із набором Telegram.</p><button class="secondary" data-tab="cases">До кейсів</button></section>`}`;
  }
  function contractOptions(total){
    const outcomes=new Map();
    for(const [factor,points,tier] of [[.6,3800,1],[1,4200,3],[1.6,2000,4]]){
      let asset=pricedAssets[0];
      for(const candidate of pricedAssets){if(coinsForAsset(candidate)>total*factor)break;asset=candidate;}
      if(outcomes.has(asset))outcomes.get(asset).points+=points;
      else outcomes.set(asset,{target:marketGift(asset,tier),points});
    }
    return [...outcomes.values()];
  }
  function renderContract(){
    const tradable=state.gifts.filter(x=>x.value>0),chosen=tradable.filter(x=>contractIds.includes(x.id)),total=chosen.reduce((a,x)=>a+x.value,0),options=chosen.length===3?contractOptions(total):[];
    return `<div class="page-head"><h1>Контракт</h1><p>Об’єднай три подарунки в один випадковий.</p></div><section class="panel"><div class="stats"><div><div class="muted">Обрано ${chosen.length} / 3</div><strong>${coins(total)}</strong></div><span style="font-size:30px">📜</span></div><div class="option-list">${options.map(({target,points})=>`<div class="option"><span>${h(giftName(target))} · ${chance(points)}</span><strong>${coins(target.value)}</strong></div>`).join('')}</div><button class="primary" data-action="contract" ${options.length?'':'disabled'}>Створити контракт</button><p class="hint">Після вибору трьох подарунків побачиш можливі результати. Їхня вартість розрахована за цінами Getgems.</p></section><div class="section-title"><h3>Обери 3 подарунки з ціною Getgems</h3></div>${tradable.length?`<div class="gift-grid">${tradable.map(x=>giftCard(x,'contract',contractIds.includes(x.id))).join('')}</div>`:`<section class="panel"><p class="muted">Немає подарунків із ринковою ціною.</p><button class="secondary" data-tab="cases">До кейсів</button></section>`}`;
  }
  function renderMarket(){return `<div class="page-head"><h1>Ринок подарунків</h1><p>${telegramGifts.length} колекцій Telegram · ціни станом на ${MARKET_DATE}</p></div><section class="panel market-method"><p>Показано найдешевшу пропозицію в кожній колекції на <a class="link" href="https://getgems.io/top-gifts" target="_blank" rel="noopener noreferrer" data-external>Getgems ↗</a>, а не середню ціну продажів. Ціни змінюються. Цей знімок використовується для шансів і оцінки подарунків у монетах, а не для покупок.</p><p class="muted">Ціни показані в GRAM, як на Getgems. У демо 1 GRAM відповідає 100 ігровим монетам. Це не справжній курс обміну. На картці — оригінальне прев’ю одного екземпляра, не обов’язково найдешевшого.</p></section><div class="market-grid">${telegramGifts.map(m=>`<article class="market-card">${giftArt(m,m.name)}<div class="gift-name">${h(m.name)}</div>${floor(m)}<div class="gift-value">${coins(coinsForAsset(m.asset))}</div>${originalLink(m)}</article>`).join('')}</div>`;}
  function render(){updateHeader();$('view').innerHTML=({cases:caseScreen?renderCaseRoom:renderCases,inventory:renderInventory,upgrade:renderUpgrade,contract:renderContract,market:renderMarket})[tab]();}
  function go(next){if(!['cases','inventory','upgrade','contract','market'].includes(next)||busy)return;if(next==='cases'&&tab==='cases'&&caseScreen){closeCaseRoom();return;}tab=next;caseScreen=false;render();window.scrollTo(0,0);}
  function modal(html,isDrop=false){const box=$('modal');box.classList.toggle('prize-modal',isDrop);if(isDrop)box.style.cssText=sceneTheme(activeCase());else box.removeAttribute('style');$('modal-body').innerHTML=html;if(!box.open)box.showModal();}
  function result(item,title='Твій новий подарунок!',extra='Подарунок додано в інвентар.',isDrop=false){
    feedback('success');
    const sparks=isDrop?`<div class="prize-sparks" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--ray:${i*30}deg;--delay:${(i%3)*32}ms"></i>`).join('')}</div>`:'';
    modal(`<div class="big ${isDrop?'prize-stage':''}">${sparks}<div class="${isDrop?'prize-drop':''}">${giftArt(item)}</div>${isDrop?'<div class="prize-stand" aria-hidden="true"></div>':''}</div><div class="eyebrow">ДЕМО · ${rarity[item.tier].name.toUpperCase()}</div><h2 id="modal-title">${h(giftName(item))}</h2><p>${h(title)}${item.value?` · ${coins(item.value)}`:''}<br>${h(extra)}</p>${giftStory(item)?`<p class="result-story">${h(giftStory(item))}</p>`:''}${floor(item)}${originalLink(item)}<div class="row"><button class="secondary" type="button" data-action="close" autofocus>Далі</button><button class="primary" type="button" data-action="to-inventory">До інвентаря</button></div>`,isDrop);
  }
  function remove(ids){state.gifts=state.gifts.filter(x=>!ids.includes(x.id));if(ids.includes(upgradeId))upgradeId=null;contractIds=contractIds.filter(id=>!ids.includes(id));}
  const pause = ms => new Promise(resolve=>setTimeout(resolve,ms));
  const shift = x => `translate3d(${x}px,0,0)`;
  async function openCase(){
    if(busy||tab!=='cases'||!caseScreen)return;
    const c=activeCase(), roll=openCaseWithCoins(caseId,state.balance,lootMode);
    if(!roll.ok){toast('Недостатньо монет');return;}
    busy=true;
    const prize=marketGift(roll.prize.asset,roll.prize.tier);
    // Випадіння і списання фіксуються один раз, до декоративної анімації.
    state.balance=roll.balance;
    const item=addGift(prize);save();updateHeader();feedback('medium');
    const room=$('case-panel'), note=$('roll-notice'), reel=$('roulette'), track=$('track');
    const controls=[...document.querySelectorAll('button[data-tab],button[data-loot],button[data-action="open"],button[data-action="case-back"],button[data-action="reset"]')].filter(b=>!b.disabled);
    controls.forEach(b=>b.disabled=true);
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let winner;
    try{
      room.classList.remove('settled');room.classList.add('opening');
      note.textContent='Кейс відкривається…';
      const tape=Array.from({length:34},()=>weighted(c.gifts,c.weights));
      const stopAt=27;tape[stopAt]=prize;
      track.style.transform=shift(0);track.innerHTML=tape.map(tile).join('');winner=track.children[stopAt];
      const target=()=>reel.clientWidth/2-(winner.offsetLeft+winner.offsetWidth/2);
      if(!reduced){
        await pause(470);
        note.textContent='Рулетка крутиться…';reel.classList.add('spinning');
        const x=target();
        if(track.animate){
          const motion=track.animate([{transform:shift(0)},{transform:shift(x)}],{duration:3150,easing:'cubic-bezier(.10,.71,.12,1)',fill:'forwards'});
          try{await Promise.race([motion.finished,pause(3350)]);}finally{motion.cancel();}
        }else{
          track.style.transition='transform 3150ms cubic-bezier(.10,.71,.12,1)';track.getBoundingClientRect();track.style.transform=shift(x);await pause(3200);track.style.transition='';
        }
      }
      track.style.transform=shift(target());reel.classList.remove('spinning');
      winner.classList.add('tile-winner');room.classList.add('settled');
      note.textContent=`Випав подарунок: ${giftName(item)}`;
      if(!reduced)await pause(470);
    }catch(error){console.warn('GiftPanda: animation skipped',error);}
    finally{
      busy=false;room.classList.remove('opening');reel.classList.remove('spinning');controls.forEach(b=>b.disabled=false);
      room.querySelector('[data-action="open"]').disabled=state.balance<c.price;
      result(item,'Твій новий подарунок!','Подарунок додано в інвентар.',true);
    }
  }
  function sell(id){const x=state.gifts.find(g=>g.id===id);if(!x)return;const sale=exchangeGiftForCoins(x.asset,state.balance);if(!sale.ok)return;remove([id]);state.balance=sale.balance;save();render();feedback('light');toast('Обмін: +'+fmt(sale.coins)+' монет');}
  function doUpgrade(){
    const source=state.gifts.find(x=>x.id===upgradeId), option=upgradesFor(source)[targetIndex];if(!option)return;
    const win=Math.random()*10000<option.points;remove([source.id]);targetIndex=0;
    const item=win?addGift(option.target):null;save();render();if(win)result(item,'Апгрейд вдався!');else{feedback('error');modal(`<div class="big">💫</div><h2 id="modal-title">Цього разу не вийшло</h2><p>${h(giftName(source))} витрачено. Шанс успіху був ${chance(option.points)}.</p><button class="primary" data-action="close">Зрозуміло</button>`);}
  }
  function doContract(){
    const chosen=state.gifts.filter(x=>x.value>0&&contractIds.includes(x.id));if(chosen.length!==3)return;
    const options=contractOptions(chosen.reduce((a,x)=>a+x.value,0));
    const outcome=weighted(options,options.map(o=>o.points));remove(chosen.map(x=>x.id));const item=addGift(outcome.target);save();render();result(item,'Контракт виконано!','Три подарунки замінено одним.');
  }
  function withdraw(){const username=WITHDRAW_USERNAME.trim().replace(/^@/,'');if(/^[A-Za-z0-9_]{5,32}$/.test(username)){const url='https://t.me/'+username;const tg=window.Telegram?.WebApp;if(tg?.initData&&tg.openTelegramLink){try{tg.openTelegramLink(url);return;}catch(e){}}window.open(url,'_blank','noopener,noreferrer');}else modal(`<div class="big">✉️</div><h2 id="modal-title">Вивід подарунків</h2><p>Демонстраційний режим. Тут буде перехід у Telegram до власника гри, коли додасться його username. Реальні подарунки не виводяться.</p><button class="primary" data-action="close">Зрозуміло</button>`);}
  document.addEventListener('click',e=>{const link=e.target.closest('a[data-external]'), tg=window.Telegram?.WebApp;if(link&&tg?.initData){try{if(link.hostname==='t.me'&&tg.openTelegramLink){e.preventDefault();tg.openTelegramLink(link.href);return;}if(tg.openLink){e.preventDefault();tg.openLink(link.href);return;}}catch(_){window.open(link.href,'_blank','noopener,noreferrer');return;}}const b=e.target.closest('button');if(!b||b.disabled||busy)return;const d=b.dataset;
    if(d.tab){go(d.tab);return;}if(d.loot){const current=cases.find(c=>c.id===caseId);if(!current.fantasy||!['telegram','fantasy'].includes(d.loot))return;lootMode=d.loot;render();document.querySelector('[data-loot="'+lootMode+'"]').focus({preventScroll:true});return;}if(d.case){selectCase(d.case);return;}if(d.sell){sell(d.sell);return;}if(d.upgrade){upgradeId=upgradeId===d.upgrade?null:d.upgrade;targetIndex=0;render();return;}if(d.target!==undefined){targetIndex=Number(d.target);render();return;}if(d.contract){if(contractIds.includes(d.contract))contractIds=contractIds.filter(id=>id!==d.contract);else if(contractIds.length<3)contractIds.push(d.contract);else{toast('Можна обрати лише 3 подарунки');return;}render();return;}
    switch(d.action){case 'case-back':closeCaseRoom();break;case 'open':openCase();break;case 'upgrade':doUpgrade();break;case 'contract':doContract();break;case 'withdraw':withdraw();break;case 'close':$('modal').close();break;case 'to-inventory':$('modal').close();go('inventory');break;case 'reset':modal(`<div class="big">↻</div><h2 id="modal-title">Почати спочатку?</h2><p>Колекція очиститься, а баланс знову буде ${coins(START_BALANCE)}.</p><div class="row"><button class="secondary" data-action="close">Назад</button><button class="primary" data-action="reset-confirm">Скинути</button></div>`);break;case 'reset-confirm':state=fresh();caseId=DEFAULT_CASE;lootMode='telegram';caseScreen=false;catalogScroll=0;classicOpen=false;upgradeId=null;targetIndex=0;contractIds=[];save();$('modal').close();go('cases');toast('Демогру скинуто');break;}
  });
  window.addEventListener('DOMContentLoaded',()=>{try{const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();tg?.setHeaderColor('#0d0d17');tg?.setBackgroundColor('#0d0d17');tg?.setBottomBarColor('#151420');}catch(e){}});
  render();
})();
