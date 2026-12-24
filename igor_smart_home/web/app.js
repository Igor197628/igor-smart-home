'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let privateHouse=false,houseCustom=false,evDiagnostics={},chargeFeedback=null,refreshSeq=0;
let cfg,nonce,states={},page='home',last=0,online=false,busy=false,room='Todas',hours=24,history=null,historyAt=0,historyError='',histBusy=false,forecast=[],forecastAt=0,forecastBusy=false,forecastError=false;
const icons={
 home:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v6H4a1 1 0 0 1-1-1z"/>',
 energy:'<path d="M13 2 4 14h7l-1 8 10-13h-7z"/>',
 lights:'<path d="M8 16a7 7 0 1 1 8 0l-1 3H9z"/><path d="M10 22h4M9 19h6"/>',
 garage:'<path d="M3 21V8l9-5 9 5v13M6 21V11h12v10M6 15h12m-12 3h12"/>',
 cameras:'<rect x="2.5" y="6" width="14" height="12" rx="3"/><path d="m16.5 10 5-3v10l-5-3z"/><circle cx="7" cy="10" r="1"/>',
 media:'<rect x="2.5" y="4" width="19" height="14" rx="2.5"/><path d="m10 8 5 3-5 3zM8 22h8m-4-4v4"/>',
 network:'<rect x="3" y="12" width="18" height="8" rx="2"/><path d="M5 8a10 10 0 0 1 14 0M8 5a6 6 0 0 1 8 0M7 16h1m3 0h1m3 0h2"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.7 2 .9 2.4-1.4 2 3.5-2 2v2.6l2 2-2 3.5-2.4-1.4-2 .9L14 21h-4l-.7-2.7-2-.9-2.4 1.4-2-3.5 2-2v-2.6l-2-2 2-3.5 2.4 1.4 2-.9z"/>',
 sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
 battery:'<rect x="2.5" y="6" width="18" height="12" rx="2.5"/><path d="M22 10v4M7 9v6m4-6v6m4-6v6"/>',
 car:'<path d="m4 10 2-5h12l2 5M3 17v3m18-3v3"/><rect x="3" y="10" width="18" height="7" rx="2"/><path d="M6 14h1m10 0h1"/>',
 grid:'<path d="m12 2-7 20m7-20 7 20M7 8h10M4 13h16M8 17h8M3 13v3m18-3v3"/>',
 cloud:'<path d="M6 18a4 4 0 1 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 1 10z"/>',
 sofa:'<rect x="3" y="9" width="18" height="10" rx="3"/><path d="M5 9V6a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M5 19v2m14-2v2M7 14h10"/>',
 terrace:'<path d="M2 10h20Q12-4 2 10zm10 0v11M7 21h10M4 13v6m16-6v6"/>',
 kitchen:'<path d="M5 2v8m4-8v8M2 2v6a5 5 0 0 0 10 0V2M7 13v9M20 2q-6 5-6 11h6v9"/>',
 bed:'<path d="M3 19V5m18 14V8M3 15h18M3 10h7v5m0-7h8a3 3 0 0 1 3 3v4M3 19h18"/>',
 room:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m0-7h12"/>',
 themes:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.8 1.5 1.5 0 0 1 .8-2.8h3A3 3 0 0 0 21 11a9 9 0 0 0-9-8Z"/><circle cx="8" cy="8" r="1"/><circle cx="14" cy="7" r="1"/><circle cx="6" cy="13" r="1"/>',
 refresh:'<path d="M20 9a8 8 0 1 0 0 6M20 3v6h-6"/>',
 humidity:'<path d="M12 3C10 7 5 12 5 15a7 7 0 0 0 14 0c0-3-5-8-7-12z"/>',
 wind:'<path d="M3 8h13a3 3 0 1 0-3-3M3 13h17a2 2 0 1 0-2-2M3 18h10a3 3 0 1 1-3 3"/>',
 star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 plug:'<path d="M8 3v6m8-6v6M6 9h12v3a6 6 0 0 1-12 0zm6 9v3"/>'
};
const filledIcons={
 home:'<path d="M2 11 12 2l10 9-2 2-1-1v9h-5v-6h-4v6H5v-9l-1 1z"/>',
 energy:icons.energy,
 lights:'<path d="M12 2a8 8 0 0 0-5 14.2L9 20h6l2-3.8A8 8 0 0 0 12 2zm-2 20h4v1h-4z"/>',
 garage:'<path fill-rule="evenodd" d="M2 8 12 2l10 6v14H2zm4 3v10h2v-2h8v2h2V11zm2 2h8v2H8zm0 3h8v2H8z"/>',
 cameras:'<path fill-rule="evenodd" d="M5 5H14a4 4 0 0 1 4 4l5-3v12l-5-3a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zm1 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
 media:'<path fill-rule="evenodd" d="M3 3h18v15h-8v2h4v2H7v-2h4v-2H3zm6 4v7l6-3.5z"/>',
 settings:'<path fill-rule="evenodd" d="m10 2 4 0 1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2l-2-2 2-4 3 1 2-1zm2 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4 3l3 3-1 1-3-3zm13 3 3-3 1 1-3 3zM3 20l3-3 1 1-3 3zm15-3 3 3-1 1-3-3z"/>',
 battery:'<path fill-rule="evenodd" d="M2 5h19v4h2v6h-2v4H2zm3 3v8h12V8z"/><path d="M6 9h8v6H6z"/>',
 car:'<path fill-rule="evenodd" d="M2 11l3-7h14l3 7v9h-4v-3H6v3H2zm4-1h12l-2-4H8zM5 13v2h3v-2zm11 0v2h3v-2z"/>',
 grid:'<path d="m12 1-9 22h3l2-5h8l2 5h3zm0 7 2 5h-4zM2 10h20v2H2z"/>',
 cloud:'<path d="M6 20a5 5 0 0 1-1-10 7 7 0 0 1 13-2 6 6 0 0 1 0 12z"/>',
 room:'<path fill-rule="evenodd" d="M2 2h20v20H2zm3 3v14h5V5zm8 0v6h6V5zm0 9v5h6v-5z"/>',
 themes:'<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20h1a3 3 0 0 0 1-5.8c-1-.5 0-1.7 1-1.7h3a4 4 0 0 0 4-4A10 10 0 0 0 12 2zM7 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7-1a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/>',
 humidity:'<path d="M12 2C8 8 4 12 4 16a8 8 0 0 0 16 0c0-4-4-8-8-14z"/>',star:icons.star
};
const iconColors={home:'#82caba',energy:'#efc66c',lights:'#f3ca70',garage:'#a4b7df',cameras:'#9fcdf2',media:'#bdadf0',settings:'#9fb5bd',sun:'#f6c55e',battery:'#83d5ac',car:'#a6bde9',grid:'#87b8ef',cloud:'#aad6ee',room:'#b6cba1',themes:'#ef9dba',refresh:'#97d0c0',humidity:'#8ac8f5',wind:'#b9dbe1',star:'#f3ce77',clock:'#b9c9e8',plug:'#8cdbb5'};
function icon(name,pack=iconPack){const outline=icons[name]||icons.home,solid=filledIcons[name],color=iconColors[name]||'#b7d4da';let art=outline,fill='none',stroke='currentColor',width=1.8;
 if(pack==='solid'&&solid){art=solid;fill='currentColor';stroke='none'}
 if(pack==='duotone'){art='<g fill="currentColor" opacity=".18" stroke="none">'+(solid||outline)+'</g>'+outline;width=1.55}
 if(pack==='color'){art='<rect x=".5" y=".5" width="23" height="23" rx="6" fill="'+color+'" opacity=".22" stroke="none"/><g transform="translate(2 2) scale(.833)" fill="'+(solid?color:'none')+'" stroke="'+(solid?'none':color)+'">'+(solid||outline)+'</g>';width=2}
 if(pack==='playful'){art='<circle cx="12" cy="12" r="11.5" fill="'+color+'" opacity=".26" stroke="none"/><g transform="translate(2.6 2.6) scale(.78)" stroke="'+color+'" fill="none" stroke-width="2.3">'+outline+'</g><path d="M20 1v5m-2.5-2.5h5" stroke="#ffe8b0" stroke-width="1.5"/>';width=2}
 return '<svg class="icon icon-'+pack+'" viewBox="0 0 24 24" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art+'</svg>'}
const pages=[['home','home','Inicio'],['energy','energy','Energía'],['planos','home','Planos'],['garage','garage','Garaje y V2C'],['cameras','cameras','Cámaras'],['media','media','Multimedia'],['themes','themes','Temas'],['settings','settings','Estado'],['private-extension','network','Red 🔒']];
let extensionLoad=null;
function loadPrivateExtension(){
 if(window.IgorPrivateExtension)return Promise.resolve();
 if(extensionLoad)return extensionLoad;
 extensionLoad=new Promise((resolve,reject)=>{
  const css=document.createElement('link');css.rel='stylesheet';css.href='private-extension-ui.css';document.head.append(css);
  const script=document.createElement('script');script.src='private-extension-ui.js';
  script.onload=()=>window.IgorPrivateExtension?resolve():reject(new Error('Extensión incompatible'));
  script.onerror=()=>reject(new Error('Servicio privado no disponible'));
  document.head.append(script);
 }).catch(e=>{extensionLoad=null;throw e});
 return extensionLoad;
}
function mountPrivateExtension(){
 const el=document.querySelector('#private-extension-host');if(!el)return;
 el.textContent='Comprobando vínculo con el servicio privado…';
 const messages={
  missing:['Falta el archivo de vinculación','Copia extension.json a la carpeta app_configs de Erebor Smart Home y a la del servicio privado. Usa el mismo archivo en ambas.'],
  unreadable:['Archivo no legible','Comprueba los permisos de lectura de extension.json en la configuración privada.'],
  invalid:['Archivo de vinculación no válido','Comprueba que sea un JSON válido, con el formato creado por el configurador local. No compartas la clave.'],
  key_rejected:['El servicio rechaza la vinculación','Comprueba que ambas aplicaciones tienen exactamente el mismo extension.json y que el servicio puede leerlo.'],
  unreachable:['No se puede conectar al servicio','Comprueba que el servicio privado esté iniciado y su nombre de host interno coincida con extension.json.'],
  incompatible:['Respuesta incompatible del servicio','Comprueba que el servicio privado instalado sea compatible con este panel.']
 };
 function show(status){
  if(!el.isConnected||page!=='private-extension')return;
  const [title,detail]=messages[status]||['No se pudo comprobar el vínculo','Revisa el estado del servicio local y reintenta.'];
  const card=document.createElement('section');card.className='card';
  const h=document.createElement('h2');h.textContent=title;
  const p=document.createElement('p');p.textContent=detail;
  const b=document.createElement('button');b.textContent='Reintentar conexión';b.addEventListener('click',mountPrivateExtension);
  card.append(h,p,b);el.replaceChildren(card);
 }
 api('api/private-extension/status').then(result=>{
  if(!el.isConnected||page!=='private-extension')return;
  if(result.status!=='ready'){show(result.status);return}
  return loadPrivateExtension().then(()=>{if(page==='private-extension'&&el.isConnected)window.IgorPrivateExtension.mount(el,()=>nonce)});
 }).catch(()=>show('unknown'));
}
const api=async(path,opt)=>{const r=await fetch(path,{cache:'no-store',...opt});const j=await r.json();if(!r.ok)throw Error(j.error||'Error de conexión');return j};
const state=id=>states[id]?.state||'unavailable';
const ok=id=>!['unavailable','unknown','None',''].includes(state(id));
const raw=id=>ok(id)?Number(state(id)):NaN;
const num=(id,d=0)=>Number.isFinite(raw(id))?raw(id).toLocaleString('es-ES',{maximumFractionDigits:d}):'—';
const pretty=id=>ok(id)?({'on':'Activo','off':'Inactivo','idle':'En espera','playing':'Reproduciendo','paused':'En pausa'}[state(id)]||state(id)):'No disponible';
const val=(id,d=0)=>num(id,d)+' '+(states[id]?.unit||'');
const row=(label,v)=>'<div class="row"><span>'+esc(label)+'</span><strong class="clip">'+esc(v)+'</strong></div>';
const metric=(label,id,cls='',d=0)=>'<article class="card metric"><div class="label">'+esc(label)+'</div><div class="value '+cls+'">'+num(id,d)+' <span class="unit">'+esc(states[id]?.unit||'')+'</span></div></article>';
const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('igor.v2.'+key)||'null')??fallback}catch{return fallback}};
const writeLocal=(key,v)=>{try{localStorage.setItem('igor.v2.'+key,JSON.stringify(v))}catch{}};
let counts=readLocal('usage',{}),pins=readLocal('pins',null);
const themeOptions=window.IgorCalendar.options;
let theme=themeOptions.some(t=>t[0]===readLocal('theme','auto'))?readLocal('theme','auto'):'auto';
const packOptions=[['outline','Minimalista','Trazos precisos'],['solid','Formal','Siluetas compactas'],['duotone','Modernos','Relieve discreto'],['color','Ilustrados','Color por dispositivo'],['playful','Festivos','Formas redondas y destellos']];
const graphicOptions=[['realistic','Realista','Paisaje y vivienda'],['animated','Animado','Paisaje con pulsos luminosos'],['isometric','Isométrico','Modelo vectorial de vivienda'],['technical','Técnico','Esquema de conexiones'],['minimal','Minimalista','Solo símbolos y datos']];
const modeOptions=[['auto','Según tema'],['light','Claro'],['dark','Oscuro']];
const seasonOptions=[['auto','Automático'],['none','Sin decoración'],...themeOptions.filter(t=>!['auto','default','middle-earth'].includes(t[0])).map(t=>t.slice(0,2))];
let packPrefs=readLocal('iconPacks',{}),seasonPrefs=readLocal('decorations',{}),graphicPrefs=readLocal('graphics',{}),mode=readLocal('mode','auto');
if(!packPrefs||typeof packPrefs!=='object')packPrefs={};if(!seasonPrefs||typeof seasonPrefs!=='object')seasonPrefs={};if(!graphicPrefs||typeof graphicPrefs!=='object')graphicPrefs={};
if(!modeOptions.some(t=>t[0]===mode))mode='auto';
let iconPack='color',decoration='auto',graphic='animated',lastEffective='';
function calendarTheme(date=new Date()){return window.IgorCalendar.calendar(date)}
function effectiveTheme(date=new Date()){return window.IgorCalendar.effective(theme,date)}
window.IgorTheme={get:()=>theme,set:id=>{if(window.IgorCalendar.valid(id)){theme=id;writeLocal('theme',theme);applyTheme();render()}},effective:()=>effectiveTheme()};
function activeDecoration(date=new Date()){if(decoration!=='auto')return decoration;let t=effectiveTheme(date);return seasonOptions.some(s=>s[0]===t)?t:'none'}
function applyTheme(){
 const effective=effectiveTheme();lastEffective=effective;
 iconPack=packOptions.some(t=>t[0]===packPrefs[effective])?packPrefs[effective]:'color';
 decoration=seasonOptions.some(t=>t[0]===seasonPrefs[effective])?seasonPrefs[effective]:'auto';
 graphic=graphicOptions.some(t=>t[0]===graphicPrefs[effective])?graphicPrefs[effective]:'animated';
 document.documentElement.dataset.theme=effective;document.documentElement.dataset.icons=iconPack;document.documentElement.dataset.decor=activeDecoration();
 document.documentElement.dataset.graphic=graphic;document.documentElement.dataset.mode=mode==='auto'?(['spring','summer','valentine','easter','hispanidad','basque'].includes(effective)?'light':'dark'):mode;
 const mark=$('.mark');if(mark&&!mark.classList.contains('erebor-mark'))mark.innerHTML=icon('home');const refresh=$('#refresh');if(refresh)refresh.innerHTML=icon('refresh');const ornament=$('#header-ornament');if(ornament)ornament.innerHTML=activeDecoration()==='none'?'':decorArt(activeDecoration())
}
function themeName(id){return themeOptions.find(t=>t[0]===id)?.[1]||id}
function sceneClass(t){return t==='auto'?calendarTheme():t==='default'?(privateHouse?'default':'spring'):t}
function houseSceneClass(t){return 'scene-photo scene-'+sceneClass(t)+(privateHouse?' private-house':'')+(houseCustom?' custom-house':'')}
function houseOrnament(t){return ''}
function themesPage(){return '<div class="appearance-heading"><div><h2>Aspecto de tu hogar</h2><p class="tiny">Tema actual: '+esc(themeName(effectiveTheme()))+'</p></div><div class="mode-picker" aria-label="Modo de pantalla">'+modeOptions.map(([id,label])=>'<button data-mode-choice="'+id+'" aria-pressed="'+(mode===id)+'" class="'+(mode===id?'chosen':'')+'">'+label+'</button>').join('')+'</div></div><div class="theme-grid">'+themeOptions.map(([id,name,desc])=>'<button class="theme-choice '+(theme===id?'chosen':'')+'" data-theme-choice="'+id+'" aria-pressed="'+(theme===id)+'"><div class="theme-preview '+houseSceneClass(id)+'">'+houseOrnament(id)+'</div><div class="theme-caption"><strong>'+esc(name)+'</strong><span>'+esc(desc)+'</span>'+(theme===id?'<b>Activo</b>':'')+'</div></button>').join('')+'</div><h2 class="section">Iconos · '+esc(themeName(effectiveTheme()))+'</h2><div class="pack-grid">'+packOptions.map(([id,label,desc])=>'<button class="pack-option '+(iconPack===id?'chosen':'')+'" data-pack-choice="'+id+'" aria-pressed="'+(iconPack===id)+'"><span class="pack-samples">'+['home','energy','car','lights','cameras'].map(n=>icon(n,id)).join('')+'</span><strong>'+label+'</strong><span class="tiny">'+desc+'</span></button>').join('')+'</div><h2 class="section">Estilo del diagrama</h2><div class="graphic-grid">'+graphicOptions.map(([id,label,desc])=>'<button class="graphic-option '+(graphic===id?'chosen':'')+'" data-graphic-choice="'+id+'" aria-pressed="'+(graphic===id)+'"><span class="graphic-sample sample-'+id+'">'+(id==='realistic'||id==='animated'||(privateHouse&&id==='isometric')?'<span class="'+houseSceneClass(effectiveTheme())+'">'+houseOrnament(effectiveTheme())+'</span>':icon(id==='technical'?'grid':id==='minimal'?'energy':'home'))+'</span><strong>'+label+'</strong><small>'+desc+'</small></button>').join('')+'</div><h2 class="section">Icono estacional de la cabecera</h2><div class="decor-grid">'+seasonOptions.map(([id,label])=>'<button class="decor-option '+(decoration===id?'chosen':'')+'" data-decor-choice="'+id+'" aria-pressed="'+(decoration===id)+'">'+(id==='auto'?icon('clock'):id==='none'?icon('home'):decorArt(id))+'<span>'+label+'</span></button>').join('')+'</div><p class="tiny">Preferencias guardadas en este navegador; no cambian la configuración de los dispositivos.</p>'}
const toggle=(id,label,mini=false)=>'<button data-entity="'+esc(id)+'" data-action="'+(state(id)==='on'?'turn_off':'turn_on')+'" class="'+(mini?'mini-switch ':'')+(state(id)==='on'?'on':'')+'" '+(!online||!ok(id)||busy?'disabled':'')+'>'+esc(label||(state(id)==='on'?'Apagar':'Encender'))+'</button>';
const star=id=>'<button class="star '+(pins.includes(id)?'pinned':'')+'" data-pin="'+esc(id)+'" title="'+(pins.includes(id)?'Quitar de favoritos':'Añadir a favoritos')+'" aria-label="Cambiar favorito" aria-pressed="'+pins.includes(id)+'">'+icon('star',pins.includes(id)?'solid':'outline')+'</button>';
function powerText(id){return ok(id)&&Number.isFinite(raw(id))?val(id):'—'}
function watts(id){
 const n=raw(id),unit=states[id]?.unit;
 return Number.isFinite(n)?unit==='kW'?n*1000:unit==='W'?n:NaN:NaN;
}
const fmtPower=n=>Number.isFinite(n)?Math.abs(n).toLocaleString('es-ES',{maximumFractionDigits:0})+' W':'—';
const flowStatus=(n,positive,negative)=>!Number.isFinite(n)?'Sin datos':n>5?positive:n< -5?negative:'En reposo';
function flowLine(n,points,kind,positiveTowardHub=true){
 const active=online&&Number.isFinite(n)&&Math.abs(n)>5;
 const towardHub=active&&(n>0)===positiveTowardHub;
 const path=pts=>pts.map((xy,i)=>(i?'L':'M')+xy.join(' ')).join(' ');
 return '<path class="wire-base" fill="none" d="'+path(points)+'"/>'+
 (active?'<path class="wire-arrow '+kind+'" d="'+path(towardHub?points:[...points].reverse())+'" marker-end="url(#arrow-'+kind+')"/><path class="wire flowing '+kind+'" d="'+path(towardHub?points:[...points].reverse())+'"/>':'');
}
function flowMetric(name,n,kind,ico,sub=''){
 return '<div class="flow-metric '+kind+'"><span class="flow-icon">'+icon(ico)+'</span><div><span class="flow-label">'+name+'</span><strong>'+esc(fmtPower(n))+'</strong>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div></div>';
}
const palette={solar:'#f8cc6b',gridwire:'#83baff',batterywire:'#65dfac',loadwire:'#e6edf9',evwire:'#bc9bff'};
function season(date=new Date()){
 const m=date.getMonth()+1,d=date.getDate();
 return m===12||m===1&&d<=6;
}
let chargeLimits=null,garageEnabled=false,requestedAmps=null;
let garageMemory=readLocal('garageMemory',{});if(!garageMemory||typeof garageMemory!=='object')garageMemory={};
function eqbShape(){return '<image href="eqb.png" x="0" y="0" width="320" height="128" preserveAspectRatio="xMidYMid meet"/>'}
function eqbArt(){return '<img class="eqb-art" src="eqb.png" alt="Mercedes EQB 250+ AMG Black Edition">'}
function vehicleData(){let c=cfg.vehicle||{},id=c.soc||'sensor.igor_vehicle_soc',soc=raw(id),tid=c.target||'sensor.igor_vehicle_target',target=raw(tid);return {c,id,soc,valid:online&&Number.isFinite(soc)&&soc>=0&&soc<=100&&states[id]?.unit==='%',target:online&&Number.isFinite(target)&&target>=0&&target<=100&&states[tid]?.unit==='%'?target:NaN,range:c.range||'sensor.igor_vehicle_range',program:c.program||'sensor.igor_vehicle_program'}}
const kwText=w=>Number.isFinite(w)?(w/1000).toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:2})+' kW':'—';
function chargeLive(){const e=cfg.ev,p=online?watts(e.power):NaN,connected=online&&state(e.connected)==='on',charging=connected&&state(e.charging)==='on'&&Number.isFinite(p)&&p>100;return {p,connected,charging,status:!online||!ok(e.connected)?'Sin datos':charging?'Cargando':connected?(state(e.pause)==='on'?'Pausado':'Conectado · en espera'):'Desenchufado'}}
function chargeBlockers(){const {soc,valid,target}=vehicleData(),issues=[];
 if(evDiagnostics.locked==='on')issues.push('Trydan bloqueado');
 if(evDiagnostics.timer==='on')issues.push('Temporizador del Trydan activo');
 if(valid&&Number.isFinite(target)&&soc>=target)issues.push('Objetivo de batería alcanzado');
 if(evDiagnostics.ready==='off')issues.push('El cargador indica que no está listo');
 return issues;}
