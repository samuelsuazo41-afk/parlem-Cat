// js/09-reconeixement-veu.js - Parlem 1.17 · mòdul 9/11
// Producció corregida per reconeixement de veu del navegador
// (SpeechRecognition / webkitSpeechRecognition), sense servidor ni comptes.
// Demana fins a 5 alternatives i puntua la que millor encaixa amb la frase.
// L'àudio el processa el navegador/dispositiu; no es guarda res.
// Si no hi ha reconeixement, s'avisa i es segueix com fins ara.
function _normalitzarParla(text,nivell){
  let s=String(text||'').toLowerCase().replace(/[’]/g,"'");
  s=s.replace(/l'/g,'l ').replace(/d'/g,'d ').replace(/m'/g,'m ').replace(/t'/g,'t ').replace(/s'/g,'s ').replace(/n'/g,'n ');
  s=s.replace(/[.,;:!?¿¡()"«»—-]/g,' ').replace(/\s+/g,' ').trim();
  return s?s.split(' '):[];
}
function _senseAccents(w){return w.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ç/g,'c');}
// Forma fonètica simplificada per comparar el que s'ha dit amb el que el
// reconeixedor ha escrit: b/v, g/j suaus, ll/y, ç/s, h muda, x, dígrafs i
// -r final feble no han de comptar com si fossin paraules diferents.
function _formaFoneticaParla(w){
  let s=_senseAccents(String(w||'').toLowerCase().replace(/ç/g,'s'));
  const subs=_pv('reconeixement.formaFonetica.substitucions',null);
  if(subs&&typeof _aplicarSubstitucions==='function'){const out=_aplicarSubstitucions(s,subs);if(out!==null){s=out;if(s.length>=5)s=s.replace(/r$/,'');return s;}}
  s=s.replace(/l·l/g,'ll').replace(/ny/g,'ñ');
  s=s.replace(/tg|tj/g,'ʎ').replace(/ll/g,'ʎ')
    .replace(/([aeiou])y([aeiou])/g,'$1ʎ$2').replace(/y/g,'i').replace(/ʎ/g,'y');
  s=s.replace(/tx/g,'tx').replace(/ig$/,'tx');
  s=s.replace(/qu/g,'k').replace(/gu([ei])/g,'g$1');
  s=s.replace(/c([ei])/g,'s$1').replace(/c/g,'k');
  s=s.replace(/g([ei])/g,'j$1').replace(/j/g,'j');
  s=s.replace(/v/g,'b').replace(/z/g,'s').replace(/x/g,'ks');
  s=s.replace(/h/g,'');
  if(s.length>=5)s=s.replace(/r$/,'');
  return s;
}
function _distanciaParla(a,b){
  let anterior=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){
    const actual=[i];
    for(let j=1;j<=b.length;j++){
      actual[j]=Math.min(actual[j-1]+1,anterior[j]+1,anterior[j-1]+(a[i-1]===b[j-1]?0:1));
    }
    anterior=actual;
  }
  return anterior[b.length];
}
function _similitudFoneticaParla(a,b){
  const fa=_formaFoneticaParla(a), fb=_formaFoneticaParla(b);
  if(!fa||!fb)return 0;
  if(fa===fb)return 1;
  return 1-_distanciaParla(fa,fb)/Math.max(fa.length,fb.length);
}
// Parelles curtes que el reconeixedor confon sovint en català. No són
// encerts plens: són «s'hi assembla», amb crèdit parcial.
const _PARELLES_PARLA={
  'al|el':0.7,'als|els':0.7,'amb|en':0.7,'a|la':0.65,'a|el':0.6,
  'del|el':0.6,'pel|el':0.6,'i|hi':0.65,'que|què':0.8,'se|es':0.65
};
function _creditParelleParla(o,d){
  const clau=[_senseAccents(o),_senseAccents(d)].sort().join('|');
  return _pv('reconeixement.parelles',_PARELLES_PARLA)[clau]||0;
}
// Crèdit d'una paraula objectiu contra una de dita (o contra 2-3 de
// enganxades, quan el reconeixedor parteix una paraula llarga).
function _creditParaulaParla(o,d,nivell,enganxades){
  if(!o||!d)return {credit:0,estat:'canviada'};
  if(o===d)return {credit:1,estat:'ok'};
  if(_senseAccents(o)===_senseAccents(d)){
    if(nivell<=33)return {credit:1,estat:'ok'};
    if(nivell<=66)return {credit:0.5,estat:'accent'};
    return {credit:0,estat:'accent'};
  }
  const parella=_creditParelleParla(o,d);
  if(parella)return {credit:parella,estat:'assembla'};
  const sim=_similitudFoneticaParla(o,d);
  if(sim===1)return {credit:0.85,estat:'assembla'};
  if(enganxades){
    // Paraula llarga partida pel reconeixedor («exercici» -> «és el sexy»):
    // només si la semblança fonètica és clara, i amb crèdit parcial acotat.
    if(_formaFoneticaParla(o).length>=7&&sim>=0.52){
      return {credit:Math.min(0.75,0.4+(sim-0.52)*0.9),estat:'assembla'};
    }
    return {credit:0,estat:'canviada'};
  }
  const llarga=Math.max(_formaFoneticaParla(o).length,_formaFoneticaParla(d).length)>=6;
  if(llarga&&sim>=0.72){
    return {credit:Math.min(0.85,0.45+(sim-0.72)*1.4),estat:'assembla'};
  }
  if(llarga&&sim>=0.62)return {credit:0.35,estat:'assembla'};
  return {credit:0,estat:'canviada'};
}
// Compara frase objectiu i transcripció amb alineació paraula a paraula.
// Tolerància: majúscules/puntuació sempre; accents ignorats a A1, marcats
// com a detall a A2 i com a error a B1; semblança fonètica amb crèdit
// parcial (⚠️ «s'hi assembla»); paraules extra penalitzen una mica.
function _compararParlaBase(objectiu,dit,nivell){
  const niv=nivell||1;
  const obj=_normalitzarParla(objectiu,niv), ent=_normalitzarParla(dit,niv);
  const mateixes=obj.length===ent.length&&[...obj].sort().join(' ')=== [...ent].sort().join(' ');
  if(mateixes&&obj.join(' ')!==ent.join(' ')){
    let encerts=0;
    const paraules=obj.map((o,i)=>{
      const d=ent[i]||'';
      const exacte=o===d;
      encerts+=exacte?1:0.5;
      return {objectiu:o,dit:d,estat:exacte?'ok':'ordre',credit:exacte?1:0.5};
    });
    const puntuacio=obj.length?Math.round(100*encerts/obj.length):0;
    return {puntuacio,paraules,ordre:true,
      resum:puntuacio>=90?'molt_be':puntuacio>=70?'be':puntuacio>=40?'gairebe':'torna'};
  }
  // Alineació dinàmica: 1-1, 1 contra 2-3 enganxades, falta o extra.
  const memo=new Map();
  function millor(i,j){
    const clau=i+'|'+j;
    if(memo.has(clau))return memo.get(clau);
    let res;
    if(i>=obj.length&&j>=ent.length)res={valor:0,paraules:[]};
    else if(i>=obj.length){
      const resta=millor(i,j+1);
      res={valor:resta.valor-0.2,paraules:[{objectiu:'',dit:ent[j],estat:'extra',credit:0},...resta.paraules]};
    }else if(j>=ent.length){
      const resta=millor(i+1,j);
      res={valor:resta.valor-0.02,paraules:[{objectiu:obj[i],dit:'',estat:'falta',credit:0},...resta.paraules]};
    }else{
      const opcions=[];
      const c1=_creditParaulaParla(obj[i],ent[j],niv,false);
      const r1=millor(i+1,j+1);
      opcions.push({valor:r1.valor+c1.credit-(c1.credit?0:0.01),
        paraules:[{objectiu:obj[i],dit:ent[j],estat:c1.estat,credit:c1.credit},...r1.paraules]});
      for(let k=2;k<=3&&j+k<=ent.length;k++){
        const enganxada=ent.slice(j,j+k).join('');
        const ck=_creditParaulaParla(obj[i],enganxada,niv,true);
        if(ck.credit>0){
          const rk=millor(i+1,j+k);
          opcions.push({valor:rk.valor+ck.credit-0.03*(k-1),
            paraules:[{objectiu:obj[i],dit:ent.slice(j,j+k).join(' '),estat:ck.estat,credit:ck.credit},...rk.paraules]});
        }
      }
      const falta=millor(i+1,j);
      opcions.push({valor:falta.valor-0.02,
        paraules:[{objectiu:obj[i],dit:'',estat:'falta',credit:0},...falta.paraules]});
      const extra=millor(i,j+1);
      opcions.push({valor:extra.valor-0.2,
        paraules:[{objectiu:'',dit:ent[j],estat:'extra',credit:0},...extra.paraules]});
      res=opcions.reduce((a,b)=>b.valor>a.valor?b:a);
    }
    memo.set(clau,res);
    return res;
  }
  const alineacio=millor(0,0);
  const puntuacio=obj.length?Math.max(0,Math.min(100,Math.round(100*alineacio.valor/obj.length))):0;
  return {puntuacio,paraules:alineacio.paraules,ordre:false,
    resum:puntuacio>=90?'molt_be':puntuacio>=70?'be':puntuacio>=40?'gairebe':'torna'};
}
function compararParla(objectiu,dit,nivell){return _compararParlaBase(objectiu,dit,nivell);}
// Tria, entre les alternatives del reconeixedor, la transcripció que millor
// encaixa amb la frase objectiu. En empat guanya la confiança del navegador
// i després l'ordre original. No registra mètriques: això ho fa una sola
// vegada compararParla amb la transcripció triada.
function triarAlternativaParla(objectiu,alternatives,nivell){
  const llista=(alternatives||[]).map((a,i)=>typeof a==='string'
    ?{transcript:a,confidence:0,index:i}
    :{transcript:(a&&a.transcript)||'',confidence:(a&&a.confidence)||0,index:i})
    .filter(a=>a.transcript.trim());
  if(!llista.length)return {transcripcio:'',resultat:_compararParlaBase(objectiu,'',nivell),alternatives:0};
  let millor=null;
  for(const alt of llista){
    const resultat=_compararParlaBase(objectiu,alt.transcript,nivell);
    const candidat={transcripcio:alt.transcript,resultat,confidence:alt.confidence,index:alt.index};
    if(!millor||candidat.resultat.puntuacio>millor.resultat.puntuacio
      ||(candidat.resultat.puntuacio===millor.resultat.puntuacio&&candidat.confidence>millor.confidence)){
      millor=candidat;
    }
  }
  return {transcripcio:millor.transcripcio,resultat:millor.resultat,alternatives:llista.length};
}
function _escaparHTMLParla(text){
  return String(text||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function _feedbackParlaHTML(res,transcripcio){
  const icona={ok:'✅',accent:'⚠️',assembla:'⚠️',canviada:'❌',falta:'⬜',extra:'➕',ordre:'🔀'};
  const detall=res.paraules.map(p=>{
    const mostra=p.estat==='extra'?('+'+p.dit):(p.objectiu+(p.dit&&p.dit!==p.objectiu?' → '+p.dit:''));
    return icona[p.estat]+' '+_escaparHTMLParla(mostra);
  }).join(' · ');
  const assembla=res.paraules.some(p=>p.estat==='assembla')
    ?'<p style="font-size:13px;">'+t('parla_assembla')+'</p>':'';
  return '<p style="font-weight:800;">'+tf('parla_resultat',{puntuacio:res.puntuacio})+'</p>'
    +'<p style="font-size:13px;">'+tf('parla_entès',{text:_escaparHTMLParla(transcripcio)})+'</p>'
    +'<p style="font-size:13px;">'+detall+'</p>'
    +assembla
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
  rec.lang=CONFIG_IDIOMA.localeVeu||'ca-ES'; rec.interimResults=false; rec.continuous=false;
  rec.maxAlternatives=5;
  const fi=()=>{_reconeixementActiu=null;if(btn){btn.disabled=false;btn.textContent=t('btn_digues_la');btn.setAttribute('aria-pressed','false');}};
  if(btn){btn.disabled=true;btn.textContent=t('parla_escoltant');btn.setAttribute('aria-pressed','true');}
  if(fb)fb.innerHTML='<p role="status">'+t('parla_escoltant')+'</p>';
  rec.onresult=ev=>{
    const alternatives=[];
    const resultat=ev.results&&ev.results[0];
    if(resultat)for(let i=0;i<resultat.length;i++)alternatives.push(resultat[i]);
    const tria=triarAlternativaParla(objectiu,alternatives,_nivellActiuMinijoc());
    const transcripcio=tria.transcripcio;
    // compararParla (embolcallat per mètriques) registra un sol resultat.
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
