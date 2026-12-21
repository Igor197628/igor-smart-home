'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cfg,nonce,states={},page='home',last=0,online=false,busy=false,camTick=0,room='Todas',hours=24,history=null,historyAt=0,historyError='',histBusy=false,forecast=[],forecastAt=0,forecastBusy=false,forecastError=false;
const icons={
 home:'<path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z"/>',
 energy:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
 lights:'<path d="M9 18h6m-5 3h4M8 15a7 7 0 1 1 8 0l-1 3H9z"/>',
 garage:'<path d="M3 21V8l9-5 9 5v13M6 21V11h12v10M6 15h12m-12 3h12"/>',
 cameras:'<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3z"/>',
 media:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="m10 8 5 3-5 3zM8 22h8"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.7 2.7 2 .9 2.4-1.4 2 3.5-2 2v2.6l2 2-2 3.5-2.4-1.4-2 .9L14 21h-4l-.7-2.7-2-.9-2.4 1.4-2-3.5 2-2v-2.6l-2-2 2-3.5 2.4 1.4 2-.9z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>',
 battery:'<rect x="3" y="6" width="17" height="12" rx="2"/><path d="M22 10v4M7 9v6m4-6v6m4-6v6"/>',
 car:'<path d="m4 10 2-5h12l2 5M3 17v3m18-3v3"/><rect x="3" y="10" width="18" height="7" rx="2"/><path d="M7 14h1m8 0h1"/>',
 grid:'<path d="m12 2-7 20m7-20 7 20M7 8h10M4 13h16M8 17h8M3 13v3m18-3v3"/>',
 cloud:'<path d="M6 18a4 4 0 1 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 1 10z"/>',
 room:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m0-7h12"/>',
 refresh:'<path d="M20 9a8 8 0 1 0 0 6M20 3v6h-6"/>'
};
const icon=name=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.home)+'</svg>';
const pages=[['home','home','Inicio'],['energy','energy','Energía'],['lights','lights','Domótica'],['garage','garage','Garaje y V2C'],['cameras','cameras','Cámaras'],['media','media','Multimedia'],['settings','settings','Estado']];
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
const toggle=(id,label,mini=false)=>'<button data-entity="'+esc(id)+'" data-action="'+(state(id)==='on'?'turn_off':'turn_on')+'" class="'+(mini?'mini-switch ':'')+(state(id)==='on'?'on':'')+'" '+(!online||!ok(id)||busy?'disabled':'')+'>'+esc(label||(state(id)==='on'?'Apagar':'Encender'))+'</button>';
const star=id=>'<button class="star '+(pins.includes(id)?'pinned':'')+'" data-pin="'+esc(id)+'" title="'+(pins.includes(id)?'Quitar de favoritos':'Añadir a favoritos')+'" aria-label="Cambiar favorito" aria-pressed="'+pins.includes(id)+'">'+(pins.includes(id)?'★':'☆')+'</button>';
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
function energyMap(){
 const e=cfg.energy,v=cfg.ev,pv=Math.max(0,watts(e.pv)),load=Math.max(0,watts(e.load)),bat=watts(e.battery)*(cfg.flow_signs?.battery==="discharge_positive"?-1:1),grid=watts(e.grid)*(cfg.flow_signs?.grid==="export_positive"?-1:1),ev=Math.max(0,watts(v.power));
 const soc=raw(e.soc),pct=Number.isFinite(soc)?Math.max(0,Math.min(100,soc)):0;
 // EMMA built-in active power: +import; Huawei battery charge/discharge: +charge.
 // The EMMA load is total consumption; EV is shown as a branch of the load, not extra energy.
 const household=Number.isFinite(load)&&Number.isFinite(ev)&&ev>=0?Math.max(0,load-ev):load;
 const gridStatus=flowStatus(grid,'Importando de red','Vertiendo a red'),batStatus=flowStatus(bat,'Cargando','Descargando');
 const marker=Object.entries(palette).map(([k,c])=>'<marker id="arrow-'+k+'" viewBox="0 0 7 7" markerWidth="11" markerHeight="11" refX="6" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 0 7 1.8 3.5Z" fill="'+c+'"/></marker>').join('');
 const scene=`<svg class="energy-scene" viewBox="0 0 800 338" role="img" aria-label="Diagrama de flujos de energía de la vivienda. Las flechas muestran el sentido del flujo.">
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
 <g transform="translate(680 229)"><path d="m-40 5 13-24h45l17 22 12 4v17h-88V10Z" fill="#8e82bd" stroke="#d9cbff" stroke-width="2"/><path d="M-24-15H15L27 3H-34Z" fill="#23374e" stroke="#b3a5db"/><circle cx="-24" cy="25" r="8" fill="#0c1a27" stroke="#8895a4"/><circle cx="29" cy="25" r="8" fill="#0c1a27" stroke="#8895a4"/><path d="M-41 10h10m67 0h10" stroke="#f8dca8" stroke-width="3"/><rect x="-58" y="-25" width="11" height="29" rx="3" fill="#2f4358" stroke="#bfa9f1"/><path d="M-52-19v9m-5 8q-8 15 13 16" stroke="#bc9bff" stroke-width="2" fill="none"/></g>
 ${flowLine(pv,[[120,123],[202,123],[202,186],[377,269]],'solar',true)}
 ${flowLine(grid,[[120,249],[210,249],[377,285]],'gridwire',true)}
 ${flowLine(bat,[[678,130],[602,130],[602,186],[423,269]],'batterywire',false)}
 ${flowLine(household,[[400,186],[400,260]],'loadwire',false)}
 ${flowLine(ev,[[678,265],[590,265],[423,285]],'evwire',false)}
 <rect x="377" y="260" width="46" height="41" rx="11" fill="#254456" stroke="#b4d7e4" stroke-width="1.5"/><path d="m401 266-10 14h9l-2 14 12-17h-10z" fill="#d2f3fa"/>
 <g class="scene-label"><text x="120" y="16" text-anchor="middle" fill="#f8cc6b">SOLAR</text><text x="120" y="279" text-anchor="middle" fill="#83baff">RED</text><text x="400" y="16" text-anchor="middle" fill="#e6edf9">VIVIENDA</text><text x="678" y="22" text-anchor="middle" fill="#65dfac">BATERÍA</text><text x="678" y="295" text-anchor="middle" fill="#bc9bff">V2C</text></g>
 <g class="scene-value"><text x="120" y="147" text-anchor="middle" fill="#f8cc6b">${esc(fmtPower(pv))}</text><text x="120" y="300" text-anchor="middle" fill="#83baff">${esc(fmtPower(grid))}</text><text x="400" y="215" text-anchor="start" dx="10" fill="#e6edf9">${esc(fmtPower(household))}</text><text x="678" y="151" text-anchor="middle" fill="#65dfac">${esc(fmtPower(bat))}</text><text x="678" y="316" text-anchor="middle" fill="#bc9bff">${esc(fmtPower(ev))}</text></g>
 </svg>`;
 const evStatus=ok(v.charging)?state(v.charging)==='on'?'Cargando':state(v.connected)==='on'?'Conectado':'En espera':'Sin datos';
 const mismatch=Number.isFinite(pv)&&Number.isFinite(load)&&Number.isFinite(grid)&&Number.isFinite(bat)?pv+grid-bat-load:NaN;
 const balance=online&&Number.isFinite(mismatch)&&Math.abs(mismatch)>Math.max(100,Math.abs(load)*.15)?' · Diferencia de balance '+fmtPower(mismatch)+' (comprueba lecturas y signos)':'';
 return '<article class="card energy-map"><div class="map-header"><div><h2>'+icon('energy')+' Flujo de energía</h2><span class="tiny">Potencia instantánea · Huawei EMMA y V2C</span></div><span class="live-status '+(online?'live':'')+'"><i></i>'+(online?'En directo':'Sin conexión')+'</span></div>'+scene+'<div class="flow-metrics">'+flowMetric('Solar',pv,'solar','sun')+flowMetric('Vivienda',load,'loadwire','home','Consumo total')+flowMetric('Red',grid,'gridwire','grid',gridStatus)+flowMetric('Batería',bat,'batterywire','battery',batStatus+(Number.isFinite(soc)?' · '+num(e.soc,1)+' %':''))+flowMetric('Vehículo',ev,'evwire','car',evStatus)+'</div><p class="map-note">La batería y la red muestran carga o descarga según sus sensores. La rama V2C se descuenta del consumo total de vivienda cuando hay lectura válida.'+esc(balance)+'</p></article>';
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
 return '<article class="card weather weather-v3"><div class="weather-heading"><span>'+icon('cloud')+' El tiempo en casa</span></div><div class="weather-main">'+weatherIcon(cond)+'<div><div class="weather-temp">'+(ok(cfg.weather)?weatherVal(a.temperature,a.temperature_unit||'°C'):'—')+'</div><div class="weather-condition">'+esc(weatherLabel(cond))+'</div></div></div><div class="weather-details"><span><svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 3C10 7 5 12 5 15a7 7 0 0 0 14 0c0-3-5-8-7-12z"/></svg> Humedad <b>'+(ok(cfg.weather)?weatherVal(a.humidity,'%'):'—')+'</b></span><span><svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 8h13a3 3 0 1 0-3-3M3 13h17a2 2 0 1 0-2-2M3 18h10a3 3 0 1 1-3 3"/></svg> Viento <b>'+(ok(cfg.weather)?weatherVal(a.wind_speed,a.wind_speed_unit||''):'—')+'</b></span></div><div class="forecast">'+(forecast.length?forecast.map(f=>'<div class="forecast-day"><div class="day">'+esc(new Date(f.datetime).toLocaleDateString('es-ES',{weekday:'short'}))+'</div>'+weatherIcon(f.condition)+'<b>'+weatherVal(f.temperature,'°')+'</b> <small>'+weatherVal(f.templow,'°')+'</small>'+(Number.isFinite(Number(f.precipitation_probability))&&f.precipitation_probability!=null?'<div class="rain-chance">'+weatherVal(f.precipitation_probability,'%')+' lluvia</div>':'')+'</div>').join(''):'<span class="tiny">'+(forecastError?'Previsión no disponible en HA':'Consultando previsión…')+'</span>')+'</div></article>';
}
function festiveCard(){
 if(!season())return '';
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
function compact(d){const active=state(d.id)==='on';return '<article class="compact-item '+(active?'active':'')+'"><span class="symbol">'+icon('lights')+'</span><div class="compact-name"><strong>'+esc(d.name)+'</strong><span>'+esc(d.room)+' · '+esc(pretty(d.id))+'</span></div>'+star(d.id)+toggle(d.id,active?'Apagar':'Encender',true)+'</article>'}
function favorites(){let sorted=[...cfg.lights].sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id))||(counts[b.id]||0)-(counts[a.id]||0));return '<h2 class="section">Favoritos y más usados</h2><div class="compact-list">'+sorted.slice(0,6).map(compact).join('')+'</div><div class="tiny status">★ fija un dispositivo; el resto se ordena por acciones realizadas en este navegador.</div>'}
function roomList(){let entries=[...cfg.lights.map(d=>({...d,type:'light'})),...cfg.cameras.map(d=>({...d,type:'camera'})),...cfg.media.map(d=>({...d,type:'media'})),{id:cfg.garage,name:'Puerta del garaje',room:'Garaje',type:'garage'},{id:cfg.ev.power,name:'V2C Trydan',room:'Garaje',type:'ev'}];let rooms=[...new Set(entries.map(d=>d.room))].sort((a,b)=>a.localeCompare(b,'es'));return '<div class="room-tabs">'+['Todas',...rooms].map(r=>'<button class="'+(r===room?'selected':'')+'" data-room="'+esc(r)+'">'+esc(r)+'</button>').join('')+'</div>'+rooms.filter(r=>room==='Todas'||r===room).map(r=>{let list=entries.filter(d=>d.room===r);return '<section class="room-group"><h2>'+esc(r)+' <small>'+list.length+' dispositivos</small></h2><div class="room-devices">'+list.map(d=>d.type==='light'?compact(d):'<article class="compact-item"><span class="symbol">'+icon({camera:'cameras',media:'media',garage:'garage',ev:'car'}[d.type])+'</span><div class="compact-name"><strong>'+esc(d.name)+'</strong><span>'+esc(d.type==='ev'?val(d.id):d.type==='garage'?'Relé · '+pretty(d.id):pretty(d.id))+'</span></div><button class="secondary" data-page="'+(d.type==='camera'?'cameras':d.type==='media'?'media':'garage')+'">Ver</button></article>').join('')+'</div></section>'}).join('')+'<p class="tiny">Clasificación inicial basada en los nombres del inventario de Home Assistant.</p>'}
function evCard(){let e=cfg.ev;return '<div class="card"><div class="ev-heading"><span class="ev-icon">'+icon('car')+'</span><div><div class="muted">V2C Trydan · Garaje</div><div class="large">'+esc(val(e.power))+'</div></div></div>'+row('Vehículo',state(e.connected)==='on'?'Conectado':ok(e.connected)?'Desenchufado':'No disponible')+row('Recarga',state(e.charging)==='on'?'Cargando':ok(e.charging)?'En espera':'No disponible')+row('Sesión',val(e.energy,2))+row('Control dinámico',pretty(e.dynamic))+'</div>'}
function cameras(){return '<div class="grid camgrid">'+cfg.cameras.map(d=>'<article class="card cam"><img alt="Captura de '+esc(d.name)+'" data-cam="'+esc(d.id)+'" src="api/camera/'+encodeURIComponent(d.id)+'?t='+Date.now()+'"><div class="camtitle"><strong>'+esc(d.name)+'</strong><button class="secondary" data-expand="'+esc(d.id)+'">Ampliar</button></div></article>').join('')+'</div><p class="tiny">Capturas actualizadas cada 20 segundos · Grabaciones en Synology. Vídeo en directo pendiente.</p>'}
function render(){if(!cfg)return;$('#page-title').textContent=page==='home'?'Tu hogar':pages.find(p=>p[0]===page)[2];$('#nav').innerHTML=pages.map(([id,ico,label])=>'<button data-page="'+id+'" class="'+(page===id?'active':'')+'"><span>'+icon(ico)+'</span>'+label+'</button>').join('');const e=cfg.energy,v=cfg.ev;let html='';
if(page==='home')html='<div class="home-top">'+energyMap()+'<div class="home-aside">'+weatherCard()+evCard()+festiveCard()+'</div>'+'</div>'+favorites()+'<div class="grid chart-pair home-charts">'+chartCard('energy')+chartCard('ev')+'</div>';
if(page==='energy')html=energyMap()+'<div class="grid split">'+chartCard('energy')+'<div class="card"><div class="muted">Energía de hoy</div>'+row('Producción FV',val(e.pv_day,2))+row('Consumo',val(e.load_day,2))+row('Importación de red',val(e.grid_in,2))+row('Exportación de red',val(e.grid_out,2))+row('Potencia batería (con signo)',val(e.battery))+row('Carga batería',val(e.bat_in,2))+row('Descarga batería',val(e.bat_out,2))+'</div></div><div class="card alarm"><strong>Estado del inversor</strong><p>'+esc(pretty(e.inverter))+'</p><p class="warning">'+esc(pretty(e.alarm))+'</p><div class="tiny">Contrastar las alarmas con FusionSolar; no se modifican parámetros eléctricos.</div></div>';
if(page==='lights')html=roomList();
if(page==='garage')html='<div class="grid split">'+evCard()+chartCard('ev')+'</div><div class="grid split alarm"><div class="card"><h2 class="section">Controles V2C</h2>'+row('Intensidad actual',val(v.current))+row('Pausa',pretty(v.pause))+'<div class="controls">'+toggle(v.pause,state(v.pause)==='on'?'Reanudar sesión':'Pausar sesión')+toggle(v.led)+'</div><p class="tiny">No se modifica la intensidad ni el control dinámico.</p></div><div class="card"><h2 class="section">Puerta del garaje</h2>'+row('Estado del relé',pretty(cfg.garage))+'<p class="tiny">Accionamiento deshabilitado hasta verificar el contacto de posición y la configuración por impulso. El relé no indica si la puerta está abierta.</p></div></div>';
if(page==='cameras'){if($('#content').querySelector('[data-cam]')&&camTick&&Date.now()-camTick<20000)return;html=cameras();camTick=Date.now()}
if(page==='media')html='<div class="grid devicegrid">'+cfg.media.map(d=>'<article class="card device"><div class="symbol">'+icon('media')+'</div><h3>'+esc(d.name)+'</h3><span class="tiny">'+esc(d.room)+' · '+esc(pretty(d.id))+'</span></article>').join('')+'</div><p class="tiny">Monitorización multimedia inicial. No se envían órdenes a televisores.</p>';
if(page==='settings')html='<div class="grid split"><div class="card"><h2 class="section">Conexión</h2>'+row('Home Assistant',online?'Conectado':'Sin respuesta')+row('Última lectura',last?new Date(last).toLocaleTimeString('es-ES'):'—')+row('Entidades del panel',Object.keys(states).length.toString())+row('Versión','0.3.1')+'<p class="tiny">Actualización cada 5 segundos. Preferencias y uso guardados en este navegador.</p></div><div class="card"><h2 class="section">Synology</h2>'+cfg.nas.map(d=>row(d.name,pretty(d.id)+(states[d.id]?.unit?' '+states[d.id].unit:''))).join('')+'</div></div>';
$('#content').innerHTML=html;drawCharts()}
async function getHistory(force=false){if(!cfg||histBusy||(!force&&Date.now()-historyAt<60000))return;histBusy=true;let h=hours;try{const data=await api('api/history?hours='+h);if(h===hours){history=data;historyError='';historyAt=Date.now()}}catch(e){if(h===hours){history=null;historyError='Histórico no disponible: '+e.message;historyAt=Date.now()}}finally{histBusy=false;if(h!==hours){getHistory(true);return}if(['home','energy','garage'].includes(page))render()}}
async function getForecast(){if(!cfg||forecastBusy||Date.now()-forecastAt<15*60000)return;forecastBusy=true;try{forecast=(await api('api/forecast')).forecast||[];forecastError=!forecast.length}catch{forecast=[];forecastError=true}finally{forecastBusy=false;forecastAt=Date.now();if(page==='home')render()}}
async function refresh(){if(busy)return;try{const r=await api('api/states');states=r.states;online=true;last=Date.now();$('#notice').textContent=''}catch(e){online=false;$('#notice').textContent='Sin conexión con Home Assistant. Los valores anteriores pueden estar desactualizados. '+e.message}$('#linkdot').classList.toggle('online',online);$('#linktext').textContent=online?'Red local conectada':'Sin conexión';render();if(online&&['home','energy','garage'].includes(page))getHistory();if(online&&page==='home')getForecast()}
function expand(id){let d=cfg.cameras.find(x=>x.id===id);if(!d)return;let dia=$('#camdialog');$('#cam-dialog-title').textContent=d.name;$('#cam-dialog-image').src='api/camera/'+encodeURIComponent(id)+'?t='+Date.now();dia.showModal()}
document.addEventListener('click',async e=>{const img=e.target.closest('img[data-cam]');if(img){expand(img.dataset.cam);return}const b=e.target.closest('button');if(!b)return;
if(b.id==='cam-close'){$('#camdialog').close();return}
if(b.dataset.expand){expand(b.dataset.expand);return}
if(b.dataset.page){page=b.dataset.page;camTick=0;render();if(['home','energy','garage'].includes(page))getHistory();if(page==='home')getForecast();return}
if(b.dataset.room){room=b.dataset.room;render();return}
if(b.dataset.hours){hours=Number(b.dataset.hours);history=null;historyAt=0;historyError='';getHistory(true);render();return}
if(b.dataset.pin){let id=b.dataset.pin;pins=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id];writeLocal('pins',pins);render();return}
if(b.dataset.entity&&!busy&&online){let id=b.dataset.entity;if(id===cfg.ev.pause&&!confirm('¿Confirmas cambiar el estado de pausa de la recarga?'))return;busy=true;render();try{await api('api/control',{method:'POST',headers:{'Content-Type':'application/json','X-Panel-Nonce':nonce},body:JSON.stringify({entity:id,action:b.dataset.action})});counts[id]=(counts[id]||0)+1;writeLocal('usage',counts)}catch(err){alert(err.message)}finally{busy=false;await refresh()}}else if(b.id==='refresh'){camTick=0;historyAt=0;forecastAt=0;await refresh()}});
function clock(){let d=new Date();$('#date').textContent=d.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});$('#clock').textContent=d.toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}
window.addEventListener('resize',()=>drawCharts());
(async()=>{clock();setInterval(clock,30000);try{const c=await api('api/config');cfg=c.devices;nonce=c.nonce;if(!Array.isArray(pins)){pins=(cfg.favorite_ids||cfg.lights.slice(0,3).map(d=>d.id)).filter(id=>cfg.lights.some(d=>d.id===id));writeLocal('pins',pins)}render();await refresh();setInterval(refresh,5000)}catch(e){$('#notice').textContent='No se pudo iniciar el panel: '+e.message}})();
