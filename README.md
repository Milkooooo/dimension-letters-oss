# Dimension Letters OSS · v0.5.1

An independent, local-first character messaging and interactive storytelling prototype. No private application code, data, accounts, assets or database are included.

## Project origins and motivation

Dimension Letters grew out of the author's personal interactive-fiction practice. The earliest project discussion currently documented is 25 November 2026, when the author proposed a familiar messaging-style environment for fictional characters, with multiple independent worlds and continuity through an external memory system. The original private GitHub repository was created on 28 November 2026. This separate public repository was established on 14 December 2026. These dates distinguish the documented concept from the private and public repository histories; they do not establish an earlier exact inception date.

The initial motivation was a limitation of conventional character chat: a fictional character often exists only in response to the player's latest prompt. Conversations can become repetitive, relationships flatten into generic personality traits, and a world with many characters can lose its continuity whenever the player is absent. For long-form storytelling, the author wanted an environment in which group conversations, private exchanges, character memories and everyday activities belong to the same ongoing fictional world.

This led to an author-centered approach to natural dialogue: corrections are retained as revision history rather than discarded, relevant examples can be retrieved with explicit permission, and character decisions may include silence rather than obligatory replies. The project also explores how time, individual routines, directed relationships and limited knowledge can support a coherent ensemble narrative.

## Why an open implementation?

The public edition makes these general mechanisms available as an inspectable, local-first experimental framework for interactive fiction, character simulation and dialogue-system research. Its intended value is to help developers and writers investigate character consistency, context-sensitive language, author feedback, and the continuity of fictional social worlds. A small, transparent implementation and documented comparison protocol are intended to make experiments easier to reproduce, inspect and extend.

The public project is an incremental, independently written reimplementation of ideas developed in the earlier private project. General mechanisms are being adapted and documented in stages. The original private source code, personal conversations, fictional character datasets, assets and backend are not published. Private development history and usage are not represented as public contributions, adoption or measured research results. The current implementation is experimental; capabilities and limitations are described in the code, tests and changelog.

## Features
- Separate worlds, fictional character profiles, group and private chats.
- Browser-local persistence and JSON export.
- Editable-by-delete/re-add, user-curated long-term memories isolated by character and conversation. Up to 100 per scope; the latest 12 are retrieved with the latest 20 messages.
- Character decision engine: reply or remain silent. A model prompt encourages natural character behavior rather than mandatory replies. Consistency is a goal, not a guarantee.
- Deterministic offline mock mode and optional server-side Chat Completions-compatible provider. No dependency packages.

- Experimental natural dialogue engine: scoped user-curated examples, ordered bubbles and optional second-pass review. See [design and limits](docs/natural-dialogue.md).

- Author feedback loop: approve, revise or reject a character message, retain revision history and explicitly opt in to reuse the latest valid correction as style evidence. See [feedback design](docs/author-feedback.md).

- Experimental Natural Dialogue Benchmark: three controlled comparison conditions, 12 synthetic scenarios, separate blind review/key files, and paired descriptive scoring. See [benchmark protocol](docs/benchmark.md).

- Experimental world simulation: independent clocks, opt-in actor schedules, public events, bounded multi-actor decision queue and stale-response checks. See [simulation design](docs/world-simulation.md).

- Daily planning and dynamic events: opt-in routine-based daily plans, author-approved AI proposals, future-only revisions, private actor opportunities and recurring public items. See [planning design](docs/daily-planning.md).

- Fictional social network: directed relationships, isolated character-to-character private rooms, author observation and optional private routing of personal opportunities. See [social network design](docs/social-network.md).

- Optional persistent, mock-only world worker with local snapshot checkpoints, explicit world selection, bounded ticks and restart recovery. See [worker documentation](docs/persistent-worker.md).

- Declarative plugin API: opt-in JSON extensions for advisory dialogue diagnostics and recurring public events in the mock worker. See [plugin API](docs/plugins.md).

- Portable world and character templates with explicit design-only export, fresh identities, paused imports and reusable style/routine configuration. See [template format](docs/templates.md).

- Developer SDK: a public ESM entry point, scoped character-turn API, composable world and worker functions, and a zero-cost runnable example. See [SDK documentation](docs/sdk.md).