function sessionFeedback(){if(!chargeFeedback)return '';const {connected,charging}=chargeLive(),pause=state(cfg.ev.pause),start=chargeFeedback.action==='turn_off',elapsed=Date.now()-chargeFeedback.at;
 let detail=chargeFeedback.error||(!online?'Sin conexión para verificar la orden':start?(charging?'Carga iniciada · potencia real confirmada':!connected?'Vehículo desconectado':elapsed<30000?'Orden enviada · esperando potencia real…':pause==='on'?'La pausa sigue activa. Comprueba el Trydan.':'Carga permitida, pero aún no hay potencia. Revisa el programa del coche, temporizador y disponibilidad de energía.'):(pause==='on'&&!charging?'Pausa confirmada':elapsed<30000?'Orden de pausa enviada · comprobando…':'No se ha confirmado la pausa.'));
 return '<p class="session-feedback" role="status">'+esc(detail)+'</p>';}

function vehicleCard(){const {id,soc,valid,range,target,program}=vehicleData(),{p,connected,charging,status}=chargeLive();return '<article class="card vehicle-card garage-vehicle"><div class="vehicle-head"><div><h2>Mercedes EQB 250+ AMG</h2><div class="tiny">Black Edition · batería 73 kWh</div></div><div class="vehicle-soc">'+(valid?esc(num(id,1))+' %':'—')+'</div></div><div class="charge-stage"><div class="stage-wall"></div><img class="stage-trydan" src="trydan.png" alt="V2C Trydan"><img class="stage-eqb" src="eqb.png" alt="Mercedes EQB AMG Black Edition negro">'+(connected?'<svg class="stage-cable" viewBox="0 0 640 280" preserveAspectRatio="none" aria-label="Cable de recarga conectado"><path class="cable-outer" d="M92 154 C92 260 155 262 191 235 S234 170 264 160"/><path class="cable-core" d="M92 154 C92 260 155 262 191 235 S234 170 264 160"/>'+(charging?'<path class="cable-electric" d="M92 154 C92 260 155 262 191 235 S234 170 264 160"/>':'')+'<circle cx="264" cy="160" r="5" fill="#222b32" stroke="#afbac1" stroke-width="2"/></svg>':'')+'<div class="stage-status '+(charging?'charging':'')+'"><i></i>'+esc(status)+'</div><div class="stage-power">'+kwText(p)+'</div></div><div class="soc-track"><svg class="vehicle-battery" viewBox="0 0 300 18" role="img" aria-label="'+(valid?'Batería al '+esc(num(id,1))+' por ciento':'Nivel de batería no disponible')+'"><rect x="1" y="1" width="290" height="16" rx="5" fill="none" stroke="currentColor"/><rect x="293" y="5" width="6" height="8" rx="2" fill="currentColor"/>'+(valid?'<rect x="4" y="4" width="'+(284*soc/100)+'" height="10" rx="3" fill="currentColor"/>':'')+'</svg></div><div class="vehicle-details">'+row('Autonomía',online&&ok(range)?val(range):'—')+row('Objetivo de carga',Number.isFinite(target)?target+' %':'—')+row('Programa del vehículo',online&&ok(program)?pretty(program):'No disponible')+'</div></article>'}
function estimateCharge(soc,target,power,now=new Date()){const remaining=Math.max(0,73*(target-soc)/100);if(remaining===0)return {remaining,minutes:0,finish:now};if(!Number.isFinite(power)||power<=100)return {remaining,minutes:null,finish:null};const minutes=Math.ceil(remaining/(power/1000*.90)*60);return {remaining,minutes,finish:new Date(now.getTime()+minutes*60000)}}
function duration(minutes){return minutes===null?'—':Math.floor(minutes/60)+' h '+String(minutes%60).padStart(2,'0')+' min'}
function activeEstimate(){const {soc,valid,target}=vehicleData(),{p,charging}=chargeLive();if(!charging)return '';const x=valid&&Number.isFinite(target)?estimateCharge(soc,target,p):null;return '<article class="card charging-estimate"><h2>'+icon('clock')+' Finalización de la carga</h2><div class="eta-grid"><div><span>Objetivo</span><strong>'+(Number.isFinite(target)?target+' %':'—')+'</strong></div><div><span>Tiempo restante aproximado</span><strong>'+(x?duration(x.minutes):'—')+'</strong></div><div><span>Hora estimada de finalización</span><strong>'+(x?.finish?esc(x.finish.toLocaleString('es-ES',{weekday:'short',hour:'2-digit',minute:'2-digit'})):'—')+'</strong></div></div><p class="tiny">'+(x?'Calculado con 73 kWh, potencia real de '+kwText(p)+' y eficiencia estimada del 90 %. Se actualiza mientras carga.':'Falta el SOC o el objetivo del vehículo para calcular el tiempo.')+'</p></article>'}
function chooseAmps(){if(!chargeLimits)return null;const L=chargeLimits,cur=raw(cfg.ev.current),start=Number.isFinite(cur)&&cur>=L.min&&cur<=L.max?cur:L.min;if(!Number.isFinite(requestedAmps)||requestedAmps<L.min||requestedAmps>L.max)requestedAmps=L.base+Math.ceil((start-L.base)/L.step-1e-8)*L.step;return Math.min(L.max,Math.max(L.min,requestedAmps))}
function v2cControls(){const e=cfg.ev,L=online?chargeLimits:null,A=chooseAmps(),{p,connected,charging,status}=chargeLive(),{program}=vehicleData(),pause=state(e.pause),disabled=!online||busy||!ok(e.pause);return '<article class="card charge-control"><div class="control-title"><img src="trydan.png" alt="Trydan"><div><h2>V2C Trydan</h2><span class="tiny">Control de recarga · '+esc(status)+'</span></div></div><div class="power-control"><span>Potencia solicitada</span><div class="power-selector"><button data-amp-step="-1" '+(!L||busy||A-L.step<L.min-1e-8?'disabled':'')+' aria-label="Reducir potencia">−</button><strong>'+(L?kwText(A*L.voltage):'—')+'</strong><button data-amp-step="1" '+(!L||busy||A+L.step>L.max+1e-8?'disabled':'')+' aria-label="Aumentar potencia">+</button></div><div class="tiny">'+(L?A.toLocaleString('es-ES')+' A · límite configurado '+kwText(L.max*L.voltage)+' · nominal 230 V':'Límites de corriente o modo monofásico no disponibles')+'</div><button class="apply-power" data-apply-power '+(!L||busy?'disabled':'')+'>Aplicar potencia</button><p class="tiny">El control dinámico permanece activo y puede ajustar la potencia real.</p></div>'+row('Potencia real',kwText(p))+row('Programa actual (MercedesME)',online&&ok(program)?pretty(program):'No disponible')+row('Control dinámico',pretty(e.dynamic))+row('Pausa del cargador',pause==='on'?'Activa':pause==='off'?'Liberada':'Sin datos')+row('Energía de sesión',val(e.energy,2))+'<div class="session-buttons"><button data-session="turn_off" class="start-charge" '+(disabled||!connected||charging?'disabled':'')+'>'+icon('plug')+' '+(pause==='on'?'Reanudar carga':'Empezar carga')+'</button><button data-session="turn_on" '+(disabled||!connected||pause==='on'?'disabled':'')+'>Pausar</button></div>'+sessionFeedback()+(connected&&!charging&&chargeBlockers().length?'<p class="tiny warning">'+esc(chargeBlockers().join(' · '))+'</p>':'')+'<p class="tiny">Empezar solicita la carga al Trydan sin modificar horarios, bloqueo ni protecciones. El coche y su programa pueden retrasarla.</p></article>'}
function doorCard(){const observed=garageMemory.observed,at=garageMemory.observedAt,command=garageMemory.pulseAt,current=observed&&at&&(!command||at>command)?observed:'Sin confirmar',enabled=online&&garageEnabled&&state(cfg.garage)==='off'&&!busy;return '<article class="card garage-door-card"><h2>Puerta del garaje</h2><div class="door-picture '+(current==='Abierta'?'door-open':current==='Cerrada'?'door-closed':'door-unknown')+'"><div class="door-frame"><div class="door-interior"></div><div class="door-panel"><div class="door-window"></div><div class="door-window"></div><div class="door-window"></div><div class="door-handle"></div></div></div></div>'+row('Último estado confirmado',observed||'Sin confirmar')+row('Estado actual',current)+row('Último pulso',command?new Date(command).toLocaleString('es-ES'):'—')+'<button class="garage-pulse" data-garage-pulse '+(!enabled?'disabled':'')+'>'+icon('garage')+' Abrir / cerrar · pulsador</button><div class="tiny">Sin sensor físico: confirma visualmente la posición. Un pulso no demuestra que la puerta se haya movido.</div><div class="door-confirm"><button data-garage-observed="Abierta">Marcar abierta</button><button data-garage-observed="Cerrada">Marcar cerrada</button></div>'+(!garageEnabled?'<p class="tiny">Pulsador bloqueado: falta confirmar que el relé funciona en modo impulso (autoapagado automático). Marcar la puerta cerrada solo registra su posición. Una vez verificado el autoapagado, debe habilitarse garage_control.pulse_mode_confirmed en devices.json.</p>':'')+'</article>'}
function kwh(id){const v=raw(id),u=states[id]?.unit;return online&&Number.isFinite(v)&&v>=0?(u==='kWh'?v:u==='Wh'?v/1000:NaN):NaN}
function solarForecastCard(){
 const f=Object.fromEntries(['today','tomorrow','remaining','power_now'].map(k=>[k,'sensor.igor_solar_forecast_'+k])),rows=[['Real hoy',kwh(cfg.energy.pv_day),'#73dfaa'],['Prevista hoy',kwh(f.today),'#edce79'],['Prevista mañana',kwh(f.tomorrow),'#94b9ed']],max=Math.max(1,...rows.map(x=>Number.isFinite(x[1])?x[1]:0));
 const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:1})+' kWh':'—';
 const bars=rows.map(([label,v,color],i)=>{const y=10+i*43;return '<g><text x="0" y="'+(y+12)+'" fill="currentColor" font-size="12">'+label+'</text><rect x="115" y="'+y+'" width="196" height="18" rx="5" fill="#61776e" opacity=".2"/>'+(Number.isFinite(v)?'<rect x="115" y="'+y+'" width="'+(196*v/max)+'" height="18" rx="5" fill="'+color+'"/>':'')+'<text x="390" y="'+(y+13)+'" text-anchor="end" fill="currentColor" font-size="12">'+fmt(v)+'</text></g>'}).join('');
 return '<article class="card solar-forecast"><h2>'+icon('sun')+' Previsión solar</h2><svg viewBox="0 0 395 132" class="forecast-bars" role="img" aria-label="Comparativa de producción real y prevista">'+bars+'</svg>'+row('Pendiente hoy',fmt(kwh(f.remaining)))+row('Potencia prevista ahora',online&&ok(f.power_now)?val(f.power_now):'—')+'<p class="tiny">'+(ok(f.today)?'Previsión local de Forecast.Solar y producción medida por Huawei.':'Previsión FV de la vivienda pendiente de configurar en Forecast.Solar.')+'</p></article>';
}
function electricityMapsCard(){
 const carbon='sensor.igor_electricity_maps_carbon_intensity',fossil='sensor.igor_electricity_maps_fossil_fuel_percentage',available=online&&(ok(carbon)||ok(fossil));
 return '<article class="card"><h2>'+icon('grid')+' Electricity Maps · Red eléctrica</h2>'+row('Intensidad de carbono',online&&ok(carbon)?val(carbon,1):'—')+row('Generación fósil',online&&ok(fossil)?val(fossil,1):'—')+'<p class="tiny">'+(available?'Datos actuales de la integración de Home Assistant. No son un forecast de la instalación FV.':'Sin datos: comprueba las entidades de Electricity Maps en Home Assistant.')+'</p></article>';
}
function energyMap(){
 const e=cfg.energy,v=cfg.ev,w=id=>online?watts(id):NaN,pv=Math.max(0,w(e.pv)),load=Math.max(0,w(e.load)),bat=w(e.battery)*(cfg.flow_signs?.battery==="discharge_positive"?-1:1),grid=w(e.grid)*(cfg.flow_signs?.grid==="export_positive"?-1:1),ev=Math.max(0,w(v.power));
 const soc=online?raw(e.soc):NaN,pct=Number.isFinite(soc)?Math.max(0,Math.min(100,soc)):0;
 // EMMA built-in active power: +import; Huawei battery charge/discharge: +charge.
 // The EMMA load is total consumption; EV is shown as a branch of the load, not extra energy.
 const household=Number.isFinite(load)&&Number.isFinite(ev)&&ev>=0?Math.max(0,load-ev):load;
 const gridStatus=flowStatus(grid,'Importando de red','Vertiendo a red'),batStatus=flowStatus(bat,'Cargando','Descargando');
 const marker=Object.entries(palette).map(([k,c])=>'<marker id="arrow-'+k+'" viewBox="0 0 7 7" markerWidth="11" markerHeight="11" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 0 7 1.8 3.5Z" fill="'+c+'"/></marker>').join('');
 const isoScene=`<svg class="energy-scene" viewBox="0 0 800 338" role="img" aria-label="Diagrama de flujos de energía de la vivienda. Las flechas muestran el sentido del flujo.">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#20394c"/><stop offset="1" stop-color="#111e2c"/></linearGradient><linearGradient id="roof" x2="1" y2="1"><stop stop-color="#526d86"/><stop offset="1" stop-color="#263b52"/></linearGradient><linearGradient id="wall" x2="1" y2="1"><stop stop-color="#526b7b"/><stop offset="1" stop-color="#2a4054"/></linearGradient><linearGradient id="glass" x2=".7" y2="1"><stop stop-color="#fff0b4"/><stop offset="1" stop-color="#c5a26c"/></linearGradient><pattern id="cells" width="22" height="15" patternUnits="userSpaceOnUse"><rect width="22" height="15" fill="#254c68" stroke="#90b5d3" stroke-width="1"/><path d="M11 0v15M0 7.5h22" stroke="#5b7f9b" stroke-width=".5"/></pattern>${marker}</defs>
 <rect width="800" height="338" rx="14" fill="url(#sky)"/>
 <path d="M0 285 200 269 400 289 600 269 800 285V338H0Z" fill="#11212e"/>
 <g transform="translate(260 12) scale(.79)">
 <path d="M35 145 185 102 337 158 187 216Z" fill="#253b4c" stroke="#425d6e"/>
 <path d="M62 105 165 49 296 102 296 163 182 201 62 151Z" fill="url(#wall)" stroke="#71899b"/>
 <path d="M182 135 296 102 296 163 182 201Z" fill="#263e53" stroke="#637b8f"/>
 <path d="M45 106 151 25 316 97 182 144Z" fill="url(#roof)" stroke="#7993a8" stroke-width="2"/>
 <path d="M45 106 151 25 182 144Z" fill="#61778a"/>
 <g transform="matrix(.96,.41,-.92,.34,162,47)"><rect width="139" height="65" rx="2" fill="#86aac4" stroke="#d1e5f0" stroke-width="2"/><rect x="3" y="3" width="133" height="59" rx="1" fill="url(#cells)"/></g>
 <path d="M78 120 124 136 124 163 78 149Z" fill="url(#glass)" stroke="#91a9b5" stroke-width="2"/><path d="M101 127v29m-23-21 46 15" stroke="#506175" stroke-width="2"/><path d="M143 144 168 153 168 188 143 179Z" fill="#142b3b" stroke="#8195a3"/>
 <path d="M224 136 273 120 273 150 224 166Z" fill="url(#glass)" stroke="#91a9b5" stroke-width="2"/><path d="M248 128v29m-24-6 49-16" stroke="#526372" stroke-width="2"/>
 </g>
 <g transform="translate(120 77)"><circle cx="-24" cy="-29" r="18" fill="#f7cf72"/><g stroke="#f8d78a" stroke-width="2.5" stroke-linecap="round"><path d="M-24-56v7m0 40v7m-27-27h7m40 0h7M-43-48l5 5m29 29 5 5M-43-10l5-5m29-29 5-5"/></g><path d="M-35-9H41L57 32H-50Z" fill="url(#cells)" stroke="#9bbbd0" stroke-width="2.5" stroke-linejoin="round"/><path d="M0 33v10m-15 0h30" fill="none" stroke="#a8bfce" stroke-width="3" stroke-linecap="round"/></g>
 <g transform="translate(120 232)" fill="none" stroke="#a1c8f7" stroke-width="2.5" stroke-linejoin="round"><path d="M0-57-23 13M0-57 23 13M-10-24h20M-17-4h34M-29-35h58M-31-15h62M-29-35v8m58-8v8M-31-15v8m62-8v8M-10-24 13-6m-20 1 17-17M-17-4 18 12M-19 12 17-4"/></g>
 <g transform="translate(646 44)"><rect width="64" height="85" rx="10" fill="#30495b" stroke="#94b8c5" stroke-width="2"/><rect x="10" y="13" width="44" height="60" rx="6" fill="#122636" stroke="#6f9ca8"/><rect x="14" y="${17+52*(1-pct/100)}" width="36" height="${52*pct/100}" rx="3" fill="#65dfac" opacity=".8"/><path d="M32 24l-10 18h10l-4 17 15-23H32z" fill="#defff5"/><circle cx="32" cy="6" r="2" fill="#7ee4d0"/></g>
 <g transform="translate(618 203) scale(.38)">${eqbShape()}</g>
 ${flowLine(pv,[[120,123],[202,123],[202,186],[377,269]],'solar',true)}
 ${flowLine(grid,[[120,249],[210,249],[377,285]],'gridwire',true)}
 ${flowLine(bat,[[678,130],[602,130],[602,186],[423,269]],'batterywire',false)}
 ${flowLine(household,[[400,186],[400,260]],'loadwire',false)}
 ${flowLine(ev,[[678,265],[590,265],[423,285]],'evwire',false)}
 <rect x="377" y="260" width="46" height="41" rx="11" fill="#254456" stroke="#b4d7e4" stroke-width="1.5"/><path d="m401 266-10 14h9l-2 14 12-17h-10z" fill="#d2f3fa"/>
 <g class="scene-label"><text x="120" y="16" text-anchor="middle" fill="#f8cc6b">SOLAR</text><text x="120" y="279" text-anchor="middle" fill="#83baff">RED</text><text x="400" y="16" text-anchor="middle" fill="#e6edf9">VIVIENDA</text><text x="678" y="22" text-anchor="middle" fill="#65dfac">BATERÍA</text><text x="678" y="295" text-anchor="middle" fill="#bc9bff">V2C</text></g>
 <g class="scene-value"><text x="120" y="147" text-anchor="middle" fill="#f8cc6b">${esc(fmtPower(pv))}</text><text x="120" y="300" text-anchor="middle" fill="#83baff">${esc(fmtPower(grid))}</text><text x="400" y="215" text-anchor="start" dx="10" fill="#e6edf9">${esc(fmtPower(household))}</text><text x="678" y="151" text-anchor="middle" fill="#65dfac">${esc(fmtPower(bat))}</text><text x="678" y="316" text-anchor="middle" fill="#bc9bff">${esc(fmtPower(ev))}</text></g>
 </svg>`;
 const scene=graphic==='technical'||graphic==='minimal'?schematicScene({pv,grid,bat,household,ev,marker}):privateHouse?privatePhotoScene({pv,grid,bat,household,ev,marker}):graphic==='isometric'?isoScene:photoScene({pv,grid,bat,household,ev,marker});
 const evStatus=online&&ok(v.charging)?state(v.charging)==='on'?'Cargando':state(v.connected)==='on'?'Conectado':'En espera':'Sin datos';
 const mismatch=Number.isFinite(pv)&&Number.isFinite(load)&&Number.isFinite(grid)&&Number.isFinite(bat)?pv+grid-bat-load:NaN;
 const balance=online&&Number.isFinite(mismatch)&&Math.abs(mismatch)>Math.max(100,Math.abs(load)*.15)?' · Diferencia de balance '+fmtPower(mismatch)+' (comprueba lecturas y signos)':'';
 return '<article class="card energy-map"><div class="map-header"><div><h2>'+icon('energy')+' Flujo de energía</h2><span class="tiny">Potencia instantánea · Huawei EMMA y V2C</span></div><span class="live-status '+(online?'live':'')+'"><i></i>'+(online?'En directo':'Sin conexión')+'</span></div>'+scene+'<div class="flow-metrics">'+flowMetric('Solar',pv,'solar','sun')+flowMetric('Vivienda',load,'loadwire','home','Consumo total')+flowMetric('Red',grid,'gridwire','grid',gridStatus)+flowMetric('Batería',bat,'batterywire','battery',batStatus+(Number.isFinite(soc)?' · '+num(e.soc,1)+' %':''))+flowMetric('Vehículo',ev,'evwire','car',evStatus)+'</div><p class="map-note">La batería y la red muestran carga o descarga según sus sensores. La rama V2C se descuenta del consumo total de vivienda cuando hay lectura válida.'+esc(balance)+'</p></article>';
}
function privatePhotoScene({pv,grid,bat,household,ev,marker}){
 const t=effectiveTheme(),wide=!houseCustom&&t!=='default',connected=online&&ok(cfg.ev.connected)&&state(cfg.ev.connected)==='on';
 // Normalized artistic anchors, not a wiring plan. Solar on the roof, charging box at right.
 const roof=[300,84],battery=[83,374],gridNode=[747,118],charger=[730,263],hub=[406,326];
 const tag=(x,y,label,power,k)=>'<g class="house-tag '+k+'" transform="translate('+x+' '+y+')'+(wide?' scale(1 1.48)':'')+'"><rect x="-47" y="-17" width="94" height="34" rx="8"/><text y="-3" text-anchor="middle">'+label+'</text><text y="12" text-anchor="middle">'+esc(fmtPower(power))+'</text></g>';
 return '<div class="photo-flow '+houseSceneClass(t)+'">'+houseOrnament(t)+'<svg viewBox="0 0 800 450" preserveAspectRatio="none" role="img" aria-label="Flujos de potencia de la vivienda personalizada, representación esquemática"><defs>'+marker+'</defs>'+
 flowLine(pv,[roof,[300,195],[390,195],[390,306],[400,317]],'solar',true)+
 flowLine(bat,[battery,[272,374],[272,326],[393,326]],'batterywire',false)+
 flowLine(grid,[gridNode,[747,194],[511,194],[511,306],[419,317]],'gridwire',true)+
 flowLine(household,[[348,262],[348,285],[406,285],[406,313]],'loadwire',false)+
 flowLine(ev,[charger,[754,263],[754,392],[545,392],[545,340],[419,333]],'evwire',false)+
 (connected&&t!=='olentzero'?'<path class="house-charge-cable" d="M730 270 Q744 294 726 312 L710 320" />'+(Number.isFinite(ev)&&ev>5?'<path class="wire flowing evwire" d="M730 270 Q744 294 726 312 L710 320" />':''):'')+
 '<g class="photo-hub"><circle cx="'+hub[0]+'" cy="'+hub[1]+'" r="13"/><path d="m407 316-7 11h6l-2 10 9-13h-6z"/></g>'+
 tag(300,45,'Solar',pv,'solar')+tag(83,350,'Batería',bat,'batterywire')+tag(747,94,'Red',grid,'gridwire')+tag(348,239,'Casa',household,'loadwire')+tag(650,409,'V2C',ev,'evwire')+'</svg></div>'
}
function photoScene({pv,grid,bat,household,ev,marker}){
 const scene=sceneClass(effectiveTheme()),festival=['christmas','carnival','valentine','middle-earth'].includes(scene);
 const roof=festival?[280,125]:[275,185],battery=festival?[220,335]:[208,361],pylon=[748,189],vehicle=festival?[658,380]:[681,388];
 return '<div class="photo-flow scene-photo scene-'+scene+'"><svg viewBox="0 0 800 520" preserveAspectRatio="none" role="img" aria-label="Flujos de potencia de la vivienda: solar, red, batería, vivienda y V2C"><defs>'+marker+'</defs>'+
 flowLine(pv,[roof,[roof[0],230],[350,230],[400,260]],'solar',true)+
 flowLine(bat,[battery,[300,battery[1]],[300,295],[390,273]],'batterywire',false)+
 flowLine(grid,[pylon,[748,226],[620,226],[620,270],[417,270]],'gridwire',true)+
 flowLine(household,[[400,326],[400,283]],'loadwire',false)+
 flowLine(ev,[vehicle,[540,vehicle[1]],[540,305],[415,280]],'evwire',false)+
 '<g class="photo-hub"><circle cx="400" cy="270" r="13"/><path d="m401 260-7 11h6l-2 10 9-13h-6z"/></g></svg></div>'
}
function schematicScene({pv,grid,bat,household,ev,marker}){
 const nodes=[['Solar',pv,'solar',120,82,'☀'],['Red',grid,'gridwire',120,255,'↔'],['Batería',bat,'batterywire',680,82,'▣'],['V2C',ev,'evwire',680,255,'EV'],['Vivienda',household,'loadwire',400,62,'⌂']];
 return '<svg class="energy-scene diagram-schematic" viewBox="0 0 800 338" role="img" aria-label="Esquema de potencia"><defs>'+marker+'</defs>'+
 flowLine(pv,[[185,82],[260,82],[260,166],[385,166]],'solar',true)+
 flowLine(grid,[[185,255],[260,255],[260,181],[385,181]],'gridwire',true)+
 flowLine(bat,[[615,82],[540,82],[540,166],[415,166]],'batterywire',false)+
 flowLine(ev,[[615,255],[540,255],[540,181],[415,181]],'evwire',false)+
 flowLine(household,[[400,98],[400,156]],'loadwire',false)+
 '<g class="schematic-hub"><circle cx="400" cy="174" r="18"/><text x="400" y="181" text-anchor="middle">ϟ</text></g>'+
 nodes.map(([n,w,k,x,y,symbol])=>'<g class="schematic-node '+k+'" transform="translate('+x+' '+y+')"><rect x="-65" y="-35" width="130" height="70" rx="14"/><text class="node-symbol" x="-43" y="5">'+symbol+'</text><text x="13" y="-6" text-anchor="middle">'+n+'</text><text class="node-power" x="13" y="14" text-anchor="middle">'+fmtPower(w)+'</text></g>').join('')+'</svg>'
}
const weatherNames={'sunny':'Soleado','clear-night':'Noche despejada','partlycloudy':'Intervalos nubosos','cloudy':'Nublado','rainy':'Lluvia','pouring':'Lluvia intensa','snowy':'Nieve','snowy-rainy':'Aguanieve','fog':'Niebla','windy':'Viento','windy-variant':'Viento y nubes','lightning':'Tormenta','lightning-rainy':'Tormenta con lluvia','hail':'Granizo','exceptional':'Tiempo excepcional'};
const weatherLabel=s=>weatherNames[s]||'Sin datos';
function weatherIcon(condition){
 const sun='<g stroke="#ffda79" stroke-width="2.6" stroke-linecap="round"><circle cx="23" cy="22" r="10" fill="#ffcb58" stroke="#ffdf8e"/><path d="M23 5v4m0 26v4M6 22h4m26 0h4M11 10l3 3m18 18 3 3M11 34l3-3m18-18 3-3"/></g>';
 const cloud='<path d="M12 38a8 8 0 0 1-1-16 12 12 0 0 1 22-4 10 10 0 1 1 5 20Z" fill="#d1e3f3" stroke="#f0f7ff" stroke-width="1.5"/>';
 const rain='<path d="m17 42-3 7m13-7-3 7m13-7-3 7" stroke="#7abcf9" stroke-width="3" stroke-linecap="round"/>';
 const snow='<g fill="#e7f6ff"><circle cx="16" cy="46" r="2.5"/><circle cx="27" cy="47" r="2.5"/><circle cx="38" cy="44" r="2.5"/></g>';
 let art=condition==='sunny'?'<g transform="translate(4 4)">'+sun+'</g>':condition==='clear-night'?'<path d="M34 7C15 4 8 26 19 39c8 9 23 8 29-1C24 43 15 17 34 7Z" fill="#ffe5a0"/><path d="M45 10v10m-5-5h10M9 10v7m-3.5-3.5h7" stroke="#ffe5a0" stroke-width="2" stroke-linecap="round"/>':condition==='partlycloudy'?sun+'<g transform="translate(6 6)">'+cloud+'</g>':cloud;
 if(['rainy','pouring','lightning-rainy','snowy-rainy'].includes(condition))art+=rain;
 if(['snowy','snowy-rainy','hail'].includes(condition))art+=snow;
 if(condition==='lightning'||condition==='lightning-rainy')art+='<path d="m29 30-10 14h8l-3 10 16-17h-10l4-7z" fill="#ffca55" stroke="#ffe9a8"/>';
 if(condition==='fog'||condition.startsWith('windy'))art+='<g stroke="#85bfdf" stroke-width="2.5" stroke-linecap="round"><path d="M8 43h38M15 49h32M3 37h30"/></g>';
 return '<svg class="weather-art" viewBox="0 0 56 56" aria-hidden="true">'+art+'</svg>';
}
const weatherVal=(v,u='')=>v===undefined||v===null?'—':esc(Number.isFinite(Number(v))?Number(v).toLocaleString('es-ES',{maximumFractionDigits:1}):v)+' '+esc(u);
function weatherCard(){let w=states[cfg.weather],a=w?.weather||{},cond=state(cfg.weather);
 return '<article class="card weather weather-v3"><div class="weather-heading"><span>'+icon('cloud')+' El tiempo en casa</span></div><div class="weather-main">'+weatherIcon(cond)+'<div><div class="weather-temp">'+(ok(cfg.weather)?weatherVal(a.temperature,a.temperature_unit||'°C'):'—')+'</div><div class="weather-condition">'+esc(weatherLabel(cond))+'</div></div></div><div class="weather-details"><span>'+icon('humidity')+' Humedad <b>'+(ok(cfg.weather)?weatherVal(a.humidity,'%'):'—')+'</b></span><span>'+icon('wind')+' Viento <b>'+(ok(cfg.weather)?weatherVal(a.wind_speed,a.wind_speed_unit||''):'—')+'</b></span></div><div class="forecast">'+(forecast.length?forecast.map(f=>'<div class="forecast-day"><div class="day">'+esc(new Date(f.datetime).toLocaleDateString('es-ES',{weekday:'short'}))+'</div>'+weatherIcon(f.condition)+'<b>'+weatherVal(f.temperature,'°')+'</b> <small>'+weatherVal(f.templow,'°')+'</small>'+(Number.isFinite(Number(f.precipitation_probability))&&f.precipitation_probability!=null?'<div class="rain-chance">'+weatherVal(f.precipitation_probability,'%')+' lluvia</div>':'')+'</div>').join(''):'<span class="tiny">'+(forecastError?'Previsión no disponible en HA':'Consultando previsión…')+'</span>')+'</div></article>';
}
function decorArt(kind){const symbols={olentzero:'🧑‍🎄',reyes:'👑',newyear:'🎆',easter:'🌿',hispanidad:'🇪🇸',halloween:'🎃',sanjuan:'✨',basque:'🌿'};if(symbols[kind])return '<span class="decor-art decor-symbol" aria-hidden="true">'+symbols[kind]+'</span>';const art={
 christmas:'<path d="M12 2 5 12h4L3 20h18l-6-8h4z" fill="#69c99b" stroke="#d1efc9"/><path d="M12 1v5M9 3h6" stroke="#ffe098" stroke-width="2"/><circle cx="9" cy="14" r="1.4" fill="#ef7777"/><circle cx="15" cy="17" r="1.4" fill="#ffe098"/><rect x="10" y="20" width="4" height="3" fill="#ba916b"/>',
 carnival:'<path d="M2 7q5-4 10 0 5-4 10 0l-2 9-5 2-3-4-3 4-5-2z" fill="#ba9ee8" stroke="#f8ce7e" stroke-width="1.4"/><path d="M5 9q3-2 5 1l-1 3-4-1zm9 1q2-3 5-1v3l-4 1z" fill="#26353e"/><path d="M6 3 4 1m13 2 2-2M2 21l3-3m16 0 2 3" stroke="#f5cb6a" stroke-width="2"/>',
 spring:'<path d="M12 23V9m0 10Q3 12 3 19l9 3m0-5q9-8 9-1l-9 4" stroke="#7bd3a0" fill="#7bd3a0"/><g fill="#f3a5c7"><circle cx="12" cy="5" r="4"/><circle cx="7" cy="8" r="4"/><circle cx="17" cy="8" r="4"/><circle cx="9" cy="12" r="4"/><circle cx="15" cy="12" r="4"/></g><circle cx="12" cy="9" r="3.3" fill="#f9da87"/>',
 summer:'<circle cx="12" cy="9" r="5" fill="#ffce72"/><path d="M12 1v2m-8 6H2m20 0h-2M5 2l2 2m12-2-2 2" stroke="#ffce72" stroke-width="1.7"/><path d="M1 18q3-4 6 0t6 0 6 0 5 0v5H1z" fill="#65c7d9"/><path d="M1 22q3-3 6 0t6 0 6 0 5 0" fill="none" stroke="#bceff2"/>',
 autumn:'<path d="M3 3Q22 1 21 12q-1 10-12 6L5 22l-2-2 4-5Q1 12 3 3z" fill="#de9761" stroke="#f9cb8b"/><path d="M5 20 17 7m-5 5L8 7m5 5 5 1" stroke="#f8d2a7" stroke-width="1.4"/>',
 valentine:'<path d="M12 21 3 12C-1 6 6 1 12 7c6-6 13-1 9 5Z" fill="#de6686" stroke="#ffe1e7" stroke-width="1.5"/>',
 winter:'<g stroke="#bce5fd" stroke-width="1.7" fill="none" stroke-linecap="round"><path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M8 3l4 4 4-4m-8 18 4-4 4 4M2 11l5-1 1-5m14 8-5 1-1 5M2 13l5 1 1 5m14-8-5-1-1-5"/></g>'
};return '<svg class="decor-art" viewBox="0 0 24 24" aria-hidden="true">'+(art[kind]||'')+'</svg>'}
function seasonalCard(){let d=activeDecoration();if(d==='none')return '';if(d==='christmas')return festiveCard();let names={carnival:['Carnaval','Máscaras y confeti'],spring:['Primavera','Flores y días más largos'],summer:['Verano','Sol y mar'],autumn:['Otoño','Hojas y tonos cálidos'],winter:['Invierno','Nieve y luz de invierno']};return '<aside class="card season-card"><div><strong>'+(names[d]?.[0]||themeName(d))+'</strong><span>'+(names[d]?.[1]||'Temporada especial')+'</span></div><div class="season-artwork">'+decorArt(d)+decorArt(d)+decorArt(d)+'</div></aside>'}
function festiveCard(){

 const king=(x,skin,robe,beard)=>`<g transform="translate(${x} 3)"><path d="M5 38 1 56h32l-4-18-11-6z" fill="${robe}"/><path d="M10 15h18v13c0 12-18 12-18 0z" fill="${skin}"/><path d="M6 15 3 6l10 4 6-7 6 7 10-4-3 9z" fill="#eac66b" stroke="#ffe5a2"/><path d="M11 27q8 6 16 0l-3 9-5 5-5-5z" fill="${beard}"/><path d="M13 21h2m8 0h2" stroke="#28303c" stroke-width="2" stroke-linecap="round"/><rect x="26" y="38" width="13" height="12" rx="2" fill="#d5aa64"/><path d="M32 38v12m-6-5h13" stroke="#fff0bc"/></g>`;
 return '<aside class="card festive"><div><strong>Eguberri on!</strong><span>¡Felices fiestas!</span><small>Olentzero y los Reyes Magos</small></div><svg viewBox="0 0 200 65" role="img" aria-label="Ilustración de Olentzero y los tres Reyes Magos"><g transform="translate(5 4)"><path d="M8 34 1 57h42l-7-23z" fill="#394b53" stroke="#9fb4a6"/><path d="M11 14h25v13c0 14-25 14-25 0z" fill="#d2aa84"/><path d="M6 15q1-13 18-13t19 10l-7 5H8Z" fill="#172532" stroke="#71818c"/><path d="M22 3V0" stroke="#a6bdc2" stroke-width="2"/><path d="M10 26q14 11 26 0l-5 12-8 4-9-5Z" fill="#c6ced0"/><path d="M12 21h3m12 0h3" stroke="#28303c" stroke-width="2" stroke-linecap="round"/><path d="m10 33 12 8 14-8-3 7-11 5-10-5z" fill="#9d3e42"/><ellipse cx="46" cy="43" rx="11" ry="15" fill="#a98c65"/><path d="m42 31 8-2" stroke="#e1c59a" stroke-width="2"/></g>'+king(72,'#e5bf98','#b85756','#e5e5e5')+king(113,'#bd8b67','#5b83b4','#594b43')+king(154,'#82513f','#4ba083','#363438')+'</svg></aside>';
}
function chartCard(kind){let ev=kind==='ev', title=ev?'V2C · potencia de recarga':'Producción y consumo',legend=ev?'<b class="ev"></b>Recarga':'<span><b class="pv"></b>Fotovoltaica</span><span><b class="load"></b>Consumo</span>';let available=history&&history.series&& (ev?history.series.ev:history.series.pv.concat(history.series.load)).some(p=>p[1]!==null);return '<article class="card"><div class="charthead"><h2>'+title+'</h2><div class="period"><button data-hours="6" class="'+(hours===6?'selected':'')+'">6 h</button><button data-hours="24" class="'+(hours===24?'selected':'')+'">24 h</button></div></div>'+(ev?'<div class="chart-ev-current">'+esc(val(cfg.ev.power))+' <span class="tiny">· sesión '+esc(val(cfg.ev.energy,2))+'</span></div><div class="tiny">'+esc(state(cfg.ev.connected)==='on'?'Vehículo conectado':ok(cfg.ev.connected)?'Vehículo desenchufado':'Vehículo · sin datos')+' · '+esc(state(cfg.ev.charging)==='on'?'Cargando':ok(cfg.ev.charging)?'En espera':'Sin datos de recarga')+'</div>':'')+'<div class="legend">'+legend+'</div>'+(available?'<canvas class="chart" data-chart="'+kind+'" role="img" aria-label="'+title+' en vatios en las últimas '+hours+' horas"></canvas>':'<div class="chart-empty">'+esc(historyError|| (histBusy?'Cargando histórico…':'Sin histórico registrado para este periodo'))+'</div>')+'<div class="chart-note">Histórico real de Home Assistant · W · '+hours+' h</div></article>'}
function drawCharts(){document.querySelectorAll('canvas[data-chart]').forEach(c=>{
 if(!history)return;let r=c.getBoundingClientRect();if(!r.width)return;const dpr=Math.min(window.devicePixelRatio||1,2),W=r.width,H=r.height;c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);let ctx=c.getContext('2d');ctx.scale(dpr,dpr);
 const kind=c.dataset.chart,keys=kind==='ev'?['ev']:['pv','load'],colors={pv:'#f7ce75',load:'#8ebdf5',ev:'#69ddb2'},all=keys.flatMap(k=>history.series[k]).filter(p=>p[1]!==null&&Number.isFinite(p[1]));if(!all.length)return;
 const from=history.start,to=history.end,x0=45,x1=W-9,y0=9,y1=H-22,range=Math.max(100,...all.map(p=>p[1])),max=Math.ceil(range/(range>2500?1000:range>500?250:100))*(range>2500?1000:range>500?250:100),min=Math.min(0,...all.map(p=>p[1]));const x=t=>x0+(Math.max(from,Math.min(to,t))-from)/(to-from)*(x1-x0),y=v=>y1-(v-min)/(max-min)*(y1-y0);
 ctx.font='10px system-ui';ctx.textBaseline='middle';ctx.fillStyle='#a0b0bb';ctx.strokeStyle='#31434f';ctx.lineWidth=1;
 for(let i=0;i<=3;i++){let v=min+(max-min)*i/3,Y=y(v);ctx.beginPath();ctx.moveTo(x0,Y);ctx.lineTo(x1,Y);ctx.stroke();ctx.fillText(Math.round(v).toLocaleString('es-ES'),2,Y)}
 for(let i=0;i<=4;i++){let T=from+(to-from)*i/4,X=x(T),s=new Date(T).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'});ctx.textAlign=i===0?'left':i===4?'right':'center';ctx.fillText(s,X,H-8)}ctx.textAlign='left';
 keys.forEach(k=>{let pts=history.series[k]||[],active=false,prev=null;ctx.strokeStyle=colors[k];ctx.lineWidth=1.8;ctx.beginPath();pts.forEach(([t,v])=>{if(v===null||!Number.isFinite(v)){active=false;prev=null;return}const X=x(t),Y=y(v);if(!active){ctx.moveTo(X,Y);active=true}else{ctx.lineTo(X,y(prev));ctx.lineTo(X,Y)}prev=v});if(active&&prev!==null){ctx.lineTo(x(to),y(prev))}ctx.stroke()})
 })}
