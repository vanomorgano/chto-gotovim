// Estimate a share of a prepared recipe. Do not infer a weight, serving count or
// ingredient list from pixels, or treat the user's pantry as free ingredients.
(function (host) {
  'use strict';

  const quantity = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 6});
  const grams = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 1});
  const positive = n => Number.isFinite(n) && n > 0;

  function macros(recipe) {
    const n = recipe.nutrition;
    if (typeof n === 'string') {
      const match = n.match(/^≈ (\d+) ккал · (\d+) г белка · (\d+) г жиров · (\d+) г углеводов$/);
      return match ? match.slice(1).map(Number) : null;
    }
    return n && [n.calories, n.protein, n.fat, n.carbs];
  }

  function nutrition(recipe, portions) {
    const values = macros(recipe);
    if (!values || !values.every(x => Number.isFinite(x) && x >= 0) || !values[0]) {
      return '<p data-photo-no-nutrition>КБЖУ неизвестны. В этом рецепте нет полных данных на порцию.</p>';
    }
    const [energy, protein, fat, carbs] = values.map(x => x * portions);
    const g = n => n > 0 && n < 0.1 ? 'менее 0,1' : grams.format(n);
    const source = recipe.base ? 'Карточка рецепта «Что готовим?»' : 'Каталог UniTools';
    return `<div data-photo-nutrition>
      <h3>${energy < 1 ? 'Менее 1' : '≈ ' + Math.round(energy)} ккал</h3>
      <p>Белки ${g(protein)} г · Жиры ${g(fat)} г · Углеводы ${g(carbs)} г</p>
      <p class="hint">${source} · ${quantity.format(values[0])} ккал на одну порцию. Фактический состав и размер порции могут отличаться.</p>
    </div>`;
  }

  // Remove preparation roles only when the same product can be purchased.
  // Do not erase grades, varieties or composition (e.g. flour type 00).
  const sameProduct = [
    [/^соль в тесто$/, 'Соль'],
    [/^вода (горячая|ледяная|теплая|холодная|для теста|для карамели)$/, 'Вода'],
    [/^молоко (в бешамель|для крема|теплое)$/, 'Молоко'],
    [/^яйц[оа]( целиком| в начинку| в соус| в тесто| для (кайи|крема|панировки|смазки)| к подаче)?$/, 'Яйцо'],
    [/^сахар (в (крем|начинку|тесто)|для (глазури|карамели|корочки|обваливания|соуса))$/, 'Сахар'],
    [/^мука для (начинки|основы|теста)$/, 'Мука'],
    [/^сливочное масло для теста$/, 'Сливочное масло']
  ];
  function product(name) {
    const normalized = host.MealApp.normalize(name);
    return sameProduct.find(([pattern]) => pattern.test(normalized))?.[1] || name;
  }

  // The catalogue's brand rules were written for its own snapshot. A product
  // like "Рис с курицей" in an arbitrary receipt is not dry rice. Require an
  // exact ingredient and a declared compatible package unit for imports.
  function importedOffers(item, rows, original) {
    const result = [];
    const key = host.MealApp.normalize(item.name);
    const units = {'ч. л.':['мл',5], 'ст. л.':['мл',15], 'шт.':['шт',1]};
    const [unit, factor] = units[item.unit] || [item.unit,1];
    for (const row of rows) {
      if (!row.imported || row.unit !== unit) continue;
      if (host.MealApp.normalize(product(row.name)) !== key && row.search !== original) continue;
      result.push({...row, key:item.key, brand:row.name, size:row.size/factor, packageSize:row.size, packageUnit:row.unit});
    }
    return result;
  }

  function estimate(recipe, portions) {
    const servings = recipe.base ? 2 : Number(recipe.servings);
    if (!positive(servings) || !host.MealBasket || (!recipe.base && !recipe.ingredients?.some(Array.isArray))) return null;
    // Use the original batch, then scale *every* component linearly. The recipe
    // editor's fixed/damped rules apply to cooking another batch, not eating it.
    const rows = shoppingItems(recipe, servings, {includeHome: true}).map(row => ({
      ...row, original:host.MealApp.normalize(row.name), name:product(row.name), amount: positive(row.amount) ? row.amount * portions / servings : null
    }));
    if (!rows.length) return null;
    // A different tab may have replaced or cleared the imported snapshot while
    // this preview stayed open. Do not carry its offers into a new calculation.
    if (activePriceMemo && activePriceMemo.imported !== importedSnapshot()) activePriceMemo = null;
    const date = today();
    const imported = importedSnapshot() ? host.MealApp.getPriceRows() : null;
    const api = {
      getIngredients: () => rows,
      getOffers(items) {
        let offers = host.MealApp.getOffers(items);
        if (imported) {
          const manual = offers.filter(o => o.pointId == null);
          offers = manual.concat(items.flatMap(item => importedOffers(item, imported,
            rows.find(r => r.key === item.key)?.original)));
        }
        return offers.filter(o => o.snapshotDate && o.snapshotDate <= date && o.sourceLabel).map(o => {
          const type = typeof o.pointId === 'number' ? 'Архив · ' :
            String(o.pointId).startsWith('import:') ? 'Импорт · ' : '';
          return {...o, sourceLabel: type + o.sourceLabel};
        });
      }
    };
    // One entry represents the entire chosen quantity, already scaled above.
    return host.MealBasket.build([{recipeId: recipe.id, portions: 1}], api, null);
  }

  function cost(recipe, portions) {
    const {escape: e, formatMoney, getLocation} = host.MealApp;
    const {city, district} = getLocation();
    const place = e([city,district].filter(Boolean).join(' · '));
    const model = estimate(recipe, portions);
    const heading = `<h3>Продукты</h3><p class="hint">${place}</p>`;
    if (!model?.needed.length) return heading + '<p>Стоимость неизвестна. Недостаточно данных о количестве ингредиентов на порцию.</p>';
    const lines = model.mixed?.lines || [];
    const partial = !model.complete;
    const cents = value => value > 0 && value < 1 ? 'менее 0,01 ₽' : formatMoney(Math.round(value) / 100);
    const used = line => Math.round(line.price * 100) * line.amount / line.size;
    const sources = [...new Set(lines.map(line =>
      line.sourceLabel + ' · ' + line.snapshotDate + snapshotAgeLabel(line.snapshotDate)))];
    const charged = new Map(lines.map(line => [line.id, line]));
    const details = model.needed.map(item => {
      const line = charged.get(item.id);
      const amount = item.amount > 0 ? ' · ' + quantity.format(item.amount) + ' ' + e(item.unit) : '';
      const unknown = item.unknownCount ? (amount ? ' · часть количества неизвестна' : ' · количество неизвестно') : '';
      const offer = line ? `<small class="product-meta">${e(line.brand || line.name)} · ${e(line.shopName)} · ${e(line.point)}
        <br>${line.count} × ${quantity.format(line.packageSize)} ${e(line.packageUnit)} по ${formatMoney(line.price)}
        <br>Расход по рецепту ≈ ${cents(used(line))} · покупка ${cents(line.total)}</small>`
        : amount ? '<small class="product-meta">Нет совместимой цены</small>' : '';
      return `<li><span>${e(item.name)}${amount}${unknown}${offer}</span></li>`;
    }).join('');
    const total = lines.reduce((sum,line) => sum + used(line), 0);
    const summary = !lines.length
      ? '<p>Стоимость неизвестна. Нет цен с подходящими единицами и количеством.</p>'
      : `<p>${partial ? '<strong>Частичный расчёт.</strong> Полная стоимость неизвестна. ' : ''}Учтено ингредиентов · ${model.pricedCount} из ${model.needed.length}.</p>
        <p>Расход по рецепту${partial?' по известной части':''} ≈ <strong data-photo-used>${cents(total)}</strong></p>
        <p>Покупка целых упаковок${partial?' по известной части':''} ≈ <strong data-photo-packs>${cents(model.mixed.goods)}</strong></p>
        <p class="hint">${sources.map(e).join('<br>')}<br>Цены могли измениться. Расход рассчитан по доле упаковки. Покупка с нуля, без доставки и вычета запасов. ${model.mixed.points.length>1?'Учтены разные торговые точки.':''}</p>`;
    return heading + summary + `<details><summary>Состав и расчёт</summary><div><ul class="catalog-ingredients">${details}</ul></div></details>`;
  }

  function render(recipe, portions) {
    if (!recipe || !positive(portions) || portions < 0.001 || portions > 12)
      return '<p role="status">Выбери рецепт и укажи от 0,001 до 12 порций.</p>';
    return `<section data-photo-estimate>
      <p class="hint">Оценка по рецепту · ${quantity.format(portions)} порц.</p>
      ${nutrition(recipe, portions)}
      ${cost(recipe, portions)}
    </section>`;
  }
  host.PhotoEstimate = Object.freeze({render});
})(window);
