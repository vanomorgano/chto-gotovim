/* Recognition state is intentionally limited to this view. Only the chosen
   recipe ID and measurement inputs survive navigation within this tab. */
(function () {
  'use strict';
  const MAX_BYTES=20*1024*1024;
  const invalid='Не удалось прочитать фото. Выбери JPEG, PNG, WebP или совместимый с устройством HEIC.';
  function dimensions(w,h) {
    if (!w || !h) throw Error(invalid);
    if(w*h>50_000_000 || w>12000 || h>12000) throw Error('Слишком большое разрешение. Выбери фото до 50 Мп и 12 000 пикселей по стороне.');
    if(Math.min(w,h)<64) throw Error('Фото слишком маленькое. Выбери более крупный снимок.');
  }
  // Reject active content, unknown formats and oversized declared dimensions before decoding.
  function inspect(bytes) {
    const v=new DataView(bytes), u=i=>v.getUint8(i);
    const tag=i=>String.fromCharCode(u(i),u(i+1),u(i+2),u(i+3));
    if(v.byteLength<32)throw Error(invalid);
    if(v.getUint32(0)===0x89504e47 && v.getUint32(4)===0x0d0a1a0a && tag(12)==='IHDR'){
      dimensions(v.getUint32(16),v.getUint32(20));return 'image/png';
    }
    if(v.getUint16(0)===0xffd8) {
      let i=2;
      while(i+9<v.byteLength && u(i)===255){
        while(i<v.byteLength && u(i)===255)i++;
        if(i+8>=v.byteLength)break;
        const code=u(i++), n=v.getUint16(i);
        if(n<2 || code===218 || code===217)break;
        if([192,193,194].includes(code)){
          dimensions(v.getUint16(i+5),v.getUint16(i+3));return 'image/jpeg';
        }
        i+=n;
      }
    }
    if(tag(0)==='RIFF' && tag(8)==='WEBP'){
      if(tag(12)==='VP8X'){
        if(u(20)&2)throw Error('Выбери один неподвижный кадр.');
        dimensions(1+(v.getUint32(24,true)&0xffffff),1+(v.getUint32(27,true)&0xffffff));
      }else if(tag(12)==='VP8 ')dimensions(v.getUint16(26,true)&16383,v.getUint16(28,true)&16383);
      else if(tag(12)==='VP8L')dimensions(1+(v.getUint32(21,true)&16383),1+((v.getUint32(21,true)>>>14)&16383));
      else throw Error(invalid);
      return 'image/webp';
    }
    if(tag(4)==='ftyp' && ['heic','heix','mif1'].includes(tag(8))){
      let found=false;
      for(let i=12;i+16<=v.byteLength;i++)if(u(i)===105 && tag(i)==='ispe'){
        const w=v.getUint32(i+8), h=v.getUint32(i+12);
        if(w*h>50000000||w>12000||h>12000)throw Error('Слишком большое фото. Выбери снимок меньшего размера.');
        found=true;
      }
      if(found)return 'image/heic';
    }
    throw Error(invalid);
  }
  async function preview(file,canvas,current){
    if(!file?.size || file.size>MAX_BYTES)throw Error('Выбери непустое фото до 20 МБ.');
    const type=inspect(await file.slice(0,1048576).arrayBuffer());
    if(!current())return;
    const image=new Image(),url=URL.createObjectURL(file.slice(0,file.size,type));
    try{
      image.src=url;
      try{await image.decode();}catch{throw Error(type==='image/heic'?'Браузер не открыл HEIC. Выбери JPEG или сделай снимок камерой.':invalid);}
      if(!current())return;
      const w=image.naturalWidth,h=image.naturalHeight;
      dimensions(w,h);
      const scale=Math.min(1,960/Math.max(w,h));
      canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));
      dimensions(canvas.width,canvas.height);
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(!ctx)throw Error(invalid);
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
    }finally{URL.revokeObjectURL(url);image.removeAttribute('src');}
  }
  const fileTypes='image/jpeg,image/png,image/webp,image/heic,image/heif';
  const render=()=>`<section data-photo-root class="scan aux">
    <div class="scan-intro"><h1>Распознать по фото</h1>
      <p>Помести одно блюдо в центр кадра. Подтверди название и укажи вес или число порций.</p></div>
    <div class="scan-layout">
      <div class="scan-left"><section class="scan-camera">
        <canvas hidden aria-label="Предпросмотр выбранной фотографии" role="img"></canvas>
        <div class="scan-empty" aria-hidden="true"><svg viewBox="0 0 200 140" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M8 35V16q0-8 8-8h23m122 0h23q8 0 8 8v19M8 105v19q0 8 8 8h23m122 0h23q8 0 8-8v-19"/><circle cx="100" cy="70" r="52"/><circle cx="100" cy="70" r="42" opacity=".55"/><path d="M30 30v23q0 8 8 8t8-8V30m-8 0v80m121 0V30q14 11 10 43h-10M80 83q-4-32 40-35-2 45-40 35Zm-5 8 33-31"/></svg></div>
        <div class="scan-actions">
          <label class="primary">Снять фото<input aria-label="Снять фото" type="file" capture="environment" accept="image/*" data-camera></label>
          <label class="muted-button">Выбрать фото<input aria-label="Выбрать фото" type="file" accept="${fileTypes}" data-library></label>
        </div>
        <button class="scan-remove" type="button" hidden>Убрать фото</button>
        <p>Фото обрабатывается на устройстве и удаляется из раздела при выходе. До 20 МБ. Первая загрузка модели с движком — около 21 МБ по сети.</p>
      </section>
      <details class="scan-privacy"><summary>Как работает распознавание</summary>
      <p>MobileNetV2 различает 101 категорию еды. Для первого анализа потребуется интернет и около 21 МБ. Если браузер сохранил модель, повторный анализ доступен без сети.</p>
      <p>Фото не отправляется на сервер. Модель может принять за еду даже посторонний предмет. По фото нельзя надёжно определить вес, состав или аллергены. Для расчёта нужен твой выбор.</p></details></div>
      <section class="scan-choice panel"><h2>Что на тарелке?</h2>
        <p data-status role="status">Добавь фото или выбери блюдо вручную.</p>
        <button hidden type="button" class="muted-button" data-retry>Повторить анализ</button>
        <div data-guesses></div><div data-matches></div>
        <label>Поиск по названию<input type="search" autocomplete="off" maxlength="90" placeholder="Например, сырники" data-query></label>
        <div data-search-results></div>
      </section>
    </div>
    <section hidden class="panel scan-result" data-result><h2 tabindex="-1"></h2>
      <div data-amount></div><div data-output aria-live="polite"></div></section>
  </section>`;
  let cleanup=null, refresh=()=>{}, selection=null;
  function leave(){
    cleanup?.();cleanup=null;refresh=()=>{};
  }
  window.addEventListener('pagehide',()=>cleanup?.());
  function bind(main,api){
    leave();
    const root=main.querySelector('[data-photo-root]'), q=s=>root.querySelector(s), e=api.escape;
    const canvas=q('canvas'),status=q('[data-status]'),guesses=q('[data-guesses]'),matches=q('[data-matches]');
    const search=q('[data-query]'),found=q('[data-search-results]'),result=q('[data-result]'),amount=q('[data-amount]'),output=q('[data-output]');
    const labels=window.FoodLabels||[], refs=window.FoodReference||{};
    const recipes=api.getRecipes(), byId=new Map(recipes.map(r=>[r.id,r]));
    const aliases=new Map();
    for(const item of labels)for(const id of item.ids)aliases.set(id,(aliases.get(id)||'')+' '+item.label+' '+item.key);
    const entries=recipes.map(r=>({r,text:api.normalize(r.name+' '+(r.en||'')+' '+(aliases.get(r.id)||''))}));
    let token=0,busy=false;
    function resetImage(replacing=false){
      token++;
      if(!replacing||busy)window.FoodAI?.dispose();
      busy=false;
      canvas.hidden=true;canvas.width=canvas.height=0;
      q('.scan-empty').hidden=false;q('.scan-remove').hidden=true;q('[data-retry]').hidden=true;
      guesses.replaceChildren();matches.replaceChildren();
      status.textContent='Добавь фото или выбери блюдо вручную.';

    }
    cleanup=resetImage;
    const recipeButton=r=>`<button type="button" data-pick="${e(r.id)}">${e(r.name)}<small>${r.nutrition?'КБЖУ на порцию':'Без КБЖУ'} · ${e(r.country||'рецепт')}</small></button>`;
    const referenceButton=k=>`<button type="button" data-ref="${e(k)}">${e(refs[k].name)}<small>Справочник · на 100 г</small></button>`;
    function searchNow(){
      const query=api.normalize(search.value);
      if(!query){found.replaceChildren();return;}
      const words=query.split(' ');
      const list=entries.filter(({text})=>words.every(word=>text.includes(word)))
        .sort((a,b)=>Number(b.text.startsWith(query))-Number(a.text.startsWith(query))||Number(!!b.r.nutrition)-Number(!!a.r.nutrition));
      const referenceKeys=Object.keys(refs).filter(k=>words.every(word=>api.normalize(refs[k].name+' '+k+' '+(labels.find(x=>x.key===k)?.label||'')).includes(word)));
      found.innerHTML=referenceKeys.slice(0,4).map(referenceButton).join('')+list.slice(0,8).map(x=>recipeButton(x.r)).join('')||
        '<p>Совпадений нет. Попробуй более короткое название.</p>';
      if(list.length>8)found.insertAdjacentHTML('beforeend','<p class="hint">Первые 8 совпадений. Уточни название для более точного поиска.</p>');
    }
    function candidates(index){
      const item=labels[index];if(!item)return;
      for(const button of guesses.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.guess===String(index)));
      const options=item.ids.map(id=>byId.get(id)).filter(Boolean);
      const html=options.map(recipeButton).join('')+(refs[item.key]?referenceButton(item.key):'');
      matches.innerHTML=html?'<p>Подтверди подходящий вариант</p>'+html:'<p>Для этой категории нет точного совпадения. Найди близкий рецепт по названию или выбери другой вариант.</p>';
    }
    function hideResult(){
      selection=null;result.hidden=true;output.replaceChildren();amount.replaceChildren();
    }
    async function analyze(){
      if(canvas.hidden||busy)return;
      const id=++token;
      busy=true;
      status.textContent='Анализирую фото на устройстве… При первом запуске загружается модель с движком, около 21 МБ.';
      q('[data-retry]').hidden=true;
      try{
        const predictions=await window.FoodAI.predict(canvas);
        if(id!==token||!root.isConnected)return;
        if(predictions.length!==5||predictions.some(x=>!labels[x.index]||!Number.isFinite(x.score)))throw Error();
        if(selection){status.textContent='Выбрано вручную.';return;}
        const top=predictions[0];
        const weak=top.score<0.5||top.score-predictions[1].score<0.12;
        status.textContent=(weak?'Нет уверенного совпадения. ':'Похожие блюда. ')+'Выбери категорию и проверь рецепт. Проценты показывают оценку модели среди 101 класса.';
        guesses.innerHTML=predictions.map(({index,score})=>`<button type="button" data-guess="${index}" aria-pressed="false">${e(labels[index].label)} <b>${score<0.01?'&lt;1':score>0.99?'&gt;99':Math.round(score*100)}%</b></button>`).join('');
        if(!weak&&!selection)candidates(top.index);
        if(!selection && !search.value && document.activeElement!==search && status.getBoundingClientRect().top>innerHeight-160)
          q('.scan-choice').scrollIntoView({block:'start'});
      }catch{
        if(id!==token)return;
        status.textContent='Распознавание недоступно. Проверь интернет и поддержку WebAssembly в браузере. Можно повторить или выбрать блюдо вручную.';
        q('[data-retry]').hidden=false;
      }finally{if(id===token)busy=false;}
    }
    async function change(event){
      const file=event.target.files?.[0];event.target.value='';
      if(!file)return;
      resetImage(true);hideResult();search.value='';searchNow();
      const id=token;
      status.textContent='Проверяю фото…';
      try{
        await preview(file,canvas,()=>token===id);
        if(token!==id)return;
        canvas.hidden=false;q('.scan-empty').hidden=true;q('.scan-remove').hidden=false;
        await analyze();
      }catch(error){
        if(token===id)status.textContent=error instanceof Error && error.name==='Error'?error.message:invalid;
      }
    }
    function numeric(name,label,value,max,step){
      return `<label>${label}<input name="${name}" type="number" min="${step}" max="${max}" step="${step}" inputmode="decimal" value="${e(value)}" required></label>`;
    }
    function priceOfPreparedFood(weight){
      const {city,district}=api.getLocation();
      const location=[city,district].filter(Boolean).join(' · ');
      const {packPrice,packWeight}=selection;
      if(!packPrice&&!packWeight)return '<p>Стоимость неизвестна. Укажи цену и вес в разделе «Указать цену готового блюда» или выбери рецепт для расчёта ингредиентов.</p>';
      const cents=Math.round(Number(packPrice)*100);
      const size=Number(packWeight);
      if(!cents||!size)return '<p>Для расчёта нужны оба значения с упаковки.</p>';
      const count=api.packCount(weight,size);
      const used=cents*weight/size;
      return `<p>Готовое блюдо на тарелке ≈ <strong data-prepared-cost>${used<1?'менее 0,01 ₽':api.formatMoney(Math.round(used)/100)}</strong></p>
        <p>Покупка целых упаковок (${count} шт.) · <strong data-prepared-packs>${api.formatMoney(cents*count/100)}</strong></p>
        <p class="hint">Введено вручную · ${e(selection.date)} · ${e(location)}. Без доставки. Цена готового блюда, себестоимость ингредиентов неизвестна.</p>`;
    }
    function recalculate(){
      if(!selection)return;
      const {id,key,mode}=selection;
      const inputs=amount.querySelectorAll('input');
      for(const input of inputs)selection[input.name]=input.value;
      for(const input of inputs){
        if(!input.validity.valid && input.required){
          output.textContent=`Укажи «${input.parentElement.textContent}» от ${input.min} до ${input.max}.`;
          return;
        }
      }
      const weight=Number(selection.weight);
      if(key){
        const fmt=n=>n>0&&n<0.01?'&lt;0,01':n.toLocaleString('ru-RU',{maximumFractionDigits:2});
        const ref=refs[key],format=n=>fmt(n*weight/100);
        output.innerHTML=`<p data-photo-nutrition>Примерно <strong>${format(ref.kcal)} ккал</strong> · белки ${format(ref.protein)} г · жиры ${format(ref.fat)} г · углеводы ${format(ref.carbs)} г</p>
          <p class="hint">На 100 г · ${ref.kcal} ккал · Б ${fmt(ref.protein)} г · Ж ${fmt(ref.fat)} г · У ${fmt(ref.carbs)} г. <a href="${e(ref.url)}" target="_blank" rel="noopener noreferrer">${e(ref.source)}</a></p>
          ${[...inputs].some(i=>!i.validity.valid)?'<p>Проверь цену (от 0,01 до 100 000 ₽) и вес упаковки (от 0,1 до 10 000 г).</p>':priceOfPreparedFood(weight)}`;
      }else{
        const portions=mode==='grams'?weight/Number(selection.per):Number(selection.portions);
        if(!Number.isFinite(portions)||portions<0.001||portions>12){
          output.textContent='Проверь оба веса. Можно рассчитать от 0,001 до 12 порций рецепта.';
          return;
        }
        const transferable=Number.isInteger(portions);
        output.innerHTML=window.PhotoEstimate.render(byId.get(id),portions)+
          (transferable?'':'<p class="hint">В рецепте доступны только целые порции. Он откроется на '+api.getPortions()+' порц. по настройкам.</p>')+
          `<div class="actions"><a class="primary" data-photo-portions="${transferable?portions:''}" href="#recipe/${e(id)}">Открыть рецепт</a><a class="muted-button" href="#price-import">Импорт цен</a></div>`;
      }
    }
    function measures(){
      const {key,mode,portions,weight,per}=selection;
      amount.innerHTML=(key?'':`<div class="scan-modes"><button type="button" data-mode="servings" aria-pressed="${mode==='servings'}">Порции</button>
        <button type="button" data-mode="grams" aria-pressed="${mode==='grams'}">Граммы</button></div>`)+
        (key||mode==='grams'?
          (key?'':'<p class="hint">Взвесь одну готовую порцию выбранного рецепта. Если её вес неизвестен, используй расчёт по порциям.</p>'+numeric('per','Вес одной порции рецепта, г',per,10000,0.1))+
          numeric('weight','Вес съедобной части, г',weight,10000,0.1):
          numeric('portions','Количество порций',portions,12,0.001));
      if(key)amount.insertAdjacentHTML('beforeend',`<details><summary>Указать цену готового блюда</summary>
        <div class="scan-package">
        ${numeric('packWeight','Масса нетто одной упаковки, г',selection.packWeight,10000,0.1).replace(' required','')}
        ${numeric('packPrice','Цена упаковки, ₽',selection.packPrice,100000,0.01).replace(' required','')}
        </div></details>`);
      recalculate();
    }
    function display(focus){
      result.hidden=false;
      const heading=result.querySelector('h2');
      heading.textContent=selection.key?refs[selection.key].name:byId.get(selection.id).name;
      measures();
      if(focus){heading.focus({preventScroll:true});result.scrollIntoView({block:'start'});}
    }
    root.addEventListener('click',event=>{
      const b=event.target.closest('button');if(!b)return;
      const {guess,pick,ref,mode}=b.dataset;
      if(b.matches('.scan-remove')){resetImage();hideResult();q('[data-camera]').focus();}
      else if(b.matches('[data-retry]'))analyze();
      else if(guess!==undefined){hideResult();candidates(Number(guess));}
      else if(mode && selection){selection.mode=mode;measures();amount.querySelector('[aria-pressed=true]').focus({preventScroll:true});}
      else if(byId.has(pick)||ref&&Object.hasOwn(refs,ref)){
        selection={id:pick,key:ref,packWeight:'',packPrice:'',date:today(),area:JSON.stringify(api.getLocation()),mode:'servings',portions:'1',weight:ref?'100':'',per:''};
        display(true);
      }
    });
    search.addEventListener('input',()=>{hideResult();searchNow();});
    amount.addEventListener('input',event=>{
      if(selection && event.target.name.startsWith('pack'))selection.date=today();
      recalculate();
    });
    for(const input of root.querySelectorAll('input[type=file]'))input.addEventListener('change',change);
    refresh=()=>{
      if(selection?.key && selection.area!==JSON.stringify(api.getLocation())){
        selection.area=JSON.stringify(api.getLocation());
        selection.packPrice=selection.packWeight='';
        measures();
      }else recalculate();
    };
    if(selection){display(false);refresh();}
  }
  window.MealPhoto=Object.freeze({render,bind,leave,refresh:()=>refresh()});
})();