function areaIcon(name){const n=String(name).toLocaleLowerCase('es');return /sal[oó]n|sala/.test(n)?'sofa':/terraza|jard[ií]n|exterior|barbacoa/.test(n)?'terrace':/txoko|cocina|comedor/.test(n)?'kitchen':/habitaci[oó]n|dormitorio/.test(n)?'bed':/garaje/.test(n)?'garage':'room'}
function compact(d){const active=state(d.id)==='on';return '<article class="compact-item '+(active?'active':'')+'"><span class="symbol">'+icon(areaIcon(d.room))+'</span><div class="compact-name"><strong>'+esc(d.name)+'</strong><span>'+esc(d.room)+' · '+esc(pretty(d.id))+'</span></div>'+star(d.id)+toggle(d.id,active?'Apagar':'Encender',true)+'</article>'}
function roomShortcuts(){
 let rooms=[...new Set([...cfg.lights,...cfg.cameras,...cfg.media].map(d=>d.room))].filter(Boolean);
 let priority=r=>/sal[oó]n|sala/i.test(r)?0:/terraza/i.test(r)?1:/txoko/i.test(r)?2:3;
 rooms.sort((a,b)=>priority(a)-priority(b)||a.localeCompare(b,'es'));
 return '<section class="quick-rooms"><div class="quick-heading"><h2>Habitaciones</h2><button class="secondary" data-page="planos" data-room-nav="Todas">Todas</button></div>'+rooms.slice(0,4).map(r=>{let list=cfg.lights.filter(d=>d.room===r),on=list.filter(d=>state(d.id)==='on').length;return '<button class="room-shortcut" data-page="planos" data-room-nav="'+esc(r)+'"><span class="room-ico">'+icon(areaIcon(r))+'</span><span><strong>'+esc(r)+'</strong><small>'+ (list.length?online?on+' de '+list.length+' encendidos':'Sin conexión':'Ver dispositivos')+'</small></span><span class="room-chevron">›</span></button>'}).join('')+'</section>'
}
function compactCharge(){
 const {soc,valid,target}=vehicleData(),{p,charging,status}=chargeLive();
 return '<section class="card home-charge charge-summary"><button class="charge-link" data-page="garage">'+eqbArt()+'<span><strong>V2C · Mercedes EQB AMG</strong><small>'+esc(status)+'</small></span></button><div class="charge-mini"><span>Batería</span><strong>'+(valid?soc.toLocaleString('es-ES',{maximumFractionDigits:1})+' %':'—')+'</strong></div><div class="charge-mini"><span>Potencia real</span><strong>'+kwText(p)+'</strong></div><div class="charge-mini"><span>Objetivo</span><strong>'+(Number.isFinite(target)?target+' %':'—')+'</strong></div></section>'+activeEstimate()
}
function headerWeather(){let w=states[cfg.weather],a=w?.weather||{},cond=state(cfg.weather);return '<button class="header-weather" data-weather-toggle aria-expanded="false" title="Ver previsión meteorológica">'+weatherIcon(cond)+'<span><strong>'+(online&&ok(cfg.weather)?weatherVal(a.temperature,a.temperature_unit||'°C'):'—')+'</strong><small>'+esc(online?weatherLabel(cond):'Sin conexión')+'</small></span></button>'}
let weatherOpen=false,themeRenderKey='';
function favorites(){let sorted=[...cfg.lights].sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id))||(counts[b.id]||0)-(counts[a.id]||0));return '<h2 class="section">Favoritos y más usados</h2><div class="compact-list">'+sorted.slice(0,6).map(compact).join('')+'</div>'}
function roomList(){let entries=[...cfg.lights.map(d=>({...d,type:'light'})),...cfg.cameras.map(d=>({...d,type:'camera'})),...cfg.media.map(d=>({...d,type:'media'})),{id:cfg.garage,name:'Puerta del garaje',room:'Garaje',type:'garage'},{id:cfg.ev.power,name:'V2C Trydan',room:'Garaje',type:'ev'}];let rooms=[...new Set(entries.map(d=>d.room))].sort((a,b)=>a.localeCompare(b,'es'));return '<div class="room-tabs">'+['Todas',...rooms].map(r=>'<button class="'+(r===room?'selected':'')+'" data-room="'+esc(r)+'">'+esc(r)+'</button>').join('')+'</div>'+rooms.filter(r=>room==='Todas'||r===room).map(r=>{let list=entries.filter(d=>d.room===r);return '<section class="room-group"><h2>'+esc(r)+' <small>'+list.length+' dispositivos</small></h2><div class="room-devices">'+list.map(d=>d.type==='light'?compact(d):'<article class="compact-item"><span class="symbol">'+icon({camera:'cameras',media:'media',garage:'garage',ev:'car'}[d.type])+'</span><div class="compact-name"><strong>'+esc(d.name)+'</strong><span>'+esc(d.type==='ev'?val(d.id):d.type==='garage'?'Relé · '+pretty(d.id):pretty(d.id))+'</span></div><button class="secondary" data-page="'+(d.type==='camera'?'cameras':d.type==='media'?'media':'garage')+'">Ver</button></article>').join('')+'</div></section>'}).join('')+'<p class="tiny">Clasificación inicial basada en los nombres del inventario de Home Assistant.</p>'}
function evCard(){let e=cfg.ev;return '<div class="card"><div class="ev-heading"><span class="ev-icon">'+icon('car')+'</span><div><div class="muted">V2C Trydan · Garaje</div><div class="large">'+esc(val(e.power))+'</div></div></div>'+row('Vehículo',state(e.connected)==='on'?'Conectado':ok(e.connected)?'Desenchufado':'No disponible')+row('Recarga',state(e.charging)==='on'?'Cargando':ok(e.charging)?'En espera':'No disponible')+row('Sesión',val(e.energy,2))+row('Control dinámico',pretty(e.dynamic))+'</div>'}
const cameraSessions=new Map();
let expandedCamera=null;
// MJPEG JPEG markers are independent of multipart boundary spelling and line endings.
// Limit memory and emit only complete JPEG frames, never arbitrary partial images.
async function readCameraFrames(response,frame){
 const mime=response.headers.get('Content-Type')||'';
 if(!response.ok||!response.body||!/^multipart\/x-mixed-replace/i.test(mime))throw Error('MJPEG '+(response.ok?'no disponible':'HTTP '+response.status));
 const reader=response.body.getReader();let buf=new Uint8Array(),inside=false,search=0;
 const find=(arr,a,b,offset=0)=>{for(let i=offset;i<arr.length-1;i++)if(arr[i]===a&&arr[i+1]===b)return i;return -1};
 try{while(true){
   const {done,value}=await reader.read();if(done)break;
   const tmp=new Uint8Array(buf.length+value.length);tmp.set(buf);tmp.set(value,buf.length);buf=tmp;
   while(true){
     if(!inside){const i=find(buf,255,216);if(i<0){buf=buf.slice(-1);break}buf=buf.slice(i);inside=true;search=2;}
     const e=find(buf,255,217,search);if(e<0){if(buf.length>10*1024*1024)throw Error('Fotograma demasiado grande');search=Math.max(2,buf.length-1);break}
     if(e>2)frame(buf.slice(0,e+2));buf=buf.slice(e+2);inside=false;search=0;
   }
 }}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
}
function cameraCard(id){return Array.from(document.querySelectorAll('.retro-tv')).find(el=>el.dataset.camera===id)}
function cameraStatus(session,status,live=false){
 const card=cameraCard(session.id);if(card){card.classList.toggle('tv-live',live);card.querySelector('.tv-status').textContent=status;card.querySelector('.tv-screen').setAttribute('aria-label',session.name+' · '+status+' · Ampliar')}
 if(expandedCamera===session.id)$('#cam-dialog-status').textContent=status;
}
function showCameraImage(s,blob){
 const url=URL.createObjectURL(blob),old=s.url;s.url=url;
 const card=cameraCard(s.id);if(card)card.querySelector('img').src=url;
 if(expandedCamera===s.id)$('#cam-dialog-image').src=url;
 if(old)URL.revokeObjectURL(old);
}
function endCamera(id,keep=false){
 const s=cameraSessions.get(id);if(!s)return null;cameraSessions.delete(id);s.controller?.abort();clearTimeout(s.retry);clearInterval(s.watch);
 if(keep)return s.url;
 if(s.url)URL.revokeObjectURL(s.url);
 cameraCard(id)?.querySelector('img')?.removeAttribute('src');if(expandedCamera===id)$('#cam-dialog-image').removeAttribute('src');return null;
}
function stopCameras(){for(const id of cameraSessions.keys())endCamera(id);expandedCamera=null;if($('#camdialog').open)$('#camdialog').close()}
function startCamera(d,{live=false,previous=null}={}){
 if(page!=='cameras'||document.hidden||cameraSessions.has(d.id))return;
 const s={id:d.id,name:d.name,url:previous,last:0,shown:0,live,failures:0};cameraSessions.set(d.id,s);
 const active=()=>cameraSessions.get(d.id)===s;
 const later=(fn,ms)=>{if(active())s.retry=setTimeout(fn,ms)};
 async function snapshot(){
  if(!active())return;
  s.controller=new AbortController();const timeout=setTimeout(()=>s.controller.abort(),15000);
  try{
   const res=await fetch('api/camera/'+encodeURIComponent(d.id)+'?t='+Date.now(),{signal:s.controller.signal,cache:'no-store'});
   if(!res.ok)throw Error('HTTP '+res.status);
   const mime=res.headers.get('content-type')||'';if(!/^image\/(jpeg|png|webp)/i.test(mime))throw Error('Respuesta no es imagen');
   const blob=await res.blob();if(!active())return;
   showCameraImage(s,blob);s.failures=0;s.last=Date.now();cameraStatus(s,(s.live?'Directo no disponible · ':'')+'Imagen '+new Date(s.last).toLocaleTimeString('es-ES'));
  }catch(e){if(!active())return;s.failures++;cameraStatus(s,(s.url?'Última imagen · ':'Sin imagen · ')+(e.name==='AbortError'?'Tiempo agotado':e.message))}
  finally{
   clearTimeout(timeout);
   if(active()){if(s.live&&Date.now()>=s.retryLiveAt)later(connect,1000);else later(snapshot,Math.min(30000,5000*2**Math.min(s.failures,3)))}
  }
 }
 async function connect(){
  if(!active())return;
  s.controller=new AbortController();s.last=Date.now();s.shown=0;cameraStatus(s,'Conectando vídeo…');
  s.watch=setInterval(()=>{if(Date.now()-s.last>35000)s.controller.abort()},2000);
  let error='Fin del flujo';
  try{
   const res=await fetch('api/camera-stream/'+encodeURIComponent(d.id),{signal:s.controller.signal,cache:'no-store'});
   await readCameraFrames(res,bytes=>{
    if(!active())return;const now=Date.now();s.last=now;if(now-s.shown<100)return;s.shown=now;
    showCameraImage(s,new Blob([bytes],{type:'image/jpeg'}));cameraStatus(s,'En directo',true);
   });
  }catch(e){error=e.name==='AbortError'?'Tiempo agotado':e.message}
  finally{clearInterval(s.watch);if(active()){s.retryLiveAt=Date.now()+60000;cameraStatus(s,error+' · recuperando imagen');later(snapshot,0)}}
 }
 if(live)connect();else later(snapshot,Math.max(0,cfg.cameras.findIndex(x=>x.id===d.id))*700)
}
function updateCameraRoom(){
 const room=$('.retro-room');if(!room)return;
 const d=activeDecoration(),key=effectiveTheme()+'|'+d;
 if(room.dataset.look!==key){room.dataset.look=key;room.querySelectorAll('.tv-ornament').forEach(el=>{el.innerHTML=d==='none'?'':decorArt(d)})}
 if(!document.hidden)cfg.cameras.forEach(startCamera);
}
function cameras(){return '<section class="retro-room"><div class="retro-room-trim" aria-hidden="true"><span class="tv-ornament"></span><span class="trim-line"></span><span class="tv-ornament"></span></div><div class="retro-cameras">'+cfg.cameras.map(d=>'<article class="retro-tv" data-camera="'+esc(d.id)+'"><div class="tv-aerial" aria-hidden="true"><i></i><i></i></div><div class="tv-cabinet"><button class="tv-screen" data-expand="'+esc(d.id)+'" aria-label="Ampliar '+esc(d.name)+'"><img alt="Vídeo de '+esc(d.name)+'" data-cam="'+esc(d.id)+'"><span class="tv-status">Conectando…</span></button><div class="tv-controls"><div class="tv-brand">IGOR</div><button data-expand="'+esc(d.id)+'" class="tv-dial" title="Ampliar" aria-label="Ampliar '+esc(d.name)+'">'+icon('cameras')+'</button><button data-reconnect="'+esc(d.id)+'" class="tv-dial" title="Reconectar" aria-label="Reconectar '+esc(d.name)+'">'+icon('refresh')+'</button><div class="tv-speaker" aria-hidden="true"></div><span class="tv-led" aria-hidden="true"></span></div></div><div class="tv-feet" aria-hidden="true"></div><h3>'+esc(d.name)+'</h3></article>').join('')+'</div><p class="tiny tv-note">Vistas actualizadas periódicamente · Pulsa para intentar vídeo en directo · Grabación independiente en Synology</p></section>'}
function render(){if(!cfg)return;if(page!=='private-extension'&&document.querySelector('#private-extension-host'))window.IgorPrivateExtension?.unmount();if(page!=='cameras'&&cameraSessions.size)stopCameras();document.documentElement.dataset.page=page;$('#header-weather-slot').innerHTML=page==='home'?headerWeather():'';if(page==='home')$('#header-weather-slot button')?.setAttribute('aria-expanded',String(weatherOpen));$('#page-title').textContent=page==='home'?'Tu hogar':pages.find(p=>p[0]===page)[2];$('#nav').innerHTML=pages.map(([id,ico,label])=>'<button data-page="'+id+'" class="'+(page===id?'active':'')+'"><span>'+icon(ico)+'</span>'+label+'</button>').join('');const e=cfg.energy,v=cfg.ev;let html='';
if(page==='home')html=(weatherOpen?'<div class="weather-expanded">'+weatherCard()+'</div>':'')+'<div class="home-top">'+energyMap()+'</div>'+compactCharge()+'<div class="home-aside home-shortcuts">'+roomShortcuts()+'<section class="home-favorites">'+favorites()+'</section></div>';
if(page==='energy')html=energyMap()+'<div class="grid split">'+solarForecastCard()+electricityMapsCard()+'</div>'+'<div class="grid split">'+chartCard('energy')+'<div class="card"><div class="muted">Energía de hoy</div>'+row('Producción FV',val(e.pv_day,2))+row('Consumo',val(e.load_day,2))+row('Importación de red',val(e.grid_in,2))+row('Exportación de red',val(e.grid_out,2))+row('Potencia batería (con signo)',val(e.battery))+row('Carga batería',val(e.bat_in,2))+row('Descarga batería',val(e.bat_out,2))+'</div></div><div class="card alarm"><strong>Estado del inversor</strong><p>'+esc(pretty(e.inverter))+'</p><p class="warning">'+esc(pretty(e.alarm))+'</p><div class="tiny">Contrastar las alarmas con FusionSolar; no se modifican parámetros eléctricos.</div></div>';

if(page==='planos'){html='<div id="planos-host"></div>';if(document.querySelector('#planos-host')){window.IgorPlanos.redraw();window.IgorPlanos.refresh();return}}
if(page==='private-extension'){if(document.querySelector('#private-extension-host'))return;html='<div id="private-extension-host"></div>'}
if(page==='garage')html='<div class="garage-main">'+vehicleCard()+v2cControls()+'</div><div class="garage-secondary">'+doorCard()+chartCard('ev')+'</div>'+activeEstimate();
if(page==='cameras'){if($('.retro-room')){updateCameraRoom();return}html=cameras()}else if(cameraSessions.size)stopCameras()
if(page==='media')html='<div class="grid devicegrid">'+cfg.media.map(d=>'<article class="card device"><div class="symbol">'+icon('media')+'</div><h3>'+esc(d.name)+'</h3><span class="tiny">'+esc(d.room)+' · '+esc(pretty(d.id))+'</span></article>').join('')+'</div><p class="tiny">Monitorización multimedia inicial. No se envían órdenes a televisores.</p>';
if(page==='themes')html=themesPage();
if(page==='settings')html='<div class="grid split"><div class="card"><h2 class="section">Conexión</h2>'+row('Home Assistant',online?'Conectado':'Sin respuesta')+row('Última lectura',last?new Date(last).toLocaleTimeString('es-ES'):'—')+row('Entidades del panel',Object.keys(states).length.toString())+row('Versión','0.4.9')+row('Ilustración de la vivienda',houseCustom?'Personalizada':'Chalet con EQB')+'<p class="tiny">Actualización cada 5 segundos. Preferencias y uso guardados en este navegador.</p></div><div class="card"><h2 class="section">Synology</h2>'+cfg.nas.map(d=>row(d.name,pretty(d.id)+(states[d.id]?.unit?' '+states[d.id].unit:''))).join('')+'</div></div>';
if(page==='themes'&&themeRenderKey===html)return;themeRenderKey=page==='themes'?html:'';$('#content').innerHTML=html;if(page==='planos')window.IgorPlanos.mount($('#planos-host'),()=>nonce,(target,id)=>{page=target;render();if(target==='cameras'&&id)expand(id);if(['energy','garage'].includes(target))getHistory()});if(page==='private-extension')mountPrivateExtension();if(page==='cameras')updateCameraRoom();drawCharts()}
async function getHistory(force=false){if(!cfg||histBusy||(!force&&Date.now()-historyAt<60000))return;histBusy=true;let h=hours;try{const data=await api('api/history?hours='+h);if(h===hours){history=data;historyError='';historyAt=Date.now()}}catch(e){if(h===hours){history=null;historyError='Histórico no disponible: '+e.message;historyAt=Date.now()}}finally{histBusy=false;if(h!==hours){getHistory(true);return}if(['energy','garage'].includes(page))render()}}
async function getForecast(){if(!cfg||forecastBusy||Date.now()-forecastAt<15*60000)return;forecastBusy=true;try{forecast=(await api('api/forecast')).forecast||[];forecastError=!forecast.length}catch{forecast=[];forecastError=true}finally{forecastBusy=false;forecastAt=Date.now();if(page==='home')render()}}
async function refresh(){if(busy)return;const seq=++refreshSeq;try{const r=await api('api/states');if(seq!==refreshSeq||busy)return;states=r.states;evDiagnostics=r.ev_diagnostics||{};chargeLimits=r.charge_limits||null;garageEnabled=r.garage_enabled===true;online=true;last=Date.now();$('#notice').textContent=''}catch(e){if(seq!==refreshSeq||busy)return;online=false;$('#notice').textContent='Sin conexión con Home Assistant. Los valores anteriores pueden estar desactualizados. '+e.message}$('#linkdot').classList.toggle('online',online);$('#linktext').textContent=online?'Red local conectada':'Sin conexión';render();if(online&&['energy','garage'].includes(page))getHistory();if(online&&page==='home')getForecast()}
function expand(id){
 const d=cfg.cameras.find(x=>x.id===id);if(!d)return;
 const dia=$('#camdialog'),old=expandedCamera;
 if(old&&old!==id){const prior=cfg.cameras.find(x=>x.id===old),url=endCamera(old,true);if(prior)startCamera(prior,{previous:url})}
 expandedCamera=id;const url=endCamera(id,true);
 $('#cam-dialog-title').textContent=d.name;$('#cam-dialog-status').textContent='Conectando vídeo…';
 if(url)$('#cam-dialog-image').src=url;else $('#cam-dialog-image').removeAttribute('src');
 if(!dia.open)dia.showModal();startCamera(d,{live:true,previous:url});
}
$('#camdialog').addEventListener('close',()=>{const id=expandedCamera;expandedCamera=null;$('#cam-dialog-image').removeAttribute('src');if(id){const d=cfg.cameras.find(x=>x.id===id),url=endCamera(id,true);if(d)startCamera(d,{previous:url})}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCameras();else if(page==='cameras')updateCameraRoom()});
window.addEventListener('pagehide',stopCameras);
document.addEventListener('click',async e=>{const img=e.target.closest('img[data-cam]');if(img){expand(img.dataset.cam);return}const b=e.target.closest('button');if(!b)return;
if(b.id==='cam-close'){$('#camdialog').close();return}
if(b.dataset.themeChoice&&themeOptions.some(t=>t[0]===b.dataset.themeChoice)){window.IgorTheme.set(b.dataset.themeChoice);return}
if(b.dataset.packChoice&&packOptions.some(t=>t[0]===b.dataset.packChoice)){packPrefs[effectiveTheme()]=b.dataset.packChoice;writeLocal('iconPacks',packPrefs);applyTheme();render();return}
if(b.dataset.decorChoice&&seasonOptions.some(t=>t[0]===b.dataset.decorChoice)){seasonPrefs[effectiveTheme()]=b.dataset.decorChoice;writeLocal('decorations',seasonPrefs);applyTheme();render();return}
if(b.dataset.graphicChoice&&graphicOptions.some(t=>t[0]===b.dataset.graphicChoice)){graphicPrefs[effectiveTheme()]=b.dataset.graphicChoice;writeLocal('graphics',graphicPrefs);applyTheme();render();return}
if(b.dataset.modeChoice&&modeOptions.some(t=>t[0]===b.dataset.modeChoice)){mode=b.dataset.modeChoice;writeLocal('mode',mode);applyTheme();render();return}
if(b.hasAttribute('data-weather-toggle')){weatherOpen=!weatherOpen;render();return}
if(b.dataset.reconnect){const d=cfg.cameras.find(x=>x.id===b.dataset.reconnect);if(d){const url=endCamera(d.id,true);startCamera(d,{live:expandedCamera===d.id,previous:url})}return}
if(b.dataset.expand){expand(b.dataset.expand);return}
if(b.dataset.page){if(!pages.some(p=>p[0]===b.dataset.page))return;if(b.dataset.roomNav)room=b.dataset.roomNav;page=b.dataset.page;render();if(page==='planos'&&b.dataset.roomNav)window.IgorPlanos.selectRoom(b.dataset.roomNav);if(['energy','garage'].includes(page))getHistory();if(page==='home')getForecast();return}
if(b.dataset.room){room=b.dataset.room;render();return}
if(b.dataset.hours){hours=Number(b.dataset.hours);history=null;historyAt=0;historyError='';getHistory(true);render();return}
if(b.dataset.pin){let id=b.dataset.pin;pins=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id];writeLocal('pins',pins);render();return}
if(b.dataset.ampStep&&chargeLimits&&online&&!busy){const L=chargeLimits,A=chooseAmps(),next=Math.round((A+Number(b.dataset.ampStep)*L.step)*1000)/1000;if(next>=L.min-1e-8&&next<=L.max+1e-8)requestedAmps=next;render();return}
if(b.dataset.garageObserved){garageMemory.observed=b.dataset.garageObserved;garageMemory.observedAt=Date.now();writeLocal('garageMemory',garageMemory);render();return}
if(b.hasAttribute('data-apply-power')||b.dataset.session||b.hasAttribute('data-garage-pulse')){
 if(!online||busy||b.disabled)return;
 let body;
 if(b.hasAttribute('data-apply-power')){if(!chargeLimits)return;body={entity:cfg.ev.current,action:'set_value',value:chooseAmps()};if(!confirm('¿Aplicar '+kwText(body.value*230)+' de potencia nominal solicitada, manteniendo el control dinámico?'))return}
 else if(b.dataset.session){body={entity:cfg.ev.pause,action:b.dataset.session};if(!confirm(b.dataset.session==='turn_off'?'¿Permitir/reanudar la carga?':'¿Pausar la carga?'))return}
 else {if(!garageEnabled||!confirm('¿Accionar la puerta? Comprueba visualmente que no haya personas ni obstáculos.'))return;body={entity:cfg.garage,action:'pulse'}}
 busy=true;++refreshSeq;render();try{await api('api/control',{method:'POST',headers:{'Content-Type':'application/json','X-Panel-Nonce':nonce},body:JSON.stringify(body)});if(b.dataset.session)chargeFeedback={action:body.action,at:Date.now()};if(body.action==='pulse'){garageMemory.pulseAt=Date.now();writeLocal('garageMemory',garageMemory)}}catch(err){if(b.dataset.session)chargeFeedback={action:body.action,at:Date.now(),error:err.message};else alert(err.message)}finally{busy=false;await refresh()}return
}
if(b.dataset.entity&&!busy&&online){let id=b.dataset.entity;if(id===cfg.ev.pause&&!confirm('¿Confirmas cambiar el estado de pausa de la recarga?'))return;busy=true;render();try{await api('api/control',{method:'POST',headers:{'Content-Type':'application/json','X-Panel-Nonce':nonce},body:JSON.stringify({entity:id,action:b.dataset.action})});counts[id]=(counts[id]||0)+1;writeLocal('usage',counts)}catch(err){alert(err.message)}finally{busy=false;await refresh()}}else if(b.id==='refresh'){historyAt=0;forecastAt=0;await refresh()}});
function clock(){let d=new Date();if(effectiveTheme(d)!==lastEffective){applyTheme();if(cfg)render()}document.documentElement.dataset.decor=activeDecoration(d);const ornament=$('#header-ornament');if(ornament)ornament.innerHTML=activeDecoration(d)==='none'?'':decorArt(activeDecoration(d));$('#date').textContent=d.toLocaleDateString('es-ES',{timeZone:'Europe/Madrid',weekday:'long',day:'numeric',month:'long'});$('#clock').textContent=d.toLocaleTimeString('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit'})}
window.addEventListener('resize',()=>drawCharts());
(async()=>{applyTheme();clock();setInterval(clock,30000);try{const c=await api('api/config');cfg=c.devices;nonce=c.nonce;if(c.private_extension?.label)pages.find(p=>p[0]==='private-extension')[2]=c.private_extension.label+' 🔒';privateHouse=c.private_house===true;houseCustom=c.house_custom===true;if(!Array.isArray(pins)){pins=(cfg.favorite_ids||cfg.lights.slice(0,3).map(d=>d.id)).filter(id=>cfg.lights.some(d=>d.id===id));writeLocal('pins',pins)}render();await refresh();setInterval(refresh,5000)}catch(e){$('#notice').textContent='No se pudo iniciar el panel: '+e.message}})();
