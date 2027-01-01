const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const key = 'meal-planner-v1';
const records = [
  {id:'eggs',name:'Омлет',category:'breakfast',servings:2},
  {id:'oats',name:'Овсяная каша',category:'breakfast',servings:1},
  {id:'soup',name:'Борщ',category:'soup',servings:4},
  {id:'chicken',name:'Курица',category:'main',servings:2},
  {id:'pasta',name:'Паста <с соусом>',category:'main',servings:3},
  {id:'tea',name:'Чай',category:'drink',servings:1},
];
function start(storage=new Map(), options={}) {
  const api = {getRecipes:()=>records, getRecipe:id=>records.find(r=>r.id===id),getPortions:()=>3,
    normalize:s=>String(s).toLowerCase().trim(), refresh:()=>{}};
  const window = {localStorage:options.blocked ? {getItem(){throw Error('disabled')},setItem(){throw Error('disabled')}} : {getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
  const filename=path.join(__dirname,'..','planner.js');
  if(fs.existsSync(filename)) vm.runInNewContext(fs.readFileSync(filename,'utf8'),{window});
  assert.ok(window.MealPlanner,'planner should expose MealPlanner');
  const p=window.MealPlanner; p.configure(api);
  return {p,api,storage};
}
const plain = v=>JSON.parse(JSON.stringify(v));
test('seven days and three meal categories are rendered; empty plan returns no entries',()=>{
  const {p,api}=start();const html=p.render(api);
  assert.equal((html.match(/data-plan-edit=/g)||[]).length,21);
  assert.match(html,/Понедельник/);assert.match(html,/Воскресенье/);assert.match(html,/Завтрак/);assert.match(html,/Обед/);assert.match(html,/Ужин/);
  assert.deepEqual(plain(p.getEntries()),[]);
});
test('manual meal selection validates day, slot, known recipe and portions, and replaces only the chosen slot',()=>{
  const {p}=start();assert.equal(p.setEntry(0,'breakfast','eggs',2),true);assert.equal(p.setEntry(1,'dinner','chicken',4),true);
  assert.equal(p.setEntry(0,'breakfast','oats',1),true);
  for(const args of [[-1,'dinner','chicken',2],[0,'second','chicken',2],[0,'dinner','missing',2],[0,'dinner','chicken',0],[0,'dinner','chicken',1.5],[0,'dinner','chicken',13]]) assert.equal(p.setEntry(...args),false);
  assert.deepEqual(plain(p.getEntries()),[{recipeId:'oats',portions:1,day:0,slot:'breakfast'},{recipeId:'chicken',portions:4,day:1,slot:'dinner'}]);
});
test('autofill preserves existing meals, fills the remaining slots, uses actual recipes by category and default portions',()=>{
  const {p}=start();p.setEntry(0,'breakfast','eggs',1);assert.equal(p.fillEmpty(),20);assert.equal(p.fillEmpty(),0);
  const rows=plain(p.getEntries());assert.equal(rows.length,21);assert.deepEqual(rows[0],{recipeId:'eggs',portions:1,day:0,slot:'breakfast'});
  assert.ok(rows.every(r=>records.some(x=>x.id===r.recipeId)));
  assert.ok(rows.filter(r=>r.slot==='breakfast').every(r=>['eggs','oats'].includes(r.recipeId)));
  assert.ok(rows.filter(r=>r.slot==='lunch').every(r=>['soup','chicken','pasta'].includes(r.recipeId)));
  assert.ok(rows.filter(r=>r.slot==='dinner').every(r=>['chicken','pasta'].includes(r.recipeId)));
  assert.ok(rows.slice(1).every(r=>r.portions===3));
});
test('storage persists plan across reloads, omits malformed and unknown entries, and clear requires confirmation',()=>{
  const storage=new Map();let {p}=start(storage);p.setEntry(2,'lunch','soup',5);p=start(storage).p;
  assert.deepEqual(plain(p.getEntries()),[{recipeId:'soup',portions:5,day:2,slot:'lunch'}]);
  assert.equal(p.reset(false),false);assert.equal(p.getEntries().length,1);assert.equal(p.reset(true),true);assert.equal(p.getEntries().length,0);
  storage.set(key,JSON.stringify([{day:1,slot:'lunch',recipeId:'missing',portions:2},{day:2,slot:'lunch',recipeId:'soup',portions:-2},{day:3,slot:'dinner',recipeId:'pasta',portions:2}]));
  p=start(storage).p;assert.deepEqual(plain(p.getEntries()),[{recipeId:'pasta',portions:2,day:3,slot:'dinner'}]);
});
test('blocked storage keeps working in memory and markup escapes recipe data',()=>{
  const {p,api}=start(new Map(),{blocked:true});assert.equal(p.setEntry(0,'dinner','pasta',2),true);
  assert.match(p.render(api),/Паста &lt;с соусом&gt;/);assert.doesNotMatch(p.render(api),/Паста <с соусом>/);
  assert.equal(p.removeEntry(0,'dinner'),true);assert.equal(p.getEntries().length,0);
});
