const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createMealCooking, suggestedMinutes, formatDuration, normalizeFilters, recipeMatches} = require('../cooking.js');

function memoryStorage() {
  const map = new Map();
  return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value)};
}

test('timer follows its end timestamp, survives reload and signals completion', () => {
  const storage = memoryStorage(); let now = 100000;
  let app = createMealCooking({storage, now: () => now});
  app.updateTimer('r', 0, 'start', 2);
  now += 45000;
  assert.equal(app.getTimer('r', 0, 5).remainingMs, 75000);
  app = createMealCooking({storage, now: () => now});
  assert.equal(app.getTimer('r', 0, 5).remainingMs, 75000);
  now += 90000;
  assert.equal(app.getTimer('r', 0, 5).mode, 'done');
  assert.equal(app.getTimer('r', 0, 5).remainingMs, 0);
  assert.equal(app.getTimer('r', 1, 5).mode, 'idle');
});

test('pause freezes, resume uses saved remainder, reset and restart respect manual duration', () => {
  const storage = memoryStorage(); let now = 100000;
  let app = createMealCooking({storage, now: () => now});
  app.updateTimer('r', 0, 'start', 2); now += 32000;
  app.updateTimer('r', 0, 'pause'); now += 500000;
  assert.equal(app.getTimer('r', 0, 4).remainingMs, 88000);
  app = createMealCooking({storage, now: () => now});
  assert.equal(app.getTimer('r', 0).mode, 'paused');
  app.updateTimer('r', 0, 'start', 9); now += 8000;
  assert.equal(app.getTimer('r', 0).remainingMs, 80000);
  app.updateTimer('r', 0, 'reset', 3);
  assert.equal(app.getTimer('r', 0).remainingMs, 180000);
  assert.equal(app.getTimer('r', 0).mode, 'idle');
  app.updateTimer('r', 0, 'start', 1); now += 60001;
  assert.equal(app.getTimer('r', 0).mode, 'done');
  app.updateTimer('r', 0, 'start', 1);
  assert.equal(app.getTimer('r', 0).remainingMs, 60000);
});

test('invalid timer inputs and unreadable storage do not crash or start timers', () => {
  let app = createMealCooking({storage: {getItem: () => '{', setItem: () => { throw Error('unavailable'); }}});
  for (const bad of [0, -1, 361, Infinity, 'x', 1.1]) {
    assert.equal(app.updateTimer('r', 0, 'start', bad).mode, 'idle');
  }
  assert.equal(app.updateTimer('r', 0, 'start', 5).mode, 'running');
  assert.equal(app.getTimer('r', 0).mode, 'running');
  assert.equal(suggestedMinutes({steps:[['step', 8]]}, 0), 8);
  assert.equal(suggestedMinutes({steps:[['step','Приготовь 8 минут']]}, 0), null);
  assert.equal(formatDuration(61001), '01:02');
  assert.equal(formatDuration(3600000), '1:00:00');
});

test('personal filters only use reported values and restrict explicit ingredient terms', () => {
  const f = normalizeFilters({maxTime:'35',minProtein:'20',maxCalories:'500',exclude:'лук, мёд; рис'});
  const good = {time:30,nutrition:{protein:30,calories:400},ingredients:[['куриная грудка',200,'g'],['ирис',10,'g']]};
  assert.equal(recipeMatches(good,f),true);
  assert.equal(recipeMatches({...good,time:undefined},f),false);
  assert.equal(recipeMatches({...good,nutrition:undefined},f),false);
  assert.equal(recipeMatches({...good,nutrition:{protein:30,calories:null}},f),false);
  assert.equal(recipeMatches({...good,nutrition:'≈ 480 ккал · 46 г белка · 9 г жиров'},f),true);
  assert.equal(recipeMatches({...good,ingredients:[['репчатый лук',100,'g']]},f),false);
  assert.equal(recipeMatches({...good,ingredients:['2 ложки мёд']},f),false);
  assert.equal(recipeMatches({...good,ingredients:[]},f),false);
  assert.equal(recipeMatches({id:'missing'},normalizeFilters({})),true);
});

test('filter state persists, works with curated ingredient adapters and clears', () => {
  const storage = memoryStorage();
  let app = createMealCooking({storage});
  app.setFilters({exclude:'чеснок',maxTime:60});
  const api = {getPortions:()=>2,getIngredients:id=>[{name:id==='no'?'чеснок':'куриное филе'}]};
  const recipes = [{id:'yes',time:20},{id:'no',time:20},{id:'unknown'}];
  assert.deepEqual(app.filterRecipes(recipes,api).map(r=>r.id),['yes']);
  app = createMealCooking({storage});
  assert.equal(app.hasActiveFilters(),true);
  assert.deepEqual(app.filterRecipes(recipes,api).map(r=>r.id),['yes']);
  app.setFilters({});
  assert.equal(app.hasActiveFilters(),false);
  assert.deepEqual(app.filterRecipes(recipes,api),recipes);
});

