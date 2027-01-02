const catalogData = typeof worldCatalog !== 'undefined' && Array.isArray(worldCatalog)
  ? worldCatalog.filter(r => r && typeof r.id === 'string' && /^[a-z0-9-]+$/.test(r.id) && typeof r.name === 'string' && Array.isArray(r.ingredients) && Array.isArray(r.steps) && r.steps.length) : [];
const deliveryData = typeof deliveryPrices !== 'undefined' && Array.isArray(deliveryPrices)
  ? deliveryPrices.filter(r => Array.isArray(r) && Number.isInteger(r[0]) && r[0]>=0 && r[0]<=3 && typeof r[1]==='string' && typeof r[2]==='string' && Number.isFinite(r[3]) && r[3]>0 && Number.isFinite(r[5]) && r[5]>0 && ['г','мл','шт'].includes(r[6])) : [];
const products = {
  chicken: ['Филе куриной грудки', 'г', [450, 450, 500], [219, 209, 279]],
  oil: ['Растительное масло', 'мл', [1000, 900, 500], [139, 155, 199]],
  salt: ['Соль', 'г', [500, 500, 500], [35, 29, 59]],
  paprika: ['Паприка', 'г', [15, 15, 20], [49, 59, 89]],
  garlic: ['Чеснок', 'г', [60, 60, 100], [59, 49, 79]],
  cream: ['Сливки 20%', 'мл', [200, 200, 200], [129, 149, 139]],
  pepper: ['Сладкий перец', 'г', [250, 300, 250], [119, 129, 149]],
  zucchini: ['Кабачок', 'г', [400, 450, 400], [99, 89, 119]],
  lemon: ['Лимон', 'г', [120, 120, 120], [45, 49, 69]],
  butter: ['Сливочное масло', 'г', [180, 180, 180], [219, 199, 269]],
  broccoli: ['Брокколи замороженная', 'г', [400, 400, 400], [149, 139, 179]],
  ginger: ['Корень имбиря', 'г', [100, 100, 100], [69, 75, 99]],
  potato: ['Картофель', 'г', [1000, 1000, 1000], [79, 89, 115]],
  beans: ['Стручковая фасоль замороженная', 'г', [400, 400, 400], [125, 139, 159]],
  chickpea: ['Нут консервированный', 'г', [240, 240, 240], [112, 99, 139]],
  tomato: ['Томаты резаные консервированные', 'г', [400, 400, 400], [119, 108, 159]],
  onion: ['Репчатый лук', 'г', [500, 500, 500], [49, 45, 69]],
  yogurt: ['Натуральный йогурт без добавок', 'г', [150, 150, 150], [72, 65, 85]],
  curry: ['Приправа карри', 'г', [15, 15, 20], [49, 55, 79]],
  soy: ['Соевый соус', 'мл', [150, 150, 200], [105, 99, 149]],
  honey: ['Мёд', 'г', [250, 250, 250], [169, 155, 199]],
  starch: ['Кукурузный крахмал', 'г', [200, 200, 200], [99, 109, 129]],
  egg: ['Яйцо без скорлупы', 'г', [300, 300, 300], [109, 105, 145]],
  panko: ['Панировочные сухари панко', 'г', [150, 150, 150], [89, 95, 119]],
  parmesan: ['Пармезан', 'г', [100, 100, 100], [159, 169, 229]],
};
const shops = ['Магнит', 'Пятёрочка', 'ВкусВилл'];
const demoBrands = {
  chicken: ['Петелинка', 'Троекурово', 'ВкусВилл'],
  oil: ['Слобода', 'Олейна', 'ВкусВилл'],
  salt: [null, null, 'ВкусВилл'],
  paprika: ['Kamis', 'Приправыч', 'ВкусВилл'],
  cream: ['Простоквашино', 'Домик в деревне', 'ВкусВилл'],
  butter: ['Простоквашино', 'Экомилк', 'ВкусВилл'],
  broccoli: ['4 сезона', 'Global Village', 'ВкусВилл'],
  beans: ['4 сезона', 'Global Village', 'ВкусВилл'],
  chickpea: ['Bonduelle', 'Global Village', 'ВкусВилл'],
  tomato: ['Mutti', 'Global Village', 'ВкусВилл'],
  yogurt: ['Простоквашино', 'TEOS', 'ВкусВилл'],
  curry: ['Kamis', 'Приправыч', 'ВкусВилл'],
  soy: ['Kikkoman', 'Sen Soy', 'ВкусВилл'],
};
const storeSources = [
  ['Магнит', 'квартал Ивакино, 33А', 'https://magnit.ru/shops'],
  ['Пятёрочка', 'Береговая ул., 1А', 'https://5ka.ru/'],
  ['ВкусВилл', 'квартал Ивакино, 8К', 'https://vkusvill.ru/shops/?shop_id=2351659'],
];
const ready = 'Доведи курицу до 74 °C в центре самого крупного кубика. Проверь кухонным термометром.';
const recipes = [
  {
    id: 'paprika', source: ['My Incredible Recipes', 'https://myincrediblerecipes.com/garlic-butter-chicken-bites/'], name: 'С паприкой и чесноком', subtitle: 'Кубики с румяной корочкой', time: 20,
    base: [['chicken',400],['oil',10],['salt',3],['paprika',2],['garlic',6]], filters: ['pan', 'sauce'],
    nutrition: '≈ 295 ккал · 46 г белка · 9 г жиров · 3 г углеводов',
    steps: [
      ['Нарежь грудку', 'Нарежь {chicken} грудки поперёк волокон кубиками примерно по 2 см.'],
      ['Добавь специи', 'Перемешай кубики с {paprika} паприки, {garlic} измельчённого чеснока, {salt} соли и {oil} масла.'],
      ['Обжарь на сковороде', 'Разогрей сковороду на среднем огне. Выложи кубики в один слой, переворачивай до появления корочки. ' + ready],
    ],
  },
  {
    id: 'cream', source: ['Creations by Kara', 'https://www.creationsbykara.com/paprika-chicken/'], name: 'В сливочном соусе', subtitle: 'Мягкий соус из сливок и чеснока', time: 25,
    base: [['chicken',400],['cream',150],['garlic',6],['oil',10],['salt',3]], filters: ['pan'],
    nutrition: '≈ 435 ккал · 48 г белка · 23 г жиров · 4 г углеводов',
    steps: [
      ['Подготовь курицу и сливки', 'Нарежь {chicken} грудки кубиками по 2 см. Отмерь {cream} сливок.'],
      ['Подрумянь кубики', 'Разогрей {oil} масла на среднем огне. Обжарь кубики в один слой, переворачивая.'],
      ['Добавь сливки', 'Добавь {garlic} измельчённого чеснока, {salt} соли и влей сливки. Убавь огонь и готовь при слабом кипении. ' + ready],
    ],
  },
  {
    id: 'veg', source: ['Julia Pacheco', 'https://www.juliapacheco.com/cajun-chicken-zucchini-and-bell-pepper/'],
    wellness: 'Перец и кабачок · 175 г овощей на порцию', name: 'С перцем и кабачком', subtitle: 'Курица и овощи на одной сковороде', time: 30,
    base: [['chicken',400],['pepper',150],['zucchini',200],['oil',15],['salt',3]], filters: ['veg','pan','sauce'],
    nutrition: '≈ 335 ккал · 47 г белка · 13 г жиров · 7 г углеводов',
    steps: [
      ['Нарежь курицу и овощи', 'Нарежь кубиками {chicken} грудки, {pepper} сладкого перца и {zucchini} кабачка. Для сырой курицы используй отдельную доску.'],
      ['Подрумянь курицу', 'Разогрей {oil} масла на среднем огне. Выложи курицу в один слой и переворачивай до лёгкой корочки.'],
      ['Добавь овощи', 'Добавь перец, кабачок и {salt} соли. Готовь, помешивая, пока овощи не станут мягче. ' + ready],
    ],
  },
  {
    id: 'lemon', name: 'С лимоном и чесноком', subtitle: 'Лимонный сок и сливочное масло',
    source: ['I Am Homesteader', 'https://iamhomesteader.com/lemon-garlic-chicken-bites/'],
    photo: ['a', 0], time: 20, filters: [],
    base: [['chicken',400],['butter',20],['lemon',60],['garlic',6],['salt',2]],
    nutrition: '≈ 320 ккал · 46 г белка · 14 г жиров · 3 г углеводов',
    steps: [
      ['Подготовь курицу и лимон', 'Нарежь {chicken} грудки кубиками по 2 см и посоли ({salt}). Выжми сок из {lemon} лимона и измельчи {garlic} чеснока.'],
      ['Подрумянь кубики', 'Растопи {butter} сливочного масла на среднем огне. Выложи грудку в один слой и переворачивай кусочки до румяных краёв.'],
      ['Добавь чеснок и лимон', 'Убавь огонь и перемешай курицу с чесноком. Когда почувствуешь его аромат, добавь лимонный сок. ' + ready],
    ],
  },
  {
    id: 'broccoli', name: 'С брокколи и имбирём', subtitle: 'Брокколи на сковороде с чесноком',
    source: ['National Kidney Foundation', 'https://www.kidney.org/nutrition/recipes/chicken-broccoli-stir-fry'],
    photo: ['a', 1], time: 25, filters: ['pan'],
    wellness: 'Брокколи · 160 г овощей на порцию',
    base: [['chicken',400],['broccoli',320],['oil',12],['ginger',10],['garlic',5],['soy',15]],
    nutrition: '≈ 355 ккал · 51 г белка · 12 г жиров · 12 г углеводов',
    steps: [
      ['Подготовь курицу и брокколи', 'Нарежь {chicken} грудки. Отложи {broccoli} брокколи. Натри на мелкой тёрке {ginger} имбиря и {garlic} чеснока.'],
      ['Обжарь курицу', 'Разогрей {oil} масла. Выложи кубики в один слой и дай им подрумяниться. Добавь чеснок и имбирь, перемешай.'],
      ['Добавь брокколи', 'Положи брокколи в сковороду, влей {soy} соевого соуса и немного воды. Накрой крышкой и готовь до мягкости соцветий. ' + ready],
    ],
  },
  {
    id: 'tray', name: 'С картофелем и стручковой фасолью', subtitle: 'Ужин на одном противне',
    source: ['NDSU Extension', 'https://www.ndsu.edu/agriculture/sites/default/files/2026-06/fn2043.pdf#page=86'],
    photo: ['a', 2], time: 40, filters: ['veg', 'oven'],
    wellness: 'Запечённое блюдо с картофелем и стручковой фасолью',
    base: [['chicken',400],['potato',360],['beans',220],['oil',20],['lemon',60],['salt',3]],
    nutrition: '≈ 515 ккал · 51 г белка · 15 г жиров · 42 г углеводов',
    steps: [
      ['Подготовь продукты', 'Разогрей духовку до 210 °C. Нарежь {potato} картофеля небольшими дольками. На отдельной доске нарежь {chicken} грудки кубиками.'],
      ['Начни с картофеля', 'Разложи картофель на противне, добавь примерно половину масла (всего {oil}) и часть соли. Запекай около 15 минут.'],
      ['Добавь грудку и фасоль', 'Распредели по противню курицу и {beans} стручковой фасоли. Добавь оставшиеся масло и соль (всего {salt}). Запекай до мягкости картофеля. ' + ready + ' Перед подачей добавь сок из {lemon} лимона.'],
    ],
  },
  {
    id: 'chickpea', name: 'С нутом в томатах', subtitle: 'Густое рагу с луком и паприкой',
    source: ["Woman’s Day", 'https://www.womansday.com/food-recipes/food-drinks/recipes/a12218/spiced-chicken-chickpea-stew-recipe-wdy0413/'],
    photo: ['a', 3], time: 30, filters: ['pan', 'legumes'],
    wellness: 'Нут, томаты и лук · тушение на сковороде',
    base: [['chicken',400],['chickpea',240],['tomato',260],['onion',80],['oil',10],['paprika',3],['salt',2]],
    nutrition: '≈ 490 ккал · 57 г белка · 14 г жиров · 37 г углеводов',
    steps: [
      ['Нарежь грудку и лук', 'Нарежь {chicken} грудки кубиками и измельчи {onion} лука. Слей жидкость с нута и отмерь {chickpea} нута без заливки.'],
      ['Сделай томатную основу', 'Прогрей лук в {oil} масла до мягкости. Вмешай {paprika} паприки, {salt} соли и {tomato} резаных томатов.'],
      ['Потуши курицу с нутом', 'Добавь курицу и нут. Готовь при слабом кипении, помешивая. Если соус слишком густой, влей немного воды. ' + ready],
    ],
  },
  {
    id: 'curry', name: 'Карри с йогуртом', subtitle: 'Томатный соус с мягкой кислинкой',
    source: ["Swasthi’s Recipes", 'https://www.indianhealthyrecipes.com/chicken-curry/'],
    photo: ['b', 0], time: 30, filters: [],
    base: [['chicken',400],['yogurt',120],['tomato',180],['onion',80],['oil',12],['curry',6],['salt',2]],
    nutrition: '≈ 360 ккал · 49 г белка · 13 г жиров · 12 г углеводов',
    steps: [
      ['Подготовь курицу и соус', 'Нарежь {chicken} грудки кубиками, измельчи {onion} лука и отмерь {yogurt} йогурта.'],
      ['Приготовь основу карри', 'Размягчи лук в {oil} масла на среднем огне. Вмешай {curry} карри, {salt} соли и {tomato} томатов. Дай соусу прогреться.'],
      ['Потуши курицу и вмешай йогурт', 'Добавь кубики в томатную основу и готовь при слабом кипении. ' + ready + ' Сними сковороду с огня и вмешай йогурт.'],
    ],
  },
  {
    id: 'teriyaki', name: 'В соусе терияки', subtitle: 'Соевый соус, имбирь и мёд',
    source: ['Cooking Classy', 'https://www.cookingclassy.com/teriyaki-chicken/'],
    photo: ['b', 1], time: 20, filters: [],
    base: [['chicken',400],['oil',12],['soy',30],['honey',20],['ginger',8],['garlic',6],['starch',5]],
    nutrition: '≈ 340 ккал · 47 г белка · 11 г жиров · 13 г углеводов',
    steps: [
      ['Нарежь курицу и смешай соус', 'Нарежь {chicken} грудки. Смешай {soy} соевого соуса, {honey} мёда, {ginger} имбиря, {garlic} чеснока и {starch} крахмала с {water} холодной воды.'],
      ['Обжарь кубики', 'Разогрей {oil} масла, выложи курицу в один слой. Переворачивай кубики, когда подрумянятся.'],
      ['Загусти терияки', 'Размешай соус и вылей в сковороду. Помешивай, пока он не покроет кубики блестящим слоем. ' + ready],
    ],
  },
  {
    id: 'parmesan', name: 'В корочке из пармезана', subtitle: 'Хрустящие кубики из духовки',
    source: ['Snackworks', 'https://www.snackworks.com/recipes/ritz-parmesan-crusted-chicken-bites-357152/'],
    photo: ['b', 2], time: 30, filters: ['oven'],
    base: [['chicken',400],['egg',50],['panko',55],['parmesan',35],['oil',7],['salt',2]],
    nutrition: '≈ 470 ккал · 57 г белка · 17 г жиров · 21 г углеводов',
    steps: [
      ['Подготовь панировку', 'Разогрей духовку до 210 °C. Нарежь {chicken} грудки. Взбей {egg} яйца, а в другой миске смешай {panko} сухарей, {parmesan} тёртого пармезана и {salt} соли.'],
      ['Покрой кубики крошкой', 'Обмакни кусочки в яйцо, обваляй в панировке и разложи по противню. Слегка смажь их {oil} масла.'],
      ['Запеки до корочки', 'Запекай до румяной корочки, примерно 15 минут. При необходимости переверни в середине приготовления. ' + ready],
    ],
  },
];
const filterLabels = {pan:'На сковороде', legumes:'С бобовыми', oven:'В духовке'};
const wellnessRecipes = recipes.filter(recipe => recipe.wellness);
function validManualValue(n) {
  return Number.isFinite(n) && n >= 0.01 && n <= 100000 && Math.abs(n*100-Math.round(n*100)) < 1e-8;
}
function readPreferences() {
  try {
    const data = JSON.parse(localStorage.getItem('meal-preview')) || {};
    return {
      home: Array.isArray(data.home) ? [...new Set(data.home.filter(key => typeof key === 'string'))] : [],
      favorites: Array.isArray(data.favorites) ? [...new Set(data.favorites.filter(key => typeof key === 'string'))] : [],
      preferred: Object.fromEntries(Object.entries(data.preferred || {}).filter(([,shop]) => [0,1,2].includes(shop))),
      city: typeof data.city==='string' && data.city.trim() && data.city.length<=45 ? data.city.trim() : 'Химки',
      district: typeof data.district==='string' && data.district.length<=45 ? data.district.trim() : 'Ивакино',
      portions: Number.isInteger(data.portions) && data.portions >= 1 && data.portions <= 12 ? data.portions : 2,
      offers: Array.isArray(data.offers) ? data.offers.filter(offer => offer && typeof offer.key==='string' && offer.key.length>0 && offer.key.length<=128 && [0,1,2].includes(offer.shop) && typeof offer.point==='string' && offer.point.trim().length>0 && offer.point.length<=100 && (offer.brand===undefined || typeof offer.brand==='string' && offer.brand.length<=60) && typeof offer.area==='string' && offer.area.length<=256 && typeof offer.date==='string' && /^\d{4}-\d{2}-\d{2}$/.test(offer.date) && validManualValue(offer.price) && validManualValue(offer.size)).map(offer=>({key:offer.key,shop:offer.shop,point:offer.point,brand:offer.brand||'',area:offer.area,date:offer.date,price:offer.price,size:offer.size})) : [],
      budget: Number.isFinite(data.budget) && data.budget > 0 && data.budget <= 100000 ? data.budget : 0,
    };
  } catch {
    return {};
  }
}
const saved = readPreferences();
const state = {
  home: [], favorites: [], preferred: {}, offers: [], city:'Химки', district:'Ивакино', ...saved,
  portions: saved.portions || 2, budget: saved.budget || 0, filters: new Set(), withPhoto: false, query: '', wellnessQuery: '',
};
let planServingContext=null;
const persist = () => {
  const {home,favorites,preferred,city,district,budget,offers}=state;
  const portions=planServingContext?.defaultPortions??state.portions;
  try {
    localStorage.setItem('meal-preview', JSON.stringify({home, favorites, preferred, city, district, portions, budget, offers}));
  } catch {
    footerNotice('Настройки доступны до закрытия страницы');
  }
};
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const wholeRubles = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:0});
const rublesAndKopecks = new Intl.NumberFormat('ru-RU', {minimumFractionDigits:2, maximumFractionDigits:2});
const money = value => (Number.isInteger(value) ? wholeRubles : rublesAndKopecks).format(value) + ' ₽';
const main = document.querySelector('#main');
const footerNotes = new Set([...(catalogData.length?[]:['Основной каталог временно недоступен']), ...(deliveryData.length?['Яндекс Еда · цены от 30.12.2026']:['База цен временно недоступна'])]);
function footerNotice(message) {
  if (message) footerNotes.add(message);
  document.querySelector('footer span:last-child').textContent = [...footerNotes].join(' · ');
}
footerNotice();
function safeExternalUrl(value) {
  if (typeof value !== 'string') return '';
  try { const url=new URL(value); return url.protocol==='https:' ? url.href : ''; } catch { return ''; }
}
function focusNode(node) {
  if (!node) return;
  if (!node.matches('a,button,input,select,summary,[tabindex]')) node.tabIndex=-1;
  node.focus({preventScroll:true});
}
function renderKeepingSearchDraft({clearBudget=false,clearQuery=false}={}) {
  const form=main.querySelector('#search-form'); const draft=form?new FormData(form):null;
  render(false); const next=main.querySelector('#search-form');
  if (draft && next) for (const [name,value] of draft) {
    if(name==='budget'&&clearBudget||name==='query'&&clearQuery)continue;
    if(next.elements[name])next.elements[name].value=value;
  }
}
const place = document.querySelector('#place');
const locationDialog = document.querySelector('#location-dialog');
let recipeReturn = 'search';

