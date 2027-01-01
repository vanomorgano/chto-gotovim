const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../basket.js');

const entries = [{recipeId:'a',portions:2}, {recipeId:'b',portions:3}];
function apiFor(overrides={}) {
  const rows = {
    a:[{key:'flour1',name:'Мука',unit:'г',amount:200},{key:'butter',name:'Масло сливочное',unit:'г',amount:50}],
    b:[{key:'flour2',name:'мука',unit:'кг',amount:0.3},{key:'salt',name:'Соль',unit:'г',amount:null}]
  };
  return {
    getIngredients:(id,p,options)=>rows[id] || [],
    getOffers:() => [],
    getLocation:()=>({city:'Химки',district:'Ивакино'}),
    ...overrides
  };
}

test('combines compatible units, exact name aliases and stock once; unknown stays unknown',()=>{
  let model=B.build(entries,apiFor(),{available:(name,unit)=>name==='Мука' && unit==='г'?100:0},{});
  assert.equal(model.items.length,3);
  assert.equal(model.items.find(x=>x.name==='Мука').amount,400);
  assert.equal(model.items.find(x=>x.name==='Соль').unknownCount,1);
  assert.equal(model.complete,false);
});

test('same ingredient in grams and teaspoons remains separate without density',()=>{
  const api=apiFor({getIngredients:()=>[{key:'a',name:'Соль',unit:'г',amount:10},{key:'b',name:'Соль',unit:'ч. л.',amount:1}]});
  const m=B.build([entries[0]],api,null,{});
  assert.deepEqual(m.items.map(x=>[x.unit,x.amount]),[['г',10],['мл',5]]);
});

test('offer requested at total needed quantity in source unit, packs priced once',()=>{
  const requests=[];
  const api=apiFor({
    getIngredients:(id)=>id==='a'?[{key:'a',name:'Мука',unit:'г',amount:200}]:[{key:'b',name:'Мука',unit:'кг',amount:0.3}],
    getOffers:items=>items.flatMap(item=>{
      requests.push(item);
      return [{key:item.key,shop:0,point:'Точка',price:100,size:item.unit==='г'?400:0.4,brand:'Мука 400 г'}];
    })
  });
  const m=B.build(entries,api,null,{});
  assert.deepEqual(requests.map(x=>x.amount),[500,.5]);
  assert.equal(m.single.goods,20000);
  assert.equal(m.single.lines[0].count,2);
  assert.equal(m.complete,true);
});

test('manual unknown costs remain unpriced; only partial known subtotal shown',()=>{
  const api=apiFor({
    getOffers:items=>items[0].key==='butter'?[{key:'butter',shop:0,point:'A',price:100,size:100,brand:'Масло'}]:[]
  });
  const m=B.build(entries,api,null,{});
  assert.equal(m.complete,false);
  assert.equal(m.single.goods,10000);
  assert.equal(m.pricedCount,1);
  assert.match(B.toText(m),/неполная/i);
});

test('single and mixed goods totals are compared by exact store point not chain',()=>{
  const api=apiFor({
    getIngredients:()=>[{key:'x',name:'X',unit:'г',amount:1},{key:'y',name:'Y',unit:'г',amount:1}],
    getOffers:([item])=>[0,1].map(s=>({key:item.key,shop:s,point:s?'B':'A',price:item.key==='x'?(s?9:5):(s?5:9),size:1,brand:item.name}))
  });
  const m=B.build([entries[0]],api,null,{});
  assert.equal(m.single.goods,1400);
  assert.equal(m.mixed.goods,1000);
  assert.equal(m.mixed.total,null);
  assert.equal(m.mixed.points.length,2);
  const fees=Object.fromEntries(m.points.map(p=>[p.id,400]));
  const withFees=B.build([entries[0]],api,null,fees);
  assert.equal(withFees.deliveryOptimized,true);
  assert.equal(withFees.best.total,1800);
  assert.equal(withFees.best.points.length,1);
});

test('two point addresses of same chain cannot be counted as one store and unknown fees stay unknown',()=>{
  const api=apiFor({
    getIngredients:()=>[{key:'x',name:'X',unit:'г',amount:1},{key:'y',name:'Y',unit:'г',amount:1}],
    getOffers:([item])=>[{key:item.key,shop:0,point:item.key==='x'?'A':'B',price:5,size:1}]
  });
  const m=B.build([entries[0]],api,null,{});
  assert.equal(m.single,null);
  assert.equal(m.mixed.goods,1000);
  assert.equal(m.mixed.points.length,2);
  assert.equal(m.mixed.total,null);
});

test('decimal pack quantity does not accidentally round up',()=>{
  const api=apiFor({
    getIngredients:()=>[{key:'x',name:'X',unit:'г',amount:0.1*3}],
    getOffers:()=>[{key:'x',shop:0,point:'A',price:10,size:0.3}]
  });
  const m=B.build([entries[0]],api,null,{});
  assert.equal(m.single.goods,1000);
  assert.equal(m.single.lines[0].count,1);
});

test('rendering escapes untrusted names, identifies snapshot and missing costs',()=>{
  const api=apiFor({getIngredients:()=>[{key:'x',name:'<img onerror=alert(1)>',unit:'г',amount:null}]});
  const html=B.render(api,[entries[0]],null,{});
  assert.ok(html.includes('&lt;img'));
  assert.ok(!html.includes('<img onerror'));
  assert.match(html,/30\.12\.2026/);
  assert.match(html,/неполная|неполный|Не хватает/i);
});


test('supports imported arbitrary store names without relabelling null shop as Magnit',()=>{
  const api=apiFor({
    getIngredients:()=>[{key:'x',name:'X',unit:'г',amount:2}],
    getOffers:()=>[{key:'x',shop:null,shopName:'Новый магазин',pointId:'import:new',point:'A',price:5,size:2,sourceLabel:'Прайс магазина',snapshotDate:'2026-12-31'}]
  });
  const m=B.build([entries[0]],api,null,{});
  assert.equal(m.single.lines[0].shopName,'Новый магазин');
  assert.match(B.toText(m),/Новый магазин/);
  assert.match(B.toText(m),/2026-12-31/);
  assert.ok(!B.toText(m).includes('Магнит'));
});


test('metric tablespoons aggregate with ml of same ingredient without inventing gram conversion',()=>{
  const api=apiFor({getIngredients:()=>[{key:'a',name:'Масло',unit:'мл',amount:20},{key:'b',name:'Масло',unit:'ст. л.',amount:2}]});
  const m=B.build([entries[0]],api,null,{});
  assert.equal(m.items.length,1);
  assert.equal(m.items[0].unit,'мл');
  assert.equal(m.items[0].amount,50);
});

