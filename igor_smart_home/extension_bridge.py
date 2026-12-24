"""Optional generic local extension bridge. No vendor-specific functionality."""
import http.client, json, re
from pathlib import Path
CONFIG=Path('/config/extension.json')
ASSETS={'/private-extension-ui.js':('/ui.js','application/javascript'),
        '/private-extension-ui.css':('/ui.css','text/css')}
API_PREFIX='/api/private-extension/'
def config():
    try:
        v=json.loads(CONFIG.read_text(encoding='utf-8-sig'))
        host=v['host']; token=v['token']; label=v['label']
        if not isinstance(host,str) or not re.fullmatch(r'local-[a-z0-9-]{1,60}',host):return None
        if not isinstance(token,str) or not re.fullmatch(r'[a-f0-9]{64}',token):return None
        if not isinstance(label,str) or not re.fullmatch(r'[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ -]{1,24}',label):return None
        if type(v.get('port',8098)) is not int or v.get('port',8098)!=8098:return None
        return {'host':host,'token':token,'label':label,'port':8098}
    except (OSError,ValueError,TypeError,KeyError):return None
def descriptor():
    c=config()
    return {'label':c['label']} if c else None
def forward(path,method,body=None,session=''):
    c=config()
    if not c:return 404,b'{"error":"Extension local no configurada"}','application/json'
    if method=='GET' and path in ASSETS:
        target,mime=ASSETS[path]
    elif method=='POST' and path.startswith(API_PREFIX):
        action=path[len(API_PREFIX):]
        if not re.fullmatch(r'[a-z][a-z0-9-]{0,40}',action):return 404,b'{"error":"Ruta no permitida"}','application/json'
        target='/api/'+action;mime='application/json'
        if not isinstance(body,bytes) or not 1<=len(body)<=4096:return 400,b'{"error":"Solicitud no valida"}','application/json'
        if not isinstance(session,str) or not re.fullmatch(r'[A-Za-z0-9_-]{0,128}',session):return 400,b'{"error":"Sesion no valida"}','application/json'
    else:return 404,b'{"error":"Ruta no permitida"}','application/json'
    conn=http.client.HTTPConnection(c['host'],c['port'],timeout=30)
    headers={'X-Local-Extension-Key':c['token']}
    if method=='POST':headers.update({'Content-Type':'application/json','X-Extension-Session':session})
    try:
        conn.request(method,target,body=body,headers=headers)
        response=conn.getresponse()
        data=response.read(2*1024*1024+1)
        if len(data)>2*1024*1024:return 502,b'{"error":"Respuesta demasiado grande"}','application/json'
        actual=response.getheader('Content-Type','').split(';',1)[0].strip().lower()
        if response.status not in (200,400,401,403,404,409,429,500,502,503) or actual!=(mime if response.status==200 else 'application/json'):
            return 502,b'{"error":"Respuesta de extension incompatible"}','application/json'
        if actual=='application/json':
            parsed=json.loads(data)
            if not isinstance(parsed,dict):raise ValueError()
        return response.status,data,actual
    except (OSError,http.client.HTTPException,ValueError):
        return 503,b'{"error":"Servicio privado no disponible. Comprueba que esta iniciado y vinculado."}','application/json'
    finally:conn.close()
