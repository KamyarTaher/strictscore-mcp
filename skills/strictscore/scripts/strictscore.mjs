#!/usr/bin/env node
/**
 * Dependency-free stdio adapter and CLI for the public StrictScore HTTPS endpoint.
 * Inputs are JSON-RPC, one message per line. Only protocol messages go to stdout in stdio mode.
 */
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://strictscore.com/api/mcp';
const version = '1.4.0';
const protocol = '2025-11-25';
const limit = 64 * 1024;
const setup = 'https://strictscore.com/api-keys?tab=mcp';
const publicTools = ['get_market_health', 'get_quantum_readiness'];
const help = `StrictScore MCP ${version}
  node strictscore.mjs                         Run a local stdio adapter
  node strictscore.mjs list                    List live tool names and schemas
  node strictscore.mjs call NAME '{"slug":"bitcoin"}'
  node strictscore.mjs resource strictscore://guide
  node strictscore.mjs prompt research_brief '{"asset":"BTC"}'
  node strictscore.mjs check                   Verify discovery and, with a key, the connection

Discovery, ${publicTools.join(' and ')} need no key. Other tools require a Pro or Enterprise key. The REST API requires Enterprise.
For paid tools, set STRICTSCORE_API_KEY in the client environment. Create an assistant key at ${setup}.
Calls are read-only. Keep the key out of arguments, chat, logs and reports.`;

function failure(id, message, code = -32603) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}
function httpError(response) {
  switch (response.status) {
    case 401: return `Set STRICTSCORE_API_KEY to a valid Pro or Enterprise key in the client environment. See ${setup}.`;
    case 403: return 'MCP keys require an active Pro or Enterprise account. Check https://strictscore.com/pricing.';
    case 429: {
      const seconds = Number(response.headers.get('retry-after'));
      return 'StrictScore rate limit reached.' + (Number.isSafeInteger(seconds) && seconds > 0 ? ' Retry in ' + seconds + ' seconds.' : ' Retry later.');
    }
    default: return 'StrictScore returned HTTP ' + response.status + '. See https://strictscore.com/developers.';
  }
}

export function connection(key, send = fetch) {
  let negotiated = protocol;
  return async function relay(message) {
    const { id, method } = message ?? {};
    if (!message || message.jsonrpc !== '2.0' || typeof method !== 'string' || Array.isArray(message)) {
      return failure(id, 'Expected one JSON-RPC 2.0 request or notification.', -32600);
    }
    const body = JSON.stringify(message);
    if (Buffer.byteLength(body) > limit) return failure(id, 'Request exceeds 64 KiB.', -32600);
    if (method.startsWith('notifications/') && method !== 'notifications/initialized') return;
    const headers = { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };
    if (key) headers.Authorization = 'Bearer ' + key;
    if (method !== 'initialize') headers['MCP-Protocol-Version'] = negotiated;
    try {
      const response = await send(endpoint, { method: 'POST', headers, body, redirect: 'error', signal: AbortSignal.timeout(30000) });
      if (id === undefined) return;
      if (!response.ok) return failure(id, httpError(response), -32000);
      const result = await response.json();
      if (result?.id !== id || result?.jsonrpc !== '2.0' || !(result.result || result.error)) return failure(id, 'Unexpected response from StrictScore.');
      if (method === 'initialize' && typeof result.result?.protocolVersion === 'string') negotiated = result.result.protocolVersion;
      return result;
    } catch {
      if (id !== undefined) return failure(id, 'Could not complete the StrictScore request. Check connectivity and try again.');
    }
  };
}

export async function run(argv, { input = process.stdin, output = process.stdout, key = process.env.STRICTSCORE_API_KEY?.trim(), send } = {}) {
  const emit = data => output.write(JSON.stringify(data) + '\n');
  const relay = connection(key, send);
  if (!argv.length) {
    const reader = createInterface({ input, crlfDelay: Infinity, terminal: false });
    for await (const line of reader) {
      if (!line.trim()) continue;
      let message;
      try { message = JSON.parse(line); } catch { emit(failure(null, 'Invalid JSON.', -32700)); continue; }
      const answer = await relay(message);
      if (answer) emit(answer);
    }
    return 0;
  }
  const [action, name, json] = argv;
  if (action === '--help' || action === 'help') { output.write(help + '\n'); return 0; }
  if (action === '--version') { output.write(version + '\n'); return 0; }
  const commands = { list: 'tools/list', call: 'tools/call', resource: 'resources/read', prompt: 'prompts/get', check: 'initialize' };
  if (!Object.hasOwn(commands, action) || argv.length > 3 || (['list', 'check'].includes(action) && name) ||
    (action === 'resource' && json) || (!name && !['list', 'check'].includes(action))) {
    emit({ error: 'Invalid arguments. Run with --help.' }); return 2;
  }
  let args;
  try { args = JSON.parse(json ?? '{}'); } catch { emit({ error: 'Arguments must be a JSON object.' }); return 2; }
  if (!args || Array.isArray(args) || typeof args !== 'object') { emit({ error: 'Arguments must be a JSON object.' }); return 2; }
  if (action === 'call' && !key && !publicTools.includes(name)) { emit({ error: `Set STRICTSCORE_API_KEY in the environment. Create a Pro or Enterprise assistant key at ${setup}.` }); return 2; }
  let id = 0;
  const request = (method, params = {}) => relay({ jsonrpc: '2.0', id: ++id, method, params });
  const init = await request('initialize', { protocolVersion: protocol, clientInfo: { name: 'strictscore-cli', version }, capabilities: {} });
  if (init.error) { emit(init.error); return 1; }
  await relay({ jsonrpc: '2.0', method: 'notifications/initialized' });
  if (action === 'check') {
    const listing = await request('tools/list');
    if (listing.error) { emit(listing.error); return 1; }
    const status = key ? await request('tools/call', { name: 'get_access_info', arguments: {} }) : null;
    if (status?.error || status?.result?.isError) { emit(status.error || status.result.content); return 1; }
    const access = status?.result?.structuredContent;
    if (key && (!['pro', 'enterprise'].includes(access?.plan) || access.rest !== (access.plan === 'enterprise') ||
        !Number.isInteger(access.limits?.minute) || access.limits.minute < 1 ||
        !Number.isInteger(access.limits?.day) || access.limits.day < 1)) {
      emit({ error: 'StrictScore could not verify the plan and limits for this key.' });
      return 1;
    }
    emit({
      server: init.result.serverInfo, tools: listing.result.tools.length,
      access: key ? access : { discovery: true, publicTools },
      ...(!key && { requirements: { otherMcpTools: ['pro', 'enterprise'], rest: ['enterprise'], setup } }),
    });
    return 0;
  }
  const params = action === 'list' ? {} : action === 'resource' ? { uri: name } : { name, arguments: args };
  const result = await request(commands[action], params);
  emit(result.error ?? result.result.structuredContent ?? result.result);
  return result.error || result.result.isError ? 1 : 0;
}

if (process.argv[1]) {
  const { realpathSync } = await import('node:fs');
  if (import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exitCode = await run(process.argv.slice(2));
}
