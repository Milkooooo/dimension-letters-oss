# Dimension Letters OSS · v0.3.2

An independent, local-first character messaging and interactive storytelling prototype. No private application code, data, accounts, assets or database are included.

## Project background / 项目沿革

Dimension Letters began as the author's privately used interactive storytelling and character-messaging project before this public repository was opened. The original private GitHub repository was created on 28 November 2026; the independent public OSS repository was opened on 14 December 2026. These are repository dates, not a claim about the exact start of development.

This public edition is an incremental, independently written reimplementation of general mechanisms developed through the earlier personal project, including character-specific language calibration, author feedback, world clocks, schedules and fictional social interactions. Features are being adapted and documented in stages rather than publishing the original private application wholesale. The original private codebase, personal conversations, character datasets, assets and backend remain outside this repository. The public edition does not claim the private project's prior commits, usage or community history as its own open-source activity.

本项目源于作者此前自用的次元来信项目。公开版于 2026 年 12 月 14 日建立独立仓库，以重新实现与逐步移植通用机制的方式持续建设，原版私有仓库创建于 2026 年 11 月 28 日。两者的代码、数据与提交历史相互独立。公开版仍处于实验性开发阶段，具体已实现能力以本仓库代码、测试和变更日志为准。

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

## Quick start / 快速开始
Node.js 22+ is required for the local server and tests.

```sh
node server.mjs
```
Open **http://127.0.0.1:8000** (not localhost). Create a character, select a chat, send a message, optionally add memories, then click Generate character decision (生成角色决策). Default mock mode makes no AI requests.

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

## Tests
```sh
node --test
```

## Benchmark
Run `npm run benchmark:smoke -- benchmark-results-smoke` for a zero-API-cost pipeline check. Real-model evaluation requires explicit opt-in; see [protocol and rubric](docs/benchmark.md). No measured naturalness improvements are claimed.

## Privacy and deployment limitations
The server binds to loopback only, checks Host and Origin on model requests, serves an explicit static file allowlist, and does not persist API keys or conversation data. Browser storage and JSON exports are unencrypted. Remote mode sends the selected character profile, world name, current conversation history and scoped memories to the configured model provider; review its retention policy. A confirmation is required before each remote-mode generation. Selected style examples, including opted-in feedback, and public simulation context are sent with scoped context when used. Full feedback histories remain local and are included in local JSON exports. Speaking turns may use two model requests by default; set DL_LANGUAGE_REVIEW=0 to disable review. Memory isolation is implemented in the client and is not a server-side authorization boundary. This is a single-user local tool, not a public hosted service. Do not expose the server to the internet or use it for confidential data. Model outputs are untrusted and rendered as text.

## Status
Early-stage prototype. Manual memory entry and manually triggered reply decisions are implemented. Automatic memory extraction, semantic retrieval, persistent background multi-agent scheduling, automatic model-generated daily plans, authentication and encrypted storage are not implemented. Live-provider and comprehensive browser testing remain outstanding. Language review is prompt-based; human-level naturalness is not guaranteed.

## Contributing
Report reproducible bugs or propose improvements. Never include private messages, credentials or datasets in issues and PRs.

## License
MIT. See [LICENSE](LICENSE).
