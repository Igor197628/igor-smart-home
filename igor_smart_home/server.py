import json, os, re, secrets, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, parse_qs, urlencode
from datetime import datetime, timezone, timedelta
import math, threading
import planos
import extension_bridge
BASE=Path(__file__).parent
CONFIG_FILE=Path('/config/devices.json')
PRIVATE_HOUSE=Path('/config/house.png')
BUNDLED_HOUSE=BASE/'web'/'house.png'

def house_available():
    try:
        if not PRIVATE_HOUSE.is_file() or not 24 <= PRIVATE_HOUSE.stat().st_size <= 16*1024*1024: return False
        with PRIVATE_HOUSE.open('rb') as f: return f.read(8)==b'\x89PNG\r\n\x1a\n'
    except OSError: return False
try:
    CFG=json.loads(CONFIG_FILE.read_text(encoding='utf-8-sig'))
except (OSError,ValueError) as err:
    raise SystemExit('Configuración local ausente o inválida: copia devices.json en la carpeta de configuración de la aplicación (/config).') from None
API='http://supervisor/core/api/'
TOKEN=os.environ.get('SUPERVISOR_TOKEN','')
NONCE=secrets.token_urlsafe(32)
CONTROLS={x['id']:('switch',{'turn_on','turn_off'}) for x in CFG['lights']}
CONTROLS[CFG['ev']['led']]=('light',{'turn_on','turn_off'})
CONTROLS[CFG['ev']['pause']]=('switch',{'turn_on','turn_off'})
CAMERAS={x['id'] for x in CFG['cameras']}
CAMERA_STREAM_SLOTS=threading.BoundedSemaphore(8)
ALLOWED={CFG['weather']}|set(CFG['energy'].values())|set(CFG['ev'].values())|{CFG['garage']}|set(CONTROLS)|CAMERAS|{x['id'] for key in ('media','nas') for x in CFG[key]}
# Optional read-only sensors; never added to the control allowlist.
OPTIONAL_FIELDS={'vehicle':('soc','range','target','end','program'),'solar_forecast':('today','tomorrow','remaining','power_now'),'electricity_maps':('carbon_intensity','fossil_fuel_percentage')}
for section,fields in OPTIONAL_FIELDS.items():
    values=CFG.get(section,{})
    if isinstance(values,dict):
        ALLOWED.update(v for k,v in values.items() if k in fields and isinstance(v,str) and re.fullmatch(r'sensor\.[a-z0-9_]+',v))
def vehicle_aliases(items):
    """Expose only a unique vehicle SOC plus its matching read-only siblings.
    A configured vehicle.soc takes precedence. No personal identifiers leave the local panel.
    """
    vehicle=CFG.get('vehicle',{})
    by_id={s.get('entity_id',''):s for s in items}
    suffix='_state_of_charge'
    matches=[]
    for eid,item in by_id.items():
        if not eid.startswith('sensor.') or not eid.endswith(suffix) or eid.endswith('_max_state_of_charge'):
            continue
        base=eid[:-len(suffix)]
        # Both separate, vehicle-specific sensors must exist to avoid confusing it with home batteries.
        if (base+'_range_electric' in by_id and base+'_max_state_of_charge' in by_id
            and item.get('attributes',{}).get('unit_of_measurement')=='%'):
            matches.append(base)
    if isinstance(vehicle,dict) and vehicle.get('soc'):
        matches=[b for b in matches if b+suffix==vehicle['soc']]
    if len(matches)!=1:
        return {}
    base=matches[0]
    out={}
    for key,suf in [('soc',suffix),('range','_range_electric'),('target','_max_state_of_charge'),('end','_end_of_charge'),('program','_selected_charge_program')]:
        item=by_id.get(base+suf)
        if item:
            out['sensor.igor_vehicle_'+key]={'state':item['state'],'unit':item.get('attributes',{}).get('unit_of_measurement',''),'updated':item.get('last_updated')}
    return out
