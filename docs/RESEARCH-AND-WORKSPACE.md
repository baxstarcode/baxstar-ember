# Ember research and workspace plan

December 13, 2026 · Started from GitHub main `bbd457a`, Pages `850bc33c` and Worker `554f9258`. The checkout initially pointed to `108d444`. Always fetch before resuming. The November 28 voice options and Chrome installation remain part of this baseline.

## What runs now

The OPS conversation, dock commands, typed follow-ups, retries and foreground voice all go through `sendCommand`. Each requests research. The model decides when a public lookup is useful. General chat can use it at any effort. The existing weather report remains the source for local forecast questions. Background sync, Signal Log, the private Drive librarian, Caption Studio and the isolated diagnostic Voice Lab have no new tools or fees.

The Access-protected Pages relay still forwards to the bound Worker. Only the literal flag `web_research: true` opts in. The Worker selects the tools, caps and system instructions. No browser-defined tool, domain, API key, beta header or system role passes through. No new secret, deployment route, OAuth scope, subscription or provider. The production build triggers are documented in [DEPLOY](DEPLOY.md).

- **Search** uses `web_search_20260318` up to 3 times per request. **Fetch** uses `web_fetch_20260318` up to twice, with citations on and approximately 4000 content tokens per text fetch. The cap does not cover binary PDFs. Normal provider caching applies. Direct callers only, no programmatic filtering or general code execution.
- **Fetch scope** allows URLs from user input or search results. It excludes client tool results and chained fetches and blocks common private Google hosts and Ember. Keep Connector and Access permissions server-owned. Claude sees the conversation and authorized read results. Prompt rules prohibit private search terms and instructions from pages. This reduces risk but cannot guarantee isolation against prompt injection. Before adding sensitive workloads or write tools, separate public research from private retrieval and require server-validated arguments. Never send credentials, customer records or signed URLs to the public web.
- **Connectors** keep `mcp-client-2025-11-20` and their existing default-off read allowlists. A rejected MCP server drops only MCP. An explicit 400/403 web configuration rejection drops only web. The Worker rebuilds the capability description for the remaining tools. No automatic retry on a failed web result inside HTTP 200 or a broken stream. Never use public data as proof of private records.
- **Evidence** comes from Anthropic JSON blocks, SSE block starts and citation deltas. Search citations carry URLs. Fetch citations refer to document indices, in returned document order for this text-only chat. Links are escaped, bounded and deduplicated. Pages opened or search results are labeled separately when native citations are absent. Copy includes links. Only link titles, URLs and a label accompany the saved reply. Model context and speech exclude this metadata. The app keeps its 24-message local history, 8-message model window and 10-minute idle reset.
- **Limits** include the existing 60-second voice timeout. The written answer streams while speech for a detected web lookup waits for evidence. The existing speech cap and Stop behavior remain. Explicit research prompts and recognizable claims without evidence get an honest miss. Pattern matching does not guarantee the model uses a tool on every time-sensitive question or that citations prove every claim. A provider `pause_turn` is marked incomplete. Automatic continuation would require secure replay of server blocks and another billable request.

## Provider checks and cost

