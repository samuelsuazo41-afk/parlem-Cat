// js/09-reconeixement-veu.js - Parlem 1.15 · mòdul 9/10
// Producció corregida per reconeixement de veu del navegador
// (SpeechRecognition / webkitSpeechRecognition), sense servidor ni comptes.
// L'àudio el processa el navegador/dispositiu; no es guarda res.
// Si no hi ha reconeixement, s'avisa i es segueix com fins ara.
function _normalitzarParla(text,nivell){
  let s=String(text||'').toLowerCase().replace(/[’]/g,"'");
  s=s.replace(/l'/g,'l ').replace(/d'/g,'d ').replace(/m'/g,'m ').replace(/t'/g,'t ').replace(/s'/g,'s ').replace(/n'/g,'n ');
  s=s.replace(/[.,;:!?¿¡()"«»—-]/g,' ').replace(/\s+/g,' ').trim();
  return s?s.split(' '):[];
}
function _senseAccents(w){return w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ç/g,'c');}
// Compara frase objectiu i transcripció paraula a paraula.
// Tolerància: majúscules/puntuació sempre; accents ignorats a A1,
// marcats com a detall a A2 i com a error a B1.
function compararParla(objectiu,dit,nivell){
  const niv=nivell||1;
  const obj=_normalitzarParla(objectiu,niv), ent=_normalitzarParla(dit,niv);
  const mateixes=[...obj].sort().join(' ')=== [...ent].sort().join(' ');
  const paraules=[]; let encerts=0;
  const max=Math.max(obj.length,ent.length);
  for(let i=0;i<max;i++){
    const o=obj[i]||'', d=ent[i]||'';
    let estat;
    if(o&&d&&o===d){estat='ok';encerts++;}
    else if(o&&d&&_senseAccents(o)===_senseAccents(d)){
      if(niv<=33){estat='ok';encerts++;}
      else if(niv<=66){estat='accent';encerts+=0.5;}
      else estat='accent';
    }
    else if(o&&!d)estat='falta';
    else if(!o&&d)estat='extra';
    else estat=(mateixes?'ordre':'canviada');
    paraules.push({objectiu:o,dit:d,estat});
  }
  const puntuacio=obj.length?Math.round(100*encerts/obj.length):0;
  return {puntuacio,paraules,ordre:mateixes&&obj.join(' ')!==ent.join(' '),
    resum:puntuacio>=90?'molt_be':puntuacio>=70?'be':puntuacio>=40?'gairebe':'torna'};
}
function _feedbackParlaHTML(res,transcripcio){
  const icona={ok:'✅',accent:'⚠️',canviada:'❌',falta:'⬜',extra:'➕',ordre:'🔀'};
  const detall=res.paraules.map(p=>{
    const mostra=p.estat==='extra'?('+'+p.dit):(p.objectiu+(p.dit&&p.dit!==p.objectiu?' → '+p.dit:''));
    return icona[p.estat]+' '+mostra;
  }).join(' · ');
  return '<p style="font-weight:800;">'+tf('parla_resultat',{puntuacio:res.puntuacio})+'</p>'
    +'<p style="font-size:13px;">'+tf('parla_entès',{text:transcripcio})+'</p>'
    +'<p style="font-size:13px;">'+detall+'</p>'
    +'<p style="font-size:13px;">'+t('parla_resum_'+res.resum)+'</p>';
}
let _reconeixementActiu=null;
function diguesLaFrase(mode){
  const esProd=mode==='prod';
  const fb=document.getElementById(esProd?'parla-feedback-prod':'parla-feedback');
  const btn=document.getElementById(esProd?'btn-digues-la-prod':'btn-digues-la');
  const objectiu=esProd?((document.getElementById('prod-frase')||{}).value||'').trim()
    :(minijoc.fraseObjectiu?minijoc.fraseObjectiu.text:'');
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){if(fb)fb.innerHTML='<p>'+t('parla_no_disponible')+'</p>';return;}
  if(!objectiu){if(fb)fb.innerHTML='<p>'+t('parla_sense_frase')+'</p>';return;}
  if(_reconeixementActiu){try{_reconeixementActiu.stop();}catch(e){}return;}
  const rec=new SR(); _reconeixementActiu=rec;
  rec.lang=CONFIG_IDIOMA.localeVeu||'ca-ES'; rec.interimResults=false; rec.maxAlternatives=1;
  const fi=()=>{_reconeixementActiu=null;if(btn){btn.disabled=false;btn.textContent=t('btn_digues_la');btn.setAttribute('aria-pressed','false');}};
  if(btn){btn.disabled=true;btn.textContent=t('parla_escoltant');btn.setAttribute('aria-pressed','true');}
  if(fb)fb.innerHTML='<p role="status">'+t('parla_escoltant')+'</p>';
  rec.onresult=ev=>{
    const transcripcio=ev.results[0][0].transcript||'';
    const res=compararParla(objectiu,transcripcio,_nivellActiuMinijoc());
    if(fb)fb.innerHTML=_feedbackParlaHTML(res,transcripcio);
    if(res.puntuacio>=70&&minijoc.fraseObjectiu)_registrarEncertRepas(minijoc.fraseObjectiu.solucio,_nivellActiuMinijoc());
    fi();
  };
  rec.onerror=ev=>{
    if(fb)fb.innerHTML='<p>'+(ev.error==='not-allowed'||ev.error==='service-not-allowed'?t('parla_sense_permis'):t('parla_error'))+'</p>';
    fi();
  };
  rec.onend=()=>{if(_reconeixementActiu===rec)fi();};
  try{rec.start();}catch(e){if(fb)fb.innerHTML='<p>'+t('parla_error')+'</p>';fi();}
}