def sensor_aliases(items):
    """Use only unique, expected sensor names and units. Explicit mappings override discovery."""
    specs={
        'electricity_maps': {
            'carbon_intensity': (('electricity_maps_carbon_intensity','co2_signal_co2_intensity','co2signal_co2_intensity'), ('gCO2eq/kWh','gCO₂eq/kWh','gCO2/kWh')),
            'fossil_fuel_percentage': (('electricity_maps_fossil_fuel_percentage','co2_signal_fossil_fuel_percentage','co2signal_fossil_fuel_percentage'), ('%',))},
        'solar_forecast': {
            'today': (('energy_production_today','estimated_energy_production_today'), ('kWh','Wh')),
            'tomorrow': (('energy_production_tomorrow','estimated_energy_production_tomorrow'), ('kWh','Wh')),
            'remaining': (('energy_production_today_remaining','energy_production_remaining_today','estimated_energy_production_remaining_today'), ('kWh','Wh')),
            'power_now': (('power_production_now','estimated_power_production_now'), ('W','kW'))}}
    out={}
    for section,fields in specs.items():
        configured=CFG.get(section,{})
        for key,(names,units) in fields.items():
            explicit=configured.get(key) if isinstance(configured,dict) else None
            matches=[x for x in items if x.get('entity_id','').startswith('sensor.') and
                     (x['entity_id']==explicit if explicit else any(x['entity_id']=='sensor.'+n or x['entity_id'].endswith('_'+n) for n in names))
                     and x.get('attributes',{}).get('unit_of_measurement') in units]
            if len(matches)==1:
                x=matches[0]
                out['sensor.igor_'+section+'_'+key]={'state':x['state'],'unit':x['attributes']['unit_of_measurement'],'updated':x.get('last_updated')}
    return out

def house_source():
    if CFG.get('use_private_house') is True and house_available(): return PRIVATE_HOUSE
    return BUNDLED_HOUSE

# Restrict V2C setpoint to the existing configured current entity and matching
# physical installation limits. Never change maximum, topology or load balancing.
CURRENT=CFG['ev']['current']
PREFIX=CURRENT.removeprefix('number.').removesuffix('_intensidad') if CURRENT.endswith('_intensidad') else ''
MAX_CURRENT=CFG['ev'].get('max_current') or ('number.'+PREFIX+'_intensidad_maxima' if PREFIX else '')
MIN_CURRENT=CFG['ev'].get('min_current') or ('number.'+PREFIX+'_intensidad_minima' if PREFIX else '')
PHASE=CFG['ev'].get('phase') or ('select.'+PREFIX+'_modo_de_carga' if PREFIX else '')
ALLOWED.update(x for x in (MAX_CURRENT,MIN_CURRENT,PHASE) if x)
EV_STATUS={
    'ready':CFG['ev'].get('ready') or ('binary_sensor.'+PREFIX+'_listo' if PREFIX else ''),
    'locked':CFG['ev'].get('locked') or ('switch.'+PREFIX+'_bloquear_evse' if PREFIX else ''),
    'timer':CFG['ev'].get('timer') or ('switch.'+PREFIX+'_temporizador_de_punto_de_recarga' if PREFIX else '')}
ALLOWED.update(x for x in EV_STATUS.values() if x)
def ev_diagnostics(items):
    by_id={s.get('entity_id'):s.get('state') for s in items}
    return {k:by_id.get(v,'unavailable') for k,v in EV_STATUS.items()}

GARAGE=CFG.get('garage_control',{})
GARAGE_ENABLED=GARAGE.get('pulse_mode_confirmed') is True and CFG['garage'].startswith('switch.')
GARAGE_LOCK=threading.Lock()
LAST_PULSE=0
def read_state(eid):
    raw,_=upstream('states/'+eid)
    return json.loads(raw)
def charge_limits(items):
    by_id={s.get('entity_id'):s for s in items}
    try:
        current=by_id[CURRENT]; a=current['attributes']
        low=max(float(a['min']),float(by_id[MIN_CURRENT]['state']))
        high=min(float(a['max']),float(by_id[MAX_CURRENT]['state']))
        step=float(a['step'])
        if (by_id[PHASE]['state']!='monophasic' or
            by_id[CFG['ev']['dynamic']]['state']!='on' or
            a.get('unit_of_measurement')!='A' or
            not all(math.isfinite(x) for x in (low,high,step)) or
            not 0<low<=high<=32 or step<=0): return None
        return {'min':low,'max':high,'step':step,'base':float(a['min']),'voltage':230}
    except (ValueError,TypeError,KeyError): return None