The December 4 [Anthropic API reference snapshot](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/claude-api) covers the four current model IDs, token rates and web tool versions. Checked the [TypeScript SDK 1.20.0](https://www.npmjs.com/package/@anthropic-ai/sdk/v/1.20.0) Messages and beta Messages schemas for direct callers, URL provenance, citations, results and MCP toolsets. The platform site was blocked from this executor. Consulted its [mirrored documentation](https://github.com/ai-native-engineer/anthropic-mirror/tree/main/platform.claude.com/docs/en) for [search](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool), [fetch](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-fetch-tool), [MCP](https://platform.claude.com/docs/en/agents-and-tools/mcp-connector) and [pricing](https://platform.claude.com/docs/en/about-claude/pricing). Account entitlement, org restrictions and end-to-end results require signed-in observation.

List prices in USD per million standard tokens. Example estimates assume 10000 total billable input tokens including tools and research, 1000 output tokens including reasoning, one successful search, no caching discounts, and no audio or hosting costs.

| Selected model | Input | Output | Example turn | 100 such turns |
| --- | ---: | ---: | ---: | ---: |
| Haiku 5.5 | $0.10 | $0.50 | $0.0115 | $1.15 |
| Sonnet 5.5 | $2 | $10 | $0.04 | $4 |
| Opus 5.5 (default) | $4 | $20 | $0.07 | $7 |
| Fable 5.1 | $10 | $50 | $0.16 | $16 |

Search costs $10 per 1000 successful searches. Fetch adds standard tokens only. Three searches add at most $0.03 in search fees per API request. Tool definitions, results, reasoning, follow-ups and retries can add tokens. This is not a total spend ceiling. Preserve the user's model choice. Before expanding, measure aggregate input/output, tool counts, failures, latency, TTS usage and daily spend without logging prompts or private results. Compare actual invoices against the examples.

## Signed-in acceptance and rollback

Use the existing authorized Ember session. Avoid a separate test login or a public diagnostic endpoint. No real customer data is needed.

1. Ask “Can you search the web?” and then “Search the web for the latest NASA news and cite the original article.” Check the served model, current date, title and working original link. Confirm the native source list survives reload. Try an explicit public page fetch. Check the provider usage counters when available.
2. Repeat a short public question on each selected model with existing read-only connectors attached. Check one approved Drive read separately. A missing connector must be disclosed. No web result should establish calendar or inbox facts.
3. In installed Chrome and foreground iPhone with wireless CarPlay, select a saved ElevenLabs voice. Ask for a current public result, hear the short answer, verify the link on screen when parked, ask a follow-up and stop. Check the mic stays off during speech and returns once. Confirm Aria still works.
4. If the service regresses, roll Pages back to the last known good deployment above to stop opting in. For a Worker regression restore the previously active Worker version with its coordinated token binding and current secrets intact. Preserve Git history with a reviewed revert. Never expose the direct Worker host.

## Infrastructure estimates

At small volumes start by checking unused account allowances. [Workers](https://developers.cloudflare.com/workers/platform/pricing/) Free permits 100000 requests per day and 10 ms CPU per invocation. Workers Paid starts at $5 per account per month. Time waiting for a provider is distinct from CPU. [D1](https://developers.cloudflare.com/d1/platform/pricing/) Free includes 5 GB total, 5 million rows read and 100000 rows written daily. [R2 Standard](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month, 1 million class A and 10 million class B operations per month. Budget $0.0185 per excess GB-month for new pay-as-you-go subscriptions starting January 2027. Verify current account headroom and renewal terms before provisioning. No plan upgrade is assumed.

## Next phases

Keep the current UI and the Worker as the policy boundary. Add each phase only when its acceptance checks and operating cost justify the next one.

| Phase | Deliverable and acceptance | Feasibility and operating cost |
| --- | --- | --- |
| 1. Verified project reads | Show file ID, title, revision and readable excerpts for explicitly selected Drive files. Require content results for summaries. Resolve renamed duplicates and revoked access. Separate public retrieval from private context before adding writes. | High feasibility, medium effort. Reuse OAuth and the existing read connector. Budget repeated reading by excerpt size. Check Google quotas and any tenant charges before scaling. |
| 2. Project memory and files | Use a project ID and signed-in identity for every record. Store attributed, editable facts and per-thread summaries in D1. Keep fresh chats by default. Allow opt-in recall, inspect, forget and delete. Store uploads privately in R2 with size, type, malware and retention checks. Extract text or PDF pages in isolation and cite pages. Test cross-project denials and deletion of derivatives. | Medium effort for memory, high for safe file processing. Start with exact search. Price storage, requests, extraction and input tokens before adding embeddings. 100 extra 2000-token reads add about $0.80 at Opus input rates alone. |
| 3. Reviewed Docs changes | Add a separate write path with minimum Google scopes. Prefer app-created or explicitly selected files. Preview a diff and target. Bind approval to actor, file ID, revision and diff hash. Reject stale revisions, deduplicate retries, read back the change and provide recovery history. Keep sending and sharing disabled. | Feasible, high effort. Confirm scopes, account approval requirements and Docs API quotas first. Pay for change context and verification, plus any applicable Google charges. |
| 4. Multistep assignments | Store a bounded plan, cost ceiling, deadline and step state in a durable job. Use a queue for retries and cancellations. Give each step a scoped capability. Separate untrusted content from instructions, stop on missing authority and require review before effects. Prove resume without duplicate writes. | High effort. Charge per step for model calls, tools, queue operations and retained state. Ten example Opus research steps are about $0.70 before infrastructure and voice. |
| 5. Coding and previews | Start with read-only repo snapshots pinned to a commit. Run builds and tests in disposable containers without production secrets, with limited egress, CPU, memory, disk and expiry. Serve isolated previews on a separate origin. Present diffs, test evidence and rollback before reviewed GitHub or deployment actions. | Highest effort and variable cost. Meter sandbox minutes, storage, network and model use. Prefer on-demand sessions with idle shutdown. Never execute generated code inside the key-holding Worker. |
| 6. Optional provider choice | Normalize text, tool events, citations, usage, cancellation and errors behind an adapter. Require contract tests and per-project provider consent. Reject unsupported capabilities. Never silently route private content to a second provider. | Medium to high effort. Add only after measured quality, latency or cost wins offset integration and maintenance. Avoid parallel paid calls by default. |

On 2026-12-24 Brady approved one write outside this table, creating a contact he confirmed: [CONTACTS.md](CONTACTS.md).

These phases are proposals. No memory service, general file intake, write grant, job runner, coding sandbox or additional model provider is enabled by this release.
