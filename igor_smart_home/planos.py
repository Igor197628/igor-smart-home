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
