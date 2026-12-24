"""Regression tests for the logo route and generic extension status; no real service."""
import json, tempfile, threading, unittest
from pathlib import Path
from unittest.mock import patch
from http.server import ThreadingHTTPServer
from urllib.request import urlopen
import extension_bridge as bridge

base=Path(__file__).parent
read_text=Path.read_text
def example(self,*args,**kwargs):
    if self==Path('/config/devices.json'):
        return read_text(base/'devices.example.json',*args,**kwargs)
    return read_text(self,*args,**kwargs)
with patch.object(Path,'read_text',example):
    import server
class TestExtension(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.f=Path(self.tmp.name)/'extension.json'
        self.patcher=patch.object(bridge,'CONFIG',self.f);self.patcher.start()
    def tearDown(self):
        self.patcher.stop();self.tmp.cleanup()
    def make_config(self):
        self.f.write_text(json.dumps({'host':'local-test-service','label':'Red','port':8098,'token':'a'*64}))
    def test_diagnostics(self):
        self.assertEqual(bridge.diagnostic(),{'status':'missing'})
        self.f.write_text('broken')
        self.assertEqual(bridge.diagnostic(),{'status':'invalid'})
        self.f.write_text('[]')
        self.assertEqual(bridge.diagnostic(),{'status':'invalid'})
        self.make_config()
        for code,state in [(200,'ready'),(403,'key_rejected'),(503,'unreachable'),(502,'incompatible')]:
            with patch.object(bridge,'forward',return_value=(code,b'test','application/json')):
                self.assertEqual(bridge.diagnostic(),{'status':state})
        with patch.object(Path,'read_text',side_effect=PermissionError()):
            self.assertEqual(bridge.diagnostic(),{'status':'unreadable'})
    def test_http_routes(self):
        class LocalHandler(server.Handler):
            def allowed(self): return True
        svc=ThreadingHTTPServer(('127.0.0.1',0),LocalHandler)
        thread=threading.Thread(target=svc.serve_forever,daemon=True);thread.start()
        try:
            root=f'http://127.0.0.1:{svc.server_port}'
            with urlopen(root+'/erebor.webp') as res:
                self.assertEqual(res.headers.get_content_type(),'image/webp')
                self.assertEqual(res.read(),(base/'web'/'erebor.webp').read_bytes())
            with urlopen(root+'/api/private-extension/status') as res:
                self.assertEqual(json.load(res),{'status':'missing'})
        finally:
            svc.shutdown();svc.server_close();thread.join()
if __name__=='__main__':unittest.main()
