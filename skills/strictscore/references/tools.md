# Tool reference · StrictScore 1.4.0

All 16 tools read data. Supply JSON arguments to the named tool or to `node scripts/strictscore.mjs call NAME 'JSON'` from the skill directory. Use `list` for exact online schemas. Discovery, `get_market_health` and `get_quantum_readiness` need no key. Other tools require a Pro assistant key or an Enterprise key.

## `get_access_info`

Check connection, account plan, REST eligibility, version and account-wide MCP quotas without returning personal details.

`{}`

## `get_pillar_evidence`

Read the six published ratings on the 0–100 scale with weights, dated English rationales and direct source links.

- `slug` required, string (1 to 100 characters)

`{"slug":"bitcoin"}`

## `get_price_scenarios`

Separate dated USD prices at 12 months from the modeled cycle high and their distinct probabilities.

- `slug` required, string (1 to 100 characters)

`{"slug":"bitcoin"}`

## `get_quantum_readiness`

Check post-quantum evidence for one slug or list dated assessments by stage.

- `slug` optional, string (1 to 100 characters)
- `stage` optional, native | optional | partial | test | plan | indirect

`{"slug":"starknet"}`

## `explain_market_change`

Explain a change in market health by weighted component.

- `date` optional, string

`{}`

## `search_coins`

Finds StrictScore-covered crypto assets by name or ticker and returns each match with its slug, STRICT score, market data and page URL, largest market cap first.

- `query` required, string (1 to 64 characters)
- `limit` optional, integer (1 to 20), default 10

`{"query":"BTC","limit":3}`

## `get_rankings`

Lists assets ranked by STRICT score (default), market cap, price, 24h change, volume, upside or name, optionally filtered by sector and score range, one page at a time.

- `sector` optional, string
- `minScore` optional, number (0 to 100)
- `maxScore` optional, number (0 to 100)
- `sortBy` optional, rank | marketCap | strictScore | price | priceChange24h | volume24h | name | maxUpside, default strictScore
- `sortOrder` optional, asc | desc, default desc
- `page` optional, integer (1 or more), default 1
- `limit` optional, integer (1 to 50), default 20

`{"limit":2}`

## `get_coin_analysis`

Returns the full StrictScore analysis of one asset with the STRICT score and six pillar ratings, risk score and factors, upside and probability, hype narratives, overview, thesis, strengths, risks, catalysts, price scenarios, last analyzed date and the page URL.

- `slug` required, string (1 or more characters)
- `locale` optional, en | fr | de | es | pt | ko | ja | id | tr | vi, default en

`{"slug":"bitcoin","locale":"fr"}`

## `compare_coins`

Returns the full StrictScore analyses of up to 5 assets in one call, in request order, plus a structured comparison matrix (leader by STRICT score, lowest risk, highest upside, and per-pillar deltas), with null for a slug that has no analysis.

- `slugs` required, list of string (1 to 5)
- `locale` optional, en | fr | de | es | pt | ko | ja | id | tr | vi, default en

`{"slugs":["bitcoin","ethereum"]}`

## `list_sectors`

Returns the sector names StrictScore uses.

`{}`

## `get_market_movers`

Returns the 10 biggest 24h gainers and 10 biggest 24h losers among StrictScore-covered assets, with scores and page URLs.

`{}`

## `get_market_health`

Returns the StrictScore Market Health Score (0-100), danger index, regime label (capitulation, risk_off, neutral, risk_on, froth), the five component scores, a one-line verdict, the snapshot time and degraded-data flags.

`{}`

## `get_daily_pick`

Returns the StrictScore daily pick (the asset selected for a date among those at or above the STRICT floor of 60) with its selection reasons, price at selection, latest price and performance since the pick.

- `date` optional, string

`{}`

## `get_track_record`

Returns the append-only StrictScore prediction ledger summary, probability calibration buckets, bear-breach rates, and optional revision timeline for one asset slug.

- `slug` optional, string (1 or more characters)

`{"slug":"bitcoin"}`

## `get_coin_news`

Returns recent curated news headlines and protocol updates linked to a single covered crypto asset from StrictScore's verified news index.

- `slug` required, string (1 or more characters)
- `days` optional, integer (1 to 90), default 30
- `limit` optional, integer (1 to 50), default 10

`{"slug":"bitcoin","days":30,"limit":2}`

## `get_market_history`

Returns trailing daily global market snapshots (Market Health Score, danger index, regime label, BTC/ETH dominance, Fear & Greed, breadth, altseason index) plus period deltas.

- `days` optional, integer (1 to 365), default 30

`{"days":7}`

## Public resources and prompts

Read `strictscore://guide`, `strictscore://methodology` or `strictscore://access`. Templates `research_brief`, `compare_fundamentals`, `scenario_review` and `quantum_review` accept `{"asset":"Bitcoin"}`. For comparisons, separate names with commas. A prompt is a template. Only a tool call reads research.
