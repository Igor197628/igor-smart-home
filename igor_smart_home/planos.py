"""Planos V6. Registro HA exclusivamente por Ingress y token del Supervisor."""
import json, unicodedata, re, threading
from pathlib import Path
from contextlib import contextmanager
BASE=Path(__file__).parent
LAYOUT=json.loads((BASE/'web'/'planos-config.json').read_text())
AREAS=json.loads((BASE/'web'/'planos-areas.json').read_text())
FLOORS={'Sótano':-1,'Planta baja':0,'Planta primera':1}
LOCK=threading.Lock()
def norm(v):
    return ''.join(c for c in unicodedata.normalize('NFKD',str(v).casefold()) if not unicodedata.combining(c)).strip()
@contextmanager
def connection(token):
    import websocket
    if not token: raise RuntimeError('Sin token Supervisor')
    ws=websocket.create_connection('ws://supervisor/core/websocket',timeout=10)
    seq=0
    def recv(): return json.loads(ws.recv())
    try:
        if recv().get('type')!='auth_required': raise RuntimeError('WS de HA no disponible')
        ws.send(json.dumps({'type':'auth','access_token':token}))
        if recv().get('type')!='auth_ok': raise RuntimeError('WS no autorizado')
        def call(kind,**fields):
            nonlocal seq
            seq+=1
            ws.send(json.dumps({'id':seq,'type':kind,**fields}))
            while True:
                result=recv()
                if result.get('id')!=seq: continue
                if not result.get('success'): raise RuntimeError(kind+': '+str(result.get('error',{}).get('message','Error')))
                return result.get('result')
        yield call
    finally: ws.close()
def match(area, spec):
    return norm(area.get('name')) in {norm(n) for n in [spec['nombre'],*spec['nombres_anteriores']]}
def read_rooms(call, states, allowed):
    areas=call('config/area_registry/list')
    devices={d['id']:d for d in call('config/device_registry/list')}
    entities=call('config/entity_registry/list')
    byid={s['entity_id']:s for s in states}
    out={}
    for spec in AREAS:
        found=[a for a in areas if match(a,spec)]
        rows=[]
        if len(found)==1:
            aid=found[0]['area_id']
            for e in entities:
                if e.get('hidden_by') or e.get('disabled_by'):continue
                if (e.get('area_id') or devices.get(e.get('device_id'),{}).get('area_id'))!=aid:continue
                eid=e['entity_id']
                s=byid.get(eid)
                if not s:continue
                a=s.get('attributes',{})
                # Do not expose camera streams, tokens, attributes or uncontrolled commands.
                rows.append(dict(id=eid,name=a.get('friendly_name') or eid,state=s['state'],unit=a.get('unit_of_measurement',''),control=eid in allowed and s['state'] in ('on','off')))
        out[spec['nombre']]={'status':'duplicado' if len(found)>1 else 'ok' if found else 'sin_area','entities':sorted(rows,key=lambda x:x['name'].casefold())}
    return out
def provision(call, apply=False):
    """Plan renames/creates only; preserve existing IDs, never delete/move devices."""
    floors=call('config/floor_registry/list')
    areas=call('config/area_registry/list')
    changes=[]; warnings=[]; ids={}
    for name,level in FLOORS.items():
        found=[f for f in floors if norm(f['name'])==norm(name)]
        if len(found)==1 and found[0].get('level') in (None,level):ids[name]=found[0]['floor_id'];continue
        if found or any(f.get('level')==level for f in floors):
            warnings.append('Planta en conflicto: '+name);continue
        changes.append('Crear planta: '+name)
        ids[name]=call('config/floor_registry/create',name=name,level=level)['floor_id'] if apply else None
    for spec in AREAS:
        name=spec['nombre']; floor=spec['planta']
        if floor in FLOORS and floor not in ids:
            warnings.append('Área omitida por conflicto de planta: '+name);continue
        found=[a for a in areas if match(a,spec)]
        if len(found)>1:
            warnings.append('Área duplicada: '+name);continue
        fields={}
        if floor in FLOORS and ids[floor]: fields['floor_id']=ids[floor]
        if not found:
            changes.append('Crear área: '+name)
            if apply: call('config/area_registry/create',name=name,**fields)
            continue
        a=found[0]; updates={}
        if a['name']!=name: updates['name']=name;changes.append('Renombrar '+a['name']+' → '+name)
        if floor in FLOORS and not a.get('floor_id'):
            changes.append('Asignar planta: '+name+' → '+floor)
            if 'floor_id' in fields: updates['floor_id']=fields['floor_id']
        elif fields and a.get('floor_id')!=fields['floor_id']:
            warnings.append('Área en otra planta, se conserva: '+name)
        if apply and updates:call('config/area_registry/update',area_id=a['area_id'],**updates)
    return {'changes':changes,'warnings':warnings}

