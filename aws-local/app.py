"""AWS Chalice local-mode routes for the WarmRoute serverless application."""
import json
import os
from pathlib import Path
import sys
from chalice import Chalice, Response

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'backend'))
from core import ApiError, handle
from local_server import SQLiteStore

app = Chalice(app_name='warmroute-local')
store = SQLiteStore(Path(os.environ.get('WARMROUTE_DB', str(ROOT / 'backend' / 'workspace.sqlite3'))))

def api(path):
    request = app.current_request
    try:
        raw = request.raw_body or b''
        if len(raw) > 180000:
            raise ApiError(413, 'Request too large.')
        body = json.loads(raw) if raw else {}
        status, result = handle(request.method, path, {k.lower(): v for k, v in request.headers.items()}, body, store)
    except (ValueError, UnicodeError):
        status, result = 400, {'error': 'Invalid JSON.'}
    except ApiError as error:
        status, result = error.status, {'error': str(error)}
    except Exception as error:
        app.log.error(type(error).__name__)
        status, result = 500, {'error': 'The server could not finish your request.'}
    if path == '/api/health' and status == 200:
        result.update({'framework': 'aws-chalice', 'mode': 'local'})
    return Response(body=json.dumps(result), status_code=status,
                    headers={'Content-Type': 'application/json', 'Cache-Control': 'no-store'})

@app.route('/api/health')
def health():
    return api('/api/health')

@app.route('/api/workspace', methods=['GET', 'PUT'])
def workspace():
    return api('/api/workspace')

@app.route('/api/receive', methods=['POST'])
def receive():
    return api('/api/receive')

@app.route('/api/pack', methods=['POST'])
def pack():
    return api('/api/pack')

@app.route('/api/reset', methods=['POST'])
def reset():
    return api('/api/reset')

def static_asset(relative):
    root = ROOT / 'dist'
    file = (root / relative).resolve()
    if not file.is_relative_to(root.resolve()) or not file.is_file():
        return Response(body='Not found', status_code=404, headers={'Content-Type': 'text/plain'})
    suffix = file.suffix.lower()
    mime = {'.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.html': 'text/html'}.get(suffix)
    if not mime:
        return Response(body='Not found', status_code=404, headers={'Content-Type': 'text/plain'})
    return Response(body=file.read_text(encoding='utf-8'), status_code=200,
                    headers={'Content-Type': mime + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff',
                             'Cache-Control': 'no-cache'})

@app.route('/')
def index():
    return static_asset('index.html')

@app.route('/assets/{filename}')
def assets(filename):
    return static_asset('assets/' + filename)

@app.route('/favicon.svg')
def favicon():
    return static_asset('favicon.svg')

@app.route('/icons.svg')
def icons():
    return static_asset('icons.svg')