## Quick start
Node.js 22+ is required for the local server and tests.

```sh
node server.mjs
```
Open **http://127.0.0.1:8000** (not localhost). Explore the bundled Harbor Workshop sample or create a character, send a message, then select a character and run a turn. The responsive English workspace separates chat, world management and author tools. See [browser workspace](docs/browser-workspace.md). Default mock mode makes no AI requests.

### Optional AI provider
Set environment variables on the local server, never in browser code or committed files. Example for a POSIX shell:

```sh
export DL_PROVIDER=compatible
export DL_MODEL=your-supported-model
export DL_API_URL=https://api.openai.com/v1/chat/completions
# Set DL_API_KEY securely in the server environment if required.
node server.mjs
```

The provider must support Chat Completions with JSON object response mode; see [API reference](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create). A compatible local HTTP server on loopback is also supported. Actual provider interoperability depends on the model. API usage may incur costs, separate from ChatGPT subscriptions. No paid service or API key is required in mock mode.

## World simulation
Open the World simulation panel, enable actors, configure optional daily UTC activity windows, and arrange an independent public event. Run a tick or enable foreground automatic mock mode. Live model ticks require confirmation and can make up to four requests. See the [design and limitations](docs/world-simulation.md).

## Persistent worker
The optional command-line worker runs independently of the browser on an exported copy of selected worlds, in mock mode only. See [usage and limitations](docs/persistent-worker.md). There is no live browser synchronization.

## Extensions
Optional local JSON manifests can add bounded review diagnostics and public worker events without executing third-party code. See [plugin API and sample](docs/plugins.md). Extensions are disabled by default.

## Templates
Use the browser template panel to preview, import and export design-only JSON. Start with the [original example world](templates/harbor-workshop.json); see [schema and privacy limits](docs/templates.md). Templates are not full backups and are never uploaded automatically.

## Developer SDK
Run `npm run example:sdk` for a local end-to-end mock example. See [developer API](docs/sdk.md) for imports, provider callbacks and state ownership. The package is not published to npm.

## Verification
```sh
npm run check
```
Runs syntax checks, the Node test suite, SDK example and zero-cost benchmark smoke. GitHub Actions also runs a separate Chromium smoke test; see [browser test instructions](docs/browser-workspace.md). See [quality and verification](docs/quality.md) for scope and outstanding work.

## Benchmark
Run `npm run benchmark:smoke -- benchmark-results-smoke` for a zero-API-cost pipeline check. Real-model evaluation requires explicit opt-in; see [protocol and rubric](docs/benchmark.md). No measured naturalness improvements are claimed.

## Privacy and deployment limitations
The server binds to loopback only, checks Host and Origin on model requests, serves an explicit static file allowlist, and does not persist API keys or browser conversation data; the optional worker stores an explicitly exported copy locally. Browser storage and JSON exports are unencrypted. Remote mode sends the selected character profile, world name, current conversation history and scoped memories to the configured model provider; review its retention policy. A confirmation is required before each remote-mode generation. Selected style examples, including opted-in feedback, and public simulation context are sent with scoped context when used. Full feedback histories remain local and are included in local JSON exports. Speaking turns may use two model requests by default; set DL_LANGUAGE_REVIEW=0 to disable review. Memory isolation is implemented in the client and is not a server-side authorization boundary. This is a single-user local tool, not a public hosted service. Do not expose the server to the internet or use it for confidential data. Model outputs are untrusted and rendered as text.

## Status
Early-stage prototype. Manual memory entry and manually triggered reply decisions are implemented. Automatic memory extraction, semantic retrieval, live-model background scheduling and browser/worker synchronization, automatic model-generated daily plans, authentication and encrypted storage are not implemented. Live-provider, comprehensive cross-browser and accessibility testing remain outstanding. Language review is prompt-based; human-level naturalness is not guaranteed.

## Contributing
See [CONTRIBUTING](CONTRIBUTING.md) for reproducible bug reports and development checks, and [SECURITY](SECURITY.md) for security reporting. Never include private messages, credentials or datasets in issues and PRs.

## License
MIT. See [LICENSE](LICENSE).
