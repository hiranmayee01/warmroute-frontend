"""WarmRoute's validated, deterministic allocation and workspace operations."""
import copy
import re

MAX_REQUESTS = 12
MAX_ITEMS = 60
MAX_QUANTITY = 10000
MAX_HISTORY = 200

class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status

def require(condition, message):
    if not condition:
        raise ApiError(400, message)

def valid_text(value, limit=80):
    return isinstance(value, str) and 0 < len(value.strip()) <= limit and value == value.strip()

def quantity(value, minimum):
    return type(value) is int and minimum <= value <= MAX_QUANTITY

def validate(inventory, requests):
    require(isinstance(inventory, list) and len(inventory) <= MAX_ITEMS, 'Use at most 60 inventory entries.')
    require(isinstance(requests, list) and len(requests) <= MAX_REQUESTS, 'Use at most 12 pending requests.')
    ids, kinds, labels, request_ids = set(), set(), set(), set()
    for item in inventory:
        require(isinstance(item, dict) and set(item) == {'id', 'name', 'size', 'quantity'}, 'Invalid inventory entry.')
        require(valid_text(item['id']) and item['id'] not in ids, 'Inventory IDs must be unique.')
        require(valid_text(item['name']) and valid_text(item['size'], 40), 'Enter a valid item name and size.')
        require(quantity(item['quantity'], 0), 'Stock must be a whole number between 0 and 10,000.')
        kind = (item['name'].casefold(), item['size'].casefold())
        require(kind not in kinds, 'Each item and size combination must be unique.')
        ids.add(item['id'])
        kinds.add(kind)
    for request in requests:
        require(isinstance(request, dict) and set(request) == {'id', 'label', 'priority', 'items'}, 'Invalid family request.')
        require(valid_text(request['id']) and request['id'] not in request_ids, 'Request IDs must be unique.')
        require(valid_text(request['label']) and request['label'].casefold() not in labels, 'Use unique anonymous family labels.')
        require(type(request['priority']) is bool, 'Invalid priority flag.')
        require(isinstance(request['items'], list) and 0 < len(request['items']) <= MAX_ITEMS, 'Each request needs at least one item.')
        used = set()
        for needed in request['items']:
            require(isinstance(needed, dict) and set(needed) == {'itemId', 'quantity'}, 'Invalid requested item.')
            require(isinstance(needed['itemId'], str) and needed['itemId'] in ids and needed['itemId'] not in used,
                    'Each request item must refer to a distinct inventory entry.')
            require(quantity(needed['quantity'], 1), 'Requested quantities must be whole numbers from 1 to 10,000.')
            used.add(needed['itemId'])
        labels.add(request['label'].casefold())
        request_ids.add(request['id'])

def fresh(mode='demo'):
    inventory = [
        {'id':'item-blanket', 'name':'Blanket', 'size':'All sizes', 'quantity':3},
        {'id':'item-sweater-medium', 'name':'Sweater', 'size':'Medium', 'quantity':1},
        {'id':'item-sweater-child', 'name':'Sweater', 'size':'Child', 'quantity':1},
        {'id':'item-sweater-large', 'name':'Sweater', 'size':'Large', 'quantity':0},
    ]
    requests = []
    for suffix, sizes in [('a',['medium','child']), ('b',['medium']), ('c',['child']), ('d',['large'])]:
        requests.append({'id':f'family-{suffix}', 'label':f'Family {suffix.upper()}', 'priority':False,
                         'items':[{'itemId':'item-blanket','quantity':1}] +
                         [{'itemId':f'item-sweater-{size}','quantity':1} for size in sizes]})
    return {'version':0, 'mode':mode, 'inventory':inventory if mode=='demo' else [],
            'requests':requests if mode=='demo' else [], 'packed':[]}

def capacities(inventory):
    return {item['id']:item['quantity'] for item in inventory}

def fits(request, stock):
    return all(stock[need['itemId']] >= need['quantity'] for need in request['items'])

def consume(request, stock, direction=-1):
    for need in request['items']:
        stock[need['itemId']] += direction * need['quantity']

def optimize(requests, initial_stock):
    """Exact search. Protect priority kits first, then maximize complete kits.
    Prefer earlier requests when both scores tie."""
    stock = initial_stock.copy()
    best_score = (-1, -1)
    best_ids = []
    selected = []
    suffix_priority = [0] * (len(requests) + 1)
    for index in range(len(requests)-1,-1,-1):
        suffix_priority[index] = suffix_priority[index+1] + int(requests[index]['priority'])
    def search(index, priority_count):
        nonlocal best_score, best_ids
        upper_bound = (priority_count + suffix_priority[index], len(selected) + len(requests) - index)
        # Include-first traversal already visited earlier-request ties.
        if upper_bound <= best_score:
            return
        if index == len(requests):
            score = (priority_count, len(selected))
            if score > best_score:
                best_score, best_ids = score, selected.copy()
            return
        request = requests[index]
        if fits(request, stock):
            consume(request, stock)
            selected.append(request['id'])
            search(index+1, priority_count+int(request['priority']))
            selected.pop()
            consume(request, stock, 1)
        search(index+1, priority_count)
    search(0, 0)
    return best_ids, best_score

