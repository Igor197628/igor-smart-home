import json, os, re, secrets, time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit, parse_qs, urlencode
from datetime import datetime, timezone, timedelta
import math
BASE=Path(__file__).parent
CONFIG_FILE=Path('/config/devices.json')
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
ALLOWED={CFG['weather']}|set(CFG['energy'].values())|set(CFG['ev'].values())|{CFG['garage']}|set(CONTROLS)|CAMERAS|{x['id'] for key in ('media','nas') for x in CFG[key]}
# Optional read-only sensors; never added to the control allowlist.
OPTIONAL_FIELDS={'vehicle':('soc','range','target','end'),'solar_forecast':('today','tomorrow','remaining','power_now')}
for section,fields in OPTIONAL_FIELDS.items():
    values=CFG.get(section,{})
    if isinstance(values,dict):
        ALLOWED.update(v for k,v in values.items() if k in fields and isinstance(v,str) and re.fullmatch(r'sensor\.[a-z0-9_]+',v))
def vehicle_aliases(items):
    """Expose only a unique vehicle SOC plus its matching read-only siblings.
    A configured vehicle.soc takes precedence. No personal identifiers leave the local panel.
    """
    vehicle=CFG.get('vehicle',{})
    if isinstance(vehicle,dict) and vehicle.get('soc'):
        return {}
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
    if len(matches)!=1:
        return {}
    base=matches[0]
    out={}
    for key,suf in [('soc',suffix),('range','_range_electric'),('target','_max_state_of_charge'),('end','_end_of_charge')]:
        item=by_id.get(base+suf)
        if item:
            out['sensor.igor_vehicle_'+key]={'state':item['state'],'unit':item.get('attributes',{}).get('unit_of_measurement',''),'updated':item.get('last_updated')}
    return out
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
    def do_GET(self):
        if not self.allowed(): return self.js(403,{'error':'Solo Ingress'})
        path=urlsplit(self.path).path
        static={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/style.css':'style.css','/seasons.png':'seasons.png','/festivals.png':'festivals.png'}
        if path in static:
            ext=static[path].split('.')[-1]
            return self.send(200,(BASE/'web'/static[path]).read_bytes(),{'html':'text/html; charset=utf-8','js':'application/javascript','css':'text/css','png':'image/png'}[ext])
        if path=='/api/config': return self.js(200,{'devices':CFG,'nonce':NONCE})
        if path=='/api/states':
            try:
                raw,_=upstream('states')
                items=json.loads(raw)
                out={s['entity_id']:{'state':s['state'],'unit':s.get('attributes',{}).get('unit_of_measurement',''),'updated':s.get('last_updated')} for s in items if s['entity_id'] in ALLOWED}
                out.update(vehicle_aliases(items))
                for item in items:
                    if item['entity_id']==CFG['weather']:
                        attrs=item.get('attributes',{})
                        out[CFG['weather']]['weather']={k:attrs[k] for k in ('temperature','temperature_unit','humidity','wind_speed','wind_speed_unit') if k in attrs}
                return self.js(200,{'states':out,'time':time.time()})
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
        if urlsplit(self.path).path!='/api/control': return self.js(404,{'error':'Ruta no encontrada'})
        if not secrets.compare_digest(self.headers.get('X-Panel-Nonce',''),NONCE): return self.js(403,{'error':'Sesión del panel no válida'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=1024: raise ValueError()
            data=json.loads(self.rfile.read(n)); entity=data['entity']; action=data['action']
            domain,actions=CONTROLS[entity]
            if action not in actions: raise ValueError()
        except (ValueError,TypeError,KeyError): return self.js(400,{'error':'Acción no permitida'})
        try:
            upstream('services/'+domain+'/'+action,{'entity_id':entity})
            return self.js(200,{'ok':True})
        except Exception as e: return self.error(e)
if __name__=='__main__':
    print('Igor Smart Home: servidor Ingress en puerto 8099',flush=True)
    ThreadingHTTPServer(('0.0.0.0',8099),Handler).serve_forever()
