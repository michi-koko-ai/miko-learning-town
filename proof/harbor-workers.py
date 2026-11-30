"""Exercise the complete sample harness, including a fixture for model tool messages."""
import asyncio
import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace
p=Path(__file__).resolve().parents[1]/'examples'/'harbor_swarm.py'
spec=importlib.util.spec_from_file_location('harbor_example',p)
example=importlib.util.module_from_spec(spec)
spec.loader.exec_module(example)

class ModelFixture:
    def __init__(self, wrong_scope=False):
        self.responses=self
        self.calls=[]
        self.wrong_scope=wrong_scope

    async def create(self,**args):
        self.calls.append(args)
        if 'previous_response_id' in args:
            output=args['input'][0]
            assert args['tool_choice']=='none' and output['type']=='function_call_output'
            assert json.loads(output['output'])['source'].startswith('town-board/')
            return SimpleNamespace(output=[])
        pier=args['tools'][0]['parameters']['properties']['pier']['enum'][0]
        call=SimpleNamespace(type='function_call',name='read_notice',arguments=json.dumps({'pier':'wrong' if self.wrong_scope else pier}),call_id=pier)
        return SimpleNamespace(id=pier,output=[call])

async def main():
    solo=await example.dispatch('solo',False,5)
    team=await example.dispatch('swarm',False,5)
    assert team['bulletin']==solo['bulletin'] and len(team['bulletin'])==3
    client=ModelFixture()
    mapped=await example.dispatch('swarm',False,5,client,'fixture')
    assert mapped['bulletin']==team['bulletin'] and len(client.calls)==6
    for run,error in [(example.dispatch('swarm',True,5),LookupError),(example.dispatch('swarm',False,0.00001),asyncio.TimeoutError),
                      (example.dispatch('swarm',False,5,ModelFixture(True),'fixture'),ValueError)]:
        try: await run
        except error: pass
        else: raise AssertionError('Expected a failed contract')
    print('PASS deterministic solo/parallel equivalence, missing notice, timeout, scoped model tool call, six-message API fixture and rejected out-of-scope pier.')
asyncio.run(main())
