const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM, VirtualConsole} = require('jsdom');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
function start(hash = '#search', opts = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e));
  const html=read('index.html');
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g,''), {url:'https://example.test/chto-gotovim/'+hash, runScripts:'dangerously', virtualConsole:vc, pretendToBeVisual:true});
  const {window:w}=dom;
  w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
  if(opts.saved) w.localStorage.setItem('meal-preview',JSON.stringify(opts.saved));
  for(const [key,value] of Object.entries(opts.storage||{}))w.localStorage.setItem(key,JSON.stringify(value));
  for(const [,file] of html.matchAll(/<script[^>]+src="([^"]+)"[^>]*><\/script>/g)){
    if(opts.skip===file)continue;
    const script=w.document.createElement('script'); script.textContent=read(file);w.document.head.append(script);
  }
  const d=w.document;
  const q=s=>d.querySelector(s);
  const evalJS=js=>w.eval(js);
  const route=hash=>{w.history.replaceState(null,'',hash);w.dispatchEvent(new w.HashChangeEvent('hashchange'));};
  const submit=(sel, values={})=>{const f=q(sel);for(const [k,v] of Object.entries(values))f.elements[k].value=String(v);f.requestSubmit();};
  return {dom,w,d,q,evalJS,route,submit,errors,close(){dom.window.close();}};
}
function using(fn, hash, opts){const app=start(hash,opts);try{fn(app);assert.deepEqual(app.errors,[]);} finally{app.close();}}