# These migration rules use display labels and room names only; concrete entity IDs
# remain in the private configuration. New/unknown entities use the HA area registry.
LEGACY_AREAS={'exterior':'Terraza principal','salon':'Salón','despacho':'Despacho','cocina':'Cocina','habitacion':'Principal','txoko':'Txoko','servicio abajo':'Baño 2','garaje':'Garaje'}
def configured_area(cfg,d,kind):
    valid={a["nombre"] for a in AREAS};overrides=cfg.get("planos_areas",{})
    if overrides.get(d['id']) in valid:return overrides[d['id']]
    n=norm(d.get('name','')); eid=d['id']; old=norm(d.get('room',''))
    if kind=='switch' and n=='barbacoa':return 'Jardín'
    if kind=='switch' and n in ('guirnaldas','terraza 2'):return 'Terraza principal'
    if kind=='camera' and n=='terraza':return 'Terraza principal'
    if kind=='media' and n=='habitacion' and eid.endswith('_2'):return 'Despacho'
    if kind=='media' and n=='tv del salon' and eid.endswith('_3'):return 'Txoko'
    exact=next((x for x in valid if norm(x)==old),None)
    return exact or LEGACY_AREAS.get(old)

def display_config(cfg):
    out=dict(cfg)
    for key,kind in [("lights","switch"),("cameras","camera"),("media","media")]:
        out[key]=[dict(d,room=configured_area(cfg,d,kind) or d.get("room","Sin asignar")) for d in cfg.get(key,[])]
    return out

def configured_rooms(cfg,states,allowed,rooms=None):
    """Merge private configured devices and registry entities without duplicating them.
    Explicit private overrides win; legacy labels migrate once at presentation level."""
    byid={s['entity_id']:s for s in states}
    out=rooms if rooms is not None else {a['nombre']:{'status':'sin_registro','entities':[]} for a in AREAS}
    valid=set(out)
    overrides=cfg.get('planos_areas',{})
    known=set()
    def entry(eid,name,area,kind='sensor',details=None,nav=None):
        if not isinstance(eid,str) or not eid or area not in valid:return
        known.add(eid)
        for r in out.values():r['entities']=[x for x in r['entities'] if x['id']!=eid]
        s=byid.get(eid,{})
        row=dict(id=eid,name=name,state=s.get('state','unavailable'),unit=s.get('attributes',{}).get('unit_of_measurement',''),control=eid in allowed and s.get('state') in ('on','off'),kind=kind)
        if details:row['details']=details
        if nav:row['nav']=nav
        out[area]['entities'].append(row)
    for key,kind in [('lights','switch'),('cameras','camera'),('media','media')]:
        for d in cfg.get(key,[]):
            entry(d['id'],d.get('name',d['id']),configured_area(cfg,d,kind),kind)
    def group(name,area,fields,nav=None,kind='equipment'):
        ids=[(label,eid) for label,eid in fields if isinstance(eid,str) and eid]
        if not ids:return
        # The group owns its member rows to avoid showing duplicate sensors in other areas.
        details=[]
        for label,eid in ids:
            known.add(eid)
            for r in out.values():r['entities']=[x for x in r['entities'] if x['id']!=eid]
            s=byid.get(eid,{})
            details.append({'name':label,'state':s.get('state','unavailable'),'unit':s.get('attributes',{}).get('unit_of_measurement','')})
        entry(ids[0][1],name,area,kind,details,nav)
    ev=cfg.get('ev',{}); en=cfg.get('energy',{})
    entry(cfg.get('garage'),'Puerta del garaje','Garaje','garage',nav='garage')
    def fields(d,labels):return [(name,d.get(key)) for key,name in labels]
    group('V2C Trydan','Garaje',fields(ev,[('power','Potencia de carga'),('energy','Energía de sesión'),('time','Tiempo'),('connected','Vehículo conectado'),('charging','Cargando'),('current','Intensidad'),('dynamic','Control dinámico'),('pause','Pausa'),('led','LED')]),'garage')
    solar='Entrada y sistema fotovoltaico'
    group('Huawei EMMA',solar,fields(en,[('pv','Potencia FV'),('load','Consumo'),('grid','Red'),('pv_day','Producción hoy'),('load_day','Consumo hoy'),('grid_in','Importación hoy'),('grid_out','Exportación hoy'),('grid_export_power','Potencia exportada')]),'energy')
    group('Inversor Huawei',solar,fields(en,[('inverter','Estado'),('alarm','Alarmas')]),'energy')
    group('Baterías Huawei LUNA',solar,fields(en,[('soc','Capacidad'),('battery','Potencia'),('bat_in','Carga diaria'),('bat_out','Descarga diaria')]),'energy')
    group('NAS Synology','Caldera y Datacenter',[(x.get('name',x['id']),x['id']) for x in cfg.get('nas',[])],'settings')
    for r in out.values():r['entities'].sort(key=lambda x:x['name'].casefold())
    return out