test('rendered timer and filter forms have labeled controls and make no background notification promise', () => {
  const app = createMealCooking({storage:memoryStorage()});
  const timer = app.renderTimer({}, {id:'r',steps:[['Step',3]]},0);
  assert.match(timer, /data-meal-timer/);
  assert.match(timer, /value="3"/);
  assert.match(timer, /aria-live="off"/);
  assert.match(timer, /role="status"/);
  assert.match(timer, /фоновые уведомления не поддерживаются/i);
  const filters = app.renderFilters({});
  assert.match(filters,/data-meal-filters/);
  assert.match(filters,/не гарантируют отсутствие аллергенов/i);
  assert.match(filters,/неизвестными значениями/i);
});

test('timer UI updates on button clicks and cancels ticking when leaving the cook route', () => {
  const {JSDOM}=require('jsdom'); const dom=new JSDOM('<main></main>'); const root=dom.window.document.querySelector('main');
  let tick=null, now=100000, scheduled=0, cancelled=0;
  const app=createMealCooking({storage:memoryStorage(),now:()=>now,schedule:fn=>{tick=fn;return ++scheduled;},cancel:()=>{cancelled++;tick=null;}});
  try {
    root.innerHTML=app.renderTimer({},{id:'r',steps:[['step',2]]},0);app.bindTimer(root,{});
    const q=s=>root.querySelector(s);
    q('[data-timer-minutes]').value='1';q('[data-timer-minutes]').dispatchEvent(new dom.window.Event('input',{bubbles:true}));
    assert.equal(q('[data-timer-count]').textContent,'01:00');
    q('[data-timer-action="start"]').click(); assert.equal(q('[data-timer-action="start"]').disabled,true);
    now+=23000;tick();assert.equal(q('[data-timer-count]').textContent,'00:37');
    q('[data-timer-action="pause"]').click();now+=300000;tick();assert.equal(q('[data-timer-count]').textContent,'00:37');
    q('[data-timer-action="start"]').click();assert.equal(q('[data-timer-status]').textContent,'Таймер работает.');
    root.innerHTML='';app.bindTimer(root,{});assert.equal(cancelled,1);assert.equal(tick,null);
    now+=38000;root.innerHTML=app.renderTimer({},{id:'r',steps:[['step',2]]},0);app.bindTimer(root,{});
    assert.equal(q('[data-timer-count]').textContent,'00:00');assert.match(q('[data-timer-status]').textContent,/завершён/i);
    q('[data-timer-minutes]').value='3';q('[data-timer-action="reset"]').click();assert.equal(q('[data-timer-count]').textContent,'03:00');
  } finally {root.innerHTML='';app.bindTimer(root,{});dom.window.close();}
});

test('personal filter form isolates submit events, rerenders and keeps keyboard focus', () => {
  const {JSDOM}=require('jsdom'); const dom=new JSDOM('<main></main>'); const root=dom.window.document.querySelector('main');
  let bubbled=0, refreshed=0;
  const app=createMealCooking({storage:memoryStorage()});
  const api={refresh:()=>{refreshed++;render();}};
  function render(){root.innerHTML=app.renderFilters(api);app.bindFilters(root,api);}
  root.addEventListener('submit',()=>bubbled++);
  try {
    render();let form=root.querySelector('form');form.elements.maxTime.value='30';form.elements.exclude.value='лук';form.requestSubmit();
    assert.equal(refreshed,1);assert.equal(bubbled,0);assert.equal(app.getFilters().maxTime,30);
    assert.equal(dom.window.document.activeElement,root.querySelector('button[type="submit"]'));
    root.querySelector('[data-reset-meal-filters]').click();assert.equal(app.hasActiveFilters(),false);assert.equal(refreshed,2);
  } finally {dom.window.close();}
});

test('maximum time excludes explicitly stated extra waiting or a longer timed step', () => {
  const filter=normalizeFilters({maxTime:35});
  assert.equal(recipeMatches({time:20,waiting:'выдержка 48 ч в холодильнике',steps:[['Подготовка',5]]},filter),false);
  assert.equal(recipeMatches({time:20,steps:[['Подготовка',5],['Выдержка',2880]]},filter),false);
  assert.equal(recipeMatches({time:30,steps:[['Шаг',15],['Шаг',8]]},filter),true);
  assert.equal(recipeMatches({time:20,waiting:'маринование на ночь',nutrition:{protein:45}},normalizeFilters({minProtein:20})),true);
});