def control_current(value):
    if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value):
        raise ValueError()
    items=[read_state(e) for e in (CURRENT,MIN_CURRENT,MAX_CURRENT,PHASE,CFG['ev']['dynamic'])]
    limits=charge_limits(items)
    if not limits or not limits['min']<=value<=limits['max'] or abs((value-limits['base'])/limits['step']-round((value-limits['base'])/limits['step']))>1e-6:
        raise ValueError()
    upstream('services/number/set_value',{'entity_id':CURRENT,'value':value})
def garage_pulse():
    global LAST_PULSE
    if not GARAGE_ENABLED: raise ValueError()
    with GARAGE_LOCK:
        if time.monotonic()-LAST_PULSE<8 or read_state(CFG['garage'])['state']!='off':
            raise ValueError()
        LAST_PULSE=time.monotonic()
        upstream('services/switch/turn_on',{'entity_id':CFG['garage']})
HISTORY={'pv':CFG['energy']['pv'],'load':CFG['energy']['load'],'ev':CFG['ev']['power']}
def history(hours):
    end=datetime.now(timezone.utc); start=end-timedelta(hours=hours)
    query=urlencode({'filter_entity_id':','.join(HISTORY.values()),'end_time':end.isoformat(),'minimal_response':'true','no_attributes':'true'})
    raw,_=upstream('history/period/'+start.isoformat()+'?'+query)
    series={k:[] for k in HISTORY}
    reverse={v:k for k,v in HISTORY.items()}
    for group in json.loads(raw):
        if not group: continue
        key=reverse.get(group[0].get('entity_id'))
        if not key: continue
        points=[]
        for x in group:
            ts=x.get('last_changed') or x.get('last_updated')
            if not ts:continue
            try:
                epoch=datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()*1000
                y=float(x['state'])
                if not math.isfinite(y): y=None
            except (TypeError,ValueError,KeyError):
                try: epoch=datetime.fromisoformat(ts.replace('Z','+00:00')).timestamp()*1000
                except (TypeError,ValueError):continue
                y=None
            points.append([epoch,y])
        points.sort(key=lambda x:x[0])
        if len(points)>900:
            # Keep actual observations distributed across the returned history.
            step=(len(points)-1)/899
            points=[points[round(i*step)] for i in range(900)]
        series[key]=points
    return {'start':start.timestamp()*1000,'end':end.timestamp()*1000,'series':series}
def forecast():
    raw,_=upstream('services/weather/get_forecasts?return_response',{'entity_id':CFG['weather'],'type':'daily'})
    response=json.loads(raw).get('service_response',{})
    data=response.get(CFG['weather'],{}).get('forecast',[])
    return [{k:x[k] for k in ('datetime','condition','temperature','templow','precipitation_probability') if k in x} for x in data[:3]]
def upstream(path,body=None):
    if not TOKEN: raise RuntimeError('No se recibió el token interno del Supervisor')
    req=Request(API+path, data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+TOKEN,'Content-Type':'application/json'})
    with urlopen(req, timeout=12) as res:
        return res.read(12*1024*1024),res.headers.get_content_type()
