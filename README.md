# Dimension Letters OSS

A small, independent local-first prototype for fictional character messaging and multi-world organization. This implementation is newly written and does not include private application code, data, accounts, assets, or backend. No compatibility with any private application is claimed.

## Features
- Multiple isolated worlds and user-defined fictional characters
- Group and individual conversations
- Browser-local persistence and JSON export
- Explicitly labeled deterministic demo replies (not AI-generated)
- No dependencies, API keys, analytics, remote assets, or database connection

## Run
Requires a modern browser and Python 3 (for serving the files). From this directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. To run the core unit tests using Node.js 22 or later:

```sh
node --test core.test.mjs
```

## Security and privacy
Data is stored in browser localStorage, not encrypted. Do not use for confidential material. Exported JSON is plain text. Clear the site's browser storage to delete local data. There is no account authentication, multi-device sync, AI integration, or server-side access control in this prototype. Do not connect it to an existing production database.

## Roadmap (not implemented)
Provider-independent AI adapters with server-side key handling, authenticated storage and isolation tests, configurable schedules, import validation, and accessibility testing.

## Contributing
Please report reproducible bugs and propose narrowly scoped improvements. Do not include secrets, real user messages, or private datasets in issues or pull requests.

## License
MIT. See [LICENSE](LICENSE).
