"""Exercise the built application through real HTTP in a disposable workspace."""
import argparse
import json
import secrets
import urllib.request

parser = argparse.ArgumentParser()
parser.add_argument('url')
parser.add_argument('--storage', choices=['sqlite', 'dynamodb'], required=True)
args = parser.parse_args()
url = args.url.rstrip('/')
token = secrets.token_hex(32)

def request(path, method='GET', body=None):
    req = urllib.request.Request(url + path, method=method,
          data=json.dumps(body).encode() if body is not None else None,
          headers={'X-Workspace-Key': token, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as response:
        return json.load(response)

with urllib.request.urlopen(url+'/', timeout=30) as response:
    assert b'WarmRoute' in response.read()
health = request('/api/health')
assert health['storage'] == args.storage, health
initial = request('/api/workspace')
assert initial['plan']['selectedIds'] == ['family-b', 'family-c']
assert initial['plan']['fifoIds'] == ['family-a']
received = request('/api/receive', 'POST', {
    'version': initial['version'], 'itemId':'item-sweater-large', 'quantity':1})
assert received['plan']['complete'] == 3
packed = request('/api/pack', 'POST', {'version':received['version'],
                 'requestIds': received['plan']['selectedIds']})
assert len(packed['packed']) == 3
assert sum(item['quantity'] for item in packed['inventory']) == 0
assert request('/api/workspace') == packed
print(f"WarmRoute HTTP smoke test passed on {args.storage}: sample, donation, packing, persisted state.")