class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt,*args): pass
    def allowed(self): return self.client_address[0]=='172.30.32.2'
    def send(self,status,data,mime='application/json'):
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Content-Security-Policy',"default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' blob: data:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers(); self.wfile.write(data)
    def js(self,status,obj): self.send(status,json.dumps(obj,ensure_ascii=False).encode())
    def error(self,err):
        self.js(502,{'error': 'Home Assistant no respondió correctamente'+(f' (HTTP {err.code})' if isinstance(err,HTTPError) else '')})
    def camera_stream(self,entity):
        if entity not in CAMERAS or not re.fullmatch(r'camera\.[a-z0-9_]+',entity):
            return self.js(404,{'error':'Cámara no autorizada'})
        if not CAMERA_STREAM_SLOTS.acquire(blocking=False):
            return self.js(503,{'error':'Demasiadas cámaras abiertas'})
        started=False
        try:
            if not TOKEN: raise RuntimeError('Sin token interno')
            req=Request(API+'camera_proxy_stream/'+entity,headers={'Authorization':'Bearer '+TOKEN,'Accept':'multipart/x-mixed-replace'})
            with urlopen(req,timeout=35) as res:
                mime=res.headers.get('Content-Type','')
                if res.headers.get_content_type()!='multipart/x-mixed-replace' or not res.headers.get_param('boundary'):
                    return self.js(502,{'error':'Flujo MJPEG no disponible'})
                self.send_response(200)
                self.send_header('Content-Type',mime)
                self.send_header('Cache-Control','no-store, no-transform')
                self.send_header('X-Content-Type-Options','nosniff')
                self.send_header('X-Accel-Buffering','no')
                self.send_header('Connection','close')
                self.close_connection=True
                started=True
                self.end_headers()
                self.connection.settimeout(15)
                while True:
                    data=res.read1(65536)
                    if not data: break
                    self.wfile.write(data)
                    self.wfile.flush()
        except (BrokenPipeError,ConnectionResetError):
            pass
        except Exception as err:
            if not started: return self.js(502,{'error':'Flujo MJPEG no disponible'+(f' (HTTP {err.code})' if isinstance(err,HTTPError) else '')})
        finally:
            CAMERA_STREAM_SLOTS.release()
    def do_GET(self):
        if not self.allowed(): return self.js(403,{'error':'Solo Ingress'})
        path=urlsplit(self.path).path
        static={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/style.css':'style.css','/seasons.png':'seasons.png','/festivals.png':'festivals.png','/eqb.png':'eqb.png','/trydan.png':'trydan.png'}
        static.update({"/"+name:name for name in ('calendar.js','planos.js','planos.css','planos-config.json','sotano.png','planta-baja.png','planta-primera.png','planos-temas.png','erebor.webp')})
        static.update({"/theme-"+name+".webp":"theme-"+name+".webp" for name in ("spring","summer","autumn","winter","christmas","olentzero","reyes","carnival","easter","halloween","hispanidad","sanjuan","valentine","newyear","basque","middle-earth")})
        if path=='/api/private-extension/status': return self.js(200,extension_bridge.diagnostic())
        if path in extension_bridge.ASSETS:
            status,data,mime=extension_bridge.forward(path,'GET');return self.send(status,data,mime)
        if path in static:
            ext=static[path].split('.')[-1]
            return self.send(200,(BASE/'web'/static[path]).read_bytes(),{'html':'text/html; charset=utf-8','js':'application/javascript','css':'text/css','png':'image/png','webp':'image/webp','json':'application/json'}[ext])
        if path=='/private-house.png':
            try: return self.send(200,house_source().read_bytes(),'image/png')
            except OSError: return self.js(404,{'error':'Ilustración privada no disponible'})
        if path=='/api/config': return self.js(200,{'devices':planos.display_config(CFG),'nonce':NONCE,'private_house':house_source().is_file(),'house_custom':house_source()==PRIVATE_HOUSE,'private_extension':extension_bridge.descriptor()})
        if path=='/api/planos':
            try:
                raw,_=upstream('states')
                allowed={x['id'] for x in CFG['lights'] if x['id'].startswith('switch.') and x['id'] in CONTROLS and x['id'] not in {CFG['garage'],CFG['ev']['pause']}}
                states=json.loads(raw)
                try:
                    with planos.connection(TOKEN) as call:
                        rooms=planos.read_rooms(call,states,allowed)
                    registry=True
                except Exception:
                    rooms=None;registry=False
                return self.js(200,{'rooms':planos.configured_rooms(CFG,states,allowed,rooms),'registry':registry})
            except Exception as e: return self.error(e)
        if path=='/api/planos/provision':
            try:
                with planos.connection(TOKEN) as call: return self.js(200,planos.provision(call))
            except Exception as e:return self.error(e)
        if path=='/api/states':
            try:
                raw,_=upstream('states')
                items=json.loads(raw)
                out={s['entity_id']:{'state':s['state'],'unit':s.get('attributes',{}).get('unit_of_measurement',''),'updated':s.get('last_updated')} for s in items if s['entity_id'] in ALLOWED}
                out.update(vehicle_aliases(items))
                out.update(sensor_aliases(items))
                for item in items:
                    if item['entity_id']==CFG['weather']:
                        attrs=item.get('attributes',{})
                        out[CFG['weather']]['weather']={k:attrs[k] for k in ('temperature','temperature_unit','humidity','wind_speed','wind_speed_unit') if k in attrs}
                return self.js(200,{'states':out,'time':time.time(),'charge_limits':charge_limits(items),'garage_enabled':GARAGE_ENABLED,'ev_diagnostics':ev_diagnostics(items)})
            except Exception as e: return self.error(e)
        if path=='/api/history':
            try:
                hours=int(parse_qs(urlsplit(self.path).query).get('hours',['24'])[0])
                if hours not in (6,24): return self.js(400,{'error':'Periodo no permitido'})
                return self.js(200,history(hours))
            except Exception as e: return self.error(e)
        if path=='/api/forecast':
            try: return self.js(200,{'forecast':forecast()})
            except Exception as e: return self.error(e)
        if path.startswith('/api/camera-stream/'):
            return self.camera_stream(path.rsplit('/',1)[1])
        if path.startswith('/api/camera/'):
            entity=path.rsplit('/',1)[1]
            if entity not in CAMERAS: return self.js(404,{'error':'Cámara no autorizada'})
            try:
                raw,mime=upstream('camera_proxy/'+entity)
                if mime not in ('image/jpeg','image/png','image/webp'): return self.js(502,{'error':'Imagen no disponible'})
                return self.send(200,raw,mime)
            except Exception as e: return self.error(e)
        return self.js(404,{'error':'Ruta no encontrada'})
    def do_POST(self):
        if not self.allowed(): return self.js(403,{'error':'Solo Ingress'})
        path=urlsplit(self.path).path
        if path.startswith(extension_bridge.API_PREFIX):
            if not secrets.compare_digest(self.headers.get('X-Panel-Nonce',''),NONCE):return self.js(403,{'error':'Sesión del panel no válida'})
            try:
                n=int(self.headers.get('Content-Length','0'))
                if not 0<n<=4096:return self.js(400,{'error':'Solicitud no válida'})
                status,data,mime=extension_bridge.forward(path,'POST',self.rfile.read(n),self.headers.get('X-Extension-Session',''))
                return self.send(status,data,mime)
            except (TypeError,ValueError):return self.js(400,{'error':'Solicitud no válida'})
        if path not in ('/api/control','/api/planos/provision'): return self.js(404,{'error':'Ruta no encontrada'})
        if not secrets.compare_digest(self.headers.get('X-Panel-Nonce',''),NONCE): return self.js(403,{'error':'Sesión del panel no válida'})
        if path=='/api/planos/provision':
            try:
                n=int(self.headers.get('Content-Length','0'))
                if not 0<n<=128 or json.loads(self.rfile.read(n))!={'confirm':True}:return self.js(400,{'error':'Confirmación requerida'})
                with planos.LOCK,planos.connection(TOKEN) as call:return self.js(200,planos.provision(call,True))
            except Exception as e:return self.error(e)
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=1024: raise ValueError()
            data=json.loads(self.rfile.read(n)); entity=data['entity']; action=data['action']
            if entity==CURRENT and action=='set_value':
                control_current(data.get('value'))
                return self.js(200,{'ok':True})
            if entity==CFG['garage'] and action=='pulse':
                garage_pulse()
                return self.js(200,{'ok':True})
            domain,actions=CONTROLS[entity]
            if action not in actions: raise ValueError()
            if entity==CFG['ev']['pause'] and action=='turn_off':
                if read_state(CFG['ev']['connected'])['state']!='on': raise ValueError()

        except (ValueError,TypeError,KeyError): return self.js(400,{'error':'Acción no permitida o límites/estado no válidos'})
        except Exception as e: return self.error(e)
        try:
            upstream('services/'+domain+'/'+action,{'entity_id':entity})
            return self.js(200,{'ok':True})
        except Exception as e: return self.error(e)
if __name__=='__main__':
    print('Erebor Smart Home: servidor Ingress en puerto 8099',flush=True)
    ThreadingHTTPServer(('0.0.0.0',8099),Handler).serve_forever()
