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
