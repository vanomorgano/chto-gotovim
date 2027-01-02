const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const scope = 'https://example.test/chto-gotovim/';
function fixture({optionalMissing = false} = {}) {
  const listeners = new Map(), contents = new Map();
  const removed = [];
  let offline = false, network = 0;
  const keyOf = key => typeof key === 'string' ? new URL(key, scope).href : key.url;
  const cache = {
    async match(key) { const result = contents.get(keyOf(key)); return result?.clone(); },
    async put(key, response) { contents.set(keyOf(key), response.clone()); },
    async add(key) { if (optionalMissing && keyOf(key).endsWith('.jpg')) throw new Error('missing image'); await this.put(key,new Response('OLD')); },
    async addAll(keys) { await Promise.all(keys.map(key => this.add(key))); }
  };
  const caches = {
    open: async () => cache,
    keys: async () => ['meal-preview-offline-v4','unrelated-cache'],
    delete: async key => removed.push(key)
  };
  const self = {location: new URL('sw.js',scope), registration: {scope}, addEventListener: (name,listener)=>listeners.set(name,listener), skipWaiting: async () => {}, clients:{claim: async()=>{}}};
  vm.runInNewContext(source, {self, caches, URL, Response, Request, fetch: async (req,opts) => { network++; if(req.url.endsWith('app.js')) assert.equal(opts.cache,'reload'); if(offline) throw new Error('offline'); return new Response('NEW'); }});
  async function lifecycle(name) { let done; listeners.get(name)({waitUntil(p){done=p;}}); await done; }
  async function request(url, mode='no-cors') { let result; listeners.get('fetch')({request:{method:'GET', url: new URL(url,scope).href, mode},respondWith(p){result=p;}}); return result ? await result : undefined; }
  return {lifecycle, request, setOffline:()=>{offline=true;}, network:()=>network,removed};
}

test('online requests receive fresh code and refresh the offline cache',async()=>{
  const f=fixture(); await f.lifecycle('install');
  const response=await f.request('app.js');
  assert.equal(await response.text(),'NEW'); assert.equal(f.network(),1);
  f.setOffline(); assert.equal(await (await f.request('app.js?v=1')).text(),'NEW');
});
test('a missing optional image does not prevent offline installation',async()=>{
  const f=fixture({optionalMissing:true}); await f.lifecycle('install');
  f.setOffline(); assert.equal(await (await f.request('./','navigate')).text(),'OLD');
});
test('unrelated navigation is not replaced with the app shell',async()=>{
  const f=fixture(); await f.lifecycle('install');
  assert.equal(await f.request('not-app.html','navigate'),undefined);
});
test('activation only deletes the legacy app cache, not unrelated data',async()=>{
  const f=fixture(); await f.lifecycle('activate');
  assert.deepEqual(f.removed,['meal-preview-offline-v4']);
});
test('recognition files are pinned to the shipped bytes, lazy-loaded, and confined to the model directory',async()=>{
 const hash=require('node:crypto').createHash;
 const f=fixture();await f.lifecycle('install');
 for(const name of ['food.onnx','ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']){
  const digest=hash('sha256').update(fs.readFileSync(path.join(__dirname,'..','model',name))).digest('hex');
  assert.ok(source.includes(JSON.stringify(name)+': '+JSON.stringify(digest)));
  assert.equal(source.split('const OPTIONAL')[0].includes(name),false);
 }
 assert.equal(await f.request('model/upload.jpg'),undefined);
 assert.equal(await f.request('https://elsewhere.invalid/model/food.onnx'),undefined);
 assert.equal(f.network(),0);
});
