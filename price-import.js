/* User-supplied historical price snapshots; no network or access to app preferences. */
(function (window) {
  'use strict';
  const STORAGE_KEY = 'chto-gotovim-price-import-v1';
  const MAX_BYTES = 2_000_000;
  const MAX_STORES = 50;
  const MAX_OFFERS = 10_000;
  const MAX_NUMBER = 1_000_000;
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const normalizeDefault = value => String(value ?? '').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const normalizeWith = (value, normalize) => (typeof normalize === 'function' ? normalize : normalizeDefault)(value);
  const fail = message => { throw new Error(message); };
  const localToday = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  };
  const byteLength = text => typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : [...text].reduce((n, c) => n + (c.codePointAt(0) <= 127 ? 1 : c.codePointAt(0) <= 2047 ? 2 : c.codePointAt(0) <= 65535 ? 3 : 4), 0);
  function record(value, allowed, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label}: ожидается объект.`);
    for (const key of Object.keys(value)) if (!allowed.includes(key)) fail(`${label}: неизвестное поле «${key}».`);
    return value;
  }
  function textField(value, label, max, empty = false) {
    if (typeof value !== 'string' || value.length > max || /[\u0000-\u001f\u007f]/.test(value)) fail(`${label}: ожидается текст до ${max} символов.`);
    const trimmed = value.trim();
    if (!empty && !trimmed) fail(`${label}: обязательное поле.`);
    return trimmed;
  }
  function meaningfulText(value, label, max, empty = false) {
    const text = textField(value, label, max, empty);
    if (text && !normalizeDefault(text)) fail(`${label}: укажи действительное название или адрес.`);
    return text;
  }
  function idField(value, label) {
    if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9-]{0,59}$/.test(value) || ['constructor','prototype'].includes(value)) fail(`${label}: латинские буквы, цифры и дефис, до 60 символов.`);
    return value;
  }
  function priceField(value, label) {
    if (!Number.isFinite(value) || value < 0.01 || value > MAX_NUMBER || Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) fail(`${label}: положительное число до ${MAX_NUMBER}, не более двух знаков после запятой.`);
    return value;
  }
  function sizeField(value, label) {
    if (!Number.isFinite(value) || value < 0.001 || value > MAX_NUMBER) fail(`${label}: положительное число от 0,001 до ${MAX_NUMBER}.`);
    return value;
  }
  function dateField(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('Дата: формат ГГГГ-ММ-ДД.');
    const date = new Date(value + 'T00:00:00Z');
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value || value > localToday()) fail('Дата снимка должна быть реальной датой, не позже сегодняшнего дня.');
    return value;
  }
  function httpsField(value) {
    const raw = textField(value, 'Ссылка источника', 1000, true);
    if (!raw) return '';
    try {
      const url = new URL(raw);
      if (url.protocol !== 'https:' || !/[a-z0-9]/i.test(url.hostname) || url.username || url.password) fail('Ссылка источника должна начинаться с https:// и не содержать учётных данных.');
      return url.href;
    } catch { fail('Ссылка источника должна быть действительным HTTPS-адресом без учётных данных.'); }
  }
  function validateSnapshot(raw) {
    record(raw, ['schemaVersion','example','date','city','district','source','stores','offers'], 'Файл');
    if (raw.schemaVersion !== 1) fail('Версия формата не поддерживается (ожидается schemaVersion: 1).');
    if (has(raw, 'example') && typeof raw.example !== 'boolean') fail('Поле example должно быть true или false.');
    const date = dateField(raw.date);
    const city = meaningfulText(raw.city, 'Город', 60);
    const district = meaningfulText(raw.district, 'Район', 80, true);
    record(raw.source, ['label','url'], 'Источник');
    const source = {label:textField(raw.source.label, 'Название источника', 140)};
    if (has(raw.source, 'url')) { const url = httpsField(raw.source.url); if (url) source.url = url; }
    if (!Array.isArray(raw.stores) || raw.stores.length < 1 || raw.stores.length > MAX_STORES) fail(`Точек продажи: от 1 до ${MAX_STORES}.`);
    const ids = new Set(), addresses = new Set();
    const stores = raw.stores.map((entry, i) => {
      const label = `Магазин ${i + 1}`;
      record(entry, ['id','name','point'], label);
      const id = idField(entry.id, label + ': ID');
      if (ids.has(id)) fail(`${label}: ID повторяется.`);
      ids.add(id);
      const name = meaningfulText(entry.name, label + ': название', 100);
      const point = meaningfulText(entry.point, label + ': адрес/точка', 160);
      const key = JSON.stringify([normalizeDefault(name), normalizeDefault(point)]);
      if (addresses.has(key)) fail(`${label}: эта точка уже указана.`);
      addresses.add(key);
      return Object.freeze({id,name,point});
    });
    if (!Array.isArray(raw.offers) || raw.offers.length < 1 || raw.offers.length > MAX_OFFERS) fail(`Предложений: от 1 до ${MAX_OFFERS}.`);
    const offers = raw.offers.map((entry, i) => {
      const label = `Товар ${i + 1}`;
      record(entry, ['storeId','name','category','price','oldPrice','size','unit'], label);
      const storeId = idField(entry.storeId, label + ': ID магазина');
      if (!ids.has(storeId)) fail(`${label}: магазин с таким ID не указан.`);
      const name = meaningfulText(entry.name, label + ': название', 240);
      const category = has(entry, 'category') ? textField(entry.category, label + ': категория', 100, true) : '';
      const price = priceField(entry.price, label + ': цена');
      const size = sizeField(entry.size, label + ': размер упаковки');
      if (!['г','мл','шт'].includes(entry.unit)) fail(`${label}: единица измерения должна быть г, мл или шт.`);
      if (entry.unit === 'шт' && !Number.isInteger(size)) fail(`${label}: число штук должно быть целым.`);
      const offer = {storeId,name,price,size,unit:entry.unit};
      if (category) offer.category = category;
      if (has(entry, 'oldPrice') && entry.oldPrice !== 0) {
        const oldPrice = priceField(entry.oldPrice, label + ': старая цена');
        if (oldPrice < price) fail(`${label}: старая цена не может быть меньше текущей.`);
        if (oldPrice > price) offer.oldPrice = oldPrice;
      }
      return Object.freeze(offer);
    });
    return Object.freeze({schemaVersion:1,...(raw.example ? {example:true} : {}),date,city,district,source:Object.freeze(source),stores:Object.freeze(stores),offers:Object.freeze(offers)});
  }
  function parseSnapshot(text) {
    if (typeof text !== 'string' || text.length > MAX_BYTES || byteLength(text) > MAX_BYTES) fail('Выбери JSON-файл размером до 2 МБ.');
    let raw;
    try { raw = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { fail('Не удалось прочитать JSON. Проверь формат по примеру файла.'); }
    const snapshot = validateSnapshot(raw);
    if (byteLength(JSON.stringify(snapshot)) > MAX_BYTES) fail('Нормализованный снимок превышает лимит 2 МБ.');
    return snapshot;
  }
  let cachedText, cachedSnapshot;
  function getSnapshot() {
    try {
      const text = window.localStorage.getItem(STORAGE_KEY);
      if (text === cachedText) return cachedSnapshot || null;
      cachedText = text;
      cachedSnapshot = null;
      if (text !== null) cachedSnapshot = parseSnapshot(text);
      return cachedSnapshot;
    } catch { return null; }
  }
  function locationMatches(snapshot, location, normalize) {
    if (!snapshot || !location || typeof location.city !== 'string' || typeof location.district !== 'string') return false;
    return normalizeWith(snapshot.city, normalize) === normalizeWith(location.city, normalize) && normalizeWith(snapshot.district, normalize) === normalizeWith(location.district, normalize);
  }
  function getMatchingSnapshot(location, normalize) {
    const snapshot = getSnapshot();
    return snapshot && !snapshot.example && locationMatches(snapshot, location, normalize) ? snapshot : null;
  }
  function getMatchingRows(location, normalize) {
    const snapshot = getMatchingSnapshot(location, normalize);
    if (!snapshot) return [];
    const stores = new Map(snapshot.stores.map(store => [store.id,store]));
    const shopIndex = name => {
      const normalized = normalizeDefault(name);
      if (normalized === 'магнит') return 0;
      if (normalized === 'пятерочка') return 1;
      if (normalized === 'вкусвилл' || normalized === 'вкусвилл экспресс') return 2;
      return null;
    };
    return snapshot.offers.map(offer => {
      const store = stores.get(offer.storeId);
      return {shop:shopIndex(store.name),shopName:store.name,pointId:'import:' + store.id,point:store.point,category:offer.category || '',name:offer.name,price:offer.price,oldPrice:offer.oldPrice || 0,size:offer.size,unit:offer.unit,search:normalizeWith(offer.name, normalize),snapshotDate:snapshot.date,sourceLabel:snapshot.source.label,sourceUrl:snapshot.source.url || '',imported:true};
    });
  }
  function createSample(location) {
    const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim() : '';
    const rawCity = clean(location?.city).slice(0,60);
    const rawDistrict = clean(location?.district).slice(0,80);
    const city = normalizeDefault(rawCity) ? rawCity : 'Пример города';
    const district = normalizeDefault(rawDistrict) ? rawDistrict : '';
    return {schemaVersion:1,example:true,date:localToday(),city,district,source:{label:'Пример формата — не реальные цены'},stores:[{id:'sample-shop',name:'Пример магазина',point:'Пример адреса'}],offers:[{storeId:'sample-shop',name:'Пример товара',category:'Пример категории',price:100,size:1000,unit:'г'}]};
  }
  function ageDays(date) { return Math.floor((Date.parse(localToday() + 'T00:00:00Z') - Date.parse(date + 'T00:00:00Z')) / 86400000); }
  function summary(snapshot, api) {
    const age = ageDays(snapshot.date);
    const freshness = age === 0 ? 'Дата снимка — сегодня' : age > 7 ? `Снимок старше 7 дней (${age} дн.)` : `Снимок от ${age} дн. назад`;
    const matches = locationMatches(snapshot, api.getLocation?.(), api.normalize);
    const location = [snapshot.city,snapshot.district].filter(Boolean).join(' · ');
    const source = snapshot.source.url ? `<a href="${esc(snapshot.source.url)}" target="_blank" rel="noopener noreferrer">${esc(snapshot.source.label)}</a>` : esc(snapshot.source.label);
    return `<p><strong>${esc(location)}</strong> · ${esc(snapshot.date)} · источник: ${source}</p><p class="hint">Торговых точек — ${snapshot.stores.length} · предложений — ${snapshot.offers.length}. ${freshness}. ${snapshot.example ? 'Пример формата: не участвует в расчёте.' : matches ? 'Снимок подходит для выбранной локации.' : 'Локация отличается: эти цены не участвуют в расчёте для текущего места.'}</p>`;
  }
  const button = (action, text, cls = 'muted-button') => `<button type="button" class="${cls}" data-price-import-action="${action}">${text}</button>`;
  function render(api = {}) {
    const snapshot = getSnapshot();
    return `<section class="panel price-import" data-price-import-panel aria-labelledby="price-import-title"><h1 id="price-import-title">Цены из файла</h1><p class="hint">Загрузи сохранённый снимок цен: например, из своего чека или каталога. Это не онлайн-мониторинг: наличие, акции и сборы доставки могут измениться. Для реальных данных замени значения в примере и установи example: false. Данные сохраняются только в этом браузере, отдельно от встроенной базы и настроек.</p>${snapshot ? `${summary(snapshot,api)}<div class="actions">${button('export-current','Скачать сохранённый JSON')}${button('remove','Удалить снимок')}</div>` : '<p class="hint">Нет загруженного снимка.</p>'}<label>Файл JSON, до 2 МБ<input type="file" accept="application/json,.json" data-price-import-file></label><div class="actions">${button('export-sample','Скачать пример формата')}</div><p class="hint" role="status" data-price-import-status></p><div data-price-import-preview hidden></div></section>`;
  }
  function previewHTML(snapshot, api) {
    const stores = new Map(snapshot.stores.map(store => [store.id,store]));
    const examples = snapshot.offers.slice(0,5).map(offer => `<li>${esc(offer.name)} · ${esc(stores.get(offer.storeId).name)} · ${offer.size} ${esc(offer.unit)} · ${offer.price.toLocaleString('ru-RU')} ₽</li>`).join('');
    return `<h3>Предпросмотр снимка</h3>${summary(snapshot,api)}<ul>${examples}</ul>${snapshot.offers.length > 5 ? '<p class="hint">Показаны первые 5 предложений.</p>' : ''}<p class="hint">${getSnapshot() ? 'Подтверждение заменит ранее загруженный снимок.' : 'Подтверждение сохранит этот снимок.'} Встроенные цены и настройки останутся без изменений.</p><div class="actions">${button('confirm','Подтвердить загрузку','primary')}${button('cancel','Отмена')}</div>`;
  }
  function download(snapshot, name) {
    const readable = JSON.stringify(snapshot,null,2) + '\n';
    const contents = byteLength(readable) <= MAX_BYTES ? readable : JSON.stringify(snapshot);
    const url = window.URL.createObjectURL(new Blob([contents], {type:'application/json;charset=utf-8'}));
    const link = window.document.createElement('a');
    link.href = url;
    link.download = name;
    window.document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  }
  const bindings = new WeakMap();
  function bind(root, api = {}) {
    if (!root || typeof root.addEventListener !== 'function') return;
    if (bindings.has(root)) { bindings.get(root).api = api; return; }
    const state = {api,pending:null,removing:false,token:0};
    bindings.set(root,state);
    const panel = () => root.querySelector('[data-price-import-panel]');
    const status = (view, message) => {const node=view?.querySelector('[data-price-import-status]');if(node)node.textContent=message;};
    const preview = (view, html) => {const node=view?.querySelector('[data-price-import-preview]');if(node){node.innerHTML=html;node.hidden=!html;}};
    const clear = view => {state.pending=null;state.removing=false;state.token++;preview(view,'');const input=view?.querySelector('[data-price-import-file]');if(input)input.value='';};
    async function read(file) {
      if (typeof file.text === 'function') return await file.text();
      return await new Promise((resolve,reject) => {const reader=new window.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsText(file);});
    }
    root.addEventListener('change', async event => {
      if (!event.target.matches?.('[data-price-import-file]')) return;
      const view = panel();
      const file = event.target.files?.[0];
      state.pending=null;state.removing=false;const token=++state.token;preview(view,'');status(view,'');
      if (!file) return;
      try {
        if (file.size > MAX_BYTES) fail('Файл превышает лимит 2 МБ.');
        status(view,'Проверяем формат…');
        const snapshot = parseSnapshot(await read(file));
        if (state.token !== token || panel() !== view) return;
        state.pending={snapshot,view};status(view,'Файл проверен. Проверь данные перед сохранением.');preview(view,previewHTML(snapshot,state.api));
      } catch(error) {
        if (state.token!==token || panel()!==view) return;
        status(view,error.message || 'Не удалось прочитать файл.');
        event.target.value='';
      }
    });
    root.addEventListener('click', event => {
      const control = event.target.closest?.('[data-price-import-action]');
      if (!control) return;
      const view=panel();if(!view)return;
      const action=control.dataset.priceImportAction;
      if (action==='cancel') {clear(view);status(view,'Отменено.');return;}
      if (action==='confirm' && state.pending?.view===view) {
        try {
          window.localStorage.setItem(STORAGE_KEY,JSON.stringify(state.pending.snapshot));
          cachedText=undefined;cachedSnapshot=null;
        } catch {status(view,'Не удалось сохранить снимок: проверь доступность памяти браузера.');return;}
        clear(view);status(view,'Снимок сохранён.');state.api.refresh?.();return;
      }
      if (action==='remove' && getSnapshot()) {
        clear(view);state.removing=view;
        preview(view,`<p>Удалить загруженный снимок цен? Встроенные цены и настройки останутся без изменений.</p><div class="actions">${button('confirm-remove','Подтвердить удаление','primary')}${button('cancel','Отмена')}</div>`);return;
      }
      if (action==='confirm-remove' && state.removing===view) {
        try {window.localStorage.removeItem(STORAGE_KEY);cachedText=undefined;cachedSnapshot=null;}
        catch {status(view,'Не удалось удалить снимок.');return;}
        clear(view);status(view,'Снимок удалён.');state.api.refresh?.();return;
      }
      if (action==='export-sample' || action==='export-current') {
        try {const snapshot=action==='export-current'?getSnapshot():createSample(state.api.getLocation?.());if(snapshot)download(snapshot,action==='export-current'?`prices-${snapshot.date}.json`:'prices-example.json');}
        catch {status(view,'Не удалось скачать JSON в этом браузере.');}
      }
    });
  }
  window.MealPriceImport = Object.freeze({STORAGE_KEY,MAX_BYTES,parseSnapshot,validateSnapshot,getSnapshot,getMatchingSnapshot,getMatchingRows,createSample,render,bind});
})(window);
