# StrictScore MCP and Agent Skill

[![Bitcoin STRICT Score](https://strictscore.com/embed/badge/bitcoin.svg)](https://strictscore.com/crypto/bitcoin)
[![Ethereum STRICT Score](https://strictscore.com/embed/badge/ethereum.svg)](https://strictscore.com/crypto/ethereum)
[![Solana STRICT Score](https://strictscore.com/embed/badge/solana.svg)](https://strictscore.com/crypto/solana)

Ask how Bitcoin earned its STRICT score, which sources changed a project's risk assessment, or what a chain has actually shipped for post-quantum accounts. The hosted [StrictScore](https://strictscore.com/developers) server has 16 read-only tools, four reusable prompts and three public guides. This repository contains the Node.js stdio adapter, command line client, desktop extension and Agent Skill.

[Browse tools](skills/strictscore/references/tools.md) · [Install the skill](https://strictscore.com/strictscore-skill.zip) · [Desktop extension](https://strictscore.com/strictscore.mcpb) · [OpenAPI](https://strictscore.com/openapi.json) · [SVG badges](https://strictscore.com/developers#dev-badge) · [Methodology](https://strictscore.com/methodology)

## Access

| Access | MCP | REST |
| --- | --- | --- |
| No key | `get_market_health` and `get_quantum_readiness`, plus the list of tools, prompts and guides: 10 requests per minute and 100 tool calls per day per IP address | Read the specification |
| Pro | 30 requests per minute, 300 per day | Unavailable |
| Enterprise | 120 requests per minute, 10,000 per day | 1,000 requests per minute |

Without a key, `check` lists the two open tools, the plans that open the others and the setup URL. With a key, it verifies the plan and quotas returned by `get_access_info`. Research credits are separate from the request limits.

[Compare plans](https://strictscore.com/pricing) and create an [assistant key](https://strictscore.com/api-keys?tab=mcp). Account limits apply across keys. Protocol messages count toward the budget. Research credits are separate. The service cannot place trades, connect to a wallet or change an account.

## Connect

Use Streamable HTTP at `https://strictscore.com/api/mcp`.

To try it without a key in Claude Code, then ask "Is the crypto market healthy today?" or "Which networks have post-quantum accounts?":

```sh
claude mcp add --transport http strictscore https://strictscore.com/api/mcp
```

The other 14 tools need a bearer key. Keep the key in your client's secret store or inject `STRICTSCORE_API_KEY` into the client environment. Never paste keys into prompts, shell arguments or committed configuration.

### Codex

Add this to `~/.codex/config.toml` and restart the client with the environment variable available.

```toml
[mcp_servers.strictscore]
url = "https://strictscore.com/api/mcp"
bearer_token_env_var = "STRICTSCORE_API_KEY"
```

### Claude Code

Merge the following with your project's `.mcp.json`. Claude Code expands the environment variable at runtime.

```json
{
  "mcpServers": {
    "strictscore": {
      "type": "http",
      "url": "https://strictscore.com/api/mcp",
      "headers": { "Authorization": "Bearer ${STRICTSCORE_API_KEY}" }
    }
  }
}
```

### Gemini CLI

Install the extension directly from GitHub. `get_market_health` and `get_quantum_readiness` work immediately without an API key, and the `strictscore` Agent Skill is included.

```sh
gemini extensions install https://github.com/KamyarTaher/strictscore-mcp
```

### Desktop and local stdio clients

Download [strictscore.mcpb](https://strictscore.com/strictscore.mcpb) and open it in a compatible desktop client. The key is a sensitive setting. For a client that starts a subprocess, use Node.js 20 or newer. The local adapter has no runtime dependencies. It relays JSON-RPC to the hosted service over HTTPS.

```sh
git clone --depth 1 --branch v1.4.0 https://github.com/KamyarTaher/strictscore-mcp.git
cd strictscore-mcp
node skills/strictscore/scripts/strictscore.mjs check
```

Set the client's command to `node`, pass the absolute path to `skills/strictscore/scripts/strictscore.mjs` as its only argument, and provide the key through the environment. Without arguments the adapter reads one JSON-RPC message per line on stdin. Without a key, `check` verifies discovery, and the two open tools can be called. With a key, it calls `get_access_info` to verify the subscription and quotas.

## Agent Skill

Install with a compatible skills client or extract the [ZIP](https://strictscore.com/strictscore-skill.zip) into your skills directory so it contains `strictscore/SKILL.md` and its supporting files.

```sh
npx skills add KamyarTaher/strictscore-mcp --skill strictscore
```

Try “Use $strictscore to compare Ethereum and Starknet. Which risks are dated, which post-quantum changes are live, and what is still unknown? Cite the sources.”

## CLI examples

From the repository root, use the CLI to check schemas, fetch a prompt template, or read evidence through the same MCP endpoint.

```sh
node skills/strictscore/scripts/strictscore.mjs list
node skills/strictscore/scripts/strictscore.mjs resource strictscore://methodology
node skills/strictscore/scripts/strictscore.mjs prompt research_brief '{"asset":"BTC"}'
node skills/strictscore/scripts/strictscore.mjs call search_coins '{"query":"BTC","limit":3}'
node skills/strictscore/scripts/strictscore.mjs call get_pillar_evidence '{"slug":"bitcoin"}'
node skills/strictscore/scripts/strictscore.mjs call get_price_scenarios '{"slug":"bitcoin"}'
node skills/strictscore/scripts/strictscore.mjs call get_quantum_readiness '{"slug":"starknet"}'
```

## Embeddable SVG badges

Any public StrictScore asset exposes a live, CDN-cached SVG badge without an API key or iframe:

```markdown
[![Bitcoin STRICT Score](https://strictscore.com/embed/badge/bitcoin.svg)](https://strictscore.com/crypto/bitcoin)
```

Append `?theme=light` for light backgrounds or `?metric=full` to include the 1–10 risk rating. See [strictscore.com/developers#dev-badge](https://strictscore.com/developers#dev-badge) and [strictscore.com/widgets](https://strictscore.com/widgets).

## Interpreting a result

- Use the research date, the quote timestamp and the response date separately. Cite the report URL and its underlying sources.
- STRICT scores fundamentals from 0 to 100. Risk is separate. The original analysis returns pillar ratings out of 10. The evidence tool returns them out of 100.
- The price at month 12 and a modeled cycle high describe different events. Probabilities are provisional. A missing scenario stays unknown. [Track record](https://strictscore.com/track-record) lists the evidence available for calibration.
- A post-quantum review names the covered component. Plans, tests, optional accounts and broader deployments have different scopes.
- HTTP 401 indicates missing or invalid authorization. For 403, check the plan and key purpose. For 429, respect `Retry-After`. An updated key needs to reach the client process before reconnecting.

## Discovery and verification

[![StrictScore MCP server](https://glama.ai/mcp/servers/KamyarTaher/strictscore-mcp/badges/score.svg)](https://glama.ai/mcp/servers/KamyarTaher/strictscore-mcp)

Find the [official registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/com.strictscore%2Fstrictscore/versions/latest), browse the server tools and quality score on the [Glama MCP server listing](https://glama.ai/mcp/servers/KamyarTaher/strictscore-mcp) (or [Glama connector](https://glama.ai/mcp/connectors/com.strictscore/strictscore)), and test public discovery online with [MCP Inspector](https://glama.ai/mcp/inspector). Keep private keys in your trusted client.

Run `node --test test/*.test.mjs` offline. To reproduce the release archives, run `python3 scripts/bundle.py /path/to/new/output`. The [skill index](https://strictscore.com/.well-known/agent-skills/index.json) gives the archive digest. See the [release](https://github.com/KamyarTaher/strictscore-mcp/releases/tag/v1.4.0) for checksums.

The client and documentation are [MIT licensed](LICENSE). The hosted service, its data and brand assets remain subject to [StrictScore terms](https://strictscore.com/terms). Research only. Nothing here guarantees a return.
