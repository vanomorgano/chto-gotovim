/* Combined weekly shopping list. All monetary calculations use kopecks.
 * Prices are estimates from the app's documented sources, not a live quote. */
(function(host) {
  'use strict';
  const STORE_KEY = 'meal-basket-v2';
  const shopNames = ['Магнит','Пятёрочка','ВкусВилл'];
  const snapshot = 'Яндекс Еда · 30.12.2026';
  const normalize = value => String(value ?? '').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Only interchange demonstrably equivalent ingredient names; no fuzzy matching or alternative ingredients.
  const aliases = new Map([
    ['масло сливочное','сливочное масло'], ['масло растительное','растительное масло'],
    ['лук репчатый','репчатый лук'], ['масло подсолнечное','подсолнечное масло'],
    ['мука пшеничная','пшеничная мука'], ['капуста белокочанная','белокочанная капуста'],
    ['гречневая крупа','гречка']
  ]);
  const canonical = name => aliases.get(normalize(name)) || normalize(name);
  function unitInfo(value) {
    const unit = String(value ?? '').trim().toLowerCase();
    if (['g','г'].includes(unit)) return {unit:'г',factor:1};
    if (['kg','кг'].includes(unit)) return {unit:'г',factor:1000};
    if (['ml','мл'].includes(unit)) return {unit:'мл',factor:1};
    if (['l','л'].includes(unit)) return {unit:'мл',factor:1000};
    // Metric spoon sizes are volumes (5/15 ml), never converted to grams.
    if (['tsp','ч. л.','ч.л.'].includes(unit)) return {unit:'мл',factor:5};
    if (['tbsp','ст. л.','ст.л.'].includes(unit)) return {unit:'мл',factor:15};
    if (['piece','шт','шт.'].includes(unit)) return {unit:'шт.',factor:1};
    return {unit:unit || 'ед.',factor:1};
  }
  function packCount(amount,size) {
    if (!(Number.isFinite(amount) && amount>0 && Number.isFinite(size) && size>0)) return 0;
    const n=amount/size, near=Math.round(n);
    return Math.max(1,Math.abs(n-near)<=Number.EPSILON*Math.max(1,n)*4?near:Math.ceil(n));
  }
  const formatNumber = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:6});
  const money = (cents,api) => api?.formatMoney ? api.formatMoney(cents/100) : new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(cents/100)+' ₽';
  const areaId = loc => JSON.stringify([normalize(loc?.city),normalize(loc?.district)]);
  const offerShopName = offer => typeof offer.shopName==='string' && offer.shopName.trim() ? offer.shopName.trim() : Number.isInteger(offer.shop) ? shopNames[offer.shop] : '';
  const pointId = offer => JSON.stringify([offerShopName(offer),String(offer.point),String(offer.pointId??'')]);
  const checkId = row => JSON.stringify([row.id,row.amount,row.unknownCount]);
  const validFee = n => Number.isSafeInteger(n) && n>=0 && n<=10000000;
  const hasFee = (fees,id) => Object.prototype.hasOwnProperty.call(fees,id) && validFee(fees[id]);
  function readState() {
    try {
      const parsed=JSON.parse(host.localStorage?.getItem(STORE_KEY)||'{}');
      return {checked:Array.isArray(parsed.checked)?parsed.checked.filter(x=>typeof x==='string').slice(-2000):[],
        fees: Array.isArray(parsed.fees)?parsed.fees.filter(x=>Array.isArray(x)&&x.length===3&&typeof x[0]==='string'&&typeof x[1]==='string'&&validFee(x[2])).slice(-1000):[]};
    } catch { return {checked:[],fees:[]}; }
  }
  function writeState(value) {
    try { if(!host.localStorage)return false; host.localStorage.setItem(STORE_KEY,JSON.stringify(value)); return true; } catch { return false; }
  }
  function savedFees(location,stored=readState()) {
    return Object.fromEntries(stored.fees.filter(x=>x[0]===areaId(location)).map(x=>[x[1],x[2]]));
  }
  function aggregate(entries,api,inventory) {
    const groups=new Map();
    for(const entry of entries) {
      if(!entry || typeof entry.recipeId!=='string' || !Number.isInteger(entry.portions) || entry.portions<1 || entry.portions>12) continue;
      for(const row of api.getIngredients(entry.recipeId,entry.portions,{includeHome:true}) || []) {
        if(!row || typeof row.name!=='string' || !row.name.trim() || typeof row.key!=='string') continue;
        const name=row.name.trim(), meta=unitInfo(row.unit), normalized=canonical(name);
        if(!normalized) continue;
        const id=JSON.stringify([normalized,meta.unit]);
        if(!groups.has(id)) groups.set(id,{id,name,unit:meta.unit,known:0,unknownCount:0,stock:0,sources:new Map(),names:new Map()});
        const group=groups.get(id);
        if(!group.names.has(normalize(name))) group.names.set(normalize(name),name);
        const sourceId=JSON.stringify([row.key, row.unit]);
        if(!group.sources.has(sourceId)) group.sources.set(sourceId,{key:row.key,name,unit:row.unit,factor:meta.factor});
        if(Number.isFinite(row.amount)&&row.amount>0) group.known+=row.amount*meta.factor;
        else if(row.amount!==0) group.unknownCount++;
      }
    }
    const items=[];
    for(const group of groups.values()) {
      // Query exact stored names once each; do not subtract a stock row twice.
      if(inventory?.available && group.known>0) {
        const queried=new Set();
        for(const name of group.names.values()) {
          const key=inventory.canonicalName?inventory.canonicalName(name):normalize(name);
          if(queried.has(key)) continue;
          queried.add(key);
          const n=inventory.available(name,group.unit);
          if(Number.isFinite(n)&&n>0) group.stock+=n;
        }
      }
      group.stock=Math.min(group.stock,group.known);
      group.amount=Math.max(0,group.known-group.stock);
      if(group.amount<Number.EPSILON*Math.max(1,group.known)*4) group.amount=0;
      group.sources=[...group.sources.values()];
      delete group.names;
      if(group.amount>0 || group.unknownCount || group.stock>0) items.push(group);
    }
    return items;
  }
  function collectOffers(items,api) {
    const points=new Map(), options=new Map();
    for(const item of items) {
      if(!(item.amount>0)) continue;
      const bestByPoint=new Map();
      for(const source of item.sources) {
        // Original ingredient key retains manually entered offers. Request quantities only after
        // aggregation, so package choice reflects the full list and verified stock.
        const offers=api.getOffers([{key:source.key,name:source.name,unit:source.unit,amount:item.amount/source.factor}])||[];
        for(const raw of offers) {
          const shopName=offerShopName(raw);
          if(raw.key!==source.key || !shopName || typeof raw.point!=='string' || !raw.point.trim()) continue;
          if(!Number.isFinite(raw.price)||raw.price<=0||!Number.isFinite(raw.size)||raw.size<=0) continue;
          const size=raw.size*source.factor;
          const count=packCount(item.amount,size);
          const total=Math.round(raw.price*100)*count;
          if(!count||!Number.isSafeInteger(total)||total<=0) continue;
          const id=pointId(raw);
          if(!points.has(id)) points.set(id,{id,shop:raw.shop,shopName,point:raw.point});
          const offer={id:item.id,name:item.name,unit:item.unit,amount:item.amount,pointId:id,shop:raw.shop,shopName,point:raw.point,
            sourceLabel:typeof raw.sourceLabel==='string'?raw.sourceLabel:'',snapshotDate:typeof raw.snapshotDate==='string'?raw.snapshotDate:'',
            size, count,price:raw.price,brand:String(raw.brand||''),
            packageSize:Number.isFinite(raw.packageSize)&&raw.packageSize>0?raw.packageSize:size,
            packageUnit:typeof raw.packageUnit==='string'?raw.packageUnit:item.unit,total};
          if(!bestByPoint.has(id)||total<bestByPoint.get(id).total) bestByPoint.set(id,offer);
        }
      }
      if(bestByPoint.size) options.set(item.id,[...bestByPoint.values()].sort((a,b)=>a.total-b.total));
    }
    return {points:[...points.values()],options};
  }
  function basket(lines,fees) {
    if(!lines.length) return null;
    const ids=[...new Set(lines.map(x=>x.pointId))];
    const goods=lines.reduce((sum,line)=>sum+line.total,0);
    const knownDelivery=ids.reduce((sum,id)=>sum+(hasFee(fees,id)?fees[id]:0),0);
    const unknownFees=ids.filter(id=>!hasFee(fees,id)).length;
    return {lines,points:ids,goods,knownDelivery,unknownFees,total:unknownFees?null:goods+knownDelivery};
  }
  function compare(a,b,delivery) {
    if(!b) return -1;
    const v1=delivery?a.total:a.goods,v2=delivery?b.total:b.goods;
    return v1-v2 || a.points.length-b.points.length || a.goods-b.goods;
  }
  function optimize(points,options,fees) {
    const choices=[...options.values()];
    if(!choices.length) return {single:null,mixed:null,best:null,deliveryOptimized:false};
    const allFeesKnown=points.length>0&&points.every(p=>hasFee(fees,p.id));
    const deliveryOptimized=allFeesKnown&&points.length<=12;
    let single=null;
    for(const p of points) {
      const lines=choices.map(c=>c.find(o=>o.pointId===p.id));
      if(lines.some(x=>!x)) continue;
      const option=basket(lines,fees);
      if(compare(option,single,deliveryOptimized)<0) single=option;
    }
    const mixed=basket(choices.map(c=>c[0]),fees);
    let best=mixed;
    if(single&&compare(single,best,false)<0) best=single;
    if(deliveryOptimized) {
      // Fixed delivery fees couple items: enumerate feasible point subsets, at most 4095.
      // Charge only points actually used, never a fee for an unused point.
      best=null;
      for(let bits=1;bits<(1<<points.length);bits++) {
        const allowed=new Set();
        for(let i=0;i<points.length;i++) if(bits&(1<<i)) allowed.add(points[i].id);
        const lines=choices.map(c=>c.find(o=>allowed.has(o.pointId)));
        if(lines.some(x=>!x)) continue;
        const option=basket(lines,fees);
        if(compare(option,best,true)<0) best=option;
      }
    }
    return {single,mixed,best,deliveryOptimized};
  }
  function build(entries,api,inventory,fees={}) {
    const items=aggregate(entries,api,inventory);
    const {points,options}=collectOffers(items,api);
    const needed=items.filter(x=>x.amount>0||x.unknownCount);
    const unknownCount=needed.reduce((n,x)=>n+x.unknownCount,0);
    const missingPrice=needed.filter(x=>x.amount>0&&!options.has(x.id));
    const complete=!unknownCount&&!missingPrice.length;
    return {entries,items,points,options,needed,unknownCount,missingPrice,complete,pricedCount:options.size,
      location:api.getLocation?.()||{},fees,...optimize(points,options,fees)};
  }
  function toText(model,api) {
    const text=['Список покупок на неделю'];
    for(const item of model.needed) text.push('• '+item.name+
      (item.amount>0?' — '+formatNumber.format(item.amount)+' '+item.unit:'')+
      (item.unknownCount?' (часть количества не указана)':''));
    if(!model.needed.length) text.push('Нет необходимых покупок.');
    if(model.best) {
      text.push('',(model.complete?'Стоимость известных товаров':'Неполная оценка известных товаров')+': '+money(model.best.goods,api));
      for(const line of model.best.lines) text.push('• '+line.name+' — '+line.count+' × '+formatNumber.format(line.packageSize)+' '+line.packageUnit+'; '+line.shopName+' · '+line.point+([line.sourceLabel,line.snapshotDate].filter(Boolean).length?' · '+[line.sourceLabel,line.snapshotDate].filter(Boolean).join(' · '):'')+' — '+money(line.total,api));
      if(model.best.total!==null) text.push('С указанной доставкой: '+money(model.best.total,api));
      else text.push('Доставка рассчитана не полностью.');
    } else if(!model.complete) text.push('Неполная оценка: нет подтверждённых цен.');
    if(model.unknownCount) text.push('Количество не указано: '+model.unknownCount+' поз.');
    if(model.missingPrice.length) text.push('Нет цены: '+model.missingPrice.map(x=>x.name).join(', ')+'.');
    text.push('Район: '+[model.location.city,model.location.district].filter(Boolean).join(' · '),'Архив '+snapshot+'; ручные/импортированные цены из приложения. Наличие и цена могли измениться.');
    return text.join('\n');
  }
  function summaryCard(label,plan,model,api) {
    if(!plan) return '';
    const prefix=model.complete?'Стоимость товаров':'Неполная оценка товаров';
    return '<details class="other-basket"><summary>'+esc(label)+' · '+esc(money(plan.goods,api))+'</summary><div>'+
      '<p class="hint">'+prefix+' · '+plan.points.length+' точек.</p>'+
      '<ul class="price-list">'+plan.lines.map(line=>'<li><div>'+esc(line.name)+'<small class="product-meta">'+esc(line.brand||'Без марки')+
      ' · '+line.count+' × '+esc(formatNumber.format(line.packageSize))+' '+esc(line.packageUnit)+' · '+esc(line.shopName)+' · '+esc(line.point)+([line.sourceLabel,line.snapshotDate].filter(Boolean).length?' · '+esc([line.sourceLabel,line.snapshotDate].filter(Boolean).join(' · ')):'')+
      '</small></div><strong>'+esc(money(line.total,api))+'</strong></li>').join('')+'</ul>'+
      (plan.total!==null?'<p>С введённой доставкой: <strong>'+esc(money(plan.total,api))+'</strong></p>':
      '<p class="hint">Доставка: '+(plan.knownDelivery?esc(money(plan.knownDelivery,api))+' учтено; ':'')+
      'не указана для '+plan.unknownFees+' точек. Итог с доставкой неизвестен.</p>')+'</div></details>';
  }
  function render(api,entries=host.MealPlanner?.getEntries?.()||[],inventory=host.MealInventory,explicitFees) {
    const stored=readState(),location=api.getLocation?.()||{}, fees=explicitFees||savedFees(location,stored);
    const model=build(entries,api,inventory,fees);
    const heading='<section class="panel aux"><h1>Покупки на неделю</h1><p class="hint">Общие ингредиенты из плана, за вычетом учтённых запасов. '+esc([location.city,location.district].filter(Boolean).join(' · '))+'</p>';
    if(!entries.length) return heading+'<p>Добавь блюда в недельный план, чтобы составить список.</p><a class="primary" href="#plan">Открыть план →</a></section>';
    return heading+
      '<p class="hint">Архив '+snapshot+' (только Ивакино, Химки), а также сохранённые в приложении цены. Наличие и цена могли измениться. Доставка включается только по введённым ставкам.</p>'+
      '<div class="actions"><a class="muted-button" href="#plan">Изменить план</a><button type="button" class="muted-button" data-basket-copy>Копировать список</button><button type="button" class="muted-button" data-basket-export>Скачать TXT</button></div>'+
      '<p role="status" class="hint" data-basket-status></p>'+
      '<h2>Список покупок</h2>'+
      (model.needed.length?'<div class="ingredients">'+model.needed.map(row=>'<label class="ingredient"><span><strong>'+esc(row.name)+'</strong><small class="product-meta">'+
      (row.amount>0?esc(formatNumber.format(row.amount))+' '+esc(row.unit):'Количество не указано')+
      (row.stock>0?' · дома '+esc(formatNumber.format(row.stock))+' '+esc(row.unit):'')+
      (row.unknownCount&&row.amount>0?' · ещё часть количества не указана':'')+
      (row.amount>0&&!model.options.has(row.id)?' · нет цены':'')+
      '</small></span><input type="checkbox" data-basket-check="'+esc(checkId(row))+'" aria-label="Куплено: '+esc(row.name)+'" '+(stored.checked.includes(checkId(row))?'checked':'')+'></label>').join('')+'</div>':'<p>Все известные ингредиенты есть дома.</p>')+
      (model.items.some(x=>x.stock>0&&!x.amount&&!x.unknownCount)?'<details><summary>Уже есть дома</summary><ul>'+model.items.filter(x=>x.stock>0&&!x.amount&&!x.unknownCount).map(x=>'<li>'+esc(x.name)+' · '+esc(formatNumber.format(x.stock))+' '+esc(x.unit)+'</li>').join('')+'</ul></details>':'')+
      '<h2>Сравнение корзин</h2>'+
      ((!model.complete)?'<p class="hint">Неполная оценка: '+(model.unknownCount?'не указано количество для '+model.unknownCount+' поз.; ':'')+
      (model.missingPrice.length?'нет совместимой цены для '+model.missingPrice.length+' ингредиентов. ':'')+
      'Неизвестные позиции не считаются бесплатными. Уточни рецепт или добавь ручные цены.</p>':'')+
      (model.best?'<p class="hint">'+model.pricedCount+' ингредиентов с расчётом упаковок. '+(model.deliveryOptimized?'Оптимизация с указанными сборами.':'Сравниваем стоимость самих товаров; итог доставки может изменить выбор.')+'</p>'+
      (model.single?summaryCard('Одна точка',model.single,model,api):'<p>Нет одной точки с ценой для всех известных позиций.</p>')+
      summaryCard('Минимум по товарам',model.mixed,model,api)+
      (model.deliveryOptimized?summaryCard('Оптимально с доставкой',model.best,model,api):''):model.needed.length?'<p>Недостаточно совместимых цен для расчёта корзины.</p>':'<p>Покупки не нужны.</p>')+
      (model.points.length?'<details><summary>Указать доставку</summary><p class="hint">Введи сбор для каждой точки отдельно; 0 означает бесплатную доставку, пустое поле — неизвестную цену. Стоимость не подставляется автоматически.</p><form data-basket-fees class="offer-form">'+
      model.points.map(point=>'<label>'+esc(point.shopName)+' · '+esc(point.point)+'<input type="number" min="0" max="100000" step="0.01" inputmode="decimal" data-basket-point="'+esc(point.id)+'" value="'+(hasFee(fees,point.id)?fees[point.id]/100:'')+'" placeholder="Неизвестно, ₽"></label>').join('')+
      '<button class="muted-button" type="submit">Сохранить сборы</button></form></details>':'')+
      '</section>';
  }
  function bind(root,api) {
    const status=root.querySelector('[data-basket-status]');
    const say=message=>{if(status)status.textContent=message;};
    const make=()=>{const location=api.getLocation?.()||{};return build(host.MealPlanner?.getEntries?.()||[],api,host.MealInventory,savedFees(location));};
    root.querySelectorAll('[data-basket-check]').forEach(box=>box.addEventListener('change',()=>{
      const stored=readState(),id=box.dataset.basketCheck;
      stored.checked=stored.checked.filter(x=>x!==id);
      if(box.checked)stored.checked.push(id);
      if(!writeState(stored))say('Отметка не сохранена: хранилище недоступно.');
    }));
    root.querySelector('[data-basket-fees]')?.addEventListener('submit',event=>{
      event.preventDefault();event.stopPropagation();
      const form=event.currentTarget, stored=readState(),area=areaId(api.getLocation?.());
      const fields=[...form.querySelectorAll('[data-basket-point]')];
      const changed=new Set(fields.map(field=>field.dataset.basketPoint));
      const next=[];
      for(const field of fields) {
        if(field.value==='')continue;
        const cents=Math.round(Number(field.value)*100);
        if(!validFee(cents)){say('Введи корректную стоимость доставки.');return;}
        next.push([area,field.dataset.basketPoint,cents]);
      }
      stored.fees=stored.fees.filter(x=>x[0]!==area||!changed.has(x[1])).concat(next);
      if(!writeState(stored)){say('Сборы не сохранены: хранилище недоступно.');return;}
      api.refresh?.();
    });
    root.querySelector('[data-basket-copy]')?.addEventListener('click',async ()=>{
      const text=toText(make(),api);
      try {
        if(!host.navigator?.clipboard?.writeText) throw Error('Clipboard unavailable');
        await host.navigator.clipboard.writeText(text);
        say('Список скопирован.');
      } catch {
        const area=host.document.createElement('textarea');
        area.value=text;area.readOnly=true;
        area.setAttribute('aria-label','Список для копирования');
        area.rows=8;
        status?.after(area);area.select();
        say('Выделенный список можно скопировать вручную.');
      }
    });
    root.querySelector('[data-basket-export]')?.addEventListener('click',()=>{
      const blob=new host.Blob([toText(make(),api)],{type:'text/plain;charset=utf-8'});
      const url=host.URL.createObjectURL(blob),link=host.document.createElement('a');
      link.href=url;link.download='shopping-list.txt';host.document.body.append(link);link.click();link.remove();
      host.setTimeout(()=>host.URL.revokeObjectURL(url),500);
      say('Список подготовлен к скачиванию.');
    });
  }
  const MealBasket={build,aggregate,collectOffers,optimize,toText,render,bind,packCount};
  if(typeof module==='object'&&module.exports) module.exports=MealBasket;
  else host.MealBasket=MealBasket;
})(typeof window!=='undefined'?window:globalThis);

