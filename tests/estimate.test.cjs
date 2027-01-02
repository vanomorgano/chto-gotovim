const test = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
function setup(t) {
  const read = file => fs.readFileSync(path.resolve(__dirname, '..', file),'utf8');
  const dom = new JSDOM(read('index.html').replace(/<script[^>]*><\/script>/g,''), {
    runScripts:'dangerously', url:'https://example.test/chto-gotovim/'
  });
  t.after(()=>dom.window.close());
  const w=dom.window;
  w.scrollTo=()=>{};
  for (const name of ['catalog','prices','basket','price-import','estimate','app']) {
    const script=w.document.createElement('script');
    script.textContent=read(name+'.js');
    w.document.head.append(script);
  }
  return w;
}

test('photo portion estimates use only declared nutrition and avoid invalid inputs', t=>{
  const w=setup(t), {render}=w.PhotoEstimate;
  const dish=w.MealApp.getRecipe('u-spaghetti-carbonara');
  const text=render(dish,0.5);
  assert.match(render(dish,0.001),/Менее 1 ккал/);
  assert.match(text,/345 ккал/);
  assert.match(text,/Белки 16 г · Жиры 17 г · Углеводы 31 г/);
  assert.match(render(w.MealApp.getRecipe('paprika'),2),/590 ккал/);
  const absent=render(w.MealApp.getRecipes().find(r=>!r.nutrition),1);
  assert.match(absent,/КБЖУ неизвестны/);
  assert.match(absent,/Стоимость неизвестна/);
  for (const n of [0,0.00099,12.1,-1,NaN,Infinity,'2']) assert.doesNotMatch(render(dish,n),/data-photo-estimate/);
});

test('photo prices use the consumed fraction, combine duplicate packs, include home stock and escape source fields',t=>{
  const w=setup(t);
  w.eval(`state.city='Город <img>';state.district='Район';state.home=['a/0','a/1'];
    state.offers=[{key:'a/0',area:areaKey(),shop:0,price:120,size:100,point:'Улица <script>',date:today()}]`);
  const recipe={id:'a',servings:2,ingredients:[['Тест',200,'g','fixed'],['Тест',200,'g','damped']]};
  const text=w.PhotoEstimate.render(recipe,0.25);
  assert.match(text,/data-photo-used>60 ₽/);
  assert.match(text,/data-photo-packs>120 ₽/);
  assert.match(text,/Ручная запись/);
  assert.ok(text.includes(w.eval('today()')));
  assert.match(text,/Город &lt;img&gt;/);
  assert.doesNotMatch(text,/<script>|<img>|Частичный/);
  assert.match(w.PhotoEstimate.render(recipe,1.5),/data-photo-packs>360 ₽/);
  recipe.ingredients.push(['Тест',2,'ml'],['Соль',null,'toTaste']);
  const partial=w.PhotoEstimate.render(recipe,1.5);
  assert.match(partial,/Частичный расчёт/);
  assert.match(partial,/Нет совместимой цены/);
  assert.match(partial,/количество неизвестно/);
  w.eval("state.city='Другое место'");
  assert.doesNotMatch(w.PhotoEstimate.render(recipe,1),/data-photo-packs/);
});

test('photo price uses matching non-example imported data only and warns about stale prices',t=>{
  const w=setup(t);
  const fixture={schemaVersion:1,date:'2020-01-01',city:'Москва',district:'Арбат',source:{label:'Чек'},stores:[{id:'store',name:'Магазин',point:'Арбат'}],offers:[{storeId:'store',name:'Молоко',price:100,size:1000,unit:'мл'}]};
  w.eval("state.city='Москва';state.district='Арбат'");
  const recipe={id:'test',servings:2,ingredients:[['Молоко',0.5,'l']]};
  w.localStorage.setItem(w.MealPriceImport.STORAGE_KEY,JSON.stringify(fixture));
  const text=w.PhotoEstimate.render(recipe,1);
  assert.match(text,/Чек · 2020-01-01 · старше 7 дней/);
  assert.match(text,/data-photo-used>25 ₽/);
  assert.match(text,/data-photo-packs>100 ₽/);
  w.localStorage.setItem(w.MealPriceImport.STORAGE_KEY,JSON.stringify({...fixture,example:true}));
  assert.doesNotMatch(w.PhotoEstimate.render(recipe,1),/data-photo-packs/);
});

test('photo estimate coverage across catalog, with no NaN, false free claims or invented calories',t=>{
  const w=setup(t), recipes=w.MealApp.getRecipes();
  let nutrition=0,partial=0,complete=0;
  for(const recipe of recipes){
    const text=w.PhotoEstimate.render(recipe,1);
    assert.doesNotMatch(text,/NaN|Infinity|undefined|>0 ₽/,recipe.id);
    assert.equal(text.includes('data-photo-nutrition'),!!recipe.nutrition,recipe.id);
    if(text.includes('data-photo-nutrition'))nutrition++;
    if(text.includes('data-photo-used')){
      if(text.includes('Частичный'))partial++;
      else complete++;
    }
  }
  t.diagnostic(JSON.stringify({total:recipes.length,nutrition,partial,complete}));
});

test('pizza uses plain dough salt, not ordinary flour for type 00 or ordinary tomatoes for San Marzano',t=>{
  const w=setup(t), r=w.MealApp.getRecipe('u-pizza-margherita');
  const text=w.PhotoEstimate.render(r,1);
  assert.match(text,/Соль · 3 г/);
  assert.match(text,/Мука типа 00 · 125 г<small class="product-meta">Нет совместимой цены/);
  assert.match(text,/Помидоры сан-марцано · 100 г<small class="product-meta">Нет совместимой цены/);
  assert.match(text,/Частичный расчёт/);
});

test('a ready rice dish from the same shop cannot undercut basic rice; do not turn grams into pieces',t=>{
  const w=setup(t);
  const fixture={schemaVersion:1,date:'2020-01-01',city:'Москва',district:'Арбат',source:{label:'Чек'},stores:[{id:'store',name:'Магазин',point:'Арбат'}],offers:[
    {storeId:'store',name:'Рис с курицей',price:10,size:300,unit:'г'},
    {storeId:'store',name:'Рис',price:160,size:1000,unit:'г'},
    {storeId:'store',name:'Яйцо куриное 10 шт',price:125,size:550,unit:'г'}
  ]};
  w.eval("state.city='Москва';state.district='Арбат'");
  w.localStorage.setItem(w.MealPriceImport.STORAGE_KEY,JSON.stringify(fixture));
  const text=w.PhotoEstimate.render({id:'test',servings:1,ingredients:[['Рис',100,'g'],['Яйцо',2,'piece']]},1);
  assert.match(text,/data-photo-used>16 ₽/);
  assert.match(text,/data-photo-packs>160 ₽/);
  assert.match(text,/Частичный расчёт/);
  assert.doesNotMatch(text,/Рис с курицей/);
});
