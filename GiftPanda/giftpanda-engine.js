// Каталог должен быть загружен перед этим файлом.
(function (global) {
  'use strict';
  const catalog = global.GiftPandaCatalog;
  if (!catalog) throw new Error('Сначала подключи giftpanda-data.js');
  'use strict';
  const COINS_PER_GRAM = 100;
  const START_BALANCE = 15 * COINS_PER_GRAM;
  const rarity = [
    {name:'Звичайний', tint:'#8ba2b54d', glow:'#7b92b326'},
    {name:'Незвичайний', tint:'#5fcdab60', glow:'#4aa88c29'},
    {name:'Рідкісний', tint:'#7c8bff80', glow:'#6877f330'},
    {name:'Епічний', tint:'#ba6efc99', glow:'#a15cf53b'},
    {name:'Легендарний', tint:'#f5ba66b0', glow:'#e6a54338'}
  ];
  // Ціни — знімок найдешевших лотів Getgems, не середні ціни продажів.
  // Прев’ю №1 показує один із дизайнів колекції, а не найдешевший лот.
  const MARKET_DATE = '21.12.2026';
  const market = catalog.market;
  // Окрема серія вигаданих подарунків: не NFT, не продаються на ринку.
  const festivalGifts = catalog.festivalGifts;
  const winterTelegramGifts = catalog.winterTelegramGifts;
  // Старі індекси збережено, щоб подарунки з попередніх версій не зникли з інвентаря.
  const giftCatalog = [...market,...festivalGifts,...winterTelegramGifts];
  const telegramGifts = giftCatalog.map((gift,asset)=>({...gift,asset})).filter(gift=>gift.floorGram>0);
  const refGift = (asset,value,tier) => ({asset,value,tier});
  const coinsForAsset = asset => Math.round((giftCatalog[asset].floorGram || 0)*COINS_PER_GRAM);
  const marketGift = (asset,tier) => refGift(asset,coinsForAsset(asset),tier);
  const pricedAssets = telegramGifts.map(x=>x.asset).sort((a,b)=>coinsForAsset(a)-coinsForAsset(b));
  const WINTER_TG_POOLS = {
    panda:['Hanging Star','Sakura Flower','Snoop Cigar','Voodoo Doll','Swiss Watch'],
    snow:['Chill Flame','Winter Wreath','Snow Globe','Sleigh Bell','Toy Bear'],
    santa:['Santa Hat','Jingle Bells','Sleigh Bell','Toy Bear','Loot Bag'],
    elf:['Lol Pop','Xmas Stocking','Ginger Cookie','Santa Hat','Toy Bear'],
    pandagift:['Xmas Stocking','Winter Wreath','Toy Bear','Loot Bag','Plush Pepe'],
    aurora:['Vice Cream','Hanging Star','Snow Globe','Sleigh Bell','Signet Ring'],
    midnight:['Hanging Star','Jingle Bells','Swiss Watch','Durov’s Cap','Plush Pepe']
  };
  const assetByName = new Map(telegramGifts.map(x=>[x.name,x.asset]));
  // Менший floor → більша вага. 10 000 базисних пунктів = рівно 100%.
  function priceWeights(assets){
    const raw=assets.map(asset=>1 / giftCatalog[asset].floorGram ** .85);
    const sum=raw.reduce((a,b)=>a+b,0);
    const units=raw.map(x=>x / sum * 10000);
    const weights=units.map(x=>Math.max(1,Math.floor(x)));
    const order=units.map((_,i)=>i).sort((a,b)=>(units[b]-Math.floor(units[b]))-(units[a]-Math.floor(units[a])));
    let left=10000-weights.reduce((a,b)=>a+b,0);
    for(let j=0;left>0;j++,left--)weights[order[j%order.length]]++;
    if(left<0)weights[0]+=left;
    return weights;
  }
  function buildCase(c,i){
    const assets=(WINTER_TG_POOLS[c.id]?.map(name=>assetByName.get(name)) ?? Array.from({length:5},(_,j)=>5*i+j))
      .sort((a,b)=>giftCatalog[a].floorGram-giftCatalog[b].floorGram);
    const gifts=assets.map((asset,j)=>marketGift(asset,j)), weights=priceWeights(assets);
    // Ціна кейсу — середня вартість призу з урахуванням шансів, округлена вгору.
    const price=Math.ceil(gifts.reduce((sum,g,j)=>sum+g.value*weights[j],0)/10000);
    const base={...c,price,priceBased:true,weights,gifts};
    if(c.cover!==undefined)base.fantasy={...c,price:0,priceBased:false,weights:c.weights.map(n=>n*100),gifts:c.assets.map((asset,j)=>marketGift(asset,[0,1,2,4][j]))};
    return base;
  }
  const cases = [
    {id:'starter',name:'Starter',art:4,tag:'СТАРТОВИЙ',glow:'#6744be60',weights:[34,27,19,13,7]},
    {id:'neon',name:'Neon Box',art:9,tag:'НЕОНОВИЙ',glow:'#386bca70',weights:[32,27,20,14,7]},
    {id:'panda',name:'Panda Case',art:13,tag:'ФІРМОВИЙ',glow:'#4d9b8060',weights:[32,26,20,15,7]},
    {id:'royal',name:'Royal Vault',art:19,tag:'ПРЕМІУМ',glow:'#a8743b67',weights:[31,26,20,15,8]},
    // Новорічні кейси: використовують уже наявні колекції Telegram.
    {id:'snow',name:'Snow Case',season:'snow',tag:'❄ НОВОРІЧНИЙ',glow:'#387fc98c',assets:[0,2,11,4,9],weights:[28,27,23,15,7]},
    {id:'santa',name:'Santa Case',season:'santa',tag:'✦ НОВОРІЧНИЙ',glow:'#ce514875',assets:[11,4,16,14,19],weights:[35,27,19,13,6]},
    {"id":"elf","name":"Майстерня ельфів","season":"elf","tag":"ІМБИР І КАРАМЕЛЬ","glow":"#bb654580","theme":["#f9b37d","#402735","#983e3c"],"assets":[20,21,22,23],"weights":[45,30,18,7],"cover":20},
    {"id":"pandagift","name":"Панда під ялинкою","season":"pandagift","tag":"ПАНДА-СЕРІЯ","glow":"#28957c88","theme":["#a7f1be","#193d37","#1c755c"],"assets":[24,25,26,27],"weights":[44,30,19,7],"cover":27},
    {"id":"aurora","name":"Полярне сяйво","season":"aurora","tag":"ПІВНІЧНЕ СЯЙВО","glow":"#498dcd88","theme":["#a7f5eb","#20304b","#4559a4"],"assets":[28,29,30,31],"weights":[43,30,20,7],"cover":30},
    {"id":"midnight","name":"Опівнічний салют","season":"midnight","tag":"КОНФЕТІ І ЗОЛОТО","glow":"#b367ba88","theme":["#ffe6a1","#402a54","#91428d"],"assets":[32,33,34,35],"weights":[46,28,20,6],"cover":33}
  ].map(buildCase);
  function weighted(items,weights){let roll=Math.random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<items.length;i++){roll-=weights[i];if(roll<0)return items[i];}return items[items.length-1];}

  // Публичные функции для подключения к своему интерфейсу. Баланс и инвентарь
  // сохраняет вызывающий код. Эти функции не меняют переданные данные.
  function getCase(caseId, mode='telegram') {
    const item = cases.find(c => c.id === caseId);
    return mode === 'fantasy' ? (item?.fantasy ?? null) : (item ?? null);
  }
  function priceOfGift(asset) {
    const gift = Number.isSafeInteger(asset) ? giftCatalog[asset] : undefined;
    return gift ? coinsForAsset(asset) : null;
  }
  function openCaseWithCoins(caseId, balance, mode='telegram') {
    const item = getCase(caseId, mode);
    if (!item) return {ok:false, error:'case-not-found'};
    if (!Number.isSafeInteger(balance) || balance < 0) return {ok:false, error:'invalid-balance'};
    if (balance < item.price) return {ok:false, error:'insufficient-coins', price:item.price};
    const prize = weighted(item.gifts, item.weights);
    return {ok:true, balance:balance-item.price, price:item.price, prize:{...prize, name:giftCatalog[prize.asset].name}};
  }
  function exchangeGiftForCoins(asset, balance) {
    if (!Number.isSafeInteger(balance) || balance < 0) return {ok:false, error:'invalid-balance'};
    const value = priceOfGift(asset);
    if (value === null) return {ok:false, error:'gift-not-found'};
    if (!value) return {ok:false, error:'no-market-price'};
    if (!Number.isSafeInteger(balance+value)) return {ok:false, error:'balance-overflow'};
    return {ok:true, balance:balance+value, coins:value};
  }
  for (const gift of giftCatalog) Object.freeze(gift);
  for (const c of cases) {
    for (const mode of [c,c.fantasy].filter(Boolean)) {
      mode.gifts.forEach(Object.freeze);
      Object.freeze(mode.gifts);
      Object.freeze(mode.weights);
      Object.freeze(mode);
    }
  }
  Object.freeze(cases);
  Object.freeze(giftCatalog);
  global.GiftPanda = Object.freeze({COINS_PER_GRAM, START_BALANCE, MARKET_DATE, rarity, cases, giftCatalog, telegramGifts, pricedAssets, coinsForAsset, marketGift, weighted, getCase, priceOfGift, openCaseWithCoins, exchangeGiftForCoins});
})(window);
