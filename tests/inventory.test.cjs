const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = path.join(__dirname, '..', 'inventory.js');
function fixture(storageValue, storageThrows = false) {
  const storage = new Map(storageValue === undefined ? [] : [['meal-inventory-v2', storageValue]]);
  const localStorage = { getItem(key) { if (storageThrows) throw Error('blocked'); return storage.get(key) ?? null; }, setItem(key, value) { if (storageThrows) throw Error('blocked'); storage.set(key, value); } };
  const window = { localStorage };
  vm.runInNewContext(fs.readFileSync(source, 'utf8'), {window, Date, Intl});
  return { inventory: window.MealInventory, storage };
}
const dates = {today:'2027-01-02',future:'2027-01-03',expired:'2027-01-01'};
const create = (inv, name, amount, unit = 'g', expiry = '') => inv.upsert({name,amount,unit,expiry});
const check = (v, expected) => assert.equal(Boolean(v.ok), expected, v.error);
test('adds, persists, edits and deletes validated user inventory without seeded items', () => {
  const {inventory:i,storage} = fixture();
  assert.equal(i.getEntries().length,0);
  const add=create(i,'Молоко',300,'ml');check(add,true);
  assert.equal(JSON.parse(storage.get('meal-inventory-v2')).length,1);
  check(i.upsert({id:add.entry.id,name:'Молоко',amount:450,unit:'ml',expiry:''}),true);
  assert.equal(i.available('молоко','мл',dates.today),450);
  assert.equal(i.remove(add.entry.id).ok,true);assert.equal(i.getEntries().length,0);
  assert.equal(JSON.parse(storage.get('meal-inventory-v2')).length,0);
});
test('rejects invalid quantities, units, dates and missing names', () => {
  const {inventory:i}=fixture();
  for(const amount of [0,-5,Infinity,NaN,'','12foo',null,'0x10']) check(create(i,'Рис',amount),false);
  check(create(i,'',30),false);check(create(i,'Рис',30,'tsp'),false);
  check(create(i,'Рис',30,'g','2027-02-30'),false);
  check(create(i,'Рис',30,'g','2027-1-2'),false);
  assert.equal(i.getEntries().length,0);
});
test('normalizes exact names, handles compatible unit conversions, sums only non-expired amounts', () => {
  const {inventory:i}=fixture();
  check(create(i,'  Свёкла  ',200,'g'),true);
  check(create(i,'свекла',0.2,'kg',dates.future),true);
  check(create(i,'Свекла',100,'g',dates.expired),true);
  check(create(i,'Свекла варёная',999,'g'),true);
  check(create(i,'Свекла',2,'piece'),true);
  assert.equal(i.available('СВЕКЛА','г',dates.today),400);
  assert.equal(i.available('свекла','kg',dates.today),0.4);
  assert.equal(i.available('свекла','шт.',dates.today),2);
  assert.equal(i.available('свекла','мл',dates.today),0);
  assert.equal(i.available('свек','г',dates.today),0);
});
test('restores valid stored entries while dropping corrupt fields/duplicate ids', () => {
  const seeded=[{id:'one',name:'Рис',amount:30,unit:'g',expiry:dates.today},{id:'one',name:'Рис',amount:99,unit:'g',expiry:''},{id:'bad',name:'Рис',amount:-3,unit:'g',expiry:''},{id:'wrong',name:'Рис',amount:3,unit:'g',expiry:'invalid'}];
  const {inventory:i}=fixture(JSON.stringify(seeded));
  assert.equal(i.getEntries().length,1);assert.equal(i.available('Рис','г',dates.today),30);
  const malformed=fixture('{');assert.equal(malformed.inventory.getEntries().length,0);
});
test('storage errors are disclosed and keep the current-tab inventory usable', () => {
  const {inventory:i}=fixture(undefined,true);
  check(create(i,'Рис',50),true);
  assert.equal(i.available('Рис','г',dates.today),50);
  assert.match(i.render({getRecipes:()=>[]}),/сохранение.*недоступно/i);
});
test('expiry labels distinguish past, today, soon, and unspecified without safety promises', () => {
  const {inventory:i}=fixture();
  assert.equal(i.expiryStatus(dates.expired,dates.today),'expired');
  assert.equal(i.expiryStatus(dates.today,dates.today),'today');
  assert.equal(i.expiryStatus('2027-01-05',dates.today),'soon');
  assert.equal(i.expiryStatus('2027-01-06',dates.today),'later');
  assert.equal(i.expiryStatus('',dates.today),'unknown');
  check(create(i,'<img src=x onerror=alert(1)>',50,'g','2026-01-01'),true);
  const html=i.render({getRecipes:()=>[]});assert.match(html,/&lt;img/);assert.doesNotMatch(html,/<img src=x/);assert.match(html,/ист[её]к/i);assert.match(html,/не подтверждает безопасность/i);
});
test('recipe suggestions aggregate repeated ingredient demands and do not claim unknown amounts', () => {
  const {inventory:i}=fixture();check(create(i,'Рис',100,'g',dates.future),true);check(create(i,'Яйцо',2,'piece',dates.expired),true);
  const recipes=[{id:'a',name:'Два риса'},{id:'b',name:'Рис с солью'},{id:'c',name:'Яйцо'},{id:'d',name:'Рис'}];
  const all={a:[{name:'Рис',unit:'г',amount:60},{name:'Рис',unit:'г',amount:60}],b:[{name:'Рис',unit:'г',amount:80},{name:'Соль',unit:'г',amount:null}],c:[{name:'Яйцо',unit:'шт.',amount:1}],d:[{name:'Рис',unit:'г',amount:80}]};
  const api={getRecipes:()=>recipes,getIngredients:(id,portions,opts)=>{assert.equal(opts.includeHome,true);return all[id];},getPortions:()=>2};
  const results=i.suggestRecipes(api,dates.today);assert.ok(results.some(x=>x.id==='d'&&x.complete));assert.ok(results.some(x=>x.id==='b'&&!x.complete));assert.ok(results.some(x=>x.id==='a'&&!x.complete&&x.partial===1));assert.ok(!results.some(x=>x.id==='c'));assert.equal(results[0].id,'d');
});
test('accessible form controls create, edit and remove records through delegated DOM events', () => {
  const {JSDOM}=require('jsdom');
  const d=new JSDOM('<main id="main"></main>',{url:'https://example.test/',runScripts:'outside-only'});
  try {
    const w=d.window; w.eval(fs.readFileSync(source,'utf8')); const i=w.MealInventory;
    const root=w.document.getElementById('main');const api={getRecipes:()=>[],refresh(){root.innerHTML=i.render(api);i.bind(root,api);}};
    api.refresh();i.bind(root,api); // A second bind must not multiply listeners.
    const form=root.querySelector('[data-inventory-form]');
    form.elements.name.value='Йогурт';form.elements.amount.value='250';form.elements.unit.value='g';form.requestSubmit();
    assert.equal(i.getEntries().length,1);assert.match(root.textContent,/Йогурт/);
    root.querySelector('[data-inventory-action="edit"]').click();
    const edit=root.querySelector('[data-inventory-form]');assert.equal(edit.elements.name.value,'Йогурт');edit.elements.amount.value='350';edit.requestSubmit();
    assert.equal(i.available('Йогурт','г'),350);
    root.querySelector('[data-inventory-action="remove"]').click();assert.equal(i.getEntries().length,0);
  }finally{d.window.close();}
});
test('keyboard focus moves to a visible inventory control after each record action', () => {
  const {JSDOM}=require('jsdom'); const dom=new JSDOM('<main></main>',{url:'https://example.test/',runScripts:'outside-only'});
  try {
    const w=dom.window,d=w.document;w.eval(fs.readFileSync(source,'utf8'));const i=w.MealInventory,root=d.querySelector('main');
    const api={getRecipes:()=>[],refresh(){root.innerHTML=i.render(api);i.bind(root,api);}};api.refresh();
    const field=()=>root.querySelector('[data-inventory-form] input[name="name"]');
    const add=root.querySelector('[data-inventory-form]');add.elements.name.value='Рис';add.elements.amount.value='250';add.querySelector('[type=submit]').focus();add.requestSubmit();
    assert.equal(d.activeElement,field(),'after add, focus moves to new product name');
    root.querySelector('[data-inventory-action="edit"]').click();assert.equal(d.activeElement,field(),'after edit, focus moves to selected product name');
    root.querySelector('[data-inventory-action="cancel"]').click();assert.equal(d.activeElement,field(),'after cancel, focus moves to product name');
    root.querySelector('[data-inventory-action="edit"]').click();const edit=root.querySelector('[data-inventory-form]');edit.elements.amount.value='350';edit.requestSubmit();assert.equal(d.activeElement,field(),'after save, focus moves to product name');
    root.querySelector('[data-inventory-action="remove"]').click();assert.equal(d.activeElement,field(),'after remove, focus moves to product name');
  }finally{dom.window.close();}
});
