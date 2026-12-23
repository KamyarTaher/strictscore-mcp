import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { connection, run } from '../skills/strictscore/scripts/strictscore.mjs';

function fixture(access = {plan:'pro',rest:false,limits:{minute:30,day:300}}) {
  const calls = [], lines = [];
  const send = async (url, init) => {
    const { method, params, id } = JSON.parse(init.body);
    calls.push({ method, params, url, ...init, methodName: method });
    if (id === undefined) return new Response(null, {status:202});
    const results = {
      'initialize': {protocolVersion:'2025-06-18', serverInfo: {name:'strictscore'}},
      'tools/list': {tools:[{name:'get_access_info'}]},
      'tools/call': {structuredContent: access},
      'resources/read': {contents: [{text:'guide'}]},
      'prompts/get': {messages: []},
    };
    return Response.json({jsonrpc:'2.0', id, result:results[method]});
  };
  return {calls, lines, io:{send, key:'', output:{write:s=>lines.push(JSON.parse(s))}}};
}

test('the adapter forwards one message per line and never responds to notifications', async () => {
  const {calls, lines, io} = fixture();
  const messages = [{id:0,method:'initialize'}, {method:'notifications/initialized'}, {id:'a',method:'tools/list'}];
  const input = Readable.from(messages.map(x=>JSON.stringify({jsonrpc:'2.0',...x})+'\n'));
  assert.equal(await run([],{...io, input}),0);
  assert.deepEqual(lines.map(r=>r.id),[0,'a']);
  assert.equal(calls.length,3);
  assert.equal(calls[2].headers['MCP-Protocol-Version'],'2025-06-18');
  assert.equal(calls[2].headers.Authorization,undefined);
  assert.ok(calls.every(x=>x.url==='https://strictscore.com/api/mcp'&&x.redirect==='error'&&x.method==='POST'));
});

test('a keyless diagnostic only checks discovery', async () => {
  const {io,lines,calls}=fixture();
  assert.equal(await run(['check'],io),0);
  assert.deepEqual(lines[0].access,{discovery:true, publicTools:['get_market_health','get_quantum_readiness']});
  assert.deepEqual(lines[0].requirements, {
    otherMcpTools:['pro','enterprise'], rest:['enterprise'], setup:'https://strictscore.com/api-keys?tab=mcp',
  });
  assert.equal(calls.length,3);
  assert.equal(await run(['call','get_access_info'],io),2);
  assert.equal(calls.length,3);
  await run(['call','get_market_health'],io);
  assert.equal(calls.at(-1).params.name,'get_market_health');
  assert.equal(calls.at(-1).headers.Authorization,undefined);
});

test('a configured diagnostic tests an authenticated tool and prints no key', async () => {
  const {io,lines,calls}=fixture();
  assert.equal(await run(['check'],{...io,key:'fixture-only'}),0);
  assert.equal(lines[0].access.plan,'pro');
  assert.ok(!JSON.stringify(lines).includes('fixture-only'));
  assert.equal(calls.at(-1).params.name,'get_access_info');
  assert.equal(calls.at(-1).headers.Authorization,'Bearer fixture-only');
});

test('a diagnostic uses the limits returned for the account and refuses unverified access', async () => {
  const enterprise={plan:'enterprise',rest:true,limits:{minute:120,day:10000}};
  const {io,lines}=fixture(enterprise);
  assert.equal(await run(['check'],{...io,key:'fixture-only'}),0);
  assert.deepEqual(lines[0].access,enterprise);
  assert.equal(lines[0].requirements,undefined);
  for(const data of [null,{plan:'pro'}, {...enterprise,plan:'lite'},{...enterprise,plan:'pro'}, {...enterprise,limits:{minute:1,day:0}}]){
    const trial=fixture(data);
    assert.equal(await run(['check'],{...trial.io,key:'fixture-only'}),1);
    assert.match(trial.lines[0].error,/verify/);
  }
});

test('bad input and failed network calls are reported without repeating user input', async () => {
  const {io,lines,calls}=fixture();
  assert.equal(await run(['call','search_coins','{'],{...io,key:'fixture-only'}),2);
  assert.equal(calls.length,0);
  const message={jsonrpc:'2.0',id:1,method:'tools/list'};
  for(const send of [
    async()=>{throw Error('sensitive-test')},
    async()=>new Response('sensitive-test',{status:401}),
    async()=>new Response('sensitive-test',{status:403}),
    async()=>new Response('sensitive-test',{status:429,headers:{'retry-after':'12'}}),
    async()=>Response.json({jsonrpc:'2.0',id:3,result:'sensitive-test'}),
  ]){
    const answer=await connection('',send)(message);
    assert.ok(answer.error);assert.doesNotMatch(JSON.stringify(answer),/sensitive-test/);
  }
  assert.equal((await connection('',io.send)({...message,params:{text:'x'.repeat(70000)}})).error.code,-32600);
  assert.equal(calls.length,0);
  assert.equal(lines.length,1);
});

test('tools, prompts and resources receive different parameter shapes',async()=>{
  for(const [command,params] of [[['call','search_coins','{"query":"BTC"}'],{name:'search_coins',arguments:{query:'BTC'}}],[['prompt','research_brief','{"asset":"BTC"}'],{name:'research_brief',arguments:{asset:'BTC'}}],[['resource','strictscore://guide'],{uri:'strictscore://guide'}]]){
    const {io,calls}=fixture();
    assert.equal(await run(command,{...io,key:'fixture-only'}),0);
    assert.deepEqual(calls.at(-1).params,params);
  }
});
