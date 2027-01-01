/* Weekly meal plan. Uses actual catalog entries; no estimated prices or nutrition. */
(() => {
  'use strict';
  const STORAGE_KEY = 'meal-planner-v1';
  const DAYS = ['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
  const SLOTS = [['breakfast','Завтрак'], ['lunch','Обед'], ['dinner','Ужин']];
  const slotNames = new Map(SLOTS);
  let api = null;
  let storageBlocked = false;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const validPortions = n => Number.isInteger(n) && n >= 1 && n <= 12;
  const validSlot = (day, slot) => Number.isInteger(day) && day >= 0 && day < DAYS.length && slotNames.has(slot);
  const slotKey = (day, slot) => day + '/' + slot;
  let plan = new Map();
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) for (const row of saved) {
      if (row && validSlot(row.day, row.slot) && typeof row.recipeId === 'string' && validPortions(row.portions)) {
        plan.set(slotKey(row.day,row.slot),{recipeId:row.recipeId,portions:row.portions,day:row.day,slot:row.slot});
      }
    }
  } catch (error) {
    storageBlocked=error?.name!=='SyntaxError';
  }

  function configure(nextApi) { if (nextApi) api=nextApi; }
  function lookup(id) { return api?.getRecipe(id) || null; }
  function entries() {
    return DAYS.flatMap((_,day) => SLOTS.flatMap(([slot]) => {
      const row = plan.get(slotKey(day,slot));
      return row && (!api || lookup(row.recipeId)) ? [{...row}] : [];
    }));
  }
  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY,JSON.stringify(entries()));
      storageBlocked=false;
    } catch { storageBlocked=true; }
  }
  function setEntry(day,slot,recipeId,portions) {
    if (!validSlot(day,slot) || !validPortions(portions) || typeof recipeId !== 'string' || !lookup(recipeId)) return false;
    plan.set(slotKey(day,slot),{recipeId,portions,day,slot});
    save();
    return true;
  }
  function removeEntry(day,slot) {
    if (!validSlot(day,slot) || !plan.delete(slotKey(day,slot))) return false;
    save();
    return true;
  }
  function reset(confirmed) {
    if (confirmed !== true) return false;
    plan.clear();
    save();
    return true;
  }
  function recipeList() {
    const recipes = api?.getRecipes() || [];
    return Array.isArray(recipes) ? recipes.filter(r => r && typeof r.id === 'string' && typeof r.name === 'string' && lookup(r.id)) : [];
  }
  function defaultPortions() {
    const n = Number(api?.getPortions());
    return validPortions(n) ? n : 2;
  }
  function preferredCategories(slot,day) {
    return slot === 'breakfast' ? [['breakfast'],['bread','snack']]
      : slot === 'lunch' ? [day%2 === 0 ? ['soup'] : ['main'],['soup','main','salad']]
      : [['main'],['soup','salad','side']];
  }
  function fillEmpty() {
    const recipes = recipeList();
    const counts = new Map();
    for (const row of entries()) counts.set(row.recipeId,(counts.get(row.recipeId)||0)+1);
    let count=0;
    for (let day=0;day<DAYS.length;day++) for (const [slot] of SLOTS) {
      const existing=plan.get(slotKey(day,slot));
      if (existing && lookup(existing.recipeId)) continue;
      const groups=preferredCategories(slot,day);
      const all=groups.map(group=>recipes.filter(r=>group.includes(r.category))).find(group=>group.length) || [];
      const seenToday=new Set(SLOTS.map(([s])=>plan.get(slotKey(day,s))?.recipeId));
      // Favor an unused dish, then a suitable category, then catalog order. Avoid day repeats when possible.
      const candidates=all.some(r=>!seenToday.has(r.id)) ? all.filter(r=>!seenToday.has(r.id)) : all;
      candidates.sort((a,b)=>(counts.get(a.id)||0)-(counts.get(b.id)||0));
      const chosen=candidates[0];
      if (!chosen) continue;
      plan.set(slotKey(day,slot),{recipeId:chosen.id,portions:defaultPortions(),day,slot});
      counts.set(chosen.id,(counts.get(chosen.id)||0)+1);
      count++;
    }
    if (count) save();
    return count;
  }
  function normalize(value) {
    return api?.normalize ? String(api.normalize(String(value ?? ''))) : String(value ?? '').toLowerCase().replace(/ё/g,'е').trim();
  }
  function searchHaystack(recipe) {
    const ingredients=Array.isArray(recipe.ingredients) ? recipe.ingredients.map(i => typeof i === 'string' ? i : Array.isArray(i) ? i[0] : i?.name || '').join(' ') : '';
    return normalize([recipe.name,ingredients].join(' '));
  }
  function optionsFor(recipes,day,slot,query,currentId='') {
    const words=normalize(query).split(/\s+/).filter(Boolean);
    let found=recipes.filter(r=>words.every(word=>searchHaystack(r).includes(word)));
    if (!words.length) {
      const groups=preferredCategories(slot,day);
      const rank=r=>{
        const i=groups.findIndex(g=>g.includes(r.category));
        return i<0 ? groups.length : i;
      };
      found=found.slice().sort((a,b)=>rank(a)-rank(b));
    }
    const total=found.length;
    const visible=found.slice(0,40);
    // Keep an existing selected recipe reachable when editing, even if not in the first 40.
    const current=recipes.find(r=>r.id===currentId);
    if (current && !visible.some(r=>r.id===currentId)) visible.unshift(current);
    return {
      total,
      html:'<option value="">Выбери рецепт</option>'+visible.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')
    };
  }
  function render(nextApi, initialRecipeId='') {
    configure(nextApi);
    const rows=entries();
    const recipes=recipeList();
    const dayHtml=DAYS.map((day,i)=>'<option value="'+i+'">'+day+'</option>').join('');
    const slotHtml=SLOTS.map(([slot,label])=>'<option value="'+slot+'">'+label+'</option>').join('');
    const firstOptions=optionsFor(recipes,0,'breakfast','');
    return '<section class="panel aux planner" data-planner data-plan-recipe="'+esc(lookup(initialRecipeId)?initialRecipeId:'')+'">'+
      '<div class="section-head planner-summary"><div><h1>План на неделю</h1><p class="hint">Запланировано '+rows.length+' из 21 приёма пищи.'+(storageBlocked?'':' План сохраняется на этом устройстве.')+'</p></div>'+
      '<a class="muted-button" href="#basket">Список покупок →</a></div>'+
      (storageBlocked ? '<p class="hint" role="status">Хранилище недоступно: план сохранится только до закрытия страницы.</p>' : '')+
      '<div class="actions planner-actions"><button type="button" class="primary" data-plan-fill '+(rows.length===21||!recipes.length?'disabled':'')+'>Заполнить свободные блюда</button>'+
      '<button type="button" class="muted-button" data-plan-reset '+(!rows.length?'disabled':'')+'>Очистить неделю</button></div>'+
      '<p class="hint">Автоподбор использует категории реальных рецептов и не меняет уже заполненные блюда.</p>'+
      '<form class="planner-form offer-form" id="planner-form">'+
      '<h2>Добавить или заменить блюдо</h2>'+
      '<label>День<select name="day">'+dayHtml+'</select></label>'+
      '<label>Приём пищи<select name="slot">'+slotHtml+'</select></label>'+
      '<label>Найти блюдо<input name="query" type="search" maxlength="100" placeholder="Например, сырники"></label>'+
      '<label>Рецепт<select name="recipeId" required>'+firstOptions.html+'</select></label>'+
      '<p class="hint" data-plan-match role="status">'+(firstOptions.total ? 'Найдено: '+firstOptions.total+'. Показано не более 40 вариантов.' : 'Нет доступных рецептов.')+'</p>'+
      '<label>Порции<input name="portions" type="number" min="1" max="12" step="1" value="'+defaultPortions()+'" required></label>'+
      '<button class="primary" type="submit">Сохранить блюдо</button>'+
      '<p class="hint" data-plan-status role="status"></p></form>'+
      '<div class="planner-grid">'+DAYS.map((day,i)=>'<article class="panel planner-day"><h2>'+day+'</h2><div class="planner-slots">'+SLOTS.map(([slot,label])=>{
        const row=rows.find(r=>r.day===i&&r.slot===slot);
        const recipe=row && lookup(row.recipeId);
        return '<div class="planner-slot"><h3>'+label+'</h3>'+
          (recipe ? '<p><a href="#recipe/'+encodeURIComponent(recipe.id)+'" data-plan-portions="'+row.portions+'">'+esc(recipe.name)+'</a><br><span class="hint">'+row.portions+' порц.</span></p>' : '<p class="hint">Не запланировано</p>')+
          '<div class="actions"><button type="button" class="muted-button" data-plan-edit="'+i+'/'+slot+'" aria-label="'+esc((recipe?'Изменить':'Добавить')+' · '+day+' · '+label)+'">'+(recipe?'Изменить':'Добавить')+'</button>'+
          (recipe ? '<button type="button" class="reset-link" data-plan-remove="'+i+'/'+slot+'" aria-label="'+esc('Убрать · '+day+' · '+label)+'">Убрать</button>' : '')+'</div></div>';
      }).join('')+'</div></article>').join('')+'</div></section>';
  }
  function bind(root,nextApi) {
    configure(nextApi);
    const section=root.querySelector('[data-planner]');
    const form=section?.querySelector('#planner-form');
    if (!section || !form) return;
    if (section.dataset.plannerBound) return;
    section.dataset.plannerBound='true';
    const recipes=recipeList();
    const field=name=>form.elements[name];
    const currentDay=()=>Number(field('day').value);
    const currentSlot=()=>field('slot').value;
    const report=text=>{form.querySelector('[data-plan-status]').textContent=text;};
    function updateOptions(selected='') {
      const result=optionsFor(recipes,currentDay(),currentSlot(),field('query').value,selected);
      field('recipeId').innerHTML=result.html;
      field('recipeId').value=selected;
      form.querySelector('[data-plan-match]').textContent=result.total ? 'Найдено: '+result.total+'. Показано не более 40 вариантов.' : 'Нет подходящих рецептов. Попробуй другое название.';
    }
    function loadSlot() {
      const row=entries().find(r=>r.day===currentDay()&&r.slot===currentSlot());
      field('query').value='';
      field('portions').value=row?.portions || defaultPortions();
      updateOptions(row?.recipeId || '');
      report('');
    }
    loadSlot();
    const initial=lookup(section.dataset.planRecipe||'');
    if(initial){const slot=initial.category==='breakfast'?'breakfast':initial.category==='soup'?'lunch':'dinner';const free=DAYS.findIndex((_,day)=>!entries().some(r=>r.day===day&&r.slot===slot));field('day').value=String(free<0?0:free);field('slot').value=slot;loadSlot();updateOptions(initial.id);}
    field('query').addEventListener('input',()=>updateOptions(''));
    field('day').addEventListener('change',loadSlot);
    field('slot').addEventListener('change',loadSlot);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      event.stopPropagation();
      if (!setEntry(currentDay(),currentSlot(),field('recipeId').value,Number(field('portions').value))) {
        report('Выбери рецепт и от 1 до 12 порций.');
        return;
      }
      const day=currentDay(),slot=currentSlot();
      api?.refresh();
      root.querySelector('[data-plan-edit="'+day+'/'+slot+'"]')?.focus({preventScroll:true});
    });
    section.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button || !section.contains(button)) return;
      const data=button.dataset;
      if(data.planEdit){
        event.stopPropagation();
        const [day,slot]=data.planEdit.split('/');
        field('day').value=day;
        field('slot').value=slot;
        loadSlot();
        form.scrollIntoView({block:'start'});
        field('query').focus({preventScroll:true});
      } else if(data.planRemove){
        event.stopPropagation();
        const [day,slot]=data.planRemove.split('/');
        removeEntry(Number(day),slot);
        api?.refresh();
        root.querySelector('[data-plan-edit="'+day+'/'+slot+'"]')?.focus({preventScroll:true});
      } else if(button.hasAttribute('data-plan-fill')){
        event.stopPropagation();
        fillEmpty();
        api?.refresh();
        root.querySelector('[data-plan-edit]')?.focus({preventScroll:true});
      } else if(button.hasAttribute('data-plan-reset')){
        event.stopPropagation();
        if (window.confirm('Очистить все блюда на неделю?')) {
          reset(true);
          api?.refresh();
          root.querySelector('[data-plan-fill]')?.focus({preventScroll:true});
        }
      }
    });
  }
  window.MealPlanner = Object.freeze({configure,render,bind,getEntries:entries,setEntry,removeEntry,fillEmpty,reset});
})();
