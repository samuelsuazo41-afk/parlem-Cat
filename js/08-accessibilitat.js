// js/08-accessibilitat.js - Parlem 1.17 · mòdul 8/11 (ordre de càrrega a index.html)
// ACCESSIBILITAT: cobreix l'HTML generat dinàmicament (targetes, missions,
// emojis, cercador) sense canviar el disseny: rol, focus i teclat.
function millorarAccessibilitat(root){
  const scope=root&&root.querySelectorAll?root:document;
  scope.querySelectorAll('img:not([alt])').forEach(img=>{img.alt='';});
  scope.querySelectorAll('input:not([aria-label])').forEach(inp=>{
    const etiqueta=inp.id==='cerca-biblioteca'?'Cerca a la biblioteca':inp.id==='prod-frase'?'Escriu la teva frase sencera en català':(inp.placeholder||inp.id||'Camp de text');
    inp.setAttribute('aria-label',etiqueta);});
  scope.querySelectorAll('[onclick]').forEach(el=>{
    if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName))return;
    if(!el.hasAttribute('role'))el.setAttribute('role','button');
    if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','0');
    if(!el.hasAttribute('aria-label')){
      const nom=(el.getAttribute('title')||el.textContent||'').replace(/\s+/g,' ').trim();
      if(nom)el.setAttribute('aria-label',nom.slice(0,120));}
    if(!el.dataset.a11yTeclat){el.dataset.a11yTeclat='1';
      el.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();el.click();}});}});
  scope.querySelectorAll('.emoji-item:not([aria-label])').forEach(el=>{
    const nom=el.querySelector('.emoji-name')?.textContent?.trim();
    if(nom&&nom!=='???')el.setAttribute('aria-label',nom);});
  scope.querySelectorAll('.nav-item').forEach(b=>{
    if(b.classList.contains('active'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  scope.querySelectorAll('.sub-tab-btn,.minijoc-fase').forEach(b=>{
    b.setAttribute('aria-pressed',b.classList.contains('active')||b.classList.contains('activa')?'true':'false');});
  scope.querySelectorAll('button:not([aria-label])').forEach(b=>{
    const nom=(b.textContent||'').replace(/\s+/g,' ').trim();
    if(!nom)b.setAttribute('aria-label',b.title||'Botó');});
  scope.querySelectorAll('[role="progressbar"]:not([aria-valuenow])').forEach(bar=>{
    const fill=bar.firstElementChild;
    const pct=fill&&fill.style?parseFloat(fill.style.width):NaN;
    if(!isNaN(pct))bar.setAttribute('aria-valuenow',String(Math.round(pct)));});
}
if(typeof document!=='undefined'&&document.addEventListener){
  const _a11yInit=()=>{millorarAccessibilitat(document);
    if(window.MutationObserver&&document.body){
      let pendent=false;
      new MutationObserver(()=>{if(pendent)return;pendent=true;
        requestAnimationFrame(()=>{pendent=false;millorarAccessibilitat(document);});})
        .observe(document.body,{childList:true,subtree:true});}};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_a11yInit);else _a11yInit();
}
if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(e=>console.log('SW error:',e));});}