function photo(recipe, column, label, extra = '', decorative = false) {
  const [sheet, row] = recipe.photo || ['original', recipes.indexOf(recipe)];
  return `<div class="photo ${extra}" data-sheet="${sheet}" ${decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label)}"`} style="--column:${column};--row:${row}"><i aria-hidden="true"></i></div>`;
}

function ingredients(recipe, portions=state.portions) {
  return recipe.base.map(([id, amount]) => [id, Math.round(amount * portions / 2 * 10) / 10]);
}

function packCount(amount,size){const ratio=amount/size;const rounded=Math.round(ratio);return Math.max(1,Math.abs(ratio-rounded)<=Number.EPSILON*Math.max(1,Math.abs(ratio))*4?rounded:Math.ceil(ratio));}
function packageFor(id, amount, shop) {
  const [name, unit, sizes, costs] = products[id];
  const count = packCount(amount, sizes[shop]);
  const brand = demoBrands[id]?.[shop];
  return {id, name, brand, shop, count, size:sizes[shop], unit, price:costs[shop] * count};
}

function basket(items) {
  return {items, total: items.reduce((total, item) => total + item.price, 0)};
}

function quotes(recipe) {
  const needed = ingredients(recipe).filter(([id]) => !state.home.includes(id));
  const full = shops.map((_, shop) => ({shop, ...basket(needed.map(([id, amount]) => packageFor(id, amount, shop)))}))
    .sort((a,b) => a.total - b.total);
  const split = basket(needed.map(([id, amount]) => {
    const options = shops.map((_, shop) => packageFor(id, amount, shop)).sort((a,b) => a.price - b.price);
    return options.find(item => item.shop === full[0].shop && item.price === options[0].price) || options[0];
  }));
  const personal = basket(needed.map(([id, amount]) => packageFor(id, amount, state.preferred[id] ?? full[0].shop)));
  return {full, split, personal};
}

function searchForm(wellness) {
  return `<form class="search" id="search-form" ${wellness ? 'data-wellness' : ''}>
    <label>Блюдо<input name="query" type="search" maxlength="100" placeholder="Грудка, борщ, сырники" value="${esc(wellness ? state.wellnessQuery : state.query)}"></label>
    <label>Порции<input name="portions" type="number" min="1" max="12" value="${state.portions}" required></label>
    <label>Бюджет, ₽<input name="budget" type="number" min="0" max="100000" placeholder="Любой" value="${state.budget || ''}"></label>
    <button class="primary">Найти →</button>
  </form>`;
}

const categoryLabels = {
  main:'Основное блюдо', soup:'Суп', dessert:'Десерт', snack:'Закуска', breakfast:'Завтрак',
  bread:'Выпечка', side:'Гарнир', salad:'Салат', sauce:'Соус', drink:'Напиток',
};
const worldById = new Map(catalogData.map(recipe => [recipe.id, recipe]));
const normalizeSearch = value => String(value || '').toLowerCase().replace(/ё/g, 'е')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const searchAliases = Object.assign(Object.create(null), Object.fromEntries(Object.entries({
  'картофель':['картошка','картошкой','картошку','картошки','картошке','картошек','картофелем','картофеля','картофелю','картофеле'],
  'сырники':['сирники'],'яйцо':['яйца','яиц','яйцом','яйцу'],'сыр':['сыра','сыры','сыром','сыру'],'рис':['риса','рисом','рису'],'лук':['лука','луком','луку'],'перец':['перца','перцем','перцу','перце'],'соль':['соли','солью'],'мед':['меда','медом','меду'],'говядина':['говядиной'],
}).flatMap(([base,forms])=>forms.map(form=>[form,base]))));
const wordMatches = (word, entry) => word === entry ||
  (word.length >= 5 && entry.startsWith(word) && entry.length - word.length <= 2);

function searchWords(value) {
  return normalizeSearch(value).split(' ').filter(word => word.length > 1 && !['для','как','на','или','из','под'].includes(word))
    .map(word => searchAliases[word] || word)
    .map(word => /[а-я]/.test(word) && word.length > 4
      ? word.replace(/(иями|ами|ями|ыми|ими|ого|ому|ыми|ая|яя|ое|ее|ые|ие|ую|юю|ов|ей|ом|ям|ах|ях|а|я|у|ю|ы|и|о|е)$/u, '')
      : word);
}

const catalogSearch = catalogData.map(recipe => ({
  recipe,
  title: searchWords([recipe.name, recipe.en, recipe.id === 'u-mercimek-corbasi' ? 'чечевичный суп суп из чечевицы' : ''].filter(Boolean).join(' ')),
  tags: searchWords([categoryLabels[recipe.category], recipe.country].filter(Boolean).join(' ')),
  ingredients: searchWords(recipe.ingredients.map(item => Array.isArray(item) ? item[0] : item).join(' ')),
}));
let highlights = [];
let resultLimit = 24;

const homeRecipeGroups = [
  ['u-syrniki', 'u-shakshuka'],
  ['u-borscht', 'u-mercimek-corbasi', 'u-gazpacho'],
  ['paprika', 'cream', 'veg', 'lemon', 'broccoli', 'tray', 'chickpea'],
  ['w-177da33f6d5795', 'u-horiatiki-salata', 'u-shopska-salata'],
  ['u-draniki', 'u-schwaebischer-kartoffelsalat'],
  ['u-appelkaka', 'u-anzac-biscuits'],
];
const balancedCatalog = {
  'u-mercimek-corbasi': ['legumes'],
  'u-horiatiki-salata': [],
  'u-shopska-salata': [],
  'u-gazpacho': [],
  'u-shakshuka': ['pan'],
  'u-ratatouille': ['pan'],
  'u-hummus': ['legumes'],
  'u-tabbouleh': [],
  'u-rice-and-peas': ['legumes'],
};
const moreHomeRecipeIds = [
  'u-spaghetti-carbonara', 'u-ratatouille', 'u-hummus', 'u-goulash',
  'u-plov-uzbekskiy', 'u-shepherds-pie', 'u-rice-and-peas', 'u-french-onion-soup',
];
const discoveryRecipeIds = ['u-fattoush', 'u-gallo-pinto', 'u-cachapas', 'u-tabbouleh', 'u-chorreadas'];
let batchesUntilDiscovery = 2;

function shuffleHighlights() {
  const previous = new Set(highlights.map(recipe => recipe.id));
  const selectedIds = new Set();
  const groups = batchesUntilDiscovery === 0
    ? [...homeRecipeGroups.slice(0, -1), discoveryRecipeIds]
    : batchesUntilDiscovery === 1
      ? [...homeRecipeGroups.slice(0, -1), moreHomeRecipeIds]
      : homeRecipeGroups;
  batchesUntilDiscovery = batchesUntilDiscovery === 0 ? 2 : batchesUntilDiscovery - 1;
  highlights = groups.map(group => {
    const choices = group.map(id => worldById.get(id) || recipes.find(recipe => recipe.id === id))
      .filter(recipe => recipe && !selectedIds.has(recipe.id));
    const fresh = choices.filter(recipe => !previous.has(recipe.id));
    const available = fresh.length ? fresh : choices;
    const recipe = available[Math.floor(Math.random() * available.length)];
    if (recipe) selectedIds.add(recipe.id);
    return recipe;
  }).filter(Boolean);
}

function searchWorld(query) {
  const words = searchWords(query);
  if (!words.length) return [];
  const matches = (word, field) => field.some(entry => wordMatches(word, entry));
  return catalogSearch.map(({recipe,title,tags,ingredients}) => {
    const titleHits = words.filter(word => matches(word,title)).length;
    const knownHits = words.filter(word => matches(word,title) || matches(word,tags)).length;
    const found = words.every(word => matches(word,title) || matches(word,tags) || matches(word,ingredients));
    return {recipe, score: found ? 3 * titleHits + knownHits + Number(recipe.lang === 'ru') : 0};
  }).filter(entry => entry.score > 0)
    .sort((a,b) => b.score - a.score)
    .map(entry => entry.recipe);
}

const failedPhotos = new Set();

function hasCatalogPhoto(recipe) {
  return Boolean(homeStepPhotos[recipe.id] || homeCoverPhotos[recipe.id] ||
    safeExternalUrl(recipe.photo?.url) && !failedPhotos.has(recipe.id));
}

function catalogPhoto(recipe, extra = '', decorative=false) {
  const step = homeStepPhotos[recipe.id];
  const local = homeCoverPhotos[recipe.id] ||
    (step && [step[0], step[1] + (recipe.id === 'u-appelkaka' ? 4 : recipe.steps.length - 1)]);
  if (local) {
    const frame = local[1];
    return `<div class="photo step-photo ${extra}" ${decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(recipe.name)}"`}
      style="--step-sheet:url('${local[0]}.jpg');--column:${frame % 4};--row:${Math.floor(frame / 4)}"><i aria-hidden="true"></i></div>`;
  }
  // A confirmed photo match should not disclose the chosen dish to an image host.
  if (recipeReturn==='photo' && pageName()==='recipe') return '';
  if (!safeExternalUrl(recipe.photo?.url) || failedPhotos.has(recipe.id)) return '';
  return `<div class="photo catalog-photo ${extra}" data-category="${esc(recipe.category)}">
    <img src="${esc(safeExternalUrl(recipe.photo.url))}" data-recipe-photo="${esc(recipe.id)}" alt="${decorative?'':esc(recipe.photo.alt||recipe.name)}"
      loading="${extra ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">
  </div>`;
}

function catalogCredit(recipe) {
  const photoCredit = homeStepPhotos[recipe.id] || homeCoverPhotos[recipe.id] ? '<p class="hint">Изображение блюда создано ИИ.</p>' : recipe.photo && recipeReturn!=='photo'
    ? `<p class="hint">Фото · ${esc(recipe.photo.author)} · ${esc(recipe.photo.license)} · <a href="${esc(safeExternalUrl(recipe.photo.source||recipe.photo.url)||safeExternalUrl(recipe.photo.url)||'#')}" target="_blank" rel="noopener">источник снимка</a></p>`
    : '';
  if (!recipe.source) {
    return `<p class="hint recipe-source">Рецепт и данные · <a href="https://theunitools.com/ru/data" target="_blank" rel="noopener">UniTools</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>. Адаптировано для каталога.</p>${photoCredit}`;
  }
  const credit = recipe.id === 'w-177da33f6d5795' ? 'Адаптированный рецепт' : 'Машинный перевод';
  return `<p class="hint recipe-source">${credit} · <a href="${esc(safeExternalUrl(recipe.source)||'#')}" target="_blank" rel="noopener">оригинал в Викиучебнике</a> · <a href="${esc(safeExternalUrl(recipe.source)?safeExternalUrl(recipe.source)+'?action=history':'#')}" target="_blank" rel="noopener">авторы</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</p>${photoCredit}`;
}

function stepWord(count) {
  if (count % 100 >= 11 && count % 100 <= 14) return 'шагов';
  if (count % 10 === 1) return 'шаг';
  return [2,3,4].includes(count % 10) ? 'шага' : 'шагов';
}

function renderFavorites() {
  const cards = [...state.favorites].reverse().map(id => {
    const recipe = worldById.get(id);
    if (recipe) return catalogCard(recipe);
    const chicken = recipes.find(item => item.id === id);
    return chicken ? culinaryCard(chicken, false) : '';
  }).join('');
  main.innerHTML = `<section class="aux"><div class="section-head"><h1>Избранное</h1></div>
    ${cards ? `<div class="grid">${cards}</div>` : '<div class="panel"><p>Нажми «Сохранить рецепт» в карточке блюда, чтобы найти его здесь.</p><a class="back" href="#search">Выбрать рецепт →</a></div>'}</section>`;
}

function catalogTime(recipe) {
  if(Number.isFinite(recipe.time)){
    const knownWait=typeof recipe.waiting==='string'?esc(recipe.waiting):{'u-gravlaks':'выдержка 48 ч в холодильнике','u-pizza-margherita':'ферментация около 24 ч','u-sauerbraten':'маринование 3–5 дней','u-tiramisu':'охлаждение не менее 6 ч'}[recipe.id];
    const longestStep=Math.max(0,...recipe.steps.map(step=>Array.isArray(step)&&Number.isFinite(step[1])?step[1]:0));
    return `≈ ${recipe.time} мин по источнику${knownWait?' + '+knownWait:longestStep>recipe.time?' · есть длительные этапы':''}`;
  }
  return recipe.waiting ? 'Общее время неизвестно · ожидание '+esc(recipe.waiting) : recipe.time ? esc(recipe.time) : '';
}

function catalogCard(recipe) {
  const meta = [catalogTime(recipe) || recipe.steps.length + ' ' + stepWord(recipe.steps.length), recipe.country && esc(recipe.country)].filter(Boolean);
  return `<a class="card" href="#recipe/${esc(recipe.id)}" data-recipe-link>
    ${catalogPhoto(recipe,'',true)}
    <div class="card-info"><p class="category">${categoryLabels[recipe.category]}</p><h3 lang="${esc(recipe.lang||'ru')}">${esc(recipe.name)}</h3>
    <div class="card-meta"><span>${meta.join(' · ')}</span><strong>Рецепт →</strong></div></div>
  </a>`;
}

function culinaryCard(recipe, wellness, suggestion = false) {
  return `<a class="card" href="#recipe/${recipe.id}" data-recipe-link>
    ${photo(recipe,0,'Куриная грудка '+recipe.name.toLowerCase(),'',true)}
    <div class="card-info"><h3>${suggestion ? `Курица ${recipe.name.toLowerCase()}` : recipe.name}</h3><p class="hint">${wellness ? recipe.wellness : recipe.subtitle}</p>
    <div class="card-meta"><span>${recipe.time} мин · ${state.portions} порц.</span><strong>Рецепт →</strong></div>
    </div></a>`;
}

function renderDiscovery(wellness) {
  const query = wellness ? state.wellnessQuery : state.query;
  const chickenTerm = normalizeSearch(query);
  const isExactChickenCollection = /^(?:курин(?:ая|ую|ой) )?грудк[ауи](?: (?:нарезанная |нарезанную )?кубик(?:ами|ом))?$/.test(chickenTerm);
  const chickenQuery = isExactChickenCollection || /^(?:курица|курицу|куриное филе)$/i.test(query);
  const activeCulinary = wellness ? wellnessRecipes : recipes;
  const words = searchWords(query);
  const curated = activeCulinary.filter(recipe => {
    if (wellness && ![...state.filters].every(filter => recipe.filters.includes(filter))) return false;
    if (!query) return wellness || Boolean(state.budget) || Boolean(window.MealCooking?.hasActiveFilters?.());
    if (chickenQuery) return true;
    const terms = searchWords(['курица куриная грудка кубиками филе', recipe.name, recipe.subtitle,
      ...recipe.base.map(([id]) => products[id][0])].join(' '));
    return words.length > 0 && words.every(word => terms.some(term => wordMatches(word, term)));
  }).sort((a,b) => Number(state.favorites.includes(b.id)) - Number(state.favorites.includes(a.id)));
  const exploring = !wellness && !query && !state.budget && !window.MealCooking?.hasActiveFilters?.();
  const matches = exploring ? highlights : wellness
    ? (query ? searchWorld(query) : Object.keys(balancedCatalog).map(id => worldById.get(id)).filter(Boolean))
      .filter(recipe => Object.prototype.hasOwnProperty.call(balancedCatalog, recipe.id) &&
        [...state.filters].every(filter => balancedCatalog[recipe.id].includes(filter)))
    : isExactChickenCollection ? [] : query ? searchWorld(query) : catalogData;
  const results = state.withPhoto && !wellness && !exploring ? matches.filter(hasCatalogPhoto) : matches;
  const featuredChicken = exploring ? highlights.find(recipe => !worldById.has(recipe.id)) : curated[0] || (wellness ? recipes[2] : null);
  const featuredWorld = results.find(hasCatalogPhoto);
  const featured = featuredChicken ? photo(featuredChicken,0,featuredChicken.name,'hero-art',true)
    : (featuredWorld && catalogPhoto(featuredWorld,'hero-art',true)) || photo(recipes[0],0,recipes[0].name,'hero-art',true);
  const priceFilter = recipe => !state.budget || !shoppingItems(recipe).length ||
    priceBaskets(recipe).some(offer => offer.total <= state.budget);
  const filteredCurated = exploring ? curated : applyPersonalFilters(curated.filter(priceFilter));
  const filteredResults = exploring ? results : applyPersonalFilters(results.filter(priceFilter));
  const resultCount = filteredCurated.length + filteredResults.length;
  const heading = exploring || wellness && !query ? 'Идеи на сегодня' : 'Результаты поиска';
  main.innerHTML = `<section class="hero">
    ${featured}
    <h1>${wellness ? 'ЗОЖ на каждый день' : 'Что готовим сегодня?'}</h1>
    <p>${wellness ? 'Блюда с овощами, бобовыми и другими источниками белка. Выбери способ приготовления или найди ингредиент.' : `В каталоге ${new Intl.NumberFormat('ru-RU').format(catalogData.length + recipes.length)} рецептов. Ищи по блюду или ингредиентам.`}</p>
    ${searchForm(wellness)}
  </section>
  ${window.MealCooking?.renderFilters?.(MealApp)||''}
  <section id="results" aria-labelledby="results-title">
    <div class="section-head"><h2 id="results-title">${heading}</h2>
      ${exploring ? '<button class="muted-button" type="button" data-shuffle>Другие идеи</button>' : `<p class="hint">Рецептов: ${resultCount}</p>`}
    </div>
    ${wellness ? `<div class="filters search-filters">${Object.entries(filterLabels).map(([id,label]) => `<button class="chip" data-filter="${id}" aria-pressed="${state.filters.has(id)}">${label}</button>`).join('')}</div>` : ''}
    ${!exploring && !wellness ? '<button class="reset-link" data-reset-search>← К идеям на сегодня</button>' : ''}
    ${!exploring && !wellness ? `<button class="chip" data-with-photo aria-pressed="${state.withPhoto}">Только с фото</button>` : ''}
    ${state.budget ? `<p class="hint search-note">Только блюда с полными корзинами по сохранённым ценам (или все продукты дома). ${esc(activeSnapshotLabel() || 'Автоматическая база цен недоступна.')} Неизвестные цены не считаются нулевыми.</p><button class="reset-link" data-clear-budget>Убрать бюджет</button>` : ''}
    <div class="grid">${filteredCurated.map(recipe => culinaryCard(recipe, wellness)).join('')}${filteredResults.slice(0,resultLimit).map(recipe => worldById.has(recipe.id) ? catalogCard(recipe) : culinaryCard(recipe, false, true)).join('')}</div>
    ${filteredResults.length > resultLimit ? '<button class="muted-button more-results" type="button" data-more>Показать ещё</button>' : ''}
    ${resultCount ? '' : `<div class="panel"><p>${state.budget ? 'Нет рецептов с подтверждённой полной корзиной в пределах бюджета. Возможно, не хватает цен или точных количеств. Убери бюджет или внеси цены в разделе «Покупки» в рецепте.' : 'Ничего не найдено. Попробуй другое название или ингредиент.'}</p>${wellness ? '<button class="muted-button" data-reset-search>Сбросить фильтры</button>' : ''}</div>`}
  </section>`;
}

function escapePlace() {
  return esc([state.city, state.district].filter(Boolean).join(' · '));
}

function basketItems(items, favorites = false) {
  if (!items.length) return '<p class="hint">Все ингредиенты есть дома.</p>';
  return items.map(item => `<div class="basket-item">
    <div>${item.name}<small class="product-meta">${item.brand ? `Марка: ${item.brand} · ` : ''}${item.count} × ${item.size} ${item.unit} · ${shops[item.shop]}</small></div>
    <strong>${money(item.price)}</strong>
  </div>${favorites ? `<div class="filters" aria-label="Предпочтение для продукта ${item.name}">
    ${shops.map((shop, index) => `<button class="chip" data-prefer="${item.id}/${index}" aria-pressed="${state.preferred[item.id] === index}">${shop}</button>`).join('')}
  </div>` : ''}`).join('');
}

function renderRecipe(recipe) {
  const {full, split, personal} = quotes(recipe);
  const [best, ...others] = full;
  const hasPreference = personal.items.some(item => state.preferred[item.id] !== undefined);
  const openPanels = new Set([...main.querySelectorAll('details[open]')].map(entry => entry.id));
  const sameRecipe = main.querySelector('[data-recipe]')?.dataset.recipe === recipe.id;
  main.innerHTML = `<a class="back" href="#${recipeReturn}">${recipeReturn==='photo'?'← К расчёту по фото':'← К рецептам'}</a>
  <section class="recipe-top" data-recipe="${recipe.id}">
    <div class="panel">
      <p class="hint">Куриная грудка кубиками</p><h1>${recipe.name}</h1><p>${recipe.time} мин · ${recipe.subtitle}</p>
      <form class="recipe-controls" id="recipe-form">
        <label>Порции<input name="portions" type="number" min="1" max="12" value="${state.portions}" required></label>
        <button class="muted-button">Обновить</button>
      </form>
      ${planServingContext?.from==='photo'?'<p class="hint">Порции из расчёта по фото. Настройки порций не изменятся.</p>':planServingContext?'<p class="hint">Порции из недельного плана. Изменения здесь не изменяют сам план.</p>':''}
      <p class="hint">Примерно на порцию · ${recipe.nutrition}</p>
      <p class="recipe-source hint">Идея рецепта · <a href="${recipe.source[1]}" target="_blank" rel="noopener">${recipe.source[0]} ↗</a></p>
      <div class="actions"><a class="primary" href="#cook/${recipe.id}/1">Начать готовить →</a>
      <button class="chip" data-favorite="${recipe.id}" aria-pressed="${state.favorites.includes(recipe.id)}">${state.favorites.includes(recipe.id) ? 'Сохранено' : 'Сохранить рецепт'}</button><a class="chip" href="#plan/${recipe.id}">В меню недели</a></div>
    </div>
    ${photo(recipe, 0, recipe.name)}
  </section>
  <div class="column-layout">
    <section class="panel"><h2>Ингредиенты</h2><p class="hint">Отметь то, что уже есть.</p>
    <div class="ingredients">${ingredients(recipe).map(([id, amount]) => ingredientRow(id, amount)).join('')}</div></section>
    <section class="panel"><h2>Покупки</h2>
    ${renderStoreSources()}
    ${renderPrices(recipe)}
    <details class="demo-prices" id="demo-prices" ${openPanels.has('demo-prices') ? 'open' : ''}>
      <summary>Пример расчёта корзины</summary>
      <div><p class="hint">Цены, упаковки и марки здесь условные. Для покупок проверь стоимость и наличие в выбранной точке.</p>
    ${!best.items.length ? '<p class="measure">Все продукты есть дома. Покупки не нужны.</p>' : ''}
    <div class="stack" ${best.items.length ? '' : 'hidden'}>
      <details id="best" ${(!sameRecipe || openPanels.has('best')) ? 'open' : ''}><summary>Самая дешёвая · ${shops[best.shop]} · ${money(best.total)}</summary><div>${basketItems(best.items)}</div></details>
      <details id="personal" ${openPanels.has('personal') ? 'open' : ''}><summary>По твоим предпочтениям · ${money(personal.total)}</summary>
      <div><p class="hint">${hasPreference ? 'Выбор магазина для каждого продукта сохраняется.' : 'Выбери магазин для нужного продукта. Приложение запомнит выбор.'}</p>${basketItems(personal.items,true)}</div></details>
      <details id="others" ${openPanels.has('others') ? 'open' : ''}><summary>Другие магазины</summary>
      <div>${others.map(offer => `<details class="other-basket" id="shop-${offer.shop}" ${openPanels.has('shop-' + offer.shop) ? 'open' : ''}><summary>${shops[offer.shop]} · ${money(offer.total)}</summary><div>${basketItems(offer.items)}</div></details>`).join('')}</div></details>
      ${split.total < best.total ? `<details id="split" ${openPanels.has('split') ? 'open' : ''}><summary>В нескольких магазинах · ${money(split.total)}</summary>
      <div><p class="hint">Экономия ${money(best.total - split.total)}</p>${basketItems(split.items)}</div></details>` : ''}
    </div></div></details></section>
  </div>`;
}

function renderStoreSources() {
  const localArea = normalizeSearch(state.city) === 'химки' && normalizeSearch(state.district) === 'ивакино';
  return `<div class="store-prices">
    <p class="hint">Для актуальной цены и наличия выбери магазин или адрес доставки на сайте сети.</p>
    <ul class="store-links">
      ${storeSources.map(([name, address, url]) => `<li><a href="${name === 'ВкусВилл' && !localArea ? 'https://vkusvill.ru/shops/' : url}" target="_blank" rel="noopener">${name} <span aria-hidden="true">↗</span></a>
        ${localArea ? `<small class="hint">${address}</small>` : ''}</li>`).join('')}
    </ul>
  </div>`;
}

function ingredientRow(id, amount) {
  const [name, unit] = products[id];
  return `<div class="ingredient"><span>${name}${amount ? ` · ${amount} ${unit}` : ''}</span>
    <label><input type="checkbox" aria-label="Есть дома · ${esc(name)}" data-home="${id}" ${state.home.includes(id) ? 'checked' : ''}> Есть дома</label></div>`;
}

function renderCook(recipe, page) {
  const index = Math.min(Math.max((Math.trunc(Number(page)) || 1) - 1, 0), recipe.steps.length - 1);
  const [title, template] = recipe.steps[index];
  const amounts = Object.fromEntries(ingredients(recipe));
  const text = template.replace(/\{(\w+)\}/g, (_, id) => id === 'water' ? `${state.portions * 25} мл` : `${amounts[id]} ${products[id][1]}`);
  const last = index === recipe.steps.length - 1;
  main.innerHTML = `<article class="cook">
    <a class="back" href="#recipe/${recipe.id}">← К рецепту</a>
    <div class="panel"><p class="hint">Шаг ${index + 1} из ${recipe.steps.length} · ${recipe.name}</p>
      <h1>${title}</h1>${photo(recipe, index + 1, title)}
      <p class="measure">${text}</p>
      ${window.MealCooking?.renderTimer?.(MealApp,recipe,index)||''}
      ${last ? '<p class="hint">Источник температуры · <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noopener">FoodSafety.gov</a></p>' : ''}
      <div class="actions">${index ? `<a class="muted-button" href="#cook/${recipe.id}/${index}">← Назад</a>` : '<span></span>'}
      <a class="primary" href="${last ? `#recipe/${recipe.id}` : `#cook/${recipe.id}/${index + 2}`}">${last ? 'Готово' : 'Дальше →'}</a></div>
    </div></article>`;
}

const unitNames = {g:'г', kg:'кг', ml:'мл', l:'л', tsp:'ч. л.', tbsp:'ст. л.', piece:'шт.', pinch:'щепотка', clove:'зубч.', sprig:'вет.', slice:'ломт.'};
const roundedFraction = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:2});
const fraction = {format(n) {
  return n>0 && n<0.01 ? n.toLocaleString('ru-RU',{maximumSignificantDigits:3}) : roundedFraction.format(n);
}};
const sharedPantry=new Map([['растительное масло','oil'],['подсолнечное масло','oil'],['масло растительное','oil'],['масло подсолнечное','oil'],['соль','salt'],['паприка','paprika'],['паприка молотая','paprika'],['чеснок','garlic']]);
function pantryKey(name,key){return sharedPantry.get(normalizeSearch(name))||key;}
function pantryHas(name,key){return state.home.includes(key)||state.home.includes(pantryKey(name,key));}

function shoppingItems(recipe, portions=state.portions, {includeHome=false}={}) {
  if (recipe.base) {
    return ingredients(recipe,portions).filter(([id]) => includeHome || !state.home.includes(id)).map(([id, amount]) => {
      const [name, unit] = products[id];
      return {key: id, name, unit, amount};
    });
  }
  const ratio = Number(recipe.servings) > 0 ? portions / Number(recipe.servings) : 1;
  return recipe.ingredients.flatMap((item, index) => {
    const key=recipe.id+'/'+index;
    if(!Array.isArray(item))return includeHome||!pantryHas(item,key)?[{key,name:item,unit:'шт.',amount:null}]:[];
    const [name, quantity, unit, rule] = item;
    const multiplier = rule === 'fixed' ? 1 : rule === 'damped' ? Math.sqrt(ratio) : ratio;
    const conversion = ['kg', 'l'].includes(unit) ? 1000 : 1;
    const saleUnit = {kg:'г', l:'мл'}[unit] || unitNames[unit] || 'шт.';
    if(!includeHome&&pantryHas(name,key))return [];
    return [{key, name, unit: saleUnit, amount: quantity === null ? null : quantity * multiplier * conversion}];
  });
}

const areaKey = () => JSON.stringify([normalizeSearch(state.city), normalizeSearch(state.district)]);
const today = () => new Date().toLocaleDateString('sv-SE');

const deliveryPoints = ['Ивакино, 33А', 'Береговая, 1А', 'Береговая, 1А', 'Ивакино, 8К'];
const deliveryNames = ['Магнит', 'Пятёрочка', 'ВкусВилл Экспресс'];
const snapshotLabel = 'Яндекс Еда · 30.12.2026';
const priceCatalog = deliveryData.map(([pointId, category, name, price, oldPrice, size, unit]) => ({
  shop: Math.min(pointId, 2), pointId, point: deliveryPoints[pointId], category, name,
  price, oldPrice, size, unit, search: normalizeSearch(name)
}));
const priceView={query:'',point:'',limit:40};
const currentLocation=()=>({city:state.city,district:state.district});
let activePriceMemo;
function importedSnapshot(){return window.MealPriceImport?.getMatchingSnapshot?.(currentLocation(),normalizeSearch)||null;}
function activePriceRows(allowArchiveOutside=false){
  if(!activePriceMemo){const imported=importedSnapshot();const rows=imported?window.MealPriceImport.getMatchingRows(currentLocation(),normalizeSearch):null;activePriceMemo={imported,rows:rows||null};}
  if(activePriceMemo.imported)return activePriceMemo.rows||[];
  return inDeliveryArea()||allowArchiveOutside?priceCatalog:[];
}
function snapshotAgeLabel(date){const age=Math.floor((Date.parse(today()+'T00:00:00Z')-Date.parse(date+'T00:00:00Z'))/86400000);return age>7?' · старше 7 дней':'';}
function activeSnapshotLabel(){
  const im=importedSnapshot();
  return im?`Импорт ${im.source.label} · ${im.date} (снимок, не актуальные цены)${snapshotAgeLabel(im.date)}` : inDeliveryArea() && deliveryData.length ? snapshotLabel+' (архив)' : '';
}
function shopLabel(row){return row.shopName||deliveryNames[row.shop]||shops[row.shop]||'Магазин';}
function displayPoint(row){return `${shopLabel(row)} · ${row.point}`;}
function currentOffers(items){
  const wanted=new Map(items.filter(item=>item&&Number.isFinite(item.amount)&&item.amount>0).map(item=>[item.key,item]));
  return state.offers.filter(o=>o.area===areaKey()&&o.date===today()&&wanted.has(o.key)).map(o=>({...o,shopName:shops[o.shop],sourceLabel:'Ручная запись',snapshotDate:o.date,total:packCount(wanted.get(o.key).amount,o.size)*o.price})).concat(deliveryOffers([...wanted.values()]));
}

const breastFillet = /^(кубики из филе грудки петелинка|филе (куриное петелинка без кожи|цыпленка бройлера (петелинка малое|латифа халяль без кожи)|вкусвилл грудки цыпленка бройлера вес|грудки цыпленка (халяль вес|на зерновом откорме)))/;

function priceRows() {
  const words = normalizeSearch(priceView.query).split(' ');
  const breast = words.some(w => /^грудк/.test(w)) && !words.some(w => /^индей/.test(w));
  const terms = breast ? words.filter(w => !/^(грудк|курин|куриц|цыплен|кубик)/.test(w)) : words;
  const rows=activePriceRows(true);
  const matches = rows.filter(item =>
    (!priceView.point || String(item.pointId) === String(priceView.point)) &&
    (!breast || breastFillet.test(item.search) || /^грудка куриная петелинка/.test(item.search) || item.imported&&/грудк/.test(item.search)&&/курин|куриц|цыплен/.test(item.search)) &&
    terms.every(word => item.search.includes(word)));
  if (breast) matches.sort((a,b) => {
    const rank = item => words.some(w => w.startsWith('кубик')) && item.search.startsWith('кубики') ? 0 : 1;
    return rank(a)-rank(b) || a.price/a.size-b.price/b.size;
  });
  const visible = matches.slice(0, priceView.limit);
  const status=main.querySelector('#price-status');if(status)status.textContent=`Найдено предложений · ${matches.length}`;
  return `<ul class="price-list">${visible.map(item => {
      const rate = item.unit === 'шт' ? '' : ' · ' + money(item.price * 1000 / item.size) + (item.unit === 'г' ? '/кг' : '/л');
      return `<li><div>${esc(item.name)}<small class="product-meta">${esc(displayPoint(item))}</small>
        <small class="product-meta">${fraction.format(item.size)} ${item.unit}${rate}</small></div>
        <strong>${money(item.price)}${item.oldPrice ? `<del>${money(item.oldPrice)}</del>` : ''}</strong></li>`;
    }).join('')}</ul>
    ${matches.length > visible.length ? '<button class="muted-button" data-next-prices>Показать ещё</button>' : ''}`;
}

function renderPriceCatalog(){
  const snapshot=importedSnapshot(),rows=activePriceRows(true);
  const points=[...new Map(rows.map(row=>[String(row.pointId),displayPoint(row)])).entries()];
  if(priceView.point&&!points.some(([id])=>id===priceView.point))priceView.point='';
  main.innerHTML=`<section class="panel aux"><h1>${snapshot?'Цены · '+esc(snapshot.city):'Цены в Химках'}</h1>
    <p class="hint">${snapshot?`Импортированный снимок: ${esc(snapshot.source.label)} · ${esc(snapshot.date)}${snapshotAgeLabel(snapshot.date)}. ${esc(snapshot.city)} · ${esc(snapshot.district)}. Цены не проверяются в реальном времени.`:deliveryData.length?`Архивный снимок: ${snapshotLabel}. Цены доставки в Ивакино по указанным адресам. Акции и наличие могли измениться.${inDeliveryArea()?'':' Это не цены рядом с выбранным местом.'}`:'База цен временно недоступна.'}</p>
    <p><a class="back" href="#price-import">Импортировать или обновить базу цен →</a></p>
    <form class="price-search" id="price-search"><label>Товар или марка<input type="search" name="product" maxlength="100" placeholder="Например, творог" value="${esc(priceView.query)}"></label>
    <label>Витрина и адрес доставки<select name="point"><option value="">Все адреса</option>${points.map(([id,label])=>`<option value="${esc(id)}" ${id===priceView.point?'selected':''}>${esc(label)}</option>`).join('')}</select></label></form>
    <p id="price-status" class="hint" role="status" aria-live="polite"></p><div id="price-results"></div></section>`;
  main.querySelector('#price-results').innerHTML=priceRows();
}

const productRules = [
  [/^(филе куриной грудки|куриная грудка|куриное филе|филе курицы)( кубиками)?$/, breastFillet],
  [/^яйц(о|а)( куриные| куриное| без скорлупы)?$/, /^яйц(о|а) (курин|красная цена курин)/],
  [/^ванильный сахар$/, /^сахар ванильный /],
  [/^укроп$/, /^укроп (?!и )/],
  [/^тимьян$/, /^тимьян 30 г/],
  [/^брынза$/, /^сыр .*брынза /],
  [/^фета$/, /^сыр .*фета /],
  [/^кинза$/, /^кинза /],
  [/^оливки$/, /^оливки .*без косточки /],
  [/^вода( или бульон)?$/, /^вода питьевая (святой источник|шишкин лес|моя цена) негазированная [0-9]/],
  [/^петрушка$/, /^петрушка /],
  [/^базилик$/, /^базилик (зеленый|фиолетовый|свежий)/],
  [/^баклажан(ы)?$/, /^баклажан(ы)? (вес|\d)/],
  [/^огур(ец|цы)$/, /^огурцы .*вес$/],
  [/^оливковое масло$/, /^масло .*оливковое /],
  [/^молоко$/, /^молоко .*пастеризованное /],
  [/^красная чечевица$/, /^чечевица .*красная /],
  [/^нут консервированный$/, /^нут .*консервированный/],
  [/^(томаты резаные консервированные|помидоры в собственном соку)$/, /^томаты .*резанн?ые .*соку/],
  [/^натуральный йогурт без добавок$/, /^йогурт теос teos греческий натуральный /],
  [/^(приправа )?карри$/, /^приправа рестория карри /],
  [/^копченая паприка$/, /^паприка .*копченая/],
  [/^сладкая паприка$/, /^приправа котани паприка сладкая/],
  [/^уксус 9$/, /^уксус .*столовый 9 /],
  [/^лавровый лист$/, /^(лавровый лист|лист .*лавровый)/],
  [/^(черный перец|перец|перец черный)( молотый)?$/, /^перец черный .*молотый/],
  [/^варенье$/, /^варенье /],
  [/^панировочные сухари$/, /^сухари рестория панировочные/],
  [/^(растительное масло|масло для жарки|подсолнечное масло|масло растительное)$/, /^масло .*подсолнечное.*рафинированное /],
  [/^соль$/, /^соль (поваренная|илецкая|пищевая|йодированная|вкусвилл пищевая)/],
  [/^паприка( молотая)?$/, /^паприка (?!.*копченая).*молотая/],
  [/^чеснок$/, /^чеснок (вес|вкусвилл|фермерский|100 г|3 шт)/],
  [/^сливки 20$/, /^сливки .* 20 /],
  [/^(красный перец|сладкий перец|болгарский перец)$/, /^перец (красный (сладкий|вес)|сладкий)/],
  [/^кабач(ок|ки)$/, /^кабачки (вес|2 шт)/],
  [/^лимон$/, /^лимон(ы)? (вес|global village)/],
  [/^(сливочное масло|масло сливочное)$/, /^масло сливочное /],
  [/^брокколи( замороженная)?$/, /^(брокколи|капуста брокколи).*заморож/],
  [/^(корень )?имбирь$|^корень имбиря$/, /^имбирь( вес)?$/],
  [/^картофель$/, /^картофель (вес|беларусь|мытый фасованный|красный вес)/],
  [/^стручковая фасоль( замороженная)?$/, /^фасоль .*стручков.*заморож/],
  [/^(лук|лук репчатый|репчатый лук)$/, /^лук репчатый вес/],
  [/^соевый соус$/, /^соус .*соевый|^соус соевый/],
  [/^мед$/, /^мед /],
  [/^кукурузный крахмал$/, /^крахмал .*кукурузный/],
  [/^пармезан$/, /^сыр .*пармезан/],
  [/^(мука|пшеничная мука|мука пшеничная)$/, /^мука (пшеничная|макфа) (.*сорт|в с|2 кг)/],
  [/^творог( 5 9)?$/, /^творог (станция молочная 5|вкуснотеево 5|искренне ваш рассыпчатый 5|для сырников 5|простоквашино 5|вкусвилл (5|9)|5 вкусвилл) /],
  [/^сахар$/, /^сахар (белый|песок)/],
  [/^морковь$/, /^морковь вес/],
  [/^(гречка|гречневая крупа)$/, /^крупа гречневая ядрица/],
  [/^томатная паста$/, /^паста томатная помидорка/],
  [/^свекла$/, /^свекла вес/],
  [/^(капуста|капуста белокочанная|белокочанная капуста)$/, /^капуста белокочанная вес/],
  [/^(помидоры|томаты)$/, /^томаты (вес|розовые вес)/],
  [/^спагетти$/, /^(спагетти вкусвилл|макароны макфа спагетти|макаронные изделия барилла barilla спагетти)/],
  [/^сметана$/, /^сметана .* (10|15|20) /],
  [/^(дрожжи сухие|сухие дрожжи|дрожжи сухие быстродействующие)$/, /^дрожжи .*сухие/],
  [/^(моцарелла|сыр моцарелла)$/, /^сыр .*моцарелла/], [/^(тесто фило|фило)$/, /^тесто .*фило/],
  [/^(сода|сода пищевая|пищевая сода)$/, /^сода пищевая/], [/^(разрыхлитель|разрыхлитель теста)$/, /^разрыхлитель теста/],
  [/^кефир$/, /^кефир /], [/^(кокосовое молоко|молоко кокосовое)$/, /^молоко кокосовое /],
  [/^(рис|рис для обжарки и помола|рис для подачи)$/, /^рис (?!.*(?:с овощами|готовый|каша))/],
  [/^(рис басмати|басмати)$/, /^рис .*басмати/], [/^(рис жасмин|жасминовый рис)$/, /^рис .*жасмин/],
  [/^(рис длиннозерный|длиннозерный рис)$/, /^рис .*длиннозерн/], [/^(рис круглозерный|круглозерный рис)$/, /^рис .*(?:круглозерн|круглый)/],
  [/^изюм$/, /^изюм (?!.*(?:в шоколаде|глазурь))/], [/^тыква$/, /^тыква (?!пастеризованная)/]
];
const matchesByName=new Map();let matchingRows;
function localMatches(item){
  const rows=activePriceRows();if(rows!==matchingRows){matchingRows=rows;matchesByName.clear();}
  const name=normalizeSearch(item.name);
  if(!matchesByName.has(name)){
    const rule=productRules.find(([pattern])=>pattern.test(name));
    const matches=rows.filter(row=>{const rowName=row.search||normalizeSearch(row.name);if(row.imported&&rowName===name)return true;return (rule?rule[1].test(rowName):rowName===name)&&!/терияки|нерафинированное|с добавлением|шоколадный|с ароматом/.test(rowName);});
    matchesByName.set(name,matches);
  }
  return matchesByName.get(name);
}
const inDeliveryArea=()=>normalizeSearch(state.city)==='химки'&&normalizeSearch(state.district)==='ивакино';
function deliveryOffers(wanted){
  if(!activePriceRows().length)return [];
  return wanted.flatMap(item=>{
    const cheapest=new Map();
    for(const row of localMatches(item)){
      if(!item.amount||(/^яйц/.test(row.search)&&item.unit!=='шт.'))continue;
      const size=row.unit===item.unit?row.size:item.unit==='шт.'?(row.unit==='шт'?row.size:Number(row.search.match(/(?:^| )(\d+) шт(?: |$)/)?.[1])):row.unit==='мл'&&item.unit==='ч. л.'?row.size/5:row.unit==='мл'&&item.unit==='ст. л.'?row.size/15:0;
      if(!size)continue;
      const total=packCount(item.amount,size)*row.price;
      if(cheapest.has(row.pointId)&&cheapest.get(row.pointId).total<=total)continue;
      cheapest.set(row.pointId,{key:item.key,shop:row.shop,shopName:shopLabel(row),point:row.point+' · '+(row.imported?row.sourceLabel+' '+row.snapshotDate:'Яндекс Еда 30.12.2026'),pointId:row.pointId,price:row.price,size,packageSize:row.size,packageUnit:row.unit,brand:row.name,total,sourceLabel:row.sourceLabel||'Яндекс Еда',snapshotDate:row.snapshotDate||'2026-12-30'});
    }
    return [...cheapest.values()];
  });
}

function priceBaskets(recipe){
  const rows=shoppingItems(recipe);
  if(!rows.length||rows.some(item=>item.amount===null))return [];
  // Combine identical ingredients before rounding up to whole packages.
  const groupsByName=new Map(), keys=new Map();
  for(const row of rows){
    const id=JSON.stringify([row.name.trim().toLowerCase(),row.unit]);
    if(!groupsByName.has(id)) groupsByName.set(id,{...row,amount:0});
    const group=groupsByName.get(id);
    group.amount+=row.amount;
    keys.set(row.key,group);
  }
  const wanted=[...groupsByName.values()];
  const offers=currentOffers(rows.map(row=>({...row,amount:keys.get(row.key).amount})))
    .map(offer=>({...offer,key:keys.get(offer.key).key}));
  const pricedItem=(item,offer)=>{const count=packCount(item.amount,offer.size);return {...item,...offer,count,total:Math.round(offer.price*100)*count};};
  const groups=new Map();
  for(const offer of offers){const item=wanted.find(i=>i.key===offer.key);if(!item)continue;const groupKey=JSON.stringify([offer.shopName||shops[offer.shop],offer.point]);if(!groups.has(groupKey))groups.set(groupKey,new Map());const group=groups.get(groupKey),existing=group.get(offer.key);if(!existing||pricedItem(item,offer).total<pricedItem(item,existing).total)group.set(offer.key,offer);}
  const full=[...groups.values()].flatMap(group=>{if(!wanted.every(item=>group.has(item.key)))return [];const items=wanted.map(item=>pricedItem(item,group.get(item.key)));return [{shop:items[0].shop,shopName:items[0].shopName,point:items[0].point,items,total:items.reduce((sum,item)=>sum+item.total,0)/100}];}).sort((a,b)=>a.total-b.total);
  const choices=wanted.map(item=>offers.filter(offer=>offer.key===item.key).map(offer=>pricedItem(item,offer)).sort((a,b)=>a.total-b.total));
  if(choices.some(options=>!options.length))return full;
  const cheapest=choices.map(options=>options[0]);
  const preferred=choices.map(options=>options.find(item=>item.shop===state.preferred[item.key])||options[0]);
  const sum=items=>items.reduce((total,item)=>total+item.total,0)/100;
  if(!full.length||sum(cheapest)<full[0].total)full.push({label:'В нескольких точках',items:cheapest,total:sum(cheapest)});
  if(preferred.some(item=>state.preferred[item.key]!==undefined))full.push({label:'По твоим предпочтениям',items:preferred,total:sum(preferred)});
  return full;
}

function renderPrices(recipe) {
  const wanted = shoppingItems(recipe);
  const measurable = wanted.filter(item => item.amount !== null);
  const savedHere = state.offers.filter(offer => offer.area === areaKey() &&
    measurable.some(item => item.key === offer.key));
  if (!wanted.length) return '<p class="hint">Все ингредиенты есть дома.</p>';
  const baskets = priceBaskets(recipe);
  const available = deliveryOffers(wanted);
  const references = {'Фета и кинза':['Фета','Кинза'], 'Соль и перец':['Соль','Чёрный перец'], 'Сметана и варенье':['Сметана','Варенье']};
  const compatible=new Set(available.map(offer=>offer.key)).size;
  const offline=activePriceRows().length?`<p class="hint">${esc(activeSnapshotLabel())}. Наличие и цены могли измениться.</p><p class="hint">Расчёт количества по снимку: ${compatible} из ${wanted.length} нужных ингредиентов. Цены упаковок без совместимых единиц или точного количества — только справка, не входят в сумму.</p>
    <ul class="price-list">${wanted.map(item => {
      const offer = available.filter(row => row.key === item.key).sort((a,b) => a.total - b.total)[0];
      if (!offer) return (references[item.name] || [item.name]).map(name => {
        const row = [...localMatches({name})].sort((a,b) => a.price-b.price)[0];
        if (!row) return `<li>${esc(name)}<small>Нет подтверждённой цены</small></li>`;
        return `<li><div>${esc(name)}<small class="product-meta">${esc(row.name)} · ${esc(shopLabel(row))} · ${esc(row.point)} · ${row.size} ${esc(row.unit)}</small><small>За упаковку · вне расчёта</small></div><strong>${money(row.price)}</strong></li>`;
      }).join('');
      return `<li><div>${esc(item.name)}<small class="product-meta">${esc(offer.brand)} · ${esc(shopLabel(offer))} · ${esc(offer.point)} · ${packCount(item.amount,offer.size)} × ${fraction.format(offer.packageSize||offer.size)} ${esc(offer.packageUnit||item.unit)}</small></div><strong>${money(offer.total)}</strong></li>`;
    }).join('')}</ul>`:`<p class="hint">${deliveryData.length?'Сохранённая база цен относится к Ивакино, а не к выбранному месту. Добавь свои местные цены для расчёта.':'Автоматическая база цен временно недоступна. Можно ввести свои цены.'}</p>`;
  return `${offline}<a class="back" href="#prices">Открыть каталог цен →</a> <a class="back" href="#price-import">Импорт цен →</a>
    <details id="manual-prices" ${baskets.length ? 'open' : ''}>
    <summary>Корзины и мои цены</summary>
    <div><p class="hint">Внеси цену за целую упаковку. Для расчёта используются сегодняшние ручные записи выбранного места${activeSnapshotLabel()?' и '+esc(activeSnapshotLabel()):''}. Сборы за доставку не учтены.</p>
    ${wanted.length !== measurable.length ? '<p class="hint">У части ингредиентов нет точного количества. Полная корзина появится, если эти продукты уже есть дома.</p>' : ''}
    ${baskets.length ? baskets.map((basket, index) => `<details><summary>${basket.label || `${index === 0 ? 'Дешевле всего в одной точке · ' : ''}${esc(shopLabel(basket))} · ${esc(basket.point)}`} · ${money(basket.total)}</summary>
      <div>${basket.items.map(item => `<div class="basket-item"><span>${esc(item.name)}<small class="product-meta">${esc(item.brand || 'Без марки')} · ${item.count} × ${fraction.format(item.packageSize||item.size)} ${esc(item.packageUnit||item.unit)} · ${esc(shopLabel(item))} · ${esc(item.point)}</small></span><strong>${money(item.total / 100)}</strong></div>${[0,1,2].includes(item.shop)?`<button class="chip" data-manual-prefer="${esc(item.key)}/${item.shop}" aria-pressed="${state.preferred[item.key]===item.shop}">Предпочитаю этот магазин</button>`:''}`).join('')}</div>
    </details>`).join('') : '<p class="hint">Полная стоимость пока неизвестна: нужны точные количества и совместимые цены всех недостающих ингредиентов. Неизвестные цены не считаются нулевыми.</p>'}
    ${measurable.length ? `<form id="offer-form" class="offer-form">
      <label>Ингредиент<select name="product">${measurable.map(item => `<option value="${item.key}">${esc(item.name)} · ${esc(item.unit)}</option>`).join('')}</select></label>
      <label>Магазин<select name="shop">${shops.map((name, i) => `<option value="${i}">${name}</option>`).join('')}</select></label>
      <label>Точка или адрес доставки<input name="point" required maxlength="100" placeholder="Например, Ивакино 33А · в магазине"></label>
      <label>Марка<input name="brand" maxlength="60" placeholder="Как на упаковке"></label>
      <label>Размер упаковки в единицах ингредиента<input name="size" type="number" min="0.01" max="100000" step="0.01" required></label>
      <label>Цена упаковки, ₽<input name="price" type="number" min="0.01" max="100000" step="0.01" required></label>
      <button class="muted-button">Сохранить цену за сегодня</button>
    </form>` : ''}
    ${savedHere.length ? `<ul class="catalog-ingredients">${savedHere.map(offer => `<li><span>${esc(measurable.find(item => item.key === offer.key).name)}<small class="product-meta">${esc(shops[offer.shop])} · ${esc(offer.point)} · ${esc(offer.brand || 'Без марки')} · ${esc(offer.date)}</small><button class="reset-link" data-remove-offer="${state.offers.indexOf(offer)}">Убрать цену</button></span><strong>${money(offer.price)}</strong></li>`).join('')}</ul>` : ''}
