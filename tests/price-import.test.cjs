const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, '..', 'price-import.js');
const location = {city:'Химки',district:'Ивакино'};
const today = new Date().toISOString().slice(0,10);
const sample = () => ({schemaVersion:1,date:'2025-01-01',...location,source:{label:'Чек',url:'https://example.test/receipt'},stores:[{id:'mag',name:'Магнит',point:'Ивакино, 1'},{id:'local',name:'Локальный магазин',point:'Ивакино, 2'}],offers:[{storeId:'mag',name:'Молоко',category:'Продукты',price:99.99,size:900,unit:'мл'},{storeId:'local',name:'Картофель',price:55,size:1000,unit:'г'}]});
function fixture(){
  const values = new Map([['meal-preview','original-preferences']]);
  const window = {localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}};
  vm.runInNewContext(fs.readFileSync(source,'utf8'),{window,URL,TextEncoder,Date,console});
  return {module:window.MealPriceImport,values};
}
function plain(value){return JSON.parse(JSON.stringify(value));}

test('valid snapshot preserves provenance, dynamic stores and normalized matching rows',()=>{
  const {module:m,values}=fixture();const s=m.parseSnapshot(JSON.stringify(sample()));
  values.set(m.STORAGE_KEY,JSON.stringify(s));
  const rows=plain(m.getMatchingRows(location));
  assert.equal(rows.length,2);assert.equal(rows[0].shop,0);assert.equal(rows[1].shop,null);assert.equal(rows[1].shopName,'Локальный магазин');
  assert.equal(rows[0].pointId,'import:mag');assert.equal(rows[0].size,900);assert.equal(rows[0].snapshotDate,'2025-01-01');assert.equal(rows[0].sourceLabel,'Чек');assert.equal(rows[0].sourceUrl,'https://example.test/receipt');assert.equal(rows[0].imported,true);
  assert.equal(m.getMatchingRows({city:'   ХИМКИ ',district:'Ивакино'}).length,2);
  assert.equal(m.getMatchingRows({city:'Москва',district:'Ивакино'}).length,0);
});
test('rejects invalid date, unit, price, old price, foreign point, duplicates, unsafe URL and hostile keys',()=>{
  const {module:m}=fixture();const mutations=[s=>s.date='2025-02-31',s=>s.date='9999-12-31',s=>s.offers[0].unit='кг',s=>s.offers[0].price=0,s=>s.offers[0].price='99',s=>s.offers[0].oldPrice=1,s=>s.offers[0].storeId='missing',s=>s.stores[1].id='mag',s=>s.source.url='javascript:alert(1)',s=>s.source.url='https://user:pass@example.test',s=>Object.defineProperty(s,'__proto__',{value:{polluted:true},enumerable:true}),s=>s.offers[0].constructor='bad'];
  for(const mutate of mutations){const s=sample();mutate(s);assert.throws(()=>m.parseSnapshot(JSON.stringify(s)));}
  assert.throws(()=>m.parseSnapshot(' '.repeat(2_000_001)));
  assert.throws(()=>m.parseSnapshot('{"schemaVersion":1}'));
  assert.equal(Object.prototype.polluted,undefined);
});
test('corrupt persisted data is ignored and sample export is valid and marked illustrative',()=>{
  const {module:m,values}=fixture();values.set(m.STORAGE_KEY,'{"bad":true}');
  assert.equal(m.getSnapshot(),null);
  const ex=m.parseSnapshot(JSON.stringify(m.createSample(location)));assert.match(ex.source.label,/пример/i);assert.equal(ex.city,location.city);assert.ok(ex.offers.length);
});
test('renders stale and wrong-location warnings; hostile labels are escaped',()=>{
  const {module:m,values}=fixture();const s=sample();s.source.label='<img src=x onerror=alert(1)>';values.set(m.STORAGE_KEY,JSON.stringify(s));
  const html=m.render({getLocation:()=>({city:'Москва',district:''})});
  assert.match(html,/старше 7 дней/);assert.match(html,/не участвуют/);assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img src=x/);
});
function panelFixture(){
  const preview={innerHTML:'',hidden:true};const status={textContent:''};const input={files:[],value:'',matches:sel=>sel==='[data-price-import-file]'};
  const panel={querySelector:s=>s==='[data-price-import-preview]'?preview:s==='[data-price-import-status]'?status:s==='[data-price-import-file]'?input:null};
  const listeners={};const root={querySelector:s=>s==='[data-price-import-panel]'?panel:null,addEventListener:(name,fn)=>listeners[name]=fn};
  return {root,preview,status,input,async select(s){input.files=[{size:JSON.stringify(s).length,text:async()=>JSON.stringify(s)}];await listeners.change({target:input});},click(action){return listeners.click({target:{closest:()=>({dataset:{priceImportAction:action}})}});}};
}
test('preview never mutates snapshot or preferences; replacing and removing require separate confirmation',async()=>{
  const {module:m,values}=fixture();const ui=panelFixture();let refresh=0;const api={getLocation:()=>location,refresh:()=>refresh++};m.bind(ui.root,api);
  const first=sample();await ui.select(first);assert.equal(m.getSnapshot(),null);assert.match(ui.preview.innerHTML,/Подтвердить/);ui.click('confirm');assert.equal(m.getSnapshot().source.label,'Чек');assert.equal(refresh,1);
  const second=sample();second.source.label='Новый чек';await ui.select(second);assert.equal(m.getSnapshot().source.label,'Чек');ui.click('cancel');assert.equal(m.getSnapshot().source.label,'Чек');await ui.select(second);ui.click('confirm');assert.equal(m.getSnapshot().source.label,'Новый чек');
  ui.click('remove');assert.equal(m.getSnapshot().source.label,'Новый чек');ui.click('cancel');assert.ok(m.getSnapshot());ui.click('remove');ui.click('confirm-remove');assert.equal(m.getSnapshot(),null);assert.equal(values.get('meal-preview'),'original-preferences');assert.equal(refresh,3);
});

test('illustrative sample must never be treated as an actual local price snapshot',()=>{
  const {module:m,values}=fixture();const s=m.createSample(location);
  assert.equal(s.example,true);values.set(m.STORAGE_KEY,JSON.stringify(s));
  assert.equal(m.getMatchingSnapshot(location),null);assert.equal(m.getMatchingRows(location).length,0);
  assert.match(m.render({getLocation:()=>location}),/не участвует в расчёте/);
});
test('price smaller than one kopeck is not an admissible positive price',()=>{
  const {module:m}=fixture();const s=sample();s.offers[0].price=0.00000000001;
  assert.throws(()=>m.parseSnapshot(JSON.stringify(s)));
});

test('rejects empty or punctuation-only location/point/product names and unusable HTTPS hostname',()=>{
  const {module:m}=fixture();const mutations=[s=>s.city='---',s=>s.district='...',s=>s.stores[0].point='---',s=>s.stores[0].name='...',s=>s.offers[0].name='---',s=>s.source.url='https://.',s=>s.source.url='https://'];
  for(const mutate of mutations){const s=sample();mutate(s);assert.throws(()=>m.parseSnapshot(JSON.stringify(s)));}
});
