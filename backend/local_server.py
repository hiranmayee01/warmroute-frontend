"""Local HTTP API with durable SQLite storage; same contract as AWS Lambda."""
import json
import os
import mimetypes
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from core import ApiError, fresh, handle

class SQLiteStore:
    name = 'sqlite'
    def __init__(self, path):
        self.path = path
        with sqlite3.connect(path) as db:
            db.execute('CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, version INTEGER NOT NULL, state TEXT NOT NULL)')
    def get_or_create(self,key):
        with sqlite3.connect(self.path,timeout=10) as db:
            initial = fresh()
            db.execute('INSERT OR IGNORE INTO workspaces VALUES (?,?,?)',(key,0,json.dumps(initial)))
            row = db.execute('SELECT state FROM workspaces WHERE id=?',(key,)).fetchone()
            return json.loads(row[0])
    def save(self,key,previous,state):
        with sqlite3.connect(self.path,timeout=10) as db:
            changed = db.execute('UPDATE workspaces SET version=?, state=? WHERE id=? AND version=?',
                                 (state['version'],json.dumps(state),key,previous)).rowcount
            if changed != 1:
                raise ApiError(409,'Workspace changed. Refresh to see the latest records.')

class Handler(BaseHTTPRequestHandler):
    def dispatch(self):
        if not self.path.startswith('/api/'):
            return self.serve_site()
        try:
            length=int(self.headers.get('Content-Length',0))
            if length>180000:
                raise ApiError(413,'Request too large.')
            body=json.loads(self.rfile.read(length)) if length else {}
            status,result=handle(self.command,self.path.split('?')[0],{k.lower():v for k,v in self.headers.items()},body,self.server.store)
        except (ValueError,UnicodeError):
            status,result=400,{'error':'Invalid JSON.'}
        except ApiError as error:
            status,result=error.status,{'error':str(error)}
        except Exception as error:
            print(type(error).__name__,flush=True)
            status,result=500,{'error':'The server could not finish your request.'}
        payload=json.dumps(result).encode()
        self.send_response(status)
        self.send_header('Content-Type','application/json')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)
    def serve_site(self):
        root=Path(__file__).resolve().parent.parent/'dist'
        path=self.path.split('?')[0]
        selected=(root/('index.html' if path=='/' else path.lstrip('/'))).resolve()
        if self.command not in ('GET','HEAD') or not selected.is_relative_to(root.resolve()) or not selected.is_file():
            self.send_error(404,'Frontend file not found. Run npm run build if dist is missing.')
            return
        payload=selected.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type',mimetypes.guess_type(selected.name)[0] or 'application/octet-stream')
        self.send_header('Content-Length',str(len(payload)))
        self.send_header('Cache-Control','no-cache')
        self.end_headers()
        if self.command!='HEAD':
            self.wfile.write(payload)
    do_HEAD=dispatch
    do_GET=dispatch
    do_PUT=dispatch
    do_POST=dispatch

if __name__=='__main__':
    path=Path(os.environ.get('WARMROUTE_DB',str(Path(__file__).parent/'workspace.sqlite3')))
    server=ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('WARMROUTE_PORT','8765'))),Handler)
    server.store=SQLiteStore(path)
    print(f'WarmRoute is running at http://127.0.0.1:{server.server_port}',flush=True)
    server.serve_forever()
