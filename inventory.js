/* User-entered pantry. No automatic stock imports or assumptions. */
(function (global) {
  'use strict';
  const STORAGE_KEY = 'meal-inventory-v2';
  const MAX_ENTRIES = 500;
  const MAX_AMOUNT = 1000000;
  const units = Object.freeze({g:['g',1], 'г':['g',1], kg:['g',1000], 'кг':['g',1000], ml:['ml',1], 'мл':['ml',1], l:['ml',1000], 'л':['ml',1000], piece:['piece',1], pcs:['piece',1], 'шт':['piece',1], 'шт.':['piece',1]});
  const unitLabels = {g:'г',ml:'мл',piece:'шт.'};
  const badges = {expired:'Указанный срок истёк',today:'Срок указан на сегодня',soon:'Срок в ближайшие 3 дня',later:'Срок указан',unknown:'Срок не указан'};
  const formatter = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:6});
  let storageWarning = false;
  let editingId = '';
  let statusMessage = '';
  let serial = 0;
  const attached = new WeakMap();
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const canonicalName = name => typeof name === 'string' ? name.normalize('NFKC').toLowerCase().replace(/ё/gu,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim() : '';
  const unitInfo = unit => typeof unit === 'string' && Object.hasOwn(units,unit.trim().toLowerCase()) ? units[unit.trim().toLowerCase()] : null;
  function dateNumber(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year,month,day]=value.split('-').map(Number);
    if(year<1900||year>9999||month<1||month>12||day<1||day>31) return null;
    const dt=new Date(Date.UTC(year,month-1,day));
    return dt.getUTCFullYear()===year&&dt.getUTCMonth()===month-1&&dt.getUTCDate()===day ? dt.getTime()/86400000 : null;
  }
  function localToday() {
    const dt=new Date();
    return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
  }
  function expiryStatus(expiry, today=localToday()) {
    const start=dateNumber(today), end=dateNumber(expiry);
    if(end===null||start===null) return 'unknown';
    const delta=end-start;
    return delta<0?'expired':delta===0?'today':delta<=3?'soon':'later';
  }
  function amountNumber(value) {
    if (typeof value==='number') return Number.isFinite(value)?value:null;
    if(typeof value!=='string'||!/^\d+(?:[.,]\d+)?$/.test(value.trim())) return null;
    const parsed=Number(value.trim().replace(',','.'));
    return Number.isFinite(parsed)?parsed:null;
  }
  function validate(raw) {
    if(!raw||typeof raw!=='object') return {error:'Некорректная запись.'};
    const name=typeof raw.name==='string'?raw.name.trim().replace(/\s+/gu,' '):'';
    const amount=amountNumber(raw.amount);
    const info=unitInfo(raw.unit);
    const expiry=raw.expiry===undefined||raw.expiry===null?'':raw.expiry;
    if(!name||name.length>100||!canonicalName(name)) return {error:'Введите название продукта (до 100 символов).'};
    if(!info) return {error:'Выберите граммы, миллилитры или штуки.'};
    if(amount===null||amount*info[1]<0.000001||amount*info[1]>MAX_AMOUNT) return {error:'Укажите количество от 0,000001 до 1 000 000 в базовой единице.'};
    if(expiry!==''&&dateNumber(expiry)===null) return {error:'Введите корректную дату срока или оставьте поле пустым.'};
    return {entry:{name,amount:amount*info[1],unit:info[0],expiry}};
  }
  function restore() {
    try {
      const raw=global.localStorage.getItem(STORAGE_KEY);
      if(raw===null) return [];
      const decoded=JSON.parse(raw);
      if(!Array.isArray(decoded)) return [];
      const result=[], seen=new Set();
      for(const row of decoded){
        if(result.length>=MAX_ENTRIES) break;
        if(!row||typeof row.id!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(row.id)||seen.has(row.id)) continue;
        const valid=validate(row);
        if(valid.error) continue;
        seen.add(row.id);result.push({id:row.id,...valid.entry});
      }
      return result;
    } catch { storageWarning=true;return []; }
  }
  let entries=restore();
  function getEntries() { return entries.map(row=>({...row})); }
  function persist() {
    try { global.localStorage.setItem(STORAGE_KEY,JSON.stringify(entries));storageWarning=false;return true; }
    catch {storageWarning=true;return false;}
  }
  function newId() {
    let id;
    do {id=`stock-${Date.now().toString(36)}-${(++serial).toString(36)}`;} while(entries.some(row=>row.id===id));
    return id;
  }
  function upsert(raw) {
    const valid=validate(raw);
    if(valid.error) return {ok:false,error:valid.error};
    let id=raw.id||'', index=entries.findIndex(row=>row.id===id);
    if(id&&index<0) return {ok:false,error:'Запись не найдена. Добавьте её заново.'};
    if(!id){if(entries.length>=MAX_ENTRIES) return {ok:false,error:'Достигнут лимит записей (500).'};id=newId();}
    const entry={id,...valid.entry};
    if(index>=0) entries[index]=entry; else entries.push(entry);
    const saved=persist();
    return {ok:true,entry:{...entry},saved};
  }
  function remove(id) {
    const i=entries.findIndex(row=>row.id===id);
    if(i===-1) return {ok:false,error:'Запись не найдена.'};
    entries.splice(i,1);
    return {ok:true,saved:persist()};
  }
  function stockByKey(today) {
    const stock=new Map();
    for(const entry of entries){
      const status=expiryStatus(entry.expiry,today);
      if(status==='expired') continue;
      const key=`${canonicalName(entry.name)}|${entry.unit}`;
      const current=stock.get(key)||{quantity:0,urgent:0};
      current.quantity+=entry.amount;
      if(status==='today'||status==='soon') current.urgent+=entry.amount;
      stock.set(key,current);
    }
    return stock;
  }
  function available(name,unit,today=localToday()) {
    const normalized=canonicalName(name), info=unitInfo(unit);
    if(!normalized||!info) return 0;
    return (stockByKey(today).get(`${normalized}|${info[0]}`)?.quantity||0)/info[1];
  }
  function suggestRecipes(api,today=localToday()) {
    if(!api||typeof api.getRecipes!=='function'||typeof api.getIngredients!=='function') return [];
    const stock=stockByKey(today);
    if(!stock.size) return [];
    const recipes=api.getRecipes();if(!Array.isArray(recipes)) return [];
    const portions=Number(api.getPortions?.())||2;
    const result=[];
    for(const recipe of recipes){
      if(!recipe||typeof recipe.id!=='string'||typeof recipe.name!=='string'||!recipe.name.trim()) continue;
      const rows=api.getIngredients(recipe.id,portions,{includeHome:true});
      if(!Array.isArray(rows)||!rows.length) continue;
      const groups=new Map();let unknown=0;
      for(const row of rows){
        const name=canonicalName(row?.name),info=unitInfo(row?.unit),amount=amountNumber(row?.amount);
        if(!name||!info||amount===null||amount<=0){unknown++;continue;}
        const key=`${name}|${info[0]}`;
        groups.set(key,(groups.get(key)||0)+amount*info[1]);
      }
      let matched=0,partial=0,urgent=0;
      for(const [key,required] of groups){
        const have=stock.get(key);if(!have||have.quantity<=0) continue;
        if(have.quantity+Number.EPSILON*required*4>=required) matched++;else partial++;
        if(have.urgent>0) urgent++;
      }
      if(!matched&&!partial) continue;
      const total=groups.size+unknown;
      result.push({id:recipe.id,name:recipe.name,matched,partial,unknown,total,urgent,complete:matched===total,coverage:(matched+partial*0.5)/total});
    }
    return result.sort((a,b)=>Number(b.complete)-Number(a.complete)||b.coverage-a.coverage||b.urgent-a.urgent||b.matched-a.matched||a.name.localeCompare(b.name,'ru')).slice(0,6);
  }
  function displayDate(value) {return value?value.split('-').reverse().join('.'):'—';}
  function render(api) {
    const today=localToday();
    const editing=entries.find(row=>row.id===editingId);
    const fields=editing||{name:'',amount:'',unit:'g',expiry:''};
    const sorted=getEntries().sort((a,b)=>(a.expiry||'9999-12-31').localeCompare(b.expiry||'9999-12-31')||a.name.localeCompare(b.name,'ru'));
    const expired=sorted.filter(row=>expiryStatus(row.expiry,today)==='expired').length;
    const expiring=sorted.filter(row=>['today','soon'].includes(expiryStatus(row.expiry,today))).length;
    const results=suggestRecipes(api,today);
    return `<section class="panel aux inventory" data-inventory-root>
      <h1>Мои запасы</h1><p class="hint">Введи продукты, количество и, если известна, дату срока годности. Запасы учитываются по точному совпадению названия и единиц.</p>
      <p class="hint" role="status" data-inventory-status aria-live="polite">${esc(statusMessage)}${storageWarning?' Сохранение на устройстве недоступно; записи могут исчезнуть после перезагрузки.':''}</p>
      <form class="recipe-controls inventory-form" data-inventory-form>
        <input type="hidden" name="id" value="${esc(editing?.id||'')}">
        <label>Продукт<input name="name" type="text" autocomplete="off" required maxlength="100" placeholder="Рис" value="${esc(fields.name)}"></label>
        <label>Количество<input name="amount" type="number" min="0.000001" max="1000000" step="any" inputmode="decimal" required value="${esc(fields.amount)}"></label>
        <label>Единица<select name="unit">${Object.entries(unitLabels).map(([key,label])=>`<option value="${key}" ${fields.unit===key?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>Срок годности (если известен)<input type="date" name="expiry" min="1900-01-01" max="9999-12-31" value="${esc(fields.expiry)}"></label>
        <button class="primary" type="submit">${editing?'Сохранить изменения':'Добавить'}</button>${editing?'<button class="muted-button" type="button" data-inventory-action="cancel">Отмена</button>':''}
      </form>
      <h2>Продукты дома</h2><p class="hint">${sorted.length} поз. · ${expired} истекли · ${expiring} с близкой датой</p>
      <p class="hint">Дата введена тобой и не подтверждает безопасность продукта. Проверяй маркировку и условия хранения; позиции с истёкшим сроком исключены из расчёта.</p>
      ${sorted.length?`<ul class="catalog-ingredients inventory-list">${sorted.map(row=>{const state=expiryStatus(row.expiry,today);return `<li data-inventory-expiry="${state}"><span><strong>${esc(row.name)}</strong><small class="product-meta">${formatter.format(row.amount)} ${unitLabels[row.unit]} · ${esc(displayDate(row.expiry))} · ${badges[state]}</small></span><div class="actions"><button class="muted-button" type="button" data-inventory-action="edit" data-inventory-id="${esc(row.id)}" aria-label="Изменить ${esc(row.name)}">Изменить</button><button class="muted-button" type="button" data-inventory-action="remove" data-inventory-id="${esc(row.id)}" aria-label="Удалить ${esc(row.name)}">Удалить</button></div></li>`;}).join('')}</ul>`:'<p class="hint">Пока ничего не добавлено.</p>'}
      <h2>Что можно приготовить</h2><p class="hint">Варианты по совпадающим запасам для выбранного числа порций. Это подсказки, а не проверка фактического наличия или свежести.</p>
      ${results.length?`<ul class="catalog-ingredients inventory-suggestions">${results.map(r=>`<li><span><a href="#recipe/${esc(encodeURIComponent(r.id))}">${esc(r.name)}</a><small class="product-meta">${r.matched} из ${r.total} поз. по количеству${r.partial?` · ${r.partial} частично`:''}${r.unknown?` · ${r.unknown} нужно уточнить`:''}${r.urgent?` · ${r.urgent} с близкой датой`:''}</small></span></li>`).join('')}</ul>`:'<p class="hint">Пока нет достаточно точных совпадений. Добавь название и количество продукта так, как они указаны в рецепте.</p>'}
      </section>`;
  }
  function bind(root,api) {
    if(!root||typeof root.addEventListener!=='function') return;
    if(attached.has(root)){attached.get(root).api=api;return;}
    const context={api};attached.set(root,context);
    const refresh=()=>{
      context.api?.refresh?.();
      // A render replaces the active button/form. Restore keyboard focus to a visible
      // starting control, so the next inventory action never starts from document.body.
      root.querySelector('[data-inventory-form] input[name="name"]')?.focus();
    };
    root.addEventListener('submit',event=>{
      const form=event.target;
      if(!form?.matches?.('[data-inventory-form]')) return;
      event.preventDefault();
      const field=name=>form.elements.namedItem(name)?.value??'';
      const response=upsert({id:field('id'),name:field('name'),amount:field('amount'),unit:field('unit'),expiry:field('expiry')});
      if(!response.ok){statusMessage=response.error;const out=root.querySelector('[data-inventory-status]');if(out)out.textContent=statusMessage;return;}
      editingId='';statusMessage=response.saved?'Запись сохранена.':'Запись добавлена только на время открытой вкладки.';refresh();
    });
    root.addEventListener('click',event=>{
      const button=event.target?.closest?.('[data-inventory-action]');
      if(!button||!root.contains(button)) return;
      const action=button.dataset.inventoryAction,id=button.dataset.inventoryId||'';
      if(action==='edit'&&entries.some(row=>row.id===id)){editingId=id;statusMessage='';refresh();}
      else if(action==='cancel'){editingId='';statusMessage='';refresh();}
      else if(action==='remove') {const response=remove(id);if(editingId===id)editingId='';statusMessage=response.ok?'Запись удалена.':response.error;refresh();}
    });
  }
  global.MealInventory=Object.freeze({render,bind,available,getEntries,canonicalName,expiryStatus,suggestRecipes,upsert,remove});
})(window);
