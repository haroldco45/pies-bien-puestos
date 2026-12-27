'use strict';
const RAW='https://raw.githubusercontent.com/haroldco45/pies-bien-puestos/main/';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k,d){try{return JSON.parse(localStorage.getItem('pbp-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('pbp-'+k,JSON.stringify(v))}catch{}}};
let L=store.get('lang',null); if(L===null)L=/^en/i.test(navigator.language)?1:0;
const t=a=>a[L], T=(es,en)=>L?en:es;
const TZ='America/Bogota', loc=()=>L?'en-US':'es-CO';
const hoyISO=()=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(new Date());
const nDia=()=>Math.floor(Date.parse(hoyISO())/864e5);
const TABS=[['hoy',['Hoy','Today']],['aprende',['Aprende','Learn']],['decide',['Decide','Decide']],['penas',['Penas','Penalties']],['denuncia',['Denuncia','Report']],['examen',['Examen','Exam']]];
let hechas=new Set(store.get('hechas',[])), noticias=null, cargando=false, filtroN='todas', perfil=store.get('perfil','todos'), slideT;
const visto=[];  // respuestas de casos de esta ronda

function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
async function copiar(txt){try{await navigator.clipboard.writeText(txt)}catch{const a=document.createElement('textarea');a.value=txt;document.body.append(a);a.select();document.execCommand('copy');a.remove()}toast(T('Texto copiado','Text copied'))}
async function compartir(){const url=location.href.split('#')[0],text=T('Aprenda gratis a reconocer, evitar y denunciar la corrupción. ¿Usted qué haría?','Learn for free how to spot, avoid and report corruption. What would you do?');
  if(navigator.share){try{await navigator.share({title:'Pies Bien Puestos',text,url})}catch{}}else open('https://wa.me/?text='+encodeURIComponent(text+' '+url),'_blank','noopener')}
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- Encabezado ---------- */
function cabeza(ruta){
  clearInterval(slideT);
  const bar=`<div class="bar"><span>Pies Bien Puestos</span><div><button class="pill" data-act="share">${T('Compartir','Share')}</button><button class="pill" data-act="lang" aria-label="${T('Switch to English','Cambiar a español')}">${T('English','Español')}</button></div></div>`;
  if(ruta!=='hoy'){$('#top').innerHTML=`<div class="compact">${bar}</div>`;return}
  const S=['plaza','obra','escuela','justicia','caucasia'];
  $('#top').innerHTML=`<div class="hero">${S.map((s,i)=>`<div class="sl${i?'':' on'}" style="background-image:url(img/${s}.jpg)"></div>`).join('')}${bar}
  <div class="hb"><h1>${T('Pies bien<em>puestos</em>','Feet on<em>the ground</em>')}</h1><p class="lead">${T('Escuela gratis contra la corrupción. Aprenda a reconocerla, a decir que no y a denunciarla sin exponerse.','A free school against corruption. Learn to spot it, to say no and to report it safely.')}</p>
  <div class="row"><a class="btn sun" href="#aprende">${hechas.size?T('Seguir aprendiendo','Keep learning'):T('Empezar a aprender','Start learning')}</a><a class="btn line" href="#decide">${T('¿Usted qué haría?','What would you do?')}</a></div></div></div>`;
  let i=0;slideT=setInterval(()=>{const a=$$('.sl');if(!a.length)return;a[i].classList.remove('on');i=(i+1)%a.length;a[i].classList.add('on')},6500);
}

/* ---------- Hoy ---------- */
const CATS={todas:['Todas','All'],prevencion:['Prevención','Prevention'],control:['Control','Oversight'],sancion:['Sanciones','Penalties'],casos:['Casos','Cases']};
function vHoy(){
  const c=CASOS[nDia()%CASOS.length], f=FRASES[nDia()%FRASES.length];
  return `<section><h2>${T('Hoy','Today')}</h2><p class="sub">${esc(new Intl.DateTimeFormat(loc(),{dateStyle:'full',timeZone:TZ}).format(new Date()))}</p>
   <div class="card say">${esc(t(f))}</div>
   <div class="card stat"><b data-n="37">37</b><p>${T('puntos de 100 sacó Colombia en percepción de corrupción en 2025. Puesto 99 entre 182 países.','out of 100: Colombia’s 2025 corruption perception score. Ranked 99th of 182 countries.')}</p><div class="meter"><i data-w="37"></i></div><small>${T('0 es muy corrupto, 100 es muy limpio. Fuente: Transparencia por Colombia.','0 is highly corrupt, 100 is very clean. Source: Transparencia por Colombia.')}</small></div></section>
  <section><h2>${T('El caso de hoy','Today’s case')}</h2><div id="caso">${casoHTML(c)}</div></section>
  <section><h2>${T('Noticias','News')}</h2><p class="sub" id="nstat"></p><button class="btn" data-act="refresh">${T('Actualizar','Refresh')}</button>
   <div class="chips" id="nch">${Object.entries(CATS).map(([k,v])=>`<button class="chip" data-nf="${k}" aria-pressed="${k===filtroN}">${t(v)}</button>`).join('')}</div>
   <p class="warn">${T('Toda persona es inocente hasta que un juez la condene. Las noticias son de los medios citados.','Everyone is innocent until convicted by a court. News belongs to the outlets cited and is in Spanish.')}</p><div class="news" id="news"></div></section>`;
}
function hace(d){const m=Math.max(0,Math.round((Date.now()-new Date(d))/6e4)),r=new Intl.RelativeTimeFormat(loc(),{numeric:'auto'});return m<60?r.format(-m,'minute'):m<1440?r.format(-Math.round(m/60),'hour'):r.format(-Math.round(m/1440),'day')}
let nMax=8;
function pintaNoticias(){
  const e=$('#news');if(!e)return;
  const s=$('#nstat');
  s.textContent=cargando?T('Buscando noticias…','Looking for news…'):noticias?.actualizado?T('Actualizadas ','Updated ')+hace(noticias.actualizado):T('No se pudieron cargar. Revise su conexión y toque Actualizar.','Could not load. Check your connection and tap Refresh.');
  const it=(noticias?.items||[]).filter(n=>filtroN==='todas'||n.cat===filtroN);
  e.innerHTML=it.slice(0,nMax).map(n=>`<a href="${/^https:\/\//.test(n.link)?esc(n.link):'#hoy'}" target="_blank" rel="noopener"><b>${esc(n.titulo)}</b><small>${esc(n.fuente)} · ${hace(n.fecha)}</small></a>`).join('')+(it.length>nMax?`<div class="row"><button class="btn line" data-act="mas">${T('Ver más noticias','Show more news')}</button></div>`:'')+(!it.length&&noticias?.items?.length?`<p>${T('No hay noticias de este tema por ahora.','No news on this topic right now.')}</p>`:'');
}
async function cargar(manual){
  if(cargando)return;cargando=true;pintaNoticias();let j=null;
  for(const b of [RAW,'./']){try{const r=await fetch(b+'data/noticias.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout?.(9000)});if(r.ok){j=await r.json();if(j.items?.length)break}}catch{}}
  if(j?.items?.length){noticias=j;store.set('news',j)}else noticias=noticias||store.get('news',null);
  cargando=false;pintaNoticias();if(manual)toast(j?.items?.length?T('Noticias al día','News is up to date'):T('Sin conexión por ahora','No connection right now'));
}

/* ---------- Aprende ---------- */
const PERF={todos:['Todas','All'],servidor:['Soy empleado público','Public employee'],contratista:['Soy contratista','Contractor'],ciudadano:['Soy ciudadano','Citizen'],joven:['Soy joven','Young person']};
const paraMi=()=>LECCIONES.filter(l=>perfil==='todos'||l.para.includes(perfil)||l.para.includes('todos'));
function vAprende(){
  return `<section><h2>${T('Aprenda en lecciones cortas','Learn in short lessons')}</h2><p class="sub">${T('Escoja quién es usted y le muestro lo que más le sirve.','Choose who you are to see what helps you most.')}</p>
  <div class="chips">${Object.entries(PERF).map(([k,v])=>`<button class="chip" data-perf="${k}" aria-pressed="${k===perfil}">${t(v)}</button>`).join('')}</div>
  <p>${T(`Lleva ${hechas.size} de ${LECCIONES.length} lecciones.`,`You have finished ${hechas.size} of ${LECCIONES.length} lessons.`)}</p><div class="prog"><i style="width:${hechas.size/LECCIONES.length*100}%"></i></div>
  <div class="les">${paraMi().map(l=>`<button class="lc" data-les="${l.id}" style="background-image:url(img/${l.foto}.jpg)"><span>${hechas.has(l.id)?`<small>${T('Terminada','Completed')}</small>`:''}${esc(t(l.t))}</span></button>`).join('')}</div></section>
  <section><h2>${T('Antes de firmar','Before you sign')}</h2><p class="sub">${T('Ocho preguntas para saber si puede firmar tranquilo.','Eight questions to know if you can sign with peace of mind.')}</p><div class="card">${SEMAFORO.map((q,i)=>`<div class="yn"><span>${esc(t(q))}</span><div><button class="y" data-yn="${i}" data-v="1" aria-pressed="false">${T('Sí','Yes')}</button><button class="n" data-yn="${i}" data-v="0" aria-pressed="false">No</button></div></div>`).join('')}<div id="sem" aria-live="polite"></div></div></section>`;
}
function vLeccion(id){
  const l=LECCIONES.find(x=>x.id===id);if(!l)return vAprende();
  return `<section><a href="#aprende">${T('Volver a las lecciones','Back to lessons')}</a><img class="photo" src="img/${l.foto}.jpg" alt=""><h2>${esc(t(l.t))}</h2>
  ${'speechSynthesis'in window?`<div class="row"><button class="btn line" data-act="voz">${T('Escuchar la lección','Listen to the lesson')}</button></div>`:''}
  <div class="read">${l.p.map(p=>`<p>${esc(t(p))}</p>`).join('')}</div><div class="card key">${esc(t(l.k))}</div>
  <div class="card"><h3>${esc(t(l.q))}</h3><div id="lq">${l.o.map((o,i)=>`<button class="opt" data-lq="${i}">${esc(t(o))}</button>`).join('')}</div><div id="lf" aria-live="polite"></div></div></section>`;
}
let semV={};
function semaforo(b){
  const i=b.dataset.yn;semV[i]=+b.dataset.v;$$(`[data-yn="${i}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));
  const v=Object.values(semV),no=v.filter(x=>!x).length,e=$('#sem');
  if(no)e.innerHTML=`<div class="fb r"><b>${T('No firme todavía','Do not sign yet')}</b>${T(`Tiene ${no} respuesta${no>1?'s':''} en «No». Resuélvalo primero y deje constancia por escrito.`,`You have ${no} "No" answer${no>1?'s':''}. Solve that first and leave a written record.`)}</div>`;
  else if(v.length===SEMAFORO.length)e.innerHTML=`<div class="fb g"><b>${T('Va por buen camino','You are on the right track')}</b>${T('Guarde copia de los soportes. Si le queda una duda legal, consulte a la oficina jurídica.','Keep copies of the supporting documents. If a legal doubt remains, ask the legal office.')}</div>`;else e.innerHTML='';
}
function voz(b){
  const s=speechSynthesis,ps=$$('.read p, .key');
  if(voz.on){voz.on=false;s.cancel();ps.forEach(p=>p.classList.remove('on'));b.textContent=T('Escuchar la lección','Listen to the lesson');return}
  voz.on=true;s.cancel();b.textContent=T('Detener la voz','Stop reading');const vs=s.getVoices(),pref=L?['en-US','en']:['es-CO','es-US','es-MX','es-419','es'];
  const v=pref.map(p=>vs.find(x=>x.lang.replace('_','-').startsWith(p))).find(Boolean);
  ps.forEach((p,i)=>{const u=new SpeechSynthesisUtterance(p.textContent);u.lang=v?.lang||(L?'en-US':'es-CO');if(v)u.voice=v;u.rate=.96;
    u.onstart=()=>{if(voz.on){ps.forEach(x=>x.classList.remove('on'));if(p.closest('.read'))p.classList.add('on')}};
    if(i===ps.length-1)u.onend=()=>{if(voz.on&&b.isConnected)voz(b)};s.speak(u)});
}

/* ---------- Decide ---------- */
const NOTA=[['Buena decisión','Good decision','g'],['Cuidado, no basta','Careful, not enough','m'],['Por ahí empieza el problema','That is where trouble begins','r']];
let casos=[],ci=0,ordenOp={};
const op=c=>{const k=CASOS.indexOf(c);return ordenOp[k]=ordenOp[k]||shuffle([0,1,2])};
function casoHTML(c){const k=CASOS.indexOf(c);return `<div class="card" data-caso="${k}"><p class="role">${T('Usted es: ','You are: ')}${esc(t(c.rol).toLowerCase())}</p><h3>${esc(t(c.t))}</h3><p>${esc(t(c.s))}</p>${op(c).map(i=>`<button class="opt" data-op="${i}">${esc(t(c.o[i][0]))}</button>`).join('')}<div class="cf" aria-live="polite"></div></div>`}
function vDecide(){
  if(!casos.length){casos=shuffle(CASOS);ci=0;visto.length=0}
  if(ci>=casos.length){const b=visto.filter(x=>!x).length;return `<section><h2>${T(`Decidió bien en ${b} de ${casos.length} casos`,`You decided well in ${b} of ${casos.length} cases`)}</h2><p class="sub">${b>=10?T('Usted tiene los pies bien puestos. Rete a un compañero a hacerlo.','Your feet are firmly on the ground. Challenge a coworker.'):T('Repase las lecciones y vuelva a intentarlo. Equivocarse aquí no cuesta nada.','Review the lessons and try again. Mistakes here cost nothing.')}</p><div class="row"><button class="btn sun" data-act="otra">${T('Jugar otra vez','Play again')}</button><button class="btn line" data-act="share">${T('Retar a alguien','Challenge someone')}</button></div></section>`}
  return `<section><h2>${T('¿Usted qué haría?','What would you do?')}</h2><p class="sub">${T('Situaciones inventadas, pero que pasan todos los días.','Fictional situations that happen every day.')}</p><p>${T('Caso','Case')} ${ci+1} ${T('de','of')} ${casos.length}</p><div class="prog"><i style="width:${ci/casos.length*100}%"></i></div>${casoHTML(casos[ci])}<div class="row"><button class="btn" id="sig" data-act="sig" hidden>${T('Siguiente caso','Next case')}</button></div></section>`;
}
function respCaso(b){
  const card=b.closest('[data-caso]'),c=CASOS[card.dataset.caso];if(card.dataset.ok)return;card.dataset.ok=1;
  const i=+b.dataset.op,n=c.o[i][1];$$('.opt',card).forEach(x=>{x.disabled=true;if(c.o[x.dataset.op][1]===0)x.classList.add('g')});b.classList.add(NOTA[n][2]);
  $('.cf',card).innerHTML=`<div class="fb ${NOTA[n][2]}"><b>${t(NOTA[n])}</b>${esc(t(c.o[i][2]))}</div>`+(n?`<div class="fb"><b>${T('Lo mejor era','The best choice was')}</b>${esc(t(c.o.find(x=>x[1]===0)[0]))}. ${esc(t(c.o.find(x=>x[1]===0)[2]))}</div>`:'');
  if($('#sig')){visto.push(n);$('#sig').hidden=false}
}

/* ---------- Penas ---------- */
const an=m=>{const y=Math.floor(m/12),r=m%12;return r?T(`${y} año${y===1?'':'s'} y ${r} mes${r>1?'es':''}`,`${y} yr ${r} mo`):T(`${y} años`,`${y} years`)};
function vPenas(){return `<section><h2>${T('Lo que cuesta ser corrupto','What corruption costs you')}</h2><p class="sub">${T('Penas de prisión del Código Penal. También hay multa e inhabilidad para trabajar con el Estado, y la pena puede subir según el caso.','Prison terms in the Colombian Penal Code. Fines and disqualification from public work also apply, and terms can rise depending on the case.')}</p>
 <label>${T('Buscar','Search')}<input id="bd" type="search" placeholder="${T('Ejemplo: regalo, contrato, carro','Example: gift, contract, car')}"></label><div id="dl">${delitos('')}</div></section>
 <section><h2>${T('Sanciones disciplinarias','Disciplinary sanctions')}</h2><p class="sub">${T('Son aparte de la cárcel. Las fija el artículo 48 de la Ley 1952 de 2019.','These are separate from prison. Set by article 48 of Law 1952 of 2019.')}</p>
 ${[[['Falta gravísima con intención','Very serious, intentional'],['Destitución e inhabilidad de 10 a 20 años','Dismissal and disqualification for 10 to 20 years']],[['Falta gravísima con culpa gravísima','Very serious, extreme negligence'],['Destitución e inhabilidad de 5 a 10 años','Dismissal and disqualification for 5 to 10 years']],[['Falta gravísima con culpa grave','Very serious, gross negligence'],['Suspensión de 3 a 48 meses e inhabilidad especial','Suspension of 3 to 48 months and special disqualification']],[['Falta grave con intención','Serious, intentional'],['Suspensión de 3 a 24 meses e inhabilidad especial','Suspension of 3 to 24 months and special disqualification']]].map(x=>`<div class="card"><h3>${t(x[1])}</h3><p>${t(x[0])}</p></div>`).join('')}</section>`}
const nrm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function delitos(q){q=nrm(q.trim());const r=DELITOS.filter(d=>!q||nrm([d[0],...d[1],...d[3],...d[4]].join(' ')).includes(q));
 return r.map(d=>`<details${q&&r.length<4?' open':''}><summary><span>${esc(t(d[1]))}</span><span>${d[2]?T(`hasta ${an(d[2][1])}`,`up to ${an(d[2][1])}`):T('Pierde el cargo','Loses the job')}</span></summary><div>${d[2]?`<div class="scale"><i style="left:${d[2][0]/270*100}%;width:${(d[2][1]-d[2][0])/270*100}%"></i></div><p><b>${T('Prisión de','Prison from')} ${an(d[2][0])} ${T('a','to')} ${an(d[2][1])}</b> (${d[2][0]} ${T('a','to')} ${d[2][1]} ${T('meses','months')})</p>`:''}<p>${esc(t(d[3]))}</p><p><b>${T('Ejemplo: ','Example: ')}</b>${esc(t(d[4]))}</p><p class="role">${T('Código Penal, artículo','Penal Code, article')} ${d[0]}</p></div></details>`).join('')||`<p>${T('No encontré ese delito. Pruebe con otra palabra.','No match. Try another word.')}</p>`}

/* ---------- Denuncia ---------- */
const DEST=[['quejas@procuraduria.gov.co','Procuraduría General de la Nación'],['cgr@contraloria.gov.co','Contraloría General de la República'],['ges.documentalpqrs@fiscalia.gov.co','Fiscalía General de la Nación'],['contacto@presidencia.gov.co','Secretaría de Transparencia de la Presidencia de la República']];
let F={tipo:'peticion',dest:[0,1,2,3]};
const campo=(k,l,ph,ex='')=>`<label>${l}<input data-f="${k}" value="${esc(F[k]||'')}" placeholder="${ph||''}" ${ex}></label>`;
function vDenuncia(){return `<section><h2>${T('Dónde denunciar','Where to report')}</h2><p class="sub">${T('Todas son gratis y no necesita abogado.','All are free and you do not need a lawyer.')}</p>
 <div class="can">${CANALES.map(c=>`<div class="card"><h3>${t(c.n)}</h3><p>${t(c.d)}</p>${c.tel2?`<p>${T('Desde fijo: ','From a landline: ')}<a href="tel:${c.tel2}">01 8000 919 748</a></p>`:''}<div class="row"><a class="btn sun" href="tel:${c.tel}">${T('Llamar al ','Call ')}${t(c.tl)}</a><a class="btn line" href="${c.web}" target="_blank" rel="noopener">${T('Página web','Website')}</a></div></div>`).join('')}</div>
 <p class="warn"><b>${T('Si corre peligro','If you are in danger')}</b><br>${T('Llame al 123. No confronte a nadie ni cuente que va a denunciar. Pida reserva de su identidad.','Call 123. Do not confront anyone or say you are going to report. Ask for your identity to be kept confidential.')}</p></section>
 <section><h2>${T('Escriba su documento','Write your document')}</h2><p class="sub">${T('Llene los datos y envíelo a todas las entidades de una sola vez. Nada se guarda ni pasa por esta app.','Fill in the details and send it to every agency at once. Nothing is stored or passes through this app. The document is written in Spanish because Colombian authorities will read it.')}</p>
 <div class="card"><label>${T('Qué quiere hacer','What do you want to do')}<select data-f="tipo"><option value="peticion"${F.tipo==='peticion'?' selected':''}>${T('Pedir explicaciones (derecho de petición)','Ask for explanations (petition)')}</option><option value="denuncia"${F.tipo==='denuncia'?' selected':''}>${T('Poner en conocimiento un posible hecho de corrupción','Report a possible act of corruption')}</option></select></label>
 ${campo('entidad',T('Entidad pública','Public agency'),T('Ejemplo: Alcaldía de mi municipio','Example: my city hall'))}${campo('correoE',T('Correo de esa entidad (si lo tiene)','That agency’s email (if known)'),'','type="email" inputmode="email"')}${campo('lugar',T('Municipio y departamento','Town and department'))}${campo('contrato',T('Número de contrato u obra (si lo sabe)','Contract number or project (if known)'))}${campo('cuando',T('Cuándo pasó','When it happened'))}
 <label>${T('Qué pasó','What happened')}<textarea data-f="hechos" placeholder="${T('Cuente hechos: qué vio, quiénes estaban, cuánta plata, qué pruebas hay.','State facts: what you saw, who was there, how much money, what evidence exists.')}">${esc(F.hechos||'')}</textarea></label>
 ${campo('nombre',T('Su nombre (vacío si quiere ser anónimo)','Your name (leave blank to stay anonymous)'),'','autocomplete="name"')}${campo('correo',T('Correo para la respuesta','Email for the reply'),'','type="email" inputmode="email" autocomplete="email"')}
 <p class="sub">${T('Si envía desde su correo personal, su dirección queda a la vista. Para ser anónimo use la Línea 157 o la página de la entidad.','Sending from your personal email reveals your address. To stay anonymous use Line 157 or the agency’s website.')}</p>
 <label class="ck"><input type="checkbox" data-f="reserva"${F.reserva?' checked':''}><span>${T('Pedir reserva de mi identidad','Request that my identity be kept confidential')}</span></label>
 <h3 style="margin-top:22px">${T('Enviar copia a','Send a copy to')}</h3>${DEST.map((d,i)=>`<label class="ck"><input type="checkbox" data-dest="${i}"${F.dest.includes(i)?' checked':''}><span>${d[1]}</span></label>`).join('')}
 <h3 style="margin-top:22px">${T('Así queda','Preview')}</h3><pre id="doc" lang="es"></pre>
 <div class="row"><button class="btn sun" data-act="enviar">${T('Enviar por correo a todos','Email it to everyone')}</button><button class="btn line" data-act="copiar">${T('Copiar texto','Copy text')}</button></div>
 <p class="warn">${T('Revise todo antes de enviar. Escriba solo lo que le conste: denunciar algo que sabe que es falso es delito. Guarde el número de radicado; si no se lo mandan, radique también por la página de la entidad.','Review everything before sending. Write only what you know to be true: knowingly false reports are a crime. Keep the filing number; if you do not receive one, also file on the agency’s website.')}</p></div></section>`}
function documento(){
  const v=(k,d)=>(F[k]||'').trim()||d, fecha=new Intl.DateTimeFormat('es-CO',{dateStyle:'long',timeZone:TZ}).format(new Date()), pet=F.tipo==='peticion', copias=F.dest.map(i=>DEST[i][1]);
  const contrato=v('contrato','');
  return `${v('lugar','[Municipio y departamento]')}, ${fecha}

Señores
${v('entidad','[Nombre de la entidad]')}
${copias.length?'Con copia a: '+copias.join('; ')+'\n':''}
Asunto: ${pet?'Derecho de petición':'Información sobre posibles hechos de corrupción'}${contrato?' - '+contrato:''}

Respetados señores:

${v('nombre','')?`Yo, ${v('nombre','')}, `:'Como ciudadano, '}${pet?'en ejercicio del derecho de petición (artículo 23 de la Constitución Política y Ley 1755 de 2015), presento esta solicitud.':'pongo en su conocimiento los siguientes hechos, para que se verifiquen según sus competencias.'}

HECHOS
${v('cuando','')?'Fecha aproximada: '+v('cuando','')+'\n':''}${v('hechos','[Cuente aquí qué pasó]')}

SOLICITUDES
${pet?`1. Explicar por escrito y de fondo los hechos descritos.
2. Entregar copia de los documentos relacionados${contrato?' con '+contrato:''}: contrato, estudios previos, informes de supervisión, actas y pagos realizados.
3. Informar quién es el funcionario o supervisor responsable y qué medidas se han tomado.
4. Si alguna solicitud no es de su competencia, trasladarla a la entidad competente e informarme.

Espero respuesta en los términos del artículo 14 de la Ley 1755 de 2015: diez (10) días para documentos e información y quince (15) días para las demás peticiones.`:`1. Verificar los hechos e iniciar las actuaciones que correspondan.
2. Trasladar esta información a la autoridad competente, si es otra.
3. Informar el número de radicado y el trámite que se le dé.

Hablo de hechos presuntos y respeto la presunción de inocencia de las personas involucradas.`}
${F.reserva?'\nSolicito que se mantenga la reserva de mi identidad y de mis datos personales.\n':''}
Atentamente,

${v('nombre','Ciudadano(a)')}
${v('correo','')?'Respuesta al correo: '+v('correo',''):''}`.trim();
}
const pintaDoc=()=>{const d=$('#doc');if(d)d.textContent=documento()};
function enviar(){
  if(!(F.entidad||'').trim()||(F.hechos||'').trim().length<20){toast(T('Falta la entidad o contar qué pasó','Add the agency and what happened'));$(`[data-f="${(F.entidad||'').trim()?'hechos':'entidad'}"]`).focus();return}
  const ce=(F.correoE||'').trim(); if(ce&&!/^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(ce)){toast(T('Revise el correo de la entidad','Check the agency’s email'));return}
  const to=[...(ce?[ce]:[]),...F.dest.map(i=>DEST[i][0])];if(!to.length){toast(T('Escoja al menos un destinatario','Choose at least one recipient'));return}
  location.href='mailto:'+to.join(',')+'?subject='+encodeURIComponent((F.tipo==='peticion'?'Derecho de petición - ':'Posibles hechos de corrupción - ')+F.entidad.trim())+'&body='+encodeURIComponent(documento().replace(/\n/g,'\r\n'));
}

/* ---------- Examen ---------- */
let ex=null;
function nuevoEx(){const pool=[...LECCIONES.map(l=>[l.q,l.o,l.a]),...EXTRA];ex={i:0,b:0,qs:shuffle(pool).slice(0,10).map(q=>({q,ord:shuffle([0,1,2])}))}}
function vExamen(){
  if(!ex)return `<section><img class="photo" src="img/colegio.jpg" alt=""><h2>${T('Examen y certificado','Exam and certificate')}</h2><p class="sub">${T('Son 10 preguntas. Con 8 buenas saca su certificado. Puede repetirlo las veces que quiera.','10 questions. Get 8 right to earn your certificate. Retake it as often as you like.')}</p><div class="row"><button class="btn sun" data-act="ex">${T('Empezar el examen','Start the exam')}</button></div></section>`;
  if(ex.i<10){const {q,ord}=ex.qs[ex.i];return `<section><p>${T('Pregunta','Question')} ${ex.i+1} ${T('de','of')} 10</p><div class="prog"><i style="width:${ex.i*10}%"></i></div><h2 style="font-size:1.6rem">${esc(t(q[0]))}</h2>${ord.map(i=>`<button class="opt" data-ex="${i}">${esc(t(q[1][i]))}</button>`).join('')}<div class="row"><button class="btn" data-act="exsig" id="exs" hidden>${ex.i===9?T('Ver resultado','See result'):T('Siguiente','Next')}</button></div></section>`}
  const p=ex.b>=8;return `<section><h2>${T(`Sacó ${ex.b} de 10`,`You scored ${ex.b} out of 10`)}</h2><p class="sub">${p?T('Aprobó. Escriba su nombre para el certificado.','You passed. Enter your name for the certificate.'):T('Le faltó poco. Repase las lecciones y vuelva a intentarlo.','Almost there. Review the lessons and try again.')}</p>
  ${p?`<label>${T('Su nombre','Your name')}<input id="cn" autocomplete="name" maxlength="50"></label><canvas id="cv" width="1600" height="1130" role="img" aria-label="${T('Certificado','Certificate')}"></canvas><div class="row"><button class="btn sun" data-act="cert">${T('Descargar certificado','Download certificate')}</button><button class="btn line" data-act="ex">${T('Repetir el examen','Retake the exam')}</button></div>`:`<div class="row"><button class="btn sun" data-act="ex">${T('Repetir el examen','Retake the exam')}</button><a class="btn line" href="#aprende">${T('Repasar lecciones','Review lessons')}</a></div>`}</section>`;
}
const foto=new Image();foto.src='img/plaza.jpg';
function certificado(){
  const c=$('#cv');if(!c)return;const x=c.getContext('2d'),W=1600,H=1130,D='"Bricolage Grotesque",sans-serif',S='Figtree,sans-serif';
  x.fillStyle='#063b37';x.fillRect(0,0,W,H);
  if(foto.complete&&foto.naturalWidth){const h=430,r=Math.max(W/foto.naturalWidth,h/foto.naturalHeight);x.save();x.beginPath();x.rect(0,0,W,h);x.clip();x.drawImage(foto,(W-foto.naturalWidth*r)/2,(h-foto.naturalHeight*r)/2,foto.naturalWidth*r,foto.naturalHeight*r);const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(6,59,55,.35)');g.addColorStop(1,'#063b37');x.fillStyle=g;x.fillRect(0,0,W,h+1);x.restore()}
  const tx=(s,y,z,col,f=S,w=600)=>{x.fillStyle=col;x.textAlign='center';let n=z;do{x.font=`${w} ${n}px ${f}`;n-=2}while(x.measureText(s).width>W-180&&n>20);x.fillText(s,W/2,y)};
  tx('Pies Bien Puestos',360,104,'#ffc233',D,800);tx(T('Escuela contra la Corrupción','School against Corruption'),428,44,'#fff');
  tx(T('Reconoce a','Awarded to'),540,36,'#cfe3de');tx(($('#cn').value.trim()||T('Su nombre aquí','Your name here')),650,92,'#fff',D,800);
  tx(T(`por aprobar el examen con ${ex.b} de 10 y comprometerse`,`for passing the exam with ${ex.b} out of 10 and committing`),750,38,'#fff');tx(T('a cuidar lo público con honradez.','to protect public resources with honesty.'),804,38,'#fff');
  tx(new Intl.DateTimeFormat(loc(),{dateStyle:'long',timeZone:TZ}).format(new Date()),905,34,'#ffc233');
  tx('Vibras Positivas HM · Caucasia, Antioquia',1000,32,'#fff');tx(T('Reconocimiento pedagógico. No es un título ni un documento oficial.','Educational recognition. Not a degree or official document.'),1056,27,'#cfe3de');
}

/* ---------- Pie, rutas y eventos ---------- */
async function pie(){
  $('#foot').innerHTML=`<p>${T('App ciudadana y educativa de Vibras Positivas HM. No es de ninguna entidad del Estado ni de ningún partido. Es orientación general, no asesoría legal.','Citizen and educational app by Vibras Positivas HM. Not affiliated with any government agency or party. General guidance, not legal advice.')}</p><p><a href="https://wa.me/573117700431" target="_blank" rel="noopener">${T('Escribir a Vibras Positivas HM','Message Vibras Positivas HM')}</a></p>
  <details><summary>${T('Fuentes','Sources')}</summary><div><ul>${FUENTES.map(f=>`<li><a href="${f[1]}" target="_blank" rel="noopener">${esc(f[0])}</a></li>`).join('')}</ul><p>${T('Consultadas en diciembre de 2026.','Checked in December 2026.')}</p></div></details><details><summary>${T('Créditos de las fotos','Photo credits')}</summary><div><ul id="cr"></ul></div></details>`;
  try{const j=await(await fetch('img/credits.json')).json();$('#cr').innerHTML=Object.values(j).map(c=>`<li><a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.title)}</a>, ${esc(c.author.split('\n')[0])}, ${esc(c.license)}</li>`).join('')}catch{}
}
function ruta(){const [a,b]=location.hash.slice(1).split('/');return [TABS.some(x=>x[0]===a)?a:'hoy',b]}
function pinta(scroll){
  const [r,id]=ruta();if(voz.on){voz.on=false;speechSynthesis.cancel()}
  document.documentElement.lang=L?'en':'es';cabeza(r);
  $('#tabs').innerHTML=TABS.map(x=>`<button data-tab="${x[0]}"${x[0]===r?' aria-current="page"':''}>${t(x[1])}</button>`).join('');
  $('#main').innerHTML=({hoy:vHoy,aprende:()=>id?vLeccion(id):vAprende(),decide:vDecide,penas:vPenas,denuncia:vDenuncia,examen:vExamen})[r]();
  if(r==='hoy'){cargar();setTimeout(()=>$$('[data-w]').forEach(i=>i.style.width=i.dataset.w+'%'),200)}
  if(r==='aprende'&&!id)semV={};if(r==='denuncia')pintaDoc();if(r==='examen')document.fonts?.ready.then(certificado);
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
}
const ACT={share:compartir,refresh:()=>cargar(true),voz:e=>voz(e),mas(){nMax+=12;pintaNoticias()},copiar:()=>copiar(documento()),enviar,
 lang(){L=L?0:1;store.set('lang',L);pinta();pie()},sig(){ci++;pinta(true)},otra(){casos=[];ordenOp={};pinta(true)},ex(){nuevoEx();pinta(true)},exsig(){ex.i++;pinta(true)},
 cert(){if(!$('#cn').value.trim()){toast(T('Escriba su nombre primero','Enter your name first'));$('#cn').focus();return}certificado();$('#cv').toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='certificado-pies-bien-puestos.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)})}};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.act)ACT[d.act](b);else if(d.tab){if(location.hash==='#'+d.tab)pinta(true);else location.hash=d.tab}
  else if(d.les)location.hash='aprende/'+d.les;else if(d.perf){perfil=d.perf;store.set('perfil',perfil);pinta()}
  else if(d.nf){filtroN=d.nf;nMax=8;$$('[data-nf]').forEach(x=>x.setAttribute('aria-pressed',x===b));pintaNoticias()}
  else if(d.yn)semaforo(b);else if(d.op)respCaso(b);
  else if(d.lq){const l=LECCIONES.find(x=>x.id===ruta()[1]),ok=+d.lq===l.a;b.classList.add(ok?'g':'r');b.disabled=true;
    if(ok){$$('[data-lq]').forEach(x=>x.disabled=true);hechas.add(l.id);store.set('hechas',[...hechas]);const nx=paraMi().find(x=>!hechas.has(x.id));$('#lf').innerHTML=`<div class="fb g"><b>${T('Correcto','Correct')}</b>${T('Lección terminada.','Lesson completed.')}</div><div class="row">${nx?`<a class="btn sun" href="#aprende/${nx.id}">${T('Siguiente lección','Next lesson')}</a>`:`<a class="btn sun" href="#examen">${T('Hacer el examen','Take the exam')}</a>`}</div>`}
    else $('#lf').innerHTML=`<div class="fb r"><b>${T('Esa no es','Not that one')}</b>${T('Piénselo otra vez y escoja otra.','Think again and choose another.')}</div>`}
  else if(d.ex){const q=ex.qs[ex.i].q,ok=+d.ex===q[2];if(ok)ex.b++;$$('[data-ex]').forEach(x=>{x.disabled=true;if(+x.dataset.ex===q[2])x.classList.add('g')});if(!ok)b.classList.add('r');$('#exs').hidden=false;$('#exs').focus()}
});
document.addEventListener('input',e=>{const d=e.target.dataset;
  if(e.target.id==='bd')$('#dl').innerHTML=delitos(e.target.value);else if(e.target.id==='cn')certificado();
  else if(d.f){F[d.f]=e.target.type==='checkbox'?e.target.checked:e.target.value;pintaDoc()}
  else if(d.dest){const i=+d.dest;F.dest=e.target.checked?[...F.dest,i].sort():F.dest.filter(x=>x!==i);pintaDoc()}});
addEventListener('hashchange',()=>pinta(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ruta()[0]==='hoy')cargar()});
pinta();pie();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