</div>
  </details>`;
}

function catalogNutrition(recipe){const n=recipe.nutrition;if(!n||!['calories','protein','fat','carbs'].every(k=>Number.isFinite(n[k])&&n[k]>=0))return '';return `<p class="hint">Примерно на порцию · ${fraction.format(n.calories)} ккал · ${fraction.format(n.protein)} г белка · ${fraction.format(n.fat)} г жиров · ${fraction.format(n.carbs)} г углеводов</p>`;}
function renderWorldRecipe(recipe) {
  const canScale = Array.isArray(recipe.ingredients[0]);
  const baseServings = Number(recipe.servings);
  const portions = baseServings && Number.isFinite(baseServings) ? state.portions / baseServings : 1;
  const scaled = canScale && portions !== 1;
  const rows = recipe.ingredients.map((item, index) => {
    const key = recipe.id + '/' + index;
    const itemName=Array.isArray(item)?item[0]:item;
    const home=`<label class="catalog-home"><input type="checkbox" aria-label="Есть дома · ${esc(itemName)}" data-home="${esc(pantryKey(itemName,key))}" data-legacy-home="${esc(key)}" ${pantryHas(itemName,key)?'checked':''}> Есть дома</label>`;
    if (!Array.isArray(item)) return `<li><span>${esc(item)}${home}</span><strong>Без автопересчёта</strong></li>`;
    const [name, quantity, unit, rule, note] = item;
    const multiplier = rule === 'fixed' ? 1 : rule === 'damped' ? Math.sqrt(portions) : portions;
    const amount = quantity === null ? (unit === 'toTaste' ? 'по вкусу' : 'Количество не указано') : `${fraction.format(quantity * multiplier)} ${unitNames[unit] || unit}`;
    return `<li><span>${esc(name)}${note ? ` <small class="hint">${esc(note)}</small>` : ''}${home}</span><strong>${esc(amount)}</strong></li>`;
  }).join('');
  const summary = [categoryLabels[recipe.category], catalogTime(recipe), esc(recipe.country || '')].filter(Boolean).join(' · ');
  main.innerHTML = `<a class="back" href="#${recipeReturn}">${recipeReturn==='photo'?'← К расчёту по фото':'← К рецептам'}</a>
    <section class="recipe-top">
      <div class="panel"><p class="hint">${summary}</p>
      <h1 lang="${esc(recipe.lang||'ru')}">${esc(recipe.name)}</h1>
      ${recipe.description ? `<p class="measure">${esc(recipe.description)}</p>` : ''}
      ${catalogNutrition(recipe)}
      ${planServingContext?.from==='photo'?'<p class="hint">Порции из расчёта по фото. Настройки порций не изменятся.</p>':planServingContext?'<p class="hint">Порции из недельного плана. Изменения здесь не изменяют сам план.</p>':''}
      ${canScale && baseServings ? `<form class="recipe-controls" id="catalog-form">
        <label>Порции<input name="portions" type="number" min="1" max="12" value="${state.portions}" required></label>
        <button class="muted-button">Пересчитать</button></form>`
        : `<p class="hint">${recipe.servings ? `Исходный рецепт · ${esc(recipe.servings)} порц.` : 'Число порций в источнике не указано.'} Пересчёт недоступен.</p>`}
      <div class="actions"><a class="primary" href="#cook/${recipe.id}/1">Начать готовить →</a>
      <button class="chip" data-favorite="${recipe.id}" aria-pressed="${state.favorites.includes(recipe.id)}">${state.favorites.includes(recipe.id) ? 'Сохранено' : 'Сохранить рецепт'}</button><a class="chip" href="#plan/${recipe.id}">В меню недели</a></div>
      ${catalogCredit(recipe)}</div>
      ${catalogPhoto(recipe)}
    </section>
    <div class="column-layout">
      <section class="panel"><h2>Ингредиенты</h2>
        ${scaled ? `<p class="hint">Ингредиенты на ${state.portions} порц. Количества в шагах могут быть указаны на ${baseServings} порц.</p>` : ''}
        <ul class="catalog-ingredients" lang="${esc(recipe.lang||'ru')}">${rows}</ul>
      </section>
      <section class="panel"><h2>Приготовление</h2>
        <ol class="instructions">${recipe.steps.map((item, index) => `<li><a href="#cook/${recipe.id}/${index + 1}">${esc(Array.isArray(item) ? item[0] : item)}</a></li>`).join('')}</ol>
      </section>
      <section class="panel"><h2>Покупки</h2>${renderStoreSources()}${renderPrices(recipe)}</section>
    </div>`;
}

const homeStepPhotos = {
  'u-mercimek-corbasi': ['daily-a', 0],
  'u-syrniki': ['daily-a', 4],
  'w-177da33f6d5795': ['daily-a', 8],
  'u-gazpacho': ['daily-a', 12],
  'u-borscht': ['daily-b', 0],
  'u-draniki': ['daily-b', 6],
  'u-shopska-salata': ['daily-b', 12],
  'u-horiatiki-salata': ['daily-c', 0],
  'u-shakshuka': ['daily-c', 3],
  'u-schwaebischer-kartoffelsalat': ['daily-c', 8],
  'u-appelkaka': ['daily-d', 0],
  'u-anzac-biscuits': ['daily-d', 7],
  'u-spaghetti-carbonara': ['daily-e', 0],
  'u-ratatouille': ['daily-e', 6],
};
const homeCoverPhotos = {
  'u-hummus': ['daily-e', 12],
  'u-goulash': ['daily-e', 13],
  'u-plov-uzbekskiy': ['daily-e', 14],
  'u-shepherds-pie': ['daily-e', 15],
};

function renderWorldCook(recipe, page) {
  const index = Math.min(Math.max((Math.trunc(Number(page)) || 1) - 1, 0), recipe.steps.length - 1);
  const [step, minutes] = Array.isArray(recipe.steps[index]) ? recipe.steps[index] : [recipe.steps[index]];
  const last = index === recipe.steps.length - 1;
  const image = homeStepPhotos[recipe.id];
  const frame = image ? image[1] + index : 0;
  main.innerHTML = `<article class="cook">
    <a class="back" href="#recipe/${recipe.id}">← К рецепту</a>
    <div class="panel"><p class="hint">${esc(recipe.name)}${minutes && !recipe.waiting ? ` · ${minutes} мин` : ''}</p>
    ${recipe.waiting ? '<p class="hint">Для всего рецепта учти ожидание · '+esc(recipe.waiting)+'</p>' : ''}
    <h1>Шаг ${index + 1} из ${recipe.steps.length}</h1>
    ${image ? `<div class="photo step-photo" role="img" aria-label="Иллюстрация к шагу ${index + 1}" style="--step-sheet:url('${image[0]}.jpg');--column:${frame % 4};--row:${Math.floor(frame / 4)}"><i aria-hidden="true"></i></div>` : ''}
    ${Array.isArray(recipe.ingredients[0]) && Number(recipe.servings) > 0 && state.portions !== Number(recipe.servings)
      ? `<p class="hint">Шаг из рецепта на ${esc(recipe.servings)} порц. Количества на ${state.portions} порц. указаны в ингредиентах.</p>` : ''}
    <p class="measure" lang="${esc(recipe.lang||'ru')}">${esc(step)}</p>
    ${window.MealCooking?.renderTimer?.(MealApp,recipe,index)||''}
    <div class="actions">${index ? `<a class="muted-button" href="#cook/${recipe.id}/${index}">← Назад</a>` : '<span></span>'}
    <a class="primary" href="${last ? `#recipe/${recipe.id}` : `#cook/${recipe.id}/${index + 2}`}">${last ? 'Готово' : 'Дальше →'}</a></div>
    </div></article>`;
}

function renderPantry() {
  const fromCatalog = state.home.flatMap(key => {
    const [id, index] = String(key).split('/');
    const recipe = worldById.get(id);
    const item = recipe?.ingredients[Number(index)];
    if (!item) return [];
    const name = Array.isArray(item) ? item[0] : item;
    return [`<div class="ingredient"><span>${esc(name)}<small class="product-meta">${esc(recipe.name)}</small></span>
      <label><input type="checkbox" aria-label="Есть дома · ${esc(name)}" data-home="${esc(key)}" checked> Есть дома</label></div>`];
  });
  main.innerHTML = `<section class="panel aux"><h1>Есть дома</h1>
    <p class="hint">Эти продукты исключаются из корзин. Общие продукты (масло, соль, паприка, чеснок) учитываются во всех рецептах; остальные отметки относятся к конкретному рецепту. <a href="#inventory">Учёт количества и сроков →</a></p>
    <div class="ingredients">${Object.keys(products).map(id => ingredientRow(id)).join('')}</div>
    ${fromCatalog.length ? `<h3>Отметки из других рецептов</h3><div class="ingredients">${fromCatalog.join('')}</div>` : ''}
  </section>`;
}

const primaryRoutes=['search','photo','wellness','favorites','home','prices','plan','basket','inventory','price-import'];
const moduleRoutes=Object.assign(Object.create(null),{'photo':'MealPhoto','plan':'MealPlanner','basket':'MealBasket','inventory':'MealInventory','price-import':'MealPriceImport'});
const curatedSummaries=recipes.map(recipe=>({...recipe,name:'Куриная грудка '+recipe.name.toLowerCase(),category:'main',servings:2}));
const getRecipe=id=>worldById.get(id)||curatedSummaries.find(recipe=>recipe.id===id);
const pageName=()=>{const page=(location.hash.slice(1)||'search').split('/')[0];return page==='planner'?'plan':page;};
const MealApp=window.MealApp=Object.freeze({
  getRecipes:()=>[...curatedSummaries,...catalogData],getRecipe,
  getIngredients:(id,portions=state.portions,options={})=>{const r=getRecipe(id);const n=Number(portions);return r?shoppingItems(r,Number.isInteger(n)&&n>=1&&n<=12?n:state.portions,options):[];},
  getOffers:items=>currentOffers(Array.isArray(items)?items:[]),getLocation:currentLocation,getPortions:()=>state.portions,
  getPriceRows:()=>activePriceRows(),formatMoney:money,escape:esc,normalize:normalizeSearch,packCount,
  refresh:()=>{if(pageName()==='search'||pageName()==='wellness')resultLimit=24;renderKeepingSearchDraft();},onFilterChange:()=>{resultLimit=24;renderKeepingSearchDraft();},navigate:hash=>{location.hash=hash;},
  ingredientsFor:r=>shoppingItems(r,state.portions,{includeHome:true}).map(i=>i.name),
});
function applyPersonalFilters(list){return window.MealCooking?.filterRecipes?.(list,MealApp)||list;}
function render(scroll = true) {
  activePriceMemo=null;
  const [rawPage,id,step]=(location.hash.slice(1)||'search').split('/');
  const page=rawPage==='planner'?'plan':rawPage;
  if(page!=='photo')window.MealPhoto?.leave?.();
  if(planServingContext&&(!['recipe','cook'].includes(page)||id!==planServingContext.recipeId)){state.portions=planServingContext.defaultPortions;planServingContext=null;}
  const recipe = recipes.find(entry => entry.id === id);
  const worldRecipe = worldById.get(id);
  const nav = ['recipe','cook'].includes(page)&&(recipe||worldRecipe)?recipeReturn:primaryRoutes.includes(page)?page:'search';
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === nav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  place.innerHTML = '⌖ ' + escapePlace();
  place.title = place.textContent;
  if (page === 'recipe' && recipe) renderRecipe(recipe);
  else if (page === 'cook' && recipe) renderCook(recipe, step);
  else if (page === 'recipe' && worldRecipe) renderWorldRecipe(worldRecipe);
  else if (page === 'cook' && worldRecipe) renderWorldCook(worldRecipe, step);
  else if (page === 'favorites') renderFavorites();
  else if (page === 'prices') renderPriceCatalog();
  else if(page==='home')renderPantry();
  else if(page==='photo' && main.querySelector('[data-photo-root]'))window.MealPhoto.refresh();
  else if(moduleRoutes[page]){
    const module=window[moduleRoutes[page]];
    if(module){main.innerHTML=page==='plan'?module.render(MealApp,id):module.render(MealApp);module.bind?.(main,MealApp);}
    else main.innerHTML='<section class="panel aux"><h1>Раздел временно недоступен</h1><p>Обнови страницу.</p><a href="#search">К рецептам →</a></section>';
  }else renderDiscovery(page==='wellness');
  window.MealCooking?.bindTimer?.(main,MealApp);
  window.MealCooking?.bindFilters?.(main,MealApp);
  const heading = main.querySelector('h1,h2')?.textContent;
  document.title = heading ? heading + ' · Что готовим?' : 'Что готовим?';
  if (scroll) window.scrollTo(0,0);
}

main.addEventListener('input', event => {
  const form = event.target.form;
  if (form?.id !== 'price-search') return;
  priceView.query = form.elements.product.value;
  priceView.point = form.elements.point.value;
  priceView.limit = 40;
  main.querySelector('#price-results').innerHTML = priceRows();
});

main.addEventListener('submit', event => {
  if(moduleRoutes[pageName()]||event.target.matches('[data-meal-filters]'))return;
  event.preventDefault();
  if (event.target.id === 'price-search') return;
  const data = new FormData(event.target);
  if (event.target.id === 'offer-form') {
    const key = data.get('product');
    const shop = Number(data.get('shop'));
    const point = data.get('point').trim();
    const size=Number(data.get('size')),price=Number(data.get('price'));
    if(!point||![0,1,2].includes(shop)||typeof key!=='string'||!validManualValue(size)||!validManualValue(price))return;
    const area=areaKey();
    state.offers = state.offers.filter(offer => !(offer.area === area && offer.key === key &&
      offer.shop === shop && offer.point === point));
    state.offers.push({area,key,shop,point,size,price,brand:data.get('brand').trim(),date:today()});
    persist();
    render(false);
    main.querySelector('#manual-prices').open = true;
    const form = main.querySelector('#offer-form');
    form.elements.shop.value = String(shop);
    form.elements.point.value = point;
    form.elements.product.focus({preventScroll:true});
    return;
  }
  if (data.has('query')) {
    if (event.target.hasAttribute('data-wellness')) state.wellnessQuery = data.get('query').trim();
    else state.query = data.get('query').trim();
  }
  state.portions = Number(data.get('portions'));
  if (data.has('budget')) state.budget = Number(data.get('budget'));
  if (data.has('query')) resultLimit = 24;
  persist();
  render(false);
  if(data.has('query')){document.querySelector('#results').scrollIntoView({block:'start'});focusNode(document.querySelector('#results-title'));}
});
main.addEventListener('change', event => {
  const id = event.target.dataset.home;
  if (!id) return;
  const legacy=event.target.dataset.legacyHome;
  state.home=state.home.filter(item=>item!==id&&item!==legacy);
  if(event.target.checked)state.home.push(id);
  persist();
  render(false);
  [...main.querySelectorAll('[data-home]')].find(input=>input.dataset.home===id&&(!legacy||input.dataset.legacyHome===legacy))?.focus({preventScroll:true});
});
main.addEventListener('click', event => {
  const link=event.target.closest('a[href^="#recipe/"]');
  if (link) {
    const from=pageName();
    if(primaryRoutes.includes(from))recipeReturn=from;
    const planned=Number(from==='photo'?link.dataset.photoPortions:link.dataset.planPortions);
    if((from==='plan'||from==='photo')&&Number.isInteger(planned)&&planned>=1&&planned<=12&&!event.ctrlKey&&!event.metaKey){
      const recipeId=decodeURIComponent(link.getAttribute('href').split('/')[1]||'');
      if(getRecipe(recipeId)){planServingContext={recipeId,defaultPortions:state.portions,from};state.portions=planned;}
    }
    return;
  }
  if(moduleRoutes[pageName()])return;
  const button=event.target.closest('button');
  if(!button)return;
  if (button.hasAttribute('data-next-prices')) {
    const count=main.querySelectorAll('#price-results .price-list li').length;
    priceView.limit+=40;main.querySelector('#price-results').innerHTML=priceRows();
    focusNode(main.querySelectorAll('#price-results .price-list li')[count]||main.querySelector('[data-next-prices]')||main.querySelector('#price-status'));return;
  }
  const {filter, favorite, prefer} = button.dataset;
  if (button.hasAttribute('data-remove-offer')) {
    state.offers.splice(Number(button.dataset.removeOffer), 1);
    persist();
    render(false);
    const panel = main.querySelector('#manual-prices');
    panel.open = true;
    panel.querySelector('summary').focus({preventScroll:true});
    return;
  }
  if (button.hasAttribute('data-manual-prefer')) {
    const entry = button.dataset.manualPrefer;
    const pos = entry.lastIndexOf('/');
    const key = entry.slice(0, pos);
    const shop = Number(entry.slice(pos + 1));
    if (state.preferred[key] === shop) delete state.preferred[key];
    else state.preferred[key] = shop;
    persist();
    render(false);
    const panel = main.querySelector('#manual-prices');
    panel.open = true;
    const control = panel.querySelector(`[data-manual-prefer="${entry}"]`);
    if (control) {
      control.closest('details').open = true;
      control.focus({preventScroll:true});
    }
    return;
  }
  if (button.hasAttribute('data-clear-budget')) {
    state.budget=0;persist();renderKeepingSearchDraft({clearBudget:true});focusNode(main.querySelector('#results-title'));
    return;
  }
  if (button.hasAttribute('data-with-photo')) {
    state.withPhoto=!state.withPhoto;resultLimit=24;renderKeepingSearchDraft();
    main.querySelector('[data-with-photo]')?.focus({preventScroll:true});
    return;
  }
  if (button.hasAttribute('data-shuffle')) {
    const draft = new FormData(main.querySelector('#search-form'));
    shuffleHighlights();
    render(false);
    for (const [field, value] of draft) main.querySelector('#search-form').elements[field].value = value;
    main.querySelector('[data-shuffle]').focus({preventScroll:true});
    return;
  }
  if (button.hasAttribute('data-more')) {
    const firstNew = main.querySelectorAll('.card').length;
    resultLimit+=24;renderKeepingSearchDraft();
    main.querySelectorAll('.card')[firstNew]?.focus({preventScroll:true});
    return;
  }
  if (filter) {
    if (state.filters.has(filter)) state.filters.delete(filter);
    else {
      if (filter === 'oven') state.filters.clear();
      else state.filters.delete('oven');
      state.filters.add(filter);
    }
  } else if (favorite) {
    state.favorites = state.favorites.includes(favorite) ? state.favorites.filter(id => id !== favorite) : [...state.favorites, favorite];
  } else if (prefer) {
    const [id, shop] = prefer.split('/');
    if (state.preferred[id] === Number(shop)) delete state.preferred[id];
    else state.preferred[id] = Number(shop);
  } else if (button.hasAttribute('data-reset-search')) {
    if (location.hash === '#wellness') state.wellnessQuery = '';
    else {state.query='';state.budget=0;window.MealCooking?.setFilters?.({});}
    if(location.hash==='#wellness')state.filters.clear();resultLimit=24;
  } else return;
  persist();renderKeepingSearchDraft({clearQuery:button.hasAttribute('data-reset-search'),clearBudget:button.hasAttribute('data-reset-search')&&location.hash!=='#wellness'});
  if(button.hasAttribute('data-reset-search')){window.scrollTo(0,0);focusNode(main.querySelector('#search-form [name=query]'));}
  if (filter) main.querySelector(`[data-filter="${filter}"]`)?.focus({preventScroll:true});
  if (favorite) main.querySelector(`[data-favorite="${favorite}"]`)?.focus({preventScroll:true});
  if (prefer) main.querySelector(`[data-prefer="${prefer}"]`)?.focus({preventScroll:true});
});
place.addEventListener('click', () => {
  document.querySelector('#city').value = state.city;
  document.querySelector('#district').value = state.district;
  document.querySelector('#geo-status').textContent = '';
  locationDialog.showModal();
});
document.querySelector('#close-location').addEventListener('click', () => locationDialog.close());
document.querySelector('#location-form').addEventListener('submit', event => {
  event.preventDefault();
  const city = document.querySelector('#city').value.trim();
  if (!city) {
    document.querySelector('#geo-status').textContent = 'Введи название города.';
    document.querySelector('#city').focus();
    return;
  }
  state.city=city;state.district=document.querySelector('#district').value.trim();priceView.point='';
  persist();
  locationDialog.close();renderKeepingSearchDraft();place.focus({preventScroll:true});
});
let photoRefreshTimer;
main.addEventListener('error', event => {
  if (!event.target.matches?.('.catalog-photo img')) return;
  const container = event.target.parentElement;
  failedPhotos.add(event.target.dataset.recipePhoto);
  if (container.classList.contains('hero-art')) {
    container.outerHTML = photo(recipes[0],0,recipes[0].name,'hero-art',true);
  } else {
    const card=container.closest('.card');container.remove();
    if (state.withPhoto && main.querySelector('[data-with-photo]')) {
      card?.remove();
      clearTimeout(photoRefreshTimer);
      photoRefreshTimer = setTimeout(() => {
        if (!state.withPhoto || !main.querySelector('[data-with-photo]')) return;
        const form = main.querySelector('#search-form');
        const draft = new FormData(form);
        const focusName = form.contains(document.activeElement) ? document.activeElement.name : '';
        render(false);
        const nextForm = main.querySelector('#search-form');
        for (const [name, value] of draft) nextForm.elements[name].value = value;
        if (focusName) nextForm.elements[focusName]?.focus({preventScroll:true});
      }, 100);
    }
  }
}, true);
window.addEventListener('hashchange',()=>{render();focusNode(main.querySelector('h1,h2'));});
window.MealPlanner?.configure?.(MealApp);
shuffleHighlights();
render();

if ('serviceWorker' in navigator && ['http:', 'https:'].includes(location.protocol)) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    footerNotice('Автономный режим недоступен');
  });
}
