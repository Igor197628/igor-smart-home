/* V6: plantas y temas sin alterar la geometría aprobada. */
window.IgorPlanos=(()=>{
 const themes=[['auto','Automático',0],['spring','Primavera',0],['summer','Verano',1],['autumn','Otoño',2],['winter','Invierno',3],['christmas','Navidad',4],['reyes','Reyes Magos',5],['carnival','Carnaval',6],['halloween','Halloween',7],['easter','Semana Santa',0],['sanjuan','San Juan',1],['olentzero','Olentzero',4]];
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function calendar(d=new Date()){
  const m=d.getMonth()+1,n=d.getDate();
  if(m===12)return n===24?'olentzero':'christmas';if(m===1&&n<=6)return 'reyes';if(m===10&&n>=25)return 'halloween';if(m===6&&n>=22&&n<=24)return 'sanjuan';
  const y=d.getFullYear(),a=y%19,b=Math.floor(y/100),c=y%100,e=Math.floor(b/4),f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-e-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*(b%4)+2*i-h-k)%7,z=Math.floor((a+11*h+22*l)/451),v=h+l-7*z+114,delta=Math.round((new Date(y,Math.floor(v/31)-1,v%31+1,12)-new Date(y,m-1,n,12))/86400000);
  if(delta>=47&&delta<=51)return 'carnival';if(delta>=0&&delta<=7)return 'easter';
  return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter'
 }
 let lastMarkup='';
 let host,nonce,navigate,layout=[],roomData={},floor=0,selected='',mode='auto',pending=false,last=0,message='',loading=false,failed=false,registry=true,wanted='';
 try{mode=localStorage.getItem('igor.planos.tema')||'auto'}catch{}
 const req=async(path,opt)=>{const r=await fetch(path,{cache:'no-store',...opt});const j=await r.json();if(!r.ok)throw Error(j.error||'Error');return j};
 function draw(){
  if(!host?.isConnected||!layout.length)return;
  const f=layout[floor],theme=themes.find(t=>t[0]===(mode==='auto'?calendar():mode))||themes[1];if(!f.rooms.some(r=>r.name===selected))selected=f.rooms[0].name;
  const data=roomData[selected],rows=data?.entities||[];
  const stateText=x=>({on:'Encendido',off:'Apagado',unavailable:'No disponible',unknown:'Desconocido',open:'Abierto',closed:'Cerrado'}[x.state]||x.state)+(x.unit?' '+x.unit:'');
  const kind=x=>x.kind||({switch:'switch',light:'switch',camera:'camera',media_player:'media',sensor:'sensor',binary_sensor:'sensor'}[x.id.split('.')[0]]||'sensor');
  const pictogram=x=>({switch:'💡',camera:'📷',media:'▣',garage:'▰',equipment:'⚡',sensor:'◉'}[kind(x)]||'◉');
  const summary=entities=>[...new Set(entities.map(pictogram))].join(' ');
  const device=x=>'<div class="p-entity"><div class="p-device-symbol" aria-hidden="true">'+pictogram(x)+'</div><div class="p-device-main"><strong>'+escape(x.name)+'</strong><small>'+escape(stateText(x))+'</small>'+(x.details?'<details><summary>Ver lecturas</summary>'+x.details.map(y=>'<div class="p-detail"><span>'+escape(y.name)+'</span><b>'+escape(stateText(y))+'</b></div>').join('')+'</details>':'')+'</div><div class="p-device-actions">'+(x.control?'<button data-p-control="'+escape(x.id)+'" data-p-action="'+(x.state==='on'?'turn_off':'turn_on')+'" '+(failed||pending?'disabled':'')+'>'+(x.state==='on'?'Apagar':'Encender')+'</button>':'')+(x.kind==='camera'?'<button data-p-camera="'+escape(x.id)+'">Ver cámara</button>':x.nav?'<button data-p-nav="'+escape(x.nav)+'">Abrir</button>':'')+'</div></div>';
  const expanded=[...host.querySelectorAll('.p-entity details')].map(e=>e.open);
  const markup='<section class="planos-shell" data-p-theme="'+theme[0]+'"><div class="planos-top"><div><h2>Planos de la casa</h2><p>Selecciona una estancia para gestionar sus dispositivos.</p></div><label>Tema <select id="planos-theme">'+themes.map(t=>'<option value="'+t[0]+'" '+(mode===t[0]?'selected':'')+'>'+t[1]+'</option>').join('')+'</select></label></div><div class="planos-tabs">'+layout.map((v,i)=>'<button data-p-floor="'+i+'" aria-pressed="'+(i===floor)+'">'+escape(v.name)+'</button>').join('')+'</div><div class="planos-grid"><div class="planos-frame frame-'+theme[2]+'"><div class="planos-art floor-'+floor+'"><img src="'+escape(f.image)+'" alt="Plano '+escape(f.name)+'">'+f.rooms.map((r,i)=>'<button class="p-pin pin-'+i+' '+(r.name===selected?'selected':'')+'" data-p-room="'+escape(r.name)+'" aria-label="'+escape(r.name)+'" title="'+escape(r.name)+'" aria-pressed="'+(r.name===selected)+'"><span>'+escape(r.name)+'</span><small>'+escape(summary(roomData[r.name]?.entities||[]))+' '+((roomData[r.name]?.entities||[]).length||'·')+'</small></button>').join('')+'</div></div><div class="planos-side"><div class="planos-roomlist">'+f.rooms.map(r=>'<button data-p-room="'+escape(r.name)+'" aria-pressed="'+(r.name===selected)+'">'+escape(r.name)+'</button>').join('')+'</div><h3>'+escape(selected)+'</h3><p class="p-status">'+(failed?'Sin conexión · datos anteriores':!registry?rows.length+' dispositivos del inventario · registro no disponible':data?.status==='ok'?rows.length+' entidades asignadas':data?.status==='duplicado'?'Hay varias áreas que coinciden. Revísalas.':data?rows.length+' dispositivos · área HA pendiente':'Consultando áreas…')+'</p>'+rows.map(device).join('')+'<div class="p-tools"><button data-p-reload>Actualizar</button><button data-p-provision>Crear o actualizar áreas</button></div><p role="status">'+escape(message)+'</p><p class="p-note">Las entidades no autorizadas son de solo lectura. Los cambios de áreas se confirman antes de aplicarse.</p></div></div></section>';
  if(markup!==lastMarkup||!host.querySelector('.planos-shell')){host.innerHTML=markup;lastMarkup=markup;host.querySelectorAll('.p-entity details').forEach((e,i)=>e.open=!!expanded[i]);}
 }
 async function refresh(force=false){if(!host?.isConnected||loading||pending||(!force&&Date.now()-last<5000))return;loading=true;try{const response=await req('api/planos');roomData=response.rooms;registry=response.registry!==false;if(failed)message='';failed=false}catch(e){failed=true;message=e.message}finally{last=Date.now();loading=false;draw()}}
 function selectRoom(name){wanted=name;if(!layout.length)return;const idx=layout.findIndex(f=>f.rooms.some(r=>r.name===name));if(idx>=0){floor=idx;selected=name;draw()}wanted=''}
 async function mount(el,getNonce,go){host=el;nonce=getNonce;navigate=go;lastMarkup='';if(!layout.length){try{layout=await req('planos-config.json')}catch{host.textContent='No se pudo cargar el plano';return}}
  if(wanted)selectRoom(wanted);
  host.addEventListener('change',e=>{if(e.target.id==='planos-theme'){mode=e.target.value;try{localStorage.setItem('igor.planos.tema',mode)}catch{}draw()}});
  host.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.dataset.pCamera){navigate?.('cameras',b.dataset.pCamera);return}
   if(b.dataset.pNav){navigate?.(b.dataset.pNav);return}
   if(b.dataset.pFloor!==undefined){floor=Number(b.dataset.pFloor);selected='';draw();return}
   if(b.dataset.pRoom){selected=b.dataset.pRoom;draw();return}
   if(b.hasAttribute('data-p-reload')){await refresh(true);return}
   if(pending)return;
   if(b.hasAttribute('data-p-provision')){
    pending=true;try{const p=await req('api/planos/provision');const detail=[...p.changes,...p.warnings.map(x=>'Aviso: '+x)].join('\n');if(p.changes.length&&confirm('Cambios propuestos:\n'+detail+'\n\n¿Aplicar sin borrar áreas ni asignar dispositivos?')){const r=await req('api/planos/provision',{method:'POST',headers:{'Content-Type':'application/json','X-Panel-Nonce':nonce()},body:JSON.stringify({confirm:true})});message=r.changes.length+' cambios. '+r.warnings.join(' · ')}else message=detail||'No hay cambios pendientes.'}catch(err){message=err.message}finally{pending=false;await refresh(true)}return
   }
   if(b.dataset.pControl&&!failed&&confirm('¿Confirmar '+(b.dataset.pAction==='turn_on'?'encendido':'apagado')+' del interruptor?')){pending=true;try{await req('api/control',{method:'POST',headers:{'Content-Type':'application/json','X-Panel-Nonce':nonce()},body:JSON.stringify({entity:b.dataset.pControl,action:b.dataset.pAction})});message='Orden enviada'}catch(err){message=err.message}finally{pending=false;await refresh(true)}}
  });draw();refresh(true)
 }
 return {mount,refresh,selectRoom};
})();
