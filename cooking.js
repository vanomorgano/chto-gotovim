/* Optional cooking timer and explicit personal recipe filters. No network access. */
(function () {
  'use strict';
  const TIMER_KEY = 'meal-cooking-timers-v1';
  const FILTER_KEY = 'meal-personal-filters-v1';
  const MINUTE = 60000;
  const MAX_MINUTES = 360;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const normalize = value => String(value ?? '').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const integer = (value, limit) => {
    if (value === '' || value === null || value === undefined || typeof value === 'boolean') return null;
    const n = Number(value);
    return Number.isInteger(n) && n > 0 && n <= limit ? n : null;
  };
  const timerMinutes = value => integer(value, MAX_MINUTES);
  function suggestedMinutes(recipe, step) {
    if (recipe?.waiting && /на ночь|сутки|суток|несколько часов|двенадцать часов|три часа|четыре часа|два часа|прорасти/i.test(String(recipe.steps?.[step]))) return null;
    const value = recipe?.steps?.[step]?.[1];
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? timerMinutes(Math.ceil(value)) : null;
  }
  function formatDuration(ms) {
    const seconds = Number.isFinite(ms) ? Math.ceil(Math.max(0, ms) / 1000) : 0;
    const hour = Math.floor(seconds/3600);
    const minute = Math.floor(seconds/60) % 60;
    const second = String(seconds % 60).padStart(2, '0');
    return hour ? `${hour}:${String(minute).padStart(2, '0')}:${second}` : `${String(minute).padStart(2, '0')}:${second}`;
  }
  const freshTimer = minutes => ({mode:'idle', durationMs:(timerMinutes(minutes) || 5)*MINUTE, remainingMs:(timerMinutes(minutes) || 5)*MINUTE, endAt:0});
  function validTimer(record) {
    return record && ['idle','running','paused','done'].includes(record.mode) &&
      Number.isFinite(record.durationMs) && record.durationMs >= MINUTE && record.durationMs <= MAX_MINUTES*MINUTE &&
      Number.isFinite(record.remainingMs) && record.remainingMs >= 0 && record.remainingMs <= record.durationMs &&
      Number.isFinite(record.endAt) && (record.mode !== 'running' || record.endAt > 0);
  }
  function interpretTimer(record, currentTime) {
    if (record.mode !== 'running') return {...record};
    const remainingMs = Math.max(0, Math.min(record.durationMs, record.endAt - currentTime));
    return remainingMs > 0 ? {...record,remainingMs} : {...record, mode:'done', remainingMs:0, endAt:0};
  }
  function updateTimerRecord(record, action, minutes, currentTime) {
    const previous = interpretTimer(record, currentTime);
    if (action === 'reset') return freshTimer(timerMinutes(minutes) || previous.durationMs/MINUTE);
    if (action === 'pause' && previous.mode === 'running') return {...previous,mode:'paused',endAt:0};
    if (action !== 'start' || previous.mode === 'running') return previous;
    if (previous.mode === 'paused') return {...previous,mode:'running',endAt:currentTime + previous.remainingMs};
    const value = timerMinutes(minutes);
    if (!value) return previous;
    const durationMs = value*MINUTE;
    return {mode:'running',durationMs,remainingMs:durationMs,endAt:currentTime + durationMs};
  }
  const normalizeFilters = (input = {}) => ({
    maxTime: integer(input?.maxTime,1440), minProtein:integer(input?.minProtein,1000),
    maxCalories: integer(input?.maxCalories,10000),
    exclude: typeof input?.exclude === 'string' ? input.exclude.trim().slice(0,300) : ''
  });
  function excludedTerms(value) {
    return [...new Set(String(value ?? '').split(/[,;\n]+/).map(normalize).filter(Boolean))].slice(0,30);
  }
  function activeFilters(filter) {
    return Boolean(filter.maxTime || filter.minProtein || filter.maxCalories || excludedTerms(filter.exclude).length);
  }
  const measured = n => typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null;
  function reportedNutrition(recipe) {
    const nutrition = recipe?.nutrition;
    if (nutrition && typeof nutrition === 'object') return {calories:measured(nutrition.calories),protein:measured(nutrition.protein)};
    // Curated recipes explicitly report approximate per-serving values as text.
    if (typeof nutrition === 'string') {
      const read = re => { const m = nutrition.match(re); return m ? measured(Number(m[1].replace(',','.'))) : null; };
      return {calories:read(/(\d+(?:[.,]\d+)?)\s*ккал/i),protein:read(/(\d+(?:[.,]\d+)?)\s*г\s*белка/i)};
    }
    return {calories:null,protein:null};
  }
  function ingredientNames(recipe, api) {
    if (typeof api?.getIngredients === 'function') {
      try {
        const names = api.getIngredients(recipe.id,api.getPortions?.() || recipe.servings || 2,{includeHome:true});
        if (Array.isArray(names) && names.length) return names.map(item => typeof item === 'string' ? item : item?.name).filter(name => typeof name === 'string' && name.trim());
      } catch (_) { /* use only explicitly known fallback data */ }
    }
    return Array.isArray(recipe?.ingredients) ? recipe.ingredients.map(item => Array.isArray(item) ? item[0] : item).filter(name => typeof name === 'string' && name.trim()) : [];
  }
  function recipeMatches(recipe, filter, api) {
    const f = normalizeFilters(filter);
    if (!activeFilters(f)) return true;
    const time = measured(recipe?.time);
    if (f.maxTime) {
      if (time === null || time <= 0 || time > f.maxTime) return false;
      // A reported preparation time can omit additional resting, marinating or cooling.
      // Do not guess its duration or whether it is already included by the source.
      if (typeof recipe?.waiting === 'string' && recipe.waiting.trim()) return false;
      if (Array.isArray(recipe?.steps) && recipe.steps.some(step => Array.isArray(step) && typeof step[1] === 'number' && step[1] > f.maxTime)) return false;
    }
    if (f.minProtein || f.maxCalories) {
      const {protein,calories} = reportedNutrition(recipe);
      if (f.minProtein && (protein === null || protein < f.minProtein)) return false;
      if (f.maxCalories && (calories === null || calories > f.maxCalories)) return false;
    }
    const terms = excludedTerms(f.exclude);
    if (terms.length) {
      const names = ingredientNames(recipe, api).map(normalize).filter(Boolean);
      if (!names.length) return false;
      // Match explicit words/phrases, not guesses about allergens or ingredient families.
      if (names.some(name => terms.some(term => (` ${name} `).includes(` ${term} `)))) return false;
    }
    return true;
  }
  function safeRead(storage, key, fallback) {
    try { const raw = storage?.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
  }
  function safeSave(storage, key, value) { try { storage?.setItem(key,JSON.stringify(value)); } catch (_) { /* in-memory state still works */ } }
  function createMealCooking({storage, now=Date.now, schedule=setInterval, cancel=clearInterval} = {}) {
    const timers = new Map();
    const savedTimers = safeRead(storage,TIMER_KEY,{});
    if (savedTimers && typeof savedTimers === 'object' && !Array.isArray(savedTimers)) {
      for (const [key,record] of Object.entries(savedTimers).slice(-200)) if (validTimer(record)) timers.set(key,record);
    }
    const keyOf = (recipeId, step) => JSON.stringify([String(recipeId), Number(step)]);
    function saveTimers() {
      while(timers.size>200) timers.delete(timers.keys().next().value);
      safeSave(storage,TIMER_KEY,Object.fromEntries(timers));
    }
    function writeTimer(key,record) { timers.delete(key); timers.set(key,record); saveTimers(); }
    function getTimer(recipeId,step,minutes=5) {
      const key = keyOf(recipeId,step);
      const saved = timers.get(key) || freshTimer(minutes);
      const value = interpretTimer(saved,now());
      if (saved.mode !== value.mode) writeTimer(key,value);
      return value;
    }
    function updateTimer(recipeId,step,action,minutes) {
      const key = keyOf(recipeId,step);
      const value = updateTimerRecord(timers.get(key) || freshTimer(minutes),action,minutes,now());
      writeTimer(key,value);
      return {...value};
    }
    let filters = normalizeFilters(safeRead(storage,FILTER_KEY,{}));
    let keepFiltersOpen = false;
    function getFilters() { return {...filters}; }
    function setFilters(value) { filters=normalizeFilters(value); safeSave(storage,FILTER_KEY,filters); return getFilters(); }
    function hasActiveFilters() { return activeFilters(filters); }
    function filterRecipes(recipes,api) { return hasActiveFilters() ? recipes.filter(recipe=>recipeMatches(recipe,filters,api)) : recipes; }
    function renderTimer(api,recipe,step) {
      const suggested = suggestedMinutes(recipe,step);
      const timer = getTimer(recipe.id,step,suggested || 5);
      const value = timer.durationMs/MINUTE;
      return `<section class="cooking-timer" data-meal-timer data-recipe="${esc(recipe.id)}" data-step="${esc(step)}" data-suggested="${suggested || 5}" aria-label="Таймер приготовления">
        <h2>Таймер</h2><p class="hint">${suggested ? `В рецепте указано ${suggested} мин. Время можно изменить.` : 'Задай время для этого шага вручную.'}</p>
        <div class="recipe-controls"><label>Минуты<input type="number" data-timer-minutes min="1" max="${MAX_MINUTES}" step="1" value="${value}" ${['running','paused'].includes(timer.mode)?'disabled':''}></label>
        <output class="timer-count" data-timer-count aria-live="off" aria-label="Оставшееся время">${formatDuration(timer.remainingMs)}</output></div>
        <p data-timer-status role="status" class="hint">${timer.mode==='done'?'Таймер завершён!':''}</p>
        <div class="actions"><button class="primary" type="button" data-timer-action="start">${timer.mode==='paused'?'Продолжить':'Запустить'}</button><button class="muted-button" type="button" data-timer-action="pause">Пауза</button><button class="muted-button" type="button" data-timer-action="reset">Сбросить</button></div>
        <p class="hint">Время сохраняется при переходах. После возвращения таймер покажет остаток или завершение; фоновые уведомления не поддерживаются.</p></section>`;
    }
    let ticking = null;
    const timerBindings = new WeakSet();
    function bindTimer(root,api) {
      if(ticking!==null){cancel(ticking);ticking=null;}
      const panel=root?.querySelector?.('[data-meal-timer]');
      if(!panel)return;
      const recipeId=panel.dataset.recipe,step=Number(panel.dataset.step),suggested=Number(panel.dataset.suggested);
      const input=panel.querySelector('[data-timer-minutes]'),count=panel.querySelector('[data-timer-count]'),status=panel.querySelector('[data-timer-status]');
      const start=panel.querySelector('[data-timer-action="start"]'),pause=panel.querySelector('[data-timer-action="pause"]');
      let previousMode;
      function refreshTimer(force=false) {
        const timer=getTimer(recipeId,step,suggested);
        const active=timer.mode==='running'||timer.mode==='paused';
        const draft=timerMinutes(input.value);
        count.textContent=formatDuration(timer.mode==='idle'&&draft?draft*MINUTE:timer.remainingMs);
        if(force||previousMode!==timer.mode){
          input.disabled=active;
          if(active||force)input.value=String(timer.durationMs/MINUTE);
          start.disabled=timer.mode==='running';
          start.textContent=timer.mode==='paused'?'Продолжить':timer.mode==='done'?'Запустить снова':'Запустить';
          pause.disabled=timer.mode!=='running';
          status.textContent={idle:'Таймер готов.',running:'Таймер работает.',paused:'Таймер на паузе.',done:'Таймер завершён!'}[timer.mode];
          status.classList.toggle('timer-finished',timer.mode==='done');
          previousMode=timer.mode;
        }
      }
      if(!timerBindings.has(panel)) {
        timerBindings.add(panel);
        panel.addEventListener('click',event=>{
          const button=event.target.closest?.('[data-timer-action]'); if(!button||!panel.contains(button))return;
          event.stopPropagation();
          const action=button.dataset.timerAction;
          const current=getTimer(recipeId,step,suggested);
          if(action==='start'&&current.mode!=='paused'&&!timerMinutes(input.value)){input.reportValidity();return;}
          updateTimer(recipeId,step,action,input.value);
          refreshTimer(true);
        });
        input.addEventListener('input',()=>refreshTimer());
      }
      refreshTimer(true);
      ticking=schedule(()=>refreshTimer(),250);
    }
    function renderFilters(api) {
      const f=filters;
      return `<details class="personal-filters" ${keepFiltersOpen||hasActiveFilters()?'open':''}><summary>Мои фильтры${hasActiveFilters()?' · включены':''}</summary><div>
        <form class="offer-form" data-meal-filters>
          <label>Не дольше, минут<input name="maxTime" type="number" min="1" max="1440" step="1" value="${f.maxTime ?? ''}" placeholder="Любое время"></label>
          <label>Белок на порцию, от (г)<input name="minProtein" type="number" min="1" max="1000" step="1" value="${f.minProtein ?? ''}" placeholder="Любое количество"></label>
          <label>Калории на порцию, до (ккал)<input name="maxCalories" type="number" min="1" max="10000" step="1" value="${f.maxCalories ?? ''}" placeholder="Любое количество"></label>
          <label>Исключить ингредиенты (через запятую)<input name="exclude" type="text" maxlength="300" value="${esc(f.exclude)}" placeholder="Например: лук, чеснок"></label>
          <p class="hint">При ограничениях по времени и КБЖУ рецепты с неизвестными значениями не показываются. Лимит времени также исключает блюда с отдельно указанной выдержкой, маринованием или охлаждением. Исключения по введённым словам не гарантируют отсутствие аллергенов: проверь состав самостоятельно.</p>
          <div class="actions"><button type="submit" class="primary">Применить фильтры</button><button type="button" class="muted-button" data-reset-meal-filters>Сбросить</button></div>
        </form></div></details>`;
    }
    const boundFilters = new WeakSet();
    function bindFilters(root,api) {
      const form=root?.querySelector?.('[data-meal-filters]'); if(!form||boundFilters.has(form))return;
      boundFilters.add(form);
      function changed(value) {
        keepFiltersOpen=true;setFilters(value);api?.refresh?.();
        root.querySelector('[data-meal-filters] button[type="submit"]')?.focus({preventScroll:true});
      }
      form.addEventListener('submit',event=>{
        event.preventDefault();event.stopPropagation();
        changed(Object.fromEntries(['maxTime','minProtein','maxCalories','exclude'].map(key=>[key,form.elements[key].value])));
      });
      form.querySelector('[data-reset-meal-filters]').addEventListener('click',event=>{event.stopPropagation();changed({});});
    }
    return {renderTimer,bindTimer,getTimer,updateTimer,renderFilters,bindFilters,getFilters,setFilters,hasActiveFilters,filterRecipes};
  }
  const exports = {createMealCooking,suggestedMinutes,formatDuration,normalizeFilters,recipeMatches,reportedNutrition};
  if (typeof module !== 'undefined' && module.exports) module.exports=exports;
  if (typeof window !== 'undefined') {
    let storage;try{storage=window.localStorage;}catch(_){}
    window.MealCooking=createMealCooking({storage});
  }
})();
