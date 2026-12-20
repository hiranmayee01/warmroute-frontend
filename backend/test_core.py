import unittest
import tempfile
from pathlib import Path
from core import fresh, plan_for, update_workspace, ApiError, optimize, capacities, validate
from local_server import SQLiteStore

class AllocationTests(unittest.TestCase):
    def test_demo_matches_presentation(self):
        sample=fresh()
        result=plan_for(sample['inventory'],sample['requests'])
        self.assertEqual(result['selectedIds'],['family-b','family-c'])
        self.assertEqual(result['fifoIds'],['family-a'])
        best=result['recommendations'][0]
        self.assertEqual((best['itemId'],best['gain'],best['complete']),('item-sweater-large',1,3))
        self.assertEqual(next(r['gain'] for r in result['recommendations'] if r['itemId']=='item-blanket'),0)
    def test_priority_changes_plan(self):
        sample=fresh()
        sample['requests'][0]['priority']=True
        result=plan_for(sample['inventory'],sample['requests'])
        self.assertEqual(result['selectedIds'],['family-a'])
        self.assertEqual(result['priorityComplete'],1)
    def test_receive_pack_and_history(self):
        sample=fresh()
        received=update_workspace(sample,{'version':0,'itemId':'item-sweater-large','quantity':1},'receive')
        result=plan_for(received['inventory'],received['requests'])
        self.assertEqual(result['complete'],3)
        packed=update_workspace(received,{'version':1,'requestIds':result['selectedIds']},'pack')
        self.assertEqual(len(packed['packed']),3)
        self.assertEqual([r['id'] for r in packed['requests']],['family-a'])
        self.assertEqual(sum(i['quantity'] for i in packed['inventory']),0)
        with self.assertRaises(ApiError) as error:
            update_workspace(packed,{'version':1,'requestIds':result['selectedIds']},'pack')
        self.assertEqual(error.exception.status,409)
    def test_invalid_and_empty(self):
        sample=fresh('empty')
        self.assertEqual(plan_for([],[])['complete'],0)
        with self.assertRaises(ApiError):
            validate([{'id':'x','name':'Blanket','size':'All','quantity':-1}],[])
        with self.assertRaises(ApiError):
            validate([],fresh()['requests'])
    def test_tie_and_size_match(self):
        sample=fresh()
        b,c=sample['requests'][1:3]
        r1={'id':'first','label':'First','priority':False,'items':b['items']}
        r2={'id':'second','label':'Second','priority':False,'items':b['items']}
        self.assertEqual(optimize([r1,r2],capacities(sample['inventory']))[0],['first'])
        self.assertEqual(optimize([sample['requests'][3]],capacities(sample['inventory']))[0],[])
        self.assertEqual(optimize([b,c],capacities(sample['inventory']))[0],['family-b','family-c'])
    def test_storage_isolation_and_conflict(self):
        with tempfile.TemporaryDirectory() as folder:
            db=SQLiteStore(Path(folder)/'test.sqlite3')
            first=db.get_or_create('first')
            next_state=update_workspace(first,{'version':0,'mode':'empty'},'reset')
            db.save('first',0,next_state)
            self.assertEqual(db.get_or_create('first')['inventory'],[])
            self.assertEqual(len(db.get_or_create('second')['inventory']),4)
            with self.assertRaises(ApiError) as error:
                db.save('first',0,next_state)
            self.assertEqual(error.exception.status,409)

if __name__ == '__main__':
    unittest.main()
