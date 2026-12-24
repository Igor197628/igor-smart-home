import planos
areas=[{'name':'Lavandería','area_id':'lav','floor_id':'sotano'}]
floors=[{'name':'Sótano','floor_id':'sotano','level':-1}]
devices=[{'id':'d1','area_id':'lav'}]
entities=[{'entity_id':'sensor.temp','device_id':'d1'},{'entity_id':'switch.luz','device_id':'d1'},{'entity_id':'sensor.hidden','device_id':'d1','hidden_by':'user'}]
states=[{'entity_id':'sensor.temp','state':'20','attributes':{'friendly_name':'Temperatura','unit_of_measurement':'°C'}},{'entity_id':'switch.luz','state':'on','attributes':{}},{'entity_id':'sensor.hidden','state':'on','attributes':{}}]
def call(k,**kw):
 if k.endswith('/list'):return {'config/area_registry/list':areas,'config/floor_registry/list':floors,'config/device_registry/list':devices,'config/entity_registry/list':entities}[k]
 if k=='config/floor_registry/create':
  x={'floor_id':'floor'+str(len(floors)),**kw};floors.append(x);return x
 if k=='config/area_registry/create':
  x={'area_id':'area'+str(len(areas)),**kw};areas.append(x);return x
 if k=='config/area_registry/update':
  a=next(x for x in areas if x['area_id']==kw.pop('area_id'));a.update(kw);return a
 raise AssertionError(k)
r=planos.read_rooms(call,states,{'switch.luz'})
assert r['Cocina del Txoko']['status']=='ok'
assert len(r['Cocina del Txoko']['entities'])==2
assert sum(x['control'] for x in r['Cocina del Txoko']['entities'])==1
p=planos.provision(call)
assert len(areas)==1 and len(floors)==1 and p['changes']
planos.provision(call,True)
assert areas[0]['name']=='Cocina del Txoko' and areas[0]['area_id']=='lav'
assert len(areas)==len(planos.AREAS)
assert not planos.provision(call)['changes']
print('OK: registro, asignaciones, ocultas, allowlist, simulación y repetición.')

# Redacted test fixture, no real device IDs, addresses or credentials.
cfg={'lights':[{'id':'switch.sample_1','name':'Barbacoa','room':'Exterior'},{'id':'switch.sample_2','name':'Guirnaldas','room':'Exterior'},{'id':'switch.sample_3','name':'Luz 1','room':'Servicio abajo'},{'id':'switch.sample_4','name':'Luz despacho','room':'Despacho'}],
'cameras':[{'id':'camera.sample','name':'Terraza','room':'Exterior'}],
'media':[{'id':'media_player.sample_2','name':'Habitación','room':'Habitación'},{'id':'media_player.sample_tv_3','name':'TV del salón','room':'Salón'}],
'garage':'switch.sample_door','ev':{'power':'sensor.sample_car'},'energy':{'pv':'sensor.sample_pv','soc':'sensor.sample_soc','inverter':'sensor.sample_inv'},'nas':[{'id':'sensor.sample_nas','name':'NAS estado'}]}
fixture_states=[{'entity_id':d['id'],'state':'on','attributes':{}} for d in cfg['lights']]
out=planos.configured_rooms(cfg,fixture_states,{'switch.sample_1'})
lookup={e['id']:(name,e) for name,v in out.items() for e in v['entities']}
for eid,area in {'switch.sample_1':'Jardín','switch.sample_2':'Terraza principal','switch.sample_3':'Baño 2','switch.sample_4':'Despacho','camera.sample':'Terraza principal','media_player.sample_2':'Despacho','media_player.sample_tv_3':'Txoko','switch.sample_door':'Garaje','sensor.sample_car':'Garaje','sensor.sample_pv':'Entrada y sistema fotovoltaico','sensor.sample_soc':'Entrada y sistema fotovoltaico','sensor.sample_inv':'Entrada y sistema fotovoltaico','sensor.sample_nas':'Caldera y Datacenter'}.items():assert lookup[eid][0]==area,(eid,lookup[eid])
assert lookup['switch.sample_1'][1]['control'] and not lookup['switch.sample_door'][1]['control']
assert lookup['sensor.sample_pv'][1]['details']
# Existing registry row cannot duplicate a migrated item; unknown entities are preserved.
out['Salón']['entities']=[{'id':'camera.sample','name':'Old camera'},{'id':'sensor.extra','name':'Sensor extra'}]
out=planos.configured_rooms(cfg,fixture_states,{'switch.sample_1'},out)
assert [x['id'] for x in out['Salón']['entities']]==['sensor.extra']
assert sum(e['id']=='camera.sample' for r in out.values() for e in r['entities'])==1
cfg['planos_areas']={'switch.sample_1':'Txoko'}
assert planos.display_config(cfg)['lights'][0]['room']=='Txoko'
print('OK: migración de ubicación, agrupación, fallback y overrides privados.')