test('all primary pages render with h1 and correct active navigation',()=>using(({route,q})=>{
  for(const page of ['search','wellness','favorites','home','prices']){route('#'+page);assert.ok(q('main h1'),page);assert.equal(q('nav [aria-current="page"]').dataset.nav,page);}
  route('#invalid');assert.equal(q('nav [aria-current="page"]').dataset.nav,'search');
}));
test('budget-only search must not bypass budget',()=>using(({submit,q,d})=>{
  submit('#search-form',{query:'',budget:1,portions:2});assert.equal(d.querySelectorAll('.card').length,0); assert.match(q('#results').textContent,/Нет рецептов/);
}));
test('non-submit search controls preserve form draft',()=>using(({submit,q})=>{
  submit('#search-form',{query:'картофель'});const f=q('#search-form');f.elements.query.value='черновик';f.elements.portions.value='7';f.elements.budget.value='123';q('[data-with-photo]').click();assert.equal(q('#search-form').elements.query.value,'черновик');assert.equal(q('#search-form').elements.portions.value,'7');assert.equal(q('#search-form').elements.budget.value,'123');
}));
test('declension of картофель preserves results',()=>using(({evalJS})=>{assert.equal(evalJS('searchWorld("картофелем").length'),evalJS('searchWorld("картофель").length'));}));
test('catalog recipe displays available per-serving nutrition',()=>using(({q})=>{assert.match(q('main').textContent,/690 ккал/);assert.match(q('main').textContent,/32 г белка/);},'#recipe/u-spaghetti-carbonara'));
test('navigation and search put keyboard focus on heading',()=>using(({route,submit,q,d})=>{route('#home');assert.equal(d.activeElement,q('main h1'));route('#search');submit('#search-form',{query:'картофель'});assert.equal(d.activeElement,q('#results-title'));}));
test('price pagination advances and preserves focus and status node',()=>using(({q,d})=>{const status=q('[role=status]');assert.ok(status);const before=d.querySelectorAll('.price-list li').length;q('[data-next-prices]').click();assert.ok(d.querySelectorAll('.price-list li').length>before);assert.equal(q('[role=status]'),status);assert.notEqual(d.activeElement,d.body);},'#prices'));
test('price catalog clearly identifies snapshot when outside matching location',()=>using(({q})=>{assert.match(q('main').textContent,/снимок|архив/i);assert.match(q('main').textContent,/не .*(?:текущ|выбран|рядом)/i);},'#prices',{saved:{city:'Москва',district:'Арбат'}}));
test('missing catalog data degrades without blank application',()=>using(({q})=>{assert.ok(q('main h1'));assert.match(q('footer').textContent,/каталог.*недоступ/i);},'#search',{skip:'catalog.js'}));
test('missing price data degrades without blank application',()=>using(({q})=>{assert.ok(q('main h1'));assert.match(q('footer').textContent,/цен.*недоступ/i);},'#search',{skip:'prices.js'}));
test('budget filter keeps only complete affordable baskets, not arbitrary suggestions',()=>using(({submit,evalJS,d})=>{submit('#search-form',{query:'',budget:800,portions:2});const ids=[...d.querySelectorAll('.card')].map(card=>card.getAttribute('href').split('/')[1]);assert.ok(ids.length > 0);for(const id of ids) assert.ok(evalJS(`(() => {const recipe=worldById.get(${JSON.stringify(id)}) || recipes.find(r=>r.id===${JSON.stringify(id)});return !shoppingItems(recipe).length || priceBaskets(recipe).some(b=>b.total<=800);})()`), id);}));
test('pantry starts empty; shared staples work in curated and imported recipes',()=>using(({q,evalJS,route})=>{assert.equal(evalJS('state.home.length'),0);route('#home');q('[data-home="salt"]').click();assert.equal(evalJS('state.home.includes("salt")'),true);assert.equal(evalJS('shoppingItems(recipes[0]).some(item=>item.key==="salt")'),false);const id=evalJS('catalogData.find(r=>r.ingredients.some(i=>Array.isArray(i)&&i[0]==="Соль")).id');route('#recipe/'+id);assert.ok(q('[data-home="salt"]').checked);assert.equal(evalJS(`shoppingItems(worldById.get(${JSON.stringify(id)})).some(item=>item.name==="Соль")`),false);q('[data-home="salt"]').click();assert.equal(evalJS('state.home.includes("salt")'),false);}));
test('previous recipe-level pantry marks stay compatible',()=>using(({q,evalJS})=>{const checkbox=q('[data-home="garlic"][data-legacy-home="u-shakshuka/3"]');assert.ok(checkbox.checked);assert.equal(evalJS('shoppingItems(worldById.get("u-shakshuka")).some(item=>item.key==="u-shakshuka/3")'),false);checkbox.click();assert.equal(evalJS('state.home.includes("u-shakshuka/3")'),false);},'#recipe/u-shakshuka',{saved:{home:['u-shakshuka/3']}}));
test('package count handles floating point noise and real excess',()=>using(({evalJS})=>{assert.equal(evalJS('packCount(0.1*3,0.3)'),1);assert.equal(evalJS('packCount(0.30001,0.3)'),2);}));
test('automatic offers convert only metric spoon volumes, never weight density',()=>using(({evalJS})=>{const oil=evalJS('deliveryOffers([{key:"test",name:"Растительное масло",unit:"ст. л.",amount:2}])');assert.ok(oil.length>0);for(const offer of oil){assert.equal(offer.packageUnit,'мл');assert.ok(Math.abs(offer.size*15-offer.packageSize)<1e-8);assert.equal(offer.total,offer.price);}assert.equal(evalJS('deliveryOffers([{key:"test",name:"Соль",unit:"ч. л.",amount:2}]).length'),0);}));
test('quantity-incompatible products and unknown quantity cannot create full basket',()=>using(({evalJS,q})=>{assert.equal(evalJS('priceBaskets(worldById.get("u-spaghetti-carbonara")).length'),0);assert.match(q('main').textContent,/Полная стоимость пока неизвестна/);assert.match(q('main').textContent,/не входят в сумму/);},'#recipe/u-spaghetti-carbonara'));
test('offers do not pretend stored prices belong to other cities',()=>using(({q,evalJS})=>{assert.equal(evalJS('deliveryOffers(shoppingItems(recipes[0])).length'),0);assert.match(q('main').textContent,/не к выбранному месту/);},'#recipe/paprika',{saved:{city:'Москва',district:'Арбат'}}));
test('recipe favorites persist and cooking routes clamp invalid step indices',()=>using(({q,evalJS,route})=>{q('[data-favorite]').click();assert.equal(evalJS('state.favorites.includes("paprika")'),true);route('#favorites');assert.ok(q('a[href="#recipe/paprika"]'));route('#cook/paprika/999');assert.match(q('main').textContent,/Шаг 3 из 3/);route('#cook/paprika/0');assert.match(q('main').textContent,/Шаг 1 из 3/);},'#recipe/paprika'));
test('source and image URL validation rejects non-HTTPS schemes',()=>using(({evalJS})=>{assert.equal(evalJS('safeExternalUrl("javascript:alert(1)")'),'');assert.equal(evalJS('safeExternalUrl("https://example.test/a")'),'https://example.test/a');}));
test('return to ideas clears search and active budget',()=>using(({submit,q,d})=>{submit('#search-form',{query:'',budget:1});q('[data-reset-search]').click();assert.equal(q('#search-form').elements.budget.value,'');assert.equal(q('#search-form').elements.query.value,'');assert.ok(q('[data-shuffle]'));assert.ok(d.querySelectorAll('.card').length>0);}));
test('long waiting stages accompany advertised time in recipe view',()=>using(({q})=>{assert.match(q('main').textContent,/20 мин по источнику/);assert.match(q('main').textContent,/48 ч в холодильнике/);},'#recipe/u-gravlaks'));
test('new workspace routes render real accessible modules',()=>using(({route,q})=>{for(const page of ['plan','basket','inventory','price-import']){route('#'+page);assert.ok(q('main h1'),page);assert.equal(q('nav [aria-current="page"]').dataset.nav,page);}}));
test('explicit portions and includeHome API do not mutate global serving state',()=>using(({evalJS})=>{assert.equal(evalJS('MealApp.getIngredients("paprika",4,{includeHome:true}).find(i=>i.key==="chicken").amount'),800);assert.equal(evalJS('MealApp.getPortions()'),2);}));

