"""API Gateway HTTP API adapter for the Lambda deployment."""
import json
import os
import base64
import mimetypes
from pathlib import Path
from core import ApiError, fresh, handle
from decimal import Decimal
import boto3
from botocore.exceptions import ClientError

def decode_state(value):
    if isinstance(value,Decimal):
        return int(value)
    if isinstance(value,dict):
        return {k:decode_state(v) for k,v in value.items()}
    if isinstance(value,list):
        return [decode_state(v) for v in value]
    return value

class DynamoStore:
    name='dynamodb'
    def __init__(self):
        self.table=boto3.resource('dynamodb').Table(os.environ['TABLE_NAME'])
    def get_or_create(self,key):
        record=self.table.get_item(Key={'workspaceId':key},ConsistentRead=True).get('Item')
        if record:
            return decode_state(record['state'])
        state=fresh()
        try:
            self.table.put_item(Item={'workspaceId':key,'version':0,'state':state},ConditionExpression='attribute_not_exists(workspaceId)')
        except ClientError as error:
            if error.response['Error']['Code']!='ConditionalCheckFailedException':
                raise
            record=self.table.get_item(Key={'workspaceId':key},ConsistentRead=True)['Item']
            return decode_state(record['state'])
        return state
    def save(self,key,previous,state):
        try:
            self.table.put_item(Item={'workspaceId':key,'version':state['version'],'state':state},
                                ConditionExpression='#v = :previous',
                                ExpressionAttributeNames={'#v':'version'},
                                ExpressionAttributeValues={':previous':previous})
        except ClientError as error:
            if error.response['Error']['Code']=='ConditionalCheckFailedException':
                raise ApiError(409,'Workspace changed. Refresh to see the latest records.') from error
            raise

def serve_site(method,path):
    if method not in ('GET','HEAD'):
        return {'statusCode':405,'headers':{'Content-Type':'text/plain'},'body':'Method not allowed'}
    root=Path(__file__).parent/'site'
    relative='index.html' if path=='/' else path.lstrip('/')
    selected=(root/relative).resolve()
    if not selected.is_relative_to(root.resolve()) or not selected.is_file():
        return {'statusCode':404,'headers':{'Content-Type':'text/plain'},'body':'Not found'}
    content_type=mimetypes.guess_type(selected.name)[0] or 'application/octet-stream'
    headers={'Content-Type':content_type,'X-Content-Type-Options':'nosniff',
             'Cache-Control':'public,max-age=31536000,immutable' if relative.startswith('assets/') else 'no-cache'}
    if method=='HEAD':
        return {'statusCode':200,'headers':headers,'body':''}
    return {'statusCode':200,'headers':headers,'isBase64Encoded':True,
            'body':base64.b64encode(selected.read_bytes()).decode()}

def lambda_handler(event,context):
    try:
        method=event['requestContext']['http']['method']
        path=event['rawPath']
        if not path.startswith('/api/'):
            return serve_site(method,path)
        raw=event.get('body') or ''
        if event.get('isBase64Encoded'):
            raw=base64.b64decode(raw).decode()
        if len(raw)>180000:
            raise ApiError(413,'Request too large.')
        body=json.loads(raw) if raw else {}
        status,result=handle(method,path,{k.lower():v for k,v in (event.get('headers') or {}).items()},body,DynamoStore())
    except (ValueError,UnicodeError):
        status,result=400,{'error':'Invalid JSON.'}
    except ApiError as error:
        status,result=error.status,{'error':str(error)}
    except Exception as error:
        print(type(error).__name__)
        status,result=500,{'error':'The server could not finish your request.'}
    return {'statusCode':status,'headers':{'Content-Type':'application/json','Cache-Control':'no-store'},
            'body':json.dumps(result)}
