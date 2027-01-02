const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const read = name => readFileSync(join(__dirname, '..', name), 'utf8');
const window = {};
for (const file of ['food-labels.js', 'photo-reference.js']) {
  vm.runInNewContext(read(file), {window}, {filename:file});
}
const {FoodLabels: labels, FoodReference: refs} = window;
const catalog = vm.runInNewContext(read('catalog.js') + '\nworldCatalog');
const recipes = new Map(catalog.map(r => [r.id,r]));
const keys = labels.map(row => row.key);

test('all Food-101 indices match the canonical ordered English class list', () => {
  assert.equal(labels.length, 101);
  assert.equal(new Set(keys).size, 101);
  // SHA-256 of the LF-separated labels, no final newline, from the public id2label index.
  assert.equal(createHash('sha256').update(keys.join('\n')).digest('hex'),
    'a5845564e1140c178ded1515072359eb8bf0026b38386dd171ecdd877d844600');
  assert.equal(labels[76].label, 'Пицца');
  assert.equal(labels[95].label, 'Суши');
  assert.equal(labels[100].label, 'Вафли');
});
test('recipe suggestions resolve in active catalog and prioritize measured variants', () => {
  for (const {label, ids, key} of labels) {
    assert.match(label, /[А-Яа-яЁё]/);
    assert.equal(new Set(ids).size, ids.length);
    for (const id of ids) {
      if (id === 'curry') assert.match(read('app.js'), /id:\s*'curry'/);
      else assert.ok(recipes.has(id), key+' links to missing recipe '+id);
    }
    if (ids.some(id=>recipes.get(id)?.nutrition)) assert.ok(recipes.get(ids[0])?.nutrition, key);
  }
  assert.ok(labels[76].ids.includes('u-pizza-margherita'));
  assert.equal(labels[95].ids.length, 0);
  assert.equal(labels.find(l => l.key === 'tuna_tartare').ids.length, 0);
  assert.equal(Object.hasOwn(refs,'tuna_tartare'), false);
});
test('USDA reference food records carry numeric per-100g values with source links', () => {
  assert.ok(Object.keys(refs).length >= 82);
  for (const [key,reference] of Object.entries(refs)) {
    assert.ok(keys.includes(key));
    assert.match(reference.name, /[А-Яа-яЁё]/);
    assert.match(reference.source, /USDA.*(FNDDS|SR Legacy)/);
    assert.match(reference.url, /^https:\/\/fdc\.nal\.usda\.gov\/food-details\/\d+\/nutrients$/);
    const {kcal,protein,fat,carbs} = reference;
    for (const n of [kcal,protein,fat,carbs]) assert.ok(Number.isFinite(n) && n>=0,key);
    assert.ok(kcal>0 && kcal<=900 && protein+fat+carbs<=100,key);
  }
  const values = key => ['kcal','protein','fat','carbs'].map(field => refs[key][field]);
  assert.deepEqual(values('pizza'),[266,11.39,9.69,33.33]);
  assert.deepEqual(values('sushi'),[107,8.92,1.74,13.39]);
  assert.deepEqual(values('french_fries'),[312,3.43,14.73,41.44]);
});