const importedFixture={schemaVersion:1,date:'2026-12-30',city:'Москва',district:'Арбат',source:{label:'Проверочный снимок'},stores:[{id:'sample-shop',name:'Тестовый магазин',point:'Тестовый адрес'}],offers:[{storeId:'sample-shop',category:'Продукты',name:'Филе куриной грудки',price:100,size:500,unit:'г'}]};
test('recipe add-to-plan preselects it and weekly basket aggregates actual portions',()=>using(({route,q,submit,evalJS})=>{
  assert.ok(q('a[href="#plan/paprika"]'));route('#plan/paprika');assert.equal(q('#planner-form').elements.recipeId.value,'paprika');
  submit('#planner-form',{day:0,slot:'dinner',recipeId:'paprika',portions:4});
  assert.equal(evalJS('MealPlanner.getEntries()[0].portions'),4);route('#basket');assert.match(q('main').textContent,/Филе куриной грудки/);assert.match(q('main').textContent,/800 г/);
},'#recipe/paprika'));
test('weekly basket subtracts quantity from real inventory only once',()=>using(({route,q,submit,evalJS})=>{
  route('#plan/paprika');submit('#planner-form',{day:0,slot:'dinner',recipeId:'paprika',portions:4});route('#inventory');
  submit('[data-inventory-form]',{name:'Филе куриной грудки',amount:300,unit:'g',expiry:''});route('#basket');assert.match(q('main').textContent,/500 г · дома 300 г/);
}));
test('matching imported local prices override unrelated archived rows and preserve store name',()=>using(({route,q,evalJS})=>{
  const offers=evalJS('MealApp.getOffers(MealApp.getIngredients("paprika",2,{includeHome:true}))');assert.ok(offers.length);assert.equal(offers[0].shopName,'Тестовый магазин');assert.equal(offers[0].price,100);assert.equal(offers[0].snapshotDate,'2026-12-30');assert.ok(offers.every(x=>x.shopName==='Тестовый магазин'));
  route('#prices');assert.match(q('main').textContent,/Москва/);assert.match(q('main').textContent,/Проверочный снимок/);assert.match(q('main').textContent,/Тестовый магазин/);route('#recipe/paprika');assert.match(q('main').textContent,/Тестовый магазин/);
},'#search',{saved:{city:'Москва',district:'Арбат'},storage:{'chto-gotovim-price-import-v1':importedFixture}}));
test('personal filter and step timer are wired into real search/cook routes',()=>using(({route,q,submit,evalJS})=>{
  submit('[data-meal-filters]',{maxTime:10});assert.equal(evalJS('MealCooking.getFilters().maxTime'),10);assert.ok(q('#results-title'));
  route('#cook/u-spaghetti-carbonara/1');assert.ok(q('[data-meal-timer]'));q('[data-timer-action="start"]').click();assert.match(q('[data-timer-status]').textContent,/работает/);route('#search');assert.ok(!q('[data-meal-timer]'));
}));
test('unknown prototype hash does not enter a fake module route',()=>using(({q})=>{assert.match(q('main h1').textContent,/Что готовим/);assert.equal(q('nav [aria-current="page"]').dataset.nav,'search');},'#constructor'));
test('service worker precaches all actual entry scripts',()=>{const html=read('index.html'),sw=read('sw.js');for(const [,file] of html.matchAll(/<script[^>]+src="([^"]+)"[^>]*><\/script>/g))assert.ok(sw.includes("'./"+file+"'"),file);});
test('corrupt saved manual offer is ignored without blanking recipe',()=>using(({q,evalJS})=>{assert.equal(evalJS('state.offers.length'),0);assert.ok(q('main h1'));},'#recipe/paprika',{saved:{offers:[{key:'chicken',shop:0,price:100,size:500,area:'["химки","ивакино"]',date:new Date().toLocaleDateString('sv-SE'),point:{toString:null,valueOf:null}}]}}));

test('opening planned recipe keeps its selected serving count and return route',()=>using(({route,q,submit})=>{route('#plan/paprika');submit('#planner-form',{day:0,slot:'dinner',recipeId:'paprika',portions:4});q('a[href="#recipe/paprika"]').click();route('#recipe/paprika');assert.equal(q('#recipe-form').elements.portions.value,'4');assert.match(q('main').textContent,/800 г/);assert.equal(q('main .back').getAttribute('href'),'#plan');route('#cook/paprika/1');assert.match(q('main').textContent,/800 г/);route('#plan');assert.equal(q('#planner-form').elements.portions.value,'2');}));

test('tiny portions and imported package sizes remain visible',()=>using(({evalJS})=>{
 assert.equal(evalJS('fraction.format(0.001)'),'0,001');
 assert.equal(evalJS('fraction.format(0.000001)'),'0,000001');
}));
test('corrupt offers and out-of-range saved preferences are ignored',()=>using(({evalJS})=>{
 assert.equal(evalJS('state.offers.length'),0);
 assert.equal(evalJS('state.budget'),0);
 assert.equal(evalJS('state.city'),'Химки');
},'#search',{saved:{city:{},budget:1e20,offers:[{key:'x',shop:0,point:'x',area:'x',date:'2026-12-30',price:0.001,size:1}]}}));
test('identical rows share packs, different units stay separate',()=>using(({evalJS})=>{
 const total=evalJS(`(()=>{
 const r={id:'dup',servings:2,ingredients:[['Тест',40,'g'],['Тест',60,'g'],['Тест',1,'ml']]};
 state.offers=[0,2].map(i=>({key:'dup/'+i,shop:0,area:areaKey(),date:today(),price:10,size:100,point:'x'}));
 return priceBaskets(r)[0]?.total;
 })()`);
 assert.equal(total,20);
}));
test('overnight steps are not advertised as quick meals',()=>using(({evalJS,q})=>{
 assert.match(q('main').textContent,/следующего дня/);
 assert.equal(evalJS("MealCooking.setFilters({maxTime:60}); MealCooking.filterRecipes([getRecipe('u-roesti')],MealApp).length"),0);
},'#recipe/u-roesti'));
test('overnight preparation does not suggest a short countdown',()=>using(({q})=>{
 assert.match(q('main').textContent,/следующего дня/);
 assert.match(q('[data-meal-timer]').textContent,/вручную/);
},'#cook/u-roesti/1'));

test('photo route supports manual USDA weight, prepared pack cost and location invalidation',()=>using(({q,w,evalJS})=>{
 const fill=(s,x)=>{q(s).value=x;q(s).dispatchEvent(new w.Event('input',{bubbles:true}));};
 assert.equal(q('[data-camera]').getAttribute('capture'),'environment');
 fill('[data-query]','пицца');
 q('[data-ref=pizza]').click();
 fill('[name=weight]',125);
 assert.match(q('[data-photo-nutrition]').textContent,/332,5 ккал/);
 assert.match(q('[data-output]').textContent,/Стоимость неизвестна/);
 fill('[name=packWeight]',100);fill('[name=packPrice]',80);
 assert.match(q('[data-prepared-cost]').textContent,/100/);
 assert.match(q('[data-prepared-packs]').textContent,/160/);
 fill('[name=packPrice]','0.001');assert.equal(q('[data-prepared-cost]'),null);
 fill('[name=packPrice]',80);
 evalJS("state.city='Казань';render(false)");
 assert.equal(q('[name=packPrice]').value,'');
 assert.equal(q('[data-prepared-cost]'),null);
 assert.equal(q('[name=weight]').value,'125');
 fill('[name=weight]',0);assert.equal(q('[data-photo-nutrition]'),null);
},'#photo'));

test('photo weight conversion requires both measurements, retains drafts and transfers integer servings',()=>using(({q,w,evalJS,route})=>{
 const fill=(s,x)=>{q(s).value=x;q(s).dispatchEvent(new w.Event('input',{bubbles:true}));};
 fill('[data-query]','маргарита');
 q('[data-pick=u-pizza-margherita]').click();
 q('[data-mode=grams]').click();
 fill('[name=weight]',150);
 assert.equal(q('[data-photo-estimate]'),null);
 q('[data-mode=servings]').click();q('[data-mode=grams]').click();
 assert.equal(q('[name=weight]').value,'150');
 fill('[name=per]',300);
 assert.match(q('[data-photo-estimate]').textContent,/0,5 порц/);
 assert.match(q('[data-output]').textContent,/только целые/);
 fill('[name=per]',1);
 assert.equal(q('[data-photo-estimate]'),null);
 fill('[name=per]',50);
 const a=q('[data-photo-portions]');
 assert.equal(a.dataset.photoPortions,'3');
 a.addEventListener('click',e=>e.preventDefault());a.click();route(a.hash);
 assert.equal(evalJS('state.portions'),3);
 assert.match(q('main').textContent,/Порции из расчёта/);
 route('#photo');assert.equal(evalJS('state.portions'),2);
 assert.equal(q('[name=weight]').value,'150');
},'#photo'));

test('photo manual search available without worker, ignores markup and clears preview on exit',()=>using(({q,w,route})=>{
 q('[data-query]').value='<svg onload=alert(1)>';
 q('[data-query]').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(q('[data-search-results] svg'),null);
 const canvas=q('canvas');canvas.width=123;canvas.hidden=false;
 w.dispatchEvent(new w.Event('pagehide'));
 assert.equal(canvas.width,0);assert.ok(canvas.hidden);
 canvas.width=321;route('#search');assert.equal(canvas.width,0);
},'#photo',{skip:'inference.js'}));
