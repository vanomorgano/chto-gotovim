/* Food-101, MobileNet V2. This file is both a deferred script and a dedicated
 * module worker. No image bytes or model predictions are sent over HTTP. */
(() => {
  'use strict';
  const side = 224;
  const pixels = side * side;

  if (typeof document === 'undefined') {
    const root = new URL('./model/', self.location.href);
    let runtime;

    async function binary(file, size, expected) {
      const response = await fetch(new URL(file, root), {
        mode: 'same-origin', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw new Error('Unavailable asset');
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength !== size) throw new Error('Wrong asset size');
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
      const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
      if (hash !== expected) throw new Error('Wrong asset checksum');
      return new Uint8Array(buffer);
    }
    async function start() {
      const [ort, weights, wasm] = await Promise.all([
        import('./model/ort.wasm.min.mjs'),
        binary('food.onnx', 9385781, 'f59ed824b5981c2e3b637db147a574fdffa962827ee03387106988eb43f41bbe'),
        binary('ort-wasm-simd-threaded.wasm', 11210254, '71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4')
      ]);
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmPaths = root.href;
      ort.env.wasm.wasmBinary = wasm;
      const session = await ort.InferenceSession.create(weights, {executionProviders:['wasm']});
      return {ort, session};
    }
    async function classify(rgba) {
      if (!(rgba instanceof Uint8ClampedArray) || rgba.length !== pixels * 4) throw new Error('Bad input');
      runtime = runtime || await start();
      const {ort, session} = runtime;
      const input = new Float32Array(3 * pixels);
      for (let i = 0; i < pixels; i++) {
        input[i] = (rgba[4 * i] / 255 - 0.485) / 0.229;
        input[pixels + i] = (rgba[4 * i + 1] / 255 - 0.456) / 0.224;
        input[2 * pixels + i] = (rgba[4 * i + 2] / 255 - 0.406) / 0.225;
      }
      const tensor = new ort.Tensor('float32', input, [1, 3, side, side]);
      const result = await session.run({[session.inputNames[0]]:tensor});
      const logits = result[session.outputNames[0]].data;
      if (logits.length !== 101 || !logits.every(Number.isFinite)) throw new Error('Bad output');
      const max = Math.max(...logits);
      const scores = Array.from(logits, v => Math.exp(v - max));
      const sum = scores.reduce((a,b) => a+b, 0);
      return scores.map((value,index) => ({index,score:value/sum}))
        .sort((a,b) => b.score-a.score).slice(0,5);
    }
    self.onmessage = async event => {
      try { self.postMessage(await classify(event.data)); }
      catch { self.postMessage(null); }
    };
    return;
  }

  const url = document.currentScript?.src || new URL('./inference.js', document.baseURI).href;
  let worker, pending, idle;
  function dispose(error = new DOMException('Распознавание отменено', 'AbortError')) {
    clearTimeout(idle);
    worker?.terminate();
    worker = null;
    if (pending) {
      clearTimeout(pending.timeout);
      pending.reject(error);
      pending = null;
    }
  }
  function fail() {
    dispose(new Error('Модель недоступна. Проверь подключение, обнови браузер или выбери блюдо вручную.'));
  }
  // Match Torchvision Resize(256) + CenterCrop(224) with a separable
  // antialiased bilinear filter. Native Canvas scaling varies across engines.
  function kernel(length, target) {
    const gap = target - side;
    // Round crop offset to nearest even at half-pixels, as in Python.
    const offset = Math.floor(gap / 2) + (gap % 4 === 3 ? 1 : 0);
    const scale = length / target;
    const radius = Math.max(1, scale);
    return Array.from({length:side}, (_,i) => {
      const center = (i + offset + 0.5) * scale - 0.5;
      const first = Math.max(0, Math.ceil(center - radius));
      const last = Math.min(length - 1, Math.floor(center + radius));
      const weights = [];
      let sum = 0;
      for (let j = first; j <= last; j++) {
        const weight = Math.max(0, 1 - Math.abs(j-center)/radius);
        weights.push(weight);
        sum += weight;
      }
      return {first, weights:weights.map(w => w / sum)};
    });
  }
  function preprocess(canvas) {
    const {width,height} = canvas;
    if (width * height > 4194304 || Math.max(width,height) > 4096)
      throw new Error('Уменьши фото и повтори попытку.');
    const short = Math.min(width,height);
    if (!Number.isInteger(short) || short < 64) {
      throw new Error('Выбери фото покрупнее или обрежь панораму вокруг блюда.');
    }
    const xs = kernel(width,Math.floor(width*256/short));
    const ys = kernel(height,Math.floor(height*256/short));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Не удалось обработать фото.');
    const rgba = ctx.getImageData(0,0,width,height).data;
    const tmp = new Uint8ClampedArray(height * side * 3);
    const out = new Uint8ClampedArray(pixels * 4);
    for (let y=0; y<height; y++) {
      for (let x=0; x<side; x++) {
        const {first,weights} = xs[x];
        const base = (y*width+first)*4;
        for (let c=0; c<3; c++) {
          let sum=0;
          for (let k=0; k<weights.length; k++) sum += rgba[base+k*4+c]*weights[k];
          tmp[(y*side+x)*3+c] = Math.round(sum);
        }
      }
    }
    for (let y=0; y<side; y++) {
      const {first,weights} = ys[y];
      for (let x=0; x<side; x++) {
        const base = (first*side+x)*3;
        for (let c=0; c<3; c++) {
          let sum=0;
          for (let k=0; k<weights.length; k++) sum += tmp[base+k*side*3+c]*weights[k];
          out[(y*side+x)*4+c] = Math.round(sum);
        }
        out[(y*side+x)*4+3] = 255;
      }
    }
    return out;
  }
  async function predict(canvas) {
    if (!canvas?.width || !canvas?.height) throw new Error('Нужно изображение.');
    if (!window.Worker || !window.WebAssembly || !window.crypto?.subtle) {
      throw new Error('Нужны HTTPS и современный браузер с WebAssembly.');
    }
    if (pending) dispose();
    clearTimeout(idle);
    const data = preprocess(canvas);

    return new Promise((resolve,reject) => {
      pending = {resolve,reject,timeout:setTimeout(fail,90000)};
      try {
        if (!worker) {
          const current = new Worker(url, {type:'module',name:'food101'});
          worker = current;
          current.onerror = current.onmessageerror = () => { if (current === worker) fail(); };
          current.onmessage = event => {
            if (current !== worker || !pending) return;
            if (!Array.isArray(event.data) || event.data.length !== 5) return fail();
            clearTimeout(pending.timeout);
            pending.resolve(event.data);
            pending = null;
            idle = setTimeout(dispose,60000);
          };
        }
        worker.postMessage(data,[data.buffer]);
      } catch { fail(); }
    });
  }
  window.FoodAI = Object.freeze({predict,dispose});
  window.addEventListener('pagehide', () => dispose());
})();