def plan_for(inventory, requests):
    """Calculate allocation, FIFO comparison, and one-unit counterfactuals."""
    stock = capacities(inventory)
    selected, score = optimize(requests, stock)
    remaining = stock.copy()
    fifo_stock = stock.copy()
    fifo = []
    for request in requests:
        if request['id'] in selected:
            consume(request, remaining)
        if fits(request, fifo_stock):
            consume(request, fifo_stock)
            fifo.append(request['id'])
    needed_ids = {need['itemId'] for request in requests for need in request['items']}
    recommendations = []
    for item in inventory:
        if item['id'] not in needed_ids or item['quantity'] >= MAX_QUANTITY:
            continue
        augmented = stock.copy()
        augmented[item['id']] += 1
        new_ids, new_score = optimize(requests, augmented)
        recommendations.append({
            'itemId':item['id'], 'complete':new_score[1], 'priorityComplete':new_score[0],
            'gain':new_score[1]-score[1], 'priorityGain':new_score[0]-score[0],
            'selectedIds':new_ids,
        })
    recommendations.sort(key=lambda rec: (-rec['priorityGain'], -rec['gain'], rec['itemId']))
    waiting = [
        {'requestId':request['id'],
         'missing':[{'itemId':need['itemId'], 'quantity':max(0,need['quantity']-remaining[need['itemId']])}
                    for need in request['items'] if need['quantity']>remaining[need['itemId']]]}
        for request in requests if request['id'] not in selected
    ]
    return {'selectedIds':selected,'complete':score[1],'priorityComplete':score[0],
            'fifoIds':fifo,'remaining':remaining,'recommendations':recommendations,'waiting':waiting}

def response_state(state):
    return {**state, 'plan':plan_for(state['inventory'], state['requests'])}

def update_workspace(state, body, action):
    require(isinstance(body, dict), 'Send a JSON object.')
    if type(body.get('version')) is not int or body['version'] != state['version']:
        raise ApiError(409, 'Workspace changed. Refresh to see the latest records.')
    updated = copy.deepcopy(state)
    if action == 'save':
        inventory, requests = body.get('inventory'), body.get('requests')
        validate(inventory, requests)
        # A requested item must retain its identity as well as its ID.
        old_by_id = {item['id']:item for item in state['inventory']}
        referenced = {need['itemId'] for request in state['requests'] for need in request['items']}
        for item in inventory:
            if item['id'] in referenced:
                previous = old_by_id[item['id']]
                require((item['name'],item['size']) == (previous['name'],previous['size']),
                        'An item used by a pending request cannot change name or size.')
        updated['inventory'], updated['requests'] = inventory, requests
    elif action == 'receive':
        amount = body.get('quantity')
        require(quantity(amount,1), 'Enter a positive whole quantity.')
        item = next((item for item in updated['inventory'] if item['id']==body.get('itemId')),None)
        require(item is not None, 'Inventory item does not exist.')
        require(item['quantity']+amount<=MAX_QUANTITY,'Stock cannot exceed 10,000.')
        item['quantity'] += amount
    elif action == 'pack':
        selected, _ = optimize(state['requests'], capacities(state['inventory']))
        proposed_ids = body.get('requestIds')
        require(isinstance(proposed_ids,list) and len(proposed_ids)>0 and
                all(isinstance(i,str) for i in proposed_ids) and len(set(proposed_ids))==len(proposed_ids),
                'Select one or more distinct requests.')
        require(all(i in selected for i in proposed_ids), 'Only suggested feasible kits can be confirmed. Recalculate first.')
        require(len(updated['packed'])+len(proposed_ids)<=MAX_HISTORY,'Packing history is full. Export records and start another workspace.')
        from datetime import datetime, timezone
        packed_at = datetime.now(timezone.utc).isoformat()
        stock_by_id = {item['id']:item for item in updated['inventory']}
        for request in updated['requests']:
            if request['id'] not in proposed_ids:
                continue
            items = []
            for need in request['items']:
                stock = stock_by_id[need['itemId']]
                require(stock['quantity']>=need['quantity'],'Stock no longer covers this kit.')
                stock['quantity'] -= need['quantity']
                items.append({'name':stock['name'],'size':stock['size'],'quantity':need['quantity']})
            updated['packed'].append({'id':request['id'],'label':request['label'],'priority':request['priority'],
                                      'items':items,'packedAt':packed_at})
        updated['requests']=[r for r in updated['requests'] if r['id'] not in proposed_ids]
    elif action == 'reset':
        require(body.get('mode') in ('demo','empty'),'Choose demo or empty.')
        updated = fresh(body['mode'])
    else:
        raise ApiError(404,'Unknown action.')
    updated['version']=state['version']+1
    import json
    require(len(json.dumps(updated).encode())<280000, 'Workspace is too large. Export the history and start a new workspace.')
    return updated

def workspace_id(token):
    import hashlib
    require(isinstance(token,str) and re.fullmatch(r'[0-9a-f]{64}',token) is not None,
            'A valid workspace key is required.')
    return hashlib.sha256(token.encode()).hexdigest()

def handle(method, path, headers, body, store):
    if method == 'GET' and path == '/api/health':
        return 200, {'status':'ok','engine':'exact-priority-v1','storage':store.name}
    if path not in {'/api/workspace','/api/receive','/api/pack','/api/reset'}:
        raise ApiError(404,'Endpoint not found.')
    if (method,path) not in {('GET','/api/workspace'),('PUT','/api/workspace'),('POST','/api/receive'),
                            ('POST','/api/pack'),('POST','/api/reset')}:
        raise ApiError(405,'Method not allowed.')
    key = workspace_id(headers.get('x-workspace-key'))
    state = store.get_or_create(key)
    if method == 'GET':
        return 200,response_state(state)
    action = 'save' if path=='/api/workspace' else path.rsplit('/',1)[-1]
    updated = update_workspace(state,body,action)
    store.save(key,state['version'],updated)
    return 200,response_state(updated)
